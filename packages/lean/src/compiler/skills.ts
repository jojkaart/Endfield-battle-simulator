// Skills: what a cast costs, when its hits land, the frames it can skip and what it slows, and the step after it.
import {
  Attr,
  CHAIN_CACHE_FRAMES,
  allActions,
  cutAtResets,
  needsWindow,
  pathSlowdowns,
  skillCosts,
  skillSpGain,
  timingOf,
  type KitSkill,
  type SkillTiming,
} from "@efsim/engine";
import type { Buffs } from "./buffs.ts";
import { isFixed, sumOf, type Expressions, type Value } from "./expressions.ts";
import { FINISHER, type Giver, type Hits, type Jump } from "./hits.ts";
import { CHAIN_ATTACK, interruptions, pressOf, waysOver, type WayOver } from "./presses.ts";
import type { Owned, Team } from "./team.ts";

/** The game's number for an ultimate (SkillTiming.specification). */
const ULTIMATE = 5;

/** The game's number for the slow-downs of the combos, of which it keeps the latest (SkillTiming.slowdowns). */
const COMBO_PRIORITY = -593023102;

/** What the core has room for (acting.rs). */
/** As many as the core keeps of a cast (acting.rs): the test on three jumps in tests/lean-rules.test.ts holds the two together. */
const MOST_JUMPS = 3;


const atLeastNone = (value: Value): Value => (isFixed(value) ? { fixed: Math.max(0, value.fixed) } : { max: [{ fixed: 0 }, value] });

export class Skills {
  readonly list: readonly object[];
  readonly curves: number[][] = [];
  /** By combo window, the skills it is for: each operator's own window first, then those of single skills. */
  readonly windows: { readonly operator: number; readonly skills: number[] }[];
  /** By skill. */
  readonly cooldowns: readonly number[];
  private readonly jumps: readonly (readonly Jump[])[];
  private readonly team: Team;
  private readonly expressions: Expressions;

  constructor(team: Team, expressions: Expressions, hits: Hits, buffs: Buffs) {
    this.team = team;
    this.expressions = expressions;
    this.windows = team.builds.map((_, operator) => ({ operator, skills: [] }));
    this.cooldowns = team.skills.map(({ operator, part }) => skillCosts(team.ctx, team.id(operator), part.skillId, 0).cooldownFrames);
    this.jumps = team.skills.map((skill) => this.jumpsOf(skill));
    this.list = team.skills.map((skill, number) => this.skill(skill, number, hits, buffs));
  }

  private reader({ operator, part }: Owned<KitSkill>): Giver {
    return { operator, skillId: part.skillId, from: part.skillId, where: `${this.team.id(operator)} skill ${part.skillId}`, readsFight: true, event: [] };
  }

