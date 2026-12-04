// Measure's per-fight view records (round 44, the round-43-bias report point 2, the round-43-resources report point 3,
// the round-43-time-gates report point 3; scripts/measured-records.ts): the worker keeps them from the check it made
// anyway, and `zmdlogs resources`, `zmdlogs gates` and the bias probe read them instead of replaying. They are only
// worth reading if they are what the view would compute itself, and never a hold-out's.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as engine from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import * as logs from "@efsim/logs";
import { biasPct, gateRows, readDevFixture, resourceRecord, snapshotEntry } from "@efsim/logs";
import type { AnswerCache } from "../scripts/answer-cache.ts";
import { fixtureKey, keptLine, keptRecords, recordsOf, recordsWanted } from "../scripts/measured-records.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("measure's view records", () => {
  it("are what each view computes from its own replay (40d9: resources, gates' rows, the bias rows against the snapshot's keys)", () => {
    const fx = readDevFixture("40d9");
    const own = snapshotEntry(data, fx, {});
    const records = recordsOf({ logs, engine }, data, fx, own);
    const short = logs.shortId(fx.id);
    expect(records.resources).toEqual(resourceRecord(data, short, fx));
    // The view's rows come from a replay traced for the combo windows: the trace changes no row.
    expect(records.gates).toEqual(gateRows(data, short, fx, { windows: true }).rows);
    expect(records.gates?.length).toBeGreaterThan(0);
    // The bias rows are the snapshot's `bias operator <id>` keys before rounding.
    const keys = Object.entries(own.totals).filter(([k]) => k.startsWith("bias operator "));
    expect(keys.length).toBeGreaterThan(0);
    for (const [k, v] of keys) {
      const row = records.bias?.find((r) => `bias operator ${r.operator}` === k);
      expect(row, k).toBeDefined();
      expect(Math.round((biasPct(row?.all ?? { counted: 0, logged: 0, hits: 0 }) ?? NaN) * 10) / 10).toBe(v);
    }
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
  });
});
