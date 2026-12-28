// efsim slot, who fits a slot of a team (cli slot.ts; docs/design/rules.md "Who fits this slot"): a list for another in
// the slot, the fight with them there, the roster, and what is said of a gap. A whole run: tests/slot-run.test.ts.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { resolveRuleList, type PolicyCue, type PolicyRule, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import * as guided from "../packages/cli/src/guided.ts";
import { readRuleList } from "../packages/cli/src/rules.ts";
import { readPlayer } from "../packages/cli/src/player.ts";
import { readScenario } from "../packages/cli/src/simulate.ts";
import { carried, inSlot, marginFor, notConfirmed, notPlayedLines, readRoster, verdictLines, type Owned } from "../packages/cli/src/slot.ts";

const { keptList } = guided;
type GuidedResult = guided.GuidedResult;

// Built here, where no time limit of a test counts it.
builtCore();
const data = loadGameData();
const ROOT = new URL("..", import.meta.url).pathname;
const ROSTER = join(ROOT, "examples/roster.json");
const id = (name: string) => operatorId(data, name);

describe("a list for another in the slot", () => {
  /** Its operators' ids are of no game data. */
  const list = (rules: PolicyRule[], more: Partial<RuleList> = {}) => ({ opener: [], rules, ...more }) as RuleList as ResolvedRuleList;
  /** Every button the two others have, so that nothing is missing. */
  const rest: PolicyRule[] = [
    { when: { ultimate: "new" }, do: { operator: "new", cast: "ultimate" } },
    { when: { combo: "new" }, do: { operator: "new", cast: "combo" } },
    { when: { combo: "mate" }, do: { operator: "mate", cast: "combo" } },
  ];
  const press = { operator: "mate", cast: "battle" } as const;
  /** What a rule of the mate's asks for once another is in the slot. */
  const asks = (when: PolicyCue, to: string | null = "new") => carried(list([{ when, do: press }, ...rest]), ["mate"], "old", to).rules[0]?.when;

  it("the presses are the newcomer's, and so are the conditions on a button, a gauge or a timer", () => {
    const rule: PolicyRule = { when: { all: [{ energy: { operator: "old", below: 75 } }, { since: { operator: "old", cast: "battle", atLeast: 5 } }, { comboCooldown: "old" }, { ultimate: "old" }, { combo: "old" }] }, do: [{ operator: "old", cast: "battle" }, { operator: "mate", cast: "combo" }] };
    const { opener, rules } = carried(list([rule, ...rest], { opener: [{ operator: "old", cast: "ultimate" }] }), ["mate", "new"], "old", "new");
    expect(rules[0]).toEqual({ when: { all: [{ energy: { operator: "new", below: 75 } }, { since: { operator: "new", cast: "battle", atLeast: 5 } }, { comboCooldown: "new" }, { ultimate: "new" }, { combo: "new" }] }, do: [{ operator: "new", cast: "battle" }, { operator: "mate", cast: "combo" }] });
    expect(opener).toEqual([{ operator: "new", cast: "ultimate" }]);
  });

  it("a state or a stack of the old one's is crossed out, and the press stays", () => {
    const state = { buff: { operator: "old", buff: "stance" } };
    const sp = { sp: { atLeast: 100 } };
    expect(asks({ all: [state, sp] })).toEqual(sp);
    expect(asks({ all: [{ not: state }, sp, { staggered: true }] })).toEqual({ all: [sp, { staggered: true }] });
    expect(asks({ any: [{ stacks: { operator: "old", stack: "arrows", atLeast: 1 } }, { all: [state, sp] }] })).toEqual(sp);
    // Nothing is left to wait for but the button.
    expect(asks(state)).toEqual({ sp: { atLeast: 100 } });
    expect(asks({ buff: { operator: "mate", buff: "stance" } })).toEqual({ buff: { operator: "mate", buff: "stance" } });
    const ultimate = carried(list([{ when: { not: state }, do: { operator: "mate", cast: "ultimate" } }, ...rest]), ["mate"], "old", "new");
    expect(ultimate.rules[0]?.when).toEqual({ ultimate: "mate" });
  });

  it("what the old one's button shows isn't asked of the newcomer's", () => {
    const shown = carried(list([{ when: { combo: "old" }, do: { operator: "old", cast: "battle", shows: "EX" } }, { when: { combo: "mate" }, do: { ...press, shows: "EX" } }, ...rest]), ["mate", "new"], "old", "new");
    expect(shown.rules[0]?.do).toEqual([{ operator: "new", cast: "battle" }]);
    expect(shown.rules[1]?.do).toEqual([{ ...press, shows: "EX" }]);
  });

  it("with nobody there the old one's presses are gone, and whatever was asked of them", () => {
    const its = carried(list([{ when: { ultimate: "old" }, do: { operator: "old", cast: "ultimate" } }, { when: { all: [{ ultimate: "old" }, { staggered: true }] }, do: [{ operator: "old", cast: "ultimate" }, press] }, rest[2] as PolicyRule]), ["mate"], "old", null);
    expect(its.rules).toEqual([{ when: { staggered: true }, do: [press] }, { ...rest[2], do: [rest[2]?.do] }]);
  });

  it("a set whose condition is crossed out is always read", () => {
    const sets = [{ name: "in stance", when: { buff: { operator: "old", buff: "stance" } } }, { name: "ready", when: { ultimate: "old" } }];
    expect(carried(list(rest, { sets }), ["mate", "new"], "old", "new").sets).toEqual([{ name: "in stance", when: { sp: { atLeast: 0 } } }, { name: "ready", when: { ultimate: "new" } }]);
  });

  it("the ultimate and each combo of the team are added where no rule presses them, and to the one who stays too", () => {
    const [ultimate, own, mates] = rest as [PolicyRule, PolicyRule, PolicyRule];
    const filler: PolicyRule = { when: { sp: { atLeast: 100 } }, do: press };
    const bare = list([{ when: { ultimate: "mate" }, do: { operator: "mate", cast: "ultimate" } }, filler]);
    expect(carried(bare, ["mate", "new"], "new", "new").rules.slice(1)).toEqual([ultimate, mates, own, { ...filler, do: [press] }]);
    expect(carried(bare, ["mate"], "new", null).rules.slice(1)).toEqual([mates, { ...filler, do: [press] }]);
  });

  it("who stays keeps what only they have", () => {
    const own = list([{ when: { buff: { operator: "new", buff: "stance" } }, do: { operator: "new", cast: "battle", shows: "EX" } }, ...rest]);
    expect(carried(own, ["mate", "new"], "new", "new").rules[0]).toEqual({ ...own.rules[0], do: [own.rules[0]?.do] });
  });

  it("the battle skill in the other ways, in place of how the list has it", () => {
    const whole = list([...rest, { when: { sp: { atLeast: 100 } }, do: press }, { when: { combo: "old" }, do: { operator: "old", cast: "battle" } }]);
    const battles = (way: Parameters<typeof carried>[4]) => carried(whole, ["mate", "new"], "old", "new", way).rules.slice(3).map(({ when, do: steps }) => [when, [steps].flat()[0]?.operator]);
    const mates = [{ sp: { atLeast: 100 } }, "mate"];
    expect(battles("as the list has it")).toEqual([mates, [{ combo: "new" }, "new"]]);
    expect(battles("never")).toEqual([mates]);
    expect(battles("at 200 SP")).toEqual([mates, [{ sp: { atLeast: 200 } }, "new"]]);
    expect(battles("once in 20 s")).toEqual([[{ since: { operator: "new", cast: "battle", atLeast: 20 } }, "new"], mates]);
  });

  it("every example list is one for anybody of the roster in any slot", () => {
    const roster = [...readRoster(data, ROSTER).keys()];
    for (const name of ["ink-melt", "si-mimino-rossi-akekuri", "typhoeus-arcane-liino-kay"]) {
      const team = readScenario(join(ROOT, `examples/${name}.scenario.json`)).team.map(({ operator }) => operator);
      const written = resolveRuleList(data, team, readRuleList(join(ROOT, `examples/${name}.rules.json`)));
      for (const from of team) {
        const others = team.filter((one) => one !== from);
        for (const to of [null, ...roster.filter((one) => !others.includes(one))]) {
          const now = to === null ? others : [...others, to];
          // It throws for an operator, a state or a button the team hasn't.
          expect(resolveRuleList(data, now, carried(written, now, from, to)).rules.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("the fight with another in the slot", () => {
  const fight = {
    ...readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json")),
    startEnergy: { [id("Si")]: 30, [id("Mimino")]: "full" as const },
    startStacks: { [id("Si")]: { a: 1 }, [id("Mimino")]: { b: 2 } },
    comboPriority: [id("Mimino"), id("Si")],
    enemyActions: [{ kind: "attack", target: id("Mimino") }] as unknown as NonNullable<TimelineScenario["enemyActions"]>,
  };
  const { build } = readRoster(data, ROSTER).get(id("Gilberta")) as { build: TimelineScenario["team"][number] };

  it("the newcomer has the place, the start energy, the combo priority and the enemy's attention, not the stacks", () => {
    const now = inSlot(fight, id("Mimino"), build);
    expect(now.team.map(({ operator }) => operator)).toEqual(["Si", "Gilberta", "Rossi", "Akekuri"].map(id));
    expect(now.team[1]).toEqual(build);
    expect(now.startEnergy).toEqual({ [id("Si")]: 30, [id("Gilberta")]: "full" });
    expect(now.startStacks).toEqual({ [id("Si")]: { a: 1 } });
    expect(now.comboPriority).toEqual([id("Gilberta"), id("Si")]);
    expect(now.enemyActions).toMatchObject([{ target: id("Gilberta") }]);
    expect(now.controlled).toBe(id("Si"));
  });

  it("the control goes to who takes the controlled one's place, or to the first who is left", () => {
    expect(inSlot({ ...fight, controlled: id("Mimino") }, id("Mimino"), build).controlled).toBe(id("Gilberta"));
    const empty = inSlot({ ...fight, controlled: id("Mimino") }, id("Mimino"), null);
    expect([empty.controlled, empty.team.length, empty.startEnergy]).toEqual([id("Si"), 3, { [id("Si")]: 30 }]);
  });

  it("the operator's own build back in the slot is the fight as it was", () => {
    expect(inSlot(fight, id("Mimino"), fight.team[1] as typeof build)).toEqual({ ...fight, controlled: id("Si") });
  });
});

describe("the roster", () => {
  const roster = readRoster(data, ROSTER);

  it("has everyone the owner has, and none of those they haven't", () => {
    // A new operator fails this: ask the owner whether they have them, then add an entry to the roster or the name here.
    const lacking = ["Argent Flow", "Camille", "Mi Fu", "Tangtang", "Yvonne", "Zhuang Fangyi"];
    const names = [...roster.keys()].map((one) => data.operators[one]?.name);
    expect(names.filter((name) => lacking.includes(name ?? ""))).toEqual([]);
    const all = new Set(Object.keys(data.kits.operators).map((one) => data.operators[one]?.name ?? one));
    expect([...all].filter((name) => !lacking.includes(name) && !names.includes(name))).toEqual([]);
  });

  it("at the owner's potentials, level 90, four pieces of gear", () => {
    for (const [one, { build }] of roster) {
      const { name, rarity } = data.operators[one] as { name: string; rarity: number };
      expect([name, build.potential]).toEqual([name, ({ Gilberta: 2, Endministrator: 4 } as Record<string, number>)[name] ?? (rarity === 6 ? 0 : 5)]);
      expect([name, build.level, build.gear.length, build.weapon !== null]).toEqual([name, 90, 4, true]);
      for (const piece of build.gear) expect(data.gear[piece.id], `${name}: ${piece.id}`).toBeDefined();
    }
  });

  it("each with a weapon of the owner's, at its dupes: a 5★ one has them all, a 6★ one those of owned-weapons.json", () => {
    const { dupes } = JSON.parse(readFileSync(join(ROOT, "examples/owned-weapons.json"), "utf8")) as { dupes: Readonly<Record<string, number>> };
    expect(Object.keys(dupes).filter((weapon) => data.weapons[weapon]?.rarity !== 6)).toEqual([]);
    for (const [operator, { build, confirmed }] of roster) {
      const name = data.operators[operator]?.name as string;
      const { id: weapon, skillLevels } = build.weapon as { id: string; skillLevels: readonly number[] };
      const { rarity } = data.weapons[weapon] as { rarity: number };
      // The owner's list has no 4★ one: only who they said wears one.
      if (rarity < 5) expect([name, confirmed?.weapon]).toEqual([name, expect.any(String)]);
      else expect([name, skillLevels]).toEqual([name, [9, 9, rarity === 5 ? 9 : 4 + (dupes[weapon] ?? NaN)]]);
    }
  });

  it("no weapon is another's too: there is one of each, and two of any team wear their own", () => {
    const wearers = new Map<string, string[]>();
    for (const [operator, { build }] of roster) wearers.set(build.weapon?.id ?? "", [...(wearers.get(build.weapon?.id ?? "") ?? []), data.operators[operator]?.name ?? ""]);
    expect([...wearers].filter(([, names]) => names.length > 1)).toEqual([]);
  });

  it("says which weapons and gear the owner named, and which doc has it", () => {
    const named = (part: "weapon" | "gear") => [...roster].flatMap(([one, { confirmed }]) => (confirmed?.[part] === undefined ? [] : [data.operators[one]?.name])).sort();
    // To add one: the owner said so, and a doc has the day.
    expect(named("gear")).toEqual(["Akekuri", "Arcane", "Endministrator", "Estella", "Gilberta", "Mimino", "Rossi", "Si"]);
    expect(named("weapon")).toEqual(["Akekuri", "Arcane", "Endministrator", "Estella", "Gilberta", "Kay", "Laevatain", "Last Rite", "Liino", "Mimino", "Rossi", "Si", "Typhoeus"]);
    for (const [one, { confirmed }] of roster) {
      for (const said of Object.values(confirmed ?? {})) {
        const [day, doc] = said.split(", ") as [string, string];
        expect(day).toMatch(/^2026-\d\d-\d\d$/);
        expect(readFileSync(join(ROOT, doc), "utf8"), `${doc} on ${data.operators[one]?.name}`).toContain(data.operators[one]?.name);
      }
    }
  });

  it("says whom the owner doesn't play: the male operators", () => {
    expect([...roster].flatMap(([one, { notPlayed }]) => (notPlayed === undefined ? [] : [data.operators[one]?.name])).sort()).toEqual(["Alesh", "Antal", "Catcher", "Da Pan", "Lifeng", "Pogranichnik", "Wulfgard"]);
    const some = new Map(["Alesh", "Si", "Wulfgard"].map((name) => [id(name), roster.get(id(name)) as Owned]));
    expect(notPlayedLines(data, some)).toEqual(["Left out (2026-12-28, the owner plays no male operators): Alesh, Wulfgard. --with <operator> asks for one."]);
  });

  it("tells what of a build isn't the owner's", () => {
    const builds = ["Ardelia", "Si", "Kay", "Perlica"].map((name) => ({ name, own: roster.get(id(name)) as Owned }));
    expect(notConfirmed(builds)).toEqual(["weapon and gear not confirmed by the owner: Ardelia, Perlica", "gear not confirmed by the owner: Kay"]);
  });

  it("an entry gives a file or a build, a build that is one", () => {
    const dir = mkdtempSync(join(tmpdir(), "roster-"));
    const read = (entry: object) => () => {
      writeFileSync(join(dir, "r.json"), JSON.stringify({ Si: entry }));
      return readRoster(data, join(dir, "r.json"));
    };
    expect(read({})).toThrow(/Si: give "from"/);
    expect(read({ build: { operator: id("Si") } })).toThrow(/Si: .*level/);
    expect(read({ from: "nowhere.scenario.json" })).toThrow(/Si: there is no file .*nowhere/);
    expect(read({ from: join(ROOT, "examples/ink-melt.scenario.json"), notPlayed: "no" })).toThrow(/Si: "notPlayed" is the day and why/);
    expect(read({ from: join(ROOT, "examples/ink-melt.scenario.json") })().get(id("Si"))?.build.operator).toBe(id("Si"));
    expect(read({ from: join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json") })).toThrow(/Si isn't an operator/);
    rmSync(dir, { recursive: true });
  });
});

describe("what is said of the gaps", () => {
  it("ahead and behind only beyond the margin, and everyone who could be the best", () => {
    const rows = [["Old", 100], ["A", 110], ["B", 106], ["C", 104], ["D", 94]] as const;
    const said = (margin: number) => verdictLines(rows.map(([label, dps]) => ({ label, dps: [dps - 10, dps + 10] })), margin).slice(0, -1);
    expect(said(0.05)).toEqual(["Ahead of Old: A +10.0%, B +6.0%.", "Can't tell from Old: C +4.0%.", "Behind Old: D −6.0%.", "Best: A; can't tell from B."]);
    expect(said(0.08)).toEqual(["Ahead of Old: A +10.0%.", "Can't tell from Old: B +6.0%, C +4.0%, D −6.0%.", "Best: A; can't tell from B, C."]);
  });

  it("the casual player's searches end closer together than those of any other, of whom none but the fast one was measured", () => {
    // As the command reads --player.
    expect(["casual", "tight", undefined, "logs"].map((player) => marginFor(readPlayer(player)))).toEqual([0.05, 0.1, 0.1, 0.1]);
  });
});

describe("the list to go on with after a search", () => {
  const result = (verify: boolean | null, checks: boolean | null) => ({ start: { list: "input" }, given: "guarded", final: { list: "found" }, unfired: [], verify: verify === null ? null : { confirmed: verify }, checks: checks === null ? null : { pass: checks } }) as unknown as GuidedResult;
  it("is what it found, but what that was held against where the gain isn't confirmed or the example checks fail", () => {
    expect(keptList(result(true, true))).toBe("found");
    expect(keptList(result(null, null))).toBe("found");
    expect(keptList(result(false, true))).toBe("guarded");
    expect(keptList(result(true, false))).toBe("guarded");
  });
});
