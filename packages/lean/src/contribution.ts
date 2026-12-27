// How much of a fight's damage each operator is responsible for (docs/design/rules.md "The contribution report"): their own
// hits, and their part in every hit that their buffs, statuses and Stagger raised. Worked out from what the core recorded of
// the fight and what the compiler knows of its damage classes.
//
// A landing's damage is its base times a factor for each zone. What is above the base goes to the zones by the logs of their
// factors (the logarithmic mean Divisia split: exact, and the same in any order), and inside a zone to what raised it.
import { skillCosts, skillSource, statusOfReaction, triggerSkillId, type KitTrigger } from "@efsim/engine";
import type { CompiledFight } from "./compiler/compile.ts";
import { CARRIED_LINK } from "./compiler/team.ts";
import type { FightRecord, Landing, Raise, Report, StatusEvent, Suffered } from "./core.ts";

/** One operator's credit from one source in the landings of one hitter. */
export interface ContributionCredit {
  readonly operator: string;
  /** Engine sources.ts's keys, `buff:<id>`, `status-effect:<status>`, `stagger`; of a share `sp:` or `energy:` and the key, and `sp-funded` or `energy-funded`. */
  readonly source: string;
  /** Whose landings it is a part of. */
  readonly hitter: string;
  readonly damage: number;
}

export interface ContributionReport {
  /** The fight's damage: the credits' sum. */
  readonly total: number;
  readonly credits: readonly ContributionCredit[];
  readonly sp: SpIncome;
  /** The damage of the SP-costing skills' own landings, what they only replay aside. */
  readonly funded: number;
  /** What the SP share moves (docs/design/rules.md "The SP share"): signed, summing to 0. */
  readonly spCredits: readonly ContributionCredit[];
  /** By operator. */
  readonly energy: readonly EnergyIncome[];
  /** The damage of the ultimates' own landings. */
  readonly energyFunded: number;
  /** What the energy share moves (docs/design/rules.md "The energy share"): signed, summing to 0. */
  readonly energyCredits: readonly ContributionCredit[];
}

/** An operator's ultimate energy over the fight, without what a full gauge didn't take. */
export interface EnergyIncome {
  readonly operator: string;
  readonly start: number;
  /** Of the natural SP the team's casts spent: the same from anyone's cast. */
  readonly spentSp: number;
  /** Of their own hits, talents and the like. */
  readonly own: number;
  /** What teammates' buffs on their efficiency added to both. */
  readonly raised: readonly { readonly operator: string; readonly source: string; readonly energy: number }[];
}

/** An operator's SP from one source. */
export interface SpGrant {
  readonly operator: string;
  readonly source: string;
  readonly sp: number;
}

/** The team's SP over the fight; what a full bar lost is in it. */
export interface SpIncome {
  /** The fight's length. */
  readonly frames: number;
  readonly regenerated: number;
  /** By operator, the SP of their attacks: only the controlled operator's give any. */
  readonly attacks: Readonly<Record<string, number>>;
  /** What the operators' skills, talents, weapons and gear gave. */
  readonly skills: readonly SpGrant[];
  /** What a skill's own cast gave back of its cost: no income. */
  readonly refunds: readonly SpGrant[];
  /** What the casts cost, before their refunds. */
  readonly spent: number;
  /** What a full bar didn't take of a gain. */
  readonly overflow: number;
}

/** A fight that was played with its record, its raises and its end state. */
export interface Contributed {
  readonly fight: CompiledFight;
  /** By operator, what it started with. */
  readonly energy: readonly number[];
  readonly report: Report;
  readonly frames: number;
}

/** The income alone: refunds are none. */
export function spIncomeTotal({ regenerated, attacks, skills }: SpIncome): number {
  return regenerated + sum(Object.values(attacks), (x) => x) + sum(skills, ({ sp }) => sp);
}

export function contributionOf(contributed: Contributed): ContributionReport {
  return new Contribution(contributed).all();
}

/** Operators, each with their part in something. */
type Shares = ReadonlyMap<number, number>;

/** What a class of damage starts at, as the compiler hands it to the core (model.rs). */
interface CoreClass {
  readonly ofStatus: boolean;
  readonly start: Readonly<Record<string, number>>;
}

