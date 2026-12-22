// Team SP, ultimate energy, cooldowns (and combo cooldown recovery rates), the enemy's stagger.

import { Attr } from "../attributes.ts";
import type { Build } from "../build.ts";
import { skillValue } from "../damage.ts";
import { applies, type HitContext } from "../effects.ts";
import type { KitSkill, SpKind } from "../model.ts";
import type { BattleEvent } from "../events.ts";
import { type EvalContext, test, type ValueExpr, valueKeys } from "../expr.ts";
import { activeAt, type ActiveBuff, type AttrFilters, buffAttr, reaches } from "../buffs.ts";
import { clampAttr, skillLevel } from "../stats.ts";
import { FPS } from "../units.ts";
import { type ReadySet, type TimelineContext, type TimelineState, windowBefore, withWindowEvent } from "./state.ts";
import { SP } from "./rules.ts";
import { attrTotal, enemyAttr, maxPoise, panelAt, skillCosts, skillGroup } from "./context.ts";
import { engineReading } from "../assumptions.ts";
import { EngineError } from "../errors.ts";

/** SP at a later frame, with regeneration (whole frames, no fractions lost): from the state's frame, after its pause, outside its stops. */
export function spAt(state: TimelineState, frame: number): number {
  // On raw time, through time stops and slow-downs (rules.ts SP). Engine assumption sp-regen `ticks`: the ticks after
  // the state's frame, up to `frame`, each spRegenRate × spTick / FPS.
  const max = spMax(state);
  if (state.spTick) return Math.min(max, state.sp + Math.max(0, regenTicks(state, frame) - regenTicks(state, state.frame)) * spPerTick(state, state.spTick));
  const rate = spRegenRate(state);
  const v = Math.min(max, state.sp + (Math.max(0, frame - Math.max(state.frame, state.spPausedUntil)) * rate) / FPS);
  // A level a whole number of regeneration steps from a whole one (every level, when grants are whole) is snapped to
  // the step's grid: then SP is the same however the frames were advanced, one by one or at once (2/15 a frame added
  // frame by frame rounds: 99.99999999999997 where 100 was due, a battle skill a frame late; the rule driver, 2026-11-16).
  const grid = spGrid(rate);
  if (grid === undefined) return v;
  const k = Math.round(v * grid);
  return Math.abs(v * grid - k) < 1e-7 ? k / grid : v;
}

/** The team's Max SP: the stage's (TimelineState.spStage), else the ordinary SP.max. */
export const spMax = (state: TimelineState): number => state.spStage?.max ?? SP.max;

/** SP regenerated a second: SP.perSecond, × the stage's regeneration scale (TimelineState.spStage: the Glaiver File's 0.5). */
export const spRegenRate = (state: TimelineState): number => SP.perSecond * (state.spStage?.regenScale ?? 1);

/**
 * Steps per SP of the grid regeneration moves on (rate / FPS a frame: 8/30 = 4/15, so fifteenths; the Glaiver File's
 * 4/30 too); undefined for a rate that isn't a whole number a second (no grid snapped to).
 */
