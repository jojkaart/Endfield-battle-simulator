// The lean core's command (README.md): a measurement, not the engine.
//
// Usage: node prototypes/lean-core/run.ts <what> [--team <scenario>] [--seeds n] [--seconds s] [--warm s] [--repeat n]
//   match    the engine's rule run gives the press schedule; both cores play it; every landing and the end state compared
//              (--generated: the core with codegen.ts's JavaScript in place of the tables' walk)
//   source   the JavaScript codegen.ts makes for the team
//   rules    both cores play the rule list themselves: the presses, their frames, the landings and the report's numbers
//   fork     a snapshot's size and cost, and a search's branches (a state, 4 continuations of 60 frames each) on both cores
//   census   the kit features the compiler lacks, over every operator's and equipment kit
//   compile  the compiler alone: milliseconds per team, the tables' size
//   bench <side>…  CPU µs and bytes allocated per landing, warm, each side after its own warm-up:
//              engine-presses  the press schedule applied to the engine (init, advance, applyNow; no gate judged)
//              lean-presses    the same on the lean core
//              engine-rules    playRules, the whole rule run
//              lean-rules      the lean driver, the same presses at the same frames
//              generated-presses, generated-rules   the same two with the generated JavaScript
//   --team     a scenario without .scenario.json, its rules beside it (default examples/variants/si-mimino-rossi-akekuri)
//   --cores    lean cores of the team made and warmed first (default 1): what V8 loses when a process holds several
//   --warm     seconds each side runs before it is measured (default 4); --repeat: passes over the seeds measured
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { GCProfiler } from "node:v8";
import { loadGameData } from "@efsim/data";
import { advance, createContext, hitsExact, init, playRules, rulesScenario, type PolicyRun, type RuleList, type TimelineContext, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { generate, generatedSource } from "./codegen.ts";
import { attacksOf, compileFight } from "./compile.ts";
import { createCore, type Attacks, type Core } from "./core.ts";
import { createDriver, type LeanDriver, type LeanRun } from "./driver.ts";
import { kitGaps, timingGaps } from "./features.ts";
import { applyNow } from "../../packages/engine/src/timeline/drivers.ts";
import { compare, engineReplay, leanReplay, pressesOf, type Presses } from "./match.ts";
import type { Model } from "./model.ts";

export const TEAM = "examples/variants/si-mimino-rossi-akekuri";

export interface Fight {
  readonly data: ReturnType<typeof loadGameData>;
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
}

export function readFight(team = TEAM, seconds = 300): Fight {
  const data = loadGameData();
  const scenario = rulesScenario(data, readScenario(`${team}.scenario.json`), seconds);
  return { data, scenario, list: readRules(`${team.replace(/-zero$/, "")}.rules.json`, data, scenario.team) };
}

/** A fight's scenario at a seed, as `efsim rules` plays it: the battle's rolls and the player's delays both from it. */
export function seeded(scenario: TimelineScenario, seed: number): TimelineScenario {
  return { ...scenario, options: { ...scenario.options, seed } };
}

export function leanDriver(f: Fight, core: Core, model: Model, ctx: TimelineContext): LeanDriver {
  const label = (op: string, skill: string) => ctx.kits.get(op)?.skills.find((s) => s.skillId === skill)?.label ?? skill;
  return createDriver(core, model, f.list, label, f.scenario.durationFrames);
}

const say = (line: string) => process.stdout.write(`${line}\n`);

function match(f: Fight, seeds: number, generated: boolean): boolean {
  const { model, ctx } = compileFight(f.data, f.scenario);
  const core = createCore(model, generated ? generate : undefined);
  let ok = true;
  let landings = 0;
  for (let seed = 1001; seed < 1001 + seeds; seed++) {
    const scenario = seeded(f.scenario, seed);
    const run = playRules(f.data, scenario, f.list, { seed });
    const st = engineReplay(createContext(f.data, { ...scenario, rotation: [] }), run.rotation);
    leanReplay(core, seed, pressesOf(model, run.rotation), scenario.durationFrames, attacksOf(ctx, seed));
    const r = compare(st, core);
    ok &&= r.problems.length === 0;
    landings += r.landings;
    say(`seed ${seed}: ${run.rotation.length} presses, ${r.landings} landings, worst relative difference ${r.worst.toExponential(1)}: ${r.problems.length ? "DIFFERS" : "every landing and the end state match"}`);
    for (const p of r.problems) say(`  ${p}`);
    if (r.problems.length) break;
  }
  say(`${ok ? "match" : "DIFFERS"}: ${landings} landings over ${seeds} seeds`);
  return ok;
}

/** What differs between the engine's rule run and the lean driver's, in words. */
export function ruleDifferences(f: Fight, run: PolicyRun, lean: LeanRun, model: Model): string[] {
  const out: string[] = [];
  const { names } = model;
  const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));
  for (let i = 0; i < Math.max(run.rotation.length, lean.presses) && out.length < 3; i++) {
    const a = run.rotation[i];
    const b = i < lean.presses ? `${lean.pressFrame[i]} ${names.skills[lean.pressSkill[i] as number]}` : "nothing";
    const e = a ? `${a.at} ${a.skill}` : "nothing";
    if (e !== b) out.push(`press ${i}: ${e} (rule ${run.presses[i]?.rule}) in the engine, ${b} here`);
  }
  const number = (what: string, a: number, b: number) => near(a, b) || out.push(`${what}: ${a} in the engine, ${b} here`);
  number("total", run.total, lean.total);
  names.ops.forEach((op, i) => number(op, run.perOperator[op] ?? 0, lean.perOperator[i] as number));
  number("sustained DPS", run.sustainedDps, lean.sustainedDps);
  number("the first 60 s", run.first60, lean.first60);
  number("the opener's end", run.openerEnd, lean.openerEnd);
  const seconds = (f.scenario.durationFrames - lean.openerEnd) / 30;
  number("the sustained variance", run.sustainedMoments.var, lean.moments.var / seconds ** 2);
  number("the sustained least", run.sustainedMoments.min, lean.moments.min / seconds);
  number("the sustained most", run.sustainedMoments.max, lean.moments.max / seconds);
  number("the third moment", run.sustainedMoments.m3, lean.moments.m3 / seconds ** 3);
  number("presses given up", run.givenUp.length, lean.givenUp);
  run.fired.forEach((n, i) => number(`rule ${i} fired`, n, lean.fired[i] as number));
  return out;
}

