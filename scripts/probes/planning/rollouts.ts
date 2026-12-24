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
//   improve   plays whole fights that take the better decision at every moment, honestly: at each decision the
//             deviations are played on fresh futures (--first-futures, then --futures more for those ahead), the best one over
//             a standard error above zero is made, and the fight goes on under its own seed, which no pick saw. The
//             gain over the list on the same seeds is what a player who knew each state's odds would add.
//   explain   reads files of collect: what tells the good holds of a rule (--rule n --what "hold 5"), or the good presses of
//             a button (--what "press Rossi's battle skill"), from the bad ones: each cue's two means, and the state's
//             numbers no cue says (a buff's seconds left) that go with the gain. (--team …: for files made before the
//             moments carried the presses just made.)
//   propose   reads files of collect, prints the rule edits their deviations speak for (engine planning/
//             ruleproposals.ts), and with --play plays them against the list: 3 seeds each, those not below zero there
//             6, the best four 32 (both starts, common seeds from 1), and the best one that passes 48 from 3001.
//   search    the same in rounds from a list, the deviations sampled afresh on each kept list (cli rolloutedits.ts: the
//             guided search's own source of them), nothing else proposing; then 48 seeds from 3001 and the example checks.
//
// Usage: node scripts/probes/planning/rollouts.ts collect --team <example> | --scenario <file> --rules <file> --out <file.jsonl>
//          [--zero-of <example>] [--seeds n] [--first s] [--sample s] [--holds 2,5,10] [--horizons 10,20,30,45,60]
//          [--every n] [--fresh k] [--tree s] [--workers n]
//        node scripts/probes/planning/rollouts.ts report|headroom <file.jsonl>…
//        node scripts/probes/planning/rollouts.ts propose <file.jsonl>… --team … [--horizon s] [--most n] [--play] [--workers n] [--save <file.rules.json>]
//   --team        an examples/ team (its scenario, its -zero companion and its rules)
//   --scenario    another scenario of that team (a gear variant); its second start has the companion's start energy
//   --rules       another list
//   --seeds       fights per start (default 4), from seed --first (default 5001: no search and no comparison plays it)
//   --sample      seconds between the moments sampled where no rule fired (default 3; 0: only firings)
//   --holds       the holds tried of a rule that fired, in seconds
//   --every       only every n-th decision (default 1)
//   --fresh       futures per deviation the list's run hasn't seen (default 0), beside the run's own
//   --tree        also the beam search's best rotation of so many seconds from there (treeBranch), then the list
//        node scripts/probes/planning/rollouts.ts improve --team … --out <file.jsonl> [--seeds n] [--first s] [--horizon 45] [--first-futures 4] [--futures 12] [--holds …] [--sample s] [--workers n]
//        node scripts/probes/planning/rollouts.ts search --team … [--rules <list>] [--rounds 3] [--fights 3] [--most 24] [--guided] [--player tight|logs|casual] [--workers n] [--save <file.rules.json>]
//   --fights      (search) the fights sampled per start and round
//   --guided      (search) the guided search at its defaults from the same list instead, for its CPU and its list's gain
//   --horizon     (improve: one horizon, default 45) the horizons a deviation's gain is read at, their mean (default 30,45,60: a taper, less of the last
//                 seconds' noise)
//   --workers     processes (default 1). Heavy: under `node scripts/with-lock.ts --workers <n> --expect <min>`
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { describeCue, describeRule, describeStep, deviationsAt, framesOf, judgeEdit, rolloutCues, learnability, pairedGain, proposeRules, resolveRuleList, startsObjective, deviate, playRules, type DeviationSample, type PolicyFork, type PolicyStep, type RuleProposal, rollout, rulesScenario, traceList, treeBranch, type Decision, type Deviation, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { ruleListText, variantSecondStart } from "../../../packages/cli/src/rules.ts";
import { playOptionsOf, playSettings, seedJobs, type PlayOptions } from "../../../packages/cli/src/diagnose.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { runRulesJobs, type RulesJob } from "../../../packages/cli/src/rulespool.ts";
import { SearchRuns, exampleChecks } from "../../../packages/cli/src/ruleruns.ts";
import { rolloutEdits } from "../../../packages/cli/src/rolloutedits.ts";
import { guidedOutList, guidedSearch } from "../../../packages/cli/src/guided.ts";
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
  readonly recent?: readonly string[];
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


/** A press as a deviation's name. */
const pressName = (data: GameData, s: Decision["startable"][number]) => describeStep(data, s);

/** deviationsAt's deviations with the names the rows carry. */
const named = (data: GameData, list: RuleList, d: Decision, holds: readonly number[]): { readonly what: string; readonly dev: Deviation }[] =>
  deviationsAt(list, d, holds).map((x) => ({ what: x.press ? `press ${pressName(data, x.press)}` : `hold ${x.hold}`, dev: x.dev }));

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
    rows.push({ kind: "decision", id, start: start.name, seed, frame: d.frame, rule: d.rule, startable: d.startable.map((x) => pressName(data, x)), recent: d.recent.map((x) => pressName(data, x)), cues: d.cues.flatMap((x, j) => (x ? [j] : [])), hidden: Object.fromEntries(Object.entries(d.hidden).map(([k, v]) => [k, Math.round(v * 100) / 100])) });
    const futures: (number | "own")[] = ["own", ...Array.from({ length: o.fresh }, (_, k) => 100_000 + seed * 1000 + i * 50 + k)];
    const base = futures.map((f) => (f === "own" ? frames.map((h) => t.damageAt(d.frame + h) - t.damageAt(d.frame)) : (n++, rollout(data, scenario, list, { seed }, d.fork, null, frames, f))));
    const devs = [...named(data, list, d, o.holds), ...(o.tree > 0 ? [{ what: `tree ${o.tree} s`, dev: { rotation: treeBranch(data, scenario, t.run, d.frame, o.tree) } }] : [])];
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
  const { values: v } = parseArgs({ args: [...argv], options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, out: { type: "string" }, seeds: { type: "string" }, first: { type: "string" }, sample: { type: "string" }, holds: { type: "string" }, horizons: { type: "string" }, every: { type: "string" }, fresh: { type: "string" }, tree: { type: "string" }, workers: { type: "string" }, shard: { type: "string" } } });
  if (!v.out) throw new Error("--out <file.jsonl>");
  const o: CollectOptions = { seeds: Number(v.seeds ?? 4), first: Number(v.first ?? 5001), sample: Number(v.sample ?? 3), holds: numbers(v.holds ?? "2,5,10"), horizons: numbers(v.horizons ?? "10,20,30,45,60"), every: Number(v.every ?? 1), fresh: Number(v.fresh ?? 0), tree: Number(v.tree ?? 0) };
  const workers = Number(v.workers ?? 1);
  if (v.shard === undefined) {
    const s = setupOf(v);
    const head: HeadRow = { kind: "head", list: s.list.rules.map((r) => describeRule(s.data, r, s.list.sets)), cues: rolloutCues(s.data, (s.starts[0] as Setup["starts"][number]).scenario.team.map((b) => b.operator)).map((c) => describeCue(s.data, c)), horizons: o.horizons };
    writeFileSync(v.out, `${JSON.stringify(head)}\n`);
    if (workers > 1) return shards("collect", argv, workers);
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

function explain(argv: readonly string[]): void {
  const { values: v, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, rule: { type: "string" }, what: { type: "string" }, top: { type: "string" } } });
  if (!v.what) throw new Error("--what <hold 5|press …> (as report prints it)");
  const c = v.team ? withRecent(setupOf(v), readCollected(positionals)) : readCollected(positionals);
  const top = Number(v.top ?? 12);
  const dps = c.fights.reduce((a, f) => a + f.dps, 0) / c.fights.length;
  const js = [30, 45, 60].map((h) => c.head.horizons.indexOf(h)).filter((j) => j >= 0);
  const rows = c.rollouts.flatMap((r) => {
    const d = c.decisions.get(r.id) as DecisionRow;
    return r.what !== v.what || r.future !== "own" || (v.rule !== undefined && d.rule !== Number(v.rule) - 1) ? [] : [{ d, gain: js.reduce((a, j) => a + (r.gain[j] as number), 0) / js.length / dps }];
  });
  const words = (xs: readonly number[]) => ((m) => `${m.mean >= 0 ? "+" : ""}${m.mean.toFixed(2)} ± ${m.se.toFixed(2)} (n ${m.n})`)(meanSe(xs));
  process.stdout.write(`${v.rule ? `Rule ${v.rule} (${c.head.list[Number(v.rule) - 1]}), ` : ""}${v.what}: ${words(rows.map((r) => r.gain))} s of the list's DPS.\n`);
  const two = (label: string, held: (d: DecisionRow) => boolean) => {
    const on = rows.filter((r) => held(r.d)).map((r) => r.gain);
    const off = rows.filter((r) => !held(r.d)).map((r) => r.gain);
    if (on.length < 6 || off.length < 6) return [];
    const [a, b] = [meanSe(on), meanSe(off)];
    return [{ z: (a.mean - b.mean) / Math.hypot(a.se, b.se), line: `${label}: held ${words(on)}, not ${words(off)}` }];
  };
  const recents = [...new Set(rows.flatMap((r) => r.d.recent ?? []))];
  const cues = [...c.head.cues.flatMap((cue, i) => two(cue, (d) => d.cues.includes(i))), ...recents.flatMap((p) => two(`just after ${p}`, (d) => (d.recent ?? []).includes(p)))];
  for (const x of cues.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, top)) process.stdout.write(`  z ${x.z.toFixed(1).padStart(5)}  ${x.line}\n`);
  process.stdout.write("The state's numbers, by their correlation with the gain:\n");
  const gains = meanSe(rows.map((r) => r.gain));
  const cor = [...new Set(rows.flatMap((r) => Object.keys(r.d.hidden)))].flatMap((k) => {
    const x = meanSe(rows.map((r) => r.d.hidden[k] ?? 0));
    if (x.sd < 1e-9) return [];
    const rho = rows.reduce((a, r) => a + ((r.d.hidden[k] ?? 0) - x.mean) * (r.gain - gains.mean), 0) / ((x.n - 1) * x.sd * gains.sd);
    return [{ k, rho, t: rho * Math.sqrt((x.n - 2) / Math.max(1e-9, 1 - rho * rho)) }];
  });
  for (const x of cor.sort((a, b) => Math.abs(b.t) - Math.abs(a.t)).slice(0, top)) process.stdout.write(`  t ${x.t.toFixed(1).padStart(5)}  r ${x.rho.toFixed(2).padStart(5)}  ${x.k}\n`);
}

