// A rule list for a compiled team, as the core's player follows it (packages/lean/core/src/rules.rs): cues about the
// fight are the kits' own conditions, a step names a button or the attack input.
import {
  POLICY_JITTER,
  POLICY_REACTION_SECONDS,
  POLICY_WAIT_SECONDS,
  effectiveRules,
  ruleDelayKeys,
  stepsOf,
  type PolicyCue,
  type PolicyStep,
  type RuleList,
} from "@efsim/engine";
import type { Names } from "./compile.ts";
import { inRange } from "./expressions.ts";
import { Gaps } from "./gaps.ts";
import { ELEMENTS, REACTION_OF, elementNamed } from "./words.ts";

const FRAMES_PER_SECOND = 30;
/** Stands for a cue the core doesn't know: the list is refused. */
const REFUSED = "staggered";

export function compileRules(names: Names, given: RuleList): object {
  const list = effectiveRules(given);
  // Its sets are in its rules' cues by now.
  const { opener: first, rules: givenRules, filler, sets: _sets, description: _description, ...rest } = list;
  const compiler = new RuleCompiler(names);
  compiler.gaps.rest(rest, "list", "the rule list");
  compiler.gaps.lackIf(filler === "dive", "the rule list", "filler dive");
  const opener = first.map((step) => compiler.step(step));
  const streams = ruleDelayKeys(list);
  const rules = givenRules.map((rule, number) => ({ ...compiler.rule(`rule ${number + 1}`, rule), stream: streams[number] }));
  compiler.gaps.refuse();
  const player = { reaction: POLICY_REACTION_SECONDS * FRAMES_PER_SECOND, varies: POLICY_JITTER, patience: Math.round(POLICY_WAIT_SECONDS * FRAMES_PER_SECOND) };
  return { opener, rules, presses: compiler.presses.length, player };
}

class RuleCompiler {
  readonly gaps = new Gaps();
  /** The presses the cues tell apart: an operator's button, or the attack input. */
  readonly presses: string[] = [];
  private readonly names: Names;
  private where = "the opener";

  constructor(names: Names) {
    this.names = names;
  }

  rule(where: string, rule: RuleList["rules"][number]): object {
    this.where = where;
    const { when, do: _do, note: _note, set: _set, ...rest } = rule;
    this.gaps.rest(rest, "rule", where);
    const cue = this.cue(when, "comboLit");
    // A combo whose icon is up may be behind an older one: then the player waits.
    const atPress = readsCombo(when) ? this.cue(when, "comboNext") : null;
    return { cue, atPress, steps: stepsOf(rule).map((step) => this.step(step)) };
  }

  step({ operator, cast, shows, ...rest }: PolicyStep): object {
    this.gaps.rest(rest, "step", this.where);
    const press = this.press(operator, cast);
    const number = this.operator(operator);
    if (cast === "basic") {
      this.gaps.lackIf(number !== this.names.controlled, this.where, `a basic attack of ${operator}, whom the player doesn't control,`);
      return { input: "attack", press };
    }
    this.gaps.lackIf(cast === "dive" || cast === "finisher", this.where, `a ${cast} press`);
    // Until the player attacks with whomever they control, and swaps back.
    this.gaps.lackIf(cast === "ultimate" && this.names.takingControl.includes(number), this.where, `an ultimate that takes control, of ${operator},`);
    const shown = this.names.skills.flatMap((skill, i) => (skill.operator === number && skill.label === shows ? [i] : []));
    this.gaps.lackIf(shows !== undefined && shown.length === 0, this.where, `a button of ${operator} that shows ${shows}, no skill of theirs,`);
    return { input: { button: { operator: number, kind: cast, shows: shows === undefined ? null : shown } }, press };
  }

  private press(operator: string, cast: string): number {
    const press = `${operator}:${cast}`;
    return this.presses.includes(press) ? this.presses.indexOf(press) : this.presses.push(press) - 1;
  }

  private operator(id: string): number {
    const number = this.names.operators.indexOf(id);
    this.gaps.lackIf(number < 0, this.where, `operator ${id}, who isn't in the team`);
    return number;
  }

