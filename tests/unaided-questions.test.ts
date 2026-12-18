// The unaided view's per-press questions (round 70, agent A; the round-69 cast-locks, fire-chains, team-chains and
// census reports): the placement's marks on a press (UnaidedPress placedBy, sharedKey, split); the lock roots, chain
// pairs and two runs side by side over the presses (unaidedlocks.ts).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { chainPairLines, chainPairs, lockRootKind, placementMarks, pressPlacementWords, sumTeammateSkills, teammateSkillWords, unaidedAgainstLines, unaidedLockLines, unaidedLocks, unaidedRun, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";
const press = (skill: string, kind: UnaidedPress["kind"], logged: number, start: number | null, more: Partial<UnaidedPress> = {}): UnaidedPress => ({ operator: ARCANE, skillId: `${ARCANE}_${skill}`, kind, logged, start, own: 0, ...more });
const run = (log: string, presses: readonly UnaidedPress[], simulated = 90, logged = 100): UnaidedRun => ({
  log, team: [ARCANE], several: false, durationFrames: 900, presses, notPressed: {}, teammates: {},
  simulated: { total: simulated, perOperator: { [ARCANE]: simulated }, perKind: {} },
  logged: { total: logged, perOperator: { [ARCANE]: logged }, perKind: {} },
});

describe("placement marks", () => {
  it("marks a press whose skill the placement chose among a shared key's, or opened beside its key's running cast", () => {
    expect(placementMarks({})).toEqual({});
    const shared = placementMarks({ chosen: { rule: "window", candidates: ["a2", "a4"] } });
    expect(shared).toEqual({ placedBy: "window", sharedKey: true });
    expect(pressPlacementWords(shared)).toBe("placement: a shared key, chosen by window");
    const split = placementMarks({ notJoined: { cast: 0, skillId: "a4", elapsed: 0, span: 0, longest: 0, slot: 3, slots: 16, failed: [] } });
    expect(split).toEqual({ split: true });
    expect(pressPlacementWords(split)).toBe("placement: opened beside its key's running cast");
    expect(pressPlacementWords({})).toBe("");
  });

  it("carries them on the run's presses (b7b3: Tangtang's ultimate and battle skill share keys with their variants)", () => {
    const tangtang = b7b3().presses.filter((p) => p.sharedKey);
    expect(tangtang.map((p) => p.skillId)).toContain("chr_0027_tangtang_normal_skill");
    for (const p of tangtang) expect(p.placedBy).toBeDefined();
    expect(b7b3().presses.some((p) => !p.sharedKey && p.placedBy === undefined)).toBe(true);
  });
});

let kept: UnaidedRun | undefined;
/** b7b3's unaided run (a short verified fight), made once. */
const b7b3 = (): UnaidedRun => (kept ??= unaidedRun(data, "b7b3", { ...devFixture("b7b3") }));

describe("teammate casts by skill (UnaidedRun.teammateSkills)", () => {
  it("splits each operator's teammate count by skill, both sides", () => {
    const r = b7b3();
    for (const [op, t] of Object.entries(r.teammates)) {
      const by = Object.values(r.teammateSkills?.[op] ?? {});
      expect(by.reduce((a, x) => a + x.logged.casts, 0)).toBe(t.logged.casts);
      expect(by.reduce((a, x) => a + x.simulated.casts, 0)).toBe(t.simulated.casts);
    }
  });

  it("lists the top three by logged damage, and a skill the simulation never cast as a teammate past them", () => {
    const t = (logged: number, damage: number, simulated: number) => ({ logged: { casts: logged, damage }, simulated: { casts: simulated, damage: simulated * 10 } });
    const skills = { chr_0017_yvonne_attack1: t(5, 50, 5), chr_0017_yvonne_attack2: t(4, 40, 4), chr_0017_yvonne_attack3: t(3, 30, 3), chr_0017_yvonne_attack4: t(2, 20, 2), chr_0017_yvonne_ult_attack3_2: t(7, 10, 0), chr_0017_yvonne_attack5: t(0, 0, 3) };
    expect(teammateSkillWords(skills)).toBe("logged teammate casts by skill: attack1 ×5 (50; simulated ×5, 50), attack2 ×4 (40; simulated ×4, 40), attack3 ×3 (30; simulated ×3, 30), ult_attack3_2 ×7 (10; never as a teammate), 1 more skill(s) [1 skill(s) the simulation never cast as a teammate]");
    expect(teammateSkillWords({})).toBe("");
    expect(teammateSkillWords(undefined)).toBe("");
    expect(sumTeammateSkills([{ a: t(1, 10, 1) }, undefined, { a: t(2, 5, 0), b: t(1, 1, 1) }])).toEqual({ a: { logged: { casts: 3, damage: 15 }, simulated: { casts: 1, damage: 10 } }, b: t(1, 1, 1) });
  });
});

