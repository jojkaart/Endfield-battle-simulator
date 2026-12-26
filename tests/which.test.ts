// `efsim zmdlogs which` (round 22, round 21's own report point 2): a question's words against docs/design/data.md's
// question table and the zmdlogs usage, so a report doesn't ask for a view that exists (`hits --against` since round 13).
// scans: packages/cli/src/commands/zmdlogs/, packages/cli/src/commands/zmdlogs.ts, scripts/, docs/design/data.md, docs/design/diagnosis-views.md
import { describe, expect, it } from "vitest";
import zmdlogs from "../packages/cli/src/commands/zmdlogs.ts";
import { allScriptEntries, dataQuestions, rankWhich, scriptEntries, stem, usageEntries, viewsEntries, whichView, whichWords } from "../packages/cli/src/which.ts";

const TABLE = ["**Questions and the command that answers them** (round 4):", "", "| Question | Command |", "|---|---|", "| Who is controlled when | `efsim zmdlogs control <fixture>` |", "| A buff's listed runs \\| lanes | `efsim zmdlogs lanes <fixture>` |", "", "after"].join("\n");
const USAGE = ["  efsim zmdlogs stops <fixture…|--all>    The slow-downs each replay applied", "                [--differ] [--operator <op>]  Only the lines that differ", "                                          (not as listed)", "  efsim other thing                        not zmdlogs"].join("\n");

describe("zmdlogs which", () => {
  it("reads the table's rows and the usage's entries, an option line its own", () => {
    expect(dataQuestions(TABLE).map((e) => e.question)).toEqual(["Who is controlled when", "A buff's listed runs | lanes"]);
    const u = usageEntries(USAGE);
    expect(u.map((e) => e.command)).toEqual(["efsim zmdlogs stops <fixture…|--all>", "efsim zmdlogs stops <fixture…|--all> [--differ] [--operator <op>]"]);
    expect(u[1]?.question).toBe("Only the lines that differ (not as listed)");
    expect(whichWords("The stops it applies, firing")).toEqual(["stop", "apply", "fir"]);
  });

  it("reads the views' page point by point, a point under a view naming that view", () => {
    const page = ["# Views", "", "- `unaided <fixture>` (the presses", "  as a simulation;", "  - `--stagger`: the bar per press;", "- `boundaries` (a base rate),"].join("\n");
    expect(viewsEntries(page).map((e) => [e.command, e.question])).toEqual([
      ["unaided <fixture>", "`unaided <fixture>` (the presses as a simulation;"],
      ["unaided <fixture>", "`--stagger`: the bar per press;"],
      ["boundaries", "`boundaries` (a base rate),"],
    ]);
    const usage = (zmdlogs as unknown as { usage: string }).usage;
    expect(whichView("an operator's non-plain hits as runs in time", usage)).toMatch(/groups --operator <op> --runs/);
  });

  it("ranks by the shared words, rarer ones heavier", () => {
    const ranked = rankWhich("who was controlled", [...dataQuestions(TABLE), ...usageEntries(USAGE)]);
    expect(ranked[0]?.entry.command).toBe("`efsim zmdlogs control <fixture>`");
  });

  it("finds the round's own views from the real table and usage", () => {
    const usage = (zmdlogs as unknown as { usage: string }).usage;
    expect(whichView("is there a freeze in this fight", usage).split("\n")[1]).toMatch(/statuses --controls/);
    expect(whichView("per-hit diff of two readings verdicts", usage).split("\n")[1]).toMatch(/hits <fixture…> --against/);
    expect(whichView("zzzqqq", usage)).toMatch(/^No entry shares a word/);
  });
});

describe("zmdlogs which: the scripts' --help (round 24)", () => {
  it("reads a script's header as an entry and each option line as its own, with the lines under it", () => {
    const header = ["Usage: node scripts/x.ts [options]", "  --hits              the hits whose verdict changed", "                      per moved log", "  --at <ref>          that commit's code", "Other text."].join("\n");
    expect(scriptEntries("x.ts", header).map((e) => [e.command, e.question])).toEqual([
      ["node scripts/x.ts", "node scripts/x.ts [options]"],
      ["node scripts/x.ts --hits", "the hits whose verdict changed per moved log"],
      ["node scripts/x.ts --at <ref>", "that commit's code"],
    ]);
  });

  it("finds what round 23's reports asked for that a script already did (measure --hits, edit.ts's part of a line)", () => {
    const usage = (zmdlogs as unknown as { usage: string }).usage;
    const scripts = allScriptEntries();
    expect(scripts.some((e) => e.command === "node scripts/measure.ts --hits")).toBe(true);
    expect(whichView("replace part of a line in a doc", usage, { scripts }).split("\n")[1]).toMatch(/node scripts\/edit\.ts/);
  });

  // Round 60 (the round-59-combo-windows report point 3): the probes, where most diagnosis questions are answered first.
  it("reads every probe under scripts/probes/ and finds the window probe the report asked for", () => {
    const usage = (zmdlogs as unknown as { usage: string }).usage;
    const scripts = allScriptEntries();
    expect(scripts.some((e) => e.command === "node scripts/probes/timing/combo-order.ts")).toBe(true);
    expect(scripts.filter((e) => e.command.startsWith("node scripts/probes/") && !e.command.includes(" --")).length).toBeGreaterThan(100);
    expect(whichView("window openings passed over by another operator's press", usage, { scripts }).split("\n")[1]).toMatch(/node scripts\/probes\/timing\/window-openers\.ts/);
  });

  // Round 66 (the round-65-speed-friction report point 2): "allocate" missed the allocation probe's "allocates".
  it("meets a word's forms by its stem, and finds the allocation profile for the report's question", () => {
    for (const w of ["allocate", "allocates", "allocated", "allocating", "allocation", "allocations"]) expect(stem(w), w).toBe("allocat");
    for (const w of ["fire", "fired", "firing", "fires"]) expect(stem(w), w).toBe("fir");
    expect(stem("applies")).toBe("apply");
    expect(stem("stops")).toBe("stop");
    const usage = (zmdlogs as unknown as { usage: string }).usage;
    const top = whichView("where does a rule run allocate memory, GC", usage, { scripts: allScriptEntries() }).split("\n").slice(1, 5).join("\n");
    expect(top).toMatch(/scripts\/profile\.ts --alloc|scripts\/probes\/planning\/allocations\.ts/);
  });
});
