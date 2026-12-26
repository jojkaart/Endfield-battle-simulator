// scripts/cli-ab.ts outputDiff: two outputs of one efsim command (another commit's code and this tree's), the lines
// only one side has, and with a key the lines that changed paired up (zmdlogs holds --verbose: a bound by its tag).
import { describe, expect, it } from "vitest";
import { CASTS_RECORD_FIELDS } from "@efsim/logs";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { outFoldersDiff, scriptCopyPath, scriptCopyText, scriptSideText, SCRIPT_MASKS } from "../scripts/cli-ab.ts";
import { HOLDS_KEY, hitsZonesDiff, outputDiff, placementDiff, placementLogs, placementOutputsDiff, recordsVersion, RUN_TIME_PATTERNS, sideText, testsNamingLogs, withIgnored, withRoot } from "../scripts/cli-ab.ts";

// Round 40 (the round-36-agent-a report point 1): a refusal compared, a view's own run time ignored.
describe("cli-ab --allow-fail and --ignore-times", () => {
  it("compares a failed side by its exit status and its efsim error line", () => {
    expect(sideText({ status: 0, stdout: "a\nb\n", stderr: "progress\n" })).toBe("a\nb");
    expect(sideText({ status: 1, stdout: "", stderr: "loading…\nefsim: zmdlogs stack takes owner:stack\n" })).toBe("[exit 1] efsim: zmdlogs stack takes owner:stack");
    expect(sideText({ status: 2, stdout: "partial\n", stderr: "Error: boom\n  at x\n" })).toBe("partial\n[exit 2]   at x");
  });

  it("replaces the run-time forms only, never a game time", () => {
    const r = withIgnored('1 log(s), 28.0 s: 193 hits read\ncast 82.4 s, done in 12 s (3 s)\n{"secondsTaken":1.25}', RUN_TIME_PATTERNS);
    expect(r.text).toBe('1 log(s), <ignored>: 193 hits read\ncast 82.4 s, done in <ignored> (<ignored>)\n{"secondsTaken":<ignored>}');
    expect(r.n).toBe(4);
    expect(withIgnored("at 41.04 s", [/\d+\.\d+/]).text).toBe("at <ignored> s");
  });
});

// Round 20 (the Vesperwings report point 3): which kit buff moved a hit, from two `zmdlogs hits --json` outputs.
describe("hitsZonesDiff (cli-ab --hits-zones)", () => {
  const rec = (value: number, cls: string, predicted: number, mods: readonly [string, string, number][]) => JSON.stringify({ t: 1000, operator: "chr_a", event: "e", value, class: cls, predicted, landing: { modifiers: mods.map(([kitBuff, zone, v]) => ({ source: "s", zone, value: v, kitBuff })) } });
  it("prints each moved hit with the modifiers that differ by kit buff and zone", () => {
    const was = [rec(100, "plain", 100, [["si:edge", "damageBonus", 0.4], ["si:x", "atk", 0.1]]), rec(50, "plain", 50, [])].join("\n");
    const now = [rec(100, "mismatch", 95, [["si:edge", "damageBonus", 0.2], ["si:y", "atk", 0.1]]), rec(50, "plain", 50, [])].join("\n");
    expect(hitsZonesDiff(was, now)).toEqual([
      "1 hit(s) whose class or primary reading moved, with the modifiers that differ (by kit buff, else source, and zone):",
      "   1.00  chr_a e 100: plain 100 → mismatch 95",
      "    ~ si:edge damageBonus 0.4 → 0.2",
      "    - si:x atk 0.1",
      "    + si:y atk 0.1",
    ]);
    expect(hitsZonesDiff(was, was)).toEqual(["no hit's class or primary reading moved"]);
  });
});

describe("outputDiff", () => {
  it("lists lines only at the ref (-) and only here (+), a repeated line as often as it differs", () => {
    expect(outputDiff("a\nb\nb\nc", "a\nb\nd")).toEqual(["+ d", "- b", "- c"]);
    expect(outputDiff("a", "a", { all: true })).toEqual(["  a"]);
  });
  it("pairs a changed line with its key (~), holds' bounds by their tag", () => {
    const was = ["zmdlogs-ab12: 0.5 s of hidden holds placed", "  bound: run x 0→9 ms over 8: P(9.00) − P(0.00) in [0.5, ∞] s; placed 0.50", "  dropped: tick y (asks 1.00 s)"].join("\n");
    const now = ["zmdlogs-ab12: 0.7 s of hidden holds placed", "  bound: run x 0→9 ms over 8: P(9.00) − P(0.00) in [0.5, ∞] s; placed 0.70", "  bound: status z: P(2.00) − P(1.00) in [0.1, ∞] s; placed 0.20"].join("\n");
    const d = outputDiff(was, now, { key: new RegExp(HOLDS_KEY) });
    expect(d[0]).toBe("~ zmdlogs-ab12:");
    expect(d).toContain("~ bound: run x 0→9 ms over 8");
    expect(d).toContain("+   bound: status z: P(2.00) − P(1.00) in [0.1, ∞] s; placed 0.20");
    expect(d.at(-1)).toBe("-   dropped: tick y (asks 1.00 s)");
  });
});

