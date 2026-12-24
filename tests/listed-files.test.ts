// scans: packages/data/src/
// The game data folder is shared by every worktree, and another one's globs add files to it (fetch-data.ts --union). A
// loader that lists Json/SkillData or Json/BuffData reads only what this checkout's tables.json covers (sources.ts
// listedFiles; round 124: five bosses' globs gave every worktree's data a weakness value at once).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isFileListed, listedFile, listedFiles } from "../packages/data/src/sources.ts";
import { codeText } from "./helpers/code-text.ts";

const SRC = new URL("../packages/data/src/", import.meta.url).pathname;

/** The modules that list a folder themselves, and which. */
const LISTERS: Readonly<Record<string, string>> = {
  "sources.ts": "listedFiles itself",
  "cache.ts": "the code's and the kits' files, and the cache's own folder",
  "kits.ts": "packages/data/kits/",
  "levelScript.ts": "a scene's LevelScriptData, once isLevelScriptListed",
};

describe("the data folder's files", () => {
  it("are listed only through sources.ts listedFiles", () => {
    const listing = readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".ts") && /\breaddirSync\(/.test(codeText(readFileSync(join(SRC, f), "utf8"))));
    expect(listing.sort()).toEqual(Object.keys(LISTERS).sort());
  });

  it("are read only where tables.json covers them", () => {
    expect(isFileListed("SkillData", "eny_9999_nobody_skill01")).toBe(false);
    expect(listedFile("SkillData", "eny_9999_nobody_skill01")).toBeUndefined();
    const rodin = listedFiles("SkillData", "eny_0051_rodin_");
    expect(rodin).toContain("eny_0051_rodin_skill13");
    expect(listedFile("SkillData", "eny_0051_rodin_skill13")).toMatch(/SkillData\/eny_0051_rodin_skill13\.json$/);
    for (const folder of ["SkillData", "BuffData"] as const) expect(listedFiles(folder, "").every((id) => isFileListed(folder, id))).toBe(true);
  });
});
