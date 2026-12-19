// The unaided simulation's state against the log check's, press by press and firing by firing (round 70, agent A):
// - unaidedStateRows (`zmdlogs unaided <fixture…> --stack <owner:stack>` / `--kit-buff <owner:id>`; the
//   round-69-fire-chains report point 1 with the round-69-team-chains report point 5): per press of the owner, the
//   kit stack's value (or the kit buff's layers and frames left) just before the press in the check's replay
//   (BuffReplay.stateAt the frame before its logged one) and in the simulation (unaidedRun `atPress`: its state at
//   the press's start), DIFF where they part (round 69's Melting Flame and Kay's Naives each took a scratch script and
//   a record in unaided.ts; scripts/probes/kits/unaided-stack.ts now reads these rows).
// - triggerPairs (`--trigger <owner:trigger>`; the round-69-fire-chains report point 2): a kit trigger's firings in
//   the check's replay (ReplayProbe.refusals) and the simulation's (unaidedRun watchTriggers), paired nearest first
//   within a window, each unpaired one classed by the other side's refusal of the trigger near it (its reason and
//   condition, TriggerRefusal) or "no event", counted per class over the fixtures (round 69 classed Laevatain's
//   final_strike_absorb by hand).

import { FPS, remainingOf, type GameData, type TimelineState, type TriggerRefusal, type WatchedFiring } from "@efsim/engine";
import type { LogFixture } from "./zmdlogs.ts";
import type { LogBuffReplay } from "./logcheck.ts";
import { logBuffReplay } from "./logcheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { unaidedRun, type UnaidedHolds, type UnaidedPress } from "./unaided.ts";

/** What a state row reads: a kit stack (`owner:stack`) or a kit buff (`owner:id`, a KitBuffKey). */
export type UnaidedStateQuestion = { readonly stack: string } | { readonly kitBuff: string };

/** A kit buff's instances on a state: how many and the frames left of the longest (remainingOf); null where none. */
export type KitBuffAt = { readonly layers: number; readonly left: number } | null;

/** One press's state on both sides (unaidedStateRows). */
export interface UnaidedStateRow {
  readonly log: string;
  /** What it reads: a kit stack or a kit buff (`owner:…`). */
  readonly stack?: string;
  readonly kitBuff?: string;
  readonly press: UnaidedPress;
  /** The check's value just before the press's logged frame, and the simulation's at its start (undefined: dropped). */
  readonly check: number | null | KitBuffAt;
  readonly sim?: number | null | KitBuffAt;
  readonly diff: boolean;
}

/** A kit stack's value on a state (null: unset). */
function stackOn(st: TimelineState, spec: string): number | null {
  const at = spec.indexOf(":");
  return st.stacks[spec.slice(0, at)]?.[spec.slice(at + 1)] ?? null;
}

/** A kit buff's instances on a state (KitBuffAt). */
function kitBuffOn(st: TimelineState, spec: string): KitBuffAt {
  const at = spec.indexOf(":");
  const [owner, id] = [spec.slice(0, at), spec.slice(at + 1)];
  const mine = st.buffs.filter((b) => b.owner === owner && b.id === id);
  return mine.length ? { layers: mine.length, left: Math.round(remainingOf(mine, st.frame)) } : null;
}

const same = (a: UnaidedStateRow["check"], b: UnaidedStateRow["sim"]): boolean => (a === null || b === null || typeof a === "number" || typeof b === "number" ? a === b : a.layers === b?.layers);

/**
 * Per press of the question's owner (every press where the owner isn't on the team; `operators` narrows), the value just
 * before the press on each side: the log check's replay's state the frame before its logged frame, the simulation's at
 * its start. A kit buff differs where its layers do (the frames left are shown, not compared).
 */
export function unaidedStateRows(data: GameData, short: string, fx: LogFixture, q: UnaidedStateQuestion, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly operators?: readonly string[] } = {}): UnaidedStateRow[] {
  data = fixtureData(data, fx);
  const spec = "stack" in q ? q.stack : q.kitBuff;
  if (spec.indexOf(":") <= 0) throw new Error(`unaidedStateRows takes owner:${"stack" in q ? "stack" : "id"} (efsim kit <operator> lists them), not ${JSON.stringify(spec)}`);
  const read = (st: TimelineState) => ("stack" in q ? stackOn(st, spec) : kitBuffOn(st, spec));
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const sim = new Map<number, ReturnType<typeof read>>();
  const run = unaidedRun(data, short, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}), atPress: (st, i) => sim.set(i, read(st)) });
  const owner = spec.slice(0, spec.indexOf(":"));
  const onTeam = fx.team.some((b) => b.operator === owner);
  const out: UnaidedStateRow[] = [];
  run.presses.forEach((p, i) => {
    if (opts.operators?.length ? !opts.operators.includes(p.operator) : onTeam && p.operator !== owner) return;
    const st = replay.replay.stateAt(p.logged - 1);
    const check = st ? read(st) : null;
    const s = sim.get(i);
    out.push({ log: short, ...("stack" in q ? { stack: spec } : { kitBuff: spec }), press: p, check, ...(s !== undefined ? { sim: s } : {}), diff: s !== undefined && !same(check, s) });
  });
  return out;
}