describe("withRoot (round 15: hits --json's records differed by the other worktree's path alone)", () => {
  it("reads the other side's worktree root as this checkout's", () => {
    const other = '{"fixture":"/repo/scratch/at/abc123def/fixtures/pending/zmdlogs-0c14.json","t":1}';
    expect(withRoot(other, "/repo/scratch/at/abc123def", "/repo")).toBe('{"fixture":"/repo/fixtures/pending/zmdlogs-0c14.json","t":1}');
    expect(withRoot("x", "/repo", "/repo")).toBe("x");
  });
});

describe("cli-ab --placement (round 17, the Zhuang Fangyi and Liino report point 2)", () => {
  const log = (id: string, lines: readonly string[]) => [`zmdlogs-${id}: placement (logcasts.ts placeHits); times in s`, ...lines].join("\n");
  const cast = (t: string, skill: string, rule: string) => `   ${t}  CAST   Zhuang Fangyi ${skill} (basic) key attack2_abilityrange  [${rule}: x, of attack2, attack4]`;
  const hit = (t: string, to: string) => `   ${t}  HIT    Zhuang Fangyi attack2_abilityrange 4899 → ${to} #0 frame 15`;

  it("splits an output into its logs by their headers", () => {
    expect([...placementLogs(`${log("ab12", ["a"])}\n${log("cd34", ["b", ""])}\n`).keys()]).toEqual(["zmdlogs-ab12", "zmdlogs-cd34"]);
  });

  it("counts the casts and hits that differ per log, per rule (this tree's ← the ref's) and per operator, a moved cast once", () => {
    const was = [log("ab12", [cast("2.40", "attack2", "anchor"), hit("2.50", "attack2@2.40"), cast("5.00", "attack3", "first")]), log("cd34", ["same"])].join("\n");
    const now = [log("ab12", [cast("2.44", "attack4", "window"), hit("2.50", "attack4@2.44"), cast("5.10", "attack3", "first")]), log("cd34", ["same"])].join("\n");
    const out = placementDiff(was, now, { summary: true });
    expect(out[0]).toBe("Logs whose placement differs (1 of 2):");
    expect(out).toContain("  ab12  3 cast(s), 1 HIT line(s) differ");
    // attack3 moved 5.00 → 5.10: one cast, its rule on both sides; attack2 gone and attack4 new: two.
    expect(out).toContain("     1  first ← first (same skill)");
    expect(out).toContain("     1  window ← new");
    expect(out).toContain("     1  gone ← anchor");
    expect(out.some((l) => /^ {2}Zhuang Fangyi +3 casts +1 hits$/.test(l))).toBe(true);
    expect(placementDiff(was, was)).toEqual(["the placement of every log (2) is the same"]);
    // Round 52 (the round-49-held-back report point 3): the tests naming a moved log, with the command to run them.
    const tests = (logs: readonly string[]) => testsNamingLogs(logs, [{ path: "tests/a.test.ts", text: `devFixtures({ ids: ["ab12"] })` }, { path: "tests/slow/b.test.ts", text: "zmdlogs-ab12" }, { path: "tests/c.test.ts", text: `devFixtures({ ids: ["cd34"] }); 0xab12ff` }]);
    const withTests = placementDiff(was, now, { summary: true, tests });
    expect(withTests.slice(-3)).toEqual([expect.stringMatching(/^Tests naming these logs \(2: .*run them before premerge\):$/), "  run: npx vitest run tests/a.test.ts", "  and (the logs suite): npx vitest run --config vitest.logs.config.ts tests/slow/b.test.ts"]);
    expect(placementDiff(was, now, { summary: true, tests: () => [] }).at(-1)).toBe("Tests naming these logs: none");
    expect(testsNamingLogs(["zmdlogs-9a8097fcf351"], [{ path: "tests/x.test.ts", text: "fixtures/pending/zmdlogs-9a8097fcf351.json" }, { path: "tests/y.test.ts", text: "'9a80'" }, { path: "tests/z.test.ts", text: "9a80" }])).toEqual(["tests/x.test.ts", "tests/y.test.ts"]);
  });

  // Round 143: "2 of Wulfgard's casts start sooner" was read into a count; one came later, both only followed another.
  it("says by kind which way an operator's casts went, and the view for hits a kit times from such a start", () => {
    const record = (t: number, operator: string, name: string, kind: string) => JSON.stringify({ log: "zmdlogs-ab12", kind: "CAST", t, operator, name, skill: `${operator}_${kind === "battle" ? "normal" : kind}_skill`, castKind: kind, key: "k", rule: "-", text: `CAST   ${name} ${kind}` });
    const side = (combos: readonly number[], battles: readonly number[], ultimates: readonly number[]) =>
      [
        JSON.stringify({ log: "zmdlogs-ab12", kind: "HEADER", text: "zmdlogs-ab12: placement (logcasts.ts placeHits); times in s" }),
        ...combos.map((t) => record(t, "chr_0039_mimino", "Mimino", "combo")),
        ...ultimates.map((t) => record(t, "chr_0039_mimino", "Mimino", "ultimate")),
        ...battles.map((t) => record(t, "chr_0006_wolfgd", "Wulfgard", "battle")),
      ].join("\n");
    const out = placementOutputsDiff(side([10_000, 20_000, 30_000, 40_000], [5_000, 15_000], []), side([9_700, 19_600, 40_000], [4_900, 15_200], [60_000]), { summary: true });
    expect(out).toContain("      combo: 2 sooner (median 12 frames), 1 gone");
    expect(out).toContain("      ultimate: 1 new");
    expect(out).toContain("      battle: 1 sooner (median 3 frames), 1 later (median 6 frames)");
    expect(out.at(-1)).toBe('  npm run -s efsim -- zmdlogs landings ab12 --firings "armed_zone_explosion"');
    // Hunting Hour gives no hit, so a moved battle skill of Wulfgard's alone names no view.
    expect(placementOutputsDiff(side([], [5_000], []), side([], [4_900], []), { summary: true }).at(-1)).toBe("      battle: 1 sooner (median 3 frames)");
  });

  // Round 18 (round 17's own report point 2): placement-lines prints records (views.ts castsRecords), compared by their
  // fields: a skill id without an underscore parses, and a note added to a line's text (a HIT's [joined: …]) moves nothing.
  it("compares records by their fields, prints the view's text, and falls back to the text for an older side", () => {
    const head = (id: string) => JSON.stringify({ log: `zmdlogs-${id}`, kind: "HEADER", text: `zmdlogs-${id}: placement (logcasts.ts placeHits); times in s` });
    const castR = (t: number, skill: string, rule: string) => JSON.stringify({ log: "zmdlogs-ab12", kind: "CAST", t, operator: "chr_0030_zhuangfy", name: "Zhuang Fangyi", skill, castKind: "basic", key: "attack2_abilityrange", rule, text: `CAST   Zhuang Fangyi ${skill} (basic) key attack2_abilityrange  [${rule}: x]` });
    const hitR = (t: number, start: number, skill: string, note = "") => JSON.stringify({ log: "zmdlogs-ab12", kind: "HIT", t, operator: "chr_0030_zhuangfy", name: "Zhuang Fangyi", skill: "chr_0030_zhuangfy_attack2_abilityrange", value: 4899, cast: { skill, start, index: 0, frame: 15 }, text: `HIT    Zhuang Fangyi attack2_abilityrange 4899 → ${skill}@${(start / 1000).toFixed(2)} #0 frame 15${note}` });
    const was = [head("ab12"), castR(2400, "attack2", "anchor"), hitR(2500, 2400, "attack2", "  [joined: to come, …]"), castR(5000, "attack4", "first")].join("\n");
    const same = [head("ab12"), castR(2400, "attack2", "anchor"), hitR(2500, 2400, "attack2"), castR(5000, "attack4", "first")].join("\n");
    expect(placementOutputsDiff(was, same)).toEqual(["the placement of every log (1) is the same"]);
    const now = [head("ab12"), castR(2440, "attack4", "window"), hitR(2500, 2440, "attack4"), castR(5000, "attack4", "first")].join("\n");
    const out = placementOutputsDiff(was, now);
    expect(out).toContain("  ab12  2 cast(s), 1 HIT line(s) differ");
    expect(out).toContain("     1  window ← new");
    expect(out).toContain("     1  gone ← anchor");
    // The detail prints the view's own text (its rule's reasons), not the built line.
    expect(out.some((l) => l.includes("[window: x]"))).toBe(true);
    // A side from before castsRecords (text): the records side is compared as the view prints it.
    const text = [`zmdlogs-ab12: placement (logcasts.ts placeHits); times in s`, `   2.40  CAST   Zhuang Fangyi attack2 (basic) key attack2_abilityrange  [anchor: x]`, `   2.50  HIT    Zhuang Fangyi attack2_abilityrange 4899 → attack2@2.40 #0 frame 15`, `   5.00  CAST   Zhuang Fangyi attack4 (basic) key attack2_abilityrange  [first: x]`].join("\n");
    expect(placementOutputsDiff(text, same)).toEqual(["the placement of every log (1) is the same"]);
  });

  // Round 44 (the round-42-structure report point 1): a join-rule refactor moved every combo join's rule and the
  // summary said "the same"; --joins compares a HIT's join (rule and window) and a CAST's refusing join rules.
  it("--joins: a HIT whose join changed rule differs and is counted by join; a CAST's refusing rules differ", () => {
    const head = JSON.stringify({ log: "zmdlogs-ab12", kind: "HEADER", text: "zmdlogs-ab12: placement (logcasts.ts placeHits); times in s" });
    const castR = (notJoined?: object) => JSON.stringify({ log: "zmdlogs-ab12", kind: "CAST", t: 2400, operator: "op", name: "Zhuang Fangyi", skill: "combo", castKind: "combo", key: "combo", rule: "-", ...(notJoined ? { notJoined } : {}), text: "CAST   Zhuang Fangyi combo (combo) key combo" });
    const hitR = (rule: string) => JSON.stringify({ log: "zmdlogs-ab12", kind: "HIT", t: 2500, operator: "op", name: "Zhuang Fangyi", skill: "chr_combo", value: 4899, cast: { skill: "combo", start: 2400, index: 0, frame: 15 }, joined: { by: "span", rule, elapsed: 100 }, text: "HIT    Zhuang Fangyi combo 4899 → combo@2.40 #0 frame 15" });
    const was = [head, castR({ failed: ["past its span"] }), hitR("cooling")].join("\n");
    const now = [head, castR({ failed: [], rules: [{ rule: "cooldown", failed: ["x"] }] }), hitR("channel")].join("\n");
    expect(placementOutputsDiff(was, now, { summary: true })).toEqual(["the placement of every log (1) is the same"]);
    const out = placementOutputsDiff(was, now, { summary: true, joins: true });
    expect(out).toContain("  ab12  1 cast(s), 1 HIT line(s) differ");
    expect(out).toContain("     1  channel by span ← cooling by span");
    expect(out).toContain("     1  - ← - (same skill)");
  });

  // Round 46 (the round-44-structure report point 2): the HEADER names the records' fields' version (views.ts
  // CASTS_RECORD_FIELDS), and a field one side's version predates (CASTS_RECORD_ADDED) is compared on neither, said once.
  it("compares a field only where both sides' record versions have it, and says which it left out", () => {
    const head = (fields?: number) => JSON.stringify({ log: "zmdlogs-ab12", kind: "HEADER", text: "zmdlogs-ab12: placement (logcasts.ts placeHits); times in s", ...(fields !== undefined ? { fields } : {}) });
    const castR = (notJoined?: object) => JSON.stringify({ log: "zmdlogs-ab12", kind: "CAST", t: 2400, operator: "op", name: "Zhuang Fangyi", skill: "combo", castKind: "combo", key: "combo", rule: "-", ...(notJoined ? { notJoined } : {}), text: "CAST   Zhuang Fangyi combo (combo) key combo" });
    const now = [head(CASTS_RECORD_FIELDS), castR({ failed: ["past its span"] })].join("\n");
    // A ref at version 1 (its HEADER says so): the CAST's refusing rules aren't compared, and a line says why.
    const old = [head(1), castR()].join("\n");
    expect(placementOutputsDiff(old, now, { joins: true })).toEqual(["not compared: CAST notJoined, a cast's join rules that refused its first landing (round 44) (the ref's records predate it: fields 1 < 2)", "the placement of every log (1) is the same"]);
    expect(placementOutputsDiff(old, now)).toEqual(["the placement of every log (1) is the same"]);
    // A ref before the version (no `fields`): inferred from its records, as before (round 44's own rule).
    expect(recordsVersion([JSON.parse(head()), JSON.parse(castR({ failed: [] }))])).toBe(2);
    expect(recordsVersion([JSON.parse(head()), JSON.parse(castR())])).toBe(1);
    // Both at the version: compared.
    const both = [head(CASTS_RECORD_FIELDS), castR({ failed: [], rules: [{ rule: "cooldown" }] })].join("\n");
    expect(placementOutputsDiff(both, now, { joins: true, summary: true })).toContain("  ab12  1 cast(s), 0 HIT line(s) differ");
  });
});

