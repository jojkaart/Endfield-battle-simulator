// Per-fight view records kept in measure's answers (round 44, the round-43-bias report point 2, the round-43-resources
// report point 3 and the round-43-time-gates report point 3: a per-operator view over every log replayed every fight
// again, 9 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
//
// measure's worker (scripts/measure-worker.ts) writes each development log's records into its entry answer
// (MeasureAnswer.records, a describing extra: WORKER_EXTRAS `records`), from the check it made anyway (recordsOf: a
// few milliseconds beside the replay): `resources` (packages/logs resourcesview.ts ResourceRecord), `gates` (gatesview.ts
// GateRow, the cast rows; no combo windows: those take a traced replay) and `bias` (BiasRow: operatorBias per operator,
// as scripts/probes/bias/operator-bias.ts prints it). A hold-out's answer has none: the worker computes no record for a
// key under holdout/ or listed in the split, and keptRecords refuses one.
//
// A view reads them through keptRecords: the answer cache's entry answer for this tree's code, the fixture's content and
// the run's readings (scripts/answer-cache.ts: the measure that computed it was of the same code), and replays only the
// logs it lacks (never measured at this code and readings, or measured by a worker before round 44). The views:
// `efsim zmdlogs resources` and `zmdlogs gates` (packages/cli/src/measured.ts imports this module at run time; their
// --fresh replays every log), scripts/probes/bias/operator-bias.ts (its --fresh too).
//
// Usage: node scripts/measured-records.ts [--assume <id>=<r>]… [ids…]
//          how many development logs' records the answer cache holds for this tree's code and these readings (the
//          rest a view replays), per view; ids: only those logs

import { posix, relative, resolve, sep } from "node:path";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameData } from "@efsim/engine";
import type { GateRow, OperatorBias, ResourceRecord } from "@efsim/logs";
import { answerCache, type AnswerCache } from "./answer-cache.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** The views whose records measure keeps (MeasureAnswer.records' fields). */
export const RECORD_VIEWS = ["resources", "gates", "bias"] as const;
export type RecordView = (typeof RECORD_VIEWS)[number];

/** One operator in one fight: its bias, its share of the fight's logged total (%), and whether the fight is several targets. */
export interface BiasRow extends OperatorBias {
  readonly fx: string;
  readonly operator: string;
  readonly share: number;
  readonly several: boolean;
}

/** A development fight's records (MeasureAnswer.records): each where the tree's code has its function. */
export interface MeasuredRecords {
  readonly resources?: ResourceRecord;
  readonly gates?: readonly GateRow[];
  readonly bias?: readonly BiasRow[];
}

