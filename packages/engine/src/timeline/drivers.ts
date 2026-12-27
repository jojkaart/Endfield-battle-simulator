// The stepping API's drivers: init, apply, a logged cast's replay, simulate, and helpers for the search.

import type { Build } from "../build.ts";
import { evalContext } from "../damage.ts";
import { EngineError } from "../errors.ts";
import { engineReading } from "../assumptions.ts";
import type { GameData } from "../model.ts";
import type { BattleEvent, KitTrigger } from "../events.ts";
import { evaluate } from "../expr.ts";
import { NO_STATUS } from "../status.ts";
import { type DamageMoments, hitsMoments } from "../moments.ts";
import { FPS } from "../units.ts";
import { type Cast, type LandedHit, type PendingAction, type PendingEnemyAction, type PendingHit, type PendingJump, type ReactionRecord, type RotationAction, type TimelineContext, type TimelineScenario, type TimelineState, windowBefore, withWindowEvent } from "./state.ts";
import { SP, timelineAssumptions } from "./rules.ts";
import { createContext, enemyActionsOf, kitSkill, maxPoise, panelAt, skillCosts } from "./context.ts";
import { maxEnergy, spAt, spCostAt } from "./resources.ts";
import { afterCantCast, earliestStart, needsWindow, startFrom, windowKey, windowOpen } from "./timing.ts";
import { runTriggers } from "./actions.ts";
import { castSkill, jumpToDive, type CastSkillOptions } from "./casting.ts";
import { advance } from "./advance.ts";
import { ofCast, ofKind, schedule, skippedBy } from "./schedule.ts";
import { controlChange, teammateStart } from "./teammates.ts";
import { chanceJumpsOf, hitLandingFrames, landingPathJumps, pathLandings, playedSpans, takenPathLandings } from "./paths.ts";
import { endTarget, onTarget } from "./targets.ts";
import { HitLog, landedHits } from "./hitlog.ts";
import { firstTypicalItems } from "./enemyattacks.ts";

export function init(ctx: TimelineContext): TimelineState {
  const st = initialState(ctx);
  return runTriggers(ctx, st, [{ type: "fightStart", frame: 0, operator: st.controlled }], null);
}

function initialState(ctx: TimelineContext): TimelineState {
  const controlled = ctx.scenario.controlled ?? (ctx.scenario.team[0] as Build).operator;
  if (!ctx.builds.has(controlled)) throw new EngineError(`controlled operator ${controlled} isn't in the team`);
  // The stage's own SP settings (TimelineScenario.stageSp: the tower's Glaiver File starts at its Max SP, 700), else
  // engine assumption sp-start: the native settings' 200, or a full bar.
  const stage = ctx.scenario.stageSp;
  const max = stage?.max ?? SP.max;
  return {
    frame: 0,
    rng: {},
    sp: Math.min(max, stage?.start ?? (engineReading(ctx.scenario, "sp-start") === "full" ? max : SP.start)),
    ...(stage ? { spStage: stage } : {}),
    spReturned: 0,
    energy: Object.fromEntries(ctx.scenario.team.map((b) => {
      const v = ctx.scenario.startEnergy?.[b.operator] ?? 0;
      return [b.operator, v === "full" ? maxEnergy(ctx, b.operator) : Math.min(v, maxEnergy(ctx, b.operator))];
    })),
    energyBlockedUntil: {},
    energyOverflow: {},
    energyGained: {},
    energyBlocked: {},
    energySpent: {},
    spOverflow: 0,
    spGained: {},
    comboWindow: {},
    comboTrigger: {},
    spPausedUntil: 0,
    showUntil: 0,
    // Engine assumption sp-regen: regeneration in ticks every SP.pauseAfterSpendFrames (the interval), or continuous.
    ...(engineReading(ctx.scenario, "sp-regen") === "ticks" ? { spTick: SP.pauseAfterSpendFrames } : {}),
    controlled,
    acting: {},
    chainNext: {},
    readyAt: {},
    // The enemy's actions, in frame order (attacks before charges at one frame), on its clock; teammates' own attacks.
    scheduled: [
      // A log-timed one (EnemyActionSpec.logTimed) pinned at its frame: no stop, freeze or hold moves it (schedule.ts shiftClock).
      ...enemyActionsOf(ctx.scenario).map((a): PendingEnemyAction => ({ kind: "enemyAction", frame: a.frame, clock: "enemy", act: a.kind, target: a.target, element: a.element, ...(a.logTimed ? { pinned: true as const } : {}), ...(a.poise !== undefined ? { poise: a.poise } : {}) })),
      // The typical attacks and charges (EnemyActionSpec.typical, round 82): the first of each, the next as one acts.
      ...firstTypicalItems(ctx),
      ...(ctx.scenario.options.teammateAttacks ? ctx.scenario.team.filter((b) => b.operator !== controlled).map((b) => teammateStart(b.operator, 0)) : []),
    ],
    slowdowns: [],
    stagger: { poise: maxPoise(ctx), until: null, finisherUsed: false },
    enemyFrozenUntil: 0,
    enemyFrozenBy: {},
    link: [],
    enemy: NO_STATUS,
    // Several targets (TimelineScenario.landingTargets): the first is the one the log's first hit is on (targets.ts assignTargets numbers them so).
    ...(ctx.landingTargets ? { targets: { current: 0, others: {} } } : {}),
    buffs: [],
    triggerState: {},
    stacks: Object.fromEntries(ctx.scenario.team.map((b) => [b.operator, startStacks(ctx, b)])),
    casts: [],
    hits: HitLog.empty(),
    reactions: [],
  };
}

/** An operator's stacks at the start: the scenario's, else the kit's `initial` (0 when absent), within each stack's maximum. */
function startStacks(ctx: TimelineContext, b: Build): Record<string, number> {
  const panel = panelAt(ctx, b.operator, 0);
  const given = ctx.scenario.startStacks?.[b.operator] ?? {};
  const out: Record<string, number> = {};
  for (const x of ctx.kits.get(b.operator)?.stacks ?? []) {
    const v = given[x.id] ?? (x.initial === undefined ? 0 : evaluate(x.initial, evalContext(ctx.data, b, panel, "", { team: ctx.scenario.team })));
    out[x.id] = Math.max(0, Math.min(x.max, v));
  }
  for (const id of Object.keys(given)) if (!(id in out)) throw new EngineError(`startStacks: ${b.operator} has no stack ${id}`);
  return out;
}