function spGrid(rate: number): number | undefined {
  return Number.isInteger(rate) && rate > 0 ? FPS / gcd(rate, FPS) : undefined;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** SP a regeneration tick gives (engine assumption sp-regen `ticks`): the regeneration rate over `tick` frames. */
const spPerTick = (state: TimelineState, tick: number) => (spRegenRate(state) * tick) / FPS;

/** How many regeneration ticks (sp-regen `ticks`) come by `frame`: at spPausedUntil and every spTick frames after it. */
function regenTicks(state: TimelineState, frame: number): number {
  const tick = state.spTick as number;
  return frame < state.spPausedUntil ? 0 : Math.floor((frame - state.spPausedUntil) / tick) + 1;
}

/**
 * The first frame from `from` on by which the team's SP has regenerated to `level` (no spend or grant between), or
 * Infinity past the maximum: after the pause, linearly (sp-regen `pause`), or at the tick that reaches it (`ticks`).
 */
export function spReachedAt(state: TimelineState, from: number, level: number): number {
  const now = spAt(state, from);
  if (now >= level) return from;
  if (level > spMax(state)) return Infinity;
  if (!state.spTick) return Math.max(from, state.spPausedUntil) + Math.ceil(((level - now) * FPS) / spRegenRate(state));
  const need = regenTicks(state, from) + Math.ceil((level - now) / spPerTick(state, state.spTick) - 1e-9);
  return state.spPausedUntil + (need - 1) * state.spTick;
}

/**
 * A skill's SP cost at a frame: its table cost plus attribute 45
 * (AtbCostAddition, default 0) of the caster's panel and active buffs, at
 * least 0 (Zhuang Fangyi's free battle skill in Empyrean: −100).
 */
export function spCostAt(ctx: TimelineContext, st: TimelineState, operator: string, costs: { readonly paysSp: boolean; readonly spCost: number }, frame: number): number {
  return costs.paysSp ? spCostWith(costs, spCostExtraAt(ctx, st, operator, frame)) : 0;
}

/** Attribute 45 (AtbCostAddition) of an operator's panel and active buffs at a frame: what spCostAt adds to an SP cost. */
export function spCostExtraAt(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): number {
  const panel = panelAt(ctx, operator, frame);
  return attrTotal(ctx, panel, Attr.AtbCostAddition) + buffAttr(st.buffs, operator, frame, Attr.AtbCostAddition, panel.attrs[Attr.AtbCostAddition]);
}

/** spCostAt with its operator's spCostExtraAt given (one reading for all of an operator's skills: wake.ts). */
export function spCostWith(costs: { readonly paysSp: boolean; readonly spCost: number }, extra: number): number {
  if (!costs.paysSp) return 0;
  return extra === 0 ? costs.spCost : Math.max(0, costs.spCost + extra);
}

/** The attributes that set a combo cooldown's recovery rate (comboRate): a buff with one of them rebases running cooldowns. */
const RATE_ATTRS: readonly number[] = [Attr.ComboSkillCooldownRecoveryScalar, Attr.ComboSkillCooldownReduction];

/**
 * An operator's combo cooldown recovery rate at a frame (attribute 93,
 * ComboSkillCooldownRecoveryScalar, default 1, with its buffs), times
 * attribute 100's (ComboSkillCooldownReduction: Tower 25's stage layers, its
 * only user): a combo cooldown runs this many frames per frame.
 *
 * Each layer of attribute 100 multiplies the cooldown's length by 1 − its
 * value, so n layers run it at 1/0.96^n (round 95; 1 + 0.04n before). The
 * stage's text: "the entire team gains Combo Skill Cooldown Reduction +4%"
 * (连携技冷却缩减), word for word gear's term, whose "+15%" is ×0.85. The data
 * doesn't spell the factor out: the layer's modifier is in the multiplying
 * formula slot (8) as gear's is, but stores 0.04 where gear stores 0.85.
 * The logs: 1 + 0.04n leaves cooldowns that end after the next press at many
 * layers, ×0.96 fits best of the forms tried, but 1 + 0.05n to 0.06n aren't
 * ruled out; that a layer gained while a cooldown runs shortens its rest
 * (rebaseCooldowns) is only slightly preferred to layers counting at the cast
 * alone (docs/open-problems.md "Time gates" 4;
 * scripts/probes/timing/tower25-rate.ts).
 */
function comboRate(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, frame: number): number {
  const panel = panelAt(ctx, operator, frame);
  const total = (attr: number) => {
    const line = panel.attrs[attr];
    const base = attrTotal(ctx, panel, attr);
    return clampAttr(ctx.data, attr, base + buffAttr(buffs, operator, frame, attr, line ?? { base, add: 0, multiply: 1 }));
  };
  return total(Attr.ComboSkillCooldownRecoveryScalar) / comboLength(buffs, operator, frame);
}

/** What the running layers of attribute 100 leave of a combo cooldown's length: the product of 1 − value (comboRate). */
function comboLength(buffs: readonly ActiveBuff[], operator: string, frame: number): number {
  let length = 1;
  for (const b of buffs) {
    if (!b.attrs || b.cast !== undefined || b.consumedBy || !activeAt(b, frame) || !reaches(b, operator)) continue;
    for (const a of b.attrs) if (a.attr === Attr.ComboSkillCooldownReduction) length *= 1 - a.value;
  }
  return length;
}

/** The combo cooldown rate from a frame on, in constant pieces (by the rate buffs' starts and ends): each piece's first frame and rate. */
function rateSegments(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, from: number): { readonly start: number; readonly rate: number }[] {
  const points = new Set([from]);
  for (const b of buffs) {
    if (!b.attrs?.some((a) => RATE_ATTRS.includes(a.attr)) || !reaches(b, operator)) continue;
    for (const p of [b.appliedAt, b.expiresAt]) if (p > from && Number.isFinite(p)) points.add(p);
  }
  return [...points].sort((a, b) => a - b).map((start) => ({ start, rate: comboRate(ctx, buffs, operator, start) }));
}

/** Cooldown frames (at rate 1) a combo cooldown recovers over [from, to) under some buffs. */
export function rateProgress(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, from: number, to: number): number {
  const segs = rateSegments(ctx, buffs, operator, from);
  let sum = 0;
  segs.forEach((s, i) => {
    const end = Math.min(to, segs[i + 1]?.start ?? Infinity);
    if (end > s.start) sum += Math.max(0, s.rate) * (end - s.start);
  });
  return sum;
}

/**
 * When a combo cooldown with `remaining` frames (at rate 1) left at `from`
 * ends under some buffs (Infinity if it never does): exact, so a later
 * change of rate keeps the progress made (a fraction of a frame included);
 * the skill is ready from the first whole frame at or past it.
 */
export function rateReady(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, from: number, remaining: number): number {
  if (remaining <= 0) return from;
  let left = remaining;
  const segs = rateSegments(ctx, buffs, operator, from);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i] as { start: number; rate: number };
    const len = (segs[i + 1]?.start ?? Infinity) - s.start;
    if (s.rate > 0 && s.rate * len >= left - 1e-9) {
      const end = s.start + left / s.rate;
      return Math.abs(end - Math.round(end)) < 1e-9 ? Math.round(end) : end;
    }
    if (s.rate > 0) left -= s.rate * len;
  }
  return Infinity;
}

