// Hard 33's number-shielded slugs and the deaths of several targets (packages/logs targets.ts: replay assumption
// shielded-targets, shieldedLandings and SHIELDED_TARGET; carriedPastKill and CARRIED_PAST_DEATH): a shielded slug's
// hit deals 0 and isn't logged, so a cast the log shows only by its event lands on a shielded target, uncounted; a
// debuff the game carries past its target's death outlives the purge the log shows at the kill.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit, TimelineState } from "@efsim/engine";
import { carriedPastKill, devFixtures, engineHits, logBuffReplay, purgedByLog, SHIELDED_TARGET, shieldedLandings, type LogFixture, type LogHit } from "@efsim/logs";

const data = loadGameData();
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: LogFixture }).fx;

/** A kit landing of `cast` (undefined: a trigger's) at `frame`, its kit hit keyed `event`. */
const kitLanding = (frame: number, cast: number | undefined, event = "op_hit") =>
  ({ frame, operator: "op", skillId: "s", hitId: "h", exact: 100, ...(cast !== undefined ? { cast } : {}), inputs: { kind: "hit", hit: { events: [event] } } }) as unknown as LandedHit;
/** A logged hit at `t` ms (`uncapped` above its value: a kill). */
const hit = (t: number, value: number, uncapped?: number): LogHit => ({ t, operator: "op", event: "op_hit", value, crit: false, element: null, effects: [], boundaryEffects: [], unquantified: [], ...(uncapped !== undefined ? { uncapped } : {}) }) as unknown as LogHit;

describe("targets.ts shielded targets and deaths", () => {
  it("puts a cast none of whose landings is logged on the shielded target (`casts`), every unlogged one with `landings`", () => {
    const [a1, a2, b1, c1, t1] = [kitLanding(10, 0), kitLanding(20, 0), kitLanding(30, 1), kitLanding(40, 2), kitLanding(50, undefined, "trig")];
    const logged = new Set([a1]);
    const none = new Set<number>();
    const frames = (mode: "casts" | "landings", inferred: ReadonlySet<number> = none) => shieldedLandings(mode, [a1, a2, b1, c1, t1], logged, inferred).map((e) => e.frame);
    expect(frames("casts")).toEqual([30, 40]);
    expect(frames("landings")).toEqual([20, 30, 40, 50]);
    // A cast made from the listing alone keeps its landings where they were; the entries a replay was made with stay.
    expect(frames("casts", new Set([2]))).toEqual([30]);
    const previous = [{ operator: "op", event: "gone", frame: 5, targets: [SHIELDED_TARGET] }];
    expect(shieldedLandings("casts", [a1, b1], logged, none, previous).map((e) => e.frame)).toEqual([5, 30]);
    expect(shieldedLandings("casts", [b1], logged, none).every((e) => e.targets[0] === SHIELDED_TARGET)).toBe(true);
  });

  // Round 27 (the shielded-slugs report point 2): the rule is purgedByLog's `spare` (carriedPastKill), no longer a
  // before/after diff of the buff arrays.
  it("spares a carried debuff at a purge on a logged kill, only in a fight read per target", () => {
    const fx = { severalTargets: { why: "", atOnce: 8, fromStart: true }, hits: [hit(1000, 50, 80), hit(5000, 10, 20)] } as unknown as LogFixture;
    const buff = (id: string, expiresAt: number) => ({ owner: "chr_0036_jsspsi", id, target: "enemy", appliedAt: 0, expiresAt });
    const enemy = { vulnerable: null, infliction: null, physical: [], controls: [], statuses: [] };
    const before = { frame: 0, buffs: [buff("artful_intent", 600), buff("other", 600)], enemy, scheduled: [] } as unknown as TimelineState;
    const purge = 31; // the frame after the 1000 ms kill's
    const purged = (assume: Record<string, string>, purges: number[]) => purgedByLog(before, 100, purges, carriedPastKill(fx, assume, purges)).buffs.map((b) => b.expiresAt);
    expect(purged({}, [purge])).toEqual([600, purge]);
    // Read as one target, or a purge at no kill: the purge ends it.
    expect(carriedPastKill(fx, { "several-targets": "one" }, [purge])).toBeUndefined();
    expect(purged({ "several-targets": "one" }, [purge])).toEqual([purge, purge]);
    expect(purged({}, [90])).toEqual([90, 90]);
  });
});

