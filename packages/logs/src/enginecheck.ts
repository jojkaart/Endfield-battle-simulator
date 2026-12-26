// The log check's engine side (owner, 2026-10-25: "if our engine can simulate something, the log [check] should run
// that and compare the result with what the log says"). A logged hit is computed through the engine's own damage path
// at its landing in the replay of the logged casts (engine landingDamage, with the timeline's damageOptions there: kit
// buffs and their layers, Link, statuses, Stagger, the finisher, consumed buffs, the situation), and the log supplies
// only what the engine can't produce: the crit flag, buffs no kit defines (and the hitter's food the log lists), the
// enemy's HP (in the replay), and the outcome of what the replay can't judge (chance and enemy-action triggers, heals of
// the controlled operator). The log's listing of the buffs the engine models verifies the engine's modifiers instead of
// replacing them: where they differ is reported (logDifferences). docs/design/data.md, "The log check's rule".

import {
  Attr, activeModifiers, corrosionModifier, decodeValue, effectiveKit, evalContext, panelAt, valueInputOf, fightModifiers, readingOf, FPS, kitBuffModifiers, kitHitEntries, landingDamage, linkValue, parseReactionEvent, readingDoesNotApply, roundDamage, SNAPSHOT_ZONES, combustionTickZones, statusModifiers, targetEnemy,
  type CritMode, type DamageOptions, type DamageTarget, type EnemyData, type GameData, type KitBuff, type KitHit, type LandedHit, type LandingInputs, type LandingTarget, type Modifier, type SkillType, type TargetSituation, type Zone,
} from "@efsim/engine";
import { affixesAsChild } from "@efsim/data";
import { fixtureData, readsIn, type RunVersion } from "./fixturedata.ts";
import { type AbsentLanding, type LogEffect, type LogFixture, type LogHit } from "./zmdlogs.ts";
import { stageFactorAt, type StageMoment } from "./stage.ts";
import type { BuffReplay, Fact, ReplayCastFacts } from "./buffreplay.ts";
import type { Assumption } from "./assumptions.ts";
import type { VerdictCount } from "./logcheck.ts";
import { isRecordedBurst, recordedBurst, replayRecordRun, type RecordedBurstReading } from "./recordedburst.ts";
import { kindShares, oneSidedRows, whiffsLeftOut, type CountedLanding, type KeyShare, type KindShare, type OneSided } from "./onesided.ts";
import { boundarySubsets, buffFile, isCorrosionBuff, kitStackCaps, logModifiers, teamPanels, withoutOwnFood, type HitCategory, type StackCap } from "./logeffects.ts";
import { assignTargets, enemyBuffCarriers, enemyUnit, gapsWithTargetsLeft, isStatusModifier, keepsKillGaps, landingPerTarget, landingPerTargetUngated, onRecordCarriers, readsTargets, SHIELDED_TARGET, shieldedLandings, shieldedTargets, unitsAt, type BuffCarrier, type ReplayTargets, type TargetAssignment, type TargetHitInput } from "./targets.ts";
import { awayWindows, lifeEnds } from "./logtimes.ts";

/**
 * The game buffs a battle log lists a kit buff's effects under: its gameBuff, its loggedAs, and the affix buffs those
 * files' Susceptibility and Amp actions create (RawBuffFile.affixes: ZMDLogs names the affix, e.g.
 * buff_common_affixes_vulnerable_natural for Li Zhiyan's talent), or that they stand for as such an action's child
 * buff (affixesAsChild: Ardelia's Arts and Physical Susceptibility children). Without the latter the log's entries
 * counted as buffs no kit defines and were added to the engine's own (4e36, c3c7: Si's hits ×1.28 / 1.56, ×1.24 / 1.48).
 */
export function loggedNames(at: RunVersion, def: Pick<KitBuff, "gameBuff" | "loggedAs">): string[] {
  const own = [...(def.gameBuff ? [def.gameBuff] : []), ...(def.loggedAs ?? [])];
  return [...new Set([...own, ...own.flatMap((g) => [...(buffFile(at, g)?.affixes ?? []), ...readsIn(at, () => affixesAsChild(g))])])];
}

/** The team's kit buffs (their own and what they wear) and the game buffs a log lists each under (loggedNames). */
export interface TeamBuffNames {
  /** Kit buff (`owner:id`) → its definition. */
  readonly defs: ReadonlyMap<string, KitBuff>;
  /** Kit buff → the game buffs a log lists it under. */
  readonly ofKitBuff: ReadonlyMap<string, readonly string[]>;
  /** Game buff → the kit buffs a log's entries under it can stand for. */
  readonly byGameBuff: ReadonlyMap<string, readonly string[]>;
}

export function teamBuffNames(data: GameData, fx: Pick<LogFixture, "team" | "provenance">): TeamBuffNames {
  data = fixtureData(data, fx);
  const defs = new Map<string, KitBuff>();
  const ofKitBuff = new Map<string, string[]>();
  const byGameBuff = new Map<string, string[]>();
  for (const b of fx.team) {
    for (const def of effectiveKit(data, b)?.buffs ?? []) {
      const key = `${b.operator}:${def.id}`;
      defs.set(key, def);
      const names = loggedNames(data, def);
      ofKitBuff.set(key, names);
      for (const g of names) byGameBuff.set(g, [...(byGameBuff.get(g) ?? []), key]);
    }
  }
  return { defs, ofKitBuff, byGameBuff };
}

/**
 * Logged effects of what the timeline models as its own statuses, not as kit buffs: reactions and their statuses
 * (`…_triggered`, `…_triggered_do`: Electrification, Corrosion), physical statuses (`buff_physical_…`: Breach),
 * Stagger (buff_common_poise_break_damage_taken_scale) and Link (buff_common_affixes_combo_trigger).
 */
export const ENGINE_STATUS_BUFF = /_triggered(_do)?$|^buff_physical_|poise_break|^buff_common_affixes_combo_trigger$|_corrupt_do$/;

/** Whether the engine models a logged buff (a team kit buff stands for it, or it is one of the timeline's statuses): its entries then verify the engine, they aren't added. */
export function engineModels(names: TeamBuffNames, buff: string): boolean {
  return names.byGameBuff.has(buff) || ENGINE_STATUS_BUFF.test(buff);
}

/** The effects of a logged hit (inside it, or at its boundary) that the engine doesn't model and the log supplies: buffs no kit defines, not the timeline's statuses, not the hitter's food its panel has. */
export function logOnly(data: GameData, fx: LogFixture, names: TeamBuffNames, hit: LogHit): { effects: LogEffect[]; boundary: LogEffect[] } {
  data = fixtureData(data, fx);
  const h = withoutOwnFood(data, fx, hit);
  const staged = listsGivers(fx);
  const keep = (e: LogEffect) => !engineModels(names, e.buff) || (staged && stageStatus(e));
  // An entry listed without an element acts on its game buff's elements (logeffects.ts effectElements: a stage
  // Electrification on the Arts elements only, 207f's physical hits plain without it).
  return { effects: h.effects.filter(keep), boundary: h.boundaryEffects.filter(keep) };
}

/**
 * An enemy status the log lists with no giver in a fixture that names the givers (since the 2026-11-16 refresh): the
 * stage's, which no team member applies and the replay can't make, so the log supplies it like a buff no kit defines.
 * The only ones in the development logs are Hard 27's Electrification (Arts DMG Taken +0.24 from ~20 s, renewed about
 * every 20 s: 207fff414d82, 2fd915292bb7, 99fb3c35fda2; every one of their Electrifications, none in a team with an
 * Electric operator), whose Arts hits read ×1.18 without it. Team-applied statuses carry their giver (3,497 of 3,505
 * Electrifications the replay has: docs/open-problems.md, Arts Intensity). Stagger is the replay's own (loggedStaggerSteps).
 */
function stageStatus(e: LogEffect): boolean {
  return (e.source === undefined || e.source === null) && /_triggered_do$|_corrupt_do$/.test(e.buff);
}

/**
 * The stage enemies (an enemy id per stage: `_hdg<n>` is a Hard stage's) whose fights carry a stage-wide effect no kit
 * makes and the fixture doesn't hold as stageFactors yet: Hard 33's slug (eny_0129_slwood_hdg033: its shield and phase
 * factors, buildoffsets.ts OFFSETS_EXPLAINED 6339 and 7b54). The other stage logs are found by what they hold
 * (stageFight).
 */
export const STAGE_ENEMIES: Readonly<Record<string, string>> = {
  eny_0129_slwood_hdg033: "the stage's shield and phase factors (not in the fixtures' stageFactors)",
};

/**
 * Why a fight is a stage fight (a stage-wide effect on every operator's hits, no kit's: backlog after round 16 point
 * 2, the scoreboard's `stage` key), or null: the fixture's stageFactors (8915, c6d8), a stage status the log lists
 * without a giver (Hard 27's Electrification: 207f, 2fd9, 99fb), or a STAGE_ENEMIES enemy.
 */
export function stageFight(fx: LogFixture): string | null {
  if (fx.stageFactors?.length) return "stage factors (the fixture's stageFactors)";
  if (listsGivers(fx) && fx.hits.some((h) => h.effects.some(stageStatus))) return "a stage status (listed without a giver)";
  return STAGE_ENEMIES[fx.enemy.id] ?? null;
}

const giversListed = new WeakMap<LogFixture, boolean>();

/** Whether a fixture's effects name their givers (imports and refreshes since 2026-11-16). */
function listsGivers(fx: LogFixture): boolean {
  let v = giversListed.get(fx);
  if (v === undefined) {
    v = fx.hits.some((h) => h.effects.some((e) => e.source !== undefined && e.source !== null));
    giversListed.set(fx, v);
  }
  return v;
}

/** A reading of a logged hit through the engine's damage path: its damage, and what it takes for granted that the replay doesn't know. */
export interface EngineReading {
  readonly predicted: number;
  readonly assumptions: readonly Assumption[];
}

/** Where the log's listing of a buff the engine models and the engine's modifiers at the landing differ (a lead: a log gap, or the engine's state or values wrong). */
export interface LogDifference {
  /** What it is about: kit buffs (`owner:id`, joined), "Stagger", or "Link". */
  readonly what: string;
  /** "engine": the engine has it, the log doesn't list it; "log": the reverse; "values": both, with other values. */
  readonly kind: "engine" | "log" | "values";
  /** The engine's and the log's entries (zone element value). */
  readonly engine: readonly string[];
  readonly log: readonly string[];
  /**
   * "values" whose sums per zone agree (one side lists as one entry what the other has as layers: 0.216 against two of
   * 0.108): cosmetic, the damage can't tell them apart (round 8: such a group carried the ratio of whatever else moved).
   */
  readonly sameTotals?: true;
  /**
   * "values": per kit buff of the group whose value is a formula of one state count (expr.ts valueInputOf: Gilberta's
   * field rate of the enemy's Vulnerable stacks), the counts each side's values decode to (decodeValue): the log's
   * against the replay's, so "the rate is right, the count is wrong" is one field (round 52, the backlog-after-round-50
   * point 4). A side whose value fits no count is empty.
   */
  readonly decoded?: readonly DecodedValue[];
}

/** A kit buff's listed value decoded back into the state count its formula read (LogDifference.decoded). */
export interface DecodedValue {
  /** The kit buff (`owner:id`) and its modifier's zone. */
  readonly buff: string;
  readonly zone: string;
  /** What the formula reads: `enemyVulnerableStacks`, or `stack <id>`. */
  readonly input: string;
  /** Per value on each side, the counts it fits (0…10). */
  readonly log: readonly { readonly value: number; readonly counts: readonly number[] }[];
  readonly replay: readonly { readonly value: number; readonly counts: readonly number[] }[];
}

/**
 * LogDifference.decoded for one group (round 52): each kit buff's modifier whose value reads one state count, the
 * listed and the replay's values of its zone decoded in its owner's context at the landing (build, panel; the count
 * set). Nothing without the replay's context (a fake).
 */
function decodedValues(c: EngineCheck, group: ReadonlySet<string>, mine: readonly Modifier[], logged: readonly LogEffect[], frame: number): DecodedValue[] {
  const ctx = c.replay.context?.();
  if (!ctx) return [];
  const out: DecodedValue[] = [];
  for (const k of [...group].sort()) {
    const [owner, id] = k.split(":") as [string, string];
    const def = ctx.kits.get(owner)?.buffs.find((b) => b.id === id);
    const build = ctx.scenario.team.find((b) => b.operator === owner);
    if (!def || !build) continue;
    for (const m of def.modifiers ?? []) {
      const input = m.zone ? valueInputOf(m.value) : null;
      if (!input || !m.zone) continue;
      let ec: ReturnType<typeof evalContext>;
      try {
        ec = evalContext(c.data, build, panelAt(ctx, owner, frame), ""); // a plain key (no skill) fits nothing: decodeValue then returns []
      } catch {
        continue;
      }
      const side = (values: readonly number[]) => [...new Set(values.map((v) => +v.toFixed(6)))].map((value) => ({ value, counts: decodeValue(m.value, ec, input, value) }));
      const log = side(logged.filter((e) => e.zone === m.zone).map((e) => e.value));
      const replay = side(mine.filter((x) => x.zone === m.zone && `${x.kitBuff?.owner}:${x.kitBuff?.id}` === k).map((x) => x.value));
      if (!log.length && !replay.length) continue;
      out.push({ buff: k, zone: m.zone, input: input.kind === "stackCount" ? `stack ${input.stack}` : input.kind, log, replay });
    }
  }
  return out;
}

/** What the check knows of a logged hit besides its landing: the kit hits its event can be, its cast's kind and facts, and the hit a Combustion tick keeps its attacker side from. */
export interface HitPlace {
  readonly found: readonly (readonly [{ readonly skillId: string }, KitHit])[];
  readonly kind: SkillType | null;
  readonly castFacts: ReplayCastFacts | { readonly unknown: string };
  readonly snapshotOf: LogHit | null;
}

/** The engine's side of a log check: the team's buff names, stack caps and the replay. */
export interface EngineCheck {
  readonly data: GameData;
  readonly fx: LogFixture;
  readonly target: DamageTarget;
  readonly names: TeamBuffNames;
  readonly caps: StackCap;
  readonly replay: BuffReplay;
}

export function engineCheck(data: GameData, fx: LogFixture, replay: BuffReplay): EngineCheck {
  data = fixtureData(data, fx);
  return { data, fx, target: { enemy: fx.enemy.id, level: fx.enemy.level }, names: teamBuffNames(data, fx), caps: kitStackCaps(data, teamPanels(data, fx).panels), replay };
}

/** A logged hit's landing in the replay with the inputs its damage was computed from, or why there is none. */
export function landingOf(c: EngineCheck, hit: LogHit): (LandedHit & { readonly inputs: LandingInputs }) | { readonly unknown: string } {
  const l = parseReactionEvent(hit.event) ? c.replay.statusLanding(hit) : c.replay.landing(hit);
  if ("unknown" in l) return l;
  if (!l.inputs) return { unknown: l.fixed ? "Fixed DMG" : "a landing without its damage inputs" };
  return l as LandedHit & { readonly inputs: LandingInputs };
}

