// Accuracy round 74 (agent A, the teammates' damage deficit): where the forced run's teammate damage differs from the
// log's, from teammate-steps.ts's rows (no replay, seconds). Per operator and over all fights, the model's damage
// against the log's in the operator's free time, decomposed by replacing one factor of the log's at a time per
// (operator, skill): the step count (the model's steps at the log's skill mix and value), the skill mix (which chain
// steps: a full chain's later steps are worth more), the hits a step (a step cut before its hits land: the operator's
// own press at its logged frame cuts a step the model started a few frames before; the log shows no such step, it
// landed nothing), and the value a hit (the rest: the buffs, statuses and Stagger at the hit, and which of a step's
// hits landed). `--per-operator` prints every operator's line; the summary line and the hitless steps (each by what
// ended its free stretch, and the frames from its start to that end) always.
// 2026-12-20 (round 74, the 97 one-target development fights at 63499072): −5.8% damage (25.20 / 26.75 M): count
// +1.7%, mix +3.5%, hits a step −4.3%, value a hit −6.8%; 287 of the model's 8121 steps land nothing (combo 138,
// battle 57, the fight's end 45, ultimate 33 after them; a median 6 frames before it). The value a hit's matched part is
// `node scripts/probes/unaided/modifier-census.ts --teammates` (−4.8%: Staggered, the team's buffs and statuses).
//
// Usage: node scripts/probes/teammates/step-value.ts <rows.jsonl> [--reading <name>] [--operator <op>] [--per-operator]
//          [--pace] [--runs] [--consistency] [--by-length]
//
// <rows.jsonl>: `node scripts/probes/teammates/teammate-steps.ts --rows <file>`'s output (under the lock);
// --reading: one of the file's readings by its name (default its first, "the defaults"); --operator: every table of
// that operator alone (a name or id). The tables beside the decomposition (round 84, the round-74-a-teammates report
// point 2: six scratch scripts of round 74), each printed from the rows in seconds:
// --pace: a teammate chain's pace step to step, per operator and pair of steps the median start-to-start frames of each
//   side, inside one free stretch and one run (steps TEAMMATE_RUN_GAP_MS apart);
// --runs: per operator each side's runs a free minute, steps a run and the share that reach the Final Strike;
// --consistency: per operator, over the fights with at least 6 steps on either side, in how many the model is over or
//   under the log by more than 10% (steps with a hit, and damage), and the fights furthest off: a bias or a scatter;
// --by-length: the steps by free-stretch length (teammate-steps.ts's own table, for one operator with --operator).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { stretchLengthClass, tallyTeammates, TEAMMATE_RUN_GAP_MS, type TeammateSide, type TeammateStepsRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import { quantile, tallyLine } from "./teammate-steps.ts";

/** One side's tally of a skill: steps, landed hits, damage. */
interface Tally {
  n: number;
  h: number;
  d: number;
}

/** A damage gap's parts (the model's damage less the log's), each as damage. */
export interface ValueParts {
  readonly logged: number;
  readonly model: number;
  readonly count: number;
  readonly mix: number;
  readonly hitsAStep: number;
  readonly valueAHit: number;
}

/** The parts of one operator's gap from its skills' tallies (the log's and the model's). */
export function valueParts(skills: readonly { readonly log: Tally; readonly model: Tally }[]): ValueParts {
  const sum = (f: (x: { log: Tally; model: Tally }) => number) => skills.reduce((a, x) => a + f(x), 0);
  const [logged, model, ln, mn] = [sum((x) => x.log.d), sum((x) => x.model.d), sum((x) => x.log.n), sum((x) => x.model.n)];
  const counted = ln ? logged * (mn / ln) : 0;
  const atLogStep = sum((x) => x.model.n * (x.log.n ? x.log.d / x.log.n : x.model.n ? x.model.d / x.model.n : 0));
  const atLogHit = sum((x) => x.model.h * (x.log.h ? x.log.d / x.log.h : x.model.h ? x.model.d / x.model.h : 0));
  return { logged, model, count: counted - logged, mix: atLogStep - counted, hitsAStep: atLogHit - atLogStep, valueAHit: model - atLogHit };
}

type Row = TeammateStepsRun["rows"][number];
const SIDES = ["log", "model"] as const;
const short = (s: string) => s.replace(/^chr_\d+_[a-z0-9]+_/, "");

