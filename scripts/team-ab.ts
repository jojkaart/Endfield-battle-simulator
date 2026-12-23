// The teams' numbers before and after a change, in one job: what every kit-change brief asks for (the team pages'
// `efsim rules --seeds 32 --first-seed 1001`, full energy and from zero, base and new code) and what agents ran as four
// to eight locked jobs and transcribed by hand (round-4 friction: two hours of locked runs for numbers that could not
// move, since the change didn't reach either team's fight).
//
// First an identity check (seconds): each team's example scenario simulated with every hit (`simulate --verbose`) and
// one 300 s seed of its rules list, at the base commit's code (scripts/at-commit.ts) and at the working tree's; when
// every output is the same (the provenance line aside), the teams' fights didn't change and the 32-seed runs are
// skipped ("unchanged": report the team pages' numbers). Otherwise (or with --force), the rules runs at both codes,
// and a table: sustained DPS (sd), as a bot, at 0.6 s, the scenario's 60 s timeline, the shares, and (round 60, the
// round-59-rule-driver report point 1) the paired change ± its standard error per start and the objective across
// starts (the mean of both starts per seed), in `efsim rules --compare`'s words: each side's rules run gives its seeds
// (round 62: its `--json` record, rules.ts RulesRecord, where the tree has it; else `--per-seed`'s line of its text; a
// base whose rules command predates both gets no paired rows, said on stderr). Two sides whose lists played on different
// engines (rules.ts RulesRecord.engine; before round 103 always the old one) aren't compared: a row says so.
//
// Usage: node scripts/team-ab.ts --base <ref> [--team <name>]… [--seeds n] [--first-seed n] [--force] [--identity-only]
//        node scripts/team-ab.ts --variant <id>=<r>[,<id>=<r>…]… [--team <name>]… [--seeds n] [--first-seed n] [--force] [--identity-only]
//   --team   an examples/<name>.scenario.json with <name>-zero.scenario.json and <name>.rules.json beside it
//            (default: every examples/<name>.rules.json with both scenarios, exampleTeams: the owner's team
//            typhoeus-arcane-liino-kay, ink-melt, estella-si-akekuri-arcane, typhoeus-arcane-liino-perlica); a --team list
//            that leaves out a team whose kits changed since --base says so before the queue
//   --variant  (repeatable; instead of --base) one tree, two or more readings (round 52, the round-51-combo-queue
//            report point 1: a new reading whose default is the old behaviour is a no-op for --base, so its team cost
//            took a scratch loop of `efsim rules --assume …` per team): the working tree plain against each variant's
//            readings (`--assume` on simulate and rules; a comma joins readings into one variant), the identity check
//            and the seeds the same, the table a column per variant with its change against plain. A team's seeds are one
//            `efsim rules … --variant` table, which plays every side on the same engine (round 103); it has no bot, no
//            slow player and no shares. Its readings are checked against the kits' and the engine's assumptions before
//            the queue
//   --identity-only  the identity check alone (round 54, the round-52-tools report point 2): its rows and the
//            "changed" or "unchanged" line, then the EFSIM-DONE line, no seed run queued (a reading's or a change's
//            reach over the teams in a minute). A rules run's header naming its readings (`; assuming …`) is no
//            difference (normalized), so a team the readings can't touch reads "the same"
//   --phase identity|seeds|both   (internal: the locked halves below, or both in one ticket)
//
// An example that stops playing on one side (its `simulate` throws, round 51: Typhoeus's combo held past her hover
// under combo-queue=queue) is a row of the identity check, "stops playing", with the error's first line, never a failed
// run; its team's seeds still run, and a side whose rules run throws is a table row with its error.
//
// Under the test lock (scripts/testlock.ts) in two halves (round 5, after an identity check of seconds waited 50 min
// behind rule searches): the identity check as a short job (the side lane, beside long jobs), then the 32-seed runs
// as a long job, only for the teams whose fight moved ("unchanged" rows for the others; --force: every team). The
// code is fixed when it is queued (scripts/at-commit.ts snapshotCommit: a commit of the working tree, run in its own
// worktree, removed after), so you can keep editing while it waits. Last line `EFSIM-DONE team-ab pass|fail|killed`.
// Round 36 (the round-38-window-element report point 4: the seeds waited 72 min as a long job, behind premerges and
// test suites, for a 3-minute run): the seeds of at most SHORT_SEED_TEAMS teams (the default teams, at least their count since round 71) run as a short job,
// which goes ahead of a premerge or test suite that hasn't started; more teams (--team, --force over many) stay a long
// job. (A `single` job of 10 min or more would still queue behind them: since round 62 only a shorter one takes the side lane.)
// Round 60 (the round-59-combo-windows report point 2: a --variant waited 19 min for its identity ticket and 18 more
// for its seeds'): when the seeds of every team the call names would be a short job (the default teams), the identity
// check and the seeds run in one short ticket (ticketPlan "one"), the seeds still only for the moved teams; two
// tickets only for a --team list too large for a short job.
// Round 64 (the round-62-rules-lock report point 2): a change to team-ab itself or to the rules command whose output it
// reads (READER_FILES) between --base and the tree runs one team's seeds even when every fight is the same (the
// smallest rules list, readerTeam), so the reader is checked on both forms without --force over every team.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { startsObjective } from "@efsim/engine";
import { paired } from "../packages/cli/src/diagnose.ts";
import { pct as formatPct } from "../packages/cli/src/format.ts";
import { CHECKS_HEAD, exampleTeams, pairedText, PER_SEED_HEAD, type RulesRecord, type TableCaseRecord } from "../packages/cli/src/rules.ts";
import { atCommit, dataLine, removeAtCommit, snapshotCommit, treeDataLine } from "./at-commit.ts";
import { recordedMs } from "./lockqueue.ts";
import { lockHistory, runLockedAsync, testLockFile } from "./testlock.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The default teams: rules.ts exampleTeams, every examples/<name>.rules.json with both scenarios beside it (round 56,
 * the round-55-combo-order report point 3: the default pair left out the owner's team, Typhoeus, Arcane, Liino and Kay,
 * and Ink Melt, the two a combo-order change moved most; a second run with --team cost 46 min of queue). A new team
 * page's rules file joins the default run by being there, and the example tests read the same list (round 71).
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

