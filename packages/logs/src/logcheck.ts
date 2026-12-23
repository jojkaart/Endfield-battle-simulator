// Checks a log fixture: predicts every logged hit that a kit covers from the
// stored build, the logged buff effects and what the replay of the logged
// casts decides (buffreplay.ts; docs/design/data.md, "What the replay decides"),
// and compares with the real damage.

import {
  applyBuff,
  readingOf,
  withCurveReading,
  computeHit,
  computeStats,
  computeReaction,
  effectiveKit,
  evalContext,
  evaluate,
  FPS,
  hitAvailable,
  kitBuffModifiers,
  kitHitEntries,
  linkValue,
  readingDoesNotApply,
  test,
  type Build,
  corrosionModifier,
  corrosionShred,
  parseReactionEvent,
  roundDamage,
  skillValue,
  combustionTickZones,
  STATUS_FRAMES,
  type GameData,
  type HitDamage,
  type KitHit,
  type LandedHit,
  type LandingInputs,
  type KitSkill,
  type Modifier,
  type OperatorKit,
  type Situation,
  type SkillType,
  type StatPanel,
  type TimelineScenario,
  finisherModifier,
} from "@efsim/engine";
import type { LogEffect, LogFixture, LogHit } from "./zmdlogs.ts";
import { assumeValues, valueAssumptions, valueReads } from "./hitvalues.ts";
import { engineCheck, engineReadings, fightTotals, logDifferences, replayTargets, stageScaledKill, totalsErrors, unlistedModifiers, type HitPlace, type LogDifference, type TotalsComparison, type TotalsCrit } from "./enginecheck.ts";
import { statusesPerTarget, type TargetAssignment } from "./targets.ts";
import { boundarySubsets, buffFile, collapseRepeats, isCorrosionBuff, kitBuffSource, kitStackCaps, logModifiers, teamPanels, withoutOwnFood, type HitCategory, type StackCap } from "./logeffects.ts";
import { placeHits, type LoggedCast, type Placement } from "./logcasts.ts";
import { memoized, readingsPart } from "./replaymemo.ts";
import { rampBounds, rampSteps, type RampStep } from "./rampsteps.ts";
import { isRecordedBurst, recordedBurst, type RecordedBurstReading } from "./recordedburst.ts";
import { checkReactions } from "./reactioncheck.ts";
import { REPLAY_EDGE_MS, REPLAY_EXPIRY_SLACK } from "./replayrecord.ts";
import { replayKitBuffs, unknownFacts, type BuffReplay, type Fact, type ReplayCastFacts, type ReplayOptions } from "./buffreplay.ts";
import { missingEnemyFacts } from "./enemyfacts.ts";
import { atLayers, disagreementRuns, replayedHits, type DisagreementRun, type ReplayedHits } from "./replayedhits.ts";
import type { ConsumedBuffs } from "./replayrun.ts";

export type { Assumption, AssumptionKind } from "./assumptions.ts";
import type { Assumption } from "./assumptions.ts";
import { fixtureData, type RunVersion } from "./fixturedata.ts";

/** How many readings of a hit gave a damage value, and how many of them were within ±1 of the log. */
export interface Readings {
  readonly tried: number;
  readonly matching: number;
}

/** A match's class: no assumption, assumptions, or only with the log's buff listing (the replay's reading fitting nothing). */
export type MatchClass = "plain" | "assumed" | "fallback";

/**
 * Why a covered hit can't be judged (an unquantified verdict: neither verified nor a mismatch). Each reason's example is re-run by
 * tests/exemption-examples.test.ts (round 33, the round-34-kay report point 1: killingBlows' example had fit exactly
 * for months while the exemption it justified hid real errors); a new reason cites one there.
 */
export type UnquantifiedReason =
  /**
   * Under Corrosion, whose level no reading fits but whose least and most shred bracket the damage (corrosionBounds:
   * its ramp isn't modelled for every log yet). Example: 0eef 7.94 s, Typhoeus's combo.
   */
  | "corrosion"
  /**
   * A last logged hit of a stage-scaled kill without an uncapped value, read above its value: one of them is the HP that
   * was left (killingBlows). Example: 802e 59.40 s, Wulfa's bleed tick (1,066 logged, ~5,087 predicted).
   */
  | "killingBlow"
  /** Fixed DMG a fight computes. Example: 0c14 181.42 s, Si's Inkmove. */
  | "fixedDamage"
  /** A status hit of an operator without a kit. */
  | "noKit";

export type HitVerdict =
  | {
      readonly kind: "match";
      readonly hit: LogHit;
      readonly predicted: number;
      /** The assumptions' labels (as the report shows them). */
      readonly assumed: readonly string[];
      readonly assumptions: readonly Assumption[];
      readonly class: MatchClass;
      readonly readings: Readings;
    }
  | { readonly kind: "mismatch"; readonly hit: LogHit; readonly predicted: readonly number[]; readonly ratio: number; readonly readings: Readings }
  | { readonly kind: "uncovered"; readonly hit: LogHit }
  /** A covered hit under an effect the log can't quantify and the engine doesn't model yet (`reason`); not a mismatch. */
  | { readonly kind: "unquantified"; readonly hit: LogHit; readonly predicted: number; readonly reason: UnquantifiedReason; readonly readings: Readings }
  /**
   * A covered hit no reading fits, under buffs the log lists without a value
   * (not Corrosion) that no kit values (unquantifiedFromKit): the prediction
   * lacks them, so the hit is neither verified nor a mismatch the kits are
   * to blame for. A verified fixture has none (docs/design/data.md, "What a log
   * check verifies").
   */
  | { readonly kind: "unvalued"; readonly hit: LogHit; readonly predicted: number; readonly buffs: readonly string[]; readonly readings: Readings };

/** Every verdict kind, matches split by class: the counts a log check reports and its snapshot pins. */
export type VerdictCount = MatchClass | Exclude<HitVerdict["kind"], "match">;
export const VERDICT_COUNTS: readonly VerdictCount[] = ["plain", "assumed", "fallback", "mismatch", "unvalued", "unquantified", "uncovered"];

/** A verdict's count: a match's class, else its kind. */
export function verdictCount(v: HitVerdict): VerdictCount {
  return v.kind === "match" ? v.class : v.kind;
}

/** Per operator (in team order), how many of its hits got each verdict count. */
export function verdictCounts(fx: LogFixture, verdicts: readonly HitVerdict[]): Record<string, Record<VerdictCount, number>> {
  const out: Record<string, Record<VerdictCount, number>> = {};
  for (const b of fx.team) out[b.operator] = Object.fromEntries(VERDICT_COUNTS.map((k) => [k, 0])) as Record<VerdictCount, number>;
  for (const v of verdicts) {
    const o = (out[v.hit.operator] ??= Object.fromEntries(VERDICT_COUNTS.map((k) => [k, 0])) as Record<VerdictCount, number>);
    o[verdictCount(v)]++;
  }
  return out;
}

/** Every kit hit a logged event key could be (a key can stand for several hits, e.g. two hits of one attack). */
function findHits(data: GameData, build: Build, event: string): [{ skillId: string }, KitHit][] {
  // A poise-only landing (KitHit.poiseOnly) has no logged damage.
  return kitHitEntries(effectiveKit(data, build)).filter((e) => !e.hit.poiseOnly && e.hit.events.includes(event)).map((e) => [{ skillId: e.skillId }, e.hit]);
}



/**
 * The killing blows the check can't judge: in a fight whose total is a stage-scaled Max HP (stageScaledKill) and whose
 * last logged hits give no uncapped value, those hits as far as they read above their value: one of them is the HP that
 * was left (pending/zmdlogs-207fff414d82.json, Rossi's ultimate final ×0.931). A killing blow the log gives an uncapped
 * value is judged by it as any other hit: that value is the hit's own damage (round 34, every development log's capped
 * kill: 54 of the 63 single-target ones with a primary reading are plain at it, 4e5e's 261,745 among them, 3 more match
 * by the log's listing; 2495's Kay bash ×1.543 is Hot Work's Nature DMG the default touch reading lacks, plain under
 * `window-reaction` `press`; scripts/probes/kay/capped-kills.ts). Before, every capped kill that fit no reading was
 * "unquantified", read as the log's overkill estimate.
 */
function killingBlows(data: GameData, fx: LogFixture): ReadonlySet<LogHit> {
  const last = Math.max(...fx.hits.map((h) => h.t));
  const capped = fx.hits.some((h) => h.t === last && h.uncapped !== undefined && h.uncapped > h.value);
  return new Set(capped || !stageScaledKill(data, fx) ? [] : fx.hits.filter((h) => h.t === last));
}

/** Whether a killing blow can't be judged at the nearest reading: one with no uncapped value read above its value. */
function unjudgedKill(killing: ReadonlySet<LogHit>, hit: LogHit, nearest: number): boolean {
  return killing.has(hit) && nearest > hit.value;
}

interface Candidate {
  readonly assumed: readonly Assumption[];
  /** Logged effects taken as active; they become modifiers per hit category (logModifiers). */
  readonly effects: readonly LogEffect[];
  /** Modelled extras, e.g. Corrosion. */
  readonly extra: readonly Modifier[];
  readonly crit: boolean;
  readonly stacks: number;
}

/** Corrosion at a hit as the replay's landing has it (its level, and the engine's shred then), or why the replay can't say. */
type CorrosionFact = Fact<{ readonly level: number; readonly modifier: Modifier }>;

/**
 * Corrosion's level at a logged hit, which the log lists without a value: the level of the Corrosion the engine's
 * damage of the hit's landing in the replay had (LandedHit.modifiers), no assumption. Unknown where the replay has no
 * landing, or has no Corrosion there (its Nature inflictions aren't checked against the log yet): levels 1-4 are tried.
 */
function corrosionAt(landing: LandedHit | Undecided | null): CorrosionFact {
  if (!landing) return { unknown: "a status hit" };
  if ("unknown" in landing) return landing;
  const m = landing.modifiers.find((x) => x.zone === "ignoreResistance" && x.source.startsWith("Corrosion level "));
  if (!m) return { unknown: "the replay has no Corrosion at the hit" };
  return { value: { level: Number(m.source.slice("Corrosion level ".length)), modifier: m } };
}

/** Every combination of what the log leaves open for a hit (with `repeats`, the boundary readings with part of a repeated buff's instances: boundarySubsets). */
function candidates(hit: LogHit, panels: ReadonlyMap<string, { panel: StatPanel }>, stackOptions: readonly number[], repeats = false, corrosionFact: CorrosionFact = { unknown: "no replay" }): Candidate[] {
  const out: Candidate[] = [];
  const corrosion = hit.unquantified.find((u) => isCorrosionBuff(u.buff));
  const known = corrosion && "value" in corrosionFact ? corrosionFact.value : null;
  const corrosionLevels = known ? [known.level] : corrosion ? [1, 2, 3, 4] : [0];
  for (const boundary of boundarySubsets(hit.boundaryEffects, repeats)) {
    const effects = [...hit.effects, ...boundary.effects];
    for (const level of corrosionLevels) {
      const extra: Modifier[] = [];
      const assumed: Assumption[] = boundary.label ? [{ kind: "boundary", label: boundary.label, buffs: [...new Set(boundary.effects.map((e) => e.buff))] }] : [];
      if (corrosion && level > 0) {
        const applierAi = panels.get(corrosion.source)?.panel.attrs[87]?.total ?? 0;
        // The replay's: the engine's shred at the landing (its ramp from the replay's application, the applier's talent cap:
        // corrosionCapScale). Tried levels ramp from the log's start of it, without the cap (as before 2026-10-25).
        if (known) extra.push(known.modifier);
        else extra.push(corrosionModifier(level, hit.t - corrosion.since, applierAi));
        if (!known) assumed.push({ kind: "corrosion", label: `Corrosion level ${level} (the replay can't say: ${(corrosionFact as Undecided).unknown})`, buffs: [corrosion.buff], n: level });
      }
      for (const crit of hit.crit === null ? [false, true] : [hit.crit]) {
        for (const stacks of stackOptions) {
          out.push({
            assumed: [
              ...assumed,
              ...(hit.crit === null ? [crit ? { kind: "crit" as const, label: "crit" } : { kind: "noCrit" as const, label: "no crit" }] : []),
              ...(stackOptions.length > 1 ? [{ kind: "stacks" as const, label: `${stacks} stack(s)`, n: stacks }] : []),
            ],
            effects,
            extra,
            crit,
            stacks,
          });
        }
      }
    }
  }
  return out;
}

/**
 * The most and least resistance Corrosion can shred (corrosionShred): level 1 as applied, and level 4 at its cap (the
 * applier's talent cap included: corrosionCapScale), at the applier's Arts Intensity.
 */
function corrosionRange(data: GameData, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>, source: string): { low: number; high: number } {
  const ai = panels.get(source)?.panel.attrs[87]?.total ?? 0;
  return { low: corrosionShred(1, 0, ai), high: corrosionShred(4, Infinity, ai, corrosionCapScale(data, panels, source)) };
}

/** How the applier's kit raises Corrosion's cap (OperatorKit.statusTweaks capScale, as the timeline judges it; Arcane's talent 2), 1 without one. */
export function corrosionCapScale(data: GameData, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>, source: string): number {
  const member = panels.get(source);
  const tweak = member ? data.kits.operators[member.build.operator]?.statusTweaks?.find((t) => t.status === "corrosion") : undefined;
  if (!member || tweak?.capScale === undefined) return 1;
  return evaluate(tweak.capScale, evalContext(data, member.build, member.panel, tweak.skill ?? "", {}));
}

/**
 * For a hit under Corrosion that no level fits: each reading (boundary buffs, crit, stacks) with the least and the
 * most shred Corrosion can give (corrosionRange), paired. The log's time may be off for Corrosion's ramp (time
 * stops), so a hit whose damage lies between a pair's (±1) may be under a level and time the check doesn't find;
 * one outside every pair can't be Corrosion's doing.
 */