/** When a cooldown of `frames` started at `from` ends: then, or for a combo skill at its operator's recovery rate (comboRate) under the buffs as they are. */
export function cooldownEnd(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, skill: KitSkill, from: number, frames: number): number {
  return ctx.comboRates && skill.kind === "combo" ? rateReady(ctx, buffs, operator, from, frames) : from + frames;
}

/**
 * Combo cooldowns when the buffs that set their rate change at a frame
 * (attributes 93 and 100, RATE_ATTRS): each running one keeps the progress it made and runs the
 * rest at the new rates. The engine calls it wherever buffs change other
 * than by running out (the expiry was already counted).
 */
export function rebaseCooldowns(ctx: TimelineContext, before: TimelineState, after: TimelineState, frame: number): TimelineState {
  if (!ctx.comboRates || before.buffs === after.buffs) return after;
  // The rate buffs of each side, once (round 78: a JSON signature per operator per buff change was 12% of c77c's replay);
  // with the same ones on both sides (none included) no operator's rate changed.
  const wasAll = ratedBuffs(before.buffs);
  const nowAll = ratedBuffs(after.buffs);
  if (wasAll.length === nowAll.length && wasAll.every((b, i) => b === nowAll[i])) return after;
  let out = after;
  for (const m of ctx.scenario.team) {
    const op = m.operator;
    const was = wasAll.filter((b) => reaches(b, op));
    const now = nowAll.filter((b) => reaches(b, op));
    if (sameRated(was, now)) continue;
    let readyAt = out.readyAt;
    for (const s of ctx.kits.get(op)?.skills ?? []) {
      const r = after.readyAt[s.skillId];
      if (s.kind !== "combo" || r === undefined || r <= frame || !Number.isFinite(r)) continue;
      const next = rateReady(ctx, after.buffs, op, frame, rateProgress(ctx, before.buffs, op, frame, r));
      if (next !== r) readyAt = { ...readyAt, [s.skillId]: next };
    }
    if (readyAt === out.readyAt) continue;
    // What began or ended (TimelineState.readySets' `rate <buff id,…>`).
    const key = (b: ActiveBuff) => `${b.owner} ${b.id} ${b.appliedAt} ${b.expiresAt}`;
    const [wasKeys, nowKeys] = [new Set(was.map(key)), new Set(now.map(key))];
    const changed = [...now.filter((b) => !wasKeys.has(key(b))), ...was.filter((b) => !nowKeys.has(key(b)))];
    out = { ...out, ...readySettings(out, readyAt, op, frame, () => `rate ${[...new Set(changed.map((b) => b.id))].join(",")}`) };
  }
  return out;
}

const NO_BUFFS: readonly ActiveBuff[] = [];

/** The buffs that set a combo cooldown's rate (RATE_ATTRS), neither consumed by a cast nor consumable, in order. */
function ratedBuffs(buffs: readonly ActiveBuff[]): readonly ActiveBuff[] {
  const kept = ratedCache.get(buffs);
  if (kept) return kept;
  let out: ActiveBuff[] | null = null;
  for (const b of buffs) if (b.cast === undefined && !b.consumedBy && b.attrs?.some((a) => RATE_ATTRS.includes(a.attr))) (out ??= []).push(b);
  ratedCache.set(buffs, out ?? NO_BUFFS);
  return out ?? NO_BUFFS;
}

/** ratedBuffs per buff list: a state's list is never changed in place (a change is a new list), so nothing invalidates it; one call's `after` is often the next one's `before`. */
const ratedCache = new WeakMap<readonly ActiveBuff[], readonly ActiveBuff[]>();

/**
 * Whether two lists of rate buffs are the same as their owner, id, times and attributes, as JSON compares them (what
 * rebaseCooldowns compared until round 78: a non-finite time is JSON's `null`, so Infinity equals NaN).
 */
