// What every measure job kind shares (round 46, the round-44-structure report point 1: identity's hashed parts lived in
// the measure worker, one module for every job kind, so a change to one kind's computation was a change to every
// kind's owner, blob and format file). scripts/measure-worker.ts loads one checkout's code into a JobContext and
// dispatches each job to its kind's module here: entry.ts (a log's snapshot entry and its describing extras),
// placement.ts (the placed casts' signature), negative.ts (the negative control), identity.ts (scripts/identity.ts's
// hashed parts, the compiled data's too), totals.ts (variant trees' entries on this tree's one check, round 62),
// unaided.ts (a development log's unaided simulation, round 68). A
// module's text is checked against scripts/measure-format.ts WORKER_FILES,
// which names the kinds whose answers it computes, so its change decides those kinds' formats alone.
//
// Usage: a module (scripts/measure-worker.ts and the job modules); no entry point.

import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { EntryAnswer } from "./entry.ts";
import type { NegativeCount } from "./negative.ts";
import type { UnaidedAnswer } from "./unaided.ts";

/** A totals check's variant tree, replaced by a second checkout of the tree's own code (identity --worker's main). */
export const TREE_COPY = "<a second checkout of the tree>";

/**
 * One check `node scripts/identity.ts --base <ref> --worker` makes of a job kind (identity.ts workerChecks): its label,
 * the jobs' options, the logs it takes (every log, the verified ones alone, or none: the compiled data's one job keyed
 * by the kind) and, where the base side answers other jobs, theirs (the totals kind: entry jobs, the answers a totals
 * job must equal).
 */
export interface KindCheck {
  readonly label: string;
  readonly options?: Omit<Partial<MeasureJob>, "key" | "what">;
  readonly logs?: "all" | "verified" | "none";
  readonly base?: { readonly what: string; readonly options?: Omit<Partial<MeasureJob>, "key" | "what"> };
}

/**
 * One job kind's declaration (round 70, the round-68-measure-lock report point 1: a new kind took edits in eight
 * places, and only two tests noticed a missing one): the scripts/measure-jobs/ module that computes its answers (its
 * scripts/measure-format.ts WORKER_FILES entry lists the kind; measure-worker.ts's dispatch table has a line per kind,
 * typed by JobKind), identity --worker's checks of it, and, for a kind a view reads kept answers of, the
 * packages/logs measuredrecords.ts builder the view keys its lookup by (the worker's caller builds its jobs with the
 * same function, so their answer-cache keys agree: tests/answer-cache.test.ts). A new kind is one entry here, its
 * JOB_FORMATS entry (packages/logs answercache.ts), its module and its WORKER_FILES line: the tests name each one missing.
 */
export interface JobKindSpec {
  readonly module: string;
  readonly checks: readonly KindCheck[];
  readonly view?: string;
}

/**
 * Every job kind a worker answers (MeasureJob.what) and its declaration: each has its JOB_FORMATS entry and a
 * WORKER_FILES script (tests/answer-cache.test.ts), and `node scripts/identity.ts --base <ref> --worker` compares each
 * kind's answers at two trees' own workers (round 48, the round-46-measure report point 2) by its `checks`.
 */
export const JOB_KIND_SPECS = {
  entry: { module: "scripts/measure-jobs/entry.ts", view: "entryJobOf", checks: [{ label: "entry" }, { label: "entry with --hits rows", options: { hits: true } }] },
  placement: { module: "scripts/measure-jobs/placement.ts", checks: [{ label: "placement" }, { label: "placement with its casts", options: { hits: true } }] },
  negative: { module: "scripts/measure-jobs/negative.ts", checks: [{ label: "negative control", options: { factors: [0.97, 1.03] }, logs: "verified" }] },
  identity: { module: "scripts/measure-jobs/identity.ts", checks: [{ label: "identity" }] },
  data: { module: "scripts/measure-jobs/identity.ts", checks: [{ label: "data", logs: "none" }] },
  "data-parts": { module: "scripts/measure-jobs/identity.ts", checks: [{ label: "data-parts", logs: "none" }] },
  totals: {
    module: "scripts/measure-jobs/totals.ts",
    checks: [
      { label: "totals (the tree's copy as its variant) against entry", options: { variants: [TREE_COPY] }, base: { what: "entry" } },
      { label: "totals with --hits rows against entry with them", options: { variants: [TREE_COPY], hits: true }, base: { what: "entry", options: { hits: true } } },
    ],
  },
  // Round 68: the development logs' unaided simulation (a base before round 68 answers it as a placement job).
  unaided: { module: "scripts/measure-jobs/unaided.ts", view: "unaidedJobOf", checks: [{ label: "unaided" }] },
} as const satisfies Readonly<Record<string, JobKindSpec>>;
export type JobKind = keyof typeof JOB_KIND_SPECS;
export const JOB_KINDS = Object.keys(JOB_KIND_SPECS) as readonly JobKind[];