function corrosionBounds(data: GameData, hit: LogHit, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>, stackOptions: readonly number[], repeats: boolean): { low: Candidate; high: Candidate }[] {
  const corrosion = hit.unquantified.find((u) => isCorrosionBuff(u.buff));
  if (!corrosion) return [];
  const range = corrosionRange(data, panels, corrosion.source);
  const out: { low: Candidate; high: Candidate }[] = [];
  for (const boundary of boundarySubsets(hit.boundaryEffects, repeats)) {
    const effects = [...hit.effects, ...boundary.effects];
    for (const crit of hit.crit === null ? [false, true] : [hit.crit]) {
      for (const stacks of stackOptions) {
        const at = (shred: number): Candidate => ({ assumed: [], effects, extra: [{ zone: "ignoreResistance", value: shred, source: "Corrosion bound" }], crit, stacks });
        out.push({ low: at(range.low), high: at(range.high) });
      }
    }
  }
  return out;
}

/**
 * ZMDLogs doesn't log the buffs a cast consumes and then carries on its own
 * hits (KitBuff.consumedBy: Jade Vessel's buff_wpn_claym_0018_normal_skill_comboimbue_atk,
 * Type 50 Yinglung's buff_equipsuit_atk_02_addcombodamage_buff), so for a
 * hit of a kind such buffs act on, every combination of them is tried: each
 * absent or with 1 up to its maximum layers. The first option is none.
 */
function unloggedCastBuffs(data: GameData, build: Build, panel: StatPanel, kind: SkillType | "none", why: string): { label: string | null; buffs: string[]; modifiers: Modifier[] }[] {
  const defs = (effectiveKit(data, build)?.buffs ?? []).filter((b) => kind !== "none" && b.consumedBy?.includes(kind));
  let out: { label: string | null; buffs: string[]; modifiers: Modifier[] }[] = [{ label: null, buffs: [], modifiers: [] }];
  for (const def of defs) {
    const layers: { n: number; modifiers: Modifier[]; total: number }[] = [];
    for (let n = 1; n <= 8; n++) {
      const modifiers = kitBuffModifiers(data, build, panel, def.id, n);
      const total = modifiers.reduce((sum, m) => sum + m.value, 0);
      // Past its maximum, more layers change nothing.
      if (modifiers.length === 0 || (layers.length && total === (layers.at(-1) as { total: number }).total)) break;
      layers.push({ n, modifiers, total });
    }
    out = out.flatMap((o) => [o, ...layers.map((l) => ({ label: [o.label, `${def.id}${l.n > 1 ? ` ×${l.n}` : ""}`].filter((x) => x).join(", "), buffs: [...o.buffs, def.id], modifiers: [...o.modifiers, ...l.modifiers] }))]);
  }
  return out.map((o) => (o.label ? { ...o, label: `unlogged ${o.label} (the replay can't say: ${why})` } : o));
}

/**
 * The buffs a hit's cast consumed and carries on its hits, which ZMDLogs doesn't list: the replay's (ReplayCastFacts
 * consumed: the kit buffs the cast found and used up, with their modifiers as the timeline applies them), no assumption.
 * Where the replay can't say, every combination of the hitter's own such buffs is tried (unloggedCastBuffs).
 */
function castBuffVariants(data: GameData, build: Build, panel: StatPanel, kind: SkillType | "none", consumed: Fact<ConsumedBuffs>): { label: string | null; buffs: string[]; modifiers: readonly Modifier[] }[] {
  if ("value" in consumed) return [{ label: null, buffs: [], modifiers: consumed.value.modifiers }];
  return unloggedCastBuffs(data, build, panel, kind, consumed.unknown);
}

/**
 * The counts of the event behind a hit's values (ValueExpr eventCount: a combo's window count, Si's combo) to read it
 * at: the replay's window count for its cast, no assumption; where the replay can't say (a window it didn't see open,
 * a trigger's hits), 1-4, each with why. A hit whose values don't read it: one reading.
 */
export function eventCounts(h: KitHit, windowCount: Fact<number>): { eventCount: number | undefined; why: string | null }[] {
  if (!JSON.stringify(h).includes('"eventCount"')) return [{ eventCount: undefined, why: null }];
  if ("value" in windowCount) return [{ eventCount: windowCount.value, why: null }];
  return [1, 2, 3, 4].map((n) => ({ eventCount: n, why: windowCount.unknown }));
}

/** Whether a kit hit is a finisher's (SkillData skillSpecification 8), as the timeline judges it: a skill's own hit, not a trigger's. */
function isFinisher(data: GameData, build: Build, skillId: string, hit: KitHit): boolean {
  return data.skills[skillId]?.timing?.specification === 8 && (effectiveKit(data, build)?.skills ?? []).some((s) => s.skillId === skillId && s.hits.includes(hit));
}

/** The finisher multiplier (the enemy's BreakingAttackDamageTakenScalar, attribute 27) as the timeline applies it; ZMDLogs doesn't list it. */
/** An assumption about a whole hit the log leaves open: what it adds and how the report names it. */
export interface Variant {
  /** Its assumptions' labels, joined (null: none). */
  readonly label: string | null;
  readonly assumptions: readonly Assumption[];
  readonly modifiers: readonly Modifier[];
  /** Layer counts of layered buffs the log lists once, by buff. */
  readonly layers: ReadonlyMap<string, number>;
}

const NO_VARIANT: Variant = { label: null, assumptions: [], modifiers: [], layers: new Map() };

/** A variant of one assumption. */
function variant(a: Assumption, modifiers: readonly Modifier[], layers: ReadonlyMap<string, number> = new Map()): Variant {
  return { label: a.label, assumptions: [a], modifiers, layers };
}

/** Every pair of a variant of each list, the first of each first. */
function combine(a: readonly Variant[], b: readonly Variant[]): Variant[] {
  return a.flatMap((x) =>
    b.map((y) => ({
      label: [x.label, y.label].filter((l) => l).join(", ") || null,
      assumptions: [...x.assumptions, ...y.assumptions],
      modifiers: [...x.modifiers, ...y.modifiers],
      layers: new Map([...x.layers, ...y.layers]),
    })),
  );
}

/**
 * Enemy-side team auras a kit writes on an enemy buff, which ZMDLogs doesn't
 * list: a kit buff on the enemy whose game buff the log never names, with a
 * modifier whose value is a talent's. The Endministrator's talent 2
 * (buff_chr_0003_endminf_talent_0, an aura on the team: Physical DMG Taken
 * +dmg against enemies carrying her crystals) is written on her
 * `originium_crystals`; in 7e19489ae503 every hit on the sealed enemy is
 * ×1.2 of the prediction without it. The log doesn't say when the crystals
 * are on, so each is tried absent first, then present, as cast-consumed
 * buffs are.
 */
export function unloggedEnemyAuras(data: GameData, fx: LogFixture, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>): Variant[] {
  data = fixtureData(data, fx);
  const listed = new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects, ...h.unquantified].map((e) => e.buff)));
  let out: Variant[] = [NO_VARIANT];
  for (const { build, panel } of panels.values()) {
    for (const def of effectiveKit(data, build)?.buffs ?? []) {
      if (def.target !== "enemy" || (def.gameBuff !== undefined && listed.has(def.gameBuff))) continue;
      if (!def.modifiers.some((m) => typeof m.value === "object" && "talent" in m.value)) continue;
      if (!kitBuffSource(effectiveKit(data, build) as OperatorKit, def.id)) continue; // nothing in the kit applies it
      let modifiers: Modifier[];
      try {
        modifiers = kitBuffModifiers(data, build, panel, def.id, 1);
      } catch (e) {
        if (!readingDoesNotApply(e)) throw e;
        continue; // its values need a fight
      }
      if (modifiers.length > 0) out = combine(out, [NO_VARIANT, variant({ kind: "enemyAura", label: `unlogged enemy buff ${def.id} (${build.operator})`, buffs: [def.id] }, modifiers)]);
    }
  }
  return out;
}

/**
 * ZMDLogs lists a layered buff (BuffData stackingType 8, layers on one
 * timer) once, with one layer's value, however many layers it has: Chen's
 * buff_chr_0005_chen_talent_0_1 in 7e19489ae503 is one 0.08 entry while
 * her ultimate slashes rise a layer (+3.5%) each. Such a buff listed once
 * at a hit is tried at 1 up to its maximum layers (its literal maxStackCnt,
 * or the cap the applying skill sets: kitStackCaps), 1 first, as unlogged
 * cast buffs are. A cap nobody's skill sets falls back to the literal
 * maxStackCnt the file writes beside its key (batch 4 L2).
 */
export function layerVariants(at: RunVersion, hit: LogHit, cap: StackCap = () => null, decided: ReadonlySet<string> = new Set()): Variant[] {
  const all = [...hit.effects, ...hit.boundaryEffects];
  const counts = new Map<string, number>();
  for (const e of all) counts.set(`${e.buff}|${e.zone}|${e.element}`, (counts.get(`${e.buff}|${e.zone}|${e.element}`) ?? 0) + 1);
  let out: Variant[] = [NO_VARIANT];
  for (const buff of new Set(all.map((e) => e.buff))) {
    const st = buffFile(at, buff)?.stacking;
    // A buff the kit-buff replay decides comes with its layers already (replayedhits.ts replayedHits).
    if (decided.has(buff)) continue;
    if (st?.type !== 8 || [...counts].some(([k, n]) => k.startsWith(`${buff}|`) && n !== 1)) continue;
    const max = st.maxStacks ?? (st.maxStacksKey ? (cap(buff, st.maxStacksKey) ?? (st.maxStackCnt > 1 ? st.maxStackCnt : null)) : null);
    if (max === null || max <= 1) continue;
    const layers = Array.from({ length: max - 1 }, (_, i): Variant => variant({ kind: "layers", label: `${buff} ×${i + 2} layers`, buffs: [buff], n: i + 2 }, [], new Map([[buff, i + 2]])));
    out = combine(out, [NO_VARIANT, ...layers]);
  }
  return out;
}

/** The hit with each listed-once layered buff's effects at the variant's layer count. */
function withLayers(hit: LogHit, layers: ReadonlyMap<string, number>): LogHit {
  if (layers.size === 0) return hit;
  const scale = (e: LogEffect): LogEffect => {
    const n = layers.get(e.buff);
    return n === undefined ? e : { ...e, value: e.value * n };
  };
  return { ...hit, effects: hit.effects.map(scale), boundaryEffects: hit.boundaryEffects.map(scale) };
}

/**
 * The logged hit a Combustion tick keeps its attacker side from (effects.ts
 * SNAPSHOT_ZONES): the latest Heat reaction's initial hit by the tick's
 * operator within a Combustion's duration before it, or null (a forced
 * Combustion has no initial hit: the tick's own effects are used).
 */
function combustionSource(fx: LogFixture, tick: LogHit): LogHit | null {
  const ms = ((STATUS_FRAMES.combustion[0] as number) / FPS) * 1000;
  let found: LogHit | null = null;
  for (const h of fx.hits) {
    const r = parseReactionEvent(h.event);
    if (h.operator === tick.operator && r?.kind === "reaction" && r.element === "fire" && h.t <= tick.t && tick.t - h.t <= ms && (!found || h.t >= found.t)) found = h;
  }
  return found;
}

/**
 * The logged hit a Combustion tick's snapshot reads the log's listing at (its zones: combustion-snapshot-zones), under the
 * engine's reading of combustion-snapshot: `application`, its application's hit (combustionSource, as snapshotHit
 * reads it); `last-tick`, the timeline's own (situation.ts retakeTickSnapshots), the tick before it of the same
 * Combustion where the log has one (its operator's latest logged tick after the Combustion's application: the
 * replay's, else the logged application hit), else the application's. 2495 (Kay's forced Combustions, Liino's Bedazzling
 * Night Debut layers): each tick's value has the layers the log lists at the tick before it, 8 of 8, while Kay's own
 * hits between read the tick's own listing (58.57 s, 59.03 s: one layer gone before the 59.16 s tick, which still has
 * it); scripts/probes/ticks/listing-snapshots.ts counts every log's. Null: the tick's own listing (a forced
 * Combustion's first tick). Several-targets fights keep the application's (another target's tick may sit before it).
 */
export function tickSnapshotSource(fx: LogFixture, tick: LogHit, replay: Pick<BuffReplay, "assume" | "reactions"> | null): { readonly hit: LogHit; readonly application: boolean } | null {
  const source = combustionSource(fx, tick);
  if (readingOf(replay?.assume ?? {}, "combustion-snapshot") !== "last-tick" || fx.severalTargets) return source ? { hit: source, application: true } : null;
  const tickFrame = Math.round((tick.t / 1000) * FPS);
  let applied = source?.t ?? -Infinity;
  for (const r of replay?.reactions ?? []) {
    if (r.kind === "reaction" && r.status === "combustion" && r.operator === tick.operator && r.frame <= tickFrame) applied = Math.max(applied, (r.frame / FPS) * 1000);
  }
  let before: LogHit | null = null;
  for (const h of fx.hits) {
    if (h.operator !== tick.operator || h.t >= tick.t || h.t <= applied || parseReactionEvent(h.event)?.kind !== "combustionTick") continue;
    if (!before || h.t > before.t) before = h;
  }
  if (before) return { hit: tickTaken(before), application: false };
  return source ? { hit: source, application: true } : null;
}

/**
 * A tick's listing as the snapshot it took reads it: with the buffs that ended at its ms (boundary entries since before
 * it, whose buff it no longer lists), which the tick, taken inside the batch the log flushes at that ms, still saw.
 * 0c14: Ardelia's potential ATK (buff_chr_0024_deepfin_potential_3) is listed to 32.53 s and gone from the 32.64 s tick's
 * listing (a boundary entry there), yet the 34.09 s tick has it (4592) and the 35.08 s one hasn't (4234).
 */
function tickTaken(tick: LogHit): LogHit {
  const listed = new Set(tick.effects.map((e) => e.buff));
  const ended = collapseRepeats(tick.boundaryEffects.filter((e) => e.since !== undefined && e.since < tick.t && !listed.has(e.buff)));
  return ended.length ? { ...tick, effects: [...tick.effects, ...ended], boundaryEffects: tick.boundaryEffects.filter((e) => !ended.includes(e)) } : tick;
}