function sameRated(a: readonly ActiveBuff[], b: readonly ActiveBuff[]): boolean {
  if (a.length !== b.length) return false;
  const sameTime = (x: number, y: number) => x === y || (!Number.isFinite(x) && !Number.isFinite(y));
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i] as ActiveBuff, b[i] as ActiveBuff];
    if (x === y) continue;
    if (x.owner !== y.owner || x.id !== y.id || !sameTime(x.appliedAt, y.appliedAt) || !sameTime(x.expiresAt, y.expiresAt)) return false;
    if (x.attrs !== y.attrs && JSON.stringify(x.attrs) !== JSON.stringify(y.attrs)) return false;
  }
  return true;
}

/**
 * A new readyAt to spread into a state, with a TimelineState.readySets entry per skill whose ready frame differs from
 * `st`'s, set by `operator` at `frame` (`source`: ReadySet.source per skill).
 */
export function readySettings(st: Pick<TimelineState, "readyAt" | "readySets">, readyAt: TimelineState["readyAt"], operator: string, frame: number, source: (skillId: string) => string): Pick<TimelineState, "readyAt" | "readySets"> {
  if (readyAt === st.readyAt) return { readyAt };
  const sets: ReadySet[] = [];
  for (const [skillId, to] of Object.entries(readyAt)) {
    const from = st.readyAt[skillId];
    if (from !== to) sets.push({ frame, operator, skillId, ...(from !== undefined ? { from } : {}), to, source: source(skillId) });
  }
  return sets.length ? { readyAt, readySets: [...(st.readySets ?? []), ...sets] } : { readyAt };
}

/** Most ultimate energy an operator can hold: its kit's ultimate cost (the highest, if it has several). */
export function maxEnergy(ctx: TimelineContext, operator: string): number {
  let byOperator = maxEnergyCache.get(ctx);
  if (!byOperator) maxEnergyCache.set(ctx, (byOperator = new Map()));
  const kept = byOperator.get(operator);
  if (kept !== undefined) return kept;
  const kit = ctx.kits.get(operator);
  const costs = (kit?.skills ?? []).filter((s) => ctx.data.operators[operator]?.skillGroups[s.skillId] === "ultimate").map((s) => skillCosts(ctx, operator, s.skillId, 0).energyCost); // energy costs don't change with time
  const max = costs.length ? Math.max(...costs) : 0;
  byOperator.set(operator, max);
  return max;
}

/** maxEnergy per context and operator: a function of the context alone (round 57: the rule driver's cues read it at every frame). */
const maxEnergyCache = new WeakMap<TimelineContext, Map<string, number>>();

/** How an energy grant counts (SkillData ObtainCostAction flags). */
export interface EnergyGrantOptions {
  /** ignoreUspGainScalar: not scaled by Ultimate Gain Efficiency. */
  readonly ignoreEfficiency?: boolean;
  /** useUspRecoverTag: given even while the operator's energy gain is blocked. */
  readonly ignoreBlock?: boolean;
  /** Where it comes from, for the statistics TimelineState.energyGained and energyBlocked (default `kit`). */
  readonly source?: string;
}

/**
 * Whether an operator's energy gain is blocked at a frame (gainEnergy): an ultimate's block (TimelineState
 * energyBlockedUntil, `> frame`) or a buff of its own that `blocksEnergy` (Arcane's gloompurge_arcana).
 */
export function energyBlockedAt(st: Pick<TimelineState, "energyBlockedUntil" | "buffs">, operator: string, frame: number): boolean {
  return (st.energyBlockedUntil[operator] ?? -1) > frame || st.buffs.some((b) => b.blocksEnergy && b.owner === operator && activeAt(b, frame));
}

/**
 * Grant an operator ultimate energy: scaled by its Ultimate Gain Efficiency (unless ignoreEfficiency), capped at its
 * bar (the rest is TimelineState.energyOverflow), counted by source (energyGained). A grant while its gain is blocked
 * (energyBlockedAt, unless ignoreBlock) gives nothing and is counted, as it would have reached the bar, in
 * energyBlocked (round 44, the round-43-resources report point 1: a block that runs too long showed only as a gain
 * missing from a probe's sums).
 */
export function gainEnergy(ctx: TimelineContext, st: TimelineState, operator: string, amount: number, frame: number, opts: EnergyGrantOptions = {}): TimelineState {
  if (amount <= 0) return st;
  const blocked = !opts.ignoreBlock && energyBlockedAt(st, operator, frame);
  const panel = panelAt(ctx, operator, frame);
  const efficiency = opts.ignoreEfficiency ? 1 : attrTotal(ctx, panel, Attr.UltimateSpGainScalar) + buffAttr(st.buffs, operator, frame, Attr.UltimateSpGainScalar, panel.attrs[Attr.UltimateSpGainScalar]);
  const source = opts.source ?? "kit";
  if (blocked) {
    const was = st.energyBlocked[operator] ?? {};
    return { ...st, energyBlocked: { ...st.energyBlocked, [operator]: { ...was, [source]: (was[source] ?? 0) + amount * efficiency } } };
  }
  const now = st.energy[operator] ?? 0;
  const cap = maxEnergy(ctx, operator);
  const lost = now + amount * efficiency - cap;
  const own = st.energyGained[operator] ?? {};
  const next = { ...st, energy: { ...st.energy, [operator]: Math.min(cap, now + amount * efficiency) }, energyGained: { ...st.energyGained, [operator]: { ...own, [source]: (own[source] ?? 0) + amount * efficiency } } };
  return lost > 0 ? { ...next, energyOverflow: { ...st.energyOverflow, [operator]: (st.energyOverflow[operator] ?? 0) + lost } } : next;
}

