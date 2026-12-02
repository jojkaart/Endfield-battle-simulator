// `zmdlogs replay --trace-trigger <spec> --against-starts <game buff>` (round 22, the Estella-Akekuri report point 3):
// a trigger's firings against the log's starts of the buff it makes. 8056's first Akekuri ultimate: the replay's
// Frontiers SP trigger fires three times (17.27, 18.33, 19.20 s), the log starts the buff once; the two extra firings
// come at the SP cap (in-game test 112, open-problems "Akekuri: her SP grants").
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { computeStats, kitBuffSeconds, type Build } from "@efsim/engine";
import { devFixtures, loggedRuns, logBuffReplay, refreshWords, replayView, startPairs } from "@efsim/logs";

const data = loadGameData();

describe("firings against a game buff's logged starts", () => {
  it("pairs each firing with the nearest start within 400 ms, once, and keeps the rest on their side", () => {
    const noState = { stateAt: () => undefined as never };
    const pairs = startPairs(noState, [30, 60, 150], [1000, 1100, 5000]);
    expect(pairs.map((p) => [p.firing, p.logged])).toEqual([[1000, 1000], [null, 1100], [2000, null], [5000, 5000]]);
  });

  // Round 30 (the round-31 Arcane report point 1): a replay-only firing inside a logged run is a refresh; the run's
  // last listing says whether the game kept it (00ae's Solemn Phalanx INT buff: never; 8915's: kept).
  it("tells a refresh the run's listing fits from one a holder's later hit shows it didn't keep", () => {
    const runs = loggedRuns({ hits: [{ t: 7420, operator: "a", effects: [{ buff: "b", source: "o", since: 7420 }] }, { t: 26690, operator: "a", effects: [{ buff: "b", source: "o", since: 7420 }] }, { t: 30000, operator: "a", effects: [] }] } as never, /^b$/, "o");
    expect(runs).toEqual([{ since: 7420, last: 26690, holders: ["a"] }]);
    const hits = [{ t: 30000, operator: "a" }];
    expect(refreshWords(runs, 24730, 20000, hits)).toMatch(/^ {2}refresh not kept: inside the run since 7\.42, listed to 26\.69, unlisted on 30\.00's hit though this refresh would run to 44\.73/);
    expect(refreshWords(runs, 6000, 20000, hits)).toBe("");
    expect(refreshWords([{ since: 31010, last: 68890, holders: ["a"] }], 46270, 20000, hits)).toMatch(/^ {2}refresh fits: .* as long as this refresh \(to 66\.27/);
    expect(refreshWords(runs, 24730, 20000, [])).toMatch(/^ {2}refresh\? .*no hit of its holders/);
    expect(refreshWords(runs, 24730, null, hits)).toMatch(/^ {2}refresh\? .*\(its span 19\.27 s\)/);
  });

  // Round 31 (round 30's own report point 1): one resolver of a kit buff's duration, the timeline's (applyBuff takes it).
  it("resolves a kit buff's duration as the timeline does: the application's, else the buff's, none Infinity", () => {
    const fx = (devFixtures({ ids: ["8056"] })[0] as { fx: { team: readonly Build[] } }).fx;
    const build = fx.team[0] as Build;
    const panel = computeStats(data, build);
    expect(kitBuffSeconds(data, build, panel, "x", { duration: 5 })).toBe(5);
    expect(kitBuffSeconds(data, build, panel, "x", { duration: 5 }, 2)).toBe(2);
    expect(kitBuffSeconds(data, build, panel, "x", {})).toBe(Infinity);
  });

  it("8056: Frontiers fires twice more at the SP cap than the log applies it in her first ultimate", () => {
    const [d] = devFixtures({ ids: ["8056"] });
    const fx = (d as NonNullable<typeof d>).fx;
    const text = replayView(data, fx, { trace: ["trigger:suit_atb01.skill_sp"], againstStarts: /buff_equipsuit_combosuit_01_adddamage/ });
    const head = text.split("\n").find((l) => l.startsWith("STARTS chr_0019_karin:suit_atb01.skill_sp"));
    expect(head).toMatch(/: \d+ both, [2-9] replay only \([2-9] at the SP cap\), \d+ log only(;|$)/);
    expect(text).toMatch(/^ +18\.3\d {2}fired 18\.3\d {2}replay only {2}SP 300 \(at the cap\)( {2}refresh|$)/m);
    expect(logBuffReplay(data, fx).replay.triggerTraces).toEqual([]);
  });
});
