// Timeline engine invariants on real data (Laevatain's kit).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { activeAt, advance, apply, breakHold, buffEndedEvent, buffEndedEvents, buffModifiers, causeMatches, eventMatches, kitBuffModifiers, parseReactionEvent, evalContext, evaluate, test, withBuff, computeStats, createContext, earliestStart, EngineError, init, landedTotal, replayCast, simulate, simulateRuns, startsNow, totalAt, enemyActionsOf, enemyHpAt, nextRandom, skillValue, SP, type Build, type EquipmentKit, type GameData, type KitBuff, type KitHit, type KitSkill, type KitTrigger, type Modifier, type OperatorKit, type Predicate, type RotationAction, type TimelineScenario, type TimelineState, wornEquipment, landedHits, attackInputSkill, chainSteps, nextBasicAttack } from "@efsim/engine";
import { cloneState } from "./helpers/state.ts";
import { loadGameData } from "@efsim/data";
import { withoutHitStops } from "./helpers/rotation.ts";

// At the SkillData frames: what the operators' own hit-stops hold is tests/hit-stops.test.ts's.
const data = withoutHitStops(loadGameData());
const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
const L = "chr_0016_laevat_";
const op = build.operator;
const chain: RotationAction[] = ["attack1", "attack2", "attack3", "attack4", "attack5"].map((s) => ({ operator: op, skill: L + s }));
// Rhodagn, not control-immune (said here; by default he isn't either: clock.ts controlImmune), so freezes show.
const scenario = (rotation: RotationAction[]): TimelineScenario => ({
  team: [build],
  target: { enemy: "eny_0051_rodin", level: 90, controlImmune: false },
  durationFrames: 30 * 60,
  rotation,
  options: { crit: "never" },
  // Tests that cast her ultimate start with it charged.
  startEnergy: { [op]: "full" },
});

describe("timeline", () => {
  const rotation = [...chain, { operator: op, skill: L + "normal_skill" }, ...chain, ...chain, { operator: op, skill: L + "normal_skill" }];
  const result = simulate(data, scenario(rotation));

  it("total and per-operator damage are the sums of the hits", () => {
    const sum = result.hits.reduce((s, h) => s + h.exact, 0);
    expect(result.total).toBeCloseTo(sum, 6);
    expect(result.perOperator[op]).toBeCloseTo(sum, 6);
    // Round 58 (the round-56-cli-paperwork report point 1): the engine's own total of landings, for a search's score.
    expect(landedTotal(result.hits)).toBe(result.total);
    const ctx = createContext(data, scenario(rotation));
    let st = init(ctx);
    for (const a of rotation) st = apply(ctx, st, a);
    expect(totalAt(ctx, st, scenario(rotation).durationFrames)).toBe(result.total);
  });

  it("each hit lands at its cast's frame plus its kit frame, with the same damage as a single-hit calculation", () => {
    const attack1 = result.hits.filter((h) => h.skillId === L + "attack1");
    expect(attack1.map((h) => h.frame)).toEqual(result.casts.filter((c) => c.skill === L + "attack1").map((c) => c.frame + 6));
    // Non-crit basic attack 1 is the in-game verified 1952.
    expect(attack1.every((h) => h.damage === 1952)).toBe(true);
  });

  it("casts follow each other no sooner than the previous skill's cancel window", () => {
    const frames = result.casts.map((c) => c.frame);
    expect(frames).toEqual([...frames].sort((a, b) => a - b));
    expect(frames[1]).toBe(10); // attack1's AllowNextSkillAction starts at frame 10
  });

  it("SP stays within 0..max, battle skills wait for SP, and SP gains apply", () => {
    for (const c of result.casts) {
      expect(c.spAfter).toBeGreaterThanOrEqual(0);
      expect(c.spAfter).toBeLessThanOrEqual(SP.max);
    }
    // Two battle skills in a row from 200 SP: the second waits for regeneration.
    const r = simulate(data, scenario([{ operator: op, skill: L + "normal_skill" }, { operator: op, skill: L + "normal_skill" }, { operator: op, skill: L + "normal_skill" }]));
    const [a, b, c] = r.casts;
    expect(a?.spAfter).toBe(100);
    // Regeneration (paused after each spend) leaves less than 100 after the second, so the third waits. (The plain cast returns no SP: its P1 `atb` is on the empowered extra hit.)
    expect(b?.spAfter).toBeLessThan(100);
    expect((c?.frame ?? 0) - (b?.frame ?? 0)).toBeGreaterThan(SP.pauseAfterSpendFrames);
  });

  it("is deterministic, and a forked state continues exactly like a straight run", () => {
    expect(simulate(data, scenario(rotation)).total).toBe(result.total);
    const ctx = createContext(data, scenario(rotation));
    let s = init(ctx);
    for (const a of rotation.slice(0, 7)) s = apply(ctx, s, a);
    const fork = cloneState(s);
    let x = s;
    let y = fork;
    for (const a of rotation.slice(7)) {
      x = apply(ctx, x, a);
      y = apply(ctx, y, a);
    }
    x = advance(ctx, x, ctx.scenario.durationFrames);
    y = advance(ctx, y, ctx.scenario.durationFrames);
    expect(y).toEqual(x);
    expect(landedHits(x).reduce((t, h) => t + h.exact, 0)).toBe(result.total);
  });

  it("illegal actions are errors", () => {
    expect(() => simulate(data, scenario([{ operator: "chr_0004_pelica", skill: "x" }]))).toThrow(EngineError);
    expect(() => simulate(data, scenario([{ operator: op, skill: "chr_0016_laevat_dodge" }]))).toThrow(/kit has no skill/);
    // Plain attacks are replaced during her ultimate, and the enhanced ones need it.
    expect(() => simulate(data, scenario([{ operator: op, skill: L + "ultimate_skill" }, { operator: op, skill: L + "attack1" }]))).toThrow(/isn't available at frame \d+: not \(buffActive twilight\) fails/);
    expect(() => simulate(data, scenario([{ operator: op, skill: L + "ult_attack1" }]))).toThrow(/isn't available at frame \d+: buffActive twilight fails/);
    // Her combo needs Combustion or Corrosion on the enemy first.
    expect(() => simulate(data, scenario([{ operator: op, skill: L + "combo_skill" }]))).toThrow(/combo trigger hasn't happened/);
  });
});

describe("timeline: stacks and arts reactions", () => {
  const act = (skill: string): RotationAction => ({ operator: op, skill: L + skill });
  const ult = ["ultimate_skill", "ult_attack1", "ult_attack2", "ult_attack3"].map(act);

  it("a hit that needs stacks only happens with them, and the cast uses them up", () => {
    // Without Melting Flame the battle skill has no empowered hit and forces nothing.
    const plain = simulate(data, scenario([act("normal_skill")]));
    expect(plain.hits.some((h) => h.hitId === "empowered_extra")).toBe(false);
    expect(plain.reactions).toEqual([]);
    // Four battle skills (+1 stack each) make the fifth empowered: its extra hit lands and forces Combustion.
    const five = simulate(data, { ...scenario(Array.from({ length: 5 }, () => act("normal_skill"))), durationFrames: 30 * 120 });
    const extras = five.hits.filter((h) => h.hitId === "empowered_extra");
    expect(extras).toHaveLength(1);
    expect(extras[0]?.frame).toBeGreaterThan(five.casts[4]?.frame ?? Infinity);
    expect(five.reactions.filter((e) => e.kind === "reaction")).toEqual([
      expect.objectContaining({ status: "combustion", level: 1, consumed: null, initialHit: false }),
    ]);
    // Combustion ticks once per second for the skill's `duration` (5 s, ×1.5 from potential 3), as reaction damage that can't crit.
    const ticks = five.hits.filter((h) => h.skillId === "reaction:combustionTick");
    expect(ticks).toHaveLength(build.potential >= 3 ? 7 : 5);
    expect(ticks.every((h) => h.zones.crit === 1)).toBe(true);
  });

  it("ultimate attack 3 inflicts Heat: a second one bursts, a Final Strike absorbs it for Melting Flame", () => {
    const twice = simulate(data, scenario([...ult, act("ult_attack1"), act("ult_attack2"), act("ult_attack3")]));
    expect(twice.reactions.map((e) => e.kind)).toEqual(["burst"]);
    // Ultimate attack 4 is a Final Strike in the data (mask bit 2097152): it absorbs the Heat before the next sequence.
    const absorbed = simulate(data, scenario([...ult, act("ult_attack4"), act("ult_attack1"), act("ult_attack2"), act("ult_attack3")]));
    expect(absorbed.reactions.map((e) => e.kind)).toEqual(["consumed"]);
    const burst = twice.hits.filter((h) => h.skillId === "reaction:burst");
    expect(burst).toHaveLength(1);
    expect(burst[0]?.scaleParts[0]).toEqual({ key: "burst base", value: 1.6 });

    const ctx = createContext(data, scenario([]));
    let s = init(ctx);
    for (const a of [...ult, act("ult_attack4")]) s = apply(ctx, s, a);
    s = advance(ctx, s, ctx.scenario.durationFrames);
    expect(s.reactions).toEqual([expect.objectContaining({ kind: "consumed", element: "fire", stacks: 1 })]);
    expect(s.enemy.infliction).toBeNull();
    expect(s.stacks[op]).toEqual({ melting_flame: 1 });
  });
});

describe("timeline: Zero Sanity's in-game forced Combustion (fixtures/zero-sanity-laevatain-p5.json)", () => {
  const fx = JSON.parse(readFileSync(new URL("../fixtures/zero-sanity-laevatain-p5.json", import.meta.url), "utf8")) as { build: Build };
  // The fourth cast's explosion reaches 4 Melting Flame and starts Scorching Heart (20 Heat RES ignored for 20 s);
  // Zero Sanity's values are without it, so the fifth cast waits until it has run out (60 s).
  const r = simulate(data, {
    team: [fx.build],
    target: { enemy: "eny_0051_rodin", level: 90 },
    durationFrames: 30 * 120,
    rotation: [...Array.from({ length: 4 }, () => ({ operator: op, skill: L + "normal_skill" })), { operator: op, skill: L + "normal_skill", at: 30 * 60 }],
    options: { crit: "never" },
  });

  it("the fifth battle skill is empowered (Zero Sanity's 57552 at game ~1.1; 46042 by the game-1.6 data and logs, in-game test 20) and its Combustion ticks for 2608, 7.5 s at P5", () => {
    expect(r.casts[3]?.frame ?? Infinity).toBeLessThan(30 * 40);
    expect(r.hits.filter((h) => h.hitId === "empowered_extra").map((h) => h.damage)).toEqual([46042]);
    const ticks = r.hits.filter((h) => h.skillId === "reaction:combustionTick");
    expect(ticks.map((h) => h.damage)).toEqual(Array.from({ length: 7 }, () => 2608));
  });
});

describe("timeline: a reaction applies before the hit that triggers it", () => {
  const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
  const team = fx.team.filter((b) => b.operator === op || b.operator === "chr_0013_aglina");
  const r = simulate(data, {
    team,
    target: { enemy: "eny_0051_rodin", level: 90 },
    durationFrames: 30 * 30,
    rotation: [
      ...["ultimate_skill", "ult_attack1", "ult_attack2", "ult_attack3"].map((s) => ({ operator: op, skill: L + s })),
      { operator: "chr_0013_aglina", skill: "chr_0013_aglina_normal_skill" },
    ],
    options: { crit: "never" },
    startEnergy: { [op]: "full" },
  });

  it("Gilberta's explosion consumes Laevatain's Heat into Corrosion, and its own damage already has the shred (not the reaction's own hit)", () => {
    const corrosion = r.reactions.find((e) => e.kind === "reaction");
    expect(corrosion).toMatchObject({ operator: "chr_0013_aglina", status: "corrosion", level: 1, consumed: "fire", initialHit: true });
    const explosion = r.hits.find((h) => h.operator === "chr_0013_aglina" && h.frame === corrosion?.frame && !h.skillId.startsWith("reaction"));
    expect(explosion?.modifiers.some((m) => m.source === "Corrosion level 1")).toBe(true);
    const initial = r.hits.find((h) => h.skillId === "reaction:reaction");
    expect(initial?.element).toBe("natural");
    // Corrosion's own hit comes before its status (buff_common_natural_triggered; accuracy plan B7).
    expect(initial?.modifiers.some((m) => m.source === "Corrosion level 1")).toBe(false);
  });
});

describe("timeline: timed buffs from kits", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const buff: KitBuff = {
    id: "test_amp",
    label: "test amp",
    target: "team",
    duration: 2,
    modifiers: [{ zone: "amp", value: { product: ["atk_scale", 2] }, elements: ["fire"] }],
  };
  const withBuffKit = (beforeDamage: boolean): GameData => ({
    ...data,
    kits: {
      ...data.kits,
      operators: {
        ...data.kits.operators,
        [op]: {
          ...kit,
          buffs: [buff],
          skills: kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, buffs: [{ buff: "test_amp", beforeDamage }] })) } : s)),
        },
      },
    },
  });
  const rot = [...chain, { operator: op, skill: L + "attack1", at: 30 * 10 }];

  it("a buff acts on later hits for its duration, with its value from the applying skill", () => {
    const r = simulate(withBuffKit(false), scenario(rot));
    const plain = simulate(data, scenario(rot));
    const v = 2 * skillValue(data, computeStats(data, build), build, L + "attack1", "atk_scale");
    const byIndex = (res: typeof r) => res.hits.filter((h) => !h.skillId.startsWith("reaction"));
    const [a1, a2] = [byIndex(r), byIndex(plain)];
    // attack1 itself: no buff yet (applied after its damage). attack2 (0.33 s later): +v Amp.
    expect(a1[0]?.zones.amp).toBe(a2[0]?.zones.amp);
    expect(a1[1]?.zones.amp).toBeCloseTo((a2[1]?.zones.amp ?? 0) + v, 12);
    // The late attack1 at 10 s: the buff from the first one has expired.
    expect(a1.at(-1)?.zones.amp).toBe(a2.at(-1)?.zones.amp);
  });

  it("beforeDamage makes the buff act on the applying hit too", () => {
    const r = simulate(withBuffKit(true), scenario(rot));
    const plain = simulate(data, scenario(rot));
    expect(r.hits[0]?.zones.amp).toBeGreaterThan(plain.hits[0]?.zones.amp ?? Infinity);
  });
});

describe("timeline: ultimate energy and combo windows", () => {
  const panel = computeStats(data, build);
  const efficiency = panel.attrs[44]?.total ?? data.attributeDefaults[44] ?? 1;
  const noEnergy = (rotation: RotationAction[]): TimelineScenario => {
    const { startEnergy: _full, ...rest } = scenario(rotation);
    return rest;
  };

  it("an ultimate needs its full cost (after potentials: P4 ×0.85) and uses it up", () => {
    expect(() => simulate(data, noEnergy([{ operator: op, skill: L + "ultimate_skill" }]))).toThrow(/needs 255\.0+\d* ultimate energy/);
    const r = simulate(data, scenario([{ operator: op, skill: L + "ultimate_skill" }]));
    expect(r.casts[0]?.energyAfter).toBe(0);
  });

  it("a battle skill gives 0.065 energy per natural SP; SP returned by skills is spent first and gives none", () => {
    // The team energy comes at the kit's teamEnergy frame (22: the explosion's buff_common_obtain_ultimate_sp), not at the cast.
    const energyAt = (rotation: RotationAction[], after: number) => {
      const ctx = createContext(data, noEnergy(rotation));
      let s = init(ctx);
      for (const a of rotation) s = apply(ctx, s, a);
      return advance(ctx, s, (s.casts.at(-1)?.frame ?? NaN) + after).energy[op] ?? 0;
    };
    const bs = { operator: op, skill: L + "normal_skill" };
    expect(simulate(data, noEnergy([bs])).casts[0]?.energyAfter).toBe(0);
    expect(energyAt([bs], 21)).toBe(0);
    expect(energyAt([bs], 22)).toBeCloseTo(100 * 0.065 * efficiency, 9);
    // The Final Strike's 20 SP (atb, atbGainMethod 0) is natural: spent, it gives energy like the rest.
    expect(energyAt([...chain, bs], 22)).toBeCloseTo(100 * 0.065 * efficiency, 9);
    // 20 returned SP (a refund) is spent first and gives none.
    const kit = data.kits.operators[op] as OperatorKit;
    const refund: KitTrigger = { id: "refund", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "sp", value: 20, spKind: "returned" }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, refund] } } } };
    const ctx = createContext(g, noEnergy([chain[0] as RotationAction, bs]));
    let s = init(ctx);
    for (const a of [chain[0] as RotationAction, bs]) s = apply(ctx, s, a);
    expect(advance(ctx, s, (s.casts.at(-1)?.frame ?? NaN) + 22).energy[op] ?? 0).toBeCloseTo(80 * 0.065 * efficiency, 9);
  });

  it("her ultimate blocks her energy gain for 16 s", () => {
    const r = simulate(data, scenario([{ operator: op, skill: L + "ultimate_skill" }, { operator: op, skill: L + "normal_skill_during_ult" }]));
    expect(r.casts[1]?.energyAfter).toBe(0);
  });

  it("the combo opens 6 s after its trigger; its press uses the window up", () => {
    const five = Array.from({ length: 5 }, () => ({ operator: op, skill: L + "normal_skill" }));
    const ctx = createContext(data, { ...noEnergy(five), durationFrames: 30 * 120 });
    let s = init(ctx);
    for (const a of five) s = apply(ctx, s, a);
    const combustion = advance(ctx, s, ctx.scenario.durationFrames).reactions.find((e) => e.kind === "reaction");
    if (!combustion) throw new Error("no Combustion");
    s = advance(ctx, s, combustion.frame);
    expect(s.comboWindow[op]).toMatchObject({ from: combustion.frame, until: combustion.frame + 180 });
    // Too late: the window has closed.
    expect(earliestStart(ctx, s, { operator: op, skill: L + "combo_skill", at: combustion.frame + 181 })).toHaveProperty("error");
    const cast = apply(ctx, s, { operator: op, skill: L + "combo_skill" });
    expect(cast.comboWindow[op]).toBeUndefined();
    // Its hit grants 25 energy (one enemy), up to the cap (her ultimate's cost, 255 at P5).
    const landed = advance(ctx, cast, ctx.scenario.durationFrames);
    expect(landed.energy[op]).toBeCloseTo(Math.min(255.00000715255737, (cast.energy[op] ?? 0) + 25 * efficiency), 6);
  });
});

describe("timeline: buffs that don't stack across operators", () => {
  it("only the strongest instance of a priority-keyed game buff counts", () => {
    const mk = (owner: string, value: number, stackGroup?: string) => ({
      id: "s", owner, target: "enemy" as const, appliedAt: 0, expiresAt: 100,
      modifiers: [{ zone: "susceptibility" as const, value, element: "fire" as const, source: owner }],
      ...(stackGroup ? { stackGroup } : {}),
    });
    const grouped = buffModifiers([mk("a", 0.3, "g"), mk("b", 0.36, "g")], "a", 10);
    expect(grouped.map((m) => m.value)).toEqual([0.36]);
    const separate = buffModifiers([mk("a", 0.3), mk("b", 0.36)], "a", 10);
    expect(separate.map((m) => m.value)).toEqual([0.3, 0.36]);
  });

  it("the loader takes the stack group from BuffData: Gilberta's Arts Susceptibility stacks (type 0), so it has none", () => {
    const b = data.kits.operators["chr_0013_aglina"]?.buffs.find((x) => x.id === "arts_susceptibility");
    expect(b).toBeDefined();
    expect(b?.stackGroup).toBeUndefined();
  });
});

