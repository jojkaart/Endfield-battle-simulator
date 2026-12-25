// The placement and cast-assembly cases the one-sided rounds left (docs/open-problems.md "Log-only landings", 2026-11-27):
// an ability entity's landings that came too late for the cast they were joined to (logcasts.ts onEntityClock), a kit
// jump a landing launched before it doesn't contradict (engine drivers.ts replayCast), a slot press whose landings fall
// where the enemy is away (castassembly.ts withLoggedCasts `unseen`) made as the button's variant (replayrun.ts
// replayedSkill). Each on the log that showed it.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { heldStart, logBuffReplay, placeHits, windowLines } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;
const frameOf = (ms: number) => Math.round((ms * 30) / 1000);

describe("an ability entity's landings are due within its slots' span (onEntityClock)", () => {
  const L = "chr_0016_laevat";
  const key = `${L}_normal_skill_abilityentity`;

  // f879 94.71 s: the Magma Fragment's explosion of a battle skill the log shows by it, its ten ticks and its 95.94 s
  // empowered hit; the 87.12 s battle skill's own ticks are unlogged. Taken for that cast's first tick, it left the
  // empowered hit a battle skill of its own at 92.48 s, before her final strike's Heat absorption at 92.49 s.
  it("a landing 6.9 s after its cast's explosion starts a new battle skill (f879 94.71 s)", () => {
    const fx = fixture("f879");
    const p = placeHits(data, fx);
    const explosion = fx.hits.find((h) => h.t === 94713 && h.event === key) ?? fx.hits.find((h) => Math.abs(h.t - 94710) < 10 && h.event === key);
    expect(explosion).toBeDefined();
    const placed = p.hits.get(explosion as (typeof fx.hits)[number]);
    expect(placed?.frame).toBe(22);
    const empowered = fx.hits.find((h) => Math.abs(h.t - 95940) < 10 && h.event === `${L}_normal_skill`);
    expect(p.hits.get(empowered as (typeof fx.hits)[number])?.cast).toBe(placed?.cast);
    const battle = [...new Set([...p.hits.values()].map((x) => x.cast))].filter((c) => c.operator === L && c.skillId === `${L}_normal_skill` && c.start > 90000 && c.start < 97000);
    expect(battle.length).toBe(1);
  });

  it("the replay lands that battle skill's empowered hit, 162,889 (f879 95.94 s)", () => {
    const { replay } = logBuffReplay(data, fixture("f879"));
    const hit = replay.hits.find((h) => h.operator === L && h.hitId === "empowered_extra" && Math.abs(h.frame - frameOf(95940)) <= 1);
    expect(hit).toBeDefined();
  });

  // 9a80 29.20 s: Rossi's combo afterhits are a buff's timeline (buff_chr_0028_wulfa_combo_2_damage), held as the world
  // is: the third, 3.7 s after the second, stays her 23.40 s combo's.
  it("not a buff's timeline: Rossi's third combo afterhit stays its cast's (9a80 29.20 s)", () => {
    const fx = fixture("9a80");
    const p = placeHits(data, fx);
    const third = fx.hits.find((h) => Math.abs(h.t - 29200) < 10 && h.event === "buff_chr_0028_wulfa_combo_2_damage");
    const placed = p.hits.get(third as (typeof fx.hits)[number]);
    expect(placed?.index).toBe(2);
    expect(Math.abs((placed?.cast.start ?? 0) - 23400)).toBeLessThan(50);
  });
});

describe("a second landing at a used-up cast's last ms (unlikeByValue)", () => {
  // 9a80 34.94 s: Si's 25.00 s combo's final (349,888) and her 32.51 s combo's first slash (28,396), both non-crits at
  // one ms. ×12 apart, the slash isn't the final on a second enemy: it is the next combo's slot 0, and the 36.10 s
  // 495,353 that combo's final.
  it("is the next cast's first landing, and the next cast's final lands on its slot", () => {
    const fx = fixture("9a80");
    const p = placeHits(data, fx);
    const key = "chr_0036_jsspsi_combo_skill_abilityrange";
    const slash = fx.hits.find((h) => h.t === 34940 && h.event === key && h.value === 28396);
    const placed = p.hits.get(slash as (typeof fx.hits)[number]);
    expect(placed?.sameAs).toBeUndefined();
    expect(placed?.index).toBe(0);
    const { replay } = logBuffReplay(data, fx);
    expect(replay.hits.some((h) => h.operator === "chr_0036_jsspsi" && h.hitId === "final" && Math.abs(h.frame - frameOf(36104)) <= 1)).toBe(true);
  });
});

