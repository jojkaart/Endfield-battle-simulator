// Per-fight view records kept in measure's answers (round 44, the round-43-bias report point 2, the round-43-resources
// report point 3 and the round-43-time-gates report point 3: a per-operator view over every log replayed every fight
// again, 9 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
//
// measure's worker (scripts/measure-jobs/entry.ts) writes each development log's records into its entry answer
// (MeasureAnswer.records, a describing extra: WORKER_EXTRAS `records`), from the check it made anyway (recordsOf here:
// a few milliseconds beside the replay): `resources` (packages/logs resourcesview.ts ResourceRecord), `gates`
// (gatesview.ts GateRow, the cast rows), `gateWindows` (the combo windows, from the check traced for them since round 46,
// the round-44-tools report point 2) and `bias` (BiasRow: operatorBias per operator, as
// scripts/probes/bias/operator-bias.ts prints it) and, since round 60, `decisions` (the replay's decision lines:
// `zmdlogs decisions --kept-from`) and, since round 64, `matched` (the totals' matched parts by operator and logged event,
// from the bias's engine report: `zmdlogs totals --all --by event`'s counted − logged error) and `kitWindows` (the
// replay's kit-buff windows: `zmdlogs hits --layers`' kit column) and, since round 66, `damageSides` (every kit buff's
// windows and the hits their damage decides: `zmdlogs clock --by-damage` and `kit-lanes`). A hold-out's answer has
// none: the worker computes no record for a
// key under holdout/ or listed in the split, and keptRecords refuses one.
//
// The reader (keptRecords, keptLine, RECORD_VIEWS, the records' types) is packages/logs/src/measuredrecords.ts since
// round 46 (the round-44-tools report point 1: `zmdlogs resources` and `zmdlogs gates` import it), re-exported here;
// scripts/probes/bias/operator-bias.ts reads it through this file (its --fresh replays every log).
//
// A record holds frames, not ms (a window's `appliedAt`, rebuilt as ms by `f * 1000 / FPS` where a view prints ms: a
// rounded ms moved hits across a window's edge, round 66), the replay's exact values (never rounded to save space), and
// tuples with an index table where a shape repeats; its size budget is the other kinds' order, a median of 1 to 80 KB
// a fight (RECORD_BYTES_BUDGET: --sizes flags a kind whose median is over it; at 72f4768 the largest fights' gates and
// damageSides rows ran to about 250 KB; round 68, the round-66-log-views report point 2: the first
// damageSides was 224 KB a fight).
//
// Usage: node scripts/measured-records.ts [--assume <id>=<r>]… [--kept-from <ref>] [--sizes] [ids…]
//          how many development logs' records the answer cache holds for this tree's code (or the commit's, with
//          --kept-from: round 46, the round-45-time-gates report point 1) and these readings (the rest a view
//          replays), per view; ids: only those logs
//          --sizes: per view (and the kept unaided runs) the JSON bytes per log of the kept ones, median and largest,
//          a kind whose median is over RECORD_BYTES_BUDGET flagged; from the answer cache, nothing replayed

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameData } from "@efsim/engine";
import type { DamageSidesRecord, DecisionLine, GateRow, GateWindow, KitWindowsRecord, MatchedPart, OperatorBias, ResourceRecord } from "@efsim/logs";
import { answerCache } from "../packages/logs/src/answercache.ts";
import { keptFromCache, keptRecords, keptUnaided, RECORD_VIEWS, type BiasRow, type MeasuredRecords } from "../packages/logs/src/measuredrecords.ts";
import { printHelp } from "./usage.ts";

export { fixtureKey, keptLine, keptRecords, RECORD_VIEWS, recordsWanted, unaidedJobOf, type BiasRow, type KeptRecordsOptions, type MeasuredRecords, type RecordView } from "../packages/logs/src/measuredrecords.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** A kept record kind's size budget, its median JSON bytes a fight (the largest kind's order: damageSides' 77 KB at 72f4768). */
export const RECORD_BYTES_BUDGET = 100_000;