describe("timeline: kit triggers", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const mark: KitBuff = { id: "test_mark", label: "test mark", target: "self", duration: 3, modifiers: [] };
  const withTriggers = (triggers: KitTrigger[], buffs: KitBuff[] = []): GameData => ({
    ...data,
    kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, mark, ...buffs], triggers: [...kit.triggers, ...triggers] } } },
  });
  const skill = (s: string) => ({ operator: op, skill: L + s });
  const run = (d: GameData, rotation: RotationAction[], until = 30 * 30, modifiers: Modifier[] = []) => {
    const { startEnergy: _full, ...rest } = scenario(rotation);
    const ctx = createContext(d, { ...rest, options: { ...rest.options, modifiers } });
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return { ctx, s: advance(ctx, s, until) };
  };

  it("a cast trigger applies a buff, at most once per cooldown and maxCount times", () => {
    const d = withTriggers([{ id: "t", on: { event: "cast", kinds: ["battle"] }, by: "self", cooldown: 4, maxCount: 2, do: [{ kind: "buff", buff: "test_mark" }] }]);
    const casts = [skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 2 }, { ...skill("normal_skill"), at: 30 * 5 }, { ...skill("normal_skill"), at: 30 * 10 }];
    const { s } = run(d, casts);
    // Cast at 0 fires; at 2 s it's on cooldown; at 5 s it fires again; at 10 s the count is used up.
    expect(s.triggerState[`${op}:t`]).toEqual({ readyAt: (s.casts[2]?.frame ?? NaN) + 120, count: 2 });
  });

  it("a buff ending is an event: here it grants energy and SP", () => {
    const d = withTriggers([
      { id: "a", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "buff", buff: "test_mark" }] },
      { id: "b", on: { event: "buffEnded", buff: "test_mark" }, by: "self", do: [{ kind: "energy", value: 30 }, { kind: "sp", value: 10 }] },
    ]);
    const plain = run(data, [skill("normal_skill")], 30 * 2);
    const at2 = run(d, [skill("normal_skill")], 30 * 2);
    const at4 = run(d, [skill("normal_skill")], 30 * 4);
    expect(at2.s.energy[op]).toBeCloseTo(plain.s.energy[op] ?? 0, 9);
    const efficiency = computeStats(data, build).attrs[44]?.total ?? data.attributeDefaults[44] ?? 1;
    const plain4 = run(data, [skill("normal_skill")], 30 * 4);
    expect(at4.s.energy[op]).toBeCloseTo((plain4.s.energy[op] ?? 0) + 30 * efficiency, 9);
    expect(at4.s.sp).toBeCloseTo(Math.min(SP.max, plain4.s.sp + 10), 9);
  });

  it("a cooldown action cuts a skill's remaining cooldown, not below now", () => {
    const d = withTriggers([{ id: "c", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "cooldown", who: "self", skills: "combo", seconds: -2 }] }]);
    // With 4 Melting Flame the battle skill is empowered and forces Combustion, leaving SP for the next one.
    const ctx = createContext(d, { ...scenario([]), durationFrames: 30 * 120, startStacks: { [op]: { melting_flame: 4 } } });
    let s = apply(ctx, init(ctx), skill("normal_skill"));
    const combustion = advance(ctx, s, ctx.scenario.durationFrames).reactions.find((e) => e.kind === "reaction");
    if (!combustion) throw new Error("no Combustion");
    s = apply(ctx, advance(ctx, s, combustion.frame), skill("combo_skill"));
    const ready = s.readyAt[L + "combo_skill"] ?? 0;
    const after = apply(ctx, s, skill("normal_skill"));
    expect(after.casts.at(-1)?.frame ?? NaN).toBeLessThan(ready);
    expect(after.readyAt[L + "combo_skill"]).toBe(Math.max(after.casts.at(-1)?.frame ?? NaN, ready - 60));
  });

  it("each action can have its own if: here only the controlled operator's casts give the buff", () => {
    const d = (p: Predicate) => withTriggers([{ id: "c", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "energy", value: 1 }, { kind: "buff", buff: "test_mark", if: p }] }]);
    const marked = (p: Predicate) => run(d(p), [skill("normal_skill")], 30).s.buffs.some((b) => b.id === "test_mark");
    expect(marked({ controlled: true })).toBe(true);
    expect(marked({ not: { controlled: true } })).toBe(false);
  });

  it("a trigger loop in the kit data is an error, not a hang", () => {
    const d = withTriggers([
      { id: "a", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "buff", buff: "test_mark" }] },
      { id: "loop", on: { event: "buffApplied", buff: "test_mark" }, by: "self", do: [{ kind: "buff", buff: "test_mark" }] },
    ]);
    expect(() => run(d, [skill("normal_skill")])).toThrow(EngineError);
  });

  it("so is one whose events act inside its action: an infliction applied on an infliction applied", () => {
    const cryo: KitTrigger["do"][number] = { kind: "apply", applies: [{ kind: "infliction", element: "cryst" }] };
    const d = withTriggers([
      { id: "a", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [cryo] },
      { id: "loop", on: { event: "inflictionApplied", elements: ["cryst"] }, by: "self", do: [cryo] },
    ]);
    expect(() => run(d, [skill("normal_skill")])).toThrow(EngineError);
  });

  it("a trigger lands hits as its owner, at frames from the event, with values from its skill", () => {
    const echo: KitHit = { id: "echo", label: "echo", scale: ["atk_scale"], count: 2, frames: [10, 40], events: [], damageType: "none", element: "fire", applies: [{ kind: "infliction", element: "fire" }] };
    const d = withTriggers([{ id: "echo", on: { event: "cast", kinds: ["battle"] }, by: "self", skill: L + "normal_skill", do: [{ kind: "hits", hits: [echo] }] }]);
    const { s } = run(d, [skill("normal_skill")], 30 * 30, [{ zone: "damageBonus", value: 0.5, skillType: "battle", source: "test battle bonus" }]);
    const cast = s.casts[0]?.frame ?? NaN;
    const echoes = landedHits(s).filter((h) => h.hitId === "echo");
    expect(echoes.map((h) => h.frame)).toEqual([cast + 10, cast + 40]);
    const explosion = landedHits(s).find((h) => h.hitId === "explosion");
    // Same scale as the explosion, but no battle-skill DMG bonus: a hit of no skill type.
    expect(echoes[0]?.scaleParts).toEqual(explosion?.scaleParts);
    expect(explosion?.modifiers.some((m) => m.source === "test battle bonus")).toBe(true);
    expect(echoes[0]?.modifiers.some((m) => m.source === "test battle bonus")).toBe(false);
    // Its applications are events like any hit's: the second Heat infliction bursts (a second later).
    expect(s.reactions.some((e) => e.kind === "burst" && e.frame === cast + 40 + (data.constants.burstDelayFrames?.fire ?? 0))).toBe(true);
  });

  it("Laevatain's kit triggers: Twilight, its pauses and cooldown, the absorption, the combo window, Scorching Heart", () => {
    // Kit order (chr_0016_laevat.json, batch-1 pass-3 plan); the pauses, the cooldown at show_weapon's end and Scorching Heart are triggered now.
    expect(kit.triggers.map((t) => [t.id, t.on.event, t.by])).toEqual([
      ["ultimate_state", "cast", "self"],
      ["ultimate_cooldown", "buffEnded", "self"],
      ["twilight_paused_by_battle_skill", "cast", "self"],
      ["twilight_pause_cut", "buffEnded", "self"],
      ["twilight_paused_by_combo", "cast", "self"],
      ["twilight_clock_excess", "cast", "self"],
      ["final_strike_absorb", "hit", "controlled"],
      ["death_absorb", "targetDeath", "anyone"],
      ["combo_window", "reaction", "anyone"],
      ["scorching_heart", "stackAtLeast", "self"],
    ]);
  });
});

describe("timeline: equipment kits act for the wearer", () => {
  const W = "wpn_sword_0006";
  const forgeborn: EquipmentKit = {
    id: W,
    stacks: [],
    buffs: [{ id: `${W}.after_ultimate`, label: "after ultimate", target: "self", duration: "duration", modifiers: [{ zone: "damageBonus", value: "normal_atk_up", skillType: "basic" }] }],
    triggers: [{ id: `${W}.on_ultimate`, on: { event: "cast", kinds: ["ultimate"] }, by: "self", skill: "sk_wpn_sword_0006", do: [{ kind: "buff", buff: `${W}.after_ultimate` }] }],
  };
  // The data has Forgeborn's own kit now (wpn_sword_0006.json): compare with no kit for it.
  const { [W]: _real, ...otherKits } = data.kits.equipment;
  const bare: GameData = { ...data, kits: { ...data.kits, equipment: otherKits } };
  const withKit = (id: string): GameData => ({ ...bare, kits: { ...bare.kits, equipment: { ...bare.kits.equipment, [id]: { ...forgeborn, id } } } });
  const rot = [{ operator: op, skill: L + "ultimate_skill" }, { operator: op, skill: L + "ult_attack1" }];
  const attack = (d: GameData) => simulate(d, scenario(rot)).hits.find((h) => h.skillId === L + "ult_attack1");

  it("a weapon's trigger and buff are its wearer's, with values from the weapon's skill at its level", () => {
    const v = skillValue(data, computeStats(data, build), build, "sk_wpn_sword_0006", "normal_atk_up");
    expect(v).toBeGreaterThan(0);
    expect(attack(withKit(W))?.zones.damageBonus).toBeCloseTo((attack(bare)?.zones.damageBonus ?? NaN) + v, 9);
    // The real kit (attribute 17, basic attack DMG) gives the same.
    expect(attack(data)?.zones.damageBonus).toBeCloseTo((attack(bare)?.zones.damageBonus ?? NaN) + v, 9);
  });

  it("a kit of equipment the operator doesn't wear does nothing", () => {
    expect(attack(withKit("wpn_sword_0001"))?.zones.damageBonus).toBe(attack(bare)?.zones.damageBonus);
  });

  it("what a build wears: its weapon, then its active gear sets", () => {
    expect(wornEquipment(data, build)[0]).toBe(W);
    const set = Object.values(data.gearSets).find((s) => s.piecesRequired === 3);
    const pieces = Object.values(data.gear).filter((g) => g.setId === set?.id).slice(0, 3);
    if (!set || pieces.length < 3) throw new Error("no three-piece gear set in the data");
    const worn: Build = { ...build, gear: pieces.map((g) => ({ id: g.id, artifice: [0, 0, 0] as const })) };
    expect(wornEquipment(data, worn)).toEqual([W, set.id]);
  });
});

describe("timeline: buff lifecycle", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (triggers: KitTrigger[], buffs: KitBuff[], who = op): GameData => {
    const k = data.kits.operators[who] as OperatorKit;
    return { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [who]: { ...k, buffs: [...k.buffs, ...buffs], triggers: [...k.triggers, ...triggers] } } } };
  };
  const skill = (s: string) => ({ operator: op, skill: L + s });
  const onBattle = (d: KitTrigger["do"]): KitTrigger => ({ id: "t", on: { event: "cast", kinds: ["battle"] }, by: "self", do: d });
  const amp = (id: string, extra: Partial<KitBuff> = {}): KitBuff => ({ id, label: id, target: "self", duration: 20, modifiers: [{ zone: "amp", value: 0.1 }], ...extra });
  const ampOf = (r: ReturnType<typeof simulate>, hitId: string) => r.hits.filter((h) => h.hitId === hitId).map((h) => Math.round(h.zones.amp * 1000) / 1000);
  const three = [skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 4 }, { ...skill("normal_skill"), at: 30 * 8 }];
  const plain = ampOf(simulate(data, scenario(three)), "explosion");

  it("a layered buff adds a layer per application, each with its own duration, up to its maximum", () => {
    const r = simulate(withKit([onBattle([{ kind: "buff", buff: "layered" }])], [amp("layered", { maxStacks: 2 })]), scenario(three));
    // The explosion lands after the cast's trigger: 1, 2, then still 2 layers (the oldest replaced).
    expect(ampOf(r, "explosion").map((a, i) => Math.round((a - (plain[i] ?? 0)) * 10) / 10)).toEqual([0.1, 0.2, 0.2]);
  });

  it("endBuff can end only the oldest layers", () => {
    const d = withKit([onBattle([{ kind: "buff", buff: "layered" }, { kind: "buff", buff: "layered" }, { kind: "endBuff", buff: "layered", layers: 1 }])], [amp("layered", { maxStacks: 3 })]);
    const r = simulate(d, scenario([skill("normal_skill")]));
    expect(Math.round(((ampOf(r, "explosion")[0] ?? 0) - (plain[0] ?? 0)) * 10) / 10).toBe(0.1);
  });

  it("a buff with 0 s duration isn't applied; one without a duration lasts until ended", () => {
    const zero = simulate(withKit([onBattle([{ kind: "buff", buff: "zero" }])], [amp("zero", { duration: 0 })]), scenario([skill("normal_skill")]));
    expect(ampOf(zero, "explosion")).toEqual([plain[0]]);
    const { duration: _d, ...forever } = amp("forever");
    const r = simulate(withKit([onBattle([{ kind: "buff", buff: "forever" }])], [forever]), scenario([skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 50 }]));
    expect(ampOf(r, "explosion").map((a) => a > (plain[0] ?? Infinity))).toEqual([true, true]);
  });

  it("a buff consumed by the next cast of a kind acts on that cast's hits only", () => {
    // (Her ultimate has no hits, so a battle skill consumes it here.)
    const link = amp("link", { consumedBy: ["battle"], modifiers: [{ zone: "amp", value: 0.5 }] });
    const d = withKit([{ id: "t", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "buff", buff: "link" }] }], [link]);
    const rot = [skill("attack1"), skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 8 }];
    const [r, base] = [simulate(d, scenario(rot)), simulate(data, scenario(rot))];
    // The first battle skill's hits have it; the second's don't: the first cast used it up.
    const plainExplosions = ampOf(base, "explosion");
    expect(ampOf(r, "explosion").map((a, i) => Math.round((a - (plainExplosions[i] ?? 0)) * 10) / 10)).toEqual([0.5, 0]);
  });

  it("a team buff with a recipient filter reaches only the members it holds for", () => {
    const g = "chr_0013_aglina";
    const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
    const team = fx.team.filter((b) => b.operator === op || b.operator === g);
    const others = amp("others", { target: "team", recipients: { not: { isOwner: true } } });
    const d = withKit([onBattle([{ kind: "buff", buff: "others" }])], [others]);
    const rot = [skill("normal_skill"), { operator: g, skill: "chr_0013_aglina_normal_skill" }];
    const sc = { ...scenario(rot), team };
    const [r, base] = [simulate(d, sc), simulate(data, sc)];
    const firstOf = (x: typeof r, who: string) => x.hits.find((h) => h.operator === who && !h.skillId.startsWith("reaction"))?.zones.amp ?? NaN;
    expect(firstOf(r, op)).toBe(firstOf(base, op));
    expect(firstOf(r, g) - firstOf(base, g)).toBeCloseTo(0.1, 9);
  });

  it("periodic ticks drive heals, and a heal trigger buffs the healed teammate only (Liino's weapon pattern)", () => {
    const g = "chr_0013_aglina";
    const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
    const team = fx.team.filter((b) => b.operator === op || b.operator === g);
    const aura: KitBuff = { id: "aura", label: "aura", target: "self", duration: 3.5, every: 1, tickOnApply: true, modifiers: [] };
    const boost = amp("boost", { target: "team", maxStacks: 4 });
    const d = withKit(
      [
        onBattle([{ kind: "buff", buff: "aura" }]),
        { id: "tick", on: { event: "buffTick", buff: "aura" }, by: "self", do: [{ kind: "heal", target: "team" }] },
        { id: "healed", on: { event: "heal", toOthers: true }, by: "self", do: [{ kind: "buff", buff: "boost", to: "eventSubject" }] },
      ],
      [aura, boost],
    );
    const rot = [skill("normal_skill"), { operator: g, skill: "chr_0013_aglina_normal_skill", at: 30 * 4 }];
    const sc = { ...scenario(rot), team };
    const [r, base] = [simulate(d, sc), simulate(data, sc)];
    const firstOf = (x: typeof r, who: string) => x.hits.find((h) => h.operator === who && !h.skillId.startsWith("reaction"))?.zones.amp ?? NaN;
    // Ticks at 0, 1, 2 and 3 s heal the team; each heal of Gilberta gives her a layer: 4 layers by 4 s.
    expect(firstOf(r, g) - firstOf(base, g)).toBeCloseTo(0.4, 9);
    expect(r.hits.filter((h) => h.operator === op).map((h) => h.zones.amp)).toEqual(base.hits.filter((h) => h.operator === op).map((h) => h.zones.amp));
  });

  it("extendBuff adds to a buff's remaining time", () => {
    const short = amp("short", { duration: 2 });
    const rot = [skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 4 }];
    const plain2 = ampOf(simulate(data, scenario(rot)), "explosion");
    const extra = (d: KitTrigger["do"]) => ampOf(simulate(withKit([{ id: "t", on: { event: "cast", kinds: ["battle"] }, by: "self", maxCount: 1, do: d }], [short]), scenario(rot)), "explosion").map((a, i) => a > (plain2[i] ?? Infinity));
    expect(extra([{ kind: "buff", buff: "short" }])).toEqual([true, false]);
    expect(extra([{ kind: "buff", buff: "short" }, { kind: "extendBuff", buff: "short", seconds: 3 }])).toEqual([true, true]);
  });

  it("an attribute buff that doesn't act on hits is read where the game reads it: Ultimate Gain Efficiency", () => {
    const uge: KitBuff = { id: "uge", label: "uge", target: "self", duration: 20, modifiers: [{ attr: 44, value: 0.5 }] };
    const d = withKit([{ id: "t", on: { event: "cast", kinds: ["basic"] }, by: "self", do: [{ kind: "buff", buff: "uge" }] }], [uge]);
    const rot = [skill("attack1"), skill("normal_skill")];
    const { startEnergy: _f, ...sc } = scenario(rot);
    const efficiency = computeStats(data, build).attrs[44]?.total ?? data.attributeDefaults[44] ?? 1;
    // The battle skill's team energy comes at its teamEnergy frame (22).
    const ctx = createContext(d, sc);
    let s = init(ctx);
    for (const a of rot) s = apply(ctx, s, a);
    const energy = advance(ctx, s, (s.casts[1]?.frame ?? NaN) + 22).energy[op] ?? NaN;
    expect(energy).toBeCloseTo(100 * 0.065 * (efficiency + 0.5), 9);
    expect(kit.buffs.length).toBeGreaterThan(0);
  });
});


describe("timeline: values and resources", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (patch: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...patch } } } });
  const skill = (s: string) => ({ operator: op, skill: L + s });
  const noEnergy = (rotation: RotationAction[]): TimelineScenario => {
    const { startEnergy: _f, ...rest } = scenario(rotation);
    return rest;
  };
  const stepTo = (d: GameData, sc: TimelineScenario, frame: number) => {
    const ctx = createContext(d, sc);
    let s = init(ctx);
    for (const a of sc.rotation) s = apply(ctx, s, a);
    return advance(ctx, s, frame);
  };

  it("eventCount is the triggering event's count: here 2 Heat stacks inflicted give 2 Melting Flame", () => {
    const d = withKit({
      triggers: [
        ...kit.triggers,
        { id: "inflict", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire", stacks: 2 }] }] },
        { id: "count", on: { event: "inflictionApplied", elements: ["fire"] }, by: "self", do: [{ kind: "gain", gains: [{ stack: "melting_flame", amount: { eventCount: true } }] }] },
      ],
    });
    // Before the explosion (frame 22) adds its own.
    expect(stepTo(d, noEnergy([skill("normal_skill")]), 5).stacks[op]?.["melting_flame"]).toBe(2);
  });

  it("a combo window keeps the count of the event that opened it", () => {
    const five = Array.from({ length: 5 }, () => skill("normal_skill"));
    const ctx = createContext(data, { ...noEnergy(five), durationFrames: 30 * 120 });
    let s = init(ctx);
    for (const a of five) s = apply(ctx, s, a);
    const combustion = advance(ctx, s, ctx.scenario.durationFrames).reactions.find((e) => e.kind === "reaction");
    if (combustion?.kind !== "reaction") throw new Error("no Combustion");
    expect(advance(ctx, s, combustion.frame).comboWindow[op]?.count).toBe(combustion.level);
  });

  it("starting stacks: the scenario's, within the stack's maximum; unknown stacks are errors", () => {
    expect(stepTo(data, { ...noEnergy([]), startStacks: { [op]: { melting_flame: 3 } } }, 0).stacks[op]?.["melting_flame"]).toBe(3);
    expect(stepTo(data, { ...noEnergy([]), startStacks: { [op]: { melting_flame: 9 } } }, 0).stacks[op]?.["melting_flame"]).toBe(4);
    expect(() => stepTo(data, { ...noEnergy([]), startStacks: { [op]: { arrows: 1 } } }, 0)).toThrow(/no stack arrows/);
    const d = withKit({ stacks: kit.stacks.map((x) => ({ ...x, initial: 2 })) });
    expect(stepTo(d, noEnergy([]), 0).stacks[op]?.["melting_flame"]).toBe(2);
  });

  it("a hit that names its SP returns it when it lands, instead of the skill's atb on its first hit", () => {
    const plain = stepTo(data, noEnergy(chain), 30 * 3).sp;
    const d = withKit({ skills: kit.skills.map((s) => (s.skillId === L + "attack5" ? { ...s, hits: s.hits.map((h) => ({ ...h, sp: 5 })) } : s)) });
    const hits = kit.skills.find((s) => s.skillId === L + "attack5")?.hits.reduce((n, h) => n + (typeof h.count === "number" ? h.count : Number.NaN), 0) ?? 0;
    // attack5's atb is 20; here each of its landings returns 5 instead.
    expect(stepTo(d, noEnergy(chain), 30 * 3).sp).toBeCloseTo(plain - 20 + 5 * hits, 6);
  });

  it("energy grants: a fraction of the maximum, past a block, without efficiency; clearing energy", () => {
    const grant = (d: KitTrigger["do"]) =>
      stepTo(withKit({ triggers: [...kit.triggers, { id: "g", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: d }] }), noEnergy([skill("attack1")]), 1).energy[op] ?? NaN;
    expect(grant([{ kind: "energy", value: 0.5, percentOfMax: true, ignoreEfficiency: true }])).toBeCloseTo(255 * 0.5, 3);
    expect(grant([{ kind: "energy", value: 10, ignoreEfficiency: true }, { kind: "clearEnergy" }])).toBe(0);
    // Her ultimate blocks energy for 16 s; ignoreBlock gets through.
    const blocked = (opts: { ignoreBlock?: boolean }) =>
      stepTo(withKit({ triggers: [...kit.triggers, { id: "g", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "energy", value: 10, ignoreEfficiency: true, ...opts }] }] }), scenario([skill("ultimate_skill"), skill("ult_attack1")]), 30 * 3).energy[op] ?? NaN;
    expect(blocked({})).toBe(0);
    expect(blocked({ ignoreBlock: true })).toBe(10);
  });

  it("a battle skill's team energy can come at its data frame instead of the cast", () => {
    const d = withKit({ skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, teamEnergy: [{ frame: 29, ratio: 1 }] } : s)) });
    const efficiency = computeStats(data, build).attrs[44]?.total ?? data.attributeDefaults[44] ?? 1;
    expect(stepTo(d, noEnergy([skill("normal_skill")]), 28).energy[op]).toBe(0);
    expect(stepTo(d, noEnergy([skill("normal_skill")]), 29).energy[op]).toBeCloseTo(100 * 0.065 * efficiency, 9);
  });
});