/** The energyGained source of a revival's refill (reviveTeam), for the views. */
export const REVIVAL_SOURCE = "revival";

/**
 * A boss's revival (an enemy action `revival`: EnemyData.revival, round 45): every operator's ultimate energy to its
 * full bar, as at the start of a boss-rush fight (GameData.stageEnergy). The boss's life's end sends the level a signal
 * (the Si boss's `bossturn`); what the level does with it isn't in the export (its LevelScriptData has no energy action: packages/data levelScript.ts): the
 * logs show it (pending/zmdlogs-3f78ceb15bc3.json and 4a64e58e75ad.json, one team: all four press their ultimates
 * 9–16 s after the boss comes back, at 12–58% of the cost short of the gain since their previous presses). Counted as
 * a gain of source `revival`, past any block and unscaled: what the level gives isn't a skill's grant.
 */
export function reviveTeam(ctx: TimelineContext, st: TimelineState, frame: number): TimelineState {
  if (!ctx.enemy.revival) throw new EngineError(`${ctx.enemy.id} has no revival (EnemyData.revival): an enemy action \`revival\` needs one`);
  let out = st;
  for (const b of ctx.scenario.team) {
    const missing = maxEnergy(ctx, b.operator) - (out.energy[b.operator] ?? 0);
    if (missing > 0) out = gainEnergy(ctx, out, b.operator, missing, frame, { ignoreEfficiency: true, ignoreBlock: true, source: REVIVAL_SOURCE });
  }
  return out;
}

/** The source of a level's SP set (TimelineState.spSets) on a boss's revival (levelRevivalAnswer), for the views. */
export const REVIVAL_SP_SOURCE = "the level on the boss's revival";

/**
 * The fight's starting team SP: the stage's (TimelineScenario.stageSp start), else engine assumption sp-start (200, or
 * a full bar); drivers.ts initialState starts there (tests/stage-energy.test.ts holds the two together).
 */
export function spStart(ctx: TimelineContext): number {
  const stage = ctx.scenario.stageSp;
  const max = stage?.max ?? SP.max;
  return Math.min(max, stage?.start ?? (engineReading(ctx.scenario, "sp-start") === "full" ? max : SP.start));
}

/**
 * What a boss's revival's level script does to the team (EnemyData.revival.level, round 47: the Si boss's dung02_bdg007
 * on its cutscene's exit; none without one). ResetComboSkill (`comboReset`): every team member's combo skill as at the
 * fight's start: its cooldown over (readyAt the frame) and no combo window open (TimelineState.comboWindow; what last
 * ran each window's opener, comboTrigger, stays: no window is open for it to name). The action takes no argument, and
 * the logs can't tell a cooldown reset from none: in the nine development fights against the boss no combo cooldown is
 * running and no window open by its return (each stretch 19.9–33.4 s, longer than every cooldown of their teams).
 * SetAtbValue (`sp`): the team's SP set to the fight's start (spStart) or a value, its returned part gone, recorded in
 * TimelineState.spSets; regeneration goes on from it.
 */
export function levelRevivalAnswer(ctx: TimelineContext, st: TimelineState, frame: number): TimelineState {
  const level = ctx.enemy.revival?.level;
  if (!level) return st;
  let out = st;
  if (level.comboReset) {
    const operators = ctx.scenario.team.map((b) => b.operator);
    for (const op of operators) {
      let readyAt = out.readyAt;
      for (const s of ctx.kits.get(op)?.skills ?? []) {
        if (s.kind !== "combo") continue;
        const r = readyAt[s.skillId];
        if (r !== undefined && r > frame) readyAt = { ...readyAt, [s.skillId]: frame };
      }
      out = { ...out, ...readySettings(out, readyAt, op, frame, () => "revival") };
    }
    const teamWindow = (k: string) => operators.some((op) => k === op || k.startsWith(`${op}>`));
    for (const [k, w] of Object.entries(out.comboWindow)) if (teamWindow(k)) out = withWindowEvent(ctx, out, { frame, key: k, kind: "reset", ...windowBefore(w) });
    const comboWindow = Object.fromEntries(Object.entries(out.comboWindow).filter(([k]) => !teamWindow(k)));
    out = { ...out, comboWindow };
  }
  if (level.sp !== undefined) {
    const before = spAt(out, frame);
    const to = Math.min(spMax(out), level.sp === "start" ? spStart(ctx) : level.sp);
    out = { ...out, sp: to, spReturned: 0, frame: Math.max(out.frame, frame), spSets: [...(out.spSets ?? []), { frame, from: before, to, source: REVIVAL_SP_SOURCE }] };
  }
  return out;
}

