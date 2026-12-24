// scripts/identity.ts' words (round 32, round 31's own report point 1): which part of the compiled data differs, and
// the readings both sides replay under. The hold-outs' side is tests/holdout-blindness.test.ts'.
import { describe, expect, it } from "vitest";
import { canonicalJson, comparable, dataPartsLine, engineSourcesLine, entryPart, firstDifference, parseReadings, reachPlan, smallIdentity, workerChecks, workerLines } from "../scripts/identity.ts";
import { JOB_KIND_SPECS, JOB_KINDS } from "../scripts/measure-jobs/context.ts";
import { PENDING_WRITERS } from "../scripts/snapshots.ts";
import { ImportGraph, treeAt } from "../scripts/test-inputs.ts";
import { diskCommit } from "./helpers/disk.ts";

describe("identity's data parts", () => {
  it("names the sections and, per kit, its fields, saying where only the notes moved", () => {
    const parts = [
      "game 1.7: skills",
      "game 1.7: kits.operators.chr_0027_tangtang.triggers",
      "game 1.7: kits.operators.chr_0027_tangtang.triggers sans notes",
      "game 1.7: kits.operators.chr_0040_sweetpie.buffs",
      "game 1.7: kits.equipment.wpn_x.note",
      "game 1.7: kits.equipment.wpn_x.note sans notes",
    ];
    expect(dataPartsLine([...parts, "game 1.6: kits.operators.chr_0027_tangtang.triggers", "game 1.6: kits.operators.chr_0027_tangtang.triggers sans notes"])).toBe("  data parts that differ: section game 1.7: skills; kits: chr_0027_tangtang (triggers; game 1.6, 1.7); chr_0040_sweetpie (buffs: notes only; game 1.7); wpn_x (note; game 1.7)");
    expect(dataPartsLine([])).toBeNull();
  });

  it("reads --assume's readings and refuses a malformed one", () => {
    expect(parseReadings(["a=x", "b=y"])).toEqual({ a: "x", b: "y" });
    expect(() => parseReadings(["a"])).toThrow(/<id>=<reading>/);
  });
});

// Round 42 (the backlog-after-round-40 point 5): "the same" names the engine sources whose pinned unit tests to run.
describe("identity's engine sources line", () => {
  it("names the changed engine files and the related tests' command, nothing when none changed", () => {
    expect(engineSourcesLine([])).toBeNull();
    expect(engineSourcesLine(["packages/engine/src/timeline/buffs.ts", "packages/engine/src/core.ts"])).toBe(
      "engine sources changed (2): unit tests pin event and state shapes identity doesn't hash; run node scripts/test-inputs.ts --related packages/engine/src/timeline/buffs.ts packages/engine/src/core.ts",
    );
  });
});