/** The files whose change moves how team-ab reads a side's rules output: itself and the rules command it runs. */
export const READER_FILES = ["scripts/team-ab.ts", "packages/cli/src/rules.ts", "packages/cli/src/ruleruns.ts", "packages/cli/src/rulespool.ts", "packages/cli/src/commands/rules.ts"] as const;

/** The READER_FILES that differ between --base and the code compared (`now`: a commit, else the working tree). */
export function readerChanged(base: string, now?: string, root = ROOT): string[] {
  const r = spawnSync("git", ["diff", "--name-only", base, ...(now ? [now] : []), "--", ...READER_FILES], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean) : [];
}

/** The team whose seeds check a changed reader: the one with the smallest rules list (the quickest seeds), of `teams`. */
export function readerTeam(teams: readonly string[], sizeOf: (team: string) => number = (t) => readFileSync(join(ROOT, "examples", `${t}.rules.json`), "utf8").length): string | undefined {
  return [...teams].sort((a, b) => sizeOf(a) - sizeOf(b) || a.localeCompare(b))[0];
}

/**
 * The teams whose seeds run (round 64, the round-62-rules-lock report point 2): every named team with --force, else the
 * moved ones, and when team-ab's own reader changed (`reader`: readerChanged's files) and no team moved, readerTeam's;
 * `note`, the line saying why that team runs ("" when none is added).
 */
export function seedTeams(named: readonly string[], moved: readonly string[], force: boolean, reader: readonly string[], sizeOf?: (team: string) => number): { readonly teams: readonly string[]; readonly note: string } {
  if (force) return { teams: named, note: "" };
  const teams = movedTeams(moved, named);
  if (teams.length || !reader.length) return { teams, note: "" };
  const team = readerTeam(named, sizeOf);
  if (team === undefined) return { teams, note: "" };
  return { teams: [team], note: `team-ab: team-ab's own reader changed (${reader.join(", ")}): the seed runs check it on ${team}, though no team's fight moved\n` };
}

