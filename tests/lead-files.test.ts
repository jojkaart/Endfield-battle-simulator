// scripts/lead-files.ts (round 13, damage-factors report point 1): the code files of the commits naming a lead, for the
// lead's file split. Pure: a synthetic history.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sharedCliLines, sharedCliModules, briefFiles, checkFilesLine, commandModule, commandSources, exportedDeclarations, filesLineFlags, holderFields, holderPattern, KINDS, kindsFor, mayTouchLine, namedImports, profileSourceFiles, RECORD_PATHS, recordPath, writerPattern } from "../scripts/lead-files.ts";
import { execFileSync } from "node:child_process";
import { changedFunctions, declaredIn, FAMILIES, FAMILY_DIRS, NO_FAMILY, withDefaults, withFamilyMembers, familyCounts, isCode, leadFiles, parseSplit, splitSpans, unclaimedFiles, unheldFamilyFiles } from "../scripts/lead-files.ts";
import { HOLDOUT_PATHSPECS } from "../scripts/holdout-paths.ts";
import { ROOT } from "./logverdicts.ts";
import { declaredNames } from "../scripts/check-links.ts";

// Round 64 (the round-63-estella-akekuri report point 2): Estella's own-hit fix belonged in status.ts OWN_HIT_SEES,
// a file no earlier Estella commit touched.
describe("lead-files' rule kinds", () => {
  it("keeps each kind's declaration in its file", () => {
    expect(KINDS.length).toBeGreaterThan(20);
    const gone = KINDS.filter((k) => {
      if (!existsSync(join(ROOT, k.file))) return true;
      const text = readFileSync(join(ROOT, k.file), "utf8");
      return /^[A-Za-z_$][\w$]*$/.test(k.declaration) ? !declaredNames(text).has(k.declaration) : !text.includes(`"${k.declaration}"`);
    });
    expect(gone.map((k) => `${k.kind}: ${k.file} ${k.declaration}`), "a kind whose file or declaration moved: update docs/lead-families.json `kinds`").toEqual([]);
    expect(KINDS.filter((k) => !k.words.length).map((k) => k.kind)).toEqual([]);
  });

  it("names the kinds a term's words start, case aside", () => {
    const kinds = [
      { kind: "own hit", words: ["own hit"], file: "packages/engine/src/status.ts", declaration: "OWN_HIT_SEES" },
      { kind: "twins", words: ["twin"], file: "packages/logs/src/twins.ts", declaration: "TWIN_RULES" },
    ];
    expect(kindsFor(["a status's Own Hit", "Estella"], kinds).map((k) => k.declaration)).toEqual(["OWN_HIT_SEES"]);
    expect(kindsFor(["status twins"], kinds).map((k) => k.declaration)).toEqual(["TWIN_RULES"]);
    expect(kindsFor(["entwined", "0c14"], kinds)).toEqual([]);
    expect(kindsFor(["a status's own hit"]).map((k) => `${k.file} ${k.declaration}`)).toContain("packages/engine/src/status.ts OWN_HIT_SEES");
  });

  it("names the engine's press-order homes for a lead about the unaided simulation (round 68)", () => {
    // The round-67-world-hold report point 4: Typhoeus's unaided loss sat in timing.ts windowsAhead, which no earlier
    // unaided commit touched, so neither brief named its owner.
    const homes = (term: string) => kindsFor([term]).map((k) => `${k.file} ${k.declaration}`);
    for (const term of ["unaided", "why is the unaided simulation short", "combo order"]) {
      expect(homes(term), term).toContain("packages/engine/src/timeline/timing.ts windowsAhead");
    }
    expect(homes("unaided")).toEqual(expect.arrayContaining(["packages/engine/src/timeline/timing.ts gatesFrom", "packages/engine/src/timeline/buttons.ts attackInputSkill"]));
  });
});

