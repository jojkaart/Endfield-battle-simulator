// README.md's two accuracy tables, for a reader who plays the game: how far off each operator's and each stage's logged
// fights are, and where the error comes from (round 120; the owner, 2026-12-24: "a breakdown of accuracy per operator as
// well an explanation for where the error comes from when it's understood", "accuracy per stage would be nice as well").
// The numbers come from the log verdict snapshots, as docs/accuracy.md's do; the words from docs/accuracy-causes.json,
// written by hand. The hold-outs are left out of both.
//
// Usage: node scripts/readme-accuracy.ts [--write]     (npm run accuracy runs it with --write after accuracy.ts)
//   (none)    print both tables
//   --write   put them between README.md's markers (<!-- accuracy:operators --> … <!-- /accuracy:operators -->)
// Either way it names the explanations to read again: the error has moved by half of what it was when they were written
// and by more than a point.

import { readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, Names, readTable } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { rulesScenario, type GameData } from "@efsim/engine";
import { compileFight, Unsupported } from "@efsim/lean";
import { devFixtures, fixtureStageOf } from "@efsim/logs";
import { allLogs, operatorNames, readSnapshots, ROOT, type Snapshots } from "./accuracy.ts";
import { printHelp } from "./usage.ts";

const README = "README.md";
const CAUSES = "docs/accuracy-causes.json";
/** Under so many fights an average says little: the table marks it. */
const FEW = 5;
/** A stage has a row of its own from this many fights, or from this mean error (%). */
const OWN_ROW = { fights: 5, error: 3 };

/** An explanation: the words, what backs them, and the mean |error| (%) it was written at. */
interface Cause {
  readonly why: string;
  readonly link?: string;
  readonly at: number;
}
export type Causes = Readonly<Record<"operators" | "stages", Readonly<Record<string, Cause>>>>;

/** One row's fights: its name, and the signed error (%) of each. */
export interface Row {
  readonly name: string;
  readonly errors: readonly number[];
}

/** A stage as a player knows it: its kind, its name with its boss, and whether a rule list can be simulated against it. */
export interface Stage extends Row {
  readonly id: string;
  readonly kind: string;
  readonly plays: boolean;
}

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const meanError = (row: Row) => mean(row.errors.map(Math.abs));
const percent = (x: number) => `${x.toFixed(1)}%`;

/** The middle fight's |error|. */
function middle(row: Row): number {
  const sorted = row.errors.map(Math.abs).sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? (sorted[half] as number) : mean(sorted.slice(half - 1, half + 1));
}

/** The signed mean, where it is a lean: at least FEW fights, two thirds of them off to its side, and a point or more. */
export function lean(row: Row): string {
  const signed = mean(row.errors);
  const sameSide = row.errors.filter((error) => error * signed > 0).length;
  if (row.errors.length < FEW || sameSide * 3 < row.errors.length * 2 || Math.abs(signed) < 1) return "";
  return `${percent(Math.abs(signed))} too ${signed > 0 ? "high" : "low"}`;
}

const byError = (a: Row, b: Row) => meanError(b) - meanError(a) || a.name.localeCompare(b.name);
const fights = (row: Row) => `${row.errors.length}${row.errors.length < FEW ? " (few)" : ""}`;
const numbers = (row: Row) => `${fights(row)} | ${percent(meanError(row))} | ${percent(middle(row))} | ${lean(row)}`;
const words = (cause: Cause | undefined) => (cause ? `${cause.why}${cause.link ? ` ([more](${cause.link}))` : ""}` : "not looked at yet");

/** The operators' table, the largest error first; `unlogged`: the operators with a kit and no log. */
export function operatorTable(rows: readonly Row[], unlogged: readonly string[], causes: Causes): string {
  return [
    "| Operator | Fights | Average error | Middle fight | Leans | Where the error comes from |",
    "|---|---|---|---|---|---|",
    ...[...rows].sort(byError).map((row) => `| ${row.name} | ${numbers(row)} | ${words(causes.operators[row.name])} |`),
    "",
    `In no log yet, so never checked: ${[...unlogged].sort().join(", ")}.`,
  ].join("\n");
}

/** The stages' table: per kind a row over all its fights, then the stages with enough fights or error for their own. */
export function stageTable(stages: readonly Stage[], causes: Causes): string {
  const kinds = [...new Set(stages.map((stage) => stage.kind))].sort();
  return [
    "| Stage | Fights | Average error | Middle fight | Leans | Rule lists play there | Where the error comes from |",
    "|---|---|---|---|---|---|---|",
    ...kinds.flatMap((kind) => {
      const all = stages.filter((stage) => stage.kind === kind);
      const own = all.filter((stage) => stage.errors.length >= OWN_ROW.fights || meanError(stage) > OWN_ROW.error);
      const row = (name: string, whole: Row, plays: string, why: string) => `| ${name} | ${numbers(whole)} | ${plays} | ${why} |`;
      return [
        row(`**${kind}**, all ${all.length}`, { name: kind, errors: all.flatMap((stage) => stage.errors) }, `${all.filter((stage) => stage.plays).length} of ${all.length}`, words(causes.stages[kind])),
        ...own.sort(byError).map((stage) => row(stage.name, stage, stage.plays ? "yes" : "no", words(causes.stages[stage.id]))),
      ];
    }),
  ].join("\n");
}

