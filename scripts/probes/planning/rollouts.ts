// Probe (scripts/probes/README.md): round 85 (2026-12-21, the owner's idea: let the tree search find what improves the
// DPS, then match rules to it). What single decisions other than a rule list's own are worth, at the states its own
// fights reach (engine planning/rollout.ts): the list played (seeds from `--first`, full energy and from zero), and at
// each firing and each sampled moment between them the fight gone on from there with a rule held for a few seconds, or
// with a button pressed that could start, the list playing on; the damage up to each horizon against the list's own.
//
//   collect   writes a JSON line per decision ({"kind":"decision"}: start, seed, frame, rule, the cues that held, the
//             state's numbers) and per deviation tried there ({"kind":"rollout"}: the gain in damage at each horizon, on
//             the run's own future, and with --fresh k on k futures it hasn't seen, a row each).
//   report    reads such a file: per rule and hold, per rule and button pressed instead, the mean gain ± se per
//             decision by horizon, in seconds of the list's DPS.
//   headroom  reads a file made with --fresh: what the best deviation at a decision is worth, picked with hindsight
//             (the run's own future), and picked on half the fresh futures and valued on the other half.
//
// Usage: node scripts/probes/planning/rollouts.ts collect --team <example> | --scenario <file> --rules <file> --out <file.jsonl>
//          [--zero-of <example>] [--seeds n] [--first s] [--sample s] [--holds 2,5,10] [--horizons 10,20,30,45,60]
//          [--every n] [--fresh k] [--tree s] [--max-presses n] [--workers n]
//        node scripts/probes/planning/rollouts.ts report|headroom <file.jsonl>…
//   --team        an examples/ team (its scenario, its -zero companion and its rules)
//   --scenario    another scenario of that team (a gear variant); its second start has the companion's start energy
//   --rules       another list
//   --seeds       fights per start (default 4), from seed --first (default 5001: no search and no comparison plays it)
//   --sample      seconds between the moments sampled where no rule fired (default 3; 0: only firings)
//   --holds       the holds tried of a rule that fired, in seconds
//   --every       only every n-th decision (default 1)
//   --fresh       futures per deviation the list's run hasn't seen (default 0), beside the run's own
//   --tree        also the beam search's best rotation of so many seconds from there (treeBranch), then the list
//   --workers     processes (default 1). Heavy: under `node scripts/with-lock.ts --workers <n> --expect <min>`
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { describeCue, describeRule, describeStep, framesOf, guideCues, rollout, rulesScenario, stepsOf, traceList, treeBranch, type Decision, type Deviation, type GameData, type PolicyCue, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { variantSecondStart } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../../..");

export interface DecisionRow {
  readonly kind: "decision";
  readonly id: string;
  readonly start: "full" | "zero";
  readonly seed: number;
  readonly frame: number;
  readonly rule: number | null;
  readonly startable: readonly string[];
  /** Indices of the cues that held. */
  readonly cues: readonly number[];
  readonly hidden: Readonly<Record<string, number>>;
}

export interface RolloutRow {
  readonly kind: "rollout";
  readonly id: string;
  /** `hold <s>` or `press <step>`. */
  readonly what: string;
  /** The future played: "own", or a fresh seed. */
  readonly future: number | "own";
  /** Damage against the list's own on the same future, at each horizon. */
  readonly gain: readonly number[];
}

export interface HeadRow {
  readonly kind: "head";
  readonly list: readonly string[];
  readonly cues: readonly string[];
  readonly horizons: readonly number[];
}

/** The setup's own row: how much the list deals (its DPS over the traced fights), for gains in seconds of it. */
export interface FightRow {
  readonly kind: "fight";
  readonly start: "full" | "zero";
  readonly seed: number;
  readonly dps: number;
  readonly decisions: number;
  readonly cpu: number;
  readonly rollouts: number;
}

/** The cues a guard may read: the guided search's and finer SP, Stagger, gauge and stack levels. */
export function rolloutCues(data: GameData, team: readonly string[]): PolicyCue[] {
  const base = guideCues(data, team);
  const more: PolicyCue[] = [{ sp: { atLeast: 150 } }, { sp: { atLeast: 250 } }, { stagger: { atLeast: 30 } }, { vulnerable: { atLeast: 2 } }, { vulnerable: { atLeast: 3 } }, { vulnerable: { atLeast: 4 } }, { infliction: { atLeast: 1 } }, { infliction: { atLeast: 2 } }, { infliction: { atLeast: 3 } }, { infliction: { atLeast: 4 } }];
  for (const op of team) for (const n of [25, 75]) more.push({ energy: { operator: op, atLeast: n } });
  for (const op of team) more.push({ comboCooldown: op });
  return [...base, ...more];
}

/** A press as a deviation's name. */
const pressName = (data: GameData, s: Decision["startable"][number]) => describeStep(data, s);

/** The deviations tried at a decision: the rule that fired held, and each button that could start pressed first (but the rule's own). */
export function deviationsAt(data: GameData, list: RuleList, d: Decision, holds: readonly number[], maxPresses = Infinity): { readonly what: string; readonly dev: Deviation }[] {
  const out: { what: string; dev: Deviation }[] = [];
  const own = d.rule === null ? undefined : stepsOf(list.rules[d.rule] as RuleList["rules"][number])[0];
  if (d.rule !== null) for (const s of holds) out.push({ what: `hold ${s}`, dev: { hold: [{ rule: d.rule, frames: framesOf(s) }] } });
  for (const step of d.startable.filter((s) => !(own && own.operator === s.operator && own.cast === s.cast)).slice(0, maxPresses)) out.push({ what: `press ${pressName(data, step)}`, dev: { press: [step] } });
  return out;
}

interface Setup {
  readonly data: GameData;
  readonly starts: readonly { readonly name: "full" | "zero"; readonly scenario: TimelineScenario }[];
  readonly list: RuleList;
}

/** The two starts and the list `--team`, `--scenario` and `--rules` name. */
export function setupOf(v: { readonly team?: string | undefined; readonly scenario?: string | undefined; readonly rules?: string | undefined }): Setup {
  const data = loadGameData();
  if (!v.team) throw new Error("--team <example>: an examples/ team (its companion gives the second start)");
  const at = (f: string) => join(ROOT, "examples", f);
  const example = readScenario(at(`${v.team}.scenario.json`));
  const zero = readScenario(at(`${v.team}-zero.scenario.json`));
  const given = v.scenario ? readScenario(v.scenario) : example;
  const second = v.scenario ? variantSecondStart(given, zero) : zero;
  return { data, starts: [{ name: "full", scenario: rulesScenario(data, given) }, { name: "zero", scenario: rulesScenario(data, second) }], list: readRules(v.rules ?? at(`${v.team}.rules.json`), data, given.team) };
}

interface CollectOptions {
  readonly seeds: number;
  readonly first: number;
  readonly sample: number;
  readonly holds: readonly number[];
  readonly horizons: readonly number[];
  readonly every: number;
  readonly fresh: number;
  readonly tree: number;
  readonly maxPresses: number;
}

/** One traced fight and its rollouts, as rows. */
export function collectFight(s: Setup, start: Setup["starts"][number], seed: number, o: CollectOptions): (DecisionRow | RolloutRow | FightRow)[] {
  const c0 = process.cpuUsage();
  const { data, list } = s;
  const cues = rolloutCues(data, start.scenario.team.map((b) => b.operator));
  const frames = o.horizons.map((h) => framesOf(h));
  const last = frames.at(-1) as number;
  const scenario = { ...start.scenario, options: { ...start.scenario.options, seed } };
  const t = traceList(data, scenario, list, { seed }, { cues, sampleEvery: framesOf(o.sample), before: scenario.durationFrames - last });
  const rows: (DecisionRow | RolloutRow | FightRow)[] = [];
  let n = 0;
  t.decisions.forEach((d, i) => {
    if ((i + seed) % o.every !== 0) return;
    const id = `${start.name}:${seed}:${d.frame}`;
    rows.push({ kind: "decision", id, start: start.name, seed, frame: d.frame, rule: d.rule, startable: d.startable.map((x) => pressName(data, x)), cues: d.cues.flatMap((x, j) => (x ? [j] : [])), hidden: Object.fromEntries(Object.entries(d.hidden).map(([k, v]) => [k, Math.round(v * 100) / 100])) });
    const futures: (number | "own")[] = ["own", ...Array.from({ length: o.fresh }, (_, k) => 100_000 + seed * 1000 + i * 50 + k)];
    const base = futures.map((f) => (f === "own" ? frames.map((h) => t.damageAt(d.frame + h) - t.damageAt(d.frame)) : (n++, rollout(data, scenario, list, { seed }, d.fork, null, frames, f))));
    const devs = [...deviationsAt(data, list, d, o.holds, o.maxPresses), ...(o.tree > 0 ? [{ what: `tree ${o.tree} s`, dev: { rotation: treeBranch(data, scenario, t.run, d.frame, o.tree) } }] : [])];
    for (const { what, dev } of devs) {
      futures.forEach((f, k) => {
        n++;
        const r = rollout(data, scenario, list, { seed }, d.fork, dev, frames, f === "own" ? undefined : f);
        rows.push({ kind: "rollout", id, what, future: f, gain: r.map((x, j) => Math.round(x - ((base[k] as number[])[j] as number))) });
      });
    }
  });
  const c = process.cpuUsage(c0);
  rows.push({ kind: "fight", start: start.name, seed, dps: t.run.sustainedDps, decisions: t.decisions.length, cpu: (c.user + c.system) / 1e6, rollouts: n });
  return rows;
}

const numbers = (s: string) => s.split(",").map(Number);

async function collect(argv: readonly string[]): Promise<void> {
  const { values: v } = parseArgs({ args: [...argv], options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, out: { type: "string" }, seeds: { type: "string" }, first: { type: "string" }, sample: { type: "string" }, holds: { type: "string" }, horizons: { type: "string" }, every: { type: "string" }, fresh: { type: "string" }, tree: { type: "string" }, "max-presses": { type: "string" }, workers: { type: "string" }, shard: { type: "string" } } });
  if (!v.out) throw new Error("--out <file.jsonl>");
  const o: CollectOptions = { seeds: Number(v.seeds ?? 4), first: Number(v.first ?? 5001), sample: Number(v.sample ?? 3), holds: numbers(v.holds ?? "2,5,10"), horizons: numbers(v.horizons ?? "10,20,30,45,60"), every: Number(v.every ?? 1), fresh: Number(v.fresh ?? 0), tree: Number(v.tree ?? 0), maxPresses: Number(v["max-presses"] ?? 99) };
  const workers = Number(v.workers ?? 1);
  if (v.shard === undefined) {
    const s = setupOf(v);
    const head: HeadRow = { kind: "head", list: s.list.rules.map((r) => describeRule(s.data, r, s.list.sets)), cues: rolloutCues(s.data, (s.starts[0] as Setup["starts"][number]).scenario.team.map((b) => b.operator)).map((c) => describeCue(s.data, c)), horizons: o.horizons };
    writeFileSync(v.out, `${JSON.stringify(head)}\n`);
    if (workers > 1) {
      const codes = await Promise.all(Array.from({ length: workers }, (_, i) => new Promise<number>((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), "collect", ...argv, "--shard", `${i}/${workers}`], { stdio: "inherit" }).on("exit", (c) => done(c ?? 1)))));
      if (codes.some((c) => c !== 0)) throw new Error(`a worker failed (${codes.join(", ")})`);
      return;
    }
  }
  const [k, of] = (v.shard ?? "0/1").split("/").map(Number) as [number, number];
  const s = setupOf(v);
  let i = 0;
  for (let seed = o.first; seed < o.first + o.seeds; seed++) {
    for (const start of s.starts) {
      if (i++ % of !== k) continue;
      const rows = collectFight(s, start, seed, o);
      appendFileSync(v.out, `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
      const f = rows.at(-1) as FightRow;
      process.stderr.write(`${start.name} ${seed}: ${f.decisions} decisions, ${f.rollouts} rollouts, ${f.cpu.toFixed(0)} s CPU\n`);
    }
  }
}

export interface Collected {
  readonly head: HeadRow;
  readonly decisions: ReadonlyMap<string, DecisionRow>;
  readonly rollouts: readonly RolloutRow[];
  readonly fights: readonly FightRow[];
}

/** Collected files read back (one list's: their heads must agree). */
export function readCollected(files: readonly string[]): Collected {
  let head: HeadRow | null = null;
  const decisions = new Map<string, DecisionRow>();
  const rollouts: RolloutRow[] = [];
  const fights: FightRow[] = [];
  for (const f of files) {
    for (const line of readFileSync(f, "utf8").split("\n")) {
      if (!line) continue;
      const r = JSON.parse(line) as HeadRow | DecisionRow | RolloutRow | FightRow;
      if (r.kind === "head") {
        if (head && JSON.stringify(head) !== JSON.stringify(r)) throw new Error(`${f}: another list or other horizons than the first file's`);
        head = r;
      } else if (r.kind === "decision") decisions.set(r.id, r);
      else if (r.kind === "rollout") rollouts.push(r);
      else fights.push(r);
    }
  }
  if (!head) throw new Error("no head line");
  return { head, decisions, rollouts, fights };
}

