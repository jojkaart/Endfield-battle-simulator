// The edits of a rule list that come of the list and the kits alone (docs/design/rules.md "What a guided search
// tries"), and how a search judges an edit: played on common seeds, against what it asks of a player more or less. The
// edits a list's own fights speak for are ruleproposals.ts'.

import { EngineError, type GameData } from "../core.ts";
import { describeCue, describeStep, learnability, stepsOf, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type RuleSet } from "./policy.ts";

export interface ListEdit {
  readonly list: RuleList;
  readonly kind: "shows" | "spare-sp" | "setup" | "move-set" | "plainer" | "together";
  /** The edit in plain words. */
  readonly text: string;
}

const MOST_SETUPS = 8;
const MOST_MOVES = 4;

/** What a search tries of any list, whatever its fights show. */
export const listEdits = (data: GameData, list: RuleList): ListEdit[] => [
  ...showsEdits(data, list),
  ...spareSpEdits(data, list),
  ...reactionSetupEdits(data, list).slice(0, MOST_SETUPS),
  ...setMoveEdits(data, list).slice(0, MOST_MOVES),
  ...plainerEdits(data, list),
  ...togetherEdits(data, list),
];

const partsOf = (cue: PolicyCue): readonly PolicyCue[] => ("all" in cue ? cue.all : [cue]);
const allOf = (cues: readonly PolicyCue[]): PolicyCue => (cues.length === 1 ? (cues[0] as PolicyCue) : { all: cues });
const without = <T>(xs: readonly T[], i: number): T[] => xs.filter((_, j) => j !== i);

/** The list with one thing taken away, each a list that asks less of a player: the opener or a press of it, a rule, a condition, one of two signs, a press, what a press must show, a set's condition. */
export function plainerEdits(data: GameData, list: RuleList): ListEdit[] {
  const edits: { readonly list: RuleList; readonly text: string }[] = [];
  if (list.opener.length > 0) edits.push({ list: { ...list, opener: [] }, text: "No opener" });
  if (list.opener.length > 1) list.opener.forEach((step, i) => edits.push({ list: { ...list, opener: without(list.opener, i) }, text: `The opener without ${describeStep(data, step)}` }));
  for (const set of list.sets ?? []) {
    const rules = list.rules.map(({ set: of, ...rule }): PolicyRule => (of === undefined || of === set.name ? rule : { ...rule, set: of }));
    const sets = (list.sets ?? []).filter((x) => x !== set);
    const { sets: _sets, ...rest } = list;
    edits.push({ list: { ...rest, rules, ...(sets.length > 0 ? { sets } : {}) }, text: `The rules of set ${set.name} always read` });
  }
  list.rules.forEach((rule, i) => {
    const steps = stepsOf(rule);
    const named = `rule ${i + 1} (${steps.map((step) => describeStep(data, step)).join(", then ")})`;
    const instead = (changed: PolicyRule, text: string) => edits.push({ list: { ...list, rules: list.rules.map((r, j) => (j === i ? changed : r)) }, text });
    if (list.rules.length > 1) edits.push({ list: { ...list, rules: without(list.rules, i) }, text: `Without ${named}` });
    const parts = partsOf(rule.when);
    parts.forEach((part, k) => {
      if (parts.length > 1) instead({ ...rule, when: allOf(without(parts, k)) }, `${named} without "${describeCue(data, part)}"`);
      if ("any" in part && part.any.length > 1)
        part.any.forEach((sign, m) => {
          const left = without(part.any, m);
          instead({ ...rule, when: allOf(parts.map((x, j) => (j === k ? (left.length === 1 ? (left[0] as PolicyCue) : { any: left }) : x))) }, `${named} without "or ${describeCue(data, sign)}"`);
        });
    });
    steps.forEach((step, k) => {
      if (steps.length > 1) instead({ ...rule, do: without(steps, k) }, `${named} without ${describeStep(data, step)}`);
      if (step.shows !== undefined) {
        const { shows, ...any } = step;
        instead({ ...rule, do: steps.map((x, j) => (j === k ? any : x)) }, `${named} whatever the button shows, not only ${shows}`);
      }
    });
  });
  const { complexity } = learnability(list);
  return edits.flatMap((edit) => (learnability(edit.list).complexity < complexity ? [{ ...edit, kind: "plainer" as const, text: edit.text.charAt(0).toUpperCase() + edit.text.slice(1) }] : []));
}

