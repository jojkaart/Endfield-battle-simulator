// What a rule list leaves on the table (docs/design/rules.md "Rule-based rotations", diagnosis; the owner, 2026-11-16: find
// inefficiencies in how a team plays, then gear that fixes them). A rules run watched frame by frame (playRules'
// observer: it never changes the run) and its final state read: per operator ultimate energy gained (by source),
// spent, wasted at the cap and held at the end; time with the ultimate ready but not cast, and why; combos lit but
// unused; team SP at the cap; the uptime of what drives the main damage dealer (other operators' buffs on its hits,
// the enemy's statuses) and how much of its damage, and of its ultimate's, they cover; damage shares. Plus the
// distribution of sustained DPS over reaction-delay seeds and crits (policyDistribution).

import { attrTotal, advance, apply, buttonSkill, createContext, init, isStaggered, kitSkill, maxEnergy, memoised, panelAt, SP, spAt, Attr, activeAt, reaches, EngineError, allActions, Z_95, FPS, type RotationAction, type TimelineScenario, type TimelineState, type GameData, type OperatorKit, type DamageMoments, type Predicate, landedHits, landedTotal } from "../core.ts";
import { comboIcon, playRules, rulesScenario, stepsOf, type PolicyFrameView, type PolicyPressView, type PolicyCue, type PolicyOptions, type PolicyRun, type PolicyStep, type RuleList } from "./policy.ts";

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
  /** Battle skills cast, per minute. */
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

/** An enemy state (Vulnerable, an infliction, a status, Staggered). */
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

const ELEMENT_NAMES: Readonly<Record<string, string>> = { fire: "Heat", pulse: "Electric", cryst: "Cryo", natural: "Nature" };
/** The mean gap between frames in order, in seconds (null: fewer than two). */
export const meanGap = (frames: readonly number[]): number | null => (frames.length < 2 ? null : ((frames.at(-1) as number) - (frames[0] as number)) / (frames.length - 1) / FPS);

/** From each of `to`, how far the nearest of `frames` is, on average, in seconds (null: none of either). */
export const meanDistance = (to: readonly number[], frames: readonly number[]): number | null => (to.length === 0 || frames.length === 0 ? null : avg(to.map((t) => Math.min(...frames.map((f) => Math.abs(f - t))))) / FPS);

const cap = (s: string) => `${s[0]?.toUpperCase() ?? ""}${s.slice(1)}`;

/** The enemy states a frame shows (labels). */
function enemyStates(st: TimelineState, frame: number): string[] {
  const out: string[] = [];
  const e = st.enemy;
  if (e.vulnerable && e.vulnerable.expiresAt > frame && e.vulnerable.stacks > 0) out.push("Vulnerable");
  if (e.infliction && e.infliction.expiresAt > frame && e.infliction.stacks > 0) out.push(`${ELEMENT_NAMES[e.infliction.element] ?? e.infliction.element} infliction`);
  for (const s of e.statuses) if (s.expiresAt > frame) out.push(cap(s.status));
  for (const s of e.physical) if (s.expiresAt > frame) out.push(cap(s.status));
  if (isStaggered(st, frame)) out.push("Staggered");
  return out;
}

/**
 * Plays the list once (playRules with these options) and diagnoses it. The run is the same as without the diagnosis.
 */
