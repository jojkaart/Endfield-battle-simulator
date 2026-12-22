// Round 83 (speed: "80 KB per hit", the owner: "definitely look deeper into what that is"): how many bytes a run
// allocates, counted from V8's own GC accounting rather than the sampling heap profiler's extrapolation, how many
// landings it makes, and which functions allocate them, counted exactly. A loader hook marks landing.ts landHit's
// entry and wraps policy.ts playRules, policydiag.ts checkRuleRun and exampleChecks (a rules command's phases), then
// runs one efsim command in this process (its pool off: pass `--workers 1` to a rules command).
//   node scripts/probes/speed/alloc-census.ts -- <efsim args>
//       bytes allocated: V8's GCProfiler (each GC's used heap before it against the last GC's after, plus the heap's
//       growth since the last GC), summed per phase: start-up (before the first landing), the rule driver's runs
//       (playRules outside the checks), the checks (checkRuleRun), the example checks (exampleChecks, its runs and
//       checks), the rest; the landings (landHit calls) per phase; the hits a check's replay of a run ends with (its
//       final landings); GC pauses (GCProfiler's cost) against the CPU. The same run's --trace-gc-nvp `allocated=` sum
//       is printed beside it (V8's tracer: a second count).
//   --functions [<path prefix>,…]   also each top-level function declaration of those source trees (default
//       packages/engine/src/,packages/logs/src/) wrapped: the bytes allocated while it is the innermost wrapped frame
//       (its own allocations and those of its unwrapped callees: natives, arrows, methods), read from the heap's used
//       size at every wrapped call's entry and exit (node's internal heap-statistics buffer, which allocates nothing:
//       the measured process runs with --expose-internals); a stretch a GC fell in is lost (counted); the wrapper's own
//       rest array is taken off its caller (calibrated at start). Per function: calls, calls a landing, bytes a call,
//       KB a landing. `--top n` rows (default 40); `--callers <function>`: that function's bytes by its caller.
//   --sites <spec>     also count calls at sites: `<file>:<line text>` pairs joined by `;;`, a counter put at each
//                      line's start (`packages/engine/src/x.ts:  const a = f(`), printed per landing
//   --lines <file>:<function>,…   the bytes between line marks inside those functions (a file relative to its
//                      package's src: `timeline/landing.ts:landHit`, `logeffects.ts:countedInstances`): each line's
//                      stretch to the next mark, its callees included, as `<function>:<line>` rows
//   --bound-garbage <KB> [--runs n]   the CPU a GB of garbage costs this run: the command plain and with <KB> of
//                      short-lived 72-byte records made at every landing, alternating, n runs each (default 3; run it
//                      under `node scripts/with-lock.ts --kind single`); prints CPU and MB per side and s per GB
// Writes nothing; the command's own output is dropped. Results: docs/design/timeline.md "Allocations per landing (round 83)".
import { spawnSync } from "node:child_process";
import { createRequire, register } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import v8 from "node:v8";
// heap.ts by path, not @efsim/data: that would load the engine in the measured process before the hook is registered.
import { YOUNG_GENERATION_FLAG } from "../../../packages/data/src/heap.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.env.EFSIM_ALLOC_MODE ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

/** What the measured process is asked to count (EFSIM_ALLOC_MODE). */
interface Mode {
  readonly sites: readonly (readonly [string, string])[];
  readonly functions: readonly string[] | null;
  readonly callers: string | null;
  /** Functions whose lines are marked: [file, function] pairs (`--lines`). */
  readonly lines: readonly (readonly [string, string])[];
  /** Garbage objects made at each landing (`--bound-garbage`): 72-byte records, each dead 64 records later. */
  readonly garbage: number;
}

