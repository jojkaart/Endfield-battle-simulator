// The contribution report (docs/design/rules.md "The contribution report"): how much of a fight's damage each operator
// is responsible for, its own hits and the share of every hit its buffs, debuffs, statuses and Stagger made, and from
// which source (a skill kind, a talent, a weapon, a gear set, a buff, a status). The credits of every landing sum to
// its damage, so an operator's credits over the fight sum, with the others', to landedTotal of its landings.
//
// A landing's damage is its base (its hitter's panel and skill, the enemy's defence and resistance, neutral factors)
// times one factor per damage zone (damage.ts Zones). The part above the base goes to the zones by each zone's log
// share (ln of the zone's factor with the credited modifiers over the zone without them, the logarithmic mean Divisia
// split: exact and order-free), and within a zone to its credited modifiers by their values (an additive zone), by
// ln(1 + v) (the multiplicative zone), or by a two-way Shapley split of the crit zone between crit rate and crit
// damage. Needs a run with TimelineScenario.attribution (the landings' inputs, a status landing's event, who dealt the
// Stagger).

import { atkAttributeBonus, percentOfLine, wornEquipment } from "../stats.ts";
import type { DamageOptions, HitDamage, Zones } from "../damage.ts";
import type { Modifier, Zone } from "../effects.ts";
import type { ArtsElement } from "../reactions.ts";
import { REACTION_OF, type ReactionStatus } from "../status.ts";
import { triggerSkillId, type KitTrigger } from "../events.ts";
import type { GameData } from "../model.ts";
import { landedHits } from "./hitlog.ts";
import { landingDamage } from "./landing.ts";
import type { LandedHit, ReactionRecord, TimelineContext, TimelineState } from "./state.ts";

/** One operator's credit from one source in the landings of one hitter (contributionOf). */
export interface ContributionCredit {
  /** Who gets the credit. */
  readonly operator: string;
  /** Where it comes from (contribution.ts source keys: hitSource's, `buff:<id>`, `status-effect:<status>`, `stagger`). */
  readonly source: string;
  /** Whose landings it is a part of. */
  readonly hitter: string;
  readonly damage: number;
}

export interface ContributionReport {
  /** The landings' total (landedTotal): the credits' sum. */
  readonly total: number;
  readonly credits: readonly ContributionCredit[];
  /** Damage of the landings the split couldn't recompute (no inputs; credited whole to their base's owners): 0 in a run with TimelineScenario.attribution. */
  readonly unsplit: number;
}

/** Who made a status or a Stagger, as weights (each applier by the stacks, levels or Stagger it gave). */
type Shares = ReadonlyMap<string, number>;

const one = (operator: string): Shares => new Map([[operator, 1]]);

function addShare(m: Map<string, number>, operator: string, w: number): void {
  if (w !== 0) m.set(operator, (m.get(operator) ?? 0) + w);
}

/** A status's name from a status landing's skillId (computeReaction: `reaction:<kind>`, hitId `<element>:<level>`). */
function statusOfReaction(kind: string, hitId: string): string {
  if (kind === "reaction") return REACTION_OF[hitId.split(":")[0] as ArtsElement] ?? kind;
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
 * PolicyRun.byKind's rows (round 74: its `triggered` row was all of these).
 */
export function hitSource(ctx: TimelineContext, st: TimelineState, h: Pick<LandedHit, "cast" | "operator" | "skillId" | "hitId">): string {
  const c = h.cast === undefined ? undefined : st.casts[h.cast];
  if (c) return sourceMap(ctx, c.operator).get(c.skill) ?? "other";
  if (h.skillId.startsWith("reaction:")) return `status:${statusOfReaction(h.skillId.slice("reaction:".length), h.hitId)}`;
  return sourceMap(ctx, h.operator).get(h.skillId) ?? `other:${h.skillId}`;
}

/** A source key's words (ContributionCredit.source, PolicyRun.byKind's kinds): its kind, or what it names with its kind. */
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
    default:
      return key;
  }
}

const STATUS_EFFECT = /^(Corrosion|Electrification|Breach) level /;

/** A Staggered modifier (damage.ts staggerModifier), its zoneScale'd copies too. */
const isStagger = (m: Modifier): boolean => m.source === "Staggered" || m.source.startsWith("Staggered × ");

/**
 * A modifier's credit: its owners and source (a kit buff's owner; a status's appliers; Stagger's dealers), or null for
 * a neutral one, which is part of the base (the panel, a hit's own skill bonuses, Link, a finisher's, the enemy's and
 * the stage's factors, a landed count's expectation, a follower's reach, the scenario's modifiers).
 */
