// The timeline's data: the scenario it runs, its context (the build stage) and its state, all plain data.

import type { Element, SkillType } from "../attributes.ts";
import type { Build } from "../build.ts";
import type { CritMode, DamageOptions, DamageTarget, HitDamage, TargetSituation } from "../damage.ts";
import type { Modifier } from "../effects.ts";
import type { EnemyData, EventSource, GameData, KitHit, KitSkill, OperatorKit, SkillTiming, SpKind, StageSp } from "../model.ts";
import type { BattleEvent, KitTrigger } from "../events.ts";
import type { Predicate } from "../expr.ts";
import type { ActiveBuff } from "../buffs.ts";
import type { StatPanel } from "../stats.ts";
import type { EnemyStatus, StatusEvent } from "../status.ts";
import type { ArtsElement, ReactionKind } from "../reactions.ts";
import { framesOf } from "../units.ts";
import type { HitLog } from "./hitlog.ts";

export interface RotationAction {
  readonly operator: string;
  /** A kit skill ID, e.g. chr_0016_laevat_attack1, or "swap" to make the operator the controlled one. */
  readonly skill: string;
  /** Earliest frame to start (the action may start later if not legal yet). */
  readonly at?: number;
}

export interface TimelineOptions {
  readonly crit: CritMode;
  /** Seed of the battle's random draws (rolled crits, dodges); default 1. The same seed gives the same battle. */
  readonly seed?: number;
  /**
   * Dodging (owner, 2026-10-19): the controlled operator dashes at every
   * enemy attack on it, and the dash is a perfect dodge with this chance
   * (rolled on its own stream; 1: always, as a skilled player; less for a
   * less skilled one). A missed one is an ordinary hit. Absent: no dodges.
   */
  readonly dodge?: { readonly chance: number };
  /** Extra modifiers on every hit (e.g. a fixed external buff). */
  readonly modifiers?: readonly Modifier[];
  /**
   * Operators that aren't controlled basic-attack on their own (teammates.ts; the owner, 2026-10-26). Absent: they
   * don't (the engine's own default, for tests and the log check's replay, which casts the logged attacks itself);
   * scenario files have it on unless they say otherwise (cli simulate.ts).
   */
  readonly teammateAttacks?: boolean;
  /**
   * Hits with a random landed count (KitHit.landedCount) land the fewest observed (`least`) or the most (`most`), the
   * first of the cast's planned landings: the distribution's bounds (distribution.ts). Absent: by the crit mode
   * (rolled: drawn; otherwise every planned landing at E[N] / landings).
   */
  readonly landedCounts?: "least" | "most";
  /**
   * The share (0–1) of a follower's projectiles that reach the enemy (KitHit.followsControlled: Liino's song beats and
   * finale), in place of engine assumption follower-reach's: how close the player keeps the controlled operator, and
   * so her, to the enemy (the owner, 2026-11-28: the logs' share is a typical play, improvable by staying close).
   * Absent: the reading's (by default the logs' share for the controlled operator's reach class; timeline/reach.ts).
   */
  readonly reachShare?: number;
  /**
   * Readings of the kits' open assumptions (OperatorKit.assumptions) by assumption ID: a kit trigger tied to a reading
   * (KitTrigger.reading) exists only under it. Absent: each assumption's default, the reading its kit stands by.
   */
  readonly assume?: Readonly<Record<string, string>>;
}

/** A clock hold timed from outside the fight (TimelineScenario.clockHolds): `frames` frames from `frame`, every clock or the world's. */
export interface ClockHold {
  readonly frame: number;
  readonly frames: number;
  readonly clocks: "all" | "world";
}

/**
 * A damage-taken window timed from outside the fight (TimelineScenario.damageFactors): every damage the enemy takes
 * from frame `from` to before `to` is multiplied by `factor`, or by its element's in `byElement` (a break phase's,
 * Hard 11's Ether ×1; keyed by element name, a key the engine has no element of never read). `why` names it in the
 * modifier's source.
 */
export interface DamageFactor {
  readonly from: number;
  readonly to: number;
  readonly factor: number;
  readonly byElement?: Readonly<Record<string, number>>;
  readonly why?: string;
}