interface CoreHit {
  readonly class: number;
  /** "fixed": what a buff recorded of other landings. */
  readonly damage: unknown;
  readonly rolls: boolean;
}

/** Damage of the model, by the places its landings name. */
interface CoreDamage {
  readonly classes: readonly CoreClass[];
  readonly hits: readonly CoreHit[];
  /** By class: who hears that a status's own damage crit, which is rolled where anybody does. */
  readonly listeners: { readonly statusCrit: readonly (readonly number[])[] };
}

/** Whose a raise is, and what it is called. */
interface Owned {
  readonly owners: Shares;
  readonly source: string;
}

/** What someone's raise multiplies a landing by: the log of it. */
interface Part extends Owned {
  readonly log: number;
}

class Contribution {
  private readonly fight: CompiledFight;
  private readonly record: FightRecord;
  private readonly report: Report;
  private readonly frames: number;
  private readonly energyAtStart: readonly number[];
  private readonly makers = new Makers();
  private readonly credits = new Credits();
  private readonly bySp = new PaidFor("sp");
  private readonly byEnergy = new PaidFor("energy");

  constructor({ fight, energy, report, frames }: Contributed) {
    this.fight = fight;
    this.energyAtStart = energy;
    this.report = report;
    this.record = report.statistics.record as FightRecord;
    this.frames = frames;
  }

  all(): ContributionReport {
    let next = 0;
    this.record.landings.forEach((landing, i) => {
      for (; (this.record.suffered[next]?.[0] ?? Infinity) <= i; next++) this.makers.tell(this.record.suffered[next]?.[1] as Suffered);
      this.credit(landing);
    });
    const { operators } = this.fight.names;
    const sp = this.spIncome();
    const income = spIncomeTotal(sp);
    const ofSp = sp.skills.map(({ operator, source, sp: given }) => ({ operator, source, part: given / income }));
    const energy = operators.map((_, operator) => this.energyIncome(operator));
    return {
      total: this.report.statistics.damage,
      credits: this.credits.named(operators),
      sp,
      funded: this.bySp.damage(),
      spCredits: this.bySp.passedOn(operators, () => ofSp),
      energy,
      energyFunded: this.byEnergy.damage(),
      energyCredits: this.byEnergy.passedOn(operators, (hitter) => energyGivers(energy[hitter] as EnergyIncome)),
    };
  }

  /** Shares a landing's damage out. */
  private credit(landing: Landing): void {
    const { damage, source } = landing;
    const hitter = this.hitterOf(landing);
    const base = this.baseOf(landing, hitter);
    const paidBy = "hit" in source ? this.paidBy(source.hit, base.source) : null;
    paidBy?.landed(hitter, damage);
    const credit = ({ owners, source: from }: Owned, amount: number) => {
      const all = sum([...owners.values()], (x) => x);
      for (const [operator, share] of owners) {
        const credited = (amount * share) / all;
        this.credits.add(operator, from, hitter, credited);
        paidBy?.credits.add(operator, from, hitter, credited);
      }
    };

    const parts = this.partsOf(landing, base.source);
    const log = sum(parts, (x) => x.log);
    // What is above the base, for each 1 of log.
    const perLog = Math.abs(log) < 1e-12 ? damage : (-damage * Math.expm1(-log)) / log;
    credit(base, damage * Math.exp(-log));
    for (const part of parts) credit(part, part.log * perLog);
  }

  /** What paid for a hit: an ultimate's energy, or the SP its skill costs. The replay of other landings is paid for with them. */
  private paidBy(hit: number, source: string): PaidFor | null {
    const { hits } = this.fight.model as CoreDamage;
    if (hits[hit]?.damage === "fixed") return null;
    if (source === "ultimate") return this.byEnergy;
    return spCost(this.fight, this.fight.names.hits[hit]?.skillId as string) > 0 ? this.bySp : null;
  }

  private hitterOf({ source }: Landing): number {
    const { classes, hits, operators } = this.fight.names;
    return "hit" in source ? operators.indexOf(hits[source.hit]?.operator as string) : (classes[source.status]?.operator as number);
  }