describe("timeline: skills", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (patch: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...patch } } } });
  const skill = (s: string) => ({ operator: op, skill: L + s });
  const run = (d: GameData, sc: TimelineScenario, frame: number) => {
    const ctx = createContext(d, sc);
    let s = init(ctx);
    for (const a of sc.rotation) s = apply(ctx, s, a);
    return advance(ctx, s, frame);
  };
  const state: KitBuff = { id: "state", label: "state", target: "self", duration: 5, modifiers: [] };

  // Round 127 (the round-89-ring-hit-stops report point 1): a gate without an end answered frame Infinity, and advance
  // played the teammates' attacks towards it for an hour.
  it("refuses to advance to a frame that never comes", () => {
    for (const frame of [Infinity, NaN]) expect(() => run(data, scenario([skill("normal_skill")]), frame)).toThrow(/can't advance from frame 0 to (Infinity|NaN)/);
  });

  it("a hitless skill changes state at a frame through a delayed trigger on its own cast", () => {
    const d = withKit({
      buffs: [...kit.buffs, state],
      skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, hits: [] } : s)),
      triggers: [...kit.triggers, { id: "at10", on: { event: "cast", skills: [L + "normal_skill"] }, by: "self", delay: 10, do: [{ kind: "buff", buff: "state" }] }],
    });
    const before = run(d, scenario([skill("normal_skill")]), 9);
    expect(before.buffs.some((b) => b.id === "state")).toBe(false);
    expect(landedHits(before)).toEqual([]);
    expect(run(d, scenario([skill("normal_skill")]), 10).buffs.find((b) => b.id === "state")?.appliedAt).toBe(10);
  });

  it("skills in a cooldown group put each other on cooldown", () => {
    const grouped = withKit({ skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" || s.skillId === L + "combo_skill" ? { ...s, cooldownGroup: "g" } : s)) });
    const plain = run(data, scenario([skill("normal_skill")]), 1);
    const s = run(grouped, scenario([skill("normal_skill")]), 1);
    expect(plain.readyAt[L + "combo_skill"]).toBeUndefined();
    expect(s.readyAt[L + "combo_skill"]).toBeGreaterThan(0);
  });

  it("a member with cooldownGroupSets false leaves the others' cooldowns as they are", () => {
    // Zhuang Fangyi's Empyrean combo against her plain one (round 59, 4bfc 98.23 s); the test above: without it, set.
    const grouped = withKit({ skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, cooldownGroup: "g", cooldownGroupSets: false as const } : s.skillId === L + "combo_skill" ? { ...s, cooldownGroup: "g" } : s)) });
    expect(run(grouped, scenario([skill("normal_skill")]), 1).readyAt[L + "combo_skill"]).toBeUndefined();
  });

  it("a skill that takes control makes its caster the controlled operator", () => {
    const g = "chr_0013_aglina";
    const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
    const team = fx.team.filter((b) => b.operator === op || b.operator === g);
    const sc: TimelineScenario = { ...scenario([skill("ultimate_skill")]), team, controlled: g };
    // Her kit's ultimate takes control (its description); without the flag Gilberta stays controlled.
    expect(kit.skills.find((s) => s.skillId === L + "ultimate_skill")?.takesControl).toBe(true);
    expect(run(data, sc, 1).controlled).toBe(op);
    const d = withKit({ skills: kit.skills.map((s) => (s.skillId === L + "ultimate_skill" ? (({ takesControl: _t, ...rest }) => rest)(s) : s)) });
    expect(run(d, sc, 1).controlled).toBe(g);
  });

  it("a buff can block its owner's energy gain while it lasts", () => {
    const d = withKit({ buffs: [...kit.buffs, { ...state, blocksEnergy: true }], triggers: [...kit.triggers, { id: "b", on: { event: "cast", kinds: ["basic"] }, by: "self", do: [{ kind: "buff", buff: "state" }] }] });
    const { startEnergy: _f, ...sc } = scenario([skill("attack1"), skill("normal_skill"), { ...skill("normal_skill"), at: 30 * 8 }]);
    // The battle skills' team energy comes at frame 22 of each: the first's inside the 5 s block, the second's after it.
    const ctx = createContext(d, sc);
    let s = init(ctx);
    for (const a of sc.rotation) s = apply(ctx, s, a);
    expect(s.energy[op] ?? 0).toBe(0);
    expect(advance(ctx, s, (s.casts[2]?.frame ?? NaN) + 22).energy[op]).toBeGreaterThan(0);
  });
});

describe("timeline: when the next action may start (SkillData windows, priorities, exclusive time)", () => {
  const skill = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });
  const after = (rotation: RotationAction[]) => {
    const ctx = createContext(data, { ...scenario(rotation), startEnergy: { [op]: "full" } });
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return { ctx, s };
  };
  const start = (rotation: RotationAction[], next: RotationAction) => {
    const { ctx, s } = after(rotation);
    return earliestStart(ctx, s, next);
  };

  it("a chain step starts from the previous step's window that lists it, and goes on while that step's action runs", () => {
    // attack1: window 10–33 lists attack2; uncuttable to frame 16, its action 120 frames (round 69: the chain goes on past
    // the window while the step runs, timing.ts chainAfter).
    expect(start([skill("attack1")], skill("attack2"))).toEqual({ frame: 10 });
    expect(start([skill("attack1")], skill("attack3"))).toHaveProperty("error");
    expect(start([skill("attack1")], skill("attack2", 40))).toEqual({ frame: 40 });
    expect(start([skill("attack1")], skill("attack2", 120))).toEqual({ frame: 120 });
    expect(start([skill("attack1")], skill("attack2", 121))).toHaveProperty("error");
    expect(data.kits.operators[op]?.skills.find((s) => s.skillId === L + "attack2")?.chainStep).toBe(true);
  });

  it("an attack input in the chain's window is the chain's step, so attack1 again waits for the window to close (not the chain's end)", () => {
    // ChainStep.windowEnd: the chain goes on to frame 120, but a chain head named past the window starts as a reset.
    expect(start([skill("attack1")], skill("attack1"))).toEqual({ frame: 34 });
    const { s } = after([skill("attack1")]);
    expect(s.chainNext[op]).toMatchObject({ until: 120, windowEnd: 33 });
  });

  it("an unlisted skill of the same or lower priority waits for the exclusive time", () => {
    // attack5: exclusive 42, its window lists only attack1; the battle skill outranks it but waits for its own hits (23, 26)…
    const { s } = after(chain);
    const a5 = s.casts.at(-1)?.frame ?? NaN;
    expect(start(chain, skill("normal_skill"))).toEqual({ frame: a5 + 26 });
    // …and a battle skill after a battle skill waits for its exclusive time (117), which its jump at 37 (→ 215) skips: the gate opens there.
    const bs = after([skill("normal_skill")]).s.casts.at(-1)?.frame ?? NaN;
    expect(start([skill("normal_skill")], skill("normal_skill"))).toEqual({ frame: bs + 37 });
  });

  it("a higher-priority skill given a time interrupts, cancelling the current skill's hits still to land", () => {
    // The ultimate (priority 7) at frame 5 of the empowered battle skill: its extra hit (frame 104) never lands…
    const sc = { ...scenario([skill("normal_skill"), skill("ultimate_skill", 5)]), startEnergy: { [op]: "full" as const }, startStacks: { [op]: { melting_flame: 4 } } };
    const r = simulate(data, sc);
    expect(r.casts.map((c) => c.frame)).toEqual([0, 5]);
    expect(r.hits.filter((h) => h.hitId === "empowered_extra")).toEqual([]);
    // …but the Magma Fragment, spawned at frame 4, is on its way (detached): its explosion and burn land.
    expect(r.hits.filter((h) => h.skillId === L + "normal_skill").map((h) => h.hitId)).toEqual(["explosion", ...Array.from({ length: 10 }, () => "dot")]);
  });

  it("swapping doesn't wait for the current action, except during a channel that forbids switching", () => {
    const g = "chr_0013_aglina";
    const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
    const team = fx.team.filter((b) => b.operator === op || b.operator === g);
    const swapAfter = (first: RotationAction, controlled: string) => {
      const ctx = createContext(data, { ...scenario([first]), team, controlled });
      const s = apply(ctx, init(ctx), first);
      return earliestStart(ctx, s, { operator: controlled === op ? g : op, skill: "swap" });
    };
    expect(swapAfter(skill("attack1"), op)).toEqual({ frame: 0 });
    // Gilberta's battle skill: ChannelingCastingAction frames 0–111 with cantSwitchPosition.
    expect(swapAfter({ operator: g, skill: "chr_0013_aglina_normal_skill" }, g)).toEqual({ frame: 111 });
  });
});

describe("timeline: follow-up casts", () => {
  it("a skill can cast another by itself, without control or cost: an off-field follow-up", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const g = "chr_0013_aglina";
    const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
    const team = fx.team.filter((b) => b.operator === op || b.operator === g);
    const d: GameData = {
      ...data,
      kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, { id: "follow", on: { event: "cast", skills: [L + "normal_skill"] }, by: "self", delay: 30, do: [{ kind: "cast", skill: L + "attack1" }] }] } } },
    };
    // Gilberta is controlled; Laevatain's battle skill casts her attack1 1 s later, which a recorded basic attack couldn't do off-field.
    const { startEnergy: _f, ...sc } = scenario([{ operator: op, skill: L + "normal_skill" }]);
    const r = simulate(d, { ...sc, team, controlled: g });
    expect(r.casts.map((c) => [c.frame, c.skill])).toEqual([[0, L + "normal_skill"], [30, L + "attack1"]]);
    expect(r.hits.some((h) => h.skillId === L + "attack1" && h.frame === 36)).toBe(true);
    // Free: no SP spent; only regen after the 0.5 s pause that follows the battle skill's spend (frames 15–30); its P1 SP
    // return is on the empowered extra hit only.
    expect(r.casts[1]?.spAfter).toBeCloseTo((r.casts[0]?.spAfter ?? NaN) + ((30 - SP.pauseAfterSpendFrames) * SP.perSecond) / 30, 6);
  });
});

describe("timeline: stack requirements", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const mf = (st: { stacks: Record<string, Record<string, number>> }) => st.stacks[op]?.["melting_flame"];
  const withRequire = (r: KitHit["requires"]): GameData => ({
    ...data,
    kits: {
      ...data.kits,
      operators: {
        ...data.kits.operators,
        [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, ...(r ? { requires: r } : {}) })) } : s)) },
      },
    },
  });
  const run = (d: GameData, start: number, frame: number) => {
    const ctx = createContext(d, { ...scenario([{ operator: op, skill: L + "attack1" }]), startStacks: { [op]: { melting_flame: start } } });
    let s = init(ctx);
    s = apply(ctx, s, { operator: op, skill: L + "attack1" });
    return advance(ctx, s, frame);
  };

  it("a requirement can be a range, use up part of a stack, at the cast or at the hit", () => {
    // attack1's hit lands at frame 6.
    expect(mf(run(withRequire({ stack: "melting_flame", atLeast: 2, consume: 1 }), 3, 1))).toBe(2);
    expect(mf(run(withRequire({ stack: "melting_flame", atLeast: 2, consume: 1, consumeAt: "hit" }), 3, 5))).toBe(3);
    expect(mf(run(withRequire({ stack: "melting_flame", atLeast: 2, consume: 1, consumeAt: "hit" }), 3, 6))).toBe(2);
    expect(mf(run(withRequire({ stack: "melting_flame", atLeast: 2, consume: true }), 3, 1))).toBe(0);
    // below: the hit happens only with fewer stacks.
    expect(landedHits(run(withRequire({ stack: "melting_flame", below: 1 }), 3, 10)).filter((h) => h.skillId === L + "attack1")).toEqual([]);
    expect(landedHits(run(withRequire({ stack: "melting_flame", below: 1 }), 0, 10)).filter((h) => h.skillId === L + "attack1").length).toBe(1);
  });
});

describe("timeline: arts state for kits", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (patch: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...patch } } } });
  const run = (d: GameData, rotation: RotationAction[], frame: number, startStacks?: Record<string, number>) => {
    const ctx = createContext(d, { ...scenario(rotation), ...(startStacks ? { startStacks: { [op]: startStacks } } : {}) });
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return advance(ctx, s, frame);
  };

  it("a hit computed as a burst is a burst for triggers", () => {
    const d = withKit({
      skills: kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, reaction: { kind: "burst" as const, element: "fire" as const } })) } : s)),
      triggers: [...kit.triggers, { id: "b", on: { event: "burst", elements: ["fire"] }, by: "self", do: [{ kind: "gain", gains: [{ stack: "melting_flame", amount: 1 }] }] }],
    });
    expect(run(d, [{ operator: op, skill: L + "attack1" }], 10).stacks[op]?.["melting_flame"]).toBe(1);
    // Its damage is the hit's own: no second burst hit.
    expect(landedHits(run(d, [{ operator: op, skill: L + "attack1" }], 10)).filter((h) => h.skillId.startsWith("reaction")).length).toBe(0);
  });

  it("absorption up to the room left in a stack (Laevatain's talent at 3 of 4 Melting Flame)", () => {
    const room = { sum: [4, { product: [-1, { stackCount: "melting_flame" }] }] };
    const d = withKit({
      triggers: [
        { id: "heat", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire", stacks: 3 }] }] },
        { id: "absorb", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "apply", applies: [{ kind: "consumeInfliction", elements: ["fire"], stacks: room }] }] },
      ],
    });
    const s = run(d, [{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "normal_skill" }], 20, { melting_flame: 3 });
    expect(s.enemy.infliction).toMatchObject({ element: "fire", stacks: 2 });
  });
});

describe("timeline: an ultimate's time stop", () => {
  const g = "chr_0013_aglina";
  const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
  const team = fx.team.filter((b) => b.operator === op || b.operator === g);
  /** `overlaps`: two ultimates' stops at once, as only a replayed fight still has them (engine assumption ultimate-in-stop). */
  const runTo = (rotation: RotationAction[], frame: number, turns: "waits" | "overlaps" = "waits") => {
    const plain = scenario(rotation);
    const ctx = createContext(data, { ...plain, options: { ...plain.options, assume: { ...plain.options?.assume, "ultimate-in-stop": turns } }, team, controlled: g, startEnergy: { [op]: "full", [g]: "full" } });
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return { ctx, s, end: advance(ctx, s, frame) };
  };

  it("freezes everyone but the caster for its frames (Laevatain's: 0–61): others' hits on the way land later, the caster's don't", () => {
    const gil = { operator: g, skill: "chr_0013_aglina_normal_skill" };
    const ult = { operator: op, skill: L + "ultimate_skill", at: 10 };
    const plain = landedHits(runTo([gil], 30 * 20).end).filter((h) => h.operator === g).map((h) => h.frame);
    const stopped = landedHits(runTo([gil, ult], 30 * 20).end).filter((h) => h.operator === g).map((h) => h.frame);
    expect(stopped).toEqual(plain.map((f) => (f > 10 ? f + 61 : f)));
  });

  it("doesn't hold an operator inside its own ultimate's time stop (an interim from e82d45c46040): only the part after it ends", () => {
    const gilUlt = { operator: g, skill: "chr_0013_aglina_ultimate_skill" };
    const own = (data.skills["chr_0013_aglina_ultimate_skill"]?.timing?.slowdowns ?? [])[0];
    const ownEnd = (own?.from ?? 0) + (own?.scales.length ?? 0);
    const lUlt = { operator: op, skill: L + "ultimate_skill", at: 10 };
    const plain = landedHits(runTo([gilUlt], 30 * 20).end).filter((h) => h.operator === g).map((h) => h.frame);
    const both = landedHits(runTo([gilUlt, lUlt], 30 * 20, "overlaps").end).filter((h) => h.operator === g).map((h) => h.frame);
    // Laevatain's 61 frames from 10: Gilberta loses only those after her own stop ends.
    const held = Math.max(0, 10 + 61 - Math.max(10, ownEnd));
    expect(held).toBeLessThan(61);
    expect(both).toEqual(plain.map((f) => (f > 10 ? f + held : f)));
  });

  it("delays a frozen operator's team energy with its hits (a battle skill's teamEnergy at its data frame)", () => {
    // Gilberta's battle skill with its team energy at frame 30 (as Dapan's at 43): Laevatain's stop at 10 moves it to 91.
    const gs = "chr_0013_aglina_normal_skill";
    const kit = data.kits.operators[g] as OperatorKit;
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [g]: { ...kit, skills: kit.skills.map((s) => (s.skillId === gs ? { ...s, teamEnergy: [{ frame: 30, ratio: 1 }] } : s)) } } } };
    const rotation = [{ operator: g, skill: gs }, { operator: op, skill: L + "ultimate_skill", at: 10 }];
    const ctx = createContext(d, { ...scenario(rotation), team, controlled: g, startEnergy: { [op]: "full", [g]: "full" } });
    let s = init(ctx);
    s = apply(ctx, s, rotation[0] as RotationAction);
    expect(s.scheduled.filter((x) => x.kind === "energy").map((x) => x.frame)).toEqual([30, 30]);
    s = apply(ctx, s, rotation[1] as RotationAction);
    expect(s.scheduled.filter((x) => x.kind === "energy").map((x) => x.frame)).toEqual([91, 91]);
    const hit = s.scheduled.filter((h) => h.kind === "hit" && h.operator === g).map((h) => h.frame);
    expect(Math.max(...hit)).toBeGreaterThan(91);
  });

  it("freezes the world's timers, but not cooldowns or SP regen", () => {
    const gil = { operator: g, skill: "chr_0013_aglina_normal_skill" };
    const before = runTo([gil], 10).end;
    const { s } = runTo([gil, { operator: op, skill: L + "ultimate_skill", at: 10 }], 10);
    expect(s.readyAt["chr_0013_aglina_normal_skill"]).toBe(before.readyAt["chr_0013_aglina_normal_skill"]);
    expect(s.spPausedUntil).toBe(Math.max(before.spPausedUntil, 10));
    expect(s.slowdowns).toEqual([{ start: 10, scales: Array.from({ length: 61 }, () => 0), exempt: op, ultimate: true, priority: -1742631616, casts: 2 }]);
  });

  it("SP regenerates through time stops (the logs: web review row 2), also one that starts later than its cast, or is cast inside an advance", () => {
    const ult = L + "ultimate_skill";
    const u = data.skills[ult];
    const rate = SP.perSecond / 30;
    // Her ultimate (no SP spent) with its 61-frame stop from frame 60 of the cast: regen runs on through it.
    const late: GameData = { ...data, skills: { ...data.skills, [ult]: { ...u, timing: { ...u?.timing, slowdowns: [{ from: 60, scales: Array.from({ length: 61 }, () => 0) }] } } } as GameData["skills"] };
    const ctx = createContext(late, scenario([]));
    const s = apply(ctx, init(ctx), { operator: op, skill: ult });
    expect(advance(ctx, s, 60).sp).toBeCloseTo(200 + 60 * rate, 6);
    expect(advance(ctx, s, 121).sp).toBeCloseTo(200 + 121 * rate, 6);
    expect(advance(ctx, s, 150).sp).toBeCloseTo(200 + 150 * rate, 6);
    // The same stop from frame 0, cast by a trigger 100 frames after attack1 while one advance runs from frame 0 to 300.
    const kit = data.kits.operators[op] as OperatorKit;
    const t: KitTrigger = { id: "test_late_ult", on: { event: "cast", skills: [L + "attack1"] }, by: "self", delay: 100, do: [{ kind: "cast", skill: ult }] };
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, t] } } } };
    const c2 = createContext(d, scenario([]));
    const s2 = apply(c2, init(c2), { operator: op, skill: L + "attack1" });
    const end = advance(c2, s2, 300);
    expect(end.casts.map((c) => [c.skill, c.frame])).toEqual([[L + "attack1", 0], [ult, 100]]);
    expect(end.sp).toBeCloseTo(Math.min(300, 200 + 300 * rate), 6);
  });

  it("overlapping stops cost only what the new one adds", () => {
    // Gilberta's ultimate (0–52) right after Laevatain's (0–61): during the overlap Gilberta is frozen already; Laevatain loses Gilberta's 52 frames.
    const { ctx, s: both } = runTo([{ operator: op, skill: L + "ultimate_skill" }, { operator: g, skill: "chr_0013_aglina_ultimate_skill", at: 0 }], 0, "overlaps");
    expect(both.slowdowns.map((x) => [x.start, x.scales.length, x.exempt])).toEqual([[0, 61, op], [0, 52, g]]);
    // SP regenerates through both (rules.ts SP).
    expect(advance(ctx, both, 30).sp).toBeCloseTo(both.sp + SP.perSecond, 6);
  });

  it("starts an ultimate once another's cinematic is over, 58 of its stop's 61 frames (engine assumption ultimate-in-stop)", () => {
    const two = [{ operator: op, skill: L + "ultimate_skill" }, { operator: g, skill: "chr_0013_aglina_ultimate_skill", at: 0 }];
    expect(runTo(two, 61).s.slowdowns.filter((x) => x.ultimate).map((x) => [x.start, x.exempt])).toEqual([[0, op], [58, g]]);
  });
});

