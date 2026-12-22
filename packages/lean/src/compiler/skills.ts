// Skills: what a cast costs, when its hits land, the frames it can skip and what it slows, and the step after it.
import {
  Attr,
  CHAIN_CACHE_FRAMES,
  allActions,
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
import { FINISHER, type Giver, type Hits } from "./hits.ts";
import { CHAIN_ATTACK, interruptions, pressOf } from "./presses.ts";
import type { Owned, Team } from "./team.ts";

/** The game's number for an ultimate (SkillTiming.specification). */
const ULTIMATE = 5;

/** What the core has room for (acting.rs). */
const MOST_JUMPS = 3;
const MOST_NEXT_STEPS = 2;

interface Jump {
  readonly at: number;
  readonly to: number;
  readonly condition: unknown;
}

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
    const { available: _available, followUpOnly: _followUpOnly, pressRing: _pressRing, chainStep: _chainStep, noDodge: _noDodge, ...rest } = more;
    gaps.rest(rest, "skill", reader.where);
    gaps.lackIf(beside !== undefined && beside !== true, reader.where, "skill.beside with a condition");
    gaps.lackIf(part.followUpOnly && kind === "combo", reader.where, "a combo as a follow-up");
    const { timing, ...costs } = skillCosts(ctx, this.team.id(operator), skillId, 0);
    const { spCost, energyCost } = part.followUpOnly ? { spCost: 0, energyCost: 0 } : costs;
    this.checkTiming(timing, reader.where);
    const cooldown = part.followUpOnly ? 0 : (this.cooldowns[number] as number);
    const jumps = this.jumps[number] as readonly Jump[];
    return {
      operator,
      kind,
      finisher: timing.specification === FINISHER,
      beside: beside === true,
      takesControl: takesControl === true,
      spCost: spCost > 0 ? atLeastNone(sumOf([{ fixed: spCost }, buffs.attribute(operator, Attr.AtbCostAddition, null)])) : { fixed: 0 },
      energyCost,
      cooldown: cooldown > 0 ? (timing.startCdFrame ?? 0) + cooldown : null,
      window: needsWindow(ctx, this.team.id(operator), part) ? this.windowOf(operator, number) : null,
      press: pressOf(this.team, this.expressions, owned, reader),
      ...interruptions(this.team, operator, timing),
      duration: timing.durationFrames,
      exclusive: timing.exclusiveFrames,
      exclusiveMark: timing.interruptibleFrom?.[0] ?? null,
      hits: hits.ofSkill(ofKit, { reader, kind, ofSkill: true }),
      uses: hits.usedByCast(ofKit, reader),
      sp: this.sp(owned, timing, hits),
      energyComes: beside ? [] : this.energyComes(teamEnergy ?? [], reader.where),
      jumps,
      ends: timing.ends,
      slowdowns: this.slowdowns(timing, jumps),
      slowsAs: timing.specification === ULTIMATE ? "ultimate" : kind === "combo" ? "combo" : "other",
      chain: this.chain(owned, timing, reader.where),
    };
  }

  /** When the team's ultimate energy for the SP comes; none: at the press. */
  private energyComes(parts: NonNullable<KitSkill["teamEnergy"]>, where: string): object[] {
    return parts.map(({ frame, ratio, detached, ...rest }) => {
      this.team.gaps.rest(rest, "teamEnergy", where);
      return { at: frame, share: ratio, detached: detached === true };
    });
  }

  private checkTiming(timing: SkillTiming, where: string): void {
    const { gaps } = this.team;
    gaps.lackIf(timing.resets?.length, where, "timing resets (a dilation back to 1)");

    gaps.lackIf(timing.windows.some((x) => x.conditional), where, "a conditional skill window");
    gaps.lackIf((timing.interruptibleFrom?.length ?? 0) > 1, where, "two interruptible marks");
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
      return pathSlowdowns(timing, taken).map(({ from, scales }) => ({ from, curve: this.curve(scales) }));
    });
  }

  /** The number of a slow-down's curve (a hit-stop has none: acting.ts). */
  curve(scales: readonly number[]): number {
    const same = (x: readonly number[]) => x.length === scales.length && x.every((scale, i) => scale === scales[i]);
    const known = this.curves.findIndex(same);
    return known >= 0 ? known : this.curves.push([...scales]) - 1;
  }

  private chain({ operator, part }: Owned<KitSkill>, timing: SkillTiming, where: string): object | "over" {
    if (part.kind !== "basic" || timing.specification !== CHAIN_ATTACK) {
      return timing.keepsChain ? { kept: timing.exclusiveFrames + CHAIN_CACHE_FRAMES } : "over";
    }
    const isStep = (id: string) => this.team.kit(operator).skills.some((x) => x.skillId === id && x.kind === "basic" && x.chainStep);
    const steps = timing.windows.flatMap(({ from, to, skills }) => {
      const step = skills.find((id) => isStep(id) && (timing.inputMap?.includes(id) ?? true));
      // The chain waits as long as the action still runs.
      return step === undefined ? [] : [{ skill: this.team.skill(operator, step), from, until: Math.max(to, timing.durationFrames), holdsOffFirst: to }];
    });
    this.team.gaps.lackIf(new Set(steps.map((step) => step.skill)).size > 1, where, "a chain with alternatives");
    this.team.gaps.lackIf(steps.length > MOST_NEXT_STEPS, where, `a chain with more than ${MOST_NEXT_STEPS} windows`);
    return { steps };
  }
}
