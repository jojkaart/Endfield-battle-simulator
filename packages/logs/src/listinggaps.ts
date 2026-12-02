// Where a log's listing thins out (`zmdlogs listing <fixture…|--all>`; round 32, the round-33-arcane report point 2):
// the kit buffs the replay has at a hit and the log doesn't list (HitRecord.differences of kind "engine"), each read by
// the hit's damage: "on" where the primary reading (with the buff) fits the logged value and the reading with it
// taken the log's way (HitRecord.counterfactuals) doesn't, "off" the reverse, else undecided. Many "on" in a stretch
// is the export dropping entries, not the game: round 31 read Solemn Phalanx's INT buffs as "running once" from their
// listing in 00ae, a7a7 and d7fb, and a7a7 41.19 s / d7fb 40.39 s turned out to lack most of their listings (Si's
// weapon debuff, Hot Work, Kay's lance buffs); 1d91 lists no Solemn Phalanx or Liino buff at all. From the hit records
// only (cached per fixture and code), so `--all` costs nothing once the records are there.

import { COUNTERFACTUAL_FIT } from "./buildoffsets.ts";
import type { HitRecord } from "./hitexport.ts";

/** One engine-only kit buff at a hit, read by the hit's damage. */
export interface ListingGap {
  readonly t: number;
  readonly operator: string;
  /** The kit buffs (`owner:id`, joined) the difference is about. */
  readonly what: string;
  /** "on": the damage fits only with it (the log's listing dropped it); "off": only without it (the replay's); "undecided". */
  readonly side: "on" | "off" | "undecided";
}

/** The stretch length (ms) listingGapLines counts by. */
export const LISTING_STRETCH_MS = 10_000;

const fits = (value: number, reading: number | null | undefined) => reading !== null && reading !== undefined && reading > 0 && Math.abs(value / reading - 1) < COUNTERFACTUAL_FIT;

/** Each record's engine-only kit buffs (not Stagger or Link), read by its damage (see the module's header). */
export function listingGaps(records: readonly Pick<HitRecord, "t" | "operator" | "value" | "predicted" | "differences" | "counterfactuals">[], what?: RegExp): ListingGap[] {
  const out: ListingGap[] = [];
  for (const r of records) {
    for (const d of r.differences ?? []) {
      if (d.kind !== "engine" || !d.what.includes(":") || (what && !what.test(d.what))) continue;
      const cf = (r.counterfactuals ?? []).find((c) => c.kind === "engine" && c.what === d.what);
      const withIt = fits(r.value, r.predicted);
      const without = fits(r.value, cf?.reading);
      // A buff that doesn't move the reading decides nothing (both fit).
      const side = withIt && !without ? "on" : without && !withIt ? "off" : "undecided";
      out.push({ t: r.t, operator: r.operator, what: d.what, side });
    }
  }
  return out;
}

/** Counts of gaps by side. */
function sides(gaps: readonly ListingGap[]): { on: number; off: number; undecided: number } {
  return { on: gaps.filter((g) => g.side === "on").length, off: gaps.filter((g) => g.side === "off").length, undecided: gaps.filter((g) => g.side === "undecided").length };
}

/**
 * One log's lines: its counts, the stretches (LISTING_STRETCH_MS) where the on-by-damage gaps outnumber the off ones
 * (the export's listing thins there), the kit buffs most often on by damage; with `stretches` a line per stretch.
 */
export function listingGapLines(short: string, gaps: readonly ListingGap[], opts: { readonly stretches?: boolean; readonly name?: (what: string) => string; readonly top?: number } = {}): string[] {
  const name = opts.name ?? ((w: string) => w);
  const all = sides(gaps);
  if (!gaps.length) return [`${short}: no kit buff the replay has goes unlisted at a hit`];
  const byStretch = new Map<number, ListingGap[]>();
  for (const g of gaps) {
    const k = Math.floor(g.t / LISTING_STRETCH_MS);
    byStretch.set(k, [...(byStretch.get(k) ?? []), g]);
  }
  const keys = [...byStretch.keys()].sort((a, b) => a - b);
  const thin = keys.filter((k) => {
    const c = sides(byStretch.get(k) ?? []);
    return c.on > c.off;
  });
  // Consecutive thin stretches as ranges.
  const ranges: [number, number][] = [];
  for (const k of thin) {
    const last = ranges.at(-1);
    if (last && last[1] === k - 1) last[1] = k;
    else ranges.push([k, k]);
  }
  const sec = (k: number) => (k * LISTING_STRETCH_MS) / 1000;
  const rangeText = ranges.map(([a, z]) => `${sec(a)}–${sec(z + 1)} s`).join(", ");
  const byWhat = new Map<string, ListingGap[]>();
  for (const g of gaps) byWhat.set(g.what, [...(byWhat.get(g.what) ?? []), g]);
  const top = [...byWhat]
    .map(([w, gs]) => [w, sides(gs)] as const)
    .filter(([, c]) => c.on > 0)
    .sort((a, b) => b[1].on - a[1].on || a[0].localeCompare(b[0]))
    .slice(0, opts.top ?? 5);
  const out = [
    `${short}: ${gaps.length} engine-only kit buff(s) at hits: by damage ${all.on} on (listing gaps), ${all.off} off (the replay's), ${all.undecided} undecided; ${ranges.length ? `on outnumbers off in ${rangeText} (the export's listing thins there)` : "on never outnumbers off in a stretch"}`,
    ...(top.length ? [`  most often on by damage: ${top.map(([w, c]) => `${name(w)} ${c.on} on${c.off ? `, ${c.off} off` : ""}`).join("; ")}`] : []),
  ];
  if (opts.stretches) {
    for (const k of keys) {
      const gs = byStretch.get(k) ?? [];
      const c = sides(gs);
      const kinds = new Set(gs.filter((g) => g.side === "on").map((g) => g.what));
      out.push(`  ${String(sec(k)).padStart(5)}–${sec(k + 1)} s: ${c.on} on, ${c.off} off, ${c.undecided} undecided${kinds.size ? ` (on: ${kinds.size} kit buff(s): ${[...kinds].slice(0, 4).map(name).join(", ")}${kinds.size > 4 ? ", …" : ""})` : ""}`);
    }
  }
  return out;
}