describe("timeline: stagger and finishers", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const finisherSkill: KitSkill = {
    skillId: L + "power_attack",
    label: "Finisher",
    kind: "basic",
    hits: [{ id: "hit", label: "Finisher", scale: ["atk_scale"], count: 1, frames: [10], events: [], damageType: "basic", element: "fire" }],
  };
  // attack1 deals 300 stagger: Rhodagn's stagger HP is 280, so one hit staggers it for 10 s (attribute 21 × 31).
  const d: GameData = {
    ...data,
    kits: {
      ...data.kits,
      operators: {
        ...data.kits.operators,
        [op]: { ...kit, skills: [...kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, poise: 300 })) } : s)), finisherSkill] },
      },
    },
  };
  const at = (rotation: RotationAction[], frame: number) => {
    const ctx = createContext(d, scenario(rotation));
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return { ctx, s, end: advance(ctx, s, frame) };
  };

  it("enough stagger staggers the enemy for its stagger time; meanwhile hits take ×1.3", () => {
    const { end } = at([{ operator: op, skill: L + "attack1" }], 7);
    // PoiseRecTime 10 s, plus the 2 s recovery (engine assumption stagger-recovery, test 110), and the break's own hold
    // on the enemy's clock (break-hold, 14 frames); the data alone under `none` for both.
    expect(end.stagger).toEqual({ poise: 0, until: 6 + 300 + 60 + 14, finisherUsed: false });
    const dataOnly = createContext(d, { ...scenario([{ operator: op, skill: L + "attack1" }]), options: { ...scenario([]).options, assume: { "stagger-recovery": "none", "break-hold": "none" } } });
    expect(advance(dataOnly, apply(dataOnly, init(dataOnly), { operator: op, skill: L + "attack1" }), 7).stagger.until).toBe(6 + 300);
    const r = simulate(d, scenario([{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "attack2" }]));
    const a2 = r.hits.find((h) => h.skillId === L + "attack2");
    expect(a2?.modifiers.some((m) => m.source === "Staggered" && m.zone === "multiplicative" && m.value === 0.3)).toBe(true);
    // Counted once (round-two review: ×1.69 with the Stagger zone and the modifier both): the same hit unstaggered is ×1/1.3.
    const plain = simulate(data, scenario([{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "attack2" }])).hits.find((h) => h.skillId === L + "attack2");
    expect((a2?.exact ?? 0) / (plain?.exact ?? 1)).toBeCloseTo(1.3, 9);
  });

  it("the bar doesn't recover on its own; an enemy action `recover` refills it and ends a Stagger", () => {
    const sc = (extra: Partial<TimelineScenario>): TimelineScenario => ({ ...scenario([]), durationFrames: 900, ...extra });
    const run = (g: GameData, s: TimelineScenario, rotation: RotationAction[], frame: number) => {
      const ctx = createContext(g, s);
      let st = init(ctx);
      for (const a of rotation) st = apply(ctx, st, a);
      return advance(ctx, st, frame);
    };
    // The kit's own Final Strike leaves the bar below full, and 25 s later it still is.
    const chain = ["attack1", "attack2", "attack3", "attack4", "attack5"].map((k) => ({ operator: op, skill: L + k }));
    const low = run(data, sc({}), chain, 150).stagger.poise;
    expect(low).toBeLessThan(280);
    expect(run(data, sc({}), chain, 900).stagger.poise).toBe(low);
    expect(run(data, sc({ enemyActions: [{ kind: "recover", at: [200] }] }), chain, 201).stagger).toEqual({ poise: 280, until: null, finisherUsed: false });
    // Staggered from frame 6 (attack1 deals 300 here): a recover at 100 ends it, at 114 once the break's hold (14
    // frames on the enemy's clock, engine assumption break-hold) has held it.
    const s = run(d, sc({ enemyActions: [{ kind: "recover", at: [100] }] }), [{ operator: op, skill: L + "attack1" }], 115);
    expect(s.stagger).toEqual({ poise: 280, until: null, finisherUsed: false });
    expect(run(d, sc({ enemyActions: [{ kind: "recover", at: [100] }] }), [{ operator: op, skill: L + "attack1" }], 113).stagger.until).not.toBeNull();
  });

  it("a break holds every clock its 14 frames, the breaker's too (engine assumption break-hold), not inside an ultimate's stop", () => {
    // attack2's first hit (300 Stagger here) breaks the bar; its second, still to come on her clock, lands 14 frames
    // later than without, and the enemy's Stagger ends 16 frames later (its clock).
    const a2: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "attack2" ? { ...s, hits: s.hits.map((h) => ({ ...h, poise: 300 })) } : s)) } } } };
    const rotation = [{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "attack2" }];
    const frames = (assume: Record<string, string>) => simulate(a2, { ...scenario(rotation), options: { crit: "never", assume } }).hits.filter((h) => h.skillId === L + "attack2").map((h) => h.frame);
    const none = frames({ "break-hold": "none" });
    expect(none.length).toBe(2);
    expect(frames({})).toEqual([none[0], (none[1] as number) + 14]);
    expect(frames({ "break-hold": "12f" })).toEqual([none[0], (none[1] as number) + 12]);
    // Inside an ultimate's time stop: no hold (4d60 56.29 s, 9a80 34.94 s); under `16f-all` one all the same.
    const inStop = (assume: Record<string, string>) => {
      const ctx = createContext(d, { ...scenario([]), options: { crit: "never", assume } });
      const st: TimelineState = { ...init(ctx), slowdowns: [{ start: 0, scales: new Array<number>(60).fill(0), exempt: "chr_0013_aglina", ultimate: true, casts: 0 }] };
      return breakHold(ctx, st, 10) === st;
    };
    expect(inStop({})).toBe(true);
    expect(inStop({ "break-hold": "16f-all" })).toBe(false);
    // A replay holds only near a logged break (TimelineScenario.loggedBreaks), unless the replay placed the hold itself
    // (`placed`: a break the log stamped inside its hold, packages/logs holds.ts breakHoldStarts).
    const ctx = createContext(d, { ...scenario([]), loggedBreaks: [100] });
    const st = init(ctx);
    expect(breakHold(ctx, st, 50)).toBe(st);
    expect(breakHold(ctx, st, 50, true).slowdowns.at(-1)).toMatchObject({ start: 50, scales: new Array<number>(14).fill(0) });
    expect(breakHold(ctx, st, 98).slowdowns.length).toBe(st.slowdowns.length + 1);
  });

  it("every operator's ultimate is an ultimate's specification (5), Akekuri's too, whose file says 0 (skillData.ts ultimateSpecification)", () => {
    const ultimates = Object.values(data.kits.operators).flatMap((k) => k.skills.filter((s) => s.kind === "ultimate" && s.skillId.endsWith("_ultimate_skill")));
    expect(ultimates.length).toBeGreaterThan(30);
    for (const s of ultimates) expect(data.skills[s.skillId]?.timing?.specification, s.skillId).toBe(5);
  });

  it("a break inside a combo's slow-down: the lowest scale, the hold on top, or none (engine assumption break-hold-combo)", () => {
    // A teammate's combo slow-down at 0.01 over frames 0–19 holds the operator; the break at frame 10 holds 14 frames.
    const combo = { start: 0, scales: new Array<number>(20).fill(0.01), exempt: "someone", casts: 0 };
    const held = (assume: Record<string, string>) => {
      const ctx = createContext(d, { ...scenario([]), options: { crit: "never", assume } });
      const st: TimelineState = { ...init(ctx), slowdowns: [combo] };
      return breakHold(ctx, st, 10);
    };
    // `lowest`: where the combo holds at 0.01 the hold adds 0.01 a frame for the 10 frames they overlap.
    const lowest = held({ "break-hold-combo": "lowest" });
    expect(lowest.slowdowns.at(-1)).toMatchObject({ start: 10, scales: new Array<number>(14).fill(0) });
    expect(lowest.slowdowns[0]).toEqual(combo);
    // `added` (the default): the combo pauses through the hold, its rest 14 frames later.
    expect(held({})).toEqual(held({ "break-hold-combo": "added" }));
    expect(held({}).slowdowns).toEqual([
      { ...combo, scales: new Array<number>(10).fill(0.01) },
      { ...combo, start: 24, scales: new Array<number>(10).fill(0.01) },
      { start: 10, scales: new Array<number>(14).fill(0), exempt: "stagger-break", casts: 0 },
    ]);
    // `none`: no hold.
    const ctx = createContext(d, { ...scenario([]), options: { crit: "never", assume: { "break-hold-combo": "none" } } });
    const st: TimelineState = { ...init(ctx), slowdowns: [combo] };
    expect(breakHold(ctx, st, 10)).toBe(st);
    // Outside every slow-down the reading changes nothing.
    expect(breakHold(ctx, st, 30).slowdowns.at(-1)).toMatchObject({ start: 30, scales: new Array<number>(14).fill(0) });
  });

  it("a finisher needs a Staggered enemy, once per stagger, and is multiplied by its finisher multiplier with its SP", () => {
    const { ctx, s } = at([], 0);
    expect(earliestStart(ctx, s, { operator: op, skill: L + "power_attack" })).toHaveProperty("error");
    const { ctx: c2, s: s2 } = at([{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "power_attack", at: 40 }], 40);
    expect(s2.stagger.finisherUsed).toBe(true);
    expect(earliestStart(c2, s2, { operator: op, skill: L + "power_attack", at: 200 })).toHaveProperty("error");
    const end = advance(c2, s2, 60);
    const hit = landedHits(end).find((h) => h.skillId === L + "power_attack");
    expect(hit?.modifiers.find((m) => m.source === "Finisher")).toMatchObject({ zone: "multiplicative", value: 0.75 });
    // Rhodagn gives 100 SP for a finisher (breakingAttackedAtbObtain).
    expect(end.sp).toBeGreaterThanOrEqual(Math.min(SP.max, advance(c2, s2, 49).sp + 100) - 1e-9);
    expect(s2.scheduled.filter((h) => h.kind === "hit").find((h) => h.skillId === L + "power_attack")?.sp).toBe(100);
  });
});

describe("timeline: control statuses", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const d = (freezes: boolean): GameData => ({
    ...data,
    kits: {
      ...data.kits,
      operators: {
        ...data.kits.operators,
        [op]: { ...kit, triggers: [...kit.triggers, { id: "imm", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire" }, { kind: "control", status: "immobilization", seconds: 1, freezes }] }] }] },
      },
    },
  });
  const run = (g: GameData) => {
    const ctx = createContext(g, scenario([{ operator: op, skill: L + "attack1" }]));
    return advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "attack1" }), 5);
  };

  it("a control status is on the enemy for its duration; one that freezes stops the enemy's clock meanwhile", () => {
    const plain = run(d(false));
    expect(plain.enemy.controls).toEqual([{ status: "immobilization", appliedAt: 0, expiresAt: 30, operator: op }]);
    expect(plain.enemy.infliction?.expiresAt).toBe(600);
    // Frozen for 1 s: the Heat applied with it lasts 30 frames longer.
    expect(run(d(true)).enemy.infliction?.expiresAt).toBe(630);
  });

  it("an Arts Burst lands its element's delay after the infliction, on its operator's clock: a freeze doesn't hold it", () => {
    const burstAt = (freezes: boolean) => {
      const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, { id: "imm", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire" }, { kind: "infliction", element: "fire" }, { kind: "control", status: "immobilization", seconds: 1, freezes }] }] }] } } } };
      const ctx = createContext(g, scenario([{ operator: op, skill: L + "attack1" }]));
      const s = advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "attack1" }), 100);
      return s.reactions.filter((r) => r.kind === "burst").map((r) => r.frame);
    };
    // buff_common_fire_fire_triggered deals it at its first tick: 1 s.
    expect(data.constants.burstDelayFrames?.fire).toBe(30);
    expect(burstAt(false)).toEqual([30]);
    // Its buff doesn't run on time dilation (BuffData useTimeDilationDt false), and a freeze is one: others' time stops
    // and slow-downs hold it (tests/logcasts-landings.test.ts, dbaee23b801d), as they hold its operator.
    expect(burstAt(true)).toEqual([30]);
  });

  it("an Arts Burst on its way waits out its own operator's ultimate stop (engine assumption burst-stops, `all`; `others` the old)", () => {
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, { id: "two", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire" }, { kind: "infliction", element: "fire" }] }] }] } } } };
    const rotation: RotationAction[] = [{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "ultimate_skill", at: 0.2 }];
    const burstAt = (reading: string) => {
      const sc = scenario(rotation);
      const ctx = createContext(g, { ...sc, options: { ...sc.options, assume: { "burst-stops": reading } } });
      let s = init(ctx);
      for (const a of rotation) s = apply(ctx, s, a);
      s = advance(ctx, s, 300);
      return s.reactions.filter((r) => r.kind === "burst").map((r) => r.frame);
    };
    const stop = data.skills[L + "ultimate_skill"]?.timing?.slowdowns.find((d) => d.from === 0)?.scales.length ?? 0;
    expect(stop).toBeGreaterThan(30);
    expect(burstAt("others")).toEqual([30]);
    expect(burstAt("all")).toEqual([30 + stop]);
  });
});

describe("timeline: haste", () => {
  it("Haste (attribute 92) doesn't play a cast faster: its hits come at their frames (in-game test 19, the logs)", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const haste: KitBuff = { id: "haste", label: "haste", target: "self", duration: 10, modifiers: [{ attr: 92, value: 0.25 }] };
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, haste], triggers: [...kit.triggers, { id: "h", on: { event: "cast", kinds: ["battle"] }, by: "self", maxCount: 1, do: [{ kind: "buff", buff: "haste" }] }] } } },
    };
    const rot: RotationAction[] = [{ operator: op, skill: L + "normal_skill" }, { operator: op, skill: L + "attack1" }];
    const plain = simulate(data, scenario(rot));
    const fast = simulate(d, scenario(rot));
    // The battle skill was cast before the haste; attack1 after it still lands at its frame 6 (until 2026-11-16 the
    // engine played it at 1.25×: frame 5; the logs' steps under Si's 30% Haste are 0.995× as far apart).
    const delay = (r: typeof plain) => (r.hits.find((h) => h.skillId === L + "attack1")?.frame ?? NaN) - (r.casts[1]?.frame ?? NaN);
    expect(delay(plain)).toBe(6);
    expect(delay(fast)).toBe(6);
  });
});

describe("timeline: Link and fight start", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const skill = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });
  const comboThen = (next: RotationAction, d: GameData = data) => {
    const five = Array.from({ length: 5 }, () => skill("normal_skill"));
    const ctx = createContext(d, { ...scenario([]), durationFrames: 30 * 120 });
    let s = init(ctx);
    for (const a of five) s = apply(ctx, s, a);
    const combustion = advance(ctx, s, ctx.scenario.durationFrames).reactions.find((e) => e.kind === "reaction");
    s = apply(ctx, advance(ctx, s, combustion?.frame ?? 0), skill("combo_skill"));
    return { ctx, s: advance(ctx, apply(ctx, s, next), ctx.scenario.durationFrames) };
  };
  const kitL = data.kits.operators[op] as OperatorKit;
  // A combo that gives Link as Lifeng's and Camille's do (the data's ComboAction).
  const linking: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kitL, triggers: [...kitL.triggers, { id: "combo_link", on: { event: "cast", kinds: ["combo"] }, by: "self", do: [{ kind: "link" }] }] } } } };
  const linked = (s: TimelineState) => {
    const bs = s.casts.length - 1;
    const last = landedHits(s).filter((h) => h.skillId === L + "normal_skill" && h.frame >= (s.casts[bs]?.frame ?? Infinity));
    expect(last.length).toBeGreaterThan(0);
    return last.every((h) => h.modifiers.some((m) => m.source === "Link (1)" && m.zone === "multiplicative" && Math.abs(m.value - 0.3) < 1e-12));
  };

  it("a combo gives no Link by itself; a kit's `link` action gives a stack the next battle skill uses for its own hits (+30% at one stack)", () => {
    // Batch 4 (Lifeng G2, Camille G2): only ComboAction (Lifeng's and Camille's combos) and the combo-trigger buff give Link.
    expect(linked(comboThen(skill("normal_skill")).s)).toBe(false);
    const { s } = comboThen(skill("normal_skill"), linking);
    expect(linked(s)).toBe(true);
    expect(s.link).toEqual([]);
  });

  it("a fight-start trigger fires once at frame 0", () => {
    const aura: KitBuff = { id: "aura", label: "aura", target: "team", modifiers: [{ zone: "amp", value: 0.1 }] };
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, aura], triggers: [...kit.triggers, { id: "start", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "aura" }] }] } } } };
    const ctx = createContext(d, scenario([]));
    expect(init(ctx).buffs.map((b) => [b.id, b.appliedAt, b.expiresAt])).toEqual([["aura", 0, Infinity]]);
  });

  it("a layered buff given to one operator keeps its layers per recipient", () => {
    const g = "chr_0013_aglina";
    const base = { owner: op, target: "team" as const, appliedAt: 0, expiresAt: 100, modifiers: [], maxLayers: 2 };
    let buffs = withBuff([], { ...base, id: "x", recipients: [g] });
    buffs = withBuff(buffs, { ...base, id: "x", recipients: [op] });
    buffs = withBuff(buffs, { ...base, id: "x", recipients: [g], appliedAt: 1 });
    buffs = withBuff(buffs, { ...base, id: "x", recipients: [g], appliedAt: 2 });
    expect(buffs.map((b) => [b.recipients?.[0], b.appliedAt])).toEqual([[op, 0], [g, 1], [g, 2]]);
  });
});

