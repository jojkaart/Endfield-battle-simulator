// `efsim zmdlogs`'s --assume on every view that replays (holds-and-placement report point 2, round 13): each subcommand
// of the usage is either replaying (it takes --assume and passes it to its replay) or not (it refuses it), never neither,
// so a new view can't silently ignore the reading a measure just named.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { castsRecords, HOLDS_KEY, operatorNamed, outputDiff, readDevFixture } from "@efsim/logs";
import core from "../packages/cli/src/commands/zmdlogs/core.ts";
import holds from "../packages/cli/src/commands/zmdlogs/holds.ts";
import zmdlogs, { NOT_REPLAYING, operatorsOf, PLACING, REPLAYING } from "../packages/cli/src/commands/zmdlogs.ts";
import { commandHelp, commandOptions, nearestNames, optionOwners, subcommandsWith, usageBlocks } from "../packages/cli/src/command.ts";
import { CACHED_VIEWS, LOCK_FIXTURES, viewLockKind } from "../packages/cli/src/viewlock.ts";
import { keptMissingLine } from "../packages/cli/src/measured.ts";

const ROOT = join(import.meta.dirname, "..");

describe("zmdlogs --assume", () => {
  it("puts every subcommand of the usage in exactly one of REPLAYING and NOT_REPLAYING", () => {
    const named = new Set([...zmdlogs.usage.matchAll(/^ {2}efsim zmdlogs ([a-z-]+)/gm)].map((m) => m[1] as string));
    expect(named.size).toBeGreaterThan(20);
    for (const sub of named) expect([REPLAYING.has(sub), NOT_REPLAYING.has(sub)].filter(Boolean)).toHaveLength(1);
    // And no stale name in either.
    for (const sub of [...REPLAYING, ...NOT_REPLAYING]) expect(named.has(sub)).toBe(true);
  });

  it("refuses --assume on a view that doesn't replay, naming those that do", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), "zmdlogs", "placement", "db87", "--assume", "hidden-holds=none"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/zmdlogs placement doesn't replay the kits, so --assume changes nothing there; the subcommands that do: hits, check/);
  });

  // Round 40 (the round-39-combo-hold report point 3): casts places under the readings its placement reads.
  it("takes on casts the readings the placement reads, refusing one its run didn't read and naming those it did", () => {
    expect([...PLACING]).toEqual(["casts"]);
    for (const s of PLACING) expect(NOT_REPLAYING.has(s)).toBe(true);
    const data = loadGameData();
    const fx = readDevFixture("db87");
    const start = (assume?: Record<string, string>) => castsRecords(data, fx, { from: 40500, to: 42200, ...(assume ? { assume } : {}) }).records.find((r) => r.kind === "CAST" && r.skill.includes("normal_skill_during_ult"))?.t;
    // db87's Laevatain press (logged 40.78 s): held by Si's combo under `6f`, as the replay places it.
    expect(Math.round(start() ?? 0)).toBe(41035);
    expect(start({ "combo-operator-hold": "6f" })).toBeLessThan(40900);
    const r = spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), "zmdlogs", "casts", "db87", "--assume", "hidden-holds=none"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/zmdlogs casts --assume hidden-holds=none: its run read no such reading, so it changes nothing there; the readings it read: [^(]*combo-operator-hold/);
  });
});

