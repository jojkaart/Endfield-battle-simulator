// `efsim zmdlogs screen` (round 22, the Estella-Akekuri report point 1): docs/accuracy-plan.md "Choosing logs" as checks
// on a candidate battle's detail, before `zmdlogs import`: parser v59 or later, every operator level 90 with a kit, one
// main target, the stage in DungeonTable and the enemy in the data with the facts kits read (rank, Stagger nodes, super
// armor), the fight's length and clear; a hold-out or an existing development fixture is said as yes / no only, and
// the uploader's account only as a count of the cached development details it uploaded (never its id or name). Every
// import round wrote these as scratch scripts (2026-11-08, 11-13, 11-28: five of them for 14 candidates).
//
// The output stays on the terminal: a candidate's battle id is the caller's own input, no account name or id is ever
// printed, and nothing is written but the raw cache (zmdraw.ts) a fetch fills. A hold-out is refused before its detail
// is read or fetched.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { GameData } from "@efsim/engine";
import { versionOfTime } from "@efsim/data";
import { ENDMIN_VIRTUAL, enemiesHit, promotionAmbiguous, rosterOddities, rosterOperator, zmdlogsCasts, zmdlogsHits } from "./zmdlogs.ts";
import { kitSkillOfEvent } from "./logcasts.ts";
import { missingEnemyFacts } from "./enemyfacts.ts";
import { logFixtureFiles, refuseHoldout } from "./logs.ts";
import { stageParamReads, unreadStageParams } from "./stagereads.ts";

/** One rule's verdict on a candidate (ok null: can't say from what was read). */
export interface ScreenCheck {
  readonly rule: string;
  readonly ok: boolean | null;
  readonly text: string;
  /** Required by "Choosing logs" (else preferred). */
  readonly required: boolean;
  /** Information only (the builds): no verdict. */
  readonly info?: true;
}

/** A candidate's screen: usable (every required rule passes), not usable (which), or not read (a hold-out, no detail). */
export interface ScreenRow {
  readonly battleId: string;
  readonly verdict: "usable" | "not usable" | "hold-out (refused, not read)" | "no detail";
  readonly checks: readonly ScreenCheck[];
  /** Screened from the export alone (screenExport): the detail's checks (targets, enemy facts, clear) are still to come. */
  readonly stage?: "export";
}

/** The parser version "Choosing logs" requires (the 1.6 tables). */
export const SCREEN_MIN_PARSER = 59;
/** The fight lengths "Choosing logs" prefers (s). */
export const SCREEN_LENGTH_S = [30, 150] as const;
/** At most this many development logs per account (preferred). */
export const SCREEN_PER_ACCOUNT = 2;

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});

/** The uploader (battle.uploaderUserId) of a detail, for counting only. */
const uploaderOf = (detail: unknown): string | null => {
  const u = obj(obj(detail)["battle"])["uploaderUserId"];
  return typeof u === "string" || typeof u === "number" ? String(u) : null;
};

/**
 * The cached details of development fixtures per uploader (opaque keys and battle ids, for counting only; zmdraw.ts's
 * cache: import and refresh fill it, so a development log never imported here isn't counted). `dir`: the raw cache.
 */
export function developmentUploads(dir: string, root?: string): Map<string, ReadonlySet<string>> {
  const dev = new Set(logFixtureFiles(root).map((f) => basename(f).replace(/\.json$/, "")));
  const out = new Map<string, Set<string>>();
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const m = /^btl_upload_([a-z0-9]+)\.json$/.exec(name);
    if (!m || !dev.has(`zmdlogs-${m[1]}`)) continue;
    const u = readUploader(join(dir, name));
    if (u !== null) out.set(u, new Set([...(out.get(u) ?? []), `btl_upload_${m[1]}`]));
  }
  return out;
}

/** A cached detail's uploader, or null (unreadable, or none). */
function readUploader(file: string): string | null {
  try {
    return uploaderOf(JSON.parse(readFileSync(file, "utf8")) as unknown);
  } catch {
    return null;
  }
}

