// The team pages' numbers by script (scripts/team-pages.ts; docs/design/rules.md "The team pages' numbers").
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { learnability, PLAYER_PROFILES, pairedGain, resolveRuleList, rulesFight, startsObjective, type RuleList, type TimelineScenario } from "@efsim/engine";
import { CorePlayer } from "../packages/cli/src/ruleruns.ts";
import { parseForms } from "../packages/cli/src/forms.ts";
import { changes, mapNumbers, pageNames, parseMarker, TeamPage } from "../scripts/team-pages.ts";

const data = loadGameData();
const core = new CorePlayer(data);
const dir = mkdtempSync(join(tmpdir(), "team-pages-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("a marker", () => {
  it("says what its number is of", () => {
    expect(parseMarker("casual logs")).toEqual({ kind: "dps", of: "casual", player: "logs" });
    expect(parseMarker("casual 0.45 zero")).toEqual({ kind: "dps", of: "casual", player: "0.45", start: 1 });
    expect(parseMarker("fast.no-song/fast tight full")).toEqual({ kind: "gain", of: "fast.no-song", other: "fast", player: "tight", start: 0 });
    expect(parseMarker("fast complexity")).toEqual({ kind: "complexity", of: "fast" });
    expect(parseMarker("fast tight SP")).toEqual({ kind: "SP", of: "fast", player: "tight" });
    expect(parseMarker("fast tight Zhuang Fangyi own")).toEqual({ kind: "own", of: "fast", player: "tight", operator: "Zhuang Fangyi" });
    expect(parseMarker("ink-melt-zero 60s")).toEqual({ kind: "60s", of: "ink-melt-zero" });
    for (const wrong of ["fast", "fast quick", "fast tight middle", "fast tight own", " fast tight"]) expect(() => parseMarker(wrong), wrong).toThrow(/no marker is written/);
  });

  it("stands right behind a number of its kind, wherever the text has one", () => {
    const seen: string[] = [];
    const page = "<!-- a head, 12<!-- -->\nof 512, 43,563<!--a tight--> or **+0.4% ± 0.2<!--a/b\ntight-->**, −3.0%<!--a/b tight-->; 7<!--a rules-->";
    const mapped = mapNumbers(page, ({ kind }, number) => {
      seen.push(`${kind} ${number}`);
      return kind === "rules" ? undefined : "X";
    });
    expect(seen).toEqual(["dps 43,563", "gain +0.4% ± 0.2", "gain −3.0%", "rules 7"]);
    expect(mapped).toBe("<!-- a head, 12<!-- -->\nof 512, X<!--a tight--> or **X<!--a/b\ntight-->**, X<!--a/b tight-->; 7<!--a rules-->");
    for (const wrong of ["12 <!--a tight-->", "12%<!--a tight-->", "12<!--a/b tight-->", "12<!-- a tight-->", "± 0.2<!--a/b tight-->"]) expect(() => mapNumbers(wrong, () => "X"), wrong).toThrow();
  });
});

describe("what has changed since a page was filled", () => {
  const made = { lists: "1", builds: "1", player: "1", kits: "1", core: "1" };
  it("names the kits only where no list, build or player explains what they compile to", () => {
    expect(changes(made, made)).toEqual([]);
    expect(changes(made, { ...made, kits: "2" })).toEqual(["other kits"]);
    expect(changes(made, { ...made, lists: "2", kits: "2", core: "2" })).toEqual(["other lists", "another core"]);
    expect(changes({}, made)).toEqual(["other lists", "other builds", "another player", "another core"]);
  });
});

