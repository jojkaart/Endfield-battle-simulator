// A stage's level script (rmxlinux Json/LevelScriptData/<sceneId>/*: DungeonTable's sceneId), read for what the level
// does with a battle signal an enemy sends it (SendBattleSignalToLevel). Round 46 (the round-45-resources report point
// 4): the Si boss's passive sends `bossturn` at its life's end, and what the level answered was inferred from the logs
// while its script sat unfetched; `efsim gamedata enemy` now prints the answer, or the glob that fetches it. Only the
// scenes packages/data/tables.json lists are read (json.LevelScriptData: `<sceneId>/*`); nothing compiles it into the
// game data (a level-side rule a kit or the engine needs is modelled where it is read, stageRules.ts).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DataError } from "./errors.ts";
import { parseJsonExact } from "./json.ts";
import { globToRegExp } from "./skillData.ts";
import { DATA_FILES, sourceDir, type SourceName } from "./sources.ts";

type Obj = Record<string, unknown>;

/** The tables.json glob (and data-ls pattern) of a scene's level script files. */
export function levelScriptGlob(scene: string): string {
  return `Json/LevelScriptData/${scene}/*`;
}

/** Whether packages/data/tables.json lists a scene's level script (json.LevelScriptData). */
export function isLevelScriptListed(scene: string): boolean {
  return (DATA_FILES.json.LevelScriptData ?? []).some((g) => globToRegExp(g).test(`${scene}/x`));
}

/** What a level does with one battle signal: the actions it runs, in order (a Split's branches one after the other). */
export interface LevelSignalHandler {
  readonly signal: string;
  /** The script files (ids) whose handler is this one, word for word. */
  readonly files: readonly string[];
  /** Each action as `<type> <its constant>` (AddBuffToTargetFromGodEntity buff_…, SetAtbValue to its initial value). */
  readonly actions: readonly string[];
  /** For a cutscene the handler starts (StartCutsceneAndTeleportAction), what the level runs on its exit (OnCutsceneExit). */
  readonly onCutsceneExit: readonly { readonly cutscene: string; readonly actions: readonly string[] }[];
  /**
   * What the handler and its cutscenes' exits do to the team's resources (round 47): ResetComboSkill (`comboReset`) and
   * SetAtbValue (`sp`: "start" with `_setToInitValue`, else its `_atbValue`); `atExit`: they run on a cutscene's exit,
   * not at the signal.
   */
  readonly team: { readonly comboReset: boolean; readonly sp?: "start" | number; readonly atExit: boolean };
}

/** What a chain of level actions does to the team's resources (LevelSignalHandler.team), two SetAtbValue refused. */
function teamEffects(chains: readonly (readonly Obj[])[], exit: readonly (readonly Obj[])[], source: SourceName, where: string): LevelSignalHandler["team"] {
  const all = [...chains, ...exit].flat();
  const type = (a: Obj) => String(a["$type"] ?? "");
  const sets = all.filter((a) => type(a).includes(".SetAtbValue,"));
  if (sets.length > 1) throw new DataError(source, where, `${sets.length} SetAtbValue actions on one signal: which one holds isn't read`);
  const set = sets[0];
  const value = set && constOf(set, "_setToInitValue") !== true ? constOf(set, "_atbValue") : undefined;
  if (set && constOf(set, "_setToInitValue") !== true && typeof value !== "number") throw new DataError(source, where, "SetAtbValue with no constant _atbValue");
  const sp = set ? (constOf(set, "_setToInitValue") === true ? "start" : (value as number)) : undefined;
  const comboReset = all.some((a) => type(a).includes(".ResetComboSkill,"));
  const atExit = exit.flat().some((a) => type(a).includes(".ResetComboSkill,") || type(a).includes(".SetAtbValue,"));
  return { comboReset, ...(sp !== undefined ? { sp } : {}), atExit };
}

/** A scene's level script read for its signals: the handlers, or why there are none. */
export type LevelScriptRead =
  | { readonly kind: "read"; readonly scene: string; readonly handlers: readonly LevelSignalHandler[] }
  | { readonly kind: "not listed" | "not fetched"; readonly scene: string; readonly glob: string };

/** A constant field of a level action (`{ constValue }`), or undefined. */
function constOf(a: Obj, key: string): unknown {
  const v = a[key];
  return typeof v === "object" && v !== null && "constValue" in v ? (v as Obj)["constValue"] : undefined;
}

