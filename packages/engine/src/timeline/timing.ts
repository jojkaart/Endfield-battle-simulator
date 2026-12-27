// When an operator may act (docs/design/timeline.md "Skill timing"): action gates, chains, combo windows, earliest starts.

import type { Build } from "../build.ts";
import { decide, evalContext } from "../damage.ts";
import { EngineError } from "../errors.ts";
import type { KitSkill, SkillTiming } from "../model.ts";
import type { SkillType } from "../attributes.ts";
import { allActions, triggerSkillId } from "../events.ts";
import { type Predicate, test } from "../expr.ts";
import { activeAt } from "../buffs.ts";
import type { Acting, ChainStep, PendingJump, RotationAction, TimelineContext, TimelineState } from "./state.ts";
import { CHAIN_CACHE_FRAMES, priorityOf, SP } from "./rules.ts";
import { comboReadyFrame, kitSkill, panelAt, type QueueContext, skillCosts, timingOf, windowSkills } from "./context.ts";
import { isStaggered, spAt, spCostAt, spReachedAt } from "./resources.ts";
import { decideAt, failedPart, predicateWords, situationAt } from "./situation.ts";
import { advance, nextEventAfter } from "./advance.ts";
import { stillToTake } from "./clock.ts";
import { castBound, ofCast, ofKind } from "./schedule.ts";
import { engineReading } from "../assumptions.ts";

/**
 * Combo-kind skills of an operator that an `openCombo` with `skills` names:
 * each uses only a window of its own (windowKey), which its own combo may
 * open (Rossi's sequence 2). From the context (TimelineContext.ownWindows).
 */
export function ownWindowSkills(ctx: Pick<TimelineContext, "ownWindows">, operator: string): ReadonlySet<string> {
  return ctx.ownWindows.get(operator) ?? new Set();
}

/** The combo window a skill uses: one of its own (ownWindowSkills), else its operator's. */
export function windowKey(ctx: Pick<TimelineContext, "ownWindows">, operator: string, skillId: string): string {
  return ownWindowSkills(ctx, operator).has(skillId) ? `${operator}>${skillId}` : operator;
}

/**
 * Whether a combo window (by windowKey) of an operator is open at a frame: not past its end, and its buff (whileBuff)
 * active, an instance applied by the time it opened (one applied later doesn't reopen it).
 */
export function windowOpen(st: TimelineState, operator: string, key: string, frame: number): boolean {
  const w = st.comboWindow[key];
  if (!w || w.until < frame) return false;
  return !w.whileBuff || st.buffs.some((b) => b.id === w.whileBuff && b.owner === operator && b.cast === undefined && b.appliedAt <= Math.min(frame, w.from) && b.expiresAt > frame);
}

/** The last frame a combo window is open at as the state stands: its end, or its buff's (whileBuff) where that comes first. */
function windowLast(st: TimelineState, key: string): number {
  const w = st.comboWindow[key];
  if (!w) return -Infinity;
  if (!w.whileBuff) return w.until;
  const operator = key.split(">")[0];
  const ends = st.buffs.filter((b) => b.id === w.whileBuff && b.owner === operator && b.cast === undefined && b.appliedAt <= w.from).map((b) => b.expiresAt - 1);
  return Math.min(w.until, Math.max(-Infinity, ...ends));
}


/**
 * Where a combo window stands in the shared combo key's queue (engine assumption `combo-queue`; the owner, 2026-12-05:
 * "you trigger them by pressing the single shared combo key. You can only trigger them in the order they became
 * available"): the frame its icon became available, its latest opening or refresh (TimelineState.comboWindow `from`)
 * or its combo's cooldown's end, whichever is later (a window opened inside the cooldown under combo-window-cooldown
 * `trigger`). Infinity: no window.
 */
export function queueFrame(ctx: QueueContext, st: Pick<TimelineState, "comboWindow" | "readyAt">, key: string): number {
  const w = st.comboWindow[key];
  if (!w) return Infinity;
  const ready = comboReadyFrame(st, windowSkills(ctx, key));
  return Math.max(w.from, Number.isFinite(ready) ? ready : 0);
}

/** The combo icons up at a frame (the state advanced to it), oldest first: each open window whose combo is ready (queueFrame by then). */
export function iconQueue(ctx: QueueContext, st: TimelineState, frame: number): { readonly key: string; readonly at: number }[] {
  return Object.keys(st.comboWindow)
    .filter((key) => windowOpen(st, key.split(">")[0] as string, key, frame))
    .map((key) => ({ key, at: queueFrame(ctx, st, key) }))
    .filter((x) => x.at <= frame)
    .sort((a, b) => a.at - b.at);
}

/**
 * An operator's place among combo icons that came up on the same frame (in-game test 126, the owner 2026-12-06: icons
 * that come up together go by the operators' order in the team, which the game's combo priority setting changes): its
 * place in the scenario's comboPriority, else after the listed ones in team order. Lower fires first.
 */
export function comboRank(ctx: Pick<TimelineContext, "scenario">, operator: string): number {
  const listed = ctx.scenario.comboPriority ?? [];
  const at = listed.indexOf(operator);
  if (at >= 0) return at;
  const slot = ctx.scenario.team.findIndex((b) => b.operator === operator);
  return listed.length + (slot >= 0 ? slot : ctx.scenario.team.length);
}

/**
 * The combo windows a press of this combo would fire first at a frame (the state advanced to it), by engine assumption
 * `combo-queue`: none under `free`; under `queue` another operator's icon up then that became available before this
 * one's (iconQueue), or on the same frame for an operator ahead of it in the combo priority (comboRank: in-game test
 * 126); under `stack` one that became available after it (a tie no order). An operator's own windows don't queue
 * against each other (one icon per operator), and a combo without a window (Camille's Hunter Pursuit, on the battle
 * skill's button) isn't the key's press: none is ahead of it. A press waits until they're gone (gatesFrom). None in a replayed fight
 * (the log check's): the log decides which combo was pressed when, and the replay's windows aren't the game's icons
 * (open-problems "Time gates" item 9); round 55, the default `queue` moved c77c's replay through gatesFrom's starts.
 */
export function windowsAhead(ctx: TimelineContext, st: TimelineState, operator: string, skillId: string, frame: number): string[] {
  if (ctx.replayed || !needsWindow(ctx, operator, kitSkill(ctx, operator, skillId))) return [];
  const order = engineReading(ctx.scenario, "combo-queue");
  if (order === "free") return [];
  const mine = queueFrame(ctx, st, windowKey(ctx, operator, skillId));
  const rank = comboRank(ctx, operator);
  return iconQueue(ctx, st, frame)
    .filter((x) => {
      const other = x.key.split(">")[0] as string;
      if (other === operator) return false;
      if (order === "stack") return x.at > mine;
      return x.at < mine || (x.at === mine && comboRank(ctx, other) < rank);
    })
    .map((x) => x.key);
}

/**
 * The first frame from `frame` on at which no ultimate's cinematic runs: an ultimate starts no earlier (engine assumption
 * ultimate-in-stop, `waits`). Not in a replayed fight (the log check's): the log decides when a cast was.
 */