// Round 48 (the round-46-measure report point 2): a worker change's answers compared at both trees' workers.
describe("identity --worker", () => {
  it("checks every job kind, an entry and a placement with their rows too, the negative control on the verified logs", () => {
    const checks = workerChecks(["zmdlogs-a.json", "pending/zmdlogs-b.json"], (k) => !k.includes("/"));
    expect(new Set(checks.map((c) => c.kind))).toEqual(new Set(JOB_KINDS));
    // Round 62 (the backlog-after-round-60 point 2): the totals job against the entry job, with a copy of the tree as its variant.
    // Every kind's declared checks (measure-jobs/context.ts JOB_KIND_SPECS; round 70, the round-68-measure-lock report point 1).
    expect(checks.map((c) => c.label)).toEqual(JOB_KINDS.flatMap((k) => JOB_KIND_SPECS[k].checks.map((c) => c.label)));
    expect(checks.map((c) => c.label)).toContain("totals with --hits rows against entry with them");
    expect(checks.find((c) => c.label === "data")?.jobs).toEqual([{ key: "data", what: "data" }]);
    expect(checks.find((c) => c.label.startsWith("totals ("))?.baseJobs?.map((j) => j.what)).toEqual(["entry", "entry"]);
    expect(checks.find((c) => c.label === "negative control")?.jobs.map((j) => j.key)).toEqual(["zmdlogs-a.json"]);
    expect(checks.find((c) => c.label === "entry with --hits rows")?.jobs).toEqual([{ key: "zmdlogs-a.json", what: "entry", hits: true }, { key: "pending/zmdlogs-b.json", what: "entry", hits: true }]);
    // No verified log: no negative control check.
    expect(workerChecks(["pending/zmdlogs-b.json"], () => false).map((c) => c.label)).not.toContain("negative control");
  });

  it("compares answers without their time, an error by its first line", () => {
    expect(comparable({ key: "k", entry: { x: { plain: 1 } }, seconds: 3 })).toEqual({ key: "k", entry: { x: { plain: 1 } } });
    expect(comparable({ key: "k", error: "boom\n    at scratch/at/identity-base-1/x.ts:1" })).toEqual({ key: "k", error: "boom" });
  });

  it("names the first field that differs", () => {
    expect(firstDifference({ a: 1, b: { c: [1, 2] } }, { a: 1, b: { c: [1, 2] } })).toBeNull();
    expect(firstDifference({ a: 1, b: { c: [1, 2] } }, { a: 1, b: { c: [1, 3] } })).toBe("b.c[1]");
    expect(firstDifference({ a: 1 }, { a: 1, z: 2 })).toBe("z");
    expect(firstDifference([1], [1, 2])).toBe("[1]");
    expect(firstDifference(1, { a: 1 })).toBe("(the whole answer)");
  });

  it("says the same per check, or the logs that differ with their first differing field", () => {
    const same = new Map([["zmdlogs-a.json", { entry: 1 }]]);
    const r = workerLines("bb5fe81", [
      { label: "entry", before: same, after: new Map([["zmdlogs-a.json", { entry: 1 }]]) },
      { label: "identity", before: new Map([["zmdlogs-a.json", { hits: "x" }], ["zmdlogs-b.json", {}]]), after: new Map([["zmdlogs-a.json", { hits: "y" }]]) },
      { label: "data", before: new Map([["data", { d: 1 }]]), after: new Map([["data", { d: 1 }]]) },
    ]);
    expect(r.same).toBe(false);
    expect(r.lines.slice(1)).toEqual(["  entry: the same on 1 log(s)", "  identity: DIFFER on 2 of 2 log(s) (zmdlogs-a.json: hits; zmdlogs-b.json: only at bb5fe81)", "  data: the same on the compiled data"]);
    expect(workerLines("x", [{ label: "entry", before: same, after: same }]).same).toBe(true);
  });

  // Round 54 (the backlog-after-round-52 point 4): a field only the tree's answers add is a describing field, not a difference.
  it("says a field only the tree's answers add apart, the answers otherwise the same", () => {
    const fields: string[] = [];
    expect(firstDifference({ h: { a: 1 } }, { h: { a: 1, stills: 2 } }, "", fields)).toBeNull();
    expect(fields).toEqual(["h.stills"]);
    expect(firstDifference({ h: { a: 1, stills: 2 } }, { h: { a: 1 } }, "", [])).toBe("h.stills");
    const r = workerLines("x", [{ label: "entry", before: new Map([["zmdlogs-a.json", { holdsSig: { n: 1 } }]]), after: new Map([["zmdlogs-a.json", { holdsSig: { n: 1, stills: 0 } }]]) }]);
    expect(r.same).toBe(true);
    expect(r.lines[1]).toBe("  entry: the same on 1 log(s), but for field(s) only the tree's answers have: holdsSig.stills (a new describing field needs no format bump: scripts/measure-format.ts)");
  });
});

