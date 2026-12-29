// The unaided simulation of a logged fight (round 65, agent A): the logged presses played as a simulation's rotation,
// everything else the engine's. The log check (logcheck.ts checkLog, its replay buffreplay.ts) places each cast at the
// log's frame without a rotation's checks, holds the clocks the log shows held, reads the buffs it can't judge from the
// listing and leaves out whiffs: right for a kit's values, blind to what a simulation that plays a team unaided gets
// wrong. Here the fixture's team, builds and enemy (the stage's start energy and team SP as the replay reads them,
// stage.ts; the enemy's HP and its presence as the log shows them) play the presses the replay made (BuffReplay.made:
// the skill each was made as), each no earlier than its logged frame (the player's waits kept) and judged by the
// engine's own gates (timing.ts earliestStart: cooldowns, SP, energy, combo windows and their queue, the running
// action's lock), crits expected, teammates attacking on their own (teamates.ts) as in a simulation. Per press: the
// frame it started, how long a gate of its own held it and which; per fight and operator: the simulation's damage
// against the log's.
//
// Presses go per operator in their logged order; across operators the next is the head whose start comes first, so one
// operator's held press doesn't push a teammate's (the player presses each operator's keys as they come). A press a
// gate other than its operator's running action would hold past the operator's next logged press, or that can never
// start, is dropped (the player moved on): `dropped`, with its gate. A logged teammate's own basic attack isn't pressed
// (the engine's own teammate attacks stand for them), nor a follow-up the engine casts itself.

import {
  advance, allActions, attackInputSkill, applyNow, chainSteps, COMBO_WINDOW_FRAMES, FPS, createContext, earliestStart, enemyOnlyOpener, forceComboWindow, init, kitSkill, landedTotal, needsWindow, parseReactionEvent, predicateWords, readingOf, replayEvent, showOver, simulationCritMode, skillAvailable, skillCosts, spAt, spCostAt, startGateWords, unavailableBy, windowCombos, windowKey, windowOpen, windowsAhead,
  type ClockHold, type GameData, type LandedHit, type RotationAction, type SkillType, type TimelineContext, type TimelineScenario, type TimelineState,
} from "@efsim/engine";
import type { LogBuffReplay } from "./logcheck.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { LogFixture } from "./zmdlogs.ts";
import type { CastChoice, LoggedCast } from "./logcasts.ts";
import { fixtureData } from "./fixturedata.ts";
import { fixtureRevivals, fixtureStageSp, fixtureStartEnergy, landedStaggerByMoment, loggedInterrupts, loggedRefills, stageBreakPhaseStarts, stageDamageFactors } from "./stage.ts";
import { heldPress, loggedEnemyHp, withCastBeforeLog } from "./replayrun.ts";
import { enemyAwaySpans, engineCheck, killGaps, KILL_EDGE_MS, landingCheckValue, openingAway } from "./enginecheck.ts";
import { frameOf } from "./castassembly.ts";
import { valueFiringEvents } from "./valuefirings.ts";
import { BIAS_KINDS, biasKindOf, type BiasKind } from "./bias.ts";
import { logClockHolds, type LogClockHold } from "./replaysteps.ts";
import { loggedComboPriority, tiedPresses } from "./comboorder.ts";
import { openerWords, stretchAt } from "./windowhistory.ts";
import { shortSkill } from "./labels.ts";
import { landedHits } from "@efsim/engine/core";
import { CHECK_ICONS, checkIcon, OLDER_WHY, queueContextOf, type CheckIcon } from "./gatesview.ts";
import { byHitOf, hitKey, PAST_END_FRAMES, type UnaidedByHit } from "./unaidedbyhit.ts";
import { accountLines, accountsLine, type ReplayAccount } from "./account.ts";
import { unaidedAccount, type UnaidedOutcome } from "./accountfill.ts";

/**
 * A press its kit no longer allows at its logged frame but did up to this many frames before it is made then: the logs'
 * timing noise (UnaidedPress.tied). Round 102: a1aa's Typhoeus shot at 3.87 s comes a frame after her idle hover's end on
 * the simulation's clock, and refusing it cost the hover, its combo and the next hover's five Power Shots.
 */
const NOISE_FRAMES = 3;

/** An icon the queue held a press behind (UnaidedPress.ahead): its operator, its skill where the window is a skill's own, and what the check has of it. */
export interface UnaidedIcon {
  readonly operator: string;
  readonly skill?: string;
  readonly check: CheckIcon;
}

/** The gate that held a press past its logged frame (or past its operator's previous press). */
export type UnaidedGate = "cooldown" | "lock" | "sp" | "energy" | "window" | "queue" | "show" | "control" | "other";

export const UNAIDED_GATES: readonly UnaidedGate[] = ["cooldown", "lock", "sp", "energy", "window", "queue", "show", "control", "other"];

/** One logged press in the unaided simulation. */
export interface UnaidedPress {
  readonly operator: string;
  readonly skillId: string;
  readonly kind: SkillType | null;
  /** The frame the log check's replay made it at (its logged start). */
  readonly logged: number;
  /** The frame it started, or null: dropped. */
  readonly start: number | null;
  /** Frames a gate of its own held it: its start less the later of its logged frame and the frame the simulation had reached (a held press before it). */
  readonly own: number;
  /** The gate that held it (own > 0) or dropped it. */
  readonly gate?: UnaidedGate;
  /** The gate in words (startGateWords, an engine error), where one held or dropped it. */
  readonly words?: string;
  /**
   * Gate `queue`: the older icons up where it was judged (timing.ts windowsAhead), each with what the log check's replay
   * has of the same icon at the logged press (gatesview.ts CheckIcon; round 84, the round-74-d-si-rossi report point 1:
   * a press the log itself made past an older icon is the queue reading's question, one behind an icon only the
   * simulation lit its timing's). Absent on runs kept before round 84.
   */
  readonly ahead?: readonly UnaidedIcon[];
  /** Why it was dropped: never startable (an engine error), or held past its operator's next logged press. */
  readonly dropped?: string;
  /** The attack-input presses made before it (a chain step: chainPresses). */
  readonly fillers?: number;
  /** A basic attack the engine refused (its chain or a buff's mapping of the input elsewhere): the skill the attack input cast instead. */
  readonly as?: string;
  /** With `topUp`: the ultimate energy or SP its operator or the team lacked, topped up at its logged frame (else it was dropped). */
  readonly short?: number;
  /** Its kit no longer allowed it at its frame but did this many frames (at most NOISE_FRAMES) before, where it was made. */
  readonly tied?: number;

  /**
   * A combo a window or the icon queue held or dropped: what opened the log check's replay's window for it (its stretch
   * at the logged frame, the latest opening by then: windowhistory.ts openerWords, `forced` where the logged press found
   * it shut there too, `ahead`, or `none`): an event the simulation lacks, or a window neither side opens.
   */
  readonly opener?: string;
  /** With `opener`: its class, which a count reads (never the words; round 68, the round-67-combo-windows report point 1). */
  readonly openerClass?: UnaidedOpenerClass;
  /**
   * With a `check-event` opener and gate `window`: when the simulation itself opened that window (SimOpener; round 84,
   * the round-74-d-si-rossi report point 2). Absent on runs kept before round 84.
   */
  readonly simOpener?: SimOpener;
  /** With a `check-event` opener: the operator whose event it was (WindowOpener.operator), where the engine recorded one. */
  readonly openerBy?: string;
  /**
   * The rule by which the log check's placement chose its skill among the operator's skills sharing its logged key
   * (LoggedCast.chosen: anchor, alike, window, restart, first, late), where several share it (round 70, the
   * round-69-cast-locks report point 3: Zhuang Fangyi's attack4 shares attack2's key, 39 lock roots 3 frames after
   * her attack3, the placement's choice and not the engine's error). Its skill is then the placement's, not the log's.
   */
  readonly placedBy?: CastChoice["rule"];
  /**
   * The part of its kit's `available` that failed (engine predicateWords of timing.ts unavailableBy) where that
   * condition held it (gate `other`, "unavailable to frame n") or dropped it (never available by its operator's next
   * press): what `zmdlogs unaided` over several fights counts per skill (unavailableCounts; round 71, the
   * backlog-after-round-70 point 2: the words alone had carried it).
   */
  readonly unavailable?: string;
  /** The press's logged key is shared by several of its operator's skills (LoggedCast.chosen's candidates): `placedBy` chose. */
  readonly sharedKey?: true;
  /**
   * A shared key's press a cast lock held (`sharedKey`, gate `lock`): the first other skill of its key's candidates that
   * the simulation's state where it was judged would start within LOCK_ON_TIME of that frame (the placement may have
   * chosen the wrong one: a placement lead), or null where none would (the engine's lock holds whichever the log
   * pressed). Unset on any other press, and on runs kept before round 71 (the round-70-unaided-views report point 5:
   * `--locks` counted 200 of 778 roots as "perhaps the placement's").
   */
  readonly otherFits?: string | null;
  /**
   * The placement opened it while the operator's running cast of its key still had landings to come, which its first
   * landing didn't join (LoggedCast.notJoined): perhaps one logged cast split in two (round 69: Arcane's 16-hit
   * attack4 as two casts in eight fights).
   */
  readonly split?: true;
  /**
   * With unaidedRun's `waive`: the gate would have held it (`own` frames) or dropped it (null), and it was made at its
   * logged frame all the same (forcedPress), so no later press pays for it: what refuses a press then is a first cause.
   */
  readonly waived?: { readonly own: number | null };
  /** With unaidedRun's `keep`: dropped at first and made later, at the first frame the simulation allowed it (`start`). */
  readonly kept?: true;
}

/** The skill kinds `keep` keeps wanted: a basic attack is its moment's, a skill's button stays there. */
const KEPT_KINDS: ReadonlySet<SkillType | null> = new Set<SkillType | null>(["combo", "battle", "ultimate"]);

/** Which presses unaidedRun makes at their logged frame though a gate refuses them there (`waive`); `own`: how many frames the gate would have held it, null where it would have dropped it. */
export type UnaidedWaive = (press: { readonly operator: string; readonly skillId: string; readonly logged: number; readonly gate: UnaidedGate; readonly own: number | null }) => boolean;

/**
 * The simulation's side of a window the check opened by an event and the simulation had shut at the press
 * (UnaidedPress.simOpener), from its own window events: `alike`, the same event opened it with the check's (within
 * LOCK_ON_TIME: used, run out or not yet open at the press's frame); `late`, that event later, within OPENER_LATE of the
 * check's opening; `other`, another event did first; `earlier`, only an opening in the OPENER_LATE before it (used
 * or run out by the press); `none`. `after`: that opening's frames after the check's; `event`: its words.
 */
export interface SimOpener {
  readonly cls: "alike" | "late" | "other" | "earlier" | "none";
  readonly after?: number;
  readonly event?: string;
}

/** How far (frames) after the check's opening the simulation's still counts (SimOpener), and before it as `earlier`. */
export const OPENER_LATE = 10 * FPS;
/** How far (frames) before the check's opening the simulation's own is still the same one. */
const OPENER_EARLY = FPS / 2;

/** SimOpener of a window the check opened at `opened` by `opener` (its words), from the simulation's openings of the same key. */
export function simOpener(openings: readonly Pick<UnaidedSimOpening, "frame" | "event" | "kind">[], opener: string, opened: number): SimOpener {
  const mine = openings.filter((o) => o.kind !== "refreshed").sort((a, b) => a.frame - b.frame);
  const event = (words: string | undefined) => (words ?? "").split(" by ")[0];
  const after = mine.filter((o) => o.frame >= opened - OPENER_EARLY && o.frame <= opened + OPENER_LATE);
  const first = after[0];
  const same = after.find((o) => event(o.event) === event(opener));
  const as = (cls: SimOpener["cls"], o: (typeof mine)[number]): SimOpener => ({ cls, after: o.frame - opened, ...(o.event !== undefined ? { event: o.event } : {}) });
  if (first) return same && same.frame <= first.frame + 1 ? as(same.frame <= opened + LOCK_ON_TIME ? "alike" : "late", same) : as("other", first);
  const before = mine.findLast((o) => o.frame >= opened - OPENER_LATE && o.frame < opened);
  return before ? as("earlier", before) : { cls: "none" };
}

/** Frames a press may start after its logged frame (or the frame it was judged from) and still count as on time (the placement's grain). */
export const LOCK_ON_TIME = 2;

/** A press's placement marks (UnaidedPress placedBy, sharedKey, split) from the log check's cast it was made from. */
export function placementMarks(cast: Pick<LoggedCast, "chosen" | "notJoined">): Pick<UnaidedPress, "placedBy" | "sharedKey" | "split"> {
  return { ...(cast.chosen ? { placedBy: cast.chosen.rule, sharedKey: true as const } : {}), ...(cast.notJoined ? { split: true as const } : {}) };
}

/**
 * A press's placement in words, where the placement chose or split it (UnaidedPress placedBy, sharedKey, split): what
 * `--presses` and `--locks` print beside it; empty otherwise.
 */
export function pressPlacementWords(p: Pick<UnaidedPress, "placedBy" | "sharedKey" | "split">): string {
  return [p.sharedKey ? `placement: a shared key, chosen by ${p.placedBy ?? "?"}` : "", p.split ? "placement: opened beside its key's running cast" : ""].filter(Boolean).join("; ");
}

/**
 * What opened the log check's replay's window for a combo a window or the queue held or dropped (UnaidedPress.opener's
 * class): `check-event`, an event of the check's (a kit trigger's opening, its event in the words where the engine
 * recorded one: an event the simulation lacks at the press); `forced`, the check's own forced window (the logged press
 * found it shut there too, drivers.ts replayCast); `ahead` (replayrun.ts openerAhead); `none`, no stretch of the
 * check's at the logged frame. Round 65 had counted the words containing "forced" as forced windows, a forced
 * reaction's ("reaction combustion forced by self") among them: 193 where the class gives 83.
 */
export type UnaidedOpenerClass = "check-event" | "forced" | "ahead" | "none";

export const UNAIDED_OPENER_CLASSES: readonly UnaidedOpenerClass[] = ["check-event", "forced", "ahead", "none"];

/**
 * A clock hold the unaided run applies (round 67): one of the log's whole-game pauses (LogFixture.pauses, every clock
 * held, the operators' too: engine pauseHold) or one of the log check's hidden holds (BuffReplay.hiddenHolds, the
 * world's clock alone: engine holdWorld), at a frame of the log's: replaysteps.ts logClockHolds' entries of those
 * kinds (round 68; a break's hold the simulation's own Stagger makes).
 */
export type UnaidedHold = LogClockHold & { readonly kind: "pause" | "hidden" };

/**
 * Which of the log's clock holds the unaided run applies (unaidedRun `holds`): `none`; `pauses`, the fixture's
 * whole-game pauses (the default: a pause is the player's or the export's, never a mechanism, and the logged presses
 * after it are on the paused clock); `hidden`, the pauses and the log check's hidden holds (engine assumption
 * hidden-holds' placement: what the world's clock lacks against the log's buffs and ticks, which a simulation doesn't
 * make: the measure isolates what they explain).
 */
