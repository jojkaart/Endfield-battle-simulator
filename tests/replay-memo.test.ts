// packages/logs replaymemo.ts (round 57, the test suites' time): the suites' memo of the log replay and placement.
// The same call answers the same object; anything a caller could have changed in between (an unfrozen data copy, an
// edited fixture, a placement the memo didn't make), and another fixture object of the same log, is made again;
// EFSIM_REPLAY_MEMO_CHECK catches a caller changing a shared answer.
import { afterEach, describe, expect, it } from "vitest";
import type { GameData } from "@efsim/engine";
import { checkReplayMemo, fingerprint, memoized, memoizeReplays, replayMemoStats, type LogFixture } from "@efsim/logs";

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
