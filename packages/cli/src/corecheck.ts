// A logged fight on the lean core beside the old log check (docs/design/lean-core-stage5.md): how many logged hits each
// comes to within ±1 and how far off the fight's damage is, counted as the scoreboard counts it. The core plays what
// watchedlog.ts says was seen; the damage formula is worked out again from what it says raised each landing, with what
// only the log or the stage's rules can tell.
import { Attr, FPS, kitHitEntries, landingDamage, parseReactionEvent, type GameData, type LandedHit, type Modifier } from "@efsim/engine";
import type { Landing } from "@efsim/lean";
import { composeCheck, engineReport, frameOf, operatorBias, primaryCritRead, stageFactorAt, totalsRules, type CheckComposition, type LogFixture, type LogHit, type OperatorBias, type TotalPart } from "@efsim/logs";
import { partings, type Parting } from "./corestates.ts";
import { playWatched, watchLog, type WatchedLog } from "./watchedlog.ts";

/** One side's numbers of a fight. */
export interface Side {
  /** The logged hits it comes to within ±1, as it is, by operator. */
  readonly plain: Readonly<Record<string, number>>;
  /** What the fight's damage comes to in all, in % above the log's. */
  readonly damageError: number;
  readonly bias: Readonly<Record<string, OperatorBias>>;
}

export interface CoreCheck {
  /** The logged hits by operator. */
  readonly hits: Readonly<Record<string, number>>;
  readonly old: Side;
  readonly core: Side;
  /** The logged hits only the old check comes to, by time. */
  readonly lost: readonly LostHit[];
  /** By kind, the first thing the states part on. */
  readonly parts: readonly Parting[];
  /** What of the log the core isn't told, and how often. */
  readonly notSaid: Readonly<Record<string, number>>;
}

/** A logged hit only the old check comes to: its ms, and what each makes of it. */
export interface LostHit {
  readonly t: number;
  readonly event: string;
  readonly logged: number;
  readonly old: number;
  readonly core: number | null;
  /** What raised it on one side alone, or by another amount: `+` where the core has more. */
  readonly apart: readonly string[];
}

/** How far a logged hit may lie from its landing (frames). */
const NEAR = 15;

/** `parts`: how much of the states is compared, which takes most of the time. */
export function coreCheck(raw: GameData, fx: LogFixture, { parts = "each kind" }: { readonly parts?: "each kind" | "first" | "none" } = {}): CoreCheck {
  const composed = composeCheck(raw, fx);
  const log = watchLog(raw, fx, composed);
  const compared = new ComparedLog(composed, fx, log);
  return { ...compared.numbers(), parts: parts === "none" ? [] : partings(composed, log, parts === "first"), notSaid: log.notSaid };
}

type Zones = Readonly<Record<string, number>>;

/** What of the compiled model the damage formula takes. */
interface DamageModel {
  readonly hits: readonly { readonly class: number }[];
  readonly classes: readonly { readonly start: Zones; readonly ofStatus: boolean }[];
}

/** The engine's zones as the core's damage classes have them. */
const ZONES: Readonly<Record<string, readonly [zone: string, scale: number]>> = {
  amp: ["amp", 1],
  artsIntensity: ["artsIntensity", 0.01],
  atk: ["atk", 1],
  attribute: ["attributeBonus", 1],
  critDamage: ["critDamage", 1],
  critRate: ["critRate", 1],
  damageBonus: ["damageBonus", 1],
  damageTaken: ["damageTaken", 1],
  ignoreResistance: ["resistance", 0.01],
  multiplicative: ["multiplicative", 1],
  susceptibility: ["susceptibility", 1],
};

/** A landing's damage, worked out again. */
interface Dealt {
  readonly plain: number;
  readonly critical: number;
  readonly mean: number;
}

interface CoreLanding {
  readonly landing: Landing;
  readonly key: string;
  /** In the log's frames. */
  readonly frame: number;
  /** What it is a landing of already: a logged hit, or one of the old replay's. */
  taken: boolean;
}

class ComparedLog {
  private readonly composed: CheckComposition;
  private readonly fx: LogFixture;
  private readonly log: WatchedLog;
  private readonly model: DamageModel;
  private readonly landings: readonly CoreLanding[];
  /** The old replay's landings a logged hit is, which the core has one for too. */
  private readonly paired = new Set<LandedHit>();
  private readonly baseAtk: ReadonlyMap<string, number>;
  private readonly keysOfEvent: ReadonlyMap<string, readonly string[]>;

