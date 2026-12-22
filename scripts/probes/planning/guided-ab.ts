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
// extend, penalty, objective, rollouts, seconds, reaction), plus `"controlled"`: operator names or ids whose controlled variant
// (rules.ts controlledVariant) the search scores too, or "others" for every operator but the scenario's controlled one
// (e.g. `{"controlled":"others"}` against `{}`: round 71's point-3 question). The comparison plays every final list on
// the team's own two starts, whatever variants a side searched on.
//
// A code change (a constant, a rule in guided.ts) is two runs: one side at the base, `node scripts/at-commit.ts <base>
// --run scripts/probes/planning/guided-ab.ts -- --a '{}' --out scratch/guided-ab/base.json`, then here with `--with
// scratch/guided-ab/base.json`: that run's final lists join the comparison as rows "base:<side>", its CPU and runs the
// last lines.
//
// The example lists are the searches' own output, so a search from one keeps nothing and "the same lists" proves nothing
// of a search change (round 81). `--weak` (round 84, the round-81-c-search-speed report point 1) also searches from each
// team's weakened list, scripts/probes/planning/weak/<team>.rules.json: one rule of the example list removed or
// loosened, so that the search keeps a known edit (weak/index.json: what was weakened, and `restores`, a part of a list
// file's text the weakened list lacks and the search's final list has). Per team it says whether each side's has it;
// where the unchanged code's doesn't, a kit or engine change has moved the team's optimum, and the weak list needs
// another weakening.
//
// Each side's CPU seconds (the process's, its pool's worker threads included) are beside its runs, and the last lines
// sum both over the searches (round 84, the round-81-c-search-speed report point 2: the wall seconds under a shared
// lock are the load's): a search change's speed claim. The runs are exact; the CPU moves with the machine's clock and
// what shares its caches.
//
// Usage: node scripts/probes/planning/guided-ab.ts --a <json> [--b <json>] [--teams <team,…>] [--compare-seeds n]
//          [--workers n] [--out <file>] [--with <file>…] [--label <name>] [--rules <team>=<file>…] [--weak|--weak-only]
//   --a, --b          the two sides' options (JSON; `{}` is the preset alone); without --b only side A is searched
//   --teams           examples/ teams by name (default every example team with a rules list)
//   --compare-seeds   the comparison's seeds from 3001 (default 24; 0: no comparison)
//   --workers         worker threads (default: cores less one)
//   --out             this run's final lists as JSON ({label, teams: {team: {A, B}}}) for a later run's --with
//   --with            (repeatable) an earlier run's --out: its final lists as more rows of each team's comparison
//   --label           this run's name in --out (default "tree")
//   --rules           (repeatable) <team>=<rules.json>: that team's searches start from this list, not its example
//                     (round 81: every example list was at its optimum, so a search change kept nothing on them)
//   --weak            also from each team's weakened list (above); --weak-only: from those alone
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { compareGuided, formatComparison, guidedOutList, guidedSearch, type GuidedOptions, type GuidedResult } from "../../../packages/cli/src/guided.ts";
import { controlledVariant, exampleTeams, readRuleList, ruleListText } from "../../../packages/cli/src/rules.ts";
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
    } else if (k === "rollouts") {
      if (v !== "stuck" && v !== "every" && v !== "none") throw new Error(`guided-ab: rollouts is "stuck", "every" or "none", not ${JSON.stringify(v)}`);
      out[k] = v;
    } else if (k !== "controlled") throw new Error(`guided-ab: ${k} isn't a side option (${[...NUMBER_FIELDS, "objective", "rollouts", "controlled"].join(", ")})`);
  }
  const team = scenario.team.map((b) => b.operator);
  const ctl = raw["controlled"];
  const ops = ctl === undefined ? [] : ctl === "others" ? team.filter((op) => op !== (scenario.controlled ?? team[0])) : Array.isArray(ctl) ? (ctl as string[]) : [String(ctl)];
  if (ops.length) out["variants"] = ops.map((op) => controlledVariant(data, scenario, also, op));
  return out as GuidedOptions;
}