/** The enemy ids a detail's damage hits landed on (zmdlogs.ts enemiesHit), none where it can't read them. */
function enemiesOf(detail: unknown): string[] {
  try {
    return enemiesHit(detail);
  } catch {
    return [];
  }
}

/** How many of a detail's damage events dealt Stagger (LogHit.poise), or null where its hits can't be read. */
function staggerHitCount(detail: unknown): number | null {
  try {
    return zmdlogsHits(detail).filter((h) => h.poise !== undefined).length;
  } catch {
    return null;
  }
}

/**
 * A battle id as the screens, candidates and fetch lines print it: the bare hex id, which screen, import and raw take
 * as they take the full one (round 34, the lead's note: scripts/bash-guard.ts refuses any command naming the full
 * prefix, the raw cache's file names, so a printed id pasted into the next step's command was refused).
 */
export function shownBattleId(battleId: string): string {
  return battleId.replace(/^btl_upload_/, "");
}

/** The development fixture a battle already is (its dir and file name), or null. */
export function existingFixture(battleId: string, root?: string): string | null {
  const id = `zmdlogs-${battleId.replace(/^btl_upload_/, "")}`;
  return logFixtureFiles(root).find((f) => basename(f) === `${id}.json`) ?? null;
}

/** Whether a battle is a hold-out's (refuseHoldout), without saying more. */
export function isHoldout(battleId: string, root?: string): boolean {
  try {
    refuseHoldout(battleId.replace(/^btl_upload_/, ""), root);
    return false;
  } catch {
    return true;
  }
}