  constructor(composed: CheckComposition, fx: LogFixture, log: WatchedLog) {
    this.composed = composed;
    this.fx = fx;
    this.log = log;
    this.model = log.compiled.model as DamageModel;
    const { statistics } = playWatched(log);
    this.landings = (statistics.record?.landings ?? []).map((landing) => ({ landing, key: this.keyOf(landing), frame: landing.frame - log.lead, taken: false }));
    const { ctx } = log.compiled;
    const defence = defenceFactor(ctx.data, ctx.enemy.levels[ctx.scenario.target.level - 1]?.[Attr.Def] as number);
    this.baseAtk = new Map([...ctx.panels].map(([operator, panel]) => [operator, (panel.atk.operatorBase + panel.atk.weaponBase) * defence]));
    this.keysOfEvent = keysByEvent(log);
  }

  numbers(): Omit<CoreCheck, "parts" | "notSaid"> {
    const { composed, fx } = this;
    const { data, replay, byHit, verdicts } = composed;
    const report = engineReport(data, fx, replay, byHit, verdicts);
    const [hits, oldPlain, corePlain] = [new Map<string, number>(), new Map<string, number>(), new Map<string, number>()];
    const lost: LostHit[] = [];
    const values = new Map<LogHit, number>();
    const recorded = new Map(report.totals.recordedValues.map(({ operator, t, counted, own }) => [`${operator}|${t}`, counted / own]));
    // By time, so that two hits of a kind find their landings in their order.
    for (const verdict of [...verdicts].sort((a, b) => a.hit.t - b.hit.t)) {
      const { hit } = verdict;
      const dealt = this.dealtBy(hit);
      // Damage that sums what others dealt: what the check adds to theirs is added here in proportion.
      if (dealt !== null) values.set(hit, dealt.counted * (recorded.get(`${hit.operator}|${hit.t}`) ?? 1));
      const logged = hit.uncapped ?? hit.value;
      const fits = dealt !== null && Math.abs(Math.round(dealt.read) - logged) <= 1;
      const old = verdict.kind === "match" && verdict.class === "plain";
      count(hits, hit.operator);
      if (old) count(oldPlain, hit.operator);
      if (fits) count(corePlain, hit.operator);
      if (old && !fits) lost.push({ t: hit.t, event: hit.event, logged, old: byHit.get(hit)?.primary ?? logged, core: dealt?.read ?? null, apart: dealt?.apart() ?? [] });
    }
    const parts = this.countedParts(report.totals.parts, values);
    const { recordedShifts } = report.totals;
    const damage = parts.reduce((sum, part) => sum + part.damage, 0);
    return {
      hits: Object.fromEntries(hits),
      old: { plain: Object.fromEntries(oldPlain), damageError: errorOf(report.totals.simulated.damage, report.totals.logged.damage), bias: operatorBias(data, fx, report.totals) },
      core: { plain: Object.fromEntries(corePlain), damageError: errorOf(damage, report.totals.logged.damage), bias: operatorBias(data, fx, { parts, recordedShifts }) },
      lost,
    };
  }

  /**
   * What the core makes of a logged hit: `read` as the check reads it, `counted` as the totals count it. Whether it was
   * critical is taken as the old check takes it. Null: nothing of the core stands for it.
   */
  private dealtBy(hit: LogHit): { readonly read: number; readonly counted: number; readonly apart: () => string[] } | null {
    const { composed } = this;
    const reading = composed.byHit.get(hit);
    const old = reading && !("unknown" in reading.landing) ? reading.landing : this.oldOf(hit);
    const reaction = parseReactionEvent(hit.event);
    const keys = old ? [keyOfOld(old, reaction?.element)] : (this.keysOfEvent.get(`${hit.operator}|${hit.event}`) ?? []);
    const found = this.take(keys, old?.frame ?? frameOf(hit.t));
    if (!found) return null;
    if (old) this.paired.add(old);
    const apart = () => (old ? this.apart(old, found.landing) : []);
    if (old?.fixed) return { read: found.landing.damage, counted: found.landing.damage, apart };
    const dealt = this.dealt(found.landing, this.onlyTheLogKnows(hit));
    const critical = hit.crit ?? primaryCritRead(composed.check(), hit);
    const read = critical ? dealt.critical : dealt.plain;
    if (hit.crit !== null) return { read, counted: reading?.primary && reading.expected !== undefined ? (read * reading.expected) / reading.primary : read, apart };
    if (reading?.totalsCrit === "expected") return { read, counted: dealt.mean, apart };
    return { read, counted: nearest(hit.value, dealt.plain, dealt.critical), apart };
  }

