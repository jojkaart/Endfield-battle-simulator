// placeWith's final-strike twin (`finalAgain`, rule `later`): in a fight read per target, a used-up basic cast's Final
// Strike landing logged again within CAST_SLACK_MS, alike in value and before any other cast of its operator opened, is
// the same shot on the other enemy, not a second cast.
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
