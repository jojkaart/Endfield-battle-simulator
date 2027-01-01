// Which of many lists found for one team to play: every search's end, plainer version and today's own, each once however often
// it was found, on 96 seeds a start to choose by, then the best few on 256 others that chose nothing, for other players too,
// with the example checks and in words. "Best" three ways: by DPS with a point of complexity at 0.4% (the list to play), at
// 0.2% (a search's price) and by DPS alone.
//
// Usage: node scripts/probes/planning/judge-lists.ts <team.scenario.json> <today's rules.json> <what was found>… [--player tight|casual]
//          [--write <folder>] [--first 1700001]
//   what was found: a rules file (any name, .rung1 and .partial too), a folder of them, or guided-ab.ts's rows (.jsonl)
//   --player  who plays (default tight, as efsim rules); the finalists are played for others as well
//   --write   the finalists' lists, numbered as printed
//   --first   the first of the fresh seeds (the choice's are 1003001 and on)
// The team's -zero companion has to be beside its scenario. Some three seconds a list and a minute or two for the finalists,
// one thread, no lock. efsim slot's folder has lists of many teams: name its files (`<who>*.rules.json`).
import { mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { PLAYER_PROFILES, learnability, pairedGain, resolveRuleList, type GameData, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { zeroCompanion } from "../../../packages/cli/src/companion.ts";
import { playOptionsOf, playSettings, type PlayOptions } from "../../../packages/cli/src/diagnose.ts";
import { objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns, exampleChecks } from "../../../packages/cli/src/ruleruns.ts";
import { describeRuleList, writeRuleList } from "../../../packages/cli/src/rules.ts";
import { headerUsage, printHelp } from "../../usage.ts";

const [CHOICE_SEEDS, CHOICE_FIRST] = [96, 1_003_001];
const FRESH_SEEDS = 256;

/** A list and every name it was found under. */
interface Candidate {
  readonly names: string[];
  readonly list: ResolvedRuleList;
  readonly complexity: number;
  readonly choice: readonly number[];
}

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const shown = ({ gain, se }: { readonly gain: number; readonly se: number }) => `${(100 * gain).toFixed(2)} ± ${(100 * se).toFixed(2)}`;
const nameOf = (file: string) => `${basename(dirname(file))}/${basename(file).replace(".rules.json", "")}`;

/** The lists of what was found, each with its name. */
function listsIn(data: GameData, team: TimelineScenario["team"], source: string): { readonly name: string; readonly list: RuleList }[] {
  if (source.endsWith(".jsonl")) {
    const rows = readFileSync(source, "utf8").split("\n").filter((line) => line !== "").map((line) => JSON.parse(line) as { list: RuleList; quick?: { list: RuleList } });
    return rows.flatMap(({ list, quick }) => [{ name: basename(source), list }, ...(quick ? [{ name: `${basename(source)} quick`, list: quick.list }] : [])]);
  }
  const files = statSync(source).isDirectory() ? readdirSync(source).filter((file) => file.includes(".rules.json")).map((file) => join(source, file)) : [source];
  return files.map((file) => ({ name: nameOf(file), list: readRules(file, data, team) }));
}

function main(): void {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { player: { type: "string" }, write: { type: "string" }, first: { type: "string", default: "1700001" } } });
  const [scenarioFile, today, ...found] = positionals;
  if (scenarioFile === undefined || today === undefined) throw new Error(headerUsage(import.meta.url));
  const companion = zeroCompanion(scenarioFile);
  if (companion === undefined) throw new Error(`${scenarioFile}: no -zero companion beside it`);
  const print = (line: string) => process.stdout.write(`${line}\n`);
  const data = loadGameData();
  const fights = [readScenario(scenarioFile), readScenario(companion)] as const;
  const team = fights[0].team;
  const playedBy = (options: PlayOptions) => {
    const { settings } = playSettings(data, fights[0], playOptionsOf(options));
    const runs = new SearchRuns(data, settings);
    return { runs, dps: (list: ResolvedRuleList, seeds: number, first: number) => objectiveOf(fights.map((fight) => runs.play(fight, list, seeds, first))) };
  };
  const player = readPlayer(values.player);
  const own = playedBy(player ? { player } : {});

  const candidates = new Map<string, Candidate>();
  for (const { name, list: raw } of [{ name: "today's", list: readRules(today, data, team) as RuleList }, ...found.flatMap((source) => listsIn(data, team, source))]) {
    const list = resolveRuleList(data, team.map(({ operator }) => operator), raw);
    if (own.runs.lacks(fights[0], list).length > 0) {
      print(`${name}: can't be played`);
      continue;
    }
    const { complexity } = learnability(list);
    const choice = own.dps(list, CHOICE_SEEDS, CHOICE_FIRST);
    // One that deals the same, seed by seed, and is as hard is the same list in other words.
    const key = `${complexity} ${choice.join()}`;
    const known = candidates.get(key);
    if (known) known.names.push(name);
    else candidates.set(key, { names: [name], list, complexity, choice });
  }
  const best = (price: number, among: readonly Candidate[]) => [...among].sort((a, b) => worth(price, b) - worth(price, a));
  const worth = (price: number, { choice, complexity }: Candidate) => mean(choice) * (1 - price * complexity);
  const all = best(0.004, [...candidates.values()]);
  const base = all.find(({ names }) => names.includes("today's")) as Candidate;
  print(`${basename(scenarioFile, ".scenario.json")}, ${values.player ?? "tight"}: ${all.length} lists by worth, 0.4% a point; ${CHOICE_SEEDS} seeds from ${CHOICE_FIRST}, in % against today's`);
  for (const { names, complexity, choice } of all) print(`${String(Math.round(mean(choice))).padStart(8)}  complexity ${String(complexity).padStart(3)} ${shown(pairedGain(base.choice, choice)).padStart(15)}  ${names.join(", ")}`);

  const failing = (list: ResolvedRuleList) => [undefined, player].map((one) => exampleChecks(data, ...fights, list, { player: one }).filter((cuts) => cuts.length > 0).length);
  const sound = all.filter(({ list }) => failing(list).every((fails) => fails === 0));
  const finalists = [...new Set([base, ...best(0.004, sound).slice(0, 3), ...best(0.002, sound).slice(0, 2), ...best(0, sound).slice(0, 2)])];
  const others = [
    { name: "at 0.2 s", play: playedBy({ reaction: 0.2 }) },
    { name: "at 0.3 s", play: playedBy({}) },
    { name: "at 0.45 s", play: playedBy({ reaction: 0.45 }) },
    ...Object.values(PLAYER_PROFILES).map((profile) => ({ name: profile.name, play: playedBy({ player: profile }) })),
  ].filter(({ name }) => name !== (player?.name ?? "at 0.3 s"));
  const first = Number(values.first);
  const [there, thereToo] = [own.dps(base.list, FRESH_SEEDS, first), others.map(({ play }) => play.dps(base.list, CHOICE_SEEDS, first))];
  if (values.write !== undefined) mkdirSync(values.write, { recursive: true });
  print(`\nThe finalists on ${FRESH_SEEDS} fresh seeds from ${first} (other players: ${CHOICE_SEEDS}), in % against today's; only lists that pass the example checks`);
  finalists.forEach(({ names, list, complexity }, i) => {
    const dps = own.dps(list, FRESH_SEEDS, first);
    if (values.write !== undefined) writeRuleList(data, join(values.write, `${i}.rules.json`), list, names.join(", "));
    print(`\n#${i} ${names.join(", ")}: ${Math.round(mean(dps))}, complexity ${complexity}, ${shown(pairedGain(there, dps))}`);
    print(`   ${others.map(({ name, play }, k) => `${name} ${shown(pairedGain(thereToo[k] as number[], play.dps(list, CHOICE_SEEDS, first)))}`).join("; ")}`);
    describeRuleList(data, list).forEach((line) => print(`     ${line}`));
  });
  print("EFSIM-DONE judge-lists pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !printHelp(process.argv.slice(2), import.meta.url)) main();
