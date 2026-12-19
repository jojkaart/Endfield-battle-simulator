// A measure's queue-time side (round 71, the round-70-measure-records report point 4: measure.ts was 4,300 lines and
// these were scattered through it): what `npm run measure` decides before it takes a ticket of the test lock, and the
// ticket itself. queueMeasure is the block the entry runs under a lock (the options' and patches' problems, the refs
// and the working tree pinned, smoke-first, --logs-moved-by, the peer measures, smallMeasure and keptMeasure (outside
// the lock), the ticket's kind and estimate (measureTicket), the cost and narrower lines); repointMeasure is
// `measure --repoint`. measure.ts imports this module only from its entry (a dynamic import): this one imports the
// run's helpers from measure.ts, never the reverse.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isHoldoutKey, readSplit, type Split } from "./accuracy.ts";
import { atCommit, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { gatePlan, viewId, viewMovedLogs } from "./measure-gate.ts";
import type { MeasureJob } from "./measure-worker.ts";
import { commandMs, measuredCommits, recordedMs, type Past, type Ticket, type TicketAnswers } from "./lockqueue.ts";
import { liveQueue, liveTickets, lockHistory, queueDir, queueEstimate, repointTicket, runLockedAsync, testLockFile, ticketEndsIn, waitForTickets } from "./testlock.ts";
import { commitAnswerCache, commitBlobs, type AnswerCache } from "./answer-cache.ts";
import { unaidedJob } from "./measure-jobs/unaided.ts";
import { entryJobOf, keptReplaySeconds } from "../packages/logs/src/measuredrecords.ts";
import { NEGATIVE_FACTORS, SMALL_MEASURE_LOGS, type VariantRoute, costLine, costs, defaultReference, diffHunks, enemyMatches, enemyReach, extraJobsOf, hunkParts, kitBaseEligible, kitBaseReach, kitPatchProblem, kitReach, kitReachKeys, logKeys, mainBase, measureOptions, patchProblem, selectKeys, snapshotWriter, teamReaches, treeKitProblem, treeReaders, variantCostLine, variantRoutes, variantWorkLine } from "./measure.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

let rootSplit: Pick<Split, "holdout"> | undefined;
/** Whether a key in either form is a hold-out's, by this checkout's split (accuracy.ts isHoldoutKey). */
const isHoldout = (key: string) => {
  rootSplit ??= existsSync(join(ROOT, "fixtures/holdout/holdout.json")) ? readSplit() : { holdout: new Set<string>() };
  return isHoldoutKey(key, rootSplit);
};
const idOf = (key: string) => (key.split("/").pop() as string).replace(/\.json$/, "");

/** The minutes a --with-* job never recorded in the lock's history counts in a measure ticket's estimate (measureTicket). */
export const WITH_JOB_UNKNOWN_MIN = 10;

/**
 * The lock ticket a queued measure takes (round 68, the round-66-log-views report point 1: a measure with
 * `--with-smoke --with-team-ab --with-identity --with-rule-runs` queued as a short job with measure's own ~8 min, held
 * the side lane 18 min, and an exclusive bench waited for it unannounced): a plain measure a short job (the side lane) by
 * its label's recorded runs; one whose --with-* jobs run in its ticket (extraJobsOf) a long job in the main lane, its
 * label naming them (its own history key), and, until that key has runs, its estimate measure's recorded median plus
 * each job's (lockqueue.ts commandMs, WITH_JOB_UNKNOWN_MIN for one never recorded), with the line saying so.
 */
export function measureTicket(argv: readonly string[], history: readonly Past[], work?: KeptWork | null): { readonly kind: "short" | "job"; readonly label: string; readonly expected?: number; readonly lines: readonly string[] } {
  const label = measureLabel(argv);
  const extra = extraJobsOf(argv, "<out>");
  if (!extra.length) {
    // Round 70 (the round-68-unaided report point 5: a 5 min unaided job waited 30 min behind measures' 8 min median):
    // an --unaided run whose other answers are kept (the lead's round start keeps the base's) is the unaided runs
    // alone, its estimate their work over the workers until its label ("unaided") has recorded runs: a quick short
    // job (lockqueue.ts QUICK_MS) goes ahead of longer short ones.
    if (work && work.unaidedLeft > 0 && work.left - work.unaidedLeft <= 0 && recordedMs(history, `short:${label}`) === undefined) {
      const expected = Math.round(((work.unaidedLeft / Math.max(1, work.workers)) + 30) * 1000);
      return { kind: "short", label, expected, lines: [`measure: only the unaided runs are left (${work.found} of ${work.jobs} answers kept): a short job expected ~${Math.max(1, Math.round(expected / 60_000))} min (their work, each log's kept unaided seconds, else UNAIDED_COST_FACTOR × its check's cost, over ${work.workers} worker(s)) until "${label}" has recorded runs`] };
    }
    return { kind: "short", label, lines: [] };
  }
  const own = recordedMs(history, `short:${label}`) ?? 8 * 60_000;
  const parts = extra.map((j) => ({ name: j.name, ms: commandMs(history, j.argv.join(" "))?.ms }));
  const expected = own + parts.reduce((s, p) => s + (p.ms ?? WITH_JOB_UNKNOWN_MIN * 60_000), 0);
  const min = (ms: number) => `~${Math.max(1, Math.round(ms / 60_000))} min`;
  const names = [...new Set(extra.map((j) => j.name))];
  return {
    kind: "job",
    label: `${label} with ${names.join(",")}`,
    expected,
    lines: [`measure: ${names.map((n) => `--with-${n}`).join(", ")} run in this measure's ticket: it queues as a long job (the main lane, not the side lane's short jobs), expected ${min(expected)} until its label has recorded runs (measure ${min(own)}${parts.map((p) => ` + ${p.name} ${p.ms !== undefined ? min(p.ms) : `${min(WITH_JOB_UNKNOWN_MIN * 60_000)} (never recorded)`}`).join("")})`],
  };
}

/**
 * The changed files that make a measure play the examples before it queues (round 70, the round-69-cast-locks report
 * point 1): the engine's timing rules, packages/engine/src/timeline/ and assumptions.ts (a default reading), as
 * CLAUDE.md's "after a change to the engine's timing rules: npm run smoke" names them.
 */
export function smokeFirstFiles(changed: readonly string[]): string[] {
  return changed.filter((f) => f.startsWith("packages/engine/src/timeline/") || f === "packages/engine/src/assumptions.ts");
}

/**
 * Why a measure runs outside the test lock, or null: `--logs` naming at most SMALL_MEASURE_LOGS logs (never a
 * hold-out: --logs refuses one), without --with, --split or --several-targets (which select or measure more): a few
 * seconds of CPU per run, base and variants included, beside whatever holds the lock.
 */
export function smallMeasure(argv: readonly string[]): string | null {
  const named = argv.flatMap((a, i) => (a === "--logs" || a === "--variants-read-by" ? (argv[i + 1] ?? "").split(",") : a.startsWith("--logs=") ? a.slice("--logs=".length).split(",") : a.startsWith("--variants-read-by=") ? a.slice("--variants-read-by=".length).split(",") : [])).filter(Boolean);
  if (!named.length || named.length > SMALL_MEASURE_LOGS) return null;
  if (argv.some((a) => a === "--with" || a.startsWith("--with=") || a === "--split" || a.startsWith("--split=") || a === "--several-targets")) return null;
  // --with-smoke / --with-team-ab: one ticket for the three (round 50), never outside the lock.
  if (argv.some((a) => a === "--with-smoke" || a === "--with-named-tests" || /^--with-(team-ab|team-ab-variant|identity|rule-runs)(=|$)/.test(a))) return null;
  return `${named.length} log(s) named with --logs (at most ${SMALL_MEASURE_LOGS}: SMALL_MEASURE_LOGS), seconds of CPU`;
}

/**
 * The estimated wait (ms) past which a measure queued for the lock offers its narrower form (narrowerLines); 10 min
 * since round 33 (the round-35-freezes report point 4: a three-variant measure waited 27 min, and the `--logs` first
 * look gave the direction in 3).
 */
export const LONG_WAIT_MS = 10 * 60_000;

/**
 * The development logs this worktree's latest measure moved (its newest moved.json under scratch/measure/ with any),
 * at most SMALL_MEASURE_LOGS, by their short ids: the general narrower form's `--logs` (round 33). Never a hold-out
 * (moved.json lists development logs only).
 */
export function lastMovedLogs(root = join(ROOT, "scratch/measure")): string[] {
  if (!existsSync(root)) return [];
  for (const d of readdirSync(root).sort().reverse()) {
    const f = join(root, d, "moved.json");
    if (!existsSync(f)) continue;
    try {
      const moved = (JSON.parse(readFileSync(f, "utf8")) as { moved?: string[] }).moved ?? [];
      if (moved.length) return moved.slice(0, SMALL_MEASURE_LOGS).map((k) => idOf(k).replace(/^zmdlogs-/, "").slice(0, 4));
    } catch {
      // being written: the next older one
    }
  }
  return [];
}

/**
 * What a measure facing a long queue could run instead (round 26, backlog after round 25 point 11 and the game-1.7
 * report point 6: a data change that moved a handful of logs waited 42 min for a full measure, while `--logs` of those
 * would have run at once): for a kit-only change (kitReach of `diff`), the development logs whose team has the kit,
 * as a `--logs` form (outside the lock at SMALL_MEASURE_LOGS or fewer); else the general narrower forms. `logs`: the
 * development fixtures (key, text); a hold-out is never named. Empty when the wait is short or the run already narrow.
 */
export function narrowerLines(waitMs: number, argv: readonly string[], diff: string, logs: readonly { readonly key: string; readonly text: string }[], recent: readonly string[] = []): string[] {
  if (waitMs < LONG_WAIT_MS) return [];
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (has("logs") || has("with") || has("enemy") || has("several-targets") || has("changed") || has("variants-read-by")) return [];
  const wait = `measure: the test lock's queue is estimated at ~${Math.round(waitMs / 60_000)} min`;
  // A change that names enemies and no kit (a stage rule, an enemy fact; round 31, the round-32-stages report point 4):
  // the development logs against those enemies.
  const enemies = enemyReach(diff);
  if (enemies.length && !kitReach(diff)) {
    const reached = logs.filter((l) => enemyMatches((JSON.parse(l.text) as { enemy?: { id?: string } }).enemy?.id ?? "", enemies)).map((l) => idOf(l.key).replace(/^zmdlogs-/, "").slice(0, 4));
    if (reached.length) {
      return [`${wait}; the change names the enemies ${enemies.join(", ")}, fought in ${reached.length} development log(s): \`npm run measure -- --enemy ${enemies.join(" --enemy ")}\` (those and every hold-out: still queued, but a fraction of the run; \`--logs ${reached.join(",")}\` for the development logs alone${reached.length <= SMALL_MEASURE_LOGS ? ", at once outside the lock" : ""}), then the full measure once at the end`];
    }
  }
  const kits = kitReach(diff);
  if (kits) {
    const reached = logs.filter((l) => teamReaches(l.text, kits)).map((l) => idOf(l.key).replace(/^zmdlogs-/, "").slice(0, 4));
    if (reached.length) {
      const now = reached.length <= SMALL_MEASURE_LOGS ? "runs at once, outside the lock" : `${reached.length} logs: still queued, but a fraction of the run`;
      return [`${wait}; the change edits only the kit(s) ${kits.join(", ")}, which act in ${reached.length} development log(s): \`npm run measure -- --logs ${reached.join(",")}\` (${now}), then the full measure once at the end (the hold-outs)`];
    }
  }
  const named = recent.length ? `\`--logs ${recent.join(",")}\` (the logs this worktree's last measure moved; at most ${SMALL_MEASURE_LOGS} logs run outside the lock)` : `\`--logs a,b,c\` (at most ${SMALL_MEASURE_LOGS} logs, outside the lock)`;
  return [`${wait}; a first look can run at once: ${named}, or \`--changed placement\` (only the logs whose casts moved); the full measure once at the end`];
}

/**
 * This worktree's measures still waiting in the queue whose code is an ancestor of this one's (round 36, the
 * round-38-stages report point 2: two measures of stacked commits waited 26 and 71 min, two tickets, where `--split
 * commits` measures both in one run): a line each naming the one run for both. `tickets`: the queue's (worktree and
 * command); `isAncestor(a, b)`: git merge-base --is-ancestor. Empty when none.
 */
export function stackedLines(tickets: readonly { readonly worktree: string; readonly command: string; readonly arrival: number }[], worktree: string, code: string, isAncestor: (a: string, b: string) => boolean, now = Date.now()): string[] {
  const out: string[] = [];
  for (const t of tickets) {
    if (t.worktree !== worktree || !/\bmeasure\.ts\b/.test(t.command)) continue;
    const words = t.command.split(/\s+/);
    const arg = (name: string) => {
      const i = words.indexOf(`--${name}`);
      return i < 0 ? undefined : words[i + 1];
    };
    const theirs = arg("at") ?? arg("snapshot");
    if (!theirs || theirs === code || code.startsWith(theirs) || theirs.startsWith(code) || !isAncestor(theirs, code)) continue;
    const base = arg("base");
    out.push(`measure: this worktree's measure of ${theirs.slice(0, 9)} (queued ${Math.round((now - t.arrival) / 60_000)} min ago${base ? `, --base ${base.slice(0, 9)}` : ""}) is still waiting, and its code is under this one's: \`npm run measure -- --split commits${base ? ` --base ${base.slice(0, 9)}` : ""}\` measures both commits in one run (one wait); this one queues behind it`);
  }
  return out;
}

/**
 * A measure's job name in the test lock's history, by its shape (round 25: every measure shared one median, 4 to 22
 * min, so a variant run's wait estimate behind it was off by its size): `measure.ts` plus ` split`, ` variants`
 * (variants, patches of their own), ` some logs` (--logs, --with, --several-targets), ` hits`, ` unaided` (round 70:
 * an unaided-only run is minutes; each its own runs).
 */
export function measureLabel(argv: readonly string[]): string {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  return ["measure.ts", ...(has("split") ? ["split"] : []), ...(has("variant") || has("variant-patch") || has("variants-read-by") ? ["variants"] : []), ...(has("logs") || has("with") || has("enemy") || has("several-targets") || has("variants-read-by") ? ["some logs"] : []), ...(has("hits") || has("explain-worse") ? ["hits"] : []), ...(has("unaided") ? ["unaided"] : [])].join(" ");
}

/**
 * The most work (CPU seconds on one worker, by tests/slow/pending-costs.json) a measure may have left to run outside the
 * lock. Round 36 (the round-38-several-targets report point 2: a --several-targets measure of six logs waited 40 min):
 * 60, not 20: a --logs measure of SMALL_MEASURE_LOGS logs runs outside the lock whatever they cost (the three costliest
 * pending logs: about 75 s a side).
 */
export const KEPT_MEASURE_SECONDS = 60;

/**
 * A run's trees as the answer cache sees them at queue time, by git alone (commitAnswerCache): the code (--at, else the
 * snapshot taken at queue time) under --assume and the --base (or the merge base main would default to) under no
 * readings (as measureTree reads it), the logs it measures and a lookup per tree; null where the code isn't a commit.
 */
function cachePlan(argv: readonly string[]) {
  const { values } = measureOptions(argv);
  const code = values.at ?? values.snapshot;
  if (!code) return null;
  const sha = (ref: string) => git(["rev-parse", "--verify", `${ref}^{commit}`]).trim();
  let base = values.base;
  if (base === undefined && values.against === undefined && values.at === undefined && !values["against-snapshots"]) {
    const ref = values["snapshot-head"] ?? "HEAD";
    const writer = snapshotWriter(ref);
    base = defaultReference(ref, writer, writer.changed ? mainBase(ref, writer.commit) : null).base;
  }
  const split = readSplit(readFileSync(join(ROOT, "fixtures/holdout/holdout.json"), "utf8"));
  // --with and --enemy are left out: the callers refuse them or price the whole selection.
  const keys = selectKeys(logKeys(ROOT), { ...values, with: [], enemy: [] }, treeReaders(ROOT, split.holdout));
  const assume = parseReadings(values.assume);
  const codeSha = sha(code);
  const codeBlobs = commitBlobs(codeSha, ["fixtures"]);
  const cacheFor = (commit: string, readings: Readonly<Record<string, string>>): AnswerCache => {
    const blobs = commit === codeSha ? codeBlobs : commitBlobs(commit, ["fixtures"]);
    const cache = commitAnswerCache(commit, readings, (j) => blobs.get(`fixtures/${j.key}`) ?? codeBlobs.get(`fixtures/${j.key}`) ?? "none");
    if (!cache) throw new Error("the answer cache is off");
    return cache;
  };
  const codeCache = cacheFor(codeSha, assume);
  const baseCache = base === undefined ? undefined : cacheFor(sha(base), {});
  return { values, keys, code, base, codeCache, baseCache, entries: keys.map((key): MeasureJob => entryJobOf(key)) };
}

/**
 * Why a measure runs outside the test lock because its answers are kept already, or null (round 25): with no
 * variant, patch, --set, split, --changed, --live or --with (whose code or logs aren't known here; --several-targets
 * since round 36: the working tree's marked development fixtures),
 * and --hits only with --base, the trees it measures are cachePlan's; the jobs are each log's entry on both and the
 * negative control on the code's verified logs, and with --hits (a second pass since round 40) the moved development
 * logs' hits jobs on both, the moved ones read from the kept entries (any entry not kept: queued). What is left, at
 * most KEPT_MEASURE_SECONDS of work, runs at once.
 */
export function keptMeasure(argv: readonly string[]): string | null {
  const work = keptWork(argv);
  if (!work || work.left > KEPT_MEASURE_SECONDS) return null;
  return `${work.found} of its ${work.jobs} answers kept in the answer cache (this code, fixture and readings measured before), ~${Math.round(work.left)} s of work left (at most ${KEPT_MEASURE_SECONDS}: KEPT_MEASURE_SECONDS)`;
}

/**
 * An unaided run's work against its log's check (UNAIDED_COST_FACTOR × the log's pending cost): the check's replay and
 * the simulation (round 70: 94 one-target fights' runs about 3.5 to 5 min of workers against 208 s of checks). keptWork
 * reads it only for a log with no kept unaided seconds at this tree's, HEAD's or main's code (round 71).
 */
export const UNAIDED_COST_FACTOR = 2;

/** What keptWork counts: the jobs, those kept, and the seconds of work left (one worker), the unaided runs' part apart. */
export interface KeptWork {
  readonly jobs: number;
  readonly found: number;
  readonly left: number;
  readonly unaidedLeft: number;
  readonly workers: number;
}

/**
 * The answers a measure's run needs and those the answer cache keeps (keptMeasure's count, and measureTicket's for an
 * unaided-only run), or null where the run's work isn't known at queue time (a variant, patch, --set, split, --changed,
 * --live, --with, --enemy, --fresh, a --with-* job; --hits without --base; a moved entry not kept under --hits).
 */
export function keptWork(argv: readonly string[]): KeptWork | null {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["variant", "variant-patch", "variants-read-by", "patch", "set", "split", "changed", "live", "with", "enemy", "fresh", "with-smoke", "with-named-tests", "with-team-ab", "with-team-ab-variant", "with-identity", "with-rule-runs"].some(has)) return null;
  const plan = cachePlan(argv);
  if (!plan) return null;
  const { values, keys, codeCache, baseCache, entries } = plan;
  if (values.hits && baseCache === undefined) return null;
  const cost = costs(ROOT, keys);
  let left = 0;
  let unaidedLeft = 0;
  let jobs = 0;
  let found = 0;
  // An unaided run's own kept seconds at another code (this tree's, HEAD's or main's: keptReplaySeconds job
  // "unaided"; round 71, the round-70-measure-records report point 6), else UNAIDED_COST_FACTOR × its check's cost.
  const unaidedKept = values.unaided ? keptReplaySeconds(keys.filter((k) => !isHoldout(k)).map((k) => join(ROOT, "fixtures", k)), {}, { job: "unaided" }) : undefined;
  const look = (cache: AnswerCache, list: readonly MeasureJob[], factor = 1, unaided = false) => {
    for (const j of list) {
      jobs++;
      if (cache.has(j)) found++;
      else {
        const s = (unaided ? unaidedKept?.get(join(ROOT, "fixtures", j.key))?.seconds : undefined) ?? (cost.get(j.key) ?? 5) * factor;
        left += s;
        if (unaided) unaidedLeft += s;
      }
    }
  };
  look(codeCache, entries);
  if (baseCache) look(baseCache, entries);
  if (values.unaided) {
    const dev = keys.filter((k) => !isHoldout(k)).map((k) => unaidedJob(k));
    look(codeCache, dev, UNAIDED_COST_FACTOR, true);
    if (baseCache) look(baseCache, dev, UNAIDED_COST_FACTOR, true);
  }
  if (values.negative) look(codeCache, keys.filter((k) => !k.includes("/")).map((key): MeasureJob => ({ key, what: "negative", factors: NEGATIVE_FACTORS })), NEGATIVE_FACTORS.length);
  if (values.hits && baseCache) {
    if (found < jobs) return null;
    const entryOf = (cache: AnswerCache, key: string) => JSON.stringify((cache.get(entryJobOf(key)) as { entry?: unknown } | undefined)?.entry);
    const moved = keys.filter((k) => !isHoldout(k) && entryOf(codeCache, k) !== entryOf(baseCache, k)).map((key): MeasureJob => entryJobOf(key, { hits: true }));
    look(codeCache, moved);
    look(baseCache, moved);
  }
  return { jobs, found, left, unaidedLeft, workers: Number(values.workers) };
}

