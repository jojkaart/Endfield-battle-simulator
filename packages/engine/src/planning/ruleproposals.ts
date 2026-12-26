// Rule edits that explain deviations (round 85; docs/design/rules.md "Rollouts from the list's own fight"): the
// deviations played (packages/lean rollouts.ts: a rule held, a button pressed) with what each gained and the visible cues at its
// moment, read for an edit a player can follow that covers the gaining ones and leaves the losing ones out:
//
// - a rule whose hold gains where a cue holds waits for that cue to end (a guard);
// - a rule whose hold gains unless another button was just pressed becomes a sequence after that press ("combo A, then
//   ultimate B"), its own rule gone (Rossi's ultimate, which her combo's crit buff makes: the gauge alone fired it);
// - a rule whose hold gains everywhere goes;
// - a press that gains where a cue holds becomes a rule before the ones it went before, or, where the list has the
//   press in a later rule, that rule's line again higher up under the cue.
//
// One set of rollouts is read by every cue at once, so a hypothesis costs nothing to ask and many are asked: an edit's
// estimate is biased up by the pick and is only a reason to play it (the guided search's judging: common seeds, both
// starts, the example checks). The estimate is first order: the deviations are at states the list itself reaches, one
// at a time, where the edited list deviates again and again and reaches other states.

import { type GameData } from "../core.ts";
import { COMPLEXITY_PRICE } from "./ruleedits.ts";
import { allOf, cueCost, describeCue, describeStep, learnability, partsOf, stepsOf, visibleBuffs, visibleStacks, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList } from "./policy.ts";

/** The visible cues a guard may read, for a team. */
export function rolloutCues(data: GameData, team: readonly string[]): PolicyCue[] {
  const cues: PolicyCue[] = [];
  const has = (op: string, kind: string) => (data.kits.operators[op]?.skills ?? []).some((s) => s.kind === kind && !s.followUpOnly);
  for (const op of team) {
    if (has(op, "ultimate")) cues.push({ ultimate: op });
    if (has(op, "combo")) cues.push({ combo: op });
    for (const buff of visibleBuffs(data, op)) cues.push({ buff: { operator: op, buff } });
    for (const stack of visibleStacks(data, op)) {
      const max = data.kits.operators[op]?.stacks?.find((s) => s.id === stack)?.max ?? 1;
      for (const n of new Set([1, max])) cues.push({ stacks: { operator: op, stack, atLeast: n } });
    }
  }
  cues.push({ staggered: true });
  for (const n of [50, 70, 85]) cues.push({ stagger: { atLeast: n } });
  for (const status of ["solidification", "corrosion", "combustion", "electrification", "breach"]) cues.push({ status });
  for (const element of ["heat", "electric", "cryo", "nature"]) cues.push({ infliction: { element } });
  cues.push({ vulnerable: { atLeast: 1 } }, { sp: { atLeast: 100 } }, { sp: { atLeast: 200 } });
  // What tells the fight's starts apart (2026-11-22): ultimates piling up, how full each gauge is; and the reactions' full strength.
  cues.push({ ultimates: { atLeast: 2 } });
  for (const op of team) if (has(op, "ultimate")) cues.push({ energy: { operator: op, atLeast: 50 } });
  for (const status of ["corrosion", "electrification"]) cues.push({ statusLevel: { status, atLeast: 4 } });
  cues.push({ sp: { atLeast: 150 } }, { sp: { atLeast: 250 } }, { stagger: { atLeast: 30 } });
  for (const n of [2, 3, 4]) cues.push({ vulnerable: { atLeast: n } });
  for (const n of [1, 2, 3, 4]) cues.push({ infliction: { atLeast: n } });
  for (const op of team) for (const n of [25, 75]) cues.push({ energy: { operator: op, atLeast: n } });
  for (const op of team) cues.push({ comboCooldown: op });
  return cues;
}