/**
 * The stage's damage factor at a logged moment (ms; LogFixture.stageFactors) as a multiplicative modifier, or none. A
 * stage's shield phases scale every hit by one round factor (8915: ×0.5, ×0.05, ×0.2; c6d8: ×0.1) that no table the
 * project reads has and no buff the log lists marks; with it the check judges the rest of those hits.
 */
export function stageModifiers(fx: Pick<LogFixture, "stageFactors">, at: StageMoment): Modifier[] {
  const s = stageFactorAt(fx, at);
  return s ? [{ zone: "multiplicative", value: s.factor - 1, source: `stage factor ×${s.factor}` }] : [];
}

/**
 * The modifiers a hit at `at` takes that the log doesn't list, as the listing's readings (logcheck.ts checkLog) add
 * them to the logged ones: the fixture's stage factor (stageModifiers) and the fight-wide ones the timeline gives every
 * member's hits (engine stage.ts fightModifiers, of the fight's `enemy`: a stage team buff's DMG bonus). Round 34 (the
 * round-36-stage report point 1): the listing's readings built this list beside createContext's and missed Tower 25's
 * combo +0.5 at first; both now read fightModifiers.
 */
export function unlistedModifiers(fx: Pick<LogFixture, "stageFactors">, enemy: Pick<EnemyData, "teamBuff"> | undefined, at: StageMoment): Modifier[] {
  return [...stageModifiers(fx, at), ...fightModifiers(enemy)];
}

/**
 * A replay landing's damage as the check reads it under the fixture's stage factor at `t` (ms), for a view that prints
 * the replay's own value (round 17, the Arcane stage-factors report point 3: `replay 8915` printed 67014 beside a
 * logged 32458 the check matched plain): " (×0.5 stage: 33507)", or "" outside every stage factor. The views' one
 * place for it: `zmdlogs replay`'s LAND lines and `zmdlogs bursts`' rows (the totals' parts carry it already).
 */
export function stageNote(fx: Pick<LogFixture, "stageFactors">, damage: number, at: StageMoment): string {
  // The factor as the fixture has it (1 + (0.2 − 1) printed ×0.19999999999999996 before).
  const w = stageFactorAt(fx, at);
  return w ? ` (×${w.factor} stage: ${Math.round(damage * w.factor)})` : "";
}

const LINK = /^Link \(\d+\)$/;
const isLog = (m: Modifier) => m.source.startsWith("log buff ");
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(a), Math.abs(b));

/** The hit category a landing's log modifiers are for (decorate masks: logeffects.ts maskReaches). */
function categoryOf(inputs: LandingInputs, hit?: KitHit): HitCategory {
  if (inputs.kind === "status") return inputs.reaction.kind;
  const h = hit ?? inputs.hit;
  return h.reaction?.kind ?? h.damageType;
}

/**
 * The log's entries under some game buffs at a hit, without those an engine modifier of the kit buffs `kept`
 * accounts for (same zone, element and value: a log name several kit buffs share, e.g. one affix for two operators'
 * Susceptibility), as modifiers for the hit's category.
 */
export function loggedEntries(c: Pick<EngineCheck, "names" | "caps" | "data">, effects: readonly LogEffect[], gameBuffs: ReadonlySet<string>, kept: readonly Modifier[], category: HitCategory): Modifier[] {
  const pool = [...kept];
  const out: LogEffect[] = [];
  for (const e of effects) {
    if (!gameBuffs.has(e.buff)) continue;
    const i = pool.findIndex((m) => m.zone === e.zone && (m.element ?? null) === (e.element ?? null) && near(m.value, e.value) && m.kitBuff !== undefined && (c.names.ofKitBuff.get(`${m.kitBuff.owner}:${m.kitBuff.id}`) ?? []).includes(e.buff));
    if (i >= 0) pool.splice(i, 1);
    else out.push(e);
  }
  return logModifiers(c.data, out, category, c.caps);
}

/** One group of alternatives a reading may take (the first: none), each with its assumption and what it changes. */
export interface Alternative {
  readonly assumption: Assumption | null;
  readonly apply: (o: Reading) => Reading;
}

/** The damage path's arguments of one reading of a landing: the options, the inputs, and possibly another kit hit of the event. */
export interface Reading {
  readonly options: DamageOptions;
  /** Another kit hit of the event in place of the landed one, with the skill its values come from. */
  readonly other?: { readonly skill: { readonly skillId: string }; readonly hit: KitHit };
  readonly inputs: LandingInputs;
}

export const NONE: Alternative = { assumption: null, apply: (o) => o };

/** Above this many combinations of alternatives, each group is tried alone. */
const MAX_COMBINATIONS = 4096;

/**
 * The engine's readings of a logged hit at its landing (landingOf): the primary one first, through the engine's damage
 * path with the timeline's options there, the log's crit, the log-only effects (logOnly) and, for kit buffs the replay
 * can't judge, the log's entries in place of the engine's; then, each labelled, what the replay's own timing or facts
 * leave open (a kit buff or Stagger changing within REPLAY_EDGE_MS, Link, consumed buffs or a combo's count the replay
 * can't say, the event's other kit hits, an unlogged crit, the enemy's side of a condition, Corrosion or a reaction
 * level the replay lacks, log-only buffs at the hit's boundary). Empty without a landing.
 */
export function engineReadings(c: EngineCheck, hit: LogHit, place: HitPlace): { readings: EngineReading[]; primary: number | null; expected?: number; totalsCrit?: TotalsCrit; landing: LandedHit | { readonly unknown: string } } {
  const basis = readingBasis(c, hit, place);
  if ("unknown" in basis.landing) return { readings: [], primary: null, landing: basis.landing };
  const { landing, primary, groups } = basis as ReadingBasis;
  const combos = groups.reduce((n, g) => n * g.length, 1);
  const sets: Alternative[][] = combos <= MAX_COMBINATIONS ? groups.reduce<Alternative[][]>((acc, g) => acc.flatMap((a) => g.map((x) => [...a, x])), [[]]) : [[], ...groups.flatMap((g) => g.slice(1).map((x) => [x]))];
  const readings: EngineReading[] = [];
  let primaryDamage: number | null = null;
  for (const set of sets) {
    const r = set.reduce((o, a) => a.apply(o), primary);
    try {
      const d = landingDamage(c.data, c.target, r.inputs, r.options, r.other);
      const assumptions = set.flatMap((a) => (a.assumption ? [a.assumption] : []));
      if (assumptions.length === 0) primaryDamage ??= roundDamage(d.exact);
      readings.push({ predicted: roundDamage(d.exact), assumptions });
    } catch (e) {
      // A reading where the hit doesn't happen, or a value needs what it doesn't say.
      if (!readingDoesNotApply(e)) throw e;
    }
  }
  // A layered kit buff the replay can't judge, which the log lists once whatever its layers (unjudgedLayered: Ember's Pay
  // the Ferric Price, its layers made by enemy hits the log doesn't record): the totals take the layer count the logged
  // value is nearest, as the verdict's reading does, where the log gives the crit. Round 45 (operator bias): at the
  // listing's one layer Ember's matched hits read −5.4% in 7e19 and −1.3% in 04d4, a bias of the log's gap, not her kit.
  const layered = hit.crit !== null && primaryDamage !== null ? nearestLayers(readings, hit.value, primaryDamage) : null;
  if (layered !== null) return { readings, primary: primaryDamage, expected: layered, landing };
  // A hit whose crit the log doesn't give: the primary reading at expected crits, for the fight's totals (the readings try
  // both; counting such hits as non-crits biased the totals low: e82d −31%, 0c14 −24%; accuracy plan A3).
  if (hit.crit === null && primaryDamage !== null) {
    // Unless the logged value is one of the two exactly: then it says whether the hit crit (40d9a3c1da37: Si's killing
    // combo finish, 599,622 = ×1.5 the non-crit reading, counted at expected crits as 409,741).
    if (primaryDamage === hit.value) return { readings, primary: primaryDamage, expected: primaryDamage, totalsCrit: "exact", landing };
    // The other crit reading (the primary's own is the replay's read crit under check-crits `replay`); critFromValue
    // is symmetric in its two readings.
    const critOnly = readings.find((r) => r.assumptions.length === 1 && (r.assumptions[0]?.kind === "crit" || r.assumptions[0]?.kind === "noCrit"));
    if (critOnly && critOnly.predicted === hit.value) return { readings, primary: primaryDamage, expected: critOnly.predicted, totalsCrit: "exact", landing };
    // Or near one of the two only (engine assumption totals-crits `read`): the crit the value shows, the reading's own error
    // kept (0c14fb3ce77d: Rossi's first ultimate at 25.2–27.7 s, ×1.032 below the log on every stab for Alesh's
    // unlogged weapon layer, its 27.74 s crit of 326,856 counted at expected crits as 250,328).
    const read = critOnly ? critFromValue(hit.value, primaryDamage, critOnly.predicted, readingOf(c.replay.assume, "totals-crits")) : null;
    if (read !== null) return { readings, primary: primaryDamage, expected: read, totalsCrit: "read", landing };
    try {
      return { readings, primary: primaryDamage, expected: landingDamage(c.data, c.target, primary.inputs, { ...primary.options, crit: "expected" }, primary.other).exact, totalsCrit: "expected", landing };
    } catch (e) {
      if (!readingDoesNotApply(e)) throw e;
    }
  }
  return { readings, primary: primaryDamage, landing };
}

/** The reading of only `layers` assumptions (unjudgedLayered) nearest a logged value, where nearer than the primary's. */
function nearestLayers(readings: readonly EngineReading[], value: number, primary: number): number | null {
  let best: number | null = null;
  for (const r of readings) {
    if (!r.assumptions.length || r.assumptions.some((a) => a.kind !== "layers")) continue;
    if (Math.abs(r.predicted - value) < Math.abs((best ?? primary) - value)) best = r.predicted;
  }
  return best;
}

/**
 * How the fight's totals count a logged hit's crit (engineReadings, for `zmdlogs totals --by crit` and `hits --json`
 * totalsCrit): "known" the log gives it (the primary reading's own), "exact" the value is one of its two readings,
 * "read" it is near one of them only (engine assumption totals-crits `read`), "expected" neither: expected crits, so
 * the hit's part of a total's error is partly the fight's crit luck (0c14-and-operator-curve report point 1: Rossi's
 * "matched −5.7%" in 0c14 was 108k of two ultimate finals counted at expected crits).
 */
export type TotalsCrit = "known" | "exact" | "read" | "expected";

/**
 * What engineReadings reads a logged hit from: its landing, the primary reading (the engine's modifiers with the log's
 * crit and log-only effects) and the groups of alternatives, in the order the readings try them. `edgeToggles`: the
 * groups of kit buffs changing within REPLAY_EDGE_MS of the hit (the buff timing report, bufftiming.ts, tries its own
 * toggles instead).
 */
export interface ReadingBasis {
  readonly landing: LandedHit & { readonly inputs: LandingInputs };
  readonly primary: Reading;
  readonly groups: readonly Alternative[][];
  readonly edgeToggles: ReadonlySet<readonly Alternative[]>;
  /** The engine's modifiers the primary reading keeps (without the log's, and without kit buffs the replay can't judge). */
  readonly judged: readonly Modifier[];
  readonly category: HitCategory;
  /**
   * The log's reading (`zmdlogs hits`' logReading): the primary reading with every team kit buff as the log lists it
   * at the hit in place of the replay's (loggedEntries over all their logged names); the engine's statuses, Stagger,
   * Link and the finisher kept. Off only in timing (the replay's buff windows): a build or kit value error shows under
   * both. Not read by the check.
   */
  readonly logReading: () => Reading;
}

/** What the primary reading needs besides the replay: the check's names and caps (EngineCheck without its replay, which BuffReplay builds the pairing of before there is one). */
export type CheckSide = Pick<EngineCheck, "data" | "fx" | "names" | "caps">;

export function checkSide(data: GameData, fx: LogFixture): CheckSide {
  data = fixtureData(data, fx);
  return { data, fx, names: teamBuffNames(data, fx), caps: kitStackCaps(data, teamPanels(data, fx).panels) };
}

/**
 * The primary reading's parts of a landing at a logged hit (readingBasis): the engine's modifiers (kit buffs,
 * statuses, Link, the finisher) and the stage's factor at the hit, those of kit buffs the replay can't judge
 * (`unjudgedKitBuffs`) left out, their state the log's instead, with the log-only buffs the hit lists (a Combustion
 * tick's attacker side from `snapshotOf`'s). The status pairing reads a pair's fit with them (BuffReplay.statusLanding:
 * statuspairs.ts statusValueFits) before the check has a replay to ask.
 */
export function primaryParts(c: CheckSide, unjudgedKitBuffs: ReadonlyMap<string, string>, hit: LogHit, inputs: LandingInputs, snapshotOf: LogHit | null = null, zones: ReadonlySet<Zone> = SNAPSHOT_ZONES) {
  const category = categoryOf(inputs);
  const own = logOnly(c.data, c.fx, c.names, hit);
  const snapshotOwn = snapshotOf ? logOnly(c.data, c.fx, c.names, snapshotOf) : null;
  const logMods = (effects: readonly LogEffect[], cat: HitCategory) =>
    snapshotOwn
      ? [...logModifiers(c.data, effects, cat, c.caps).filter((m) => !zones.has(m.zone)), ...logModifiers(c.data, snapshotOwn.effects, cat, c.caps).filter((m) => zones.has(m.zone))]
      : logModifiers(c.data, effects, cat, c.caps);
  // The engine's modifiers (kit buffs, statuses, Link, the finisher), without kit buffs the replay can't judge: their
  // state is the log's; and the stage's factor at the hit (LogFixture.stageFactors), in every reading.
  const engine = [...(inputs.options.modifiers?.filter((m) => !isLog(m)) ?? []), ...stageModifiers(c.fx, hit)];
  const unjudged = (m: Modifier) => m.kitBuff !== undefined && unjudgedKitBuffs.has(`${m.kitBuff.owner}:${m.kitBuff.id}`);
  const judged = engine.filter((m) => !unjudged(m));
  const unjudgedNames = new Set([...unjudgedKitBuffs.keys()].flatMap((k) => c.names.ofKitBuff.get(k) ?? []));
  // The listed entries of kit buffs the replay can't judge: a Combustion tick's attacker side from its snapshot's listing too.
  const entries = (cat: HitCategory) => {
    const listed = withoutOwnFood(c.data, c.fx, hit);
    const at = loggedEntries(c, [...listed.effects, ...replacedAtTheHit(listed, unjudgedNames)], unjudgedNames, judged, cat);
    if (!snapshotOf) return at;
    const then = loggedEntries(c, withoutOwnFood(c.data, c.fx, snapshotOf).effects, unjudgedNames, judged, cat);
    return [...at.filter((m) => !zones.has(m.zone)), ...then.filter((m) => zones.has(m.zone))];
  };
  const withLog = (mods: readonly Modifier[], cat: HitCategory) => [...mods, ...logMods(own.effects, cat), ...entries(cat)];
  return { category, own, logMods, engine, judged, unjudgedNames, withLog, modifiers: withLog(judged, category) };
}

