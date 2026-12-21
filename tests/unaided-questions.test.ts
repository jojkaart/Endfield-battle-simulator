// The unaided view's per-press questions (round 70, agent A; the round-69 cast-locks, fire-chains, team-chains and
// census reports): the placement's marks on a press (UnaidedPress placedBy, sharedKey, split); the lock roots, chain
// pairs and two runs side by side over the presses (unaidedlocks.ts); a stack, a kit buff and a trigger's firings on
// both sides (unaidedstate.ts); the logged teammate casts by skill; the view's refusals of options that don't go together.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { chainOffsetLines, chainPairLines, chainPairs, checkIcon, lockRootKind, placementMarks, pressPlacementWords, queueContextOf, queueWords, refusalClass, simOpener, simOpenerLines, staggeredSide, sumTeammateSkills, teammateSkillWords, triggerPairLines, triggerPairs, unaidedAgainstLines, unaidedLockLines, unaidedLocks, unaidedRun, unaidedStaggerLines, unaidedStaggerRows, unaidedStateLines, unaidedStateRows, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import type { TriggerRefusal, WatchedFiring } from "@efsim/engine";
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
    expect(lines[0]).toMatch(/^lock holds 3 \(1 s\); roots 2 \(1 s\), drift 1 \(0 s\); of the roots, on a press the placement chose .* 1 \(0 s\)$/);
    expect(lines.filter((x) => / log .* sim /.test(x))).toHaveLength(1);
    expect(lines.at(-1)).toMatch(/combo_skill \[placement 1\]/);
  });

  // Round 71 (the round-70-unaided-views report point 5): a shared key's root split by whether another of its key's
  // skills would have started on time from the same state (UnaidedPress.otherFits).
  it("splits the shared key's roots by otherFits: another on time, none, not judged", () => {
    const shared = (otherFits?: string | null) => run("aaaa", [press("ultimate_skill", "ultimate", 300, 300), press("combo_skill", "combo", 310, 320, { own: 10, gate: "lock", sharedKey: true, placedBy: "first", ...(otherFits !== undefined ? { otherFits } : {}) })]);
    const l = unaidedLocks(data, [shared(`${ARCANE}_combo_skill2`), shared(null), shared(null), shared()]);
    expect(l.shared).toEqual({ fits: { n: 1, frames: 10 }, none: { n: 2, frames: 20 }, unjudged: { n: 1, frames: 10 } });
    expect([...l.kinds.keys()].sort()).toEqual(["placement: a shared key's choice (first)", "placement: a shared key's choice (first), another candidate on time", "placement: a shared key's choice (first), no other candidate on time"]);
    expect(unaidedLockLines(data, [shared(null)])[1]).toBe("of the shared key's roots, by whether another of its key's skills would have started on time from the same state (UnaidedPress.otherFits): another would 0 (0 s: a placement lead), none would 1 (0 s: the engine's lock either way)");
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
    expect(lines.at(-1)).toMatch(/bbbb\s+3\.33 s Arcane: attack2 → attack1 \+300 frames: after the first's action \(\+\d+ from its first frame\), a chain head/);
  });

  // Round 84 (the round-74-c-typhoeus-signs report point 3): is one operator's window late, or every operator's grain?
  it("carries the window's frames and the gap's offset from its first, and counts the next steps by it", () => {
    const from = data.skills[`${ARCANE}_attack1`]?.timing?.windows.find((w) => !w.conditional && w.skills.includes(`${ARCANE}_attack2`))?.from as number;
    const pair = (gap: number, at: number) => [press("attack1", "basic", at, at), press("attack2", "basic", at + gap, at + gap)];
    const pairs = chainPairs(data, [run("bbbb", [...pair(from - 2, 0), ...pair(from, 500), ...pair(from + 9, 1000)])]).filter((p) => p.what === "the next step");
    expect(pairs.map((p) => [p.windowFrom, p.offset])).toEqual([[from, -2], [from, 0], [from, 9]]);
    const lines = chainOffsetLines(data, pairs).map((l) => l.replace(/\s+/g, " ").trim());
    expect(lines[1]).toBe("pairs <-4 -4 -3 -2 -1 0 +1 +2 +3 +4 >+4");
    expect(lines[2]).toBe("every operator 3 0 0 0 1 0 1 0 0 0 0 1");
    expect(lines[3]).toBe("Arcane 3 0 0 0 1 0 1 0 0 0 0 1");
    expect(lines[4]).toMatch(/^attack1 → attack2 \(window \d+–\d+\) 3 0 0 0 1 0 1 0 0 0 0 1$/);
    expect(chainPairs(data, [run("bbbb", [press("attack1", "basic", 400, 400), press("combo_skill", "combo", 410, 410), press("attack2", "basic", 440, 440)])], { throughSkill: true })[0]?.offset).toBeUndefined();
  });
});