export interface MeasureJob {
  readonly key: string;
  /** A snapshot entry, a placement signature, or the negative control (a verified log scaled ×0.97 and ×1.03: tests/slow/negative-control.test.ts). */
  readonly what: JobKind;
  /** With the negative control: the factors to scale by. */
  readonly factors?: readonly number[];
  /** With an entry: each hit's verdict too (measure --hits); with a placement: its casts (--changed placement). Never asked for a hold-out. */
  readonly hits?: boolean;
  /**
   * Where to read the fixture (an absolute fixtures/ directory) when not the code tree's own: a log new since the
   * reference (or --base) commit is read from the measured tree, so the older code measures the same file.
   */
  readonly fixtures?: string;
  /**
   * With a totals job (totals.ts): the variant trees (absolute checkouts) whose entries it computes on this tree's one
   * check, and their code keys (packages/logs answercache.ts treeCodeKey), which the answer cache keys instead of the
   * paths (a variant's worktree is named by the run's pid).
   */
  readonly variants?: readonly string[];
  readonly variantCodes?: readonly string[];
  /** With an unaided job (unaided.ts unaidedJob): `zmdlogs unaided --holds` other than its default `pauses`, and --strict. */
  readonly holds?: string;
  readonly strict?: boolean;
}

/**
 * An answer as the worker posts it and the answer cache keeps it, of every job kind: the kind's module's answer plus
 * `seconds`, the worker's time for the job, which scripts/measure-worker.ts adds to each one (a kind's module never
 * computes it, so no kind's format decides it; round 72, the round-71-unaided-views report point 4: the unaided job's
 * kept seconds were taken for a worker change to make, and had been kept since round 68). Readers of a kept answer's
 * time: packages/logs measuredrecords.ts keptReplaySeconds (`zmdlogs list --costs`), answer-cache.ts --count's sums.
 */
export type KeptAnswer<T> = T & { readonly seconds: number };

export type MeasureAnswer =
  | EntryAnswer
  | KeptAnswer<{ readonly key: string; readonly placement: string; readonly casts?: readonly string[] }>
  | KeptAnswer<{ readonly key: string; readonly negative: readonly NegativeCount[] }>
  /** scripts/identity.ts: a hash per part of the log's replay record and placement (or of the compiled data: key "data"). */
  | KeptAnswer<{ readonly key: string; readonly identity: Readonly<Record<string, string>> }>
  /** A totals job: each variant tree's entry answer (MeasureJob.variants' order), from this tree's one check. */
  | KeptAnswer<{ readonly key: string; readonly totals: readonly Omit<EntryAnswer, "seconds">[] }>
  /** An unaided job: the fight's unaided simulation (UnaidedRun, no landings). */
  | KeptAnswer<UnaidedAnswer>
  | { readonly key: string; readonly error: string };

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/**
 * One checkout's code as the worker loaded it (the working tree's, or an at-commit worktree's), imported by path, so a
 * commit from before these scripts existed can be measured too (any commit with packages/logs, 2026-11-16 on).
 */
export interface JobContext {
  /** The checkout's root. */
  readonly tree: string;
  /** Its @efsim/logs, @efsim/engine and @efsim/data (packages/<p>/src/index.ts). */
  readonly logs: any;
  readonly engine: any;
  readonly dataPkg: any;
  /** Its game data (dataPkg.loadGameData()). */
  readonly data: any;
  /** The run's readings (--assume, a variant's), or undefined for the defaults. */
  readonly under: { readonly assume: Readonly<Record<string, string>> } | undefined;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Throws unless a tree's packages resolve to its own code: they import each other through its node_modules/@efsim
 * links, and one missing or pointing elsewhere reads another checkout's code (round 31, the round-32-control-end report
 * point 2: a variant run was suspected of reading the live tree; this makes that impossible to happen silently).
 */
export function checkTreeLinks(tree: string): void {
  for (const p of ["engine", "data", "logs"]) {
    if (!existsSync(join(tree, "packages", p))) continue;
    const link = join(tree, "node_modules", "@efsim", p);
    const to = existsSync(link) ? realpathSync(link) : null;
    if (to !== realpathSync(join(tree, "packages", p))) throw new Error(`${tree}: @efsim/${p} ${to ? `resolves to ${to}, another checkout's code` : "isn't linked, so it resolves to a parent checkout's code"}: run node scripts/setup-worktree.ts there (scripts/at-commit.ts does)`);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/** A tree's @efsim/logs, @efsim/engine and @efsim/data, imported by path, and its game data (dataPkg.loadGameData()). */
export async function loadTree(tree: string): Promise<{ readonly logs: any; readonly engine: any; readonly dataPkg: any; readonly data: any }> {
  checkTreeLinks(tree);
  const logs: any = await import(pathToFileURL(join(tree, "packages/logs/src/index.ts")).href);
  const dataPkg: any = await import(pathToFileURL(join(tree, "packages/data/src/index.ts")).href);
  const data = dataPkg.loadGameData();
  const engine: any = await import(pathToFileURL(join(tree, "packages/engine/src/index.ts")).href);
  return { logs, engine, dataPkg, data };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** A value's sha1 over its JSON (the jobs' hashes). */
export const sha = (x: unknown) => createHash("sha1").update(JSON.stringify(x)).digest("hex");
