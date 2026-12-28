// scripts/lint-changed.ts's steps, and the type errors scripts/typecheck-scratch.ts finds.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { againDetail, borderEntries, borderPlaces, brokenExamples, budgetedTests, budgetWords, changedKitIds, closingLines, eslintSummary, examplesDue, failingDetail, restLines, fixtureDataStep, helperReachLines, inPaths, journalNote, judged, keepRecord, lintArgs, logReachLine, moveSources, namesTests, ownTest, planningReach, recordedFiles, registryRuns, rerunLine, runErrors, typeErrorsIn, vitestWithRerun, type VitestRunner } from "../scripts/lint-changed.ts";
import type { RunRecord } from "../scripts/vitest-progress.ts";
import { fixtureDataOffenders, takersOf } from "../scripts/fixture-data-scan.ts";
import { missingJournal } from "../scripts/premerge.ts";
import { registryChecks } from "../scripts/registry-checks.ts";
import { examplesLines, inSmoke, movesFights } from "../scripts/smoke.ts";
import { namedTestsOf, passedBefore, passKey, sameInputs, textAt } from "../scripts/test-inputs.ts";
import { typeErrors } from "../scripts/typecheck-scratch.ts";
import { testTimeout, TIMEOUT_ENV } from "./helpers/timeout.ts";

const ROOT = resolve(import.meta.dirname, "..");

// Round 62 (the round-61-liino report point 1): a changed kit file's chooses that roll in the log check, by its id.
describe("lint:changed's kit chooses", () => {
  it("reads the ids of the changed operator and equipment kit files", () => {
    expect(changedKitIds(["packages/data/kits/operators/chr_0035_liino.json", "packages/data/kits/equipment/suit_agi01.json", "packages/data/kits/README.md", "packages/data/kits/operators/chr_9999_gone.json", "scripts/x.ts"])).toEqual(["chr_0035_liino", "suit_agi01"]);
  });
});

describe("lint:changed's check of what a change hands the lean core", () => {
  const rust = [
    "#[derive(Deserialize)]",
    '#[serde(deny_unknown_fields, rename_all = "camelCase")]',
    "pub struct Hold {",
    "    /// Says how long: so many frames.",
    "    pub all_of_it: Frame,",
    "    #[serde(default)]",
    "    by: Option<OperatorId>,",
    "}",
    "",
    "struct Own {",
    "    unread: Frame,",
    "}",
    "",
    "#[derive(Clone, Deserialize)]",
    "enum What {",
    "    Calm,",
    "    ChangeAll(Hold),",
    "    Lasts {",
    "        for_ever: bool,",
    "    },",
    "}",
    "",
  ].join("\n");

  it("finds the fields and the variants that hold something, by their names in JSON", () => {
    expect(borderEntries(rust)).toEqual(["Hold.allOfIt", "Hold.by", "What.changeAll", "What.lasts", "What.forEver"]);
  });

  it("finds those of the core's own sources", () => {
    const entries = ["border.rs", "model.rs", "watched.rs"].flatMap((file) => borderEntries(readFileSync(join(ROOT, "packages/lean/core/src", file), "utf8")));
    for (const entry of ["Order.endState", "Player.watched", "Model.fightFrames", "SeenCast.byItself", "What.staggered", "What.stops"]) expect(entries).toContain(entry);
    expect(entries).not.toContain("Report.buffs");
  });

  it("asks for the places of the new ones, not of a type that moved to another file", () => {
    expect(borderPlaces([rust, ""], ["", rust])).toBeUndefined();
    const more = rust.replace("    by:", "    by_whom: OperatorId,\n    by:").replace("    Lasts {", "    Ends(Frame),\n    Lasts {");
    expect(borderPlaces([rust], [more])).toBe("\\.(byWhom|ends)\\b");
    expect(new RegExp(borderPlaces([rust], [more]) as string).test(".by.watched[][].hold.byWhom")).toBe(true);
  });
});

