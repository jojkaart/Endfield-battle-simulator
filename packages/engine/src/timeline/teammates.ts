// Teammates' own basic attacks (accuracy plan B0; the owner, 2026-10-26: "the non-controlled operators do basic attacks
// on the enemies, though not quite at the pace the controlled operator does"): an operator that isn't controlled runs
// its basic-attack chain whenever its own action is over, and its own skills cut it at once (TimelineOptions.teammateAttacks).

import { activeAt } from "../buffs.ts";
import type { PendingAuto, Scheduled, TimelineContext, TimelineScenario, TimelineState } from "./state.ts";
import { timingOf } from "./context.ts";
import { exclusiveUntil, ownHitsLanded } from "./timing.ts";
import { runTriggers } from "./actions.ts";
import { castSkill } from "./casting.ts";
import { schedule } from "./schedule.ts";
import { engineReading, readingFrames } from "../assumptions.ts";
import { EngineError } from "../errors.ts";
import { FPS } from "../units.ts";
import { reachClass } from "./reach.ts";

/**
 * A teammate's pause after a chain it finished (frames): 6 s, set with the start delay (TEAMMATE_START_FRAMES) so the
 * model plays the logs' count of teammate steps in the logs' free time (round 67: the log check's presses forced at
 * their logged frames, packages/logs teammatesteps.ts; the evidence in docs/design/assumptions.md "teammate-pause").
 * The logs' pauses aren't one timer: inside a free stretch a full chain's next one starts a median 0.8 s later, but
 * many stretches have no attack at all; the one timer stands for both. The engine assumption `teammate-pause`
 * (packages/engine/src/assumptions.ts) switches it: 6s (this, the default), 6.5s (in-game test 101's share of free
 * time, 2026-11-16), 3.5s (2026-10-28), or any other value of its numeric range (`teammate-pause=5.2s`, round 68).
 */
export const TEAMMATE_PAUSE_FRAMES = 6 * FPS;

/** The teammates' pause under the scenario's reading of `teammate-pause`: its seconds (every reading is a number). */
export function teammatePauseFrames(ctx: TimelineContext): number {
  return readingFrames("teammate-pause", engineReading(ctx.scenario, "teammate-pause")) ?? TEAMMATE_PAUSE_FRAMES;
}

/**
 * A teammate's wait after it becomes free (frames): a swap away, its own action over (its exclusive time and its own
 * hits), the enemy back from an away stretch. By its reach class (its attack 1's, reach.ts reachClass): a melee
 * teammate 3.5 s, a ranged or far one 2 s; the logs' first step in a free stretch after an own skill comes a median
 * 2.5 s in for a melee teammate and 1.3 s for a ranged or far one, and many such stretches have none (round 67; with
 * the pause, fitted to the logs' steps per class after an own skill or a swap). At the fight's start the delay is
 * TEAMMATE_OPENING_FRAMES longer. Engine assumption `teammate-start`: `reach` (this, the default), `3.5s` (one delay
 * for every class, no longer opening; any other value of its numeric range the same way, round 68) or `at-once`
 * (none, the engine until round 67); the evidence in docs/design/assumptions.md "teammate-start".
 */
export const TEAMMATE_START_FRAMES: Readonly<Record<"melee" | "ranged" | "far", number>> = { melee: 3.5 * FPS, ranged: 2 * FPS, far: 2 * FPS };

/**
 * The fight's start: a teammate's start delay is this much longer (frames). The logs' first step after the fight's
 * opening comes a median 4.8 s in (melee 5.7 s, ranged 4.3 s) and half of those stretches of 8–16 s have none, against
 * 11–15% after an own skill (round 67; fitted to the logs' steps in those stretches).
 */
export const TEAMMATE_OPENING_FRAMES = 4 * FPS;

/** An operator's start delay as a teammate under the scenario's reading of `teammate-start` (`opening`: the fight's start). */
export function teammateStartFrames(ctx: TimelineContext, operator: string, opening = false): number {
  const r = engineReading(ctx.scenario, "teammate-start");
  if (r === "reach") return TEAMMATE_START_FRAMES[reachClass(ctx.data, operator) ?? "melee"] + (opening ? TEAMMATE_OPENING_FRAMES : 0);
  if (r === "at-once") return 0;
  const one = readingFrames("teammate-start", r);
  if (one === undefined) throw new EngineError(`teammate-start: no reading ${r}`);
  return one;
}

/**
 * A teammate becoming free at `frame` (the fight's start at frame 0): its chain's first step after the start delay
 * (teammateAttack). A teammate runs one chain: a state holds at most one pending `auto` per operator
 * (tests/teammate-invariants.test.ts); a caller that makes an operator free again or takes it under control goes
 * through controlChange, which drops what was pending.
 */
export function teammateStart(operator: string, frame: number): PendingAuto {
  return { kind: "auto", frame, clock: { operator }, operator, step: frame === 0 ? "opening" : "start" };
}

