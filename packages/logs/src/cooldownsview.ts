// `efsim zmdlogs cooldowns`: every pair of an operator's consecutive casts of one skill in the replay, with the gap,
// the cooldown the first set, how far the ready frame moved since (holds, cuts, a teammate's reduction), the slack
// (the second's frame less its ready frame; negative: a COOLDOWN decision line) and the first cast's context: inside
// another operator's stop or slow-down (the placement's passStops), and the stops between (round 25, the cooldowns
// report point 1: a cooldown lead needs the pairs that weren't early as its baseline, and three probes over
// logBuffReplay gave it: scripts/probes/cooldowns/combo-slack.ts). A summary per operator and skill (pairs, the
// smallest slacks) and per slack bucket (pairs, how many first casts inside a stop): "the tables are off" against
// "this case is special".

import { FPS, secondsOf, type GameData } from "@efsim/engine";
import { logBuffReplay } from "./logcheck.ts";
import { passStops, placeHits } from "./logcasts.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

/** One pair of consecutive casts of a skill. */
export interface CooldownPair {
  readonly log: string;
  readonly operator: string;
  readonly kind: string;
  readonly skillId: string;
  readonly first: number;
  readonly second: number;
  /** The cooldown the first set (frames: its ready frame after it, less its frame), when the state has it. */
  readonly set?: number;
  /** How far the ready frame moved between the first and the second (frames; + later). */
  readonly moved?: number;
  /** The second's frame less its ready frame (frames; negative: made before the replay's cooldown had it ready). */
  readonly slack: number;
  /** The first cast fell inside another operator's stop or slow-down. */
  readonly inside: boolean;
  /** Others' ultimate stops and combo slow-downs between the two (frames each kind). */
  readonly ultimateHeld: number;
  readonly slowdownHeld: number;
}

/** A log's pairs (`kinds`: only these cast kinds; `operators`: only these operators'). */
export function cooldownPairs(data: GameData, log: string, fx: LogFixture, opts: { readonly kinds?: readonly string[]; readonly operators?: readonly string[]; readonly assume?: Readonly<Record<string, string>> } = {}): CooldownPair[] {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, Object.keys(opts.assume ?? {}).length ? { assume: opts.assume ?? {} } : undefined);
  const stops = passStops(data, fx, placeHits(data, fx));
  const made = replay.made.filter((m): m is (typeof replay.made)[number] & { readonly skillId: string } => m.skillId !== null && !m.cast.unlogged && (!opts.kinds?.length || opts.kinds.includes(m.cast.kind ?? "")) && (!opts.operators?.length || opts.operators.includes(m.cast.operator)));
  const out: CooldownPair[] = [];
  for (let i = 0; i < made.length; i++) {
    const b = made[i] as (typeof made)[number];
    const a = made.slice(0, i).findLast((x) => x.cast.operator === b.cast.operator && x.skillId === b.skillId);
    if (!a || b.skillId === null) continue;
    const ready = replay.stateAt(b.frame - 1)?.readyAt[b.skillId];
    if (ready === undefined) continue;
    const after = replay.stateAt(a.frame + 1)?.readyAt[b.skillId];
    const others = stops.filter((x) => x.operator !== b.cast.operator);
    const held = (ultimate: boolean) => others.filter((x) => (Math.min(...x.scales) === 0) === ultimate).reduce((n, x) => n + Math.max(0, Math.min(x.start + x.scales.length, b.frame) - Math.max(x.start, a.frame)), 0);
    out.push({
      log,
      operator: b.cast.operator,
      kind: b.cast.kind ?? "",
      skillId: b.skillId,
      first: a.frame,
      second: b.frame,
      ...(after !== undefined ? { set: Math.ceil(after) - a.frame, moved: Math.ceil(ready) - Math.ceil(after) } : {}),
      slack: b.frame - Math.ceil(ready),
      inside: others.some((x) => x.start <= a.frame && x.start + x.scales.length > a.frame),
      ultimateHeld: held(true),
      slowdownHeld: held(false),
    });
  }
  return out;
}

const s = (f: number) => secondsOf(f).toFixed(2);

/** Slack buckets (s) for the summary. */
const BUCKETS: readonly [number, number][] = [[-Infinity, 0], [0, 0.5], [0.5, 2], [2, 5], [5, Infinity]];

/** The view's lines (`within`: only pairs with at most this slack, s, listed; the summaries count every pair). */
export function cooldownsView(data: GameData, pairs: readonly CooldownPair[], opts: { readonly within?: number } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const shown = pairs.filter((p) => opts.within === undefined || p.slack <= opts.within * FPS);
  const lines = [
    `Each pair of an operator's consecutive casts of one skill in the replay (${pairs.length} pair(s)${opts.within !== undefined ? `; listed: slack ≤ ${opts.within} s, ${shown.length}` : ""}): first → second (s), the gap, the cooldown the first set and how far the ready frame moved since (+ later: holds; − sooner: a cut or a reduction), the slack (second − ready; negative: a COOLDOWN line), [inside]: the first inside another operator's stop or slow-down, and the others' ultimate stops and combo slow-downs between:`,
    ...[...shown]
      .sort((a, b) => a.slack - b.slack || (a.log < b.log ? -1 : 1))
      .map((p) => `  ${p.log} ${name(p.operator)} ${p.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}: ${s(p.first)} → ${s(p.second)}, gap ${s(p.second - p.first)}${p.set !== undefined ? `, set ${s(p.set)}, moved ${p.moved !== undefined && p.moved >= 0 ? "+" : ""}${s(p.moved ?? 0)}` : ""}, slack ${s(p.slack)}${p.inside ? " [inside]" : ""}; between: ultimate stops ${s(p.ultimateHeld)}, slow-downs ${s(p.slowdownHeld)}`),
    "",
    "Per operator and skill (pairs; the three smallest slacks, s):",
  ];
  const by = new Map<string, CooldownPair[]>();
  for (const p of pairs) by.set(`${name(p.operator)} ${p.skillId}`, [...(by.get(`${name(p.operator)} ${p.skillId}`) ?? []), p]);
  for (const [k, ps] of [...by].sort((a, b) => Math.min(...a[1].map((p) => p.slack)) - Math.min(...b[1].map((p) => p.slack)))) {
    lines.push(`  ${k}: ${ps.length}; ${[...ps].sort((a, b) => a.slack - b.slack).slice(0, 3).map((p) => `${s(p.slack)} (${p.log})`).join(", ")}`);
  }
  lines.push("", "Per slack bucket (pairs; of them, first inside another's stop):");
  for (const [lo, hi] of BUCKETS) {
    const ps = pairs.filter((p) => p.slack / FPS >= lo && p.slack / FPS < hi);
    if (ps.length) lines.push(`  ${Number.isFinite(lo) ? `${lo} s` : "below"} to ${Number.isFinite(hi) ? `${hi} s` : "more"}: ${ps.length}; ${ps.filter((p) => p.inside).length} inside`);
  }
  return lines.join("\n");
}