export interface ImproveOptions {
  readonly horizon: number;
  readonly firstFutures: number;
  readonly futures: number;
  readonly holds: readonly number[];
  readonly sample: number;
}

export interface ImprovedFight {
  readonly start: "full" | "zero";
  readonly seed: number;
  /** Sustained DPS of the list and of the improved fight, on the seed. */
  readonly list: number;
  readonly improved: number;
  readonly decisions: number;
  readonly picks: readonly { readonly frame: number; readonly rule: number | null; readonly what: string; readonly gain: number }[];
  readonly rollouts: number;
  readonly cpu: number;
}

/** One fight played with the better decision at every moment, picked on futures the fight never plays (improve). */
export function improveFight(s: Setup, start: Setup["starts"][number], seed: number, o: ImproveOptions): ImprovedFight {
  const c0 = process.cpuUsage();
  const { data, list } = s;
  const scenario = { ...start.scenario, options: { ...start.scenario.options, seed } };
  const end = scenario.durationFrames;
  const base = playRules(data, scenario, list, { seed });
  const picks: ImprovedFight["picks"][number][] = [];
  let fork: PolicyFork | undefined;
  let after = -1;
  let decisions = 0;
  let n = 0;
  for (let window = framesOf(8); ; ) {
    const from = fork?.frame ?? 0;
    // The moments ahead of the fork, on the fight's own seed: the next one is all that is taken from it.
    const t = traceList(data, scenario, list, { seed, ...(fork ? { from: fork } : {}), until: from + window }, { sampleEvery: framesOf(o.sample), before: end - framesOf(5) });
    const d: Decision | undefined = t.decisions.find((x) => x.frame > after && (x.rule !== null || x.frame >= after + framesOf(o.sample)));
    if (!d) {
      if (from + window >= end) break;
      window *= 2;
      continue;
    }
    window = framesOf(8);
    decisions++;
    const h = [framesOf(o.horizon)];
    const seeds = Array.from({ length: o.firstFutures + o.futures }, (_, k) => 200_000 + seed * 100_000 + decisions * 50 + k);
    const value = (dev: Deviation | null, k: number) => (n++, rollout(data, scenario, list, { seed }, d.fork, dev, h, seeds[k] as number)[0] as number);
    const devs = named(data, list, d, o.holds).map((x) => ({ ...x, gains: [] as number[] }));
    const own: number[] = [];
    let ahead = devs;
    for (const [a, b] of [[0, o.firstFutures], [o.firstFutures, seeds.length]] as const) {
      if (ahead.length === 0) break;
      for (let k = a; k < b; k++) {
        own[k] = value(null, k);
        for (const x of ahead) x.gains.push(value(x.dev, k) - (own[k] as number));
      }
      ahead = ahead.filter((x) => meanSe(x.gains).mean > 0);
    }
    const best = ahead.map((x) => ({ x, m: meanSe(x.gains) })).filter(({ m }) => m.mean > m.se).sort((a, b) => b.m.mean - a.m.mean)[0];
    if (best) picks.push({ frame: d.frame, rule: d.rule, what: best.x.what, gain: Math.round(best.m.mean) });
    fork = deviate(d.fork, best?.x.dev ?? null);
    after = d.frame;
  }
  const improved = playRules(data, scenario, list, { seed, ...(fork ? { from: fork } : {}) });
  const c = process.cpuUsage(c0);
  return { start: start.name, seed, list: base.sustainedDps, improved: improved.sustainedDps, decisions, picks, rollouts: n, cpu: (c.user + c.system) / 1e6 };
}