export function showOver(ctx: TimelineContext, st: TimelineState, frame: number): number {
  return st.showUntil <= frame || ctx.replayed || engineReading(ctx.scenario, "ultimate-in-stop") === "overlaps" ? frame : st.showUntil;
}

/** Whether a combo skill needs a window to be cast: one of its own, or its operator's when a trigger opens one; not one cast without it (KitSkill.comboWindow false). */
export function needsWindow(ctx: TimelineContext, operator: string, skill: KitSkill): boolean {
  if (skill.kind !== "combo" || skill.comboWindow === false) return false;
  return ownWindowSkills(ctx, operator).has(skill.skillId) || hasComboTrigger(ctx, operator);
}

/** The real frame of an action's skill frame `x`: from its start, less what its jumps skipped (a skipped frame is its jump's). */
export function actionFrame(cur: Acting, x: number): number {
  let f = cur.frame + x;
  if (!cur.skips) return f;
  for (const j of cur.skips) {
    if (x <= j.from) continue;
    if (x < j.to) return j.at;
    f -= j.length;
  }
  return f;
}

/** The chain's steps for an operator: the next one, then its alternatives. */
function chainSteps(st: TimelineState, operator: string): readonly ChainStep[] {
  const c = st.chainNext[operator];
  return c ? [c, ...(c.alternatives ?? [])] : [];
}

/**
 * The first skill frame of a window [from, to] the playhead plays, given the
 * jumps its cast took: frames a jump skipped are never played, so a window
 * wholly inside a skipped segment is null (closed) and one that starts
 * inside it opens at the jump's target.
 */
function windowReached(cur: Acting, from: number, to: number): number | null {
  let f = from;
  for (const k of cur.skips ?? []) {
    if (!(f > k.from && f < k.to)) continue;
    if (to < k.to) return null;
    f = k.to;
  }
  return f;
}

/** An action's exclusive frame, in skill frames: MarkCanInterrupt past the first mark no taken jump skipped, the cast counts as past it. */
function exclusiveOf(ct: SkillTiming, cur: Acting): number {
  const mark = (ct.interruptibleFrom ?? []).find((m) => !(cur.skips ?? []).some((k) => m > k.from && m < k.to));
  return mark !== undefined ? Math.min(ct.exclusiveFrames, mark) : ct.exclusiveFrames;
}

/** The skill frame from which an action no longer holds what doesn't outrank it: its exclusive frame, or its end. */
function freeAt(ctx: TimelineContext, cur: Acting): number {
  const ct = timingOf(ctx, cur.skill);
  return Math.min(ct.durationFrames, exclusiveOf(ct, cur));
}

/** When an action comes to that frame (freeAt), or came to it, by its operator's clock as the stops so far have moved it. */
export const freeFrom = (ctx: TimelineContext, cur: Acting): number => actionFrame(cur, freeAt(ctx, cur));

/**
 * The frame from which an operator's current action no longer holds what
 * doesn't outrank it (freeAt), at least the state's frame: for a driver
 * that doesn't cancel a skill with a dive's jump (search.ts).
 */
export function exclusiveUntil(ctx: TimelineContext, state: TimelineState, operator: string): number {
  const cur = state.acting[operator];
  if (!cur || cur.auto) return state.frame;
  return comesTo(state, operator, cur, state.frame)(freeAt(ctx, cur));
}

/**
 * The earliest frame from `base` at which an operator may start a skill,
 * given its current action: once that's over, inside a window of it that
 * lists the skill, at once if it has no windows or the skill outranks it,
 * else from its exclusive frame. A basic-attack chain step only while the
 * chain points at it; another basic attack not while the chain points
 * elsewhere (the input would resolve to the step). `mapped`: what the
 * operator's basic-attack input is at the start (KitBuff.basicAttack), if
 * a buff maps it.
 */
function actionGate(ctx: TimelineContext, st: TimelineState, operator: string, skillId: string, base: number, mapped?: string): { frame: number } | { error: string } {
  const next = kitSkill(ctx, operator, skillId);
  const nt = timingOf(ctx, skillId);
  const steps = chainSteps(st, operator);
  let frame = base;
  // A teammate's own attack doesn't hold the operator's own casts (teammates.ts).
  const cur = st.acting[operator]?.auto ? undefined : st.acting[operator];
  if (cur) {
    const ct = timingOf(ctx, cur.skill);
    const comes = comesTo(st, operator, cur, frame);
    const options = [comes(freeAt(ctx, cur))];
    if (priorityOf(nt) > priorityOf(ct)) options.push(frame);
    ct.windows.forEach((w, i) => {
      // A conditional window only if its kit condition held at the cast; only from the first frame the playhead plays.
      // An entry naming another operator's skill opens nothing (Mi Fu's dive landing lists Ember's attack1: a data quirk).
      if (!w.skills.includes(skillId) || (w.conditional && !cur.windows?.includes(i))) return;
      const from = windowReached(cur, w.from, w.to);
      if (from === null) return;
      const open = comes(from);
      if (skillFrameAt(st, operator, cur, open) <= w.to) options.push(open);
    });
    frame = Math.min(...options);
    // Frozen in its own hit-stop, the operator casts nothing before its end: in the development logs 4 of the 87 battle
    // skills after a hit with a stop of 4 frames or more start inside it, and of the combos none of 68 and 15 of the 18
    // after Laevatain's one of 20, in its last third (scripts/probes/hitstop/chain-offsets.ts). An ultimate isn't held,
    // nor a dodge: 12 cases of the one and no log of the other don't say (assumed).
    if (next.kind !== "ultimate") frame = Math.max(frame, cur.stoppedUntil ?? frame);
  }
  if (next.kind === "basic" && nt.specification === 1 && mapped !== undefined) {
    // A buff maps the attack input: only that skill, as a chain head (no chain window defers or gates it).
    if (mapped !== skillId) return { error: `${skillId}: the basic-attack input is ${mapped} while a buff maps it` };
  } else if (next.kind === "basic" && nt.specification === 1) {
    if (next.chainStep) {
      const own = steps.filter((c) => c.skill === skillId);
      if (!own.length) return { error: `${skillId} is a basic-attack chain step, and the chain isn't at it` };
      // The first of its windows still open.
      const open = own.find((c) => Math.max(frame, c.from) <= c.until);
      if (!open) return { error: `${skillId}: the chain's window for it closes at frame ${Math.max(...own.map((c) => c.until))}` };
      frame = Math.max(frame, open.from);
    } else {
      // An attack input in one of the chain's windows becomes that window's step: a chain head waits for the window's
      // end, not for the chain's (ChainStep.windowEnd). The first step's input is kept from the cast on: every attack's
      // ComboCacheAction for it begins before its skill is free (tests/skill-timing-data.test.ts; Perlica's attack 1 is free a
      // frame before its window: round 129). A later one's from its window.
      const inWindow = steps.find((c, i) => c.skill !== skillId && (i === 0 || c.from <= frame) && frame <= (c.windowEnd ?? c.until));
      if (inWindow) return actionGate(ctx, st, operator, skillId, (inWindow.windowEnd ?? inWindow.until) + 1, mapped);
    }
  }
  return { frame };
}

