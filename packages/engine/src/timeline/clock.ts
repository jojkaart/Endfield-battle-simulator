// Slow-downs and the clocks they stop (docs/design/timeline.md "Time"): the world's, the enemy's and each operator's.

import type { SkillTiming } from "../model.ts";
import type { SkillType } from "../attributes.ts";
import type { ActiveBuff } from "../buffs.ts";
import { heldFrames } from "../events.ts";
import { rampElapsed, type EnemyStatus, type HeldFreeze } from "../status.ts";
import type { Acting, ChainStep, Scheduled, TimelineContext, TimelineState } from "./state.ts";
import { everyTarget, targetEnemy, withTarget } from "./targets.ts";
import { rebaseCooldowns } from "./resources.ts";
import { ofCast, onOperator, shiftClock } from "./schedule.ts";
import { engineReading, readingOf } from "../assumptions.ts";
import { COMBO_CURVE, curveScales } from "./curves.ts";

/** How many frames an ultimate keeps every other from starting: its cinematic's, or its stop's where the timing names none; 0 for any other skill. */
export function showLength(timing: SkillTiming): number {
  if (timing.specification !== 5) return 0;
  return timing.showFrames ?? Math.max(0, ...timing.slowdowns.map((x) => x.from + x.scales.length));
}

/**
 * A skill's global slow-downs (docs/design/timeline.md "Time"): the world (enemy
 * statuses and timers, every buff, combo windows, SP regen, energy blocks)
 * and every operator but the caster (its hits on the way, its current
 * action) lose the frames the slow-down takes; cooldowns run on. What the
 * caster has thrown before an ultimate (KitHit.thrown) isn't the caster: the
 * ultimate's stop holds it, a combo's slow-down doesn't. Where
 * slow-downs overlap the lowest scale counts, so each loses only what the
 * new one adds. An ultimate's time stop doesn't hold an operator whose own
 * ultimate's time stop covers that frame. In a simulation that is a stop's
 * last frames after its cinematic (showLength); in a replayed fight also the
 * ultimates the placement leaves over each other (engine assumption
 * ultimate-in-stop; e82d45c46040, whose Si's slashes land at her kit's
 * frames under Arcane's stop, is the open case against it). The stops'
 * ignoreTargets name the "dazhao" group. Modelled as shifting
 * everything after the slow-down's start by the lost frames: exact for a
 * stop, and for a partial slow-down after it ends.
 */
export function slowDown(ctx: TimelineContext, st: TimelineState, caster: string, timing: SkillTiming, frame: number, kind?: SkillType): TimelineState {
  // Engine assumption combo-operator-hold: a combo's slow-down holds each operator it holds this many frames more (their own clocks, not the world's).
  const hold = kind === "combo" ? comboOperatorHold(ctx) : { frames: 0, episode: false };
  let s: TimelineState = { ...st, slowdowns: st.slowdowns.filter((x) => x.start + x.scales.length > frame) };
  const ultimate = timing.specification === 5;
  const burstStops = engineReading(ctx.scenario, "burst-stops");
  // Its resets end the running slow-downs of their priority (others' and, below, its own) where they come.
  const reading = engineReading(ctx.scenario, "combo-reset");
  const resets = reading !== "none" ? (timing.resets ?? []).map((r) => ({ frame: frame + r.at, priority: r.priority })) : [];
  for (const r of resets) s = resetSlowdowns(ctx, s, r);
  // An earlier cast's resets still to come (`reaches`) end its slow-downs of their priority there too: a teammate's
  // combo pressed inside Arcane's first 9 frames runs only to her frame 9 (btl_upload_9555de54bb3d at 31.73 s: Xaihi's
  // 27-frame slow-down 7 frames after Arcane's start; her Imprisonment burst comes 1.46 s after her cast, as with no
  // teammate's combo, 81.53 s: 1.48 s; a held world puts it later), as the log tools' stop lists cut it (withResets).
  const pending = reading === "reaches" ? (s.resets ?? []).filter((r) => r.frame > frame) : [];
  if (reading === "reaches") s = { ...s, resets: [...pending, ...resets.filter((r) => r.frame > frame).map((r) => ({ ...r, by: caster }))] };
  // Engine assumption combo-operator-hold's curve readings: the operators a combo holds follow another curve than the world.
  const opCurve = kind === "combo" ? comboOperatorCurve(ctx) : undefined;
  // Engine assumption combo-overlap: a combo's slow-down doesn't hold an operator whose own combo's slow-down runs as it
  // starts (combos pressed together run on their casters' own clocks).
  const combo = kind === "combo";
  const overlapReading = combo ? engineReading(ctx.scenario, "combo-overlap") : "lowest";
  const overlap = overlapReading === "own";
  // `own-stop`: only the frames her own combo slow-down still covers are hers (as an ultimate's stop: ownStop).
  const overlapStop = overlapReading === "own-stop";
  const inOwnCombo = (who: string | null, f: number) => who !== null && s.slowdowns.some((x) => x.combo && x.exempt === who && f >= x.start && f < x.start + x.scales.length);
  const spares = ownSlowdownSpares(ctx);
  const own = timing.slowdowns
    .map((d) => {
      const whole = { start: frame + d.from, scales: d.scales, ...(d.priority !== undefined ? { priority: d.priority } : {}) };
      const cut = cutAtResets([whole], [...pending, ...resets])[0] as typeof whole;
      // The caster of a pending reset that cuts it isn't held by it: her frame 9 comes when it ends (the reset's frame).
      const by = cut.scales.length < whole.scales.length ? pending.find((r) => r.priority === cut.priority && r.frame === cut.start + cut.scales.length)?.by : undefined;
      const opScales = opCurve && d.curve === COMBO_CURVE ? curveScales(opCurve, d.scales.length).slice(0, cut.scales.length) : undefined;
      return { ...cut, ...(by !== undefined ? { spares: by } : {}), ...(opScales ? { opScales } : {}) };
    })
    .filter((d) => d.scales.length > 0);
  for (const d of own) {
    const start = d.start;
    const scaleAt = (who: string | null, f: number) => {
      let m = 1;
      for (const x of s.slowdowns) if (x.exempt !== who && f >= x.start && f < x.start + x.scales.length) m = Math.min(m, x.scales[f - x.start] as number);
      return m;
    };
    // Frames of its own ultimate's time stop, which another's stop or slow-down doesn't take from it (9a8097fcf351: Si's
    // combo slow-down from 1034 inside Rossi's stop, 992 to 1049, held her ultimate's crit buff, due at its frame 58, to
    // 1066, while the log has her stabs from 1055 crit at ×2.9 with it). The own-stop rule, which the log placement's
    // heldStart and inTurnStart don't take (they walk a start back through every other stop): packages/logs logcasts.ts
    // heldStart's `own` (its doc names the disagreement; tests/placement-cases.test.ts "the own-stop rule" pins both).
    const ownStop = (who: string | null, f: number) => who !== null && s.slowdowns.some((x) => x.ultimate && x.exempt === who && f >= x.start && f < x.start + x.scales.length);
    // The frames it takes from one, and the first it takes: an operator its own ultimate's stop still covers is held only
    // from that stop's end, so what's due right then comes on time (dbaee23b801d: Liino's Cosmovoice at her ultimate's
    // frame 77, the end of its stop, with Xaihi's ultimate stop from 7606 ms running on: at 8258 ms, as logged).
    const sparedBy = (who: string | null) => who === caster || who === d.spares || (overlap && inOwnCombo(who, start));
    const lost = (who: string | null, thrown = false): { n: number; from: number } => {
      if (sparedBy(who) && !thrown) return { n: 0, from: start };
      let sum = 0;
      let from: number | null = null;
      const scales = who !== null && d.opScales ? d.opScales : d.scales;
      scales.forEach((v, k) => {
        const held = ownStop(who, start + k) || (overlapStop && inOwnCombo(who, start + k)) ? 0 : Math.max(0, scaleAt(who, start + k) - v);
        if (held > 0 && from === null) from = start + k;
        sum += held;
      });
      return { n: Math.round(sum), from: from ?? start };
    };
    const world = lost(null).n;
    // Per episode: a slow-down that starts inside another (pressed together) adds no extra hold of its own.
    const extra = comboExtraHold(hold, scaleAt(null, start) < 1);
    const by = new Map(ctx.scenario.team.map((b) => [b.operator, lost(b.operator)]));
    const thrown = ultimate ? lost(caster, true) : null;
    const spared = ctx.scenario.team.map((b) => b.operator).filter((op) => op !== caster && sparedBy(op));
    // Engine assumption own-slowdown: a slow-down (not a time stop) doesn't hold the buffs on the operator it spares.
    const spare = !ultimate && spares ? caster : undefined;
    s = { ...shiftWorld(s, start, world, spare), slowdowns: [...s.slowdowns, { start, scales: d.scales, exempt: caster, ...(ultimate ? { ultimate: true as const } : {}), ...(combo ? { combo: true as const } : {}), ...(d.priority !== undefined ? { priority: d.priority } : {}), casts: st.casts.length, ...(spared.length > 0 ? { spares: spared } : {}) }] };
    // The Arts Bursts on their way: held as their operators' clocks are, or by ultimates' stops only (engine
    // assumption burst-stops), their caster's own included under `all` and `ultimates`.
    const bursts = burstStops !== "ultimates" || ultimate;
    for (const [op, l] of by) s = shiftOperator(s, op, l.from, l.n > 0 ? l.n + extra : 0, bursts ? undefined : notBurst);
    if (ultimate && burstStops !== "others") s = { ...s, scheduled: shiftClock(s.scheduled, (c, x) => onOperator(c, caster) && x.kind === "burst", start, world) };
    if (thrown) {
      const cast = st.casts.findLastIndex((c) => c.operator === caster);
      s = { ...s, scheduled: shiftClock(s.scheduled, (c, x) => onOperator(c, caster) && c.thrown === true && x.cast?.index !== cast && (x.launchAt ?? start) <= start, thrown.from, thrown.n) };
    }
  }
  // Cooldowns run on through it, while the buffs on the world's clock (a recovery rate's among them) last longer.
  return rebaseCooldowns(ctx, st, s, frame);
}

