// The teams' numbers before and after a change, in one job: what every kit-change brief asks for (the team pages'
// `efsim rules --seeds 32 --first-seed 1001`, full energy and from zero, base and new code) and what agents ran as four
// to eight jobs and transcribed by hand (round-4 friction).
//
// Every team's example plays on both sides: its scenario's timeline with every hit (`simulate --verbose`) and its rules
// list over the seeds from both starts, on the lean core (since round 103: a base from before is refused, and a team or
// list its commit still played on the old engine is a row that says so). The table: DPS (sd), as a bot, at 0.6 s, the
// scenario's 60 s timeline, the shares, how many seeds' totals differ at all and whether the timeline does, and (round
// 60, the round-59-rule-driver report point 1) the paired change ± its standard error per start and the objective
// across starts (the mean of both starts per seed), in `efsim rules --compare`'s words. A team whose every seed and
// timeline is the same on every side is one row a start, "unchanged".
//
// Usage: node scripts/team-ab.ts --base <ref> [--team <name>]… [--seeds n] [--first-seed n]
//        node scripts/team-ab.ts --variant <id>=<r>[,<id>=<r>…]… [--team <name>]… [--seeds n] [--first-seed n]
//   --team   an examples/<name>.scenario.json with <name>-zero.scenario.json and <name>.rules.json beside it
//            (default: every examples/<name>.rules.json with both scenarios, exampleTeams); a --team list that leaves
//            out a team whose kits changed since --base says so
//   --variant  (repeatable; instead of --base) one tree, two or more readings (round 52, the round-51-combo-queue
//            report point 1: a new reading whose default is the old behaviour is a no-op for --base): the working tree
//            plain against each variant's readings (`--assume`; a comma joins readings into one variant), a column per
//            variant with its change against plain. A team's seeds are one `efsim rules … --variant` table; it has no
//            bot, no slow player and no shares. Its readings are checked against the kits' and the engine's
//            assumptions, and one no rule list can be played under refused, first
//   --now <commit>  that commit's code instead of a snapshot of the tree (measure --with-team-ab)
//   A patch or an edits file (scripts/edit.ts) on the tree, without editing it:
//     node scripts/with-lock.ts --kind short --at worktree --patch <file> node scripts/team-ab.ts --base HEAD
//
// An example that stops playing on one side (its `simulate` throws, round 51: Typhoeus's combo held past her hover
// under combo-queue=queue) is a word of its row, with the error's first line, never a failed run; a side whose rules run
// throws is a table row with its error.
//
// Outside the test lock, a minute or two of one thread for every team (round 127, backlog theme 22): 32 seeds of a list
// take 3 s on the lean core. While they took minutes on the old engine, one seed's identity check decided which teams'
// ran, in tickets of their own: it missed a rare change (round 101: 14 of 192 fights moved, "unchanged"), and its
// seconds waited a quarter of an hour in the queue (round 103).
// The code is fixed at the start (scripts/at-commit.ts snapshotCommit: a commit of the working tree, run in its own
// worktree, removed after), so you can keep editing. Last line `EFSIM-DONE team-ab pass|fail`.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readScenario } from "@efsim/cli";
import { rulesFight, startsObjective } from "@efsim/engine";
import { paired } from "../packages/cli/src/diagnose.ts";
import { pct as formatPct } from "../packages/cli/src/format.ts";
import { RULES_SECONDS, exampleTeams, pairedText, readRules as readList, type RulesRecord, type TableCaseRecord } from "../packages/cli/src/rules.ts";
import { atCommit, removeAtCommit, snapshotCommit, treeDataLine } from "./at-commit.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The default teams: rules.ts exampleTeams, every examples/<name>.rules.json with both scenarios beside it (round 56,
 * the round-55-combo-order report point 3: the default pair left out the owner's team, Typhoeus, Arcane, Liino and Kay,
 * and Ink Melt, the two a combo-order change moved most). A new team page's rules file joins the default run by being
 * there, and the example tests read the same list (round 71).
 */
export const TEAMS: readonly string[] = exampleTeams(ROOT);

