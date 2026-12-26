// `zmdlogs gates` on f879, 4e36, 79cc and 4e5e: the lock after a dropped jump, the lock on the cast's path, the older
// icons up at a press and a combo that needs no window. Split from tests/gates-view.test.ts (round 65, the suites' time:
// that file ran 60 s in premerge, over CLAUDE.md's 40 s; the halves read no fixture in common).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { gateRows, readLogFixture } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();


describe("time gates", () => {
  // A lock whose previous cast had a jump dropped (JUMPDROP) is marked: the replay's lock there is the path the log's
  // landings forced, not the kit's (f879 14.73 s: Laevatain's plain battle skill, its 37 → 215 jump dropped for her burn
  // ticks, the frame-22 entity's, logged in the part it skips; docs/tried/2026-12-04-detached-hit-keeps-jump.diff
  // kept it: one hold-out worse). Her attack 4 at 16.13 s reads 2.50 s early.
  it("marks a lock after a dropped jump: f879's attack 4 at 16.13 s after the plain battle skill (JUMPDROP)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-f8793bc8aea2.json"));
    const { rows } = gateRows(data, "f879", fx);
    const r = rows.find((x) => x.operator === "chr_0016_laevat" && Math.abs(x.frame - Math.round(16.13 * 30)) <= 1);
    expect(r?.prev?.skillId).toBe("chr_0016_laevat_normal_skill");
    expect(r?.prevDropped).toBe(true);
    expect(r?.lock?.slack).toBeLessThan(-60);
  });

  // Round 44 (the round-43-time-gates report point 1): the lock is read on the path the cast will play (timing.ts
  // lockOnSkill: its jumps still due), with the replay's own context (BuffReplay.gateAt). 4e36's Ardelia ultimate
  // (P<3) jumps 171 → 201, which ends her action a second sooner; read before the jump, the old lockOf never saw it
  // (the action had ended by its probe) and called her attack 1 at 59.50 s 1.80 s early.
  it("reads the lock on the path the cast will play: 4e36's Ardelia attack 1 after her ultimate's 171 → 201 jump", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4e3651100056.json"));
    const { rows } = gateRows(data, "4e36", fx);
    const r = rows.find((x) => x.operator === "chr_0025_ardelia" && Math.abs(x.frame - Math.round(59.5 * 30)) <= 1);
    expect(r?.prev?.skillId).toBe("chr_0025_ardelia_ultimate_skill");
    expect(r?.lock?.slack).toBe(-24);
    expect(r?.lock?.words).toMatch(/uncuttable frames to its frame 223/);
  });

  // Round 149: Rossi's battle skill jumps 37 → 215 on a Vulnerable enemy, past the end at 214 of its path without the jump.
  // plannedAction took both, and the lock came out 142 frames before the cast: no error, a press "7.57 s late".
  it("reads the lock past an end the cast's own jump skips: 489c's Rossi attack 1 after her battle skill's 37 → 215 jump", () => {
    const { rows } = gateRows(data, "489c", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-489c0be3e162.json")));
    const r = rows.find((x) => x.operator === "chr_0028_wulfa" && x.prev?.skillId === "chr_0028_wulfa_normal_skill" && x.kind === "basic");
    expect(r?.skillId).toBe("chr_0028_wulfa_attack1");
    // Its exclusive frame 272, less the 178 skipped, and 4 frames of the Lift's own hit-stop.
    expect((r?.lock?.frame as number) - (r?.prev?.frame as number)).toBe(98);
    expect(r?.lock?.words).toMatch(/uncuttable frames to its frame 272/);
  });
});

describe("time gates: the combo icons up at a press (combo-queue)", () => {
  // Round 51 (the owner, 2026-12-05: one shared combo key, the icons fired in the order they became available): 79cc
  // presses Laevatain's combo at 46.50 s and Arcane's at 49.37 s with Si's icon up since her cooldown's end at 45.83 s
  // (her window from 41.73 s), Arcane's 0.4 s after her own window's refresh at 48.97 s: newest first each time. Those
  // icons are windows a trigger inside their combo's cooldown opened: none is up since such a trigger is lost (round 97).
  it("names the older icons up at 79cc's Laevatain and Arcane presses, none newer; none opened inside its cooldown", () => {
    const icons = (assume: Record<string, string>) => {
      const { rows } = gateRows(data, "79cc", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-79cc42ff7a18.json")), { assume });
      return (op: string, s: number) => rows.find((r) => r.operator === op && r.kind === "combo" && Math.abs(r.frame - Math.round(s * 30)) <= 1)?.icons;
    };
    // Round 60: why each was up (PressIcons.why), as scripts/probes/timing/combo-order.ts --list 79cc classes them.
    const before = icons({ "combo-window-cooldown": "trigger" });
    expect(before("chr_0016_laevat", 46.5)).toEqual({ older: ["chr_0032_lizhiyan", "chr_0036_jsspsi"], newer: [], why: ["cooldown", "cooldown"] });
    expect(before("chr_0032_lizhiyan", 49.37)).toEqual({ older: ["chr_0036_jsspsi"], newer: [], why: ["cooldown"] });
    const now = icons({});
    expect([now("chr_0016_laevat", 46.5), now("chr_0032_lizhiyan", 49.37)]).toEqual([undefined, undefined]);
    for (const at of [before, now]) expect(at("chr_0032_lizhiyan", 22.73)?.why).toEqual(["other"]);
  });
});

describe("time gates: a combo that needs no window", () => {
  // Round 47 (open-problems "Time gates" item 5): Camille's Hunter Pursuit (combo_skill_2, KitSkill.comboWindow false,
  // cast by her battle-skill button in her ultimate's state) was counted as a press with its window shut.
  it("gives 4e5e's Hunter Pursuit at 56.77 s no window to find shut", () => {
    const { rows } = gateRows(data, "4e5e", readLogFixture(join(ROOT, "fixtures/zmdlogs-4e5e1390085e.json")));
    const pursuit = rows.find((r) => r.skillId === "chr_0033_camille_combo_skill_2" && Math.abs(r.frame - 1703) <= 2);
    expect(pursuit).toBeDefined();
    expect(pursuit?.window).toBeUndefined();
    expect(rows.filter((r) => r.skillId === "chr_0033_camille_combo_skill").every((r) => r.window !== undefined)).toBe(true);
  });
});
