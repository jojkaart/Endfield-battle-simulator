// What a command wrote in its at-commit copy, brought back to the checkout before the copy is removed.
//
// `with-lock --at` runs a command in a copy under scratch/at/, its relative paths the copy's, and removed the copy with
// whatever the command had written there (round 84, the round-81-c-search-speed report point 4: a census's `--out
// scratch/census-1.json` lost after its run; the round-74-d-si-rossi report point 3: scripts/probes/README.md's own
// `--rows scratch/census.jsonl` command). Now the files under the copy's scratch/ that the command made or changed, and
// the other files its words name, move back:
//   - a scratch/ file goes to the same path when nothing is there, or when the file there is the one that was copied in
//     at queue time, unchanged since (what the command would have overwritten had it run here);
//   - any other goes to scratch/from-copy/<the copy's name>/<path>: a file made here meanwhile, or a tracked one (the
//     copy's may be another commit's), is never overwritten.
// scratch/at/ (copies of a copy) and the run states (runstate.ts RUNS_FOLDER) stay behind.
//
// Usage: a library (scripts/with-lock.ts); no command of its own.

import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { RUNS_FOLDER } from "./runstate.ts";

/** Folders of a copy's scratch/ that are the tools' own (never runstate.ts RUNS_DIR: under vitest, a temporary folder). */
const LEFT = new Set(["scratch/at", RUNS_FOLDER]);

/** A file's identity by size and modification time; undefined where there is no file. */
function stamp(file: string): string | undefined {
  try {
    const s = statSync(file);
    return s.isFile() ? `${s.size} ${s.mtimeMs}` : undefined;
  } catch {
    return undefined;
  }
}

/** The files under `dir`/`rel`, as paths from `dir`. */
function filesUnder(dir: string, rel: string): string[] {
  if (LEFT.has(rel) || !existsSync(join(dir, rel))) return [];
  return readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const p = `${rel}/${e.name}`;
    return e.isDirectory() ? filesUnder(dir, p) : e.isFile() ? [p] : [];
  });
}

/** A command's words that may be paths, read from `cwd`: an option's `=value`, both files of `efsim rules`' `<scenario>:<rules>`. */
export function pathWords(argv: readonly string[], cwd: string): string[] {
  return argv.flatMap((arg) => {
    const value = arg.startsWith("-") ? (arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : "") : arg;
    if (!value || value.includes("://")) return [];
    const [first = "", ...rest] = value.split(":");
    // `<ref>:<path>` stays one word: a ref is no file.
    return rest.length && stamp(resolve(cwd, first)) !== undefined ? [first, ...rest] : [value];
  });
}

/** The relative paths a command's words name, inside the copy. */
export function namedPaths(argv: readonly string[], dir: string): string[] {
  return pathWords(argv, dir).flatMap((value) => {
    if (isAbsolute(value)) return [];
    const rel = relative(dir, resolve(dir, value));
    return rel && !rel.startsWith("..") ? [rel] : [];
  });
}

/** The copy's files before the command runs (scratch/ and the paths it names), and the checkout's at the same paths. */
export interface CopyState {
  readonly named: readonly string[];
  readonly copy: ReadonlyMap<string, string>;
  readonly checkout: ReadonlyMap<string, string>;
}

const copyFiles = (dir: string, named: readonly string[]) => new Set([...filesUnder(dir, "scratch"), ...named.filter((p) => stamp(join(dir, p)) !== undefined)]);

/**
 * The state bringBack compares with, taken once the command's inputs are in the copy. Makes the folders the command's
 * scratch/ paths need: an output's folder that is here isn't in the copy, and the command would fail to write there.
 */
export function copyState(argv: readonly string[], dir: string, root: string): CopyState {
  const named = namedPaths(argv, dir);
  for (const p of named) if (p.startsWith("scratch/") && existsSync(join(root, dirname(p))) && statSync(join(root, dirname(p))).isDirectory()) mkdirSync(join(dir, dirname(p)), { recursive: true });
  const copy = new Map<string, string>();
  const checkout = new Map<string, string>();
  for (const p of copyFiles(dir, named)) {
    copy.set(p, stamp(join(dir, p)) as string);
    const here = stamp(join(root, p));
    if (here !== undefined) checkout.set(p, here);
  }
  return { named, copy, checkout };
}

const move = (from: string, to: string) => {
  mkdirSync(dirname(to), { recursive: true });
  try {
    renameSync(from, to);
  } catch {
    copyFileSync(from, to);
    rmSync(from, { force: true });
  }
};

/** Moves what the command wrote back to the checkout (the header's rules): each file's path from the copy, and where it went. */
export function bringBack(before: CopyState, dir: string, root: string): { readonly path: string; readonly to: string }[] {
  if (!existsSync(dir)) return [];
  const out: { path: string; to: string }[] = [];
  for (const path of copyFiles(dir, before.named)) {
    if (stamp(join(dir, path)) === before.copy.get(path)) continue;
    const here = stamp(join(root, path));
    const same = path.startsWith("scratch/") && path !== "scratch/README.md" && (here === undefined ? !existsSync(join(root, path)) : before.copy.has(path) && here === before.checkout.get(path));
    const to = same ? path : `scratch/from-copy/${basename(dir)}/${path}`;
    move(join(dir, path), join(root, to));
    out.push({ path, to });
  }
  return out;
}

/** What to say of the files brought back, `max` of each kind named. */
export function bringBackLines(files: readonly { readonly path: string; readonly to: string }[], max = 6): string[] {
  const list = (words: readonly string[]) => `${words.slice(0, max).join(", ")}${words.length > max ? ` and ${words.length - max} more` : ""}`;
  const same = files.filter((f) => f.to === f.path);
  const aside = files.filter((f) => f.to !== f.path);
  return [
    ...(same.length ? [`the command's output, brought back from the copy: ${list(same.map((f) => f.to))}`] : []),
    ...(aside.length ? [`the command's output kept apart (a tracked file, or one here that isn't what was copied in): ${list(aside.map((f) => f.to))}`] : []),
  ];
}
