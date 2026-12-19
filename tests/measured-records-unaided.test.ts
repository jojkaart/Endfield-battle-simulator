// The unaided simulation's kept runs (round 68, the round-67-teammates report point 3: a round's unaided numbers before
// and after were two locked `zmdlogs unaided --all` runs, again after each merge of main): measure's "unaided" job
// (scripts/measure-jobs/unaided.ts) keeps each development log's run, `zmdlogs unaided --kept-from` reads it
// (packages/logs measuredrecords.ts keptUnaided). Worth reading only if it is the view's own run, never a hold-out's.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as engine from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import * as logs from "@efsim/logs";
import { keptUnaided, keptUnaidedLine, readDevFixture, unaidedJobOf, unaidedRun, type UnaidedRun } from "@efsim/logs";
import { withCurveReading } from "@efsim/engine";
import type { AnswerCache, CacheableJob } from "../scripts/answer-cache.ts";
import { fixtureKey } from "../scripts/measured-records.ts";
import { unaidedMeasureLines, type UnaidedSummed } from "../scripts/measure.ts";
import { unaidedJob, unaidedJobs } from "../scripts/measure-jobs/unaided.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

/** A cache of a test's own: jobs by their JSON. */
function memoryCache(): AnswerCache {
  const m = new Map<string, unknown>();
  const k = (j: CacheableJob) => JSON.stringify(j);
  return { stats: { hits: 0, writes: 0 }, get: (j) => m.get(k(j)), has: (j) => m.has(k(j)), put: (j, a) => void m.set(k(j), a) };
}

describe("the unaided job", () => {
  it("answers the run `zmdlogs unaided` makes (40d9), its landings left out, and refuses a hold-out's key", () => {
    const d = logs.devFixtures({ ids: ["40d9"] })[0];
    if (!d) throw new Error("40d9");
    const fx = readDevFixture("40d9");
    const jobs = unaidedJobs({ tree: ROOT, logs, engine, dataPkg: undefined, data, under: undefined });
    const key = fixtureKey(d.file);
    const a = jobs.answer(fx, unaidedJob(key));
    const own = unaidedRun(withCurveReading(data, {}), d.short, fx, { topUp: true, holds: "pauses" });
    const { landings: _l, ...plain } = own;
    expect(JSON.parse(JSON.stringify(a.unaided))).toEqual(JSON.parse(JSON.stringify(plain)));
    expect(a.key).toBe(key);
    expect(() => jobs.answer(fx, unaidedJob("holdout/zmdlogs-000000000000.json"))).toThrow(/development log only/);
  });

  it("keys the view's options: the defaults carry none, --holds and --strict apart", () => {
    expect(unaidedJobOf("a.json")).toEqual({ key: "a.json", what: "unaided" });
    expect(unaidedJobOf("a.json", { holds: "pauses", strict: false })).toEqual({ key: "a.json", what: "unaided" });
    expect(unaidedJobOf("a.json", { holds: "hidden", strict: true })).toEqual({ key: "a.json", what: "unaided", holds: "hidden", strict: true });
  });
});

describe("the kept unaided runs", () => {
  const file = join(ROOT, "fixtures/pending/zmdlogs-aaaaaaaaaaaa.json");
  const run = { log: "aaaa", several: false, simulated: { total: 90 }, logged: { total: 100 } } as unknown as UnaidedRun;

  it("are read by the view's job and options, a log without one missing, a hold-out refused", () => {
    const cache = memoryCache();
    cache.put(unaidedJobOf(fixtureKey(file)), { key: fixtureKey(file), unaided: run });
    const other = join(ROOT, "fixtures/pending/zmdlogs-bbbbbbbbbbbb.json");
    const got = keptUnaided([file, other], {}, { cache });
    expect([...got.kept]).toEqual([[file, run]]);
    expect(got.missing).toEqual([other]);
    // --strict is another job: nothing kept for it.
    expect(keptUnaided([file], {}, { cache, strict: true }).kept.size).toBe(0);
    expect(() => keptUnaided([join(ROOT, "fixtures/holdout/zmdlogs-cccccccccccc.json")], {}, { cache })).toThrow(/a hold-out log asked for/);
    expect(keptUnaidedLine(1, 2, "abc123")).toMatch(/kept at abc123's code \(--kept-from\), 1 of 2 logs; 1 left out.*measure -- --at abc123 --unaided.*nothing replayed/);
    expect(keptUnaidedLine(2, 2)).toMatch(/2 of 2 logs' runs from measure's kept answers/);
  });

  it("give measure --unaided's lines: each side's mean over one-target fights, and the change on the fights both have", () => {
    const r = (sim: number, several = false): UnaidedSummed => ({ several, team: [], simulated: { total: sim, perOperator: {}, perKind: {} }, logged: { total: 100, perOperator: {}, perKind: {} } });
    const code = new Map([["a.json", r(80)], ["b.json", r(120)], ["m.json", r(10, true)]]);
    const base = new Map([["a.json", r(70)], ["b.json", r(90)]]);
    const lines = unaidedMeasureLines([{ label: "the code", runs: code, ref: "abc", against: "base x" }, { label: "base x", runs: base }]);
    expect(lines[1]).toMatch(/the code: 2 fights against one target \(1 several-targets left out\).*mean \+0\.0%, mean \|·\| 20\.0%; `zmdlogs unaided --all --kept-from abc`/);
    expect(lines[2]).toMatch(/base x: 2 fights.*mean −20\.0%, mean \|·\| 20\.0%$/);
    expect(lines[3]).toBe("  the code against base x, the 2 fights against one target both have: mean −20.0% → +0.0%, mean |·| 20.0% → 20.0%");
    expect(lines[4]).toBe("    2 fight(s) moved: b −10.0% → +20.0%, a −30.0% → −20.0%");
  });
});
