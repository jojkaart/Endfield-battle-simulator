// scripts/split-module.ts (round 15, round 14's own report point 1): a module split by top-level statement, its
// importers and citations following each name, checked as a move by AST.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dirtyAgainstHead, dirtyRefusal, entryAwaitWarning, pathPinningLines, reexportLines, rewriteCitations, rewriteImporter, specBetween, splitPlan, statementTexts, toTarget, topLevelAwait, viaLines } from "../scripts/split-module.ts";
import { pathPinningTests } from "../scripts/test-inputs.ts";

const SOURCE = [
  "// The replay.",
  "",
  'import { FPS } from "@efsim/engine";',
  'import type { LogHit } from "./zmdlogs.ts";',
  "",
  "const msOf = (f: number) => (f * 1000) / FPS;",
  "",
  "/** A crit. */",
  "export interface Crit {",
  "  readonly hit: LogHit;",
  "}",
  "",
  "export function shownCrits(hits: readonly LogHit[]): Crit[] {",
  "  return hits.map((hit) => ({ hit, t: msOf(1) }));",
  "}",
  "",
  "export function replay(hits: readonly LogHit[]): number {",
  "  return shownCrits(hits).length;",
  "}",
  "",
].join("\n");

describe("split-module", () => {
  const plan = splitPlan("buffreplay.ts", SOURCE, { "replaycrits.ts": ["Crit", "shownCrits"] });

  it("moves the statements, imports the siblings' names they read, and exports a name another file reads", () => {
    const crits = plan.texts.get("replaycrits.ts") as string;
    const main = plan.texts.get("buffreplay.ts") as string;
    expect(crits).toContain('import { FPS } from "@efsim/engine";');
    expect(crits).toContain('import { msOf } from "./buffreplay.ts";');
    expect(crits).toMatch(/\/\*\* A crit\. \*\/\nexport interface Crit/);
    expect(main).toMatch(/^\/\/ The replay\.\n/);
    expect(main).toContain('import { shownCrits } from "./replaycrits.ts";');
    expect(main).toContain("export const msOf");
    expect(plan.exportsAdded).toEqual(["msOf"]);
    // A move: the same statements, export aside.
    expect(statementTexts(plan.texts)).toEqual(statementTexts([["buffreplay.ts", SOURCE]]));
    expect(() => splitPlan("buffreplay.ts", SOURCE, { "x.ts": ["nothing"] })).toThrow(/declares no top-level nothing/);
    // The two now import each other: a cycle main refuses without --allow-cycle.
    expect(plan.cycles).toEqual(["buffreplay.ts and replaycrits.ts import each other (shownCrits / msOf)"]);
  });

  it("copies a helper the moved code reads instead of exporting it, so no cycle is left (round 33, round 32's own report point 2)", () => {
    const copied = splitPlan("buffreplay.ts", SOURCE, { "replaycrits.ts": ["Crit", "shownCrits"] }, ["msOf"]);
    const crits = copied.texts.get("replaycrits.ts") as string;
    const main = copied.texts.get("buffreplay.ts") as string;
    expect(crits).toContain("const msOf = (f: number) => (f * 1000) / FPS;");
    expect(crits).not.toContain("./buffreplay.ts");
    expect(main).toContain("const msOf");
    expect(main).not.toContain("export const msOf");
    expect(copied.exportsAdded).toEqual([]);
    expect(copied.cycles).toEqual([]);
    expect(copied.copied).toEqual(new Map([["replaycrits.ts", ["msOf"]]]));
    // Nothing left in buffreplay.ts reads msOf: the dry run says to move it instead.
    expect(copied.unusedInSource).toEqual(["msOf"]);
    expect(() => splitPlan("buffreplay.ts", SOURCE, { "replaycrits.ts": ["shownCrits"] }, ["shownCrits"])).toThrow(/both moved/);
  });

  it("rewrites an importer by where each name went, and an index's export * gains the new file", () => {
    const importer = 'import { replay, shownCrits, type Crit } from "./buffreplay.ts";\nimport type { Crit as C } from "../src/buffreplay.ts";\n';
    expect(rewriteImporter("/r/src/views.ts", importer, "/r/src/buffreplay.ts", plan.home, ["replaycrits.ts"])).toBe(
      'import { replay } from "./buffreplay.ts";\nimport { shownCrits, type Crit } from "./replaycrits.ts";\nimport type { Crit as C } from "./replaycrits.ts";\n',
    );
    expect(rewriteImporter("/r/src/index.ts", 'export * from "./buffreplay.ts";\n', "/r/src/buffreplay.ts", plan.home, ["replaycrits.ts"])).toBe('export * from "./buffreplay.ts";\nexport * from "./replaycrits.ts";\n');
    expect(rewriteImporter("/r/src/other.ts", 'import { replay } from "./buffreplay.ts";\n', "/r/src/buffreplay.ts", plan.home, ["replaycrits.ts"])).toBe('import { replay } from "./buffreplay.ts";\n');
  });

  it("keeps a statement among the imports out of the copied import block (round 66, the round-64-measure-identity report point 6)", () => {
    // measure.ts's `type DecisionCounts` sat between two imports: the block went whole into the new file and stayed in
    // the original beside the body's own copy, declared twice there.
    const among = SOURCE.replace('import type { LogHit } from "./zmdlogs.ts";', 'type Counts = Readonly<Record<string, number>>;\nimport type { LogHit } from "./zmdlogs.ts";');
    const p = splitPlan("buffreplay.ts", among, { "replaycrits.ts": ["Crit", "shownCrits"] });
    const crits = p.texts.get("replaycrits.ts") as string;
    const main = p.texts.get("buffreplay.ts") as string;
    expect(crits).not.toContain("type Counts");
    expect(crits).toContain('import type { LogHit } from "./zmdlogs.ts";');
    expect(main.match(/type Counts/g)).toHaveLength(1);
    expect(statementTexts(p.texts)).toEqual(statementTexts([["buffreplay.ts", among]]));
  });

  // Round 70 (the round-68-measure-lock report point 3): jobLabel's own `const main` read as testlock.ts's top-level
  // main, and the split refused as a cycle.
  it("reads a local of a top-level name's name (a variable, a parameter, an inner function) as no reference to it", () => {
    const shadow = [
      "function main(): void {}",
      "",
      "export function jobLabel(argv: string[]): string {",
      "  const main = argv[0];",
      "  const pick = (main: string) => main.length;",
      "  function helper(): void {}",
      "  return `${main}${pick(main)}${String(helper)}`;",
      "}",
      "",
      "export function other(): void {",
      "  main();",
      "}",
      "",
      "function helper(): void {}",
      "export const both = { main, helper };",
      "",
    ].join("\n");
    const p = splitPlan("testlock.ts", shadow, { "lockqueue.ts": ["jobLabel"] });
    expect(p.cycles).toEqual([]);
    expect(p.texts.get("lockqueue.ts")).not.toContain("./testlock.ts");
    // A real reference still counts: `other` (moved) calls main, `both` names it by shorthand.
    const q = splitPlan("testlock.ts", shadow, { "lockqueue.ts": ["other", "both"] });
    expect(q.texts.get("lockqueue.ts")).toContain('import { helper, main } from "./testlock.ts";');
  });

  it("rewrites the citations of a moved name", () => {
    expect(rewriteCitations("buffreplay.ts shownCrits and buffreplay.ts `Crit`, buffreplay.ts replay", "buffreplay.ts", plan.home)).toBe("replaycrits.ts shownCrits and replaycrits.ts `Crit`, buffreplay.ts replay");
  });
});

