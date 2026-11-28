// A combo isn't pressed again within its cooldown (logcasts.ts placeWith `cooling`, docs/open-problems.md "Casts made
// before their cooldown"): a landing of its key while the operator's last cast of the combo has landings of the key to
// come joins that cast, even where a cast placed since had superseded it. Each case the COOLDOWN lines showed.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, entityEvent, loggedCastFates, placeHits, type LogFixture } from "@efsim/logs";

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

  // Not past the last slot (docs/tried/2026-11-28-cooling-series.diff): 9a80's Si combo at 32.51 s, 7.5 s after her
  // 25.00 s one (her cooldown 13 s, cut by her own Proxy's Patronage, which the placement doesn't run), stays a combo.
  it("a used-up combo's series doesn't take the next combo's slashes (9a80 32.51 s)", () => {
    const fx = fixture("9a80");
    const { p, casts } = castsOf(fx, "chr_0036_jsspsi_combo_skill", 24000, 34000);
    expect(casts.length).toBe(2);
    const slashes = fx.hits.filter((h) => h.event === "chr_0036_jsspsi_combo_skill_abilityrange" && h.t > 35000 && h.t < 35500);
    expect(slashes.length).toBeGreaterThan(0);
    for (const h of slashes) expect(Math.abs((p.hits.get(h)?.cast.start ?? 0) - 32510)).toBeLessThan(100);
  });
});

describe("an ability entity's cast event within its skill's cooldown is no press (logcasts.ts entityEvent)", () => {
  const P = "chr_0038_purrche";
  // 99fb: Purrchena's presses at 36.25 s (combo) and 43.53 s (ultimate); the events at 40.09 s (her giftbox's first hit)
  // and 46.54 s (her Prezzies' first black hole) each made a second cast, 3–4 s later, inside the cooldown.
  it("Purrchena's second combo and ultimate events are her entities' (99fb 40.09, 46.54 s)", () => {
    const fx = fixture("99fb");
    const fates = loggedCastFates(data, fx).filter((e) => e.operator === P && (e.skill === `${P}_combo_skill` || e.skill === `${P}_ultimate_skill`) && e.t > 36000 && e.t < 47000);
    expect(fates.map((e) => [e.t, e.fate])).toEqual([
      [36248, "cast"],
      [40085, "entity"],
      [43529, "cast"],
      [46540, "entity"],
    ]);
  });

  it("the first of the two stays a press (99fb 43.53 s)", () => {
    const fx = fixture("99fb");
    const lc = (fx.casts ?? []).find((c) => c.operator === P && c.skill === `${P}_ultimate_skill` && c.t === 43529);
    expect(lc && entityEvent(data, fx, lc)).toBe(false);
  });
});
