// A combo isn't pressed again within its cooldown (logcasts.ts placeWith `cooling`, docs/open-problems.md "Casts made
// before their cooldown"): a landing of its key while the operator's last cast of the combo has landings of the key to
// come joins that cast, even where a cast placed since had superseded it. Each case the COOLDOWN lines showed.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, placeHits, type LogFixture } from "@efsim/logs";

const data = loadGameData();
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: LogFixture }).fx;

const castsOf = (fx: LogFixture, skillId: string, from: number, to: number) => {
  const p = placeHits(data, fx);
  const casts = [...new Set([...p.hits.values()].map((x) => x.cast))].filter((c) => c.skillId === skillId && c.start >= from && c.start <= to);
  return { p, casts };
};

describe("a combo's landings within its cooldown stay its cast's (placeWith cooling)", () => {
  // 4bfc 43.67 s: Arclight's combo hits at 44.23, 44.55 and 44.87 s (its frames 17, 21, 25), an attack 1 placed at
  // 43.85 s from a hit batched beside them; the 44.55 s hit opened a second combo 0.33 s after the first (cooldown 2.57 s).
  it("Arclight's three combo hits are one combo (4bfc 43.67 s)", () => {
    const fx = fixture("4bfc");
    const { p, casts } = castsOf(fx, "chr_0007_ikut_combo_skill", 43000, 45000);
    expect(casts.length).toBe(1);
    const hits = fx.hits.filter((h) => h.event === "chr_0007_ikut_combo_skill" && h.t >= 44000 && h.t <= 45000);
    expect(hits.map((h) => p.hits.get(h)?.index)).toEqual([0, 1, 2]);
    expect(p.hits.get(hits[1] as (typeof hits)[number])?.joined?.by).toBe("cooldown");
  });

  // d4fb 142.69 s: Lifeng's combo hit at 143.33 s and its hit_2 (Stagger) at 145.02 s, an attack 2 placed at 143.19 s
  // from a hit at the combo hit's ms; hit_2 opened a combo 1.67 s after the first (cooldown 15 s).
  it("Lifeng's hit_2 stays its combo's (d4fb 145.02 s)", () => {
    const fx = fixture("d4fb");
    const { p, casts } = castsOf(fx, "chr_0015_lifeng_combo_skill", 142000, 146000);
    expect(casts.length).toBe(1);
    const hit2 = fx.hits.find((h) => h.event === "chr_0015_lifeng_combo_skill" && Math.abs(h.t - 145020) < 20);
    expect(p.hits.get(hit2 as NonNullable<typeof hit2>)?.index).toBe(1);
  });

  // 9c6e 53.47 s: Typhoeus's Barrage Array, 20 ticks logged against the kit's 18 (two targets); the two past the 18th, at
  // 61.75 and 62.07 s, its pace on from 61.40 s, opened a combo at 60.59 s (cooldown 17 s, no press logged).
  it("Typhoeus's array ticks past its last slot stay her combo's (9c6e 61.75 s)", () => {
    const fx = fixture("9c6e");
    const { p, casts } = castsOf(fx, "chr_0034_typhoea_combo_skill", 53000, 63000);
    expect(casts.length).toBe(1);
    const late = fx.hits.filter((h) => h.event === "chr_0034_typhoea_combo_persistentdamage" && h.t > 61500 && h.t < 62500);
    expect(late.map((h) => p.hits.get(h)?.index)).toEqual([18, 19]);
  });
});
