// What the speed probes share (round 84, the round-81-a-buffs-per-hit report point 2 and the round-81-b-compiled-kits
// report point 1: spreads.ts, buff-scans.ts and kit-walk.ts each held a copy of about 150 lines): one efsim command run
// in a child process whose engine sources a loader hook rewrites, its counters printed at its exit, and the k× bound.
//
// A question "what does X cost a run" is answered by making X k more times in place and reading the CPU it adds: a cost
// spread over many sites never shows as one line of a profile (round 79). For a named function no probe is needed:
// scripts/probes/speed/repeat-bound.ts. A probe that needs its own counters is a mode, a hook and a report:
//
//   if (printHelp(probeMode() ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);
//   if (probeMode()) { countCalls(TARGETS, …) or install(editsHook("x", EDITS)); atExit(() => counters); }
//   else if (…the entry guard) main();   // reads commandArgs(), prints from measured<T>(import.meta.url, "count", args)
//
// The probe is loaded in the measured process before the engine (`--import`), so it imports nothing of @efsim/*: that
// would load the engine before the hook. A pool's worker threads count apart: pass `--workers 1` to a rules command.
//
// Usage: a library of the probes in this folder; no command of its own (this text is its --help).
import { spawnSync } from "node:child_process";
import { register } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pairedRatio, pairWords } from "../../bench-noise.ts";
import { printHelp } from "../../usage.ts";
import { youngGenerationEnv } from "../../young-generation.ts";

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) printHelp(["--help"], import.meta.url);

const MODE = "EFSIM_SPEED_PROBE_MODE";
const LINE = "EFSIM-SPEED-PROBE ";

/** In the measured process, the mode its probe gave it; undefined in the probe's own. */
export const probeMode = (): string | undefined => process.env[MODE] || undefined;

/** Registers a loader hook's source (editsHook, wrapHook or a probe's own `load`) in the measured process. */
export function install(hookSource: string): void {
  register(`data:text/javascript,${encodeURIComponent(hookSource)}`);
}

/** Prints the probe's counters at the measured process's exit, with its CPU seconds (measured reads them). */
export function atExit(payload: () => object): void {
  process.on("exit", () => {
    const c = process.cpuUsage();
    process.stderr.write(`${LINE}${JSON.stringify({ ...payload(), cpu: (c.user + c.system) / 1e6 })}\n`);
  });
}

/** Runs an efsim command once in a process that loads `probe` (its import.meta.url) first in `mode`; atExit's payload. */
export function measured<T extends object>(probe: string, mode: string, args: readonly string[], flags: readonly string[] = []): T & { readonly cpu: number } {
  const r = spawnSync(process.execPath, [...flags, "--import", fileURLToPath(probe), "packages/cli/src/main.ts", ...args], { env: { ...youngGenerationEnv(process.env), [MODE]: mode }, encoding: "utf8", maxBuffer: 1 << 30 });
  const line = r.stderr.split("\n").find((l) => l.startsWith(LINE));
  if (r.status !== 0 || !line) throw new Error(`the command failed (exit ${r.status}): ${r.stderr.slice(-800)}`);
  return JSON.parse(line.slice(LINE.length)) as T & { cpu: number };
}

/** A probe's command line: its own options before `--`, the efsim command after. */
export function commandArgs(argv = process.argv.slice(2)): { readonly own: string[]; readonly command: string[] } {
  const dash = argv.indexOf("--");
  if (dash < 0) throw new Error("usage: the efsim command after `--` (see --help)");
  return { own: argv.slice(0, dash), command: argv.slice(dash + 1) };
}

/** A `load` hook's start and end: `body` rewrites `source` (TypeScript) of the file at repository path `file`. */
const loadHook = (consts: string, body: string) => `${consts}
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  const at = url.lastIndexOf("/packages/");
  if (!url.startsWith("file:") || at < 0) return r;
  const file = url.slice(at + 1);
  let source = typeof r.source === "string" ? r.source : Buffer.from(r.source ?? "").toString("utf8");
${body}
  return { ...r, source };
}`;

/** The hook of exact text replacements per repository path, each of whose old texts must occur once (a moved line fails the run, never counts nothing). */
export function editsHook(who: string, edits: Readonly<Record<string, readonly (readonly [string, string])[]>>): string {
  return loadHook(
    `const EDITS = ${JSON.stringify(edits)};`,
    `  for (const [from, to] of EDITS[file] ?? []) {
    if (source.split(from).length !== 2) throw new Error(${JSON.stringify(who)} + ": " + file + " hasn't exactly one " + JSON.stringify(from.slice(0, 80)));
    source = source.replace(from, () => to);
  }`,
  );
}

/** A function to wrap: its file's repository path and its name (a top-level `function` declaration). */
export type Target = readonly [file: string, name: string];

