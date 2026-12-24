// How well the same presses in other gear say what that gear is worth (round 108, docs/design/gear.md "A gear search that
// plays less"). A list is played in the gear a team has; the presses of a few of those fights are then made again, each on
// its frame, in every other loadout an operator is offered. That holds the player still: what is left is what the panel,
// the sets and the triggers do to the damage. What gear does to the timing is measured beside it, by the list played with
// more and with fewer lines of Ultimate Gain Efficiency on one operator and nothing else changed.
//
//   node scripts/probes/gear/frozen-presses.ts collect <scenario.json> <zero.json> <rules.json> <player> <out.json> [--seeds 64] [--frozen 4]
//   node scripts/probes/gear/frozen-presses.ts report <out.json>…
//
// `collect` plays every set build and single-piece swap the gear search would propose (gearrules.ts, of the checkout it
// runs in) from both starts, each on --seeds seeds; some 7 min a team, one thread: under scripts/with-lock.ts --kind
// single. A scenario whose team wears poor gear asks what a team that has much to gain does. `report` plays nothing.
// Ends with `EFSIM-DONE frozen-presses pass`.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { Attr, FPS, resolveRuleList, type Build, type GameData, type GearData, type PlayerProfile, type RuleList, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compileFight, compileRules, energyAtStart, type Run } from "@efsim/lean";
import { beyondNoise, diagnose, gearProbes, playSettings, probePiece, seedJobs } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { pieceWorth, setProposals, swapProposals } from "../../../packages/cli/src/gearrules.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

type Fight = Omit<TimelineScenario, "rotation">;
const SECONDS = 300;
/** Of the seeds played, how many a search would have asked. */
const ASKED = 16;
const FULL = [3, 3, 3] as const;

/** One case: a loadout, or lines of efficiency alone. */
export interface Case {
  readonly operator: string;
  readonly text: string;
  readonly gear: readonly string[];
  readonly kind: "set" | "swap" | "lines";
  /** Lines of Ultimate Gain Efficiency more than the gear the team has. */
  readonly lines: number;
  /** What its stat lines are worth by the marginal values, against the gear the team has. */
  readonly linear: number;
  /** By start and seed: sustained DPS, the list played. */
  readonly played: readonly (readonly number[])[];
  /** By start and seed: the damage of the base's presses made again. */
  readonly frozen: readonly (readonly number[])[];
  /** Of the frozen fights, those in which the list's own play presses the same on the same frames. */
  readonly same: number;
  /** Of `same`, those with the played fight's damage to the last bit. */
  readonly exact: number;
  /** By operator, ultimates a fight. */
  readonly ultimates: readonly number[];
  readonly milliseconds: { readonly compile: number; readonly play: number; readonly frozen: number };
}

export interface Collected {
  readonly scenario: string;
  readonly rules: string;
  readonly player: string;
  readonly operators: readonly string[];
  readonly base: { readonly played: readonly (readonly number[])[]; readonly damage: readonly (readonly number[])[]; readonly ultimates: readonly number[] };
  readonly cases: readonly Case[];
}

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

/** A team compiled for one start, and played by the list or by presses. */
export class Setup {
  private readonly fight;
  private readonly core;
  private readonly energy;

  constructor(data: GameData, scenario: Fight) {
    const { settings } = playSettings(data, scenario, { seconds: SECONDS });
    const [job] = seedJobs(scenario, { opener: [], rules: [] }, settings, 1);
    this.fight = compileFight(data, { ...(job as { scenario: Fight }).scenario, rotation: [] });
    this.core = new LeanCore(this.fight.model);
    this.energy = energyAtStart(this.fight.names, scenario);
  }

  play(list: RuleList, player: PlayerProfile | undefined, seeds: number, first = 1) {
    const { names } = this.fight;
    const order = { rules: compileRules(names, list, player ?? null) };
    const reports = this.core.play(Array.from({ length: seeds }, (_, i) => first + i), order, { energy: this.energy });
    const runs = reports.map(({ run }) => run as Run);
    const played = reports.map(({ statistics }, i) => {
      const { openerEnd, damageInOpener } = runs[i] as Run;
      return ((statistics.damage - damageInOpener) * FPS) / (SECONDS * FPS - (openerEnd ?? 0));
    });
    const isUltimateOf = (skill: number | null, operator: number) => skill !== null && names.skills[skill]?.operator === operator && names.skills[skill].id.includes("ultimate_skill");
    const ultimates = names.operators.map((_, operator) => mean(runs.map(({ presses }) => presses.filter(([, skill]) => isUltimateOf(skill, operator)).length)));
    return { played, damage: reports.map(({ statistics }) => statistics.damage), presses: runs.map(({ presses }) => presses), ultimates };
  }

