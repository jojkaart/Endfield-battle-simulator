// The kit-buff replay of a logged fight (owner, 2026-10-22: "our engine
// should not rely on the log data for activating buffs. It should activate
// them based on the events that should trigger them."). The logged casts
// (logcasts.ts: operator, skill, start) are cast again in the engine's
// timeline at their logged frames, their logged landings at the logged
// frames (timeline/drivers.ts replayCast); their hits, the enemy's statuses, SP and
// the kits' triggers then run as in a simulation, and the instances of the
// kit buffs that stand for a game buff (KitBuff.gameBuff) are read off the
// timeline's state. The log check (logcheck.ts) takes their activity instead
// of the log's listing for the buffs the replay decides, and reports where
// the two disagree (leads: a log gap, or a kit trigger that's wrong).
//
// This file: replayKitBuffs (the replay's passes and its BuffReplay answers: landing, castFacts, instances) and the
// BuffReplay interface. Its parts (split by improvement round 14, a move only): castassembly.ts the casts it makes
// (assembleCasts and its passes, replayedCasts, withLoggedCasts, loggedCastFates), replayrun.ts one run (replayOnce,
// makeCast, replayedSkill, inferredPress, unloggedCasts, tailCuts, landingWatch, loggedEnemyHp), holdinputs.ts what
// holds its timers to the log (loggedTick, heldTicks, loggedLaneEnds, heldToLoggedEnds, runBounds), replaycrits.ts the
// crits the log leaves out (shownCrits, layerCrits, valueCrits), replayedhits.ts what it makes of the logged hits
// (replayedHits, disagreementRuns), landingpairs.ts the kit landings paired with the logged hits (pairKitLandings,
// round 21), counterfactual.ts a replay with casts cut (ReplayProbe.cutCasts). A doc citing "buffreplay.ts <function>" from before the split: the function's
// file is the one named here.

import {
  activeAt, advance, readingOf, LINK_FRAMES, lockOnSkill, maxEnergy, skillCosts, spAt, spCostAt, parseReactionEvent, effectiveKit, FPS, reaches,
  type EventLanding, type GameData, type LandedHit, type LandingInputs, type Modifier, type OperatorKit, type ReactionRecord, type RollRecord, type SkillType, type TargetDeathOptions, type TimelineContext, type TimelineScenario, type TimelineState, type TriggerRefusal, type WatchedFiring, type WindowEvent,
} from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";

import type { LoggedCast, Placement } from "./logcasts.ts";
import { loggedStagger } from "./replaysteps.ts";
import { carriedPastKill, readsTargets, type ReplayTargets } from "./targets.ts";
import { REPLAY_EDGE_MS, type AppliedStop, type BuffTrace, type Change, type KitBuffKey, type KitWindow, type StackTrace, type StatusTrace, type TriggerTrace, type WindowTrace } from "./replayrecord.ts";
import { comboHoldSpans, placeHolds, withoutGaps, statusBounds, statusLanes, tickBounds, type ClockWhy, type HoldBound, type PlacedHolds } from "./holds.ts";
import { type ReplayedCast, assembleCasts, batchedFrame, controlledFromLog, frameOf, listedWithValues, pullingPresses, replayedCasts, replayStops } from "./castassembly.ts";
import { HIDDEN_HOLD_SHARE, type LoggedLaneEnds, type TickEvents, consumedStatuses, endFollowsTick, heldStatusTicks, heldTicks, heldToLoggedEnds, loggedJoinedTicks, loggedStatusTicks, loggedLaneEnds, loggedPurges, loggedTickFrames, loggedTickLandings, msOfFrame, purgedByLog, runBounds, statusInstances } from "./holdinputs.ts";
import { type CritSource, buffDecidability, critTriggers, layerCrits, shownCrits, valueCrits } from "./replaycrits.ts";
import { type CastFlag, type ConsumedBuffs, type JumpDrop, type MadeRule, UNLOGGED_ROUNDS, type UnloggedCast, type WindowOpener, type EarlyCast, type ReplayInput, type ReplayRun, type SkippedCast, type TailKept, cutTails, forgetResume, loggedEnemyHp, makeCast, unloggedCasts, replayOnce, runOptionsAt, runStateAt } from "./replayrun.ts";
import { NO_LANDING } from "./replaykeys.ts";
import { type CheckSide, checkSide, killPurges, loggedNames, primaryParts } from "./enginecheck.ts";
import { awayWindows } from "./logtimes.ts";
import { pairStatusLandings, statusValueFits } from "./statuspairs.ts";
import { LANDING_NEAR_FRAMES, pairKitLandings, recordedTwins } from "./landingpairs.ts";
import { fixtureData } from "./fixturedata.ts";
import { windowHistoryOf, type WindowStretchRecord } from "./windowhistory.ts";
import { landedHits } from "@efsim/engine/core";



/**
 * The kit-buff replay of one fixture object (logBuffReplay, logcheck.ts LogBuffReplay around it). It belongs to the
 * fixture object it was made from: its maps and records key that object's `LogHit`s (and the placement's casts) by
 * identity, not by content, so the same log read twice (another readLogFixture without the memo, a `{ ...fx }` or a
 * JSON copy) is another fixture whose hits no entry here finds. A cache of replays keys the fixture by identity
 * (replaymemo.ts: identity plus content; readLogFixture's memo returns one frozen object per unchanged file), and a
 * test that copies a fixture replays the copy again (round 58, the round-57-test-time report point 6: round 57's
 * first memo keyed fixtures by content, and a bdf2 Corrosion test lost its matches; an hour's trace).
 */
