// The skill buttons (docs/design/rules.md "Rule-based rotations", the button model): what an operator's battle-skill, combo and
// ultimate button casts at a moment. A player presses a button, not a skill ID; the kits say which skills a button can
// cast (its kind's skills that aren't follow-ups: the game's skill slot, CharGrowthTable's groups plus what a
// ChangeSkillAction switches the slot to, data gameData.ts) and when each applies (its `available` condition: Si's
// battle button casts Artful Intent, Initial Stroke while Artful Intent is up, Final Stroke with Inksoul; Liino's
// becomes End Stance in her stances; Laevatain's changes in Twilight). A combo with a window of its own (Rossi's
// sequence 2) is on the button while that window is open.

import { activeAt } from "../buffs.ts";
import { allActions } from "../events.ts";
import type { GameData, KitSkill, OperatorKit } from "../model.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { earliestStart, ownWindowSkills, skillAvailable, windowKey, windowOpen } from "./timing.ts";
import { advance } from "./advance.ts";

/**
 * The basic attacks the attack input can be for an operator: the chain's next step while it points at one, what a buff
 * maps the input to, the chain heads (basic attacks that aren't chain steps), and finishers; not the dive, which is a
 * jump (diveOf). A game rule the search and the rule driver share (moved here from the search, 2026-11-16).
 */
export function nextBasics(data: GameData, state: TimelineState, operator: string): string[] {
  const out = new Set<string>(chainSteps(state, operator, state.frame));
  // What a buff maps the attack input to (KitBuff.basicAttack), while it's active.
  for (const b of state.buffs) if (b.basicAttack && b.owner === operator && b.cast === undefined && activeAt(b, state.frame)) out.add(b.basicAttack);
  for (const id of chainHeads(data, operator)) out.add(id);
  return [...out];
}

/**
 * The chain steps the attack input points at for an operator at a frame: the chain's next step and its alternatives
 * whose window is still open then (TimelineState.chainNext `until`), in that order. Read by nextBasics and the log
 * replay's basic presses (packages/logs replayrun.ts replayedSkill).
 */
export function chainSteps(state: TimelineState, operator: string, frame: number): string[] {
  const chain = state.chainNext[operator];
  if (!chain) return [];
  const out: string[] = [];
  for (const c of [chain, ...(chain.alternatives ?? [])]) if (c.until >= frame) out.push(c.skill);
  return out;
}

/** attackInputSkill's choices beyond the state: where a start may begin, by when it must, and which steps it leaves out. */
export interface AttackInputOptions {
  /** The earliest frame a start may take (earliestStart's `at`); default the state's own. */
  readonly at?: number;
  /** The last frame a start may take (inclusive); default the fight's end. */
  readonly by?: number;
  /** Finishers too (SkillData specification 8, on a Staggered enemy) and any step of another specification; default only the plain basic attacks (specification 1). */
  readonly finishers?: boolean;
  /** A step left out (the logged step a caller has already judged). */
  readonly except?: string;
}

/**
 * The step the basic-attack input casts for an operator from a state (round 66, the round-65-unaided-friction report
 * point 3): among the steps it can be (nextBasics on the state: the chain's open step, what a buff maps the input to,
 * the chain heads, the finishers with `finishers`), the one whose earliest start (timing.ts earliestStart, from `at`)
 * comes first, the first listed on a tie; null when none starts by `by`. One rule for "what does pressing attack do
 * now": the search's filler (planning/search.ts nextBasicAttack) and the unaided simulation of the logs (packages/logs
 * unaided.ts) read it. The rule driver judges each option at its own frame (planning/policy.ts basicAttack: a finisher
 * first, startsNow), and the log replay picks the step with the logged key (replayrun.ts replayedSkill, chainSteps).
 */
export function attackInputSkill(ctx: TimelineContext, state: TimelineState, operator: string, options: AttackInputOptions = {}): { readonly skill: string; readonly frame: number } | null {
  const by = options.by ?? ctx.scenario.durationFrames;
  // The steps as the input shows them at `at` (the chain's window, a buff mapping it, then), each start judged from `state`.
  const shown = options.at !== undefined ? advance(ctx, state, Math.max(state.frame, options.at)) : state;
  let next: { skill: string; frame: number } | null = null;
  for (const skill of nextBasics(ctx.data, shown, operator)) {
    if (skill === options.except || (!options.finishers && ctx.data.skills[skill]?.timing?.specification !== 1)) continue;
    const r = earliestStart(ctx, state, { operator, skill, ...(options.at !== undefined ? { at: options.at } : {}) });
    if (!("error" in r) && r.frame <= by && (!next || r.frame < next.frame)) next = { skill, frame: r.frame };
  }
  return next;
}