// Round 70 (the round-69-census report points 4 and 5): the examples for an engine timing change; a restored file's
// pass record.
describe("lint:changed's examples and pass record", () => {
  it("plays the examples for a kit file or the engine's timing rules, and says which", () => {
    expect(examplesDue(["scripts/x.ts", "packages/engine/src/damage.ts", "packages/data/kits/README.md"])).toBeUndefined();
    expect(examplesDue(["packages/data/kits/operators/chr_0035_liino.json"])).toBe("kit files");
    expect(examplesDue(["packages/engine/src/timeline/teammates.ts", "packages/engine/src/assumptions.ts"])).toBe("the engine's timing rules (packages/engine/src/timeline/teammates.ts, packages/engine/src/assumptions.ts)");
    expect(examplesDue(["packages/data/kits/equipment/suit_agi01.json", "packages/engine/src/timeline/a.ts", "packages/engine/src/timeline/b.ts", "packages/engine/src/timeline/c.ts", "packages/engine/src/timeline/d.ts"])).toBe("kit files and the engine's timing rules (packages/engine/src/timeline/a.ts, packages/engine/src/timeline/b.ts, packages/engine/src/timeline/c.ts, … 1 more)");
  });

  it("records the checked files and a TypeScript file restored to the merge base's text", () => {
    const atBase = (f: string) => f === "packages/engine/src/timeline/teammates.ts";
    expect(recordedFiles(["scripts/a.ts"], ["scripts/a.ts", "packages/engine/src/timeline/teammates.ts", "packages/engine/src/timeline/other.ts", "docs/x.md"], atBase)).toEqual(["packages/engine/src/timeline/teammates.ts", "scripts/a.ts"]);
  });
});

// Round 68 (the round-66-friction-tools report point 2): a comment's cost showed only at the hand-back's --log-reach.
describe("lint:changed's log reach line", () => {
  it("says nothing where the pending logs' check reads the same inputs, and names the first files where it doesn't", () => {
    expect(logReachLine({ same: true, reasons: [] }, "72f476854a")).toBeUndefined();
    const reasons = ["closure a.ts", "closure b.ts", "closure c.ts", "closure d.ts", "shared e.json"];
    expect(logReachLine({ same: false, reasons }, "72f476854a")).toBe("lint:changed: this branch reaches the pending logs' check (closure a.ts, closure b.ts, closure c.ts, closure d.ts, … 1 more): snapshots:update runs its pending step and premerge the logs suite (node scripts/test-inputs.ts --log-reach --since 72f476854; a comment alone reaches nothing)");
  });

  // Round 72 (the round-71-guard-registries report point 3): a test-only flag in tests/snapshot.ts reached the log check.
  it("names the pending log test that reaches a tests/ or scripts/ file of the reach, and its import path", () => {
    const chains: Record<string, readonly string[]> = { "tests/snapshot.ts": ["tests/slow/logs-pending-1.test.ts", "tests/slow/pending.ts", "tests/snapshot.ts"] };
    const lines = helperReachLines(["closure packages/logs/src/stage.ts", "closure tests/snapshot.ts", "closure tests/slow/logs-pending-2.test.ts", "closure scripts/accuracy.ts", "shared tests/x.json"], (f) => chains[f]);
    expect(lines).toEqual([
      "lint:changed: tests/snapshot.ts is in the pending logs' check through tests/slow/logs-pending-1.test.ts → tests/slow/pending.ts → tests/snapshot.ts: an edit of its code there replays the pending logs (a test-only change belongs in the test file that needs it)",
      "lint:changed: scripts/accuracy.ts is in the pending logs' check through a pending log test's closure: an edit of its code there replays the pending logs (a test-only change belongs in the test file that needs it)",
    ]);
  });

  // Round 71 (the round-70-unaided-variants report point 2): a planning/ file in the reach is a FAIL of its own.
  it("names the planning/ files a reach lists, which the log check never imports", () => {
    expect(planningReach(["closure packages/engine/src/planning/policy.ts", "closure packages/engine/src/timeline/drivers.ts", "shared packages/engine/src/planning/x.json"])).toEqual(["packages/engine/src/planning/policy.ts"]);
    expect(planningReach(["closure packages/logs/src/stage.ts"])).toEqual([]);
  });
});

// Round 64 (the round-62-views-kit-checks report point 1): a failed ESLint step sat at line 4, a dozen passing steps
// after it, and the output's tail read the same on a pass and a fail.
// Round 71 (the batch-6-mimino report point 1): Mimino's delayed triggers failed a kit-walking test only at premerge.
describe("lint:changed's registry checks of a kit change", () => {
  it("runs every kit-walking test on a kit file's change, the whole-file ones in one vitest run", () => {
    const due = registryChecks(["packages/data/kits/operators/chr_0039_mimino.json"]);
    expect(due.map((c) => c.test)).toEqual(expect.arrayContaining(["tests/kit-delayed-conditions.test.ts", "tests/kits.test.ts", "tests/kits-priority.test.ts", "tests/trigger-index.test.ts", "tests/skill-specification.test.ts", "tests/finisher-gate.test.ts", "tests/data-versions.test.ts", "tests/batch4-dive.test.ts", "tests/batch4-data.test.ts", "tests/timeline.test.ts", "tests/engine-assumptions.test.ts", "tests/kit-edit.test.ts"]));
    const runs = registryRuns(due);
    expect(runs.filter((r) => r.names === ".")).toHaveLength(1);
    expect(runs[0]?.tests).toEqual(expect.arrayContaining(["tests/kit-delayed-conditions.test.ts", "tests/kits.test.ts", "tests/kit-edit.test.ts"]));
    expect(runs.find((r) => r.tests[0] === "tests/timeline.test.ts")?.names).toBe("every operator's ultimate is an ultimate's specification");
    expect(registryRuns([])).toEqual([]);
  });
});

