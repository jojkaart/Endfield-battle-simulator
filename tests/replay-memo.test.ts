// packages/logs replaymemo.ts (round 57, the test suites' time): the suites' memo of the log replay and placement.
// The same call answers the same object; anything a caller could have changed in between (an unfrozen data copy, an
// edited fixture, a placement the memo didn't make), and another fixture object of the same log, is made again;
// EFSIM_REPLAY_MEMO_CHECK catches a caller changing a shared answer.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { GameData } from "@efsim/engine";
import { checkReplayMemo, fingerprint, memoized, memoizedFixture, memoizeReplays, replayMemoStats, type LogFixture } from "@efsim/logs";
import { replaysReport, type ReplayCall } from "../scripts/test-times.ts";

const frozen = Object.freeze({}) as unknown as GameData;
const fixture = (n: number) => ({ id: "zmdlogs-test", hits: [{ t: n }] }) as unknown as LogFixture;

describe("the replay memo", () => {
  const was = process.env["EFSIM_REPLAY_MEMO_CHECK"];
  afterEach(() => {
    memoizeReplays(true, { capacity: 16 });
    if (was === undefined) delete process.env["EFSIM_REPLAY_MEMO_CHECK"];
    else process.env["EFSIM_REPLAY_MEMO_CHECK"] = was;
  });
  const make = () => ({ made: Math.random() });

  it("answers the same call with the same object: the same fixture object, unedited, and the same readings", () => {
    memoizeReplays(false);
    memoizeReplays(true);
    const fx = fixture(1);
    const a = memoized("t", frozen, fx, [null], [], make);
    expect(memoized("t", frozen, fx, [null], [], make)).toBe(a);
    // The same log read again is another fixture (the answers key its hit objects).
    expect(memoized("t", frozen, fixture(1), [null], [], make)).not.toBe(a);
    expect(memoized("t", frozen, fx, [{ "check-crits": "none" }], [], make)).not.toBe(a);
    expect(memoized("u", frozen, fx, [null], [], make)).not.toBe(a);
    // A replay keyed by a placement the memo made; never by a caller's own.
    const placement = memoized("p", frozen, fx, [null], [], make);
    const r = memoized("r", frozen, fx, [null], [placement], make);
    expect(memoized("r", frozen, fx, [null], [placement], make)).toBe(r);
    const own = { made: 0 };
    expect(memoized("r", frozen, fx, [null], [own], make)).not.toBe(memoized("r", frozen, fx, [null], [own], make));
    // An edited fixture is made again.
    (fx.hits as unknown as { t: number }[]).push({ t: 2 });
    expect(memoized("t", frozen, fx, [null], [], make)).not.toBe(a);
  });

  it("makes again for unfrozen data, with the memo off, and past its capacity", () => {
    const fx = fixture(1);
    const loose = {} as unknown as GameData;
    expect(memoized("t", loose, fx, [null], [], make)).not.toBe(memoized("t", loose, fx, [null], [], make));
    memoizeReplays(false);
    expect(memoized("t", frozen, fx, [null], [], make)).not.toBe(memoized("t", frozen, fx, [null], [], make));
    memoizeReplays(true, { capacity: 2 });
    const first = memoized("t", frozen, fx, [null], [], make);
    memoized("t", frozen, fixture(2), [null], [], make);
    memoized("t", frozen, fixture(3), [null], [], make);
    expect(memoized("t", frozen, fx, [null], [], make)).not.toBe(first);
    expect(replayMemoStats().kept).toBe(2);
  });

  // Round 65 (the suites' time): a file making many placements evicted the placements kept replays were keyed by, so
  // the replays were made again under the re-made placement.
  it("keeps an answer a kept answer was keyed by (a replay's placement) with it, outside its capacity", () => {
    memoizeReplays(true, { capacity: 2 });
    const fx = fixture(1);
    const placement = memoized("p", frozen, fx, [null], [], make);
    const replay = memoized("r", frozen, fx, [null], [placement], make);
    // A second loose answer: with the replay, two; the pinned placement isn't counted.
    memoized("p", frozen, fixture(2), [null], [], make);
    expect(memoized("p", frozen, fx, [null], [], make)).toBe(placement);
    expect(memoized("r", frozen, fx, [null], [placement], make)).toBe(replay);
    // Fixture 3's answer evicts fixture 2's (the least recently used loose one), fixture 4's the replay, and then its
    // placement, no longer pinned: fixtures 3 and 4 are kept.
    memoized("p", frozen, fixture(3), [null], [], make);
    memoized("p", frozen, fixture(4), [null], [], make);
    expect(replayMemoStats().kept).toBe(2);
    expect(memoized("p", frozen, fx, [null], [], make)).not.toBe(placement);
  });

  it("reads a fixture file once while it is unchanged, deep-frozen, and never names a hold-out's", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-memo-"));
    try {
      const file = join(dir, "zmdlogs-test.json");
      writeFileSync(file, JSON.stringify({ id: "zmdlogs-test", hits: [{ t: 1 }] }));
      const read = () => JSON.parse(readFileSync(file, "utf8")) as LogFixture;
      const fx = memoizedFixture(file, read);
      expect(memoizedFixture(file, read)).toBe(fx);
      expect(Object.isFrozen(fx.hits[0])).toBe(true);
      expect(() => (fx.hits as unknown as unknown[]).push({ t: 2 })).toThrow(TypeError);
      writeFileSync(file, JSON.stringify({ id: "zmdlogs-test", hits: [{ t: 1 }, { t: 2 }] }));
      utimesSync(file, new Date(), new Date(Date.now() + 5000));
      expect(memoizedFixture(file, read).hits.length).toBe(2);
      // A hold-out's replay is named as such in the check's message, never by its id.
      process.env["EFSIM_REPLAY_MEMO_CHECK"] = "1";
      mkdirSync(join(dir, "fixtures", "holdout"), { recursive: true });
      const held = join(dir, "fixtures", "holdout", "zmdlogs-secret.json");
      writeFileSync(held, JSON.stringify({ id: "zmdlogs-secret", hits: [] }));
      const hx = memoizedFixture(held, () => JSON.parse(readFileSync(held, "utf8")) as LogFixture);
      const a = memoized("t", frozen, hx, [null], [], () => ({ n: [1] }));
      a.n.push(2);
      expect(() => checkReplayMemo()).toThrow(/the kept answer of t\(a hold-out log, \[null\]\)/);
      memoizeReplays(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 58 (the round-57-test-time report point 2): where the replays go, without an edit of the code under test.
  it("logs every call under EFSIM_REPLAY_LOG: its test file, kind, fixture (a hold-out's never by id), outcome and time", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-memo-log-"));
    const log = join(dir, "replays.jsonl");
    const before = process.env["EFSIM_REPLAY_LOG"];
    try {
      process.env["EFSIM_REPLAY_LOG"] = log;
      memoizeReplays(false);
      memoizeReplays(true);
      const fx = fixture(5);
      memoized("t", frozen, fx, [null], [], make);
      memoized("t", frozen, fx, [null], [], make);
      memoizeReplays(false);
      mkdirSync(join(dir, "fixtures", "holdout"), { recursive: true });
      const held = join(dir, "fixtures", "holdout", "zmdlogs-secret.json");
      writeFileSync(held, JSON.stringify({ id: "zmdlogs-secret", hits: [] }));
      const hx = memoizedFixture(held, () => JSON.parse(readFileSync(held, "utf8")) as LogFixture);
      memoized("t", frozen, hx, [null], [], make);
      const lines = readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l) as ReplayCall & { at: number });
      expect(lines.map((l) => [l.file, l.kind, l.fixture, l.outcome])).toEqual([
        ["tests/replay-memo.test.ts", "t", "zmdlogs-test", "miss"],
        ["tests/replay-memo.test.ts", "t", "zmdlogs-test", "hit"],
        ["tests/replay-memo.test.ts", "t", "holdout", "off"],
      ]);
      expect(lines[0]?.parts).toMatch(/^[0-9a-f]{8}$/);
      expect(readFileSync(log, "utf8")).not.toContain("secret");
      // test-times --replays: per test file and fixture, a repeat made again in the same worker, the hold-outs summed.
      const again = { ...(lines[0] as ReplayCall), outcome: "off" as const, ms: 2000 };
      const text = replaysReport([...lines, again, { ...again, fixture: "zmdlogs-other", pid: 1 }], new Set(["zmdlogs-other"]));
      expect(text).toMatch(/tests\/replay-memo\.test\.ts: 5 call\(s\), 4 made, 1 hit\(s\), 1 repeat\(s\) \(2\.0 s\)/);
      expect(text).toContain("(the hold-out logs, summed): 2 made");
      expect(text).not.toContain("zmdlogs-other");
      // Round 65: logBuffReplay by fixture alone, its parts aside (a re-made placement's id): again in a worker, across.
      const replay = (pid: number, parts: string, ms: number): ReplayCall => ({ pid, file: "tests/a.test.ts", kind: "logBuffReplay", fixture: "zmdlogs-test", parts, outcome: "miss", ms });
      expect(replaysReport([replay(1, "a", 3000), replay(1, "b", 2000), replay(2, "c", 4000)], new Set())).toContain(
        "made again in the same worker 2.0 s; its first replay made in more than one worker, all but the longest 3.0 s",
      );
    } finally {
      if (before === undefined) delete process.env["EFSIM_REPLAY_LOG"];
      else process.env["EFSIM_REPLAY_LOG"] = before;
      memoizeReplays(false);
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("catches a caller changing a shared answer under EFSIM_REPLAY_MEMO_CHECK", () => {
    process.env["EFSIM_REPLAY_MEMO_CHECK"] = "1";
    memoizeReplays(false);
    memoizeReplays(true);
    const fx = fixture(9);
    const a = memoized("t", frozen, fx, [null], [], () => ({ hits: [1, 2], at: new Map([["x", 1]]) }));
    expect(() => checkReplayMemo()).not.toThrow();
    a.at.set("y", 2);
    expect(() => memoized("t", frozen, fx, [null], [], make)).toThrow(/replay memo: the kept answer of t\(zmdlogs-test, \[null\]\) was changed by a caller/);
    memoizeReplays(false);
    expect(fingerprint({ a: [1, { b: 2 }] })).toBe(fingerprint({ a: [1, { b: 2 }] }));
    expect(fingerprint({ a: [1, { b: 2 }] })).not.toBe(fingerprint({ a: [1, { b: 3 }] }));
  });
});
