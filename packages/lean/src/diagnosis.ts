// What a rule list leaves on the table in one fight (docs/design/rules.md "Diagnosis, marginal values and gear under
// rules"), worked out from what the core recorded of it: everything that landed or was given, and what there was to see on
// each frame.
import { Attr, FPS, SP, attrTotal, panelAt, stepsOf, type EffectDiagnosis, type EnemyDiagnosis, type OperatorDiagnosis, type PolicyDiagnosis, type PolicyStep, type RuleList } from "@efsim/engine";
import type { CompiledFight } from "./compiler/compile.ts";
import { begins, buffsOf, type FightRecord, type Landing, type Look, type Report, type Run } from "./core.ts";

/** A fight that was played with its record, its looks and its end state. */
export interface Recorded {
  readonly fight: CompiledFight;
  readonly list: RuleList;
  /** By operator, what it started with. */
  readonly energy: readonly number[];
  readonly report: Report;
  /** The fight's last frame. */
  readonly end: number;
}

const ELEMENT_NAMES: Readonly<Record<string, string>> = { fire: "Heat", pulse: "Electric", cryst: "Cryo", natural: "Nature" };
const REACTIONS = ["combustion", "corrosion", "electrification", "solidification"];

/** The Stagger takes a hit's part in it from the hit: the one that breaks the bar isn't raised by it. */
const STAGGERED = "Staggered";

/** What the enemy can suffer from, by the names a report has for it. */
const ENEMY_STATES: readonly (readonly [label: string, holds: (look: Look) => boolean])[] = [
  ["Vulnerable", (look) => look.vulnerable],
  ...Object.entries(ELEMENT_NAMES).map(([element, name]) => [`${name} infliction`, (look: Look) => look.infliction === element] as const),
  ...REACTIONS.map((reaction) => [capitalised(reaction), (look: Look) => look.reactions.includes(reaction)] as const),
  ["Breach", (look) => look.breached],
  [STAGGERED, (look) => look.staggered],
];

export function diagnosisOf(recorded: Recorded): PolicyDiagnosis {
  return new Diagnosis(recorded).all();
}

/** A landing in a report's words. */
interface Landed extends Pick<Landing, "frame" | "damage" | "raises"> {
  readonly operator: number;
  readonly element: string;
  /** The kind of skill it is of; `other`: of none, as a status. */
  readonly kind: string;
}

class Diagnosis {
  private readonly fight: CompiledFight;
  private readonly rules: readonly (readonly PolicyStep[])[];
  private readonly run: Run;
  private readonly record: FightRecord;
  private readonly landed: readonly Landed[];
  /** By frame, what there is to see once it is over. */
  private readonly seen: readonly Look[];
  private readonly energyAtStart: readonly number[];
  private readonly energyAtEnd: readonly number[];

  constructor({ fight, list, energy, report, end }: Recorded) {
    this.fight = fight;
    this.rules = list.rules.map(stepsOf);
    this.run = report.run as Run;
    this.record = report.statistics.record as FightRecord;
    this.landed = this.record.landings.map((landing) => this.inWords(landing));
    this.seen = byFrame(this.run, end);
    this.energyAtStart = energy;
    this.energyAtEnd = (report.endState as { readonly energy: readonly number[] }).energy;
  }

  all(): PolicyDiagnosis {
    const damage = this.names.operators.map((_, operator) => sum(this.landed.filter((x) => x.operator === operator)));
    const main = damage.indexOf(Math.max(...damage));
    const ofMain = this.landed.filter((x) => x.operator === main);
    return {
      seconds: (this.seen.length - 1) / FPS,
      operators: damage.map((own, operator) => this.operator(operator, main, own, own / Math.max(1, damage.reduce((a, b) => a + b, 0)))),
      sp: {
        atCapSeconds: this.seconds((look) => look.spFull),
        wastedRegen: this.seconds((look) => look.spFull && look.spRegenerates) * SP.perSecond,
        wastedGrants: this.record.sp.reduce((all, { lost }) => all + lost, 0),
      },
      main: this.id(main),
      effects: this.effects(main, ofMain),
      enemy: this.enemy(ofMain),
      mainUltimates: this.casts(main, "ultimate"),
      startedBehind: this.rules.map((steps, rule) => this.startedBehind(rule, steps)),
    };
  }

  private operator(operator: number, main: number, damage: number, share: number): OperatorDiagnosis {
    const own = this.landed.filter((x) => x.operator === operator);
    return {
      operator: this.id(operator),
      damage,
      share,
      energy: this.energy(operator),
      ultimate: this.ultimate(operator, main),
      combo: this.combo(operator),
      battlePerMinute: this.perMinute(this.casts(operator, "battle")),
      byElement: added(own.map((x) => [x.element, x.damage])),
      byKind: added(own.map((x) => [x.kind, x.damage])),
      whileStaggered: sum(own.filter(isRaisedByStagger)),
    };
  }

