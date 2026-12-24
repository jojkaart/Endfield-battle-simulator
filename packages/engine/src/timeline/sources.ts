// What makes damage, by name: a skill's kind, a talent, a weapon, a gear set or a status (docs/design/rules.md "The
// contribution report"). The rule runs of both engines, the contribution report and its words read these keys.

import { wornEquipment } from "../stats.ts";
import type { ArtsElement } from "../reactions.ts";
import { REACTION_OF } from "../status.ts";
import { triggerSkillId, type KitTrigger } from "../events.ts";
import type { GameData } from "../model.ts";
import type { LandedHit, TimelineContext, TimelineState } from "./state.ts";

/** A status's name from what its landing is of (computeReaction: skillId `reaction:<kind>`, hitId `<element>:<level>`). */
export function statusOfReaction(kind: string, element: string): string {
  if (kind === "reaction") return REACTION_OF[element as ArtsElement] ?? kind;
  return kind === "combustionTick" ? "combustion" : kind;
}

const sourceMaps = new WeakMap<TimelineContext, Map<string, Map<string, string>>>();

/**
 * An operator's own source keys by the skillId of the landings it can make without a cast: its kit skills (their kind),
 * its kit's triggers (a kit skill's kind where the trigger names one, else `talent:<skill or trigger id>`), and what it
 * wears (`weapon:<id>`, `gear:<set id>`).
 */
function sourceMap(ctx: TimelineContext, operator: string): Map<string, string> {
  let byOp = sourceMaps.get(ctx);
  if (!byOp) sourceMaps.set(ctx, (byOp = new Map()));
  let m = byOp.get(operator);
  if (m) return m;
  m = new Map();
  const kit = ctx.kits.get(operator);
  const kindOf = new Map((kit?.skills ?? []).map((s) => [s.skillId, s.kind as string]));
  for (const [id, kind] of kindOf) m.set(id, kind);
  const put = (t: KitTrigger, key: string) => {
    const id = triggerSkillId(operator, t);
    if (!m?.has(id)) m?.set(id, key);
  };
  for (const t of ctx.data.kits.operators[operator]?.triggers ?? []) put(t, t.skill !== undefined && kindOf.has(t.skill) ? (kindOf.get(t.skill) as string) : `talent:${t.skill ?? t.id}`);
  const build = ctx.builds.get(operator);
  if (build) {
    for (const id of wornEquipment(ctx.data, build)) {
      const prefix = build.weapon?.id === id ? "weapon" : "gear";
      for (const t of ctx.data.kits.equipment[id]?.triggers ?? []) put(t, `${prefix}:${id}`);
    }
  }
  byOp.set(operator, m);
  return m;
}

/**
 * What made a landing, as the source its own damage is credited to: its cast's skill kind (basic, battle, combo,
 * ultimate, finisher, dive), else the kit trigger behind it (a kit skill's kind where the trigger names one of the
 * operator's skills, `talent:<id>`, `weapon:<id>`, `gear:<set id>`), a status's damage (`status:<burst | combustion |
 * electrification | solidification | corrosion | lift | knockdown | crush | breach | shatter>`), else `other:<skillId>`.
 * PolicyRun.byKind's rows (round 75: its `triggered` row was all of these).
 */
export function hitSource(ctx: TimelineContext, st: TimelineState, h: Pick<LandedHit, "cast" | "operator" | "skillId" | "hitId">): string {
  const c = h.cast === undefined ? undefined : st.casts[h.cast];
  if (c) return sourceMap(ctx, c.operator).get(c.skill) ?? "other";
  if (h.skillId.startsWith("reaction:")) return `status:${statusOfReaction(h.skillId.slice("reaction:".length), h.hitId.split(":")[0] as string)}`;
  return skillSource(ctx, h.operator, h.skillId);
}

/** The same of a landing no cast made, by the skill or trigger it is of. */
export function skillSource(ctx: TimelineContext, operator: string, skillId: string): string {
  return sourceMap(ctx, operator).get(skillId) ?? `other:${skillId}`;
}

/** A source key's words (a contribution report's too: packages/lean contribution.ts; PolicyRun.byKind's kinds): its kind, or what it names with its kind. */
export function sourceLabel(data: GameData, operator: string, key: string): string {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  switch (kind) {
    case "weapon":
      return `weapon ${data.weapons[id]?.name ?? id}`;
    case "gear":
      return `gear ${data.gearSets[id]?.name ?? id}`;
    case "talent": {
      // The hit label of the trigger's first hit (its kit's words), else its id.
      const t = data.kits.operators[operator]?.triggers.find((x) => (x.skill ?? x.id) === id);
      const hit = t?.do.flatMap((a) => (a.kind === "hits" ? a.hits : []))[0];
      return `talent ${hit?.label ?? id}`;
    }
    case "buff": {
      const own = data.kits.operators[operator]?.buffs.find((b) => b.id === id);
      if (own) return `buff ${own.label}`;
      for (const eq of Object.values(data.kits.equipment)) {
        const b = eq.buffs.find((x) => x.id === id);
        if (!b) continue;
        const name = data.weapons[eq.id]?.name ?? data.gearSets[eq.id]?.name ?? eq.id;
        // A label naming its weapon or set already ("Arts DMG (Umbra of Frigid Eventide)") says it once.
        return b.label.includes(name) ? `buff ${b.label}` : `buff ${b.label} (${name})`;
      }
      return `buff ${id}`;
    }
    case "status":
      return `status ${id}`;
    case "status-effect":
      return `${id} (effect)`;
    case "stagger":
      return "Stagger";
    case "sp":
      return `SP from ${sourceLabel(data, operator, id)}`;
    case "sp-funded":
      return "given up to whoever gave the SP";
    case "energy":
      return `energy from ${sourceLabel(data, operator, id)}`;
    case "energy-funded":
      return "given up to whoever gave the energy";
    default:
      return key;
  }
}