/** A CLI output with what differs between two checkouts of the same behaviour taken out (the provenance's "code at …"). */
export function normalized(text: string): string {
  // A rules run's header names its readings (`; assuming <id>=<r>, …`): a run under a reading no team's fight reads
  // differs only there (round 54, the round-53-combo-windows report point 3: "differs" for a team without Typhoeus).
  // Round 71 (the si-mimino-rossi-endmin-team report point 1): the example checks' line (rules.ts CHECKS_HEAD) describes
  // the list, and a base whose rules command predates it has none. Round 103: neither is the engine that played it.
  return text
    .replace(/; played on the (?:lean core|old engine).*?(?=; code at )/g, "")
    .replace(/code at [0-9a-f]+( with uncommitted changes)?/g, "code at …")
    .replace(/; assuming [\w.-]+=[\w.-]+(?:, [\w.-]+=[\w.-]+)*$/gm, "")
    .split("\n")
    .filter((l) => !l.startsWith(CHECKS_HEAD))
    .join("\n");
}

/** The numbers a rules run's output gives (null where a line is missing). */
export interface RulesNumbers {
  readonly sustained: number | null;
  readonly sd: number | null;
  readonly bot: number | null;
  readonly slow: number | null;
  readonly timeline60: number | null;
  readonly shares: string | null;
  /** Each seed's sustained DPS (`efsim rules --per-seed`), null for a tree whose rules command predates it. */
  readonly perSeed: readonly number[] | null;
  /** RulesRecord.engine; a tree from before round 103 has the old one alone. */
  readonly engine: string;
}

const n = (s: string | undefined) => (s === undefined ? null : Number(s.replace(/,/g, "")));