/** A team's operators (its example scenario's `team[].operator`). */
export function teamOperators(team: string, root = ROOT): string[] {
  const doc = JSON.parse(readFileSync(join(root, "examples", `${team}.scenario.json`), "utf8")) as { team?: { operator?: string }[] };
  return (doc.team ?? []).flatMap((b) => (b.operator ? [b.operator] : []));
}

/**
 * The default teams a `--team` list leaves out whose operators' kit files `changed` names (paths since the base:
 * packages/data/kits/operators/<id>.json), each with those operators: a kit change can't skip the team it moves.
 */
export function leftOutTeams(given: readonly string[], changed: readonly string[], all: readonly string[] = TEAMS, operatorsOf: (team: string) => readonly string[] = teamOperators): { readonly team: string; readonly operators: readonly string[] }[] {
  const kits = new Set(changed.flatMap((p) => /^packages\/data\/kits\/operators\/([\w-]+)\.json$/.exec(p)?.slice(1, 2) ?? []));
  return all.filter((t) => !given.includes(t)).flatMap((team) => {
    const operators = operatorsOf(team).filter((op) => kits.has(op));
    return operators.length ? [{ team, operators }] : [];
  });
}

/** A `simulate` output without what differs between two checkouts of the same behaviour (the provenance's "code at …") and the readings' names in its header. */
export function normalized(text: string): string {
  return text.replace(/code at [0-9a-f]+( with uncommitted changes)?/g, "code at …").replace(/; assuming [\w.-]+=[\w.-]+(?:, [\w.-]+=[\w.-]+)*$/gm, "");
}

/** The numbers of a rules run, rounded as its text rounds them (null: a variant's table, or a reference of another length, has none). */
export interface RulesNumbers {
  readonly dps: number;
  readonly sd: number;
  readonly bot: number | null;
  readonly slow: number | null;
  readonly timeline60: number | null;
  readonly shares: string | null;
  /** Each seed's DPS, not rounded. */
  readonly perSeed: readonly number[];
}

/** The numbers of a rules run's `--json` record. A tree before round 123 counted the DPS from the opener's end, so its DPS is made from the whole fight's damage, and its bot and slow player, which come without, are left out. */
export function numbersOfRecord(r: Pick<RulesRecord, "totals" | "whole" | "robust" | "reference" | "shares"> & Partial<Pick<RulesRecord, "dps">>): RulesNumbers {
  const ref = r.reference && r.reference.seconds === 60 ? Math.round(r.reference.total / r.reference.seconds) : null;
  const perSeed = r.totals.map((total) => total / r.whole.seconds);
  return {
    ...spreadOf(perSeed),
    bot: r.dps ? Math.round(r.robust.bot) : null,
    slow: r.dps ? Math.round(r.robust.slow) : null,
    timeline60: ref,
    shares: r.shares.map((s) => `${s.name} ${formatPct(s.share)}`).join(", "),
    perSeed,
  };
}

function spreadOf(perSeed: readonly number[]): Pick<RulesNumbers, "dps" | "sd"> {
  const dps = mean(perSeed);
  return { dps: Math.round(dps), sd: Math.round(Math.sqrt(mean(perSeed.map((x) => (x - dps) ** 2)))) };
}

/** A side's numbers from a case of a rules table (`efsim rules … --variant <v> --json`) on one of its starts. */
export function numbersOfCase({ perSeed }: Pick<TableCaseRecord, "perSeed">, start: number): RulesNumbers {
  const xs = perSeed[start] ?? [];
  return { ...spreadOf(xs), bot: null, slow: null, timeline60: null, shares: null, perSeed: xs };
}

/** The numbers of a rules run's `--json` output. A tree of rounds 103 to 115 fell back to the old engine and said so in its record. */
export function readRules(json: string): SideNumbers {
  const record = JSON.parse(json) as RulesRecord & { readonly engine?: string };
  if (record.engine === "old engine") return { ok: false, error: "its commit played this on the old engine, whose numbers aren't compared with the lean core's" };
  return { ok: true, numbers: numbersOfRecord(record) };
}

