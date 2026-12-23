// The engine's own open readings: rules the engine applies to every kit that an in-game test or the logs decided
// only in part, registered like the kits' assumptions (OperatorKit.assumptions) so they switch the same way:
// TimelineOptions.assume (`--assume <id>=<reading>` in rules, gear, diagnose, `zmdlogs check`, scripts/measure.ts),
// each reading's code next to the rule's. The default is the reading the engine stands by; switching one is an
// experiment, not an edit (the round-3 friction reports: boss freezes, the teammates' pause and freeze rules were
// decided one way with no switch back).
//
// Two lists, one registry (ENGINE_ASSUMPTIONS): the simulation's readings here (read by the timeline), and the
// readings only the log check's replay and totals read (packages/logs) in replay-assumptions.ts, outside timeline/,
// so a lead adding a log rule's reading touches no timing file (round 19, the Camille report point 2). Each entry
// keeps its question and one sentence per reading; the evidence (measures, logs, dates) is in
// docs/design/assumptions.md, which `efsim assumptions` prints beside them and the game-data cache doesn't key on
// (backlog after round 18, point 2: a reading's prose changed in the source rebuilt the cache in every checkout).
//
// Every reader takes the run's readings: the timeline through engineReading (its scenario's options), any other code
// through readingOf (the readings it was given); tests/assumption-readers.test.ts traces the reads and fails one that
// took a default the run set (round 19: holds.ts tickBounds took break-hold's default under a measure's variant).
// Each entry's ID must be unique across the engine's and the kits' assumptions (tests/engine-assumptions.test.ts checks it).
// A reading's sentence here is at most 320 characters, and its evidence in docs/design/assumptions.md is one item per
// reading (`- \`<reading>\`: …`, continuation lines indented two spaces; never two readings in one item): both held by
// tests/engine-assumptions.test.ts, the form at the top of that doc (round 23, the combo-hold report point 4).

import { EngineError } from "./errors.ts";
import type { KitAssumption } from "./model.ts";
import { REPLAY_ASSUMPTIONS } from "./replay-assumptions.ts";
import type { TimelineScenario } from "./timeline/state.ts";
import { framesOf } from "./units.ts";

/**
 * An engine reading: like a kit's (id, the in-game test that decides it, question, default, readings), with no
 * operator; a simulation reading the log check must follow too names the check's readers (round 33, the round-35-order
 * report point 1: combustion-snapshot's `last-tick` ran ten days in the engine while the check read a Combustion tick's
 * buffs from its application).
 */
export type EngineAssumption = KitAssumption & {
  /**
   * The log check's functions (packages/logs) that read this simulation reading, as `<file> <top-level function>`
   * (logcheck.ts tickSnapshotSource): each must read it (readingOf), and every check-side read of it must be listed
   * (tests/assumption-readers.test.ts, from packages/cli/src/readingsites.ts); `efsim assumptions --readers` prints
   * every reader. A new simulation reading asks whether the check reads the same fact from the listing: if so, that
   * reader reads the reading and is named here.
   */
  readonly checkReaders?: readonly string[];
  /**
   * A reading only a simulation reads: the log check (its placement, replay, holds, check and totals) never does, so a
   * change of its default moves no log (combo-queue: the replay places a logged press where the log has it). Held by
   * tests/assumption-readers.test.ts, which traces a log's whole check and fails on a read of one (round 56, the
   * round-55-combo-order report point 2: the replay read combo-queue through timing.ts earliestStart → windowsAhead
   * while the docs said it never did, found only by an identity run). Exclusive with checkReaders.
   */
  readonly simulationOnly?: true;
  /**
   * A timer reading's free values: beside its named readings, any `<number><unit>` from min to max (`5.2s`), so a grid
   * over its value runs with `--assume` / `--variant teammate-pause=5.2s` and no registry edit (round 68, the
   * round-67-teammates report point 1: a fit's 91 variants were uncommitted registry patches). Checked by isReading;
   * the reader takes the number with readingFrames on the reading engineReading / readingOf gave it.
   */
  readonly numeric?: NumericReadings;
};