export function diagnoseRules(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, options: PolicyOptions = {}): { readonly run: PolicyRun; readonly diagnosis: PolicyDiagnosis } {
  const team = scenario.team.map((b) => b.operator);
  const end = scenario.durationFrames;
  const frames = end + 1;
  const ultRules = new Map(team.map((op) => [op, list.rules.flatMap((r, i) => (stepsOf(r).some((s) => s.operator === op && s.cast === "ultimate") ? [{ i, first: stepsOf(r)[0]?.operator === op && stepsOf(r)[0]?.cast === "ultimate" }] : []))]));
  const held = new Map(team.map((op) => [op, { reaction: 0, priority: 0, condition: 0, noRule: 0 }]));
  // The frames each ultimate came ready: the first it showed ready since it was last cast.
  const readied = new Map(team.map((op) => [op, [] as number[]]));
  const awaited = new Set(team);
  const pressed = new Set<string>();
  const lit = new Map(team.map((op) => [op, 0]));
  const behind = new Map(team.map((op) => [op, 0]));
  const behindBy = new Map(team.map((op) => [op, new Map<string, number>()]));
  const holding = new Map(team.map((op) => [op, 0]));
  const startedBehind = list.rules.map(() => 0);
  const laterCombos = list.rules.map((r) => stepsOf(r).slice(1).filter((s) => s.cast === "combo").map((s) => s.operator));
  const ownerOf = (key: string) => key.split(">")[0] as string;
  const has = (op: string, kind: string) => (data.kits.operators[op]?.skills ?? []).some((s) => s.kind === kind && !s.followUpOnly);
  let atCap = 0;
  let wastedRegen = 0;
  // Per frame: buffs active (owner:id → frames, with whom they reach) and enemy states (label → frames).
  const buffFrames = new Map<string, { frames: Uint8Array; reached: Set<string> }>();
  const enemyFrames = new Map<string, Uint8Array>();
  let last: PolicyFrameView | null = null;
  const comboOps = team.filter((op) => has(op, "combo"));
  const frame = (v: PolicyFrameView) => {
    last = v;
    const f = v.frame;
    // The combo icons up now and the queue ahead of each (comboIcon; nothing ahead under combo-queue `free`).
    const icons = comboOps.map((op) => ({ op, icon: comboIcon(v.ctx, v.st, op, f) }));
    for (const { op, icon } of icons) {
      if (!icon) continue;
      lit.set(op, (lit.get(op) as number) + 1);
      const head = icon.ahead[0];
      if (head !== undefined) {
        behind.set(op, (behind.get(op) as number) + 1);
        const by = behindBy.get(op) as Map<string, number>;
        by.set(ownerOf(head), (by.get(ownerOf(head)) ?? 0) + 1);
      } else if (icons.some((x) => x.op !== op && x.icon?.ahead.some((k) => ownerOf(k) === op))) holding.set(op, (holding.get(op) as number) + 1);
    }
    for (const op of team) {
      const ready = has(op, "ultimate") && v.cueHolds({ ultimate: op });
      if (!ready && pressed.delete(op)) awaited.add(op);
      if (ready) {
        if (awaited.delete(op)) (readied.get(op) as number[]).push(f);
        const h = held.get(op) as { reaction: number; priority: number; condition: number; noRule: number };
        const rules = ultRules.get(op) ?? [];
        const states = rules.map((r) => (r.first ? v.ruleState(r.i) : "off"));
        if (rules.length === 0) h.noRule++;
        else if (states.includes("seen")) h.priority++;
        else if (states.includes("waiting")) h.reaction++;
        else h.condition++;
      }
    }
    if (spAt(v.st, f) >= SP.max - 1e-9) {
      atCap++;
      if (f >= v.st.spPausedUntil) wastedRegen += SP.perSecond / FPS;
    }
    for (const b of v.st.buffs) {
      if (b.cast !== undefined || (b.modifiers.length === 0 && !b.attrs?.length) || !activeAt(b, f)) continue;
      const key = `${b.owner}:${b.id}`;
      let e = buffFrames.get(key);
      if (!e) buffFrames.set(key, (e = { frames: new Uint8Array(frames), reached: new Set() }));
      e.frames[f] = 1;
      for (const op of team) if (reaches(b, op)) e.reached.add(op);
    }
    for (const label of enemyStates(v.st, f)) {
      let e = enemyFrames.get(label);
      if (!e) enemyFrames.set(label, (e = new Uint8Array(frames)));
      e[f] = 1;
    }
  };
  // A rule's first press made while a combo of its later presses waits behind an older icon.
  const press = (a: RotationAction, at: number, step: PolicyStep | null, rule: number | null, pv: PolicyPressView) => {
    if (step?.cast === "ultimate") pressed.add(a.operator);
    if (rule === null || !pv.starts) return;
    if ((laterCombos[rule] ?? []).some((op) => (comboIcon(pv.ctx, pv.st, op, at)?.ahead.length ?? 0) > 0)) startedBehind[rule] = (startedBehind[rule] as number) + 1;
  };
  const run = playRules(data, scenario, list, { ...options, observer: { frame, press } });
  const view = last as PolicyFrameView | null;
  if (!view) throw new EngineError("the run watched no frame");
  const { ctx, st } = view;
  const seconds = end / FPS;
  const minutes = seconds / 60;
  const kindOf = (op: string, skill: string) => {
    try {
      return kitSkill(ctx, op, skill).kind;
    } catch {
      return undefined;
    }
  };
  const casts = (op: string, kind: string) => st.casts.filter((c) => c.operator === op && !c.teammate && kindOf(op, c.skill) === kind).length;
  const totalDamage = Object.values(run.perOperator).reduce((a, b) => a + b, 0);
  const staggered = enemyFrames.get("Staggered");
  const split = new Map(team.map((op) => [op, { byElement: {} as Record<string, number>, byKind: {} as Record<string, number>, whileStaggered: 0 }]));
  for (const h of landedHits(st)) {
    const e = split.get(h.operator);
    if (!e) continue;
    e.byElement[h.element] = (e.byElement[h.element] ?? 0) + h.exact;
    const kind = kindOf(h.operator, h.skillId) ?? "other";
    e.byKind[kind] = (e.byKind[kind] ?? 0) + h.exact;
    if (staggered?.[Math.min(end, Math.max(0, h.frame))]) e.whileStaggered += h.exact;
  }
  const main = [...team].sort((a, b) => (run.perOperator[b] ?? 0) - (run.perOperator[a] ?? 0))[0] as string;
  const operators: OperatorDiagnosis[] = team.map((op) => {
    const bySource = st.energyGained[op] ?? {};
    const gained = Object.values(bySource).reduce((a, b) => a + b, 0);
    const startEnergy = (() => {
      const v = scenario.startEnergy?.[op] ?? 0;
      return v === "full" ? maxEnergy(ctx, op) : Math.min(v, maxEnergy(ctx, op));
    })();
    const h = held.get(op) as UltimateHeld;
    const ultCasts = casts(op, "ultimate");
    const comboCasts = casts(op, "combo");
    return {
      operator: op,
      damage: run.perOperator[op] ?? 0,
      share: totalDamage > 0 ? (run.perOperator[op] ?? 0) / totalDamage : 0,
      energy: {
        start: startEnergy,
        gained,
        bySource,
        spent: st.energySpent[op] ?? 0,
        wasted: st.energyOverflow[op] ?? 0,
        end: st.energy[op] ?? 0,
        efficiency: attrTotal(ctx, panelAt(ctx, op, 0), Attr.UltimateSpGainScalar),
        cost: maxEnergy(ctx, op),
      },
      ultimate: has(op, "ultimate")
        ? { casts: ultCasts, perMinute: ultCasts / minutes, heldSeconds: (h.reaction + h.priority + h.condition + h.noRule) / FPS, held: { reaction: h.reaction / FPS, priority: h.priority / FPS, condition: h.condition / FPS, noRule: h.noRule / FPS }, readyEvery: meanGap(readied.get(op) as number[]), fromMain: meanDistance(readied.get(main) as number[], readied.get(op) as number[]) }
        : null,
      combo: has(op, "combo")
        ? {
            casts: comboCasts,
            perMinute: comboCasts / minutes,
            litSeconds: (lit.get(op) as number) / FPS,
            behindSeconds: (behind.get(op) as number) / FPS,
            behindBy: Object.fromEntries([...(behindBy.get(op) as Map<string, number>)].map(([k, n]) => [k, n / FPS])),
            holdingSeconds: (holding.get(op) as number) / FPS,
          }
        : null,
      battlePerMinute: casts(op, "battle") / minutes,
      ...(split.get(op) as { byElement: Record<string, number>; byKind: Record<string, number>; whileStaggered: number }),
    };
  });

  const mainHits = landedHits(st).filter((h) => h.operator === main);
  const mainTotal = mainHits.reduce((a, h) => a + h.exact, 0);
  const isUlt = (skill: string) => kindOf(main, skill) === "ultimate";
  const mainUltTotal = mainHits.filter((h) => isUlt(h.skillId)).reduce((a, h) => a + h.exact, 0);
  const on = new Map<string, { all: number; ult: number }>();
  for (const h of mainHits) {
    const keys = new Set(h.modifiers.filter((m) => m.kitBuff && m.kitBuff.owner !== main).map((m) => `${m.kitBuff?.owner}:${m.kitBuff?.id}`));
    for (const k of keys) {
      const e = on.get(k) ?? { all: 0, ult: 0 };
      e.all += h.exact;
      if (isUlt(h.skillId)) e.ult += h.exact;
      on.set(k, e);
    }
  }
  const frac = (x: number, of: number) => (of > 0 ? x / of : 0);
  const count = (a: Uint8Array) => a.reduce((s, x) => s + x, 0);
  const effects: EffectDiagnosis[] = [...on].map(([key, e]) => {
    const [owner, id] = key.split(":") as [string, string];
    const fr = buffFrames.get(key);
    return {
      owner,
      id,
      label: ctx.kits.get(owner)?.buffs.find((b) => b.id === id)?.label ?? id,
      uptime: fr && fr.reached.has(main) ? count(fr.frames) / frames : 0,
      onMain: frac(e.all, mainTotal),
      onMainUltimate: frac(e.ult, mainUltTotal),
    };
  }).sort((a, b) => b.onMain - a.onMain);
  const enemy: EnemyDiagnosis[] = [...enemyFrames].map(([label, fr]) => {
    let all = 0;
    let ult = 0;
    for (const h of mainHits) if (fr[Math.min(end, Math.max(0, h.frame))]) {
      all += h.exact;
      if (isUlt(h.skillId)) ult += h.exact;
    }
    return { label, uptime: count(fr) / frames, onMain: frac(all, mainTotal), onMainUltimate: frac(ult, mainUltTotal) };
  }).sort((a, b) => b.onMain - a.onMain);
  return {
    run,
    diagnosis: { seconds, operators, sp: { atCapSeconds: atCap / FPS, wastedRegen, wastedGrants: st.spOverflow }, main, effects, enemy, mainUltimates: casts(main, "ultimate"), startedBehind },
  };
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
    seconds: first.seconds,
    operators,
    sp: { atCapSeconds: avg(list.map((d) => d.sp.atCapSeconds)), wastedRegen: avg(list.map((d) => d.sp.wastedRegen)), wastedGrants: avg(list.map((d) => d.sp.wastedGrants)) },
    main,
    effects,
    enemy,
    mainUltimates: avg(sameMain.map((d) => d.mainUltimates)),
    startedBehind: first.startedBehind.map((_, i) => avg(list.map((d) => d.startedBehind[i] ?? 0))),
  };
}