describe("timeline: trigger filters, before-damage triggers and alternatives", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const counter = { id: "n", label: "count", max: 99 };
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k, stacks: [...kit.stacks, counter, ...(k.stacks ?? [])] } } } });
  const count = (t: Omit<KitTrigger, "id" | "by" | "do">): KitTrigger => ({ id: "count", by: "self", ...t, do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] });
  const run = (g: GameData, rotation: RotationAction[]) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    return advance(ctx, s, ctx.scenario.durationFrames);
  };
  const bs: RotationAction = { operator: op, skill: L + "normal_skill" };

  it("event filters: a hit's skills and decorations, a cast's finisher, a status event's causing kind, buff categories, heal kinds", () => {
    const hit = { type: "hit" as const, frame: 0, operator: op, skillId: L + "power_attack", kind: "basic" as const, element: "fire" as const, finalStrike: false, finisher: true, controlled: true };
    expect(eventMatches({ event: "hit", decorations: ["finalStrike", "finisher"] }, hit, op, {})).toBe(true);
    expect(eventMatches({ event: "hit", decorations: ["finalStrike"] }, hit, op, {})).toBe(false);
    expect(eventMatches({ event: "hit", skills: [L + "attack1"] }, hit, op, {})).toBe(false);
    const cast = { type: "cast" as const, frame: 0, operator: op, skillId: L + "power_attack", kind: "basic" as const, finisher: true, controlled: true };
    expect(eventMatches({ event: "cast", finisher: false }, cast, op, {})).toBe(false);
    expect(eventMatches({ event: "cast", finisher: true }, cast, op, {})).toBe(true);
    const lift = { type: "status" as const, frame: 0, operator: op, fromKind: "battle" as const, event: { kind: "physical" as const, frame: 0, operator: op, status: "lift" as const, level: 1, forced: false } };
    expect(eventMatches({ event: "physicalStatus", statuses: ["lift"], fromKinds: ["combo"] }, lift as never, op, {})).toBe(false);
    expect(eventMatches({ event: "physicalStatus", statuses: ["lift"], fromKinds: ["battle"] }, lift as never, op, {})).toBe(true);
    // A category trigger hears anyone's buffs (by `by`), a named-buff trigger only the owner's own.
    const amp = { type: "buffApplied" as const, frame: 0, operator: "chr_0013_aglina", buff: "x", categories: ["amp" as const] };
    expect(eventMatches({ event: "buffApplied", categories: ["susceptibility", "amp"] }, amp, op, {})).toBe(true);
    expect(causeMatches("teammate", amp, op, { event: "buffApplied", categories: ["amp"] })).toBe(true);
    expect(causeMatches("self", amp, op, { event: "buffApplied", categories: ["amp"] })).toBe(false);
    expect(eventMatches({ event: "buffApplied", buff: "x" }, amp, op, {})).toBe(false);
    const heal = { type: "heal" as const, frame: 0, operator: op, target: op, kind: "none" as const };
    expect(eventMatches({ event: "heal", kinds: ["battle", "combo", "ultimate"] }, heal, op, {})).toBe(false);
  });

  it("maxPerCast limits a trigger per cast, not per fight", () => {
    const every = run(withKit({ triggers: [...kit.triggers, count({ on: { event: "hit", skills: [L + "normal_skill"] } })] }), [bs, bs]);
    const once = run(withKit({ triggers: [...kit.triggers, count({ on: { event: "hit", skills: [L + "normal_skill"] }, maxPerCast: 1 })] }), [bs, bs]);
    const landed = landedHits(every).filter((h) => h.skillId === L + "normal_skill").length;
    expect(landed).toBeGreaterThan(2);
    expect(every.stacks[op]?.n).toBe(landed);
    expect(once.stacks[op]?.n).toBe(2);
  });

  it("a beforeDamage trigger on a hit's own status event buffs that hit already", () => {
    const amp: KitBuff = { id: "amp", label: "amp", target: "self", duration: 10, modifiers: [{ zone: "amp", value: 0.5 }] };
    const trigger = (beforeDamage: boolean): KitTrigger => ({ id: "amp", on: { event: "inflictionApplied" }, by: "self", maxCount: 1, ...(beforeDamage ? { beforeDamage } : {}), do: [{ kind: "buff", buff: "amp" }] });
    // attack1's hit inflicts Heat.
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, applies: [{ kind: "infliction" as const, element: "fire" as const }] })) } : s));
    const first = (beforeDamage: boolean) => landedHits(run(withKit({ skills, buffs: [...kit.buffs, amp], triggers: [...kit.triggers, trigger(beforeDamage)] }), [{ operator: op, skill: L + "attack1" }])).find((h) => h.skillId === L + "attack1");
    const ampOf = (h: ReturnType<typeof first>) => h?.modifiers.some((m) => m.zone === "amp" && m.value === 0.5);
    expect(ampOf(first(false))).toBe(false);
    expect(ampOf(first(true))).toBe(true);
  });

  it("alternatives sharing a branch are judged together: one's effects don't enable the other", () => {
    const a1 = kit.skills.find((s) => s.skillId === L + "attack1") as KitSkill;
    const h = a1.hits[0] as KitHit;
    const hits = (branch?: string): KitHit[] => [
      { ...h, id: "a", if: { not: { enemyInfliction: "fire" } }, applies: [{ kind: "infliction", element: "fire" }], ...(branch ? { branch } : {}) },
      { ...h, id: "b", if: { enemyInfliction: "fire" }, ...(branch ? { branch } : {}) },
    ];
    const landed = (branch?: string) => landedHits(run(withKit({ skills: kit.skills.map((s) => (s === a1 ? { ...s, hits: hits(branch) } : s)) }), [{ operator: op, skill: L + "attack1" }])).filter((x) => x.skillId === L + "attack1").map((x) => x.hitId);
    expect(landed()).toEqual(["a", "b"]);
    expect(landed("x")).toEqual(["a"]);
  });

  it("a cooldown change by a fraction is of the skill's full cooldown", () => {
    const ult: RotationAction = { operator: op, skill: L + "ultimate_skill" };
    const cut: KitTrigger = { id: "cut", on: { event: "cast", kinds: ["ultimate"] }, by: "self", do: [{ kind: "cooldown", who: "self", skills: "ultimate", fraction: -0.5 }] };
    const ctx0 = createContext(data, scenario([ult]));
    const plain = apply(ctx0, init(ctx0), ult);
    const ctx1 = createContext(withKit({ triggers: [...kit.triggers, cut] }), scenario([ult]));
    const halved = apply(ctx1, init(ctx1), ult);
    const full = (plain.readyAt[L + "ultimate_skill"] ?? 0) - (plain.casts[0]?.frame ?? 0);
    expect(full).toBeGreaterThan(0);
    expect((halved.readyAt[L + "ultimate_skill"] ?? 0) - (halved.casts[0]?.frame ?? 0)).toBe(full - Math.round(full / 2));
  });

  it("an unlearned talent's values are 0 and talentAtLeast reads the build's talent level", () => {
    const unlearned: Build = { ...build, talents: [0, 2] };
    expect(skillValue(data, computeStats(data, unlearned), unlearned, "buff_chr_0016_laevat_passive", "ignore_fire_resist")).toBe(0);
    expect(skillValue(data, computeStats(data, build), build, "buff_chr_0016_laevat_passive", "ignore_fire_resist")).toBeLessThan(0);
    const ec = (b: Build) => evalContext(data, b, computeStats(data, b), "");
    expect(test({ talentAtLeast: [0, 1] }, ec(unlearned))).toBe(false);
    expect(test({ talentAtLeast: [0, 3] }, ec(build))).toBe(true);
    const { talents: _talents, ...untalented } = build;
    expect(test({ talentAtLeast: [0, 3] }, ec(untalented))).toBe(true);
  });

  it("a hit's scaleValue multiplies its scale", () => {
    const a1 = kit.skills.find((s) => s.skillId === L + "attack1") as KitSkill;
    const g = withKit({ skills: kit.skills.map((s) => (s === a1 ? { ...s, hits: s.hits.map((x) => ({ ...x, scaleValue: { sum: [1, 1] } })) } : s)) });
    const dmg = (d: GameData) => landedHits(run(d, [{ operator: op, skill: L + "attack1" }])).find((x) => x.skillId === L + "attack1")?.exact ?? NaN;
    expect(dmg(g)).toBeCloseTo(2 * dmg(data), 6);
  });
});

describe("timeline: what ends with a cast, cast blocks, mid-air, control immunity", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k } } } });
  const a = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });
  const run = (g: GameData, rotation: RotationAction[], frames = 30 * 60) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };
  const mark: KitBuff = { id: "mark", label: "mark", target: "self", duration: 20, modifiers: [] };

  it("a delayed cast trigger's actions are dropped when the cast is cut short, unless detached", () => {
    const later = (detached: boolean): KitTrigger => ({ id: "later", on: { event: "cast", skills: [L + "attack1"] }, by: "self", delay: 8, ...(detached ? { detached } : {}), do: [{ kind: "buff", buff: "mark" }] });
    const marked = (detached: boolean, rotation: RotationAction[]) => run(withKit({ buffs: [...kit.buffs, mark], triggers: [...kit.triggers, later(detached)] }), rotation, 40).buffs.some((b) => b.id === "mark");
    expect(marked(false, [a("attack1")])).toBe(true);
    // The battle skill at frame 5 cuts attack1 short (it outranks a basic attack).
    expect(marked(false, [a("attack1"), a("normal_skill", 5)])).toBe(false);
    expect(marked(true, [a("attack1"), a("normal_skill", 5)])).toBe(true);
  });

  it("cancelHits drops a trigger's hits on their way", () => {
    const a1 = (kit.skills.find((s) => s.skillId === L + "attack1") as KitSkill).hits[0] as KitHit;
    const volley: KitTrigger = { id: "volley", on: { event: "cast", skills: [L + "attack1"] }, by: "self", skill: L + "attack1", do: [{ kind: "hits", hits: [{ ...a1, id: "v", damageType: "basic", frames: [30], detached: true }] }] };
    const stop: KitTrigger = { id: "stop", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "cancelHits", trigger: "volley" }] };
    const volleys = (triggers: KitTrigger[]) => landedHits(run(withKit({ triggers: [...kit.triggers, ...triggers] }), [a("attack1"), a("normal_skill", 12)], 60)).filter((h) => h.hitId === "v").length;
    expect(volleys([volley])).toBe(1);
    expect(volleys([volley, stop])).toBe(0);
  });

  it("a buff that ends with its cast ends at the skill's end or the next cast; a buffEnded trigger reads the time it had left", () => {
    const pause: KitBuff = { id: "pause", label: "pause", target: "self", duration: 10, endsWithCast: true, modifiers: [] };
    const start: KitTrigger = { id: "start", on: { event: "cast", skills: [L + "normal_skill"] }, by: "self", do: [{ kind: "buff", buff: "pause" }] };
    const g = withKit({ stacks: [...kit.stacks, { id: "left", label: "left", max: 9999 }], buffs: [...kit.buffs, pause], triggers: [...kit.triggers, start, { id: "ended", on: { event: "buffEnded", buff: "pause" }, by: "self", do: [{ kind: "gain", gains: [{ stack: "left", amount: { product: [{ eventRemaining: true }, 30] } }] }] }] });
    const duration = data.skills[L + "normal_skill"]?.timing?.durationFrames ?? NaN;
    const ctx = createContext(g, scenario([]));
    const s = apply(ctx, init(ctx), a("normal_skill"));
    expect(s.buffs.find((b) => b.id === "pause")?.expiresAt).toBe((s.casts[0]?.frame ?? NaN) + duration);
    // The plain path jumps 37 → 215: the skill, and the buff, end 178 frames sooner.
    const end = duration - (215 - 37);
    expect(advance(ctx, s, 38).buffs.find((b) => b.id === "pause")?.expiresAt).toBe((s.casts[0]?.frame ?? NaN) + end);
    // Cut short by her ultimate (it outranks the battle skill): it ends there, with the rest of the skill left.
    const after = apply(ctx, s, a("ultimate_skill", 40));
    const at = after.casts[1]?.frame ?? NaN;
    expect(at).toBeLessThan(end);
    const cut = advance(ctx, after, at + 1);
    expect(cut.buffs.some((b) => b.id === "pause")).toBe(false);
    // What it had left counts the frames the jump took from it: the rest of the skill's own 282.
    expect(cut.stacks[op]?.left).toBeCloseTo(duration - at, 6);
    // Run out: nothing left but the skipped frames.
    expect(advance(ctx, s, duration + 5).stacks[op]?.left ?? 0).toBeCloseTo(215 - 37, 6);
  });

  it("a cantCastSkill channel holds the operator's casts, even ones that outrank its skill", () => {
    const gb = JSON.parse(readFileSync(new URL("../examples/gilberta-usp02.json", import.meta.url), "utf8")) as Build;
    const G = "chr_0013_aglina_";
    const channel = data.skills[G + "normal_skill"]?.timing?.channels.find((c) => c.cantCastSkill);
    expect(channel).toMatchObject({ from: 0, to: 111 });
    const ctx = createContext(data, { ...scenario([]), team: [gb], startEnergy: { [gb.operator]: "full" } });
    const s = apply(ctx, init(ctx), { operator: gb.operator, skill: G + "normal_skill" });
    expect(earliestStart(ctx, s, { operator: gb.operator, skill: G + "ultimate_skill", at: 10 })).toEqual({ frame: (s.casts[0]?.frame ?? NaN) + 111 });
  });

  it("a finisher's disable-cast frames hold its operator's other casts, not her ultimate, which cuts the finisher (engine assumption finisher-ultimate)", () => {
    const P = L + "power_attack";
    expect(data.skills[P]?.timing?.channels.find((c) => c.finisher)).toMatchObject({ from: 0, to: 42, cantCastSkill: true });
    const run = (reading?: string) => {
      const ctx = createContext(data, { ...scenario([]), ...(reading ? { options: { crit: "never", assume: { "finisher-ultimate": reading } } } : {}) });
      const s = replayCast(ctx, init(ctx), op, P, 0);
      const ult = earliestStart(ctx, s, { operator: op, skill: L + "ultimate_skill", at: 10 });
      const battle = earliestStart(ctx, s, { operator: op, skill: L + "normal_skill", at: 10 });
      // The ultimate replayed at frame 10: the finisher's hit_2 (frame 42) lands only if the finisher can't be cut there.
      const finisherHits = landedHits(advance(ctx, replayCast(ctx, s, op, L + "ultimate_skill", 10), 400)).filter((h) => h.skillId === P).map((h) => h.hitId);
      return { ult, battle, finisherHits };
    };
    expect(run()).toEqual({ ult: { frame: 10 }, battle: { frame: 42 }, finisherHits: ["hit"] });
    expect(run("held")).toEqual({ ult: { frame: 42 }, battle: { frame: 42 }, finisherHits: ["hit", "hit_2"] });
  });

  it("a dive starts with a jump (tests/batch4-dive.test.ts); control statuses don't freeze a control-immune enemy", () => {
    const dive = kit.skills.find((s) => data.skills[s.skillId]?.timing?.specification === 6);
    if (dive) {
      const ctx = createContext(data, scenario([]));
      expect(earliestStart(ctx, init(ctx), { operator: op, skill: dive.skillId })).toEqual({ frame: 0 });
    }
    const imm: KitTrigger = { id: "imm", on: { event: "cast", kinds: ["basic"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire" }, { kind: "control", status: "immobilization", seconds: 1, freezes: true }] }] };
    const g = withKit({ triggers: [...kit.triggers, imm] });
    const heat = (controlImmune: boolean | undefined, enemy = "eny_0051_rodin") => {
      const ctx = createContext(g, { ...scenario([a("attack1")]), target: { enemy, level: 90, ...(controlImmune !== undefined ? { controlImmune } : {}) } });
      return advance(ctx, apply(ctx, init(ctx), a("attack1")), 5).enemy.infliction?.expiresAt;
    };
    expect(heat(false)).toBe(630);
    expect(heat(true)).toBe(600);
    // Unsaid, an enemy freezes, a Boss too (in-game test 104: most bosses do; Rhodagn is rank 2), unless the data
    // lists it as control-immune (packages/data/src/enemyFacts.ts: eny_0134, where Si's freeze holding Arcane's
    // debuffs halves Arcane's plain matches in 4a64e58e75ad).
    expect(data.enemies["eny_0051_rodin"]?.rank).toBe(2);
    expect(heat(undefined)).toBe(630);
    expect(data.enemies["eny_0134_jsspsi"]?.controlImmune).toBe(true);
    expect(heat(undefined, "eny_0134_jsspsi")).toBe(600);
  });

  it("a combo's cast event carries its window's count", () => {
    const counted: KitTrigger = { id: "c", on: { event: "cast", kinds: ["combo"] }, by: "self", do: [{ kind: "gain", gains: [{ stack: "n", amount: { eventCount: true } }] }] };
    const g = withKit({ stacks: [...kit.stacks, { id: "n", label: "n", max: 99 }], triggers: [...kit.triggers, counted] });
    const ctx = createContext(g, { ...scenario([]), durationFrames: 30 * 120 });
    let s = init(ctx);
    for (let i = 0; i < 5; i++) s = apply(ctx, s, a("normal_skill"));
    const combustion = advance(ctx, s, ctx.scenario.durationFrames).reactions.find((e) => e.kind === "reaction");
    s = advance(ctx, s, combustion?.frame ?? 0);
    const window = s.comboWindow[op]?.count;
    expect(window).toBeGreaterThanOrEqual(1);
    expect(apply(ctx, s, a("combo_skill")).stacks[op]?.n).toBe(window);
  });
});

describe("timeline: recording buffs and Fixed DMG; talent values", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const a = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });

  it("a recording buff records rate × every hit on its target, from the hit that applies it; its end deals the total as Fixed DMG", () => {
    const record: KitBuff = { id: "record", label: "record", target: "enemy", duration: 30, records: { rate: 0.5 }, modifiers: [] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, buffs: [{ buff: "record", beforeDamage: true }] })) } : s));
    const burst: KitTrigger = {
      id: "burst", on: { event: "buffEnded", buff: "record" }, by: "self", delay: 13,
      do: [{ kind: "hits", hits: [{ id: "burst", label: "burst", scale: [], count: 1, frames: [0], events: [], damageType: "battle", element: "cryst", fixedDamage: { eventRecorded: true }, detached: true }] }],
    };
    const end: KitTrigger = { id: "end", on: { event: "cast", kinds: ["battle"] }, by: "self", do: [{ kind: "endBuff", buff: "record" }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills, buffs: [...kit.buffs, record], triggers: [...kit.triggers, burst, end] } } } };
    const rotation = [a("attack1"), a("attack2"), a("attack3"), a("normal_skill")];
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    // Hits up to the battle skill's cast frame land before it ends the record.
    const endFrame = s.casts[3]?.frame ?? NaN;
    const end2 = advance(ctx, s, ctx.scenario.durationFrames);
    const fixed = landedHits(end2).filter((h) => h.hitId === "burst" && h.skillId === `${op}.burst`);
    expect(fixed.length).toBe(1);
    const recorded = landedHits(end2).filter((h) => !h.fixed && h.frame >= (s.casts[0]?.frame ?? 0) && h.frame <= endFrame).reduce((t, h) => t + h.exact, 0);
    expect(recorded).toBeGreaterThan(0);
    expect(fixed[0]?.exact).toBeCloseTo(0.5 * recorded, 6);
    expect(fixed[0]?.frame).toBe(endFrame + 13);
    expect(fixed[0]?.modifiers).toEqual([]);
  });

  it("a talent value reads the talent's buff at the build's level, 0 while unlearned", () => {
    const ec = (b: Build) => evalContext(data, b, computeStats(data, b), "");
    const v = { talent: 0, key: "ignore_fire_resist" } as const;
    expect(evaluate(v, ec(build))).toBe(skillValue(data, computeStats(data, build), build, "buff_chr_0016_laevat_passive", "ignore_fire_resist"));
    expect(evaluate(v, ec({ ...build, talents: [0, 2] }))).toBe(0);
  });
});

describe("timeline: ending an action; reaction hit filter", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  it("endAction ends the owner's skill: the rest of its hits are dropped and it may act at once", () => {
    const stop: KitTrigger = { id: "stop", on: { event: "cast", kinds: ["battle"] }, by: "self", delay: 10, do: [{ kind: "endAction" }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, stop] } } } };
    const ctx = createContext(g, scenario([]));
    const s = advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 10);
    expect(s.acting[op]).toBeUndefined();
    expect(s.scheduled.some((h) => h.kind === "hit" && h.skillId === L + "normal_skill" && !h.detached)).toBe(false);
    expect(earliestStart(ctx, s, { operator: op, skill: L + "attack1" })).toEqual({ frame: 10 });
    // The gate sees the end coming: from the cast itself, the next action may start when it's due.
    const cast = apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" });
    expect(earliestStart(ctx, cast, { operator: op, skill: L + "attack1" })).toEqual({ frame: 10 });
    expect(apply(ctx, cast, { operator: op, skill: L + "attack1" }).casts.at(-1)?.frame).toBe(10);
    const plain = createContext(data, scenario([]));
    expect((earliestStart(plain, apply(plain, init(plain), { operator: op, skill: L + "normal_skill" }), { operator: op, skill: L + "attack1" }) as { frame: number }).frame).toBeGreaterThan(10);
  });

  it("hit triggers can take only hits computed as reactions, or only others", () => {
    const hit = { type: "hit" as const, frame: 0, operator: op, skillId: "x", kind: "basic" as const, element: "natural" as const, finalStrike: false, finisher: false, controlled: true, reaction: true };
    expect(eventMatches({ event: "hit", reaction: false }, hit, op, {})).toBe(false);
    expect(eventMatches({ event: "hit", reaction: false }, { ...hit, reaction: false }, op, {})).toBe(true);
    expect(eventMatches({ event: "hit", reaction: true }, hit, op, {})).toBe(true);
  });
});

describe("kit buffs in static checks", () => {
  it("kitBuffModifiers gives a kit buff's modifiers with layers, valued by the skill that applies it", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const amp: KitBuff = { id: "amp", label: "amp", target: "self", duration: 10, maxStacks: 3, modifiers: [{ zone: "amp", value: 0.2 }] };
    const t: KitTrigger = { id: "amp", on: { event: "cast", kinds: ["battle"] }, by: "self", skill: L + "normal_skill", do: [{ kind: "buff", buff: "amp" }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, amp], triggers: [...kit.triggers, t] } } } };
    const panel = computeStats(g, build);
    expect(kitBuffModifiers(g, build, panel, "amp", 2).map((m) => [m.zone, m.value])).toEqual([["amp", 0.2], ["amp", 0.2]]);
    expect(kitBuffModifiers(g, build, panel, "amp", 5)).toHaveLength(3);
    expect(() => kitBuffModifiers(g, build, panel, "nope")).toThrow(EngineError);
  });
});

