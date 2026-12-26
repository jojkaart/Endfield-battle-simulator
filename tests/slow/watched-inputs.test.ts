// Each thing a logged fight says to the lean core (packages/cli/src/watchedlog.ts) is needed: on one log a kind, what goes
// wrong without it, a state that parts from the old check's or hits no longer exact. Each replays a whole log, some
// seconds. The places of the hits of a frame, who is controlled, the holds, SP and energy: watched-cases.test.ts.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { Seen, SeenCast } from "@efsim/lean";
import { composeCheck } from "@efsim/logs";
import { compareHits } from "../../packages/cli/src/corecheck.ts";
import { partings } from "../../packages/cli/src/corestates.ts";
import { watchLog } from "../../packages/cli/src/watchedlog.ts";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();

type Change = (what: Seen) => Seen | null;

const isOf = (what: Seen, kind: string) => (typeof what === "string" ? what === kind : kind in what);
const without = (kind: string): Change => (what) => (isOf(what, kind) ? null : what);
/** Casts said otherwise. */
const casts = (change: (cast: SeenCast) => SeenCast): Change => (what) => (typeof what === "object" && "cast" in what ? { cast: change(what.cast) } : what);
const noCrits = casts((cast) => ({ ...cast, hits: cast.hits.map((hit) => ({ ...hit, seen: { ...hit.seen, crit: null } })) }));
const noJumps = casts((cast) => ({ ...cast, jumps: null }));
const withoutLasts = (of: (seen: { readonly given: number | null; readonly ends: number | null; readonly ticks: number | null }) => boolean): Change => (what) => (typeof what === "object" && "lasts" in what && of(what.lasts) ? null : what);

/** What a fight loses by a change: the first state that parts, of a fight that parts on none, and exact hits. */
function losses(id: string) {
  const fx = devFixture(id);
  const composed = composeCheck(data, fx);
  const log = watchLog(data, fx, composed);
  const said = (change: Change) => ({ ...log, seen: log.seen.flatMap(([frame, what]) => {
    const now = change(what);
    return now === null ? [] : [[frame, now] as const];
  }) });
  const exact = (change: Change) => Object.values(compareHits(composed, fx, said(change)).core).reduce((sum, count) => sum + count, 0);
  return {
    state: (change: Change) => partings(composed, said(change), true)[0]?.what,
    hits: (change: Change) => exact((what) => what) - exact(change),
  };
}

describe("a logged fight needs to be told", () => {
  it("what somebody walked onto, and the jumps (9c13)", () => {
    const loses = losses("9c13");
    expect(loses.hits(without("touched"))).toBeGreaterThan(30);
    expect(loses.hits(noJumps)).toBeGreaterThan(100);
  });

  it("which hits found nothing, and until when the log lists a buff (9d9b)", () => {
    const loses = losses("9d9b");
    expect(loses.hits(without("misses"))).toBeGreaterThan(10);
    expect(loses.hits(withoutLasts(({ given }) => given !== null))).toBeGreaterThan(5);
  });

  it("the Staggers, and a buff's end that only what follows shows (79cc)", () => {
    const loses = losses("79cc");
    expect(loses.hits(without("staggered"))).toBeGreaterThan(30);
    expect(loses.hits(without("calm"))).toBeGreaterThan(5);
    expect(loses.state(withoutLasts(({ given, ends }) => given === null && ends !== null))).toBe("chr_0036_jsspsi:artful_intent");
  });

  it("the stacks of a reaction and the crits (b657)", () => {
    const loses = losses("b657");
    expect(loses.hits(without("stacks"))).toBeGreaterThan(100);
    expect(loses.hits(noCrits)).toBeGreaterThan(10);
  });

  it("a kit's choices (99fb)", () => {
    expect(losses("99fb").hits(without("chose"))).toBeGreaterThan(20);
  });

  it("the enemy's HP (a27b)", () => {
    expect(losses("a27b").hits(without("enemy"))).toBeGreaterThan(20);
  });

  it("a buff's ticks (92b4)", () => {
    expect(losses("92b4").hits(withoutLasts(({ ticks }) => ticks !== null))).toBeGreaterThan(3);
  });
});