/** The loader hook's source: exact replacements per file (an absent file's edits are skipped: a log command has no rules), then the function wrapping. */
const hooks = (mode: Mode): string => String.raw`
const EDITS = {
  "packages/engine/src/timeline/landing.ts": [
    ["export function landHit(ctx: TimelineContext, state: TimelineState, hit: PendingHit): TimelineState {", "export function landHit(ctx: TimelineContext, state: TimelineState, hit: PendingHit): TimelineState {\n  globalThis.__efsimAlloc.landed();"],
  ],
  "packages/engine/src/planning/policy.ts": [
    ["export function playRules(", "export function playRules(...a) { return globalThis.__efsimAlloc.phase('play', () => playRules__probed(...a)); }\nfunction playRules__probed("],
  ],
  "packages/engine/src/planning/policydiag.ts": [
    ["export function checkRuleRun(", "export function checkRuleRun(...a) { return globalThis.__efsimAlloc.phase('checks', () => checkRuleRun__probed(...a)); }\nfunction checkRuleRun__probed("],
    ["  const replays = landedTotal(landedHits(end)) === run.total;", "  globalThis.__efsimAlloc.finalHits(landedHits(end).length);\n  const replays = landedTotal(landedHits(end)) === run.total;"],
    ["export function exampleChecks(", "export function exampleChecks(...a) { return globalThis.__efsimAlloc.phase('examples', () => exampleChecks__probed(...a)); }\nfunction exampleChecks__probed("],
  ],
};
const SITES = ${JSON.stringify(mode.sites)};
SITES.forEach(([file, line], i) => {
  (EDITS[file] ??= []).push([line, "globalThis.__efsimAlloc.site(" + i + ");\n" + line]);
});
const FUNCTIONS = ${JSON.stringify(mode.functions)};
const LINES = ${JSON.stringify(mode.lines)};
// A --lines file names a module relative to a package's src (buffs.ts is packages/engine/src/buffs.ts, not timeline/buffs.ts).
const inSrc = (url, f) => /\/packages\/[a-z]+\/src\//.test(url) && url.split(/\/packages\/[a-z]+\/src\//)[1] === f;
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  if (!url.startsWith("file:")) return r;
  const file = Object.keys(EDITS).find((f) => url.endsWith("/" + f));
  const tree = FUNCTIONS?.find((p) => url.includes("/" + p));
  if (!file && !tree && !LINES.some(([f]) => inSrc(url, f))) return r;
  let source = typeof r.source === "string" ? r.source : Buffer.from(r.source).toString("utf8");
  for (const [from, to] of file ? EDITS[file] : []) {
    if (source.split(from).length !== 2) throw new Error("alloc-census: " + file + " hasn't exactly one " + JSON.stringify(from.slice(0, 80)));
    source = source.replace(from, () => to);
  }
  const lined = LINES.filter(([f]) => inSrc(url, f));
  if (lined.length) {
    // Marks inside a function (a top-level declaration, its body to the first "}" at column 0): before each line that
    // starts a statement (const, let, if, for, return, …, after a line ending in ";", "{" or "}"), a call naming the
    // line; the stretch from it to the next mark or the frame's end is that line's.
    const lines = source.split("\n");
    for (const [, fn] of lined) {
      const start = lines.findIndex((l) => new RegExp("^(?:export )?function " + fn + "\\b").test(l));
      if (start < 0) throw new Error("alloc-census: no function " + fn);
      const end = lines.findIndex((l, i) => i > start && l === "}");
      for (let i = end - 1; i > start; i--) {
        const prev = lines.slice(0, i).reverse().find((l) => l.trim() !== "" && !l.trim().startsWith("//")) ?? "";
        if (!/^\s+(const |let |if \(|for \(|while \(|return\b|throw |switch \(|\w[\w.]*(\[[^\]]*\])?(\.\w+)*\s*(=|\+=|-=|\(|\+\+))/.test(lines[i])) continue;
        if (!/[;{}]\s*$/.test(prev)) continue;
        lines[i] = "globalThis.__efsimAlloc.mark(" + JSON.stringify(fn + ":" + (i + 1)) + "); " + lines[i];
      }
    }
    source = lines.join("\n");
  }
  if (tree || lined.length) {
    // A function declaration's binding is mutable: reassigned at the module's top (declarations are hoisted), every
    // call, the module's own and its importers' (live bindings), goes through the wrapper.
    const rel = tree ? url.slice(url.indexOf("/" + tree) + 1) : lined[0][0];
    const names = tree ? [...new Set([...source.matchAll(/^(?:export )?function (\w+)/gm)].map((m) => m[1]))] : lined.map(([, fn]) => fn);
    source = names.map((n) => n + " = globalThis.__efsimAlloc.wrap(" + JSON.stringify(rel + " " + n) + ", " + n + ");").join(" ") + "\n" + source;
  }
  return { ...r, source };
}`;

