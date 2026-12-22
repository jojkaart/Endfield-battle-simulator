// What the rule driver's player has noticed (engine planning/noticing.ts; docs/design/rules.md "Noticing"): each thing a
// rule reads and the button it presses a delay after it comes true, one glance for what comes up together, and a fight
// played the same however the list words it. The profiles' delays: tests/policyplayer.test.ts.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { Noticing, playRules, PLAYER_PROFILES, resolveRuleList, rulesFight, withSeconds, type CueClass, type PlayerProfile, type PolicyCue, type PolicyStep, type Reactions, type RuleList, type Seen, type Thing } from "@efsim/engine";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const casual = PLAYER_PROFILES["casual"] as PlayerProfile;
const SI = "chr_0036_jsspsi";
const ROSSI = "chr_0028_wulfa";

/** Frames each class takes at the draw 1; a draw scales them, so what two things share of a draw shows. */
const SLOW: Record<CueClass, number> = { icon: 10, ultimate: 20, gauge: 30, corner: 60, stagger: 15, status: 25, mental: 25, timer: 10, windup: 10 };
const player: Reactions = { notices: (cls, u) => SLOW[cls] * u, counts: (seconds, u) => seconds * 30 * u, fewest: (seconds) => seconds / 2 };

/** A player reading `rules`, its draws in order, and `at(frame, what is so now)`: from when each rule may be followed if nothing changes. */
function watching(rules: readonly { readonly when: PolicyCue; readonly first?: PolicyStep }[], draws: readonly number[] = [1, 2, 3, 4]) {
  const lastPress = new Map<string, number>();
  const first: PolicyStep = { operator: "A", cast: "battle" };
  const noticing = new Noticing(
    rules.map((r, stream) => ({ first, ...r, stream })),
    player,
    { glance: (stream, k) => draws[Math.min(stream + k, draws.length - 1)] as number, count: () => 1.5 },
  );
  const name = (sight: Thing["sight"]) => ("button" in sight ? "button" : Object.keys(sight)[0]) as string;
  const at = (frame: number, ...so: string[]): number[] => {
    const see = ({ sight }: Thing): Seen => (so.includes(`${name(sight)} queued`) ? "queued" : so.includes(name(sight)) ? "yes" : "no");
    noticing.look(frame, see, lastPress);
    const now = noticing.take();
    const from = rules.map(() => Infinity);
    for (let f = frame; f !== Infinity; f = noticing.next()) {
      if (f > frame) noticing.look(f, see, lastPress);
      rules.forEach((_, i) => noticing.stateOf(i) === "seen" && from[i] === Infinity && (from[i] = f));
    }
    noticing.goOn(now);
    return from;
  };
  return { at, noticing, lastPress, first };
}
const sp: PolicyCue = { sp: { atLeast: 100 } };
const vulnerable: PolicyCue = { vulnerable: { atLeast: 1 } };
const staggered: PolicyCue = { staggered: true };