/**
 * The queue line of how many of a run's plain entries the answer cache holds already, per tree cachePlan knows (round
 * 40, the round-39-combo-hold report point 1: "29 answer(s) from the answer cache" was said only after the queue's
 * wait), or nothing where the code isn't a commit (--live, --patch, --set: their code exists only at the run). Counts
 * only, hold-outs among them.
 */
export function cacheCoverageLine(argv: readonly string[]): string[] {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["patch", "set", "live", "fresh", "changed", "with", "enemy"].some(has)) return [];
  const plan = cachePlan(argv);
  if (!plan) return [];
  const count = (cache: AnswerCache) => plan.entries.filter((j) => cache.has(j)).length;
  const sides = [`${count(plan.codeCache)} of ${plan.keys.length} at the code (${git(["rev-parse", "--short=9", plan.code]).trim()})`, ...(plan.baseCache ? [`${count(plan.baseCache)} of ${plan.keys.length} at base ${plan.base}`] : [])];
  const extra = [...(plan.values.hits ? ["--hits' rows are a second pass over the moved development logs"] : []), ...(plan.values.variant.length || has("variant-patch") || has("variants-read-by") ? ["the variants' own runs not counted"] : [])];
  // Round 68 (the round-66-engine report point 4: the round's base had no kept measure, so a first full measure
  // replayed both sides): a base side short of every log says what keeps it for the next measure against it.
  const baseShort = plan.baseCache && plan.base !== undefined && count(plan.baseCache) < plan.keys.length ? [`measure: base ${plan.base} isn't measured whole yet: this run keeps it; a measure of it alone (\`npm run measure -- --at ${plan.base}\`, the lead's round start) serves every later one (\`node scripts/answer-cache.ts --count --at ${plan.base}\` counts it)`] : [];
  return [`measure: the answer cache holds ${sides.join(" and ")} of the plain entries${extra.length ? ` (${extra.join("; ")})` : ""}`, ...baseShort];
}