/**
 * SP for the team: returned SP is spent first and gives no ultimate energy when spent; natural SP does, as regenerated
 * SP. A stage's grant scale (TimelineState.spStage: the Glaiver File's "All SP recovery … −50%") scales every grant,
 * its filtered scale (StageSp.filteredGain: Tower 21's) those of its kinds and the grant's `sourceType` (atbSourceType).
 */
export function gainSp(st: TimelineState, granted: number, frame: number, kind: SpKind, by?: SpSource, sourceType?: number): TimelineState {
  const f = st.spStage?.filteredGain;
  const filtered = f && sourceType !== undefined && f.kinds.includes(kind) && f.sourceTypes.includes(sourceType) ? f.scale : 1;
  const amount = granted * (st.spStage?.gainScale ?? 1) * filtered;
  if (amount <= 0) return st;
  const before = spAt(st, frame);
  const after = Math.min(spMax(st), before + amount);
  const lost = before + amount - after;
  // The statistic of where it came from (TimelineState.spGained), before the cap as energyGained.
  const gained = by ? { spGained: { ...st.spGained, [by.operator]: { ...st.spGained[by.operator], [by.source]: (st.spGained[by.operator]?.[by.source] ?? 0) + amount } } } : {};
  return { ...st, ...(lost > 0 ? { spOverflow: st.spOverflow + lost } : {}), ...gained, sp: after, spReturned: Math.min(after, st.spReturned + (kind === "returned" ? after - before : 0)), frame: Math.max(st.frame, frame) };
}

/**
 * Who and what an SP grant came from, for the statistic TimelineState.spGained: the operator and `hit <skillId> <hitId>`
 * (a landing's own SP: the skill's `atb` on its first hit, a kit hit's `sp`), `kit:<trigger>` (a kit trigger's `sp`
 * action) or `dodge` (a perfect dodge). Regeneration isn't a grant (spAt reads it from the clock).
 */
export interface SpSource {
  readonly operator: string;
  readonly source: string;
}

/**
 * What the data says of an SP grant (SkillData atbGainMethod and atbSourceType): the kind and the source type of the
 * first skill key its value reads that has one (talent keys aside: no skill file says); a kind the kit gives wins,
 * and without either the grant is returned SP.
 */
export function spGrantOf(ctx: TimelineContext, skillId: string, value: ValueExpr, given?: SpKind): { kind: SpKind; sourceType?: number } {
  let kind = given;
  let sourceType: number | undefined;
  for (const k of valueKeys(value, skillId, "skipTalents")) {
    const skill = ctx.data.skills[k.skill];
    kind ??= skill?.spKinds[k.key];
    sourceType ??= skill?.spSources[k.key];
  }
  return { kind: kind ?? "returned", ...(sourceType !== undefined ? { sourceType } : {}) };
}

/** SP a skill returns (its blackboard `atb` at the operator's level, after potentials). */
export function skillSpGain(ctx: TimelineContext, operator: string, skillId: string): number {
  const build = ctx.builds.get(operator) as Build;
  const panel = panelAt(ctx, operator, 0); // skill values: a food doesn't change them
  const skill = ctx.data.skills[skillId];
  const level = skill ? skillLevel(skill, build.skillLevels[skillGroup(ctx, operator, skillId)]) : undefined;
  if (level?.blackboard["atb"] === undefined && skill?.defaults["atb"] === undefined) return 0;
  return skillValue(ctx.data, panel, build, skillId, "atb");
}

export const isStaggered = (st: TimelineState, frame: number) => st.stagger.until !== null && st.stagger.until > frame;

/**
 * The enemy's Stagger bar back to full, and a Stagger over (an enemy action `recover`; the log check's replay where the
 * log's bar jumps back up). Its bar doesn't recover on its own: none of 29 logged fights shows it rise without a
 * Stagger's end or such a jump (2026-10-26, accuracy plan B1).
 */
export function refillPoise(ctx: TimelineContext, st: TimelineState): TimelineState {
  return { ...st, stagger: { poise: maxPoise(ctx), until: null, finisherUsed: false } };
}

/**
 * The enemy's stagger HP set to `poise` (within 0 and full): its state as a log shows it, which a replay follows (cli
 * replaysteps.ts loggedPoiseBars) as it pins landings to their logged frames. Not while Staggered, unless `endStagger`:
 * the log shows the enemy not Staggered then.
 */