// Round 52 (the round-50-views-records report point 1): an engine record's path, each step found by its declaration.
describe("lead-files --profile (round 56)", () => {
  it("names the files of the top inclusive functions of the checkout's code, by their costliest function", () => {
    const e = (name: string, file: string, ms: number) => ({ name, file, line: 1, ms });
    const s = { totalMs: 100, self: [], inclusive: [e("main", "packages/cli/src/cli.ts", 90), e("readFileSync", "node:fs", 80), e("situationAt", "packages/engine/src/timeline/situation.ts", 60), e("earliest", "packages/engine/src/timeline/situation.ts", 40), e("leaf", "packages/engine/src/x.ts", 10)] };
    expect(profileSourceFiles(s, 3)).toEqual([
      { file: "packages/cli/src/cli.ts", ms: 90, functions: ["main"] },
      { file: "packages/engine/src/timeline/situation.ts", ms: 60, functions: ["situationAt", "earliest"] },
    ]);
  });
});

// Round 62 (the round-60-lock-team-ab-rules report point 2): "packages/data (the scenario reader)" lived in packages/cli.
describe("lead-files --files-line", () => {
  const checkout = {
    exists: (p: string) => (["packages/data", "packages/logs/src"].includes(p) ? ("dir" as const) : ["scripts/team-ab.ts", "packages/engine/src/timeline/landing.ts", "packages/engine/src/timeline/state.ts", "tests/team-ab.test.ts"].includes(p) ? ("file" as const) : null),
    declaring: (n: string) => ({ readScenario: ["packages/cli/src/simulate.ts"], runActions: ["packages/engine/src/timeline/actions.ts"], comboWindow: ["packages/engine/src/timeline/resources.ts"], parseRules: ["scripts/team-ab.ts"] })[n] ?? [],
    mentions: (p: string, n: string) => (p === "scripts/team-ab.ts" && n === "parseRules") || (p.endsWith("state.ts") && n === "comboWindow"),
  };
  it("flags a package named alone, a missing path and a name its file never mentions, with the declaring files", () => {
    expect(filesLineFlags("- **Files:** packages/data (the scenario reader's readScenario), scripts/team-ab.ts (parseRules beside a JSON reader), tests/team-ab.test.ts.", checkout)).toEqual(["packages/data: a package named alone, no file; readScenario is declared in packages/cli/src/simulate.ts"]);
    expect(filesLineFlags("packages/engine/src/timeline/landing.ts (openCombo's runActions), packages/engine/src/timeline/state.ts (comboWindow), scripts/nope.ts", checkout)).toEqual(["packages/engine/src/timeline/landing.ts: runActions is declared in packages/engine/src/timeline/actions.ts", "scripts/nope.ts: no such file or folder (a new one? say so)"]);
    // A glob, a folder that isn't a package, a plain lowercase word: no flag.
    expect(filesLineFlags("packages/logs/src/*.ts (views.ts first), tests/helpers/ (a comparer), scripts/team-ab.ts (the `replays`)", { ...checkout, exists: (p) => (p === "tests/helpers" ? "dir" : checkout.exists(p)) })).toEqual([]);
    // This checkout: the report's own episode.
    expect(checkFilesLine("packages/data (readScenario)")).toEqual(["packages/data: a package named alone, no file; readScenario is declared in packages/cli/src/simulate.ts"]);
  });
});

