// An enemy born with a number shield (round 38, the stages agent: Gloomwald's Rage's openings, docs/open-problems.md
// "Tower 19's shield stacks"): its born buff (EnemyTable bornBuffs: buff_eny_0127_bigents_showhp, _showhp_tower019,
// _showhp_hdg032) creates a count (buff_eny_0127_bigents_numshield, _numshield_hdg032) of 5, 3 or 4 stacks, under
// which buff_common_eny_numshield's −9999 product zone makes every hit deal 0; a battle, combo or ultimate cast's hit
// takes a stack once per cast id, the controlled operator's Final Strike one, and the count's 0 gives the team 20 SP
// (packages/data stageRules.ts loadOpeningShields → EnemyData.openingShield). The log records no hit of 0, so its first
// hit is the latest the shield broke: the log check counts the replay's landings before it as dealing 0
// (packages/logs enginecheck.ts fightTotals) and grants the SP there (replayrun.ts).
import { describe, expect, it } from "vitest";
import { loadEnemyAliases, loadGameData, loadOpeningShields } from "@efsim/data";
import { devFixtures, logBuffReplay, SHIELD_SP_SOURCE, stageParamReads } from "@efsim/logs";
import { engineHits, engineReport } from "@efsim/cli";
import { testTimeout } from "./helpers/timeout.ts";

const data = loadGameData();

describe("an opening number shield", () => {
  it("is Gloomwald's Rage's: 5 stacks, 3 on Tower 19, 4 on Hard 32, 20 natural SP at 0", () => {
    const shielded = Object.fromEntries(Object.values(data.enemies).flatMap((e) => (e.openingShield ? [[e.id, e.openingShield]] : [])));
    expect(shielded).toEqual({
      eny_0127_bigents: { buff: "buff_eny_0127_bigents_numshield", stacks: 5, zeroSp: 20, spKind: "natural" },
      eny_0127_bigents_tower019: { buff: "buff_eny_0127_bigents_numshield", stacks: 3, zeroSp: 20, spKind: "natural" },
      eny_0127_bigents_hdg032: { buff: "buff_eny_0127_bigents_numshield_hdg032", stacks: 4, zeroSp: 20, spKind: "natural" },
    });
  });

  it("is read only with the two paths the bigents' counts have: the story slug's other paths are not read", () => {
    // The reader itself over the tables (loadGameData's input): the story slug is born with a count it doesn't read.
    const { notRead } = loadOpeningShields("rmxlinux", loadEnemyAliases("rmxlinux"));
    expect(Object.keys(notRead)).toContain("eny_0129_slwood");
  });

  it("reads Tower 19's shieldstack 3 (stagereads.ts: the stage's last unread param)", () => {
    const reads = stageParamReads(data, "indie_battletower019_ex", "eny_0127_bigents_tower019");
    expect(reads.find((r) => r.key === "shieldstack")).toMatchObject({ value: 3, reader: expect.stringContaining("loadOpeningShields") });
  });

  it("9c0bb09daff2: the replay's landings before the first logged hit (13.27 s) dealt 0, the SP at that hit", () => {
    const fx = devFixtures({ ids: ["9c0b"] })[0]?.fx;
    if (!fx) throw new Error("9c0b not found");
    const replay = logBuffReplay(data, fx);
    const first = Math.round((Math.min(...fx.hits.map((h) => h.t)) * 30) / 1000);
    // Si's ultimate (9.13–10.37 s) and Camille's combo's first hit (12.93 s) land before it in the replay.
    expect(replay.replay.hits.filter((l) => l.frame < first).length).toBeGreaterThanOrEqual(10);
    const t = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals;
    expect(t.parts.filter((p) => p.frame < first)).toEqual([]);
    const st = replay.replay.stateAt(first + 1);
    const gained = Object.values(st?.spGained ?? {}).reduce((s, by) => s + (by[SHIELD_SP_SOURCE] ?? 0), 0);
    expect(gained).toBe(20);
  }, testTimeout(60_000));
});
