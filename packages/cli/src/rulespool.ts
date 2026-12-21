// Rule-list runs for efsim diagnose and efsim gear --rules (docs/design/rules.md "Rule-based rotations"): one run is
// playRules (with its diagnosis when asked) on a scenario whose team may wear probe pieces (synthetic gear with one
// stat line: the marginal values); many runs go to worker threads, each loading the game data once.

import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import { WORKER_RESOURCE_LIMITS } from "@efsim/data";
import { checkRuleRun, diagnoseRules, guideRules, playRules, sampleDeviations, type DeviationSample, type PolicyCue, type SampleOptions, type ContributionReport, type DamageMoments, type RuleRunChecks, type GameData, type GearData, type GuideRun, type PolicyDiagnosis, type PolicyOptions, type PolicyRun, type RuleList, type TimelineScenario } from "@efsim/engine";

export interface RulesJob {
  readonly scenario: Omit<TimelineScenario, "rotation">;
  readonly list: RuleList;
  readonly options: Omit<PolicyOptions, "observer">;
  /** Synthetic gear pieces the team may wear (probes), added to the game data for this run. */
  readonly probes?: Readonly<Record<string, GearData>>;
  readonly diagnose?: boolean;
  /** The guided search's analysis of the run (engine policyguide.ts guideRules). */
  readonly guide?: boolean;
  /** The run's details for a report (RulesResult.detail). */
  readonly detail?: boolean;
  /** The example checks on the run (engine policydiag.ts checkRuleRun; RulesResult.checks): about three quarters of a run's time more (round 78; 1.5 runs before). */
  readonly check?: boolean;
  /**
   * What other decisions along the run gain (engine planning/rollout.ts sampleDeviations, round 85) instead of the run's
   * numbers: hundreds of rollouts, about 80 runs' time (docs/design/rules.md "Rollouts from the list's own fight").
   */
  readonly rollouts?: { readonly cues: readonly PolicyCue[]; readonly fight: string; readonly options?: SampleOptions };
}

export interface RulesResult {
  readonly sustainedDps: number;
  /** The whole fight's damage, and the first 60 s's. */
  readonly total: number;
  readonly first60: number;
  readonly moments: DamageMoments;
  readonly perOperator: Readonly<Record<string, number>>;
  /** Per operator and skill kind (PolicyRun.byKind). */
  readonly byKind: PolicyRun["byKind"];
  readonly fired: readonly number[];
  readonly diagnosis?: PolicyDiagnosis;
  readonly guide?: GuideRun;
  /** The run's details for a report (RulesJob.detail). */
  readonly detail?: Pick<PolicyRun, "byMinute" | "givenUp" | "openerEnd" | "durationFrames">;
  /** checkRuleRun on the run (RulesJob.check). */
  readonly checks?: RuleRunChecks;
  /** The contribution report (PolicyOptions.contribution: PolicyRun.contribution). */
  readonly contribution?: ContributionReport;
  /** The run's deviations and how many rollouts they took (RulesJob.rollouts). */
  readonly rollouts?: { readonly samples: readonly DeviationSample[]; readonly rollouts: number };
}

const withProbes = new WeakMap<GameData, Map<string, GameData>>();

/** The game data with the probe pieces added (cached per probe set, so contexts built on it are reused). */
function dataWith(data: GameData, probes: Readonly<Record<string, GearData>> | undefined): GameData {
  if (!probes || Object.keys(probes).length === 0) return data;
  const key = JSON.stringify(probes);
  let m = withProbes.get(data);
  if (!m) withProbes.set(data, (m = new Map()));
  let d = m.get(key);
  if (!d) m.set(key, (d = { ...data, gear: { ...data.gear, ...probes } }));
  return d;
}