export interface BuffReplay {
  /** The readings of open assumptions it replayed under (ReplayOptions.assume; none: every default). */
  readonly assume: Readonly<Record<string, string>>;
  /** Game buffs the replay decides, each with the team's kit buffs that stand for it (`operator:kit buff`). */
  readonly decided: ReadonlyMap<string, readonly string[]>;
  /** Game buffs a kit defines and the log lists that the replay can't decide, and why. */
  readonly undecided: ReadonlyMap<string, string>;
  /** Logged casts the engine couldn't cast (its error). */
  readonly failed: readonly { readonly cast: ReplayedCast; readonly error: string }[];
  /**
   * Casts that hit nothing the replay added (unloggedCasts: an assumption the log can't show): the skill each was made as,
   * its start in ms, and the logged cast that needs it.
   */
  readonly unlogged: readonly UnloggedCast[];
  /**
   * The logged casts the kit allows only after casts that hit nothing that unloggedCasts never looked at: its
   * UNLOGGED_ROUNDS were used (round 21, the tail-cut report point 3: a limit that bites shows as MISSED `rounds` lines,
   * not as a missing line). Absent where none.
   */
  readonly unloggedUnsearched?: readonly { readonly operator: string; readonly skillId: string; readonly start: number }[];
  /**
   * Replayed instances of a decided game buff reaching a logged hit's operator (or on the enemy) at it; null where the
   * replay doesn't answer: near a change (REPLAY_EDGE_MS), after the replay broke, where a crit the log doesn't give
   * decides it, and for a game buff the replay doesn't decide (BuffReplay.undecided; a kit buff's windows: kitWindows).
   * instancesWhy says which. A test of a timing fix near a kit buff's end asserts on kitWindows' end against the hits'
   * ms, not on this: within REPLAY_EDGE_MS of the end it is null by design (round 32, the round-33-typhoeus report
   * point 4: a test of the hover's end at the 5th shot's burst read null, one 100 s run lost).
   */
  instances(hit: Pick<LogHit, "t" | "operator">, gameBuff: string): number | null;
  /** As instances, with why there is no answer in place of null (round 19, the Camille report point 3: a test read null at every hit of an undecided buff). */
  instancesWhy(hit: Pick<LogHit, "t" | "operator">, gameBuff: string): number | { readonly unknown: string };
  /**
   * The main run's state at a frame (replayrun.ts runStateAt), and the timeline's damage options for an operator there
   * (runOptionsAt: modifiers with their sources, Stagger, the situation); null without a run. A view's or a reading's
   * "the replay at the log's time" (round 19, the slug report point 3).
   */
  stateAt(frame: number): TimelineState | null;
  /**
   * The final run's draws on the `chance` stream (TimelineState.rolls: a trigger's chance, a choose's option), whether
   * the log decided each (round 26, the Purrchena report point 1): the outcomes the log doesn't decide are seed 1's,
   * re-dealt by any change that adds or removes a draw before them (ROLL decision lines). Absent: no run (or a fake).
   */
  readonly rolls?: readonly RollRecord[];
  optionsAt(operator: string, frame: number): ReturnType<typeof runOptionsAt> | null;
  /** What the replay knows of a logged cast (placed: logcasts.ts), or why it knows nothing. */
  castFacts(cast: Pick<LoggedCast, "operator" | "skillId" | "start" | "kind">): ReplayCastFacts | { readonly unknown: string };
  /**
   * A logged hit's landing in the replay (its damage, modifiers and LandingFacts), or why there is none. The
   * placement's hits only: a status hit (a reaction, a Crush, a Breach, a Combustion tick) is paired with the replay's
   * status event by statuspairs.ts, not placed, so it reads "a hit the placement doesn't place" here; its landing is
   * the hit record's (`hitsOf(data, fixture)`'s `landing`, its `reaction.stacks` the stacks consumed; `zmdlogs hits
   * --kind crush` prints them; round 33, the round-35-freezes report point 2).
   */
  landing(hit: LogHit): LandedHit | { readonly unknown: string };
  /**
   * Why a logged hit's pinned landing never landed (landingWatch: the step that dropped it and its likeliest cause, or
   * why it was never pinned), or null: it landed, or it had no pinned landing. `landing`'s "a landing the replay didn't
   * land" stays the verdicts' reason; this is the views' (NOLAND).
   */
  droppedLanding(hit: LogHit): string | null;
  /** The logged casts the replay didn't make, and why (a tick, a slot's variant, its energy or state, …): SKIP lines. */
  readonly skipped: readonly SkippedCast[];
  /**
   * The casts ended after their last logged landing (engine assumption unlogged-tails `cut`: tailCuts), at that frame:
   * TAILCUT lines. `whiff`: the cast plays on and its landings from the frame after find no target (ReplayedCast.whiffs,
   * replayCast whiffFrom; replayrun.ts TAIL_WHIFF), TAILCUT `whiff` lines (round 56, the round-55-laevatain report
   * point 4: a cut that ends its cast and one that whiffs printed the same line).
   */
  readonly tailCuts: readonly { readonly cast: ReplayedCast; readonly frame: number; readonly whiff?: true }[];
  /** The casts with an unlogged tail that a guard of tailCuts kept whole, and the guard (the last round's run): TAILKEPT lines. */
  readonly tailsKept: readonly TailKept[];
  /**
   * Presses the log shows no hit of that the replay made from the listing (engine assumption hitless-presses
   * `inferred`: inferredPress), by their index in the timeline's casts, and why: their own landings stand for no damage
   * the game dealt (the log would show it), so the totals leave them out.
   */
  readonly inferred: ReadonlyMap<number, string>;
  /**
   * Every cast the replay made (the final run, in order): the assembled cast, the frame and the skill it was made as (a
   * slot's variant, a tick's real cast, an inferred press), its index in the timeline's casts, and why an inferred press
   * was made (`inferred`, as BuffReplay.inferred): the replay's own record of each decision, which the views read
   * (EVENT, INFER, MADE lines; `zmdlogs decisions`) instead of matching again (improvement round 14).
   */
  readonly made: readonly MadeCast[];
  /**
   * Where the crit the replay gave a logged hit's landing comes from (CritSource): the log's flag, or, where the log
   * gives none, which inference made it a logged crit (shownCrits, layerCrits, valueCrits), else none (the landing
   * doesn't crit in the replay the check reads).
   */
  critSource(hit: LogHit): CritSource;
  /**
   * A logged status hit's landing (a burst, reaction, physical status or Combustion tick): the replay's status damage of
   * its operator, kind and element paired with it (statuspairs.ts pairStatusLandings: one assignment over the fight,
   * within LANDING_NEAR_FRAMES, or STATUS_WIDE_FRAMES where the value fits; each landing once), or why there is none.
   */
  statusLanding(hit: LogHit): LandedHit | { readonly unknown: string };
  /**
   * The inputs the check reads a logged status hit's landing with where they aren't the landing's own (engine
   * assumption status-pairing `check`): the replay's modifiers at the logged hit's frame, for a pair that fits only
   * there (a burst the replay landed on the other side of a buff's edge than the game's). Null: the landing's own.
   */
  statusInputs?(hit: LogHit): LandingInputs | null;
  /**
   * Whether the replay's instances of a kit buff (`owner:id`, every kit buff of the team, KitBuff.gameBuff or not)
   * reaching a logged hit's operator change near the hit (REPLAY_EDGE_MS, and an expiry's REPLAY_EXPIRY_SLACK of its
   * life): its timing could be the replay's, not the game's.
   */
  kitBuffNearChange(hit: Pick<LogHit, "t" | "operator">, kitBuff: KitBuffKey): boolean;
  /**
   * The replay's instances of a kit buff (`key`: `owner:id`, a KitBuffKey, not one a cast carries) reaching an operator,
   * as windows in ms (`end` Infinity: never ended; `expired`: it ran out), for the buff timing report (bufftiming.ts).
   * The state is sampled at the logged hits and REPLAY_EDGE_MS either side: an end before it ran out is at the first
   * sample without it. Empty when the replay didn't run; a key without its owner (`twilight`) throws, naming the form
   * (round 56, the round-54-views-records report point 1: an id alone gave no windows, read as "the buff never ran").
   */
  kitWindows(key: KitBuffKey, operator: string): readonly KitWindow[];
  /** Whether the replay's Stagger starts or ends within REPLAY_EDGE_MS of a time (ms). */
  staggerNearChange(t: number): boolean;
  /** Kit buffs (`owner:id`) the replay can't judge, whatever the log lists: a trigger behind them it can't judge (undecidedBuff), and why. */
  readonly unjudgedKitBuffs: ReadonlyMap<string, string>;
  /**
   * Every landing of the replay (its own included: hits the log may not have), for the totals' comparison. A landing's
   * `frame` is where it landed; its cast's press is `stateAt(<the last landing's frame>)?.casts[landing.cast]?.frame`
   * (LandedHit.cast: an index into TimelineState.casts; a trigger's own landing has none), the frame a kit buff's use-up
   * reads (KitWindow.end).
   */
  readonly hits: readonly LandedHit[];
  /** The replay's status events (reactions, bursts, statuses), and the frames the enemy became Staggered. */
  readonly reactions: readonly ReactionRecord[];
  readonly staggers: readonly number[];
  /** The replay's Stagger windows (frames): where each began and ended (ran out, or ended by a refill or the log's calm hit). */
  readonly staggerSpans: readonly { readonly start: number; readonly end: number }[];
  /**
   * Where the replay held a Stagger the log lists past the engine's own (loggedStaggerSteps; frames): `engineUntil`, the
   * frame the engine's own would have ended, or null where it had none running (it ended earlier, or never began).
   */
  readonly staggerHolds: readonly { readonly frame: number; readonly engineUntil: number | null }[];
  /** Where the log's calm hit (or its bar back up) ended a Stagger the engine's own still had running (frames): `engineUntil`, the frame it would have ended. */
  readonly staggerCuts: readonly { readonly frame: number; readonly engineUntil: number }[];
  /** The frame the replay stopped at, if it couldn't go on (BuffReplay.failed says why). */
  readonly brokenAt: number | null;
  /**
   * Logged casts the replay made against the kit (CastFlag): a skill its kit says isn't available then, or one started
   * inside the operator's running action's uncuttable frames. The replay's state may be wrong from there on.
   */
  readonly castFlags: readonly CastFlag[];
  /**
   * With ReplayOptions.trace: each change of a traced kit buff's instances (start, end moved, gone), step by step.
   * Empty unless the replay was asked to trace that buff (`{ trace: [kitBuff] }`): a view naming what applied or ended
   * a window (hitexport.ts layerTraceWords) replays with the trace (the round-64-log-views report point 4).
   */
  readonly traces: readonly BuffTrace[];
  /** With ReplayOptions.trace `status:<status>` (`status:*` every one): each change of an enemy status, step by step (keyed by status and applier: a hold moves appliedAt). */
  readonly statusTraces: readonly StatusTrace[];
  /** With ReplayOptions.trace `trigger:<owner:id>`: each firing of a kit trigger and each shift of its ready frame, step by step. */
  readonly triggerTraces: readonly TriggerTrace[];
  /** With ReplayOptions.trace `stack:<owner:stack>`: each change of a kit stack's value, step by step (`zmdlogs replay --trace-stack`). */
  readonly stackTraces: readonly StackTrace[];
  /**
   * With ReplayOptions.trace `window:<operator>`: each change of its combo windows, their triggers and its skills' ready
   * frames, step by step (`zmdlogs replay --windows`). Empty without that trace, as every traced field here is (round
   * 33, the round-34-kay report point 2: a census read it untraced and found "no kept-out event" everywhere): pass
   * `trace: team.map((b) => \`window:${b.operator}\`)`.
   */
  readonly windowTraces: readonly WindowTrace[];
  /**
   * Every combo window's history in the final run, untraced (the engine's TimelineState.windowEvents, assembled as
   * stretches: windowhistory.ts WindowStretchRecord; round 52, the backlog-after-round-50 point 2 and the
   * round-51-combo-queue report point 3: the views and probes diffed window traces). Absent: no run (or a fake).
   */
  readonly windowHistory?: readonly WindowStretchRecord[];
  /** The final run's combo window events as the engine recorded them (TimelineState.windowEvents), `shut` ones included. Absent: no run. */
  readonly windowEvents?: readonly WindowEvent[];
  /** With ReplayProbe.refusals: the watched triggers' refusals in the final run (TimelineState.triggerRefusals). Absent: no run. */
  readonly triggerRefusals?: readonly TriggerRefusal[];
  /** With ReplayProbe.refusals: the watched triggers' firings in the final run (TimelineState.triggerFirings). Absent: no run. */
  readonly triggerFirings?: readonly WatchedFiring[];
  /**
   * The final run's timeline context, read-only (round 52, the round-51-combo-queue report point 2: gatesview.ts rebuilt
   * the kits' own windows from the data for the engine's iconQueue): what a view asks the engine about a replayed state
   * with (timing.ts windowOpen, iconQueue: a QueueContext; the scenario carries the run's readings). Absent: no run.
   */
  context?(): TimelineContext;
  /**
   * The slow-downs the replay's timeline applied (frames; a reset's cut and a path's ends and jumps in them), beside the
   * stop lists the log tools build for its casts (replayedCastStops): where they differ, the lists aren't the engine's.
   */
  readonly appliedStops: readonly AppliedStop[];
  /** The fight's hidden holds the replay placed (engine assumption hidden-holds, reading `placed`: holds.ts), else null. */
  readonly hiddenHolds: PlacedHolds | null;
  /** With the holds placed: each replayed instance of a kit buff or enemy status, and why it is a clock of them or not (holds.ts ClockWhy; `zmdlogs holds --why`). */
  readonly holdClocks?: readonly ClockWhy[];
  /**
   * With hidden-holds `log` (and `placed`, on top): each instance that reached its expiry, whether the replay kept it to
   * the log's end (heldToLoggedEnds, loggedEndOf) and why (an instance buff, layered, ticking, no run listed past it,
   * too long): the log-end side of `zmdlogs holds --why` (round 8: Xaihi's weapon instance in 5082 fell out silently).
   */
  readonly logEnds: readonly { readonly buff: string; readonly appliedAt: number; readonly end: number | null; readonly why: string }[];
  /**
   * The SP each logged cast lacked in the replay (its cost less the team's SP then; drivers.ts replayCast raises it to the
   * cost silently: docs/open-problems.md "Team SP"), for the casts that lacked any.
   */
  readonly spTopUps: readonly { readonly frame: number; readonly operator: string; readonly skillId: string; readonly sp: number }[];
  /**
   * Every ultimate the replay made, with its operator's ultimate energy in the replay: the bar at the press (`energy`,
   * the state advanced to its frame; replayCast spends it without the check, the game allowed the cast) against its
   * cost, and the energy the operator gained since its previous made ultimate or the fight's start (`gained`:
   * TimelineState.energyGained, before the cap, while not blocked), `first` the operator's first ultimate of the fight
   * (the energy it started with isn't in the log, the replay starts at 0). Round 43 (resources): a `gained` below the
   * cost after an earlier ultimate is a gain the kits miss; one far above it at every log's press bounds a gain from
   * above (resourcesview.ts). Absent: no run (or a fake).
   */
  readonly ultimates?: readonly UltimateEnergy[];
  /**
   * The casts made before the log began (ReplayedCast.beforeLog, replayrun.ts withCastBeforeLog): what they left
   * running is kept, their SP spend and team energy aren't (round 52, the round-51-energy report point 2). Absent: no
   * run (or a fake).
   */
  readonly beforeLog?: readonly { readonly operator: string; readonly skillId: string; readonly start: number }[];
  /** An operator's ultimate energy bar (resources.ts maxEnergy: its highest ultimate cost) in the replay's context; absent on a fake (energyview.ts then prints no cap). */
  energyCap?(operator: string): number;
  /**
   * The lock the operator's action running just after `from` puts on a start of `skillId`, on the path its cast will
   * play (timing.ts lockOnSkill: its jumps and ends still due taken), followed through the holds the replay applied up
   * to `until` (a press: the state re-read where the lock or the press comes, while that action still runs and has
   * moved since), with the replay's own context; null where no action of its own runs then (a teammate's own attack,
   * none). `skill` and `cast` name the action read (Acting.skill, Acting.cast). Round 44 (the round-43-time-gates report
   * point 1): gatesview.ts lockOf rebuilt it from states with a stand-in context. Absent on a fake.
   */
  gateAt?(operator: string, skillId: string, from: number, until: number): ReplayGate | null;
  /** The reaction levels the log shows that this replay was made with (ReplayOptions.reactionLevels; lostfacts.ts reads them). */
  readonly reactionLevels: NonNullable<TimelineScenario["loggedReactionLevels"]>;
  /** The landings' crits the check's pairing gave the final run (critPairs; TimelineScenario.pairedCrits; lostfacts.ts reads a status landing's there). */
  readonly pairedCrits: NonNullable<TimelineScenario["pairedCrits"]>;
  /**
   * The targets' deaths the replay made (the final run's death steps, in order: targets.ts targetDeaths), each with its
   * frame, why, the triggers that didn't run and the target that died (with the statuses per target): DEATH lines.
   */
  readonly deaths: readonly ReplayDeath[];
  /** With the statuses per target (target-statuses `per-target`: the second replay), what it was made with (ReplayOptions.targets). */
  readonly targets?: ReplayTargets;
}