const sec = (f: number) => (f / FPS).toFixed(2);
const shortSkill = (s: string) => s.replace(/^chr_\d+_[a-z]+_/, "");
const valueWords = (v: UnaidedStateRow["check"] | undefined, buff: boolean): string => (v === undefined ? "-" : v === null ? (buff ? "off" : "unset") : typeof v === "number" ? String(v) : `${v.layers} layer${v.layers === 1 ? "" : "s"} ${sec(v.left)} s left`);

/** `zmdlogs unaided --stack|--kit-buff`'s lines: per fight each press (`diff`: those that differ) and a count. */
export function unaidedStateLines(data: GameData, rows: readonly UnaidedStateRow[], opts: { readonly diff?: boolean } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out: string[] = [];
  for (const log of [...new Set(rows.map((r) => r.log))]) {
    const mine = rows.filter((r) => r.log === log);
    const sims = mine.filter((r) => "sim" in r);
    out.push(`${log}: ${mine.length} presses, ${sims.length} started in the simulation, ${sims.filter((r) => r.diff).length} differ (the check's value the frame before the logged press, the simulation's at its start)`);
    for (const r of mine) {
      if (opts.diff && !r.diff) continue;
      const p = r.press;
      out.push(`  ${sec(p.logged).padStart(7)} → ${p.start === null ? "dropped" : sec(p.start).padStart(7)}  ${name(p.operator)} ${shortSkill(p.skillId)}${p.as ? ` as ${shortSkill(p.as)}` : ""}${p.gate ? ` [${p.gate}]` : ""}  check ${valueWords(r.check, r.kitBuff !== undefined)}  sim ${valueWords(r.sim, r.kitBuff !== undefined)}${r.diff ? "  DIFF" : ""}`);
    }
  }
  const all = rows.filter((r) => "sim" in r);
  if (new Set(rows.map((r) => r.log)).size > 1) out.push(`${all.length} presses compared over the fights, ${all.filter((r) => r.diff).length} differ`);
  return out;
}

/** One firing of a trigger on either side, or a pair (triggerPairs). */
export interface TriggerPair {
  readonly log: string;
  /** The check's firing and the simulation's (frames), either absent for an unpaired one. */
  readonly check?: WatchedFiring;
  readonly sim?: WatchedFiring;
  /**
   * `paired` (within the window), `paired by its event` (the same event label within TRIGGER_EVENT_PAIR_FRAMES: the
   * simulation's press drifted), or for an unpaired firing why the other side lacks it: its refusal there (`refused
   * <reason>: <condition>`) or `no event`.
   */
  readonly class: string;
  /** The other side's refusal behind the class, where there was one. */
  readonly refusal?: TriggerRefusal;
}

/** A refusal's class: its reason and its condition with the numbers (not those inside an id) taken out, so one condition is one class. */
export function refusalClass(r: Pick<TriggerRefusal, "reason" | "detail">): string {
  return `refused ${r.reason}: ${r.detail.replace(/(?<![\w.])-?\d+(\.\d+)?(?![\w.])/g, "n")}`;
}

/** How far (frames) a firing pairs with the other side's, and an unpaired one looks for the other side's refusal. */
export const TRIGGER_PAIR_FRAMES = FPS;

/** How far (frames) a firing still pairs with the other side's on the same event (the simulation's presses drift: lock holds). */
export const TRIGGER_EVENT_PAIR_FRAMES = 5 * FPS;

/**
 * One fight's firings of a kit trigger (`owner:trigger`) on both sides, paired nearest first within `within` frames
 * (TRIGGER_PAIR_FRAMES), then the rest on the same event within TRIGGER_EVENT_PAIR_FRAMES; an unpaired firing is classed
 * by the nearest refusal of the trigger on the other side within `within` (a `by` refusal, another operator's event
 * the trigger doesn't take, left out), else `no event`.
 */
