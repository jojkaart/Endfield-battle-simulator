// When the enemy attacks and charges (packages/lean/core/src/attacks.rs), where the scenario asks for it: its skills from
// the data, its rhythm from the logs. The random numbers are the engine's (timeline/enemyattacks.ts), so both sides'
// fights meet the same attacks.
import { FALLBACK_LEAD_FRAMES, FPS, enemyAttacksOf, type Element } from "@efsim/engine";
import type { Team } from "./team.ts";

/** The engine's streams: "atta" and "char". */
const ATTACKS = 0x61747461;
const CHARGES = 0x63686172;
/** How much the time before the first attack varies. */
const FIRST_ATTACK_VARIES = 0.5;

/** A time around a mean with a coefficient of variation, as its logarithm is distributed. */
function gap(seconds: number, varies: number): object {
  const variance = Math.log(1 + varies * varies);
  return { middle: Math.log(seconds * FPS) - variance / 2, spread: Math.sqrt(variance) };
}

function blow({ frame, element }: { readonly frame: number; readonly element: Element }): object {
  return { at: frame, attack: element === "physical" ? "physical" : { arts: element } };
}

export function rhythms({ ctx, gaps }: Team): object[] {
  const attacks = enemyAttacksOf(ctx.enemy);
  const asked = (ctx.scenario.enemyActions ?? []).filter((action) => action.typical).map((action) => action.kind);
  gaps.lackIf(asked.includes("attack") && attacks.target !== "team", ctx.enemy.id, "attacks on the controlled operator alone");
  const known = attacks.skills.map((skill) => skill.hits.map(blow));
  const [only, ...others] = known.length > 0 ? known : [[blow({ frame: FALLBACK_LEAD_FRAMES, element: "physical" })]];
  // The engine draws a skill even where there is one: twice the same is what the core draws from.
  const skills = others.length > 0 ? [only, ...others] : [only, only];
  const byItself = { stream: ATTACKS, first: gap(attacks.firstSeconds, FIRST_ATTACK_VARIES), gap: gap(attacks.gapSeconds, attacks.gapCv), skills };
  const between = (seconds: number) => gap(seconds, attacks.chargeGapCv);
  const charges = { stream: CHARGES, first: between(attacks.chargeFirstSeconds), gap: between(attacks.chargeGapSeconds), skills: [[{ at: 0, attack: "charge" }]] };
  return [...(asked.includes("attack") ? [byItself] : []), ...(asked.includes("charge") ? [charges] : [])];
}