export interface TimelineScenario {
  readonly team: readonly Build[];
  readonly target: DamageTarget;
  readonly durationFrames: number;
  readonly rotation: readonly RotationAction[];
  readonly options: TimelineOptions;
  /** Controlled operator at the start; default the first in the team. */
  readonly controlled?: string;
  /**
   * The game's combo priority setting (in-game test 126, the owner 2026-12-06): the order in which combo icons that came
   * up on the same frame fire through the shared combo key, operator IDs first to last; operators it doesn't list
   * follow, in team order. Absent: the team's slot order (timing.ts windowsAhead, engine assumption combo-queue `queue`).
   */
  readonly comboPriority?: readonly string[];
  /** Ultimate energy at the start, per operator ("full" = the ultimate's cost); default 0. */
  readonly startEnergy?: Readonly<Record<string, number | "full">>;
  /** Stacks at the start, per operator and stack, overriding the kit's `initial` (e.g. arrows carried over). */
  readonly startStacks?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** What the enemy does (owner, 2026-10-19: the scenario says when it attacks; default nothing). */
  readonly enemyActions?: readonly EnemyActionSpec[];
  /**
   * The enemy's HP over the fight (owner, 2026-10-20: the scenario sets it):
   * from each `from` frame, its fraction of Max HP; full before the first.
   */
  readonly enemyHp?: readonly { readonly from: number; readonly fraction: number }[];
  /**
   * Where the enemy is out of reach, from each `from` frame to its `to` (both included): a hit landing there lands on
   * nothing (landing.ts landHit): no damage, no application, Stagger or enemy-side buff, no hit or status event for
   * triggers; what it gives its own team (buffs on self or the team, SP, energy, stacks) still comes (pending/zmdlogs-
   * d774d0ce7bd3.json: Liino's battle skill at 49.86 s, the enemy away 30.6–54.6 s, puts her stance's ATK on the team).
   * The log check's replay only (engine assumption enemy-away `absent`: a boss phase or a life's end), never a simulation.
   */
  readonly enemyAway?: readonly { readonly from: number; readonly to: number }[];
  /**
   * Clock holds timed from outside the fight (round 68, the round-67-world-hold report point 2): a simulation under a
   * log's whole-game pauses or hidden holds (packages/logs unaided.ts), or a stage's scripted stop. Each holds `frames`
   * frames from its `frame` (at least 1), in frame order: `clocks: "all"` every clock, the operators' too (clock.ts
   * pauseHold), `"world"` the world's alone (holdWorld). advance.ts applies one when an advance reaches its frame,
   * after what is due there and before a press there, so earliestStart's look-ahead and the rule driver's startsNow see
   * it; a scenario field, no state field: a state has applied every hold up to its frame. No example sets it.
   */
  readonly clockHolds?: readonly ClockHold[];
  /**
   * Damage-taken windows timed from outside the fight (round 70, the round-69-census report point 2): a simulation of a
   * logged stage fight (packages/logs unaided.ts unaidedScenario, from the fixture's stage factor windows: stage.ts
   * stageDamageFactors) takes the factors the log check reads at each logged hit (a shield phase's ×0.5; a break
   * phase is an enemy action `breakPhase` instead, ended by the simulation's own Stagger break), as multiplicative
   * modifiers on every damage the enemy takes in a window (situation.ts
   * damageOptions), so its total stays landedTotal's. A scenario field, no state field: a landing's frame decides.
   * The log check's replay never sets it (its stage factors are its own, enginecheck.ts stageModifiers), nor does an
   * example. Absent: none.
   */
  readonly damageFactors?: readonly DamageFactor[];
  /**
   * A simulation records its combo windows' events as a replayed fight does (TimelineState.windowEvents, state.ts
   * withWindowEvent; round 70, the round-68-unaided report point 6): packages/logs unaided.ts unaidedRun under `watch`
   * (`zmdlogs unaided <fixture> --windows <op>`) reads every opening and refresh from them, where it had rebuilt them
   * from the states it happened to see. Nothing in the fight reads the events (STATE_KEY leaves them out), and it
   * leaves the rest of a simulation as it is (TimelineContext.replayed's other effects: the icon queue, the casts'
   * landings, logged crits, are a replayed fight's alone). Absent: none recorded.
   */
  readonly recordWindows?: true;
  /**
   * A logged fight's crits (the log check's replay only; no scenario file sets it): a kit hit of `operator` with
   * `event` among its events landing at `frame` (±1) crits as the log says, whatever `options.crit` says, and its
   * hit event says so to crit triggers. Its LandedHit records whether the log decided it (`loggedCrit`).
   */
  readonly loggedCrits?: readonly { readonly operator: string; readonly event: string; readonly frame: number; readonly crit: boolean; readonly ref?: string }[];
  /**
   * The crits of landings the log check paired with a logged hit in an earlier run of the same replay (the log check's
   * replay only): a landing of `operator`'s with `skillId` and `hitId` (a kit hit's id; a status event's landing: its
   * element) at exactly `frame` crits as its paired hit does, before loggedCrits' nearest-frame lookup, as a pinned
   * landing takes its ref's (a trigger's landing 2 or more frames from its logged hit took none: round 24's LOST lines).
   * A kit landing's `nth`: its place among the unpinned landings of its key at that frame, in landing order (several
   * of a trigger's twins at one frame: Rossi's Seething Blood extras, Avywenna's returning lances), so each takes its
   * own pair's crit; a status landing's has none, and several pairs at its key that disagree give none.
   */
  readonly pairedCrits?: readonly { readonly operator: string; readonly skillId: string; readonly hitId: string; readonly frame: number; readonly nth?: number; readonly crit: boolean }[];
  /** A replayed fight without logged crits (TimelineContext.replayed; loggedCrits sets it too). */
  readonly replayed?: boolean;
  /**
   * A logged fight's effects no kit models (the log check's simulation of the logged casts only): a kit hit of
   * `operator` with `event` among its events landing at `frame` (±1) takes these modifiers on top of the timeline's.
   */
  readonly loggedModifiers?: readonly { readonly operator: string; readonly event: string; readonly frame: number; readonly modifiers: readonly Modifier[] }[];
  /**
   * Every landing keeps what its damage was computed from (LandedHit.inputs), so analyses can compute it again with other
   * modifiers (landing.ts recomputeHit). Costs memory per hit; off unless asked (a replayed fight keeps them anyway).
   */
  readonly keepInputs?: boolean;
  /**
   * The contribution report's records (timeline/contribution.ts contributionOf): every landing keeps its inputs (as
   * keepInputs), a status event's landing the event behind it (LandedHit.status), and the state the Stagger each
   * operator dealt (TimelineState.poiseDealt). Record only: nothing decides by them, so a run's hits are the same.
   */
  readonly attribution?: boolean;
  /**
   * A logged fight's arts reaction levels (the log check's replay only, where the log shows a level its replay doesn't
   * have): an infliction of `element` by `operator` at `frame` (±1) that meets another element's infliction consumes
   * `level` stacks of it, whatever the replay's enemy holds, so the reaction (its hit and its status) is of that level.
   */
  readonly loggedReactionLevels?: readonly { readonly operator: string; readonly element: ArtsElement; readonly frame: number; readonly level: number }[];
  /**
   * A logged fight's Stagger breaks (frames; the log check's replay only): a break of the replay's holds every clock
   * (engine assumption break-hold) only within LOGGED_BREAK_FRAMES of one of them; one the log doesn't show holds
   * nothing (its bar broke on hits the log lists differently). A break the replay holds at a placed frame of its own
   * (breakHold `placed`: the log stamped it inside its hold) isn't among them.
   */
  readonly loggedBreaks?: readonly number[];
  /**
   * A logged fight's chance outcomes (the log check's replay only, never a simulation): the `choose` action at `place`
   * (triggerActionAt's: its index in the trigger's `do`, then option and action indexes through choose actions) of
   * `owner`'s trigger `trigger`, run at a frame in [from, to], takes `option` where its weight is positive, as the log's
   * landings show it chose (packages/logs/src/choices.ts: Purrchena's giftbox items and Prezzies, round 27). Its roll is
   * drawn all the same, so the chance stream, and every other roll on it, is the unforced run's.
   */
  readonly loggedChoices?: readonly { readonly owner: string; readonly trigger: string; readonly place: readonly number[]; readonly from: number; readonly to: number; readonly option: number }[];
  /**
   * A logged fight against several targets under one enemy id (the log check's replay only, never a simulation: replay
   * assumption target-statuses `per-target`): the targets each logged landing reached, by its `ref` (a pinned landing's
   * logged hit) or a kit hit of `operator` with `event` among its events landing at `frame` (±1). The enemy's statuses
   * are then kept per target (TimelineState.targets, timeline/targets.ts): a landing lands on its first target and
   * applies what it inflicts on the others too; a landing without an entry, on the target hit last.
   */
  readonly landingTargets?: readonly LandingTarget[];
  /**
   * An order inside a frame a probe names (the log check's replay only, never a simulation: packages/logs ReplayOptions
   * `orderAt`): frame → the operators whose items of a step at that frame go first, in that order, after the pinned
   * landings' logged ms and Stagger bars and before the operator ID (schedule.ts dueBefore). Absent: the order as
   * always (scripts/probes/order/flip-batches.ts flips one batch with it, unpinned landings included).
   */
  readonly orderAt?: Readonly<Record<number, readonly string[]>>;
  /**
   * Kit triggers whose refusals the run records (TimelineState.triggerRefusals): `owner:id`, or `owner:*` for every one
   * of an operator's (the log check's replay only, a probe's: packages/logs ReplayProbe.refusals). Absent: none.
   */
  readonly watchTriggers?: readonly string[];
  /**
   * The fight's stage's own team-SP settings (GameData.stageSp; the log check's replay sets them from the fixture's
   * stage, packages/logs fixtureStageSp): its start, Max SP and regeneration and grant scales, in place of the ordinary
   * rules' (rules.ts SP). Absent: an ordinary stage, as every simulated fight.
   */
  readonly stageSp?: StageSp;
}

/** One logged landing's targets (TimelineScenario.landingTargets): target ids as the log check numbers them (targets.ts assignTargets). */
export interface LandingTarget {
  readonly operator: string;
  readonly event: string;
  readonly frame: number;
  readonly ref?: string;
  readonly targets: readonly number[];
}

/** The scenario with a fight `seconds` long (whole frames at FPS, rounded): the one way to set a length in seconds. */
export function withSeconds<S extends TimelineScenario>(scenario: S, seconds: number): S {
  return { ...scenario, durationFrames: framesOf(seconds) };
}

/**
 * The state with a combo window event recorded (TimelineState.windowEvents), in a replayed fight (TimelineContext.replayed)
 * or a simulation whose scenario asks for them (TimelineScenario.recordWindows: the unaided run's `--windows`).
 */
export function withWindowEvent(ctx: { readonly replayed?: boolean; readonly scenario?: Pick<TimelineScenario, "recordWindows"> }, st: TimelineState, ev: WindowEvent): TimelineState {
  return ctx.replayed || ctx.scenario?.recordWindows ? { ...st, windowEvents: [...(st.windowEvents ?? []), ev] } : st;
}

/** A window as a WindowEvent's `before` keeps it (its start, its end now, whether a press ran in it), to spread into one; none: nothing. */
export function windowBefore(w: TimelineState["comboWindow"][string] | undefined): Pick<WindowEvent, "before"> {
  return w ? { before: { from: w.from, until: w.until, ...(w.pressed ? { pressed: true as const } : {}) } } : {};
}

/**
 * Enemy actions of one kind: at listed frames, or every `every` frames from
 * `from` (default `every`) to the fight's end. Frames are on the enemy's
 * clock: a time stop or a freeze delays what comes after it; with `logTimed`,
 * the fight's own frames, which nothing holds. A simulation's way to cast a
 * stage event; the log check's replay puts an event the log times at the
 * log's world frame instead (packages/logs replaysteps.ts ReplayEventStep:
 * round 45, the Si boss's revival as an enemy action fired 10 s late in 3f78,
 * its stretch full of the team's stops).
 */
