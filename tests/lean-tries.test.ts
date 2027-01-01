// Other decisions tried along a fight by rules (packages/lean/core/src/tries.rs, src/rollouts.ts): what each deals on
// made-up kits small enough to count by hand, and on two example fights that a branch is the fight itself where nothing
// else is done.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { FPS, rolloutCues, type KitTrigger, type PlayerProfile, type PolicyCue, type PolicyStep } from "@efsim/engine";
import { LeanCore, RuleFight, builtCore, compileFight, compileRules, decisionsOf, energyAtStart, type FightRecord, type Tries } from "@efsim/lean";
import { fightOf } from "../scripts/lean-kits.ts";
import { readFight } from "../scripts/lean-fights.ts";
import { CASUAL, IDS, STEADY, UNIT, listOf, type Act, type Kit, type Rules } from "./helpers/lean-rules.ts";

builtCore("checked");
builtCore();

const strike: Act = { kind: "battle" };
const doubled: Act = { kind: "battle", values: { atk_scale: 2 } };
const mine = { operator: "a", cast: "battle" } as const;
const others = { operator: "b", cast: "battle" } as const;
const always: PolicyCue = { sp: { atLeast: 0 } };
const never: PolicyCue = { any: [] };
const attack: PolicyStep = { operator: IDS.a, cast: "basic" };

/** One who takes 30 frames over a gauge whatever else there is to see: longer than a strike lasts. */
const SLOW: PlayerProfile = { ...STEADY, delays: { ...STEADY.delays, icon: STEADY.delays.gauge } };

interface Told {
  readonly cues: readonly boolean[];
  readonly damages: readonly (readonly number[] | null)[];
}

/** What a list's fight has dealt after each try, in hits of 100% ATK. */
function tried(kits: Parameters<typeof fightOf>[0], rules: Rules, asked: Pick<Tries, "moments" | "horizons">, cues: readonly PolicyCue[] = [], player = SLOW): Told[] {
  const { data, scenario } = fightOf(kits, { durationFrames: 200 });
  const { model, names } = compileFight(data, scenario);
  const list = compileRules(names, listOf(rules), player);
  const looked = compileRules(names, { opener: [], rules: cues.map((when) => ({ when, do: attack })) }, null);
  const told = new LeanCore(model, "checked").branch({ seed: 1, energy: energyAtStart(names, scenario), list, cues: looked, ...asked });
  return told.map(({ cues: held, damages }) => ({ cues: held, damages: damages.map((damage) => damage?.map(([x]) => Number((x / UNIT).toFixed(4))) ?? null) }));
}
const damagesOf = (...asked: Parameters<typeof tried>) => tried(...asked).map(({ damages }) => damages);

