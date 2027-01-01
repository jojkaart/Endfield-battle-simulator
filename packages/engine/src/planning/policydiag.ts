// What a rule list leaves on the table (docs/design/rules.md "Rule-based rotations", diagnosis; the owner, 2026-11-16: find
// inefficiencies in how a team plays, then gear that fixes them): what a diagnosis says of a fight, which the lean core's
// record is made into (packages/lean/src/diagnosis.ts), several of them averaged, and the distribution of DPS
// over reaction-delay seeds and crits (policyDistribution).

import { Attr, EngineError, allActions, Z_95, FPS, type GameData, type OperatorKit, type DamageMoments, type Predicate } from "../core.ts";
import { visibleBuffs, type PolicyCue, type RuleList } from "./policy.ts";

/** Seconds an operator's ultimate was ready but not cast, by why. */
export interface UltimateHeld {
  /** A rule that presses it saw its cue but was within its reaction delay. */
  readonly reaction: number;
  /** A rule that presses it had seen its cue, but another press came first or it couldn't start yet (priority, a skill still acting, a sequence playing). */
  readonly priority: number;
  /** The list has a rule that presses it, but that rule's cue didn't hold (held on purpose by its condition, or a later press of a sequence). */
  readonly condition: number;
  /** No rule of the list presses it. */
  readonly noRule: number;
}

export interface OperatorDiagnosis {
  readonly operator: string;
  /** Damage over the whole fight, and its share of the team's. */
  readonly damage: number;
  readonly share: number;
  /**
   * Ultimate energy: at the start, gained (after efficiency; by source: `sp` the team's natural SP spent, `hits` its
   * own hits, `kit:<trigger>` kit grants), spent, wasted at the cap, at the end. start + gained = spent + wasted + end.
   * `efficiency`: its Ultimate Gain Efficiency at the start (panel; buffs aside). `cost`: its ultimate's.
   */
  readonly energy: { readonly start: number; readonly gained: number; readonly bySource: Readonly<Record<string, number>>; readonly spent: number; readonly wasted: number; readonly end: number; readonly efficiency: number; readonly cost: number };
  /**
   * Its ultimate (null without one): casts, per minute, seconds ready but not cast and why. `readyEvery`: the mean time
   * from one coming ready to the next (null: fewer than two did). `fromMain`: how far from each time the main damage
   * dealer's comes ready this one's nearest does, on average (null where either never does).
   */
  readonly ultimate: { readonly casts: number; readonly perMinute: number; readonly heldSeconds: number; readonly held: UltimateHeld; readonly readyEvery: number | null; readonly fromMain: number | null } | null;
  /**
   * Its combo (null without one): casts, per minute, seconds lit (its icon up: window open, off cooldown) but not cast;
   * under combo-queue `queue` (none under `free`), seconds its icon waited behind an older one (`behindSeconds`; by the
   * operator whose icon the shared key fired first then, `behindBy`) and seconds its icon was first with another
   * operator's waiting behind it (`holdingSeconds`: an icon the list doesn't press holds every newer one).
   */
  readonly combo: { readonly casts: number; readonly perMinute: number; readonly litSeconds: number; readonly behindSeconds: number; readonly behindBy: Readonly<Record<string, number>>; readonly holdingSeconds: number } | null;
  /** Battle skills pressed, per minute. */
  readonly battlePerMinute: number;
  /** Its damage by element, by kind of skill (basic, battle, combo, ultimate; `other`: statuses, reactions) and dealt while the enemy was Staggered. */
  readonly byElement: Readonly<Record<string, number>>;
  readonly byKind: Readonly<Record<string, number>>;
  readonly whileStaggered: number;
}

/** Another operator's buff on the main damage dealer's hits. */
export interface EffectDiagnosis {
  readonly owner: string;
  readonly id: string;
  readonly label: string;
  /** Fraction of the fight it was active on the main damage dealer. */
  readonly uptime: number;
  /** Fraction of the main damage dealer's damage whose hits it applied to. */
  readonly onMain: number;
  /** … of its ultimate's damage. */
  readonly onMainUltimate: number;
}