/** A target's death the replay made (BuffReplay.deaths). */
export interface ReplayDeath {
  readonly frame: number;
  readonly why: string;
  readonly death: TargetDeathOptions;
  /** The landings its triggers' hits were pinned at (the moves' logged hits: their refs, their ms), and their operators. */
  readonly landings: readonly EventLanding[];
  readonly operators: readonly string[];
}

/** The lock a running action puts on a skill's start (BuffReplay.gateAt). */
export interface ReplayGate {
  readonly frame: number;
  readonly words: string;
  /** The action read: its skill and its cast's index (Acting.cast). */
  readonly skill: string;
  readonly cast?: number;
}

/** Rounds of following a running action through the holds that moved it (BuffReplay.gateAt). */
const GATE_ROUNDS = 6;

/** BuffReplay.gateAt over a run (its states at checkpoints, its context). */
function replayGate(run: Pick<ReplayRun, "ctx" | "checkpoints">, operator: string, skillId: string, from: number, until: number): ReplayGate | null {
  const first = runStateAt(run, from + 1);
  const action = first.acting[operator];
  if (!action || action.auto) return null;
  const same = (st: TimelineState) => {
    const cur = st.acting[operator];
    return cur && !cur.auto && cur.skill === action.skill && cur.cast === action.cast ? cur : undefined;
  };
  let st = first;
  let gate: { frame: number; words: string } | undefined;
  for (let i = 0; i < GATE_ROUNDS; i++) {
    gate = lockOnSkill(run.ctx, st, operator, skillId, from);
    // No action frees anyone before it began (round 149: Rossi's battle skill had, 142 frames before its own cast, and a
    // table of pauses counted from there read well).
    if (gate.frame < from) throw new Error(`${action.skill} cast at frame ${from} would free ${operator} for ${skillId} at frame ${gate.frame}, before the cast itself: its planned path is wrong (timing.ts plannedAction; ${gate.words})`);
    const probe = Math.min(gate.frame, until) - 1;
    if (probe <= st.frame) break;
    // Followed while the action still runs there and has moved since (a hold shifted it, a jump skipped frames).
    const later = runStateAt(run, probe);
    const [cur, was] = [same(later), same(st)];
    if (!cur || (cur.frame === was?.frame && (cur.skips?.length ?? 0) === (was?.skips?.length ?? 0))) break;
    st = later;
  }
  return gate ? { ...gate, skill: action.skill, ...(action.cast !== undefined ? { cast: action.cast } : {}) } : null;
}

/** An ultimate the replay made and its operator's energy then (BuffReplay.ultimates). */
export interface UltimateEnergy {
  readonly frame: number;
  readonly operator: string;
  readonly skillId: string;
  /** Its energy cost (skillCosts). */
  readonly cost: number;
  /** The operator's bar at the press. */
  readonly energy: number;
  /**
   * Energy lost to its full bar since its previous made ultimate (TimelineState.energyOverflow): `energy + overflow` is
   * what an uncapped bar would hold, the upper bound's measure (not `gained`: a kit's clearEnergy, Arcane's array end,
   * takes energy from the bar that `gained` still counts).
   */
  readonly overflow: number;
  /** Energy gained since the operator's previous made ultimate (after it), or since the fight's start. */
  readonly gained: number;
  /** `gained` by its source (TimelineState.energyGained's: `sp` the team's spent natural SP, `kit` a kit's grant, …). */
  readonly sources: Readonly<Record<string, number>>;
  /**
   * Energy its grants would have given while its gain was blocked, since its previous made ultimate, by source
   * (TimelineState.energyBlocked; round 52, the round-51-energy report point 2: "was a gain blocked?" took a scratch
   * script). Absent in a record kept before round 52.
   */
  readonly blocked?: Readonly<Record<string, number>>;
  /** The operator's first made ultimate of the fight. */
  readonly first: boolean;
  /** Pressed before the log's first hit (ReplayedCast.beforeHits: made without the energy check). */
  readonly beforeHits: boolean;
}

/** An ultimate whose bar was short of its cost by more than this (energy points): a lack (the bar's rounding aside). */
export const ENERGY_LACK_MARGIN = 0.5;

/** The energy a made ultimate lacked: its cost less its operator's bar at the press (0 where it had enough). */
export const energyLack = (u: Pick<UltimateEnergy, "cost" | "energy">): number => Math.max(0, u.cost - u.energy);

/** Whether an ultimate's lack reads as a gain the kits miss: not its operator's first (start energy unknown), not before the log's first hit. */
export const laterUltimate = (u: Pick<UltimateEnergy, "first" | "beforeHits">): boolean => !u.first && !u.beforeHits;

/** A cast the replay made (BuffReplay.made). */
export interface MadeCast {
  readonly cast: ReplayedCast;
  /** The frame it was made at. */
  readonly frame: number;
  /** The skill it was made as (the cast's own skillId, or another the replay chose: replayrun.ts makeCast). */
  readonly skillId: string;
  /** Its index in the timeline's casts. */
  readonly index: number;
  /** A hitless press made from the listing (hitless-presses `inferred`): why. */
  readonly inferred?: string;
  /** The branch of replayrun.ts replayedSkill that chose its skill (MADE_RULES says each), where one did. */
  readonly rule?: MadeRule;
  /** The kit jumps its logged landings contradicted, which the engine dropped (JUMPDROP lines). */
  readonly dropped?: readonly JumpDrop[];
  /** The kit jumps it kept with pinned landings in the part they skip, which land beside the jumped-to path (BOTHPATHS lines). */
  readonly keptSkipped?: readonly JumpDrop[];
  /** The combo window an opener logged inside its own slow-down opened, which it took at its press (replayrun.ts openerAhead): OPENER lines. */
  readonly openers?: readonly WindowOpener[];
  /** Made before the replay's own cooldown had its skill ready (replayrun.ts cooldownEarly): COOLDOWN lines. */
  readonly early?: EarlyCast;
  /** A combo's window at its press, the state advanced to its frame (replayrun.ts makeCast's windowCount): its count, or null where it was shut (replayCast then opens one counting 1). Absent for other kinds. */
  readonly window?: number | null;
  /** The Link stacks it used (Cast.link; absent: none): LINK lines. */
  readonly link?: number;
  /**
   * The team's Link stacks gained from its frame to the next cast's (TimelineState.link's new expiries, each at its
   * expiry less LINK_FRAMES): where a stack came from, beside the cast that took it (totals-off report point 1: db87's
   * Link went to a phantom normal_skill, found by a scratch script over the replay's landings).
   */
  readonly linkGained?: readonly { readonly frame: number; readonly n: number }[];
}

/** The Link stacks gained between two states (new expiries in TimelineState.link, by the frame each was gained). */
export function linkGains(before: Pick<TimelineState, "link">, after: Pick<TimelineState, "link">): { frame: number; n: number }[] {
  const left = [...before.link];
  const gained = new Map<number, number>();
  for (const f of after.link) {
    const i = left.indexOf(f);
    if (i >= 0) left.splice(i, 1);
    else gained.set(f - LINK_FRAMES, (gained.get(f - LINK_FRAMES) ?? 0) + 1);
  }
  return [...gained].sort((a, b) => a[0] - b[0]).map(([frame, n]) => ({ frame, n }));
}

