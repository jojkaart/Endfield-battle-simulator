// Counterfactual replays: what the log's hits lose when the replay does without something (round 21, the tail-cut
// report point 2: the round's whole diagnosis was "replay with the exact guard, which later hits lost their landing or
// a modifier", done by hand for two logs with cli-ab and a patch). A counterfactual is a ReplayOptions field the
// replay reads (cutCasts: casts ended after their last logged landing, as tailCuts would), composed into the same check
// the snapshots read (snapshotentry.ts composeCheck), and compared hit by hit with the replay as it is.
//
// `zmdlogs decisions --why-kept <fixture>`: per TAILKEPT line, the replay with that tail cut, and the logged hits whose
// landing, class or primary reading moved: what the kept tail stands for in the log.

import { FPS, type GameData, type LandedHit } from "@efsim/engine";
import { verdictCount, type VerdictCount } from "./logcheck.ts";
import type { ReplayOptions } from "./buffreplay.ts";
import { composeCheck, type CheckComposition } from "./snapshotentry.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { secondsText as s, shortSkill } from "./labels.ts";
import { fixtureData } from "./fixturedata.ts";
import { COUNTERFACTUAL_FIT } from "./buildoffsets.ts";
import type { HitRecord } from "./hitexport.ts";

const msOf = (frames: number) => (frames * 1000) / FPS;
const label = (data: GameData, op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");

/** A logged hit as one composition reads it: its class, its primary reading and its landing in words. */
export interface HitSide {
  readonly class: VerdictCount;
  readonly predicted: number | null;
  readonly landing: string;
}

/** A logged hit two compositions read otherwise (hitChanges). */
export interface HitChange {
  readonly hit: LogHit;
  readonly before: HitSide;
  readonly after: HitSide;
}

/** A landing in words: its skill, hit, time and target, or why there is none. */
export function landingWords(l: LandedHit | { readonly unknown: string } | undefined): string {
  if (!l) return "none";
  if ("unknown" in l) return `none (${l.unknown})`;
  return `${shortSkill(l.skillId)} ${l.hitId} @${s(msOf(l.frame))}${l.target !== undefined ? ` T${l.target}` : ""}`;
}

/** Each logged hit as a composition reads it (HitSide). */
export function hitSides(k: CheckComposition): Map<LogHit, HitSide> {
  const verdicts = new Map(k.verdicts.map((v) => [v.hit, v]));
  return new Map([...verdicts].map(([h, v]) => {
    const e = k.byHit.get(h);
    return [h, { class: verdictCount(v), predicted: e?.primary ?? null, landing: landingWords(e?.landing) }];
  }));
}

/** The logged hits whose class, primary reading or landing differ between two compositions of one fixture, in time order. */
export function hitChanges(before: ReadonlyMap<LogHit, HitSide>, after: ReadonlyMap<LogHit, HitSide>): HitChange[] {
  const out: HitChange[] = [];
  for (const [h, a] of before) {
    const b = after.get(h);
    if (!b || (a.class === b.class && a.predicted === b.predicted && a.landing === b.landing)) continue;
    out.push({ hit: h, before: a, after: b });
  }
  return out.sort((x, y) => x.hit.t - y.hit.t);
}

/** A change as a line: the hit, then each side's class, primary reading and landing (the landing once where it is the same). */
export function changeLine(data: GameData, c: HitChange): string {
  const side = (x: HitSide, landing: boolean) => `${x.class} ${x.predicted ?? "-"}${landing ? ` [${x.landing}]` : ""}`;
  const moved = c.before.landing !== c.after.landing;
  return `${s(c.hit.t).padStart(7)}  ${label(data, c.hit.operator)} ${shortSkill(c.hit.event)} logged ${c.hit.value}: ${side(c.before, moved)} → ${side(c.after, moved)}${moved ? "" : ` [${c.before.landing}]`}`;
}

/** How many changed hits a view prints per counterfactual before "… and n more" (`--top n`, 0 every one). */
export const CHANGES_SHOWN = 8;

/** Whether a change takes a logged hit's landing away (a landing before, none after). */
const losesLanding = (c: HitChange) => !c.before.landing.startsWith("none") && c.after.landing.startsWith("none");

/**
 * The changes in the order a tail question reads them (round 31, the round-32-kay report point 5: 543f's kept tail moved
 * 140 hits, the 3 that lost their landing, the `needed` guard's own evidence, weren't among the 8 shown): the hits that
 * lose their landing first, then the rest, each in time order.
 */
export function changesShown(changes: readonly HitChange[]): HitChange[] {
  return [...changes.filter(losesLanding), ...changes.filter((c) => !losesLanding(c))];
}

/**
 * `zmdlogs decisions --why-kept <fixture>`: per tail the replay kept (TAILKEPT: BuffReplay.tailsKept), the replay with
 * that tail cut (ReplayProbe.cutCasts) and the logged hits whose landing, class or primary reading moved, with a
 * count per class change: what the kept tail stands for in the log. One check per kept tail (seconds each). The hits
 * that lose their landing first (changesShown); `top` changes per tail (CHANGES_SHOWN; 0 every one).
 */
export function whyKeptView(raw: GameData, fx: LogFixture, opts: Pick<ReplayOptions, "assume"> & { readonly operators?: readonly string[]; readonly progress?: (line: string) => void; readonly top?: number } = {}): string {
  raw = fixtureData(raw, fx);
  const base = composeCheck(raw, fx, opts.assume ? { assume: opts.assume } : {});
  const data = base.data;
  const sides = hitSides(base);
  const kept = (base.replay.replay.tailsKept ?? []).filter((k) => !opts.operators?.length || opts.operators.includes(k.cast.operator));
  const head = `${fx.id}: each tail the replay kept (TAILKEPT, its guard) cut as tailCuts would (at its last logged landing; ReplayProbe.cutCasts), and the logged hits whose landing, class or primary reading moved then (time s, operator, skill, logged value: class prediction [landing] before → after): what the kept tail stands for in the log`;
  if (!kept.length) return [head, "  (no tail kept)"].join("\n");
  const out = [head];
  for (const [i, k] of kept.entries()) {
    opts.progress?.(`why-kept: ${i + 1}/${kept.length} ${shortSkill(k.cast.skillId)} at ${s(k.cast.start)} s`);
    const cut = composeCheck(raw, fx, { ...(opts.assume ? { assume: opts.assume } : {}), probe: { cutCasts: [{ operator: k.cast.operator, skillId: k.cast.skillId, start: k.cast.start }] } });
    const changes = hitChanges(sides, hitSides(cut));
    const counts = new Map<string, number>();
    for (const c of changes) counts.set(`${c.before.class} → ${c.after.class}`, (counts.get(`${c.before.class} → ${c.after.class}`) ?? 0) + 1);
    const lost = changes.filter(losesLanding).length;
    const summary = changes.length ? `${changes.length} hit(s) move${lost ? `, ${lost} lose their landing` : ""}: ${[...counts].sort((a, b) => b[1] - a[1]).map(([x, n]) => `${x} ${n}`).join(", ")}` : "no logged hit moves: nothing in the log stands for the tail";
    out.push(`${s(msOf(k.frame)).padStart(7)}  TAILKEPT ${label(data, k.cast.operator)} ${shortSkill(k.cast.skillId)} (placed at ${s(k.cast.start)}) [${k.guard}], cut: ${summary}`);
    const top = opts.top === undefined ? CHANGES_SHOWN : opts.top > 0 ? opts.top : Infinity;
    for (const c of changesShown(changes).slice(0, top)) out.push(`    ${losesLanding(c) ? "LOST " : ""}${changeLine(data, c)}`);
    if (changes.length > top) out.push(`    … and ${changes.length - top} more (--top 0 for every one)`);
  }
  return out.join("\n");
}

/** One pair of counterfactuals' count over a window (counterfactualPairs): the off hits it explains together, their times (ms) and operators. */
export interface CounterfactualPairCount {
  readonly pair: readonly [string, string];
  /** How the two composed where they fit: their ratios multiplied (two zones), or their excesses added (one additive zone). */
  readonly composed: readonly ("zones" | "one zone")[];
  readonly hits: number;
  readonly times: readonly number[];
  readonly operators: readonly string[];
}

/**
 * `zmdlogs counterfactuals --pairs` (the round-63-estella-akekuri report point 1: Estella's Lifts on a Solidified enemy
 * read as "about half" of Razorhorn's ATK for weeks, where the weapon's DMG vs Solidified was on and the Shatter's ATK
 * off: two changes at once, which no single counterfactual fits): per kit hit of the window off its primary reading by
 * more than COUNTERFACTUAL_FIT that no single counterfactual explains, every pair of its single counterfactuals
 * (HitRecord.counterfactuals: its own differences and boundaries, so the kit buffs and statuses the hit reads) composed
 * from their two readings, as two zones (r₁ × r₂ ÷ p) or as one additive zone (p × (r₁ ÷ p + r₂ ÷ p − 1)), and counted
 * where either puts the hit within COUNTERFACTUAL_FIT of its logged value; pairs ranked by the off hits they explain
 * together. A composition, not a reading: a pair of two zones is exact, one inside a capped or non-additive zone only
 * near; check a top pair with `zmdlogs hits <fixture> --zones --reading log`. `unexplained`: the off hits no single
 * fits, the pairs' denominator.
 */
export function counterfactualPairs(records: readonly Pick<HitRecord, "t" | "operator" | "kind" | "value" | "predicted" | "logReading" | "counterfactuals">[], window: { readonly from?: number; readonly to?: number } = {}): { readonly unexplained: number; readonly counts: readonly CounterfactualPairCount[] } {
  const fits = (x: number | null, logged: number) => x !== null && x > 0 && Math.abs(x / logged - 1) <= COUNTERFACTUAL_FIT;
  const tally = new Map<string, { pair: [string, string]; composed: Set<"zones" | "one zone">; times: number[]; ops: Set<string> }>();
  let unexplained = 0;
  for (const h of records) {
    if ((window.from !== undefined && h.t < window.from) || (window.to !== undefined && h.t > window.to) || h.kind !== "skill" || !h.predicted) continue;
    if (Math.abs(h.value / h.predicted - 1) < COUNTERFACTUAL_FIT) continue;
    const p = h.predicted;
    // The singles, once each by what they change (a boundary's on and off are two singles of one kit buff).
    const singles = new Map<string, number>();
    for (const c of h.counterfactuals ?? []) if (c.reading !== null && c.reading > 0 && c.reading !== p) singles.set(`${c.kind}: ${c.what}`, c.reading);
    if ([...singles.values()].some((r) => fits(r, h.value)) || fits(h.logReading ?? null, h.value)) continue;
    unexplained++;
    const list = [...singles].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const seen = new Set<string>();
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const [[a, ra], [b, rb]] = [list[i] as [string, number], list[j] as [string, number]];
        // Two changes of one kit buff (its boundary on and off) or of one thing aren't a pair.
        if (a.slice(a.indexOf(": ") + 2) === b.slice(b.indexOf(": ") + 2)) continue;
        const composed: ("zones" | "one zone")[] = [];
        if (fits((ra * rb) / p, h.value)) composed.push("zones");
        if (fits(p * (ra / p + rb / p - 1), h.value)) composed.push("one zone");
        if (!composed.length) continue;
        const k = `${a}\u0000${b}`;
        if (seen.has(k)) continue;
        seen.add(k);
        const e = tally.get(k) ?? { pair: [a, b], composed: new Set<"zones" | "one zone">(), times: [], ops: new Set<string>() };
        for (const x of composed) e.composed.add(x);
        e.times.push(h.t);
        e.ops.add(h.operator);
        tally.set(k, e);
      }
  }
  const counts = [...tally.values()]
    .map((e) => ({ pair: e.pair, composed: [...e.composed].sort(), hits: e.times.length, times: e.times, operators: [...e.ops].sort() }))
    .sort((x, y) => y.hits - x.hits || (x.pair.join() < y.pair.join() ? -1 : 1));
  return { unexplained, counts };
}

/** counterfactualPairs' lines: the off hits no single explains, then the top pairs with their hits, times and operators. */
export function counterfactualPairLines(data: Pick<GameData, "operators">, pairs: ReturnType<typeof counterfactualPairs>, top = 15, indent = "  "): string[] {
  const name = (o: string) => data.operators[o]?.name ?? o;
  const times = (ts: readonly number[]) => `${ts.slice(0, 6).map((t) => s(t)).join(", ")}${ts.length > 6 ? ` (+${ts.length - 6})` : ""}`;
  return [
    `${indent}${pairs.unexplained} off kit hit(s) no single counterfactual explains; the pairs of their singles that do together (composed from the two readings: "zones" multiplied, "one zone" added; check one with hits --zones --reading log):`,
    ...(pairs.counts.length ? pairs.counts.slice(0, top).map((c) => `${indent}  ${String(c.hits).padStart(4)}  ${c.pair[0]}  +  ${c.pair[1]}  [${c.composed.join(", ")}]  (${c.operators.map(name).join(", ")}; at ${times(c.times)})`) : [`${indent}  none`]),
  ];
}