/**
 * A Combustion's application hit (combustionSource) as its ticks' snapshot reads it: with the buffs the Combustion's
 * own application creates (timeline/situation.ts retakeCombustionSnapshots), which the log lists at that hit's
 * boundary. Its boundary buffs the tick lists inside it count as its effects, once each (a refresh lists two
 * instances); pending/zmdlogs-c7790d76a4f0.json at 9882 ms (ticks 11673, 12608 ms).
 */
function snapshotHit(source: LogHit, tick: LogHit): LogHit {
  const onTick = new Set(tick.effects.map((e) => e.buff));
  const created = collapseRepeats(source.boundaryEffects.filter((e) => onTick.has(e.buff) && !source.effects.some((x) => x.buff === e.buff)));
  if (!created.length) return source;
  return { ...source, effects: [...source.effects, ...created], boundaryEffects: source.boundaryEffects.filter((e) => !created.some((x) => x.buff === e.buff)) };
}

/** One way an unlogged buff may stand at a hit: its modifiers then. */
export interface BuffOption {
  readonly label: string;
  readonly buff: string;
  readonly layers: number;
  readonly modifiers: readonly Modifier[];
}

/** Zones a crit decides: ZMDLogs lists no effect in them (no fixture has one). */
const CRIT_ZONES = new Set(["critRate", "critDamage"]);

const signature = (mods: readonly Modifier[]) => JSON.stringify(mods.map(({ source: _s, ...m }) => m).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));

/**
 * What ZMDLogs never lists of an operator's own kit buffs (its own and what
 * it wears; batch 4 L3): the crit-zone part of every buff (no fixture has a
 * crit entry), and all of a buff whose game buff the log never names (an
 * `endsWithCast` one included). Each buff's options: 1 up to its maximum
 * layers and, where a modifier's condition is one only a fight decides,
 * each such branch alone. Crit Rate is left out (the check knows whether a
 * hit crit), and so are buffs a cast consumes (unloggedCastBuffs), on the
 * enemy, or Link.
 */
export function unloggedOwnBuffs(data: GameData, fx: LogFixture, build: Build, panel: StatPanel): BuffOption[][] {
  data = fixtureData(data, fx);
  const kit = effectiveKit(data, build);
  if (!kit) return [];
  const listed = new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects, ...h.unquantified].map((e) => e.buff)));
  const out: BuffOption[][] = [];
  for (const def of kit.buffs) {
    // A buff without modifiers (a timer: Lifeng's p5_timer, whose tick interval is 0 below P5) can't change a hit.
    if (def.target === "enemy" || def.consumedBy || def.link || def.modifiers.length === 0) continue;
    const source = kitBuffSource(kit, def.id);
    if (!source) continue;
    const critOnly = !def.gameBuff || listed.has(def.gameBuff);
    let max: number;
    try {
      max = applyBuff(data, build, panel, source, def, 0)?.maxLayers ?? 1;
    } catch (e) {
      if (!readingDoesNotApply(e)) throw e;
      continue; // its values need a fight
    }
    const options: BuffOption[] = [];
    const seen = new Set<string>();
    for (let n = 1; n <= Math.min(max, 12); n++) {
      // A condition is decided when the build decides it, and the buff's own layers (n here) whatever the others' are.
      const judge = (when: NonNullable<Modifier["when"]>, others: number) => {
        const layers = (id: string) => (id === def.id ? n : others);
        try {
          return test(when, evalContext(data, build, panel, source, { team: fx.team, buffLayers: layers, buffActive: (id) => layers(id) > 0 }));
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e;
          return undefined; // it reads what only a fight knows
        }
      };
      const decided = (m: Modifier): boolean | undefined => {
        if (!m.when) return true;
        const [none, many] = [judge(m.when, 0), judge(m.when, 99)];
        return none === many ? none : undefined;
      };
      let mods: Modifier[];
      try {
        mods = kitBuffModifiers(data, build, panel, def.id, n);
      } catch (e) {
        if (!readingDoesNotApply(e)) throw e;
        break; // its values need a fight
      }
      mods = mods.filter((m) => m.zone !== "critRate" && (!critOnly || CRIT_ZONES.has(m.zone)) && decided(m) !== false);
      const strip = ({ when: _w, ...m }: Modifier): Modifier => m;
      const sure = mods.filter((m) => decided(m) === true).map(strip);
      const branches = [...new Set(mods.filter((m) => decided(m) === undefined).map((m) => JSON.stringify(m.when)))];
      const sets = branches.length === 0 ? [{ mods: sure, branch: null as number | null }] : branches.map((b, i) => ({ mods: [...sure, ...mods.filter((m) => JSON.stringify(m.when) === b).map(strip)], branch: i + 1 }));
      for (const s of sets) {
        const k = signature(s.mods);
        if (s.mods.length === 0 || seen.has(k)) continue;
        seen.add(k);
        options.push({ label: `unlogged own ${def.id}${n > 1 ? ` ×${n}` : ""}${s.branch !== null ? ` (branch ${s.branch})` : ""}${critOnly ? " crit part" : ""}`, buff: def.id, layers: n, modifiers: s.mods });
      }
    }
    if (options.length) out.push(options);
  }
  return out;
}

/** Above this many combinations of unlogged own buffs at a hit, each buff is tried alone. */
const MAX_OWN_COMBINATIONS = 64;

/** The unlogged own buffs' variants at one logged hit: none first, then their combinations, keeping only what can act on the hit (its element; crit parts on hits that may crit). */
export function ownBuffVariants(options: readonly BuffOption[][], hit: LogHit): Variant[] {
  const fits = (m: Modifier) => (m.element === undefined || m.element === hit.element) && !(hit.crit === false && CRIT_ZONES.has(m.zone));
  const perBuff = options
    .map((list) => {
      const seen = new Set<string>();
      return list.flatMap((o) => {
        const modifiers = o.modifiers.filter(fits);
        const k = signature(modifiers);
        if (modifiers.length === 0 || seen.has(k)) return [];
        seen.add(k);
        return [variant({ kind: "unloggedOwnBuff", label: o.label, buffs: [o.buff], n: o.layers }, modifiers)];
      });
    })
    .filter((l) => l.length > 0);
  const combinations = perBuff.reduce((n, l) => n * (l.length + 1), 1);
  if (combinations > MAX_OWN_COMBINATIONS) return [NO_VARIANT, ...perBuff.flat()];
  return perBuff.reduce<Variant[]>((acc, l) => combine(acc, [NO_VARIANT, ...l]), [NO_VARIANT]);
}

/** The replay doesn't know a fact about a logged hit (BuffReplay castFacts / landing): why, for the labels of the alternatives tried instead. */
export interface Undecided {
  readonly unknown: string;
}

/** The facts the replay has of a logged hit's cast, or why it has none (no replay: `zmdlogs check --log-buffs`). */
function castFactsOf(replay: Pick<LogBuffReplay, "replay"> | null, cast: Pick<LoggedCast, "operator" | "skillId" | "start" | "kind"> | undefined): ReplayCastFacts | Undecided {
  if (!replay) return { unknown: "no replay" };
  if (!cast) return { unknown: "a hit the placement doesn't place" };
  return replay.replay.castFacts(cast);
}

/** One fact of a cast's (castFactsOf), or why the replay doesn't know it. */
function castFact<K extends "link" | "windowCount" | "consumed">(facts: ReplayCastFacts | Undecided, key: K): ReplayCastFacts[K] {
  return "unknown" in facts ? facts : facts[key];
}

/** Link's multiplier on a battle skill's or ultimate's hits at `n` stacks. */
const linkModifier = (kind: "battle" | "ultimate", n: number): Modifier => ({ zone: "multiplicative", value: linkValue(kind, n), source: `Link (${n})` });

/**
 * Link stacks on a battle-skill or ultimate hit, which ZMDLogs doesn't list: the stacks its cast used in the replay
 * of the logged casts (Cast.link: the timeline's Link sources, B1), no assumption. Where the replay can't say (`facts`
 * undecided: a cast it couldn't make, or no replay), none and 1–4 are tried, labelled with why.
 */
export function linkVariants(kind: SkillType | null, link: Fact<number>): Variant[] {
  if (kind !== "battle" && kind !== "ultimate") return [NO_VARIANT];
  if ("value" in link) return link.value > 0 ? [{ ...NO_VARIANT, modifiers: [linkModifier(kind, link.value)] }] : [NO_VARIANT];
  return [NO_VARIANT, ...[1, 2, 3, 4].map((n): Variant => variant({ kind: "link", label: `Link ${n} (the replay can't say: ${link.unknown})`, n }, [linkModifier(kind, n)]))];
}

/** Most layers of an unquantified buff tried from a kit. */
const MAX_KIT_LAYERS = 16;

/**
 * An unquantified buff (the log, or a hand annotation, says it acts but not
 * how much) valued from its source's kit: the kit buff, among the source's
 * own and what it wears, that stands for the game buff (KitBuff.gameBuff),
 * with its modifiers at the source's build, 1 up to its maximum layers.
 * Null when no kit buff stands for it (or its values need a fight).
 */
export function unquantifiedFromKit(data: GameData, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>, u: LogHit["unquantified"][number]): Variant[] | null {
  const member = panels.get(u.source);
  const kit = member ? effectiveKit(data, member.build) : undefined;
  if (!member || !kit) return null;
  for (const def of kit.buffs) {
    if (def.gameBuff !== u.buff) continue;
    const source = kitBuffSource(kit, def.id);
    if (!source) continue;
    const out: Variant[] = [];
    const seen = new Set<string>();
    try {
      const max = applyBuff(data, member.build, member.panel, source, def, 0)?.maxLayers ?? 1;
      for (let n = 1; n <= Math.min(max, MAX_KIT_LAYERS); n++) {
        const modifiers = kitBuffModifiers(data, member.build, member.panel, def.id, n);
        const k = signature(modifiers);
        if (modifiers.length === 0 || seen.has(k)) continue;
        seen.add(k);
        out.push(variant({ kind: "unquantifiedFromKit", label: `unquantified ${u.buff} from kit ${def.id}${n > 1 ? ` ×${n}` : ""}`, buffs: [u.buff, def.id], n }, modifiers));
      }
    } catch (e) {
      if (!readingDoesNotApply(e)) throw e;
      continue; // its values need a fight
    }
    if (out.length) return out;
  }
  return null;
}

/** The kit-buff replay of a logged fight (buffreplay.ts) and what it makes of the logged hits. */
export interface LogBuffReplay {
  readonly replay: BuffReplay;
  readonly replayed: ReplayedHits;
  readonly runs: readonly DisagreementRun[];
  /**
   * The placement the replay was made from (under its readings): checkLog and engineHits take it when given the replay
   * and no placement of their own (round 20, the break-placement report point 1: checkLog placed the fight again under
   * the defaults beside a replay made under other readings, found only by a hand-made trace).
   */
  readonly placement?: Placement;
  /**
   * How many replays the fight took (TARGET_REPLAYS: 1 with one enemy's statuses, then one per assignment while the
   * check's differs from the replay's), where its statuses are per target (round 22, the check-targets report point 1:
   * nothing said how many it took; `zmdlogs hits --targets` prints it).
   */
  readonly targetReplays?: number;
  /**
   * Each of those replays, the first included (the last is `replay`), where the statuses are per target: `zmdlogs replay
   * --targets` reads each pass's landingTargets entries against its landings (round 27, the shielded-slugs report point
   * 1: a rule's entries whose landing vanished were found by three scratch scripts). Record-only.
   */
  readonly targetPasses?: readonly BuffReplay[];
}

/** A logged arts reaction's level, at the replay's landing of it (TimelineScenario.loggedReactionLevels). */
type ReactionLevel = NonNullable<TimelineScenario["loggedReactionLevels"]>[number];

/** Replays at most, the first included: each may show levels the last one's readings left open (a Corrosion's level changes later hits). */
const REACTION_LEVEL_PASSES = 3;

/**
 * The arts reaction levels (Combustion, Electrification, Solidification, Corrosion) a log shows, at the replay's
 * landings of its logged reaction hits. A logged reaction hit carries the reaction's damage, which its level sets
 * (reactionBase: 0.8 + 0.8 × stacks), so the levels whose engine readings of it (engineReadings: levels 1-4 among
 * them) fit the logged value (±1) are those the log allows: one alone is the log's level; of several, the one the
 * logged hits' inflictions give (reactioncheck.ts checkReactions), if it is among them; otherwise the log doesn't say,
 * and the replay keeps its own. The replay's enemy can hold another stack count than the game's: a cast's hit it lands
 * that the log doesn't show (4a64e58e75ad: Xaihi's battle skill at 33.3 s, a Cryst stack that makes Arcane's Corrosion
 * at 52982 ms level 2, logged level 1), or two operators' landings at one frame in another order (3f78ceb15bc3 at
 * 45458 ms: Arcane's ultimate before Xaihi's Cryst, so her Corrosion at 46994 ms is level 1, logged level 2).
 */
export function loggedReactionLevels(data: GameData, fx: LogFixture, placement: Placement, replay: BuffReplay): ReactionLevel[] {
  data = fixtureData(data, fx);
  const reactionHits = fx.hits.filter((h) => parseReactionEvent(h.event)?.kind === "reaction");
  if (reactionHits.length === 0) return [];
  const c = engineCheck(data, fx, replay);
  let byInflictions: ReturnType<typeof checkReactions> | null = null;
  const out: ReactionLevel[] = [];
  for (const h of reactionHits) {
    const e = engineReadings(c, h, hitPlace(data, fx, placement, null, h));
    const landing = e.landing;
    if ("unknown" in landing || landing.inputs?.kind !== "status") continue;
    const own = landing.inputs.reaction.stacks;
    const fitting = new Set(e.readings.filter((r) => Math.abs(r.predicted - h.value) <= 1).map((r) => r.assumptions.find((a) => a.kind === "stacks")?.n ?? own));
    let level: number | null = null;
    if (fitting.size === 1) level = [...fitting][0] as number;
    else if (fitting.size > 1) {
      byInflictions ??= checkReactions(data, fx);
      const element = landing.inputs.reaction.element;
      const m = byInflictions.matched.find((x) => x.loggedT === h.t && x.predicted.kind === "reaction" && x.predicted.operator === h.operator && x.predicted.element === element);
      if (m && m.predicted.kind === "reaction" && fitting.has(m.predicted.level)) level = m.predicted.level;
    }
    if (level !== null) out.push({ operator: h.operator, element: landing.inputs.reaction.element as ReactionLevel["element"], frame: landing.frame, level });
  }
  return out;
}