/** The frames a Stagger break holds every clock (engine assumption break-hold: "none" or "<n>f"; 0 for none). */
export function breakHoldFrames(assume: Readonly<Record<string, string>> | undefined): number {
  const m = /^(\d+)f/.exec(readingOf(assume, "break-hold"));
  return m ? Number(m[1]) : 0;
}

/**
 * The hold at a Stagger break (engine assumption break-hold; docs/open-problems.md "The hold at a Stagger break"): the
 * hit that empties the bar stops every clock, the world's (the enemy's statuses and ticks, every buff, combo windows)
 * and every operator's, the breaker's too, for breakHoldFrames frames (14 by default; the data's damage units carry
 * enablePoiseBreakTimeDilation, true on all 1514, with no length: the length is the logs'). Not inside an ultimate's
 * time stop (4d60 56.29 s, 9a80 34.94 s: hits 0.08–0.23 s after the break, as without one), unless the reading says so
 * (`<n>f-all`). As a slow-down at scale 0 that holds no one less (no caster), the lowest scale counting where it
 * overlaps another; cooldowns run on. `placed`: a replay's hold placed from its log (a break the log stamped inside its
 * hold: packages/logs holds.ts breakHoldStarts), held at `frame` whatever TimelineScenario.loggedBreaks says.
 */
export function breakHold(ctx: TimelineContext, st: TimelineState, frame: number, placed = false): TimelineState {
  const n = breakHoldFrames(ctx.scenario.options.assume);
  if (n <= 0) return st;
  const all = engineReading(ctx.scenario, "break-hold").endsWith("-all");
  if (!all && st.slowdowns.some((x) => x.ultimate && frame >= x.start && frame < x.start + x.scales.length)) return st;
  // A replay holds only at the breaks its log shows (TimelineScenario.loggedBreaks).
  const logged = ctx.scenario.loggedBreaks;
  if (!placed && logged && !logged.some((f) => Math.abs(f - frame) <= LOGGED_BREAK_FRAMES)) return st;
  // Engine assumption break-hold-combo: a break inside another running slow-down (a combo's, another break's hold).
  const running = st.slowdowns.filter((x) => frame >= x.start && frame < x.start + x.scales.length && (x.scales[frame - x.start] as number) < 1);
  const combine = running.length > 0 ? engineReading(ctx.scenario, "break-hold-combo") : "lowest";
  if (combine === "none") return st;
  if (combine === "added") return addedHold(ctx, st, frame, n);
  const timing: SkillTiming = { durationFrames: 0, exclusiveFrames: 0, windows: [], channels: [], specification: 0, keepsChain: true, slowdowns: [{ from: 0, scales: new Array<number>(n).fill(0) }], jumps: [], ends: [] };
  return slowDown(ctx, st, BREAK_HOLDER, timing, frame);
}

/**
 * A break's hold on top of the slow-downs running at `frame` (engine assumption break-hold-combo `added`): the world and
 * every operator lose its `n` frames whatever holds them, and the running slow-downs pause through it, their rest
 * starting `n` frames later (what they still take was shifted when each began, so it moves with everything else).
 */
function addedHold(ctx: TimelineContext, st: TimelineState, frame: number, n: number): TimelineState {
  const slowdowns = st.slowdowns.flatMap((x) => {
    if (!(frame > x.start && frame < x.start + x.scales.length)) return [x.start >= frame ? { ...x, start: x.start + n } : x];
    const k = frame - x.start;
    return [
      { ...x, scales: x.scales.slice(0, k) },
      { ...x, start: frame + n, scales: x.scales.slice(k) },
    ];
  });
  let s: TimelineState = { ...shiftWorld(st, frame, n), slowdowns: [...slowdowns, { start: frame, scales: new Array<number>(n).fill(0), exempt: BREAK_HOLDER, casts: st.casts.length }] };
  for (const b of ctx.scenario.team) s = shiftOperator(s, b.operator, frame, n);
  return rebaseCooldowns(ctx, st, s, frame);
}

/** The caster of a break's hold (breakHold): no operator, so it holds every one. */
const BREAK_HOLDER = "stagger-break";

/**
 * A whole-game pause the log's clock runs through (a replay's, from its fixture's `pauses`: packages/logs replayrun.ts):
 * every clock stops for `frames` frames from `frame`, the world's (buffs, the enemy's statuses and ticks, combo windows)
 * and every operator's (her hits on their way, delayed actions: 2ca3fd1b7041's Kay's ultimate hits 0.58–0.75 s apart in
 * four logs, 4.46 s there). As a break's hold: a slow-down at scale 0 with no caster; cooldowns run on (a replay's casts
 * are the log's). Simulations make none.
 */
export function pauseHold(ctx: TimelineContext, st: TimelineState, frame: number, frames: number): TimelineState {
  if (frames <= 0) return st;
  const timing: SkillTiming = { durationFrames: 0, exclusiveFrames: 0, windows: [], channels: [], specification: 0, keepsChain: true, slowdowns: [{ from: 0, scales: new Array<number>(frames).fill(0) }], jumps: [], ends: [] };
  return slowDown(ctx, st, PAUSE_HOLDER, timing, frame);
}