// Round 30 (the round-31 Tangtang report point 3): a view's help is its own lines, and a mistyped option names the
// nearest real ones, the view's first.
describe("zmdlogs' own surface", () => {
  const efsim = (...args: string[]) => spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), ...args], { cwd: ROOT, encoding: "utf8" });

  it("prints one view's usage lines for `zmdlogs <view> --help`, with the shared notes", () => {
    const blocks = usageBlocks(zmdlogs.usage, "zmdlogs");
    expect(blocks.filter((b) => b.sub === "holds").length).toBeGreaterThanOrEqual(2);
    const help = commandHelp(zmdlogs, "replay");
    expect(help.split("\n").filter((l) => /^ {2}efsim zmdlogs /.test(l)).every((l) => l.startsWith("  efsim zmdlogs replay"))).toBe(true);
    expect(help).toMatch(/--trace-buff/);
    expect(help).toMatch(/^--assume <id>=<reading> \(repeatable\) goes with every subcommand/m);
    expect(help.split("\n").length).toBeLessThan(zmdlogs.usage.split("\n").length / 4);
    // A word that is no view: the whole command's lines.
    expect(commandHelp(zmdlogs, "nosuchview")).toContain("efsim zmdlogs hits");
  });

  // Round 35 (the backlog-after-round-34 point 1): a view's arguments parse with zmdlogs' shared options and its own.
  it("parses a module's view with its own options only, so two views may give one name two types", () => {
    const c = { name: "z", options: { from: { type: "string" as const } }, subcommands: [{ name: "a", options: { kind: { type: "string" as const } } }, { name: "b", options: { kind: { type: "boolean" as const } } }] };
    expect(commandOptions(c, { help: { type: "boolean" } }, "a")).toEqual({ help: { type: "boolean" }, from: { type: "string" }, kind: { type: "string" } });
    expect(commandOptions(c, {}, "b")["kind"]).toEqual({ type: "boolean" });
    expect(commandOptions(c, {}, "other")).toEqual({ from: { type: "string" } });
    expect(() => commandOptions(c, { kind: { type: "string" } }, "b")).toThrow(/z b declares it unlike the global option/);
    expect(optionOwners([c], "kind")).toEqual(["z a", "z b"]);
    expect(optionOwners([zmdlogs], "why-kept")).toEqual(["zmdlogs decisions"]);
    const r = spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), "zmdlogs", "hits", "04d4", "--why-kept"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/zmdlogs has no option --why-kept \(zmdlogs decisions has one\)/);
  });

  it("names the nearest options of a mistyped one", () => {
    expect(nearestNames("trace-kit-buff", ["trace-buff", "kit-buff", "verbose", "from"]).slice(0, 2).sort()).toEqual(["kit-buff", "trace-buff"]);
    expect(nearestNames("trace", ["trace-buff", "trace-trigger", "json"])).toEqual(["trace-buff", "trace-trigger"]);
    expect(nearestNames("verbsoe", ["verbose", "json"])).toEqual(["verbose"]);
    expect(subcommandsWith(zmdlogs, "against-starts")).toEqual(["replay"]);
    const r = efsim("zmdlogs", "replay", "db87", "--trace");
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/zmdlogs has no option --trace; did you mean --trace-buff, .*\? efsim zmdlogs replay --help lists its options/);
  });
});

// Round 35 (the round-34-friction report point 2): a replaying view over --all or many fixtures takes the test lock.
describe("zmdlogs' views under the test lock", () => {
  it("takes it for a replaying view's --all or more than LOCK_FIXTURES fixtures, not from the hit cache or inside the lock", () => {
    const o = { sub: "stops", replaying: true, all: true, named: 0, cache: true, workers: undefined, env: {} };
    expect(viewLockKind(o)).toBe("single");
    expect(viewLockKind({ ...o, all: false, named: LOCK_FIXTURES })).toBeNull();
    expect(viewLockKind({ ...o, all: false, named: LOCK_FIXTURES + 1 })).toBe("single");
    expect(viewLockKind({ ...o, replaying: false })).toBeNull();
    expect(viewLockKind({ ...o, sub: "totals" })).toBeNull();
    expect(viewLockKind({ ...o, sub: "totals", cache: false, workers: "3" })).toBe("job");
    expect(viewLockKind({ ...o, env: { EFSIM_TEST_LOCK_HELD: "1" } })).toBeNull();
    expect(viewLockKind({ ...o, env: { EFSIM_NO_TEST_LOCK: "1" } })).toBeNull();
    for (const s of CACHED_VIEWS) expect(REPLAYING.has(s), s).toBe(true);
  });

  it("a view reading measure's kept records says which logs it would replay and how to avoid it (round 52, the round-51-energy report point 3)", () => {
    expect(keptMissingLine("resources", 0, false)).toBeNull();
    expect(keptMissingLine("resources", 12, true)).toBeNull();
    expect(keptMissingLine("resources", 12, false)).toMatch(/^zmdlogs resources: no kept records at this code for 12 log\(s\): `npm run measure` first .*or --kept-from <ref>/);
  });
});