/**
 * The queue-time cost line of a run cachePlan knows (costLine), a kit-only change's reach applied to the code side
 * (kitBaseReach); nothing where the code isn't a commit or the run's work isn't the plain entries (--split, --changed,
 * --variants-read-by: their own lines). With variants (round 64, the backlog-after-round-62 point 2), the plain entries'
 * line (none with --plain-from or --no-plain) and the variants' (variantCostLine, by `routes`: variantRoutes).
 */
export function queuedCostLines(argv: readonly string[], routes: readonly VariantRoute[] = []): string[] {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["patch", "set", "live", "changed", "split", "variants-read-by"].some(has)) return [];
  const plan = cachePlan(argv);
  if (!plan) return [];
  const { values, keys, codeCache, baseCache, code, base } = plan;
  const variants = values.variant.length > 0;
  const kits = !variants && base !== undefined && kitBaseEligible(values, parseReadings(values.assume)) ? kitBaseReach(base, code) : null;
  const reached = kits ? new Set(kitReachKeys(keys, kits, isHoldout, (k) => readFileSync(join(ROOT, "fixtures", k), "utf8"))) : null;
  const cost = costs(ROOT, keys);
  const lacking = (cache: AnswerCache, which: readonly string[]) => (values.fresh ? [...which] : which.filter((key) => !cache.has(entryJobOf(key))));
  const plainRuns = !(variants && (has("plain-from") || argv.includes("--no-plain")));
  const atCode = plainRuns ? lacking(codeCache, reached ? keys.filter((k) => reached.has(k)) : keys) : [];
  const atBase = baseCache ? lacking(baseCache, keys) : null;
  const seconds = [...atCode, ...(atBase ?? [])].reduce((s, k) => s + (cost.get(k) ?? 5), 0);
  const extra = [...(kits && reached ? [`the change edits only the kits ${kits.join(", ")}: ${reached.size} of ${keys.length} log(s) measured at the code (every hold-out among them), the rest the base's (--no-kit-reach: every log)`] : []), ...(values.hits ? ["--hits' rows a second pass over the moved logs"] : []), ...(variants && !plainRuns ? ["the plain tree not measured (--plain-from / --no-plain)"] : [])];
  const { workers } = measureOptions(argv);
  const [load, cores] = [loadavg()[0] ?? 0, cpus().length];
  const pass = keys.reduce((s, k) => s + (cost.get(k) ?? 5), 0);
  return [costLine({ code: atCode.length, base: atBase ? atBase.length : null }, seconds, workers, load, cores, extra), ...(variants ? variantCostLine(routes, keys.length, pass, workers, load, cores) : [])];
}