/** One phase's sums. */
interface PhaseSums {
  bytes: number;
  landings: number;
}

/** One wrapped function's sums (bytes while it was the innermost wrapped frame). */
interface FunctionSums {
  readonly name: string;
  readonly calls: number;
  readonly bytes: number;
}

/** The census (EFSIM-ALLOC payload). */
interface Census {
  readonly phases: Record<string, PhaseSums>;
  readonly finalHits: number;
  readonly checkRuns: number;
  readonly gcMs: number;
  readonly gcs: number;
  readonly cpu: number;
  readonly sites: readonly number[];
  readonly functions: readonly FunctionSums[];
  readonly callers: readonly FunctionSums[];
  readonly lostStretches: number;
  readonly overheadBytes: number;
  readonly leafNoise: number;
}

/** Adds v to a typed array's slot i. */
function bump(a: Float64Array, i: number, v: number): void {
  a[i] = (a[i] as number) + v;
}

/** The used heap size, read without allocating (node's internal statistics buffer; --expose-internals). */
function usedReader(): () => number {
  const req = createRequire(import.meta.url);
  const b = (req("internal/test/binding") as { internalBinding: (n: string) => { heapStatisticsBuffer: Float64Array; updateHeapStatisticsBuffer: () => void } }).internalBinding("v8");
  const buf = b.heapStatisticsBuffer;
  // The buffer's order is v8.getHeapStatistics()'s: used_heap_size is its fifth field.
  const at = Object.keys(v8.getHeapStatistics()).indexOf("used_heap_size");
  return () => {
    b.updateHeapStatisticsBuffer();
    return buf[at] as number;
  };
}

