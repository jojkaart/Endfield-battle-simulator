// `zmdlogs unaided` (round 65, agent A; packages/logs/src/unaided.ts): the logged presses played as a simulation's
// rotation, each no earlier than its logged frame, everything else the engine's.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { createContext, init } from "@efsim/engine";
import { chainPresses, gateCounts, gateWords, logBuffReplay, openerChain, openerCounts, openerCountWords, unaidedWindowLines, unaidedFightLines, unaidedHitLines, unaidedHitRows, unaidedHolds, unaidedHoldsLines, unaidedOperatorLines, unaidedRun, unaidedScenario, UNAIDED_SEED, ultimateShorts, withCastBeforeLog, type UnaidedHolds, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const LAEVATAIN = "chr_0016_laevat";

describe("unaidedRun", () => {
  // 40d9: a short verified fight (19 s, 17 presses).
  const fx = devFixture("40d9");
  const run = unaidedRun(data, "40d9", { ...fx });

  it("starts every press no earlier than its logged frame, or drops it with its gate", () => {
    expect(run.presses.length).toBeGreaterThan(10);
    for (const p of run.presses) {
      if (p.start === null) expect(p.gate && p.dropped).toBeTruthy();
      else expect(p.start).toBeGreaterThanOrEqual(p.logged);
      if (p.own > 0 || p.as || p.short !== undefined) expect(p.gate).toBeDefined();
    }
  });

  it("makes each refused press at its logged frame under `waive`, saying what refused it", () => {
    const f = devFixture("5082");
    const plain = unaidedRun(data, "5082", { ...f });
    const waived = unaidedRun(data, "5082", { ...f }, { waive: () => true });
    expect(plain.presses.some((p) => p.start === null || p.start > p.logged)).toBe(true);
    expect(waived.presses.map((p) => p.start)).toEqual(waived.presses.map((p) => p.logged));
    expect(waived.presses.filter((p) => p.waived).every((p) => p.gate)).toBe(true);
    // Only the gate it names: the others refuse as before.
    const window = unaidedRun(data, "5082", { ...f }, { waive: (p) => p.gate === "window" });
    expect(new Set(window.presses.filter((p) => p.waived).map((p) => p.gate))).toEqual(new Set(["window"]));
    expect(window.presses.some((p) => p.start !== p.logged)).toBe(true);
  });

  it("tells `waive` how long a gate would hold a press, null where it would drop it", () => {
    const f = devFixture("5082");
    const drops = unaidedRun(data, "5082", { ...f }, { waive: (p) => p.own === null });
    // Only drops are made on time: nothing is left dropped, the holds stay.
    expect(drops.presses.filter((p) => p.waived).length).toBeGreaterThan(0);
    expect(drops.presses.every((p) => p.start !== null && (!p.waived || p.waived.own === null))).toBe(true);
    expect(drops.presses.some((p) => (p.start as number) > p.logged && !p.waived)).toBe(true);
  });

  it("makes a dropped skill press later under `keep`, when the simulation allows it", () => {
    const f = devFixture("5082");
    const plain = unaidedRun(data, "5082", { ...f });
    const keep = unaidedRun(data, "5082", { ...f }, { keep: true });
    const kept = keep.presses.filter((p) => p.kept);
    expect(plain.presses.some((p) => p.kept)).toBe(false);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((p) => p.start !== null && p.start > p.logged && p.dropped === undefined && p.kind !== "basic")).toBe(true);
    // Each before its operator's next logged press of the same kind is judged: a wanted press is never made twice.
    expect(new Set(keep.presses.map((p) => `${p.operator}|${p.skillId}|${p.logged}`)).size).toBe(new Set(plain.presses.map((p) => `${p.operator}|${p.skillId}|${p.logged}`)).size);
  });

  it("tops up an ultimate the simulation's energy can't pay by default, and drops it under topUp false", () => {
    // 5082: Yvonne's ultimate at 36.13 s, 176.9 of its 220 energy then (141.8 until round 128 gave her attack 3's shots
    // their flight, whose late start had cost the run a chain).
    const f = devFixture("5082");
    const ult = (r: UnaidedRun) => r.presses.find((p) => p.skillId === "chr_0017_yvonne_ultimate_skill") as UnaidedPress;
    const topped = ult(unaidedRun(data, "5082", { ...f }));
    // Made, at its logged frame or a few frames after (round 69: her attack3 just before it drifts 3 frames now).
    expect(topped.start).toBeGreaterThanOrEqual(topped.logged);
    expect((topped.start as number) - topped.logged).toBeLessThan(10);
    expect(topped.gate).toBe("energy");
    expect(topped.short).toBeGreaterThan(30);
    const strict = ult(unaidedRun(data, "5082", { ...f }, { topUp: false }));
    expect(strict.start).toBeNull();
    expect(strict.dropped).toMatch(/needs 220 ultimate energy/);
  });

  it("casts a basic attack the engine refuses as the step the attack input casts then", () => {
    // 5082 13.83 s: the log's attack1 while the engine's talent-1 buff maps the input to attack5.
    const r = unaidedRun(data, "5082", { ...devFixture("5082") });
    const p = r.presses.find((x) => x.skillId === "chr_0017_yvonne_attack1" && Math.abs(x.logged - 415) < 3);
    expect(p?.as).toBe("chr_0017_yvonne_attack5");
    expect(p?.start).toBe(p?.logged);
    // Her combo at 12.60 s: the check's window opened by her own Final Strike, which the simulation cast as attack1.
    const combo = r.presses.find((x) => x.skillId === "chr_0017_yvonne_combo_skill");
    expect(combo?.gate).toBe("window");
    expect(combo?.opener).toBe("hit basic chr_0017_yvonne_attack5 by self");
    expect(combo?.openerClass).toBe("check-event");
  });

  it("leaves the logged teammates' own attacks to the engine's, and compares both sides' damage per operator and kind", () => {
    expect(run.notPressed["teammate attack"]).toBeGreaterThan(0);
    for (const op of run.team) {
      expect(run.logged.perOperator[op]).toBeGreaterThan(0);
      const kinds = Object.entries(run.logged.perKind).filter(([k]) => k.startsWith(`${op}:`)).reduce((a, [, v]) => a + v, 0);
      expect(kinds).toBeCloseTo(run.logged.perOperator[op] as number, 3);
    }
    expect(run.simulated.total).toBeGreaterThan(0);
    // Gilberta's four logged attacks while Laevatain is controlled; the engine's own beside them.
    expect(run.teammates["chr_0013_aglina"]?.logged.casts).toBe(4);
    expect(run.teammates["chr_0013_aglina"]?.simulated.casts).toBeGreaterThan(0);
  });

  // 1d91 with Liino watched (unaidedRun `watch` changes nothing else), one run for the two tests below.
  const LIINO = "chr_0035_liino";
  let liinoRun: UnaidedRun | undefined;
  // The reading under which some of her combos are held (round 99).
  const assume = { "typhoeus-combo-kept": "shut" };
  const liino1d91 = () => (liinoRun ??= unaidedRun(data, "1d91", devFixture("1d91"), { assume, replay: logBuffReplay(data, devFixture("1d91"), { assume }), watch: LIINO }));

  it("makes the replay's pre-fight press as the check does, its SP not spent (1d91: Liino's Vocalist Stance)", () => {
    // Her combo at 8.63 s: Ardelia's forced Corrosion at 7.73 s opens it only in her stance, entered at −0.57 s.
    const f = devFixture("1d91");
    const replay = logBuffReplay(data, f);
    const r = liino1d91();
    const combo = r.presses.find((x) => x.skillId === "chr_0035_liino_combo_skill");
    expect(combo?.start).toBe(combo?.logged);
    // Unwatched: no window record.
    expect(run.windows).toBeUndefined();
    // Round 68 (the round-67-combo-windows report point 3): one helper, replayrun.ts withCastBeforeLog, so the stance's
    // buffs start where the check's do (before the log), not at frame 0.
    const pre = replay.replay.beforeLog?.[0];
    expect(pre?.operator).toBe("chr_0035_liino");
    const ctx = createContext(data, unaidedScenario(data, f, undefined));
    const st = withCastBeforeLog(ctx, init(ctx), pre as NonNullable<typeof pre>);
    const own = st.buffs.filter((b) => b.owner === "chr_0035_liino");
    expect(own.length).toBeGreaterThan(0);
    for (const b of own) expect(b.appliedAt).toBeLessThan(0);
    expect(st.sp).toBe(init(ctx).sp);
  });

  it("leaves the hits a pre-fight press had still to throw out: the fight hadn't begun (a7a7: Liino's volley of a tick 0.7 s before the log)", () => {
    const { replay } = logBuffReplay(data, devFixture("a7a7"));
    const volleys = replay.hits.filter((h) => h.operator === "chr_0035_liino" && h.hitId === "volley").map((h) => h.frame);
    // The log has her first volley at 12.58 s.
    expect(Math.min(...volleys)).toBeGreaterThan(300);
  });

  // Round 68 (the round-67-combo-windows report point 2): `zmdlogs unaided <fixture> --windows <op>`.
  it("watches an operator's windows: each held combo's check window, the simulation's, and the opener's chain (1d91 Liino)", () => {
    const r = liino1d91();
    const w = r.windows;
    expect(w?.operator).toBe(LIINO);
    expect(w?.openings.length).toBeGreaterThan(0);
    expect(new Set(w?.openings.map((o) => `${o.key}|${o.frame}`)).size).toBe(w?.openings.length);
    expect(w?.combos.length).toBeGreaterThan(0);
    for (const c of w?.combos ?? []) {
      expect(c.press.operator).toBe(LIINO);
      expect(c.press.openerClass).toBeDefined();
      // A chain step is a press of the opener's operator, logged by the combo's logged frame.
      for (const s of c.chain.slice(0, 1)) {
        expect(s.operator).toBe(c.press.openerBy);
        expect(s.logged).toBeLessThanOrEqual(c.press.logged);
      }
    }
    const lines = unaidedWindowLines(data, r);
    expect(lines[0]).toMatch(/^1d91: Liino's combo windows in the unaided simulation: \d+ opening/);
    expect(lines.some((l) => /^ {6}check: /.test(l))).toBe(true);
    expect(lines.some((l) => /^ {6}simulation: /.test(l))).toBe(true);
  });

  it("follows a held combo's opener back while each press was held behind an opener of its own", () => {
    const p = (x: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "c", kind: "combo", logged: 300, start: null, own: 0, gate: "window", ...x });
    const typhoeus = p({ operator: "t", skillId: "t_attack", kind: "basic", logged: 200, start: 201, own: 1, gate: "lock" });
    const ardelia = p({ operator: "r", skillId: "r_combo", logged: 250, gate: "queue", openerClass: "check-event", openerBy: "t" });
    const liino = p({ operator: "l", skillId: "l_combo", logged: 300, openerClass: "check-event", openerBy: "r" });
    expect(openerChain([typhoeus, ardelia, liino], liino).map((s) => s.skillId)).toEqual(["r_combo", "t_attack"]);
    // On time: the chain ends there; too far back (over 5 s): no step.
    const onTime: UnaidedPress = { operator: "r", skillId: "r_battle", kind: "battle", logged: 250, start: 250, own: 0, openerBy: "t" };
    expect(openerChain([onTime, typhoeus, liino], liino).map((s) => s.skillId)).toEqual(["r_battle"]);
    expect(openerChain([p({ operator: "r", logged: 100 }), liino], liino)).toEqual([]);
  });

  it("presses the older icon's combo first where the check placed the newer first (0eef 6.77 s: Typhoeus behind Si)", () => {
    const r = unaidedRun(data, "0eef", { ...devFixture("0eef") });
    const typhoeus = r.presses.find((x) => x.skillId === "chr_0034_typhoea_combo_skillfloating") as UnaidedPress;
    const si = r.presses.find((x) => x.skillId === "chr_0036_jsspsi_combo_skill") as UnaidedPress;
    expect(si.start).not.toBeNull();
    expect(typhoeus.gate).toBe("queue");
    expect(typhoeus.start).toBeGreaterThanOrEqual(si.start as number);
    expect(r.presses.indexOf(typhoeus)).toBeGreaterThan(r.presses.indexOf(si));
  });

  // Round 139: her cast lock held it as well, and was the gate told; the icon outlasts the 15 s fight.
  it("does so for a combo that its operator's lock holds too (d9e5 10.47 s: Arcane behind Gilberta)", () => {
    const r = unaidedRun(data, "d9e5", { ...devFixture("d9e5") });
    const [arcane, gilberta] = ["chr_0032_lizhiyan", "chr_0013_aglina"].map((operator) => r.presses.find((x) => x.operator === operator && x.kind === "combo")) as [UnaidedPress, UnaidedPress];
    expect(arcane.gate).toBe("lock");
    expect(arcane.start).toBeGreaterThanOrEqual(gilberta.start as number);
  });

  it("starts the cooldown of a combo placed inside a teammate's ultimate stop where the press could first come (8f32 80.63 s: Endministrator)", () => {
    const press = (assume?: Record<string, string>) => unaidedRun(data, "8f32", { ...devFixture("8f32") }, assume ? { assume } : {}).presses.find((x) => x.skillId === "chr_0003_endminf_combo_skill" && Math.round(x.logged / 3) === 806);
    const held = press();
    expect(held?.start).not.toBeNull();
    expect(held?.gate).not.toBe("cooldown");
    expect(press({ "combo-press-in-stop": "cast" })?.gate).toBe("cooldown");
  });

  it("presses icons that came up at once in the order the player's log shows (f978 5.17 s: Ardelia, then Si)", () => {
    const r = unaidedRun(data, "f978", { ...devFixture("f978") });
    const ardelia = r.presses.find((x) => x.skillId === "chr_0025_ardelia_combo_skill") as UnaidedPress;
    expect(ardelia.start).toBe(ardelia.logged);
    // Ardelia's forced Corrosion then opens Laevatain's combo at 8.07 s.
    const laev = r.presses.find((x) => x.skillId === `${LAEVATAIN}_combo_skill`);
    expect(laev?.start).not.toBeNull();
  });

  it("opens a window only an enemy's attack opens at its logged combo, as the check forces it (99fb: Purrchena, Ember)", () => {
    const r = unaidedRun(data, "99fb", { ...devFixture("99fb") });
    const combos = r.presses.filter((x) => x.kind === "combo" && (x.operator === "chr_0038_purrche" || x.operator === "chr_0009_azrila"));
    expect(combos.length).toBeGreaterThan(3);
    for (const c of combos) expect(c.start).toBe(c.logged);
  });

  it("prints a fight's lines and an operator table", () => {
    const lines = unaidedFightLines(data, run, { presses: true });
    expect(lines[0]).toMatch(/^40d9: 18\.87 s, \d+ presses/);
    expect(lines.join("\n")).toContain("Laevatain:");
    const table = unaidedOperatorLines(data, [run, { ...run, log: "copy", several: true }]);
    expect(table[0]).toMatch(/^1 fights against one target \(1 several-targets fights left out\)/);
  });

  // Round 66 (the round-65-unaided report point 4): `--hits`, the check's landing and the unaided run's side by side.
  it("sets each logged hit's check landing beside the unaided run's of the same skill and hit, with what differs (40d9)", () => {
    const rows = unaidedHitRows(data, "40d9", { ...fx }, { operators: [LAEVATAIN], from: 0, to: 15000 });
    expect(rows.length).toBeGreaterThan(3);
    expect(rows.every((r) => r.operator === LAEVATAIN && r.t <= 15000)).toBe(true);
    const both = rows.filter((r) => !("unknown" in r.check) && r.unaided);
    expect(both.length).toBeGreaterThan(0);
    for (const r of rows) {
      // A difference is listed only where the two sides differ.
      for (const z of r.zones) expect(z.check).not.toBe(z.unaided);
      for (const m of r.modifiers) expect(m.check.join("+")).not.toBe(m.unaided.join("+"));
      if (!r.unaided) expect(r.zones.length + r.modifiers.length).toBe(0);
    }
    const lines = unaidedHitLines(data, rows);
    expect(lines[0]).toMatch(new RegExp(`^${rows.length} logged hit\\(s\\)`));
    expect(lines).toContain(lines.find((l) => /^Modifiers by the hits where they differ/.test(l)));
    expect(lines.filter((l) => / {2}Laevatain {2}/.test(l)).length).toBe(rows.length);
  });
});

