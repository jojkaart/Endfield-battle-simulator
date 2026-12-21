// What a battle log lists, as the damage pipeline's modifiers: the log's effects per hit kind (decorate masks, skill
// types from BuffData), counted as the game counts instances (stacking keys, caps), the team's panels and food. The
// log check (logcheck.ts) takes from these only what the engine doesn't model, and compares the rest with the engine.

import { allActions, applyBuff, attrModifier, computeStats, DEFAULT_STAT_OPTIONS, effectiveKit, foodOf, readingDoesNotApply, SNAPSHOT_ZONES, triggerSkillId, type Build, type Element, type GameData, type Modifier, type OperatorKit, type ReactionKind, type SkillType, type StatPanel, type Zone } from "@efsim/engine";
import { isBuffFileListed, readBuffFile, type RawBuffFile } from "@efsim/data";
import { fixtureData, readsIn, runVersion, type RunVersion } from "./fixturedata.ts";
import { type LogEffect, type LogFixture, type LogHit } from "./zmdlogs.ts";

/** buffSkillType's answers by game version, then buff id (no key string per call, round 83); nothing invalidates them. */
const skillTypeCache = new Map<string, Map<string, SkillType | null>>();

/**
 * Logged effects say zone and element but not skill type. A buff's own
 * attribute modifiers do (attribute 17 = basic attack DMG), so the filter
 * comes from its BuffData file when there is one (the run's game version's: RunVersion).
 */
export function buffSkillType(at: RunVersion, buffId: string): SkillType | null {
  const version = runVersion(at);
  let types = skillTypeCache.get(version);
  if (types === undefined) skillTypeCache.set(version, (types = new Map()));
  let result = types.get(buffId);
  if (result === undefined) types.set(buffId, (result = buffFileSkillType(at, buffId)));
  return result;
}
function buffFileSkillType(at: RunVersion, buffId: string): SkillType | null {
  if (!isBuffFileListed(buffId)) return null;
  const types = new Set(
    (buffFile(at, buffId)?.attributeModifiers ?? []).map((m) => attrModifier(m.attr, 0, "")?.skillType).filter((t) => t !== undefined),
  );
  return types.size === 1 ? ([...types][0] as SkillType) : null;
}

/** What kind of damage a hit is, for buffs limited to some kinds (BuffData decorate masks). */
export type HitCategory = SkillType | "none" | ReactionKind;

/**
 * Decorate-mask bits whose meaning is established: the skill types (from
 * SkillData DamageActions: basic attacks 128, battle skill 256, ultimate
 * 512, combo 8192) and Arts Burst (33554432: Typhoeus's combo debuff only
 * raises bursts, btl_upload_dbaee23b801d).
 */
const MASK_BITS: Readonly<Record<string, number>> = { basic: 128, battle: 256, ultimate: 512, combo: 8192, burst: 33554432 };
const KNOWN_MASK = Object.values(MASK_BITS).reduce((a, b) => a | b, 0);

/**
 * The read BuffData files by game version, then buff id (a two-level map: a
 * key string built per call had been 150 MB of c77c's check, round 83).
 * Nothing invalidates it: a kept version's files never change in a process.
 */
const buffCache = new Map<string, Map<string, RawBuffFile | null>>();
/** A BuffData file of the run's game version (RunVersion: its data or its fixture), or null; once per version and id. */
export function buffFile(at: RunVersion, buffId: string): RawBuffFile | null {
  const version = runVersion(at);
  let files = buffCache.get(version);
  if (files === undefined) buffCache.set(version, (files = new Map()));
  let file = files.get(buffId);
  if (file === undefined) files.set(buffId, (file = readListedBuffFile(at, buffId)));
  return file;
}
/** buffFile's read on a miss, apart: a closure over buffFile's parameters would build its context at every call. */
function readListedBuffFile(at: RunVersion, buffId: string): RawBuffFile | null {
  return isBuffFileListed(buffId) ? readsIn(at, () => readBuffFile(buffId)) : null;
}

