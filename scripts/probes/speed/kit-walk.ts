// Round 81 B (compiled kits, the lead's suspicion 3): how much of a run is the kit interpreter walking the kit's data
// (a condition's or value's node kinds dispatched by chains of `in` checks, a trigger's `on` matched field by field,
// skill values and kit facts looked up by id) rather than the work the kit asks for. A loader hook renames each of the
// interpreter's functions below in packages/engine/src and puts a wrapper in its place, then runs one efsim command in
// that process (its pool off: pass `--workers 1` to a rules command).
//   node scripts/probes/speed/kit-walk.ts [--top n] -- <efsim args>
//       the census: calls per function (all, and outermost: not inside another wrapped call), per landing (landHit's
//       calls), and the node kinds test and evaluate visited
//   node scripts/probes/speed/kit-walk.ts --repeat <k> [--group <g>] [--runs n] -- <efsim args>
//       the bound: the command's CPU seconds with every outermost call of a group's functions made once (plain) and
//       k more times (default 10) after its own (repeated), alternating, n runs each (default 2). The added CPU ÷ k is
//       what those calls cost the run, their leaf reads included (a buff's layers, the enemy's statuses: work a compiled
//       kit still does): an upper bound on what compiling them saves. The functions are pure (a lazy context's cached
//       field read again is cheaper, so a repeat of a leaf read costs at most the first). Groups: `expr` (expr.ts test,
//       evaluate, talentLevel, talentSource; damage.ts decide), `values` (damage.ts skillValue), `context` (damage.ts
//       evalContext), `match` (events.ts eventMatches, causeMatches; actions.ts triggersOn), `scan` (a kit's facts
//       derived again per call: events.ts allActions, expr.ts valueKeys, context.ts kitSkill, timingOf, timing.ts
//       hasComboTrigger, actions.ts castableSkill, snapshotTicks), `all` (every group at once; default).
//   Round 81 numbers: docs/design/timeline.md "Compiled kits (round 81)".
// Writes nothing; the command's own output is dropped.
import { spawnSync } from "node:child_process";
import { register } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
// heap.ts by path, not @efsim/data: that would load the engine in the measured process before the hook is registered.
import { YOUNG_GENERATION_FLAG } from "../../../packages/data/src/heap.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.env.EFSIM_KITWALK_MODE ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

/** The wrapped functions by group, each by its file under packages/engine/src. */
export const GROUPS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  expr: [
    ["expr.ts", "test"],
    ["expr.ts", "evaluate"],
    ["expr.ts", "talentLevel"],
    ["expr.ts", "talentSource"],
    ["damage.ts", "decide"],
  ],
  values: [["damage.ts", "skillValue"]],
  context: [["damage.ts", "evalContext"]],
  match: [
    ["events.ts", "eventMatches"],
    ["events.ts", "causeMatches"],
    ["timeline/actions.ts", "triggersOn"],
  ],
  scan: [
    ["events.ts", "allActions"],
    ["expr.ts", "valueKeys"],
    ["timeline/context.ts", "kitSkill"],
    ["timeline/context.ts", "timingOf"],
    ["timeline/timing.ts", "hasComboTrigger"],
    ["timeline/actions.ts", "castableSkill"],
    ["timeline/actions.ts", "snapshotTicks"],
  ],
};

/** Counted only (the census's per-landing denominator), never repeated. */
const COUNTED: readonly (readonly [string, string])[] = [["timeline/landing.ts", "landHit"]];

/** The loader hook's source: `function f(` → `function __walk_f(`, and a wrapper `f` (exported as f was) appended. */
function hooks(targets: readonly (readonly [string, string])[]): string {
  return String.raw`
const TARGETS = ${JSON.stringify(targets)};
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  if (!url.startsWith("file:") || !url.includes("/packages/engine/src/")) return r;
  const file = url.slice(url.indexOf("/packages/engine/src/") + "/packages/engine/src/".length);
  const names = TARGETS.filter(([f]) => f === file).map(([, n]) => n);
  if (!names.length) return r;
  let source = typeof r.source === "string" ? r.source : Buffer.from(r.source).toString("utf8");
  for (const name of names) {
    const re = new RegExp("(^|\\n)(export )?function " + name + "\\(");
    const m = re.exec(source);
    if (!m) throw new Error("kit-walk: no function " + name + " in " + file);
    source = source.replace(re, m[1] + "function __walk_" + name + "(");
    source += "\n" + (m[2] ?? "") + "function " + name + "(...a) { return globalThis.__efsimWalk(" + JSON.stringify(name) + ", __walk_" + name + ", a); }\n";
  }
  return { ...r, source };
}`;
}

interface Calls {
  all: number;
  outer: number;
}

