// scripts/split-module.ts (round 15, round 14's own report point 1): a module split by top-level statement, its
// importers and citations following each name, checked as a move by AST.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dirtyAgainstHead, dirtyRefusal, reexportLines, rewriteCitations, rewriteImporter, splitPlan, statementTexts } from "../scripts/split-module.ts";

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

  it("rewrites the citations of a moved name", () => {
    expect(rewriteCitations("buffreplay.ts shownCrits and buffreplay.ts `Crit`, buffreplay.ts replay", "buffreplay.ts", plan.home)).toBe("replaycrits.ts shownCrits and replaycrits.ts `Crit`, buffreplay.ts replay");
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