export type UnaidedHolds = "none" | "pauses" | "hidden";

export const UNAIDED_HOLDS: readonly UnaidedHolds[] = ["none", "pauses", "hidden"];

/** The holds a fight's unaided run applies under `holds`, in frame order (UnaidedHold). */
export function unaidedHolds(fx: Pick<LogFixture, "pauses">, replay: Pick<LogBuffReplay["replay"], "hiddenHolds">, holds: UnaidedHolds): UnaidedHold[] {
  const kinds = new Set<LogClockHold["kind"]>(holds === "none" ? [] : holds === "pauses" ? ["pause"] : ["pause", "hidden"]);
  return logClockHolds(fx, { hidden: replay.hiddenHolds?.holds ?? [] }).filter((h): h is UnaidedHold => kinds.has(h.kind) && h.frames > 0);
}

/**
 * The run's holds as the scenario's (TimelineScenario.clockHolds, round 68 B; the round-67-world-hold report point 2):
 * advance applies each at its frame before what starts there (as the replay's steps rank a hold before a cast:
 * replaysteps.ts stepRank), and a judge's look-ahead (earliestStart, gateAt) advances through it too, where the run's
 * own stepping (round 67's stepTo) had applied it only on its main path. A pause is every clock (`all`), a hidden hold
 * the world's (`world`); the engine takes whole frames from frame 1.
 */
export function unaidedClockHolds(holds: readonly UnaidedHold[]): ClockHold[] {
  return holds.map((h) => ({ frame: Math.max(1, Math.round(h.frame)), frames: Math.round(h.frames), clocks: h.clocks })).filter((h) => h.frames >= 1);
}

/** Whether a scenario's clock hold falls after the state's frame and by `frame` (an advance there applies one). */
function holdBetween(ctx: TimelineContext, st: TimelineState, frame: number): boolean {
  return ctx.scenario.clockHolds?.some((h) => h.frame > st.frame && h.frame <= frame) === true;
}

/** One fight's unaided simulation (unaidedRun). */
export interface UnaidedRun {
  readonly log: string;
  /** What became of each press and hit the log has (account.ts; docs/design.md principle 7). Absent on runs kept before round 102. */
  readonly account?: ReplayAccount;
  readonly team: readonly string[];
  /** The clock holds it applied (unaidedRun `holds`): frames summed per kind. */
  readonly holds?: { readonly pause: number; readonly hidden: number };
  /** A fight against several targets (LogFixture.severalTargets): one enemy simulated, the totals not comparable. */
  readonly several: boolean;
  readonly durationFrames: number;
  readonly presses: readonly UnaidedPress[];
  /** Logged casts not pressed: teammates' own basic attacks (the engine's stand for them), follow-ups the engine casts itself, buff expiries. */
  readonly notPressed: Readonly<Record<string, number>>;
  /** Damage over the log's length: the simulation's (expected crits) and the log's (uncapped), in all and per operator. */
  readonly simulated: UnaidedTotals;
  readonly logged: UnaidedTotals;
  /** Per operator, its own basic attacks while not controlled: the engine's (teammates.ts) and the log's (the replay's teammate casts), their casts and damage. */
  readonly teammates: Readonly<Record<string, UnaidedTeammates>>;
  /**
   * Per operator, the same count in the forced run (teammatesteps.ts forcedTeammateCounts: the log's presses at their
   * logged frames, the model's steps and the log's in the log's free stretches), where a view added it (`zmdlogs
   * unaided`; round 68, the round-67-teammates report point 2): the teammate model's own error, apart from the
   * simulation's other gaps.
   */
  readonly forcedTeammates?: Readonly<Record<string, UnaidedTeammates>>;
  /**
   * Per operator and skill, its own attacks while not controlled (UnaidedRun.teammates by skill): the log's (the replay's
   * teammate casts, as made) and the simulation's (round 70, the round-69-census report point 3: seven of abfd's logged
   * teammate casts were Yvonne's ult_attack3_2, an enhanced attack no teammate model casts, behind a count).
   */
  readonly teammateSkills?: Readonly<Record<string, Readonly<Record<string, UnaidedTeammates>>>>;
  /**
   * Per operator, skill and hit, the logged hits, the check's landings of them and the simulation's landings, as frames
   * and values (unaidedbyhit.ts; round 84, the round-74-c-typhoeus-signs report point 2): `--by-hit`. Absent in a run
   * kept before round 84.
   */
  readonly byHit?: UnaidedByHit;
  /** With `landings`: the simulation's landings over the log's length (a view's detail; never in a kept record). */
  readonly landings?: readonly LandedHit[];
  /** With `landings`: the simulation's status events over the log's length (TimelineState.reactions; round 69, a probe's detail). */
  readonly reactions?: TimelineState["reactions"];
  /** With `watch`: the watched operator's combo windows in the simulation (a view's detail; never in a kept record). */
  readonly windows?: UnaidedWindows;

  /** With `watchTriggers` (round 69): the watched kit triggers' firings and refusals in the simulation (TimelineScenario.watchTriggers). */
  readonly firings?: TimelineState["triggerFirings"];
  readonly refusals?: TimelineState["triggerRefusals"];
}

/**
 * A combo window opening or refresh in the simulation (UnaidedWindows.openings): its key, frame and end then, the kit
 * trigger and battle event behind it (openerWords), whether forced (an enemy-only opener's, at a logged combo), and the
 * window event's kind. Read from the simulation's own window events (TimelineScenario.recordWindows, round 70, the
 * round-68-unaided report point 6: every opening and refresh, where the states seen at the presses had missed a refresh
 * a later one overwrote before the next press); UnaidedWindowCombo.sim, the window at a press's frame, from the state.
 */
export interface UnaidedSimOpening {
  readonly key: string;
  readonly frame: number;
  readonly until: number;
  readonly by?: string;
  readonly event?: string;
  readonly forced?: true;
  /** The window event it is (WindowEvent.kind: opened, refreshed, replaced, forced, ahead); absent: read from a state (UnaidedWindowCombo.sim). */
  readonly kind?: "opened" | "refreshed" | "replaced" | "forced" | "ahead";
}

/** A press of the chain behind a held combo's opener (UnaidedWindowCombo.chain): the opener's operator's press and its fate. */
export interface UnaidedChainStep {
  readonly operator: string;
  readonly skillId: string;
  readonly logged: number;
  readonly start: number | null;
  readonly own: number;
  readonly gate?: UnaidedGate;
  readonly words?: string;
  readonly opener?: string;
  readonly openerClass?: UnaidedOpenerClass;
}

/** One combo of the watched operator a window or the queue held or dropped (unaidedRun `watch`). */
export interface UnaidedWindowCombo {
  readonly press: UnaidedPress;
  /** The log check's window stretch at the logged frame (windowhistory.ts stretchAt): first opening, end and how, the opening it read; null: none. */
  readonly check: { readonly from: number; readonly to: number; readonly how: string; readonly opened: number } | null;
  /** The simulation's window at the frame the press was first judged at (its latest opening, run out or not); null: none ever opened. */
  readonly sim: UnaidedSimOpening | null;
  /**
   * The check's opener followed back in the simulation: the opener event's operator's latest press logged by this one's
   * logged frame (within CHAIN_FRAMES), its fate, and on while that press was itself held or dropped behind an opener of
   * its own.
   */
  readonly chain: readonly UnaidedChainStep[];
}

/** The watched operator's windows in an unaided run (unaidedRun `watch`; round 68, the round-67-combo-windows report point 2). */
export interface UnaidedWindows {
  readonly operator: string;
  readonly openings: readonly UnaidedSimOpening[];
  readonly combos: readonly UnaidedWindowCombo[];
}

/** How far back (frames) a chain step looks for the opener's operator's press (UnaidedWindowCombo.chain). */
const CHAIN_FRAMES = 5 * FPS;

/**
 * An operator's own basic attacks while not controlled (UnaidedRun.teammates), each side's casts (chain steps) and their
 * damage; `landed`: the simulated ones that landed a hit, all a log can show (absent in a run kept before round 84).
 */
export interface UnaidedTeammates {
  readonly simulated: { readonly casts: number; readonly landed?: number; readonly damage: number };
  readonly logged: { readonly casts: number; readonly damage: number };
}

/** One side's damage over the log's length: in all, per operator, and per operator and damage kind (`<operator>:<kind>`, bias.ts BiasKind). */
export interface UnaidedTotals {
  readonly total: number;
  readonly perOperator: Readonly<Record<string, number>>;
  readonly perKind: Readonly<Record<string, number>>;
}

/** A press to make: its operator, the skill the replay made it as, its kind and logged frame, and its place in the made list. */
interface Pending {
  readonly operator: string;
  readonly skillId: string;
  readonly kind: SkillType | null;
  readonly logged: number;
  readonly index: number;
}

/** A press judged on a state: the state it starts from (a swap made first), its start or why it can't, and the gate. */
interface Judged {
  readonly p: Pending;
  readonly pre: TimelineState;
  readonly start: number | null;
  readonly own: number;
  readonly gate?: UnaidedGate;
  readonly words?: string;
  readonly dropped?: string;
  readonly fillers?: number;
  readonly as?: string;
  readonly short?: number;
  readonly tied?: number;
  readonly unavailable?: string;
  /** Gate `queue`: the icons' window keys (windowsAhead). */
  readonly ahead?: readonly string[];
  readonly waived?: UnaidedPress["waived"];
}

/** Per gate: the presses it held (count, own frames summed), dropped, topped up (count, the energy or SP lacked) and cast as the attack input's step instead. */
export interface UnaidedGateCount {
  held: number;
  frames: number;
  dropped: number;
  toppedUp: number;
  short: number;
  as: number;
}

/**
 * The unaided simulation's scenario for a fixture (no rotation: unaidedRun presses step by step): the fixture's team and
 * enemy, the log's length, expected crits (rolled where a crit-triggered effect is in the team: simulationCritMode), teammates' own attacks, the stage's start energy and team SP, the enemy's
 * HP and the stretches it was away as the log shows them (the replay's readings: enemy-hp, enemy-away, kill-gaps,
 * fight-opening), a revival's refill at the log's life's end (stage.ts fixtureRevivals, as a simulation's enemy action),
 * the stage factors the log check reads at each logged hit as damage-taken windows (stage.ts stageDamageFactors), and a
 * break phase from its logged start to the simulation's own Stagger break (an enemy action `breakPhase`:
 * stage.ts stageBreakPhaseStarts; the backlog-after-round-70 point 1).
 */
export function unaidedScenario(data: GameData, fx: LogFixture, controlled: string | undefined, assume?: Readonly<Record<string, string>>): TimelineScenario {
  data = fixtureData(data, fx);
  const last = fx.hits.reduce((m, h) => Math.max(m, h.t), 0);
  const enemyHp = loggedEnemyHp(data, fx, readingOf(assume, "enemy-hp"));
  const opening = openingAway(fx, readingOf(assume, "fight-opening"));
  const kills = readingOf(assume, "kill-gaps") === "absent" && !fx.severalTargets
    ? killGaps(fx).flatMap((w) => {
        const [from, to] = [frameOf(w.from + KILL_EDGE_MS), frameOf(w.to - KILL_EDGE_MS)];
        return to >= from ? [{ from, to }] : [];
      })
    : [];
  const enemyAway = [...(opening ? [opening] : []), ...enemyAwaySpans(fx, readingOf(assume, "enemy-away")), ...kills];
  const revivals = fixtureRevivals(data, fx);
  const sp = fixtureStageSp(data, fx);
  const energy = fixtureStartEnergy(data, fx);
  // Round 70 (the round-69-census report point 2): the stage factors the log check reads at each logged hit, as the
  // simulation's damage-taken windows (engine situation.ts scenarioFactorModifiers), so landedTotal carries them.
  const factors = stageDamageFactors(fx);
  // A break phase (Hard 11's ×0.1) from its logged start to the simulation's own Stagger break, not the log's.
  const phases = stageBreakPhaseStarts(fx);
  const refills = loggedRefills(data, fx);
  // Both at the log's frames (EnemyActionSpec.logTimed), which no stop of the simulation's holds (the
  // round-71-versions-casts-leadfiles report point 1: on the enemy's clock the team's stops opened the phase late).
  const enemyActions = [...(revivals.length ? [{ kind: "revival" as const, at: revivals.map((r) => frameOf(r.lifeEnd)), logTimed: true as const }] : []), ...(phases.length ? [{ kind: "breakPhase" as const, at: phases, logTimed: true as const }] : []),
    // The enemy's own refills of its Stagger bar (stage.ts loggedRefills), the frame before the hit that shows each.
    ...(refills.length ? [{ kind: "recover" as const, at: refills.map((t) => Math.max(0, frameOf(t) - 1)), logTimed: true as const }] : [])];
  const scenario: TimelineScenario = {
    team: fx.team,
    target: { enemy: fx.enemy.id, level: fx.enemy.level },
    durationFrames: frameOf(last) + 1,
    rotation: [],
    options: { crit: "expected", teammateAttacks: true, ...(assume && Object.keys(assume).length ? { assume } : {}) },
    ...(controlled ? { controlled } : {}),
    ...(enemyHp?.length ? { enemyHp } : {}),
    ...(enemyAway.length ? { enemyAway } : {}),
    ...(enemyActions.length ? { enemyActions } : {}),
    ...(sp ? { stageSp: sp } : {}),
    ...(energy ? { startEnergy: energy } : {}),
    ...(factors.length ? { damageFactors: factors } : {}),
  };
  // Rolled crits where a crit-triggered effect is in the team, as a search plays it (simulationCritMode: with expected crits
  // no hit counts as a crit, and MI Security's layers or Wolven Blood's never build), from the rules' first seed.
  const crit = simulationCritMode(data, scenario);
  return crit === "expected" ? scenario : { ...scenario, options: { ...scenario.options, crit, seed: UNAIDED_SEED } };
}

/** The seed of the unaided simulation's rolled crits (efsim rules' first seed). */
export const UNAIDED_SEED = 1001;

/** Why a press isn't made (null: it is): a teammate's own attack, a follow-up, an expiry. */
function notPressedWhy(ctx: TimelineContext, m: LogBuffReplay["replay"]["made"][number]): string | null {
  if (m.cast.expires) return "expiry";
  if (m.cast.teammate) return "teammate attack";
  const skill = ctx.kits.get(m.cast.operator)?.skills.find((s) => s.skillId === m.skillId);
  if (!skill) return "no kit skill";
  if (skill.followUpOnly) return "follow-up";
  return null;
}

/** notPressedWhy's casts as the account counts them (ReplayAccount.notPresses). */
const NOT_PRESSED_WORDS: Readonly<Record<string, string>> = { "teammate attack": "teammate's own attack (the simulation makes its own)", "follow-up": "follow-up of another skill" };