/** The command's own processes, one per shard (`<name> … --shard i/n`), all of which must succeed. */
async function shards(name: string, argv: readonly string[], workers: number): Promise<void> {
  const codes = await Promise.all(Array.from({ length: workers }, (_, i) => new Promise<number>((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), name, ...argv, "--shard", `${i}/${workers}`], { stdio: "inherit" }).on("exit", (c) => done(c ?? 1)))));
  if (codes.some((c) => c !== 0)) throw new Error(`a worker failed (${codes.join(", ")})`);
}

async function improve(argv: readonly string[]): Promise<void> {
  const { values: v } = parseArgs({ args: [...argv], options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, out: { type: "string" }, seeds: { type: "string" }, first: { type: "string" }, sample: { type: "string" }, holds: { type: "string" }, horizon: { type: "string" }, "first-futures": { type: "string" }, futures: { type: "string" }, workers: { type: "string" }, shard: { type: "string" } } });
  if (!v.out) throw new Error("--out <file.jsonl>");
  const o: ImproveOptions = { horizon: Number(v.horizon ?? 45), firstFutures: Number(v["first-futures"] ?? 4), futures: Number(v.futures ?? 12), holds: numbers(v.holds ?? "2,5,10"), sample: Number(v.sample ?? 3) };
  if (v.shard === undefined) {
    writeFileSync(v.out, "");
    await shards("improve", argv, Number(v.workers ?? 1));
    const fights = readFileSync(v.out, "utf8").trim().split("\n").map((l) => JSON.parse(l) as ImprovedFight);
    const words = (fs: readonly ImprovedFight[]) => ((g) => `${(100 * g.gain).toFixed(2)}% ± ${(100 * g.se).toFixed(2)}`)(pairedGain(fs.map((f) => f.list), fs.map((f) => f.improved)));
    process.stdout.write(`${fights.length} fights: the better decision at every moment against the list ${words(fights)} (full energy ${words(fights.filter((f) => f.start === "full"))}, from zero ${words(fights.filter((f) => f.start === "zero"))}); ${(fights.reduce((a, f) => a + f.picks.length, 0) / fights.length).toFixed(0)} picks of ${(fights.reduce((a, f) => a + f.decisions, 0) / fights.length).toFixed(0)} moments a fight, ${fights.reduce((a, f) => a + f.cpu, 0).toFixed(0)} s CPU\n`);
    return;
  }
  const [k, of] = v.shard.split("/").map(Number) as [number, number];
  const s = setupOf(v);
  let i = 0;
  for (let seed = Number(v.first ?? 6001); seed < Number(v.first ?? 6001) + Number(v.seeds ?? 3); seed++) {
    for (const start of s.starts) {
      if (i++ % of !== k) continue;
      const f = improveFight(s, start, seed, o);
      appendFileSync(v.out, `${JSON.stringify(f)}\n`);
      process.stderr.write(`${start.name} ${seed}: ${f.list.toFixed(0)} -> ${f.improved.toFixed(0)}, ${f.picks.length} picks of ${f.decisions}, ${f.rollouts} rollouts, ${f.cpu.toFixed(0)} s CPU\n`);
    }
  }
}