// Round 72 (the round-71-guard-registries report point 1 and three other round-71 reports): a file that only timed out
// under load failed lint:changed, and the commit guard then refused the commit.
describe("lint:changed's timeout re-run", () => {
  const run = (r: Partial<RunRecord>): RunRecord => ({ ended: true, unhandled: [], passed: [], failed: [], failing: [], timedOut: [], ...r });
  const fake = (...outcomes: ReturnType<VitestRunner>[]) => {
    const calls: (readonly string[])[] = [];
    const envs: (Readonly<Record<string, string>> | undefined)[] = [];
    const runner: VitestRunner = (args, env) => {
      calls.push(args);
      envs.push(env);
      return outcomes[calls.length - 1] as ReturnType<VitestRunner>;
    };
    return { runner, calls, envs };
  };
  const [a, b] = ["tests/a.test.ts", "tests/b.test.ts"];
  const late = run({ passed: [b], failed: [a], failing: [{ what: `${a} > t` }], timedOut: [a] });

  it("re-runs the files that only timed out alone with a 300 s timeout, and counts a pass there as a pass", () => {
    const { runner, calls, envs } = fake({ status: 1, run: late }, { status: 0, run: run({ passed: [a] }) });
    const said: string[] = [];
    expect(vitestWithRerun([a, b], ["-t", "x"], runner, (l) => said.push(l))).toEqual({ status: 0, rerun: [a], again: [], run: run({ passed: [b, a] }) });
    expect(said).toEqual(["lint:changed: only timeouts failed (tests/a.test.ts); re-running those files alone with a 300 s timeout (premerge's rule)"]);
    expect(calls[1]).toEqual(["--testTimeout=300000", "--hookTimeout=300000", "tests/a.test.ts", "-t", "x"]);
    // Round 73 (the round-72-lint-guard report point 1): the re-run lifts a test's own timeout argument too.
    expect(envs).toEqual([undefined, { [TIMEOUT_ENV]: "300000" }]);
    expect(testTimeout(30_000, envs[1])).toBe(300_000);
    expect(rerunLine(["tests/a.test.ts"])).toMatch(/^lint:changed: TIMEOUT \(passed alone\): tests\/a\.test\.ts: /);
    expect(rerunLine([])).toBeUndefined();
  });

  it("fails a real failure at once, and a file that times out again alone", () => {
    const failed = { status: 1, run: run({ passed: [b], failed: [a], failing: [{ what: `${a} > t` }] }) };
    const real = fake(failed);
    expect(vitestWithRerun([a, b], [], real.runner)).toEqual({ ...failed, rerun: [], again: [] });
    expect(real.calls).toHaveLength(1);
    const hang = fake({ status: 1, run: late }, { status: 1, run: { ...late, passed: [] } });
    expect(vitestWithRerun([a, b], [], hang.runner, () => {})).toEqual({ status: 1, rerun: [], again: [a], run: late });
    expect(againDetail([a])).toMatch(/timed out again alone with a 300 s timeout: a hang the change made/);
  });

  // A review of round 110: `passed` was the files asked for, so a file vitest left out (its config excludes it) passed.
  it("takes the files that passed from the run alone, not from what it was asked to run", () => {
    expect(vitestWithRerun([a, b], [], fake({ status: 0, run: run({ passed: [a] }) }).runner).run.passed).toEqual([a]);
  });

  // Round 110 (the round-84-b-speed-tools-lock-copies report point 3): the closing line listed the ten files it ran.
  it("names the tests that failed, not the files it ran, and the command that runs their files alone", () => {
    const failing = (...whats: string[]) => whats.map((what) => ({ what }));
    expect(failingDetail(failing(`${a} > a one`, `${a} > a three`, `${b} > (file)`), [])).toBe(`${a} > a one; ${a} > a three; ${b} > (file): npx vitest run ${a} ${b}`);
    expect(failingDetail(failing(...[1, 2, 3, 4, 5, 6, 7].map((n) => `${a} > t${n}`)), [])).toMatch(/t5; … 2 more: npx vitest run tests\/a\.test\.ts$/);
    expect(failingDetail([{ what: "(unhandled)", error: "boom" }, ...failing(`${a} > t`)], [a, b])).toBe(`(unhandled): boom; ${a} > t: npx vitest run ${a} ${b}`);
    expect(failingDetail([], [a, b])).toBe(`vitest failed and named nothing: npx vitest run ${a} ${b}`);
  });
});