export function parseRules(text: string): RulesNumbers {
  const sus = /Sustained DPS after the opener[^:]*: ([\d,]+)(?: ± [\d,]+)? \(sd ([\d,]+)/.exec(text);
  const rob = /delay 0 \(a bot\) ([\d,]+);.*0\.6 s ([\d,]+)/.exec(text);
  const ref = /scenario's own rotation on the timeline \(60 s\): [\d,]+ \(([\d,]+) DPS/.exec(text);
  const shares = /^Shares \(seed \d+\): (.*)$/m.exec(text);
  const seeds = text.split("\n").find((l) => l.startsWith(PER_SEED_HEAD));
  const perSeed = seeds === undefined ? null : (seeds.slice(seeds.indexOf("): ") + 3).trim().split(/\s+/).map(Number));
  return { sustained: n(sus?.[1]), sd: n(sus?.[2]), bot: n(rob?.[1]), slow: n(rob?.[2]), timeline60: n(ref?.[1]), shares: shares?.[1] ?? null, perSeed, engine: /; played on the (lean core|old engine)/.exec(text)?.[1] ?? OLD_ENGINE };
}
const OLD_ENGINE = "old engine";

/**
 * The numbers of a rules run's `--json` record (round 62, the round-60-lock-team-ab-rules report point 1: the prose
 * read by regexes, each new number a new regex an older tree lacked), rounded as the text rounds them, so a table read
 * from records and one read from the text are the same.
 */
export function numbersOfRecord(r: RulesRecord): RulesNumbers {
  const ref = r.reference && r.reference.seconds === 60 ? Math.round(r.reference.total / r.reference.seconds) : null;
  return {
    sustained: Math.round(r.sustained.mean),
    sd: Math.round(r.sustained.sd),
    bot: Math.round(r.robust.bot),
    slow: Math.round(r.robust.slow),
    timeline60: ref,
    shares: r.shares.map((s) => `${s.name} ${formatPct(s.share)}`).join(", "),
    perSeed: r.perSeed.map((x) => Math.round(x)),
    engine: (r as Partial<RulesRecord>).engine ?? OLD_ENGINE,
  };
}

/** A side's numbers from a case of a rules table (`efsim rules … --variant <v> --json`) on one of its starts. */
export function numbersOfCase({ perSeed, engine }: Pick<TableCaseRecord, "perSeed" | "engine">, start: number): RulesNumbers {
  const xs = perSeed[start] ?? [];
  const sustained = mean(xs);
  const sd = Math.sqrt(mean(xs.map((x) => (x - sustained) ** 2)));
  return { sustained: Math.round(sustained), sd: Math.round(sd), bot: null, slow: null, timeline60: null, shares: null, perSeed: xs.map((x) => Math.round(x)), engine };
}

/** A rules run's numbers: from its `--json` record (a line starting `{`), else from its text (an older tree: parseRules). */
export function readRules(text: string): RulesNumbers {
  const t = text.trim();
  return t.startsWith("{") ? numbersOfRecord(JSON.parse(t) as RulesRecord) : parseRules(text);
}

/** Whether a tree's `efsim rules` takes `--json` (round 62): its rules.ts names RULES_RECORD_KIND. */
export const takesRulesJson = (tree: string): boolean => {
  try {
    return readFileSync(join(tree, "packages/cli/src/rules.ts"), "utf8").includes("RULES_RECORD_KIND");
  } catch {
    return false;
  }
};

/** Whether a tree's `efsim rules` takes `--per-seed` (round 60): an older base's doesn't, and its runs then get no paired rows. */
export const takesPerSeed = (tree: string): boolean => {
  try {
    return readFileSync(join(tree, "packages/cli/src/commands/rules.ts"), "utf8").includes('"per-seed"');
  } catch {
    return false;
  }
};

/** A CLI run's output, or its failure: the error's last stderr line (a scenario that stops playing throws there). */
export type CliResult = { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: string };

function cli(tree: string, args: readonly string[]): CliResult {
  const r = spawnSync(process.execPath, [join(tree, "packages/cli/src/main.ts"), ...args], { cwd: tree, encoding: "utf8", maxBuffer: 256 << 20, env: youngGenerationEnv({ ...process.env, EFSIM_TEST_LOCK_HELD: "1" }) });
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

/** How a probe's two sides compare: the same (both outputs, or both failures, alike), differs, or one side stops playing. */
export function compareSides(a: CliResult, b: CliResult, labels: readonly [string, string]): { readonly same: boolean; readonly note: string } {
  if (a.ok && b.ok) return normalized(a.text) === normalized(b.text) ? { same: true, note: "the same" } : { same: false, note: "differs" };
  if (!a.ok && !b.ok) return a.error === b.error ? { same: true, note: `fails alike on both sides (${a.error})` } : { same: false, note: `fails on both sides, differently (${labels[0]}: ${a.error}; ${labels[1]}: ${b.error})` };
  const [who, err] = a.ok ? [labels[1], (b as { error: string }).error] : [labels[0], (a as { error: string }).error];
  return { same: false, note: `stops playing under ${who}: ${err}` };
}

const fmt = (x: number | null) => (x === null ? "-" : Math.round(x).toLocaleString("en-US"));
const pct = (a: number | null, b: number | null) => (a && b !== null ? `${b >= a ? "+" : ""}${((b / a - 1) * 100).toFixed(2)}%` : "-");

interface Run {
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
      force: { type: "boolean", default: false },
      "identity-only": { type: "boolean", default: false },
      phase: { type: "string" },
      now: { type: "string" },
      moved: { type: "string" },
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

/** The checkouts: the code to compare (a snapshot commit's worktree with --now, else this tree) and the sides run on them. */
function trees(values: Values): { sides: readonly Side[]; now: string; cleanup: () => void } {
  const mode = checkMode(values);
  let now = ROOT;
  let cleanup = () => {};
  if (values.now) {
    now = resolve(ROOT, "scratch/at", `team-ab-${shortRef(values.now)}`);
    const own = !existsSync(now);
    atCommit(values.now, now);
    cleanup = () => own && removeAtCommit(now);
  }
  if (mode === "variant") return { sides: [{ label: "plain", tree: now, assume: [] }, ...values.variant.map((v) => ({ label: v, tree: now, assume: assumeArgs(v) }))], now, cleanup };
  const base = resolve(ROOT, "scratch/at", shortRef(values.base as string));
  atCommit(values.base as string, base);
  return { sides: [{ label: `Base (${values.base})`, tree: base, assume: [] }, { label: "Now", tree: now, assume: [] }], now, cleanup };
}

/**
 * The identity check: every hit of each scenario's timeline and one seed of its rules over 300 s, at the first side and
 * each other; the runs that differ ("<team> (<energy>) <probe>", with " under <variant>" past two sides, and why where
 * an example stops playing). `run` runs the CLI (tests give their own).
 */
export function identity(sides: readonly Side[], runs: readonly Run[], firstSeed: string, run: (tree: string, args: readonly string[]) => CliResult = cli): string[] {
  const moved: string[] = [];
  const [first, ...others] = sides as [Side, ...Side[]];
  for (const r of runs) {
    const probes: [string, string[]][] = [
      ["simulate", ["simulate", r.scenario, "--verbose"]],
      ["one rules seed", ["rules", r.scenario, r.rules, "--seeds", "1", "--first-seed", firstSeed, "--workers", "1"]],
    ];
    for (const [what, args] of probes) {
      const a = run(first.tree, [...args, ...first.assume]);
      for (const side of others) {
        const b = run(side.tree, [...args, ...side.assume]);
        const c = compareSides(a, b, [first.label, side.label]);
        const under = others.length > 1 || side.assume.length ? ` under ${side.label}` : "";
        process.stderr.write(`team-ab: ${r.team} (${r.energy}) ${what}${under}: ${c.note}\n`);
        if (!c.same) moved.push(`${r.team} (${r.energy}) ${what}${under}${c.note === "differs" ? "" : `: ${c.note}`}`);
      }
    }
  }
  return moved;
}

/** The teams a moved list names (identity's entries start with the team). */
export const movedTeams = (moved: readonly string[], teams: readonly string[]) => teams.filter((t) => moved.some((m) => m.startsWith(`${t} (`)));

/**
 * The end of an --identity-only run (round 54, the round-52-tools report point 2: a check whose answer was in the
 * identity rows went on to half an hour of seed runs): the moved runs, or "unchanged", and no seed run.
 */
export function identityOnlyLines(moved: readonly string[], values: { readonly variant: readonly string[]; readonly base?: string | undefined; readonly seeds?: string }): string[] {
  if (!moved.length) return [`team-ab: --identity-only: unchanged: every team's own fight is the same ${values.variant.length ? `plain and under ${values.variant.join(" and under ")}` : `at ${values.base}'s code and here`}; no seed runs.`];
  const teams = [...new Set(moved.map((m) => m.slice(0, m.indexOf(" ("))))];
  return [`team-ab: --identity-only: changed: ${moved.join("; ")}; no seed runs (without --identity-only: the ${values.seeds ?? "32"}-seed runs of ${teams.join(", ")}).`];
}

/**
 * The table: the rules runs on every side for the teams in `ran`, an "unchanged" row for the others; a column per
 * side, each after the first with its change against the first ("Change" for two trees, "vs plain" for variants). A
 * side whose rules run fails shows its error; sides that played on different engines are named, not compared.
 * `results`: each team's and energy's rules numbers per side.
 */
export function seedsRows(sides: readonly Side[], runs: readonly Run[], ran: ReadonlySet<string>, firstSeed: string, results: (r: Run, side: Side) => SideNumbers): string[] {
  const change = sides.length === 2 && !sides[1]?.assume.length ? "Change" : "vs plain";
  const head = `| Team | Energy | | ${sides.map((s, i) => (i ? `${s.label} | ${change}` : s.label)).join(" | ")} |`;
  const rows: string[] = [head, `|${"---|".repeat(3 + 1 + (sides.length - 1) * 2)}`];
  const perSeedOf = new Map<string, (readonly number[])[]>();
  const blank = " |".repeat(1 + (sides.length - 1) * 2);
  for (const r of runs) {
    if (!ran.has(r.team)) {
      rows.push(`| ${r.team} | ${r.energy} | unchanged (its own fight is the same${sides[1]?.assume.length ? " under every variant" : ""}: the team page's numbers) |${blank}`);
      continue;
    }
    const outs = sides.map((s) => results(r, s));
    const nums = outs.map((o) => (o.ok ? o.numbers : null));
    if (new Set(nums.flatMap((x) => x?.engine ?? [])).size > 1) {
      rows.push(`| ${r.team} | ${r.energy} | not compared: ${sides.flatMap((s, i) => (nums[i] ? [`${s.label} played on the ${nums[i]?.engine}`] : [])).join(", ")} |${blank}`);
      continue;
    }
    const has = (field: keyof RulesNumbers) => nums.some((x) => x && x[field] !== null);
    const cell = (i: number, f: (x: RulesNumbers) => string) => (nums[i] ? f(nums[i] as RulesNumbers) : `fails: ${(outs[i] as { error: string }).error}`);
    const line = (label: string, f: (x: RulesNumbers) => string, d: (a: RulesNumbers, b: RulesNumbers) => string) =>
      `| ${label} | ${sides.map((_s, i) => (i ? `${cell(i, f)} | ${nums[0] && nums[i] ? d(nums[0], nums[i] as RulesNumbers) : "-"}` : cell(0, f))).join(" | ")} |`;
    rows.push(line(`${r.team} | ${r.energy} | sustained DPS (sd)`, (x) => `${fmt(x.sustained)} (${fmt(x.sd)})`, (a, b) => pct(a.sustained, b.sustained)));
    if (has("bot")) rows.push(line("| | as a bot / at 0.6 s", (x) => `${fmt(x.bot)} / ${fmt(x.slow)}`, (a, b) => `${pct(a.bot, b.bot)} / ${pct(a.slow, b.slow)}`));
    if (has("timeline60")) rows.push(line("| | the scenario's 60 s timeline", (x) => fmt(x.timeline60), (a, b) => pct(a.timeline60, b.timeline60)));
    if (has("shares")) rows.push(line(`| | shares (seed ${firstSeed})`, (x) => x.shares ?? "-", () => ""));
    // Round 60 (the round-59-rule-driver report point 1): the paired change ± its standard error per start, and the
    // objective across starts (the mean of full energy and from zero per seed) once both starts ran, in `efsim rules
    // --compare`'s words; only where every side's rules run gave its seeds (`--per-seed`).
    const seeds = nums.map((x) => x?.perSeed ?? null);
    if (seeds.every((s) => s !== null)) {
      const each = seeds as (readonly number[])[];
      const pairedRow = (label: string, xs: readonly (readonly number[])[]) =>
        `| ${label} | ${xs.map((s, i) => (i ? `${fmt(mean(s))} | ${pairedText(paired(xs[0] as readonly number[], s))}` : fmt(mean(s)))).join(" | ")} |`;
      rows.push(pairedRow(`| | paired change ± se (seeds ${firstSeed}–${Number(firstSeed) + (each[0]?.length ?? 0) - 1})`, each));
      perSeedOf.set(`${r.team} ${r.energy}`, each);
      const full = perSeedOf.get(`${r.team} full`);
      const zero = perSeedOf.get(`${r.team} zero`);
      if (r.energy === "zero" && full && zero) rows.push(pairedRow(`${r.team} | across starts | the objective (mean of both starts per seed)`, full.map((f, i) => startsObjective([f, zero[i] as readonly number[]]))));
    }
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

function seedsTable(sides: readonly Side[], runs: readonly Run[], ran: ReadonlySet<string>, values: Values): string {
  if (values.variant.length > 0) return seedsRows(sides, runs, ran, values["first-seed"], variantResults(sides, values)).join("\n") + "\n";
  // Each side's record (`--json`, round 62) where its tree has it, else its text with each seed's line (`--per-seed`,
  // round 60); a side with neither (an older base): no paired rows, said once.
  const rulesForm = (tree: string) => (takesRulesJson(tree) ? ["--json"] : takesPerSeed(tree) ? ["--per-seed"] : []);
  const results = (r: Run, side: Side): SideNumbers => {
    process.stderr.write(`team-ab: ${r.team} (${r.energy}): rules, ${side.label}…\n`);
    const out = cli(side.tree, ["rules", r.scenario, r.rules, "--seeds", values.seeds, "--first-seed", values["first-seed"], ...rulesForm(side.tree)]);
    return out.ok ? { ok: true, numbers: readRules(out.text) } : out;
  };
  if (!sides.every((s) => takesRulesJson(s.tree) || takesPerSeed(s.tree))) process.stderr.write("team-ab: a side's `efsim rules` predates --per-seed (round 60): no paired change ± se rows\n");
  return seedsRows(sides, runs, ran, values["first-seed"], results).join("\n") + "\n";
}

const unchangedLine = (values: Values) =>
  `team-ab: unchanged: every team's own fight (each hit of its example timeline, and a 300 s seed of its rules list, full energy and from zero) is the same ${values.variant.length ? `plain and under ${values.variant.join(" and under ")} (readings no team's fight reads)` : `at ${values.base}'s code and here`}. The ${values.seeds}-seed runs would give the team pages' numbers: report those as unchanged (--force runs them anyway).\n`;

/** One phase, or both (no lock): the identity check, then the seeds for the moved teams. */
async function main(argv: string[]): Promise<number> {
  const values = parse(argv);
  const teams = values.team.length ? values.team : [...TEAMS];
  const runs = runsOf(teams);
  const t = trees(values);
  // The game data each side's simulations read: its own commit's newest version (at-commit.ts linkTreeData).
  const dataLines = values.variant.length ? `team-ab: ${treeDataLine("the tree", t.now)}\n` : `team-ab: ${treeDataLine(`at ${values.base ?? "?"}`, t.sides[0]?.tree ?? t.now)}\nteam-ab: ${treeDataLine("now", t.now)}\n`;
  process.stderr.write(dataLines);
  try {
    if (values.phase === "identity") {
      if (!values.moved) throw new Error("--phase identity takes --moved <file>");
      writeFileSync(values.moved, JSON.stringify(identity(t.sides, runs, values["first-seed"])));
      return 0;
    }
    const moved = values.phase === "seeds" ? (JSON.parse(readFileSync(values.moved as string, "utf8")) as string[]) : identity(t.sides, runs, values["first-seed"]);
    if (values["identity-only"]) {
      process.stdout.write(dataLines + identityOnlyLines(moved, values).join("\n") + "\n");
      return 0;
    }
    const picked = seedTeams(teams, moved, values.force, values.base && !values.variant.length ? readerChanged(values.base, values.now) : []);
    if (!picked.teams.length) {
      process.stdout.write(dataLines + unchangedLine(values));
      return 0;
    }
    const run = new Set(picked.teams);
    process.stdout.write(dataLines + picked.note);
    process.stdout.write(moved.length ? `team-ab: changed: ${moved.join("; ")}; the ${values.seeds}-seed rules runs ${values.variant.length ? "plain and under each variant" : "at both codes"}${values.force ? "" : " for those teams"}:\n` : values.force ? `team-ab: unchanged, run anyway (--force):\n` : `team-ab: unchanged, its reader checked on ${picked.teams.join(", ")}:\n`);
    process.stdout.write(seedsTable(t.sides, runs, run, values));
    return 0;
  } finally {
    t.cleanup();
  }
}

/**
 * The most teams whose seeds run as a short job (the history: the default pair's seeds took about 3 min; round 56: the
 * default is every team page's four, about 6 min, kept a short job so the default run stays one; 2026-12-19: five,
 * with the owner's Si, Mimino, Rossi and Endministrator team, Akekuri in the Endministrator's place since round 86; round 71, the si-mimino-rossi-endmin-team report point 2:
 * at least the default teams' count, so a new example team keeps the default run one short ticket without an edit here).
 */
export const SHORT_SEED_TEAMS = Math.max(5, TEAMS.length);
/** The lock kind of the seeds' run for this many teams. */
export const seedsKind = (teams: number): "short" | "job" => (teams <= SHORT_SEED_TEAMS ? "short" : "job");

/**
 * The tickets a locked run takes (round 60, the round-59-combo-windows report point 2: a --variant waited 19 min for
 * the identity ticket, then 18 more for the seeds', both short jobs of minutes): "one" when the seeds of every team
 * the call names would be a short job (always so for the default teams): identity and seeds in one short ticket, the
 * seeds still only for the teams whose fight moved; "two" when they'd be a long job (a --team list of more than
 * SHORT_SEED_TEAMS); "identity" for --identity-only.
 */
export function ticketPlan(teams: number, identityOnly: boolean): "identity" | "one" | "two" {
  if (identityOnly) return "identity";
  return seedsKind(teams) === "short" ? "one" : "two";
}

/**
 * What locked() runs through (round 62, the round-60-lock-team-ab-rules report point 4: the queue path called
 * runLockedAsync on a spawn of itself directly, so its tickets were checked only by waiting in the shared queue): the
 * lock (each ticket's command and options), the snapshot of the code, and stdout. A test gives its own and reads the
 * tickets; `run` gets the whole command, the spawn of team-ab with `--phase`, `--now` and `--moved`.
 */
export interface LockedDeps {
  readonly run: (command: readonly string[], opts: Parameters<typeof runLockedAsync>[1]) => Promise<number>;
  readonly snapshot: () => { readonly commit: string; readonly head: string; readonly dirty: boolean };
  readonly write: (text: string) => void;
}
const LOCKED: LockedDeps = { run: runLockedAsync, snapshot: () => snapshotCommit(ROOT), write: (t) => process.stdout.write(t) };

/** Under the lock: the code fixed now, the identity check and the seeds in one short ticket, or (many teams) the identity check as a short job, then (if needed) the seeds as a long one. */
export async function locked(argv: string[], deps: LockedDeps = LOCKED): Promise<number> {
  const values = parse(argv);
  // What can fail without the code, before the queue (round 13): the base commit or the readings, and the teams' files.
  if (checkMode(values) === "base") shortRef(values.base as string);
  else await checkReadings(values.variant);
  runsOf(values.team.length ? values.team : [...TEAMS]);
  if (values.team.length && values.base) {
    const changed = execFileSync("git", ["diff", "--name-only", values.base, "--", "packages/data/kits/operators"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
    for (const l of leftOutTeams(values.team, changed)) process.stderr.write(`team-ab: --team leaves out ${l.team}, whose kits changed since ${values.base} (${l.operators.join(", ")}): its fight may move too\n`);
  }
  const snap = deps.snapshot();
  process.stderr.write(`team-ab: the code is fixed at queue time (${snap.dirty ? `a snapshot of the working tree, ${snap.commit.slice(0, 9)}` : `HEAD ${snap.head.slice(0, 9)}`}): keep editing while it waits\n`);
  const dir = mkdtempSync(join(tmpdir(), "efsim-team-ab-"));
  const moved = join(dir, "moved.json");
  const self = [process.execPath, fileURLToPath(import.meta.url), ...argv, "--now", snap.commit.slice(0, 12), "--moved", moved];
  const named = values.team.length ? values.team : [...TEAMS];
  try {
    if (ticketPlan(named.length, values["identity-only"]) === "one") {
      // Its estimate: the two halves' recorded runs (both keyed `short:team-ab.ts`), the worst case of seeds for every team.
      const half = recordedMs(lockHistory(), "short:team-ab.ts");
      return await deps.run([...self, "--phase", "both"], { kind: "short", who: "team-ab", done: "team-ab", label: "team-ab both", ...(half !== undefined ? { expected: 2 * half } : {}) });
    }
    const first = await deps.run([...self, "--phase", "identity"], { kind: "short", who: "team-ab identity", done: "team-ab" });
    if (first !== 0) return first;
    const list = JSON.parse(readFileSync(moved, "utf8")) as string[];
    if (values["identity-only"]) {
      deps.write(`${values.base ? `team-ab: ${dataLine(`at ${values.base}`, values.base)}\n` : ""}team-ab: ${dataLine("now", snap.commit)}\n${identityOnlyLines(list, values).join("\n")}\n`);
      return 0;
    }
    const { teams } = seedTeams(values.team.length ? values.team : [...TEAMS], list, values.force, values.base ? readerChanged(values.base, snap.commit) : []);
    if (!teams.length) {
      // The game data each side's simulations read (its commit's newest version: at-commit.ts linkTreeData).
      deps.write(`${values.base ? `team-ab: ${dataLine(`at ${values.base}`, values.base)}\n` : ""}team-ab: ${dataLine("now", snap.commit)}\n${unchangedLine(values)}`);
      return 0;
    }
    return await deps.run([...self, "--phase", "seeds"], { kind: seedsKind(teams.length), who: "team-ab seeds", done: "team-ab" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The variants' readings checked against the kits' and the engine's assumptions (the CLI's own parseAssume), before the queue. */
async function checkReadings(variants: readonly string[]): Promise<void> {
  const [{ loadGameData }, { parseAssume }] = await Promise.all([import("@efsim/data"), import("../packages/cli/src/assume.ts")]);
  const data = loadGameData();
  for (const v of variants) parseAssume(data, v.split(",").filter(Boolean));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  const fail = (e: unknown) => {
    process.stderr.write(`team-ab: ${e instanceof Error ? e.message : String(e)}\n`);
    return 1;
  };
  const inner = argv.includes("--phase");
  // The halves run inside the lock print no DONE line: the outer run prints one at the end.
  void (testLockFile() && !inner ? locked(argv) : main(argv)).then(
    (code) => code,
    fail,
  ).then((code) => {
    if (!inner) process.stdout.write(`EFSIM-DONE team-ab ${code === 0 ? "pass" : "fail"}\n`);
    process.exitCode = code;
  });
}