/** Whether a skill cast at `frame` runs beside its operator's current action (KitSkill.beside: `true` always, a predicate by the state). */
export function besideAt(ctx: TimelineContext, skill: Pick<KitSkill, "beside" | "skillId">, operator: string, st: TimelineState, frame: number): boolean {
  if (skill.beside === undefined) return false;
  if (skill.beside === true) return true;
  return decide(skill.beside, evalContext(ctx.data, ctx.builds.get(operator) as Build, panelAt(ctx, operator, frame), skill.skillId, situationAt(ctx, operator, st, frame)));
}

/**
 * The chain's next step after a cast: a basic attack's window that lists a basic attack; kept for a moment by skills
 * that don't interrupt the chain, cleared by others. `openWindows`: its conditional windows open at this cast (Acting.windows).
 */
export function chainAfter(ctx: TimelineContext, st: TimelineState, operator: string, skill: KitSkill, frame: number, openWindows: readonly number[] = []): TimelineState["chainNext"] {
  const t = timingOf(ctx, skill.skillId);
  const at = (x: number) => frame + x;
  const { [operator]: prev, ...rest } = st.chainNext;
  if (skill.kind === "basic" && t.specification === 1) {
    const kit = ctx.kits.get(operator);
    const found: ChainStep[] = [];
    t.windows.forEach((w, i) => {
      if (w.conditional && !openWindows.includes(i)) return;
      // Only a chain step (attack2…) continues the chain; a window listing the skill itself or another chain head doesn't;
      // with an input mapping (ComboCacheAction), only a step it maps the attack input to.
      const step = w.skills.find((id) => kit?.skills.some((s) => s.skillId === id && s.kind === "basic" && s.chainStep) && (!t.inputMap || t.inputMap.includes(id)));
      if (step) found.push({ skill: step, from: at(w.from), until: at(w.to) });
    });
    // The chain goes on while the step's action runs, not only inside its window (round 69): the window is the earliest
    // the next step may start (it cuts the step there); past it the next attack input is still the next step, which then
    // starts once the step's uncuttable frames are over. The development logs: of the logged basic presses after their
    // step's window had ended, 448 were the next step and 68 a chain head (a dash's reset, which no log records) while
    // the step's action ran, 5 the next step and 12 a chain head after it ended (scripts/probes/timing/lock-roots.ts
    // --chains). A step whose timing picks between two next steps (a later window listing another one) keeps its window.
    // A chain head named past the window still starts then (ChainStep.windowEnd: the reset the engine had before).
    const steps = found.map((c, i) => (found.slice(i + 1).some((d) => d.skill !== c.skill) || at(t.durationFrames) <= c.until ? c : { ...c, until: at(t.durationFrames), windowEnd: c.until }));
    const [first, ...alternatives] = steps;
    return first ? { ...rest, [operator]: { ...first, ...(alternatives.length ? { alternatives } : {}) } } : rest;
  }
  // dontInterruptCombo: the next attack still continues the chain up to 1 s after this skill's exclusive time (Endaxis: OffsetCacheTime).
  // The step that was next is kept (not its alternatives by timing: the timing is gone).
  if (t.keepsChain && prev && prev.until >= frame) return { ...rest, [operator]: { skill: prev.skill, from: frame, until: at(t.exclusiveFrames) + CHAIN_CACHE_FRAMES } };
  return rest;
}

/**
 * ownHitsLanded's last answer per state, with its operator: a state is never changed, so its answer is fixed (round 65:
 * the rule driver asks it about every basic attack its attack input may be, on one state, at every frame it visits).
 */
const ownHitsLandedCache = new WeakMap<TimelineState, { readonly operator: string; readonly frame: number }>();

/** The frame by which an operator's current cast has landed its hits, and run its awaited delayed actions, that an interrupt would cancel. */
export function ownHitsLanded(st: TimelineState, operator: string): number {
  // A teammate's own attack is cut at once (teammates.ts).
  if (st.acting[operator]?.auto) return 0;
  const kept = ownHitsLandedCache.get(st);
  if (kept !== undefined && kept.operator === operator) return kept.frame;
  const cast = st.acting[operator]?.cast ?? st.casts.findLastIndex((c) => c.operator === operator);
  // An end on its timeline that comes before any jump (InterruptCurSkillAction) drops what lies past it: nothing there to
  // wait for on this path (Snowshine's bash, reached only through her counter's jump; a jump an attack sets off is judged again).
  // (In loops, round 65: the cast's first jump, and whether it has any.)
  let next: PendingJump | null = null;
  for (const x of st.scheduled) if (x.kind === "jump" && ofCast(x, operator, cast) && (next === null || x.frame < next.frame)) next = x;
  const until = next?.end ? next.frame : Infinity;
  let last = 0;
  // What a jump still due on the cast will skip never happens, so nothing waits for it either (batch 3 S2: Wulfgard's plain
  // battle skill launches no frame-141 shot past its 117 → 247 jump).
  const skipped = next !== null ? skippedByJumps(st, operator, cast) : undefined;
  // A detached hit is the cast's own until its launch: interrupting before it would cancel it.
  for (const x of st.scheduled) {
    if (!ofCast(x, operator, cast)) continue;
    if (x.kind !== "hit" && !(x.kind === "action" && (x.awaited || x.launchAt !== undefined))) continue;
    const f = castBound(x);
    if (f <= until && !(skipped !== undefined && skipped(f))) last = Math.max(last, f);
  }
  ownHitsLandedCache.set(st, { operator, frame: last });
  return last;
}

/**
 * Whether a cast's jumps still to come skip a real frame (as takeJump drops
 * what falls in the skipped frames); a jump inside an earlier one's skipped
 * frames isn't reached.
 */
function skippedByJumps(st: TimelineState, operator: string, cast: number): (frame: number) => boolean {
  const spans: { readonly at: number; readonly until: number }[] = [];
  for (const j of ofKind(st.scheduled, "jump").filter((x) => ofCast(x, operator, cast) && !x.end).sort((a, b) => a.frame - b.frame)) {
    if (spans.some((s) => j.frame > s.at && j.frame < s.until)) continue;
    spans.push({ at: j.frame, until: j.frame + j.to - j.from });
  }
  return (frame) => spans.some((s) => frame > s.at && frame < s.until);
}

/**
 * An action's playhead at a real frame, in skill frames: real frames since its start plus what its jumps skipped. Inside a
 * stop that isn't the frame its skill is on, as a stop moves the start at once: `skillFrameAt` is what a rule, a view or a
 * probe asks. takeJump alone wants this one, for how far a hold has put the action behind its jump.
 */
export function playheadOf(cur: Acting, frame: number): number {
  return frame - cur.frame + (cur.skips ?? []).filter((k) => k.at <= frame).reduce((t, k) => t + k.length, 0);
}

/**
 * Whether an attack on the operator now would set off its current skill's counter: an `attacked` trigger with a
 * `jump` of this skill in range, or a range of the skill the operator doesn't dodge in (KitSkill.noDodge).
 */