describe("shielded slugs and carried debuffs in the slug logs", () => {
  // 7b54's battle skills pressed at 2.67 and 2.90 s, before any logged hit, land on a shielded target with the burst
  // their inflictions make there, uncounted (shielded-targets `casts`); under `none` (the default) they are replay-only.
  it("puts 7b54's unlogged opening battle skills on a shielded target, uncounted", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const fx = fixture("7b54");
    const opening = (assume: Readonly<Record<string, string>>) => {
      const replay = logBuffReplay(data, fx, { assume });
      const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
      const early = replay.replay.hits.filter((l) => l.frame < 5 * 30 && (l.operator === "chr_0033_camille" || l.operator === "chr_0036_jsspsi"));
      return { early, counted: parts.filter((p) => p.frame < 5 * 30).length };
    };
    const shielded = opening({ "shielded-targets": "casts" });
    expect(shielded.early.map((l) => `${l.skillId}/${l.hitId}`)).toEqual(["chr_0033_camille_normal_skill/abilityrange_first", "chr_0036_jsspsi_normal_skill/hit", "reaction:burst/fire:1"]);
    expect(shielded.early.every((l) => l.target === SHIELDED_TARGET)).toBe(true);
    expect(shielded.counted).toBe(0);
    const none = opening({});
    expect(none.early.some((l) => l.target === SHIELDED_TARGET)).toBe(false);
    expect(none.counted).toBe(3);
  });

  // Round 34: 7b54's Si press at 24.81 s comes 21.4 s after her 3.40 s battle skill's hit on a shielded slug (no hit
  // logged 21.06–26.98 s: an unseen press, made as the slot's variant). Past castassembly.ts PULL_WITHIN_MS it is Artful
  // Intent's ending press, no Initial Stroke: the 31.89 s combo's damage has one Type 50 Yinglung's Edge layer with Jade
  // Vessel's next-combo DMG (its 29.50 s Immobilization logged), which three would exceed.
  it("makes 7b54's 24.81 s press, past 20 s of the battle skill's hit, no Initial Stroke", () => {
    const replay = logBuffReplay(data, fixture("7b54")).replay;
    const at = (s: number) => (c: { readonly cast: { readonly operator: string; readonly start: number } }) => c.cast.operator === "chr_0036_jsspsi" && Math.abs(c.cast.start - s * 1000) < 50;
    expect(replay.made.filter(at(24.81)).map((m) => m.skillId)).toEqual([]);
    expect(replay.skipped.find(at(24.81))?.why).toMatch(/artful_intent came 21\.\d s before, past 20 s: its ending press/);
    // Her 33.15 s press, 3.65 s after the 29.50 s hit, stays a pulling press.
    expect(replay.made.some(at(33.15)) || replay.skipped.some(at(33.15))).toBe(true);
  });

  // 6339: Si's 4.53 s Artful Intent was on the slug killed at 10.35 s, where the log shows the debuffs listed till then
  // purged; the game's ink phantom carries it on (CARRIED_PAST_DEATH), so her 10.91 s press is an Initial Stroke and
  // her Inksoul burst lands on the logged 19.91 s ink, with no burst at the kill.
  it("carries 6339's Artful Intent past its slug's death to the logged Inksoul burst", () => {
    const fx = fixture("6339");
    const replay = logBuffReplay(data, fx).replay;
    const ink = fx.hits.find((h) => h.t === 19_914 && h.event === "chr_0036_jsspsi_normal_skill_inkmove_2") as LogHit;
    const l = replay.landing(ink);
    expect("unknown" in l ? null : l.hitId).toBe("burst_inksoul");
    expect(replay.hits.some((x) => x.hitId === "burst_mark" && x.frame < 12 * 30)).toBe(false);
  });
});
