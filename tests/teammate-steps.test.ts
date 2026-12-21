// Teammates' own attacks per step (round 67, agent B; packages/logs/src/teammatesteps.ts, the probe
// scripts/probes/teammates/teammate-steps.ts): the log check's replay's presses forced at their logged frames, the
// engine's teammate model (timeline/teammates.ts) attacking in the log's free time, both sides counted.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { createContext, init, reachClass, TEAMMATE_START_FRAMES } from "@efsim/engine";
import { forcedTeammateCounts, forcedTeammateRun, logBuffReplay, unaidedScenario, withCastBeforeLog, freeStretches, stretchLengthClass, tallyTeammates, teammateSide, teammateSteps, unaidedFightLines, unaidedOperatorLines, type TeammateStep, type TeammateStepsRun, type UnaidedRun } from "@efsim/logs";
import { compareLines, movedRows, parseArgs, quantile, shareWords, stretchTimings, timingLines } from "../scripts/probes/teammates/teammate-steps.ts";
import { consistencyLines, lengthLines, paceLines, runLines } from "../scripts/probes/teammates/step-value.ts";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const step = (frame: number, skill: string, final = false): TeammateStep => ({ frame, last: frame + 10, skill, hits: 1, damage: 100, final });

describe("freeStretches", () => {
  it("leaves out the busy stretches, overlapping ones merged, each free one after the busy kind that ended last", () => {
    const free = freeStretches([{ from: 0, to: 30, kind: "control" }, { from: 90, to: 150, kind: "battle" }, { from: 120, to: 180, kind: "combo" }], 300);
    expect(free).toEqual([{ from: 30, to: 90, after: "control" }, { from: 180, to: 300, after: "combo" }]);
    expect(freeStretches([], 60)).toEqual([{ from: 0, to: 60, after: "start" }]);
  });
});

describe("teammateSide", () => {
  it("counts runs (steps TEAMMATE_RUN_GAP_MS apart, a step's last hit to the next's start) and those reaching a Final Strike", () => {
    const side = teammateSide([step(0, "a1"), step(20, "a2"), step(40, "a3", true), step(200, "a1"), step(220, "a2")]);
    expect([side.steps, side.hits, side.damage, side.runs, side.fullRuns]).toEqual([5, 5, 500, 2, 1]);
    expect(side.bySkill).toEqual({ a1: 2, a2: 2, a3: 1 });
    expect(side.landedSteps).toBe(5);
    expect(teammateSide([step(0, "a1"), { ...step(20, "a2"), hits: 0, damage: 0 }])).toMatchObject({ steps: 2, landedSteps: 1 });
  });
});

