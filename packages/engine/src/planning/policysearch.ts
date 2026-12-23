// Small random edits of a rule list, the few the guided search tries beside its aimed ones (docs/design/rules.md "The
// guided rule search"): add, remove or reorder a rule, change a cue or a threshold, add or drop a condition, toggle a
// battle skill that pre-empts a combo, change the opener or the filler. A search heuristic, never part of a battle's result.

import { readsEnemyAttacks, type GameData } from "../core.ts";
import { visibleBuffs, visibleStacks, stepsOf, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type RuleSet } from "./policy.ts";

/** What a point of a list's complexity costs its score: DPS × (1 − penalty × complexity). */
export const RULE_SEARCH_PENALTY = 0.002;

/** The cues and presses edits draw from, for a team (each operator's buttons; cues the UI shows; no timers). */
export interface Pool {
  readonly team: readonly string[];
  readonly controlled: string;
  readonly cues: readonly PolicyCue[];
  readonly steps: readonly PolicyStep[];
  /** Conditions a rule set may be active on (the enemy's statuses and their levels: setup phases, rules.md "Rule sets"). */
  readonly setCues: readonly PolicyCue[];
}

export function rulePool(data: GameData, team: readonly string[], controlled: string): Pool {
  const has = (op: string, kind: string) => (data.kits.operators[op]?.skills ?? []).some((s) => s.kind === kind && !s.followUpOnly);
  const cues: PolicyCue[] = [];
  const steps: PolicyStep[] = [];
  for (const op of team) {
    if (has(op, "combo")) cues.push({ combo: op }, { comboCooldown: op });
    if (has(op, "ultimate")) cues.push({ ultimate: op }, { energy: { operator: op, atLeast: 50 } }, { energy: { operator: op, below: 50 } });
    for (const stack of visibleStacks(data, op)) {
      const max = data.kits.operators[op]?.stacks?.find((s) => s.id === stack)?.max ?? 1;
      for (const n of new Set([1, Math.ceil(max / 2), max])) cues.push({ stacks: { operator: op, stack, atLeast: n } });
    }
    for (const buff of visibleBuffs(data, op)) cues.push({ buff: { operator: op, buff } }, { not: { buff: { operator: op, buff } } });
    for (const cast of ["battle", "combo", "ultimate"] as const) if (has(op, cast)) steps.push({ operator: op, cast });
  }
  if (data.operators[controlled]?.dive?.end !== undefined) steps.push({ operator: controlled, cast: "dive" });
  steps.push({ operator: controlled, cast: "basic" });
  if ((data.kits.operators[controlled]?.skills ?? []).some((s) => s.kind === "basic" && data.skills[s.skillId]?.timing?.specification === 8)) steps.push({ operator: controlled, cast: "finisher" });
  for (const n of [100, 200, 300]) cues.push({ sp: { atLeast: n } });
  cues.push({ sp: { below: 100 } });
  for (const element of ["heat", "electric", "cryo", "nature"]) cues.push({ infliction: { element } });
  cues.push({ infliction: {} }, { not: { infliction: {} } });
  for (const status of ["solidification", "corrosion", "combustion", "electrification", "lift", "knockdown", "crush", "breach"]) cues.push({ status });
  cues.push({ vulnerable: { atLeast: 1 } }, { staggered: true }, { staggered: false }, { finalStrikes: { atLeast: 1 } }, { finalStrikes: { atLeast: 2 } });
  for (const n of [50, 70, 85]) cues.push({ stagger: { atLeast: n } });
  cues.push({ stagger: { below: 50 } });
  cues.push({ ultimates: { atLeast: 2 } }, { ultimates: { below: 2 } });
  // An enemy attack coming (round 82): only in a team whose kits read one (a shield to raise for its bash).
  if (team.some((op) => readsEnemyAttacks(data.kits.operators[op]))) cues.push({ attack: { within: 1 } }, { attack: { within: 2 } }, { rhythm: { within: 2 } });
  const setCues: PolicyCue[] = [];
  for (const status of ["corrosion", "electrification", "combustion", "solidification"]) setCues.push({ statusLevel: { status, atLeast: 4 } }, { statusLevel: { status, below: 4 } }, { status }, { not: { status } });
  setCues.push({ statusLevel: { status: "breach", atLeast: 1 } }, { not: { statusLevel: { status: "breach", atLeast: 1 } } });
  return { team, controlled, cues, steps, setCues };
}

