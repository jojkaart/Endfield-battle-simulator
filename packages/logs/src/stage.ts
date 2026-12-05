// A logged fight's stage (DungeonTable) and the team-SP settings of its own the replay plays it under (the stage-SP
// round, 2026-11-28, in-game test 113: "there are some special battles that change either what you start with or the
// maximum or both"; the tower's Glaiver File starts at 700 SP of 700 and halves every gain).

import { Attr, enrageWindows, FPS, type GameData, type StageSp } from "@efsim/engine";
import { gameDataFor } from "@efsim/data";
import type { LogFixture, LogHit, StageFactor, StageSkillEntry } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { lifeEnds } from "./logtimes.ts";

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

/** A logged hit (its ms and Stagger bar), or a moment of the replay (ms), for the stage's factor there (stageFactorAt). */
export type StageMoment = number | Pick<LogHit, "t" | "poise">;

/**
 * The fixture's stage factor entry (LogFixture.stageFactors) at a logged hit or a replay moment (ms), or none: every
 * entry covers [from, to); a break phase's (`endsAtBreak`: Hard 11's ×0.1, which its boss's born buff ends at the
 * Stagger break, abilityEvent 21: packages/data stageRules.ts loadBreakPhases) covers its `to` too for a logged hit
 * that lists a Stagger bar there: the breaking hit (c627 59.23 s, Arcane's seal 706 for the replay's 7,058; 8bca 69.84
 * s, Liino's bomb 4,425 for 44,248; c6d8 75.59 s, Zhuang Fangyi's attack 5), not the hits of that ms that list none
 * (c627's four Tangtang hits there read ×1.3, the Stagger's: after the break; 8bca's Arcane attack 1 and Combustion
 * tick ×1). The enginecheck.ts readers and the views' take it from here, never their own window test.
 */
export function stageFactorAt(fx: StageFactorFixture, at: StageMoment): StageFactor | undefined {
  const t = typeof at === "number" ? at : at.t;
  const breaking = typeof at !== "number" && at.poise !== undefined && at.poise !== null;
  return stageFactorsOf(fx).find((w) => t >= w.from && (t < w.to || (w.endsAtBreak !== undefined && t === w.to && breaking)));
}

/** What stageFactorAt reads of a fixture: its stageFactors, and for a skill entry its enemy and game version. */
export type StageFactorFixture = Pick<LogFixture, "stageFactors"> & Partial<Pick<LogFixture, "enemy" | "provenance" | "id">>;

const expanded = new WeakMap<readonly (StageFactor | StageSkillEntry)[], readonly StageFactor[]>();

/** A skill entry (no `factor`: the data's windows give them) or a window as written (round 40, the round-39-stages report point 3). */
function isSkillEntry(w: StageFactor | StageSkillEntry): w is StageSkillEntry {
  return !("factor" in w);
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
 * window's `why` the entry's with its part. Plain entries as written. Read once per fixture.
 */
export function stageFactorsOf(fx: StageFactorFixture): readonly StageFactor[] {
  const entries = fx.stageFactors;
  if (!entries?.length) return [];
  const done = expanded.get(entries);
  if (done) return done;
  const out: StageFactor[] = [];
  for (const w of entries) {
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