/** The rules' checks on one candidate's detail. `uploads`: developmentUploads; `fixture`: existingFixture. */
export function screenDetail(data: GameData, battleId: string, detail: unknown, ctx: { readonly uploads?: ReadonlyMap<string, ReadonlySet<string>>; readonly fixture?: string | null } = {}): ScreenRow {
  const battle = obj(obj(detail)["battle"]);
  const checks: ScreenCheck[] = [];
  const add = (rule: string, ok: boolean | null, text: string, required = true, info = false) => checks.push({ rule, ok, text, required, ...(info ? { info: true as const } : {}) });
  if (battle["id"] !== undefined && battle["id"] !== battleId) add("detail", false, `the detail is another battle's (${String(battle["id"])})`);
  const parser = typeof battle["parserVersion"] === "string" ? battle["parserVersion"] : null;
  const pv = parser ? Number(/v(\d+)/.exec(parser)?.[1]) : NaN;
  add("parser", Number.isFinite(pv) ? pv >= SCREEN_MIN_PARSER : null, parser ? `${parser} (v${SCREEN_MIN_PARSER} or later: the 1.6 tables)` : "no parser version");
  const roster = Array.isArray(battle["roster"]) ? (battle["roster"] as unknown[]).map(obj) : [];
  if (!roster.length) add("team", null, "no roster in the detail (the export has it: zmdlogs import reads both)");
  rosterChecks(data, roster, add);
  castEventCheck(data, detail, roster, add);
  const targets = enemiesOf(detail);
  add("targets", targets.length ? targets.length === 1 : null, targets.length === 1 ? "one enemy id (several enemies under one id, as Hard 33's slugs, show only in the hits: severalTargets)" : targets.length ? `${targets.length} enemy ids hit (a multi-target fight: fixtures/multi-target/)` : "no damage event names a target");
  const stage = typeof battle["dungeonContextId"] === "string" ? battle["dungeonContextId"] : null;
  const stageKnown = stage !== null && (data.stages?.[stage]?.length ?? 0) > 0;
  add("stage", stage === null ? null : stageKnown, stage === null ? "no stage in the detail (the level from the total damage on a clear)" : stageKnown ? `${stage} in DungeonTable` : `${stage} isn't in the pinned DungeonTable (its enemies' levels and variants aren't known)`);
  const boss = typeof battle["bossKey"] === "string" ? battle["bossKey"] : null;
  const missing = boss ? missingEnemyFacts(data, boss) : ["no boss in the detail"];
  add("enemy", boss !== null && data.enemies[boss] !== undefined, boss === null ? "no boss in the detail" : missing.length ? `${boss}: ${missing.join("; ")}` : `${boss}: in the data, with rank, Stagger nodes and super armor`);
  // Round 34 (the round-36-refresh report point 1): a stage param no reader takes (stagereads.ts) is a stage round's
  // work before any hit is read (Tower 25's combo +50% surfaced as a ×1.500 mismatch).
  if (stageKnown && stage !== null && boss !== null) {
    const unread = unreadStageParams(stageParamReads(data, stage, boss));
    add("stage rules", !unread, unread ? `the stage has params no reader takes (${unread}): a stage round first (efsim gamedata enemy <fixture>, gamedata stages --census)` : "every stage param is read (or the stage has none)", false);
  }
  // Round 30 (the round-31 Tangtang report point 4): a log without a hit with Stagger (94e2: Ruan Yi's guard) names
  // the controlled operator only by a controlled-only trigger's landing, else the replay falls back to every basic
  // cast's operator controlled.
  const staggered = staggerHitCount(detail);
  add("control", staggered === null ? null : staggered > 0, staggered === null ? "the hits couldn't be read" : staggered > 0 ? `${staggered} hit(s) with Stagger (a basic one names the controlled operator)` : "no hit with Stagger (a guard?): the controlled operator only from a controlled-only trigger's landing, else every basic cast's operator taken as controlled (Final Strike triggers, SP, poise)", false);
  const ms = typeof battle["durationMs"] === "number" ? battle["durationMs"] : null;
  add("length", ms === null ? null : ms >= SCREEN_LENGTH_S[0] * 1000 && ms <= SCREEN_LENGTH_S[1] * 1000, ms === null ? "no length" : `${(ms / 1000).toFixed(1)} s (${SCREEN_LENGTH_S[0]}–${SCREEN_LENGTH_S[1]} s)`, false);
  add("clear", battle["clearFlag"] === true, battle["clearFlag"] === true ? "a clear" : "not a clear (the enemy's level from the stage only)", false);
  const u = uploaderOf(detail);
  if (ctx.uploads) {
    // Its other development logs: itself left out where it is one.
    const n = u !== null ? [...(ctx.uploads.get(u) ?? [])].filter((b) => b !== battleId).length : null;
    add("account", n === null ? null : n < SCREEN_PER_ACCOUNT, n === null ? "no uploader in the detail" : `its account has ${n} other cached development log(s) (at most ${SCREEN_PER_ACCOUNT} per account)`, false);
  }
  if (ctx.fixture !== undefined) add("fixture", ctx.fixture === null, ctx.fixture === null ? "not a fixture yet" : `already a development fixture (${basename(ctx.fixture)})`);
  const failed = checks.filter((c) => c.required && c.ok === false);
  return { battleId, verdict: failed.length ? "not usable" : "usable", checks };
}

type Add = (rule: string, ok: boolean | null, text: string, required?: boolean, info?: boolean) => void;

/**
 * The detail's cast events (zmdlogsCasts) against the team's kits, as the replay reads them (logcasts.ts
 * kitSkillOfEvent): those that name a slot rather than a kit skill's id, and those no kit skill matches either way
 * (round 48, the round-47-statuses-and-bias report point 1: Typhoeus's battle skill logged as normal_skill was read
 * by id in one reader and by slot in another, found after an hour on her bias). Not required: a slot is read, an
 * unmatched event is skipped by the replay.
 */