  private skill(owned: Owned<KitSkill>, number: number, hits: Hits, buffs: Buffs): object {
    const { operator, part } = owned;
    const { ctx, gaps } = this.team;
    const reader = this.reader(owned);
    // Its energy block is a buff (team.ts).
    const { skillId, kind, teamEnergy, energyBlockSeconds: _block, takesControl, jumps: _jumps, beside, comboWindow: _comboWindow, hits: ofKit, ...more } = part;
    // What only a press asks about (presses.ts), and dodges, which no simulation has.
    const { available: _available, followUpOnly: _followUpOnly, pressRing: _pressRing, chainStep: _chainStep, noDodge: _noDodge, windows: _windows, cooldownGroup: _group, cooldownGroupSets: _groupSets, ...rest } = more;
    gaps.rest(rest, "skill", reader.where);
    gaps.lackIf(part.followUpOnly && kind === "combo", reader.where, "a combo as a follow-up");
    const { timing, ...costs } = skillCosts(ctx, this.team.id(operator), skillId, 0);
    const { spCost, energyCost } = part.followUpOnly ? { spCost: 0, energyCost: 0 } : costs;
    const { resets = [] } = timing;
    gaps.lackIf(resets.length > 1 || resets.some(({ priority }) => priority !== COMBO_PRIORITY), reader.where, "a reset of other slow-downs than the combos'");
    const jumps = this.jumps[number] as readonly Jump[];
    const ways = waysOver(this.team, this.expressions, owned, reader);
    return {
      operator,
      kind,
      finisher: timing.specification === FINISHER,
      beside: this.expressions.condition(beside === true ? undefined : (beside ?? { any: [] }), reader) ?? { all: [] },
      takesControl: takesControl === true,
      spCost: spCost > 0 ? atLeastNone(sumOf([{ fixed: spCost }, buffs.attribute(operator, Attr.AtbCostAddition, null)])) : { fixed: 0 },
      energyCost,
      cooldowns: part.followUpOnly ? [] : this.cooldownsOf(owned, number, timing),
      window: needsWindow(ctx, this.team.id(operator), part) ? this.windowOf(operator, number) : null,
      press: pressOf(this.team, this.expressions, owned, reader),
      ...interruptions(this.team, operator, timing, ways, reader.where),
      duration: timing.durationFrames,
      hits: hits.ofSkill(ofKit, { reader, kind, ofSkill: true, jumps }),
      uses: hits.usedByCast(ofKit, reader),
      sp: this.sp(owned, timing, hits),
      energyComes: beside === true ? [] : this.energyComes(teamEnergy ?? [], reader.where),
      jumps,
      ends: timing.ends,
      slowdowns: this.slowdowns(timing, jumps),
      resets: resets[0]?.at ?? null,
      slowsAs: timing.specification === ULTIMATE ? "ultimate" : kind === "combo" ? "combo" : "other",
      chain: this.chain(owned, timing, ways, reader.where),
    };
  }

  /** What a cast puts on cooldown: itself, and the skills that share it. */
  private cooldownsOf({ operator, part }: Owned<KitSkill>, number: number, timing: SkillTiming): [number, number][] {
    const { cooldownGroup: group, cooldownGroupSets: sets } = part;
    const shared = group === undefined || sets === false ? [] : this.team.skillsOf(operator, (x) => x.cooldownGroup === group && x !== part);
    const all = [number, ...shared].map((skill): [number, number] => [skill, this.cooldowns[skill] as number]);
    return all.filter(([, frames]) => frames > 0).map(([skill, frames]) => [skill, (timing.startCdFrame ?? 0) + frames]);
  }

  /** When the team's ultimate energy for the SP comes; none: at the press. */
  private energyComes(parts: NonNullable<KitSkill["teamEnergy"]>, where: string): object[] {
    return parts.map(({ frame, ratio, detached, ...rest }) => {
      this.team.gaps.rest(rest, "teamEnergy", where);
      return { at: frame, share: ratio, detached: detached === true };
    });
  }


  /** The combo window a skill is lit by: its operator's, or its own where a trigger names it. */
  private windowOf(operator: number, skill: number): number {
    const own = this.team.ctx.ownWindows.get(this.team.id(operator))?.has(this.team.skills[skill]?.part.skillId as string);
    if (own) return this.windows.push({ operator, skills: [skill] }) - 1;
    this.windows[operator]?.skills.push(skill);
    return operator;
  }

  /** The window that lights a skill. */
  windowFor(skill: number): number {
    return this.windows.findIndex((window) => window.skills.includes(skill));
  }

  /** The SP a cast gives with its first hit: its own where no hit has one, and an enemy's for the finisher. */
  private sp(owned: Owned<KitSkill>, timing: SkillTiming, hits: Hits): object | null {
    const { operator, part } = owned;
    const { ctx } = this.team;
    const own = part.hits.some((hit) => hit.sp !== undefined) ? 0 : skillSpGain(ctx, this.team.id(operator), part.skillId);
    const amount = own + (timing.specification === FINISHER ? ctx.enemy.finisherSp : 0);
    if (amount === 0) return null;
    if (own > 0) return hits.spGainOf({ fixed: amount }, this.reader(owned), part.kind, { value: { key: "atb" } });
    const source = hits.spSource({ operator, from: part.skillId, kind: part.kind, natural: true, sourceType: undefined });
    return { amount: { fixed: amount }, natural: true, source };
  }

