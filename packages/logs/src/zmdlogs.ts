// ZMDLogs battle logs → log fixtures (fixtures/zmdlogs-*.json). A fixture
// keeps only extracted numbers: each operator's build in our format, and
// each damage hit with the buff effects the log says were active. No player
// names or account IDs (docs/data-sources.md#licences-and-terms-in-short).

import type { Build, Element, Zone } from "@efsim/engine/core";
import { ELEMENTS } from "@efsim/engine/core";

/** ZMDLogs zone names → our zones (verified on btl_upload_40d9a3c1da37, see effects.ts). */
export const ZMDLOGS_ZONES: Readonly<Record<string, Zone>> = {
  atk: "atk",
  dmg_inc: "damageBonus",
  amp: "amp",
  fragile: "susceptibility",
  vuln_taken: "damageTaken",
  prod_vuln_taken: "multiplicative",
  res: "ignoreResistance",
  arts_strength: "artsIntensity",
};

/**
 * Zones that act on the target's side. A buff on an operator with one of
 * these is about damage the operator takes (e.g. Endministrator's talent,
 * `vuln_taken` on allies), so it doesn't change the operator's hits. An
 * effect with one of them on a hit is the enemy's debuff (buffreplay.ts
 * loggedLaneEnds).
 */
export const TARGET_SIDE_ZONES: ReadonlySet<Zone> = new Set(["susceptibility", "damageTaken", "multiplicative"]);

export interface LogEffect {
  readonly buff: string;
  readonly zone: Zone;
  readonly element: Element | null;
  readonly value: number;
  /** The operator whose buff it is (the buff lane's sourceCharacterKey; imports since 2026-11-16). */
  readonly source?: string;
  /** When the buff lane started, ms (imports since 2026-11-16). */
  readonly since?: number;
}

export interface LogHit {
  readonly t: number;
  readonly operator: string;
  /** The enemy hit, in a fight against several (multi-target fixtures only; the log can't tell apart enemies of one type). */
  readonly target?: string;
  readonly event: string;
  readonly value: number;
  /** Damage before the target's damage cap, when the cap cut it. */
  readonly uncapped?: number;
  /** Crit flag; null when the log couldn't tell. */
  readonly crit: boolean | null;
  readonly element: Element | null;
  /** Buff effects on the attacker or the target active at this hit. */
  readonly effects: readonly LogEffect[];
  /** Buffs that start or end exactly at this hit; the log can't say whether they applied. */
  readonly boundaryEffects: readonly LogEffect[];
  /**
   * Active buffs whose effect the log can't quantify (it lists their zones
   * without values, e.g. Corrosion's ramping resistance shred). Hits under
   * these only match once the engine models the buff.
   */
  readonly unquantified: readonly { readonly buff: string; readonly since: number; readonly source: string }[];
  /**
   * The Stagger the hit dealt, as the log has it (poiseDamage): `dealt` (positive) and the enemy's Stagger bar
   * after it. Absent on hits that dealt none, and in fixtures imported before 2026-10-26 (zmdlogsPoise). `origin`: the
   * skill the Stagger is credited to (poiseDamage.orig_source; imports and refreshes since 2026-11-16), which tells
   * e.g. Si's Final Stroke burst (normal_skill_2) from an Inksoul expiry (normal_skill_inkmove_2).
   */
  readonly poise?: {
    readonly dealt: number;
    /**
     * The Stagger bar this hit leaves: before it the bar was `bar + dealt` (replaysteps.ts loggedPoiseBars). It falls
     * in the game's order inside a batched ms, the log's only record of that order (castassembly.ts batchOrder; the
     * batched-landings report point 1: read as rising, c4f3's bars at 7.05 s put Chen's combo first, not Estella's).
     */
    readonly bar: number;
    readonly origin?: string;
  };
}

