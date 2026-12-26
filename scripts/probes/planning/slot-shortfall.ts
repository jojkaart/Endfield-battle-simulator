// How far one can trust efsim slot's rows: the evidence for its margin (packages/cli/src/slot.ts marginFor; docs/design/rules.md
// "How much of it is luck"). Six questions whose rows have lists found by hand or by longer searches (examples/, examples/variants/).
// Each is asked several times, every time with other luck (GuidedOptions.luck), and then: how far apart a row's gap to the
// operator who is there comes out, and how far the rows fall short of the best list known for the same operator.
//
// Usage: node scripts/probes/planning/slot-shortfall.ts --ask <question> [--luck 0] --out <folder>   (10 to 30 min, one thread:
//          under node scripts/with-lock.ts --kind single)
//        node scripts/probes/planning/slot-shortfall.ts <folder> [<folder>…]   the table over what was asked there (a second a list)
//        node scripts/probes/planning/slot-shortfall.ts --list                  the questions

import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData, operatorId } from "@efsim/data";
import type { GameData, TimelineScenario } from "@efsim/engine";
import { objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { readRuleList, readRules } from "../../../packages/cli/src/rules.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { readRoster, slotTable } from "../../../packages/cli/src/slot.ts";
import { headerUsage, printHelp } from "../../usage.ts";
import { allCases } from "./guided-ab.ts";

/** Seeds of the table, as slot's. */
const [SEEDS, FIRST] = [64, 9001];

interface Question {
  readonly team: string;
  /** The list it is asked with, a path in examples/ without its ending. */
  readonly list: string;
  readonly slot: string;
  readonly with: readonly string[];
  readonly player?: "casual";
}

const [INK_MELT, KAY, MIMINO] = [
  { team: "ink-melt", slot: "Wulfgard", with: ["Akekuri", "Liino"] },
  { team: "typhoeus-arcane-liino-kay", slot: "Kay", with: ["Perlica"] },
  { team: "si-mimino-rossi-akekuri", slot: "Mimino", with: ["Gilberta", "Arcane", "Perlica", "Pogranichnik"] },
];
export const QUESTIONS: Readonly<Record<string, Question>> = {
  "ink-melt": { ...INK_MELT, list: "ink-melt" },
  "ink-melt-casual": { ...INK_MELT, list: "ink-melt", player: "casual" },
  kay: { ...KAY, list: "typhoeus-arcane-liino-kay" },
  "kay-casual": { ...KAY, list: "variants/typhoeus-arcane-liino-kay-casual", player: "casual" },
  mimino: { ...MIMINO, list: "si-mimino-rossi-akekuri" },
  "mimino-casual": { ...MIMINO, list: "variants/si-mimino-rossi-akekuri-casual", player: "casual" },
};
/** Where a question's lists are, asked with one luck. */
const folderOf = (question: string, luck: number) => `${question}.${luck}`;

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const percent = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(100 * x).toFixed(1)}%`;

function ask(data: GameData, name: string, luck: number, out: string): string {
  const { team, list, slot, with: candidates, player } = questionOf(name);
  const [scenario, second] = [`examples/${team}.scenario.json`, `examples/${team}-zero.scenario.json`].map(readScenario) as [TimelineScenario, TimelineScenario];
  const question = { scenario, second, list: readRuleList(`examples/${list}.rules.json`), lists: [], slot: operatorId(data, slot), candidates: candidates.map((who) => operatorId(data, who)), roster: readRoster(data, "examples/roster.json"), player: readPlayer(player), luck };
  return slotTable(data, question, join(out, folderOf(name, luck)), (line) => process.stderr.write(`${line}\n`));
}

function questionOf(name: string): Question {
  const question = QUESTIONS[name];
  if (!question) throw new Error(`slot-shortfall: no question ${name}; there are ${Object.keys(QUESTIONS).join(", ")}`);
  return question;
}

/** One who was in the slot: what the list of each luck deals, and the best known one. */
export interface Asked {
  readonly question: string;
  readonly who: string;
  readonly incumbent: boolean;
  /** By luck, in one order for all rows of a question. */
  readonly dps: readonly number[];
  readonly known?: number | undefined;
}

/** What was asked in these folders, played on the same seeds, and the best of the lists the examples have for the same team. */
function askedIn(data: GameData, folders: readonly string[]): Asked[] {
  return Object.entries(QUESTIONS).flatMap(([question, { slot, player }]) => {
    const asked = folders.flatMap((folder) => readdirSync(folder).filter((name) => name.slice(0, name.lastIndexOf(".")) === question).map((name) => join(folder, name)));
    const [some] = asked;
    if (some === undefined) return [];
    const runs = new SearchRuns(data, { seconds: 300, reaction: 0.3, player: readPlayer(player) });
    const rows = readdirSync(some).filter((name) => /^[^.]*(?<!-zero)\.scenario\.json$/.test(name)).map((name) => name.replace(".scenario.json", ""));
    return rows.map((who): Asked => {
      const fights = [who, `${who}-zero`].map((name) => readScenario(join(some, `${name}.scenario.json`)));
      const team = (fights[0] as TimelineScenario).team;
      const deals = (path: string) => mean(objectiveOf(fights.map((fight) => runs.play(fight, readRules(path, data, team), SEEDS, FIRST))));
      const named = (one: TimelineScenario["team"]) => one.map(({ operator }) => operator).sort().join();
      const known = allCases().filter(({ name, scenario }) => !/ (weak|bare)$/.test(name) && named(readScenario(`${scenario}.scenario.json`).team) === named(team));
      return { question, who, incumbent: who === slot.toLowerCase(), dps: asked.map((folder) => deals(join(folder, `${who}.rules.json`))), ...(known.length > 0 && { known: Math.max(...known.map(({ rules }) => deals(rules))) }) };
    });
  });
}

/** Nobody in the slot: the gap hardly moves, so it isn't counted with the others'. */
const NOBODY = "empty-slot";

/** The table: per row its gap to who is there by each luck and how far short of the best known, and per question the gaps' spread. */
export function trustLines(rows: readonly Asked[]): string[] {
  const lines = [`${"question, who is in the slot".padEnd(34)}${"spread".padStart(8)}  the gap to the operator who is there, by luck; against the best list known`];
  const spreads: { readonly question: string; readonly square: number; readonly free: number }[] = [];
  const pairs: number[] = [];
  const shorts: number[] = [];
  for (const { question, who, incumbent, dps, known } of rows) {
    const there = rows.find((row) => row.question === question && row.incumbent)?.dps as readonly number[];
    const gaps = dps.map((x, i) => x / (there[i] as number) - 1);
    const square = gaps.reduce((sum, gap) => sum + (gap - mean(gaps)) ** 2, 0);
    if (!incumbent && who !== NOBODY && gaps.length > 1) {
      spreads.push({ question, square, free: gaps.length - 1 });
      gaps.forEach((a, i) => gaps.slice(i + 1).forEach((b) => pairs.push(Math.abs(a - b))));
    }
    const short = known === undefined ? [] : dps.map((x) => x / known - 1);
    shorts.push(...short);
    const spread = incumbent || gaps.length < 2 ? "" : `${(100 * Math.sqrt(square / (gaps.length - 1))).toFixed(1)}%`;
    lines.push(`${`${question}, ${who}`.padEnd(34)}${spread.padStart(8)}  ${incumbent ? `there: ${dps.map((x) => Math.round(x)).join(" ")}` : gaps.map(percent).join(" ")}${short.length > 0 ? `; ${short.map(percent).join(" ")}` : ""}`);
  }
  for (const question of new Set(spreads.map((one) => one.question))) {
    const its = spreads.filter((one) => one.question === question);
    const sum = (of: (one: (typeof spreads)[number]) => number) => its.reduce((all, one) => all + of(one), 0);
    lines.push(`${question}, asked again: a gap's spread is ${(100 * Math.sqrt(sum(({ square }) => square) / sum(({ free }) => free))).toFixed(1)}% over ${its.length} rows`);
  }
  if (pairs.length > 0) {
    pairs.sort((a, b) => a - b);
    const at = (share: number) => (100 * (pairs[Math.min(pairs.length - 1, Math.floor(share * pairs.length))] as number)).toFixed(1);
    lines.push(`Two answers are ${at(0.5)} apart in half of ${pairs.length} pairs, over ${at(0.9)} in a tenth, at most ${at(1)}`);
  }
  if (shorts.length > 0) lines.push(`Short of the best list known, 0 for one that is ahead: ${(100 * mean(shorts.map((x) => Math.max(0, -x)))).toFixed(1)}% in the mean of ${shorts.length}, over 5% in ${shorts.filter((x) => x < -0.05).length}, at most ${(100 * Math.max(...shorts.map((x) => -x))).toFixed(1)}%`);
  return lines;
}

function main(): void {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { ask: { type: "string" }, luck: { type: "string", default: "0" }, out: { type: "string" }, list: { type: "boolean" } } });
  const print = (line: string) => process.stdout.write(`${line}\n`);
  if (values.list) return Object.entries(QUESTIONS).forEach(([name, { slot, with: others, team, player }]) => print(`${name}: ${others.join(", ")} in ${slot}'s slot of ${team}, ${player ?? "tight"}`));
  if (values.ask !== undefined && values.out !== undefined) {
    [ask(loadGameData(), values.ask, Number(values.luck), values.out), "EFSIM-DONE slot-shortfall pass"].forEach(print);
    return;
  }
  if (positionals.length === 0 || !positionals.every((folder) => existsSync(folder))) throw new Error(headerUsage(import.meta.url));
  trustLines(askedIn(loadGameData(), positionals)).forEach(print);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !printHelp(process.argv.slice(2), import.meta.url)) main();