/**
 * At most how many replays a fight with the statuses per target is made with (target-statuses `per-target`): the
 * first with one enemy, the second on its assignment, and again on the assignment the check reads from the last one
 * (its ids the replay's: enginecheck.ts SECOND_PASS_TARGETS `mapped`) while that puts a hit on another target than
 * the replay was made on. 6339 and 9c6e: the second assignment is the first, two replays; 7b54: the second puts its
 * hits from 16.36 s on other slugs (Laevatain's 1701 attack 2 on a slug of its own, as its value reads in the second
 * replay, where the first had both of that ms's attack 2 hits on one, neither fitting), the third replay is made on it
 * and its assignment is the same (every hit with a landing on one of its landing's targets, 55 of 210 not before;
 * 7b54 |damage error| 4.0 → 2.8%, no verdict moved: the slugs' kit buffs alike, no status the check reads per target).
 * Two: the second replay only (to 2026-11-27).
 */
export const TARGET_REPLAYS: number = 3;

/** Whether two assignments put every hit on the same target. */
function sameTargets(a: TargetAssignment, b: TargetAssignment): boolean {
  if (a.of.size !== b.of.size) return false;
  for (const [h, t] of a.of) if (b.of.get(h)?.target !== t.target) return false;
  return true;
}

export function logBuffReplay(data: GameData, fx: LogFixture, placementOrOpts?: Placement | LogReplayOptions, opts: Pick<ReplayOptions, "assume" | "trace" | "probe"> = {}): LogBuffReplay {
  data = fixtureData(data, fx);
  // Either form (away-and-presses report point 5: `logBuffReplay(data, fx, { assume })` passed the readings as the
  // placement, and the replay ran on the defaults without a word): an options object as the third argument is taken
  // as such; with a placement, the options come fourth, as before.
  if (placementOrOpts !== undefined && !isPlacement(placementOrOpts)) {
    if (Object.keys(opts).length) throw new Error("logBuffReplay: options given twice (as the third argument and the fourth)");
    const { placement: given, ...rest } = placementOrOpts;
    return logBuffReplay(data, fx, given ?? placeHits(data, fx, rest.assume), rest);
  }
  // A reading of the data itself (engine assumption combo-curve): the placement's stop lists and the replay's timeline
  // must read the same curve, so the data must already be under it (combo-hold report point 3: a call with the raw data
  // mixed the two silently; the views, snapshotEntry and hitRecords wrap it at their entry).
  if (withCurveReading(data, opts.assume) !== data) throw new Error(`logBuffReplay under combo-curve ${opts.assume && "combo-curve" in opts.assume ? readingOf(opts.assume, "combo-curve") : "(the default)"}: the game data is under another of its readings, so the placement and the replay would read two curves; pass withCurveReading(data, assume) (@efsim/engine), and a placement made from it`);
  const placement = placementOrOpts ?? placeHits(data, fx, opts.assume);
  // The test suites' memo (replaymemo.ts, round 57; off elsewhere): the same replay of a placement the memo made, under
  // the same readings (none and `{}` alike, round 65: readingsPart), with no trace or probe.
  if (opts.trace === undefined && opts.probe === undefined) return memoized("logBuffReplay", data, fx, [readingsPart(opts.assume)], [placement], () => replayOfPlacement(data, fx, placement, opts));
  return replayOfPlacement(data, fx, placement, opts);
}

/** logBuffReplay of a placement: the replay's passes, the target replays, the replayed hits. */
function replayOfPlacement(data: GameData, fx: LogFixture, placement: Placement, opts: Pick<ReplayOptions, "assume" | "trace" | "probe">): LogBuffReplay {
  const passes = (more: Pick<ReplayOptions, "targets">): BuffReplay => {
    const base = { ...opts, ...more };
    let replay = replayKitBuffs(data, fx, placement, base);
    // Again with the levels the log shows where the replay's differ, until it has them all (REACTION_LEVEL_PASSES).
    const levels = new Map<string, ReactionLevel>();
    for (let pass = 1; pass < REACTION_LEVEL_PASSES; pass++) {
      const own = new Map(replay.hits.filter((h) => h.skillId === "reaction:reaction" && h.inputs?.kind === "status").map((h) => [`${h.operator}|${h.element}|${h.frame}`, (h.inputs as Extract<LandingInputs, { kind: "status" }>).reaction.stacks]));
      const shown = loggedReactionLevels(data, fx, placement, replay).filter((l) => own.get(`${l.operator}|${l.element}|${l.frame}`) !== l.level);
      if (shown.length === 0) break;
      for (const l of shown) levels.set(`${l.operator}|${l.element}|${l.frame}`, l);
      replay = replayKitBuffs(data, fx, placement, { ...base, reactionLevels: [...levels.values()] });
    }
    // With the holds placed (hidden-holds `placed`), Corrosion's ramp as one more clock: the steps the logged hits read
    // (rampsteps.ts) bound the holds, and the replay is made again with them.
    if (replay.hiddenHolds) {
      const bounds = rampBounds(corrosionRamp(data, fx, placement, replay));
      if (bounds.length) replay = replayKitBuffs(data, fx, placement, { ...base, reactionLevels: [...levels.values()], holdBounds: bounds });
    }
    return replay;
  };
  let replay = passes({});
  let made = 1;
  const passList: BuffReplay[] = [replay];
  // The statuses per target (target-statuses `per-target`, a fight read per target): the replay again, each logged
  // landing on the targets the first one's assignment put its hits on (enginecheck.ts replayTargets), each kill its
  // target's death; the check reads the second one on that assignment (docs/design/data.md "Statuses per target"),
  // and again on the assignment the check reads from it while that differs (TARGET_REPLAYS).
  if (statusesPerTarget(fx, opts.assume)) {
    for (let pass = 1; pass < TARGET_REPLAYS; pass++) {
      const targets = replayTargets(engineCheck(data, fx, replay));
      if (!targets || (replay.targets && sameTargets(replay.targets.assignment, targets.assignment))) break;
      replay = passes({ targets });
      made++;
      passList.push(replay);
    }
  }
  const replayed = replayedHits(fx, replay);
  return { replay, replayed, runs: disagreementRuns(fx, replayed), placement, ...(statusesPerTarget(fx, opts.assume) ? { targetReplays: made, targetPasses: passList } : {}) };
}

/** logBuffReplay's options in one object (its third argument): the placement (default placeHits), the readings and the traces. */
export interface LogReplayOptions extends Pick<ReplayOptions, "assume" | "trace" | "probe"> {
  readonly placement?: Placement;
}

const isPlacement = (x: Placement | LogReplayOptions): x is Placement => "hits" in x && "casts" in x && x.hits instanceof Map;

/** Corrosion's ramp as the logged hits read it at the replay's landings (rampsteps.ts rampSteps; `zmdlogs ramp`). */
export function corrosionRamp(data: GameData, fx: LogFixture, placement: Placement, replay: BuffReplay): RampStep[] {
  data = fixtureData(data, fx);
  const applications = replay.reactions.flatMap((r) => (r.kind === "reaction" ? [{ operator: r.operator, frame: r.frame, status: r.status as string }] : []));
  if (!applications.some((a) => a.status === "corrosion")) return [];
  const c = engineCheck(data, fx, replay);
  const holds = replay.hiddenHolds?.holds ?? [];
  const held = (from: number, to: number) => (holds.filter((x) => x.frame >= Math.round((from * FPS) / 1000) && x.frame < Math.round((to * FPS) / 1000)).reduce((n, x) => n + x.frames, 0) * 1000) / FPS;
  return rampSteps(c, fx, (h) => hitPlace(data, fx, placement, { replay }, h), held, applications);
}

const NO_LAYERS: ReadonlyMap<string, number> = new Map();

/** The log's entry for Stagger's own multiplier (the pipeline adds it from DamageOptions.staggered). */
const STAGGER_BUFF = /^buff_common_poise_break_damage_taken_scale$/;

/** The assumption a match carries when only the log's own buff listing fits it, not the engine's reading (the fallback). */
export const LOG_LISTING = "the log's buff listing";

export interface CheckLogOptions {
  /**
   * Whose word decides the kit buffs (those a kit defines with a game buff the log lists): the kit-buff replay's
   * (default: the engine's triggers on the logged casts, buffreplay.ts), or the log's own listing (as before 2026-10-22).
   */
  readonly buffs?: "replay" | "log";
  /**
   * A replay already made for this fixture: logBuffReplay's whole result (LogBuffReplay), not its `.replay` field (a
   * BuffReplay), which checkLog refuses by name (round 48, the round-47-statuses-and-bias report point 3: a test passed
   * `{ replay: run.replay }` and read "Cannot read properties of undefined (reading 'castFacts')" deep in the check).
   * `logReplay` is the same option under a name that says so; `replay` is kept for the callers that use it.
   */
  readonly logReplay?: LogBuffReplay;
  readonly replay?: LogBuffReplay;
  /** The engine's readings of every hit already made for this replay (engineHits). */
  readonly engineHits?: EngineHits;
  /** The placement the replay was made from (placeHits, under the run's readings); absent: placed again at the defaults. */
  readonly placement?: Placement;
  /**
   * false: without the engine's readings, the log's listing with the replay's decisions alone, its readings keeping their
   * classes (the check before 2026-10-25; for testing the fallback's readings on their own). Default: the engine first.
   */
  readonly engine?: false;
}

/** The engine's readings of a logged hit at its landing (enginecheck.ts engineReadings). */
export type EngineHit = ReturnType<typeof engineReadings>;
export type EngineHits = ReadonlyMap<LogHit, EngineHit>;

/** The engine's readings of every logged hit of a fixture, at their landings in the replay. */
export function engineHits(data: GameData, fx: LogFixture, replay: LogBuffReplay, placement: Placement = replay.placement ?? placeHits(data, fx)): EngineHits {
  data = fixtureData(data, fx);
  const c = engineCheck(data, fx, replay.replay);
  return new Map(fx.hits.map((h) => [h, engineReadings(c, h, hitPlace(data, fx, placement, replay, h))]));
}

/**
 * Verdicts for every logged hit (docs/design/data.md, "The log check's rule"). First the engine's readings at the hit's
 * landing in the replay (enginecheck.ts engineReadings: the engine's damage path, the log supplying only what the
 * engine can't produce): the first within ±1 is a plain match, or an assumed one where it takes for granted what the
 * replay's timing or facts leave open. Where none fits, or the replay has no landing for the hit, the log's own
 * listing (the readings below, as before 2026-10-25): a match there is a fallback, labelled with why the engine's
 * reading didn't serve; it doesn't verify an operator.
 */
