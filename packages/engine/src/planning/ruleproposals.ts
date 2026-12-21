// Rule edits that explain deviations (round 85; docs/design/rules.md "Rollouts from the list's own fight"): the
// deviations rollout.ts played (a rule held, a button pressed) with what each gained and the visible cues at its
// moment, read for an edit a player can follow that covers the gaining ones and leaves the losing ones out:
//
// - a rule whose hold gains where a cue holds waits for that cue to end (a guard);
// - a rule whose hold gains everywhere goes;
// - a press that gains where a cue holds becomes a rule before the ones it went before, or, where the list has the
//   press in a later rule, that rule's line again higher up under the cue.
//
// One set of rollouts is read by every cue at once, so a hypothesis costs nothing to ask and many are asked: an edit's
// estimate is biased up by the pick and is only a reason to play it (the guided search's judging: common seeds, both
// starts, the example checks). The estimate is first order: the deviations are at states the list itself reaches, one
// at a time, where the edited list deviates again and again and reaches other states.

import { type GameData } from "../core.ts";
import { cueCost, describeCue, describeStep, learnability, stepsOf, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList } from "./policy.ts";

/** One deviation played: where, what, and its gain. */
export interface DeviationSample {
  /** The fight it is from (start and seed) and its frame there: gains are summed per fight. */
  readonly fight: string;
  readonly frame: number;
  /** The rule that fired at the moment (its index), or null (a sampled moment between). */
  readonly rule: number | null;
  /** For each cue of the pool, whether it held. */
  readonly cues: readonly boolean[];
  /** The rule that fired held for so many seconds, or a button pressed first. */
  readonly hold?: number;
  readonly press?: PolicyStep;
  /** Damage against the list's own decision, as a share of a whole fight's damage. */
  readonly gain: number;
}

export interface ProposalOptions {
  /** Fewest moments an edit's condition covers (default 8). */
  readonly minSupport?: number;
  /** A complexity point's price as a share of the fight's damage (default 0.002, the guided search's). */
  readonly penalty?: number;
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
  readonly kind: "guard" | "drop" | "press";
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
  readonly test: (cues: readonly boolean[]) => boolean;
  readonly cost: number;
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
    const covered = samples.filter((s) => ls.every((l) => l.test(s.cues)));
    if (covered.length < o.minSupport) return null;
    if (ls.length > 0 && covered.length === samples.length) return null;
    const { mean, se } = stats(covered.map((s) => s.gain));
    const perFight = (mean * chances(covered, o.gap) * o.weight) / fights;
    const seFight = (se * chances(covered, o.gap) * o.weight) / fights;
    const split = { literals: ls, covered, mean, se, perFight, score: perFight - seFight - o.penalty * ls.reduce((a, l) => a + l.cost, 0) };
    const key = covered.map((s) => `${s.fight}:${s.frame}`).join(" ");
    const was = seen.get(key);
    if (was === undefined || split.score > was.score) seen.set(key, split);
    return split;
  };
  if (everywhere) judge([]);
  const singles = literals.flatMap((l) => judge([l]) ?? []).sort((a, b) => b.score - a.score);
  for (const s of singles.slice(0, 6)) for (const l of literals) if (l !== s.literals[0]) judge([...s.literals, l]);
  return [...seen.values()].filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
}

const allOf = (cues: readonly PolicyCue[]): PolicyCue => (cues.length === 1 ? (cues[0] as PolicyCue) : { all: cues });
const partsOf = (cue: PolicyCue): readonly PolicyCue[] => ("all" in cue ? cue.all : [cue]);

/** The rule edits the samples speak for, best first (module comment). `cues` is the pool the samples' `cues` index. */
export function proposeRules(data: GameData, list: RuleList, cues: readonly PolicyCue[], samples: readonly DeviationSample[], options: ProposalOptions = {}): RuleProposal[] {
  const o: Required<ProposalOptions> = { minSupport: 8, penalty: 0.002, most: 12, perPress: 3, gap: 150, weight: 1, ...options };
  const fights = Math.max(1, new Set(samples.map((s) => s.fight)).size);
  const literals: Literal[] = cues.flatMap((cue, i) => [
    { cue, test: (c: readonly boolean[]) => c[i] === true, cost: cueCost(cue).cost },
    { cue: negate(cue), test: (c: readonly boolean[]) => c[i] !== true, cost: cueCost(cue).cost },
  ]);
  const out: RuleProposal[] = [];
  const base = learnability(list).complexity;
  const add = (kind: RuleProposal["kind"], text: string, next: RuleList, s: Split) => {
    const grown = learnability(next).complexity - base;
    const seFight = s.mean === 0 ? 0 : (s.se * s.perFight) / s.mean;
    out.push({ kind, text, list: next, support: s.covered.length, mean: s.mean, se: s.se, perFight: s.perFight, score: s.perFight - Math.abs(seFight) - o.penalty * grown });
  };
  const words = (s: Split) => s.literals.map((l) => describeCue(data, l.cue)).join(" and ");

  // A rule held: it waits while the condition holds (the guard is the condition's negation), or goes.
  list.rules.forEach((rule, i) => {
    const held = samples.filter((s) => s.rule === i && s.hold !== undefined);
    const found = new Map<string, { split: Split; seconds: number }>();
    for (const seconds of new Set(held.map((s) => s.hold as number))) {
      for (const split of bestSplits(held.filter((s) => s.hold === seconds), literals, fights, o, true)) {
        const k = JSON.stringify(split.literals.map((l) => l.cue));
        if (split.score > (found.get(k)?.split.score ?? 0)) found.set(k, { split, seconds });
      }
    }
    for (const { split, seconds } of [...found.values()].sort((a, b) => b.split.score - a.split.score).slice(0, o.perPress)) {
      const name = stepsOf(rule).map((s) => describeStep(data, s)).join(", then ");
      if (split.literals.length === 0) {
        add("drop", `Drop rule ${i + 1} (${name}): held ${seconds} s it gains everywhere`, { ...list, rules: list.rules.filter((_, j) => j !== i) }, split);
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
      const when = [...own, ...split.literals.map((l) => l.cue)];
      const rule: PolicyRule = { when: allOf(when), do: step };
      add("press", `${describeStep(data, step)}${split.literals.length ? ` while ${words(split)}` : " whenever it can"}, ${at < list.rules.length ? `before rule ${at + 1}` : "last"}`, { ...list, rules: [...list.rules.slice(0, at), rule, ...list.rules.slice(at)] }, split);
    }
  }
  return out.filter((p) => p.score > 0).sort((a, b) => b.score - a.score).slice(0, o.most);
}