/** The caster of a pause's hold (pauseHold): no operator, so it holds every one. */
const PAUSE_HOLDER = "pause";

/** How far (frames) a replay's break may be from a logged one and hold (TimelineScenario.loggedBreaks): a batch of the log's ms apart. */
export const LOGGED_BREAK_FRAMES = 4;

/**
 * The frames a combo's slow-down holds each operator it holds beyond its own scales (engine assumption
 * combo-operator-hold: "none", "<n>f" at every combo, or "<n>f-episode": only at a slow-down that starts while no
 * other runs, once per run of overlapping slow-downs) and whether it is per episode.
 */
function comboOperatorHold(ctx: TimelineContext): { readonly frames: number; readonly episode: boolean } {
  return comboOperatorHoldOf(engineReading(ctx.scenario, "combo-operator-hold"));
}

/** combo-operator-hold's frames reading parsed (comboOperatorHold): the timeline's and the log placement's (operatorHeldStops). */
export function comboOperatorHoldOf(reading: string | undefined): { readonly frames: number; readonly episode: boolean } {
  const m = /^(\d+)f(-episode)?$/.exec(reading ?? "");
  return m ? { frames: Number(m[1]), episode: m[2] !== undefined } : { frames: 0, episode: false };
}

/**
 * The extra frames a combo's slow-down holds an operator it holds at all (engine assumption combo-operator-hold), the
 * rule shared by the timeline (slowDown) and the log placement (operatorHeldStops; round 36 of the friction rounds, the
 * round-38-slow-downs report point 2: the placement read only the scales, so a hold reading's variant moved the
 * replay's clocks and left the casts it would move where they were): `hold.frames`, none per episode for a slow-down
 * that starts inside another (`startsInside`: combos pressed together hold as one).
 */
export function comboExtraHold(hold: { readonly frames: number; readonly episode: boolean }, startsInside: boolean): number {
  return hold.episode && startsInside ? 0 : hold.frames;
}

/**
 * Other operators' slow-downs as they hold an operator, for the log placement's held starts (logcasts.ts heldStart, by
 * way of castStart and newCastStart): under combo-operator-hold a combo's (`combo`) by the operators' own curve where
 * it is the combo curve (`curve`), and comboExtraHold's frames at scale 0 from its first held frame, as the timeline
 * shifts a held operator's clock (slowDown). The stops unchanged (the same array) under `none`, the default.
 */
export function operatorHeldStops<S extends { readonly start: number; readonly scales: readonly number[] }>(stops: readonly S[], reading: string | undefined, isCombo: (s: S) => boolean, curve: (s: S) => string | undefined): readonly S[] {
  const hold = comboOperatorHoldOf(reading);
  const opCurve = comboOperatorCurveOf(reading);
  if (hold.frames === 0 && !opCurve) return stops;
  return stops.map((s) => {
    if (!isCombo(s)) return s;
    const scales = opCurve && curve(s) === COMBO_CURVE ? curveScales(opCurve, s.scales.length) : [...s.scales];
    const inside = stops.some((o) => o !== s && s.start >= o.start && s.start < o.start + o.scales.length && (o.scales[s.start - o.start] ?? 1) < 1);
    const extra = comboExtraHold(hold, inside);
    const first = scales.findIndex((x) => x < 1);
    if (extra > 0 && first >= 0) scales.splice(first, 0, ...Array.from({ length: extra }, () => 0));
    return { ...s, scales };
  });
}

/**
 * The curve a combo's slow-down holds the operators by under engine assumption combo-operator-hold's curve readings
 * (`plateau-0.6`: 0.01 to 60% of its duration, then a linear ramp to 1 at 93%; the world keeps combo-curve's), else
 * undefined (the world's curve).
 */
function comboOperatorCurve(ctx: TimelineContext): ((t: number) => number) | undefined {
  return comboOperatorCurveOf(engineReading(ctx.scenario, "combo-operator-hold"));
}

/** combo-operator-hold's curve readings parsed (comboOperatorCurve): the timeline's and the log placement's. */
export function comboOperatorCurveOf(r: string | undefined): ((t: number) => number) | undefined {
  const m = /^plateau-(0\.\d+)(?:-(0\.\d+))?$/.exec(r ?? "");
  if (!m) return r === "flat" ? () => 0.01 : undefined;
  const until = Number(m[1]);
  const end = m[2] !== undefined ? Number(m[2]) : 0.93;
  return (t) => (t <= until ? 0.01 : t >= end ? 1 : 0.01 + ((t - until) / (end - until)) * 0.99);
}

/**
 * A skill's slow-downs along a path (the log check's stop lists, logcasts.ts skillStops; the timeline schedules those
 * after the start with the cast's hits: state.ts PendingStop):
 * the jumps taken (`from` → `to`, skill frames) and the timing's own ends (InterruptCurSkillAction) and casts of the
 * operator's next skill (recasts: Purrchena's shielded combo casts its loop at 250, so its 210 path never reaches the
 * frame-270 slow-down). One in a skipped segment or after the first end the path reaches never starts, and one after a
 * jump starts that much sooner. Rossi's
 * sequence 2 (combo_3) holds the world again at its frame 212, the start of the path its frame-0 jump takes when the
 * timing isn't perfect; the perfect path ends at 211.
 */
export function pathSlowdowns(timing: SkillTiming, jumps: readonly { readonly from: number; readonly to: number }[]): SkillTiming["slowdowns"] {
  const ends = [...timing.ends, ...(timing.recasts ?? [])];
  if (jumps.length === 0 && ends.length === 0) return timing.slowdowns;
  const skips: { from: number; to: number }[] = [];
  for (const j of [...jumps].sort((a, b) => a.from - b.from)) if (!skips.some((k) => j.from > k.from && j.from < k.to)) skips.push({ from: j.from, to: j.to });
  const skipped = (x: number) => skips.some((k) => x > k.from && x < k.to);
  const end = Math.min(Infinity, ...ends.filter((e) => !skipped(e)));
  return timing.slowdowns
    .filter((d) => !skipped(d.from) && d.from < end)
    .map((d) => ({ ...d, from: d.from - skips.filter((k) => k.to <= d.from).reduce((t, k) => t + (k.to - k.from), 0) }));
}

/**
 * Slow-downs after resets (SkillTiming.resets): a reset at `frame` ends every slow-down of its priority that started
 * before it and runs past it. The game keeps one dilation per priority, the latest taking the place of the one running
 * (a reset is a dilation at scale 1; under the lowest-scale rule it would do nothing): Arcane's combo resets the combo
 * priority at its frame 9, so its own 0.6 s slow-down holds the world only those 9 frames, and a teammate's combo
 * slow-down running then ends with it (btl_upload_3f78ceb15bc3's opener: Gilberta's combo, then Si's and Arcane's;
 * Corrosion's ramp, applied at 1.33 s before them, reads a step ahead of the lowest-scale rule's at 3.06–3.18 s, the
 * replay holding 0.93 s where the steps allow 0.73 s; with the reset 0.72 s). Engine assumption combo-reset.
 */
export function cutAtResets<T extends { readonly start: number; readonly scales: readonly number[]; readonly priority?: number }>(stops: readonly T[], resets: readonly { readonly frame: number; readonly priority: number }[]): T[] {
  if (resets.length === 0) return [...stops];
  return stops.map((s) => {
    const at = resets.filter((r) => r.priority === s.priority && r.frame > s.start && r.frame < s.start + s.scales.length).reduce((m, r) => Math.min(m, r.frame), Infinity);
    return Number.isFinite(at) ? { ...s, scales: s.scales.slice(0, at - s.start) } : s;
  });
}

/**
 * What the slow-downs still take from a frame on, of the world's clock (`who` null) or an operator's: what each adds to
 * those before it, none in the operator's own ultimate's stop. `cast`: the cast that what they hold belongs to (its
 * index in the cast list), -1 for none: as if every slow-down held it.
 */