  frozen(presses: readonly Run["presses"][]): number[] {
    return presses.map((made, i) => this.core.playOne(i + 1, { presses: made }, { energy: this.energy }).statistics.damage);
  }
}

const framesOf = (presses: Run["presses"]): string => JSON.stringify(presses.map(([frame, skill]) => [frame, skill]));

async function collect([file, zero, rules, playerName, out]: readonly [string, string, string, string, string], seeds: number, frozenSeeds: number): Promise<void> {
  const player = readPlayer(playerName);
  const starts = [readScenario(file), readScenario(zero)];
  const { team } = starts[0] as Fight;
  const plain = loadGameData();
  const list = resolveRuleList(plain, team.map((b) => b.operator), readRules(rules, plain, team));
  const line = gearProbes(plain).find((p) => p.attr === Attr.UltimateSpGainScalar);
  if (!line) throw new Error("no efficiency line in the game's gear");
  const steps = Array.from({ length: 21 }, (_, i) => (i - 8) / 2).filter((n) => n !== 0);
  const pieces = steps.map((n) => probePiece({ ...line, key: `lines:${n}`, value: n * line.value }));
  const data: GameData = { ...plain, gear: { ...plain.gear, ...Object.fromEntries(pieces.map((p) => [p.id, p])) } };
  const { marginal } = await diagnose(plain, starts[0] as Fight, list, { seeds: 6, marginalSeeds: 4, workers: 1, ...(player ? { player } : {}) });
  const base = starts.map((start) => new Setup(data, { ...start, team }).play(list, player, seeds));
  const held = base.map(({ presses }) => presses.slice(0, frozenSeeds));
  const operators = team.map((b) => b.operator);
  const together = (of: readonly { readonly ultimates: readonly number[] }[]) => operators.map((_, i) => mean(of.map(({ ultimates }) => ultimates[i] as number)));
  const cases: Case[] = [];
  const add = (operator: string, gear: Build["gear"], said: Pick<Case, "text" | "kind" | "lines" | "linear">) => {
    const worn = team.map((b) => (b.operator === operator ? { ...b, gear } : b));
    const t0 = performance.now();
    const setups = starts.map((start) => new Setup(data, { ...start, team: worn }));
    const t1 = performance.now();
    const runs = setups.map((setup) => setup.play(list, player, seeds));
    const t2 = performance.now();
    const frozen = setups.map((setup, i) => setup.frozen(held[i] as Run["presses"][]));
    const t3 = performance.now();
    const alike = held.flatMap((of, start) => of.flatMap((made, i) => (framesOf(made) === framesOf(runs[start]?.presses[i] as Run["presses"]) ? [frozen[start]?.[i] === runs[start]?.damage[i]] : [])));
    const milliseconds = { compile: (t1 - t0) / 2, play: (t2 - t1) / (2 * seeds), frozen: (t3 - t2) / (2 * frozenSeeds) };
    cases.push({ operator, gear: gear.map((g) => g.id), ...said, played: runs.map(({ played }) => played), frozen, same: alike.length, exact: alike.filter(Boolean).length, ultimates: together(runs), milliseconds });
  };
  const save = () => writeFileSync(out, JSON.stringify({ scenario: file, rules, player: playerName, operators, base: { played: base.map((x) => x.played), damage: base.map((x) => x.damage), ultimates: together(base) }, cases } satisfies Collected));
  const efficiency = (gear: readonly string[]) => gear.flatMap((id) => (data.gear[id] as GearData).lines).filter((l) => l.line > 0 && l.attr === Attr.UltimateSpGainScalar).reduce((a, l) => a + (l.values.at(-1) as number), 0) / line.value;
  for (const build of team) {
    const { operator } = build;
    const mv = new Map(marginal.filter((m) => m.operator === operator).map((m) => [m.probe.key, m]));
    const now = build.gear.map((g) => g.id);
    const worth = (gear: readonly string[]) => gear.reduce((a, id) => a + pieceWorth(data, operator, data.gear[id] as GearData, mv), 0);
    const seen = new Set<string>();
    for (const [kind, proposals] of [["set", setProposals(data, operator, mv)], ["swap", swapProposals(data, build, mv, 8)]] as const) {
      for (const { gear } of proposals) {
        const key = [...gear].sort().join();
        if (seen.has(key)) continue;
        seen.add(key);
        add(operator, gear.map((id) => ({ id, artifice: FULL })), { text: describeGear(data, gear), kind, lines: efficiency(gear) - efficiency(now), linear: worth(gear) - worth(now) });
      }
    }
    steps.forEach((n, i) => add(operator, [...build.gear, { id: (pieces[i] as GearData).id, artifice: [0, 0, 0] }], { text: `${n} lines`, kind: "lines", lines: n, linear: 0 }));
    save();
    process.stderr.write(`${data.operators[operator]?.name}: ${cases.length} cases\n`);
  }
}