  /** Who made the landing: its hitter, or everyone whose stacks the status was made of. */
  private baseOf({ source }: Landing, hitter: number): Owned {
    const { ctx, names } = this.fight;
    if ("hit" in source) {
      const { operator, skillId } = names.hits[source.hit] as (typeof names.hits)[number];
      return { owners: only(hitter), source: skillSource(ctx, operator, skillId) };
    }
    const { kind, element } = names.classes[source.status] as (typeof names.classes)[number];
    const status = statusOfReaction(kind, element);
    const owners = status === "burst" ? this.makers.ofNextBurst(hitter, element) : this.makers.of(status);
    return { owners, source: `status:${status}` };
  }

  /** What every raise that isn't the base's multiplies the landing by. */
  private partsOf(landing: Landing, made: string): Part[] {
    const { source, crit_chance: chance } = landing;
    const raises = this.raisesOf(landing);
    const { classes, hits, listeners } = this.fight.model as CoreDamage;
    const hit = "hit" in source ? hits[source.hit] : undefined;
    const ofClass = hit?.class ?? (source as { readonly status: number }).status;
    const rolls = hit ? hit.rolls : (listeners.statusCrit[ofClass] as readonly number[]).length > 0;

    const { start, ofStatus } = classes[ofClass] as CoreClass;
    const owned = new Map(raises.map((raise) => [raise, this.ownerOf(raise, made)]));
    const [own, others] = [raises.filter((x) => !owned.get(x)), raises.filter((x) => owned.get(x))];
    const isIn = (...zones: string[]) => ({ zone }: Raise) => zones.includes(zone);
    const base = (zone: string) => (start[zone] as number) + sum(own.filter(isIn(zone)), (x) => x.amount);
    const parts = (raising: readonly Raise[], weight: (raise: Raise) => number, log: number): Part[] => {
      const all = sum(raising, weight);
      return Math.abs(all) < 1e-12 ? [] : raising.map((raise) => ({ ...(owned.get(raise) as Owned), log: (log * weight(raise)) / all }));
    };
    const raisedBy = (raising: readonly Raise[]) => sum(raising, (x) => x.amount);

    const adding = ["damageBonus", "amp", "susceptibility", "damageTaken", "resistance", ...(ofStatus ? ["artsIntensity"] : [])];
    const ofAdding = adding.flatMap((zone) => {
      const raising = others.filter(isIn(zone));
      return parts(raising, (x) => x.amount, Math.log1p(raisedBy(raising) / base(zone)));
    });
    const multiplying = others.filter(isIn("multiplicative")).flatMap((x) => parts([x], () => 1, Math.log1p(x.amount)));

    // By the ATK each would add alone: a share of the base ATK, or points of an attribute that multiplies the whole of it.
    const [atk, bonus] = [base("atk"), base("attributeBonus")];
    const [ofAtk, ofBonus] = [others.filter(isIn("atk")), others.filter(isIn("attributeBonus"))];
    const alone = ({ zone, amount }: Raise) => (zone === "atk" ? amount * bonus : amount * atk);
    const ofWholeAtk = parts([...ofAtk, ...ofBonus], alone, Math.log1p(raisedBy(ofAtk) / atk) + Math.log1p(raisedBy(ofBonus) / bonus));

    const canCrit = rolls || chance > 0;
    return [...ofAdding, ...multiplying, ...ofWholeAtk, ...(canCrit ? critParts(base, others, parts) : [])];
  }

  /**
   * What raised a landing, the bonus of the Links its cast took as one raise for each of them: equal ones, since how much
   * a Link adds depends only on how many came before it, and none has to be the first.
   */
  private raisesOf({ raises, cast }: Landing): Raise[] {
    const { buffs } = this.fight.names;
    return raises.flatMap((raise) => {
      const { by, amount } = raise;
      if (typeof by !== "object" || buffs[by.buff]?.id !== CARRIED_LINK) return [raise];
      const taken = this.record.links.filter(([taker]) => taker === cast);
      return taken.map(([, buff]) => ({ ...raise, by: { buff }, amount: Math.expm1(Math.log1p(amount) / taken.length) }));
    });
  }