export function setPoise(ctx: TimelineContext, st: TimelineState, poise: number, endStagger = false): TimelineState {
  if (st.stagger.until !== null && !endStagger) return st;
  return { ...st, stagger: { poise: Math.max(0, Math.min(maxPoise(ctx), poise)), until: null, finisherUsed: endStagger ? false : st.stagger.finisherUsed } };
}

/**
 * The enemy Staggered through `through` (a frame): a running Stagger lasts at least that long, else one begins now
 * (bar empty, its finisher unused), with no `staggered` event (nothing the timeline did broke the bar). The state a
 * log shows, which a replay follows (logs replaysteps.ts loggedStaggerSteps): the damage of the hits a log lists as
 * Staggered confirms the listing where the engine's own Stagger has ended (accuracy plan B1, 2026-11-17).
 */
export function holdStagger(st: TimelineState, frame: number, through: number): TimelineState {
  const running = isStaggered(st, frame);
  if (running && (st.stagger.until as number) >= through) return st;
  return { ...st, stagger: { poise: 0, until: through, finisherUsed: running ? st.stagger.finisherUsed : false } };
}

/** How long a Stagger lasts (frames): the enemy's attribute 21 × 31 seconds, plus the recovery the engine assumption `stagger-recovery` reads. */
export function staggerFrames(ctx: TimelineContext): number {
  const recovery = engineReading(ctx.scenario, "stagger-recovery") === "2s" ? 2 : 0;
  return Math.round((enemyAttr(ctx, Attr.PoiseRecTime) * enemyAttr(ctx, Attr.PoiseRecTimeScalar) + recovery) * FPS);
}

/** Whether a boss's break phase lasts at a frame (TimelineState.breakPhase: from an enemy action `breakPhase` to the first Stagger break after it). */
export function inBreakPhase(st: TimelineState, frame: number): boolean {
  return st.breakPhase?.some((p) => frame >= p.from && (p.until === undefined || frame < p.until)) ?? false;
}

/**
 * The Stagger-taken factor of a boss's break phase at a frame (EnemyData.breakPhases poiseDamageTaken, every phase's:
 * Hard 11's PoiseDamageTakenScalar +0.5, ×1.5), and outside it its calm state's (calmPoiseTaken: Hard 11's ×0.2, from
 * the fight's start to the phase and again from its Stagger break: Staggered, it takes none, and its recovery gives the
 * state back; round 74). 1 where the scenario enters no phase (no enemy action `breakPhase`: the log check's replay,
 * which follows the log's bars, and a fight that plays no phase), as stagerules.ts enrageCast reads the enrage (the
 * backlog-after-round-70 point 1: the simulation reaches the break the data gives).
 */
export function breakPhasePoise(ctx: TimelineContext, st: TimelineState, frame: number): number {
  const phases = ctx.enemy.breakPhases;
  if (!phases?.length || !(ctx.scenario.enemyActions ?? []).some((a) => a.kind === "breakPhase")) return 1;
  return inBreakPhase(st, frame) ? phases.reduce((f, p) => f * p.poiseDamageTaken, 1) : phases.reduce((f, p) => f * p.calmPoiseTaken, 1);
}

/**
 * Stagger damage to the enemy (docs/data-sources.md "Physical state"):
 * value × the attacker's attribute 26 × the enemy's 24. At 0 it's Staggered
 * for attribute 21 × 31 seconds, taking no more stagger, then its stagger
 * HP refills. Attribute 26 is the panel's plus what active buffs give
 * (KitBuffModifier attr 26): for a kit hit's landing (`landing`) those
 * whose filters hold for it (decorations, skill type, kind, element, `if`),
 * otherwise (Lift, Knock Down) only unfiltered ones.
 */
export function dealPoise(ctx: TimelineContext, st: TimelineState, operator: string, value: number, frame: number, landing?: { readonly hit: HitContext; readonly ec: EvalContext; readonly cast?: number }): { state: TimelineState; events: BattleEvent[] } {
  if (value <= 0 || isStaggered(st, frame)) return { state: st, events: [] };
  const panel = panelAt(ctx, operator, frame);
  const accepts = (f: AttrFilters) => {
    if (!landing) return false;
    const { elements, when, ...rest } = f;
    return (!elements || elements.includes(landing.hit.element)) && applies({ zone: "atk", value: 0, source: "", ...rest }, landing.hit) && (!when || (test(when, landing.ec) ?? false));
  };
  const scalar = clampAttr(ctx.data, Attr.PoiseDamageOutputScalar, attrTotal(ctx, panel, Attr.PoiseDamageOutputScalar) +
    buffAttr(st.buffs, operator, frame, Attr.PoiseDamageOutputScalar, undefined, { accepts, ...(landing?.cast !== undefined ? { cast: landing.cast } : {}) }));
  return takePoise(ctx, st, value * scalar, operator, frame);
}

