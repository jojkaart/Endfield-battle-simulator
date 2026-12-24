// A rule list for a compiled team and a player, as the core's follows it (packages/lean/core/src/rules.rs): the things
// there are to notice, cues about the fight as the kits' own conditions; per rule the things it needs; how long the
// player takes over each kind; and the buttons to press.
import {
  POLICY_JITTER,
  POLICY_REACTION_SECONDS,
  POLICY_WAIT_SECONDS,
  countShares,
  effectiveRules,
  hashText,
  noticeShares,
  pressName,
  readThings,
  stepsOf,
  type CueClass,
  type FrameShares,
  type Need,
  type PlayerProfile,
  type PolicyCue,
  type PolicyRule,
  type PolicyStep,
  type Read,
  type RuleList,
} from "@efsim/engine";
import type { Names } from "./compile.ts";
import { enough } from "./expressions.ts";
import { Gaps } from "./gaps.ts";
import { ELEMENTS, REACTION_OF, elementNamed } from "./words.ts";

const FRAMES_PER_SECOND = 30;
/** Ways to meet a rule's cue, each a list of things: more is a cue nobody can read. */
const MOST_WAYS = 32;
/** What always holds. */
const ALWAYS = { fight: { all: [] } };
const isAttack = ({ cast }: PolicyStep) => cast === "basic" || cast === "finisher";

/** What the player without a profile takes to notice something, whatever it is: so long, up to half of it less or more. */
function evenShares(seconds: number): FrameShares {
  const middle = seconds * FRAMES_PER_SECOND;
  // After the last share everything is noticed: at once, without a delay.
  if (middle === 0) return [];
  return Array.from({ length: Math.round(middle * (1 + POLICY_JITTER)) + 1 }, (_, frames) => ((frames + 0.5) / middle - 1) / (2 * POLICY_JITTER) + 0.5);
}

/** By its place among the things, whether it has to be so. */
interface CoreNeed {
  readonly thing: number;
  readonly is: boolean;
}

/** Null: the player without a profile (`tight`), who counts right and takes `reactionSeconds` to notice anything. */
export function compileRules(names: Names, given: RuleList, player: PlayerProfile | null, reactionSeconds = POLICY_REACTION_SECONDS): object {
  // Its sets are in its rules' cues by now.
  const { opener, rules, filler, sets: _sets, description: _description, ...rest } = effectiveRules(given);
  const compiler = new RuleCompiler(names, player, evenShares(reactionSeconds));
  compiler.gaps.rest(rest, "list", "the rule list");
  compiler.gaps.lackIf(filler === "dive", "the rule list", "filler dive");
  const compiled = compiler.list(opener, rules);
  compiler.gaps.refuse();
  return compiled;
}

class RuleCompiler {
  readonly gaps = new Gaps();
  private readonly names: Names;
  private readonly player: PlayerProfile | null;
  private readonly evenShares: FrameShares;
  /** The presses the list tells apart: an operator's button, or the attack input. */
  private readonly presses: string[] = [];
  /** By class of cue, or by the seconds of a wait. */
  private readonly delays = new Map<CueClass | number, FrameShares>();
  private where = "the opener";

  constructor(names: Names, player: PlayerProfile | null, evenShares: FrameShares) {
    this.names = names;
    this.player = player;
    this.evenShares = evenShares;
  }

  list(opener: readonly PolicyStep[], rules: readonly PolicyRule[]): object {
    const planned = opener.map((step) => this.step(step));
    const steps = rules.map((rule, i) => this.steps(`rule ${i + 1}`, rule));
    const read = readThings(rules.map((rule) => ({ when: this.byEachUltimate(rule.when), first: stepsOf(rule)[0] as PolicyStep })));
    const needs = read.rules.map(({ need }, i) => this.waysToMeet(`rule ${i + 1}`, need));
    const things = read.things.map((thing, i) => {
      this.where = `rule ${1 + read.rules.findIndex(({ need }) => reads(need, i))}`;
      return this.thing(thing, read.presses);
    });
    const beginning = (press: string) => read.rules.flatMap((rule, i) => (read.presses[rule.press]?.name === press ? [i] : []));
    const ringMiss = this.player?.ringMiss ?? 0;
    return {
      opener: planned,
      rules: needs.map((ways, i) => ({ needs: ways, steps: steps[i] })),
      things,
      presses: this.presses.map((press) => ({ rules: beginning(press), waits: hashText(`count|${press}`) })),
      delays: [...this.delays.values()],
      finalStrikes: this.names.finalStrikes,
      missedRings: ringMiss === 0 ? null : { share: ringMiss, streams: this.names.skills.map(({ operator, id }) => hashText(`ring|${this.names.operators[operator]}|${id}`)) },
      patience: Math.round(POLICY_WAIT_SECONDS * FRAMES_PER_SECOND),
    };
  }

  private steps(where: string, rule: PolicyRule): object[] {
    this.where = where;
    const { when, do: _do, note: _note, set: _set, ...rest } = rule;
    this.gaps.rest(rest, "rule", where);
    this.knowsParts(when);
    return stepsOf(rule).map((step) => this.step(step));
  }