export function checkLog(data: GameData, fx: LogFixture, options: CheckLogOptions = {}): HitVerdict[] {
  data = fixtureData(data, fx);
  const given = options.logReplay ?? options.replay;
  if (given !== undefined && (given as Partial<LogBuffReplay>).replay === undefined) {
    throw new Error("checkLog: its `replay` (or `logReplay`) option takes logBuffReplay(data, fx, …) itself (a LogBuffReplay), not its `.replay` (a BuffReplay): pass `{ replay: run }` where `run = logBuffReplay(…)`");
  }
  const opts: CheckLogOptions = given !== undefined ? { ...options, replay: given } : options;
  const team = teamPanels(data, fx);
  const panels = team.panels;
  const target = { enemy: fx.enemy.id, level: fx.enemy.level };
  const caps = kitStackCaps(data, panels);
  const auras = unloggedEnemyAuras(data, fx, panels);
  const finisher = finisherModifier(data, fx.enemy.id);
  // The fight-wide modifiers no log lists (a stage team buff's DMG bonus, Tower 25's combo DMG): the listing's readings
  // take them as the replay's do (its landing's modifiers carry them from timeline/context.ts), both through engine
  // stage.ts fightModifiers (enginecheck.ts unlistedModifiers).
  const enemyData = data.enemies[fx.enemy.id];
  // The replay's own placement where only the replay is given (LogBuffReplay.placement): one placement of the fight.
  const placement = opts.placement ?? opts.replay?.placement ?? placeHits(data, fx);
  // The hits as the replay decides their kit buffs; with `buffs: "log"`, as logged.
  const replay = opts.buffs === "log" ? null : (opts.replay ?? logBuffReplay(data, fx, placement));
  const byEngineHit = replay && opts.engine !== false ? (opts.engineHits ?? engineHits(data, fx, replay, placement)) : null;
  const replayed = replay?.replayed ?? null;
  const asReplayed = (h: LogHit) => replayed?.hits.get(h) ?? h;
  const noneDecided: ReadonlySet<string> = new Set();
  const killing = killingBlows(data, fx);
  // What a Combustion tick keeps from its snapshot (combustion-snapshot-zones).
  const tickZones = combustionTickZones(readingOf(replay?.replay.assume ?? {}, "combustion-snapshot-zones"));
  const ownBuffs = new Map([...panels].map(([op, m]) => [op, unloggedOwnBuffs(data, fx, m.build, m.panel)]));
  const fromKits = new Map<string, Variant[] | null>();
  const valued = (u: LogHit["unquantified"][number]) => {
    const k = `${u.source}|${u.buff}`;
    if (!fromKits.has(k)) fromKits.set(k, unquantifiedFromKit(data, panels, u));
    return fromKits.get(k) ?? null;
  };
  return fx.hits.map((logged): HitVerdict => {
    const hit = asReplayed(logged);
    // The buffs the replay sets at the hit (decidedAt) and those it gives layers (layersAt): their layers aren't tried.
    const layersHere = replayed?.layersAt.get(logged) ?? NO_LAYERS;
    const decided = layersHere.size ? new Set([...(replayed?.decidedAt.get(logged) ?? []), ...layersHere.keys()]) : (replayed?.decidedAt.get(logged) ?? noneDecided);
    const member = team.at(hit.operator, hit.t);
    const reaction = parseReactionEvent(hit.event);
    const found = reaction || !member ? [] : findHits(data, member.build, hit.event);
    if (!member || (found.length === 0 && !reaction)) return { kind: "uncovered", hit: logged };
    const actual = hit.uncapped ?? hit.value;
    const stackOptions = reaction && reaction.kind !== "burst" ? [1, 2, 3, 4] : [1];
    // A Combustion tick's attacker side is its application's or the tick's before it (takeAtkSnapshot, combustion-snapshot;
    // fixtures/zmdlogs-4e5e1390085e.json 66004–68449 ms): tickSnapshotSource.
    const applied = reaction?.kind === "combustionTick" ? tickSnapshotSource(fx, logged, replay?.replay ?? null) : null;
    const snapshotOf = (version: (h: LogHit) => LogHit, tick: LogHit) => (applied ? (applied.application ? snapshotHit(version(applied.hit), tick) : version(applied.hit)) : null);
    const predicted: number[] = [];
    // What the log never lists (batch 4 L3): the operator's own unlogged buffs and crit parts, and Link on a battle skill's or
    // ultimate's hits (the replay's, or tried where it can't say), each tried after every reading without them.
    const kit = effectiveKit(data, member.build);
    const placed = placement.hits.get(logged);
    const kind = placed ? placed.cast.kind : (kit?.skills.find((s) => found.some(([f]) => f.skillId === s.skillId))?.kind ?? null);
    const castFacts = castFactsOf(replay, placed?.cast);
    const link = linkVariants(kind, castFact(castFacts, "link"));
    const stackMax = (id: string) => kit?.stacks.find((x) => x.id === id)?.max ?? 4;
    // The hit's landing in the replay: its kit hit, and the facts its values read there (BuffReplay.landing).
    const landedHit = reaction ? null : replay ? replay.replay.landing(logged) : { unknown: "no replay" };
    const landedHits = landedHit && !("unknown" in landedHit) ? found.filter(([s, h]) => h.id === landedHit.hitId && s.skillId === landedHit.skillId) : [];
    const landing = landedHit && !("unknown" in landedHit) && landedHit.facts && landedHits.length ? { facts: landedHit.facts } : null;
    const landingWhy = landedHit && "unknown" in landedHit ? landedHit.unknown : "a landing the kit hits don't name";
    const corrosionHere = corrosionAt(landedHit);
    // The engine's readings at the hit's landing (enginecheck.ts), before any of the log's listing.
    const byEngine = byEngineHit?.get(logged) ?? null;
    const engineFirst = byEngine?.readings.find((r) => Math.abs(r.predicted - actual) <= 1) ?? null;
    const engineReadingsTried = byEngine?.readings.length ?? 0;
    const engineMatching = byEngine?.readings.filter((r) => Math.abs(r.predicted - actual) <= 1).length ?? 0;
    if (byEngine) for (const r of byEngine.readings) if (Math.abs(r.predicted - actual) > 1) predicted.push(r.predicted);
    // Why the fallback (the log's listing) is read: the engine has no landing, or no reading of it fits.
    const engineWhy = !byEngine ? "no replay" : "unknown" in byEngine.landing ? byEngine.landing.unknown : `no engine reading fits (${byEngine.readings[0]?.predicted ?? "none"})`;
    /**
     * Every reading of one version of the hit (the replay's, or the log's): the first that matches (its assumptions), and
     * how many readings gave a value and how many of them matched (all are tried, so a match's strength shows).
     */
    const search = (version: LogHit, decided: ReadonlySet<string>, snapshotOf: LogHit | null, zones = tickZones): { first: { predicted: number; assumptions: Assumption[] } | null; tried: number; matching: number; corrosionBracket: () => boolean } => {
      let first: { predicted: number; assumptions: Assumption[] } | null = null;
      let tried = 0;
      let matching = 0;
      // The hit as read: without logged effects that are the hitter's food buffs (its panel has them).
      const hit = withoutOwnFood(data, fx, version);
      const snapshotFrom = snapshotOf ? withoutOwnFood(data, fx, snapshotOf) : null;
      const unloggedOwn = reaction ? [NO_VARIANT] : combine(ownBuffVariants(ownBuffs.get(hit.operator) ?? [], hit), link);
      // Unquantified buffs a kit values (unquantifiedFromKit), each absent first; not one the hit also lists with values (those stand for it).
      const listedHere = new Set([...hit.effects, ...hit.boundaryEffects].map((e) => e.buff));
      const quantified = hit.unquantified
        .filter((u) => !isCorrosionBuff(u.buff) && !listedHere.has(u.buff))
        .map(valued)
        .filter((v): v is Variant[] => v !== null)
        .reduce<Variant[]>((acc, v) => combine(acc, [NO_VARIANT, ...v]), [NO_VARIANT]);
      // Whole-hit assumptions (enemy auras the log doesn't list, layers of a buff it lists once), the plain reading first:
      // a hit that matches without them keeps matching as before; so do readings with part of a repeated boundary buff's instances, after all others.
      const variants = combine(quantified, combine(unloggedOwn, combine(auras, layerVariants(data, hit, caps, decided))));
      type Options = (category: HitCategory) => { crit: "always" | "never"; staggered: boolean; modifiers: Modifier[] };
      type Reading = { assumptions: Assumption[]; r: { exact: number } };
      /** One reading of a kit hit with its situation, cast buffs and finisher; null when it doesn't apply (the hit is ruled out, or a value needs what the situation doesn't say). */
      const reading = (s: { skillId: string }, h: KitHit, options: Options, mods: readonly Modifier[], situation: Situation, assume: boolean): HitDamage | null => {
        try {
          const base = options(h.reaction?.kind ?? h.damageType);
          const own = isFinisher(data, member.build, s.skillId, h) ? [finisher] : [];
          return computeHit(data, member.build, member.panel, target, s, h, { ...base, modifiers: [...base.modifiers, ...mods, ...own], situation, assumeUnknown: assume });
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e;
          return null;
        }
      };
      /**
       * The readings from the hit's landing in the replay, for the kit hit it landed: the situation its values and
       * conditions read there on its operator's side (LandingFacts: own stacks, own buff layers, who was controlled,
       * Link), no assumption. The enemy's side (its inflictions and Vulnerable, the stacks a hit consumed) isn't taken
       * from the replay yet (its inflictions aren't checked against the log's reactions: 0eef / dbae Typhoeus' bursts
       * consume an infliction the replay doesn't have): what values read of it is tried, labelled. Conditions the
       * situation leaves open are read both ways (assumed). Null without a landing, or when no reading applies: the
       * tried readings then. The placement's other kit hits for the event are tried as before (the landed one can be
       * wrong where a player's timing chooses: Rossi's perfect combo in 4e5e).
       */
      const fromLanding = (c: Candidate, options: Options): Reading[] | null => {
        if (!landing) return null;
        const facts = landing.facts;
        const out: Reading[] = [];
        const enemyWhy = "the enemy's side isn't taken from the replay";
        for (const [s, h] of landedHits) {
          const reads = valueReads(h);
          for (const unlogged of castBuffVariants(data, member.build, member.panel, h.damageType, castFact(castFacts, "consumed"))) {
            for (const { eventCount, why } of eventCounts(h, castFact(castFacts, "windowCount"))) {
              for (const va of [{ assumption: null, label: null }, ...valueAssumptions({ ...reads, stacks: [] }, stackMax)]) {
                const situation: Situation = {
                  team: fx.team, stacks: facts.stacks, castLink: facts.castLink, controlled: facts.controlled, staggered: facts.staggered, enemyHp: facts.enemyHp,
                  buffActive: (id) => (facts.buffLayers[id] ?? 0) > 0, buffLayers: (id) => facts.buffLayers[id] ?? 0, ...(eventCount !== undefined ? { eventCount } : {}),
                };
                const kh = va.assumption ? assumeValues(h, va.assumption, true) : h;
                const [no, yes] = [reading(s, kh, options, unlogged.modifiers, situation, false), kh.extraScale?.length || kh.if ? reading(s, kh, options, unlogged.modifiers, situation, true) : null];
                const assumptions: Assumption[] = [
                  ...(why !== null ? [{ kind: "eventCount" as const, label: `event count ${eventCount} (the replay can't say: ${why})`, n: eventCount as number }] : []),
                  ...(va.label !== null ? [{ kind: "value" as const, label: `${va.label} (${enemyWhy})` }] : []),
                  ...(unlogged.label !== null ? [{ kind: "unloggedCastBuff" as const, label: unlogged.label, buffs: unlogged.buffs }] : []),
                ];
                const undecided: Assumption = { kind: "situational", label: `situational parts assumed (the landing's situation doesn't decide them: ${enemyWhy})` };
                if (no && (!yes || yes.exact === no.exact)) out.push({ assumptions, r: no });
                else {
                  if (no) out.push({ assumptions, r: no });
                  if (yes) out.push({ assumptions: [undecided, ...assumptions], r: yes });
                }
              }
            }
          }
        }
        if (!out.length) return null;
        // The event's other kit hits, as the placement has them (the landed one first).
        const landedIds = new Set(landedHits.map(([, h]) => h));
        const others = found.filter(([, h]) => !landedIds.has(h));
        return [...out, ...triedReadings(c, options, others, `the replay landed ${landedHits.map(([, h]) => h.id).join(", ")}`)];
      };
      /** What the hit's landing in the replay doesn't say, tried: which kit hit, its situational parts, the values that read a fight's state. */
      const triedReadings = (c: Candidate, options: Options, hits: readonly [{ skillId: string }, KitHit][] = found, whyHit?: string): Reading[] => {
        const why = whyHit ?? (landing ? "its values need more than the landing's facts" : landingWhy);
        return hits
          .filter(([s, h]) => hitAvailable(data, member.build, member.panel, s.skillId, h, { team: fx.team }))
          .flatMap(([s, h]) =>
            // A hit whose conditions or extra scale depend on what the log doesn't record (inflictions, stacks): try both outcomes;
            // one whose values read the count of the event behind it (Si's combo): try counts 1-4; buffs its cast would carry unlogged: try them.
            // A finisher takes the enemy's finisher multiplier, as in the timeline.
            castBuffVariants(data, member.build, member.panel, h.damageType, castFact(castFacts, "consumed")).flatMap((unlogged) =>
              (h.extraScale?.length || h.if ? [false, true] : [false]).flatMap((assume) =>
                eventCounts(h, castFact(castFacts, "windowCount")).flatMap(({ eventCount, why: countWhy }) =>
                  // Values that read what only a fight knows (consumed stacks, own stacks, the enemy's stacks: L4, L6): over their range.
                  [{ assumption: null, label: null }, ...valueAssumptions(valueReads(h), stackMax)].flatMap((va) => {
                    const situation = { team: fx.team, ...(eventCount !== undefined ? { eventCount } : {}) };
                    const r = reading(s, va.assumption ? assumeValues(h, va.assumption, true) : h, options, unlogged.modifiers, situation, assume);
                    if (!r) return []; // the hit doesn't happen under this assumption, or a value needs what it doesn't say
                    const assumptions: Assumption[] = [
                      ...(found.length > 1 || whyHit ? [{ kind: "kitHit" as const, label: `kit hit ${h.id} (the replay can't say: ${why})`, buffs: [h.id] }] : []),
                      ...(assume ? [{ kind: "situational" as const, label: `situational parts assumed (the replay can't say: ${why})` }] : []),
                      ...(countWhy !== null ? [{ kind: "eventCount" as const, label: `event count ${eventCount} (the replay can't say: ${countWhy})`, n: eventCount as number }] : []),
                      ...(va.label !== null ? [{ kind: "value" as const, label: `${va.label} (the replay can't say: ${why})` }] : []),
                      ...(unlogged.label !== null ? [{ kind: "unloggedCastBuff" as const, label: unlogged.label, buffs: unlogged.buffs }] : []),
                    ];
                    return [{ assumptions, r }];
                  }),
                ),
              ),
            ),
          );
      };
      /** The readings of one candidate under one variant: each with what it assumes beyond them, and its damage. */
      const readingsOf = (c: Candidate, variant: Variant): { assumptions: Assumption[]; r: { exact: number } }[] => {
        const loggedMods = (category: HitCategory) =>
          snapshotFrom
            ? [...logModifiers(data, c.effects, category, caps).filter((m) => !zones.has(m.zone)), ...logModifiers(data, snapshotFrom.effects, category, caps).filter((m) => zones.has(m.zone))]
            : logModifiers(data, c.effects, category, caps);
        // Stagger as the log lists it (buff_common_poise_break_damage_taken_scale), through the pipeline's own Stagger
        // (DamageOptions.staggered: its multiplier and the modifiers limited to Staggered enemies), not the log's ×1.3 entry.
        const staggered = c.effects.some((e) => STAGGER_BUFF.test(e.buff));
        const options = (category: HitCategory) => ({
          crit: c.crit ? ("always" as const) : ("never" as const), staggered, modifiers: [...loggedMods(category).filter((m) => !STAGGER_BUFF.test(m.gameBuff ?? "")), ...c.extra, ...variant.modifiers, ...unlistedModifiers(fx, enemyData, hit)],
        });
        const results: { assumptions: Assumption[]; r: { exact: number } }[] = reaction
          ? [{ assumptions: [], r: computeReaction(data, member.build, member.panel, target, { ...reaction, stacks: c.stacks }, options(reaction.kind)) }]
          : (fromLanding(c, options) ?? triedReadings(c, options));
        return results;
      };
      const all = [false, true].flatMap((repeats) => variants.map((variant) => ({ repeats, variant })));
      for (const { repeats, variant } of all) {
        for (const c of candidates(withLayers(hit, variant.layers), panels, stackOptions, repeats, corrosionHere)) {
          for (const { assumptions, r } of readingsOf(c, variant)) {
            const p = roundDamage(r.exact);
            tried++;
            if (Math.abs(p - actual) <= 1) {
              matching++;
              first ??= { predicted: p, assumptions: [...c.assumed, ...assumptions, ...variant.assumptions] };
            } else if (first === null) predicted.push(p);
          }
        }
      }
      // Under Corrosion that no level fits: whether some reading's damage with the least and the most shred brackets the log's.
      const corrosionBracket = (): boolean => {
        for (const { repeats, variant } of all) {
          for (const { low, high } of corrosionBounds(data, withLayers(hit, variant.layers), panels, stackOptions, repeats)) {
            const [lo, hi] = [readingsOf(low, variant), readingsOf(high, variant)];
            for (let i = 0; i < lo.length; i++) {
              const [a, b] = [roundDamage((lo[i] as { r: { exact: number } }).r.exact), roundDamage((hi[i] as { r: { exact: number } }).r.exact)];
              if (actual >= Math.min(a, b) - 1 && actual <= Math.max(a, b) + 1) return true;
            }
          }
        }
        return false;
      };
      return { first, tried, matching, corrosionBracket };
    };
    const match = (first: { predicted: number; assumptions: readonly Assumption[] }, readings: Readings): HitVerdict => {
      const fallback = first.assumptions.some((a) => a.kind === "logListing");
      return {
        kind: "match", hit: logged, predicted: first.predicted, assumed: first.assumptions.map((a) => a.label), assumptions: first.assumptions,
        class: fallback ? "fallback" : first.assumptions.length > 0 ? "assumed" : "plain", readings,
      };
    };
    if (engineFirst) return match(engineFirst, { tried: engineReadingsTried, matching: engineMatching });
    // A recording buff's burst (Si's Artful Intent): valued from the logged hits it recorded (recordedburst.ts).
    if (found.some(([, h]) => isRecordedBurst(h))) {
      const burst = recordedBurst(data, fx, member, logged);
      if (!("unknown" in burst) && burst.readings.length > 0) {
        const fits = burst.readings.filter((r) => Math.abs(r.predicted - actual) <= r.tolerance);
        const readings = { tried: burst.readings.length, matching: fits.length };
        const closest = (rs: readonly RecordedBurstReading[]) => [...rs].sort((a, b) => Math.abs(a.predicted - actual) - Math.abs(b.predicted - actual));
        const best = closest(fits)[0];
        if (best) {
          const assumptions: Assumption[] = [{
            kind: "recordEnd", n: best.lag, buffs: [burst.buff],
            label:
              `${burst.buff}'s record of the ${best.counted} logged hits from ${burst.start.t} to ${best.last} ms, ending ${best.lag} ms before its burst (the log doesn't say when it ended)` +
              (best.withoutEarly ? `, without the ${best.withoutEarly} logged at its start's ms before it` : ""),
          }];
          return { kind: "match", hit: logged, predicted: best.predicted, assumed: assumptions.map((a) => a.label), assumptions, class: "assumed", readings };
        }
        const near = closest(burst.readings).map((r) => r.predicted);
        // A stage-scaled kill's last hit without an uncapped value may be the HP left: above it, not a mismatch.
        if (unjudgedKill(killing, logged, near[0] as number)) return { kind: "unquantified", hit: logged, predicted: near[0] as number, reason: "killingBlow", readings };
        return { kind: "mismatch", hit: logged, predicted: [...new Set(near)].slice(0, 6), ratio: actual / (near[0] as number), readings };
      }
    }
    // The fallback: the log's listing (with the replay's decisions on kit buffs, as before 2026-10-25), labelled.
    // Without a replay (`buffs: "log"`: the log's listing alone, asked for) its readings keep their classes, as before 2026-10-25.
    const fallback = (first: { predicted: number; assumptions: Assumption[] }, readings: Readings, why: string, buffs: readonly string[] = []) =>
      !byEngineHit && buffs.length === 0
        ? match(first, readings)
        : match({ ...first, assumptions: [...first.assumptions, { kind: "logListing", label: `${LOG_LISTING} (${why})`, ...(buffs.length ? { buffs } : {}) }] }, readings);
    const byReplay = search(hit, decided, snapshotOf(asReplayed, hit));
    if (byReplay.first) return fallback(byReplay.first, { tried: engineReadingsTried + byReplay.tried, matching: byReplay.matching }, engineWhy);
    let readings: Readings = { tried: engineReadingsTried + byReplay.tried, matching: 0 };
    let byLog: ReturnType<typeof search> | null = null;
    // The log's listing where the replay changed the hit, when the replay's reading fits no reading: reported, so the
    // disagreements it settles show (formatBuffReplay).
    const setHere = replayed?.decidedAt.get(logged) ?? noneDecided;
    if (setHere.size > 0) {
      // The log's listing, with the layers the replay gives a buff both have on (not tried: layerVariants).
      byLog = search(atLayers(logged, layersHere), new Set(layersHere.keys()), snapshotOf((h) => h, logged));
      readings = { tried: engineReadingsTried + byReplay.tried + byLog.tried, matching: byLog.matching };
      if (byLog.first) {
        const buffs = [...setHere].sort();
        return fallback(byLog.first, readings, `${byEngineHit ? `${engineWhy}; ` : ""}replay: ${buffs.join(", ")}`, buffs);
      }
    }
    // A Combustion tick that fits the log's listing only with its whole attacker side from its snapshot (the other reading
    // of combustion-snapshot-zones; 4e5e 68.45 s, Camille's tick with her talent's fifth Heat DMG layer, which its own
    // listing lacks): the fallback, labelled with that reading.
    const whole = combustionTickZones("attacker");
    if (applied && whole !== tickZones) {
      const bySide = search(hit, decided, snapshotOf(asReplayed, hit), whole);
      readings = { tried: readings.tried + bySide.tried, matching: bySide.matching };
      if (bySide.first) return fallback(bySide.first, readings, `${byEngineHit ? `${engineWhy}; ` : ""}a Combustion tick's whole attacker side from its snapshot (combustion-snapshot-zones attacker)`);
    }
    // ... or from its application (the other reading of combustion-snapshot), where the tick before's listing lacks a buff
    // the application's lists: 4e5e 67.45 and 68.45 s in the log's listing alone (`buffs: "log"`), Lustrous Carmine's DMG
    // up listed at the 65.10 s application and at neither tick before (×1.044, ×1.063 without it).
    const source = applied && !applied.application ? combustionSource(fx, logged) : null;
    if (source) {
      const byApplication = search(hit, decided, snapshotHit(asReplayed(source), hit), whole);
      readings = { tried: readings.tried + byApplication.tried, matching: byApplication.matching };
      if (byApplication.first) return fallback(byApplication.first, readings, `${byEngineHit ? `${engineWhy}; ` : ""}a Combustion tick's whole attacker side from its application (combustion-snapshot application)`);
    }
    const nearest = predicted[0] ?? 0;
    // A stage-scaled kill's last hit without an uncapped value may be the HP left: above it, it can't be judged.
    if (unjudgedKill(killing, logged, nearest)) return { kind: "unquantified", hit: logged, predicted: nearest, reason: "killingBlow", readings };
    // Buffs the log lists without a value (not Corrosion) that no kit values: the prediction lacks them. Not a match, and
    // not a mismatch the kits are to blame for either (an unvalued verdict: a verified fixture has none).
    const listedHere = new Set([...hit.effects, ...hit.boundaryEffects].map((e) => e.buff));
    const unvalued = [...new Set(hit.unquantified.filter((u) => !isCorrosionBuff(u.buff) && !listedHere.has(u.buff) && valued(u) === null).map((u) => u.buff))];
    if (unvalued.length > 0) return { kind: "unvalued", hit: logged, predicted: nearest, buffs: unvalued, readings };
    // Corrosion's ramp doesn't fit every log yet (time dilation may pause its ticks; talents change its cap and
    // duration): a hit under Corrosion that matches no level counts as under an unmodelled effect, not a mismatch, when
    // its damage lies between a reading's with the least and the most shred Corrosion can give (corrosionBounds); outside
    // every such range Corrosion can't explain it, and it is a mismatch. Only Corrosion: any other unquantified buff is
    // valued from a kit (a mismatch if no reading fits) or unvalued.
    if (hit.unquantified.some((u) => isCorrosionBuff(u.buff)) && (byReplay.corrosionBracket() || byLog?.corrosionBracket())) {
      return { kind: "unquantified", hit: logged, predicted: nearest, reason: "corrosion", readings };
    }
    // Fixed DMG that a fight computes (Si's recorded damage) can't be judged from one logged hit.
    if (found.some(([, h]) => h.fixedDamage !== undefined)) return { kind: "unquantified", hit: logged, predicted: nearest, reason: "fixedDamage", readings };
    // A status hit by an operator without a kit: its talents and potentials (which can change its statuses) aren't modelled.
    if (reaction && !data.kits.operators[hit.operator]) return { kind: "unquantified", hit: logged, predicted: nearest, reason: "noKit", readings };
    return { kind: "mismatch", hit: logged, predicted: [...new Set(predicted)].slice(0, 6), ratio: actual / (predicted[0] ?? 1), readings };
  });
}


