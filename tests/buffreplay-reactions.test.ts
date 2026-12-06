// The log check's kit-buff replay (tests/buffreplay.test.ts), its reaction cases: an operator in its own ultimate's
// stop, reaction levels as the log shows them, and Arcane's combo touch. Split from tests/buffreplay-fixtures.test.ts in
// round 56 (the round-54-tools report point 2: that file took 158 s alone); the touch's window-reaction `press` cases
// are tests/slow/arcane-window-cases.test.ts.
import { describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogFixture, type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();

describe("an operator in its own ultimate's time stop isn't held by another's slow-down", () => {
  it("9a80: Si's combo slow-down inside Rossi's ultimate stop doesn't delay its crit buff (frame 58): her first stabs have it", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9a8097fcf351.json", import.meta.url).pathname);
    const W = "chr_0028_wulfa";
    const stabs = logBuffReplay(data, fx).replay.hits.filter((h) => h.operator === W && h.skillId === `${W}_ultimate_skill` && h.hitId === "stab");
    expect(stabs[0]?.frame).toBe(1055);
    expect(stabs.every((h) => h.modifiers.some((m) => m.source.includes("Razorclaw Ambuscade: Crit DMG")))).toBe(true);
  });
});

describe("an arts reaction's level as the log shows it, where the replay's enemy holds other stacks (2026-11-11)", () => {
  const A = "chr_0032_lizhiyan";
  const near = (frame: number, t: number) => Math.abs((frame * 1000) / FPS - t) <= 34;
  /** A fixture's replay: its reaction of `status` near `t` ms (the level), and the Corrosion levels its landings in the 10 s after see. */
  const replayAt = (f: string, status: string, t: number) => {
    const fx = readLogFixture(new URL(`../fixtures/pending/zmdlogs-${f}.json`, import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const reaction = r.reactions.find((e) => e.kind === "reaction" && e.status === status && near(e.frame, t));
    const after = r.hits.filter((h) => h.frame > (t * FPS) / 1000 + 1 && h.frame < ((t + 10000) * FPS) / 1000);
    const shreds = new Set(after.flatMap((h) => h.modifiers.filter((m) => m.source.startsWith("Corrosion level ")).map((m) => m.source)));
    return { level: reaction?.kind === "reaction" ? reaction.level : null, shreds: [...shreds], fx, r };
  };

  it("4a64: Arcane's Corrosion at 52982 ms is level 1, as its logged hit (16537) says (the replay's Cryst stack from Xaihi's battle skill at 33.3 s, a cast the log shows no hit of, made it 2)", () => {
    const { level, shreds, fx, r } = replayAt("4a64e58e75ad", "corrosion", 52982);
    expect(level).toBe(1);
    expect(shreds).toEqual(["Corrosion level 1"]);
    const hit = fx.hits.find((h) => h.t === 52982 && h.operator === A && h.event === "buff_common_natural_triggered") as LogHit;
    const l = r.statusLanding(hit);
    expect("unknown" in l ? null : l.inputs?.kind === "status" ? l.inputs.reaction.stacks : null).toBe(1);
  });

  it("3f78: Arcane's Corrosion at 46994 ms is level 2 (its hit fits level 2, or level 1 with a set buff the replay isn't sure of; the logged hits' inflictions say 2)", () => {
    // Logged at 46994 ms, the end of a stop it landed just before (LoggedCast.beforeStop): the replay's at 46167 ms.
    const { level, shreds } = replayAt("3f78ceb15bc3", "corrosion", 46167);
    expect(level).toBe(2);
    expect(shreds).toEqual(["Corrosion level 2"]);
  });

  it("keeps the replay's own level where the log's doesn't decide (489c: Rossi's Combustion at 96773 ms fits level 3, or level 1 with a crit; the inflictions say 1)", () => {
    expect(replayAt("489c0be3e162", "combustion", 96773).level).toBe(1);
  });
});

// What a hit's reaction triggers before its damage (whole log checks): tests/slow/log-cases.test.ts.

describe("Arcane's WILL combo touch: the element of what opened her window (element \"window\", in-game test 33)", () => {
  const A = "chr_0032_lizhiyan";
  const replayOf = (f: string) => {
    const fx = readLogFixture(new URL(`../fixtures/${f}.json`, import.meta.url).pathname);
    return { fx, r: logBuffReplay(data, fx).replay };
  };
  const logged = (fx: LogFixture, t: number, operator: string, event: string) => fx.hits.find((h) => h.t === t && h.operator === operator && h.event === event) as LogHit;
  const frameOf = (l: { frame: number } | { unknown: string }) => {
    if ("unknown" in l) throw new Error(l.unknown);
    return l.frame;
  };

  it("9a80: with no infliction on the enemy at the touch (2167 ms), it applies the Cryst its window's Corrosion consumed, which Rossi's Lift at 7807 ms consumes", () => {
    const { fx, r } = replayOf("pending/zmdlogs-9a8097fcf351");
    const touch = frameOf(r.landing(logged(fx, 2167, A, "buff_chr_0032_lizhiyan_combo_skill_seal_total")));
    // What opened the window: the Corrosion before the touch, Nature onto Cryst.
    const opener = r.reactions.filter((x) => x.kind === "reaction" && x.frame <= touch).at(-1);
    expect(opener?.kind === "reaction" ? [opener.status, opener.consumed] : null).toEqual(["corrosion", "cryst"]);
    const lift = frameOf(r.statusLanding(logged(fx, 7807, "chr_0028_wulfa", "buff_physical_airborne")));
    const consumed = r.reactions.filter((x) => x.kind === "consumed" && x.operator === "chr_0028_wulfa" && x.frame === lift);
    expect(consumed.map((x) => (x.kind === "consumed" ? [x.element, x.stacks] : null))).toEqual([["cryst", 1]]);
  });

  it("0eef: with the enemy's infliction the opener's (Si's Cryo at the ms of her combo, landing after its cast), it's that one: the Cryst burst at 3729 ms", () => {
    const { fx, r } = replayOf("zmdlogs-0eef2474a26f");
    const burst = r.statusLanding(logged(fx, 3729, A, "buff_common_cryst_cryst_triggered"));
    expect("unknown" in burst ? burst.unknown : burst.element).toBe("cryst");
  });
});
