// scripts/measure.ts, round 18: a constant's value measured without an edit (--set, and as a --variant entry), a
// change split by its diff hunks (--split hunks, `split:<name>` markers), per split part the hold-outs it moves the way
// the whole change did (counts), and the moved hold-outs' replay decisions by kind (counts). The patches these build
// are applied with git apply in a scratch repository, as atCommit applies them.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Snapshots } from "../scripts/accuracy.ts";
import { codeErrors, threwNote } from "../scripts/code-errors.ts";
import { crossHunkNames, pinRefs, repointArgs, splitBaseDefault, stackedLines } from "../scripts/measure-queue.ts";
import { decisionLines, diffHunks, explainWorse, hunkParts, kitPatchProblem, measureOptions, MAX_HUNK_PARTS, overlay, predatesLines, setsProblem, splitLines, topPartLines } from "../scripts/measure.ts";
import { applySets, combinedPatch, isSetEntry, parseSet, replacementDiff } from "../scripts/set-constants.ts";
import type { PartRow, Shares } from "../scripts/measure-worker.ts";
import { orderMeets, type MeetLanding } from "../scripts/order-meets.ts";

const SOURCE = ["// a module", "import x from \"y\";", "", "/** The window. */", "export const WIDE = 60;", "const NARROW: number = 16; // frames", "", "export function f() {", "  return WIDE + NARROW;", "}", ""].join("\n");

/** A scratch git repository holding `files`, for git apply. */
function repo(files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), "measure-parts-"));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });
  git("init", "-q");
  for (const [f, text] of Object.entries(files)) writeFileSync(join(dir, f), text);
  git("add", ".");
  git("-c", "user.email=a@b", "-c", "user.name=t", "commit", "-qm", "base");
  return dir;
}

