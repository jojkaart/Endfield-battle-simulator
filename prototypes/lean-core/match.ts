// The proof: the engine's run of a press schedule beside the lean core's, landing by landing (operator, hit, frame, crit,
// damage) and the end state (SP, energy, cooldowns, buffs and their layers, the enemy's statuses, Stagger, windows, the
// crit stream). Both land what falls on one frame in the same order, so the lists are compared index by index.
import { advance, hitAt, hitCount, init, type RotationAction, type TimelineContext, type TimelineState } from "@efsim/engine";
import { applyNow } from "../../packages/engine/src/timeline/drivers.ts";
import type { Core } from "./core.ts";
import { ELEMENTS, INF, PHYSICALS, STATUSES, type Model } from "./model.ts";

/** A press schedule as skill ids and frames: the lean core's input of stage 1. */
export interface Presses {
  readonly frame: Int32Array;
  readonly skill: Int32Array;
}

export function pressesOf(model: Model, rotation: readonly RotationAction[]): Presses {
  const op = new Map(model.names.ops.map((id, i) => [id, i]));
  const skill = rotation.map((a) => {
    const o = op.get(a.operator) as number;
    const from = model.i["opSkills0"]?.[o] as number;
    const s = model.names.skills.indexOf(a.skill, from);
    if (s < 0) throw new Error(`the lean core has no skill ${a.skill}`);
    return s;
  });
  return { frame: Int32Array.from(rotation.map((a) => a.at as number)), skill: Int32Array.from(skill) };
}

/** The engine playing a press schedule and nothing else: init, advance to each press, applyNow (no gate judged). */
export function engineReplay(ctx: TimelineContext, rotation: readonly RotationAction[]): TimelineState {
  let st = init(ctx);
  for (const a of rotation) st = applyNow(ctx, advance(ctx, st, a.at as number), a);
  return advance(ctx, st, ctx.scenario.durationFrames);
}

export function leanReplay(core: Core, seed: number, presses: Presses, end: number, attacks?: Parameters<Core["reset"]>[1]): void {
  core.reset(seed, attacks);
  for (let i = 0; i < presses.frame.length; i++) {
    core.advance(presses.frame[i] as number);
    core.cast(presses.skill[i] as number);
  }
  core.advance(end);
}

export interface MatchReport {
  readonly landings: number;
  readonly worst: number;
  readonly problems: readonly string[];
}

const near = (a: number, b: number, tolerance: number): boolean => a === b || Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

