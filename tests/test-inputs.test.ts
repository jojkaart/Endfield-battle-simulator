// scripts/test-inputs.ts: a test file's inputs (its closure name by name through barrels, the folders it names) and
// the key premerge reuses a file's pass by (round 36, the lead's lock theme).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changedNames, declarations, ImportGraph, inputKeys, mergeLine, mergeRerunOf, namedSplit, namesWord, relatedTests, runCommands, suiteFiles, SUITES, type Tree } from "../scripts/test-inputs.ts";
import { inSmoke, queueLines, relatedLines } from "../scripts/smoke.ts";

function tree(files: Record<string, string>, folders: Record<string, string> = {}): Tree {
  const blobs = new Map(Object.entries(files).map(([p, t]) => [p, `blob-${p}-${t.length}-${t.charCodeAt(t.length - 1) || 0}`]));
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
  it("follows a named import through a barrel to the declaring file alone", () => {
    const t = tree({ ...LIB, "tests/one.test.ts": 'import { x } from "../packages/x/src/index.ts";\n' });
    const c = new ImportGraph(t).closure("tests/one.test.ts");
    expect(c.has("packages/x/src/a.ts")).toBe(true);
    expect(c.has("packages/x/src/b.ts")).toBe(false);
    expect(c.has("packages/x/src/index.ts")).toBe(false);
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
  it("reads a folder from a bare or joined literal, one file from its whole path, nothing from prose", () => {
    const t = tree({
      "tests/a.test.ts": 'const d = join(ROOT, "docs");\n',
      "tests/b.test.ts": 'const f = readFileSync("docs/accuracy.md");\n',
      "tests/c.test.ts": 'throw new Error("see docs/accuracy.md for why");\n',
      "tests/d.test.ts": "const s = `${ROOT}/tests/snapshots/x.json`;\n",
    });
    const g = new ImportGraph(t);
    expect(g.folders(["tests/a.test.ts"])).toEqual(["docs"]);
    expect(g.folders(["tests/b.test.ts"])).toEqual(["docs/accuracy.md"]);
    expect(g.folders(["tests/c.test.ts"])).toEqual([]);
    expect(g.folders(["tests/d.test.ts"])).toEqual(["tests/snapshots"]);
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
  });

  it("matches a name as a word, an id with its hyphens", () => {
    expect(namesWord("castCooldowns(x)", "castCooldowns")).toBe(true);
    expect(namesWord("castCooldownsOf(x)", "castCooldowns")).toBe(false);
    expect(namesWord('assume: { "combo-window-cooldown": "open" }', "combo-window-cooldown")).toBe(true);
    expect(namesWord('"combo-window-cooldown-2"', "combo-window-cooldown")).toBe(false);
  });

  it("splits the related tests into the named ones and the rest, and says the suites' commands apart", () => {
    const texts: Record<string, string> = { "tests/a.test.ts": "castCooldowns(1)", "tests/b.test.ts": "nothing", "tests/slow/c.test.ts": "other()" };
    const r = namedSplit(Object.keys(texts), ["x.ts", "y.json"], () => before, () => before.replace("x + 1", "x + 2").replace("return 1;", "return 0;"), (t) => texts[t] ?? "");
    expect(r).toEqual({ names: ["castCooldowns", "other"], named: ["tests/a.test.ts", "tests/slow/c.test.ts"], rest: ["tests/b.test.ts"] });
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
    expect(queued[1]).toMatch(/can't narrow this change.*premerge/);
    expect(queueLines({ ...o, changed: ["packages/data/src/tables/x.ts"] })).toEqual([]);
  });
});