/** Applies one rotation action at its earliest legal frame. Throws if it can't happen. */
export function apply(ctx: TimelineContext, state: TimelineState, action: RotationAction): TimelineState {
  const start = earliestStart(ctx, state, action);
  if ("error" in start) throw new EngineError(`frame ${state.frame}: ${action.operator} ${action.skill}: ${start.error}`);
  return applyAt(ctx, state, action, start.frame);
}

/**
 * apply for an action startsNow has just said starts at the state's own frame: earliestStart would answer that frame
 * (startsNow's comment: startFrom's frame when it's the state's own), so it isn't judged again (round 57: the rule
 * driver's presses, 4% of a run). An action startsNow refused is an error of the caller's, not checked here.
 */
export function applyNow(ctx: TimelineContext, state: TimelineState, action: RotationAction, opts: Pick<CastSkillOptions, "cooldownFrom"> = {}): TimelineState {
  return applyAt(ctx, state, action, state.frame, opts);
}

/**
 * An action applied from its start frame (apply's second half), with what it lands on that frame: another press on the
 * frame is judged after that (its SP, a hit-stop, what a kit wants), as it is cast after it.
 */
function applyAt(ctx: TimelineContext, state: TimelineState, action: RotationAction, frame: number, opts: Pick<CastSkillOptions, "cooldownFrom"> = {}): TimelineState {
  return advance(ctx, begin(ctx, advance(ctx, state, frame), action, frame, opts), frame);
}

/** An action begun on the state at its start frame. */
function begin(ctx: TimelineContext, st: TimelineState, action: RotationAction, frame: number, opts: Pick<CastSkillOptions, "cooldownFrom"> = {}): TimelineState {
  // The operator left starts attacking on its own (teammates.ts controlChange).
  if (action.skill === "swap") return { ...st, controlled: action.operator, scheduled: controlChange(ctx, st.scheduled, st.controlled, action.operator, frame) };
  const dive = ctx.data.operators[action.operator]?.dive;
  if (dive?.end === action.skill) {
    const j = jumpToDive(ctx, st, action.operator, dive, frame);
    return runTriggers(ctx, j.state, j.events, null);
  }
  const r = castSkill(ctx, st, action.operator, action.skill, frame, false, false, opts);
  return runTriggers(ctx, r.state, r.events, r.origin);
}

/**
 * A combo window forced open (count 1) from `frame` to `until`, for a press the log shows where no event the
 * run saw opened it, with its `forced` window event (a replayed fight's). Each caller states its own `until`: replayCast
 * the next frame (its press is made at `frame`); packages/logs unaided.ts unaidedRun an opened window's COMBO_WINDOW_FRAMES (its press is judged
 * by the engine's gates from `frame`, and may start later). Round 68 (the round-67-combo-windows report point 3).
 */
export function forceComboWindow(ctx: TimelineContext, st: TimelineState, key: string, skillId: string, frame: number, until: number): TimelineState {
  const before = windowBefore(st.comboWindow[key]);
  const forced = { ...st, comboWindow: { ...st.comboWindow, [key]: { from: frame, until, count: 1 } } };
  return withWindowEvent(ctx, forced, { frame, key, kind: "forced", until, count: 1, skillId, cast: forced.casts.length, ...before });
}

/**
 * A logged cast replayed (the log checker's kit-buff replay, cli
 * buffreplay.ts): the skill starts at exactly `frame`, where the log places
 * it, without a rotation's checks (cooldowns, combo windows, priorities,
 * energy: the game allowed it). SP below its cost is raised to the cost
 * first, so the team's SP doesn't go negative; a basic attack or a dive
 * makes its operator the controlled one (not a `teammate`'s own attack).
 * The rest is a cast as `apply` makes it: its hits, what they do, and the
 * triggers they start.
 */
