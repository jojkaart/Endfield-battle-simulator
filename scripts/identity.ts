// Is a behaviour-preserving move a move? (Round 22, round 21's own report point 1: a compiler change was checked by a
// scratch sha1 of loadGameData at two commits, a keepPrevious unification by a scratch script over every log, a pairing
// move by cli-ab on two logs; the full answer came from the 10-minute snapshots:update.) The compiled game data and
// kits, and each log's default replay record (the placement, the casts made, the tail cuts, the landings with their
// frames, refs, damage, target and other targets' records, the status record, the applied slow-downs, the hidden holds,
// what failed, and the log check's verdict per logged hit: parts placement, made, cuts, hits, statuses, stops, holds,
// failed, check), hashed at the working tree as it is now and at --base, both in worktrees of their own; it prints the
// parts that differ per development log, and the hold-outs as a count of logs that differ (never which, nor which
// part). Round 44 (the round-42-structure report point 2): `hits` takes LandedHit.otherTargets and `check` is new, so a
// move of a several-targets fight's per-target facts or of a verdict no longer reads "a move".
//
//   node scripts/identity.ts --base <ref> [--data] [--replay] [--logs <id,…>] [--workers n] [--assume <id>=<r>]…
//                            [--kit-readings changed|all|<operator,…>] [--full]
//   node scripts/identity.ts --base <ref> --worker [--logs <id,…>] [--workers n] [--assume <id>=<r>]…
//
// --data: the compiled data only (seconds); --replay: the logs only; neither: both. --logs: these development logs
// only (no hold-out then). --assume (repeatable): both sides' replays under these readings (the default readings
// otherwise; round 32, round 31's own report point 1: a trigger merged under a non-default reading passed the default
// check, and cli-ab per deciding log found the move). --kit-readings: then, per kit assumption and each of its readings
// but the default, the development logs whose team has the kit hashed on both sides under it, a line each (`changed`:
// the kits whose files differ between --base and the tree; `all`; or operators by id or name); never a hold-out.
// When the compiled data differs, a line names the parts: a section (`game 1.7: skills`), or per kit its fields, and
// "(notes only)" where only its notes moved (the "data-parts" job: development data, which names no log).
// Under the test lock as a short job (beside a rule search, not beside a premerge or a test
// suite), except a run of --logs naming at most measure.ts SMALL_MEASURE_LOGS logs (with --worker or not, no
// --kit-readings: smallIdentity), which runs at once outside it and says so, as a measure of a few logs does (round 71,
// the round-70-measure-records report point 1: a two-log --worker check waited 20 min for 90 s of work);
// ending with `EFSIM-DONE identity same|differ|fail` on stdout; exit 0 when every hash is the same, 1 when one
// differs. A difference is a lead, not a verdict: snapshots:update still decides what moved. On stderr a line when each
// side starts and `[n/m] <side>: <log>` per item hashed, as measure prints (a hold-out as "a hold-out log"; round 27,
// round 26's own report point 3: minutes of silence after the first side's total).
// After "Everything hashed is the same", when packages/engine/src differs between --base and the tree, a line names
// those files with the command for their unit tests: tests pin the engine's event and state shapes, which identity
// doesn't hash (round 42, the backlog-after-round-40 point 5: a new buffEnded field read as "a move", and a
// toEqual in tests/timeline.test.ts failed only in a 7-minute smoke run).
// --worker (round 48, the round-46-measure report point 2: a split of the measure worker was checked by a scratch
// script running the old and the new worker side by side): instead of the hashes, every job kind's answer
// (measure-jobs/context.ts JOB_KINDS: an entry plain and with --hits rows, a placement plain and with its casts, the
// negative control, identity's parts, the compiled data and its parts) at each side's own scripts/measure-worker.ts,
// no answer cache (its key reads the worker's formats, not its text), the time left out; per kind "the same" or the
// logs that differ with the first differing field of each. Logs: --logs, else the verified ones and the first
// several-targets development log; never a hold-out. The check a WORKER_FILES change's "no format bump" rests on.
// The totals kind (round 62: a variant tree's entries on the tree's one check) is checked against the entry kind: the
// tree side's totals jobs take a second checkout of the tree's own code as their variant (another module instance,
// as a measure's variant tree is), the base side answers entry jobs, so the same answer says a totals job gives what
// the variant's own replay would.
// Before it queues (round 64, the round-62-rules-lock report point 1: a CLI and scripts change waited 25 min in the
// queue, then hashed 131 logs that couldn't differ), it asks test-inputs' log reach (logReach: whether the pending logs'
// check reads the same inputs at --base and the tree): when it does, the replay can't move and only the compiled data is
// hashed (seconds, outside the lock) if its inputs changed (packages/data, packages/engine/src, data/, schemas/), else
// nothing is: "nothing hashed can move", `EFSIM-DONE identity same`. --full hashes every log anyway; --worker and
// --kit-readings always run in full (a worker change is what --worker checks, and no log reach sees it).
// A proof for snapshots:update (round 70, the round-68-tests-reach report point 2: a move identity had called one in
// 4 min cost two pending steps of 15 min): a run over every log under the default readings (no --logs, no --assume)
// hashes each log's snapshot entry too (the measure worker's entry job, part `entry`: the verdict counts and totals the
// pending step writes, so a change only to how an entry is made from the check differs here too), and when everything
// is the same keeps a proof (snapshots.ts keepIdentityProof: the pending logs' check's key at --base and at the tree),
// unless a file that writes the pending step's files differs (snapshots.ts PENDING_WRITERS). snapshots:update at this
// tree then copies the pending and hold-out files of a kept run at --base's key instead of replaying the pending logs;
// a line says whether such a kept run is there.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { kitAssumptions } from "@efsim/engine";
import { loadGameData, operatorId } from "@efsim/data";
import { readLogFixture } from "@efsim/logs";
import { cpus } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isHoldoutKey, readSplit } from "./accuracy.ts";
import { atCommit, dataLine, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { logKeys, pool, SMALL_MEASURE_LOGS } from "./measure.ts";
import { answerCache } from "./answer-cache.ts";
import type { MeasureAnswer, MeasureJob } from "./measure-worker.ts";
import { JOB_KIND_SPECS, JOB_KINDS, TREE_COPY, type JobKind, type KindCheck } from "./measure-jobs/context.ts";
import { runLockedAsync, testLockFile } from "./testlock.ts";
import { logCheckKey, logReach, treeAt } from "./test-inputs.ts";
import { keepIdentityProof, keptPending, PENDING_WRITERS, proofLine, snapshotsPlanLine } from "./snapshots.ts";
import { endRun, startRun } from "./runstate.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** One item's progress line: `[n/m] <side>: <key>`, a hold-out's key never printed. */
export function progressLine(n: number, m: number, side: string, key: string, holdout: (key: string) => boolean, cached = false): string {
  return `[${n}/${m}] ${side}: ${holdout(key) ? "a hold-out log" : key === "data" ? "the compiled data" : key}${cached ? " (answer cache)" : ""}`;
}

/** The parts of two sides' hashes that differ (a part one side lacks counts as differing). */
export function differingParts(a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): string[] {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).sort();
}

