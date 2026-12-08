// The status pairing's `check` reading (engine assumption status-pairing; buffreplay.ts, statuspairs.ts
// statusValueFits with enginecheck.ts primaryParts): a burst the replay landed on the other side of a buff's edge than
// the game's pairs with its logged hit where the check's primary reading of the pair fits, at the landing's frame or
// with the replay's modifiers at the logged hit's (BuffReplay.statusInputs), and the check reads it there.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, engineHits, logBuffReplay, type LogHit } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;

/** The logged hit's pair and verdict under a status-pairing reading. */
function pairOf(id: string, t: number, reading: string, assume: Record<string, string> = {}) {
  const fx = fixture(id);
  const hit = fx.hits.find((h) => h.t === t) as LogHit;
  const replay = logBuffReplay(data, fx, { assume: { ...assume, "status-pairing": reading } });
  const l = replay.replay.statusLanding(hit);
  const verdict = checkLog(data, fx, { replay, engineHits: engineHits(data, fx, replay) }).find((v) => v.hit === hit);
  return { frame: "frame" in l ? l.frame : null, read: replay.replay.statusInputs?.(hit) ?? null, verdict: verdict?.kind === "match" ? verdict.class : verdict?.kind };
}

describe("status-pairing check", () => {
  // 1d91: Arcane's Nature burst at 50.47 s in the replay, before her combo's Tactical Doubles Susceptibility (the
  // touch at 50.60 s); the game's at 51.02 s lists it (since 50.50 s): ×1.095, 17 frames apart. Under
  // liino-soundwave-reach `team` (the reading the case was found under): 1d91 lists none of Liino's buffs, so under the
  // default `logged` her ticks roll and the replay's clocks there move.
  it("pairs 1d91's 51.02 s burst with the replay's 50.47 s one, read at the logged frame", () => {
    const team = { "liino-soundwave-reach": "team" };
    const old = pairOf("1d91", 51024, "assignment", team);
    expect(old.frame).toBeNull();
    const now = pairOf("1d91", 51024, "check", team);
    expect(now.frame).toBe(1514);
    expect(now.read).not.toBeNull();
    expect(now.verdict).toBe("plain");
  });

  // a7a7: Wulfgard's Heat burst at 39.27 s with Liino's Medicant ×4, a kit buff the replay can't judge, which the
  // logged burst at 40.87 s doesn't list: ×0.838; the check's reading of the pair takes the log's (none). Under
  // combo-overlap `lowest` (the reading the case was found under): with the default `own` Arcane's combo slow-down
  // (36.57 s) no longer holds Wulfgard's clock past his own combo's, so the burst (inflicted at 36.43 s) comes at
  // 37.43 s, before his ultimate's stop, and nothing pairs (docs/design/assumptions.md combo-overlap `own-stop`).
  it("pairs a7a7's 40.87 s burst with the replay's 39.27 s one by the check's reading of its unjudged buffs", () => {
    const lowest = { "combo-overlap": "lowest" };
    expect(pairOf("a7a7", 40865, "assignment", lowest).frame).toBeNull();
    const now = pairOf("a7a7", 40865, "check", lowest);
    expect(now.frame).toBe(1178);
    expect(now.read).toBeNull();
    expect(now.verdict).toBe("plain");
  });
});
