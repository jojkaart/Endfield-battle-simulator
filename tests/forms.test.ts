// Rule lists in the short notation (cli forms.ts; docs/design/rules.md "Many lists in one file").
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { resolveRuleList, type RuleList } from "@efsim/engine";
import rulesCommand from "../packages/cli/src/commands/rules.ts";
import { formRow, parseForms, readForms, type Form } from "../packages/cli/src/forms.ts";
import { readRuleList } from "../packages/cli/src/rules.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const SCENARIO = "examples/si-mimino-rossi-akekuri";
/** The case of a file's text, the last one by default. */
const caseOf = (text: string, name?: string) => parseForms(text).findLast((form) => name === undefined || form.name === name) as Form;
/** What a case's rules come to, each as its first press. */
const presses = ({ list }: Form) => list.rules.map(({ do: step }) => [step].flat().map(({ operator, cast }) => `${operator} ${cast}`).join(", "));
const FOUR = "# four\nc:Si > Si.c\nc:Rossi > Rossi.c\nu:Si > Si.u\nsp>=100 > Rossi.b\n";

describe("a list in the short notation", () => {
  it("is the list a rules file has", () => {
    const { list } = caseOf(`# akekuri
      opener: Si.u
      u:Si > Si.u
      u:Rossi & !inf:cryo > Rossi.u
      u:Akekuri & stg<70|c:Rossi > Akekuri.u
      u:Mimino > Mimino.u
      c:Mimino > Mimino.c
      c:Rossi > Rossi.c
      c:Si > Si.c
      c:Akekuri & !bf:Akekuri.zone_hold > Akekuri.c
      sp>=100 & stg<85 > Mimino.b[Battle skill MOVE 1: "Zone Marking"]
      !bf:Si.artful_intent & (en:Rossi>=50|c:Si) > Si.b
      sp>=250 & !bf:Akekuri.zone_hold > Akekuri.b
      sp>=100 > Rossi.b`);
    const { opener, rules } = fixedRules("akekuri");
    expect(list).toEqual({ opener, rules });
  });

  it("has a cue for all a list asks for otherwise", () => {
    const when = (cue: string) => caseOf(`# x\n${cue} > Si.b`).list.rules[0]?.when;
    expect(when("stag")).toEqual({ staggered: true });
    expect(when("vul<4")).toEqual({ vulnerable: { below: 4 } });
    expect(when("s:corrosion")).toEqual({ status: "corrosion" });
    expect(when("s:corrosion>=4")).toEqual({ statusLevel: { status: "corrosion", atLeast: 4 } });
    expect(when("inf>=2")).toEqual({ infliction: { atLeast: 2 } });
    expect(when("inf:heat>=2")).toEqual({ infliction: { element: "heat", atLeast: 2 } });
    expect(when("stk:Typhoeus.arrows<1")).toEqual({ stacks: { operator: "Typhoeus", stack: "arrows", below: 1 } });
    expect(when('json:{"since":{"operator":"Si","cast":"battle","atLeast":20}}')).toEqual({ since: { operator: "Si", cast: "battle", atLeast: 20 } });
    expect(when("!(stag & c:Zhuang Fangyi)")).toEqual({ not: { all: [{ staggered: true }, { combo: "Zhuang Fangyi" }] } });
  });

  it("changes a rule of the case it copies, by its number as the lines above left it", () => {
    const changed = (...lines: string[]) => presses(caseOf(`${FOUR}# x\n= four\n${lines.join("\n")}`));
    expect(presses(caseOf(FOUR))).toEqual(["Si combo", "Rossi combo", "Si ultimate", "Rossi battle"]);
    expect(changed("2 Rossi.c: c:Akekuri > Akekuri.c Si.b")).toEqual(["Si combo", "Akekuri combo, Si battle", "Si ultimate", "Rossi battle"]);
    expect(changed("-1 Si.c", "-1 Rossi.c")).toEqual(["Si ultimate", "Rossi battle"]);
    expect(changed("+1 Si.c: u:Rossi > Rossi.u")).toEqual(["Rossi ultimate", "Si combo", "Rossi combo", "Si ultimate", "Rossi battle"]);
    expect(changed("u:Rossi > Rossi.u").at(-1)).toBe("Rossi ultimate");
    expect(changed("mv 4 1 Rossi.b")).toEqual(["Rossi battle", "Si combo", "Rossi combo", "Si ultimate"]);
    expect(changed("mv 1 4 Si.c")).toEqual(["Rossi combo", "Si ultimate", "Rossi battle", "Si combo"]);
    expect(changed("2 Rossi.c: c:Akekuri > Akekuri.c Si.b[Move: 1]", "2 Akekuri.c Si.b: sp>=100 > Si.b")[1]).toBe("Si battle");
    // The case it is made from stays as it was.
    expect(presses(caseOf(`${FOUR}# x\n= four\n-1 Si.c`, "four"))).toHaveLength(4);
  });

  it("is refused where another list has put another rule under the number", () => {
    const refused = (line: string) => () => parseForms(`${FOUR}# x\n= four\n${line}`);
    expect(refused("-1 Rossi.c")).toThrow(/line 8, .*rule 1 is Si\.c, not Rossi\.c/);
    expect(refused("-1")).toThrow(/rule 1 is Si\.c, which the line has to name/);
    expect(refused("2 Si.c: c:Rossi > Rossi.c")).toThrow(/rule 2 is Rossi\.c, not Si\.c/);
    expect(refused("+2 c:Rossi > Rossi.c")).toThrow(/rule 2 is Rossi\.c, which/);
    expect(refused("mv 3 1 Si.b")).toThrow(/rule 3 is Si\.u, not Si\.b/);
  });

  it("is refused where it plays what the case it copies plays", () => {
    expect(() => parseForms(`${FOUR}# x\n= four\n1 Si.c: c:Si > Si.c`)).toThrow(/line 6, case x: plays what four plays/);
    expect(() => parseForms(`${FOUR}# x\n= four\ncontrolled: Si`)).not.toThrow();
    const row = (line: string) => () => formRow(data, caseOf(`@scenario ${SCENARIO}\n${FOUR}# x\n= four\n${line}`), readScenario);
    expect(row("controlled: Si")).toThrow(/controlled: Si changes nothing/);
    expect(row("slot1: Si")).toThrow(/slot1: Si changes nothing/);
    expect(row("build: Si.level=90")).toThrow(/build: Si\.level=90 changes nothing/);
  });

  // Round 154: 14 gear cases `= list.si` played with Estella controlled, and one's gain came out as a loss.
  it("is refused where the case it copies has another fight and it doesn't say which it means", () => {
    const copy = (settings: string, ...lines: string[]) => () => parseForms(`${FOUR}# x\n= four\n${settings}\n# y\n= x\n${lines.join("\n")}`);
    expect(copy("controlled: Si", "-1 Si.c")).toThrow(/^line 9, case y: takes x's list alone, not its controlled: Si: /);
    expect(copy("without: Si\nbuild: Rossi.weapon.id=a", "-1 Si.c")).toThrow(/not its without: Si, build: Rossi\.weapon\.id=a: /);
    expect(copy("build: Rossi.level=1", "build: Rossi.potential=1")).toThrow(/not its build: Rossi\.level=1: /);
    expect(copy("slot1: Rossi", "-1 Si.c")).toThrow(/not its slot1: Rossi: /);
    for (const own of ["controlled: Si", "controlled: Rossi"]) expect(copy("controlled: Si", own, "-1 Si.c")).not.toThrow();
    expect(copy("build: Rossi.level=1", "build: Rossi.level=2")).not.toThrow();
  });

  it("refuses a line it can't read whole, by its number", () => {
    const refused = (line: string) => () => parseForms(`${FOUR}# x\n= four\n${line}`);
    expect(refused("c:Si > Si.c Rossi")).toThrow(/line 8, .*no press is written "Rossi"/);
    expect(refused("combo Si > Si.c")).toThrow(/no condition is written "combo Si"/);
    expect(refused("c:Si, Si.c")).toThrow(/a rule is written/);
    expect(refused("constructor:x > Si.c")).toThrow(/no condition is written "constructor:x"/);
    expect(refused("-5 Si.c")).toThrow(/there is no rule 5 of 4/);
    expect(refused("mv 5 1 Si.c")).toThrow(/there is no rule 5 of 4/);
    expect(refused("mv 1 5 Si.c")).toThrow(/there is no rule 5 of 3/);
    expect(refused("controlled:")).toThrow(/line 8, .*controlled: what\?/);
    expect(refused("-1 Si.c\n= four")).toThrow(/line 9, .*stands above its other lines/);
    expect(refused("= later")).toThrow(/no case later above/);
    expect(refused("s:burning > Si.c")).toThrow(/x: .*status/);
    expect(() => parseForms("# a\n# a")).toThrow(/a case's name/);
    expect(() => parseForms("c:Si > Si.c")).toThrow(/a case starts with its name/);
  });
});

describe("a case's fight", () => {
  const seedsOf = (text: string) => caseOf(`${text}\n# x`).seeds;

  it("has the seeds above it, those for a player beside the rest", () => {
    const both = "@seeds 512 from 400001\n@seeds 128 from 1 for 0.1 0.2";
    expect(seedsOf(both)).toEqual({ "": { count: 512, first: 400001 }, "0.1": { count: 128, first: 1 }, "0.2": { count: 128, first: 1 } });
    expect(seedsOf(`${both}\n@seeds 16 from 7`)).toEqual({ "": { count: 16, first: 7 } });
  });

  it("has no seeds for a player there isn't", () => {
    expect(() => seedsOf("@seeds 16 from 7 for casual casul")).toThrow(/line 1, .*nobody plays as casul \(tight, /);
    expect(() => seedsOf("@seeds 16 from 7 for 0.10")).toThrow(/nobody plays as 0\.10/);
    expect(Object.keys(seedsOf("@seeds 16 from 7 for casual tight shares"))).toEqual(["casual", "tight", "shares"]);
  });

  it("is refused with a name nobody of the team or no button has, by its case", () => {
    const row = (line: string) => () => formRow(data, caseOf(`@scenario ${SCENARIO}\n# x\n${line}`), readScenario);
    for (const wrong of ["c:Rosi > Si.c", "c:Si > Rosi.c", "bf:Si.artful_intnt > Si.b", "sp>=100 > Si.b[Nope]", "controlled: Rosi", "slot1: Rosi", "without: Rosi", "build: Rosi.level=1"]) expect(row(wrong), wrong).toThrow(/^line 2, case x: /);
  });

  it("is on both starts of its scenario, with the operator controlled or in slot 1, the build changed or the slot empty", () => {
    const teamOf = (line: string) => formRow(data, caseOf(`@scenario ${SCENARIO}\n# x\n${line}\nc:Si > Si.c`), readScenario);
    const [given, zero] = [readScenario(`${SCENARIO}.scenario.json`), readScenario(`${SCENARIO}-zero.scenario.json`)];
    expect(teamOf("// as it is")).toMatchObject({ scenario: given, alsoScenario: zero });
    const rossi = operatorId(data, "Rossi");
    for (const start of ["scenario", "alsoScenario"] as const) {
      expect(teamOf("controlled: Rossi")[start]?.controlled).toBe(rossi);
      const first = teamOf("slot1: Rossi")[start];
      expect([first?.team[0]?.operator, first?.controlled]).toEqual([rossi, given.controlled ?? given.team[0]?.operator]);
      expect(teamOf("build: Rossi.level=1")[start]?.team.find(({ operator }) => operator === rossi)?.level).toBe(1);
      expect(teamOf("without: Rossi")[start]?.team.map(({ operator }) => operator)).toEqual(given.team.map(({ operator }) => operator).filter((operator) => operator !== rossi));
    }
  });
});

// Round 151: `rules … --seed 2900001` played seeds 1001 on, as if it had not been given.
describe("a seed for efsim rules", () => {
  it("is refused by the name rotations have for it, and a file's own seeds are said not to be the table's", () => {
    const rules = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../packages/cli/src/main.ts"), "rules", ...args], { encoding: "utf8" });
    const { status, stderr } = rules("a.scenario.json", "a.rules.json", "--seed", "7");
    expect([status, stderr]).toEqual([1, expect.stringMatching(/rules has no option --seed \(.*did you mean .*--first-seed/)]);
    const page = (...more: string[]) => rules("--forms", "docs/teams/ink-melt.forms:list,empty-slot", "--seeds", "1", "--duration", "5", ...more).stderr;
    expect(page()).toMatch(/^rules: the file's @seeds are its team page's/);
    expect(page("--first-seed", "9")).not.toContain("@seeds");
  });
});

describe("efsim rules --forms", () => {
  /** The command on a file with these cases. */
  const run = async (text: string, values: object, args: readonly string[] = [], names = "") => {
    const dir = mkdtempSync(join(tmpdir(), "forms-"));
    try {
      const file = join(dir, "x.forms");
      writeFileSync(file, text);
      const out = join(dir, "out.rules.json");
      const all = { forms: `${file}${names}`, assume: [], variant: [], ...values, ...("out" in values && { out }) };
      const said = await rulesCommand.run({ values: all, args, data: () => data, need: () => undefined } as unknown as Parameters<typeof rulesCommand.run>[0]);
      return { said, ...("out" in values && { list: readRuleList(out) }) };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const SHORT = { duration: "20", seeds: "2" };

  it("plays the cases against the first, each on its own scenario or else the given one", async () => {
    const own = `@scenario examples/ink-melt\n# ink\nc:Si > Si.c\n`;
    const { said } = await run(`${FOUR}# no-combo\n= four\n-1 Si.c\n${own}`, SHORT, [`${SCENARIO}.scenario.json`]);
    expect(said).toMatch(/^ *1 +four /m);
    expect(said).toMatch(/#2 no-combo: the objective/);
    expect(said).toMatch(/#3 ink: Laevatain, /);
    await expect(run(`${FOUR}# b\n= four\n-1 Si.c`, SHORT)).rejects.toThrow(/four: no scenario/);
  });

  it("writes one case as a rules file", async () => {
    const { list, said } = await run(`@scenario ${SCENARIO}\n${FOUR}# b\n= four\n-1 Si.c`, { out: "" }, [], ":four");
    expect(said).toMatch(/the case four/);
    const team = readScenario(`${SCENARIO}.scenario.json`).team.map(({ operator }) => operator);
    expect(resolveRuleList(data, team, list as RuleList).rules).toEqual(resolveRuleList(data, team, caseOf(FOUR).list).rules);
  });

  it("says what it doesn't take", async () => {
    const both = `@scenario ${SCENARIO}\n${FOUR}# b\n= four\n-1 Si.c`;
    await expect(run(both, { "by-kind": true })).rejects.toThrow(/not with --by-kind/);
    await expect(run(both, { also: "x.scenario.json" })).rejects.toThrow(/not with --also/);
    await expect(run(both, {}, ["a", "b"])).rejects.toThrow(/not with a rules file/);
    await expect(run(both, { out: "" })).rejects.toThrow(/--out writes one case/);
    await expect(run(both, {}, [], ":four")).rejects.toThrow(/name two at least/);
    await expect(run(both, {}, [], ":five")).rejects.toThrow(/has no case five \(four, b\)/);
    expect(() => readForms("nowhere.forms")).toThrow(/nowhere.forms/);
  });
});
