// The guided search's edits that come of the list and the kits alone, two edits in one, and the acceptance rule (engine
// ruleedits.ts; docs/design/rules.md "The guided rule search").
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { judgeEdit, listEdits, mergeEdits, pairedGain, pairEdits, type RuleList } from "@efsim/engine";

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

  it("presses two ultimates together in place of every rule that presses one of them alone", () => {
    const press = (operator: string) => ({ operator, cast: "ultimate" as const });
    const calm = { not: { staggered: true } } as const;
    const [laevatains, sis, combo] = list.rules as [RuleList["rules"][number], RuleList["rules"][number], RuleList["rules"][number]];
    const guarded = { when: { all: [{ ultimate: SI }, calm] }, do: press(SI) };
    const pairs = pairEdits(data, { ...list, rules: [combo, laevatains, guarded, sis] });
    expect(pairs.map((edit) => edit.list.rules)).toEqual([
      [combo, { when: { all: [{ ultimate: LAEVATAIN }, { ultimate: SI }, calm] }, do: [press(LAEVATAIN), press(SI)] }],
      [combo, { when: { all: [{ ultimate: SI }, { ultimate: LAEVATAIN }] }, do: [press(SI), press(LAEVATAIN)] }],
    ]);
    expect(pairEdits(data, { ...list, rules: [{ ...laevatains, set: "opening" }, sis], sets: [{ name: "opening", when: calm }] })).toEqual([]);
  });

  it("presses a button that changes only for what the press is for: in a sequence the n-th press for its n-th skill", () => {
    const shown = tried("shows").map((edit) => edit.list.rules[2]?.do);
    expect(shown).toEqual([
      [{ operator: SI, cast: "battle", shows: "Battle skill (Artful Intent)" }, { operator: SI, cast: "battle" }],
      [{ operator: SI, cast: "battle" }, { operator: SI, cast: "battle", shows: "Initial Stroke" }],
    ]);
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
    expect(mergeEdits(base, hold, { ...base, rules: [...base.rules, base.rules[0] as RuleList["rules"][number]] })).toBeNull();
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
});