/**
 * The compiled data's differing parts (the "data-parts" job's keys: `game <v>: <section>`, `game <v>: kits.<group>.<id>.
 * <field>` and its `… sans notes` twin) in words: the sections, then per kit its fields, "(notes only)" where every
 * field that moved is the same without its notes. One line, or none when nothing differs.
 */
export function dataPartsLine(parts: readonly string[]): string | null {
  if (!parts.length) return null;
  const sections = new Set<string>();
  const kits = new Map<string, { fields: Set<string>; versions: Set<string>; substantive: boolean }>();
  for (const p of parts) {
    const m = /^(?:game ([^:]+): )?kits\.([a-z]+)\.([^.]+)\.(.+?)( sans notes)?$/.exec(p);
    if (!m) {
      sections.add(p);
      continue;
    }
    const [, version, , id, field, sans] = m;
    const name = id as string;
    const k = kits.get(name) ?? { fields: new Set<string>(), versions: new Set<string>(), substantive: false };
    k.fields.add(field as string);
    if (version) k.versions.add(version);
    if (sans) k.substantive = true;
    kits.set(name, k);
  }
  const kitText = [...kits].sort((a, b) => a[0].localeCompare(b[0])).map(([id, k]) => `${id} (${[...k.fields].sort().join(", ")}${k.substantive ? "" : ": notes only"}${k.versions.size ? `; game ${[...k.versions].sort().join(", ")}` : ""})`);
  return `  data parts that differ: ${[...[...sections].sort().map((x) => `section ${x}`), ...(kitText.length ? [`kits: ${kitText.join("; ")}`] : [])].join("; ")}`;
}

/**
 * The report: the data's verdict, then each development log whose parts differ (its key, the parts), the hold-outs as a
 * count only, and the totals. `holdout`: whether a key is a hold-out's.
 */
