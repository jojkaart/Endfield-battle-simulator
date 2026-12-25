// A logged fight's stage (DungeonTable) and the team-SP settings of its own the replay plays it under (the stage-SP
// round, 2026-11-28, in-game test 113: "there are some special battles that change either what you start with or the
// maximum or both"; the tower's Glaiver File starts at 700 SP of 700 and halves every gain).

import { artsIntensityStagger, Attr, type AttrType, type DamageFactor, enrageWindows, FPS, type GameData, type LandedHit, resolveValue, type StageSp, type StatPanel } from "@efsim/engine";
import { gameDataFor } from "@efsim/data";
import type { LogFixture, LogHit, StageFactor, StagePhaseEntry, StageSkillEntry } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { lifeEnds } from "./logtimes.ts";
import { listsStagger, loggedRecoveries } from "./replaysteps.ts";

/** The provenance note the importer writes (logs.ts importBattle: the log's dungeonContextId). */
const STAGE_NOTE = /from the stage's DungeonTable entry \(([^)]+)\)/;

/** Where a fight's stage came from (fixtureStageOf). */
export type StageSource = "field" | "note" | "enemy";

/**
 * The fight's stage and where it came from: the fixture's `stage` field (the log's dungeonContextId, round 25), else
 * the importer's provenance note (the same id, before the field), else, for a fixture imported without either, the
 * one stage listing its enemy id at its level (DungeonTable; 0eef's eny_0102_hstiger2_hdg021 at 90 is
 * indie_hard021_s only, not the takestwo stages listing its template at 50 and 85); undefined when no stage, or
 * several, fit. What the fixture records, never fitted to its hits.
 */
export function fixtureStageOf(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): { readonly stage: string; readonly from: StageSource } | undefined {
  data = fixtureData(data, fx);
  if (fx.stage !== undefined) return { stage: fx.stage, from: "field" };
  for (const n of fx.provenance.notes ?? []) {
    const m = STAGE_NOTE.exec(n);
    if (m) return { stage: m[1] as string, from: "note" };
  }
  const own = Object.entries(data.stages ?? {}).filter(([, es]) => es.some((e) => e.id === fx.enemy.id && e.level === fx.enemy.level)).map(([s]) => s);
  return own.length === 1 ? { stage: own[0] as string, from: "enemy" } : undefined;
}

/** The fight's stage (fixtureStageOf), or undefined. */
export function fixtureStage(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): string | undefined {
  data = fixtureData(data, fx);
  return fixtureStageOf(data, fx)?.stage;
}

/** The team-SP settings of the fight's stage (GameData.stageSp), or undefined for an ordinary stage or none known. */
export function fixtureStageSp(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): StageSp | undefined {
  data = fixtureData(data, fx);
  const stage = fixtureStage(data, fx);
  return stage !== undefined ? data.stageSp?.[stage] : undefined;
}

/**
 * The team's ultimate energy at the fight's start on its stage (GameData.stageEnergy, round 45: full on the boss-rush
 * stages and Tower 19), as TimelineScenario.startEnergy for every operator of the team, or undefined (0, the
 * ordinary start).
 */
export function fixtureStartEnergy(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage" | "team">): Readonly<Record<string, "full">> | undefined {
  data = fixtureData(data, fx);
  const stage = fixtureStage(data, fx);
  const own = stage !== undefined ? data.stageEnergy?.[stage] : undefined;
  return own?.start === "full" ? Object.fromEntries(fx.team.map((b) => [b.operator, "full" as const])) : undefined;
}

/**
 * The ms of each life's end the fight's enemy answers with a revival (EnemyData.revival, round 45: the Si boss's
 * life's end, which the level answers with its script and the logs with full ultimate bars), from the log: the first life's end (logtimes.ts
 * lifeEnds: an away stretch that starts where the damage so far is the enemy's Max HP or up to LIFE_END_OVER of one
 * more), `lifeEnd` its start (the life's last logged hit, which sends the level its signal), `back` its end (the boss's
 * first logged hit after it). None for an enemy without a revival, or one of several targets. Every development
 * Si-boss fight has one, at 50–52% of its total (0c14 87.40–107.27 s, 3f78 22.69–43.46 s, 4a64 29.15–51.31 s). The
 * log check's replay runs it as two replay event steps (replaysteps.ts revivalEvents: the level's answer after the
 * life's end, the bars' refill by the return).
 */