/**
 * Why a log check doesn't verify its fixture (none: it does; docs/design/data.md, "What a log check verifies"): a
 * mismatch or an unvalued hit, or an operator with a kit and hits the check can judge (covered, and not unmodelled
 * for a reason other than Corrosion) without one plain or assumed match. A log-listing fallback match isn't a
 * mismatch, but it shows the damage with the log's buffs, not the replay's: it doesn't verify an operator alone.
 */
export function verificationProblems(data: GameData, fx: LogFixture, verdicts: readonly HitVerdict[]): string[] {
  data = fixtureData(data, fx);
  const out: string[] = [];
  const name = (op: string) => data.operators[op]?.name ?? op;
  for (const b of fx.team) {
    if (!data.kits.operators[b.operator]) continue;
    const mine = verdicts.filter((v) => v.hit.operator === b.operator);
    const judged = mine.filter((v) => v.kind !== "uncovered" && !(v.kind === "unquantified" && v.reason !== "corrosion"));
    if (judged.length > 0 && !mine.some((v) => v.kind === "match" && v.class !== "fallback")) {
      const n = verdictCounts(fx, mine)[b.operator] as Record<VerdictCount, number>;
      out.push(`${name(b.operator)}: no plain or assumed match among ${judged.length} judged hits (${n.fallback} log-listing fallback, ${n.unquantified} unmodelled)`);
    }
  }
  for (const v of verdicts) {
    if (v.kind === "mismatch") out.push(`${name(v.hit.operator)} t=${v.hit.t} ${v.hit.event}: mismatch, logged ${v.hit.uncapped ?? v.hit.value}, predicted ${v.predicted.join("/")}`);
    if (v.kind === "unvalued") out.push(`${name(v.hit.operator)} t=${v.hit.t} ${v.hit.event}: under ${v.buffs.join(", ")}, which no kit values`);
  }
  return out;
}

/** Where the engine and the log's listing disagree for one operator and one thing (enginecheck.ts LogDifference), over the fight, and which the damage fits. */
export interface DifferenceRun {
  readonly what: string;
  readonly kind: LogDifference["kind"];
  readonly operator: string;
  readonly from: number;
  readonly to: number;
  readonly hits: number;
  /** The hits' verdicts: an engine match (plain or assumed: the damage fits the engine), a fallback (it fits the log's listing), or neither. */
  readonly fits: { readonly engine: number; readonly log: number; readonly neither: number };
  /** One hit's entries, as an example (the engine's, the log's). */
  readonly example: Pick<LogDifference, "engine" | "log">;
}

/** The engine's side of a log check's report: where the engine and the log's listing disagree, and the fight's totals simulated against the log's. */
export interface EngineReport {
  readonly differences: readonly DifferenceRun[];
  readonly totals: TotalsComparison;
  /** The totals' errors (simulated / logged − 1, in %, to 0.1): what the verdict snapshots pin. */
  readonly errors: Readonly<Record<string, number | null>>;
  /** Operators whose hits are off by one factor (buildOffsets): a build input the log doesn't give. */
  readonly offsets: readonly BuildOffset[];
}

/** One operator's hits all off by one factor: logged / the engine's nearest reading, on most of its non-crit hits. */
export interface BuildOffset {
  readonly operator: string;
  readonly ratio: number;
  /** Of its non-crit hits with readings, how many are within OFFSET_SPREAD of the ratio. */
  readonly share: number;
  readonly hits: number;
  /** Build inputs the log doesn't give whose ATK, against the fixture's, is the ratio (within OFFSET_SPREAD / 3): a lower weapon level, fewer attribute nodes. */
  readonly explained: readonly string[];
}

/** An offset: at least this share of an operator's non-crit hits (and OFFSET_MIN_HITS of them) within OFFSET_SPREAD of one ratio at least OFFSET_MIN away from 1. */
const OFFSET_SHARE = 0.75;
const OFFSET_MIN_HITS = 4;
const OFFSET_SPREAD = 0.003;
const OFFSET_MIN = 0.01;

/**
 * Operators whose logged hits are all off by one factor against the engine's readings: a build input the export
 * doesn't give, with those that would give it: the weapon's level (assumed 90: skill level 9 needs only the last
 * breakthrough, at 80; d774d0ce7bd3's Liino ×0.9370 = level 80's ATK, 458b03609665's Akekuri ×0.9394), the attribute
 * nodes (every one the promotion allows is assumed; 458b03609665's Si ×0.9648 = two of four).
 */
export function buildOffsets(data: GameData, fx: LogFixture, byHit: EngineHits): BuildOffset[] {
  data = fixtureData(data, fx);
  const out: BuildOffset[] = [];
  for (const b of fx.team) {
    const ratios: number[] = [];
    for (const h of fx.hits) {
      if (h.operator !== b.operator || h.crit !== false) continue;
      const values = byHit.get(h)?.readings.map((r) => r.predicted).filter((v) => v > 0) ?? [];
      if (values.length === 0) continue;
      ratios.push(h.value / values.reduce((a, v) => (Math.abs(h.value / v - 1) < Math.abs(h.value / a - 1) ? v : a)));
    }
    if (ratios.length < OFFSET_MIN_HITS) continue;
    ratios.sort((a, c) => a - c);
    const ratio = ratios[Math.floor(ratios.length / 2)] as number;
    const share = ratios.filter((x) => Math.abs(x / ratio - 1) <= OFFSET_SPREAD).length / ratios.length;
    if (share < OFFSET_SHARE || Math.abs(ratio - 1) < OFFSET_MIN) continue;
    out.push({ operator: b.operator, ratio, share, hits: ratios.length, explained: offsetExplanations(data, b, ratio) });
  }
  return out;
}