function castEventCheck(data: GameData, detail: unknown, roster: readonly Json[], add: Add): void {
  const team = roster.map((r) => rosterOperator(String(r["characterKey"] ?? "?"))).filter((op) => data.kits.operators[op]);
  if (!team.length) return;
  const name = (op: string) => data.operators[op]?.name ?? op;
  const slot = new Map<string, string>();
  const none = new Map<string, number>();
  for (const e of zmdlogsCasts(detail, team)) {
    const of = kitSkillOfEvent(data.kits.operators[e.operator]?.skills ?? [], e.skill);
    const k = `${name(e.operator)} ${e.skill}`;
    if (of === null) none.set(k, (none.get(k) ?? 0) + 1);
    else if (of.by === "slot") slot.set(k, of.skillId);
  }
  const slots = [...slot].map(([k, id]) => `${k} → ${id}`).join(", ");
  const nones = [...none].map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ""}`).join(", ");
  add("cast events", none.size === 0, none.size ? `no kit skill by id or slot for: ${nones} (the replay skips them)${slots ? `; read by slot: ${slots}` : ""}` : slots ? `every cast event names a kit skill; read by slot: ${slots}` : "every cast event names a kit skill by its id", false);
}

/**
 * The roster's checks (the detail's `battle.roster` or the export's `roster`: the same entries): levels, kits, the
 * builds, an entry shaped unlike the others, weapons without a kit. The virtual Endministrator id reads as the
 * importer reads it (zmdlogs.ts rosterOperator; round 27, the 1.7 log refresh report point 4: "no kit:
 * chr_9000_endmin" refused two logs the importer took), with a note that its skill levels are assumed.
 */
function rosterChecks(data: GameData, roster: readonly Json[], add: Add): void {
  const ops = roster.map((r) => {
    const key = String(r["characterKey"] ?? "?");
    return { key, op: rosterOperator(key), level: typeof r["characterLevel"] === "number" ? r["characterLevel"] : null, potential: r["characterPotential"], weapon: obj(r["weapon"]) };
  });
  const name = (op: string) => data.operators[op]?.name ?? op;
  if (!ops.length) return;
  const low = ops.filter((o) => o.level !== 90);
  add("levels", low.some((o) => o.level === null) ? null : low.length === 0, low.length ? `not level 90: ${low.map((o) => `${name(o.op)} ${o.level ?? "?"}`).join(", ")}` : "every operator level 90");
  const noKit = ops.filter((o) => !data.kits.operators[o.op]);
  add("kits", noKit.length === 0, noKit.length ? `no kit: ${noKit.map((o) => name(o.op)).join(", ")}` : "a kit for every operator");
  if (ops.some((o) => o.key === ENDMIN_VIRTUAL)) add("endmin", null, `the Endministrator under the game's virtual id ${ENDMIN_VIRTUAL}: read as ${name(rosterOperator(ENDMIN_VIRTUAL))}'s kit, as zmdlogs import reads it (skill levels assumed 12 where the roster lists none)`, false, true);
  const weaponText = ops.map((o) => {
    const skills = Array.isArray(o.weapon["skills"]) ? (o.weapon["skills"] as unknown[]).map((x) => obj(x)["level"]) : [];
    const w = typeof o.weapon["weaponTemplate"] === "string" ? o.weapon["weaponTemplate"] : "?";
    const kit = data.kits.equipment[w] ? "" : " (no kit)";
    return `${name(o.op)} P${String(o.potential ?? "?")} ${w}${kit} [${skills.join(", ")}]`;
  });
  add("builds", null, weaponText.join("; "), false, true);
  // An entry shaped unlike the others (round 26, the Purrchena report point 2): its exported build may be wrong.
  // A level at a promotion's cap leaves the promotion open (round 46, the round-45-bias report point 2: the import
  // assumes the lower; 04d4's three level-80 operators were at the higher).
  const capped = ops.filter((o) => o.level !== null && promotionAmbiguous(o.level));
  if (capped.length) add("promotion", false, `promotion open at a cap level: ${capped.map((o) => `${name(o.op)} ${o.level}`).join(", ")} (the import assumes the lower promotion; zmdlogs fit-build tries both there): fit before reading their offsets`, false);
  const odd = rosterOddities(roster);
  if (odd.length) add("roster", false, `shaped unlike the other entries: ${odd.map((x) => `${name(rosterOperator(x.operator))} (${x.why.join("; ")})`).join(", ")}: fit its build from the hits (zmdlogs fit-build --levels)`, false);
  const weaponNoKit = ops.filter((o) => typeof o.weapon["weaponTemplate"] === "string" && !data.kits.equipment[o.weapon["weaponTemplate"]]);
  if (weaponNoKit.length) add("weapons", false, `a weapon without a kit: ${weaponNoKit.map((o) => `${name(o.op)}'s ${String(o.weapon["weaponTemplate"])}`).join(", ")}`, false);
}

/** A string field of the export, at its top level or under `battle` (the export's metadata, where it has it). */
const exportField = (ex: Json, key: string): unknown => ex[key] ?? obj(ex["battle"])[key];

/**
 * The rules' checks a battle's export (/api/v1/battles/<id>/export, 64 KB) can decide, before its detail (1 MB) is
 * fetched (round 27, the 1.7 log refresh report point 3: 16 of 46 exports were refused by hand at this stage): the
 * roster's (levels, kits, builds, weapons), and the parser, stage, enemy, length and game version where the export
 * carries them ("?" where it doesn't). A usable row still needs `zmdlogs screen <id>` on the detail: one enemy id, the
 * enemy's facts, a clear. `version`: the game version the round wants (the export's battle start, when it has one).
 */
export function screenExport(data: GameData, battleId: string, exported: unknown, ctx: { readonly fixture?: string | null; readonly version?: string } = {}): ScreenRow {
  const ex = obj(exported);
  const checks: ScreenCheck[] = [];
  const add: Add = (rule, ok, text, required = true, info = false) => checks.push({ rule, ok, text, required, ...(info ? { info: true as const } : {}) });
  const roster = Array.isArray(ex["roster"]) ? (ex["roster"] as unknown[]).map(obj) : [];
  if (!roster.length) add("team", false, "no roster in the export");
  rosterChecks(data, roster, add);
  const parser = exportField(ex, "parserVersion");
  if (typeof parser === "string") {
    const pv = Number(/v(\d+)/.exec(parser)?.[1]);
    add("parser", Number.isFinite(pv) ? pv >= SCREEN_MIN_PARSER : null, `${parser} (v${SCREEN_MIN_PARSER} or later: the 1.6 tables)`);
  }
  const stage = exportField(ex, "dungeonContextId");
  if (typeof stage === "string") add("stage", (data.stages?.[stage]?.length ?? 0) > 0, (data.stages?.[stage]?.length ?? 0) > 0 ? `${stage} in DungeonTable` : `${stage} isn't in the pinned DungeonTable`);
  const boss = exportField(ex, "bossKey");
  if (typeof boss === "string") add("enemy", data.enemies[boss] !== undefined, data.enemies[boss] !== undefined ? `${boss} in the data` : `${boss} isn't in the data`);
  const ms = exportField(ex, "durationMs");
  if (typeof ms === "number") add("length", ms >= SCREEN_LENGTH_S[0] * 1000 && ms <= SCREEN_LENGTH_S[1] * 1000, `${(ms / 1000).toFixed(1)} s (${SCREEN_LENGTH_S[0]}–${SCREEN_LENGTH_S[1]} s)`, false);
  const start = exportField(ex, "battleStartAt");
  if (ctx.version !== undefined && typeof start === "string") {
    const v = versionOfTime(start);
    add("version", "version" in v ? v.version === ctx.version : null, "version" in v ? `game ${v.version} (wanted ${ctx.version})` : v.unsure);
  }
  if (ctx.fixture !== undefined) add("fixture", ctx.fixture === null, ctx.fixture === null ? "not a fixture yet" : `already a development fixture (${basename(ctx.fixture)})`);
  const failed = checks.filter((c) => c.required && c.ok === false);
  return { battleId, verdict: failed.length ? "not usable" : "usable", checks, stage: "export" };
}

/** A screen row as text lines: the verdict, then each rule (✓ passes, ✗ fails, ? can't say; "preferred" for the soft ones). */
export function screenLines(r: ScreenRow): string[] {
  const mark = (c: ScreenCheck) => (c.info ? " - " : c.ok === true ? "ok " : c.ok === false ? "NO " : " ? ");
  const head = r.stage === "export" ? `${shownBattleId(r.battleId)}: ${r.verdict} at the export${r.verdict === "usable" ? " (the detail's checks next: zmdlogs screen <id> --fetch)" : ""}` : `${shownBattleId(r.battleId)}: ${r.verdict}`;
  return [head, ...r.checks.map((c) => `  ${mark(c)} ${c.rule.padEnd(8)} ${c.text}${c.required || c.info ? "" : " (preferred)"}`)];
}