export function identityLines(base: string, sides: { readonly before: ReadonlyMap<string, Readonly<Record<string, string>>>; readonly after: ReadonlyMap<string, Readonly<Record<string, string>>> }, holdout: (key: string) => boolean): { readonly lines: string[]; readonly same: boolean } {
  const lines: string[] = [];
  let same = true;
  const data = [sides.before.get("data"), sides.after.get("data")];
  if (data[0] || data[1]) {
    const parts = data[0] && data[1] ? differingParts(data[0], data[1]) : [];
    const d = data[0] && data[1] && parts.length === 0;
    if (!d) same = false;
    // A part per kept game version (`game 1.7`), or `data` for a commit before the version registry.
    lines.push(`compiled data and kits: ${d ? "the same" : `DIFFER${parts.length ? ` (${parts.join(", ")})` : ""}`} (a sha1 of each version's loadGameData at ${base} and in the tree)`);
    const [pa, pb] = [sides.before.get("data-parts"), sides.after.get("data-parts")];
    if (!d && pa && pb) {
      const line = dataPartsLine(differingParts(pa, pb));
      if (line) lines.push(line);
    }
  }
  const keys = [...new Set([...sides.before.keys(), ...sides.after.keys()])].filter((k) => k !== "data" && k !== "data-parts").sort();
  if (keys.length) {
    const differ = keys.filter((k) => {
      const [x, y] = [sides.before.get(k), sides.after.get(k)];
      return !x || !y || differingParts(x, y).length > 0;
    });
    const held = differ.filter(holdout);
    for (const k of differ.filter((x) => !holdout(x))) {
      const [x, y] = [sides.before.get(k), sides.after.get(k)];
      lines.push(`  ${k}: ${!x ? "only in the tree" : !y ? `only at ${base}` : differingParts(x, y).join(", ")}`);
    }
    if (differ.length) same = false;
    const nHold = keys.filter(holdout).length;
    lines.unshift(`replay records: ${differ.length - held.length} of ${keys.length - nHold} development log(s) differ${nHold ? `; hold-outs: ${held.length} of ${nHold} differ (a count only)` : ""}${differ.length - held.length ? " (the parts below)" : ""}`);
  }
  return { lines, same };
}

/** One worker check of --worker: a job kind and its options (MeasureJob's), on the logs it takes. */
export interface WorkerCheck {
  readonly label: string;
  readonly kind: JobKind;
  readonly jobs: readonly MeasureJob[];
  /** The base side's jobs when not `jobs` (the totals kind: entry jobs, the answers a totals job must equal). */
  readonly baseJobs?: readonly MeasureJob[];
}

/** A totals check's variant tree, replaced by a second checkout of the tree's own code (identity --worker's main). */
export { TREE_COPY };

/**
 * --worker's checks: every job kind's (measure-jobs/context.ts JOB_KIND_SPECS `checks`, round 70, the
 * round-68-measure-lock report point 1: a hand table here named each kind again): an entry and a placement also with
 * their rows (`hits`), the negative control on the verified logs alone (as measure runs it), the compiled data's kinds
 * once (`logs: "none"`: one job keyed by the kind). Throws for a kind declared with no check.
 */
export function workerChecks(keys: readonly string[], verified: (key: string) => boolean): WorkerCheck[] {
  const jobsOf = (what: JobKind, c: Pick<KindCheck, "options" | "logs">): MeasureJob[] => {
    const ks = c.logs === "none" ? [what] : c.logs === "verified" ? keys.filter(verified) : keys;
    return ks.map((key): MeasureJob => ({ key, what, ...c.options }));
  };
  const missing = JOB_KINDS.filter((k) => !JOB_KIND_SPECS[k].checks.length);
  if (missing.length) throw new Error(`identity --worker: no check for the job kind(s) ${missing.join(", ")} (measure-jobs/context.ts JOB_KIND_SPECS)`);
  return JOB_KINDS.flatMap((kind) =>
    (JOB_KIND_SPECS[kind].checks as readonly KindCheck[]).map((c): WorkerCheck => ({ label: c.label, kind, jobs: jobsOf(kind, c), ...(c.base ? { baseJobs: jobsOf(c.base.what as JobKind, { ...(c.base.options ? { options: c.base.options } : {}), ...(c.logs ? { logs: c.logs } : {}) }) } : {}) })),
  ).filter((c) => c.jobs.length);
}

/** An answer as --worker compares it: the time left out, an error by its first line (a stack names the side's folder). */
export function comparable(a: MeasureAnswer): unknown {
  if ("error" in a) return { key: a.key, error: a.error.split("\n")[0] };
  // A totals answer of one variant as the entry answer it stands for.
  if ("totals" in a) return a.totals.length === 1 ? a.totals[0] : { key: a.key, error: `${a.totals.length} variants' answers` };
  const { seconds: _seconds, ...rest } = a as MeasureAnswer & { seconds?: number };
  return rest;
}

/** The first path at which two JSON values differ (`shares.bias.n`, `hits[3].verdict`), or null when they are the same. */
export function firstDifference(a: unknown, b: unknown, path = "", added?: string[]): string | null {
  if (Object.is(a, b)) return null;
  const here = path || "(the whole answer)";
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) return here;
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (i >= a.length || i >= b.length) return `${path}[${i}]`;
      const d = firstDifference(a[i], b[i], `${path}[${i}]`, added);
      if (d) return d;
    }
    return null;
  }
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  for (const k of [...new Set([...Object.keys(x), ...Object.keys(y)])].sort()) {
    const p = path ? `${path}.${k}` : k;
    // With `added`: an object field only the second side has is collected, not a difference (a new describing field
    // of a worker answer, round 54: HoldsSig.stills, which needs no format bump).
    if (!(k in x) && k in y && added) {
      added.push(p);
      continue;
    }
    if (!(k in x) || !(k in y)) return p;
    const d = firstDifference(x[k], y[k], p, added);
    if (d) return d;
  }
  return null;
}