  /** What raised two landings of the same hit by different amounts. */
  private apart(old: LandedHit, { raises }: Landing): string[] {
    const { buffs } = this.log.compiled.names;
    const more = new Map<string, number>();
    const add = (by: string, amount: number) => more.set(by, (more.get(by) ?? 0) + amount);
    const kitBuffOf = ({ owner, id }: (typeof buffs)[number]) => (id === "link" ? id : `${owner}:${id}`);
    for (const { by, amount } of raises) add(typeof by === "object" ? kitBuffOf(buffs[by.buff] as (typeof buffs)[number]) : by, amount);
    for (const { zone, value, kitBuff, source } of old.modifiers) {
      const by = kitBuff ? `${kitBuff.owner}:${kitBuff.id}` : NAMED_ALIKE.exec(source)?.[0].toLowerCase();
      const scale = zone === "atk" ? (this.baseAtk.get(old.operator) as number) : (ZONES[zone]?.[1] ?? 1);
      if (by !== undefined) add(by, -value * scale);
    }
    return [...more].flatMap(([by, amount]) => (Math.abs(amount) < 1e-6 ? [] : [`${amount > 0 ? "+" : "-"}${by}`]));
  }

  /** The landing the old replay has for a hit no reading values. */
  private oldOf(hit: LogHit): LandedHit | null {
    const landing = parseReactionEvent(hit.event) ? this.composed.replay.replay.statusLanding(hit) : this.composed.replay.replay.landing(hit);
    return "unknown" in landing ? null : landing;
  }

  private take(keys: readonly string[], frame: number): CoreLanding | null {
    const distance = (x: CoreLanding) => Math.abs(x.frame - frame);
    let best: CoreLanding | null = null;
    for (const x of this.landings) if (!x.taken && keys.includes(x.key) && distance(x) <= NEAR && (!best || distance(x) < distance(best))) best = x;
    if (best) best.taken = true;
    return best;
  }

  /**
   * The landings the totals count, by the old check's rules (enginecheck.ts totalsRules): a logged hit's, no more than
   * the HP a killing one found; one nobody logged where the old check counts it too, or has none like it left and an
   * enemy was there.
   */
  private countedParts(old: readonly TotalPart[], values: ReadonlyMap<LogHit, number>): TotalPart[] {
    const { composed } = this;
    const { isCapped, leftOutAt } = totalsRules(composed.check());
    const parts = old.flatMap((part): TotalPart[] => {
      if (!part.logged) return [];
      const value = values.get(part.logged);
      if (value === undefined) return [];
      return [{ ...part, damage: isCapped(part.logged) ? Math.min(value, part.logged.value) : value }];
    });
    const unlogged = new Set(old.filter((x) => !x.logged).map((x) => `${x.operator}|${x.skillId}|${x.hitId}|${x.frame}`));
    const others = composed.replay.replay.hits.map((hit) => ({ hit, key: keyOfOld(hit), taken: this.paired.has(hit) }));
    for (const x of this.landings) {
      if (x.taken) continue;
      const like = others.filter((y) => !y.taken && y.key === x.key && Math.abs(y.hit.frame - x.frame) <= NEAR).sort((a, b) => Math.abs(a.hit.frame - x.frame) - Math.abs(b.hit.frame - x.frame))[0];
      if (like) like.taken = true;
      const { operator, skillId, hitId, frame } = like?.hit ?? { ...this.partOf(x), frame: x.frame };
      const counts = like ? unlogged.has(`${operator}|${skillId}|${hitId}|${frame}`) : x.frame >= 0 && leftOutAt(x.frame) === null;
      if (counts) parts.push({ operator, skillId, hitId, frame: x.frame, damage: this.dealt(x.landing, this.ofTheStage(x.frame)).mean });
    }
    return parts;
  }

  /** Work out a landing's damage from what raised it. */
  private dealt(landing: Landing, more: readonly Modifier[]): Dealt {
    const { names } = this.log.compiled;
    const { hits, classes } = this.model;
    const { start, ofStatus } = classes["hit" in landing.source ? (hits[landing.source.hit]?.class as number) : landing.source.status] as DamageModel["classes"][number];
    const operator = this.operatorOf(landing);
    const { unjudgedKitBuffs } = this.composed.replay.replay;
    const isUnjudged = ({ by }: Landing["raises"][number]) => {
      const buff = typeof by === "object" ? names.buffs[by.buff] : undefined;
      return buff !== undefined && unjudgedKitBuffs.has(`${buff.owner}:${buff.id}`);
    };
    const [was, is] = [{ ...start }, { ...start }] as [Record<string, number>, Record<string, number>];
    for (const raise of landing.raises) {
      add(was, raise.zone, raise.amount);
      if (!isUnjudged(raise)) add(is, raise.zone, raise.amount);
    }
    for (const { zone, value, source } of more) {
      const [ours, scale] = ZONES[zone] ?? [];
      if (ours === undefined || scale === undefined) throw new Error(`${source} raises ${zone}, which the core's damage has no zone for`);
      add(is, ours, value * (zone === "atk" ? (this.baseAtk.get(operator) as number) : scale));
    }
    const plain = landing.without_crit === 0 ? 0 : landing.without_crit * (product(is, ofStatus) / product(was, ofStatus));
    const critDamage = is["critDamage"] ?? 0;
    const chance = Math.min(1, Math.max(0, is["critRate"] ?? 0));
    return { plain, critical: plain * (1 + critDamage), mean: plain * (1 + chance * critDamage) };
  }