/** The engine's end state and landings against the core's; the first `most` differences in words. */
export function compare(st: TimelineState, core: Core, tolerance = 1e-6, most = 20): MatchReport {
  const m = core.model;
  const { names } = m;
  const problems: string[] = [];
  const say = (what: string) => problems.length < most && problems.push(what);
  let worst = 0;
  const n = Math.min(hitCount(st), core.hits());
  if (hitCount(st) !== core.hits()) say(`${hitCount(st)} landings in the engine, ${core.hits()} here`);
  const { log } = core;
  for (let i = 0; i < n && problems.length < most; i++) {
    const h = hitAt(st, i) as NonNullable<ReturnType<typeof hitAt>>;
    const id = log.hit[i] as number;
    const name = id < 0 ? undefined : names.hits[id];
    const op = names.ops[log.op[i] as number];
    const status = h.skillId.startsWith("reaction:");
    const same = h.operator === op && h.frame === log.frame[i] && (status ? id < 0 && (h.cast ?? -1) === -1 : name !== undefined && h.skillId === name.skillId && h.hitId === name.hitId && (h.cast ?? -1) === log.cast[i]);
    const exact = log.exact[i] as number;
    worst = Math.max(worst, Math.abs(exact / h.exact - 1));
    if (!same) say(`landing ${i}: engine ${h.frame} ${h.operator} ${h.skillId} ${h.hitId} cast ${h.cast}; here ${log.frame[i]} ${op} ${name ? `${name.skillId} ${name.hitId}` : `status ${id}`} cast ${log.cast[i]}`);
    else if (!near(exact, h.exact, tolerance)) say(`landing ${i} (${h.frame} ${h.operator} ${h.skillId} ${h.hitId}): ${h.exact} in the engine, ${exact} here (×${(exact / h.exact).toFixed(6)}) ${JSON.stringify(h.zones)}`);
    else if ((h.crit === true) !== (log.crit[i] === 1)) say(`landing ${i} (${h.frame} ${h.skillId}): crit ${h.crit} in the engine, ${log.crit[i]} here`);
    else if (!near(h.critSpread?.chance ?? 0, log.chance[i] as number, tolerance) || !near(h.critSpread?.low ?? 0, log.low[i] as number, tolerance)) say(`landing ${i} (${h.frame} ${h.skillId}): the crit spread differs`);
  }
  const v = core.view();
  const number = (what: string, a: number, b: number) => near(a, b, tolerance) || say(`${what}: ${a} in the engine, ${b} here`);
  const words = (what: string, a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b) || say(`${what}: ${JSON.stringify(a)} in the engine, ${JSON.stringify(b)} here`);
  number("SP", st.sp, v.sp);
  number("returned SP", st.spReturned, v.spReturned);
  names.ops.forEach((op, i) => number(`${op}'s energy`, st.energy[op] ?? 0, v.energy[i] as number));
  for (const r of v.ready) number(`${names.skills[r.skill]}'s ready frame`, st.readyAt[names.skills[r.skill] as string] ?? 0, r.at);
  number("Stagger bar", st.stagger.poise, v.poise);
  number("Stagger's end", st.stagger.until ?? -1, v.staggerUntil);
  words("infliction", st.enemy.infliction && [st.enemy.infliction.element, st.enemy.infliction.stacks, st.enemy.infliction.expiresAt], v.infliction && [ELEMENTS[v.infliction.element], v.infliction.stacks, v.infliction.end]);
  words("Vulnerable", st.enemy.vulnerable && [st.enemy.vulnerable.stacks, st.enemy.vulnerable.expiresAt], v.vulnerable && [v.vulnerable.stacks, v.vulnerable.end]);
  words("reactions", st.enemy.statuses.map((x) => [x.status, x.level, x.expiresAt, x.nextTickAt ?? INF]).sort(), v.statuses.map((x) => [STATUSES[x.status], x.level, x.end, x.tick]).sort());
  words("physical statuses", st.enemy.physical.map((x) => [x.status, x.expiresAt]).sort(), v.physical.map((x) => [PHYSICALS[x.status], x.end]).sort());
  const end = (x: number) => (Number.isFinite(x) ? x : INF);
  const mine = v.buffs.map((b) => `${names.buffs[b.def]?.owner} ${names.buffs[b.def]?.id} ${b.applied}–${b.end} cast ${b.cast} tick ${b.tick} recorded ${b.recorded.toPrecision(9)}`).sort();
  const theirs = st.buffs.map((b) => `${b.owner} ${b.id} ${b.appliedAt}–${end(b.expiresAt)} cast ${b.cast ?? -1} tick ${b.nextTick ?? INF} recorded ${(b.records?.total ?? 0).toPrecision(9)}`).sort();
  for (const x of theirs) if (!mine.includes(x)) say(`a buff of the engine's alone: ${x}`);
  for (const x of mine) if (!theirs.includes(x)) say(`a buff of the core's alone: ${x}`);
  const keys = (k: number) => (k < names.ops.length ? (names.ops[k] as string) : ((s) => `${names.ops[m.i["skOp"]?.[s] as number]}>${names.skills[s]}`)(m.i["ownWindowSkill"]?.[k - names.ops.length] as number));
  words("combo windows", Object.entries(st.comboWindow).map(([k, w]) => [k, w.from, end(w.until), w.count]).sort(), v.windows.map((w) => [keys(w.key), w.from, w.until, w.count]).sort());
  words("running skills", names.ops.map((op) => (st.acting[op] ? [st.acting[op]?.skill, st.acting[op]?.frame] : null)), v.acting.map((a) => (a.skill < 0 ? null : [names.skills[a.skill], a.frame])));
  number("scheduled items", st.scheduled.length, v.scheduled);
  if (st.rng["crit"] !== undefined) number("the crit stream", st.rng["crit"], v.rng);
  number("casts", st.casts.length, core.casts());
  return { landings: n, worst, problems };
}