export function counters(ctx: TimelineContext, st: TimelineState, operator: string, cur: Acting, frame: number): boolean {
  const p = skillFrameAt(st, operator, cur, frame);
  const guard = ctx.kits.get(operator)?.skills.find((s) => s.skillId === cur.skill)?.noDodge;
  if (guard && p >= guard[0] && p < guard[1]) return true;
  return (ctx.kits.get(operator)?.triggers ?? []).some(
    (t) => t.on.event === "attacked" && t.by === "self" && t.do.some((x) => x.kind === "jump" && x.skill === cur.skill && p >= x.from && p < x.until),
  );
}

/**
 * Which gate of the operator's running action holds a start of `skillId` from `frame`, in words, and the frame it
 * gives (views only: the log replay's INSIDE line). The options actionGate weighs (the action's end, its uncuttable
 * frames, the priority, each window that lists the skill), the one it takes, then a channel that holds its kind off,
 * a cantCastSkill one or one that forbids it (afterCantCast), on top: round 23, the break-combo report point 1 (458b's two INSIDE lines named "its uncuttable
 * frames" where a channel to frame 119 and a skillSpecification of 0 held them; an hour in the raw data).
 */
export function startGateWords(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number, until?: number): { readonly frame: number; readonly words: string } {
  const cur = state.acting[operator];
  if (!cur || cur.auto) return { frame, words: "no running action of its own holds it" };
  const [ct, nt] = [timingOf(ctx, cur.skill), timingOf(ctx, skillId)];
  const comes = comesTo(state, operator, cur, frame);
  const ex = exclusiveOf(ct, cur);
  const [pn, pc] = [priorityOf(nt), priorityOf(ct)];
  const rank = `priority ${pn} (skillSpecification ${nt.specification}) against its ${pc} (${ct.specification})`;
  const options: { frame: number; words: string }[] = [
    { frame: comes(ct.durationFrames), words: `${cur.skill}'s end (its frame ${ct.durationFrames})` },
    { frame: comes(ex), words: `${cur.skill}'s uncuttable frames to its frame ${ex}${ex !== ct.exclusiveFrames ? ` (a MarkCanInterrupt; exclusiveFrame ${ct.exclusiveFrames})` : ""}, ${rank}` },
  ];
  if (pn > pc) options.push({ frame, words: `its ${rank}: it outranks the running action` });
  ct.windows.forEach((w, i) => {
    if (!w.skills.includes(skillId)) return;
    if (w.conditional && !cur.windows?.includes(i)) {
      options.push({ frame: Infinity, words: `window ${i} (frames ${w.from}–${w.to}), conditional and shut at this cast` });
      return;
    }
    const from = windowReached(cur, w.from, w.to);
    if (from === null) return;
    const open = comes(from);
    if (skillFrameAt(state, operator, cur, open) <= w.to) options.push({ frame: open, words: `window ${i} of ${cur.skill} (its frames ${w.from}–${w.to})` });
  });
  const best = options.reduce((a, b) => (b.frame < a.frame ? b : a));
  const kind = kitSkill(ctx, operator, skillId).kind;
  const holds = channelHolds(ctx, state, operator, kind);
  const channel = [...ct.channels].sort((a, b) => a.from - b.from).filter((c) => holds(c) && pastChannel(state, operator, cur, c, best.frame) > best.frame);
  const last = channel.at(-1);
  const after = afterCantCast(ctx, state, operator, best.frame, kind);
  const windows = ct.windows.some((w) => w.skills.includes(skillId)) ? "" : "; no window of it lists the skill";
  const own = `${best.words}${windows}${last ? `; then ${last.cantCastSkill ? "a cantCastSkill channel" : `the frames without a ${kind} skill`} of ${cur.skill} to its frame ${last.to}${last.finisher ? " (a finisher's disable-cast)" : ""}` : ""}`;
  // A later start than the running action allows (`until`, earliestStart's): one of startFrom's other gates.
  if (until === undefined || until <= after) return { frame: after, words: own };
  const then = advance(ctx, state, Math.max(state.frame, until - 1));
  const costs = skillCosts(ctx, operator, skillId, until - 1);
  const skill = kitSkill(ctx, operator, skillId);
  const later = Math.ceil(state.readyAt[skillId] ?? 0) >= until
    ? `its cooldown, ready at frame ${Math.ceil(state.readyAt[skillId] ?? 0)}`
    : needsWindow(ctx, operator, skill) && !windowOpen(then, operator, windowKey(ctx, operator, skillId), until - 1)
      ? `its combo window, shut until then${windowWords(state, operator, skillId, windowKey(ctx, operator, skillId), Math.ceil(state.readyAt[skillId] ?? 0))}${ownSlowdownWords(nt, until - frame)}`
      : spAt(then, until - 1) < spCostAt(ctx, then, operator, costs, until - 1) - 1e-6
        ? "its SP cost, reached then"
        : kind !== "ultimate" && (then.acting[operator]?.stoppedUntil ?? 0) >= until
          ? "its operator's own hit-stop, over then"
          : kind === "ultimate" && showOver(ctx, state, frame) >= until
            ? "another's ultimate, whose cinematic runs until then"
            : "a later gate (the running action's own hits, a jump or end on its way, the attack input's mapping)";
  return { frame: until, words: `${later}; the running action alone would let it start at ${after === frame ? "once" : `frame ${after}`} (${own})` };
}

/**
 * The operator's running action on the path its cast will play (views only; round 44, the round-43-time-gates report
 * point 1): the jumps it took (Acting.skips) and those still due on its cast (state.scheduled's PendingJump, in frame
 * order; one inside an earlier planned jump's skipped part is never reached, as skippedByJumps and drivers.ts
 * replayCast have it); an end, or a jump to a follow-up (`then`: a dive's), ends it there, as a skip to its last
 * frame. A later jump moves sooner by what the planned ones before it skip (jumpCast), a pinned one stays; a pinned end
 * (the log replay's tail cut) is left out. A hold not applied yet still moves its frames later: the state doesn't know it.
 */
export function plannedAction(ctx: TimelineContext, state: TimelineState, operator: string): Acting | undefined {
  const cur = state.acting[operator];
  if (!cur || cur.auto) return cur;
  const cast = cur.cast ?? state.casts.findLastIndex((c) => c.operator === operator);
  const due = ofKind(state.scheduled, "jump").filter((j) => ofCast(j, operator, cast)).sort((a, b) => a.frame - b.frame);
  if (!due.length) return cur;
  const duration = timingOf(ctx, cur.skill).durationFrames;
  const taken = cur.skips ?? [];
  const skips = [...taken];
  let shift = 0;
  for (const j of due) {
    // A pinned end is the log replay's tail cut (drivers.ts replayCast `endsAt`: after the cast's last logged landing),
    // not the kit's path: the lock stays the kit's, as the press after it may be what cut it.
    if (j.end && j.pinned) continue;
    // Never reached: an earlier planned jump skips it, an end as well as a jump (Rossi's battle skill jumps 37 → 215, past
    // the end at 214 of the path without it).
    if (skips.slice(taken.length).some((k) => j.from > k.from && j.from < k.to)) continue;
    const at = j.pinned ? j.frame : j.frame - shift;
    if (j.end || j.then !== undefined) {
      const p = playheadOf({ ...cur, skips }, at);
      if (p < duration) skips.push({ from: p, to: duration, at, length: duration - p });
      break;
    }
    skips.push({ from: j.from, to: j.to, at, length: j.to - j.from });
    shift += j.to - j.from;
  }
  return skips.length === taken.length ? cur : { ...cur, skips };
}