/** Each deviation on the run's own future as a sample for proposeRules (its gain, the mean over the horizons, a share of a 300 s fight's damage). */
export function samplesOf(c: Collected, steps: ReadonlyMap<string, PolicyStep>, horizons: readonly number[]): DeviationSample[] {
  const js = horizons.map((h) => c.head.horizons.indexOf(h));
  if (js.some((j) => j < 0)) throw new Error(`--horizon ${horizons.join(",")}: the files' horizons are ${c.head.horizons.join(", ")}`);
  const fight = (300 * c.fights.reduce((a, f) => a + f.dps, 0)) / c.fights.length;
  return c.rollouts.flatMap((r): DeviationSample[] => {
    const d = c.decisions.get(r.id) as DecisionRow;
    if (r.future !== "own" || r.what.startsWith("tree")) return [];
    const held = new Set(d.cues);
    const at = { fight: `${d.start}:${d.seed}`, frame: d.frame, rule: d.rule, recent: (d.recent ?? []).flatMap((x) => steps.get(x) ?? []), cues: c.head.cues.map((_, i) => held.has(i)), gain: js.reduce((a, j) => a + (r.gain[j] as number), 0) / js.length / fight };
    if (r.what.startsWith("hold ")) return [{ ...at, hold: Number(r.what.slice(5)) }];
    const step = steps.get(r.what.slice("press ".length));
    if (!step) throw new Error(`${r.what}: no button of the team`);
    return [{ ...at, press: step }];
  });
}

