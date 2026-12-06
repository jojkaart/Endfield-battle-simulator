// `zmdlogs resources` (round 43, resources; packages/logs resourcesview.ts): per operator, the SP and ultimate energy
// the replay lacked at the logged casts, and the least gain/cost over an operator's later ultimates (an upper bound on
// its gains).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { fightStage, readDevFixture, resourceRecord, resourcesView, stageFirstsLines, stageSpLines, type FightStage, type ResourceRecord } from "@efsim/logs";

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

  // Round 48 (the round-47-stage-resources report point 2): a short ultimate's line names what its cast was placed
  // from, flagged where those keys aren't its own hits' (c703's Endministrator: a buff_common_originum_frozen hit).
  it("names the logged keys a short ultimate was placed from", () => {
    const placements = [{ frame: 900, operator: LAST_RITE, keys: ["buff_common_originum_frozen"], at: 30120, own: false }];
    const out = resourcesView(data, [record("aaaa", [ult(300, 40, 40, true), ult(900, 90, 90)], { placements })]);
    expect(out).toMatch(/aaaa\s+30\.00 s .*: 90\.0 of 100, gained 90\.0 \(sp 90\.0\); placed from buff_common_originum_frozen at 30\.12 s \(not its own hits' keys: a misplaced cast\?\)$/m);
  });

  // Round 52 (the round-51-energy report point 2): a short ultimate's blocked energy, and a press before the log.
  it("prints the energy a block kept out on a short ultimate's line, and a pre-fight press", () => {
    const blocked = { ...ult(900, 90, 90), blocked: { sp: 12.5 } };
    const preFight = [{ operator: LAST_RITE, skillId: `${LAST_RITE}_normal_skill`, start: -1267 }];
    const out = resourcesView(data, [record("aaaa", [ult(300, 40, 40, true), blocked], { preFight })]);
    expect(out).toMatch(/aaaa\s+30\.00 s .*: 90\.0 of 100, gained 90\.0 \(sp 90\.0\), blocked sp 12\.5$/m);
    expect(out).toMatch(/^pre-fight press: aaaa .* normal_skill at -1\.27 s, SP and energy not kept/m);
  });

  it("keeps a fight's pre-fight press and each ultimate's blocked energy in its record (e30b: Xaihi's battle skill at −1.27 s)", () => {
    const r = resourceRecord(data, "e30b", readDevFixture("e30b"));
    expect(r.preFight?.map((c) => [c.skillId, c.start])).toEqual([["chr_0011_seraph_normal_skill", -1267]]);
    for (const u of r.ultimates) expect(u.blocked).toBeDefined();
  });

  it("names an operator whose bar was full long before every later press", () => {
    const presses = [1, 2, 3, 4, 5].map((k) => ult(k * 600, 100, 130 + k));
    const out = resourcesView(data, [record("cccc", [ult(100, 100, 100, true), ...presses])]);
    expect(out).toMatch(/Full long before every press .*: .* 1\.31/);
  });
});

// Round 46 (the round-45-resources report point 3): the first ultimates by stage kind, the stage read off the fixture.
describe("the first ultimates by stage kind (--by-stage)", () => {
  it("counts the firsts short at a start at 0 and under 5% of the cost per kind and stage", () => {
    const stages = new Map<string, FightStage>([
      ["aaaa", { stage: "dung_x_01", kind: "dungeon_bossrush", start: "full" }],
      ["bbbb", { stage: "dung_x_02", kind: "dungeon_bossrush", start: "full" }],
      ["cccc", { stage: "indie_hard001", kind: "dungeon_highdifficulty", start: 0 }],
    ]);
    const lines = stageFirstsLines([record("aaaa", [ult(30, 100, 2, true), ult(900, 100, 120)]), record("bbbb", [ult(60, 100, 60, true)]), record("cccc", [ult(900, 100, 110, true)]), record("dddd", [])], stages);
    expect(lines.find((l) => l.trim().startsWith("dungeon_bossrush"))).toMatch(/dungeon_bossrush\s+2\s+2\s+2\s+1\s+full$/);
    expect(lines.find((l) => l.trim().startsWith("dung_x_01"))).toMatch(/dung_x_01\s+1\s+1\s+1\s+1\s+full$/);
    expect(lines.find((l) => l.trim().startsWith("dungeon_highdifficulty"))).toMatch(/\s+1\s+1\s+0\s+0\s+0$/);
    expect(lines.find((l) => l.trim().startsWith("no stage"))).toMatch(/no stage\s+1\s+0\s+0\s+0\s+0$/);
  });

  // Round 48 (the round-47-stage-resources report point 3): the TOPUP casts per stage kind and stage, and whether the
  // team's SP had gone past its cap before the first (a record kept before round 48: "?").
  it("counts the TOPUP fights, casts and SP per kind and stage", () => {
    const stages = new Map<string, FightStage>([
      ["aaaa", { stage: "dung_x_01", kind: "dungeon_bossrush", start: "full" }],
      ["bbbb", { stage: "dung_x_02", kind: "dungeon_bossrush", start: "full" }],
    ]);
    const top = (sp: number) => ({ frame: 30, operator: LAST_RITE, skillId: `${LAST_RITE}_normal_skill`, kind: "battle", sp });
    const lines = stageSpLines([record("aaaa", [], { spShort: [top(20), top(10)], spCappedBeforeTopUp: true }), record("bbbb", [], { spShort: [top(5)] }), record("cccc", [])], stages);
    expect(lines.find((l) => l.trim().startsWith("dungeon_bossrush"))).toMatch(/dungeon_bossrush\s+2\s+2\s+3\s+35\s+1 \?1$/);
    expect(lines.find((l) => l.trim().startsWith("dung_x_01"))).toMatch(/dung_x_01\s+1\s+1\s+2\s+30\s+1$/);
    expect(lines.find((l) => l.trim().startsWith("no stage"))).toMatch(/no stage\s+1\s+0\s+0\s+0\s+0$/);
  });

  it("reads a fight's stage, its DungeonTable kind and the data's start (a9d7: a boss rush, full)", () => {
    expect(fightStage(data, readDevFixture("a9d7"))).toEqual({ stage: "dung02_bossrush04_03", kind: "dungeon_bossrush", start: "full" });
    expect(fightStage(data, readDevFixture("6339"))).toMatchObject({ kind: "dungeon_highdifficulty", start: 0 });
  });
});