/** One run, here. */
export function runRulesJob(data: GameData, job: RulesJob): RulesResult {
  const d = dataWith(data, job.probes);
  const of = (run: PolicyRun): RulesResult => withChecks(run, {
    sustainedDps: run.sustainedDps,
    total: run.total,
    first60: run.first60,
    moments: run.sustainedMoments,
    perOperator: run.perOperator,
    byKind: run.byKind,
    fired: run.fired,
    ...(job.detail ? { detail: { byMinute: run.byMinute, givenUp: run.givenUp, openerEnd: run.openerEnd, durationFrames: run.durationFrames } } : {}),
    ...(run.contribution ? { contribution: run.contribution } : {}),
  });
  const withChecks = (run: PolicyRun, r: RulesResult): RulesResult => (job.check ? { ...r, checks: checkRuleRun(d, job.scenario, run) } : r);
  if (job.diagnose) {
    const { run, diagnosis } = diagnoseRules(d, job.scenario, job.list, job.options);
    return { ...of(run), diagnosis };
  }
  if (job.guide) {
    const { run, guide } = guideRules(d, job.scenario, job.list, job.options);
    return { ...of(run), guide };
  }
  const run = of(playRules(d, job.scenario, job.list, job.options));
  return job.rollouts ? { ...run, rollouts: sampleDeviations(d, job.scenario, job.list, job.options, job.rollouts.cues, job.rollouts.fight, job.rollouts.options) } : run;
}

/** Worker threads for rule runs (default: the machine's cores less one, at least 1; 1: every run here, no threads). */
export function defaultWorkers(): number {
  return Math.max(1, availableParallelism() - 1);
}

/**
 * One batch of runs as the census sees it (observeBatches): what it was for (the caller's word, else the phase
 * censusPhase set), its jobs, those with checkRuleRun and those with the guide's analysis, and its wall and CPU
 * milliseconds (process.cpuUsage: every thread of the process, the workers' too).
 */
export interface RulesBatch {
  readonly what: string;
  readonly jobs: number;
  readonly checks: number;
  readonly guides: number;
  readonly wallMs: number;
  readonly cpuMs: number;
}

let batchObserver: ((b: RulesBatch) => void) | null = null;
let phase = "other";

/** Every later batch of runs reported to `f` (null: none): the speed probe's census (scripts/probes/speed/search-census.ts). */
export function observeBatches(f: ((b: RulesBatch) => void) | null): void {
  batchObserver = f;
}

/** The word a batch that names none is reported under (observeBatches), e.g. gear-loop's gear ascent. */
export function censusPhase(what: string): void {
  phase = what;
}

/** Times a batch for the observer (observeBatches); without one, the batch alone. */
async function observed(jobs: readonly RulesJob[], what: string | undefined, f: () => Promise<RulesResult[]>): Promise<RulesResult[]> {
  const obs = batchObserver;
  if (!obs) return f();
  const t0 = performance.now();
  const c0 = process.cpuUsage();
  const out = await f();
  const c = process.cpuUsage(c0);
  obs({ what: what ?? phase, jobs: jobs.length, checks: jobs.filter((j) => j.check).length, guides: jobs.filter((j) => j.guide).length, wallMs: performance.now() - t0, cpuMs: (c.user + c.system) / 1000 });
  return out;
}

/** Runs played here and not through runRulesJobs (exampleChecks' runs), timed for the observer as one batch. */
export function observedHere<T>(what: string, jobs: number, checks: number, f: () => T): T {
  const obs = batchObserver;
  if (!obs) return f();
  const t0 = performance.now();
  const c0 = process.cpuUsage();
  const out = f();
  const c = process.cpuUsage(c0);
  obs({ what, jobs, checks, guides: 0, wallMs: performance.now() - t0, cpuMs: (c.user + c.system) / 1000 });
  return out;
}

/**
 * Runs the jobs, in order of the results; with `workers` > 1 on the command's pool of that many threads (commandPool:
 * started once, each thread loading the game data once). `what`: the batch's word for the census (observeBatches).
 */
export async function runRulesJobs(data: GameData, jobs: readonly RulesJob[], workers = 1, progress?: (done: number, of: number) => void, what?: string): Promise<RulesResult[]> {
  if (workers <= 1 || jobs.length <= 1) {
    return observed(jobs, what, async () => {
      const out: RulesResult[] = [];
      jobs.forEach((j, i) => {
        out.push(runRulesJob(data, j));
        progress?.(i + 1, jobs.length);
      });
      return out;
    });
  }
  return commandPool(data, workers).run(jobs, progress, what);
}