/** One deviation played: where, what, and its gain. */
export interface DeviationSample {
  /** The fight it is from (start and seed) and its frame there: gains are summed per fight. */
  readonly fight: string;
  readonly frame: number;
  /** The rule that fired at the moment (its index), or null (a sampled moment between). */
  readonly rule: number | null;
  /** For each cue of the pool, whether it held. */
  readonly cues: readonly boolean[];
  /** The buttons pressed just before, the last first. */
  readonly recent?: readonly PolicyStep[];
  /** The rule that fired held for so many seconds, or a button pressed first. */
  readonly hold?: number;
  readonly press?: PolicyStep;
  /** Damage against the list's own decision, as a share of a whole fight's damage. */
  readonly gain: number;
  /** How many moments of its kind it stands for, the frequent ones being thinned (default 1). */
  readonly weight?: number;
}

export interface ProposalOptions {
  /** Fewest moments an edit's condition covers (default 8). */
  readonly minSupport?: number;
  /** What a point of complexity is worth, as a share of the fight's damage (default COMPLEXITY_PRICE). */
  readonly price?: number;
  /** Most proposals (default 12), at most `perPress` (default 3) for one rule's hold or one press. */
  readonly most?: number;
  readonly perPress?: number;
  /** Frames within which two moments of one fight count as one chance to press (default 150: 5 s). */
  readonly gap?: number;
  /** What a sample stands for (1 / the share of the moments sampled; default 1). */
  readonly weight?: number;
}

export interface RuleProposal {
  readonly text: string;
  readonly list: RuleList;
  readonly kind: "guard" | "drop" | "press" | "sequence";
  /** The moments the edit's condition covers, and their mean gain ± its standard error (shares of a fight's damage). */
  readonly support: number;
  readonly mean: number;
  readonly se: number;
  /** The first-order gain a fight (the covered moments' gains, summed per fight), biased up by the pick. */
  readonly perFight: number;
  readonly score: number;
}

interface Literal {
  readonly cue: PolicyCue;
  readonly test: (s: DeviationSample) => boolean;
  readonly cost: number;
  /** A press just made (or not made) instead of a cue: only a sequence can say it. */
  readonly after?: { readonly step: PolicyStep; readonly made: boolean };
}

/** The cue's opposite in a player's words: a level "at least n" turned into "below n" (and back), Staggered into not, else `not`. */
export function negate(cue: PolicyCue): PolicyCue {
  if ("not" in cue) return cue.not;
  if ("staggered" in cue) return { staggered: !cue.staggered };
  const kind = Object.keys(cue)[0] as string;
  const range = (cue as unknown as Record<string, unknown>)[kind];
  if (typeof range !== "object" || range === null || Array.isArray(range)) return { not: cue };
  const { atLeast, below, ...rest } = range as { atLeast?: number; below?: number };
  if (kind === "since" || kind === "finalStrikes" || (atLeast === undefined) === (below === undefined)) return { not: cue };
  return { [kind]: { ...rest, ...(atLeast !== undefined ? { below: atLeast } : { atLeast: below }) } } as unknown as PolicyCue;
}

/** A cue harder to watch than an ultimate's icon is in no list a step away: rank 5 and up are gauges, cooldowns and timers. */
const EASY_RANK = 4;

/**
 * Every list one step from this one, but those with something taken away or two ultimates pressed together, which any
 * search tries (ruleedits.ts listEdits): a rule at another place, with a condition more or another instead of one of its
 * own, with a press more; an opener of one press. Over a thousand, none with a reason. `samples` (of the list's own
 * fights) leave out what would change nothing: a condition that always or never holds, or that holds at each press of
 * the rule it is added to.
 */
