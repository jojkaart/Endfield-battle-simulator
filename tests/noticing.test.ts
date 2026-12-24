// What the rule driver's player has noticed (engine planning/noticing.ts; docs/design/rules.md "Noticing"): each thing a
// rule reads and the button it presses a delay after it changes, one draw from when a press is called for, and a fight
// played the same however the list words it. The profiles' delays: tests/policyplayer.test.ts.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { comboIcon, Noticing, playRules, PLAYER_PROFILES, resolveRuleList, rulesFight, withSeconds, type CueClass, type PlayerProfile, type PolicyCue, type PolicyOptions, type PolicyStep, type Reactions, type RuleList, type Seen, type Thing, type TimelineContext, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { BY_LABEL, WORDINGS } from "../scripts/probes/player/wordings.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const casual = PLAYER_PROFILES["casual"] as PlayerProfile;
const SI = "chr_0036_jsspsi";
const ROSSI = "chr_0028_wulfa";

/** Frames each class takes at the draw 1, which a draw scales. */
const SLOW: Record<CueClass, number> = { icon: 10, ultimate: 20, gauge: 30, corner: 60, stagger: 15, status: 25, mental: 25, timer: 10, windup: 10 };
const player: Reactions = { notices: (cls, u) => SLOW[cls] * u, counts: (seconds, u) => seconds * 30 * u };

/** One that goes on by itself. */
const copyOf = (noticing: Noticing): Noticing =>
  Object.assign(Object.create(Noticing.prototype) as Noticing, noticing, structuredClone({ seen: noticing["seen"], since: noticing["since"], ends: noticing["ends"], presses: noticing["presses"] }));

type Called = (frame: number) => number;
/** A player reading `rules`, and `at(frame, what is so now)`: from when each rule may be followed if nothing changes. */
function watching(rules: readonly { readonly when: PolicyCue; readonly first?: PolicyStep }[], called: Called = () => 1) {
  const first: PolicyStep = { operator: "A", cast: "battle" };
  const noticing = new Noticing(
    rules.map((r) => ({ first, ...r })),
    player,
    { called, count: (_press, frame) => (frame === 50 ? 1.5 : 0.5) },
  );
  const name = (sight: Thing["sight"]) => ("button" in sight ? (sight.button.shows ?? "button") : Object.keys(sight)[0]) as string;
  const at = (frame: number, ...so: string[]): number[] => {
    const see = ({ sight }: Thing): Seen => (so.includes(`${name(sight)} queued`) ? "queued" : so.includes(name(sight)) ? "yes" : "no");
    noticing.look(frame, see);
    const later = copyOf(noticing);
    const from = rules.map(() => Infinity);
    for (let f = frame; f !== Infinity; f = later.next()) {
      if (f > frame) later.look(f, see);
      rules.forEach((_, i) => later.stateOf(i) === "seen" && from[i] === Infinity && (from[i] = f));
    }
    return from;
  };
  return { at, noticing, first };
}
const sp: PolicyCue = { sp: { atLeast: 100 } };
const vulnerable: PolicyCue = { vulnerable: { atLeast: 1 } };
const staggered: PolicyCue = { staggered: true };
const other: PolicyStep = { operator: "B", cast: "battle" };