const pick = <T>(rng: () => number, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;

/** A new rule: mostly the natural ones (a lit combo cast, a ready ultimate cast, a lit combo pre-empted by a battle skill), else a random cue → a random press. */
function newRule(rng: () => number, pool: Pool): PolicyRule {
  const r = rng();
  if (r < 0.25) {
    const s = pick(rng, pool.steps.filter((x) => x.cast === "combo"));
    return { when: { combo: s.operator }, do: [s] };
  }
  if (r < 0.4) {
    const s = pick(rng, pool.steps.filter((x) => x.cast === "ultimate"));
    return { when: { ultimate: s.operator }, do: [s] };
  }
  if (r < 0.6) {
    const c = pick(rng, pool.steps.filter((x) => x.cast === "combo"));
    const b = pick(rng, pool.steps.filter((x) => x.cast === "battle"));
    return { when: { combo: c.operator }, do: [b, c] };
  }
  return { when: pick(rng, pool.cues), do: [pick(rng, pool.steps)] };
}

/** A threshold moved one step (SP by 50, stacks by 1), or null when the cue has none. */
function tweak(rng: () => number, c: PolicyCue): PolicyCue | null {
  const step = (x: number, by: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x + (rng() < 0.5 ? -by : by)));
  if ("sp" in c) return { sp: { ...(c.sp.atLeast !== undefined ? { atLeast: step(c.sp.atLeast, 50, 0, 300) } : {}), ...(c.sp.below !== undefined ? { below: step(c.sp.below, 50, 50, 300) } : {}) } };
  if ("stagger" in c) return { stagger: { ...(c.stagger.atLeast !== undefined ? { atLeast: step(c.stagger.atLeast, 10, 0, 100) } : {}), ...(c.stagger.below !== undefined ? { below: step(c.stagger.below, 10, 10, 100) } : {}) } };
  if ("stacks" in c) return { stacks: { ...c.stacks, ...(c.stacks.atLeast !== undefined ? { atLeast: step(c.stacks.atLeast, 1, 0, 8) } : {}), ...(c.stacks.below !== undefined ? { below: step(c.stacks.below, 1, 1, 9) } : {}) } };
  if ("finalStrikes" in c) return { finalStrikes: { atLeast: step(c.finalStrikes.atLeast, 1, 1, 4) } };
  if ("attack" in c) return { attack: { within: step(c.attack.within, 0.5, 0.5, 10) } };
  if ("rhythm" in c) return { rhythm: { within: step(c.rhythm.within, 0.5, 0.5, 10) } };
  if ("ultimates" in c) return { ultimates: { ...(c.ultimates.atLeast !== undefined ? { atLeast: step(c.ultimates.atLeast, 1, 1, 4) } : {}), ...(c.ultimates.below !== undefined ? { below: step(c.ultimates.below, 1, 1, 4) } : {}) } };
  if ("energy" in c) return { energy: { ...c.energy, ...(c.energy.atLeast !== undefined ? { atLeast: step(c.energy.atLeast, 25, 25, 100) } : {}), ...(c.energy.below !== undefined ? { below: step(c.energy.below, 25, 25, 100) } : {}) } };
  if ("vulnerable" in c) return { vulnerable: { atLeast: step(c.vulnerable.atLeast ?? 1, 1, 1, 4) } };
  if ("statusLevel" in c) return { statusLevel: { ...c.statusLevel, ...(c.statusLevel.atLeast !== undefined ? { atLeast: step(c.statusLevel.atLeast, 1, 1, 4) } : {}), ...(c.statusLevel.below !== undefined ? { below: step(c.statusLevel.below, 1, 1, 5) } : {}) } };
  if ("not" in c) {
    const t = tweak(rng, c.not);
    return t ? { not: t } : null;
  }
  if ("all" in c) {
    const i = Math.floor(rng() * c.all.length);
    const t = tweak(rng, c.all[i] as PolicyCue);
    return t ? { all: c.all.map((x, j) => (j === i ? t : x)) } : null;
  }
  return null;
}

