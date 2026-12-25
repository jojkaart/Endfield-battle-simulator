// The account of a played log (packages/logs account.ts and accountfill.ts; docs/design.md principle 7, "A log's replay
// says what it rejected"; round 102): every logged press and hit has exactly one fate, the fates add up to the log's
// own counts and damage for each way a log is played, a press nobody accounts for reads `unexplained`, and every view
// that prints a replay's result prints it.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { framesOf } from "@efsim/engine";
import { accountLines, accountProblems, accountsLine, buildAccount, checkAccount, checkReport, gateRows, gateSummary, logBuffReplay, loggedPresses, pairLandings, replayReport, TIMING_NOISE, totalsView, unaidedFightLines, unaidedOperatorLines, unaidedRun, type AccountHit, type AccountPress, type LogFixture } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";

/** The log's own counts: its placed casts and other cast events, its hits, its damage. */
function countsOf(fx: LogFixture, placement: ReturnType<typeof logBuffReplay>["placement"]) {
  const l = loggedPresses(data, fx, placement);
  return { casts: l.presses.length + Object.values(l.notPresses).reduce((a, b) => a + b, 0), hits: fx.hits.length, damage: fx.hits.reduce((a, h) => a + (h.uncapped ?? h.value), 0) };
}

const press = (t: number, hits: readonly number[], fate: AccountPress["fate"], reasons: AccountPress["reasons"] = []): AccountPress => ({ t, operator: ARCANE, kind: "basic", skill: "attack1", name: "basic attack 1", hits, fate, reasons });
const hit = (t: number, damage: number, landed: boolean | null): AccountHit => ({ t, operator: ARCANE, what: "attack1", damage, landed });