/**
 * The boundary entries of these game buffs that end at the hit's ms while as many entries of the same buff, source and
 * value start there (round 63): a layer replaced at its cap, on through the hit. Camille's Bloodfount Revival at five
 * layers (stackingType 2: a layer each, its own lane): her combo's heal after its last hit's damage adds two, the two
 * oldest lanes end at that ms, and the hit reads all five (pending/zmdlogs-f4d7fbdda14a.json 83.22 s: 13,483 is
 * ×1.043 over the three entries inside the hit, ×1.000 with the two that end; 97.88 and 102.42 s the same; f00d, f879,
 * 9c0b, 8555, d572, 012a, e989 and 4e5e ×1.02 or ×1.04 alike). Each ended entry counts once per entry starting at
 * the ms (the rest end there for another reason, which the log can't say applied).
 */
export function replacedAtTheHit(hit: Pick<LogHit, "t" | "boundaryEffects">, gameBuffs: ReadonlySet<string>): LogEffect[] {
  const key = (e: LogEffect) => `${e.buff}|${e.source ?? ""}|${e.zone}|${e.element ?? ""}|${+e.value.toFixed(6)}`;
  const started = new Map<string, number>();
  for (const e of hit.boundaryEffects) if (gameBuffs.has(e.buff) && e.since === hit.t) started.set(key(e), (started.get(key(e)) ?? 0) + 1);
  const out: LogEffect[] = [];
  for (const e of hit.boundaryEffects) {
    if (!gameBuffs.has(e.buff) || e.since === undefined || e.since >= hit.t) continue;
    const left = started.get(key(e)) ?? 0;
    if (left === 0) continue;
    started.set(key(e), left - 1);
    out.push(e);
  }
  return out;
}

/** The team's kit buffs that sit on the enemy (`owner:id`, their def's target "enemy"): targets.ts enemyUnit's kit units. */
function enemyKitBuffs(c: Pick<EngineCheck, "names">): Set<string> {
  return new Set([...c.names.defs].filter(([, d]) => d.target === "enemy").map(([k]) => k));
}

/** A landing's inputs without the modifiers of these enemy-side units (targets.ts enemyUnit): its target lacks them. */
function withoutUnits(c: Pick<EngineCheck, "names">, inputs: LandingInputs, drop: ReadonlySet<string>): LandingInputs {
  if (drop.size === 0) return inputs;
  const enemy = enemyKitBuffs(c);
  return { ...inputs, options: { ...inputs.options, modifiers: (inputs.options.modifiers ?? []).filter((m) => !drop.has(enemyUnit(m, enemy) ?? "")) } };
}

/**
 * A logged hit's inputs at target `t`'s statuses (target-statuses `per-target`: the second replay keeps them per target,
 * BuffReplay.targets): a landing on another target than `t` (its twin on a second target, or a landing the replay put
 * elsewhere) reads `t`'s Corrosion, Electrification and Breach, at their levels (engine statusModifiers), in place of
 * its own: as the landing recorded them (LandedHit.otherTargets), else as the replay holds them at its frame. Unchanged
 * with one enemy or without a target. A recorded target's consumption is the hit's there too (its extra scale's
 * consumedAtLeast: round 41, pending/zmdlogs-9c6e97486a9d 94.32 s, a Power Shot's burst on the slug its arrow found
 * without Nature, 89,125 against its twin's 115,862 with the consumption's ×1.3).
 */
function atItsTarget(c: EngineCheck, landing: LandedHit, inputs: LandingInputs, t: number | undefined): LandingInputs {
  if (t === undefined || c.replay.targets === undefined || landing.target === undefined || landing.target === t) return inputs;
  const recorded = landing.otherTargets?.find((x) => x.target === t);
  const st = recorded ? null : c.replay.stateAt(landing.frame);
  const there: TargetSituation | null = recorded ?? (st ? { enemy: targetEnemy(st, t) } : null);
  if (!there?.enemy) return inputs;
  return { ...inputs, options: atTargetSituation(inputs.options, there, landing.frame) };
}

/**
 * A landing's damage options with another target's part of its Situation (engine TargetSituation, round 42: the
 * round-41-several-targets report point 2), each per-target field in one place. The enemy's statuses as modifiers: its
 * status modifiers (engine statusModifiers: Corrosion, Electrification, Breach at their levels) in place of the first
 * target's; the situation's `enemy` itself, which the hit's predicates read (KitHit.if, an extra scale's status
 * conditions), stays the first target's (to change it is an accuracy change, held back: docs/tried/2026-12-04-target-situation-enemy.diff,
 * no development verdict moved on the several-targets logs). Every other
 * field the target records (what the hit consumed there; a Stagger or an HP fraction once the engine keeps one per
 * target) replaces the first target's in `situation` and `modifierSituation`.
 */
export function atTargetSituation(options: DamageOptions, there: TargetSituation, frame: number): DamageOptions {
  const { enemy, ...fields } = there;
  const set = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as Omit<TargetSituation, "enemy">;
  const out: { -readonly [K in keyof DamageOptions]: DamageOptions[K] } = enemy ? { ...options, modifiers: [...(options.modifiers ?? []).filter((m) => !isStatusModifier(m)), ...statusModifiers(enemy, frame)] } : { ...options };
  if (Object.keys(set).length) {
    if (out.situation) out.situation = { ...out.situation, ...set };
    if (out.modifierSituation) out.modifierSituation = { ...out.modifierSituation, ...set };
  }
  return out;
}

/**
 * What the second replay of a fight read per target takes from the first one (target-statuses `per-target`; logcheck.ts
 * logBuffReplay): each kit-hit landing's targets, those fightTargets put the logged hits it stands for on (the hit its
 * ref names first, else in time order), each logged kill's target, and the assignment. Null: not read per target.
 */
export function replayTargets(c: EngineCheck): ReplayTargets | null {
  const assignment = fightTargets(c);
  if (!assignment) return null;
  const by = new Map<LandedHit, { operator: string; event: string; frame: number; ref?: string; targets: number[] }>();
  const kills = new Map<LogHit, number>();
  for (const [i, hit] of [...c.fx.hits.entries()].sort((a, b) => a[1].t - b[1].t || a[0] - b[0])) {
    const t = assignment.of.get(hit);
    if (!t) continue;
    if (t.kills) kills.set(hit, t.target);
    const l = landingOf(c, hit);
    if ("unknown" in l || l.inputs.kind !== "hit") continue;
    const e = by.get(l) ?? { operator: l.operator, event: hit.event, frame: l.frame, ...(l.ref !== undefined ? { ref: l.ref } : {}), targets: [] };
    if (!e.targets.includes(t.target)) {
      if (l.ref === String(i)) e.targets.unshift(t.target);
      else e.targets.push(t.target);
    }
    by.set(l, e);
  }
  const landings: LandingTarget[] = [...by.values()];
  // Against number-shielded targets (replay assumption shielded-targets), the landings that went to a shielded one.
  const shielded = shieldedTargets(c.fx, c.replay.assume);
  if (shielded) {
    const logged = new Set<LandedHit>();
    for (const h of c.fx.hits) {
      const l = parseReactionEvent(h.event) ? c.replay.statusLanding(h) : c.replay.landing(h);
      if (!("unknown" in l)) logged.add(l);
    }
    landings.push(...shieldedLandings(shielded, c.replay.hits, logged, c.replay.inferred, c.replay.targets?.landings));
  }
  return { landings, kills, assignment };
}

/**
 * How the second replay's assignment puts each hit (target-statuses `per-target`): `mapped`, as the first one does, each
 * candidate target read at its own statuses in the replay (the replay's target of that id: atItsTarget), a new target
 * taking the id of a target its landing reached there (targets.ts AssignOptions.ids `landings`); `free`, the same with
 * the targets numbered afresh in order of first hit (to 2026-11-27: 7b54's ids then named other slugs than the replay's
 * landings, 147 of 210 hits with both); `fixed`, on its first-pass target (the replay's targets' ids), only its
 * kit-buff units decided there (7b54 plain 151 → 142).
 */
export const SECOND_PASS_TARGETS: "mapped" | "free" | "fixed" = "mapped";

/** A logged hit's inputs and its primary reading's options (readingBasis's, without a Combustion tick's snapshot hit) at target `t`'s statuses (atItsTarget), or null without a landing. */
function primaryOf(c: EngineCheck, hit: LogHit, t?: number): { readonly landing: LandedHit & { readonly inputs: LandingInputs }; readonly inputs: LandingInputs; readonly options: DamageOptions } | null {
  const landing = landingOf(c, hit);
  if ("unknown" in landing) return null;
  const inputs = atItsTarget(c, landing, (parseReactionEvent(hit.event) ? c.replay.statusInputs?.(hit) : null) ?? landing.inputs, t);
  const { category, judged, withLog } = primaryParts(c, c.replay.unjudgedKitBuffs, hit, inputs, null);
  const crit = hit.crit === null ? (primaryCritRead(c, hit) ? "always" : "never") : hit.crit ? "always" : "never";
  const { critRoll: _roll, ...options } = { ...inputs.options, crit, modifiers: withLog(judged, category) } as DamageOptions & { critRoll?: number };
  return { landing, inputs, options };
}

const assignments = new WeakMap<BuffReplay, TargetAssignment | null>();

/**
 * The per-target assignment of a fight against several targets under one id (targets.ts assignTargets; engine
 * assumption several-targets `targets`), or null: not such a fight, or read as one target. Each hit's units are its
 * primary reading's enemy-side ones as the replay has them at its landing; a choice of units fits where the reading
 * without them is within ±1 of its value (its uncapped value where capped), under its crit or, the log not giving it,
 * the other. Once per replay. In the second replay (target-statuses `per-target`, BuffReplay.targets), a hit is read on
 * a candidate target at that target's statuses in the replay (atItsTarget: values there, not units; only the enemy-side
 * kit buffs are on or off per target), or on its first-pass target alone (SECOND_PASS_TARGETS `fixed`).
 */
export function fightTargets(c: EngineCheck): TargetAssignment | null {
  if (!readsTargets(c.fx, c.replay.assume)) return null;
  const known = assignments.get(c.replay);
  if (known !== undefined) return known;
  const enemy = enemyKitBuffs(c);
  const second = c.replay.targets !== undefined;
  const inputs: TargetHitInput[] = c.fx.hits.map((hit) => {
    const p = primaryOf(c, hit);
    if (!p) return { hit, landing: null, frame: Math.round((hit.t * FPS) / 1000), units: [], fits: () => false };
    const keys = [...new Set((p.options.modifiers ?? []).map((m) => enemyUnit(m, enemy)).filter((k): k is string => k !== null && !(second && k.startsWith("status:"))))];
    const value = hit.uncapped ?? hit.value;
    const crits: CritMode[] = hit.crit === null ? [p.options.crit ?? "never", p.options.crit === "always" ? "never" : "always"] : [p.options.crit ?? "never"];
    // In the second replay, at the candidate's own statuses (once per target).
    const at = new Map<number, NonNullable<ReturnType<typeof primaryOf>>>();
    const onTarget = (t: number) => {
      if (!second) return p;
      const known = at.get(t);
      if (known) return known;
      const q = primaryOf(c, hit, t) ?? p;
      at.set(t, q);
      return q;
    };
    const fits = (drop: ReadonlySet<string>, t: number) =>
      crits.some((crit) => {
        try {
          const q = onTarget(t);
          const d = landingDamage(c.data, c.target, q.inputs, { ...q.options, crit, modifiers: (q.options.modifiers ?? []).filter((m) => !drop.has(enemyUnit(m, enemy) ?? "")) }, undefined);
          return Math.abs(roundDamage(d.exact) - value) <= 1;
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e;
          return false;
        }
      });
    return { hit, landing: p.landing, frame: p.landing.frame, units: unitsAt(c.replay.stateAt(p.landing.frame), p.landing.frame, keys), fits };
  });
  // The second replay: a new target on an id its landing has in the replay (`mapped`), or each hit on its first-pass
  // target (the replay's target ids: `fixed`), its kit-buff units decided there.
  const first = c.replay.targets?.assignment;
  const a = assignTargets(c.fx, inputs, !first ? {} : SECOND_PASS_TARGETS === "fixed" ? { fixed: new Map([...first.of].map(([h, t]) => [h, t.target])) } : SECOND_PASS_TARGETS === "mapped" ? { ids: "landings" } : {});
  assignments.set(c.replay, a);
  return a;
}

