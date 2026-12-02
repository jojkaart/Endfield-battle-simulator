// Every reader of a fixture's stage factors takes packages/logs stage.ts stageFactorAt (round 31, the round-32-stages
// report point 1: the window test `t >= w.from && t < w.to` lived in five places, three of them on a ms, so the
// breaking hit's identity was lost before the test and a break phase's end changed six files). A static check, as
// tests/assumption-readers.test.ts does for the readings: no source outside stage.ts searches LogFixture.stageFactors
// itself (`.find(`, `.filter(`, `.some(`, a `for … of`); the fixture field's other readers (a count, a note) stay free.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = new URL("..", import.meta.url).pathname;
const sources = (dir: string) =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));

/** A window search over a fixture's stage factors: an array method on the field, or a loop over it. */
const WINDOW_SEARCH = /stageFactors(?:\s*\?\?\s*\[\])?\)?\??\.(?:find|findLast|filter|some|every|findIndex)\(|\bof\s+(?:\(?\s*)?[\w.?]*stageFactors\b/;

describe("stage factor readers", () => {
  it("search a fixture's stage factors only through stageFactorAt (packages/logs/src/stage.ts)", () => {
    const offenders = ["packages/engine/src", "packages/logs/src", "packages/cli/src", "packages/data/src", "scripts"]
      .flatMap(sources)
      .filter((f) => !f.endsWith("logs/src/stage.ts"))
      .flatMap((f) =>
        readFileSync(join(ROOT, f), "utf8")
          .split("\n")
          .map((line, i) => ({ i, line }))
          .filter(({ line }) => WINDOW_SEARCH.test(line) && !/^\s*(\/\/|\*)/.test(line))
          .map(({ i, line }) => `${f}:${i + 1}: ${line.trim().slice(0, 120)}`),
      );
    expect(offenders, "a stage factor's window tested outside stage.ts: call stageFactorAt(fx, hitOrMs) (a logged hit, so a break phase's breaking hit is inside it)").toEqual([]);
  });

  it("knows the forms it refuses", () => {
    for (const line of ["fx.stageFactors?.find((w) => t >= w.from)", "(fx.stageFactors ?? []).some((w) => w.to > t)", "for (const w of fx.stageFactors ?? [])"]) expect(WINDOW_SEARCH.test(line), line).toBe(true);
    for (const line of ["if (fx.stageFactors?.length) return", "stageFactorAt(fx, h)?.factor"]) expect(WINDOW_SEARCH.test(line), line).toBe(false);
  });
});