  /** The jumps on its path: a conditional one only where the kit says when. */
  private jumpsOf(owned: Owned<KitSkill>): Jump[] {
    const { part } = owned;
    const timing = timingOf(this.team.ctx, part.skillId);
    const jumps = timing.jumps.flatMap(({ at, to, conditional }) => {
      const ofKit = part.jumps?.find((x) => x.at === at && (x.to === undefined || x.to === to) && !x.off);
      if (conditional && !ofKit) return [];
      const { at: _at, to: _to, if: _if, off: _off, ...rest } = ofKit ?? {};
      this.team.gaps.rest(rest, "jump", this.reader(owned).where);
      return [{ at, to, condition: conditional ? this.expressions.condition(ofKit?.if, this.reader(owned)) : null }];
    });
    const deeds = this.team.kit(owned.operator).triggers.flatMap(({ do: actions }) => allActions(actions).filter((action) => action.kind === "jump" && action.skill === part.skillId));
    this.team.gaps.lackIf(jumps.length + deeds.length > MOST_JUMPS, this.reader(owned).where, `more than ${MOST_JUMPS} jumps`);
    const always = jumps.filter(({ condition }) => condition === null).map(({ at }) => at);
    this.team.gaps.lackIf(new Set(always).size < always.length, this.reader(owned).where, "two jumps on one frame without a condition");
    return jumps;
  }

  /** The place of a jump that can be decided again, among a skill's. */
  jumpAt(skill: number, at: number): number {
    const jumps = this.jumps[skill] as readonly Jump[];
    return jumps.findIndex((jump) => jump.at === at && jump.condition !== null);
  }

  /** The slow-downs of each path, by its number (model.rs Skill.slowdowns). */
  private slowdowns(timing: SkillTiming, jumps: readonly Jump[]): object[][] {
    return Array.from({ length: 1 << jumps.length }, (_, path) => {
      const taken = jumps.filter((_jump, i) => path & (1 << i)).map(({ at, to }) => ({ from: at, to }));
      const uncut = pathSlowdowns(timing, taken).map((slowdown) => ({ ...slowdown, start: slowdown.from }));
      const resets = (timing.resets ?? []).map(({ at, priority }) => ({ frame: at, priority }));
      return cutAtResets(uncut, resets).map(({ from, scales, priority }) => ({ from, curve: this.curve(scales), untilReset: priority === COMBO_PRIORITY }));
    });
  }

  /** The number of a slow-down's curve (a hit-stop has none: acting.ts). */
  curve(scales: readonly number[]): number {
    const same = (x: readonly number[]) => x.length === scales.length && x.every((scale, i) => scale === scales[i]);
    const known = this.curves.findIndex(same);
    return known >= 0 ? known : this.curves.push([...scales]) - 1;
  }

  private chain({ operator, part }: Owned<KitSkill>, timing: SkillTiming, ways: readonly WayOver[], where: string): object | "over" {
    if (part.kind !== "basic" || timing.specification !== CHAIN_ATTACK) {
      return timing.keepsChain ? { kept: timing.exclusiveFrames + CHAIN_CACHE_FRAMES } : "over";
    }
    const isStep = (id: string) => this.team.kit(operator).skills.some((x) => x.skillId === id && x.kind === "basic" && x.chainStep);
    const found = ways.flatMap(({ from, to, skills, condition }) => {
      const step = skills.find((id) => isStep(id) && (timing.inputMap?.includes(id) ?? true));
      return step === undefined ? [] : [{ skill: this.team.skill(operator, step), condition, from, to }];
    });
    const steps = distinct(found).map(({ to, ...step }, i, all) => {
      // The chain waits as long as the action still runs, unless another step takes its place.
      const isReplaced = all.slice(i + 1).some((other) => other.skill !== step.skill);
      return { ...step, until: isReplaced ? to : Math.max(to, timing.durationFrames), holdsOffFirst: to };
    });
    const isChoice = new Set(steps.map((step) => step.skill)).size > 1;
    this.team.gaps.lackIf(isChoice && steps.some((step) => step.condition !== null), where, "a chain with alternatives under a condition");
    return { steps };
  }
}

/** Each of them once. */
function distinct<T>(all: readonly T[]): T[] {
  return [...new Map(all.map((x) => [JSON.stringify(x), x])).values()];
}