describe("an account of a made-up log", () => {
  const presses = [
    press(1000, [0], "as logged"),
    press(2000, [1], "late", [{ reason: "still on cooldown", amount: 0.5, unit: "s" }]),
    press(3000, [2], "dropped", [{ reason: "short of SP" }]),
    press(4000, [3], "other skill", [{ reason: "as attack2" }]),
    press(5000, [4], "against the rules", [{ reason: "still on cooldown", amount: 1, unit: "s" }, { reason: "without a combo icon" }]),
    press(6000, [5], null),
  ];
  const hits = [hit(1000, 100, true), hit(2000, 200, true), hit(3000, 300, false), hit(4000, 50, false), hit(5000, 150, true), hit(6000, 25, null), hit(7000, 175, true)];
  const a = buildAccount({ log: "aaaa", side: "unaided", presses, hits, notPresses: { "tick of a kit's buff": 2 }, extra: { n: 1, damage: 10 } });

  it("gives each press and hit one fate, and balances", () => {
    expect(accountProblems(a, { casts: 8, hits: 7, damage: 1000 })).toEqual([]);
    expect(a.presses.lines.map((l) => [l.fate, l.n, l.damage])).toEqual([["as logged", 1, 100], ["late", 1, 200], ["other skill", 1, 50], ["against the rules", 1, 150], ["dropped", 1, 300], ["unexplained", 1, 25]]);
    // A hit of no press that landed is as logged; one not known to have landed is unexplained.
    expect(a.hits.lines.map((l) => [l.fate, l.n, l.damage])).toEqual([["as logged", 2, 275], ["late", 1, 200], ["against the rules", 1, 150], ["dropped", 2, 350], ["unexplained", 1, 25]]);
    // Two reasons of one press: a line each, the press counted once.
    expect(a.presses.lines.find((l) => l.fate === "against the rules")?.reasons.map((r) => [r.reason, r.n])).toEqual([["still on cooldown", 1], ["without a combo icon", 1]]);
  });

  it("names what doesn't add up", () => {
    expect(accountProblems(a, { casts: 9, hits: 7, damage: 1100 })).toEqual([
      "aaaa (unaided): presses and what is none: 8 in the account, 9 in the log",
      "aaaa (unaided): the presses' fates and what is none: 8 in the account, 9 in the log",
      "aaaa (unaided): the hits' damage: 1000 in the account, 1100 in the log",
    ]);
  });

  it("reads: what landed, what didn't, what is unexplained or not played, then the other fates, the largest share first", () => {
    expect(accountLines(data, a)).toEqual([
      "1 of the log's 6 presses played as logged, 62.5% of its damage landed; beside it 1 landing the log doesn't have, 1.0%.",
      "Not landed: 2 hits, 35.0% of the damage: 1 of presses not played 30.0%; 1 of presses played as another attack 5.0%.",
      "Unexplained: 1 press from 6.00 s, 2.5% of the damage.",
      "Not played: 1 press from 3.00 s, 30.0% of the damage: 1 short of SP (Arcane basic attack 1 3.00 s).",
      "Played late: 1 press from 2.00 s, 20.0% of the damage: 1 still on cooldown, by 0.50 s (Arcane basic attack 1 2.00 s).",
      "Played though the simulator thinks it wasn't possible: 1 press from 5.00 s, 15.0% of the damage: 1 still on cooldown, by 1.00 s (Arcane basic attack 1 5.00 s); 1 without a combo icon (Arcane basic attack 1 5.00 s).",
      "Played as another attack than logged: 1 press from 4.00 s, 5.0% of the damage: 1 as attack2 (Arcane basic attack 1 4.00 s).",
    ]);
    expect(accountLines(data, a, { full: true }).at(-1)).toBe("In the log but no press: 2 tick of a kit's buff.");
  });

  it("says of a dropped press without hits that it can change what follows, never 0% of the damage", () => {
    const busy = (t: number, amount: number) => press(t, [], "late", [{ reason: "with the operator still busy", amount, unit: "s" }]);
    const b = buildAccount({
      log: "cccc",
      side: "check",
      presses: [press(1000, [0], "as logged", [{ reason: TIMING_NOISE, amount: 0.1, unit: "s" }]), press(2000, [], "dropped", [{ reason: "short of SP" }]), press(2500, [1], "dropped", [{ reason: "short of SP" }]), press(2600, [], "dropped", [{ reason: "short of SP" }]), busy(3000, 0.2), busy(4000, 0.9), busy(5000, 0.5)],
      hits: [hit(1000, 100, true), hit(2500, 100, false)],
      notPresses: {},
    });
    expect(accountLines(data, b)).toEqual([
      "1 of the log's 7 presses played as logged (1 of them up to 0.1 s off what the rules allow: timing noise), 50.0% of its damage landed.",
      "Not landed: 1 hit, 50.0% of the damage: 1 of presses not played 50.0%.",
      "Not played: 3 presses from 2.00 s, 50.0% of the damage (2 with no hits of their own, but they can change what follows): 3 short of SP (Arcane basic attack 1 2.00 s, Arcane basic attack 1 2.50 s, …).",
      // The two examples: those with the most of it.
      "Played late: 3 presses from 3.00 s, no hits of their own, but they can change what follows: 3 with the operator still busy, by at most 0.90 s (Arcane basic attack 1 4.00 s, Arcane basic attack 1 5.00 s, …).",
    ]);
  });

  it("is one line where nothing was rejected", () => {
    const all = buildAccount({ log: "bbbb", side: "check", presses: [press(1000, [0], "as logged")], hits: [hit(1000, 100, true)], notPresses: {} });
    expect(accountLines(data, all)).toEqual(["All of the log's 1 press and 1 hit played as logged."]);
    expect(accountsLine([a, all, undefined])).toBe(
      "What of 2 logs was played: 2 of 7 presses as logged, 1 not played (27.3%), 1 late (18.2%), 1 though the simulator thinks it wasn't possible (13.6%), 1 as another attack (4.5%), 1 unexplained (2.3%) (each with its share of the damage); 34.1% of the damage didn't land, most in aaaa 35.0% (1 of the 3 runs kept without an account, from before round 102: --fresh)",
    );
  });

  it("pairs a logged hit with one landing of its key, the nearest first", () => {
    const at = (key: string, frame: number) => ({ key, frame, damage: 1 });
    expect([...pairLandings([at("a", 10), at("a", 100), null, at("b", 50)], [at("a", 90), at("c", 50)])]).toEqual([[1, 0]]);
  });
});