export function fixtureRevivals(data: GameData, fx: LogFixture): { readonly lifeEnd: number; readonly back: number }[] {
  data = fixtureData(data, fx);
  if (fx.severalTargets || !data.enemies[fx.enemy.id]?.revival) return [];
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  if (!max) return [];
  // The first life's end only: the boss revives once (the second's end is its death: d774's and de6a's stretch at
  // 100% of their totals, 124.50 and 142.45 s).
  const first = lifeEnds(fx, max).find((e) => e.lives === 1);
  return first ? [{ lifeEnd: first.from, back: first.to }] : [];
}

/**
 * A logged hit (its ms and Stagger bar, and its element where the caller has it), or a moment of the replay (ms), for
 * the stage's factor there (stageFactorAt).
 */
export type StageMoment = number | (Pick<LogHit, "t" | "poise"> & Partial<Pick<LogHit, "element">>);

/**
 * The fixture's stage factor entry (LogFixture.stageFactors) at a logged hit or a replay moment (ms), or none: every
 * entry covers [from, to); a break phase's (`endsAtBreak`: Hard 11's ×0.1, which its boss's born buff ends at the
 * Stagger break, abilityEvent 21: packages/data stageRules.ts loadBreakPhases) covers its `to` too for a logged hit
 * that lists a Stagger bar there: the breaking hit (c627 59.23 s, Arcane's seal 706 for the replay's 7,058; 8bca 69.84
 * s, Liino's bomb 4,425 for 44,248; c6d8 75.59 s, Zhuang Fangyi's attack 5), not the hits of that ms that list none
 * (c627's four Tangtang hits there read ×1.3, the Stagger's: after the break; 8bca's Arcane attack 1 and Combustion
 * tick ×1). The enginecheck.ts readers and the views' take it from here, never their own window test. A window with
 * a factor per element (StageFactor.byElement: a phase entry's) gives a logged hit with an element its element's
 * factor, as a window of its own (the same one for every hit of that element).
 */
export function stageFactorAt(fx: StageFactorFixture, at: StageMoment): StageFactor | undefined {
  const t = typeof at === "number" ? at : at.t;
  const breaking = typeof at !== "number" && at.poise !== undefined && at.poise !== null;
  const w = stageFactorsOf(fx).find((w) => t >= w.from && (t < w.to || (w.endsAtBreak !== undefined && t === w.to && breaking)));
  const element = typeof at === "number" ? undefined : at.element;
  return w?.byElement && element !== undefined && element !== null ? ofElement(w, element) : w;
}

const perElement = new WeakMap<StageFactor, Map<string, StageFactor>>();

/** A window with its element's factor (StageFactor.byElement; the window itself where the element takes `factor`). */
function ofElement(w: StageFactor, element: string): StageFactor {
  const factor = w.byElement?.[element] ?? w.factor;
  if (factor === w.factor) return w;
  let own = perElement.get(w);
  if (!own) perElement.set(w, (own = new Map()));
  let x = own.get(element);
  if (!x) own.set(element, (x = { ...w, factor }));
  return x;
}

/**
 * What stageFactorAt reads of a fixture: its stageFactors, and for a skill entry its enemy and game version, for a
 * phase entry those and its hits (the log's Stagger break).
 */
export type StageFactorFixture = Pick<LogFixture, "stageFactors"> & Partial<Pick<LogFixture, "enemy" | "provenance" | "id" | "hits">>;

type StageEntry = StageFactor | StageSkillEntry | StagePhaseEntry;

const expanded = new WeakMap<readonly StageEntry[], readonly StageFactor[]>();

