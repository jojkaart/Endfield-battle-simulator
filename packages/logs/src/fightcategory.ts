// A logged fight's category for the accuracy scoreboard (round 49, the owner 2026-12-05: "divide the logs into
// categories. Logs where the error is likely mainly operator kit implementation problems and logs where stage
// mechanics are likely source of the error"): a "kit" fight is against an ordinary enemy on a stage that adds nothing
// beyond the enemy's attributes, so what is left of its error is the operators' kits and the replay's general rules;
// a "stage" fight's stage or enemy has scripted mechanics, so its error may be the stage's.
//
// Decided before any error is read, from the fixture's stage and enemy and the game data only (no hit, no verdict, no
// hand-written stageFactors: a hold-out is never debugged, so a mark only debugging writes would put every hold-out
// among the kit fights). The several-targets fights stay their own group in the scoreboard (log reconstruction).
//
// Over the 100 development logs at 742795d (docs/journal/2026-12-05-08-round-49-accuracy-categories-kit-and-stage-fights.md),
// each criterion marks:
//   - a high-difficulty stage (DungeonTable dungeonCategory dungeon_highdifficulty, the "Agony" stages): 20 fights
//     (Hard 1, 2, 11, 15, 16, 18, 21, 27, 31, 32, 33; six of them several-targets): every one of them is built
//     around its own scripted mechanics (its feature text: summons, immunities, enrage shields, a stage status,
//     phases), most of which no reader models;
//   - a stage rule the data compile onto the enemy (EnemyData teamBuff, statusRules, breakPhases, numberShield,
//     openingShield, enrage, revival: packages/data stageRules.ts and enemyFacts.ts): 36 fights (Tower 25's team
//     buff 6, Tower 24's status rules 7, Hard 11's break phases 3, Hard 33's number shields 3, the opening shields of
//     Tower 19, Hard 32 and Gloomwald's Rage 7, Hard 18's enrage 1, the Si boss's revival 9), 27 of them outside the
//     high-difficulty stages;
//   - a stage rule a loader left out for the enemy (stageRules.ts stageRulesNotRead): 1 (Hard 31);
//   - a stage param no reader models (stagereads.ts unreadStageParams, against the fight's version's data): 4, the
//     Tower 19 fights of game 1.6, also marked by their opening shield (stagereads.ts reads the newest DungeonTable:
//     its shieldstack 3 against 1.6's compiled 5 stacks);
//   - an enemy with a stage-wide effect the data don't hold (enginecheck.ts STAGE_ENEMIES, Hard 33's slug: 3) or a
//     scripted guard on every hit found by a development fixture's stageFactors (SCRIPTED_ENEMIES: Ruan Yi, 1).
// Together 48 stage fights and 52 kit fights. Not a criterion: a stage's team SP (GameData.stageSp: Tower 16, 21; 17
// fights) and its start energy (GameData.stageEnergy: the boss rushes and Tower 19; 31): resources the replay reads
// beside the logged casts, which move no hit's damage. Every development fight enginecheck.ts stageFight marks (12)
// is a stage fight here (tests/fight-category.test.ts).

import { loadEnemyAliases, readTable, stageRulesNotRead } from "@efsim/data";
import type { EnemyData, GameData } from "@efsim/engine";
import { STAGE_ENEMIES } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { fixtureStageOf } from "./stage.ts";
import { stageParamReads, unreadStageParams } from "./stagereads.ts";
import type { LogFixture } from "./zmdlogs.ts";

export type FightCategory = "kit" | "stage";

/**
 * The totals key of a stage fight by its category (1, present only there; snapshotentry.ts): the scoreboard's kit and
 * stage rows (scripts/accuracy.ts). It describes, never a verdict (accuracy.ts isDescribingKey); apart from the `stage`
 * key (enginecheck.ts stageFight, which reads the fixture's stageFactors and hits: the by-operator "Without stage
 * fights" column keeps it).
 */
export const STAGE_CATEGORY_KEY = "category stage";

/** What the category reads of a fixture: its stage and enemy (and its game version), never a hit. */
export type CategoryFixture = Pick<LogFixture, "enemy" | "provenance" | "stage"> & Partial<Pick<LogFixture, "id" | "team">>;