/**
 * The plain entries a measure ticket's command computes (round 64, the round-63-estella-akekuri report point 4): every
 * log at its code (`--at`, else `--snapshot`) under its `--assume` readings, and at its `--base` under none; null for a
 * ticket that isn't such a whole run (a subset of the logs, its code patched, the plain tree skipped).
 */
export function ticketAnswers(command: string): { readonly code: string; readonly assume: Readonly<Record<string, string>>; readonly base?: string } | null {
  if (!/\bmeasure\.ts\b/.test(command)) return null;
  const words = command.split(/\s+/);
  const has = (name: string) => words.some((w) => w === `--${name}` || w.startsWith(`--${name}=`));
  if (["logs", "with", "enemy", "several-targets", "changed", "split", "patch", "set", "live", "plain-from", "no-plain", "moved-logs"].some(has)) return null;
  const arg = (name: string) => {
    const i = words.indexOf(`--${name}`);
    return i < 0 ? undefined : words[i + 1];
  };
  const code = arg("at") ?? arg("snapshot");
  if (!code) return null;
  const assume: Record<string, string> = {};
  for (const [i, w] of words.entries()) {
    if (w !== "--assume") continue;
    const [id, r] = (words[i + 1] ?? "").split("=");
    if (id && r) assume[id] = r;
  }
  const base = arg("base");
  return { code, assume, ...(base !== undefined ? { base } : {}) };
}

/**
 * The answers a measure writes on its own ticket (Ticket.answers; round 66, the round-64-measure-identity report point
 * 5): ticketAnswers of its own command, its code and base resolved to full commits here, where its refs mean what it
 * meant (another worktree's HEAD doesn't); null for a measure that computes no whole set.
 */
function ownTicketAnswers(command: string, sha: (ref: string) => string | null): TicketAnswers | null {
  const a = ticketAnswers(command);
  if (!a) return null;
  return { ...a, code: sha(a.code) ?? a.code, ...(a.base !== undefined ? { base: sha(a.base) ?? a.base } : {}) };
}

/** One side of a run's plain entries the answer cache lacks: its commit, readings and how many entries. */
export interface LackingSide {
  readonly sha: string;
  readonly assume: Readonly<Record<string, string>>;
  readonly lacking: number;
}

/**
 * The live measure tickets computing entries this run lacks (each ticket's own Ticket.answers, round 66; a ticket of
 * older scripts without the field by ticketAnswers of its command; against `sides`; `sha` resolves a ticket's ref to a
 * full commit, null when git doesn't know it), each with how many of the lacking entries it computes.
 */