export function replayCast(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number, opts: ReplayCastOptions = {}): TimelineState {
  if (!ctx.builds.has(operator)) throw new EngineError(`${operator} isn't in the team`);
  let advanced = advance(ctx, state, frame);
  const costs = skillCosts(ctx, operator, skillId, frame);
  if (!opts.teammate && (costs.kind === "basic" || costs.timing.specification === 6)) advanced = { ...advanced, controlled: operator };
  const cost = spCostAt(ctx, advanced, operator, costs, frame);
  if (advanced.sp < cost) advanced = { ...advanced, sp: cost };
  // A combo the log shows had its window open: one opened by an event the replay didn't see counts 1 (its count isn't logged).
  const skill = kitSkill(ctx, operator, skillId);
  if (costs.kind === "combo" && skill.comboWindow !== false) {
    const key = windowKey(ctx, operator, skillId);
    // Until the next frame: the press is made at `frame` itself.
    if (!windowOpen(advanced, operator, key, frame)) advanced = forceComboWindow(ctx, advanced, key, skillId, frame, frame + 1);
  }
  const index = advanced.casts.length;
  // The cast's chance jumps the log decides (opts.chanceJumps): not rolled; a taken one's jump scheduled below.
  const decided = opts.chanceJumps ? chanceJumpsOf(ctx.kits.get(operator)?.triggers ?? [], skillId).filter((c) => opts.chanceJumps?.[c.trigger] !== undefined).map((c) => ({ ...c, taken: opts.chanceJumps?.[c.trigger] === true })) : [];
  // Inside a channel of its operator's that lets no skill of its kind start (cantCastSkill, or one that forbids the
  // kind) the game couldn't have cut the running cast: its hits and actions stand (dbaee23b801d: a hit of Xaihi's attack 1 placed 0.45 s into her ultimate, whose Amp comes at frame 58).
  // A logged cast after which the previous one's logged hits go on keeps what that one had to come, but the follow-ups its
  // timeline would cast (bdf223db8e49: Typhoeus's shot 3 cuts the loop shot 2 started, whose landing at its frame 27 would
  // end her hover).
  const keepPrevious = afterCantCast(ctx, advanced, operator, frame, costs.kind) > frame ? true : opts.keepPrevious === true ? ("uncast" as const) : false;
  const r = castSkill(ctx, advanced, operator, skillId, frame, false, keepPrevious, { ...(opts.pressedAt !== undefined ? { pressedAt: opts.pressedAt } : {}), ...(opts.cooldownFrom !== undefined ? { cooldownFrom: opts.cooldownFrom } : {}) });
  let st = r.state;
  /** The logged frame of the cast's own pinned landings (not a projectile's), by their kit frame (the earliest where several share one). */
  const loggedAt = new Map<number, number>();
  // A cast that hit nothing: its own hits never land, so nothing they do happens (damage, Stagger, SP, inflictions, the
  // stacks and energy they give, the triggers on them); what the cast does as it starts still does (its costs, the stacks
  // it uses up at the cast, its on-cast triggers and follow-ups).
  if (opts.missed) st = { ...st, scheduled: st.scheduled.filter((h) => h.kind !== "hit" || !ofCast(h, operator, index) || h.trigger !== undefined || h.skillId !== skillId) };
  else if (opts.landings?.length) {
    // The logged landings on the paths the cast took (paths.ts pathLandings): a kit jump on control decided by who the
    // log shows controlled (Rossi's attack 4 not controlled: 0 → 189 to hit_ai, × 0.5 a hit against the controlled
    // path's × 0.2; 0c14fb3ce77d's at 154.09 and 174.33 s, 2fd915292bb7's and 99fb3c35fda2's under Mi Fu, all × 2.5 the
    // controlled path's before), then the chance jumps the log decides. Other jumps stay as the landings show (Rossi's
    // sequence 2).
    const onControlJump = (k: NonNullable<typeof skill.jumps>[number]) => JSON.stringify(k.if ?? null).includes('"controlled"');
    // The kit's jumps on the cast's state, not on control, as the log's values show them where they decide
    // (opts.kitJumps), and the jumps on a condition the kit can't judge (a distance: Kay's combo paths) as the
    // landings' kit frames show them (paths.ts landingPathJumps): a taken one replaces the others from its frame, one
    // not taken goes.
    const byLanding = landingPathJumps(costs.timing, skill, opts.landings).filter((k) => !opts.kitJumps?.some((x) => x.at === k.at));
    const kj = [...(opts.kitJumps ?? []), ...byLanding];
    if (kj.length) {
      const mine = ofKind(st.scheduled, "jump").filter((j) => !j.end && ofCast(j, operator, index));
      const gone = mine.filter((j) => kj.some((k) => k.at === j.from && (k.taken ? k.to !== j.to : k.to === j.to)));
      const add = kj.filter((k) => k.taken && !mine.some((j) => j.from === k.at && j.to === k.to));
      st = schedule({ ...st, scheduled: st.scheduled.filter((x) => !(x.kind === "jump" && gone.includes(x))) }, add.map((k): PendingJump => ({ kind: "jump", frame: frame + k.at, clock: { operator }, cast: { operator, index }, operator, from: k.at, to: k.to })));
    }
    const jumps = ofKind(st.scheduled, "jump").filter((j) => !j.end && ofCast(j, operator, index));
    const onControl = (skill.jumps ?? []).flatMap((k) => (k.to !== undefined && onControlJump(k) ? [{ at: k.at, to: k.to, taken: jumps.some((j) => j.from === k.at && j.to === k.to) }] : []));
    // A logged landing in the part a taken kit jump on the cast's state skips is its hit's landing on the path the jump
    // goes to (paths.ts takenPathLandings: Pogranichnik's combo slashes).
    const onState = jumps.filter((j) => (skill.jumps ?? []).some((k) => k.at === j.from && (k.to === undefined || k.to === j.to) && !onControlJump(k))).map((j) => ({ at: j.from, to: j.to }));
    const landings = takenPathLandings(skill, onState, pathLandings(skill, [...onControl, ...decided], opts.landings));
    // The cast's own landings of each kit hit, in frame order: the n-th moves to its logged frame.
    const own = new Map<string, PendingHit[]>();
    for (const h of ofKind(st.scheduled, "hit")) if (ofCast(h, operator, index) && !h.trigger && h.skillId === skillId) own.set(h.hitId, [...(own.get(h.hitId) ?? []), h]);
    for (const list of own.values()) list.sort((a, b) => a.frame - b.frame);
    const moved = new Map<PendingHit, PinAt>();
    for (const l of landings) {
      const h = own.get(l.hitId)?.[l.nth];
      if (h) moved.set(h, pinAt(frame, l));
    }
    // A channel's ticks (KitHit.latestFrame) come in turn, at their spacing: one after a pinned late tick comes as much
    // later, and none past the channel's end (an enemy in reach late takes them late; the per-target cap, not the time,
    // ends them). c3c735dbb022 32.33 s: Si's attack 4's 6th tick at its kit frame, beside the 5th pinned 3 frames late,
    // which the tail cut couldn't take for a tail. split:channel-turn
    const turned = new Map<PendingHit, number>();
    const pastChannel = new Set<PendingHit>();
    for (const k of skill.hits) {
      // Not a channel on the world's clock (KitHit.world: an ability entity's): the stops and holds to come move its
      // unpinned ticks as they come, and a pinned tick's lateness already has them in it (Typhoeus's Barrage Array,
      // 18 ticks over 5.7–9.8 s of log time); at its kit end its last ticks would go.
      if (k.latestFrame === undefined || k.world) continue;
      let late = 0;
      for (const h of own.get(k.id) ?? []) {
        const m = moved.get(h);
        if (m) late = Math.max(0, m.frame - h.frame);
        else if (late > 0 && h.frame + late > frame + k.latestFrame) pastChannel.add(h);
        else if (late > 0) turned.set(h, h.frame + late);
      }
    }
    // A delayed hit's logged frame is its damage's (KitHit.enemyDelay): its landing stays at its kit frame (pinLanding).
    const delayed = new Set(skill.hits.filter((h) => h.enemyDelay !== undefined).map((h) => h.id));
    const pin = (h: PendingHit, m: PinAt): PendingHit => pinLanding(h, m, delayed.has(h.hitId));
    for (const [h, m] of moved) if (!delayed.has(h.hitId) && h.launchAt === undefined) loggedAt.set(h.frame - frame, Math.min(m.frame, loggedAt.get(h.frame - frame) ?? Infinity));
    // A hit with a random landed count (KitHit.landedCount) lands as often as the log shows: its other planned landings
    // didn't (5082ceaffad1: 10 of Ardelia's 14 sheep). Not one that carries SP or uses stacks up.
    const random = new Set(skill.hits.filter((h) => h.landedCount !== undefined).map((h) => h.id));
    const unlanded = new Set([...own].filter(([id]) => random.has(id)).flatMap(([, list]) => list.filter((h) => !moved.has(h) && h.sp === 0 && !h.usesUp)));
    // A jump of the cast that would skip a landing the log shows wasn't taken (its condition read otherwise in the game):
    // it goes, and with it the landings of the path it would have jumped to, which the cast didn't play (Rossi's
    // sequence 2: its perfect hit logged 14 frames after the late path's landing, d5720d9ceb94 39.23 s and 489c0be3e162
    // 19.73 s; both landed, the late one consuming the infliction the perfect one's Lift and extra Vulnerable need).
    // Only where the landing is the skipped part's own: a kit hit with no landing past the jump's target (a hit that
    // lands on both paths, Pogranichnik's combo slashes at 23 / 223, may have been the jumped path's, the placement
    // matching it by kit frame).
    // In frame order: a jump in the part an earlier one of the cast's (kept) skips is never reached (round 43: Wulfgard's
    // battle skill on a Combusted enemy, its 31 → 118 jump past the plain path's 117 → 247, whose extra shot isn't
    // evidence against a jump the cast never plays: c7790d76a4f0's four JUMPDROP lines).
    const kept: PendingJump[] = [];
    // The cast's planned jumps and what became of each (ReplayedJump.path: round 44, the round-43-time-gates report
    // point 2: a JUMPDROP line said nothing of the path the cast took), and the records told after (record only).
    const path: PlannedJump[] = [];
    const told: { readonly to: "dropped" | "keptSkipped"; readonly j: PendingJump; readonly landings: readonly { readonly hitId: string; readonly frame: number }[] }[] = [];
    const contradicted = ofKind(st.scheduled, "jump").filter((j) => !j.end && ofCast(j, operator, index)).sort((a, b) => a.frame - b.frame).filter((j) => {
      const plan = { frame: j.frame, from: j.from, to: j.to };
      if (kept.some((k) => skippedBy({ at: k.frame, length: k.to - k.from }, j))) {
        path.push({ ...plan, fate: "unreached", why: "in the part an earlier kept jump skips" });
        return false;
      }
      // A jump in the part a taken chance jump skips is never reached: the landings past it are that path's; as one in
      // the part a jump the landings took skips (landingPathJumps: Kay's 184 → 504 behind her combo's 0 → 185).
      if ([...decided, ...byLanding].some((c) => c.taken && j.frame - frame >= c.at && j.frame - frame < c.to)) {
        path.push({ ...plan, fate: "unreached", why: "in the part a taken chance or landing-path jump skips" });
        return false;
      }
      const target = j.frame + (j.to - j.from);
      // By each landing's own frame, not by jumpCast's rule (schedule.ts skippedBy: a launched landing by its launch, a
      // detached one never), so a Magma Fragment tick spawned at frame 4 and landing past frame 30 drops Laevatain's
      // 30 → 80 jump. skippedBy here (docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff) was measured twice and
      // held back (rounds 53 and 55): alone no development log moves and one hold-out gets worse; with a whiffed tail
      // (docs/tried/2026-12-06-tail-whiff-cast-bound.diff) 1a77 gets better and the hold-outs worse.
      const skipped = [...moved.keys()].filter((h) => h.frame >= j.frame && h.frame < target);
      const drop = skipped.length > 0 && skipped.every((h) => !(own.get(h.hitId) ?? []).some((x) => x.frame >= target));
      // Record only (the log check's JUMPDROP lines): which jump went, and the logged landings it would have skipped.
      const at = () => skipped.map((h) => ({ hitId: h.hitId, frame: (moved.get(h) as { frame: number }).frame }));
      if (drop && opts.dropped) told.push({ to: "dropped", j, landings: at() });
      // Record only (BOTHPATHS lines): a jump kept with pinned landings in the part it skips, which land all the same.
      if (!drop && skipped.length > 0 && opts.keptSkipped) told.push({ to: "keptSkipped", j, landings: at() });
      path.push({ ...plan, fate: drop ? "dropped" : "kept" });
      if (!drop) kept.push(j);
      return drop;
    });
    // Each record with the cast's other planned jumps, in the order they were judged.
    for (const x of told) {
      const others = path.filter((p) => p.frame !== x.j.frame || p.from !== x.j.from || p.to !== x.j.to);
      opts[x.to]?.({ frame: x.j.frame, from: x.j.from, to: x.j.to, path: others }, x.landings);
    }
    const jumpedTo = new Set(contradicted.flatMap((j) => [...own.values()].flat().filter((h) => !moved.has(h) && h.frame >= j.frame + (j.to - j.from))));
    // A path the landings decided (landingPathJumps): the other paths' hits never come, though the cast's jumps that
    // would skip them don't run once another cast of the operator takes over and the cast keeps what's to come
    // (keepPrevious: 543f9273c31e's 5.64 s combo, its far landing logged after her attack 3 started, landed its 4–6 m and
    // under-4 m hits at 18.77 and 26.87 s).
    if (byLanding.length) {
      const spans = playedSpans(costs.timing, byLanding.filter((k) => k.taken));
      for (const [hitId, list] of own) {
        const kit = skill.hits.find((x) => x.id === hitId);
        const frames = kit ? hitLandingFrames(kit) : [];
        list.forEach((h, i) => {
          const f = frames[i];
          if (!moved.has(h) && f !== undefined && !spans.some((s) => f >= s.from && f < s.to)) jumpedTo.add(h);
        });
      }
    }
    const taken = eventJumps(ctx, st, operator, skillId, index, frame, moved);
    st = { ...st, scheduled: [...st.scheduled.filter((h) => !(h.kind === "jump" && contradicted.includes(h)) && (h.kind !== "hit" || (!unlanded.has(h) && !jumpedTo.has(h) && !pastChannel.has(h)))).map((h) => { const m = h.kind === "hit" ? moved.get(h) : undefined; const t = h.kind === "hit" ? turned.get(h) : undefined; return m && h.kind === "hit" ? pin(h, m) : t !== undefined ? { ...h, frame: t } : h; }), ...taken] }; // split:channel-turn
  }
  if (opts.endsAt !== undefined && opts.endsAt > frame) {
    const end: PendingJump = { kind: "jump", frame: opts.endsAt, clock: { operator }, cast: { operator, index }, operator, from: opts.endsAt - frame, to: opts.endsAt - frame, end: true, pinned: true };
    // Its hits after the end don't land, detached ones too: the cut says none of them is in the log, which records every
    // landing (c83c75d02a85: Si's combo final at 56.73 s, an ability entity's detached hit, 374k the log never shows).
    const endsAt = opts.endsAt;
    st = schedule({ ...st, scheduled: st.scheduled.filter((x) => !(x.kind === "hit" && !x.pinned && ofCast(x, operator, index) && x.frame > endsAt)) }, [end]);
  }
  if (opts.whiffFrom !== undefined) {
    // Its landings from then on find no target (landing.ts landHit: only the stacks the cast uses up at one go), judged as
    // each lands (a hold may move one past the frame); the cast plays on, its other actions with it.
    const from = opts.whiffFrom;
    st = { ...st, scheduled: st.scheduled.map((x) => (x.kind === "hit" && !x.pinned && ofCast(x, operator, index) ? { ...x, whiffFrom: from } : x)) };
  }
  // A taken chance jump at its trigger's frame (its delay, within the jump's frames), on the cast's clock as the
  // trigger's delayed action would be; a decided one's trigger doesn't run on the cast (no roll).
  const takenJumps: PendingJump[] = decided.filter((c) => c.taken).map((c) => ({ kind: "jump", frame: frame + c.at, clock: { operator }, cast: { operator, index }, operator, from: c.at, to: c.to }));
  if (takenJumps.length) st = schedule(st, takenJumps);
  const decidedIds = new Set(decided.map((c) => c.trigger));
  const ran = runTriggers(ctx, st, r.events, r.origin, decidedIds.size ? (t) => !decidedIds.has(t.id) : undefined);
  return loggedAt.size ? { ...ran, scheduled: ran.scheduled.map((x) => (x.kind === "action" && x.event.type === "cast" && x.launchAt === undefined && ofCast(x, operator, index) ? withItsHit(x, frame, loggedAt) : x)) } : ran;
}