/** An enemy state (Vulnerable, an infliction, a reaction, Breach, Staggered). */
export interface EnemyDiagnosis {
  readonly label: string;
  readonly uptime: number;
  /** Fraction of the main damage dealer's damage landed while it held. */
  readonly onMain: number;
  readonly onMainUltimate: number;
}

export interface PolicyDiagnosis {
  readonly seconds: number;
  readonly operators: readonly OperatorDiagnosis[];
  /** Team SP: seconds at the cap (300), SP lost to it by regeneration and by grants. */
  readonly sp: { readonly atCapSeconds: number; readonly wastedRegen: number; readonly wastedGrants: number };
  /** The operator with the most damage. */
  readonly main: string;
  /** Other operators' buffs on its hits, most of its damage covered first. */
  readonly effects: readonly EffectDiagnosis[];
  readonly enemy: readonly EnemyDiagnosis[];
  /** The main damage dealer's ultimate casts. */
  readonly mainUltimates: number;
  /**
   * Per rule of the list (its index): how many times it fired while a combo of its later presses had its icon up
   * behind an older one (combo-queue `queue`): the sequence started, and its combo had to wait for the key to fire the
   * older icon first (round 57's Ink Melt stall; the `combo` cue reads the queue since round 59).
   */
  readonly startedBehind: readonly number[];
}