/** Two ultimates pressed one right after the other once both are ready, in the place of the first's rule, each pair in both orders; what either rule asks besides holds for both. */
function togetherEdits(data: GameData, list: RuleList): ListEdit[] {
  const alone = list.rules.flatMap((rule, at) => {
    const [step, more] = stepsOf(rule);
    return step?.cast === "ultimate" && more === undefined ? [{ rule, at, step }] : [];
  });
  return alone.flatMap((first) =>
    alone.flatMap((then): ListEdit[] => {
      if (first === then || first.step.operator === then.step.operator || first.rule.set !== then.rule.set) return [];
      const asked = [{ ultimate: first.step.operator }, { ultimate: then.step.operator }, ...partsOf(first.rule.when), ...partsOf(then.rule.when)].filter((cue, i, all) => all.findIndex((x) => JSON.stringify(x) === JSON.stringify(cue)) === i);
      const { set } = first.rule;
      const both: PolicyRule = { when: { all: asked }, do: [first.step, then.step], ...(set === undefined ? {} : { set }) };
      const at = Math.min(first.at, then.at);
      const rules = list.rules.flatMap((rule, i) => (i === at ? [both] : rule === first.rule || rule === then.rule ? [] : [rule]));
      return [{ list: { ...list, rules }, kind: "together", text: `Once both are ready: ${describeStep(data, first.step)}, then ${describeStep(data, then.step)}` }];
    }),
  );
}

/** A press of a button that changes, only while it shows the skill the press is meant for: its first, or for the n-th press of the same button in a sequence its n-th (Si's battle skill, then Initial Stroke). */
function showsEdits(data: GameData, list: RuleList): ListEdit[] {
  return list.rules.flatMap((rule, i) => {
    const steps = stepsOf(rule);
    return steps.flatMap((step, j): ListEdit[] => {
      if (step.shows !== undefined) return [];
      const skills = (data.kits.operators[step.operator]?.skills ?? []).filter((k) => k.kind === step.cast && !k.followUpOnly);
      const shows = skills.map((k) => k.label ?? k.skillId)[steps.slice(0, j).filter((x) => x.operator === step.operator && x.cast === step.cast).length];
      if (skills.length < 2 || shows === undefined || !["battle", "combo", "ultimate"].includes(step.cast)) return [];
      const rules = list.rules.map((r, k) => (k === i ? { ...r, do: steps.map((x, n) => (n === j ? { ...x, shows } : x)) } : r));
      return [{ list: { ...list, rules }, kind: "shows", text: `Rule ${i + 1}${steps.length > 1 ? `, press ${j + 1}` : ""}: ${describeStep(data, step)} only if its button shows ${shows}` }];
    });
  });
}

/** A last rule that spends SP nobody else does. In a fight that never has so much it does nothing. */
function spareSpEdits(data: GameData, list: RuleList): ListEdit[] {
  const operators = [...new Set(list.rules.flatMap(stepsOf).map(({ operator }) => operator))];
  return operators.map((operator): ListEdit => {
    const step: PolicyStep = { operator, cast: "battle" };
    return { list: { ...list, rules: [...list.rules, { when: { sp: { atLeast: 200 } }, do: step }] }, kind: "spare-sp", text: `New last rule: SP at least 200: ${describeStep(data, step)}` };
  });
}

const pressesFirst = (rule: PolicyRule, operator: string, cast: PolicyStep["cast"]) => stepsOf(rule)[0]?.operator === operator && stepsOf(rule)[0]?.cast === cast;

const REACTION_ELEMENT: Readonly<Record<string, string>> = { corrosion: "natural", electrification: "pulse", combustion: "fire", solidification: "cryst" };
const CUE_ELEMENT: Readonly<Record<string, string>> = { natural: "nature", pulse: "electric", fire: "heat", cryst: "cryo" };

/** The concrete elements a button's skills inflict (kit hits' `applies`), by operator and button. */
function buttonInflictions(data: GameData, op: string, cast: "battle" | "combo" | "ultimate"): string[] {
  const els = new Set<string>();
  for (const k of data.kits.operators[op]?.skills ?? []) {
    if (k.kind !== cast || k.followUpOnly) continue;
    for (const h of k.hits) for (const a of h.applies ?? []) if (a.kind === "infliction" && typeof a.element === "string" && a.element in CUE_ELEMENT) els.add(a.element);
  }
  return [...els];
}