/** An engine assumption's free values (EngineAssumption.numeric). */
export interface NumericReadings {
  /** The value's suffix: `s` seconds, `f` frames. */
  readonly unit: "s" | "f";
  /** The range, in the unit, both ends included. */
  readonly min: number;
  readonly max: number;
  /** What a value means, one sentence (`efsim assumptions` prints it beside the named readings). */
  readonly what: string;
}

const NUMBER = /^(\d+(?:\.\d+)?)(s|f)$/;

/** A reading's number in its assumption's unit (`5.2s` → 5.2), when the assumption takes free values and the reading has its form; the range not checked. */
export function numericValue(a: Pick<EngineAssumption, "numeric">, reading: string): number | undefined {
  const m = a.numeric ? NUMBER.exec(reading) : null;
  return m && m[2] === a.numeric?.unit ? Number(m[1]) : undefined;
}

/** Whether `reading` is one of an assumption's readings: a named one, or a free value inside its numeric range. */
export function isReading(a: KitAssumption & Pick<EngineAssumption, "numeric">, reading: string): boolean {
  if (reading in a.readings) return true;
  const n = numericValue(a, reading);
  return n !== undefined && a.numeric !== undefined && n >= a.numeric.min && n <= a.numeric.max;
}

/** An assumption's readings in words, for an error: its names, and its free range where it has one ("6s, 6.5s, 3.5s, or any 0s–12s"). */
export function readingsText(a: KitAssumption & Pick<EngineAssumption, "numeric">): string {
  const n = a.numeric;
  return `${Object.keys(a.readings).join(", ")}${n ? `, or any ${n.min}${n.unit}–${n.max}${n.unit}` : ""}`;
}

/**
 * Why `id=reading` is no reading of the assumptions `known` lists (allAssumptions: the kits' and the engine's), or
 * null: an id none has (the ids listed), or a reading outside its names and its free range (readingsText). The one
 * check every reader of `--assume` / `--variant` makes, each with its own prefix (timeline/context.ts checkReadings,
 * packages/cli assume.ts parseAssume, scripts/measure.ts readingsProblem, scripts/measure-worker.ts; round 70, the
 * round-68-engine report point 2: five copies, and a numeric reading reached only some of them).
 */
export function readingProblem(known: readonly (KitAssumption & Pick<EngineAssumption, "numeric">)[], id: string, reading: string): string | null {
  const a = known.find((x) => x.id === id);
  if (!a) return `no kit or engine rule has an assumption ${id} (${known.map((x) => x.id).join(", ") || "none"})`;
  return isReading(a, reading) ? null : `assumption ${id} has no reading ${reading} (${readingsText(a)})`;
}

/**
 * The frames a reading of engine assumption `id` stands for, when the assumption takes free values (numeric) and the
 * reading has its form, a named one too (`6s` → 180); else undefined. The reader passes the reading the run gave it
 * (engineReading / readingOf), so the read stays traced.
 */
export function readingFrames(id: string, reading: string): number | undefined {
  const a = BY_ID.get(id);
  if (!a) throw new EngineError(`no engine assumption ${id}`);
  const n = numericValue(a, reading);
  if (n === undefined) return undefined;
  return a.numeric?.unit === "s" ? framesOf(n) : Math.round(n);
}

/** Readings of open assumptions by id (TimelineOptions.assume; an id absent: its default). */
export type Readings = Readonly<Record<string, string>>;

/** The default reading of engine assumption break-hold (a constant, so a measure can set it: measure --variant <file>:BREAK_HOLD_READING=…). */
const BREAK_HOLD_READING = "14f";

