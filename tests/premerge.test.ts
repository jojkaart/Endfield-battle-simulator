import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LABELS_CLEAN_SINCE } from "../scripts/test-times.ts";
import { awaitedNote, awaitedVerdicts, cleanTree, filePassRecords, fileReuse, findPass, GATES, holdKind, locked, missingJournal, namedEstimateMs, preflightProblems, recordPass, REUSED, SHORT_HOLD_MS, slowest, standingPasses, stepRunOf, STEPS, stopsForMain, table, type VitestReport } from "../scripts/premerge.ts";
import { mainMoved, mainMovedLine, stopForMain } from "../scripts/test-inputs.ts";
import { codeKey, codeKeyAt, codeMoved, MEASURED_CODE, measuredCode, measureMoved, notMeasured, publishStaged, runMoved, runReads, snapshotsCount, testsNaming, testsOverEveryLog } from "../scripts/snapshots.ts";


// Round 60 (the round-59-rule-driver report point 3): a pending log test file's pass is kept at its narrow key too
// (test-inputs.ts logCheckFileKeys), which an example's moved snapshot leaves as it was.
describe("premerge's file passes", () => {
  it("keeps every run file at its key, and a pending log test file at its narrow key too", () => {
    const k = (file: string, key: string) => ({ file, key, closure: [], folders: [] });
    const narrow = new Map([["tests/slow/logs-pending-1.test.ts", "logcheck:n1"]]);
    expect(filePassRecords([k("tests/slow/logs-pending-1.test.ts", "k1"), k("tests/slow/other.test.ts", "k2")], narrow, 5, "w")).toEqual([
      { file: "tests/slow/logs-pending-1.test.ts", key: "k1", at: 5, worktree: "w" },
      { file: "tests/slow/logs-pending-1.test.ts", key: "logcheck:n1", at: 5, worktree: "w" },
      { file: "tests/slow/other.test.ts", key: "k2", at: 5, worktree: "w" },
    ]);
  });

  describe("after an edit while the suite ran", () => {
    let dir = "";
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
    const write = (path: string, text: string) => {
      mkdirSync(join(dir, dirname(path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    };
    const [A, B] = ["tests/a.test.ts", "tests/b.test.ts"];
    /** What a run planned now keeps of both files' passes, once `edit` was made while it ran. */
    const standing = (edit: () => void) => {
      const tree = cleanTree(dir) as string;
      const files = fileReuse("test", dir) as NonNullable<ReturnType<typeof fileReuse>>;
      expect(files.keys.map(({ file }) => file)).toEqual([A, B]);
      // The files are older than the run, as they are by the time a suite starts.
      for (const f of git("ls-files").split("\n")) utimesSync(join(dir, f), 1, 1);
      const since = Date.now() - 1000;
      edit();
      const { stand, lost } = standingPasses("test", tree, filePassRecords(files.keys, files.narrow, 5, "w"), since, dir);
      for (const { file, key } of stand) expect(files.keys.find((k) => k.file === file)?.key).toBe(key);
      return [stand.map(({ file }) => file), lost];
    };
    beforeEach(() => {
      vi.stubEnv("EFSIM_DATA_DIR", "");
      dir = mkdtempSync(join(tmpdir(), "premerge-passes-"));
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      const versions = JSON.stringify({ newest: "9.9", versions: [{ id: "9.9", released: { after: "2026-01-01T00:00:00Z", by: "2026-01-02T00:00:00Z" }, pins: { rmxlinux: "a".repeat(40), "555me": "b".repeat(40) } }] });
      write("packages/data/versions.json", versions);
      write("packages/data/tables.json", JSON.stringify({ tables: [], json: {} }));
      for (const x of ["a", "b"]) {
        write(`packages/x/src/${x}.ts`, `export const ${x} = 1;\n`);
        write(`tests/${x}.test.ts`, `import { ${x} } from "../packages/x/src/${x}.ts";\nconsole.log(${x});\n`);
      }
      write("notes.md", "a doc\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
    });
    afterEach(() => {
      vi.unstubAllEnvs();
      rmSync(dir, { recursive: true, force: true });
    });

    it("a file that reads nothing of it keeps its pass, one that does loses it, though it may have begun after the edit and passed only for it", () => {
      const lost = "the passes of 1 of 2 files aren't kept: packages/x/src/b.ts changed while they ran";
      expect(standing(() => write("packages/x/src/b.ts", "export const b = 2;\n"))).toEqual([[A], lost]);
    });

    it("the same where the edit was committed before the suite ended; the file's new inputs have no pass", () => {
      expect(standing(() => {
        write("packages/x/src/b.ts", "export const b = 3;\n");
        git("commit", "-q", "-a", "-m", "mended");
      })[0]).toEqual([A]);
    });

    it("a new file counts too; one that no test file reads costs nothing and gets no line", () => {
      expect(standing(() => write("notes.md", "another\n"))).toEqual([[A, B], undefined]);
      git("commit", "-q", "-a", "-m", "a doc");
      expect(standing(() => write("package.json", "{}\n"))).toEqual([[], "the passes of 2 of 2 files aren't kept: package.json changed while they ran"]);
    });

    it("none stands where a file was written and put back: which text a test read isn't known", () => {
      expect(standing(() => {
        write("packages/x/src/b.ts", "export const b = 2;\n");
        write("packages/x/src/b.ts", "export const b = 1;\n");
      })).toEqual([[], "the passes of 2 of 2 files aren't kept: packages/x/src/b.ts written and put back while they ran"]);
    });
  });
});



describe("a suite's row in the step runs", () => {
  it("names the files that failed, so that a later look at what premerge finds late needs no log", () => {
    const run = { step: "test", files: 9, ms: 1, at: 2, commit: "c" };
    const [a, b] = ["tests/a.test.ts", "tests/b.test.ts"];
    expect(stepRunOf(run, true, { failed: [], timedOut: [] })).toEqual({ ...run, ok: true });
    expect(stepRunOf(run, false, { failed: [a, b], timedOut: [] })).toEqual({ ...run, ok: false, failed: [a, b] });
    expect(stepRunOf(run, false, { failed: [b], timedOut: [b] })).toEqual({ ...run, ok: false, timeouts: 1, failed: [b] });
    // The re-run of the timed out alone is never one to run again.
    expect(stepRunOf({ ...run, rerun: true }, false, { failed: [b], timedOut: [b] })).toEqual({ ...run, rerun: true, ok: false, failed: [b] });
  });
});

// Round 143: 61 of 63 failures were logs whose snapshots weren't regenerated yet, as they can't be at that step.
describe("premerge --only's failures before snapshots:update", () => {
  const failed = (file: string, test: string, error: string) => ({ what: `${file} > ${test}`, error });
  const pending = (log: string) => failed("tests/slow/logs-pending-2.test.ts", `${log} checks as its snapshot says`, "verdict counts or totals moved from the snapshot (by the fit measure better): expected [ 'plain 5 → 6' ] to deeply equal []");
  const verified = failed("tests/logs.test.ts", "zmdlogs-aa.json is verified, and its verdict counts don't fall behind the snapshot", "total damage error 0.1% → 0.4% (if the change is deliberate): expected 0.4 to be less than or equal to 0.2");
  const run = (failing: readonly { readonly what: string; readonly error: string }[]) => ({ ended: true, unhandled: [], failing });
  const kept = { development: ["pending/zmdlogs-bb.json", "zmdlogs-aa.json"], holdouts: 1 };
  const all = [pending("pending/zmdlogs-bb.json"), pending("hold-out log 7"), verified];

  it("await it where a kept measure has the same logs moved, and the step passes", () => {
    const awaited = awaitedVerdicts(run(all), kept);
    expect(awaited).toEqual({ measured: 3, unmeasured: 0, rest: [], passes: true });
    expect(awaitedNote(awaited)).toBe("3 log(s) await snapshots:update, moved in the kept measure of this code too");
  });

  it("fail it without such a measure, for a log it hasn't moved, and for more hold-outs than it has", () => {
    expect(awaitedVerdicts(run(all), undefined)).toMatchObject({ measured: 0, unmeasured: 3, passes: false });
    expect(awaitedVerdicts(run([...all, pending("pending/zmdlogs-cc.json")]), { ...kept, holdouts: 5 })).toMatchObject({ measured: 3, unmeasured: 1, passes: false });
    expect(awaitedVerdicts(run([...all, pending("hold-out log 8")]), kept)).toMatchObject({ measured: 3, unmeasured: 1, passes: false });
  });

  it("are told apart from any other, which fails it: another test, another error of these, a run cut short", () => {
    const others = [failed("tests/cooldowns-view.test.ts", "names the combo's start", "expected 53.98 to be 53.71"), failed("tests/slow/logs-pending-2.test.ts", "pending/zmdlogs-bb.json checks as its snapshot says", "Cannot read properties of undefined"), failed("tests/logs.test.ts", "zmdlogs-aa.json is verified", "total damage error 3.1%: expected 3.1 to be less than or equal to 1")];
    const awaited = awaitedVerdicts(run([...all, ...others]), kept);
    expect(awaited).toEqual({ measured: 3, unmeasured: 0, rest: others, passes: false });
    expect(awaitedNote(awaited)).toContain("3 other failure(s), named above");
    expect(awaitedVerdicts({ ...run(all), ended: false }, kept).passes).toBe(false);
    expect(awaitedVerdicts({ ...run(all), unhandled: ["it broke"] }, kept).passes).toBe(false);
    expect(awaitedVerdicts(run([]), kept).passes).toBe(false);
  });

  it("are known by what the tests say", () => {
    expect(readFileSync("tests/slow/pending.ts", "utf8")).toContain("`verdict counts or totals moved from the snapshot (");
    const text = readFileSync("tests/logs.test.ts", "utf8");
    for (const words of ["`verdict counts fell behind the snapshot (", "`total damage error ${was}% → "]) expect(text).toContain(words);
  });
});

describe("premerge's slowest list", () => {
  it("names the slowest files and tests", () => {
    const report: VitestReport = { testResults: [
      { name: "/r/tests/a.test.ts", status: "passed", startTime: 0, endTime: 50_000, assertionResults: [{ status: "passed", fullName: "big", failureMessages: [], duration: 45_000 }] },
      { name: "/r/tests/b.test.ts", status: "passed", startTime: 0, endTime: 2_000, assertionResults: [{ status: "passed", fullName: "small", failureMessages: [], duration: 1_000 }] },
    ] };
    expect(slowest(report, "/r", 1)).toBe("slowest files: tests/a.test.ts 50 s\nslowest tests: tests/a.test.ts > big 45 s");
  });
});

describe("premerge's steps", () => {
  it("are the steps of npm run check", async () => {
    const pkg = (await import("../package.json", { with: { type: "json" } })).default as { scripts: Record<string, string> };
    const check = pkg.scripts["check"] as string;
    // Each npm script that check chains has a step here (the steps call the tools directly, with vitest's JSON report).
    for (const [script, step] of [["journal:check", "journal"], ["typecheck", "typecheck"], ["lint", "lint"], ["npm test", "test"], ["test:logs", "logs"], ["test:tools", "tools"]] as const) {
      expect(check).toContain(script);
      expect(STEPS.map((s) => s.name)).toContain(step);
    }
  });

  it("stops after a failed typecheck or lint (they come first): the long steps show as skipped", () => {
    expect([...GATES].sort()).toEqual(["journal", "lint", "typecheck"]);
    const names = STEPS.map((s) => s.name);
    expect(names.indexOf("typecheck")).toBeLessThan(names.indexOf("test"));
    expect(names.indexOf("lint")).toBeLessThan(names.indexOf("test"));
    expect(table([{ step: "lint", ok: false, seconds: 9, note: "" }, { step: "test", ok: false, seconds: 0, note: "skipped: lint failed (--keep-going runs it anyway)" }])).toContain("test  skip      0 s  skipped: lint failed");
  });

  it("prints a table with a line per step and the verdict", () => {
    const t = table([
      { step: "lint", ok: true, seconds: 20, note: "" },
      { step: "test", ok: true, seconds: 400, note: "timeouts under load, passed on re-run (70 s): tests/x.test.ts" },
      { step: "logs", ok: false, seconds: 600, note: "" },
    ]);
    expect(t).toContain("test  pass    400 s  timeouts under load");
    expect(t).toContain("logs  FAIL    600 s");
    expect(t.split("\n").at(-1)).toMatch(/all\s+FAIL\s+1020 s/);
  });
});

// Round 58 (the round-57-combo-windows report point 4): a docs-only premerge's 44 files (58 s) waited 29 min in the long
// queue; a hold expected in two minutes or less queues as a short job, its named files estimated from their own times.
describe("premerge's short hold", () => {
  // Since the label fix (test-times.ts LABELS_CLEAN_SINCE, round 73): every premerge record counts, a narrowed run's too.
  const rec = (at: number, files: [string, number][], suite: "test" | "logs" = "test") => ({ at: LABELS_CLEAN_SINCE + at, label: "premerge", suite, wallMs: 0, files, tests: [] });
  it("estimates named files from their latest times over the workers, an unknown file at 20 s, nothing without a record", () => {
    const records = [rec(1, [["tests/a.test.ts", 90], ["tests/b.test.ts", 3]]), rec(2, [["tests/a.test.ts", 30]])];
    // (30 + 3 + 20) / 3 = 17.7 s, at least the slowest file (30 s), plus 20 s.
    expect(namedEstimateMs("test", ["tests/a.test.ts", "tests/b.test.ts", "tests/c.test.ts"], records)).toBe(50_000);
    expect(namedEstimateMs("test", ["tests/b.test.ts"], records)).toBe(23_000);
    expect(namedEstimateMs("logs", ["tests/slow/x.test.ts"], records)).toBeUndefined();
  });
  it("queues a hold of two minutes or less as a short job", () => {
    expect(holdKind(SHORT_HOLD_MS)).toBe("short");
    expect(holdKind(SHORT_HOLD_MS + 1)).toBe("premerge");
  });
});

describe("premerge's preconditions (round 10: from premerge.sh)", () => {
  it("asks for a journal entry when code, kits, examples or schemas change", () => {
    expect(missingJournal(["packages/cli/src/main.ts"])).toBe(true);
    expect(missingJournal(["examples/x.scenario.json", "docs/journal/2026-11-24-01-x.md"])).toBe(false);
    expect(missingJournal(["scripts/premerge.ts", "docs/design/tests.md"])).toBe(false);
    expect(missingJournal(["schemas/x.json", "docs/journal.md"])).toBe(true);
  });

  // Round 64 (the round-62-views-kit-checks report point 3 and the round-63-gilberta-camille report point 3).
  it("counts main's code and snapshot commits the branch lacks, docs-only ones apart", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-main-moved-"));
    try {
      const git = (...args: string[]) => execFileSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], { cwd: dir, encoding: "utf8" });
      git("init", "-q", "-b", "main");
      const commit = (path: string) => {
        mkdirSync(join(dir, path, ".."), { recursive: true });
        writeFileSync(join(dir, path), path);
        git("add", path);
        git("commit", "-q", "-m", path);
      };
      commit("README.md");
      git("checkout", "-q", "-b", "agent");
      expect(mainMoved(dir)).toEqual({ behind: 0, code: 0 });
      git("checkout", "-q", "main");
      commit("docs/a.md");
      expect(mainMoved(dir, "main")).toEqual({ behind: 0, code: 0 });
      git("checkout", "-q", "agent");
      expect(mainMoved(dir)).toEqual({ behind: 1, code: 0 });
      expect(mainMovedLine("premerge", mainMoved(dir))).toBeUndefined();
      git("checkout", "-q", "main");
      commit("scripts/x.ts");
      commit("tests/snapshots/x.json");
      git("checkout", "-q", "agent");
      expect(mainMoved(dir)).toEqual({ behind: 3, code: 2 });
      expect(mainMovedLine("snapshots", mainMoved(dir))).toMatch(/^snapshots: main has 2 commit\(s\) changing code or snapshots that this branch lacks \(3 in all\): a merge of main is due .*git merge --no-stat main/);
      expect(mainMoved(dir, "no-such-ref")).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 66 (the round-64-lint-premerge-friction report point 5): each phase's decision without a queue or a moved main.
  it("decides at each phase whether main's moved commits stop the run, and what it says", () => {
    const moved = { behind: 3, code: 2 };
    expect(stopForMain("premerge", "start", undefined, true)).toEqual({ stop: false });
    expect(stopForMain("premerge", "start", { behind: 4, code: 0 }, true)).toEqual({ stop: false });
    const said = stopForMain("snapshots", "start", moved, false, "main", " (at queue time)");
    expect(said.stop).toBe(false);
    expect(said.say).toMatch(/^snapshots: main has 2 commit\(s\) .* \(at queue time\)$/);
    expect(stopForMain("premerge", "start", moved, true, "main")).toEqual({ say: mainMovedLine("premerge", moved), stop: true, why: "premerge: stopped before any work (--stop-if-main-moved): merge main, then run it again", exit: 75 });
    // While it waits, only a run with --stop-if-main-moved asks, and it gives the wait up saying nothing more.
    expect(stopForMain("premerge", "waiting", moved, false)).toEqual({ stop: false });
    const waiting = stopForMain("premerge", "waiting", moved, true);
    expect(waiting).toMatchObject({ stop: true, exit: 75 });
    expect(waiting.say).toBeUndefined();
    expect(waiting.stop && waiting.why).toMatch(/^main has 2 commit\(s\) .*: merge it, then run premerge again$/);
    expect(stopForMain("snapshots", "waiting", moved, true)).toMatchObject({ why: expect.stringMatching(/: merge it, then queue the run again$/) });
  });

  // Round 71 (the round-70-unaided-views report point 2): a worktree's runs stop for main unless told not to.
  it("stops for main by default in a linked worktree, not in the main checkout, either way by its flags", () => {
    expect(stopsForMain(["--keep-going"], true)).toEqual({ stop: true, argv: ["--keep-going"] });
    expect(stopsForMain(["--keep-going"], false)).toEqual({ stop: false, argv: ["--keep-going"] });
    expect(stopsForMain(["--no-stop-if-main-moved", "main"], true)).toEqual({ stop: false, argv: ["main"] });
    expect(stopsForMain(["--stop-if-main-moved"], false)).toEqual({ stop: true, argv: [] });
    expect(() => stopsForMain(["--stop-if-main-moved", "--no-stop-if-main-moved"], true)).toThrow(/one or the other/);
  });

  // Round 66 (the round-64-measure-identity-friction report point 1): snapshots:update asks the same before it queues,
  // its own outputs left uncommitted aside.
  it("leaves snapshots:update's own outputs out of the uncommitted changes its preflight refuses", () => {
    expect(["tests/snapshots/log-verdicts.json", "docs/accuracy.md", "tests/slow/pending-costs.json"].filter(snapshotsCount)).toEqual([]);
    expect(["scripts/x.ts", "docs/journal/2026-12-08-01-x.md", "tests/x.test.ts"].every(snapshotsCount)).toBe(true);
  });

  it("lists --preflight's refusals, each to fix before anything queues", () => {
    expect(preflightProblems("main", { changed: ["docs/a.md"], stale: [] })).toEqual([]);
    const all = preflightProblems("main", { dirty: "premerge: the tree has uncommitted changes:\n M scripts/a.ts\n?? scratch/x", changed: ["packages/logs/src/a.ts"], moved: "premerge: main has 2 commit(s) changing code …", stale: ["docs/for-the-lead/x.md no longer applies"] });
    expect(all).toEqual(["the tree has uncommitted changes (M scripts/a.ts, ?? scratch/x): commit them first (premerge refuses a dirty tree)", expect.stringMatching(/^the branch changes code, kits or examples but adds no journal entry since its merge base with main: npm run journal:new/), "main has 2 commit(s) changing code …", "docs/for-the-lead/x.md no longer applies"]);
    // Round 70 (the round-68-unaided report point 2): a stale docs/journal.md, which premerge's first step refuses.
    expect(preflightProblems("main", { changed: [], stale: [], journalStale: true })).toEqual([expect.stringMatching(/^docs\/journal\.md or the journal's index is out of date .*: npm run journal, and commit$/)]);
    // Round 70 (the round-68-friction-tools report point 2): an in-game test number both sides added.
    expect(preflightProblems("main", { changed: [], stale: [], testClashes: [131] })).toEqual([expect.stringMatching(/^in-game test 131 is added both here and on main .*--renumber-test 131 <a free number>; inside the merge, add --side ours\|theirs$/)]);
  });

  it("runs the vitest steps under the shared lock as a child (a signal to premerge stops it and frees its ticket)", () => {
    expect(locked(["npx", "vitest", "run"])).toEqual(["node", "scripts/testlock.ts", "--kind", "premerge", "--who", "premerge", "--", "npx", "vitest", "run"]);
  });
});

describe("snapshots' knock-on tests (misprediction-stats report point 6)", () => {
  it("are the test files naming a changed log's fixture by its id", () => {
    const files = [
      { path: "tests/logcasts.test.ts", text: 'readLogFixture("../fixtures/pending/zmdlogs-d774d0ce7bd3.json")' },
      { path: "tests/kit-si.test.ts", text: "d774 102 s, in a comment only" },
      { path: "tests/other.test.ts", text: "zmdlogs-0eef2474a26f.json" },
    ];
    expect(testsNaming(["pending/zmdlogs-d774d0ce7bd3.json"], files)).toEqual(["tests/logcasts.test.ts"]);
    expect(testsNaming(["zmdlogs-0eef2474a26f.json", "pending/zmdlogs-d774d0ce7bd3.json"], files)).toEqual(["tests/logcasts.test.ts", "tests/other.test.ts"]);
    expect(testsNaming([], files)).toEqual([]);
  });

  // Round 27 (the 1.7 log refresh report point 6): an import's new log extends a list pinned over every log.
  it("add, when a development log is new, the tests over every development log", () => {
    const files = [
      { path: "tests/logcasts-stops.test.ts", text: "const pairs = devFixtures().flatMap(" },
      { path: "tests/kit-si.test.ts", text: 'devFixtures({ ids: ["d774"] })' },
      { path: "tests/logtools.test.ts", text: "expect(logs.length).toBe(logFixtureFiles().length);" },
      { path: "tests/marked.test.ts", text: "// a count over every development log" },
      // Round 34 (the round-36-refresh report point 6): a selection without ids still reads every log of its kind.
      { path: "tests/stage-sp.test.ts", text: 'devFixtures({ dirs: ["verified", "pending"] }).filter(({ fx }) => f(fx))' },
      { path: "tests/hitexport.test.ts", text: "devFixtures({ withOperators: [op] }).every((d) => g(d))" },
      { path: "tests/two.test.ts", text: 'devFixtures({ ids: ["6339", "7b54"] }); devFixtures({ ids: [id] })' },
    ];
    expect(testsOverEveryLog(files)).toEqual(["tests/logcasts-stops.test.ts", "tests/logtools.test.ts", "tests/marked.test.ts", "tests/stage-sp.test.ts", "tests/hitexport.test.ts"]);
  });
});

// Round 21 (backlog after round 20 point 2): snapshots:update refuses a tree whose code changed since it was queued.
describe("snapshots' code key", () => {
  it("moves with a code edit or a new file, not with its own outputs or a doc", () => {
    const dir = mkdtempSync(join(tmpdir(), "snapshots-key-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      mkdirSync(join(dir, "tests/snapshots"), { recursive: true });
      writeFileSync(join(dir, "a.ts"), "export const A = 1;\n");
      writeFileSync(join(dir, "tests/snapshots/x.json"), "{}\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      const k0 = codeKey(dir);
      writeFileSync(join(dir, "tests/snapshots/x.json"), "{\"a\": 1}\n");
      writeFileSync(join(dir, "notes.md"), "a doc\n");
      expect(codeKey(dir).key).toBe(k0.key);
      writeFileSync(join(dir, "a.ts"), "export const A = 2;\n");
      writeFileSync(join(dir, "b.ts"), "export const B = 1;\n");
      const k1 = codeKey(dir);
      expect(k1.key).not.toBe(k0.key);
      expect(codeMoved(k0, k1)).toEqual(["a.ts", "b.ts"]);
      // Round 25: the content, not HEAD (a commit of the same tree keeps the key); probes and docs/ (a tried diff) aren't code.
      git("add", ".");
      git("commit", "-q", "-m", "the same tree, committed");
      expect(codeKey(dir).key).toBe(k1.key);
      mkdirSync(join(dir, "scripts/probes/x"), { recursive: true });
      mkdirSync(join(dir, "docs/tried"), { recursive: true });
      writeFileSync(join(dir, "scripts/probes/x/p.ts"), "export {};\n");
      writeFileSync(join(dir, "docs/tried/t.diff"), "--- a\n");
      expect(codeKey(dir).key).toBe(k1.key);
      git("add", ".");
      git("commit", "-q", "-m", "a probe");
      expect(codeKey(dir).key).toBe(k1.key);
      // Round 26 (backlog after round 25 point 5): a commit's key (a measure's code) is the clean tree's.
      expect(codeKeyAt("HEAD", dir).key).toBe(k1.key);
      git("rm", "-q", "b.ts");
      expect(codeMoved(k1, codeKey(dir))).toEqual(["b.ts"]);
      expect(codeKeyAt("HEAD", dir).key).toBe(k1.key);
      mkdirSync(join(dir, "fixtures/holdout"), { recursive: true });
      writeFileSync(join(dir, "fixtures/holdout/h.json"), "{}\n");
      expect(codeMoved(k1, codeKey(dir))).toEqual(["b.ts", "1 file(s) under fixtures/holdout/ (not named)"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
// Round 54 (the round-53-stage report point 2): an at-commit worktree links data/'s submodules as folders, which git
// reports as changed; codeKey keeps HEAD's gitlink for them (round 53's f2e6e7a), where it read the folder (EISDIR).
describe("snapshots' code key on an at-commit tree", () => {
  it("keeps a gitlink linked as a folder at HEAD's commit", () => {
    const dir = mkdtempSync(join(tmpdir(), "snapshots-gitlink-"));
    const linked = mkdtempSync(join(tmpdir(), "snapshots-linked-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      writeFileSync(join(dir, "a.ts"), "export const a = 1;\n");
      git("add", ".");
      git("update-index", "--add", "--cacheinfo", `160000,${"1".repeat(40)},data/sub`);
      git("commit", "-q", "-m", "base");
      writeFileSync(join(linked, "x.json"), "{}\n");
      mkdirSync(join(dir, "data"), { recursive: true });
      symlinkSync(linked, join(dir, "data/sub"));
      expect(git("diff", "HEAD", "--name-only")).toContain("data/sub");
      expect(codeKey(dir).key).toBe(codeKeyAt("HEAD", dir).key);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      rmSync(linked, { recursive: true, force: true });
    }
  });
});
describe("snapshots:update --from-measure", () => {
  it("takes only a complete measure's directory, with its files", () => {
    const dir = mkdtempSync(join(tmpdir(), "snapshots-measure-"));
    try {
      expect(measuredCode(dir)).toMatchObject({ problem: expect.stringContaining(MEASURED_CODE) });
      writeFileSync(join(dir, MEASURED_CODE), JSON.stringify({ commit: "abc", key: "k", paths: [["a.ts", "1"]] }));
      expect(measuredCode(dir)).toMatchObject({ problem: expect.stringContaining("log-verdicts.json") });
      for (const f of ["log-verdicts.json", "log-verdicts-pending.json", "log-verdicts-holdout.json"]) writeFileSync(join(dir, f), "{}\n");
      const m = measuredCode(dir);
      expect("problem" in m ? m.problem : m.key).toBe("k");
      // Round 52 (the round-49-held-back report point 1): a variant's record names its variant in the refusal's label.
      writeFileSync(join(dir, MEASURED_CODE), JSON.stringify({ commit: "abcdef0123456789", variant: "patch:/w/scratch/a.diff", key: "k2", paths: [] }));
      expect(measuredCode(dir)).toMatchObject({ key: "k2", commit: "abcdef0123456789", label: "abcdef012 with its variant /w/scratch/a.diff" });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 52: a variant's record is its worktree's code on disk (the patch uncommitted), which equals the key of a
  // commit holding the same files: the tree that commits the kept patch is taken.
  it("keys a patched tree on disk as the commit of the same files", () => {
    const dir = mkdtempSync(join(tmpdir(), "snapshots-variant-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      writeFileSync(join(dir, "a.ts"), "export const a = 1;\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "a.ts"), "export const a = 2;\n");
      writeFileSync(join(dir, "b.ts"), "export const b = 1;\n");
      const onDisk = codeKey(dir);
      git("add", ".");
      git("commit", "-q", "-m", "kept");
      expect(codeKeyAt("HEAD", dir).key).toBe(onDisk.key);
      expect(codeKeyAt("HEAD~1", dir).key).not.toBe(onDisk.key);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 35 (the round-37-one-sided report point 1): a test committed after the measure doesn't refuse it; a helper does.
  it("leaves test files out of the comparison with the measure's code, not tests/helpers/", () => {
    const m = { paths: new Map([["packages/a.ts", "1"], ["tests/x.test.ts", "2"], ["tests/helpers/h.ts", "3"]]) };
    expect(measureMoved(m, { paths: new Map([...m.paths, ["tests/new.test.ts", "4"], ["tests/slow/y.test.ts", "5"]]) })).toEqual([]);
    expect(measureMoved(m, { paths: new Map([...m.paths, ["tests/helpers/h.ts", "9"], ["tests/logverdicts.ts", "6"]]) })).toEqual(["tests/helpers/h.ts", "tests/logverdicts.ts"]);
    expect(measureMoved(m, { paths: new Map([...m.paths, ["packages/a.ts", "8"]]) })).toEqual(["packages/a.ts"]);
    expect([notMeasured("tests/a.test.ts"), notMeasured("tests/helpers/b.test.ts"), notMeasured("tests/helpers/c.ts")]).toEqual([true, false, false]);
  });

  // Round 71 (the round-70-unaided-views report point 1): the plain run's watch leaves out the test files it doesn't run.
  it("watches the suites the plain run runs, not the other test files", () => {
    const q = { paths: new Map([["packages/a.ts", "1"], ["tests/x.test.ts", "2"], ["tests/logs.test.ts", "3"], ["tests/slow/logs-pending-1.test.ts", "4"]]) };
    expect(runMoved(q, { paths: new Map([...q.paths, ["tests/x.test.ts", "9"], ["tests/slow/y.test.ts", "5"]]) })).toEqual([]);
    expect(runMoved(q, { paths: new Map([...q.paths, ["tests/logs.test.ts", "9"], ["tests/slow/logs-pending-1.test.ts", "8"], ["tests/helpers/h.ts", "7"]]) })).toEqual(["tests/helpers/h.ts", "tests/logs.test.ts", "tests/slow/logs-pending-1.test.ts"]);
    expect([runReads("tests/kits.test.ts"), runReads("tests/examples.test.ts"), runReads("tests/a.test.ts"), runReads("tests/slow/logs-pending-12.test.ts"), runReads("tests/slow/pending.ts")]).toEqual([true, true, false, true, true]);
  });
});

// Round 28 (the hover report point 5): the suites write into a staging directory, published at the end by renames.
describe("snapshots:update's staging", () => {
  it("publishes every staged file, and nothing when a suite left a file empty", () => {
    const root = mkdtempSync(join(tmpdir(), "snapshots-stage-"));
    try {
      const [stage, dir] = [join(root, "stage"), join(root, "snapshots")];
      mkdirSync(stage);
      mkdirSync(dir);
      writeFileSync(join(dir, "a.json"), '{"x": 1}\n');
      writeFileSync(join(dir, "b.json"), '{"y": 1}\n');
      writeFileSync(join(stage, "a.json"), '{"x": 2}\n');
      writeFileSync(join(stage, "b.json"), "{}\n");
      expect(publishStaged(stage, dir, ["a.json", "b.json"])).toBe(1);
      expect(readFileSync(join(dir, "a.json"), "utf8")).toBe('{"x": 1}\n');
      writeFileSync(join(stage, "b.json"), '{"y": 2}\n');
      expect(publishStaged(stage, dir, ["a.json", "b.json"])).toBe(0);
      expect([readFileSync(join(dir, "a.json"), "utf8"), readFileSync(join(dir, "b.json"), "utf8")]).toEqual(['{"x": 2}\n', '{"y": 2}\n']);
      expect(readdirSync(dir).sort()).toEqual(["a.json", "b.json"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Round 28: a suite step's pass at a tree is kept, and a premerge of the same tree doesn't run it again.
describe("premerge's kept passes", () => {
  it("finds the latest pass of a step at a tree, and none at another tree or step", () => {
    const root = mkdtempSync(join(tmpdir(), "premerge-passes-"));
    try {
      const file = join(root, "passes.jsonl");
      expect(findPass(file, "test", "t1")).toBeUndefined();
      recordPass(file, { step: "test", tree: "t1", at: 1, worktree: "w1" });
      recordPass(file, { step: "logs", tree: "t1", at: 2, worktree: "w1" });
      recordPass(file, { step: "test", tree: "t1", at: 3, worktree: "w2" });
      expect(findPass(file, "test", "t1")).toMatchObject({ at: 3, worktree: "w2" });
      expect(findPass(file, "test", "t2")).toBeUndefined();
      expect(findPass(file, "tools", "t1")).toBeUndefined();
      expect(findPass(file, "test", undefined)).toBeUndefined();
      expect([...REUSED].sort()).toEqual(["logs", "test"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
