// `zmdlogs resources` (round 43, resources; packages/logs resourcesview.ts): per operator, the SP and ultimate energy
// the replay lacked at the logged casts, and the least gain/cost over an operator's later ultimates (an upper bound on
// its gains).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { resourcesView, type ResourceRecord } from "@efsim/logs";

const data = loadGameData();
const LAST_RITE = "chr_0026_lastrite";

const record = (log: string, ultimates: ResourceRecord["ultimates"], extra: Partial<ResourceRecord> = {}): ResourceRecord => ({ log, team: [LAST_RITE], spShort: [], spIncome: {}, ultimates, energySkips: [], forced: [], ...extra });
const ult = (frame: number, energy: number, gained: number, first = false) => ({ frame, operator: LAST_RITE, skillId: `${LAST_RITE}_ultimate_skill`, cost: 100, energy, overflow: Math.max(0, gained - energy), gained, sources: { sp: gained }, first, beforeHits: false });

describe("resourcesView", () => {
  it("counts a later ultimate's lack, keeps an operator's first apart and bounds the gain by the least gain/cost", () => {
    const out = resourcesView(data, [
      record("aaaa", [ult(300, 40, 40, true), ult(900, 90, 90), ult(1800, 100, 130)]),
      record("bbbb", [ult(600, 100, 250, true), ult(1500, 100, 120)], { spShort: [{ frame: 30, operator: LAST_RITE, skillId: `${LAST_RITE}_normal_skill`, kind: "battle", sp: 12.4 }] }),
    ]);
    const name = data.operators[LAST_RITE]?.name ?? LAST_RITE;
    const row = out.split("\n").find((l) => l.trim().startsWith(name) && /\d+\s+\d+\s+\d+\s+0\.90/.test(l));
    // Three later presses, one short by 10; least 0.90, median 1.20; firsts: 2, one short by 60; in 2 logs.
    expect(row).toMatch(new RegExp(`^  ${name}\\s+3\\s+1\\s+10\\s+0\\.90\\s+1\\.20\\s+1\\s+2\\s+1\\s+60\\s+2$`));
    expect(out).toContain(`${name} battle`);
    expect(out).toContain("1 cast(s)    12 SP  (bbbb)");
    expect(out).toMatch(/aaaa\s+30\.00 s .*: 90\.0 of 100, gained 90\.0 \(sp 90\.0\)/);
    expect(out).toMatch(/aaaa\s+10\.00 s .*\(first\): 40\.0 of 100/);
  });

  it("names an operator whose bar was full long before every later press", () => {
    const presses = [1, 2, 3, 4, 5].map((k) => ult(k * 600, 100, 130 + k));
    const out = resourcesView(data, [record("cccc", [ult(100, 100, 100, true), ...presses])]);
    expect(out).toMatch(/Full long before every press .*: .* 1\.31/);
  });
});
