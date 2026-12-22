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
import { Gaps } from "./gaps.ts";

const FRAMES_PER_SECOND = 30;
/** Stands for a cue the core doesn't know: the list is refused. */
const REFUSED = "staggered";

export function compileRules(names: Names, given: RuleList): object {
  const list = effectiveRules(given);
  const compiler = new RuleCompiler(names);
  const opener = list.opener.map((step) => compiler.step(step));
  const streams = ruleDelayKeys(list);
  const rules = list.rules.map((rule, number) => ({ ...compiler.rule(`rule ${number + 1}`, rule), stream: streams[number] }));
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
    const cue = this.cue(rule.when, "comboLit");
    // A combo whose icon is up may be behind an older one: then the player waits.
    const atPress = readsCombo(rule.when) ? this.cue(rule.when, "comboNext") : null;
    return { cue, atPress, steps: stepsOf(rule).map((step) => this.step(step)) };
  }

  step({ operator, cast, shows }: PolicyStep): object {
    const press = this.press(operator, cast);
    if (cast === "basic") return { input: "attack", press };
    this.gaps.lackIf(cast === "dive" || cast === "finisher", this.where, `a ${cast} press`);
    const number = this.operator(operator);
    const shown = this.names.skills.flatMap((skill, i) => (skill.operator === number && skill.label === shows ? [i] : []));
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
    if ("all" in cue) return { all: cue.all.map(inner) };
    if ("any" in cue) return { any: cue.any.map(inner) };
    if ("not" in cue) return { not: inner(cue.not) };
    if ("combo" in cue) return { [combo]: this.operator(cue.combo) };
    if ("ultimate" in cue) return { ultimateReady: this.operator(cue.ultimate) };
    if ("sp" in cue) return { sp: { atLeast: cue.sp.atLeast ?? null, below: cue.sp.below ?? null } };
    if ("staggered" in cue) return cue.staggered ? "staggered" : { not: "staggered" };
    if ("since" in cue) {
      const { operator, cast, atLeast } = cue.since;
      return { since: { press: this.press(operator, cast), frames: Math.ceil(atLeast * FRAMES_PER_SECOND) } };
    }
    if ("buff" in cue) {
      const { operator, buff } = cue.buff;
      return { fight: { buff: this.names.buffs.findIndex((x) => x.owner === operator && x.id === buff) } };
    }
    this.gaps.lack(this.where, `cue ${Object.keys(cue)[0]}`);
    return REFUSED;
  }
}

function readsCombo(cue: PolicyCue): boolean {
  if ("all" in cue) return cue.all.some(readsCombo);
  if ("any" in cue) return cue.any.some(readsCombo);
  return "not" in cue ? readsCombo(cue.not) : "combo" in cue;
}
