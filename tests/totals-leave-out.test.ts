// The totals' damage-only leave-out (packages/logs enginecheck.ts totalsLeaveOuts; round 36 of the friction rounds, the
// round-38-slow-downs report point 3): a stretch whose landings the totals leave out by their damage alone, the replay
// not reading it, so their effects (SP, statuses) stay. Its first producer: replay assumption fight-opening `damage`,
// `absent`'s totals with `there`'s replay.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit } from "@efsim/engine";
import { checkLog, engineHits, engineReport, fixtureData, logBuffReplay, openingAway, readLogFixture, totalsLeaveOuts, whiffsLeftOut, type CountedLanding, type LogHit, type OneSided } from "@efsim/logs";
import { logHitOf, syntheticFixture } from "./helpers/synthetic.ts";
import { plainBuild } from "./helpers/zmdlogs.ts";
import { ROOT } from "./logverdicts.ts";

describe("the totals' damage-only leave-out", () => {
  const SI = "chr_0036_jsspsi";
  const fx = syntheticFixture([logHitOf(SI, 4150, "x", 100), logHitOf(SI, 6000, "x", 100)], [plainBuild(SI)], { enemy: "e", level: 1 });

  it("has fight-opening `damage` leave the frames before the first logged hit out of the totals, not out of the replay", () => {
    expect(totalsLeaveOuts(fx, {})).toEqual([]);
    expect(totalsLeaveOuts(fx, { "fight-opening": "absent" })).toEqual([]);
    expect(totalsLeaveOuts(fx, { "fight-opening": "damage" })).toEqual([{ reason: "opening", from: 0, to: 120 }]);
    expect(openingAway(fx, "damage")).toBeNull();
    expect(openingAway(fx, "absent")).toEqual({ from: 0, to: 120 });
  });

  // 9d9b: Liino's opening landings before the first logged hit at 4.15 s. The replay is the same under `damage` as under
  // the default, so the simulated total moves by exactly the damage left out.
  it("moves the simulated total by the damage it leaves out, and nothing else (9d9b's opening)", () => {
    const raw = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-9d9b79c18de9.json"));
    const data = fixtureData(loadGameData(), raw);
    const totals = (assume: Record<string, string>) => {
      const replay = logBuffReplay(data, raw, undefined, { assume });
      const byHit = engineHits(data, raw, replay);
      return engineReport(data, raw, replay, byHit, checkLog(data, raw, { replay, engineHits: byHit })).totals;
    };
    const plain = totals({});
    const damage = totals({ "fight-opening": "damage" });
    expect(plain.leftOut).toEqual([]);
    const opening = damage.leftOut.find((x) => x.reason === "opening");
    expect(opening?.landings ?? 0).toBeGreaterThan(0);
    expect(plain.simulated.damage - damage.simulated.damage).toBeCloseTo(opening?.damage ?? 0, 3);
  });
});

// totals-whiffs `left-out` (round 49, the owner: "do we still count missed hits as errors? ... not, unless there's a
// serious chance it hides real errors"): a replay-only landing whose own effects the log lacks at its time leaves the
// totals, where nothing else explains it (onesided.ts whiffsLeftOut).
describe("the totals' whiff leave-out", () => {
  const OP = "chr_0027_tangtang";
  const fx = syntheticFixture([logHitOf(OP, 4150, "x", 100)], [plainBuild(OP)], { enemy: "e", level: 1 });

  it("is a per-hit leave-out of totals-whiffs `left-out`, none by default", () => {
    expect(totalsLeaveOuts(fx, {})).toEqual([]);
    expect(totalsLeaveOuts(fx, { "totals-whiffs": "left-out" })).toEqual([{ reason: "whiff", from: 0, to: -1, perHit: true }]);
  });

  const landing = (frame: number) => ({ frame, operator: OP, skillId: "s", hitId: "h", exact: 1000 }) as unknown as LandedHit;
  const row = (l: LandedHit, context: string, verdict: "whiff" | "undecided" = "whiff"): { row: OneSided; landing: LandedHit } => ({
    row: { side: "replay", operator: OP, t: (l.frame * 1000) / 30, damage: 1000, key: "s h", skill: "battle", nature: "kit hit", context, flags: [], own: { effects: [], verdict } },
    landing: l,
  });
  const logged = (t: number, value: number) => ({ t, operator: OP, value }) as unknown as LogHit;

  it("leaves out a whiff in a cast the log shows, and keeps a twin's, a trigger's, an unlogged cast's and an undecided one", () => {
    const [a, b, c, d, e] = [landing(30), landing(60), landing(90), landing(120), landing(150)];
    const rows = [row(a, "cast gap"), row(b, "twin like"), row(c, "no cast"), row(d, "cast unlogged"), row(e, "cast tail", "undecided")];
    expect([...whiffsLeftOut({}, rows, [])]).toEqual([a]);
  });

  // 9d9b 53.40 s: the logged final (85,488) matched to an 8th strike (14,248) fits the replay-only final far better.
  it("keeps a whiff a logged hit of its operator fits better than that hit's own landing", () => {
    const [a, other] = [landing(300), landing(290)];
    const counted: CountedLanding[] = [{ landing: other, damage: 150, logged: logged(9800, 980) }];
    expect([...whiffsLeftOut({}, [row(a, "cast tail")], counted)]).toEqual([]);
    expect([...whiffsLeftOut({}, [row(a, "cast tail")], [{ ...counted[0], damage: 980 } as CountedLanding])]).toEqual([a]);
  });

  // ad7f 13.73 s: Alesh's Rare Fin slam, made on a chance draw the log doesn't decide.
  it("keeps a whiff its operator's undecided draw may have made", () => {
    const a = landing(300);
    expect([...whiffsLeftOut({ rolls: [{ frame: 270, owner: OP, trigger: "t", kind: "chance", outcome: 1 }] }, [row(a, "cast gap")], [])]).toEqual([]);
    expect([...whiffsLeftOut({ rolls: [{ frame: 270, owner: OP, trigger: "t", kind: "choose", outcome: 1, logged: true }] }, [row(a, "cast gap")], [])]).toEqual([a]);
  });

  // c627 4.70–4.83 s: Tangtang's first three battle-skill shots (a channel landing on an enemy in reach late), the log's
  // bar taking no step and the cast's later shots logged: left out, the replay unchanged, the total moved by their damage.
  it("moves the simulated total by the whiffs' damage alone, their rows kept as left out (c627)", () => {
    const raw = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c6274a5b458b.json"));
    const data = fixtureData(loadGameData(), raw);
    const totals = (assume: Record<string, string>) => {
      const replay = logBuffReplay(data, raw, undefined, { assume });
      const byHit = engineHits(data, raw, replay);
      return engineReport(data, raw, replay, byHit, checkLog(data, raw, { replay, engineHits: byHit })).totals;
    };
    const plain = totals({});
    const out = totals({ "totals-whiffs": "left-out" });
    expect(plain.leftOut).toEqual([]);
    const whiff = out.leftOut.find((x) => x.reason === "whiff");
    expect(whiff?.landings).toBe(3);
    expect(plain.simulated.damage - out.simulated.damage).toBeCloseTo(whiff?.damage ?? 0, 3);
    const rows = out.oneSided.filter((x) => x.leftOut === "whiff");
    expect(rows.map((x) => [x.operator, x.key, Math.round(x.t / 100) / 10])).toEqual([0, 1, 2].map((i) => [OP, "chr_0027_tangtang_normal_skill shot", [4.7, 4.8, 4.8][i]]));
  });
});
