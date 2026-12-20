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
// Usage: node scripts/probes/teammates/step-value.ts <rows.jsonl> [--reading <name>] [--per-operator]
//
// <rows.jsonl>: `node scripts/probes/teammates/teammate-steps.ts --rows <file>`'s output (under the lock);
// --reading: one of the file's readings by its name (default its first, "the defaults").

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import type { TeammateStepsRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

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

function main(argv: readonly string[]): number {
  const file = argv.find((a) => !a.startsWith("--") && argv[argv.indexOf(a) - 1] !== "--reading");
  if (!file) {
    process.stderr.write("step-value: name a rows file (teammate-steps.ts --rows)\n");
    return 2;
  }
  const data = loadGameData();
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { reading: string; run: TeammateStepsRun });
  const reading = argv.includes("--reading") ? argv[argv.indexOf("--reading") + 1] : lines[0]?.reading;
  const runs = lines.filter((l) => l.reading === reading).map((l) => l.run);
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
  const pct = (x: number, of: number) => `${x >= 0 ? "+" : ""}${((x / of) * 100).toFixed(1)}%`;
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
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