describe("timeline: delays under Haste, freezes with before-damage triggers", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  it("a delayed cast trigger keeps its delay under Haste (which doesn't speed casts: in-game test 19)", () => {
    const haste: KitBuff = { id: "haste", label: "haste", target: "self", duration: 10, modifiers: [{ attr: 92, value: 0.25 }] };
    const mark: KitBuff = { id: "mark", label: "mark", target: "self", duration: 10, modifiers: [] };
    const triggers: KitTrigger[] = [
      { id: "h", on: { event: "cast", kinds: ["battle"] }, by: "self", maxCount: 1, do: [{ kind: "buff", buff: "haste" }] },
      { id: "m", on: { event: "cast", skills: [L + "attack1"] }, by: "self", delay: 10, do: [{ kind: "buff", buff: "mark" }] },
    ];
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, haste, mark], triggers: [...kit.triggers, ...triggers] } } } };
    const ctx = createContext(g, scenario([]));
    let s = apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" });
    s = apply(ctx, s, { operator: op, skill: L + "attack1" });
    const at = s.casts[1]?.frame ?? NaN;
    expect(s.scheduled.filter((x) => x.kind === "action").find((x) => x.trigger === "m")?.frame).toBe(at + 10);
  });

  it("a freeze from a hit's control status still freezes the buffs that hit applies when a kit has before-damage triggers", () => {
    const debuff: KitBuff = { id: "debuff", label: "debuff", target: "enemy", duration: 5, modifiers: [] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, applies: [{ kind: "control" as const, status: "immobilization", seconds: 1, freezes: true }], buffs: [{ buff: "debuff", beforeDamage: true }] })) } : s));
    const expiry = (extra: KitTrigger[]) => {
      const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills, buffs: [...kit.buffs, debuff], triggers: [...kit.triggers, ...extra] } } } };
      const ctx = createContext(g, scenario([]));
      return advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "attack1" }), 10).buffs.find((b) => b.id === "debuff")?.expiresAt;
    };
    const plain = expiry([]);
    expect(plain).toBe(6 + 150 + 30);
    expect(expiry([{ id: "bd", on: { event: "control" }, by: "self", beforeDamage: true, do: [] }])).toBe(plain);
  });

  it("a freeze holds every debuff on the enemy; on a control-immune one only the freezing operator's (clock.ts freezeEnemy)", () => {
    const debuff: KitBuff = { id: "debuff", label: "debuff", target: "enemy", duration: 5, modifiers: [] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, applies: [{ kind: "control" as const, status: "immobilization", seconds: 1, freezes: true }], buffs: [{ buff: "debuff" }] })) } : s));
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills, buffs: [...kit.buffs, debuff] } } } };
    // Another operator's debuff, already on the enemy (b6aa15281db4: Xaihi's cryo_fragility under Si's freeze).
    const other = { id: "other", owner: "someone_else", target: "enemy" as const, appliedAt: 0, expiresAt: 300, modifiers: [] };
    const ends = (controlImmune: boolean) => {
      const ctx = createContext(g, { ...scenario([]), target: { enemy: "eny_0051_rodin", level: 90, controlImmune } });
      const s = advance(ctx, apply(ctx, { ...init(ctx), buffs: [other] }, { operator: op, skill: L + "attack1" }), 10);
      return [s.buffs.find((b) => b.id === "debuff")?.expiresAt, s.buffs.find((b) => b.id === "other")?.expiresAt];
    };
    expect(ends(false)).toEqual([6 + 150 + 30, 330]);
    // 4a64e58e75ad (eny_0134, control-immune): Si's freeze holding Arcane's will_atk too halves Arcane's plain matches.
    expect(ends(true)).toEqual([6 + 150 + 30, 300]);
  });
});

describe("timeline: pass-3 gaps (set cooldowns, heal kinds, follow-ups, buffs before damage, casts beside)", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const counter = { id: "n", label: "n", max: 99 };
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k, stacks: [...kit.stacks, counter] } } } });
  const count = (on: KitTrigger["on"]): KitTrigger => ({ id: "count", on, by: "self", do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] });
  const a = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });
  const run = (g: GameData, rotation: RotationAction[], frames = 120) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };

  it("a cooldown can be set whether one runs or not", () => {
    const lock: KitTrigger = { id: "lock", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "cooldown", who: "self", skills: "battle", set: 3 }] };
    const s = run(withKit({ triggers: [...kit.triggers, lock] }), [a("attack1")], 1);
    expect(s.readyAt[L + "normal_skill"]).toBe(90);
  });

  it("a trigger's heal carries its heal kind; casts tell follow-ups from the player's", () => {
    const heal: KitTrigger = { id: "heal", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "heal", target: "self", healKind: "battle" }] };
    expect(run(withKit({ triggers: [...kit.triggers, heal, count({ event: "heal", kinds: ["battle"] })] }), [a("attack1")]).stacks[op]?.n).toBe(1);
    const follow: KitTrigger = { id: "follow", on: { event: "cast", skills: [L + "attack1"] }, by: "self", delay: 5, do: [{ kind: "cast", skill: L + "attack1" }], maxCount: 1 };
    expect(run(withKit({ triggers: [...kit.triggers, follow, count({ event: "cast", followUp: true })] }), [a("attack1")]).stacks[op]?.n).toBe(1);
    expect(run(withKit({ triggers: [...kit.triggers, follow, count({ event: "cast", followUp: false })] }), [a("attack1")]).stacks[op]?.n).toBe(1);
  });

  it("a buff applied before a hit's damage runs its buffApplied triggers before it; buff categories filter by the source's kind", () => {
    const mark: KitBuff = { id: "mark", label: "mark", target: "enemy", duration: 5, modifiers: [{ zone: "susceptibility", value: 0.1 }] };
    const amp: KitBuff = { id: "amp", label: "amp", target: "self", duration: 5, modifiers: [{ zone: "amp", value: 0.5 }] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, buffs: [{ buff: "mark", beforeDamage: true }] })) } : s));
    const onMark = (on: KitTrigger["on"]): KitTrigger => ({ id: "on_mark", on, by: "self", do: [{ kind: "buff", buff: "amp" }] });
    const ampOn = (t: KitTrigger) => landedHits(run(withKit({ skills, buffs: [...kit.buffs, mark, amp], triggers: [...kit.triggers, t] }), [a("attack1")])).find((h) => h.skillId === L + "attack1")?.modifiers.some((m) => m.zone === "amp" && m.value === 0.5);
    expect(ampOn(onMark({ event: "buffApplied", buff: "mark" }))).toBe(true);
    expect(ampOn(onMark({ event: "buffApplied", categories: ["susceptibility"], fromKinds: ["basic"] }))).toBe(true);
    expect(ampOn(onMark({ event: "buffApplied", categories: ["susceptibility"], fromKinds: ["combo"] }))).toBe(false);
  });

  it("a skill cast beside the current action leaves it running: its hits, its lock", () => {
    const ultBeside = (beside: boolean) => withKit({ skills: kit.skills.map((s) => (s.skillId === L + "ultimate_skill" && beside ? { ...s, beside: { potentialAtLeast: 0 } } : s)) });
    // With 4 Melting Flame the battle skill has its own (not detached) extra hit at 104; the Magma Fragment's hits are detached and land either way.
    const left = (beside: boolean) => {
      const ctx = createContext(ultBeside(beside), { ...scenario([]), startStacks: { [op]: { melting_flame: 4 } } });
      const s = apply(ctx, apply(ctx, init(ctx), a("normal_skill")), a("ultimate_skill", 10));
      return { acting: s.acting[op]?.skill, battleHits: s.scheduled.filter((h) => h.kind === "hit" && h.skillId === L + "normal_skill" && !h.detached).length };
    };
    expect(left(false)).toMatchObject({ acting: L + "ultimate_skill" });
    const kept = left(true);
    expect(kept.acting).toBe(L + "normal_skill");
    expect(kept.battleHits).toBeGreaterThan(left(false).battleHits);
  });
});

describe("timeline: team energy at a skill's frames", () => {
  it("is dropped when the skill is cut short before it", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, teamEnergy: [{ frame: 50, ratio: 1 }] } : s)) } } } };
    const ctx = createContext(g, scenario([]));
    const s = apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" });
    expect(s.scheduled.filter((x) => x.kind === "energy").length).toBe(1);
    expect(apply(ctx, s, { operator: op, skill: L + "ultimate_skill", at: 10 }).scheduled.filter((x) => x.kind === "energy").length).toBe(0);
    // A detached part (from an entity the skill left) stays.
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((x) => (x.skillId === L + "normal_skill" ? { ...x, teamEnergy: [{ frame: 50, ratio: 1, detached: true }] } : x)) } } } };
    const dctx = createContext(d, scenario([]));
    const ds = apply(dctx, init(dctx), { operator: op, skill: L + "normal_skill" });
    expect(apply(dctx, ds, { operator: op, skill: L + "ultimate_skill", at: 10 }).scheduled.filter((x) => x.kind === "energy").length).toBe(1);
  });

  it("comes in parts, each its ratio of the whole; a part whose condition fails at its frame gives nothing", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const mark: KitBuff = { id: "mark", label: "mark", target: "self", modifiers: [] };
    const energyWith = (parts: NonNullable<KitSkill["teamEnergy"]>, marked: boolean) => {
      const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, mark], triggers: [...kit.triggers, ...(marked ? [{ id: "mark", on: { event: "fightStart" as const }, by: "self" as const, do: [{ kind: "buff" as const, buff: "mark" }] }] : [])], skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, teamEnergy: parts } : s)) } } } };
      const ctx = createContext(g, { ...scenario([]), startEnergy: { [op]: 0 } });
      return advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 100).energy[op] ?? 0;
    };
    // The second part before the plain battle skill's jump at 37 (frames 38–214 are skipped).
    const halves = [{ frame: 0, ratio: 0.5 }, { frame: 30, ratio: 0.5, if: { buffActive: "mark" } }];
    const whole = energyWith([{ frame: 0, ratio: 1 }], false);
    const none = energyWith([{ frame: 0, ratio: 1e-9 }], false);
    expect(energyWith(halves, true)).toBeCloseTo(whole, 6);
    expect(whole - none).toBeGreaterThan(0);
    expect(whole - energyWith(halves, false)).toBeCloseTo((whole - none) / 2, 6);
  });
});

describe("Laevatain's kit: Twilight, its pauses and cooldown; Scorching Heart; absorption", () => {
  const a = (s: string, at?: number): RotationAction => ({ operator: op, skill: L + s, ...(at !== undefined ? { at } : {}) });
  const run = (rotation: RotationAction[], frame: number, extra: Partial<TimelineScenario> = {}) => {
    const ctx = createContext(data, { ...scenario(rotation), durationFrames: 30 * 200, ...extra });
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frame);
  };
  const until = (s: ReturnType<typeof run>, id: string) => s.buffs.find((b) => b.id === id)?.expiresAt;

  it("Twilight lasts 15 s, show_weapon 16 s, after her ultimate's time stop; an enhanced battle skill pauses both while it runs (frames 0–115 less what its jumps skip), given back when it's cut short", () => {
    // Created at the ultimate's frame 0, both are held by its 61-frame time stop (engine assumption buff-in-stop).
    const ult = run([a("ultimate_skill")], 30 * 3);
    expect([until(ult, "twilight"), until(ult, "show_weapon")]).toEqual([450 + 61, 480 + 61]);
    // Plain, it jumps 39 → 196: the pause lasts 39 frames.
    const one = run([a("ultimate_skill"), a("normal_skill_during_ult")], 30 * 6);
    expect([until(one, "twilight"), until(one, "show_weapon")]).toEqual([450 + 61 + 39, 480 + 61 + 39]);
    // Empowered (4 Melting Flame), it jumps 24 → 75, then 195 → 270: 24 + 40 = 64.
    const empowered = run([a("ultimate_skill"), a("normal_skill_during_ult")], 30 * 6, { startStacks: { [op]: { melting_flame: 4 } } });
    expect([until(empowered, "twilight"), until(empowered, "show_weapon")]).toEqual([450 + 61 + 64, 480 + 61 + 64]);
    // A second one in the first's window (its frame 33) ends the first pause after 33 frames.
    const two = run([a("ultimate_skill"), a("normal_skill_during_ult"), a("normal_skill_during_ult")], 30 * 6);
    expect((two.casts[2]?.frame ?? NaN) - (two.casts[1]?.frame ?? NaN)).toBe(33);
    expect([until(two, "twilight"), until(two, "show_weapon")]).toEqual([450 + 61 + 33 + 39, 480 + 61 + 33 + 39]);
  });

  it("her ultimate's 10 s cooldown starts when show_weapon ends (SetSkillCdAtOnce)", () => {
    expect(run([a("ultimate_skill")], 30 * 19).readyAt[L + "ultimate_skill"]).toBe(480 + 61 + 300);
  });

  it("Scorching Heart starts on reaching 4 Melting Flame, not again on a gain capped at 4", () => {
    const four = Array.from({ length: 4 }, () => a("normal_skill"));
    const s4 = run(four, 30 * 40);
    const reached = (s4.casts[3]?.frame ?? NaN) + 22;
    expect(s4.buffs.find((b) => b.id === "scorching_heart")).toMatchObject({ appliedAt: reached, expiresAt: reached + 600 });
    // The fifth (empowered) cast after it ran out: its explosion's +1 at 4 doesn't restart it; its extra hit consumes all 4.
    const s5 = run([...four, a("normal_skill", 30 * 60)], 30 * 70);
    expect(s5.buffs.some((b) => b.id === "scorching_heart")).toBe(false);
    expect(s5.stacks[op]?.["melting_flame"]).toBe(0);
  });

  it("a Final Strike absorbs Heat only while she has fewer than 4 Melting Flame", () => {
    const chain4 = ["ultimate_skill", "ult_attack1", "ult_attack2", "ult_attack3", "ult_attack4"].map((s) => a(s));
    const at3 = run(chain4, 30 * 8, { startStacks: { [op]: { melting_flame: 3 } } });
    expect(at3.stacks[op]?.["melting_flame"]).toBe(4);
    expect(at3.enemy.infliction).toBeNull();
    const at4 = run(chain4, 30 * 8, { startStacks: { [op]: { melting_flame: 4 } } });
    expect(at4.enemy.infliction).toMatchObject({ element: "fire", stacks: 1 });
  });
});

describe("timeline: cast-consumed buffs, stack changes, hit conditions at landing", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k } } } });
  const run = (g: GameData, rotation: RotationAction[], frames = 120) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };
  const a1: RotationAction = { operator: op, skill: L + "attack1" };

  it("a buff a cast consumes doesn't act on other hits before it's consumed", () => {
    const ready: KitBuff = { id: "ready", label: "ready", target: "self", duration: 20, consumedBy: ["ultimate"], modifiers: [{ zone: "amp", value: 0.5 }] };
    const g = withKit({ buffs: [...kit.buffs, ready], triggers: [...kit.triggers, { id: "r", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "ready" }] }] });
    const hit = landedHits(run(g, [a1])).find((h) => h.skillId === L + "attack1");
    expect(hit?.modifiers.some((m) => m.zone === "amp" && m.value === 0.5)).toBe(false);
  });

  it("stackAtLeast fires when the stack's count changes, not on a gain capped at the maximum", () => {
    const g = withKit({
      stacks: [...kit.stacks, { id: "s", label: "s", max: 1 }, { id: "n", label: "n", max: 9 }],
      triggers: [
        ...kit.triggers,
        { id: "gain", on: { event: "cast", kinds: ["basic"] }, by: "self", do: [{ kind: "gain", gains: [{ stack: "s", amount: 1 }] }] },
        { id: "full", on: { event: "stackAtLeast", stack: "s", atLeast: 1 }, by: "self", do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] },
      ],
    });
    const s = run(g, [a1, { operator: op, skill: L + "attack2" }, { operator: op, skill: L + "attack3" }]);
    expect(s.stacks[op]?.s).toBe(1);
    expect(s.stacks[op]?.n).toBe(1);
  });

  it("a hit's `if` is judged as it lands, after what its own skill did first", () => {
    const mark: KitBuff = { id: "mark", label: "mark", target: "self", duration: 5, modifiers: [] };
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, if: { buffActive: "mark" } })) } : s));
    const g = withKit({ skills, buffs: [...kit.buffs, mark], triggers: [...kit.triggers, { id: "m", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "buff", buff: "mark" }] }] });
    expect(landedHits(run(g, [a1])).some((h) => h.skillId === L + "attack1")).toBe(true);
  });
});

describe("batch 2 group 1: values, layers, awaited actions, log keys", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k } } } });

  it("floor and div in values; attr values include buffs", () => {
    const ec = evalContext(data, build, computeStats(data, build), "", { attrBonus: (a) => (a === 42 ? 10 : 0) });
    const will = (computeStats(data, build).attrs[42]?.total ?? 0) + 10;
    expect(evaluate({ floor: { product: [{ attr: 42 }, 0.1] } }, ec)).toBe(Math.floor(will * 0.1 + 1e-9));
    expect(evaluate({ div: [1, 4] }, ec)).toBe(0.25);
  });

  it("a buff action can add several layers at once", () => {
    const layered: KitBuff = { id: "l", label: "l", target: "self", duration: 10, maxStacks: 5, modifiers: [{ zone: "amp", value: 0.1 }] };
    const g = withKit({ buffs: [...kit.buffs, layered], triggers: [...kit.triggers, { id: "l", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "buff", buff: "l", layers: 3 }] }] });
    const ctx = createContext(g, scenario([]));
    expect(apply(ctx, init(ctx), { operator: op, skill: L + "attack1" }).buffs.filter((b) => b.id === "l")).toHaveLength(3);
  });

  it("a step without a time waits for its cast's awaited delayed actions, not for others", () => {
    const mark: KitBuff = { id: "m", label: "m", target: "self", duration: 10, modifiers: [] };
    const t = (awaited: boolean): KitTrigger => ({ id: "m", on: { event: "cast", skills: [L + "normal_skill"] }, by: "self", delay: 30, ...(awaited ? { awaited } : {}), do: [{ kind: "buff", buff: "m" }] });
    const next = (awaited: boolean) => {
      const ctx = createContext(withKit({ buffs: [...kit.buffs, mark], triggers: [...kit.triggers, t(awaited)] }), { ...scenario([]), startEnergy: { [op]: "full" } });
      const s = apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" });
      return earliestStart(ctx, s, { operator: op, skill: L + "ultimate_skill" });
    };
    expect((next(true) as { frame: number }).frame).toBeGreaterThanOrEqual(30);
    expect((next(false) as { frame: number }).frame).toBeLessThan((next(true) as { frame: number }).frame);
  });

  it("Crush hits logged under the status buff's name are Crush", () => {
    expect(parseReactionEvent("buff_physical_crushed")).toEqual({ kind: "crush", element: "physical" });
  });
});

const withoutIf = (h: KitHit): KitHit => {
  const { if: _if, ...rest } = h;
  return rest;
};

describe("batch 2 group 2: stagger nodes, SP events, combos repeating their trigger", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k, stacks: [...kit.stacks, { id: "n", label: "n", max: 99 }, ...(k.stacks ?? [])] } } } });
  const count = (on: KitTrigger["on"]): KitTrigger => ({ id: "count", on, by: "anyone", do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] });
  const run = (g: GameData, rotation: RotationAction[], frames = 200) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };

  it("a Stagger Node event fires once as the bar passes Rhodagn's 50% node", () => {
    // attack1 deals 150 stagger here: 280 → 130 passes the node at 140.
    const skills = kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, poise: 150 })) } : s));
    expect(data.enemies["eny_0051_rodin"]?.staggerNodes).toEqual([0.5]);
    const s = run(withKit({ skills, triggers: [...kit.triggers, count({ event: "staggerNode" })] }), [{ operator: op, skill: L + "attack1" }]);
    expect(s.stacks[op]?.n).toBe(1);
  });

  it("an SP event for SP a hit grants, with its skill's kind", () => {
    const s = run(withKit({ triggers: [...kit.triggers, count({ event: "sp", kinds: ["basic"] })] }), [{ operator: op, skill: L + "attack1" }, { operator: op, skill: L + "attack2" }, { operator: op, skill: L + "attack3" }, { operator: op, skill: L + "attack4" }, { operator: op, skill: L + "attack5" }]);
    expect(s.stacks[op]?.n ?? 0).toBeGreaterThanOrEqual(1);
  });

  it("a combo can repeat the infliction that opened its window", () => {
    // Laevatain's combo, its first hit without its own condition (Combustion or Corrosion on the enemy).
    const combo = kit.skills.find((s) => s.kind === "combo") as KitSkill;
    const skills = kit.skills.map((s) => (s === combo ? { ...s, hits: s.hits.map((h, i) => (i === 0 ? { ...withoutIf(h), applies: [{ kind: "infliction" as const, element: "event" as const }, { kind: "physicalStatus" as const, status: "event" as const }] } : h)) } : s));
    const open: KitTrigger = { id: "open_cryo", on: { event: "inflictionApplied", elements: ["cryst"] }, by: "anyone", do: [{ kind: "openCombo" }] };
    const cryo: KitTrigger = { id: "cryo", on: { event: "cast", skills: [L + "attack1"] }, by: "self", maxCount: 1, do: [{ kind: "apply", applies: [{ kind: "infliction", element: "cryst" }] }] };
    const g = withKit({ skills, triggers: [...kit.triggers.filter((t) => t.do.every((x) => x.kind !== "openCombo")), open, cryo] });
    const ctx = createContext(g, scenario([]));
    let s = apply(ctx, init(ctx), { operator: op, skill: L + "attack1" });
    s = advance(ctx, s, 20);
    expect(s.comboWindow[op]?.source).toEqual({ kind: "infliction", element: "cryst" });
    s = advance(ctx, apply(ctx, s, { operator: op, skill: combo.skillId }), 200);
    // The combo's Cryo on the Cryo already there: a second stack (or a burst), never a physical status.
    expect(s.reactions.some((r) => r.kind === "burst" && r.element === "cryst") || (s.enemy.infliction?.element === "cryst" && (s.enemy.infliction?.stacks ?? 0) >= 2)).toBe(true);
    expect(s.reactions.some((r) => r.kind === "physical")).toBe(false);
  });
});