describe("what a rule waits for", () => {
  it("every change of what it reads, and its button's coming up; what has long been so is known", () => {
    const { at } = watching([{ when: { all: [sp, vulnerable] } }]);
    expect(at(0, "vulnerable")).toEqual([Infinity]);
    // The enemy's icon was there from the start: the gauge alone is waited for.
    expect(at(1000, "vulnerable", "sp", "button")).toEqual([1000 + SLOW.gauge]);
    at(1050, "vulnerable", "sp", "button");
    // The button can't be used any more: the rule waits, and its cue stays noticed.
    expect(at(1100, "vulnerable", "sp")).toEqual([Infinity]);
    expect(at(1200, "vulnerable", "sp", "button")).toEqual([1200 + 2 * SLOW.gauge]);
  });

  it("`any`: the first branch noticed; a branch that goes away leaves the other's own time", () => {
    const { at } = watching([{ when: { any: [staggered, vulnerable] } }]);
    at(0, "button");
    // Up together: one glance, the faster cue first.
    expect(at(100, "button", "staggered", "vulnerable")).toEqual([100 + 2 * SLOW.stagger]);
    // Stagger ends unnoticed: the status is still noticed when it would have been.
    expect(at(110, "button", "vulnerable")).toEqual([100 + 2 * SLOW.status]);
    expect(at(120, "button")).toEqual([Infinity]);
  });

  it("`not`: the absence is noticed as the thing would be, `not` over `all` and `any` turned inside out", () => {
    const { at } = watching([{ when: { not: { any: [staggered, vulnerable] } } }, { when: { not: { all: [staggered, vulnerable] } } }]);
    at(0, "button", "staggered", "vulnerable");
    // One of them gone: enough for "not both", not for "neither".
    expect(at(100, "button", "staggered")).toEqual([Infinity, 100 + 2 * SLOW.status]);
    at(150, "button", "staggered");
    expect(at(200, "button")).toEqual([200 + 3 * SLOW.stagger, 200]);
  });

  it("a cue that never stays its delay is never noticed; one gone for less than that was never missed, for longer is noticed anew", () => {
    const { at } = watching([{ when: vulnerable }], [1, 1, 1, 1, 1, 1, 1]);
    at(0, "button");
    for (const f of [100, 120, 140]) {
      expect(at(f, "button", "vulnerable")).toEqual([f + SLOW.status]);
      expect(at(f + 15, "button")).toEqual([Infinity]);
    }
    at(200, "button", "vulnerable");
    at(200 + SLOW.status, "button", "vulnerable");
    // It holds no more, so the press isn't made; back before the player has seen it gone, it is.
    expect(at(300, "button")).toEqual([Infinity]);
    expect(at(310, "button", "vulnerable")).toEqual([310]);
    at(400, "button");
    at(400 + SLOW.status, "button");
    expect(at(500, "button", "vulnerable")).toEqual([500 + SLOW.status]);
  });

  it("a wait counted in the head ends at the player's own count, for every rule that reads it and for its `not`", () => {
    const since: PolicyCue = { since: { operator: "B", cast: "ultimate", atLeast: 10 } };
    const { at, noticing, lastPress } = watching([{ when: since }, { when: { all: [since, staggered] } }, { when: { not: since } }], [1, 1]);
    at(0, "button", "since", "staggered");
    lastPress.set("B:ultimate", 50);
    noticing.pressed({ operator: "B", cast: "ultimate" }, 50, lastPress);
    // The player's own press: known at once.
    expect(at(51, "button", "staggered")).toEqual([Infinity, Infinity, 51]);
    // Seen from the shortest it can seem (half): counted to one and a half times its 10 s.
    expect(at(200, "button", "since", "staggered")).toEqual([50 + 450, 50 + 450, 200]);
    at(500, "button", "since", "staggered");
    expect(noticing.stateOf(2)).toBe("off");
  });

  it("what the player's own press changes at once is known at once", () => {
    const { at, noticing, lastPress } = watching([{ when: { not: sp } }]);
    at(0, "sp", "button");
    expect(at(100, "button")).toEqual([100 + 2 * SLOW.gauge]);
    noticing.pressed({ operator: "B", cast: "battle" }, 99, lastPress);
    expect(at(100, "button")).toEqual([100]);
  });

  it("a combo behind an older icon is noticed while it waits, and followed at once when it is its turn", () => {
    const { at } = watching([{ when: { combo: "A" }, first: { operator: "A", cast: "combo" } }]);
    expect(at(0, "combo queued", "button")).toEqual([Infinity]);
    at(20, "combo queued", "button");
    expect(at(50, "combo", "button")).toEqual([50]);
  });
});

describe("one glance for a press", () => {
  it("what comes up at one moment shares its draw, for every press: they don't race, the list's first goes first", () => {
    const { at } = watching([{ when: sp }, { when: sp, first: { operator: "B", cast: "battle" } }], [3, 1]);
    at(0);
    expect(at(10, "sp", "button")).toEqual([10 + 3 * SLOW.gauge, 10 + 3 * SLOW.gauge]);
  });

  it("so does what comes up while something about the press is still being noticed", () => {
    const { at } = watching([{ when: sp }, { when: vulnerable }], [2, 7]);
    at(0);
    at(0, "sp", "button");
    expect(at(50, "sp", "button", "vulnerable")[1]).toBe(50 + 2 * SLOW.status);
    // Nothing being looked at any more: a new glance.
    at(200, "sp", "button");
    at(400, "sp", "button");
    expect(at(500, "sp", "button", "vulnerable")[1]).toBe(500 + 7 * SLOW.status);
  });

  it("a press has its own button looked at anew from the next frame; an opener's, planned, doesn't", () => {
    const { at, noticing, lastPress, first } = watching([{ when: sp }, { when: vulnerable }, { when: sp, first: { operator: "B", cast: "battle" } }]);
    at(0, "sp", "button", "vulnerable");
    expect(at(60, "sp", "button", "vulnerable")).toEqual([60, 60, 60]);
    noticing.pressed(first, 60, lastPress, true);
    expect(at(61, "sp", "button", "vulnerable")).toEqual([61, 61, 61]);
    noticing.pressed(first, 61, lastPress);
    expect(at(62, "sp", "button", "vulnerable")).toEqual([62 + 2 * SLOW.gauge, 62 + 2 * SLOW.gauge, 62]);
  });

  it("two halves of a rule: the press stays called for as the condition between them changes", () => {
    const { at } = watching([{ when: { all: [sp, vulnerable] } }, { when: { all: [sp, { not: vulnerable }] } }], [1, 1, 1]);
    at(0, "sp", "button");
    at(100, "sp", "button");
    // The player still takes the enemy for not Vulnerable: the press is the same.
    expect(at(110, "sp", "button", "vulnerable")).toEqual([110, Infinity]);
    expect(at(120, "sp", "button")).toEqual([Infinity, 120]);
  });

  it("goes on from a copy as from where it was taken", () => {
    const { at, noticing } = watching([{ when: sp }]);
    at(0, "sp", "button");
    const taken = structuredClone(noticing.take());
    at(10);
    noticing.goOn(taken);
    expect(at(20, "sp", "button")).toEqual([SLOW.gauge]);
  });
});