/** A fact the replay knows, or why it doesn't (the log check then tries alternatives, labelled with the reason). */
export type Fact<T> = { readonly value: T } | { readonly unknown: string };

/**
 * What the replay knows of one logged cast: facts the log doesn't list, which the log check reads instead of trying
 * alternatives. A fact the replay's own timing could change (a Link stack or a consumable buff starting, ending or
 * used by another cast within REPLAY_EDGE_MS of the cast, as for the kit buffs it decides) is unknown.
 */
export interface ReplayCastFacts {
  /** Its index in the replay's cast list. */
  readonly index: number;
  /** The Link stacks it used (Cast.link; 0: none). */
  readonly link: Fact<number>;
  /** A combo's window count as the replay had it open (unknown when the replay saw no window: replayCast opens one counting 1). */
  readonly windowCount: Fact<number>;
  /** The kit buffs it consumed (KitBuff.consumedBy: they act on its hits only). */
  readonly consumed: Fact<ConsumedBuffs>;
}

/** The facts of a trigger's hits: of no cast (timeline/actions.ts: a trigger's `hits` action lands hits without one). */
const TRIGGERED: ReplayCastFacts = { index: -1, link: { value: 0 }, windowCount: { unknown: "a trigger's hits, of no cast" }, consumed: { value: { buffs: [], modifiers: [] } } };

/** The label of a hit whose reading may rest on an enemy HP the replay doesn't know (unknownFacts). */
export const ENEMY_HP_UNKNOWN = "enemy HP unknown";

/**
 * Facts the replay doesn't know that a team member's kit reads, per operator (backlog after round 11 point 7: Chen
 * Qianyu's P1 and Alesh's P5 were off in every stage fight, read as full HP, found only through a ratio cluster): the
 * enemy's HP where loggedEnemyHp can't tell it (no kill's total, not the data's Max HP) while the operator's kit
 * (weapon and gear included) has an `enemyHpBelow` condition, which the replay then reads as full HP (situation.ts
 * enemyHpAt: 1 before the first entry). A label for the views and the hit records only: the verdicts don't take it (an
 * alternative reading would move them; the backlog keeps that step).
 */
export function unknownFacts(data: GameData, fx: LogFixture, assume: Readonly<Record<string, string>> = {}): ReadonlyMap<string, readonly string[]> {
  data = fixtureData(data, fx);
  const out = new Map<string, string[]>();
  const hp = loggedEnemyHp(data, fx, readingOf(assume, "enemy-hp"));
  if (hp?.length) return out;
  for (const b of fx.team) {
    const kit = effectiveKit(data, b);
    if (kit && JSON.stringify(kit).includes('"enemyHpBelow"')) out.set(b.operator, [`${ENEMY_HP_UNKNOWN}: the replay reads full HP for its kit's enemyHpBelow conditions (no kill's total, not the data's Max HP: loggedEnemyHp)`]);
  }
  return out;
}

export interface ReplayOptions {
  /**
   * Modifiers a logged hit's landing takes on top of the timeline's (TimelineScenario.loggedModifiers): the log's effects
   * no kit models, for the simulation of the logged casts (logcheck.ts simulateLog). Absent: the kits' alone.
   */
  readonly loggedModifiers?: (hit: LogHit) => readonly Modifier[];
  /**
   * Arts reaction levels the log shows where the replay's differ (TimelineScenario.loggedReactionLevels: logcheck.ts
   * loggedReactionLevels finds them), at the replay's own landings of those reactions. Absent: the replay's own.
   */
  readonly reactionLevels?: TimelineScenario["loggedReactionLevels"];
  /**
   * Readings of open assumptions to replay under (TimelineOptions.assume): the kits' and the engine's own
   * (packages/engine/src/assumptions.ts, e.g. control-immunity), for measuring a reading on the logs. Absent: the defaults.
   */
  readonly assume?: Readonly<Record<string, string>>;
  /**
   * Kit buffs (`owner:id`) whose instances' expiries to trace step by step (BuffReplay.traces; `zmdlogs replay
   * --trace-buff`), and enemy statuses (`status:<status>`, `status:*`: BuffReplay.statusTraces).
   */
  readonly trace?: readonly string[];
  /**
   * More bounds on the hidden holds (hidden-holds `placed`/`holds`), beside the replay's own clocks: clocks only a reading
   * of the hits' damage shows (logcheck.ts logBuffReplay: Corrosion's ramp steps, rampsteps.ts rampBounds).
   */
  readonly holdBounds?: readonly HoldBound[];
  /**
   * The statuses per target (target-statuses `per-target`): each logged landing's targets and each kill's, from the
   * first replay's assignment (logcheck.ts logBuffReplay's second pass; enginecheck.ts replayTargets). Absent: one enemy.
   */
  readonly targets?: ReplayTargets;
  /** What only a probe or a counterfactual asks of the replay (ReplayProbe), forwarded whole by every layer. */
  readonly probe?: ReplayProbe;
}

/**
 * The replay's options only a probe or a counterfactual sets (round 36 of the friction rounds, the round-35-friction-b
 * report point 1: `orderAt` had to be named in two Picks of logcheck.ts, and left out of one it was dropped without an
 * error). logcheck.ts (logBuffReplay, LogReplayOptions) and snapshotentry.ts (composeCheck) forward `probe` whole, and
 * replayrun.ts hands the scenario what it takes of it: a new probe field changes this interface and its reader alone.
 */
export interface ReplayProbe {
  /**
   * A counterfactual (round 21, the tail-cut report point 2): these made casts ended after their last logged landing on
   * top of the replay's own tail cuts, the replay made again with them (TAILCUT lines name them), so a view can ask what
   * the log loses without a tail (counterfactual.ts, `zmdlogs decisions --why-kept`). A cast by its operator, skill and
   * start (ms, ±1). Absent: the replay's own cuts only.
   */
  readonly cutCasts?: readonly { readonly operator: string; readonly skillId: string; readonly start: number }[];
  /**
   * A probe's order inside frames (TimelineScenario.orderAt, schedule.ts dueBefore): frame → the operators whose items
   * of a step there go first, in that order, after the pinned landings' logged ms and Stagger bars and before the
   * operator ID, unpinned landings included (round 35, the backlog-after-round-34 point 2:
   * scripts/probes/order/flip-batches.ts rewrote the fixture's logged ms instead). Absent: the order as always.
   */
  readonly orderAt?: Readonly<Record<number, readonly string[]>>;
  /**
   * Kit triggers whose refusals to record (`owner:id`, `owner:*` every one of an operator's; TimelineScenario.watchTriggers):
   * each event a trigger's `on` matched that its `by`, cooldown, count, per-cast limit, `if` or chance refused
   * (BuffReplay.triggerRefusals; round 52, the backlog-after-round-50 point 3: `zmdlogs followups`' LOGONLY lines).
   * A record only: the replay's decisions are the same. Absent: none recorded.
   */
  readonly refusals?: readonly string[];
  /**
   * Operators' kit buffs (`owner:id`) run with another duration in seconds (KitBuff.duration) in the replay, the
   * placement as always (round 54, the round-53-laevatain report point 4: `zmdlogs gating --long` runs a gating buff
   * long, so no early end of the kit's drops a later hold from its trace; a scratch kit edit and a dataOverride
   * before). A probe's replay only. Absent: the kits' own.
   */
  readonly buffSeconds?: Readonly<Record<string, number>>;
}

/** The game data with these operators' kit buffs (`owner:id`) lasting these seconds (ReplayProbe.buffSeconds). */
function withBuffSeconds(data: GameData, seconds: Readonly<Record<string, number>>): GameData {
  const operators = { ...data.kits.operators };
  for (const [spec, s] of Object.entries(seconds)) {
    const i = spec.lastIndexOf(":");
    const owner = spec.slice(0, i);
    const kit = operators[owner];
    if (i <= 0 || !kit?.buffs.some((b) => b.id === spec.slice(i + 1))) throw new Error(`ReplayProbe.buffSeconds ${spec}: no such operator kit buff (owner:id)`);
    operators[owner] = { ...kit, buffs: kit.buffs.map((b) => (b.id === spec.slice(i + 1) ? { ...b, duration: s } : b)) };
  }
  return { ...data, kits: { ...data.kits, operators } };
}

/**
 * How long (ms) before an away stretch the log may stop listing an entity-held debuff (KitBuff.targetCheck) for the
 * replay to read its end there (reading `listed`): the enemy no longer a target while it is still hit. Si's boss
 * (eny_0134_jsspsi) leaves 0.2–3.6 s after its second-phase damage share is dealt (3aa6 0.20, e989 1.74, a9d7 3.57 s:
 * scripts/probes/entities/jsspsi-phases.ts); pending/zmdlogs-e9896c8d02be.json's Vesperwings listed to 69.19 s,
 * the stretch from 70.93 s.
 */
export const TARGET_LOSS_LEAD_MS = 4000;

/** Where an entity-held enemy buff (KitBuff.targetCheck) loses its target: from `frame` its next check ends it. */
export interface TargetLoss {
  readonly owner: string;
  readonly id: string;
  /** Frames between the entity's checks, from the instance's application. */
  readonly every: number;
  readonly frame: number;
}

/**
 * The frames at which the replay's entity-held enemy buffs (KitBuff.targetCheck) lose their target, by the reading of
 * each one's kit assumption: `away`, the frame after each away stretch's last logged hit (logtimes.ts awayWindows:
 * the replay's enemy gone, enemy-away); `listed`, the frame of the buff's last listing (its logged names from its
 * owner) before the stretch where that comes within TARGET_LOSS_LEAD_MS of it, else as `away`; `kept`, none.
 * pending/zmdlogs-e9896c8d02be.json: Camille's Vesperwings kept through 19.67–43.14 s (no purge: the stretch is longer
 * than PURGE_GAP_MS) and 70.93–84.83 s, where the log lists none (its 45.29 s and 85.87 s Laevatain hits, Arcane's
 * 86.65 s Heat burst); under `listed` from 69.19 s, as the log.
 */