/** Whether a press needs its operator controlled (a basic attack, a dive). */
function needsControl(ctx: TimelineContext, p: Pending): boolean {
  if (p.kind === "basic") return true;
  return ctx.data.operators[p.operator]?.dive?.end === p.skillId;
}

/** The gate of its own that holds a press from `from` (the state advanced there), in words: the first in startFrom's order that holds. */
function gateAt(ctx: TimelineContext, st: TimelineState, p: Pending, from: number): { gate: UnaidedGate; words: string; ahead?: readonly string[] } {
  const at = advance(ctx, st, from);
  const ready = Math.ceil(at.readyAt[p.skillId] ?? 0);
  if (ready > from) return { gate: "cooldown", words: `its cooldown, ready at frame ${ready}` };
  const lock = startGateWords(ctx, at, p.operator, p.skillId, from);
  if (lock.frame > from) return { gate: "lock", words: lock.words };
  const costs = skillCosts(ctx, p.operator, p.skillId, from);
  const cost = spCostAt(ctx, at, p.operator, costs, from);
  if (spAt(at, from) < cost - 1e-6) return { gate: "sp", words: `${spAt(at, from).toFixed(0)} SP of ${cost}` };
  if (costs.energyCost > 0 && (at.energy[p.operator] ?? 0) < costs.energyCost - 1e-9) return { gate: "energy", words: `${(at.energy[p.operator] ?? 0).toFixed(1)} energy of ${costs.energyCost}` };
  const skill = kitSkill(ctx, p.operator, p.skillId);
  if (needsWindow(ctx, p.operator, skill)) {
    if (!windowOpen(at, p.operator, windowKey(ctx, p.operator, p.skillId), from)) return { gate: "window", words: "its combo window shut" };
    const ahead = windowsAhead(ctx, at, p.operator, p.skillId, from);
    if (ahead.length) return { gate: "queue", words: `older icons up: ${ahead.join(", ")}`, ahead };
  }
  const over = skill.kind === "ultimate" ? showOver(ctx, at, from) : from;
  if (over > from) return { gate: "show", words: `another's ultimate, whose cinematic runs to frame ${over}` };
  return { gate: "other", words: "a later gate" };
}

/** The gate an engine error names. */
function errorGate(error: string): UnaidedGate {
  if (/ultimate energy/.test(error)) return "energy";
  if (/combo trigger|window/.test(error)) return "window";
  if (/SP/.test(error)) return "sp";
  if (/cooldown/.test(error)) return "cooldown";
  if (/controlled/.test(error)) return "control";
  return "other";
}

