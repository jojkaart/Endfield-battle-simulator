// Fights played ahead on other threads (packages/lean pool.ts): the same answers, whatever the number of threads.
import { MessagePort } from "node:worker_threads";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveRuleList } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { LeanCore } from "@efsim/lean";
import { readScenario } from "@efsim/cli";
import { CorePlayer, SearchRuns } from "../packages/cli/src/ruleruns.ts";
import { LoadedCore } from "../packages/lean/src/loaded.ts";
import { MOST_FIGHTS, threadsToPlayOn, type Batch } from "../packages/lean/src/pool.ts";
import { guidedSearch } from "../packages/cli/src/guided.ts";
import { threadsOf } from "../scripts/with-lock.ts";
import { fixedRules } from "./helpers/rule-lists.ts";
import { testTimeout } from "./helpers/timeout.ts";

const data = loadGameData();
const scenario = readScenario("examples/si-mimino-rossi-akekuri.scenario.json");
const zero = readScenario("examples/si-mimino-rossi-akekuri-zero.scenario.json");
const team = scenario.team.map(({ operator }) => operator);
const list = resolveRuleList(data, team, fixedRules("akekuri"));
const plainer = { ...list, rules: list.rules.slice(1) };

const on = (threads: string) => vi.stubEnv("EFSIM_THREADS", threads);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const wanted = [scenario, zero].flatMap((fight) => [list, plainer].map((one) => ({ scenario: fight, list: one, seeds: 3, first: 5, checked: 1 })));
const played = (settings = {}) => new SearchRuns(data, { seconds: 40, reaction: 0.3, ...settings }).each(wanted);

describe("a search on several threads", () => {
  it("has the runs it has on one, and plays none of them itself", () => {
    on("1");
    const alone = played();
    on("3");
    const ask = vi.spyOn(LoadedCore.prototype, "ask");
    expect(played()).toEqual(alone);
    // The example checks play a run's presses again, here.
    expect(ask.mock.calls.filter(([, text]) => text.includes('"by":{"rules"'))).toEqual([]);
  });

  it("plays each seed at its own reaction", () => {
    const settings = { reactions: [0.2, 0.5] };
    on("1");
    const alone = played(settings);
    on("2");
    expect(played(settings)).toEqual(alone);
  });

  it("plays a list that comes twice once, and the batch in one go", () => {
    on("2");
    const post = vi.spyOn(MessagePort.prototype, "postMessage");
    const runs = new SearchRuns(data, { seconds: 20, reaction: 0.3 }).each([list, plainer, list, plainer].map((one) => ({ scenario, list: one, seeds: 3, first: 1 })));
    expect(runs.slice(2)).toEqual(runs.slice(0, 2));
    expect(post.mock.calls.map(([batch]) => (batch as Batch).questions.length)).toEqual([6, 6]);
  });

  it("has no more fights waiting than memory has room for, where each tells of every landing", () => {
    on("2");
    const post = vi.spyOn(MessagePort.prototype, "postMessage");
    new CorePlayer(data).runs({ scenario: { ...scenario, durationFrames: 300 }, list, seeds: 20, firstSeed: 1, reactionSeconds: 0.3, record: true });
    expect(post.mock.calls.map(([batch]) => (batch as Batch).questions.length)).toEqual([16, 16, 4, 4]);
  });

  it("finds what a search finds on one", () => {
    const short = { ...scenario, durationFrames: 1800 };
    const found = () => {
      const { rounds, start } = guidedSearch(data, short, plainer, { seconds: 60, rounds: 2, verifySeeds: 0, checkSeeds: 0 });
      return { rounds, start };
    };
    on("1");
    const alone = found();
    on("2");
    expect(found()).toEqual(alone);
  }, testTimeout(120_000));

  it("plays itself what a thread that died leaves, and goes on with new ones", () => {
    on("1");
    const alone = played();
    on("4");
    const said = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const wait = vi.spyOn(Atomics, "wait").mockReturnValue("timed-out");
    expect(played()).toEqual(alone);
    expect(said).toHaveBeenCalledWith(expect.stringContaining("has said nothing"));
    wait.mockRestore();
    said.mockClear();
    expect(played()).toEqual(alone);
    expect(said).not.toHaveBeenCalled();
  });

  it("tells the threads of a fight again once they have forgotten it", () => {
    const fights = Array.from({ length: MOST_FIGHTS + 2 }, (_, i) => ({ ...scenario, durationFrames: 300 + 30 * i }));
    const asked = [...fights, ...fights].map((fight) => ({ scenario: fight, list, seeds: 2, firstSeed: 1, reactionSeconds: 0.3 }));
    on("1");
    const alone = new CorePlayer(data).each(asked);
    on("2");
    const player = new CorePlayer(data);
    expect(asked.map((one) => player.runs(one))).toEqual(alone);
  });

  it("says what stopped the core, as it does on one", () => {
    const core = new LeanCore({ nothing: "a fight" });
    const broken = { what: "play", text: "{}" } as const;
    on("2");
    core.ahead([broken, broken]);
    expect(() => core.playOne(1, { rules: {} }, { energy: [] })).toThrow("the lean core stopped");
  });
});

describe("EFSIM_THREADS", () => {
  it("is the number of threads, and nothing else", () => {
    on("2");
    expect(threadsToPlayOn()).toBe(2);
    for (const wrong of ["0", "1.5", "all"]) {
      on(wrong);
      expect(threadsToPlayOn).toThrow(`EFSIM_THREADS is ${wrong}`);
    }
  });

  it("is a locked job's own in a lane it shares, and not set for one that has the machine", () => {
    expect([threadsOf("single", undefined), threadsOf("short", undefined), threadsOf("short", 2)]).toEqual([{ EFSIM_THREADS: "1" }, { EFSIM_THREADS: "1" }, { EFSIM_THREADS: "2" }]);
    expect(threadsOf("job", undefined)).toEqual({});
  });
});