describe("another decision", () => {
  const kits = { a: { skills: { strike } }, b: { skills: { strike: doubled } } };

  it("presses a button the list wouldn't, and the list goes on", () => {
    // Its own strikes land on frames 5, 35, 66, 97, …; b's on 85, a's next one all the same.
    const rules: Rules = { opener: [mine], rules: [{ when: always, do: mine }, { when: never, do: others }] };
    expect(damagesOf(kits, rules, { moments: [[80, [{ follow: 1 }]]], horizons: [4, 5, 40] })).toEqual([[[3, 5, 6]]]);
  });

  it("is a press of the player's: its button has to be looked at anew", () => {
    // The list's own next strike would be pressed on frame 92; this one is on 85, and the next 31 after it.
    const rules: Rules = { opener: [mine], rules: [{ when: always, do: mine }, { when: never, do: mine }] };
    expect(damagesOf(kits, rules, { moments: [[85, [{ follow: 1 }]]], horizons: [4, 5, 35, 36] })).toEqual([[[3, 4, 4, 5]]]);
  });

  it("holds a rule back for so long, and the rules below aren't", () => {
    const rules: Rules = { opener: [], rules: [{ when: always, do: mine }] };
    const both: Rules = { opener: [], rules: [{ when: always, do: mine }, { when: always, do: others }] };
    // Noticed on frame 30, it lands on 35, 66 and 97.
    expect(damagesOf(kits, rules, { moments: [[31, [{ holdBack: [0, 0] }, { holdBack: [0, 50] }]]], horizons: [54, 55, 60] })).toEqual([[[2, 2, 2], [1, 2, 2]]]);
    expect(damagesOf(kits, both, { moments: [[30, [{ holdBack: [0, 10] }]]], horizons: [5, 14, 15] })).toEqual([[[2, 2, 3]]]);
  });

  it("isn't begun where its button can't start, nor while something of a sequence is still to come", () => {
    const combo: Act = { kind: "combo", cooldown: 5 };
    const lights: KitTrigger = { id: "light", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "openCombo" }] };
    const lit = { a: { skills: { strike, combo }, triggers: [lights] }, b: { skills: { strike } } };
    const press: Rules["rules"] = [{ when: never, do: { operator: "a", cast: "combo" } }];
    const at = (frame: number, rules: Rules) => damagesOf(lit, rules, { moments: [[frame, [{ follow: 0 }]]], horizons: [10] })[0];
    expect(at(10, { opener: [mine], rules: press })).toEqual([[2]]);
    expect(at(10, { opener: [], rules: press })).toEqual([null]);
    expect(at(10, { opener: [mine, mine], rules: press })).toEqual([null]);
    // b's strikes are pressed on frames 30 and 60.
    const twice: Rules = { opener: [mine], rules: [...press, { when: always, do: [others, others] }] };
    expect([at(29, twice), at(45, twice)]).toEqual([[[3]], [null]]);
  });

  it("finds its button as it is on its frame, not on the one before", () => {
    // The strike of frame 0 keeps a busy for 20 frames.
    const rules: Rules = { opener: [mine], rules: [{ when: never, do: mine }] };
    expect(damagesOf(kits, rules, { moments: [[19, [{ follow: 0 }]], [20, [{ follow: 0 }]]], horizons: [5] })).toEqual([[null], [[2]]]);
  });

  it("counts as following a rule: the Final Strikes for that press are counted from it", () => {
    // Attacks every 20 frames, each a Final Strike; the rule strikes, for 100 hits, 111 frames after the last time.
    const strikes: Kit = { skills: { attack: { kind: "basic", group: "basic", values: { atb: 10 } }, strike: { kind: "battle", values: { atk_scale: 100 } } } };
    const rules: Rules = { rules: [{ when: { finalStrikes: { atLeast: 3 } }, do: mine }, { when: never, do: mine }] };
    const [own, other] = damagesOf({ a: strikes }, rules, { moments: [[60, [{ holdBack: [0, 0] }, { follow: 1 }]]], horizons: [4, 5, 35, 36, 115, 116] })[0] as number[][];
    const struck = (damages: readonly number[] = []) => damages.map((damage) => Math.floor(damage / 100));
    expect([struck(own), struck(other)]).toEqual([[0, 0, 0, 1, 1, 1], [0, 1, 1, 1, 1, 2]]);
  });

  it("waits for its button's ring", () => {
    const rings: Kit = {
      skills: { strike, combo: { kind: "combo", pressRing: "ring", hits: [{ at: 1 }] } },
      buffs: [{ id: "ring", label: "ring", target: "self", duration: 0.5, modifiers: [] }],
      triggers: [
        { id: "light", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "openCombo" }] },
        { id: "ring", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "buff", buff: "ring" }], delay: 50 },
      ],
    };
    const rules: Rules = { opener: [mine], rules: [{ when: never, do: { operator: "a", cast: "combo" } }] };
    expect(damagesOf({ a: rings }, rules, { moments: [[40, [{ follow: 0 }]]], horizons: [10, 11] })).toEqual([[[1, 2]]]);
  });

  it("goes on from where the player looks, which a combo held back still keeps from the gauges", () => {
    const lights: KitTrigger = { id: "light", on: { event: "cast", kinds: ["battle"] }, by: "anyone", do: [{ kind: "openCombo" }] };
    const lit = { a: { skills: { strike } }, b: { skills: { combo: { kind: "combo", cooldown: 5, hits: [] } satisfies Act }, triggers: [lights] } };
    const rules: Rules = { opener: [mine], rules: [{ when: { combo: "b" }, do: { operator: "b", cast: "combo" } }, { when: always, do: mine }] };
    const landsOn = (moment: number, held: number) => {
      const horizons = Array.from({ length: 60 - moment }, (_, i) => i);
      const [[damages]] = damagesOf(lit, rules, { moments: [[moment, [{ holdBack: [0, held] }]]], horizons }, [], STEADY) as [[number[]]];
      return moment + damages.indexOf(2);
    };
    // The combo is pressed on frame 11. From 12 on a glance at a's button, and the strike lands 5 frames later.
    expect([landsOn(5, 0), landsOn(18, 0)]).toEqual([27, 27]);
    // Without one the button, up from the start, is noticed on frame 30 all the same.
    expect(landsOn(5, 100)).toBe(35);
  });

  it("is told with the cues that hold on its frame, whatever the player has noticed", () => {
    const cues: PolicyCue[] = [{ staggered: true }, { sp: { atLeast: 100 } }, { not: { staggered: true } }];
    expect(tried(kits, { opener: [mine] }, { moments: [[1, []]], horizons: [] }, cues)).toEqual([{ cues: [false, true, true], damages: [] }]);
  });

  it("is refused where a branch wouldn't be the moment's", () => {
    const asked = (moments: Tries["moments"], horizons: readonly number[]) => () => damagesOf(kits, { rules: [{ when: always, do: mine }] }, { moments, horizons });
    expect(asked([[60, []], [50, []]], [10])).toThrow("the moments aren't in their order");
    expect(asked([[50, []]], [20, 10])).toThrow("the horizons aren't in their order");
  });

  it("is told no later than the fight's end", () => {
    const rules: Rules = { rules: [{ when: always, do: mine }] };
    const toTheEnd = { moments: [[50, [{ holdBack: [0, 0] }]]], horizons: [150] } satisfies Pick<Tries, "moments" | "horizons">;
    expect(damagesOf(kits, rules, { ...toTheEnd, horizons: [151, 1000] })).toEqual([[[...damagesOf(kits, rules, toTheEnd).flat(2), ...damagesOf(kits, rules, toTheEnd).flat(2)]]]);
  });
});