export function stillToTake(stops: TimelineState["slowdowns"], who: string | null, cast: number, from: number): number {
  let sum = 0;
  const last = stops.reduce((t, x) => Math.max(t, x.start + x.scales.length), from);
  for (let f = from; f < last; f++) {
    if (who !== null && stops.some((x) => x.ultimate && x.exempt === who && f >= x.start && f < x.start + x.scales.length)) continue;
    let m = 1;
    for (const x of stops) {
      if (x.exempt === who || f < x.start || f >= x.start + x.scales.length) continue;
      const v = Math.min(m, x.scales[f - x.start] as number);
      if (cast < x.casts && !(who !== null && x.spares?.includes(who))) sum += m - v;
      m = v;
    }
  }
  return sum;
}

/**
 * The running slow-downs of a reset's priority end at its frame (cutAtResets): what they would still have taken from
 * the world's clock and each operator's after it comes back (everything there happens that much sooner), as slowDown
 * counts it: what each one added to those before it, none in its own ultimate's stop. Only what a slow-down held gets
 * its time back: not an operator it spared, nor a skill pressed inside it. Until round 97 Arcane's own combo inside a
 * teammate's came up to 26 frames early (her touch a frame after her reset); the logs have it no sooner after her cast
 * event than her other combos' (37 inside a teammate's, 203 not: scripts/probes/timing/reset-touch.ts). What was made
 * inside it and belongs to no cast gets the time back too: right for a buff, a status and a burst, which were held by its
 * rest as they were made (heldFromNow, operatorClockDue); a combo window, an infliction and a trigger's own hit weren't,
 * so a reset brings their ends or landings up to its rest too soon (known, small: a combo's whole slow-down takes at most 18 frames).
 */
function resetSlowdowns(ctx: TimelineContext, st: TimelineState, reset: { readonly frame: number; readonly priority: number }): TimelineState {
  const cut = cutAtResets(st.slowdowns, [reset]);
  if (cut.every((x, i) => x.scales.length === (st.slowdowns[i] as (typeof st.slowdowns)[number]).scales.length)) return st;
  const R = reset.frame;
  const back = (who: string | null, cast = -1) => Math.round(stillToTake(st.slowdowns, who, cast, R) - stillToTake(cut, who, cast, R));
  let s: TimelineState = { ...shiftWorld(st, R, -back(null)), slowdowns: cut };
  // A reset cuts combo slow-downs, which hold no Arts Burst under burst-stops `ultimates`.
  const bursts = engineReading(ctx.scenario, "burst-stops") !== "ultimates" || cut.some((x, i) => x.ultimate && x.scales.length !== (st.slowdowns[i] as (typeof st.slowdowns)[number]).scales.length);
  for (const { operator } of ctx.scenario.team) {
    const current = st.acting[operator]?.cast ?? st.casts.findLastIndex((c) => c.operator === operator);
    // A burst waited out the slow-downs it was made in (operatorClockDue); a teammate's next attack goes with its current one.
    const castOf = (x: Scheduled) => (x.kind === "burst" ? -1 : x.kind === "auto" ? current : (x.cast?.index ?? -1));
    s = shiftOperator(s, operator, R, -back(operator, current), (x) => castOf(x) === current && (bursts || notBurst(x)));
    const others = new Set(st.scheduled.filter((x) => onOperator(x.clock, operator)).map(castOf));
    others.delete(current);
    for (const cast of others) s = { ...s, scheduled: shiftClock(s.scheduled, (c, x) => onOperator(c, operator) && castOf(x) === cast && (bursts || notBurst(x)), R, -back(operator, cast)) };
  }
  return s;
}

/**
 * A frame after `start` moved `n` frames (n < 0: sooner, but not to `start` or before): the one mapping of an event time
 * under a slow-down or its reset (an expiry, a tick, a window's or freeze's end, a scheduled item), which every shift
 * function below uses. A reference a reading subtracts from is not an event and takes no floor: Corrosion's appliedAt
 * (shiftEnemy), read inside a stop only through rampElapsed, never as `frame - appliedAt` (btl_upload_4d60e7fe92c2 at
 * 73.65 s); a buff's appliedAt is its identity and never moves. Round 8 looked for other anchor readings in the engine
 * (`frame - x.appliedAt` and the like): there are none; an operator's running action moves whole (shiftOperator).
 */
function moved(start: number, n: number): (f: number) => number {
  return (f) => (f > start ? (n >= 0 ? f + n : Math.max(start + 1, f + n)) : f);
}

/**
 * The world's clock held `frames` frames from `frame` by nothing a cast places (shiftWorld: the enemy's timers, every
 * buff, combo windows, energy blocks, the triggers' cooldowns on the world's clock); the operators' clocks, skill
 * cooldowns and SP run on. The log check's replay places
 * the fight's hidden holds with it (engine assumption hidden-holds, reading `placed`: packages/logs holds.ts), where
 * the operators' timing is the log's own: holding their clocks too moved kit-timed landings off the log's (2026-11-23:
 * btl_upload_bdf223db8e49 lost Typhoeus's Nature burst at 13.14 s to one frame of hold at 12.27 s; the scoreboard's
 * verified mean |damage error| 1.9 → 3.2%, world only 1.9%). A simulation places its dodges itself (advance.ts enemyAct).
 */
export function holdWorld(st: TimelineState, frame: number, frames: number): TimelineState {
  return frames <= 0 ? st : shiftWorld(st, frame, frames);
}

/**
 * The world's frames the time stops and slow-downs running at `frame` still take from it (the lowest scale where they
 * overlap, as slowDown counts them): what a buff created at `frame` is held by, as the buffs already running were when
 * each began (engine assumption `buff-in-stop`, reading `held`; actions.ts addBuff). 0 outside every stop.
 */
export function heldFromNow(st: TimelineState, frame: number, ultimatesOnly = false, spare?: string): number {
  // `spare`: an operator whose own slow-downs (not its time stops) don't hold the buff (own-slowdown: spareOf).
  const holding = st.slowdowns.filter((x) => (!ultimatesOnly || x.ultimate) && (spare === undefined || x.ultimate || x.exempt !== spare));
  const running = holding.filter((x) => x.start + x.scales.length > frame && x.start <= frame);
  if (running.length === 0) return 0;
  const last = Math.max(...running.map((x) => x.start + x.scales.length));
  let held = 0;
  for (let f = frame; f < last; f++) {
    let m = 1;
    for (const x of holding) if (f >= x.start && f < x.start + x.scales.length) m = Math.min(m, x.scales[f - x.start] as number);
    held += 1 - m;
  }
  return Math.round(held);
}

/**
 * Whether a slow-down spares the buffs already on the operator it doesn't hold (engine assumption own-slowdown, reading
 * `spares`; the default `created` spares only a self buff she creates inside it: spareOf). A time stop (an ultimate's)
 * holds every buff, its caster's too. Rossi's Moment of Blazing Shadow crit buff (no log lists it; its end read from her
 * crit hits' damage, 32 windows in 13 logs: scripts/probes/rossi/combo-crit-holds.ts), created at her combo's frame 0:
 * held by the rest of that combo's slow-down, 6 windows end before the replay's expiry with no hidden hold at all (2fd9
 * 29.18, 489c 99.90, 99fb 31.93, d572 92.30 and 146.40 s, 1b17 72.09 s); not held by it, none (8f32 85.30 s, off by 8 s,
 * is a refresh the replay makes and the game didn't); without her ultimate's stop too, every window with one asks 2–6 s
 * of hidden hold. The listed buffs' runs agree a little better with `created` than with either other reading (the hold
 * placement over the development logs: 355 bounds dropped against 357 and 359), so her later slow-downs still hold it.
 */
