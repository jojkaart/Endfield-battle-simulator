// The placement's twin rules as a module of their own (twins.ts; round 35, the round-37-several-targets report point 1):
// each rule a named list of conditions, placeWith's decision from twinRule, and for a hit no rule took the rules within
// its reach with their failed conditions (PlacedHit.twinMiss), printed by `zmdlogs casts --choices` only.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { castsView, devFixtures, placeHits, TWIN_RULES, twinMiss, twinRule, type LogFixture, type LoggedCast } from "@efsim/logs";
import type { KitHit } from "@efsim/engine";
import { kitSlot, logHit as hit, twinContext } from "./helpers/placement.ts";

const data = loadGameData();
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: LogFixture }).fx;

describe("twins.ts twinRule", () => {
  it("lists each rule once, in placeWith's order", () => {
    expect(TWIN_RULES.map((r) => r.id)).toEqual(["used", "sameValue", "valuePerTarget", "killTwin", "byTime", "batch", "later", "killLater", "usedNext", "finalAgain", "delayedAgain"]);
  });

  it("takes a basic cast's landing a flush after its last one's kill, nearer its value than a new cast's first hit's (killLater; f574 31.75 s)", () => {
    // f574: Mi Fu's attack 3, its ×0.69 final killing a Staggered slug (8,326 uncapped), then 6,405 on the next slug 104 ms
    // later; a new attack 3's ×0.34 first hit would read about 4,100.
    const first = { id: "hit" } as unknown as KitHit;
    const fin = { id: "hit_2" } as unknown as KitHit;
    const cur = { cast: { kind: "basic" } as LoggedCast, index: 1, last: hit(31641, 3573, { uncapped: 8326 }), scales: new Map([[first, 0.34], [fin, 0.69]]) };
    const slots = [kitSlot(10, [first]), kitSlot(30, [fin])];
    expect(twinRule(twinContext({ hit: hit(31745, 6405), cur, slots, several: true })).twin).toEqual({ rule: "later" });
    // Not without the kill, not at the next cast's first hit's value, not in a fight read as one target.
    expect(twinRule(twinContext({ hit: hit(31745, 6405), cur: { ...cur, last: hit(31641, 8326) }, slots, several: true })).twin).toBeNull();
    expect(twinRule(twinContext({ hit: hit(31745, 4100), cur, slots, several: true })).twin).toBeNull();
    expect(twinRule(twinContext({ hit: hit(31745, 6405), cur, slots })).twin).toBeNull();
  });

  it("holds no rule at tests/helpers/placement.ts twinContext's defaults, the hit at its cast's last landing's ms", () => {
    expect(twinRule(twinContext({ hit: hit(1000, 480) })).twin).toBeNull();
    expect(twinRule(twinContext({ hit: hit(1000, 480), several: true })).twin).toBeNull();
  });

  it("takes a used-up cast's landing at its last one's ms (used), not a non-twin's, and names the rules a miss had in reach", () => {
    const cur = { index: 1 };
    expect(twinRule(twinContext({ hit: hit(1000, 480), cur })).twin).toEqual({ rule: "used" });
    // A used-up combo's landing a flush later, alike: later (several targets only).
    expect(twinRule(twinContext({ hit: hit(1100, 480), cur, several: true })).twin).toEqual({ rule: "later" });
    const lone = twinContext({ hit: hit(1100, 480), cur });
    const { twin, held } = twinRule(lone);
    expect(twin).toBeNull();
    expect(twinMiss(lone, held)).toBeNull();
    // Several targets, a cast event of the combo between: later fails on that condition alone.
    const pressed = twinContext({ hit: hit(1100, 480), cur, several: true, castEvents: () => [1050] });
    const r = twinRule(pressed);
    expect(r.twin).toBeNull();
    expect(twinMiss(pressed, r.held)?.rules.find((x) => x.rule === "later")?.failed).toEqual(["no cast event of its skill between"]);
  });

  it("asks the batch rule's batch only where its other conditions hold", () => {
    let asked = 0;
    const x = twinContext({ hit: hit(1000, 480), several: true, cur: { exact: false }, inBatch: () => (asked++, { twin: true, targets: 2, size: 4, by: "values" }) });
    expect(twinRule(x).twin).toEqual({ rule: "batch", targets: 2, batch: 4, by: "values" });
    expect(asked).toBeGreaterThan(0);
    asked = 0;
    twinRule({ ...x, h: hit(1050, 480) });
    expect(asked).toBe(0);
  });
});

describe("PlacedHit.twinMiss and casts --choices", () => {
  it("records misses only when asked, the placement's decisions the same (e2db 32.96 s: the next Power Shot's arrow)", () => {
    const fx = fixture("e2db");
    const plain = placeHits(data, fx);
    const explained = placeHits(data, fx, undefined, { explainTwins: true });
    expect([...plain.hits.values()].some((p) => p.twinMiss)).toBe(false);
    const strip = (p: Placement) => [...p.hits.entries()].map(([h, x]) => [h.t, h.event, x.cast.start, x.index, x.frame ?? null, x.twin?.rule ?? null]);
    expect(strip(explained)).toEqual(strip(plain));
    const text = castsView(data, fx, { from: 32900, to: 33000, rules: true });
    expect(text).toMatch(/32\.96 {2}HIT {4}Typhoeus floating_attack1_01_projhit \d+ → .*\[not a twin of the 32\.33 s landing: finalAgain \(failed: its slot a Final Strike of the key\); delayedAgain \(failed: /);
  });
});

type Placement = ReturnType<typeof placeHits>;
