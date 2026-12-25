// efsim kit-census: kit features per operator.

import { compileSkill, rawKitFile, unloggedAttachedBuffs } from "@efsim/data";
import { allActions, type GameData, type OperatorKit } from "@efsim/engine";
import { buffFile } from "@efsim/logs";
import { command } from "../command.ts";
import { formatCensus, kitCensus } from "../census.ts";
import { buffCreators, type Creators } from "../gamedata.ts";

/**
 * From the compiled kits: the triggers' cooldowns by the game's mechanism behind each (KitTrigger.cooldownFrom and
 * cooldownClock; cooldown-clock report point 3), and the kit buffs that likely need a loggedAs (kits.ts
 * unloggedAttachedBuffs; backlog after round 11 point 9), and those whose game buff only disabled actions create
 * (deadKitBuffs).
 */
export function compiledCensus(data: GameData, creators: ReadonlyMap<string, Creators> = buffCreators()): string {
  const kits = [...Object.values(data.kits.operators), ...Object.values(data.kits.equipment)];
  const counts = new Map<string, number>();
  for (const k of kits) {
    for (const t of k.triggers) {
      if (t.cooldown === undefined) continue;
      const kinds = [...new Set((t.cooldownFrom ?? []).map((x) => x.kind))].sort().join("+");
      const key = `${t.cooldownClock === "world" ? "world" : "raw"}: ${kinds || (t.cooldownClock === "world" ? "the kit's own (no mechanism in the data)" : "no mechanism in the data")}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const out = ["Trigger cooldowns by clock and the game's mechanism (globalCd: AddGlobalCDTimer; cdBuff: a _cd buff; marker: CreateTimedMarker):", ...[...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${String(n).padStart(3)}  ${k}`)];
  const missing = unloggedAttachedBuffs(data.kits);
  out.push(missing.length ? "Kit buffs that likely need a loggedAs (their game buff has no modifier; a source attaches one that has):" : "Kit buffs that likely need a loggedAs: none");
  for (const m of missing) out.push(`  ${m.kit} ${m.buff} (game buff ${m.gameBuff}): ${m.attached.join(", ")}`);
  // Before the dead kit buffs, which stay the last section (CLAUDE.md "Operator kits" names it so).
  out.push(...layeredLines(data));
  out.push(...clockLines(data));
  out.push(...flightLines(data));
  const dead = deadKitBuffs(data, creators);
  out.push(dead.length ? "Kit buffs whose game buff only disabled actions create (isEnable false: a dead effect in the kit?):" : "Kit buffs whose game buff only disabled actions create: none");
  for (const d of dead) out.push(`  ${d.kit} ${d.buff} (game buff ${d.gameBuff}): created only in ${d.disabled.join(", ")}`);
  return out.join("\n");
}

/**
 * The layered kit buffs (maxStacks) by their game buff's BuffData stackingType (round 24, the overlap-clock report
 * point 2: which of them could be a clock of the hidden holds took a scratch script over data.kits): only stackingType
 * 11 (layers on their own timers, listed apart) is one (packages/logs holds.ts notAClock).
 */
export function layeredLines(data: GameData): string[] {
  const by = new Map<string, string[]>();
  for (const [kit, k] of [...Object.entries(data.kits.operators), ...Object.entries(data.kits.equipment)]) {
    for (const b of k.buffs) {
      if (b.maxStacks === undefined) continue;
      const type = b.gameBuff ? buffFile(data, b.gameBuff)?.stacking?.type : undefined;
      const key = b.gameBuff ? `stackingType ${type ?? "unknown"}` : "no game buff";
      by.set(key, [...(by.get(key) ?? []), `${kit}:${b.id}`]);
    }
  }
  return ["Layered kit buffs (maxStacks) by their game buff's BuffData stackingType (a clock of the hidden holds only at 11: holds.ts notAClock):", ...[...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([k, xs]) => `  ${String(xs.length).padStart(3)}  ${k}: ${xs.sort().join(", ")}`)];
}

/** An operator kit's timers by the clock they run on (kitTimers). */
export interface KitTimers {
  /** The world's clock (time stops, slow-downs and world holds hold it): timed kit buffs, hits on it, triggers' cooldowns on it. */
  readonly world: { readonly buffs: readonly string[]; readonly hits: readonly string[]; readonly cooldowns: readonly string[] };
  /** The operator's own clock (its stops and slow-downs don't hold it; a teammate's do): its triggers' delayed actions. */
  readonly owner: readonly string[];
  /** The enemy's clock: hits that land a delay after their frame (KitHit.enemyDelay). */
  readonly enemy: readonly string[];
}