/** The simulation's readings: read by the timeline (timeline/*.ts through engineReading). */
export const SIMULATION_ASSUMPTIONS: readonly EngineAssumption[] = [
  {
    id: "control-immunity",
    test: "104",
    question: "Which enemies ignore a freezing control status's freeze (Si's Immobilization, Tangtang's OLDEN STARE)?",
    default: "listed",
    readings: {
      listed: "the enemies packages/data/src/enemyFacts.ts lists from the logs; every other enemy freezes, bosses too (the owner, test 104, 2026-11-16)",
      bosses: "every Boss (rank 2) is immune, every other enemy freezes (the engine until 2026-11-16)",
      none: "every enemy freezes",
      all: "no enemy freezes: only the freezing operator's own debuffs are held",
    },
  },
  {
    id: "buff-in-stop",
    test: "18",
    question: "Is a buff created while a time stop or slow-down runs held by the rest of it, as the buffs already running are (timeline/clock.ts heldFromNow, actions.ts addBuff)?",
    default: "held",
    readings: {
      held: "held: its timer starts when the world's clock runs again",
      ultimates: "held by the rest of a running ultimate's time stop, not by a combo's slow-down",
      runs: "runs: its timer starts at once; only a stop that begins later holds it (the engine until 2026-11-18)",
    },
  },
  {
    id: "own-slowdown",
    question: "Does a skill's global slow-down (a combo's TimeDilationAction, its caster exempt) hold the buffs on its caster, as it holds the world's (timeline/clock.ts slowDown, heldFromNow; an ultimate's time stop holds every buff)?",
    default: "created",
    readings: {
      created: "a buff its caster creates for herself (target self) inside it isn't held by its rest (buff-in-stop): Rossi's combo crit buff from her combo's frame 0; her own buffs already running are held by it as by any slow-down",
      holds: "it holds every buff, its caster's own too, a self buff created inside it by its rest: buffs are on the world's clock (the engine until 2026-12-01)",
      spares: "it doesn't hold its caster's own buffs (target self) at all, those already running included; team buffs stay on the world's clock",
    },
  },
  {
    id: "status-in-stop",
    test: "18",
    question: "Is an enemy status (Corrosion, Electrification, Combustion, Solidification) applied while a time stop or slow-down runs held by the rest of it, as a buff created then is (buff-in-stop; timeline/clock.ts holdNewStatuses)?",
    default: "held",
    readings: {
      held: "held: its timer and ramp start when the world's clock runs again, as buff-in-stop's `held` for buffs; of two stops that overlap, both hold a status's ramp as they hold its end (round 101)",
      runs: "runs: its timer and ramp start at once; only a stop that begins later holds it (the engine until 2026-11-23)",
    },
  },
  {
    id: "combo-reset",
    question: "Does a global dilation back to scale 1 (TimeDilationAction, curve RESETto1: Arcane's combo at its frame 9) end the running slow-downs of its priority, its own and a teammate's combo slow-down (timeline/clock.ts cutAtResets, resetSlowdowns)?",
    default: "reaches",
    readings: {
      reaches: "it ends them, and one of its priority that starts before it (a teammate's combo pressed inside her first 9 frames) ends there too, not holding her, as the log tools' stop lists cut it",
      resets: "it ends the slow-downs running when the resetting cast starts",
      none: "it does nothing: every slow-down runs its length, the lowest scale counting where they overlap (the engine until 2026-11-23)",
    },
  },
  {
    id: "combo-overlap",
    question: "Does a teammate's combo slow-down hold an operator whose own combo's slow-down is running as it starts (two combos pressed together: timeline/clock.ts slowDown)?",
    default: "own",
    readings: {
      own: "no: she runs on her own clock through it, its whole length (the log's cast events put the first combo's start where its landing does unheld: 2026-11-28, 130 pairs; the log tools' placement already reads it so)",
      "own-stop": "not while her own slow-down runs; its frames after hers ends hold her, as an ultimate's stop spares its own caster only while it runs",
      lowest: "yes, as any operator: the lowest scale of the slow-downs holding her counts (the engine until 2026-11-28)",
    },
  },
  {
    id: "freeze-ramp",
    test: "104",
    question: "Does a freeze (a control status that stops the enemy's clock: Si's Immobilization, Tangtang's stare) hold the enemy's Arts reaction statuses (Corrosion's ramp and end, Combustion's ticks and end, Electrification, Solidification), as it holds the operators' debuffs on it (timeline/actions.ts runTriggers)?",
    default: "statuses",
    readings: {
      statuses: "none of them is held, ramp, ticks or end",
      runs: "Corrosion's ramp runs on through it, its end and the other statuses held",
      held: "held with the enemy's clock (the engine until 2026-11-23)",
    },
  },
  {
    id: "combustion-snapshot",
    checkReaders: ["logcheck.ts tickSnapshotSource"],
    question: "When does a Combustion take the attacker side its ticks deal with (DamageAction takeAtkSnapshot: ATK, DMG bonus, Amp; status.ts ActiveStatus.snapshot)?",
    default: "last-tick",
    readings: {
      "last-tick": "at its application, then again at each tick for the next one",
      application: "at its application only (retaken after the triggers on its own reaction: c7790d76a4f0), the engine until 2026-11-23",
    },
  },
  {
    id: "tick-snapshot",
    question: "When does a kit's ticking hit with an ATK snapshot (KitHit.atkSnapshot: DamageAction takeAtkSnapshot, Rossi's bleed) take its owner's ATK: at its buff's application only, or again at each tick for the next one, as a Combustion does (combustion-snapshot `last-tick`)?",
    default: "last-tick",
    readings: {
      application: "at the ticking buff's application only (timeline/actions.ts addBuff; the engine until round 35)",
      "last-tick": "at its application, then again at each tick for the next one (timeline/advance.ts, the buffTick step)",
    },
  },
  {
    id: "combustion-snapshot-zones",
    checkReaders: ["enginecheck.ts readingBasis", "logcheck.ts checkLog"],
    question: "What of its applier's side does a Combustion's tick keep from its snapshot (combustion-snapshot), and what does it read at the tick: is its DamageAction takeAtkSnapshot ATK only, as a kit tick's (KitHit.atkSnapshot, effects.ts ATK_SNAPSHOT_ZONES)?",
    default: "atk",
    readings: {
      attacker: "the whole attacker side from the snapshot: ATK, DMG bonus, Amp, crit, Arts Intensity (effects.ts SNAPSHOT_ZONES; the engine until round 35)",
      atk: "ATK only (and the attributes behind it) from the snapshot; DMG bonus, Amp, crit and Arts Intensity at the tick",
    },
  },
  {
    id: "battle-sub-skills",
    test: "29",
    question: "Does a battle-type sub-skill's cast (SkillData normalSkillSubType 1: Si's Initial and Final Stroke, Liino's End Stance, Camille's, Mi Fu's and Purrchena's follow-ups) count as a battle-skill cast for triggers that listen by skill type (CheckSkillType [2]: Type 50 Yinglung's Edge, talents on a battle-skill cast)?",
    default: "count",
    readings: {
      count: "it counts: the data's skill type is battle (the engine until 2026-11-18)",
      "main-only": "only the battle skill itself counts (normalSkillSubTypeFilter 0 read as the main skill only)",
    },
  },
  {
    id: "enemy-attacks",
    question:
      "Does a simulation's enemy attack and charge as the logs show it (EnemyActionSpec `typical`: its SkillData skills' hits on the logs' rhythm, timeline/enemyattacks.ts; what an attack or charge sets off: Ember's, Purrchena's and Catcher's combos, the shields' bashes and blocks), or not at all (round 82, the owner: \"add enemy attacks so those combos light\")?",
    default: "typical",
    simulationOnly: true,
    readings: {
      typical: "the enemy's typical attacks and charges where the scenario asks for them (planning/policy.ts withEnemyAttacks: every rules run), drawn per seed",
      none: "no typical attack or charge (the engine until round 81): only the scenario's own enemy actions",
    },
  },
  {
    id: "teammate-pause",
    test: "101",
    question: "How long does a teammate (an operator not controlled) pause after a full basic-attack chain (timeline/teammates.ts)?",
    default: "6s",
    simulationOnly: true,
    numeric: { unit: "s", min: 0, max: 12, what: "that pause, in seconds" },
    readings: {
      "6s": "6 s: with teammate-start `reach`, the logs' count of teammate steps in their free time (round 67, scripts/probes/teammates/teammate-steps.ts)",
      "6.5s": "6.5 s: the share of free time the logs show teammates attacking (test 101, 2026-11-16)",
      "3.5s": "3.5 s: the median of the logs' gaps over 1.5 s alone (the calibration of 2026-10-28)",
    },
  },
  {
    id: "teammate-start",
    test: "101",
    question: "How long after a teammate becomes free (the fight's start, a swap away, its own action over) does it start its basic-attack chain (timeline/teammates.ts)?",
    default: "reach",
    simulationOnly: true,
    numeric: { unit: "s", min: 0, max: 10, what: "that delay in seconds for every class and at the fight's start, as `3.5s`" },
    readings: {
      reach: "by its reach class: a melee teammate 3.5 s, a ranged or far one 2 s, 4 s more at the fight's start; an attack due while the enemy is away waits for its return (round 67: the logs' steps per class in their free time)",
      "3.5s": "3.5 s for every class and at the fight's start (round 67: the total count of steps with the 6 s pause, before the opening and the classes were apart)",
      "at-once": "at once: its chain's first step on the frame it becomes free (the engine until round 67)",
    },
  },
  {
    id: "stagger-recovery",
    test: "110",
    question: "How long does a Stagger last past the enemy's PoiseRecTime (attribute 21 × 31) and the time stops in it (timeline/resources.ts staggerFrames)?",
    default: "2s",
    readings: {
      none: "no longer: PoiseRecTime on the enemy's clock (the data)",
      "2s": "2 s more on the enemy's clock, a recovery the data doesn't give (the logs' median past PoiseRecTime and the stops, 2026-11-18)",
    },
  },
  {
    id: "sp-regen",
    test: "102",
    question: "How does team SP regenerate around a spend (the native settings' atbRecoverInterval 0.5 s; 666bj's test: SP rises again 0.5 s after a battle skill; timeline/resources.ts spAt)?",
    default: "pause",
    readings: {
      ticks: "4 SP every 0.5 s (the interval as the regeneration's tick), its timer starting over at each spend: the first 4 SP come 0.5 s after it, so a spend costs no regeneration",
      pause: "continuously at 8 SP a second, paused for 0.5 s after each spend (the interval as a pause: 4 SP lost per spend; the engine since 2026-11-12)",
    },
  },
  {
    id: "sp-start",
    test: "102",
    question: "How much team SP does a fight start with (timeline/drivers.ts initialState)?",
    default: "200",
    readings: {
      "200": "200 of 300 (the native settings, as Endaxis's notes read them)",
      full: "300: full (no ordinary start: in-game test 113, 2026-11-28, 2 segments; a special battle's own start is the stage's)",
    },
  },
  {
    id: "break-hold",
    question: "How long does a Stagger break hold every clock (timeline/clock.ts breakHold)?",
    default: BREAK_HOLD_READING,
    readings: {
      none: "no hold at a break (the engine until 2026-11-27)",
      "12f": "12 frames (0.4 s) at scale 0, every clock",
      "14f": "14 frames (0.47 s) at scale 0, every clock (2026-11-27)",
      "16f": "16 frames (0.53 s), as 12f: the logs' median",
      "18f": "18 frames (0.6 s), as 12f; measured as 16f, hold-outs mismatch 5.4 → 5.6%",
      "16f-all": "16 frames, inside an ultimate's time stop too (measured: development plain 82.8%, otherwise as 16f)",
    },
  },
  {
    id: "break-hold-combo",
    checkReaders: ["holds.ts breakStops"],
    question: "How does a Stagger break's hold combine with a combo's slow-down running at the break (timeline/clock.ts breakHold)?",
    default: "added",
    readings: {
      lowest: "as any two slow-downs: the lowest scale counts where they overlap, so inside a combo's plateau (0.01) the hold adds almost nothing for the operators the combo holds (2026-11-27)",
      added: "on top: every clock is held the hold's frames whatever runs, and the running slow-downs resume after it (their rest that many frames later)",
      none: "no hold at a break inside another slow-down than an ultimate's stop (a combo's slow-down or another break's hold)",
    },
  },
  {
    id: "combo-window-cooldown",
    test: "60",
    question: "Does a combo trigger that comes while every combo its window is for is on cooldown open the window (timeline/actions.ts openCombo): not at all, from the trigger, or from the cooldown's end?",
    default: "shut",
    readings: {
      shut: "not at all: the combo stays dark until a new trigger after the cooldown (the logs, round 94)",
      trigger: "the window opens at the trigger, its usual length from there; the press waits for the cooldown (the default from round 47 to 96)",
      ready: "the trigger is kept and the window opens when the cooldown ends, its usual length from there",
    },
  },
  {
    id: "combo-window-press",
    question: "Does a combo's press use up its window (timeline/casting.ts: the window that let it start), or does the window run on, so the combo can be pressed again from it once its cooldown ends (a cooldown shorter than the window: Tower 25's combo rate, Arclight's 3 s; a cooldown reset: Si's ultimate, Wulfgard's P5)?",
    default: "kept",
    readings: {
      used: "the press uses it up: the next press needs a new trigger (the engine from batch 3 to round 49)",
      kept: "the window runs its 6 s (or its buff) on through the press, its count used (1) and replaced by the next event: a press after the cooldown within it needs no new trigger (round 49: 6271's Kay, 8056's and a7a7's Wulfgard across a cooldown reset)",
    },
  },
  {
    id: "combo-window-ultimate",
    test: "140",
    question: "Does an operator's combo window run on while her own ultimate holds her cantCastSkill channel (her combo icon greyed out: the owner, 2026-12-19, of Rossi), or is its timer paused there (timeline/casting.ts ultimateChannelHold)?",
    default: "runs",
    readings: {
      runs: "it runs on the world's clock, held only by the stops (her own time stop among them): a window with less than the rest of the channel left goes out under the greyed icon (the engine until round 71)",
      held: "its timer is paused for the channel (the world frames it would run there, her own time stop's frames left out): a window lit at the press, or opened during the channel, has the same time left when the channel ends",
    },
  },
  {
    id: "combo-queue",
    test: "126",
    simulationOnly: true,
    question: "Do the open combo windows of different operators fire in the order their icons became available, through the one shared combo key (timing.ts windowsAhead), or may a rotation press any open combo?",
    default: "queue",
    readings: {
      free: "any open combo, in any order (the engine until round 54)",
      queue: "oldest first: a press fires the earliest-available icon (its window's latest opening or refresh, or its combo's cooldown's end if later), a later combo waiting until those ahead are pressed or run out; a tie by the scenario's comboPriority, else team order (in-game test 126, the owner 2026-12-06)",
      stack: "newest first: a press fires the latest-available icon (as `queue` reads availability), so an older combo waits until the newer windows are pressed or run out (the development logs' press order, round 51)",
    },
  },
  {
    id: "combo-window-count",
    test: "10",
    question: "When several events open (or refresh) a combo window, which count does the combo read (ValueExpr eventCount; Si's final hit: the infliction stacks consumed): the highest or the latest (timeline/actions.ts openCombo)?",
    default: "highest",
    readings: {
      highest: "the highest count of the events that opened it (Si's description: \"highest stacks\")",
      latest: "the latest event's count",
    },
  },
  {
    id: "combo-curve",
    checkReaders: ["logcheck.ts logBuffReplay"],
    question: "What is the ComboSkill time-dilation curve every combo's global slow-down follows (TimeDilationAction useCurveKey ComboSkill: an asset the game data names but doesn't hold)?",
    default: "guess",
    readings: {
      guess: "0.01 for 40% of its duration, then a linear ramp to 1 at 93% (since batch 1; the logs' Corrosion ramps, buff ends and landings fit it)",
      flat: "0.01 for its whole duration (measured 2026-11-26 as a patch, docs/tried/2026-11-26-combo-curve-flat.diff: verified plain 78.0 → 73.0%, development 69.0 → 68.0%, hold-out 79.0 → 76.7%; 2026-11-28 code: verified 78.5 → 73.5%, development 84.2 → 82.9%, hold-out 82.5 → 80.0%)",
      middle: "0.01 to 70% of its duration, then a linear ramp to 1 (the same diff: verified 75.6%, development 68.6%, hold-out 77.8%; 2026-11-28 code: verified 78.5 → 76.1%, development 84.2 → 83.5%, hold-out 82.5 → 81.5%)",
    },
  },
  {
    id: "combo-operator-hold",
    question: "Does a combo's slow-down hold the operators (their casts' hits on the way, delayed actions, the Arts Bursts on their clocks) longer than its scales say, while the world's clock (buffs, the enemy's statuses) follows them?",
    default: "none",
    readings: {
      none: "as its scales say (the engine until 2026-11-26)",
      "3f": "3 frames more on every operator it holds at all",
      "4f": "4 frames more (verified 77.1%, development 69.0%, hold-out 80.5%, earlier 66.4%: 9a80 +4, 9c0b +3 and c6d8 +13 plain against 4bfc −92 and 3aa6 −33; 2026-11-28 code: verified 78.5 → 77.6%, earlier pending 84.6 → 83.4%, 4bfc −97, 3aa6 −40)",
      "6f": "6 frames more (verified 76.4%, development 68.9%, hold-out 80.4%, earlier 66.3%)",
      "4f-episode": "4 frames more once per episode, only at a slow-down that starts while none runs, so combos pressed together hold as one (2026-11-28: earlier pending 84.6 → 83.9%, the other rows unchanged)",
      "5f-episode": "the same, 5 frames (earlier pending 83.4%)",
      "6f-episode": "the same, 6 frames (earlier pending 83.4%)",
      "plateau-0.6": "the operators held by their own curve, 0.01 to 60% of the combo's slow-down, then a linear ramp to 1 at 93%",
      "plateau-0.7": "the same to 70% (about 4 frames more on a 24-frame combo)",
      "plateau-0.5": "the same to 50% (about 1.2 frames more on a 24-frame combo)",
      flat: "the operators held at 0.01 for the whole combo slow-down (the world's curve unchanged)",
    },
    checkReaders: ["logcasts.ts placeWith"],
  },
  {
    id: "trigger-cooldowns",
    question: "Which clock does a kit trigger's cooldown run on: the world's, held by time stops, slow-downs and the replay's placed hidden holds as buffs are, or raw time as a skill's cooldown (timeline/clock.ts shiftTriggerCooldowns)?",
    default: "kit",
    readings: {
      kit: "each trigger's own clock (KitTrigger.cooldownClock; 2026-11-24)",
      raw: "raw time for every trigger, as skill cooldowns (the engine until 2026-11-24)",
      world: "the world's clock for every trigger",
    },
  },
  {
    id: "burst-stops",
    question: "Which time stops and slow-downs hold an Arts Burst's delay (the 1 s after its infliction: timeline/clock.ts operatorClockDue, slowDown)?",
    default: "all",
    readings: {
      others: "every one but its own operator's, as her clock",
      all: "every one, her own ultimate's stop too",
      ultimates: "the ultimates' time stops only, her own too",

    },
  },
  {
    id: "window-reaction",
    question: "Which element does an `element: \"window\"` application (Arcane's WILL combo touch, in-game test 33) take when the event that opened the window was an Arts reaction: the infliction the reaction consumed, or the element it applied?",
    default: "press",
    readings: {
      consumed: "the consumed infliction (round 6, 2026-11-12; round 5 ruled the applied element out on b74c, a multi-target log: Nature onto Cryst, then a Cryst burst)",
      applied: "the reaction's own element (2026-11-25)",
      press: "what opened or refreshed the window last before her press, a reaction's own element, but one within 10 frames of the press the infliction it consumed (casting.ts SAME_INSTANT_FRAMES; the default from round 38); events after the press don't count where a window opened (round 31)",
    },
  },
  {
    id: "finisher-stagger",
    question: "Does a finisher's hit that lands after the Stagger's end still deal with the Stagger's parts (its multiplier, DamageToBrokenUnitIncrease and the modifiers of Staggered enemies; timeline/landing.ts), as the Stagger a finisher needs to be cast?",
    default: "cast",
    readings: {
      cast: "every finisher hit deals as on a Staggered enemy",
      hit: "each hit as the enemy is at its landing (the engine until 2026-11-24)",
    },
  },
  {
    id: "finisher-ultimate",
    question: "Does a finisher's disable-cast buff (buff_common_power_attack_disable_cast_skill, the finisher's frames 0 to its last hit or past it) hold the operator's ultimate, as it holds her battle skill and combo (timeline/timing.ts afterCantCast)?",
    default: "cuts",
    readings: {
      cuts: "it doesn't: an ultimate pressed inside it starts at once and cuts the finisher, whose hits still to come never land",
      held: "it holds every cast, the ultimate too (the engine until 2026-11-23)",
    },
  },
  {
    id: "status-hit-order",
    question: "Do a Lift's, Knockdown's or Crush's own damage and the triggers it sets off (a crit's layers, the physical status's listeners) come before the damage of the hit that applied it (timeline/landing.ts landHit), as the data's AirborneAction / CrushAction come before the skill's DamageAction?",
    default: "first",
    readings: {
      first: "first: the status's damage and every trigger on it, then the applying hit's damage, which sees what they gave",
      after: "after the applying hit's damage, with its other events (the engine until 2026-11-28)",
    },
  },
  {
    id: "stagger-freeze",
    test: "110",
    question: "Does a freezing control status (Si's Immobilization, Tangtang's OLDEN STARE, Rossi's ultimate) hold a running Stagger's end (timeline/actions.ts runTriggers)?",
    default: "held",
    readings: {
      held: "held: the Stagger runs on the enemy's clock, which the freeze stops",
      runs: "runs on: the freeze holds the enemy's other timers, not its Stagger",
    },
  },
  {
    id: "follower-reach",
    question: "How often does a projectile an operator launches off the field, aimed by no press of hers (KitHit.followsControlled: Liino's song beats and finale), reach the enemy, as she follows the controlled operator (timeline/reach.ts)? TimelineOptions.reachShare, when set, takes the place of any reading.",
    default: "logged",
    readings: {
      logged: "the kit's share from the logs for the reach class of the operator controlled at the landing (Liino's beats: 0.84 behind a ranged one, 0.51 behind a far one, Typhoeus; no log behind a melee one, taken as close play's): a typical play",
      close: "the kit's close-play share, the best logs' (Liino's beats 0.91): the player keeps the controlled operator, and so her, near the enemy",
      full: "every one lands (the engine until 2026-11-28)",
    },
  },
];