/**
 * A replayed cast's delayed action (a cast trigger's) that the skill's timeline runs in the same action as a hit the
 * log shows, so at that hit's kit frame, or a frame after it (what the kit keeps off the hit itself: Camille's heal): it
 * has come by the hit's logged frame. At its own kit frame it came where the placed start put it, a few frames behind a
 * hit logged early, and an ultimate pressed in between held it for its whole stop: 4e5e 58.88 s and 40d9 9.24 s,
 * Camille's hits whose Link stack the ultimate pressed 0.18 and 0.06 s later has by its damage and the replay gave to
 * the ultimate after it (round 121). A hit logged later than its kit frame moves nothing: the log stamps a batch at its
 * end, so the action may have come before (moved too, Liino's Cosmovoice started after its own first beat: 14 development
 * logs worse); nor does a projectile's or an entity's, whose frame is its own flight's (Mimino's combo: a hit logged
 * early beside the frame of the Armed DEF-Zone's bomb, 2523 and 9238). `start`: the cast's frame; `loggedAt`: replayCast's.
 */
function withItsHit(x: PendingAction, start: number, loggedAt: ReadonlyMap<number, number>): PendingAction {
  const at = x.frame - start;
  for (const after of [0, 1]) {
    const logged = loggedAt.get(at - after);
    if (logged === undefined) continue;
    if (logged + after >= x.frame) return x;
    return { ...x, frame: logged + after, pinned: true };
  }
  return x;
}