// Round 68 (the round-67-teammates report point 2): `zmdlogs unaided` prints this count beside its own teammate line.
describe("forcedTeammateCounts", () => {
  it("gives per operator the model's steps and the log's in the free stretches, in the unaided run's shape, and its lines print it", () => {
    const run: Pick<TeammateStepsRun, "rows"> = {
      rows: [{ operator: "op", freeFrames: 600, outside: { log: 1, model: 2 }, free: [{ from: 0, to: 600, after: "start" }], log: teammateSide([step(10, "a1"), step(30, "a2")]), model: teammateSide([step(10, "a1"), step(30, "a2"), step(50, "a3"), { ...step(70, "a4"), hits: 0, damage: 0 }]) }],
    };
    const counts = forcedTeammateCounts(run);
    // Round 84 (the round-74-a-teammates report point 4): the share is the landed steps', a log showing no other.
    expect(counts).toEqual({ op: { simulated: { casts: 4, landed: 3, damage: 300 }, logged: { casts: 2, damage: 200 } } });
    const unaided: UnaidedRun = { log: "x", team: ["op"], several: false, durationFrames: 600, presses: [], notPressed: {}, teammates: { op: { simulated: { casts: 4, damage: 400 }, logged: { casts: 2, damage: 200 } } }, forcedTeammates: counts, simulated: { total: 1, perOperator: { op: 1 }, perKind: {} }, logged: { total: 1, perOperator: { op: 1 }, perKind: {} } };
    const table = unaidedOperatorLines(data, [unaided]).join("\n");
    expect(table).toMatch(/Teammates' own attacks .*: 4 chain steps, .*; forced run .*: model 4 steps \(1 land no hit\) \(300 damage\), log 2 \(200\): \+50\.0% steps with a hit, \+50\.0% damage/);
    expect(table).toMatch(/own attacks while not controlled: 4 chain steps \(400 damage\) simulated against 2 \(200\) logged; forced run: model 4 steps \(1 land no hit\) \(300 damage\), log 2 \(200\)$/m);
    expect(unaidedFightLines(data, unaided).join("\n")).toMatch(/own attacks while not controlled: 4 chain steps .*; forced run: model 4 steps \(1 land no hit\) \(300 damage\), log 2 \(200\)$/m);
  });
});

describe("tallyTeammates", () => {
  it("tallies each side's steps that start in a stretch by the stretch's key", () => {
    const run: TeammateStepsRun = {
      log: "x", durationFrames: 900, failed: [],
      rows: [{
        operator: "op", freeFrames: 600, outside: { log: 0, model: 0 },
        free: [{ from: 0, to: 30, after: "start" }, { from: 300, to: 870, after: "battle" }],
        log: teammateSide([step(320, "a1")]), model: teammateSide([step(10, "a1"), step(310, "a1"), step(330, "a2")]),
      }],
    };
    const t = tallyTeammates([run], (_row, w) => stretchLengthClass(w));
    expect(t.get("under 2 s")).toMatchObject({ rows: 1, stretches: 1, freeFrames: 30, log: { steps: 0 }, model: { steps: 1 } });
    expect(t.get("16 s and over")).toMatchObject({ freeFrames: 570, log: { steps: 1, damage: 100 }, model: { steps: 2, hits: 2 } });
  });
});

describe("teammateSteps", () => {
  // 1a77: Akekuri and Wulfgard attack on their own for most of the fight.
  const fx = devFixture("1a77");
  const run = teammateSteps(data, "1a77", { ...fx });
  const before = teammateSteps(data, "1a77", { ...fx }, { assume: { "teammate-start": "at-once" }, freeFrom: run });

  it("makes the replay's pre-fight press as the unaided run does (1d91: Liino's Vocalist Stance entered at −0.57 s, its buffs from before the log; round 70)", () => {
    const f = devFixture("1d91");
    const replay = logBuffReplay(data, f);
    const pre = replay.replay.beforeLog?.[0];
    expect(pre?.operator).toBe("chr_0035_liino");
    const forced = forcedTeammateRun(data, f, { replay });
    const casts = forced.final.casts.filter((c) => c.frame < 0);
    expect(casts.map((c) => [c.operator, c.skill])).toEqual([[pre?.operator, pre?.skillId]]);
    const ctx = createContext(data, unaidedScenario(data, f, undefined));
    const own = withCastBeforeLog(ctx, init(ctx), pre as NonNullable<typeof pre>).buffs.filter((b) => b.owner === "chr_0035_liino");
    expect(own.length).toBeGreaterThan(0);
    // The unaided run's pre-fight buffs are the forced run's at its start: the same ids from the same frames.
    for (const b of own) expect(forced.final.buffs.some((x) => x.id === b.id && x.owner === b.owner && x.appliedAt === b.appliedAt) || b.expiresAt < forced.final.frame).toBe(true);
    // Her stance's action, from before the log, is busy time of hers.
    const liino = forced.busy.get("chr_0035_liino") ?? [];
    expect(liino.some((s) => s.from < 0)).toBe(true);
  });

  it("keeps one chain per teammate after a pre-fight press (1d91: the press's run had scheduled every teammate's attack again, two chains each, Arcane's steps ×2; round 70)", () => {
    const f = devFixture("1d91");
    const pre = logBuffReplay(data, f).replay.beforeLog?.[0] as NonNullable<ReturnType<typeof logBuffReplay>["replay"]["beforeLog"]>[number];
    const ctx = createContext(data, unaidedScenario(data, f, undefined));
    const autos = (st: ReturnType<typeof init>) => st.scheduled.filter((x) => x.kind === "auto").map((x) => [x.kind === "auto" ? x.operator : "", x.frame]);
    const start = init(ctx);
    expect(autos(withCastBeforeLog(ctx, start, pre))).toEqual(autos(start));
  });

  it("opens a shut combo window for a press forced on it (b7b3: Si's combo's scale reads the window's count; the run threw)", () => {
    expect(teammateSteps(data, "b7b3", { ...devFixture("b7b3") }).failed).toEqual([]);
  });

  it("forces every press of the replay's, and counts both sides' steps only in each operator's free stretches", () => {
    expect(run.failed).toEqual([]);
    const log = run.rows.reduce((a, r) => a + r.log.steps, 0);
    expect(log).toBeGreaterThan(30);
    for (const r of run.rows) {
      for (const s of [...r.log.list, ...r.model.list]) expect(r.free.some((w) => w.from <= s.frame && s.frame < w.to)).toBe(true);
    }
  });

  it("starts a teammate's chain its reach class's delay after it becomes free, and the old reading at once", () => {
    const first = (row: TeammateStepsRun["rows"][number]) => row.free.flatMap((w) => {
      const s = row.model.list.find((x) => x.frame >= w.from && x.frame < w.to);
      return s ? [s.frame - w.from] : [];
    });
    // teammate-start's default `reach`: none of a stretch's first steps sooner than about its class's delay (1a77:
    // Wulfgard far, 2.5 s; Akekuri melee, 4 s); `at-once` some at once.
    const classes = new Set<string>();
    for (const row of run.rows) {
      const cls = reachClass(data, row.operator) ?? "melee";
      if (!first(row).length) continue;
      classes.add(cls);
      expect(Math.min(...first(row))).toBeGreaterThanOrEqual(TEAMMATE_START_FRAMES[cls] - 3);
    }
    expect([...classes].sort()).toEqual(["far", "melee"]);
    expect(Math.min(...before.rows.flatMap(first))).toBeLessThan(5);
    expect(before.rows.reduce((a, r) => a + r.model.steps, 0)).toBeGreaterThan(run.rows.reduce((a, r) => a + r.model.steps, 0));
    // The log's side is the replay's either way.
    expect(before.rows.map((r) => r.log.steps)).toEqual(run.rows.map((r) => r.log.steps));
  });
});

describe("the probe", () => {
  it("parses readings and words a share", () => {
    expect(parseArgs(["b7b3", "--against", "teammate-start=at-once", "--fights"])).toMatchObject({ ids: ["b7b3"], against: [{ "teammate-start": "at-once" }], fights: true });
    expect(parseArgs(["--against", "teammate-start=at-once,teammate-pause=6.5s"]).against).toEqual([{ "teammate-start": "at-once", "teammate-pause": "6.5s" }]);
    expect(() => parseArgs(["--assume", "x"])).toThrow(/<id>=<reading>/);
    expect(() => parseArgs(["--assume", "a=b,c=d"])).toThrow(/<id>=<reading>/);
    expect(parseArgs(["--from", "a.jsonl", "--compare", "b.jsonl"])).toMatchObject({ from: "a.jsonl", compare: "b.jsonl" });
    expect(() => parseArgs(["--compare", "b.jsonl", "--json"])).toThrow(/not with --json/);
    expect([shareWords(150, 100), shareWords(0, 0), shareWords(80, 100)]).toEqual(["+50.0%", "—", "-20.0%"]);
    expect(parseArgs(["--log-timing"]).logTiming).toBe(true);
  });

  it("times the log's steps in each free stretch: the first step's delay, the gaps after a full chain, the empty stretches", () => {
    const run: TeammateStepsRun = {
      log: "x", durationFrames: 900, failed: [],
      rows: [{
        operator: "op", freeFrames: 600, outside: { log: 0, model: 0 },
        free: [{ from: 0, to: 300, after: "start" }, { from: 400, to: 600, after: "battle" }],
        log: teammateSide([step(60, "a1"), step(80, "a2", true), step(120, "a1")]), model: teammateSide([]),
      }],
    };
    const t = stretchTimings([run]);
    expect(t).toEqual([
      { operator: "op", after: "start", length: 300, first: 60, gaps: [30], steps: 3 },
      { operator: "op", after: "battle", length: 200, first: null, gaps: [], steps: 0 },
    ]);
    expect(quantile([3, 1, 2], 0.5)).toBe(2);
    const lines = timingLines(t, () => "all");
    expect(lines[0]).toMatch(/all +2 stretches {2}first step +1: median 2\.00 s .* after a full chain +1: median 1\.00 s .* 4–8 s 1\/1, 8–16 s 0\/1$/);
  });
});

// Round 84 (the round-74-a-teammates report point 2): step-value.ts's tables from the rows, round 74's scratch scripts.
describe("step-value.ts's tables", () => {
  const run = (log: string, model: readonly TeammateStep[]): TeammateStepsRun => ({
    log, durationFrames: 900, failed: [],
    rows: [{ operator: "op", freeFrames: 900, outside: { log: 0, model: 0 }, free: [{ from: 0, to: 900, after: "start" }], log: teammateSide([step(0, "a1"), step(20, "a2"), step(44, "a3", true), step(200, "a1"), step(222, "a2"), step(250, "a3", true)]), model: teammateSide(model) }],
  });
  const same = run("aaaa", [step(0, "a1"), step(24, "a2"), step(48, "a3", true), step(200, "a1"), step(224, "a2"), step(248, "a3", true)]);
  const few = run("bbbb", [step(0, "a1"), step(24, "a2"), { ...step(48, "a3", true), hits: 0, damage: 0 }]);

  it("gives the pace of each pair of steps inside a run, the gap between two runs left out", () => {
    const lines = paceLines([same], (x) => x);
    expect(lines.slice(1).map((l) => l.replace(/\s+/g, " ").trim())).toEqual(["op a1 → a2 22 ×2 | 24 ×2 +2", "op a2 → a3 28 ×2 | 24 ×2 -4"]);
  });

  it("gives runs a free minute, steps a run and full chains, and the fights the model is off in", () => {
    expect(runLines([same, few], (x) => x)[1]).toMatch(/^ {2}op +60 s {2} 4\.00 runs\/min, 3\.00 steps a run, 100% full \| {2}3\.00 runs\/min, 3\.00 steps a run, 100% full$/);
    // bbbb: two of the log's six steps land a hit in the model.
    expect(consistencyLines([same, few], (x) => x)[1]).toMatch(/^ {2}op +2 fights {2}steps 0 over, 1 near, 1 under .*; damage 0 over, 1 near, 1 under .*; bbbb -66\.7%, aaaa \+0\.0%$/);
    expect(lengthLines([same])[1]).toMatch(/^ {2}16 s and over .* log +6 steps/);
  });
});

// Round 71 (the round-70-unaided-variants report point 5): two runs' rows files compared, before → after.
describe("the probe's --compare", () => {
  const row = (operator: string, freeFrames: number, model: number): TeammateStepsRun["rows"][number] => ({ operator, freeFrames, outside: { log: 0, model: 0 }, free: [{ from: 0, to: freeFrames, after: "start" }], log: teammateSide([step(10, "a1"), step(40, "a2")]), model: teammateSide(Array.from({ length: model }, (_, i) => step(10 + 30 * i, "a1"))) });
  const run = (log: string, rows: TeammateStepsRun["rows"]): TeammateStepsRun => ({ log, durationFrames: 900, rows, failed: [] });
  const before = [run("aaaa", [row("op1", 300, 2), row("op2", 600, 3)]), run("bbbb", [row("op1", 300, 2)]), run("cccc", [row("op1", 300, 1)])];
  const after = [run("aaaa", [row("op1", 300, 2), row("op2", 450, 2)]), run("bbbb", [row("op1", 300, 2)]), run("dddd", [row("op1", 300, 1)])];

  it("names the fights and operators whose model steps or free frames moved, and the fights only one side has", () => {
    expect(movedRows(before, after)).toEqual([{ log: "aaaa", operator: "op2", free: [600, 450], model: [3, 2], logged: [2, 2] }]);
    const text = compareLines(data, ["b", "a"], before, after).join("\n");
    expect(text).toMatch(/^Before → after: b → a, the 2 fight\(s\) both runs have/);
    expect(text).toMatch(/ {2}all +free +40 → +35 s {2}model +7 → +6 steps \(those with a hit \+16\.7% → \+0\.0% of the log's 6\)/);
    expect(text).toMatch(/Moved \(model steps or free frames\): 1 fight-operator\(s\) in 1 fight\(s\):\n {2}aaaa op2 +free 20 → 15 s {2}model 3 → 2 steps {2}log 2/);
    expect(text).toMatch(/Only before: cccc\nOnly after: dddd$/);
  });
});
