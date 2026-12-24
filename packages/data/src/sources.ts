// Where the game tables live: the git submodules under data/, a folder per kept game version (versions.ts).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./checkout.ts";
import { parseJsonExact } from "./json.ts";
import { activeVersion, checkoutCommit, SOURCE_REPOS, versionCache, versionDataDir } from "./versions.ts";

export type SourceName = "rmxlinux" | "555me";

export const SOURCES: readonly SourceName[] = ["rmxlinux", "555me"];

/** The primary source; the other is the cross-check (docs/data-sources.md). */
export const PRIMARY: SourceName = "rmxlinux";

const SOURCE_DIRS: Record<SourceName, { repo: string; tables: string }> = SOURCE_REPOS;

/**
 * The data/ folder (one folder per source) of the game version the readers read now (versions.ts activeVersion: the
 * one inVersion names, else the newest), found by its pins: this checkout's data/, the main checkout's, or
 * the pins cache (docs/design/data.md#game-versions). EFSIM_DATA_DIR stands for the newest's.
 */
export function dataDir(): string {
  return versionDataDir(activeVersion());
}

/** The folder of a source's tables (TableCfg or tableCfg). */
export function tablesDir(source: SourceName): string {
  return join(sourceDir(source), SOURCE_DIRS[source].tables);
}

export function sourceDir(source: SourceName): string {
  const dir = join(dataDir(), SOURCE_DIRS[source].repo);
  if (!existsSync(join(dir, SOURCE_DIRS[source].tables))) {
    throw new Error(
      `${source} data not found at ${dir}. Run: git submodule update --init data/${SOURCE_DIRS[source].repo}`,
    );
  }
  return dir;
}

/**
 * Tables the data layer may read. Kept in packages/data/tables.json so the
 * sparse data fetch (scripts/fetch-data.sh) and the loader can't drift apart.
 */
export const DATA_FILES = JSON.parse(readFileSync(join(REPO_ROOT, "packages/data/tables.json"), "utf8")) as {
  readonly tables: readonly string[];
  /** File-name globs per folder under rmxlinux's Json/. */
  readonly json: Readonly<Record<"SkillData" | "BuffData", readonly string[]>> & { readonly LevelScriptData?: readonly string[] };
};
export const TABLES: readonly string[] = DATA_FILES.tables;

export function globToRegExp(glob: string): RegExp {
  return new RegExp("^" + glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
}

const LISTED = { SkillData: DATA_FILES.json.SkillData.map(globToRegExp), BuffData: DATA_FILES.json.BuffData.map(globToRegExp) };

/** Whether this checkout's tables.json covers a SkillData or BuffData file. */
export function isFileListed(folder: "SkillData" | "BuffData", id: string): boolean {
  return LISTED[folder].some((re) => re.test(id));
}

/**
 * The fetched files of a folder whose id starts with `prefix` and that this checkout's tables.json covers, as ids in
 * order. The data folder is every worktree's (fetch-data.ts --union adds one's globs to it), so a loader that lists it
 * reads what tables.json covers, never what happens to lie there: round 124's globs for five bosses gave every
 * worktree at once a weakness value its own tree doesn't list. tests/listed-files.test.ts holds every loader to it.
 */
export function listedFiles(folder: "SkillData" | "BuffData", prefix: string): string[] {
  const dir = join(sourceDir("rmxlinux"), "Json", folder);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".json")).map((f) => f.slice(0, -".json".length)).filter((id) => isFileListed(folder, id)).sort();
}

/** Where a SkillData or BuffData file is when this checkout's tables.json covers it and it is fetched. */
export function listedFile(folder: "SkillData" | "BuffData", id: string): string | undefined {
  if (!isFileListed(folder, id)) return undefined;
  const file = join(sourceDir("rmxlinux"), "Json", folder, `${id}.json`);
  return existsSync(file) ? file : undefined;
}

export function readTable(source: SourceName, table: string): unknown {
  if (!TABLES.includes(table)) {
    throw new Error(`table ${table} isn't listed in packages/data/tables.json; add it there so it gets fetched`);
  }
  const file = join(sourceDir(source), SOURCE_DIRS[source].tables, `${table}.json`);
  return parseJsonExact(readFileSync(file, "utf8"));
}

const tableCache = versionCache<string, unknown>();

/**
 * readTable once per process for each source and table of the active version (versionCache: two versions' tables
 * never share an entry), for a reader that runs per fight (stagereads.ts, fightcategory.ts; round 50, the
 * round-49-categories report point 2: DungeonTable parsed once per log in every suite and measure worker). The result
 * is shared: read it, never change it (the build's normalizers take readTable's own copy).
 */
export function readTableCached(source: SourceName, table: string): unknown {
  const key = `${source}\u0000${table}`;
  const tables = tableCache.get();
  if (!tables.has(key)) tables.set(key, readTable(source, table));
  return tables.get(key);
}

/** The commit a source's checkout is at, for provenance. */
export function sourceCommit(source: SourceName): string {
  const dir = sourceDir(source);
  const commit = checkoutCommit(dir);
  if (commit === null) throw new Error(`can't read the commit of ${dir}`);
  return commit;
}