describe("measure --set (round 18, the status-pairing report point 2)", () => {
  it("parses <file>:<CONST>=<value> and tells it from an assumption's <id>=<reading>", () => {
    expect(parseSet("packages/logs/src/a.ts:WIDE=30")).toEqual({ file: "packages/logs/src/a.ts", name: "WIDE", value: "30" });
    expect(isSetEntry("packages/logs/src/a.ts:WIDE=30")).toBe(true);
    expect(isSetEntry("status-pairing=nearest")).toBe(false);
    expect(() => parseSet("a.ts=3")).toThrow(/<file>:<CONST>=<value>/);
  });

  it("sets a one-line declaration, exported or not, typed or not, its comment kept; refuses none or two", () => {
    const now = applySets("a.ts", SOURCE, [parseSet("a.ts:WIDE=30"), parseSet("a.ts:NARROW=8")]);
    expect(now).toContain("export const WIDE = 30;");
    expect(now).toContain("const NARROW: number = 8; // frames");
    expect(() => applySets("a.ts", SOURCE, [parseSet("a.ts:MISSING=1")])).toThrow(/no one-line declaration/);
    expect(() => applySets("a.ts", `${SOURCE}const WIDE = 2;\n`, [parseSet("a.ts:WIDE=1")])).toThrow(/2 one-line declarations/);
  });

  it("makes a diff git apply takes, with --patch's diff on another file beside it", () => {
    const dir = repo({ "a.ts": SOURCE, "b.ts": "export const B = 1;\n" });
    try {
      const other = "diff --git a/b.ts b/b.ts\n--- a/b.ts\n+++ b/b.ts\n@@ -1,1 +1,1 @@\n-export const B = 1;\n+export const B = 2;\n";
      const diff = combinedPatch(other, [parseSet("a.ts:WIDE=30")], (f) => readFileSync(join(dir, f), "utf8"));
      writeFileSync(join(dir, "p.diff"), diff);
      expect(spawnSync("git", ["apply", "p.diff"], { cwd: dir }).status).toBe(0);
      expect(readFileSync(join(dir, "a.ts"), "utf8")).toBe(SOURCE.replace("WIDE = 60", "WIDE = 30"));
      expect(readFileSync(join(dir, "b.ts"), "utf8")).toBe("export const B = 2;\n");
      expect(() => combinedPatch(other, [parseSet("b.ts:B=3")], (f) => readFileSync(join(dir, f), "utf8"))).toThrow(/the --patch changes that file too/);
      expect(replacementDiff("a.ts", SOURCE, SOURCE)).toBe("");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks the options before the queue: not with --live; a missing declaration in the tree fails there", () => {
    expect(measureOptions(["--set", "a.ts:WIDE=30"]).values.set).toEqual(["a.ts:WIDE=30"]);
    expect(() => measureOptions(["--set", "a.ts:WIDE=30", "--live"])).toThrow(/not with --live/);
    expect(() => measureOptions(["--variant", "a.ts:WIDE=30", "--live"])).toThrow(/not with --live/);
    expect(() => measureOptions(["--set", "a.ts=30"])).toThrow(/<file>:<CONST>=<value>/);
    // A --variant may mix a set and readings; the readings alone are checked as readings.
    expect(measureOptions(["--variant", "a.ts:WIDE=30,status-pairing=nearest"]).values.variant).toHaveLength(1);
    const dir = repo({ "a.ts": SOURCE });
    try {
      expect(setsProblem({ set: ["a.ts:WIDE=30"], variant: [] }, dir)).toBeNull();
      expect(setsProblem({ set: [], variant: ["a.ts:NOPE=1"] }, dir)).toMatch(/no one-line declaration/);
      expect(setsProblem({ set: ["missing.ts:A=1"], variant: [] }, dir)).toMatch(/no file missing\.ts/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("measure --split hunks (round 18, the replay-only report point 1)", () => {
  const before = Array.from({ length: 40 }, (_x, i) => `line ${i}`).join("\n") + "\n";
  const after = before.replace("line 3\n", "line 3 changed\n").replace("line 20\n", "line 20 changed // split:rule-a\n").replace("line 35\n", "line 35 changed // split:rule-a\n");

  it("splits a diff into its hunks with their markers, a marker's hunks one part", () => {
    const dir = repo({ "a.ts": before, "c.ts": "c\n" });
    try {
      writeFileSync(join(dir, "a.ts"), after);
      writeFileSync(join(dir, "c.ts"), "c2\n");
      const diff = execFileSync("git", ["diff"], { cwd: dir, encoding: "utf8" });
      const hunks = diffHunks(diff);
      expect(hunks.map((h) => [h.file, h.marker ?? null])).toEqual([["a.ts", null], ["a.ts", "rule-a"], ["a.ts", "rule-a"], ["c.ts", null]]);
      const parts = hunkParts(hunks);
      expect(parts.map((p) => p.label)).toEqual(["a.ts:1", "split:rule-a", "c.ts:1"]);
      // Each part applies alone on the base.
      execFileSync("git", ["checkout", "-q", "--", "."], { cwd: dir });
      writeFileSync(join(dir, "p.diff"), (parts[1] as { patch: string }).patch);
      expect(spawnSync("git", ["apply", "p.diff"], { cwd: dir }).status).toBe(0);
      const text = readFileSync(join(dir, "a.ts"), "utf8");
      expect(text).toContain("line 20 changed");
      expect(text).toContain("line 35 changed");
      expect(text).not.toContain("line 3 changed");
      // --only: those files' hunks apart, the rest one part.
      expect(hunkParts(hunks, "c.ts").map((p) => p.label)).toEqual(["the rest (1 file(s))", "c.ts:1"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("names hold-out fixtures by their count only, and caps the parts", () => {
    const h = (file: string, label: string) => ({ file, header: `diff --git a/${file} b/${file}`, text: "@@ -1 +1 @@\n-a\n+b", label });
    const parts = hunkParts([h("fixtures/holdout/zmdlogs-cccc11112222.json", "x:1"), h("a.ts", "a.ts:1")]);
    expect(parts.map((p) => p.label)).toEqual(["fixtures/holdout/ (1 file(s))", "a.ts:1"]);
    expect(() => hunkParts(Array.from({ length: MAX_HUNK_PARTS + 1 }, (_x, i) => h("a.ts", `a.ts:${i}`)))).toThrow(/split:<name>/);
    expect(() => measureOptions(["--split", "hunks", "--only", "a.ts"])).not.toThrow();
  });
});

describe("the hold-outs in a split's parts and the replay's decisions (round 18)", () => {
  const entry = (plain: number, mismatch: number) => ({ a: { plain, mismatch }, totals: { damage: 1 } });
  const dev = "pending/zmdlogs-bbbb11112222.json";
  const hold = "holdout/zmdlogs-cccc11112222.json";
  const hold2 = "holdout/zmdlogs-cccd11112222.json";
  const base: Snapshots = {
    verified: {},
    pending: { [dev]: entry(5, 5), [hold]: entry(3, 3), [hold2]: entry(3, 3) },
    split: { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222", "zmdlogs-cccd11112222"]) },
  };

  it("counts per part the hold-outs it moves as the whole change did, and never names a hold-out moved by no part", () => {
    const whole = overlay(base, new Map([[dev, entry(6, 4)], [hold, entry(2, 4)], [hold2, entry(2, 4)]]));
    const partA = overlay(base, new Map([[hold, entry(2, 4)]]));
    const partB = overlay(base, new Map([[dev, entry(6, 4)]]));
    const text = splitLines([{ label: "a", from: base, to: partA }, { label: "b", from: base, to: partB }], base, whole).join("\n");
    expect(text).toMatch(/Part 1: a\n(.*\n)*? {2}of the hold-outs the whole change moved: worse 2 \(this part alone: 1 worse\)/);
    expect(text).toMatch(/by no part alone \(parts acting together\): 1 hold-out\(s\)$/m);
    expect(text).not.toMatch(/cccc|cccd/);
  });

  it("sums the moved hold-outs' decision kinds per direction, counts only", () => {
    const lines = decisionLines([
      { direction: "worse", before: { JUMPDROP: 3, MADE: 1 }, after: { MADE: 2 } },
      { direction: "worse", before: { SKIP: 1 }, after: { SKIP: 1 } },
      { direction: "better", before: undefined, after: { SKIP: 1 } },
    ], "against base HEAD");
    expect(lines[0]).toMatch(/^The moved hold-outs' replay decisions, against base HEAD/);
    expect(lines).toContain("  worse (2): JUMPDROP −3, MADE +1");
    expect(lines).toContain("  better (1): no decision kind's count moved (1 without decisions on a side: that commit's code has none)");
    expect(decisionLines([])).toEqual([]);
  });

  it("takes --several-targets (round 20, the twins report point 2)", () => {
    expect(measureOptions(["--several-targets"]).values["several-targets"]).toBe(true);
  });
});

describe("a split part that throws, and the refs fixed at queue time (round 21, the interrupted-casts report points 1 and 2)", () => {
  it("tells the code's own errors from the replay's refusals, the stop's prefix dropped", () => {
    expect(codeErrors(["pastChannel is not defined", "operator x can't cast: no SP", "the replay stops at 1200 ms: Cannot read properties of undefined (reading 'end')", "pastChannel is not defined"])).toEqual(["pastChannel is not defined", "Cannot read properties of undefined (reading 'end')"]);
    expect(threwNote(new Map(), 4)).toBeNull();
    expect(threwNote(new Map([["a.json", ["turned is not defined"]]]), 4)).toBe("the replay threw in 1 of the 4 log(s) measured: turned is not defined");
  });

  it("pins --at, --base and --against to commits, and gives --split HEAD's as its base", () => {
    const refs: Record<string, string> = { HEAD: "a".repeat(40), main: "b".repeat(40) };
    const r = pinRefs(["--at", "HEAD", "--against=main", "--split", "hunks"], (x) => refs[x] ?? null);
    expect(r.argv).toEqual(["--at", "a".repeat(40), `--against=${"b".repeat(40)}`, "--split", "hunks", "--base", "a".repeat(40)]);
    expect(r.said).toEqual(["--at HEAD is aaaaaaaaa", "--against main is bbbbbbbbb", "--split's base HEAD is aaaaaaaaa"]);
    // A full hash stays; a ref that doesn't resolve stays for main to refuse.
    expect(pinRefs(["--base", "a".repeat(40), "--at", "nope"], (x) => refs[x] ?? null).argv).toEqual(["--base", "a".repeat(40), "--at", "nope"]);
  });

  // Round 31 (the round-32-control-end report point 2): a patch editing code and a kit was checked only when its run loaded it.
  it("checks a code-and-kit patch's kits against the schema at queue time, in words", async () => {
    const kit = "packages/data/kits/operators/chr_0027_tangtang.json";
    const kitHunk = (extra: string) => [`diff --git a/${kit} b/${kit}`, `--- a/${kit}`, `+++ b/${kit}`, "@@ -155,4 +155,4 @@", `       "do": [`, "         {", `-          "kind": "openCombo"`, `+          "kind": "openCombo"${extra}`, "         }"].join("\n");
    const code = ["diff --git a/packages/engine/src/x.ts b/packages/engine/src/x.ts", "--- a/packages/engine/src/x.ts", "+++ b/packages/engine/src/x.ts", "@@ -1 +1 @@", "-a", "+b"].join("\n");
    const dir = mkdtempSync(join(tmpdir(), "measure-kit-schema-"));
    try {
      const source = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
      writeFileSync(join(dir, "bad.diff"), `${code}\n${kitHunk(', "note": "x"')}\n`);
      expect(await kitPatchProblem("--variant-patch", join(dir, "bad.diff"), source)).toMatch(/fails the kit schema .*triggers\[\d+\]\.do\[0\] \(kind openCombo\): property `note` isn't allowed here/);
      writeFileSync(join(dir, "good.diff"), `${code}\n${kitHunk("")}\n`);
      expect(await kitPatchProblem("--variant-patch", join(dir, "good.diff"), source)).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 31 (the round-32-control-end report point 1): a clean tree's split took HEAD, the measured code, as its base.
  it("defaults a queued split's base by the tree: HEAD when changed, the merge base with main when clean, refused on main", () => {
    const [head, base] = ["a".repeat(40), "b".repeat(40)];
    expect(splitBaseDefault({ dirty: true, head, mainBase: base })).toMatchObject({ base: head });
    const clean = splitBaseDefault({ dirty: false, head, mainBase: base });
    expect(clean).toMatchObject({ base });
    expect(pinRefs(["--split", "commits"], () => head, clean as { base: string; said: string }).argv).toEqual(["--split", "commits", "--base", base]);
    expect(splitBaseDefault({ dirty: false, head, mainBase: head })).toHaveProperty("refuse");
    expect(splitBaseDefault({ dirty: false, head, mainBase: null })).toHaveProperty("refuse");
  });

  it("names a hunk that uses a name only another hunk declares", () => {
    const patch = (file: string, ...lines: string[]) => [`diff --git a/${file} b/${file}`, "--- a/x", "+++ b/x", "@@ -1 +1 @@", ...lines.map((l) => `+${l}`)].join("\n");
    const parts = [
      { label: "logcasts.ts:10", patch: patch("logcasts.ts", "const pastChannel = (c) => c.end > 3;") },
      { label: "drivers.ts:40", patch: patch("drivers.ts", "if (pastChannel(c) && turned) skip(\"pastChannel\"); // pastChannel"), },
      { label: "drivers.ts:90", patch: patch("drivers.ts", "let turned = true;") },
    ];
    const base = (f: string) => (f === "drivers.ts" ? "function skip() {}\n" : "");
    expect(crossHunkNames(parts, base)).toEqual(["  drivers.ts:40 uses pastChannel (declared in logcasts.ts:10), turned (declared in drivers.ts:90): it can't run alone; mark it and those hunks with one `split:<name>` comment"]);
    // A name the base already has isn't the other hunk's.
    expect(crossHunkNames(parts, () => "let turned; const pastChannel = 1;")).toEqual([]);
  });
});

describe("measure: a stacked measure of this worktree's (round 36, the round-38-stages report point 2)", () => {
  const tickets = [
    { worktree: "w1", command: "node /x/scripts/measure.ts --base aaaa111 --snapshot bbbb222 --snapshot-head cccc", arrival: 0 },
    { worktree: "w2", command: "node /x/scripts/measure.ts --snapshot bbbb222", arrival: 0 },
    { worktree: "w1", command: "node /x/scripts/snapshots.ts", arrival: 0 },
  ];
  it("names --split commits for this worktree's waiting measure of an ancestor, never another worktree's", () => {
    const lines = stackedLines(tickets, "w1", "dddd333", (a, b) => a === "bbbb222" && b === "dddd333", 10 * 60_000);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("--split commits --base aaaa111");
    expect(lines[0]).toContain("queued 10 min ago");
    expect(stackedLines(tickets, "w1", "dddd333", () => false)).toEqual([]);
    expect(stackedLines(tickets, "w1", "bbbb222", () => true)).toEqual([]);
  });
});

// Round 36 (the round-38-slow-downs report point 1): a worse log's cause from the rows --hits keeps, in one run.
describe("measure --explain-worse", () => {
  it("per worse or mixed log: the moved hits by verdict change, the modifiers that differ tallied, the landings, the totals", () => {
    const k = "pending/zmdlogs-a.json";
    const before = new Map([[k, [
      [1000, "si", "attack1", "plain", 1, ["chr_si:edge dmg 0.2"], "30 s1 1"],
      [2000, "si", "skill", "plain", 1, ["chr_si:edge dmg 0.2", "crit_zone dmg 0.5"], "60 s2 1"],
      [3000, "ar", "skill", "mismatch", 1.2, ["chr_ar:mark dmg 0.1"], "90 a2 1"],
    ] as const]]);
    const after = new Map([[k, [
      [1000, "si", "attack1", "mismatch", 0.8, [], "30 s1 1"],
      [2000, "si", "skill", "plain", 0.9, ["crit_zone dmg 0.6"], "60 s2 1"],
      [3000, "ar", "skill", "mismatch", 1.2, ["chr_ar:mark dmg 0.1"], "NOLAND a cast the replay doesn't make: no pinned landing: its slot's frame 90 is no landing of a2 left (its frames 90, 1 taken by earlier hits of the cast)"],
    ] as const]]);
    const parts = (d: number) => new Map([[k, [["si", "s1/1", 30, d, 1000]] as const]]);
    const lines = explainWorse([{ key: k, direction: "worse" }], before, after, parts(500), parts(400));
    expect(lines.slice(1)).toEqual([
      `  ${k} (worse): 2 hit(s) moved: plain (value only) 1, plain → mismatch 1`,
      "    modifiers: − chr_si:edge dmg ×2; ~ crit_zone dmg ×1",
      // A long reason cut to a line's worth, its count kept.
      "    landings: lost its landing: a cast the replay doesn't make: no pinned landing: its slot's frame … is no landin… 1",
      "    totals: 1 counted landing(s) moved, net -100",
      "      1.00 s si s1/1: 500 → 400 (-100), its logged hit at 1.00 s",
      // Rows kept from a worker before round 42 carry no logged value: said, not silent.
      "    top parts: its --hits answer predates the parts' logged values (a worker before round 42): measure again with --fresh for them, or `zmdlogs totals <fixture> --parts`",
    ]);
    expect(explainWorse([], before, after, parts(1), parts(1))).toEqual(["Why worse (--explain-worse): no development log worse or mixed"]);
    expect(explainWorse([{ key: k, direction: "mixed" }], new Map(), after, parts(1), parts(1))[1]).toBe(`  ${k} (mixed): not comparable hit by hit (not measured on both sides)`);
  });
});

// Round 42 (the backlog-after-round-40 point 1): the digest names the matched parts that carry a log's offset.
describe("measure --explain-worse's top parts", () => {
  it("lists the matched landings by |counted − logged| with their target, the other side's counted beside", () => {
    const before: PartRow[] = [["ty", "power/burst", 2830, 89_000, 94_320, 89_125, 7], ["ar", "ult/1", 900, 1_000, 30_000, 1_000, 0]];
    const after: PartRow[] = [["ty", "power/burst", 2830, 115_862, 94_320, 89_125, 7], ["ar", "ult/1", 900, 1_010, 30_000, 1_000, 0], ["ty", "attack/1", 100, 50, null, null, 0]];
    expect(topPartLines(before, after, 2)).toEqual([
      "    top parts by |counted − logged| (the totals' matched landings; zmdlogs totals <fixture> --parts for all):",
      "      94.32 s ty power/burst [T7]: counted 115,862 vs logged 89,125 (+26,737), before 89,000",
      "      30.00 s ar ult/1 [T0]: counted 1,010 vs logged 1,000 (+10), before 1,000",
    ]);
    expect(topPartLines(undefined, after, 1)[1]).toBe("      94.32 s ty power/burst [T7]: counted 115,862 vs logged 89,125 (+26,737)");
    expect(topPartLines(before, undefined)).toEqual([]);
  });
});

// Round 42 (the backlog-after-round-40 point 2): kept answers from a worker before an extra are counted, not silent.
describe("measure's line for answers that predate an extra", () => {
  const shares = (whiff: boolean): Shares => ({ error: 0, matched: 0, replayOnly: 0, logOnly: 0, ...(whiff ? { whiff: { landed: { n: 0, share: 0 }, whiff: { n: 0, share: 0 }, undecided: { n: 0, share: 0 } } } : {}) });

  it("counts the answers without the field whose worker doesn't name the extra", () => {
    const s = new Map([["a", shares(false)], ["b", shares(true)], ["c", shares(false)]]);
    const extras = new Map<string, readonly string[] | null>([["a", null], ["b", null], ["c", ["whiff", "leftOut", "partsLogged"]]]);
    expect(predatesLines(s, extras, { leaveOuts: false })).toEqual([expect.stringMatching(/^1 of 3 answer\(s\) predate the whiff verdicts .*--fresh/)]);
    // Under readings, a pre-round-42 answer without leave-outs may predate them; one naming its extras doesn't.
    expect(predatesLines(s, extras, { leaveOuts: true })[1]).toMatch(/^2 of 3 answer\(s\) may predate a record of whether the totals left anything out/);
    expect(predatesLines(new Map([["c", shares(false)]]), new Map([["c", ["whiff"]]]), { leaveOuts: true })).toEqual([]);
  });
});

// Round 42 (the round-41-tangtang report point 1): a queued measure re-pointed at a new snapshot, its place kept.
describe("measure --repoint's command line", () => {
  const queued = ["node", "scripts/measure.ts", "--base", "3abe4990000a", "--queued", "2026-12-04T10:00:00.000Z", "--snapshot", "aaaaaaaaaaaa", "--snapshot-head", "hhhhhhhhhhhh"];

  it("replaces the snapshot and its head, every other word kept", () => {
    const r = repointArgs(queued, { commit: "bbbbbbbbbbbbbbbb", head: "hhhhhhhhhhhhhhhh" });
    expect(r).toEqual({ argv: queued.map((a) => (a === "aaaaaaaaaaaa" ? "bbbbbbbbbbbb" : a)), from: "aaaaaaaaaaaa", to: "bbbbbbbbbbbb" });
  });

  it("refuses the same tree, --at's commit, and a --split whose HEAD moved", () => {
    expect(repointArgs(queued, { commit: "aaaaaaaaaaaaaaaa", head: "hhhhhhhhhhhh" })).toEqual({ refuse: expect.stringMatching(/as queued/) });
    expect(repointArgs(["node", "m.ts", "--at", "abc"], { commit: "b", head: "h" })).toEqual({ refuse: expect.stringMatching(/--at/) });
    expect(repointArgs([...queued, "--split", "commits"], { commit: "bbbbbbbbbbbb", head: "gggggggggggg" })).toEqual({ refuse: expect.stringMatching(/HEAD moved/) });
    // HEAD the same: a --split is re-pointed too.
    expect("argv" in repointArgs([...queued, "--split", "commits"], { commit: "bbbbbbbbbbbb", head: "hhhhhhhhhhhh" })).toBe(true);
  });
});

// Round 42 (the round-41-several-targets report point 5): the frames an order rule inside a frame can act at.
describe("order-meets.ts: --only-decided ORDER:meets / ORDER:tiered's frames", () => {
  const h = (frame: number, operator: string, hitId: string, ref?: number): MeetLanding => ({ frame, operator, skillId: "s", hitId, ...(ref !== undefined ? { ref } : {}) });
  const applies: Record<string, string[]> = { inflict: ["infliction nature"], consume: ["consumeInfliction nature"], none: [] };
  const opts = (logged: Record<number, number> = {}, bars: number[] = [], recorded: string[] = []) => ({
    applies: (x: MeetLanding) => applies[x.hitId] ?? [],
    recorded: (f: number, op: string) => recorded.includes(`${f}|${op}`),
    loggedMs: (r: number) => logged[r],
    barOrdered: (r: number) => bars.includes(r),
  });

  it("counts frames where two operators act unordered by the log, and the tiered ones apart", () => {
    // Frame 10: a and b act (b's consumption: tiered). Frame 20: only a acts (b's hit applies nothing). Frame 30: three operators.
    const hits = [h(10, "a", "inflict"), h(10, "b", "consume"), h(20, "a", "inflict"), h(20, "b", "none"), h(30, "a", "inflict"), h(30, "b", "inflict"), h(30, "c", "inflict"), h(40, "a", "inflict"), h(40, "b", "inflict")];
    expect(orderMeets(hits, opts())).toEqual({ meets: 2, tiered: 1 });
    // b's landing at 20 named by the status record: it acts there too.
    expect(orderMeets(hits, opts({}, [], ["20|b"]))).toEqual({ meets: 3, tiered: 1 });
  });

  it("leaves out a frame the logged ms or the bars order", () => {
    const pinned = [h(10, "a", "inflict", 0), h(10, "b", "consume", 1)];
    expect(orderMeets(pinned, opts({ 0: 100, 1: 100 }))).toEqual({ meets: 1, tiered: 1 });
    expect(orderMeets(pinned, opts({ 0: 100, 1: 133 }))).toEqual({ meets: 0, tiered: 0 });
    expect(orderMeets(pinned, opts({ 0: 100, 1: 100 }, [0, 1]))).toEqual({ meets: 0, tiered: 0 });
  });
});
