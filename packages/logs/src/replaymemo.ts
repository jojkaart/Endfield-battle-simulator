// A per-process memo of the log check's replay and placement (round 57, the test suites' time: the test files replay
// the same development log under the same readings again and again, a test's helper called twice, checkLog after
// logBuffReplay, a view after another; each replay is seconds: before it, replays were over half of the default
// suite's time and a third of them repeated one made earlier in the same worker). Off by default:
// tests/setup-shared-data.ts turns it on for both test suites (memoizeReplays), whose files of a worker share their
// modules (vitest.config.ts, vitest.logs.config.ts: isolate false); the CLI and measure's workers never memoize.
// Three functions read it: readLogFixture (memoizedFixture: one frozen fixture per unchanged file), placeHits (its
// plain form) and logBuffReplay (no trace or probe).
//
// What a memo hit stands for, and why it is the same answer:
//   - the game data is the loader's frozen object (an unfrozen copy, which a test may still change, is never
//     memoized), keyed by identity;
//   - the fixture by identity, as the answers key its hits (a replay's landing of a LogHit object: the same log read
//     twice is two fixtures), and by its content (a hash of its JSON at each call: a test that edits a fixture between
//     two replays gets two);
//   - the placement a replay is given only when it is one this memo made (a caller's own placement is never keyed);
//   - the readings by their JSON; a call with a trace or a probe (callbacks, records a test reads) is never memoized;
//   - the replay reads no other input (no environment variable, no module state a test sets).
// The answer is shared, so a caller must never change it: EFSIM_REPLAY_MEMO_CHECK=1 fingerprints each kept answer when
// kept and checks it at each hit, at its eviction and at each test file's end (a test run under it throws naming the
// call whose answer changed; state a closure holds is out of its reach); round 57 ran both suites so. A fixture is
// deep-frozen instead: a test changing one throws at once.
//
// EFSIM_REPLAY_LOG=<file> (round 58, the round-57-test-time report point 2: where the suites' replays go was found
// by a temporary edit of logcheck.ts, which broke two source-scan tests meanwhile) appends a JSON line per call that
// passes through `memoized`, the memo on or off: {at, pid, file (the test file running, from vitest's worker state),
// kind, fixture (its id; a hold-out's as "holdout", never its id), parts (a hash of the readings), outcome hit | miss |
// off (made with the memo off or not memoizable), ms}. `node scripts/test-times.ts --replays <file>` reads it: per
// test file its calls, the replays made, the repeats (made again in the same worker) and their seconds.
import { createHash } from "node:crypto";
import { appendFileSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import type { GameData } from "@efsim/engine/core";
import type { LogFixture } from "./zmdlogs.ts";

let enabled = false;
let capacity = 16;
const checking = () => process.env["EFSIM_REPLAY_MEMO_CHECK"] === "1";

interface Kept {
  readonly value: unknown;
  readonly what: string;
  readonly print?: string;
  /** The memo's answers this one was keyed by (a replay's placement): kept while this one is (memoizedCall). */
  readonly refs: readonly object[];
}
const kept = new Map<string, Kept>();
const madeHere = new WeakSet<object>();
/** The fixtures read from fixtures/holdout/ (the logs suite's pending shards): never named, in a message either. */
const heldOut = new WeakSet<object>();
const objectIds = new WeakMap<object, number>();
let nextId = 1;
let hits = 0;
let misses = 0;

/**
 * Turns the memo on or off (off empties it); `capacity`: how many answers it keeps (the least recently used goes)
 * besides those a kept answer was keyed by (a kept replay's placement, round 65).
 */
export function memoizeReplays(on: boolean, opts: { readonly capacity?: number } = {}): void {
  enabled = on;
  capacity = opts.capacity ?? capacity;
  if (!on) {
    kept.clear();
    fixtures.clear();
  }
}

/** The memo's counts since the process started (a test of it; the suites' review). */
export const replayMemoStats = (): { readonly hits: number; readonly misses: number; readonly kept: number } => ({ hits, misses, kept: kept.size });

/** Whether an object is one of this memo's answers (a placement a memoized replay may be keyed by). */
export const isMemoAnswer = (x: object): boolean => madeHere.has(x);

const idOf = (o: object): number => {
  let id = objectIds.get(o);
  if (id === undefined) objectIds.set(o, (id = nextId++));
  return id;
};

/**
 * `make()`, or the answer kept for the same call: `kind` names the function, `parts` the call's other arguments as
 * JSON (the readings), `refs` its objects that must be this memo's own answers (a placement), keyed by identity. Not
 * memoized (made each time): the memo off, unfrozen game data, or a ref the memo didn't make.
 */
export function memoized<T extends object>(kind: string, game: GameData, fx: LogFixture, parts: readonly unknown[], refs: readonly object[], make: () => T): T {
  const log = process.env["EFSIM_REPLAY_LOG"];
  if (log) return logged(log, kind, fx, parts, refs, () => memoizedCall(kind, game, fx, parts, refs, make));
  return memoizedCall(kind, game, fx, parts, refs, make).value;
}

/**
 * The readings as a memo key's part: none and `{}` alike (null), as the replay and the placement read them (round 65,
 * the suites' time: tests/slow/log-cases.test.ts's d572 cases replayed the log under `{}` and under none, 45 s each).
 */
export const readingsPart = (assume: Readonly<Record<string, string>> | undefined): Readonly<Record<string, string>> | null => (assume && Object.keys(assume).length ? assume : null);

/** One line of EFSIM_REPLAY_LOG (round 58): a call through `memoized`. */
export interface ReplayLogLine {
  readonly at: number;
  readonly pid: number;
  /** The test file running (repository-relative), or "" outside a test. */
  readonly file: string;
  readonly kind: string;
  /** The fixture's id, a hold-out's as "holdout". */
  readonly fixture: string;
  /** A hash of the call's readings and placement (8 hex digits): equal calls have equal parts. */
  readonly parts: string;
  readonly outcome: "hit" | "miss" | "off";
  readonly ms: number;
}

/** The test file vitest is running in this worker (its worker state's filepath), repository-relative; "" outside one. */
function testFile(): string {
  const state = (globalThis as { __vitest_worker__?: { filepath?: string } }).__vitest_worker__;
  return state?.filepath ? relative(process.cwd(), state.filepath) : "";
}

function logged<T>(log: string, kind: string, fx: LogFixture, parts: readonly unknown[], refs: readonly object[], call: () => { readonly value: T; readonly outcome: ReplayLogLine["outcome"] }): T {
  const t0 = performance.now();
  const { value, outcome } = call();
  const line: ReplayLogLine = {
    at: Date.now(),
    pid: process.pid,
    file: testFile(),
    kind,
    fixture: heldOut.has(fx) ? "holdout" : String(fx.id),
    parts: createHash("sha1").update(JSON.stringify(parts) + refs.map((r) => `#${idOf(r)}`).join("")).digest("hex").slice(0, 8),
    outcome,
    ms: Math.round(performance.now() - t0),
  };
  try {
    appendFileSync(log, JSON.stringify(line) + "\n");
  } catch {
    // only a trace
  }
  return value;
}

function memoizedCall<T extends object>(kind: string, game: GameData, fx: LogFixture, parts: readonly unknown[], refs: readonly object[], make: () => T): { readonly value: T; readonly outcome: ReplayLogLine["outcome"] } {
  if (!enabled || !Object.isFrozen(game) || !refs.every((r) => madeHere.has(r))) return { value: make(), outcome: "off" };
  const partsKey = JSON.stringify(parts) + refs.map((r) => `#${idOf(r)}`).join("");
  // A frozen fixture (memoizedFixture's) can't have changed: its identity is its content.
  const content = Object.isFrozen(fx) ? "frozen" : createHash("sha1").update(JSON.stringify(fx)).digest("hex");
  const key = `${kind}\0${idOf(game)}\0${idOf(fx)}\0${content}\0${partsKey}`;
  const what = `${kind}(${heldOut.has(fx) ? "a hold-out log" : fx.id}, ${partsKey})`;
  const found = kept.get(key);
  if (found) {
    hits++;
    kept.delete(key);
    kept.set(key, found);
    if (found.print !== undefined) checkUnchanged(found);
    return { value: found.value as T, outcome: "hit" };
  }
  misses++;
  const value = make();
  madeHere.add(value);
  kept.set(key, { value, what, refs, ...(checking() ? { print: fingerprint(value) } : {}) });
  // Round 65 (the suites' time): an answer another kept answer was keyed by (a replay's placement) is kept with it and
  // doesn't count towards the capacity (the replay holds it all the same). Before, the least recently used went
  // whatever it was: a file making many placements (logcasts-stops, 109) evicted the placements the kept replays were
  // keyed by, so the next call re-made the placement and, with it as a new key, the replay (818 s of replays made
  // again for a fixture in the same worker in one default-suite run, 271 placements).
  for (;;) {
    const pinned = new Set<unknown>();
    for (const k of kept.values()) for (const r of k.refs) pinned.add(r);
    let loose = 0;
    let oldest: [string, Kept] | undefined;
    for (const entry of kept) {
      if (pinned.has(entry[1].value)) continue;
      loose++;
      oldest ??= entry;
    }
    if (loose <= capacity || !oldest) break;
    if (oldest[1].print !== undefined) checkUnchanged(oldest[1]);
    kept.delete(oldest[0]);
  }
  return { value, outcome: "miss" };
}

const fixtures = new Map<string, LogFixture>();
/**
 * How many read fixtures the memo keeps: every development log (100 of them read take ~210 MB), so a test scanning them
 * all (devFixtures()) leaves the fixture objects the replays are keyed by.
 */
const FIXTURES_KEPT = 128;

/**
 * readLogFixture's memo: one fixture object per file while the file is unchanged (its size and modification time), so
 * the replays of the same log in a worker's test files share a key (the memo keys a fixture by identity). Deep-frozen:
 * a test that wants another fixture makes a copy, and one changing a shared fixture throws instead of changing what
 * later tests read.
 */
export function memoizedFixture(file: string, read: () => LogFixture): LogFixture {
  if (!enabled) {
    // Marked all the same: EFSIM_REPLAY_LOG never names a hold-out, the memo off too.
    const fx = read();
    if (isHoldoutFile(file)) heldOut.add(fx);
    return fx;
  }
  let key: string;
  try {
    const s = statSync(file);
    key = `${resolve(file)}\0${s.size}\0${s.mtimeMs}`;
  } catch {
    return read();
  }
  const found = fixtures.get(key);
  if (found) {
    fixtures.delete(key);
    fixtures.set(key, found);
    return found;
  }
  const fx = deepFreeze(read());
  if (isHoldoutFile(file)) heldOut.add(fx);
  fixtures.set(key, fx);
  while (fixtures.size > FIXTURES_KEPT) fixtures.delete(fixtures.keys().next().value as string);
  return fx;
}

/** A fixture file under fixtures/holdout/ (the logs suite's pending shards read them): never named. */
const isHoldoutFile = (file: string) => /[\\/]fixtures[\\/]holdout[\\/]/.test(resolve(file));

function deepFreeze<T>(value: T): T {
  const stack: unknown[] = [value];
  while (stack.length) {
    const v = stack.pop();
    if (v === null || typeof v !== "object" || Object.isFrozen(v)) continue;
    Object.freeze(v);
    for (const x of Object.values(v)) stack.push(x);
  }
  return value;
}

function checkUnchanged(k: Kept): void {
  if (fingerprint(k.value) !== k.print) throw new Error(`replay memo: the kept answer of ${k.what} was changed by a caller after it was made (EFSIM_REPLAY_MEMO_CHECK): a caller must copy a memoized replay or placement before changing it`);
}

/** Checks every kept answer (EFSIM_REPLAY_MEMO_CHECK: at a test file's end). */
export function checkReplayMemo(): void {
  for (const k of kept.values()) if (k.print !== undefined) checkUnchanged(k);
}

/**
 * A hash of everything reachable from a value: own enumerable fields, array items, Map and Set entries in order;
 * frozen objects (the loader's game data) are taken as they are, functions by their place only.
 */
export function fingerprint(value: unknown): string {
  const h = createHash("sha1");
  const seen = new Map<object, number>();
  const stack: unknown[] = [value];
  while (stack.length) {
    const v = stack.pop();
    if (v === null || typeof v !== "object") {
      h.update(typeof v === "function" ? "f;" : `${typeof v}:${String(v)};`);
      continue;
    }
    const at = seen.get(v);
    if (at !== undefined) {
      h.update(`@${at};`);
      continue;
    }
    seen.set(v, seen.size);
    if (Object.isFrozen(v)) {
      h.update("frozen;");
      continue;
    }
    if (v instanceof Map) {
      h.update(`M${v.size};`);
      for (const [k, x] of v) stack.push(k, x);
    } else if (v instanceof Set) {
      h.update(`S${v.size};`);
      for (const x of v) stack.push(x);
    } else if (Array.isArray(v)) {
      h.update(`A${v.length};`);
      for (const x of v) stack.push(x);
    } else {
      const keys = Object.keys(v);
      h.update(`O${keys.join(",")};`);
      for (const k of keys) stack.push((v as Record<string, unknown>)[k]);
    }
  }
  return h.digest("hex");
}