/** Ranks, ties sharing their mean. */
function ranks(xs: readonly number[]): number[] {
  return xs.map((x) => xs.filter((y) => y < x).length + (xs.filter((y) => y === x).length + 1) / 2);
}
function correlation(xs: readonly number[], ys: readonly number[]): number {
  const [mx, my] = [mean(xs), mean(ys)];
  const sum = (f: (x: number, y: number) => number) => xs.reduce((a, x, i) => a + f(x - mx, (ys[i] as number) - my), 0);
  return sum((x, y) => x * y) / Math.sqrt(sum((x) => x * x) * sum((_, y) => y * y));
}

const pct = (x: number, digits = 2): string => `${x >= 0 ? "+" : ""}${(100 * x).toFixed(digits)}`;
/** By seed, the mean of the starts. */
const both = (of: readonly (readonly number[])[]): number[] => (of[0] as readonly number[]).map((_, i) => mean(of.map((start) => start[i] as number)));

/** A played gain, and its standard error, over some seeds. */
function gainOf(base: readonly number[], played: readonly number[], from = 0, to = base.length): { readonly gain: number; readonly se: number } {
  const differences = base.slice(from, to).map((x, i) => (played[from + i] as number) - x);
  const [m, by] = [mean(differences), mean(base.slice(from, to))];
  const variance = differences.reduce((a, d) => a + (d - m) ** 2, 0) / Math.max(1, differences.length - 1);
  return { gain: m / by, se: Math.sqrt(variance / differences.length) / by };
}

/** What lines of efficiency alone are worth, by the played ladder, between its steps on a straight line. */
function ladder(c: Collected, operator: string, seeds: number, step: number): (lines: number) => number {
  const of = c.cases.filter((x) => x.kind === "lines" && x.operator === operator && Number.isInteger(x.lines / step));
  const at = [{ lines: 0, gain: 0 }, ...of.map((x) => ({ lines: x.lines, gain: gainOf(both(c.base.played), both(x.played), 0, seeds).gain }))].sort((a, b) => a.lines - b.lines);
  return (lines) => {
    const above = at.findIndex((x) => x.lines >= lines);
    if (above === -1) return (at.at(-1) as { gain: number }).gain;
    const [low, high] = [at[Math.max(0, above - 1)], at[above]] as [(typeof at)[number], (typeof at)[number]];
    return high.lines === low.lines ? high.gain : low.gain + ((high.gain - low.gain) * (lines - low.lines)) / (high.lines - low.lines);
  };
}