/** Every engine assumption: the simulation's, then the log replay's (replay-assumptions.ts). */
export const ENGINE_ASSUMPTIONS: readonly EngineAssumption[] = [...SIMULATION_ASSUMPTIONS, ...REPLAY_ASSUMPTIONS];

const BY_ID = new Map(ENGINE_ASSUMPTIONS.map((a) => [a.id, a]));

/**
 * The registry's entry of engine assumption `id` (its question, readings, default, checkReaders), or undefined: its
 * metadata only, for a tool that lists readings (round 34, round 33's own report point 1: `efsim assumptions
 * --readers` spelled a Map past tests/assumption-readers.test.ts). Never a run's reading: that is readingOf /
 * engineReading, with the run's `assume`.
 */
export function engineAssumption(id: string): EngineAssumption | undefined {
  return BY_ID.get(id);
}

/** A read of an assumption (traceReadings): its id, the reading, and whether the run's readings gave it (false: the default). */
export interface ReadingRead {
  readonly id: string;
  readonly reading: string;
  readonly given: boolean;
}

let tracer: ((read: ReadingRead) => void) | undefined;

/**
 * Runs `run` with every assumption read (readingOf, engineReading) reported to `onRead`: a test's handle on which
 * readers took the run's readings (tests/assumption-readers.test.ts). Nests: the outer tracer is back afterwards.
 */
