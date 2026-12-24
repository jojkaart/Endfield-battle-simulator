// What a way of sampling a list's fights with other decisions tried along them is worth to a rule search (round 111,
// docs/design/rules.md "Rollouts from the list's own fight"): per draw of three fights a start, the 24 edits read from
// them, each played on 8 seeds of every start, and what the best of them gains on 24 others. Ways are compared
// draw by draw, on the same fights.
//
// Usage: node scripts/probes/planning/rollout-draws.ts [--teams a,b] [--lists example|weak|both] [--player tight|logs|casual]
//          [--draws 10] [--first 0] [--ways grid,long] [--exact] --out <file.jsonl>
//        node scripts/probes/planning/rollout-draws.ts --read <file.jsonl>…
//   --teams   the examples with a rules file by default; --lists weak: their weakened lists (scripts/probes/planning/weak)
//   --ways    grid: the search's own moments; old: the old engine's, played on the lean core; long: one horizon of 90 s
//             instead of 20, 30 and 45, at half the moments
//   --exact   instead: the old engine's rollouts and the core's at the old one's moments, and whether both propose the
//             same edits in the same order (some minutes a team)
//   --read    the table again, from kept rows
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { FPS, proposeRules, resolveRuleList, rolloutCues, rulesScenario, sampleDeviations, SAMPLE_DEFAULTS, POLICY_REACTION_SECONDS, traceList, type DeviationSample, type GameData, type PlayerProfile, type PolicyCue, type RuleList, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { decisionsOf, RuleFight, type Decision } from "@efsim/lean";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { printHelp } from "../../usage.ts";

const FIGHTS = 3;
const FIRST_SEED = 5001;
const MOST_EDITS = 24;
const JUDGED_ON = 8;
const FRESH = { first: 1001, seeds: 24 };
const WEAK = "scripts/probes/planning/weak";

/** One way to sample a fight. */
interface Way {
  readonly horizons: readonly number[];
  /** `trace`: the old engine's own fight of the same seed. */
  readonly decide: (trace: () => Decision[]) => typeof decisionsOf | undefined;
}

const TAPER = SAMPLE_DEFAULTS.horizons.map((seconds) => seconds * FPS);
const LONG = 90 * FPS;
const WAYS: Readonly<Record<string, Way>> = {
  grid: { horizons: TAPER, decide: () => undefined },
  old: { horizons: TAPER, decide: (trace) => trace },
  long: { horizons: [LONG], decide: () => (run, frames) => everySecond(decisionsOf(run, frames).filter(({ frame }) => frame <= frames - LONG)) },
};

/** Of each rule's moments, and of those between them, every second. */
function everySecond(decisions: readonly Decision[]): Decision[] {
  const nth = new Map<number | null, number>();
  return decisions.flatMap((decision) => {
    const i = nth.get(decision.rule) ?? 0;
    nth.set(decision.rule, i + 1);
    return i % 2 === 0 ? [{ ...decision, weight: 2 * decision.weight }] : [];
  });
}

/** The moments sampleDeviations takes, thinned as it thins them, without its rollouts. */
function oldDecisions(data: GameData, scenario: TimelineScenario, list: RuleList, player: PlayerProfile | undefined, seed: number): Decision[] {
  const seeded = { ...scenario, options: { ...scenario.options, seed } };
  const options = { reactionSeconds: POLICY_REACTION_SECONDS, seed, ...(player && { player }) };
  const { decisions } = traceList(data, seeded, list, options, { sampleEvery: SAMPLE_DEFAULTS.sample * FPS, before: scenario.durationFrames - (TAPER.at(-1) as number) });
  const nth = new Map<number | null, number>();
  return decisions.flatMap(({ frame, rule }) => {
    const n = decisions.filter((other) => other.rule === rule).length;
    const keep = rule === null ? n : Math.min(n, SAMPLE_DEFAULTS.perRule);
    const i = nth.get(rule) ?? 0;
    nth.set(rule, i + 1);
    return Math.floor(((i + 1) * keep) / n) === Math.floor((i * keep) / n) ? [] : [{ frame, rule, weight: n / keep }];
  });
}

interface Start {
  readonly scenario: TimelineScenario;
  readonly fight: RuleFight;
}

/** A team's list with all it is played on. */
class Case {
  readonly name: string;
  readonly list: RuleList;
  readonly starts: readonly Start[];
  readonly cues: readonly PolicyCue[];
  private readonly data: GameData;
  private readonly player: PlayerProfile | undefined;
  private readonly dps = new Map<string, readonly number[]>();

  constructor(data: GameData, team: string, weak: boolean, player: PlayerProfile | undefined) {
    this.data = data;
    this.player = player;
    this.name = weak ? `${team} (weak)` : team;
    const files = [`examples/${team}.scenario.json`, `examples/${team}-zero.scenario.json`].filter(existsSync);
    this.starts = files.map((file) => rulesScenario(data, readScenario(file))).map((scenario) => ({ scenario, fight: new RuleFight(data, scenario) }));
    const { team: builds } = (this.starts[0] as Start).scenario;
    const operators = builds.map((build) => build.operator);
    this.list = resolveRuleList(data, operators, readRules(`${weak ? WEAK : "examples"}/${team}.rules.json`, data, builds));
    this.cues = rolloutCues(data, operators);
  }

  edits(samples: readonly DeviationSample[], horizon: number): readonly { readonly list: RuleList; readonly text: string }[] {
    const { durationFrames } = (this.starts[0] as Start).scenario;
    return proposeRules(this.data, this.list, this.cues, samples, { weight: durationFrames / (durationFrames - horizon), most: MOST_EDITS });
  }

  /** The draw's fights, by a way. */
  samples({ horizons, decide }: Way, draw: number): DeviationSample[] {
    return this.starts.flatMap(({ scenario, fight }, s) => {
      const rollouts = fight.rollouts(this.list, this.player ?? null, POLICY_REACTION_SECONDS, this.cues);
      return Array.from({ length: FIGHTS }, (_, i) => FIRST_SEED + draw * FIGHTS + i).flatMap((seed) => {
        const got = rollouts.sample(seed, decide(() => oldDecisions(this.data, scenario, this.list, this.player, seed)), horizons);
        return got.map((sample) => ({ ...sample, fight: `${s}:${seed}` }));
      });
    });
  }

  /** What a list deals more than the case's, as a share: the mean of its starts. */
  gain(list: RuleList, seeds: number, first: number): number {
    const [its, own] = [this.played(list, seeds, first), this.played(this.list, seeds, first)];
    return its.reduce((sum, x, i) => sum + x / (own[i] as number) - 1, 0) / its.length;
  }

  /** By start, its DPS. */
  private played(list: RuleList, seeds: number, first: number): readonly number[] {
    const key = JSON.stringify([list, seeds, first]);
    const known = this.dps.get(key);
    if (known) return known;
    const dps = this.starts.map(({ fight }) => {
      const played = fight.list(list, this.player ?? null, POLICY_REACTION_SECONDS);
      return Array.from({ length: seeds }, (_, i) => fight.play(played, first + i).sustainedDps).reduce((sum, x) => sum + x, 0) / seeds;
    });
    this.dps.set(key, dps);
    return dps;
  }

  /** The old engine's rollouts of a draw and the core's at the same moments; whether both propose the same. */
  exact(draw: number): string {
    const old = this.starts.flatMap(({ scenario }, s) => Array.from({ length: FIGHTS }, (_, i) => FIRST_SEED + draw * FIGHTS + i).flatMap((seed) => {
      const seeded = { ...scenario, options: { ...scenario.options, seed } };
      return sampleDeviations(this.data, seeded, this.list, { reactionSeconds: POLICY_REACTION_SECONDS, seed, ...(this.player && { player: this.player }) }, this.cues, `${s}:${seed}`).samples;
    }));
    const core = this.samples(WAYS["old"] as Way, draw);
    const [a, b] = [old, core].map((samples) => this.edits(samples, TAPER.at(-1) as number).map(({ text }) => text)) as [string[], string[]];
    const off = old.map((x) => core.find((y) => y.fight === x.fight && y.frame === x.frame && y.hold === x.hold && JSON.stringify(y.press) === JSON.stringify(x.press))?.gain ?? Infinity).map((gain, i) => Math.abs(gain - (old[i] as DeviationSample).gain));
    const same = a.filter((text, i) => text === b[i]).length;
    return `${old.length} and ${core.length} rollouts, the furthest apart by ${(100 * off.reduce((most, x) => Math.max(most, x), 0)).toFixed(4)}% of a fight; ${same} of ${a.length} and ${b.length} edits the same in the same place, ${a.filter((text) => b.includes(text)).length} in both`;
  }
}

/** What a way brought in a draw. */
interface Row {
  readonly list: string;
  readonly player: string;
  readonly draw: number;
  readonly way: string;
  readonly rollouts: number;
  readonly ms: number;
  /** The edits, and how many of them gain on the seeds they are judged on. */
  readonly edits: number;
  readonly gaining: number;
  readonly best: string;
  /** Of the best there, in %. */
  readonly judged: number;
  readonly fresh: number;
}

function drawn(one: Case, player: string, draw: number, name: string): Row {
  const way = WAYS[name] as Way;
  const before = process.cpuUsage();
  const samples = one.samples(way, draw);
  const edits = one.edits(samples, way.horizons.at(-1) as number);
  const { user, system } = process.cpuUsage(before);
  const judged = edits.map(({ list, text }) => ({ list, text, gain: 100 * one.gain(list, JUDGED_ON, 1 + draw * JUDGED_ON) })).sort((a, b) => b.gain - a.gain);
  const [best] = judged;
  return {
    list: one.name, player, draw, way: name, rollouts: samples.length, ms: Math.round((user + system) / 1000), edits: edits.length,
    gaining: judged.filter(({ gain }) => gain > 0).length, best: best?.text ?? "", judged: best?.gain ?? 0, fresh: best ? 100 * one.gain(best.list, FRESH.seeds, FRESH.first + draw * FRESH.seeds) : 0,
  };
}

/** Mean and the standard error of it. */
function meanOf(xs: readonly number[]): readonly [number, number] {
  const mean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  return [mean, Math.sqrt(xs.reduce((sum, x) => sum + (x - mean) ** 2, 0) / Math.max(1, xs.length - 1) / xs.length)];
}

const said = ([mean, error]: readonly [number, number]) => `${mean.toFixed(2)} ± ${error.toFixed(2)}`;

function table(rows: readonly Row[]): void {
  const ways = [...new Set(rows.map((row) => row.way))];
  const [first] = ways as [string];
  const keys = [...new Set(rows.map((row) => `${row.list}, ${row.player}`))];
  process.stdout.write(`What the best of a draw's edits gains on fresh seeds, % of the list's DPS: mean of the draws ± its standard error; the others less ${first}, draw by draw\n`);
  for (const key of [...keys, "all of them"]) {
    const mine = rows.filter((row) => key === "all of them" || `${row.list}, ${row.player}` === key);
    const of = (way: string) => mine.filter((row) => row.way === way).sort((a, b) => a.list.localeCompare(b.list) || a.player.localeCompare(b.player) || a.draw - b.draw);
    const base = of(first);
    const words = ways.map((way) => {
      const its = of(way);
      const [ms] = meanOf(its.map((row) => row.ms));
      const less = way === first || its.length !== base.length ? "" : `, ${said(meanOf(its.map((row, i) => row.fresh - (base[i] as Row).fresh)))} against ${first}`;
      return `${way} ${said(meanOf(its.map((row) => row.fresh)))}${less} (${meanOf(its.map((row) => row.gaining))[0].toFixed(1)} of ${meanOf(its.map((row) => row.edits))[0].toFixed(0)} edits gain; ${(ms / 1000).toFixed(1)} s)`;
    });
    process.stdout.write(`  ${key}, ${base.length} draws: ${words.join("; ")}\n`);
  }
}

function main(): void {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { teams: { type: "string" }, lists: text("both"), player: text("tight"), draws: text("10"), first: text("0"), ways: text("grid,long"), exact: { type: "boolean", default: false }, out: { type: "string" }, read: { type: "string" } } });
  if (values.read !== undefined) return table([values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row)));
  if (values.out === undefined && !values.exact) throw new Error("rollout-draws: --out <file.jsonl>, for the rows");
  const data = loadGameData();
  const player = readPlayer(values.player);
  const teams = values.teams?.split(",") ?? readdirSync("examples").flatMap((file) => (file.endsWith(".rules.json") ? [file.slice(0, -".rules.json".length)] : []));
  const cases = teams.flatMap((team) => [
    ...(values.lists !== "weak" ? [new Case(data, team, false, player)] : []),
    ...(values.lists !== "example" && existsSync(join(WEAK, `${team}.rules.json`)) ? [new Case(data, team, true, player)] : []),
  ]);
  const draws = Array.from({ length: Number(values.draws) }, (_, i) => Number(values.first) + i);
  const rows: Row[] = [];
  for (const draw of draws) {
    for (const one of cases) {
      if (values.exact) {
        process.stdout.write(`${one.name}, ${values.player}, draw ${draw}: ${one.exact(draw)}\n`);
        continue;
      }
      for (const way of values.ways.split(",")) {
        const row = drawn(one, values.player, draw, way);
        rows.push(row);
        appendFileSync(values.out as string, `${JSON.stringify(row)}\n`);
      }
    }
  }
  if (rows.length > 0) table(rows);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
