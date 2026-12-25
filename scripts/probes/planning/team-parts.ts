// What each operator adds to a team, measured by leaving operators out (round 131): the DPS of every part of the team (15
// of four operators), each part with lists searched for it from three starts, for scripts/probes/planning/joining.ts to
// make the average gain over every order of joining from and to hold it beside the contribution report's credit.
//
// Usage: node scripts/probes/planning/team-parts.ts <x.scenario.json> <y.rules.json> --out <file.json> [--player casual] [--price 0] [--walk]
//   --price  what a point of a list's complexity must gain in the searches, as a share of the DPS (0: the most DPS)
// The three starts of a part: "larger", the best of the lists found for every part one operator larger, less that operator;
// "any", the best of all lists found for any part, with the operators it lacks added; "plain", each press on its own
// button, the best of who may spend the SP. Whoever of a part does best at that is controlled; in the whole team, who is
// there. --walk: after them each part's best list is walked on (scripts/probes/planning/neighbour-walk.ts, two turns), as
// the examples' own lists were; without it the whole team's list has had more searching than its parts'.
// Both starts of the fight (full and empty ultimate energy), 300 s. One thread, one to two hours a team; every list
// is written as it is found, and the same command goes on from there.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { resolveRuleList, type PolicyCue, type PolicyRule, type RuleList, type TimelineScenario } from "@efsim/engine";
import { objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { ruleListText } from "../../../packages/cli/src/rules.ts";
import { carried, inSlot, searchFrom, type BattleSkill } from "../../../packages/cli/src/slot.ts";
import { printHelp } from "../../usage.ts";

export type StartName = "given" | "larger" | "any" | "plain" | "walked";
const SEARCHES: readonly StartName[] = ["larger", "any", "plain"];
const BATTLE_SKILL: readonly BattleSkill[] = ["as the list has it", "never", "at 200 SP", "once in 20 s"];

/** A list for a part of the team. */
export interface FoundList {
  readonly from: StartName;
  readonly controlled: string;
  readonly list: RuleList;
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

/** Lists with each press on its own button: who spends the SP at 100, who before that at 200 or, after Si, whenever Si's battle skill is out. */
function plainLists(part: readonly string[]): RuleList[] {
  const press = (operator: string, cast: "battle" | "combo" | "ultimate", when: PolicyCue): PolicyRule => ({ when, do: { operator, cast } });
  const combos = part.map((id) => press(id, "combo", { combo: id }));
  const ultimates = part.map((id) => press(id, "ultimate", { ultimate: id }));
  const at = (sp: number) => (id: string) => press(id, "battle", { sp: { atLeast: sp } });
  const si = part.find((id) => id === "chr_0036_jsspsi");
  const intent: PolicyCue | null = si === undefined ? null : { not: { buff: { operator: si, buff: "artful_intent" } } };
  const battles = part.flatMap((first) => {
    const others = part.filter((id) => id !== first);
    return [[at(100)(first)], ...others.map((id) => [at(200)(id), at(100)(first)]), ...(si !== undefined && intent !== null ? [[press(si, "battle", intent), at(100)(first)]] : [])];
  });
  return battles.flatMap((some) => [[...combos, ...ultimates, ...some], [...ultimates, ...combos, ...some]]).map((rules) => ({ opener: [], rules }));
}

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, player: { type: "string", default: "casual" }, price: { type: "string", default: "0" }, walk: { type: "boolean" } } });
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

  const dpsOf = (fights: readonly TimelineScenario[], list: RuleList, seeds: number, first: number) => mean(objectiveOf(fights.map((fight) => core.play(fight, list, seeds, first))));
  const whole = known.parts[team.join("+")] ?? [];
  if (whole.length === 0) {
    const list = resolveRuleList(data, team, readRules(rulesFile, data, scenario.team));
    const dps = dpsOf(starts, list, 64, 9001);
    whole.push({ from: "given", controlled: scenario.controlled ?? (team[0] as string), list, dps, before: dps });
    known.parts[team.join("+")] = whole;
    save();
  }

  /** The lists a search could begin with, for the part's own team. */
  const startsFor = (part: readonly string[], from: StartName): RuleList[] => {
    if (from === "plain") return plainLists(part);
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
      const lists = new Map(startsFor(part, from).map((list) => resolveRuleList(data, part, list)).map((list) => [JSON.stringify(list), list]));
      // A search from a list one before it ended with finds nothing new.
      for (const { list } of from === "larger" ? [] : found) lists.delete(JSON.stringify(list));
      const tried = [...lists.values()].flatMap((list) =>
        controlled.map((id) => {
          const fights = starts.map((start) => fightOf(start, part, id));
          return core.lacks(fights[0] as TimelineScenario, list).length > 0 ? { list, id, fights, dps: 0 } : { list, id, fights, dps: dpsOf(fights, list, 16, 1) };
        }),
      );
      const best = tried.sort((a, b) => b.dps - a.dps)[0];
      if (!best || best.dps === 0) continue;
      const list = searchFrom(data, best.fights, best.list, play);
      const [before, dps] = [best.list, list].map((one) => Math.round(dpsOf(best.fights, one, 64, 9001))) as [number, number];
      found.push({ from, controlled: best.id, list, dps, before });
      save();
      console.log(`${from}: ${part.map(nameOf).join("+")}, ${nameOf(best.id)} controlled: ${before} -> ${dps} (${(process.cpuUsage().user / 6e7).toFixed(1)} min CPU)`);
    }
  }
  const folder = `${out}.walks`;
  if (values.walk) mkdirSync(folder, { recursive: true });
  for (const part of values.walk ? partsOf(team) : []) {
    const found = known.parts[part.join("+")] as FoundList[];
    if (found.some(({ from }) => from === "walked")) continue;
    const { controlled, list, dps: before } = [...found].sort((a, b) => b.dps - a.dps)[0] as FoundList;
    const at = `${folder}/${part.join("-")}`;
    for (const zero of ["", "-zero"]) {
      const file = JSON.parse(readFileSync(scenarioFile.replace(".scenario.json", `${zero}.scenario.json`), "utf8")) as TimelineScenario;
      writeFileSync(`${at}${zero}.scenario.json`, JSON.stringify({ ...fightOf(file, part, controlled), $schema: undefined, rotation: [] }));
    }
    writeFileSync(`${at}.rules.json`, ruleListText(data, list));
    const walk = ["scripts/probes/planning/neighbour-walk.ts", `${at}.scenario.json`, `${at}.rules.json`, "--out", `${at}.walked.rules.json`, "--player", playerName, "--minutes", "12", "--turns", "2"];
    const { status, stderr } = spawnSync("node", walk, { encoding: "utf8", stdio: ["ignore", "ignore", "pipe"] });
    if (status !== 0) throw new Error(`the walk of ${part.map(nameOf).join("+")} failed: ${stderr}`);
    const fights = starts.map((start) => fightOf(start, part, controlled));
    const walked = existsSync(`${at}.walked.rules.json`) ? resolveRuleList(data, part, readRules(`${at}.walked.rules.json`, data, (fights[0] as TimelineScenario).team)) : list;
    const dps = Math.round(dpsOf(fights, walked, 64, 9001));
    found.push({ from: "walked", controlled, list: walked, dps, before });
    save();
    console.log(`walked: ${part.map(nameOf).join("+")}, ${nameOf(controlled)} controlled: ${Math.round(before)} -> ${dps}`);
  }
  console.log("EFSIM-DONE team-parts pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
