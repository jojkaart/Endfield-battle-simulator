// `efsim gamedata enemy <enemy id | fixture>`: an enemy's tables and its stages' text in one view (round 19, the slug
// report point 1: Hard 33's "slug" was read as one enemy with phases for weeks; its stage's description says "They are
// legion", and the logged totals were eight slugs' Max HP, but no command printed a stage's text). The EnemyTable row
// (template, attribute template, AI template, born buffs, modifiers), the compiled enemy at the fight's level (Max HP,
// ATK, DEF, resistances, rank, Stagger nodes), every DungeonTable stage naming it or its template with its English
// name, description and feature text (I18nTextTable_EN), and the BuffData / SkillData files that name either id.
// Given a fixture: its level, and the logged total ÷ Max HP (several targets, lives or a stage's scaling); the
// fight's own stage first, marked with where the fixture says it (round 25, the stage-SP report point 2: the stages
// that list only the enemy's template, at other levels, read as the fight's and sent two agents after a false lead),
// then the other stages naming the id or its template, each saying whether it lists the fight's exact id at its level.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { actionsOfType, fetchGlob, levelScriptSignals, listedFile, listedFiles, loadBornStaggerScales, loadEnemyAliases, loadNumberShieldRules, NUMBER_SHIELD_BUFFS, parseJsonExact, pathMatches, readTable, sourceDir, sourceFilesNamed, STAGE_SP_KEYS, STAGE_STATUS_BUFFS, stageRulesNotRead, treeFiles, type EnemyAlias, type StageNotRead } from "@efsim/data";
import { Attr, attrLabel, type AttrType, type EnemyData, type GameData } from "@efsim/engine";
import { devFixtures, fixtureStageOf, missingEnemyFacts, readDevFixture, stageParamReads, unreadStageParams, type LogFixture } from "@efsim/logs";
import { filesNamed, shortType, whoMentions } from "./gamedata.ts";

/** EnemyTemplateDisplayInfoTable's displayType, as 555me's DisplayEnemyTypeTable names it (EnemyData.rank). */
/** The paramList keys the project reads, and by what: the stage's team SP (loadStageSp), a born buff's status rules (STAGE_STATUS_BUFFS). */
const READ_KEYS = new Map<string, string>([...STAGE_SP_KEYS.map((k) => [k, "stage SP, loadStageSp"] as const), ...Object.entries(STAGE_STATUS_BUFFS).flatMap(([buff, b]) => b.keys.map((k) => [k, `status rules of ${buff}, stageRules.ts`] as const))]);

/** A DungeonTable row's paramList as key → value (Float32 in the table: to six places). */
export function stageParams(row: Record<string, unknown>): Map<string, number> {
  const raw = row["paramList"];
  const out = new Map<string, number>();
  if (!Array.isArray(raw)) return out;
  for (const p of raw) if (isObj(p) && typeof p["key"] === "string" && typeof p["value"] === "number") out.set(p["key"], Math.round(p["value"] * 1e6) / 1e6);
  return out;
}

/**
 * A stage text's placeholders filled from its paramList: `{atb:0%}` → `−30% [atb −0.3]` (the format's decimals; `%`:
 * the value × 100). A key the params lack stays as written.
 */
export function fillParams(text: string, params: ReadonlyMap<string, number>): string {
  return text.replace(/\{([A-Za-z0-9_]+):([^}]*)\}/g, (whole, key: string, fmt: string) => {
    const v = params.get(key);
    if (v === undefined) return whole;
    const pct = fmt.includes("%");
    const decimals = (fmt.replace("%", "").split(".")[1] ?? "").length;
    const shown = (pct ? v * 100 : v).toFixed(decimals).replace(/^-/, "−");
    return `${shown}${pct ? "%" : ""} [${key} ${v}]`;
  });
}

/** A BuffData file's blackboard keys, each with whether it is dynamic (set by whoever creates the buff: a level, a skill). */
export type Blackboard = readonly { readonly key: string; readonly dynamic: boolean }[];

/** BuffData files made for an operator, a weapon, a gear set, an enemy or a common mechanic: never a stage's own buff. */
const NOT_STAGE_BUFF = /^buff_(chr|wpn|equipsuit|common|eny|physical)_/;

/**
 * A stage's candidate buffs by their blackboard keys (round 29, the round-30 stages report point 2: DungeonTable names
 * no team buff, and the stages round matched Tower 21's `atb`, Tower 22's `poise`/`cd` and Tower 25's four keys to
 * buff_tower_* files by hand): the files outside operators', weapons', gear's, enemies' and common ones that share a
 * key with the stage's paramList, those whose every key is one of the stage's first, then by how many of the stage's
 * keys they hold. An inference: the level config that attaches them isn't in either source.
 */