/**
 * Enemies whose own scripted mechanics act on every operator's hits outside any table the project reads, found by a
 * development fixture's stageFactors (an enemy id, so a hold-out against it is a stage fight too): Ruan Yi's guard
 * (×0.05 until a mini Stagger break, 94e2: buff_eny_0081_ruanyi_P1_weakness_5, in neither source).
 */
export const SCRIPTED_ENEMIES: Readonly<Record<string, string>> = {
  eny_0081_ruanyi: "Ruan Yi's guard until a mini Stagger break (94e2's stageFactors; its weakness buff in neither source)",
};

/** The EnemyData fields a stage rule compiles onto an enemy (packages/data stageRules.ts, enemyFacts.ts). */
export const STAGE_RULE_FIELDS = ["teamBuff", "statusRules", "breakPhases", "numberShield", "openingShield", "enrage", "revival"] as const satisfies readonly (keyof EnemyData)[];

/** The criteria a stage fight meets (fightCategory), by id: each with why, for the views and the journal's counts. */
export type CategoryCriterion = "high-difficulty" | "stage rule" | "rule not read" | "unread params" | "stage enemy";

export interface CategoryRead {
  readonly category: FightCategory;
  /** The criteria met, each with its reason (none: a kit fight). */
  readonly why: readonly { readonly criterion: CategoryCriterion; readonly detail: string }[];
}

let dungeons: Readonly<Record<string, unknown>> | undefined;
let notRead: readonly { readonly enemies: readonly string[]; readonly loader: string; readonly id: string }[] | undefined;
/** stageParamReads per data (a version's, or a test's) and stage and enemy: it parses DungeonTable each call. */
const unreadCache = new WeakMap<GameData, Map<string, string>>();

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A stage's DungeonTable dungeonCategory (the newest table), or undefined. */
function dungeonCategory(stage: string): string | undefined {
  dungeons ??= readTable("rmxlinux", "DungeonTable") as Record<string, unknown>;
  const row = dungeons[stage];
  const c = isObj(row) ? row["dungeonCategory"] : undefined;
  return typeof c === "string" ? c : undefined;
}

/**
 * A fight's category and the criteria it meets, from its stage (fixtureStageOf: the fixture's field, the importer's
 * note or its enemy's one stage) and its enemy in the data of its game version. The header lists the criteria.
 */
export function fightCategory(data: GameData, fx: CategoryFixture): CategoryRead {
  data = fixtureData(data, fx);
  const why: { criterion: CategoryCriterion; detail: string }[] = [];
  const stage = fixtureStageOf(data, fx)?.stage;
  const enemy = data.enemies[fx.enemy.id];
  if (stage !== undefined && dungeonCategory(stage) === "dungeon_highdifficulty") why.push({ criterion: "high-difficulty", detail: `${stage} is a high-difficulty stage (DungeonTable dungeonCategory)` });
  const rules = STAGE_RULE_FIELDS.filter((k) => enemy?.[k] !== undefined);
  if (rules.length) why.push({ criterion: "stage rule", detail: `${fx.enemy.id} carries ${rules.join(", ")} (EnemyData)` });
  notRead ??= stageRulesNotRead("rmxlinux", loadEnemyAliases("rmxlinux"));
  const left = notRead.filter((n) => n.enemies.includes(fx.enemy.id));
  if (left.length) why.push({ criterion: "rule not read", detail: left.map((n) => `${n.loader} left out ${n.id}`).join("; ") });
  if (stage !== undefined) {
    let cache = unreadCache.get(data);
    if (!cache) unreadCache.set(data, (cache = new Map()));
    const key = `${stage} ${fx.enemy.id}`;
    let unread = cache.get(key);
    if (unread === undefined) cache.set(key, (unread = unreadStageParams(stageParamReads(data, stage, fx.enemy.id))));
    if (unread) why.push({ criterion: "unread params", detail: `${stage}: ${unread} (stagereads.ts)` });
  }
  const own = STAGE_ENEMIES[fx.enemy.id] ?? SCRIPTED_ENEMIES[fx.enemy.id];
  if (own !== undefined) why.push({ criterion: "stage enemy", detail: `${fx.enemy.id}: ${own}` });
  return { category: why.length ? "stage" : "kit", why };
}
