// scripts/holdout-split.ts: a development log registered in the split's text without the file being read by anyone.
// Synthetic split texts only: the real fixtures/holdout/holdout.json is never read here.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addDevelopment, addHoldout, drawFiles, drawSplit, groupOfPending, holdoutCount, seedOf } from "../scripts/holdout-split.ts";
import { PyRandom, pythonSample } from "../scripts/pyrandom.ts";

const pretty = JSON.stringify({ development: ["zmdlogs-aaaa", "zmdlogs-cccc"], holdout: ["zmdlogs-hhhh", "zmdlogs-iiii"] }, null, 2) + "\n";
const oneLine = '{"development": ["zmdlogs-cccc", "zmdlogs-aaaa"], "holdout": ["zmdlogs-hhhh"]}\n';

describe("holdout-split add-development", () => {
  it("inserts in sorted position, in the list's own layout, and leaves the rest byte for byte", () => {
    const r = addDevelopment(pretty, "zmdlogs-bbbb");
    expect(r.added).toBe(true);
    expect(r.development).toBe(3);
    expect(r.text).toBe(JSON.stringify({ development: ["zmdlogs-aaaa", "zmdlogs-bbbb", "zmdlogs-cccc"], holdout: ["zmdlogs-hhhh", "zmdlogs-iiii"] }, null, 2) + "\n");
    expect(r.holdoutOnChangedLine).toBe(false);
    expect(addDevelopment(pretty, "zmdlogs-dddd").text).toContain('"zmdlogs-cccc",\n    "zmdlogs-dddd"\n  ]');
  });

  it("appends to an unsorted list and warns when a changed line holds a hold-out id", () => {
    const r = addDevelopment(oneLine, "zmdlogs-bbbb");
    expect(r.text).toBe('{"development": ["zmdlogs-cccc", "zmdlogs-aaaa", "zmdlogs-bbbb"], "holdout": ["zmdlogs-hhhh"]}\n');
    expect(r.holdoutOnChangedLine).toBe(true);
  });

  it("fills an empty list, keeps a registered id, refuses a hold-out", () => {
    expect(addDevelopment('{ "development": [], "holdout": ["zmdlogs-hhhh"] }', "zmdlogs-aaaa").text).toBe('{ "development": ["zmdlogs-aaaa"], "holdout": ["zmdlogs-hhhh"] }');
    expect(addDevelopment(pretty, "zmdlogs-aaaa")).toMatchObject({ added: false, text: pretty });
    expect(() => addDevelopment(pretty, "zmdlogs-hhhh")).toThrow(/hold-out list/);
  });

  it("names a pending log's group", () => {
    expect(groupOfPending(pretty, "zmdlogs-aaaa")).toBe("development");
    expect(groupOfPending(pretty, "zmdlogs-zzzz")).toBe("earlier pending");
    expect(() => groupOfPending(pretty, "zmdlogs-iiii")).toThrow(/hold-out/);
  });
});
describe("draw's --seed (the batch-6-mimino report point 6)", () => {
  it("takes a whole number or the date CLAUDE.md names, a date as its digits", () => {
    expect(seedOf("20261218")).toEqual({ seed: 20261218 });
    expect(seedOf("2026-12-18")).toEqual({ seed: 20261218, from: "2026-12-18" });
    for (const bad of [undefined, "", "2026-12", "-3", "1.5", "18.12.2026"]) expect(() => seedOf(bad)).toThrow(/--seed <n> or --seed <YYYY-MM-DD>/);
  });
});

describe("scripts/pyrandom.ts: CPython's random.seed(int) and random.sample (round 27)", () => {
  // Vectors from CPython 3.13: random.seed(s); random.sample(list(range(n)), k).
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  it("draws what Python draws, the pool and the set algorithms and a seed over 32 bits", () => {
    expect(pythonSample(20261201, range(25), 8)).toEqual([4, 7, 24, 23, 6, 5, 2, 18]);
    expect(pythonSample(20261113, range(6), 2)).toEqual([1, 0]);
    expect(pythonSample(20261115, range(10), 3)).toEqual([4, 0, 7]);
    expect(pythonSample(2 ** 40 + 5, range(30), 10)).toEqual([16, 29, 8, 21, 0, 28, 1, 5, 2, 4]);
    expect(pythonSample(5, range(50), 3)).toEqual([39, 16, 47]);
    expect(pythonSample(20261201, range(40), 4)).toEqual([9, 15, 14, 12]);
    const r = new PyRandom(42);
    expect([r.uint32(), r.uint32(), r.uint32()]).toEqual([2746317213, 478163327, 107420369]);
  });
});

describe("holdout-split draw (round 27, the 1.7 log refresh report point 2)", () => {
  const ids = Array.from({ length: 7 }, (_, i) => `zmdlogs-${(0xa0 + i).toString(16)}00`);

  it("draws a third, rounded, by Python's sample over the sorted ids, and extends both lists in their layout", () => {
    expect([3, 6, 7, 25].map(holdoutCount)).toEqual([1, 2, 2, 8]);
    const r = drawSplit(pretty, [...ids].reverse(), 20261201);
    const sorted = [...ids].sort();
    expect(r.holdout).toEqual(sorted.filter((id) => pythonSample(20261201, sorted, 2).includes(id)));
    expect(r.development.length).toBe(5);
    const split = JSON.parse(r.text) as { development: string[]; holdout: string[] };
    expect(split.holdout).toEqual(["zmdlogs-hhhh", "zmdlogs-iiii", ...r.holdout].sort());
    expect(split.development).toEqual(["zmdlogs-aaaa", "zmdlogs-cccc", ...r.development].sort());
    expect(() => drawSplit(pretty, ["zmdlogs-aaaa"], 1)).toThrow(/in the split already/);
    expect(() => addHoldout(pretty, "zmdlogs-hhhh")).toThrow(/in the split already/);
  });

  it("moves the drawn files to fixtures/holdout/, the rest to fixtures/pending/, and returns counts only", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-draw-"));
    try {
      for (const d of ["fixtures/pending", "fixtures/holdout"]) mkdirSync(join(root, d), { recursive: true });
      writeFileSync(join(root, "fixtures/holdout/holdout.json"), pretty);
      ids.forEach((id, i) => writeFileSync(join(root, i % 2 ? "fixtures" : "fixtures/pending", `${id}.json`), "{}\n"));
      expect(drawFiles(ids, 7, { root, dryRun: true })).toEqual({ holdout: 2, development: 5, moved: 0 });
      expect(readFileSync(join(root, "fixtures/holdout/holdout.json"), "utf8")).toBe(pretty);
      const r = drawFiles(ids, 7, { root });
      expect(Object.keys(r).sort()).toEqual(["development", "holdout", "moved"]);
      expect(r.holdout + r.development).toBe(7);
      const split = JSON.parse(readFileSync(join(root, "fixtures/holdout/holdout.json"), "utf8")) as { development: string[]; holdout: string[] };
      for (const id of ids) {
        const inHoldout = split.holdout.includes(id);
        expect(existsSync(join(root, "fixtures/holdout", `${id}.json`))).toBe(inHoldout);
        expect(existsSync(join(root, "fixtures/pending", `${id}.json`))).toBe(!inHoldout);
        expect(existsSync(join(root, "fixtures", `${id}.json`))).toBe(false);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