/** What a fight's check gives the records (snapshotEntry's or composeCheck's): the replay, the readings per hit and the verdicts. */
export interface CheckParts {
  readonly replay: unknown;
  readonly byHit: unknown;
  readonly verdicts: unknown;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- a tree's own modules, of whatever commit: typed loosely */
/**
 * A development fight's records from its check, with the tree's own modules (`logs`: its @efsim/logs, `engine`: its
 * @efsim/engine): what each view computes from the same replay (resources.ts and gates.ts call resourceRecord and
 * gateRows on the data with the readings' curve; the bias probe operatorBias on composeCheck's data). A record whose
 * function the commit lacks, or that throws, is left out.
 */
export function recordsOf(mods: { readonly logs: any; readonly engine: any }, raw: GameData, fx: any, check: CheckParts, assume?: Readonly<Record<string, string>>): MeasuredRecords {
  const { logs, engine } = mods;
  const readings = assume && Object.keys(assume).length ? assume : undefined;
  const short = typeof logs.shortId === "function" ? String(logs.shortId(fx.id)) : String(fx.id);
  // The views' data: the run's readings' curve (withCurveReading, as zmdlogs.ts passes it), the fixture's own (composeCheck's).
  const curved = typeof engine.withCurveReading === "function" ? engine.withCurveReading(raw, readings) : raw;
  const replay = (check.replay as any)?.replay;
  const out: { resources?: ResourceRecord; gates?: readonly GateRow[]; bias?: readonly BiasRow[] } = {};
  const tryOf = <T,>(f: () => T): T | undefined => {
    try {
      return f();
    } catch {
      return undefined;
    }
  };
  if (typeof logs.resourceRecord === "function" && replay) {
    const r = tryOf(() => logs.resourceRecord(curved, short, fx, { ...(readings ? { assume: readings } : {}), replay }) as ResourceRecord);
    if (r) out.resources = r;
  }
  if (typeof logs.gateRows === "function" && replay) {
    const r = tryOf(() => logs.gateRows(curved, short, fx, { ...(readings ? { assume: readings } : {}), replay }).rows as GateRow[]);
    if (r) out.gates = r;
  }
  if (typeof logs.operatorBias === "function" && typeof logs.engineReport === "function" && typeof logs.fixtureData === "function") {
    const r = tryOf(() => {
      const data = typeof engine.withCurveReading === "function" ? engine.withCurveReading(logs.fixtureData(raw, fx), readings) : logs.fixtureData(raw, fx);
      const report = logs.engineReport(data, fx, check.replay, check.byHit, check.verdicts);
      const logged = report.totals.logged;
      const byHit = check.byHit as Map<unknown, { totalsCrit?: unknown }>;
      // A part carries its crit reading since round 44 (TotalPart.totalsCrit, three arguments); the fourth, the
      // reading by logged hit, is what an older commit's operatorBias reads instead.
      const bias = logs.operatorBias(data, fx, report.totals, (h: unknown) => byHit.get(h)?.totalsCrit) as Record<string, OperatorBias>;
      return Object.entries(bias).map(([operator, b]): BiasRow => ({ fx: short, operator, share: logged.damage ? (100 * (logged.perOperator[operator] ?? 0)) / logged.damage : 0, several: !!fx.severalTargets, ...b }));
    });
    if (r) out.bias = r;
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Whether measure's worker keeps a job's records: a development log's only, never a key under holdout/ (or outside
 * fixtures/) nor one whose id the split lists as a hold-out; `holdout`: the split's ids (logs.ts readLogSplit), null
 * where the tree has none to tell by (no records then).
 */
export function recordsWanted(key: string, holdout: ReadonlySet<string> | null): boolean {
  if (key.startsWith("holdout/") || key.startsWith("../") || !holdout) return false;
  return !holdout.has(posix.basename(key, ".json"));
}

/** A fixture file's key as measure's jobs name it (its path under fixtures/, "/"-separated). */
export const fixtureKey = (file: string, root = ROOT) => relative(join(root, "fixtures"), resolve(file)).split(sep).join(posix.sep);

/**
 * The records of one view that measure kept for these development fixtures (absolute paths: devFixtures' `file`), at
 * this tree's code and these readings, and the files it kept none for (the caller replays them). A hold-out's file is
 * refused (it is never read, nor asked for). `cache`: a test's own (default answerCache(root, assume); none when the
 * cache is off, EFSIM_NO_ANSWER_CACHE: every file missing).
 */
export function keptRecords<V extends RecordView>(view: V, files: readonly string[], assume: Readonly<Record<string, string>>, opts: { readonly root?: string; readonly cache?: AnswerCache | undefined } = {}): { kept: Map<string, NonNullable<MeasuredRecords[V]>>; missing: string[] } {
  const root = opts.root ?? ROOT;
  const keys = files.map((f) => [f, fixtureKey(f, root)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`measured records: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const cache = "cache" in opts ? opts.cache : answerCache(root, assume);
  const kept = new Map<string, NonNullable<MeasuredRecords[V]>>();
  const missing: string[] = [];
  for (const [file, key] of keys) {
    const a = cache?.get({ key, what: "entry" }) as { records?: MeasuredRecords } | undefined;
    const r = a?.records?.[view];
    if (r !== undefined) kept.set(file, r as NonNullable<MeasuredRecords[V]>);
    else missing.push(file);
  }
  return { kept, missing };
}

/** The line a view prints on stderr: how many logs' records came from measure's answers, how many it replays. */
export function keptLine(view: string, kept: number, total: number): string {
  if (!total) return `${view}: no development log selected`;
  if (kept === total) return `${view}: every log's records (${total}) from measure's kept answers (this code, fixtures and readings; --fresh replays them)`;
  return `${view}: ${kept} of ${total} logs' records from measure's kept answers (this code, fixtures and readings), ${total - kept} replayed${kept ? "" : " (none kept: `npm run measure` at this code keeps them, a minute when its answers are cached)"}`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  const { devFixtures } = await import("@efsim/logs");
  const assume: Record<string, string> = {};
  const ids: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--assume") {
      const [id, r] = (argv[++i] ?? "").split("=");
      if (!id || !r) throw new Error("--assume takes <id>=<reading>");
      assume[id] = r;
    } else ids.push(a);
  }
  const files = devFixtures(ids.length ? { ids } : {}).map((d) => d.file);
  const cache = answerCache(ROOT, assume);
  for (const view of RECORD_VIEWS) {
    const { kept } = keptRecords(view, files, assume, { cache });
    process.stdout.write(`${view}: ${kept.size} of ${files.length} development logs kept${cache ? "" : " (the answer cache is off)"}\n`);
  }
}