/** One random edit of a list (it may not be valid for the team: resolveRuleList judges). */
export function editRuleList(rng: () => number, pool: Pool, list: RuleList, maxRules: number): RuleList {
  const rules = [...list.rules];
  const at = () => Math.floor(rng() * rules.length);
  const kind = Math.floor(rng() * 12);
  switch (kind) {
    case 0:
      if (rules.length < maxRules) rules.splice(Math.floor(rng() * (rules.length + 1)), 0, newRule(rng, pool));
      break;
    case 1:
      if (rules.length > 1) rules.splice(at(), 1);
      break;
    case 2: {
      if (rules.length < 2) break;
      const i = Math.floor(rng() * (rules.length - 1));
      [rules[i], rules[i + 1]] = [rules[i + 1] as PolicyRule, rules[i] as PolicyRule];
      break;
    }
    case 3: {
      const i = at();
      if (rules[i]) rules[i] = { ...rules[i], when: pick(rng, pool.cues) };
      break;
    }
    case 4: {
      // Add a condition, or drop one.
      const i = at();
      const r = rules[i];
      if (!r) break;
      if ("all" in r.when && r.when.all.length > 1 && rng() < 0.5) {
        const j = Math.floor(rng() * r.when.all.length);
        const rest = r.when.all.filter((_, k) => k !== j);
        rules[i] = { ...r, when: rest.length === 1 ? (rest[0] as PolicyCue) : { all: rest } };
      } else rules[i] = { ...r, when: { all: [...("all" in r.when ? r.when.all : [r.when]), pick(rng, pool.cues)] } };
      break;
    }
    case 5: {
      const i = at();
      const r = rules[i];
      const t = r ? tweak(rng, r.when) : null;
      if (r && t) rules[i] = { ...r, when: t };
      break;
    }
    case 6: {
      // A battle skill that pre-empts a combo: add one, drop it, or change whose.
      const i = at();
      const r = rules[i];
      if (!r) break;
      const steps = stepsOf(r);
      const last = steps[steps.length - 1] as PolicyStep;
      const battles = pool.steps.filter((x) => x.cast === "battle");
      if (steps.length === 1) rules[i] = { ...r, do: [pick(rng, battles), last] };
      else if (rng() < 0.5) rules[i] = { ...r, do: [last] };
      else rules[i] = { ...r, do: [pick(rng, battles), ...steps.slice(1)] };
      break;
    }
    case 7: {
      // Another press for the rule's first.
      const i = at();
      const r = rules[i];
      if (r) rules[i] = { ...r, do: [pick(rng, pool.steps), ...stepsOf(r).slice(1)] };
      break;
    }
    case 8: {
      const i = at();
      const r = rules[i];
      if (r) rules[i] = { ...r, when: "not" in r.when ? r.when.not : { not: r.when } };
      break;
    }
    case 9: {
      const opener = [...list.opener];
      const x = rng();
      if (x < 0.4 && opener.length < 4) opener.splice(Math.floor(rng() * (opener.length + 1)), 0, pick(rng, pool.steps));
      else if (x < 0.7 && opener.length > 0) opener.splice(Math.floor(rng() * opener.length), 1);
      else if (opener.length > 0) opener[Math.floor(rng() * opener.length)] = pick(rng, pool.steps);
      return { ...list, opener, rules };
    }
    case 11:
      return editSets(rng, pool, list);
    default:
      return { ...list, rules, filler: list.filler === "dive" ? "basic" : "dive" };
  }
  return { ...list, rules };
}

/**
 * A rule-set move (docs/design/rules.md "Rule sets"): without sets, a new set on a status condition (pool.setCues)
 * with one rule moved into it; with sets, a rule moved into another set or out of its own, a set's condition changed
 * (a threshold moved, negated, or another), or a set dissolved (its rules always read). Sets no rule names are dropped.
 */
export function editSets(rng: () => number, pool: Pool, list: RuleList): RuleList {
  const rules = [...list.rules];
  let sets = [...(list.sets ?? [])];
  const i = Math.floor(rng() * rules.length);
  const r = rules[i];
  if (!r || pool.setCues.length === 0) return list;
  const fresh = () => {
    let n = 1;
    while (sets.some((x) => x.name === `set ${n}`)) n++;
    return `set ${n}`;
  };
  const x = rng();
  if (sets.length === 0 || x < 0.25) {
    const name = fresh();
    sets.push({ name, when: pick(rng, pool.setCues) });
    rules[i] = { ...r, set: name };
  } else if (x < 0.6) {
    const to = pick(rng, [undefined, ...sets.map((y) => y.name)].filter((y) => y !== r.set));
    const { set: _old, ...rest } = r;
    rules[i] = to === undefined ? rest : { ...rest, set: to };
  } else if (x < 0.85) {
    const j = Math.floor(rng() * sets.length);
    const sj = sets[j] as RuleSet;
    const y = rng();
    const when = y < 0.4 ? (tweak(rng, sj.when) ?? sj.when) : y < 0.7 ? ("not" in sj.when ? sj.when.not : { not: sj.when }) : pick(rng, pool.setCues);
    sets[j] = { ...sj, when };
  } else {
    const gone = (sets[Math.floor(rng() * sets.length)] as RuleSet).name;
    sets = sets.filter((y) => y.name !== gone);
    for (let k = 0; k < rules.length; k++) {
      const rk = rules[k] as PolicyRule;
      if (rk.set === gone) {
        const { set: _s, ...rest } = rk;
        rules[k] = rest;
      }
    }
  }
  const used = new Set(rules.flatMap((y) => (y.set === undefined ? [] : [y.set])));
  sets = sets.filter((y) => used.has(y.name));
  const { sets: _old, ...rest } = list;
  return { ...rest, rules, ...(sets.length ? { sets } : {}) };
}