export function ownSlowdownSpares(ctx: Pick<TimelineContext, "scenario">): boolean {
  return engineReading(ctx.scenario, "own-slowdown") === "spares";
}

/** A buff only `operator` holds: its own (target self). A team buff is one instance for every holder, on the world's clock. */
function onlyOn(b: ActiveBuff, operator: string): boolean {
  return b.target === "self" && b.owner === operator;
}

/** The operator whose own slow-downs don't hold buff `b` as it is created (heldFromNow's `spare`): its owner for a self buff, unless own-slowdown is `holds`. */
export function spareOf(ctx: Pick<TimelineContext, "scenario">, b: ActiveBuff): string | undefined {
  return b.target === "self" && engineReading(ctx.scenario, "own-slowdown") !== "holds" ? b.owner : undefined;
}

/**
 * The enemy after an application at `frame`: the reaction statuses it created then (not one it left as it was) held by
 * the rest of the time stops and slow-downs running (heldFromNow), as a buff created then is (engine assumption
 * `status-in-stop`, default `held`; `runs`: as they are).
 */
export function holdNewStatuses(ctx: TimelineContext, st: TimelineState, before: EnemyStatus, after: EnemyStatus, frame: number): EnemyStatus {
  if (engineReading(ctx.scenario, "status-in-stop") !== "held") return after;
  const n = heldFromNow(st, frame);
  if (n <= 0) return after;
  // Its ramp (Corrosion's appliedAt) too; a Combustion keeps its appliedAt, by which its snapshot is retaken.
  const kept = (x: EnemyStatus["statuses"][number]) => before.statuses.some((y) => y.status === x.status && y.appliedAt === x.appliedAt && y.expiresAt === x.expiresAt && y.level === x.level);
  const statuses = after.statuses.map((x) => (x.appliedAt === frame && !kept(x) ? { ...x, ...(x.status === "corrosion" ? { appliedAt: x.appliedAt + n } : {}), expiresAt: x.expiresAt + n, ...(x.nextTickAt !== undefined ? { nextTickAt: x.nextTickAt + n } : {}) } : x));
  return { ...after, statuses };
}

/**
 * When an operator's clock, from `from`, has run `delay` frames: through the slow-downs already under way or to come
 * that hold it (TimelineState.slowdowns, all but its own; slowDown shifted what was scheduled when each began, not what
 * comes later). An Arts Burst runs on its operator's clock: it waits out the rest of another's time stop or slow-down
 * (dbaee23b801d: Arcane's touch at 8501 ms inside Xaihi's ultimate stop, then Typhoeus's combo; her Nature burst logged
 * at 10341 ms, at 9.9 s 1 s after the touch); its own operator's combo slow-down doesn't (0eef2474a26f: her Cryo
 * burst 1 s after her touch, which comes after her combo's reset at its frame 9), but her own ultimate's stop does
 * (engine assumption burst-stops, reading `all`: b7b3762d5da8, her touch at 4.95 s, her ultimate's stop 5.60–7.17 s,
 * the burst logged at 10.34 s after Tangtang's stop too).
 */
export function operatorClockDue(st: TimelineState, operator: string, from: number, delay: number, holds: (x: TimelineState["slowdowns"][number]) => boolean = (x) => x.exempt !== operator): number {
  // `holds`: which slow-downs hold it (default: every one but the operator's own; burstHolds for an Arts Burst).
  const holding = st.slowdowns.filter(holds);
  const last = holding.reduce((m, x) => Math.max(m, x.start + x.scales.length), from);
  if (last <= from) return from + delay;
  let f = from;
  let run = 0;
  for (; run < delay && f < last; f++) {
    let rate = 1;
    for (const x of holding) if (f >= x.start && f < x.start + x.scales.length) rate = Math.min(rate, x.scales[f - x.start] as number);
    run += rate;
  }
  return f + Math.max(0, Math.round(delay - run));
}

/**
 * Whether the enemy's control-immune (in game 1.6 the tag 188749032, whose check skips a control status's freeze;
 * in 1.7 no tag check, the dilation `countAsControlled` instead: Tangtang's OLDEN STARE, Si's Immobilization; the
 * freezing operator's own debuffs on it are still held: freezeEnemy). No table says which enemies are immune (1.6's
 * tag is in Tangtang's and Si's buff files only, no enemy's; packages/data/src/enemyFacts.ts): the scenario's target says, or else
 * the enemy's `controlImmune` (set from the logs per enemy: packages/data/src/enemyFacts.ts). Every other enemy
 * freezes, bosses too (in-game test 104, the owner 2026-11-16: most bosses do; until then every Boss was taken as
 * immune). Rhodagn's five logs with a freezer check the same either way. The engine assumption `control-immunity`
 * (packages/engine/src/assumptions.ts) switches the rule: listed (this, the default), bosses, none, all.
 */
export function controlImmune(ctx: TimelineContext): boolean {
  if (ctx.scenario.target.controlImmune !== undefined) return ctx.scenario.target.controlImmune;
  const enemy = ctx.data.enemies[ctx.scenario.target.enemy];
  switch (engineReading(ctx.scenario, "control-immunity")) {
    case "bosses":
      return enemy?.rank === 2;
    case "none":
      return false;
    case "all":
      return true;
    default:
      return enemy?.controlImmune === true;
  }
}

/**
 * The enemy's own clock after `start` (its statuses, inflictions, Vulnerable, physical and control statuses, its
 * stagger, its actions, the end of a freeze: TimelineState.enemyFrozenUntil) runs `n` frames later. Not the debuffs
 * on it (enemy-target buffs): shiftDebuffs. With several targets' statuses (TimelineState.targets), every target's
 * (the world's clock holds them all), or the current one's alone with `others` false (a freeze: a control on the
 * target hit).
 */
export function shiftEnemy(st: TimelineState, start: number, n: number, others = true): TimelineState {
  if (n === 0) return st;
  const later = moved(start, n);
  return {
    ...st,
    enemy: shiftedStatuses(st.enemy, start, n),
    ...(st.targets && others ? { targets: { ...st.targets, others: Object.fromEntries(Object.entries(st.targets.others).map(([k, e]) => [k, shiftedStatuses(e, start, n)])) } } : {}),
    stagger: st.stagger.until !== null ? { ...st.stagger, until: later(st.stagger.until) } : st.stagger,
    // A freeze running at `start` ends that much later (a freeze that overlaps it then counts what it adds: runTriggers).
    enemyFrozenUntil: later(st.enemyFrozenUntil),
    scheduled: shiftClock(st.scheduled, (c) => c === "enemy", start, n),
  };
}

