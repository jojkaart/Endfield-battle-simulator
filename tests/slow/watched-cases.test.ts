// How a log is said to the lean core (packages/cli/src/watchedlog.ts), on the log that showed each rule, and how the
// two checks' numbers are counted (corecheck.ts), on twelve seconds of one. Each replays whole logs, some seconds.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { composeCheck, type LogHit } from "@efsim/logs";
import { coreCheck } from "../../packages/cli/src/corecheck.ts";
import { partings } from "../../packages/cli/src/corestates.ts";
import { pathOf } from "../../packages/cli/src/castpath.ts";
import { playWatched, watchLog, type WatchedLog } from "../../packages/cli/src/watchedlog.ts";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();

function watched(id: string) {
  const fx = devFixture(id);
  const composed = composeCheck(data, fx);
  const check = composed.check();
  const log = watchLog(data, fx, composed);
  return { fx, composed, check, log, landings: playWatched(log).statistics.record?.landings ?? [] };
}

/** The core's own hits on a frame of the log, in their order. */
function hitsOn(log: WatchedLog, landings: ReturnType<typeof watched>["landings"], frame: number): string[] {
  return landings.flatMap((x) => (x.frame - log.lead === frame && "hit" in x.source ? [log.compiled.names.hits[x.source.hit]?.skillId ?? "?"] : []));
}

describe("the jumps a cast took", () => {
  /** Of each cast of a skill, in turn, for a player who controls its operator or doesn't. */
  const paths = (id: string, skillId: string, controlled = true) => {
    const { check, log } = watched(id);
    return check.replay.made.flatMap(({ cast, skillId: made }) => (made === skillId ? [pathOf(log.compiled.ctx, { operator: cast.operator, skillId, controlled, chance: {}, landings: cast.landings })] : []));
  };

  // Naming the way without the jump, since its frames are the logged hits', cost 14 hits there: Wulfgard's fourth shot is
  // at skill frame 141, which a cast without the jump never comes to (117 leads to 247).
  it("are the ones that lead to a hit it was seen to land (c779)", () => {
    expect(paths("c779", "chr_0006_wolfgd_normal_skill").map((x) => x.jumps)).toEqual(new Array(4).fill([{ from: 31, to: 118 }]));
  });

  // Rossi's fourth attack lands the same five hits 189 frames on when a teammate makes it. The placement names the first
  // five either way.
  it("are told by whom the player controlled, and the hits are then those after the jump (802e)", () => {
    const [own, teammates] = [true, false].map((controlled) => paths("802e", "chr_0028_wulfa_attack4", controlled));
    expect(new Set(own?.map((x) => x.jumps?.length))).toEqual(new Set([0]));
    expect(new Set(teammates?.map((x) => x.jumps?.length))).toEqual(new Set([1]));
    const names = (cast: NonNullable<typeof own>[number] | undefined) => cast?.landings.map((x) => `${x.hitId} ${x.nth}`);
    expect(names(teammates?.[0])).toHaveLength(names(own?.[0])?.length as number);
    expect(names(teammates?.[0])).not.toEqual(names(own?.[0]));
  });

  // Off her ring's beat Rossi's second sequence is her late hit, 212 frames on; on it, the skill ends before that frame.
  it("are the ones whose hits come before the skill ends (c7dd)", () => {
    const [cast] = paths("c7dd", "chr_0028_wulfa_combo_3_skill");
    expect(cast?.landings.map((x) => x.hitId)).toEqual(["perfect"]);
    expect(cast?.jumps).toEqual([]);
  });

  // Her combo's slashes depend on the Vulnerable stacks it used up, which the core counts as well as the placement does.
  it("are left to the core where the hits fit two ways that a buff chooses between (d4fb)", () => {
    expect(new Set(paths("d4fb", "chr_0029_pograni_combo_skill").map((x) => x.jumps))).toEqual(new Set([null]));
  });
});