/** Every step a rule could press for the team, by its words (pressName). */
export function stepsByName(data: GameData, team: readonly string[]): Map<string, PolicyStep> {
  const out = new Map<string, PolicyStep>();
  for (const operator of team) {
    for (const cast of ["battle", "combo", "ultimate"] as const) {
      const labels = (data.kits.operators[operator]?.skills ?? []).filter((k) => k.kind === cast && !k.followUpOnly).map((k) => k.label ?? k.skillId);
      for (const s of [{ operator, cast }, ...labels.map((shows) => ({ operator, cast, shows }))]) out.set(pressName(data, s), s);
    }
  }
  return out;
}

/** Decisions collected before they carried the presses just made: read again from their traces (deterministic: the same moments). */
function withRecent(s: Setup, c: Collected): Collected {
  if ([...c.decisions.values()].every((d) => d.recent)) return c;
  const decisions = new Map(c.decisions);
  for (const f of c.fights) {
    const start = s.starts.find((x) => x.name === f.start) as Setup["starts"][number];
    const scenario = { ...start.scenario, options: { ...start.scenario.options, seed: f.seed } };
    for (const d of traceList(s.data, scenario, s.list, { seed: f.seed }, { sampleEvery: framesOf(3), before: scenario.durationFrames - framesOf(c.head.horizons.at(-1) as number) }).decisions) {
      const id = `${f.start}:${f.seed}:${d.frame}`;
      const was = decisions.get(id);
      if (was) decisions.set(id, { ...was, recent: d.recent.map((x) => pressName(s.data, x)) });
    }
  }
  if ([...decisions.values()].some((d) => !d.recent)) throw new Error("the files' moments aren't this list's (another list, --sample or code)");
  return { ...c, decisions };
}

const share = (x: number, d = 2) => `${x >= 0 ? "+" : ""}${(100 * x).toFixed(d)}%`;
const gainWords = (g: { readonly gain: number; readonly se: number }) => `${share(g.gain)} ± ${(100 * g.se).toFixed(2)}`;

function printProposals(props: readonly RuleProposal[]): void {
  process.stdout.write(`${props.length} edits (first order, biased up by the pick), gains as shares of a fight's damage:\n`);
  for (const p of props) process.stdout.write(`  ${share(p.perFight)} a fight; ${p.support} moments at ${share(p.mean, 3)} ± ${(100 * p.se).toFixed(3)}; complexity ${learnability(p.list).complexity}: ${p.text}\n`);
}

