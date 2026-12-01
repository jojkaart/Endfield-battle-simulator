// `efsim gamedata text <operator|weapon|skill id>` (round 26, the game-1.7 report point 4: the skill, talent and
// potential descriptions every gap report quotes are in I18nTextTable_EN under 64-bit ids, and the agent wrote two
// scratch scripts, with parseJsonExact, to read them): every row of the fetched tables keyed by the id (or a key that
// starts with it and `_`), or naming it in a field, with each text reference in it resolved to its English text.

import { operatorId, readTable, TABLES } from "@efsim/data";
import type { GameData } from "@efsim/engine";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A text reference's English text, markup tags left out; "" for none. */
function textOf(i18n: Readonly<Record<string, unknown>>, ref: Record<string, unknown>): string {
  const inline = typeof ref["text"] === "string" ? ref["text"] : "";
  const id = ref["id"];
  const t = inline || (id !== 0 && id !== undefined && id !== null ? String(i18n[String(id)] ?? "") : "");
  return t.replace(/<@[^>]*>|<\/>|<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

/** Whether an object is a text reference (`{id, text}`: the tables' localised strings). */
const isTextRef = (v: unknown): v is Record<string, unknown> => isObj(v) && "id" in v && "text" in v && Object.keys(v).length <= 3;

/** Every text reference under a value, with its JSON path. */
function texts(v: unknown, path: string, i18n: Readonly<Record<string, unknown>>, out: string[]): void {
  if (isTextRef(v)) {
    const t = textOf(i18n, v);
    if (t) out.push(`${path}: ${t}`);
    return;
  }
  if (Array.isArray(v)) v.forEach((x, i) => texts(x, `${path}[${i}]`, i18n, out));
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) texts(x, `${path}.${k}`, i18n, out);
}

/** Whether a row names the id in a string field (one level of nesting, as the tables' rows hold their owner's id). */
function names(row: unknown, id: string): boolean {
  if (!isObj(row)) return false;
  return Object.values(row).some((v) => (typeof v === "string" && (v === id || v.startsWith(`${id}_`))) || (isObj(v) && Object.values(v).some((x) => typeof x === "string" && (x === id || x.startsWith(`${id}_`)))));
}

/** The lines of `gamedata text`: per table, each row keyed by or naming the id, and its texts. An operator by name too. */
export function textView(data: GameData, arg: string): string {
  // An id as given (an operator, a weapon, a skill); a bare name an operator's (operatorId).
  const id = /_/.test(arg) ? arg : operatorId(data, arg);
  const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, unknown>;
  const out = [`${id}: the fetched tables' rows keyed by it (or by a key starting with it and _) or naming it, each text resolved (I18nTextTable_EN, markup left out)`];
  let rows = 0;
  for (const table of TABLES) {
    if (table === "I18nTextTable_EN") continue;
    const t = readTable("rmxlinux", table);
    if (!isObj(t)) continue;
    for (const [key, row] of Object.entries(t)) {
      if (!(key === id || key.startsWith(`${id}_`) || names(row, id))) continue;
      const lines: string[] = [];
      texts(row, "", i18n, lines);
      if (!lines.length) continue;
      rows++;
      out.push(`${table}.${key}:`, ...lines.map((l) => `  ${l}`));
    }
  }
  if (!rows) out.push("  (no row with a text names it)");
  return out.join("\n");
}