interface Credited {
  readonly owners: Shares;
  readonly source: string;
}

/** Per landing: its zones' credited parts, as (owners, source, log share), and its base's fraction of its damage. */
interface Split {
  readonly baseFraction: number;
  readonly parts: readonly { readonly owners: Shares; readonly source: string; readonly fraction: number }[];
}

/** The zones a modifier zone feeds (damage.ts computeDamage). */
const ZONE_OF: Readonly<Record<Zone, keyof Zones>> = {
  atk: "atk",
  attribute: "atk",
  artsIntensity: "scale",
  damageBonus: "damageBonus",
  amp: "amp",
  susceptibility: "susceptibility",
  damageTaken: "damageTaken",
  multiplicative: "multiplicative",
  ignoreResistance: "resistance",
  critRate: "crit",
  critDamage: "crit",
};

/** A landing's damage options with an expected crit in place of a rolled one (a rolled crit is split as its expectation). */
function expectedOptions(o: DamageOptions): DamageOptions {
  if (o.crit === "never" || o.crit === "always" || o.crit === "expected") return o;
  const { critRoll: _roll, ...rest } = o;
  return { ...rest, crit: "expected" };
}

/** Splits a log share over weights; null when they sum to nothing. */
function byWeights<T>(items: readonly T[], weight: (x: T) => number, total: number): { item: T; share: number }[] | null {
  const ws = items.map(weight);
  const sum = ws.reduce((a, b) => a + b, 0);
  if (!(Math.abs(sum) > 1e-12)) return null;
  return items.map((item, i) => ({ item, share: (total * (ws[i] as number)) / sum }));
}

/**
 * One landing's split (contributionOf): the fraction of its damage that is its base, and each credited modifier's.
 * `credit` classifies a modifier (null: neutral). Null when the landing has no inputs to recompute.
 */
function splitLanding(ctx: TimelineContext, h: LandedHit, credit: (m: Modifier) => Credited | null): Split | null {
  const inputs = h.inputs;
  if (!inputs) return null;
  const opts = expectedOptions(inputs.options);
  const neutral = (opts.modifiers ?? []).filter((m) => credit(m) === null);
  const target = ctx.scenario.target;
  const all: HitDamage = landingDamage(ctx.data, target, inputs, opts);
  const base: HitDamage = landingDamage(ctx.data, target, inputs, { ...opts, modifiers: neutral });
  if (!(all.exact > 0) || !(base.exact > 0)) return { baseFraction: 1, parts: [] };
  const credited = all.modifiers.map((m) => ({ m, c: credit(m) })).filter((x): x is { m: Modifier; c: Credited } => x.c !== null);
  const parts: { owners: Shares; source: string; log: number }[] = [];
  // Stagger's multiplier is in both (DamageOptions.staggered): its own log share, out of the base.
  let baseExact = base.exact;
  for (const { m, c } of credited) {
    if (!isStagger(m)) continue;
    parts.push({ owners: c.owners, source: c.source, log: Math.log1p(m.value) });
    baseExact /= 1 + m.value;
  }
  let unexplained = 0;
  const zoneKeys = Object.keys(all.zones) as (keyof Zones)[];
  for (const z of zoneKeys) {
    const ratio = all.zones[z] / base.zones[z];
    const log = Math.log(ratio);
    if (!Number.isFinite(log)) return { baseFraction: 1, parts: [] };
    if (Math.abs(log) < 1e-12) continue;
    const members = credited.filter(({ m }) => !isStagger(m) && ZONE_OF[m.zone] === z);
    let shares: { item: { m: Modifier; c: Credited }; share: number }[] | null;
    if (z === "multiplicative") {
      shares = byWeights(members, ({ m }) => Math.log1p(m.value), log);
    } else if (z === "crit") {
      shares = critShares(members, all.modifiers, base.modifiers, log);
    } else if (z === "atk") {
      const a = inputs.panel.atk;
      const x0 = (a.operatorBase + a.weaponBase) * (1 + a.percent) + a.flat;
      const y0 = a.attributeBonus;
      shares = byWeights(members, ({ m }) => {
        if (m.zone === "atk") return (a.operatorBase + a.weaponBase) * m.value * y0;
        const attr = m.attr;
        if (attr === undefined) return 0;
        const line = inputs.panel.attrs[attr];
        const points = m.percent && line ? percentOfLine(m.value, line) : m.value;
        return x0 * (atkAttributeBonus(ctx.data, inputs.panel, a.floorAttributes, (x) => (x === attr ? points : 0)).attributeBonus - y0);
      }, log);
    } else {
      shares = byWeights(members, ({ m }) => m.value, log);
    }
    if (!shares) unexplained += log;
    else for (const { item, share } of shares) parts.push({ owners: item.c.owners, source: item.c.source, log: share });
  }
  // A zone no credited modifier explains (none should): part of the base.
  baseExact *= Math.exp(unexplained);
  const logTotal = parts.reduce((a, p) => a + p.log, 0);
  // The logarithmic mean of the damage and its base: each part's share of the difference is its log × it.
  const whole = baseExact * Math.exp(logTotal);
  const lmean = Math.abs(logTotal) < 1e-12 ? whole : (whole - baseExact) / logTotal;
  return { baseFraction: baseExact / whole, parts: parts.map((p) => ({ owners: p.owners, source: p.source, fraction: (p.log * lmean) / whole })) };
}