/**
 * An operator kit's timers by clock (round 70, the round-68-engine report point 3: a world-hold test passed vacuously
 * on Laevatain's battle skill, which puts nothing on the world's clock alone, and finding Antal took a search of the kit
 * files). The world's: every kit buff with a duration (clock.ts shiftWorld moves every buff), a hit on the world's clock
 * (KitHit.world, a trigger's `world` hits) and a trigger's cooldown there (KitTrigger.cooldownClock); the owner's: a
 * trigger's delayed actions (KitTrigger.delay: scheduled on the operator's clock); the enemy's: a hit's enemyDelay. A
 * skill's own hits run on its caster's clock and aren't listed.
 */
export function kitTimers(kit: Pick<OperatorKit, "buffs" | "skills" | "triggers">): KitTimers {
  const triggerHits = kit.triggers.flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "hits" ? a.hits.map((h) => ({ h, world: a.world === true, at: `${t.id}:${h.id}` })) : [])));
  // A skill's hit by its skill's short id (Typhoeus's `area` is two skills'), a trigger's by its trigger.
  const skillHits = kit.skills.flatMap((s) => s.hits.map((h) => ({ h, world: h.world === true, at: `${s.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}:${h.id}` })));
  const hits = [...skillHits, ...triggerHits];
  const ids = (xs: readonly { readonly at: string }[]) => [...new Set(xs.map((x) => x.at))];
  return {
    world: {
      buffs: kit.buffs.filter((b) => b.duration !== undefined && b.duration !== 0).map((b) => b.id),
      hits: ids(hits.filter((x) => x.world)),
      cooldowns: kit.triggers.filter((t) => t.cooldown !== undefined && t.cooldownClock === "world").map((t) => t.id),
    },
    owner: kit.triggers.filter((t) => (t.delay ?? 0) > 0).map((t) => t.id),
    enemy: ids(hits.filter((x) => x.h.enemyDelay !== undefined)),
  };
}

/** The ids of a list, the first `n` and a count of the rest. */
const some = (xs: readonly string[], n = 6) => `${xs.slice(0, n).join(", ")}${xs.length > n ? `, … ${xs.length - n} more` : ""}`;