// Round 58 (the round-56-engine-records report point 1): search.ts's key rules went to timeline/statekey.ts by hand.
describe("split-module into another folder, --via a barrel (round 58)", () => {
  const SEARCH = [
    "// The search.",
    "",
    'import { FPS, type TimelineState } from "../core.ts";',
    'import { other } from "./other.ts";',
    "",
    "export interface KeyRule {",
    "  readonly field: keyof TimelineState;",
    "}",
    "",
    "export const STATE_KEY: readonly KeyRule[] = [];",
    "",
    "export function search(): number {",
    "  return STATE_KEY.length + FPS + other;",
    "}",
    "",
  ].join("\n");
  const targets = { "../timeline/statekey.ts": ["KeyRule", "STATE_KEY"] };

  it("writes the new file's specifiers from its own folder, the original's import block among them", () => {
    expect(specBetween("search.ts", "../timeline/statekey.ts")).toBe("../timeline/statekey.ts");
    expect(specBetween("../timeline/statekey.ts", "search.ts", "/r/src/planning")).toBe("../planning/search.ts");
    expect(specBetween("../core.ts", "../timeline/statekey.ts")).toBe("./timeline/statekey.ts");
    const plan = splitPlan("search.ts", SEARCH, targets, [], { dir: "/r/src/planning" });
    const moved = plan.texts.get("../timeline/statekey.ts") as string;
    expect(moved).toMatch(/^\/\/ statekey\.ts: split from \.\.\/planning\/search\.ts \(split-module\.ts\)/);
    expect(moved).toContain('import { FPS, type TimelineState } from "../core.ts";');
    expect(moved).toContain('import { other } from "../planning/other.ts";');
    expect(plan.texts.get("search.ts")).toContain('import { STATE_KEY } from "../timeline/statekey.ts";');
    expect(statementTexts(plan.texts)).toEqual(statementTexts([["search.ts", SEARCH]]));
  });

  it("--via: the original reads the moved names through the barrel, which re-exports them and what the original exported", () => {
    const plan = splitPlan("search.ts", SEARCH, targets, [], { via: "../core.ts", dir: "/r/src/planning" });
    expect(plan.texts.get("search.ts")).toContain('import { STATE_KEY } from "../core.ts";');
    expect(plan.viaExports).toEqual([{ file: "../timeline/statekey.ts", names: ["KeyRule", "STATE_KEY"] }]);
    expect(viaLines("../core.ts", plan.viaExports, plan.isType, 'export * from "./model.ts";\n')).toEqual(['export { STATE_KEY } from "./timeline/statekey.ts";', 'export type { KeyRule } from "./timeline/statekey.ts";']);
    expect(viaLines("../core.ts", plan.viaExports, plan.isType, 'export { STATE_KEY } from "./timeline/statekey.ts";\n')).toEqual(['export type { KeyRule } from "./timeline/statekey.ts";']);
    // An importer in the source's folder through the barrel, one elsewhere straight from the new file.
    const importer = 'import { search, STATE_KEY } from "./search.ts";\n';
    expect(rewriteImporter("/r/src/planning/rules.ts", importer, "/r/src/planning/search.ts", plan.home, ["../timeline/statekey.ts"], "/r/src/core.ts")).toBe('import { STATE_KEY } from "../core.ts";\nimport { search } from "./search.ts";\n');
    expect(rewriteImporter("/r/tests/x.test.ts", 'import { STATE_KEY } from "../src/planning/search.ts";\n', "/r/src/planning/search.ts", plan.home, ["../timeline/statekey.ts"], "/r/src/core.ts")).toBe('import { STATE_KEY } from "../src/timeline/statekey.ts";\n');
    expect(rewriteCitations("search.ts STATE_KEY", "search.ts", plan.home)).toBe("statekey.ts STATE_KEY");
    const repo = new Map([["../timeline/statekey.ts", "packages/engine/src/timeline/statekey.ts"]]);
    expect(rewriteCitations("its planning/search.ts STATE_KEY rule, src/planning/search.ts `KeyRule`, planning/search.ts search", "search.ts", plan.home, repo)).toBe("its timeline/statekey.ts STATE_KEY rule, src/timeline/statekey.ts `KeyRule`, planning/search.ts search");
  });
});