describe.each(["examples/si-mimino-rossi-akekuri", "examples/typhoeus-arcane-liino-kay-zero"])("a branch of %s", (name) => {
  const { data, scenario, list } = readFight(name);
  const { model, names } = compileFight(data, scenario);
  const core = new LeanCore(model, "checked");
  const energy = energyAtStart(names, scenario);
  const horizons = [0, 20 * FPS, 30 * FPS, 45 * FPS];
  const nobody = { opener: [], rules: [] };
  /** With rules he never follows by himself. */
  const longer = { ...list, rules: [...list.rules, ...names.operators.map((operator) => ({ when: never, do: { operator, cast: "battle" } as const }))] };

  it.each([["the usual player", null], ["a casual one", CASUAL]] as const)("is the fight itself where nothing else is done, for %s", (_words, player) => {
    const rules = compileRules(names, longer, player);
    const cues = compileRules(names, nobody, null);
    const { landings } = core.playOne(3, { rules: compileRules(names, list, player) }, { energy, record: true }).statistics.record as FightRecord;
    const moments = Array.from({ length: 25 }, (_, i) => [1 + i * 317, [{ holdBack: [0, 0] }]] as const);
    const told = core.branch({ seed: 3, energy, list: rules, cues, moments, horizons });
    const dealt = (frame: number) => landings.reduce((sum, landing) => (landing.frame <= frame ? sum + landing.damage : sum), 0);
    expect(told.map(({ damages }) => damages)).toEqual(moments.map(([frame]) => [horizons.map((horizon) => [dealt(frame + horizon), frame + horizon])]));
  });

  it("is the same alone as beside others", () => {
    const rules = compileRules(names, longer, CASUAL);
    const cues = compileRules(names, nobody, null);
    const tries = [...list.rules.map((_, i) => ({ holdBack: [i, 300] as const })), ...names.operators.map((_, i) => ({ follow: list.rules.length + i }))];
    const ask = (moments: Tries["moments"]) => core.branch({ seed: 3, energy, list: rules, cues, moments, horizons }).map(({ damages }) => damages);
    const [, beside] = ask([[1000, tries], [4000, tries]]);
    expect(tries.map((one) => ask([[4000, [one]]])[0]?.[0])).toEqual(beside);
  });
});