function rules(f: Fight, seeds: number): boolean {
  const { model, ctx } = compileFight(f.data, f.scenario);
  const core = createCore(model);
  const driver = leanDriver(f, core, model, ctx);
  let ok = true;
  for (let seed = 1001; seed < 1001 + seeds; seed++) {
    const run = playRules(f.data, seeded(f.scenario, seed), f.list, { seed });
    const lean = driver.play(seed, attacksOf(ctx, seed));
    const problems = ruleDifferences(f, run, lean, model);
    ok &&= problems.length === 0;
    say(`seed ${seed}: ${lean.presses} presses, ${core.hits()} landings: ${problems.length ? "DIFFERS" : "the same presses at the same frames, the same report"}`);
    for (const p of problems) say(`  ${p}`);
  }
  return ok;
}

/** The features the compiler lacks, over every kit of the data: how many kits use each. */
function census(data: Fight["data"]): void {
  const kits = [...Object.values(data.kits.operators).map((k) => ({ id: k.operator, name: data.operators[k.operator]?.name ?? k.operator, gaps: [...kitGaps(k), ...k.skills.flatMap((s) => (data.skills[s.skillId]?.timing ? timingGaps(s.skillId, data.skills[s.skillId]?.timing as NonNullable<(typeof data.skills)[string]["timing"]>) : []))] })), ...Object.values(data.kits.equipment).map((k) => ({ id: k.id, name: k.id, gaps: kitGaps(k) }))];
  const operators = kits.filter((k) => data.operators[k.id]);
  const equipment = kits.filter((k) => !data.operators[k.id]);
  const run = (list: typeof kits) => list.filter((k) => k.gaps.length === 0);
  say(`runs ${run(operators).length} of ${operators.length} operator kits (${run(operators).map((k) => k.name).join(", ")}) and ${run(equipment).length} of ${equipment.length} equipment kits`);
  const users = new Map<string, Set<string>>();
  for (const k of kits) for (const g of k.gaps) users.set(g.feature, (users.get(g.feature) ?? new Set()).add(k.name));
  say(`${users.size} features it lacks, by the kits that use them:`);
  for (const [feature, who] of [...users].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))) say(`  ${String(who.size).padStart(3)}  ${feature}  (${[...who].slice(0, 4).join(", ")}${who.size > 4 ? ", …" : ""})`);
}

