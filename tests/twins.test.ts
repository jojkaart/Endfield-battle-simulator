// The placement's twin rules as a module of their own (twins.ts; round 35, the round-37-several-targets report point 1):
// each rule a named list of conditions, placeWith's decision from twinRule, and for a hit no rule took the rules within
// its reach with their failed conditions (PlacedHit.twinMiss), printed by `zmdlogs casts --choices` only.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { KitHit } from "@efsim/engine";
import { castsView, devFixtures, placeHits, TWIN_RULES, twinMiss, twinRule, type LogFixture, type LogHit, type TwinCast, type TwinContext } from "@efsim/logs";

const data = loadGameData();
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: LogFixture }).fx;

const hit = (t: number, value: number, more: Partial<LogHit> = {}): LogHit => ({ t, operator: "op", event: "key", value, crit: false, ...more }) as LogHit;
// One kit hit in every slot, of one multiplier: a twin value can't tell from the next slot (nextDiffers false).
const KIT = { id: "k" } as unknown as KitHit;
const slot = (frame: number) => ({ frame, hits: [KIT] });
const context = (h: LogHit, cur: Partial<TwinCast>, several = true): TwinContext => ({
  h,
  cur: { cast: { kind: "combo" } as TwinCast["cast"], last: hit(1000, 500), index: 0, slots: [slot(0), slot(30)], exact: true, scales: new Map([[KIT, 1]]), ranges: new Map(), ...cur } as TwinCast,
  several,
  critFactor: 1.5,
  stops: [],
  placed: new Map(),
  newerCast: () => false,
  castEvents: () => [],
  inBatch: () => ({ twin: false, targets: 1, size: 1, by: "one" }),
});

describe("twins.ts twinRule", () => {
  it("lists each rule once, in placeWith's order", () => {
    expect(TWIN_RULES.map((r) => r.id)).toEqual(["used", "sameValue", "valuePerTarget", "killTwin", "byTime", "batch", "later", "usedNext", "finalAgain", "delayedAgain"]);
  });

  it("takes a used-up cast's landing at its last one's ms (used), not a non-twin's, and names the rules a miss had in reach", () => {
    const usedUp = { index: 1 };
    expect(twinRule(context(hit(1000, 480), usedUp, false)).twin).toEqual({ rule: "used" });
    // A used-up combo's landing a flush later, alike: later (several targets only).
    expect(twinRule(context(hit(1100, 480), usedUp)).twin).toEqual({ rule: "later" });
    const lone = context(hit(1100, 480), usedUp, false);
    const { twin, held } = twinRule(lone);
    expect(twin).toBeNull();
    expect(twinMiss(lone, held)).toBeNull();
    // Several targets, a cast event of the combo between: later fails on that condition alone.
    const pressed = { ...context(hit(1100, 480), usedUp), castEvents: () => [1050] };
    const r = twinRule(pressed);
    expect(r.twin).toBeNull();
    expect(twinMiss(pressed, r.held)?.rules.find((x) => x.rule === "later")?.failed).toEqual(["no cast event of its skill between"]);
  });

  it("asks the batch rule's batch only where its other conditions hold", () => {
    let asked = 0;
    const x = { ...context(hit(1000, 480), { exact: false, slots: [slot(0), slot(3)] }), inBatch: () => (asked++, { twin: true, targets: 2, size: 4, by: "values" }) };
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