export interface LogFixture {
  readonly $schema?: string;
  readonly id: string;
  readonly description: string;
  readonly provenance: {
    readonly source: string;
    readonly url: string;
    readonly battleId: string;
    readonly parserVersion: string;
    readonly inGame: true;
    /** The battle's start (the detail's battleStartAt): the game version it was played on (@efsim/data versionOf). */
    readonly measured: string;
    readonly verifiedAgainst: Record<string, string>;
    /** The kept game version, where the battle's start can't tell it (inside a release window): docs/design/data.md#game-versions. */
    readonly dataVersion?: string;
    readonly notes: readonly string[];
  };
  readonly enemy: { readonly id: string; readonly level: number };
  /** The fight's stage (DungeonTable id), from the log's dungeonContextId (round 25; packages/logs stage.ts fixtureStage). */
  readonly stage?: string;
  readonly team: readonly Build[];
  readonly hits: readonly LogHit[];
  /**
   * Skill events the log records without damage: casts' starts as the log has them (zmdlogsCasts), in ms. Not the kit's
   * frame 0: how far off depends on the skill kind, presses in another's time stop are logged at its end, and the slot's
   * skill is named, not the variant (docs/design/data.md "What the log records"). Absent in fixtures imported before
   * 2026-10-25.
   */
  readonly casts?: readonly LogCast[];
  /** Hand-written: the replay's landings the log doesn't have and can't, each with why (the totals leave them out). */
  readonly absent?: readonly AbsentLanding[];
  /**
   * Hand-written: build inputs the export omits or got wrong, set over the exported build when the fixture is read
   * (logs.ts readLogFixture applies them to `team`; readLogFixtureRaw doesn't), each with its evidence.
   */
  readonly buildOverrides?: readonly BuildOverride[];
  /**
   * Hand-written: a stage's damage factor on every hit in a window, which no game table the project reads has and the
   * log doesn't list (c6d8's ×0.1), read from the log as every operator's hits at one factor there (enginecheck.ts
   * stageModifiers), each with its evidence; or a boss's enrage skill cast (StageSkillEntry: 8915's Skydrummer, whose
   * shields the data gives), or a boss's break phase's start (StagePhaseEntry: Hard 11's ×0.1, whose factors and end
   * the data gives). Read through stage.ts stageFactorAt (a skill or phase entry expanded into its windows).
   */
  readonly stageFactors?: readonly (StageFactor | StageSkillEntry | StagePhaseEntry)[];
  /**
   * Hand-written: the fight is against several enemies of one template, which the log names by one enemy id (so the
   * import couldn't put it under fixtures/multi-target/), with the evidence. The check reads it per target (engine
   * assumption several-targets `targets`: targets.ts), `atOnce` the most alive at once (default 2), `fromStart` all of
   * them there from the start (a kill leaves the others), `hp` each target's HP (one enemy type, its evidence in `why`:
   * a killed target's hits sum to it, which `zmdlogs targets` holds each target of the assignment against; round 35
   * built it into the assignment and dropped it, docs/tried/2026-12-02-hp-check-assignment.diff); the scoreboard keeps
   * it out of the development and earlier-pending rows (scripts/accuracy.ts, its own row).
   */
  readonly severalTargets?: { readonly why: string; readonly atOnce?: number; readonly fromStart?: true; readonly hp?: number };
  /**
   * Hand-written: build-offset candidates (`zmdlogs offsets`) left open, each with why (a stage phase not yet a
   * stageFactors entry, a build input no round has fitted): the screen (buildoffsets.ts unexplainedOffsets) leaves
   * them, as it leaves one a buildOverrides entry accounts for. Record-only. Round 27 (the 1.7 log refresh report
   * point 1): the import round wrote ten of these into code (OFFSETS_EXPLAINED) after a failed snapshots run.
   */
  readonly openOffsets?: readonly OpenOffset[];
  /**
   * Hand-written: whole-game pauses shorter than an away stretch (logtimes.ts awayWindows: 6 s), which the log's clock
   * runs through while every clock of the game stops, the casters' own timelines too: the replay holds every clock there
   * (replayrun.ts, engine pauseHold), each with its evidence (a cast's own landings further apart than its frames and the
   * stops between allow, the rest of the team's clocks with them: scripts/probes/pauses/stretched-casts.ts).
   */
  readonly pauses?: readonly LogPause[];
}

/**
 * A whole-game pause (LogFixture.pauses): every clock stops for `ms` of the log's clock from `at` (ms), the world's and
 * every operator's alike.
 */
export interface LogPause {
  readonly at: number;
  readonly ms: number;
  readonly why: string;
}