/** The explanations whose number has moved away: by half of what it was, and by more than a point. */
export function wordsToReadAgain(rows: readonly Row[], causes: Causes["operators"]): string[] {
  return rows.flatMap((row) => {
    const cause = causes[row.name];
    const moved = cause && Math.abs(meanError(row) - cause.at);
    return cause && moved && moved > 1 && moved > cause.at / 2 ? [`${row.name}: written at ${percent(cause.at)}, now ${percent(meanError(row))}`] : [];
  });
}

/** Each operator's error per fight, the two Endministrators as the one operator they are. */
export function operatorRows(snapshots: Snapshots, names: ReadonlyMap<string, string>): Row[] {
  const errors = new Map<string, number[]>();
  for (const { group, entry } of allLogs(snapshots).values()) {
    if (group === "holdout") continue;
    for (const [id, name] of names) {
      const error = entry["totals"]?.[`operator ${id}`];
      if (typeof error === "number") errors.set(name, [...(errors.get(name) ?? []), error]);
    }
  }
  return [...errors].map(([name, all]) => ({ name, errors: all }));
}

/** DungeonTable's categories as the table calls them. */
const KINDS: Readonly<Record<string, string>> = { dungeon_bossrush: "Boss rushes", dungeon_seasontower: "Towers", dungeon_highdifficulty: "Hard stages (Agony)" };

/** Whether the core plays a rule list against an enemy (docs/design/lean-core.md "What is refused"): asked with an example team. */
function plays(data: GameData, enemy: string, level: number): boolean {
  const scenario = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json"));
  try {
    compileFight(data, rulesScenario(data, { ...scenario, target: { ...scenario.target, enemy, level } }));
    return true;
  } catch (error) {
    if (error instanceof Unsupported) return false;
    throw error;
  }
}

/** The development logs' stages, each with its fights' errors. */
function stagesOf(data: GameData, snapshots: Snapshots): Stage[] {
  const table = readTable("rmxlinux", "DungeonTable") as Record<string, { readonly dungeonName: unknown; readonly dungeonCategory: string }>;
  const text = new Names();
  const logs = allLogs(snapshots);
  const stages = new Map<string, Stage & { readonly errors: number[] }>();
  for (const { file, fx } of devFixtures()) {
    const error = logs.get(relative(join(ROOT, "fixtures"), file))?.entry["totals"]?.["damage"];
    const id = fixtureStageOf(data, fx)?.stage;
    const row = id === undefined ? undefined : table[id];
    if (typeof error !== "number" || id === undefined || !row) continue;
    const known = stages.get(id);
    if (known) {
      known.errors.push(error);
      continue;
    }
    const { id: enemy, level } = fx.enemy;
    // A stage's own version of an enemy can lack a name: then its template's (eny_0090_wgabyss_hdg010, Tidalklast).
    const named = data.enemies[enemy]?.name.startsWith("eny_") ? (/^eny_\d+_[a-z]+/.exec(enemy)?.[0] ?? enemy) : enemy;
    const number = /^indie_(?:battletower|hard)0*(\d+)/.exec(id)?.[1];
    const title = text.resolve(row.dungeonName, { source: "rmxlinux", path: `DungeonTable.${id}.dungeonName` });
    const boss = data.enemies[named]?.name ?? enemy;
    stages.set(id, { id, kind: KINDS[row.dungeonCategory] ?? "Other stages", name: `${number ? `${number}, ` : ""}${title}${title.includes(boss) ? "" : ` (${boss})`}`, plays: plays(data, enemy, level), errors: [error] });
  }
  return [...stages.values()];
}

/** Both tables from the snapshots and the explanations, and the explanations to read again. */
export async function readmeTables(): Promise<{ readonly operators: string; readonly stages: string; readonly again: readonly string[] }> {
  const causes = JSON.parse(readFileSync(join(ROOT, CAUSES), "utf8")) as Causes;
  const snapshots = readSnapshots();
  const data = loadGameData();
  const operators = operatorRows(snapshots, await operatorNames());
  const logged = new Set(operators.map((row) => row.name));
  const unlogged = Object.keys(data.kits.operators).flatMap((id) => data.operators[id]?.name ?? []).filter((name) => !logged.has(name));
  const stages = stagesOf(data, snapshots);
  const again = [...wordsToReadAgain(operators, causes.operators), ...wordsToReadAgain(stages.map((stage) => ({ ...stage, name: stage.id })), causes.stages)];
  return { operators: operatorTable(operators, unlogged, causes), stages: stageTable(stages, causes), again };
}

/** README.md's text with a table between its markers. */
export function withTable(readme: string, name: string, table: string): string {
  const [start, end] = [`<!-- accuracy:${name} -->`, `<!-- /accuracy:${name} -->`];
  const [from, to] = [readme.indexOf(start), readme.indexOf(end)];
  if (from < 0 || to < from) throw new Error(`${README} lacks the markers ${start} … ${end}`);
  return `${readme.slice(0, from + start.length)}\n\n${table}\n\n${readme.slice(to)}`;
}

async function main(write: boolean): Promise<void> {
  const { operators, stages, again } = await readmeTables();
  if (write) {
    const file = join(ROOT, README);
    writeFileSync(file, withTable(withTable(readFileSync(file, "utf8"), "operators", operators), "stages", stages));
    console.log(`accuracy: wrote ${README}'s two tables`);
  } else console.log(`${operators}\n\n${stages}`);
  if (again.length) console.log(`accuracy: read these explanations again (${CAUSES}; then set their "at"), the error has moved:\n${again.map((line) => `  ${line}`).join("\n")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  await main(process.argv.includes("--write"));
}