/**
 * The lock an operator's running action puts on a start of `skillId` from `frame`, on the path its cast will play
 * (plannedAction: its jumps and ends still due taken), in words (startGateWords): the one rule a view asks "was this
 * press early" with (round 44, the round-43-time-gates report point 1: gatesview.ts rebuilt it from states with a
 * stand-in context, and a jump taken only after the press read as no jump). BuffReplay.gateAt follows it through the
 * holds the replay applied later.
 */
export function lockOnSkill(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): { readonly frame: number; readonly words: string } {
  const planned = plannedAction(ctx, state, operator);
  const st = planned && planned !== state.acting[operator] ? { ...state, acting: { ...state.acting, [operator]: planned } } : state;
  return startGateWords(ctx, st, operator, skillId, frame);
}

/**
 * What a shut combo window last saw, for startGateWords (views only; the combo-windows task, 2026-11-28): the window's
 * last opening and its end, the skill's last cast, and the latest event its trigger saw (TimelineState.comboTrigger:
 * only those with an element or a physical status), and whether the cooldown kept it shut: one past the last opening
 * and the last cast is one the cooldown kept shut (the combo ready only at `ready`).
 */
function windowWords(state: TimelineState, operator: string, skillId: string, key: string, ready: number): string {
  const w = state.comboWindow[key];
  const t = state.comboTrigger[key];
  const last = state.casts.findLast((c) => c.operator === operator && c.skill === skillId)?.frame;
  const parts: string[] = [];
  if (w) parts.push(`last open frames ${w.from}–${Number.isFinite(w.until) ? w.until : "…"}${w.whileBuff ? ` while ${w.whileBuff}` : ""}`);
  if (last !== undefined) parts.push(`last cast at frame ${last}`);
  const after = Math.max(w?.from ?? -1, last ?? -1);
  if (!t) parts.push("no trigger with an element or a physical status recorded");
  else if (t.frame > after) parts.push(`a trigger at frame ${t.frame} (${t.source.kind === "infliction" ? `${t.source.element} infliction` : t.source.status}) the cooldown kept shut (ready at frame ${ready})`);
  else parts.push(`no trigger with an element or a physical status since (the latest at frame ${t.frame})`);
  return `: ${parts.join("; ")}`;
}

/**
 * Whether a start `late` frames later falls inside the skill's own slow-down from its frame 0, and how much of the
 * world's time runs by then (its scales summed), for startGateWords: a combo whose window opens there was pressed at
 * the world moment its opener landed, which the log batched into the slow-down (the combo-windows task, 2026-11-28:
 * 12 of the development logs' 13 combo-window INSIDE lines but Typhoeus's; docs/open-problems.md "Combo windows").
 */
function ownSlowdownWords(t: SkillTiming, late: number): string {
  const own = t.slowdowns.find((s) => s.from === 0 && late <= s.scales.length);
  if (!own) return "";
  const world = own.scales.slice(0, late).reduce((a, x) => a + x, 0);
  return `; that is ${late} frame(s) into its own slow-down (${own.scales.length} frames), ${world.toFixed(2)} frame(s) of the world's time: an opener logged inside it, landed at the press`;
}

/**
 * The frame of its skill an operator's action is on. A stop moves the action's start and the jumps it took by all it
 * takes at once, so its playhead falls back and climbs again: where the action really is, is the playhead as much later
 * as the running stops are still to take (round 129; every question about now asks this one since round 134). Its own
 * hit-stop isn't among them: while one runs only an ultimate starts, whatever the frame (actionGate).
 */
export function skillFrameAt(st: TimelineState, operator: string, cur: Acting, frame: number): number {
  return playheadOf(cur, frame + Math.round(stillToTake(st.slowdowns, operator, cur.cast ?? -1, frame)));
}

/** When an operator's action comes to a frame of its skill, asked at `frame`: at once where it has come to it already. */
export function comesTo(st: TimelineState, operator: string, cur: Acting, frame: number): (x: number) => number {
  const now = skillFrameAt(st, operator, cur, frame);
  const held = st.slowdowns.some((s) => s.start + s.scales.length > frame);
  return (x) => {
    if (now >= x) return frame;
    let after = actionFrame(cur, x);
    if (!held) return after;
    // In a slow-down it may come to it before the whole of that is taken; it never falls back from it.
    for (let before = frame; after - before > 1; ) {
      const f = Math.floor((before + after) / 2);
      if (skillFrameAt(st, operator, cur, f) >= x) after = f;
      else before = f;
    }
    return after;
  };
}

/** The first frame from `frame` on outside a channel of an operator's action. */
function pastChannel(st: TimelineState, operator: string, cur: Acting, channel: { readonly from: number; readonly to: number }, frame: number): number {
  return skillFrameAt(st, operator, cur, frame) < channel.from ? frame : comesTo(st, operator, cur, frame)(channel.to);
}

/**
 * Which channels of an operator's action hold a cast of this kind: a cantCastSkill one any, but a finisher's
 * disable-cast buff no ultimate (engine assumption finisher-ultimate, `cuts`: the ultimate cuts the finisher, its hits
 * still to come with it), and one that `forbids` some kinds those alone, a `whileControlled` one only of whom the
 * player controls.
 */
function channelHolds(ctx: TimelineContext, state: TimelineState, operator: string, kind: SkillType | undefined): (c: SkillTiming["channels"][number]) => boolean {
  const through = kind === "ultimate" && engineReading(ctx.scenario, "finisher-ultimate") === "cuts";
  return (c) => (!c.whileControlled || state.controlled === operator) && ((c.cantCastSkill && !(through && c.finisher)) || (kind !== undefined && c.forbids?.includes(kind) === true));
}

/** The first frame at or after `frame` outside the channels of the operator's current skill that hold a cast of this kind. */
export function afterCantCast(ctx: TimelineContext, state: TimelineState, operator: string, frame: number, kind?: SkillType): number {
  const cur = state.acting[operator];
  if (!cur || cur.auto) return frame;
  const holds = channelHolds(ctx, state, operator, kind);
  let f = frame;
  for (const c of [...timingOf(ctx, cur.skill).channels].sort((a, b) => a.from - b.from)) {
    if (holds(c)) f = pastChannel(state, operator, cur, c, f);
  }
  return f;
}

/**
 * The earliest frame an action could start from the current state, or a
 * reason it can't. When the operator's kit can end its own action
 * (`endAction`), the action the gate waits on may end sooner: then it's
 * judged from the frame that happens.
 *
 * `action.at` is a lower bound, not "exactly then": the gates may move the
 * start later (a battle skill holding the input until an idle hover ends).
 * Whether it can start at exactly a frame: canStartAt.
 */