export function readingBasis(c: EngineCheck, hit: LogHit, place: HitPlace): ReadingBasis | { readonly landing: { readonly unknown: string } } {
  const landing = landingOf(c, hit);
  if ("unknown" in landing) return { landing };
  // A status pair that fits only at the logged hit's frame is read there (BuffReplay.statusInputs). In a fight against
  // several targets, without the enemy-side units its target lacks (fightTargets).
  const target = fightTargets(c)?.of.get(hit);
  const landed = atItsTarget(c, landing, (parseReactionEvent(hit.event) ? c.replay.statusInputs?.(hit) : null) ?? landing.inputs, target?.target);
  const inputs = withoutUnits(c, landed, target?.drop ?? new Set());
  const op = hit.operator;
  const { category, own, logMods, engine, judged, unjudgedNames, withLog } = primaryParts(c, c.replay.unjudgedKitBuffs, hit, inputs, place.snapshotOf, combustionTickZones(readingOf(c.replay.assume, "combustion-snapshot-zones")));
  // Where the log doesn't give the crit: the crit the replay read from the log (engine assumption check-crits `replay`:
  // replaycrits.ts, BuffReplay.critSource), else none; the other reading is the assumption.
  const readCrit = hit.crit === null && primaryCritRead(c, hit);
  const crit = hit.crit === null ? (readCrit ? "always" : "never") : hit.crit ? "always" : "never";
  const primary: Reading = { inputs, options: { ...inputs.options, crit, modifiers: withLog(judged, category) } };
  delete (primary.options as { critRoll?: number }).critRoll;

  // The alternatives, by group.
  const groups: Alternative[][] = [];
  const replaceMods = (o: Reading, f: (mods: readonly Modifier[]) => Modifier[]): Reading => ({ ...o, options: { ...o.options, modifiers: f(o.options.modifiers ?? []) } });
  if (hit.crit === null) {
    groups.push([NONE, readCrit
      ? { assumption: { kind: "noCrit", label: `no crit (the replay read a crit: ${c.replay.critSource(hit)})` }, apply: (o) => ({ ...o, options: { ...o.options, crit: "never" } }) }
      : { assumption: { kind: "crit", label: "crit" }, apply: (o) => ({ ...o, options: { ...o.options, crit: "always" } }) }]);
  }
  // Kit buffs the replay isn't sure of at the hit (its instances change within REPLAY_EDGE_MS, or depend on crits the log
  // doesn't give): as the log lists them there (inside the hit, else at its boundary), or off.
  const unsure = [...c.names.defs.keys()].filter((k) => !c.replay.unjudgedKitBuffs.has(k) && c.replay.kitBuffNearChange(hit, k));
  const toggles: Alternative[][] = unsure.flatMap((k): Alternative[][] => {
    const [owner, id] = k.split(":", 2) as [string, string];
    const ofIt = (m: Modifier) => m.kitBuff?.owner === owner && m.kitBuff.id === id;
    const on = judged.some(ofIt);
    const names = new Set(c.names.ofKitBuff.get(k) ?? []);
    const inside = hit.effects.filter((e) => names.has(e.buff));
    const listed = inside.length ? inside : hit.boundaryEffects.filter((e) => names.has(e.buff));
    const why = "the replay isn't sure of it at the hit: it changes within 500 ms, or with crits the log doesn't give";
    const out: Alternative[] = [];
    if (listed.length) out.push({ assumption: { kind: "boundary", label: `${k} as the log lists it (${why})`, buffs: [k] }, apply: (o) => replaceMods(o, (mods) => [...mods.filter((m) => !ofIt(m)), ...loggedEntries(c, listed, names, judged.filter((m) => !ofIt(m)), category)]) });
    if (on) out.push({ assumption: { kind: "boundary", label: `${k} off (${why})`, buffs: [k] }, apply: (o) => replaceMods(o, (mods) => mods.filter((m) => !ofIt(m))) });
    return out.length ? [[NONE, ...out]] : [];
  });
  const edgeToggles = new Set<readonly Alternative[]>(toggles.length <= 4 ? toggles : toggles.length ? [[NONE, ...toggles.flatMap((g) => g.slice(1))]] : []);
  groups.push(...(edgeToggles as Set<Alternative[]>));
  // Stagger starting or ending near the hit.
  if (c.replay.staggerNearChange(hit.t)) {
    groups.push([NONE, { assumption: { kind: "stagger", label: `${inputs.options.staggered ? "not " : ""}Staggered (the replay's Stagger changes within 500 ms of the hit)` }, apply: (o) => ({ ...o, options: { ...o.options, staggered: !o.options.staggered } }) }]);
  }
  // Link stacks the replay can't say.
  const link = castFact(place.castFacts, "link");
  if (inputs.kind === "hit" && (place.kind === "battle" || place.kind === "ultimate") && "unknown" in link) {
    const kind = place.kind;
    groups.push([NONE, ...[0, 1, 2, 3, 4].map((n): Alternative => ({
      assumption: { kind: "link", label: `Link ${n} (the replay can't say: ${link.unknown})`, n },
      apply: (o) => replaceMods(o, (mods) => [...mods.filter((m) => !LINK.test(m.source)), ...(n > 0 ? [{ zone: "multiplicative" as const, value: linkValue(kind, n), source: `Link (${n})` }] : [])]),
    }))]);
  }
  // Buffs the cast consumed, where the replay can't say (another cast near it, layers from before the log): each of the
  // hitter's buffs its cast's kind consumes at 0 up to its maximum layers, valued by the engine (kitBuffModifiers).
  const consumed = castFact(place.castFacts, "consumed");
  const castKind = place.kind;
  if ("unknown" in consumed && inputs.kind === "hit" && castKind) {
    const ofHitter = (effectiveKit(c.data, inputs.build)?.buffs ?? []).filter((b) => b.consumedBy?.includes(castKind));
    for (const def of ofHitter) {
      const mineNow = judged.filter((m) => m.kitBuff?.owner === op && m.kitBuff.id === def.id);
      const layers: { n: number; mods: Modifier[] }[] = [];
      for (let n = 0; n <= 8; n++) {
        let mods: Modifier[];
        try {
          mods = n === 0 ? [] : kitBuffModifiers(c.data, inputs.build, inputs.panel, def.id, n);
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e;
          break; // its values need a fight
        }
        if (n > 0 && (mods.length === 0 || JSON.stringify(mods) === JSON.stringify(layers.at(-1)?.mods))) break; // past its maximum
        layers.push({ n, mods });
      }
      const alts = layers.filter((l) => l.mods.length !== mineNow.length).map((l): Alternative => ({
        assumption: { kind: "unloggedCastBuff", label: `${def.id} ×${l.n} consumed (the replay can't say: ${consumed.unknown})`, buffs: [def.id], n: l.n },
        apply: (o) => replaceMods(o, (mods) => [...mods.filter((m) => !(m.kitBuff?.owner === op && m.kitBuff.id === def.id)), ...l.mods]),
      }));
      if (alts.length) groups.push([NONE, ...alts]);
    }
  }
  if (inputs.kind === "hit") {
    const landed = inputs.hit;
    // The event's other kit hits (a player's timing chooses some: Rossi's perfect combo).
    const others = place.found.filter(([, h]) => h !== landed && h.id !== landed.id);
    if (others.length) groups.push([NONE, ...others.map(([skill, h]): Alternative => ({ assumption: { kind: "kitHit", label: `kit hit ${h.id} (the replay landed ${landed.id})`, buffs: [h.id] }, apply: (o) => ({ ...o, other: { skill, hit: h } }) }))]);
    // The enemy's side of a condition (its inflictions aren't checked against the log's reactions yet): undecided, both ways.
    if (landed.if || landed.extraScale?.length) {
      const free = (o: Reading, assume: boolean): Reading => {
        const strip = (s: DamageOptions["situation"]) => (s ? (({ enemy: _e, ...rest }) => rest)(s) : s);
        return { ...o, options: { ...o.options, situation: strip(o.options.situation) ?? {}, ...(o.options.modifierSituation ? { modifierSituation: strip(o.options.modifierSituation) ?? {} } : {}), assumeUnknown: assume } };
      };
      groups.push([NONE, ...[true, false].map((assume): Alternative => ({ assumption: { kind: "situational", label: `the enemy's side of its conditions taken as ${assume ? "met" : "not met"} (its inflictions aren't checked against the log)` }, apply: (o) => free(o, assume) }))]);
    }
    // A combo's event count the replay can't say.
    const windowCount = castFact(place.castFacts, "windowCount");
    if (JSON.stringify(landed).includes('"eventCount"') && "unknown" in windowCount) {
      groups.push([NONE, ...[1, 2, 3, 4].map((n): Alternative => ({ assumption: { kind: "eventCount", label: `event count ${n} (the replay can't say: ${windowCount.unknown})`, n }, apply: (o) => ({ ...o, options: { ...o.options, situation: { ...o.options.situation, eventCount: n } } }) }))]);
    }
  } else {
    // A reaction's level as the game had it (the replay's arts state isn't checked against the log's reactions yet).
    const level = inputs.reaction.stacks;
    if (inputs.reaction.kind !== "burst") {
      groups.push([NONE, ...[1, 2, 3, 4].filter((n) => n !== level).map((n): Alternative => ({ assumption: { kind: "stacks", label: `level ${n} (the replay's ${level})`, n }, apply: (o) => ({ ...o, inputs: { ...(o.inputs as Extract<LandingInputs, { kind: "status" }>), reaction: { ...inputs.reaction, stacks: n } } }) }))]);
    }
  }
  // Corrosion the log lists (without a value) where the replay has none: levels 1-4 on the log's clock.
  const corrosion = hit.unquantified.find((u) => isCorrosionBuff(u.buff));
  if (corrosion && !engine.some((m) => m.source.startsWith("Corrosion level "))) {
    const ai = c.fx.team.find((b) => b.operator === corrosion.source) ? (teamPanels(c.data, c.fx).panels.get(corrosion.source)?.panel.attrs[87]?.total ?? 0) : 0;
    groups.push([NONE, ...[1, 2, 3, 4].map((n): Alternative => ({ assumption: { kind: "corrosion", label: `Corrosion level ${n} (the replay has none at the hit)`, buffs: [corrosion.buff], n }, apply: (o) => replaceMods(o, (mods) => [...mods, corrosionModifier(n, hit.t - corrosion.since, ai)]) }))]);
  }
  // Log-only buffs starting or ending at the hit (the log can't say whether they applied).
  // (With part of a repeated buff's instances last: several crits at one instant start several layers.)
  const boundary = [...boundarySubsets(own.boundary), ...boundarySubsets(own.boundary, true)].filter((b) => b.label !== null);
  if (boundary.length) groups.push([NONE, ...boundary.map((b): Alternative => ({ assumption: { kind: "boundary", label: b.label as string, buffs: [...new Set(b.effects.map((e) => e.buff))] }, apply: (o) => replaceMods(o, (mods) => [...mods, ...logModifiers(c.data, b.effects, category, c.caps)]) }))]);
  // A layered kit buff the replay can't judge, whose layers the log lists as one entry: at each count up to its maximum.
  for (const g of unjudgedLayered(c, hit, unjudgedNames)) {
    const source = `log buff ${g.buff}`;
    groups.push([NONE, ...Array.from({ length: g.max - 1 }, (_, i): Alternative => ({
      assumption: { kind: "layers", label: `${g.buff} ×${i + 2} layers (the log lists one entry whatever its layers; the replay can't judge ${g.kitBuff})`, buffs: [g.buff], n: i + 2 },
      apply: (o) => replaceMods(o, (mods) => mods.map((m) => (m.source === source ? { ...m, value: m.value * (i + 2) } : m))),
    }))]);
  }

  const logReading = (): Reading => {
    const nonKit = judged.filter((m) => m.kitBuff === undefined);
    const allNames = new Set(c.names.byGameBuff.keys());
    return { inputs, options: { ...primary.options, modifiers: [...nonKit, ...logMods(own.effects, category), ...loggedEntries(c, withoutOwnFood(c.data, c.fx, hit).effects, allNames, nonKit, category)] } };
  };
  return { landing, primary, groups, edgeToggles, judged, category, logReading };
}

/**
 * The game buffs at a hit of kit buffs the replay can't judge (their state is the log's: unjudgedKitBuffs) whose layers
 * run on one timer (BuffData stackingType 8, or 10: each new layer refreshes it), which ZMDLogs lists as one entry at
 * one layer's value whatever the layers: each listed once at the hit, with its most layers (the kit's maxStacks, else
 * the file's). Ember's Pay the Ferric Price (stackingType 10, 3 layers): pending/zmdlogs-04d4…'s hits under its one
 * entry read ×1.023 (her build offset), ×1.085 and ×1.147, a layer's steps; 7e19's finisher ×1.046 and ×1.096.
 */
function unjudgedLayered(c: EngineCheck, hit: LogHit, unjudgedNames: ReadonlySet<string>): { readonly buff: string; readonly kitBuff: string; readonly max: number }[] {
  const out: { buff: string; kitBuff: string; max: number }[] = [];
  const counts = new Map<string, number>();
  for (const e of hit.effects) counts.set(`${e.buff}|${e.zone}|${e.element}`, (counts.get(`${e.buff}|${e.zone}|${e.element}`) ?? 0) + 1);
  for (const buff of new Set(hit.effects.map((e) => e.buff))) {
    if (!unjudgedNames.has(buff) || [...counts].some(([k, n]) => k.startsWith(`${buff}|`) && n !== 1)) continue;
    const st = buffFile(c.data, buff)?.stacking;
    if (st?.type !== 8 && st?.type !== 10) continue;
    const kitBuff = (c.names.byGameBuff.get(buff) ?? []).find((k) => c.replay.unjudgedKitBuffs.has(k));
    if (kitBuff === undefined) continue;
    const own = c.names.defs.get(kitBuff)?.maxStacks;
    const max = typeof own === "number" ? own : (st.maxStacks ?? (st.maxStackCnt > 1 ? st.maxStackCnt : null));
    if (max !== null && max > 1) out.push({ buff, kitBuff, max });
  }
  return out;
}

function castFact<K extends "link" | "windowCount" | "consumed">(facts: ReplayCastFacts | { readonly unknown: string }, key: K): ReplayCastFacts[K] | { readonly unknown: string } {
  return "unknown" in facts ? facts : (facts[key] as Fact<never> as ReplayCastFacts[K]);
}

/**
 * Instances per zone and value of some entries (`zone value` → count): the most of any one element (a buff's modifier
 * the kit writes for several elements is one instance; the log lists such a buff once per element, or once without
 * one); a buff the log lists once whatever its layers (BuffData stackingType 8) counts once.
 */
function instancesOf(entries: readonly { zone: string; element?: string | null; value: number; once?: boolean }[]): Map<string, { zone: string; value: number; n: number }> {
  const per = new Map<string, Map<string, number>>();
  const values: { zone: string; value: number; key: string }[] = [];
  for (const e of entries) {
    let v = values.find((x) => x.zone === e.zone && near(x.value, e.value));
    if (!v) values.push((v = { zone: e.zone, value: e.value, key: `${e.zone} ${+e.value.toFixed(6)}` }));
    const m = per.get(v.key) ?? new Map<string, number>();
    m.set(e.element ?? "", e.once ? 1 : (m.get(e.element ?? "") ?? 0) + 1);
    per.set(v.key, m);
  }
  return new Map(values.map((v) => [v.key, { zone: v.zone, value: v.value, n: Math.max(...(per.get(v.key) as Map<string, number>).values()) }]));
}

/**
 * Where the log's listing and the engine's modifiers at a hit's landing differ (LogDifference): per group of kit buffs
 * sharing a logged name, the engine's entries (its modifiers of those kit buffs acting at the landing: their conditions
 * judged as the pipeline judges them) against the log's entries under their names inside the hit, as instances per
 * zone and value (instancesOf); Stagger (the engine's against the log's buff_common_poise_break_damage_taken_scale).
 * Kit buffs the replay can't judge aren't compared (the log decides them), nor crit zones (ZMDLogs lists none).
 */
