// Where a command spends its CPU time: one efsim command or script run under `node --cpu-prof`, its profiles read as
// self and inclusive time per function (round 56, the round-55-rule-driver report point 2: a speed task profiled `efsim
// rules` by hand and rebuilt a .cpuprofile reader in scratch/, inclusive time counted wrong through recursion several
// times; scratch/ goes with the worktree). Inclusive time counts a function once per sampled stack, so a recursive one
// (earliestStart → earliestStart) isn't counted twice. A command with workers writes a profile per thread: they are read
// together (each one's total is printed).
//
// The run goes through the test lock as a single-threaded job (scripts/with-lock.ts --kind single: comparable timings,
// nobody's tests slowed), in the background mode for a long command; the profiles stay under scratch/profile/<time>/.
//
// Usage: node scripts/profile.ts [--top <n>] [--children <function>[:<depth>]] [--base <ref> [--fresh | --base-from <dir>]] [--no-lock] -- <command…>
//          <command…>: efsim's arguments (`rules examples/x.scenario.json x.rules.json`), or a script and its arguments
//          (`scripts/probes/x.ts …`, any .ts/.js file); the cwd is this checkout for both trees
//          --top <n>        how many functions each table lists (default 25)
//          --children <f>[:<d>]  where the time under function f goes: its callees' chains d deep (default 1), from its
//                           outermost call on each stack
//          --base <ref>     the same command at that commit's code too (scripts/at-commit.ts: scratch/at/<hash>), then
//                           both trees' inclusive seconds per function side by side (by name and file, lines aside):
//                           did a change remove the cost or move it? The base's profiles are kept: a later --base of
//                           the same commit's tree and the same command reads them, nothing run ("the base from
//                           scratch/profile/<time>/base"; round 58, the round-57-speed report point 2: the base was
//                           profiled again at every call, 10 min for `gear --rules`, beside a bench)
//          --fresh          (with --base) profile the base again even when a kept one fits
//          --base-from <dir>  (with --base) read the base's profiles from that folder (a scratch/profile/<time>/base)
//          --no-lock        run without the test lock (a quick command; the timings then carry the machine's load)
//        node scripts/profile.ts --read <file.cpuprofile|dir> [--top <n>] [--children <f>[:<d>]]
//          read profiles made earlier (node --cpu-prof), nothing run
// scripts/lead-files.ts --profile <file|dir> names the source files of a profile's top functions (a speed brief's files).

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atCommit, atDir } from "./at-commit.ts";
import { runLockedAsync } from "./testlock.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** The part of a V8 .cpuprofile read here. */
export interface CpuProfile {
  readonly nodes: readonly { readonly id: number; readonly callFrame: { readonly functionName: string; readonly url: string; readonly lineNumber: number }; readonly children?: readonly number[] }[];
  readonly samples: readonly number[];
  readonly timeDeltas: readonly number[];
}

/** One function's time: its name, its file (repository-relative where it is one of a checkout's, else the url) and line. */
export interface ProfileEntry {
  readonly name: string;
  readonly file: string;
  readonly line: number;
  readonly ms: number;
}

/** A profile set's summary: the sampled total, and per function its self and inclusive time (descending). */
export interface ProfileSummary {
  readonly totalMs: number;
  readonly self: readonly ProfileEntry[];
  readonly inclusive: readonly ProfileEntry[];
}

/**
 * A url's file as a repository path: `file:///…/packages/engine/src/x.ts` → `packages/engine/src/x.ts` (any checkout's:
 * this one, a worktree, an at-commit copy), else the url (node internals, node_modules) or "(native)".
 */