/** What the report says of one side's search: its runs, CPU and wall seconds and the edits it kept. */
export function sideLine(name: string, g: GuidedResult, cpu: number): string {
  const kept = g.rounds.flatMap((r) => (r.kept ? [`round ${r.round}: ${r.kept.text}`] : []));
  return `  side ${name}: ${g.runs} runs, CPU ${cpu.toFixed(1)} s (wall ${g.secondsTaken.toFixed(0)} s on ${g.settings.workers} worker${g.settings.workers === 1 ? "" : "s"}); ${g.starts.length} start${g.starts.length === 1 ? "" : "s"} scored; kept ${kept.length ? kept.join("; ") : "nothing"}`;
}

/** What one side's search cost and kept (Saved.cost). */
export interface SideCost {
  readonly runs: number;
  readonly cpu: number;
  readonly kept: readonly string[];
}

/** A run's --out: per searched list (a team, "<team> (weak)") and side, the final list and the search's cost. */
interface Saved {
  readonly label: string;
  readonly teams: Readonly<Record<string, Readonly<Record<string, RuleList>>>>;
  readonly cost?: Readonly<Record<string, Readonly<Record<string, SideCost>>>>;
}

/** A team's weakened list (weak/index.json; the module comment): its file beside the index is <team>.rules.json. */
export interface WeakList {
  readonly team: string;
  /** What was removed from or loosened in the team's example list. */
  readonly weakened: string;
  /** What the known edit brings: a part of the list's text in the examples' form (ruleListText) the weak list lacks. */
  readonly restores: string;
}
export const WEAK_DIR = join(ROOT, "scripts", "probes", "planning", "weak");
export const weakLists = (): WeakList[] => JSON.parse(readFileSync(join(WEAK_DIR, "index.json"), "utf8")) as WeakList[];

/** Whether each side (by its label; its final list's text, ruleListText) kept a weak list's known edit. */
export function weakLine(w: WeakList, sides: readonly { readonly label: string; readonly text: string; readonly kept: readonly string[] }[]): string {
  const words = sides.map((s) => `${s.label} ${s.text.includes(w.restores) ? "kept it" : s.kept.length ? "DIDN'T keep it (it kept another)" : "DIDN'T keep it (it kept nothing)"}`);
  return `  weak list (${w.weakened}; the known edit brings ${w.restores}): ${words.join("; ")}`;
}

/**
 * The last lines: each side's CPU seconds and runs summed over the searches every side made, against the first side's
 * (the first --with run's, where there is one: its code is the base).
 */
