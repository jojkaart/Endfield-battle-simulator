// The edits of a rule list that come of the list and the kits alone (docs/design/rules.md "What a guided search
// tries"), and how a search judges an edit: played on common seeds. The edits a list's own fights speak for are
// ruleproposals.ts'.

import { EngineError, type GameData } from "../core.ts";
import { describeStep, stepsOf, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type RuleSet } from "./policy.ts";

export interface ListEdit {
  readonly list: RuleList;
  readonly kind: "shows" | "spare-sp" | "pair" | "setup" | "move-set";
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
];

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

/** Ultimates that wait for each other: of two rules, one that presses both once both are ready. No single decision tells of it, since one of them that waits alone gains nothing. */
export function pairEdits(data: GameData, list: RuleList): ListEdit[] {
  const pressed = (rule: PolicyRule) => stepsOf(rule).map(({ operator }) => operator);
  const alone = list.rules.filter((rule) => rule.set === undefined && stepsOf(rule).every(({ cast }) => cast === "ultimate"));
  const first = alone.filter((rule, i) => alone.findIndex((other) => pressed(other).join() === pressed(rule).join()) === i);
  return first.flatMap((a) =>
    first.filter((b) => !pressed(b).some((operator) => pressed(a).includes(operator))).map((b): ListEdit => {
      const operators = [...pressed(a), ...pressed(b)];
      const others = ("all" in b.when ? b.when.all : [b.when]).filter((cue) => !("ultimate" in cue));
      const both: PolicyRule = { when: { all: [...operators.map((ultimate) => ({ ultimate })), ...others] }, do: [...stepsOf(a), ...stepsOf(b)] };
      const replaced = alone.filter((rule) => pressed(rule).every((operator) => operators.includes(operator)));
      const rules = list.rules.flatMap((rule) => (rule === replaced[0] ? [both] : replaced.includes(rule) ? [] : [rule]));
      return { list: { ...list, rules }, kind: "pair", text: `Together, once all are ready: ${stepsOf(both).map((step) => describeStep(data, step)).join(", then ")}` };
    }),
  );
}

const pressesFirst = (rule: PolicyRule, operator: string, cast: PolicyStep["cast"]) => stepsOf(rule)[0]?.operator === operator && stepsOf(rule)[0]?.cast === cast;

const REACTION_ELEMENT: Readonly<Record<string, string>> = { corrosion: "natural", electrification: "pulse", combustion: "fire", solidification: "cryst" };
const CUE_ELEMENT: Readonly<Record<string, string>> = { natural: "nature", pulse: "electric", fire: "heat", cryst: "cryo" };

/** The concrete elements a button's skills inflict (kit hits' `applies`), by operator and button. */
export function buttonInflictions(data: GameData, op: string, cast: "battle" | "combo" | "ultimate"): string[] {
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

/**
 * Two edits of `base` together, when each only changed rules in place (same opener, filler and number of rules) and
 * they changed different rules: `a` with `b`'s changed rules; null otherwise.
 */
export function mergeEdits(base: RuleList, a: RuleList, b: RuleList): RuleList | null {
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  const n = base.rules.length;
  if (a.rules.length !== n || b.rules.length !== n || !same(a.opener, base.opener) || !same(b.opener, base.opener) || a.filler !== base.filler || b.filler !== base.filler || !same(a.sets, base.sets) || !same(b.sets, base.sets)) return null;
  const changed = (l: RuleList) => base.rules.map((r, i) => (same(r, l.rules[i]) ? -1 : i)).filter((i) => i >= 0);
  const ca = changed(a);
  const cb = changed(b);
  if (ca.length === 0 || cb.length === 0 || ca.some((i) => cb.includes(i))) return null;
  return { ...a, rules: a.rules.map((r, i) => (cb.includes(i) ? (b.rules[i] as PolicyRule) : r)) };
}

// --- Judging an edit ------------------------------------------------------------------------------------------

export interface EditJudgement {
  /** Mean relative change of sustained DPS over the paired seeds, and its standard error (the per-seed differences' sample sd / √n, over the base's mean). */
  readonly gain: number;
  readonly se: number;
  /** The same over the seeds after the screening ones only (not used to pick the edit: free of the pick's bias). */
  readonly freshGain: number;
  readonly freshSe: number;
  readonly seeds: number;
  /** Kept: the gain beyond twice its standard error and at least `minGain`, and positive on the fresh seeds. */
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
 * The guided search's acceptance rule (docs/design/rules.md "Rule-based rotations", the guided search): an edit screened
 * on the first `screenSeeds` seeds and played on more is kept when its paired gain over all of them exceeds twice its
 * standard error and `minGain` (default 0.2%), and is positive on the seeds after the screening ones alone (the pick
 * of the best screened edit biases its screening seeds up).
 */
export function judgeEdit(base: readonly number[], other: readonly number[], screenSeeds: number, minGain = 0.002): EditJudgement {
  const all = pairedGain(base, other);
  const fresh = pairedGain(base.slice(screenSeeds), other.slice(screenSeeds));
  const n = Math.min(base.length, other.length);
  const freshOk = n <= screenSeeds || fresh.gain > 0;
  return { gain: all.gain, se: all.se, freshGain: fresh.gain, freshSe: fresh.se, seeds: n, pass: all.gain > 2 * all.se && all.gain >= minGain && freshOk };
}