// Round 30 (the backlog after round 29 point 4): the hidden holds under two readings, the lines that differ.
describe("zmdlogs holds --against", () => {
  it("compares the view under the run's readings and with the other reading, keyed by unit and bound", async () => {
    const data = loadGameData();
    const run = (against: string[]) => holds.run({ values: { verbose: false, against, dropped: false, all: false }, args: ["6339"], data: () => data, assume: {}, operators: [], selection: {} as never, workers: undefined, cache: false, progress: () => undefined, usage: "" });
    const same = String(await run(["follower-reach=full"]));
    expect(same).toMatch(/^zmdlogs-63398339803e: the hidden holds under the default readings \("was"\) and with follower-reach=full \("now"\)/);
    expect(same.split("\n")[1]).toBe("  the same: the reading moves no unit and no bound of the hidden holds");
    expect(outputDiff("x: 1 s of hidden\n  unit 0.26 s: placed at 2", "x: 1 s of hidden\n  unit 0.26 s: placed at 3", { key: new RegExp(HOLDS_KEY) })).toEqual(["~ unit 0.26 s", "    was: unit 0.26 s: placed at 2", "    now: unit 0.26 s: placed at 3"]);
  });
});

describe("zmdlogs core", () => {
  const run = (args: string[], json = false) => core.run({ values: { all: false, json }, args, data: loadGameData, assume: {}, operators: [], selection: {} as never, workers: undefined, cache: false, progress: () => undefined, usage: "" });

  it("prints a line a fight, and of one it can't play, why", async () => {
    const lines = String(await run(["92b4", "aff7", "2495"])).split("\n");
    expect(lines[1]).toMatch(/^92b4 +49 hits {2}plain 100\.0 \/ \d+\.\d% {2}damage \+0\.1 \/ [+-]\d+\.\d%/);
    expect(lines.slice(2, 4)).toEqual([
      "aff7  the lean core can't play several targets",
      expect.stringMatching(/^2495 {2}the lean core can't run this team: .*the stage's own rules on statuses/),
    ]);
  });

  it("gives a fight's record: the hits, what each side comes to, and what is lost first", async () => {
    const record = JSON.parse(String(await run(["92b4"], true))) as Record<"old" | "core", { readonly plain: Record<string, number> }> & { readonly hits: Record<string, number> };
    const sum = (counts: Record<string, number>) => Object.values(counts).reduce((a, b) => a + b, 0);
    expect([sum(record.hits), sum(record.old.plain)]).toEqual([49, 49]);
    expect(sum(record.core.plain)).toBeGreaterThan(40);
  });
});

describe("zmdlogs --operator", () => {
  it("takes an id, a name, or a unique part of either in any case (round 14: Chen for Chen Qianyu), refusing an ambiguous part", () => {
    const data = loadGameData();
    expect(operatorNamed(data, "Chen")).toBe("chr_0005_chen");
    expect(operatorNamed(data, "chr_0005_chen")).toBe("chr_0005_chen");
    expect(operatorNamed(data, "wulfa")).toBe("chr_0028_wulfa");
    expect(() => operatorNamed(data, "nobody-at-all")).toThrow(/--operator nobody-at-all: no operator/);
    expect(() => operatorNamed(data, "chr_00")).toThrow(/names \d+ operators/);
  });

  // Round 68 (the round-67-combo-windows report point 4).
  it("takes the flag repeated and each a comma list", () => {
    const data = loadGameData();
    expect(operatorsOf(data, ["Chen,wulfa", " chr_0016_laevat "])).toEqual(["chr_0005_chen", "chr_0028_wulfa", "chr_0016_laevat"]);
    expect(operatorsOf(data, [])).toEqual([]);
  });
});