export function logDifferences(c: EngineCheck, hit: LogHit, landing: LandedHit & { readonly inputs: LandingInputs }): LogDifference[] {
  const out: LogDifference[] = [];
  const { inputs } = landing;
  const engine = activeModifiers(c.data, inputs.build, inputs.panel, inputs.options).filter((m) => m.kitBuff && !isLog(m) && !c.replay.unjudgedKitBuffs.has(`${m.kitBuff.owner}:${m.kitBuff.id}`));
  // Groups: kit buffs linked by a shared logged name.
  const groups: Set<string>[] = [];
  const keyOf = (m: Modifier) => `${m.kitBuff?.owner}:${m.kitBuff?.id}`;
  const add = (k: string) => {
    const names = c.names.ofKitBuff.get(k) ?? [];
    if (!names.length) return;
    const linked = groups.filter((g) => [...g].some((x) => (c.names.ofKitBuff.get(x) ?? []).some((n) => names.includes(n))));
    const merged = new Set([k, ...linked.flatMap((g) => [...g])]);
    for (const g of linked) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  };
  for (const k of new Set(engine.map(keyOf))) add(k);
  const listedKits = new Set(hit.effects.flatMap((e) => (c.names.byGameBuff.get(e.buff) ?? []).filter((k) => !c.replay.unjudgedKitBuffs.has(k))));
  for (const k of listedKits) if (!groups.some((g) => g.has(k))) add(k);
  for (const g of groups) {
    const names = new Set([...g].flatMap((k) => c.names.ofKitBuff.get(k) ?? []));
    const once = [...names].some((n) => buffFile(c.data, n)?.stacking.type === 8);
    const mine = engine.filter((m) => g.has(keyOf(m)) && m.zone !== "attribute" && m.zone !== "critRate" && m.zone !== "critDamage").map((m) => ({ ...m, once }));
    const logged = hit.effects.filter((e) => names.has(e.buff)).map((e) => ({ ...e, once }));
    const [ei, li] = [instancesOf(mine), instancesOf(logged)];
    const keys = [...new Set([...ei.keys(), ...li.keys()])];
    const engineOnly: string[] = [];
    const logOnlyHere: string[] = [];
    // An entry both sides have, by other counts, says so (round 29, the round-30 team-buffs report point 3: 94e2's
    // "engine [] log [damageTaken 0.096]" was the log's second listing of an entry the replay had once).
    const more = (k: string, mine: number, theirs: number, side: string) => (theirs ? `${k} +${mine - theirs} (${mine}× against ${side} ${theirs}×)` : `${k}${mine > 1 ? ` ×${mine}` : ""}`);
    for (const k of keys) {
      const [a, b] = [ei.get(k)?.n ?? 0, li.get(k)?.n ?? 0];
      if (a > b) engineOnly.push(more(k, a, b, "the log's"));
      if (b > a) logOnlyHere.push(more(k, b, a, "the replay's"));
    }
    if (!engineOnly.length && !logOnlyHere.length) continue;
    const kind = !mine.length ? "log" : !logged.length ? "engine" : "values";
    const totals = (m: ReadonlyMap<string, { zone: string; value: number; n: number }>) => {
      const t = new Map<string, number>();
      for (const x of m.values()) t.set(x.zone, (t.get(x.zone) ?? 0) + x.value * x.n);
      return t;
    };
    const [et, lt] = [totals(ei), totals(li)];
    const same = kind === "values" && [...new Set([...et.keys(), ...lt.keys()])].every((z) => Math.abs((et.get(z) ?? 0) - (lt.get(z) ?? 0)) < 1e-6);
    const decoded = kind === "values" && !same ? decodedValues(c, g, mine, logged, landing.frame) : [];
    out.push({ what: [...g].sort().join(" + "), kind, engine: engineOnly, log: logOnlyHere, ...(same ? { sameTotals: true as const } : {}), ...(decoded.length ? { decoded } : {}) });
  }
  const loggedStagger = hit.effects.some((e) => /poise_break/.test(e.buff));
  const engineStagger = landing.inputs.options.staggered;
  if (loggedStagger !== engineStagger) out.push({ what: "Stagger", kind: engineStagger ? "engine" : "log", engine: engineStagger ? ["Staggered"] : [], log: loggedStagger ? ["buff_common_poise_break_damage_taken_scale"] : [] });
  return out;
}

/** Totals of a fight: damage (all, per operator, per kind) and counts, as the log has them or as the replay simulates them. */
export interface FightTotals {
  readonly damage: number;
  readonly perOperator: Readonly<Record<string, number>>;
  /** By kind: basic, battle, combo, ultimate, status (bursts, reactions, physical statuses, Combustion), none (no skill type). */
  readonly perKind: Readonly<Record<string, number>>;
  readonly hits: number;
  /** Status hits (bursts, reactions, physical statuses, Combustion ticks). */
  readonly statusHits: number;
  /** Hits that crit, of those whose crit is known. */
  readonly critShare: number;
  /** Hits under Stagger (the log's listing; the replay's Stagger). */
  readonly staggeredHits: number;
  /** The last hit's time (ms). */
  readonly lastHitMs: number;
  /**
   * In a fight that ends in a kill: when the damage reached the enemy's HP (ms): the log's last hit, the replay's
   * landing that brought its running total there (null if it never did by the log's kill).
   */
  readonly killMs: number | null;
}

/** Each comparison of the log's totals with the simulation's: the log's value, the simulation's, and the error (simulated / logged − 1). */
export interface TotalsComparison {
  readonly logged: FightTotals;
  readonly simulated: FightTotals;
  /** The fixture's absent landings (LogFixture.absent) the totals left out, and those the replay had none for. */
  readonly absent: { readonly leftOut: number; readonly unmatched: readonly AbsentLanding[] };
  /**
   * The stretches the log has no hit in for ENEMY_AWAY_MS or more (ms; none under enemy-away `counted`), and how many
   * replay landings standing for no logged hit the totals left out inside them.
   */
  readonly away: { readonly windows: readonly { readonly from: number; readonly to: number }[]; readonly leftOut: number };
  /**
   * The replay-only landings the totals left out by their damage alone, their effects kept (totalsLeaveOuts: a reading
   * such as fight-opening `damage`), per reason: how many and their damage at the check's value (landingCheckValue).
   * Empty under the default readings.
   */
  readonly leftOut: readonly { readonly reason: string; readonly landings: number; readonly damage: number }[];
  /**
   * Per recorded burst (Si's Artful Intent), what its operator's simulated total moved by in `simulated.perOperator`
   * (recordedBurstShifts): its teammates' share of the record taken as logged, not as replayed. The team's total and
   * the kinds keep the replay's burst.
   */
  readonly recordedShifts: readonly RecordedShift[];
  /** Per recorded burst the totals counted, its counted value beside the landing's own (`zmdlogs record`). */
  readonly recordedValues: readonly RecordedValue[];
  /**
   * The simulated total's parts: each landing it counted with the damage it counted (`logged`: the logged hit it stands
   * for, absent for a replay-only landing), in frame order (`zmdlogs totals`: a total can move while every logged hit
   * gets closer, by its replay-only side: 458b's Laevatain, two replay-only finisher landings).
   */
  readonly parts: readonly TotalPart[];
  /** Every replay-only landing and log-only hit of the parts, classified by kind (onesided.ts: `zmdlogs totals --kinds`). */
  readonly oneSided: readonly OneSided[];
  /**
   * How the fight's kill was found (round 17, the exposed-totals report point 2: 207f's ×5.7600 Max HP read as a −6.9%
   * over-prediction of Rossi's ultimate final for a while): the log's total is the data's Max HP (`max-hp`), its last
   * hit capped (`capped`: its uncapped value above it), its last life's (`lives`), a stage-scaled Max HP
   * (`stage-scaled`), or no kill (`none`); and the data's Max HP at the enemy's level (null: not in the data).
   */
  readonly kill: { readonly kind: KillKind; readonly maxHp: number | null };
}

/** How a fight's kill was found (TotalsComparison.kill). */
export type KillKind = "max-hp" | "capped" | "lives" | "stage-scaled" | "none";

/** One landing the simulated total counted (TotalsComparison.parts). */
export interface TotalPart {
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  readonly frame: number;
  readonly damage: number;
  readonly logged?: LogHit;
  /**
   * How the totals took its logged hit's crit, where a logged hit's reading counted it (engineReadings' totalsCrit:
   * "expected" a fallback without a logged crit); absent for a part no reading counted (a capped or Fixed DMG hit's
   * landing at the replay's own damage, a landing no logged hit stands for). Round 44 (the round-43-bias report point
   * 3: each reader joined it back by logged hit).
   */
  readonly totalsCrit?: TotalsCrit;
  /** The landing's target in a fight read per target (LandedHit.target; `zmdlogs totals --parts`). */
  readonly target?: number;
  /**
   * A part of a landing the totals count more than once: on each other target its logged hits are on (a fight read per
   * target: fightTargets), or a recorded burst logged again on another target (recordedTwins); every part of such a
   * landing is marked (round 44); bias.ts operatorBias leaves these out as `twin` (round 45).
   */
  readonly twin?: true;
  /** Its logged hit's verdict (logcheck.ts verdictCount), set by engineReport from the check's verdicts (round 46). */
  readonly verdict?: VerdictCount;
  /**
   * Its logged hit matched only as its event's other kit hit (a `kitHit` assumption: the reading valued another kit hit
   * of the key at this landing; round 46, the round-45-bias report point 3: 99fb's Purrchena, logged 2,752 counted at
   * 229), set by engineReport; bias.ts counts these (OperatorBias.otherKitHit) without leaving them out.
   */
  readonly otherKitHit?: true;
}

/** One recorded burst's move in its operator's simulated total (TotalsComparison.recordedShifts). */
export interface RecordedShift {
  readonly operator: string;
  /** The logged burst's time (ms). */
  readonly t: number;
  /** rate × (teammates' logged hits in the log's record − their landings in the replay's record). */
  readonly amount: number;
}

/**
 * A recorded burst (Si's Artful Intent: Fixed DMG of rate × every hit on the target while it lasted) in the replay
 * carries every teammate's replay error into its operator's total (489c, 9a80: Rossi's replayed hits short of the
 * log's). For the per-operator totals its operator is charged only for its own share: the teammates' share of its
 * record is the log's (the log's window as the hit's verdict reads it, its reading nearest the logged burst:
 * recordedburst.ts), its own the replay's (as the totals value its record's landings: recordedBurstRuns). Not for a
 * capped (killing) burst, nor where the replay's record can't be told from its landings (replayRecordRun).
 */
function recordedBurstShifts(runs: ReadonlyMap<LandedHit, RecordedBurstRun>, counted: ReadonlySet<LandedHit>, valued: ReadonlyMap<LandedHit, number>): RecordedShift[] {
  const out: RecordedShift[] = [];
  for (const [l, run] of runs) {
    if (!counted.has(l) || !run.reading) continue;
    const replayed: Record<string, number> = {};
    for (const x of run.landings) replayed[x.operator] = (replayed[x.operator] ?? 0) + (valued.get(x) ?? 0);
    let amount = 0;
    for (const op of new Set([...Object.keys(run.reading.byOperator), ...Object.keys(replayed)])) if (op !== run.operator) amount += run.rate * ((run.reading.byOperator[op] ?? 0) - (replayed[op] ?? 0));
    out.push({ operator: run.operator, t: run.t, amount });
  }
  return out;
}

/** A recorded burst's landing in the replay with its record (recordedBurstRuns): a logged one's, or a replay-only one's in a fight read per target. */
interface RecordedBurstRun {
  /** The logged burst, or none: a replay-only burst. */
  readonly hit?: LogHit;
  readonly operator: string;
  /** The logged burst's ms, else the landing's. */
  readonly t: number;
  readonly rate: number;
  /** The replay's landings its record holds (replayRecordRun). */
  readonly landings: readonly LandedHit[];
  /** The log's reading of its record nearest the logged burst (recordedburst.ts), if one. */
  readonly reading?: RecordedBurstReading;
}

/**
 * Every logged recorded burst's landing (Si's Artful Intent, not a capped one) with the run of the replay's landings
 * its record holds. The totals value such a landing at rate × what those landings dealt as the totals count them
 * (round 38, stages: the replay's record sums its own damage, which has neither the fixture's stage factors nor the
 * log-only buffs the check reads; 8915's 27.11 s burst, recorded from hits at ×0.5 under Hard 18's shield, read 81,675
 * against the log's 39,395, and Si's three bursts there put the fight +4.1% over; 94e2's 95.53 s burst missed Ruan
 * Yi's ×1.5 weakness on its last 8 s of hits).
 */
function recordedBurstRuns(c: EngineCheck): Map<LandedHit, RecordedBurstRun> {
  const { data, fx } = c;
  const team = teamPanels(data, fx);
  const out = new Map<LandedHit, RecordedBurstRun>();
  // Round 39: in a fight read per target, a record holds only what its carriers took (targets.ts onRecordCarriers), a
  // replay-only burst's too (7b54's 25.77 s, its mark on a shielded slug).
  const perTarget = readsTargets(fx, c.replay.assume) && c.replay.targets !== undefined;
  let carriers: BuffCarrier[] | null = null;
  const onCarriers = (l: LandedHit, landings: readonly LandedHit[], from: number): readonly LandedHit[] => {
    if (!perTarget) return landings;
    carriers ??= enemyBuffCarriers(c.replay);
    const mark = carriers.filter((x) => x.buff.startsWith(`${l.operator}:`) && x.appliedAt <= l.frame && x.landing && c.names.defs.get(x.buff)?.records).sort((x, y) => Math.abs(x.appliedAt - from) - Math.abs(y.appliedAt - from))[0];
    return mark ? onRecordCarriers(landings, mark.targets, c.replay.deaths.map((d) => ({ frame: d.frame, ...(d.death.target !== undefined ? { target: d.death.target } : {}) }))) : landings;
  };
  const logged = new Set<LandedHit>();
  // Each recorded burst's kit hit, `operator|skillId|hitId` (a replay-only one's landing may carry no inputs).
  const bursts = new Set<string>();
  for (const b of fx.team) {
    const kit = effectiveKit(data, b);
    for (const e of kitHitEntries(kit)) if (isRecordedBurst(e.hit)) bursts.add(`${b.operator}|${e.skillId}|${e.hit.id}`);
    const events = new Set(kit ? kitHitEntries(kit).filter((e) => isRecordedBurst(e.hit)).flatMap((e) => e.hit.events) : []);
    for (const h of fx.hits) {
      if (h.operator !== b.operator || !events.has(h.event)) continue;
      const l = c.replay.landing(h);
      if (!("unknown" in l)) logged.add(l);
      if (h.uncapped !== undefined) continue;
      const member = team.at(h.operator, h.t);
      if ("unknown" in l || !member || out.has(l)) continue;
      const burst = recordedBurst(data, fx, member, h);
      if ("unknown" in burst) continue;
      const reading = [...burst.readings].sort((x, y) => Math.abs(x.predicted - h.value) - Math.abs(y.predicted - h.value))[0];
      const start = c.replay.landing(burst.start);
      if ("unknown" in start) continue;
      const run = replayRecordRun(c.replay.hits, l, burst.rate, start.frame);
      if (!run) continue;
      out.set(l, { hit: h, operator: h.operator, t: h.t, rate: burst.rate, landings: onCarriers(l, run.landings, start.frame), ...(reading ? { reading } : {}) });
    }
  }
  if (!perTarget) return out;
  for (const l of c.replay.hits) {
    if (logged.has(l) || out.has(l) || !bursts.has(`${l.operator}|${l.skillId}|${l.hitId}`)) continue;
    // Its recording buff: the instance whose end fired it (TriggerFiring.fromBuff, round 40), else the owner's latest
    // instance applied before it; its rate as the replay last had it.
    carriers ??= enemyBuffCarriers(c.replay);
    const from = l.fired?.fromBuff;
    const mark = from ? carriers.find((x) => x.buff === from.buff && x.appliedAt === from.appliedAt) : carriers.filter((x) => x.buff.startsWith(`${l.operator}:`) && x.appliedAt <= l.frame && c.names.defs.get(x.buff)?.records).sort((x, y) => y.appliedAt - x.appliedAt)[0];
    const rec = mark ? c.replay.stateAt(Math.min(l.frame, mark.expiresAt) - 1)?.buffs.find((b) => `${b.owner}:${b.id}` === mark.buff && b.appliedAt === mark.appliedAt) : undefined;
    if (!mark || !rec?.records) continue;
    const run = replayRecordRun(c.replay.hits, l, rec.records.rate, mark.appliedAt);
    if (run) out.set(l, { operator: l.operator, t: (l.frame * 1000) / FPS, rate: rec.records.rate, landings: onCarriers(l, run.landings, mark.appliedAt) });
  }
  return out;
}