/** In the measured process (EFSIM_ALLOC_MODE set): the counters, the hook, and the report at exit (stderr). */
function install(mode: Mode): void {
  const phases: Record<string, PhaseSums> = {};
  const siteCounts = mode.sites.map(() => 0);
  let current = "start-up";
  let seenLanding = false;
  let finalHits = 0;
  let checkRuns = 0;
  let gcMicros = 0;
  let gcs = 0;
  // Bytes allocated so far = Σ over GCs (used before it − used after the one before) + (used now − used after the last).
  let counted = 0;
  let lastUsed = v8.getHeapStatistics().used_heap_size;
  let profiler = new v8.GCProfiler();
  profiler.start();
  const allocatedSoFar = (): number => {
    const r = profiler.stop();
    for (const g of r?.statistics ?? []) {
      counted += g.beforeGC.heapStatistics.usedHeapSize - lastUsed;
      lastUsed = g.afterGC.heapStatistics.usedHeapSize;
      gcMicros += g.cost;
      gcs++;
    }
    const now = v8.getHeapStatistics().used_heap_size;
    counted += now - lastUsed;
    lastUsed = now;
    profiler = new v8.GCProfiler();
    profiler.start();
    return counted;
  };
  let markBytes = 0;
  const switchTo = (next: string): void => {
    const at = allocatedSoFar();
    (phases[current] ??= { bytes: 0, landings: 0 }).bytes += at - markBytes;
    markBytes = at;
    current = next;
  };

  // The function census: bytes per innermost wrapped frame, read at every wrapped entry and exit.
  const used = mode.functions || mode.lines.length ? usedReader() : () => 0;
  const names: string[] = ["(outside the wrapped functions)"];
  // Typed arrays and a typed slot for the last reading: a double kept in a plain array slot or a closure's variable
  // would be boxed (a HeapNumber per write), counted against the frames it was written in.
  const calls = new Float64Array(1 << 16);
  const bytes = new Float64Array(1 << 16);
  const stack = new Int32Array(1 << 16);
  const last = new Float64Array([used()]);
  let depth = 0;
  let lost = 0;
  let overheadBytes = 0;
  // The rest array a wrapper's call allocates in its caller's stretch, taken off the caller: a JSArray of 32 bytes,
  // its elements 16 + 8 a word (none for no argument: the shared empty list).
  const callersOf = mode.callers;
  const markIds = new Map<string, number>();
  const byCaller = new Map<number, number>();
  const tick = (): void => {
    const now = used();
    const d = now - (last[0] as number);
    last[0] = now;
    if (d >= 0) bump(bytes, stack[depth] as number, d);
    else lost++;
  };
  const wrap = (name: string, f: (...a: unknown[]) => unknown) => {
    if (typeof f !== "function") return f;
    const id = names.length;
    names.push(name);
    const watched = callersOf !== null && name.endsWith(" " + callersOf);
    return function (this: unknown, ...a: unknown[]): unknown {
      tick();
      const caller = stack[depth] as number;
      const o = 0;
      bump(bytes, caller, -o);
      overheadBytes += o;
      stack[++depth] = id;
      bump(calls, id, 1);
      const before = watched ? (bytes[id] as number) : 0;
      try {
        return f.apply(this, a);
      } finally {
        tick();
        depth--;
        if (watched) byCaller.set(caller, (byCaller.get(caller) ?? 0) + (bytes[id] as number) - before);
      }
    };
  };
  // The noise a wrapped call leaves in its own stretch (a leaf that allocates nothing): a no-op's bytes a call.
  let leafNoise = 0;
  if (mode.functions || mode.lines.length) {
    const noop = wrap("(calibration)", (_x: unknown, _y: unknown, _z: unknown) => undefined);
    for (let i = 0; i < 100000; i++) noop(1, 2, 3);
    const id = names.indexOf("(calibration)");
    leafNoise = (bytes[id] as number) / (calls[id] as number);
    bytes[id] = 0;
    calls[id] = 0;
  }

  // The garbage ring: what it holds escapes (no allocation optimised away) and dies 64 records later.
  const ring: unknown[] = new Array(64).fill(null);
  let ringAt = 0;
  const probe = {
    landed() {
      if (!seenLanding) {
        seenLanding = true;
        if (current === "start-up") switchTo("other");
      }
      (phases[current] ??= { bytes: 0, landings: 0 }).landings++;
      for (let i = 0; i < mode.garbage; i++) {
        ring[ringAt] = { a: i, b: ringAt, c: null, d: null, e: null, f: null };
        ringAt = (ringAt + 1) & 63;
      }
    },
    phase<T>(name: string, f: () => T): T {
      const outer = current;
      // Inside exampleChecks its own runs and their checks are the example checks' (one phase).
      if (name === outer || outer === "examples") return f();
      switchTo(name);
      try {
        return f();
      } finally {
        switchTo(outer === "start-up" ? "other" : outer);
      }
    },
    finalHits(n: number) {
      finalHits += n;
      checkRuns++;
    },
    site(i: number) {
      siteCounts[i] = (siteCounts[i] as number) + 1;
    },
    wrap,
    mark(label: string) {
      tick();
      let id = markIds.get(label);
      if (id === undefined) {
        id = names.length;
        markIds.set(label, id);
        names.push(label);
      }
      bump(calls, id, 1);
      stack[depth] = id;
    },
  };
  (globalThis as unknown as { __efsimAlloc: typeof probe }).__efsimAlloc = probe;
  process.on("exit", () => {
    switchTo("end");
    const u = process.cpuUsage();
    const functions = names.map((name, i) => ({ name, calls: calls[i] as number, bytes: bytes[i] as number })).filter((f) => f.calls > 0 || f.bytes !== 0);
    const callers = [...byCaller].map(([i, b]) => ({ name: names[i] as string, calls: 0, bytes: b }));
    const c: Census = { phases, finalHits, checkRuns, gcMs: gcMicros / 1000, gcs, cpu: (u.user + u.system) / 1e6, sites: siteCounts, functions, callers, lostStretches: lost, overheadBytes, leafNoise };
    process.stderr.write(`EFSIM-ALLOC ${JSON.stringify(c)}\n`);
  });
  register(`data:text/javascript,${encodeURIComponent(hooks(mode))}`);
}

/** Runs the command once under the counters, with --trace-gc-nvp: the census and the tracer's `allocated=` sum. */
export function measured(mode: Mode, args: readonly string[]): { census: Census; traced: number } {
  const flags = [YOUNG_GENERATION_FLAG, "--trace-gc-nvp", ...(mode.functions || mode.lines.length ? ["--expose-internals", "--no-warnings"] : []), "--import", fileURLToPath(import.meta.url)];
  const r = spawnSync(process.execPath, [...flags, "packages/cli/src/main.ts", ...args], { env: { ...process.env, EFSIM_ALLOC_MODE: JSON.stringify(mode) }, encoding: "utf8", maxBuffer: 1 << 30 });
  const line = r.stderr.split("\n").find((l) => l.startsWith("EFSIM-ALLOC "));
  if (r.status !== 0 || !line) throw new Error(`the command failed (exit ${r.status}): ${r.stderr.split("\n").filter((l) => /Error|error/.test(l)).map((l) => l.slice(0, 300)).join("\n") || r.stderr.slice(-800)}`);
  let traced = 0;
  for (const m of r.stdout.matchAll(/ allocated=(\d+) /g)) traced += Number(m[1]);
  return { census: JSON.parse(line.slice("EFSIM-ALLOC ".length)) as Census, traced };
}

