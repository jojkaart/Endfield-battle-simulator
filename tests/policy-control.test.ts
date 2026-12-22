// Whom the rule driver's player controls (engine policy.ts playRules): an ultimate that takes control (KitSkill.takesControl)
// puts the attack button on its caster, and the player swaps back once what it gave her own attacks is over.
import { describe, expect, it } from "vitest";
import { enhancedBasic, playRules, resolveRuleList, simulate, type RotationAction, type RuleList, type TimelineContext, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const SI = "chr_0036_jsspsi";
const LAEVATAIN = "chr_0016_laevat";
const YVONNE = "chr_0017_yvonne";
const example = readScenario("examples/si-laevatain-liino-gilberta.scenario.json");
const fight: TimelineScenario = { ...example, controlled: SI, durationFrames: 40 * 30, rotation: [] };
const listOf = (rules: RuleList["rules"], team = fight): RuleList => resolveRuleList(data, team.team.map((b) => b.operator), { opener: [], rules });
const ultimate = (operator: string) => ({ when: { ultimate: operator }, do: { operator, cast: "ultimate" } }) as const;
const basicsOf = (rotation: readonly RotationAction[], operator: string) => rotation.filter((a) => a.operator === operator && data.kits.operators[operator]?.skills.find((s) => s.skillId === a.skill)?.kind === "basic");
const at = (a: RotationAction | undefined) => a?.at ?? NaN;

describe("the attack button after a teammate's ultimate that takes control", () => {
  /** The run, and per visited frame who was controlled and whether her ultimate's attacks were on. */
  const played = (scenario: TimelineScenario, list: RuleList, operator: string) => {
    let last = -1;
    const frame = ({ ctx, st, frame }: { ctx: TimelineContext; st: TimelineState; frame: number }) => {
      if (st.controlled === operator && enhancedBasic(ctx, st, operator, frame) !== undefined) last = frame;
    };
    const run = playRules(data, scenario, list, { seed: 1, observer: { frame } });
    return { run, last };
  };

  it("Laevatain's: the player makes her Twilight attacks, then swaps back to Si at once and goes on", () => {
    const list = listOf([ultimate("Laevatain")]);
    const { run, last } = played(fight, list, LAEVATAIN);
    const pressed = run.rotation.findIndex((a) => a.skill === `${LAEVATAIN}_ultimate_skill`);
    const back = run.rotation.findIndex((a) => a.skill === "swap");
    expect(run.rotation[back]?.operator).toBe(SI);
    expect(pressed).toBeGreaterThanOrEqual(0);
    // Up to then the player's attacks are hers, those of the state alone; afterwards Si's alone.
    const hers = basicsOf(run.rotation, LAEVATAIN);
    expect(hers.length).toBeGreaterThan(5);
    expect(hers.every((a) => a.skill.startsWith(`${LAEVATAIN}_ult_attack`))).toBe(true);
    expect(basicsOf(run.rotation.slice(pressed, back), SI)).toEqual([]);
    expect(basicsOf(run.rotation.slice(back), LAEVATAIN)).toEqual([]);
    expect(basicsOf(run.rotation.slice(back), SI).length).toBeGreaterThan(5);
    expect(at(run.rotation[back])).toBe(last + 1);
  });

  it("the run replays with simulate, swaps included, and steps by events as by frames", () => {
    const list = listOf([ultimate("Laevatain"), { when: { finalStrikes: { atLeast: 2 } }, do: { operator: "Si", cast: "battle" } }]);
    const run = playRules(data, fight, list, { seed: 1 });
    expect(run.rotation.some((a) => a.skill === "swap")).toBe(true);
    const again = simulate(data, { ...fight, rotation: run.rotation });
    expect(again.total).toBeCloseTo(run.total, 3);
    expect(playRules(data, fight, list, { seed: 1, stepping: "frames" }).rotation).toEqual(run.rotation);
  });

  it("Yvonne's: no swap before her state begins, two seconds into her ultimate", () => {
    const yvonne = readScenario("examples/yvonne-fluorite.scenario.json");
    const team: TimelineScenario = { ...yvonne, controlled: yvonne.team.find((b) => b.operator !== YVONNE)?.operator as string, durationFrames: 40 * 30, rotation: [], startEnergy: Object.fromEntries(yvonne.team.map((b) => [b.operator, "full" as const])) };
    const { run, last } = played(team, listOf([ultimate("Yvonne")], team), YVONNE);
    const back = run.rotation.find((a) => a.skill === "swap");
    expect(basicsOf(run.rotation, YVONNE).length).toBeGreaterThan(3);
    expect(at(back)).toBeGreaterThanOrEqual(last + 1);
  });

  it("a Final Strike cue counts the player's own strikes, whoever is controlled", () => {
    const { rotation } = playRules(data, fight, listOf([ultimate("Laevatain"), { when: { finalStrikes: { atLeast: 1 } }, do: { operator: "Gilberta", cast: "battle" } }]), { seed: 1 });
    const pressed = rotation.findIndex((a) => a.skill === `${LAEVATAIN}_ultimate_skill`);
    const back = rotation.findIndex((a) => a.skill === "swap");
    // Si makes none between the two: Laevatain's strikes fire the rule.
    expect(rotation.slice(pressed, back).filter((a) => a.operator === "chr_0013_aglina").length).toBeGreaterThan(0);
  });
});