function report(c: Collected): string[] {
  const base = both(c.base.played);
  const n = base.length;
  const out = [`${c.scenario} by ${c.rules}, player ${c.player}; ${n} seeds from both starts, gains in points of team DPS`];
  const builds = c.cases.filter((x) => x.kind !== "lines");
  const frozenSeeds = (builds[0] as Case).frozen[0]?.length as number;
  const steady = builds.filter((x) => x.same === 2 * frozenSeeds);
  const ms = (f: (x: Case) => number) => mean(builds.map(f)).toFixed(1);
  out.push(`  ${builds.length} builds; ${steady.length} press just as the gear now does (${builds.filter((x) => Math.abs(x.lines) < 1e-6).length} have as much efficiency); a compile ${ms((x) => x.milliseconds.compile)} ms, a fight ${ms((x) => x.milliseconds.play)} ms, a frozen one ${ms((x) => x.milliseconds.frozen)} ms`);
  const sum = (f: (x: Case) => number) => c.cases.reduce((a, x) => a + f(x), 0);
  out.push(`  of ${sum((x) => x.same)} fights that press the same, ${sum((x) => x.exact)} have the played damage to the last bit`);
  // What is asked saw none of the seeds of the answer: the first sixteen say it, the others judge.
  const truths = new Map(builds.map((x) => [x, gainOf(base, both(x.played), ASKED)]));
  const truth = (x: Case) => truths.get(x) as { readonly gain: number; readonly se: number };
  const frozen = (x: Case, seeds = frozenSeeds) => mean(both(x.frozen).slice(0, seeds)) / mean(both(c.base.damage).slice(0, seeds)) - 1;
  const ladders = (seeds: number, step: number) => new Map(c.operators.map((op) => [op, ladder(c, op, seeds, step)]));
  const [fine, coarse, rough] = [ladders(ASKED, 0.5), ladders(ASKED, 1), ladders(ASKED, 2)];
  const withLines = (x: Case, seeds: number, steps: ReturnType<typeof ladders>) => (1 + frozen(x, seeds)) * (1 + (steps.get(x.operator) as (l: number) => number)(x.lines)) - 1;
  const ways: readonly (readonly [string, (x: Case) => number])[] = [
    ["the stat lines, linear", (x) => x.linear],
    ["2 seeds played", (x) => gainOf(base, both(x.played), 0, 2).gain],
    ["6 seeds played", (x) => gainOf(base, both(x.played), 0, 6).gain],
    ["16 seeds played", (x) => gainOf(base, both(x.played), 0, 16).gain],
    ["1 seed's presses", (x) => frozen(x, 1)],
    [`${frozenSeeds} seeds' presses`, (x) => frozen(x)],
    ["1 seed's presses, ladder of half lines", (x) => withLines(x, 1, fine)],
    [`${frozenSeeds} seeds' presses, ladder of half lines`, (x) => withLines(x, frozenSeeds, fine)],
    [`${frozenSeeds} seeds' presses, ladder of whole lines`, (x) => withLines(x, frozenSeeds, coarse)],
    [`${frozenSeeds} seeds' presses, ladder of every second line`, (x) => withLines(x, frozenSeeds, rough)],
    [`1 seed's presses, ladder of every second line`, (x) => withLines(x, 1, rough)],
  ];
  const last = (x: Case) => withLines(x, frozenSeeds, coarse);
  const misses = [...builds].sort((a, b) => Math.abs(last(b) - truth(b).gain) - Math.abs(last(a) - truth(a).gain)).slice(0, 5);
  for (const x of misses) out.push(`  missed most: ${x.operator} ${x.text}: ${pct(last(x))} for ${pct(truth(x).gain)} ± ${(100 * truth(x).se).toFixed(2)}, ${x.lines.toFixed(2)} lines, presses alone ${pct(frozen(x))}`);
  const errors = (from: number, to: number) => pct(mean(builds.map((x) => gainOf(base, both(x.played), from, to).se)));
  const still = mean(builds.map((x) => gainOf(both(c.base.damage).slice(0, frozenSeeds), both(x.frozen)).se));
  out.push(`  judged on ${n - ASKED} seeds, whose own error is ${errors(ASKED, n)} (${errors(0, ASKED)} on the ${ASKED} asked, ${errors(0, frozenSeeds)} on ${frozenSeeds}; of ${frozenSeeds} seeds' presses ${pct(still)})`);
  for (const [text, way] of ways) {
    const off = builds.map((x) => way(x) - truth(x).gain);
    // What they all share is the luck of the fights in the gear worn now, which every gain is against: it ranks nothing.
    const shared = mean(off);
    const byOperator = c.operators.filter((op) => builds.some((x) => x.operator === op)).map((op) => {
      const own = builds.filter((x) => x.operator === op);
      const best = Math.max(...own.map((x) => truth(x).gain));
      const lost = (top: number) => best - Math.max(...[...own].sort((a, b) => way(b) - way(a)).slice(0, top).map((x) => truth(x).gain));
      return { rank: correlation(ranks(own.map(way)), ranks(own.map((x) => truth(x).gain))), one: lost(1), four: lost(4) };
    });
    out.push(`  ${text.padEnd(46)} rank ${mean(byOperator.map((x) => x.rank)).toFixed(3)}, all off by ${pct(shared)} and each by ${(100 * mean(off.map((x) => Math.abs(x - shared)))).toFixed(2)}; its best short of the best ${byOperator.map((x) => pct(x.one)).join(" ")}, its best four ${byOperator.map((x) => pct(x.four)).join(" ")}`);
  }
  out.push(...searches(c, builds));
  for (const [i, op] of c.operators.entries()) {
    const own = c.cases.filter((x) => x.kind === "lines" && x.operator === op).sort((a, b) => a.lines - b.lines);
    const step = (x: Case) => {
      const { gain, se } = gainOf(base, both(x.played));
      return `${x.lines}: ${pct(gain, 1)}±${(100 * se).toFixed(1)} (${(x.ultimates[i] as number).toFixed(1)})`;
    };
    const amounts = new Set(builds.filter((x) => x.operator === op).map((x) => x.lines.toFixed(2))).size;
    const fights = new Set([...own.map((x) => JSON.stringify(x.played)), JSON.stringify(c.base.played)]).size;
    out.push(`  ${op}: its builds have ${amounts} amounts of efficiency; the ${own.length + 1} from 4 lines less to 6 more play ${fights} different sets of fights; by lines: ${own.map(step).join(", ")}; now ${(c.base.ultimates[i] as number).toFixed(1)} ultimates`);
  }
  return out;
}