/** The wrapper every wrapped call goes through (globalThis.__efsimWrap): the function's name, itself, its arguments. */
export type Wrap = (name: string, f: (...a: unknown[]) => unknown, a: unknown[]) => unknown;

/** The hook that renames each target `f` to `__wrapped_f` and puts a wrapper in its place, exported as `f` was. */
export function wrapHook(who: string, targets: readonly Target[]): string {
  return loadHook(
    `const TARGETS = ${JSON.stringify(targets)};`,
    String.raw`  for (const [, name] of TARGETS.filter(([f]) => f === file)) {
    const re = new RegExp("(^|\\n)(export )?function " + name + "(?=[(<])");
    const m = re.exec(source);
    if (!m) throw new Error(${JSON.stringify(who)} + ": no function " + name + " in " + file);
    source = source.replace(re, () => m[1] + "function __wrapped_" + name);
    source += "\n" + (m[2] ?? "") + "function " + name + "(...a) { return globalThis.__efsimWrap(" + JSON.stringify(name) + ", __wrapped_" + name + ", a); }\n";
  }`,
  );
}

function wrapWith(who: string, targets: readonly Target[], wrap: Wrap): void {
  (globalThis as unknown as { __efsimWrap: Wrap }).__efsimWrap = wrap;
  install(wrapHook(who, targets));
}

/** A wrapped function's calls: all, and the outermost (inside no other wrapped one). */
export interface Calls {
  all: number;
  outer: number;
}

/**
 * Counts the targets' calls into the map it returns, `onCall` seeing each one's arguments. A `beside` target is
 * counted and makes no call below it an inner one (landHit, a census's per-landing denominator).
 */
export function countCalls(who: string, targets: readonly Target[], beside: readonly Target[] = [], onCall?: (name: string, a: readonly unknown[]) => void): Map<string, Calls> {
  const calls = new Map<string, Calls>();
  const apart = new Set(beside.map(([, n]) => n));
  let depth = 0;
  wrapWith(who, [...targets, ...beside], (name, f, a) => {
    let c = calls.get(name);
    if (!c) calls.set(name, (c = { all: 0, outer: 0 }));
    c.all++;
    if (depth === 0) c.outer++;
    onCall?.(name, a);
    if (apart.has(name)) return f(...a);
    depth++;
    try {
      return f(...a);
    } finally {
      depth--;
    }
  });
  return calls;
}

/** Makes each outermost call of the targets `k` more times after its own; the count of repeated calls. Pure functions only. */
export function repeatCalls(who: string, targets: readonly Target[], k: number): { repeated: number } {
  const out = { repeated: 0 };
  let depth = 0;
  wrapWith(who, targets, (_name, f, a) => {
    if (depth > 0) return f(...a);
    depth++;
    try {
      const value = f(...a);
      for (let i = 0; i < k; i++) f(...a);
      if (k > 0) out.repeated++;
      return value;
    } finally {
      depth--;
    }
  });
  return out;
}

const mean = (a: readonly number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** The k× bound's two lines: the CPU of each side's runs, and what the thing made k more times costs the run, with its 95% interval over the pairs. */
export function boundLines(plain: readonly number[], added: readonly number[], repeat: number, words: { readonly what: string; readonly head: string }): string[] {
  const s = (a: readonly number[]) => a.map((v) => v.toFixed(2)).join(", ");
  const cost = (mean(added) - mean(plain)) / repeat;
  const p = pairedRatio(plain, added);
  const share = (r: number) => `${((100 * (r - 1)) / repeat).toFixed(1)}%`;
  return [
    `${words.head.replace("{plain}", s(plain)).replace("{added}", s(added))}`,
    `${words.what} cost the run about ${cost.toFixed(3)} s (${((100 * cost) / mean(plain)).toFixed(1)}% of ${mean(plain).toFixed(2)} s)${p.interval ? `; 95% ${share(p.interval[0])} to ${share(p.interval[1])} (${pairWords(p)})` : ""}`,
  ];
}

/** Runs the plain and the added side in turn, `runs` times each (a line per run on stderr), and returns each side's payloads. */
export function alternate<T extends { readonly cpu: number }>(who: string, runs: number, run: (side: "plain" | "added") => T, names = { plain: "plain", added: "repeated" }): { readonly plain: T[]; readonly added: T[] } {
  const out = { plain: [] as T[], added: [] as T[] };
  for (let i = 0; i < runs; i++)
    for (const side of ["plain", "added"] as const) {
      const r = run(side);
      out[side].push(r);
      process.stderr.write(`${who}: ${names[side]} run ${i + 1}: ${r.cpu.toFixed(2)} s CPU\n`);
    }
  return out;
}