/**
 * The CPU a run's allocations cost as volume (GC and the bump allocation, not the work that fills the records): the
 * command plain and with `kb` KB of short-lived 72-byte records made at each landing, alternating, `runs` each; the
 * added CPU against the added bytes (both sides' GCProfiler totals) prices a byte.
 */
function boundGarbage(kb: number, runs: number, args: readonly string[]): void {
  type Side = { cpu: number; bytes: number; gc: number };
  const objects = Math.round((kb * 1000) / 72);
  const sides = { plain: [] as Side[], garbage: [] as Side[] };
  let landings = 0;
  for (let i = 0; i < runs; i++) {
    for (const side of ["plain", "garbage"] as const) {
      const { census } = measured({ sites: [], functions: null, callers: null, lines: [], garbage: side === "plain" ? 0 : objects }, args);
      const bytes = Object.values(census.phases).reduce((s, p) => s + p.bytes, 0);
      landings = Object.values(census.phases).reduce((s, p) => s + p.landings, 0);
      sides[side].push({ cpu: census.cpu, bytes, gc: census.gcMs / 1000 });
      process.stderr.write(`alloc-census: ${side} run ${i + 1}: ${census.cpu.toFixed(2)} s CPU, ${(bytes / 1e6).toFixed(0)} MB, ${(census.gcMs / 1000).toFixed(2)} s GC pauses\n`);
    }
  }
  const mean = (a: readonly Side[], k: keyof Side) => a.reduce((s, x) => s + x[k], 0) / a.length;
  const addedCpu = mean(sides.garbage, "cpu") - mean(sides.plain, "cpu");
  const addedBytes = mean(sides.garbage, "bytes") - mean(sides.plain, "bytes");
  const plainBytes = mean(sides.plain, "bytes");
  const plainCpu = mean(sides.plain, "cpu");
  const perGb = addedCpu / (addedBytes / 1e9);
  process.stdout.write(
    [
      `plain: ${sides.plain.map((x) => x.cpu.toFixed(2)).join(", ")} s CPU, ${(plainBytes / 1e6).toFixed(0)} MB (${(plainBytes / landings / 1e3).toFixed(1)} KB a landing), GC pauses ${mean(sides.plain, "gc").toFixed(2)} s`,
      `+${kb} KB a landing (${objects} records): ${sides.garbage.map((x) => x.cpu.toFixed(2)).join(", ")} s CPU, +${(addedBytes / 1e6).toFixed(0)} MB, GC pauses ${mean(sides.garbage, "gc").toFixed(2)} s`,
      `a GB of short-lived records costs ${perGb.toFixed(2)} s CPU: the run's own ${(plainBytes / 1e9).toFixed(2)} GB at that price ${((perGb * plainBytes) / 1e9).toFixed(2)} s, ${((100 * perGb * plainBytes) / 1e9 / plainCpu).toFixed(1)}% of ${plainCpu.toFixed(2)} s`,
    ].join("\n") + "\n",
  );
}