export function fileOfUrl(url: string): string {
  if (!url) return "(native)";
  const path = url.replace(/^file:\/\//, "");
  const m = /\/((?:packages|scripts|tests)\/.*)$/.exec(path);
  return m && !path.includes("/node_modules/") ? (m[1] as string) : path;
}

/** Each sample's stack, leaf first, with its time (ms). */
function* stacks(p: CpuProfile): Generator<{ readonly stack: readonly CpuProfile["nodes"][number][]; readonly ms: number }> {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  for (let i = 0; i < p.samples.length; i++) {
    const stack: CpuProfile["nodes"][number][] = [];
    let id: number | undefined = p.samples[i];
    while (id !== undefined) {
      const n = byId.get(id);
      if (!n) break;
      stack.push(n);
      id = parent.get(id);
    }
    yield { stack, ms: (p.timeDeltas[i] ?? 0) / 1000 };
  }
}

const IDLE = new Set(["(idle)", "(program)", "(garbage collector)", "(root)"]);
const keyOf = (n: CpuProfile["nodes"][number]) => `${n.callFrame.functionName || "(anonymous)"}\0${fileOfUrl(n.callFrame.url)}\0${n.callFrame.lineNumber + 1}`;
const entryOf = (k: string, ms: number): ProfileEntry => {
  const [name, file, line] = k.split("\0") as [string, string, string];
  return { name, file, line: Number(line), ms };
};

/** Self and inclusive time per function over profiles (inclusive once per stack: recursion counts once). */
export function summarize(profiles: readonly CpuProfile[]): ProfileSummary {
  const self = new Map<string, number>();
  const incl = new Map<string, number>();
  let total = 0;
  for (const p of profiles)
    for (const { stack, ms } of stacks(p)) {
      total += ms;
      const leaf = stack[0];
      if (leaf) self.set(keyOf(leaf), (self.get(keyOf(leaf)) ?? 0) + ms);
      const seen = new Set<string>();
      for (const n of stack) {
        const k = keyOf(n);
        if (seen.has(k) || IDLE.has(n.callFrame.functionName)) continue;
        seen.add(k);
        incl.set(k, (incl.get(k) ?? 0) + ms);
      }
    }
  const sorted = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).map(([k, ms]) => entryOf(k, ms));
  return { totalMs: total, self: sorted(self), inclusive: sorted(incl) };
}

/**
 * Where the time under a function goes: per chain of its callees `depth` deep below its outermost call on each stack
 * ("(self)" for its own time), descending; and the time under it in all.
 */
export function childrenOf(profiles: readonly CpuProfile[], fn: string, depth = 1): { readonly totalMs: number; readonly chains: readonly { readonly chain: string; readonly ms: number }[] } {
  const m = new Map<string, number>();
  let total = 0;
  for (const p of profiles)
    for (const { stack, ms } of stacks(p)) {
      let at = -1;
      for (let j = stack.length - 1; j >= 0; j--)
        if (stack[j]?.callFrame.functionName === fn) {
          at = j;
          break;
        }
      if (at < 0) continue;
      total += ms;
      const path: string[] = [];
      for (let j = at - 1; j >= Math.max(0, at - depth); j--) {
        const n = stack[j] as CpuProfile["nodes"][number];
        path.push(`${n.callFrame.functionName || "(anonymous)"} ${fileOfUrl(n.callFrame.url).replace(/.*\//, "")}:${n.callFrame.lineNumber + 1}`);
      }
      const k = path.length ? path.join(" > ") : "(self)";
      m.set(k, (m.get(k) ?? 0) + ms);
    }
  return { totalMs: total, chains: [...m].sort((a, b) => b[1] - a[1]).map(([chain, ms]) => ({ chain, ms })) };
}

const secs = (ms: number) => (ms / 1000).toFixed(2).padStart(8);
const share = (ms: number, total: number) => `${total > 0 ? ((100 * ms) / total).toFixed(1) : "0.0"}%`.padStart(6);
const where = (e: ProfileEntry) => `${e.name} ${e.file}:${e.line}`;

/** The self and inclusive tables (and the children's, when asked). */
export function summaryLines(s: ProfileSummary, top: number, label = ""): string[] {
  const head = (t: string) => `${t}${label ? ` (${label})` : ""}, of ${(s.totalMs / 1000).toFixed(2)} s sampled:`;
  return [head("Self time"), ...s.self.slice(0, top).map((e) => `${secs(e.ms)} s ${share(e.ms, s.totalMs)}  ${where(e)}`), "", head("Inclusive time (once per stack)"), ...s.inclusive.slice(0, top).map((e) => `${secs(e.ms)} s ${share(e.ms, s.totalMs)}  ${where(e)}`)];
}

/**
 * Two trees' inclusive time per function side by side (by name and file: line numbers move between commits), the
 * functions of either tree's top `top`, by the larger of the two; and both totals.
 */