export function earliestStart(ctx: TimelineContext, state: TimelineState, action: RotationAction): { frame: number } | { error: string } {
  // A start not before a later frame (`at`) is judged on the state then: everything due by that frame happens whatever
  // is pressed (the SP its hits grant, a dive's landing replacing its jump, a teammate's own attack replacing a skill), and
  // the cast would see it all (apply advances to the start). Judged on the earlier state, the gates read SP and the
  // current action as they were (2026-11-16: Si's battle skill 67 frames late, an SP grant on the way missed; Typhoeus's
  // battle skill 48 frames late after a dive). So this agrees with startsNow on the state advanced to `at` (canStartAt).
  if (action.at !== undefined && action.at > state.frame && action.at <= ctx.scenario.durationFrames) return earliestStart(ctx, advance(ctx, state, action.at), action);
  const r = startFrom(ctx, state, action);
  const cur = state.acting[action.operator];
  if (!cur || cur.auto || ("frame" in r && r.frame <= state.frame) || !mayMove(ctx, state, action.operator)) return r;
  const t = timingOf(ctx, cur.skill);
  const horizon = Math.min(ctx.scenario.durationFrames, "frame" in r ? r.frame : actionFrame(cur, t.durationFrames));
  // Over, replaced, moved on by a jump or held by a stop.
  const same = (x: TimelineState) => x.acting[action.operator]?.frame === cur.frame && x.acting[action.operator]?.skill === cur.skill && (x.acting[action.operator]?.skips?.length ?? 0) === (cur.skips?.length ?? 0);
  if (horizon <= state.frame || same(advance(ctx, state, horizon))) return r;
  // The first frame its action is over or replaced: everything before it is as the plain judgement saw it.
  let lo = state.frame;
  let hi = horizon;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (same(advance(ctx, state, mid))) lo = mid;
    else hi = mid;
  }
  // Judged again from there: the action that follows may end sooner too (Catcher's counter jumps, then ends at 194). Each round moves forward.
  return earliestStart(ctx, advance(ctx, state, hi), action);
}

/**
 * Whether an operator's current action may move from where its timing has it: end sooner (a kit's endAction or follow-up
 * cast: Purrchena's block or loop replaces the current skill; a jump or end on its timeline; a perfect dodge) or later
 * (a delayed action of its cast, its own hit-stops: Da Pan's fourth attack waits for the third's, round 91; a slow-down
 * still to come in a teammate's cast, PendingStop).
 */
function mayMove(ctx: TimelineContext, state: TimelineState, operator: string): boolean {
  return (
    ctx.kits.get(operator)?.triggers.some((t) => allActions(t.do).some((a) => a.kind === "endAction" || a.kind === "cast")) ||
    state.scheduled.some((x) => (x.kind === "jump" && x.operator === operator) || (x.kind === "stop" && x.operator !== operator) || (x.kind === "action" && ofCast(x, operator, state.acting[operator]?.cast))) ||
    (ctx.scenario.options.dodge !== undefined && state.scheduled.some((x) => x.kind === "enemyAction" && x.act === "attack"))
  );
}

/**
 * Whether earliestStart's frame is at or before `limit` (false on its error), without finding a frame past it (round 78:
 * the log replay's replayedSkill asks this of every basic attack and chain step it tries, and earliestStart's search
 * for the frame, advancing to a cooldown's or an action's end, was 42% of c77c's replay). It mirrors earliestStart step
 * by step, with two shortcuts: startFrom stops at the first gate past the limit, and the current action is followed only
 * up to the limit. The second reads the frames where the action is still the same as a prefix, as earliestStart's
 * bisection does (an action once over, replaced or moved on by a jump doesn't come back); where it can't tell
 * earliestStart's horizon (a gate past the limit or an error, the action ending before the limit) it asks earliestStart.
 */
export function startsBy(ctx: TimelineContext, state: TimelineState, action: RotationAction, limit: number): boolean {
  // Every start is at or after the state's frame.
  if (limit < state.frame) return false;
  if (action.at !== undefined && action.at > state.frame && action.at <= ctx.scenario.durationFrames) return startsBy(ctx, advance(ctx, state, action.at), action, limit);
  const r = startFrom(ctx, state, action, limit);
  const by = "frame" in r && r.frame <= limit;
  const cur = state.acting[action.operator];
  if (!cur || cur.auto || ("frame" in r && r.frame <= state.frame) || !mayMove(ctx, state, action.operator)) return by;
  const actionEnd = actionFrame(cur, timingOf(ctx, cur.skill).durationFrames);
  const duration = ctx.scenario.durationFrames;
  // earliestStart's horizon where r is its own (at or before the limit, or the same error), capped at the limit: past
  // it, the action still the same means a start past the limit.
  let until: number;
  if (by || "error" in r) until = Math.min(limit, duration, "frame" in r ? r.frame : actionEnd);
  // A gate past the limit: earliestStart's horizon is its frame (past the limit) or, on an error past it, the action's end.
  else if (actionEnd >= Math.min(limit, duration)) until = Math.min(limit, duration);
  else {
    const full = earliestStart(ctx, state, action);
    return "frame" in full && full.frame <= limit;
  }
  const same = (x: TimelineState) => x.acting[action.operator]?.frame === cur.frame && x.acting[action.operator]?.skill === cur.skill && (x.acting[action.operator]?.skips?.length ?? 0) === (cur.skips?.length ?? 0);
  if (until <= state.frame || same(advance(ctx, state, until))) return by;
  let lo = state.frame;
  let hi = until;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (same(advance(ctx, state, mid))) lo = mid;
    else hi = mid;
  }
  return startsBy(ctx, advance(ctx, state, hi), action, limit);
}

/**
 * The frame an action's gates allow from the state on (a later one or an error never comes sooner), without judging
 * whether its current action may end sooner (earliestStart). `limit`: past it, any later frame will do (gatesFrom's).
 */
export function startFrom(ctx: TimelineContext, state: TimelineState, action: RotationAction, limit = Infinity): { frame: number } | { error: string } {
  if (!ctx.builds.has(action.operator)) return { error: `${action.operator} isn't in the team` };
  let frame = Math.max(state.frame, action.at ?? 0);
  if (action.skill === "swap") {
    if (action.operator === state.controlled) return { error: `${action.operator} is already the controlled operator` };
    // Swapping doesn't stop the current action, but a channel that forbids switching does stop the swap.
    const cur = state.acting[state.controlled];
    if (cur) for (const c of timingOf(ctx, cur.skill).channels) if (c.cantSwitch) frame = pastChannel(state, state.controlled, cur, c, frame);
    return { frame };
  }
  let costs;
  try {
    if (kitSkill(ctx, action.operator, action.skill).followUpOnly) return { error: `${action.skill} is cast only by its own skill (a follow-up), not by a rotation` };
    costs = skillCosts(ctx, action.operator, action.skill, frame);
  } catch (e) {
    // Not one of the operator's skills (or one without SkillData): not legal. Anything else is a bug, and is thrown.
    if (!(e instanceof EngineError)) throw e;
    return { error: e.message };
  }
  if (costs.kind === "basic" && state.controlled !== action.operator) return { error: `${action.operator} isn't the controlled operator (swap first)` };
  // A dive (skillSpecification 6): a rotation names its landing; it starts with a jump, which only the controlled operator makes (jumpToDive).
  if (costs.timing.specification === 6) {
    const dive = ctx.data.operators[action.operator]?.dive;
    if (dive?.start === action.skill) return { error: `${action.skill} is a dive's fall: a rotation dives with ${dive.end}` };
    if (dive?.end !== action.skill) return { error: `${action.skill} is a plunging skill, not ${action.operator}'s dive` };
    if (state.controlled !== action.operator) return { error: `${action.operator} isn't the controlled operator: only it jumps (swap first)` };
  }
  // Every gate below may move the start; one that does (waiting for a combo's window above all) is judged again from
  // there with all of them, until the start stops moving (round-two review: a wait for the window wasn't re-checked).
  for (let round = 0; round < MAX_GATE_ROUNDS; round++) {
    const r = gatesFrom(ctx, state, action, costs, frame, limit);
    if ("error" in r || r.frame === frame || r.frame > limit) return r;
    frame = r.frame;
  }
  return { error: `${action.skill}: its start keeps moving as its gates are judged again (frame ${frame} after ${MAX_GATE_ROUNDS} rounds)` };
}