/**
 * The build inputs the export doesn't give whose ATK, against the build's, is `ratio` (within OFFSET_SPREAD / 3): a
 * lower weapon level, fewer attribute nodes, both only when neither alone fits. Nothing for a ratio above 1. Used by
 * the check's report (buildOffsets) and the offsets screen (`zmdlogs offsets`, buildoffsets.ts: round 9 friction
 * point 2, the two detectors' explanation in one place).
 */
export function offsetExplanations(data: GameData, b: Build, ratio: number): string[] {
  if (ratio >= 1) return [];
  const full = computeStats(data, b).atk.total;
  const fits = (x: Build) => Math.abs(computeStats(data, x).atk.total / full / ratio - 1) <= OFFSET_SPREAD / 3;
  // Attribute nodes: the build's (every one the promotion allows by default), then fewer.
  const nodeCounts: (number | undefined)[] = [b.attributeNodes];
  for (let n = 0; n < (b.attributeNodes ?? Infinity); n++) {
    try {
      computeStats(data, { ...b, attributeNodes: n });
    } catch {
      break;
    }
    if (computeStats(data, { ...b, attributeNodes: n }).atk.total < full) nodeCounts.push(n);
  }
  const weapon = b.weapon;
  const levels = weapon ? [weapon.level, ...Array.from({ length: weapon.level - 1 }, (_, i) => weapon.level - 1 - i).filter((l) => data.weapons[weapon.id]?.baseAtk[l - 1] !== undefined)] : [];
  // One input first (a lower weapon level, or fewer nodes), both only when neither alone fits (4bfc6f3e84b8's
  // Arclight ×0.8815: no node and the weapon at 80, Arclight at 80 too).
  const single: string[] = [];
  const pairs: string[] = [];
  for (const n of nodeCounts) {
    for (const level of weapon ? levels : [0]) {
      if (n === b.attributeNodes && (!weapon || level === weapon.level)) continue;
      const x: Build = { ...b, ...(n !== undefined ? { attributeNodes: n } : {}), ...(weapon ? { weapon: { ...weapon, level } } : {}) };
      if (!fits(x)) continue;
      const parts = [...(weapon && level !== weapon.level ? [`the weapon at level ${level}`] : []), ...(n !== b.attributeNodes ? [`${n} attribute node(s)`] : [])];
      (parts.length === 1 ? single : pairs).push(parts.join(" and "));
    }
  }
  return single.length ? single : pairs;
}

export function engineReport(data: GameData, fx: LogFixture, replay: LogBuffReplay, byHit: EngineHits, verdicts: readonly HitVerdict[] = []): EngineReport {
  data = fixtureData(data, fx);
  const c = engineCheck(data, fx, replay.replay);
  const verdictOf = new Map(verdicts.map((v) => [v.hit, v]));
  const runs = new Map<string, { what: string; kind: LogDifference["kind"]; operator: string; from: number; to: number; hits: number; fits: { engine: number; log: number; neither: number }; example: Pick<LogDifference, "engine" | "log"> }>();
  const primary = new Map<LogHit, { landing: LandedHit; predicted: number; totalsCrit?: TotalsCrit }>();
  for (const h of fx.hits) {
    const r = byHit.get(h);
    if (!r || "unknown" in r.landing) continue;
    if (r.primary !== null) primary.set(h, { landing: r.landing, predicted: r.expected ?? r.primary, ...(r.totalsCrit !== undefined ? { totalsCrit: r.totalsCrit } : {}) });
    for (const d of logDifferences(c, h, r.landing as Parameters<typeof logDifferences>[2])) {
      const k = `${d.what}|${d.kind}|${h.operator}`;
      const run = runs.get(k) ?? { what: d.what, kind: d.kind, operator: h.operator, from: h.t, to: h.t, hits: 0, fits: { engine: 0, log: 0, neither: 0 }, example: { engine: d.engine, log: d.log } };
      run.to = h.t;
      run.hits++;
      const v = verdictOf.get(h);
      if (v?.kind === "match") run.fits[v.class === "fallback" ? "log" : "engine"]++;
      else if (v) run.fits.neither++;
      runs.set(k, run);
    }
  }
  // Each counted part with its logged hit's verdict, and whether it matched only as another kit hit of its key (round
  // 46, the round-45-bias report point 3: bias.ts shows those apart; nothing else reads them).
  const counted = fightTotals(c, primary);
  const totals: TotalsComparison = !verdictOf.size ? counted : { ...counted, parts: counted.parts.map((p) => {
    const v = p.logged ? verdictOf.get(p.logged) : undefined;
    return v ? { ...p, verdict: verdictCount(v), ...(v.kind === "match" && v.assumptions.some((a) => a.kind === "kitHit") ? { otherKitHit: true as const } : {}) } : p;
  }) };
  return { differences: [...runs.values()].sort((a, b) => b.hits - a.hits || a.from - b.from), totals, errors: totalsErrors(totals), offsets: buildOffsets(data, fx, byHit) };
}

/** The engine report's lines (formatLogCheck): its differences with the log's listing, and the totals' errors. */
export function formatEngineReport(data: GameData, r: EngineReport): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out = ["The engine against the log's listing (where the engine's modifiers at a landing and the log's entries differ: a log gap, or the engine's state or values wrong; the hits' verdicts: fit the engine / the log's listing / neither):"];
  if (r.differences.length === 0) out.push("  none");
  const what = { engine: "engine has it, the log doesn't list it", log: "the log lists it, the engine hasn't", values: "both, with other entries" } as const;
  for (const d of r.differences.slice(0, 25)) {
    out.push(`  ${d.what} on ${name(d.operator)}: ${what[d.kind]}, ${d.hits} hit(s) ${seconds(d.from)}–${seconds(d.to)} s (fit ${d.fits.engine} / ${d.fits.log} / ${d.fits.neither}); e.g. engine [${d.example.engine.join(", ")}], log [${d.example.log.join(", ")}]`);
  }
  if (r.differences.length > 25) out.push(`  … and ${r.differences.length - 25} more`);
  const pct = (x: number | null | undefined) => (x === null || x === undefined ? "n/a" : `${x > 0 ? "+" : ""}${x.toFixed(1)}%`);
  const t = r.totals;
  out.push(
    "",
    `Totals, the simulation of the logged casts against the log (error: simulated / logged − 1): damage ${Math.round(t.simulated.damage)} vs ${t.logged.damage} (${pct(r.errors["damage"])}), ` +
      `hits ${t.simulated.hits} vs ${t.logged.hits}, status hits ${t.simulated.statusHits} vs ${t.logged.statusHits}, hits under Stagger ${t.simulated.staggeredHits} vs ${t.logged.staggeredHits}, ` +
      `last hit ${seconds(t.simulated.lastHitMs)} vs ${seconds(t.logged.lastHitMs)} s, ` +
      (t.logged.killMs !== null ? `time to kill ${t.simulated.killMs !== null ? seconds(t.simulated.killMs) : "not reached"} vs ${seconds(t.logged.killMs)} s, ` : "") +
      `crit share ${(t.simulated.critShare * 100).toFixed(1)}% vs ${(t.logged.critShare * 100).toFixed(1)}%`,
    `  per operator: ${Object.keys(t.logged.perOperator).map((op) => `${name(op)} ${pct(r.errors[`operator ${op}`])}`).join(", ")}`,
    `  per kind: ${Object.keys(r.errors).filter((k) => k.startsWith("kind ")).map((k) => `${k.slice(5)} ${pct(r.errors[k])}`).join(", ")}`,
  );
  if (t.recordedShifts.length) {
    const shift = (s: TotalsComparison["recordedShifts"][number]) => `${name(s.operator)}'s at ${seconds(s.t)} s ${s.amount >= 0 ? "+" : ""}${Math.round(s.amount)}`;
    out.push(`  recorded bursts in the per-operator totals, with the teammates' share of each record as logged, not as replayed: ${t.recordedShifts.map(shift).join(", ")}`);
  }
  if (t.absent.leftOut) out.push(`  left out: ${t.absent.leftOut} replay landing(s) the fixture marks absent from the log (its \`absent\`)`);
  for (const a of t.absent.unmatched) out.push(`  absent ${name(a.operator)} ${a.skillId} ${a.hitId} at ${seconds(a.t)} s: no such landing in the replay (stale?)`);
  for (const o of r.offsets) {
    const levels = o.explained.length ? `; ${o.explained.join(" or ")} gives it` : "";
    out.push(`  build offset: ${name(o.operator)}'s hits ×${o.ratio.toFixed(4)} the engine's (${Math.round(o.share * 100)}% of ${o.hits} non-crit hits)${levels}: a build input the log doesn't give?`);
  }
  return out;
}

/** The log check's report; `notes`: lines under its head, after a stop's (reports.ts checkReport: account.ts accountLines). */
export function formatLogCheck(data: GameData, fx: LogFixture, verdicts: readonly HitVerdict[], replay?: LogBuffReplay, report?: EngineReport, notes: readonly string[] = []): string {
  data = fixtureData(data, fx);
  const problems = verificationProblems(data, fx, verdicts);
  const facts = replay ? unknownFacts(data, fx, replay.replay.assume) : new Map<string, readonly string[]>();
  // Round 22 (the Estella-Akekuri report point 2): a replay that stopped reads as many unrelated fallbacks after it;
  // said first, with what the data lacks of the enemy.
  const stop = replay?.replay.failed.find((f) => f.error.startsWith("the replay stops"));
  const missing = stop ? missingEnemyFacts(data, fx.enemy.id) : [];
  const out: string[] = [
    `${fx.id}: ${fx.provenance.url}`,
    ...(stop ? [`The replay stopped: ${stop.error.replace(/^the replay stops at (\d+) ms/, (_, ms: string) => `at ${(Number(ms) / 1000).toFixed(2)} s`)}. Every hit after it is read without the replay (no kit buff, no landing): fix this first.${missing.length ? ` The enemy ${fx.enemy.id} lacks in the data: ${missing.join("; ")} (efsim gamedata enemy ${fx.enemy.id}).` : ""}`] : []),
    ...notes,
    problems.length === 0
      ? "Verified: no mismatch or unvalued hit, and every operator with a kit has a plain or assumed match."
      : `Not verified (docs/design/data.md, "What a log check verifies"): ${problems.length} reason(s), e.g.\n${problems.slice(0, 5).map((p) => `  ${p}`).join("\n")}`,
  ];
  for (const build of fx.team) {
    const mine = verdicts.filter((v) => v.hit.operator === build.operator);
    const n = verdictCounts(fx, mine)[build.operator] as Record<VerdictCount, number>;
    const name = data.operators[build.operator]?.name ?? build.operator;
    const damage = mine.reduce((s, v) => s + v.hit.value, 0);
    const covered = mine.filter((v) => v.kind !== "uncovered").reduce((s, v) => s + v.hit.value, 0);
    const matches = n.plain + n.assumed + n.fallback;
    out.push(
      "",
      `${name} (${build.operator}): ${mine.length} hits, ${matches} match (${n.plain} plain, ${n.assumed} assumed, ${n.fallback} log-listing fallback), ` +
        `${n.mismatch} mismatch, ${n.unvalued} under unvalued buffs, ${n.unquantified} under unmodelled effects, ${n.uncovered} not covered by a kit` +
        ` (${damage ? Math.round((covered / damage) * 100) : 0}% of its damage covered)`,
    );
    const strength = matchStrength(mine);
    if (strength) out.push(`  ${strength}`);
    // A fact the replay doesn't know that this operator's kit reads (buffreplay.ts unknownFacts): a label, not a reading.
    for (const fact of facts.get(build.operator) ?? []) out.push(`  ${fact}: ${mine.filter((v) => !(v.kind === "match" && v.assumed.length === 0)).length} of its ${mine.length} hits not a plain match`);
    const assumptions = new Map<string, number>();
    for (const v of mine) if (v.kind === "match") for (const a of v.assumed) assumptions.set(a, (assumptions.get(a) ?? 0) + 1);
    if (assumptions.size) out.push(`  matched assuming: ${[...assumptions].map(([a, k]) => `${a} ×${k}`).join(", ")}`);
    for (const v of mine) {
      if (v.kind !== "mismatch") continue;
      out.push(`  MISMATCH t=${v.hit.t} ${v.hit.event}: logged ${v.hit.uncapped ?? v.hit.value}, predicted ${v.predicted.join(" / ")} (ratio ${v.ratio.toFixed(4)})`);
    }
    const unvalued = new Map<string, number>();
    for (const v of mine) if (v.kind === "unvalued") for (const b of v.buffs) unvalued.set(b, (unvalued.get(b) ?? 0) + 1);
    for (const [b, k] of [...unvalued].sort()) out.push(`  UNVALUED: ${k} hit(s) under ${b}, which the log lists without a value and no kit values`);
    const unmodelled = new Map<string, number>();
    for (const v of mine) if (v.kind === "unquantified") unmodelled.set(v.reason, (unmodelled.get(v.reason) ?? 0) + 1);
    if (unmodelled.size) out.push(`  unmodelled: ${[...unmodelled].sort().map(([r, k]) => `${UNQUANTIFIED_REASONS[r as UnquantifiedReason]} ×${k}`).join(", ")}`);
    const uncovered = new Map<string, number>();
    for (const v of mine) if (v.kind === "uncovered") uncovered.set(v.hit.event, (uncovered.get(v.hit.event) ?? 0) + 1);
    for (const [event, k] of [...uncovered].sort()) out.push(`  not covered: ${event} ×${k}`);
  }
  if (report) out.push("", ...formatEngineReport(data, report));
  if (replay) out.push("", ...formatBuffReplay(data, replay, verdicts));
  return out.join("\n");
}

const UNQUANTIFIED_REASONS: Readonly<Record<UnquantifiedReason, string>> = {
  corrosion: "Corrosion within its range but at no level that fits",
  killingBlow: "the killing blow",
  fixedDamage: "Fixed DMG a fight computes",
  noKit: "a status hit of an operator without a kit",
};