/** Where a pinned landing goes (pinAt): its logged frame, its logged hit's reference, ms and place in its batch. */
export interface PinAt {
  readonly frame: number;
  readonly ref?: string;
  readonly loggedMs?: number;
  readonly loggedOrder?: number;
}

/**
 * A landing the log shows, as a driver at `frame` pins it (replayCast's landings, replayEvent's): never before the
 * driver's frame; the log's ms (and batch order) kept only where the logged frame is the landing's own (not before).
 */
export function pinAt(frame: number, l: { readonly frame: number; readonly ref?: string; readonly ms?: number; readonly order?: number }): PinAt {
  return { frame: Math.max(frame, l.frame), ...(l.ref !== undefined ? { ref: l.ref } : {}), ...(l.ms !== undefined && l.frame >= frame ? { loggedMs: l.ms, ...(l.order !== undefined ? { loggedOrder: l.order } : {}) } : {}) };
}

/**
 * A pending hit pinned at its logged landing (the replay's one pin rule, round 20: it was written out in replayCast and
 * in the target's death): it lands at `m.frame`, pinned (no stop or hold moves it), launched by then (a detached hit's
 * launch, KitHit.launch, is on the kit's timeline, which jumps shorten). A `delayed` hit's logged frame is its
 * damage's (KitHit.enemyDelay): its landing stays at its kit frame, its damage at the logged one.
 */
export function pinLanding(h: PendingHit, m: PinAt, delayed = false): PendingHit {
  if (delayed) return { ...h, damageFrame: Math.max(m.frame, h.frame), ...(m.ref !== undefined ? { ref: m.ref } : {}) };
  return { ...h, ...m, pinned: true, ...(h.launchAt !== undefined ? { launchAt: Math.min(h.launchAt, m.frame) } : {}) };
}

/** A landing of a hit an event's triggers schedule, at its logged frame (replayEvent): trigger `trigger`'s hit `hitId`. */
export interface EventLanding {
  readonly trigger: string;
  readonly hitId: string;
  readonly frame: number;
  readonly ref?: string;
  readonly ms?: number;
}

/**
 * A battle event the log shows and no cast makes, at `frame` (the log check's replay; round 20, the Vesperwings report
 * point 1: a target's death was its own step kind and driver, its landing pin a copy of replayCast's): the team's
 * triggers on it run, and `landings` pins the hits they schedule at their logged frames (pinLanding: the first not
 * yet pinned landing of trigger `trigger`'s hit `hitId`). `event` makes the event from the state at its frame (its
 * operator, say, the one controlled then).
 */
export function replayEvent(ctx: TimelineContext, state: TimelineState, frame: number, event: (st: TimelineState) => BattleEvent, landings: readonly EventLanding[] = [], only?: (t: KitTrigger) => boolean): TimelineState {
  const st = advance(ctx, state, frame);
  const before = new Set(st.scheduled);
  const out = runTriggers(ctx, st, [event(st)], null, only);
  if (landings.length === 0) return out;
  const fresh = ofKind(out.scheduled, "hit").filter((h) => !before.has(h) && h.trigger !== undefined);
  const moved = new Map<PendingHit, PendingHit>();
  for (const l of landings) {
    const h = fresh.find((x) => !moved.has(x) && x.trigger?.id === l.trigger && x.hitId === l.hitId);
    if (h) moved.set(h, pinLanding(h, pinAt(frame, l)));
  }
  return { ...out, scheduled: out.scheduled.map((x) => (x.kind === "hit" ? (moved.get(x) ?? x) : x)) };
}

/** What a target's death does beyond its triggers (targetDies; the log check's replay assumption target-deaths). */
export interface TargetDeathOptions {
  /** Kit triggers (`owner:triggerId`) that don't run at this death (an operator's move the log shows elsewhere, or not at all). */
  readonly except?: ReadonlySet<string>;
  /**
   * The dead target's statuses end with it (after its triggers, which read them: Laevatain's absorption of its Heat):
   * the replay's enemy's infliction, reactions, physical statuses, Vulnerable and controls, and the Arts Bursts still
   * due on it. Its debuffs (kit buffs on the enemy) stay: which target carries those is the log check's to read
   * (packages/logs targets.ts enemyBuffCarriers: the targets each instance's applying landing reached; `zmdlogs targets
   * <fixture> --carriers`).
   */
  readonly endsStatuses?: boolean;
  /**
   * With several targets' statuses (TimelineScenario.landingTargets): the target that dies. Its triggers run on it (its
   * statuses swapped in), then its statuses end (timeline/targets.ts endTarget); the target hit before it current again
   * unless it was that one.
   */
  readonly target?: number;
}

