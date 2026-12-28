// The searches keep replacing the lists in examples/, so a test that counts on what one of them says fails for whoever
// searches next (round 126: five of tests/slot.test.ts; that report's point 7). A test that needs a list of a certain shape
// has a fixed one: tests/helpers/rule-lists.ts fixedRules. Whoever reads an example's list is here with why any list will do.
// scans: tests/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { codeLines } from "./helpers/code-text.ts";

const CORE = "the core and the engine are compared, or the core with itself: it holds for every list";
const NAMES = "names files, reads none";

const READERS: Readonly<Record<string, string>> = {
  "tests/rule-searches.test.ts": "its path in a forms file's text; the list is only read",
  "tests/gearloop.test.ts": NAMES,
  "tests/guided-ab.test.ts": "that the script finds the example lists, and that a weakened one isn't its original",
  "tests/helpers/start-check.ts": "whatever startsNow allows, earliestStart does: it holds for every list",
  "tests/lean-border.test.ts": "the core refuses changed models; the list only plays the fight",
  "tests/lean-comparison.test.ts": CORE,
  "tests/lean-contribution.test.ts": "sums that hold for every list",
  "tests/lean-principles.test.ts": "the core's source and speed; the list only plays the fight",
  "tests/lean-rulefight.test.ts": CORE,
  "tests/lean-tools.test.ts": CORE,
  "tests/lean-tries.test.ts": CORE,
  "tests/policy-checks.test.ts": "it is about the example lists: each passes the example checks",
  "tests/policy-stepping.test.ts": "both ways of stepping play the same fight, whatever the list",
  "tests/policy.test.ts": "that each example list plays, and that a button shows one skill whatever the list",
  "tests/probe-api.test.ts": "that readRules resolves operators, whatever the rules",
  "tests/rules-cli.test.ts": "a report against runs of the same list, and the form example files are written in",
  "tests/searchstarts.test.ts": "that a list at a commit is read, and searched once for each luck",
  "tests/slot-run.test.ts": "what the command refuses, and who has a row",
  "tests/slot.test.ts": "that each example list is carried over to anybody; what a list says is read from fixed ones",
  "tests/slow/lean-builds.test.ts": CORE,
  "tests/slow/lean-comparison.test.ts": CORE,
  "tests/slow/lean-mutations.test.ts": "the team alone: its list is a fixed one",
  "tests/slow/lean-random-lists.test.ts": CORE,
  "tests/slow/lean-same.test.ts": CORE,
  "tests/team-ab.test.ts": NAMES,
  "tests/team-pages.test.ts": "its pages are its own, with lists of the test's; of the real pages it reads the names of their cases",
  "tests/test-inputs.test.ts": NAMES,
  "tests/testlock.test.ts": NAMES,
};

/** A path to one, or what reads them: scripts/lean-fights.ts readFight, exampleteams.ts exampleTeams, guided-ab.ts allCases, a team page. */
const READS = /\bexamples\b.*\.rules\.json|\b(?:readFight|exampleTeams|allCases|TeamPage)\(/;

it("each test that reads an example's rule list says why any list will do", () => {
  const root = new URL("..", import.meta.url).pathname;
  const files = readdirSync(join(root, "tests"), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
  const readers = files.map((file) => `tests/${file}`).filter((file) => codeLines(readFileSync(join(root, file), "utf8"), READS).length > 0);
  const fix = "a list of a fixed shape: tests/helpers/rule-lists.ts fixedRules; else a line in READERS with why any list will do";
  expect(readers.sort(), fix).toEqual(Object.keys(READERS).sort());
});
