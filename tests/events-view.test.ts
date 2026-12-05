// `zmdlogs events <regex>` (packages/logs eventsview.ts; round 50, the round-49-missed-hits report point 3): a logged
// event's hits per cast over the development logs from the fixtures alone, and whether the listing names a buff.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { eventCasts, eventsView, listedIn, perCastWords } from "@efsim/logs";
import { logHitOf, syntheticFixture } from "./helpers/synthetic.ts";
import { plainBuild } from "./helpers/zmdlogs.ts";

const data = loadGameData();
const OP = "chr_0027_tangtang";

describe("zmdlogs events", () => {
  const shot = (t: number) => logHitOf(OP, t, "chr_0027_tangtang_normal_skill_water_projhit", 100);
  const fx = syntheticFixture(
    [shot(1000), shot(1200), shot(1400), shot(5000), logHitOf(OP, 5100, "other", 1), shot(9000), shot(9100), logHitOf(OP, 9200, "x", 1, { effects: [{ buff: "buff_ult_layers", zone: "atk", element: null, value: 0.1 }] })],
    [plainBuild(OP)],
    { enemy: "e", level: 1 },
  );

  it("groups an operator's matching hits into casts by the gap and counts hits per cast", () => {
    const [e] = eventCasts(fx, /normal_skill/, 1000);
    expect(e?.casts.map((c) => c.length)).toEqual([3, 1, 2]);
    expect(perCastWords(e?.casts ?? [])).toBe("1×1 2×1 3×1");
    // A smaller gap splits the first cast.
    expect(eventCasts(fx, /normal_skill/, 150)[0]?.casts.map((c) => c.length)).toEqual([1, 1, 1, 1, 2]);
    expect(eventCasts(fx, /normal_skill/, 1000, ["chr_other"])).toEqual([]);
  });

  it("says on how many hits the listing names a buff, or never", () => {
    expect(listedIn(fx, /ult_layers/)).toEqual({ ids: ["buff_ult_layers"], hits: 1, of: 8, first: 9200, last: 9200 });
    expect(listedIn(fx, /nothing/).hits).toBe(0);
    const text = eventsView((op) => data.operators[op]?.name ?? op, [{ short: "synt", fx }], /normal_skill/, { listed: /ult_layers|nothing/ });
    expect(text).toMatch(/^ {2}synt {2}Tangtang {2}3 cast\(s\): 1×1 2×1 3×1 {2}\(chr_0027_tangtang_normal_skill_water_projhit 6\)$/m);
    expect(text).toMatch(/^Every fight:\n {2}Tangtang {2}3 cast\(s\): 1×1 2×1 3×1$/m);
    expect(text).toMatch(/^ {2}synt {2}listed on 1 of 8 hits, 9\.20–9\.20 s: buff_ult_layers$/m);
  });
});