export interface EnemyActionSpec {
  /**
   * `attack`: it hits `target`; `charge`: it starts charging a skill (Catcher's combo trigger); `recover`: its Stagger
   * bar refills and a Stagger ends (refillPoise: a boss's own move, e.g. Rhodagn's 29.5 s into 4e5e1390085e, 33.2 s
   * into 7e19489ae503; what sets it off isn't in the data); `enrage`: it casts its enrage skill (EnemyData.enrage:
   * Hard 18's Skydrummer, stagerules.ts enrageModifiers), which its AI times (not in the data). A scenario with an
   * `enrage` holds the calm shield from the fight's start. `revival`: a boss's life ends, the level's script answers
   * (EnemyData.revival.level: the Si boss's combos reset and team SP set to its start; resources.ts levelRevivalAnswer)
   * and every operator's ultimate bar is full (the logs; resources.ts reviveTeam), at once, when the team's damage
   * reaches its Max HP (the scenario says when; the log check's replay where the log's enemy goes away then).
   * `breakPhase`: it enters its break phase (EnemyData.breakPhases: Hard 11's ×0.1 but Ether, the boss's skill its AI
   * times, not in the data), which ends at the simulation's own first Stagger break after it (its born buff's
   * abilityEvent 21; stagerules.ts breakPhaseModifiers, its Stagger taken resources.ts breakPhasePoise; the
   * backlog-after-round-70 point 1: the unaided run had ended it at the log's break).
   * `interrupt`: the team interrupts one of its weakness skills (SkillData SetWeaknessAction, EnemyData.weaknessPoise),
   * which deals it `poise` Stagger (resources.ts interruptPoise; round 74: Hard 11's four a fight, 600 of its 980 bar
   * in the logs, which the unaided simulation never made); when its AI casts such a skill and the team's hit lands in
   * the weakness isn't in the data (the unaided run's are the log's: packages/logs stage.ts loggedInterrupts).
   */
  readonly kind: "attack" | "charge" | "recover" | "enrage" | "revival" | "breakPhase" | "interrupt";
  /** An `interrupt`'s Stagger, before the enemy's Stagger taken (EnemyData.weaknessPoise: one of its values). */
  readonly poise?: number;
  readonly at?: readonly number[];
  readonly every?: number;
  readonly from?: number;
  /** Whom an attack hits: the controlled operator (default), the whole team, or one operator by ID. */
  readonly target?: string;
  /** An attack's damage element (default physical), for "when taking Arts DMG" effects. */
  readonly element?: Element;
  /**
   * Its frames are the fight's own, a log's (the unaided simulation of a log: packages/logs unaided.ts
   * unaidedScenario's revival and break phase), not the enemy's clock: no stop, freeze or hold moves it (its scheduled
   * item is ScheduledHeader.pinned). The round-71-versions-casts-leadfiles report point 1: on the enemy's clock the
   * team's stops had opened Hard 11's break phase 0.7–1.9 s after the log's start (8bca 12.71 → 13.40 s).
   */
  readonly logTimed?: true;
  /**
   * An `attack` or `charge` schedule drawn from the enemy's typical attacks (EnemyData.attacks; timeline/enemyattacks.ts,
   * round 82): its skills' hits on the logs' rhythm, its charges, per the scenario's seed; `at`, `every` and `target` are
   * not read (the enemy's own target: its data's). planning/policy.ts withEnemyAttacks (rulesFight, the CLI's seedJobs)
   * adds both kinds to a fight without an attack or charge of its own.
   */
  readonly typical?: true;
}

/** One enemy action still to come. */
export interface EnemyAction {
  readonly frame: number;
  readonly kind: EnemyActionSpec["kind"];
  readonly target: string;
  readonly element: Element;
  /** EnemyActionSpec.logTimed: at its frame whatever holds the enemy's clock. */
  readonly logTimed?: true;
  /** EnemyActionSpec.poise: an `interrupt`'s Stagger. */
  readonly poise?: number;
}

/**
 * The clock a scheduled item runs on (docs/design/timeline.md "Time"): a slow-down or freeze that stops that clock delays it
 * (clock.ts). `world`: everything but the operators (a trigger's `world` hits: a buff's or entity's timeline, held by every slow-down, the owner's own too); `enemy`: the enemy's own
 * (its actions, Arts Bursts), which a freeze stops too; an operator's: its casts' hits, delayed actions, team
 * energy and jumps.
 */
export type Clock = "world" | "enemy" | { readonly operator: string };

/** A cast: its operator and its index in the cast list (TimelineState.casts). */
export interface CastRef {
  readonly operator: string;
  readonly index: number;
}

/**
 * What every scheduled item has (TimelineState.scheduled): when it's due, on which clock, and what it belongs to, so a
 * slow-down shifts, an interrupt cancels and a jump moves every kind of item in one pass (schedule.ts).
 */
export interface ScheduledHeader {
  readonly frame: number;
  readonly clock: Clock;
  /** The cast it belongs to: ending the cast early drops it, a jump on the cast's timeline drops or moves it (castBound). */
  readonly cast?: CastRef;
  /**
   * It goes on when its cast is cut short (a projectile or entity already on its way: KitHit.detached, a detached
   * KitTrigger, a detached team-energy part), from `launchAt` on when that's set (KitHit.launch, KitTrigger.launch: the
   * cast's own until then).
   */
  readonly detached?: true;
  readonly launchAt?: number;
  /**
   * On its cast's operator's clock (`clock`) until `launchAt`, on the world's from then (a KitHit.world hit with a
   * KitHit.launch: what the launch spawns runs on the world's clock, every slow-down and hold holds it, the operator's
   * own ultimate stop too; before the launch it is the cast's own, which the caster's own slow-down doesn't hold).
   * Typhoeus's Barrage Array, spawned by her combo's first arrow at frame 35: its first tick lands with the arrow in
   * every log, past her combo's own slow-down, and its 18 ticks run 5.7–9.8 s of log time, held by every stop and
   * hidden hold between (schedule.ts shiftClock reads it).
   */
  readonly worldFromLaunch?: true;
  /** It stays at its frame whatever its clock or cast does (a replayed landing at its logged frame: the log's time has the slow-downs and jumps in already). */
  readonly pinned?: true;
  /** A pinned landing's logged time (ms): pinned landings due in one frame land in the log's order (schedule.ts dueBefore). */
  readonly loggedMs?: number;
  /**
   * Its place among the pinned landings the log stamps with the same ms, where the log's Stagger bars give one (the log
   * batches hits up to about 100 ms apart into one ms: the log check's castassembly.ts batchOrder).
   */
  readonly loggedOrder?: number;
}

/** A hit on its way: it lands at its frame (landing.ts landHit). */
export interface PendingHit extends ScheduledHeader {
  readonly kind: "hit";
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  /** SP this hit gives when it lands (the skill's `atb`, on its first hit), its kind and its atbSourceType. */
  readonly sp: number;
  readonly spKind?: SpKind;
  readonly spSource?: number;
  /** Stacks this landing uses up (StackRequirement.consumeAt "hit"; Infinity: all). */
  readonly usesUp?: readonly { readonly stack: string; readonly amount: number }[];
  /**
   * A replayed cast's own landing that finds no target from this frame on (drivers.ts ReplayCastOptions.whiffFrom: the
   * log check's tail with no enemy there): landing at or after it, it deals and applies nothing and gives nothing (no
   * damage, Stagger, statuses, buffs, stacks, SP, energy or hit events); only the stacks its cast uses up at it go
   * (`usesUp`: a FinishBuffAction at the hit's frame runs without a target, Laevatain's Melting Flame).
   */
  readonly whiffFrom?: number;
  /** A combo's hits: the count of the event that opened its window (ValueExpr `eventCount`)… */
  readonly eventCount?: number;
  /** …and what it was (applications with `element: "event"` / `status: "event"`). */
  readonly eventSource?: EventSource;
  /** Who was controlled when the hit's skill was cast (predicates on the hit judge `controlled` by it). */
  readonly controlledAtCast?: string;
  /**
   * A triggered hit: the owner's trigger and the index of its `hits` action (`skillId` is then the trigger's value
   * source); inside a `choose`, `nested` goes on from there (triggerActionAt).
   */
  readonly trigger?: { readonly id: string; readonly action: number; readonly nested?: readonly number[] };
  /** A replayed fight's triggered hit: the firing behind it (TriggerFiring; its LandedHit carries it). */
  readonly fired?: TriggerFiring;
  /** Alternatives of one landing (KitHit.branch): the same key for each, judged together when the first lands. */
  readonly branch?: string;
  /** A triggered Fixed DMG hit's value, judged when its trigger fired. */
  readonly fixed?: number;
  /** A periodic hit with an ATK snapshot (KitHit.atkSnapshot): its owner's attacker-side modifiers when the ticking buff was applied. */
  readonly snapshot?: readonly Modifier[];
  /**
   * A hit of a ticking buff's tick at its application (KitBuff.tickOnApply): its damage doesn't see that buff instance's
   * modifiers (Rossi's bleed: the first tick of each application lacks the bleed's own DMG Taken +0.12 in every log
   * that has one, pending/zmdlogs-d5720d9ceb94.json 13751, 46554, 114924 ms ×1/1.12; its other ticks have it).
   */
  readonly firstTickOf?: { readonly owner: string; readonly id: string; readonly appliedAt: number };
  /** A replayed landing's reference (replayCast `landings`): its LandedHit carries it, with the facts it was computed on. */
  readonly ref?: string;
  /** A delayed hit's damage (KitHit.enemyDelay), due on the enemy's clock: what its landing consumed, which the damage reads. */
  readonly deferred?: { readonly consumed: number; readonly others?: readonly { readonly target: number; readonly consumed: number }[] };
  /** A replayed delayed hit (KitHit.enemyDelay): its damage's logged frame, where the damage is pinned. */
  readonly damageFrame?: number;
  /** A landing of a random landed count (KitHit.landedCount) at its expected count: the cast's planned landings of the hit, L (its damage and Stagger × E[N] / L). */
  readonly landedOf?: number;
}