/**
 * Setup sets for a reaction (the owner, 2026-11-22: "any team with Arcane and someone who can do an infliction other
 * than Nature can relatively easily apply full strength Corrosion as a setup phase"): a set read while the reaction
 * isn't up at level `level` (4: full strength, the stacks it consumes), with two rules: when another element's
 * infliction has `level` stacks, the reaction's applier (a battle skill inflicting its element: Arcane's Nature);
 * otherwise that element's inflicter (a battle skill inflicting only it: Akekuri's Heat, Perlica's Electric), from
 * spare SP only (200: the team's own battle skills keep theirs) or whenever it can. The set goes after the list's
 * leading ultimate rules or first; with or without the list's own presses of the applier moved
 * into a set read while the reaction is up (so they don't spend the stacks too early). Judged by play like any edit.
 */
export function reactionSetupEdits(data: GameData, list: RuleList, level = 4): ListEdit[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const team = [...new Set([...list.opener, ...list.rules.flatMap(stepsOf)].map((x) => x.operator))];
  const out: ListEdit[] = [];
  const lead = list.rules.findIndex((r) => !pressesFirst(r, (stepsOf(r)[0] as PolicyStep).operator, "ultimate"));
  const afterUlts = lead < 0 ? list.rules.length : lead;
  for (const [status, el] of Object.entries(REACTION_ELEMENT)) {
    const appliers = team.filter((op) => buttonInflictions(data, op, "battle").join() === el);
    for (const ap of appliers) {
      for (const op of team) {
        if (op === ap) continue;
        const els = buttonInflictions(data, op, "battle");
        if (els.length !== 1 || els[0] === el) continue;
        const x = CUE_ELEMENT[els[0] as string] as string;
        const setName = `${status} setup`;
        if ((list.sets ?? []).some((y) => y.name === setName)) continue;
        const setup: RuleSet = { name: setName, when: { statusLevel: { status, below: level } } };
        const up: RuleSet = { name: `${status} up`, when: { statusLevel: { status, atLeast: level } } };
        // The list's own guards on those presses (a visible state of the operator it waits out: Akekuri's battle skill
        // not in her ultimate, which it would end), kept on the setup's presses.
        const guards = (who: string) => {
          const out: PolicyCue[] = [];
          for (const r of list.rules) {
            if (!pressesFirst(r, who, "battle")) continue;
            for (const c of "all" in r.when ? r.when.all : [r.when]) if ("not" in c && "buff" in c.not && c.not.buff.operator === who && !out.some((y) => JSON.stringify(y) === JSON.stringify(c))) out.push(c);
          }
          return out;
        };
        const guarded = (c: PolicyCue, who: string): PolicyCue => (guards(who).length ? { all: [...("all" in c ? c.all : [c]), ...guards(who)] } : c);
        const rApply: PolicyRule = { when: guarded({ infliction: { element: x, atLeast: level } }, ap), do: { operator: ap, cast: "battle" }, set: setName };
        for (const thrift of [true, false])
        for (const at of new Set([afterUlts, 0])) {
          for (const hold of [false, true]) {
            // Thrifty: the stacks built only from spare SP (200), so the team's own battle skills keep theirs.
            const notYet: PolicyCue = { not: { infliction: { element: x, atLeast: level } } };
            const rBuild: PolicyRule = { when: guarded(thrift ? { all: [notYet, { sp: { atLeast: 200 } }] } : notYet, op), do: { operator: op, cast: "battle" }, set: setName };
            const base = hold ? list.rules.map((r) => (r.set === undefined && stepsOf(r).some((y) => y.operator === ap && y.cast === "battle") ? { ...r, set: up.name } : r)) : list.rules;
            if (hold && base.every((r, i) => r === list.rules[i])) continue;
            const rules = [...base.slice(0, at), rApply, rBuild, ...base.slice(at)];
            const sets = [...(list.sets ?? []), setup, ...(hold ? [up] : [])];
            out.push({
              list: { ...list, rules, sets },
              kind: "setup",
              text: `Setup set while the enemy hasn't ${status} at level ${level}: ${name(op)}'s battle skill${thrift ? " from 200 SP" : ""} until ${level} ${x} stacks, then ${name(ap)}'s battle skill${at === 0 ? ", first" : ", after the ultimates"}${hold ? `; ${name(ap)}'s other battle-skill presses only while it's up` : ""}`,
            });
          }
        }
      }
    }
  }
  return out;
}