/** Throws where a base plays rule lists on the old engine alone. */
export function checkBase(base: string, root = ROOT): void {
  const { status } = spawnSync("git", ["cat-file", "-e", `${base}:packages/cli/src/ruleruns.ts`], { cwd: root, stdio: "ignore" });
  if (status !== 0) throw new Error(`--base ${base}: its rule lists play on the old engine, whose numbers aren't compared with the lean core's: take a commit from round 103 on (2026-12-23), or run that commit's own team-ab`);
}

/** A CLI run's output, or its failure: the error's last stderr line (a scenario that stops playing throws there). */
export type CliResult = { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: string };

function cli(tree: string, args: readonly string[]): CliResult {
  const r = spawnSync(process.execPath, [join(tree, "packages/cli/src/main.ts"), ...args], { cwd: tree, encoding: "utf8", maxBuffer: 256 << 20, env: youngGenerationEnv(process.env) });
  if (r.status !== 0) return { ok: false, error: (r.stderr || r.stdout).trim().split("\n").filter(Boolean).at(-1) ?? `exit ${r.status}` };
  return { ok: true, text: r.stdout };
}

/** One side of the comparison: a tree and the readings its runs take (`--assume`), with its column's label. */
export interface Side {
  readonly label: string;
  readonly tree: string;
  readonly assume: readonly string[];
}

/** A variant's `--assume` arguments: `a=x,b=y` → --assume a=x --assume b=y. */
export const assumeArgs = (variant: string): string[] => variant.split(",").filter(Boolean).flatMap((v) => ["--assume", v]);

/** How two sides' timelines compare: "the same" (both outputs, or both failures, alike), "differs", or which side stops playing and why. */
export function compareSides(a: CliResult, b: CliResult, labels: readonly [string, string]): string {
  if (a.ok && b.ok) return normalized(a.text) === normalized(b.text) ? SAME : "differs";
  if (!a.ok && !b.ok) return a.error === b.error ? SAME : `fails on both sides, differently (${labels[0]}: ${a.error}; ${labels[1]}: ${b.error})`;
  const [who, err] = a.ok ? [labels[1], (b as { error: string }).error] : [labels[0], (a as { error: string }).error];
  return `stops playing under ${who}: ${err}`;
}
const SAME = "the same";

const fmt = (x: number | null) => (x === null ? "-" : Math.round(x).toLocaleString("en-US"));
const pct = (a: number | null, b: number | null) => (a && b !== null ? `${b >= a ? "+" : ""}${((b / a - 1) * 100).toFixed(2)}%` : "-");

export interface Run {
  readonly team: string;
  readonly energy: "full" | "zero";
  readonly scenario: string;
  readonly rules: string;
}

type Values = ReturnType<typeof parse>;
const parse = (argv: string[]) =>
  parseArgs({
    args: argv,
    options: {
      base: { type: "string" },
      variant: { type: "string", multiple: true, default: [] },
      team: { type: "string", multiple: true, default: [] },
      seeds: { type: "string", default: "32" },
      "first-seed": { type: "string", default: "1001" },
      now: { type: "string" },
    },
  }).values;