/**
 * One of several targets dies at `frame` (the log check's replay: a fight against several targets under one enemy id,
 * packages/logs targets.ts targetDeaths): the team's `targetDeath` triggers run (Camille's Vesperwings moving to the
 * next target, Laevatain absorbing its Heat), by replayEvent, but those `opts.except` names. The replay's one enemy
 * stays, its debuffs with it (which target carries what is the log check's to read: targets.ts enemyBuffCarriers);
 * with `opts.endsStatuses` its statuses are the next target's, none. `landings`: the hits the triggers schedule at their logged frames, as
 * replayCast's (pinned: the log's time has the travel the data doesn't give in it).
 */
export function targetDies(ctx: TimelineContext, state: TimelineState, frame: number, landings: readonly EventLanding[] = [], opts: TargetDeathOptions = {}): TimelineState {
  const skip = new Set<KitTrigger>();
  if (opts.except?.size) for (const [owner, kit] of ctx.kits) for (const t of kit.triggers) if (opts.except.has(`${owner}:${t.id}`)) skip.add(t);
  if (opts.target !== undefined && state.targets) {
    const was = state.targets.current;
    const dead = opts.target;
    const out = endTarget(replayEvent(ctx, onTarget(state, dead), frame, (st) => ({ type: "targetDeath", frame, operator: st.controlled }), landings, skip.size ? (t) => !skip.has(t) : undefined), dead);
    return was === dead ? out : onTarget(out, was);
  }
  const out = replayEvent(ctx, state, frame, (st) => ({ type: "targetDeath", frame, operator: st.controlled }), landings, skip.size ? (t) => !skip.has(t) : undefined);
  if (!opts.endsStatuses) return out;
  return { ...out, enemy: NO_STATUS, scheduled: out.scheduled.filter((x) => x.kind !== "burst") };
}

/**
 * The jumps a replayed cast's logged landings show its triggers took (replayCast): an end of the cast that would drop a
 * landing the log shows wasn't reached, because a kit trigger's `jump` on the skill to past that end was taken on an
 * event the replay doesn't see (Snowshine's battle skill: attacked in frames 0–51, the counter jumps to 107; not
 * attacked, it ends at 106, before its bash at 125: 04d401ad257e's six bashes with the Solidification they cause, and
 * the Shatters after, dropped wherever no later cast of hers kept them). Each is taken at the frame that puts the first
 * such landing at its kit frame after the jump, within the trigger's frames; the landings stay at their logged frames.
 */
function eventJumps(ctx: TimelineContext, st: TimelineState, operator: string, skillId: string, index: number, frame: number, moved: ReadonlyMap<PendingHit, { readonly frame: number }>): PendingJump[] {
  const jumps = (ctx.kits.get(operator)?.triggers ?? []).flatMap((t) => t.do.flatMap((a) => (a.kind === "jump" && a.skill === skillId ? [a] : [])));
  if (jumps.length === 0) return [];
  const out: PendingJump[] = [];
  for (const end of ofKind(st.scheduled, "jump").filter((j) => j.end && ofCast(j, operator, index))) {
    const cut = [...moved].filter(([, m]) => m.frame > end.frame).sort((a, b) => a[1].frame - b[1].frame);
    const first = cut[0];
    if (!first) continue;
    const kitFrame = first[0].frame - frame;
    const a = jumps.find((x) => x.to > end.from && cut.every(([h]) => h.frame - frame >= x.to));
    if (!a) continue;
    const at = Math.min(frame + a.until - 1, Math.max(frame + a.from, first[1].frame - (kitFrame - a.to)));
    out.push({ kind: "jump", frame: at, clock: { operator }, cast: { operator, index }, operator, from: at - frame, to: a.to });
    break;
  }
  return out;
}

/** How a logged cast is replayed (replayCast). */
/**
 * A kit jump planned on a replayed cast and what became of it (replayCast): `kept` (taken on the way), `dropped` (its
 * logged landings contradicted it: JUMPDROP), `unreached` (in the part an earlier kept jump, or a taken chance or
 * landing-path jump, skips: never played, so no landing judges it; `why` says which).
 */
export interface PlannedJump {
  readonly frame: number;
  readonly from: number;
  readonly to: number;
  readonly fate: "kept" | "dropped" | "unreached";
  readonly why?: string;
}

/** A jump replayCast tells of (ReplayCastOptions.dropped, keptSkipped): its frame, from and to, and the cast's other planned jumps (`path`). */
export interface ReplayedJump {
  readonly frame: number;
  readonly from: number;
  readonly to: number;
  readonly path: readonly PlannedJump[];
}