describe("split-module --reexport (round 24)", () => {
  it("re-exports the moved names the original exported, types apart, so no importer changes", () => {
    // The placement-paths report point 3: moving ultimateEventRead rewrote the parallel agent's views.ts.
    const plan = splitPlan("buffreplay.ts", SOURCE, { "replaycrits.ts": ["Crit", "shownCrits", "msOf"] });
    expect(reexportLines("buffreplay.ts", SOURCE, { "replaycrits.ts": ["Crit", "shownCrits", "msOf"] }, plan.isType)).toEqual([
      'export { shownCrits } from "./replaycrits.ts";',
      'export type { Crit } from "./replaycrits.ts";',
    ]);
  });
});

// Round 68 (the round-66-tests-reach report point 4): `--to scripts/x.ts` for a scripts/ source said only "no folder
// scripts/scripts".
describe("split-module's --to path (toTarget)", () => {
  const folders = new Set(["", "scripts", "scripts/probes", "packages/engine/src/timeline", "packages/engine/src/planning"]);
  const exists = (d: string) => folders.has(d);
  it("reads a path relative to the source's folder as it is", () => {
    expect(toTarget("scripts/lint-changed.ts", "registry-checks.ts", exists)).toEqual({ to: "registry-checks.ts" });
    expect(toTarget("packages/engine/src/planning/policy.ts", "../timeline/statekey.ts", exists)).toEqual({ to: "../timeline/statekey.ts" });
  });

  it("takes a path from the repository's root that starts with the source's folder, and says so", () => {
    const t = toTarget("scripts/lint-changed.ts", "scripts/registry-checks.ts", exists);
    expect(t).toEqual({ to: "registry-checks.ts", note: "split-module: --to scripts/registry-checks.ts read from the repository root (it names the new file relative to scripts/: --to registry-checks.ts)" });
    expect(toTarget("scripts/lint-changed.ts", "scripts/probes/x.ts", exists)).toMatchObject({ to: "probes/x.ts" });
  });

  it("names the rule where the folder is nowhere", () => {
    expect(toTarget("scripts/lint-changed.ts", "nowhere/x.ts", exists)).toEqual({ error: "split-module: no folder scripts/nowhere: --to names the new file relative to the source's folder (scripts/), in a folder that exists (another folder's file: --to ../<folder>/<file>.ts)" });
  });
});