const avg = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Several runs' diagnoses averaged (the same team and list; seeds differ): numbers averaged, effects and states by key (absent: 0); the main damage dealer the most common. */
export function averageDiagnoses(list: readonly PolicyDiagnosis[]): PolicyDiagnosis {
  const first = list[0];
  if (!first) throw new EngineError("no diagnoses to average");
  const mainCount = new Map<string, number>();
  for (const d of list) mainCount.set(d.main, (mainCount.get(d.main) ?? 0) + 1);
  const main = [...mainCount].sort((a, b) => b[1] - a[1])[0]?.[0] as string;
  const sameMain = list.filter((d) => d.main === main);
  const operators = first.operators.map((o0, j) => {
    const os = list.map((d) => d.operators[j] as OperatorDiagnosis);
    const m = (f: (o: OperatorDiagnosis) => number) => avg(os.map(f));
    const sources = [...new Set(os.flatMap((o) => Object.keys(o.energy.bySource)))];
    const known = (xs: readonly (number | null | undefined)[]) => {
      const ys = xs.filter((x) => typeof x === "number");
      return ys.length > 0 ? avg(ys) : null;
    };
    return {
      operator: o0.operator,
      damage: m((o) => o.damage),
      share: m((o) => o.share),
      energy: {
        start: m((o) => o.energy.start),
        gained: m((o) => o.energy.gained),
        bySource: Object.fromEntries(sources.map((s) => [s, m((o) => o.energy.bySource[s] ?? 0)])),
        spent: m((o) => o.energy.spent),
        wasted: m((o) => o.energy.wasted),
        end: m((o) => o.energy.end),
        efficiency: m((o) => o.energy.efficiency),
        cost: o0.energy.cost,
      },
      ultimate: o0.ultimate
        ? {
            casts: m((o) => o.ultimate?.casts ?? 0),
            perMinute: m((o) => o.ultimate?.perMinute ?? 0),
            heldSeconds: m((o) => o.ultimate?.heldSeconds ?? 0),
            held: { reaction: m((o) => o.ultimate?.held.reaction ?? 0), priority: m((o) => o.ultimate?.held.priority ?? 0), condition: m((o) => o.ultimate?.held.condition ?? 0), noRule: m((o) => o.ultimate?.held.noRule ?? 0) },
            readyEvery: known(os.map((o) => o.ultimate?.readyEvery)),
            fromMain: known(sameMain.map((d) => d.operators[j]?.ultimate?.fromMain)),
          }
        : null,
      combo: o0.combo
        ? {
            casts: m((o) => o.combo?.casts ?? 0),
            perMinute: m((o) => o.combo?.perMinute ?? 0),
            litSeconds: m((o) => o.combo?.litSeconds ?? 0),
            behindSeconds: m((o) => o.combo?.behindSeconds ?? 0),
            behindBy: Object.fromEntries([...new Set(os.flatMap((o) => Object.keys(o.combo?.behindBy ?? {})))].map((k) => [k, m((o) => o.combo?.behindBy[k] ?? 0)])),
            holdingSeconds: m((o) => o.combo?.holdingSeconds ?? 0),
          }
        : null,
      battlePerMinute: m((o) => o.battlePerMinute),
      byElement: Object.fromEntries([...new Set(os.flatMap((o) => Object.keys(o.byElement)))].map((k) => [k, m((o) => o.byElement[k] ?? 0)])),
      byKind: Object.fromEntries([...new Set(os.flatMap((o) => Object.keys(o.byKind)))].map((k) => [k, m((o) => o.byKind[k] ?? 0)])),
      whileStaggered: m((o) => o.whileStaggered),
    };
  });
  const effectKeys = [...new Map(sameMain.flatMap((d) => d.effects.map((e) => [`${e.owner}:${e.id}`, e] as const))).values()];
  const effects = effectKeys.map((e0) => {
    const es = sameMain.map((d) => d.effects.find((e) => e.owner === e0.owner && e.id === e0.id));
    return { ...e0, uptime: avg(es.map((e) => e?.uptime ?? 0)), onMain: avg(es.map((e) => e?.onMain ?? 0)), onMainUltimate: avg(es.map((e) => e?.onMainUltimate ?? 0)) };
  }).sort((a, b) => b.onMain - a.onMain);
  const labels = [...new Set(sameMain.flatMap((d) => d.enemy.map((e) => e.label)))];
  const enemy = labels.map((label) => {
    const es = sameMain.map((d) => d.enemy.find((e) => e.label === label));
    return { label, uptime: avg(es.map((e) => e?.uptime ?? 0)), onMain: avg(es.map((e) => e?.onMain ?? 0)), onMainUltimate: avg(es.map((e) => e?.onMainUltimate ?? 0)) };
  }).sort((a, b) => b.onMain - a.onMain);
  return {
    seconds: avg(list.map((d) => d.seconds)),
    operators,
    sp: { atCapSeconds: avg(list.map((d) => d.sp.atCapSeconds)), wastedRegen: avg(list.map((d) => d.sp.wastedRegen)), wastedGrants: avg(list.map((d) => d.sp.wastedGrants)) },
    main,
    effects,
    enemy,
    mainUltimates: avg(sameMain.map((d) => d.mainUltimates)),
    startedBehind: first.startedBehind.map((_, i) => avg(list.map((d) => d.startedBehind[i] ?? 0))),
  };
}

// --- DPS as a distribution over reaction delays and crits ------------------------------------

export interface DpsDistribution {
  readonly mean: number;
  readonly sd: number;
  /** The spread from the reaction delays alone (sd of the runs' means) and from crits alone (√ of the runs' mean crit variance): sd² = delays² + crits² (law of total variance). */
  readonly sdDelays: number;
  readonly sdCrits: number;
  /** 5th and 95th percentiles of the mixture of each run's normal approximation. */
  readonly p5: number;
  readonly p95: number;
  readonly runs: number;
}

/** Φ, the standard normal CDF (Abramowitz–Stegun 7.1.26, error under 1.5e-7). */
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/**
 * Runs' DPS distributions (PolicyRun.moments: crits within a run) combined over the runs, each run
 * (a reaction-delay seed) equally likely: mean of means, variance E[σ²] + Var[μ] (law of total variance), and the
 * percentiles of the mixture of normals N(μᵢ, σᵢ²) by bisection.
 */