describe("a page", () => {
  const FORMS = `@scenario examples/ink-melt
@seeds 3 from 5
@seeds 2 from 9 for shares
# all
c:Si > Si.c
u:Laevatain > Laevatain.u
sp>=100 > Laevatain.b
# none
= all
-3`;
  const PAGE = `# Ink Melt
It deals 0<!--all casual-->, from zero 0<!--all casual zero-->; at 0.6 s 0<!--all 0.6-->. The battle skill
is worth 0.0% ± 0.0<!--all/none casual-->, or 0.0%<!--all/none casual full-->. Nobody asked for 12,345.
| 0<!--all rules--> | 0<!--none complexity--> | 0.0%<!--all casual Laevatain own--> | 0.0%<!--all casual Si credited--> | 0.0<!--all casual SP--> |
Its timeline: 0<!--ink-melt 60s-->.
`;
  const page = (text: string, forms = FORMS) => {
    writeFileSync(join(dir, "x.md"), text);
    writeFileSync(join(dir, "x.forms"), forms);
    return new TeamPage(data, core, "x", dir);
  };
  const filled = page(PAGE).filled("code at abc", false);

  it("gets the numbers of its cases, played over both starts, and keeps its words", () => {
    const starts = ["", "-zero"].map((start) => rulesFight(readScenario(`examples/ink-melt${start}.scenario.json`)));
    const team = (starts[0] as TimelineScenario).team.map(({ operator }) => operator);
    const [all, none] = parseForms(FORMS).map(({ list }) => resolveRuleList(data, team, list)) as [RuleList, RuleList];
    const dps = (list: RuleList, player: string | number) =>
      starts.map((scenario) => core.runs({ scenario, list, seeds: 3, firstSeed: 5, reactionSeconds: Number(player) || 0.3, player: PLAYER_PROFILES[player] }).map((run) => run.dps));
    const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b) / xs.length;
    const [with_, without] = [dps(all, "casual"), dps(none, "casual")];
    const { gain, se } = pairedGain(startsObjective(without), startsObjective(with_));
    const numbers = [...filled.matchAll(/([+−]?[\d,.]+%?(?: ± [\d.]+)?)<!--/g)].map(([, number]) => number);
    expect(numbers.slice(0, 3)).toEqual([mean(startsObjective(with_)), mean(with_[1] ?? []), mean(startsObjective(dps(all, 0.6)))].map((x) => Math.round(x).toLocaleString("en-US")));
    expect(gain).toBeGreaterThan(0);
    expect(numbers[3]).toBe(`+${(100 * gain).toFixed(1)}% ± ${(100 * se).toFixed(1)}`);
    expect(numbers[4]).toBe(`+${(100 * pairedGain(without[0] ?? [], with_[0] ?? []).gain).toFixed(1)}%`);
    expect(numbers.slice(5, 7)).toEqual(["3", String(learnability(none).complexity)]);
    const [head, ...text] = filled.split("\n");
    expect(head).toMatch(/^<!-- .*x\.forms; code at abc; seeds 3 from 5, 2 from 9; made of .*-->$/);
    const blank = (x: string) => x.replace(/[+−]?[\d,.]+%?( ± [\d.]+)?<!--/g, "<!--");
    expect(blank(text.join("\n"))).toBe(blank(PAGE));
  });

  it("has shares of both starts: they come to the whole team's damage", () => {
    const each = ["Laevatain", "Si", "Wulfgard", "Ardelia"].flatMap((name) => ["own", "credited"].map((what) => `0.0%<!--all casual ${name} ${what}-->`));
    const shares = [...page(each.join(" "), FORMS.replace(/# none[\s\S]*/, "")).filled("", false).matchAll(/([\d.]+)%/g)].map(([, share]) => Number(share));
    const sum = (from: number) => shares.filter((_, i) => i % 2 === from).reduce((a, b) => a + b, 0);
    expect(sum(0)).toBeCloseTo(100, 0);
    expect(sum(1)).toBeCloseTo(100, 0);
  });

  it("knows what it was filled from, and is played again when that has changed", () => {
    expect(page(PAGE).behind()).toEqual(["no fill yet"]);
    expect(page(filled).behind()).toEqual([]);
    expect(page(filled.replace("Nobody", "Somebody")).behind()).toEqual([]);
    expect(page(filled, `${FORMS}\n1 c:Ardelia > Ardelia.c`).behind()).toEqual(["other lists"]);
    expect(page(filled, FORMS.replace("3 from 5", "4 from 5")).behind()).toEqual(["other lists"]);
    expect(page(filled.replace(/<!--all casual zero-->/, "<!--all casual full-->")).behind()).toEqual(["other lists"]);
    expect(page(filled, `${FORMS}\nbuild: Wulfgard.weapon.id=wpn_pistol_0013`).behind()).toEqual(["other builds"]);
    expect(page(filled.replaceAll("all 0.6", "all 0.5")).behind()).toEqual(["other lists", "another player"]);
    expect(page(filled.replace(/core=\w+/, "core=0")).behind()).toEqual(["another core"]);
    const kitChanged = filled.replace(/kits=\w+/, "kits=0");
    expect(page(kitChanged).behind()).toEqual(["other kits"]);
    expect(page(kitChanged).filled("code at abc", false)).toBe(filled);
  });

  it("isn't played for a changed 60 s timeline, which is played already", () => {
    const old = filled.replace(/[\d,]+(?=<!--ink-melt 60s)/, "1").replace(/[\d,]+(?=<!--all casual-->)/, "2");
    expect(page(old).behind()).toEqual(["other 60 s timelines"]);
    const now = page(old).filled("code at def", false);
    expect(now).toBe(filled.replace(/[\d,]+(?=<!--all casual-->)/, "2"));
    expect(page(old).filled("code at abc", true)).toBe(filled);
  });

  it("is refused where its markers and its cases don't fit each other", () => {
    expect(() => page("1<!--other tight-->")).toThrow(/x\.md asks for the case other, which x\.forms lacks/);
    expect(() => page("1<!--all tight-->")).toThrow(/asks for nothing of these cases of x\.forms: none/);
    // What a case is copied from is used with it.
    expect(() => page("1<!--none tight-->")).not.toThrow();
    expect(() => page("1<!--nothing 60s--> 1<!--none tight-->").behind()).not.toThrow();
    expect(() => page("1<!--nothing 60s--> 1<!--none tight-->").filled("", false)).toThrow(/has no nothing/);
  });
});

it("each team page's markers and cases fit each other", () => {
  const names = pageNames([]);
  expect(names.length).toBeGreaterThan(3);
  for (const name of names) expect(() => new TeamPage(data, core, name), name).not.toThrow();
  expect(() => pageNames(["nobody"])).toThrow(/no page nobody/);
});
