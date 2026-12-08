// A constant's value as a patch (`--set <file>:<CONST>=<value>`): the one-line declaration rewrite measure's --set,
// tried.ts `new|run --set`, at-commit.ts `--set` and with-lock.ts `--at … --set` share (round 64, the
// round-62-measure-reach report point 3: an at-commit copy with a constant set took a scratch script for its diff).
// Split from scripts/measure.ts, which imports it; setsPatchFile writes the patch of some sets at a commit, as a file
// for at-commit's patch list.
//
// Usage: a module; no entry point.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A --set entry: a constant's one-line declaration in a file, set to a value. */
export interface SetEntry {
  readonly file: string;
  readonly name: string;
  readonly value: string;
}

/** Whether a --variant entry is a --set's `<file>:<CONST>=<value>` (not an assumption's `<id>=<reading>`). */
export const isSetEntry = (x: string) => /^[^=:]+:[A-Za-z_$][\w$]*=/.test(x);

export function parseSet(x: string): SetEntry {
  const m = /^([^=:]+):([A-Za-z_$][\w$]*)=(.+)$/.exec(x);
  if (!m) throw new Error(`--set takes <file>:<CONST>=<value> (got ${x})`);
  return { file: (m[1] as string).replace(/^\.\//, ""), name: m[2] as string, value: m[3] as string };
}

/** A file's text with the --set entries on it applied (each one-line declaration `[export] const NAME[: T] = …;`, exactly one per name). */
export function applySets(file: string, text: string, sets: readonly SetEntry[]): string {
  const lines = text.split("\n");
  for (const e of sets) {
    const re = new RegExp(`^(\\s*(?:export\\s+)?const\\s+${e.name}\\s*(?::[^=]+)?=\\s*)(.*?)(;\\s*(?://.*)?)$`);
    const at = lines.flatMap((l, i) => (re.test(l) ? [i] : []));
    if (at.length !== 1) throw new Error(`--set ${file}:${e.name}: ${at.length ? `${at.length} one-line declarations of it` : `no one-line declaration \`const ${e.name} = …;\``} in ${file}`);
    const i = at[0] as number;
    const m = re.exec(lines[i] as string) as RegExpExecArray;
    lines[i] = `${m[1]}${e.value}${m[3]}`;
  }
  return lines.join("\n");
}

/** A unified diff of a file whose lines were replaced one for one (applySets): a hunk per run of changes, 3 lines of context. */
export function replacementDiff(file: string, was: string, now: string): string {
  const [a, b] = [was.split("\n"), now.split("\n")];
  // The lines a diff counts: without the empty string after a final newline.
  const n = was.endsWith("\n") ? a.length - 1 : a.length;
  const changed = a.slice(0, n).flatMap((l, i) => (l !== b[i] ? [i] : []));
  if (!changed.length) return "";
  const hunks: [number, number][] = [];
  for (const i of changed) {
    const [from, to] = [Math.max(0, i - 3), Math.min(n, i + 4)];
    const last = hunks.at(-1);
    if (last && from <= last[1]) last[1] = to;
    else hunks.push([from, to]);
  }
  const out = [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`];
  for (const [from, to] of hunks) {
    out.push(`@@ -${from + 1},${to - from} +${from + 1},${to - from} @@`);
    for (let i = from; i < to; i++) out.push(...(a[i] === b[i] ? [` ${a[i]}`] : [`-${a[i]}`, `+${b[i]}`]));
  }
  return out.join("\n") + "\n";
}

/** The files a unified diff changes (its `+++ b/…` lines). */
export const diffFiles = (diff: string) => new Set([...diff.matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1] as string));

/**
 * --set's patch: `patch` (a --patch's diff, or empty) and the constants set, each file's text read by `show` (the code
 * measured). A constant in a file the --patch changes is refused: set it in the diff itself.
 */
export function combinedPatch(patch: string, sets: readonly SetEntry[], show: (file: string) => string): string {
  const byFile = new Map<string, SetEntry[]>();
  for (const s of sets) byFile.set(s.file, [...(byFile.get(s.file) ?? []), s]);
  const touched = diffFiles(patch);
  let out = patch && !patch.endsWith("\n") ? `${patch}\n` : patch;
  for (const [file, es] of byFile) {
    if (touched.has(file)) throw new Error(`--set ${file}: the --patch changes that file too: set the constant in the diff itself`);
    const text = show(file);
    out += replacementDiff(file, text, applySets(file, text, es));
  }
  return out;
}

/** A file's text at a commit (git show <commit>:<file>); throws naming the file when the commit has none. */
export function showAt(commit: string, file: string, root = ROOT): string {
  const r = spawnSync("git", ["show", `${commit}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: 256 << 20 });
  if (r.status !== 0) throw new Error(`--set ${file}: no such file at ${commit.slice(0, 9)}`);
  return r.stdout;
}

/**
 * The patch of `--set` entries (`<file>:<CONST>=<value>`) on a commit's files, written to scratch/at-sets/<its hash>.diff
 * (the same sets on the same commit: the same file, so a copy patched with it is made once: at-commit.ts patchesHash).
 * `patches`: the other diffs the copy takes before it; a constant in a file one of them changes is refused (set it in
 * that diff), as measure's --set refuses one in its --patch's files. Returns the file's path.
 */
export function setsPatchFile(commit: string, sets: readonly string[], patches: readonly string[] = [], read: (path: string) => string = (p) => readFileSync(resolve(p), "utf8"), root = ROOT): string {
  const entries = sets.map(parseSet);
  const touched = new Set(patches.flatMap((p) => [...diffFiles(read(p))]));
  for (const e of entries) if (touched.has(e.file)) throw new Error(`--set ${e.file}:${e.name}: a --patch changes ${e.file} too: set the constant in that diff`);
  const diff = combinedPatch("", entries, (f) => showAt(commit, f, root));
  if (!diff) throw new Error(`--set ${sets.join(" ")}: every constant already has that value at ${commit.slice(0, 9)}`);
  const file = join(root, "scratch", "at-sets", `${createHash("sha256").update(`${commit}\n${diff}`).digest("hex").slice(0, 12)}.diff`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, diff);
  return file;
}
