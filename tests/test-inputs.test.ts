// scripts/test-inputs.ts: a test file's inputs (its closure name by name through barrels, the folders it names) and
// the key premerge reuses a file's pass by (round 36, the lead's lock theme).
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { describe, expect, it } from "vitest";

import { changedLines, keyReach, keyReasons, NOT_SCANS, registeredScan, SCAN_FOLDER_LITERALS, SCAN_LISTS, scanLiteralLines, snapshotListing, snapshotReads, unregisteredScan, type InputKey } from "../scripts/test-inputs.ts";
import { codeLines, codeText } from "./helpers/code-text.ts";
import { callersOf, callerWords, changedNames, codeIds, declarations, fixtureTestLines, fixtureTests, ImportGraph, inputKeys, LOG_CHECK_READS, logCheckFileKeys, logCheckTests, logIdsOf, logReach, logReachLines, mergeLine, mergeRerunOf, namedSplit, namedTestsOf, namesInCode, namesWord, reachesAllLines, tooCommonLine, pathReaders, relatedTests, runCommands, scansAt, SOURCE_SCANS, sourceScans, startedWith, suiteFiles, SUITES, treeAt, type Tree } from "../scripts/test-inputs.ts";
import { headerChecks, headerScans, REGISTRY_CHECKS, registryChecks } from "../scripts/registry-checks.ts";
import { exampleReadersOf, inSmoke, keptMovedLines, keptMoves, movedFromLines, olderCodeLine, queueLines, relatedLines } from "../scripts/smoke.ts";
import { nearestKept, nearestKeptCommit } from "../packages/logs/src/answercache.ts";
import { diskCommit } from "./helpers/disk.ts";
import { copyScriptClosure, staticImports } from "./helpers/script-copy.ts";

function tree(files: Record<string, string>, folders: Record<string, string> = {}): Tree {
  const blobs = new Map(Object.entries(files).map(([p, t]) => [p, `blob-${p}-${t}`]));
  return { commit: "c", blobs, folders: new Map(Object.entries(folders)), text: (p) => files[p] ?? "", blobOf: (p) => blobs.get(p) ?? `blob-of-${p}` };
}

const LIB = {
  "packages/x/src/index.ts": 'export * from "./a.ts";\nexport * from "./b.ts";\nexport { w as renamed } from "./w.ts";\n',
  "packages/x/src/a.ts": "export function x() { return 1; }\n",
  "packages/x/src/b.ts": 'import { z } from "./c.ts";\nexport const y = z;\n',
  "packages/x/src/c.ts": "export const z = 2;\n",
  "packages/x/src/w.ts": "export const w = 3;\n",
};