/** A target's statuses after `start` running `n` frames later (shiftEnemy). */
function shiftedStatuses(e: EnemyStatus, start: number, n: number): EnemyStatus {
  const later = moved(start, n);
  return {
    vulnerable: e.vulnerable ? { ...e.vulnerable, expiresAt: later(e.vulnerable.expiresAt) } : null,
    physical: e.physical.map((x) => ({ ...x, expiresAt: later(x.expiresAt) })),
    controls: e.controls.map((x) => ({ ...x, expiresAt: later(x.expiresAt), ...(x.freeze ? { freeze: { ...x.freeze, until: later(x.freeze.until), timers: x.freeze.timers.map((t) => ({ ...t, at: later(t.at) })) } } : {}) })),
    infliction: e.infliction ? { ...e.infliction, expiresAt: later(e.infliction.expiresAt) } : null,
    statuses: e.statuses.map((x) => ({
      ...x,
      expiresAt: later(x.expiresAt),
      ...(x.nextTickAt !== undefined ? { nextTickAt: later(x.nextTickAt) } : {}),
      // Its ramp (Corrosion) doesn't advance while time stands still: it resumes n frames later, and stands at what it
      // had reached until then (ActiveStatus.rampHeld; moving appliedAt alone set it back by the stop at its start:
      // btl_upload_4d60e7fe92c2 at 73.65 s, Arcane's hit inside Zhuang Fangyi's ultimate stop read a level-4 Corrosion
      // 2.6 s younger than the log's). A stop still running has put appliedAt past `start` (the ramp's reference, not an
      // event): another that begins meanwhile holds the ramp too, as it does the end, one timer in the data
      // (status-in-stop), and a reset (resetSlowdowns: n < 0) brings it back.
      ...(x.expiresAt > start
        ? { appliedAt: x.appliedAt + n, ...(x.status === "corrosion" ? { rampHeld: { until: Math.max(start + n, x.rampHeld && x.rampHeld.until > start ? x.rampHeld.until + n : 0), elapsed: rampElapsed(x, start) } } : {}) }
        : {}),
    })),
  };
}

/**
 * The enemy after a freeze held its clock (shiftEnemy from `before`), with Corrosion's ramp as it was: a freeze holds
 * the ramp's end, not its steps (engine assumption freeze-ramp, reading `runs`: freezeEnemy). The log's
 * ramp steps run on across Si's Immobilization (f978430a083a 57.6 s: at most 0.51 s held of its 1.5 s, a7a7a40c97ed
 * 18.1 s 0.68 s) and Tangtang's stare (791020039384 47.8 s: about 0.7 s of 4 s), where the replay held the ramp the
 * freeze's whole length and read Ardelia's and Arcane's hits a step behind (scripts/probes/corrosion/freezeramp.ts).
 */
export function rampRunsOn(before: TimelineState, after: TimelineState): TimelineState {
  return eachTarget(before, after, (was, now) => {
    if (!was.statuses.some((x) => x.status === "corrosion")) return now;
    const statuses = now.statuses.map((x, i) => {
      const y = was.statuses[i];
      if (x.status !== "corrosion" || !y || y.status !== "corrosion") return x;
      const { rampHeld: _, ...rest } = x;
      return { ...rest, appliedAt: y.appliedAt, ...(y.rampHeld ? { rampHeld: y.rampHeld } : {}) };
    });
    return { ...now, statuses };
  });
}

/**
 * `after` with each target's statuses (the current one's and, with several targets' statuses, every other's:
 * TimelineState.targets) given by `f` from that target's in `before` and in `after`: a freeze's run-on (rampRunsOn,
 * statusesRunOn) on every target it held (shiftEnemy: the current one's, or every one's), a target it didn't hold
 * unchanged by it (f of two equal statuses). With one enemy, the enemy's.
 */
function eachTarget(before: TimelineState, after: TimelineState, f: (before: EnemyStatus, after: EnemyStatus) => EnemyStatus): TimelineState {
  const was = (id: number | undefined) => (id === undefined || !before.targets ? before.enemy : targetEnemy(before, id));
  const enemy = f(was(after.targets?.current), after.enemy);
  if (!after.targets) return enemy === after.enemy ? after : { ...after, enemy };
  const others = Object.fromEntries(Object.entries(after.targets.others).map(([k, e]) => [k, f(was(Number(k)), e)]));
  return { ...after, enemy, targets: { ...after.targets, others } };
}

/**
 * The enemy after a freeze held its clock (shiftEnemy from `before`), with its Arts reaction statuses (Corrosion,
 * Combustion, Electrification, Solidification: the game's SpellAbnormal buffs) as they were: the freeze holds neither
 * their ends nor their timers (engine assumption freeze-ramp, reading `statuses`: freezeEnemy). Corrosion's
 * ramp runs on (rampRunsOn's logs), and so does its end: zmdlogs-489c0be3e162's Corrosion from 13.13 s, listed to
 * 48.81 s, gone by 49.22 s, where Si's Immobilization at 43.6 s held the replay's to 49.47 s; the Vulnerable run, the
 * ramp's steps, Rossi's bleed and the Combustion ticks there agree on about 1 s of hidden hold, which the held end left
 * no room for. Combustion's ticks run on: f978430a083a's at 57.80 and 58.80 s, across Si's Immobilization at 57.6 s,
 * land on their 1 s period. The operators' debuffs on the enemy stay held (shiftDebuffs).
 */
export function statusesRunOn(before: TimelineState, after: TimelineState): TimelineState {
  return eachTarget(before, after, (was, now) => (now.statuses === was.statuses ? now : { ...now, statuses: was.statuses }));
}

/**
 * The debuffs on the enemy (enemy-target buffs) after `start`, all or only `owner`'s, end `n` frames later (a freeze:
 * not those that run through one, KitBuff.runsThroughFreeze). Every buff has an owner (the operator whose kit, weapon
 * or gear set applied it: buffs.ts ActiveBuff.owner), so none is left undecided.
 */
export function shiftDebuffs(st: TimelineState, start: number, n: number, owner?: string): TimelineState {
  if (n <= 0) return st;
  return { ...st, buffs: st.buffs.map((b) => (b.target === "enemy" && !b.runsThroughFreeze && (owner === undefined || b.owner === owner) ? shiftBuff(b, start, n) : b)) };
}

/**
 * A control status that freezes the enemy (StatusEvent `control` with `freezes`, `frames` long from `frame`) stops its
 * clock and every debuff on it (overlapping freezes count once). A control-immune enemy (controlImmune: listed per
 * enemy from the logs) isn't frozen, but the freezing operator's own debuffs on it are still held (overlapping freezes
 * of theirs count once). Frozen enemies: everyone's debuffs held fits the logs, b6aa15281db4 (Si's freeze ~37.8 s holds
 * Xaihi's cryo_fragility: Si 89 plain, 77 with only hers held), 489c0be3e162 (Arcane's will_burst ~45.5 s: Arcane 132
 * plain, 123 without), 791020039384 (Tangtang's stare: damage error −8.9%, −11.7% without). Immune ones: only the
 * freezer's own, 4a64e58e75ad (eny_0134: Si's freeze holding Arcane's will_atk too halves Arcane's plain matches 64 →
 * 32, Si 37 → 25), c3c735dbb022 (Chiliarch: holding Ardelia's Arts Susceptibility, Ardelia 139 → 122 plain), while
 * Si's Artful Intent ends fit only with hers held (c3c7 0 / −4 / −15 ms against 0 / 971 / 949 unheld; 0c14fb3ce77d 1 /
 * 5 against 834 / 39; abfd4b7478ec, Rhodagn, now frozen whole: −318 / +7 / −174 against 1318 / 393 / 1174).
 * The control keeps what its freeze held (EnemyControl.freeze), so an early end gives it back (endControl).
 */
export function freezeEnemy(ctx: TimelineContext, st: TimelineState, e: { readonly frame: number; readonly operator: string; readonly status: string; readonly frames: number }): TimelineState {
  const end = e.frame + e.frames;
  if (!controlImmune(ctx)) {
    const lost = Math.max(0, end - Math.max(e.frame, st.enemyFrozenUntil));
    const out: TimelineState = { ...holdEnemy(ctx, st, e.frame, lost), enemyFrozenUntil: Math.max(st.enemyFrozenUntil, end) };
    return withHeld(st, out, e, { from: e.frame, until: out.enemyFrozenUntil, timers: heldTimers(st, out) });
  }
  const by = e.operator;
  const lost = Math.max(0, end - Math.max(e.frame, st.enemyFrozenBy[by] ?? 0));
  const out = { ...shiftDebuffs(st, e.frame, lost, by), enemyFrozenBy: { ...st.enemyFrozenBy, [by]: Math.max(st.enemyFrozenBy[by] ?? 0, end) } };
  return withHeld(st, out, e, { from: e.frame, until: out.enemyFrozenBy[by] as number, owner: by, timers: [] });
}