describe("a slot press whose landings fall where the enemy is away (unseen)", () => {
  // 3aa6 125.65 s: Zhuang Fangyi's battle-skill press in her Empyrean, 0.08 s after Perlica's last hit, then no hit by
  // anyone to 139.57 s. Made as normal_skill_ult, its Sunderblade (made without a hit) is the 145.74 s cast's ninth:
  // the 148.68 s final of 9 blades lands.
  it("is made as the button's variant, and the later final has its ninth blade", () => {
    const { replay } = logBuffReplay(data, fixture("3aa6"));
    const ZF = "chr_0030_zhuangfy";
    expect(replay.skipped.some((s) => s.cast.operator === ZF && Math.abs(s.cast.start - 125650) < 50)).toBe(false);
    const final = replay.hits.find((h) => h.operator === ZF && h.hitId === "final_9" && Math.abs(h.frame - frameOf(148680)) <= 2);
    expect(final).toBeDefined();
  });
});

describe("a cast's slots end with its path (pathEnd)", () => {
  // de6a 132.20 s: Pogranichnik's combo (no logged events in de6a), its three slashes at 132.20, 132.77 and 133.66 s,
  // were joined to the 108.61 s combo: its path-0 slots ran on into the jumped paths' frames 223, 237 and 261 (the
  // combo jumps at frame 0 to 200, 400 or 600 by its count, each path ended by an InterruptCurSkillAction).
  it("places those slashes as a combo of their own, on its first three slots, and the replay lands them", () => {
    const fx = fixture("de6a");
    const P = "chr_0029_pograni";
    const p = placeHits(data, fx);
    const slashes = [...p.hits].filter(([h]) => h.operator === P && h.event === `${P}_combo_skill` && h.t >= 132_000 && h.t < 134_000);
    expect(slashes.length).toBe(3);
    expect(new Set(slashes.map(([, x]) => x.cast)).size).toBe(1);
    expect(Math.round((slashes[0] as [unknown, { cast: { start: number } }])[1].cast.start / 100)).toBe(1314);
    expect(slashes.map(([, x]) => x.index)).toEqual([0, 1, 2]);
    const { replay } = logBuffReplay(data, fx);
    expect(replay.hits.filter((h) => h.operator === P && h.skillId === `${P}_combo_skill` && h.frame >= frameOf(132_000) && h.frame <= frameOf(134_000)).length).toBe(3);
  });
});

// Round 42 (the round-41-si-record report point 3): the placement and the timeline answer "which stops hold this cast's
// start" by two rules. The timeline runs an ultimate's own stop on its caster's clock, which another's covering stop
// doesn't hold (clock.ts slowDown's ownStop); the placement's heldStart (castStart's held start, inTurnStart's move)
// walks back through every frame of every stop it is given. heldStart's `own` (the cast's own stop) gives the
// timeline's answer; no caller passes it, so one rule for both is an accuracy change (the new backlog's accuracy list;
// round 41's try: docs/tried/2026-12-04-ultimate-event-press-over-hit.diff). These pins move when either side does.
describe("the own-stop rule: the placement's heldStart against the timeline's slowDown", () => {
  it("dbae: Liino's frame-77 beat at her stop's end, Xaihi's stop from inside it: the timeline 5.70 s, the placement's walk 5.03 s", () => {
    // The replay (the timeline): Liino's stop 171–248 (5.70–8.27 s), Xaihi's from 228 (her event at 7.61 s), Liino's
    // first beat at 248, her frame 77, unheld by Xaihi's 20 frames inside it (the log: 8.258 s).
    const fx = fixture("dbae");
    const { replay } = logBuffReplay(data, fx);
    const L = "chr_0035_liino";
    const own = (replay.appliedStops ?? []).find((s) => s.operator === L && s.ultimate);
    const xaihi = (replay.appliedStops ?? []).find((s) => s.operator === "chr_0011_seraph" && s.ultimate);
    expect([own?.start, own && own.start + own.scales.length, xaihi?.start]).toEqual([171, 248, 228]);
    expect(replay.hits.find((h) => h.operator === L && h.hitId === "first_beat")?.frame).toBe(248);
    // The placement's rule, given Xaihi's stop (as round 41's try placed it): Liino's start walked back through its
    // 20 frames inside her own stop; with `own`, the timeline's rule, her start at her stop's start.
    const stop = { start: xaihi?.start ?? 0, scales: xaihi?.scales ?? [], operator: "chr_0011_seraph", skillId: "chr_0011_seraph_ultimate_skill", kind: "ultimate" as const };
    const ownFrames = (data.skills[`${L}_ultimate_skill`]?.timing?.slowdowns ?? []).map((d) => ({ from: d.from, length: d.scales.length }));
    expect(Math.round(heldStart((248 * 1000) / 30, 77, [stop]))).toBe(5033);
    expect(Math.round(heldStart((248 * 1000) / 30, 77, [stop], ownFrames))).toBe(5700);
  });
  it("e82d, fc63, 1d91: the ultimates the in-turn rule moved, through the stops before them by the placement's rule", () => {
    // e82d: Si's ultimate from 3.53 s (inTurnStart, heldStart through the stop before it), where Arcane's Doubles listed
    // from 3.98 s and Xaihi's Amp's start read about 4.1 s (docs/open-problems.md e82d's other loss). fc63: Gilberta's
    // two ultimates before Perlica's (a pair moves one of its two); 1d91: Arcane's ultimate_skill2 before Liino's, read
    // at its event.
    const moved = (id: string) => (placeHits(data, fixture(id)).inTurn ?? []).filter((r) => r.verdict === "moved").map((r) => `${r.cast.operator} ${Math.round(r.cast.start)}`);
    expect(moved("e82d")).toEqual(["chr_0036_jsspsi 3529"]);
    expect(moved("fc63")).toEqual(["chr_0013_aglina 39917", "chr_0013_aglina 84241"]);
    expect(moved("1d91")).toEqual(["chr_0032_lizhiyan 62433"]);
  });
});

