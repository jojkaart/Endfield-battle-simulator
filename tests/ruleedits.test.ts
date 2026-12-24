// The guided search's edits that come of the list and the kits alone, two edits in one, and the acceptance rule (engine
// ruleedits.ts; docs/design/rules.md "The guided rule search").
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { judgeEdit, learnability, listEdits, mergeEdits, pairedGain, plainerBy, plainerEdits, type PolicyRule, type RuleList } from "@efsim/engine";

const data = loadGameData();
const SI = "chr_0036_jsspsi";
const LAEVATAIN = "chr_0016_laevat";

describe("what a search tries of any list", () => {
  const list: RuleList = {
    opener: [],
    rules: [
      { when: { ultimate: LAEVATAIN }, do: { operator: LAEVATAIN, cast: "ultimate" } },
      { when: { ultimate: SI }, do: { operator: SI, cast: "ultimate" } },
      { when: { combo: SI }, do: [{ operator: SI, cast: "battle" }, { operator: SI, cast: "battle" }] },
    ],
  };
  const tried = (kind: string, of = list) => listEdits(data, of).filter((edit) => edit.kind === kind);

  it("spends spare SP by a last rule of each operator's battle skill", () => {
    const last = tried("spare-sp").map(({ list: { rules } }) => rules.slice(list.rules.length));
    expect(last).toEqual([LAEVATAIN, SI].map((operator) => [{ when: { sp: { atLeast: 200 } }, do: { operator, cast: "battle" } }]));
  });

  it("presses a button that changes only for what the press is for: in a sequence the n-th press for its n-th skill", () => {
    const shown = tried("shows").map((edit) => edit.list.rules[2]?.do);
    expect(shown).toEqual([
      [{ operator: SI, cast: "battle", shows: "Battle skill (Artful Intent)" }, { operator: SI, cast: "battle" }],
      [{ operator: SI, cast: "battle" }, { operator: SI, cast: "battle", shows: "Initial Stroke" }],
    ]);
  });

  it("presses two ultimates one after the other once both are ready, whatever else their rules ask, in the first one's place", () => {
    const staggered = { staggered: true };
    const [hers, sis, combo] = list.rules as [PolicyRule, PolicyRule, PolicyRule];
    const rules = [{ ...hers, when: { all: [hers.when, staggered] } }, combo, sis];
    const [ready, sisReady] = [{ ultimate: LAEVATAIN }, { ultimate: SI }];
    expect(tried("together", { ...list, rules }).map((edit) => edit.list.rules)).toEqual([
      [{ when: { all: [ready, sisReady, staggered] }, do: [hers.do, sis.do] }, combo],
      [{ when: { all: [sisReady, ready, staggered] }, do: [sis.do, hers.do] }, combo],
    ]);
    // Not two that are read at different times, nor one operator's two.
    expect(tried("together", { ...list, rules: [hers, { ...sis, set: "s" }], sets: [{ name: "s", when: staggered }] })).toEqual([]);
    expect(tried("together", { ...list, rules: [hers, { ...hers, when: staggered }] })).toEqual([]);
  });
});