// Round 67: the log's clock holds the unaided run applies (unaidedRun `holds`).
describe("unaided holds", () => {
  // 2ca3: one 3.64 s whole-game pause at 19.00 s (the fixture's `pauses`, its evidence there): Typhoeus's hover from her
  // ultimate at 16.17 s lasts to her floating attacks at 23.37 s only on the paused clock.
  const fx = devFixture("2ca3");
  const replay = logBuffReplay(data, fx);
  const TYPHOEUS = "chr_0034_typhoea";
  const runs = new Map<UnaidedHolds, UnaidedRun>((["none", "pauses", "hidden"] as const).map((h) => [h, unaidedRun(data, "2ca3", fx, { replay, holds: h })]));
  const floating = (r: UnaidedRun) => r.presses.find((p) => p.skillId === `${TYPHOEUS}_floating_attack1`) as UnaidedPress;

  it("takes the fixture's pauses by default and the check's hidden holds with `hidden`, in frame order", () => {
    expect(unaidedHolds(fx, replay.replay, "none")).toEqual([]);
    expect(unaidedHolds(fx, replay.replay, "pauses")).toEqual([{ frame: 570, frames: 109, kind: "pause", clocks: "all" }]);
    const hidden = unaidedHolds(fx, replay.replay, "hidden");
    expect(hidden.filter((h) => h.kind === "hidden").length).toBe(replay.replay.hiddenHolds?.holds.filter((h) => h.frames > 0).length);
    expect(hidden.map((h) => h.frame)).toEqual([...hidden.map((h) => h.frame)].sort((a, b) => a - b));
    expect(runs.get("none")?.holds).toBeUndefined();
    expect(runs.get("pauses")?.holds).toEqual({ pause: 109, hidden: 0 });
    expect(unaidedRun(data, "2ca3", fx, { replay }).holds).toEqual({ pause: 109, hidden: 0 });
    // 254 frames until round 128, 200 since (its flights and the own stop): the check needs fewer of them.
    expect(runs.get("hidden")?.holds?.hidden).toBeGreaterThan(150);
  });

  it("keeps Typhoeus hovering through the pause: her floating attacks as logged, not as ground attacks", () => {
    expect(floating(runs.get("none") as UnaidedRun).as).toBe(`${TYPHOEUS}_attack1`);
    const paused = floating(runs.get("pauses") as UnaidedRun);
    expect(paused.as).toBeUndefined();
    expect(paused.start).toBe(paused.logged);
    const err = (r: UnaidedRun) => Math.abs((r.simulated.perOperator[TYPHOEUS] ?? 0) / (r.logged.perOperator[TYPHOEUS] ?? 1) - 1);
    expect(err(runs.get("pauses") as UnaidedRun)).toBeLessThan(0.1);
    expect(err(runs.get("none") as UnaidedRun)).toBeGreaterThan(0.5);
  });

  it("prints the per-operator errors under each hold choice side by side, the largest change first", () => {
    const lines = unaidedHoldsLines(data, new Map([...runs].map(([h, r]) => [h, [r]])));
    expect(lines[1]).toMatch(/^ {2}none +1 fights: total mean −/);
    expect(lines[2]).toMatch(/clocks held 3\.63 s by pauses, 0\.00 s by hidden holds \(1 fights\)/);
    const ops = lines.slice(lines.findIndex((l) => l.startsWith("Per operator")) + 1);
    expect(ops[0]).toMatch(/^ {2}Typhoeus /);
    expect(ops).toHaveLength(4);
  });
});