/**
 * --worker's report: per check "the same on n log(s)" or the logs that differ, each with its first differing field
 * (a log only one side answered: "only at <base>" / "only in the tree"). Development logs only (the caller's keys).
 */
export function workerLines(base: string, checks: readonly { readonly label: string; readonly before: ReadonlyMap<string, unknown>; readonly after: ReadonlyMap<string, unknown> }[]): { readonly lines: string[]; readonly same: boolean } {
  let same = true;
  const lines = checks.map((c) => {
    const keys = [...new Set([...c.before.keys(), ...c.after.keys()])].sort();
    const added = new Set<string>();
    const differ = keys.flatMap((k) => {
      const [x, y] = [c.before.get(k), c.after.get(k)];
      if (x === undefined) return [`${k}: only in the tree`];
      if (y === undefined) return [`${k}: only at ${base}`];
      const fields: string[] = [];
      const d = firstDifference(x, y, "", fields);
      for (const f of fields) added.add(f.replace(/\[\d+\]/g, "[]"));
      return d ? [`${k}: ${d}`] : [];
    });
    if (differ.length) same = false;
    const n = keys.length === 1 && (keys[0] === "data" || keys[0] === "data-parts") ? "the compiled data" : `${keys.length} log(s)`;
    // Fields only the tree's answers have, everything else equal: a new describing field (no format bump).
    const adds = added.size ? `${differ.length ? "; " : ", but for "}field(s) only the tree's answers have: ${[...added].sort().join(", ")} (a new describing field needs no format bump: scripts/measure-format.ts)` : "";
    return `  ${c.label}: ${differ.length ? `DIFFER on ${differ.length} of ${n} (${differ.join("; ")})` : `the same on ${n}`}${adds}`;
  });
  return { lines: [`worker answers (each side's own scripts/measure-worker.ts, no answer cache, the time left out):`, ...lines], same };
}

/** --worker's default logs: the verified ones and the first several-targets development log (never a hold-out). */
function workerLogs(tree: string, holdout: (k: string) => boolean): string[] {
  const dev = logKeys(tree).filter((k) => !holdout(k));
  const several = dev.find((k) => k.includes("/") && (JSON.parse(readFileSync(join(tree, "fixtures", k), "utf8")) as { severalTargets?: unknown }).severalTargets !== undefined);
  return [...dev.filter((k) => !k.includes("/")), ...(several ? [several] : [])];
}