describe("lead-files --record", () => {
  const grep = (pattern: string, word: boolean, under: readonly string[] = ["packages"]) => (execFileSync("git", ["grep", "--untracked", "-l", word ? "-w" : "-E", word ? "-F" : "-e", pattern, "--", ...under, ":!scripts/lead-files.ts", ...HOLDOUT_PATHSPECS], { cwd: ROOT, encoding: "utf8" }) || "").split("\n").filter(Boolean).sort();
  it("finds every step's file in this checkout (a declaration that moves keeps its step right; none may go missing)", () => {
    for (const kind of Object.keys(RECORD_PATHS)) {
      const r = recordPath(kind, grep);
      expect(r.steps.filter((s) => !s.files.length).map((s) => `${kind}: ${s.what}`), "a RECORD_PATHS step whose declaration no packages file has: update its decl").toEqual([]);
    }
    const state = recordPath("state", grep);
    expect(state.files).toEqual(expect.arrayContaining(["packages/engine/src/timeline/state.ts", "packages/engine/src/timeline/statekey.ts", "tests/state-key.test.ts", "packages/logs/src/buffreplay.ts"]));
    // Round 56 (the round-55-laevatain report point 2): a PendingHit field's key rule sits beside STATE_KEY, not in planning/.
    const scheduled = recordPath("scheduled", grep).files;
    expect(scheduled).toEqual(expect.arrayContaining(["packages/engine/src/timeline/state.ts", "packages/engine/src/buffs.ts", "packages/engine/src/timeline/statekey.ts"]));
    expect(scheduled.filter((f) => f.includes("/planning/"))).toEqual([]);
    const probe = recordPath("probe", grep).files;
    expect(probe).toEqual(expect.arrayContaining(["packages/logs/src/buffreplay.ts", "packages/logs/src/replayrun.ts", "packages/logs/src/counterfactual.ts"]));
    expect(probe.filter((f) => f.startsWith("packages/cli/"))).toEqual([]);
    // Round 66 (the round-64-log-views report point 2): a kept record kind's five files of three owners; the views
    // reading kept records now are examples, never the brief's line.
    const kept = recordPath("kept", grep);
    expect(kept.files).toEqual(["packages/logs/src/measuredrecords.ts", "packages/cli/src/measured.ts", "scripts/measured-records.ts", "scripts/measure-jobs/entry.ts", "scripts/measure-format.ts", "tests/measured-records.test.ts"]);
    expect(kept.steps.at(-1)?.files).toContain("packages/cli/src/commands/zmdlogs/gates.ts");
  });

  // The round-70-friction-docs report point 2: the brief line is pasted as it is, so --files-line passes every path.
  it("prints the brief's line with whole paths that --files-line finds in the checkout", () => {
    for (const spec of ["type:ChainStep", "state:comboWindow", "probe"]) {
      const line = briefFiles(recordPath(spec, grep).files);
      expect(line).toMatch(/packages\/engine\/src\/|packages\/logs\/src\//);
      expect(checkFilesLine(line).filter((f) => /no such file/.test(f)), spec).toEqual([]);
    }
  });

  // Round 62 (the round-60-records-paperwork report point 1): a brief named landing.ts where actions.ts opens a window.
  it("lists a state field's writers first, by an assignment's grep", () => {
    const state = recordPath("state:comboWindow", grep);
    expect(state.field?.writers).toEqual(expect.arrayContaining(["packages/engine/src/timeline/actions.ts", "packages/engine/src/timeline/casting.ts"]));
    expect(state.field?.writers).not.toContain("packages/engine/src/timeline/statekey.ts");
    expect(state.files[0]).toBe(state.field?.writers?.[0]);
    const re = new RegExp(writerPattern("comboWindow"));
    for (const w of ["st = { ...st, comboWindow: { ...st.comboWindow } };", "    comboWindow: {},", "return { ...out, comboWindow };", "s.comboWindow[k] = w;"]) expect(re.test(w), w).toBe(true);
    for (const r of ["  readonly comboWindow: Readonly<Record<string, number>>;", "  comboWindow: (w, env) => w,", "const w = st.comboWindow[key];", "if (s.comboWindow === false) x();"]) expect(re.test(r), r).toBe(false);
  });

  // Round 68 (the round-66-lock report point 3): a Ticket field's brief named its readers, and measure.ts's
  // runLockedAsync call wrote it.
  it("lists a lock ticket's makers and a field's writers under scripts/, its naming files among the lock's", () => {
    const ticket = recordPath("ticket:expected", grep);
    expect(ticket.files).toEqual(expect.arrayContaining(["scripts/testlock.ts", "scripts/measure-queue.ts", "scripts/premerge.ts", "tests/testlock.test.ts"]));
    expect(ticket.field?.writers?.length).toBeGreaterThan(0);
    const steps = new Set(ticket.steps.flatMap((s) => s.files));
    expect(ticket.field?.files.filter((f) => !steps.has(f))).toEqual([]);
    // Round 70 (the round-68-measure-lock report point 5): the header named testlock.ts after the Ticket moved; each
    // record's header names the file its declaration's search finds.
    for (const kind of [...Object.keys(RECORD_PATHS), "type:ChainStep"]) {
      const r = recordPath(kind, grep);
      if (r.about.includes("(scripts/") || r.about.includes("(packages/")) expect(r.about, kind).toContain(`(${r.steps[0]?.files.join(", ")})`);
    }
    expect(ticket.about).toContain("Ticket (scripts/lockqueue.ts)");
  });

  // Round 70 (the round-69-cast-locks report point 4): ChainStep.windowEnd needed state.ts and clock.ts's field-by-field
  // copy, and the brief named statekey.ts alone.
  it("lists a sub-record's declaration, the records holding it and the files naming it (type:<Name>)", () => {
    const chain = recordPath("type:ChainStep", grep);
    expect(chain.about).toContain("ChainStep (packages/engine/src/timeline/state.ts)");
    expect(chain.steps[1]?.files).toEqual(["packages/engine/src/timeline/state.ts"]);
    expect(chain.files).toEqual(expect.arrayContaining(["packages/engine/src/timeline/state.ts", "packages/engine/src/timeline/clock.ts", "packages/engine/src/timeline/timing.ts", "packages/engine/src/timeline/statekey.ts"]));
    expect(chain.field).toBeUndefined();
    expect(() => recordPath("type", grep)).toThrow(/type:ChainStep/);
    expect(() => recordPath("type:Chain Step", grep)).toThrow(/a type's name/);
  });

  // Round 73 (the round-72-enemy-clock report point 1): context.ts enemyActionsOf reads `scenario.enemyActions` and
  // never names EnemyActionSpec, so the type's files left it out of the brief.
  it("adds the files reading a holder's field (type:<Name> with lines)", () => {
    const lines = (pattern: string, under: readonly string[]) => (execFileSync("git", ["grep", "--untracked", "-h", "-E", "-e", pattern, "--", ...under, ":!scripts/lead-files.ts", ...HOLDOUT_PATHSPECS], { cwd: ROOT, encoding: "utf8" }) || "").split("\n").filter(Boolean);
    const spec = recordPath("type:EnemyActionSpec", grep, lines);
    const readers = spec.steps.find((s) => s.what.startsWith("the files reading a holder's field"));
    expect(readers?.what).toContain(".enemyActions");
    expect(readers?.files).toContain("packages/engine/src/timeline/context.ts");
    expect(readers?.files.every((f) => f.endsWith(".ts"))).toBe(true);
    expect(spec.files).toContain("packages/engine/src/timeline/context.ts");
    // Without lines (a fake grep's test), the step isn't there.
    expect(recordPath("type:EnemyActionSpec", grep).steps.map((s) => s.what).filter((w) => w.includes("holder's field"))).toEqual([]);
    // A field typed with the record or a list of it holds it; one typed with a member of it doesn't.
    const re = new RegExp(holderPattern("EnemyActionSpec"));
    for (const l of ["  readonly enemyActions?: readonly EnemyActionSpec[];", "  spec: EnemyActionSpec;", "  readonly next?: EnemyActionSpec"]) expect(re.test(l), l).toBe(true);
    for (const l of ['  readonly kind: EnemyActionSpec["kind"];', "  readonly other: EnemyActionSpecs;"]) expect(re.test(l), l).toBe(false);
    expect(holderFields(["  readonly enemyActions?: readonly EnemyActionSpec[];", "  spec: EnemyActionSpec;", "  spec?: EnemyActionSpec;"])).toEqual(["enemyActions", "spec"]);
  });

  it("adds the files naming a field, and refuses an unknown kind", () => {
    const fake = (p: string, word: boolean) => (word ? [`named:${p}`] : [`decl:${p.slice(0, 12)}`]);
    expect(recordPath("probe:orderAt", fake).field).toEqual({ name: "orderAt", files: ["named:orderAt"] });
    expect(recordPath("state:comboWindow", fake).field?.writers).toEqual([`decl:${writerPattern("comboWindow").slice(0, 12)}`]);
    expect(() => recordPath("window", fake)).toThrow(/state, probe/);
  });
});

describe("lead-files", () => {
  it("counts the code files of the commits whose message names each term, most first", () => {
    const log = [
      { commit: "a", message: "0c14: Si's away press", files: ["packages/logs/src/buffreplay.ts", "docs/open-problems.md", "tests/snapshots/log-verdicts.json"] },
      { commit: "b", message: "The check: 0C14's Crush", files: ["packages/logs/src/enginecheck.ts", "packages/logs/src/buffreplay.ts", "tests/buffreplay.test.ts"] },
      { commit: "c", message: "kits: Ember", files: ["packages/data/kits/operators/ember.json", "fixtures/pending/zmdlogs-x.json"] },
    ];
    const got = leadFiles(log, ["0c14", "ember", "nothing"]);
    expect(got.get("0c14")).toEqual({ commits: 2, files: [["packages/logs/src/buffreplay.ts", 2], ["packages/logs/src/enginecheck.ts", 1], ["tests/buffreplay.test.ts", 1]] });
    expect(got.get("ember")?.files).toEqual([["packages/data/kits/operators/ember.json", 1]]);
    expect(got.get("nothing")).toEqual({ commits: 0, files: [] });
    expect(isCode("tests/snapshots/kits.json")).toBe(false);
    expect(isCode("scripts/measure.ts")).toBe(true);
  });

  it("lists every family's files, each of which exists (--family; round 15)", () => {
    for (const [name, files] of Object.entries(FAMILIES)) for (const f of files) expect(existsSync(join(ROOT, f)), `${name}: ${f}`).toBe(true);
    expect(FAMILIES["replay"]).toContain("packages/logs/src/castassembly.ts");
  });

  // Round 32 (the round-33-typhoeus report point 3): ultimateevent.ts, split from castassembly.ts, sat in no family.
  it("puts every file of the family directories in a family or in NO_FAMILY with why", () => {
    const listed = new Set([...Object.values(FAMILIES).flat(), ...Object.keys(NO_FAMILY)]);
    for (const dir of FAMILY_DIRS) for (const f of readdirSync(join(ROOT, dir)).filter((x) => x.endsWith(".ts"))) expect(listed.has(`${dir}/${f}`), `${dir}/${f}: add it to a family of docs/lead-families.json (or noFamily with why)`).toBe(true);
    expect(FAMILIES["placement"]).toContain("packages/logs/src/ultimateevent.ts");
  });

  // Round 40 (the round-36-friction-b report point 1): a new module in an agent's own package needs no line in the
  // families' file, which a brief may give another agent.
  it("puts a file no family lists into its directory's first matching default family", () => {
    const data = { families: { views: ["p/src/a.ts"], check: ["p/src/b.ts"] }, noFamily: { "p/src/index.ts": "exports" }, defaults: [{ dir: "p/src", name: "check", family: "check" }, { dir: "p/src", family: "views" }] };
    const got = withDefaults(data, ["p/src/a.ts", "p/src/index.ts", "p/src/newcheck.ts", "p/src/owneffects.ts", "p/src/sub/deep.ts", "q/x.ts"]);
    expect(got.families).toEqual({ views: ["p/src/a.ts", "p/src/owneffects.ts"], check: ["p/src/b.ts", "p/src/newcheck.ts"] });
    expect(got.defaulted).toEqual(["p/src/newcheck.ts", "p/src/owneffects.ts"]);
  });

  it("adds a split's new files to the families of its source (split-module.ts)", () => {
    const data = { about: "", notes: { a: "why" }, families: { a: ["x/one.ts", "x/two.ts"], b: ["x/two.ts"], c: ["x/three.ts"] }, noFamily: {} };
    const out = withFamilyMembers(JSON.stringify(data, null, 2), "x/two.ts", ["x/new.ts"]);
    expect(out && JSON.parse(out)).toEqual({ ...data, families: { a: ["x/one.ts", "x/two.ts", "x/new.ts"], b: ["x/two.ts", "x/new.ts"], c: ["x/three.ts"] } });
    expect(out?.split("\n")).toContain('      "x/new.ts"');
    expect(withFamilyMembers(JSON.stringify(data), "x/none.ts", ["x/new.ts"])).toBeNull();
  });

  // Round 66 (the round-64-check-links report point 3): withFamilyMembers rewrites the file whole, so a hand-formatted
  // line would be reflowed in the next split's commit.
  it("keeps docs/lead-families.json in the shape withFamilyMembers writes", () => {
    const text = readFileSync(join(ROOT, "docs/lead-families.json"), "utf8");
    expect(text, "write docs/lead-families.json with JSON.stringify(data, null, 2) and a newline: split-module.ts rewrites it so (lead-files.ts withFamilyMembers)").toBe(`${JSON.stringify(JSON.parse(text), null, 2)}\n`);
  });

  // Round 19 (the break follow-ups report point 1): a lead whose earlier fixes touched two agents' files is SHARED.
  it("says which agents of a split a lead's files fall to (--split)", () => {
    const split = [parseSplit("a=family:holds"), parseSplit("b=packages/logs/src/logcasts.ts,packages/logs/src/castpairs.ts")];
    expect(split[0]?.files).toContain("packages/logs/src/holds.ts");
    const found = new Map([
      ["break", { files: [["packages/logs/src/holds.ts", 3], ["packages/logs/src/logcasts.ts", 2], ["tests/holds.test.ts", 1]] as [string, number][] }],
      ["slug", { files: [["packages/logs/src/holds.ts", 1]] as [string, number][] }],
    ]);
    const spans = splitSpans(found, split);
    expect(spans.get("break")).toEqual({ agents: [["a", 3], ["b", 2]], shared: true });
    expect(spans.get("slug")).toEqual({ agents: [["a", 1]], shared: false });
    expect(() => parseSplit("a=family:nope")).toThrow(/no family nope/);
    // Round 26 (the several-targets report point 2): the term's source files nobody holds, for "may touch with a note".
    const free = [["packages/logs/src/landingpairs.ts", 4], ["packages/logs/src/holds.ts", 3], ["tests/x.test.ts", 2], ["packages/logs/src/replayrun.ts", 1]] as [string, number][];
    expect(unclaimedFiles(free, split)).toEqual([["packages/logs/src/landingpairs.ts", 4], ["packages/logs/src/replayrun.ts", 1]]);
    expect(FAMILIES["replay"]).toContain("packages/logs/src/landingpairs.ts");
    // Round 29 (the round-30 team-buffs report point 2): the replay and placement files nobody holds, whatever the history.
    const unheld = unheldFamilyFiles([{ files: ["packages/logs/src/buffreplay.ts", "packages/logs/src/logcasts.ts"] }]);
    expect(unheld).toContain("packages/logs/src/castassembly.ts");
    expect(unheld).toContain("packages/logs/src/replaysteps.ts");
    expect(unheld).not.toContain("packages/logs/src/buffreplay.ts");
    expect(unheld).not.toContain("packages/logs/src/logcasts.ts");
    expect(unheld).not.toContain("packages/logs/src/holds.ts");
  });
});

describe("lead-files by family (round 24)", () => {
  it("counts the commits naming a term per family of the files they touched, other for the rest", () => {
    // The combo-openers report point 3: a "placement lead" was fixed in the replay's makeCast.
    const log = [
      { message: "openers: makeCast takes the window", files: ["packages/logs/src/replayrun.ts", "tests/x.test.ts"] },
      { message: "openers: the INSIDE words", files: ["packages/logs/src/decisionsview.ts", "packages/logs/src/replayrun.ts"] },
      { message: "openers: a script", files: ["scripts/probes/x.ts"] },
      { message: "openers: docs", files: ["docs/x.md"] },
      { message: "something else", files: ["packages/logs/src/logcasts.ts"] },
    ];
    expect(familyCounts(log, "Openers")).toEqual([["replay", 2], ["other", 1], ["views", 1]]);
  });
});

// Round 25 (the same-ms report point 1): the functions a lead's commits changed, for a brief that shares one.
describe("lead-files --functions", () => {
  it("names each hunk's enclosing declaration, else one its lines make", () => {
    expect(declaredIn("export function runActions(ctx: TimelineContext): TimelineState {")).toBe("runActions");
    expect(declaredIn("const landNow = (p: PendingHit) => {")).toBe("landNow");
    expect(declaredIn("  if (x) {")).toBeNull();
    const diff = [
      "diff --git a/packages/engine/src/timeline/actions.ts b/packages/engine/src/timeline/actions.ts",
      "@@ -10 +10 @@ export function runActions(ctx: TimelineContext): TimelineState {",
      "-  a",
      "+  b",
      "@@ -40,0 +41,3 @@ const x = 1;",
      "+export function landNow(): void {",
      "+}",
      "diff --git a/docs/x.md b/docs/x.md",
      "@@ -1 +1 @@ function notCode() {",
    ].join("\n");
    expect(changedFunctions(diff)).toEqual(["packages/engine/src/timeline/actions.ts:runActions", "packages/engine/src/timeline/actions.ts:landNow"]);
  });
});

// Round 50 (the round-48-views-and-records report point 1, the round-49-statuses report point 2).
describe("lead-files --command and the brief's line", () => {
  it("finds a command's or view's module", () => {
    const have = new Set(["packages/cli/src/commands/kit.ts", "packages/cli/src/commands/zmdlogs/raw.ts"]);
    const exists = (f: string) => have.has(f);
    expect(commandModule("zmdlogs raw", exists)).toBe("packages/cli/src/commands/zmdlogs/raw.ts");
    expect(commandModule("raw", exists)).toBe("packages/cli/src/commands/zmdlogs/raw.ts");
    expect(commandModule("kit", exists)).toBe("packages/cli/src/commands/kit.ts");
    expect(commandModule("nope", exists)).toBeNull();
    expect(commandModule("zmdlogs raw")).toBe("packages/cli/src/commands/zmdlogs/raw.ts");
  });
  it("reads its imports through the barrels to the declaring modules", () => {
    expect(exportedDeclarations("export function a() {}\nexport const b = 1;\nexport interface C {}\nconst d = 2;\nexport async function e() {}")).toEqual(["a", "b", "C", "e"]);
    expect(namedImports(`import { x, y as z, type T } from "@efsim/logs";\nimport { s } from "./subcommand.ts";`)).toEqual([{ from: "@efsim/logs", names: ["x", "y", "T"] }, { from: "./subcommand.ts", names: ["s"] }]);
    const texts: Record<string, string> = {
      "packages/cli/src/commands/zmdlogs/raw.ts": `import { formatRaw, readDevFixture } from "@efsim/logs";\nimport { subcommand } from "./subcommand.ts";`,
      "packages/logs/src/zmdraw.ts": "export function formatRaw() {}",
      "packages/logs/src/logs.ts": "export function readDevFixture() {}",
    };
    const sources = commandSources("packages/cli/src/commands/zmdlogs/raw.ts", (f) => texts[f] ?? "", () => ["packages/logs/src/zmdraw.ts", "packages/logs/src/logs.ts"]);
    expect(sources).toEqual([
      { file: "packages/logs/src/zmdraw.ts", names: ["formatRaw"] },
      { file: "packages/logs/src/logs.ts", names: ["readDevFixture"] },
      { file: "packages/cli/src/commands/zmdlogs/subcommand.ts", names: ["subcommand"] },
    ]);
  });
  // The round-70-unaided-variants report point 3: two agents added the same option name to one view.
  it("flags a CLI module two agents may add options to", () => {
    const U = "packages/cli/src/commands/zmdlogs/unaided.ts";
    const split = [parseSplit(`A=${U},packages/logs/src/unaided.ts`), parseSplit(`B=packages/logs/src/unaidedab.ts,~${U}`), parseSplit("C=packages/cli/src/commands/kit.ts")];
    expect(split[1]).toMatchObject({ files: ["packages/logs/src/unaidedab.ts"], mayTouch: [U] });
    expect(sharedCliModules(split)).toEqual([{ file: U, holders: ["A"], touchers: ["B"] }]);
    expect(sharedCliLines(sharedCliModules(split))[0]).toMatch(/^SHARED CLI module packages\/cli\/src\/commands\/zmdlogs\/unaided\.ts: held by A; may be touched by B: name each agent's new option names in both briefs/);
    // One every brief may touch: every agent that doesn't hold it.
    const casts = "packages/cli/src/commands/zmdlogs/casts.ts";
    expect(sharedCliModules(split, [casts])).toContainEqual({ file: casts, holders: [], touchers: ["A", "B", "C"] });
    // A module one agent alone holds or a logs file two touch: nothing.
    expect(sharedCliModules([parseSplit("A=packages/cli/src/commands/kit.ts"), parseSplit("B=~packages/logs/src/x.ts")])).toEqual([]);
  });

  it("prints the brief's may-touch line ready to paste", () => {
    expect(mayTouchLine(["packages/logs/src/castassembly.ts", "packages/logs/src/replayrun.ts", "packages/logs/src/castassembly.ts"])).toBe("May touch with a note (one function per commit, its message naming the other agent): packages/logs/src/castassembly.ts, packages/logs/src/replayrun.ts");
    const line = mayTouchLine(["packages/logs/src/castassembly.ts", "packages/engine/src/timeline/timing.ts"]);
    expect(checkFilesLine(line.slice(line.indexOf("): ") + 3))).toEqual([]);
    expect(mayTouchLine([])).toMatch(/^May touch with a note: none/);
  });
});
