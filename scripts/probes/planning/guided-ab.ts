// Probe (scripts/probes/README.md): round 72 (2026-12-19, the round-71-rules-searches report point 2): a change to the
// guided rule search (packages/cli/src/guided.ts guidedSearch) measured on the example teams. Round 71's agent D wrote a
// scratch harness for it (a reduced search per team, the same search under another setting, then the input and both
// final lists paired on fresh seeds: 1 h 40 min under one lock ticket), and every round that changes a search had
// rebuilt one. Per team (rules.ts exampleTeams: examples/<team>.rules.json with its scenario and -zero companion) it
// runs the search twice, side A and side B, each a reduced preset over the options its JSON gives, from the example
// list, and prints each side's runs, seconds and kept edits; then the input list and the final lists played on
// `--compare-seeds` seeds from COMPARE_SEED (3001, which no search plays) on the given start and from zero, paired
// against the best by the objective (compareGuided, formatComparison).
//
// The preset (each a GuidedOptions field the side's JSON may override): rounds 2, candidates 12, random 2, screenSeeds
// 4, confirmSeeds 12, maxSeeds 16, no check or verify seeds: about 5–20 minutes of CPU a team and side at 3 workers.
// Heavy: under `node scripts/with-lock.ts --workers 3 --at worktree --name guided-ab node
// scripts/probes/planning/guided-ab.ts …` (its last line `EFSIM-DONE guided-ab pass`).
//
// A side's JSON: GuidedOptions' numbers and words (rounds, candidates, random, screenSeeds, confirmSeeds, maxSeeds,
// extend, penalty, objective, seconds, reaction), plus `"controlled"`: operator names or ids whose controlled variant
// (rules.ts controlledVariant) the search scores too, or "others" for every operator but the scenario's controlled one
// (e.g. `{"controlled":"others"}` against `{}`: round 71's point-3 question). The comparison plays every final list on
// the team's own two starts, whatever variants a side searched on.
//
// A code change (a constant, a rule in guided.ts) is two runs: one side at the base, `node scripts/at-commit.ts <base>
// --run scripts/probes/planning/guided-ab.ts -- --a '{}' --out scratch/guided-ab/base.json`, then here with `--with
// scratch/guided-ab/base.json`: that run's final lists join the comparison as rows "base:<side>".
//
// Usage: node scripts/probes/planning/guided-ab.ts --a <json> [--b <json>] [--teams <team,…>] [--compare-seeds n]
//          [--workers n] [--out <file>] [--with <file>…] [--label <name>] [--rules <team>=<file>…]
//   --a, --b          the two sides' options (JSON; `{}` is the preset alone); without --b only side A is searched
//   --teams           examples/ teams by name (default every example team with a rules list)
//   --compare-seeds   the comparison's seeds from 3001 (default 24)
//   --workers         worker threads (default: cores less one)
//   --out             this run's final lists as JSON ({label, teams: {team: {A, B}}}) for a later run's --with
//   --with            (repeatable) an earlier run's --out: its final lists as more rows of each team's comparison
//   --label           this run's name in --out (default "tree")
//   --rules           (repeatable) <team>=<rules.json>: that team's searches start from this list, not its example
//                     (round 81: every example list was at its optimum, so a search change kept nothing on them)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { compareGuided, formatComparison, guidedOutList, guidedSearch, type GuidedOptions, type GuidedResult } from "../../../packages/cli/src/guided.ts";
import { controlledVariant, exampleTeams, readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** The reduced search every side starts from (round 71's harness's settings). */
export const GUIDED_AB_PRESET: GuidedOptions = { rounds: 2, candidates: 12, random: 2, screenSeeds: 4, confirmSeeds: 12, maxSeeds: 16, checkSeeds: 0, verifySeeds: 0 };

const NUMBER_FIELDS = ["rounds", "candidates", "random", "screenSeeds", "screenFirst", "confirmSeeds", "maxSeeds", "extend", "penalty", "seconds", "reaction"] as const;

/** A side's JSON as search options over the preset: its numbers, its objective and its controlled variants (refusing any other field). */
export function sideOptions(data: GameData, json: string, scenario: TimelineScenario, also: TimelineScenario): GuidedOptions {
  const raw = JSON.parse(json) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...GUIDED_AB_PRESET };
  for (const [k, v] of Object.entries(raw)) {
    if ((NUMBER_FIELDS as readonly string[]).includes(k)) {
      if (typeof v !== "number" || !(v >= 0)) throw new Error(`guided-ab: ${k} is a number ≥ 0, not ${JSON.stringify(v)}`);
      out[k] = v;
    } else if (k === "objective") {
      if (v !== "mean" && v !== "first") throw new Error(`guided-ab: objective is "mean" or "first", not ${JSON.stringify(v)}`);
      out[k] = v;
    } else if (k !== "controlled") throw new Error(`guided-ab: ${k} isn't a side option (${[...NUMBER_FIELDS, "objective", "controlled"].join(", ")})`);
  }
  const team = scenario.team.map((b) => b.operator);
  const ctl = raw["controlled"];
  const ops = ctl === undefined ? [] : ctl === "others" ? team.filter((op) => op !== (scenario.controlled ?? team[0])) : Array.isArray(ctl) ? (ctl as string[]) : [String(ctl)];
  if (ops.length) out["variants"] = ops.map((op) => controlledVariant(data, scenario, also, op));
  return out as GuidedOptions;
}

