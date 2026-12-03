// Each verdict exemption's cited example, run again (round 33, the round-34-kay report point 1): logcheck.ts
// killingBlows called a capped kill's uncapped value "the log's overkill estimate" and cited 4e5e 69142 ms as "×13
// the prediction"; on that word every capped kill no reading fit was graded unquantified for months, while the cited
// hit had fit exactly since an early engine change. An exemption's example is its premise: here each UnquantifiedReason
// names one development hit it exempts, and the test fails when that hit stops being exempted for that reason (the
// engine now fits it, or another reason takes it) or its premise stops holding (a killing blow predicted at or below
// its logged value isn't capped). A failure here is news, not a regression: re-read the exemption (does it still hide
// real errors?), then cite a hit it still exempts, or drop the reason.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, devFixtures, type HitVerdict, type UnquantifiedReason } from "@efsim/logs";

const data = loadGameData();

/** One example per reason: the fixture, the hit's logged ms and operator, and the premise its verdict must still show. */
const EXAMPLES: Record<UnquantifiedReason, { readonly fixture: string; readonly t: number; readonly operator: string; readonly premise?: (v: Extract<HitVerdict, { kind: "unquantified" }>) => string | null } | { readonly none: string }> = {
  // Typhoeus's combo under Corrosion (0eef 7.94 s): its ramp's least and most shred bracket the logged value.
  corrosion: { fixture: "0eef", t: 7937, operator: "chr_0034_typhoea" },
  // Wulfa's bleed tick killing in 802e (59.40 s): logged 1,066, the HP left, under a prediction of ~5,087.
  killingBlow: { fixture: "802e", t: 59395, operator: "chr_0028_wulfa", premise: (v) => (v.predicted > v.hit.value ? null : `predicted ${Math.round(v.predicted)} at or below the logged ${v.hit.value}: not a capped kill`) },
  // Si's Inkmove in 0c14 (181.42 s): Fixed DMG the fight computes, no prediction.
  fixedDamage: { fixture: "0c14", t: 181424, operator: "chr_0036_jsspsi" },
  noKit: { none: "every playable operator has a kit (batches 1–4): no development log has a status hit of an operator without one" },
};

describe("each verdict exemption's cited example", () => {
  for (const [reason, ex] of Object.entries(EXAMPLES) as [UnquantifiedReason, (typeof EXAMPLES)[UnquantifiedReason]][]) {
    if ("none" in ex) continue;
    it(`${reason}: ${ex.fixture} ${ex.t} ms is still exempted for it, its premise holding`, () => {
      const fx = (devFixtures({ ids: [ex.fixture] })[0] as { fx: Parameters<typeof checkLog>[1] }).fx;
      const found = checkLog(data, fx).filter((v) => v.hit.t === ex.t && v.hit.operator === ex.operator);
      expect(found.length, `no hit of ${ex.operator} at ${ex.t} ms in ${ex.fixture}`).toBeGreaterThan(0);
      const v = found.find((x) => x.kind === "unquantified" && x.reason === reason);
      expect(v, `${ex.fixture} ${ex.t} ms is now ${found.map((x) => (x.kind === "unquantified" ? `unquantified (${x.reason})` : x.kind === "match" ? x.class : x.kind)).join(", ")}: the ${reason} exemption's example no longer needs it (packages/logs/src/logcheck.ts UnquantifiedReason); re-read the exemption's premise, then cite a hit it still exempts or drop it`).toBeDefined();
      const broken = ex.premise?.(v as Extract<HitVerdict, { kind: "unquantified" }>) ?? null;
      expect(broken, `the ${reason} exemption's premise fails on its example`).toBeNull();
    });
  }
});