describe("what a rule waits for", () => {
  it("every change of what it reads, and its button's coming up; what has long been so is known", () => {
    const { at } = watching([{ when: { all: [sp, vulnerable] } }]);
    expect(at(0, "vulnerable")).toEqual([Infinity]);
    // The enemy's icon was there from the start: the gauge alone is waited for.
    expect(at(1000, "vulnerable", "sp", "button")).toEqual([1000 + SLOW.icon]);
    // The button can't be used any more; once it can, the button alone.
    expect(at(1100, "vulnerable", "sp")).toEqual([Infinity]);
    expect(at(1200, "vulnerable", "sp", "button")).toEqual([1200 + SLOW.icon]);
    // What came up a while before the press is called for has been on its way since then.
    at(1300, "sp", "button");
    at(1400, "sp");
    at(1410, "sp", "vulnerable");
    expect(at(1430, "sp", "vulnerable", "button")).toEqual([1430 + SLOW.icon]);
    at(1500, "vulnerable", "button");
    at(1590, "button");
    at(1595, "sp", "button");
    expect(at(1610, "sp", "button", "vulnerable")).toEqual([1610 + SLOW.status]);
  });

  it("`any`: the first branch noticed", () => {
    const { at } = watching([{ when: { any: [staggered, vulnerable] } }]);
    at(0, "button");
    expect(at(100, "button", "staggered", "vulnerable")).toEqual([100 + SLOW.stagger]);
  });

  it("`not`: the absence is noticed as the thing would be, `not` over `all` and `any` turned inside out", () => {
    const { at } = watching([{ when: { not: { any: [staggered, vulnerable] } } }, { when: { not: { all: [staggered, vulnerable] } }, first: other }]);
    at(0, "button", "staggered", "vulnerable");
    // One of them gone: enough for "not both", not for "neither".
    expect(at(100, "button", "staggered")).toEqual([Infinity, 100 + SLOW.status]);
    at(150, "button", "staggered");
    expect(at(200, "button")).toEqual([200 + SLOW.stagger, 200]);
  });

  it("a cue that never stays its delay is never noticed; back after a while, it is a new change", () => {
    const { at } = watching([{ when: vulnerable }]);
    at(0, "button");
    for (const f of [100, 120, 140]) {
      expect(at(f, "button", "vulnerable")).toEqual([f + SLOW.status]);
      expect(at(f + 15, "button")).toEqual([Infinity]);
    }
  });

  it("a wait counted in the head ends at the player's own count, for its `not` too, with no delay on top; one count for every press", () => {
    const since: PolicyCue = { since: { operator: "B", cast: "ultimate", atLeast: 10 } };
    const { at, noticing } = watching([{ when: since }, { when: { not: since } }, { when: since, first: other }]);
    // Never pressed: long over.
    expect(at(0, "button")).toEqual([SLOW.icon, Infinity, SLOW.icon]);
    at(40, "button");
    noticing.pressed({ operator: "B", cast: "ultimate" }, 50);
    // Half as long again (the draw at the frame 50), from the press on.
    expect(at(51, "button")).toEqual([500, 51, 500]);
    expect(at(499, "button")).toEqual([500, 499, 500]);
    expect(at(500, "button")).toEqual([500, Infinity, 500]);
    // The next press, its own draw: half as long.
    noticing.pressed({ operator: "B", cast: "ultimate" }, 600);
    expect(at(601, "button")).toEqual([750, 601, 750]);
  });

  it("what the player's own skill changes at once is known at once", () => {
    const { at, noticing } = watching([{ when: { not: sp } }]);
    at(0, "button", "sp");
    noticing.pressed(other, 110);
    expect(at(111, "button")).toEqual([111]);
  });

  it("not so what was changing before it, nor what changes after a basic attack, which changes nothing at once", () => {
    const { at, noticing } = watching([{ when: vulnerable }]);
    at(0, "button");
    at(100, "button", "vulnerable");
    noticing.pressed(other, 110);
    expect(at(111, "button", "vulnerable")).toEqual([100 + SLOW.status]);
    at(200, "button");
    noticing.pressed({ operator: "A", cast: "basic" }, 210);
    expect(at(211, "button", "vulnerable")).toEqual([211 + SLOW.status]);
  });

  it("a combo behind an older icon is noticed while it waits, and followed at once when it is its turn", () => {
    const { at } = watching([{ when: { combo: "A" }, first: { operator: "A", cast: "combo" } }], (frame) => (frame === 0 ? 1 : 9));
    expect(at(0, "combo queued", "button")).toEqual([Infinity]);
    at(20, "combo queued", "button");
    expect(at(50, "combo", "button")).toEqual([50]);
  });

  it("`not` a combo's icon holds while the icon waits behind an older one, before and after the player has noticed it", () => {
    const { at } = watching([{ when: { not: { combo: "B" } } }]);
    at(0, "button");
    expect(at(100, "button")).toEqual([100]);
    expect(at(200, "combo queued", "button")).toEqual([200]);
    expect(at(250, "combo queued", "button")).toEqual([250]);
    expect(at(300, "combo", "button")).toEqual([Infinity]);
  });

  it("a range is its two thresholds: said in pieces, noticed as a whole", () => {
    const from = (n: number, below?: number): PolicyCue => ({ sp: { atLeast: n, ...(below === undefined ? {} : { below }) } });
    const { noticing } = watching([{ when: { any: [from(250, 251), from(251)] } }]);
    const sp = (value: number) => ({ sight }: Thing): Seen => ("button" in sight || ("sp" in sight && value >= (sight.sp.atLeast as number)) ? "yes" : "no");
    noticing.look(0, sp(100));
    noticing.look(100, sp(250));
    expect(noticing.stateOf(0)).toBe("waiting");
    noticing.look(108, sp(251));
    expect(noticing.stateOf(0)).toBe("waiting");
    expect(noticing.next()).toBe(100 + SLOW.icon);
    noticing.look(100 + SLOW.icon, sp(256));
    expect(noticing.stateOf(0)).toBe("seen");
  });
});

