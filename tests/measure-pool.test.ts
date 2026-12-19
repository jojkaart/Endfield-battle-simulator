// measure.ts pool with several jobs of one log (round 71, the round-70-tests-reach-lock report point 2): each answer
// goes to the cache and to `done` under the job its worker was given, never a job looked up by the log's key, which
// kept one kind's answer under another kind's cache key.
import { describe, expect, it } from "vitest";
import { pool } from "../scripts/measure.ts";
import type { MeasureJob } from "../scripts/measure-worker.ts";
import type { AnswerCache } from "../scripts/answer-cache.ts";

const WORKER = new URL("./helpers/echo-worker.ts", import.meta.url);

describe("pool", () => {
  it("answers two kinds of one log each by its own job, the cache's puts and the error answers too", async () => {
    const jobs: MeasureJob[] = ["a", "b", "fail-c"].flatMap((key): MeasureJob[] => [{ key, what: "identity" }, { key, what: "entry" }]);
    const puts: [string, unknown][] = [];
    const cache: AnswerCache = {
      get: (j) => (j.key === "b" && (j as MeasureJob).what === "identity" ? { key: "b", echoed: "identity (kept)" } : undefined),
      has: () => false,
      put: (j, a) => puts.push([`${(j as MeasureJob).what}:${j.key}`, (a as { echoed?: string }).echoed]),
      stats: { hits: 0, writes: 0 },
    };
    const seen: string[] = [];
    await pool("/nowhere", jobs, 3, (a, job) => {
      seen.push(`${job.what}:${job.key} → ${"error" in a ? a.error : (a as unknown as { echoed: string }).echoed}`);
    }, {}, cache, WORKER);
    expect(seen.sort()).toEqual([
      "entry:a → entry",
      "entry:b → entry",
      "entry:fail-c → failed entry",
      "identity:a → identity",
      "identity:b → identity (kept)",
      "identity:fail-c → failed identity",
    ]);
    // Each new answer kept under its own job; the kept one not again; an error never.
    expect(puts.sort()).toEqual([["entry:a", "entry"], ["entry:b", "entry"], ["identity:a", "identity"]]);
  });
});