/** --sizes' line of one kind: how many logs, the median and largest JSON bytes a log, flagged over RECORD_BYTES_BUDGET. */
export function sizeLine(kind: string, bytes: readonly number[]): string {
  if (!bytes.length) return `${kind}: none kept`;
  const s = [...bytes].sort((a, b) => a - b);
  const kb = (b: number) => `${(b / 1000).toFixed(1)} KB`;
  const median = s[Math.floor((s.length - 1) / 2)] as number;
  return `${kind}: ${s.length} log(s), median ${kb(median)}, largest ${kb(s.at(-1) as number)} a log${median > RECORD_BYTES_BUDGET ? ` (its median over RECORD_BYTES_BUDGET, ${kb(RECORD_BYTES_BUDGET)}: frames not ms, tuples where a shape repeats)` : ""}`;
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
 * function the commit lacks, or that throws, is left out. `opts.bias`: the modules and game data the bias record is
 * computed with instead (a totals job's variant tree, round 62: the bias reads the totals' parts, the rest the replay).
 */
export function recordsOf(mods: { readonly logs: any; readonly engine: any }, raw: GameData, fx: any, check: CheckParts, assume?: Readonly<Record<string, string>>, opts: { readonly traced?: boolean; readonly bias?: { readonly logs: any; readonly engine: any; readonly data: GameData } } = {}): MeasuredRecords {
  const { logs, engine } = mods;
  const readings = assume && Object.keys(assume).length ? assume : undefined;
  const short = typeof logs.shortId === "function" ? String(logs.shortId(fx.id)) : String(fx.id);
  // The views' data: the run's readings' curve (withCurveReading, as zmdlogs.ts passes it), the fixture's own (composeCheck's).
  const curved = typeof engine.withCurveReading === "function" ? engine.withCurveReading(raw, readings) : raw;
  const replay = (check.replay as any)?.replay;
  const out: { resources?: ResourceRecord; gates?: readonly GateRow[]; gateWindows?: readonly GateWindow[]; bias?: readonly BiasRow[]; decisions?: readonly DecisionLine[]; matched?: readonly MatchedPart[]; kitWindows?: readonly KitWindowsRecord[]; damageSides?: DamageSidesRecord } = {};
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
    // With a check traced for the team's combo windows (gatesview.ts gateWindowTrace; round 46), its windows too.
    const r = tryOf(() => logs.gateRows(curved, short, fx, { ...(readings ? { assume: readings } : {}), replay, ...(opts.traced ? { windows: true, traced: true } : {}) }) as { rows: GateRow[]; windows: GateWindow[] });
    if (r) out.gates = r.rows;
    if (r && opts.traced) out.gateWindows = r.windows;
  }
  // The totals' matched parts by logged event (onesided.ts matchedParts; round 64), from the same report as the bias.
  let matched: readonly MatchedPart[] | undefined;
  const biasRecord = (logs: any, engine: any, raw: GameData) => {
    if (typeof logs.operatorBias !== "function" || typeof logs.engineReport !== "function" || typeof logs.fixtureData !== "function") return undefined;
    return tryOf(() => {
      const data = typeof engine.withCurveReading === "function" ? engine.withCurveReading(logs.fixtureData(raw, fx), readings) : logs.fixtureData(raw, fx);
      const report = logs.engineReport(data, fx, check.replay, check.byHit, check.verdicts);
      if (typeof logs.matchedParts === "function") matched = tryOf(() => logs.matchedParts(report.totals.parts) as MatchedPart[]);
      const logged = report.totals.logged;
      const byHit = check.byHit as Map<unknown, { totalsCrit?: unknown }>;
      // A part carries its crit reading since round 44 (TotalPart.totalsCrit, three arguments); the fourth, the
      // reading by logged hit, is what an older commit's operatorBias reads instead.
      const bias = logs.operatorBias(data, fx, report.totals, (h: unknown) => byHit.get(h)?.totalsCrit) as Record<string, OperatorBias>;
      return Object.entries(bias).map(([operator, b]): BiasRow => ({ fx: short, operator, share: logged.damage ? (100 * (logged.perOperator[operator] ?? 0)) / logged.damage : 0, several: !!fx.severalTargets, ...b }));
    });
  };
  const bias = opts.bias ? biasRecord(opts.bias.logs, opts.bias.engine, opts.bias.data) : biasRecord(logs, engine, raw);
  if (bias) out.bias = bias;
  if (matched) out.matched = matched;
  // The replay's kit-buff windows (hitexport.ts kitWindowsRecords on the fixture's data; round 64, the
  // round-62-views-kit-checks report point 4: `hits --layers`' kit column replayed every fight it read).
  if (typeof logs.kitWindowsRecords === "function" && typeof logs.fixtureData === "function" && replay) {
    const r = tryOf(() => logs.kitWindowsRecords(logs.fixtureData(raw, fx), fx, replay) as KitWindowsRecord[]);
    if (r) out.kitWindows = r;
  }
  // Every kit buff's windows and the hits their damage decides (damageclock.ts damageSidesRecord on the views' data;
  // round 66, the backlog-after-round-64 point 2: `clock --by-damage` and `kit-lanes` replayed every fight they read).
  if (typeof logs.damageSidesRecord === "function" && typeof logs.fixtureData === "function" && check.replay) {
    const r = tryOf(() => {
      const data = typeof engine.withCurveReading === "function" ? engine.withCurveReading(logs.fixtureData(raw, fx), readings ?? {}) : logs.fixtureData(raw, fx);
      return logs.damageSidesRecord(data, fx, check.replay) as DamageSidesRecord;
    });
    if (r) out.damageSides = r;
  }
  // The replay's decision lines as `zmdlogs decisions` prints them (decisionsview.ts replayDecisions on the fixture's
  // data under the readings; round 60, the round-59-cooldowns report point 3: COOLDOWN over every log replayed every
  // log behind the lock right after a measure had).
  if (typeof logs.replayDecisions === "function" && typeof logs.fixtureData === "function" && replay) {
    const r = tryOf(() => {
      const data = typeof engine.withCurveReading === "function" ? engine.withCurveReading(logs.fixtureData(raw, fx), readings ?? {}) : logs.fixtureData(raw, fx);
      return (logs.replayDecisions(data, replay, fx) as DecisionLine[]).map((d): DecisionLine => ({ t: d.t, kind: d.kind, operator: d.operator, text: d.text, ...(d.detail !== undefined ? { detail: d.detail } : {}) }));
    });
    if (r) out.decisions = r;
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  const { devFixtures } = await import("@efsim/logs");
  const assume: Record<string, string> = {};
  const ids: string[] = [];
  let from: string | undefined;
  let sizes = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--sizes") sizes = true;
    else if (a === "--assume") {
      const [id, r] = (argv[++i] ?? "").split("=");
      if (!id || !r) throw new Error("--assume takes <id>=<reading>");
      assume[id] = r;
    } else if (a === "--kept-from") from = argv[++i];
    else ids.push(a);
  }
  const files = devFixtures(ids.length ? { ids } : {}).map((d) => d.file);
  const cache = from === undefined ? answerCache(ROOT, assume) : keptFromCache(from, assume);
  for (const view of RECORD_VIEWS) {
    const { kept } = keptRecords(view, files, assume, { cache });
    if (sizes) process.stdout.write(`${sizeLine(view, [...kept.values()].map((r) => Buffer.byteLength(JSON.stringify(r))))}\n`);
    else process.stdout.write(`${view}: ${kept.size} of ${files.length} development logs kept${from !== undefined ? ` at ${from}'s code` : ""}${cache ? "" : " (the answer cache is off)"}\n`);
  }
  // The unaided job's runs (round 68: measure --unaided), a job of their own beside the entry's records.
  const unaided = keptUnaided(files, assume, { cache }).kept;
  if (sizes) process.stdout.write(`${sizeLine("unaided (measure --unaided)", [...unaided.values()].map((r) => Buffer.byteLength(JSON.stringify(r))))}\n`);
  else process.stdout.write(`unaided (measure --unaided): ${unaided.size} of ${files.length} development logs kept${from !== undefined ? ` at ${from}'s code` : ""}\n`);
}