function report(c: Census, traced: number, mode: Mode, top: number): void {
  const mb = (b: number) => (b / 1e6).toFixed(1);
  const phases = Object.entries(c.phases).filter(([, p]) => p.bytes > 0 || p.landings > 0);
  const total = phases.reduce((s, [, p]) => s + p.bytes, 0);
  const landings = phases.reduce((s, [, p]) => s + p.landings, 0);
  const startUp = c.phases["start-up"]?.bytes ?? 0;
  const out = [
    `${mb(total)} MB allocated (GCProfiler), ${mb(traced)} MB by --trace-gc-nvp's allocated= (up to the last GC); ${c.gcs} GCs, ${(c.gcMs / 1000).toFixed(2)} s of GC pauses of ${c.cpu.toFixed(2)} s CPU (${((100 * c.gcMs) / 1000 / c.cpu).toFixed(1)}%)`,
    `${landings} landings (landHit); ${(total / landings / 1e3).toFixed(1)} KB a landing in all, ${((total - startUp) / landings / 1e3).toFixed(1)} KB without the start-up`,
    ...phases.map(([name, p]) => `  ${name}: ${mb(p.bytes)} MB, ${p.landings} landings${p.landings ? `, ${(p.bytes / p.landings / 1e3).toFixed(1)} KB a landing` : ""}`),
    ...(c.checkRuns ? [`the checks' replays (checkRuleRun, ${c.checkRuns} runs) end with ${c.finalHits} hits`] : []),
    ...mode.sites.map(([file, line], i) => `  site ${file}:${line.trim().slice(0, 60)}: ${c.sites[i]} calls, ${((c.sites[i] ?? 0) / landings).toFixed(2)} a landing`),
  ];
  if (mode.functions || mode.lines.length) {
    const attributed = c.functions.reduce((s, f) => s + f.bytes, 0);
    out.push(
      "",
      `By innermost wrapped function (${c.functions.length} called): ${mb(attributed)} MB attributed (the wrappers' own ${mb(c.overheadBytes)} MB taken off; ${c.leafNoise.toFixed(1)} bytes a call left in a no-op's own stretch; ${c.lostStretches} stretches lost to a GC)`,
      ...[...c.functions]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, top)
        .map((f) => `${mb(f.bytes).padStart(8)} MB ${((100 * f.bytes) / attributed).toFixed(1).padStart(5)}%  ${(f.bytes / landings / 1e3).toFixed(2).padStart(6)} KB/landing  ${String(f.calls).padStart(9)} calls ${(f.calls / landings).toFixed(2).padStart(7)}/landing ${f.calls ? Math.round(f.bytes / f.calls) : 0} B/call  ${f.name}`),
    );
    if (mode.callers) {
      const sum = c.callers.reduce((s, f) => s + f.bytes, 0);
      out.push("", `${mode.callers}'s ${mb(sum)} MB by caller:`, ...[...c.callers].sort((a, b) => b.bytes - a.bytes).slice(0, top).map((f) => `${mb(f.bytes).padStart(8)} MB  ${f.name}`));
    }
  }
  process.stdout.write(out.join("\n") + "\n");
}

function main(): void {
  const argv = process.argv.slice(2);
  const dash = argv.indexOf("--");
  if (dash < 0) throw new Error("usage: the efsim command after `--` (see --help)");
  const before = argv.slice(0, dash);
  // `--functions` takes an optional value: the next word, unless it is another option.
  const fi = before.indexOf("--functions");
  let functions: string[] | null = null;
  if (fi >= 0) {
    const v = before[fi + 1];
    functions = v && !v.startsWith("--") ? v.split(",") : ["packages/engine/src/", "packages/logs/src/"];
    before.splice(fi, v && !v.startsWith("--") ? 2 : 1);
  }
  const { values } = parseArgs({ args: before, options: { sites: { type: "string" }, top: { type: "string" }, callers: { type: "string" }, lines: { type: "string" }, "bound-garbage": { type: "string" }, runs: { type: "string" } } });
  const pairs = (text: string | undefined, sep: string) =>
    (text ?? "")
      .split(sep)
      .filter(Boolean)
      .map((s) => {
        const at = s.lastIndexOf(":");
        return [s.slice(0, at), s.slice(at + 1)] as const;
      });
  const sites = (values.sites ?? "")
    .split(";;")
    .filter(Boolean)
    .map((s) => {
      const at = s.indexOf(":");
      return [s.slice(0, at), s.slice(at + 1)] as const;
    });
  const lines = pairs(values.lines, ",");
  const mode: Mode = { sites, functions, callers: values.callers ?? null, lines, garbage: 0 };
  if (values["bound-garbage"] !== undefined) return boundGarbage(Number(values["bound-garbage"]), Number(values.runs ?? 3), argv.slice(dash + 1));
  const { census, traced } = measured(mode, argv.slice(dash + 1));
  report(census, traced, mode, Number(values.top ?? 40));
}

const envMode = process.env.EFSIM_ALLOC_MODE;
if (envMode) install(JSON.parse(envMode) as Mode);
else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