export function targetLosses(kits: readonly OperatorKit[], fx: LogFixture, assume: Readonly<Record<string, string>> | undefined): TargetLoss[] {
  const away = awayWindows(fx);
  if (away.length === 0) return [];
  const out: TargetLoss[] = [];
  for (const kit of kits) {
    for (const def of kit.buffs) {
      if (!def.targetCheck || def.target !== "enemy") continue;
      const reading = readingOf(assume, def.targetCheck.assumption, kit.assumptions ?? []);
      if (reading !== "away" && reading !== "listed") continue;
      const names = new Set(loggedNames(fx, def));
      // Its listings (a boundary effect at a run's own start says nothing of its end), in time order.
      const listings = fx.hits
        .filter((h) => [...h.effects, ...h.boundaryEffects.filter((e) => e.since !== h.t)].some((e) => e.source === kit.operator && names.has(e.buff)))
        .map((h) => h.t)
        .sort((x, y) => x - y);
      for (const w of away) {
        const last = listings.filter((t) => t <= w.from).at(-1);
        const listed = reading === "listed" && last !== undefined && w.from - last <= TARGET_LOSS_LEAD_MS;
        out.push({ owner: kit.operator, id: def.id, every: Math.max(1, Math.round(def.targetCheck.every * FPS)), frame: listed ? frameOf(last) : frameOf(w.from) + 1 });
      }
    }
  }
  return out;
}

/**
 * The state with each entity-held enemy buff on at a target loss (targetLosses) inside (st.frame, `frame`] ended at its
 * entity's first check from there (pinned: the log decides the loss). Its triggers on ending run as on any end.
 */
export function lostTargets(st: TimelineState, frame: number, losses: readonly TargetLoss[]): TimelineState {
  const due = losses.filter((l) => l.frame > st.frame && l.frame <= frame);
  if (due.length === 0) return st;
  let changed = false;
  const buffs = st.buffs.map((b) => {
    const l = due.find((x) => b.target === "enemy" && b.owner === x.owner && b.id === x.id && b.appliedAt < x.frame && b.expiresAt > x.frame);
    if (!l) return b;
    const check = b.appliedAt + Math.ceil((l.frame - b.appliedAt) / l.every) * l.every;
    if (check >= b.expiresAt) return b;
    changed = true;
    return { ...b, expiresAt: check, pinned: true as const };
  });
  return changed ? { ...st, buffs } : st;
}