function compileBench(f: Fight, repeat: number): void {
  const ms = (run: () => unknown): number => {
    const times: number[] = [];
    for (let i = 0; i < repeat; i++) {
      const c = process.cpuUsage();
      run();
      const d = process.cpuUsage(c);
      times.push((d.user + d.system) / 1000);
    }
    return times.sort((a, b) => a - b)[Math.floor(repeat / 2)] as number;
  };
  const first = performance.now();
  const { model } = compileFight(f.data, f.scenario);
  const cold = performance.now() - first;
  const size = [...Object.values(model.i), ...Object.values(model.f)].reduce((s, v) => s + v.byteLength, 0);
  say(`compile: ${cold.toFixed(1)} ms the first time, ${ms(() => compileFight(f.data, f.scenario)).toFixed(1)} ms after (median of ${repeat}; of it createContext ${ms(() => createContext(f.data, { ...f.scenario, rotation: [] })).toFixed(2)} ms), createCore ${ms(() => createCore(model)).toFixed(2)} ms; ${Object.keys(model.i).length + Object.keys(model.f).length} tables, ${(size / 1024).toFixed(0)} KB; the state ${(createCore(model).bytes / 1024).toFixed(1)} KB`);
}

/** Bytes allocated while `run` runs: each GC's used heap before it less the last one's after (as scripts/probes/speed/alloc-census.ts). */
function allocated(run: () => void): number {
  const gc = new GCProfiler();
  const from = process.memoryUsage().heapUsed;
  gc.start();
  run();
  const end = process.memoryUsage().heapUsed;
  const { statistics } = gc.stop() as unknown as { statistics: { beforeGC: { heapStatistics: { usedHeapSize: number } }; afterGC: { heapStatistics: { usedHeapSize: number } } }[] };
  let last = from;
  let total = 0;
  for (const s of statistics) {
    total += Math.max(0, s.beforeGC.heapStatistics.usedHeapSize - last);
    last = s.afterGC.heapStatistics.usedHeapSize;
  }
  return total + Math.max(0, end - last);
}

/** Forking: the block's copy, and the tree search's shape of work, the same branches' damage on both cores. */
function fork(f: Fight, repeat: number): void {
  const { model, ctx: made } = compileFight(f.data, f.scenario);
  const core = createCore(model);
  const seed = 1001;
  const scenario = seeded(f.scenario, seed);
  const rotation = playRules(f.data, scenario, f.list, { seed }).rotation;
  const presses = pressesOf(model, rotation);
  const attacks = attacksOf(made, seed);
  const ctx = createContext(f.data, { ...scenario, rotation: [] });
  const [BRANCHES, FRAMES] = [4, 60];
  const engine = (): { damage: number; branches: number } => {
    let st = init(ctx);
    let damage = 0;
    let branches = 0;
    for (const a of rotation) {
      const at = advance(ctx, st, a.at as number);
      for (let b = 0; b < BRANCHES; b++, branches++) damage += hitsExact(advance(ctx, applyNow(ctx, at, a), Math.min(scenario.durationFrames, at.frame + FRAMES + b)));
      st = applyNow(ctx, at, a);
    }
    return { damage, branches };
  };
  const kept = new Uint8Array(core.bytes);
  const lean = (): { damage: number; branches: number } => {
    core.reset(seed, attacks);
    let damage = 0;
    let branches = 0;
    for (let i = 0; i < rotation.length; i++) {
      const at = presses.frame[i] as number;
      core.advance(at);
      core.snapshot(kept);
      for (let b = 0; b < BRANCHES; b++, branches++) {
        core.cast(presses.skill[i] as number);
        core.advance(Math.min(scenario.durationFrames, at + FRAMES + b));
        damage += core.total();
        core.restore(kept);
      }
      core.cast(presses.skill[i] as number);
    }
    return { damage, branches };
  };
  const [a, b] = [engine(), lean()];
  if (Math.abs(a.damage / b.damage - 1) > 1e-9) throw new Error(`the branches differ: ${a.damage} in the engine, ${b.damage} here`);
  const time = (run: () => unknown, times: number): number => {
    for (let i = 0; i < Math.max(3, times / 4); i++) run();
    const c = process.cpuUsage();
    for (let i = 0; i < times; i++) run();
    const d = process.cpuUsage(c);
    return (d.user + d.system) / times;
  };
  leanReplay(core, seed, presses, 4500, attacks);
  const copies = 20000;
  const snap = time(() => {
    for (let i = 0; i < copies; i++) core.snapshot(kept);
  }, 20 * repeat) / copies;
  const back = time(() => {
    for (let i = 0; i < copies; i++) core.restore(kept);
  }, 20 * repeat) / copies;
  say(`the state: ${(core.bytes / 1024).toFixed(1)} KB in one block; a snapshot ${snap.toFixed(2)} µs, a restore ${back.toFixed(2)} µs`);
  const [e, l] = [time(engine, 4 * repeat) / a.branches, time(lean, 200 * repeat) / b.branches];
  say(`a branch (a press and ${FRAMES} frames, ${BRANCHES} from each of ${rotation.length} states, the same damage): ${e.toFixed(1)} µs CPU in the engine, ${l.toFixed(2)} µs here (÷${(e / l).toFixed(0)}), its snapshot and restore ${(((snap / BRANCHES + back) / l) * 100).toFixed(0)}% of that`);
}