it("a gauge is noticed as fast as an icon from when no combo is called for, and by its own delay else", () => {
  const combo = { when: { combo: "B" } as PolicyCue, first: { operator: "B", cast: "combo" } as PolicyStep };
  const { at } = watching([{ when: sp }, combo]);
  at(0, "combo");
  // The combo's button: called for from the frame 100 on.
  expect(at(100, "combo", "sp", "button")).toEqual([100 + SLOW.gauge, 100 + SLOW.icon]);
  expect(at(115, "sp")).toEqual([Infinity, Infinity]);
  at(200, "combo", "sp", "button");
  // Gone or behind an older icon, it leaves the player free: a glance from then on, or the gauge's own delay where that is over sooner.
  expect(at(205, "sp", "button")[0]).toBe(205 + SLOW.icon);
  at(206, "combo", "sp", "button");
  expect(at(212, "combo queued", "sp", "button")[0]).toBe(212 + SLOW.icon);
  at(213, "combo", "sp", "button");
  expect(at(225, "sp", "button")[0]).toBe(200 + SLOW.gauge);
});

describe("one draw from when a press is called for", () => {
  it("for every press called for at that frame, whatever else their rules read: they don't race, the list's first goes first", () => {
    const { at } = watching([{ when: { all: [sp, vulnerable] } }, { when: sp, first: other }], (frame) => frame / 100);
    // The one press's enemy icon comes first; both are called for with the SP.
    at(0);
    at(200, "vulnerable");
    expect(at(300, "vulnerable", "sp", "button")).toEqual([300 + 3 * SLOW.icon, 300 + 3 * SLOW.icon]);
  });

  it("kept while a rule calls for the press, a condition that comes up meanwhile included; a new one after", () => {
    const { at, noticing } = watching([{ when: sp }, { when: vulnerable }], (frame) => frame / 100);
    at(0);
    at(100, "sp", "button");
    expect(at(105, "sp", "button", "vulnerable")).toEqual([100 + SLOW.icon, 100 + SLOW.icon]);
    at(130, "sp", "button", "vulnerable");
    // Wanted by one of its rules: another that comes to hold is followed at once.
    expect(at(300, "sp", "button")).toEqual([300, Infinity]);
    expect(at(310, "sp", "button", "vulnerable")).toEqual([310, 310]);
    at(400, "sp");
    expect(noticing.next()).toBe(Infinity);
    expect(at(500, "sp", "button")).toEqual([500 + 5 * SLOW.icon, Infinity]);
  });

  it("a press has its own button looked at anew from the next frame; an opener's, planned, doesn't", () => {
    const { at, noticing, first } = watching([{ when: sp }, { when: vulnerable }, { when: sp, first: other }], (frame) => (frame > 60 ? 2 : 1));
    at(0, "sp", "button", "vulnerable");
    expect(at(60, "sp", "button", "vulnerable")).toEqual([60, 60, 60]);
    noticing.pressed(first, 60, true);
    expect(at(61, "sp", "button", "vulnerable")).toEqual([61, 61, 61]);
    noticing.pressed(first, 61);
    expect(at(62, "sp", "button", "vulnerable")).toEqual([62 + 2 * SLOW.icon, 62 + 2 * SLOW.icon, 62]);
  });

  it("a button that shows another skill now is looked at for it: a rule for each of its skills gains nothing", () => {
    const shows = (label: string) => ({ when: sp, first: { operator: "A", cast: "battle", shows: label } as const });
    const { at, noticing } = watching([shows("one"), shows("two")]);
    at(0, "sp", "one");
    expect(at(60, "sp", "one")).toEqual([60, Infinity]);
    noticing.pressed(shows("one").first, 60);
    expect(at(61, "sp", "two")).toEqual([Infinity, 61 + SLOW.icon]);
  });

  it("two halves of a rule: the press stays called for as the condition between them changes", () => {
    const { at } = watching([{ when: { all: [sp, vulnerable] } }, { when: { all: [sp, { not: vulnerable }] } }]);
    at(0);
    at(100, "sp", "button");
    // Flipping while the SP is being noticed, or after: the press is made when it would have been.
    at(104, "sp", "button", "vulnerable");
    expect(at(107, "sp", "button")).toEqual([Infinity, 100 + SLOW.icon]);
    at(130, "sp", "button");
    expect(at(140, "sp", "button", "vulnerable")).toEqual([140, Infinity]);
  });
});