/** Whether a buff's damage modifiers reach this kind of hit. Masks with unknown bits or other check types aren't filtered. */
export function maskReaches(at: RunVersion, buffId: string, category: HitCategory | null): boolean {
  const m = buffFile(at, buffId)?.damageMask;
  if (!m || m.checkType !== 2 || (m.mask & ~KNOWN_MASK) !== 0 || category === null) return true;
  return ((MASK_BITS[category] ?? 0) & m.mask) !== 0;
}

/**
 * Logged instances as the game counts them: a priority-keyed buff
 * (stackingType 1, "effects of the same name don't stack") counts only its
 * strongest instance, and a buff with a literal maximum stack count counts at
 * most that many.
 */
/** A cap the applying skill sets (BuffData useMaxStackCntKey), when the checker can find that skill: null if not. */
export type StackCap = (buffId: string, key: string) => number | null;

/**
 * Caps from the team's sources: the skill that applies a buff is taken to be
 * the source whose ID, without its `sk_` / `passive_` prefix and
 * underscores, starts the buff's ID without `buff_` (passive_equipsuit_spellburst01
 * → buff_equipsuit_spellburst_01_physpellup; sk_wpn_lance_0014 →
 * buff_wpn_lance_0014_damageup).
 */
export function teamStackCaps(panels: readonly StatPanel[]): StackCap {
  // The answers by buff id, then key (round 83: every call normalised every panel source's id again, 2.9 KB a call,
  // eight calls a landing in c77c's check). Nothing invalidates it: the panels are the closure's, never changed after.
  const answers = new Map<string, Map<string, number | null>>();
  return (buffId, key) => {
    let byKey = answers.get(buffId);
    if (byKey === undefined) answers.set(buffId, (byKey = new Map()));
    let cap = byKey.get(key);
    if (cap === undefined) byKey.set(key, (cap = prefixCap(panels, buffId, key)));
    return cap;
  };
}
function normSourceId(id: string): string {
  return id.replace(/^(sk_|passive_|buff_)/, "").replace(/_/g, "");
}
/** teamStackCaps's answer: the value of `key` in the first panel source whose id prefixes the buff's. */
function prefixCap(panels: readonly StatPanel[], buffId: string, key: string): number | null {
  const b = normSourceId(buffId);
  for (const p of panels) for (const [id, bb] of Object.entries(p.sources)) if (b.startsWith(normSourceId(id)) && bb[key] !== undefined) return bb[key] as number;
  return null;
}

/** The skill that applies one of a kit's buffs (a hit's skill or a trigger's source), as kitBuffModifiers finds it. */
export function kitBuffSource(kit: OperatorKit, buffId: string): string | undefined {
  return (
    kit.skills.find((s) => s.hits.some((h) => h.buffs?.some((a) => a.buff === buffId)))?.skillId ??
    kit.triggers.filter((t) => allActions(t.do).some((a) => a.kind === "buff" && a.buff === buffId)).map((t) => triggerSkillId(kit.operator, t))[0]
  );
}

/**
 * Caps of layered buffs whose applying skill the ID prefix doesn't find
 * (batch 4 L2: buff_equipsuit_critsuitatk_01 comes from
 * passive_equipsuit_critsuit_01, buff_equipsuit_poisedmg_01_damagebuff from
 * passive_equipsuit_poisebreak_01): after the prefix rule (teamStackCaps,
 * whose answers stand), the kit buff that stands for the game buff
 * (KitBuff.gameBuff) in a team member's kit, what it wears included: its
 * maximum layers (or kept instances) valued from the skill that applies it
 * in the kit. Null when neither knows.
 */
export function kitStackCaps(data: GameData, panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>): StackCap {
  const byPrefix = teamStackCaps([...panels.values()].map((m) => m.panel));
  const cache = new Map<string, number | null>();
  const fromKits = (buffId: string): number | null => {
    for (const { build, panel } of panels.values()) {
      const kit = effectiveKit(data, build);
      for (const def of kit?.buffs ?? []) {
        if (def.gameBuff !== buffId || !kit) continue;
        const source = kitBuffSource(kit, def.id);
        if (!source) continue;
        try {
          const b = applyBuff(data, build, panel, source, def, 0);
          const cap = b?.maxLayers ?? (b?.maxInstances ? b.maxInstances : undefined);
          if (cap !== undefined) return cap;
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e; // its values need a fight
        }
      }
    }
    return null;
  };
  return (buffId, key) => {
    const prefix = byPrefix(buffId, key);
    if (prefix !== null) return prefix;
    if (!cache.has(buffId)) cache.set(buffId, fromKits(buffId));
    return cache.get(buffId) ?? null;
  };
}