export function coveringPeers(tickets: readonly Ticket[], sides: readonly LackingSide[], sha: (ref: string) => string | null): { readonly ticket: Ticket; readonly covers: number }[] {
  const same = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  return tickets.flatMap((ticket) => {
    const a = ticket.answers !== undefined ? ticket.answers : ticketAnswers(ticket.command);
    if (!a) return [];
    const theirs = [{ sha: sha(a.code), assume: a.assume }, ...(a.base !== undefined ? [{ sha: sha(a.base), assume: {} }] : [])];
    const covers = sides.filter((s) => s.lacking > 0 && theirs.some((t) => t.sha === s.sha && same(t.assume, s.assume))).reduce((n, s) => n + s.lacking, 0);
    return covers ? [{ ticket, covers }] : [];
  });
}

/** The longest a measure waits for a peer ticket (its expected end, ms): past it, it replays at once and says so. */
export const PEER_WAIT_MAX_MS = 90 * 60_000;

/** The queue-time line on the peers computing a run's lacking answers: what it does about them (wait, or not and why). */
export function peerLines(peers: readonly { readonly ticket: Ticket; readonly covers: number }[], lacking: number, endsInMs: number, wait: boolean): string[] {
  if (!peers.length) return [];
  const covers = Math.min(lacking, peers.reduce((n, p) => n + p.covers, 0));
  const who = peers.map((p) => `${p.ticket.worktree}'s measure (${p.ticket.claimed !== undefined ? "running" : "queued"}; ${measuredCommits(p.ticket.command) ?? "its code"})`).join(" and ");
  const eta = `expected to end in ~${Math.max(1, Math.round(endsInMs / 60_000))} min`;
  const what = !wait ? "replayed here anyway (--no-wait-peer)" : endsInMs > PEER_WAIT_MAX_MS ? `replayed here anyway: that is past PEER_WAIT_MAX_MS (${PEER_WAIT_MAX_MS / 60_000} min)` : "waiting for it, then the answer cache is read again (--no-wait-peer replays them at once)";
  return [`measure: ${covers} of the ${lacking} plain entries this run lacks are being computed by ${who}, ${eta}: ${what}`];
}

function parseReadings(list: readonly string[]): Record<string, string> {
  return Object.fromEntries(list.map((a) => {
    const [id, reading] = a.split("=");
    if (!id || !reading) throw new Error(`--assume / --variant take <id>=<reading> (got ${a})`);
    return [id, reading];
  }));
}

/** Files a split leaves out: they change no measured code (docs, Markdown, the snapshots, tests). */
const NOT_CODE = (f: string) => f.startsWith("docs/") || f.endsWith(".md") || f.startsWith("tests/");

function git(args: readonly string[]): string {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

/** A file's text at a commit (untrimmed). */
function gitShow(ref: string, file: string): string {
  return execFileSync("git", ["show", `${ref}:${file}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
}

/**
 * The refs a queued run names (--at, --base, --against), pinned to their commits at queue time (round 21, the
 * interrupted-casts report point 2: `--at HEAD --split hunks` measured the whole change at the queued HEAD but split a
 * commit made during the wait). A --split without --base gets `splitBase` (splitBaseDefault) as its base: HEAD's commit
 * when not given. A ref that doesn't resolve is left as it is (main says so). Returns the new argv and a line per pinned
 * ref.
 */
export function pinRefs(argv: readonly string[], resolveRef: (ref: string) => string | null, splitBase?: { readonly base: string; readonly said: string }): { argv: string[]; said: string[] } {
  const out = [...argv];
  const said: string[] = [];
  for (const name of ["at", "base", "against", "with-team-ab", "with-identity", "with-rule-runs"]) {
    for (let i = 0; i < out.length; i++) {
      const a = out[i] as string;
      const eq = a.startsWith(`--${name}=`);
      if (a !== `--${name}` && !eq) continue;
      const ref = eq ? a.slice(name.length + 3) : out[i + 1];
      if (ref === undefined) continue;
      const commit = resolveRef(ref);
      if (!commit || commit.startsWith(ref)) continue;
      if (eq) out[i] = `--${name}=${commit}`;
      else out[i + 1] = commit;
      said.push(`--${name} ${ref} is ${commit.slice(0, 9)}`);
    }
  }
  if (out.some((a) => a === "--split" || a.startsWith("--split=")) && !out.some((a) => a === "--base" || a.startsWith("--base="))) {
    const head = resolveRef("HEAD");
    if (splitBase) {
      out.push("--base", splitBase.base);
      said.push(splitBase.said);
    } else if (head) {
      out.push("--base", head);
      said.push(`--split's base HEAD is ${head.slice(0, 9)}`);
    }
  }
  return { argv: out, said };
}

/**
 * A queued --split's base when none is named (round 31, the round-32-control-end report point 1: `--split commits` on a
 * clean tree took HEAD as its base, measured HEAD against itself for 5 min plus the queue, and ended "nothing to
 * split"). A working tree with changes: HEAD (the tree's change is split). A clean tree: the merge base with main (the
 * branch's commits are the change split, as a plain measure defaults to it). A clean tree on main's commit (or no
 * main): refused, since the split's base would be the measured code itself.
 */
export function splitBaseDefault(o: { readonly dirty: boolean; readonly head: string; readonly mainBase: string | null }): { readonly base: string; readonly said: string } | { readonly refuse: string } {
  if (o.dirty) return { base: o.head, said: `--split's base is HEAD ${o.head.slice(0, 9)} (the working tree's change is split)` };
  if (o.mainBase && o.mainBase !== o.head) return { base: o.mainBase, said: `--split's base is the merge base with main ${o.mainBase.slice(0, 9)} (the tree is clean: the branch's commits since main are the change split)` };
  return { refuse: `measure: --split: the tree is clean and HEAD${o.mainBase ? " is the merge base with main" : " has no merge base with main"}, so the split's base would be the measured code itself: name --base <ref> (the commit the parts are split against)` };
}

/** A TypeScript name a line declares (const, let, var, function, class, interface, type, enum). */
const DECLARED = /\b(?:const|let|var|function\*?|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;

/**
 * --split hunks, at queue time (round 21, the interrupted-casts report point 1): the parts whose added lines use a name
 * that only another part's added lines declare (not the base's text of the files touched), so the part can't run
 * alone. One line per such part: mark the hunks with one `split:<name>` comment.
 */
export function crossHunkNames(parts: readonly { readonly label: string; readonly patch: string }[], baseText: (file: string) => string): string[] {
  const added = (patch: string) => patch.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1));
  const filesOf = (patch: string) => [...patch.matchAll(/^diff --git a\/(.+?) b\//gm)].map((m) => m[1] as string);
  const info = parts.map((p) => {
    const lines = added(p.patch).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l));
    const declares = new Set(lines.flatMap((l) => [...l.matchAll(DECLARED)].map((m) => m[1] as string)));
    // Identifiers outside strings and comments, roughly: a line's text before a `//`, string literals dropped.
    const uses = new Set(lines.flatMap((l) => [...l.replace(/\/\/.*$/, "").replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "").matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g)].map((m) => m[0])));
    return { label: p.label, declares, uses, files: filesOf(p.patch) };
  });
  const out: string[] = [];
  const base = new Map<string, string>();
  const known = (file: string, name: string) => {
    if (!base.has(file)) base.set(file, baseText(file));
    return new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(base.get(file) as string);
  };
  for (const p of info) {
    const missing = new Map<string, string>();
    for (const n of p.uses) {
      if (p.declares.has(n)) continue;
      const other = info.find((q) => q !== p && q.declares.has(n));
      if (!other || p.files.some((f) => known(f, n)) || other.files.some((f) => known(f, n))) continue;
      missing.set(n, other.label);
    }
    if (missing.size) out.push(`  ${p.label} uses ${[...missing].map(([n, o]) => `${n} (declared in ${o})`).join(", ")}: it can't run alone; mark it and those hunks with one \`split:<name>\` comment`);
  }
  return out;
}