/** A build-offset candidate a fixture leaves open (LogFixture.openOffsets). */
export interface OpenOffset {
  readonly operator: string;
  readonly why: string;
}

/**
 * A stage's damage factor (LogFixture.stageFactors): every hit logged at or after `from` and before `to` (ms) takes
 * × `factor` in the multiplicative zone, as do the replay's landings then (the fight's totals).
 */
export interface StageFactor {
  readonly from: number;
  readonly to: number;
  readonly factor: number;
  readonly why: string;
  /**
   * The enemy's break phase this is (EnemyData.breakPhases: a buff its born buff ends at the Stagger break, Hard 11's
   * buff_eny_0090_wgabyss_State_Cold_hdg010): `to` is then the log's Stagger break (the ms of the first hit at or after
   * `from` whose bar reaches 0) and the hits there that list a Stagger bar, the breaking hit's, are still inside it
   * (stage.ts stageFactorAt); `factor` is the phase's damage taken (tests/stage-factors.test.ts).
   */
  readonly endsAtBreak?: string;
  /**
   * Set on a window expanded from a StagePhaseEntry (stage.ts stageFactorsOf): the phase's damage taken per element
   * (EnemyData.breakPhases; Hard 11's Ether ×1), `factor` the one most elements take. stageFactorAt gives a logged hit
   * its element's (a window of that factor); a replay moment, `factor`.
   */
  readonly byElement?: Readonly<Record<string, number>>;
  /** Set on a window expanded from a StageSkillEntry (stage.ts stageFactorsOf): the enrage skill and which shield. */
  readonly skill?: string;
  readonly part?: "calm" | "absorb" | "enraged";
}

/**
 * A boss's enrage skill cast in a fixture's stageFactors (round 39, Hard 18: EnemyData.enrage, packages/data
 * stageRules.ts loadEnrageShields): `from` is the cast's start (ms; the boss's AI casts it, which no file the project
 * has says when: the log's hits bound it), `to` the enraged shield's end (ms; the log's first hit at ×1, where the data's
 * count, 5 + phase + Vortices Arts Reactions or Physical Statuses, ends it: tests/stage-factors.test.ts checks the
 * replay's). stage.ts stageFactorsOf expands it into the data's windows (engine stage.ts enrageWindows): the calm shield
 * from the fight's start, the skill's absorb factor over its frames, the enraged shield to `to`.
 */
export interface StageSkillEntry {
  readonly from: number;
  readonly to: number;
  readonly skill: string;
  readonly why: string;
}

/**
 * A boss's break phase's start in a fixture's stageFactors (round 53, Hard 11: EnemyData.breakPhases, packages/data
 * stageRules.ts loadBreakPhases): `from` is the phase's start (ms; the boss's skill that begins it is its AI's, which
 * no file the project has says when: the log's hits bound it), `phase` the phase's buff. stage.ts stageFactorsOf
 * expands it into one window: its damage taken per element from the data, ended at the log's Stagger break (the first
 * hit at or after `from` whose bar reaches 0, its breaking hit inside: StageFactor.endsAtBreak), or at the log's last
 * hit where the fight has none.
 */
export interface StagePhaseEntry {
  readonly from: number;
  readonly phase: string;
  readonly why: string;
}

/** Build fields a fixture sets over an exported build (LogFixture.buildOverrides): `weapon` only the fields it changes. */
export interface BuildOverride {
  readonly operator: string;
  readonly set: Partial<Omit<Build, "operator" | "weapon" | "gear" | "skillLevels">> & {
    readonly weapon?: Partial<Pick<NonNullable<Build["weapon"]>, "level" | "skillLevels">>;
    /** Only the skill groups it changes. */
    readonly skillLevels?: Partial<Build["skillLevels"]>;
  };
  readonly why: string;
}

/** A replay landing a log can't have (LogFixture.absent): the landing of the operator's skill and hit nearest `t` (ms). */
export interface AbsentLanding {
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  readonly t: number;
  readonly why: string;
}

/** A skill event without damage in a ZMDLogs detail: an operator's cast of a skill, at its start (ms). */
export interface LogCast {
  readonly t: number;
  readonly operator: string;
  readonly skill: string;
}

/**
 * The casts a battle detail records as skill events without a damage value (laneType "skill", value null), by the
 * team's operators: e.g. btl_upload_40d9a3c1da37's Laevatain ultimate at 3041 ms, whose damage comes as other keys.
 */