export function meanSe(xs: readonly number[]): { readonly n: number; readonly mean: number; readonly sd: number; readonly se: number } {
  const n = xs.length;
  const mean = xs.reduce((a, x) => a + x, 0) / Math.max(1, n);
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  return { n, mean, sd, se: sd / Math.sqrt(Math.max(1, n)) };
}

function report(files: readonly string[]): void {
  const c = readCollected(files);
  const dps = c.fights.reduce((a, f) => a + f.dps, 0) / c.fights.length;
  const cpu = c.fights.reduce((a, f) => a + f.cpu, 0);
  const total = c.fights.reduce((a, f) => a + f.rollouts, 0);
  process.stdout.write(`${c.fights.length} fights, ${c.decisions.size} decisions, ${total} rollouts, ${cpu.toFixed(0)} s CPU; the list's sustained DPS ${dps.toFixed(0)}. Gains in seconds of it per decision (mean ± se), by horizon ${c.head.horizons.join(" / ")} s; sd at each horizon in brackets.\n`);
  const groups = new Map<string, number[][]>();
  for (const r of c.rollouts) {
    const d = c.decisions.get(r.id) as DecisionRow;
    const k = `${d.rule === null ? "between" : String(d.rule + 1).padStart(2)}|${r.what}`;
    const g = groups.get(k) ?? groups.set(k, c.head.horizons.map(() => [])).get(k)!;
    r.gain.forEach((x, j) => (g[j] as number[]).push(x / dps));
  }
  let shown = "";
  for (const [k, g] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [rule, what] = k.split("|") as [string, string];
    if (rule !== shown) process.stdout.write(`\n${rule === "between" ? "Between the firings" : `Rule ${rule}: ${c.head.list[Number(rule) - 1]}`}\n`);
    shown = rule;
    const cells = g.map((xs) => meanSe(xs));
    process.stdout.write(`  ${what.padEnd(60)} n ${String(cells[0]!.n).padStart(4)}  ${cells.map((m) => `${m.mean >= 0 ? "+" : ""}${m.mean.toFixed(2)} ± ${m.se.toFixed(2)} (${m.sd.toFixed(1)})`).join("  ")}\n`);
  }
}

