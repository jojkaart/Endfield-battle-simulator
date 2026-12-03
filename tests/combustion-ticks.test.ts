// A Combustion's ticks against the log: which attacker side each deals with (engine assumption combustion-snapshot).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, logBuffReplay, readLogFixture } from "@efsim/cli";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

describe("458b03609665: Wulfgard's Combustion ticks take the attacker side of the tick before (combustion-snapshot)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-458b03609665.json", import.meta.url).pathname);
  const placement = placeHits(data, fx);
  const ticks = (reading: string) =>
    checkLog(data, fx, { replay: logBuffReplay(data, fx, placement, { assume: { "combustion-snapshot": reading } }) }).filter((v) => v.hit.operator === "chr_0006_wolfgd" && v.hit.event === "buff_common_burning_status");
  const plain = (vs: ReturnType<typeof ticks>, t: number) => {
    const v = vs.find((x) => x.hit.t === t);
    return v?.kind === "match" && v.class === "plain";
  };

  it("matches the ticks after Akekuri's team ATK came and went, which the application's snapshot misses", () => {
    const last = ticks("last-tick");
    // 89.34 s: 2941 = 1917 × 1.3 (Stagger) × 1.18 (Akekuri's weapon ATK, from 84.37 s); 230.62 s: 3190 with her
    // potential's +0.10, which the tick before lists and its own listing doesn't.
    for (const t of [89342, 90901, 93549, 162450, 228675, 230615, 233584]) expect(plain(last, t)).toBe(true);
    const application = ticks("application");
    expect([89342, 230615].filter((t) => plain(application, t))).toEqual([]);
    expect(last.filter((v) => v.kind === "match" && v.class === "plain").length).toBeGreaterThan(application.filter((v) => v.kind === "match" && v.class === "plain").length + 5);
  });
});

/** The plain verdicts of a fight's hits of one event, under readings (the defaults with none). */
function plainAt(id: string, event: RegExp, assume: Record<string, string> = {}): Map<number, boolean> {
  const fx = readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname);
  const vs = checkLog(data, fx, { replay: logBuffReplay(data, fx, placeHits(data, fx), { assume }) }).filter((v) => event.test(v.hit.event));
  return new Map(vs.map((v) => [v.hit.t, v.kind === "match" && v.class === "plain"]));
}

// Round 35 (the order agent's lead 2): the check reads a buff the replay can't judge at the tick before, as the engine
// does (logcheck.ts tickSnapshotSource), and a tick keeps its ATK alone from that snapshot (combustion-snapshot-zones).
describe("a Combustion tick's ATK from the tick before, its DMG bonus at the tick", () => {
  it("2495: Kay's ticks read Liino's Bedazzling Night Debut layers the log lists at the tick before", () => {
    // 36.78 s: 13785 with the four layers listed at 35.69 s (three at itself); 59.16 s: 20050 with the layer gone by
    // Kay's 58.57 s ultimate hit; 41.21 s: 13000 with the three of 36.78 s (four at itself).
    const plain = plainAt("24956b97f14e", /^buff_common_burning_status$/);
    expect([...plain.values()].every(Boolean)).toBe(true);
    expect(plain.size).toBe(10);
  });

  it("e989: Laevatain's ticks read Camille's Heat DMG layers at the tick itself, not the tick before", () => {
    const atk = plainAt("e9896c8d02be", /^buff_common_burning_status$/);
    for (const t of [57373, 58737, 59713]) expect(atk.get(t)).toBe(true);
    const attacker = plainAt("e9896c8d02be", /^buff_common_burning_status$/, { "combustion-snapshot-zones": "attacker" });
    expect([58737, 59713].filter((t) => attacker.get(t))).toEqual([]);
  });
});

describe("Rossi's bleed takes its ATK again at each tick (tick-snapshot)", () => {
  it("d572: the ticks after Camille's weapon ATK ended lack it from the tick after the next", () => {
    const last = plainAt("d5720d9ceb94", /^buff_chr_0028_wulfa_normal_bleed$/);
    for (const t of [27792, 29782, 30739, 31732, 32788, 33829]) expect(last.get(t)).toBe(true);
    const application = plainAt("d5720d9ceb94", /^buff_chr_0028_wulfa_normal_bleed$/, { "tick-snapshot": "application" });
    expect([29782, 30739, 31732, 32788, 33829].filter((t) => application.get(t))).toEqual([]);
  });
});