describe("the simulation's state per press (unaidedStateRows)", () => {
  // 40d9: Laevatain's ultimate and its enhanced attacks, some held by locks (her Melting Flame 0, then 3, alike on both sides).
  const fx = devFixture("40d9");

  it("sets a kit stack's value beside the check's at each press of its owner", () => {
    const rows = unaidedStateRows(data, "40d9", { ...fx }, { stack: "chr_0016_laevat:melting_flame" });
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.press.operator).toBe("chr_0016_laevat");
    expect(rows.every((r) => typeof r.check === "number" && r.sim === r.check && !r.diff)).toBe(true);
    expect(rows.some((r) => r.check === 3)).toBe(true);
    expect(unaidedStateLines(data, rows)[0]).toMatch(/^40d9: \d+ presses, \d+ started in the simulation, 0 differ/);
  });

  it("sets a kit buff's layers and time left (Twilight), the layers compared", () => {
    const rows = unaidedStateRows(data, "40d9", { ...fx }, { kitBuff: "chr_0016_laevat:twilight" });
    const on = rows.filter((r) => r.check !== null && typeof r.check === "object");
    expect(on.length).toBeGreaterThan(2);
    for (const r of on) expect(r.sim).toMatchObject({ layers: 1 });
    expect(unaidedStateLines(data, on).some((l) => /check 1 layer [\d.]+ s left {2}sim 1 layer [\d.]+ s left$/.test(l))).toBe(true);
    expect(() => unaidedStateRows(data, "40d9", { ...fx }, { kitBuff: "twilight" })).toThrow(/owner:id/);
  });
});