  private cue(cue: PolicyCue, combo: "comboLit" | "comboNext"): object | string {
    const inner = (part: PolicyCue) => this.cue(part, combo);
    const [kind, ...more] = Object.keys(cue) as [string, ...string[]];
    for (const field of more) this.gaps.lack(this.where, `cue ${kind} with ${field}`);
    if ("all" in cue) return { all: cue.all.map(inner) };
    if ("any" in cue) return { any: cue.any.map(inner) };
    if ("not" in cue) return { not: inner(cue.not) };
    if ("combo" in cue) return { [combo]: this.operator(cue.combo) };
    if ("comboCooldown" in cue) return { comboCooled: this.operator(cue.comboCooldown) };
    if ("ultimate" in cue) return { ultimateReady: this.operator(cue.ultimate) };
    if ("sp" in cue) return this.range("sp", cue.sp, (sp) => ({ sp }));
    // The gauge is read to a hundredth of a percent.
    if ("energy" in cue) {
      const { operator, ...range } = cue.energy;
      const number = this.operator(operator);
      return this.range("energy", range, (percent) => ({ energy: { operator: number, share: (percent - 0.005) / 100 } }));
    }
    if ("infliction" in cue) return this.infliction(cue.infliction);
    if ("status" in cue) return this.reaction(cue.status, 1);
    if ("statusLevel" in cue) {
      const { status, ...range } = cue.statusLevel;
      return this.range("statusLevel", range, (level) => this.reaction(status, level));
    }
    if ("stacks" in cue) {
      const { operator, stack, ...range } = cue.stacks;
      const number = this.names.stacks.findIndex((x) => x.owner === operator && x.id === stack);
      return this.range("stacks", range, (atLeast) => ({ fight: { stack: { stack: number, atLeast } } }));
    }
    if ("stagger" in cue) return this.range("stagger", cue.stagger, (percent) => ({ staggerBar: percent }));
    if ("staggered" in cue) return cue.staggered ? "staggered" : { not: "staggered" };
    if ("since" in cue) {
      const { operator, cast, atLeast, ...rest } = cue.since;
      this.gaps.rest(rest, "cue since", this.where);
      return { since: { press: this.press(operator, cast), frames: Math.ceil(atLeast * FRAMES_PER_SECOND) } };
    }
    if ("buff" in cue) {
      const { operator, buff, ...rest } = cue.buff;
      this.gaps.rest(rest, "cue buff", this.where);
      const [number = -1, another] = this.names.buffs.flatMap((x, i) => (x.owner === operator && x.id === buff ? [i] : []));
      this.gaps.lackIf(another !== undefined, this.where, `buff ${buff} of ${operator}, which each operator has their own of,`);
      this.gaps.lackIf(number < 0, this.where, `buff ${buff} of ${operator}, which nothing gives,`);
      return { fight: { anyBuff: [number] } };
    }
    this.gaps.lack(this.where, `cue ${kind}`);
    return REFUSED;
  }

  private reaction(status: string, atLeast: number): object {
    if (status === "breach" && atLeast === 1) return { fight: "breached" };
    this.gaps.lackIf(!(Object.values(REACTION_OF) as string[]).includes(status), this.where, `cue status ${status}`);
    return { fight: { reaction: { reaction: status, atLeast } } };
  }

  /** At least so much of something, less than so much, or both. */
  private range(what: string, { atLeast, below, ...rest }: Range, enough: (amount: number) => object): object {
    this.gaps.rest(rest, `cue ${what}`, this.where);
    return inRange({ ...(atLeast === undefined ? {} : { atLeast }), ...(below === undefined ? {} : { below }) }, enough);
  }

  /** So many stacks of an element, or of any; without a number, one. */
  private infliction({ element, ...range }: Extract<PolicyCue, { infliction: unknown }>["infliction"]): object {
    const named = element === undefined ? undefined : elementNamed(element);
    this.gaps.lackIf(element !== undefined && named === undefined, this.where, `an infliction of ${element}`);
    const elements = named === undefined ? ELEMENTS : [named];
    const stacks = (atLeast: number) => ({ any: elements.map((x) => ({ fight: { infliction: { element: x, atLeast } } })) });
    const isBare = range.atLeast === undefined && range.below === undefined;
    return this.range("infliction", isBare ? { ...range, atLeast: 1 } : range, (amount) => (amount <= 0 ? { all: [] } : stacks(amount)));
  }
}

interface Range {
  readonly atLeast?: number;
  readonly below?: number;
}

function readsCombo(cue: PolicyCue): boolean {
  if ("all" in cue) return cue.all.some(readsCombo);
  if ("any" in cue) return cue.any.some(readsCombo);
  return "not" in cue ? readsCombo(cue.not) : "combo" in cue;
}