/** The first frame from `from` to `to` at which the operator's energy reaches `cost`, or null (energy only grows until the ultimate spends it). */
function energyReached(ctx: TimelineContext, st: TimelineState, operator: string, cost: number, from: number, to: number): number | null {
  const has = (f: number) => (advance(ctx, st, f).energy[operator] ?? 0) >= cost - 1e-9;
  if (to < from || !has(to)) return null;
  let [lo, hi] = [from, to];
  if (has(lo)) return lo;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (has(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** A basic attack of the chain's (skillSpecification 1, not a dive's or a finisher's). */
function chainBasic(ctx: TimelineContext, operator: string, skillId: string): boolean {
  return ctx.kits.get(operator)?.skills.some((s) => s.skillId === skillId && s.kind === "basic") === true && ctx.data.skills[skillId]?.timing?.specification === 1;
}

/**
 * The attack-input presses that reach a logged chain step from the state (the log shows a step only where its hits are
 * logged: the presses before it are the player's too): the shortest path to it over the chain's windows (SkillTiming
 * windows naming the operator's basic attacks) from a step the chain points at now or from a chain head, each press with
 * the frames from its start to the logged step's (its windows' earliest frames summed), the logged step last.
 */
export function chainPresses(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string): { readonly skill: string; readonly lead: number }[] {
  const basics = (ctx.kits.get(operator)?.skills ?? []).filter((s) => chainBasic(ctx, operator, s.skillId));
  const chain = state.chainNext[operator];
  const open = chain ? [chain, ...(chain.alternatives ?? [])].filter((c) => c.until >= state.frame).map((c) => c.skill) : [];
  const starts = [...new Set([...open, ...basics.filter((s) => !s.chainStep).map((s) => s.skillId)])];
  const names = new Set(basics.map((s) => s.skillId));
  // Breadth first from every start at once, the open steps first: the fewest presses, the chain's own step on a tie.
  const prev = new Map<string, { from: string | null; frames: number }>(starts.map((s) => [s, { from: null, frames: 0 }]));
  const queue = [...starts];
  while (queue.length && !prev.has(skillId)) {
    const x = queue.shift() as string;
    for (const w of ctx.data.skills[x]?.timing?.windows ?? []) {
      if (w.conditional) continue;
      for (const y of w.skills) if (names.has(y) && !prev.has(y)) {
        prev.set(y, { from: x, frames: w.from });
        queue.push(y);
      }
    }
  }
  if (!prev.has(skillId)) return [{ skill: skillId, lead: 0 }];
  const path: { skill: string; lead: number }[] = [];
  let lead = 0;
  for (let x: string | null = skillId; x !== null; ) {
    const step = prev.get(x) as { from: string | null; frames: number };
    path.unshift({ skill: x, lead });
    lead += step.frames;
    x = step.from;
  }
  return path;
}

/**
 * A logged basic-attack chain press whose way from the chain starts at a chain head while the chain points at another
 * step (its head itself, or a step only a head reaches): the player reset the chain first (a dash, which no log
 * records), so the operator's chain is dropped before it. The attack input would otherwise cast the chain's step, and
 * the head waits for the step's action to end (timing.ts chainAfter: the chain goes on while the step runs; round 69,
 * 68 of the logs' 516 basic presses after their step's window, inside its action, were a chain head).
 */
function withChainReset(ctx: TimelineContext, state: TimelineState, p: Pending, base: number): TimelineState {
  const shown = advance(ctx, state, Math.max(state.frame, base - 1));
  const open = chainSteps(shown, p.operator, Math.max(shown.frame, base));
  if (!open.length) return state;
  const head = chainPresses(ctx, shown, p.operator, p.skillId)[0]?.skill ?? p.skillId;
  if (open.includes(head) || ctx.kits.get(p.operator)?.skills.find((s) => s.skillId === head)?.chainStep) return state;
  const { [p.operator]: _dropped, ...rest } = state.chainNext;
  return { ...state, chainNext: rest };
}

/**
 * A press judged on the state: a swap first where it needs its operator controlled, then its earliest start, waiting for
 * energy up to `until` (`topUp`: then topped up). A basic attack the engine refuses there (its chain isn't at the step, a
 * buff maps the input elsewhere) is the attack input: the step the input casts that starts first by `until`
 * (buttons.ts attackInputSkill, round 66), as the log check's replay makes it (replayrun.ts replayedSkill).
 */
function judge(ctx: TimelineContext, state: TimelineState, p: Pending, until: number, topUp: boolean): Judged {
  const base = Math.max(p.logged, state.frame);
  // A hold by its frame applied first where nothing of the press comes before it (a chain step's attack presses do).
  if (!chainBasic(ctx, p.operator, p.skillId) && holdBetween(ctx, state, base)) state = advance(ctx, state, base);
  let pre = state;
  if (needsControl(ctx, p) && state.controlled !== p.operator) {
    const swap = earliestStart(ctx, state, { operator: p.operator, skill: "swap", at: base });
    if ("error" in swap) return { p, pre, start: null, own: 0, gate: "control", words: swap.error, dropped: swap.error };
    pre = applyNow(ctx, advance(ctx, state, swap.frame), { operator: p.operator, skill: "swap" });
  }
  if (chainBasic(ctx, p.operator, p.skillId)) pre = withChainReset(ctx, pre, p, base);
  const unfilled = pre;
  // A chain step: the attack-input presses before it, each as late as its lead to the logged step allows.
  let fillers = 0;
  if (chainBasic(ctx, p.operator, p.skillId)) {
    for (const f of chainPresses(ctx, advance(ctx, pre, Math.max(pre.frame, base - 1)), p.operator, p.skillId).slice(0, -1)) {
      const r = earliestStart(ctx, pre, { operator: p.operator, skill: f.skill, at: Math.max(pre.frame, p.logged - f.lead) });
      if ("error" in r) break;
      pre = applyNow(ctx, advance(ctx, pre, r.frame), { operator: p.operator, skill: f.skill });
      fillers++;
    }
  }
  const j = judgeFrom(ctx, pre, p, base, until, topUp);
  if (j.start === null && j.gate !== "energy" && p.kind === "basic" && ctx.data.skills[p.skillId]?.timing?.specification === 1) {
    const input = attackInputSkill(ctx, unfilled, p.operator, { at: Math.max(unfilled.frame, base), by: until, except: p.skillId });
    if (input) {
      const h = held(ctx, unfilled, { ...p, skillId: input.skill }, base, input.frame, until, topUp);
      return { ...h, p, as: input.skill, gate: h.gate ?? (j.gate as UnaidedGate), words: `${h.words ? `${h.words}; ` : ""}${j.words ?? ""}` };
    }
  }
  return fillers ? { ...j, fillers } : j;
}

/**
 * The first of a shared key's other candidates (CastChoice.candidates, the operator's kit skills but the press's own)
 * whose earliest start from `pre` at `base` is within LOCK_ON_TIME of it, or null where none is (UnaidedPress.otherFits).
 */
function otherCandidateFits(ctx: TimelineContext, pre: TimelineState, p: Pending, candidates: readonly string[], base: number): string | null {
  const kit = ctx.kits.get(p.operator)?.skills ?? [];
  for (const c of candidates) {
    if (c === p.skillId || !kit.some((s) => s.skillId === c)) continue;
    const r = earliestStart(ctx, pre, { operator: p.operator, skill: c, at: Math.max(pre.frame, base) });
    if (!("error" in r) && r.frame <= base + LOCK_ON_TIME) return c;
  }
  return null;
}

/**
 * The state a press is made on at its frame whatever its gates say (no lock, cooldown or queue asked): the energy and SP
 * it costs filled where short, and its combo window, where shut, opened for it alone, counting 1 (as drivers.ts
 * replayCast does for a logged press it finds shut).
 */
export function forcedPress(ctx: TimelineContext, st: TimelineState, operator: string, skill: string): TimelineState {
  const costs = skillCosts(ctx, operator, skill, st.frame);
  let s = st;
  if (costs.energyCost > 0 && (s.energy[operator] ?? 0) < costs.energyCost) s = { ...s, energy: { ...s.energy, [operator]: costs.energyCost } };
  const sp = spCostAt(ctx, s, operator, costs, s.frame);
  if (spAt(s, s.frame) < sp) s = { ...s, sp: Math.max(s.sp, sp) };
  const key = windowKey(ctx, operator, skill);
  if (needsWindow(ctx, operator, kitSkill(ctx, operator, skill)) && !windowOpen(s, operator, key, s.frame)) s = forceComboWindow(ctx, s, key, skill, s.frame, s.frame + 1);
  return s;
}

/** A press a gate refused (`j`), made at its logged frame all the same (UnaidedPress.waived). */
function waivedPress(ctx: TimelineContext, state: TimelineState, j: Judged): Judged {
  const p = j.p;
  let pre = advance(ctx, state, Math.max(p.logged, state.frame));
  if (needsControl(ctx, p) && pre.controlled !== p.operator) pre = applyNow(ctx, pre, { operator: p.operator, skill: "swap" });
  pre = forcedPress(ctx, pre, p.operator, p.skillId);
  return { p, pre, start: pre.frame, own: 0, ...(j.gate ? { gate: j.gate } : {}), ...(j.words ? { words: j.words } : {}), ...(j.ahead ? { ahead: j.ahead } : {}), ...(j.unavailable !== undefined ? { unavailable: j.unavailable } : {}), waived: { own: j.start === null ? null : j.own } };
}

/** judge after the swap and the chain's presses: the press's earliest start from `pre`, its own hold from `base`. */
function judgeFrom(ctx: TimelineContext, pre: TimelineState, p: Pending, base: number, until: number, topUp: boolean): Judged {
  const action: RotationAction = { operator: p.operator, skill: p.skillId, at: base };
  let r = earliestStart(ctx, pre, action);
  // The part of the kit's condition that refused it (round 70, the round-69-team-chains report point 3), kept as the
  // press's `unavailable` where that condition held or dropped it (round 71).
  let unavailable: string | undefined;
  if ("error" in r && / isn't available at frame /.test(r.error)) {
    const at = advance(ctx, pre, Math.max(pre.frame, base));
    // No single failed part (timing.ts unavailableWords): the whole condition.
    const failed = unavailableBy(ctx, at, p.operator, p.skillId, at.frame) ?? kitSkill(ctx, p.operator, p.skillId).available;
    unavailable = failed ? predicateWords(failed) : undefined;
  }
  if ("error" in r && / isn't available at frame /.test(r.error)) {
    // A state that ended up to NOISE_FRAMES before it: made on the last frame that allows it.
    for (let f = base - 1; f >= Math.max(pre.frame, base - NOISE_FRAMES); f--) {
      const early = earliestStart(ctx, pre, { ...action, at: f });
      if (!("error" in early) && early.frame <= base) return { p, pre, start: early.frame, own: 0, tied: base - early.frame };
    }
  }
  if ("error" in r && / isn't available at frame /.test(r.error) && until > base) {
    // A skill its kit makes unavailable then (a state the simulation reached late: Arcane's Gloompurge Arcana a
    // Cluster Strike later, round 69): it waits for the state up to the operator's next press, as for energy and a
    // combo window, the state judged frame by frame.
    let s = advance(ctx, pre, Math.max(pre.frame, base));
    const why = unavailable ? ` (${unavailable})` : "";
    for (let f = s.frame + 1; f <= until; f++) {
      s = advance(ctx, s, f);
      if (!skillAvailable(ctx, s, p.operator, p.skillId, f)) continue;
      const j = judgeFrom(ctx, pre, p, f, until, topUp);
      if (j.start === null) return j;
      const words = `unavailable to frame ${f}${why}${j.words ? `; ${j.words}` : ""}`;
      return { ...j, own: j.start - base, gate: j.gate ?? "other", words, ...(unavailable !== undefined && !j.gate ? { unavailable } : {}) };
    }
  }
  if ("error" in r) {
    const gate = errorGate(r.error);
    if (gate !== "energy") {
      // The gate that holds it at its frame where one does (an error after a wait names the wait's end, not the gate).
      const g = gateAt(ctx, pre, p, Math.max(pre.frame, base));
      return { p, pre, start: null, own: 0, gate: g.gate === "other" ? gate : g.gate, words: g.gate === "other" ? r.error : `${g.words} (${r.error})`, dropped: r.error, ...(g.ahead ? { ahead: g.ahead } : {}), ...(unavailable !== undefined && g.gate === "other" ? { unavailable } : {}) };
    }
    // Too little ultimate energy: wait for it (the engine's earliestStart doesn't), up to the operator's next press.
    const cost = skillCosts(ctx, p.operator, p.skillId, base).energyCost;
    const f = energyReached(ctx, pre, p.operator, cost, base, until);
    if (f === null) {
      if (!topUp) return { p, pre, start: null, own: 0, gate, words: r.error, dropped: `${r.error}; not by the operator's next press` };
      // Topped up at its logged frame: the bar filled to the cost (an ultimate whose energy the simulation lacks).
      const at = advance(ctx, pre, Math.max(pre.frame, base));
      const has = at.energy[p.operator] ?? 0;
      const filled: TimelineState = { ...at, energy: { ...at.energy, [p.operator]: cost } };
      const t = earliestStart(ctx, filled, action);
      if ("error" in t) return { p, pre, start: null, own: 0, gate: errorGate(t.error), words: t.error, dropped: t.error };
      return { ...held(ctx, filled, p, base, t.frame, until, topUp, { gate: "energy", words: `${has.toFixed(1)} energy of ${cost}, topped up` }), gate: "energy", words: `${has.toFixed(1)} energy of ${cost}, topped up`, short: cost - has };
    }
    r = earliestStart(ctx, pre, { ...action, at: f });
    if ("error" in r) return { p, pre, start: null, own: 0, gate: errorGate(r.error), words: r.error, dropped: r.error };
    return held(ctx, pre, p, base, r.frame, until, topUp, { gate: "energy", words: `${(advance(ctx, pre, base).energy[p.operator] ?? 0).toFixed(1)} energy of ${cost}` });
  }
  return held(ctx, pre, p, base, r.frame, until, topUp);
}

/** A press that starts at `start`: its own hold from `base` and the gate behind it; dropped where a gate other than the lock holds it past `until`. */
function held(ctx: TimelineContext, pre: TimelineState, p: Pending, base: number, start: number, until: number, topUp: boolean, known?: { gate: UnaidedGate; words: string }): Judged {
  const own = start - base;
  if (own <= 0) return { p, pre, start, own: 0 };
  // The chain's presses before it (judge) may have run past its frame: a lock of its own operator's.
  const found = known ?? gateAt(ctx, pre, p, Math.max(pre.frame, base));
  const g: ReturnType<typeof gateAt> = found.gate === "other" && pre.frame > base ? { gate: "lock", words: "the attack-input presses before it" } : found;
  const ahead = g.ahead ? { ahead: g.ahead } : {};
  if (start > until && g.gate === "sp" && topUp) {
    // The team's SP topped up to the cost at its frame (the log check's replay does the same: TOPUP).
    const from = Math.max(pre.frame, base);
    const at = advance(ctx, pre, from);
    const cost = spCostAt(ctx, at, p.operator, skillCosts(ctx, p.operator, p.skillId, from), from);
    const has = spAt(at, from);
    const filled: TimelineState = { ...at, sp: Math.max(at.sp, cost) };
    const t = earliestStart(ctx, filled, { operator: p.operator, skill: p.skillId, at: base });
    if (!("error" in t) && t.frame <= until) return { p, pre: filled, start: t.frame, own: t.frame - base, gate: "sp", words: `${g.words}, topped up`, short: cost - has };
  }
  if (start > until && g.gate !== "lock") return { p, pre, start: null, own, gate: g.gate, words: g.words, ...ahead, dropped: `held ${own} frames, past the operator's next press` };
  return { p, pre, start, own, gate: g.gate, words: g.words, ...ahead };
}

/**
 * A fight's unaided simulation: the presses the log check's replay made (`replay`, else replayed here), played as
 * above, and the damage of both sides over the log's length. `atPress` (round 70, the round-69-fire-chains report point
 * 1): called with the simulation's state at each started press's start, before its cast (and the press's index in
 * `presses`), for a view's question about the simulation's state there (unaidedstate.ts: a kit stack, a kit buff),
 * with no record of its own here. `afterPress` (round 71, the round-70-unaided-views report point 5): the state just
 * after each started press's cast, with the run's context: any later frame's state up to the next press is it advanced
 * (unaidedstate.ts unaidedHitStateRows reads a stack at a landing so). `waive`: the refused presses made at their logged
 * frame all the same (UnaidedPress.waived; round 124): with every gate waived each refusal left is a first cause, and
 * one gate waived alone, or every gate but one, is what that gate costs. `keep` (round 162): a skill's press the
 * simulation can't make by its operator's next one stays wanted, and is made as soon as the simulation allows it, up to
 * its operator's next logged press of the same kind: a player presses an icon when it lights, where the plain run
 * throws the press away with all it would have led to.
 */
export function unaidedRun(data: GameData, short: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly landings?: boolean; readonly keepInputs?: boolean; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly waive?: UnaidedWaive; readonly keep?: boolean; readonly watch?: string; readonly watchTriggers?: readonly string[]; readonly atPress?: (state: TimelineState, press: number) => void; readonly afterPress?: (state: TimelineState, press: number, ctx: TimelineContext) => void } = {}): UnaidedRun {
  data = fixtureData(data, fx);
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const made = replay.replay.made;
  const firstBasic = made.find((m) => m.cast.kind === "basic" && !m.cast.teammate);
  const holds = unaidedHolds(fx, replay.replay, opts.holds ?? "pauses");
  const clockHolds = unaidedClockHolds(holds);
  // `keepInputs`: each landing keeps its damage inputs (TimelineScenario.keepInputs), for a census that computes a
  // landing again with another side's modifiers (scripts/probes/unaided/modifier-census.ts; round 69 D).
  // The simulation records its window events (TimelineScenario.recordWindows): UnaidedPress.simOpener and the `watch`ed
  // openings read them.
  // The enemy's interrupted weaknesses the log's bar shows (stage.ts loggedInterrupts, read against the log check's
  // landings' kit Stagger; round 74: Hard 11's four a fight, 600 of its 980 bar), each an enemy action `interrupt` the
  // frame before the logged bar that first shows it, at the log's frame (logTimed): its AI's skill and the team's
  // interrupting hit are in neither the data nor the log.
  const base = unaidedScenario(data, fx, firstBasic?.cast.operator, opts.assume);
  const interrupts = loggedInterrupts(data, fx, landedStaggerByMoment(data, replay.replay.hits)).flatMap((x) => Array.from({ length: x.count }, () => ({ kind: "interrupt" as const, at: [Math.max(0, frameOf(x.t) - 1)], poise: x.poise, logTimed: true as const })));
  // The player's combo priority setting, as the log's tied icons show it (comboorder.ts; round 124).
  const comboPriority = loggedComboPriority(fx.team.map((b) => b.operator), tiedPresses(replay.replay.windowHistory ?? []));
  const scenario: TimelineScenario = { ...base, ...(comboPriority ? { comboPriority } : {}), ...(interrupts.length ? { enemyActions: [...(base.enemyActions ?? []), ...interrupts] } : {}), ...(clockHolds.length ? { clockHolds } : {}), ...(opts.watchTriggers?.length ? { watchTriggers: opts.watchTriggers } : {}), ...(opts.keepInputs ? { keepInputs: true } : {}), recordWindows: true };
  const ctx = createContext(data, scenario);
  const heldFrames = { pause: 0, hidden: 0 };
  for (const h of holds) heldFrames[h.kind] += h.frames;
  const notPressed: Record<string, number> = {};
  const queues = new Map<string, Pending[]>();
  const notPresses = new Map<number, string>();
  made.forEach((m, index) => {
    const why = notPressedWhy(ctx, m);
    if (why) {
      notPressed[why] = (notPressed[why] ?? 0) + 1;
      notPresses.set(index, NOT_PRESSED_WORDS[why] ?? why);
      return;
    }
    const p: Pending = { operator: m.cast.operator, skillId: m.skillId, kind: m.cast.kind, logged: Math.max(0, m.frame), index };
    queues.set(p.operator, [...(queues.get(p.operator) ?? []), p]);
  });
  for (const q of queues.values()) q.sort((a, b) => a.logged - b.logged || a.index - b.index);
  let state = init(ctx);
  // The casts the log check's replay made before the log began (BuffReplay.beforeLog: Liino's Vocalist Stance in ten
  // development fights, Xaihi's battle skill in three), made as there (replayrun.ts withCastBeforeLog: run as long as
  // it ran before the log, its SP and energy not kept; round 67: without it Liino's stance-gated combo windows never
  // opened in those fights; round 68: one helper, where a press at frame 0 had put her stance 2.2 s late).
  for (const b of replay.replay.beforeLog ?? []) state = withCastBeforeLog(ctx, state, b);
  const presses: UnaidedPress[] = [];
  const firstJudged = new Map<Pending, { base: number; j: Judged }>();
  const end = scenario.durationFrames;
  // The enemy's attacks and charges no log records, where a logged combo is the evidence: an operator whose kit opens
  // its combo window only on one (Ember's, Purrchena's, Snowshine's `attacked`, Catcher's `enemyCharge`) has her window
  // opened at each logged combo of hers, as the log check forces it there (drivers.ts replayCast; round 67, 04d4's 37
  // combos). Not as an enemy attack: one would open every such window, Snowshine's too (her kit's interim reading takes
  // any attack for her HP threshold), whose unpressed icon then holds the newer ones in the queue.
  const enemyOnly = new Set(fx.team.map((b) => b.operator).filter((op) => enemyOnlyOpener(ctx.kits.get(op))));
  const evidenced = new Set<Pending>();
  const forcedWindows = new Set<Pending>();
  // Per press, what its account needs beside it (accountfill.ts unaidedAccount).
  const outcome: Omit<UnaidedOutcome, "press">[] = [];
  // What the check's icons are read with at a queue-held press (UnaidedPress.ahead).
  const checkQueue = replay.replay.context?.() ?? queueContextOf(data, fx.team.map((b) => b.operator));
  // `watch` (round 68, the round-67-combo-windows report point 2): the watched operator's window openings (round 70:
  // from the simulation's window events), and each of its combos a window or the queue held or dropped (UnaidedWindows).
  const watchKeys = opts.watch !== undefined ? new Set(windowCombos(ctx.kits.get(opts.watch)).map((s) => windowKey(ctx, opts.watch as string, s.skillId))) : null;
  const watched: Omit<UnaidedWindowCombo, "chain">[] = [];
  const eventWords = (e: NonNullable<TimelineState["comboWindow"][string]["event"]>, own = opts.watch) => openerWords({ event: e }, (op) => ctx.data.operators[op]?.name ?? op, own);
  // Per press (by its index) a shut window of whose check opening the simulation's is looked up at the end (simOpener).
  const checkOpened = new Map<number, number>();
  const simOpening = (key: string, w: TimelineState["comboWindow"][string]): UnaidedSimOpening => {
    const event = w.event ? eventWords(w.event) : undefined;
    // A window no trigger opened is one this run forced (forceComboWindow).
    return { key, frame: w.from, until: w.until, ...(w.by !== undefined ? { by: w.by } : { forced: true as const }), ...(event ? { event } : {}) };
  };
  // The dives that hit nothing, which the log shows only by the value of what they set off (valuefirings.ts: Tangtang's
  // early rogue wave and its Riot Bringer Waterspouts, 7 of the development logs' 13; round 121: no press of the check's
  // stands for one, and the simulated stare ran out into the plain wave), each as late after its owner's ultimate as
  // logged; only the trigger it set off runs on it, as in the log check.
  const dives = [...valueFiringEvents(data, fx, opts.assume)];
  /** Makes the dives due by `frame`: whether there was one (a press judged before it is judged again). */
  const divesBy = (frame: number): boolean => {
    let made = false;
    for (let d = dives[0]; d; d = dives[0]) {
      const owner = d.event.operators?.[0];
      const ultimate = presses.findLast((x) => x.operator === owner && x.kind === "ultimate");
      const at = d.frame + (ultimate?.start != null ? ultimate.start - ultimate.logged : 0);
      if (at > frame) return made;
      dives.shift();
      made = true;
      state = replayEvent(ctx, state, Math.max(state.frame, at), d.event.make, [], d.event.only);
    }
    return made;
  };
  // `keep`: the dropped presses still wanted, by operator and kind, each with its place in `presses`.
  const wanted = new Map<string, { readonly p: Pending; readonly at: number }>();
  /** Makes the wanted press that can start soonest, where one can by `by`: whether there was one. */
  const makeWanted = (by: number): boolean => {
    let best: { key: string; p: Pending; at: number; start: number } | undefined;
    for (const [key, w] of wanted) {
      const r = earliestStart(ctx, state, { operator: w.p.operator, skill: w.p.skillId, at: Math.max(state.frame, w.p.logged) });
      if (!("error" in r) && r.frame <= Math.max(by, state.frame) && r.frame <= end && (!best || r.frame < best.start)) best = { key, ...w, start: r.frame };
    }
    if (!best) return false;
    if (divesBy(best.start)) return true;
    wanted.delete(best.key);
    const { dropped: _, ...press } = presses[best.at] as UnaidedPress;
    presses[best.at] = { ...press, start: best.start, own: best.start - best.p.logged, kept: true };
    state = applyNow(ctx, advance(ctx, state, best.start), { operator: best.p.operator, skill: best.p.skillId });
    opts.afterPress?.(state, best.at, ctx);
    return true;
  };
  for (;;) {
    const heads = [...queues.values()].filter((q) => q.length).map((q) => q[0] as Pending).sort((a, b) => a.logged - b.logged || a.index - b.index);
    divesBy(heads[0]?.logged ?? end);
    if (wanted.size && makeWanted(heads[0]?.logged ?? end)) continue;
    if (!heads.length) break;
    for (const h of heads) {
      if (h.kind !== "combo" || !enemyOnly.has(h.operator) || evidenced.has(h)) continue;
      evidenced.add(h);
      const key = windowKey(ctx, h.operator, h.skillId);
      const from = Math.max(state.frame, h.logged);
      // As long as an opened window lasts (not replayCast's next frame): the press is judged from here by the engine's
      // gates and may start later (a lock, the queue).
      if (windowOpen(advance(ctx, state, from), h.operator, key, from)) continue;
      state = forceComboWindow(ctx, state, key, h.skillId, from, from + COMBO_WINDOW_FRAMES);
      forcedWindows.add(h);
    }
    // The operator's next logged press after this one: a press held past it is dropped (unless its own action holds it).
    const until = (p: Pending) => (queues.get(p.operator) as Pending[])[1]?.logged ?? end;
    const judged = new Map<Pending, Judged>();
    const of = (p: Pending): Judged => {
      let j = judged.get(p);
      if (!j) {
        j = judge(ctx, state, p, until(p), opts.topUp !== false);
        if (j.gate && opts.waive?.({ operator: p.operator, skillId: p.skillId, logged: p.logged, gate: j.gate, own: j.start === null ? null : j.own })) j = waivedPress(ctx, state, j);
        judged.set(p, j);
      }
      if (!firstJudged.has(p)) firstJudged.set(p, { base: Math.max(p.logged, state.frame), j });
      return j;
    };
    // The first head starts no later than the next head's logged frame: nothing can come before it.
    // The earliest logged head dropped is dropped for good: what its teammates press later in the log can't be what let
    // the player press it (a press that waits on a teammate's earlier press held past it is judged again below).
    let best = of(heads[0] as Pending);
    // A combo dropped behind an older icon whose combo is its operator's next press by this one's next (two combos
    // pressed inside one slow-down, the check's placement putting the newer first: open-problems "Time gates" item 9's
    // 90; round 67, f978 5.17 s Ardelia behind Si): the older goes first, as the shared key fires it. Her cast lock may
    // hold it at its logged frame too, and is the gate told then (d9e5's Arcane, round 139). Not for the other gates: a
    // combo dropped for its own window or cooldown has no icon, and windowsAhead then names every lit one.
    if (best.start === null && (best.gate === "queue" || best.gate === "lock")) {
      const from = Math.max(state.frame, best.p.logged);
      const older = new Set(windowsAhead(ctx, advance(ctx, state, from), best.p.operator, best.p.skillId, from).map((k) => k.split(">")[0]));
      const first = heads.find((h) => h !== best.p && h.kind === "combo" && older.has(h.operator) && h.logged <= until(best.p));
      const j = first && of(first);
      if (j && j.start !== null) best = j;
    }
    const next = heads[1];
    if (best.p === heads[0] && next && best.start !== null && best.start > next.logged) {
      for (const h of heads.slice(1)) {
        const j = of(h);
        const [a, b] = [j.start ?? Infinity, best.start ?? Infinity];
        if (a < b) best = j;
      }
      // Every head dropped: the first one goes (its drop changes nothing).
    }
    // A press held past a dive: the dive first (94e2: a press held to 43.10 s, past the stare's own end).
    if (best.start !== null && divesBy(best.start)) continue;
    const p = best.p;
    (queues.get(p.operator) as Pending[]).shift();
    // Its own hold from where it was first judged (a teammate's press that went first while it waited moves the state
    // past its frame), and the gate that held it then.
    const first = firstJudged.get(p) as { base: number; j: Judged };
    const own = best.start === null ? best.own : Math.max(0, best.start - first.base);
    const why = own > 0 && best.start !== null && !best.gate ? first.j : best;
    const opener = p.kind === "combo" && (why.gate === "window" || why.gate === "queue") && (best.start === null || own > 0 || best.waived) ? replayOpener(ctx, replay, p) : undefined;
    const cast = (made[p.index] as (typeof made)[number]).cast;
    const ahead = why.gate === "queue" ? why.ahead?.map((key): UnaidedIcon => {
      const [operator, skill] = key.split(">") as [string, string | undefined];
      return { operator, ...(skill !== undefined ? { skill } : {}), check: checkIcon(checkQueue, replay.replay, p.operator, p.skillId, p.logged, key) };
    }) : undefined;
    // A shared key's press the lock held: would another of its key's skills have started on time from the same state?
    const otherFits = cast.chosen && why.gate === "lock" && own > 0 && best.start !== null ? otherCandidateFits(ctx, first.j.pre, p, cast.chosen.candidates, first.base) : undefined;
    presses.push({ operator: p.operator, skillId: p.skillId, kind: p.kind, logged: p.logged, start: best.start, own, ...placementMarks((made[p.index] as (typeof made)[number]).cast), ...(why.gate ? { gate: why.gate } : {}), ...(why.words ? { words: why.words } : {}), ...(ahead ? { ahead } : {}), ...(best.dropped ? { dropped: best.dropped } : {}), ...(best.fillers ? { fillers: best.fillers } : {}), ...(best.as ? { as: best.as } : {}), ...(best.short !== undefined ? { short: best.short } : {}), ...(best.tied !== undefined ? { tied: best.tied } : {}), ...(best.waived ? { waived: best.waived } : {}), ...(why.unavailable !== undefined ? { unavailable: why.unavailable } : {}), ...(otherFits !== undefined ? { otherFits } : {}), ...(opener ? { opener: opener.words, openerClass: opener.cls, ...(opener.by !== undefined ? { openerBy: opener.by } : {}) } : {}) });
    outcome.push({ made: p.index, ...(forcedWindows.has(p) ? { forced: true } : {}) });
    if (opener?.cls === "check-event" && why.gate === "window" && opener.stretch) checkOpened.set(presses.length - 1, opener.stretch.opened);
    if (watchKeys && p.operator === opts.watch && opener) {
      // The window the simulation's state showed where the press was first judged (what its gate saw).
      const at = advance(ctx, first.j.pre, Math.max(first.j.pre.frame, first.base));
      const w = at.comboWindow[windowKey(ctx, p.operator, p.skillId)];
      watched.push({ press: presses.at(-1) as UnaidedPress, check: opener.stretch ?? null, sim: w ? simOpening(windowKey(ctx, p.operator, p.skillId), w) : null });
    }
    wanted.delete(`${p.operator}:${p.kind}`);
    if (opts.keep && best.start === null && KEPT_KINDS.has(p.kind)) wanted.set(`${p.operator}:${p.kind}`, { p, at: presses.length - 1 });
    if (best.start === null || best.start > end) continue;
    const at = advance(ctx, best.pre, best.start);
    opts.atPress?.(at, presses.length - 1);
    // A combo placed inside a teammate's ultimate stop was pressed earlier in it, where its cooldown began.
    const cooldownFrom = heldPress(ctx, at, p, best.as ?? p.skillId, best.start);
    state = applyNow(ctx, at, { operator: p.operator, skill: best.as ?? p.skillId }, cooldownFrom !== undefined ? { cooldownFrom } : {});
    opts.afterPress?.(state, presses.length - 1, ctx);
  }
  const final = advance(ctx, state, Math.max(state.frame, end));
  // The watched operator's openings and refreshes, from the simulation's own window events (recordWindows).
  const OPENING_KINDS: ReadonlySet<string> = new Set(["opened", "refreshed", "replaced", "forced", "ahead"]);
  const openings: UnaidedSimOpening[] = watchKeys
    ? (final.windowEvents ?? []).flatMap((e) => {
        if (!watchKeys.has(e.key) || !OPENING_KINDS.has(e.kind) || e.until === undefined) return [];
        const event = e.event ? eventWords(e.event) : undefined;
        return [{ key: e.key, frame: e.frame, until: e.until, ...(e.by !== undefined ? { by: e.by } : {}), ...(event ? { event } : {}), ...(e.kind === "forced" ? { forced: true as const } : {}), kind: e.kind as NonNullable<UnaidedSimOpening["kind"]> }];
      })
    : [];
  const pressesOut = presses.map((p, i): UnaidedPress => {
    const opened = checkOpened.get(i);
    if (opened === undefined || p.opener === undefined) return p;
    const key = windowKey(ctx, p.operator, p.skillId);
    const mine = (final.windowEvents ?? []).flatMap((e) => {
      if (e.key !== key || !OPENING_KINDS.has(e.kind)) return [];
      const event = e.event ? eventWords(e.event, p.operator) : undefined;
      return [{ frame: e.frame, kind: e.kind as NonNullable<UnaidedSimOpening["kind"]>, ...(event ? { event } : {}) }];
    });
    return { ...p, simOpener: simOpener(mine, p.opener, opened) };
  });
  const team = fx.team.map((b) => b.operator);
  const landed = landedHits(final).filter((h) => h.frame <= end);
  const simulated = Object.fromEntries(team.map((op) => [op, landedTotal(landed.filter((h) => h.operator === op))]));
  const simKinds: Record<string, number> = {};
  const byKind = new Map<string, LandedHit[]>();
  for (const h of landed) {
    const k = `${h.operator}:${landingKind(ctx, h)}`;
    byKind.set(k, [...(byKind.get(k) ?? []), h]);
  }
  for (const [k, hits] of byKind) simKinds[k] = landedTotal(hits);
  const logged: Record<string, number> = Object.fromEntries(team.map((op) => [op, 0]));
  const logKinds: Record<string, number> = {};
  for (const h of fx.hits) {
    logged[h.operator] = (logged[h.operator] ?? 0) + (h.uncapped ?? h.value);
    add(logKinds, `${h.operator}:${biasKindOf(data, fx, h)}`, h.uncapped ?? h.value);
  }
  const total = (o: Readonly<Record<string, number>>) => Object.values(o).reduce((a, b) => a + b, 0);
  // Teammates' own basic attacks: the engine's (casts marked teammate) against the log's (the replay's teammate casts
  // and the logged hits they were placed from).
  const teammates: Record<string, UnaidedTeammates> = {};
  const teammateSkills: Record<string, Record<string, UnaidedTeammates>> = {};
  const count = (simCasts: ReadonlySet<number>, logCasts: readonly (typeof made)[number][]): UnaidedTeammates => {
    const refs = new Set(logCasts.flatMap((m) => m.cast.landings.map((l) => l.ref)));
    const own = landed.filter((h) => h.cast !== undefined && simCasts.has(h.cast));
    return {
      simulated: { casts: simCasts.size, landed: new Set(own.map((h) => h.cast)).size, damage: landedTotal(own) },
      logged: { casts: logCasts.length, damage: fx.hits.reduce((a, h, i) => a + (refs.has(String(i)) ? (h.uncapped ?? h.value) : 0), 0) },
    };
  };
  for (const op of team) {
    const own = new Set(final.casts.flatMap((c, i) => (c.operator === op && c.teammate ? [i] : [])));
    const logCasts = made.filter((m) => m.cast.operator === op && m.cast.teammate);
    teammates[op] = count(own, logCasts);
    const skills = [...new Set([...logCasts.map((m) => m.skillId), ...[...own].map((i) => (final.casts[i] as (typeof final.casts)[number]).skill)])].sort();
    if (skills.length) teammateSkills[op] = Object.fromEntries(skills.map((s) => [s, count(new Set([...own].filter((i) => final.casts[i]?.skill === s)), logCasts.filter((m) => m.skillId === s))]));
  }
  // The landings of casts the simulation had begun by the log's end that land past it (byHit's `past`): a hit a hold
  // pushed out of the fight, which a pairing of two runs would else call lost (the round-74-b-stagger report point 3).
  const begun = final.casts.length;
  const past = landedHits(advance(ctx, final, end + PAST_END_FRAMES)).filter((h) => h.frame > end && (h.cast === undefined || h.cast < begun));
  const account = unaidedAccount(data, short, fx, replay.replay, {
    pressed: outcome.map((o, i) => ({ ...o, press: pressesOut[i] as UnaidedPress })),
    notPressed: notPresses,
    landing: fx.hits.map((h) => {
      const l = parseReactionEvent(h.event) ? replay.replay.statusLanding(h) : replay.replay.landing(h);
      return "unknown" in l ? null : { key: hitKey(l.operator, l.skillId, l.hitId), frame: l.frame, damage: 0 };
    }),
    simulated: landed.map((l) => ({ key: hitKey(l.operator, l.skillId, l.hitId), frame: l.frame, damage: landedTotal([l]) })),
    past: past.map((l) => ({ key: hitKey(l.operator, l.skillId, l.hitId), frame: l.frame, damage: 0 })),
    end,
    ...(replay.placement ? { placement: replay.placement } : {}),
  });
  return {
    log: short, account, team, byHit: byHitOf(data, fx, replay.replay, landed, past), ...(holds.length ? { holds: heldFrames } : {}), several: !!fx.severalTargets, durationFrames: end, presses: pressesOut, notPressed, teammates, ...(Object.keys(teammateSkills).length ? { teammateSkills } : {}), ...(opts.landings ? { landings: landed, reactions: final.reactions.filter((r) => r.frame <= end) } : {}),
    ...(opts.watch !== undefined ? { windows: { operator: opts.watch, openings: openings.sort((a, b) => a.frame - b.frame || a.key.localeCompare(b.key)), combos: watched.map((w) => ({ ...w, chain: openerChain(presses, w.press) })) } } : {}),

    ...(opts.watchTriggers?.length ? { firings: final.triggerFirings ?? [], refusals: final.triggerRefusals ?? [] } : {}),
    simulated: { total: total(simulated), perOperator: simulated, perKind: simKinds },
    logged: { total: total(logged), perOperator: logged, perKind: logKinds },
  };
}

/**
 * The ultimates over the runs, each operator's first in its fight apart from its later ones (the start bar isn't in
 * the log, fixtureStartEnergy aside): how many, how many its energy couldn't pay at the logged frame (topped up or
 * dropped for energy), and the energy short summed.
 */
export function ultimateShorts(runs: readonly UnaidedRun[]): Record<"first" | "later", { of: number; short: number; energy: number }> {
  const out = { first: { of: 0, short: 0, energy: 0 }, later: { of: 0, short: 0, energy: 0 } };
  for (const r of runs) {
    const seen = new Set<string>();
    for (const p of r.presses) {
      if (p.kind !== "ultimate") continue;
      const c = seen.has(p.operator) ? out.later : out.first;
      seen.add(p.operator);
      c.of++;
      if (p.gate === "energy" && (p.short !== undefined || p.start === null)) {
        c.short++;
        c.energy += p.short ?? 0;
      }
    }
  }
  return out;
}

/** What opened the log check's replay's window for a combo press (UnaidedPress.opener, openerClass). */
function replayOpener(ctx: TimelineContext, replay: LogBuffReplay, p: Pick<Pending, "operator" | "skillId" | "logged">): { readonly words: string; readonly cls: UnaidedOpenerClass; readonly by?: string; readonly stretch?: UnaidedWindowCombo["check"] } {
  const s = stretchAt(replay.replay.windowHistory, windowKey(ctx, p.operator, p.skillId), p.logged);
  if (!s) return { words: "none", cls: "none" };
  const last = [s.first, ...s.refreshes].filter((e) => e.frame <= p.logged).at(-1) ?? s.first;
  const stretch = { from: s.first.frame, to: s.end.frame, how: s.end.how, opened: last.frame };
  if (last.kind === "forced" || last.kind === "ahead") return { words: last.kind, cls: last.kind, stretch };
  return { words: openerWords(last, (op) => ctx.data.operators[op]?.name ?? op, p.operator) ?? (last.by !== undefined ? `trigger ${last.by}` : "no event"), cls: "check-event", ...(last.event ? { by: last.event.operator } : {}), stretch };
}

/**
 * A held combo's opener followed back over the run's presses (UnaidedWindowCombo.chain): the opener event's operator's
 * press logged latest by the combo's logged frame (within CHAIN_FRAMES; the event's own press, a guess by time), its
 * fate, and on from that press while it was held or dropped behind a `check-event` opener of its own (at most five).
 */
export function openerChain(presses: readonly UnaidedPress[], p: UnaidedPress): UnaidedChainStep[] {
  const out: UnaidedChainStep[] = [];
  const seen = new Set<UnaidedPress>([p]);
  let cur = p;
  for (let by = p.openerBy; by !== undefined && out.length < 5; ) {
    const prior = presses.filter((x) => x.operator === by && !seen.has(x) && x.logged <= cur.logged && x.logged >= cur.logged - CHAIN_FRAMES).reduce<UnaidedPress | undefined>((a, x) => (!a || x.logged >= a.logged ? x : a), undefined);
    if (!prior) break;
    seen.add(prior);
    out.push({ operator: prior.operator, skillId: prior.skillId, logged: prior.logged, start: prior.start, own: prior.own, ...(prior.gate ? { gate: prior.gate } : {}), ...(prior.words ? { words: prior.words } : {}), ...(prior.opener ? { opener: prior.opener } : {}), ...(prior.openerClass ? { openerClass: prior.openerClass } : {}) });
    // Pressed on time: the chain ends there.
    if (prior.start !== null && prior.own === 0) break;
    cur = prior;
    by = prior.openerBy;
  }
  return out;
}

/**
 * The watched operator's windows in lines (`zmdlogs unaided <fixture> --windows <op>`): the openings the simulation's
 * states showed, then per combo a window or the queue held or dropped its fate, the check's window (its stretch and the
 * opener it read), the simulation's window at its frame, and the opener's chain in the simulation.
 */
export function unaidedWindowLines(data: GameData, run: Pick<UnaidedRun, "log" | "windows">): string[] {
  const w = run.windows;
  if (!w) return [`${run.log}: no watched operator`];
  const name = (op: string) => data.operators[op]?.name ?? op;
  const opening = (o: UnaidedSimOpening) => `${sec(o.frame)}–${sec(o.until)} s${o.key !== w.operator ? ` (${o.key.split(">")[1]})` : ""}${o.kind && o.kind !== "opened" && o.kind !== "forced" ? ` ${o.kind}` : ""}${o.forced ? " forced at a logged combo" : ""}${o.event ? ` by ${o.event}` : o.by !== undefined ? ` by trigger ${o.by}` : ""}`;
  const fate = (x: Pick<UnaidedPress, "start" | "own" | "gate" | "words" | "logged">) => (x.start === null ? `dropped by ${x.gate ?? "?"}` : x.own > 0 ? `held ${sec(x.own)} s by ${x.gate ?? "?"}, started ${sec(x.start)} s` : `on time at ${sec(x.start)} s`) + (x.words && (x.start === null || x.own > 0) ? ` (${x.words})` : "");
  const out = [
    `${run.log}: ${name(w.operator)}'s combo windows in the unaided simulation: ${w.openings.length} opening(s) and refresh(es) (the simulation's window events)${w.openings.length ? `: ${w.openings.map(opening).join("; ")}` : ""}`,
    `${w.combos.length} combo(s) a window or the queue held or dropped, each: its fate; the log check's window (stretch, the opening it read); the simulation's window at its frame; the check's opener followed back in the simulation (the opener's operator's latest press by then, within ${sec(CHAIN_FRAMES)} s):`,
  ];
  for (const c of w.combos) {
    const p = c.press;
    out.push(`  ${sec(p.logged)} s ${p.skillId}: ${fate(p)}`);
    out.push(`      check: ${c.check ? `stretch ${sec(c.check.from)}–${sec(c.check.to)} s (${c.check.how}), opening read at ${sec(c.check.opened)} s: ` : ""}${p.opener ?? "none"} (${p.openerClass ?? "none"})`);
    out.push(`      simulation: ${c.sim ? `${c.sim.until < (p.start ?? p.logged) ? "ran out" : "open"}, last opened ${opening(c.sim)}` : "never opened by then"}`);
    for (const [i, s] of c.chain.entries()) out.push(`      ${i === 0 ? "chain:" : "      "} ${name(s.operator)} ${s.skillId} logged ${sec(s.logged)} s: ${fate(s)}${s.opener ? ` [its check window: ${s.opener} (${s.openerClass ?? "none"})]` : ""}`);
    if (!c.chain.length && p.openerBy !== undefined) out.push(`      chain: no press of ${name(p.openerBy)} logged within ${sec(CHAIN_FRAMES)} s before it (the opener's event isn't a press of its own: a status, a reaction, a teammate's attack)`);
  }
  return out;
}

/** A queue-held or dropped press's least explained icon: the last of CHECK_ICONS among its `ahead` (the most the check's own). */
export function queueClass(p: Pick<UnaidedPress, "ahead">): CheckIcon | undefined {
  return p.ahead?.length ? p.ahead.map((a) => a.check).reduce((a, b) => (CHECK_ICONS.indexOf(b) > CHECK_ICONS.indexOf(a) ? b : a)) : undefined;
}

/**
 * The presses the icon queue held or dropped in words: how many the check made past the same older icon (by OLDER_WHY:
 * the queue reading's), how many behind one of the same frame there (the reading's tie rule), how many behind an icon
 * only the simulation had up, or older (its timing's), and behind whom;
 * empty where there is none (or none kept since round 84).
 */
export function queueWords(presses: readonly UnaidedPress[], name: (op: string) => string): string {
  const mine = presses.filter((p) => p.gate === "queue" && p.ahead?.length);
  if (!mine.length) return "";
  const count = (keys: readonly (string | undefined)[]) => {
    const m = new Map<string, number>();
    for (const k of keys) if (k !== undefined) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${k} ${n}`).join(", ");
  };
  const part = (what: string, cs: readonly CheckIcon[]) => {
    const ps = mine.filter((p) => cs.includes(queueClass(p) as CheckIcon));
    return ps.length ? [`${what} ${ps.length} (${ps.filter((p) => p.start === null).length} dropped${cs.length > 1 ? `; ${count(ps.map(queueClass))}` : ""})`] : [];
  };
  const parts = [...part("older in the check too, pressed past there", OLDER_WHY), ...part("a tie in the check", ["tie"]), ...part("the simulation's alone", ["down", "newer"]), ...part("the check's own window shut", ["own-shut"])];
  return `${mine.length} press(es) behind an older icon: ${parts.join("; ")}; behind ${count(mine.flatMap((p) => (p.ahead ?? []).map((a) => name(a.operator))))}`;
}

/** SimOpener's classes in the order the lines print them, in words. */
const SIM_OPENER_WORDS: readonly (readonly [SimOpener["cls"], string])[] = [["alike", "opened with the check's, shut at the press"], ["late", "the same event later"], ["other", "another event first"], ["earlier", "only an earlier opening, used or run out"], ["none", "none"]];

/**
 * `zmdlogs unaided … --windows <op>[,…]|all --summary`: over the fights, per operator the combos its shut window held or
 * dropped where the check's was opened by an event, by what the simulation's own window did (SimOpener): counts, the
 * median lateness and range, and whose events the check's openers without one were; `list`: each press.
 */
export function simOpenerLines(data: GameData, runs: readonly Pick<UnaidedRun, "log" | "several" | "presses">[], opts: { readonly operators?: readonly string[]; readonly list?: boolean } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const by = new Map<string, { log: string; p: UnaidedPress }[]>();
  let old = 0;
  for (const r of runs) for (const p of r.several ? [] : r.presses) {
    if (p.gate !== "window" || p.openerClass !== "check-event" || (opts.operators?.length && !opts.operators.includes(p.operator))) continue;
    if (p.simOpener) by.set(p.operator, [...(by.get(p.operator) ?? []), { log: r.log, p }]);
    else old++;
  }
  const out = [`Combos a shut window held or dropped where an event opened the log check's window, ${runs.filter((r) => !r.several).length} fights against one target: what opened the simulation's within ${OPENER_LATE / FPS} s of the check's opening (median seconds after it, range)${old ? `; ${old} not read (runs kept before round 84)` : ""}:`];
  for (const [op, ps] of [...by].sort((a, b) => b[1].length - a[1].length || name(a[0]).localeCompare(name(b[0])))) {
    const parts = SIM_OPENER_WORDS.flatMap(([cls, words]) => {
      const mine = ps.filter((x) => x.p.simOpener?.cls === cls);
      if (!mine.length) return [];
      const lags = mine.flatMap((x) => (x.p.simOpener?.after !== undefined ? [x.p.simOpener.after] : [])).sort((a, b) => a - b);
      if (lags.length) return [`${words} ${mine.length} (${sec(lags[Math.floor((lags.length - 1) / 2)] as number)} s, ${sec(lags[0] as number)}–${sec(lags.at(-1) as number)})`];
      const whose = new Map<string, number>();
      for (const x of mine) whose.set(name(x.p.openerBy ?? "?"), (whose.get(name(x.p.openerBy ?? "?")) ?? 0) + 1);
      return [`${words} ${mine.length} (the check's openers: ${[...whose].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([w, n]) => `${w} ${n}`).join(", ")})`];
    });
    out.push(`  ${name(op).padEnd(16)} ${String(ps.length).padStart(3)} (${ps.filter((x) => x.p.start === null).length} dropped): ${parts.join("; ")}`);
    if (opts.list) for (const { log, p } of ps) out.push(`      ${log} ${sec(p.logged).padStart(7)} s ${shortSkill(p.skillId)} ${p.start === null ? "dropped" : `held ${sec(p.own)} s`}: the check by ${p.opener}; the simulation ${p.simOpener?.after === undefined ? "none" : `${p.simOpener.after >= 0 ? "+" : "−"}${sec(Math.abs(p.simOpener.after))} s${p.simOpener.event ? ` by ${p.simOpener.event}` : ""} (${p.simOpener.cls})`}`);
  }
  if (!by.size) out.push("  none");
  return out;
}

/** Presses' openers counted by class (UnaidedPress.openerClass), and per class its words by count (the class's own word alone for forced, ahead, none). */
export function openerCounts(presses: readonly UnaidedPress[]): Map<UnaidedOpenerClass, { n: number; words: Map<string, number> }> {
  const out = new Map<UnaidedOpenerClass, { n: number; words: Map<string, number> }>();
  for (const p of presses) {
    if (!p.openerClass) continue;
    const c = out.get(p.openerClass) ?? { n: 0, words: new Map<string, number>() };
    c.n++;
    // An event's words without whose it was ("by Ardelia"): the event kinds the simulation lacks.
    const w = (p.opener ?? p.openerClass).replace(/ by .*/, "");
    c.words.set(w, (c.words.get(w) ?? 0) + 1);
    out.set(p.openerClass, c);
  }
  return out;
}

/** openerCounts in words: `check-event 12 (reaction combustion forced 5, …), forced 3, …`; the event classes' top `top` words. */
export function openerCountWords(counts: ReadonlyMap<UnaidedOpenerClass, { n: number; words: ReadonlyMap<string, number> }>, top = 4): string {
  return UNAIDED_OPENER_CLASSES.filter((k) => counts.get(k)?.n).map((k) => {
    const c = counts.get(k) as { n: number; words: ReadonlyMap<string, number> };
    if (k !== "check-event") return `${k} ${c.n}`;
    const ws = [...c.words].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return `${k} ${c.n} (${ws.slice(0, top).map(([w, n]) => `${w} ${n}`).join(", ")}${ws.length > top ? `, ${ws.length - top} more kinds` : ""})`;
  }).join(", ");
}

function add(o: Record<string, number>, k: string, v: number): void {
  o[k] = (o[k] ?? 0) + v;
}

/**
 * A simulated landing's kind, as bias.ts biasKindOf splits a logged hit: its kit skill's where the skill has its hit, a
 * kit trigger's own hit (`trigger`, whatever skill it lands as), a status event's (`status`), else `other`.
 */
function landingKind(ctx: TimelineContext, h: Pick<LandedHit, "operator" | "skillId" | "hitId">): BiasKind {
  if (h.skillId.startsWith("reaction:")) return "status";
  const kit = ctx.kits.get(h.operator);
  const skill = kit?.skills.find((s) => s.skillId === h.skillId && s.hits.some((x) => x.id === h.hitId));
  if (skill) return (BIAS_KINDS as readonly string[]).includes(skill.kind) ? (skill.kind as BiasKind) : "other";
  if (kit?.triggers.some((t) => allActions(t.do).some((a) => a.kind === "hits" && a.hits.some((x) => x.id === h.hitId)))) return "trigger";
  return ctx.data.skills[h.skillId] || kit?.skills.some((s) => s.skillId === h.skillId) ? "other" : "status";
}

/** A signed error in % (simulated ÷ logged − 1), null without a logged value. */
export function unaidedPct(simulated: number, logged: number): number | null {
  return logged > 0 ? 100 * (simulated / logged - 1) : null;
}

/** Seconds of frames, two decimals. */
const sec = (f: number) => (f / FPS).toFixed(2);

/** A signed % in words. */
const pctWords = (p: number | null) => (p === null ? "-" : `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`);

/** A press's start less its logged frame (the drift it carries, its own hold and what came before), null where dropped. */
export function pressDrift(p: Pick<UnaidedPress, "start" | "logged">): number | null {
  return p.start === null ? null : p.start - p.logged;
}

/** Per gate: the held presses (count, own frames summed), the dropped ones, the topped-up ones (count, lacked) and those cast as the attack input's step. */
export function gateCounts(presses: readonly UnaidedPress[]): Record<UnaidedGate, UnaidedGateCount> {
  const out = Object.fromEntries(UNAIDED_GATES.map((g) => [g, { held: 0, frames: 0, dropped: 0, toppedUp: 0, short: 0, as: 0 }])) as Record<UnaidedGate, UnaidedGateCount>;
  for (const p of presses) {
    if (!p.gate) continue;
    const c = out[p.gate];
    if (p.start === null) c.dropped++;
    else if (p.own > 0) {
      c.held++;
      c.frames += p.own;
    }
    if (p.start !== null && p.short !== undefined) {
      c.toppedUp++;
      c.short += p.short;
    }
    if (p.start !== null && p.as) c.as++;
  }
  return out;
}

/** The presses its kit made unavailable, per operator and skill, per failed part (UnaidedPress.unavailable): held (count, own frames summed) and dropped. */
export interface UnavailableCount {
  readonly operator: string;
  readonly skillId: string;
  readonly part: string;
  held: number;
  frames: number;
  dropped: number;
}

/**
 * The presses a kit's `available` held or dropped, per operator, skill and failed part (UnaidedPress.unavailable),
 * the most presses first (round 71, the backlog-after-round-70 point 2: the count had taken a `--json` dump and a
 * scratch tally).
 */
export function unavailableCounts(presses: readonly UnaidedPress[]): UnavailableCount[] {
  const by = new Map<string, UnavailableCount>();
  for (const p of presses) {
    if (p.unavailable === undefined) continue;
    const key = `${p.operator}\u0000${p.skillId}\u0000${p.unavailable}`;
    const c = by.get(key) ?? { operator: p.operator, skillId: p.skillId, part: p.unavailable, held: 0, frames: 0, dropped: 0 };
    if (p.start === null) c.dropped++;
    else {
      c.held++;
      c.frames += p.own;
    }
    by.set(key, c);
  }
  return [...by.values()].sort((a, b) => b.held + b.dropped - (a.held + a.dropped) || b.frames - a.frames);
}

/**
 * unavailableCounts in lines, a skill each: `<operator> <skill>: <part> 12 held (34.50 s), 3 dropped`; none where no
 * press was held or dropped so. `operators`: only theirs.
 */
export function unavailableLines(data: GameData, presses: readonly UnaidedPress[], opts: { readonly operators?: readonly string[] } = {}): string[] {
  const rows = unavailableCounts(presses).filter((c) => !opts.operators?.length || opts.operators.includes(c.operator));
  if (!rows.length) return [];
  return [
    "Presses their kit's `available` held or dropped, per skill by the failed part (UnaidedPress.unavailable; a held one's own hold summed):",
    ...rows.map((c) => `  ${data.operators[c.operator]?.name ?? c.operator} ${shortSkill(c.skillId)}: ${c.part}: ${[c.held ? `${c.held} held (${sec(c.frames)} s)` : "", c.dropped ? `${c.dropped} dropped` : ""].filter(Boolean).join(", ")}`),
  ];
}

/** The gates in words: `sp 3 held (1.20 s), 1 dropped, 1 topped up (40 short); …`, those with none left out. */
export function gateWords(c: Record<UnaidedGate, UnaidedGateCount>): string {
  const parts = UNAIDED_GATES.filter((g) => c[g].held || c[g].dropped || c[g].toppedUp || c[g].as).map((g) => `${g} ${[c[g].held ? `${c[g].held} held (${sec(c[g].frames)} s)` : "", c[g].dropped ? `${c[g].dropped} dropped` : "", c[g].toppedUp ? `${c[g].toppedUp} topped up (${Math.round(c[g].short)} short)` : "", c[g].as ? `${c[g].as} cast as the input's step` : ""].filter(Boolean).join(", ")}`);
  return parts.length ? parts.join("; ") : "none held";
}

/**
 * One fight's unaided simulation in lines: the totals, per operator its error and its held and dropped presses by gate
 * and the drift of its presses (median and largest start less logged), per damage kind each side; with `presses`
 * each held or dropped press (its logged frame, start, own hold, gate and words).
 */
export function unaidedFightLines(data: GameData, r: UnaidedRun, opts: { readonly presses?: boolean; readonly account?: boolean; readonly operators?: readonly string[] } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const pressed = r.presses.length;
  const held = r.holds ? `; clocks held ${[r.holds.pause ? `${sec(r.holds.pause)} s by the log's pauses` : "", r.holds.hidden ? `${sec(r.holds.hidden)} s by the check's hidden holds` : ""].filter(Boolean).join(", ")}` : "";
  const out = [`${r.log}${r.several ? " (several targets: one enemy simulated, totals not comparable)" : ""}: ${sec(r.durationFrames)} s${held}, ${pressed} presses (${r.presses.filter((p) => p.start === null).length} dropped; not pressed: ${Object.entries(r.notPressed).map(([k, v]) => `${v} ${k}`).join(", ") || "none"}); damage simulated ${Math.round(r.simulated.total)} against logged ${Math.round(r.logged.total)}: ${pctWords(unaidedPct(r.simulated.total, r.logged.total))}`, ...(r.account ? accountLines(data, r.account, { full: opts.account ?? false }) : ["What of the log the simulation rejected: not recorded, the run was kept before round 102 (--fresh)."]).map((l) => `  ${l}`)];
  for (const op of r.team) {
    if (opts.operators?.length && !opts.operators.includes(op)) continue;
    const mine = r.presses.filter((p) => p.operator === op);
    const drifts = mine.map(pressDrift).filter((d): d is number => d !== null).sort((a, b) => a - b);
    const median = drifts.length ? (drifts[Math.floor((drifts.length - 1) / 2)] as number) : 0;
    out.push(`  ${name(op)}: ${pctWords(unaidedPct(r.simulated.perOperator[op] ?? 0, r.logged.perOperator[op] ?? 0))} (${Math.round(r.simulated.perOperator[op] ?? 0)} / ${Math.round(r.logged.perOperator[op] ?? 0)}); ${mine.length} presses, ${gateWords(gateCounts(mine))}; drift median ${sec(median)} s, largest ${sec(drifts.at(-1) ?? 0)} s`);
    const kinds = BIAS_KINDS.filter((k) => (r.simulated.perKind[`${op}:${k}`] ?? 0) || (r.logged.perKind[`${op}:${k}`] ?? 0));
    out.push(`      ${kinds.map((k) => `${k} ${Math.round(r.simulated.perKind[`${op}:${k}`] ?? 0)}/${Math.round(r.logged.perKind[`${op}:${k}`] ?? 0)}`).join(", ")}`);
    const openers = openerCounts(mine);
    if (openers.size) out.push(`      combos a window or the queue held or dropped, by what opened the check's window: ${openerCountWords(openers)}`);
    const queue = queueWords(mine, name);
    if (queue) out.push(`      ${queue}`);
    const [t, f] = [r.teammates?.[op], r.forcedTeammates?.[op]];
    if (t && (t.simulated.casts || t.logged.casts || hasSteps(f))) out.push(`      own attacks while not controlled: ${t.simulated.casts} chain steps (${Math.round(t.simulated.damage)} damage) simulated against ${t.logged.casts} (${Math.round(t.logged.damage)}) logged${forcedWords(f, true)}`);
    const bySkill = teammateSkillWords(r.teammateSkills?.[op]);
    if (bySkill) out.push(`      ${bySkill}`);
    if (!opts.presses) continue;
    for (const p of mine) {
      if (!p.own && p.start !== null && !p.as && p.short === undefined) continue;
      const placed = pressPlacementWords(p);
      out.push(`      ${sec(p.logged)} → ${p.start === null ? "dropped" : `${sec(p.start)} s`} ${p.skillId}${p.as ? ` as ${p.as}` : ""}${p.own ? ` held ${sec(p.own)} s` : ""}${p.short !== undefined ? ` topped up ${p.short.toFixed(1)}` : ""} by ${p.gate ?? "?"}${p.fillers ? ` (${p.fillers} attack presses before it)` : ""}${p.opener ? ` [the check's window: ${p.openerClass === "check-event" ? `${p.opener} (check-event)` : p.opener}]` : ""}${p.ahead?.length ? ` [the check's icons: ${p.ahead.map((a) => `${name(a.operator)} ${a.check}`).join(", ")}]` : ""}${placed ? ` [${placed}]` : ""}: ${p.dropped && p.start === null ? `${p.dropped}; ` : ""}${p.words ?? ""}`);
    }
  }
  return out;
}

/** One operator's unaided error over fights (unaidedOperatorRows). */
export interface UnaidedOperatorRow {
  readonly operator: string;
  readonly fights: number;
  /** Per fight simulated ÷ logged − 1 (%): mean, median, mean of |·|. */
  readonly mean: number;
  readonly median: number;
  readonly meanAbs: number;
  /** Per kind summed over the fights: simulated, logged. */
  readonly kinds: Readonly<Partial<Record<BiasKind, { readonly simulated: number; readonly logged: number }>>>;
  readonly gates: Record<UnaidedGate, UnaidedGateCount>;
  readonly presses: number;
  /** Its presses over the fights. */
  readonly pressList: readonly UnaidedPress[];
  /** Its own attacks while not controlled, summed over the fights (UnaidedRun.teammates). */
  readonly teammates: UnaidedTeammates;
  /** The same in the forced run, summed over the fights that have it (UnaidedRun.forcedTeammates). */
  readonly forced?: UnaidedTeammates;
}

/** Per operator over the fights against one target (a several-targets fight's totals aren't comparable): unaidedOperatorRows' rows, the largest |mean| first. */
export function unaidedOperatorRows(runs: readonly UnaidedRun[]): UnaidedOperatorRow[] {
  const by = new Map<string, { errs: number[]; kinds: Partial<Record<BiasKind, { simulated: number; logged: number }>>; presses: UnaidedPress[]; teammates: UnaidedTeammates[]; forced: UnaidedTeammates[] }>();
  for (const r of runs) {
    if (r.several) continue;
    for (const op of r.team) {
      const e = unaidedPct(r.simulated.perOperator[op] ?? 0, r.logged.perOperator[op] ?? 0);
      if (e === null) continue;
      const row = by.get(op) ?? { errs: [], kinds: {}, presses: [], teammates: [], forced: [] };
      row.errs.push(e);
      const f = r.forcedTeammates?.[op];
      if (f) row.forced.push(f);
      const t = r.teammates?.[op];
      if (t) row.teammates.push(t);
      for (const k of BIAS_KINDS) {
        const [s, l] = [r.simulated.perKind[`${op}:${k}`] ?? 0, r.logged.perKind[`${op}:${k}`] ?? 0];
        if (!s && !l) continue;
        const c = row.kinds[k] ?? { simulated: 0, logged: 0 };
        row.kinds[k] = { simulated: c.simulated + s, logged: c.logged + l };
      }
      row.presses.push(...r.presses.filter((p) => p.operator === op));
      by.set(op, row);
    }
  }
  return [...by].map(([operator, x]): UnaidedOperatorRow => {
    const sorted = [...x.errs].sort((a, b) => a - b);
    return {
      operator, fights: x.errs.length,
      mean: x.errs.reduce((a, b) => a + b, 0) / x.errs.length,
      median: sorted[Math.floor((sorted.length - 1) / 2)] as number,
      meanAbs: x.errs.reduce((a, b) => a + Math.abs(b), 0) / x.errs.length,
      kinds: x.kinds, gates: gateCounts(x.presses), presses: x.presses.length, pressList: x.presses, teammates: sumTeammates(x.teammates), ...(x.forced.length ? { forced: sumTeammates(x.forced) } : {}),
    };
  }).sort((a, b) => Math.abs(b.mean) - Math.abs(a.mean));
}

/**
 * The fights' unaided error per operator in lines: fights, the mean, median and mean |error| of simulated ÷ logged − 1,
 * the log check's own mean bias beside it where given (`check`: operator → mean %, from measure's kept bias records),
 * the error per damage kind (summed over the fights), and the held and dropped presses by gate; first the whole
 * fights' line (their totals' mean and mean |error|) and the gates over every operator.
 */
export function unaidedOperatorLines(data: GameData, runs: readonly UnaidedRun[], opts: { readonly check?: ReadonlyMap<string, { readonly mean: number; readonly fights: number }>; readonly operators?: readonly string[] } = {}): string[] {
  const one = runs.filter((r) => !r.several);
  const errs = one.map((r) => unaidedPct(r.simulated.total, r.logged.total)).filter((e): e is number => e !== null);
  const all = one.flatMap((r) => r.presses);
  const out = [
    `${one.length} fights against one target${runs.length > one.length ? ` (${runs.length - one.length} several-targets fights left out)` : ""}: the fight's total simulated ÷ logged − 1, mean ${pctWords(errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length))}, mean |·| ${(errs.reduce((a, b) => a + Math.abs(b), 0) / Math.max(1, errs.length)).toFixed(1)}%; ${all.length} presses, ${gateWords(gateCounts(all))}`,
    accountsLine(one.map((r) => r.account)),
    ((u) => `Ultimates the simulation's energy couldn't pay at their logged frame (topped up, or dropped under --strict): first of their operator in the fight ${u.first.short} of ${u.first.of} (${Math.round(u.first.energy)} energy; the start bar is unknown), later ${u.later.short} of ${u.later.of} (${Math.round(u.later.energy)})`)(ultimateShorts(one)),
    ((t) => `Teammates' own attacks (an operator's basic attacks while not controlled): ${t.simulated.casts} chain steps${hitlessWords(t.simulated)}, ${Math.round(t.simulated.damage)} damage simulated, against ${t.logged.casts} steps, ${Math.round(t.logged.damage)} damage logged (${pctWords(unaidedPct(t.simulated.damage, t.logged.damage))} of the logged damage)${forcedWords(one.some((r) => r.forcedTeammates) ? sumTeammates(one.flatMap((r) => Object.values(r.forcedTeammates ?? {}))) : undefined, false)}`)(
      sumTeammates(one.flatMap((r) => Object.values(r.teammates ?? {}))),
    ),
    `Combos a window or the queue held or dropped, by what opened the log check's window (UnaidedPress.openerClass: check-event, an event the simulation lacks; forced, the check's own forced window; ahead; none, no window of the check's): ${openerCountWords(openerCounts(all)) || "none"}`,
    ...((q) => (q ? [`Presses the icon queue held or dropped, by what the log check's replay has of the same icon at the logged press (UnaidedPress.ahead; gatesview.ts CheckIcon): ${q}`] : []))(queueWords(all, (op) => data.operators[op]?.name ?? op)),
    "Per operator (fights; the error of its damage per fight: mean, median, mean |·|; the log check's mean bias in the same fights; per kind the error summed over the fights; held and dropped presses by gate):",
  ];
  for (const row of unaidedOperatorRows(runs)) {
    if (opts.operators?.length && !opts.operators.includes(row.operator)) continue;
    const check = opts.check?.get(row.operator);
    const kinds = BIAS_KINDS.filter((k) => row.kinds[k]).map((k) => {
      const c = row.kinds[k] as { simulated: number; logged: number };
      return `${k} ${pctWords(unaidedPct(c.simulated, c.logged))}`;
    });
    out.push(`  ${(data.operators[row.operator]?.name ?? row.operator).padEnd(16)} ${String(row.fights).padStart(3)}  ${pctWords(row.mean).padStart(8)} ${pctWords(row.median).padStart(8)} ${row.meanAbs.toFixed(1).padStart(6)}%  check ${check ? pctWords(check.mean) : "-"}`);
    out.push(`      kinds: ${kinds.join(", ")}`);
    out.push(`      ${row.presses} presses: ${gateWords(row.gates)}`);
    const openers = openerCounts(row.pressList);
    if (openers.size) out.push(`      combos a window or the queue held or dropped, by what opened the check's window: ${openerCountWords(openers)}`);
    const queue = queueWords(row.pressList, (op) => data.operators[op]?.name ?? op);
    if (queue) out.push(`      ${queue}`);
    const t = row.teammates;
    if (t.simulated.casts || t.logged.casts || hasSteps(row.forced)) out.push(`      own attacks while not controlled: ${t.simulated.casts} chain steps (${Math.round(t.simulated.damage)} damage) simulated against ${t.logged.casts} (${Math.round(t.logged.damage)}) logged${forcedWords(row.forced, true)}`);
    const bySkill = teammateSkillWords(sumTeammateSkills(one.map((r) => r.teammateSkills?.[row.operator])));
    if (bySkill) out.push(`      ${bySkill}`);
  }
  out.push(...unavailableLines(data, all, opts.operators ? { operators: opts.operators } : {}));
  return out;
}

/** Per skill, teammate counts summed over fights (UnaidedRun.teammateSkills of one operator; a fight without it adds nothing). */
export function sumTeammateSkills(xs: readonly (Readonly<Record<string, UnaidedTeammates>> | undefined)[]): Record<string, UnaidedTeammates> {
  const out: Record<string, UnaidedTeammates> = {};
  for (const x of xs) for (const [s, t] of Object.entries(x ?? {})) out[s] = sumTeammates([out[s] ?? { simulated: { casts: 0, damage: 0 }, logged: { casts: 0, damage: 0 } }, t]);
  return out;
}

/**
 * An operator's logged teammate casts by skill in words (UnaidedRun.teammateSkills): the `top` (3) by logged damage,
 * each with its casts and damage and the simulation's count of the same skill, `never as a teammate` where the
 * simulation cast it none (a skill the teammate model doesn't cast: an enhanced attack, a cast that takes control), such
 * a skill listed past the top too; empty where the log has none.
 */
export function teammateSkillWords(skills: Readonly<Record<string, UnaidedTeammates>> | undefined, top = 3): string {
  const logged = Object.entries(skills ?? {}).filter(([, t]) => t.logged.casts > 0).sort((a, b) => b[1].logged.damage - a[1].logged.damage || a[0].localeCompare(b[0]));
  if (!logged.length) return "";
  const shown = logged.filter(([, t], i) => i < top || !t.simulated.casts);
  const words = shown.map(([s, t]) => `${s.replace(/^chr_\d+_[a-z]+_/, "")} ×${t.logged.casts} (${Math.round(t.logged.damage)}; ${t.simulated.casts ? `simulated ×${t.simulated.casts}, ${Math.round(t.simulated.damage)}` : "never as a teammate"})`);
  const never = logged.filter(([, t]) => !t.simulated.casts).length;
  return `logged teammate casts by skill: ${words.join(", ")}${logged.length > shown.length ? `, ${logged.length - shown.length} more skill(s)` : ""}${never ? ` [${never} skill(s) the simulation never cast as a teammate]` : ""}`;
}

/** Teammate counts summed (UnaidedTeammates); `landed` where every one with a cast has it. */
function sumTeammates(ts: readonly UnaidedTeammates[]): UnaidedTeammates {
  const cast = ts.filter((t) => t.simulated.casts > 0);
  const landed = cast.length && cast.every((t) => t.simulated.landed !== undefined) ? { landed: cast.reduce((a, t) => a + (t.simulated.landed ?? 0), 0) } : {};
  return ts.reduce((a, t) => ({ simulated: { casts: a.simulated.casts + t.simulated.casts, ...landed, damage: a.simulated.damage + t.simulated.damage }, logged: { casts: a.logged.casts + t.logged.casts, damage: a.logged.damage + t.logged.damage } }), { simulated: { casts: 0, damage: 0 }, logged: { casts: 0, damage: 0 } });
}

/** A simulated side's steps that land nothing in words (` (n land no hit)`), empty where none or not kept. */
const hitlessWords = (s: UnaidedTeammates["simulated"]): string => (s.landed !== undefined && s.landed < s.casts ? ` (${s.casts - s.landed} land no hit)` : "");

/** Whether a teammate count has a step on either side. */
const hasSteps = (f: UnaidedTeammates | undefined): boolean => !!f && (f.simulated.casts > 0 || f.logged.casts > 0);

/**
 * The forced run's teammate count (UnaidedRun.forcedTeammates) after a teammate line, where there is one: `; forced run:
 * model n steps (d), log m (e)`, the summary's (`short` false) with what the run is and the errors.
 */
function forcedWords(f: UnaidedTeammates | undefined, short: boolean): string {
  if (!f) return "";
  const counts = `model ${f.simulated.casts} steps${hitlessWords(f.simulated)} (${Math.round(f.simulated.damage)} damage), log ${f.logged.casts} (${Math.round(f.logged.damage)})`;
  if (short) return `; forced run: ${counts}`;
  return `; forced run (the log's presses at their frames, the model's steps and the log's in the log's free stretches: teammatesteps.ts): ${counts}: ${pctWords(unaidedPct(f.simulated.landed ?? f.simulated.casts, f.logged.casts))} steps${hitlessWords(f.simulated) ? " with a hit" : ""}, ${pctWords(unaidedPct(f.simulated.damage, f.logged.damage))} damage`;
}

/**
 * The fights' unaided error under several hold choices side by side (`zmdlogs unaided --holds a,b,…`, round 67): the
 * fights' total (mean, mean |·|) and per operator the mean error of its damage per fight under each, then the change
 * from the first; the operators by the largest change first. Fights against one target only (as unaidedOperatorLines).
 */
export function unaidedHoldsLines(data: GameData, runs: ReadonlyMap<UnaidedHolds, readonly UnaidedRun[]>, opts: { readonly operators?: readonly string[] } = {}): string[] {
  const keys = [...runs.keys()];
  const first = keys[0];
  if (first === undefined) return [];
  const rows = new Map(keys.map((k) => [k, new Map(unaidedOperatorRows(runs.get(k) ?? []).map((r) => [r.operator, r]))]));
  const fights = (k: UnaidedHolds) => {
    const one = (runs.get(k) ?? []).filter((r) => !r.several);
    const errs = one.map((r) => unaidedPct(r.simulated.total, r.logged.total)).filter((e): e is number => e !== null);
    const held = one.reduce((a, r) => ({ pause: a.pause + (r.holds?.pause ?? 0), hidden: a.hidden + (r.holds?.hidden ?? 0), fights: a.fights + (r.holds?.hidden || r.holds?.pause ? 1 : 0) }), { pause: 0, hidden: 0, fights: 0 });
    return `  ${k.padEnd(8)} ${one.length} fights: total mean ${pctWords(errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length))}, mean |·| ${(errs.reduce((a, b) => a + Math.abs(b), 0) / Math.max(1, errs.length)).toFixed(1)}%; clocks held ${sec(held.pause)} s by pauses, ${sec(held.hidden)} s by hidden holds (${held.fights} fights)`;
  };
  const out = [`The unaided error by the clock holds applied (none; pauses: the log's whole-game pauses; hidden: those and the log check's hidden holds), fights against one target:`, ...keys.map(fights)];
  const ops = [...new Set(keys.flatMap((k) => [...(rows.get(k)?.keys() ?? [])]))].filter((op) => !opts.operators?.length || opts.operators.includes(op));
  const last = keys.at(-1) as UnaidedHolds;
  const change = (op: string) => (rows.get(last)?.get(op)?.mean ?? 0) - (rows.get(first)?.get(op)?.mean ?? 0);
  out.push(`Per operator (fights; its damage's mean error per fight under ${keys.join(" | ")}; the change ${first} → ${last}), the largest change first:`);
  for (const op of ops.sort((a, b) => Math.abs(change(b)) - Math.abs(change(a)) || a.localeCompare(b))) {
    const cells = keys.map((k) => {
      const r = rows.get(k)?.get(op);
      return r ? pctWords(r.mean).padStart(8) : "       -";
    });
    out.push(`  ${(data.operators[op]?.name ?? op).padEnd(16)} ${String(rows.get(first)?.get(op)?.fights ?? 0).padStart(3)}  ${cells.join(" ")}  ${change(op) >= 0 ? "+" : "−"}${Math.abs(change(op)).toFixed(1)} points`);
  }
  return out;
}

/**
 * A logged hit's two engine landings (unaidedHitRows; the round-65-unaided report point 4: lining the check's landing
 * and the simulation's up took three scratch scripts and an eye): the log check's (its replay's landing: frame, its
 * value as the check counts it, landingCheckValue) and the unaided run's nearest landing of the same operator, skill
 * and hit (its own value: expected crits), with what differs between the two: the zones and the modifiers (by kit
 * buff, else source, and zone) only one side has or has at another value.
 */
export interface UnaidedHitRow {
  /** The logged hit's index in LogFixture.hits, ms, operator, event and value (uncapped). */
  readonly i: number;
  readonly t: number;
  readonly operator: string;
  readonly event: string;
  readonly logged: number;
  /** The check's landing: frame and value; null with why there is none. */
  readonly check: { readonly frame: number; readonly value: number } | { readonly unknown: string };
  /** The unaided run's landing: frame and value; null where it has no landing of that skill and hit. */
  readonly unaided: { readonly frame: number; readonly value: number } | null;
  /** The zones whose value differs (check's, unaided's; null: absent on that side). */
  readonly zones: readonly { readonly zone: string; readonly check: number | null; readonly unaided: number | null }[];
  /** The modifiers (key: `owner:id` or source, and zone) whose values differ: each side's values (empty: none). */
  readonly modifiers: readonly { readonly key: string; readonly check: readonly number[]; readonly unaided: readonly number[] }[];
}

/** A modifier's key in UnaidedHitRow.modifiers: its kit buff (`owner:id`), else its source, and its zone. */
const modifierKey = (m: Pick<LandedHit["modifiers"][number], "kitBuff" | "source" | "zone">) => `${m.kitBuff ? `${m.kitBuff.owner}:${m.kitBuff.id}` : m.source}:${m.zone}`;

/** A number as the rows compare it (four significant digits). */
const four = (x: number) => Number(x.toPrecision(4));

/**
 * Per logged hit of a fight (`operators`, `from`/`to` in ms narrow them), the check's landing and the unaided run's
 * nearest landing of the same operator, skill and hit (by frame, from the check's landing, else the logged ms), and the
 * zones and modifiers only one side has (UnaidedHitRow). One replay and one unaided run.
 */
export function unaidedHitRows(data: GameData, short: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly operators?: readonly string[]; readonly from?: number; readonly to?: number; readonly topUp?: boolean; readonly holds?: UnaidedHolds } = {}): UnaidedHitRow[] {
  data = fixtureData(data, fx);
  const replay = logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const run = unaidedRun(data, short, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay, landings: true, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}) });
  const c = engineCheck(data, fx, replay.replay);
  const sims = new Map<string, LandedHit[]>();
  for (const l of run.landings ?? []) {
    const k = `${l.operator}|${l.skillId}|${l.hitId}`;
    sims.set(k, [...(sims.get(k) ?? []), l]);
  }
  const rows: UnaidedHitRow[] = [];
  fx.hits.forEach((hit, i) => {
    if (opts.operators?.length && !opts.operators.includes(hit.operator)) return;
    if (hit.t < (opts.from ?? -Infinity) || hit.t > (opts.to ?? Infinity)) return;
    const l = parseReactionEvent(hit.event) ? replay.replay.statusLanding(hit) : replay.replay.landing(hit);
    const at = "unknown" in l ? frameOf(hit.t) : l.frame;
    const near = "unknown" in l ? undefined : [...(sims.get(`${l.operator}|${l.skillId}|${l.hitId}`) ?? [])].sort((a, b) => Math.abs(a.frame - at) - Math.abs(b.frame - at))[0];
    const zones: { zone: string; check: number | null; unaided: number | null }[] = [];
    const modifiers: { key: string; check: number[]; unaided: number[] }[] = [];
    if (!("unknown" in l) && near) {
      const za: Readonly<Record<string, number>> = { ...l.zones };
      const zb: Readonly<Record<string, number>> = { ...near.zones };
      for (const z of [...new Set([...Object.keys(za), ...Object.keys(zb)])].sort()) {
        const [a, b] = [za[z], zb[z]];
        if ((a === undefined ? null : four(a)) !== (b === undefined ? null : four(b))) zones.push({ zone: z, check: a ?? null, unaided: b ?? null });
      }
      const byKey = (ms: readonly LandedHit["modifiers"][number][]) => {
        const m = new Map<string, number[]>();
        for (const x of ms) m.set(modifierKey(x), [...(m.get(modifierKey(x)) ?? []), x.value]);
        return m;
      };
      const [ma, mb] = [byKey(l.modifiers), byKey(near.modifiers)];
      for (const k of [...new Set([...ma.keys(), ...mb.keys()])].sort()) {
        const [a, b] = [(ma.get(k) ?? []).map(four).sort((x, y) => x - y), (mb.get(k) ?? []).map(four).sort((x, y) => x - y)];
        if (a.join("+") !== b.join("+")) modifiers.push({ key: k, check: a, unaided: b });
      }
    }
    rows.push({
      i,
      t: hit.t,
      operator: hit.operator,
      event: hit.event,
      logged: hit.uncapped ?? hit.value,
      check: "unknown" in l ? { unknown: l.unknown } : { frame: l.frame, value: landingCheckValue(c, l) },
      unaided: near ? { frame: near.frame, value: landedTotal([near]) } : null,
      zones,
      modifiers,
    });
  });
  return rows;
}

