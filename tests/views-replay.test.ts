// The replay view's NOLAND and LAND lines and its kit flags and buff traces (0eef as changed, 9c6e, 7b54, 9c0b, b7b3,
// 40d9): split from tests/views.test.ts (round 65, the suites' time: that file ran 47 s in premerge, over CLAUDE.md's
// 40 s).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { kitKeys, logBuffReplay, readLogFixture, replayView } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const fx = readLogFixture(join(ROOT, "fixtures/zmdlogs-0eef2474a26f.json"));

describe("the placement and replay views", () => {
  // Round 20 (the twins report point 3, the Vesperwings report point 2): a key no kit lists and a trigger group's
  // landing each say what they are, not "a placement error".
  it("names a key no kit hit lists (a kit gap) and a trigger group's landing on NOLAND lines", () => {
    expect(kitKeys(data, fx).has(fx.hits.find((h) => h.operator === fx.team[0]?.operator && h.event.includes("attack"))?.event ?? "none")).toBe(true);
    const i = fx.hits.findIndex((h) => h.t > 4000 && !h.event.startsWith("buff_"));
    const odd = { ...fx, hits: fx.hits.map((h, k) => (k === i ? { ...h, event: `${h.event}_abilityrange_x` } : h)) };
    const at = (fx.hits[i] as { t: number }).t;
    expect(replayView(data, odd, { from: at, to: at })).toMatch(/NOLAND .*_abilityrange_x \d+: a hit the placement doesn't place: a key no kit hit or trigger hit of the team lists \(a kit gap, not a placement error: `efsim gamedata who \S+_abilityrange_x`/);
    // 9c6e 47.49 s, Liino's volley on both Wanderers (6339's 19.91 s Inksoul burst until 2026-12-01, which lands now).
    const s9c6e = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-9c6e97486a9d.json"));
    expect(replayView(data, s9c6e, { from: 47480, to: 47495 })).toMatch(/NOLAND Liino normal_skill_projhit_hit \d+: .*a trigger's landing \(trigger:volley\): the replay lands it from the trigger's event/);
  });

  // Round 20 (the several-targets report point 1): the placement's twin rule on the replay's LAND line.
  it("marks a landing whose logged hit the placement took as another target's (7b54's Si combo at 15.60 s)", () => {
    const s7b54 = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-7b54dc249bcd.json"));
    expect(replayView(data, s7b54, { from: 15590, to: 15610 })).toMatch(/LAND {3}Si combo_skill slash\S* \d+ \[pinned\] = logged .* \[twin: batch, 2 targets per landing of the 8 alike hits at this ms/);
  });

  it("flags casts made against the kit and traces a kit buff's expiry step by step", () => {
    const pending = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-9c0bb09daff2.json"));
    // A cast its kit makes unavailable (9c0b: Camille's combo_skill_2 at 12.70 s; a7a7, used here before, has none since Si's strokes are read from the log, 2026-11-23).
    const { replay } = logBuffReplay(data, pending);
    expect(replay.castFlags.some((x) => x.kind === "forced")).toBe(true);
    // A legal interrupt that cancels the running cast's pending hits is CUTS, not INSIDE (round 8: INSIDE counted the
    // wait for the cast's own hits too; 9c0b's one INSIDE was such a cut).
    expect(replay.castFlags.some((x) => x.kind === "cuts")).toBe(true);
    // Its one INSIDE is a press 4 frames before her finisher's hit-stop ends (54.10 s; round 91), no cut.
    expect(replay.castFlags.filter((x) => x.kind === "inside").map((x) => x.why)).toEqual([expect.stringMatching(/held by its operator's own hit-stop, over then/)]);
    expect(replayView(data, pending)).toMatch(/\d+ cast\(s\) FORCED .*\n[\s\S]*FORCED .* made against its kit: its kit makes it unavailable then/);
    expect(replayView(data, pending)).toMatch(/CUTS {3}\S+ \S+: cuts \d+ pending hit\(s\) of \S+ \(its own hits due until \d+\.\d\d s\): an interrupt the kit allows/);
    // An INSIDE flag is a cast inside uncuttable frames (the gates alone), naming the gate that bound (round 23, the
    // break-combo report point 1): b7b3's Estella combo by her ultimate's window. 0eef has one its SP alone holds, the
    // TOPUP at 3.10 s (her attack 3's second wave, not thrown yet, is lost with that press, so no tail cut ends the
    // attack before it: round 134): Typhoeus's combo at 6.77 s, held by its window until 2026-11-28, has her Sign at the
    // burst's application (tests/burst-applied.test.ts, which also holds the combo-window words), and Si's Final Stroke
    // at 9.20 s, held by her Initial Stroke's window until round 45, runs beside her action (its switchToBuffConfig cast).
    const inside = logBuffReplay(data, readLogFixture(join(ROOT, "fixtures/zmdlogs-b7b3762d5da8.json"))).replay.castFlags.filter((x) => x.kind === "inside");
    expect(inside.map((x) => x.why)).toContainEqual(expect.stringMatching(/held by window 0 of chr_0032_lizhiyan_ultimate_skill \(its frames 48–79\)/));
    expect(logBuffReplay(data, fx).replay.castFlags.filter((x) => x.kind === "inside").map((x) => x.why)).toEqual([expect.stringMatching(/held by its SP cost, reached then; the running action alone would let it start at once/)]);
    const laev = readLogFixture(join(ROOT, "fixtures/zmdlogs-40d9a3c1da37.json"));
    const text = replayView(data, laev, { trace: ["chr_0016_laevat:twilight"], to: 20000 });
    expect(text).toMatch(/TRACE {2}chr_0016_laevat:twilight from 3\.03: expiry none → \d+\.\d\d s at cast chr_0016_laevat_ultimate_skill/);
    expect(text).toMatch(/TRACE .* \(\+\d+ frames\) at /);
    // Tracing doesn't change the replay.
    const plain = logBuffReplay(data, laev).replay;
    const traced = logBuffReplay(data, laev, undefined, { trace: ["chr_0016_laevat:twilight"] }).replay;
    expect(traced.traces.length).toBeGreaterThan(0);
    expect(traced.hits.map((h) => h.damage)).toEqual(plain.hits.map((h) => h.damage));
  });
});

