// The team pages' numbers by script (scripts/team-pages.ts; docs/design/rules.md "The team pages' numbers").
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { learnability, PLAYER_PROFILES, pairedGain, resolveRuleList, rulesFight, startsObjective, type ResolvedRuleList, type TimelineScenario } from "@efsim/engine";
import { CorePlayer } from "../packages/cli/src/ruleruns.ts";
import { parseForms } from "../packages/cli/src/forms.ts";
import { fixedRules } from "./helpers/rule-lists.ts";
import { changes, earlierFills, filledAt, mapNumbers, moved, pageNames, parseMarker, TeamPage, tooClose, turnedRows, untestedLine } from "../scripts/team-pages.ts";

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

  it("is refused behind the end of a number written otherwise, by its line", () => {
    for (const wrong of ["-3.0%<!--a/b tight-->", "–3.0% ± 0.1<!--a/b tight-->", "88 000<!--a tight-->", "88\u00a0000<!--a tight-->"]) {
      expect(() => mapNumbers(`<!-- head -->\nwords\n${wrong}`, () => "X"), wrong).toThrow(/^line 3, .*stands no number/);
    }
    expect(mapNumbers("- 88,000<!--a tight-->, 3 of 88,000<!--a tight-->", () => "X")).toBe("- X<!--a tight-->, 3 of X<!--a tight-->");
  });

  it("on a team page is of a case the page's file has, whatever its lists are", () => {
    const names = pageNames([]);
    expect(names.length).toBeGreaterThan(3);
    for (const name of names) {
      const cases = new Set([...readFileSync(`docs/teams/${name}.forms`, "utf8").matchAll(/^# (\S+)$/gm)].map(([, one]) => one));
      mapNumbers(readFileSync(`docs/teams/${name}.md`, "utf8"), ({ kind, of, other = of }) => {
        if (kind !== "60s") expect([of, other].filter((one) => !cases.has(one)), name).toEqual([]);
        return undefined;
      });
    }
    expect(readdirSync("docs/teams").filter((file) => file.endsWith(".forms"))).toHaveLength(names.length);
    expect(() => pageNames(["nobody"])).toThrow(/no page nobody/);
  });
});

describe("a number the words around it may no longer fit", () => {
  it("is a gain of another sign, on the other side of two standard errors, or a number that has moved far", () => {
    expect(moved("gain", "+0.4% ± 0.1", "−0.4% ± 0.1", 0.001)).toBe("another sign");
    expect(moved("gain", "+0.4% ± 0.1", "+0.2% ± 0.1", 0.0012)).toBe("now within two standard errors");
    expect(moved("gain", "−0.2% ± 0.2", "−0.5% ± 0.2", 0.002)).toBe("now beyond two standard errors");
    expect(moved("gain", "+0.3% ± 0.2", "+0.3% ± 0.1", 0.001)).toBe("now beyond two standard errors");
    expect(moved("gain", "+0.2%", "+0.5%", 0.002)).toBe("now beyond two standard errors");
    expect(moved("gain", "−12.5% ± 0.2", "−13.6% ± 0.2", 0.002)).toBe("by more than a point");
    expect(moved("gain", "−12.5% ± 0.2", "−13.4% ± 0.2", 0.002)).toBeUndefined();
    expect(moved("credited", "21.3%", "20.2%", 0)).toBe("by more than a point");
    expect(moved("credited", "21.3%", "20.4%", 0)).toBeUndefined();
    expect(moved("dps", "100,000", "98,900", 0)).toBe("by more than 1%");
    expect(moved("dps", "100,000", "99,100", 0)).toBeUndefined();
    expect(moved("rules", "9", "8", 0)).toBe("another one");
  });
});

describe("a fill for a change that no suite has seen", () => {
  it("says so first where the change moves fights", () => {
    const kit = "packages/data/kits/operators/chr_0016_laevat.json";
    expect(untestedLine(["docs/a.md", kit], () => 7)).toMatch(/^team-pages: 7 test file\(s\).*premerge\.ts --only test,logs comes first/);
    expect(untestedLine([kit], () => 0)).toBeUndefined();
    expect(untestedLine(["docs/a.md", "examples/ink-melt.rules.json"], () => expect.unreachable("nobody asks"))).toBeUndefined();
  });
});

describe("two rows of a table", () => {
  const numbers = (was: readonly string[], now: readonly string[], markers = "abc".split("").map((name) => `${name} tight`)) => was.map((number, i) => ({ marker: parseMarker(markers[i] as string), was: number, now: now[i] as string, line: i + 2 }));
  const table = "head\n| a |\n| b |\n| c |";
  it("have changed places where their last numbers now stand the other way round", () => {
    expect(turnedRows(table, numbers(["1,200", "1,100", "900"], ["1,200", "1,000", "1,100"]))).toEqual(["3 and 4: 1,100 and 900 → 1,000 and 1,100"]);
    expect(turnedRows(table, numbers(["+0.4% ± 0.1", "−0.2%", "−0.3%"], ["−0.5% ± 0.1", "−0.2%", "−0.2%"], ["a/x tight", "b/x tight", "c/x tight"]))).toEqual(["2 and 3: +0.4% ± 0.1 and −0.2% → −0.5% ± 0.1 and −0.2%"]);
  });
  it("haven't by an earlier number of theirs, by numbers of two kinds, or outside a table", () => {
    const [first] = numbers(["1"], ["9"]);
    expect(turnedRows(table, [first as NonNullable<typeof first>, ...numbers(["5", "4"], ["5", "4"])])).toEqual([]);
    expect(turnedRows(table, numbers(["5", "4"], ["4", "5"], ["a tight", "b rules"]))).toEqual([]);
    expect(turnedRows("head\na\nb", numbers(["5", "4"], ["4", "5"]))).toEqual([]);
  });
});

describe("a gap between two teams that luck alone can make", () => {
  const close = (page: string) => {
    const numbers: Parameters<typeof tooClose>[1][number][] = [];
    mapNumbers(page, (marker, now, line) => void numbers.push({ marker, now, line }));
    return tooClose(page, numbers, (name) => name.split(".")[0] as string);
  };
  it("is up to 5% for the casual player and up to 10% for any other", () => {
    expect(close("+4.9%<!--a/b casual-->, −5.1% ± 0.1<!--a/c casual-->, −9.9%<!--a/b tight-->, +9.9%<!--a/b 0.6-->, +10.1%<!--a/b logs-->")).toEqual(["1: a and b, casual: 4.9%", "1: a and b, tight: 9.9%", "1: a and b, 0.6: 9.9%"]);
  });
  it("isn't one between two lists of a team, nor from one start alone", () => {
    expect(close("+0.4%<!--a.x/a casual-->, +0.4%<!--a/b casual full-->")).toEqual([]);
  });
  it("is found in a table from each number to the next lower of the same player, once", () => {
    const table = "| 100<!--a casual--> | 100<!--a tight--> |\n| 90<!--b casual--> | 93<!--b tight--> |\n| 97<!--c casual--> | 90<!--c tight--> (−10.0%<!--c/a tight-->) |\n| 100<!--a.x casual--> | |";
    expect(close(`${table}\n\n99<!--d casual-->`)).toEqual(["3: c and a, tight: 10.0%", "3: a.x and c, casual: 3.1%", "2: a and b, tight: 7.5%", "3: b and c, tight: 3.3%"]);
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

describe("a fill", () => {
  it("stops at the usual signal, whatever it is at", async () => {
    const child = spawn(process.execPath, ["scripts/team-pages.ts", "typhoeus-arcane-liino-kay"]);
    let out = "";
    child.stdout.on("data", (text: Buffer) => (out += text.toString()));
    const ended = new Promise<number | null>((done) => child.on("exit", done));
    const playing = () => Number(execFileSync("ps", ["-A", "-o", "pid=,ppid=,args="], { encoding: "utf8" }).split("\n").map((line) => line.trim().split(/\s+/)).find(([, parent, ...args]) => Number(parent) === child.pid && args.includes("--in-child"))?.[0] ?? 0);
    const alive = (pid: number) => {
      try {
        return process.kill(pid, 0);
      } catch {
        return false;
      }
    };
    let pid = 0;
    try {
      pid = await vi.waitUntil(playing, { timeout: 20_000, interval: 200 });
      child.kill("SIGTERM");
      expect(await Promise.race([ended, new Promise((late) => setTimeout(late, 15_000, "it plays on"))])).toBe(143);
      expect(out.trim().split("\n").at(-1)).toBe("EFSIM-DONE team-pages killed");
      expect(alive(pid)).toBe(false);
    } finally {
      child.kill("SIGKILL");
      // Left to itself it would write the page.
      if (pid > 0 && alive(pid)) process.kill(pid, "SIGKILL");
    }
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
-3 Laevatain.b`;
  const PAGE = `# Ink Melt
It deals 0<!--all casual-->, from zero 0<!--all casual zero-->; at 0.6 s 0<!--all 0.6-->. The battle skill
is worth 0.0% ± 0.0<!--all/none casual-->, or 0.0%<!--all/none casual full-->. Nobody asked for 12,345.
| 0<!--all rules--> | 0<!--none complexity--> | 0.0%<!--all casual Laevatain own--> | 0.0%<!--all casual Si credited--> | 0.0<!--all casual SP--> |
Its timeline: 0<!--ink-melt 60s-->.
`;
  const page = (text: string, forms = FORMS) => {
    writeFileSync(join(dir, "x.md"), text);
    writeFileSync(join(dir, "x.forms"), forms);
    return new TeamPage(data, core, "c0", "x", dir);
  };
  /** A scenario of the tests' own; from zero with `zero`, or without that start. */
  const scenario = (name: string, zero?: object) => {
    const team = JSON.parse(readFileSync("examples/ink-melt.scenario.json", "utf8")) as { team: unknown[] };
    const alone = { ...team, rotation: [], team: team.team.map((one) => (typeof one === "string" ? join(process.cwd(), "examples", one) : one)) };
    writeFileSync(join(dir, `${name}.scenario.json`), JSON.stringify(alone));
    if (zero) writeFileSync(join(dir, `${name}-zero.scenario.json`), JSON.stringify({ ...alone, startEnergy: zero }));
    return join(dir, name);
  };
  const filled = page(PAGE).filled("code at abc", false);

  it("gets the numbers of its cases, played over both starts, and keeps its words", () => {
    const starts = ["", "-zero"].map((start) => rulesFight(readScenario(`examples/ink-melt${start}.scenario.json`)));
    const team = (starts[0] as TimelineScenario).team.map(({ operator }) => operator);
    const [all, none] = parseForms(FORMS).map(({ list }) => resolveRuleList(data, team, list)) as [ResolvedRuleList, ResolvedRuleList];
    const dps = (list: ResolvedRuleList, player: string | number) =>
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
    expect(head).toMatch(/^<!-- .*x\.forms; code at abc; seeds 3 from 5, 2 from 9; made of .* core=c0 -->$/);
    const blank = (x: string) => x.replace(/[+−]?[\d,.]+%?( ± [\d.]+)?<!--/g, "<!--");
    expect(blank(text.join("\n"))).toBe(blank(PAGE));
  });

  it("has shares and SP of both starts, on the seeds of their own", () => {
    const team = ["Laevatain", "Si", "Wulfgard", "Ardelia"];
    const each = [...team.flatMap((name) => ["own", "credited"].map((what) => `0.0%<!--all casual ${name} ${what}-->`)), "0.0<!--all casual SP-->"];
    const numbers = [...page(each.join(" "), FORMS.replace(/# none[\s\S]*/, "")).filled("", false).matchAll(/([\d.]+)%?<!--/g)].map(([, number]) => number);
    const starts = ["", "-zero"].map((start) => rulesFight(readScenario(`examples/ink-melt${start}.scenario.json`)));
    const ids = (starts[0] as TimelineScenario).team.map(({ operator }) => operator);
    const [all] = parseForms(FORMS).map(({ list }) => resolveRuleList(data, ids, list)) as [ResolvedRuleList];
    const runs = starts.flatMap((scenario) => core.runs({ scenario, list: all, seeds: 2, firstSeed: 9, reactionSeconds: 0.3, player: PLAYER_PROFILES.casual, contribution: true }));
    const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
    const reports = runs.map(({ contribution }) => contribution as NonNullable<typeof contribution>);
    const total = sum(reports.map((report) => report.total));
    const shares = ids.flatMap((id) => [
      sum(runs.map(({ perOperator }) => perOperator[id] ?? 0)),
      sum(reports.flatMap(({ credits, spCredits, energyCredits }) => [...credits, ...spCredits, ...energyCredits].map(({ operator, damage }) => (operator === id ? damage : 0)))),
    ]);
    expect(numbers.slice(0, 8)).toEqual(shares.map((damage) => ((100 * damage) / total).toFixed(1)));
    expect(new Set(numbers.slice(0, 8)).size).toBe(8);
    expect(Number(numbers[8])).toBeGreaterThan(10);
  });

  it("knows what it was filled from, and is played again when that has changed", () => {
    expect(page(PAGE).behind()).toEqual(["no fill yet"]);
    expect(page(filled).behind()).toEqual([]);
    expect(page(filled.replace("Nobody", "Somebody")).behind()).toEqual([]);
    expect(page(filled, `${FORMS}\n1 Si.c: c:Ardelia > Ardelia.c`).behind()).toEqual(["other lists"]);
    expect(page(filled, FORMS.replace("3 from 5", "4 from 5")).behind()).toEqual(["other lists"]);
    expect(page(filled.replace(/<!--all casual zero-->/, "<!--all casual full-->")).behind()).toEqual(["other lists"]);
    expect(page(filled, `${FORMS}\nbuild: Wulfgard.weapon.id=wpn_pistol_0013`).behind()).toEqual(["other builds"]);
    expect(page(filled.replaceAll("all 0.6", "all 0.5")).behind()).toEqual(["other lists", "another player"]);
    expect(page(filled.replace(/core=\w+/, "core=0")).behind()).toEqual(["another core"]);
    const kitChanged = filled.replace(/kits=\w+/, "kits=0");
    expect(page(kitChanged).behind()).toEqual(["other kits"]);
    expect(page(kitChanged).filled("code at abc", false)).toBe(filled);
  });

  it("takes from an earlier fill only what was played with the same of everything", () => {
    const earlier = (code?: string) => earlierFills(code, join(dir, "answers")).earlier;
    let was = "";
    /** The cases a fill plays, by their runs asked of the core; what it writes is what one without any earlier fill does. */
    const played = (text = PAGE, forms = FORMS, code?: string) => {
      page(text, forms);
      const runs = vi.spyOn(CorePlayer.prototype, "runs");
      was = new TeamPage(data, core, "c0", "x", dir, earlier(code)).filled("", true);
      const cases = runs.mock.calls.length / 2;
      runs.mockRestore();
      expect(was).toBe(page(text, forms).filled("", true));
      return cases;
    };
    expect(played()).toBe(4);
    const first = was;
    expect(played()).toBe(0);
    expect(was).toBe(first);
    // `none` alone is another list; its name alone isn't.
    expect(played(PAGE, `${FORMS}\n1 Si.c: c:Ardelia > Ardelia.c`)).toBe(1);
    expect(played(PAGE.replaceAll("none", "zero"), FORMS.replace("# none", "# zero"))).toBe(0);
    // The seeds of all but the shares, a player, a build, a start.
    expect(played(PAGE, FORMS.replace("3 from 5", "3 from 6"))).toBe(3);
    expect(played(PAGE.replace("0.6-->", "0.5-->"))).toBe(1);
    expect(played(PAGE, FORMS.replace("examples/ink-melt", scenario("same", {})))).toBe(4);
    expect(played(PAGE, FORMS.replace("examples/ink-melt", scenario("same", { Si: 5 })))).toBe(4);
    // Other code: the core's and the CLI's too, which the logs' answers leave out.
    for (const file of ["a.ts", "lean/core/b.rs", "cli/src/c.ts"]) {
      mkdirSync(join(dir, "other/packages", file, ".."), { recursive: true });
      writeFileSync(join(dir, "other/packages", file), "");
      expect(played(PAGE, FORMS, join(dir, "other")), file).toBe(4);
    }
  });

  it("is behind when only its start from zero has changed", () => {
    const made = (zero: object) => page("1<!--all tight-->", FORMS.replace(/# none[\s\S]*/, "").replace("examples/ink-melt", scenario("t", zero))).madeOf();
    expect(changes(made({ Si: 0 }), made({ Si: 10 }))).toEqual(["other builds"]);
  });

  it("is refused with a scenario that has no start from zero", () => {
    expect(() => page("1<!--all tight-->", FORMS.replace("examples/ink-melt", scenario("alone")))).toThrow(/x\.forms: line 4, case all: .*no start from zero/);
  });

  it("isn't behind for other words in a rules file, and is for another rule", () => {
    const file = join(dir, "l.rules.json");
    const list = fixedRules("akekuri");
    const made = (now: object) => {
      writeFileSync(file, JSON.stringify(now));
      return page("1<!--a tight-->", `@scenario examples/si-mimino-rossi-akekuri\n@seeds 2 from 5\n# a\nfile: ${file}`).madeOf();
    };
    const was = made(list);
    expect(made({ ...list, description: "other words", rules: list.rules.map((rule) => ({ ...rule, note: "why" })) })).toEqual(was);
    expect(changes(was, made({ ...list, rules: list.rules.slice(1) }))).toEqual(["other lists"]);
  });

  it("has another complexity and count of rules without a fight", () => {
    const old = filled.replace(/\d+(?=<!--none complexity)/, "77").replace(/\d+(?=<!--all rules)/, "78");
    expect(new Set(page(old).behind())).toEqual(new Set(["another complexity", "another count of rules"]));
    expect(page(old).filled("code at def", false)).toBe(filled);
  });

  it("is written unless someone has changed it since, and says which words to read again", () => {
    const old = filled.replace(/[\d,]+(?=<!--all casual-->)/, "2").replace(/[+−]?[\d.]+%(?=<!--all\/none casual full)/, "−1.0%");
    const one = page(old);
    const [{ what, lines } = { what: "", lines: [] }, ...more] = one.write(one.filled("code at abc", true));
    expect(readFileSync(join(dir, "x.md"), "utf8")).toBe(filled);
    expect([what, more]).toEqual(["the words around these numbers may no longer fit", []]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^x\.md:3: 2 → [\d,]+ by more than 1% <!--all casual-->$/);
    expect(lines[1]).toMatch(/^x\.md:4: −1\.0% → \+[\d.]+% another sign <!--all\/none casual full-->$/);
    const other = page(old);
    writeFileSync(join(dir, "x.md"), `${old}Words of someone's.\n`);
    expect(() => other.write(filled)).toThrow(/was changed while its numbers were played/);
    expect(readFileSync(join(dir, "x.md"), "utf8")).toContain("someone's");
  });

  it("says by its rules which list of a file is another than at its last fill, and which is the same and lost over 1%", () => {
    const forms = "@scenario examples/ink-melt\n@seeds 2 from 5\n# list\nfile: examples/ink-melt.rules.json\n# list-old\nfile: d263f94e:examples/ink-melt.rules.json\n# less\n= list\nopener: Wulfgard.b";
    const again = (text: string) => {
      const one = page(text, forms);
      return Object.fromEntries(one.write(one.filled("code at abc", true)).map(({ what, lines }) => [what.replace(/[ ,;?(].*/, ""), lines]));
    };
    const words = "of 999,999<!--list tight-->, 1<!--list casual-->, 999,999<!--list-old tight--> and 999,999<!--less tight-->";
    // An ablation or an old list is nobody's to play.
    expect(again(words)).toEqual({ the: expect.anything() as unknown, search: [expect.stringMatching(/^list tight: 999,999 → [\d,]+ \(−\d+\.\d%\)$/)] });
    // Ink Melt's list was another at that commit; what it deals isn't the same list's loss.
    const { these = [], ...others } = again(`<!-- x; code at d263f94e; made of lists=0 -->\n${words}`);
    expect(these[0]).toBe("list:");
    expect(these[1]).toMatch(/^ {2}opener: Ardelia's battle skill, then Si's battle skill, then Laevatain's battle skill → /);
    expect(these.slice(2).join("\n")).toMatch(/^ {2}rule \d+ (removed|added): When /m);
    expect(Object.keys(others)).toEqual(["the"]);
    expect(again(`<!-- x; code at 0000000; made of lists=0 -->\n${words}`)).toMatchObject({ these: ["list:", expect.stringMatching(/0000000 isn't a commit/)] });
    // The repository's first commit had no lists.
    const root = execFileSync("git", ["rev-list", "--max-parents=0", "HEAD"], { encoding: "utf8" }).trim().split("\n")[0] ?? "";
    expect(again(`<!-- x; code at ${root}; made of lists=0 -->\n${words}`)).toMatchObject({ these: ["list:", "  new"] });
  });

  it("was filled at the commit that brought its head, whose lists that has; at the head's own while none did", () => {
    const at = (code: string, made: string) => `<!-- x; code at ${code} with uncommitted changes; seeds 2 from 5; made of ${made} -->\nWords.\n`;
    const path = join(dir, "repo", "p.md");
    mkdirSync(join(dir, "repo"));
    const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: join(dir, "repo"), encoding: "utf8" }).trim();
    const commit = (text: string) => {
      writeFileSync(path, text);
      git("add", "p.md");
      git("commit", "-q", "-m", "x");
      return git("rev-parse", "--short", "HEAD");
    };
    git("init", "-q");
    expect(filledAt(path, at("aaaaaaaa", "lists=1 kits=1"))).toBe("aaaaaaaa");
    commit(at("aaaaaaaa", "lists=1 kits=1"));
    const filled = commit(at("bbbbbbbb", "lists=2 kits=1"));
    commit(`${at("bbbbbbbb", "lists=2 kits=1")}More words.\n`);
    expect(filledAt(path, at("bbbbbbbb", "lists=2 kits=1"))).toBe(filled);
    expect(filledAt(path, at("cccccccc", "lists=3 kits=1"))).toBe("cccccccc");
    expect(filledAt(path, "Words.")).toBeUndefined();
  });

  it("knows what its lists compile to, for the player who plays them", () => {
    const [casual, tight] = ["casual", "tight"].map((player) => page(`1<!--none ${player}-->`).madeOf());
    expect(casual?.builds).toBe(tight?.builds);
    expect(casual?.kits).not.toBe(tight?.kits);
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
    expect(() => page("1<!--nothing 60s--> 1<!--none tight-->").filled("", false)).toThrow(/nothing\.scenario\.json/);
  });
});