/** --pace: per operator and pair of consecutive steps (one free stretch, one run), each side's start-to-start frames. */
export function paceLines(runs: readonly TeammateStepsRun[], name: (op: string) => string): string[] {
  const by = new Map<string, { operator: string; pair: string; log: number[]; model: number[] }>();
  const gap = (TEAMMATE_RUN_GAP_MS * FPS) / 1000;
  for (const run of runs) for (const r of run.rows) for (const side of SIDES) {
    const list = r[side].list;
    for (const [i, b] of list.entries()) {
      const a = list[i - 1];
      if (!a || b.frame - a.last > gap || !r.free.some((w) => w.from <= a.frame && b.frame < w.to)) continue;
      const pair = `${short(a.skill)} → ${short(b.skill)}`;
      const e = by.get(`${r.operator}|${pair}`) ?? { operator: r.operator, pair, log: [], model: [] };
      e[side].push(b.frame - a.frame);
      by.set(`${r.operator}|${pair}`, e);
    }
  }
  const cell = (xs: readonly number[]) => (xs.length ? `${String(quantile(xs, 0.5)).padStart(4)} ×${String(xs.length).padEnd(5)}` : "   -       ");
  return [
    "A chain's pace step to step inside one run (median start-to-start frames ×pairs), the log | the model, the model's median less the log's:",
    ...[...by.values()].sort((a, b) => name(a.operator).localeCompare(name(b.operator)) || a.pair.localeCompare(b.pair)).map((e) => `  ${name(e.operator).padEnd(16)} ${e.pair.padEnd(28)} ${cell(e.log)} | ${cell(e.model)}${e.log.length && e.model.length ? `  ${((d) => `${d >= 0 ? "+" : ""}${d}`)(quantile(e.model, 0.5) - quantile(e.log, 0.5))}` : ""}`),
  ];
}

/** --runs: per operator each side's runs a free minute, steps a run and share of full chains. */
export function runLines(runs: readonly TeammateStepsRun[], name: (op: string) => string): string[] {
  type Acc = { free: number; log: { runs: number; steps: number; full: number }; model: { runs: number; steps: number; full: number } };
  const by = new Map<string, Acc>();
  const zero = () => ({ runs: 0, steps: 0, full: 0 });
  for (const run of runs) for (const r of run.rows) for (const k of r.freeFrames ? [r.operator, "all"] : []) {
    const e = by.get(k) ?? { free: 0, log: zero(), model: zero() };
    by.set(k, e);
    e.free += r.freeFrames;
    for (const side of SIDES) {
      const s: TeammateSide = r[side];
      e[side].runs += s.runs;
      e[side].steps += s.steps;
      e[side].full += s.fullRuns;
    }
  }
  const cell = (e: Acc, side: (typeof SIDES)[number]) => ((x) => `${((x.runs * 60 * FPS) / Math.max(1, e.free)).toFixed(2).padStart(5)} runs/min, ${(x.steps / Math.max(1, x.runs)).toFixed(2)} steps a run, ${((100 * x.full) / Math.max(1, x.runs)).toFixed(0).padStart(3)}% full`)(e[side]);
  return ["Runs a free minute, steps a run, runs reaching the Final Strike, the log | the model:", ...[...by].sort((a, b) => (a[0] === "all" ? 1 : b[0] === "all" ? -1 : b[1].free - a[1].free)).map(([k, e]) => `  ${(k === "all" ? k : name(k)).padEnd(16)} ${(e.free / FPS).toFixed(0).padStart(5)} s  ${cell(e, "log")} | ${cell(e, "model")}`)];
}

/** A fight's operator counts in --consistency only with this many steps on either side, and is off past this share. */
const CONSISTENCY_STEPS = 6;
const CONSISTENCY_SHARE = 0.1;

/** --consistency: per operator the fights the model is over, near and under the log, by steps with a hit and by damage, and the furthest off. */
export function consistencyLines(runs: readonly TeammateStepsRun[], name: (op: string) => string): string[] {
  const landed = (s: TeammateSide) => s.list.filter((x) => x.hits > 0).length;
  const by = new Map<string, { log: string; steps: number; damage: number }[]>();
  for (const run of runs) for (const r of run.rows as readonly Row[]) {
    const [l, m] = [landed(r.log), landed(r.model)];
    if (Math.max(l, m) < CONSISTENCY_STEPS || !l || !r.log.damage) continue;
    by.set(r.operator, [...(by.get(r.operator) ?? []), { log: run.log, steps: m / l - 1, damage: r.model.damage / r.log.damage - 1 }]);
  }
  const split = (xs: readonly number[]) => `${xs.filter((x) => x > CONSISTENCY_SHARE).length} over, ${xs.filter((x) => Math.abs(x) <= CONSISTENCY_SHARE).length} near, ${xs.filter((x) => x < -CONSISTENCY_SHARE).length} under (median ${pct(quantile(xs, 0.5), 1)})`;
  return [
    `Per operator, the fights with at least ${CONSISTENCY_STEPS} steps on a side where the model is over or under the log by more than ${100 * CONSISTENCY_SHARE}%, by steps with a hit; by damage; the three furthest off by damage:`,
    ...[...by].sort((a, b) => b[1].length - a[1].length || name(a[0]).localeCompare(name(b[0]))).map(([op, xs]) => `  ${name(op).padEnd(16)} ${String(xs.length).padStart(3)} fights  steps ${split(xs.map((x) => x.steps))}; damage ${split(xs.map((x) => x.damage))}; ${[...xs].sort((a, b) => Math.abs(b.damage) - Math.abs(a.damage)).slice(0, 3).map((x) => `${x.log} ${pct(x.damage, 1)}`).join(", ")}`),
  ];
}