  private energy(operator: number): OperatorDiagnosis["energy"] {
    const { ctx, names } = this.fight;
    const given = this.record.energy.filter(({ to }) => to === operator);
    const source = (from: (typeof given)[number]["from"]) => (from === "spentSp" ? "sp" : from === "hit" ? "hits" : `kit:${names.triggers[from.trigger.id]?.id}`);
    const gained = given.reduce((all, { amount }) => all + amount, 0);
    const wasted = given.reduce((all, { lost }) => all + lost, 0);
    const [start, end] = [this.energyAtStart, this.energyAtEnd].map((amounts) => amounts[operator]) as [number, number];
    return {
      start,
      gained,
      bySource: added(given.map(({ from, amount }) => [source(from), amount])),
      spent: start + gained - wasted - end,
      wasted,
      end,
      efficiency: attrTotal(ctx, panelAt(ctx, this.id(operator), 0), Attr.UltimateSpGainScalar),
      cost: names.energyMax[operator] as number,
    };
  }

  private ultimate(operator: number, main: number): OperatorDiagnosis["ultimate"] {
    if (!this.has(operator, "ultimate")) return null;
    const casts = this.casts(operator, "ultimate");
    const isIt = (step: PolicyStep | undefined) => step?.operator === this.id(operator) && step.cast === "ultimate";
    const hasRule = this.rules.some((steps) => steps.some(isIt));
    const why = ({ ultimates, calledFor }: Look) => {
      if (!ultimates.includes(operator)) return null;
      if (!hasRule) return "noRule";
      const calls = calledFor.filter(([rule]) => isIt(this.rules[rule]?.[0]));
      if (calls.length === 0) return "condition";
      return calls.some(([, isNoticed]) => isNoticed) ? "priority" : "reaction";
    };
    const seconds = (reason: string) => this.seconds((look) => why(look) === reason);
    const held = { reaction: seconds("reaction"), priority: seconds("priority"), condition: seconds("condition"), noRule: seconds("noRule") };
    return { casts, perMinute: this.perMinute(casts), heldSeconds: held.reaction + held.priority + held.condition + held.noRule, held, readyEvery: meanGap(this.ultimateReady(operator)), fromMain: meanDistance(this.ultimateReady(main), this.ultimateReady(operator)) };
  }

  /** The frames an operator's ultimate came ready: the first it was, since the fight's start or its cast before. */
  private ultimateReady(operator: number): number[] {
    const ready = this.seen.map(({ ultimates }) => ultimates.includes(operator));
    const casts = this.pressesOf(operator, "ultimate").map(([frame]) => frame);
    return [0, ...casts.map((frame) => frame + 1)].flatMap((from, i) => {
      const first = ready.indexOf(true, from);
      const cast = casts[i];
      if (cast === undefined) return first < 0 ? [] : [first];
      return [first < 0 ? cast : Math.min(first, cast)];
    });
  }

  private combo(operator: number): OperatorDiagnosis["combo"] {
    if (!this.has(operator, "combo")) return null;
    const casts = this.casts(operator, "combo");
    /** Whose icon is ahead of this one; null: it is the first, undefined: it isn't lit. */
    const ahead = ({ combos }: Look) => combos.find(([lit]) => lit === operator)?.[1];
    const behind = this.names.operators.map((id, other) => [id, this.seconds((look) => ahead(look) === other)] as const);
    return {
      casts,
      perMinute: this.perMinute(casts),
      litSeconds: this.seconds((look) => ahead(look) !== undefined),
      behindSeconds: behind.reduce((all, [, seconds]) => all + seconds, 0),
      behindBy: Object.fromEntries(behind.filter(([, seconds]) => seconds > 0)),
      holdingSeconds: this.seconds((look) => ahead(look) === null && look.combos.length > 1),
    };
  }

  /** Other operators' buffs on the main damage dealer's hits. */
  private effects(main: number, ofMain: readonly Landed[]): EffectDiagnosis[] {
    const raising = new Set(ofMain.flatMap(buffsOf));
    const ofOthers = this.names.buffs.flatMap(({ owner, id }, buff) => (raising.has(buff) && owner !== this.id(main) ? [{ owner, id, buff }] : []));
    const effects = ofOthers.map(({ owner, id, buff }) => ({
      owner,
      id,
      label: this.fight.ctx.kits.get(owner)?.buffs.find((x) => x.id === id)?.label ?? id,
      uptime: this.uptime((look) => look.buffs.includes(buff)),
      ...shares(ofMain, (x) => buffsOf(x).includes(buff)),
    }));
    return effects.sort((a, b) => b.onMain - a.onMain);
  }