function bench(f: Fight, sides: readonly string[], seeds: number, warm: number, repeat: number, cores: number): void {
  const { model, ctx } = compileFight(f.data, f.scenario);
  // One core a run: a second one of the same code costs the first its specialised machine code (V8), measured apart.
  const generated = sides.some((s) => s.startsWith("generated"));
  if (generated && sides.some((s) => s.startsWith("lean"))) throw new Error("bench the generated core in a run of its own");
  const others = Array.from({ length: cores - 1 }, () => createCore(model));
  const core = createCore(model, generated ? generate : undefined);
  const driver = leanDriver(f, core, model, ctx);
  const list = Array.from({ length: seeds }, (_, i) => 1001 + i);
  const attacks: Attacks[] = list.map((seed) => attacksOf(ctx, seed));
  const scenarios = list.map((seed) => seeded(f.scenario, seed));
  const rotations = list.map((seed, i) => playRules(f.data, scenarios[i] as TimelineScenario, f.list, { seed }).rotation);
  const presses: Presses[] = rotations.map((r) => pressesOf(model, r));
  const landings = presses.map((p, i) => (leanReplay(core, list[i] as number, p, f.scenario.durationFrames, attacks[i]), core.hits()));
  for (const x of others) for (let k = 0; k < 100; k++) leanReplay(x, 1001, presses[0] as Presses, f.scenario.durationFrames, attacks[0]);
  const one: Readonly<Record<string, (i: number) => void>> = {
    "engine-presses": (i) => void engineReplay(createContext(f.data, { ...(scenarios[i] as TimelineScenario), rotation: [] }), rotations[i] as PolicyRun["rotation"]),
    "lean-presses": (i) => leanReplay(core, list[i] as number, presses[i] as Presses, f.scenario.durationFrames, attacks[i]),
    "engine-rules": (i) => void playRules(f.data, scenarios[i] as TimelineScenario, f.list, { seed: list[i] as number }),
    "lean-rules": (i) => void driver.play(list[i] as number, attacks[i] as Attacks),
  };
  for (const side of sides) {
    const play = one[side.replace("generated-", "lean-")];
    if (!play) throw new Error(`no side ${side}: ${Object.keys(one).join(", ")}`);
    const all = () => list.forEach((_, i) => play(i));
    for (const until = performance.now() + warm * 1000; performance.now() < until; ) all();
    const passes = side.startsWith("engine") ? repeat : repeat * 40;
    const hits = landings.reduce((a, b) => a + b, 0) * passes;
    const times: number[] = [];
    for (let k = 0; k < 5; k++) {
      const c = process.cpuUsage();
      for (let r = 0; r < passes; r++) all();
      const d = process.cpuUsage(c);
      times.push((d.user + d.system) / hits);
    }
    const bytes = allocated(() => {
      for (let r = 0; r < passes; r++) all();
    });
    times.sort((a, b) => a - b);
    say(`${side}: ${(times[2] as number).toFixed(3)} µs CPU a landing (${(times[0] as number).toFixed(3)}–${(times[4] as number).toFixed(3)}, five times ${hits} landings), ${((times[2] as number) * (hits / passes / seeds) / 1000).toFixed(2)} ms a fight, ${(bytes / hits / 1024).toFixed(3)} KB allocated a landing`);
  }
}

function main(argv: readonly string[]): number {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { seeds: { type: "string", default: "4" }, seconds: { type: "string", default: "300" }, team: { type: "string", default: TEAM }, warm: { type: "string", default: "4" }, repeat: { type: "string", default: "2" }, generated: { type: "boolean", default: false }, cores: { type: "string", default: "1" } } });
  const [what, ...rest] = positionals;
  const seeds = Number(values.seeds);
  if (what === "census") return census(loadGameData()), 0;
  const f = readFight(values.team, Number(values.seconds));
  switch (what) {
    case "match":
      return match(f, seeds, values.generated) ? 0 : 1;
    case "source":
      return say(generatedSource(compileFight(f.data, f.scenario).model)), 0;
    case "rules":
      return rules(f, seeds) ? 0 : 1;
    case "compile":
      return compileBench(f, Math.max(5, Number(values.repeat))), 0;
    case "bench":
      return bench(f, rest.length ? rest : ["engine-presses", "lean-presses", "engine-rules", "lean-rules"], seeds, Number(values.warm), Number(values.repeat), Number(values.cores)), 0;
    case "fork":
      return fork(f, Number(values.repeat)), 0;
    default:
      process.stderr.write("run.ts match | rules | census | compile | source | bench <side>… (its header has the options)\n");
      return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