/**
 * A trigger's actions due later (KitTrigger.delay), with the event that started them. Its `cast`: the cast they belong
 * to (a cast trigger's), dropped when it's cut short; a detached cast trigger's with its launch (KitTrigger.launch).
 */
export interface PendingAction extends ScheduledHeader {
  readonly kind: "action";
  readonly owner: string;
  readonly trigger: string;
  readonly event: BattleEvent;
  readonly origin: Origin | null;
  /** A cast waits for it (KitTrigger.awaited: timing.ts ownHitsLanded). */
  readonly awaited?: boolean;
  /** It runs after its frame's hits (KitTrigger.afterHits). */
  readonly afterHits?: boolean;
}

/** Ultimate energy given later than its cast (a battle skill's team energy at its data frames, KitSkill.teamEnergy): `if` judged for the caster at the frame. */
export interface PendingEnergy extends ScheduledHeader {
  readonly kind: "energy";
  readonly cast: CastRef;
  /** Who gains it. */
  readonly operator: string;
  readonly amount: number;
  readonly if?: Predicate;
}

/**
 * A jump (or, with `end`, the action's own end) at a real frame of an
 * operator's cast, in its skill frames; or, with `then`, a dive's next
 * part (jumpToDive): the operator casts `then` at that frame, and with
 * `landing`, its landing follows the fall (`from` and `to` are 0).
 */
export interface PendingJump extends ScheduledHeader {
  readonly kind: "jump";
  readonly cast: CastRef;
  readonly operator: string;
  readonly from: number;
  readonly to: number;
  readonly end?: true;
  readonly then?: string;
  readonly landing?: string;
}

/**
 * A slow-down of a cast that comes later than its start (Camille's finisher at its frame 46): the cast's own, as its
 * hits are, so a jump or the cast's end can take it and it holds what is there when it starts (clock.ts slowDown).
 */
export interface PendingStop extends ScheduledHeader {
  readonly kind: "stop";
  readonly cast: CastRef;
  readonly operator: string;
  readonly skill: string;
  readonly slowdown: SkillTiming["slowdowns"][number];
}

/** An Arts Burst on its way (BattleConstants.burstDelayFrames after its infliction, on its operator's clock: clock.ts operatorClockDue): it lands, deals its damage and is a `burst` event at its frame. */
export interface PendingBurst extends ScheduledHeader {
  readonly kind: "burst";
  /** The burst, without its frame (the item's: landBurst). */
  readonly event: Omit<Extract<StatusEvent, { kind: "burst" }>, "frame">;
  /** The kind of the hit that caused it, and its cast's index (for the burst's events: not a CastRef, an interrupt doesn't stop a burst). */
  readonly fromKind: SkillType | "none";
  readonly fromCast?: number;
  /** With TimelineScenario.landingTargets: the target whose infliction set it off, on whom it lands. */
  readonly target?: number;
}

/** One of the enemy's actions (TimelineScenario.enemyActions), on its clock. */
export interface PendingEnemyAction extends ScheduledHeader {
  readonly kind: "enemyAction";
  readonly act: EnemyActionSpec["kind"];
  readonly target: string;
  readonly element: Element;
  /** EnemyActionSpec.poise: an `interrupt`'s Stagger. */
  readonly poise?: number;
  /**
   * A typical action's (EnemyActionSpec.typical; timeline/enemyattacks.ts): `seq` its index in its kind's schedule (the
   * next is scheduled as it acts), `lead` the frames from its skill's start (its wind-up), `expectedOffset` where a
   * player who knows the rhythm expects it, less its frame (TypicalAction).
   */
  readonly typical?: { readonly seq: number; readonly lead: number; readonly expectedOffset: number };
}

/** A teammate's next basic attack (teammates.ts), on its clock: its chain's first step, or the next one at its window. */
export interface PendingAuto extends ScheduledHeader {
  readonly kind: "auto";
  readonly operator: string;
  /**
   * `start`: the operator became free (a swap away, its own action over, the enemy back: teammates.ts teammateStart),
   * its chain's first step after the start delay (engine assumption teammate-start); `opening`: the same at the fight's
   * start, after the opening delay; `again`: the chain's first step after the pause that follows a full chain; `next`:
   * the chain's next step at its window.
   */
  readonly step: "start" | "opening" | "again" | "next";
}

/** Everything due at a later frame (TimelineState.scheduled); advance.ts runs them in the order of docs/design/timeline.md "Order within a frame". */
export type Scheduled = PendingHit | PendingAction | PendingEnergy | PendingJump | PendingStop | PendingBurst | PendingEnemyAction | PendingAuto;

export interface Cast {
  readonly frame: number;
  readonly operator: string;
  readonly skill: string;
  readonly spAfter: number;
  /** The caster's ultimate energy after the cast. */
  readonly energyAfter: number;
  /** Link stacks the cast used (a battle skill or ultimate; absent: none). */
  readonly link?: number;
  /** A teammate's own basic attack (teammates.ts), not one the rotation made. */
  readonly teammate?: true;
}

/**
 * A trigger's firing behind a landing it made (record only, a replayed fight's: TimelineContext.loggedCrits; round 19,
 * the Camille report point 1: `zmdlogs followups` pairs a follow-up's landings with the events that made them): the
 * trigger, the frame of the event it fired on, and what that event was (firingLabel).
 */
export interface TriggerFiring {
  readonly trigger: string;
  readonly frame: number;
  readonly event: string;
  /**
   * A firing on a recording buff's end (KitBuff.records: Si's Artful Intent, its burst): the instance that ended, by its
   * buff (`owner:id`) and application frame (BattleEvent buffEnded `recordedFrom`). Round 40, the round-39-several-targets
   * report point 2: the log check's recordedBurstRuns read a replay-only burst's record by searching the owner's
   * nearest instance. Record only: nothing decides by it.
   */
  readonly fromBuff?: { readonly buff: string; readonly appliedAt: number };
}