describe("batch 2 group 2: triggers on one event, hits now, enemy buffs by game buff, conditions per hit", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k, stacks: [...kit.stacks, { id: "n", label: "n", max: 99 }, ...(k.stacks ?? [])] } } } });
  const a1: RotationAction = { operator: op, skill: L + "attack1" };
  const run = (g: GameData, rotation: RotationAction[], frames = 60) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };
  const mark: KitBuff = { id: "mark", label: "mark", target: "enemy", duration: 10, modifiers: [], gameBuff: "buff_common_originum_frozen" };

  it("every trigger on one event judges its condition at the event, before any of them acts", () => {
    const triggers: KitTrigger[] = [
      { id: "take", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "buff", buff: "mark" }] },
      { id: "end", on: { event: "hit", skills: [L + "attack1"] }, by: "self", do: [{ kind: "endBuff", buff: "mark" }] },
      { id: "see", on: { event: "hit", skills: [L + "attack1"] }, by: "self", if: { buffActive: "mark" }, do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] },
    ];
    expect(run(withKit({ buffs: [...kit.buffs, mark], triggers: [...kit.triggers, ...triggers] }), [a1]).stacks[op]?.n).toBe(1);
  });

  // Round 32 (round 31's own report point 2's companion, the round-31-friction report point 3): the events a trigger's
  // actions emit wait at the queue's end (a status it applies aside: the next test), so they reach triggers after every
  // trigger on the current event has acted; a trigger's `if` sees the state at the event, an action's `if` the state its
  // trigger's earlier actions left (docs/design/timeline.md "Which triggers see a trigger's events").
  it("a trigger's emitted events reach triggers after every trigger on its event has acted", () => {
    const stacks = [{ id: "m", label: "m", max: 99 }, { id: "k", label: "k", max: 99 }];
    const triggers: KitTrigger[] = [
      { id: "a", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }, { kind: "gain", gains: [{ stack: "k", amount: 1 }], if: { stack: "n", atLeast: 1 } }] },
      { id: "b", on: { event: "cast", skills: [L + "attack1"] }, by: "self", if: { stack: "n", below: 1 }, do: [{ kind: "gain", gains: [{ stack: "n", amount: 10 }] }] },
      // Both stacks events (a's and b's) are dispatched after b acted: n is 11 at each, so c fires twice.
      { id: "c", on: { event: "stackAtLeast", stack: "n", atLeast: 11 }, by: "self", do: [{ kind: "gain", gains: [{ stack: "m", amount: 1 }] }] },
    ];
    const s = run(withKit({ stacks, triggers: [...kit.triggers, ...triggers] }), [a1]).stacks[op];
    // b's `if` read n at the event (0), though a had raised it; a's second action read n as its first left it (1).
    expect([s?.n, s?.k, s?.m]).toEqual([11, 1, 2]);
  });

  it("what a status a trigger applies sets off acts at once, before the trigger's next action", () => {
    const stacks = [{ id: "m", label: "m", max: 99 }];
    const gain = (stack: string): KitTrigger["do"][number] => ({ kind: "gain", gains: [{ stack, amount: 1 }] });
    const triggers: KitTrigger[] = [
      { id: "a", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "apply", applies: [{ kind: "infliction", element: "cryst" }] }, gain("n")] },
      { id: "b", on: { event: "inflictionApplied", elements: ["cryst"] }, by: "self", if: { stack: "n", below: 1 }, do: [gain("m")] },
    ];
    const s = run(withKit({ stacks, triggers: [...kit.triggers, ...triggers] }), [a1]).stacks[op];
    expect([s?.n, s?.m]).toEqual([1, 1]);
  });

  it("a hits action with `now` lands its frame-0 hits before the trigger's next action", () => {
    const h = (kit.skills.find((s) => s.skillId === L + "attack1") as KitSkill).hits[0] as KitHit;
    const t = (now: boolean): KitTrigger => ({
      id: "t", on: { event: "cast", skills: [L + "attack1"] }, by: "self", skill: L + "attack1",
      do: [{ kind: "hits", ...(now ? { now } : {}), hits: [{ ...withoutIf(h), id: "x", damageType: "basic", frames: [0], if: { buffActive: "mark" } }] }, { kind: "endBuff", buff: "mark" }],
    });
    const g = (now: boolean) => withKit({ buffs: [...kit.buffs, { ...mark, target: "self" }], triggers: [{ id: "m", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "mark" }] }, ...kit.triggers, t(now)] });
    const landed = (now: boolean) => landedHits(run(g(now), [a1])).some((x) => x.hitId === "x");
    expect(landed(true)).toBe(true);
    expect(landed(false)).toBe(false);
  });

  it("an enemy buff from anyone by game buff ID; a buffApplied trigger by game buff", () => {
    const triggers: KitTrigger[] = [
      { id: "take", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "buff", buff: "mark" }] },
      { id: "seen", on: { event: "buffApplied", gameBuffs: ["buff_common_originum_frozen"] }, by: "self", if: { enemyBuff: "buff_common_originum_frozen" }, do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] },
    ];
    expect(run(withKit({ buffs: [...kit.buffs, mark], triggers: [...kit.triggers, ...triggers] }), [a1]).stacks[op]?.n).toBe(1);
  });

  it("a buff modifier with `if` holds only for hits where it's true; operatorModifier sees buffs reaching the operator", () => {
    const amp: KitBuff = { id: "a", label: "a", target: "self", modifiers: [{ zone: "amp", value: 0.5, if: { enemyControl: "slow" } }] };
    const g = withKit({ buffs: [...kit.buffs, amp], triggers: [...kit.triggers, { id: "a", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "a" }] }] });
    const plain = landedHits(run(g, [a1])).find((x) => x.skillId === L + "attack1");
    expect(plain?.modifiers.some((m) => m.zone === "amp" && m.value === 0.5)).toBe(false);
    const slowed: KitTrigger = { id: "slow", on: { event: "cast", skills: [L + "attack1"] }, by: "self", do: [{ kind: "apply", applies: [{ kind: "control", status: "slow", seconds: 3 }] }] };
    const g2 = withKit({ buffs: [...kit.buffs, amp], triggers: [...kit.triggers, { id: "a", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "a" }] }, slowed] });
    expect(landedHits(run(g2, [a1])).find((x) => x.skillId === L + "attack1")?.modifiers.some((m) => m.zone === "amp" && m.value === 0.5)).toBe(true);
    const ec = evalContext(data, build, computeStats(data, build), "", { operatorModifiers: [{ zone: "amp", value: 0.1, source: "x" }] });
    expect(test({ operatorModifier: { zone: "amp" } }, ec)).toBe(true);
  });
});

describe("batch 2 group 3: hit base values, shared timers, Link buffs", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const withKit = (k: Partial<OperatorKit>): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, ...k } } } });
  const run = (g: GameData, rotation: RotationAction[], frames = 200) => {
    const ctx = createContext(g, scenario(rotation));
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };
  const a1: RotationAction = { operator: op, skill: L + "attack1" };

  it("a hit with a base multiplies it in place of ATK", () => {
    const withBase = (base: number) => withKit({ skills: kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...h, base })) } : s)) });
    const exact = (g: GameData) => landedHits(run(g, [a1])).filter((h) => h.skillId === L + "attack1").reduce((t, h) => t + h.exact, 0);
    expect(exact(withBase(2000)) / exact(withBase(1000))).toBeCloseTo(2, 9);
  });

  it("layers on a shared timer all end with the newest", () => {
    const layer = (at: number) => ({ id: "s", owner: op, target: "self" as const, appliedAt: at, expiresAt: at + 100, modifiers: [], maxLayers: 3, sharedTimer: true });
    const buffs = withBuff(withBuff([], layer(0)), layer(30));
    expect(buffs.map((b) => b.expiresAt)).toEqual([130, 130]);
    const plain = (at: number) => {
      const { sharedTimer: _shared, ...rest } = layer(at);
      return rest;
    };
    const own = withBuff(withBuff([], plain(0)), plain(30));
    expect(own.map((b) => b.expiresAt)).toEqual([100, 130]);
  });

  it("a Link buff counts as a Link stack for the next battle skill, which ends it", () => {
    const link: KitBuff = { id: "lk", label: "lk", target: "team", duration: 15, modifiers: [], link: true };
    const g = withKit({ buffs: [...kit.buffs, link], triggers: [...kit.triggers, { id: "lk", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "lk" }] }] });
    const s = run(g, [{ operator: op, skill: L + "normal_skill" }]);
    expect(landedHits(s).filter((h) => h.skillId === L + "normal_skill").every((h) => h.modifiers.some((m) => m.source === "Link (1)"))).toBe(true);
    expect(s.buffs.some((b) => b.id === "lk")).toBe(false);
  });
});

describe("batch 2 group 3: chain steps by timing", () => {
  // Laevatain's attack3 given Fluorite's pattern: attack4 in its first window, attack4_1 (attack4's copy) in a later one.
  const kit = data.kits.operators[op] as OperatorKit;
  const a3 = data.skills[L + "attack3"];
  const a4 = data.skills[L + "attack4"];
  const step4 = kit.skills.find((s) => s.skillId === L + "attack4") as KitSkill;
  const laev = data.operators[op] as GameData["operators"][string];
  const g: GameData = {
    ...data,
    operators: { ...data.operators, [op]: { ...laev, skillGroups: { ...laev.skillGroups, [L + "attack4_1"]: "basic" } } },
    skills: { ...data.skills, [L + "attack3"]: { ...a3, timing: { ...a3?.timing, windows: [{ from: 12, to: 20, skills: [L + "attack4"] }, { from: 21, to: 32, skills: [L + "attack4_1"] }], inputMap: [L + "attack4", L + "attack4_1"] } }, [L + "attack4_1"]: a4 } as GameData["skills"],
    kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: [...kit.skills, { ...step4, skillId: L + "attack4_1", chainStep: true }] } } },
  };
  const after3 = () => {
    const ctx = createContext(g, scenario([]));
    let s = init(ctx);
    for (const x of chain.slice(0, 3)) s = apply(ctx, s, x);
    return { ctx, s, at3: s.casts[2]?.frame ?? 0 };
  };

  it("each step starts in its own window; the earlier one's closes", () => {
    const { ctx, s, at3 } = after3();
    expect(s.chainNext[op]?.alternatives?.map((c) => c.skill)).toEqual([L + "attack4_1"]);
    expect(earliestStart(ctx, s, { operator: op, skill: L + "attack4_1" })).toEqual({ frame: at3 + 21 });
    expect(earliestStart(ctx, s, { operator: op, skill: L + "attack4" })).toEqual({ frame: at3 + 12 });
    const late = advance(ctx, s, at3 + 21);
    expect(earliestStart(ctx, late, { operator: op, skill: L + "attack4" })).toHaveProperty("error");
    expect(apply(ctx, late, { operator: op, skill: L + "attack4_1" }).casts.at(-1)?.skill).toBe(L + "attack4_1");
  });

  it("a chain head input waits out every step's window", () => {
    const { ctx, s, at3 } = after3();
    expect((earliestStart(ctx, s, { operator: op, skill: L + "attack1" }) as { frame: number }).frame).toBeGreaterThan(at3 + 32);
  });

  // Round 66 (the round-65-unaided-friction report point 3): one rule for what the attack input casts, read by the search's
  // filler, the unaided check and (its chain steps) the log replay.
  it("the attack input casts the step that starts first, from `at` and by `by` (buttons.ts attackInputSkill, chainSteps)", () => {
    const { ctx, s, at3 } = after3();
    expect(chainSteps(s, op, at3)).toEqual([L + "attack4", L + "attack4_1"]);
    expect(chainSteps(s, op, at3 + 21)).toEqual([L + "attack4_1"]);
    expect(attackInputSkill(ctx, s, op)).toEqual({ skill: L + "attack4", frame: at3 + 12 });
    expect(attackInputSkill(ctx, s, op, { at: at3 + 21 })).toEqual({ skill: L + "attack4_1", frame: at3 + 21 });
    expect(attackInputSkill(ctx, s, op, { except: L + "attack4" })).toEqual({ skill: L + "attack4_1", frame: at3 + 21 });
    expect(attackInputSkill(ctx, s, op, { by: at3 + 11 })).toBeNull();
    expect(nextBasicAttack(ctx, s, at3 + 13)).toEqual({ operator: op, skill: L + "attack4", at: at3 + 12 });
    expect(nextBasicAttack(ctx, s, at3 + 12)).toBeNull();
  });
});

describe("rolled crits", () => {
  const rotation = [...chain, { operator: op, skill: L + "normal_skill" }, ...chain];
  const run = (crit: TimelineScenario["options"]["crit"], extra: Partial<TimelineScenario["options"]> = {}) => simulate(data, { ...scenario(rotation), options: { crit, ...extra } });
  const sure = (rate: number) => ({ modifiers: [{ zone: "critRate" as const, value: rate, source: "test" }] });

  it("a battle with rolled crits is fixed by its seed; another seed rolls differently", () => {
    expect(run("rolled", { seed: 7 }).total).toBe(run("rolled", { seed: 7 }).total);
    const totals = new Set([1, 2, 3, 4, 5].map((seed) => run("rolled", { seed, ...sure(0.5) }).total));
    expect(totals.size).toBeGreaterThan(1);
  });

  it("every hit crits at a crit rate of 100%, none at 0%", () => {
    expect(run("rolled", sure(1)).total).toBeCloseTo(run("always", sure(1)).total, 6);
    expect(run("rolled", sure(-1)).total).toBeCloseTo(run("never").total, 6);
    const r = run("rolled", sure(0.5));
    const crits = r.hits.filter((h) => h.crit).length;
    expect(crits).toBeGreaterThan(0);
    expect(crits).toBeLessThan(r.hits.filter((h) => h.crit !== undefined).length);
  });

  it("hit triggers can take only crits", () => {
    const kit = data.kits.operators[op] as OperatorKit;
    const count: KitTrigger = { id: "crits", on: { event: "hit", crit: true }, by: "self", do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, stacks: [...kit.stacks, { id: "n", label: "n", max: 999 }], triggers: [...kit.triggers, count] } } } };
    const stacks = (crit: TimelineScenario["options"]["crit"], extra = {}) => {
      const ctx = createContext(g, { ...scenario(chain), options: { crit, ...extra } });
      let s = init(ctx);
      for (const a of chain) s = apply(ctx, s, a);
      s = advance(ctx, s, 300);
      return { n: s.stacks[op]?.n ?? 0, crits: landedHits(s).filter((h) => h.crit).length };
    };
    expect(stacks("expected").n).toBe(0);
    const rolled = stacks("rolled", sure(0.5));
    expect(rolled.n).toBe(rolled.crits);
    expect(rolled.n).toBeGreaterThan(0);
  });

  it("many battles give the spread of the damage, centred on the expected total", () => {
    const spread = simulateRuns(data, { ...scenario(rotation), options: { crit: "expected", ...sure(0.5) } }, 40);
    expect(spread.totals).toHaveLength(40);
    expect(spread.min).toBeLessThanOrEqual(spread.p50);
    expect(spread.p50).toBeLessThanOrEqual(spread.max);
    expect(spread.sd).toBeGreaterThan(0);
    const expected = run("expected", sure(0.5)).total;
    // Within four standard errors of the mean.
    expect(Math.abs(spread.mean - expected)).toBeLessThan((4 * spread.sd) / Math.sqrt(40));
    for (let i = 0, x = 1; i < 1000; i++) {
      const r = nextRandom(x);
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.value).toBeLessThan(1);
      x = r.seed;
    }
  });
});

describe("enemy actions from the scenario", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const mark: KitBuff = { id: "hitme", label: "hitme", target: "self", duration: 100, modifiers: [] };
  const withTriggers = (...triggers: KitTrigger[]): GameData => ({ ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, mark], stacks: [...kit.stacks, { id: "n", label: "n", max: 99 }], triggers: [...kit.triggers, ...triggers] } } } });
  const count = (on: KitTrigger["on"], by: KitTrigger["by"] = "self"): KitTrigger => ({ id: "count", on, by, do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] });
  const run = (g: GameData, enemyActions: NonNullable<TimelineScenario["enemyActions"]>, rotation: RotationAction[] = [], frames = 300) => {
    const ctx = createContext(g, { ...scenario(rotation), enemyActions });
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };

  it("come at listed frames or every n frames, to the fight's end", () => {
    expect(enemyActionsOf({ ...scenario([]), durationFrames: 300, enemyActions: [{ kind: "attack", every: 90 }, { kind: "charge", at: [10, 400] }] }).map((a) => [a.frame, a.kind])).toEqual([[10, "charge"], [90, "attack"], [180, "attack"], [270, "attack"]]);
    expect(enemyActionsOf({ ...scenario([]), durationFrames: 300, enemyActions: [{ kind: "attack", every: 100, from: 0 }] }).map((a) => a.frame)).toEqual([0, 100, 200, 300]);
  });

  it("an attack is an event for the one attacked; triggers filter by element and by whether it was the controlled operator", () => {
    const attacks: NonNullable<TimelineScenario["enemyActions"]> = [{ kind: "attack", every: 60 }, { kind: "attack", at: [30], element: "fire" }];
    expect(run(withTriggers(count({ event: "attacked" })), attacks).stacks[op]?.n).toBe(6);
    expect(run(withTriggers(count({ event: "attacked", elements: ["fire"] })), attacks).stacks[op]?.n).toBe(1);
    expect(run(withTriggers(count({ event: "attacked" }, "controlled")), attacks).stacks[op]?.n).toBe(6);
    expect(run(withTriggers(count({ event: "attacked" }, "teammate")), attacks).stacks[op]?.n ?? 0).toBe(0);
    expect(run(withTriggers(count({ event: "enemyCharge" }, "anyone")), [{ kind: "charge", at: [5, 50] }]).stacks[op]?.n).toBe(2);
  });

  it("are on the enemy's clock: a time stop delays them", () => {
    const g = withTriggers({ id: "m", on: { event: "attacked" }, by: "self", do: [{ kind: "buff", buff: "hitme" }] });
    const at = (rotation: RotationAction[]) => run(g, [{ kind: "attack", at: [20] }], rotation).buffs.find((b) => b.id === "hitme")?.appliedAt;
    expect(at([])).toBe(20);
    expect(at([{ operator: op, skill: L + "ultimate_skill" }])).toBeGreaterThan(20);
  });
});

describe("jumps in a skill's timeline", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const extraAt = (g: GameData) => {
    const ctx = createContext(g, { ...scenario([]), startStacks: { [op]: { melting_flame: 4 } } });
    return landedHits(advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 200)).find((h) => h.hitId === "empowered_extra")?.frame;
  };

  it("a taken jump skips its frames: the empowered battle skill jumps 30 → 80, so its extra hit (frame 104) lands at 54", () => {
    expect(data.skills[L + "normal_skill"]?.timing?.jumps).toEqual([{ at: 30, to: 80, conditional: true }, { at: 37, to: 215, conditional: false }, { at: 214, to: 231, conditional: false }]);
    expect(extraAt(data)).toBe(54);
    // A conditional jump the kit doesn't list isn't taken; the unconditional one at 37 then skips the extra hit.
    const noJumps: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? (({ jumps: _j, ...rest }) => rest)(s) : s)) } } } };
    expect(extraAt(noJumps)).toBeUndefined();
  });

  it("a trigger's jump moves the current skill's playhead when an event comes in its range (Catcher's counter when attacked)", () => {
    const counter: KitTrigger = { id: "counter", on: { event: "attacked" }, by: "self", do: [{ kind: "jump", skill: L + "normal_skill", from: 0, until: 30, to: 215 }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, counter] } } } };
    const next = (attackAt: number) => {
      const ctx = createContext(g, { ...scenario([]), enemyActions: [{ kind: "attack", at: [attackAt] }] });
      const s = advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 12);
      return earliestStart(ctx, s, { operator: op, skill: L + "normal_skill" });
    };
    // Attacked at 10 (playhead 10): it skips to 215, past the exclusive time, so the next battle skill may start at once.
    expect(next(10)).toEqual({ frame: 12 });
    // Attacked at 31: outside the range, so the skill's own jump at 37 decides.
    expect(next(31)).toEqual({ frame: 37 });
  });

  it("a conditional jump's condition can read the enemy's state at the cast", () => {
    // Her empowered jump (30 → 80) taken on an enemy with Heat instead of at 4 Melting Flame: the extra hit then lands at 54.
    const onHeat: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "normal_skill" ? { ...s, jumps: [{ at: 30, if: { enemyInfliction: "fire" as const } }] } : s)) } } } };
    const heat: KitTrigger = { id: "heat", on: { event: "fightStart" }, by: "self", do: [{ kind: "apply", applies: [{ kind: "infliction", element: "fire" }] }] };
    const withHeat: GameData = { ...onHeat, kits: { ...onHeat.kits, operators: { ...onHeat.kits.operators, [op]: { ...(onHeat.kits.operators[op] as OperatorKit), triggers: [...kit.triggers, heat] } } } };
    const jumped = (g: GameData) => {
      const ctx = createContext(g, { ...scenario([]), startStacks: { [op]: { melting_flame: 4 } } });
      return advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 200).acting[op]?.skips?.[0]?.from;
    };
    expect(jumped(withHeat)).toBe(30);
    expect(jumped(onHeat)).toBe(37);
  });

  it("reads MarkCanInterrupt and jumps inside a top-level IfElse from SkillData (Wulfgard's battle skill)", () => {
    const t = data.skills["chr_0006_wolfgd_normal_skill"]?.timing;
    expect(t?.interruptibleFrom).toEqual([48]);
    expect(t?.jumps).toEqual([{ at: 31, to: 118, conditional: true }, { at: 117, to: 247, conditional: false }]);
  });

  it("a detached hit is its cast's own until its launch: cut before frame 4, the Magma Fragment never spawns", () => {
    const cutAt = (f: number) => {
      const sc = { ...scenario([{ operator: op, skill: L + "normal_skill" }, { operator: op, skill: L + "ultimate_skill", at: f }]), startEnergy: { [op]: "full" as const } };
      return simulate(data, sc).hits.some((h) => h.hitId === "explosion");
    };
    expect(cutAt(2)).toBe(false);
    expect(cutAt(5)).toBe(true);
  });

  it("a detached cast trigger's actions are the cast's own until their launch: a cut or a jump over it drops them, a jump before it moves them", () => {
    const shot: KitHit = { id: "launched", label: "launched", scale: ["atk_scale"], count: 1, frames: [0], events: [], damageType: "none", element: "fire" };
    const at = (launch: number, cutAt?: number) => {
      const t: KitTrigger = { id: "out", on: { event: "cast", kinds: ["battle"] }, by: "self", delay: 250, detached: true, launch, skill: L + "normal_skill", do: [{ kind: "hits", hits: [shot] }] };
      const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, triggers: [...kit.triggers, t] } } } };
      const rotation: RotationAction[] = [{ operator: op, skill: L + "normal_skill" }, ...(cutAt !== undefined ? [{ operator: op, skill: L + "ultimate_skill", at: cutAt }] : [])];
      const r = simulate(g, { ...scenario(rotation), startEnergy: { [op]: "full" as const } });
      return r.hits.find((h) => h.hitId === "launched")?.frame;
    };
    // The plain battle skill jumps 37 → 215 (178 frames).
    expect(at(20)).toBe(250);
    expect(at(100)).toBeUndefined();
    expect(at(220)).toBe(250 - 178);
    // Cut at 5: launched at 2 it runs anyway; at 20 it never comes out.
    expect(at(2, 5)).toBe(250);
    expect(at(20, 5)).toBeUndefined();
  });

  it("a cast's slow-downs follow its path: one in frames its jump skips never starts", () => {
    const ns = data.skills[L + "normal_skill"];
    const withSlow = (from: number): GameData => ({ ...data, skills: { ...data.skills, [L + "normal_skill"]: { ...ns, timing: { ...ns?.timing, slowdowns: [{ from, scales: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }] } } } as GameData["skills"] });
    const starts = (from: number) => {
      const ctx = createContext(withSlow(from), scenario([]));
      return advance(ctx, apply(ctx, init(ctx), { operator: op, skill: L + "normal_skill" }), 45).slowdowns.map((s) => s.start);
    };
    // The plain path jumps 37 → 215: a slow-down at 100 is skipped, one at 10 isn't, and one at 220 starts at 220 − 178.
    expect(starts(100)).toEqual([]);
    expect(starts(10)).toEqual([10]);
    expect(starts(220)).toEqual([220 - 178]);
  });

  it("an end on the skill's own timeline ends the action there", () => {
    const a1 = data.skills[L + "attack1"];
    const g: GameData = { ...data, skills: { ...data.skills, [L + "attack1"]: { ...a1, timing: { ...a1?.timing, ends: [8] } } } as GameData["skills"] };
    const ctx = createContext(g, scenario([]));
    const s = apply(ctx, init(ctx), { operator: op, skill: L + "attack1" });
    expect(advance(ctx, s, 7).acting[op]).toBeDefined();
    expect(advance(ctx, s, 8).acting[op]).toBeUndefined();
  });
});