describe("test-inputs: the closure", () => {
  // Round 66 (the round-64-check-links-friction report point 1): through which files a test reaches a source.
  it("gives the shortest import path to a source, from the test or from a file every test loads, and the sources every test reaches", () => {
    const t = tree({
      ...LIB,
      "vitest.shared.ts": 'import { setup } from "./scripts/setup.ts";\nsetup();\n',
      "scripts/setup.ts": 'import { help } from "./usage.ts";\nexport function setup() {}\nif (0) help();\n',
      "scripts/usage.ts": "export function help() {}\n",
      "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n',
      "tests/two.test.ts": 'import { y } from "../packages/x/src/index.ts";\n',
    });
    const g = new ImportGraph(t);
    expect(g.chain("tests/one.test.ts", "packages/x/src/a.ts")).toEqual(["tests/one.test.ts", "packages/x/src/a.ts"]);
    expect(g.chain("tests/one.test.ts", "scripts/usage.ts")).toEqual(["vitest.shared.ts", "scripts/setup.ts", "scripts/usage.ts"]);
    expect(g.chain("tests/one.test.ts", "packages/x/src/c.ts")).toBeUndefined();
    const tests = ["tests/one.test.ts", "tests/two.test.ts"];
    expect(reachesAllLines(g, tests, ["scripts/usage.ts", "packages/x/src/a.ts"])).toEqual(["reaches all 2: scripts/usage.ts: the whole suite reruns for it; chain: vitest.shared.ts → scripts/setup.ts → scripts/usage.ts"]);
  });

  it("follows a named import through a barrel to the declaring file alone", () => {
    const t = tree({ ...LIB, "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n' });
    const c = new ImportGraph(t).closure("tests/one.test.ts");
    expect(c.has("packages/x/src/a.ts")).toBe(true);
    expect(c.has("packages/x/src/b.ts")).toBe(false);
    expect(c.has("packages/x/src/index.ts")).toBe(false);
  });

  // Round 71 (the round-70-unaided-variants report point 2): planning/policy.ts's own `const ELEMENTS` answered a star
  // for the exported one, and the log check's reach named planning/.
  it("follows a name through a barrel's stars to the module that exports it, never one that only declares it", () => {
    const t = tree({
      "packages/x/src/index.ts": 'export * from "./local.ts";\nexport * from "./elements.ts";\nexport * from "./listed.ts";\n',
      "packages/x/src/local.ts": "const ELEMENTS = [1];\nexport function own() { return ELEMENTS; }\n",
      "packages/x/src/elements.ts": "export const ELEMENTS = [2];\n",
      "packages/x/src/listed.ts": "const LISTED = 3;\nexport { LISTED };\n",
      "tests/one.test.ts": 'import { ELEMENTS, LISTED } from "../packages/x/src/index.ts";\n',
    });
    const c = new ImportGraph(t).closure("tests/one.test.ts");
    expect([...c].filter((f) => f.startsWith("packages/")).sort()).toEqual(["packages/x/src/elements.ts", "packages/x/src/listed.ts"]);
  });

  it("takes a whole barrel for a namespace import, and a renamed re-export to its file", () => {
    const t = tree({ ...LIB, "tests/ns.test.ts": 'import * as all from "../packages/x/src/index.ts";\n', "tests/re.test.ts": 'import { renamed } from "../packages/x/src/index.ts";\n' });
    const g = new ImportGraph(t);
    expect([...g.closure("tests/ns.test.ts")].filter((f) => f.startsWith("packages/")).sort()).toEqual(Object.keys(LIB).sort());
    expect([...g.closure("tests/re.test.ts")].filter((f) => f.startsWith("packages/"))).toEqual(["packages/x/src/w.ts"]);
  });

  it("leaves type-only imports out and follows a module run by its repository path", () => {
    const t = tree({ ...LIB, "packages/cli/src/main.ts": 'import { y } from "../../x/src/index.ts";\n', "tests/cli.test.ts": 'import type { x } from "../packages/x/src/index.ts";\nconst cmd = ["node", "packages/cli/src/main.ts"];\n' });
    const c = new ImportGraph(t).closure("tests/cli.test.ts");
    expect(c.has("packages/x/src/a.ts")).toBe(false);
    expect(c.has("packages/x/src/c.ts")).toBe(true);
  });

  it("relates a change to the tests that reach it name by name, fewer than with barrels whole", () => {
    const t = tree({ ...LIB, "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n', "tests/two.test.ts": 'import { y } from "../packages/x/src/index.ts";\n' });
    const g = new ImportGraph(t);
    const tests = ["tests/one.test.ts", "tests/two.test.ts"];
    expect(relatedTests(g, tests, ["packages/x/src/c.ts"])).toEqual(["tests/two.test.ts"]);
    expect(relatedTests(g, tests, ["packages/x/src/c.ts"], false)).toEqual(tests);
  });
});

describe("test-inputs: the folders and the key", () => {
  const disk = treeAt(diskCommit());
  const files = suiteFiles(disk);
  const keys = inputKeys(disk, files);
  /** The test files that run again when these of the checkout's files change, by name: a path here would be an import to the keys (test-inputs.ts). */
  const runAgain = (folder: string, ...changed: string[]) => {
    const blobs = new Map([...disk.blobs, ...changed.map((p) => [p, "another"] as const)]);
    const edited: Tree = { ...disk, blobs, folders: new Map([...disk.folders, [folder, "another"]]), text: (p) => disk.text(p), blobOf: (p) => blobs.get(p) ?? disk.blobOf(p) };
    return [...keyReach(disk, edited, keys, inputKeys(edited, files)).byFile.keys()].map((f) => basename(f, ".test.ts"));
  };

  it("reads a folder from a bare or joined literal, one file from its whole path, nothing from prose", () => {
    const t = tree({
      "tests/a.test.ts": 'const d = join(ROOT, "docs");\n',
      "tests/b.test.ts": 'const f = readFileSync("docs/accuracy.md");\n',
      "tests/c.test.ts": 'throw new Error("see docs/accuracy.md for why");\n',
      "tests/d.test.ts": "const s = `${ROOT}/tests/snapshots/x.json`;\n",
      "tests/e.test.ts": 'const f = new URL("../docs/accuracy.md", import.meta.url);\n',
      "tests/f.test.ts": 'const d = new URL("../docs/", import.meta.url);\n',
      "tests/g.test.ts": "const f = `../docs/${name}.md`;\n",
    });
    const g = new ImportGraph(t);
    expect(g.folders(["tests/a.test.ts"])).toEqual(["docs"]);
    expect(g.folders(["tests/b.test.ts"])).toEqual(["docs/accuracy.md"]);
    expect(g.folders(["tests/c.test.ts"])).toEqual([]);
    expect(g.folders(["tests/d.test.ts"])).toEqual(["tests/snapshots"]);
    expect(g.folders(["tests/e.test.ts"])).toEqual(["docs/accuracy.md"]);
    expect([g.folders(["tests/f.test.ts"]), g.folders(["tests/g.test.ts"])]).toEqual([["docs"], ["docs"]]);
  });

  // Round 158 (the round-156 report point 2): fourteen changed lists ran 84 test files again that name other examples.
  describe("the examples", () => {
    const at = (name: string) => `examples/${name}.json`;
    const examples: Readonly<Record<string, string>> = {
      [at("ab.scenario")]: '{ "description": "see gone.json", "team": ["w.json", {}] }',
      [at("ab-zero.scenario")]: '{ "team": ["w-zero.json"] }',
      [at("ab.rules")]: "{}",
      [at("w")]: "{}",
      [at("w-zero")]: "{}",
      [at("roster")]: '{ "Si": { "from": "variants/v.scenario.json" } }',
      [at("variants/v.scenario")]: '{ "team": ["../w.json"] }',
      [at("variants/v-casual.rules")]: "{}",
      [at("other.scenario")]: "{}",
    };
    const treeWith = (code: string, files = examples) => tree({ ...files, "tests/a.test.ts": code }, { examples: `${Object.entries(files).join()}`, docs: "docs" });
    const foldersOf = (code: string) => new ImportGraph(treeWith(code)).folders(["tests/a.test.ts"]);
    const team = ["ab-zero.scenario", "ab.rules", "ab.scenario", "w-zero", "w"].map(at);
    const variant = ["variants/v-casual.rules", "variants/v.scenario", "w-zero", "w"].map(at);

    it.each([
      ["a file, with its -zero companion, its list and its builds", 'read("examples/ab.scenario.json");', team],
      ["one from the test's own place", 'new URL("../examples/ab.rules.json", import.meta.url);', team],
      ["one under a folder in a template", "read(`${ROOT}/examples/variants/v.scenario.json`);", variant],
      ["one at a commit", 'read("HEAD:examples/other.scenario.json");', [at("other.scenario")]],
      ["one in a command line", 'run("rules examples/other.scenario.json --guided");', [at("other.scenario")]],
      ["a scenario another names, and its builds", 'read("examples/roster.json");', [at("roster"), ...variant]],
      ["the start of a name, to which code adds the rest", 'const TEAM = "examples/ab";\nread(`${TEAM}-zero.scenario.json`);', team],
      ["the start of one in a template", "read(`../examples/ab${zero}.scenario.json`);", team],
      ["a folder in the folder", 'read(join(ROOT, "examples/variants", name));', variant],
    ])("are read by name: %s", (_, code, files) => expect(foldersOf(code)).toEqual([...files].sort()));

    it.each([
      ["the folder's name alone", 'readdirSync(join(ROOT, "examples"));'],
      ["a name joined from parts", 'read(join(ROOT, "examples", "ab.scenario.json"));'],
      ["a name added to the folder", 'read("examples/" + name);'],
      ["a name in a template", "read(`../examples/${name}.scenario.json`);"],
      ["a name's end in a template", "read(`${ROOT}/examples/${team}-zero.scenario.json`);"],
      ["a URL's folder", 'new URL("../examples/", import.meta.url);'],
      ["a file that isn't there", 'read("examples/gone.scenario.json");'],
      ["cases that name theirs themselves", 'readForms("docs/teams/page.forms");'],
    ])("are read as the folder where the text doesn't say which: %s", (_, code) => expect(foldersOf(code)).toContain("examples"));

    it("move the key of a test that names one with any file it comes to, one that wasn't there too, and with no other", () => {
      const keyWith = (code: string, files: Readonly<Record<string, string>>) => (inputKeys(treeWith(code, files), ["tests/a.test.ts"])[0] as InputKey).key;
      const moves = (code: string, name: string) => keyWith(code, examples) !== keyWith(code, { ...examples, [name]: `${examples[name] ?? ""} ` });
      const names = [...Object.keys(examples), at("ab-casual.rules"), at("variants/v-zero.scenario")];
      const moving = (code: string) => names.filter((name) => moves(code, name)).sort();
      expect(moving('read("examples/ab.scenario.json");')).toEqual([...team, at("ab-casual.rules")].sort());
      expect(moving('read("examples/variants/v.scenario.json");')).toEqual([...variant, at("variants/v-zero.scenario")].sort());
      expect(moving('readdirSync("examples");')).toEqual(names.sort());
    });

    it("of this checkout, changed, run again the tests that name them or list the folder", () => {
      const [list, build] = ["variants/ink-melt-liino.rules", "chen-p5"].map((name) => runAgain("examples", at(name))) as [string[], string[]];
      for (const some of [list, build]) expect(some).toEqual(expect.arrayContaining(["team-order", "policy-checks", "examples"]));
      expect(build).toContain("kit-chen");
      expect(list.filter((f) => f.startsWith("kit-c") || f.startsWith("search-loop") || f === "payoffs-chains")).toEqual([]);
    });
  });

  // Round 132 (the round-132-early-checks report point 1): a journal entry ran 88 test files again, the core's among them.
  describe("a doc of this checkout, changed", () => {
    const again = (...docs: string[]) => runAgain("docs", ...docs);

    it("runs its readers again, by whichever path they name it", () => {
      const readers = again("docs/design/assumptions.md");
      expect(readers).toEqual(expect.arrayContaining(["cli", "engine-assumptions", "doc-links"]));
      // One that names the file alone runs for it, and for no other doc.
      expect(readers).toContain("kit-view");
      expect(again("docs/roadmap.md")).not.toContain("kit-view");
    });

    it("runs a test that scans its folder again", () => {
      expect(again("docs/teams/ink-melt.md")).toEqual(expect.arrayContaining(["team-pages", "doc-links"]));
      expect(again("docs/friction/a-new-report.md")).toContain("friction");
    });

    it("leaves the lean core's tests their passes, where it is the journal's", () => {
      const entry = again("docs/journal.md", "docs/journal/README.md", "docs/journal/2026-12-25-12-an-entry.md");
      expect(entry).toContain("journal");
      expect(entry.filter((f) => f.startsWith("lean-"))).toEqual([]);
    });
  });

  // Round 133 (the round-131-joining-study report point 2): a study's 13 files ran all 448 test files again.
  describe("a probe's data", () => {
    it("runs the tests again that reach a probe of its topic or name its place, and no others", () => {
      const files = {
        // It lists its own folder: no literal says so.
        "scripts/probes/a/table.ts": "export const rows = readdirSync(import.meta.dirname);\n",
        "scripts/probes/a/study/rows.json": "[1]",
        "scripts/probes/b/near.ts": 'export const rows = new URL("../a/study/", import.meta.url);\n',
        "scripts/probes/b/far.ts": 'export const rows = join(import.meta.dirname, "..", "a");\n',
        "scripts/probes/b/other.ts": 'export const own = "rows.json";\n',
        "scripts/tool.ts": 'export const rows = join(import.meta.dirname, "probes", "a", "study");\n',
        "tests/lists.test.ts": 'import { rows } from "../scripts/probes/a/table.ts";\n',
        "tests/near.test.ts": 'import { rows } from "../scripts/probes/b/near.ts";\n',
        "tests/far.test.ts": 'import { rows } from "../scripts/probes/b/far.ts";\n',
        "tests/tool.test.ts": 'import { rows } from "../scripts/tool.ts";\n',
        "scripts/probes/b/part.ts": 'export const rows = (n: number) => new URL(`../a/study/ro${n}.json`, import.meta.url);\n',
        "scripts/probes/b/up.ts": 'export const rows = join(import.meta.dirname, "../..", "probes", "a");\n',
        "scripts/jobs/up.ts": 'export const rows = join(import.meta.dirname, "..", "probes", "a");\n',
        "scripts/probes/b/imports.ts": 'import rows from "../a/study/rows.json" with { type: "json" };\nexport const r = rows;\n',
        "tests/part.test.ts": 'import { rows } from "../scripts/probes/b/part.ts";\n',
        "tests/up.test.ts": 'import { rows } from "../scripts/probes/b/up.ts";\n',
        "tests/up-from-jobs.test.ts": 'import { rows } from "../scripts/jobs/up.ts";\n',
        "tests/imports.test.ts": 'import { r } from "../scripts/probes/b/imports.ts";\n',
        "tests/imports-itself.test.ts": 'import rows from "../scripts/probes/a/study/rows.json" with { type: "json" };\n',
        "tests/names.test.ts": 'const text = readFileSync("scripts/probes/a/study/rows.json");\n',
        "tests/pieces.test.ts": 'const at = join(ROOT, "scripts", folder);\n',
        "tests/other.test.ts": 'import { own } from "../scripts/probes/b/other.ts";\n',
        "tests/none.test.ts": "const x = 1;\n",
      };
      const tests = Object.keys(files).filter((f) => f.startsWith("tests/"));
      const readers = tests.filter((f) => !["tests/other.test.ts", "tests/none.test.ts"].includes(f));
      const ta = tree(files, { scripts: "s1" });
      for (const changed of [{ ...files, "scripts/probes/a/study/rows.json": "[1, 2]" }, { ...files, "scripts/probes/a/study/new.txt": "2" }]) {
        const tb = tree(changed, { scripts: "s2" });
        const again = [...keyReach(ta, tb, inputKeys(ta, tests), inputKeys(tb, tests)).byFile.keys()];
        // One file named whole is that file, and part of a name what starts so: another beside it is no input.
        const one = ["tests/names.test.ts", "tests/part.test.ts", "tests/imports.test.ts", "tests/imports-itself.test.ts"];
        expect(again).toEqual("scripts/probes/a/study/new.txt" in changed ? readers.filter((f) => !one.includes(f)) : readers);
      }
    });

    it("leaves the lean core's tests their passes, and runs its topic's and those that list scripts/", () => {
      const t = treeAt(diskCommit());
      const files = suiteFiles(t);
      const added = "scripts/probes/planning/a-new-study/rows.json";
      const blobs = new Map([...t.blobs, [added, "new"]]);
      const edited: Tree = { ...t, blobs, folders: new Map([...t.folders, ["scripts", "another"]]), blobOf: (p) => (p === added ? "new" : p === "scripts" ? "another" : t.blobOf(p)) };
      const again = [...keyReach(t, edited, inputKeys(t, files), inputKeys(edited, files)).byFile.keys()].map((f) => basename(f, ".test.ts"));
      expect(again).toEqual(expect.arrayContaining(["guided-ab", "rule-runs", "which", "script-help"]));
      // A core test that comes to the whole CLI again would run for every study, 700 s of them: what it wants of a
      // script belongs in a module of its own, as scripts/lean-fights.ts.
      expect(again.filter((f) => f.startsWith("lean-"))).toEqual([]);
    });
  });

  it("changes a file's key with a file it reaches, a folder it reads or a shared input, and only then", () => {
    const base = { ...LIB, "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\nconst d = "docs";\n', "package-lock.json": "{}" };
    const key = (files: Record<string, string>, folders: Record<string, string> = { docs: "d1" }) => inputKeys(tree(files, folders), ["tests/one.test.ts"])[0]?.key;
    const k = key(base);
    expect(key({ ...base, "packages/x/src/c.ts": "export const z = 22;\n" })).toBe(k);
    expect(key({ ...base, "packages/x/src/a.ts": "export function x() { return 11; }\n" })).not.toBe(k);
    expect(key(base, { docs: "d2" })).not.toBe(k);
    expect(key({ ...base, "package-lock.json": "{ }" })).not.toBe(k);
    expect(inputKeys(tree(base, { docs: "d2" }), ["tests/one.test.ts"], undefined, ["docs"])[0]?.key).toBe(inputKeys(tree(base, { docs: "d1" }), ["tests/one.test.ts"], undefined, ["docs"])[0]?.key);
  });

  // Round 110 (the round-84-b-speed-tools-lock-copies report point 1).
  it("takes a Markdown file under scripts/ for the input of the tests that read its folder, not of every test", () => {
    const t = treeAt(diskCommit());
    const md = "scripts/probes/README.md";
    const edited: Tree = { ...t, blobs: new Map([...t.blobs, [md, "another"]]), folders: new Map([...t.folders].map(([f, id]) => [f, f === "scripts" ? "another" : id])), blobOf: (p) => (p === md ? "another" : t.blobOf(p)) };
    const files = ["tests/doc-links.test.ts", "tests/damage.test.ts"];
    expect([...keyReach(t, edited, inputKeys(t, files), inputKeys(edited, files)).byFile.keys()]).toEqual(["tests/doc-links.test.ts"]);
  });

  it("reads the lean core's crate where a file it reaches names it, and nowhere else", () => {
    const base = {
      "packages/lean/src/build.ts": 'export const CRATE = join(ROOT, "packages/lean/core");\n',
      "packages/lean/core/src/lib.rs": "mod ids;",
      "tests/core.test.ts": 'import { CRATE } from "../packages/lean/src/build.ts";\nCRATE;\n',
      "tests/other.test.ts": "const x = 1;\n",
    };
    const files = ["tests/core.test.ts", "tests/other.test.ts"];
    const [ta, tb] = [tree(base), tree({ ...base, "packages/lean/core/src/lib.rs": "mod ids; mod kinds;" })];
    const reach = keyReach(ta, tb, inputKeys(ta, files), inputKeys(tb, files));
    expect([...reach.byFile]).toEqual([["tests/core.test.ts", ["folder packages/lean/core"]]]);
  });

  // Round 62 (the round-60-test-reach report point 2): an example's total moved every snapshot reader's key.
  it("reads tests/snapshots as the files a closure names, the folder whole when it lists or builds a path there", () => {
    const snaps = { "tests/snapshots/examples.json": "{}", "tests/snapshots/log-verdicts.json": "{}", "tests/snapshots/log-verdicts-holdout.json": "{}" };
    const reader = 'export class Snapshot { constructor(name) { this.file = join(DIR, name); } }\nconst DIR = join(ROOT, "tests", "snapshots");\n';
    const t = tree({
      ...snaps,
      "tests/snapshot.ts": reader,
      "tests/ex.test.ts": 'import { Snapshot } from "./snapshot.ts";\nconst s = new Snapshot("examples.json");\n',
      "tests/joined.test.ts": 'import { Snapshot } from "./snapshot.ts";\nconst f = ["tests/snapshots/log-verdicts", "holdout.json"].join("-");\n',
      "tests/lists.test.ts": 'import { Snapshot } from "./snapshot.ts";\nconst s = new Snapshot("examples.json");\nconst all = readdirSync(join(ROOT, "tests", "snapshots"));\n',
      "tests/built.test.ts": "const f = `tests/snapshots/${name}`;\n",
      "tests/variable.test.ts": 'import { Snapshot } from "./snapshot.ts";\nconst s = new Snapshot(nameOf(kind));\n',
      "tests/none.test.ts": 'import { Snapshot } from "./snapshot.ts";\n',
    });
    const g = new ImportGraph(t);
    const reads = (f: string) => snapshotReads(g, g.closure(f));
    expect(reads("tests/ex.test.ts")).toEqual(["tests/snapshots/examples.json"]);
    expect(reads("tests/joined.test.ts")).toEqual(["tests/snapshots/log-verdicts-holdout.json", "tests/snapshots/log-verdicts.json"]);
    for (const f of ["tests/lists.test.ts", "tests/built.test.ts", "tests/variable.test.ts", "tests/none.test.ts"]) expect(reads(f), f).toBe("folder");
    expect(snapshotListing('const SNAPSHOTS = join(ROOT, "tests", "snapshots");\nconst x = 1;\nfor (const f of readdirSync(SNAPSHOTS)) {}\n')).toBe(true);
    expect(snapshotListing('if (e.name !== "snapshots") walk(p);\nfor (const f of readdirSync(dir)) {}\n')).toBe(false);
    // The key moves with a named file only; a folder reader's with any.
    const moved = (p: string) => ({ ...t, blobs: new Map([...t.blobs, [p, "edited"]]), blobOf: (x: string) => (x === p ? "edited" : t.blobOf(x)), folders: new Map([["tests/snapshots", `tree-${p}`]]) });
    const keys = (tr: Tree) => new Map(inputKeys(tr, ["tests/ex.test.ts", "tests/lists.test.ts"]).map((k) => [k.file, k]));
    const [k0, k1] = [keys(t), keys(moved("tests/snapshots/log-verdicts.json"))];
    expect(k1.get("tests/ex.test.ts")?.key).toBe(k0.get("tests/ex.test.ts")?.key);
    expect(k1.get("tests/lists.test.ts")?.key).not.toBe(k0.get("tests/lists.test.ts")?.key);
    expect(k0.get("tests/ex.test.ts")?.snapshots).toEqual(["tests/snapshots/examples.json"]);
    const k2 = keys(moved("tests/snapshots/examples.json"));
    expect(keyReasons(k0.get("tests/ex.test.ts") as InputKey, k2.get("tests/ex.test.ts") as InputKey, t, moved("tests/snapshots/examples.json"))).toEqual(["snapshot tests/snapshots/examples.json"]);
  });

  // Round 62 (the round-60-test-reach report point 1): why premerge runs a file again, per file (--changed --why).
  it("says per file why its key moved: closure files, shared inputs by path, folders, scanned trees", () => {
    const base = { ...LIB, "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\nconst d = "docs";\n', "tests/two.test.ts": 'import { y } from "../packages/x/src/index.ts";\n', "package-lock.json": "{}" };
    const files = ["tests/one.test.ts", "tests/two.test.ts"];
    const [ta, tb] = [tree(base, { docs: "d1" }), tree({ ...base, "packages/x/src/c.ts": "export const z = 22;\n", "package-lock.json": "{ }" }, { docs: "d2" })];
    const scans = new Map([["tests/two.test.ts", ["packages/x/src/"]]]);
    const r = keyReach(ta, tb, inputKeys(ta, files, undefined, [], scans), inputKeys(tb, files, undefined, [], scans));
    expect(Object.fromEntries(r.byFile)).toEqual({
      "tests/one.test.ts": ["shared package-lock.json", "folder docs"],
      "tests/two.test.ts": ["closure packages/x/src/c.ts", "shared package-lock.json"],
    });
    expect(changedLines(r.byFile, 2, "a", "b", { why: true })).toEqual([
      "2 of 2 test files' inputs differ between a and b",
      "     2  shared package-lock.json",
      "     1  closure packages/x",
      "     1  folder docs",
      "  tests/one.test.ts: shared package-lock.json, folder docs",
      "  tests/two.test.ts: closure packages/x/src/c.ts, shared package-lock.json",
    ]);
    // The scanned tree's own id moves the scan test's key (its git id: a tree here is one blob path).
    const tc = { ...tb, blobOf: (p: string) => (p === "packages/x/src" ? "moved" : tb.blobOf(p)) };
    expect(keyReach(tb, tc, inputKeys(tb, files, undefined, [], scans), inputKeys(tc, files, undefined, [], scans)).byFile.get("tests/two.test.ts")).toEqual(["scan packages/x/src/"]);
  });

  // Round 40 (the round-36-agent-a report point 3): a merge's re-run, and why.
  it("runs again at a merge only the files whose key is unlike both parents', the setup closure named", () => {
    const base = { ...LIB, "tests/setup-shared-data.ts": 'import { w } from "../packages/x/src/w.ts";\n', "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n', "tests/two.test.ts": 'import { y } from "../packages/x/src/index.ts";\n' };
    const a = { ...base, "packages/x/src/a.ts": "export function x() { return 11; }\n" };
    const merged = { ...a, "packages/x/src/c.ts": "export const z = 22;\n" };
    // One side each: one.test.ts reads a's change (its parent `a` passed it), two.test.ts c's (its parent `c` did).
    const one = mergeRerunOf(tree(merged), tree(a), tree({ ...base, "packages/x/src/c.ts": "export const z = 22;\n" }));
    expect(one.files).toEqual([]);
    // Both sides changed the setup file's closure (w.ts, each unlike the merge's): every file again.
    const w = { "packages/x/src/w.ts": "export const w = 33;\n" };
    const both = mergeRerunOf(tree({ ...merged, ...w }), tree({ ...a, ...w, "packages/x/src/w.ts": "export const w = 344;\n" }), tree({ ...base, "packages/x/src/c.ts": "export const z = 22;\n", "packages/x/src/w.ts": "export const w = 3555;\n" }));
    expect(both.files).toEqual(["tests/one.test.ts", "tests/two.test.ts"]);
    expect(mergeLine("0123456789ab", both)).toBe("012345678: 2 of 2 again (2 setup: both sides changed the setup file's closure); the setup closure changed on both sides in packages/x");
  });

  // Round 40 (the round-36-friction-b report point 2): a test that reads a tree's sources as text.
  it("relates a source-scan test to any file under its tree, and keys it by the tree", () => {
    const files = { ...LIB, "tests/scan.test.ts": 'const LOGS = "packages/x/src";\n', "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n' };
    const scans = new Map([["tests/scan.test.ts", ["packages/x/src/"]]]);
    const t = tree(files);
    const g = new ImportGraph(t);
    expect(relatedTests(g, ["tests/scan.test.ts", "tests/one.test.ts"], ["packages/x/src/new.ts"], true, scans)).toEqual(["tests/scan.test.ts"]);
    expect(relatedTests(g, ["tests/scan.test.ts", "tests/one.test.ts"], ["packages/x/src/new.ts"], true, new Map())).toEqual([]);
    const key = (ids: Record<string, string>) => inputKeys({ ...t, blobOf: (p) => ids[p] ?? "none" }, ["tests/scan.test.ts"], undefined, [], scans)[0]?.key;
    expect(key({ "packages/x/src": "tree1" })).not.toBe(key({ "packages/x/src": "tree2" }));
  });

  it("picks the suites' files as the vitest configs do", () => {
    const t = tree({ "tests/a.test.ts": "", "tests/slow/b.test.ts": "", "packages/cli/test/c.test.ts": "", "tests/helpers/d.ts": "" });
    expect(suiteFiles(t, "test")).toEqual(["packages/cli/test/c.test.ts", "tests/a.test.ts"]);
    expect(suiteFiles(t, "logs")).toEqual(["tests/slow/b.test.ts"]);
    const config = readFileSync(new URL("../vitest.config.ts", import.meta.url), "utf8");
    const logs = readFileSync(new URL("../vitest.logs.config.ts", import.meta.url), "utf8");
    // SUITES' patterns stand for these globs: a config edit updates both.
    expect(config).toContain('include: ["packages/*/test/**/*.test.ts", "tests/**/*.test.ts"]');
    expect(config).toContain('"tests/slow/**"]');
    expect(logs).toContain('include: ["tests/slow/**/*.test.ts"]');
    expect(SUITES.test.include.length).toBe(2);
  });
});

// Round 48 (the round-47-stage-resources report point 4: --related over twelve engine files printed ~300 test files;
// the round-47-combo-windows report point 6: smoke said nothing of the tests outside its own that a rule moved).
describe("the tests that name a change", () => {
  const before = [
    "const helper = (x: number) => x + 1;",
    "export function castCooldowns(a: number) { return helper(a); }",
    "export function other() { return 1; }",
    "export const ASSUMPTIONS = [",
    '  { id: "combo-reset", default: "data" },',
    '  { id: "combo-window-cooldown", default: "shut" },',
    "] as const;",
    "function local() { return 2; }",
    "export { local };",
  ].join("\n");

  it("reads a module's top-level declarations, exported or not, and an array of records' elements by id", () => {
    const d = declarations("x.ts", before);
    expect([...d.keys()].sort()).toEqual(["ASSUMPTIONS", "castCooldowns", "combo-reset", "combo-window-cooldown", "helper", "local", "other"]);
    expect(d.get("helper")?.exported).toBe(false);
    expect(d.get("local")?.exported).toBe(true);
    expect(d.get("combo-reset")?.exported).toBe(true);
  });

  it("names the exported declarations a change touches, a helper's through its exported callers, a record by its id", () => {
    expect(changedNames("x.ts", before, before)).toEqual([]);
    expect(changedNames("x.ts", before, before.replace("x + 1", "x + 2"))).toEqual(["castCooldowns"]);
    expect(changedNames("x.ts", before, before.replace('default: "shut"', 'default: "open"'))).toEqual(["ASSUMPTIONS", "combo-window-cooldown"]);
    expect(changedNames("x.ts", before, before.replace("return 2", "return 3"))).toEqual(["local"]);
    // A new file: every exported declaration; a removed one: the names it had.
    expect(changedNames("x.ts", "", "export const A = 1;\nconst b = 2;")).toEqual(["A"]);
    expect(changedNames("x.ts", before, before.replace("export function other() { return 1; }\n", ""))).toEqual(["other"]);
    // Round 68 (the round-66-log-views report point 4): a comment inside a declaration, an interface member's doc
    // comment, changes no name; a string's text does.
    const shape = "export interface W {\n  /** frames */\n  from: number;\n  to: number; // end\n}\nexport const K = { a: 1 /* one */, b: \"x\" };\n";
    expect(changedNames("x.ts", shape, shape.replace("/** frames */", "/** frames, the world's */").replace("// end", "// its end, exclusive").replace("/* one */", ""))).toEqual([]);
    expect(changedNames("x.ts", shape, shape.replace("to: number;", "to?: number;"))).toEqual(["W"]);
    expect(changedNames("x.ts", shape, shape.replace('"x"', '"y"'))).toEqual(["K"]);
  });

  it("matches a name as a word, an id with its hyphens", () => {
    expect(namesWord("castCooldowns(x)", "castCooldowns")).toBe(true);
    expect(namesWord("castCooldownsOf(x)", "castCooldowns")).toBe(false);
    expect(namesWord('assume: { "combo-window-cooldown": "open" }', "combo-window-cooldown")).toBe(true);
    expect(namesWord('"combo-window-cooldown-2"', "combo-window-cooldown")).toBe(false);
    // Round 66 (the round-64-lint-premerge-friction report point 2): code uses only, a plain word never in prose.
    expect(namesInCode("// where it goes\nit(\"says where\", () => {});", "where")).toBe(false);
    expect(namesInCode("const w = where(x);", "where")).toBe(true);
    expect(namesInCode("// castCooldowns\nconst s = `castCooldowns: ${x}`;", "castCooldowns")).toBe(true);
    expect(namesInCode("// castCooldowns only here", "castCooldowns")).toBe(false);
    expect(namesInCode('assume: { "combo-window-cooldown": "open" }', "combo-window-cooldown")).toBe(true);
  });

  // Round 84 (the round-73-b-runs-records report point 3): what a source-scan test reads (tests/helpers/code-text.ts).
  it("blanks a source's comments and keeps its literals, each line at its number", () => {
    const text = [
      "// scratch/runs in a header",
      "/** a doc comment",
      " plain line: x.secret.call",
      " */",
      "const url = \"https://a//b\"; // x.secret.call",
      "const t = `// ${/* why */ url} /* kept */`;",
      "const re = /\\/\\/.*$/; /* out */ call(url /* arg */);",
      "",
      "// the end",
    ].join("\n");
    const code = codeText(text);
    expect(code).toHaveLength(text.length);
    expect(code.split("\n").map((l) => l.trimEnd())).toEqual(["", "", "", "", "const url = \"https://a//b\";", "const t = `// ${          url} /* kept */`;", "const re = /\\/\\/.*$/;           call(url          );", "", ""]);
    expect(codeLines(text, /url/).map((l) => l.i)).toEqual([4, 5, 6]);
    expect(codeLines(text, /\.secret\.call/)).toEqual([]);
    expect(() => codeLines(text, /url/g)).toThrow(/no g or y flag/);
  });

  it("leaves a name more than TOO_COMMON_TESTS test files use without importing it to those importing it", () => {
    const zz = "export function where() { return 1; }\n";
    const loose = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`tests/t${i}.test.ts`, 'import { y } from "../scripts/yy-r66.ts";\nconst where = y;\n']));
    const files: Record<string, string> = { "scripts/zz-r66.ts": zz, "scripts/yy-r66.ts": 'import { where } from "./zz-r66.ts";\nexport const y = where;\n', ...loose, "tests/imp.test.ts": 'import { where } from "../scripts/zz-r66.ts";\nwhere();\n' };
    const t = tree(files);
    const r = namedTestsOf(["scripts/zz-r66.ts"], "HEAD", (f) => files[f] ?? "", (f) => files[f] ?? "", t);
    expect(r.names).toEqual(["where"]);
    expect(r.common).toEqual([{ name: "where", files: 10 }]);
    expect(r.named).toEqual(["tests/imp.test.ts"]);
    expect(tooCommonLine(r.common)).toBe("too common: where (10 files): left to the test files importing it");
    // At the limit a name still picks every file using it.
    const few = Object.fromEntries(Object.entries(files).filter(([p]) => !/t[89]\.test/.test(p)));
    expect(namedTestsOf(["scripts/zz-r66.ts"], "HEAD", (f) => few[f] ?? "", (f) => few[f] ?? "", tree(few)).named).toHaveLength(9);
    // Round 68 (the backlog-after-round-66 point 2): `--related --named`'s split takes the same rule.
    const graph = new ImportGraph(t);
    const tests = Object.keys(files).filter((p) => p.startsWith("tests/"));
    const related = relatedTests(graph, tests, ["scripts/zz-r66.ts"]);
    expect(related).toHaveLength(11);
    const changed = (f: string) => (f === "scripts/zz-r66.ts" ? zz.replace("1", "2") : (files[f] ?? ""));
    const split = namedSplit(related, ["scripts/zz-r66.ts"], (f) => files[f] ?? "", changed, (f) => files[f] ?? "", { tests, graph });
    expect(split).toEqual({ names: ["where"], named: ["tests/imp.test.ts"], rest: related.filter((p) => p !== "tests/imp.test.ts"), common: [{ name: "where", files: 10 }] });
    expect(namedSplit(related, ["scripts/zz-r66.ts"], (f) => files[f] ?? "", changed, (f) => files[f] ?? "").named).toHaveLength(11);
  });

  // Round 84 (the round-73-a-lint-guard report point 1): tests/premerge.test.ts reached a changed latestTimes only
  // through premerge.ts namedEstimateMs, and lint:changed didn't run it.
  it("adds the tests naming an exported caller of a changed function, one hop, a hub's callers left out", () => {
    const callers = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`scripts/h${i}-r84.ts`, `import { hub } from "./zz-r84.ts";\nexport const h${i} = () => hub();\n`]));
    const files: Record<string, string> = {
      "scripts/zz-r84.ts": "export const latest = () => 1;\nexport function hub() { return 2; }\nexport const LIMIT = 3;\nexport function report() { return latest(); }\n",
      "scripts/yy-r84.ts": 'import { latest as l, LIMIT } from "./zz-r84.ts";\nconst inner = () => l();\nexport function estimate() { return inner(); }\nexport function second() { return estimate(); }\nexport const limited = () => LIMIT;\n',
      ...callers,
      "tests/a.test.ts": 'import { estimate } from "../scripts/yy-r84.ts";\nestimate();\n',
      "tests/b.test.ts": 'import { second } from "../scripts/yy-r84.ts";\nsecond();\n',
      "tests/c.test.ts": 'import { h1 } from "../scripts/h1-r84.ts";\nh1();\n',
      "tests/d.test.ts": 'import { limited } from "../scripts/yy-r84.ts";\nlimited();\n',
      "tests/e.test.ts": 'import { report } from "../scripts/zz-r84.ts";\nreport();\n',
    };
    const t = tree(files);
    const text = (f: string) => files[f] ?? "";
    // New at HEAD: every declaration of zz-r84.ts counts as changed, a constant's readers aside (not a call).
    const r = namedTestsOf(["scripts/zz-r84.ts"], "HEAD", text, text, t);
    expect(r.named).toEqual(["tests/e.test.ts"]);
    expect(r.viaCallers).toEqual(["tests/a.test.ts"]);
    expect([...r.callers.by]).toEqual([["latest", ["estimate"]]]);
    expect(r.callers.hubs).toEqual([{ name: "hub", callers: 9 }]);
    expect(callerWords(r.callers)).toBe("latest ← estimate; too many callers: hub (9)");
    // latest alone changed: its own file's exported caller is one too.
    expect([...callersOf(new Map([["latest", ["scripts/zz-r84.ts"]]]), new ImportGraph(t), text).names]).toEqual([["report", ["scripts/zz-r84.ts"]], ["estimate", ["scripts/yy-r84.ts"]]]);
  });

  // Round 157 (the round-155-passes-thrown-away report point 2): two tests that start a script failed on printHelp.
  it("counts the scripts that call a changed function as they start, not those that call it later or another of its name, nor a probe; one script alone is none", () => {
    const usage = "export function help() {}\nexport const WIDTH = 1;\n";
    const files: Record<string, string> = {
      "scripts/usage.ts": usage,
      "scripts/guarded.ts": 'import { help } from "./usage.ts";\nif (process.argv[1]) {\n  if (help()) process.exit(0);\n}\n',
      "scripts/value.ts": 'import { help as said } from "./usage.ts";\nconst x = [said()];\n',
      "scripts/probes/probe.ts": 'import { help } from "../usage.ts";\nhelp();\n',
      "scripts/later.ts": 'import { help } from "./usage.ts";\nexport function run() { help(); }\nconst go = () => help();\n',
      "scripts/named.ts": 'import { help } from "./other.ts";\nhelp();\n',
      "scripts/other.ts": "export function help() {}\nexport function once() {}\n",
      "scripts/once.ts": 'import { once } from "./other.ts";\nonce();\n',
      "scripts/width.ts": 'import { WIDTH } from "./usage.ts";\nconsole.log(WIDTH);\n',
    };
    const text = (f: string) => files[f] ?? "";
    const changed = new Map([["help", ["scripts/usage.ts"]], ["WIDTH", ["scripts/usage.ts"]], ["once", ["scripts/other.ts"]]]);
    expect([...startedWith(changed, new ImportGraph(tree(files)), text)]).toEqual([["help", 2]]);
  });

  it("splits the related tests into the named ones and the rest, and says the suites' commands apart", () => {
    const texts: Record<string, string> = { "tests/a.test.ts": "castCooldowns(1)", "tests/b.test.ts": "nothing", "tests/slow/c.test.ts": "other()" };
    const r = namedSplit(Object.keys(texts), ["x.ts", "y.json"], () => before, () => before.replace("x + 1", "x + 2").replace("return 1;", "return 0;"), (t) => texts[t] ?? "");
    expect(r).toEqual({ names: ["castCooldowns", "other"], named: ["tests/a.test.ts", "tests/slow/c.test.ts"], rest: ["tests/b.test.ts"], common: [] });
    expect(runCommands(r.named)).toEqual(["run: npx vitest run tests/a.test.ts", "and (the logs suite): npx vitest run --config vitest.logs.config.ts tests/slow/c.test.ts"]);
    expect(runCommands(["tests/slow/c.test.ts"], "then")).toEqual(["then (the logs suite): npx vitest run --config vitest.logs.config.ts tests/slow/c.test.ts"]);
    expect(runCommands([])).toEqual([]);
  });

  it("smoke names the tests outside its own, and both suites for a timeline/ or assumptions.ts change", () => {
    expect(inSmoke("tests/kit-arcane.test.ts")).toBe(true);
    expect(inSmoke("tests/slow/search-loop-cli.test.ts")).toBe(false);
    expect(inSmoke("tests/slow/search-loop-cli.test.ts", true)).toBe(true);
    const o = { changed: ["packages/engine/src/timeline/actions.ts"], named: ["tests/combo-windows-log.test.ts", "tests/slow/log-cases.test.ts"], names: ["runActions"], related: { test: 298, logs: 11 }, suites: { test: 298, logs: 11 }, ran: false };
    const lines = relatedLines(o);
    expect(lines[0]).toBe("smoke: engine and data files changed since the merge base with main: packages/engine/src/timeline/actions.ts");
    expect(lines[1]).toMatch(/^smoke: 2 test file\(s\) outside smoke's name a declaration they changed \(runActions\): run them before premerge/);
    expect(lines.slice(2, 4)).toEqual(["  run: npx vitest run tests/combo-windows-log.test.ts", "  and (the logs suite): npx vitest run --config vitest.logs.config.ts tests/slow/log-cases.test.ts"]);
    expect(lines[4]).toMatch(/^smoke: a timeline\/ file or assumptions.ts changed: 298 of 298 default-suite and 11 of 11 logs-suite/);
    expect(relatedLines({ ...o, changed: ["packages/data/src/tables/x.ts"], named: [] })).toEqual(["smoke: engine and data files changed since the merge base with main: packages/data/src/tables/x.ts", "smoke: no test file outside smoke's names a declaration they changed (runActions)"]);
    expect(relatedLines({ ...o, changed: [] })).toEqual([]);
    // Round 52: the whole-suite line before the queue wait, nothing for a change smoke can narrow.
    const queued = queueLines(o);
    expect(queued[0]).toMatch(/^smoke \(at queue time\): a timeline\/ file or assumptions.ts changed: 298 of 298/);
    expect(queued[1]).toMatch(/can't narrow this change.*stop this run and start that one/);
    // The command lint:changed names for the same step.
    for (const line of [lines[4], queued[0]]) expect(line).toMatch(/: node scripts\/premerge\.ts --only test,logs$/);
    expect(queueLines({ ...o, changed: ["packages/data/src/tables/x.ts"] })).toEqual([]);
  });
});
// Round 56 (the round-55-combo-order report point 4): an example repair broke tests/team-order.test.ts (it lists
// examples/) and tests/repair.test.ts (it names one example), which no changed declaration names.
describe("test-inputs: the readers of a changed example by path", () => {
  const t = tree({
    "tests/lister.test.ts": 'import { readdirSync } from "node:fs";\nconst dir = new URL("../examples/", import.meta.url).pathname;\nreaddirSync(dir);\n',
    "tests/one.test.ts": 'const example = join(ROOT, "examples/akekuri-laevatain.scenario.json");\n',
    "tests/other.test.ts": 'const example = join(ROOT, "examples/si-laevatain.scenario.json");\n',
    "tests/code.test.ts": 'import { x } from "../packages/x/src/a.ts";\n',
    ...LIB,
  });
  const g = new ImportGraph(t);
  const tests = ["tests/code.test.ts", "tests/lister.test.ts", "tests/one.test.ts", "tests/other.test.ts"];

  it("are the tests naming the file and those listing its folder", () => {
    expect(pathReaders(g, tests, ["examples/akekuri-laevatain.scenario.json"])).toEqual(["tests/lister.test.ts", "tests/one.test.ts"]);
  });

  it("for the folder alone (a timing rule), its listers; none for a code file", () => {
    expect(pathReaders(g, tests, ["examples/"])).toEqual(["tests/lister.test.ts"]);
    expect(pathReaders(g, tests, ["packages/x/src/a.ts"])).toEqual([]);
  });

  it("are what smoke runs beside its files: an example's readers, a timeline/ change's listers, none otherwise", () => {
    expect(exampleReadersOf(g, tests, ["examples/akekuri-laevatain.scenario.json"], [])).toEqual(["tests/lister.test.ts", "tests/one.test.ts"]);
    expect(exampleReadersOf(g, tests, [], ["packages/engine/src/timeline/clock.ts"])).toEqual(["tests/lister.test.ts"]);
    expect(exampleReadersOf(g, tests, [], ["packages/engine/src/core.ts"])).toEqual([]);
    expect(relatedLines({ changed: [], named: [], names: [], related: { test: 0, logs: 0 }, suites: { test: 0, logs: 0 }, ran: false, examples: ["tests/lister.test.ts"] })[0]).toMatch(/1 test file\(s\) outside smoke's read the examples by path/);
  });
});

// Round 56 (the round-55-typhoeus-team report point 3): a replay rule moved 9c6e's describing keys, no verdict, and
// tests/replay-only.test.ts (devFixture("9c6e")) failed only in premerge.
describe("test-inputs --fixtures: the tests that replay a log", () => {
  it("names a test quoting a prefix of the id or naming it whole, not one quoting another id", () => {
    const texts: Record<string, string> = {
      "tests/a.test.ts": 'const fx = devFixture("9c6e");\n',
      "tests/b.test.ts": "const f = `pending/zmdlogs-9c6e1234abcd.json`;\n",
      "tests/c.test.ts": 'const fx = devFixture("1a77");\n',
    };
    const ids = logIdsOf(["pending/zmdlogs-9c6e1234abcd.json", "/w/agent-abb1bc40054cd6f9e/fixtures/pending/zmdlogs-1a77ffff0000.json"]);
    expect(ids).toEqual(["9c6e1234abcd", "1a77ffff0000"]);
    const byId = fixtureTests(Object.keys(texts), ids, (t) => texts[t] ?? "");
    expect(byId.get("9c6e1234abcd")).toEqual(["tests/a.test.ts", "tests/b.test.ts"]);
    expect(byId.get("1a77ffff0000")).toEqual(["tests/c.test.ts"]);
    const lines = fixtureTestLines(byId, "moved");
    expect(lines[0]).toBe("moved: 3 test file(s) name them (run them before premerge):");
    expect(lines).toContain("  tests/a.test.ts (9c6e)");
    expect(fixtureTestLines(byId, "moved", "one command").at(-1)).toBe("  run: one command");
    expect(fixtureTestLines(new Map([["0000aaaabbbb", []]]), "moved")).toEqual(["moved: no test file names 0000"]);
  });
});

// Round 58 (the backlog-after-round-56 point 3): smoke replays no log, so it reads which logs moved from a kept measure.
// Round 60 (the round-58-splitting-and-smoke report point 2): an edit under packages/ moved smoke's code key, so on a
// branch it found no kept answers; it reads the newest ancestor whose code has them.
describe("smoke: an older code's kept answers (nearestKept)", () => {
  const codes: Record<string, string> = { c0: "k-work", c1: "k-mid", c2: "k-mid", c3: "k-kept", c4: "k-base", c5: "k-old" };
  it("takes the newest commit whose code has kept answers, each code asked once, never at or past the base's code", () => {
    const asked: string[] = [];
    const kept = (have: readonly string[]) => (c: string, code: string) => {
      asked.push(code);
      return have.includes(code) ? `cache of ${c}` : undefined;
    };
    expect(nearestKept(["c0", "c1", "c2", "c3", "c4", "c5"], "k-base", (c) => codes[c] as string, kept(["k-kept", "k-old"]))).toEqual({ commit: "c3", back: 3, found: "cache of c3" });
    expect(asked).toEqual(["k-work", "k-mid", "k-kept"]);
    // The base's own code or older: none, even where an older code is kept.
    expect(nearestKept(["c0", "c1", "c4", "c5"], "k-base", (c) => codes[c] as string, kept(["k-old"]))).toBeNull();
    // A commit whose key fails (not in this clone) is skipped.
    expect(nearestKept(["c0", "gone", "c3"], "k-base", (c) => { if (!(c in codes)) throw new Error("no such commit"); return codes[c] as string; }, kept(["k-kept"]))?.commit).toBe("c3");
    // No base to stop at (the views' keptElsewhere): the walk goes on to an older code.
    expect(nearestKept(["c0", "c4", "c5"], undefined, (c) => codes[c] as string, kept(["k-old"]))?.commit).toBe("c5");
  });

  // Round 62 (the round-60-test-reach report point 3): smoke and the views' keptElsewhere share one walk.
  it("walks a ref's first parents, asking only the codes the answer cache has a folder for", () => {
    const asked: string[] = [];
    // An empty cache folder: no code is asked, none found.
    expect(nearestKeptCommit("HEAD", (c) => void asked.push(c), { depth: 3, dir: "/nonexistent-efsim-cache" })).toBeNull();
    expect(asked).toEqual([]);
    expect(nearestKeptCommit("no-such-ref-efsim", () => 1)).toBeNull();
  });

  it("flags the moved logs as the older code's, with the files changed since", () => {
    expect(olderCodeLine("1ce3b19dfabc", 8, 15)).toMatch(/^smoke: no measure of this code is kept; the moved logs below are an older code's, kept at 1ce3b19df \(8 commit\(s\) back, 15 code file\(s\) changed since\)/);
  });
});

describe("smoke: the logs a kept measure of its code moved (keptMoves)", () => {
  it("compares the kept entry answers' verdicts, decisions and records, never the seconds, on the logs kept on both sides", () => {
    const at: Record<string, unknown> = {
      "a.json": { entry: { x: { n: 1 } }, seconds: 3 },
      "b.json": { entry: { x: { n: 1 } }, decisions: { SKIP: 2 }, seconds: 1 },
      "c.json": { entry: { x: { n: 2 } } },
      "d.json": { entry: {}, records: { gates: [{ t: 1 }] } },
      "e.json": { entry: {} },
    };
    const base: Record<string, unknown> = {
      "a.json": { entry: { x: { n: 1 } }, seconds: 9 },
      "b.json": { entry: { x: { n: 1 } }, decisions: { SKIP: 1 } },
      "c.json": { entry: { x: { n: 1 } } },
      "d.json": { entry: {}, records: { gates: [{ t: 2 }] } },
    };
    const r = keptMoves(["a.json", "b.json", "c.json", "d.json", "e.json", "f.json"], (k) => at[k], (k) => base[k]);
    expect(r.moved).toEqual(["b.json", "c.json", "d.json"]);
    expect(r.verdicts).toEqual(["c.json"]);
    expect(r.compared).toBe(4);
    expect(r.keptAt).toBe(5);
    expect(keptMoves(["a.json"], () => undefined, (k) => base[k])).toEqual({ moved: [], verdicts: [], compared: 0, keptAt: 0 });
  });

  it("says nothing where the code is the merge base's own", () => {
    expect(keptMovedLines("HEAD", "HEAD")).toEqual({ lines: [], tests: [] });
  });

  // Round 62 (the round-61-liino report point 4): measure --with-named-tests hands smoke its folder's moved logs.
  it("reads a measure's moved logs (--moved-from)", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-moved-"));
    try {
      expect(movedFromLines(dir, "HEAD").lines[0]).toMatch(/no moved\.json there/);
      writeFileSync(join(dir, "moved.json"), JSON.stringify({ queued: "", code: "", moved: [], holdouts: 0 }));
      expect(movedFromLines(dir, "HEAD")).toEqual({ lines: [`smoke: the measure in ${dir} moved no development log`], tests: [] });
      // 9c6e's log: tests/replay-only.test.ts replays it (round 56's case).
      const key = readdirSync(join(import.meta.dirname, "..", "fixtures", "pending")).find((f) => f.startsWith("zmdlogs-9c6e"));
      expect(key).toBeDefined();
      writeFileSync(join(dir, "moved.json"), JSON.stringify({ queued: "", code: "", moved: [`pending/${key}`], holdouts: 0 }));
      const r = movedFromLines(dir, "HEAD");
      expect(r.tests.length).toBeGreaterThan(0);
      expect(r.lines[0]).toMatch(/1 development log\(s\) the measure in/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }

  });
});

// Round 60 (the round-59-cooldowns report point 1): tests/stops-source.test.ts lists packages/logs/src and counts
// `.slowdowns` reads as text, so no import reached it from a changed file, and it failed only in premerge.
describe("the source-scan tests' registry (registry-checks.ts REGISTRY_CHECKS, test-inputs.ts SOURCE_SCANS)", () => {
  // The match itself (SCAN_LISTS, SCAN_PACKAGES_FOLDER, NOT_SCANS) is scripts/test-inputs.ts's since round 64 (the
  // round-62-guards-paperwork report point 2): lint:changed runs it on each changed test file (unregisteredScan).
  it("registers every test that lists a packages/ or scripts/ folder and reads it as text, with the tree it reads", () => {
    const root = join(import.meta.dirname, "..");
    const tests = [...readdirSync(join(root, "tests")).map((f) => `tests/${f}`), ...readdirSync(join(root, "tests/slow")).map((f) => `tests/slow/${f}`)].filter((f) => f.endsWith(".test.ts")).sort();
    const texts = new Map(tests.map((f) => [f, readFileSync(join(root, f), "utf8")]));
    // A literal compared with names no folder (round 71: test-inputs.ts COMPARED_LITERAL).
    const scansOf = (re: RegExp) => tests.filter((f) => SCAN_LISTS.test(texts.get(f) as string) && scanLiteralLines(texts.get(f) as string).some((l) => re.test(l)));
    const [packages, scripts] = SCAN_FOLDER_LITERALS.map((s) => scansOf(s.re));
    expect(packages?.length).toBeGreaterThan(8);
    expect(scripts).toEqual(expect.arrayContaining(["tests/measure-importers.test.ts", "tests/script-help.test.ts"]));
    // A whole-file or `scan` entry (SOURCE_SCANS), or one run for a file added there (lead-files' family check).
    // Or its own `// scans:` header line (round 68, the backlog-after-round-66 point 4).
    // A file with a header is judged by it alone, `// scans: none` too (round 70, the round-68-tests-reach report point 4).
    const own = (f: string) => headerScans(texts.get(f) as string) !== undefined;
    const unregistered = SCAN_FOLDER_LITERALS.flatMap((s) => scansOf(s.re).filter((f) => !NOT_SCANS[f] && !registeredScan(f, undefined, undefined, s.top) && !own(f)).map((f) => `${f} (${s.top}/)`));
    expect(unregistered, "a test that lists a packages/ or scripts/ folder and reads its files: a `// scans: <tree>/` line among its header's comment lines, or an entry in scripts/registry-checks.ts REGISTRY_CHECKS with the trees it reads (names \".\", or `scan: true` beside a test name), so lint:changed and test-inputs.ts --related run it on a change there; or to scripts/test-inputs.ts NOT_SCANS with why").toEqual([]);
    const all = new Set(SCAN_FOLDER_LITERALS.flatMap((s) => scansOf(s.re)));
    expect(Object.keys(NOT_SCANS).filter((f) => !all.has(f)), "a NOT_SCANS entry that no longer lists a packages/ or scripts/ folder").toEqual([]);
  });

  // A review of round 110: tests/identity.test.ts read HEAD's closure, passed under lint:changed before the commit
  // that broke it, and premerge took the pass kept at the disk's files for that commit.
  it("has no test read this checkout's last commit where the files on the disk are meant", () => {
    const root = join(import.meta.dirname, "..");
    const tests = readdirSync(join(root, "tests"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".test.ts"));
    const old = [/\b(?:treeAt|editsAt|kitEditsAt|setsDiff)\(.*"HEAD"\)/, /\("git", \["grep",(?!.*"--untracked")/, /\("git", \["ls-files",(?!.*"--others")/];
    const found = tests.flatMap((f) => old.flatMap((re) => codeLines(readFileSync(join(root, "tests", f), "utf8"), re).map((l) => `tests/${f}: ${JSON.stringify(l)}`)));
    expect(found, "lint:changed keeps the pass at the files on the disk: a ref of this checkout is tests/helpers/disk.ts diskCommit(), git grep takes --untracked, git ls-files --cached --others --exclude-standard").toEqual([]);
  });

  it("names the lines of an unregistered scan in a changed test file, as lint:changed prints it", () => {
    const fake = ["import { readdirSync } from \"node:fs\";", "const files = readdirSync(dir);", "const tree = [\"packages/logs\", \"docs\"];", ""].join("\n");
    expect(unregisteredScan("tests/new.test.ts", fake)).toMatch(/^tests\/new\.test\.ts lists a folder \(tests\/new\.test\.ts:2: const files = readdirSync\(dir\);\) and names a packages\/ folder \(tests\/new\.test\.ts:3: .*REGISTRY_CHECKS.*NOT_SCANS/);
    expect(unregisteredScan("tests/new.test.ts", fake.replace("\"packages/logs\"", "\"packages/logs/x.ts\""))).toBeUndefined();
    expect(unregisteredScan("tests/stops-source.test.ts", fake)).toBeUndefined();
    expect(unregisteredScan("tests/test-inputs.test.ts", fake)).toBeUndefined();
    // A scripts/ folder too (round 66): registered for packages/ only isn't registered for it.
    const scripts = fake.replace("\"packages/logs\"", "\"scripts\"");
    expect(unregisteredScan("tests/new.test.ts", scripts)).toMatch(/names a scripts\/ folder \(tests\/new\.test\.ts:3: /);
    expect(unregisteredScan("tests/stops-source.test.ts", scripts)).toMatch(/names a scripts\/ folder/);
    expect(unregisteredScan("tests/measure-importers.test.ts", scripts)).toBeUndefined();
    // Its own header line registers it (round 68), for the trees it names.
    expect(unregisteredScan("tests/new.test.ts", `// A new scan.\n// scans: scripts/\n${scripts}`)).toBeUndefined();
    // Round 70 (the round-68-tests-reach report point 4): a file with a header is judged by it alone, the folder
    // literals of its test data aside; `// scans: none` declares a file that lists folders and reads no tree.
    expect(unregisteredScan("tests/new.test.ts", `// scans: scripts/\n${fake}`)).toBeUndefined();
    expect(unregisteredScan("tests/new.test.ts", `// A fake checkout.\n// scans: none\n${fake}`)).toBeUndefined();
    // Round 71 (the round-70-tests-reach report point 3): a literal compared with names no folder, one listed still does.
    const filtered = ["import { readdirSync } from \"node:fs\";", "const files = readdirSync(\"tests/snapshots\");", "const mine = closure.filter((p) => !p.startsWith(\"packages/\") && p !== \"scripts\");", "const cut = p.replace(\"packages/logs/\", \"\");", ""].join("\n");
    expect(unregisteredScan("tests/new.test.ts", filtered)).toBeUndefined();
    expect(unregisteredScan("tests/new.test.ts", `${filtered}const tree = "packages/logs";\n`)).toMatch(/names a packages\/ folder \(tests\/new\.test\.ts:5: const tree = "packages\/logs";\).*`\/\/ scans: none`/);
    expect(unregisteredScan("tests/new.test.ts", `// A fake checkout.\n${fake}`)).toMatch(/`\/\/ scans: packages\/…`/);
  });

  // Round 68 (the backlog-after-round-66 point 4): a scan registers in its own file, with no edit of the shared list.
  it("reads a test's own `// scans:` header line, in the keys, --related and lint:changed's checks", () => {
    expect(headerScans("// The test.\n//\n// scans: scripts/, packages/logs/src/\nimport x from \"y\";\n")).toEqual(["scripts/", "packages/logs/src/"]);
    expect(headerScans("// The test.\nimport x from \"y\";\n// scans: scripts/\n")).toBeUndefined();
    expect(headerScans("\n// scans: not a path!, docs/x.md\n")).toEqual(["docs/x.md"]);
    expect(headerScans("// no scans here\n")).toBeUndefined();
    expect(headerScans("// A fake tree.\n// scans: none (a temporary folder's paths)\n")).toEqual([]);
    const t = tree({ ...LIB, "tests/own.test.ts": "// scans: packages/x/src/\nimport { readdirSync } from \"node:fs\";\n", "tests/other.test.ts": "// nothing\n" });
    expect(scansAt(t).get("tests/own.test.ts")).toEqual(["packages/x/src/"]);
    expect(scansAt(t).has("tests/other.test.ts")).toBe(false);
    expect(relatedTests(new ImportGraph(t), ["tests/own.test.ts", "tests/other.test.ts"], ["packages/x/src/c.ts"])).toEqual(["tests/own.test.ts"]);
    expect(inputKeys(t, ["tests/own.test.ts"])[0]?.scans).toEqual(["packages/x/src/"]);
    const checks = registryChecks(["packages/x/src/c.ts"], [], () => [], () => undefined, [...REGISTRY_CHECKS, { files: ["packages/x/src/"], test: "tests/own.test.ts", names: ".", scan: true }]);
    expect(checks.map((c) => c.test)).toContain("tests/own.test.ts");
    // The working tree's self-registered tests join lint:changed's list (tests/holdout-paths.test.ts is one).
    expect(headerChecks().map((c) => c.test)).toContain("tests/holdout-paths.test.ts");
    expect(registryChecks(["scripts/journal.ts"]).map((c) => c.test)).toContain("tests/holdout-paths.test.ts");
    // Round 84 (the round-73-a-lint-guard report point 2): a header line a diff adds runs the registry's own tests.
    const own = (line: string) => registryChecks(["tests/own.test.ts"], [], () => ["// A new scan.", line]).map((c) => c.test).filter((x) => x === "tests/engine-assumptions.test.ts" || x === "tests/test-inputs.test.ts");
    expect(own("// scans: tests/")).toEqual(["tests/engine-assumptions.test.ts", "tests/test-inputs.test.ts"]);
    expect(own("  // scans: tests/ (quoted in a test)")).toEqual([]);
  });

  it("runs the scan of a changed tree, and keys the scan test by it", () => {
    expect(registryChecks(["packages/logs/src/replayrun.ts"]).map((c) => c.test)).toEqual(expect.arrayContaining(["tests/stops-source.test.ts", "tests/cast-event-readers.test.ts", "tests/enemy-readers.test.ts", "tests/stage-factor-readers.test.ts", "tests/answer-cache.test.ts"]));
    expect(registryChecks(["packages/data/kits/operators/chr_0035_liino.json"]).map((c) => c.test)).toContain("tests/kit-edit.test.ts");
    expect(SOURCE_SCANS.get("tests/zmdlogs-move.test.ts")).toEqual(["packages/cli/src/commands/zmdlogs/"]);
    // A test of several scan entries reads every one's trees; an entry with a test name, unmarked, isn't a scan.
    const merged = sourceScans([...REGISTRY_CHECKS, { files: ["docs/x.md"], test: "tests/stops-source.test.ts", names: "." }]);
    expect(merged.get("tests/stops-source.test.ts")).toEqual(["packages/logs/src/", "docs/x.md"]);
    expect(SOURCE_SCANS.get("tests/answer-cache.test.ts")).toEqual(["packages/logs/src/", "packages/engine/src/", "packages/data/src/"]);
    expect(SOURCE_SCANS.has("tests/engine-assumptions.test.ts")).toBe(false);
  });
});

// Round 60 (the round-59-rule-driver report point 3): a change the pending logs' check doesn't read skips snapshots'
// pending step. The real tree: planning/ is behind @efsim/engine's barrel, which the log check imports name by name.
//
// The tree is the disk's (round 73, the round-72-lint-guard report point 2: a new helper-header test read HEAD and
// failed in lint:changed while the headers were only on disk, and the commit guard wants that pass before the commit
// that would make it pass).
describe("the log check's reach (logReach, --log-reach)", () => {
  const disk = treeAt(diskCommit());
  const edited = (paths: readonly string[]): Tree => {
    const blobs = new Map(disk.blobs);
    for (const p of paths) blobs.set(p, `edited-${p}`);
    // An edit of code, not only of the blob: the log check's key reads a .ts file's code (codeIds, round 68).
    return { ...disk, blobs, text: (p) => (paths.includes(p) ? `${disk.text(p)}\nexport const EDITED = 1;\n` : disk.text(p)), blobOf: (p) => blobs.get(p) ?? disk.blobOf(p) };
  };

  it("finds no reach for a change to planning/, the CLI, a probe, a doc or an example; a log module, a kit or a fixture reaches it", () => {
    expect(logCheckTests(disk).length).toBeGreaterThanOrEqual(4);
    const none = logReach(disk, edited(["packages/engine/src/planning/policy.ts", "packages/engine/src/planning/policydiag.ts", "packages/cli/src/diagnose.ts", "scripts/probes/README.md", "scripts/smoke.ts"]));
    expect(none).toMatchObject({ same: true, reasons: [] });
    expect(logReachLines(none, "base", "HEAD")[0]).toMatch(/^log reach: none/);
    // Round 68 (the round-66-friction-tools report point 1): which case applies, a kept run of these inputs or none.
    expect(logReachLines(none, "base", "HEAD", { at: Date.UTC(2026, 11, 8, 10, 30), worktree: "/w/agent-x" })[0]).toMatch(/copies their files from the kept run of 2026-12-08T10:30 in \/w\/agent-x/);
    expect(logReachLines(none, "base", "HEAD", null)[0]).toMatch(new RegExp(`no kept run of these inputs \\(key ${none.key.slice(0, 12)}\\): snapshots:update runs the pending step`));
    const logs = logReach(disk, edited(["packages/logs/src/logcheck.ts", "packages/engine/src/timeline/drivers.ts"]));
    expect(logs.same).toBe(false);
    expect(logs.reasons).toEqual(expect.arrayContaining(["closure packages/logs/src/logcheck.ts", "closure packages/engine/src/timeline/drivers.ts"]));
    const kit = [...disk.blobs.keys()].find((p) => p.startsWith("packages/data/kits/operators/")) as string;
    expect(logReach(disk, edited([kit])).reasons).toEqual([`shared ${kit}`]);
    const fixtures: Tree = { ...disk, folders: new Map([...disk.folders, ["fixtures", "another-tree"]]) };
    expect(logReach(disk, fixtures).reasons).toEqual(["folder fixtures"]);
  });

  // Round 68 (the round-66-friction-tools report point 2): the log check's key reads a .ts file's code, not its comments.
  it("finds no reach for a comment-only change to a log module; a token's change reaches it", () => {
    const file = "packages/logs/src/logcheck.ts";
    const text = disk.text(file);
    const rewritten = (to: string): Tree => {
      const blobs = new Map(disk.blobs);
      blobs.set(file, `rewritten-${to.length}-${to.slice(-40)}`);
      return { ...disk, blobs, text: (p) => (p === file ? to : disk.text(p)), blobOf: (p) => blobs.get(p) ?? disk.blobOf(p) };
    };
    const comments = rewritten(`// A new header line.\n${text.replace(/\n/, "\n/** a doc comment */\n")}\n// the end\n`);
    expect(logReach(disk, comments)).toMatchObject({ same: true, reasons: [] });
    expect(codeIds(disk)(file)).toBe(codeIds(comments)(file));
    expect(codeIds(disk)("package.json")).toBe(disk.blobs.get("package.json"));
    const code = logReach(disk, rewritten(`${text}\nexport const R68 = 1;\n`));
    expect(code).toMatchObject({ same: false, reasons: [`closure ${file}`] });
  });

  // Round 72 (the round-71-guard-registries report point 3): a test-only flag put in tests/snapshot.ts reached the
  // pending logs' check; each tests/ helper there says so in its header (tests/setup-shared-data.ts, which every test
  // loads, left out: an edit there reruns every test anyway).
  it("has every tests/ helper of the pending logs' check say so in its header", () => {
    const graph = new ImportGraph(disk);
    const helpers = new Set(logCheckTests(disk).flatMap((t) => [...graph.closure(t)]).filter((f) => f.startsWith("tests/") && !f.endsWith(".test.ts") && f !== "tests/setup-shared-data.ts"));
    expect(helpers.size).toBeGreaterThan(0);
    const unmarked = [...helpers].filter((f) => !disk.text(f).slice(0, 400).includes("In the pending logs' check's closure"));
    expect(unmarked, "start its header with lint:changed's words: \"In the pending logs' check's closure (test-inputs.ts logCheckKey): a change to this file's code, not a comment, makes snapshots:update replay the pending logs …\"").toEqual([]);
  });

  // Round 68 (the backlog-after-round-66 point 1): vitest.shared.ts imports the linking from worktree-links.ts, not
  // setup-worktree.ts, so a change to a script's help (scripts/usage.ts) reruns only the tests that import a script.
  it("reaches no script's help from the files every test loads", () => {
    const graph = new ImportGraph(disk);
    for (const f of ["vitest.shared.ts", "tests/setup-shared-data.ts"]) expect(graph.chain(f, "scripts/usage.ts"), `${f} reaches scripts/usage.ts`).toBeUndefined();
  });

  // premerge's narrow key for these files reads tests/snapshots by LOG_CHECK_READS' files, not the folder: true only
  // while their closure names no other snapshot file and lists no snapshots folder.
  it("names no other snapshot file in the pending logs' check, and lists no snapshots folder (LOG_CHECK_READS)", () => {
    // The key's own rule (test-inputs.ts snapshotReads, round 62): the files the closures name, or the folder whole.
    const graph = new ImportGraph(disk);
    const reads = logCheckTests(disk).map((t) => snapshotReads(graph, graph.closure(t)));
    expect(reads.filter((r) => r === "folder"), "a file of the pending logs' check lists a snapshots folder or builds a path there: premerge's narrow key (logCheckFileKeys) must read the folder whole").toEqual([]);
    const named = new Set(reads.flatMap((r) => (r === "folder" ? [] : r)));
    expect([...named].filter((s) => !(LOG_CHECK_READS as readonly string[]).includes(s)), "a file of the pending logs' check names another snapshot file: add it to test-inputs.ts LOG_CHECK_READS").toEqual([]);
    expect(named.size).toBeGreaterThan(0);
    // The narrow key moves with a file it reads, not with examples.json.
    const keys = logCheckFileKeys(disk);
    expect([...keys.values()].every((k) => k.startsWith("logcheck:"))).toBe(true);
    const moved = (p: string) => logCheckFileKeys(edited([p]));
    expect([...moved("tests/snapshots/examples.json").values()]).toEqual([...keys.values()]);
    expect([...moved("tests/snapshots/log-verdicts-pending.json").values()]).not.toEqual([...keys.values()]);
  });
});

// Round 70 (the round-68-tests-reach report point 1): tests/merge.test.ts copied a fixed list of scripts into a
// throwaway repository; journal.ts gained an import, and the copy's `node scripts/journal.ts` failed only in premerge.
describe("a script copied into a throwaway repository (tests/helpers/script-copy.ts)", () => {
  it("copies the scripts a test runs with every relative module they import statically", () => {
    expect(staticImports('import { a } from "./a.ts";\nimport type { B } from "../b.ts";\nexport { c } from "./c.ts";\nimport "./d.ts";\nimport {\n  e,\n} from "./e.ts";\nimport x from "node:fs";\n// import { f } from "./f.ts";\nconst g = await import("./g.ts");\n')).toEqual(["./a.ts", "../b.ts", "./c.ts", "./d.ts", "./e.ts"]);
    const dir = mkdtempSync(join(tmpdir(), "efsim-script-copy-"));
    try {
      expect(copyScriptClosure(dir, ["scripts/journal.ts"])).toEqual(["scripts/holdout-paths.ts", "scripts/journal.ts", "scripts/usage.ts"]);
      expect(readFileSync(join(dir, "scripts/usage.ts"), "utf8")).toBe(readFileSync(join(import.meta.dirname, "../scripts/usage.ts"), "utf8"));
      expect(() => copyScriptClosure(dir, ["scripts/no-such.ts"])).toThrow(/no file scripts\/no-such\.ts/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("is how every test copies a scripts/ file (copyScriptClosure), never a copyFileSync or cpSync of its own", () => {
    const root = join(import.meta.dirname, "..");
    const tests = [...readdirSync(join(root, "tests")).map((f) => `tests/${f}`), ...readdirSync(join(root, "tests/slow")).map((f) => `tests/slow/${f}`)].filter((f) => f.endsWith(".test.ts"));
    const byHand = tests.filter((f) => /\b(?:copyFileSync|cpSync)\([^\n]*["'`]scripts\b/.test(readFileSync(join(root, f), "utf8")));
    expect(byHand, "a test copying scripts by hand misses the imports they gain: tests/helpers/script-copy.ts copyScriptClosure(root, [<the scripts it runs>])").toEqual([]);
  });
});