export interface ReplayCastOptions {
  /** The operator's current skill keeps its hits still to come (the log shows them landing after this cast started). */
  readonly keepPrevious?: boolean;
  /**
   * Landings at their logged frames: the `nth` landing (0: the first, in frame order) of the cast's kit hit `hitId` lands at `frame`;
   * with `ref`, its LandedHit carries the reference and its facts (LandingFacts).
   */
  readonly landings?: readonly { readonly hitId: string; readonly nth: number; readonly frame: number; readonly ref?: string; readonly ms?: number; readonly order?: number }[];
  /** A teammate's own basic attack (the log shows someone else controlled): the controlled operator stays. */
  readonly teammate?: boolean;
  /**
   * A cast that hit nothing (its hits aren't in the log, the enemy out of reach: the log check's inferred missed shots,
   * logs replayrun.ts unloggedCasts, hits `none`): its own hits are dropped as it's cast.
   */
  readonly missed?: boolean;
  /**
   * The cast ends at this frame (pinned: no stop or jump moves it), if it's still its operator's current action then:
   * a cut the log shows and no input does (the log check's unlogged tails, packages/logs replayrun.ts tailCuts: none of
   * the cast's landings after its last logged one is in the log, the enemy there). Its hits after it don't land,
   * detached ones too (none is in the log); its other detached actions go on.
   */
  readonly endsAt?: number;
  /**
   * The cast's landings (not those `landings` pins) from this frame on find no target, while the cast plays on: a tail
   * the log shows nothing of with no enemy there (the log check's tailCuts, where no logged hit of anyone follows the
   * tail's first landing: 1a77's 60.46 s battle skill, its empowered extra hit at frame 104 with no enemy to hit, whose
   * FinishBuffAction used up Melting Flame all the same, as the 82.04 s Scorching Heart shows). Each such landing deals,
   * applies and gives nothing; only the stacks the cast uses up at it go (StackRequirement.consumeAt "hit",
   * PendingHit.whiffFrom). Unlike `endsAt`, the cast's other actions go on (its jumps, energy parts, end).
   */
  readonly whiffFrom?: number;
  /**
   * Told of each kit jump the cast's logged landings contradicted, which the replay drops (above: the jump's frame, its
   * from and to on the cast's timeline, and the pinned landings in the part it would have skipped, at their logged
   * frames). Record only: nothing the cast does depends on it (0c14-and-operator-curve report point 2: a shared key's
   * path read off an operator's odd ratio, the jump's drop silent).
   */
  readonly dropped?: (jump: ReplayedJump, landings: readonly { readonly hitId: string; readonly frame: number }[]) => void;
  /**
   * Told of each kit jump the cast keeps although pinned landings lie in the part it skips (their kit frames there):
   * pinned landings survive a jump (schedule.ts jumpCast), so they land beside the path the jump goes to, both paths'
   * hits in one cast (round 16, the slots-and-paths report point 1: Pogranichnik's combo landed six slashes, its bank
   * both paths' SP). Record only, as `dropped`.
   */
  readonly keptSkipped?: (jump: ReplayedJump, landings: readonly { readonly hitId: string; readonly frame: number }[]) => void;
  /**
   * The outcome of the cast's chance jumps the log shows (chanceJumpsOf: by trigger id, taken or not), instead of a
   * roll: a taken one jumps at its frame, and the logged landings go to its path's hits (chancePathLandings). The log
   * check reads it from the listing (packages/logs castassembly.ts listedPaths: Alesh's Rare Fin, whose P3 team ATK
   * the log lists from the slam's landing).
   */
  readonly chanceJumps?: Readonly<Record<string, boolean>>;
  /**
   * The kit's jumps on the cast's state (KitSkill.jumps, not on control) the log's values decide, taken or not, instead
   * of the replay's state: packages/logs castassembly.ts valuePaths (Pogranichnik's combo path, by its slashes' values,
   * where the replay's Vulnerable count consumed differs from the game's).
   */
  readonly kitJumps?: readonly { readonly at: number; readonly to: number; readonly taken: boolean }[];
  /** The frame of the cast's logged press (packages/logs LoggedCast.pressedAt), for castSkill (CastSkillOptions). */
  readonly pressedAt?: number;
  /** The frame its cooldown starts from (CastSkillOptions.cooldownFrom). */
  readonly cooldownFrom?: number;
}

/** The count of the combo window a replayed combo would use at a frame (the state advanced to it), or null when none is open (replayCast then opens one, counting 1). */
export function replayWindowCount(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): number | null {
  const skill = kitSkill(ctx, operator, skillId);
  if (skill.kind !== "combo" || skill.comboWindow === false) return null;
  const key = windowKey(ctx, operator, skillId);
  return windowOpen(state, operator, key, frame) ? (state.comboWindow[key]?.count ?? 1) : null;
}

export interface TimelineResult {
  readonly total: number;
  /** Total damage per second over the time to the last hit. */
  readonly dps: number;
  readonly lastHitFrame: number;
  readonly perOperator: Readonly<Record<string, number>>;
  readonly casts: readonly Cast[];
  readonly hits: readonly LandedHit[];
  readonly reactions: readonly ReactionRecord[];
  readonly assumptions: readonly string[];
  /**
   * This battle's total as a distribution over what's still random in it and changes nothing later (moments.ts
   * hitsMoments): expected crits' outcomes and random landed counts. Its mean is `total`. With rolled, never or always
   * crits (and hits a `distribution` battle rolls) all mass is at their values. For the fight's distribution over
   * what changes later too (dodges, chances, crit-triggered effects) and its true bounds: simulateDistribution.
   */
  readonly moments: DamageMoments;
  /**
   * The crit-triggered effects (`owner:trigger`) this battle never fired: crit `expected`, in which no hit counts as a
   * crit (TimelineContext.mutedCritTriggers). A scenario meaning the fight's expected value plays context.ts
   * simulationCritMode's mode instead; `efsim simulate` prints its own line for it. Round 66, the
   * round-65-unaided-friction report point 2.
   */
  readonly mutedCritTriggers?: readonly string[];
}

/**
 * A simulation's own total of some of its landings (LandedHit.exact, the engine's values, as simulate's `total` sums
 * them). Never a log check's: the check values a landing with enginecheck.ts landingCheckValue (round 58, the
 * round-56-cli-paperwork report point 1: the CLI's searches summed `.exact` by hand, and the landing-value scan,
 * tests/landing-value-readers.test.ts, flagged each new one).
 */
export function landedTotal(hits: readonly Pick<LandedHit, "exact">[]): number {
  let total = 0;
  for (const h of hits) total += h.exact;
  return total;
}

/** The total a state advanced to `frame` has landed (landedTotal of advance's hits): a search's score from a shared context and prefix state. */
export function totalAt(ctx: TimelineContext, state: TimelineState, frame: number): number {
  return landedTotal(landedHits(advance(ctx, state, frame)));
}

/** Runs a recorded rotation: the simplest driver on the stepping API. */
export function simulate(data: GameData, scenario: TimelineScenario): TimelineResult {
  const ctx = createContext(data, scenario);
  let state = init(ctx);
  for (const action of scenario.rotation) state = apply(ctx, state, action);
  state = advance(ctx, state, scenario.durationFrames);
  const perOperator: Record<string, number> = Object.fromEntries(scenario.team.map((b) => [b.operator, 0]));
  let total = 0;
  for (const h of landedHits(state)) {
    perOperator[h.operator] = (perOperator[h.operator] ?? 0) + h.exact;
    total += h.exact;
  }
  const lastHitFrame = landedHits(state).reduce((m, h) => Math.max(m, h.frame), 0);
  const missingFrames = landedHits(state).some((h) => {
    const s = data.kits.operators[h.operator]?.skills.find((x) => x.skillId === h.skillId);
    return s !== undefined && !s.hits.find((x) => x.id === h.hitId)?.frames;
  });
  return {
    total,
    dps: lastHitFrame > 0 ? total / (lastHitFrame / FPS) : 0,
    lastHitFrame,
    perOperator,
    casts: state.casts,
    hits: landedHits(state),
    reactions: state.reactions,
    assumptions: [...timelineAssumptions(ctx.scenario.options.assume), ...(missingFrames ? ["Some hits have no frames in their kit and land at the skill's start."] : [])],
    moments: { ...hitsMoments(landedHits(state)), mean: total },
    ...(ctx.mutedCritTriggers ? { mutedCritTriggers: ctx.mutedCritTriggers } : {}),
  };
}