/** Whether a skill's kit `available` condition holds at a frame (judged on the state then); true without one. */
export function skillAvailable(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): boolean {
  const skill = kitSkill(ctx, operator, skillId);
  if (!skill.available) return true;
  // Its situation's fields computed only as the condition reads them (round 57: the buttons read this for every skill).
  return decideAt(ctx, operator, advance(ctx, state, frame), frame, skill.skillId, skill.available);
}

/**
 * The part of a skill's kit `available` condition that fails at a frame (situation.ts failedPart, on the state then),
 * or undefined where it holds or the kit has none (round 70, the round-69-team-chains report point 3): earliestStart's
 * refusal and the unaided run's words name it (`buffActive gloompurge_arcana`), not the whole condition.
 */
export function unavailableBy(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): Predicate | undefined {
  const skill = kitSkill(ctx, operator, skillId);
  if (!skill.available) return undefined;
  return failedPart(ctx, operator, advance(ctx, state, frame), frame, skill.skillId, skill.available);
}

/**
 * earliestStart's refusal of a skill its kit makes unavailable at a frame: "<skill> isn't available at frame n: <the
 * failed part> fails", the whole condition after it where the part is less than the whole.
 */
export function unavailableWords(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): string {
  const available = kitSkill(ctx, operator, skillId).available;
  const failed = unavailableBy(ctx, state, operator, skillId, frame);
  const whole = available ? JSON.stringify(available) : "no condition";
  if (!failed) return `${skillId} isn't available at frame ${frame} (${whole})`;
  return `${skillId} isn't available at frame ${frame}: ${predicateWords(failed)} fails${failed === available ? "" : ` (of ${whole})`}`;
}

/** Per context and operator: the kit's enhanced basic attacks (enhancedBasic). */
const enhancedCache = new WeakMap<TimelineContext, Map<string, readonly KitSkill[]>>();

/**
 * The enhanced basic attack the operator's attack input casts at a frame (the state advanced to it), or undefined: a
 * basic attack (skillSpecification 1) that CharGrowthTable puts in the battle skill's or the ultimate's skill group,
 * not the NormalAttack group (Laevatain's Twilight chain and Yvonne's ultimate chain in the ultimate's, Zhuang Fangyi's
 * Empyrean chain in the ultimate's, Typhoeus's aerial attacks in the battle skill's), while its kit `available` holds
 * or a buff maps the input to it (KitBuff.basicAttack: Yvonne's ultimate-end shot). The game switches the input to
 * these with a buff's SwitchModeAction (modeId `ult`, `UltMode`, `floating`) or ComboCacheAction; the Finisher is the
 * NormalAttack group's (skillSpecification 8), so none comes while the input is enhanced (the Talos Wiki's Stagger
 * article: the first basic attack "that aren't under any active enhancement effects (such as Laevatain's Twilight)";
 * in-game test 108: no logged Finisher while an operator's enhanced attacks run).
 */
export function enhancedBasic(ctx: TimelineContext, state: TimelineState, operator: string, frame: number): string | undefined {
  let byOperator = enhancedCache.get(ctx);
  if (!byOperator) enhancedCache.set(ctx, (byOperator = new Map()));
  let enhanced = byOperator.get(operator);
  if (!enhanced) {
    const groups = ctx.data.operators[operator]?.skillGroups ?? {};
    enhanced = (ctx.kits.get(operator)?.skills ?? []).filter((s) => s.kind === "basic" && ctx.data.skills[s.skillId]?.timing?.specification === 1 && (groups[s.skillId] ?? "basic") !== "basic");
    byOperator.set(operator, enhanced);
  }
  if (enhanced.length === 0) return undefined;
  const then = advance(ctx, state, frame);
  const mapped = then.buffs.find((b) => b.basicAttack !== undefined && b.owner === operator && b.cast === undefined && activeAt(b, frame))?.basicAttack;
  if (mapped !== undefined && enhanced.some((s) => s.skillId === mapped)) return mapped;
  // Only one whose kit says when it applies: a state's chain (one without a condition would block every Finisher).
  return enhanced.find((s) => s.available !== undefined && skillAvailable(ctx, then, operator, s.skillId, frame))?.skillId;
}

/** Rounds of startFrom's gates before a start that keeps moving is reported. */
const MAX_GATE_ROUNDS = 16;

/**
 * startFrom's gates from a frame on, in order: the cooldown (at a recovery rate, settled), the current skill's own hits,
 * the action gate (with the basic-attack input's mapping), a channel forbidding casts, a finisher's Stagger and plain
 * attack input (enhancedBasic), the SP cost
 * (waited for), availability, ultimate energy and the combo window (waited for: the first frame at which anything is due
 * that opens it). The frame they give, or an error; startFrom judges again from a frame that moved.
 *
 * `limit`: a frame past which the answer only has to say "later" (startsNow asks about the state's own frame): once the
 * start has moved past it, the frame it reached is returned at once, without the gates after it, which judge it on the
 * state advanced there (the input's mapping, the SP cost, availability, energy, the window). After the cooldown's gate
 * every gate only moves the start later, so the full judgement would give that frame or a later one, or an error.
 */