describe("the edits that make a list plainer", () => {
  const staggered = { staggered: true };
  const [heat, cryo] = [{ infliction: { element: "heat" } }, { infliction: { element: "cryo" } }];
  const ultimate = { when: { all: [{ ultimate: SI }, staggered, { any: [heat, cryo] }] }, do: { operator: SI, cast: "ultimate" } } as const satisfies PolicyRule;
  const pair = { when: { combo: SI }, do: [{ operator: SI, cast: "combo" }, { operator: SI, cast: "battle", shows: "Initial Stroke" }], set: "s" } as const satisfies PolicyRule;
  const list: RuleList = { opener: [{ operator: SI, cast: "battle" }, { operator: SI, cast: "ultimate" }], rules: [ultimate, pair], sets: [{ name: "s", when: staggered }] };
  const plainer = plainerEdits(data, list);
  const [combo] = pair.do;

  it("take one thing away: the opener or a press of it, a set's condition, a rule, a condition, one of two signs, a press, what the button must show", () => {
    const { sets: _sets, ...noSets } = list;
    const { set: _set, ...always } = pair;
    expect(plainer.map((edit) => edit.list)).toEqual([
      { ...list, opener: [] },
      { ...list, opener: [{ operator: SI, cast: "ultimate" }] },
      { ...list, opener: [{ operator: SI, cast: "battle" }] },
      { ...noSets, rules: [ultimate, always] },
      { ...list, rules: [pair] },
      { ...list, rules: [{ ...ultimate, when: { all: [{ ultimate: SI }, { any: [heat, cryo] }] } }, pair] },
      { ...list, rules: [{ ...ultimate, when: { all: [{ ultimate: SI }, staggered] } }, pair] },
      { ...list, rules: [{ ...ultimate, when: { all: [{ ultimate: SI }, staggered, cryo] } }, pair] },
      { ...list, rules: [{ ...ultimate, when: { all: [{ ultimate: SI }, staggered, heat] } }, pair] },
      { ...list, rules: [ultimate] },
      { ...list, rules: [ultimate, { ...pair, do: [combo] }] },
      { ...list, rules: [ultimate, { ...pair, do: [combo, { operator: SI, cast: "battle" }] }] },
    ]);
  });

  it("each ask less of a player, and leave out what only says that the button is ready", () => {
    for (const { list: edited } of plainer) expect(learnability(edited).complexity).toBeLessThan(learnability(list).complexity);
    expect(plainer.map((edit) => edit.text).filter((text) => /ultimate is ready|combo lights up/.test(text))).toEqual([]);
  });

  it("leave a list its last rule", () => {
    expect(plainerEdits(data, { opener: [], rules: [{ when: { ultimate: SI }, do: { operator: SI, cast: "ultimate" } }] })).toEqual([]);
  });
});

describe("two edits together", () => {
  const base: RuleList = {
    opener: [],
    rules: [
      { when: { ultimate: SI }, do: { operator: SI, cast: "ultimate" } },
      { when: { combo: SI }, do: { operator: SI, cast: "combo" } },
      { when: { sp: { atLeast: 100 } }, do: { operator: SI, cast: "battle" } },
    ],
  };
  const hold: RuleList = { ...base, rules: base.rules.map((r, i) => (i === 0 ? { ...r, when: { all: [r.when, { staggered: true }] } } : r)) };
  const shows: RuleList = { ...base, rules: base.rules.map((r, i) => (i === 2 ? { ...r, do: { operator: SI, cast: "battle" as const, shows: "x" } } : r)) };
  it("merges in-place edits of different rules, and nothing else", () => {
    const m = mergeEdits(base, hold, shows);
    expect(m?.rules[0]).toEqual(hold.rules[0]);
    expect(m?.rules[1]).toEqual(base.rules[1]);
    expect(m?.rules[2]).toEqual(shows.rules[2]);
    expect(mergeEdits(base, hold, hold)).toBeNull();
    expect(mergeEdits(base, hold, base)).toBeNull();
  });

  it("merges rules taken out and put in with what became of the others", () => {
    const [first, second, third] = base.rules as [PolicyRule, PolicyRule, PolicyRule];
    const more: PolicyRule = { when: { staggered: true }, do: { operator: SI, cast: "battle" } };
    const without: RuleList = { ...base, rules: [first, third] };
    const last: RuleList = { ...base, rules: [...base.rules, more] };
    const between: RuleList = { ...base, rules: [first, more, second, third] };
    expect(mergeEdits(base, hold, without)?.rules).toEqual([hold.rules[0], third]);
    expect(mergeEdits(base, last, without)?.rules).toEqual([first, third, more]);
    expect(mergeEdits(base, between, last)?.rules).toEqual([first, more, second, third, more]);
    // The same place, or a rule one changes and the other takes out.
    expect(mergeEdits(base, between, without)).toBeNull();
    expect(mergeEdits(base, shows, { ...base, rules: [first, second] })).toBeNull();
    // Every rule taken out between them.
    expect(mergeEdits({ ...base, rules: [first, second] }, { ...base, rules: [first] }, { ...base, rules: [second] })).toBeNull();
  });

  it("merges a change of the opener, the filler or the sets with one of the rules, not two of the same", () => {
    const opened: RuleList = { ...base, opener: [{ operator: SI, cast: "battle" }] };
    const sets = [{ name: "s", when: { staggered: true } }];
    expect(mergeEdits(base, opened, hold)).toEqual({ ...hold, opener: opened.opener });
    expect(mergeEdits(base, hold, { ...base, filler: "dive" })).toEqual({ ...hold, filler: "dive" });
    expect(mergeEdits({ ...base, sets }, { ...hold, sets }, base)).toEqual(hold);
    expect(mergeEdits(base, opened, { ...base, opener: [{ operator: SI, cast: "combo" }] })).toBeNull();
  });
});