export function zmdlogsCasts(detail: unknown, team: readonly string[]): LogCast[] {
  const events = a(o(detail, "detail")["timelineEvents"], "timelineEvents").map((e) => o(e, "event"));
  return events
    .filter((e) => e["laneType"] === "skill" && e["value"] === null)
    .map((e) => {
      const source = s(e["sourceCharacterKey"], "sourceCharacterKey");
      return { t: n(e["tsMsFromStart"], "tsMsFromStart"), operator: source === ENDMIN_VIRTUAL ? ENDMIN : source, skill: s(e["eventKey"], "eventKey") };
    })
    .filter((c) => team.includes(c.operator))
    .sort((x, y) => x.t - y.t);
}

/** A damage event's logged Stagger (LogHit.poise), if it dealt any. */
function poiseOf(e: Json): LogHit["poise"] {
  const p = e["poiseDamage"];
  if (p === null || p === undefined) return undefined;
  const q = o(p, "poiseDamage");
  const dealt = -n(q["value"], "poiseDamage.value");
  const origin = q["orig_source"];
  return dealt > 0 ? { dealt, bar: n(q["current_value"], "poiseDamage.current_value"), ...(typeof origin === "string" && origin ? { origin } : {}) } : undefined;
}

/** A detail's damage events (positive value), in its order: one fixture hit each (zmdlogsToFixture). */
function damageEvents(detail: unknown): Json[] {
  return a(o(detail, "detail")["timelineEvents"], "timelineEvents").map((e) => o(e, "event")).filter((e) => typeof e["value"] === "number" && e["value"] > 0);
}

/**
 * The logged Stagger of each of a fixture's hits (LogHit.poise), from the battle detail it was imported from: the
 * hits are the detail's damage events in order, which this checks (time, event and damage).
 */
export function zmdlogsPoise(detail: unknown, hits: readonly Pick<LogHit, "t" | "event" | "value">[]): LogHit["poise"][] {
  const events = damageEvents(detail);
  if (events.length !== hits.length) throw new Error(`ZMDLogs: the detail has ${events.length} damage events, the fixture ${hits.length} hits`);
  return events.map((e, i) => {
    const h = hits[i] as Pick<LogHit, "t" | "event" | "value">;
    if (e["tsMsFromStart"] !== h.t || e["eventKey"] !== h.event || e["value"] !== h.value) throw new Error(`ZMDLogs: hit ${i} (${h.t} ms ${h.event} ${h.value}) isn't the detail's damage event ${String(e["tsMsFromStart"])} ms ${String(e["eventKey"])} ${String(e["value"])}`);
    return poiseOf(e);
  });
}

/**
 * The one user agent every request to zmdlogs.com sends (round 27, the 1.7 log refresh report point 5: the brief's
 * research agent and the importer's differed): descriptive, as docs/network-allowlist.md asks. Node's fetch reaches the
 * proxy of a cloud session only with NODE_USE_ENV_PROXY=1 in the environment (docs/data-sources.md "ZMDLogs").
 */
export const ZMDLOGS_USER_AGENT = "EndfieldBattleSimulator-research/0.1 (+https://github.com/jojkaart/Endfield-battle-simulator)";

/** The gap between two requests to zmdlogs.com (ms): docs/accuracy-plan.md "Choosing logs" asks for 3 s or more. */
export const ZMDLOGS_GAP_MS = 3500;