/** In the measured process (EFSIM_KITWALK_MODE set): the counters or the repeats, the hook, and the report at exit (stderr). */
function install(mode: string, group: string): void {
  const g = globalThis as unknown as { __efsimWalk: (name: string, f: (...a: unknown[]) => unknown, a: unknown[]) => unknown };
  const wrapped = group === "all" ? Object.values(GROUPS).flat() : (GROUPS[group] ?? []);
  if (!wrapped.length) throw new Error(`kit-walk: no group ${group}`);
  let depth = 0;
  if (mode.startsWith("repeat:")) {
    const k = Number(mode.slice("repeat:".length));
    let repeated = 0;
    g.__efsimWalk = (_name, f, a) => {
      if (depth > 0) return f(...a);
      depth++;
      try {
        const out = f(...a);
        for (let i = 0; i < k; i++) f(...a);
        if (k > 0) repeated++;
        return out;
      } finally {
        depth--;
      }
    };
    process.on("exit", () => {
      const c = process.cpuUsage();
      process.stderr.write(`EFSIM-KITWALK repeated ${repeated} cpu ${((c.user + c.system) / 1e6).toFixed(2)}\n`);
    });
    register(`data:text/javascript,${encodeURIComponent(hooks(wrapped))}`);
    return;
  }
  const calls = new Map<string, Calls>();
  const kinds = new Map<string, number>();
  const kindOf = (fn: string, x: unknown) => `${fn} ${x === null || typeof x !== "object" ? typeof x : Array.isArray(x) ? "array" : (Object.keys(x)[0] ?? "{}")}`;
  g.__efsimWalk = (name, f, a) => {
    let c = calls.get(name);
    if (!c) calls.set(name, (c = { all: 0, outer: 0 }));
    c.all++;
    if (depth === 0) c.outer++;
    if (name === "test" || name === "evaluate") {
      const key = kindOf(name, a[0]);
      kinds.set(key, (kinds.get(key) ?? 0) + 1);
    }
    // landHit's own calls nest the interpreter's: it's no wrapped function of a group.
    if (name === "landHit") return f(...a);
    depth++;
    try {
      return f(...a);
    } finally {
      depth--;
    }
  };
  process.on("exit", () => {
    const c = process.cpuUsage();
    process.stderr.write(`EFSIM-KITWALK ${JSON.stringify({ calls: [...calls], kinds: [...kinds], cpu: (c.user + c.system) / 1e6 })}\n`);
  });
  register(`data:text/javascript,${encodeURIComponent(hooks([...wrapped, ...COUNTED]))}`);
}

/** Runs the command once under the hook; the EFSIM-KITWALK line's payload. */
function measured(mode: string, group: string, args: readonly string[]): string {
  const flags = [YOUNG_GENERATION_FLAG, "--import", fileURLToPath(import.meta.url)];
  const r = spawnSync(process.execPath, [...flags, "packages/cli/src/main.ts", ...args], { env: { ...process.env, EFSIM_KITWALK_MODE: mode, EFSIM_KITWALK_GROUP: group }, encoding: "utf8", maxBuffer: 1 << 30 });
  const line = r.stderr.split("\n").find((l) => l.startsWith("EFSIM-KITWALK "));
  if (r.status !== 0 || !line) throw new Error(`the command failed (exit ${r.status}): ${r.stderr.slice(-800)}`);
  return line.slice("EFSIM-KITWALK ".length);
}

function report(payload: string, top: number): void {
  const { calls, kinds, cpu } = JSON.parse(payload) as { calls: [string, Calls][]; kinds: [string, number][]; cpu: number };
  const landings = calls.find(([n]) => n === "landHit")?.[1].all ?? 0;
  const out: string[] = [`${landings} landings (landHit calls); ${cpu.toFixed(2)} s CPU with the counters (${landings ? ((1e6 * cpu) / landings).toFixed(1) : "?"} µs a landing, counters and start-up included)`, "", "calls (all, outermost, all per landing):"];
  for (const [n, c] of calls.filter(([n]) => n !== "landHit").sort((a, b) => b[1].all - a[1].all)) out.push(`  ${String(c.all).padStart(10)} ${String(c.outer).padStart(10)} ${(c.all / Math.max(1, landings)).toFixed(1).padStart(7)}  ${n}`);
  const nodes = kinds.reduce((s, [, n]) => s + n, 0);
  out.push("", `node kinds test and evaluate visited (${nodes}, ${(nodes / Math.max(1, landings)).toFixed(1)} a landing):`);
  for (const [k, n] of kinds.sort((a, b) => b[1] - a[1]).slice(0, top)) out.push(`  ${String(n).padStart(10)}  ${k}`);
  process.stdout.write(out.join("\n") + "\n");
}

function main(): void {
  const argv = process.argv.slice(2);
  const dash = argv.indexOf("--");
  if (dash < 0) throw new Error("usage: the efsim command after `--` (see --help)");
  const { values } = parseArgs({ args: argv.slice(0, dash), options: { top: { type: "string" }, repeat: { type: "string" }, group: { type: "string" }, runs: { type: "string" } } });
  const args = argv.slice(dash + 1);
  const group = values.group ?? "all";
  if (group !== "all" && !GROUPS[group]) throw new Error(`no group ${group}: ${Object.keys(GROUPS).join(", ")} or all`);
  if (values.repeat === undefined) return report(measured("count", group, args), Number(values.top ?? 30));
  const repeat = Number(values.repeat);
  const runs = Number(values.runs ?? 2);
  const cpu = { plain: [] as number[], repeated: [] as number[] };
  let repeated = 0;
  for (let i = 0; i < runs; i++) {
    for (const side of ["plain", "repeated"] as const) {
      const line = measured(`repeat:${side === "plain" ? 0 : repeat}`, group, args);
      const [, n, s] = /repeated (\d+) cpu ([\d.]+)/.exec(line) ?? [];
      cpu[side].push(Number(s));
      if (side === "repeated") repeated = Number(n);
      process.stderr.write(`kit-walk: ${side} run ${i + 1}: ${s} s CPU\n`);
    }
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const added = mean(cpu.repeated) - mean(cpu.plain);
  process.stdout.write(`group ${group}: plain ${cpu.plain.join(", ")} s CPU; ${repeated} outermost calls each made ${repeat} more times: ${cpu.repeated.join(", ")} s\n`);
  process.stdout.write(`those calls cost the run about ${(added / repeat).toFixed(3)} s (${((100 * added) / repeat / mean(cpu.plain)).toFixed(1)}% of ${mean(cpu.plain).toFixed(2)} s)\n`);
}

const mode = process.env.EFSIM_KITWALK_MODE;
if (mode) install(mode, process.env.EFSIM_KITWALK_GROUP ?? "all");
else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