/**
 * An enemy's interrupted weakness (an enemy action `interrupt`, round 74): a skill of its that opens a weakness
 * (SkillData SetWeaknessAction), which a hit of the team's interrupts, deals the enemy `poise` Stagger (its interrupted
 * buff's DamageAction: Hard 11's buff_eny_0090_wgabyss_interrupted_face_to_attacker, the skills' poise_damage 100; the
 * Rodin's buff_common_interrupted_face_to_attacker, 20), with no attacker scalar, through the enemy's own Stagger taken
 * (a break phase's too). Credited to the controlled operator (the hit that interrupted isn't known): its `staggered`
 * and `staggerNode` events name it. Nothing while Staggered.
 */
export function interruptPoise(ctx: TimelineContext, st: TimelineState, poise: number, frame: number): { state: TimelineState; events: BattleEvent[] } {
  if (poise <= 0 || isStaggered(st, frame)) return { state: st, events: [] };
  return takePoise(ctx, st, poise, st.controlled, frame);
}

/**
 * Stagger to the enemy after the attacker's scalar (dealPoise's attribute 26; none for interruptPoise): × the enemy's
 * attribute 24 and its break phase's factor, the bar's nodes passed and a break at 0.
 */
function takePoise(ctx: TimelineContext, st: TimelineState, value: number, operator: string, frame: number): { state: TimelineState; events: BattleEvent[] } {
  // A boss's break phase takes more Stagger (EnemyData.breakPhases poiseDamageTaken: Hard 11's ×1.5), where the
  // scenario enters it (breakPhasePoise above; the log check's replay never does).
  const dealt = value * enemyAttr(ctx, Attr.PoiseDamageTakenScalar) * breakPhasePoise(ctx, st, frame);
  // A stagger that has ended refilled the bar.
  const before = st.stagger.until !== null ? maxPoise(ctx) : st.stagger.poise;
  const poise = before - dealt;
  // Stagger Nodes (EnemyData poiseKnotPctList): the bar passing one, from above (once per cycle: the bar only falls until it refills).
  const max = maxPoise(ctx);
  const nodes: BattleEvent[] = ctx.enemy.staggerNodes
    .filter((n) => before > n * max && poise <= n * max)
    .map((node) => ({ type: "staggerNode", frame, operator, node }));
  // A contribution run's record of who dealt it (TimelineState.poiseDealt): at most what was left of the bar.
  if (ctx.attribution) st = { ...st, poiseDealt: [...(st.poiseDealt ?? []), { frame, operator, dealt: Math.min(dealt, Math.max(0, before)), ...(poise <= 0 ? { broke: true as const } : {}) }] };
  if (poise > 0) return { state: { ...st, stagger: { poise, until: null, finisherUsed: false } }, events: nodes };
  const until = frame + staggerFrames(ctx);
  // A boss's enraged shield ends at its Stagger break (EnemyData.enrage: stagerules.ts enrageModifiers reads it).
  const enrage = st.enrage ? { enrage: { ...st.enrage, breaks: [...st.enrage.breaks, frame] } } : {};
  // A boss's break phase ends at its Stagger break (EnemyData.breakPhases: stagerules.ts breakPhaseModifiers reads it).
  const breakPhase = st.breakPhase?.some((p) => p.until === undefined) ? { breakPhase: st.breakPhase.map((p) => (p.until === undefined ? { ...p, until: frame } : p)) } : {};
  return { state: { ...st, ...enrage, ...breakPhase, stagger: { poise: 0, until, finisherUsed: false } }, events: [...nodes, { type: "staggered", frame, operator }] };
}

/**
 * Cooldowns after a cast: the skill's own, and every member of its cooldown group on its own cooldown (`buffs`: for a
 * combo's recovery rate), from the frame the skill's castData starts them (SkillTiming.startCdFrame after the cast's
 * start; round 45).
 */
export function castCooldowns(ctx: TimelineContext, readyAt: TimelineState["readyAt"], operator: string, skill: KitSkill, cooldownFrames: number, castFrame: number, buffs: readonly ActiveBuff[]): TimelineState["readyAt"] {
  const frame = castFrame + (ctx.data.skills[skill.skillId]?.timing?.startCdFrame ?? 0);
  const out = { ...readyAt };
  if (cooldownFrames > 0) out[skill.skillId] = cooldownEnd(ctx, buffs, operator, skill, frame, cooldownFrames);
  if (skill.cooldownGroup && skill.cooldownGroupSets !== false) {
    for (const other of ctx.kits.get(operator)?.skills ?? []) {
      if (other.cooldownGroup !== skill.cooldownGroup || other.skillId === skill.skillId) continue;
      const cd = skillCosts(ctx, operator, other.skillId, castFrame).cooldownFrames;
      if (cd > 0) out[other.skillId] = Math.max(out[other.skillId] ?? 0, cooldownEnd(ctx, buffs, operator, other, frame, cd));
    }
  }
  return out;
}