/** A list's rules moved between its sets: each rule of a set out of it (always read), and each always-read battle-skill rule into each set. */
export function setMoveEdits(data: GameData, list: RuleList): ListEdit[] {
  const sets = list.sets ?? [];
  if (sets.length === 0) return [];
  const out: ListEdit[] = [];
  list.rules.forEach((r, i) => {
    const targets: (string | undefined)[] = r.set !== undefined ? [undefined, ...sets.map((x) => x.name).filter((n) => n !== r.set)] : stepsOf(r).some((x) => x.cast === "battle") ? sets.map((x) => x.name) : [];
    for (const to of targets) {
      const { set: _s, ...rest } = r;
      const rules: PolicyRule[] = list.rules.map((y, j) => (j === i ? (to === undefined ? rest : { ...rest, set: to }) : y));
      const used = new Set(rules.flatMap((y) => (y.set === undefined ? [] : [y.set])));
      const kept = sets.filter((x) => used.has(x.name));
      const { sets: _old, ...l } = list;
      out.push({ list: { ...l, rules, ...(kept.length ? { sets: kept } : {}) }, kind: "move-set", text: `Rule ${i + 1} (${describeStep(data, stepsOf(r)[0] as PolicyStep)}) ${to === undefined ? `out of set ${r.set}: always read` : `into set ${to}`}` });
    }
  });
  return out;
}

/** The index pairs of a longest common subsequence of two key lists. */
export function commonPairs(a: readonly string[], b: readonly string[]): [number, number][] {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) (len[i] as number[])[j] = a[i] === b[j] ? ((len[i + 1] as number[])[j + 1] as number) + 1 : Math.max((len[i + 1] as number[])[j] as number, (len[i] as number[])[j + 1] as number);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (((len[i + 1] as number[])[j] as number) >= ((len[i] as number[])[j + 1] as number)) i++;
    else j++;
  }
  return out;
}

const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);

/** Where an edit left the base's rules: from rule `at` up to `end` (none: `at` itself), what it has there instead. */
interface Change {
  readonly at: number;
  readonly end: number;
  readonly rules: readonly PolicyRule[];
}

function changesOf(base: readonly PolicyRule[], edited: readonly PolicyRule[]): Change[] {
  const keys = (rules: readonly PolicyRule[]) => rules.map((rule) => JSON.stringify(rule));
  const kept = [...commonPairs(keys(base), keys(edited)), [base.length, edited.length] as const];
  return kept.flatMap(([i, j], n): Change[] => {
    const [at, from] = n === 0 ? [0, 0] : (kept[n - 1] as [number, number]).map((x) => x + 1) as [number, number];
    return i > at || j > from ? [{ at, end: i, rules: edited.slice(from, j) }] : [];
  });
}

/** Two edits of `base` together; null where they change the same rule, the same place between two rules, or both the opener, the sets or the filler, or where one is all there is to it. */
export function mergeEdits(base: RuleList, a: RuleList, b: RuleList): RuleList | null {
  const changes = [a, b].flatMap((edit) => changesOf(base.rules, edit.rules)).sort((x, y) => x.at - y.at || x.end - y.end);
  if (changes.some((change, i) => i > 0 && (change.at < (changes[i - 1] as Change).end || change.at === (changes[i - 1] as Change).at))) return null;
  const parts = ["opener", "sets", "filler"] as const;
  const changed = (edit: RuleList) => parts.filter((part) => !same(edit[part], base[part]));
  if (changed(a).some((part) => changed(b).includes(part))) return null;
  if ([a, b].some((edit) => changed(edit).length === 0 && same(edit.rules, base.rules))) return null;
  const from = (part: (typeof parts)[number]) => (changed(b).includes(part) ? b : a);
  const [{ sets }, { filler }] = [from("sets"), from("filler")];
  const rules = [...base.rules, null].flatMap((rule, i) => [
    ...changes.flatMap((change) => (change.at === i ? change.rules : [])),
    ...(rule === null || changes.some(({ at, end }) => at <= i && i < end) ? [] : [rule]),
  ]);
  const { sets: _sets, filler: _filler, ...rest } = base;
  return { ...rest, opener: from("opener").opener, rules, ...(sets && { sets }), ...(filler && { filler }) };
}