describe("a combo pressed just before its operator's own ultimate (beforeOwnUltimate)", () => {
  // Its hits come after the ultimate's stop, where their frames would start it inside the ultimate; the log's cast
  // event says it came first.
  const starts = (id: string, operator: string, from: number, to: number) =>
    placeHits(data, fixture(id))
      .casts.filter((c) => c.operator === operator && (c.kind === "combo" || c.kind === "ultimate") && c.start > from * 1000 && c.start < to * 1000)
      .map((c) => `${c.kind} ${(c.start / 1000).toFixed(2)}`);

  it.each([
    ["Wulfgard's grenade, his event 0.7 s before", "8056", "chr_0006_wolfgd", ["combo 111.05", "ultimate 111.77"]],
    ["Wulfgard's grenade, his event batched at the stop's end", "1a77", "chr_0006_wolfgd", ["combo 9.28", "ultimate 9.68"]],
    ["Arcane's seal", "db87", "chr_0032_lizhiyan", ["combo 11.29", "ultimate 11.52"]],
    // Both events are written as her stop ends (116.63 s): Last Rite's and Tangtang's stops fill the 5.86 s after it.
    ["Si's slashes, both events in one ms at her stop's end", "cb92", "chr_0036_jsspsi", ["combo 114.33", "ultimate 114.79"]],
  ])("%s", (_name, id, operator, expected) => {
    const at = Number(expected[1]?.split(" ")[1]);
    expect(starts(id, operator, at - 1, at + 2).sort()).toEqual(expected);
  });

  it("leaves one the log's event puts after the stop (b6aa: Arcane's at 37.27 s, her event at 37.56 s)", () => {
    expect(starts("b6aa", "chr_0032_lizhiyan", 34.9, 38).sort()).toEqual(["combo 37.27", "ultimate 35.42"]);
  });

  it("takes no other cast's event for it (b7b3: the event at 4.58 s is her first combo's)", () => {
    expect(starts("b7b3", "chr_0032_lizhiyan", 4, 8).sort()).toEqual(["combo 4.45", "combo 6.65", "ultimate 5.58"]);
  });

  it("leaves one the ultimate lets start (8056: his second, after the ultimate reset the first)", () => {
    expect(starts("8056", "chr_0006_wolfgd", 4, 9)).toEqual(["combo 4.45", "ultimate 4.85", "combo 8.41"]);
  });

  it("has Wulfgard's reset between his two combos, and his own Heat light the second's icon (1a77 13.57 s)", () => {
    const operator = "chr_0006_wolfgd";
    const { replay } = logBuffReplay(data, fixture("1a77"), undefined, { trace: [`window:${operator}`] });
    const pressed = windowLines(data, replay, operator, [`${operator}_combo_skill`]).map((line) => line.text).filter((text) => text.includes("pressed at 13.57 s"));
    expect(pressed).toEqual([expect.stringMatching(/its window open, count 2; opened 64 frames before the press by fire infliction \(event: inflicted fire by self\)/)]);
  });
});