describe("dodges and perfect dodges", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const counting = (...ons: [string, KitTrigger["on"]][]): GameData => ({
    ...data,
    kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, stacks: [...kit.stacks, ...ons.map(([id]) => ({ id, label: id, max: 999 }))], triggers: [...kit.triggers, ...ons.map(([id, on]): KitTrigger => ({ id: `count_${id}`, on, by: "self", do: [{ kind: "gain", gains: [{ stack: id, amount: 1 }] }] }))] } } },
  });
  const g = counting(["dodged", { event: "perfectDodge" }], ["hit", { event: "attacked" }]);
  const run = (chance: number | null, rotation: RotationAction[] = [], frames = 400, extra: Partial<TimelineScenario> = {}) => {
    const ctx = createContext(g, { ...scenario(rotation), enemyActions: [{ kind: "attack", every: 60 }], options: { crit: "never", ...(chance !== null ? { dodge: { chance } } : {}) }, ...extra });
    let s = init(ctx);
    for (const x of rotation) s = apply(ctx, s, x);
    return advance(ctx, s, frames);
  };
  const pd = data.constants.perfectDodge;

  it("come from the game's buffs: a 10-frame window, 7 SP, the world slowed about 15 frames and the dodger about 9", () => {
    expect(pd?.windowFrames).toBe(10);
    expect(pd?.sp).toBe(7);
    expect(pd?.slowdown.reduce((t, x) => t + (1 - x), 0)).toBeGreaterThan(13);
    expect(pd?.dodgerSlowdown.reduce((t, x) => t + (1 - x), 0)).toBeGreaterThan(8);
  });

  it("with chance 1 every attack on the controlled operator is perfectly dodged; with 0, none; without dodging it's attacked", () => {
    const always = run(1);
    expect(always.stacks[op]?.dodged ?? 0).toBeGreaterThan(0);
    expect(always.stacks[op]?.hit ?? 0).toBe(0);
    const never = run(0);
    expect(never.stacks[op]?.dodged ?? 0).toBe(0);
    expect(never.stacks[op]?.hit ?? 0).toBeGreaterThan(0);
    expect(run(null).stacks[op]?.hit).toBe(never.stacks[op]?.hit);
    // A chance in between dodges some, by the seed's rolls.
    const some = run(0.5, [], 30 * 60, { durationFrames: 30 * 60 });
    expect(some.stacks[op]?.dodged ?? 0).toBeGreaterThan(0);
    expect(some.stacks[op]?.hit ?? 0).toBeGreaterThan(0);
  });

  it("a perfect dodge gives SP and slows the world, not cooldowns", () => {
    // Battle skill at 0 (100 SP left, regen paused), attack at 60: dodged, the SP is 7 more than without.
    const bs = [{ operator: op, skill: L + "normal_skill" }];
    const spAt70 = (chance: number | null) => {
      const s = run(chance, bs, 70);
      return s.casts.find((c) => c.skill === "dodge")?.spAfter ?? null;
    };
    // 200 − 100, regen paused after the spend, then regenerating until the attack at 60; plus the dodge's 7.
    expect(spAt70(1)).toBeCloseTo(100 + ((60 - SP.pauseAfterSpendFrames) * SP.perSecond) / 30 + 7, 6);
    // The world's buffs run later; the battle skill's cooldown doesn't.
    const ready = (chance: number | null) => run(chance, bs, 70).readyAt[L + "normal_skill"];
    expect(ready(1)).toBe(ready(null));
    const ends = (chance: number | null) => run(chance, [{ operator: op, skill: L + "ultimate_skill" }], 200, { startEnergy: { [op]: "full" } }).buffs.find((b) => b.id === "twilight")?.expiresAt ?? NaN;
    expect(ends(1)).toBeGreaterThan(ends(null));
  });

  it("a perfect dodge ends the current action: the empowered battle skill's extra hit (at 54) never lands when an attack at 40 is dodged", () => {
    const sc = (dodge: boolean): TimelineScenario => ({ ...scenario([{ operator: op, skill: L + "normal_skill" }]), startStacks: { [op]: { melting_flame: 4 } }, enemyActions: [{ kind: "attack", at: [40] }], options: { crit: "never", ...(dodge ? { dodge: { chance: 1 } } : {}) } });
    expect(simulate(data, sc(false)).hits.some((h) => h.hitId === "empowered_extra")).toBe(true);
    expect(simulate(data, sc(true)).hits.some((h) => h.hitId === "empowered_extra")).toBe(false);
  });

  it("there's no dash during an ultimate's exclusive frames", () => {
    // Her ultimate stops time for frames 0–61 (the enemy's clock too) and is exclusive to 73: an attack at the enemy's frame 5 comes at 66.
    const s = run(1, [{ operator: op, skill: L + "ultimate_skill" }], 80, { startEnergy: { [op]: "full" }, enemyActions: [{ kind: "attack", at: [5] }] });
    expect(s.stacks[op]?.dodged ?? 0).toBe(0);
    expect(s.stacks[op]?.hit).toBe(1);
  });
});

describe("trigger chances", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const count = (chance: number, seed = 1) => {
    const t: KitTrigger = { id: "lucky", on: { event: "hit", skills: [L + "attack1"] }, by: "self", chance, do: [{ kind: "gain", gains: [{ stack: "n", amount: 1 }] }] };
    const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, stacks: [...kit.stacks, { id: "n", label: "n", max: 999 }], triggers: [...kit.triggers, t] } } } };
    const rotation = Array.from({ length: 6 }, () => chain).flat();
    const ctx = createContext(g, { ...scenario(rotation), options: { crit: "never", seed } });
    let s = init(ctx);
    for (const a of rotation) s = apply(ctx, s, a);
    s = advance(ctx, s, ctx.scenario.durationFrames);
    return { n: s.stacks[op]?.n ?? 0, hits: landedHits(s).filter((h) => h.skillId === L + "attack1").length };
  };

  it("fires with its chance, rolled per seed: never at 0, every time at 1, some of the time between", () => {
    const all = count(1);
    expect(all.n).toBe(all.hits);
    expect(count(0).n).toBe(0);
    const half = count(0.5);
    expect(half.n).toBeGreaterThan(0);
    expect(half.n).toBeLessThan(half.hits);
    expect(count(0.5, 1).n).toBe(half.n);
  });
});

describe("enemy HP from the scenario", () => {
  const kit = data.kits.operators[op] as OperatorKit;
  const g: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills: kit.skills.map((s) => (s.skillId === L + "attack1" ? { ...s, hits: s.hits.map((h) => ({ ...withoutIf(h), if: { enemyHpBelow: 0.5 } })) } : s)) } } } };
  const lands = (at: number, enemyHp?: TimelineScenario["enemyHp"]) =>
    simulate(g, { ...scenario([{ operator: op, skill: L + "attack1", at }]), ...(enemyHp ? { enemyHp } : {}) }).hits.some((h) => h.skillId === L + "attack1");

  it("full by default; below a threshold from the frame the scenario says", () => {
    expect(lands(0)).toBe(false);
    expect(lands(0, [{ from: 30, fraction: 0.4 }])).toBe(false);
    expect(lands(40, [{ from: 30, fraction: 0.4 }])).toBe(true);
    expect(enemyHpAt({ ...scenario([]), enemyHp: [{ from: 30, fraction: 0.4 }, { from: 60, fraction: 0.2 }] }, 70)).toBe(0.2);
  });
});

describe("the enemy away (TimelineScenario.enemyAway)", () => {
  const rotation = [{ operator: op, skill: L + "normal_skill", at: 0 }];
  it("a hit landing while it's away lands on nothing: no damage, no infliction; outside the span it lands", () => {
    const here = simulate(data, scenario(rotation));
    expect(here.hits.length).toBeGreaterThan(0);
    const ctx = createContext(data, { ...scenario(rotation), enemyAway: [{ from: 0, to: 300 }] });
    const st = advance(ctx, replayCast(ctx, init(ctx), op, L + "normal_skill", 0), 300);
    expect(landedHits(st)).toEqual([]);
    expect(st.enemy).toEqual(advance(ctx, init(ctx), 300).enemy);
    const later = createContext(data, { ...scenario(rotation), enemyAway: [{ from: 600, to: 900 }] });
    expect(landedHits(advance(later, replayCast(later, init(later), op, L + "normal_skill", 0), 300)).length).toBe(here.hits.filter((h) => h.frame <= 300).length);
  });
});

describe("a replayed cast's end the log shows (ReplayCastOptions.endsAt, engine assumption unlogged-tails)", () => {
  it("ends at its frame: its own hits after it don't land, those before do; a frame past its action changes nothing", () => {
    const ctx = createContext(data, scenario([]));
    const full = landedHits(advance(ctx, replayCast(ctx, init(ctx), op, L + "attack5", 0), 300)).filter((h) => h.skillId === L + "attack5");
    const frames = [...new Set(full.map((h) => h.frame))].sort((a, b) => a - b);
    expect(frames.length).toBeGreaterThan(1);
    const cut = (frames[0] as number) + 1;
    const ended = landedHits(advance(ctx, replayCast(ctx, init(ctx), op, L + "attack5", 0, { endsAt: cut }), 300)).filter((h) => h.skillId === L + "attack5");
    expect(ended.map((h) => h.frame)).toEqual(full.filter((h) => h.frame < cut).map((h) => h.frame));
    expect(landedHits(advance(ctx, replayCast(ctx, init(ctx), op, L + "attack5", 0, { endsAt: 10_000 }), 300)).length).toBe(landedHits(advance(ctx, replayCast(ctx, init(ctx), op, L + "attack5", 0), 300)).length);
  });
});

describe("a replayed cast's end while its own operator's ultimate holds what the cast threw (round 128)", () => {
  it("still takes the landings the stop moved past it: the ultimate has ended the cast, not what it threw", () => {
    const ctx = createContext(data, scenario([]));
    const run = (opts: Parameters<typeof replayCast>[5]) => {
      const thrown = replayCast(ctx, init(ctx), op, L + "attack4", 0, opts);
      return landedHits(advance(ctx, replayCast(ctx, thrown, op, L + "ultimate_skill", 14), 300)).filter((h) => h.hitId === "projhit").map((h) => h.frame);
    };
    const [first, held] = run({});
    expect(first).toBe(12);
    // The second projectile, due at 19, waits the ultimate's stop out.
    expect(held).toBeGreaterThan(60);
    expect(run({ endsAt: 30 })).toEqual([12]);
  });
});

// Round 55 (the round-53-laevatain report point 1): 1a77's 60.46 s empowered battle skill, its tail with no enemy there,
// used its Melting Flame up at the extra hit's frame all the same (the 82.04 s Scorching Heart).
describe("a replayed cast's landings that find no target (ReplayCastOptions.whiffFrom)", () => {
  it("from its frame its landings deal nothing while the cast plays on: the stacks it uses up at a hit still go, unlike endsAt", () => {
    const ctx = createContext(data, scenario([]));
    const s0 = init(ctx);
    const full4 = { ...s0, stacks: { ...s0.stacks, [op]: { ...(s0.stacks[op] ?? {}), melting_flame: 4 } } };
    const run = (opts: Parameters<typeof replayCast>[5]) => advance(ctx, replayCast(ctx, full4, op, L + "normal_skill", 0, opts), 300);
    const full = run({});
    const extra = landedHits(full).find((h) => h.hitId === "empowered_extra");
    const explosion = landedHits(full).find((h) => h.hitId === "explosion");
    expect(extra && explosion).toBeTruthy();
    expect(full.stacks[op]?.melting_flame ?? 0).toBe(0);
    const from = (explosion?.frame as number) + 1;
    const whiffed = run({ whiffFrom: from });
    // Only the landings before the frame: the explosion; no burn tick, no extra hit, and no Combustion from it.
    expect(landedHits(whiffed).filter((h) => h.skillId === L + "normal_skill").map((h) => h.hitId)).toEqual(["explosion"]);
    expect(landedHits(whiffed).some((h) => h.skillId.startsWith("reaction:"))).toBe(false);
    expect(whiffed.stacks[op]?.melting_flame ?? 0).toBe(0);
    // Ended there instead, the use-up goes with the extra hit.
    expect(run({ endsAt: from - 1 }).stacks[op]?.melting_flame).toBe(4);
  });
});

describe("timeline: failures are loud (design principle 7)", () => {
  it("an error that isn't the engine's (a bug, broken data) isn't turned into 'not legal'", () => {
    // SkillData without its level rows: reading them is a TypeError, not a reason the skill can't start.
    const ns = L + "normal_skill";
    const broken = { ...data, skills: { ...data.skills, [ns]: { ...data.skills[ns], levels: undefined } } } as unknown as GameData;
    const ctx = createContext(broken, scenario([]));
    const s = init(ctx);
    expect(() => earliestStart(ctx, s, { operator: op, skill: ns })).toThrow(TypeError);
    expect(() => startsNow(ctx, s, { operator: op, skill: ns })).toThrow(TypeError);
    // An action the engine rules out is still an answer, not a throw.
    expect(earliestStart(ctx, s, { operator: op, skill: "no_such_skill" })).toHaveProperty("error");
    expect(startsNow(ctx, s, { operator: op, skill: "no_such_skill" })).toBe(false);
  });

  it("a scenario whose enemy or required constants aren't in the data is refused at once, not run on defaults", () => {
    const sc = scenario([]);
    expect(() => createContext(data, { ...sc, target: { enemy: "eny_no_such_enemy", level: 90 } })).toThrow(/unknown enemy eny_no_such_enemy/);
    // Dodging without the perfect-dodge settings used to mean no dodges at all.
    const { perfectDodge: _pd, ...noDodgeData } = data.constants;
    expect(() => createContext({ ...data, constants: noDodgeData }, { ...sc, options: { ...sc.options, dodge: { chance: 1 } } })).toThrow(/perfect dodge/);
    expect(() => createContext({ ...data, constants: noDodgeData }, sc)).not.toThrow();
    // Bursts without their delay used to land at once.
    const { burstDelayFrames: _bd, ...noBurstData } = data.constants;
    expect(() => createContext({ ...data, constants: noBurstData }, sc)).toThrow(/burst delay/);
    expect(() => createContext({ ...data, constants: { ...data.constants, burstDelayFrames: { fire: 30 } } }, sc)).toThrow(/burst delay/);
    // An attribute the timeline reads without its default used to be taken as 1 (combo cooldown recovery rate, 93).
    const { 93: _rate, ...defaults } = data.attributeDefaults;
    expect(() => createContext({ ...data, attributeDefaults: defaults }, sc)).toThrow(/attribute 93/);
  });

  it("a buff's end is one event however it ends: the longest time left, what it recorded and from which application, whether an action ended it", () => {
    const b = { id: "x", owner: op, target: "self" as const, appliedAt: 0, expiresAt: 100, modifiers: [], records: { rate: 1, total: 5 }, gameBuff: "buff_x" };
    const layers = [b, { ...b, appliedAt: 10, expiresAt: 130, skipped: 4, records: { rate: 1, total: 7 } }, { ...b, id: "y", records: undefined }].map(({ records, ...rest }) => (records ? { ...rest, records } : rest));
    expect(activeAt(b, 0) && activeAt(b, 99) && !activeAt(b, 100)).toBe(true);
    expect(buffEndedEvents(layers, 50, true)).toEqual([
      { type: "buffEnded", frame: 50, operator: op, buff: "x", remaining: 84, recorded: 12, recordedFrom: 0, consumed: true, gameBuff: "buff_x" },
      { type: "buffEnded", frame: 50, operator: op, buff: "y", remaining: 50, gameBuff: "buff_x", consumed: true },
    ]);
    expect(buffEndedEvent([b], 100, false)).toEqual({ type: "buffEnded", frame: 100, operator: op, buff: "x", remaining: 0, recorded: 5, recordedFrom: 0, gameBuff: "buff_x" });
  });

  it("a combo cooldown whose end keeps moving with the rate buffs met on the way is an error, not a guess", () => {
    // A ticker applies a 10-frame recovery rate 0 (attribute 93 −1) every 10 frames: each look further on finds the
    // cooldown stopped longer, so its end never settles.
    const kit = data.kits.operators[op] as OperatorKit;
    const slow: KitBuff = { id: "test_slow", label: "slow", target: "self", duration: 1 / 3, modifiers: [{ attr: 93, value: -1 }] };
    const ticker: KitBuff = { id: "test_ticker", label: "ticker", target: "self", every: 1 / 3, modifiers: [] };
    const triggers: KitTrigger[] = [
      { id: "test_start", on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: "test_ticker" }] },
      { id: "test_tick", on: { event: "buffTick", buff: "test_ticker" }, by: "self", do: [{ kind: "buff", buff: "test_slow" }] },
    ];
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, slow, ticker], triggers: [...kit.triggers, ...triggers] } } } };
    const ctx = createContext(d, scenario([]));
    const s0 = init(ctx);
    const s = { ...s0, readyAt: { ...s0.readyAt, [L + "combo_skill"]: 30 } };
    expect(earliestStart(ctx, s, { operator: op, skill: L + "combo_skill" })).toEqual({ error: expect.stringMatching(/cooldown's end keeps moving/) });
  });

  it("a combo cooldown without an end under a rate buff is an error, not a state advanced to frame Infinity", () => {
    // Round 89: the unaided run of 6a02 (Tower 25's combo rate) hung there, the teammates' own attacks going on for good.
    const kit = data.kits.operators[op] as OperatorKit;
    const rate: KitBuff = { id: "test_rate", label: "rate", target: "self", duration: 5, modifiers: [{ attr: 93, value: 0.1 }] };
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, buffs: [...kit.buffs, rate] } } } };
    const sc = scenario([]);
    const ctx = createContext(d, { ...sc, options: { ...sc.options, teammateAttacks: true } });
    const s0 = init(ctx);
    expect(ctx.comboRates).toBe(true);
    const s = { ...s0, readyAt: { ...s0.readyAt, [L + "combo_skill"]: Infinity } };
    expect(earliestStart(ctx, s, { operator: op, skill: L + "combo_skill" })).toEqual({ error: expect.stringMatching(/doesn't end/) });
  });
});
