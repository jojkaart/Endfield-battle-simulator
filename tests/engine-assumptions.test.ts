// The engine's own open readings (packages/engine/src/assumptions.ts, replay-assumptions.ts), switched like the kits' assumptions
// through TimelineOptions.assume: unique IDs, the defaults are the engine's rules, and each other reading does what it
// says.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, allAssumptions, apply, COMBO_CURVE, COMBO_CURVES, createContext, curveScales, ENGINE_ASSUMPTIONS, engineAssumption, engineReading, init, isReading, kitAssumptions, numericValue, readingFrames, readingProblem, TEAMMATE_PAUSE_FRAMES, timelineAssumptions, withCurveReading, type Build, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { parseAssume } from "../packages/cli/src/assume.ts";
import { assumptionNotes, assumptionSection, cheapestReaders } from "../packages/cli/src/commands/assumptions.ts";
import { headerChecks, registryChecks } from "../scripts/registry-checks.ts";

const data = loadGameData();
const read = (f: string) => JSON.parse(readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8")) as Build;
const laevatain = read("laevatain-forgeborn.json");
const gilberta = read("gilberta-usp02.json");
const G = gilberta.operator;

const scenario = (assume?: Record<string, string>): TimelineScenario => ({
  team: [laevatain, gilberta],
  target: { enemy: "eny_0051_rodin", level: 90 },
  durationFrames: 30 * 20,
  rotation: [],
  options: { crit: "never", teammateAttacks: true, ...(assume ? { assume } : {}) },
  controlled: laevatain.operator,
});

describe("the assumptions a result carries (rules.ts timelineAssumptions)", () => {
  it("say each reading they state in the registry's words for the run's own", () => {
    const stated = ["combo-window-cooldown", "teammate-start", "teammate-pause", "break-hold"];
    const lines = timelineAssumptions().join("\n");
    for (const id of stated) {
      const a = engineAssumption(id);
      expect(lines).toContain(a?.readings[a.default]);
    }
    expect(timelineAssumptions({ "combo-window-cooldown": "trigger" }).join("\n")).toContain("the window opens at the trigger");
    // A free value has no words of its own.
    expect(timelineAssumptions({ "teammate-pause": "5.2s" }).join("\n")).toContain("Its pause after a full chain: 5.2s (engine assumption teammate-pause, 5.2s).");
  });
});

/** The first pause between two of the teammate's chains (frames). */
function firstPause(sc: TimelineScenario): number {
  const ctx = createContext(data, sc);
  const casts = advance(ctx, init(ctx), sc.durationFrames).casts.filter((c) => c.operator === G && c.teammate);
  const head = casts.findIndex((c, i) => i > 0 && c.skill === `${G}_attack1`);
  return (casts[head]?.frame ?? 0) - (casts[head - 1]?.frame ?? 0);
}

describe("the engine's assumptions", () => {
  it("have IDs no kit assumption uses, and defaults among their readings", () => {
    const ids = allAssumptions(data).map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(kitAssumptions(data).length + ENGINE_ASSUMPTIONS.length).toBe(ids.length);
    for (const a of ENGINE_ASSUMPTIONS) expect(Object.keys(a.readings)).toContain(a.default);
  });

  // Round 19 (backlog after round 18, point 2): the evidence is in docs/design/assumptions.md, by id and reading.
  it("have their evidence in docs/design/assumptions.md under their own ids and readings, the registry one sentence each", () => {
    const notes = assumptionNotes();
    expect(notes.size).toBeGreaterThan(10);
    for (const [id, note] of notes) {
      const a = ENGINE_ASSUMPTIONS.find((x) => x.id === id);
      expect(a, `docs/design/assumptions.md: ## ${id} names no engine assumption`).toBeDefined();
      for (const r of note.readings.keys()) expect(Object.keys(a?.readings ?? {}), `## ${id}: no reading ${r}`).toContain(r);
    }
    // A reading's evidence belongs in the notes: the registry keeps a sentence (the longest at the split: 300 characters).
    const long = ENGINE_ASSUMPTIONS.flatMap((a) => Object.entries(a.readings).filter(([, t]) => t.length > 320).map(([r]) => `${a.id} ${r}`));
    expect(long).toEqual([]);
  });

  // Round 54 (the round-53-combo-windows report point 4): the kit assumptions' index, one line each; round 56 (the
  // round-54-tools report point 1): in the doc's last section, `# Kit assumptions`, where assumptionNotes stops.
  it("index every kit assumption in docs/design/assumptions.md's # Kit assumptions section, with a kit file and a test that exist", () => {
    const text = readFileSync(new URL("../docs/design/assumptions.md", import.meta.url), "utf8");
    const section = assumptionSection(text, "Kit assumptions");
    expect(section, "docs/design/assumptions.md: no `# Kit assumptions` section").not.toBe("");
    const indexed = new Map([...section.matchAll(/^- `([\w-]+)`: (chr_\w+\.json); (tests\/[\w./-]+\.test\.ts)/gm)].map((m) => [m[1] as string, { kit: m[2] as string, test: m[3] as string }]));
    const kits = kitAssumptions(data).map((a) => a.id).sort();
    expect([...indexed.keys()].sort(), "a kit assumption without its line in docs/design/assumptions.md's # Kit assumptions section (or a line naming none)").toEqual(kits);
    for (const [id, { kit, test }] of indexed) {
      expect(readFileSync(new URL(`../packages/data/kits/operators/${kit}`, import.meta.url), "utf8"), `${id}: ${kit}`).toContain(`"id": "${id}"`);
      expect(readFileSync(new URL(`../${test}`, import.meta.url), "utf8"), `${id}: ${test}`).toContain(id);
    }
  });

  it("read the engine's entries up to the first level-1 heading, so an index below it is no entry", () => {
    const text = ["# Title", "", "head", "", "## a", "why", "- `x`: one", "  more", "", "# Kit assumptions", "", "- `k`: chr_x.json; tests/k.test.ts.", "## b", "- `y`: two", ""].join("\n");
    const notes = assumptionNotes(text);
    expect([...notes.keys()]).toEqual(["a"]);
    expect(notes.get("a")?.readings.get("x")).toBe("one more");
    expect(assumptionSection(text, "Kit assumptions")).toContain("- `k`: chr_x.json");
    expect(assumptionSection(text, "Nothing")).toBe("");
  });

  // Round 58 (the round-56-engine-records report point 3): the cheapest development logs whose kept plain run read a
  // reading (measuredrecords.ts keptReplaySeconds' `read`), nothing replayed.
  it("list the cheapest development logs whose kept plain run reads a reading (--cheapest)", () => {
    const logs = ["aaaa", "bbbb", "cccc", "dddd", "eeee"].map((short) => ({ short, file: `/x/${short}.json` }));
    const costs = new Map([
      ["/x/aaaa.json", { seconds: 9.1, at: "this tree", read: ["combo-queue", "hidden-holds"] }],
      ["/x/bbbb.json", { seconds: 0.8, at: "this tree", read: ["combo-queue"] }],
      ["/x/cccc.json", { seconds: 0.2, at: "this tree", read: ["hidden-holds"] }],
      ["/x/dddd.json", { seconds: 3.0, at: "this tree", read: ["combo-queue"] }],
    ]);
    expect(cheapestReaders("combo-queue", logs, costs, 2).split("\n")).toEqual([
      "combo-queue: 3 of 4 development logs' plain runs read it (measure's kept answers at this tree's code); 1 log(s) without a kept answer that names its readings (`npm run measure` at this code keeps them); the cheapest 2:",
      "  bbbb  0.8 s  (at this tree)",
      "  dddd  3.0 s  (at this tree)",
    ]);
    expect(cheapestReaders("nothing-reads-it", logs, costs, 3)).toMatch(/^nothing-reads-it: 0 of 4 .*\n {2}none: a reading a guard keeps unread/);
  });

  // Round 58 (the round-57-combo-windows report point 5): a round's evidence as a bullet after the readings fails with
  // where it goes, the reading it follows named and the line as it would read there.
  it("say where a round's evidence goes when it is a line after the readings", () => {
    const text = ["# Title", "", "## a", "why", "- `x`: one", "- **Round 57, a scan:** 47 presses", ""].join("\n");
    expect(() => assumptionNotes(text)).toThrow(/under "- `x`:" as " {2}- \*\*Round 57, a scan:\*\* 47 presses"/);
    expect(assumptionNotes(text.replace("- **Round", "  - **Round")).get("a")?.readings.get("x")).toBe("one - **Round 57, a scan:** 47 presses");
  });

  // Round 21 (the tail-cut report point 5): lint:changed runs the two tests above when a registry file changed.
  it("are checked by lint:changed when a registry changes, by these tests' names", () => {
    const [c] = registryChecks(["packages/engine/src/replay-assumptions.ts", "README.md"]);
    expect(c?.test).toBe("tests/engine-assumptions.test.ts");
    for (const name of ["have IDs no kit assumption uses, and defaults among their readings", "have their evidence in docs/design/assumptions.md under their own ids and readings, the registry one sentence each"]) expect(new RegExp(c?.names ?? "^$").test(name)).toBe(true);
    // Round 28: a log source runs only the source-scan tests (round 27's own report point 3), never the registries'.
    // Round 60 (the round-59-cooldowns report point 1): every scan of packages/logs/src beside them.
    // Round 70 (the round-68-unaided report point 1): these scans among them, not the whole list, so a new scan needs no
    // edit here; and never a registry's own tests.
    const logSource = registryChecks(["packages/logs/src/views.ts"]).map((x) => x.test);
    expect(logSource).toEqual(expect.arrayContaining(["tests/fixture-data.test.ts", "tests/assumption-readers.test.ts", "tests/doc-links.test.ts", "tests/stops-source.test.ts", "tests/cast-event-readers.test.ts", "tests/log-clock-holds.test.ts", "tests/enemy-readers.test.ts", "tests/stage-factor-readers.test.ts", "tests/answer-cache.test.ts"]));
    expect(logSource).not.toContain("tests/engine-assumptions.test.ts");
    expect(logSource).not.toContain("tests/kit-view.test.ts");
    // A change to the registry itself runs the tests that read its answers (this one, test-inputs').
    expect(registryChecks(["scripts/registry-checks.ts"]).map((x) => `${x.test} ${x.names}`)).toEqual(expect.arrayContaining(["tests/engine-assumptions.test.ts are checked by lint:changed when a registry changes", "tests/test-inputs.test.ts source-scan tests' registry"]));
    // Round 72: and the known model errors' citations (the round-71-unaided-views report point 3), which read tests/ too.
    // Round 73 (the round-72-enemy-clock report point 3): among them, not the whole list, as for packages/logs/src
    // above; every test registering a scan of tests/ by its header (registry-checks.ts headerChecks) is there, so a new
    // one needs no edit here.
    const testsSource = registryChecks(["tests/x.test.ts"]).map((x) => x.test);
    expect(testsSource).toEqual(expect.arrayContaining(["tests/stage-factor-readers.test.ts", "tests/known-model-errors.test.ts"]));
    expect(testsSource).toEqual(expect.arrayContaining(headerChecks().filter((c) => c.files.some((p) => "tests/x.test.ts".startsWith(p))).map((c) => c.test)));
    // A tests/ file the assumptions index doesn't cite runs no registry test of its own.
    expect(testsSource).not.toContain("tests/engine-assumptions.test.ts");
    // Round 35 (the round-34-friction report point 4): a file added under a lead-files family directory, the family test.
    expect(registryChecks(["packages/logs/src/new.ts"], ["packages/logs/src/new.ts"]).map((x) => x.test)).toContain("tests/lead-files.test.ts");
    expect(registryChecks(["packages/engine/src/timeline/x.ts"], ["packages/engine/src/timeline/x.ts"]).map((x) => x.test)).toContain("tests/lead-files.test.ts");
    expect(registryChecks(["packages/logs/src/views.ts"], ["packages/cli/src/new.ts"]).map((x) => x.test)).not.toContain("tests/lead-files.test.ts");
    // Round 44 (the round-42-tools report point 1, the round-43-time-gates report point 4): the exports' printer list,
    // a new `.exact` reader (by the diff's added lines), the worker's blob.
    expect(registryChecks(["scripts/measure.ts"]).map((x) => x.test)).toContain("tests/holdout-blindness.test.ts");
    const exact = (f: string) => (f === "packages/logs/src/recordview.ts" ? ["  const v = landing.exact;"] : ["  const v = 1;"]);
    expect(registryChecks(["packages/logs/src/recordview.ts"], [], exact).map((x) => x.test)).toContain("tests/landing-value-readers.test.ts");
    expect(registryChecks(["packages/logs/src/views.ts"], [], exact).map((x) => x.test)).not.toContain("tests/landing-value-readers.test.ts");
    expect(registryChecks(["packages/engine/src/core.ts"], [], () => ["l.exact"]).map((x) => x.test)).not.toContain("tests/landing-value-readers.test.ts");
    // Round 66 (the round-65-test-time-friction report point 3): a test file the kit assumptions' index cites by path.
    const doc = (f: string) => (f === "docs/design/assumptions.md" ? "| typhoeus-sign-cooldown | … | tests/buffreplay-typhoeus-signs.test.ts |" : undefined);
    const index = (changed: string[]) => registryChecks(changed, [], () => [], doc).filter((x) => x.names === "index every kit assumption").length;
    expect(index(["tests/buffreplay-typhoeus-signs.test.ts"])).toBe(1);
    expect(index(["tests/buffreplay-typhoeus.test.ts"])).toBe(0);
    expect(index(["tests/buffreplay-typhoeus-signs.test.ts", "packages/data/kits/operators/x.json"])).toBe(1);
    const [blob] = registryChecks(["scripts/measure-worker.ts"]).filter((x) => x.test === "tests/answer-cache.test.ts");
    expect(new RegExp(blob?.names ?? "^$").test("knows the measure worker's text: a change to it decides ANSWER_FORMAT (scripts/measure-format.ts)")).toBe(true);
  });

  it("run under their defaults unless a scenario chooses", () => {
    expect(engineReading(scenario(), "teammate-pause")).toBe("6s");
    expect(engineReading(scenario({ "teammate-pause": "3.5s" }), "teammate-pause")).toBe("3.5s");
    expect(firstPause(scenario())).toBe(firstPause(scenario({ "teammate-pause": "6s" })));
    expect(firstPause(scenario({ "teammate-pause": "6.5s" })) - firstPause(scenario())).toBe(15);
  });

  it("teammate-pause=3.5s pauses the teammate for the old 3.5 s instead of 6 s", () => {
    const now = firstPause(scenario());
    const old = firstPause(scenario({ "teammate-pause": "3.5s" }));
    expect(now).toBeGreaterThanOrEqual(TEAMMATE_PAUSE_FRAMES);
    expect(old).toBeGreaterThanOrEqual(105);
    expect(now - old).toBe(TEAMMATE_PAUSE_FRAMES - 105);
  });

  // Round 68 (the round-67-teammates report point 1): a timer reading takes any value of its numeric range, so a grid
  // over it needs no registry edit; the named readings stay the documented ones.
  it("take a timer reading's free value inside its numeric range (teammate-pause=5.2s), and refuse one outside it", () => {
    for (const a of ENGINE_ASSUMPTIONS.filter((x) => x.numeric)) {
      const n = a.numeric;
      expect(n && n.min <= n.max, `${a.id}: numeric min above max`).toBe(true);
      expect(Object.keys(a.readings), `${a.id}: its default is a named reading`).toContain(a.default);
      // A named reading in the numeric form is inside the range, so `--assume` takes it either way.
      for (const r of Object.keys(a.readings)) if (numericValue(a, r) !== undefined) expect(isReading(a, r), `${a.id} ${r}`).toBe(true);
    }
    const pause = engineAssumption("teammate-pause");
    if (!pause) throw new Error("no teammate-pause");
    expect([isReading(pause, "5.2s"), isReading(pause, "12s"), isReading(pause, "12.5s"), isReading(pause, "156f"), isReading(pause, "x")]).toEqual([true, true, false, false, false]);
    expect(readingFrames("teammate-pause", "5.2s")).toBe(156);
    expect(readingFrames("teammate-pause", "6s")).toBe(TEAMMATE_PAUSE_FRAMES);
    expect(readingFrames("teammate-start", "reach")).toBeUndefined();
    expect(readingFrames("break-hold", "14f"), "an assumption without numeric reads no number").toBeUndefined();
    expect(parseAssume(data, ["teammate-pause=5.2s"])).toEqual({ "teammate-pause": "5.2s" });
    expect(() => parseAssume(data, ["teammate-pause=20s"])).toThrow(/or any 0s–12s/);
    expect(() => createContext(data, scenario({ "teammate-pause": "20s" }))).toThrow(/no reading 20s/);
    // Round 70 (the round-68-engine report point 2): the one check every reader of --assume / --variant makes.
    const known = allAssumptions(data);
    expect(readingProblem(known, "teammate-pause", "5.2s")).toBeNull();
    expect(readingProblem(known, "teammate-pause", "20s")).toMatch(/^assumption teammate-pause has no reading 20s \(.*or any 0s–12s\)$/);
    expect(readingProblem(known, "no-such", "x")).toMatch(/^no kit or engine rule has an assumption no-such \(.*teammate-pause/);
    expect(() => parseAssume(data, ["teammate-pause=20s"])).toThrow(/^--assume teammate-pause=20s: assumption teammate-pause has no reading 20s/);
    expect(firstPause(scenario({ "teammate-pause": "5.2s" })) - firstPause(scenario())).toBe(156 - TEAMMATE_PAUSE_FRAMES);
    expect(firstPause(scenario({ "teammate-pause": "6.5s" }))).toBe(firstPause(scenario({ "teammate-pause": "6.50s" })));
    const firstStep = (sc: TimelineScenario) => {
      const ctx = createContext(data, sc);
      return advance(ctx, init(ctx), sc.durationFrames).casts.find((c) => c.operator === G && c.teammate)?.frame;
    };
    expect((firstStep(scenario({ "teammate-start": "4s" })) ?? 0) - (firstStep(scenario({ "teammate-start": "3.5s" })) ?? 0)).toBe(15);
  });

  it("battle-sub-skills=main-only: Si's Initial and Final Stroke give no Yinglung's Edge layer; her battle skill does", () => {
    const si = read("si-jade-vessel.json");
    const edges = (assume?: Record<string, string>) => {
      const sc: TimelineScenario = {
        team: [si],
        target: { enemy: "eny_0051_rodin", level: 90 },
        durationFrames: 30 * 12,
        rotation: ["normal_skill", "normal_skill_1", "normal_skill_2"].map((s) => ({ operator: si.operator, skill: `${si.operator}_${s}` })),
        options: { crit: "never", ...(assume ? { assume } : {}) },
        controlled: si.operator,
      };
      const ctx = createContext(data, sc);
      const end = advance(ctx, sc.rotation.reduce((st, a) => apply(ctx, st, a), init(ctx)), sc.durationFrames);
      expect(end.casts.map((c) => c.skill.replace(`${si.operator}_`, ""))).toEqual(["normal_skill", "normal_skill_1", "normal_skill_2"]);
      return end.buffs.filter((b) => b.id === "suit_atk02.edge").length;
    };
    expect(edges()).toBe(3);
    expect(edges({ "battle-sub-skills": "main-only" })).toBe(1);
  });

  it("are refused when unknown, and taken by --assume", () => {
    expect(() => createContext(data, scenario({ "no-such-thing": "x" }))).toThrow(/no kit or engine rule has an assumption no-such-thing/);
    expect(() => createContext(data, scenario({ "control-immunity": "sometimes" }))).toThrow(/has no reading sometimes/);
    expect(parseAssume(data, ["control-immunity=bosses"])).toEqual({ "control-immunity": "bosses" });
  });
});

describe("combo-curve: the ComboSkill slow-down's guessed curve as a reading (timeline/curves.ts)", () => {
  const combo = "chr_0032_lizhiyan_combo_skill";
  const slowdown = (d: typeof data) => d.skills[combo]?.timing?.slowdowns.find((x) => x.curve === COMBO_CURVE);
  it("the compiler keeps the curve's name and samples the guess; the default reading is the data itself", () => {
    const s = slowdown(data);
    expect(s).toBeDefined();
    expect(s?.scales).toEqual(curveScales(COMBO_CURVES["guess"] as (t: number) => number, s?.scales.length ?? 0));
    expect(withCurveReading(data, {})).toBe(data);
    expect(withCurveReading(data, { "combo-curve": "guess" })).toBe(data);
  });

  it("another reading resamples every ComboSkill slow-down (memoised, idempotent) and leaves the rest", () => {
    const flat = withCurveReading(data, { "combo-curve": "flat" });
    expect(flat).not.toBe(data);
    expect(withCurveReading(data, { "combo-curve": "flat" })).toBe(flat);
    expect(withCurveReading(flat, { "combo-curve": "flat" })).toBe(flat);
    expect(withCurveReading(flat, {})).toBe(data);
    expect(new Set(slowdown(flat)?.scales)).toEqual(new Set([0.01]));
    expect(slowdown(flat)?.scales.length).toBe(slowdown(data)?.scales.length);
    const ult = "chr_0032_lizhiyan_ultimate_skill";
    expect(flat.skills[ult]).toBe(data.skills[ult]);
  });
});