// Round 110 (the round-91-melee-hit-stops report point 2): a new failure among those a later commit mends.
describe("lint:changed's expected failures (--expect)", () => {
  it("leaves the failures no words name, and reads the stopped examples from smoke's lines", () => {
    const failing = [
      { what: "tests/examples.test.ts > plays estella: whole", error: "it moved from its snapshot" },
      { what: "tests/policy-stepping.test.ts > wakes at a stop's end", error: "expected 3 to be 4" },
    ];
    expect(judged(failing, ["plays estella: whole"])).toEqual({ left: [failing[1]], expected: [failing[0]], fails: true });
    expect(judged(failing, ["tests/examples.test.ts"])).toEqual({ left: [failing[1]], expected: [failing[0]], fails: true });
    expect(judged(failing, [])).toEqual({ left: failing, expected: [], fails: true });
    expect(judged(failing, ["tests/examples.test.ts", "at a stop's end"])).toEqual({ left: [], expected: failing, fails: false });
    const play = (file: string, error: string | null) => ({ file, error }) as Parameters<typeof examplesLines>[0][number];
    const lines = examplesLines([play("a.scenario.json", "step 3 can't start"), play("b.scenario.json", null)], () => ["tests/a.test.ts"]);
    expect(brokenExamples(lines.join("\n"))).toEqual([{ what: "examples/a.scenario.json", error: "step 3 can't start" }]);
  });

  // Round 127 (the round-124-ultimates-in-turn report point 5, and its review): a failure by its error's words.
  it("takes a failure's error only with its file", () => {
    const failing = [
      { what: "tests/examples.test.ts > plays estella", error: "isn't available at frame 256" },
      { what: "tests/kit-si.test.ts > Si's battle skill heals", error: "Error: examples/estella-si.scenario.json: Si combo isn't available at frame 90" },
      { what: "examples/si.scenario.json", error: "Si combo isn't available at frame 90" },
    ];
    const left = (words: string) => judged(failing, [words]).left.map((f) => f.what.split(" > ")[0]);
    const [examples, kit, si] = ["tests/examples.test.ts", "tests/kit-si.test.ts", "examples/si.scenario.json"];
    expect(left("plays estella")).toEqual([kit, si]);
    expect(left("estella")).toEqual([kit, si]);
    expect(left("isn't available at frame")).toEqual([examples, kit, si]);
    expect(left("tests/examples.test.ts: isn't available at frame")).toEqual([kit, si]);
    expect(left("examples/si.scenario.json: isn't available")).toEqual([examples, kit]);
    // Another error of the file named, the file without words, and another file's name inside the error.
    for (const words of ["tests/examples.test.ts: moved", "tests/examples.test.ts: ", "examples/estella-si.scenario.json: Si combo"]) expect(left(words)).toEqual([examples, kit, si]);
  });

  // A review of round 110: an unhandled error beside an expected failure passed.
  it("expects no error a test didn't catch, no run cut short, and no failure without a name", () => {
    const errors = runErrors({ ended: false, unhandled: ["plays estella"] });
    expect(errors).toEqual([{ what: "(unhandled)", error: "plays estella" }, { what: "(the run stopped before its end)" }]);
    const failing = [{ what: "tests/examples.test.ts > plays estella" }];
    expect(judged(failing, ["plays estella"], errors)).toEqual({ left: errors, expected: failing, fails: true });
    expect(runErrors({ ended: true, unhandled: [] })).toEqual([]);
    expect(judged([], ["plays estella"]).fails).toBe(true);
  });
});