export function nearbyEdits(data: GameData, team: readonly string[], list: RuleList, cues: readonly PolicyCue[], samples: readonly DeviationSample[]): { readonly list: RuleList; readonly text: string }[] {
  const edits: { list: RuleList; text: string }[] = [];
  const pressed = (step: PolicyStep) => describeStep(data, step);
  const said = (cue: PolicyCue) => `"${describeCue(data, cue)}"`;
  const conditions = cues.flatMap((cue, i) => {
    if (cueCost(cue).rank > EASY_RANK) return [];
    const holding = samples.filter((s) => s.cues[i]);
    if (holding.length === 0 || holding.length === samples.length) return [];
    const at = (among: readonly DeviationSample[]) => new Set(among.map(({ rule }) => rule));
    const missing = at(samples.filter((s) => !s.cues[i]));
    // A sign and its opposite, each with the rules it would hold back.
    return [{ cue, holdsBack: missing }, { cue: negate(cue), holdsBack: at(holding) }];
  });
  list.rules.forEach((rule, i) => {
    const steps = stepsOf(rule);
    const [first] = steps as readonly [PolicyStep, ...PolicyStep[]];
    const named = `rule ${i + 1} (${steps.map(pressed).join(", then ")})`;
    const others = list.rules.filter((_, j) => j !== i);
    others.forEach((_, j) => {
      const to = j < i ? j : j + 1;
      edits.push({ list: { ...list, rules: [...others.slice(0, to), rule, ...others.slice(to)] }, text: `Rule ${i + 1} (${steps.map(pressed).join(", then ")}) as rule ${to + 1}` });
    });
    const instead = (changed: PolicyRule, text: string) => edits.push({ list: { ...list, rules: list.rules.map((r, j) => (j === i ? changed : r)) }, text });
    const parts = partsOf(rule.when);
    /** The icon its own button lights up. */
    const isOwn = (cue: PolicyCue) => ("ultimate" in cue && first.cast === "ultimate" && cue.ultimate === first.operator) || ("combo" in cue && first.cast === "combo" && cue.combo === first.operator);
    for (const { cue, holdsBack } of conditions) {
      if (parts.some((part) => JSON.stringify(part) === JSON.stringify(cue))) continue;
      if (parts.filter((part) => !isOwn(part)).length < 3 && holdsBack.has(i)) instead({ ...rule, when: allOf([...parts, cue]) }, `Only while ${said(cue)}: ${named}`);
      parts.forEach((part, k) => {
        if (!isOwn(part)) instead({ ...rule, when: allOf(parts.map((x, j) => (j === k ? cue : x))) }, `${said(cue)} instead of ${said(part)}: ${named}`);
      });
    }
    if (steps.length < 3) {
      for (const operator of team)
        for (const cast of ["battle", "combo", "ultimate"] as const) {
          const step: PolicyStep = { operator, cast };
          if (steps.some((x) => x.operator === operator && x.cast === cast)) continue;
          instead({ ...rule, do: [...steps, step] }, `${pressed(step)} after ${named}`);
          if (cast === "battle" && first.cast !== "battle") instead({ ...rule, do: [step, ...steps] }, `${pressed(step)} before ${named}`);
        }
    }
  });
  for (const operator of team) for (const cast of ["battle", "ultimate"] as const) edits.push({ list: { ...list, opener: [{ operator, cast }] }, text: `An opener of ${pressed({ operator, cast })}` });
  return edits;
}

const stats = (xs: readonly number[]) => {
  const n = xs.length;
  const mean = xs.reduce((a, x) => a + x, 0) / Math.max(1, n);
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : Infinity;
  return { n, mean, se: sd / Math.sqrt(Math.max(1, n)) };
};

/** The moments that are one chance to press each: of those of one fight closer than `gap` frames, the first. */
function chances(samples: readonly DeviationSample[], gap: number): number {
  const last = new Map<string, number>();
  let n = 0;
  for (const s of [...samples].sort((a, b) => (a.fight === b.fight ? a.frame - b.frame : a.fight < b.fight ? -1 : 1))) {
    const p = last.get(s.fight);
    if (p !== undefined && s.frame - p < gap) continue;
    last.set(s.fight, s.frame);
    n++;
  }
  return n;
}

interface Split {
  readonly literals: readonly Literal[];
  readonly covered: readonly DeviationSample[];
  readonly mean: number;
  readonly se: number;
  readonly perFight: number;
  readonly score: number;
}

/**
 * The best conditions for a set of samples: every literal alone, and each of the best few with a second one, scored by
 * the gain a fight less one standard error and the cues' price. Conditions that cover the same moments are one (the
 * cheapest).
 */