export function triggerPairs(log: string, check: { readonly firings: readonly WatchedFiring[]; readonly refusals: readonly TriggerRefusal[] }, sim: { readonly firings: readonly WatchedFiring[]; readonly refusals: readonly TriggerRefusal[] }, spec: string, within = TRIGGER_PAIR_FRAMES): TriggerPair[] {
  const at = spec.indexOf(":");
  const [owner, trigger] = [spec.slice(0, at), spec.slice(at + 1)];
  const mine = <T extends { readonly owner: string; readonly trigger: string }>(xs: readonly T[]) => xs.filter((x) => x.owner === owner && x.trigger === trigger);
  const [cf, sf] = [mine(check.firings), mine(sim.firings)];
  const [ci, sj] = [new Map<number, { j: number; late: boolean }>(), new Set<number>()];
  const pair = (reach: number, late: boolean) => {
    const cands = cf.flatMap((c, i) => sf.map((s, j) => ({ i, j, d: Math.abs(c.frame - s.frame) }))).filter((x) => x.d <= reach && !ci.has(x.i) && !sj.has(x.j) && (!late || cf[x.i]?.event === sf[x.j]?.event)).sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
    for (const x of cands) if (!ci.has(x.i) && !sj.has(x.j)) {
      ci.set(x.i, { j: x.j, late });
      sj.add(x.j);
    }
  };
  pair(within, false);
  pair(Math.max(within, TRIGGER_EVENT_PAIR_FRAMES), true);
  const why = (frame: number, refusals: readonly TriggerRefusal[]): Pick<TriggerPair, "class" | "refusal"> => {
    const r = mine(refusals).filter((x) => x.reason !== "by" && Math.abs(x.frame - frame) <= within).sort((a, b) => Math.abs(a.frame - frame) - Math.abs(b.frame - frame))[0];
    return r ? { class: refusalClass(r), refusal: r } : { class: "no event" };
  };
  const out: TriggerPair[] = [];
  cf.forEach((c, i) => {
    const j = ci.get(i);
    out.push(j !== undefined ? { log, check: c, sim: sf[j.j] as WatchedFiring, class: j.late ? "paired by its event" : "paired" } : { log, check: c, ...why(c.frame, sim.refusals) });
  });
  sf.forEach((s, j) => {
    if (!sj.has(j)) out.push({ log, sim: s, ...why(s.frame, check.refusals) });
  });
  const frameOf = (p: TriggerPair) => (p.check ?? p.sim)?.frame ?? 0;
  return out.sort((a, b) => frameOf(a) - frameOf(b));
}

/** A fight's triggerPairs from its replays: the check's with the trigger watched (a replay of its own), the simulation's. */
export function unaidedTriggerPairs(data: GameData, short: string, fx: LogFixture, spec: string, opts: { readonly assume?: Readonly<Record<string, string>>; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly within?: number } = {}): TriggerPair[] {
  data = fixtureData(data, fx);
  if (spec.indexOf(":") <= 0) throw new Error(`unaided --trigger takes owner:trigger (efsim kit <operator> lists its triggers), not ${JSON.stringify(spec)}`);
  const readings = opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {};
  const watched = logBuffReplay(data, fx, undefined, { ...readings, probe: { refusals: [spec] } });
  const plain = logBuffReplay(data, fx, readings);
  const run = unaidedRun(data, short, fx, { ...readings, replay: plain, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}), watchTriggers: [spec] });
  return triggerPairs(short, { firings: watched.replay.triggerFirings ?? [], refusals: watched.replay.triggerRefusals ?? [] }, { firings: run.firings ?? [], refusals: run.refusals ?? [] }, spec, opts.within);
}

/** `zmdlogs unaided --trigger`'s lines: per fight its counts (`list`: each unpaired firing), then the counts per class over the fights. */
export function triggerPairLines(pairs: readonly TriggerPair[], spec: string, opts: { readonly list?: boolean; readonly within?: number } = {}): string[] {
  const counts = (xs: readonly TriggerPair[]) => {
    const m = new Map<string, number>();
    for (const x of xs) {
      const k = x.check && x.sim ? x.class : `${x.check ? "the check's only" : "the simulation's only"}: ${x.class}`;
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    const rank = (k: string) => (k === "paired" ? 0 : k.startsWith("paired") ? 1 : 2);
    return [...m].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const out = [`${spec}: its firings in the log check's replay and the unaided simulation, paired within ${sec(opts.within ?? TRIGGER_PAIR_FRAMES)} s, then on the same event within ${sec(Math.max(opts.within ?? TRIGGER_PAIR_FRAMES, TRIGGER_EVENT_PAIR_FRAMES))} s; an unpaired one by the other side's refusal of the trigger near it, or no event:`];
  const logs = [...new Set(pairs.map((p) => p.log))];
  for (const log of logs) {
    const mine = pairs.filter((p) => p.log === log);
    out.push(`  ${log}: ${counts(mine).map(([k, n]) => `${k} ${n}`).join("; ") || "no firing on either side"}`);
    if (opts.list) for (const p of mine) if (!(p.check && p.sim)) out.push(`      ${p.check ? `check ${sec(p.check.frame)} s on ${p.check.event}` : `sim ${sec((p.sim as WatchedFiring).frame)} s on ${(p.sim as WatchedFiring).event}`}: ${p.class}${p.refusal ? ` (${sec(p.refusal.frame)} s on ${p.refusal.event})` : ""}`);
  }
  if (logs.length > 1) {
    out.push(`over the ${logs.length} fights:`);
    for (const [k, n] of counts(pairs)) out.push(`  ${k.padEnd(72)} ${String(n).padStart(5)}`);
  }
  return out;
}
