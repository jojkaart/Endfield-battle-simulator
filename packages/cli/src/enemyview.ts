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

import { readTable, STAGE_SP_KEYS, STAGE_STATUS_BUFFS } from "@efsim/data";
import { Attr, type GameData } from "@efsim/engine";
import { fixtureStageOf, missingEnemyFacts, readDevFixture } from "@efsim/logs";
import { filesNamed, whoMentions } from "./gamedata.ts";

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

const RANKS: Readonly<Record<number, string>> = { 0: "Common", 1: "Elite", 2: "Boss", 3: "Advanced", 4: "Alpha" };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A text reference's English text (I18nTextTable_EN), its markup tags left out; "" for none. */
function textOf(i18n: Readonly<Record<string, unknown>>, ref: unknown): string {
  if (!isObj(ref)) return "";
  const inline = typeof ref["text"] === "string" ? ref["text"] : "";
  const t = inline || (ref["id"] !== 0 && ref["id"] !== undefined ? String(i18n[String(ref["id"])] ?? "") : "");
  return t.replace(/<@[^>]*>|<\/>/g, "").trim();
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
  }
  // Round 22 (the Estella-Akekuri report point 2): what kits or the engine read that the data lacks, said at once.
  const missing = missingEnemyFacts(data, id);
  if (missing.length) out.push(`  missing in the data: ${missing.join("; ")}`);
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
  out.push(`  ${stages.length} stage(s) naming ${id}${template !== id ? ` or its template ${template}` : ""} (DungeonTable)${fight ? `; the fight's is ${fight.stage} (${FROM[fight.from]})` : fx ? "; the fight's isn't known (no stage field or note, and not one stage lists the enemy id at its level)" : ""}:`);
  for (const [n, [sid, s]] of (stages as [string, Record<string, unknown>][]).entries()) {
    const ids = s["enemyIds"] as unknown[];
    const levels = Array.isArray(s["enemyLevels"]) ? (s["enemyLevels"] as unknown[]) : [];
    const at = ids.map((x, i) => (x === id || x === template ? levels[i] : undefined)).filter((x) => x !== undefined);
    if (fx && n === (fight && stages[0]?.[0] === fight.stage ? 1 : 0) && stages.length > (fight && stages[0]?.[0] === fight.stage ? 1 : 0)) out.push(`    other stages naming ${id}${template !== id ? ` or its template` : ""}:`);
    const exact = fx ? ` ${ids.some((x, i) => x === id && levels[i] === fx.enemy.level) ? `lists ${id} at ${fx.enemy.level}` : `doesn't list ${id} at ${fx.enemy.level}: not this fight's`};` : "";
    out.push(`    ${sid === fight?.stage ? "THE FIGHT'S STAGE " : ""}${sid} "${textOf(i18n, s["dungeonName"])}" (level ${at.join(", ") || "?"};${exact} ${ids.length} enemy id(s) listed: ${ids.join(", ")})`);
    // Round 28 (the stages report point 2): the paramList's values filled into the text naming them, and the keys the
    // project reads marked (Tower 25's `atb` isn't Tower 21's).
    const params = stageParams(s);
    for (const [label, key] of [["description", "dungeonDesc"], ["level", "dungeonLevelDesc"], ["features", "featureDesc"]] as const) {
      const t = textOf(i18n, s[key]);
      if (t) out.push(...t.split("\n").filter((x) => x.trim()).map((x, i) => `      ${i === 0 ? `${label}: ` : "  "}${fillParams(x.trim(), params)}`));
    }
    if (params.size) out.push(`      params: ${[...params].map(([k, v]) => `${k} ${v}${READ_KEYS.has(k) ? ` (read: ${READ_KEYS.get(k)})` : ""}`).join(", ")}`);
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
  }
  return out.join("\n");
}