/** kit-census's "Kit timers by clock" section: per clock, each operator with something on it (kitTimers). */
export function clockLines(data: GameData): string[] {
  const ops = Object.entries(data.kits.operators)
    .map(([id, k]) => ({ name: `${data.operators[id]?.name ?? id} (${id})`, t: kitTimers(k) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const world = ops.flatMap(({ name, t }) => {
    const parts = [...(t.world.buffs.length ? [`buffs ${some(t.world.buffs)}`] : []), ...(t.world.hits.length ? [`hits ${some(t.world.hits)}`] : []), ...(t.world.cooldowns.length ? [`cooldowns ${some(t.world.cooldowns)}`] : [])];
    return parts.length ? [`    ${name}: ${parts.join("; ")}`] : [];
  });
  const owner = ops.flatMap(({ name, t }) => (t.owner.length ? [`    ${name}: delayed triggers ${some(t.owner)}`] : []));
  const enemy = ops.flatMap(({ name, t }) => (t.enemy.length ? [`    ${name}: hits ${some(t.enemy)}`] : []));
  return [
    "Kit timers by clock (a clock or hold test picks a kit with something on the clock it holds, or it passes vacuously; a skill's own hits run on its caster's clock):",
    "  the world's clock (time stops, slow-downs and world holds: holdWorld, TimelineScenario.clockHolds `world`): timed kit buffs, hits on it (KitHit.world, a trigger's world hits), trigger cooldowns on it",
    ...(world.length ? world : ["    none"]),
    "  the operator's own clock (a teammate's stops hold it, its own don't): its triggers' delayed actions (KitTrigger.delay)",
    ...(owner.length ? owner : ["    none"]),
    "  the enemy's clock: hits landing a delay after their frame (KitHit.enemyDelay)",
    ...(enemy.length ? enemy : ["    none"]),
  ];
}

/** A kit hit that flies and stands on its launch frame. */
export interface LaunchLanding {
  readonly operator: string;
  readonly skill: string;
  readonly hit: string;
  readonly frames: readonly number[];
}

/**
 * The hits a LaunchProjectile throws that land on the frame it throws them (round 129, the round-128-refused-presses
 * report point 2): the data has no speed for a projectile, so such a frame says "no flight", which is right only where
 * the logs say so. Left out: a hit whose note names the measurement (scripts/probes/timing/flight-times.ts), and one
 * a buff or an entity the skill makes launches later (no launch frame of the skill's own to compare with).
 */
export function launchLandings(data: GameData, raw: (operator: string) => unknown = (id) => rawKitFile(id).raw): LaunchLanding[] {
  return Object.entries(data.kits.operators).flatMap(([operator, kit]) => {
    const flying = kit.skills.filter((s) => s.hits.some((h) => h.travels));
    if (!flying.length) return [];
    const skills = (raw(operator) as { skills?: { skillId: string; hits?: { id: string; note?: string }[] }[] }).skills ?? [];
    return flying.flatMap((s) => {
      const landings = compileSkill(s.skillId)?.landings ?? [];
      const notes = skills.find((x) => x.skillId === s.skillId)?.hits ?? [];
      return s.hits.flatMap((h) => {
        if (!h.travels || !h.frames?.length || notes.some((x) => x.id === h.id && x.note?.includes("flight-times.ts"))) return [];
        const launches = new Set(landings.filter((l) => h.events.includes(l.file)).flatMap((l) => /^LaunchProjectile@(\d+)/.exec(l.via[0] ?? "")?.[1] ?? []).map(Number));
        return h.frames.every((f) => launches.has(f)) ? [{ operator, skill: s.skillId, hit: h.id, frames: h.frames }] : [];
      });
    });
  });
}

/** kit-census's "Projectiles that land on their launch frame" section: per operator, each skill's hits (launchLandings). */
export function flightLines(data: GameData): string[] {
  const by = new Map<string, Map<string, string[]>>();
  for (const x of launchLandings(data)) {
    const skills = by.get(x.operator) ?? new Map<string, string[]>();
    const short = x.skill.replace(/^chr_\d+_[a-z0-9]+_/, "");
    skills.set(short, [...(skills.get(short) ?? []), `${x.hit}@${some(x.frames.map(String), 4)}`]);
    by.set(x.operator, skills);
  }
  return [
    `Projectiles that land on their launch frame (the data has no speed for them; measure the flight with scripts/probes/timing/flight-times.ts and name it in the hit's note, also where it is too short to tell)${by.size ? ":" : ": none"}`,
    ...[...by].map(([op, skills]) => `  ${data.operators[op]?.name ?? op}: ${[...skills].map(([s, hits]) => `${s} ${hits.join(" ")}`).join("; ")}`).sort(),
  ];
}

/**
 * The kit buffs (operators' and equipment's) whose game buff the data creates only in disabled actions (buffCreators:
 * some create action names it, none of them enabled): a kit modelling an effect the game switched off (round 17, the
 * Zhuang Fangyi and Liino report point 4). A game buff no create action names (made by a skill itself, a trigger's
 * own buff) isn't judged.
 */
export function deadKitBuffs(data: GameData, creators: ReadonlyMap<string, Creators>): { readonly kit: string; readonly buff: string; readonly gameBuff: string; readonly disabled: readonly string[] }[] {
  const kits = [...Object.entries(data.kits.operators), ...Object.entries(data.kits.equipment)];
  return kits.flatMap(([kit, k]) =>
    k.buffs.flatMap((b) => {
      const c = b.gameBuff !== undefined ? creators.get(b.gameBuff) : undefined;
      return c && c.enabled === 0 && c.disabled.length ? [{ kit, buff: b.id, gameBuff: b.gameBuff as string, disabled: c.disabled }] : [];
    }),
  );
}

export default command({
  name: "kit-census",
  usage: `  efsim kit-census                        Kit features per operator, for the review after each new kit; then the
                                          triggers' cooldowns by clock and game mechanism, the kit buffs that
                                          likely need a loggedAs (a cast-attached buff with the modifier), the
                                          layered kit buffs by their game buff's stackingType (a clock of the
                                          hidden holds only at 11), each operator's timers by clock (the world's:
                                          timed buffs, world hits and cooldowns; its own: delayed triggers; the
                                          enemy's: delayed hits; a clock test's kit), the projectiles that land
                                          on their launch frame with no measured flight, and those whose game buff
                                          only disabled actions create (a dead effect)
`,
  options: {},
  run: (ctx) => `${formatCensus(kitCensus())}\n\n${compiledCensus(ctx.data())}`,
});
