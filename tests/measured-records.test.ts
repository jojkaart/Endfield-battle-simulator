// Measure's per-fight view records (round 44, the round-43-bias report point 2, the round-43-resources report point 3,
// the round-43-time-gates report point 3; scripts/measured-records.ts): the worker keeps them from the check it made
// anyway, and `zmdlogs resources`, `zmdlogs gates` and the bias probe read them instead of replaying. They are only
// worth reading if they are what the view would compute itself, and never a hold-out's.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as engine from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import * as logs from "@efsim/logs";
import { biasPct, composeCheck, entryOfCheck, gateRows, gateWindowTrace, keptElsewhere, keptElsewhereHint, keptFromCache, readDevFixture, resourceRecord, snapshotEntry, type BuffReplay, type DecisionLine } from "@efsim/logs";
import { withCurveReading } from "@efsim/engine";
import { commitBlobs, type AnswerCache } from "../scripts/answer-cache.ts";
import { fixtureKey, keptLine, keptRecords, RECORD_BYTES_BUDGET, recordsOf, recordsWanted, sizeLine } from "../scripts/measured-records.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("measure's view records", () => {
  it("are what each view computes from its own replay (40d9: resources, gates' rows, the bias rows against the snapshot's keys)", () => {
    const fx = readDevFixture("40d9");
    const own = snapshotEntry(data, fx, {});
    // Round 60 (the backlog-after-round-58 point 2): the entry is entryOfCheck over composeCheck's check, so a check made
    // once (memoised, or another tree's) gives the same entry.
    const again = entryOfCheck(data, fx, composeCheck(logs.fixtureData(data, fx), fx));
    expect(again.entry).toEqual(own.entry);
    expect(again.leftOut).toEqual(own.leftOut);
    const records = recordsOf({ logs, engine }, data, fx, own);
    const short = logs.shortId(fx.id);
    expect(records.resources).toEqual(resourceRecord(data, short, fx));
    // The view's rows come from a replay traced for the combo windows: the trace changes no row.
    expect(records.gates).toEqual(gateRows(data, short, fx, { windows: true }).rows);
    expect(records.gates?.length).toBeGreaterThan(0);
    // Round 60 (the round-59-cooldowns report point 3): the decision lines as `zmdlogs decisions` makes them.
    const plain = withCurveReading(logs.fixtureData(data, fx), {});
    expect(records.decisions).toEqual(logs.replayDecisions(plain, logs.logBuffReplay(plain, fx).replay, fx).map((d: DecisionLine) => ({ ...d })));
    expect(records.decisions?.length).toBeGreaterThan(0);
    // The bias rows are the snapshot's `bias operator <id>` keys before rounding.
    const keys = Object.entries(own.totals).filter(([k]) => k.startsWith("bias operator "));
    expect(keys.length).toBeGreaterThan(0);
    for (const [k, v] of keys) {
      const row = records.bias?.find((r) => `bias operator ${r.operator}` === k);
      expect(row, k).toBeDefined();
      expect(Math.round((biasPct(row?.all ?? { counted: 0, logged: 0, hits: 0 }) ?? NaN) * 10) / 10).toBe(v);
    }
    // Round 64 (the round-62-views-kit-checks report point 2): the totals' matched parts by logged event, the engine
    // report's own (totals --all --by event's counted − logged error).
    const report = logs.engineReport(logs.fixtureData(data, fx), fx, own.replay, own.byHit, own.verdicts);
    expect(records.matched).toEqual(logs.matchedParts(report.totals.parts));
    expect(records.matched?.length).toBeGreaterThan(0);
    // Round 64 (the round-62-views-kit-checks report point 4): the kit-buff windows, read back as the replay's own
    // (hits --layers' kit column takes them for a replay).
    const replay = (own.replay as { replay: BuffReplay }).replay;
    expect(records.kitWindows).toEqual(logs.kitWindowsRecords(logs.fixtureData(data, fx), fx, replay));
    expect(records.kitWindows?.length).toBeGreaterThan(0);
    // Round 66 (the backlog-after-round-64 point 2): the damage sides, the views' data's own (zmdlogs.ts's curve).
    expect(records.damageSides).toEqual(logs.damageSidesRecord(withCurveReading(logs.fixtureData(data, fx), {}), fx, own.replay));
    expect(records.damageSides?.sides.length).toBeGreaterThan(0);
    for (const k of records.kitWindows ?? []) expect(logs.keptKitWindows(records.kitWindows ?? [], k.buff, k.operator).map((w: { start: number; end: number }) => [w.start, w.end]), `${k.buff} at ${k.operator}`).toEqual(replay.kitWindows(k.buff, k.operator).map((w) => [Math.round(w.start), Number.isFinite(w.end) ? Math.round(w.end) : Infinity]));
  });

  // Round 46 (the round-44-tools report point 2): the worker's check traces the team's combo windows (gateWindowTrace),
  // so the gates view's windows are kept too, the same as its own traced replay's, and the entry unchanged.
  it("keep the combo windows from a check traced for them, the entry as the plain check's (40d9)", () => {
    const fx = readDevFixture("40d9");
    const plain = snapshotEntry(data, fx, {});
    const traced = snapshotEntry(data, fx, { trace: gateWindowTrace(fx) });
    expect(traced.entry).toEqual(plain.entry);
    const short = logs.shortId(fx.id);
    const records = recordsOf({ logs, engine }, data, fx, traced, undefined, { traced: true });
    const view = gateRows(data, short, fx, { windows: true });
    expect(records.gateWindows).toEqual(view.windows);
    expect(records.gateWindows?.length).toBeGreaterThan(0);
    expect(records.gates).toEqual(view.rows);
    expect(recordsOf({ logs, engine }, data, fx, plain).gateWindows).toBeUndefined();
  });

  it("are kept for a development log only, never a hold-out's (the worker's recordsWanted)", () => {
    const split = new Set(["zmdlogs-feedfacecafe"]);
    expect(recordsWanted("pending/zmdlogs-0123456789ab.json", split)).toBe(true);
    expect(recordsWanted("zmdlogs-0123456789ab.json", split)).toBe(true);
    expect(recordsWanted("holdout/zmdlogs-0123456789ab.json", split)).toBe(false);
    expect(recordsWanted("pending/zmdlogs-feedfacecafe.json", split)).toBe(false);
    expect(recordsWanted("pending/zmdlogs-0123456789ab.json", null)).toBe(false);
  });

  it("are read from the answer cache's entry answers by fixture key, the rest named missing, a hold-out refused", () => {
    const asked: string[] = [];
    const cache: AnswerCache = {
      stats: { hits: 0, writes: 0 },
      has: () => false,
      put: () => undefined,
      get: (job) => {
        asked.push(`${job.what} ${job.key}`);
        return job.key === "pending/zmdlogs-aaaa.json" ? { key: job.key, records: { resources: { log: "aaaa" } } } : job.key === "pending/zmdlogs-bbbb.json" ? { key: job.key, entry: {} } : undefined;
      },
    };
    const f = (k: string) => join(ROOT, "fixtures", k);
    expect(fixtureKey(f("pending/zmdlogs-aaaa.json"))).toBe("pending/zmdlogs-aaaa.json");
    const { kept, missing } = keptRecords("resources", [f("pending/zmdlogs-aaaa.json"), f("pending/zmdlogs-bbbb.json"), f("zmdlogs-cccc.json")], {}, { cache });
    expect([...kept]).toEqual([[f("pending/zmdlogs-aaaa.json"), { log: "aaaa" }]]);
    expect(missing).toEqual([f("pending/zmdlogs-bbbb.json"), f("zmdlogs-cccc.json")]);
    expect(asked).toEqual(["entry pending/zmdlogs-aaaa.json", "entry pending/zmdlogs-bbbb.json", "entry zmdlogs-cccc.json"]);
    // Another view's records aren't these; no cache: every file replayed.
    expect(keptRecords("gates", [f("pending/zmdlogs-aaaa.json")], {}, { cache }).kept.size).toBe(0);
    expect(keptRecords("resources", [f("pending/zmdlogs-aaaa.json")], {}, { cache: undefined }).missing).toHaveLength(1);
    // A hold-out is never asked for (devFixtures lists none; this refuses one anyway, naming no log).
    expect(() => keptRecords("resources", [f("holdout/zmdlogs-feedfacecafe.json")], {}, { cache })).toThrow(/^measured records: a hold-out log asked for/);
    expect(asked).toHaveLength(4);
    expect(keptLine("resources", 2, 2)).toMatch(/every log's records \(2\)/);
    expect(keptLine("resources", 0, 3)).toMatch(/0 of 3 .* 3 replayed .*npm run measure/);
    expect(keptLine("gates", 2, 3, "85b8119")).toMatch(/at 85b8119's code \(--kept-from\), 2 of 3 logs; 1 left out, .*--at 85b8119.*; nothing replayed$/);
    // Round 60 (the round-59-combo-windows report point 7): an --all selection says what it left out.
    expect(keptLine("gates", 31, 31, undefined, { severalLeftOut: 5 })).toMatch(/every log's records \(31 \(--all: the verified and pending logs; the 5 several-targets log\(s\) left out\)\)/);
    expect(keptLine("gates", 31, 31, undefined, { severalLeftOut: 0 })).not.toMatch(/several-targets/);
    // Round 68 (the backlog-after-round-66 point 5): a view that leaves the rest out says so, not "replayed".
    expect(keptLine("matched", 2, 3, undefined, undefined, "left out")).toMatch(/2 of 3 logs' records from measure's kept answers .*; 1 left out, not measured at this code .*; nothing replayed$/);
    expect(keptLine("matched", 2, 3, undefined, undefined, "left out")).not.toMatch(/replayed \(/);
  });

  // Round 68 (the round-66-log-views report point 2): a kind's size a log, its median against the budget.
  it("say each kind's size a log (measured-records.ts --sizes), a median over RECORD_BYTES_BUDGET flagged", () => {
    expect(sizeLine("gates", [])).toBe("gates: none kept");
    expect(sizeLine("gates", [1000, 3000, 250_000])).toBe("gates: 3 log(s), median 3.0 KB, largest 250.0 KB a log");
    expect(sizeLine("damageSides", [RECORD_BYTES_BUDGET + 1, RECORD_BYTES_BUDGET + 2])).toMatch(/its median over RECORD_BYTES_BUDGET, 100\.0 KB: frames not ms/);
  });

  // Round 68 (the backlog-after-round-66 point 5): the kinds' one declaration, each with its record module.
  it("declare each kind once with its record module (RECORD_VIEW_MODULES), the CLI's --kept-from note reading it", () => {
    expect(logs.RECORD_VIEWS).toEqual(Object.keys(logs.RECORD_VIEW_MODULES));
    for (const [view, file] of Object.entries(logs.RECORD_VIEW_MODULES)) expect(existsSync(join(ROOT, file)), `${view}: ${file}`).toBe(true);
    const cli = readFileSync(join(ROOT, "packages/cli/src/measured.ts"), "utf8");
    expect(cli).toMatch(/const RECORD_MODULES: Readonly<Record<MeasuredView, string>> = RECORD_VIEW_MODULES;/);
    expect(cli.match(/packages\/logs\/src\/\w+view\.ts/g) ?? []).toEqual([]);
  });

  // Round 50 (the round-48-views-and-records report point 3): `zmdlogs list --costs`, a unit test's cheap fixture.
  it("give a log's replay seconds from the first code that kept its entry answer (keptReplaySeconds), a hold-out refused", () => {
    const answers = (kept: Record<string, number>): AnswerCache => ({ stats: { hits: 0, writes: 0 }, has: () => false, put: () => undefined, get: (job) => (job.what === "entry" && job.key in kept ? { seconds: kept[job.key] } : undefined) });
    const f = (k: string) => join(ROOT, "fixtures", k);
    const caches = [["this tree", answers({ "pending/zmdlogs-aaaa.json": 2.5 })], ["HEAD", undefined], ["main", answers({ "pending/zmdlogs-aaaa.json": 9, "zmdlogs-bbbb.json": 6 })]] as const;
    const costs = logs.keptReplaySeconds([f("pending/zmdlogs-aaaa.json"), f("zmdlogs-bbbb.json"), f("zmdlogs-cccc.json")], {}, { caches });
    expect([...costs]).toEqual([
      [f("pending/zmdlogs-aaaa.json"), { seconds: 2.5, at: "this tree" }],
      [f("zmdlogs-bbbb.json"), { seconds: 6, at: "main" }],
    ]);
    expect(() => logs.keptReplaySeconds([f("holdout/zmdlogs-feedfacecafe.json")], {}, { caches })).toThrow(/^replay costs: a hold-out log asked for/);
  });

  // Round 71 (the round-70-measure-records report point 6): the unaided job's kept seconds (`list --costs --unaided`).
  it("give a log's unaided run seconds from the plain unaided job's kept answer (keptReplaySeconds job: unaided)", () => {
    const answers: AnswerCache = { stats: { hits: 0, writes: 0 }, has: () => false, put: () => undefined, get: (job) => (job.key === "zmdlogs-aaaa.json" ? { seconds: job.what === "unaided" && !("holds" in job) && !("strict" in job) ? 7 : 3 } : undefined) };
    const file = join(ROOT, "fixtures", "zmdlogs-aaaa.json");
    expect(logs.keptReplaySeconds([file], {}, { caches: [["this tree", answers]], job: "unaided" }).get(file)).toEqual({ seconds: 7, at: "this tree" });
    expect(logs.keptReplaySeconds([file], {}, { caches: [["this tree", answers]] }).get(file)).toEqual({ seconds: 3, at: "this tree" });
  });

  // Round 46 (the round-45-time-gates report point 1): another commit's kept records, keyed from git alone the way a
  // measure --at <ref> keyed them (the commit's code key and its fixtures' content).
  it("are read at another commit's code with `from` (its code key and its fixtures' blobs)", () => {
    const dir = mkdtempSync(join(tmpdir(), "kept-from-"));
    const was = process.env["EFSIM_CACHE_DIR"];
    process.env["EFSIM_CACHE_DIR"] = dir;
    try {
      const [key] = [...commitBlobs("HEAD", ["fixtures/pending"]).keys()].map((k) => k.replace(/^fixtures\//, ""));
      const f = join(ROOT, "fixtures", key as string);
      expect(keptRecords("resources", [f], {}, { from: "HEAD" }).missing).toEqual([f]);
      // What a measure --at HEAD would have kept: the answer under HEAD's code key and the fixture's content there.
      keptFromCache("HEAD", {})?.put({ key: key as string, what: "entry" }, { key, records: { resources: { log: "kept" } } });
      expect([...keptRecords("resources", [f], {}, { from: "HEAD" }).kept.values()]).toEqual([{ log: "kept" }]);
      expect(keptRecords("resources", [f], { "a-b": "c" }, { from: "HEAD" }).kept.size).toBe(0);
      // Round 60 (the round-58-records-views report point 1): the newest commit whose code kept them, named for a view
      // at a later tree.
      const at = keptElsewhere("resources", [f], {});
      expect(at).toMatchObject({ back: 0, kept: 1 });
      expect(keptElsewhereHint("resources", at, 1)).toMatch(/^resources: measure kept 1 of these 1 logs' records at [0-9a-f]{9} \(HEAD, .*\): --kept-from [0-9a-f]{9} reads them, nothing replayed/);
      expect(keptElsewhere("gates", [f], {})).toBeNull();
      expect(keptElsewhereHint("gates", null, 1)).toBe("");
    } finally {
      if (was === undefined) delete process.env["EFSIM_CACHE_DIR"];
      else process.env["EFSIM_CACHE_DIR"] = was;
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