export function countedInstances(at: RunVersion, effects: readonly LogEffect[], cap: StackCap = () => null): LogEffect[] {
  // Groups by a scan of the groups so far, not a Map by a key string built per effect, each group growing in place; a
  // group of one isn't sorted or copied, and the kept ones are pushed one by one (round 83: the key strings, the Map,
  // every effect's copy of its group and every group's sort, slice and spread were 32 KB a call in a log check, a
  // call per hit). The same instances in the same order: groups in their first effect's order (a group is the same
  // stacking key or buff, zone and element, as the key was), each strongest first (a stable sort), its first `limit`
  // (slice's reading of it).
  const groups: { readonly keyed: boolean; readonly name: string; readonly zone: Zone; readonly element: Element | null; readonly list: LogEffect[] }[] = [];
  for (const e of effects) {
    // Strongest-only buffs of different files with one stacking key are one buff (BuffData stackingKey).
    const st = buffFile(at, e.buff)?.stacking;
    const keyed = st?.type === 1 && !!st.key;
    const name = keyed ? (st.key as string) : e.buff;
    let g: LogEffect[] | undefined;
    for (const x of groups) {
      if (x.keyed === keyed && x.name === name && x.zone === e.zone && x.element === e.element) {
        g = x.list;
        break;
      }
    }
    if (g) g.push(e);
    else groups.push({ keyed, name, zone: e.zone, element: e.element, list: [e] });
  }
  const out: LogEffect[] = [];
  for (const { list: g } of groups) {
    const first = g[0] as LogEffect;
    const stacking = buffFile(at, first.buff)?.stacking;
    const sorted = g.length > 1 ? g.sort((a, b) => b.value - a.value) : g;
    const keyed = stacking?.maxStacksKey ? cap(first.buff, stacking.maxStacksKey) : null;
    const limit = stacking?.type === 1 ? 1 : (stacking?.maxStacks ?? keyed ?? sorted.length);
    for (const e of limit >= sorted.length ? sorted : sorted.slice(0, limit)) out.push(e);
  }
  return out;
}

/**
 * The elements a logged effect acts on: the log's own element, or, where the log lists none, the elements its game
 * buff's damage modifiers reach (RawBuffFile.damageElements: Hard 27's stage Electrification, Arts DMG Taken listed
 * without an element, reaches the four Arts elements only); null (every element) when neither says.
 */
export function effectElements(at: RunVersion, e: LogEffect): readonly Element[] | null {
  if (e.element) return [e.element];
  return buffFile(at, e.buff)?.damageElements ?? null;
}

/** The log's effects as modifiers, counted and filtered by their BuffData files of the run's game version (RunVersion). */
export function logModifiers(at: RunVersion, effects: readonly LogEffect[], category: HitCategory | null = null, cap?: StackCap): Modifier[] {
  // Loops, no flatMap and no closure per effect (round 83); the same modifiers in the same order, keys included.
  const reaching: LogEffect[] = [];
  for (const e of effects) if (maskReaches(at, e.buff, category)) reaching.push(e);
  const out: Modifier[] = [];
  for (const e of countedInstances(at, reaching, cap)) {
    const skillType = buffSkillType(at, e.buff);
    const elements = effectElements(at, e);
    if (elements === null) out.push(logModifier(e, null, skillType));
    else for (const element of elements) out.push(logModifier(e, element, skillType));
  }
  return out;
}
function logModifier(e: LogEffect, element: Element | null, skillType: ReturnType<typeof buffSkillType>): Modifier {
  return {
    zone: e.zone,
    value: e.value,
    ...(element ? { element } : {}),
    ...(skillType ? { skillType } : {}),
    source: `log buff ${e.buff}`,
    gameBuff: e.buff,
  };
}


/**
 * Corrosion's resistance shred, which the log lists without a value: from a
 * Nature burst (natural_natural_corrupt_do) or a Nature reaction onto another
 * infliction (natural_<element>_triggered; newer logs name the reaction
 * buff_common_natural_triggered, without the consumed element: reactioncheck.ts).
 * Both modify attributes 94–98.
 */
