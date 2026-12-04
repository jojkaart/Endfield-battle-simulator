// Round 25: the measure workers' answers kept by code, job, fixture and readings (scripts/answer-cache.ts), and a
// kit variant measured on the logs whose team has the kit (scripts/measure.ts kitReach, teamReaches).
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { ENGINE_ASSUMPTIONS, traceReadings } from "@efsim/engine";
import { readDevFixture, snapshotEntry } from "@efsim/logs";
import { answerCache, blobId, jobFormat, treeCodeKey, withWorkerBlob } from "../scripts/answer-cache.ts";
import { ANSWER_FORMAT, JOB_FORMATS, WORKER_BLOB } from "../scripts/measure-format.ts";
import { decidedIn, decidedReachLine, enemyMatches, enemyReach, kitReach, lastMovedLogs, LONG_WAIT_MS, namedLogs, narrowerLines, readingReachLine, readVariantLines, readVariants, smallMeasure, teamReaches } from "../scripts/measure.ts";

const dirs: string[] = [];
const temp = (tag: string) => {
  const d = mkdtempSync(join(tmpdir(), `answer-cache-${tag}-`));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** A tree with a package file and a fixture. */
function tree(code: string): string {
  const t = temp("tree");
  mkdirSync(join(t, "packages/x/src"), { recursive: true });
  mkdirSync(join(t, "fixtures"), { recursive: true });
  writeFileSync(join(t, "packages/x/src/a.ts"), code);
  writeFileSync(join(t, "fixtures/f.json"), '{"hits": []}\n');
  return t;
}

describe("the answer cache", () => {
  it("keys a tree by its packages' content, not by where it is", () => {
    const [a, b] = [tree("export const A = 1;\n"), tree("export const A = 1;\n")];
    expect(treeCodeKey(a)).toBe(treeCodeKey(b));
    writeFileSync(join(b, "packages/x/src/a.ts"), "export const A = 2;\n");
    expect(treeCodeKey(a)).not.toBe(treeCodeKey(b));
    // node_modules and dot folders aren't code.
    const c = tree("export const A = 1;\n");
    mkdirSync(join(c, "packages/x/node_modules"), { recursive: true });
    writeFileSync(join(c, "packages/x/node_modules/y.js"), "1");
    expect(treeCodeKey(c)).toBe(treeCodeKey(a));
  });

  it("returns a kept answer for the same code, job, fixture and readings only", () => {
    const dir = temp("cache");
    const t = tree("export const A = 1;\n");
    const job = { key: "f.json", what: "entry" };
    const cache = answerCache(t, {}, dir);
    expect(cache?.get(job)).toBeUndefined();
    cache?.put(job, { key: "f.json", entry: { x: { plain: 1 } }, seconds: 2 });
    expect(answerCache(t, {}, dir)?.get(job)).toEqual({ key: "f.json", entry: { x: { plain: 1 } }, seconds: 2 });
    // Another job's options, other readings, another fixture content: not that answer.
    const withHits: { key: string; what: string; hits: boolean } = { ...job, hits: true };
    expect(answerCache(t, {}, dir)?.get(withHits)).toBeUndefined();
    expect(answerCache(t, { "a-b": "c" }, dir)?.get(job)).toBeUndefined();
    const moved = tree("export const A = 1;\n");
    cpSync(join(t, "packages"), join(moved, "packages"), { recursive: true });
    writeFileSync(join(moved, "fixtures/f.json"), '{"hits": [1]}\n');
    expect(answerCache(moved, {}, dir)?.get(job)).toBeUndefined();
    // A job reading another folder's copy of the fixture (a log new since a --base commit) keys by that copy's content.
    expect(answerCache(moved, {}, dir)?.get({ ...job, fixtures: join(t, "fixtures") })).toBeDefined();
    // File names are hashes: a listing names no log.
    for (const code of readdirSync(dir)) expect(readdirSync(join(dir, code)).every((f) => /^[0-9a-f]{40}\.json$/.test(f))).toBe(true);
  });

  // Round 30 (round 29's own report point 1): the key reads the worker's answer format, not its text.
  it("knows the measure worker's text: a change to it decides ANSWER_FORMAT (scripts/measure-format.ts)", () => {
    const now = blobId(readFileSync(new URL("../scripts/measure-worker.ts", import.meta.url)));
    expect(
      now,
      `scripts/measure-worker.ts changed: bump ANSWER_FORMAT (now ${ANSWER_FORMAT}) in scripts/measure-format.ts if every kind's answer is computed differently (the verdicts, an extra's meaning); only one job kind's (${Object.entries(JOB_FORMATS).map(([k, v]) => `${k} ${v}`).join(", ")}): bump its JOB_FORMATS entry alone; a new describing extra or a comment needs no bump (kept answers lack it, as an older commit's code would: a new extra adds its name to measure-worker.ts WORKER_EXTRAS, so measure.ts predatesLines counts the kept answers without it). Then set WORKER_BLOB to "${now}": node scripts/answer-cache.ts --worker-blob --write.`,
    ).toBe(WORKER_BLOB);
  });

  // Round 44 (the round-42-tools report point 2): --worker-blob --write rewrites WORKER_BLOB's line alone.
  it("sets WORKER_BLOB's line alone (answer-cache.ts --worker-blob --write)", () => {
    const text = readFileSync(new URL("../scripts/measure-format.ts", import.meta.url), "utf8");
    const out = withWorkerBlob(text, "0".repeat(40));
    expect(out).toContain(`export const WORKER_BLOB = "${"0".repeat(40)}";`);
    expect(out.split("\n").filter((l, i) => l !== text.split("\n")[i])).toEqual([`export const WORKER_BLOB = "${"0".repeat(40)}";`]);
    expect(() => withWorkerBlob("export const ANSWER_FORMAT = 1;\n", "1".repeat(40))).toThrow(/WORKER_BLOB/);
  });

  // Round 33 (round 32's own report point 1): a kind's own format, so reworking one job kind keeps the others' answers.
  it("keys a job by its kind's own format: a kind at 1 keys as before, a bumped kind apart", () => {
    const dir = temp("formats");
    const t = tree("export const A = 1;\n");
    const job = { key: "f.json", what: "entry" };
    answerCache(t, {}, dir)?.put(job, { kept: true });
    expect(jobFormat("entry")).toBe(1);
    expect(jobFormat("no-such-kind")).toBe(1);
    expect(jobFormat("data-parts", { "data-parts": 2 })).toBe(2);
    // Every worker job kind is listed (a new kind gets its entry at 1).
    const kinds = /readonly what: ([^;]+);/.exec(readFileSync(new URL("../scripts/measure-worker.ts", import.meta.url), "utf8"))?.[1]?.match(/"[^"]+"/g)?.map((s) => s.slice(1, -1)) ?? [];
    expect(kinds.length).toBeGreaterThan(0);
    expect(kinds.filter((k) => !(k in JOB_FORMATS)), "a MeasureJob kind without its JOB_FORMATS entry").toEqual([]);
    expect(answerCache(t, {}, dir)?.get(job)).toEqual({ kept: true });
  });

  it("is off with EFSIM_NO_ANSWER_CACHE", () => {
    process.env["EFSIM_NO_ANSWER_CACHE"] = "1";
    try {
      expect(answerCache(tree("x"), {}, temp("off"))).toBeUndefined();
    } finally {
      delete process.env["EFSIM_NO_ANSWER_CACHE"];
    }
  });
});

// Round 30 (the round-31 Arcane report point 2): a variant of readings alone replays only the logs whose plain run read
// one of them (MeasureAnswer.read), the rest the plain tree's. Sound only if a reading never read changes nothing.
describe("a reading variant's logs", () => {
  it("a reading the plain run never read gives the very same entry (6339)", () => {
    const data = loadGameData();
    const fx = readDevFixture("6339");
    const read = new Set<string>();
    const plain = traceReadings((r) => read.add(r.id), () => snapshotEntry(data, fx, {}));
    expect(read.size).toBeGreaterThan(0);
    const unread = ENGINE_ASSUMPTIONS.find((a) => !read.has(a.id) && Object.keys(a.readings).some((r) => r !== a.default));
    expect(unread, "every engine assumption read in 6339: pick another log").toBeDefined();
    const a = unread as (typeof ENGINE_ASSUMPTIONS)[number];
    const other = Object.keys(a.readings).find((r) => r !== a.default) as string;
    const under = snapshotEntry(data, fx, { assume: { [a.id]: other } });
    expect({ counts: under.counts, totals: under.totals }).toEqual({ counts: plain.counts, totals: plain.totals });
  });

  it("says what it measured as counts and assumption ids", () => {
    expect(readingReachLine(["window-reaction"], 106, 5, 1, 0)).toBe("its readings (window-reaction) are read by the plain run of 5 of 106 log(s): measured on those (1 of them hold-outs, counted only), the other 101 the plain tree's (a reading never read runs the very same replay and check)");
  });

  // Round 34 (the round-36-error-kinds report point 1): a constant's variant on the logs with the decisions it guards.
  it("--only-decided: a log is measured where its plain run has such a line, or no record of it", () => {
    expect(decidedIn({ TAILKEPT: 2 }, { "TAILKEPT:fight-end": 2 }, ["TAILKEPT:rounds"])).toBe(false);
    expect(decidedIn({ TAILKEPT: 2 }, { "TAILKEPT:rounds": 1, "TAILKEPT:fight-end": 1 }, ["TAILKEPT:rounds"])).toBe(true);
    expect(decidedIn({ TAILKEPT: 2 }, undefined, ["TAILKEPT:rounds"])).toBe(true);
    expect(decidedIn({ SKIP: 1 }, {}, ["TAILKEPT"])).toBe(false);
    expect(decidedIn({ SKIP: 1 }, {}, ["TAILKEPT", "SKIP"])).toBe(true);
    expect(decidedReachLine(["TAILKEPT:rounds"], 129, 12, 2, 0)).toBe("--only-decided TAILKEPT:rounds: measured on the 12 of 129 log(s) whose plain run has such a decision line (2 of them hold-outs, counted only), the other 117 the plain tree's: the variant's code is assumed to act only through those decisions (a constant read elsewhere is under-measured)");
  });

  // Round 33 (the round-35-several-targets report point 1): every other reading of what the named logs' plain run read.
  it("--variants-read-by: a variant per other reading of each assumption read, from the run's own reading", () => {
    const known = [
      { id: "a-x", default: "one", readings: { one: "", two: "", three: "" } },
      { id: "b-y", default: "on", readings: { on: "", off: "" } },
      { id: "c-z", default: "p", readings: { p: "", q: "" } },
    ];
    const reads = new Map([["l1", ["b-y", "a-x"]], ["l2", ["a-x", "old-id"]]]);
    expect(readVariants(reads, { "b-y": "off" }, known)).toEqual({ ids: ["a-x", "b-y", "old-id"], variants: ["a-x=three", "a-x=two", "b-y=on"], unregistered: ["old-id"] });
    expect(readVariantLines([{ text: "a-x=two", moved: ["6339 better"] }, { text: "b-y=on", moved: [] }], ["6339"])).toEqual([
      "Readings read by 6339, each other reading against the plain tree (--variants-read-by; a reading kept by an argument a later change broke moves a log here):",
      "  a-x=two: 6339 better",
      "  b-y=on: moves none of them",
    ]);
    expect(namedLogs({ logs: ["a,b"], "variants-read-by": ["c"] })).toEqual(["a", "b", "c"]);
    expect(smallMeasure(["--variants-read-by", "6339,7b54"])).toContain("2 log(s)");
  });
});

describe("a kit variant's logs", () => {
  const diff = (...files: string[]) => files.map((f) => `diff --git a/${f} b/${f}\n--- a/${f}\n+++ b/${f}\n@@ -1 +1 @@\n-1\n+2\n`).join("");

  it("names the kits a diff of kit files edits, and nothing for a diff with any other file", () => {
    expect(kitReach(diff("packages/data/kits/operators/chr_0016_laevat.json"))).toEqual(["chr_0016_laevat"]);
    expect(kitReach(diff("packages/data/kits/equipment/wpn_sword_0022.json", "packages/data/kits/equipment/suit_criti01.json"))).toEqual(["suit_criti01", "wpn_sword_0022"]);
    expect(kitReach(diff("packages/data/kits/operators/chr_0016_laevat.json", "packages/engine/src/timeline/actions.ts"))).toBeNull();
    expect(kitReach("")).toBeNull();
  });

  it("finds a kit in the team by operator, weapon or gear set, as a whole name", () => {
    const fx = JSON.stringify({ team: [{ operator: "chr_0016_laevat", weapon: { id: "wpn_sword_0022" }, gear: [{ id: "item_equip_t4_suit_criti01_body_06" }] }], hits: [] });
    expect(teamReaches(fx, ["chr_0016_laevat"])).toBe(true);
    expect(teamReaches(fx, ["wpn_sword_0022"])).toBe(true);
    expect(teamReaches(fx, ["suit_criti01"])).toBe(true);
    expect(teamReaches(fx, ["suit_criti0"])).toBe(false);
    expect(teamReaches(fx, ["wpn_sword_002"])).toBe(false);
    expect(teamReaches(fx, ["chr_0003_endminf"])).toBe(false);
  });

  // Round 26 (backlog after round 25 point 11): a long queue offers the narrower form at queue time.
  it("offers the --logs form of a kit change's logs when the queue is long", () => {
    const logs = [
      { key: "pending/zmdlogs-aaaa11112222.json", text: JSON.stringify({ team: [{ operator: "chr_0016_laevat" }] }) },
      { key: "pending/zmdlogs-bbbb11112222.json", text: JSON.stringify({ team: [{ operator: "chr_0003_endminf" }] }) },
    ];
    const kit = diff("packages/data/kits/operators/chr_0016_laevat.json");
    expect(narrowerLines(LONG_WAIT_MS - 1, [], kit, logs)).toEqual([]);
    expect(narrowerLines(LONG_WAIT_MS, ["--logs", "aaaa"], kit, logs)).toEqual([]);
    const [line] = narrowerLines(LONG_WAIT_MS, [], kit, logs);
    expect(line).toContain("--logs aaaa`");
    expect(line).toContain("runs at once");
    expect(narrowerLines(LONG_WAIT_MS, [], diff("packages/engine/src/timeline/actions.ts"), logs)[0]).toContain("--changed placement");
    // Round 33 (the round-35-freezes report point 4): the logs this worktree's last measure moved, named.
    expect(narrowerLines(LONG_WAIT_MS, [], diff("packages/engine/src/timeline/actions.ts"), logs, ["aaaa", "bbbb"])[0]).toContain("`--logs aaaa,bbbb` (the logs this worktree's last measure moved");
    const scratchRoot = temp("moved");
    mkdirSync(join(scratchRoot, "2026-12-01T00-00-00"), { recursive: true });
    mkdirSync(join(scratchRoot, "2026-12-02T00-00-00"), { recursive: true });
    writeFileSync(join(scratchRoot, "2026-12-01T00-00-00/moved.json"), JSON.stringify({ moved: ["zmdlogs-1111aaaa.json"] }));
    writeFileSync(join(scratchRoot, "2026-12-02T00-00-00/moved.json"), JSON.stringify({ moved: [] }));
    expect(lastMovedLogs(scratchRoot)).toEqual(["1111"]);
  });

  // Round 31 (the round-32-stages report point 4): a stage or enemy change names its enemies' logs.
  it("offers the --enemy form of a change that names enemy ids", () => {
    const logs = [
      { key: "pending/zmdlogs-aaaa11112222.json", text: JSON.stringify({ team: [], enemy: { id: "eny_0090_wgabyss_hdg011" } }) },
      { key: "pending/zmdlogs-bbbb11112222.json", text: JSON.stringify({ team: [], enemy: { id: "eny_0129_slwood_hdg033" } }) },
      { key: "pending/zmdlogs-cccc11112222.json", text: JSON.stringify({ team: [], enemy: { id: "eny_0058_agdisk_hdg015" } }) },
    ];
    const stage = ["diff --git a/packages/data/src/stageRules.ts b/packages/data/src/stageRules.ts", "--- a/packages/data/src/stageRules.ts", "+++ b/packages/data/src/stageRules.ts", "@@ -1 +1,2 @@", " x", '+  "buff_eny_0129_slwood_numshield": 20, // eny_0090_wgabyss_hdg011'].join("\n");
    expect(enemyReach(stage)).toEqual(["eny_0090_wgabyss_hdg011", "eny_0129_slwood"]);
    expect(enemyMatches("eny_0129_slwood_hdg033", ["eny_0129_slwood"])).toBe(true);
    expect(enemyMatches("eny_0129_slwood_hdg033", ["hdg011"])).toBe(false);
    const [line] = narrowerLines(LONG_WAIT_MS, [], stage, logs);
    expect(line).toContain("--enemy eny_0090_wgabyss_hdg011 --enemy eny_0129_slwood");
    expect(line).toContain("--logs aaaa,bbbb");
    expect(narrowerLines(LONG_WAIT_MS, ["--enemy", "hdg011"], stage, logs)).toEqual([]);
  });
});