/**
 * What the best deviation at a decision is worth in seconds of the list's DPS (0 where none gains: the list's own
 * decision), at horizon `j`: `hindsight` picked and valued on the run's own future; `seen` that pick on the fresh
 * futures; `honest` picked by the mean over half the fresh futures (over `z` standard errors), valued on the other half.
 */
export function headroomOf(byDeviation: ReadonlyMap<string, { readonly own: number; readonly fresh: readonly number[] }>, z = 1): { readonly hindsight: number; readonly seen: number; readonly honest: number; readonly picked: string | null } {
  const all = [...byDeviation];
  const best = all.reduce<(typeof all)[number] | null>((a, x) => (x[1].own > Math.max(0, a?.[1].own ?? 0) ? x : a), null);
  const halves = [0, 1].map((h) => {
    let pick: { what: string; score: number; value: number } | null = null;
    for (const [what, r] of all) {
      const m = meanSe(r.fresh.filter((_, i) => i % 2 === h));
      const score = m.mean - z * m.se;
      if (score > Math.max(0, pick?.score ?? 0)) pick = { what, score, value: meanSe(r.fresh.filter((_, i) => i % 2 !== h)).mean };
    }
    return pick;
  });
  return { hindsight: best?.[1].own ?? 0, seen: best ? meanSe(best[1].fresh).mean : 0, honest: ((halves[0]?.value ?? 0) + (halves[1]?.value ?? 0)) / 2, picked: halves[0]?.what ?? halves[1]?.what ?? null };
}