export interface LandedHit extends HitDamage {
  readonly frame: number;
  readonly operator: string;
  /** A replayed fight's triggered landing: the trigger's firing behind it (record only). */
  readonly fired?: TriggerFiring;
  /** The cast it belongs to (an index into TimelineState.casts), when a cast made it (not a trigger's own hit). */
  readonly cast?: number;
  /** Fixed DMG (KitHit.fixedDamage): recording buffs don't record it. */
  readonly fixed?: true;
  /** A replayed landing's reference (replayCast `landings` ref), and what its values read as it landed. */
  readonly ref?: string;
  /**
   * What a kit hit's values read as it landed: on a replay's kit-hit landings only (a pinned one, or one a trigger
   * lands under loggedCrits). Status events' landings (bursts, reactions, Combustion ticks, Lift, Shatter) never have
   * them (landing.ts eventDamage).
   */
  readonly facts?: LandingFacts;
  /**
   * With TimelineScenario.loggedCrits: the crit the log gives this kit hit's landing. Three values, each its own
   * meaning (round 31, round 30's own report point 2: a view collapsed null into "no"): `true` the log's crit, `false`
   * the log's "no crit", `null` the log doesn't say (the landing's own `crit` is then the replay's roll or reading).
   * Undefined: not a replay of logged crits. A view's words for them: @efsim/logs loggedCritWords.
   */
  readonly loggedCrit?: boolean | null;
  /**
   * With TimelineScenario.loggedCrits (a replayed fight) or keepInputs: what its damage was computed from (landing.ts
   * landingDamage), so the log check (or recomputeHit) computes it again, with a change, through the same path.
   */
  readonly inputs?: LandingInputs;
  /**
   * A landing of a random landed count at its expected count (PendingHit.landedOf): its cast, the cast's planned
   * landings `of`, the observed counts and the factor E[N] / of its damage carries; the distribution counts the
   * cast's landings of the hit as one random sum (moments.ts hitsMoments).
   */
  readonly landed?: { readonly cast: number; readonly of: number; readonly counts: readonly number[]; readonly scale: number };
  /** With TimelineScenario.landingTargets: the target it landed on (record only). */
  readonly target?: number;
  /** With TimelineScenario.attribution: a status event's landing's event (its record in TimelineState.reactions; record only). */
  readonly status?: ReactionRecord;
  /** With TimelineScenario.landingTargets: a kit hit's other targets (a landing logged on several), each with its own facts (TargetLanding). */
  readonly otherTargets?: readonly TargetLanding[];
}

/**
 * A kit hit's landing on one of its other targets (LandedHit.otherTargets; record only: the log check reads a twin's
 * hit on that target with these, packages/logs enginecheck.ts atTargetSituation): the per-target part of its Situation
 * (damage.ts TargetSituation). Built in one place (landing.ts landOnOthers' result) once the hit's applications ran
 * there: its statuses before them, and the infliction stacks they consumed there (its own, not the first target's: a
 * Power Shot's burst on a target without Nature lacks the consumption bonus; round 41,
 * pending/zmdlogs-9c6e97486a9d 94.32 s). A delayed hit's damage takes its landing's (PendingHit.deferred.others).
 * Staggered and the HP fraction stay unset (one per fight in the engine).
 */
export type TargetLanding = { readonly target: number; readonly enemy: EnemyStatus } & TargetSituation;

/**
 * The damage path's arguments of a landing (LandedHit.inputs): a kit hit's (computeHit) or a status event's
 * (computeReaction, and the scale a Combustion tick or a physical status multiplies it by). `options` are the
 * timeline's own at the landing (damageOptions: its modifiers with their sources, Stagger, the situation).
 */
export type LandingInputs =
  | { readonly kind: "hit"; readonly operator: string; readonly build: Build; readonly panel: StatPanel; readonly skill: Pick<KitSkill, "skillId">; readonly hit: KitHit; readonly options: DamageOptions }
  | {
      readonly kind: "status";
      readonly operator: string;
      readonly build: Build;
      readonly panel: StatPanel;
      readonly reaction: { readonly kind: ReactionKind; readonly element: Element; readonly stacks: number };
      readonly options: DamageOptions;
      readonly scale?: { readonly key: string; readonly value: number };
    };

/**
 * What a landing's values and conditions read (the situation its damage was computed on), as data: its operator's
 * stacks and the enemy's state before its own applications, the infliction stacks those consumed, its combo
 * window's event count, the Link stacks its cast used, who was controlled at its cast, the layers of its operator's
 * own active buffs (by kit buff), whether the enemy was Staggered and its HP fraction. Recorded for replayed landings
 * (the log check reads them instead of trying every count: cli logcheck.ts).
 */
export interface LandingFacts {
  readonly stacks: Readonly<Record<string, number>>;
  readonly enemy: EnemyStatus;
  readonly consumed: number;
  readonly eventCount?: number;
  readonly castLink: number;
  readonly controlled: string;
  readonly buffLayers: Readonly<Record<string, number>>;
  readonly staggered: boolean;
  readonly enemyHp: number;
}

/**
 * A status event with the frame it happened at; the record of what the enemy's arts state did. `target`: with
 * TimelineScenario.landingTargets, the target it happened on (record only).
 */
export type ReactionRecord = Exclude<StatusEvent, { readonly kind: "burstApplied" }> & { readonly target?: number };

/** One draw on a replayed fight's `chance` stream (TimelineState.rolls). */
export interface RollRecord {
  readonly frame: number;
  readonly owner: string;
  readonly trigger: string;
  /** A trigger's `chance` (outcome 1: passed, 0: not) or a `choose` action (outcome: the option taken, −1 none). */
  readonly kind: "chance" | "choose";
  readonly outcome: number;
  /** The log decided the outcome (a choose's logged option, TimelineScenario.loggedChoices). */
  readonly logged?: true;
}

/**
 * One setting of a skill's ready frame (TimelineState.readySets): the frame it was set at, the skill and its operator,
 * the ready frame before (absent: never set) and after, and what set it: `cast <skillId>` (its own cast: resources.ts
 * castCooldowns), `group <skillId>` (a cast of another skill of its cooldown group), `trigger <owner>:<id>` (a kit
 * trigger's `cooldown` action: actions.ts), `rate <buff id,…>` (a combo-rate buff began or ended, the cooldown
 * rebased: rebaseCooldowns), `revival` (a level script's ResetComboSkill: levelRevivalAnswer). Nothing else moves a
 * ready frame (a skill's cooldown runs on through stops and holds).
 */
export interface ReadySet {
  readonly frame: number;
  readonly operator: string;
  readonly skillId: string;
  readonly from?: number;
  readonly to: number;
  readonly source: string;
}

/**
 * The battle event that ran a window's openCombo (round 60, the round-59-combo-windows report point 4: window-openers.ts
 * matched the replay's reaction records at the opening's frame, and an infliction or a burst left none): its `type`
 * (BattleEvent), `kind` (a status event's: reaction, inflicted, burst, consumed, physical, …; a hit's or cast's skill
 * kind), `what` (a reaction's or physical status's name, an infliction's or burst's element, a hit's or cast's skill,
 * a buff's id), whose it was (`operator`) and `forced` (a forced reaction or physical status). A record for the views
 * and probes: nothing in the fight reads it, and the state key leaves it out (statekey.ts comboWindow).
 */
export interface WindowOpener {
  readonly type: BattleEvent["type"];
  readonly kind?: string;
  readonly what?: string;
  readonly operator: string;
  readonly forced?: true;
}

/**
 * One event in a combo window's history (TimelineState.windowEvents; round 52, the backlog-after-round-50 point 2: the
 * views diffed window states to guess what happened, and a new state field broke the guess). `kind`:
 *   - `opened`: an openCombo opened it, no window open before (none, run out, its buff ended);
 *   - `refreshed`: an openCombo moved an open window's start, its count kept (the largest, combo-window-count);
 *   - `replaced`: an openCombo replaced an open window rather than merge with it: one a press ran in (combo-window-press
 *     `kept`), or one from inside the cooldown that the combo was ready since (combo-window-cooldown `trigger`);
 *   - `shut`: the event an openCombo saw while the combo's cooldown kept the window shut (combo-window-cooldown `shut`);
 *   - `pressed`: a press ran in it and left it open to its end (combo-window-press `kept`);
 *   - `used`: a press took it away (`used`);
 *   - `forced`: a logged press found it shut, and the log replay opened one counting 1 for it (drivers.ts replayCast);
 *   - `closed`: its buff ended (whileBuff); `reset`: a level's revival cleared it (resources.ts levelRevivalAnswer);
 *   - `ahead`: the log replay took for a press the window an opener logged inside the combo's own slow-down opened
 *     (packages/logs replayrun.ts openerAhead: its `before`, the shut or pressed window it replaced).
 */
