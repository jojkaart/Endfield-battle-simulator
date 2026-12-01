// `efsim gamedata diff <version> <version>`: what a game patch changes in the data the engine reads (the Kay report
// point 2: listing what 1.7 changed took six scratch dumps and an hour; the raw files differ in 2430 of 2431, so only
// the compiled data is readable). The two kept versions' compiled GameData (loadGameData per version: operators,
// skills, weapons, gear, enemies, stages, foods, kits, constants), section by section and key by key: the keys added
// and removed, and for a changed key its paths and values; with --buffs every listed BuffData file as the buff reader
// normalises it (readBuffFile), in each version's own files.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gameVersion, inVersion, isBuffFileListed, loadGameData, readBuffFile, sourceDir } from "@efsim/data";

/** One changed leaf: its path from the key (`.a.b[2]`) and its two values (undefined: absent on that side). */
export interface LeafChange {
  readonly path: string;
  readonly before: unknown;
  readonly after: unknown;
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** The leaves that differ between two values, by path (arrays by index, objects by key). */
export function leafChanges(a: unknown, b: unknown, path = ""): LeafChange[] {
  if (Object.is(a, b)) return [];
  if (Array.isArray(a) && Array.isArray(b)) {
    const out: LeafChange[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) out.push(...leafChanges(a[i], b[i], `${path}[${i}]`));
    return out;
  }
  if (isObject(a) && isObject(b)) {
    const out: LeafChange[] = [];
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) out.push(...leafChanges(a[k], b[k], `${path}.${k}`));
    return out;
  }
  return [{ path: path || ".", before: a, after: b }];
}

/** A section's change: the keys only one side has, and each changed key's leaves. */
export interface SectionDiff {
  readonly section: string;
  readonly added: readonly string[];
  readonly removed: readonly string[];
  readonly changed: readonly { readonly key: string; readonly leaves: readonly LeafChange[] }[];
}

/** Two keyed records compared key by key. */
export function sectionDiff(section: string, a: Readonly<Record<string, unknown>> | undefined, b: Readonly<Record<string, unknown>> | undefined): SectionDiff {
  const [x, y] = [a ?? {}, b ?? {}];
  const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].sort();
  return {
    section,
    added: keys.filter((k) => !(k in x)),
    removed: keys.filter((k) => !(k in y)),
    changed: keys.filter((k) => k in x && k in y).flatMap((k) => {
      const leaves = leafChanges(x[k], y[k]);
      return leaves.length ? [{ key: k, leaves }] : [];
    }),
  };
}

/** The sections of a GameData compared: its keyed records (kits by kind), and the rest as one key each. */
export function gameDataSections(a: Record<string, unknown>, b: Record<string, unknown>): SectionDiff[] {
  const out: SectionDiff[] = [];
  const keyed = (x: unknown): x is Record<string, unknown> => isObject(x) && Object.values(x).every((v) => isObject(v) || Array.isArray(v));
  for (const s of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    if (s === "provenance") continue;
    if (s === "kits") {
      const [ka, kb] = [(a[s] ?? {}) as Record<string, unknown>, (b[s] ?? {}) as Record<string, unknown>];
      for (const k of [...new Set([...Object.keys(ka), ...Object.keys(kb)])].sort()) out.push(sectionDiff(`kits.${k}`, ka[k] as Record<string, unknown>, kb[k] as Record<string, unknown>));
    } else if (keyed(a[s]) && keyed(b[s])) out.push(sectionDiff(s, a[s], b[s]));
    else out.push(sectionDiff(s, { [s]: a[s] }, { [s]: b[s] }));
  }
  return out;
}

const shown = (v: unknown): string => {
  if (v === undefined) return "(absent)";
  const t = JSON.stringify(v);
  return t.length > 60 ? `${t.slice(0, 57)}…` : t;
};

/** The report's lines: per section its counts, then up to `top` keys (all with `only`), each with up to 4 leaves. */
export function diffLines(diffs: readonly SectionDiff[], opts: { readonly top?: number; readonly only?: string } = {}): string[] {
  const top = opts.only ? Infinity : (opts.top ?? 12);
  const lines: string[] = [];
  for (const d of diffs) {
    if (opts.only && d.section !== opts.only) continue;
    if (!d.added.length && !d.removed.length && !d.changed.length) continue;
    lines.push(`${d.section}: ${d.added.length} added, ${d.removed.length} removed, ${d.changed.length} changed`);
    const list = (label: string, keys: readonly string[]) => {
      if (keys.length) lines.push(`  ${label}: ${keys.slice(0, top).join(", ")}${keys.length > top ? `, and ${keys.length - top} more` : ""}`);
    };
    list("added", d.added);
    list("removed", d.removed);
    for (const c of d.changed.slice(0, top)) {
      const leaves = c.leaves.slice(0, 4).map((l) => `${l.path} ${shown(l.before)} → ${shown(l.after)}`);
      lines.push(`  ${c.key}: ${leaves.join("; ")}${c.leaves.length > 4 ? ` (+${c.leaves.length - 4} more)` : ""}`);
    }
    if (d.changed.length > top) lines.push(`  and ${d.changed.length - top} more changed (--section ${d.section} for all)`);
  }
  return lines.length ? lines : ["nothing differs"];
}

/** Every listed BuffData file of a version, normalised (readBuffFile), by id. */
function versionBuffs(version: string): Record<string, unknown> {
  return inVersion(version, () => {
    const dir = join(sourceDir("rmxlinux"), "Json", "BuffData");
    const ids = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).filter(isBuffFileListed) : [];
    return Object.fromEntries(ids.sort().map((id) => [id, readBuffFile(id)]));
  });
}

/** `efsim gamedata diff <a> <b>`: the report. */
export function gameDataDiff(a: string, b: string, opts: { readonly buffs?: boolean; readonly top?: number; readonly only?: string } = {}): string {
  const [va, vb] = [gameVersion(a), gameVersion(b)];
  const pins = (v: typeof va) => `rmxlinux ${v.pins.rmxlinux.slice(0, 7)}, 555me ${v.pins["555me"].slice(0, 7)}`;
  const diffs = gameDataSections(loadGameData(a) as unknown as Record<string, unknown>, loadGameData(b) as unknown as Record<string, unknown>);
  if (opts.buffs) diffs.push(sectionDiff("buffs (BuffData, readBuffFile)", versionBuffs(a), versionBuffs(b)));
  const filter = { ...(opts.top !== undefined ? { top: opts.top } : {}), ...(opts.only !== undefined ? { only: opts.only } : {}) };
  return [`gamedata diff: game ${a} (${pins(va)}) → game ${b} (${pins(vb)}), the compiled data${opts.buffs ? " and every listed BuffData file" : ""}:`, ...diffLines(diffs, filter)].join("\n");
}