/** An action's words: its short type and the constant that says what it does. */
function actionWords(a: Obj): string {
  const type = String(a["$type"] ?? "?").replace(/, Gameplay\.Beyond$/, "").replace(/^Beyond\.Gameplay\.Actions\./, "");
  if (type === "SetAtbValue") return constOf(a, "_setToInitValue") === true ? "SetAtbValue (the team's SP to its initial value)" : `SetAtbValue ${String(constOf(a, "_atbValue"))} SP`;
  const detail = ["_buffId", "_cutsceneId", "_seconds", "_musicEvent", "_pause", "_eventName"].map((k) => constOf(a, k)).find((v) => v !== undefined && v !== "");
  return detail !== undefined ? `${type} ${String(detail)}` : type;
}

/** The actions from `first` on, following _nextID (a Split's _idList branches in order), each once. */
function chainFrom(byId: ReadonlyMap<number, Obj>, first: number): Obj[] {
  const out: Obj[] = [];
  const seen = new Set<number>();
  const walk = (id: number): void => {
    for (let at = id; at >= 0 && !seen.has(at); ) {
      seen.add(at);
      const a = byId.get(at);
      if (!a) return;
      out.push(a);
      for (const branch of Array.isArray(a["_idList"]) ? (a["_idList"] as number[]) : []) walk(branch);
      at = typeof a["_nextID"] === "number" ? a["_nextID"] : -1;
    }
  };
  walk(first);
  return out;
}

/**
 * The handlers of a scene's level script for battle signals (OnBattleSignal headers; `signal` given: that one only),
 * with what each cutscene they start runs on its exit; files with the same handler joined. "not listed" where
 * tables.json lists no glob for the scene, "not fetched" where it does and the files aren't there (node
 * scripts/fetch-data.ts).
 */
export function levelScriptSignals(scene: string, signal?: string, source: SourceName = "rmxlinux"): LevelScriptRead {
  const glob = levelScriptGlob(scene);
  if (!isLevelScriptListed(scene)) return { kind: "not listed", scene, glob };
  const dir = join(sourceDir(source), "Json", "LevelScriptData", scene);
  if (!existsSync(dir)) return { kind: "not fetched", scene, glob };
  const handlers = new Map<string, { signal: string; files: string[]; actions: string[]; onCutsceneExit: { cutscene: string; actions: string[] }[]; team: LevelSignalHandler["team"] }>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const json = parseJsonExact(readFileSync(join(dir, f), "utf8")) as Obj;
    const map = ((json["actionMap"] as Obj | undefined)?.["dataMap"] ?? {}) as Obj;
    const headers = (Array.isArray(map["headerList"]) ? map["headerList"] : []) as Obj[];
    const byId = new Map(((Array.isArray(map["actionList"]) ? map["actionList"] : []) as Obj[]).map((a) => [a["_ID"] as number, a]));
    const isHeader = (h: Obj, t: string) => String(h["$type"] ?? "").includes(`.${t},`);
    for (const h of headers.filter((x) => isHeader(x, "OnBattleSignal"))) {
      const id = constOf(h, "_signalId");
      if (typeof id !== "string" || (signal !== undefined && id !== signal)) continue;
      const chain = chainFrom(byId, typeof h["_nextID"] === "number" ? h["_nextID"] : -1);
      const cutscenes = chain.map((a) => constOf(a, "_cutsceneId")).filter((c): c is string => typeof c === "string" && c !== "");
      const exits = cutscenes.map((cutscene) => ({
        cutscene,
        chain: headers.filter((x) => isHeader(x, "OnCutsceneExit") && constOf(x, "_filteredCutsceneId") === cutscene).flatMap((x) => chainFrom(byId, typeof x["_nextID"] === "number" ? x["_nextID"] : -1)),
      }));
      const onCutsceneExit = exits.map((e) => ({ cutscene: e.cutscene, actions: e.chain.map(actionWords) }));
      const team = teamEffects([chain], exits.map((e) => e.chain), source, `LevelScriptData/${scene}/${f}`);
      const actions = chain.map(actionWords);
      const key = JSON.stringify([id, actions, onCutsceneExit]);
      const seen = handlers.get(key);
      if (seen) seen.files.push(f.replace(/\.json$/, ""));
      else handlers.set(key, { signal: id, files: [f.replace(/\.json$/, "")], actions, onCutsceneExit, team });
    }
  }
  return { kind: "read", scene, handlers: [...handlers.values()] };
}