/** A skill entry (no `factor`: the data's windows give them) or a window as written (round 40, the round-39-stages report point 3). */
function isSkillEntry(w: StageEntry): w is StageSkillEntry {
  return "skill" in w && !("factor" in w);
}

/** A break phase's start (no `factor` nor `to`: the data's damage taken and the log's break give them; round 53). */
function isPhaseEntry(w: StageEntry): w is StagePhaseEntry {
  return "phase" in w;
}

/**
 * A phase entry's window (StagePhaseEntry, round 53): the enemy's break phase of that buff (EnemyData.breakPhases, in
 * the data of the fixture's game version) from `from` to the log's Stagger break, the first hit at or after `from`
 * whose bar reaches 0 (else the log's last hit: no break, the phase to the end), `factor` the damage taken most
 * elements share and `byElement` each element's. Every Hard 11 log (8bca, c627, c6d8) reads so: the hand-written
 * windows before round 53 had `to` at that break and ×0.1 (no Ether hit in any: tests/stage-factors.test.ts).
 */
function phaseWindow(fx: StageFactorFixture, w: StagePhaseEntry): StageFactor {
  const who = fx.id ?? "a fixture";
  if (!fx.enemy || !fx.provenance || !fx.hits) throw new Error(`${who}: a stageFactors entry names the break phase ${w.phase}, which needs the fixture's enemy, game version and hits`);
  const phases = gameDataFor({ provenance: fx.provenance }).enemies[fx.enemy.id]?.breakPhases ?? [];
  const phase = phases.find((p) => p.buff === w.phase);
  if (!phase) throw new Error(`${who}: its stageFactors entry names ${w.phase}, which isn't one of ${fx.enemy.id}'s break phases (EnemyData.breakPhases: ${phases.map((p) => p.buff).join(", ") || "none"})`);
  const factors = Object.values(phase.damageTaken);
  const counts = new Map<number, number>();
  for (const f of factors) counts.set(f, (counts.get(f) ?? 0) + 1);
  const factor = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 1;
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const to = hits.find((h) => h.t >= w.from && h.poise?.bar === 0)?.t ?? (hits.at(-1)?.t ?? w.from) + 1;
  return { from: w.from, to, factor, why: `${w.phase} (EnemyData.breakPhases) from ${w.from} ms to the log's Stagger break: ${w.why}`, endsAtBreak: w.phase, byElement: { ...phase.damageTaken } };
}

/**
 * A fixture's stage factor windows (stageFactorsOf) as a simulation's damage-taken windows in frames
 * (TimelineScenario.damageFactors; round 70, the round-69-census report point 2): unaided.ts unaidedScenario gives the
 * simulation of the log the factors the log check reads at each logged hit, so its landings and landedTotal carry
 * them. Each window's [from, to) in the log's frames, its `byElement` as the fixture's. A break phase's window
 * (`endsAtBreak`) is left out: it ends at the simulation's own Stagger break, so the simulation enters it with an enemy
 * action `breakPhase` at its start (stageBreakPhaseStarts; engine stagerules.ts breakPhaseModifiers; the
 * backlog-after-round-70 point 1: round 70 ended it at the log's break, wherever the simulation broke the bar).
 */
export function stageDamageFactors(fx: StageFactorFixture): DamageFactor[] {
  const frame = (ms: number) => Math.round((ms * FPS) / 1000);
  return stageFactorsOf(fx).flatMap((w) => {
    const [from, to] = [frame(w.from), frame(w.to)];
    if (to <= from || w.endsAtBreak !== undefined) return [];
    return [{ from, to, factor: w.factor, ...(w.byElement ? { byElement: w.byElement } : {}), why: w.part ?? "stageFactors" }];
  });
}

/**
 * The frames a fixture's break phases start at (its stageFactors phase entries' `from`: the boss's skill, which its AI
 * times), for a simulation's enemy actions `breakPhase` (unaided.ts unaidedScenario): the phase's factors are the
 * enemy's (EnemyData.breakPhases), its end the simulation's own Stagger break.
 */