describe("the moments of a list's fight", () => {
  const to = 55 * FPS;
  const none = null;

  it("are those a rule was followed on after the opener, and some between", () => {
    const presses = [[0, 1, [null, 0]], [90, 2, [0, 0]], [95, 1, [0, 1]], [100, 3, none], [280, 2, [1, 0]], [280, 1, [0, 0]], [to + 1, 2, [0, 0]]] as unknown as Parameters<typeof decisionsOf>[0]["presses"];
    const decisions = decisionsOf({ openerEnd: 60, presses }, to);
    expect(decisions.filter(({ rule }) => rule !== null)).toEqual([{ frame: 90, rule: 0, weight: 1 }, { frame: 280, rule: 1, weight: 1 }]);
    expect(decisions.filter(({ rule }) => rule === null).map(({ frame }) => frame)).toEqual([61, 241, 421, 601, 781, 961, 1141, 1321, 1501]);
  });

  it("keep a rule followed on the frame the player takes control back on", () => {
    const presses = [[90, null, none], [90, 2, [0, 0]], [91, 1, none], [91, 2, [1, 0]]] as unknown as Parameters<typeof decisionsOf>[0]["presses"];
    expect(decisionsOf({ openerEnd: 60, presses }, to).filter(({ rule }) => rule !== null).map(({ frame, rule }) => [frame, rule])).toEqual([[90, 0], [91, 1]]);
  });

  it("are at most twelve of a rule, each for its share", () => {
    const presses = Array.from({ length: 30 }, (_, i) => [100 + 10 * i, 2, [0, 0]]) as unknown as Parameters<typeof decisionsOf>[0]["presses"];
    const kept = decisionsOf({ openerEnd: 60, presses }, to).filter(({ rule }) => rule !== null);
    expect(kept.map(({ weight }) => weight)).toEqual(new Array(12).fill(2.5));
    expect(kept.map(({ frame }) => (frame - 100) / 10)).toEqual([2, 4, 7, 9, 12, 14, 17, 19, 22, 24, 27, 29]);
  });

  it("are none where the fight never leaves its opener", () => {
    expect(decisionsOf({ openerEnd: null, presses: [] }, to)).toEqual([]);
  });
});

describe("the samples of a list's fight", () => {
  const kits = { a: { skills: { strike } }, b: { skills: { strike: doubled } } };
  const sampled = (rules: Rules, seconds: number, cues: readonly PolicyCue[] = [{ staggered: true }]) => {
    const { data, scenario } = fightOf(kits, { durationFrames: seconds * FPS });
    return new RuleFight(data, scenario).rollouts(listOf(rules), scenario, STEADY, 0.3, cues).samples([1]).flat();
  };

  it("say what each button brings, as a share of the whole fight", () => {
    // The list strikes once and never again.
    const samples = sampled({ opener: [mine] }, 52);
    // On frame 1 a's button is still busy with it.
    expect(samples.map(({ frame, press, gain }) => [frame, press?.operator, Number(gain.toFixed(9))])).toEqual([[1, IDS.b, 2], [181, IDS.a, 1], [181, IDS.b, 2]]);
    expect(samples.map(({ recent }) => recent?.map(({ operator }) => operator))).toEqual([[IDS.a], [], []]);
    expect(samples.every(({ cues, rule, weight }) => rule === null && weight === 1 && cues.length === 1 && !cues[0])).toBe(true);
  });

  it("hold the rule that was followed, and press every button but its own", () => {
    const [first, second] = sampled({ opener: [mine], rules: [{ when: { sp: { atLeast: 0 } }, do: mine }] }, 50).filter(({ rule }) => rule === 0);
    expect([first?.hold, first?.press, second?.hold, second?.press]).toEqual([10, undefined, undefined, { operator: IDS.b, cast: "battle" }]);
    expect(first?.gain).toBeLessThan(0);
  });

  it("are none in a fight too short for them", () => {
    expect(sampled({ opener: [mine] }, 40)).toEqual([]);
  });

  it("refuse a cue that counts what the player has pressed", () => {
    expect(() => sampled({ opener: [mine] }, 52, [{ since: { operator: IDS.a, cast: "battle", atLeast: 5 } }])).toThrow("a rollout can't tell the cue since");
  });

  it("know every cue the edits are made of, and leave the fight as it is", () => {
    const { data, scenario, list } = readFight("examples/ink-melt");
    const fight = new RuleFight(data, scenario);
    const cues = rolloutCues(data, scenario.team.map(({ operator }) => operator));
    const samples = fight.rollouts(list, scenario, CASUAL, 0.3, cues).samples([2]).flat();
    expect(samples.length).toBeGreaterThan(200);
    expect(samples.every((sample) => sample.cues.length === cues.length)).toBe(true);
  });
});
