// A control status ended before its duration (TriggerAction endControl, timeline/clock.ts endControl): a freeze's
// record of what it held (clock.ts freezeEnemy, status.ts HeldFreeze) and the time given back from the early end.
// Tangtang's OLDEN STARE: the dive's jump past the stare's aura finishes its Immobilization (round 32).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, type Build, type GameData, type KitTrigger, type OperatorKit, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { endControl, freezeEnemy, shiftEnemy } from "../packages/engine/src/timeline/clock.ts";

const data = loadGameData();
const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
const op = build.operator;
const scenario = (controlImmune?: boolean): TimelineScenario => ({
  team: [build],
  target: { enemy: "eny_0051_rodin", level: 90, ...(controlImmune !== undefined ? { controlImmune } : {}) },
  durationFrames: 30 * 60,
  rotation: [],
  options: { crit: "never" },
});

// A state at the freeze's frame 30: a 120-frame Immobilization just applied, a Vulnerable to 200, a Heat infliction to
// 100, a slow to 400, the operator's debuff and another operator's, both to 300.
const frozenAt = (controlImmune?: boolean) => {
  const ctx = createContext(data, scenario(controlImmune));
  const s0 = init(ctx);
  const debuff = (id: string, owner: string) => ({ id, owner, target: "enemy" as const, appliedAt: 0, expiresAt: 300, modifiers: [] });
  const s: TimelineState = {
    ...s0,
    frame: 30,
    buffs: [debuff("own", op), debuff("other", "someone_else")],
    enemy: {
      ...s0.enemy,
      vulnerable: { stacks: 2, expiresAt: 200 },
      infliction: { element: "fire", stacks: 1, expiresAt: 100 },
      controls: [
        { status: "slow", appliedAt: 0, expiresAt: 400, operator: op },
        { status: "immobilization", appliedAt: 30, expiresAt: 150, operator: op },
      ],
    },
  };
  return { ctx, st: freezeEnemy(ctx, s, { frame: 30, operator: op, status: "immobilization", frames: 120 }) };
};
const ends = (st: TimelineState) => ({
  own: st.buffs.find((b) => b.id === "own")?.expiresAt,
  other: st.buffs.find((b) => b.id === "other")?.expiresAt,
  vulnerable: st.enemy.vulnerable?.expiresAt,
  infliction: st.enemy.infliction?.expiresAt,
  slow: st.enemy.controls.find((x) => x.status === "slow")?.expiresAt,
  immobilization: st.enemy.controls.find((x) => x.status === "immobilization")?.expiresAt,
  frozenUntil: st.enemyFrozenUntil,
});

describe("a control ended before its time gives the enemy its held time back (clock.ts endControl)", () => {
  it("the freeze holds the enemy's timers and debuffs, not its own control's end, and records what it held", () => {
    const { st } = frozenAt();
    expect(ends(st)).toEqual({ own: 420, other: 420, vulnerable: 320, infliction: 220, slow: 520, immobilization: 150, frozenUntil: 150 });
    const c = st.enemy.controls.find((x) => x.status === "immobilization");
    expect(c?.freeze?.from).toBe(30);
    expect(c?.freeze?.until).toBe(150);
    expect(c?.freeze?.timers.map((t) => t.what).sort()).toEqual(["control:slow", "infliction", "vulnerable"]);
  });

  it("ended 40 frames in: the control goes, and what it held runs the remaining 80 frames sooner", () => {
    const { st } = frozenAt();
    expect(ends(endControl(st, "immobilization", 70))).toEqual({ own: 340, other: 340, vulnerable: 240, infliction: 140, slow: 440, immobilization: undefined, frozenUntil: 70 });
  });

  it("what came after the freeze's start keeps its end: a debuff applied then, a timer refreshed then", () => {
    const { st } = frozenAt();
    const later: TimelineState = {
      ...st,
      buffs: [...st.buffs, { id: "new", owner: op, target: "enemy", appliedAt: 50, expiresAt: 200, modifiers: [] }],
      enemy: { ...st.enemy, vulnerable: { stacks: 3, expiresAt: 50 + 300 } },
    };
    const out = endControl(later, "immobilization", 70);
    expect(out.buffs.find((b) => b.id === "new")?.expiresAt).toBe(200);
    expect(out.enemy.vulnerable?.expiresAt).toBe(350);
    expect(out.buffs.find((b) => b.id === "own")?.expiresAt).toBe(340);
  });

  it("a time stop inside the freeze moves its record with the enemy's clock", () => {
    const { st } = frozenAt();
    const stopped = shiftEnemy(st, 60, 20);
    const c = stopped.enemy.controls.find((x) => x.status === "immobilization");
    expect(c?.freeze?.until).toBe(170);
    // The stop held the enemy's own timers 20 frames (the buffs are the world's: shiftEnemy leaves them).
    expect(ends(endControl(stopped, "immobilization", 90)).vulnerable).toBe(340 - 80);
  });

  it("on a control-immune enemy only the freezer's own debuffs were held, and only they get time back", () => {
    const { st } = frozenAt(true);
    expect(ends(st)).toMatchObject({ own: 420, other: 300, vulnerable: 200, frozenUntil: 0 });
    expect(st.enemyFrozenBy[op]).toBe(150);
    const out = endControl(st, "immobilization", 70);
    expect(ends(out)).toMatchObject({ own: 340, other: 300, vulnerable: 200 });
    expect(out.enemyFrozenBy[op]).toBe(70);
  });

  it("a control that isn't running (ran out, or never applied): nothing", () => {
    const { st } = frozenAt();
    expect(endControl(st, "lift", 70)).toBe(st);
    expect(endControl(st, "immobilization", 150)).toBe(st);
  });
});

describe("the endControl action in a kit trigger", () => {
  const L = "chr_0016_laevat_";
  const kit = data.kits.operators[op] as OperatorKit;
  it("a hit's freeze ended by a trigger on a later cast: the debuff it held gets the rest back", () => {
    const debuff = { id: "debuff", label: "debuff", target: "enemy" as const, duration: 10, modifiers: [] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, applies: [{ kind: "control" as const, status: "immobilization", seconds: 4, freezes: true }] })) } : s));
    const end: KitTrigger = { id: "end", on: { event: "cast", skills: [L + "attack2"] }, by: "self", do: [{ kind: "endControl", status: "immobilization" }] };
    const expiry = (triggers: KitTrigger[]) => {
      const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills, buffs: [...kit.buffs, debuff], triggers: [...kit.triggers, ...triggers] } } } };
      const ctx = createContext(g, scenario());
      const s0 = { ...init(ctx), buffs: [{ id: "debuff", owner: op, target: "enemy" as const, appliedAt: 0, expiresAt: 300, modifiers: [] }] };
      let s = apply(ctx, s0, { operator: op, skill: L + "attack1" });
      s = apply(ctx, s, { operator: op, skill: L + "attack2" });
      return { at: s.casts[1]?.frame ?? NaN, s: advance(ctx, s, s.frame + 1) };
    };
    const held = expiry([]);
    expect(held.s.buffs.find((b) => b.id === "debuff")?.expiresAt).toBe(300 + 120);
    const ended = expiry([end]);
    const debuffEnd = ended.s.buffs.find((b) => b.id === "debuff")?.expiresAt ?? NaN;
    expect(debuffEnd).toBeLessThan(300 + 120);
    expect(ended.s.enemy.controls.some((x) => x.status === "immobilization")).toBe(false);
    expect(ended.s.enemyFrozenUntil).toBe(ended.at);
  });
});
