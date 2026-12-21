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
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { printHelp } from "../../usage.ts";
import { alternate, atExit, boundLines, commandArgs, countCalls, measured, probeMode, repeatCalls, type Calls, type Target } from "./hook.ts";

if (printHelp(probeMode() ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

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

const engine = (ts: readonly (readonly [string, string])[]): Target[] => ts.map(([f, n]) => [`packages/engine/src/${f}`, n]);

/** In the measured process: the counters or the repeats (hook.ts), printed at its exit. */
function start(o: Mode): void {
  const wrapped = engine(o.group === "all" ? Object.values(GROUPS).flat() : (GROUPS[o.group] ?? []));
  if (!wrapped.length) throw new Error(`kit-walk: no group ${o.group}`);
  if (o.repeat !== undefined) {
    const n = repeatCalls("kit-walk", wrapped, o.repeat);
    return atExit(() => n);
  }
  const kinds = new Map<string, number>();
  const kindOf = (fn: string, x: unknown) => `${fn} ${x === null || typeof x !== "object" ? typeof x : Array.isArray(x) ? "array" : (Object.keys(x)[0] ?? "{}")}`;
  // landHit's own calls nest the interpreter's: it's no wrapped function of a group.
  const calls = countCalls("kit-walk", wrapped, engine(COUNTED), (name, a) => {
    if (name !== "test" && name !== "evaluate") return;
    const key = kindOf(name, a[0]);
    kinds.set(key, (kinds.get(key) ?? 0) + 1);
  });
  atExit(() => ({ calls: [...calls], kinds: [...kinds] }));
}

/** The measured process's mode: a group's functions counted, or each outermost call made `repeat` more times. */
interface Mode {
  readonly group: string;
  readonly repeat?: number;
}
const run = <T extends object>(o: Mode, args: readonly string[]) => measured<T>(import.meta.url, JSON.stringify(o), args);

function report({ calls, kinds, cpu }: { readonly calls: [string, Calls][]; readonly kinds: [string, number][]; readonly cpu: number }, top: number): void {
  const landings = calls.find(([n]) => n === "landHit")?.[1].all ?? 0;
  const out: string[] = [`${landings} landings (landHit calls); ${cpu.toFixed(2)} s CPU with the counters (${landings ? ((1e6 * cpu) / landings).toFixed(1) : "?"} µs a landing, counters and start-up included)`, "", "calls (all, outermost, all per landing):"];
  for (const [n, c] of calls.filter(([n]) => n !== "landHit").sort((a, b) => b[1].all - a[1].all)) out.push(`  ${String(c.all).padStart(10)} ${String(c.outer).padStart(10)} ${(c.all / Math.max(1, landings)).toFixed(1).padStart(7)}  ${n}`);
  const nodes = kinds.reduce((s, [, n]) => s + n, 0);
  out.push("", `node kinds test and evaluate visited (${nodes}, ${(nodes / Math.max(1, landings)).toFixed(1)} a landing):`);
  for (const [k, n] of kinds.sort((a, b) => b[1] - a[1]).slice(0, top)) out.push(`  ${String(n).padStart(10)}  ${k}`);
  process.stdout.write(out.join("\n") + "\n");
}

function main(): void {
  const { own, command } = commandArgs();
  const { values } = parseArgs({ args: own, options: { top: { type: "string" }, repeat: { type: "string" }, group: { type: "string" }, runs: { type: "string" } } });
  const group = values.group ?? "all";
  if (group !== "all" && !GROUPS[group]) throw new Error(`no group ${group}: ${Object.keys(GROUPS).join(", ")} or all`);
  if (values.repeat === undefined) return report(run({ group }, command), Number(values.top ?? 30));
  const repeat = Number(values.repeat);
  const r = alternate("kit-walk", Number(values.runs ?? 2), (side) => run<{ repeated: number }>({ group, repeat: side === "plain" ? 0 : repeat }, command));
  process.stdout.write(boundLines(r.plain.map((x) => x.cpu), r.added.map((x) => x.cpu), repeat, { head: `group ${group}: plain {plain} s CPU; ${r.added.at(-1)?.repeated ?? 0} outermost calls each made ${repeat} more times: {added} s`, what: "those calls" }).join("\n") + "\n");
}

const mode = probeMode();
if (mode) start(JSON.parse(mode) as Mode);
else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