// Every kind of thing they compare, on every frame: buffs, stacks, statuses, SP, energy and who is controlled.
it("the states of the two engines never part where all the log tells is said (e30b)", () => {
  const { log, composed } = watched("e30b");
  const without = (kind: string) => partings(composed, { ...log, seen: log.seen.filter(([, what]) => !(typeof what === "object" && kind in what)) }, false).map((x) => x.kind);
  expect(partings(composed, log, false)).toEqual([]);
  expect(without("control")).toContain("SP");
  expect(without("hold")).toContain("buff");
});

describe("the two checks' numbers (c779, its first 12 s)", () => {
  const whole = devFixture("c779");
  const hits = whole.hits.filter((x) => x.t < 12000);
  const sum = (list: readonly LogHit[]) => list.reduce((total, x) => total + x.value, 0);
  /** What the core's fight comes to in all. */
  const damage = (list: readonly LogHit[]) => {
    const check = coreCheck(data, { ...whole, hits: list }, { parts: "none" });
    return { check, dealt: sum(list) * (1 + check.core.damageError / 100) };
  };
  const { check, dealt } = damage(hits);
  // Avywenna's first shot of her fourth attack, 190, which no crit is known of.
  const shot = hits.findIndex((x) => x.event === "chr_0032_lizhiyan_attack4");

  it("count the hits within ±1, of 46 all but one of Laevatain's that neither comes to", () => {
    const of = { chr_0006_wolfgd: 5, chr_0016_laevat: 6, chr_0032_lizhiyan: 23, chr_0036_jsspsi: 11 };
    expect([check.hits, check.old.plain, check.core.plain, check.lost]).toEqual([{ ...of, chr_0016_laevat: 7 }, of, of, []]);
  });

  it("count a landing nobody logged by its mean", () => {
    const { value } = hits[shot] as LogHit;
    const more = damage(hits.filter((_, i) => i !== shot)).dealt - (dealt - value);
    expect(value).toBe(190);
    expect(more / value).toBeCloseTo(1 + 0.05 * 0.5, 2);
  });

  it("count of a hit the enemy had less HP left for what it had left, and what it would have done as the hit", () => {
    const { value } = hits[shot] as LogHit;
    const capped = damage(hits.map((x, i) => (i === shot ? { ...x, value: 50, uncapped: value } : x)));
    // The core makes 189.96 of it.
    expect(capped.dealt - dealt).toBeCloseTo(50 - value, 1);
    expect(capped.check.core.plain).toEqual(check.core.plain);
  });
});

// Typhoeus's burst does its damage ten frames after its hit: the log has the frame of the damage.
it("a hit whose damage comes later is said so much earlier (00ae)", () => {
  const { check, log, landings } = watched("00ae");
  // One is placed nine frames after its cast, which it can't come before.
  const seen = check.replay.made.flatMap(({ cast, frame }) => cast.landings.filter((x) => cast.operator === "chr_0034_typhoea" && x.hitId === "burst" && x.frame >= frame + 10).map((x) => x.frame));
  const landed = new Set(landings.flatMap((x) => ("hit" in x.source && log.compiled.names.hits[x.source.hit]?.hitId === "burst" ? [x.frame - log.lead] : [])));
  expect(seen.length).toBeGreaterThan(5);
  expect(seen.filter((frame) => !landed.has(frame))).toEqual([]);
});

describe("the order of the hits of one frame", () => {
  // Estella's combo leaves the bar at 264, her ultimate at 234, Chen's combo at 224; by itself the core lands the one
  // that uses up a status first.
  it("is that of what they left of the Stagger bar, on one ms (c4f3 at 7.05 s, 802e at 34.46 s)", () => {
    const c4f3 = watched("c4f3");
    expect(hitsOn(c4f3.log, c4f3.landings, 211)).toEqual(["chr_0021_whiten_combo_skill", "chr_0021_whiten_ultimate_skill", "chr_0005_chen_combo_skill"]);
    const later = watched("802e");
    expect(hitsOn(later.log, later.landings, 1034).slice(0, 2)).toEqual(["chr_0013_aglina_normal_skill", "chr_0028_wulfa_combo_3_skill"]);
  });
});