describe("the acceptance rule", () => {
  const base = [100, 102, 98, 101, 99, 100, 103, 97, 100, 101];
  it("keeps a gain beyond twice its standard error that holds on the fresh seeds", () => {
    const better = base.map((x, i) => x * 1.03 + (i % 2 ? 0.3 : -0.3));
    const j = judgeEdit(base, better, 4);
    expect(j.gain).toBeCloseTo(0.03, 2);
    expect(j.pass).toBe(true);
  });
  it("refuses noise, a gain under 0.2%, and a gain only on the screening seeds", () => {
    const noisy = base.map((x, i) => x + (i % 2 ? 3 : -2.6));
    expect(judgeEdit(base, noisy, 4).pass).toBe(false);
    const tiny = base.map((x) => x * 1.001);
    expect(judgeEdit(base, tiny, 4).pass).toBe(false);
    const lucky = base.map((x, i) => (i < 4 ? x * 1.2 : x * 0.999));
    const j = judgeEdit(base, lucky, 4);
    expect(j.freshGain).toBeLessThan(0);
    expect(j.pass).toBe(false);
    expect(pairedGain(base, base).gain).toBe(0);
  });

  it("keeps a plainer list that loses less than its credit, and no harder one that gains less than its price", () => {
    const loses = base.map((x) => x * 0.995);
    expect(judgeEdit(base, loses, 4, 0.01)).toMatchObject({ pass: true, worth: expect.closeTo(0.005, 6) as number });
    expect(judgeEdit(base, loses, 4, 0.004).pass).toBe(false);
    expect(judgeEdit(base, base, 4, 0.002).pass).toBe(true);
    expect(judgeEdit(base, base, 4).pass).toBe(false);
    const gains = base.map((x) => x * 1.01);
    expect([-0.006, -0.012].map((credit) => judgeEdit(base, gains, 4, credit).pass)).toEqual([true, false]);
    // On the seeds it wasn't picked on, with the credit too.
    const lucky = base.map((x, i) => (i < 4 ? x * 1.2 : x * 0.97));
    expect(judgeEdit(base, lucky, 4, 0.02).pass).toBe(false);
  });

  it("credits a point of complexity saved with 0.2%", () => {
    const rule = (cue: PolicyRule["when"]): RuleList => ({ opener: [], rules: [{ when: cue, do: { operator: SI, cast: "ultimate" } }] });
    const [plain, guarded] = [rule({ ultimate: SI }), rule({ all: [{ ultimate: SI }, { staggered: true }] })];
    expect(plainerBy(guarded, plain)).toBeCloseTo(0.006, 9);
    expect(plainerBy(plain, guarded)).toBeCloseTo(-0.006, 9);
  });
});
