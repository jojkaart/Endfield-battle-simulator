// Round 25 (the cooldowns report point 1): `zmdlogs cooldowns` (packages/logs/src/cooldownsview.ts), every pair of
// an operator's consecutive casts of one skill with its slack, the baseline a cooldown lead needs.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { cooldownPairs, cooldownsView, readLogFixture } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

describe("zmdlogs cooldowns", () => {
  // 3f78 19.30 s is a live lead (docs/open-problems.md "Casts made before their cooldown", as tests/combo-windows.test.ts
  // pins it): a fix there updates this test.
  it("lists 3f78's Arcane combo pair made 0.83 s before its cooldown, with the cooldown it set and its context", () => {
    const data = loadGameData();
    const pairs = cooldownPairs(data, "3f78", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-3f78ceb15bc3.json")), { kinds: ["combo"] });
    const early = pairs.find((p) => p.operator === "chr_0032_lizhiyan" && p.slack < 0);
    expect(early && { first: early.first, second: early.second, set: early.set, slack: early.slack, inside: early.inside }).toEqual({ first: 64, second: 579, set: 540, slack: -25, inside: true });
    const v = cooldownsView(data, pairs, { within: 0 });
    expect(v).toMatch(/^ {2}3f78 Arcane combo_skill: 2\.13 → 19\.30, gap 17\.17, set 18\.00, moved \+0\.00, slack -0\.83 \[inside\]/m);
    expect(v).toMatch(/^ {2}below to 0 s: 1; 1 inside$/m);
    expect(v.split("\n").filter((l) => /^ {2}3f78 /.test(l))).toHaveLength(1);
  });

  // Round 46 (the round-45-time-gates report point 3): a pair whose ready frame moved names what last set it. 6a02:
  // Rossi's combo-2 ready frame is set by her own combo-3's trigger (seq2_cast, a `cooldown` action setting her combos),
  // not by the first combo-2's cooldown; Si's combo is made ready by her ultimate's trigger at the replay's Stagger end.
  // Round 47: the moves a few frames sooner at each teammate's combo are Tower 25's layer that every combo cast adds
  // (buff_tower_025_combo_cd_down, attribute 100: the combo cooldowns' rate), counted apart, and the cooldown a cast set
  // names the layers it ran under. Round 48 (the round-46-structure report point 1): read from the engine's own record
  // (TimelineState.readySets), no step left unexplained.
  it("names what last set a pair's ready frame: a trigger's cooldown action, combo-rate buffs apart", () => {
    const data = loadGameData();
    const pairs = cooldownPairs(data, "6a02", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-6a028941f1ad.json")), { kinds: ["combo"] });
    const rossi = pairs.find((p) => p.operator === "chr_0028_wulfa" && p.skillId === "chr_0028_wulfa_combo_2_skill" && p.first === 1510);
    expect(rossi?.setBy && { frame: rossi.setBy.frame, by: rossi.setBy.by, what: rossi.setBy.what }).toEqual({ frame: 1570, by: "trigger", what: "chr_0028_wulfa:seq2_cast" });
    const si = pairs.find((p) => p.operator === "chr_0036_jsspsi" && p.first === 893);
    expect(si?.setBy && { frame: si.setBy.frame, by: si.setBy.by, what: si.setBy.what }).toEqual({ frame: 1054, by: "trigger", what: "chr_0036_jsspsi:ultimate_effects" });
    const v = cooldownsView(data, pairs);
    expect(v).toMatch(/^ {2}6a02 Rossi combo_2_skill: 50\.33 → 61\.20, .*moved \+1\.23 \(last set by its own trigger seq2_cast at 52\.33 s \(\+1\.57 s: its cooldown action\); 2 at a combo-rate buff's start or end \(buff_tower_025_combo_cd_down: rebaseCooldowns\)\)/m);
    expect(v).toMatch(/^ {2}6a02 Si combo_skill: 29\.77 → 38\.33, .*\(last set by its own trigger ultimate_effects at 35\.13 s \(−3\.96 s: its cooldown action\); 2 at a combo-rate buff's start or end/m);
    expect(v).toMatch(/^ {2}6a02 Arcane combo_skill: 48\.50 → 61\.43, gap 12\.93, set 11\.87 \(at a combo rate: 13 × buff_tower_025_combo_cd_down\), moved -0\.60 \(3 at a combo-rate buff's start or end \(buff_tower_025_combo_cd_down: rebaseCooldowns\)\)/m);
    // Every moved pair of the fight's 22 has a recorded setting: nothing but the record's writers moves a ready frame.
    expect(pairs.filter((p) => p.moved && !p.setBy && !p.atRate)).toEqual([]);
  });
});