export function replayKitBuffs(data: GameData, fx: LogFixture, placement: Placement, opts: ReplayOptions = {}): BuffReplay {
  data = fixtureData(data, fx);
  if (opts.probe?.buffSeconds) data = withBuffSeconds(data, opts.probe.buffSeconds);
  const listed = listedWithValues(fx);
  const kits = fx.team.flatMap((b) => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  // Which kit buffs the replay decides, and why not the others (replaycrits.ts buffDecidability: one place for a reason).
  const { decided, undecided, unjudgedKitBuffs } = buffDecidability(kits, fx, listed);
  const failed: { cast: ReplayedCast; error: string }[] = [];
  const edge = frameOf(REPLAY_EDGE_MS);
  const team = fx.team.map((b) => b.operator);
  // What the replay knows of each cast and logged landing (the log check reads them: castFacts, landing).
  const facts = new Map<ReplayedCast, ReplayCastFacts>();
  const failedCasts = new Set<ReplayedCast>();
  // Each logged hit's kit landing, by its index in fx.hits (landingpairs.ts pairKitLandings).
  let landed = new Map<number, LandedHit>();
  const kitIds = [...decided].flatMap(([g, defs]) => defs.map((d) => ({ g, owner: d.split(":", 2)[0] as string, id: d.split(":", 2)[1] as string })));
  // Game buffs a trigger on crits is behind (critTriggers): where a landing's crit isn't logged, the replay bounds them.
  const critDependent = new Set(kitIds.filter(({ owner, id }) => critTriggers(kits.find((k) => k.operator === owner) as OperatorKit, id).length > 0).map((x) => x.g));
  const assembled = assembleCasts(data, fx, placement, kits, opts.assume);
  const control = controlledFromLog(placement, assembled, kits, data);
  const stagger = loggedStagger(fx);
  const logged = control?.casts ?? assembled;
  // With the casts that hit nothing the log needs (unloggedCasts), added below.
  let casts: readonly ReplayedCast[] = logged;
  // Engine assumption hidden-holds: with `log`, the buffs the log lists past their expiry run on to its end (heldToLoggedEnds).
  const holdsReading = readingOf(opts.assume, "hidden-holds");
  const hiddenHolds = holdsReading === "log" || holdsReading === "placed";
  // With `placed` (and `holds`, the placed holds alone), the world holds placed once for every timer (holds.ts), from a first replay without them.
  const placing = holdsReading === "placed" || holdsReading === "holds";
  let worldHolds: readonly { readonly frame: number; readonly frames: number }[] = [];
  let placedHolds: PlacedHolds | null = null;
  // Why each replayed instance is or isn't a clock of the placement (BuffReplay.holdClocks).
  const holdClocks: ClockWhy[] = [];
  const noEnds = (): LoggedLaneEnds => ({ runs: new Map(), hits: [], decided: new Map(), why: new Map() });
  // Placing, the first replay keeps no buff to the log's end: its expiries are the clocks' (runBounds).
  let laneEnds: LoggedLaneEnds = hiddenHolds && !placing ? loggedLaneEnds(fx) : noEnds();
  const clockEnds: LoggedLaneEnds = placing ? loggedLaneEnds(fx) : laneEnds;
  const kitDefs = new Map(kits.flatMap((k) => k.buffs.map((d) => [`${k.operator}:${d.id}`, d] as const)));
  // Engine assumption logged-purges: with `log`, the enemy-side kit buffs end where the log shows the enemy shedding
  // the team's debuffs (purgedByLog); with `log-kills`, also at each logged kill of a fight against several targets
  // under one id (killPurges; none where several-targets reads `targets`: a kill ends its own target's only).
  const purgeReading = readingOf(opts.assume, "logged-purges");
  const purges = purgeReading === "log" || purgeReading === "log-kills" ? [...new Set([...loggedPurges(fx), ...(purgeReading === "log-kills" ? killPurges(fx, opts.assume) : [])])].sort((a, b) => a - b) : [];
  // Kit assumptions on KitBuff.targetCheck: an entity-held debuff ends at its entity's check after the enemy left (targetLosses).
  const losses = targetLosses(kits, fx, opts.assume);
  // Replay assumption status-ticks: with `logged`, the enemy's Combustion ticks taken from the log's (heldStatusTicks).
  const statusTicks = readingOf(opts.assume, "status-ticks") === "logged" ? loggedStatusTicks(fx) : new Map<string, number[]>();
  // A purge at a logged kill of a fight read per target spares the debuffs the game carries past a death (targets.ts carriedPastKill: Si's Artful Intent).
  const spare = carriedPastKill(fx, opts.assume, purges);
  const purged = (st: TimelineState, frame: number) => purgedByLog(st, frame, purges, spare);
  const held = (st: TimelineState, frame: number) => lostTargets(purged(heldToLoggedEnds(data, heldStatusTicks(heldTicks(st, frame, tickEvents), frame, statusTicks), frame, laneEnds, kitDefs), frame), frame, losses);
  const tickEvents: TickEvents = { events: loggedTickFrames(kits, logged), landings: loggedTickLandings(kits, placement), joined: loggedJoinedTicks(kits, placement), endFollows: endFollowsTick(kits) };
  const shownByHits = shownCrits(kits, fx, placement);
  const byLayers = new Map([...shownByHits, ...layerCrits(kits, fx, placement, shownByHits)]);
  const byValues = valueCrits(kits, fx, placement, byLayers);
  const shown = new Map([...byLayers, ...byValues]);
  const sampleFrames = [...new Set(fx.hits.flatMap((h) => [frameOf(h.t) - edge, frameOf(h.t), frameOf(h.t) + edge]))].filter((f) => f >= 0).sort((a, b) => a - b);
  const input: ReplayInput = { data, fx, opts, control, kitIds, team, edge, sampleFrames, crits: shown, stagger, hitsInOrder: [...fx.hits].sort((a, b) => a.t - b.t) };
  /** A replay of the casts (by default the logged ones with the unlogged casts found so far), the holds as placed so far. */
  // The landings' crits the check's pairing gives (critPairs), once the casts are settled: every run after takes them.
  let pairedCrits: NonNullable<TimelineScenario["pairedCrits"]> = [];
  // `resume`: a run cutTails' replays may resume from, or one of them (replayrun.ts ReplayPass.resumable and from).
  const run = (crit: "never" | "always", list: readonly ReplayedCast[] = casts, resume: { readonly resumable?: true; readonly from?: ReplayRun } = {}) => replayOnce(input, { crit, casts: list, worldHolds, held, pairedCrits, ...resume });
  /**
   * The pairs whose logged hit's crit the log gives or the replay reads (ReplayInput.crits), on landings no ref pins
   * and with damage of their own (not Fixed DMG: Si's Inksoul burst, a record's share, never crits). The engine finds a
   * landing by its operator, skill, hit id and frame: a kit landing also by its place among its unpinned twins there
   * (`nth`, in landing order: Rossi's Seething Blood extras, Avywenna's returning lances); a status landing by its
   * element, and where the run has more unpinned status landings at one key than pairs with a known crit, none there
   * takes one.
   */
  const critPairs = (r: ReplayRun, kit: ReadonlyMap<number, LandedHit>, status: ReadonlyMap<LogHit, LandedHit>): NonNullable<TimelineScenario["pairedCrits"]> => {
    const text = (l: LandedHit) => `${l.operator}|${l.skillId}|${l.skillId.startsWith("reaction:") ? l.element : l.hitId}|${l.frame}`;
    const landings = new Map<string, number>();
    const nth = new Map<LandedHit, number>();
    for (const l of landedHits(r.st)) {
      if (l.ref !== undefined) continue;
      const n = landings.get(text(l)) ?? 0;
      nth.set(l, n);
      landings.set(text(l), n + 1);
    }
    const crit = (i: number) => (fx.hits[i] as LogHit).crit ?? shown.get(i) ?? null;
    const out: { operator: string; skillId: string; hitId: string; frame: number; nth?: number; crit: boolean }[] = [];
    for (const [i, l] of kit) {
      const c = crit(i);
      if (c !== null && l.ref === undefined && l.fixed === undefined) out.push({ operator: l.operator, skillId: l.skillId, hitId: l.hitId, frame: l.frame, nth: nth.get(l) ?? 0, crit: c });
    }
    const index = new Map(fx.hits.map((h, i) => [h, i]));
    const statusPairs = [...status].flatMap(([h, l]) => {
      const c = crit(index.get(h) as number);
      return c === null || l.ref !== undefined ? [] : [{ operator: l.operator, skillId: l.skillId, hitId: l.element, frame: l.frame, crit: c, key: text(l) }];
    });
    const paired = new Map<string, number>();
    for (const p of statusPairs) paired.set(p.key, (paired.get(p.key) ?? 0) + 1);
    for (const { key, ...p } of statusPairs) if (paired.get(key) === landings.get(key)) out.push(p);
    return out;
  };
  let main = kits.length > 0 ? run("never", casts, { resumable: true }) : null;
  // Hitless presses the first replay made from the listing (inferredPress): marked, so the press after one is the
  // variant it pulls (pullingPresses: Si's Initial Stroke after an inferred battle skill), and the replay made again.
  const inferredPresses = new Set(main?.made.filter((m) => m.inferred !== undefined).map((m) => m.c) ?? []);
  if (main && inferredPresses.size) {
    casts = pullingPresses(kits, placement, casts.map((c) => (inferredPresses.has(c) ? { ...c, inferred: true as const } : c)));
    main = run("never", casts, { resumable: true });
  }
  // Engine assumption unlogged-tails: with `cut`, a cast whose later landings the log has none of ends after its last
  // logged one (replayrun.ts cutTails: one cast at a time, the replay made again after each, a cut undone where its
  // replay loses a logged hit's landing). What the guards kept on the run the cuts ended with: TAILKEPT lines.
  const tailsReading = readingOf(opts.assume, "unlogged-tails");
  let cuts = new Map<ReplayedCast, number>();
  let tailsKept: TailKept[] = [];
  if (main) ({ main, casts, cuts, kept: tailsKept } = cutTails(main, casts, (list, from) => run("never", list, { resumable: true, from }), fx, placement, tailsReading));
  // No replay resumes from the last one: its saved states go.
  if (main) forgetResume(main);
  // The counterfactual's cuts (ReplayProbe.cutCasts), each at its cast's last logged landing as tailCuts would.
  if (main && opts.probe?.cutCasts?.length) {
    const wanted = (c: ReplayedCast) => opts.probe?.cutCasts?.some((x) => x.operator === c.operator && x.skillId === c.skillId && Math.abs(x.start - c.start) <= 1);
    let changed = false;
    casts = casts.map((c) => {
      if (c.cutAt !== undefined || !c.landings.length || !wanted(c)) return c;
      const frame = Math.max(...c.landings.map((l) => l.frame));
      const cut = { ...c, cutAt: frame };
      cuts.set(cut, frame);
      tailsKept = tailsKept.filter((k) => k.cast !== c);
      changed = true;
      return cut;
    });
    if (changed) main = run("never");
  }
  if (main && placing) {
    // The holds from the replay without them (its buffs' expiries against the log's runs, the enemy's ticks), then the replay with them.
    // On the replay's own casts' stops, the views' list too (castassembly.ts replayStops): the placed casts' miss an
    // ultimate placed from its cast event. Not a logged event the replay read as a buff's tick (KitBuff.ticksLoggedAs;
    // no cast made): 4d60e7fe92c2's late ultimate_skill events, the end of Zhuang Fangyi's Empyrean 30–35 s after her
    // ultimate, held the world 78 frames each in the hold placement.
    const { stops } = replayStops(data, kits, assembled, main.made.map((m) => m.c));
    // Engine assumption pause-holds: with `paused`, a clock's run across an away stretch may ask its length on top of HIDDEN_HOLD_SHARE.
    const pauseHolds = readingOf(opts.assume, "pause-holds");
    const paused = pauseHolds === "paused" ? awayWindows(fx) : [];
    const statuses = statusBounds(statusInstances(main.checkpoints, main.st.reactions, main.brokenAt), statusLanes(fx), stops, consumedStatuses(kits), HIDDEN_HOLD_SHARE, holdClocks, paused);
    // Engine assumption stagger-holds: inside the Stagger, holds only at the combos' stops (holds.ts comboHoldSpans).
    const staggerHolds = readingOf(opts.assume, "stagger-holds");
    const comboShare = staggerHolds === "combos" ? 0.5 : staggerHolds === "combos-full" ? 1 : 0;
    // Engine assumption pause-holds: with `away` (and `paused`), the away stretches aren't still though a Stagger covers them (holds.ts withoutGaps).
    const staggerStill = main.staggerWindows.map((w) => [msOfFrame(w.start), msOfFrame(Number.isFinite(w.end) ? w.end : frameOf(Math.max(0, ...fx.hits.map((h) => h.t))))] as const);
    placedHolds = placeHolds([...runBounds(data, main.kitInstances, kitDefs, clockEnds, stops, holdClocks, paused), ...statuses, ...tickBounds(fx, stops, opts.assume), ...(opts.holdBounds ?? [])], {
      end: Math.max(0, ...fx.hits.map((h) => h.t)),
      still: pauseHolds === "away" || pauseHolds === "paused" ? withoutGaps(staggerStill, awayWindows(fx)) : staggerStill,
      ...(comboShare > 0 ? { slow: comboHoldSpans(stops, comboShare) } : {}),
    });
    worldHolds = placedHolds.holds;
    if (hiddenHolds) laneEnds = loggedLaneEnds(fx);
    if (worldHolds.length || hiddenHolds) main = run("never");
  }
  // Casts that hit nothing before logged casts the kit allows only after them (unloggedCasts): the earliest need first, the
  // replay made again with its casts, until no need is left that such casts meet.
  const tried = new Set<ReplayedCast>();
  let added = 0;
  for (; main && added < UNLOGGED_ROUNDS; ) {
    const r = main;
    const need = r.needs.find((n) => !tried.has(n.c));
    if (!need) break;
    tried.add(need.c);
    const shots = unloggedCasts(r, need, (st, c, f) => makeCast(r.ctx, st, c, f, [...casts, c]), held, fx.hits);
    if (!shots.length) continue;
    casts = [...casts, ...shots].sort((a, b) => a.start - b.start);
    main = run("never");
    added++;
  }
  // The needs the round limit left unsearched (BuffReplay.unloggedUnsearched).
  const unloggedUnsearched = main && added >= UNLOGGED_ROUNDS ? main.needs.filter((n) => !tried.has(n.c)).map((n) => ({ operator: n.c.operator, skillId: n.c.skillId, start: n.c.start })) : [];
  // Status landings matched to the log's status hits: its operator's status damage of its kind and element, paired as
  // one assignment by value and time (statuspairs.ts; engine assumption status-pairing). A run's pairs, and the inputs
  // of those the check reads at the logged hit's frame.
  const pairStatuses = (r: ReplayRun): { landed: Map<LogHit, LandedHit>; read: Map<LogHit, LandingInputs> } => {
    const statusRead = new Map<LogHit, LandingInputs>();
    const queries = fx.hits.flatMap((h) => {
      const r = parseReactionEvent(h.event);
      return r ? [{ hit: h, frame: batchedFrame(casts, h) ?? frameOf(h.t), key: `${h.operator}|reaction:${r.kind}|${r.element}` }] : [];
    });
    const free = landedHits(r.st).filter((h) => h.skillId.startsWith("reaction:"));
    const pairing = readingOf(opts.assume, "status-pairing");
    const reading = pairing === "nearest" ? "nearest" : "assignment";

    const queryFrame = new Map(queries.map((q) => [q.hit, q.frame]));
    // Under `check`, a landing of a burst or a status the replay made on the other side of a buff's edge than the
    // game's (a stop held one and not the other) fits as well with its damage again from the replay's modifiers at the
    // logged hit's frame (rereadAt). A Combustion tick keeps its snapshot: never re-read.
    const rereadAt = (h: LogHit, x: LandedHit): LandedHit | null => {
      const inputs = x.inputs;
      const f = queryFrame.get(h) ?? frameOf(h.t);
      if (!inputs || inputs.kind !== "status" || inputs.reaction.kind === "combustionTick" || f === x.frame) return null;
      const o = runOptionsAt(r, x.operator, f);
      return { ...x, inputs: { ...inputs, options: { ...inputs.options, staggered: o.staggered, situation: o.situation, modifiers: o.modifiers } } };
    };
    let sideMemo: CheckSide | undefined;
    const side = () => (sideMemo ??= checkSide(data, fx));
    // The assignment asks a pair's fit many times: once each.
    const fitMemo = new Map<LogHit, Map<LandedHit, boolean>>();
    const fits = (h: LogHit, x: LandedHit): boolean => {
      const memo = fitMemo.get(h) ?? new Map<LandedHit, boolean>();
      fitMemo.set(h, memo);
      const known = memo.get(x);
      if (known !== undefined) return known;
      // The check's primary reading of the pair (enginecheck.ts primaryParts: kit buffs the replay can't judge as the
      // hit lists them, its log-only buffs), at the landing's frame and at the logged hit's.
      const asChecked = (y: LandedHit | null) => y !== null && y.inputs !== undefined && statusValueFits(data, fx, h, y, undefined, primaryParts(side(), unjudgedKitBuffs, h, y.inputs).modifiers);
      let out = statusValueFits(data, fx, h, x) || (pairing === "check" && asChecked(x));
      if (!out && pairing === "check") {
        const y = rereadAt(h, x);
        out = asChecked(y);
        if (out && y?.inputs) rereadOf.set(h, new Map([...(rereadOf.get(h) ?? []), [x, y.inputs]]));
      }
      memo.set(x, out);
      return out;
    };
    // The inputs of a pair that fits only at the logged hit's frame (rereadAt): the check reads it there
    // (BuffReplay.statusInputs), the landing kept as the replay made it.
    const rereadOf = new Map<LogHit, Map<LandedHit, LandingInputs>>();
    const statusLanded = pairStatusLandings(queries, free, { reading, near: LANDING_NEAR_FRAMES, keyOf: (x) => `${x.operator}|${x.skillId}|${x.element}`, fits });
    for (const [h, x] of statusLanded) {
      const inputs = rereadOf.get(h)?.get(x);
      if (inputs) statusRead.set(h, inputs);
    }
    return { landed: statusLanded, read: statusRead };
  };
  let statusLanded = new Map<LogHit, LandedHit>();
  let statusRead = new Map<LogHit, LandingInputs>();
  // The crits of the landings the check pairs with a logged hit (round 25, the lost-crits task: round 24's LOST lines,
  // 1027 in 64 development logs, trigger-made landings 2 or more frames from their logged hit, or at its frame under
  // another key, read no crit, so the triggers on crits there read none): each unpinned landing the run's pairing
  // (pairKitLandings, pairStatuses) gives a logged hit whose crit the log gives or the replay reads takes that crit in
  // the run made again (TimelineScenario.pairedCrits), as a pinned landing takes its ref's.
  // In a fight read per target, the logged hits placed on another hit's landing on another target (PlacedHit.sameAs):
  // they take their twin's landing (BuffReplay.landing), none of their own (pairKitLandings' `twins`). Not elsewhere: a
  // single-target fight's twin is a placement's guess the free pairing corrects (207f 22.69 s: Arcane's attack-4 hits,
  // placed as twins, are her cast's 23.00 / 23.10 s landings).
  const twinHits = readsTargets(fx, opts.assume) ? new Set(fx.hits.flatMap((h, i) => (placement.hits.get(h)?.sameAs ? [i] : []))) : new Set<number>();
  if (main) {
    pairedCrits = critPairs(main, pairKitLandings(landedHits(main.st), fx, kits, casts, twinHits), pairStatuses(main).landed);
    if (pairedCrits.length) main = run("never");
  }
  // The bound for buffs a trigger on crits is behind: only needed where some landing's crit isn't logged.
  // …and for every kit buff a trigger on crits is behind (BuffReplay.kitBuffNearChange: the log check's engine readings).
  const anyCritTrigger = kits.some((k) => k.triggers.some((t) => t.on.event === "hit" && t.on.crit !== undefined));
  const bound = main && (critDependent.size > 0 || anyCritTrigger) && landedHits(main.st).some((h) => h.loggedCrit === null) ? run("always") : null;
  const brokenAt = main ? (bound?.brokenAt !== null && bound?.brokenAt !== undefined ? Math.min(main.brokenAt ?? Infinity, bound.brokenAt) : main.brokenAt) : null;
  if (main) {
    const { ctx, st, made, checkpoints } = main;
    for (const e of main.castErrors) {
      failed.push(e);
      if (!e.error.startsWith("the replay stops")) failedCasts.add(e.cast);
    }
    // Pinned landings by ref, then each logged hit without one takes the nearest free landing of its operator's with
    // its event (landingpairs.ts: one home for the rule, which a counterfactual replay reads too).
    landed = pairKitLandings(landedHits(st), fx, kits, casts, twinHits);
    // In a fight read per target, a recorded burst logged twice at one ms with one value: one landing (recordedTwins).
    if (readsTargets(fx, opts.assume)) recordedTwins(landed, fx, kits);
    ({ landed: statusLanded, read: statusRead } = pairStatuses(main));
    /** The replay's state at a frame (runStateAt). */
    const stateAt = (frame: number): TimelineState => runStateAt({ ctx, checkpoints }, frame);
    const linkLive = (x: TimelineState, op: string, frame: number) =>
      x.link.filter((e) => e > frame).length + x.buffs.filter((b) => b.link && b.cast === undefined && reaches(b, op) && activeAt(b, frame)).length;
    const consumable = (x: TimelineState, op: string, kind: SkillType | "none", frame: number) =>
      kind === "none" ? [] : x.buffs.filter((b) => b.cast === undefined && b.consumedBy?.includes(kind) && reaches(b, op) && activeAt(b, frame)).map((b) => b.id).sort();
    /** Whether a cast of this kind consumes a buff of the operator's (own or worn) without a duration (KitBuff.duration absent). */
    const preLogLayers = (op: string, kind: SkillType | "none") =>
      kind !== "none" && kits.some((k) => k.operator === op && k.buffs.some((b) => b.consumedBy?.includes(kind) && b.duration === undefined));
    for (const m of made) {
      const kind = m.c.kind ?? "none";
      const [a, b] = [Math.max(0, m.f - edge), m.f + edge];
      let link: Fact<number> = { value: m.link };
      let consumed: Fact<ConsumedBuffs> = { value: m.consumed };
      if (main.brokenAt !== null && b >= main.brokenAt) [link, consumed] = [{ unknown: NO_LANDING.afterStop }, { unknown: NO_LANDING.afterStop }];
      else {
        // What the cast found is the same REPLAY_EDGE_MS either side of it on the timeline without it (its own time
        // stop would hold back a teammate's delayed grant), and no other cast that would use the same uses it meanwhile.
        // (A grant with a logged hit of its cast comes at that hit's logged frame, engine drivers.ts withItsHit.)
        const [before, after] = [stateAt(a), advance(ctx, m.pre, b)];
        const others = made.filter((o) => o !== m && Math.abs(o.f - m.f) <= edge);
        if (kind === "battle" || kind === "ultimate") {
          const live = [linkLive(before, m.c.operator, a), linkLive(m.pre, m.c.operator, m.f), linkLive(after, m.c.operator, b)].map((n) => Math.min(4, n));
          const rival = others.some((o) => o.c.kind === "battle" || o.c.kind === "ultimate");
          if (live.some((n) => n !== m.link) || (rival && m.link > 0)) link = { unknown: `Link stacks change within ${REPLAY_EDGE_MS} ms of the cast` };
        }
        const ids = JSON.stringify(m.consumed.buffs);
        const sameAround = [consumable(before, m.c.operator, kind, a), consumable(after, m.c.operator, kind, b)].every((x) => JSON.stringify(x) === ids);
        if (!sameAround || (m.consumed.buffs.length > 0 && others.some((o) => o.c.kind === m.c.kind))) consumed = { unknown: `buffs a cast consumes change within ${REPLAY_EDGE_MS} ms of it` };
        // Layers without a duration that the operator's first such cast consumes may come from casts before the log's start
        // (fixtures/zmdlogs-b7b3762d5da8.json: Si's first combo carries three Yinglung's Edge layers, the logged battle skills
        // before it two).
        else if (preLogLayers(m.c.operator, kind) && !made.some((o) => o.f < m.f && o.c.operator === m.c.operator && o.c.kind === m.c.kind)) {
          consumed = { unknown: "layers without a duration casts before the log may have built" };
        }
      }
      facts.set(m.c, { index: m.index, link, consumed, windowCount: m.windowCount !== null ? { value: m.windowCount } : { unknown: "a combo window the replay didn't see open" } });
    }
  }
  const hitIndex = new Map(fx.hits.map((h, i) => [h, i]));
  const broken = (ms: number) => brokenAt !== null && frameOf(ms) >= brokenAt - edge;
  const replayedCast = (c: Pick<LoggedCast, "operator" | "skillId" | "start">) => casts.find((d) => !d.unlogged && d.operator === c.operator && d.skillId === c.skillId && Math.abs(d.start - c.start) <= 1000);
  const castFacts = (c: Pick<LoggedCast, "operator" | "skillId" | "start" | "kind">): ReplayCastFacts | { unknown: string } => {
    if (kits.length === 0) return { unknown: NO_LANDING.noKit };
    // A trigger's hits (a placed group of kind null) belong to no cast in the timeline: no Link, no consumed buffs.
    if (c.kind === null) return TRIGGERED;
    const d = replayedCast(c);
    if (!d) return { unknown: NO_LANDING.notMade };
    if (failedCasts.has(d)) return { unknown: NO_LANDING.couldNotMake };
    if (broken(d.start)) return { unknown: NO_LANDING.afterStop };
    return facts.get(d) ?? { unknown: NO_LANDING.notReached };
  };
  /** A run's instances of a game buff at an operator at a frame, or null near one of its changes. */
  const countIn = (r: NonNullable<typeof main>, key: string, f: number): number | null => {
    if ((r.changes.get(key) ?? []).some((c) => Math.abs(c.frame - f) <= c.slack)) return null;
    return (r.instances.get(key) ?? []).filter((i) => i.start <= f && f < i.end).length;
  };
  const nearIn = (changes: ReadonlyMap<string, readonly Change[]>, key: string, f: number) => (changes.get(key) ?? []).some((c) => Math.abs(c.frame - f) <= c.slack);
  // Why a placed hit has no pinned landing (replayedCasts), made on the first question (droppedLanding).
  let unpinned: Map<string, string> | undefined;
  const instancesWhy = (hit: Pick<LogHit, "t" | "operator">, gameBuff: string): number | { readonly unknown: string } => {
    if (!main) return { unknown: "no replay" };
    if (!decided.has(gameBuff)) {
      const why = undecided.get(gameBuff);
      return { unknown: why !== undefined ? `${gameBuff} isn't decided by the replay: ${why}` : `${gameBuff} isn't a game buff the replay decides (no kit buff of the team stands for one the log lists; a kit buff's windows: kitWindows)` };
    }
    const f = frameOf(hit.t);
    if (brokenAt !== null && f >= brokenAt - edge) return { unknown: `the replay broke at frame ${brokenAt}` };
    const key = `${gameBuff}|${hit.operator}`;
    const n = countIn(main, key, f);
    if (n === null) return { unknown: `within ${REPLAY_EDGE_MS} ms of one of its changes` };
    // A buff a trigger on crits is behind: decided only where the landings whose crit the log doesn't give don't matter.
    if (bound && critDependent.has(gameBuff) && countIn(bound, key, f) !== n) return { unknown: "a trigger on crits is behind it, and the crits the log doesn't give decide it here" };
    return n;
  };
  return {
    assume: opts.assume ?? {},
    decided,
    undecided,
    failed,
    unjudgedKitBuffs,
    unlogged: (main?.made ?? []).flatMap((m) => (m.c.unlogged ? [{ operator: m.c.operator, skillId: m.skillId, start: m.c.start, need: { skillId: m.c.unlogged.skill, start: m.c.unlogged.at }, hits: m.c.unlogged.hits }] : [])),
    ...(unloggedUnsearched.length ? { unloggedUnsearched } : {}),
    hits: main ? landedHits(main.st) : [],
    reactions: main?.st.reactions ?? [],
    staggers: main ? main.staggerWindows.map((w) => w.start) : [],
    staggerSpans: main ? main.staggerWindows.map((w) => ({ start: w.start, end: w.end })) : [],
    staggerHolds: main?.staggerHolds ?? [],
    staggerCuts: main?.staggerCuts ?? [],
    castFlags: main?.flags ?? [],
    reactionLevels: opts.reactionLevels ?? [],
    pairedCrits,
    skipped: main?.skipped ?? [],
    tailCuts: [...cuts].map(([cast, frame]) => ({ cast, frame, ...(cast.whiffs ? { whiff: true as const } : {}) })),
    tailsKept,
    inferred: new Map((main?.made ?? []).flatMap((m) => (m.inferred !== undefined ? [[m.index, m.inferred] as const] : []))),
    made: (main?.made ?? []).map((m, k, all) => {
      // Gained at the cast and in the advance to the next one (the last one's: to its post state).
      const next = all[k + 1];
      const gained = [...linkGains(m.pre, m.post), ...(next ? linkGains(m.post, next.pre) : [])];
      return { cast: m.c, frame: m.f, skillId: m.skillId, index: m.index, ...(m.inferred !== undefined ? { inferred: m.inferred } : {}), ...(m.rule !== undefined ? { rule: m.rule } : {}), ...(m.dropped ? { dropped: m.dropped } : {}), ...(m.keptSkipped ? { keptSkipped: m.keptSkipped } : {}), ...(m.openers ? { openers: m.openers } : {}), ...(m.early ? { early: m.early } : {}), ...(m.c.kind === "combo" ? { window: m.windowCount } : {}), ...(m.link > 0 ? { link: m.link } : {}), ...(gained.length ? { linkGained: gained } : {}) };
    }),
    droppedLanding(hit) {
      const i = hitIndex.get(hit);
      if (i === undefined || landed.has(i) || !main) return null;
      const own = main.dropped.get(String(i));
      if (own !== undefined) return own;
      if (!unpinned) replayedCasts(placement, fx, (unpinned = new Map()));
      const why = unpinned.get(String(i));
      return why === undefined ? null : `${why}, and none of the replay's unpinned landings of its event lies within ${LANDING_NEAR_FRAMES} frames`;
    },
    traces: main?.traces ?? [],
    statusTraces: main?.statusTraces ?? [],
    triggerTraces: main?.triggerTraces ?? [],
    stackTraces: main?.stackTraces ?? [],
    windowTraces: main?.windowTraces ?? [],
    ...(main ? { windowEvents: main.st.windowEvents ?? [], windowHistory: windowHistoryOf(main.st), triggerRefusals: main.st.triggerRefusals ?? [], triggerFirings: main.st.triggerFirings ?? [], context: () => main.ctx } : {}),
    appliedStops: main?.appliedStops ?? [],
    hiddenHolds: placedHolds,
    holdClocks,
    logEnds: [...laneEnds.why].map(([k, why]) => {
      const [owner, id, at] = k.split("|") as [string, string, string];
      return { buff: `${owner}:${id}`, appliedAt: Number(at), end: laneEnds.decided.get(k)?.end ?? null, why };
    }),
    deaths: (main?.steps ?? []).flatMap((s): ReplayDeath[] => (s.event?.death && s.event.why !== undefined ? [{ frame: s.frame, why: s.event.why, death: s.event.death, landings: s.event.landings, operators: s.event.operators ?? [] }] : [])),
    ...(opts.targets ? { targets: opts.targets } : {}),
    spTopUps: main ? main.made.flatMap((m) => {
      const lack = spCostAt(main.ctx, m.pre, m.c.operator, skillCosts(main.ctx, m.c.operator, m.skillId, m.f), m.f) - spAt(m.pre, m.f);
      return lack > 1e-6 ? [{ frame: m.f, operator: m.c.operator, skillId: m.skillId, sp: lack }] : [];
    }) : [],
    ...(main ? { ultimates: ultimateEnergies(main), beforeLog: main.beforeLog, energyCap: (operator: string) => maxEnergy(main.ctx, operator), gateAt: (operator: string, skillId: string, from: number, until: number) => replayGate(main, operator, skillId, from, until) } : {}),
    brokenAt,
    statusInputs(hit) {
      return statusRead.get(hit) ?? null;
    },
    statusLanding(hit) {
      const found = statusLanded.get(hit);
      if (found) return found;
      if (kits.length === 0) return { unknown: NO_LANDING.noKit };
      if (broken(hit.t)) return { unknown: NO_LANDING.afterStop };
      return { unknown: NO_LANDING.noStatus };
    },
    kitBuffNearChange(hit, kitBuff) {
      if (!main) return false;
      const f = frameOf(hit.t);
      const key = `${kitBuff}|${hit.operator}`;
      if (nearIn(main.kitChanges, key, f)) return true;
      // Where the landings whose crit the log doesn't give matter (the replay with them critting has other instances), it isn't sure either.
      if (!bound) return false;
      const count = (r: NonNullable<typeof main>) => (r.kitInstances.get(key) ?? []).filter((i) => i.start <= f && f < i.end).length;
      return nearIn(bound.kitChanges, key, f) || count(bound) !== count(main);
    },
    kitWindows(key, operator) {
      if (key.indexOf(":") <= 0) throw new Error(`kitWindows takes a kit buff as owner:id (a KitBuffKey: clockview.ts kitBuffKey reads "Laevatain:twilight" as chr_0016_laevat:twilight), not ${JSON.stringify(key)}`);
      const ms = (f: number) => (Number.isFinite(f) ? (f * 1000) / FPS : f);
      return (main?.kitInstances.get(`${key}|${operator}`) ?? []).map((i) => ({ start: ms(i.start), end: ms(i.end), expired: i.expired, appliedAt: i.start, ...(i.replaces !== undefined ? { replaces: ms(i.replaces) } : {}) })).sort((x, y) => x.start - y.start);
    },
    staggerNearChange(t) {
      if (!main) return false;
      const f = frameOf(t);
      return main.staggerWindows.some((w) => Math.abs(w.start - f) <= edge || (Number.isFinite(w.end) && Math.abs(w.end - f) <= edge));
    },
    instances(hit, gameBuff) {
      const n = instancesWhy(hit, gameBuff);
      return typeof n === "number" ? n : null;
    },
    instancesWhy,
    stateAt: (frame) => (main ? runStateAt(main, frame) : null),
    rolls: main?.st.rolls ?? [],
    optionsAt: (operator, frame) => (main ? runOptionsAt(main, operator, frame) : null),
    castFacts,
    critSource(hit) {
      if (hit.crit !== null) return "log";
      const i = hitIndex.get(hit) as number;
      return shownByHits.has(i) ? "shown" : byLayers.has(i) ? "layers" : byValues.has(i) ? "values" : "none";
    },
    landing(hit) {
      const found = landed.get(hitIndex.get(hit) as number);
      if (found) return found;
      if (kits.length === 0) return { unknown: NO_LANDING.noKit };
      if (broken(hit.t)) return { unknown: NO_LANDING.afterStop };
      const p = placement.hits.get(hit);
      if (!p) return { unknown: NO_LANDING.notPlaced };
      const shared = p.sameAs ? landed.get(hitIndex.get(p.sameAs) as number) : undefined;
      if (shared) return shared;
      const c = castFacts(p.cast);
      if ("unknown" in c) return c;
      if (p.frame === undefined) return { unknown: NO_LANDING.noOrder };
      return { unknown: NO_LANDING.notLanded };
    },
  };
}

/** BuffReplay.ultimates: each made ultimate (its skill group), the operator's bar at the press and its gain since its previous one. */
function ultimateEnergies(run: Pick<ReplayRun, "ctx" | "made">): UltimateEnergy[] {
  const since = new Map<string, Readonly<Record<string, number>>>();
  const blockedSince = new Map<string, Readonly<Record<string, number>>>();
  const overflowSince = new Map<string, number>();
  const out: UltimateEnergy[] = [];
  for (const m of run.made) {
    const op = m.c.operator;
    if (m.c.unlogged || run.ctx.data.operators[op]?.skillGroups[m.skillId] !== "ultimate") continue;
    const cost = skillCosts(run.ctx, op, m.skillId, m.f).energyCost;
    if (cost <= 0) continue;
    const was = since.get(op) ?? {};
    const sources: Record<string, number> = {};
    for (const [k, v] of Object.entries(m.pre.energyGained[op] ?? {})) if (v - (was[k] ?? 0) > 1e-9) sources[k] = v - (was[k] ?? 0);
    const gained = Object.values(sources).reduce((a, x) => a + x, 0);
    const overflow = Math.max(0, (m.pre.energyOverflow[op] ?? 0) - (overflowSince.get(op) ?? 0));
    const blockedWas = blockedSince.get(op) ?? {};
    const blocked: Record<string, number> = {};
    for (const [k, v] of Object.entries(m.pre.energyBlocked?.[op] ?? {})) if (v - (blockedWas[k] ?? 0) > 1e-9) blocked[k] = v - (blockedWas[k] ?? 0);
    out.push({ frame: m.f, operator: op, skillId: m.skillId, cost: Math.round(cost * 1000) / 1000, energy: m.pre.energy[op] ?? 0, overflow, gained, sources, blocked, first: !since.has(op), beforeHits: m.c.beforeHits === true });
    since.set(op, m.post.energyGained[op] ?? {});
    blockedSince.set(op, m.post.energyBlocked?.[op] ?? {});
    overflowSince.set(op, m.post.energyOverflow[op] ?? 0);
  }
  return out;
}