// Round 50 (the round-48-tools report point 1): a script's own output at another commit's version of it.
describe("cli-ab --script", () => {
  it("copies the ref's script beside this one and masks what differs between two runs", () => {
    expect(scriptCopyPath("scripts/measure.ts", "abc123456", 7)).toBe("scratch/cli-ab/abc123456-7/old-measure.ts");
    expect(SCRIPT_MASKS.length).toBeGreaterThan(3);
    const text = "at-commit: snapshot f575c0a6c of the working tree taken 2026-12-05T21:16:09.061Z\nmeasure: measured 1 logs in 12 s\nwrote /r/scratch/cli-ab/x/ref/summary.txt; log 4e5e a b";
    expect(scriptSideText(text, [["/r/scratch/cli-ab/x/ref", "<out>"]])).toBe("at-commit: snapshot <ignored> of the working tree taken <ignored>\nmeasure: measured 1 logs in <ignored>\nwrote <out>/summary.txt; log 4e5e a b");
  });
  // Round 52 (the round-50-tools report point 3): the copy runs under scratch/, reading this checkout as the original.
  it("rewrites the copy's relative imports and ROOT lines to the original's folder, its own import.meta.url kept", () => {
    const src = [
      `import { a } from "./usage.ts";`,
      `import "./side.ts";`,
      `export { b } from "../packages/logs/src/x.ts";`,
      `const m = await import("./measure-jobs/k.ts");`,
      `const w = new URL("./measure-worker.ts", import.meta.url);`,
      `const R1 = resolve(dirname(fileURLToPath(import.meta.url)), "..");`,
      `const R2 = resolve(fileURLToPath(import.meta.url), "../..");`,
      `const R3 = resolve(fileURLToPath(new URL("..", import.meta.url)));`,
      `const D = dirname(fileURLToPath(import.meta.url));`,
      `const E = join(import.meta.dirname, "x");`,
      `if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run([fileURLToPath(import.meta.url)]);`,
      `import { c } from "@efsim/logs";`,
    ].join("\n");
    expect(scriptCopyText(src, "/r/scripts").split("\n")).toEqual([
      `import { a } from "file:///r/scripts/usage.ts";`,
      `import "file:///r/scripts/side.ts";`,
      `export { b } from "file:///r/packages/logs/src/x.ts";`,
      `const m = await import("file:///r/scripts/measure-jobs/k.ts");`,
      `const w = new URL("file:///r/scripts/measure-worker.ts");`,
      `const R1 = "/r";`,
      `const R2 = "/r";`,
      `const R3 = resolve(fileURLToPath(new URL("file:///r")));`,
      `const D = "/r/scripts";`,
      `const E = join("/r/scripts", "x");`,
      `if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run([fileURLToPath(import.meta.url)]);`,
      `import { c } from "@efsim/logs";`,
    ]);
  });

  it("compares two out folders' files", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-cliab-"));
    try {
      for (const [side, files] of [["ref", { "a.txt": "x\ny", "old.txt": "o" }], ["here", { "a.txt": "x\nz", "sub/b.txt": "b" }]] as const) {
        mkdirSync(join(root, side, "sub"), { recursive: true });
        for (const [f, t] of Object.entries(files)) writeFileSync(join(root, side, f), t);
      }
      const read = (_: "ref" | "here", f: string) => readFileSync(f, "utf8");
      const lines = outFoldersDiff(join(root, "ref"), join(root, "here"), read);
      expect(lines).toEqual(["only at the ref: old.txt", "only here: sub/b.txt", "a.txt:", "  + z", "  - y"]);
      expect(outFoldersDiff(join(root, "ref"), join(root, "ref"), read)).toEqual(["the out folders' 2 file(s) are the same"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