export function stageBuffCandidates(keys: readonly string[], blackboards: ReadonlyMap<string, Blackboard>): { readonly buff: string; readonly keys: Blackboard; readonly within: boolean; readonly shared: number }[] {
  const out: { buff: string; keys: Blackboard; within: boolean; shared: number }[] = [];
  for (const [buff, bb] of blackboards) {
    if (NOT_STAGE_BUFF.test(buff)) continue;
    const shared = new Set(bb.filter((b) => keys.includes(b.key)).map((b) => b.key)).size;
    if (shared) out.push({ buff, keys: bb, within: bb.every((b) => keys.includes(b.key)), shared });
  }
  return out.sort((a, b) => Number(b.within) - Number(a.within) || b.shared - a.shared || a.buff.localeCompare(b.buff));
}

let blackboardsRead: Map<string, Blackboard> | undefined;
/** The fetched BuffData files' blackboards that could be a stage's (NOT_STAGE_BUFF left out), read once. */
function stageBlackboards(): Map<string, Blackboard> {
  if (blackboardsRead) return blackboardsRead;
  const dir = join(sourceDir("rmxlinux"), "Json", "BuffData");
  const out = new Map<string, Blackboard>();
  let files: string[];
  try {
    files = readdirSync(dir);
  } catch {
    files = [];
  }
  for (const f of files) {
    if (!f.endsWith(".json") || NOT_STAGE_BUFF.test(f)) continue;
    const j = parseJsonExact(readFileSync(join(dir, f), "utf8"));
    const bb = isObj(j) && Array.isArray(j["blackboard"]) ? (j["blackboard"] as unknown[]) : [];
    out.set(f.slice(0, -5), bb.flatMap((b) => (isObj(b) && typeof b["key"] === "string" ? [{ key: b["key"], dynamic: b["isDynamic"] === true }] : [])));
  }
  return (blackboardsRead = out);
}

/** The candidate line of a stage with params (at most `top` buffs), or none. */
function candidateLine(params: ReadonlyMap<string, number>, top = 5): string[] {
  const c = stageBuffCandidates([...params.keys()], stageBlackboards());
  if (!c.length) return [];
  const shown = c.slice(0, top).map((x) => `${x.buff} [${x.keys.map((k) => `${k.key}${k.dynamic ? "*" : ""}`).join(",")}]${x.within ? "" : " (keys beyond the stage's)"}`);
  return [`      candidate stage buffs by their keys (an inference: no table links a stage to its buffs; * a dynamic key, set by its creator): ${shown.join(", ")}${c.length > top ? `, … ${c.length - top} more` : ""}`];
}

/**
 * A stage rule's entry its loader didn't read, in words (round 36 of the friction rounds, the round-38-stages report
 * point 3: a shape a loader doesn't know leaves the entry out, packages/data stageRules.ts StageLoad.notRead).
 */
function notReadLine(n: StageNotRead): string {
  return `stage rule NOT READ (stageRules.ts ${n.loader}, ${n.id}): ${n.why}`;
}

/**
 * `efsim gamedata stages --census`: every development log's stage (its fixture's stage, fixtureStageOf) with its
 * enemy, the fixtures on it, its feature lines and each paramList key with the reader that models it or NOT READ
 * (stagereads.ts), the stages with an unread key first (round 34, the round-36-refresh report point 1: a refresh's six
 * Tower 25 logs had an unmodelled stage rule nothing flagged). Development logs only. It ends with the fought enemies' files
 * the source holds but this checkout didn't fetch, as tables.json globs (unfetchedEnemyLines, round 54).
 */
