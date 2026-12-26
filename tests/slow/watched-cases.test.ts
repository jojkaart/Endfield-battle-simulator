// How a log is said to the lean core (packages/cli/src/watchedlog.ts): the three rules that were each wrong once before
// they were right, on the log that showed it. Each replays whole logs, some seconds.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { composeCheck } from "@efsim/logs";
import { jumpsTaken, playWatched, watchLog, type WatchedLog } from "../../packages/cli/src/watchedlog.ts";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();

function watched(id: string) {
  const fx = devFixture(id);
  const check = composeCheck(data, fx).check();
  const log = watchLog(data, fx, check);
  return { fx, check, log, landings: playWatched(log).statistics.record?.landings ?? [] };
}

/** The core's own hits on a frame of the log, in their order. */
function hitsOn(log: WatchedLog, landings: ReturnType<typeof watched>["landings"], frame: number): string[] {
  return landings.flatMap((x) => (x.frame - log.lead === frame && "hit" in x.source ? [log.compiled.names.hits[x.source.hit]?.skillId ?? "?"] : []));
}

describe("the jumps a cast took", () => {
  /** Of each cast of a skill, in turn. */
  const named = (id: string, skill: string) => {
    const { check, log } = watched(id);
    return check.replay.made.flatMap(({ cast, skillId }) => (skillId === skill ? [jumpsTaken(log.compiled.ctx, cast.operator, skillId, cast.landings)] : []));
  };

  // Naming the way without the jump, since its frames are the logged hits', cost 14 hits there: Wulfgard's fourth shot is
  // at skill frame 141, which a cast without the jump never comes to (117 leads to 247).
  it("are the ones that lead to a hit it was seen to land (c779)", () => {
    expect(named("c779", "chr_0006_wolfgd_normal_skill")).toEqual(new Array(4).fill([{ from: 31, to: 118 }]));
  });

  // Rossi's fourth attack lands the same five hits 189 frames on when a teammate makes it, one of them a frame off: which
  // of the two it was is told by whom the player controlled, not by the hits.
  it("aren't told by hits that both ways have (802e)", () => {
    expect(new Set(named("802e", "chr_0028_wulfa_attack4"))).toEqual(new Set([null]));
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
