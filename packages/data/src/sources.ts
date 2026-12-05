// Where the game tables live: the git submodules under data/, a folder per kept game version (versions.ts).

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./checkout.ts";
import { parseJsonExact } from "./json.ts";
import { activeVersion, checkoutCommit, SOURCE_REPOS, versionDataDir } from "./versions.ts";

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

export function readTable(source: SourceName, table: string): unknown {
  if (!TABLES.includes(table)) {
    throw new Error(`table ${table} isn't listed in packages/data/tables.json; add it there so it gets fetched`);
  }
  const file = join(sourceDir(source), SOURCE_DIRS[source].tables, `${table}.json`);
  return parseJsonExact(readFileSync(file, "utf8"));
}

/** The commit a source's checkout is at, for provenance. */
export function sourceCommit(source: SourceName): string {
  const dir = sourceDir(source);
  const commit = checkoutCommit(dir);
  if (commit === null) throw new Error(`can't read the commit of ${dir}`);
  return commit;
}