  /** The engine reads a cue made of cues by the first field it has. */
  private knowsParts(cue: PolicyCue): void {
    const [kind, ...more] = Object.keys(cue) as [string, ...string[]];
    for (const field of more) this.gaps.lack(this.where, `cue ${kind} with ${field}`);
    if ("all" in cue || "any" in cue) ("all" in cue ? cue.all : cue.any).forEach((part) => this.knowsParts(part));
    if ("not" in cue) this.knowsParts(cue.not);
  }

  /** A cue with how many ultimates are ready said by which: the player looks at one after the other. */
  private byEachUltimate(cue: PolicyCue, absent = false): PolicyCue {
    if ("not" in cue) return this.byEachUltimate(cue.not, !absent);
    if ("all" in cue || "any" in cue) {
      const parts = ("all" in cue ? cue.all : cue.any).map((part) => this.byEachUltimate(part, absent));
      return "all" in cue !== absent ? { all: parts } : { any: parts };
    }
    if (!("ultimates" in cue)) return absent ? { not: cue } : cue;
    const { atLeast = 0, below = Infinity } = cue.ultimates;
    const ready = this.names.operators.map((ultimate): PolicyCue => ({ ultimate }));
    const enoughReady = (many: number) => anySoMany(many, ready);
    // Fewer than two of four: three that aren't.
    const fewer = (many: number) => anySoMany(ready.length + 1 - many, ready.map((not): PolicyCue => ({ not })));
    return absent ? { any: [fewer(atLeast), enoughReady(below)] } : { all: [enoughReady(atLeast), fewer(below)] };
  }

  private step(step: PolicyStep): object {
    const { operator, cast, shows, ...rest } = step;
    this.gaps.rest(rest, "step", this.where);
    const number = this.operator(operator);
    this.gaps.lackIf(isAttack(step) && number !== this.names.controlled, this.where, `a ${cast === "basic" ? "basic attack" : cast} of ${operator}, whom the player doesn't control,`);
    this.gaps.lackIf(cast === "dive", this.where, "a dive press");
    this.gaps.lackIf(cast === "finisher" && !this.names.finisher, this.where, `a finisher of ${operator}, who has none,`);
    this.gaps.lackIf(shows !== undefined && this.showing(step).length === 0, this.where, `a button of ${operator} that shows ${shows}, no skill of theirs,`);
    const input = cast === "basic" ? "attack" : cast === "finisher" ? "finisher" : { button: this.button(step) };
    return { input, press: this.press(pressName(step)) };
  }

  private button(step: PolicyStep): object {
    return { operator: this.names.operators.indexOf(step.operator), kind: step.cast, shows: step.shows === undefined ? null : this.showing(step) };
  }

  private showing({ operator, shows }: PolicyStep): number[] {
    return this.names.skills.flatMap((skill, i) => (this.names.operators[skill.operator] === operator && skill.label === shows ? [i] : []));
  }

  private press(name: string): number {
    return this.presses.includes(name) ? this.presses.indexOf(name) : this.presses.push(name) - 1;
  }

  /** Its need as one of some lists: `all` of several `any` is each choice of one from each. */
  private waysToMeet(where: string, need: Need): readonly (readonly CoreNeed[])[] {
    if ("of" in need) return [[{ thing: need.of, is: !need.absent }]];
    if ("any" in need) return need.any.flatMap((part) => this.waysToMeet(where, part));
    return need.all.reduce<readonly (readonly CoreNeed[])[]>((ways, part) => {
      const both = this.waysToMeet(where, part).flatMap((more) => ways.map((way) => [...way, ...more]));
      this.gaps.lackIf(both.length > MOST_WAYS, where, `a cue with more than ${MOST_WAYS} ways to meet it`);
      return both.slice(0, MOST_WAYS);
    }, [[]]);
  }

  private thing({ thing: { sight, cls, count, anew }, press }: Read["things"][number], presses: Read["presses"]): object {
    const buttonOf = anew ? this.press(presses[press as number]?.name as string) : null;
    const seen = { delays: [this.delay(cls), this.delay(cls === "gauge" ? "icon" : cls)], buttonOf };
    // The attack button is always lit.
    if ("button" in sight) return { cue: isAttack(sight.button) ? ALWAYS : { usable: this.button(sight.button) }, ...seen };
    if ("finalStrikes" in sight) {
      const cue = this.atLeast("finalStrikes", sight.finalStrikes, (atLeast) => ({ finalStrikes: { press: this.press(presses[press as number]?.name as string), atLeast } }));
      return { cue, ...seen };
    }
    if (count) {
      const { operator: _operator, cast: _cast, atLeast: _atLeast, ...rest } = "since" in sight ? sight.since : {};
      this.gaps.rest(rest, "cue since", this.where);
      return { cue: { since: { press: this.press(count.press), delays: this.delay(count.seconds) } }, ...seen, delays: null };
    }
    return { cue: this.cue(sight), ...seen };
  }

  /** Its place among the delays. */
  private delay(of: CueClass | number): number {
    if (!this.delays.has(of)) this.delays.set(of, typeof of === "number" ? this.counts(of) : this.player ? noticeShares(this.player, of) : this.evenShares);
    return [...this.delays.keys()].indexOf(of);
  }