/** What the report says of one side's search: its runs, seconds and the edits it kept. */
export function sideLine(name: string, g: GuidedResult): string {
  const kept = g.rounds.flatMap((r) => (r.kept ? [`round ${r.round}: ${r.kept.text}`] : []));
  return `  side ${name}: ${g.runs} runs in ${g.secondsTaken.toFixed(0)} s on ${g.settings.workers} worker${g.settings.workers === 1 ? "" : "s"}; ${g.starts.length} start${g.starts.length === 1 ? "" : "s"} scored; kept ${kept.length ? kept.join("; ") : "nothing"}`;
}

interface Saved {
  readonly label: string;
  readonly teams: Readonly<Record<string, Readonly<Record<string, RuleList>>>>;
}

async function main(argv: readonly string[]): Promise<number> {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      a: { type: "string" },
      b: { type: "string" },
      teams: { type: "string" },
      "compare-seeds": { type: "string", default: "24" },
      workers: { type: "string" },
      out: { type: "string" },
      with: { type: "string", multiple: true },
      label: { type: "string", default: "tree" },
      rules: { type: "string", multiple: true },
    },
  });
  const startLists = new Map((values.rules ?? []).map((x) => {
    const at = x.indexOf("=");
    if (at <= 0) throw new Error(`guided-ab: --rules is <team>=<rules.json>, not ${x}`);
    return [x.slice(0, at), x.slice(at + 1)] as const;
  }));
  if (!values.a) throw new Error("guided-ab: --a <json> is required (`{}`: the preset alone)");
  const data = loadGameData();
  const teams = values.teams ? values.teams.split(",") : exampleTeams();
  const seeds = Number(values["compare-seeds"]);
  const workers = values.workers ? { workers: Number(values.workers) } : {};
  const withs = (values.with ?? []).map((f) => JSON.parse(readFileSync(f, "utf8")) as Saved);
  const sides = [["A", values.a], ...(values.b ? [["B", values.b]] : [])] as const;
  const saved: Record<string, Record<string, RuleList>> = {};
  const progress = (l: string) => process.stderr.write(`${l}\n`);
  for (const team of teams) {
    const scenario = readScenario(join(ROOT, "examples", `${team}.scenario.json`));
    const zero = readScenario(join(ROOT, "examples", `${team}-zero.scenario.json`));
    const input = readRuleList(startLists.get(team) ?? join(ROOT, "examples", `${team}.rules.json`));
    const also = { scenario: zero as Omit<TimelineScenario, "rotation">, label: "from zero" };
    process.stdout.write(`\n${team}:\n`);
    const finals: { file: string; list: RuleList }[] = [{ file: "input", list: input }];
    saved[team] = {};
    for (const [name, json] of sides) {
      progress(`guided-ab: ${team}, side ${name}`);
      const g = await guidedSearch(data, scenario, input, { ...sideOptions(data, json, scenario, zero), ...workers, also, label: team, progress: (l) => progress(`  ${l}`) });
      const list = g.rounds.some((r) => r.kept) ? guidedOutList(g) : g.start.list;
      saved[team][name] = list;
      finals.push({ file: `side ${name}`, list });
      process.stdout.write(`${sideLine(name, g)}\n`);
    }
    for (const w of withs) for (const [name, list] of Object.entries(w.teams[team] ?? {})) finals.push({ file: `${w.label}:${name}`, list });
    const c = await compareGuided(data, scenario, finals, { ...GUIDED_AB_PRESET, ...workers, also, seeds, progress });
    process.stdout.write(`${formatComparison(c).join("\n")}\n`);
  }
  if (values.out) {
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, JSON.stringify({ label: values.label, teams: saved } satisfies Saved, null, 1) + "\n");
    process.stdout.write(`\nWrote ${values.out} (the final lists, label ${values.label}).\n`);
  }
  process.stdout.write("EFSIM-DONE guided-ab pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (e: unknown) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.stdout.write("EFSIM-DONE guided-ab fail\n");
      process.exitCode = 1;
    },
  );
}
