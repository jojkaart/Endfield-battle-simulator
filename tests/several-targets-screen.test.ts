// The import's several-targets screen (packages/logs/src/severaltargets.ts; round 28, the 1.7 builds report point 4:
// aff7's two Heavy Rams under one id were found after a round of checks): from the hits alone, a kill short of the
// fight's end beside status twins or a total over Max HP. Over the development logs it flags exactly the ones marked
// severalTargets; a new log it flags is marked before any check is read.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, severalTargetsLines, severalTargetsScreen } from "@efsim/logs";

const data = loadGameData();

describe("the several-targets screen", () => {
  it("flags exactly the development logs marked severalTargets", () => {
    const rows = devFixtures().map(({ short, fx }) => ({ short, marked: fx.severalTargets !== undefined, suspect: severalTargetsScreen(data, fx).suspect }));
    expect(rows.filter((r) => r.marked !== r.suspect)).toEqual([]);
    expect(rows.filter((r) => r.marked).length).toBeGreaterThanOrEqual(5);
  });

  it("names aff7's evidence on the unmarked fixture, and Tower 24's twins without a kill as a stage's shape", () => {
    const aff7 = devFixtures({ ids: ["aff7"] })[0];
    const c703 = devFixtures({ ids: ["c703"] })[0];
    if (!aff7 || !c703) throw new Error("aff7 and c703 are development logs");
    const { severalTargets: _mark, ...unmarked } = aff7.fx;
    void _mark;
    const line = severalTargetsLines(unmarked, severalTargetsScreen(data, unmarked)).join("\n");
    expect(line).toMatch(/^several targets\? status twins 2 .*kills before the last hit 1 \(23\.\d\d s at 1\.1\d\d × Max HP\); the total 2\.08\d × Max HP/);
    expect(line).toContain('"severalTargets": true');
    const tower = severalTargetsScreen(data, c703.fx);
    expect([tower.suspect, tower.weak]).toEqual([false, true]);
    expect(severalTargetsLines(c703.fx, tower).join("\n")).toContain("no kill short of the end");
  });
});