  private counts(seconds: number): FrameShares {
    if (this.player) return countShares(this.player, seconds);
    return new Array(Math.ceil(seconds * FRAMES_PER_SECOND)).fill(0);
  }

  private operator(id: string): number {
    const number = this.names.operators.indexOf(id);
    this.gaps.lackIf(number < 0, this.where, `operator ${id}, who isn't in the team`);
    return number;
  }

  /** What there is to see, without `all`, `any` or `not`: of a range the engine has made its two thresholds. */
  private cue(cue: PolicyCue): object {
    if ("combo" in cue) return { combo: this.operator(cue.combo) };
    if ("comboCooldown" in cue) return { comboCooled: this.operator(cue.comboCooldown) };
    if ("ultimate" in cue) return { usable: { operator: this.operator(cue.ultimate), kind: "ultimate", shows: null } };
    if ("sp" in cue) return this.atLeast("sp", cue.sp, (sp) => ({ sp }));
    // The gauge is read to a hundredth of a percent.
    if ("energy" in cue) {
      const { operator, ...range } = cue.energy;
      const number = this.operator(operator);
      return this.atLeast("energy", range, (percent) => ({ energy: { operator: number, amount: ((percent - 0.005) / 100) * (this.names.energyMax[number] as number) } }));
    }
    if ("infliction" in cue) return this.infliction(cue.infliction);
    if ("status" in cue) return this.reaction(cue.status, 1);
    if ("statusLevel" in cue) {
      const { status, ...range } = cue.statusLevel;
      return this.atLeast("statusLevel", range, (level) => this.reaction(status, level));
    }
    if ("stacks" in cue) {
      const { operator, stack, ...range } = cue.stacks;
      const number = this.names.stacks.findIndex((x) => x.owner === operator && x.id === stack);
      this.gaps.lackIf(number < 0, this.where, `stacks ${stack} of ${operator}, which nobody has,`);
      return this.atLeast("stacks", range, (many) => ({ fight: enough({ stack: number }, many) }));
    }
    if ("vulnerable" in cue) return this.atLeast("vulnerable", cue.vulnerable, (stacks) => ({ fight: enough("vulnerableStacks", stacks) }));
    if ("stagger" in cue) return this.atLeast("stagger", cue.stagger, (percent) => ({ staggerBar: percent }));
    if ("staggered" in cue) return { fight: cue.staggered ? "staggered" : { not: "staggered" } };
    if ("buff" in cue) {
      const { operator, buff, ...rest } = cue.buff;
      this.gaps.rest(rest, "cue buff", this.where);
      const [number = -1, another] = this.names.buffs.flatMap((x, i) => (x.owner === operator && x.id === buff ? [i] : []));
      this.gaps.lackIf(another !== undefined, this.where, `buff ${buff} of ${operator}, which each operator has their own of,`);
      this.gaps.lackIf(number < 0, this.where, `buff ${buff} of ${operator}, which nothing gives,`);
      return { fight: { anyBuff: [number] } };
    }
    this.gaps.lack(this.where, `cue ${Object.keys(cue)[0]}`);
    return ALWAYS;
  }

  private reaction(status: string, atLeast: number): object {
    if (status === "breach" && atLeast === 1) return { fight: "breached" };
    this.gaps.lackIf(!(Object.values(REACTION_OF) as string[]).includes(status), this.where, `cue status ${status}`);
    return { fight: { reaction: { reaction: status, atLeast } } };
  }

  /** At least so much of something; there is always nothing of it. */
  private atLeast(what: string, { atLeast = 0, ...rest }: { readonly atLeast?: number }, cue: (amount: number) => object): object {
    this.gaps.rest(rest, `cue ${what}`, this.where);
    return atLeast <= 0 ? ALWAYS : cue(atLeast);
  }

  /** So many stacks of an element, or of any; without a number, one. */
  private infliction({ element, atLeast = 1, ...rest }: Extract<PolicyCue, { infliction: unknown }>["infliction"]): object {
    const named = element === undefined ? undefined : elementNamed(element);
    this.gaps.lackIf(element !== undefined && named === undefined, this.where, `an infliction of ${element}`);
    const elements = named === undefined ? ELEMENTS : [named];
    return this.atLeast("infliction", { ...rest, atLeast }, (stacks) => ({ fight: { any: elements.map((x) => enough({ inflictionStacks: x }, stacks)) } }));
  }
}

/** So many of some cues, whichever. */
function anySoMany(many: number, cues: readonly PolicyCue[]): PolicyCue {
  const choices = (left: number, from: readonly PolicyCue[]): readonly (readonly PolicyCue[])[] =>
    left <= 0 ? [[]] : from.flatMap((cue, i) => choices(left - 1, from.slice(i + 1)).map((others) => [cue, ...others]));
  return { any: choices(many, cues).map((all) => ({ all })) };
}

/** Whether a need reads a thing. */
function reads(need: Need, thing: number): boolean {
  return "of" in need ? need.of === thing : ("all" in need ? need.all : need.any).some((part) => reads(part, thing));
}