export function stageBreakPhaseStarts(fx: StageFactorFixture): number[] {
  return stageFactorsOf(fx)
    .filter((w) => w.endsAtBreak !== undefined)
    .map((w) => Math.round((w.from * FPS) / 1000));
}

/**
 * A landing's kit Stagger (its KitHit.poise resolved as it landed, × a random count's scale), before the attacker's
 * and the enemy's scalars; 0 for a landing without its inputs (a status's) or without Stagger, or a Final Strike's
 * Stagger off its operator's control (poiseControlledOnly). Round 74: what the log check's landings could deal between
 * two logged bars (loggedInterrupts), and the probe scripts/probes/stagger/unaided-poise.ts.
 */
export function landingKitStagger(data: GameData, h: LandedHit): number {
  const i = h.inputs;
  if (!i || i.kind !== "hit" || i.hit.poise === undefined) return 0;
  if (i.hit.poiseControlledOnly && i.options.situation?.controlled !== h.operator) return 0;
  return resolveValue(data, i.build, i.panel, h.skillId, i.hit.poise, i.options.situation ?? {}) * (h.landed?.scale ?? 1);
}

/**
 * The Stagger a Lift's or Knock Down's own landing deals beside its damage (engine landing.ts dealStatusStagger: its
 * poise from the data × its applier's Arts Intensity then and Stagger efficiency, the panel's), before the enemy's
 * scalar; 0 for any other landing.
 */
export function landingStatusStagger(data: GameData, h: LandedHit): number {
  const i = h.inputs;
  if (i?.kind !== "status" || (i.reaction.kind !== "lift" && i.reaction.kind !== "knockdown")) return 0;
  const intensity = 100 * ((h.scaleParts.find((p) => p.key === "arts intensity")?.value ?? 1) - 1);
  return data.constants.statusStagger[i.reaction.kind] * artsIntensityStagger(intensity) * staggerEfficiency(data, i.panel);
}

/** The panel's Stagger efficiency (attribute 26). */
const staggerEfficiency = (data: GameData, panel: StatPanel): number => panel.attrs[Attr.PoiseDamageOutputScalar]?.total ?? data.attributeDefaults[Attr.PoiseDamageOutputScalar] ?? 1;

/** The Stagger landed by a logged moment, before the enemy's scalar: at it, and since the moment before it. */
export interface MomentStagger {
  readonly at: number;
  readonly before: number;
}

/**
 * The Stagger some landings deal by logged moment (ms, in order), × their operator's Stagger efficiency: a kit hit's, a
 * triggered one's, a Lift's or Knock Down's own (round 124). Each landing counts once: at the nearest moment within a
 * frame of it, else before the first moment after it.
 */
export function landedStaggerByMoment(data: GameData, hits: readonly LandedHit[]): (moments: readonly number[]) => MomentStagger[] {
  return (moments) => {
    const frames = moments.map((ms) => Math.round((ms * FPS) / 1000));
    const out = moments.map(() => ({ at: 0, before: 0 }));
    for (const h of hits) {
      const stagger = landingStatusStagger(data, h) || (h.inputs ? landingKitStagger(data, h) * staggerEfficiency(data, h.inputs.panel) : 0);
      if (!stagger) continue;
      const near = Math.min(...frames.map((f) => Math.abs(f - h.frame)));
      const i = near <= 1 ? frames.findIndex((f) => Math.abs(f - h.frame) === near) : frames.findIndex((f) => f > h.frame);
      const moment = out[i];
      if (moment) moment[near <= 1 ? "at" : "before"] += stagger;
    }
    return out;
  };
}

/** How far a bar drop may sit from a whole number of interrupts and still be read as them (loggedInterrupts). */
export const INTERRUPT_TOLERANCE = 1.5;

/** An interrupted weakness the log's Stagger bar shows (loggedInterrupts). */
export interface LoggedInterrupt {
  /** The logged moment (ms) whose bar first shows it: the interrupt came after `from` and by then. */
  readonly t: number;
  readonly from: number;
  /** The enemy's weakness Stagger (EnemyData.weaknessPoise), before its Stagger taken; `count` of them in the drop. */
  readonly poise: number;
  readonly count: number;
  /** The bar's drop between the two logged moments, and the kit Stagger the caller found there. */
  readonly drop: number;
  readonly kit: number;
}

