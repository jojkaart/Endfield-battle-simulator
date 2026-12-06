// A layered kit buff on one shared timer (KitBuff.sharedTimer, BuffData stackingType 8) kept to the log's listing
// (packages/logs holdinputs.ts sharedTimerEnd, with hidden-holds `placed`): the log lists it as one run from its first
// layer, its start kept through the refreshes, so a run listed past the replay's timer is the game's timer still on.
// Round 51: d4fb69b036fe's Slashing Edge (Chen Qianyu) ran out in the replay 0.09 s before her battle skill at 19.46 s
// and 0.78 s before her combo at 97.05 s, whose hits read its two layers (+0.160 ATK).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readLogFixture } from "@efsim/cli";
import { hitRecords } from "../packages/logs/src/hitexport.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const file = "fixtures/pending/zmdlogs-d4fb69b036fe.json";
const records = hitRecords(data, readLogFixture(join(ROOT, file)), file);
const edge = (t: number, event: string) => {
  const r = records.find((x) => x.t === t && x.event === event);
  return { layers: r?.landing?.modifiers.filter((m) => m.kitBuff === "chr_0005_chen:slashing_edge").length, verdict: r?.class };
};

describe("a shared timer's layers kept to the log's listing (sharedTimerEnd)", () => {
  it("keeps the layers on through the next layer's own hit, which reads them before it adds its own", () => {
    expect(edge(19463, "chr_0005_chen_normal_skill")).toEqual({ layers: 2, verdict: "plain" });
    expect(edge(97047, "chr_0005_chen_combo_skill")).toMatchObject({ layers: 2 });
  });

  it("puts the stack back on one timer at the next layer: the third layer's hits read three, the fourth's four", () => {
    expect(edge(22818, "chr_0005_chen_attack3")).toEqual({ layers: 3, verdict: "plain" });
    expect(edge(25978, "chr_0005_chen_attack1")).toEqual({ layers: 4, verdict: "plain" });
    expect(edge(100341, "chr_0005_chen_ultimate_skill")).toMatchObject({ verdict: "plain" });
  });
});