/**
 * The crit zone's log share between crit rate and crit damage (a two-way Shapley split of ln(1 + rate × damage)), then
 * within each by the credited modifiers' values.
 */
function critShares<T extends { m: Modifier }>(members: readonly T[], all: readonly Modifier[], base: readonly Modifier[], log: number): { item: T; share: number }[] | null {
  const sum = (mods: readonly Modifier[], zone: Zone) => mods.reduce((a, m) => a + (m.zone === zone ? m.value : 0), 0);
  const clamp = (r: number) => Math.min(1, Math.max(0, r));
  const r1 = clamp(sum(all, "critRate"));
  const r0 = clamp(sum(base, "critRate"));
  const c1 = sum(all, "critDamage");
  const c0 = sum(base, "critDamage");
  const f = (r: number, c: number) => Math.log(1 + r * c);
  const rate = 0.5 * (f(r1, c0) - f(r0, c0) + f(r1, c1) - f(r0, c1));
  const dmg = 0.5 * (f(r0, c1) - f(r0, c0) + f(r1, c1) - f(r1, c0));
  const whole = rate + dmg;
  if (!(Math.abs(whole) > 1e-15)) return null;
  const rates = byWeights(members.filter(({ m }) => m.zone === "critRate"), ({ m }) => m.value, (log * rate) / whole) ?? [];
  const dmgs = byWeights(members.filter(({ m }) => m.zone === "critDamage"), ({ m }) => m.value, (log * dmg) / whole) ?? [];
  const out = [...rates, ...dmgs];
  return out.length ? out : null;
}

/** Who made each status event (by record), and each status's effect over time, from a state's reaction records. */
interface StatusLedger {
  readonly byEvent: ReadonlyMap<ReactionRecord, { readonly status: string; readonly owners: Shares }>;
  /** Per status with a damage effect (Corrosion, Electrification, Breach): its applications in order, with their owners. */
  readonly effects: ReadonlyMap<string, readonly { readonly frame: number; readonly owners: Shares }[]>;
}

/**
 * The status ledger (contributionOf): a status's damage and effect go to the inflictions and statuses it was made from,
 * one share per stack: an Arts Burst to the stacks it bursts on (StatusEvent inflictionBy) and the hit that set it off;
 * a reaction to the consumed infliction's stacks and the forming hit, as are its Combustion ticks and its status's
 * effect; Crush and Breach to the Vulnerable stacks they consume and their hit; a Shatter to the Solidification's
 * makers and its hit; Lift and Knock Down to their hit.
 */
function statusLedger(st: TimelineState): StatusLedger {
  const byEvent = new Map<ReactionRecord, { status: string; owners: Shares }>();
  const effects = new Map<string, { frame: number; owners: Shares }[]>();
  const made = new Map<string, Shares>();
  let vulnerable: string[] = [];
  const withStacks = (stacks: readonly string[] | undefined, operator: string): Shares => {
    const m = new Map<string, number>();
    for (const by of stacks ?? []) addShare(m, by, 1);
    addShare(m, operator, 1);
    return m;
  };
  const effect = (status: string, frame: number, owners: Shares) => {
    const list = effects.get(status) ?? [];
    list.push({ frame, owners });
    effects.set(status, list);
  };
  for (const e of st.reactions) {
    switch (e.kind) {
      case "burst":
        byEvent.set(e, { status: "burst", owners: withStacks(e.inflictionBy, e.operator) });
        break;
      case "reaction": {
        const owners = withStacks(e.inflictionBy, e.operator);
        made.set(e.status, owners);
        byEvent.set(e, { status: e.status, owners });
        if (e.status === "corrosion" || e.status === "electrification") effect(e.status, e.frame, owners);
        break;
      }
      case "combustionTick":
        byEvent.set(e, { status: "combustion", owners: made.get("combustion") ?? one(e.operator) });
        break;
      case "vulnerable":
        vulnerable = vulnerable.slice(Math.max(0, vulnerable.length - e.before));
        for (let i = e.before; i < e.stacks; i++) vulnerable.push(e.operator);
        break;
      case "physical": {
        let owners: Shares = one(e.operator);
        if (e.status === "crush" || e.status === "breach") {
          owners = withStacks(vulnerable.slice(0, e.level), e.operator);
          vulnerable = vulnerable.slice(e.level);
        }
        byEvent.set(e, { status: e.status, owners });
        if (e.status === "breach") effect("breach", e.frame, owners);
        break;
      }
      case "shatter": {
        const m = new Map(made.get("solidification") ?? []);
        addShare(m, e.operator, 1);
        byEvent.set(e, { status: "shatter", owners: m });
        break;
      }
      default:
        break;
    }
  }
  return { byEvent, effects };
}

