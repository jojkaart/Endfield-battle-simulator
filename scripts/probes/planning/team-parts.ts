// What each operator adds to a team, measured by leaving operators out (round 131): the DPS of every part of the team (15
// of four operators), each part with four searches for its list, for scripts/probes/planning/joining.ts to make the average
// gain over every order of joining from and to hold it beside the contribution report's credit.
//
// Usage: node scripts/probes/planning/team-parts.ts <x.scenario.json> <y.rules.json> --out <file.json> [--player casual] [--price 0]
//   --price  what a point of a list's complexity must gain in the searches, as a share of the DPS (0: the most DPS)
// The four begin with (packages/cli/src/searchstarts.ts bestStart): "larger", the best of the lists found for every part one
// operator larger, less that operator; "any", the best of all lists found for any part, with the operators it lacks added;
// "plain", the simple lists of any team; "walked", the best of the three's, which walks on (guided.ts GuidedOptions.walk).
// Whoever of a part does best at that is controlled; in the whole team, who is there.
// Both starts of the fight (full and empty ultimate energy), 300 s. One thread, one to two hours a team; every list
// is written as it is found, and the same command goes on from there.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { type ResolvedRuleList, type TimelineScenario } from "@efsim/engine";
import { keptList, objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { bestStart, plainLists, searchFrom, type Start } from "../../../packages/cli/src/searchstarts.ts";
import { BATTLE_SKILL, carried, inSlot } from "../../../packages/cli/src/slot.ts";
import { printHelp } from "../../usage.ts";

export type StartName = "given" | "larger" | "any" | "plain" | "walked";
const SEARCHES: readonly StartName[] = ["larger", "any", "plain", "walked"];

/** A list for a part of the team. */
export interface FoundList {
  readonly from: StartName;
  readonly controlled: string;
  readonly list: ResolvedRuleList;
  /** What it dealt on 64 seeds from 9001, both starts. */
  readonly dps: number;
  /** What its search began with dealt there. */
  readonly before: number;
}

export interface TeamParts {
  readonly scenario: string;
  readonly rules: string;
  readonly player: string;
  /** By the operators' ids in the team's order, joined with +. */
  readonly parts: Record<string, FoundList[]>;
}

export const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Every part of a team but the empty one, the larger ones first. */
export function partsOf(team: readonly string[]): string[][] {
  const masks = Array.from({ length: 2 ** team.length - 1 }, (_, i) => i + 1);
  return masks.map((mask) => team.filter((_, i) => mask & (1 << i))).sort((a, b) => b.length - a.length);
}

export function fightOf(scenario: TimelineScenario, part: readonly string[], controlled?: string): TimelineScenario {
  const without = scenario.team.map(({ operator }) => operator).filter((id) => !part.includes(id));
  const fight = without.reduce((all, id) => inSlot(all, id, null), scenario);
  return controlled === undefined ? fight : { ...fight, controlled };
}

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, player: { type: "string", default: "casual" }, price: { type: "string", default: "0" } } });
  const [scenarioFile, rulesFile] = positionals;
  if (!scenarioFile || !rulesFile || !values.out) throw new Error("a scenario, a rules file and --out; --help says the rest");
  const { out, player: playerName } = values;
  const data = loadGameData();
  const starts = [scenarioFile, scenarioFile.replace(".scenario.json", "-zero.scenario.json")].map((file) => readScenario(file));
  const [scenario] = starts as [TimelineScenario];
  const team = scenario.team.map(({ operator }) => operator);
  const player = readPlayer(playerName);
  const core = new SearchRuns(data, { seconds: 300, reaction: 0.3, player });
  const play = { ...(player && { player }), price: Number(values.price) };
  const nameOf = (id: string) => data.operators[id]?.name ?? id;
  const known: TeamParts = existsSync(out) ? (JSON.parse(readFileSync(out, "utf8")) as TeamParts) : { scenario: scenarioFile, rules: rulesFile, player: playerName, parts: {} };
  const save = () => writeFileSync(out, `${JSON.stringify(known)}\n`);

  const dpsOf = (fights: readonly TimelineScenario[], list: ResolvedRuleList, seeds: number, first: number) => mean(objectiveOf(fights.map((fight) => core.play(fight, list, seeds, first))));
  const whole = known.parts[team.join("+")] ?? [];
  if (whole.length === 0) {
    const list = readRules(rulesFile, data, scenario.team);
    const dps = dpsOf(starts, list, 64, 9001);
    whole.push({ from: "given", controlled: scenario.controlled ?? (team[0] as string), list, dps, before: dps });
    known.parts[team.join("+")] = whole;
    save();
  }

  /** The lists a search could begin with, for the part's own team. */
  const listsFor = (part: readonly string[], from: StartName): ResolvedRuleList[] => {
    if (from === "plain") return plainLists(data, part);
    return Object.entries(known.parts).flatMap(([key, found]) => {
      const others = key.split("+");
      const [more, lacking] = [others.filter((id) => !part.includes(id)), part.filter((id) => !others.includes(id))];
      const isLarger = lacking.length === 0 && more.length === (part.length === team.length ? 0 : 1);
      if (from === "larger" ? !isLarger : lacking.length > 1) return [];
      return found.flatMap(({ list }) => {
        const less = more.reduce((l, id, i) => carried(l, [...part, ...more.slice(i + 1)], id, null), list);
        return lacking.length === 0 ? [less] : BATTLE_SKILL.map((battle) => carried(less, part, null, lacking[0] as string, battle));
      });
    });
  };

  for (const from of SEARCHES) {
    for (const part of partsOf(team)) {
      const found = (known.parts[part.join("+")] ??= []);
      if (found.some((one) => one.from === from)) continue;
      const isWhole = part.length === team.length;
      const controlled = isWhole ? [scenario.controlled ?? (team[0] as string)] : part;
      const startOf = (list: ResolvedRuleList, id: string): Start => ({ list, fights: starts.map((start) => fightOf(start, part, id)), words: id });
      const lists = from === "walked" ? [] : listsFor(part, from).filter((list) => from === "larger" || !found.some((one) => JSON.stringify(one.list) === JSON.stringify(list)));
      const best = bestStart(core, from === "walked" ? found.map(({ list, controlled: id }) => startOf(list, id)) : lists.flatMap((list) => controlled.map((id) => startOf(list, id))));
      if (best === null) continue;
      const list = keptList(searchFrom(data, best.fights, best.list, { ...play, walk: from === "walked" }));
      const [before, dps] = [best.list, list].map((one) => Math.round(dpsOf(best.fights, one, 64, 9001))) as [number, number];
      found.push({ from, controlled: best.words, list, dps, before });
      save();
      console.log(`${from}: ${part.map(nameOf).join("+")}, ${nameOf(best.words)} controlled: ${before} -> ${dps} (${(process.cpuUsage().user / 6e7).toFixed(1)} min CPU)`);
    }
  }
  console.log("EFSIM-DONE team-parts pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
