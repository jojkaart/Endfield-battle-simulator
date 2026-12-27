// Round 25: the measure workers' answers kept by code, job, fixture and readings (scripts/answer-cache.ts), and a
// kit variant measured on the logs whose team has the kit (scripts/measure.ts kitReach, teamReaches).
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGameData } from "@efsim/data";
import { ENGINE_ASSUMPTIONS, traceReadings } from "@efsim/engine";
import { readDevFixture, snapshotEntry } from "@efsim/logs";
import { answerCache, commitCodeKey, commitLogKeys, decisionLine, keptCountLine, jobFormat, KEY_LEFT_OUT, listedNotFetched, readOnDisk, snapshotsAgainstKept, staleWorkerFiles, treeCodeKey, withWorkerBlobs, workerBlobsNow } from "../scripts/answer-cache.ts";
import { pinsKey } from "../packages/data/src/versions.ts";
import { patternsOf, SUBMODULES } from "../scripts/fetch-data.ts";
import { JOB_FORMATS, WORKER_FILES } from "../scripts/measure-format.ts";
import { JOB_KIND_SPECS, JOB_KINDS } from "../scripts/measure-jobs/context.ts";
import { unaidedJob } from "../scripts/measure-jobs/unaided.ts";
import { cleanTree } from "../scripts/premerge.ts";
import { ImportGraph, inputKeys, treeAt } from "../scripts/test-inputs.ts";
import { codeLines } from "./helpers/code-text.ts";
import { diskCommit } from "./helpers/disk.ts";
import * as measuredRecords from "../packages/logs/src/measuredrecords.ts";
import { lastMovedLogs, LONG_WAIT_MS, narrowerLines, smallMeasure } from "../scripts/measure-queue.ts";
import { costLine, decidedIn, decidedReachLine, enemyMatches, enemyReach, kitBaseEligible, kitReach, kitReachKeys, kitReachLine, kitReachOfFiles, namedLogs, readingReachLine, readVariantLines, readVariants, teamReaches } from "../scripts/measure.ts";