// Round 64 (the round-62-rules-lock report point 1): a change the log check doesn't read hashes no log; one that leaves
// the compiled data's inputs alone too hashes nothing.
describe("identity's reach before the queue", () => {
  const plain = { full: false, worker: false, kitReadings: false, data: false, replay: false, logSame: true, changed: 8, dataFiles: [] as string[] };
  it("hashes everything when asked (--full, --worker, --kit-readings) or when the log check reads a changed file", () => {
    for (const o of [{ full: true }, { worker: true }, { kitReadings: true }, { logSame: false }]) expect(reachPlan({ ...plain, ...o }).kind).toBe("full");
  });
  it("hashes only the compiled data when its inputs changed, nothing when they didn't", () => {
    const data = reachPlan({ ...plain, dataFiles: ["packages/data/src/compile.ts"] });
    expect(data.kind).toBe("data");
    expect(data.lines[0]).toMatch(/the replay can't move: 8 changed file\(s\), none of them read by the log check .*only the compiled data hashed \(1 of its inputs changed\), outside the lock; --full/);
    const none = reachPlan(plain);
    expect(none.kind).toBe("none");
    expect(none.lines[0]).toMatch(/the compiled data's inputs \(packages\/data, packages\/engine\/src, data, schemas\) are unchanged: nothing hashed can move/);
    // --replay alone: the data isn't asked for, so a data change hashes nothing either.
    expect(reachPlan({ ...plain, replay: true, dataFiles: ["packages/data/src/compile.ts"] }).kind).toBe("none");
  });
});

// Round 70 (the round-68-tests-reach report point 2): each log's snapshot entry, hashed whatever order a side built it
// in, is the part a proof of the move for snapshots:update rests on.
// Round 71 (the round-70-measure-records report point 1): a two-log --worker check waited 20 min in the lock.
describe("identity outside the lock (smallIdentity)", () => {
  it("takes --logs of at most SMALL_MEASURE_LOGS logs, --worker or not, never with --kit-readings or --full", () => {
    expect(smallIdentity(["--base", "x", "--worker", "--logs", "0eef,40d9"])).toBe("2 log(s) named with --logs (at most 3: measure.ts SMALL_MEASURE_LOGS), --worker");
    expect(smallIdentity(["--base", "x", "--logs=0eef"])).toMatch(/^1 log\(s\)/);
    expect(smallIdentity(["--base", "x", "--logs", "a,b,c,d"])).toBeNull();
    expect(smallIdentity(["--base", "x", "--worker"])).toBeNull();
    expect(smallIdentity(["--base", "x", "--logs", "a", "--kit-readings", "changed"])).toBeNull();
    expect(smallIdentity(["--base", "x", "--logs", "a", "--full"])).toBeNull();
  });
});

describe("identity's entry part", () => {
  it("hashes the entry by its content, not its keys' order, and names an error", () => {
    expect(canonicalJson({ b: [1, { d: null, c: 2 }], a: "x" })).toBe('{"a":"x","b":[1,{"c":2,"d":null}]}');
    const a = entryPart({ key: "k", entry: { chr_1: { plain: 3, mismatch: 1 }, totals: { all: -1.5 } }, seconds: 1 } as never);
    expect(entryPart({ key: "k", entry: { totals: { all: -1.5 }, chr_1: { mismatch: 1, plain: 3 } }, seconds: 2 } as never)).toBe(a);
    expect(entryPart({ key: "k", entry: { totals: { all: -1.4 }, chr_1: { mismatch: 1, plain: 3 } }, seconds: 2 } as never)).not.toBe(a);
    expect(entryPart({ key: "k", error: "boom\n  at x" })).toBe("threw boom");
    expect(entryPart({ key: "k", placement: "p", seconds: 1 })).toBe("absent");
  });

  // The proof holds for the entries identity hashed; the files around them must be the same at both sides. Every file
  // the pending step's closure reads outside packages/ is a writer or shapes no entry (a new one is classed here).
  it("needs every file that shapes the pending files beside the entries the same at both sides (PENDING_WRITERS)", () => {
    const notWriters: Readonly<Record<string, string>> = {
      "scripts/code-errors.ts": "accuracy.ts's error codes for its lines, not the files",
      "scripts/pending-costs.ts": "the shards' balance: which shard checks a log, not its entry",
      "scripts/usage.ts": "--help",
      "scripts/worktree-links.ts": "the packages' links (round 68's move: the case the proof is for)",
      "tests/setup-shared-data.ts": "the shared replays: the entries identity hashed",
      "vitest.config.ts": "the default suite's config",
      "vitest.logs.config.ts": "the logs suite's config",
      "vitest.shared.ts": "both configs' shared part",
    };
    const writer = (p: string) => PENDING_WRITERS.some((w) => (w.endsWith("*") ? p.startsWith(w.slice(0, -1)) : p === w));
    const closure = [...new ImportGraph(treeAt(diskCommit())).closure("tests/slow/logs-pending-1.test.ts", false)].filter((p) => !p.startsWith("packages/"));
    expect(closure.filter((p) => !writer(p) && !(p in notWriters)), "a file new in the pending step's closure: a PENDING_WRITERS pathspec (scripts/snapshots.ts) or a notWriters line here").toEqual([]);
    expect(Object.keys(notWriters).filter((p) => !closure.includes(p)), "a notWriters line for a file the closure no longer reads").toEqual([]);
  });
});