export function stageCensusView(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[] = devFixtures()): string {
  const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, unknown>;
  const dungeons = readTable("rmxlinux", "DungeonTable") as Record<string, unknown>;
  const byStage = new Map<string, { enemy: string; shorts: string[] }>();
  let unknown = 0;
  for (const { short, fx } of logs) {
    const s = fixtureStageOf(data, fx);
    if (!s) {
      unknown++;
      continue;
    }
    const key = `${s.stage}\u0000${fx.enemy.id}`;
    const row = byStage.get(key) ?? { enemy: fx.enemy.id, shorts: [] };
    row.shorts.push(short);
    byStage.set(key, row);
  }
  const rows = [...byStage].map(([key, r]) => {
    const stage = key.split("\u0000")[0] as string;
    const reads = stageParamReads(data, stage, r.enemy);
    return { stage, ...r, reads, unread: unreadStageParams(reads) };
  });
  rows.sort((a, b) => Number(!a.unread) - Number(!b.unread) || a.stage.localeCompare(b.stage));
  const out = [`Every development log's stage (${logs.length} log(s), ${rows.length} stage(s) by enemy${unknown ? `, ${unknown} log(s) whose stage isn't known` : ""}): its paramList keys by the reader that models them (stagereads.ts: stage team buff, status rules, stage SP, opening shield), NOT READ where none does; the stages with an unread key first:`];
  for (const r of rows) {
    const s = dungeons[r.stage];
    out.push(`${r.unread ? "NOT MODELLED " : ""}${r.stage} "${isObj(s) ? textOf(i18n, s["dungeonName"]) : "?"}" against ${r.enemy} (${r.shorts.length} log(s): ${r.shorts.join(", ")})`);
    out.push(`    params: ${r.reads.length ? r.reads.map((x) => `${x.key} ${x.value} (${x.reader ?? "NOT READ"})`).join(", ") : "none"}`);
    const features = isObj(s) ? textOf(i18n, s["featureDesc"]).split("\n").map((x) => x.trim()).filter(Boolean) : [];
    for (const f of features) out.push(`    ${fillParams(f, isObj(s) ? stageParams(s) : new Map())}`);
  }
  // The stage rules for these enemies a loader didn't read (stageRules.ts stageRulesNotRead), then every other one.
  const notRead = stageRulesNotRead("rmxlinux", loadEnemyAliases("rmxlinux"));
  const fought = new Set(rows.map((r) => r.enemy));
  const mine = notRead.filter((n) => n.enemies.some((e) => fought.has(e)));
  out.push("", `${notRead.length} stage rule entr${notRead.length === 1 ? "y" : "ies"} a loader didn't read (a shape it doesn't know: the entry left out, the build gone on), ${mine.length} for these logs' enemies${notRead.length ? ":" : ""}`);
  for (const n of [...mine, ...notRead.filter((x) => !mine.includes(x))]) out.push(`  ${notReadLine(n)} (for ${n.enemies.join(", ") || "no enemy"})`);
  out.push("", "A stage with a feature but no params (\"Enemies have better stats\", \"SP Recovery is faster\") has nothing to mark: its text is the only record (docs/open-problems.md \"Team SP\").");
  // Round 54 (the round-53-stage report point 4): the fought enemies' files the source holds but this checkout didn't
  // fetch, as the globs a lead adds before a stage round (a round without network rights can't fetch them itself).
  const dir = sourceDir("rmxlinux");
  out.push("", ...unfetchedEnemyLines([...fought].sort(), treeFiles(dir), (f) => existsSync(join(dir, f))));
  return out.join("\n");
}

/**
 * The fought enemies' BuffData and SkillData files (by their `eny_<n>` number and their short name: buff_eny_0081_…,
 * eny_0075_lbroshan_…) the source's tree (`files`, its HEAD's paths; null without a git tree) holds and `onDisk` says
 * weren't fetched: a line per enemy with its globs, then the union as the lines for packages/data/tables.json.
 */
export function unfetchedEnemyLines(enemies: readonly string[], files: readonly string[] | null, onDisk: (path: string) => boolean): string[] {
  if (!files) return ["The fought enemies' unfetched BuffData / SkillData: the source has no git tree here (node scripts/data-ls.ts <enemy> in the main checkout)."];
  const folders = ["Json/BuffData/", "Json/SkillData/"];
  const data = files.filter((f) => folders.some((d) => f.startsWith(d)));
  const rows = enemies.flatMap((id) => {
    const parts = [/^eny_\d+/.exec(id)?.[0], /^eny_\d+_([a-z0-9]+)/.exec(id)?.[1]].filter((x): x is string => !!x);
    const missing = data.filter((f) => !onDisk(f) && parts.some((p) => pathMatches(f.slice(f.lastIndexOf("/") + 1), p)));
    return missing.length ? [{ id, count: missing.length, globs: [...new Set(missing.map(fetchGlob))].sort() }] : [];
  });
  if (!rows.length) return [`The fought enemies' BuffData / SkillData (${enemies.length} enemies, by their eny_<n> number and short name): every file the source holds is fetched.`];
  const globs = [...new Set(rows.flatMap((r) => r.globs))].sort();
  return [
    `The fought enemies' BuffData / SkillData not fetched (${rows.length} of ${enemies.length} enemies; by their eny_<n> number and short name, packages/data/src/sourcetree.ts): a stage round reading them needs these globs fetched first (packages/data/tables.json, data/README.md "Adding a table", then node scripts/fetch-data.ts in the main checkout; the lead, before the brief):`,
    ...rows.map((r) => `  ${r.id}: ${r.count} file(s): ${r.globs.join(", ")}`),
    `  the globs for tables.json: ${globs.join(" ")}`,
  ];
}

/**
 * `efsim gamedata stages --params <key|text>`: every DungeonTable stage whose paramList has that key, or whose feature
 * text names the text (case aside), with its values, the feature lines naming a matched key filled, and the keys the
 * project reads marked (backlog after round 28 point 5, from the stages report point 2: Tower 25's `atb` isn't Tower 21's,
 * seen across the tower in one command).
 */
export function stagesView(query: string): string {
  const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, unknown>;
  const dungeons = readTable("rmxlinux", "DungeonTable") as Record<string, unknown>;
  const q = query.toLowerCase();
  const out: string[] = [];
  let n = 0;
  for (const [sid, s] of Object.entries(dungeons)) {
    if (!isObj(s)) continue;
    const params = stageParams(s);
    const features = textOf(i18n, s["featureDesc"]).split("\n").map((x) => x.trim()).filter(Boolean);
    // The text matched without its placeholders: `atb` finds the key atb, not every `{atb_max:…}` line.
    const names = (f: string) => f.replace(/\{[^}]*\}/g, "").toLowerCase().includes(q);
    const keys = [...params.keys()].filter((k) => k.toLowerCase() === q);
    if (!keys.length && !features.some(names)) continue;
    n++;
    out.push(`${sid} "${textOf(i18n, s["dungeonName"])}": ${params.size ? [...params].map(([k, v]) => `${k} ${v}${READ_KEYS.has(k) ? ` (read: ${READ_KEYS.get(k)})` : ""}`).join(", ") : "no params"}`);
    for (const f of features) if (keys.some((k) => f.includes(`{${k}:`)) || names(f)) out.push(`    ${fillParams(f, params)}`);
  }
  return [`Stages with the paramList key ${query} or a feature line naming "${query}" (DungeonTable; values filled into the text, the keys the project reads marked):`, ...out, "", `${n} stage(s).`].join("\n");
}

