// Which kit hits and triggers apply each game buff, and what a branch changed of that (round 30, the round-31 Liino
// report point 1): a kit buff's gameBuff feeds log-check inferences a kit edit can't see. Liino's finale was given her
// stance's game buff (cosmovoice_atk, buff_chr_0035_liino_atkup) from a new hit; castsBeforeLogByNeeds then no longer
// read af7b's listed pre-fight Vocalist Stance as a battle skill, and a 20-minute measure showed af7b 596 → 239 plain
// and 4d60 986 → 560 before the cause was found. A log-only correction takes a kit buff of its own (no gameBuff, or
// one no other applier has): docs/kit-process.md.
//
// For each kit file (packages/data/kits/**/*.json) that differs from the merge base with a base ref (main by
// default), the game buffs (a kit buff's `gameBuff`) whose appliers changed: a skill's hit listing the kit buff in its
// `buffs`, or a trigger whose actions apply it (`{ kind: "buff", buff }`), named `skill <id> hit <id>` / `trigger <id>`.
// Prints nothing for a branch that changed no applier; exit code 0 either way (a note, not a check: an applier added
// on purpose is fine once its readers are measured). npm run lint:changed runs it when a kit file changed.
//
// Usage: node scripts/kit-appliers.ts [<base-ref>]          the changed kit files' applier changes
//        node scripts/kit-appliers.ts --show <kit file>     every game buff's appliers in one kit file

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KITS = "packages/data/kits/";

/** The appliers of each game buff in a kit file's JSON (see the file comment), by game buff, sorted. */
export function gameBuffAppliers(kit: unknown): Map<string, string[]> {
  const k = (kit ?? {}) as { buffs?: { id?: unknown; gameBuff?: unknown }[]; skills?: unknown[]; triggers?: unknown[] };
  const game = new Map<string, string>();
  for (const b of k.buffs ?? []) if (typeof b.id === "string" && typeof b.gameBuff === "string") game.set(b.id, b.gameBuff);
  const out = new Map<string, Set<string>>();
  const add = (buff: string, where: string) => {
    const g = game.get(buff);
    if (g !== undefined) out.set(g, (out.get(g) ?? new Set()).add(`${where} (kit buff ${buff})`));
  };
  // An applying action (`kind: "buff"`) or an entry of a hit's `buffs` list; not an action that ends or reads one.
  const walk = (node: unknown, where: string, parent: string): void => {
    if (Array.isArray(node)) {
      for (const x of node) walk(x, where, parent);
      return;
    }
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (typeof o["buff"] === "string" && (o["kind"] === "buff" || (o["kind"] === undefined && parent === "buffs"))) add(o["buff"], where);
    for (const [key, v] of Object.entries(o)) {
      if (key === "hits" && Array.isArray(v)) v.forEach((h, i) => walk(h, `${where} hit ${String((h as { id?: unknown })?.id ?? i)}`, key));
      else walk(v, where, key);
    }
  };
  (k.skills ?? []).forEach((s, i) => walk(s, `skill ${String((s as { skillId?: unknown })?.skillId ?? i)}`, "skills"));
  (k.triggers ?? []).forEach((t, i) => walk(t, `trigger ${String((t as { id?: unknown })?.id ?? i)}`, "triggers"));
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([g, s]) => [g, [...s].sort()]));
}

/** The lines for one kit file: per game buff whose appliers changed, those added (+) and removed (−). */
export function applierChanges(file: string, before: unknown, after: unknown): string[] {
  const [a, b] = [gameBuffAppliers(before), gameBuffAppliers(after)];
  const out: string[] = [];
  for (const g of [...new Set([...a.keys(), ...b.keys()])].sort()) {
    const [was, now] = [a.get(g) ?? [], b.get(g) ?? []];
    const added = now.filter((x) => !was.includes(x));
    const removed = was.filter((x) => !now.includes(x));
    if (!added.length && !removed.length) continue;
    out.push(`  ${g}: ${was.length} → ${now.length} applier(s)`, ...added.map((x) => `    + ${x}`), ...removed.map((x) => `    − ${x}`));
  }
  return out.length ? [`${file}:`, ...out] : [];
}

const git = (args: readonly string[]) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });

/** The kit files changed since the merge base with `base` (committed, staged, unstaged or untracked). */
export function changedKitFiles(base: string): string[] {
  const mb = git(["merge-base", base, "HEAD"]).stdout.trim();
  const listed = [...git(["diff", "--name-only", mb]).stdout.split("\n"), ...git(["ls-files", "--others", "--exclude-standard", "--", KITS]).stdout.split("\n")];
  return [...new Set(listed.map((l) => l.trim()).filter((f) => f.startsWith(KITS) && f.endsWith(".json")))].sort();
}

/** The applier changes of every changed kit file against the merge base with `base`, with the note that says why. */
export function kitApplierReport(base: string): string[] {
  const mb = git(["merge-base", base, "HEAD"]).stdout.trim();
  const out: string[] = [];
  for (const f of changedKitFiles(base)) {
    const old = git(["show", `${mb}:${f}`]);
    const before = old.status === 0 ? (JSON.parse(old.stdout) as unknown) : {};
    const after = existsSync(join(ROOT, f)) ? (JSON.parse(readFileSync(join(ROOT, f), "utf8")) as unknown) : {};
    out.push(...applierChanges(f, before, after));
  }
  return out.length
    ? [
        `kit-appliers: game buffs whose applying hits or triggers changed since ${base}: the log check reads a game buff's appliers (castsBeforeLogByNeeds: casts before the log by the buff a listing shows; the hidden holds' clocks; listing comparisons), so an applier added for a log-only correction moves those inferences: give the correction a kit buff of its own (docs/kit-process.md), or measure it`,
        ...out,
      ]
    : [];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  if (argv[0] === "--show") {
    const file = argv[1];
    if (!file) throw new Error("--show takes a kit file");
    for (const [g, ws] of gameBuffAppliers(JSON.parse(readFileSync(file, "utf8")))) process.stdout.write(`${g}: ${ws.join("; ")}\n`);
  } else {
    const lines = kitApplierReport(argv[0] ?? "main");
    process.stdout.write(lines.length ? `${lines.join("\n")}\n` : `kit-appliers: no game buff's appliers changed since ${argv[0] ?? "main"}\n`);
  }
}