function bestSplits(samples: readonly DeviationSample[], literals: readonly Literal[], fights: number, o: Required<ProposalOptions>, everywhere: boolean): Split[] {
  const seen = new Map<string, Split>();
  const judge = (ls: readonly Literal[]): Split | null => {
    const covered = samples.filter((s) => ls.every((l) => l.test(s)));
    if (covered.length < o.minSupport) return null;
    if (ls.length > 0 && covered.length === samples.length) return null;
    const { mean, se } = stats(covered.map((s) => s.gain));
    const often = (chances(covered, o.gap) * o.weight * (covered.reduce((a, s) => a + (s.weight ?? 1), 0) / covered.length)) / fights;
    const perFight = mean * often;
    const seFight = se * often;
    const split = { literals: ls, covered, mean, se, perFight, score: perFight - seFight - o.price * ls.reduce((a, l) => a + l.cost, 0) };
    const key = covered.map((s) => `${s.fight}:${s.frame}`).join(" ");
    const was = seen.get(key);
    if (was === undefined || split.score > was.score) seen.set(key, split);
    return split;
  };
  if (everywhere) judge([]);
  const singles = literals.flatMap((l) => judge([l]) ?? []).sort((a, b) => b.score - a.score);
  // A press just made stands alone: a sequence has no second condition to carry.
  for (const s of singles.filter((x) => !x.literals[0]?.after).slice(0, 6)) for (const l of literals) if (l !== s.literals[0] && !l.after) judge([...s.literals, l]);
  return [...seen.values()].filter((s) => s.perFight > 0).sort((a, b) => b.score - a.score);
}

