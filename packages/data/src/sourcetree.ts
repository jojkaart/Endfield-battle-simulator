// The data sources' whole trees, fetched or not (round 35, the round-37-stage report point 1: `efsim gamedata enemy`
// said "0 file(s) with "bigents" in their name" where the source holds dozens of the boss's BuffData files, not
// fetched; only scripts/data-ls.ts, out of the CLI's reach, could tell). A source checkout is blob-filtered and
// sparse, but holds its commit's whole tree, so `git ls-tree` answers offline; a file not on disk is in the source but
// not fetched, and the glob that fetches it goes into packages/data/tables.json (data/README.md "Adding a table").
// scripts/data-ls.ts lists them by hand; the CLI's `gamedata enemy` counts them.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { sourceDir, type SourceName } from "./sources.ts";

/** Whether a path matches a pattern: a glob with `*` against the whole path, else a case-insensitive substring. */
export function pathMatches(path: string, pattern: string): boolean {
  if (!pattern.includes("*")) return path.toLowerCase().includes(pattern.toLowerCase());
  const re = new RegExp(`^${pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`, "i");
  return re.test(path);
}

/** The tables.json glob that would fetch a file: its folder and its name up to the first digit run's end (`Json/BuffData/buff_tower_023*`). */
export function fetchGlob(path: string): string {
  const at = path.lastIndexOf("/");
  const [dir, name] = [path.slice(0, at + 1), path.slice(at + 1)];
  const m = /^\D*\d+/.exec(name);
  return `${dir}${m ? m[0] : name.replace(/\.[^.]+$/, "")}*`;
}

/** Every file path of a checkout's HEAD tree (git ls-tree; works on a blob-filtered sparse checkout), or null. */
export function treeFiles(dir: string): string[] | null {
  const r = spawnSync("git", ["ls-tree", "-r", "--name-only", "HEAD"], { cwd: dir, encoding: "utf8", maxBuffer: 512 << 20 });
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean) : null;
}

/** A source checkout's files in the folders given whose name holds `part` (case-insensitive), split by fetched or not. */
export interface SourceFiles {
  readonly fetched: readonly string[];
  readonly unfetched: readonly string[];
  /** The tables.json globs that would fetch the unfetched ones (fetchGlob), each once. */
  readonly globs: readonly string[];
}

/**
 * The files of a source (the data in use: sourceDir) under `folders` whose file name holds `part`, fetched or not; null
 * where the checkout has no git tree (an export without its history).
 */
export function sourceFilesNamed(part: string, folders: readonly string[] = ["Json/BuffData/", "Json/SkillData/"], source: SourceName = "rmxlinux", dir = sourceDir(source)): SourceFiles | null {
  const files = treeFiles(dir);
  if (!files) return null;
  const hits = files.filter((f) => folders.some((d) => f.startsWith(d)) && pathMatches(f.slice(f.lastIndexOf("/") + 1), part));
  const unfetched = hits.filter((f) => !existsSync(join(dir, f)));
  return { fetched: hits.filter((f) => existsSync(join(dir, f))), unfetched, globs: [...new Set(unfetched.map(fetchGlob))] };
}