/**
 * The check's value of a landing no logged hit's reading values (round 36 of the friction rounds, the round-38-stages
 * report point 1): its damage path again with expected crits and the fixture's stage factors (stageModifiers), which the
 * engine never sees; without inputs the replay's own value. A landing has two values: `LandedHit.exact`, the engine's
 * (what its timeline's records sum: a recorded burst, an HP threshold), and this one, the check's. Whatever the log
 * check derives from damage reads this one (or a matched hit's reading), never `exact`: tests/landing-value-readers.test.ts
 * lists every reader of `exact` in packages/logs and the CLI with why the engine's value is right there.
 */
export function landingCheckValue(c: Pick<EngineCheck, "data" | "fx" | "target">, l: LandedHit): number {
  if (!l.inputs) return l.exact;
  return landingDamage(c.data, c.target, l.inputs, { ...l.inputs.options, crit: "expected", modifiers: [...(l.inputs.options.modifiers ?? []), ...stageModifiers(c.fx, (l.frame * 1000) / 30)] }).exact;
}

/** One recorded burst's two values in the totals (TotalsComparison.recordedValues): what the totals count, the landing's own. */
export interface RecordedValue {
  readonly operator: string;
  /** The logged burst's time (ms). */
  readonly t: number;
  /** rate × its record's landings as the totals count them (landingCheckValue, a matched hit's reading). */
  readonly counted: number;
  /** The replay landing's own value (`LandedHit.exact`: its record's landings at the engine's values). */
  readonly own: number;
}

/** How near its `t` an absent landing (LogFixture.absent) is looked for. */
const ABSENT_MS = 1000;

/** The kind a logged hit or a replay landing counts under (FightTotals.perKind). */
function kindOf(data: GameData, fx: LogFixture, operator: string, skillId: string, event?: string): string {
  if (event ? parseReactionEvent(event) : skillId.startsWith("reaction:")) return "status";
  const build = fx.team.find((b) => b.operator === operator);
  const kit = build ? effectiveKit(data, build) : undefined;
  if (event) {
    const s = kit?.skills.find((x) => x.hits.some((h) => h.events.includes(event)));
    if (s) return s.hits.find((h) => h.events.includes(event))?.damageType ?? s.kind;
    const t = kit?.triggers.flatMap((tr) => tr.do).find((a) => a.kind === "hits" && a.hits.some((h) => h.events.includes(event)));
    return t && t.kind === "hits" ? (t.hits.find((h) => h.events.includes(event))?.damageType ?? "none") : "uncovered";
  }
  const s = kit?.skills.find((x) => x.skillId === skillId);
  return s?.kind ?? "none";
}

/**
 * The fight's totals as the log has them and as the simulation of the logged casts has them (the replay's landings,
 * its own too: hits the log doesn't show count, logged hits it doesn't land don't): each landing matched to a logged
 * hit at the engine's primary reading (its crit and log-only effects: engineReadings), the others at the replay's own
 * damage with expected crits.
 */
export function fightTotals(c: EngineCheck, primary: TotalsPrimary): TotalsComparison {
  const { data, fx } = c;
  const ctx = totalsContext(c, primary);
  const decided = countedLandings(ctx);
  const summed = sumLandings(ctx, decided);
  const rows = oneSidedRows(data, fx, c.replay, summed.countedLandings, ctx.away, decided.uncounted, killGaps(fx), c.names);
  // totals-whiffs `left-out`: the replay-only landings the counted set reads as whiffs (whiffsLeftOut) are left out of
  // the decisions again (countedLandings with them, then the sum), their rows kept beside its own as left out
  // (OneSided.leftOut), so the whiff views still show them. Round 50 (the round-49-missed-hits report point 1): only
  // the decisions and the sum run again, not the context.
  if (ctx.leavesWhiffs) {
    const found = whiffsLeftOut(c.replay, rows, summed.countedLandings);
    if (found.size) {
      const again = countedLandings(ctx, found);
      const resummed = sumLandings(ctx, again);
      const rowsAgain = oneSidedRows(data, fx, c.replay, resummed.countedLandings, ctx.away, again.uncounted, killGaps(fx), c.names);
      const oneSided = [...rowsAgain.map((x) => x.row), ...rows.filter((x) => x.landing && found.has(x.landing)).map((x) => ({ ...x.row, leftOut: "whiff" as const }))];
      return totalsOf(ctx, again, resummed, oneSided);
    }
  }
  return totalsOf(ctx, decided, summed, rows.map((x) => x.row));
}

/** fightTotals' reading of each logged hit: its landing, its predicted damage and the crit the totals give it. */
type TotalsPrimary = ReadonlyMap<LogHit, { readonly landing: LandedHit; readonly predicted: number; readonly totalsCrit?: TotalsCrit }>;

/** The fight-wide facts fightTotals' decisions and sum read: computed once, whatever landings a leave-out takes. */
function totalsContext(c: EngineCheck, primary: TotalsPrimary) {
  const { data, fx } = c;
  const add = (o: Record<string, number>, k: string, v: number) => (o[k] = (o[k] ?? 0) + v);
  const logged = { damage: 0, perOperator: {} as Record<string, number>, perKind: {} as Record<string, number>, hits: 0, statusHits: 0, crits: 0, known: 0, staggered: 0, last: 0 };
  for (const h of fx.hits) {
    logged.damage += h.value;
    add(logged.perOperator, h.operator, h.value);
    add(logged.perKind, kindOf(data, fx, h.operator, "", h.event), h.value);
    logged.hits++;
    if (parseReactionEvent(h.event)) logged.statusHits++;
    if (h.crit !== null) {
      logged.known++;
      if (h.crit) logged.crits++;
    }
    if (h.effects.some((e) => /poise_break/.test(e.buff))) logged.staggered++;
    logged.last = Math.max(logged.last, h.t);
  }
  const matched = new Map([...primary].map(([h, p]) => [p.landing, { hit: h, predicted: p.predicted }]));
  // In a fight read per target (fightTargets), a landing stands for one logged hit on each target it reached: those
  // on other targets than the matched one's count it again, each at its own reading (9c6e's second Wanderer), whether
  // or not that hit's value fits its target's state (several-targets `targets`, round 37: the twins log-only under
  // `targets-gated` were real landings on a second target whose state the replay's one enemy doesn't hold, aff7
  // 22.47 s, 9c6e 94.32 s; the wrong pairing that gated them in round 20, 7b54 15.80 s, Si's combo final paired with
  // two slugs' slashes, is gone). Under `targets-gated` only where it fits (`fits`), or it killed (below).
  // A twin that killed its target counts whatever its state's fit, at no more than its capped value (the count below:
  // the least of its reading and the logged value): the target had that much left and the landing took it, so a state
  // the assignment got wrong moves nothing but the cap, and a wrong pairing counts no more than the log has (round 37:
  // f574 20.70 s, Chen Qianyu's battle skill on three slugs, 37,294 and two kills of 43,285 and 45,286 uncapped capped
  // at 17,210 and 11,406, against a reading of 35,698; 7b54 48.06 s, Si's combo final killing two slugs at one state a
  // crit apart, 88,488 and 132,733 uncapped, ×1.33 over the reading; until round 37 only a kill of the matched hit's
  // uncapped value and crit counted: 9c6e 79.85 s, Typhoeus's burst, 412,733 uncapped, 143,320 and 33,858).
  const killedThere = (a: LogHit) => a.uncapped !== undefined && a.uncapped !== null && a.uncapped > a.value;
  const targets = fightTargets(c);
  const onOthers = new Map<LandedHit, { hit: LogHit; predicted: number }[]>();
  if (targets && landingPerTarget(fx, c.replay.assume)) {
    const ungated = landingPerTargetUngated(fx, c.replay.assume);
    for (const [h, p] of primary) {
      const first = matched.get(p.landing);
      const seen = [first, ...(onOthers.get(p.landing) ?? [])].map((x) => (x ? targets.of.get(x.hit)?.target : undefined));
      if (first && first.hit !== h && (ungated || targets.of.get(h)?.how === "fits" || killedThere(h)) && !seen.includes(targets.of.get(h)?.target)) onOthers.set(p.landing, [...(onOthers.get(p.landing) ?? []), { hit: h, predicted: p.predicted }]);
    }
  }
  // Landings of logged hits without a reading (Fixed DMG: Si's Artful Intent burst) are still that hit's: a hit the log
  // capped at the enemy's remaining HP caps the landing's damage too (bdf223db8e49's killing burst, 284,900 of 530,319).
  const cappedHit = new Map<LandedHit, LogHit>();
  for (const h of fx.hits) {
    if (h.uncapped === undefined || primary.has(h)) continue;
    const l = c.replay.landing(h);
    if (!("unknown" in l)) cappedHit.set(l, h);
  }
  // The other landings of logged hits without a reading (Si's bursts, Fixed DMG) count at the replay's own damage, as
  // that hit's part (TotalPart.logged): 0c14's burst at 40.33 s was a replay-only landing beside a log-only hit.
  // One logged again on another target (landingpairs.ts recordedTwins: 63398339803e 19.91 s, Si's Inksoul burst on two
  // slugs) counts there too, in a fight whose landings count per target.
  const fixedHit = new Map<LandedHit, LogHit>();
  const fixedAgain = new Map<LandedHit, LogHit[]>();
  for (const h of fx.hits) {
    if (primary.has(h) || h.uncapped !== undefined) continue;
    const l = c.replay.landing(h);
    if ("unknown" in l || !l.fixed || matched.has(l)) continue;
    if (fixedHit.has(l)) fixedAgain.set(l, [...(fixedAgain.get(l) ?? []), h]);
    else fixedHit.set(l, h);
  }
  const fixedPerTarget = targets !== null && targets !== undefined && landingPerTarget(fx, c.replay.assume);
  // The log's damage ends at its last hit, the kill's too when the fight ends in one (the log's total is the enemy's
  // HP): the replay's damage is summed to that moment as well, past its own HP if it gets there sooner, so both totals
  // and each operator's cover the same span (b7b3: capping the replay at Rhodagn's 2.29M stopped it at 17.0 s, 1 s
  // before the log's kill, and put Arcane's last second on the log's side only). When the replay reaches the HP is
  // the time to kill (killMs).
  const end = (fx.hits.reduce((m, h) => Math.max(m, h.t), 0) * 30) / 1000 + 1;
  const hp = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  // A kill: the log's total is the data's HP, or its last hit is capped at the enemy's remaining HP (the stages scale
  // the data's HP: tower016 ×5.5, tower015 ×7.6, Si's phases ×2; 4360's four returning lances after the kill counted,
  // +6.5% of the fight, while the last hit was capped), the log's total then being the HP.
  const lastCapped = fx.hits.some((h) => h.t === logged.last && h.uncapped !== undefined && h.uncapped > h.value);
  const killKind: KillKind = hp !== undefined && hp > 0 && Math.abs(logged.damage - hp) <= 0.005 * hp ? "max-hp" : lastCapped ? "capped" : lastLifeKilled(data, fx) ? "lives" : stageScaledKill(data, fx) ? "stage-scaled" : "none";
  const kill = killKind === "max-hp" ? (hp as number) : killKind !== "none" ? logged.damage : null;
  // Landings the log can't have (the fixture's `absent`, judged by hand): each the nearest of its operator's skill and hit.
  const absent = new Set<LandedHit>();
  const unmatched: AbsentLanding[] = [];
  for (const a of fx.absent ?? []) {
    const near = c.replay.hits
      .filter((l) => !absent.has(l) && l.operator === a.operator && l.skillId === a.skillId && l.hitId === a.hitId && Math.abs((l.frame * 1000) / 30 - a.t) <= ABSENT_MS)
      .sort((x, y) => Math.abs((x.frame * 1000) / 30 - a.t) - Math.abs((y.frame * 1000) / 30 - a.t))[0];
    if (near) absent.add(near);
    else unmatched.push(a);
  }
  // A fight that ends in a kill: its last logged hits are capped at the enemy's remaining HP, whether or not the log
  // gives the uncapped value (a27b's killing Crush, 161,507 of a predicted 332,879).
  const killing = new Set(kill === null ? [] : fx.hits.filter((h) => h.t === logged.last));
  const away = awayLeftOutOfTotals(readingOf(c.replay.assume, "enemy-away")) ? awayWindows(fx) : [];
  // Under `absent` up to the stretch's ends, as the replay's enemy is away (enemyAwaySpans): a landing there no logged
  // hit stands for is one the replay didn't hold back (an Arts Burst, a status's tick: 4a64's Nature burst at 29.30 s).
  const awayEdge = readingOf(c.replay.assume, "enemy-away") === "absent" ? 0 : AWAY_EDGE_MS;
  // In a fight read per target, a kill gap with targets left (targets.ts gapsWithTargetsLeft) too, KILL_EDGE_MS inside
  // its ends: the replay's enemy stays there for the debuffs its landings apply, but no landing of it dealt damage.
  const keptGaps = keepsKillGaps(fx, c.replay.assume) ? gapsWithTargetsLeft(fx, killGaps(fx), c.replay.targets?.assignment) : [];
  // Against number-shielded targets, the landings the replay put on a shielded one are left out (shielded-targets).
  const shielded = shieldedTargets(fx, c.replay.assume) !== null;
  // Before the fight opens (replay assumption fight-opening `absent`): no landing there dealt damage.
  const opening = openingAway(fx, readingOf(c.replay.assume, "fight-opening"));
  // Damage-only leave-outs (totalsLeaveOuts): the replay keeps these landings' effects; the totals drop their damage.
  // Beside them the whiffs totals-whiffs `left-out` takes (whiffsLeftOut, fightTotals): single landings, no span.
  const leaveOuts = totalsLeaveOuts(fx, c.replay.assume);
  const leavesWhiffs = readingOf(c.replay.assume, "totals-whiffs") === "left-out";
  const isAway = (frame: number) =>
    (opening !== null && frame <= opening.to) ||
    away.some((w) => (awayEdge === 0 ? frame > Math.round((w.from * 30) / 1000) && frame < Math.round((w.to * 30) / 1000) : (frame * 1000) / 30 > w.from + awayEdge && (frame * 1000) / 30 < w.to - awayEdge)) ||
    keptGaps.some((w) => (frame * 1000) / 30 > w.from + KILL_EDGE_MS && (frame * 1000) / 30 < w.to - KILL_EDGE_MS);
  // With the replay's enemy away too (enemy-away `absent`), the frames the enemy leaves at: each stretch's first hit's,
  // and LEAVING_EDGE_MS before it, where the replay's frames don't decide whether a landing came before the leaving
  // hit or after it (round 53: 3aa6 45.53 s, Zhuang Fangyi's ninth Empyrean strike a frame before the Si boss's
  // life-ending hits at 45.568 s, which the replay lands on their frame).
  const leaving = new Set(
    readingOf(c.replay.assume, "enemy-away") === "absent"
      ? away.flatMap((w) => {
          const to = Math.round((w.from * 30) / 1000);
          const from = Math.round(((w.from - LEAVING_EDGE_MS) * 30) / 1000);
          return Array.from({ length: to - from + 1 }, (_, i) => from + i);
        })
      : [],
  );
  // The killing blow's frame: the log's, or the replay's landing of a killing hit if sooner (4360: the battle skill's
  // twelve returning lances land in one frame at 119.20 s, the log's eight before the kill end at 119.235 s).
  const killFrame = Math.min(
    Math.round((logged.last * 30) / 1000),
    ...[...killing].flatMap((h) => {
      const l = c.replay.landing(h);
      return "unknown" in l ? [] : [l.frame];
    }),
  );
  // An enemy born with a number shield (EnemyData.openingShield, round 38: Gloomwald's Rage, 3 to 5 stacks): every hit
  // deals 0 until its count reaches 0, the last stack's hit too, and the log records no hit of 0, so its first hit
  // is the latest the shield can have broken. The count's own end isn't in the log (a stack per cast whose hit reaches
  // it, and per Final Strike of the controlled operator, whose basic attacks are unlogged when they deal 0): the
  // replay's landings before the first logged hit dealt 0 (their effects did apply: 489c's Jade Vessel listed from
  // 3.06 s, 2.9 s before its first hit). The six development logs' casts before it never exceed the stacks
  // (scripts/probes/stages/bigents-opening.ts).
  const shieldedUntil = data.enemies[fx.enemy.id]?.openingShield && fx.hits.length ? Math.round((Math.min(...fx.hits.map((h) => h.t)) * 30) / 1000) : null;
  return { c, primary, logged, matched, onOthers, cappedHit, fixedHit, fixedAgain, fixedPerTarget, end, hp, killKind, kill, absent, unmatched, killing, away, shielded, leaveOuts, leavesWhiffs, isAway, leaving, killFrame, shieldedUntil };
}