/** A rotation replayed with its states (replayStates). */
export interface RotationStates {
  readonly ctx: TimelineContext;
  /** The state at the fight's end (scenario.durationFrames). */
  readonly final: TimelineState;
  /** Each press: the state before it and the one apply returned (its cast started). */
  readonly presses: readonly { readonly action: RotationAction; readonly before: TimelineState; readonly after: TimelineState }[];
  /** With `every`: the state at frames 0, every, 2·every, … to the end (a press's own frame after it). */
  readonly samples: readonly TimelineState[];
}

/**
 * Replays a rotation as simulate does and keeps its states (round 26, the Kay-pickups report point 1: simulate returns
 * no state, so each probe of a stack, a cooldown or SP in a simulated fight wrote its own init / apply / advance loop,
 * and two such loops differed in which state they sampled): the final state, each press's before and after, and with
 * `every` a grid of states. Pure; a rule run's rotation (playRules(…).rotation) goes in the scenario's `rotation`.
 */
export function replayStates(data: GameData, scenario: TimelineScenario, opts: { readonly every?: number } = {}): RotationStates {
  const ctx = createContext(data, scenario);
  let state = init(ctx);
  const presses: { action: RotationAction; before: TimelineState; after: TimelineState }[] = [];
  const samples: TimelineState[] = [];
  const every = opts.every;
  if (every !== undefined && !(Number.isInteger(every) && every > 0)) throw new EngineError(`replayStates: every must be a whole number of frames ≥ 1, not ${every}`);
  let next = 0;
  const sampleBefore = (to: number) => {
    if (every === undefined) return;
    for (; next < to; next += every) samples.push(next <= state.frame ? state : advance(ctx, state, next));
  };
  for (const action of scenario.rotation) {
    const after = apply(ctx, state, action);
    sampleBefore(after.frame);
    presses.push({ action, before: state, after });
    state = after;
  }
  const final = advance(ctx, state, Math.max(state.frame, scenario.durationFrames));
  sampleBefore(scenario.durationFrames + 1);
  return { ctx, final, presses, samples };
}

/** How a rotation's total damage varies over battles with rolled crits. */
export interface RunSpread {
  readonly runs: number;
  /** The first run's seed; run i has seed + i. */
  readonly seed: number;
  readonly totals: readonly number[];
  readonly mean: number;
  /** Standard deviation of the totals (over the runs, not an estimate of the population's). */
  readonly sd: number;
  readonly min: number;
  readonly max: number;
  /** Nearest-rank percentiles of the totals. */
  readonly p5: number;
  readonly p50: number;
  readonly p95: number;
}

/** Runs a recorded rotation `runs` times with rolled crits, each with its own seed, for the spread of its damage. */
export function simulateRuns(data: GameData, scenario: TimelineScenario, runs: number, seed = scenario.options.seed ?? 1): RunSpread {
  if (!Number.isInteger(runs) || runs < 1) throw new EngineError(`runs must be a whole number ≥ 1, not ${runs}`);
  const totals = Array.from({ length: runs }, (_, i) => simulate(data, { ...scenario, options: { ...scenario.options, crit: "rolled", seed: (seed + i) >>> 0 } }).total);
  const mean = totals.reduce((a, b) => a + b, 0) / runs;
  const sorted = [...totals].sort((a, b) => a - b);
  const rank = (p: number) => sorted[Math.max(0, Math.ceil(p * runs) - 1)] as number;
  return {
    runs, seed, totals, mean,
    sd: Math.sqrt(totals.reduce((a, t) => a + (t - mean) ** 2, 0) / runs),
    min: sorted[0] as number, max: sorted[runs - 1] as number,
    p5: rank(0.05), p50: rank(0.5), p95: rank(0.95),
  };
}

// --- Helpers for search drivers (rotation search, search.ts) -----------------
//
// startsNow: whether an action can start at the state's own frame, i.e.
// earliestStart(…).frame === state.frame, without judging how much later it
// could start. At a decision point at the state's frame a later start isn't
// a choice, and judging it is most of the search's time (earliestStart
// replays the fight to when the current action ends; a combo waits for a
// window). Exact: earliestStart returns startFrom's frame when it's the
// state's own, and otherwise a later frame or an error; startFrom only ever
// moves the frame later, so a cooldown still running, too little SP, or a
// combo whose window isn't open at the state's frame means later.
export function startsNow(ctx: TimelineContext, state: TimelineState, action: RotationAction): boolean {
  if (action.at !== undefined && action.at > state.frame) return false;
  if (action.skill !== "swap" && ctx.builds.has(action.operator)) {
    let costs;
    try {
      costs = skillCosts(ctx, action.operator, action.skill, state.frame);
    } catch (e) {
      // As startFrom: an action that isn't one of the operator's skills can't start; anything else is a bug.
      if (!(e instanceof EngineError)) throw e;
      return false;
    }
    if ((state.readyAt[action.skill] ?? 0) > state.frame || spAt(state, state.frame) < spCostAt(ctx, state, action.operator, costs, state.frame)) return false;
    const skill = ctx.kits.get(action.operator)?.skills.find((x) => x.skillId === action.skill);
    if (skill && needsWindow(ctx, action.operator, skill) && !windowOpen(advance(ctx, state, state.frame), action.operator, windowKey(ctx, action.operator, action.skill), state.frame)) return false;
  }
  // Whether it starts at the state's own frame: a start moved past it is "later", wherever it would end (startFrom's limit).
  const r = startFrom(ctx, state, action, state.frame);
  return "frame" in r && r.frame === state.frame;
}

/**
 * Whether an action can start at `frame` (at or after the state's own) with nothing pressed in between: the one "can
 * this start now" of a driver that steps over frames (the rule driver, policy.ts). It is startsNow on the state
 * advanced to that frame, so a press waits for the current skill's own hits as the search's do; and since earliestStart
 * judges an `at` on the state then, apply(state, { ...action, at: frame }) starts it at exactly that frame, and the
 * rotation a driver records replays with `simulate` (tests/timeline.test.ts checks both on the example rotations and
 * rule runs). Before 2026-11-16 a driver had to ask both startsNow on the advanced state and earliestStart from the
 * state after its last press: the latter read SP as it was then, without what hits granted on the way (every
 * disagreement on the three example rule lists, the dive-landing case among them).
 */
export function canStartAt(ctx: TimelineContext, state: TimelineState, action: RotationAction, frame: number): boolean {
  if (frame < state.frame) return false;
  const { at: _at, ...plain } = action;
  return startsNow(ctx, frame > state.frame ? advance(ctx, state, frame) : state, plain);
}