/**
 * A queued measure's command line re-pointed at a new snapshot of the tree (--repoint, round 42): its `--snapshot` and
 * `--snapshot-head` values replaced, every other word kept (the pinned refs, the copied patches, the queue time); or why
 * it can't be: a measure of `--at`'s commit or `--live` (no snapshot to replace), the snapshot the same (nothing to do),
 * a `--split` whose HEAD moved (its base was pinned from the old HEAD at queue time: queue it again).
 */
export function repointArgs(argv: readonly string[], snap: { readonly commit: string; readonly head: string }): { readonly argv: string[]; readonly from: string; readonly to: string } | { readonly refuse: string } {
  const at = (name: string) => argv.indexOf(`--${name}`);
  if (at("at") >= 0 || at("live") >= 0) return { refuse: "it measures --at's commit or --live: no snapshot of the tree to re-point" };
  const [s, h] = [at("snapshot"), at("snapshot-head")];
  if (s < 0 || argv[s + 1] === undefined) return { refuse: "its command has no --snapshot (queued by an older measure.ts?): queue it again" };
  const [from, to] = [argv[s + 1] as string, snap.commit.slice(0, 12)];
  if (snap.commit.startsWith(from)) return { refuse: `the tree is as queued (snapshot ${from.slice(0, 9)}): nothing to re-point` };
  const oldHead = h >= 0 ? argv[h + 1] : undefined;
  if (argv.includes("--split") && oldHead !== undefined && !snap.head.startsWith(oldHead)) return { refuse: `HEAD moved since it was queued (${oldHead.slice(0, 9)} → ${snap.head.slice(0, 9)}) and --split's base was pinned from the old HEAD: queue it again` };
  const out = [...argv];
  out[s + 1] = to;
  if (h >= 0) out[h + 1] = snap.head.slice(0, 12);
  return { argv: out, from, to };
}

/**
 * `npm run measure -- --repoint [<pid>]` (round 42, the round-41-tangtang report point 1): this worktree's waiting
 * measure re-pointed at a new snapshot of the tree, its ticket's place kept (testlock.ts repointTicket); the tree's kit
 * files checked first as at queue time. Waits a few seconds for the waiter to take it, and says whether it did or its
 * run had started first.
 */
export async function repointMeasure(rest: readonly string[]): Promise<number> {
  const lock = testLockFile();
  if (!lock) throw new Error("--repoint: no test lock here (EFSIM_NO_TEST_LOCK, or inside a locked run): no queue to re-point in");
  const mine = liveTickets(queueDir(lock)).filter((x) => x.ticket.worktree === basename(ROOT) && /\bmeasure\.ts\b/.test(x.ticket.command));
  const pid = rest[0] !== undefined ? Number(rest[0]) : undefined;
  if (pid !== undefined && !Number.isInteger(pid)) throw new Error(`--repoint takes a pid (with-lock --status names it), not ${rest[0]}`);
  const picked = pid === undefined ? mine : mine.filter((x) => x.ticket.pid === pid);
  const waiting = picked.filter((x) => x.ticket.claimed === undefined);
  if (!waiting.length) throw new Error(picked.length ? `this worktree's measure${pid ? ` (pid ${pid})` : ""} has started: nothing to re-point (queue it again for the new code)` : `no queued measure of this worktree${pid ? ` with pid ${pid}` : ""} (node scripts/with-lock.ts --status)`);
  if (waiting.length > 1) throw new Error(`${waiting.length} queued measures in this worktree: name one, --repoint <pid> (${waiting.map((x) => `pid ${x.ticket.pid}: ${measuredCommits(x.ticket.command) ?? x.ticket.command.slice(0, 60)}`).join("; ")})`);
  const { file, ticket } = waiting[0] as { file: string; ticket: Ticket };
  if (!ticket.argv) throw new Error(`pid ${ticket.pid} was queued by an older testlock.ts (its ticket has no argv): queue it again`);
  const problem = await treeKitProblem();
  if (problem) throw new Error(`--repoint: ${problem}`);
  const snap = snapshotCommit(ROOT);
  const r = repointArgs(ticket.argv, snap);
  if ("refuse" in r) throw new Error(`--repoint: pid ${ticket.pid}: ${r.refuse}`);
  repointTicket(file, r.argv);
  for (let i = 0; i < 20; i++) {
    await new Promise((done) => setTimeout(done, 500));
    const now = liveTickets(queueDir(lock)).find((x) => x.file === file)?.ticket;
    if (!now) break;
    if (now.argv && now.argv.join(" ") === r.argv.join(" ")) {
      process.stdout.write(`measure: re-pointed: snapshot ${r.from.slice(0, 9)} → ${r.to.slice(0, 9)}, queue place kept (pid ${ticket.pid}${snap.dirty ? "" : `, HEAD ${snap.head.slice(0, 9)}: the tree is clean`})\n`);
      return 0;
    }
    if (now.claimed !== undefined) break;
  }
  throw new Error(`--repoint: pid ${ticket.pid} didn't take the new snapshot (its run started first, or it ended): it measures snapshot ${r.from.slice(0, 9)}; queue again for ${r.to.slice(0, 9)}`);
}

/**
 * The queue's side of a measure run from the command line (the entry's run under a test lock): the options checked, the
 * code and refs pinned at queue time, the checks and estimates said before the wait, then the ticket (runLockedAsync), which
 * runs this script again inside the lock.
 */
