// placeWith's final-strike twin (`finalAgain`, rule `later`): in a fight read per target, a used-up basic cast's Final
// Strike landing logged again within CAST_SLACK_MS, alike in value and before any other cast of its operator opened, is
// the same shot on the other enemy, not a second cast. Its delayed twin (`delayedAgain`, rule `later`): a used-up cast's
// landing on a timer (KitHit.enemyDelay) logged again before another cast, while an earlier landing of the cast was
// logged on more targets.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readLogFixture, type LogHit } from "@efsim/logs";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();
const fixture = (id: string) => readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname);

describe("placeWith: a basic cast's Final Strike logged again on the second enemy", () => {
  it("takes e2db's second Power Shot (12.25 s, 15,896 as at 11.86 s) for the first's twin on the other Heavy Ram", () => {
    const fx = fixture("e2dbb1c97dd6");
    const shot = (t: number) => fx.hits.find((h) => h.t === t && h.event === "chr_0034_typhoea_floating_attack5_01_projhit") as LogHit;
    const placed = placeHits(data, fx);
    const [first, again] = [placed.hits.get(shot(11858)), placed.hits.get(shot(12252))];
    expect(again?.cast).toBe(first?.cast);
    expect(again?.sameAs).toBe(shot(11858));
    expect(again?.twin?.rule).toBe("later");
  });
});

describe("placeWith: a delayed landing logged again on the second enemy", () => {
  it("takes e2db's 32.73 s Nature burst for the 32.60 s one's twin: the 32.33 s Power Shot reached both Heavy Rams", () => {
    const fx = fixture("e2dbb1c97dd6");
    const at = (t: number, event: string) => fx.hits.filter((h) => h.t === t && h.event === event);
    const burst = "buff_common_natural_natural_triggered_typhoea";
    const placed = placeHits(data, fx);
    const arrows = at(32331, "chr_0034_typhoea_floating_attack1_01_projhit").map((h) => placed.hits.get(h));
    expect(arrows.length).toBe(2);
    const [first, again] = [placed.hits.get(at(32604, burst)[0] as LogHit), placed.hits.get(at(32730, burst)[0] as LogHit)];
    expect(first?.cast).toBe(arrows[0]?.cast);
    expect(again?.cast).toBe(first?.cast);
    expect(again?.twin?.rule).toBe("later");
    // The next shot's burst (33.30 s, after its arrow at 32.96 s) is that shot's own, no twin.
    const next = placed.hits.get(at(33295, burst)[0] as LogHit);
    expect(next?.cast).not.toBe(first?.cast);
    expect(next?.twin).toBeUndefined();
  });
});
