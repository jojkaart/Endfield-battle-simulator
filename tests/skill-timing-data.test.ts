// What the engine's rules of when a skill may start rest on in the kits' SkillData (round 129).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isNodeType, loadGameData, sourceDir } from "@efsim/data";

const data = loadGameData();

/** The first frame from which a skill file keeps the attack input for another skill; null: never. */
function cacheFrom(skill: string): number | null {
  const file = JSON.parse(readFileSync(join(sourceDir("rmxlinux"), "Json/SkillData", `${skill}.json`), "utf8")) as {
    actionGroupData?: { timelineActions?: readonly { _startFrame: number; _sequenceActionData: unknown }[] };
  };
  const keeps = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.some(keeps);
    if (typeof node !== "object" || node === null) return false;
    const o = node as Record<string, unknown>;
    const maps = isNodeType(o, "ComboCacheAction") && o["isEnable"] !== false && ((o["mappingDataList"] ?? []) as { cmdType?: number }[]).some((m) => (m.cmdType ?? 0) === 0);
    return maps || Object.values(o).some(keeps);
  };
  const frames = (file.actionGroupData?.timelineActions ?? []).filter((x) => keeps(x._sequenceActionData)).map((x) => x._startFrame);
  return frames.length > 0 ? Math.min(...frames) : null;
}

// timing.ts actionGate and the core's gates.rs fits_the_chain: an attack holds the chain's first step off from its cast on.
// The game keeps an attack input for the next step (ComboCacheAction, the attack button).
describe("the attack input kept for the chain's next step", () => {
  const attacks = Object.values(data.kits.operators).flatMap((kit) => {
    const isStep = (id: string) => kit.skills.some((x) => x.skillId === id && x.chainStep);
    const goesOn = (id: string) => {
      const timing = data.skills[id]?.timing;
      return timing?.specification === 1 && timing.windows.some((w) => w.skills.some(isStep));
    };
    return kit.skills.filter((x) => x.kind === "basic" && goesOn(x.skillId)).map((x) => x.skillId);
  });

  it("is kept from before the attack is free, for every attack with a next step", () => {
    expect(attacks.length).toBeGreaterThan(100);
    const late = attacks.filter((id) => (cacheFrom(id) ?? Infinity) > (data.skills[id]?.timing?.exclusiveFrames ?? 0));
    expect(late).toEqual([]);
  });

  it("is what Perlica's attack 1 needs: free a frame before its next step's window", () => {
    const attack1 = data.skills["chr_0004_pelica_attack1"]?.timing;
    expect([attack1?.exclusiveFrames, attack1?.windows[0]?.from]).toEqual([15, 16]);
  });
});

// timing.ts skillFrameAt and the core's Fight::skill_frame: where a skill is in a stop leaves its own hit-stops out. In one,
// only an ultimate may start, and an ultimate's own doesn't come again before its skill is over.
describe("a channel that lets no skill start, but in a finisher", () => {
  it("shares a skill with a hit-stop of its operator's only in ultimates", () => {
    const both = Object.values(data.kits.operators).flatMap((kit) =>
      kit.skills.filter(({ skillId }) => {
        const holds = (data.skills[skillId]?.timing?.channels ?? []).some((x) => x.cantCastSkill && !x.finisher);
        const stops = kit.triggers.some((x) => x.do.some((a) => a.kind === "timeDilation") && (x.on.event === "hit" ? (x.on.skills ?? [skillId]).includes(skillId) : x.id.includes(skillId)));
        return holds && stops;
      }).map((x) => x.kind));
    expect([...new Set(both)]).toEqual(["ultimate"]);
  });
});