export async function queueMeasure(argv: readonly string[]): Promise<void> {
  // Under the test lock as a job (a queue: premerges and test suites go first), then this script again inside it.
  // A short job: the side lane, beside a long rule search, never beside a premerge or test suite (testlock.ts).
  // The code is fixed now, at queue time (round 5: agents idled through 10-60 min waits because the run would read
  // the tree when its turn came): a commit of the working tree (at-commit.ts snapshotCommit), measured in its own
  // worktree under scratch/at/ and removed after. --at names a commit itself; --live reads the tree at the start.
  const own = argv.some((a) => a === "--at" || a.startsWith("--at=") || a === "--live" || a === "--snapshot" || a.startsWith("--snapshot="));
  let problem = own ? null : patchProblem(argv);
  if (!problem) {
    const atRef = argv.find((a, i) => argv[i - 1] === "--at") ?? argv.find((a) => a.startsWith("--at="))?.slice("--at=".length);
    const source = (f: string) => (atRef ? gitShow(atRef, f) : readFileSync(join(ROOT, f), "utf8"));
    for (const [i, a] of argv.entries()) if ((a === "--patch" || a === "--variant-patch") && argv[i + 1] !== undefined) problem ??= await kitPatchProblem(a, argv[i + 1] as string, source);
  }
  // The working tree's own kit edits, loaded now (round 27, the Typhoeus ranking report point 2: a kit the loader
  // refuses failed the queued measure after its start).
  if (!problem && !own) problem = await treeKitProblem();
  if (problem) {
    process.stderr.write(problem + "\n");
    process.stdout.write("EFSIM-DONE measure fail\n");
    process.exit(2);
  }
  const resolveRef = (ref: string) => {
    const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  // The refs as they are now (pinRefs): a commit made during the wait doesn't reach the run, its split included. A
  // --split with no --base on the snapshot: splitBaseDefault (HEAD for a changed tree, else the merge base with main).
  const snap = own ? undefined : snapshotCommit(ROOT);
  let splitBase: { readonly base: string; readonly said: string } | undefined;
  if (snap && argv.some((a) => a === "--split" || a.startsWith("--split=")) && !argv.some((a) => a === "--base" || a.startsWith("--base="))) {
    const r = splitBaseDefault({ dirty: snap.dirty, head: snap.head, mainBase: resolveRef("main") ? git(["merge-base", snap.head, "main"]) || null : null });
    if ("refuse" in r) {
      process.stderr.write(r.refuse + "\n");
      process.stdout.write("EFSIM-DONE measure fail\n");
      process.exit(2);
    }
    splitBase = r;
  }
  const pinned = pinRefs(argv, resolveRef, splitBase);
  if (pinned.said.length) process.stderr.write(`measure: pinned at queue time: ${pinned.said.join(", ")}\n`);
  const args = pinned.argv;
  // A --patch file (and each --variant-patch, round 22) as it is now (edits during the wait don't reach the run),
  // under scratch/measure/patches/, named after the original.
  args.forEach((a, pi) => {
    if ((a !== "--patch" && a !== "--variant-patch") || args[pi + 1] === undefined) return;
    const dir = join(ROOT, "scratch/measure/patches");
    mkdirSync(dir, { recursive: true });
    const original = args[pi + 1] as string;
    const copy = join(dir, `${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${process.pid}-${pi}-${basename(original)}`);
    writeFileSync(copy, readFileSync(resolve(original)));
    args[pi + 1] = copy;
  });
  args.push("--queued", new Date().toISOString());
  if (snap) {
    args.push("--snapshot", snap.commit.slice(0, 12), "--snapshot-head", snap.head.slice(0, 12));
    process.stderr.write(`measure: the code is fixed at queue time (${snap.dirty ? `a snapshot of the working tree, ${snap.commit.slice(0, 9)}` : `HEAD ${snap.head.slice(0, 9)}, the tree is clean`}): keep editing while it waits (a fix found meanwhile: npm run measure -- --repoint re-points this run at the tree, its place kept; --live reads the tree when the run starts)\n`);
  }
  // --split hunks: a part that can't run alone, said now rather than as a "not measured alone" after the wait.
  const opt = (name: string) => {
    const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
    return i < 0 ? undefined : (args[i] as string).includes("=") ? (args[i] as string).split("=").slice(1).join("=") : args[i + 1];
  };
  // --dry-queue (round 71, the round-70-measure-records report point 3): every step's lines, no ticket at the end.
  const dry = args.includes("--dry-queue");
  // A timeline/ or assumptions.ts change: the examples played first (smokeFirstFiles), a broken one refused here.
  if (!args.includes("--no-smoke-first")) {
    try {
      const code = opt("at") ?? opt("snapshot") ?? "HEAD";
      const base = opt("base") ?? (git(["merge-base", "main", code]) || "HEAD");
      const timing = smokeFirstFiles(git(["diff", "--name-only", base, code]).split("\n"));
      if (timing.length && opt("at") !== undefined) process.stderr.write(`measure: ${timing.join(", ")} changed: smoke --examples plays the working tree only, not --at ${opt("at")}: \`npm run smoke -- --at ${opt("at")}\` (or --with-smoke) checks the examples there\n`);
      else if (timing.length && dry) process.stderr.write(`measure: ${timing.join(", ")} changed: smoke --examples would play first (outside the lock; not under --dry-queue)\n`);
      else if (timing.length) {
        process.stderr.write(`measure: ${timing.join(", ")} changed: smoke --examples first (outside the lock; --no-smoke-first skips it)\n`);
        const r = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "smoke.ts"), "--examples"], { cwd: ROOT, stdio: ["ignore", 2, 2] });
        if (r.status !== 0) {
          process.stderr.write("measure: an example stops playing at this code (smoke --examples above; `npm run -s efsim -- repair examples/<file> --write`): not queued; --no-smoke-first queues anyway\n");
          process.stdout.write("EFSIM-DONE measure fail\n");
          process.exit(1);
        }
      }
    } catch (e) {
      process.stderr.write(`measure: smoke --examples wasn't run first (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
    }
  }
  if (opt("split") === "hunks") {
    const [base, code] = [opt("base"), opt("at") ?? opt("snapshot")];
    if (base && code) {
      try {
        const files = git(["diff", "--name-only", base, code]).split("\n").filter((f) => f && !NOT_CODE(f));
        const parts = hunkParts(diffHunks(execFileSync("git", ["diff", base, code, "--", ...files], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 })), opt("only"));
        const show = (f: string) => spawnSync("git", ["show", `${base}:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 }).stdout ?? "";
        const warn = crossHunkNames(parts.filter((p) => !p.label.startsWith("fixtures/holdout/")), show);
        if (warn.length) process.stderr.write(`measure: --split hunks: parts that use a name only another part declares (measured anyway; each will read "not measured alone"):\n${warn.join("\n")}\n`);
      } catch (e) {
        process.stderr.write(`measure: --split hunks: the parts weren't checked at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
    }
  }
  // --logs-moved-by (round 50, the round-49-statuses report point 4): the view per development log at the code and
  // at the patched code, now, outside the lock; the variant then on the moved logs (measure-gate.ts gatePlan).
  const gateView = opt("logs-moved-by");
  if (gateView !== undefined && dry) process.stderr.write(`measure: --logs-moved-by "${gateView}" would run the view on every development log at the code and with the patch (outside the lock; not under --dry-queue), and the variant then on the logs it moved\n`);
  else if (gateView !== undefined) {
    const code = opt("at") ?? opt("snapshot") ?? "HEAD";
    const patchAt = args.indexOf("--variant-patch");
    const patchFile = args[patchAt + 1] as string;
    const stamp = `${code.slice(0, 9)}-${process.pid}`;
    const [dirA, dirB] = [join(ROOT, "scratch/at", `gate-${stamp}`), join(ROOT, "scratch/at", `gate-${stamp}-patched`)];
    const devKeys = logKeys(ROOT).filter((k) => !isHoldout(k));
    let plan: ReturnType<typeof gatePlan>;
    let moved: string[];
    try {
      atCommit(code, dirA);
      atCommit(code, dirB, patchFile);
      process.stderr.write(`measure: --logs-moved-by "${gateView}": the view on ${devKeys.length} development log(s) at ${code.slice(0, 9)} and with the patch (outside the lock)…\n`);
      const r = await viewMovedLogs(dirA, dirB, devKeys, gateView, 4, (n) => {
        if (n % 20 === 0) process.stderr.write(`measure: --logs-moved-by: ${n} of ${devKeys.length}\n`);
      });
      moved = r.moved;
      plan = gatePlan(r.moved, devKeys.length, r.failed.length, gateView, SMALL_MEASURE_LOGS);
    } finally {
      removeAtCommit(dirA);
      removeAtCommit(dirB);
    }
    process.stderr.write(plan.line + "\n");
    const at = args.findIndex((a) => a === "--logs-moved-by" || a.startsWith("--logs-moved-by="));
    args.splice(at, args[at] === "--logs-moved-by" ? 2 : 1);
    if (plan.next === "none") {
      process.stdout.write(plan.line + "\nEFSIM-DONE measure pass\n");
      process.exit(0);
    }
    if (plan.next === "logs") args.push("--logs", moved.map(viewId).join(","));
    else args.push("--moved-logs", moved.join(","));
  }
  // A measure of a few named logs (seconds of CPU) runs at once, outside the test lock (round 24, the overlap-clock
  // report point 4: a 2-log measure waited 5 min in the queue for a 3 s run): smallMeasure says when.
  // A run whose answers are kept already (scripts/answer-cache.ts; round 25: a measure again after a docs or probe
  // commit, or of a scripts-only change, waited the queue for seconds of work): keptMeasure says when.
  // A peer ticket computing this run's lacking answers (round 64): wait for it, then the cache is read again below.
  if (!smallMeasure(args) && !args.includes("--fresh")) {
    try {
      const plan = cachePlan(args);
      if (plan) {
        const shaOf = (ref: string) => {
          const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
          return r.status === 0 ? r.stdout.trim() : null;
        };
        const count = (cache: AnswerCache) => plan.entries.filter((j) => !cache.has(j)).length;
        const sides: LackingSide[] = [{ sha: shaOf(plan.code) ?? plan.code, assume: parseReadings(plan.values.assume), lacking: count(plan.codeCache) }, ...(plan.baseCache && plan.base !== undefined ? [{ sha: shaOf(plan.base) ?? plan.base, assume: {}, lacking: count(plan.baseCache) }] : [])];
        const { order, history } = liveQueue();
        const peers = coveringPeers(order, sides, shaOf);
        if (peers.length) {
          const endsIn = Math.max(...peers.map((p) => ticketEndsIn(order, p.ticket, history)));
          const wait = !args.includes("--no-wait-peer") && endsIn <= PEER_WAIT_MAX_MS && !dry;
          for (const l of peerLines(peers, sides.reduce((n, s) => n + s.lacking, 0), endsIn, !args.includes("--no-wait-peer"))) process.stderr.write(l + "\n");
          if (wait) {
            let beats = 0;
            const waited = await waitForTickets(peers.map((p) => p.ticket.pid), (left) => {
              if (++beats % 6 === 0) process.stderr.write(`measure: still waiting for ${left.map((t) => `${t.worktree}'s measure (${t.claimed !== undefined ? "running" : "queued"})`).join(", ")}\n`);
            });
            process.stderr.write(`measure: the peer measure ended after ${Math.round(waited / 60_000)} min: reading the answer cache again\n`);
          }
        }
      }
    } catch (e) {
      process.stderr.write(`measure: the queue's peer measures weren't checked (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
    }
  }
  // The answers kept and the work left (keptWork), once: measureTicket's unaided-only estimate reads it too.
  let work: KeptWork | null | undefined;
  const keptWorkOrNull = (a: readonly string[]): KeptWork | null => {
    if (work === undefined) {
      try {
        work = keptWork(a);
      } catch {
        work = null;
      }
    }
    return work;
  };
  let kept: string | null = null;
  try {
    kept = smallMeasure(args) ? null : keptMeasure(args);
  } catch (e) {
    process.stderr.write(`measure: the answer cache wasn't checked at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
  }
  const small = smallMeasure(args) ?? kept;
  if (small && dry) {
    process.stdout.write(`measure --dry-queue: ${small}: would run at once, outside the test lock\nEFSIM-DONE measure-dry-queue pass\n`);
    return;
  }
  if (small) {
    process.stderr.write(`measure: ${small}: not queued for the test lock\n`);
    process.env.EFSIM_NO_TEST_LOCK = "1";
  } else {
    // A long queue: the narrower form said while waiting is still a choice (narrowerLines).
    try {
      const ticket = measureTicket(args, lockHistory(), keptWorkOrNull(args));
      for (const l of ticket.lines) process.stderr.write(l + "\n");
      const est = queueEstimate(ticket.kind, ticket.label, Date.now(), ticket.expected);
      // The variants' routes as the run will decide them (variantRoutes), for the estimates' lines.
      let routes: VariantRoute[] = [];
      try {
        const codeAt = opt("at") ?? opt("snapshot");
        routes = variantRoutes(args, (f) => (codeAt ? gitShow(codeAt, f) : readFileSync(join(ROOT, f), "utf8")));
      } catch (e) {
        process.stderr.write(`measure: the variants' routes weren't worked out at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
      for (const l of variantWorkLine(args, queueEstimate("short", "measure.ts")?.runMs, routes)) process.stderr.write(l + "\n");
      try {
        for (const l of [...cacheCoverageLine(args), ...queuedCostLines(args, routes)]) process.stderr.write(l + "\n");
      } catch (e) {
        process.stderr.write(`measure: the answer cache wasn't counted at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
      const code = opt("at") ?? opt("snapshot") ?? "HEAD";
      const base = opt("base") ?? (git(["merge-base", "main", code]) || "HEAD");
      const dev = logKeys(ROOT).filter((k) => !isHoldout(k)).map((key) => ({ key, text: readFileSync(join(ROOT, "fixtures", key), "utf8") }));
      const lines = est ? narrowerLines(est.waitMs, args, execFileSync("git", ["diff", base, code], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 }), dev, lastMovedLogs()) : [];
      for (const l of lines) process.stderr.write(l + "\n");
    } catch (e) {
      process.stderr.write(`measure: the narrower form wasn't worked out (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
    }
    try {
      const lock = testLockFile();
      const code = opt("at") ?? opt("snapshot");
      if (lock && code) {
        const isAncestor = (a: string, b: string) => spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd: ROOT }).status === 0;
        for (const l of stackedLines(liveTickets(queueDir(lock)).map((x) => x.ticket), basename(ROOT), code, isAncestor)) process.stderr.write(l + "\n");
      }
    } catch {
      // only a hint
    }
  }
  const queued = [process.execPath, join(dirname(fileURLToPath(import.meta.url)), "measure.ts"), ...args];
  const sha = (ref: string) => spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" }).stdout?.trim() || null;
  const ticket = measureTicket(args, lockHistory(), small ? null : keptWorkOrNull(args));
  if (dry) {
    const est = queueEstimate(ticket.kind, ticket.label, Date.now(), ticket.expected);
    const min = (ms: number) => `~${Math.max(1, Math.round(ms / 60_000))} min`;
    process.stdout.write(`measure --dry-queue: would queue a ${ticket.kind === "short" ? "short job (the side lane)" : "long job (the main lane)"} labelled "${ticket.label}"${est ? `: a wait of ${min(est.waitMs)}, then ${min(est.runMs)} of run` : ticket.expected !== undefined ? `, expected ${min(ticket.expected)}` : ""}; nothing queued\nEFSIM-DONE measure-dry-queue pass\n`);
    return;
  }
  void runLockedAsync(queued, { kind: ticket.kind, who: "measure", done: "measure", label: ticket.label, ...(ticket.expected !== undefined ? { expected: ticket.expected } : {}), answers: ownTicketAnswers(queued.join(" "), sha) }).then((c) => (process.exitCode = c));
}