/** Who dealt the Stagger of each break (TimelineState.poiseDealt), by break frame, in order. */
function staggerLedger(st: TimelineState): { readonly frame: number; readonly owners: Shares }[] {
  const out: { frame: number; owners: Shares }[] = [];
  let since = new Map<string, number>();
  for (const p of st.poiseDealt ?? []) {
    addShare(since, p.operator, p.dealt);
    if (p.broke) {
      out.push({ frame: p.frame, owners: since });
      since = new Map();
    }
  }
  return out;
}

/** The last entry at or before a frame (entries in frame order). */
function lastAt<T extends { readonly frame: number }>(list: readonly T[] | undefined, frame: number): T | undefined {
  let found: T | undefined;
  for (const x of list ?? []) {
    if (x.frame > frame) break;
    found = x;
  }
  return found;
}

/**
 * The contribution report of a state's landings (docs/design/rules.md "The contribution report"): every landing's
 * damage credited to operators and sources, summing to landedTotal of the landings. The state should come from a run
 * with TimelineScenario.attribution: without its records a landing isn't split (ContributionReport.unsplit), a status's
 * damage goes to its hitter alone and Stagger's multiplier stays in the base.
 */
export function contributionOf(ctx: TimelineContext, st: TimelineState): ContributionReport {
  const statuses = statusLedger(st);
  const breaks = staggerLedger(st);
  const credits = new Map<string, { operator: string; source: string; hitter: string; damage: number }>();
  const add = (operator: string, source: string, hitter: string, damage: number) => {
    if (damage === 0) return;
    const k = `${operator}\u0000${source}\u0000${hitter}`;
    const c = credits.get(k);
    if (c) c.damage += damage;
    else credits.set(k, { operator, source, hitter, damage });
  };
  const spread = (owners: Shares, source: string, hitter: string, damage: number) => {
    let w = 0;
    for (const x of owners.values()) w += x;
    if (!(w > 0)) {
      add(hitter, source, hitter, damage);
      return;
    }
    for (const [op, x] of owners) add(op, source, hitter, (damage * x) / w);
  };
  let total = 0;
  let unsplit = 0;
  for (const h of landedHits(st)) {
    total += h.exact;
    const event = h.status ? statuses.byEvent.get(h.status) : undefined;
    const baseSource = event ? `status:${event.status}` : hitSource(ctx, st, h);
    const baseOwners = event?.owners ?? one(h.operator);
    const credit = (m: Modifier): Credited | null => {
      if (m.kitBuff) return { owners: one(m.kitBuff.owner), source: `buff:${m.kitBuff.id}` };
      if (isStagger(m)) {
        const b = lastAt(breaks, h.frame);
        return { owners: b?.owners ?? one(h.operator), source: "stagger" };
      }
      const s = STATUS_EFFECT.exec(m.source)?.[1]?.toLowerCase();
      if (s) return { owners: lastAt(statuses.effects.get(s), h.frame)?.owners ?? one(h.operator), source: `status-effect:${s as ReactionStatus | "breach"}` };
      return null;
    };
    // A Fixed DMG landing (KitHit.fixedDamage: a recording buff's burst) has no zones to split: its value is its base.
    const split = h.exact === 0 || (h.fixed && !h.inputs) ? { baseFraction: 1, parts: [] } : splitLanding(ctx, h, credit);
    if (!split) {
      unsplit += h.exact;
      spread(baseOwners, baseSource, h.operator, h.exact);
      continue;
    }
    spread(baseOwners, baseSource, h.operator, h.exact * split.baseFraction);
    for (const p of split.parts) spread(p.owners, p.source, h.operator, h.exact * p.fraction);
  }
  return { total, credits: [...credits.values()], unsplit };
}