type TotalsContext = ReturnType<typeof totalsContext>;

/** Whether a logged hit counts no more than its logged value: the log says the enemy had less HP left, or the hit ended the fight. */
const isCapped = ({ killing }: TotalsContext, hit: LogHit) => hit.uncapped !== undefined || killing.has(hit);

/** Why a landing no logged hit stands for deals no damage at a frame, whichever it is (`fixed`: a logged hit of a fixed value does stand for it); null: it does. */
function leftOutAt({ end, shieldedUntil, isAway, leaveOuts, leaving, kill, killFrame }: TotalsContext, frame: number, fixed = false): { readonly why: string; readonly tallied?: true } | null {
  if (frame > end) return { why: "past the log's end" };
  if (shieldedUntil !== null && frame < shieldedUntil) return { why: "shielded" };
  if (isAway(frame)) return { why: "away" };
  const span = leaveOuts.find((w) => frame >= w.from && frame <= w.to);
  if (span) return { why: span.reason, tallied: true };
  // The enemy leaves with an away stretch's first logged hit (its last before the stretch): a landing no logged hit
  // stands for at that hit's frame found no one, as one after a kill (pending/zmdlogs-4a64e58e75ad.json 29.15 s, Si's
  // first life's end: Rossi's ultimate slash2, whose Seething Blood extra at the slash's ms every other slash2 has).
  if (!fixed && leaving.has(frame)) return { why: "away" };
  // A fight that ends in a kill has no HP left for a landing no logged hit stands for at the killing blow's frame or
  // after it (4360447193ac: Avywenna's four returning lances at the kill's 119.20 s, 0.29M, 6.5% of the fight).
  if (!fixed && kill !== null && frame >= killFrame) return { why: "after the kill" };
  return null;
}

/** fightTotals' rules by themselves, for another engine's landings of the same fight (packages/cli/src/corecheck.ts). */
export function totalsRules(c: EngineCheck): { readonly isCapped: (hit: LogHit) => boolean; readonly leftOutAt: (frame: number) => string | null } {
  const ctx = totalsContext(c, new Map());
  return { isCapped: (hit) => isCapped(ctx, hit), leftOutAt: (frame) => leftOutAt(ctx, frame)?.why ?? null };
}

/** fightTotals' decisions: the landings that count, in frame order, and why each other one doesn't. */
interface TotalsDecisions {
  readonly counted: readonly LandedHit[];
  readonly uncounted: ReadonlyMap<LandedHit, string>;
  readonly leftOut: readonly { readonly reason: string; readonly landings: number; readonly damage: number }[];
  readonly awayLeftOut: number;
}

/**
 * Which of the replay's landings count in the totals (TotalsDecisions): away, absent, shielded, past the log's end or
 * the kill, a damage-only leave-out (totalsLeaveOuts; `whiffs`: the landings totals-whiffs `left-out` takes, found
 * from a first decision's one-sided rows). No valuation: a per-hit leave-out reruns only this and the sum.
 */
function countedLandings(ctx: TotalsContext, whiffs?: ReadonlySet<LandedHit>): TotalsDecisions {
  const { c, matched, cappedHit, fixedHit, absent, end, shielded } = ctx;
  const counted: LandedHit[] = [];
  const uncounted = new Map<LandedHit, string>();
  const leftOut = new Map<string, { reason: string; landings: number; damage: number }>();
  let awayLeftOut = 0;
  for (const l of [...c.replay.hits].sort((a, b) => a.frame - b.frame)) {
    const m = matched.get(l);
    const capped = cappedHit.get(l);
    // A landing of a logged hit counts wherever the replay put it; others only up to the log's end (a27b: the
    // killing blow landed 65 ms after the log's).
    if ((l.frame > end && !m && !capped) || absent.has(l)) {
      uncounted.set(l, absent.has(l) ? "absent" : "past the log's end");
      continue;
    }
    // A press the log shows no hit of, made from its listing (BuffReplay.inferred): its own landings dealt nothing.
    if (!m && !capped && l.cast !== undefined && c.replay.inferred.has(l.cast)) {
      uncounted.set(l, "absent");
      continue;
    }
    // A landing on a shielded target (replay assumption shielded-targets: targets.ts shieldedLandings), or a status of
    // that target's: it dealt 0, which the log doesn't record.
    if (!m && !capped && shielded && l.target === SHIELDED_TARGET) {
      uncounted.set(l, "shielded");
      continue;
    }
    // Where and when it lands first, then a whiff the first decision found (whiffsLeftOut, fightTotals).
    const leave = m || capped ? null : (leftOutAt(ctx, l.frame, fixedHit.has(l)) ?? (whiffs?.has(l) ? { why: "whiff", tallied: true } : null));
    if (leave) {
      if (leave.why === "away") awayLeftOut++;
      if (leave.tallied) {
        const tally = leftOut.get(leave.why) ?? { reason: leave.why, landings: 0, damage: 0 };
        leftOut.set(leave.why, tally);
        tally.landings++;
        tally.damage += landingCheckValue(c, l);
      }
      uncounted.set(l, leave.why);
      continue;
    }
    counted.push(l);
  }
  return { counted, uncounted, leftOut: [...leftOut.values()], awayLeftOut };
}

/** The counted landings valued (a matched reading, a recorded burst's run, a cap) and summed into the simulated totals. */
function sumLandings(ctx: TotalsContext, decided: TotalsDecisions) {
  const { c, primary, matched, cappedHit, fixedHit, fixedAgain, fixedPerTarget, onOthers, end, kill } = ctx;
  const { data, fx } = c;
  const add = (o: Record<string, number>, k: string, v: number) => (o[k] = (o[k] ?? 0) + v);
  const sim = { damage: 0, perOperator: {} as Record<string, number>, perKind: {} as Record<string, number>, hits: 0, statusHits: 0, crits: 0, known: 0, staggered: 0, last: 0 };
  let simKill: number | null = null;
  const counted = new Set<LandedHit>();
  const parts: TotalPart[] = [];
  const countedLandings: CountedLanding[] = [];
  // A recorded burst counts what its record's landings dealt as counted here (recordedBurstRuns), each landing's first count.
  const runs = recordedBurstRuns(c);
  const valued = new Map<LandedHit, number>();
  const recordedValues: RecordedValue[] = [];
  for (const l of decided.counted) {
    const m = matched.get(l);
    const capped = cappedHit.get(l);
    let damage: number;
    if (m) damage = Math.min(m.predicted, isCapped(ctx, m.hit) ? m.hit.value : Infinity);
    else damage = landingCheckValue(c, l);
    const run = runs.get(l);
    if (run) damage = run.rate * run.landings.reduce((s, x) => s + (valued.get(x) ?? 0), 0);
    if (capped) damage = Math.min(damage, capped.value);
    if (run?.hit && !valued.has(l)) recordedValues.push({ operator: run.operator, t: run.t, counted: damage, own: l.exact });
    counted.add(l);
    if (!valued.has(l)) valued.set(l, damage);
    // `read`: a logged hit's reading counted it (its crit is the sim's too).
    const count = (damage: number, of: LogHit | undefined, read: LogHit | undefined) => {
      const crit = read ? primary.get(read)?.totalsCrit : undefined;
      parts.push({ operator: l.operator, skillId: l.skillId, hitId: l.hitId, frame: l.frame, damage, ...(of ? { logged: of } : {}), ...(crit !== undefined ? { totalsCrit: crit } : {}), ...(l.target !== undefined ? { target: l.target } : {}) });
      countedLandings.push({ landing: l, damage, ...(of ? { logged: of } : {}) });
      sim.damage += damage;
      if (kill !== null && simKill === null && sim.damage >= kill) simKill = (l.frame * 1000) / 30;
      add(sim.perOperator, l.operator, damage);
      add(sim.perKind, l.skillId.startsWith("reaction:") ? "status" : l.inputs?.kind === "hit" ? l.inputs.hit.damageType : kindOf(data, fx, l.operator, l.skillId), damage);
      sim.hits++;
      if (l.skillId.startsWith("reaction:")) sim.statusHits++;
      if (read && read.crit !== null) {
        sim.known++;
        if (read.crit) sim.crits++;
      }
      if (l.inputs?.options.staggered) sim.staggered++;
      if (l.frame <= end) sim.last = Math.max(sim.last, (l.frame * 1000) / 30);
    };
    const first = parts.length;
    count(damage, m?.hit ?? capped ?? fixedHit.get(l), m?.hit);
    for (const o of !m && !capped && fixedPerTarget ? (fixedAgain.get(l) ?? []) : []) count(damage, o, undefined);
    // The same landing on the other targets its logged hits are on (fightTargets).
    for (const o of m ? (onOthers.get(l) ?? []) : []) count(Math.min(o.predicted, isCapped(ctx, o.hit) ? o.hit.value : Infinity), o.hit, o.hit);
    // A landing counted more than once (on the other targets its logged hits are on, or a recorded burst logged again
    // on another target): each of its parts is a twin (TotalPart.twin).
    if (parts.length - first > 1) for (let i = first; i < parts.length; i++) parts[i] = { ...(parts[i] as TotalPart), twin: true };
  }
  const recordedShifts = recordedBurstShifts(runs, counted, valued);
  for (const s of recordedShifts) add(sim.perOperator, s.operator, s.amount);
  return { sim, simKill: simKill as number | null, parts, countedLandings, recordedShifts, recordedValues };
}

/** fightTotals' result from its context, decisions and sum. */
function totalsOf(ctx: TotalsContext, decided: TotalsDecisions, summed: ReturnType<typeof sumLandings>, oneSided: OneSided[]): TotalsComparison {
  const { logged, kill, absent, unmatched, away, killKind, hp } = ctx;
  const totals = (x: typeof logged, killMs: number | null): FightTotals => ({
    damage: x.damage, perOperator: x.perOperator, perKind: x.perKind, hits: x.hits, statusHits: x.statusHits, critShare: x.known ? x.crits / x.known : 0, staggeredHits: x.staggered, lastHitMs: x.last, killMs,
  });
  const { sim, simKill, parts, recordedShifts, recordedValues } = summed;
  return { logged: totals(logged, kill !== null ? logged.last : null), simulated: totals(sim, simKill), absent: { leftOut: absent.size, unmatched }, away: { windows: away, leftOut: decided.awayLeftOut }, leftOut: [...decided.leftOut], recordedShifts, recordedValues, parts, oneSided, kill: { kind: killKind, maxHp: hp !== undefined && hp > 0 ? hp : null } };
}
/** How far inside such a stretch a replay landing must be to be left out (a hit at its edge may be a logged one's twin). */
const AWAY_EDGE_MS = 300;

/**
 * The stretches after a logged kill (ms): from a logged ms with a hit capped at the HP left (`uncapped` above its value)
 * before the fight's last hit to the next logged hit, however short (engine assumption kill-gaps). The enemy (a life, a
 * phase, one of several targets) is gone there, and the log records every landing that lands, so a landing in between
 * found no one: pending/zmdlogs-9c6e97486a9d.json 63.34–67.64 s (Typhoeus's shot capped at 8,037 of 17,127, then 14
 * landings of hers in the replay alone, her Power Shot's 160k burst among them), pending/zmdlogs-63398339803e.json's
 * slug (capped at 10.35, 11.31, 24.02 s: Si's burst mark and Laevatain's battle-skill ticks after them, unlogged). In
 * a fight against several targets some stay (targets.ts gapsWithTargetsLeft).
 */
export function killGaps(fx: LogFixture): { readonly from: number; readonly to: number }[] {
  const ts = [...new Set(fx.hits.map((h) => h.t))].sort((a, b) => a - b);
  const last = ts.at(-1);
  const caps = new Set(fx.hits.filter((h) => h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value && h.t !== last).map((h) => h.t));
  const out: { from: number; to: number }[] = [];
  for (let i = 0; i + 1 < ts.length; i++) if (caps.has(ts[i] as number)) out.push({ from: ts[i] as number, to: ts[i + 1] as number });
  return out;
}

/**
 * How far inside a kill gap (killGaps) the replay's enemy is away: a landing logged with the kill or with the next hit
 * may come a few frames off its logged ms in the replay (the log flushes about every 100 ms:
 * pending/zmdlogs-9c6e97486a9d.json 55.20 s, Arcane's combo boom at the kill, 0.12 s before the next logged hit).
 */
export const KILL_EDGE_MS = 150;