export function totalLines(sides: readonly { readonly label: string; readonly cost: Readonly<Record<string, SideCost>> }[]): string[] {
  const keys = Object.keys(sides[0]?.cost ?? {}).filter((k) => sides.every((s) => s.cost[k]));
  if (sides.length === 0 || keys.length === 0) return [];
  const sum = (s: (typeof sides)[number], f: (c: SideCost) => number) => keys.reduce((a, k) => a + f(s.cost[k] as SideCost), 0);
  const base = sides[0] as (typeof sides)[number];
  const ratio = (s: (typeof sides)[number], f: (c: SideCost) => number) => (s === base ? "" : ` (×${(sum(s, f) / sum(base, f)).toFixed(2)})`);
  return [
    `Total over ${keys.length} search${keys.length === 1 ? "" : "es"} a side:`,
    ...sides.map((s) => `  ${s.label}: CPU ${sum(s, (c) => c.cpu).toFixed(1)} s${ratio(s, (c) => c.cpu)}, ${sum(s, (c) => c.runs)} runs${ratio(s, (c) => c.runs)}`),
  ];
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
      weak: { type: "boolean", default: false },
      "weak-only": { type: "boolean", default: false },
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
  const cost: Record<string, Record<string, SideCost>> = {};
  const progress = (l: string) => process.stderr.write(`${l}\n`);
  const weak = values.weak || values["weak-only"] ? weakLists().filter((w) => teams.includes(w.team)) : [];
  const lacking = values["weak-only"] ? teams.filter((t) => !weak.some((w) => w.team === t)) : [];
  if (lacking.length && values.teams) throw new Error(`guided-ab: no weakened list for ${lacking.join(", ")} (scripts/probes/planning/weak/index.json)`);
  const searches: { key: string; team: string; file: string; weak?: WeakList }[] = teams.flatMap((team) => [
    ...(values["weak-only"] ? [] : [{ key: team, team, file: startLists.get(team) ?? join(ROOT, "examples", `${team}.rules.json`) }]),
    ...weak.filter((w) => w.team === team).map((w) => ({ key: `${team} (weak)`, team, file: join(WEAK_DIR, `${team}.rules.json`), weak: w })),
  ]);
  for (const { key, team, file, weak: known } of searches) {
    const scenario = readScenario(join(ROOT, "examples", `${team}.scenario.json`));
    const zero = readScenario(join(ROOT, "examples", `${team}-zero.scenario.json`));
    const input = readRuleList(file);
    const also = { scenario: zero as Omit<TimelineScenario, "rotation">, label: "from zero" };
    process.stdout.write(`\n${key}:\n`);
    const finals: { file: string; list: RuleList }[] = [{ file: "input", list: input }];
    saved[key] = {};
    cost[key] = {};
    for (const [name, json] of sides) {
      progress(`guided-ab: ${key}, side ${name}`);
      const cpu0 = process.cpuUsage();
      const g = await guidedSearch(data, scenario, input, { ...sideOptions(data, json, scenario, zero), ...workers, also, label: key, progress: (l) => progress(`  ${l}`) });
      const used = process.cpuUsage(cpu0);
      const cpu = (used.user + used.system) / 1e6;
      const list = g.rounds.some((r) => r.kept) ? guidedOutList(g) : g.start.list;
      saved[key][name] = list;
      cost[key][name] = { runs: g.runs, cpu, kept: g.rounds.flatMap((r) => (r.kept ? [r.kept.text] : [])) };
      finals.push({ file: `side ${name}`, list });
      process.stdout.write(`${sideLine(name, g, cpu)}\n`);
    }
    for (const w of withs) for (const [name, list] of Object.entries(w.teams[key] ?? {})) finals.push({ file: `${w.label}:${name}`, list });
    if (known) {
      const from = (label: string, s: Pick<Saved, "teams" | "cost">) => Object.entries(s.cost?.[key] ?? {}).map(([name, x]) => ({ label: label ? `${label}:${name}` : `side ${name}`, text: ruleListText(data, s.teams[key]?.[name] as RuleList), kept: x.kept }));
      process.stdout.write(`${weakLine(known, [...withs.flatMap((w) => from(w.label, w)), ...from("", { teams: saved, cost })])}\n`);
    }
    if (seeds > 0) {
      const c = await compareGuided(data, scenario, finals, { ...GUIDED_AB_PRESET, ...workers, also, seeds, progress });
      process.stdout.write(`${formatComparison(c).join("\n")}\n`);
    }
  }
  const bySide = (label: string, c: Saved["cost"]) => {
    const names = [...new Set(Object.values(c ?? {}).flatMap((x) => Object.keys(x)))];
    return names.map((n) => ({ label: label ? `${label}:${n}` : `side ${n}`, cost: Object.fromEntries(Object.entries(c ?? {}).flatMap(([k, x]) => (x[n] ? [[k, x[n]]] : []))) }));
  };
  const totals = totalLines([...withs.flatMap((w) => bySide(w.label, w.cost)), ...bySide("", cost)]);
  if (totals.length) process.stdout.write(`\n${totals.join("\n")}\n`);
  if (values.out) {
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, JSON.stringify({ label: values.label, teams: saved, cost } satisfies Saved, null, 1) + "\n");
    process.stdout.write(`\nWrote ${values.out} (the final lists and costs, label ${values.label}).\n`);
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