/** Lists played for the search: the objective (both starts' mean sustained DPS) per seed, runs counted. */
class Player {
  readonly s: Setup;
  readonly options: PlayOptions;
  runs = 0;
  constructor(s: Setup, workers: number, player?: string) {
    this.s = s;
    const profile = readPlayer(player);
    this.options = { seconds: 300, workers, ...(profile ? { player: profile } : {}) };
  }
  get workers(): number {
    return this.options.workers ?? 1;
  }
  get settings() {
    return playSettings(this.s.data, (this.s.starts[0] as Setup["starts"][number]).scenario, playOptionsOf(this.options)).settings;
  }
  async jobs(jobs: readonly RulesJob[]) {
    this.runs += jobs.length;
    return runRulesJobs(this.s.data, jobs, this.workers);
  }
  async play(lists: readonly RuleList[], n: number, first: number): Promise<number[][]> {
    const { starts } = this.s;
    const r = (await this.jobs(lists.flatMap((l) => starts.flatMap((x) => seedJobs(x.scenario, l, this.settings, n, {}, first))))).map((x) => x.sustainedDps);
    return lists.map((_, i) => startsObjective(starts.map((__, k) => r.slice((i * starts.length + k) * n, (i * starts.length + k + 1) * n))));
  }
}

/** One round: the edits on 3 seeds, those not below zero there on 6, the best four on 32; the best that passes (judgeEdit) and its text. */
async function judgeRound(p: Player, list: RuleList, props: readonly RuleProposal[]): Promise<{ readonly list: RuleList; readonly text: string } | null> {
  const team = (p.s.starts[0] as Setup["starts"][number]).scenario.team.map((b) => b.operator);
  const cands = props.map((x) => ({ text: x.text, list: resolveRuleList(p.s.data, team, x.list), dps: [] as number[] }));
  const base = (await p.play([list], 32, 1))[0] as number[];
  const more = async (xs: typeof cands, n: number, first: number) => {
    const got = await p.play(xs.map((x) => x.list), n, first);
    xs.forEach((x, i) => (x.dps = [...x.dps, ...(got[i] as number[])]));
  };
  const gain = (x: (typeof cands)[number]) => pairedGain(base, x.dps);
  await more(cands, 3, 1);
  const go = cands.filter((x) => gain(x).gain > -2 * gain(x).se);
  await more(go, 3, 4);
  const top = go.filter((x) => gain(x).gain > 0).sort((a, b) => gain(b).gain - gain(a).gain).slice(0, 4);
  await more(top, 26, 7);
  process.stdout.write("Played against the list (objective over both starts, paired):\n");
  for (const x of cands) process.stdout.write(`  ${gainWords(gain(x))} [${x.dps.length} seeds]${x.dps.length > 6 && judgeEdit(base, x.dps, 6).pass ? " passes" : ""}: ${x.text}\n`);
  return top.filter((x) => judgeEdit(base, x.dps, 6).pass).sort((a, b) => gain(b).gain - gain(a).gain)[0] ?? null;
}

/** The found list against the given one on 48 seeds from 3001, with the example checks of both, and saved. */
async function confirm(p: Player, found: RuleList, text: string, save: string | undefined): Promise<void> {
  const [a, b] = (await p.play([p.s.list, found], 48, 3001)) as [number[], number[]];
  const fails = (l: RuleList) => exampleChecks(p.s.data, (p.s.starts[0] as Setup["starts"][number]).scenario, p.s.starts[1]?.scenario, l).filter((cuts) => cuts.length > 0).length;
  process.stdout.write(`\nOn 48 seeds from 3001: ${gainWords(pairedGain(a, b))} (complexity ${learnability(p.s.list).complexity} -> ${learnability(found).complexity}; example checks failing ${fails(p.s.list)} -> ${fails(found)} of 3): ${text}\n`);
  if (save) writeFileSync(save, ruleListText(p.s.data, found, text));
}

const cpuWords = (p: Player, from: NodeJS.CpuUsage) => ((c) => `${p.runs} runs, ${((c.user + c.system) / 1e6).toFixed(0)} s CPU`)(process.cpuUsage(from));