describe("a fight played by a list worded otherwise", () => {
  const scenario = withSeconds(rulesFight(readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"))), 60);
  const team = scenario.team.map((b) => b.operator);
  const rules: RuleList["rules"] = [
    { when: { ultimate: "Si" }, do: { operator: "Si", cast: "ultimate" } },
    { when: { combo: "Rossi" }, do: { operator: "Rossi", cast: "combo" } },
    { when: { combo: "Si" }, do: { operator: "Si", cast: "combo" } },
    { when: { not: { buff: { operator: "Si", buff: "artful_intent" } } }, do: { operator: "Si", cast: "battle" } },
    { when: { sp: { atLeast: 100 } }, do: { operator: "Rossi", cast: "battle" } },
  ];
  const plays = (list: RuleList["rules"], who?: PlayerProfile) => playRules(data, scenario, resolveRuleList(data, team, { opener: [], rules: list }), { seed: 3, ...(who ? { player: who } : {}) }).rotation;
  const and = (a: PolicyCue, b: PolicyCue): PolicyCue => ({ all: [a, b] });
  /** Each class at its median: no draw to line up, so a changed play is a changed player. */
  const steady: PlayerProfile = { ...casual, name: "steady", ringMiss: 0, delays: Object.fromEntries(Object.entries(casual.delays).map(([c, d]) => [c, { ...d, sigma: 0, miss: 0 }])) as PlayerProfile["delays"] };

  it.each([["tight", undefined], ["logs", PLAYER_PROFILES["logs"]], ["casual", casual]])("every rule said twice, or a rule that never fires before it: the same play (%s)", (_name, who) => {
    const written = plays(rules, who);
    expect(plays(rules.flatMap((r) => [r, r]), who)).toEqual(written);
    expect(plays([...rules, ...rules.map((r) => ({ ...r, when: and(r.when, { sp: { atLeast: 301 } }) }))], who)).toEqual(written);
  });

  it("the copy worded otherwise, the cost left to the button, a condition moved into `shows`: the same play", () => {
    const written = plays(rules, steady);
    expect(plays(rules.flatMap((r) => [r, { ...r, when: and(r.when, { sp: { atLeast: 0 } }) }]), steady)).toEqual(written);
    const word = (i: number, r: Partial<RuleList["rules"][number]>) => rules.map((x, j) => (j === i ? { ...x, ...r } : x));
    // 100 SP is what her battle skill costs.
    expect(plays(word(4, { when: { sp: { atLeast: 0 } } }), steady)).toEqual(written);
    expect(plays(word(3, { when: { sp: { atLeast: 0 } }, do: { operator: "Si", cast: "battle", shows: "Battle skill (Artful Intent)" } }), steady)).toEqual(written);
  });

  it("a rule split in two by a condition, however often it changes: the same play", () => {
    for (const by of [{ infliction: {} }, { sp: { atLeast: 150 } }, { stagger: { below: 50 } }] satisfies PolicyCue[]) expect(plays(rules.flatMap((r) => [{ ...r, when: and(r.when, by) }, { ...r, when: and(r.when, { not: by }) }]), steady)).toEqual(plays(rules, steady));
  });

  it("the look at the button costs its class: Si's battle skill comes that long after her button changes back", () => {
    const list: RuleList["rules"] = [{ when: { sp: { atLeast: 0 } }, do: { operator: "Si", cast: "battle", shows: "Battle skill (Artful Intent)" } }];
    const first = plays(list, steady).find((a) => a.operator === SI && a.skill.endsWith("normal_skill"));
    expect(first?.at).toBeGreaterThanOrEqual(Math.round(30 * casual.delays.gauge.median));
    expect(plays(list).find((a) => a.operator === SI && a.skill.endsWith("normal_skill"))?.at).toBeLessThan(30);
  });

  it("a rule's own press of a button named in another rule's sequence is one press: no second one without a look", () => {
    const pair: RuleList["rules"] = [
      { when: { combo: "Si" }, do: [{ operator: "Rossi", cast: "battle" }, { operator: "Si", cast: "combo" }] },
      { when: { sp: { atLeast: 100 } }, do: { operator: "Rossi", cast: "battle" } },
    ];
    const waits: number[] = [];
    let last = -Infinity;
    const press = (a: { readonly operator: string }, frame: number, step: PolicyStep | null, rule: number | null) => {
      if (a.operator !== ROSSI || step?.cast !== "battle") return;
      if (rule === 1) waits.push(frame - last);
      last = frame;
    };
    playRules(data, scenario, resolveRuleList(data, team, { opener: [], rules: pair }), { seed: 3, player: steady, observer: { press } });
    expect(waits.length).toBeGreaterThan(3);
    expect(Math.min(...waits)).toBeGreaterThan(30 * casual.delays.gauge.median);
  });
});