/** Below this share of plain matches, an operator's matches are flagged as mostly assumed (docs/design/data.md, "What a log check verifies"). */
export const MOSTLY_ASSUMED = 0.5;

/** How strong an operator's matches are, or null without one: readings per match, and a flag when most are assumed or fallback. */
export function matchStrength(verdicts: readonly HitVerdict[]): string | null {
  const matches = verdicts.filter((v): v is Extract<HitVerdict, { kind: "match" }> => v.kind === "match");
  if (matches.length === 0) return null;
  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor((s.length - 1) / 2)] as number;
  };
  const tried = matches.map((m) => m.readings.tried);
  const lone = matches.filter((m) => m.readings.matching === 1 && m.readings.tried >= 100).length;
  const plain = matches.filter((m) => m.class === "plain").length;
  const fallback = matches.filter((m) => m.class === "fallback").length;
  const flag = fallback * 2 > matches.length ? " — FLAG: mostly log-listing fallback" : plain < matches.length * MOSTLY_ASSUMED ? " — FLAG: mostly assumed" : "";
  return `strength: readings per match median ${median(tried)} tried (max ${Math.max(...tried)}), ${median(matches.map((m) => m.readings.matching))} matching; ${lone} matched by the only fitting reading of ≥100${flag}`;
}

const seconds = (ms: number) => (ms / 1000).toFixed(1);

/** The kit-buff replay's part of the check's report: what it decides, what it can't, and where it and the log disagree. */
export function formatBuffReplay(data: GameData, r: LogBuffReplay, verdicts: readonly HitVerdict[] = []): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out = [`Kit buffs from the replay of the logged casts: ${r.replay.decided.size} decided by kit triggers (near a change in the replay, within ${REPLAY_EDGE_MS} ms and ${REPLAY_EXPIRY_SLACK * 100}% of an expiring instance's life, the log's listing stands):`];
  for (const [g, defs] of [...r.replay.decided].sort()) out.push(`  ${g}: ${defs.join(", ")}`);
  for (const [g, why] of [...r.replay.undecided].sort()) out.push(`  as the log lists it: ${g} (${why})`);
  if (r.replay.failed.length) {
    out.push(`  casts the replay couldn't make: ${r.replay.failed.length}`);
    for (const f of r.replay.failed.slice(0, 5)) out.push(`    ${f.cast.operator} ${f.cast.skillId} at ${f.cast.start} ms: ${f.error}`);
  }
  if (r.replay.unlogged.length) {
    out.push(`  assumed: ${r.replay.unlogged.length} cast(s) that hit nothing (no log shows one), added where a logged cast needs them:`);
    for (const m of r.replay.unlogged) out.push(`    ${name(m.operator)} ${m.skillId} at ${Math.round(m.start)} ms, before the logged ${m.need.skillId} at ${Math.round(m.need.start)} ms, which the kit allows only after it`);
  }
  if (r.runs.length === 0) {
    out.push("  The replay and the log agree at every logged hit where the replay decides.");
    return out;
  }
  out.push("  Where the replay and the log disagree (leads: a log gap, or a kit trigger that's wrong), and which the damage fits:");
  const disputed = new Set(r.replayed.disagreements.map((d) => `${d.buff}|${d.operator}|${d.t}`));
  const byHit = new Map(verdicts.map((v) => [v.hit, v]));
  for (const x of r.runs) {
    const what = x.on === "replay" ? "replay on, log doesn't list it" : x.on === "log" ? "log lists it, replay off" : `instances (log/replay) ${(x.counts ?? []).join(", ")}`;
    const span = x.from === x.to ? `at ${seconds(x.from)} s` : `${seconds(x.from)}–${seconds(x.to)} s`;
    // The run's hits: a match without the log's listing fits the replay; one only with it, the log.
    const fits = { replay: 0, log: 0, neither: 0 };
    for (const [h, judged] of r.replayed.judgedAt) {
      if (h.operator !== x.operator || h.t < x.from || h.t > x.to || !judged.has(x.buff) || !disputed.has(`${x.buff}|${h.operator}|${h.t}`)) continue;
      const v = byHit.get(h);
      if (v?.kind === "match") fits[v.class === "fallback" ? "log" : "replay"]++;
      // A hit no reading fits (mismatch), or one under effects the check can't value (unvalued, unmodelled), fits neither.
      else if (v && v.kind !== "uncovered") fits.neither++;
    }
    const fit = verdicts.length ? ` (fit the replay ${fits.replay}, the log ${fits.log}, neither ${fits.neither})` : "";
    out.push(`    ${x.buff} on ${name(x.operator)}: ${what}, ${x.hits} hit(s) ${span}${fit}`);
  }
  return out;
}

export interface ImpliedScale {
  readonly event: string;
  readonly unquantified: readonly string[];
  readonly t: number;
  readonly crit: boolean | null;
  readonly value: number;
  /** The multiplier this hit must have had, assuming each skill type's damage bonus. */
  readonly bySkillType: Readonly<Record<SkillType, number>>;
}

/**
 * For writing kits: the skill multiplier each logged hit of an operator
 * implies, given the build and the logged buffs (logged damage ÷ damage at
 * multiplier 1). Matching these to SkillPatchTable values tells which key a
 * projectile or ability entity uses.
 */
export function impliedScales(data: GameData, fx: LogFixture, operator: string): ImpliedScale[] {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === operator);
  if (!build) throw new Error(`${operator} isn't in ${fx.id}`);
  const team = teamPanels(data, fx);
  const anySkill = Object.keys(data.operators[operator]?.skillGroups ?? {})[0];
  if (!anySkill) throw new Error(`${operator} has no skills`);
  const skill: KitSkill = { skillId: anySkill, label: "", kind: "basic", hits: [] };
  return fx.hits
    .filter((h) => h.operator === operator && h.element !== null)
    .map((logged) => {
      const h = withoutOwnFood(data, fx, logged);
      const panel = team.at(operator, h.t)?.panel as StatPanel;
      const bySkillType = {} as Record<SkillType, number>;
      for (const type of ["basic", "battle", "combo", "ultimate"] as const) {
        const hit: KitHit = { id: "x", label: "", scale: [], count: 1, events: [], damageType: type, element: h.element ?? "physical" };
        const unit = computeHit(data, build, panel, { enemy: fx.enemy.id, level: fx.enemy.level }, skill, hit, {
          crit: h.crit ? "always" : "never",
          staggered: false,
          modifiers: logModifiers(data, h.effects, type),
        }).exact;
        bySkillType[type] = (h.uncapped ?? h.value) / unit;
      }
      return { event: h.event, unquantified: h.unquantified.map((u) => u.buff), t: h.t, crit: h.crit, value: h.uncapped ?? h.value, bySkillType };
    });
}

export interface ScaleMatch {
  readonly event: string;
  readonly hits: number;
  readonly matches: readonly { readonly skillId: string; readonly keys: readonly string[]; readonly damageType: SkillType; readonly corrosion: number; readonly agree: number }[];
}

/**
 * For writing kits: which of the operator's skill values (one key, or a
 * product of two) explain each logged event's damage, per skill type and
 * Corrosion level. `agree` counts the event's hits that value reproduces
 * within ±1.
 */
export function findScales(data: GameData, fx: LogFixture, operator: string): ScaleMatch[] {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === operator);
  const op = data.operators[operator];
  if (!build || !op) throw new Error(`${operator} isn't in ${fx.id}`);
  const team = teamPanels(data, fx);
  const panel = team.panels.get(operator)?.panel as StatPanel;
  const panels = team.panels;
  const target = { enemy: fx.enemy.id, level: fx.enemy.level };
  const values: { skillId: string; key: string; value: number }[] = [];
  for (const skillId of Object.keys(op.skillGroups)) {
    const skill = data.skills[skillId];
    if (!skill) continue;
    const level = skill.levels[build.skillLevels[op.skillGroups[skillId] as SkillType] - 1];
    for (const [key, value] of Object.entries({ ...skill.defaults, ...(level?.blackboard ?? {}) })) {
      if (value > 0 && value < 100) values.push({ skillId, key, value: skillValue(data, panel, build, skillId, key) });
    }
  }
  const byEvent = new Map<string, LogHit[]>();
  for (const logged of fx.hits) {
    const h = withoutOwnFood(data, fx, logged);
    if (h.operator === operator && h.element && !parseReactionEvent(h.event)) byEvent.set(h.event, [...(byEvent.get(h.event) ?? []), h]);
  }
  const out: ScaleMatch[] = [];
  for (const [event, hits] of [...byEvent].sort()) {
    const tally = new Map<string, { skillId: string; keys: string[]; damageType: SkillType; corrosion: number; agree: number }>();
    for (const hit of hits) {
      for (const damageType of ["basic", "battle", "combo", "ultimate"] as const) {
        const kitHit: KitHit = { id: "x", label: "", scale: [], count: 1, events: [], damageType, element: hit.element ?? "physical" };
        for (const c of candidates(hit, panels, [1])) {
          const unit = computeHit(data, build, team.at(operator, hit.t)?.panel ?? panel, target, { skillId: values[0]?.skillId ?? "" }, kitHit, {
            crit: c.crit ? "always" : "never", staggered: false, modifiers: [...logModifiers(data, c.effects, damageType), ...c.extra],
          }).exact;
          const need = (hit.uncapped ?? hit.value) / unit;
          const corrosion = c.assumed.find((a) => a.kind === "corrosion")?.n ?? 0;
          const consider = (skillId: string, keys: string[], v: number) => {
            if (Math.abs(Math.round(unit * v) - (hit.uncapped ?? hit.value)) > 1) return;
            const id = `${skillId}|${keys.join("*")}|${damageType}|${corrosion}`;
            const t = tally.get(id) ?? { skillId, keys, damageType, corrosion, agree: 0 };
            t.agree++;
            tally.set(id, t);
          };
          for (const a of values) {
            consider(a.skillId, [a.key], a.value);
            if (Math.abs(a.value - need) / need > 0.5) continue;
            for (const b of values) if (b.skillId === a.skillId && b.key !== a.key && b.key > a.key) consider(a.skillId, [a.key, b.key], a.value * b.value);
          }
        }
      }
    }
    out.push({ event, hits: hits.length, matches: [...tally.values()].sort((x, y) => y.agree - x.agree).slice(0, 8) });
  }
  return out;
}

/** A logged hit as the simulation of the logged casts has it (simulateLog). */
export interface SimulatedHit {
  readonly hit: LogHit;
  /** Its landing's damage in the replay (crit as logged, the log's effects no kit models added), or why there is none. */
  readonly simulated: number | { readonly unknown: string };
  /** Its landing in the simulation (damage, zones, modifiers by source, facts), when there is one. */
  readonly landing?: LandedHit;
}

/**
 * The logged casts simulated on the timeline and each logged hit compared with its landing's damage: the engine's
 * primary reading of the log check (enginecheck.ts engineReadings: the engine's damage path at the landing; from the log
 * only the crit, the effects no kit models, the enemy's HP, and what the replay can't judge). A plain match of the check
 * is this reading within ±1 (tests/logs.test.ts holds it to that). Hits the replay doesn't land have no value.
 */
export function simulateLog(data: GameData, fx: LogFixture, placement?: Placement, replay: LogBuffReplay = logBuffReplay(data, fx, placement ?? placeHits(data, fx)), byHit: EngineHits = engineHits(data, fx, replay, placement ?? replay.placement ?? placeHits(data, fx))): SimulatedHit[] {
  return fx.hits.map((hit) => {
    const r = byHit.get(hit) as EngineHit;
    if ("unknown" in r.landing) return { hit, simulated: r.landing };
    return { hit, simulated: r.primary ?? { unknown: "its primary reading doesn't apply" }, landing: r.landing };
  });
}

/** What the check knows of a logged hit besides its landing (enginecheck.ts HitPlace): the kit hits its event can be, its cast's kind and facts, the hit a Combustion tick keeps its attacker side from. */
export function hitPlace(data: GameData, fx: LogFixture, placement: Placement, replay: Pick<LogBuffReplay, "replay"> | null, logged: LogHit): HitPlace {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === logged.operator);
  const reaction = parseReactionEvent(logged.event);
  const found = reaction || !build ? [] : findHits(data, build, logged.event);
  const kit = build ? effectiveKit(data, build) : undefined;
  const placed = placement.hits.get(logged);
  const kind = placed ? placed.cast.kind : (kit?.skills.find((s) => found.some(([f]) => f.skillId === s.skillId))?.kind ?? null);
  const source = reaction?.kind === "combustionTick" ? tickSnapshotSource(fx, logged, replay?.replay ?? null) : null;
  return { found, kind, castFacts: castFactsOf(replay, placed?.cast), snapshotOf: source ? (source.application ? snapshotHit(source.hit, logged) : source.hit) : null };
}

/** The simulation's report: per operator, the logged hits it lands, how many within ±1, and the median ratio of logged to simulated damage. */
export function formatSimulatedLog(data: GameData, fx: LogFixture, hits: readonly SimulatedHit[], notes: readonly string[] = []): string {
  data = fixtureData(data, fx);
  const out = [`${fx.id}: the logged casts simulated (crits, the enemy's HP and effects no kit models from the log; the rest the engine's)`, ...notes];
  for (const b of fx.team) {
    const mine = hits.filter((x) => x.hit.operator === b.operator);
    const landed = mine.filter((x): x is SimulatedHit & { simulated: number } => typeof x.simulated === "number");
    const within = landed.filter((x) => Math.abs(x.simulated - (x.hit.uncapped ?? x.hit.value)) <= 1).length;
    const ratios = landed.map((x) => (x.hit.uncapped ?? x.hit.value) / Math.max(1, x.simulated)).sort((p, q) => p - q);
    const median = ratios.length ? (ratios[Math.floor((ratios.length - 1) / 2)] as number).toFixed(4) : "-";
    out.push(`  ${data.operators[b.operator]?.name ?? b.operator}: ${mine.length} hits, ${landed.length} landed, ${within} within ±1, median logged/simulated ${median}`);
  }
  return out.join("\n");
}