const shortRef = (ref: string) => execFileSync("git", ["rev-parse", "--short=9", "--verify", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" }).trim();

function runsOf(teams: readonly string[]): Run[] {
  const runs = teams.flatMap((t): Run[] => [
    { team: t, energy: "full", scenario: `examples/${t}.scenario.json`, rules: `examples/${t}.rules.json` },
    { team: t, energy: "zero", scenario: `examples/${t}-zero.scenario.json`, rules: `examples/${t}.rules.json` },
  ]);
  for (const r of runs) for (const f of [r.scenario, r.rules]) if (!existsSync(join(ROOT, f))) throw new Error(`${f}: no such file (--team <name>: examples/<name>.scenario.json, -zero.scenario.json and .rules.json)`);
  return runs;
}

/** What the run compares: --base or --variant, one of them (checked before anything runs). */
export function checkMode(values: Pick<Values, "base" | "variant">): "base" | "variant" {
  if (values.base && values.variant.length) throw new Error("team-ab takes --base <ref> (two trees) or --variant <id>=<r> (one tree, two readings), not both");
  if (values.variant.length) {
    for (const v of values.variant) if (!v.split(",").every((x) => /^[\w.-]+=[\w.-]+$/.test(x))) throw new Error(`--variant ${v}: <id>=<reading>[,<id>=<reading>…]`);
    return "variant";
  }
  if (!values.base) throw new Error("team-ab takes --base <ref> (the code before the change), or --variant <id>=<r> (readings on this tree)");
  return "base";
}

/** The checkouts: the code to compare (a commit's own worktree, removed after) and the sides run on them. */
function trees(values: Values, commit: string): { sides: readonly Side[]; now: string; cleanup: () => void } {
  const now = resolve(ROOT, "scratch/at", `team-ab-${shortRef(commit)}-${process.pid}`);
  atCommit(commit, now);
  const cleanup = () => removeAtCommit(now);
  if (values.variant.length) return { sides: [{ label: "plain", tree: now, assume: [] }, ...values.variant.map((v) => ({ label: v, tree: now, assume: assumeArgs(v) }))], now, cleanup };
  const base = resolve(ROOT, "scratch/at", shortRef(values.base as string));
  atCommit(values.base as string, base);
  return { sides: [{ label: `Base (${values.base})`, tree: base, assume: [] }, { label: "Now", tree: now, assume: [] }], now, cleanup };
}

/** Per run and side after the first, how its scenario's timeline compares with the first side's, every hit (compareSides). */
export function timelines(sides: readonly Side[], run: (tree: string, args: readonly string[]) => CliResult = cli): (r: Run) => readonly string[] {
  return (r) => {
    const outs = sides.map((s) => run(s.tree, ["simulate", r.scenario, "--verbose", ...s.assume]));
    return sides.slice(1).map((s, i) => compareSides(outs[0] as CliResult, outs[i + 1] as CliResult, [(sides[0] as Side).label, s.label]));
  };
}

/** How many seeds' DPS differ between two sides at all (past a float's rounding). */
const differing = (a: readonly number[], b: readonly number[]) => a.filter((x, i) => !(Math.abs(x - (b[i] ?? NaN)) <= 1e-9 * Math.abs(x))).length;

/**
 * The table: every run's rules numbers per side (`results`) and its timelines (`timeline`: a word per side after the
 * first); a column per side, each after the first with its change against the first ("Change" for two trees, "vs plain"
 * for variants). A team whose every seed and timeline is the same is one "unchanged" row a start. A side whose rules run
 * fails shows its error.
 */
export function seedsRows(sides: readonly Side[], runs: readonly Run[], firstSeed: string, results: (r: Run, side: Side) => SideNumbers, timeline: (r: Run) => readonly string[]): string[] {
  const change = sides.length === 2 && !sides[1]?.assume.length ? "Change" : "vs plain";
  const head = `| Team | Energy | | ${sides.map((s, i) => (i ? `${s.label} | ${change}` : s.label)).join(" | ")} |`;
  const rows: string[] = [head, `|${"---|".repeat(3 + 1 + (sides.length - 1) * 2)}`];
  const blank = " |".repeat(1 + (sides.length - 1) * 2);
  const played = runs.map((r) => {
    const outs = sides.map((s) => results(r, s));
    const times = timeline(r);
    const [first] = outs;
    const differ = outs.map((o) => (o.ok && first?.ok ? differing(first.numbers.perSeed, o.numbers.perSeed) : null));
    return { r, outs, times, differ, same: differ.every((n) => n === 0) && times.every((t) => t === SAME) };
  });
  const perSeedOf = new Map<string, readonly (readonly number[])[]>();
  for (const { r, outs, times, differ } of played) {
    if (played.every((p) => p.r.team !== r.team || p.same)) {
      rows.push(`| ${r.team} | ${r.energy} | unchanged${sides[1]?.assume.length ? " under every variant" : ""} (every seed of its list and its scenario's timeline the same: the team page's numbers) |${blank}`);
      continue;
    }
    const nums = outs.map((o) => (o.ok ? o.numbers : null));
    const has = (field: keyof RulesNumbers) => nums.some((x) => x && x[field] !== null);
    const cell = (i: number, f: (x: RulesNumbers) => string) => (nums[i] ? f(nums[i] as RulesNumbers) : `fails: ${(outs[i] as { error: string }).error}`);
    const line = (label: string, f: (x: RulesNumbers) => string, d: (a: RulesNumbers, b: RulesNumbers) => string) =>
      `| ${label} | ${sides.map((_s, i) => (i ? `${cell(i, f)} | ${nums[0] && nums[i] ? d(nums[0], nums[i] as RulesNumbers) : "-"}` : cell(0, f))).join(" | ")} |`;
    rows.push(line(`${r.team} | ${r.energy} | DPS (sd)`, (x) => `${fmt(x.dps)} (${fmt(x.sd)})`, (a, b) => pct(a.dps, b.dps)));
    rows.push(`| | | seeds whose total differs at all; the scenario's timeline | ${sides.map((_s, i) => (i ? `${differ[i] === null ? "-" : `${differ[i]} of ${nums[i]?.perSeed.length}`}; ${times[i - 1]} | ` : "")).join(" | ")} |`);
    if (has("bot")) rows.push(line("| | as a bot / at 0.6 s", (x) => `${fmt(x.bot)} / ${fmt(x.slow)}`, (a, b) => `${pct(a.bot, b.bot)} / ${pct(a.slow, b.slow)}`));
    if (has("timeline60")) rows.push(line("| | the scenario's 60 s timeline", (x) => fmt(x.timeline60), (a, b) => pct(a.timeline60, b.timeline60)));
    if (has("shares")) rows.push(line(`| | shares (seed ${firstSeed})`, (x) => x.shares ?? "-", () => ""));
    // Round 60 (the round-59-rule-driver report point 1): the paired change ± its standard error per start, and the
    // objective across starts (the mean of full energy and from zero per seed) once both starts ran, in `efsim rules
    // --compare`'s words; only where every side's rules run went through.
    const each = nums.flatMap((x) => (x ? [x.perSeed] : []));
    if (each.length < sides.length) continue;
    const pairedRow = (label: string, xs: readonly (readonly number[])[]) =>
      `| ${label} | ${xs.map((s, i) => (i ? `${fmt(mean(s))} | ${pairedText(paired(xs[0] as readonly number[], s))}` : fmt(mean(s)))).join(" | ")} |`;
    rows.push(pairedRow(`| | paired change ± se (seeds ${firstSeed}–${Number(firstSeed) + (each[0]?.length ?? 0) - 1})`, each));
    perSeedOf.set(`${r.team} ${r.energy}`, each);
    const full = perSeedOf.get(`${r.team} full`);
    const zero = perSeedOf.get(`${r.team} zero`);
    if (r.energy === "zero" && full && zero) rows.push(pairedRow(`${r.team} | across starts | the objective (mean of both starts per seed)`, full.map((f, i) => startsObjective([f, zero[i] as readonly number[]]))));
  }
  return rows;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** A side's rules numbers, or why its run failed. */
export type SideNumbers = { readonly ok: true; readonly numbers: RulesNumbers } | { readonly ok: false; readonly error: string };

/**
 * Every variant beside the plain run: a table for each team, its cases in the order of the sides, its starts the energies.
 * One that can't play fails the table for all of them, and is named.
 */
export function variantResults(sides: readonly Side[], values: Pick<Values, "variant" | "seeds" | "first-seed">, run: (tree: string, args: readonly string[]) => CliResult = cli): (r: Run, side: Side) => SideNumbers {
  const tables = new Map<string, CliResult>();
  const tableOf = (tree: string, team: string, variants: readonly string[]) => {
    const [full, zero] = ["", "-zero"].map((x) => `examples/${team}${x}.scenario.json`) as [string, string];
    return run(tree, ["rules", full, `examples/${team}.rules.json`, "--also", zero, ...variants.flatMap((v) => ["--variant", v]), "--json", "--seeds", values.seeds, "--first-seed", values["first-seed"]]);
  };
  const named = (tree: string, team: string): CliResult => {
    const table = tableOf(tree, team, values.variant);
    if (table.ok) return table;
    const failing = values.variant.map((v) => [v, tableOf(tree, team, [v])] as const).filter(([, alone]) => !alone.ok);
    return failing.length > 0 ? { ok: false, error: failing.map(([v, alone]) => `under ${v}: ${alone.ok ? "" : alone.error}`).join("; ") } : table;
  };
  return ({ team, energy }, side) => {
    const table = tables.get(team) ?? named(side.tree, team);
    tables.set(team, table);
    if (!table.ok) return table;
    const cases = table.text.trim().split("\n").slice(1).map((line) => JSON.parse(line) as TableCaseRecord);
    return { ok: true, numbers: numbersOfCase(cases[sides.indexOf(side)] as TableCaseRecord, energy === "full" ? 0 : 1) };
  };
}

/** Each side's rules run at its own code. */
const baseResults = (values: Values) => (r: Run, side: Side): SideNumbers => {
  const out = cli(side.tree, ["rules", r.scenario, r.rules, "--seeds", values.seeds, "--first-seed", values["first-seed"], "--json"]);
  return out.ok ? readRules(out.text) : out;
};

/** The variants' readings checked against the kits' and the engine's assumptions (the CLI's own parseAssume), and that a rule list can be played under them, before anything plays. */
export async function checkReadings(variants: readonly string[], runs: readonly Run[]): Promise<void> {
  const [{ loadGameData }, { parseAssume, underAssume }, { CorePlayer }] = await Promise.all([import("@efsim/data"), import("../packages/cli/src/assume.ts"), import("../packages/cli/src/ruleruns.ts")]);
  const data = loadGameData();
  const readings = variants.map((v) => ({ named: v, assume: parseAssume(data, v.split(",").filter(Boolean)) }));
  const planned = runs.flatMap((run) => {
    const scenario = readScenario(join(ROOT, run.scenario));
    const list = readList(join(ROOT, run.rules), data, scenario.team);
    return readings.map(({ named, assume }) => ({ scenario: rulesFight(underAssume(scenario, assume), RULES_SECONDS), list, named }));
  });
  new CorePlayer(data).refuse(planned, undefined);
}

async function main(argv: string[]): Promise<void> {
  const values = parse(argv);
  const runs = runsOf(values.team.length ? values.team : [...TEAMS]);
  if (checkMode(values) === "base") {
    checkBase(values.base as string);
    const changed = execFileSync("git", ["diff", "--name-only", values.base as string, "--", "packages/data/kits/operators"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
    if (values.team.length) for (const l of leftOutTeams(values.team, changed)) process.stdout.write(`team-ab: --team leaves out ${l.team}, whose kits changed since ${values.base} (${l.operators.join(", ")}): its fight may move too\n`);
  } else await checkReadings(values.variant, runs);
  const commit = values.now ?? snapshotCommit(ROOT).commit;
  const t = trees(values, commit);
  try {
    // The game data each side's simulations read: its own commit's newest version (at-commit.ts linkTreeData).
    if (values.base) process.stdout.write(`team-ab: ${treeDataLine(`at ${values.base}`, t.sides[0]?.tree ?? t.now)}\n`);
    process.stdout.write(`team-ab: ${treeDataLine("now", t.now)}\n`);
    const results = values.variant.length ? variantResults(t.sides, values) : baseResults(values);
    const timeline = timelines(t.sides);
    const say = (r: Run) => (process.stderr.write(`team-ab: ${r.team} (${r.energy})…\n`), timeline(r));
    process.stdout.write(seedsRows(t.sides, runs, values["first-seed"], results, say).join("\n") + "\n");
  } finally {
    t.cleanup();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  void main(argv).then(
    () => "pass",
    (e: unknown) => {
      process.stderr.write(`team-ab: ${e instanceof Error ? e.message : String(e)}\n`);
      return "fail";
    },
  ).then((verdict) => {
    process.stdout.write(`EFSIM-DONE team-ab ${verdict}\n`);
    process.exitCode = verdict === "pass" ? 0 : 1;
  });
}
