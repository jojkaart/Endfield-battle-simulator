// When a state can next read differently to a driver that steps over frames (the rule driver's event stepping, policy.ts;
// docs/design/rules.md "Rule-based rotations"), with nothing pressed in between.

import { FPS } from "../units.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import type { StatPanel } from "../stats.ts";
import { comboReadyFrame, cooldownEndCombos, panelAt, skillCosts, timingOf } from "./context.ts";
import { spAt, spCostExtraAt, spCostWith, spMax, spReachedAt, spRegenRate } from "./resources.ts";
import { actionFrame, pastChannel } from "./timing.ts";
import { nextEventAfter } from "./advance.ts";
import { castBound } from "./schedule.ts";
import { buttonSkills, SKILL_BUTTONS } from "./buttons.ts";

/**
 * The first frame after `frame` (the state's own, after its presses) from which anything a cue or startsNow's gates
 * read may differ, at most `until`. The state changes only as something scheduled comes due (hits, actions, the
 * enemy's, teammates' own attacks, buffs' ticks and ends, a combo's cooldown's end: nextEventAfter; one still due at `frame` runs at the next);
 * between those, what is read changes with time alone, at times the state holds: buffs' starts and ends, the enemy's
 * states' ends, Stagger's end, cooldowns, combo and chain windows, the current actions' frames (end, exclusive frame,
 * hit-stop's end, marks, windows, channels), an ultimate's cinematic's end, a detached hit's launch, the SP pause, and SP reaching one of `spLevels` or a team
 * skill's cost (from the frame before: a state advanced another way may round SP a hair differently). Early is
 * harmless; a missed frame would change a driver's run (policy.ts checks the stepping against every frame).
 */
export function nextChangeAfter(ctx: TimelineContext, st: TimelineState, frame: number, until: number, spLevels: Iterable<number> = []): number {
  // Each time read through marked (no arrow over `w` and `frame`, and no Object.values copies: round 83, they were most
  // of what this function allocated at each of its calls).
  let w = until;
  for (const x of st.scheduled) {
    w = marked(w, frame, Math.max(frame + 1, x.frame));
    w = marked(w, frame, castBound(x));
  }
  // A combo's cooldown a press at `frame` reset: its end's event is still due there, as a scheduled item would be.
  for (const op in st.comboCooling) w = marked(w, frame, Math.max(frame + 1, comboReadyFrame(st, cooldownEndCombos(ctx, op))));
  if (w === frame + 1) return w;
  w = marked(w, frame, nextEventAfter(ctx, st, frame));
  // The scenario's next clock hold (TimelineScenario.clockHolds): the state's timers move there.
  for (const h of ctx.scenario.clockHolds ?? []) {
    if (h.frame <= frame) continue;
    w = marked(w, frame, h.frame);
    break;
  }
  for (const b of st.buffs) {
    w = marked(w, frame, b.appliedAt);
    w = marked(w, frame, b.expiresAt);
  }
  const e = st.enemy;
  w = marked(w, frame, e.infliction?.expiresAt);
  w = marked(w, frame, e.vulnerable?.expiresAt);
  for (const x of e.statuses) w = marked(w, frame, x.expiresAt);
  for (const x of e.physical) w = marked(w, frame, x.expiresAt);
  if (st.stagger.until !== null) {
    w = marked(w, frame, st.stagger.until);
    w = marked(w, frame, st.stagger.until + 1);
  }
  w = marked(w, frame, st.showUntil);
  for (const k in st.readyAt) w = marked(w, frame, st.readyAt[k]);
  for (const k in st.comboWindow) {
    const v = st.comboWindow[k];
    if (!v) continue;
    w = marked(w, frame, v.from);
    w = marked(w, frame, v.until + 1);
  }
  for (const k in st.chainNext) {
    const c = st.chainNext[k];
    if (!c) continue;
    w = marked(w, frame, c.from);
    w = marked(w, frame, c.until + 1);
    for (const x of c.alternatives ?? []) {
      w = marked(w, frame, x.from);
      w = marked(w, frame, x.until + 1);
    }
  }
  for (const k in st.acting) {
    const cur = st.acting[k];
    if (!cur) continue;
    const t = timingOf(ctx, cur.skill);
    w = marked(w, frame, actionFrame(cur, t.durationFrames));
    w = marked(w, frame, actionFrame(cur, t.exclusiveFrames));
    w = marked(w, frame, cur.stoppedUntil);
    for (const m of t.interruptibleFrom ?? []) w = marked(w, frame, actionFrame(cur, m));
    for (const x of t.windows) {
      w = marked(w, frame, actionFrame(cur, x.from));
      w = marked(w, frame, actionFrame(cur, x.to + 1));
    }
    for (const x of t.channels) {
      w = marked(w, frame, actionFrame(cur, x.from));
      w = marked(w, frame, actionFrame(cur, x.to));
      w = marked(w, frame, pastChannel(st, k, cur, x, frame));
    }
  }
  w = marked(w, frame, st.spPausedUntil);
  const sp = spAt(st, frame);
  if (sp < spMax(st)) {
    const levels = new Set(spLevels);
    for (const b of ctx.scenario.team) {
      // spCostAt of each button skill, its cost attribute read once per operator (round 57: per skill, with skillCosts
      // worked out again at every call, the SP levels were most of this function's time).
      let extra: number | undefined;
      for (const costs of buttonCosts(ctx, b.operator, frame)) levels.add(costs.paysSp ? spCostWith(costs, (extra ??= spCostExtraAt(ctx, st, b.operator, frame))) : 0);
    }
    for (const level of levels) {
      if (sp >= level || level > spMax(st)) continue;
      // Under engine assumption sp-regen `ticks` the tick that reaches the level.
      w = marked(w, frame, st.spTick ? Math.max(frame + 1, spReachedAt(st, frame, level)) : Math.max(frame + 1, Math.max(frame, st.spPausedUntil) + Math.floor(((level - sp) * FPS) / spRegenRate(st)) - 1));
    }
  }
  return w;
}

/** nextChangeAfter's earliest frame so far with a time from which something may differ (a time in the past changes nothing more). */
function marked(w: number, frame: number, g: number | null | undefined): number {
  if (g === null || g === undefined || !Number.isFinite(g)) return w;
  const c = Math.ceil(g);
  return c > frame && c < w ? c : w;
}

/** Per context and operator: the skillCosts of its buttons' skills (SKILL_BUTTONS, buttonSkills), for the panel they were read on. */
const buttonCostsCache = new WeakMap<TimelineContext, Map<string, { readonly panel: StatPanel; readonly costs: readonly ReturnType<typeof skillCosts>[] }>>();

/**
 * skillCosts at a frame of every skill an operator's buttons can cast. They read the frame only through its panel
 * (panelAt: the food's end changes it), so they are kept per panel.
 */
function buttonCosts(ctx: TimelineContext, operator: string, frame: number): readonly ReturnType<typeof skillCosts>[] {
  let byOperator = buttonCostsCache.get(ctx);
  if (!byOperator) buttonCostsCache.set(ctx, (byOperator = new Map()));
  const panel = panelAt(ctx, operator, frame);
  const kept = byOperator.get(operator);
  if (kept && kept.panel === panel) return kept.costs;
  const costs = SKILL_BUTTONS.flatMap((k) => buttonSkills(ctx, operator, k).map((x) => skillCosts(ctx, operator, x.skillId, frame)));
  byOperator.set(operator, { panel, costs });
  return costs;
}
