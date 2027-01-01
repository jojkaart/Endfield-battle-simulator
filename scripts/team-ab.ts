// The teams' numbers before and after a change, in one job: each example team's rule list for all three players of the
// lean core (`efsim rules --player`), and its scenario's 60 s timeline (`simulate --verbose`, every hit) from both starts.
//
// Every list plays 32 seeds from full energy and as many from zero. A row a player: the mean DPS over both starts, how
// many of the 64 fights differ from the first column's at all, and the paired change ± its standard error, each start's
// behind it. All three players, always: what moves for one says nothing of the others (round 139: "unchanged", read off
// the fast player alone, was 23 of 64 fights for the casual one). The bot, the double delay and the shares are the fast
// player's, told where one of them moved.
//
// Usage: node scripts/team-ab.ts --base <ref>… [--team <name>]… [--list <scenario.json>:<rules.json>]… [--seeds n] [--first-seed n]
//        node scripts/team-ab.ts --variant <id>=<r>[,<id>=<r>…]… [--team …]… [--list …]… [--seeds n] [--first-seed n]
//   --base   the code before the change; several: a column each, all against the first ("which commit cost this list
//            4%?"), the working tree the last
//   --team   an examples/<name>.scenario.json with <name>-zero.scenario.json and <name>.rules.json beside it
//            (default: every examples/<name>.rules.json with both scenarios, exampleTeams), as each commit has them; a
//            --team list that leaves out a team whose kits changed since --base says so
//   --list   a list by its files instead, this checkout's at every commit; no timeline. `all`: every list of examples/
//            and examples/variants/ (about 15 min)
//   --variant  (repeatable; instead of --base) one tree, two or more readings (round 52, the round-51-combo-queue
//            report point 1: a new reading whose default is the old behaviour is a no-op for --base): the working tree
//            plain against each variant's readings (`--assume`; a comma joins readings into one variant), a column per
//            variant. A list's seeds are one `efsim rules … --variant` table a player, without bot, double delay and
//            shares. The readings are checked against the kits' and the engine's assumptions, and one no rule list can
//            be played under refused, first
//   --now <commit>  that commit's code instead of a snapshot of the tree (measure --with-team-ab)
//   A patch or an edits file (scripts/edit.ts) on the tree, without editing it:
//     node scripts/at-commit.ts HEAD --patch <file> --run scripts/team-ab.ts -- --base HEAD
//
// An example that stops playing on one side (its `simulate` throws, round 51: Typhoeus's combo held past her hover
// under combo-queue=queue) is a word of its row, with the error's first line, never a failed run; a side whose rules run
// throws is a cell with its error.
//
// Outside the test lock, two to four minutes of one thread for the teams.
// The code is fixed at the start (scripts/at-commit.ts snapshotCommit: a commit of the working tree, run in its own
// worktree, removed after), so you can keep editing. Last line `EFSIM-DONE team-ab pass|fail`.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readScenario } from "@efsim/cli";
import { rulesFight, startsObjective } from "@efsim/engine";
import { gainText } from "../packages/cli/src/assume.ts";
import { paired } from "../packages/cli/src/diagnose.ts";
import { pct } from "../packages/cli/src/format.ts";
import { PLAYER_NAMES } from "../packages/cli/src/player.ts";
import { exampleLists, exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { RULES_SECONDS } from "../packages/cli/src/ruleruns.ts";
import { pairedText, readRules as readList, type RulesRecord, type TableCaseRecord } from "../packages/cli/src/rules.ts";
import { atCommit, removeAtCommit, snapshotCommit, treeDataLine } from "./at-commit.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The default teams: exampleteams.ts exampleTeams, every examples/<name>.rules.json with both scenarios beside it (round 56,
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

/** What a list deals: each start's DPS by seed, and of a plain run (a variant's table has none) the first start's bot, double delay and shares. */
export interface Dealt {
  readonly starts: readonly (readonly number[])[];
  readonly robust?: string;
  readonly shares?: string;
}

/** What a rules run's `--json` output says. */
export function readRules(json: string): Dealt {
  const { perSeed, secondStart, robust, shares } = JSON.parse(json) as RulesRecord;
  return {
    starts: [perSeed, ...(secondStart ? [secondStart] : [])],
    robust: `${fmt(robust.bot)} / ${fmt(robust.slow)}`,
    shares: shares.map((s) => `${s.name} ${pct(s.share)}`).join(", "),
  };
}

/** The commit since which a list's DPS is the whole fight's (round 123): before, it was counted from the opener's end, or by the old engine. */
const ONE_DPS = "870aa994";

/** Throws where a base's DPS isn't the same measure as today's. */
export function checkBase(base: string, root = ROOT): void {
  const { status } = spawnSync("git", ["merge-base", "--is-ancestor", ONE_DPS, base], { cwd: root, stdio: "ignore" });
  if (status !== 0) throw new Error(`--base ${base}: its DPS isn't the same measure as today's: take a commit from round 123 on (${ONE_DPS}, 2026-12-25), or run that commit's own team-ab`);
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

const fmt = (x: number) => Math.round(x).toLocaleString("en-US");

/** A list to play: a team's files by their path in each side's own tree, or any by their absolute path. */
export interface Run {
  readonly name: string;
  readonly scenario: string;
  readonly rules: string;
  /** The scenarios whose 60 s timelines are compared too, by their start's name. */
  readonly timelines: Readonly<Record<string, string>>;
}

type Values = ReturnType<typeof parse>;
const parse = (argv: string[]) =>
  parseArgs({
    args: argv,
    options: {
      base: { type: "string", multiple: true, default: [] },
      variant: { type: "string", multiple: true, default: [] },
      team: { type: "string", multiple: true, default: [] },
      list: { type: "string", multiple: true, default: [] },
      seeds: { type: "string", default: "32" },
      "first-seed": { type: "string", default: "1001" },
      now: { type: "string" },
    },
  }).values;

const shortRef = (ref: string) => execFileSync("git", ["rev-parse", "--short=9", "--verify", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" }).trim();

/** The teams' runs, then the given lists'. */
export function runsOf(teams: readonly string[], lists: readonly string[], root = ROOT): Run[] {
  const runs = teams.map((t): Run => {
    const [full, zero] = [`examples/${t}.scenario.json`, `examples/${t}-zero.scenario.json`];
    return { name: t, scenario: full, rules: `examples/${t}.rules.json`, timelines: { "full energy": full, "from zero": zero } };
  });
  for (const given of lists.flatMap((l) => (l === "all" ? exampleLists(root).map(({ scenario, rules }) => `${scenario}:${rules}`) : [l]))) {
    const files = /^(.+\.scenario\.json):(.+\.rules\.json)$/.exec(given);
    if (!files) throw new Error(`--list ${given}: <scenario.json>:<rules.json>, or all`);
    const [scenario, rules] = [files[1], files[2]].map((f) => resolve(root, f as string)) as [string, string];
    const [team, name] = [basename(scenario, ".scenario.json"), basename(rules, ".rules.json")];
    runs.push({ name: name.startsWith(team) ? name : `${name} on ${team}`, scenario, rules, timelines: {} });
  }
  for (const r of runs) for (const f of [r.scenario, r.rules, ...Object.values(r.timelines)]) if (!existsSync(resolve(root, f))) throw new Error(`${f}: no such file (--team <name>: examples/<name>.scenario.json, -zero.scenario.json and .rules.json)`);
  return runs;
}

/** What the run compares: --base or --variant, one of them (checked before anything runs). */
export function checkMode(values: Pick<Values, "base" | "variant">): "base" | "variant" {
  if (values.base.length && values.variant.length) throw new Error("team-ab takes --base <ref> (two trees) or --variant <id>=<r> (one tree, two readings), not both");
  if (values.variant.length) {
    for (const v of values.variant) if (!v.split(",").every((x) => /^[\w.-]+=[\w.-]+$/.test(x))) throw new Error(`--variant ${v}: <id>=<reading>[,<id>=<reading>…]`);
    return "variant";
  }
  if (!values.base.length) throw new Error("team-ab takes --base <ref> (the code before the change), or --variant <id>=<r> (readings on this tree)");
  return "base";
}

/** The checkouts: the code to compare (a commit's own worktree, removed after) and the sides run on them. */
function trees(values: Values, commit: string): { sides: readonly Side[]; cleanup: () => void } {
  const now = resolve(ROOT, "scratch/at", `team-ab-${shortRef(commit)}-${process.pid}`);
  atCommit(commit, now);
  const cleanup = () => removeAtCommit(now);
  if (values.variant.length) return { sides: [{ label: "plain", tree: now, assume: [] }, ...values.variant.map((v) => ({ label: v, tree: now, assume: assumeArgs(v) }))], cleanup };
  const bases = values.base.map((ref) => {
    const tree = resolve(ROOT, "scratch/at", shortRef(ref));
    atCommit(ref, tree);
    return { label: `Base (${ref})`, tree, assume: [] };
  });
  return { sides: [...bases, { label: "Now", tree: now, assume: [] }], cleanup };
}

/** A scenario's timeline by side: its total, and after the first how it compares with the first side's, every hit (compareSides). */
export function timelineCells(sides: readonly Side[], scenario: string, run: (tree: string, args: readonly string[]) => CliResult = cli): string[] {
  const outs = sides.map((s) => run(s.tree, ["simulate", scenario, "--verbose", ...s.assume]));
  return outs.map((o, i) => {
    const total = (o.ok && /^Total ([\d,]+)/m.exec(o.text)?.[1]) || "-";
    return i ? `${total} | ${compareSides(outs[0] as CliResult, o, [(sides[0] as Side).label, (sides[i] as Side).label])}` : total;
  });
}

/** How `b` differs from `a`: in how many fights at all (past a float's rounding), then the paired change over both starts and in each. */
export function changeText(a: Dealt, b: Dealt): string {
  const [before, after] = [a.starts.flat(), b.starts.flat()];
  const differ = before.filter((x, i) => !(Math.abs(x - (after[i] ?? NaN)) <= 1e-9 * Math.abs(x))).length;
  const fights = `${differ} of ${before.length} fights differ`;
  if (differ === 0) return fights;
  const each = a.starts.map((s, i) => `${["full", "zero"][i]} ${gainText(paired(s, b.starts[i] as readonly number[]))}`);
  return `${fights}: ${pairedText(paired(startsObjective(a.starts), startsObjective(b.starts)))}${each.length > 1 ? `; ${each.join(", ")}` : ""}`;
}

/** What a side's rules run dealt, or why it failed. */
export type Played = { readonly ok: true; readonly dealt: Dealt } | { readonly ok: false; readonly error: string };

/** A list's rows: one a player, its timelines (timelineCells by start), and the fast player's bot, double delay and shares where they aren't the same on every side. */
export function listRows(name: string, sides: readonly Side[], play: (side: Side, player: string) => Played, timelines: Readonly<Record<string, readonly string[]>> = {}): string[] {
  const row = (label: string, cells: readonly string[]) => `| ${label} | ${cells.join(" | ")} |`;
  const outs = PLAYER_NAMES.map((player) => sides.map((s) => play(s, player)));
  const players = outs.map((played, n) => {
    const [first] = played as [Played];
    return row(`${n ? "" : name} | ${PLAYER_NAMES[n]}`, played.map((o, i) => {
      const dps = o.ok ? fmt(mean(startsObjective(o.dealt.starts))) : `fails: ${o.error}`;
      return i ? `${dps} | ${first.ok && o.ok ? changeText(first.dealt, o.dealt) : "-"}` : dps;
    }));
  });
  const fast = (label: string, field: "robust" | "shares") => {
    const cells = (outs[0] as Played[]).map((o) => (o.ok ? o.dealt[field] : undefined) ?? "-");
    return new Set(cells).size > 1 ? [row(` | ${PLAYER_NAMES[0]}, full energy: ${label}`, cells.map((c, i) => (i ? `${c} | ` : c)))] : [];
  };
  return [...players, ...Object.entries(timelines).map(([start, cells]) => row(` | 60 s timeline, ${start}`, cells)), ...fast("as a bot / at 0.6 s", "robust"), ...fast("shares, first seed", "shares")];
}

/** The table's head: a column per side, each after the first with its change against the first. */
export const headRows = (sides: readonly Side[]): string[] => [`| List | | ${sides.map((s, i) => (i ? `${s.label} | against ${sides[0]?.label}` : s.label)).join(" | ")} |`, `|${"---|".repeat(1 + 2 * sides.length)}`];

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

type Seeds = Pick<Values, "seeds" | "first-seed">;
const playArgs = (values: Seeds, player: string) => ["--player", player, "--json", "--seeds", values.seeds, "--first-seed", values["first-seed"]];

/**
 * Every variant beside the plain run: a table for each list and player, its cases in the order of the sides. One that
 * can't play fails the table for all of them, and is named.
 */
export function variantResults(sides: readonly Side[], values: Seeds & Pick<Values, "variant">, run: (tree: string, args: readonly string[]) => CliResult = cli): (r: Run, side: Side, player: string) => Played {
  const tables = new Map<string, CliResult>();
  return (r, side, player) => {
    const tableOf = (variants: readonly string[]) => run(side.tree, ["rules", r.scenario, r.rules, ...variants.flatMap((v) => ["--variant", v]), ...playArgs(values, player)]);
    const named = (): CliResult => {
      const table = tableOf(values.variant);
      if (table.ok) return table;
      const failing = values.variant.map((v) => [v, tableOf([v])] as const).filter(([, alone]) => !alone.ok);
      return failing.length > 0 ? { ok: false, error: failing.map(([v, alone]) => `under ${v}: ${alone.ok ? "" : alone.error}`).join("; ") } : table;
    };
    const key = `${r.scenario} ${r.rules} ${player}`;
    const table = tables.get(key) ?? named();
    tables.set(key, table);
    if (!table.ok) return table;
    const cases = table.text.trim().split("\n").slice(1).map((line) => JSON.parse(line) as TableCaseRecord);
    return { ok: true, dealt: { starts: (cases[sides.indexOf(side)] as TableCaseRecord).perSeed } };
  };
}

/** Each side's rules run at its own code. */
const baseResults = (values: Seeds) => (r: Run, side: Side, player: string): Played => {
  const out = cli(side.tree, ["rules", r.scenario, r.rules, ...playArgs(values, player)]);
  return out.ok ? { ok: true, dealt: readRules(out.text) } : out;
};

/** The variants' readings checked against the kits' and the engine's assumptions (the CLI's own parseAssume), and that a rule list can be played under them, before anything plays. */
export async function checkReadings(variants: readonly string[], runs: readonly Pick<Run, "scenario" | "rules">[]): Promise<void> {
  const [{ loadGameData }, { parseAssume, underAssume }, { CorePlayer }] = await Promise.all([import("@efsim/data"), import("../packages/cli/src/assume.ts"), import("../packages/cli/src/ruleruns.ts")]);
  const data = loadGameData();
  const readings = variants.map((v) => ({ named: v, assume: parseAssume(data, v.split(",").filter(Boolean)) }));
  const planned = runs.flatMap((run) => {
    const scenario = readScenario(resolve(ROOT, run.scenario));
    const list = readList(resolve(ROOT, run.rules), data, scenario.team);
    return readings.map(({ named, assume }) => ({ scenario: rulesFight(underAssume(scenario, assume), RULES_SECONDS), list, named }));
  });
  new CorePlayer(data).refuse(planned, undefined);
}

async function main(argv: string[]): Promise<void> {
  const values = parse(argv);
  const runs = runsOf(values.team.length || values.list.length ? values.team : TEAMS, values.list);
  if (checkMode(values) === "base") {
    for (const base of values.base) checkBase(base);
    const [base] = values.base as [string];
    const changed = execFileSync("git", ["diff", "--name-only", base, "--", "packages/data/kits/operators"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
    if (values.team.length) for (const l of leftOutTeams(values.team, changed)) process.stdout.write(`team-ab: --team leaves out ${l.team}, whose kits changed since ${base} (${l.operators.join(", ")}): its fight may move too\n`);
  } else await checkReadings(values.variant, runs);
  const { sides, cleanup } = trees(values, values.now ?? snapshotCommit(ROOT).commit);
  try {
    // The game data each side's simulations read: its own commit's newest version (at-commit.ts linkTreeData).
    for (const { label, tree } of values.variant.length ? sides.slice(0, 1) : sides) process.stdout.write(`team-ab: ${treeDataLine(label, tree)}\n`);
    const results = values.variant.length ? variantResults(sides, values) : baseResults(values);
    process.stdout.write(`${headRows(sides).join("\n")}\n`);
    for (const r of runs) {
      const timelines = Object.fromEntries(Object.entries(r.timelines).map(([start, scenario]) => [start, timelineCells(sides, scenario)]));
      process.stdout.write(`${listRows(r.name, sides, (side, player) => results(r, side, player), timelines).join("\n")}\n`);
    }
  } finally {
    cleanup();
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