  /** Whose a raise of a landing is, given what made that; null: the hitter's own numbers', a part of the base. */
  private ownerOf({ by, zone }: Raise, made: string): Owned | null {
    const { buffs, operators } = this.fight.names;
    if (typeof by === "object") {
      const { owner, id } = buffs[by.buff] as (typeof buffs)[number];
      return { owners: only(operators.indexOf(owner)), source: `buff:${id}` };
    }
    // A reaction's own damage is raised by the one that ran before it.
    if (by !== "stagger") return { owners: made === `status:${by}` ? this.makers.before(by) : this.makers.of(by), source: `status-effect:${by}` };
    // The hitter's "DMG to Staggered" is of their own panel.
    return zone === "damageBonus" ? null : { owners: this.makers.ofStagger(), source: "stagger" };
  }

  /** Where the team's SP came from. What isn't given by anyone regenerated: what the balance leaves. */
  private spIncome(): SpIncome {
    const { ctx, names, model } = this.fight;
    const [attacks, skills, refunds] = [new Map<string, number>(), new Map<string, SpGrant>(), new Map<string, SpGrant>()];
    const { sp, sp_spent: spent } = this.record;
    for (const { source, amount } of sp) {
      const { operator: number, from, kind } = names.spSources[source] as (typeof names.spSources)[number];
      const operator = names.operators[number] as string;
      const trigger = ctx.kits.get(operator)?.triggers.find(({ id }) => id === from);
      if (!trigger && kind === "basic") {
        attacks.set(operator, (attacks.get(operator) ?? 0) + amount);
        continue;
      }
      const key = skillSource(ctx, operator, trigger ? triggerSkillId(operator, trigger) : from);
      const isRefund = trigger ? isRefundTrigger(this.fight, operator, trigger) : spCost(this.fight, from) > 0;
      const into = isRefund ? refunds : skills;
      into.set(`${operator} ${key}`, { operator, source: key, sp: (into.get(`${operator} ${key}`)?.sp ?? 0) + amount });
    }
    const overflow = sum(sp, ({ lost }) => lost);
    const given = sum(sp, ({ amount }) => amount) - overflow;
    const { sp: { start } } = model as { readonly sp: { readonly start: number } };
    const { sp: { amount: left } } = this.report.endState as { readonly sp: { readonly amount: number } };
    const regenerated = left - start + spent - given;
    return { frames: this.frames, regenerated, attacks: Object.fromEntries(attacks), skills: [...skills.values()], refunds: [...refunds.values()], spent, overflow };
  }

  /** Where an operator's energy came from. A buff on their efficiency lasts the whole fight, so that it is in every gain. */
  private energyIncome(operator: number): EnergyIncome {
    const { names } = this.fight;
    const { ofPanel, raises } = names.energyEfficiency[operator] as (typeof names.energyEfficiency)[number];
    const id = names.operators[operator] as string;
    const efficiency = ofPanel + sum(raises, (x) => x.points);
    const ofTeammates = raises.map(({ buff, points }) => ({ ...(names.buffs[buff] as (typeof names.buffs)[number]), part: points / efficiency })).filter(({ owner }) => owner !== id);
    const left = 1 - sum(ofTeammates, (x) => x.part);

    const gains = this.record.energy.filter(({ to }) => to === operator).map(({ from, amount, lost }) => ({ from, taken: amount - lost, isRaised: typeof from === "string" || from.trigger.raised }));
    const withoutThem = (of: typeof gains) => sum(of, ({ taken, isRaised }) => taken * (isRaised ? left : 1));
    const raised = sum(gains.filter((x) => x.isRaised), (x) => x.taken);
    return {
      operator: id,
      start: this.energyAtStart[operator] as number,
      spentSp: withoutThem(gains.filter(({ from }) => from === "spentSp")),
      own: withoutThem(gains.filter(({ from }) => from !== "spentSp")),
      raised: ofTeammates.map(({ owner, id: buff, part }) => ({ operator: owner, source: `buff:${buff}`, energy: raised * part })),
    };
  }
}

/** Who made each status and Stagger the enemy suffers from, as far as the fight has been told. */
class Makers {
  /** By stack, the oldest first. */
  private infliction: readonly number[] = [];
  private vulnerable: readonly number[] = [];
  /** Of each status the last one, and the one before it. */
  private readonly statuses = new Map<string, readonly [last: Shares, before: Shares | undefined]>();
  /** By operator and element, the Arts Bursts still to land. */
  private readonly bursts = new Map<string, Shares[]>();
  /** Whose hit bursts on an infliction, until the burst itself is told. */
  private bursting: Shares | null = null;
  private stagger: Shares = new Map();
  /** What was taken off the Stagger bar since it broke. */
  private taken = new Map<number, number>();