// 1d91 almost all played, fc63 with skipped and impossible presses, a1aa with a press made on its kit's last frame for it.
describe.each(["1d91", "fc63", "a1aa"])("the account of a real log (%s)", (id) => {
  const fx = devFixture(id);
  const replay = logBuffReplay(data, fx);
  const log = countsOf(fx, replay.placement);

  it("balances for the log check's replay, nothing unexplained, with the time-gate counters' numbers", () => {
    const a = checkAccount(data, id, fx, replay.replay, replay.placement);
    expect(accountProblems(a, log)).toEqual([]);
    expect(a.presses.lines.filter((l) => l.fate === "unexplained")).toEqual([]);
    const g = gateSummary(gateRows(data, id, fx, { replay: replay.replay }).rows);
    const n = (reason: string) => a.presses.lines.flatMap((l) => l.reasons).filter((r) => r.reason === reason).reduce((s, r) => s + r.n, 0);
    expect([n("still on cooldown"), n("without a combo icon"), n("past an older combo icon")]).toEqual([g.cooldown.early, g.windowShut.shut, g.older?.n ?? 0]);
  });

  it("balances for the unaided simulation, nothing unexplained", () => {
    const a = unaidedRun(data, id, fx, { replay }).account;
    expect(a && accountProblems(a, log)).toEqual([]);
    expect(a?.presses.lines.filter((l) => l.fate === "unexplained")).toEqual([]);
  });

  it("stands under the first line of every view that prints the replay's result", () => {
    const lines = accountLines(data, checkAccount(data, id, fx, replay.replay, replay.placement));
    const run = unaidedRun(data, id, fx, { replay });
    const under = (text: string) => text.split("\n").slice(1, 1 + lines.length).map((l) => l.trim());
    expect(under(checkReport(data, fx, { logBuffs: false, simulate: false }))).toEqual(lines);
    expect(under(checkReport(data, fx, { logBuffs: false, simulate: true }))).toEqual(lines);
    expect(under(totalsView(data, fx, {}))).toEqual(lines);
    expect(under(replayReport(data, fx, {}))).toEqual(lines);
    const unaided = accountLines(data, run.account as NonNullable<typeof run.account>);
    expect(unaidedFightLines(data, run).slice(1, 1 + unaided.length).map((l) => l.trim())).toEqual(unaided);
    expect(unaidedOperatorLines(data, [run])).toContain(accountsLine([run.account]));
  });
});

it("the unaided run makes a press a few frames after its kit's last frame for it there, and the account calls it late", () => {
  // Typhoeus's second aerial shot, a frame or two after her idle hover's end on the simulation's clock (round 102): refused,
  // it cost her the hover, its combo and the next hover's five shots.
  const run = unaidedRun(data, "a1aa", devFixture("a1aa"));
  const tied = run.presses.filter((p) => p.tied !== undefined);
  expect(tied.map((p) => p.skillId)).toEqual(["chr_0034_typhoea_floating_attack2"]);
  for (const p of tied) {
    expect(p.tied).toBeGreaterThan(0);
    expect(p.tied).toBeLessThanOrEqual(3);
    expect(p.start).toBe(p.logged - (p.tied as number));
  }
  // (Her last shot at 59.86 s is pushed past the log's end by other delays.)
  expect(run.presses.filter((p) => p.operator === "chr_0034_typhoea" && p.start === null && p.logged < framesOf(59))).toEqual([]);
  // Her last burst lands a few frames after the log's last hit.
  expect(run.account?.hits.lines.flatMap((l) => l.reasons).find((r) => r.reason === "landing just past the log's end")?.damage).toBeGreaterThan(0);
  const line = run.account?.presses.lines.find((l) => l.fate === "late");
  expect(line?.reasons.find((r) => r.reason === "just after its kit's last frame for it")?.n).toBe(1);
});

it("a press the replay loses without a word is unexplained", () => {
  const fx = devFixture("1d91");
  const { replay, placement } = logBuffReplay(data, fx);
  const at = replay.made.findIndex((m) => m.cast.landings.length > 0);
  const lossy = new Proxy(replay, { get: (t, k) => (k === "made" ? t.made.filter((_, i) => i !== at) : Reflect.get(t, k)) });
  const a = checkAccount(data, "1d91", fx, lossy, placement);
  expect(a.presses.lines.find((l) => l.fate === "unexplained")?.n).toBe(1);
  expect(accountProblems(a, countsOf(fx, placement))).toEqual([]);
  expect(accountLines(data, a).some((l) => l.startsWith("Unexplained: 1 press from "))).toBe(true);
});