function headroom(files: readonly string[]): void {
  const c = readCollected(files);
  const dps = c.fights.reduce((a, f) => a + f.dps, 0) / c.fights.length;
  const perFight = c.fights.reduce((a, f) => a + f.decisions, 0) / c.fights.length;
  const isTree = (w: string) => w.startsWith("tree");
  const sets: [string, (w: string) => boolean][] = [["one decision (holds and presses)", (w) => !isTree(w)], ["the tree's stretch", isTree], ["either", () => true]];
  process.stdout.write(`${c.fights.length} fights, ${c.decisions.size} decisions read of ${perFight.toFixed(0)} a fight; seconds of the list's DPS (${dps.toFixed(0)}) per decision, mean ± se.\n`);
  c.head.horizons.forEach((h, j) => {
    process.stdout.write(`\nHorizon ${h} s\n`);
    for (const [label, keep] of sets) {
      const by = new Map<string, Map<string, { own: number; fresh: number[] }>>();
      for (const r of c.rollouts) {
        if (!keep(r.what)) continue;
        const m = by.get(r.id) ?? by.set(r.id, new Map()).get(r.id)!;
        const x = m.get(r.what) ?? m.set(r.what, { own: 0, fresh: [] }).get(r.what)!;
        const g = (r.gain[j] as number) / dps;
        if (r.future === "own") x.own = g;
        else x.fresh.push(g);
      }
      if (by.size === 0) continue;
      const rs = [...by.values()].map((m) => headroomOf(m));
      // One-way variance components: the spread of the deviations' true means against a future's noise.
      const groups = [...by.values()].flatMap((m) => [...m.values()].map((x) => meanSe(x.fresh))).filter((m) => m.n > 1);
      const within = groups.reduce((a, m) => a + m.sd ** 2, 0) / groups.length;
      const between = Math.max(0, meanSe(groups.map((m) => m.mean)).sd ** 2 - within / (groups[0]?.n ?? 1));
      const f = (xs: readonly number[]) => ((m) => `${m.mean >= 0 ? "+" : ""}${m.mean.toFixed(2)} ± ${m.se.toFixed(2)}`)(meanSe(xs));
      process.stdout.write(`  ${label.padEnd(34)} with hindsight ${f(rs.map((x) => x.hindsight))}; that pick on fresh futures ${f(rs.map((x) => x.seen))}; picked on fresh futures ${f(rs.map((x) => x.honest))} (picks at ${((100 * rs.filter((x) => x.picked !== null).length) / rs.length).toFixed(0)}%); a deviation's mean ${f(groups.map((m) => m.mean))}, true sd ${Math.sqrt(between).toFixed(1)}, a future's ${Math.sqrt(within).toFixed(1)}\n`);
    }
  });
}

async function main(argv: readonly string[]): Promise<void> {
  const [cmd, ...rest] = argv;
  if (cmd === "collect") await collect(rest);
  else if (cmd === "report") report(rest);
  else if (cmd === "headroom") headroom(rest);
  else throw new Error("collect, report or headroom (--help)");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main(process.argv.slice(2));
}