const dirs: string[] = [];
const temp = (tag: string) => {
  const d = mkdtempSync(join(tmpdir(), `answer-cache-${tag}-`));
  dirs.push(d);
  return d;
};
afterEach(() => {
  vi.unstubAllEnvs();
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

  // Round 127 (the round-124-ultimates-in-turn report point 6): the loaders skip a listed file that isn't there, so
  // the compiled data of the same code changes when a fetch brings it, and the answer kept before must not come back.
  it("keys a tree, its commit and a test's pass apart while a data file it lists isn't fetched", () => {
    vi.stubEnv("EFSIM_DATA_DIR", "");
    const t = tree("export const A = 1;\n");
    const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd: t });
    const pinsOf = (a: string, b: string) => ({ rmxlinux: a.repeat(40), "555me": b.repeat(40) });
    const [newest, older] = [pinsOf("a", "b"), pinsOf("c", "d")];
    const listed = { tables: ["CharacterTable"], json: { SkillData: ["wpn_*", "eny_0120_klbear_*"], BuffData: ["buff_wpn_*"] } };
    mkdirSync(join(t, "packages/data"), { recursive: true });
    writeFileSync(join(t, "packages/data/versions.json"), JSON.stringify({ newest: "9.9", versions: [{ id: "9.8", pins: older }, { id: "9.9", released: { after: "2026-01-01T00:00:00Z", by: "2026-01-02T00:00:00Z" }, pins: newest }] }));
    writeFileSync(join(t, "packages/data/tables.json"), JSON.stringify(listed));
    writeFileSync(join(t, ".gitignore"), "/data/\nnode_modules/\n");
    git("init", "-q");
    git("add", ".");
    git("commit", "-q", "-m", "base");
    // The patterns fetch-data.ts sets, as it sets them, in a version's folder.
    const fetched = (folder: string, pins: typeof newest, l: typeof listed) => {
      for (const s of SUBMODULES) {
        const repo = join(t, folder, s.path.replace("data/", ""));
        mkdirSync(join(repo, ".git/info"), { recursive: true });
        mkdirSync(join(repo, s.tableDir), { recursive: true });
        writeFileSync(join(repo, ".git/HEAD"), `${pins[s.source]}\n`);
        const { files, globs } = patternsOf(l, s.tableDir, s.jsonDir);
        writeFileSync(join(repo, ".git/info/sparse-checkout"), [...files, ...globs].join("\n") + "\n");
      }
    };
    const [data, pins] = ["data", `node_modules/.cache/efsim/pins/${pinsKey(older)}`];
    const without = (glob: string) => ({ ...listed, json: Object.fromEntries(Object.entries(listed.json).map(([d, globs]) => [d, globs.filter((g) => g !== glob)])) as typeof listed.json });
    /** What isn't fetched, and every key that must tell: the tree's and its commit's (one key), a test file's, whether a premerge's pass is kept. */
    const keys = () => {
      const code = treeCodeKey(t);
      expect(commitCodeKey("HEAD", t)).toBe(code);
      return { missing: listedNotFetched(readOnDisk(t), t), code, pass: inputKeys(treeAt("HEAD", t), ["packages/x/src/a.ts"])[0]?.key, clean: cleanTree(t) !== undefined };
    };
    const none = keys();
    expect(none).toMatchObject({ missing: [], clean: true });
    // With every pattern there the keys are the ones of before round 127.
    fetched(data, newest, listed);
    fetched(pins, older, listed);
    expect(keys()).toEqual(none);
    const states = [
      [data, newest, "eny_0120_klbear_*", "9.9 /Json/SkillData/eny_0120_klbear_*.json"],
      [data, newest, "buff_wpn_*", "9.9 /Json/BuffData/buff_wpn_*.json"],
      [pins, older, "eny_0120_klbear_*", "9.8 /Json/SkillData/eny_0120_klbear_*.json"],
    ] as const;
    const seen = states.map(([folder, at, glob, missing]) => {
      fetched(folder, at, without(glob));
      const now = keys();
      expect(now).toMatchObject({ missing: [missing], clean: false });
      fetched(folder, at, listed);
      return now;
    });
    expect(keys()).toEqual(none);
    for (const key of ["code", "pass"] as const) expect(new Set([none, ...seen].map((k) => k[key])).size).toBe(4);
    // A checkout without sparse patterns is a whole one.
    for (const s of SUBMODULES) rmSync(join(t, s.path, ".git/info/sparse-checkout"));
    expect(keys()).toEqual(none);
    // Another data folder is other data.
    vi.stubEnv("EFSIM_DATA_DIR", join(t, "elsewhere"));
    const elsewhere = keys();
    expect([elsewhere.code === none.code, elsewhere.pass === none.pass]).toEqual([false, false]);
  });

  // Round 30 (round 29's own report point 1): the key reads the worker's answer format, not its text. Round 46 (the
  // round-44-structure report point 1): each job kind's module has its blob, and its change decides its kinds' formats.
  it("knows the measure worker's text: a change to it decides ANSWER_FORMAT or its kinds' JOB_FORMATS (scripts/measure-format.ts)", () => {
    const stale = staleWorkerFiles();
    expect(stale.map((s) => `${decisionLine(s.file, s.kinds)}. Then set its blob id to "${s.blob}": node scripts/answer-cache.ts --worker-blob --write.`)).toEqual([]);
  });

  // Every script the worker loads for an answer is in WORKER_FILES (a new job module or helper gets its line).
  it("lists every script the worker imports in WORKER_FILES", () => {
    const imports = (file: string): string[] => [...readFileSync(new URL(`../${file}`, import.meta.url), "utf8").matchAll(/^import (?!type )[^;]*? from "(\.{1,2}\/[^"]+)";$/gm)].map((m) => new URL(m[1] as string, new URL(`../${file}`, import.meta.url)).pathname.replace(/.*?\/scripts\//, "scripts/")).filter((p) => p.startsWith("scripts/"));
    const seen = new Set<string>();
    const walk = (f: string) => {
      if (seen.has(f)) return;
      seen.add(f);
      for (const g of imports(f)) walk(g);
    };
    walk("scripts/measure-worker.ts");
    // code-errors.ts is in the code key itself (answercache.ts keyOf); usage.ts prints help.
    expect([...seen].filter((f) => !(f in WORKER_FILES) && f !== "scripts/code-errors.ts" && f !== "scripts/usage.ts").sort()).toEqual([]);
    expect(Object.keys(workerBlobsNow()).sort()).toEqual(Object.keys(WORKER_FILES).sort());
  });

  // Round 44 (the round-42-tools report point 2): --worker-blob --write rewrites the blob ids alone.
  it("sets the WORKER_FILES blob ids alone (answer-cache.ts --worker-blob --write)", () => {
    const text = readFileSync(new URL("../scripts/measure-format.ts", import.meta.url), "utf8");
    const out = withWorkerBlobs(text, { "scripts/measure-jobs/identity.ts": "0".repeat(40) });
    const changed = out.split("\n").filter((l, i) => l !== text.split("\n")[i]);
    expect(changed).toEqual([`  "scripts/measure-jobs/identity.ts": { blob: "${"0".repeat(40)}", kinds: ["identity", "data", "data-parts"] },`]);
    expect(() => withWorkerBlobs("export const ANSWER_FORMAT = 1;\n", { "scripts/x.ts": "1".repeat(40) })).toThrow(/WORKER_FILES/);
    expect(staleWorkerFiles({ "scripts/a.ts": "2" }, { "scripts/a.ts": { blob: "1", kinds: ["identity"] } })).toEqual([{ file: "scripts/a.ts", kinds: ["identity"], blob: "2" }]);
    expect(decisionLine("scripts/measure-jobs/identity.ts", ["identity"])).toMatch(/^scripts\/measure-jobs\/identity.ts changed: bump JOB_FORMATS identity \(now 2\)/);
    expect(decisionLine("scripts/measure-worker.ts", ["*"])).toContain("ANSWER_FORMAT");
  });

  // Round 46 (the round-44-tools report point 1): the cache's own modules sit in packages/logs, outside the code key,
  // so a tree keys as it did before they moved there, and nothing a replay runs imports them.
  it("leaves the answer cache's own modules out of the code key, and no replay module imports them", () => {
    const a = tree("export const A = 1;\n");
    const b = tree("export const A = 1;\n");
    for (const f of KEY_LEFT_OUT) {
      mkdirSync(join(b, f, ".."), { recursive: true });
      writeFileSync(join(b, f), "export const X = 1;\n");
    }
    expect(treeCodeKey(b)).toBe(treeCodeKey(a));
    const src = new URL("../packages/", import.meta.url);
    const own = new Set([...KEY_LEFT_OUT].map((f) => f.replace(/^packages\//, "")));
    const importers = ["logs/src", "engine/src", "data/src"].flatMap((d) => readdirSync(new URL(d, src), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts")).map((f) => `${d}/${f}`)).filter((f) => !own.has(f) && f !== "logs/src/index.ts" && /from "\.\/(answercache|measuredrecords)\.ts"/.test(readFileSync(new URL(f, src), "utf8")));
    expect(importers).toEqual([]);
  });

  // Round 150 (the round-147b-a-replay-for-a-tool-no-replay-reads report point 1): half the changes under packages/ are
  // to the CLI or the lean core alone, and each made every log's kept answer stale.
  it("keys a log's answer without packages/cli and packages/lean, and a played fight's with them", () => {
    const t = tree("export const A = 1;\n");
    const of = (key: "log" | "fight") => treeCodeKey(t, key);
    const [log, fight] = [of("log"), of("fight")];
    expect(fight).toBe(log);
    const seen = ["cli/src/main.ts", "lean/core/src/lib.rs"].map((file) => {
      mkdirSync(join(t, "packages", file, ".."), { recursive: true });
      writeFileSync(join(t, "packages", file), "1\n");
      expect(of("log"), file).toBe(log);
      return of("fight");
    });
    expect(new Set([fight, ...seen]).size).toBe(3);
    // A package of another name isn't left out.
    mkdirSync(join(t, "packages/client"));
    writeFileSync(join(t, "packages/client/a.ts"), "1\n");
    expect(of("log")).not.toBe(log);
  });

  it("reaches nothing of packages/cli and packages/lean from the measure workers, by an import, a path or a process", () => {
    const disk = treeAt(diskCommit());
    const graph = new ImportGraph(disk);
    // What the worker loads of a tree by its path (context.ts loadTree), which no import names.
    const loaded = [...disk.text("scripts/measure-jobs/context.ts").matchAll(/import\(pathToFileURL\(join\(tree, "([^"]+)"\)\)/g)].map((m) => m[1] as string);
    expect(loaded).toEqual(["packages/logs/src/index.ts", "packages/data/src/index.ts", "packages/engine/src/index.ts"]);
    const reached = new Set(["scripts/measure-worker.ts", ...loaded]);
    for (const file of reached) for (const next of graph.deps(file, false)) reached.add(next);
    expect(reached.size).toBeGreaterThan(200);
    // Every way to name one: an import's "@efsim/cli", a path's "packages/cli/…", a joined path's "cli" alone.
    const names = /["'`/](?:cli|lean)(?:["'`/]|$)/;
    const naming = [...reached].filter((file) => !KEY_LEFT_OUT.has(file)).flatMap((file) => codeLines(disk.text(file), names).map(({ i, line }) => `${file}:${i + 1}: ${line.trim().slice(0, 160)}`));
    expect(naming).toEqual([]);
    expect([...reached].filter((file) => /^packages\/(?:cli|lean)\//.test(file))).toEqual([]);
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
    const kinds: readonly string[] = JOB_KINDS;
    expect(kinds.length).toBeGreaterThan(0);
    expect(kinds.filter((k) => !(k in JOB_FORMATS)), "a MeasureJob kind without its JOB_FORMATS entry").toEqual([]);
    // Every kind is some WORKER_FILES script's (its formats are decided when that script changes).
    const covered = new Set(Object.values(WORKER_FILES).flatMap((f) => f.kinds));
    expect(kinds.filter((k) => !covered.has(k))).toEqual([]);
    expect(answerCache(t, {}, dir)?.get(job)).toEqual({ kept: true });
  });

  // Round 70 (the round-68-measure-lock report point 1): a job kind is one declaration (measure-jobs/context.ts
  // JOB_KIND_SPECS); each place it must also reach is checked here, naming the one missing.
  it("finds each declared job kind's module, format, worker line and view builder", () => {
    const worker = readFileSync(new URL("../scripts/measure-worker.ts", import.meta.url), "utf8");
    for (const kind of JOB_KINDS) {
      const spec: { readonly module: string; readonly view?: string } = JOB_KIND_SPECS[kind];
      expect(kind in JOB_FORMATS, `${kind}: its JOB_FORMATS entry (packages/logs/src/answercache.ts)`).toBe(true);
      expect(WORKER_FILES[spec.module]?.kinds, `${kind}: its module ${spec.module} in scripts/measure-format.ts WORKER_FILES, listing the kind`).toContain(kind);
      expect(worker, `${kind}: the worker imports its module ${spec.module}`).toContain(`from "./${spec.module.replace(/^scripts\//, "")}"`);
      expect(worker, `${kind}: its line in measure-worker.ts ANSWERS`).toMatch(new RegExp(`^  ${/^[a-z]+$/.test(kind) ? kind : `"${kind}"`}: `, "m"));
      if (spec.view !== undefined) expect(typeof (measuredRecords as Record<string, unknown>)[spec.view], `${kind}: its view builder ${spec.view} in packages/logs/src/measuredrecords.ts`).toBe("function");
    }
    // The worker's callers build a viewed kind's jobs with the view's own builder, so both key the same answer.
    expect(unaidedJob("pending/a.json", { holds: "hidden", strict: true })).toEqual(measuredRecords.unaidedJobOf("pending/a.json", { holds: "hidden", strict: true }));
    const measureText = readFileSync(new URL("../scripts/measure.ts", import.meta.url), "utf8");
    const recordsText = readFileSync(new URL("../packages/logs/src/measuredrecords.ts", import.meta.url), "utf8");
    for (const [file, text] of [["scripts/measure.ts", measureText], ["packages/logs/src/measuredrecords.ts", recordsText]] as const) {
      expect(text.match(/, what: "entry"/g)?.length ?? 0, `${file} builds an entry job only through measuredrecords.ts entryJobOf`).toBe(file === "scripts/measure.ts" ? 0 : 1);
    }
    // An entry job's key reads its hits option and never where the fixture was read.
    const dir = temp("entry-job");
    const t = tree("export const A = 1;\n");
    answerCache(t, {}, dir)?.put(measuredRecords.entryJobOf("f.json", { fixtures: join(t, "fixtures") }), { kept: 1 });
    expect(answerCache(t, {}, dir)?.get(measuredRecords.entryJobOf("f.json"))).toEqual({ kept: 1 });
    expect(answerCache(t, {}, dir)?.get(measuredRecords.entryJobOf("f.json", { hits: true }))).toBeUndefined();
  });

  // Round 68 (the round-66-engine report point 4): a commit's kept plain entries and unaided runs, counted from git.
  it("counts a commit's kept answers (answer-cache.ts --count): its log keys from git, counts only", () => {
    const blobs = new Map([["fixtures/zmdlogs-a.json", "1"], ["fixtures/pending/zmdlogs-b.json", "2"], ["fixtures/holdout/zmdlogs-c.json", "3"], ["fixtures/multi-target/zmdlogs-d.json", "4"], ["fixtures/holdout/holdout.json", "5"]]);
    expect(commitLogKeys(blobs)).toEqual(["holdout/zmdlogs-c.json", "pending/zmdlogs-b.json", "zmdlogs-a.json"]);
    expect(keptCountLine("abc", { entries: 3, logs: 3, unaided: 2, development: 2 })).toBe("answer cache at abc's code: 3 of 3 logs' plain entries kept; 2 of 2 development logs' unaided runs");
    expect(keptCountLine("abc", { entries: 1, logs: 3, unaided: 0, development: 2 })).toMatch(/1 of 3 logs' plain entries kept \(`npm run measure -- --at abc` keeps them.*; 0 of 2 development logs' unaided runs \(`--unaided` on that measure keeps them: `zmdlogs unaided --all --kept-from abc`\)$/);
    expect(keptCountLine("abc", null)).toMatch(/off/);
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

  // Round 46 (the round-45-bias report point 1): a plain --base run of a kit-only change measures the code on the
  // logs whose team has the kit, the base's entries for the rest; queued, it says its cost first.
  it("narrows a plain --base run of a kit-only change to the kit's logs, and says a run's cost up front", () => {
    expect(kitReachOfFiles(["packages/data/kits/equipment/suit_criti01.json", "docs/journal.md", "tests/x.test.ts", "scripts/measure.ts", ""])).toEqual(["suit_criti01"]);
    expect(kitReachOfFiles(["packages/data/kits/operators/chr_0016_laevat.json", "packages/engine/src/core.ts"])).toBeNull();
    expect(kitReachOfFiles(["docs/journal.md"])).toBeNull();
    const plain = { "kit-reach": true, variant: [], "variants-read-by": [], set: [], live: false };
    expect(kitBaseEligible(plain, {})).toBe(true);
    expect(kitBaseEligible({ ...plain, "kit-reach": false }, {})).toBe(false);
    expect(kitBaseEligible({ ...plain, variant: ["a=b"] }, {})).toBe(false);
    expect(kitBaseEligible({ ...plain, patch: "x.diff" }, {})).toBe(false);
    expect(kitBaseEligible({ ...plain, split: "files" }, {})).toBe(false);
    expect(kitBaseEligible(plain, { "a-b": "c" })).toBe(false);
    const line = kitReachLine(["suit_criti01"], "HEAD~1", 100, 12, 29);
    expect(line).toContain("the 12 of 100 development log(s) whose team has one and on every hold-out (29, counted only), the other 88 the base's entries");
    expect(line).not.toMatch(/zmdlogs-|[0-9a-f]{12}/);
    // A hold-out is measured at the code whatever its team: its text is never read for a reach.
    const read: string[] = [];
    const team = (op: string) => JSON.stringify({ team: [{ operator: op }] });
    const texts: Record<string, string> = { "pending/zmdlogs-aaaa.json": team("chr_0016_laevat"), "pending/zmdlogs-bbbb.json": team("chr_0003_endminf") };
    const keys = ["pending/zmdlogs-aaaa.json", "pending/zmdlogs-bbbb.json", "holdout/zmdlogs-cccc.json"];
    const reach = kitReachKeys(keys, ["chr_0016_laevat"], (k) => k.startsWith("holdout/"), (k) => (read.push(k), texts[k] ?? ""));
    expect(reach).toEqual(["pending/zmdlogs-aaaa.json", "holdout/zmdlogs-cccc.json"]);
    expect(read).toEqual(["pending/zmdlogs-aaaa.json", "pending/zmdlogs-bbbb.json"]);
    // 129 logs × 20 s on 4 workers at a load of 4 on 8 cpus: no slowdown, ~11 min.
    expect(costLine({ code: 129, base: null }, 129 * 20, 4, 4, 8)).toBe("measure: this run replays 129 log(s) the answer cache lacks (129 at the code): ~11 min of work on 4 worker(s) at the load now (4.0 on 8 cpus, ×1.0)");
    // Under load (12 beside 4 workers on 8 cpus: ×2.0), and a base side.
    expect(costLine({ code: 10, base: 10 }, 20 * 30, 4, 12, 8, ["x"])).toBe("measure: this run replays 20 log(s) the answer cache lacks (10 at the code, 10 at the base): ~5 min of work on 4 worker(s) at the load now (12.0 on 8 cpus, ×2.0); x");
    expect(costLine({ code: 0, base: 0 }, 0, 4, 1, 8)).toBe("measure: this run replays 0 log(s) the answer cache lacks (0 at the code, 0 at the base)");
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

// Round 72 (the round-71-versions-casts-leadfiles report point 3): premerge --preflight says whether snapshots:update
// is due, from a kept measure of HEAD's code against the snapshots' log verdicts.
describe("the snapshots against a kept measure", () => {
  it("names the development logs whose kept entry differs, counts the hold-outs, and leaves out what isn't kept", () => {
    const e = (plain: number) => ({ totals: { plain } });
    const snapshots = { verified: { "zmdlogs-a.json": e(1), "zmdlogs-b.json": e(2) }, pending: { "pending/zmdlogs-c.json": e(3), "holdout/zmdlogs-h.json": e(4) }, split: { development: new Set<string>(), holdout: new Set<string>() } };
    const keys = ["zmdlogs-a.json", "zmdlogs-b.json", "pending/zmdlogs-c.json", "holdout/zmdlogs-h.json", "zmdlogs-new.json"];
    const kept: Record<string, ReturnType<typeof e>> = { "zmdlogs-a.json": e(1), "zmdlogs-b.json": e(9), "pending/zmdlogs-c.json": e(3), "holdout/zmdlogs-h.json": e(5) };
    expect(snapshotsAgainstKept(keys, (k) => kept[k], snapshots)).toEqual({ logs: 5, kept: 4, development: ["zmdlogs-b.json"], holdouts: 1 });
    expect(snapshotsAgainstKept(keys, (k) => ({ ...kept, "zmdlogs-b.json": e(2), "holdout/zmdlogs-h.json": e(4), "zmdlogs-new.json": e(0) })[k], snapshots)).toEqual({ logs: 5, kept: 5, development: ["zmdlogs-new.json"], holdouts: 0 });
    expect(snapshotsAgainstKept(keys.slice(0, 4), (k) => ({ ...kept, "zmdlogs-b.json": e(2), "holdout/zmdlogs-h.json": e(4) })[k], snapshots)).toEqual({ logs: 4, kept: 4, development: [], holdouts: 0 });
  });
});