  tell(suffered: Suffered): void {
    if ("status" in suffered) return this.tellStatus(suffered.status);
    const { by, taken, broke } = suffered.stagger;
    this.taken.set(by, (this.taken.get(by) ?? 0) + taken);
    if (broke) [this.stagger, this.taken] = [this.taken, new Map()];
  }

  /** Of a status that is on, or whose damage lands. */
  of(status: string): Shares {
    return this.statuses.get(status)?.[0] ?? missing(status);
  }

  before(status: string): Shares {
    return this.statuses.get(status)?.[1] ?? missing(status);
  }

  ofStagger(): Shares {
    return this.stagger;
  }

  /** An operator's Arts Bursts of an element land in the order they were made. */
  ofNextBurst(operator: number, element: string): Shares {
    return this.bursts.get(`${operator} ${element}`)?.shift() ?? missing("burst");
  }

  private tellStatus({ operator, count, what }: StatusEvent): void {
    const [name, of] = typeof what === "string" ? [what, undefined] : (Object.entries(what)[0] as [string, unknown]);
    const { before = 0, element = "", of_hit: ofHit = false, reaction = "" } = (typeof of === "object" ? of : {}) as { readonly before?: number; readonly element?: string; readonly of_hit?: boolean; readonly reaction?: string };
    if (name === "Inflicted") {
      const there = this.infliction.slice(0, before);
      this.bursting = before > 0 ? madeOf(there, operator) : null;
      this.infliction = grown(there, count, operator);
    } else if (name === "BurstApplied" && !ofHit) {
      const key = `${operator} ${element}`;
      this.bursts.set(key, [...(this.bursts.get(key) ?? []), this.bursting ?? only(operator)]);
      this.bursting = null;
    } else if (name === "InflictionConsumed") {
      this.infliction = this.infliction.slice(count);
    } else if (name === "ReactionMade") {
      this.made(reaction, madeOf(this.infliction, operator));
    } else if (name === "ReactionForced") {
      this.made(of as string, only(operator));
    } else if (name === "Vulnerable") {
      this.vulnerable = grown(this.vulnerable.slice(0, before), count, operator);
    } else if (name === "Physical") {
      const usedUp = of === "crush" || of === "breach" ? this.vulnerable : [];
      this.made(of as string, madeOf(usedUp, operator));
    } else if (name === "Shatter") {
      this.made("shatter", madeOf(this.of("solidification"), operator));
    }
  }

  private made(status: string, by: Shares): void {
    this.statuses.set(status, [by, this.statuses.get(status)?.[0]]);
  }
}

/** Credits added up by operator, source and hitter. */
class Credits {
  private readonly sums = new Map<string, { readonly operator: number; readonly source: string; readonly hitter: number; damage: number }>();

  add(operator: number, source: string, hitter: number, damage: number): void {
    const key = `${operator} ${hitter} ${source}`;
    const known = this.sums.get(key);
    if (known) known.damage += damage;
    else if (damage !== 0) this.sums.set(key, { operator, source, hitter, damage });
  }

  named(operators: readonly string[]): ContributionCredit[] {
    return [...this.sums.values()].map(({ operator, source, hitter, damage }) => ({ operator: operators[operator] as string, source, hitter: operators[hitter] as string, damage }));
  }
}

/** The crit zone's log between crit rate and crit damage: for each the mean of what it does alone and beside the other. */
function critParts(base: (zone: string) => number, others: readonly Raise[], parts: (raising: readonly Raise[], weight: (raise: Raise) => number, log: number) => Part[]): Part[] {
  const [rates, damages] = ["critRate", "critDamage"].map((zone) => others.filter((x) => x.zone === zone)) as [Raise[], Raise[]];
  const raised = (zone: string, by: readonly Raise[]) => base(zone) + sum(by, (x) => x.amount);
  const [rate, rateAfter] = [[], rates].map((by) => Math.min(1, Math.max(0, raised("critRate", by)))) as [number, number];
  const [damage, damageAfter] = [[], damages].map((by) => raised("critDamage", by)) as [number, number];
  const log = (r: number, d: number) => Math.log1p(r * d);
  const ofRate = (log(rateAfter, damage) - log(rate, damage) + log(rateAfter, damageAfter) - log(rate, damageAfter)) / 2;
  const ofDamage = (log(rate, damageAfter) - log(rate, damage) + log(rateAfter, damageAfter) - log(rateAfter, damage)) / 2;
  return [...parts(rates, (x) => x.amount, ofRate), ...parts(damages, (x) => x.amount, ofDamage)];
}

