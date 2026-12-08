// A landing's (or a TimelineState hit's) modifiers tested against a kit buff, in one form for every test: the spec is
// what clockview.ts kitBuffKey reads (`owner:id`, the owner an operator id or name: "Estella:wpn_lance_0013.dmg"), and
// the owner is checked too, so a second wearer of the same gear (Edge on Estella and Si) can't pass a test meant for the
// other (the round-63-estella-akekuri report point 5: a modifier's kitBuff is `{owner, id}`, where the views print
// `owner:id`, and tests matched on `kitBuff?.id` alone).
import { type GameData, type Modifier } from "@efsim/engine";
import { kitBuffKey } from "@efsim/logs";

/** A spec's owner and id; an owner that isn't an operator id needs `data` to resolve its name. */
export function kitBuffSpec(spec: string, data?: Pick<GameData, "operators">): { readonly owner: string; readonly id: string } {
  const key = data ? kitBuffKey(data, spec) : spec;
  const at = key.indexOf(":");
  if (at <= 0) throw new Error(`kit buff spec ${spec}: owner:id (an operator id or, with data, a name)`);
  const owner = key.slice(0, at);
  if (!data && !/^chr_\d+_/.test(owner)) throw new Error(`kit buff spec ${spec}: an operator name as its owner needs data (kitBuffKey resolves it)`);
  return { owner, id: key.slice(at + 1) };
}

/** The modifiers of kit buff `spec` (KitBuffKey's spec: owner:id, the owner checked). */
export function kitBuffModifiers(modifiers: readonly Pick<Modifier, "kitBuff" | "value">[] | undefined, spec: string, data?: Pick<GameData, "operators">): Pick<Modifier, "kitBuff" | "value">[] {
  const { owner, id } = kitBuffSpec(spec, data);
  return (modifiers ?? []).filter((m) => m.kitBuff?.owner === owner && m.kitBuff.id === id);
}

/** Whether the modifiers carry kit buff `spec` (owner:id, the owner checked). */
export function hasKitBuff(modifiers: readonly Pick<Modifier, "kitBuff" | "value">[] | undefined, spec: string, data?: Pick<GameData, "operators">): boolean {
  return kitBuffModifiers(modifiers, spec, data).length > 0;
}

/** The summed value of kit buff `spec`'s modifiers (owner:id, the owner checked; 0 when none). */
export function kitBuffValue(modifiers: readonly Pick<Modifier, "kitBuff" | "value">[] | undefined, spec: string, data?: Pick<GameData, "operators">): number {
  return kitBuffModifiers(modifiers, spec, data).reduce((s, m) => s + m.value, 0);
}
