// What a made-up fight of whom the player controls and what their attack button is, is made of (`node scripts/lean.ts
// random --made-up --control`; played by lean-made-up.ts): b's ultimate takes control, buffs of both make the attack
// button another attack, of the ordinary chain or not, finishers wait for the Staggers their battle skills bring. No team
// of the game brings all that together in a minute by chance: of 100 random teams with Yvonne 24 have the player take
// their operator back and 5 the buff that makes her next attack her last one, none both.
import type { KitBuff, KitTrigger } from "@efsim/engine";
import { gives, onCast, raises, when, type Act, type Kit, type Name } from "./lean-kits.ts";
import type { MadeUp } from "./lean-made-up.ts";
import { oneOf, type Draw } from "./lean-random.ts";

const PRESSES = 16;
/** Each makes the attack button the attack of its name. */
const BUTTONS = ["first", "second"] as const;

export function controlFight(draw: Draw): MadeUp {
  const one = <T>(from: readonly T[]): T => oneOf(from, draw);
  const often = (percent: number) => draw(100) < percent;

  const frames = () => ({ exclusiveFrames: one([8, 20, 35]), durationFrames: 50 });
  const attack = (more: Partial<Act> = {}): Act => ({ kind: "basic", hits: [{ at: 4, poise: 10, poiseControlledOnly: often(50), finalStrike: often(50) }], timing: frames(), ...more });
  const kitOf = (name: Name): Kit => {
    const brought = (button: string): Act => attack({ group: one(["basic", "battle", "ultimate"]), available: { buffActive: button } });
    const buffs = BUTTONS.map((button): KitBuff => raises(button, 0.5, { duration: one([0.5, 1.5, 3]), ...(often(75) ? { basicAttack: `${name}.${button}` } : {}) }));
    const triggers = BUTTONS.map((button): KitTrigger => when(button, onCast(one(["battle", "ultimate"])), gives(button), { delay: one([0, 0, 12]) }));
    const heard = when("heard", { event: "hit", finalStrike: true }, { kind: "sp", value: 3 }, { by: "controlled" });
    const skills: Record<string, Act> = {
      plain: attack(),
      ...Object.fromEntries(BUTTONS.map((button) => [button, brought(button)])),
      finisher: { kind: "basic", timing: { ...frames(), specification: 8 } },
      strike: { kind: "battle", cooldown: one([0.5, 1.5]), hits: [{ at: 6, poise: one([5, 1000]) }], timing: frames() },
      big: { kind: "ultimate", energy: 0, cooldown: one([1, 3]), takesControl: name === "b", timing: frames() },
    };
    return { skills, buffs, triggers: [...triggers, heard] };
  };

  const presses = Array.from({ length: PRESSES }, (_, i) => [i, one(["a.strike", "b.strike", "b.big", "a.big"])] as const);
  return { kits: { a: kitOf("a"), b: kitOf("b") }, presses, frames: 700, controlImmune: false, inTurn: true };
}