async function propose(argv: readonly string[]): Promise<void> {
  const { values: v, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, horizon: { type: "string" }, most: { type: "string" }, play: { type: "boolean" }, workers: { type: "string" }, save: { type: "string" } } });
  const s = setupOf(v);
  const c = withRecent(s, readCollected(positionals));
  const team = (s.starts[0] as Setup["starts"][number]).scenario.team.map((b) => b.operator);
  // Moments were traced to 300 s less the last horizon; a fight has as many more in proportion.
  const span = 300 / (300 - (c.head.horizons.at(-1) as number));
  const props = proposeRules(s.data, s.list, rolloutCues(s.data, team), samplesOf(c, stepsByName(s.data, team), numbers(v.horizon ?? "30,45,60")), { weight: span, most: Number(v.most ?? 16) });
  printProposals(props);
  if (!v.play || props.length === 0) return;
  const c0 = process.cpuUsage();
  const p = new Player(s, Number(v.workers ?? 1));
  const best = await judgeRound(p, s.list, props);
  if (best) await confirm(p, best.list, best.text, v.save);
  process.stdout.write(`${cpuWords(p, c0)}\n`);
}

async function search(argv: readonly string[]): Promise<void> {
  const { values: v } = parseArgs({ args: [...argv], options: { team: { type: "string" }, scenario: { type: "string" }, rules: { type: "string" }, rounds: { type: "string" }, fights: { type: "string" }, most: { type: "string" }, guided: { type: "boolean" }, player: { type: "string" }, workers: { type: "string" }, save: { type: "string" } } });
  const s = setupOf(v);
  const c0 = process.cpuUsage();
  const p = new Player(s, Number(v.workers ?? 1), v.player);
  let list = s.list;
  const kept: string[] = [];
  if (v.guided) {
    const [full, zero] = s.starts as [Setup["starts"][number], Setup["starts"][number]];
    const g = await guidedSearch(s.data, full.scenario, s.list, { ...playOptionsOf(p.options), checkSeeds: 0, verifySeeds: 0, also: { scenario: zero.scenario, label: "from zero" }, progress: (l) => process.stderr.write(`${l}\n`) });
    p.runs += g.runs;
    for (const r of g.rounds) process.stdout.write(`Round ${r.round}: ${r.tried.length} edits, ${r.kept ? `kept "${r.kept.text}" ${gainWords(r.kept.judged ?? r.kept.screen)}` : "nothing passes"}\n`);
    process.stdout.write(`${cpuWords(p, c0)}\n`);
    kept.push(...g.rounds.flatMap((r) => (r.kept ? [r.kept.text] : [])));
    if (kept.length) await confirm(p, guidedOutList(g), kept.join("; then "), v.save);
    return;
  }
  for (let round = 1; round <= Number(v.rounds ?? 3); round++) {
    const scenarios = s.starts.map(({ scenario }) => scenario);
    const e = rolloutEdits(s.data, new SearchRuns(s.data, p.settings), scenarios, list, rolloutCues(s.data, (scenarios[0] as TimelineScenario).team.map((b) => b.operator)));
    process.stdout.write(`\nRound ${round}: ${e.fights} fights, ${e.moments} moments, ${e.rollouts} rollouts (${cpuWords(p, c0)})\n`);
    printProposals(e.proposals);
    const best = e.proposals.length ? await judgeRound(p, list, e.proposals) : null;
    process.stdout.write(`Round ${round}: ${best ? `kept "${best.text}"` : "nothing passes"} (${cpuWords(p, c0)})\n`);
    if (!best) break;
    list = best.list;
    kept.push(best.text);
  }
  if (kept.length) await confirm(p, list, kept.join("; then "), v.save);
}

async function main(argv: readonly string[]): Promise<void> {
  const [cmd, ...rest] = argv;
  if (cmd === "collect") await collect(rest);
  else if (cmd === "report") report(rest);
  else if (cmd === "headroom") headroom(rest);
  else if (cmd === "propose") await propose(rest);
  else if (cmd === "improve") await improve(rest);
  else if (cmd === "explain") explain(rest);
  else if (cmd === "search") await search(rest);
  else throw new Error("collect, report, headroom, improve, explain, propose or search (--help)");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main(process.argv.slice(2));
}