// Round 84 (the round-74-b-stagger report point 1).
describe("the Stagger bar per press (unaidedStaggerRows)", () => {
  it("makes a span of Staggered landings end at one on an unstaggered enemy, their damage a share of the side's", () => {
    const at = (frame: number, staggered: boolean, damage = 10) => ({ frame, staggered, damage });
    expect(staggeredSide([at(30, true), at(10, false), at(20, true), at(40, false), at(50, true, 20)])).toEqual({ spans: [[20, 30], [50, 50]], share: 40 / 60 });
    expect(staggeredSide([])).toEqual({ spans: [], share: 0 });
  });

  it("sets the log's last listed bar beside the simulation's at each press's start (c6d8)", () => {
    const f = unaidedStaggerRows(data, "c6d8", { ...devFixture("c6d8") });
    if (!f) throw new Error("c6d8's enemy has a Stagger bar");
    expect(f.rows.length).toBeGreaterThan(20);
    // The first presses, before either side deals much: both bars full; later the bars go down on both.
    expect(f.rows[0]).toMatchObject({ staggered: false, sim: { bar: f.rows[0]?.full, staggered: false } });
    expect(f.rows.some((r) => r.logged && r.logged.bar < r.full && r.sim && r.sim.bar < r.full)).toBe(true);
    for (const r of f.rows) if (r.sim?.staggered) expect(r.sim.bar).toBe(0);
    const lines = unaidedStaggerLines(data, [f], { diff: true });
    expect(lines).toHaveLength(1 + f.rows.filter((r) => r.diff).length);
    expect(lines[0]).toMatch(/^c6d8: bar \d+; spans of Staggered landings: the check's \d+/);
  });
});

describe("a trigger's firings paired (triggerPairs)", () => {
  const T = { owner: "chr_0016_laevat", trigger: "absorb" };
  const fire = (frame: number, event = "hit a"): WatchedFiring => ({ ...T, frame, event });
  const refuse = (frame: number, reason: TriggerRefusal["reason"], detail: string): TriggerRefusal => ({ ...T, frame, event: "hit a", reason, detail });

  it("pairs nearest first, then by the same event past the window, and classes the rest by the other side's refusal", () => {
    const pairs = triggerPairs("x", { firings: [fire(100), fire(200), fire(400), fire(600, "hit b")], refusals: [] }, { firings: [fire(110), fire(300), fire(800, "hit c")], refusals: [refuse(605, "if", "stack 3 below 4"), refuse(600, "by", "not self")] }, "chr_0016_laevat:absorb");
    expect(pairs.map((p) => [p.check?.frame ?? null, p.sim?.frame ?? null, p.class])).toEqual([
      [100, 110, "paired"],
      [200, 300, "paired by its event"],
      [400, null, "no event"],
      [600, null, "refused if: stack n below n"],
      [null, 800, "no event"],
    ]);
    const lines = triggerPairLines(pairs, "chr_0016_laevat:absorb", { list: true });
    expect(lines[1]).toBe("  x: paired 1; paired by its event 1; the check's only: no event 1; the check's only: refused if: stack n below n 1; the simulation's only: no event 1");
    expect(lines.filter((l) => l.startsWith("      "))).toHaveLength(3);
  });

  it("keeps a number inside an id in a refusal's class", () => {
    expect(refusalClass({ reason: "by", detail: "chr_0013_aglina wasn't the controlled one at 3.5" })).toBe("refused by: chr_0013_aglina wasn't the controlled one at n");
  });
});

describe("the view's options", () => {
  const efsim = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../packages/cli/src/main.ts"), "zmdlogs", "unaided", ...args], { cwd: join(import.meta.dirname, ".."), encoding: "utf8" });

  it("refuses options that don't go together, before any replay", () => {
    const refused = (args: readonly string[], why: RegExp) => {
      const r = efsim(...args);
      expect(r.status).not.toBe(0);
      expect(r.stderr).toMatch(why);
    };
    refused(["40d9", "--diff"], /--diff goes with --stack or --kit-buff/);
    refused(["40d9", "--locks", "--chain-pairs"], /one of --locks, --chain-pairs/);
    refused(["40d9", "--locks", "--json"], /--json goes with --chain-pairs/);
    refused(["40d9", "--by-hit", "--locks"], /one of --locks, --by-hit/);
    refused(["40d9", "--offsets"], /--offsets goes with --chain-pairs alone/);
    refused(["40d9", "--summary"], /--summary goes with --windows/);
    refused(["40d9", "--stack", "chr_0016_laevat:melting_flame", "--kept-from", "HEAD"], /a kept run has no state/);
    // Round 71 (the round-70-unaided-variants report point 4): --replay's fights at this code, the rest a commit's kept runs.
    refused(["40d9", "--replay", "40d9"], /--replay goes with --kept-from/);
    refused(["40d9", "--kept-from", "HEAD", "--replay", "1d91"], /--replay 1d91: not one of the run's fights/);
  });
});

// Round 84 (the round-74-d-si-rossi report point 1): a queue-held press against the same icon in the log check's replay.
describe("a queue-held press's icons (UnaidedPress.ahead)", () => {
  it("keeps the icons as data beside the words, on the queue gate alone (3f78)", () => {
    const r = unaidedRun(data, "3f78", { ...devFixture("3f78") });
    const held = r.presses.filter((p) => p.gate === "queue");
    expect(held.length).toBeGreaterThan(0);
    for (const p of held) expect(p.words).toContain(`older icons up: ${p.ahead?.map((a) => (a.skill !== undefined ? `${a.operator}>${a.skill}` : a.operator)).join(", ")}`);
    for (const p of r.presses) if (p.gate !== "queue") expect(p.ahead).toBeUndefined();
  });

  it("reads the check's side of an icon: down, newer, a tie, its own window shut, or older and why", () => {
    const [A, B] = ["chr_0032_lizhiyan", "chr_0016_laevat"];
    const qc = queueContextOf(data, [A, B]);
    const combo = data.kits.operators[A]?.skills.find((s) => s.kind === "combo")?.skillId ?? "";
    const at = (windows: Record<string, number>, history: unknown[] = []) =>
      checkIcon(qc, { stateAt: () => ({ frame: 99, comboWindow: Object.fromEntries(Object.entries(windows).map(([k, from]) => [k, { from, until: 500, count: 1 }])), readyAt: {} }), windowHistory: history, appliedStops: [] } as unknown as Parameters<typeof checkIcon>[1], A, combo, 100, B);
    expect(at({ [B]: 50 })).toBe("own-shut");
    expect(at({ [A]: 60 })).toBe("down");
    expect(at({ [A]: 60, [B]: 70 })).toBe("newer");
    expect(at({ [A]: 60, [B]: 60 })).toBe("tie");
    expect(at({ [A]: 60, [B]: 50 })).toBe("pressed");
    expect(at({ [A]: 60, [B]: 50 }, [{ key: B, first: { frame: 50, kind: "opened" }, refreshes: [], presses: [], end: { frame: 500 } }])).toBe("other");
  });

  it("splits the held and dropped presses by the check's most, and counts whom they waited behind", () => {
    const p = (start: number | null, ...ahead: NonNullable<UnaidedPress["ahead"]>[number][]) => press("combo_skill", "combo", 100, start, { gate: "queue", own: 9, ahead });
    const icon = (operator: string, check: NonNullable<UnaidedPress["ahead"]>[number]["check"]) => ({ operator, check });
    expect(queueWords([p(null, icon("a", "down"), icon("b", "cooldown")), p(120, icon("a", "down")), p(null, icon("a", "tie")), press("combo_skill", "combo", 9, null, { gate: "window" })], (x) => x)).toBe("3 press(es) behind an older icon: older in the check too, pressed past there 1 (1 dropped; cooldown 1); a tie in the check 1 (1 dropped); the simulation's alone 1 (0 dropped; down 1); behind a 3, b 1");
    expect(queueWords([press("combo_skill", "combo", 9, null, { gate: "queue" })], (x) => x)).toBe("");
  });
});

// Round 84 (the round-74-d-si-rossi report point 2): over many fights, was a shut window's opener late or never there?
describe("the simulation's own opener of a shut window (UnaidedPress.simOpener)", () => {
  const o = (frame: number, event: string, kind: "opened" | "refreshed" = "opened") => ({ frame, event, kind });

  it("classes the first opening near the check's: the same event later, another first, an earlier one, none", () => {
    expect(simOpener([o(140, "a hit by Arcane")], "a hit by Laevatain", 100)).toEqual({ cls: "late", after: 40, event: "a hit by Arcane" });
    expect(simOpener([o(98, "a hit"), o(140, "a hit")], "a hit", 100)).toMatchObject({ cls: "alike", after: -2 });
    expect(simOpener([o(120, "a burst"), o(140, "a hit")], "a hit", 100)).toEqual({ cls: "other", after: 20, event: "a burst" });
    expect(simOpener([o(60, "a hit"), o(120, "a hit", "refreshed")], "a hit", 100)).toEqual({ cls: "earlier", after: -40, event: "a hit" });
    expect(simOpener([o(401, "a hit")], "a hit", 100)).toEqual({ cls: "none" });
  });

  it("sums them per operator over the fights, with whose events the missing openers were", () => {
    const p = (start: number | null, sim: NonNullable<UnaidedPress["simOpener"]>) => press("combo_skill", "combo", 100, start, { gate: "window", openerClass: "check-event", opener: "a hit", openerBy: ARCANE, simOpener: sim });
    const lines = simOpenerLines(data, [run("aaaa", [p(null, { cls: "none" }), p(190, { cls: "late", after: 90 }), press("combo_skill", "combo", 300, null, { gate: "window", openerClass: "check-event" })])], { list: true });
    expect(lines[0]).toMatch(/1 fights against one target.*; 1 not read \(runs kept before round 84\):$/);
    expect(lines[1]).toBe("  Arcane             2 (1 dropped): the same event later 1 (3.00 s, 3.00–3.00); none 1 (the check's openers: Arcane 1)");
    expect(lines).toHaveLength(4);
  });

  it("is set on a fight's shut windows the check opened by an event, and only there (3f78)", () => {
    const r = unaidedRun(data, "3f78", { ...devFixture("3f78") });
    for (const x of r.presses) expect(x.simOpener !== undefined).toBe(x.gate === "window" && x.openerClass === "check-event");
    expect(r.presses.some((x) => x.simOpener)).toBe(true);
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