export function policyDistribution(runs: readonly DamageMoments[]): DpsDistribution {
  const n = runs.length;
  if (n === 0) throw new EngineError("no runs");
  const mean = avg(runs.map((r) => r.mean));
  const delayVar = avg(runs.map((r) => (r.mean - mean) ** 2));
  const critVar = avg(runs.map((r) => Math.max(0, r.var)));
  const cdf = (x: number) => avg(runs.map((r) => {
    const sd = Math.sqrt(Math.max(0, r.var));
    return sd > 0 ? normalCdf((x - r.mean) / sd) : x >= r.mean ? 1 : 0;
  }));
  const spread = Math.sqrt(delayVar + critVar);
  const quantile = (p: number) => {
    let lo = Math.min(...runs.map((r) => r.mean)) - 10 * spread - 1;
    let hi = Math.max(...runs.map((r) => r.mean)) + 10 * spread + 1;
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const p = normalCdf(-Z_95);
  return { mean, sd: spread, sdDelays: Math.sqrt(delayVar), sdCrits: Math.sqrt(critVar), p5: quantile(p), p95: quantile(1 - p), runs: n };
}

// --- The example checks (docs/design/rules.md "Checks on a run"): what a run's presses cut short --------------------

/**
 * A press of an operator's battle or combo button that ended a state its own ultimate gave it (a buff of its own from the
 * ultimate's cast) sooner than it would have ended without the press (Liino's End Stance in Cosmovoice: the class of the
 * bug the owner found on the damage graph, 2026-11-16). The lean core finds them (packages/lean rulefight.ts
 * `cutsOwnUltimate`). `rule`: the list's rule that pressed it (null: the opener or the filler); `ultimate`: the frame of
 * the ultimate cast that gave the buff; `ends`: the frame the buff would have ended without the press (Infinity: until
 * something ends it), what a guard on the rule waits out (guardEdits).
 */
export interface CutUltimate {
  readonly frame: number;
  readonly operator: string;
  readonly skill: string;
  readonly buff: string;
  readonly rule: number | null;
  readonly ultimate: number;
  readonly ends: number;
}

/** Some runs' cuts in words, one a kind and rule ("Rossi's combo skill (rule 4) cut ult_crit_damage"), each with the runs it was in. */
export function checkProblems(data: GameData, runs: readonly (readonly CutUltimate[])[]): { readonly text: string; readonly runs: number }[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const kindOf = (op: string, skill: string) => data.kits.operators[op]?.skills.find((s) => s.skillId === skill)?.kind ?? skill;
  const by = (r: number | null) => (r === null ? "the opener or filler" : `rule ${r + 1}`);
  const counts = new Map<string, number>();
  for (const cuts of runs) {
    const presses = new Map<string, { operator: string; buffs: Set<string> }>();
    for (const x of cuts) {
      const k = `${name(x.operator)}'s ${kindOf(x.operator, x.skill)} (${by(x.rule)})`;
      const e = presses.get(k) ?? { operator: x.operator, buffs: new Set<string>() };
      e.buffs.add(x.buff);
      presses.set(k, e);
    }
    for (const [k, e] of presses) {
      const text = `${k} cut ${[...e.buffs].sort().join(", ")}, ${e.buffs.size === 1 ? "a state" : "states"} of ${name(e.operator)}'s own ultimate`;
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([text, runs]) => ({ text, runs }));
}

/**
 * Guards for the rules whose presses cut their operator's own ultimate state (CutUltimate): each such
 * rule read only while a state it cuts isn't on, where the game shows one (`not buff`, visibleBuffs; round 135: 3 points
 * of complexity, where the seconds took a list from 51 to 71), then only once that many seconds have passed since the
 * operator's ultimate (`since`, rank 7), the longest the cut buffs would have lasted after it, rounded up, and that
 * plus two. Each guard is one list (round 71, the
 * si-mimino-rossi-endmin-team report point 1: the hand guard on Rossi's combo, `since: Rossi ultimate atLeast 7`, is
 * what the guided search now tries for a candidate that fails the checks).
 */
export function guardEdits<L extends RuleList>(data: GameData, list: L, runs: readonly (readonly CutUltimate[])[]): { readonly list: L; readonly rule: number; readonly operator: string; readonly cue: PolicyCue }[] {
  const longest = new Map<string, { rule: number; operator: string; buffs: Set<string>; frames: number }>();
  for (const cuts of runs)
    for (const x of cuts) {
      if (x.rule === null || !Number.isFinite(x.ends)) continue;
      const k = `${x.rule} ${x.operator}`;
      const frames = x.ends - x.ultimate;
      const at = longest.get(k) ?? { rule: x.rule, operator: x.operator, buffs: new Set<string>(), frames };
      longest.set(k, { ...at, buffs: at.buffs.add(x.buff), frames: Math.max(at.frames, frames) });
    }
  const out: { list: L; rule: number; operator: string; cue: PolicyCue }[] = [];
  for (const { rule, operator, buffs, frames } of longest.values()) {
    const r = list.rules[rule];
    if (!r) continue;
    const had = "all" in r.when ? r.when.all : [r.when];
    const offer = (cue: PolicyCue, parts: readonly PolicyCue[]) => out.push({ list: { ...list, rules: list.rules.map((x, i) => (i === rule ? { ...x, when: { all: [...parts, cue] } } : x)) }, rule, operator, cue });
    for (const buff of visibleBuffs(data, operator).filter((id) => buffs.has(id)))
      if (!had.some((c) => "not" in c && "buff" in c.not && c.not.buff.operator === operator && c.not.buff.buff === buff)) offer({ not: { buff: { operator, buff } } }, had);
    const base = Math.ceil(frames / FPS);
    for (const atLeast of [base, base + 2]) offer({ since: { operator, cast: "ultimate", atLeast } }, had.filter((c) => !("since" in c && c.since.operator === operator && c.since.cast === "ultimate")));
  }
  return out;
}

/**
 * The buffs an ultimate gives its own operator's side (self or team): those its hits apply, and those its kit's
 * triggers on its cast give (Liino's Cosmovoice, Laevatain's Twilight). Not enemy debuffs, Link stacks or what equipment gives.
 */
export function ultimateBuffs(kit: OperatorKit | undefined, skill: string): ReadonlySet<string> {
  const out = new Set<string>();
  if (!kit) return out;
  for (const h of kit.skills.find((s) => s.skillId === skill)?.hits ?? []) for (const b of h.buffs ?? []) out.add(b.buff);
  for (const t of kit.triggers) {
    if (t.on.event !== "cast" || !(t.on.skills ?? []).includes(skill)) continue;
    for (const x of allActions(t.do)) if (x.kind === "buff") out.add(x.buff);
  }
  // A Link stack is there to be used by the next battle skill (Akekuri's Zone Link): using it isn't cutting it short.
  for (const id of [...out]) if (kit.buffs.find((b) => b.id === id)?.target === "enemy" || kit.buffs.find((b) => b.id === id)?.link) out.delete(id);
  // A buff whose only effect is damage modifiers that no later hit reaches (Rossi's ult_crit_damage: ultimate hits only,
  // all landed by frame 131, her combo can start from 155) is judged by its effect: a cut only where a
  // hit after the press would have read it (onlyModifiersRead; round 72, the round-71-rossi-combo-ultimate report point
  // 3: round 71 had left out an `endsWithCast` buff whose modifiers all have `onlyKinds` ultimate here, by its flag).
  // A buff the kit ends into the ultimate's own follow-up isn't cut by the press that brings the follow-up on (Arcane's
  // gloompurger_array: her second Cluster Strike ends it and gives Gloompurge Arcana, which makes her ultimate sequence 2
  // castable; round 57's Kay team, the round-57 teams report point 4): a trigger whose actions end it and give another
  // buff that another ultimate of the kit needs (`available`). Liino's End Stance gives cosmovoice_cut, which no skill
  // needs: still a cut.
  const sequels = new Set(kit.skills.filter((s) => s.kind === "ultimate" && s.skillId !== skill && s.available).flatMap((s) => requiredBuffs(s.available as Predicate)));
  for (const t of kit.triggers) {
    const acts = allActions(t.do);
    if (!acts.some((x) => x.kind === "buff" && sequels.has(x.buff))) continue;
    for (const x of acts) if (x.kind === "endBuff" && !sequels.has(x.buff)) out.delete(x.buff);
  }
  return out;
}

/**
 * Whether kit buff `id`'s only effect is its damage modifiers (a hit reads it, nothing else): it has modifiers, and the
 * kit names it nowhere but its definition, its hits' applications and its triggers' `buff` / `endBuff` actions (no
 * condition, value, swap or window reads it). A buff read some other way, or a kit naming it in a place this doesn't
 * know, is judged by its end alone (a cut whenever the press ends it sooner). A teammate's kit reading it
 * isn't looked for.
 */
export function onlyModifiersRead(kit: OperatorKit | undefined, id: string): boolean {
  const def = kit?.buffs.find((b) => b.id === id);
  if (!kit || !def || def.modifiers.length === 0) return false;
  let named = 0;
  const walk = (v: unknown): void => {
    if (v === id) named++;
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object" && v !== def) Object.values(v).forEach(walk);
  };
  walk(kit);
  const applied =
    kit.skills.reduce((n, s) => n + (s.hits ?? []).reduce((m, h) => m + (h.buffs ?? []).filter((b) => b.buff === id).length, 0), 0) +
    kit.triggers.reduce((n, t) => n + allActions(t.do).filter((x) => (x.kind === "buff" || x.kind === "endBuff") && x.buff === id).length, 0);
  return named === applied;
}

/**
 * Whether the kit has skill `skillId` spend kit buff `id` by design, so its press ending the buff is the buff's use and
 * no cut (round 84, the round-80-slot-swap report point 3). Three shapes:
 * - a hit of the skill lands once a layer (KitHit.count `buffLayers`: Avywenna's battle skill pulls her Thunderlances EX
 *   back);
 * - a trigger of the skill's own cast or hit ends the buff and gives something for it: the trigger or another of its
 *   actions needs the buff on (Da Pan's combo cuts its cooldown with Prep Ingredients; Zhuang Fangyi's free battle skill);
 * - the skill needs the buff (`available`) and its cast ends it: Camille's Hunter Pursuit, Mi Fu's Trail and Mangle.
 * In the last two the buff is only there to be spent: it has no modifiers but an SP cost's (Zhuang Fangyi's). Liino's
 * End Stance has both shapes with Cosmovoice, which gives her team Amp: a cut.
 */
export function spentByPress(kit: OperatorKit | undefined, skillId: string, id: string): boolean {
  const skill = kit?.skills.find((s) => s.skillId === skillId);
  if (!kit || !skill) return false;
  if ((skill.hits ?? []).some((h) => namesLayers(h.count, id))) return true;
  if (!kit.buffs.find((b) => b.id === id)?.modifiers.every((m) => m.attr === Attr.AtbCostAddition)) return false;
  const ending = kit.triggers.filter(
    (t) =>
      t.by === "self" &&
      (t.on.event === "cast" || t.on.event === "hit") &&
      (t.on.skills !== undefined || t.on.kinds !== undefined) &&
      (t.on.skills?.includes(skillId) ?? true) &&
      ((t.on.kinds as readonly string[] | undefined)?.includes(skill.kind) ?? true) &&
      allActions(t.do).some((x) => x.kind === "endBuff" && x.buff === id),
  );
  if (ending.length === 0) return false;
  const needs = (p: Predicate | undefined) => p !== undefined && requiredBuffs(p).includes(id);
  if (ending.some((t) => allActions(t.do).some((x) => x.kind !== "endBuff" && (needs(t.if) || needs(x.if))))) return true;
  return needs(skill.available);
}

/** Whether a value counts buff `id`'s layers. */
const namesLayers = (v: unknown, id: string): boolean => typeof v === "object" && v !== null && (("buffLayers" in v && v.buffLayers === id) || Object.values(v).some((x) => namesLayers(x, id)));

/** The own buffs a predicate needs on (a `buffActive` it or its `all` parts name; not under `any` or `not`). */
function requiredBuffs(p: Predicate): string[] {
  if ("all" in p) return p.all.flatMap(requiredBuffs);
  if ("buffActive" in p) return [p.buffActive];
  return [];
}