/** The rule edits the samples speak for, best first (module comment). `cues` is the pool the samples' `cues` index. */
export function proposeRules(data: GameData, list: RuleList, cues: readonly PolicyCue[], samples: readonly DeviationSample[], options: ProposalOptions = {}): RuleProposal[] {
  const o: Required<ProposalOptions> = { minSupport: 8, price: COMPLEXITY_PRICE, most: 12, perPress: 3, gap: 150, weight: 1, ...options };
  const fights = Math.max(1, new Set(samples.map((s) => s.fight)).size);
  const presses = new Map(samples.flatMap((s) => (s.recent ?? []).map((x) => [JSON.stringify(x), x] as const)));
  const literals: Literal[] = [
    ...cues.flatMap((cue, i): Literal[] => [
      { cue, test: (s) => s.cues[i] === true, cost: cueCost(cue).cost },
      { cue: negate(cue), test: (s) => s.cues[i] !== true, cost: cueCost(cue).cost },
    ]),
    ...[...presses].flatMap(([key, step]): Literal[] => {
      const made = (s: DeviationSample) => (s.recent ?? []).some((x) => JSON.stringify(x) === key);
      return [
        { cue: { any: [] }, test: made, cost: 0, after: { step, made: true } },
        { cue: { any: [] }, test: (s) => !made(s), cost: 0, after: { step, made: false } },
      ];
    }),
  ];
  /** `then` right after `first`, where the list presses `first`: a sequence before that rule (null: no rule of the list presses it, or it is one itself). */
  const sequence = (rules: readonly PolicyRule[], first: PolicyStep, then: PolicyStep, also: readonly PolicyCue[]): PolicyRule[] | null => {
    const at = rules.findIndex((r) => ((s) => s.length === 1 && s[0]?.operator === first.operator && s[0].cast === first.cast && (s[0].shows === undefined || s[0].shows === first.shows))(stepsOf(r)));
    const own = rules[at];
    if (!own) return null;
    return [...rules.slice(0, at), { ...own, when: allOf([...partsOf(own.when), ...also]), do: [first, then] }, ...rules.slice(at)];
  };
  const out: RuleProposal[] = [];
  const base = learnability(list).complexity;
  const add = (kind: RuleProposal["kind"], text: string, next: RuleList, s: Split) => {
    const grown = learnability(next).complexity - base;
    const seFight = s.mean === 0 ? 0 : (s.se * s.perFight) / s.mean;
    out.push({ kind, text, list: next, support: s.covered.length, mean: s.mean, se: s.se, perFight: s.perFight, score: s.perFight - Math.abs(seFight) - o.price * grown });
  };
  const words = (s: Split) => s.literals.map((l) => describeCue(data, l.cue)).join(" and ");

  // A rule held: it waits while the condition holds (the guard is the condition's negation), or goes.
  list.rules.forEach((rule, i) => {
    const held = samples.filter((s) => s.rule === i && s.hold !== undefined);
    const found = new Map<string, { split: Split; seconds: number }>();
    for (const seconds of new Set(held.map((s) => s.hold as number))) {
      for (const split of bestSplits(held.filter((s) => s.hold === seconds), literals, fights, o, true)) {
        const k = JSON.stringify(split.literals.map((l) => l.after ?? l.cue));
        if (split.score > (found.get(k)?.split.score ?? -Infinity)) found.set(k, { split, seconds });
      }
    }
    const byScore = [...found.values()].sort((a, b) => b.split.score - a.split.score);
    // Sequences beside the guards, not instead of them: they say the same moments in an easier cue (a combo's icon).
    const chosen = [...byScore.filter((x) => !x.split.literals[0]?.after).slice(0, o.perPress), ...byScore.filter((x) => x.split.literals[0]?.after?.made === false).slice(0, o.perPress)];
    for (const { split, seconds } of chosen) {
      const name = stepsOf(rule).map((s) => describeStep(data, s)).join(", then ");
      if (split.literals.length === 0) {
        add("drop", `Drop rule ${i + 1} (${name}): held ${seconds} s it gains everywhere`, { ...list, rules: list.rules.filter((_, j) => j !== i) }, split);
        continue;
      }
      const after = split.literals[0]?.after;
      if (after) {
        const steps = stepsOf(rule);
        const rules = steps.length === 1 && !after.made ? sequence(list.rules.filter((_, j) => j !== i), after.step, steps[0] as PolicyStep, partsOf(rule.when)) : null;
        if (rules) add("sequence", `Rule ${i + 1} (${name}) only right after ${describeStep(data, after.step)}, as one sequence`, { ...list, rules }, split);
        continue;
      }
      const negated = split.literals.map((l) => negate(l.cue));
      const guard: PolicyCue = negated.length === 1 ? (negated[0] as PolicyCue) : { any: negated };
      const next: PolicyRule = { ...rule, when: allOf([...partsOf(rule.when), guard]) };
      add("guard", `Rule ${i + 1} (${name}) not while ${words(split)}`, { ...list, rules: list.rules.map((r, j) => (j === i ? next : r)) }, split);
    }
  });

  // A press made first: a rule for it under the condition, before the first rule it went before.
  const pressed = new Map<string, DeviationSample[]>();
  for (const s of samples) if (s.press) (pressed.get(JSON.stringify(s.press)) ?? pressed.set(JSON.stringify(s.press), []).get(JSON.stringify(s.press)) as DeviationSample[]).push(s);
  for (const [key, mine] of pressed) {
    const step = JSON.parse(key) as PolicyStep;
    const own: PolicyCue[] = step.cast === "ultimate" ? [{ ultimate: step.operator }] : step.cast === "combo" ? [{ combo: step.operator }] : [];
    for (const split of bestSplits(mine, literals, fights, o, own.length > 0).slice(0, o.perPress)) {
      const over = split.covered.flatMap((s) => (s.rule === null ? [] : [s.rule]));
      const at = over.length ? Math.min(...over) : list.rules.length;
      const after = split.literals[0]?.after;
      if (after) {
        const rules = after.made ? sequence(list.rules, after.step, step, own) : null;
        if (rules) add("sequence", `${describeStep(data, step)} right after ${describeStep(data, after.step)}, as one sequence`, { ...list, rules }, split);
        continue;
      }
      const when = [...own, ...split.literals.map((l) => l.cue)];
      const rule: PolicyRule = { when: allOf(when), do: step };
      add("press", `${describeStep(data, step)}${split.literals.length ? ` while ${words(split)}` : " whenever it can"}, ${at < list.rules.length ? `before rule ${at + 1}` : "last"}`, { ...list, rules: [...list.rules.slice(0, at), rule, ...list.rules.slice(at)] }, split);
    }
  }
  return out.filter((p) => p.perFight > 0).sort((a, b) => b.score - a.score).slice(0, o.most);
}