describe("unaidedScenario", () => {
  it("plays the log's length with expected crits and teammates' own attacks", () => {
    const fx = devFixture("40d9");
    const s = unaidedScenario(data, fx, LAEVATAIN);
    expect(s.options.crit).toBe("expected");
    expect(s.options.teammateAttacks).toBe(true);
    expect(s.controlled).toBe(LAEVATAIN);
    expect(s.durationFrames).toBe(Math.round((Math.max(...fx.hits.map((h) => h.t)) * 30) / 1000) + 1);
  });

  it("rolls crits where a crit-triggered effect is in the team, as a search does", () => {
    // 5082: Yvonne's MI Security layers come from her crits.
    const s = unaidedScenario(data, devFixture("5082"), "chr_0017_yvonne");
    expect(s.options.crit).toBe("rolled");
    expect(s.options.seed).toBe(UNAIDED_SEED);
  });
});

describe("chainPresses", () => {
  it("reaches a chain step from the chain's head, each press with its lead to the step", () => {
    const fx = devFixture("40d9");
    const ctx = createContext(data, unaidedScenario(data, fx, LAEVATAIN));
    const path = chainPresses(ctx, init(ctx), LAEVATAIN, `${LAEVATAIN}_attack3`);
    expect(path.map((p) => p.skill)).toEqual([`${LAEVATAIN}_attack1`, `${LAEVATAIN}_attack2`, `${LAEVATAIN}_attack3`]);
    // attack1's window for attack2 opens at its frame 10, attack2's for attack3 at 16.
    expect(path.map((p) => p.lead)).toEqual([26, 16, 0]);
    expect(chainPresses(ctx, init(ctx), LAEVATAIN, `${LAEVATAIN}_attack1`)).toEqual([{ skill: `${LAEVATAIN}_attack1`, lead: 0 }]);
  });
});