/**
 * How long before an away stretch's last logged hit (ms) the totals leave out a landing no logged hit stands for: a
 * kill gap's edge (KILL_EDGE_MS), the log's flush and the replay's frames a few frames apart (round 53, measured: the
 * hold-outs' stage fights' mean |damage error| 5.6 → 3.5%, nothing worse; 500 and 1000 ms read 2.8 and 2.6% but leave
 * out landings a whole step before the leaving hit, a whiff by position that the owner's rule keeps undecided:
 * docs/tried/2026-12-06-leaving-edge-wide.diff).
 */
const LEAVING_EDGE_MS = KILL_EDGE_MS;

/**
 * The frames after each logged kill (killGaps) of a fight against several targets under one id (the fixture's
 * severalTargets), where the replay's one enemy sheds the team's debuffs (engine assumption logged-purges, reading
 * `log-kills`; holdinputs.ts purgedByLog): the killed target's debuffs go with it, and the hits after it land on
 * another, read as one the team hasn't touched. Hard 33's Woodcraft Slugs (pending/zmdlogs-7b54dc249bcd.json,
 * pending/zmdlogs-63398339803e.json): ZMDLogs lists the debuffs of every slug under the one id, so the listing can't
 * say which a hit's slug had; 7b54's hits after its kills at 16.36, 19.59, 32.94 s read ×1.10–1.45 low with the
 * replay's debuffs on. A target that had been hit before (6339 after 20.37 s: Jade Vessel on the next slug) reads
 * low by what it had. None where the check reads the fight per target (engine assumption several-targets `targets`:
 * a kill ends its own target's debuffs only, fightTargets; the replay's enemy keeps the others').
 */
export function killPurges(fx: LogFixture, assume?: Readonly<Record<string, string>>): number[] {
  if (!fx.severalTargets || readsTargets(fx, assume)) return [];
  return [...new Set(killGaps(fx).map((k) => Math.round((k.from * FPS) / 1000) + 1))];
}

/**
 * Where the replay's enemy is out of reach (TimelineScenario.enemyAway, frames), under engine assumption enemy-away:
 * `absent`, each away stretch from the frame after its last logged hit to the frame before the next (the log records
 * every hit that lands, so an unlogged landing there found no one: pending/zmdlogs-0c14fb3ce77d.json, Si's battle skill
 * pressed at 139.68 s in the stretch 134.97–152.91 s made no Artful Intent, no Cryo and no Jade Vessel run in the game);
 * `absent-edge`, AWAY_EDGE_MS inside both ends, as the totals leave landings out; else none.
 */
export function enemyAwaySpans(fx: LogFixture, reading: string | undefined): { readonly from: number; readonly to: number }[] {
  if (reading !== "absent" && reading !== "absent-edge") return [];
  const edge = reading === "absent" ? 0 : AWAY_EDGE_MS;
  return awayWindows(fx).flatMap((w) => {
    const from = Math.max(Math.round(((w.from + edge) * 30) / 1000), Math.round((w.from * 30) / 1000) + 1);
    const to = Math.min(Math.round(((w.to - edge) * 30) / 1000), Math.round((w.to * 30) / 1000) - 1);
    return to >= from ? [{ from, to }] : [];
  });
}

/**
 * Whether a fight of several lives (an enemy that goes away as the damage reaches a multiple of its Max HP: Si,
 * eny_0134_jsspsi) ends in a kill its last hit's cap doesn't show: the damage after the last such stretch is one Max HP
 * (within 0.5%). pending/zmdlogs-4a64e58e75ad.json: 1.074 Max HP dealt before 29.15 s, exactly 1.000 after it, its last
 * hit (Rossi's ultimate slash2, without the Seething Blood extra every other slash2 has at its ms) carrying no uncapped
 * value.
 */
export function lastLifeKilled(data: GameData, fx: LogFixture): boolean {
  data = fixtureData(data, fx);
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  if (!max) return false;
  const total = fx.hits.reduce((s, h) => s + h.value, 0);
  // The last life's end (logtimes.ts lifeEnds: the damage so far a whole number of Max HPs or up to 10% more).
  const last = lifeEnds(fx, max).at(-1);
  return last !== undefined && Math.abs(total - last.dealt - max) <= 0.005 * max;
}

/** How near (× the logged total) the total must be to a stage-scaled Max HP for stageScaledKill: the hits' rounding (458b: 1.3e-5). */
const STAGE_KILL_NEAR = 2e-5;

/**
 * Whether a fight ends in a kill its last hit's cap doesn't show: its logged total is the data's Max HP times a stage
 * factor of two decimals (tower015 ×7.60, tower016 ×5.50, tower019 ×5.10, hdg016 ×5.85, hdg027 ×5.28 and ×5.76), to
 * within the hits' rounding. Every development fight with a capped last hit at one life sits within 1.3e-5 of its
 * total from such a multiple; two carry no uncapped value: pending/zmdlogs-207fff414d82.json (×5.7600, Rossi's
 * ultimate final 1,134,403 against a predicted 1,218,124) and pending/zmdlogs-5082ceaffad1.json (×7.6000, Yvonne's
 * last charged shot). A fight not ending in one lands that near a multiple by chance about once in 50 (the window is
 * 4e-5 of the total wide, the multiples 0.01 × Max HP apart).
 */
export function stageScaledKill(data: GameData, fx: LogFixture): boolean {
  data = fixtureData(data, fx);
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  if (!max || fx.hits.length === 0) return false;
  const total = fx.hits.reduce((s, h) => s + h.value, 0);
  const factor = Math.round((total / max) * 100) / 100;
  return factor >= 1 && Math.abs(total - factor * max) <= STAGE_KILL_NEAR * total;
}

/**
 * The frames before the fight opens where the replay's enemy is away (replay assumption fight-opening `absent`): from
 * frame 0 to KILL_EDGE_MS before the log's first hit (a landing logged with it may come a few frames sooner in the
 * replay); null under `there` or where that leaves no frame. The log records every hit that lands, so a landing due
 * before its first hit found no one: pending/zmdlogs-984748cfa662.json, Liino's battle skill pressed at 2.13 s, its
 * projectiles due 2.53–2.67 s and its stance's first volley at 4.43 s, the first logged hit Gilberta's at 6.85 s
 * (her volley's tick checks CheckSquadInFight first: buff_chr_0035_liino_normalskill_spelllnfliction_extraattack).
 */
export function openingAway(fx: Pick<LogFixture, "hits">, reading: string | undefined): { readonly from: number; readonly to: number } | null {
  return reading === "absent" ? openingSpan(fx) : null;
}

/** The frames before the fight opens: from frame 0 to KILL_EDGE_MS before the log's first hit (null where none is left). */
function openingSpan(fx: Pick<LogFixture, "hits">): { readonly from: number; readonly to: number } | null {
  if (fx.hits.length === 0) return null;
  const first = Math.min(...fx.hits.map((h) => h.t));
  const to = Math.round(((first - KILL_EDGE_MS) * FPS) / 1000);
  return to >= 0 ? { from: 0, to } : null;
}

/**
 * A stretch whose landings the totals leave out by their damage alone (round 36 of the friction rounds, the
 * round-38-slow-downs report point 3): the replay doesn't read it, so what those landings set off (SP, statuses, buffs)
 * stays where the log shows it; only their damage is out of the simulated total (TotalsComparison.leftOut, by
 * `reason`). Frames, both ends in. Unlike an away stretch (enemy-away, fight-opening `absent`), which the replay's enemy
 * leaves too.
 */
export interface TotalsLeaveOut {
  readonly reason: string;
  readonly from: number;
  readonly to: number;
}

/**
 * The run's damage-only leave-outs of a span (TotalsLeaveOut), one producer per reading: fight-opening `damage` (the
 * frames before the log's first hit, as `absent` but the replay's enemy there). A later span producer adds its own
 * reason here; fightTotals is the one consumer. A leave-out of single landings is a set countedLandings takes
 * (totals-whiffs `left-out`: the replay-only landings whose own effects the log lacks, onesided.ts whiffsLeftOut; until
 * round 50 a TotalsLeaveOut with `perHit` and an empty span, the round-49-missed-hits report point 2).
 */
export function totalsLeaveOuts(fx: Pick<LogFixture, "hits">, assume: Readonly<Record<string, string>> | undefined): TotalsLeaveOut[] {
  const opening = readingOf(assume, "fight-opening") === "damage" ? openingSpan(fx) : null;
  return opening ? [{ reason: "opening", ...opening }] : [];
}

/** Whether a reading of engine assumption enemy-away leaves the away stretches' landings out of the totals. */
export function awayLeftOutOfTotals(reading: string | undefined): boolean {
  return reading === "away" || reading === "absent" || reading === "absent-edge";
}

/** How near (×, either way) the nearer of a crit-unknown hit's two readings must be for its value to say whether it crit (critFromValue). */
const CRIT_READ_NEAR = 1.08;

/**
 * Whether a crit-unknown hit crit, read from its value (engine assumption totals-crits `read`): its non-crit or its crit
 * reading, whichever is within CRIT_READ_NEAR of the value while the other isn't; null under `expected`, or when
 * neither or both are (the totals then take expected crits). A crit's factor is ×1.5 or more, so the two bands never
 * meet; a value the readings both miss says nothing.
 */
function critFromValue(value: number, nonCrit: number, crit: number, reading: string | undefined): number | null {
  if (reading !== "read" || !(value > 0) || !(nonCrit > 0) || !(crit > 0)) return null;
  const near = (x: number) => Math.abs(Math.log(value / x)) <= Math.log(CRIT_READ_NEAR);
  if (near(nonCrit) === near(crit)) return null;
  return near(crit) ? crit : nonCrit;
}

/**
 * Whether the primary reading of a hit whose crit the log doesn't give takes a crit (engine assumption check-crits):
 * under `replay`, where the replay read one from the log (BuffReplay.critSource shown, layers or values; those
 * inferences only add crits), else not.
 */
export function primaryCritRead(c: EngineCheck, hit: LogHit): boolean {
  if (hit.crit !== null || readingOf(c.replay.assume, "check-crits") !== "replay") return false;
  const source = c.replay.critSource(hit);
  return source === "shown" || source === "layers" || source === "values";
}

/**
 * A fight's total error split by where it lives, each as a share of the logged total (%): `matched`, the landings
 * standing for logged hits (predicted − their logged values); `replayOnly`, landings no logged hit stands for;
 * `logOnly` (≤ 0), logged hits the total has no landing for. The team's error is their sum; an operator's adds
 * `shifts` (recorded bursts' teammate shares, TotalsComparison.recordedShifts). `zmdlogs totals --all`'s rows and
 * measure's aggregates: most large errors are one-sided landings, not matched scale (2026-11-23).
 */
export interface TotalsShares {
  readonly logged: number;
  readonly error: number;
  readonly matched: number;
  readonly replayOnly: number;
  readonly logOnly: number;
  /** Replay-only landings the totals left out where the enemy was away (enemy-away), and the away stretches' seconds. */
  readonly awayLeftOut: number;
  readonly awaySeconds: number;
  readonly perOperator: readonly { readonly operator: string; readonly matched: number; readonly replayOnly: number; readonly logOnly: number; readonly shifts: number }[];
  /** The replay-only and log-only shares by kind (onesided.ts kindShares: context, nature, skill kind): measure's hold-out aggregates read only these. */
  readonly kinds: readonly KindShare[];
  /** The same by operator and key (development views only: `zmdlogs totals --kinds`). */
  readonly keys: readonly KeyShare[];
}

/** TotalsShares of one fight's totals (`hits` the fixture's logged hits). */
export function totalsShares(hits: readonly LogHit[], t: TotalsComparison): TotalsShares {
  const L = t.logged.damage;
  const pct = (x: number) => (L === 0 ? 0 : (100 * x) / L);
  const ops = new Map<string, { matched: number; replayOnly: number; logOnly: number; shifts: number }>();
  const op = (o: string) => ops.get(o) ?? (ops.set(o, { matched: 0, replayOnly: 0, logOnly: 0, shifts: 0 }), ops.get(o) as { matched: number; replayOnly: number; logOnly: number; shifts: number });
  const counted = new Set<LogHit>();
  for (const p of t.parts) {
    if (p.logged) {
      // A logged hit is one part's at most (fightTotals maps landings to hits one to one); guard anyway, so the shares add up.
      op(p.operator).matched += p.damage - (counted.has(p.logged) ? 0 : p.logged.value);
      counted.add(p.logged);
    } else op(p.operator).replayOnly += p.damage;
  }
  for (const h of hits) if (!counted.has(h)) op(h.operator).logOnly -= h.value;
  for (const s of t.recordedShifts) op(s.operator).shifts += s.amount;
  const sum = (k: "matched" | "replayOnly" | "logOnly") => [...ops.values()].reduce((a, x) => a + x[k], 0);
  return {
    logged: L,
    error: pct(t.simulated.damage - L),
    matched: pct(sum("matched")),
    replayOnly: pct(sum("replayOnly")),
    logOnly: pct(sum("logOnly")),
    awayLeftOut: t.away.leftOut,
    awaySeconds: t.away.windows.reduce((a, w) => a + (w.to - w.from) / 1000, 0),
    perOperator: [...ops].map(([operator, x]) => ({ operator, matched: pct(x.matched), replayOnly: pct(x.replayOnly), logOnly: pct(x.logOnly), shifts: pct(x.shifts) })).sort((a, b) => Math.abs(b.matched + b.replayOnly + b.logOnly + b.shifts) - Math.abs(a.matched + a.replayOnly + a.logOnly + a.shifts)),
    ...kindShares(t.oneSided, L),
  };
}

/** A totals comparison as rounded percentage errors (simulated / logged − 1, to 0.1 %), for the report and the verdict snapshots. */
export function totalsErrors(t: TotalsComparison): Record<string, number | null> {
  const pct = (sim: number, log: number) => (log === 0 ? (sim === 0 ? 0 : null) : Math.round((sim / log - 1) * 1000) / 10);
  const out: Record<string, number | null> = { damage: pct(t.simulated.damage, t.logged.damage) };
  for (const op of Object.keys(t.logged.perOperator)) out[`operator ${op}`] = pct(t.simulated.perOperator[op] ?? 0, t.logged.perOperator[op] ?? 0);
  for (const k of [...new Set([...Object.keys(t.logged.perKind), ...Object.keys(t.simulated.perKind)])].sort()) out[`kind ${k}`] = pct(t.simulated.perKind[k] ?? 0, t.logged.perKind[k] ?? 0);
  out["hits"] = pct(t.simulated.hits, t.logged.hits);
  out["status hits"] = pct(t.simulated.statusHits, t.logged.statusHits);
  out["staggered hits"] = pct(t.simulated.staggeredHits, t.logged.staggeredHits);
  out["last hit"] = pct(t.simulated.lastHitMs, t.logged.lastHitMs);
  if (t.logged.killMs !== null) out["time to kill"] = t.simulated.killMs !== null ? pct(t.simulated.killMs, t.logged.killMs) : null;
  out["crit share (points)"] = Math.round((t.simulated.critShare - t.logged.critShare) * 1000) / 10;
  return out;
}
