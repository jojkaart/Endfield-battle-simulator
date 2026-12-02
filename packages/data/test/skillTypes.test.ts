// Every enabled node type in the fetched SkillData and BuffData files is listed in src/skillTypes.ts: interpreted
// by the data layer, a condition the compiler leaves undecided, or walked without being interpreted (with why).
// A game patch that adds a type fails here, so a new action can't slip through the compiler's generic walk.
//
// Only the files this checkout's packages/data/tables.json covers are read (the ones its data layer can load), not
// every file in the shared data folder: a worktree reads the main checkout's data/, and a glob the lead added there
// (buff_tower_*, the Hard 11 boss buffs, 2026-12-01) failed this test in every worktree at once until the listing was
// merged (round 29). The lead's commit adding a glob lists its new types; scripts/fetch-data.ts prints them.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectNodeTypes, isBuffFileListed, isSkillFileListed, nodeTypeGaps, parseJsonExact, sourceDir } from "../src/index.ts";

describe("SkillData and BuffData node types", () => {
  const found = new Map<string, string>();
  const covered: Record<string, (id: string) => boolean> = { SkillData: isSkillFileListed, BuffData: isBuffFileListed };
  for (const [dir, listedFile] of Object.entries(covered)) {
    const path = join(sourceDir("rmxlinux"), "Json", dir);
    for (const f of readdirSync(path).filter((x) => x.endsWith(".json") && listedFile(x.slice(0, -5)))) collectNodeTypes(parseJsonExact(readFileSync(join(path, f), "utf8")), `${dir}/${f}`, found);
  }
  const gaps = nodeTypeGaps(found);

  it("are each listed in skillTypes.ts", () => {
    expect(gaps.unlisted, "types to list in packages/data/src/skillTypes.ts (interpreted, an undecided condition, or uninterpreted with why)").toEqual([]);
  });

  it("are all in the data (no stale entries)", () => {
    expect(gaps.stale).toEqual([]);
  });
});