const RANKS: Readonly<Record<number, string>> = { 0: "Common", 1: "Elite", 2: "Boss", 3: "Advanced", 4: "Alpha" };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A text reference's English text (I18nTextTable_EN), its markup tags left out; "" for none. */
/**
 * What a stage's level script does with a signal its enemy sends it (SendBattleSignalToLevel; round 46, the
 * round-45-resources report point 4), indented under the stage: each handler's actions and its cutscene's exit, or the
 * glob that fetches the script. `shown`: the scenes printed already (stages of one scene say so once).
 */
export function levelScriptLines(scene: string, signal: string, shown: Set<string>): string[] {
  const head = `      level script ${scene} (DungeonTable sceneId) on \`${signal}\``;
  if (shown.has(scene)) return [`${head}: as above`];
  shown.add(scene);
  const r = levelScriptSignals(scene, signal);
  if (r.kind !== "read") return [`${head}: ${r.kind === "not listed" ? `not fetched: packages/data/tables.json lists no ${r.glob} (json.LevelScriptData \`${scene}/*\`, then node scripts/fetch-data.ts)` : `not fetched: tables.json lists it; run node scripts/fetch-data.ts`}`];
  if (!r.handlers.length) return [`${head}: no OnBattleSignal handler for it in the script`];
  return r.handlers.flatMap((h) => [
    `${head} (${h.files.join(", ")}): ${h.actions.join(" → ")}`,
    ...h.onCutsceneExit.map((c) => `        on the exit of ${c.cutscene}: ${c.actions.length ? c.actions.join(" → ") : "nothing"}`),
  ]);
}

function textOf(i18n: Readonly<Record<string, unknown>>, ref: unknown): string {
  if (!isObj(ref)) return "";
  const inline = typeof ref["text"] === "string" ? ref["text"] : "";
  const t = inline || (ref["id"] !== 0 && ref["id"] !== undefined ? String(i18n[String(ref["id"])] ?? "") : "");
  return t.replace(/<@[^>]*>|<\/>/g, "").trim();
}

/**
 * The modifiers an enemy has from its birth, each with the stageRules.ts loader that read it, or NOT READ (round 135:
 * Hard 11's boss takes a fifth of the Stagger outside its phase, and this view said nothing of it): its born buffs'
 * and its passive skills' (castType 1), and those of every buff they create in turn, whomever they put it on. What one
 * of its other skills creates isn't followed: when it casts one is its AI's.
 */
export function enemyModifierLines(alias: EnemyAlias, e: EnemyData | undefined): string[] {
  const read = (folder: "BuffData" | "SkillData", id: string) => {
    const file = listedFile(folder, id);
    return file ? (parseJsonExact(readFileSync(file, "utf8")) as Record<string, unknown>) : undefined;
  };
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);
  /** A parameter's value, or its blackboard key's default. */
  const paramOf = (param: unknown, defaults: ReadonlyMap<unknown, unknown>) => {
    const p = isObj(param) ? param : {};
    const key = p["useBlackboardKey"] === true ? p["blackboardKey"] : undefined;
    const raw = key === undefined ? p["value"] : defaults.get(key);
    const value = typeof raw === "number" ? Math.round(raw * 1e6) / 1e6 : undefined;
    return { value, words: `${value ?? "?"}${key === undefined ? "" : ` [${String(key)}, its default]`}` };
  };
  const made = (json: unknown) => actionsOfType(json, "CreateBuffAction").flatMap(({ action }) => list(action["buffs"]));
  const skills = listedFiles("SkillData", `${alias.displayTemplate}_`);
  const from = new Map<string, string>(alias.bornBuffs.map((id) => [id, "born"]));
  const follow = (buffs: readonly Record<string, unknown>[], by: string) => {
    for (const { buffId } of buffs) if (typeof buffId === "string" && buffId && !from.has(buffId)) from.set(buffId, `by ${by}`);
  };
  for (const id of skills) {
    const skill = read("SkillData", id);
    if (skill?.["castType"] === 1) follow([...list(skill["buffs"]), ...made(skill)], id);
  }
  const scales = loadBornStaggerScales("rmxlinux", { [alias.id]: alias }).rules[alias.id] ?? {};
  const readerOf = (buff: string, attr: number, value: unknown): string | undefined => {
    if (alias.bornBuffs.includes(buff) && attr in scales) return "loadBornStaggerScales";
    if (e?.breakPhases?.some((p) => p.buff === buff)) return "loadBreakPhases";
    // The calm state's buff isn't kept in the enemy's data, so its factor is known by its value.
    if (attr === Attr.PoiseDamageTakenScalar && e?.breakPhases?.some((p) => p.calmPoiseTaken === value)) return "loadBreakPhases, outside its phase";
    return undefined;
  };
  const lines: string[] = [];
  const unfetched: string[] = [];
  const say = (buff: string, what: string, reader: string | undefined) => lines.push(`    ${buff} (${from.get(buff)}): ${what}: ${reader ? `read (${reader})` : "NOT READ"}`);
  // A Map's iteration takes what is added on the way.
  for (const id of from.keys()) {
    const buff = read("BuffData", id);
    if (!buff) {
      unfetched.push(id);
      continue;
    }
    follow(made(buff), id);
    const defaults = new Map(list(buff["blackboard"]).map((b) => [b["key"], b["valueDouble"]]));
    for (const m of list(isObj(buff["attributeModifier"]) ? buff["attributeModifier"]["attributeModifiers"] : undefined)) {
      const { value, words } = paramOf(m["param"], defaults);
      say(id, `${attrLabel(Number(m["attributeType"]) as AttrType)} ${words} in formulaItem ${String(m["formulaItem"])}`, readerOf(id, Number(m["attributeType"]), value));
    }
    for (const d of list(buff["damageModifier"])) {
      for (const p of list(d["damageProcessors"])) {
        const type = shortType(String(p["$type"]));
        // What a hit's number looks like.
        if (type === "DamageTextProcessor") continue;
        const what = type === "DamageScaleProcessor" ? `${paramOf(p["addition"], defaults).words} in ${String(p["zoneName"])}` : `${type}${"multiplier" in p ? ` ×${paramOf(p["multiplier"], defaults).words}` : ""}`;
        const condition = isObj(d["condition"]) && list(d["condition"]["actionData"]).length > 0 ? ", on a condition" : "";
        say(id, `damage ${(p["side"] ?? d["enableSide"]) === 1 ? "taken" : "dealt"} ${what}${condition}`, id === "buff_common_eny_numshield" && (e?.openingShield || e?.numberShield) ? "the number shield above" : undefined);
      }
    }
  }
  return [
    `  modifiers of the ${from.size} buffs it has from birth (born with, its passive skills', and what those create, a condition on the way not judged; NOT READ: no simulation against it has that one):${lines.length ? "" : " none"}`,
    ...lines,
    ...(skills.length ? [] : [`    not known, its skills aren't fetched: what a passive one gives (SkillData ${alias.displayTemplate}_*)`]),
    ...(unfetched.length ? [`    not known, not fetched: ${unfetched.join(", ")}`] : []),
  ];
}

/** The lines of `gamedata enemy`. */
export function enemyView(data: GameData, arg: string): string {
  const fx = arg.startsWith("eny_") ? undefined : readDevFixture(arg);
  const id = fx ? fx.enemy.id : arg;
  const table = readTable("rmxlinux", "EnemyTable") as Record<string, unknown>;
  const row = table[id];
  const e = data.enemies[id];
  if (!isObj(row) && !e) throw new Error(`${id}: no EnemyTable row and no compiled enemy of that id (efsim find --enemies)`);
  const template = isObj(row) && typeof row["templateId"] === "string" ? row["templateId"] : id;
  const out: string[] = [`${id}${e ? ` (${e.name})` : ""}${fx ? `, the enemy of ${arg} at level ${fx.enemy.level}` : ""}`];
  if (isObj(row)) {
    const list = (v: unknown) => (Array.isArray(v) && v.length ? JSON.stringify(v) : "none");
    out.push(`  EnemyTable: template ${row["templateId"]}, attributes ${row["attrTemplateId"]}, AI ${row["aiTemplateId"] || "none"}, born buffs ${list(row["bornBuffs"])}, attribute modifiers ${list(row["attrModifiers"])}`);
  } else out.push("  EnemyTable: no row (a compiled enemy only)");
  if (e) {
    const levels = fx ? [fx.enemy.level] : [1, 60, 80, 90].filter((l) => l <= e.levels.length);
    for (const l of levels) {
      const a = e.levels[l - 1] ?? {};
      out.push(`  level ${l}: Max HP ${a[Attr.MaxHp] ?? "?"}, ATK ${a[Attr.Atk] ?? "?"}, DEF ${a[Attr.Def] ?? "?"}`);
    }
    out.push(`  resistances ${Object.entries(e.resistance).map(([k, v]) => `${k} ${v}`).join(", ")}; rank ${e.rank !== undefined ? `${e.rank} (${RANKS[e.rank] ?? "?"})` : "unknown"}; Stagger nodes ${e.staggerNodes.length ? e.staggerNodes.join(", ") : "none"}${e.superArmor ? `; super armor ${e.superArmor.initial} (Staggered ${e.superArmor.staggered})` : ""}${e.controlImmune ? "; ignores freezes" : ""}`);
    // A stage's status rules its born buff gives (packages/data stageRules.ts; the engine and the log replay read them).
    const r = e.statusRules;
    if (r) {
      const parts = [
        ...(r.inflictionConsumed ? [`each infliction stack consumed or absorbed: ${r.inflictionConsumed.vulnerable} Vulnerable, ${r.inflictionConsumed.sp} SP`] : []),
        ...(r.vulnerableConsumed ? [`each Vulnerable stack consumed: ${r.vulnerableConsumed.infliction} infliction of the fight's first element, ${r.vulnerableConsumed.sp} SP`] : []),
      ];
      out.push(`  stage status rules (modelled: packages/data stageRules.ts): ${parts.join("; ")}`);
    }
    // Round 36 (stage): a stage team buff no table links (stageRules.ts STAGE_TEAM_BUFFS), from the stage's params.
    const t = e.teamBuff;
    if (t) {
      const parts = [
        ...(t.damage ? [`${t.damage.skillType} DMG +${t.damage.value} (damageBonus zone, engine stage.ts stageTeamModifiers)`] : []),
        ...(t.onCast ? [`each ${t.onCast.skillType} cast: ${t.onCast.sp} ${t.onCast.spKind} SP${t.onCast.layer ? `, a layer of ${t.onCast.layer.buff} on the team (attribute ${t.onCast.layer.attr} +${t.onCast.layer.value}, at most ${t.onCast.layer.maxLayers})` : ""} (timeline/stagerules.ts withStageCast)`] : []),
      ];
      out.push(`  stage team buff (modelled: packages/data stageRules.ts loadStageTeamBuffs): ${t.buff}: ${parts.join("; ")}`);
    }
    // Round 128: a stage's Stagger on its enemy (stageRules.ts STAGE_STAGGER_BUFFS).
    const g = e.stageStagger;
    if (g) out.push(`  stage Stagger (modelled: packages/data stageRules.ts loadStageStagger): ${g.buff}: ${g.poise} Stagger per hit of ${g.skillTypes.join(", ")} damage, at most one in ${g.cooldownFrames} frames (timeline/stagerules.ts withStageStagger)`);
    // Round 32: the phases its born buff ends at the Stagger break, and a number shield's SP (stageRules.ts).
    for (const p of e.breakPhases ?? []) {
      const taken = Object.entries(p.damageTaken).filter(([, v]) => v !== 1).map(([k, v]) => `${k} ×${v}`).join(", ");
      out.push(`  break phase (stageRules.ts loadBreakPhases; a fixture's stageFactors phase entry gives its start, the data its factors and the log's Stagger break its end: packages/logs stage.ts stageFactorsOf): ${p.buff}, damage taken ${taken}${p.poiseDamageTaken !== 1 ? `, Stagger taken ×${p.poiseDamageTaken}` : ""}, ended at the Stagger break${p.calmPoiseTaken !== 1 ? `; outside it the calm state's Stagger taken ×${p.calmPoiseTaken}` : ""}`);
      // Round 33: what starts it (Hard 11: eny_0090_wgabyss_skill01_hdg010 at frame 0), cast when the AI decides.
      const starts = whoMentions(p.buff).filter((m) => m.folder === "SkillData" && m.action === "CreateBuffAction");
      const ai = isObj(row) ? String(row["aiTemplateId"] || "") : "";
      out.push(`    started by ${starts.length ? starts.map((m) => `${m.file} (${m.context ?? "?"})`).join(", ") : "no skill in the data"}, cast when its AI decides (${ai || "no AI template"}: in neither source on 2026-12-02, node scripts/data-ls.ts ${ai || "<ai>"}): the stageFactors phase entry's start (its from) stays the log's`);
    }
    // Round 74: the Stagger its interrupted weaknesses deal.
    if (e.weaknessPoise?.length) out.push(`  interrupted weakness Stagger (stageRules.ts loadWeaknessPoise): ${e.weaknessPoise.join(", ")} (× its Stagger taken; the unaided run deals each at the log's bar drop an interrupt explains, packages/logs stage.ts loggedInterrupts)`);
    if (e.numberShield) {
      out.push(`  number shield: its count at 0 gives the team ${e.numberShield.zeroSp} ${e.numberShield.spKind} SP (the replay: at a target's first hit while another lives, packages/logs targets.ts shieldBreaks)`);
      // Round 33 (in-game test 119 decided by the data): the shield's own buffs.
      const buffs = NUMBER_SHIELD_BUFFS[id];
      if (buffs) {
        const r = loadNumberShieldRules("rmxlinux", buffs);
        out.push(`    its own buffs (stageRules.ts loadNumberShieldRules): ${r.stacks} stacks from ${buffs.holder}, each qualifying hit takes 1 (${r.hitPaths} is-hit paths), restored to ${r.restoredTo} by ${buffs.restore} (a burrow: one enemy can give the SP again); the stage's unshielding (${buffs.stageUnshield}, passed on at its holder's death) gives none`);
      }
    }
    // Round 38: a number shield it is born with (Gloomwald's Rage's openings).
    if (e.openingShield) {
      const s = e.openingShield;
      out.push(`  opening number shield (modelled: stageRules.ts loadOpeningShields): ${s.buff} from its born buff, ${s.stacks} stacks; every hit deals 0 while it holds (buff_common_eny_numshield), a battle, combo or ultimate cast's hit takes a stack once per cast, the controlled operator's Final Strike one; at 0 the team gets ${s.zeroSp} ${s.spKind} SP (the log check: the replay's landings before the log's first hit dealt 0, the SP at that hit; a simulation deals its opening in full)`);
    }
    // Round 39: an enrage skill trading a calm shield for an enraged one (Hard 18's Skydrummer).
    if (e.enrage) {
      const g = e.enrage;
      const f = (taken: Readonly<Record<string, number>>) => Object.entries(taken).filter(([, v]) => v !== 1).map(([k, v]) => `${k} ×${v}`).join(", ");
      out.push(`  enrage (modelled: stageRules.ts loadEnrageShields): ${g.skill}; the calm shield ${g.calm.buff} (${f(g.calm.damageTaken)}) from the fight's start; the cast's ${g.absorb.buff} ×${g.absorb.factor} on every damage over its frames ${g.absorb.from}–${g.absorb.to - 1}; at frame ${g.switchFrame} the calm shield ends and ${g.enraged.shield} (${f(g.enraged.damageTaken)}) holds ${g.enraged.baseLayers} + ${g.enraged.phaseBuff} stacks + Vortices layers, each Arts Reaction or Physical Status taking one${g.enraged.endsAtBreak ? ", or to the Stagger break" : ""}; its end restarts the ${g.cooldownFrames / 30} s cooldown. Cast when its AI decides (not in the data): a fixture's stageFactors entry names the skill with the log's cast and end, a scenario an enemy action \`enrage\``);
    }
    // Round 45: a life's end the level answers with full ultimate bars (the Si boss's bossturn).
    if (e.revival) out.push(`  revival (modelled: stageRules.ts loadRevivals): ${e.revival.skill} sends the level \`${e.revival.signal}\` when a hit takes its HP to 1, and it comes back at full HP; every operator's ultimate bar full again (the logs; what the level script does with the signal: under the stage below${e.revival.level ? `, modelled: ${[e.revival.level.comboReset ? "every combo skill reset (its cooldown over, no window open)" : "", e.revival.level.sp !== undefined ? `the team's SP set to ${e.revival.level.sp === "start" ? "the fight's start" : e.revival.level.sp}` : ""].filter(Boolean).join(", ")} (engine resources.ts levelRevivalAnswer), the log check's replay the frame after its life's end` : ""}): the log check's replay by the boss's return after its first life (packages/logs stage.ts fixtureRevivals), a scenario an enemy action \`revival\``);
  }
  // Round 22 (the Estella-Akekuri report point 2): what kits or the engine read that the data lacks, said at once.
  const missing = missingEnemyFacts(data, id);
  if (missing.length) out.push(`  missing in the data: ${missing.join("; ")}`);
  const aliases = loadEnemyAliases("rmxlinux");
  for (const n of stageRulesNotRead("rmxlinux", aliases).filter((x) => x.enemies.includes(id))) out.push(`  ${notReadLine(n)}`);
  const alias = aliases[id];
  if (alias) out.push(...enemyModifierLines(alias, e));
  if (fx && e) {
    const max = e.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
    const total = fx.hits.reduce((s, h) => s + h.value, 0);
    if (max) out.push(`  the log's total: ${Math.round(total)} = ${(total / max).toFixed(3)} × Max HP${fx.severalTargets ? " (the fixture is marked severalTargets)" : ""}: a whole number over 1 is several targets, lives or a stage's scaling (the stage text below says which)`);
  }
  const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, unknown>;
  const dungeons = readTable("rmxlinux", "DungeonTable") as Record<string, unknown>;
  const naming = Object.entries(dungeons).filter(([, s]) => isObj(s) && Array.isArray(s["enemyIds"]) && (s["enemyIds"] as unknown[]).some((x) => x === id || x === template));
  const fight = fx ? fixtureStageOf(data, fx) : undefined;
  const FROM = { field: "the fixture's stage field, from the log", note: "the importer's note, from the log", enemy: "the one stage listing the enemy id at its level: the fixture doesn't say" } as const;
  // The fight's stage first (with a fixture), the others after it.
  const stages = [...naming.filter(([sid]) => sid === fight?.stage), ...naming.filter(([sid]) => sid !== fight?.stage)];
  if (fight && !naming.some(([sid]) => sid === fight.stage) && isObj(dungeons[fight.stage])) stages.unshift([fight.stage, dungeons[fight.stage]]);
  const scenes = new Set<string>();
  out.push(`  ${stages.length} stage(s) naming ${id}${template !== id ? ` or its template ${template}` : ""} (DungeonTable)${fight ? `; the fight's is ${fight.stage} (${FROM[fight.from]})` : fx ? "; the fight's isn't known (no stage field or note, and not one stage lists the enemy id at its level)" : ""}:`);
  for (const [n, [sid, s]] of (stages as [string, Record<string, unknown>][]).entries()) {
    const ids = s["enemyIds"] as unknown[];
    const levels = Array.isArray(s["enemyLevels"]) ? (s["enemyLevels"] as unknown[]) : [];
    const at = ids.map((x, i) => (x === id || x === template ? levels[i] : undefined)).filter((x) => x !== undefined);
    if (fx && n === (fight && stages[0]?.[0] === fight.stage ? 1 : 0) && stages.length > (fight && stages[0]?.[0] === fight.stage ? 1 : 0)) out.push(`    other stages naming ${id}${template !== id ? ` or its template` : ""}:`);
    const exact = fx ? ` ${ids.some((x, i) => x === id && levels[i] === fx.enemy.level) ? `lists ${id} at ${fx.enemy.level}` : `doesn't list ${id} at ${fx.enemy.level}: not this fight's`};` : "";
    out.push(`    ${sid === fight?.stage ? "THE FIGHT'S STAGE " : ""}${sid} "${textOf(i18n, s["dungeonName"])}" (level ${at.join(", ") || "?"};${exact} ${ids.length} enemy id(s) listed: ${ids.join(", ")})`);
    // Round 45: the team's ultimate energy at the start (GameData.stageEnergy), else 0.
    const energy = data.stageEnergy?.[sid];
    if (energy) out.push(`      start energy: ${energy.start} (modelled: tables/enemies.ts loadStageEnergy: ${energy.why})`);
    // Round 46: what the stage's level does with the signal its enemy sends (the Si boss's `bossturn`).
    if (e?.revival && typeof s["sceneId"] === "string" && s["sceneId"]) out.push(...levelScriptLines(s["sceneId"], e.revival.signal, scenes));
    // Round 28 (the stages report point 2): the paramList's values filled into the text naming them, and the keys the
    // project reads marked (Tower 25's `atb` isn't Tower 21's).
    const params = stageParams(s);
    for (const [label, key] of [["description", "dungeonDesc"], ["level", "dungeonLevelDesc"], ["features", "featureDesc"]] as const) {
      const t = textOf(i18n, s[key]);
      if (t) out.push(...t.split("\n").filter((x) => x.trim()).map((x, i) => `      ${i === 0 ? `${label}: ` : "  "}${fillParams(x.trim(), params)}`));
    }
    // Round 34 (the round-36-refresh report point 1): the fight's stage's keys by the reader that took them for this
    // enemy (stagereads.ts), and a line naming the keys none took; the other stages by the keys' names (READ_KEYS).
    const reads = sid === fight?.stage ? stageParamReads(data, sid, id) : undefined;
    const unread = reads ? unreadStageParams(reads) : "";
    if (params.size) out.push(`      params: ${[...params].map(([k, v]) => `${k} ${v}${reads ? ` (${reads.find((r) => r.key === k)?.reader ? `read: ${reads.find((r) => r.key === k)?.reader}` : "NOT READ"})` : READ_KEYS.has(k) ? ` (read: ${READ_KEYS.get(k)})` : ""}`).join(", ")}`, ...(unread ? [`      NOT MODELLED: ${unread}: no reader takes these keys for ${id} (stage team buff, status rules, stage SP, opening shield): a stage round first, before reading hits (the candidates below name the buff files; efsim gamedata stages --census)`] : []), ...candidateLine(params));
  }
  for (const x of template !== id ? [id, template] : [id]) {
    const files = [...new Set(whoMentions(x).map((m) => `${m.folder}/${m.file}`))];
    out.push(`  ${files.length} BuffData / SkillData file(s) naming ${x}${files.length ? `: ${files.slice(0, 12).join(", ")}${files.length > 12 ? `, … (gamedata who ${x})` : ""}` : ""}`);
  }
  // The common files made for it carry its short name in theirs (buff_common_mini_poise_break_slwood, the numshield files).
  const short = /^eny_\d+_([a-z0-9]+)/.exec(template)?.[1];
  if (short) {
    const named = filesNamed(short);
    out.push(`  ${named.length} file(s) with "${short}" in their name${named.length ? `: ${named.slice(0, 12).join(", ")}${named.length > 12 ? ", …" : ""}` : ""}`);
    // Round 35 (the round-37-stage report point 1): the source's files of that name not fetched, counted from its
    // tree (none of the counts above sees them), with the tables.json globs that fetch them.
    const source = sourceFilesNamed(short);
    if (source?.unfetched.length) out.push(`  ${source.unfetched.length} more in the source, not fetched (no count above reads them): ${source.globs.slice(0, 6).join(", ")}${source.globs.length > 6 ? `, … ${source.globs.length - 6} more glob(s)` : ""} (packages/data/tables.json, data/README.md "Adding a table"; node scripts/data-ls.ts ${short} lists them): a stage lead that needs them asks for the glob first`);
  }
  return out.join("\n");
}