async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      base: { type: "string" },
      data: { type: "boolean", default: false },
      replay: { type: "boolean", default: false },
      logs: { type: "string", multiple: true, default: [] },
      workers: { type: "string", default: String(Math.min(3, Math.max(1, cpus().length - 1))) },
      tree: { type: "string" },
      assume: { type: "string", multiple: true, default: [] },
      "kit-readings": { type: "string" },
      worker: { type: "boolean", default: false },
      full: { type: "boolean", default: false },
    },
  });
  if (values.worker && (values.data || values.replay || values["kit-readings"] !== undefined)) throw new Error("identity: --worker compares the workers' answers alone (no --data, --replay or --kit-readings with it)");
  const assume = parseReadings(values.assume);
  if (!values.base) throw new Error("identity: --base <ref> (the commit the tree should behave as)");
  const workers = Number(values.workers);
  if (!(Number.isInteger(workers) && workers >= 1)) throw new Error("--workers must be a whole number ≥ 1");
  const [wantData, wantReplay] = values.data || values.replay ? [values.data, values.replay] : [true, true];
  // Both sides in worktrees of their own: the base, and the tree as it was when queued (--tree: its snapshot commit).
  const sideDir = (tag: string) => resolve(ROOT, "scratch/at", `identity-${tag}-${process.pid}`);
  const [baseDir, treeDir] = [sideDir("base"), sideDir("tree")];
  // Each side reads its own commit's game data (at-commit.ts linkTreeData); the lines name the versions.
  const dataLines = [dataLine(`at ${values.base}`, atCommit(values.base, baseDir)), dataLine("in the tree", atCommit(values.tree ?? "HEAD", treeDir))];
  process.on("exit", () => {
    for (const d of [baseDir, treeDir]) if (existsSync(d)) removeAtCommit(d);
  });
  const split = readSplit();
  const holdout = (k: string) => isHoldoutKey(k, split);
  const wanted = values.logs.flatMap((x) => x.split(",")).filter(Boolean);
  if (values.worker) {
    const ks = wanted.length ? logKeys(treeDir).filter((k) => !holdout(k) && wanted.some((w) => k.includes(w))) : workerLogs(treeDir, holdout);
    if (!ks.length) throw new Error(`identity --worker: ${wanted.length ? `--logs ${wanted.join(",")}: no development log of these ids` : "no verified or several-targets development log"}`);
    process.stderr.write(`identity: --worker on ${ks.length} log(s): ${ks.join(", ")}\n`);
    const checks = [];
    // The totals checks' variant: the tree's code again, in a checkout of its own (a second module instance).
    const copyDir = sideDir("tree-copy");
    atCommit(values.tree ?? "HEAD", copyDir);
    process.on("exit", () => {
      if (existsSync(copyDir)) removeAtCommit(copyDir);
    });
    for (const c of workerChecks(ks, (k) => !k.includes("/"))) {
      const side = async (dir: string, label: string, jobs: readonly MeasureJob[]) => {
        const got = new Map<string, unknown>();
        await pool(dir, jobs.map((j) => (j.variants ? { ...j, variants: j.variants.map((v) => (v === TREE_COPY ? copyDir : v)) } : j)), workers, (a) => {
          got.set(a.key, comparable(a));
          process.stderr.write(`${progressLine(got.size, c.jobs.length, `${label}, ${c.label}`, a.key, holdout)}\n`);
        }, assume, undefined, pathToFileURL(join(dir, "scripts/measure-worker.ts")));
        return got;
      };
      checks.push({ label: c.label, before: await side(baseDir, `at ${values.base}`, c.baseJobs ?? c.jobs), after: await side(treeDir, "the tree", c.jobs) });
    }
    const r = workerLines(values.base, checks);
    const under = Object.keys(assume).length ? [`readings: both sides under ${Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ")}`] : [];
    process.stdout.write([...dataLines, ...under, ...r.lines, r.same ? "Every job kind answers the same: the worker change computes the same answers (no format bump on this evidence)." : "A job kind answers differently: bump its JOB_FORMATS entry (packages/logs/src/answercache.ts), or find why."].join("\n") + "\n");
    return r.same ? 0 : 1;
  }
  const keys = wantReplay ? logKeys(treeDir).filter((k) => !wanted.length || (!holdout(k) && wanted.some((w) => k.includes(w)))) : [];
  if (wanted.length && wantReplay && !keys.length) throw new Error(`identity: --logs ${wanted.join(",")}: no development log of these ids`);
  const dataJobs: MeasureJob[] = wantData ? [{ key: "data", what: "data" }, { key: "data-parts", what: "data-parts" }] : [];
  const replayJobs = (ks: readonly string[]): MeasureJob[] => ks.map((key) => ({ key, what: "identity" as const }));
  // Round 70: each log's snapshot entry too, where the run can prove a move to snapshots:update (every log, the default readings).
  const proving = wantReplay && !wanted.length && !Object.keys(assume).length;
  const run = async (dir: string, label: string, jobs: readonly MeasureJob[] = [...dataJobs, ...replayJobs(keys)], readings: Readonly<Record<string, string>> = assume, entries = false) => {
    const got = new Map<string, Readonly<Record<string, string>>>();
    // The answers kept by code, job, fixture and readings (round 25): a base hashed before costs nothing.
    const cache = answerCache(dir, readings);
    // Each log's snapshot entry too (the entry job, for a proof of the move), in the same pool: pool takes several jobs
    // of one log since round 71 (the round-70-tests-reach-lock report point 2), each answer by its own job.
    const entryJobs = entries ? keys.map((key): MeasureJob => ({ key, what: "entry" })) : [];
    const all = [...jobs, ...entryJobs];
    process.stderr.write(`identity: ${label}: hashing ${jobs.length} item(s)${entryJobs.length ? ` and ${entryJobs.length} snapshot entries` : ""} on ${workers} worker(s)\n`);
    let hits = 0;
    let n = 0;
    await pool(dir, all, workers, (a: MeasureAnswer, job: MeasureJob) => {
      if (job.what === "entry") got.set(a.key, { ...(got.get(a.key) ?? {}), entry: entryPart(a) });
      else if ("error" in a) got.set(a.key, { ...(got.get(a.key) ?? {}), error: a.error.split("\n")[0] as string });
      else if ("identity" in a) got.set(a.key, { ...a.identity, ...(got.get(a.key)?.["entry"] !== undefined ? { entry: got.get(a.key)?.["entry"] as string } : {}) });
      const fromCache = (cache?.stats.hits ?? 0) > hits;
      hits = cache?.stats.hits ?? 0;
      process.stderr.write(`${progressLine(++n, all.length, label, a.key, holdout, fromCache)}\n`);
    }, readings, cache);
    process.stderr.write(`identity: ${label}: ${got.size} item(s) hashed${cache?.stats.hits ? ` (${cache.stats.hits} from the answer cache: scripts/answer-cache.ts)` : ""}\n`);
    return got;
  };
  const under = Object.keys(assume).length ? ` under ${Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ")}` : "";
  const before = await run(baseDir, `at ${values.base}${under}`, undefined, undefined, proving);
  const after = await run(treeDir, `the tree${under}`, undefined, undefined, proving);
  const { lines, same } = identityLines(values.base, { before, after }, holdout);
  if (under) lines.unshift(`readings: both sides${under}`);
  // --kit-readings: each kit assumption's other readings on the development logs whose team has the kit.
  let readingsSame = true;
  if (values["kit-readings"] !== undefined) {
    const devKeys = logKeys(treeDir).filter((k) => !holdout(k));
    const teamOf = new Map(devKeys.map((k) => [k, new Set(readLogFixture(join(treeDir, "fixtures", k)).team.map((b) => b.operator))]));
    const combos = kitReadingCombos(values["kit-readings"], values.base, treeDir);
    if (!combos.length) lines.push(`kit readings (${values["kit-readings"]}): no kit assumption to read`);
    for (const c of combos) {
      const ks = devKeys.filter((k) => teamOf.get(k)?.has(c.operator) && (!wanted.length || wanted.some((w) => k.includes(w))));
      if (!ks.length) {
        lines.push(`kit reading ${c.id}=${c.reading} (${c.operator}): no development log has the kit`);
        continue;
      }
      const readings = { ...assume, [c.id]: c.reading };
      const [b, a] = [await run(baseDir, `at ${values.base} under ${c.id}=${c.reading}`, replayJobs(ks), readings), await run(treeDir, `the tree under ${c.id}=${c.reading}`, replayJobs(ks), readings)];
      const r = identityLines(values.base, { before: b, after: a }, holdout);
      if (!r.same) readingsSame = false;
      lines.push(`kit reading ${c.id}=${c.reading} (${c.operator}): ${r.same ? `the same in ${ks.length} log(s)` : r.lines.map((l) => l.trim()).join("; ")}`);
    }
  }
  const all = same && readingsSame;
  const engine = all ? engineSourcesLine(changedBetween(values.base, treeDir, "packages/engine/src")) : null;
  const proof = all && proving ? [proveMove(values.base, treeDir, keys.filter((k) => !holdout(k)).length, keys.filter(holdout).length)] : [];
  process.stdout.write([...dataLines, ...lines, all ? "Everything hashed is the same: a move." : "Something differs: not a move (or a change the snapshots then say moved nothing).", ...(engine ? [engine] : []), ...proof].join("\n") + "\n");
  return all ? 0 : 1;
}