export function isCorrosionBuff(buff: string): boolean {
  return buff === "buff_common_natural_natural_corrupt_do" || /^buff_common_natural(_(fire|pulse|cryst))?_triggered$/.test(buff);
}

/**
 * Food buffs in a log check. Logs don't record a build's food (Build.food),
 * so a fixture's food is set by hand (with a provenance note). Its lines are
 * in the member's panel for its duration from the fight's start (the panel
 * without it afterwards: `at`); a food buff the log does list on a hit
 * (percentage foods: 40d9's Bottled Duskberry Juice, b7b3's Jakub's Legacy)
 * is dropped from the hit's effects when it is the hitter's food
 * (withoutOwnFood), so setting the food doesn't count it twice. Those two
 * fixtures leave food out: the log already lists it.
 */
export function teamPanels(data: GameData, fx: LogFixture): {
  readonly panels: ReadonlyMap<string, { readonly build: Build; readonly panel: StatPanel }>;
  /** A member's build and panel at a hit's time (ms). */
  readonly at: (operator: string, t: number) => { readonly build: Build; readonly panel: StatPanel } | undefined;
} {
  data = fixtureData(data, fx);
  const panels = new Map(fx.team.map((b) => [b.operator, { build: b, panel: computeStats(data, b) }]));
  const ends = new Map(fx.team.flatMap((b) => {
    const food = foodOf(data, b);
    return food ? [[b.operator, { ms: food.duration * 1000, member: { build: b, panel: computeStats(data, b, { ...DEFAULT_STAT_OPTIONS, withoutFood: true }) } }] as const] : [];
  }));
  return {
    panels,
    at: (operator, t) => {
      const end = ends.get(operator);
      return end && t >= end.ms ? end.member : panels.get(operator);
    },
  };
}

/**
 * An enemy's own buff on its attacker's side (an ATK, DMG or crit line of a `buff_eny_…` entry no team member gave):
 * the log lists the target's buffs at a hit, and these act on the enemy's attacks, never on the hit. e49e's
 * buff_eny_0055_hscrane_skill2_atk_up (ATK +0.2, 92.1–108.2 s: every operator ×0.80–0.87 with it read as theirs) and
 * aff7's buff_eny_0023_aghornb_hdg001_assult_atk_up (Hard 1's "the remaining enemies continuously gain ATK" after the
 * first of two dies, +0.02 from 23.4 s: every operator ×0.988). Round 28, the 1.7 builds branch.
 */
export function isEnemyOwnAttackerEffect(e: LogEffect): boolean {
  return e.buff.startsWith("buff_eny_") && (e.source === undefined || e.source === null || e.source.startsWith("eny_")) && SNAPSHOT_ZONES.has(e.zone);
}

/**
 * A hit without the logged effects that are its hitter's food buffs, which the hitter's panel has (teamPanels), nor
 * the enemy's own attacker-side buffs (isEnemyOwnAttackerEffect): the effects every reading of the hit takes from the log.
 */
export function withoutOwnFood(data: GameData, fx: LogFixture, hit: LogHit): LogHit {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === hit.operator);
  const food = build ? foodOf(data, build) : null;
  const own = new Set(food && hit.t < food.duration * 1000 ? food.buffs.map((b) => b.buffId) : []);
  const keep = (e: LogEffect) => !own.has(e.buff) && !isEnemyOwnAttackerEffect(e);
  if (hit.effects.every(keep) && hit.boundaryEffects.every(keep)) return hit;
  return { ...hit, effects: hit.effects.filter(keep), boundaryEffects: hit.boundaryEffects.filter(keep) };
}

/** Above this many boundary buffs (64 subsets), only none or all are tried. A burst that triggers its wearer's weapon and gear-set buffs has six (fixtures/zmdlogs-dbaee23b801d.json t=8391). */
const MAX_BOUNDARY_SUBSET = 6;

