// The unaided simulation of logged fights under a code variant (round 70, the round-69-team-chains report point 1): the
// working tree as it is now (scripts/at-commit.ts pinCopy `worktree`: a snapshot commit, uncommitted changes included)
// with a diff, an edits file (scripts/edit.ts's format, made a diff over the working tree: edit.ts editsDiff) or a
// constant's value applied, in a copy under scratch/at/, removed after; there `zmdlogs unaided <args> --fresh --json`
// runs and its JSON lines (UnaidedRun, one a fight) go to stdout, the copy's progress to stderr. `zmdlogs unaided
// <fixture…> --against-patch <diff> | --against-edits <file> | --against-set <file>:<CONST>=<v>` runs it and pairs
// those runs with the plain ones (packages/logs unaidedab.ts); nothing in the tree is edited.
//
// Usage: node scripts/unaided-at.ts [--patch <diff>]… [--edits <file>]… [--set <file>:<CONST>=<value>]… [--keep] -- <zmdlogs unaided args…>
//   --patch   a diff over the working tree (repeatable, applied in order)
//   --edits   an edits file (scripts/edit.ts), made a diff over the working tree first (repeatable, after the diffs)
//   --set     a constant's one-line declaration set to a value (set-constants.ts; after the diffs)
//   --keep    leave the copy (its directory on stderr) instead of removing it
// The args after `--` go to `zmdlogs unaided` as given (fixtures, --assume, --holds, --strict); --fresh and --json are
// added. Development logs only, as `zmdlogs unaided` reads them.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pinCopy, removeAtCommit } from "./at-commit.ts";
import { editsDiff } from "./edit.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The options before `--`: the diffs, the edits files, the constants and --keep; the args after it. */
export function parseArgs(argv: readonly string[]): { readonly patches: string[]; readonly edits: string[]; readonly sets: string[]; readonly keep: boolean; readonly rest: string[] } {
  const sep = argv.indexOf("--");
  if (sep < 0) throw new Error("unaided-at: the zmdlogs unaided args go after `--` (fixtures at least)");
  const own = argv.slice(0, sep);
  const out = { patches: [] as string[], edits: [] as string[], sets: [] as string[], keep: false, rest: argv.slice(sep + 1) };
  for (let i = 0; i < own.length; i++) {
    const a = own[i] as string;
    if (a === "--keep") {
      out.keep = true;
      continue;
    }
    const list = a === "--patch" ? out.patches : a === "--edits" ? out.edits : a === "--set" ? out.sets : undefined;
    const v = own[i + 1];
    if (!list) throw new Error(`unaided-at: unknown option ${a}`);
    if (v === undefined || v.startsWith("--")) throw new Error(`unaided-at: ${a} takes a value`);
    list.push(v);
    i++;
  }
  if (!out.patches.length && !out.edits.length && !out.sets.length) throw new Error("unaided-at: a variant needs --patch, --edits or --set");
  if (!out.rest.length) throw new Error("unaided-at: no zmdlogs unaided args after `--`");
  return out;
}

/** An edits file as a diff over the working tree, written under scratch/unaided-at/ (its path). */
function editsPatch(file: string): string {
  if (!existsSync(resolve(file))) throw new Error(`unaided-at --edits ${file}: no such file`);
  const r = editsDiff(readFileSync(resolve(file), "utf8"), (p) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : undefined));
  if (r.errors.length) throw new Error(`unaided-at --edits ${file}: ${r.errors.join("; ")}`);
  if (!r.diff) throw new Error(`unaided-at --edits ${file}: its edits change nothing in the working tree`);
  const dir = join(ROOT, "scratch", "unaided-at");
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `${process.pid}-${basename(file).replace(/\.[^.]*$/, "")}.diff`);
  writeFileSync(out, r.diff);
  return out;
}

function main(argv: readonly string[]): number {
  const o = parseArgs(argv);
  const patches = [...o.patches.map((p) => resolve(p)), ...o.edits.map(editsPatch)];
  for (const p of patches) if (!existsSync(p)) throw new Error(`unaided-at --patch ${p}: no such file`);
  const copy = pinCopy("worktree", patches, "unaided", 0, ROOT, o.sets);
  for (const l of copy.lines) process.stderr.write(`unaided-at: ${l}\n`);
  try {
    const r = spawnSync(process.execPath, [join(copy.dir, "packages", "cli", "src", "main.ts"), "zmdlogs", "unaided", ...o.rest, "--fresh", "--json"], { cwd: copy.dir, env: youngGenerationEnv(process.env), encoding: "utf8", maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "inherit"] });
    if (r.status !== 0) throw new Error(`unaided-at: zmdlogs unaided failed in ${relative(ROOT, copy.dir)} (exit ${r.status})`);
    process.stdout.write(r.stdout);
  } finally {
    if (o.keep) process.stderr.write(`unaided-at: the copy kept: ${relative(ROOT, copy.dir)} (node scripts/at-commit.ts --remove ${relative(ROOT, copy.dir)})\n`);
    else removeAtCommit(copy.dir);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    process.exitCode = 1;
  }
}