/**
 * A hit-stop (TriggerAction timeDilation): a TimeDilationAction on one entity's own time, `scales` per frame from
 * `frame`: what comes after it by the frames it has taken when that frame of the clock is reached (heldFrames), all of
 * them once it's over. `operator`: the owner's running action, what it may press next and what that cast
 * still has to do (shiftOperator); not what is out already, a projectile or an entity running on its own time (launched
 * by then: Tangtang's spouts, out at frame 11 of her battle skill, tick on time through its stops at 27 to 36; a
 * detached hit without a launch is taken to come out later: Mimino's barrage), nor the buffs on it (round 89: Rossi's
 * Wolven Blood ends on time across her combo's hit-stops, 489c 77.72 s, 1b17 113.99 s) but those that end with the cast,
 * whose end is the action's (as a jump moves them: casting.ts takeJump). The operator casts nothing until it ends
 * (Acting.stoppedUntil). `target`: the enemy's own clock
 * and the debuffs on it, as a freeze holds them (the current target's; engine assumptions `freeze-ramp` and
 * `stagger-freeze` alike), what a freeze running then already holds counted once; not a control, so a control-immune
 * enemy is held too (Typhoeus's burst comes 8 frames later on every enemy). The world's clock runs on: her Barrage
 * Array keeps its phase through her 5th arrow's (round 33, scripts/probes/typhoeus/fifth-shot-hitstop.ts).
 */
export function dilateClocks(ctx: TimelineContext, st: TimelineState, operator: string, frame: number, d: { readonly scales: readonly number[]; readonly operator: boolean; readonly target: boolean }): TimelineState {
  const held = (from: number) => heldFrames(d.scales.slice(Math.max(0, from - frame)));
  let out = st;
  const cur = st.acting[operator];
  if (d.operator && cur) {
    const n = held(frame);
    out = shiftOperator(out, operator, frame, n, (x) => ofCast(x, operator, cur.cast) && (x.launchAt ?? Infinity) > frame, (after) => heldFrames(d.scales, after));
    const later = moved(frame, n);
    // The end of a stop it was in already, moved with the rest: a shorter one inside it doesn't let the operator go.
    const running = out.acting[operator] as Acting;
    out = {
      ...out,
      buffs: out.buffs.map((b) =>
        b.owner === operator && b.endsWithCast !== undefined && b.endsWithCast === cur.cast && b.expiresAt > frame ? { ...b, expiresAt: later(b.expiresAt), skipped: (b.skipped ?? 0) - n }
        : b.whileCasting?.operator === operator && b.cast === cur.cast ? { ...b, whileCasting: { ...b.whileCasting, until: later(b.whileCasting.until) } }
        : b),
      acting: { ...out.acting, [operator]: { ...running, stoppedUntil: Math.max(running.stoppedUntil ?? 0, frame + d.scales.length) } },
    };
  }
  if (d.target) {
    // From a running freeze's end (lowest scale: the freeze holds those frames already).
    const from = controlImmune(ctx) ? frame : Math.max(frame, out.enemyFrozenUntil);
    out = holdEnemy(ctx, out, from, held(from));
  }
  return out;
}

/** The current target's own clock and the debuffs on it held `n` frames from `frame` (freezeEnemy, dilateClocks). */
function holdEnemy(ctx: TimelineContext, st: TimelineState, frame: number, n: number): TimelineState {
  if (n <= 0) return st;
  const frozen = shiftEnemy(st, frame, n, false);
  const ramp = engineReading(ctx.scenario, "freeze-ramp");
  const after = ramp === "held" ? frozen : ramp === "runs" ? rampRunsOn(st, frozen) : statusesRunOn(st, frozen);
  const out = shiftDebuffs(after, frame, n);
  // The engine assumption `stagger-freeze` (test 110): whether the freeze holds a running Stagger's end too.
  return engineReading(ctx.scenario, "stagger-freeze") === "runs" ? { ...out, stagger: st.stagger } : out;
}

/** The enemy's own timers (the current target's, and the Stagger's end) a freeze moved from `before` to `after`. */
function heldTimers(before: TimelineState, after: TimelineState): HeldFreeze["timers"] {
  const was = before.enemy;
  const now = after.enemy;
  const out: { what: string; at: number; ramp?: true }[] = [];
  const note = (what: string, a: number | undefined, b: number | undefined, ramp = false) => {
    if (a !== undefined && b !== undefined && b !== a) out.push({ what, at: b, ...(ramp ? { ramp: true as const } : {}) });
  };
  note("vulnerable", was.vulnerable?.expiresAt, now.vulnerable?.expiresAt);
  note("infliction", was.infliction?.expiresAt, now.infliction?.expiresAt);
  for (const x of now.physical) note(`physical:${x.status}`, was.physical.find((y) => y.status === x.status)?.expiresAt, x.expiresAt);
  for (const x of now.statuses) {
    const y = was.statuses.find((z) => z.status === x.status);
    note(`status:${x.status}`, y?.expiresAt, x.expiresAt, y !== undefined && y.appliedAt !== x.appliedAt);
  }
  for (const x of now.controls) note(`control:${x.status}`, was.controls.find((y) => y.status === x.status)?.expiresAt, x.expiresAt);
  note("stagger", before.stagger.until ?? undefined, after.stagger.until ?? undefined);
  return out;
}

/** `after` with what the freeze held recorded on its control (the current target's, applied at its frame). */
function withHeld(before: TimelineState, after: TimelineState, e: { readonly frame: number; readonly status: string }, held: HeldFreeze): TimelineState {
  if (held.until <= e.frame) return after;
  // The freeze's own control isn't held by it (its end is the freeze's), nor an earlier record on it.
  const own = before.enemy.controls.find((x) => x.status === e.status && x.appliedAt === e.frame);
  if (!own) return after;
  const timers = held.timers.filter((t) => t.what !== `control:${e.status}`);
  const controls = after.enemy.controls.map((x) => (x.status === e.status && x.appliedAt === e.frame ? { ...x, expiresAt: own.expiresAt, freeze: { ...held, timers } } : x));
  return { ...after, enemy: { ...after.enemy, controls } };
}

/**
 * The enemy's control status `status` ends at `frame`, before its time (TriggerAction endControl: an aura's
 * actionWhenExitAura finishing its debuff when its entity jumps past the aura, Tangtang's OLDEN STARE at a dive). If it
 * froze the enemy, the time its freeze still had to hold is given back from then: what it held (HeldFreeze; the
 * timers since refreshed and the debuffs applied since weren't held) runs that much sooner, as if the freeze had been
 * that long; another freeze running past it keeps its own hold. A control not on the enemy (ran out): nothing.
 */
export function endControl(st: TimelineState, status: string, frame: number): TimelineState {
  const ids = st.targets ? [st.targets.current, ...Object.keys(st.targets.others).map(Number)] : [undefined];
  for (const id of ids) {
    const enemy = id === undefined ? st.enemy : targetEnemy(st, id);
    const c = enemy.controls.find((x) => x.status === status && x.expiresAt > frame);
    if (!c) continue;
    const ended = { ...enemy, controls: enemy.controls.filter((x) => x !== c) };
    const onIt = (s: TimelineState, f: (e: EnemyStatus) => EnemyStatus): TimelineState => withTarget(s, id, (t) => ({ ...t, enemy: f(t.enemy) }));
    const out = onIt(st, () => ended);
    return c.freeze ? giveBack(out, c.freeze, frame, onIt) : out;
  }
  return st;
}