describe("lock roots (unaidedLocks)", () => {
  // attack1 on time; attack2 held 6 frames by attack1's lock from its own logged frame (a root, before its window);
  // attack3 judged after attack2's late start (drift); a combo held by an ultimate's lock on a shared key (the placement's).
  const presses = [
    press("attack1", "basic", 100, 100),
    press("attack2", "basic", 104, 110, { own: 6, gate: "lock" }),
    press("attack3", "basic", 120, 130, { own: 4, gate: "lock" }),
    press("ultimate_skill", "ultimate", 300, 300),
    press("combo_skill", "combo", 310, 320, { own: 10, gate: "lock", sharedKey: true, placedBy: "first" }),
  ];
  const r = run("aaaa", presses);

  it("splits the holds into roots and drift, the placement's roots apart", () => {
    const l = unaidedLocks(data, [r]);
    expect(l.holds).toEqual({ n: 3, frames: 20 });
    expect(l.roots).toEqual({ n: 2, frames: 16 });
    expect(l.placement).toEqual({ n: 1, frames: 10 });
    expect([...l.kinds.keys()].sort()).toEqual(["a chain step before its window opens", "placement: a shared key's choice (first)"]);
    expect(l.runRoots.get("lock root: a chain step before its window opens")).toEqual({ n: 2, frames: 10 });
    // A several-targets fight and another operator are left out.
    expect(unaidedLocks(data, [{ ...r, several: true }]).holds.n).toBe(0);
    expect(unaidedLocks(data, [r], { operators: ["chr_0016_laevat"] }).holds.n).toBe(0);
    const lines = unaidedLockLines(data, [r], { top: 1 });
    expect(lines[0]).toMatch(/^lock holds 3 \(1 s\); roots 2 \(1 s\), drift 1 \(0 s\); of the roots the placement's .* 1 \(0 s\)$/);
    expect(lines.filter((x) => / log .* sim /.test(x))).toHaveLength(1);
  });

  it("names a root by the placement first, then the engine's kind", () => {
    const [a1, a2] = [presses[0] as UnaidedPress, presses[1] as UnaidedPress];
    expect(lockRootKind(data, a1, a2)).toBe("a chain step before its window opens");
    expect(lockRootKind(data, a1, { ...a2, fillers: 1 })).toBe("fill: the next step past its window");
    expect(lockRootKind(data, presses[3] as UnaidedPress, a2)).toBe("a basic held by an ultimate's lock");
    expect(lockRootKind(data, a1, { ...a2, split: true })).toBe("placement: a cast opened beside its key's running cast");
  });
});

describe("chain pairs", () => {
  it("places each logged basic pair against the first's window and action, by what came next", () => {
    const r = run("bbbb", [press("attack1", "basic", 0, 0), press("attack2", "basic", 20, 20), press("attack2", "basic", 100, 100), press("attack1", "basic", 400, 400), press("combo_skill", "combo", 410, 410), press("attack2", "basic", 440, 440)]);
    const pairs = chainPairs(data, [r]);
    expect(pairs.map((p) => [p.position, p.what])).toEqual([
      ["inside the first's window", "the next step"],
      ["after its window, inside its action", "the same step"],
      ["after the first's action", "a chain head"],
    ]);
    const through = chainPairs(data, [r], { throughSkill: true });
    expect(through).toHaveLength(1);
    expect(through[0]).toMatchObject({ skill: `${ARCANE}_combo_skill`, gap: 30, position: "by the skill's exclusive end + 30", what: "the next step", keepsChain: true });
    const lines = chainPairLines(data, pairs, { list: true });
    expect(lines.at(-4)).toBe("  3 pairs");
    expect(lines.at(-1)).toMatch(/bbbb\s+3\.33 s Arcane: attack2 → attack1 \+300 frames: after the first's action, a chain head/);
  });
});

describe("unaidedAgainstLines", () => {
  it("puts two runs of the same fights side by side: the means, the moved fights and operators", () => {
    const before = [run("aaaa", [], 80), run("bbbb", [], 90), run("cccc", [], 50)];
    const after = [run("aaaa", [], 90), run("bbbb", [], 90), run("dddd", [], 70)];
    const lines = unaidedAgainstLines(data, before, after, { labels: ["base", "head"] });
    expect(lines[0]).toBe("2 fights against one target at both (base → head; 1 left out: several targets or no run at base): the fight's total simulated ÷ logged − 1, mean −15.0% → −10.0%, mean |·| 15.0% → 10.0%");
    expect(lines).toContain("  aaaa    −20.0% →   −10.0%  +10.0 points");
    expect(lines.some((x) => x.startsWith("  bbbb"))).toBe(false);
    expect(lines.at(-1)).toBe("  Arcane               2    −15.0% →   −10.0%  +5.0 points");
  });
});