function gatesFrom(ctx: TimelineContext, state: TimelineState, action: RotationAction, costs: ReturnType<typeof skillCosts>, start: number, limit = Infinity): { frame: number } | { error: string } {
  let frame = start;
  // (A cooldown run at a recovery rate may end within a frame: the skill is ready from the next whole one.)
  frame = Math.max(frame, Math.ceil(state.readyAt[action.skill] ?? 0));
  // A combo cooldown at a recovery rate (attribute 93) follows the rate buffs, which may change before it ends: judged on the state then.
  if (ctx.comboRates && costs.kind === "combo") {
    let settled = false;
    for (let i = 0; i < 8 && !settled; i++) {
      // (No end, Infinity, at a rate of 0: read at the fight's end. Advanced to Infinity, the state never came back: the
      // teammates' own attacks go on, round 89.)
      const by = Number.isFinite(frame) ? frame : Math.max(state.frame, ctx.scenario.durationFrames);
      const r = Math.max(state.frame, action.at ?? 0, Math.ceil(advance(ctx, state, by).readyAt[action.skill] ?? 0));
      settled = r === frame;
      frame = r;
    }
    if (!Number.isFinite(frame)) return { error: `${action.skill}: its cooldown doesn't end (recovery rate 0)` };
    // As the SP and input-mapping loops below: one that doesn't settle is reported, not taken as it stands.
    if (!settled) return { error: `${action.skill}: its cooldown's end keeps moving with the recovery-rate buffs on the way (frame ${frame} after 8 rounds)` };
  }
  if (costs.kind === "ultimate") frame = showOver(ctx, state, frame);
  if (frame > limit) return { frame };
  // Without a time, an action waits for the current skill's own hits (interrupting would cancel them); with one, it may
  // interrupt. A skill that runs beside the current one cancels nothing, so it doesn't wait.
  const beside = besideAt(ctx, kitSkill(ctx, action.operator, action.skill), action.operator, state, frame);
  if (action.at === undefined && !beside) frame = Math.max(frame, ownHitsLanded(state, action.operator));
  if (frame > limit) return { frame };
  // What the basic-attack input is at the start (a buff that maps it: KitBuff.basicAttack), judged again where the start moves.
  const mappedAt = (f: number) => {
    if (!ctx.inputBuffs || costs.kind !== "basic" || costs.timing.specification !== 1) return undefined;
    return advance(ctx, state, f).buffs.find((b) => b.basicAttack !== undefined && b.owner === action.operator && b.cast === undefined && activeAt(b, f))?.basicAttack;
  };
  let mapped = mappedAt(frame);
  let gate = actionGate(ctx, state, action.operator, action.skill, frame, mapped);
  // (actionGate never gives a frame before the one it's asked from.)
  if ("frame" in gate && gate.frame > limit) return gate;
  for (let i = 0; i < 4 && "frame" in gate && mappedAt(gate.frame) !== mapped; i++) {
    mapped = mappedAt(gate.frame);
    gate = actionGate(ctx, state, action.operator, action.skill, gate.frame, mapped);
  }
  if ("error" in gate) return gate;
  if (mappedAt(gate.frame) !== mapped) return { error: `${action.skill}: what the basic-attack input maps to changes at frame ${gate.frame}` };
  frame = gate.frame;
  // A channel that forbids casting holds the casts of its operator it is for (channelHolds), whatever their priority.
  frame = afterCantCast(ctx, state, action.operator, frame, costs.kind);
  if (frame > limit) return { frame };
  // A finisher only on a Staggered enemy, once per stagger, and only while the attack input isn't an enhanced basic attack.
  if (costs.timing.specification === 8) {
    const then = advance(ctx, state, frame);
    if (!isStaggered(then, frame) || then.stagger.finisherUsed) return { error: `${action.skill} is a finisher: the enemy isn't Staggered (or this stagger's finisher is used) at frame ${frame}` };
    const enhanced = enhancedBasic(ctx, then, action.operator, frame);
    if (enhanced !== undefined) return { error: `${action.skill} is a finisher: the attack input is the enhanced ${enhanced} at frame ${frame}` };
  }
  // Its SP cost at the start (attribute 45 of the caster's buffs then: judged again where the start moves).
  const costAt = (f: number) => spCostAt(ctx, ctx.costBuffs ? advance(ctx, state, f) : state, action.operator, costs, f);
  let spCost = costAt(frame);
  for (let i = 0; i < 4; i++) {
    if (spCost > SP.max) return { error: `${action.skill} costs ${spCost} SP, more than the maximum` };
    // Wait for SP: regen is linear after the pause, or comes in ticks (engine assumption sp-regen), on raw time.
    const spThen = spAt(state, frame);
    if (spThen >= spCost) break;
    frame = spReachedAt(state, frame, spCost);
    if (frame > limit) return { frame };
    const again = costAt(frame);
    if (again === spCost) break;
    spCost = again;
  }
  if (spAt(state, frame) < spCost - 1e-6) return { error: `${action.skill}: its SP cost keeps changing as it waits for SP (${spCost} at frame ${frame})` };
  if (frame > ctx.scenario.durationFrames) return { error: `${action.skill} can't start before the fight ends` };
  // Energy, combo windows and states change only as hits land, so check them as they'll be at the start frame.
  const skill = kitSkill(ctx, action.operator, action.skill);
  if (!skillAvailable(ctx, state, action.operator, action.skill, frame)) return { error: unavailableWords(ctx, state, action.operator, action.skill, frame) };
  const windowed = needsWindow(ctx, action.operator, skill);
  if (costs.energyCost > 0 || windowed) {
    const then = advance(ctx, state, frame);
    if (costs.energyCost > 0 && (then.energy[action.operator] ?? 0) < costs.energyCost - 1e-9) {
      return { error: `${action.skill} needs ${costs.energyCost} ultimate energy, ${(then.energy[action.operator] ?? 0).toFixed(1)} at frame ${frame}` };
    }
    if (windowed) {
      const key = windowKey(ctx, action.operator, action.skill);
      if (!windowOpen(then, action.operator, key, frame)) {
        // Not open yet: wait for whatever is due to open it (a hit already on its way, a delayed trigger action, the enemy's
        // action, a burst, a status tick, a buff's end or tick, its cooldown's end: nextEventAfter), each frame judged on the state then.
        let s = then;
        let opens: number | null = null;
        for (let f = nextEventAfter(ctx, s, frame); f !== null && f <= ctx.scenario.durationFrames; f = nextEventAfter(ctx, s, f)) {
          s = advance(ctx, s, f);
          if (windowOpen(s, action.operator, key, f)) {
            opens = f;
            break;
          }
        }
        if (opens === null) return { error: `${action.skill}: its combo trigger hasn't happened (no open window at frame ${frame})` };
        frame = opens;
      } else {
        // The shared combo key fires the queue's first icon (engine assumption combo-queue): with windows ahead of
        // this one, the press waits until they're gone (run out: nothing is pressed between), judged again from there.
        const ahead = windowsAhead(ctx, then, action.operator, action.skill, frame);
        // (A window of its own that lasts with a buff has no end but the buff's: Rossi's sequence 2, 6 s. Until round 89
        // it held every later icon for good, and in a fight with a combo-rate buff the next round of gates never ended.)
        if (ahead.length) frame = Math.max(frame, ...ahead.map((k) => windowLast(then, k))) + 1;
        if (!Number.isFinite(frame)) return { error: `${action.skill} can't start before the fight ends` };
      }
    }
  }
  return { frame };
}

/** Whether the operator's combo needs a window: some trigger of its kit opens one (for this build's modes; a window of its own skills aside). */
function hasComboTrigger(ctx: TimelineContext, operator: string): boolean {
  const panel = panelAt(ctx, operator, 0); // whether a trigger can open a window at all: judged on the fight-start panel
  const build = ctx.builds.get(operator) as Build;
  return (ctx.kits.get(operator)?.triggers ?? []).some(
    (t) => allActions(t.do).some((a) => a.kind === "openCombo" && !a.skills) && (!t.if || test(t.if, evalContext(ctx.data, build, panel, triggerSkillId(operator, t), { team: ctx.scenario.team })) !== false),
  );
}