/** Who gave a part of what paid for some damage, and by what. */
interface Giver {
  readonly operator: string;
  readonly source: string;
  readonly part: number;
}

/** The landings that one thing paid for. */
class PaidFor {
  readonly credits = new Credits();
  private readonly by: "sp" | "energy";
  private readonly byHitter = new Map<number, number>();

  constructor(by: "sp" | "energy") {
    this.by = by;
  }

  landed(hitter: number, damage: number): void {
    this.byHitter.set(hitter, (this.byHitter.get(hitter) ?? 0) + damage);
  }

  damage(): number {
    return sum([...this.byHitter.values()], (x) => x);
  }

  /**
   * Whoever has a credit on a landing gives up the part of it that others paid for (`sp-funded`), which goes to those
   * (`sp:<source>`). One step only: of what a landing's own shares gave, never of what was passed on.
   */
  passedOn(operators: readonly string[], giversTo: (hitter: number) => readonly Giver[]): ContributionCredit[] {
    const { by } = this;
    return [...this.byHitter].flatMap(([number, all]) => {
      const givers = giversTo(number);
      const hitter = operators[number] as string;
      const given = sum(givers, (x) => x.part);
      if (given === 0) return [];
      const up = this.credits.named(operators).filter((x) => x.hitter === hitter);
      return [
        ...up.map(({ operator, damage }) => ({ operator, source: `${by}-funded`, hitter, damage: -damage * given })),
        ...givers.map(({ operator, source, part }) => ({ operator, source: `${by}:${source}`, hitter, damage: all * part })),
      ];
    });
  }
}

/** Which part of an operator's energy each teammate gave. */
function energyGivers({ start, spentSp, own, raised }: EnergyIncome): Giver[] {
  const all = start + spentSp + own + sum(raised, (x) => x.energy);
  return raised.filter((x) => x.energy > 0).map(({ operator, source, energy }) => ({ operator, source, part: energy / all }));
}

/** What a skill costs; 0 for what is no skill. */
function spCost({ ctx, names }: CompiledFight, skillId: string): number {
  const skill = names.skills.find(({ id }) => id === skillId);
  return skill ? skillCosts(ctx, names.operators[skill.operator] as string, skillId, 0).spCost : 0;
}

/** Whether a trigger's SP is a refund: it answers its own operator's casts, all of skills that cost SP. */
function isRefundTrigger(fight: CompiledFight, operator: string, { on, by }: KitTrigger): boolean {
  if (on.event !== "cast" || by !== "self") return false;
  const { skills = [] } = fight.ctx.kits.get(operator) ?? {};
  const heard = skills.filter(({ skillId, kind }) => (on.skills?.includes(skillId) ?? true) && (on.kinds?.includes(kind) ?? true));
  return heard.length > 0 && heard.every(({ skillId }) => spCost(fight, skillId) > 0);
}

const only = (operator: number): Shares => new Map([[operator, 1]]);

/** One share for each stack, or what a status before it was made of, and one for who made this of them. */
function madeOf(stacks: readonly number[] | Shares, operator: number): Shares {
  const shares = new Map(Array.isArray(stacks) ? [] : (stacks as Shares));
  for (const by of [...(Array.isArray(stacks) ? (stacks as number[]) : []), operator]) shares.set(by, (shares.get(by) ?? 0) + 1);
  return shares;
}

/** Stacks with more of an operator's on top. */
function grown(stacks: readonly number[], to: number, operator: number): number[] {
  return [...stacks, ...new Array<number>(Math.max(0, to - stacks.length)).fill(operator)];
}

function missing(status: string): never {
  throw new Error(`a landing has a ${status} that nothing made`);
}

function sum<T>(items: readonly T[], amount: (item: T) => number): number {
  return items.reduce((all, item) => all + amount(item), 0);
}