/** Effects with repeats of the same buff, zone, element and value kept once. */
export function collapseRepeats(effects: readonly LogEffect[]): LogEffect[] {
  const seen = new Set<string>();
  return effects.filter((e) => {
    const k = `${e.buff}|${e.zone}|${e.element}|${e.value}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Above this many combinations of instance counts of repeated boundary buffs, only one buff at a time takes a count between none and all. */
const MAX_BOUNDARY_COUNTS = 64;

/**
 * Subsets of the buffs starting or ending at the hit (grouped by buff, since
 * a buff's effects go together). A buff listed twice with the same effects
 * may be one instance ending as its refresh starts (zmdlogs-b7b3762d5da8
 * t=5688: the Vulnerable susceptibilities), so each subset with such repeats
 * is also tried with them counted once.
 *
 * With `repeats`, instead the readings where a buff listed several times
 * (n instances: its most repeated zone and element) has 1 up to n - 1 of
 * them (its first k effects of each zone and element), in every
 * combination with the other buffs' counts (above MAX_BOUNDARY_COUNTS, one
 * buff at a time, the others none or all): several crits at one instant
 * start several layers, and each hit there sees a different count
 * (fixtures/zmdlogs-4e5e1390085e.json t=13314: three Lupine Scarlet
 * layers, two hits used two of them).
 * Readings that give effects an earlier one gave are left out.
 */
export function boundarySubsets(effects: readonly LogEffect[], repeats = false): { effects: LogEffect[]; label: string | null }[] {
  const buffs = [...new Set(effects.map((e) => e.buff))];
  if (buffs.length === 0) return repeats ? [] : [{ effects: [], label: null }];
  const pick = (chosen: string[]) => {
    const picked = effects.filter((e) => chosen.includes(e.buff));
    const label = chosen.length === 0 ? null : chosen.length === buffs.length ? "boundary buffs applied" : `boundary buffs applied: ${chosen.join(", ")}`;
    const once = collapseRepeats(picked);
    return once.length < picked.length ? [{ effects: picked, label }, { effects: once, label: `${label} (refreshed instances once)` }] : [{ effects: picked, label }];
  };
  const subsets = buffs.length > MAX_BOUNDARY_SUBSET ? [...pick([]), ...pick(buffs)] : Array.from({ length: 1 << buffs.length }, (_, mask) => pick(buffs.filter((_, i) => mask & (1 << i)))).flat();
  if (!repeats) return subsets;
  if (buffs.length > MAX_BOUNDARY_SUBSET) return [];
  const key = (e: LogEffect) => `${e.zone}|${e.element}`;
  const instances = buffs.map((b) => {
    const n = new Map<string, number>();
    for (const e of effects) if (e.buff === b) n.set(key(e), (n.get(key(e)) ?? 0) + 1);
    return Math.max(...n.values());
  });
  if (instances.every((n) => n <= 1)) return [];
  // Count vectors: each buff 0..n instances, at least one strictly between.
  let vectors: number[][] = [[]];
  for (const n of instances) vectors = vectors.flatMap((v) => Array.from({ length: n + 1 }, (_, k) => [...v, k]));
  const between = (v: number[]) => v.filter((k, i) => k > 0 && k < (instances[i] as number)).length;
  const total = instances.reduce((p, n) => p * (n + 1), 1);
  vectors = vectors.filter((v) => between(v) >= 1 && (total <= MAX_BOUNDARY_COUNTS || between(v) === 1));
  const sig = (es: readonly LogEffect[]) => JSON.stringify(es.map((e) => [e.buff, e.zone, e.element, e.value]).sort());
  const seen = new Set(subsets.map((s) => sig(s.effects)));
  const out: { effects: LogEffect[]; label: string | null }[] = [];
  for (const v of vectors) {
    const taken = new Map<string, number>();
    const picked = effects.filter((e) => {
      const i = buffs.indexOf(e.buff);
      const k = `${e.buff}|${key(e)}`;
      const n = taken.get(k) ?? 0;
      taken.set(k, n + 1);
      return n < (v[i] as number);
    });
    const s = sig(picked);
    if (seen.has(s)) continue;
    seen.add(s);
    const parts = buffs.flatMap((b, i) => ((v[i] as number) === 0 ? [] : (v[i] as number) === instances[i] ? [b] : [`${b} ×${v[i]} of ${instances[i]}`]));
    out.push({ effects: picked, label: `boundary buffs applied: ${parts.join(", ")}` });
  }
  return out;
}