/**
 * The interrupted weaknesses a fight's log shows (round 74; engine EnemyData.weaknessPoise, an enemy action
 * `interrupt`): between two logged Stagger bars (the hits at one ms with a logged Stagger: the bar before them, the
 * bar after) a drop that the landings' own Stagger there (`landed`, the caller's: landedStaggerByMoment of the log
 * check's landings, whose logged Stagger the export lists on few hits; of those at the later moment only what its lines
 * don't account for, a Lift's own and the Swordmancer hit's) leaves as a whole number of one of the enemy's weakness
 * values × its Stagger taken at the time (attribute 24, × a break phase's factor inside a stageFactors phase window),
 * within INTERRUPT_TOLERANCE. Hard 11's three development fights: four each, 150 = 100 × 1.5 inside the ×0.1 phase
 * (600 of the 980 bar, which the unaided simulation had never made: it never broke the bar). The game's interrupting
 * hit isn't in the log (the interrupted buff's DamageAction deals no damage): the interrupt is read at the later bar.
 * None for an enemy without weakness values, or while the bar is empty (Staggered).
 */
export function loggedInterrupts(data: GameData, fx: LogFixture, landed: (moments: readonly number[]) => readonly MomentStagger[]): LoggedInterrupt[] {
  data = fixtureData(data, fx);
  const enemy = data.enemies[fx.enemy.id];
  const values = enemy?.weaknessPoise ?? [];
  if (!enemy || !values.length) return [];
  const attr = enemy.staticAttrs[Attr.PoiseDamageTakenScalar] ?? data.attributeDefaults[Attr.PoiseDamageTakenScalar] ?? 1;
  const phaseFactor = (enemy.breakPhases ?? []).reduce((f, p) => f * p.poiseDamageTaken, 1);
  const phases = stageFactorsOf(fx).filter((w) => w.endsAtBreak !== undefined);
  // Outside a phase the fixture enters, the boss's calm state (EnemyBreakPhase.calmPoiseTaken), as the simulation's
  // resources.ts breakPhasePoise reads it.
  const calmFactor = phases.length ? (enemy.breakPhases ?? []).reduce((f, p) => f * p.calmPoiseTaken, 1) : 1;
  const taken = (ms: number) => attr * (phases.some((w) => ms >= w.from && ms <= w.to) ? phaseFactor : calmFactor);
  const groups: { t: number; before: number; bar: number }[] = [];
  for (const h of fx.hits.filter((x) => x.poise).sort((a, b) => a.t - b.t)) {
    const p = h.poise as NonNullable<LogHit["poise"]>;
    const g = groups.at(-1);
    if (g && g.t === h.t) {
      g.before = Math.max(g.before, p.bar + p.dealt);
      g.bar = Math.min(g.bar, p.bar);
    } else groups.push({ t: h.t, before: p.bar + p.dealt, bar: p.bar });
  }
  const out: LoggedInterrupt[] = [];
  const staggers = landed(groups.map((g) => g.t));
  groups.forEach((g, i) => {
    const prev = groups[i - 1];
    if (!prev || prev.bar <= 0) return;
    const drop = prev.bar - g.before;
    if (drop <= INTERRUPT_TOLERANCE) return;
    const { at, before } = staggers[i] ?? { at: 0, before: 0 };
    const unlisted = Math.max(0, at * taken(g.t) - (g.before - g.bar));
    const kit = before * taken(g.t) + unlisted;
    const left = drop - kit;
    for (const poise of [...values].reverse()) {
      const one = poise * taken(g.t);
      const count = Math.round(left / one);
      if (count >= 1 && Math.abs(left - count * one) <= INTERRUPT_TOLERANCE) {
        out.push({ t: g.t, from: prev.t, poise, count, drop: Math.round(drop * 1000) / 1000, kit: Math.round(kit * 1000) / 1000 });
        return;
      }
    }
  });
  return out;
}