/** Splits of the seeds the ways below are judged over: one split says as much about its luck as about them. */
const SPLITS = 200;
/** Of a split, the seeds the finalists are played on, and as many fresh ones that decide against the gear worn. */
const FINAL = 16;

/**
 * Whole ways to one operator's gear, each with its fights, and how far each falls short of the best there is, judged on
 * the seeds left: its finalists' best, the finalist picked on FINAL more seeds, and what is worn at the end, the first
 * finalist, best first, that beats the present gear beyond the noise on FINAL fresh ones, else the present gear.
 */
function searches(c: Collected, builds: readonly Case[]): string[] {
  const operators = c.operators.filter((op) => builds.some((x) => x.operator === op));
  const worn = both(c.base.played);
  const played = new Map(c.cases.map((x) => [x, both(x.played)]));
  const frozen = new Map(builds.map((x) => [x, mean(both(x.frozen).slice(0, 1)) / mean(both(c.base.damage).slice(0, 1))]));
  const linesOf = (operator: string, step: number) => c.cases.filter((x) => x.kind === "lines" && x.operator === operator && Number.isInteger(x.lines / step)).sort((a, b) => a.lines - b.lines);
  const over = (of: readonly number[], seeds: readonly number[]) => seeds.reduce((a, i) => a + (of[i] as number), 0) / seeds.length;
  type Way = (own: readonly Case[], seeds: readonly number[]) => (x: Case) => number;
  const byPlay: Way = (_own, seeds) => (x) => over(played.get(x) as number[], seeds);
  const byLadder = (step: number): Way => (own, seeds) => {
    const at = [{ lines: 0, dps: over(worn, seeds) }, ...linesOf((own[0] as Case).operator, step).map((x) => ({ lines: x.lines, dps: over(played.get(x) as number[], seeds) }))].sort((a, b) => a.lines - b.lines);
    const worth = (lines: number): number => {
      const above = at.findIndex((x) => x.lines >= lines);
      const high = (above === -1 ? at.at(-1) : at[above]) as (typeof at)[number];
      const low = above > 0 ? (at[above - 1] as (typeof at)[number]) : high;
      return high.lines === low.lines ? high.dps : low.dps + ((high.dps - low.dps) * (lines - low.lines)) / (high.lines - low.lines);
    };
    return (x) => worth(x.lines) * (frozen.get(x) as number);
  };
  const row = (text: string, way: Way, asked: number, finalists: number, fights: (own: number) => number) => {
    const short = operators.map((op) => {
      const own = builds.filter((x) => x.operator === op);
      return Array.from({ length: SPLITS }, (_, k) => {
        const order = worn.map((_x, i) => ({ i, draw: Math.sin((k + 1) * 7919 + (i + 1) * 104729) * 1e4 })).sort((a, b) => a.draw - Math.floor(a.draw) - b.draw + Math.floor(b.draw)).map((x) => x.i);
        const [first, second, fresh, rest] = [order.slice(0, asked), order.slice(asked, asked + FINAL), order.slice(asked + FINAL, asked + 2 * FINAL), order.slice(asked + 2 * FINAL)];
        const says = new Map(own.map((x) => [x, way(own, first)(x)]));
        const last = [...own].sort((a, b) => (says.get(b) as number) - (says.get(a) as number)).slice(0, finalists);
        const on = (x: Case, seeds: readonly number[]) => over(played.get(x) as number[], seeds);
        const raced = last.sort((a, b) => on(b, second) - on(a, second));
        const taken = raced.find((x) => {
          const [now, then] = [worn, played.get(x) as number[]].map((of) => fresh.map((i) => of[i] as number)) as [number[], number[]];
          const gain = gainOf(now, then);
          return gain.gain > 0 && beyondNoise(gain) && on(x, second) > over(worn, second);
        });
        // The best there is, by every seed: by the rest alone the luckiest would stand for it.
        const byAll = (x: Case) => mean(played.get(x) as number[]);
        const best = own.reduce((a, b) => (byAll(b) > byAll(a) ? b : a));
        const held = last.reduce((a, b) => (byAll(b) > byAll(a) ? b : a));
        const judge = over(worn, rest);
        const most = on(best, rest);
        const ceiling = byAll(best) > mean(worn) ? most : judge;
        return [(most - on(held, rest)) / judge, (most - on(raced[0] as Case, rest)) / judge, (ceiling - (taken ? on(taken, rest) : judge)) / judge, (ceiling - judge) / judge] as const;
      });
    });
    const all = operators.reduce((a, op) => a + fights(builds.filter((x) => x.operator === op).length) + 2 * finalists * FINAL, 0);
    const [best, pick, end, nothing] = [0, 1, 2, 3].map((k) => short.map((of) => mean(of.map((x) => x[k as 0 | 1 | 2 | 3])))) as [number[], number[], number[], number[]];
    return { nothing, text: `  search: ${text.padEnd(50)} ${all.toFixed(0).padStart(5)} fights (one of presses alone is half a fight, the fresh seeds not counted); short of the best: the finalists' best ${pct(mean(best))}, the one picked ${pct(mean(pick))}, worn at the end ${pct(mean(end))} (${end.map((x) => pct(x)).join(" ")})` };
  };
  const levels = (step: number) => linesOf(operators[0] as string, step).length;
  const rows = [
    row("the stat lines' best 8", () => (x) => x.linear, 2, 8, () => 0),
    ...[1, 2, 6, 16].flatMap((seeds) => [4, 8].map((finalists) => row(`all on ${seeds} seeds, the best ${finalists}`, byPlay, seeds, finalists, (own) => 2 * seeds * own))),
    ...[4, 8].flatMap((seeds) => [1, 2].flatMap((step) => [4, 8].map((finalists) => row(`1 seed's presses, ${levels(step)} steps of lines on ${seeds}, best ${finalists}`, byLadder(step), seeds, finalists, (own) => 2 * seeds * levels(step) + own)))),
  ];
  const { nothing } = rows[0] as (typeof rows)[number];
  return [`  search: ${"do nothing: the present gear".padEnd(50)} ${"0".padStart(5)} fights; short of the best ${pct(mean(nothing))} (${nothing.map((x) => pct(x)).join(" ")})`, ...rows.map((x) => x.text)];
}

async function main(argv: readonly string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { seeds: { type: "string", default: "64" }, frozen: { type: "string", default: "4" } } });
  const [what, ...rest] = positionals;
  if (what === "collect" && rest.length === 5) await collect(rest as unknown as [string, string, string, string, string], Number(values.seeds), Number(values.frozen));
  else if (what === "report") for (const file of rest) process.stdout.write(`${report(JSON.parse(readFileSync(file, "utf8")) as Collected).join("\n")}\n`);
  else throw new Error("collect <scenario> <zero> <rules> <player> <out>, or report <out>…");
  process.stdout.write("EFSIM-DONE frozen-presses pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main(process.argv.slice(2));
}