// Round 42 (the backlog-after-round-40 point 4): split-module.ts and zmdlogs-move.ts refuse to write over files that
// differ from HEAD (--dirty writes anyway).
describe("dirtyAgainstHead: the files a move rewrites that differ from HEAD", () => {
  it("names staged, unstaged and untracked paths among those asked, nothing else", () => {
    const dir = mkdtempSync(join(tmpdir(), "dirty-"));
    try {
      const git = (...a: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" });
      git("init", "-q");
      mkdirSync(join(dir, "docs"));
      for (const f of ["a.ts", "b.ts", "c.ts", "docs/f.json"]) writeFileSync(join(dir, f), "x\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      expect(dirtyAgainstHead(dir, ["a.ts", "b.ts", "docs/f.json"])).toEqual([]);
      writeFileSync(join(dir, "a.ts"), "y\n");
      writeFileSync(join(dir, "docs/f.json"), "y\n");
      git("add", "docs/f.json");
      writeFileSync(join(dir, "c.ts"), "y\n");
      writeFileSync(join(dir, "new.ts"), "y\n");
      expect(dirtyAgainstHead(dir, ["a.ts", "b.ts", "docs/f.json", "new.ts"]).sort()).toEqual(["a.ts", "docs/f.json", "new.ts"]);
      expect(dirtyAgainstHead(dir, [])).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses naming the paths and --dirty", () => {
    expect(dirtyRefusal("zmdlogs-move", [])).toBeNull();
    expect(dirtyRefusal("zmdlogs-move", ["packages/cli/src/commands/zmdlogs.ts"])).toBe(
      "zmdlogs-move: refused: packages/cli/src/commands/zmdlogs.ts differs from HEAD: commit or check out first, so the move is its own commit and a plain checkout undoes it (--dirty writes anyway)",
    );
  });
});

// Round 72 (the round-71-measure-queue report point 1): tests/lead-files.test.ts quoted "scripts/measure.ts", which a
// split moved a call out of, and failed only at premerge: no import or name led to it.
describe("split-module's path-pinning tests", () => {
  it("finds the tests quoting the source path whole, and names the command that runs them", () => {
    const texts: Record<string, string> = {
      "tests/a.test.ts": 'expect(files).toContain("scripts/measure.ts");',
      "tests/b.test.ts": 'readFileSync(join(ROOT, "scripts/measure.ts"))',
      "tests/c.test.ts": 'import { x } from "../scripts/measure.ts"; "scripts/measure.tsx"; "scripts/measure-queue.ts"',
      "tests/slow/d.test.ts": '`/repo/scripts/measure.ts`',
    };
    const got = pathPinningTests(Object.keys(texts), ["scripts/measure.ts"], (t) => texts[t] as string);
    expect(got.get("scripts/measure.ts")).toEqual(["tests/a.test.ts", "tests/b.test.ts", "tests/slow/d.test.ts"]);
    expect(pathPinningLines("scripts/measure.ts", ["tests/a.test.ts", "tests/slow/d.test.ts"])).toEqual([
      "split-module: 2 test file(s) quote scripts/measure.ts as a path (a scan of where a call or a name lives may pin it there, and no import leads to them): npx vitest run tests/a.test.ts; npx vitest run --config vitest.logs.config.ts tests/slow/d.test.ts",
    ]);
    expect(pathPinningLines("scripts/measure.ts", [])).toEqual([]);
  });
});

// Round 72 (the round-71-measure-queue report point 2): measure.ts's entry awaited a dynamic import of the file split
// from it, which imported measure.ts back, and the queued measure hung.
describe("split-module's top-level await warning", () => {
  const source = ["export function helper(): number {", "  return 1;", "}", "export function queue(): number {", "  return helper();", "}", "if (process.argv[1]) {", "  const m = await import(\"./queue.ts\");", "  m.queue();", "}", ""].join("\n");
  it("warns when a new file imports the source back and the source awaits at its top level", () => {
    const plan = splitPlan("measure.ts", source, { "queue.ts": ["queue"] });
    const importers = [...plan.files].filter(([f, p]) => f !== "measure.ts" && p.imports.has("measure.ts")).map(([f]) => f);
    expect(importers).toEqual(["queue.ts"]);
    expect(entryAwaitWarning("measure.ts", plan.texts.get("measure.ts") ?? source, importers)).toMatch(/^warning: measure\.ts awaits at its top level \(line \d+\) and queue\.ts imports it back: .*wrap the entry.s work in an async main/);
    expect(entryAwaitWarning("measure.ts", source, [])).toBeUndefined();
  });

  it("finds a top-level await inside a block, not inside a function", () => {
    expect(topLevelAwait("x.ts", "if (a) {\n  await f();\n}\n")).toBe(2);
    expect(topLevelAwait("x.ts", "for await (const x of xs) g(x);\n")).toBe(1);
    expect(topLevelAwait("x.ts", "async function main() {\n  await f();\n}\nvoid main();\n")).toBeUndefined();
    expect(topLevelAwait("x.ts", "const f = async () => await g();\n")).toBeUndefined();
  });
});