// Round 132: the files a run leaves stood by name in the middle of the output, and premerge found their failures.
describe("lint:changed's closing lines for what has no pass", () => {
  const times = new Map([["tests/slow/a.test.ts", 24], ["tests/slow/b.test.ts", 377], ["tests/c.test.ts", 45]]);
  it("gives a few quick files' commands, and one run of both suites for more", () => {
    expect(restLines(false, ["tests/slow/a.test.ts", "tests/c.test.ts"], times)).toEqual([
      "lint:changed: 2 test file(s) the change reaches have no pass at this code, ~69 s in one thread:",
      "  npx vitest run tests/c.test.ts",
      "  npx vitest run --config vitest.logs.config.ts tests/slow/a.test.ts",
    ]);
    const [line, command, ...more] = restLines(false, ["tests/slow/a.test.ts", "tests/slow/b.test.ts"], times);
    expect(line).toMatch(/^lint:changed: 2 test file\(s\) .* ~7 min /);
    expect(command).toMatch(/^ {2}node scripts\/premerge\.ts --only test,logs {3}\(/);
    expect(more).toEqual([]);
    expect(restLines(false, [], times)).toEqual([]);
  });

  it("asks for the whole suite where scripts call what changed as they start, for both where a slow file is left too", () => {
    const started = new Map([["printHelp", 129]]);
    const [line, command, ...more] = restLines(false, ["tests/c.test.ts"], times, started);
    expect(line).toMatch(/^lint:changed: scripts call what changed as they start: printHelp \(129\)\./);
    expect(command).toMatch(/^ {2}node scripts\/premerge\.ts --only test {3}\(/);
    expect(more).toEqual([]);
    expect(restLines(false, ["tests/slow/a.test.ts"], times, started)[1]).toMatch(/ --only test,logs {3}\(/);
    expect(restLines(true, [], times, started)).toEqual(restLines(true, [], times));
  });

  it("asks for smoke, then both suites, where the change moves fights: a timing rule, a kit, the lean core", () => {
    // Also where no test it names is left: those it can turn are the ones it doesn't name.
    for (const rest of [[], ["tests/c.test.ts"]]) expect(restLines(true, rest, times).slice(1).map((l) => l.trim().split("   ")[0])).toEqual(["npm run smoke", "node scripts/premerge.ts --only test,logs"]);
    expect(["packages/engine/src/timeline/clock.ts", "packages/data/kits/operators/chr_0016_laevat.json", "packages/lean/src/compiler/acting.ts", "packages/lean/core/src/gates.rs", "packages/lean/src/contribution.ts", "packages/engine/src/planning/policy.ts", "docs/a.md"].map(movesFights)).toEqual([true, true, true, true, false, false, false]);
    // The searches over lists and slots, which a kit's change broke unseen (round 129).
    expect(["tests/slot-run.test.ts", "tests/rule-searches.test.ts", "tests/repair.test.ts", "tests/unaided.test.ts"].map((t) => inSmoke(t))).toEqual([true, true, true, false]);
  });
});

// Round 110 (the round-84-c-rules report point 5): every point's commit ran the same slow test files again.
describe("lint:changed's passes at the same inputs", () => {
  const strict = 'process.env["EFSIM_SNAPSHOTS_STRICT"]';
  it("takes premerge's pass, a pass of the whole file and one of the same tests, and no other", () => {
    const k = { file: "tests/a.test.ts", key: "k1" };
    const kept = (...keys: string[]) => new Map([[k.file, new Map(keys.map((x) => [x, 1]))]]);
    expect(passedBefore(kept("k1"), k, ".", "")).toBe(true);
    expect(passedBefore(kept("k1"), k, "one|two", "")).toBe(true);
    expect(passedBefore(kept(passKey("k1", "one|two", "")), k, "one|two", "")).toBe(true);
    expect(passedBefore(kept(passKey("k1", "one|two", "")), k, "one", "")).toBe(false);
    expect(passedBefore(kept(passKey("k1", "one|two", "")), k, ".", "")).toBe(false);
    expect(passedBefore(kept("k2"), k, ".", "")).toBe(false);
    expect(passedBefore(new Map(), k, ".", "")).toBe(false);
  });

  it("keeps a pass premerge would check harder under a key premerge doesn't read", () => {
    expect(passKey("k1", ".", "")).toBe("k1");
    expect(passKey("k1", ".", strict)).not.toBe("k1");
    expect(passedBefore(new Map([["tests/kits.test.ts", new Map([[passKey("k1", ".", strict), 1]])]]), { file: "tests/kits.test.ts", key: "k1" }, "one", strict)).toBe(true);
  });

  it("keeps no pass of a file whose inputs were edited while it ran", () => {
    const before = [{ file: "a", key: "1" }, { file: "b", key: "2" }, { file: "c", key: "3" }];
    expect(sameInputs(before, [{ file: "a", key: "1" }, { file: "b", key: "9" }])).toEqual([{ file: "a", key: "1" }]);
  });
});

// Round 73 (the round-72-rules-tools report point 1): one point's failing test failed every lint:changed run, and the
// commit guard refused an unrelated point's commit; `--paths` checks a commit's files alone.
describe("lint:changed --paths", () => {
  it("reads the base, the budget and the paths up to the next option", () => {
    expect(lintArgs([])).toEqual({ base: "main", budgetS: 30, expect: [] });
    expect(lintArgs(["HEAD~2", "--named-budget", "0"])).toEqual({ base: "HEAD~2", budgetS: 0, expect: [] });
    expect(lintArgs(["--paths", "./scripts/a.ts", "tests/", "--named-budget", "5", "dev"])).toEqual({ base: "dev", budgetS: 5, expect: [], paths: ["scripts/a.ts", "tests/"] });
    expect(lintArgs(["--expect", "a b", "--expect", "c", "dev"])).toEqual({ base: "dev", budgetS: 30, expect: ["a b", "c"] });
    for (const bad of [["--expect"], ["--expect", " "], ["--expect", "--paths", "a"]]) expect(() => lintArgs(bad)).toThrow(/--expect takes words/);
    expect(lintArgs(["--paths", "/r/scripts/b.ts"], "/r").paths).toEqual(["scripts/b.ts"]);
    expect(() => lintArgs(["--paths", "--named-budget", "5"])).toThrow(/--paths takes the files/);
    expect(inPaths(["scripts/a.ts", "tests/"], "scripts/a.ts") && inPaths(["tests/"], "tests/x/y.test.ts")).toBe(true);
    expect(inPaths(["scripts/a.ts"], "scripts/a.tsx") || inPaths(["tests/"], "testsx.ts")).toBe(false);
  });

  it("writes the guard's record after a pass alone, a scoped one's files over the last record's", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-lint-record-"));
    const file = join(dir, "scratch/record.json");
    const kept = () => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { files: unknown }).files : undefined);
    try {
      keepRecord([{ step: "eslint" }], { files: { "a.ts": "1" } }, false, file);
      expect(kept()).toBeUndefined();
      keepRecord([], { files: { "a.ts": "1", "b.ts": "2" } }, true, file);
      expect(kept()).toEqual({ "a.ts": "1", "b.ts": "2" });
      keepRecord([{ step: "eslint" }], { files: { "b.ts": "3" } }, true, file);
      expect(kept()).toEqual({ "a.ts": "1", "b.ts": "2" });
      keepRecord([], { files: { "b.ts": "3", "c.ts": "4" } }, true, file);
      expect(kept()).toEqual({ "a.ts": "1", "b.ts": "3", "c.ts": "4" });
      keepRecord([], { files: { "c.ts": "4" } }, false, file);
      expect(kept()).toEqual({ "c.ts": "4" });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Round 72 (the round-71-versions-casts-leadfiles report point 4): the fixture-data rule surfaced only in a full run.
describe("lint:changed's fixture-data step", () => {
  it("scans for a changed packages/logs/src module and names each offender, the scan's own text", () => {
    let scanned = 0;
    const offenders = () => {
      scanned++;
      return ["entityevents.ts entityEventKind: doesn't start with data = fixtureData(data, fx)"];
    };
    expect(fixtureDataStep(["scripts/x.ts", "packages/logs/src/README.md"], offenders)).toEqual({ lines: [] });
    expect(scanned).toBe(0);
    const got = fixtureDataStep(["packages/logs/src/entityevents.ts"], offenders);
    expect(got.lines).toEqual(["lint:changed: fixture data: packages/logs/src/entityevents.ts entityEventKind: doesn't start with data = fixtureData(data, fx)"]);
    expect(got.failed?.step).toBe("the fixture-data rule (1 function)");
    expect(fixtureDataStep(["packages/logs/src/entityevents.ts"], () => [])).toEqual({ lines: [] });
  });

  it("finds a function that takes the data and a fixture and reads the data before fixtureData", () => {
    const text = ["export function kindOf(data: GameData, fx: LogFixture, at: number): string {", "  const k = data.kits;", "  data = fixtureData(data, fx);", "  return k;", "}", ""].join("\n");
    expect(fixtureDataOffenders(takersOf("x.ts", text))).toEqual(["x.ts kindOf: doesn't start with data = fixtureData(data, fx)"]);
    expect(fixtureDataOffenders(takersOf("x.ts", text.replace("  const k = data.kits;\n  data = fixtureData(data, fx);", "  data = fixtureData(data, fx);\n  const k = data.kits;")))).toEqual([]);
  });
});

// Round 72 (the round-71-measure-queue report point 1): a test quoting a split's source path failed only at premerge.
describe("lint:changed's move sources", () => {
  it("takes a changed file whose top-level name an added file now declares in its place", () => {
    const before: Record<string, string> = { "scripts/measure.ts": "const ROOT = 1;\nexport function ticketOf() {}\nexport function plain() {}\n", "scripts/other.ts": "export function plain() {}\n" };
    const now: Record<string, string> = { "scripts/measure.ts": "const ROOT = 1;\nexport function plain() {}\n", "scripts/other.ts": "export function plain() { return 1; }\n", "scripts/measure-queue.ts": "const ROOT = 1;\nexport function ticketOf() {}\n" };
    expect(moveSources(["scripts/measure-queue.ts"], ["scripts/measure.ts", "scripts/other.ts", "scripts/measure-queue.ts"], (f) => now[f] ?? "", (f) => before[f] ?? "")).toEqual(["scripts/measure.ts"]);
    expect(moveSources([], ["scripts/measure.ts"], (f) => now[f] ?? "", (f) => before[f] ?? "")).toEqual([]);
  });
});

describe("lint:changed's closing lines", () => {
  it("ends with a line per failed step and the verdict", () => {
    expect(closingLines([])).toEqual(["EFSIM-DONE lint-changed pass"]);
    expect(closingLines([{ step: "eslint", detail: "1 error: tests/a.test.ts:155 no-regex-spaces" }, { step: "npx tsc --noEmit" }])).toEqual(["lint:changed: FAIL: eslint (1 error: tests/a.test.ts:155 no-regex-spaces)", "lint:changed: FAIL: npx tsc --noEmit", "EFSIM-DONE lint-changed fail"]);
  });

  it("reads ESLint's stylish report as its errors' files, lines and rules", () => {
    const text = ["", "/r/tests/a.test.ts", "  155:10  error    Spaces are hard to count. Use {2}  no-regex-spaces", "  160:1   warning  Unused directive                   ", "", "/r/scripts/b.ts", "  3:7  error  'x' is assigned a value but never used  @typescript-eslint/no-unused-vars", "", "✖ 3 problems (2 errors, 1 warning)", ""].join("\n");
    expect(eslintSummary(text, "/r")).toBe("2 errors: tests/a.test.ts:155 no-regex-spaces, scripts/b.ts:3 @typescript-eslint/no-unused-vars");
    expect(eslintSummary("", "/r")).toBeUndefined();
  });
});

// Round 64 (the round-62-measure-reach report point 1): tests/identity.test.ts pinned a changed script's labels and
// failed only at premerge.
describe("lint:changed's tests naming a changed declaration", () => {
  it("takes a script's or a package's source, not a test, a doc or scratch/", () => {
    expect(["scripts/identity.ts", "packages/logs/src/onesided.ts", "packages/engine/test/x.test.ts", "packages/logs/test/helpers.ts", "tests/a.test.ts", "scratch/x.ts", "docs/a.md", "scripts/probes/x/y.ts"].filter(namesTests)).toEqual(["scripts/identity.ts", "packages/logs/src/onesided.ts", "scripts/probes/x/y.ts"]);
  });

  it("runs the quickest within the budget and names the rest", () => {
    const times = new Map([["tests/a.test.ts", 4], ["tests/b.test.ts", 20], ["tests/c.test.ts", 40]]);
    expect(budgetedTests(["tests/c.test.ts", "tests/b.test.ts", "tests/a.test.ts", "tests/new.test.ts"], times, 30)).toEqual({
      run: ["tests/a.test.ts", "tests/new.test.ts"],
      left: ["tests/b.test.ts", "tests/c.test.ts"],
      own: [],
    });
    expect(budgetedTests(["tests/a.test.ts"], times, 0).run).toEqual([]);
  });

  // Round 68 (the round-66-tests-reach report point 2): the changed script's own test file was never run here.
  it("runs a changed source's own test file first, beside the budget", () => {
    const times = new Map([["tests/test-inputs.test.ts", 17], ["tests/decisions.test.ts", 22], ["tests/a.test.ts", 4], ["tests/test-inputs-cases.test.ts", 3]]);
    const r = budgetedTests(["tests/decisions.test.ts", "tests/a.test.ts", "tests/test-inputs.test.ts", "tests/test-inputs-cases.test.ts"], times, 10, ["scripts/test-inputs.ts"]);
    expect(r.run).toEqual(["tests/test-inputs-cases.test.ts", "tests/test-inputs.test.ts", "tests/a.test.ts"]);
    expect(r.own).toEqual(["tests/test-inputs-cases.test.ts", "tests/test-inputs.test.ts"]);
    expect(r.left).toEqual(["tests/decisions.test.ts"]);
    expect(ownTest("tests/test-inputs.test.ts", ["scripts/test-inputs.ts"])).toBe(true);
    expect(ownTest("tests/test-inputsx.test.ts", ["scripts/test-inputs.ts"])).toBe(false);
    expect(ownTest("tests/lint-changed.test.ts", ["packages/logs/src/lint-changed.ts"])).toBe(true);
  });

  // Round 84 (the round-73-c-records-docs-checks report point 1): "running 0 within the 30 s budget" of two files that
  // both ran beside it.
  it("says what becomes of each named file, an empty part left out, a changed function's callers' tests last", () => {
    const times = new Map([["tests/x.test.ts", 13], ["tests/a.test.ts", 4], ["tests/b.test.ts", 1], ["tests/c.test.ts", 40]]);
    const words = (named: readonly string[]) => budgetWords(budgetedTests(named, times, 30, ["scripts/x.ts"]), times, 30);
    expect(words(["tests/x.test.ts"])).toBe("running 1 as the changed sources' own tests (tests/x.test.ts, ~13 s)");
    expect(words(["tests/x.test.ts", "tests/a.test.ts", "tests/c.test.ts"])).toBe("running 1 as the changed sources' own tests (tests/x.test.ts, ~13 s), 1 more within the 30 s budget of their premerge times, 1 left for before premerge");
    expect(words(["tests/a.test.ts"])).toBe("running 1 within the 30 s budget of their premerge times");
    expect(budgetedTests(["tests/a.test.ts", "tests/b.test.ts"], times, 30, [], new Set(["tests/b.test.ts"])).run).toEqual(["tests/a.test.ts", "tests/b.test.ts"]);
  });

  it("names the tests of a changed declaration the quick way, as --related --named does", () => {
    // The commit that added lint:changed's closing lines: its test file names them. A shallow clone lacks it (round 71,
    // the round-70-guard-registries report point 1: a git error read as a code error), so say so first.
    const since = "d91f283";
    expect(spawnSync("git", ["cat-file", "-e", `${since}^{commit}`], { cwd: ROOT }).status, `this clone lacks ${since}: is it shallow (git rev-parse --is-shallow-repository)? git fetch --unshallow origin`).toBe(0);
    const now = (f: string) => textAt("d91f283", f).replace("function main(", "export function closingLinesProbe() {}\nfunction main(");
    const r = namedTestsOf(["scripts/lint-changed.ts"], since, now, (t) => (t === "tests/lint-changed.test.ts" ? "closingLinesProbe" : ""));
    expect(r.names).toEqual(["closingLinesProbe"]);
    expect(r.named).toEqual(["tests/lint-changed.test.ts"]);
    expect(namedTestsOf(["scripts/lint-changed.ts"], since, (f) => textAt(since, f), () => "").named).toEqual([]);
  }, testTimeout(30_000));
});

// Round 64 (the round-62-rules-lock report point 3): premerge's journal refusal came only at premerge.
describe("lint:changed's journal note", () => {
  it("notes a branch that changes code and adds no journal entry, as premerge would refuse it", () => {
    expect(journalNote(["packages/logs/src/x.ts"], missingJournal)).toMatch(/^lint:changed: note: no journal entry yet.*npm run journal:new/);
    expect(journalNote(["packages/logs/src/x.ts", "docs/journal/2026-12-08-01-x.md"], missingJournal)).toBeUndefined();
    expect(journalNote(["docs/open-problems.md"], missingJournal)).toBeUndefined();
  });
});

describe("lint:changed's typecheck", () => {
  it("reads tsc's errors, another change's files left out under --paths, one without a file kept", () => {
    const out = ["scripts/a.ts(1,2): error TS2322: Type 'x' is not", "  assignable.", "    Deeper.", "tests/b.test.ts(3,4): error TS2305: no exported member", "error TS5083: Cannot read file", ""].join("\n");
    expect(typeErrorsIn(out, () => false)).toHaveLength(3);
    expect(typeErrorsIn(out, (f) => f === "scripts/a.ts")).toEqual(["tests/b.test.ts(3,4): error TS2305: no exported member", "error TS5083: Cannot read file"]);
    expect(typeErrorsIn(out, (f) => f === "tests/b.test.ts")[0]).toBe("scripts/a.ts(1,2): error TS2322: Type 'x' is not\n  assignable.\n    Deeper.");
    expect(typeErrorsIn("", () => false)).toEqual([]);
  });

  it("typecheck-scratch.ts reports a type error vitest would strip", () => {
    const dir = mkdtempSync(join(ROOT, "scratch-lint-changed-"));
    try {
      const f = join(dir, "x.ts");
      writeFileSync(f, "export const n: number = \"a string\";\n");
      const got = typeErrors([f]);
      expect(got.count).toBe(1);
      expect(got.text).toMatch(/TS2322/);
      writeFileSync(f, "export const n: number = 1;\n");
      expect(typeErrors([f]).count).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(30_000));
});