/** A value's JSON with every object's keys sorted: the same entry hashes the same whatever order a side built it in. */
export function canonicalJson(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonicalJson).join(",")}]`;
  if (x && typeof x === "object") return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson((x as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(x) ?? "null";
}

/** An entry job's answer as identity's `entry` part: a hash of its snapshot entry (verdict counts and totals), or why there is none. */
export function entryPart(a: MeasureAnswer): string {
  if ("error" in a) return `threw ${a.error.split("\n")[0]}`;
  return "entry" in a ? createHash("sha1").update(canonicalJson(a.entry)).digest("hex") : "absent";
}

/**
 * After "the same" over every log with their entries (round 70): keeps the proof snapshots:update reads
 * (snapshots.ts keepIdentityProof), or says why none is kept (a file writing the pending step's files differs).
 */
function proveMove(base: string, treeDir: string, logs: number, holdouts: number): string {
  const git = (args: readonly string[], cwd = ROOT) => spawnSync("git", args, { cwd, encoding: "utf8" }).stdout.trim();
  const [baseSha, treeSha] = [git(["rev-parse", `${base}^{commit}`]), git(["rev-parse", "HEAD"], treeDir)];
  const writers = git(["diff", "--name-only", baseSha, treeSha, "--", ...PENDING_WRITERS]).split("\n").filter(Boolean);
  if (writers.length) return `identity: no proof of the move kept for snapshots:update: ${writers.join(", ")} write the pending step's files and differ (snapshots.ts PENDING_WRITERS)`;
  const basePending = logCheckKey(treeAt(baseSha)).key;
  keepIdentityProof({ base: baseSha, tree: treeSha, basePending, treePending: logCheckKey(treeAt(treeSha)).key, logs, holdouts });
  return proofLine(base, keptPending(basePending));
}

/** The files under `path` that differ between `base` and the tree side's commit (its worktree's HEAD). */
function changedBetween(base: string, treeDir: string, path: string): string[] {
  const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: treeDir, encoding: "utf8" }).stdout.trim();
  const diff = spawnSync("git", ["diff", "--name-only", base, head, "--", path], { cwd: ROOT, encoding: "utf8" });
  if (diff.status !== 0) throw new Error(`identity: git diff ${base} failed: ${diff.stderr.trim()}`);
  return diff.stdout.split("\n").filter(Boolean);
}

/**
 * After "the same": the engine sources that changed, with the command for the unit tests that pin what identity
 * doesn't hash (the engine's event and state shapes), or null when none changed (round 42, the backlog-after-round-40
 * point 5).
 */
export function engineSourcesLine(files: readonly string[]): string | null {
  return files.length ? `engine sources changed (${files.length}): unit tests pin event and state shapes identity doesn't hash; run node scripts/test-inputs.ts --related ${files.join(" ")}` : null;
}