let shared: RulesPool | null = null;
let kitFiles: readonly string[] = [];

/** What-if kit files (efsim --kit) the worker threads load in place of the operators' own, as the main thread does (absolute paths). */
export function setWorkerKitFiles(files: readonly string[]): void {
  kitFiles = [...files];
}
let sharedData: GameData | null = null;

/**
 * The command's worker pool (one per command, whatever runs rules: efsim rules, diagnose, gear --rules, the guided
 * search): started on first use with `workers` threads, each loading the game data once, and kept for the command's
 * later batches. Its threads hold the process only while a batch runs, so a command ends without closing it. A later
 * call asking for another size gets the same pool.
 */
export function commandPool(data: GameData, workers = defaultWorkers()): RulesPool {
  if (!shared || sharedData !== data) {
    shared = openRulesPool(data, workers);
    sharedData = data;
  }
  return shared;
}

/** Worker threads kept alive across batches of runs (each loads the game data once): the guided search's many small batches. */
export interface RulesPool {
  readonly workers: number;
  /** `what`: the batch's word for the census (observeBatches). */
  readonly run: (jobs: readonly RulesJob[], progress?: (done: number, of: number) => void, what?: string) => Promise<RulesResult[]>;
  readonly close: () => Promise<void>;
}

/** A pool of `workers` threads (1: every run here, no threads). One batch at a time. */
export function openRulesPool(data: GameData, workers = defaultWorkers()): RulesPool {
  if (workers <= 1) return { workers: 1, run: (jobs, progress, what) => runRulesJobs(data, jobs, 1, progress, what), close: () => Promise.resolve() };
  // Each with its young generation (@efsim/data heap.ts: GC was a twelfth of a rule run at the default).
  const threads = Array.from({ length: workers }, () => new Worker(new URL("./rulesworker.ts", import.meta.url), { workerData: { kitFiles }, resourceLimits: WORKER_RESOURCE_LIMITS }));
  // Idle threads don't keep the process alive (a command ends without closing its pool); a batch holds them.
  for (const w of threads) w.unref();
  let busy = false;
  // Each batch's job IDs carry its number: a worker still busy with a failed batch's job answers it later, ignored.
  let batches = 0;
  const run = (jobs: readonly RulesJob[], progress?: (done: number, of: number) => void, what?: string): Promise<RulesResult[]> => observed(jobs, what, () => runBatch(jobs, progress));
  const runBatch = (jobs: readonly RulesJob[], progress?: (done: number, of: number) => void): Promise<RulesResult[]> => {
    if (busy) return Promise.reject(new Error("the pool runs one batch at a time"));
    const out: RulesResult[] = new Array(jobs.length);
    if (jobs.length === 0) return Promise.resolve(out);
    busy = true;
    for (const w of threads) w.ref();
    const batch = ++batches;
    return new Promise<RulesResult[]>((resolve, reject) => {
      let next = 0;
      let done = 0;
      let failed = false;
      const cleanup = () => {
        for (const w of threads) w.removeAllListeners("message").removeAllListeners("error").unref();
        busy = false;
      };
      const feed = (w: Worker) => {
        if (next >= jobs.length) return;
        const id = next++;
        w.postMessage({ id: batch * 1_000_000 + id, job: jobs[id] });
      };
      for (const w of threads) {
        w.on("message", (m: { id: number; result?: RulesResult; error?: string }) => {
          if (failed || Math.floor(m.id / 1_000_000) !== batch) return;
          if (m.error !== undefined) {
            failed = true;
            cleanup();
            reject(new Error(m.error));
            return;
          }
          out[m.id % 1_000_000] = m.result as RulesResult;
          done++;
          progress?.(done, jobs.length);
          if (done === jobs.length) {
            cleanup();
            resolve(out);
          } else feed(w);
        });
        w.on("error", (e) => {
          if (failed) return;
          failed = true;
          cleanup();
          reject(e);
        });
        feed(w);
      }
    });
  };
  return {
    workers,
    run,
    close: async () => {
      if (shared?.run === run) shared = null;
      await Promise.all(threads.map((w) => w.terminate()));
    },
  };
}