/**
 * The ms (the first hit after it) at which the enemy filled its Stagger bar itself, by the log (round 124): from above
 * empty, or out of a Stagger shorter than the enemy's own (attribute 21 × 31, which time stops only lengthen).
 * Rhodagn's phase change (docs/in-game-tests.md test 100), 8915's bear, c3c7's second life. None for an enemy whose
 * revival the simulation plays (fixtureRevivals), nor for several targets, whose bars are several.
 */
export function loggedRefills(data: GameData, fx: LogFixture): number[] {
  data = fixtureData(data, fx);
  const enemy = data.enemies[fx.enemy.id];
  if (!enemy || enemy.revival || fx.severalTargets) return [];
  const attr = (id: AttrType) => enemy.staticAttrs[id] ?? data.attributeDefaults[id] ?? 1;
  const staggerMs = 1000 * attr(Attr.PoiseRecTime) * attr(Attr.PoiseRecTimeScalar);
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  return loggedRecoveries(fx).filter((t) => {
    const before = hits.filter((h) => h.t < t);
    const last = before.findLastIndex((h) => h.poise !== undefined && h.poise.bar > 0);
    if (last < 0) return false;
    // Empty by a hit's line, or by what no line shows (a Lift): then the first hit that lists the Stagger.
    const empty = before.slice(last + 1).find((h) => h.poise !== undefined || listsStagger(h));
    return !empty || t - empty.t < staggerMs;
  });
}

/**
 * A fixture's skill entries as written (StageSkillEntry: the boss's enrage cast and the enraged shield's end, ms), for
 * a check of the entry itself against the replay; every window reader takes stageFactorsOf or stageFactorAt.
 */
export function stageSkillEntries(fx: Pick<LogFixture, "stageFactors">): readonly StageSkillEntry[] {
  return (fx.stageFactors ?? []).filter(isSkillEntry);
}

/**
 * A fixture's stage factor windows, each skill entry (StageSkillEntry: a boss's enrage cast, round 39) expanded into
 * its enemy's windows (EnemyData.enrage, engine stage.ts enrageWindows) in the data of the fixture's game version:
 * the calm shield from the fight's start, the skill's absorb factor, the enraged shield to the entry's `to`, each
 * window's `why` the entry's with its part; each phase entry (StagePhaseEntry: a break phase's start, round 53) into
 * its window (phaseWindow). Plain entries as written. Read once per fixture.
 */
export function stageFactorsOf(fx: StageFactorFixture): readonly StageFactor[] {
  const entries = fx.stageFactors;
  if (!entries?.length) return [];
  const done = expanded.get(entries);
  if (done) return done;
  const out: StageFactor[] = [];
  for (const w of entries) {
    if (isPhaseEntry(w)) {
      out.push(phaseWindow(fx, w));
      continue;
    }
    if (!isSkillEntry(w)) {
      out.push(w);
      continue;
    }
    if (!fx.enemy || !fx.provenance) throw new Error(`${fx.id ?? "a fixture"}: a stageFactors entry names the skill ${w.skill}, which needs the fixture's enemy and game version`);
    const enrage = gameDataFor({ provenance: fx.provenance }).enemies[fx.enemy.id]?.enrage;
    if (!enrage || enrage.skill !== w.skill) throw new Error(`${fx.id ?? "a fixture"}: its stageFactors entry names ${w.skill}, which isn't ${fx.enemy.id}'s enrage skill (EnemyData.enrage: ${enrage?.skill ?? "none"})`);
    const frame = (ms: number) => (ms * FPS) / 1000;
    for (const x of enrageWindows(enrage, frame(w.from), frame(w.to))) {
      out.push({ from: (x.from * 1000) / FPS, to: (x.to * 1000) / FPS, factor: x.factor, why: `${x.part} (${w.skill} cast at ${w.from} ms): ${w.why}`, skill: w.skill, part: x.part });
    }
  }
  expanded.set(entries, out);
  return out;
}