describe("gateCounts", () => {
  it("counts held presses with their frames and dropped ones per gate", () => {
    const p = (x: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "s", kind: "battle", logged: 0, start: 0, own: 0, ...x });
    const c = gateCounts([p({ own: 30, start: 30, gate: "sp" }), p({ own: 15, start: 15, gate: "sp", short: 12 }), p({ start: null, gate: "window", dropped: "x" }), p({ start: 3, gate: "window", as: "t" }), p({})]);
    expect(c.sp).toEqual({ held: 2, frames: 45, dropped: 0, toppedUp: 1, short: 12, as: 0 });
    expect(c.window).toEqual({ held: 0, frames: 0, dropped: 1, toppedUp: 0, short: 0, as: 1 });
    expect(gateWords(c)).toBe("sp 2 held (1.50 s), 1 topped up (12 short); window 1 dropped, 1 cast as the input's step");
  });

  it("counts short ultimates, each operator's first in its fight apart", () => {
    const p = (x: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "u", kind: "ultimate", logged: 0, start: 0, own: 0, ...x });
    const run = { presses: [p({ gate: "energy", short: 40 }), p({}), p({ operator: "b" }), p({ gate: "energy", start: null, dropped: "x" })] } as unknown as UnaidedRun;
    expect(ultimateShorts([run])).toEqual({ first: { of: 2, short: 1, energy: 40 }, later: { of: 2, short: 1, energy: 0 } });
  });

  // Round 68 (the round-67-combo-windows report point 1): the opener's class is a field, never read from its words.
  it("counts the check's openers by class, a forced reaction's words as an event of the check's", () => {
    const p = (x: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "c", kind: "combo", logged: 0, start: null, own: 0, gate: "window", ...x });
    const presses = [p({ opener: "reaction combustion forced by self", openerClass: "check-event" }), p({ opener: "reaction combustion forced by Kay", openerClass: "check-event" }), p({ opener: "forced", openerClass: "forced" }), p({ opener: "none", openerClass: "none" }), p({})];
    const c = openerCounts(presses);
    expect(c.get("check-event")?.n).toBe(2);
    expect(c.get("forced")?.n).toBe(1);
    expect(openerCountWords(c)).toBe("check-event 2 (reaction combustion forced 2), forced 1, none 1");
  });

  it("is what the operator table sums (a run without presses: none held)", () => {
    const empty: UnaidedRun = { log: "x", team: [], several: false, durationFrames: 30, presses: [], notPressed: {}, teammates: {}, simulated: { total: 0, perOperator: {}, perKind: {} }, logged: { total: 0, perOperator: {}, perKind: {} } };
    expect(unaidedOperatorLines(data, [empty])[0]).toContain("none held");
  });
});