// --- Judging an edit ------------------------------------------------------------------------------------------

/** The DPS a point of a list's complexity is worth: what one more must gain, what one less may cost. The owner has the say of it (docs/design/rules.md "What a point is worth"). */
export const COMPLEXITY_PRICE = 0.002;

/** What an edit is credited for asking less of a player (a loss for asking more). */
export const plainerBy = (base: RuleList, edited: RuleList, price = COMPLEXITY_PRICE): number => price * (learnability(base).complexity - learnability(edited).complexity);

export interface EditJudgement {
  /** Mean relative change of sustained DPS over the paired seeds, and its standard error (the per-seed differences' sample sd / √n, over the base's mean). */
  readonly gain: number;
  readonly se: number;
  /** The same over the seeds after the screening ones only (not used to pick the edit: free of the pick's bias). */
  readonly freshGain: number;
  readonly freshSe: number;
  readonly seeds: number;
  /** The gain and the credit for a plainer list. */
  readonly worth: number;
  /** Kept: the worth beyond twice the gain's standard error and at least `minWorth`, and positive on the fresh seeds. */
  readonly pass: boolean;
}

/** A paired relative change over common seeds: mean difference / base mean, and its standard error. */
export function pairedGain(base: readonly number[], other: readonly number[]): { readonly gain: number; readonly se: number } {
  const n = Math.min(base.length, other.length);
  if (n === 0) return { gain: 0, se: Infinity };
  const d = Array.from({ length: n }, (_, i) => (other[i] as number) - (base[i] as number));
  const b = base.slice(0, n).reduce((a, x) => a + x, 0) / n;
  const m = d.reduce((a, x) => a + x, 0) / n;
  const sd = n > 1 ? Math.sqrt(d.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)) : Infinity;
  return { gain: m / b, se: sd / Math.sqrt(n) / b };
}

/**
 * The rule search's objective over several starts of one fight (docs/design/rules.md "The objective across starts"):
 * per seed, the mean of the starts' sustained DPS (each start's run on that seed), weighted (default: equally). A
 * list's score is the team's expected sustained DPS when its fights start each way that often; two lists compared on
 * these per-seed values are paired on every start at once (pairedGain, judgeEdit). Seeds beyond the shortest start's
 * runs are dropped.
 */
export function startsObjective(perStart: readonly (readonly number[])[], weights?: readonly number[]): number[] {
  if (perStart.length === 0) throw new EngineError("no starts");
  const w = weights ?? perStart.map(() => 1);
  if (w.length !== perStart.length || w.some((x) => !(x >= 0)) || !(w.reduce((a, x) => a + x, 0) > 0)) throw new EngineError("one weight ≥ 0 per start, not all 0");
  const W = w.reduce((a, x) => a + x, 0);
  const n = Math.min(...perStart.map((xs) => xs.length));
  return Array.from({ length: n }, (_, i) => perStart.reduce((a, xs, s) => a + (w[s] as number) * (xs[i] as number), 0) / W);
}

/**
 * The guided search's acceptance rule (docs/design/rules.md "What a point is worth"): an edit screened on the first
 * `screenSeeds` seeds and played on more is kept when its worth, the paired gain over all of them and the `credit` for a
 * plainer list (plainerBy), exceeds twice the gain's standard error and `minWorth` (one point's price), and is positive on
 * the seeds after the screening ones alone (the pick of the best screened edit biases its screening seeds up).
 */
export function judgeEdit(base: readonly number[], other: readonly number[], screenSeeds: number, credit = 0, minWorth = COMPLEXITY_PRICE): EditJudgement {
  const all = pairedGain(base, other);
  const fresh = pairedGain(base.slice(screenSeeds), other.slice(screenSeeds));
  const n = Math.min(base.length, other.length);
  const freshOk = n <= screenSeeds || fresh.gain + credit > 0;
  const worth = all.gain + credit;
  return { gain: all.gain, se: all.se, freshGain: fresh.gain, freshSe: fresh.se, seeds: n, worth, pass: worth > 2 * all.se && worth >= minWorth && freshOk };
}
