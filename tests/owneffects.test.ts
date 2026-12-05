// A replay-only landing's own kit effects and the owner's whiff verdict (packages/logs/src/onesided.ts ownEffects;
// round 36 of the friction rounds, the round-38-several-targets report point 1): Stagger read from its target's logged bar steps,
// a buff from its listed lane's start, the rest unlogged; landed if any is seen, whiff if one is not seen and none is,
// undecided otherwise.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { KitSkill, LandedHit } from "@efsim/engine";
import { ownEffects, whiffShares, whiffVerdict, type TeamBuffNames } from "@efsim/logs";
import { kitHit, logHitOf, syntheticFixture, withOperatorKit } from "./helpers/synthetic.ts";
import { plainBuild } from "./helpers/zmdlogs.ts";

const SI = "chr_0036_jsspsi";
const raw = loadGameData();
const hit = kitHit("own", ["own_event"], { poise: 10, buffs: [{ buff: "own_buff" }], sp: 5 });
const data = withOperatorKit(raw, SI, { skills: [{ ...(raw.kits.operators[SI]?.skills[0] as KitSkill), skillId: "own_skill", hits: [hit] }] });
const names: TeamBuffNames = { defs: new Map(), ofKitBuff: new Map([[`${SI}:own_buff`, ["buff_own"]]]), byGameBuff: new Map() };
// A landing at 3.00 s (frame 90), no inputs: the kit hit is found by its skill and hit ids.
const landing = { frame: 90, operator: SI, skillId: "own_skill", hitId: "own", exact: 100, damage: 100 } as unknown as LandedHit;
const poised = (t: number, dealt: number, bar: number) => logHitOf(SI, t, "other", 50, { poise: { dealt, bar } });
const listed = (t: number, since: number) => logHitOf(SI, t, "other", 50, { effects: [{ buff: "buff_own", zone: "atk", element: null, value: 0.1, since }] });
const fx = (hits: ReturnType<typeof logHitOf>[]) => syntheticFixture(hits, [plainBuild(SI)], { enemy: "e", level: 1 });

describe("a replay-only landing's own effects", () => {
  it("reads its Stagger as an unlogged bar step and its buff as a lane starting at it: landed", () => {
    const own = ownEffects(data, fx([poised(2000, 5, 50), poised(4000, 5, 35), listed(3500, 3100)]), names, landing);
    expect(own.effects.map((e) => [e.kind, e.log])).toEqual([["poise", "seen"], ["buff", "seen"], ["sp", "untestable"]]);
    expect(own.verdict).toBe("landed");
  });

  it("is a whiff where the bar takes no step and its buff, listed elsewhere in the fight, isn't listed at it", () => {
    // With inputs, its Stagger's amount resolves (10): a Stagger of unknown amount can't be absent (below).
    const resolved = { ...landing, inputs: { kind: "hit", hit, panel: {}, options: { staggered: false } } } as unknown as LandedHit;
    const own = ownEffects(data, fx([poised(2000, 5, 50), poised(4000, 5, 45), logHitOf(SI, 3500, "other", 50), listed(10000, 9900)]), names, resolved);
    expect(own.effects.map((e) => [e.kind, e.log])).toEqual([["poise", "not seen"], ["buff", "not seen"], ["sp", "untestable"]]);
    expect(own.verdict).toBe("whiff");
  });

  // Round 49: Yvonne's ult_layers, listed in none of her fights, read as "not seen" on 16 shots of her ultimate in abfd
  // and 5082 while the shots beside them landed: a buff the fight never lists is the export's gap, not an absence.
  it("can't test a buff the fight never lists at all (an export gap)", () => {
    const own = ownEffects(data, fx([logHitOf(SI, 3500, "other", 50)]), names, landing);
    expect(own.effects.find((e) => e.kind === "buff")).toMatchObject({ log: "untestable", why: "the fight never lists it (an export gap)" });
  });

  // Round 49: cb92 98.13 s, Si's mark burst (its Stagger's amount unresolved): no bar step proves nothing.
  it("can't read the absence of a Stagger whose amount is unknown, only its presence", () => {
    const unknown = withOperatorKit(raw, SI, { skills: [{ ...(raw.kits.operators[SI]?.skills[0] as KitSkill), skillId: "own_skill", hits: [kitHit("own", ["own_event"], { poise: { key: "no_such_key" } as never })] }] });
    const inputs = { inputs: { kind: "hit", hit: kitHit("own", ["own_event"], { poise: { key: "no_such_key" } as never }), panel: {}, options: { staggered: false } } } as unknown as Partial<LandedHit>;
    const flat = ownEffects(unknown, fx([poised(2000, 5, 50), poised(4000, 5, 45)]), names, { ...landing, ...inputs } as LandedHit);
    expect(flat.effects.map((e) => [e.kind, e.what, e.log])).toEqual([["poise", "?", "untestable"]]);
    const step = ownEffects(unknown, fx([poised(2000, 5, 50), poised(4000, 5, 35)]), names, { ...landing, ...inputs } as LandedHit);
    expect(step.effects.map((e) => e.log)).toEqual(["seen"]);
  });

  it("is undecided where nothing it does can show: no bar around it, its buff running from before", () => {
    const own = ownEffects(data, fx([listed(3500, 1000)]), names, landing);
    expect(own.effects.map((e) => e.log)).toEqual(["untestable", "untestable", "untestable"]);
    expect(own.verdict).toBe("undecided");
  });

  it("gives a status's landing no effect of its own", () => {
    expect(ownEffects(data, fx([]), names, { ...landing, skillId: "reaction:burst" } as LandedHit)).toEqual({ effects: [], verdict: "undecided" });
  });

  it("sums a fight's replay-only rows by verdict", () => {
    expect(whiffVerdict([{ log: "not seen" }, { log: "seen" }])).toBe("landed");
    const rows = [{ side: "replay", damage: 10, own: { effects: [], verdict: "whiff" as const } }, { side: "replay", damage: 30 }, { side: "log", damage: -20 }];
    expect(whiffShares(rows, 100)).toEqual({ landed: { n: 0, share: 0 }, whiff: { n: 1, share: 10 }, undecided: { n: 1, share: 30 } });
  });
});