export function compareLines(tree: ProfileSummary, base: ProfileSummary, top: number, baseLabel: string): string[] {
  const k = (e: ProfileEntry) => `${e.name}\0${e.file}`;
  const sum = (s: ProfileSummary) => {
    const m = new Map<string, number>();
    for (const e of s.inclusive) m.set(k(e), Math.max(m.get(k(e)) ?? 0, e.ms));
    return m;
  };
  const [a, b] = [sum(tree), sum(base)];
  const keys = [...new Set([...tree.inclusive.slice(0, top).map(k), ...base.inclusive.slice(0, top).map(k)])].sort((x, y) => Math.max(a.get(y) ?? 0, b.get(y) ?? 0) - Math.max(a.get(x) ?? 0, b.get(x) ?? 0));
  return [
    `Inclusive time, this tree against ${baseLabel} (s; by function and file): tree ${(tree.totalMs / 1000).toFixed(2)}, ${baseLabel} ${(base.totalMs / 1000).toFixed(2)} sampled`,
    `  ${"tree".padStart(8)}  ${"base".padStart(8)}  ${"change".padStart(8)}  function`,
    ...keys.map((x) => {
      const [ta, tb] = [a.get(x) ?? 0, b.get(x) ?? 0];
      const [name, file] = x.split("\0");
      return `  ${secs(ta)}  ${secs(tb)}  ${(ta - tb >= 0 ? "+" : "") + ((ta - tb) / 1000).toFixed(2).padStart(7)}  ${name} ${file}`;
    }),
  ];
}

/** The .cpuprofile files of a file or a folder (recursively). */
export function profileFiles(path: string): string[] {
  if (!existsSync(path)) throw new Error(`profile: no ${path}`);
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap((f) => (statSync(join(path, f)).isDirectory() ? profileFiles(join(path, f)) : f.endsWith(".cpuprofile") ? [join(path, f)] : []));
}

export const readProfile = (file: string): CpuProfile => JSON.parse(readFileSync(file, "utf8")) as CpuProfile;

/** The command to profile: a script's path (.ts/.js) as it is, else efsim's arguments, from `root`'s checkout. */
export function commandOf(words: readonly string[], root: string): string[] {
  const first = words[0] ?? "";
  if (/\.(ts|js|mjs)$/.test(first)) return [resolve(root, first), ...words.slice(1)];
  return [join(root, "packages/cli/src/main.ts"), ...words];
}

/** The file in a base profile's folder that keeps its key (baseKey). */
export const BASE_KEY_FILE = "efsim-base-key";

/** A base profile's key: the base commit's tree (a commit of the same code, the same key) and the command's words. */
export function baseKey(tree: string, words: readonly string[]): string {
  return createHash("sha256").update(tree).update("\0").update(words.join("\0")).digest("hex").slice(0, 16);
}

/** The newest kept base folder (`<profiles>/<time>/base`) whose key file holds `key` and which has profiles, or undefined. */
export function keptBase(profiles: string, key: string): string | undefined {
  if (!existsSync(profiles)) return undefined;
  for (const stamp of readdirSync(profiles).sort().reverse()) {
    const dir = join(profiles, stamp, "base");
    const file = join(dir, BASE_KEY_FILE);
    if (!existsSync(file) || readFileSync(file, "utf8").trim() !== key) continue;
    try {
      if (profileFiles(dir).length) return dir;
    } catch {
      // gone meanwhile
    }
  }
  return undefined;
}

async function profileRun(words: readonly string[], root: string, out: string, lock: boolean, label: string): Promise<CpuProfile[]> {
  mkdirSync(out, { recursive: true });
  const cmd = [process.execPath, "--cpu-prof", `--cpu-prof-dir=${out}`, ...commandOf(words, root)];
  process.stderr.write(`profile: ${label}: ${cmd.slice(3).map((w) => relative(ROOT, w) || w).join(" ")}\n`);
  const status = lock ? await runLockedAsync(cmd, { kind: "single", who: "profile", label: "profile", cwd: ROOT }) : (spawnSync(cmd[0] as string, cmd.slice(1), { cwd: ROOT, stdio: "inherit" }).status ?? 1);
  if (status !== 0) process.stderr.write(`profile: ${label}: the command exited ${status} (its profile is read all the same)\n`);
  const files = profileFiles(out);
  if (!files.length) throw new Error(`profile: ${label}: no profile written under ${relative(ROOT, out)}`);
  return files.map(readProfile);
}