export interface WindowEvent {
  readonly frame: number;
  /** The window's key (timing.ts windowKey: the operator, or `operator>skillId` for a window of its own skills). */
  readonly key: string;
  readonly kind: "opened" | "refreshed" | "replaced" | "shut" | "pressed" | "used" | "forced" | "closed" | "reset" | "ahead";
  /**
   * The window after it (opened, refreshed, replaced, pressed, forced, ahead): its end then and count. Later stops move
   * the end, the press's own cast's among them (a `pressed` event's: the state after its step has it).
   */
  readonly until?: number;
  readonly count?: number;
  /** The buff it lasts while (opened, refreshed, replaced: TimelineState.comboWindow `whileBuff`). */
  readonly whileBuff?: string;
  /** The kit trigger whose openCombo made it (opened, refreshed, replaced, shut). */
  readonly by?: string;
  /** What the event was (windowSourceOf; opened, refreshed, replaced, shut), where it has an element. */
  readonly source?: EventSource;
  /** The battle event that ran the openCombo (opened, refreshed, replaced, shut): WindowOpener. */
  readonly event?: WindowOpener;
  /**
   * The window there was before it, where one was: its start, its end as of this frame (the stops since it opened
   * included) and whether a press ran in it. A window's last end is the next event's `before`, or the fight's last state's.
   */
  readonly before?: { readonly from: number; readonly until: number; readonly pressed?: true };
  /** pressed, used, forced: the combo pressed and its cast's index in TimelineState.casts. */
  readonly skillId?: string;
  readonly cast?: number;
  /** shut: the frame the cooldown had the window's combos ready from. */
  readonly ready?: number;
}

/**
 * A watched kit trigger's event that it didn't fire on (TimelineState.triggerRefusals; round 52, the
 * backlog-after-round-50 point 3: Arcane's log-only lasers took 40 minutes to trace to `by: controlled`): the event
 * matched its `on`, and `reason` refused it: `by` (its cause: whose event, the controlled operator), `cooldown` (its
 * ready frame in `detail`), `count` (maxCount reached), `perCast` (maxPerCast reached for the event's cast), `if` (its
 * condition: the first leaf that failed in `detail`), `chance` (the roll missed), `openCombo` (it fired, and its
 * openCombo action's own condition failed: the leaf in `detail`; round 55: Typhoeus's Sign triggers gain the Sign and
 * open her window only at 8, so a firing below 8 showed as no candidate in `zmdlogs gates --openers`).
 */
export interface TriggerRefusal {
  readonly frame: number;
  readonly owner: string;
  readonly trigger: string;
  /** The event (actions.ts firingLabel: `hit <operator> <skillId>`, `status <operator> <status>`, …). */
  readonly event: string;
  readonly reason: "by" | "cooldown" | "count" | "perCast" | "if" | "chance" | "openCombo";
  readonly detail: string;
}

/**
 * A watched kit trigger's firing (TimelineState.triggerFirings): its `on` matched the event and its cause, cooldown,
 * counts, `if` and chance let it act (its actions run now, or are scheduled by its delay or afterHits); the firing
 * (TriggerFiring) with its owner. Beside TriggerRefusal, so a view that lists one trigger's refusal of an event can say
 * another trigger of the same owner took it (round 56, the round-55-typhoeus-team report point 2: 9c6e 47.73 s,
 * talent_sign_own's `by self` refusal of Arcane's burst read as "refused" in a brief, though talent_sign_team took it
 * as Typhoeus's 5th Sign).
 */
export interface WatchedFiring extends TriggerFiring {
  readonly owner: string;
}

/**
 * The whole simulation state: plain data, cheap to copy for branching. A new field needs its rule in
 * timeline/statekey.ts STATE_KEY (KeyRule: `true`, all of it counts; a string, why none of it does; a function, the part
 * that counts), which decides whether the rotation search may merge two states that differ in it
 * (tests/state-key.test.ts names a field without one before the typecheck's mapped-type error does; round 40, the
 * round-39-stages report point 2).
 */