/** Per kit and game data: chainHeads' list (fixed; round 65: worked out at every frame the rule driver visits). */
const chainHeadsCache = new WeakMap<OperatorKit, { readonly data: GameData; readonly heads: readonly string[] }>();

/**
 * An operator's basic attacks that start a chain, and finishers (castable only on a Staggered enemy, while the input
 * isn't an enhanced basic attack: timing.ts enhancedBasic), in kit order.
 */
function chainHeads(data: GameData, operator: string): readonly string[] {
  const kit = data.kits.operators[operator];
  if (kit === undefined) return [];
  const kept = chainHeadsCache.get(kit);
  if (kept !== undefined && kept.data === data) return kept.heads;
  const heads = kit.skills.filter((s) => {
    const spec = data.skills[s.skillId]?.timing?.specification;
    return s.kind === "basic" && ((!s.chainStep && spec === 1) || spec === 8);
  }).map((s) => s.skillId);
  chainHeadsCache.set(kit, { data, heads });
  return heads;
}

/** The controlled operator's dive (its landing skill, when its kit has it: a jump, then the plunge). */
export function diveOf(data: GameData, operator: string): string | undefined {
  const end = data.operators[operator]?.dive?.end;
  return end !== undefined && data.kits.operators[operator]?.skills.some((s) => s.skillId === end) ? end : undefined;
}

/** The three skill buttons of an operator. */
export type SkillButton = "battle" | "combo" | "ultimate";

export const SKILL_BUTTONS: readonly SkillButton[] = ["battle", "combo", "ultimate"];

/** The skills a button can cast: its kind's kit skills that aren't follow-ups (cast only by their own skill), in kit order. */
export function buttonSkills(ctx: TimelineContext, operator: string, button: SkillButton): readonly KitSkill[] {
  return (ctx.kits.get(operator)?.skills ?? []).filter((s) => s.kind === button && !s.followUpOnly);
}

/**
 * What a button shows at a frame (the state advanced to it): the skills among buttonSkills whose kit `available`
 * holds then, and a combo with a window of its own only while that window is open. The kits make these exclusive, so
 * this is one skill or none (tests/policy.test.ts checks it at every frame of the example rule runs); several mean
 * the kits' conditions overlap there, and buttonSkill picks one.
 */
export function buttonShows(ctx: TimelineContext, state: TimelineState, operator: string, button: SkillButton, frame: number): readonly string[] {
  const own = ownWindowSkills(ctx, operator);
  return buttonSkills(ctx, operator, button)
    .filter((s) => (!own.has(s.skillId) || windowOpen(state, operator, windowKey(ctx, operator, s.skillId), frame)) && skillAvailable(ctx, state, operator, s.skillId, frame))
    .map((s) => s.skillId);
}

/**
 * The skill a button casts at a frame (the state advanced to it), or null when it shows none (greyed out). Where the
 * kits' conditions overlap (buttonShows gives several), the replacement comes first: a combo on a window of its own
 * (Rossi's sequence 2 while its window is open), then a skill with an `available` condition (Camille's Hunter Pursuit
 * while she hunts, over Heartstake Thorn, which has none), then kit order.
 */
export function buttonSkill(ctx: TimelineContext, state: TimelineState, operator: string, button: SkillButton, frame: number): string | null {
  const shows = buttonShows(ctx, state, operator, button, frame);
  if (shows.length <= 1) return shows[0] ?? null;
  const own = ownWindowSkills(ctx, operator);
  const rank = (id: string) => (own.has(id) ? 0 : ctx.kits.get(operator)?.skills.find((s) => s.skillId === id)?.available !== undefined ? 1 : 2);
  return shows.reduce((a, b) => (rank(b) < rank(a) ? b : a));
}

/**
 * Where a skill's press ring stands at the state (KitSkill.pressRing: the ring the game closes on Rossi's sequence 2):
 * `on` while a press is perfectly timed, `coming` while the trigger that turns it on is still due, null where the skill
 * has none or it has passed. The frame of `on` is a scheduled action's, and its end a buff's: a driver that visits
 * those (nextChangeAfter) misses neither.
 */
export function pressRing(ctx: TimelineContext, state: TimelineState, operator: string, skillId: string, frame: number): "on" | "coming" | null {
  const kit = ctx.kits.get(operator);
  const ring = kit?.skills.find((s) => s.skillId === skillId)?.pressRing;
  if (!kit || ring === undefined) return null;
  if (state.buffs.some((b) => b.owner === operator && b.id === ring && activeAt(b, frame))) return "on";
  const gives = (id: string) => kit.triggers.some((t) => t.id === id && allActions(t.do).some((a) => a.kind === "buff" && a.buff === ring));
  return state.scheduled.some((x) => x.kind === "action" && x.owner === operator && gives(x.trigger)) ? "coming" : null;
}
