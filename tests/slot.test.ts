// efsim slot, who fits a slot of a team (cli slot.ts; docs/design/rules.md "Who fits this slot"): a list for another in
// the slot, the fight with them there, the roster, what is said of a gap, and which lists the searches begin with. The
// searches themselves are stood in for here: tests/rule-searches.test.ts has those.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { PLAYER_PROFILES, resolveRuleList, type CutUltimate, type PlayerProfile, type PolicyCue, type PolicyRule, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import slotCommand from "../packages/cli/src/commands/slot.ts";
import * as guided from "../packages/cli/src/guided.ts";
import * as ruleruns from "../packages/cli/src/ruleruns.ts";
import { readRuleList } from "../packages/cli/src/rules.ts";
import { readPlayer } from "../packages/cli/src/player.ts";
import { codeProvenance } from "../packages/cli/src/provenance.ts";
import { readScenario } from "../packages/cli/src/simulate.ts";
import { carried, inSlot, marginFor, notConfirmed, notPlayedLines, readRoster, slotTable, verdictLines, type Owned, type SlotQuestion } from "../packages/cli/src/slot.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

// guidedSearch and exampleChecks are stood in for on their modules (vi.spyOn, restored after each test), never by vi.mock:
// the files of a worker share the modules (vitest.config.ts: isolate false), and one an earlier file loaded no mock
// replaces, so the real searches ran.
const { COMPARE_SEED, keptList } = guided;
const { SearchRuns, exampleChecks: theChecks } = ruleruns;
type SearchRuns = ruleruns.SearchRuns;
type ListRun = ruleruns.ListRun;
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

  it("with the owner's dupes: a 5★ weapon has them all, a 6★ one none but for three", () => {
    // Estella's is only on the page of her team, as the owner's of 2026-11-14.
    const one = ["Rossi", "Akekuri", "Estella"];
    for (const [operator, { build }] of roster) {
      const name = data.operators[operator]?.name as string;
      const { rarity } = data.weapons[build.weapon?.id as string] as { rarity: number };
      if (rarity >= 5) expect([name, build.weapon?.skillLevels]).toEqual([name, [9, 9, rarity === 5 ? 9 : one.includes(name) ? 5 : 4]]);
    }
  });

  it("says which weapons and gear the owner named, and which doc has it", () => {
    const named = (part: "weapon" | "gear") => [...roster].flatMap(([one, { confirmed }]) => (confirmed?.[part] === undefined ? [] : [data.operators[one]?.name])).sort();
    // To add one: the owner said so, and a doc has the day.
    expect(named("gear")).toEqual(["Akekuri", "Arcane", "Endministrator", "Estella", "Gilberta", "Mimino", "Rossi", "Si"]);
    expect(named("weapon")).toEqual(["Akekuri", "Arcane", "Endministrator", "Estella", "Gilberta", "Kay", "Last Rite", "Mimino", "Rossi", "Si"]);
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
    const builds = ["Typhoeus", "Si", "Kay", "Liino"].map((name) => ({ name, own: roster.get(id(name)) as Owned }));
    expect(notConfirmed(builds)).toEqual(["weapon and gear not confirmed by the owner: Typhoeus, Liino", "gear not confirmed by the owner: Kay"]);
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

describe("the run", () => {
  const scenario = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"));
  const question: SlotQuestion = {
    scenario,
    second: readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri-zero.scenario.json")),
    list: fixedRules("akekuri-precise"),
    lists: [],
    slot: id("Mimino"),
    candidates: [id("Perlica")],
    roster: readRoster(data, ROSTER),
    seconds: 5,
  };
  /** Each search's team, the list it began with and how it was asked. */
  let begun: { team: string; list: string; controlled: string | undefined; options: Parameters<typeof guided.guidedSearch>[3] }[] = [];
  /** What a search finds, from its start, its team and which search of the team's it is; nothing said, its start. */
  const search = (finds: (list: RuleList, team: string[], nth: number) => RuleList = (list) => list, confirmed = true, guards = (list: RuleList) => list) =>
    vi.spyOn(guided, "guidedSearch").mockImplementation((_data, fight, list, options) => {
      const team = fight.team.map(({ operator }) => operator);
      const given = resolveRuleList(data, team, guards(list));
      begun.push({ team: team.join(), list: JSON.stringify(list.rules), controlled: fight.controlled, options });
      return { given, final: { list: resolveRuleList(data, team, finds(list, team, begun.filter((one) => one.team === team.join()).length)) }, unfired: [], verify: { confirmed } } as unknown as GuidedResult;
    });
  const ruleLess = (list: RuleList): RuleList => ({ ...list, rules: list.rules.slice(0, -1) });
  /** One rule, and little damage. */
  const weak: RuleList = { opener: [], rules: [{ when: { sp: { atLeast: 300 } }, do: { operator: "Rossi", cast: "battle" } }] };
  const own = scenario.team.map(({ operator }) => operator);
  /** A list for the team as it is, for another. */
  const forTeam = (list: RuleList, team: string[]) => carried(resolveRuleList(data, own, list), team, id("Mimino"), team.find((one) => !["Si", "Rossi", "Akekuri"].map(id).includes(one)) ?? null);
  const inFolder = (run: (out: string) => void) => {
    const out = mkdtempSync(join(tmpdir(), "slot-"));
    run(out);
    rmSync(out, { recursive: true });
  };
  /** The lists of a finished run, by whose they are and which. */
  const listIn = (out: string, file: string) => readRuleList(join(out, `${file}.rules.json`));
  const isWeak = (list: RuleList) => JSON.stringify(list.rules).includes('{"sp":{"atLeast":300}}');
  /** The example checks, fights of 300 s, find a cut where this says so. */
  const checks = (fails: (list: RuleList, second: boolean, player: PlayerProfile | undefined) => boolean) =>
    vi.spyOn(ruleruns, "exampleChecks").mockImplementation((_data, _given, second, list, player) => (fails(list, second !== undefined, player) ? [[{} as CutUltimate]] : [[]]));
  /** What a seed deals beside a team with whoever is named, in their teams' thousands; the empty slot 0.8. Another list deals something else (its length), or the slot takes it for the same. */
  const deals = (share: Readonly<Record<string, number>>) =>
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation((fight, list, seeds, first = 1) => {
      const [own = 0.8] = fight.team.flatMap(({ operator }) => share[data.operators[operator]?.name ?? ""] ?? []);
      return Array.from({ length: seeds }, (_, i) => ({ dps: own * (1000 + list.rules.length + JSON.stringify(list.rules).length / 1e6 + (first + i) / 1000), fired: list.rules.map(() => 1), cuts: [] }) as unknown as ListRun);
    });
  beforeEach(() => {
    begun = [];
    checks(() => false);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("each of them is searched four times, the last a walk from its best list, the others never from one a search began or ended with: once less, where there is no other", () => {
    search();
    inFolder((out) => {
      const text = slotTable(data, question, out);
      expect(begun.map(({ team, options }) => `${team.split(",").length}${options?.walk ? " walk" : ""}`)).toEqual(["4", "4", "3", "4", "4", "4", "4", "3", "4 walk", "4 walk", "3 walk"]);
      expect(new Set(begun.slice(0, 8).map(({ team, list }) => team + list)).size).toBe(8);
      expect(["1", "2", "3", "4"].map((nth) => /found from (.*?)[,;]/.exec(readFileSync(join(out, `mimino.${nth}.rules.json`), "utf8"))?.[1])).toEqual(["the given list", expect.stringMatching(/list$/), "a simple list", "Mimino's list"]);
      expect(text).not.toContain("Searched twice");
      expect(text).toMatch(/^Who fits Mimino's slot, beside Si, Rossi, Akekuri\?/);
      expect(text).toContain("  Perlica: the Typhoeus team's build");
      for (const who of ["mimino", "perlica", "empty-slot"]) expect(readdirSync(out)).toEqual(expect.arrayContaining([`${who}.rules.json`, `${who}.scenario.json`, `${who}-zero.scenario.json`]));
      const team = readScenario(join(out, "perlica-zero.scenario.json")).team.map(({ operator }) => operator);
      expect(team).toEqual(["Si", "Perlica", "Rossi", "Akekuri"].map(id));
      expect(resolveRuleList(data, team, readRuleList(join(out, "perlica.rules.json"))).rules.length).toBeGreaterThan(5);
    });
  });

  it("whoever is far behind the one whose slot it is after two searches gets no more, however far ahead another is; the table says who", () => {
    search();
    deals({ Perlica: 100, Mimino: 1, Gilberta: 0.95 });
    inFolder((out) => {
      const text = slotTable(data, { ...question, candidates: [id("Perlica"), id("Gilberta")] }, out);
      expect(readdirSync(out).flatMap((file) => /^(.*)\.4\.rules/.exec(file)?.[1] ?? [])).toEqual(["gilberta", "mimino", "perlica"]);
      expect(text).toContain("\nSearched twice, not four times, for being over 10% behind Mimino by then: empty slot.\n");
    });
  });

  // Round 153: Si was 15.3% behind in Arcane's slot, and 7.4% after a search from the simple lists.
  it("names those 10 to 20% behind and how to ask; a wider reach goes on in the finished folder with those alone, to the table it has from the start", () => {
    search(ruleLess);
    deals({ Perlica: 0.85, Mimino: 1, Gilberta: 0.95, Liino: 0.75 });
    const asked = { ...question, candidates: ["Perlica", "Gilberta", "Liino"].map(id) };
    const without = (text: string, out: string) => text.replaceAll(out, "").replace(/^\d+ of \d+ lists are.*\n/m, "").replace(/^The searches took.*$/m, "");
    inFolder((out) => {
      const narrow = slotTable(data, asked, out);
      expect(narrow).toContain("\nNo more than 20% behind, and maybe only for want of the other two searches: Perlica. The same command with --reach 20 makes those alone.\n");
      const searches = begun.length;
      const wide = slotTable(data, asked, out, undefined, 0.2);
      expect(begun.slice(searches).map(({ team, options }) => [team.includes(id("Perlica")), options?.walk])).toEqual([[true, false], [true, true]]);
      expect(wide).toContain("\nSearched twice, not four times, for being over 20% behind Mimino by then: Liino, empty slot.\n");
      expect(wide).not.toContain("--reach");
      begun = [];
      inFolder((fresh) => expect(without(wide, out)).toBe(without(slotTable(data, asked, fresh, undefined, 0.2), fresh)));
    });
  });

  // Round 153: a sweep of 90 minutes had said 233, for it counted the last two searches for everyone.
  it("the minutes left count the last two searches for those close by now, and as many of the rest", () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now * 60_000);
    search();
    const searches = vi.mocked(guided.guidedSearch).getMockImplementation() as typeof guided.guidedSearch;
    vi.mocked(guided.guidedSearch).mockImplementation((...args) => {
      now += args[3]?.walk ? 3 : 1;
      return searches(...args);
    });
    deals({ Perlica: 0.5, Mimino: 1, Gilberta: 0.95 });
    const minutes = (reach?: number) => {
      const said: string[] = [];
      return { said, of: (out: string) => (slotTable(data, { ...question, candidates: ["Perlica", "Gilberta"].map(id) }, out, (line) => said.push(line), reach), said.flatMap((line) => / (\d+) min left$/.exec(line)?.[1] ?? []).map(Number)) };
    };
    inFolder((out) => {
      // Mimino, Perlica, Gilberta, nobody. 3 + 4 searches and Mimino's 4; none of Perlica's; Gilberta's 4 and half of
      // nobody's, who is 20% behind then and has no other start for a second search.
      expect(minutes().of(out)).toEqual([11, 10, 15, 12, 11, 10, 9, 7, 6, 3, 0]);
      // What is there already takes no time.
      expect(minutes(0.6).of(out)).toEqual([7, 6, 3, 0]);
    });
  });

  it("a list that isn't confirmed is no better than its start", () => {
    search(ruleLess, false);
    inFolder((out) => {
      slotTable(data, question, out);
      const found = resolveRuleList(data, own, readRuleList(join(out, "mimino.1.rules.json")));
      expect(JSON.stringify(found.rules)).toBe(begun[0]?.list);
    });
  });

  it("the second search has everyone's lists to begin with, the first only the given ones; the better list is played", () => {
    // Perlica's searches find nothing good, the others' first does. What a list deals is told, not played: the good one
    // 5% more than any other (played, it and a start made of it were within a percent, and rounds turned them round).
    const good = fixedRules("akekuri-casual");
    search((_list, team, nth) => (nth === 1 && !team.includes(id("Perlica")) ? forTeam(good, team) : forTeam(weak, team)));
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation((fight, list, seeds, first = 1) => {
      const goods = JSON.stringify(resolveRuleList(data, own, forTeam(good, own)).rules);
      const text = JSON.stringify(list.rules);
      // Another list deals something else (its length), or the slot takes it for the same.
      const dps = (fight.team.length === 4 && text === goods ? 1050 : 1000) + text.length / 1e4;
      return Array.from({ length: seeds }, (_, i) => ({ dps: dps + (first + i) / 1000, fired: list.rules.map(() => 1), cuts: [] }) as unknown as ListRun);
    });
    const casual = PLAYER_PROFILES.casual;
    const team = scenario.team.map((build) => (build.operator === id("Mimino") ? { ...build, potential: 3 } : build));
    inFolder((out) => {
      const text = slotTable(data, { ...question, scenario: { ...scenario, team }, list: weak, player: casual, seconds: 20 }, out);
      const from = (file: string) => /found from (.*)\."/.exec(readFileSync(join(out, file), "utf8"))?.[1];
      for (const who of ["mimino", "perlica", "empty-slot"]) expect([who, from(`${who}.1.rules.json`)]).toEqual([who, expect.stringMatching(/^the given list/)]);
      for (const who of ["mimino", "perlica"]) expect([who, from(`${who}.2.rules.json`)]).toEqual([who, expect.stringMatching(/^(Mimino|empty slot)'s list/)]);
      for (const { options } of begun) expect(options).toMatchObject({ player: casual, seconds: 20, also: { scenario: { durationFrames: scenario.durationFrames } } });
      expect(begun[1]?.options?.also?.scenario.startEnergy).toBeUndefined();
      const played = resolveRuleList(data, own, readRuleList(join(out, "mimino.rules.json")));
      expect(played.rules).toEqual(resolveRuleList(data, own, forTeam(good, own)).rules);
      // Mimino's second search has the best start but the list the first ended with.
      expect(begun[3]?.team).toBe(own.join());
      expect(begun[3]?.list).not.toBe(JSON.stringify(played.rules));
      expect(text).toContain("player casual");
      // As they are in the team asked about, not as the roster has them.
      expect(readScenario(join(out, "mimino.scenario.json")).team[1]?.potential).toBe(3);
    });
  });

  it("a list that passes the example checks is played before one that deals more and doesn't", () => {
    vi.spyOn(ruleruns, "exampleChecks").mockImplementation(theChecks);
    search((_list, team, nth) => forTeam(nth === 1 ? weak : fixedRules("akekuri-unguarded"), team));
    inFolder((out) => {
      slotTable(data, { ...question, candidates: [], list: fixedRules("akekuri-unguarded") }, out);
      expect(readRuleList(join(out, "mimino.2.rules.json")).rules.length).toBeGreaterThan(8);
      expect(readRuleList(join(out, "mimino.rules.json")).rules.length).toBeLessThan(8);
    });
  });

  it("what a search gave up for a plainer list is played where it deals more, whoever's it is", () => {
    search((_list, team) => forTeam(weak, team));
    inFolder((out) => {
      slotTable(data, question, out);
      for (const who of ["mimino", "perlica", "empty-slot"]) expect([who, isWeak(listIn(out, `${who}.1`)), isWeak(listIn(out, who))]).toEqual([who, true, false]);
    });
  });

  it("a start that cut an ultimate short is played with the guards its search began with", () => {
    /** Any rule that never fires. */
    const guard: PolicyRule = { when: { sp: { atLeast: 299 } }, do: { operator: "Rossi", cast: "battle" } };
    const isGuarded = (list: RuleList) => JSON.stringify(list.rules).includes('{"sp":{"atLeast":299}}');
    search((_list, team) => forTeam(weak, team), true, (list) => ({ ...list, rules: [...list.rules, guard] }));
    checks((list) => !isWeak(list) && !isGuarded(list));
    inFolder((out) => {
      slotTable(data, question, out);
      for (const who of ["mimino", "perlica", "empty-slot"]) expect([who, isWeak(listIn(out, who)), isGuarded(listIn(out, who))]).toEqual([who, false, true]);
    });
  });

  it("which of its lists a row plays is told on seeds that chose no start", () => {
    search((_list, team) => forTeam(weak, team));
    const play = SearchRuns.prototype.play;
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation(function (this: SearchRuns, scenario, list, seeds, first, more) {
      const runs = play.call(this, scenario, list, seeds, first, more);
      return first === COMPARE_SEED && isWeak(list) ? runs.map((run) => ({ ...run, dps: 100 * run.dps + 1e6 })) : runs;
    });
    inFolder((out) => {
      slotTable(data, question, out);
      expect(["mimino", "perlica"].map((who) => isWeak(listIn(out, who)))).toEqual([true, true]);
    });
  });

  it.each([undefined, PLAYER_PROFILES.casual])("a list is passed over that cuts an ultimate short from the other start alone, whether for the player asked about or the tight one; the rows are in order", (cutsFor) => {
    search((_list, team) => forTeam(weak, team));
    // Perlica's good lists, and nobody else's.
    checks((list, second, player) => !isWeak(list) && JSON.stringify(list).includes(id("Perlica")) && second && player === cutsFor);
    inFolder((out) => {
      const text = slotTable(data, { ...question, player: PLAYER_PROFILES.casual }, out);
      expect(["mimino", "perlica", "empty-slot"].map((who) => isWeak(listIn(out, who)))).toEqual([false, true, false]);
      expect([...text.matchAll(/^ ?\d {2}(Mimino|Perlica|empty slot) /gm)].map(([, who]) => who)).toEqual(["Mimino", "empty slot", "Perlica"]);
    });
  });

  it("whoever can't be played has no row, and is named", () => {
    search();
    const lacks = SearchRuns.prototype.lacks;
    vi.spyOn(SearchRuns.prototype, "lacks").mockImplementation(function (this: SearchRuns, fight, list) {
      return fight.team.some(({ operator }) => operator === id("Perlica")) ? ["a thing of hers"] : lacks.call(this, fight, list);
    });
    inFolder((out) => {
      const text = slotTable(data, question, out);
      expect(text).toContain("\nNot played, for the simulator can't play any list of theirs: Perlica.\n");
      expect([...text.matchAll(/^ ?\d {2}(Mimino|Perlica|empty slot) /gm)].map(([, who]) => who)).toEqual(["Mimino", "empty slot"]);
    });
  });

  it("one that was stopped goes on with the lists it has, to the same end, and says whose code found them", () => {
    search(ruleLess);
    inFolder((out) => {
      const [whole, first] = [slotTable(data, question, out), begun];
      expect(whole).not.toContain("earlier run");
      for (const file of ["mimino.2.rules.json", "perlica.2.search.json", "mimino.rules.json"]) rmSync(join(out, file));
      const path = join(out, "perlica.1.search.json");
      writeFileSync(path, JSON.stringify({ ...(JSON.parse(readFileSync(path, "utf8")) as object), code: "code at 1234567" }));
      begun = [];
      const said: string[] = [];
      const again = slotTable(data, question, out, (line) => said.push(line));
      const line = `9 of 12 lists are from an earlier run (${codeProvenance()}, code at 1234567); delete ${out} to search again.`;
      expect(said[0]).toBe(line);
      expect(again.split("\n")).toContain(line);
      expect(again.replace(`${line}\n`, "")).toBe(whole);
      expect(begun).toEqual(first.slice(3, 5));
      expect(() => slotTable(data, { ...question, player: PLAYER_PROFILES.casual }, out)).toThrow(/another question/);
    });
  });

  it("with other luck its searches and all it chooses by are other fights, the table the same", () => {
    const firsts = (luck?: number) => {
      begun = [];
      search(ruleLess);
      const played = deals({ Perlica: 1.2, Mimino: 1 });
      inFolder((out) => slotTable(data, { ...question, ...(luck !== undefined && { luck }) }, out));
      return { luck: [...new Set(begun.map(({ options }) => options?.luck))], played: new Set(played.mock.calls.map(([, , , first = 1]) => first)) };
    };
    expect(firsts()).toEqual({ luck: [undefined], played: new Set([1, COMPARE_SEED, 9001]) });
    vi.restoreAllMocks();
    checks(() => false);
    expect(firsts(2)).toEqual({ luck: [2], played: new Set([200_001, 200_000 + COMPARE_SEED, 9001]) });
  });

  it("one that goes on under other code goes by what its lists deal now, not by what they dealt", () => {
    search();
    const asked = { ...question, candidates: [id("Perlica"), id("Gilberta")] };
    const twice = (text: string) => /Searched twice.*by then: (.*)\./.exec(text)?.[1];
    inFolder((out) => {
      deals({ Perlica: 1.2, Mimino: 1, Gilberta: 0.95 });
      expect(twice(slotTable(data, asked, out))).toBe("empty slot");
      const searches = begun.length;
      deals({ Perlica: 0.85, Mimino: 1, Gilberta: 0.95 });
      const now = slotTable(data, asked, out);
      expect(twice(now)).toBe("Perlica, empty slot");
      expect(now).toMatch(/^Behind Mimino: Perlica −15\.\d%/m);
      expect(begun).toHaveLength(searches);
    });
  });

  it("one that has all its lists ranks no start again, also where who is controlled was chosen, and says what the searches took", () => {
    search(ruleLess);
    const played = vi.spyOn(SearchRuns.prototype, "play");
    /** The seeds a start is chosen on begin at 1, the others don't. */
    const ranking = () => played.mock.calls.filter(([, , , first = 1]) => first === 1).length;
    inFolder((out) => {
      const asked = { ...question, slot: id("Si") };
      const whole = slotTable(data, asked, out);
      const [searches, ranked] = [begun.length, ranking()];
      expect(ranked).toBeGreaterThan(searches);
      // Nobody's second search has a start left: it isn't looked for again either.
      expect(readFileSync(join(out, "empty-slot.2.search.json"), "utf8")).toBe("null");
      const minutes = { si: 0, perlica: 0, "empty-slot": 0 };
      for (const file of readdirSync(out).filter((name) => name.endsWith(".search.json"))) {
        const kept = JSON.parse(readFileSync(join(out, file), "utf8")) as { seconds: number } | null;
        expect(kept?.seconds ?? 1).toBeGreaterThan(0);
        const who = file.split(".")[0] as keyof typeof minutes;
        const took = who === "si" ? 1 : 1.5;
        if (kept) writeFileSync(join(out, file), JSON.stringify({ ...kept, seconds: took * 60 }));
        if (kept) minutes[who] += took;
      }
      const again = slotTable(data, asked, out);
      // Only what each search began with and what it found, from both starts.
      expect([begun.length, ranking() - ranked]).toEqual([searches, 4 * searches]);
      const rows = (text: string) => text.split("\n").filter((line) => /^( ?\d {2}| {2}#\d)/.test(line));
      expect(rows(again).length).toBeGreaterThan(3);
      expect(rows(again)).toEqual(rows(whole));
      const { si, perlica, "empty-slot": empty } = minutes;
      expect(Math.min(si, perlica, empty)).toBeGreaterThan(0);
      expect(again).toContain(`\nThe searches took ${(si + perlica + empty).toFixed(1)} min of one thread: Si ${si.toFixed(1)}, Perlica ${perlica.toFixed(1)}, empty slot ${empty.toFixed(1)}.\n`);
    });
  });

  it("a list handed in is a start for whoever it names", () => {
    search();
    inFolder((out) => {
      const press = (operator: string): PolicyRule => ({ when: { sp: { atLeast: 300 } }, do: { operator, cast: "battle" } });
      const good = JSON.parse(JSON.stringify(question.list).replaceAll("Mimino", "Perlica")) as RuleList;
      slotTable(data, { ...question, list: { opener: [], rules: [press("Mimino")] }, lists: [good] }, out);
      for (const file of ["mimino.1.rules.json", "perlica.1.rules.json"]) expect(readFileSync(join(out, file), "utf8")).toMatch(/found from the list handed in for Perlica/);
      expect(() => slotTable(data, { ...question, lists: [{ opener: [], rules: [press("Perlica"), press("Liino")] }] }, out)).toThrow(/names (Perlica and Liino|Liino and Perlica)/);
    });
  });

  it("in the controlled one's slot, whoever plays best controlled is, and the row says who", () => {
    search();
    // Only the controlled one can make a finisher.
    const lists: RuleList[] = [{ ...ruleLess(question.list), rules: [{ when: { staggered: true }, do: { operator: "Akekuri", cast: "finisher" } }, ...carried(resolveRuleList(data, own, question.list), own.slice(1), id("Si"), null).rules] }];
    inFolder((out) => {
      const text = slotTable(data, { ...question, slot: id("Si"), candidates: [], list: weak, lists }, out);
      expect(text).toContain("empty slot (Akekuri controlled)");
      expect(text).not.toContain("Si (Si controlled)");
      expect(begun.map(({ team, controlled }) => [team.split(",").length, controlled]).slice(0, 2)).toEqual([[4, id("Si")], [3, id("Akekuri")]]);
      expect(readScenario(join(out, "empty-slot.scenario.json")).controlled).toBe(id("Akekuri"));
    });
  });

  // Round 154: six sweeps had been about a team that deals 7.7% more with another of it controlled.
  it("says before its first search and at the end where another controlled deals more, of nobody who is behind", () => {
    search();
    const with3 = { ...question, player: PLAYER_PROFILES.casual, candidates: ["Perlica", "Gilberta", "Liino"].map(id) };
    const share = { Mimino: 1, Perlica: 1.2, Gilberta: 0.98, Liino: 0.9 };
    /** With Akekuri controlled so much more is dealt beside these. */
    const controlledAkekuri = (gains: Readonly<Record<string, number>>) => {
      deals(share);
      const play = vi.mocked(SearchRuns.prototype.play).getMockImplementation() as typeof SearchRuns.prototype.play;
      vi.mocked(SearchRuns.prototype.play).mockImplementation(function (this: SearchRuns, fight, ...rest) {
        const [gain = 0] = fight.controlled === id("Akekuri") ? fight.team.flatMap(({ operator }) => gains[data.operators[operator]?.name ?? ""] ?? []) : [];
        return play.call(this, fight, ...rest).map((run) => ({ ...run, dps: run.dps * (1 + gain) }));
      });
    };
    inFolder((out) => {
      const said: string[] = [];
      controlledAkekuri({ Mimino: 0.08, Perlica: 0.04, Gilberta: 0.06, Liino: 0.5 });
      const text = slotTable(data, with3, out, (line) => said.push(line));
      expect(said[0]).toBe("slot: Another controlled deals more: the given list +8.0% with Akekuri controlled, not Si. For the slot in that fight, ask with a scenario whose \"controlled\" says so.");
      expect(text).toMatch(/^Another controlled deals more: Mimino \+8\.0% with Akekuri controlled, not Si; Gilberta \+6\.0% with Akekuri controlled, not Si \(no more than 5%: Perlica \+4\.0% with Akekuri controlled, not Si\)\. /m);
    });
    inFolder((out) => {
      const said: string[] = [];
      controlledAkekuri({ Mimino: 0.04 });
      const text = slotTable(data, with3, out, (line) => said.push(line));
      expect(said[0]).toMatch(/^slot: Mimino, a search from/);
      expect(text).toContain("\nNobody else controlled deals over 5% more with the list of Mimino, Perlica, Gilberta.\n");
    });
  });

  const run = (values: object) => () => slotCommand.run({ values: { with: [], lists: [], ...values }, args: [join(ROOT, "examples/ink-melt.scenario.json"), join(ROOT, "examples/ink-melt.rules.json")], data: () => data, need: () => undefined } as unknown as Parameters<typeof slotCommand.run>[0]);

  it("the command sweeps those the owner plays and names the others, whom --with asks for", () => {
    search();
    inFolder((out) => {
      const from = join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json");
      const file = join(out, "roster.json");
      writeFileSync(file, JSON.stringify({ Liino: { from }, Arcane: { from, notPlayed: "2026-12-28, for a test" } }));
      const rows = (values: object, folder: string) => {
        const text = run({ slot: "Wulfgard", roster: file, duration: "5", out: join(out, folder), ...values })() as string;
        return [/^ ?\d {2}Liino /m.test(text), /^ ?\d {2}Arcane /m.test(text), /^Left out \(2026-12-28, for a test\): Arcane\./m.test(text)];
      };
      expect(rows({}, "all")).toEqual([true, false, true]);
      expect(rows({ with: ["Arcane"] }, "one")).toEqual([false, true, false]);
    });
  });

  it("the command refuses who isn't in the team, who isn't there to choose, and a folder of examples; one named twice is one row", () => {
    expect(run({})).toThrow(/--slot/);
    expect(run({ slot: "Rossi" })).toThrow(/Rossi isn't an operator of the team/);
    expect(run({ slot: "Wulfgard", with: ["Yvonne"] })).toThrow(/--with Yvonne/);
    expect(run({ slot: "Wulfgard", with: ["Si"] })).toThrow(/--with Si/);
    expect(run({ slot: "Wulfgard", out: join(ROOT, "examples/slot") })).toThrow(/inside examples/);
    search();
    inFolder((out) => {
      expect((run({ slot: "Wulfgard", with: ["Liino", "liino"], duration: "5", out })() as string).match(/^ ?\d {2}Liino /gm)).toHaveLength(1);
    });
  });
});