  private enemy(ofMain: readonly Landed[]): EnemyDiagnosis[] {
    const states = ENEMY_STATES.map(([label, holds]) => ({
      label,
      uptime: this.uptime(holds),
      ...shares(ofMain, (x) => (label === STAGGERED ? isRaisedByStagger(x) : holds(this.lookOf(x)))),
    }));
    return states.filter(({ uptime }) => uptime > 0).sort((a, b) => b.onMain - a.onMain);
  }

  /** How often a rule was begun while a combo of its steps was lit behind an older icon. */
  private startedBehind(rule: number, steps: readonly PolicyStep[]): number {
    const combos = steps.filter((step) => step.cast === "combo").map((step) => step.operator);
    return this.run.presses.filter((press, i) => {
      if (!begins(press, rule)) return false;
      const before = this.run.looks?.findLast(([, presses]) => presses <= i)?.[2] as Look;
      return before.combos.some(([operator, ahead]) => ahead !== null && combos.includes(this.id(operator)));
    }).length;
  }

  private inWords({ frame, source, damage, raises }: Landing): Landed {
    const { classes, hits, operators } = this.names;
    const { hits: compiled } = this.fight.model as { readonly hits: readonly { readonly class: number }[] };
    const { operator, element } = classes["hit" in source ? (compiled[source.hit]?.class as number) : source.status] as (typeof classes)[number];
    const skill = "hit" in source ? hits[source.hit]?.skillId : undefined;
    return { frame, damage, raises, operator, element, kind: this.kindOf(operators[operator] as string, skill) ?? "other" };
  }

  private get names(): CompiledFight["names"] {
    return this.fight.names;
  }

  private id(operator: number): string {
    return this.names.operators[operator] as string;
  }

  private kindOf(operator: string, skill: string | undefined): string | undefined {
    return this.fight.ctx.kits.get(operator)?.skills.find((x) => x.skillId === skill)?.kind;
  }

  private has(operator: number, kind: string): boolean {
    return this.fight.ctx.kits.get(this.id(operator))?.skills.some((x) => x.kind === kind && !x.followUpOnly) ?? false;
  }

  /** The player's casts. */
  private casts(operator: number, kind: string): number {
    return this.pressesOf(operator, kind).length;
  }

  private pressesOf(operator: number, kind: string): Run["presses"] {
    return this.run.presses.filter(([, skill]) => this.kindOf(this.id(operator), skill === null ? undefined : this.names.skills[skill]?.id) === kind);
  }

  private lookOf({ frame }: Landed): Look {
    return this.seen[frame] as Look;
  }

  private seconds(holds: (look: Look) => boolean): number {
    return this.seen.filter(holds).length / FPS;
  }

  private uptime(holds: (look: Look) => boolean): number {
    return this.seen.filter(holds).length / this.seen.length;
  }

  private perMinute(casts: number): number {
    return (casts * 60 * FPS) / (this.seen.length - 1);
  }
}

const isRaisedByStagger = ({ raises }: Landed) => raises.some(({ by }) => by === "stagger");

/** A frame has several looks where something was pressed on it: the last is of its end. */
function byFrame({ looks }: Run, end: number): Look[] {
  const seen: Look[] = [];
  (looks as NonNullable<typeof looks>).forEach(([from, , look], i, all) => {
    for (let frame = from; frame < (all[i + 1]?.[0] ?? end + 1); frame++) seen[frame] = look;
  });
  return seen;
}

/** What part of the damage of these landings, and of the ultimate's among them, some have. */
function shares(landed: readonly Landed[], have: (landed: Landed) => boolean): Pick<EffectDiagnosis, "onMain" | "onMainUltimate"> {
  const share = (of: readonly Landed[]) => (of.length > 0 ? sum(of.filter(have)) / Math.max(1, sum(of)) : 0);
  return { onMain: share(landed), onMainUltimate: share(landed.filter(({ kind }) => kind === "ultimate")) };
}

const sum = (landed: readonly Landed[]) => landed.reduce((all, { damage }) => all + damage, 0);

/** The mean gap between frames in order, in seconds (null: fewer than two). */
function meanGap(frames: readonly number[]): number | null {
  return frames.length < 2 ? null : ((frames.at(-1) as number) - (frames[0] as number)) / (frames.length - 1) / FPS;
}

/** From each of `to`, how far the nearest of `frames` is, on average, in seconds (null: none of either). */
function meanDistance(to: readonly number[], frames: readonly number[]): number | null {
  if (to.length === 0 || frames.length === 0) return null;
  return to.reduce((all, t) => all + Math.min(...frames.map((frame) => Math.abs(frame - t))), 0) / to.length / FPS;
}

/** Amounts by name, those of one name added up. */
function added(amounts: readonly (readonly [name: string, amount: number])[]): Record<string, number> {
  const sums: Record<string, number> = {};
  for (const [name, amount] of amounts) sums[name] = (sums[name] ?? 0) + amount;
  return sums;
}

function capitalised(word: string): string {
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
}