export interface TimelineState {
  readonly frame: number;
  /** The random streams' states, one per source (`crit`…), all from TimelineOptions.seed: a draw advances its own stream only. */
  readonly rng: Readonly<Record<string, number>>;
  readonly sp: number;
  /** The part of `sp` that was returned by skills; it's spent first and gives no ultimate energy. */
  readonly spReturned: number;
  /** Per operator: ultimate energy. */
  readonly energy: Readonly<Record<string, number>>;
  /** Per operator: frame until which it gains no energy (some ultimates block it). */
  readonly energyBlockedUntil: Readonly<Record<string, number>>;
  /**
   * Per operator: ultimate energy lost to a full bar so far (a grant past the cap; not while blocked). Nothing in the
   * fight reads it: searchLoop reports what holding an ultimate costs.
   */
  readonly energyOverflow: Readonly<Record<string, number>>;
  /**
   * Per operator: ultimate energy gained so far (after its efficiency, before the cap: what reached the bar or
   * overflowed it), by source (`sp`: the team's natural SP spent; `hits`: its own hits' energy; `kit:<trigger>`: a kit
   * trigger's grant). A statistic for the rules' diagnosis (policydiag.ts); nothing in the fight reads it.
   */
  readonly energyGained: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /**
   * Per operator: ultimate energy its grants would have given while its gain was blocked (resources.ts energyBlockedAt:
   * an ultimate's block or a `blocksEnergy` buff), after its efficiency, by source as energyGained. A statistic, as
   * energyGained: `zmdlogs replay --energy` prints each blocked grant (round 44, the round-43-resources report point 1).
   */
  readonly energyBlocked: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Per operator: ultimate energy taken from its bar so far (ultimates' costs, kit actions that empty it). A statistic, as energyGained. */
  readonly energySpent: Readonly<Record<string, number>>;
  /** Team SP granted past the cap so far (regeneration at the cap aside). A statistic, as energyGained. */
  readonly spOverflow: number;
  /**
   * Team SP granted so far (before the cap, as energyGained), per operator and source (resources.ts SpSource: `hit
   * <skillId> <hitId>`, `kit:<trigger>`, `dodge`); regeneration isn't in it. A statistic, as energyGained: the log
   * replay's `zmdlogs replay --sp` reads where its SP came from (round 23, the team-SP report point 3: a frame scan and a
   * wrong patch took its place).
   */
  readonly spGained: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /**
   * Each time something other than a grant or a spend set the team's SP (resources.ts levelRevivalAnswer: the Si boss's
   * level script, round 47): its frame, the SP before and after, and its source. Absent: none. A statistic, as spGained
   * (`zmdlogs replay --sp` prints it; a cast's spend there is read across it).
   */
  readonly spSets?: readonly { readonly frame: number; readonly from: number; readonly to: number; readonly source: string }[];
  /**
   * Each time something set a skill's ready frame (readyAt), in order (ReadySet; round 48, the round-46-structure report
   * point 1: `zmdlogs cooldowns` re-derived it from states either side of every step). Absent: none yet. A statistic,
   * as spSets: nothing in the fight reads it (`zmdlogs cooldowns`, the COOLDOWN lines and cooldownEarly do).
   */
  readonly readySets?: readonly ReadySet[];
  /**
   * A replayed fight's draws on the `chance` stream so far (TimelineContext.replayed only; absent in a simulation), in
   * order: a trigger's `chance` (passed or not) and a `choose` action's option, and whether the log decided it
   * (TimelineScenario.loggedChoices). A statistic, as energyGained: the log replay's views mark the outcomes the log
   * doesn't decide, and measure says when a change re-dealt them (round 26, the Purrchena report point 1: a cast less
   * re-deals every later roll of seed 1's stream, and a measure read that as the rule's effect).
   */
  readonly rolls?: readonly RollRecord[];
  /**
   * Per operator with a combo trigger: the open combo window, if any; a
   * window of its own skills (an `openCombo` with `skills`) is under
   * `<operator>>skillId` (windowKey). `whileBuff`: open only while that
   * buff of the operator is active. `consumedSource`: under engine assumption `window-reaction` `press`, where the
   * latest opener was a reaction, the infliction it consumed (a press at that opener's instant reads it: casting.ts).
   * `by`: the id of the kit trigger whose openCombo opened or last refreshed it (actions.ts; absent: the log replay
   * opened it for a press, drivers.ts); a record for the views (round 48, the round-47-combo-windows report point 5:
   * Rossi's combo-3 windows had no named opener), which planning's state key leaves out. `pressed`: under engine
   * assumption `combo-window-press` `kept`, a press ran in it: it stays open to its end for another press once the
   * cooldown ends, its count used (1) and its source dropped, and the next event replaces it (actions.ts).
   * `forced`: the log replay opened it for a logged press that found it shut (drivers.ts replayCast; its WindowEvent
   * kind `forced`), never a game event: a record for the views and probes (round 54, the round-53-combo-windows report
   * point 5: kept-triggers.ts told it from a source-less kit window only by what it lacked), which planning's state key
   * leaves out (a simulation never makes one). `event`: the battle event that ran the openCombo which opened or last
   * refreshed it (WindowOpener; round 60), a record the state key leaves out too.
   */
  readonly comboWindow: Readonly<Record<string, { readonly from: number; readonly until: number; readonly count: number; readonly source?: EventSource; readonly consumedSource?: EventSource; readonly whileBuff?: string; readonly by?: string; readonly event?: WindowOpener; readonly pressed?: true; readonly forced?: true }>>;
  /**
   * Per combo window (windowKey): what the latest event that ran its owner's `openCombo` was, and its frame, whether it
   * opened or refreshed the window or the combo's cooldown kept it shut (not the owner's own combo), kept after the
   * window closes. Applications with `element: "window"` read it (landing.ts windowSourceAt; the game's native
   * EntityBB_consumed_type: Arcane's touch, in-game test 33).
   */
  readonly comboTrigger: Readonly<Record<string, { readonly source: EventSource; readonly frame: number }>>;
  /**
   * A replayed fight's combo window events so far, in order (WindowEvent; TimelineContext.replayed only, absent in a
   * simulation): each window's openings, refreshes, presses and ends, for the log replay's views (packages/logs
   * windowhistory.ts). A statistic, as rolls: nothing in the fight reads it.
   */
  readonly windowEvents?: readonly WindowEvent[];
  /** The watched triggers' refusals so far, in order (TimelineScenario.watchTriggers; TriggerRefusal). A statistic, as rolls. */
  readonly triggerRefusals?: readonly TriggerRefusal[];
  /** The watched triggers' firings so far, in order (TimelineScenario.watchTriggers; WatchedFiring). A statistic, as rolls. */
  readonly triggerFirings?: readonly WatchedFiring[];
  /**
   * After a spend: SP.pauseAfterSpendFrames on. Under engine assumption `sp-regen` `pause` the frame until which SP
   * doesn't regenerate; under `ticks` (spTick set) the frame of the first regeneration tick after the spend, the
   * others every spTick frames from it.
   */
  readonly spPausedUntil: number;
  /** Engine assumption `sp-regen` `ticks`: the frames between regeneration ticks (SP.perSecond × spTick / FPS each); absent: continuous. */
  readonly spTick?: number;
  /** The stage's team-SP settings (TimelineScenario.stageSp), which resources.ts's SP functions read: absent, the ordinary rules (rules.ts SP). */
  readonly spStage?: StageSp;
  /**
   * The fight's first Arts element applied to the enemy, kept only against an enemy with a stage's status rules
   * (EnemyData.statusRules: a Vulnerable stack consumed applies an infliction of it; timeline/stagerules.ts).
   */
  readonly stageElement?: ArtsElement;
  readonly controlled: string;
  /** Per operator: its current (last) action, which gates its next one (actionGate); `skips`: the jumps it took (actionFrame). */
  readonly acting: Readonly<Record<string, Acting>>;
  /**
   * Per operator: the basic-attack chain's next step and when an attack input
   * resolves to it; `alternatives`, other steps by timing in later windows
   * (Fluorite's attack3: attack4 in 18–24, attack4_1 in 24–30).
   */
  readonly chainNext: Readonly<Record<string, ChainStep & { readonly alternatives?: readonly ChainStep[] }>>;
  /** Per skill ID: frame from which it's off cooldown (a combo cooldown run at a recovery rate may end within a frame: ready from the next whole one). */
  readonly readyAt: Readonly<Record<string, number>>;
  /**
   * The operators whose combo's cooldown started and hasn't had its `comboCooldownEnded` event yet: set where a ready frame
   * is (resources.ts readySettings), taken off as the event is raised (advance.ts), so each cooldown has one, wherever a
   * cut, a rate or a reset moves its end. Only operators whose kit listens (context.ts cooldownEndCombos); absent: none yet.
   */
  readonly comboCooling?: Readonly<Record<string, true>>;
  /**
   * Everything due later, in the order it was scheduled (Scheduled: hits on their way, delayed trigger actions, team
   * energy, jumps on casts' timelines, Arts Bursts, the enemy's actions); advance runs them in the order of
   * docs/design/timeline.md "Order within a frame".
   */
  readonly scheduled: readonly Scheduled[];
  /** The team's Link stacks (combo casts leave one each, 15 s): their expiry frames. */
  readonly link: readonly number[];
  /** Until when a control status (Si's Immobilization) freezes the enemy's own clock. */
  readonly enemyFrozenUntil: number;
  /** Per operator: until when a freeze of theirs holds their own debuffs on a control-immune enemy (actions.ts runTriggers). */
  readonly enemyFrozenBy: Readonly<Record<string, number>>;
  /** The enemy's stagger: its stagger HP left, until when it's Staggered, and whether this stagger's finisher is used. */
  readonly stagger: { readonly poise: number; readonly until: number | null; readonly finisherUsed: boolean };
  /**
   * A boss's enrage casts so far (enemy actions `enrage`: EnemyData.enrage) and its Stagger breaks since the first
   * (each ends an enraged shield: stagerules.ts enrageModifiers). Absent: no enrage cast yet.
   */
  readonly enrage?: { readonly casts: readonly number[]; readonly breaks: readonly number[] };
  /**
   * A boss's break phases so far (enemy actions `breakPhase`: EnemyData.breakPhases), each from its start to the first
   * Stagger break after it (`until`, absent while it lasts: resources.ts dealPoise sets it; stagerules.ts
   * breakPhaseModifiers reads both). Absent: no phase entered yet.
   */
  readonly breakPhase?: readonly { readonly from: number; readonly until?: number }[];
  /**
   * Global time slow-downs (an ultimate's time stop, a combo's slow-down) still running or to come: per frame from
   * `start`, all but `exempt` (the caster). `ultimate`: an ultimate's (its caster isn't held by another ultimate's while
   * it runs: clock.ts slowDown). `combo`: a combo's (its caster isn't held by another combo's that starts while it runs,
   * engine assumption combo-overlap). `priority`: its dilation's priority tag, which a reset of the same priority ends
   * (SkillTiming.resets: clock.ts resetSlowdowns), giving its time back to what it held alone: not to `spares`, the
   * other operators it didn't hold, nor to a cast from `casts` on (the length of the cast list as it began), pressed
   * inside it. A working list: a later state has dropped the slow-downs that ended
   * before it, so the world frames between two of a replay's frames are packages/logs replayclock.ts worldFramesBetween
   * (BuffReplay.appliedStops, every slow-down the run applied), never a sum over one state's list (round 58).
   */
  readonly slowdowns: readonly { readonly start: number; readonly scales: readonly number[]; readonly exempt: string; readonly ultimate?: true; readonly combo?: true; readonly priority?: number; readonly spares?: readonly string[]; readonly casts: number }[];
  /**
   * Resets still to come (SkillTiming.resets, combo-reset `reaches`): at `frame` the reset of `by`'s cast ends the
   * slow-downs of its priority, so one of that priority starting before it ends there too (clock.ts slowDown).
   */
  readonly resets?: readonly { readonly frame: number; readonly priority: number; readonly by: string }[];
  readonly enemy: EnemyStatus;
  /**
   * With TimelineScenario.landingTargets (a replay of several targets): the target `enemy` is (the one hit last) and the
   * others' statuses, each kept as it was when another was swapped in (timeline/targets.ts). Absent otherwise: one enemy.
   */
  readonly targets?: { readonly current: number; readonly others: Readonly<Record<number, EnemyStatus>> };
  /**
   * Timed buffs and debuffs from skills: only those still active. `advance` prunes a buff once it has ended, so the
   * final state of a run shows none that ran out; to see every instance a run had, step through it (the tests'
   * helper tests/helpers/buffs.ts buffHistory).
   */
  readonly buffs: readonly ActiveBuff[];
  /**
   * Per kit trigger (`operator:triggerId`): when it can fire again and how often it has; `world`: its cooldown is on
   * the world's clock (KitTrigger.cooldownClock, engine assumption trigger-cooldowns), so stops and holds push readyAt.
   */
  readonly triggerState: Readonly<Record<string, { readonly readyAt: number; readonly count: number; readonly world?: true }>>;
  /** Per operator: its kit's stacks (e.g. Melting Flame). */
  readonly stacks: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly casts: readonly Cast[];
  /**
   * Every landing so far, in order: a persistent append-only list shared between a run's states (hitlog.ts HitLog;
   * round 66). Read it through hitlog.ts landedHits(st), hitCount, hitAt or hitsExact, never as an array (tests/hit-log-readers.test.ts).
   */
  readonly hits: HitLog;
  /** Bursts, reactions, consumptions and Combustion ticks, in order. */
  readonly reactions: readonly ReactionRecord[];
  /**
   * With TimelineScenario.attribution: the Stagger each operator dealt, in order (resources.ts takePoise: after the
   * enemy's scalars, at most what was left of the bar), `broke` on the one that broke it. Record only (the contribution
   * report credits Stagger's damage multiplier to the operators who dealt the Stagger toward its break).
   */
  readonly poiseDealt?: readonly { readonly frame: number; readonly operator: string; readonly dealt: number; readonly broke?: true }[];
}

/** Precomputed per scenario: the build stage of docs/design/timeline.md#simulation-model. */
export interface TimelineContext {
  readonly data: GameData;
  readonly scenario: TimelineScenario;
  readonly builds: ReadonlyMap<string, Build>;
  /** Per operator: its stat panel at the fight's start (with its food buff: Build.food); panelAt gives the one at a frame. */
  readonly panels: ReadonlyMap<string, StatPanel>;
  /** Per operator with a food buff: the frame it ends (its duration from the fight's start), and the panel without it from then on. */
  readonly foodEnds?: ReadonlyMap<string, { readonly frame: number; readonly panel: StatPanel }>;
  /** Per operator: the scenario's extra modifiers (not the panel's own; the damage pipeline adds those). */
  readonly modifiers: ReadonlyMap<string, readonly Modifier[]>;
  /** Per operator: its kit with what it wears (triggers.ts effectiveKit). */
  readonly kits: ReadonlyMap<string, OperatorKit>;
  /** Whether any kit has a trigger that acts before its hit's damage (KitTrigger.beforeDamage). */
  readonly beforeDamage: boolean;
  /** Whether any kit buff changes a combo cooldown's recovery rate (attribute 93), so cooldowns follow buffs over time. */
  readonly comboRates?: boolean;
  /** Whether any kit buff changes skills' SP cost (attribute 45), so costs are judged on the buffs at the start frame. */
  readonly costBuffs?: boolean;
  /** Whether any kit buff maps the basic-attack input (KitBuff.basicAttack). */
  readonly inputBuffs?: boolean;
  /** The scenario's enemy (TimelineScenario.target). */
  readonly enemy: EnemyData;
  /** Per arts element: frames from an infliction to its Arts Burst (BattleConstants.burstDelayFrames). */
  readonly burstDelayFrames: Readonly<Record<ArtsElement, number>>;
  /** Per operator: the combo-kind skills an `openCombo` with `skills` names, each using only a window of its own (timing.ts windowKey). */
  readonly ownWindows: ReadonlyMap<string, ReadonlySet<string>>;
  /** With `memoised`: `advance`'s results per state object and frame (exact: advance is pure and states are never changed in place). */
  readonly advanceMemo?: WeakMap<TimelineState, Map<number, TimelineState>>;
  /** With `memoised`: each state's committed damage (search.ts committedDamage), on the same grounds. */
  readonly committedMemo?: WeakMap<TimelineState, number>;
  /** TimelineScenario.loggedCrits by `operator|event`: the logged landings' frames and crits. */
  readonly loggedCrits?: ReadonlyMap<string, readonly { readonly frame: number; readonly crit: boolean; readonly ref?: string }[]>;
  /** TimelineScenario.loggedCrits by `ref`: a pinned landing's own logged hit's crit, whatever its event. */
  readonly loggedCritRefs?: ReadonlyMap<string, boolean>;
  /** TimelineScenario.pairedCrits by `operator|skillId|hitId|frame`: the paired hit's crit, null where pairs at one key disagree. */
  readonly pairedCrits?: ReadonlyMap<string, boolean | null>;
  /** TimelineScenario.loggedModifiers by `operator|event`. */
  readonly loggedModifiers?: ReadonlyMap<string, readonly { readonly frame: number; readonly modifiers: readonly Modifier[] }[]>;
  /** TimelineScenario.landingTargets by `ref` and by `operator|event` (timeline/targets.ts landingTargetsOf). */
  readonly landingTargets?: { readonly byRef: ReadonlyMap<string, readonly number[]>; readonly byKey: ReadonlyMap<string, readonly LandingTarget[]> };
  /** Landings keep their inputs (TimelineScenario.keepInputs, or a replayed fight). */
  readonly keepInputs?: true;
  /** TimelineScenario.attribution: the contribution report's records (LandedHit.status, TimelineState.poiseDealt). */
  readonly attribution?: true;
  /**
   * A replayed fight (the log check's: TimelineScenario.loggedCrits or `replayed`): the one condition every
   * record-only field reads (LandedHit.facts, PendingHit.fired, keepInputs) and the replay's own rules (landedCounts
   * left to replayCast). Round 20 (round 19's own report point 3): they read `loggedCrits` as a stand-in, so a replay
   * without logged crits would have lost them. docs/design/timeline.md lists the record-only fields.
   */
  readonly replayed?: true;
  /** The team's kit triggers on crits (`on: {event: hit, crit}`) with their owners: with crit `distribution`, the hits they could fire on roll their crit (landing.ts). */
  readonly critListeners?: readonly { readonly owner: string; readonly trigger: KitTrigger }[];
  /**
   * The crit listeners (as `owner:trigger`) that never fire in this fight: crit `expected`, in which no hit counts as a
   * crit, outside a replayed fight. A simulation meaning the fight's expected value plays context.ts
   * simulationCritMode's mode instead (rolled where this would be set); simulate's result names them. Round 66, the
   * round-65-unaided-friction report point 2.
   */
  readonly mutedCritTriggers?: readonly string[];
}

/** An operator's current action. */
export interface Acting {
  readonly skill: string;
  readonly frame: number;
  readonly cast?: number;
  /** Jumps it took: from skill frame `from` to `to`, at real frame `at`, `length` real frames skipped. */
  readonly skips?: readonly { readonly from: number; readonly to: number; readonly at: number; readonly length: number }[];
  /** Its conditional windows (indexes in SkillTiming.windows) whose kit condition held at the cast (KitSkill.windows). */
  readonly windows?: readonly number[];
  /** A teammate's own basic attack (teammates.ts): the operator's own casts cut it at once, as if it had no action. */
  readonly auto?: true;
  /** The end of a hit-stop of its own (clock.ts dilateClocks): the operator casts nothing before it (timing.ts actionGate). */
  readonly stoppedUntil?: number;
}

/** A basic-attack chain step and the frames in which an attack input resolves to it. */
export interface ChainStep {
  readonly skill: string;
  readonly from: number;
  readonly until: number;
  /**
   * Its window's last frame where the chain goes on past it, through the step's action (timing.ts chainAfter, round
   * 69): an attack input until `until` is this step, but a basic named that isn't a chain step (a chain head) waits only
   * for this frame, then starts as a reset (timing.ts actionGate).
   */
  readonly windowEnd?: number;
}

export type Stacks = TimelineState["stacks"];

/** What started a chain of events: an operator's own combo hits don't open its own combo window. */
export interface Origin {
  readonly operator: string;
  readonly kind: SkillType | "none";
}
