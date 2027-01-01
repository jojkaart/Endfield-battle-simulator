// What the sampling of a list's fights with other decisions tried along them is worth to a rule search (round 111,
// docs/design/rules.md "Rollouts from the list's own fight"): per draw of three fights a start, the 24 edits read from
// them, each played on 8 seeds of every start, and what the best of them gains on 24 others. Another sampling is a
// change to packages/lean/src/rollouts.ts, drawn under a name of its own and read beside this one's, draw by draw.
//
// Usage: node scripts/probes/planning/rollout-draws.ts --name <word> --out <file.jsonl> [--teams a,b]
//          [--lists example|weak|both] [--player tight|logs|casual] [--draws 10] [--first 0]
//        node scripts/probes/planning/rollout-draws.ts --read <file.jsonl> [<file.jsonl>…]
//   --teams   the examples with a rules file by default; --lists weak: their weakened lists (scripts/probes/planning/weak)
//   --read    the table from kept rows, each name against the first
// About 10 s a draw and list. Another sampling's: node scripts/with-lock.ts --kind single --at worktree --set
//   'packages/lean/src/rollouts.ts:<CONST>=<value>' --name draws node scripts/probes/planning/rollout-draws.ts …
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { proposeRules, resolveRuleList, rolloutCues, rulesScenario, POLICY_REACTION_SECONDS, type DeviationSample, type GameData, type PlayerProfile, type PolicyCue, type RuleList, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { RuleFight, sampledShare } from "@efsim/lean";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { FIRST_SEED, MOST_EDITS, fightsOf } from "../../../packages/cli/src/rolloutedits.ts";
import { printHelp } from "../../usage.ts";

const JUDGED_ON = 8;
const FRESH = { first: 1001, seeds: 24 };
const WEAK = "scripts/probes/planning/weak";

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

  /** The edits of a draw. */
  edits(draw: number): { readonly rollouts: number; readonly edits: readonly { readonly list: RuleList; readonly text: string }[] } {
    const samples = this.starts.flatMap(({ scenario, fight }, s) => {
      const rollouts = fight.rollouts(this.list, scenario, this.player ?? null, POLICY_REACTION_SECONDS, this.cues);
      const seeds = Array.from({ length: fightsOf({}) }, (_, i) => FIRST_SEED + draw * fightsOf({}) + i);
      return rollouts.samples(seeds).flatMap((tried, i) => tried.map((sample): DeviationSample => ({ ...sample, fight: `${s}:${seeds[i]}` })));
    });
    const { durationFrames } = (this.starts[0] as Start).scenario;
    return { rollouts: samples.length, edits: proposeRules(this.data, this.list, this.cues, samples, { weight: 1 / sampledShare(durationFrames), most: MOST_EDITS }) };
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
    const dps = this.starts.map(({ scenario, fight }) => {
      const played = fight.list(list, this.player ?? null, POLICY_REACTION_SECONDS);
      return Array.from({ length: seeds }, (_, i) => fight.play(played, scenario, first + i).dps).reduce((sum, x) => sum + x, 0) / seeds;
    });
    this.dps.set(key, dps);
    return dps;
  }
}

/** What a draw brought. */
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
  const before = process.cpuUsage();
  const { rollouts, edits } = one.edits(draw);
  const { user, system } = process.cpuUsage(before);
  const judged = edits.map(({ list, text }) => ({ list, text, gain: 100 * one.gain(list, JUDGED_ON, 1 + draw * JUDGED_ON) })).sort((a, b) => b.gain - a.gain);
  const [best] = judged;
  return {
    list: one.name, player, draw, way: name, rollouts, ms: Math.round((user + system) / 1000), edits: edits.length,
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
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { teams: { type: "string" }, lists: text("both"), player: text("tight"), draws: text("10"), first: text("0"), name: { type: "string" }, out: { type: "string" }, read: { type: "string" } } });
  if (values.read !== undefined) return table([values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row)));
  const { name, out } = values;
  if (name === undefined || out === undefined) throw new Error("rollout-draws: --name <word> and --out <file.jsonl>, for the rows");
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
      const row = drawn(one, values.player, draw, name);
      rows.push(row);
      appendFileSync(out, `${JSON.stringify(row)}\n`);
    }
  }
  table(rows);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