/**
 * unaidedHitRows as lines (`zmdlogs unaided <fixture> --hits`): per hit both landings (s, value) and what differs, the
 * check's side first; then per modifier key how many hits only the check has it at (the simulation lacks it: a team
 * buff or status the unaided run doesn't make), only the unaided run has it at, or both at other values, most first.
 */
export function unaidedHitLines(data: GameData, rows: readonly UnaidedHitRow[]): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const n = (x: number) => String(four(x));
  const out = [
    `${rows.length} logged hit(s): each with the log check's landing (s, its value as the check counts it) and the unaided run's nearest landing of the same skill and hit (s, its own value: expected crits; the error against the check's), then the zones and the modifiers (kit buff or source : zone) whose values differ, check vs unaided ("none": that side lacks it)`,
  ];
  const tally = new Map<string, { onlyCheck: number; onlyUnaided: number; both: number }>();
  let missing = 0;
  for (const r of rows) {
    const check = "unknown" in r.check ? `check: none (${r.check.unknown})` : `check ${sec(r.check.frame)} s ${Math.round(r.check.value)}`;
    const err = !("unknown" in r.check) && r.unaided ? ` (${pctWords(unaidedPct(r.unaided.value, r.check.value))})` : "";
    const sim = r.unaided ? `unaided ${sec(r.unaided.frame)} s ${Math.round(r.unaided.value)}${err}` : "unaided: no landing of that skill and hit";
    if (!r.unaided) missing++;
    const diffs = [...r.zones.map((z) => `${z.zone} ${z.check === null ? "none" : n(z.check)} vs ${z.unaided === null ? "none" : n(z.unaided)}`), ...r.modifiers.map((m) => `${m.key} ${m.check.join("+") || "none"} vs ${m.unaided.join("+") || "none"}`)];
    out.push(`  ${(r.t / 1000).toFixed(2).padStart(7)}  ${name(r.operator)}  ${r.event}  logged ${Math.round(r.logged)}  ${check}  ${sim}${diffs.length ? `  | ${diffs.join("; ")}` : ""}`);
    for (const m of r.modifiers) {
      const t = tally.get(m.key) ?? { onlyCheck: 0, onlyUnaided: 0, both: 0 };
      if (!m.unaided.length) t.onlyCheck++;
      else if (!m.check.length) t.onlyUnaided++;
      else t.both++;
      tally.set(m.key, t);
    }
  }
  out.push(`Modifiers by the hits where they differ (only the check's landing has it / only the unaided run's / both, at other values)${missing ? `; ${missing} hit(s) without an unaided landing of their skill and hit` : ""}:`);
  const ranked = [...tally].sort((a, b) => b[1].onlyCheck + b[1].onlyUnaided + b[1].both - (a[1].onlyCheck + a[1].onlyUnaided + a[1].both) || a[0].localeCompare(b[0]));
  for (const [k, t] of ranked) out.push(`  ${k}: ${t.onlyCheck} / ${t.onlyUnaided} / ${t.both}`);
  if (!ranked.length) out.push("  none");
  return out;
}