/** --by-length: the steps by free-stretch length, as teammate-steps.ts tallies them. */
export function lengthLines(runs: readonly TeammateStepsRun[]): string[] {
  const t = tallyTeammates(runs, (_row, w) => stretchLengthClass(w));
  const order = ["under 2 s", "2–4 s", "4–8 s", "8–16 s", "16 s and over"];
  return ["Steps by free-stretch length (rows, free s; the log's steps, hits, damage; the model's steps, their share and its damage's):", ...order.filter((k) => t.has(k)).map((k) => tallyLine(k, [t.get(k)]))];
}

const pct = (x: number, of: number) => `${x >= 0 ? "+" : ""}${((x / of) * 100).toFixed(1)}%`;

function main(argv: readonly string[]): number {
  const valued = new Set(["--reading", "--operator"].flatMap((o) => (argv.includes(o) ? [argv.indexOf(o) + 1] : [])));
  const file = argv.find((a, i) => !a.startsWith("--") && !valued.has(i));
  if (!file) {
    process.stderr.write("step-value: name a rows file (teammate-steps.ts --rows)\n");
    return 2;
  }
  const data = loadGameData();
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { reading: string; run: TeammateStepsRun });
  const reading = argv.includes("--reading") ? argv[argv.indexOf("--reading") + 1] : lines[0]?.reading;
  const named = argv.includes("--operator") ? argv[argv.indexOf("--operator") + 1] : undefined;
  const only = named === undefined ? undefined : operatorId(data, named);
  const runs = lines.filter((l) => l.reading === reading).map((l) => (only === undefined ? l.run : { ...l.run, rows: l.run.rows.filter((r) => r.operator === only) }));
  const name = (op: string) => data.operators[op]?.name ?? op;
  const by = new Map<string, Map<string, { log: Tally; model: Tally }>>();
  const hitless = new Map<string, number>();
  const before: number[] = [];
  let steps = 0;
  for (const run of runs) {
    for (const r of run.rows) {
      const m = by.get(r.operator) ?? new Map<string, { log: Tally; model: Tally }>();
      by.set(r.operator, m);
      for (const side of ["log", "model"] as const) {
        for (const s of r[side].list) {
          const e = m.get(s.skill) ?? { log: { n: 0, h: 0, d: 0 }, model: { n: 0, h: 0, d: 0 } };
          e[side].n++;
          e[side].h += s.hits;
          e[side].d += s.damage;
          m.set(s.skill, e);
          if (side !== "model") continue;
          steps++;
          if (s.hits > 0) continue;
          const i = r.free.findIndex((w) => w.from <= s.frame && s.frame < w.to);
          const w = r.free[i];
          const what = !w ? "outside its free time" : w.to >= run.durationFrames - 1 ? "the fight's end" : (r.free[i + 1]?.after ?? "the fight's end");
          hitless.set(what, (hitless.get(what) ?? 0) + 1);
          if (w) before.push(w.to - s.frame);
        }
      }
    }
  }
  const line = (p: ValueParts) => `${pct(p.model - p.logged, p.logged)} (${(p.model / 1e6).toFixed(2)} / ${(p.logged / 1e6).toFixed(2)} M): count ${pct(p.count, p.logged)}, mix ${pct(p.mix, p.logged)}, hits a step ${pct(p.hitsAStep, p.logged)}, value a hit ${pct(p.valueAHit, p.logged)}`;
  const parts = [...by].map(([op, m]) => [op, valueParts([...m.values()])] as const).filter(([, p]) => p.logged > 0);
  const all = parts.reduce((a, [, p]) => ({ logged: a.logged + p.logged, model: a.model + p.model, count: a.count + p.count, mix: a.mix + p.mix, hitsAStep: a.hitsAStep + p.hitsAStep, valueAHit: a.valueAHit + p.valueAHit }), { logged: 0, model: 0, count: 0, mix: 0, hitsAStep: 0, valueAHit: 0 });
  process.stdout.write(`${runs.length} fights, reading ${reading}; the model's teammate damage against the log's in the free time, each factor of the log's replaced in turn per operator and skill:\n`);
  if (argv.includes("--per-operator")) for (const [op, p] of parts.sort((a, b) => a[1].model - a[1].logged - (b[1].model - b[1].logged))) process.stdout.write(`  ${name(op).padEnd(16)} ${line(p)}\n`);
  process.stdout.write(`all: ${line(all)}\n`);
  before.sort((a, b) => a - b);
  const q = (p: number) => before[Math.floor(p * (before.length - 1))] ?? NaN;
  const n = [...hitless.values()].reduce((a, x) => a + x, 0);
  process.stdout.write(`the model's steps that land nothing: ${n} of ${steps}; by the busy stretch after their free stretch: ${[...hitless].sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${x}`).join(", ")}; frames from the step's start to its free stretch's end: median ${q(0.5)} (quartiles ${q(0.25)}–${q(0.75)})\n`);
  const tables: readonly (readonly [string, () => string[]])[] = [["--pace", () => paceLines(runs, name)], ["--runs", () => runLines(runs, name)], ["--consistency", () => consistencyLines(runs, name)], ["--by-length", () => lengthLines(runs)]];
  for (const [flag, table] of tables) if (argv.includes(flag)) process.stdout.write(`${table().join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