it("counts the Final Strikes since a press for each press by itself", () => {
  const strikes: PolicyCue = { finalStrikes: { atLeast: 3 } };
  const { noticing } = watching([{ when: strikes }, { when: strikes, first: other }, { when: { all: [strikes, sp] } }]);
  expect(noticing.things.flatMap(({ thing, press }) => ("finalStrikes" in thing.sight ? [press] : []))).toEqual([0, 1]);
});

describe("a fight played by a list worded otherwise", () => {
  const scenario = withSeconds(rulesFight(readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"))), 60);
  const team = scenario.team.map((b) => b.operator);
  const rules: RuleList["rules"] = [
    { when: { ultimate: "Si" }, do: { operator: "Si", cast: "ultimate" } },
    { when: { all: [{ combo: "Rossi" }, { since: { operator: "Si", cast: "ultimate", atLeast: 3 } }] }, do: { operator: "Rossi", cast: "combo" } },
    { when: { combo: "Si" }, do: { operator: "Si", cast: "combo" } },
    { when: { not: { buff: { operator: "Si", buff: "artful_intent" } } }, do: { operator: "Si", cast: "battle" } },
    { when: { sp: { atLeast: 150 } }, do: { operator: "Akekuri", cast: "battle" } },
    { when: { sp: { atLeast: 100 } }, do: { operator: "Rossi", cast: "battle" } },
  ];
  const listed = (list: RuleList["rules"]) => resolveRuleList(data, team, { opener: [], rules: list });
  const played = (list: RuleList, who: PlayerProfile | undefined, seed: number) => playRules(data, scenario, list, { seed, ...(who ? { player: who } : {}) }).rotation;
  /** Each class at its median. */
  const steady: PlayerProfile = { ...casual, name: "steady", ringMiss: 0, delays: Object.fromEntries(Object.entries(casual.delays).map(([c, d]) => [c, { ...d, sigma: 0, miss: 0 }])) as PlayerProfile["delays"] };

  /** One whose glance is as slow as a gauge noticed by the way: slower than a skill is long. */
  const slow: PlayerProfile = { ...steady, delays: { ...steady.delays, icon: steady.delays.gauge } };

  describe.each([["tight", undefined], ["logs", PLAYER_PROFILES["logs"] as PlayerProfile], ["casual", casual]])("the same play, the delays random (%s)", (_name, who) => {
    const list = listed(rules);
    const seeds = [3, 4];
    const written = seeds.map((seed) => played(list, who, seed));
    it.each(Object.keys(WORDINGS).filter((w) => w !== BY_LABEL))("%s", (w) => {
      const said = (WORDINGS[w] as (typeof WORDINGS)[string])(list, SI, data);
      expect(seeds.map((seed) => played(said, who, seed))).toEqual(written);
    });
  });

  it("the driver visits every frame at which the player notices something: the same play as visiting each", () => {
    expect(playRules(data, scenario, listed(rules), { seed: 3, player: casual, stepping: "frames" }).rotation).toEqual(played(listed(rules), casual, 3));
  });

  it.each([["tight", undefined], ["casual", casual]])("`not` a combo's icon is followed while the icon waits behind an older one (%s)", (_name, who) => {
    // No rule presses a combo: the first icon stays up, the others wait behind it.
    const list = listed([
      { when: { not: { combo: "Rossi" } }, do: { operator: "Si", cast: "battle" } },
      ...["Mimino", "Rossi", "Akekuri"].map((operator) => ({ when: { sp: { atLeast: 200 } }, do: { operator, cast: "battle" } }) as const),
      { when: { ultimate: "Si" }, do: { operator: "Si", cast: "ultimate" } },
    ]);
    let behind = 0;
    const press = (_a: unknown, frame: number, _s: PolicyStep | null, rule: number | null, { ctx, st }: { readonly ctx: TimelineContext; readonly st: TimelineState }) => {
      if (rule === 0 && (comboIcon(ctx, st, ROSSI, frame)?.ahead.length ?? 0) > 0) behind++;
    };
    for (const seed of [3, 4, 5, 6]) playRules(data, scenario, list, { seed, ...(who ? { player: who } : {}), observer: { press } });
    expect(behind).toBeGreaterThan(0);
  });

  it("Final Strikes count from the last time any rule for the press was followed", () => {
    const third = { when: { finalStrikes: { atLeast: 3 } }, do: { operator: "Rossi", cast: "battle" } } as const;
    const once = played(listed([third]), steady, 3);
    expect(once.filter((a) => a.operator === ROSSI && a.skill.endsWith("normal_skill")).length).toBeGreaterThan(2);
    // The press spends SP: right after the second rule's press the first one's other condition holds.
    expect(played(listed([{ ...third, when: { all: [third.when, { sp: { below: 150 } }] } }, third]), steady, 3)).toEqual(once);
  });

  it("the button isn't looked at anew after an opener's press", () => {
    // SP for two at the start.
    const press: PolicyStep = { operator: ROSSI, cast: "battle" };
    const list = listed([{ when: { sp: { atLeast: 100 } }, do: press }]);
    const gauge = Math.round(30 * casual.delays.gauge.median);
    const { rotation } = playRules(data, scenario, { ...list, opener: [press] }, { seed: 3, player: slow });
    expect(rotation.flatMap((a) => (a.operator === ROSSI ? [a.at] : [])).slice(0, 2)).toEqual([0, gauge]);
  });

  it("the look at the button costs its class, every player's: a battle skill comes that long after its cost is there", () => {
    // SP for two at the start, which the opener spends.
    const press: PolicyStep = { operator: ROSSI, cast: "battle" };
    const list = { ...listed([{ when: { sp: { atLeast: 0 } }, do: press }]), opener: [press, press] };
    const first = (options: PolicyOptions) => playRules(data, scenario, list, { seed: 3, ...options }).rotation.filter((a) => a.operator === ROSSI)[2]?.at as number;
    const bot = first({ reactionSeconds: 0 });
    expect(first({ reactionSeconds: 0.3, jitter: 0 }) - bot).toBe(9);
    expect(first({ player: slow }) - bot).toBe(Math.round(30 * casual.delays.gauge.median));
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
    playRules(data, scenario, listed(pair), { seed: 3, player: slow, observer: { press } });
    expect(waits.length).toBeGreaterThan(3);
    expect(Math.min(...waits)).toBeGreaterThan(30 * casual.delays.gauge.median);
  });
});