/**
 * A change of control at `frame` (drivers.ts applyAt's swap, casting.ts's takesControl cast): `left` becomes free and
 * starts its chain afresh (teammateStart), `taken` is controlled. Both lose an `auto` still pending from before: the
 * left operator's would run a second chain beside the fresh one, and the taken one's a second chain after a later swap
 * away from it (round 74: Laevatain's ultimate takes control while her own attack is pending, pushed past the ultimate
 * by her casts; from the swap away from her on she ran two chains, docs/open-problems.md's known model error of round
 * 71). Without teammate attacks the list is returned as it is.
 */
export function controlChange(ctx: TimelineContext, scheduled: readonly Scheduled[], left: string, taken: string, frame: number): readonly Scheduled[] {
  if (!ctx.scenario.options.teammateAttacks) return scheduled;
  return [...scheduled.filter((x) => x.kind !== "auto" || (x.operator !== left && x.operator !== taken)), teammateStart(left, frame)];
}

/** The chain's first step: what a buff maps the basic-attack input to, else the operator's attack 1. */
function chainHead(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): string | undefined {
  const mapped = st.buffs.find((b) => b.basicAttack !== undefined && b.owner === operator && b.cast === undefined && activeAt(b, frame))?.basicAttack;
  if (mapped) return mapped;
  const heads = (ctx.kits.get(operator)?.skills ?? []).filter((s) => s.kind === "basic" && !s.chainStep && !s.followUpOnly && timingOf(ctx, s.skillId).specification === 1);
  return (heads.find((s) => s.skillId === `${operator}_attack1`) ?? heads[0])?.skillId;
}

/** The last frame of the enemy-away stretch (TimelineScenario.enemyAway) a frame is in, if any. */
function awayUntil(scenario: TimelineScenario, frame: number): number | undefined {
  return (scenario.enemyAway ?? []).find((w) => frame >= w.from && frame <= w.to)?.to;
}

/**
 * A teammate's next basic attack (a scheduled `auto`): none while it's controlled (a swap away starts it again) or,
 * with a start delay, while the enemy is away (it becomes free again when the enemy is back); after its own action (its
 * exclusive time and its own hits); the chain's next step at its window, else, after a full chain and a pause, its
 * first step. Its hits are a teammate's (`controlledAtCast` someone else's: no Final Strike Stagger, no SP the data
 * gives only the controlled operator, the kits' not-controlled paths).
 */
export function teammateAttack(ctx: TimelineContext, st: TimelineState, x: PendingAuto): TimelineState {
  const op = x.operator;
  if (op === st.controlled) return st;
  // After its own action (its exclusive time and its own hits: the action's end, not clamped to now) and after becoming
  // free otherwise (`start`: the fight's start, a swap away, the enemy back), the start delay (engine assumption
  // teammate-start; `at-once`, the engine until round 67, attacked into an away stretch too).
  const delay = teammateStartFrames(ctx, op);
  const away = delay > 0 ? awayUntil(ctx.scenario, x.frame) : undefined;
  if (away !== undefined) return schedule(st, [{ ...x, frame: away + 1, step: x.step === "opening" ? "opening" : "start" }]);
  const cur = st.acting[op];
  const end = cur && !cur.auto ? Math.max(exclusiveUntil(ctx, { ...st, frame: cur.frame }, op), ownHitsLanded(st, op)) : -Infinity;
  const fresh = x.step === "start" ? x.frame + delay : x.step === "opening" ? x.frame + teammateStartFrames(ctx, op, true) : -Infinity;
  const go = Math.max(end + delay, fresh);
  if (go > x.frame) return schedule(st, [{ ...x, frame: go, step: delay > 0 ? "again" : "start" }]);
  const chain = st.chainNext[op];
  const next = cur?.auto && x.step === "next" && chain && chain.until >= x.frame ? chain : null;
  if (next && next.from > x.frame) return schedule(st, [{ ...x, frame: next.from }]);
  const skill = next?.skill ?? chainHead(ctx, st, op, x.frame);
  if (!skill) return st;
  const r = castSkill(ctx, st, op, skill, x.frame, false);
  const acting = r.state.acting[op];
  const cast = r.state.casts.at(-1);
  let s: TimelineState = {
    ...r.state,
    ...(acting ? { acting: { ...r.state.acting, [op]: { ...acting, auto: true as const } } } : {}),
    ...(cast?.operator === op ? { casts: [...r.state.casts.slice(0, -1), { ...cast, teammate: true as const }] } : {}),
  };
  const after = s.chainNext[op];
  s = schedule(s, [after ? { ...x, frame: Math.max(x.frame + 1, after.from), step: "next" } : { ...x, frame: exclusiveUntil(ctx, s, op) + teammatePauseFrames(ctx), step: "again" }]);
  return runTriggers(ctx, s, r.events, r.origin);
}