  /** What the log lists at a hit and no kit's trigger tells, and the stage's rules on its damage: as the old check reads them. */
  private onlyTheLogKnows(hit: LogHit): Modifier[] {
    const basis = this.composed.basis(hit);
    if (!("primary" in basis)) return this.ofTheStage(frameOf(hit.t));
    const { data, target } = this.composed.check();
    const { inputs, options, other } = basis.primary;
    return landingDamage(data, target, inputs, options, other).modifiers.filter(({ source }) => /^(log buff|stage) /.test(source));
  }

  private ofTheStage(frame: number): Modifier[] {
    const found = stageFactorAt(this.fx, (frame * 1000) / FPS);
    return found ? [{ zone: "multiplicative", value: found.factor - 1, source: "stage factor" }] : [];
  }

  private operatorOf({ source }: Landing): string {
    const { names } = this.log.compiled;
    return "hit" in source ? (names.hits[source.hit]?.operator as string) : (names.operators[names.classes[source.status]?.operator as number] as string);
  }

  private keyOf(landing: Landing): string {
    const { operator, skillId, hitId } = this.partOf({ landing });
    return `${operator}|${skillId}|${hitId}`;
  }

  private partOf({ landing }: Pick<CoreLanding, "landing">): Pick<TotalPart, "operator" | "skillId" | "hitId"> {
    const { names } = this.log.compiled;
    if ("hit" in landing.source) return names.hits[landing.source.hit] as { operator: string; skillId: string; hitId: string };
    const { kind, element } = names.classes[landing.source.status] as (typeof names.classes)[number];
    return { operator: this.operatorOf(landing), skillId: `reaction:${kind}`, hitId: element };
  }
}

const count = (counts: Map<string, number>, key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
const errorOf = (damage: number, logged: number) => 100 * (damage / logged - 1);
const nearest = (value: number, a: number, b: number) => (Math.abs(a - value) <= Math.abs(b - value) ? a : b);

function add(zones: Record<string, number>, zone: string, amount: number): void {
  const before = zones[zone];
  if (before === undefined) throw new Error(`the core's damage has no zone ${zone}`);
  zones[zone] = zone === "multiplicative" ? before * (1 + amount) : before + amount;
}

function product(zones: Zones, ofStatus: boolean): number {
  const all = ["atk", "attributeBonus", "damageBonus", "amp", "susceptibility", "damageTaken", "resistance", "multiplicative", ...(ofStatus ? ["artsIntensity"] : [])];
  return all.reduce((x, zone) => x * (zones[zone] as number), 1);
}

/** What the enemy's defence leaves of a hit (engine damage.ts). */
const defenceFactor = (data: GameData, defence: number) => (defence >= 0 ? 1 / (1 + data.constants.efficiencyOfDEF * defence) : 2 - 0.99 ** -defence);

/** What raises a hit without being a kit's buff, as both name it. */
const NAMED_ALIKE = /^(breach|corrosion|electrification|stagger|link)/i;

/** An old landing's key, as the core's have it: a status goes by its element. */
function keyOfOld({ operator, skillId, hitId, inputs }: LandedHit, element = inputs?.kind === "status" ? inputs.reaction.element : hitId): string {
  return `${operator}|${skillId}|${element}`;
}

/** The core's landings a logged event can stand for, where the old check has none. */
function keysByEvent({ compiled }: WatchedLog): Map<string, string[]> {
  const keys = new Map<string, string[]>();
  for (const [operator, kit] of compiled.ctx.kits) {
    for (const { skillId, hit } of kitHitEntries(kit)) {
      for (const event of hit.events) keys.set(`${operator}|${event}`, [...(keys.get(`${operator}|${event}`) ?? []), `${operator}|${skillId}|${hit.id}`]);
    }
  }
  return keys;
}