export function traceReadings<T>(onRead: (read: ReadingRead) => void, run: () => T): T {
  const outer = tracer;
  tracer = onRead;
  try {
    return run();
  } finally {
    tracer = outer;
  }
}

/**
 * The reading of assumption `id` under `assume`, else its default: an engine assumption's, or, with `known`, one of
 * those (a kit's: kitAssumptions). Every reader outside the timeline calls this with the readings its run was given,
 * never a default of its own; an unknown id is an error.
 */
export function readingOf(assume: Readings | undefined, id: string, known?: readonly KitAssumption[]): string {
  const a = known ? known.find((x) => x.id === id) : BY_ID.get(id);
  if (!a) throw new EngineError(`no ${known ? "" : "engine "}assumption ${id}`);
  const given = assume?.[id];
  tracer?.({ id, reading: given ?? a.default, given: given !== undefined });
  return given ?? a.default;
}

/**
 * A run's reading of engine assumption `id` in a sentence, for a text a result carries (rules.ts timelineAssumptions):
 * "<what>: <the registry's words for the reading> (engine assumption <id>, <reading>)." It decides nothing, so it is no
 * read of the run's (not reported to traceReadings). A free value without words of its own is given as it is.
 */
export function readingText(id: string, assume: Readings | undefined, what: string): string {
  const a = BY_ID.get(id);
  if (!a) throw new EngineError(`no engine assumption ${id}`);
  const reading = assume?.[id] ?? a.default;
  return `${what}: ${a.readings[reading] ?? reading} (engine assumption ${id}, ${reading}).`;
}

/** The reading of an engine assumption a scenario runs under: its options' `assume`, else the default. */
export function engineReading(scenario: Pick<TimelineScenario, "options">, id: string): string {
  return readingOf(scenario.options.assume, id);
}