function parseChildren(v: string | undefined): { fn: string; depth: number } | undefined {
  if (v === undefined) return undefined;
  const [fn, d] = v.split(":");
  return { fn: fn as string, depth: d === undefined ? 1 : Number(d) };
}

function childLines(profiles: readonly CpuProfile[], c: { fn: string; depth: number }, top: number): string[] {
  const r = childrenOf(profiles, c.fn, c.depth);
  return [`Under ${c.fn} (${(r.totalMs / 1000).toFixed(2)} s, its callees ${c.depth} deep):`, ...r.chains.slice(0, top).map((x) => `${secs(x.ms)} s ${share(x.ms, r.totalMs)}  ${x.chain}`)];
}

async function main(argv: string[]): Promise<number> {
  const sep = argv.indexOf("--");
  const opts = sep >= 0 ? argv.slice(0, sep) : argv;
  const words = sep >= 0 ? argv.slice(sep + 1) : [];
  const opt = (name: string) => {
    const i = opts.indexOf(name);
    return i >= 0 ? opts[i + 1] : undefined;
  };
  const top = Number(opt("--top") ?? 25);
  const children = parseChildren(opt("--children"));
  const read = opt("--read");
  if (read !== undefined) {
    const files = profileFiles(read);
    const profiles = files.map(readProfile);
    const lines = [...summaryLines(summarize(profiles), top, `${files.length} profile(s)`), ...(children ? ["", ...childLines(profiles, children, top)] : [])];
    process.stdout.write(lines.join("\n") + "\n");
    return 0;
  }
  if (!words.length) {
    process.stderr.write("usage: node scripts/profile.ts [--top n] [--children f[:d]] [--base <ref> [--fresh | --base-from <dir>]] [--no-lock] -- <efsim args | script args> | --read <file|dir> (--help)\n");
    return 2;
  }
  const lock = !opts.includes("--no-lock");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const dir = join(ROOT, "scratch", "profile", stamp);
  const tree = await profileRun(words, ROOT, join(dir, "tree"), lock, "this tree");
  const s = summarize(tree);
  const lines = [...summaryLines(s, top, `this tree, ${tree.length} profile(s) in ${relative(ROOT, join(dir, "tree"))}`), ...(children ? ["", ...childLines(tree, children, top)] : [])];
  const base = opt("--base");
  if (base !== undefined) {
    const short = spawnSync("git", ["rev-parse", "--short=9", "--verify", `${base}^{commit}`], { cwd: ROOT, encoding: "utf8" });
    if (short.status !== 0) throw new Error(`profile: --base ${base}: not a commit`);
    const treeHash = spawnSync("git", ["rev-parse", "--verify", `${base}^{tree}`], { cwd: ROOT, encoding: "utf8" }).stdout.trim();
    const key = baseKey(treeHash, words);
    const from = opt("--base-from") ?? (opts.includes("--fresh") ? undefined : keptBase(join(ROOT, "scratch", "profile"), key));
    let b: CpuProfile[];
    if (from !== undefined) {
      b = profileFiles(from).map(readProfile);
      process.stderr.write(`profile: ${base}: the base from ${relative(ROOT, from) || from} (kept; --fresh profiles it again)\n`);
    } else {
      const at = atDir(short.stdout.trim());
      atCommit(base, at);
      b = await profileRun(words, at, join(dir, "base"), lock, `${base} (${relative(ROOT, at)})`);
      writeFileSync(join(dir, "base", BASE_KEY_FILE), key + "\n");
    }
    const sb = summarize(b);
    lines.push("", ...compareLines(s, sb, top, base), ...(children ? ["", ...childLines(b, children, top).map((l, i) => (i ? l : l.replace(/:$/, ` at ${base}:`)))] : []));
  }
  process.stdout.write(lines.join("\n") + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // --help before `--` only: after it, the words are the profiled command's.
  const sep = process.argv.indexOf("--");
  if (printHelp(process.argv.slice(2, sep < 0 ? undefined : sep), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then(
    (c) => (process.exitCode = c),
    (e: unknown) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}