/** The rest of a freeze's hold (HeldFreeze) given back at `frame` (endControl). */
function giveBack(st: TimelineState, held: HeldFreeze, frame: number, onIt: (s: TimelineState, f: (e: EnemyStatus) => EnemyStatus) => TimelineState): TimelineState {
  // Another freeze still running (its control's record) holds on to its own end.
  const others = everyTarget(st).flatMap((t) => t.enemy.controls).filter((x) => x.freeze && x.freeze.owner === held.owner && x.freeze.until > frame);
  const from = Math.max(frame, ...others.map((x) => (x.freeze as HeldFreeze).until));
  const frozenUntil = held.owner === undefined ? st.enemyFrozenUntil : (st.enemyFrozenBy[held.owner] ?? 0);
  const g = Math.min(held.until, frozenUntil) - from;
  if (g <= 0) return st;
  const sooner = moved(from, -g);
  const timer = (what: string, at: number | undefined) => at !== undefined && held.timers.some((t) => t.what === what && t.at === at);
  let out = held.owner === undefined
    ? onIt(st, (e) => ({
        ...e,
        vulnerable: e.vulnerable && timer("vulnerable", e.vulnerable.expiresAt) ? { ...e.vulnerable, expiresAt: sooner(e.vulnerable.expiresAt) } : e.vulnerable,
        infliction: e.infliction && timer("infliction", e.infliction.expiresAt) ? { ...e.infliction, expiresAt: sooner(e.infliction.expiresAt) } : e.infliction,
        physical: e.physical.map((x) => (timer(`physical:${x.status}`, x.expiresAt) ? { ...x, expiresAt: sooner(x.expiresAt) } : x)),
        controls: e.controls.map((x) => (timer(`control:${x.status}`, x.expiresAt) ? { ...x, expiresAt: sooner(x.expiresAt) } : x)),
        statuses: e.statuses.map((x) => {
          const t = held.timers.find((y) => y.what === `status:${x.status}` && y.at === x.expiresAt);
          if (!t) return x;
          return {
            ...x,
            expiresAt: sooner(x.expiresAt),
            ...(x.nextTickAt !== undefined ? { nextTickAt: sooner(x.nextTickAt) } : {}),
            // Its ramp, which the freeze held too (freeze-ramp `held`), resumes that much sooner.
            ...(t.ramp ? { appliedAt: x.appliedAt - g, ...(x.rampHeld ? { rampHeld: { ...x.rampHeld, until: sooner(x.rampHeld.until) } } : {}) } : {}),
          };
        }),
      }))
    : st;
  if (held.owner === undefined && out.stagger.until !== null && timer("stagger", out.stagger.until)) out = { ...out, stagger: { ...out.stagger, until: sooner(out.stagger.until) } };
  // The enemy's delayed damage on its clock held by it (due at or after the freeze's end).
  if (held.owner === undefined) out = { ...out, scheduled: shiftClock(out.scheduled, (c, x) => c === "enemy" && x.frame >= held.until, from, -g) };
  const buffs = out.buffs.map((b) => (b.target === "enemy" && !b.runsThroughFreeze && b.appliedAt <= held.from && (held.owner === undefined || b.owner === held.owner) ? shiftBuff(b, from, -g) : b));
  out = { ...out, buffs };
  return held.owner === undefined ? { ...out, enemyFrozenUntil: frozenUntil - g } : { ...out, enemyFrozenBy: { ...out.enemyFrozenBy, [held.owner]: frozenUntil - g } };
}

function shiftBuff(b: ActiveBuff, start: number, n: number): ActiveBuff {
  const later = moved(start, n);
  // An expiry taken from the log already holds every stop up to it (ActiveBuff.pinned).
  return b.expiresAt > start || (b.nextTick ?? -1) > start ? { ...b, expiresAt: b.pinned ? b.expiresAt : later(b.expiresAt), ...(b.nextTick !== undefined ? { nextTick: later(b.nextTick) } : {}) } : b;
}

/** The triggers' cooldowns on the world's clock (their `world` flag: KitTrigger.cooldownClock) running past `start` end `n` frames later. */
function shiftTriggerCooldowns(ts: TimelineState["triggerState"], start: number, n: number): TimelineState["triggerState"] {
  if (n === 0 || !Object.values(ts).some((x) => x.world && x.readyAt > start)) return ts;
  const later = moved(start, n);
  return Object.fromEntries(Object.entries(ts).map(([k, x]) => [k, x.world && x.readyAt > start ? { ...x, readyAt: later(x.readyAt) } : x]));
}

/**
 * Everything on the world's clock after `start` happens `n` frames later: the enemy's, every buff, combo windows, energy
 * blocks; but `spare`'s own buffs (target self) where given: a slow-down its caster isn't held by (own-slowdown).
 */
function shiftWorld(st: TimelineState, start: number, n: number, spare?: string): TimelineState {
  if (n === 0) return st;
  const later = moved(start, n);
  const e = shiftEnemy(st, start, n);
  return {
    ...e,
    buffs: e.buffs.map((b) => (spare !== undefined && onlyOn(b, spare) ? b : shiftBuff(b, start, n))),
    enemyFrozenBy: Object.fromEntries(Object.entries(st.enemyFrozenBy).map(([k, f]) => [k, later(f)])),
    scheduled: shiftClock(e.scheduled, (c) => c === "world", start, n),
    comboWindow: Object.fromEntries(Object.entries(st.comboWindow).map(([k, w]) => [k, { ...w, until: later(w.until) }])),
    energyBlockedUntil: Object.fromEntries(Object.entries(st.energyBlockedUntil).map(([k, f]) => [k, later(f)])),
    link: st.link.map(later),
    triggerState: shiftTriggerCooldowns(st.triggerState, start, n),
    // SP isn't on it: regen and its pause after a spend run on raw time, as cooldowns do (rules.ts SP).
  };
}

/** Not an Arts Burst: what holds an operator's clock without its Arts Bursts, which are the enemy's (shiftOperator). */
export const notBurst = (x: Scheduled): boolean => x.kind !== "burst";

/**
 * An operator's own timeline after `start` (what's scheduled on its clock: its hits on the way, delayed actions, its
 * casts' team energy and jumps; its current action) happens `n` frames later. What belongs to a cast is on the cast's
 * operator's clock (as endCurrentSkill and takeJump treat it); a delayed action of no cast on its trigger's owner's.
 * `held`: which of what's scheduled there comes later (all of it by default); `by`: shiftClock's.
 */
export function shiftOperator(st: TimelineState, operator: string, start: number, n: number, held: (x: Scheduled) => boolean = () => true, by?: (after: number) => number): TimelineState {
  if (n === 0) return st;
  const later = moved(start, n);
  const shift = (c: ChainStep): ChainStep => ({ skill: c.skill, from: later(c.from), until: later(c.until), ...(c.windowEnd !== undefined ? { windowEnd: later(c.windowEnd) } : {}) });
  const cur = st.acting[operator];
  const chain = st.chainNext[operator];
  return {
    ...st,
    scheduled: shiftClock(st.scheduled, (c, x) => onOperator(c, operator) && held(x), start, n, by),
    ...(cur ? { acting: { ...st.acting, [operator]: { ...cur, frame: cur.frame + n, ...(cur.stoppedUntil !== undefined ? { stoppedUntil: later(cur.stoppedUntil) } : {}), ...(cur.skips ? { skips: cur.skips.map((k) => ({ ...k, at: later(k.at) })) } : {}) } } } : {}),
    ...(chain ? { chainNext: { ...st.chainNext, [operator]: { ...shift(chain), ...(chain.alternatives ? { alternatives: chain.alternatives.map(shift) } : {}) } } } : {}),
  };
}