/** The paths whose change can move the compiled data (the "data" job's inputs): the compiler and kits, the engine core it imports, the game data, the schemas. */
export const DATA_INPUTS = ["packages/data", "packages/engine/src", "data", "schemas"] as const;

/**
 * What identity hashes, decided before it queues (round 64, the round-62-rules-lock report point 1): `full`, as asked;
 * `data`, the compiled data alone (the log check reads the same inputs at both trees: logReach); `none`, nothing (and
 * the data's inputs, DATA_INPUTS, unchanged too). `logSame`/`reasons`: test-inputs.ts logReach's; `dataFiles`: the
 * DATA_INPUTS files that differ; `changed`: how many files differ in all.
 */
export function reachPlan(o: { readonly full: boolean; readonly worker: boolean; readonly kitReadings: boolean; readonly data: boolean; readonly replay: boolean; readonly logSame: boolean; readonly changed: number; readonly dataFiles: readonly string[] }): { readonly kind: "full" | "data" | "none"; readonly lines: readonly string[] } {
  if (o.full || o.worker || o.kitReadings || !o.logSame) return { kind: "full", lines: [] };
  const wantData = o.data || !o.replay;
  const replay = `the replay can't move: ${o.changed} changed file(s), none of them read by the log check (node scripts/test-inputs.ts --log-reach)`;
  if (wantData && o.dataFiles.length) return { kind: "data", lines: [`identity: ${replay}: only the compiled data hashed (${o.dataFiles.length} of its inputs changed), outside the lock; --full hashes every log too`] };
  return { kind: "none", lines: [`identity: ${replay}${wantData ? `, and the compiled data's inputs (${DATA_INPUTS.join(", ")}) are unchanged` : ""}: nothing hashed can move (--full hashes anyway)`] };
}

/**
 * Why an identity run goes outside the test lock, or null (round 71, the round-70-measure-records report point 1):
 * `--logs` naming at most SMALL_MEASURE_LOGS development logs (a hold-out is never hashed by --logs), with --worker or
 * without, but no --kit-readings (each kit reading's logs again) and no --full: seconds to a minute or two of CPU.
 */
export function smallIdentity(argv: readonly string[]): string | null {
  const named = argv.flatMap((a, i) => (a === "--logs" ? (argv[i + 1] ?? "").split(",") : a.startsWith("--logs=") ? a.slice("--logs=".length).split(",") : [])).filter(Boolean);
  if (!named.length || named.length > SMALL_MEASURE_LOGS) return null;
  if (argv.some((a) => a === "--kit-readings" || a.startsWith("--kit-readings=") || a === "--full")) return null;
  return `${named.length} log(s) named with --logs (at most ${SMALL_MEASURE_LOGS}: measure.ts SMALL_MEASURE_LOGS)${argv.includes("--worker") ? ", --worker" : ""}`;
}

/** reachPlan for a run of `argv` comparing --base with `commit` (the tree as queued): git's differences and logReach. */
export function reachPlanOf(argv: readonly string[], commit: string): ReturnType<typeof reachPlan> {
  const has = (f: string) => argv.includes(f);
  const at = argv.indexOf("--base");
  const base = at >= 0 ? argv[at + 1] : undefined;
  if (!base || has("--full") || has("--worker") || argv.some((a) => a.startsWith("--kit-readings"))) return { kind: "full", lines: [] };
  const diff = (paths: readonly string[] = []) => spawnSync("git", ["diff", "--name-only", base, commit, "--", ...paths], { cwd: ROOT, encoding: "utf8" });
  const all = diff();
  if (all.status !== 0) return { kind: "full", lines: [] };
  const r = logReach(treeAt(base), treeAt(commit));
  return reachPlan({ full: false, worker: false, kitReadings: false, data: has("--data"), replay: has("--replay"), logSame: r.same, changed: all.stdout.split("\n").filter(Boolean).length, dataFiles: diff(DATA_INPUTS).stdout.split("\n").filter(Boolean) });
}

/** `--assume id=reading` (repeatable) as a record; a malformed one throws. */
export function parseReadings(xs: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const x of xs) {
    const [id, r] = x.split("=");
    if (!id || !r) throw new Error(`identity: --assume takes <id>=<reading> (got ${x})`);
    out[id] = r;
  }
  return out;
}

/**
 * The kit readings --kit-readings asks for: each kit assumption's readings but its default, of the kits named
 * (`changed`: whose kit files differ between `base` and the tree's commit; `all`; or operators by id or name).
 */
function kitReadingCombos(spec: string, base: string, treeDir: string): { id: string; reading: string; operator: string }[] {
  const data = loadGameData();
  let ops: Set<string> | null;
  if (spec === "all") ops = null;
  else if (spec === "changed") {
    const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: treeDir, encoding: "utf8" }).stdout.trim();
    const diff = spawnSync("git", ["diff", "--name-only", base, head, "--", "packages/data/kits/operators"], { cwd: ROOT, encoding: "utf8" });
    if (diff.status !== 0) throw new Error(`identity --kit-readings changed: git diff ${base} failed: ${diff.stderr.trim()}`);
    ops = new Set(diff.stdout.split("\n").filter(Boolean).map((f) => f.replace(/^.*\//, "").replace(/\.json$/, "")));
  } else ops = new Set(spec.split(",").filter(Boolean).map((x) => (/^chr_\d+_/.test(x) ? x : operatorId(data, x))));
  return kitAssumptions(data)
    .filter((a) => ops === null || ops.has(a.operator))
    .flatMap((a) => Object.keys(a.readings).filter((r) => r !== a.default).map((reading) => ({ id: a.id, reading, operator: a.operator })));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  // Whether anything hashed can move (reachPlanOf), before the queue: the tree as queued against --base.
  let plan: ReturnType<typeof reachPlan> = { kind: "full", lines: [] };
  let snapCommit: string | undefined;
  if (!argv.includes("--tree")) {
    try {
      const snap = snapshotCommit(ROOT);
      snapCommit = snap.commit.slice(0, 12);
      plan = reachPlanOf(argv, snap.commit);
    } catch (e) {
      process.stderr.write(`identity: the log reach wasn't worked out (${e instanceof Error ? e.message.split("\n")[0] : String(e)}): every part hashed\n`);
    }
  }
  // The log check reads the same inputs at both sides: what snapshots:update will do with its pending step (round 71).
  const snapshotsLine = plan.kind !== "full" && snapCommit ? [snapshotsPlanLine(snapCommit)] : [];
  if (plan.kind === "none") {
    process.stdout.write(`${[...plan.lines, ...snapshotsLine].join("\n")}\nNothing hashed can move: a move.\nEFSIM-DONE identity same\n`);
  } else if (plan.kind === "data" && snapCommit) {
    // The compiled data alone, at once (seconds): no lock.
    startRun("identity", argv.join(" "));
    main([...argv, "--data", "--tree", snapCommit]).then(
      (code) => {
        process.stdout.write(`${[...plan.lines, ...snapshotsLine].join("\n")}\nEFSIM-DONE identity ${code === 0 ? "same" : "differ"}\n`);
        endRun("identity", code === 0 ? "same" : "differ");
        process.exitCode = code;
      },
      (e: unknown) => {
        process.stderr.write(`identity: ${e instanceof Error ? e.message : String(e)}\n`);
        process.stdout.write("EFSIM-DONE identity fail\n");
        endRun("identity", "fail");
        process.exitCode = 2;
      },
    );
  } else if (testLockFile() && !argv.includes("--tree") && smallIdentity(argv)) {
    // A few named logs: at once, outside the lock (smallIdentity), the tree fixed now all the same.
    const snap = snapshotCommit(ROOT);
    process.stderr.write(`identity: ${smallIdentity(argv)}: not queued for the test lock (the tree fixed at ${snap.dirty ? `a snapshot, ${snap.commit.slice(0, 9)}` : `HEAD ${snap.head.slice(0, 9)}`})\n`);
    startRun("identity", argv.join(" "));
    main([...argv, "--tree", snap.commit.slice(0, 12)]).then(
      (code) => {
        process.stdout.write(`EFSIM-DONE identity ${code === 0 ? "same" : "differ"}\n`);
        endRun("identity", code === 0 ? "same" : "differ");
        process.exitCode = code;
      },
      (e: unknown) => {
        process.stderr.write(`identity: ${e instanceof Error ? e.message : String(e)}\n`);
        process.stdout.write("EFSIM-DONE identity fail\n");
        endRun("identity", "fail");
        process.exitCode = 2;
      },
    );
  } else if (testLockFile() && !argv.includes("--tree")) {
    // The tree fixed now (at-commit.ts snapshotCommit), then this script again under the lock (a short job).
    const snap = snapshotCommit(ROOT);
    process.stderr.write(`identity: the tree is fixed at queue time (${snap.dirty ? `a snapshot, ${snap.commit.slice(0, 9)}` : `HEAD ${snap.head.slice(0, 9)}`}): keep editing while it waits\n`);
    void runLockedAsync([process.execPath, fileURLToPath(import.meta.url), ...argv, "--tree", snap.commit.slice(0, 12)], { kind: "short", who: "identity", done: "identity" }).then((c) => (process.exitCode = c));
  } else {
    // Its run state (scratch/runs/identity.json: `node scripts/runstate.ts --where` tails its output; round 24).
    startRun("identity", argv.join(" "));
    main(argv).then(
      (code) => {
        process.stdout.write(`EFSIM-DONE identity ${code === 0 ? "same" : "differ"}\n`);
        endRun("identity", code === 0 ? "same" : "differ");
        process.exitCode = code;
      },
      (e: unknown) => {
        process.stderr.write(`identity: ${e instanceof Error ? e.message : String(e)}\n`);
        process.stdout.write("EFSIM-DONE identity fail\n");
        endRun("identity", "fail");
        process.exitCode = 2;
      },
    );
  }
}
