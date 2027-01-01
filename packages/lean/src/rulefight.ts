// A team's fight played by rule lists, and what a report says of one: worked out here from what the core counted and,
// where a report asks for it, from the record of every landing.
import {
  FPS,
  hitsMoments,
  onlyModifiersRead,
  scaleMoments,
  skillSource,
  spentByPress,
  statusOfReaction,
  stepsOf,
  ultimateBuffs,
  type CutUltimate,
  type DamageMoments,
  type GameData,
  type MomentsHit,
  type OperatorKit,
  type PlayerProfile,
  type PolicyCue,
  type PolicyDiagnosis,
  type PolicyStep,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { compileFight, energyAtStart, type CompiledFight, type Names, type Start } from "./compiler/compile.ts";
import { compileRules } from "./compiler/rules.ts";
import { contributionOf, type ContributionReport } from "./contribution.ts";
import { diagnosisOf } from "./diagnosis.ts";
import { Rollouts } from "./rollouts.ts";
import { LeanCore, NEVER, begins, toPlay, type How, type Question, type BuffOn, type FightRecord, type Landing, type MadePress, type Report, type Run, type Tally } from "./core.ts";

/** How long after a press its effect on the presser's ultimate is looked for. */
const CUT_HORIZON = 2 * FPS;
const MINUTE = 60 * FPS;

/** A rule list ready for the core, by a player. */
export interface PlayedList {
  readonly list: RuleList;
  readonly rules: object;
}

/** How a fight by a rule list went, in the old engine's words (engine PolicyRun). */
export interface RuleRun {
  readonly seed: number;
  /** By operator, what it started with. */
  readonly energy: readonly number[];
  readonly total: number;
  /** How long it took: the scenario's length, or up to the end of the first Stagger (RuleFight's `toStagger`). */
  readonly frames: number;
  readonly dps: number;
  /** When the opener's last press was made or given up; 0 where the opener never came to its end. */
  readonly openerEnd: number;
  readonly fired: readonly number[];
  readonly givenUp: readonly { readonly frame: number; readonly step: PolicyStep; readonly rule: number | null }[];
  readonly perOperator: Readonly<Record<string, number>>;
  readonly byKind: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly presses: readonly MadePress[];
  /** From the record: the damage of the first 60 s and of each minute, and the DPS's spread by crits. */
  readonly recorded?: { readonly first60: number; readonly byMinute: readonly number[]; readonly moments: DamageMoments; readonly stagger: InStagger | null };
  readonly diagnosis?: PolicyDiagnosis;
  readonly contribution?: ContributionReport;
}

/** The first Stagger of a fight: the frame of the landing that broke the bar, and the damage after it, in all and by operator, up to the fight's end. */
export interface InStagger {
  readonly from: number;
  readonly damage: number;
  readonly perOperator: Readonly<Record<string, number>>;
}

/** What a report asks of a fight besides its numbers. */
export interface AlsoTold {
  /** What only every single landing tells (RuleRun.recorded). */
  readonly record?: boolean;
  /** What the list leaves on the table (RuleRun.diagnosis). */
  readonly diagnose?: boolean;
  /** Who is responsible for the damage (RuleRun.contribution). */
  readonly contribution?: boolean;
}

/** Where a press's effect in a run is looked for. */
const horizonIn = ({ frames }: Again, frame: number): number => Math.min(frames, frame + CUT_HORIZON);

/** What it takes to play a run's fight once more. */
type Again = Pick<RuleRun, "seed" | "energy" | "presses" | "frames">;

/** A team's fight, compiled once for whatever energy its runs start with. */
export class RuleFight {
  readonly names: Names;
  private readonly fight: CompiledFight;
  private readonly toStagger: boolean;
  private readonly core: LeanCore;

  /** Throws Unsupported where the core can't play the team's fight. `toStagger`: a fight is over with the first Stagger, where that is sooner. */
  constructor(data: GameData, scenario: Omit<TimelineScenario, "rotation" | "startEnergy">, { toStagger = false }: { readonly toStagger?: boolean } = {}) {
    this.fight = compileFight(data, { ...scenario, rotation: [] }, { toStagger });
    this.names = this.fight.names;
    this.toStagger = toStagger;
    this.core = new LeanCore(this.fight.model);
  }

  /** Null: the player without a profile, who takes `reactionSeconds` to notice anything. Throws Unsupported as well. */
  list(list: RuleList, player: PlayerProfile | null, reactionSeconds?: number): PlayedList {
    return { list, rules: compileRules(this.names, list, player, reactionSeconds) };
  }

  /** The list's fights with other decisions tried along them, and which of these cues held there. */
  rollouts(list: RuleList, start: Start, player: PlayerProfile | null, reactionSeconds: number, cues: readonly PolicyCue[]): Rollouts {
    return new Rollouts(this.core, this.fight, list, start, player, reactionSeconds, cues, this.toStagger);
  }

  /** What `play` will be asked next, played on the machine's other threads (LeanCore.ahead). */
  ahead(next: readonly { readonly list: PlayedList; readonly start: Start; readonly seed: number; readonly also?: AlsoTold }[]): void {
    this.core.ahead(next.map(({ list: { rules }, start, seed, also }): Question => toPlay([seed], { rules }, this.how(start, also))));
  }

  private how(start: Start, { record = false, diagnose = false, contribution = false }: AlsoTold = {}): How {
    const all = diagnose || contribution;
    return { energy: energyAtStart(this.names, start), record: record || all, looks: all, endState: all };
  }

  play({ list, rules }: PlayedList, start: Start, seed: number, also: AlsoTold = {}): RuleRun {
    const { record = false, diagnose = false, contribution = false } = also;
    const how = this.how(start, also);
    const { energy } = how;
    const report = this.core.playOne(seed, { rules }, how);
    const { end: frames, statistics, run } = report;
    const { openerEnd, givenUp, presses } = run as Run;
    const steps = [list.opener, ...list.rules.map(stepsOf)];
    return {
      seed,
      energy,
      total: statistics.damage,
      frames,
      dps: (statistics.damage * FPS) / frames,
      openerEnd: openerEnd ?? 0,
      fired: list.rules.map((_, rule) => presses.filter((press) => begins(press, rule)).length),
      givenUp: givenUp.map(({ frame, rule, step }) => ({ frame, rule, step: steps[rule === null ? 0 : rule + 1]?.[step] as PolicyStep })),
      ...this.sources(statistics),
      presses,
      ...(statistics.record && record ? { recorded: this.recorded(statistics.record, frames) } : {}),
      ...(diagnose ? { diagnosis: diagnosisOf({ fight: this.fight, list, energy, report, end: frames }) } : {}),
      ...(contribution ? { contribution: contributionOf({ fight: this.fight, energy, report, frames }) } : {}),
    };
  }

  /** Whose damage it was, and by which kind of skill, trigger or status. */
  private sources({ hits, statuses }: Report["statistics"]): Pick<RuleRun, "perOperator" | "byKind"> {
    const { ctx } = this.fight;
    const perOperator: Record<string, number> = Object.fromEntries(this.names.operators.map((operator) => [operator, 0]));
    const byKind: Record<string, Record<string, number>> = Object.fromEntries(this.names.operators.map((operator) => [operator, {}]));
    const add = ({ landings, damage }: Tally, operator: string, source: () => string) => {
      if (landings === 0) return;
      const kinds = byKind[operator] as Record<string, number>;
      const kind = source();
      perOperator[operator] = (perOperator[operator] as number) + damage;
      kinds[kind] = (kinds[kind] ?? 0) + damage;
    };
    hits.forEach((tally, i) => {
      const { operator, skillId } = this.names.hits[i] as Names["hits"][number];
      add(tally, operator, () => skillSource(ctx, operator, skillId));
    });
    statuses.forEach((tally, i) => {
      const { operator, kind, element } = this.names.classes[i] as Names["classes"][number];
      add(tally, this.names.operators[operator] as string, () => `status:${statusOfReaction(kind, element)}`);
    });
    return { perOperator, byKind };
  }

  private recorded({ landings, suffered }: FightRecord, frames: number): NonNullable<RuleRun["recorded"]> {
    const byMinute = new Array<number>(Math.max(1, Math.ceil(frames / MINUTE))).fill(0);
    let first60 = 0;
    for (const { frame, damage } of landings) {
      const minute = Math.min(byMinute.length - 1, Math.floor(frame / MINUTE));
      byMinute[minute] = (byMinute[minute] as number) + damage;
      if (frame <= MINUTE) first60 += damage;
    }
    const moments = scaleMoments(hitsMoments(landings.map((landing) => this.spread(landing))), FPS / frames);
    return { first60, byMinute, moments, stagger: this.toStagger ? this.inStagger(landings, suffered) : null };
  }

  /** In a fight that ends with the first Stagger, what came after the bar broke; null: it never did. */
  private inStagger(landings: readonly Landing[], suffered: FightRecord["suffered"]): InStagger | null {
    const [before] = suffered.find(([, what]) => "stagger" in what && what.stagger.broke) ?? [];
    if (before === undefined) return null;
    const perOperator: Record<string, number> = {};
    let damage = 0;
    for (const landing of landings.slice(before)) {
      const operator = this.dealerOf(landing);
      perOperator[operator] = (perOperator[operator] ?? 0) + landing.damage;
      damage += landing.damage;
    }
    return { from: landings[before - 1]?.frame ?? 0, damage, perOperator };
  }

  private dealerOf({ source }: Landing): string {
    if ("hit" in source) return (this.names.hits[source.hit] as Names["hits"][number]).operator;
    return this.names.operators[(this.names.classes[source.status] as Names["classes"][number]).operator] as string;
  }

  /** What a landing's damage could have been, for engine moments.ts. */
  private spread({ source, cast, damage, crit_chance: chance, without_crit: low }: Landing): MomentsHit {
    const { operator, skillId, hitId, byChance } = "hit" in source ? (this.names.hits[source.hit] as Names["hits"][number]) : { operator: "", skillId: "", hitId: "", byChance: undefined };
    return {
      operator,
      skillId,
      hitId,
      exact: damage,
      ...(chance > 0 && { critSpread: { chance, low, high: low + (damage - low) / chance } }),
      ...(byChance && cast !== null && { landed: { ...byChance, cast } }),
    };
  }

  /**
   * The battle skills and combos that ended something their operator's own ultimate gave, sooner than it would have ended
   * without the press (engine CutUltimate): gone 2 s after it, and still on in the same fight without it
   * and their next ones. What one of those next ones was there to spend, and did, the press before it didn't end
   * (Avywenna's combo, then the battle skill that recalls her ultimate's lance; round 164).
   */
  cutsOwnUltimate(run: Again): CutUltimate[] {
    const { seed, energy, presses } = run;
    const judged = this.afterOwnUltimate(presses);
    const horizonOf = (frame: number) => horizonIn(run, frame);
    const frames = [...new Set(judged.flatMap(({ frame }) => [frame - 1, horizonOf(frame)]))].sort((a, b) => a - b);
    const { buffs } = this.core.playOne(seed, { presses, buffsAt: frames }, { energy });
    const buffsAt = (frame: number) => buffs[frames.indexOf(frame)] as readonly BuffOn[];
    return judged.flatMap((press, i) => {
      const { frame, skill, ultimate, given } = press;
      const kit = this.kitOf(skill);
      const idOf = (buff: number) => this.names.buffs[buff]?.id as string;
      const next = judged.slice(i + 1).filter((x) => x.frame <= horizonOf(frame) && this.isSameOperatorsSkill(skill, x.skill));
      const spentNext = (buff: number) => next.some((x) => spentByPress(kit, this.skillId(x.skill), idOf(buff)) && buffsAt(x.frame - 1).some((on) => on.buff === buff && isOn(on, x.frame)));
      const later = buffsAt(horizonOf(frame));
      const isOver = (buff: number) => !later.some((x) => x.buff === buff && isOn(x, horizonOf(frame)));
      const had = buffsAt(frame - 1).filter((x) => given.includes(x.buff) && x.given >= ultimate && isOn(x, frame));
      const gone = [...new Set(had.map((x) => x.buff))].filter((buff) => isOver(buff) && !spentByPress(kit, this.skillId(skill), idOf(buff)) && !spentNext(buff));
      return gone.length === 0 ? [] : this.lostBy(press, gone, run);
    });
  }

  /** Of buffs that are gone after a press, those that would be on without it. */
  private lostBy({ index, frame, skill, rule, ultimate }: JudgedPress, gone: readonly number[], run: Again): CutUltimate[] {
    const { seed, energy, presses } = run;
    // Nor with the operator's own next ones: a battle skill right after the combo would have ended the buff as well.
    const without = presses.filter(([, other], i) => i < index || (i > index && !this.isSameOperatorsSkill(skill, other)));
    /** Up to a frame; nobody asks what comes later. */
    const othersTo = (last: number) => ({ presses: without.filter(([at]) => at <= last), onlyWhatStarts: true });
    const horizon = horizonIn(run, frame);
    const [later = []] = this.core.playOne(seed, { ...othersTo(horizon), buffsAt: [horizon] }, { energy }).buffs;
    const kit = this.kitOf(skill);
    return gone.flatMap((buff) => {
      const kept = later.filter((x) => x.buff === buff && isOn(x, horizon));
      if (kept.length === 0) return [];
      const ends = Math.max(...kept.map((x) => x.ends));
      const id = this.names.buffs[buff]?.id as string;
      // What only raises damage is lost only where a hit after the press has it.
      const raises = () => {
        const others = othersTo(ends);
        const { landings } = this.core.playOne(seed, others, { energy, record: true }).statistics.record as FightRecord;
        const raised = landings.filter((x) => x.frame > frame && x.frame <= Math.min(ends, run.frames) && this.isRaised(x, buff));
        const frames = [...new Set(raised.map((x) => x.frame))];
        const before = this.core.playOne(seed, { ...others, buffsAt: frames.map((x) => x - 1) }, { energy }).buffs;
        return frames.some((at, i) => before[i]?.some((x) => x.buff === buff && isOn(x, at)));
      };
      if (onlyModifiersRead(kit, id) && !raises()) return [];
      return [{ frame, operator: this.operatorOf(skill), skill: this.skillId(skill), buff: id, rule, ultimate, ends: ends >= NEVER ? Infinity : ends }];
    });
  }

  /** The battle skills and combos of operators whose last ultimate gives something, with what it gives. */
  private afterOwnUltimate(presses: readonly MadePress[]): JudgedPress[] {
    const last = new Map<string, { readonly ultimate: number; readonly given: readonly number[] }>();
    return presses.flatMap(([frame, skill, step], index) => {
      if (skill === null) return [];
      const operator = this.operatorOf(skill);
      if (this.kindOf(skill) === "ultimate") {
        const ids = ultimateBuffs(this.kitOf(skill), this.skillId(skill));
        last.set(operator, { ultimate: frame, given: this.names.buffs.flatMap((x, i) => (x.owner === operator && ids.has(x.id) ? [i] : [])) });
      }
      const own = last.get(operator);
      return this.isBattleOrCombo(skill) && own && own.given.length > 0 ? [{ index, frame, skill, rule: step?.[0] ?? null, ...own }] : [];
    });
  }

  /** Whether a buff raises damage of a landing's class; no such buff of an ultimate has a condition (tests/lean-rulefight.test.ts). */
  private isRaised({ source }: Landing, buff: number): boolean {
    const { classes, hits } = this.fight.model as { readonly classes: readonly { readonly effects: readonly (readonly unknown[])[] }[]; readonly hits: readonly { readonly class: number }[] };
    const of = "hit" in source ? hits[source.hit]?.class : source.status;
    return (classes[of as number]?.effects[buff]?.length ?? 0) > 0;
  }

  /** Whether another press is a battle skill or combo of the same operator. */
  private isSameOperatorsSkill(skill: number, other: number | null): boolean {
    return other !== null && this.operatorOf(other) === this.operatorOf(skill) && this.isBattleOrCombo(other);
  }

  private isBattleOrCombo(skill: number): boolean {
    return ["battle", "combo"].includes(this.kindOf(skill) as string);
  }

  private kindOf(skill: number): string | undefined {
    return this.kitOf(skill)?.skills.find((x) => x.skillId === this.skillId(skill))?.kind;
  }

  private skillId(skill: number): string {
    return this.names.skills[skill]?.id as string;
  }

  private operatorOf(skill: number): string {
    return this.names.operators[this.names.skills[skill]?.operator as number] as string;
  }

  private kitOf(skill: number): OperatorKit | undefined {
    return this.fight.ctx.kits.get(this.operatorOf(skill));
  }
}

/**
 * By operator, the SP a second their attacks give the team while they are the controlled one: a fight of nothing but basic
 * attacks each. Throws Unsupported where the core can't play one of them.
 */
export function controlledAttackSp(data: GameData, scenario: Omit<TimelineScenario, "rotation">): Readonly<Record<string, number>> {
  const rates = scenario.team.map(({ operator }) => {
    const fight = new RuleFight(data, { ...scenario, controlled: operator });
    const { contribution } = fight.play(fight.list({ opener: [], rules: [], filler: "basic" }, null), scenario, 1, { contribution: true });
    return [operator, ((contribution?.sp.attacks[operator] ?? 0) * FPS) / scenario.durationFrames] as const;
  });
  return Object.fromEntries(rates);
}

interface JudgedPress {
  /** Its place among the presses. */
  readonly index: number;
  readonly frame: number;
  readonly skill: number;
  readonly rule: number | null;
  /** Its operator's last ultimate before, and the buffs that gives. */
  readonly ultimate: number;
  readonly given: readonly number[];
}

/** Neither over nor used up. */
function isOn(buff: BuffOn, frame: number): boolean {
  return buff.kept_by === null && buff.ends > frame;
}