/** A GET of one zmdlogs.com API path as JSON, with ZMDLOGS_USER_AGENT; `fetcher` for tests (a mocked fetch). */
export async function zmdlogsGet(path: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  const url = `https://zmdlogs.com${path}`;
  const res = await fetcher(url, { headers: { "user-agent": ZMDLOGS_USER_AGENT, accept: "application/json" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as unknown;
}

const checkBattleId = (battleId: string) => {
  if (!/^btl_[a-z0-9_]+$/.test(battleId)) throw new Error(`not a battle ID: ${battleId}`);
};

/**
 * A battle's detail and export: each given one is used as is, the others fetched, a gap between two requests (the
 * API allows 60 per minute). Round 27 (the 1.7 log refresh report point 5): `zmdlogs import --export <file>` (or the
 * cached export a `screen --export` left) no longer fetches the export a second time.
 */
export async function fetchBattle(battleId: string, detail?: unknown, exported?: unknown, fetcher: typeof fetch = fetch): Promise<{ detail: unknown; exported: unknown }> {
  checkBattleId(battleId);
  if (detail === undefined) {
    detail = await zmdlogsGet(`/api/battles/${battleId}`, fetcher);
    if (exported === undefined) await new Promise((r) => setTimeout(r, fetcher === fetch ? 2000 : 0));
  }
  if (exported === undefined) exported = await zmdlogsGet(`/api/v1/battles/${battleId}/export`, fetcher);
  return { detail, exported };
}

/** Fetches a battle's detail only (/api/battles/<id>): one request (efsim zmdlogs raw, when it isn't cached). */
export async function fetchDetail(battleId: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  checkBattleId(battleId);
  return zmdlogsGet(`/api/battles/${battleId}`, fetcher);
}

/** Fetches a battle's export only (/api/v1/battles/<id>/export, the 64 KB loadout): `zmdlogs screen --export`. */
export async function fetchExport(battleId: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  checkBattleId(battleId);
  return zmdlogsGet(`/api/v1/battles/${battleId}/export`, fetcher);
}

/** Fetches an operator's profile list (/api/characters/<id>/profile?range=all: per boss, its battles): `zmdlogs candidates --fetch`. */
export async function fetchProfile(operator: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  if (!/^chr_[a-z0-9_]+$/.test(operator)) throw new Error(`not an operator ID: ${operator}`);
  return zmdlogsGet(`/api/characters/${operator}/profile?range=all`, fetcher);
}

type Json = Record<string, unknown>;
const o = (v: unknown, what: string): Json => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error(`ZMDLogs: ${what} isn't an object`);
  return v as Json;
};
const a = (v: unknown, what: string): unknown[] => {
  if (!Array.isArray(v)) throw new Error(`ZMDLogs: ${what} isn't an array`);
  return v;
};
const n = (v: unknown, what: string): number => {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`ZMDLogs: ${what} isn't a number`);
  return v;
};
const s = (v: unknown, what: string): string => {
  if (typeof v !== "string") throw new Error(`ZMDLogs: ${what} isn't a string`);
  return v;
};

function element(v: unknown): Element | null {
  if (v === null || v === undefined || v === "all") return null;
  const e = s(v, "element");
  if (!(ELEMENTS as readonly string[]).includes(e)) throw new Error(`ZMDLogs: unknown element ${e}`);
  return e as Element;
}

/**
 * Promotion stage implied by a level: the log doesn't record it, so the lowest one the level allows is assumed (3 at
 * level 80: a promotion's cap level is also the next promotion's first). At a cap level (promotionAmbiguous) the next
 * one is as possible: round 45 found 04d4's three level-80 operators at promotion 4 (the fixture's buildOverrides), so
 * `zmdlogs fit-build` tries both there and `zmdlogs screen` flags such an entry (round 46, the round-45-bias report
 * point 2: this said "the highest one possible" while it returned the lowest; the existing fixtures keep it).
 */
function promotionFor(level: number): number {
  return level > 80 ? 4 : level > 60 ? 3 : level > 40 ? 2 : level > 20 ? 1 : 0;
}

/** The levels at which a promotion ends and the next begins (20, 40, 60, 80): the export's level leaves the promotion open. */
export const PROMOTION_CAP_LEVELS: readonly number[] = [20, 40, 60, 80];

/** Whether an exported level leaves the promotion open (a cap level: promotionFor's assumed one, or the next). */
export function promotionAmbiguous(level: number): boolean {
  return PROMOTION_CAP_LEVELS.includes(level);
}

export interface BuildLookups {
  /** Skill group (basic/battle/combo/ultimate) of an operator's skill. */
  skillGroup(operator: string, skillId: string): string | undefined;
  /** The weapon's three skill IDs in table order. */
  weaponSkills(weapon: string): readonly string[] | undefined;
}

/** The game's virtual Endministrator (GlobalConst endminVirtualCharId): both genders share stats and the kit's ID. */
export const ENDMIN_VIRTUAL = "chr_9000_endmin";
export const ENDMIN = "chr_0003_endminf";

/**
 * The operator a roster or event key names, as the importer reads it: the virtual Endministrator as the
 * Endministrator's kit (round 27, the 1.7 log refresh report point 4: the screen refused two logs the importer took).
 */
export const rosterOperator = (key: string): string => (key === ENDMIN_VIRTUAL ? ENDMIN : key);

/** The weapon fields whose presence rosterOddities compares across a roster's entries (weaponRefine is null in two sound entries of the 41 cached rosters: left out). */
const ROSTER_WEAPON_FIELDS = ["weaponLevel", "iconUrl"] as const;

/**
 * A roster's entries shaped unlike the rest (round 26, the Purrchena report point 2: 99fb's Purrchena exported at level
 * 1, promotion 0, the only weaponLevel set and the only null weapon icon among the cached rosters, carried as "a build
 * input" for two months; her hits put her at level 90 and P5): a level under 20 beside skill levels of 5 or more, and a
 * weapon field set (or null) where every other entry's (two or more) is null (or set). Per such operator, why; the
 * export's own fields, nothing inferred.
 */
export function rosterOddities(roster: readonly unknown[]): { readonly operator: string; readonly why: readonly string[] }[] {
  const entries = roster.map((x) => (typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {}));
  const weapon = (r: Record<string, unknown>) => (typeof r["weapon"] === "object" && r["weapon"] !== null ? (r["weapon"] as Record<string, unknown>) : {});
  const set = (v: unknown) => v !== null && v !== undefined;
  return entries.flatMap((r, i) => {
    const why: string[] = [];
    const level = typeof r["characterLevel"] === "number" ? r["characterLevel"] : null;
    const skills = Array.isArray(r["skills"]) ? (r["skills"] as unknown[]).map((x) => (typeof x === "object" && x !== null ? (x as Record<string, unknown>)["level"] : null)).filter((x): x is number => typeof x === "number") : [];
    const top = skills.length ? Math.max(...skills) : 0;
    if (level !== null && level < 20 && top >= 5) why.push(`level ${level} beside skill levels up to ${top}`);
    const others = entries.filter((_, j) => j !== i);
    if (others.length >= 2)
      for (const f of ROSTER_WEAPON_FIELDS) {
        const mine = set(weapon(r)[f]);
        if (others.every((o) => set(weapon(o)[f]) !== mine)) why.push(`its weapon's ${f} ${mine ? "set" : "null"} where every other entry's is ${mine ? "null" : "set"}`);
      }
    return why.length ? [{ operator: typeof r["characterKey"] === "string" ? r["characterKey"] : "?", why }] : [];
  });
}

/** rosterOddities as fixture notes: what the export's entry looks like, and the fit to run. */
export function rosterOddityNotes(roster: readonly unknown[]): string[] {
  return rosterOddities(roster).map((x) => `The roster entry of ${x.operator} is shaped unlike the others (${x.why.join("; ")}): its exported build may be wrong; fit it from the hits (zmdlogs fit-build <fixture> --operator ${x.operator} --levels) before reading its offsets.`);
}

function rosterBuild(entry: unknown, lookups: BuildLookups, notes: string[]): Build {
  const r = o(entry, "roster entry");
  const key = s(r["characterKey"], "characterKey");
  const operator = key === ENDMIN_VIRTUAL ? ENDMIN : key;
  if (operator !== key) notes.push(`The roster names the Endministrator ${ENDMIN_VIRTUAL} (the game's virtual ID); read as ${ENDMIN}.`);
  const level = n(r["characterLevel"], "characterLevel");
  const skills = a(r["skills"], "skills").map((x) => o(x, "skill"));
  // 12 holds for c703 in every group and for 1b17 in three of four (its basic attack is 9: a buildOverrides entry), so
  // the assumption stays and the note names the fit (round 28, the 1.7 builds branch).
  if (skills.length === 0 && operator === ENDMIN)
    notes.push(`The roster lists no skill levels for ${operator}; 12 assumed for each: fit them per group from the hits (node scripts/probes/builds/skill-levels.ts <fixture> endmin), a group off is a buildOverrides entry.`);
  const groupLevel = (g: string) => {
    if (skills.length === 0 && operator === ENDMIN) return 12;
    const levels = skills.filter((x) => lookups.skillGroup(operator, s(x["skillKey"], "skillKey")) === g).map((x) => n(x["level"], "skill level"));
    if (levels.length === 0) throw new Error(`ZMDLogs: ${operator} has no ${g} skill level`);
    return Math.max(...levels);
  };
  const w = o(r["weapon"], "weapon");
  const weaponId = s(w["weaponTemplate"], "weaponTemplate");
  const order = lookups.weaponSkills(weaponId);
  if (!order) throw new Error(`ZMDLogs: unknown weapon ${weaponId}`);
  const wSkills = a(w["skills"], "weapon skills").map((x) => o(x, "weapon skill"));
  const skillLevels = order.map((id) => {
    const found = wSkills.find((x) => x["skillKey"] === id);
    if (!found) throw new Error(`ZMDLogs: ${weaponId} skill ${id} missing`);
    return n(found["level"], "weapon skill level");
  });
  return {
    operator,
    level,
    promotion: promotionFor(level),
    potential: n(r["characterPotential"], "characterPotential"),
    skillLevels: { basic: groupLevel("basic"), battle: groupLevel("battle"), combo: groupLevel("combo"), ultimate: groupLevel("ultimate") },
    // Weapon level isn't in the export; skill levels at 9 need a fully broken-through weapon.
    weapon: { id: weaponId, level: 90, skillLevels: skillLevels as [number, number, number] },
    gear: a(r["equips"], "equips").map((x) => {
      const e = o(x, "equip");
      const enhance = a(e["enhanceLevels"], "enhanceLevels").map((y) => o(y, "enhance"));
      const levelOf = (i: number) => {
        const found = enhance.find((y) => y["index"] === i);
        return found ? n(found["level"], "enhance level") : 0;
      };
      return { id: s(e["itemId"], "itemId"), artifice: [levelOf(1), levelOf(2), levelOf(3)] as [number, number, number] };
    }),
  };
}

/** The enemy IDs a battle's damage hits landed on (one in a single-target fight). */
export function enemiesHit(detail: unknown): string[] {
  const events = a(o(detail, "detail")["timelineEvents"], "timelineEvents").map((e) => o(e, "event"));
  const ids = events
    .filter((e) => typeof e["value"] === "number" && e["value"] > 0 && typeof e["targetCharacterKey"] === "string" && e["targetCharacterKey"].startsWith("eny_"))
    .map((e) => e["targetCharacterKey"] as string);
  return [...new Set(ids)].sort();
}

/**
 * A detail's damage events as fixture hits (LogFixture.hits), each with the buff effects active at it, as an import
 * writes them (zmdlogsToFixture) and a refresh compares and fills them (refreshFixture).
 */
export function zmdlogsHits(detail: unknown): LogHit[] {
  const d = o(detail, "detail");
  const boss = s(o(d["battle"], "battle")["bossKey"], "bossKey");
  const enemies = enemiesHit(detail);
  const events = a(d["timelineEvents"], "timelineEvents").map((e) => o(e, "event"));
  const buffs = events.filter((e) => e["laneType"] === "buff");
  const effectsOf = (b: Json): LogEffect[] =>
    a(b["effects"], "effects").flatMap((x) => {
      const f = o(x, "effect");
      const zone = ZMDLOGS_ZONES[s(f["zone"], "zone")];
      if (!zone) throw new Error(`ZMDLogs: unknown zone ${String(f["zone"])} on ${String(b["eventKey"])}`);
      if (b["targetEnemyKey"] == null && TARGET_SIDE_ZONES.has(zone)) return [];
      const source = b["sourceCharacterKey"];
      const since = b["actualStartMsFromStart"];
      return [{
        buff: s(b["eventKey"], "eventKey").replace(/::.*$/, ""),
        zone,
        element: element(f["element"]),
        value: n(f["rate"], "rate"),
        ...(typeof source === "string" ? { source: source === ENDMIN_VIRTUAL ? ENDMIN : source } : {}),
        ...(typeof since === "number" ? { since } : {}),
      }];
    });

  const hits: LogHit[] = [];
  for (const e of damageEvents(detail)) {
    if (typeof e["value"] !== "number") continue;
    const poise = poiseOf(e);
    const t = n(e["tsMsFromStart"], "tsMsFromStart");
    const source = s(e["sourceCharacterKey"], "sourceCharacterKey");
    const operator = source === ENDMIN_VIRTUAL ? ENDMIN : source;
    // Hits name their target in targetCharacterKey (targetEnemyKey is often empty); in a single-target fight it's the boss.
    const target = enemies.length > 1 ? s(e["targetCharacterKey"], "targetCharacterKey") : typeof e["targetEnemyKey"] === "string" ? e["targetEnemyKey"] : boss;
    const relevant = buffs.filter((b) => b["targetCharacterKey"] === source || (b["targetEnemyKey"] !== null && b["targetEnemyKey"] === target));
    const start = (b: Json) => n(b["actualStartMsFromStart"], "actualStartMsFromStart");
    const end = (b: Json) => n(b["actualEndMsFromStart"], "actualEndMsFromStart");
    const inside = relevant.filter((b) => start(b) < t && t < end(b));
    const boundary = relevant.filter((b) => (start(b) === t || end(b) === t) && start(b) <= t && t <= end(b));
    const crit = o(o(e["hitContext"] ?? {}, "hitContext")["critical"] ?? {}, "critical");
    const verified = crit["status"] === "verified";
    const uncapped = verified && typeof crit["uncappedDamage"] === "number" && crit["uncappedDamage"] !== e["value"] ? crit["uncappedDamage"] : undefined;
    hits.push({
      t,
      operator,
      ...(enemies.length > 1 ? { target } : {}),
      event: s(e["eventKey"], "eventKey"),
      value: e["value"],
      ...(uncapped !== undefined ? { uncapped } : {}),
      crit: verified ? crit["isCritical"] === true : null,
      element: element(e["damageElement"]),
      effects: inside.flatMap(effectsOf),
      boundaryEffects: boundary.flatMap(effectsOf),
      unquantified: [...inside, ...boundary]
        .filter((b) => Array.isArray(b["dynamicEffects"]) && (b["dynamicEffects"] as unknown[]).length > 0)
        .map((b) => ({ buff: s(b["eventKey"], "eventKey").replace(/::.*$/, ""), since: start(b), source: ((k) => (k === ENDMIN_VIRTUAL ? ENDMIN : k))(s(b["sourceCharacterKey"], "sourceCharacterKey")) })),
      ...(poise ? { poise } : {}),
    });
  }
  return hits;
}

export function zmdlogsToFixture(battleId: string, detail: unknown, exported: unknown, lookups: BuildLookups, enemyLevel: number): LogFixture {
  const d = o(detail, "detail");
  const battle = o(d["battle"], "battle");
  if (battle["id"] !== battleId) throw new Error(`ZMDLogs: detail is for ${String(battle["id"])}, not ${battleId}`);
  const ex = o(exported, "export");
  const rosterNotes: string[] = [];
  const team = a(ex["roster"], "roster").map((r) => rosterBuild(r, lookups, rosterNotes));
  rosterNotes.push(...rosterOddityNotes(a(ex["roster"], "roster")));
  const boss = s(battle["bossKey"], "bossKey");
  const hits = zmdlogsHits(detail);

  return {
    $schema: "../schemas/log-fixture.schema.json",
    id: `zmdlogs-${battleId.replace(/^btl_upload_/, "")}`,
    description: `ZMDLogs battle ${battleId} vs ${boss}: ${team.map((b) => b.operator).join(", ")}; per-hit damage with the logged buff effects.`,
    provenance: {
      source: "ZMDLogs (zmdlogs.com) battle log, captured in game by its client",
      url: `https://zmdlogs.com/battles/${battleId}`,
      battleId,
      parserVersion: s(battle["parserVersion"], "parserVersion"),
      inGame: true,
      measured: s(battle["battleStartAt"], "battleStartAt"),
      verifiedAgainst: {},
      notes: [
        "Promotion, weapon level and talent levels aren't in the log; the highest possible for the logged levels is assumed.",
        `Enemy level ${enemyLevel} is assumed, not logged.`,
        ...rosterNotes,
      ],
    },
    enemy: { id: boss, level: enemyLevel },
    team,
    hits,
    casts: zmdlogsCasts(detail, team.map((b) => b.operator)),
  };
}