// --- Sustained DPS as a distribution over reaction delays and crits ------------------------------------

export interface SustainedDistribution {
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
 * Runs' sustained DPS distributions (PolicyRun.sustainedMoments: crits within a run) combined over the runs, each run
 * (a reaction-delay seed) equally likely: mean of means, variance E[σ²] + Var[μ] (law of total variance), and the
 * percentiles of the mixture of normals N(μᵢ, σᵢ²) by bisection.
 */
export function policyDistribution(runs: readonly DamageMoments[]): SustainedDistribution {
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

// --- Checks on a rules run (the architecture review's rule-run invariants, 2026-11-16) --------------------------------

/** What a rules run did that its list shouldn't make a player do, and whether `simulate` replays it. */
export interface RuleRunChecks {
  /** Presses of a battle, combo or ultimate button that cast another skill than the button showed then, or than the step's `shows`. */
  readonly wrongSkill: readonly { readonly frame: number; readonly operator: string; readonly skill: string; readonly shown: string | null; readonly shows?: string; readonly rule: number | null }[];
  /**
   * Presses of an operator's battle or combo button that ended a state its own ultimate gave it (a buff of its own from
   * the ultimate's cast) sooner than it would have ended without the press (Liino's End Stance in Cosmovoice: the class
   * of the bug the owner found on the damage graph, 2026-11-16). `rule`: the list's rule that pressed it (null: the
   * opener or the filler); `ultimate`: the frame of the ultimate cast that gave the buff; `ends`: the frame the buff
   * would have ended without the press (Infinity: until something ends it), what a guard on the rule waits out
   * (guardEdits).
   */
  readonly cutsOwnUltimate: readonly { readonly frame: number; readonly operator: string; readonly skill: string; readonly buff: string; readonly rule: number | null; readonly ultimate: number; readonly ends: number }[];
  /** `simulate` of the recorded rotation lands the same hits (count and total) as the run. */
  readonly replays: boolean;
}

/** How long after a press its effect on the presser's ultimate state is looked for. */
const CUT_HORIZON_FRAMES = 2 * FPS;

/**
 * Checks a rules run (playRules on this scenario and list): every press of a skill button cast what the button showed
 * (buttonSkill, judged on the replayed state at the press) and, with `shows`, that; no press of an operator's battle or
 * combo button cut a state of its own ultimate short (compared with the same rotation without that press, over the
 * next 2 s); `simulate` replays the rotation to the same hits.
 */
export function checkRuleRun(data: GameData, scenario: Omit<TimelineScenario, "rotation">, run: PolicyRun): RuleRunChecks {
  const fight: TimelineScenario = { ...scenario, rotation: run.rotation };
  const ctx = memoised(createContext(data, fight));
  const kindOf = (op: string, skill: string) => ctx.kits.get(op)?.skills.find((s) => s.skillId === skill)?.kind;
  const labelOf = (op: string, skill: string) => ctx.kits.get(op)?.skills.find((s) => s.skillId === skill)?.label ?? skill;
  const states: TimelineState[] = [];
  let st = init(ctx);
  const wrongSkill: RuleRunChecks["wrongSkill"][number][] = [];
  run.rotation.forEach((a, i) => {
    states.push(st);
    const at = a.at as number;
    const step = run.presses[i]?.step ?? null;
    const kind = kindOf(a.operator, a.skill);
    if (step && (step.cast === "battle" || step.cast === "combo" || step.cast === "ultimate")) {
      const shown = buttonSkill(ctx, at > st.frame ? advance(ctx, st, at) : st, a.operator, step.cast, at);
      if (shown !== a.skill || kind !== step.cast || (step.shows !== undefined && labelOf(a.operator, a.skill) !== step.shows)) {
        wrongSkill.push({ frame: at, operator: a.operator, skill: a.skill, shown, ...(step.shows !== undefined ? { shows: step.shows } : {}), rule: run.presses[i]?.rule ?? null });
      }
    }
    st = apply(ctx, st, a);
  });
  const end = advance(ctx, st, scenario.durationFrames);
  // The loop above is simulate's own (init, apply each press, advance to the fight's end; drivers.ts simulate), so `end`
  // is the state simulate ends in and its total simulate's: simulate itself isn't run again (round 78: a third of the
  // checks' time).
  const replays = landedTotal(landedHits(end)) === run.total;
  // The state before press j of the run's own replay (`states`), and after the last press at the rotation's length.
  const stateBefore = (j: number): TimelineState => (j < states.length ? (states[j] as TimelineState) : st);
  // The presser's own ultimate state: its buffs applied since its last ultimate cast, within that cast's duration.
  const cutsOwnUltimate: RuleRunChecks["cutsOwnUltimate"][number][] = [];
  // The run's presses from press `next` on, from a state without the judged one, to `until`. A later press that can't
  // start there (it needed the one left out: the combo its hit lit, its own second stage) is left out alone.
  const replayOn = (from: TimelineState, next: number, until: number): { readonly state: TimelineState; readonly next: number } => {
    let s = from;
    let j = next;
    for (; j < run.rotation.length && (run.rotation[j]?.at as number) <= until; j++) {
      try {
        s = apply(ctx, s, run.rotation[j] as RotationAction);
      } catch (e) {
        if (!(e instanceof EngineError)) throw e;
      }
    }
    return { state: advance(ctx, s, Math.max(s.frame, until)), next: j };
  };
  // A buff only damage modifiers read (onlyModifiersRead) is lost only where a hit after the press would have read it:
  // the run without the press (`without`, gone on with to the buff's own end), lands a hit after the press with its
  // modifier. The hits of a later press that needed this one couldn't have been made without the cut (round 84, the
  // round-80-slot-swap report point 3: any such press had counted as a cut, and Rossi's combo or battle skill, which
  // lights the team's combos and her own second stage, "cut" ult_crit_damage after its last hit in 11 of 32 runs).
  const readAfter = (without: ReturnType<typeof replayOn>, at: number, operator: string, id: string, ends: number): boolean => {
    const reads = (st: TimelineState) => landedHits(st).some((h) => h.frame > at && h.modifiers.some((m) => m.kitBuff?.owner === operator && m.kitBuff.id === id));
    return reads(without.state) || reads(replayOn(without.state, without.next, Math.min(scenario.durationFrames, ends)).state);
  };
  run.rotation.forEach((a, i) => {
    const kind = kindOf(a.operator, a.skill);
    if (kind !== "battle" && kind !== "combo") return;
    const at = a.at as number;
    const before = advance(ctx, states[i] as TimelineState, at);
    const ult = before.casts.findLast((c) => c.operator === a.operator && kindOf(a.operator, c.skill) === "ultimate");
    if (!ult) return;
    const given = ultimateBuffs(ctx.kits.get(a.operator), ult.skill);
    const own = before.buffs.filter((b) => b.owner === a.operator && given.has(b.id) && b.cast === undefined && activeAt(b, at) && b.appliedAt >= ult.frame);
    if (own.length === 0) return;
    const h = Math.min(scenario.durationFrames, at + CUT_HORIZON_FRAMES);
    // With the press, the run itself: replaying the presses after it up to h from apply(states[i], a) is the loop above
    // from states[i + 1], up to the state before the first press after h (apply is pure: the same states), then advanced
    // to h. Without it, only where a buff isn't live with it (a cut needs both).
    let k = i + 1;
    while (k < run.rotation.length && (run.rotation[k]?.at as number) <= h) k++;
    const last = stateBefore(k);
    const withPress = advance(ctx, last, Math.max(last.frame, h));
    const live = (s: TimelineState, id: string) => s.buffs.filter((b) => b.id === id && b.owner === a.operator && b.cast === undefined && activeAt(b, h));
    const ids = [...new Set(own.map((b) => b.id))].filter((id) => live(withPress, id).length === 0 && !spentByPress(ctx.kits.get(a.operator), a.skill, id));
    if (ids.length === 0) return;
    const without = replayOn(states[i] as TimelineState, i + 1, h);
    for (const id of ids) {
      const kept = live(without.state, id);
      if (kept.length === 0 || live(withPress, id).length > 0) continue;
      const ends = Math.max(...kept.map((b) => b.expiresAt));
      if (onlyModifiersRead(ctx.kits.get(a.operator), id) && !readAfter(without, at, a.operator, id, ends)) continue;
      cutsOwnUltimate.push({ frame: at, operator: a.operator, skill: a.skill, buff: id, rule: run.presses[i]?.rule ?? null, ultimate: ult.frame, ends });
    }
  });
  return { wrongSkill, cutsOwnUltimate, replays };
}

/** Whether a run passes checkRuleRun: no wrong skill, no cut of an own ultimate's state, and `simulate` replays it. */
export const checksPass = (c: RuleRunChecks): boolean => c.wrongSkill.length === 0 && c.cutsOwnUltimate.length === 0 && c.replays;

/**
 * The example checks' fight (exampleChecks), in seconds: the lists' own (rulesScenario's 300 s), since
 * round 72 (the round-71-rules-searches report point 1: at 120 s the test passed the Estella list, whose Akekuri combo
 * cut her own ultimate's squad_atk only after two minutes, in the fight every number is quoted for).
 */
export const EXAMPLE_CHECK_SECONDS = 300;
/** The example checks' runs: the given start on seeds 1 and 2, the second start (the zero-energy companion) on seed 3. */
export const EXAMPLE_CHECK_RUNS: readonly { readonly start: 0 | 1; readonly seed: number }[] = [
  { start: 0, seed: 1 },
  { start: 0, seed: 2 },
  { start: 1, seed: 3 },
];

/** One run of the example checks: its start (0 the given one), seed, checks and whether every press was recorded. */
export interface ExampleCheckRun {
  readonly start: 0 | 1;
  readonly seed: number;
  readonly checks: RuleRunChecks;
  /** The run's presses and rotation are one to one (PolicyRun.presses). */
  readonly pressesMatch: boolean;
}

/**
 * The checks every example list passes (docs/design/rules.md "Checks on a run" names the test that holds the lists to
 * them; the CLI's lines and these comments name this function, never that file: round 73, the round-72-rules-tools
 * report point 2; round 71, the si-mimino-rossi-endmin-team report point 1: a guided search confirmed a list the test
 * then refused): checkRuleRun on
 * EXAMPLE_CHECK_RUNS, each the fight `efsim rules` plays (rulesScenario: EXAMPLE_CHECK_SECONDS, its crit mode, the
 * seed's crits). `second`: the second start (the zero-energy companion); without one its run plays the given start.
 */
export function exampleChecks(data: GameData, given: Omit<TimelineScenario, "rotation">, second: Omit<TimelineScenario, "rotation"> | undefined, list: RuleList): ExampleCheckRun[] {
  return EXAMPLE_CHECK_RUNS.map(({ start, seed }) => {
    const sc = start === 1 && second ? second : given;
    const lists = rulesScenario(data, { ...sc, rotation: [] }, EXAMPLE_CHECK_SECONDS);
    const fight = { ...lists, options: { ...lists.options, seed } };
    const run = playRules(data, fight, list, { seed });
    return { start, seed, checks: checkRuleRun(data, fight, run), pressesMatch: run.presses.length === run.rotation.length };
  });
}

/** A check's problems in words, one a kind and rule ("Rossi's combo skill (rule 4) cut ult_crit_damage"), each with its count. */
export function checkProblems(data: GameData, checks: readonly RuleRunChecks[]): { readonly text: string; readonly runs: number }[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const kindOf = (op: string, skill: string) => data.kits.operators[op]?.skills.find((s) => s.skillId === skill)?.kind ?? skill;
  const by = (r: number | null) => (r === null ? "the opener or filler" : `rule ${r + 1}`);
  const counts = new Map<string, number>();
  for (const c of checks) {
    const seen = new Set<string>();
    for (const w of c.wrongSkill) seen.add(`${name(w.operator)}'s ${kindOf(w.operator, w.skill)} button (${by(w.rule)}) cast ${w.skill}, not what it showed (${w.shown ?? "nothing"}${w.shows ? `; the step wants ${w.shows}` : ""})`);
    const cuts = new Map<string, { operator: string; buffs: Set<string> }>();
    for (const x of c.cutsOwnUltimate) {
      const k = `${name(x.operator)}'s ${kindOf(x.operator, x.skill)} (${by(x.rule)})`;
      const e = cuts.get(k) ?? { operator: x.operator, buffs: new Set<string>() };
      e.buffs.add(x.buff);
      cuts.set(k, e);
    }
    for (const [k, e] of cuts) seen.add(`${k} cut ${[...e.buffs].sort().join(", ")}, ${e.buffs.size === 1 ? "a state" : "states"} of ${name(e.operator)}'s own ultimate`);
    if (!c.replays) seen.add("simulate doesn't replay the run to the same hits");
    for (const k of seen) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([text, runs]) => ({ text, runs }));
}

/**
 * Guards for the rules whose presses cut their operator's own ultimate state (RuleRunChecks.cutsOwnUltimate): each such
 * rule read only once that many seconds have passed since the operator's ultimate (`since`, rank 7), the longest the
 * cut buffs would have lasted after it, rounded up, and that plus two. Each guard is one list (round 71, the
 * si-mimino-rossi-endmin-team report point 1: the hand guard on Rossi's combo, `since: Rossi ultimate atLeast 7`, is
 * what the guided search now tries for a candidate that fails the checks).
 */
export function guardEdits(list: RuleList, checks: readonly RuleRunChecks[]): { readonly list: RuleList; readonly rule: number; readonly operator: string; readonly seconds: number }[] {
  const longest = new Map<string, { rule: number; operator: string; frames: number }>();
  for (const c of checks)
    for (const x of c.cutsOwnUltimate) {
      if (x.rule === null || !Number.isFinite(x.ends)) continue;
      const k = `${x.rule} ${x.operator}`;
      const frames = x.ends - x.ultimate;
      if ((longest.get(k)?.frames ?? -1) < frames) longest.set(k, { rule: x.rule, operator: x.operator, frames });
    }
  const out: { list: RuleList; rule: number; operator: string; seconds: number }[] = [];
  for (const { rule, operator, frames } of longest.values()) {
    const r = list.rules[rule];
    if (!r) continue;
    const base = Math.ceil(frames / FPS);
    for (const seconds of [base, base + 2]) {
      const since: PolicyCue = { since: { operator, cast: "ultimate", atLeast: seconds } };
      const parts = "all" in r.when ? r.when.all.filter((c) => !("since" in c && c.since.operator === operator && c.since.cast === "ultimate")) : [r.when];
      const rules = list.rules.map((x, i) => (i === rule ? { ...x, when: { all: [...parts, since] } } : x));
      out.push({ list: { ...list, rules }, rule, operator, seconds });
    }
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
  // all landed by frame 131, her combo can start from 155) is judged in checkRuleRun by its effect: a cut only where a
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
 * know, is judged by its end alone (checkRuleRun: a cut whenever the press ends it sooner). A teammate's kit reading it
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
