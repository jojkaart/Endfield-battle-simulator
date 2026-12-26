// One run of the replay (buffreplay.ts replayKitBuffs runs it, up to a few times): replayOnce steps the assembled
// casts (castassembly.ts) through the engine's timeline, making each (makeCast: which skill a logged cast is,
// replayedSkill, inferredPress, castFlag) and the casts the log needs that hit nothing (unloggedCasts), recording as it
// goes (replayrecord.ts; landingWatch for the pinned landings that left without landing); tailCuts reads a run for
// the casts the log ends early; loggedEnemyHp the enemy's HP the run's scenario takes. Split from buffreplay.ts
// (improvement round 14).

import {
  activeAt, advance, allActions, comboReadyFrame, cooldownEndCombos, damageOptions, breakHold, breakHoldFrames, readingOf, holdWorld, pauseHold, ownHitsLanded, earliestStart, startsBy as startsByLimit, exclusiveUntil, startGateWords, Attr, setPoise, holdStagger, isStaggered, buffModifiers, createContext, refillPoise, skillAvailable, skillCosts, staggerFrames, FPS, init, replayCast, replayWindowCount, windowBefore, windowKey, withWindowEvent, kitHitEntries, parseReactionEvent,
  type ActiveBuff, type GameData, type PlannedJump, type LandedHit, type Modifier, type SkillType, type TimelineContext, type TimelineScenario, type TimelineState, type WindowOpener as TimelineWindowOpener,
} from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { enemyAwaySpans, KILL_EDGE_MS, killGaps, lastLifeKilled, openingAway, stageScaledKill } from "./enginecheck.ts";
import { awayWindows } from "./logtimes.ts";
import { gapsWithTargetsLeft, keepsKillGaps, shieldBreaks, targetDeaths } from "./targets.ts";
import { buttonVariants, excludes, loggedFrames, OWN_STOP_SCALE, skillStops, type Placement } from "./logcasts.ts"; // split:event-variant
import { deathEvent, logClockHolds, replaySteps, revivalEvents, runEventStep, shieldSpEvent, stepCause, stepRank, stepWords, type LoggedStagger, type ReplayStep } from "./replaysteps.ts";
import { replayRecorder, type RecorderState, type ReplayRecord } from "./replayrecord.ts";
import type { ReplayOptions } from "./buffreplay.ts";
import { castBuffs, type ReplayedCast, frameOf, keptPrevious } from "./castassembly.ts";
import { LANDING_NEAR_FRAMES, pairKitLandings } from "./landingpairs.ts";
import { endedWithTick, loggedTick } from "./holdinputs.ts";
import { breakHoldStarts } from "./holds.ts";
import { fixtureRevivals, fixtureStageSp, fixtureStartEnergy } from "./stage.ts";
import { fixtureData } from "./fixturedata.ts";
import { loggedChoices, loggedPickupEvents } from "./choices.ts";
import { valueFiringEvents } from "./valuefirings.ts";
import { chainSteps, hitAt, hitCount, landedHits, launchOf } from "@efsim/engine/core";

/** A logged cast the replay made against its kit (BuffReplay.castFlags). */
export interface CastFlag {
  readonly cast: ReplayedCast;
  /** The skill it was made as. */
  readonly skillId: string;
  /** Its frame in the replay. */
  readonly frame: number;
  /**
   * "forced": its kit says the skill isn't available then (KitSkill.available: a stance holds the slot), and no variant
   * is; "inside": the operator's running action can't be cut yet (its exclusive frames: the gates alone, earliestStart
   * with `at`), so the cast ended it early; "cuts": a legal interrupt that cancels hits of the running cast still due
   * (timing.ts ownHitsLanded), not against the kit but worth seeing (round 8: "inside" used to count these too).
   */
  readonly kind: "forced" | "inside" | "cuts";
  readonly why: string;
}

/**
 * A logged cast the replay made before its own cooldown had the skill ready (replayrun.ts cooldownEarly: COOLDOWN
 * lines; round 24, the combo-openers report point 2: 3f78's Arcane combo 0.83 s early took three scratch scripts, and
 * 4d60 97.00 s was never flagged, its operator not acting). A record only: the replay forces the cast all the same.
 */
export interface EarlyCast {
  /** The frame the replay's cooldown had it ready from (TimelineState.readyAt, rounded up). */
  readonly readyAt: number;
  /**
   * The operator's last cast of the skill before it (its frame), its table's cooldown (skillCosts at its frame), and
   * the ready frame its step left (`readyAfter`: the last of TimelineState.readySets for the skill at its frame: a
   * trigger's cut at the cast, a combo rate's; round 48, the round-46-structure report point 2: 6271's Kay "set 6.00 s"
   * where her step left 2.54 s). Absent where nothing set it there.
   */
  readonly last?: { readonly frame: number; readonly cooldownFrames: number; readonly readyAfter?: number };
}

/**
 * A cast the log doesn't show that the replay added (BuffReplay.unlogged; ReplayedCast.unlogged): named by what it
 * is, not by one outcome of its shots (round 40, the round-39-several-targets report point 3: "missed" also meant
 * shots that landed in a kill gap).
 */
export interface UnloggedCast {
  readonly operator: string;
  readonly skillId: string;
  /** Its start, in ms. */
  readonly start: number;
  /** The logged cast that needs it: its placed skill and start (ms). */
  readonly need: { readonly skillId: string; readonly start: number };
  /**
   * Its hits: `none`, a cast that hit nothing (its own hits dropped as it's cast: a shot no log can show); `landed`, it
   * hit a target the log left out (a kill gap with a target left, gapsWithTargetsLeft): its hits land.
   */
  readonly hits: "none" | "landed";
}

/** The kit buffs a cast consumed (ActiveBuff with `cast`: they act on its hits only): their IDs (an ID per instance) and their modifiers on the caster's hits (buffModifiers). */
export interface ConsumedBuffs {
  readonly buffs: readonly string[];
  readonly modifiers: readonly Modifier[];
}

/**
 * The enemy's HP over the fight from the logged damage (TimelineScenario.enemyHp), in steps of 1% of its HP, under the
 * engine assumption enemy-hp. `max-hp`: only when the logged damage is the data's Max HP. `kill` (the default): also
 * a fight that ends in a kill (its last logged hit capped at the enemy's remaining HP, or its total a stage-scaled Max
 * HP: stageScaledKill), whose logged total is the
 * enemy's HP, the stage's scaling of Max HP included (tower015 ×7.6, tower016 ×5.5), split into lives of about Max HP
 * where the enemy went away (ENEMY_AWAY_MS) as the damage reached a multiple of Max HP (Si, eny_0134_jsspsi: two
 * lives, the 20–24 s away stretch starting at 1.000–1.074 × Max HP dealt in all eight development fights, the excess
 * over 2 × Max HP all in the first life). Each life's HP is the damage dealt in it. Chen Qianyu's P1 and Alesh's P5
 * read it (enemyHpBelow).
 */
export function loggedEnemyHp(data: GameData, fx: LogFixture, reading: string): TimelineScenario["enemyHp"] {
  data = fixtureData(data, fx);
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  if (!max || fx.hits.length === 0) return undefined;
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const total = hits.reduce((s, h) => s + h.value, 0);
  const last = (hits.at(-1) as LogHit).t;
  const capped = hits.some((h) => h.t === last && h.uncapped !== undefined && h.uncapped > h.value);
  if (Math.abs(total / max - 1) > 1e-3 && (reading !== "kill" || !(capped || lastLifeKilled(data, fx) || stageScaledKill(data, fx)))) return undefined;
  // Each life's first dealt damage (as a sum of the hits before it): an away stretch that starts once the damage has
  // reached j × Max HP, within the fight's excess over its whole lives (under 10% of Max HP).
  const lives = Math.floor(total / max + 1e-3);
  const excess = total - lives * max;
  const starts = [0];
  if (reading === "kill" && lives >= 2 && excess < 0.1 * max) {
    let dealt = 0;
    let i = 0;
    for (const w of awayWindows(fx)) {
      while (i < hits.length && (hits[i] as LogHit).t <= w.from) dealt += (hits[i++] as LogHit).value;
      const j = starts.length;
      if (j < lives && dealt >= j * max - 1e-3 * max && dealt <= j * max + excess + 5e-3 * max) starts.push(dealt);
    }
  }
  const out: { from: number; fraction: number }[] = [];
  let dealt = 0;
  let life = 0;
  let step = 100;
  for (const h of hits) {
    const next = starts[life + 1];
    if (next !== undefined && dealt >= next) {
      life++;
      step = 100;
      out.push({ from: Math.round((h.t * FPS) / 1000), fraction: 1 });
    }
    dealt += h.value;
    const from = starts[life] as number;
    const pool = (starts[life + 1] ?? total) - from;
    const fraction = Math.max(0, 1 - (dealt - from) / pool);
    if (Math.floor(fraction * 100) < step) {
      step = Math.floor(fraction * 100);
      out.push({ from: Math.round((h.t * FPS) / 1000) + 1, fraction });
    }
  }
  return out;
}

/**
 * Casts the log shows only by a buff's end: a logged hit of a trigger on the end of one of its operator's buffs
 * (`buffEnded`), where the kit ends that buff on a cast of a skill (a trigger on the cast with an `endBuff` of it), and no
 * cast of that skill is replayed from its delay plus LOGGED_CAST_MS before the end. Then a cast of the skill at the end
 * less the trigger's delay, made only if the buff is still active then (else its expiry explains the end). Si's Final
 * Stroke: its press isn't in the log's cast events, the Inksoul's burst after Artful Intent's end is (0eef2474a26f at
 * 10030 ms; accuracy plan A2).
 */
/** How much longer than a logged buff end the replay's buff must last for an inferred cast to be what ended it (castsFromBuffEnds). */
const EXPIRY_MARGIN_FRAMES = 6;

/**
 * The state at the log's start with a cast made before it (ReplayedCast.beforeLog): the cast made at frame 0 of a
 * timeline of its own and run as long as it ran before the log, then what it left of its operator's moved back that
 * much onto `st` (the buffs it made, what it still has to do, its action and cooldowns, its operator's stacks). Its hits
 * until then, the enemy, SP and energy stay `st`'s: the log shows none of them. So are the hits still to come of what
 * set them off before the log, launched or not: the fight hadn't begun (a7a7a40c97ed: Liino's stance from about -2.2 s, its volley timer
 * from -0.7 s; the volley that tick launched, due at 0.1–0.4 s, isn't in the log, which has its first at 12.58 s, the
 * timer's next tick; a volley launches only while the squad is in a fight). `zmdlogs resources` prints each as a
 * "pre-fight press" line (ReplayRun.beforeLog; round 52: e30b's and 25db's first-ultimate shorts led here). The
 * unaided simulation makes the same press from BuffReplay.beforeLog (unaided.ts unaidedRun; round 68, the
 * round-67-combo-windows report point 3: it had made it at frame 0, Liino's stance 2.2 s later than here).
 *
 * The merge back reads `st`'s entries by object identity (`st.scheduled.includes(x)`): an entry the run took and
 * scheduled again is a new object, so it reads as the run's own. A kind of entry that `st` already holds and the run
 * re-schedules (a teammate's `auto`) is left out of the run's side by kind, never by identity (round 70: every
 * teammate ran two chains for three rounds; tests/teammate-invariants.test.ts holds the simulations to one pending
 * `auto` per operator, round 71).
 */
export function withCastBeforeLog(ctx: TimelineContext, st: TimelineState, c: Pick<ReplayedCast, "operator" | "skillId" | "start">): TimelineState {
  const n = -frameOf(c.start);
  if (n <= 0) return st;
  // Run without the teammates' attacks (`auto`): a teammate attacks from the fight's start, not inside the pre-fight run.
  const ran = advance(ctx, replayCast(ctx, { ...st, scheduled: st.scheduled.filter((x) => x.kind !== "auto") }, c.operator, c.skillId, 0, {}), n);
  const back = (f: number) => f - n;
  const buffs = ran.buffs.map((b) => (st.buffs.includes(b) ? b : {
    ...b,
    appliedAt: back(b.appliedAt),
    expiresAt: back(b.expiresAt),
    ...(b.nextTick !== undefined ? { nextTick: back(b.nextTick) } : {}),
    ...(b.whileCasting ? { whileCasting: { ...b.whileCasting, until: back(b.whileCasting.until) } } : {}),
  }));
  // A teammate's next attack (`auto`) stays st's own: the run's were st's, taken and scheduled again as it advanced, so
  // with both every teammate ran two chains (round 70: the unaided and forced runs' teammates in the fights with a
  // pre-fight press, Arcane's steps ×2 in 1d91); st's, at its frame, read the pre-fight action's end themselves.
  // A trigger that deals hits is left out whole, its other actions with them: Liino's volley ends its own launchers, which
  // the next tick puts up again; Mimino's Armed DEF-Zone comes with its explosion.
  const dealsHits = (x: TimelineState["scheduled"][number]) => x.kind === "hit" || (x.kind === "action" && ctx.kits.get(x.owner)?.triggers.some((t) => t.id === x.trigger && allActions(t.do).some((a) => a.kind === "hits")));
  const scheduled = [...st.scheduled, ...ran.scheduled.filter((x) => !st.scheduled.includes(x) && !dealsHits(x) && x.kind !== "auto").map((x) => ({ ...x, frame: back(x.frame), ...(x.launchAt !== undefined ? { launchAt: back(x.launchAt) } : {}) }))];
  const acting = ran.acting[c.operator];
  const moved = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, a[k] === v ? v : back(v)]));
  const readyAt = moved(st.readyAt, ran.readyAt);
  // Its combo's cooldown still running at the log's start keeps its end's event (TimelineState.comboCooling, round 99).
  const cooling = ran.comboCooling?.[c.operator] && comboReadyFrame({ readyAt }, cooldownEndCombos(ctx, c.operator)) > 0;
  return {
    ...st,
    buffs,
    scheduled,
    casts: [...st.casts, ...ran.casts.slice(st.casts.length).map((x) => ({ ...x, frame: back(x.frame) }))],
    ...(acting ? { acting: { ...st.acting, [c.operator]: { ...acting, frame: back(acting.frame), ...(acting.skips ? { skips: acting.skips.map((k) => ({ ...k, at: back(k.at) })) } : {}) } } } : {}),
    readyAt,
    ...(cooling ? { comboCooling: { ...st.comboCooling, [c.operator]: true as const } } : {}),
    triggerState: Object.fromEntries(Object.entries(ran.triggerState).map(([k, v]) => [k, st.triggerState[k] === v ? v : { ...v, readyAt: back(v.readyAt) }])),
    stacks: { ...st.stacks, ...(ran.stacks[c.operator] ? { [c.operator]: ran.stacks[c.operator] as Readonly<Record<string, number>> } : {}) },
  };
}

/** How soon before a logged cast its operator's own follow-up cast of a skill with the cast's key is that cast (frames). */
const FOLLOW_UP_FRAMES = 10;

/**
 * The state without the follow-up casts its operators' timelines would make (a trigger's delayed `cast`) up to `until`
 * where a logged cast of the same operator, of a skill with its key, comes within FOLLOW_UP_FRAMES after: the logged cast
 * is that follow-up, a little later (dbaee23b801d: Typhoeus's off-field shot chain at its kit's 22 frames, the log's
 * next shot 2 frames on: the replay made both).
 */
function withoutFollowUps(ctx: TimelineContext, st: TimelineState, casts: readonly ReplayedCast[], until: number): TimelineState {
  const castsKey = (owner: string, trigger: string, key: string) => {
    const kit = ctx.kits.get(owner);
    const hasKey = (skill: string) => (kit?.skills.find((k) => k.skillId === skill)?.hits ?? []).some((h) => h.events.includes(key));
    return (kit?.triggers ?? []).some((t) => t.id === trigger && allActions(t.do).some((a) => a.kind === "cast" && hasKey(a.skill)));
  };
  const replaced = (x: TimelineState["scheduled"][number]) =>
    x.kind === "action" && x.frame <= until &&
    casts.some((c) => !c.slot && c.landings.length > 0 && c.operator === x.owner && frameOf(c.start) >= x.frame && frameOf(c.start) < x.frame + FOLLOW_UP_FRAMES && castsKey(x.owner, x.trigger, c.key));
  return st.scheduled.some(replaced) ? { ...st, scheduled: st.scheduled.filter((x) => !replaced(x)) } : st;
}

/**
 * An `expires` step: the operator's active instance of its buff (whileBuff) set to expire at the frame, when it would
 * outlast the logged end by more than EXPIRY_MARGIN_FRAMES (else its own expiry is the end); the next advance ends it.
 */
function expiredAt(st: TimelineState, c: ReplayedCast, f: number): TimelineState {
  const w = c.whileBuff;
  if (!w) return st;
  const end = Math.round((w.endsAt * FPS) / 1000) + EXPIRY_MARGIN_FRAMES;
  const hit = (b: ActiveBuff) => b.id === w.buff && b.owner === c.operator && activeAt(b, f) && b.expiresAt > end;
  return st.buffs.some(hit) ? { ...st, buffs: st.buffs.map((b) => (hit(b) ? { ...b, expiresAt: f } : b)) } : st;
}

/**
 * The skill the replay casts for a logged cast, or null to skip it. A basic attack: its placed skill when it can start at
 * its frame, else the step the operator's chain points to (TimelineState.chainNext and its alternatives), or any basic
 * attack of the operator, that has the cast's key and can (Typhoeus's hover attacks 1–4 log one key, and which comes
 * next is her kit's state: the placement takes the first, the engine knows the step). A slot cast (ReplayedCast.slot):
 * skipped when its skill can start, else the operator's skill of its kind that can (Si's Initial or Final Stroke for a
 * logged battle skill under Artful Intent; accuracy plan A2), else skipped. A skip says why (`why`: BuffReplay.skipped,
 * the replay's SKIP lines; backlog after round 11 point 3: 9c0b's Si ultimate at 7.02 s took a debug print to read
 * "needs 68 ultimate energy").
 */
function replayedSkill(ctx: TimelineContext, st: TimelineState, c: ReplayedCast, f: number): { readonly skill: string | null; readonly why?: string; readonly rule?: MadeRule } {
  const at = (frame: number) => `${((frame * 1000) / FPS / 1000).toFixed(2)} s`;
  /** Why `skill` doesn't start by the cast's frame (earliestStart's error, or its earliest frame), or null when it does. */
  const lateBy = (skill: string): string | null => {
    const r = earliestStart(ctx, st, { operator: c.operator, skill });
    if ("error" in r) return r.error;
    return r.frame <= f + 1 ? null : `${skill} can start only at ${at(r.frame)}, ${r.frame - f} frame(s) after the logged press`;
  };
  // lateBy(skill) === null without lateBy's search for the frame past the logged press (engine startsBy).
  const startsBy = (skill: string) => startsByLimit(ctx, st, { operator: c.operator, skill }, f + 1);
  const skip = (why: string) => ({ skill: null, why });
  const made = (skill: string | null, rule: MadeRule) => ({ skill, rule });
  const kit = ctx.kits.get(c.operator);
  const w = c.whileBuff;
  if (w && !st.buffs.some((b) => (b.id === w.buff || (w.or ?? []).includes(b.id)) && b.owner === c.operator && activeAt(b, f) && b.expiresAt > Math.round((w.endsAt * FPS) / 1000) + EXPIRY_MARGIN_FRAMES)) return skip(`its buff ${[w.buff, ...(w.or ?? [])].join(" / ")} isn't on past the log's end of it then (ReplayedCast.whileBuff)`);
  if (c.slot) {
    // Which skill the slot holds, not whether it can start this frame (Si presses during her combo in 0eef): available at all
    // by its kit's state then (earliestStart alone waits for that state: 3f78ceb15bc3's press at 19708 ms, in her
    // ultimate, read as her battle skill after Artful Intent's end, so Initial Stroke wasn't made and the Inksoul's burst
    // at 22689 ms took the mark's branch).
    const available = (skill: string) => skillAvailable(ctx, st, c.operator, skill, f) && !("error" in earliestStart(ctx, st, { operator: c.operator, skill }));
    /** Why `skill` isn't available (its kit's state, or earliestStart's error). */
    const unavailable = (skill: string) => {
      if (!skillAvailable(ctx, st, c.operator, skill, f)) return `${skill} isn't available by its kit's state then`;
      const r = earliestStart(ctx, st, { operator: c.operator, skill });
      return "error" in r ? r.error : `${skill} is available`;
    };
    // The variant pulling a buff (pullingPresses): made as it while the slot holds it.
    if (c.as) return available(c.as) ? made(c.as, "as") : skip(`a press pulling a buff, as the variant ${c.as}: ${unavailable(c.as)}`);
    // A press the log shows as a variant by its own keys: the variant the kit says the slot holds then.
    if (!c.leadsTo && c.shows?.length) {
      if (skillAvailable(ctx, st, c.operator, c.skillId, f)) return skip(`the log shows it as ${c.shows.join(" / ")} by its keys, but the slot holds ${c.skillId} itself then`);
      const v = c.shows.find((s) => skillAvailable(ctx, st, c.operator, s, f));
      return v ? made(v, "shows") : skip(`the log shows it as ${c.shows.join(" / ")} by its keys; the slot holds none of them then (nor ${c.skillId})`);
    }
    // A press whose hits had no one to land on (`unseen`) is its own skill while the slot holds it (d774d0ce7bd3: Liino's
    // battle skill at 49863 ms, with no enemy from 30.6 to 54.6 s; its stance's ATK is on the team from then to 115.9 s).
    // Else a press the log shows nothing of isn't made: the slot held a variant (her stance's presses every ~3 s, under
    // which the stance and its volleys go on), or the press did nothing (dbaee23b801d: Arcane's at 2706 ms, while
    // Typhoeus's hits land).
    // An ultimate pressed before the log's first hit is the ultimate whatever the replay's energy says: the energy the
    // team starts with isn't in the log (9c0bb09daff2's Si at 7.02 s, the first hit at 13.27 s, needed 68 with 0 in the
    // replay; the log lists her ultimate's Amp on the team from 13.27 to 21.4 s). Later presses keep the energy check
    // (every unseen ultimate made: 1cd1657bc305 −7.2 → −19.5%, Typhoeus's shots at 41.3 s lost).
    if (!c.leadsTo) {
      if (!c.unseen) return skip("a press the log shows nothing of (no hit of its own): the slot held a variant, or the press did nothing");
      if (!skillAvailable(ctx, st, c.operator, c.skillId, f)) {
        // The button's other variant where the kit's state holds it (buttonVariants: Zhuang Fangyi's battle skill in her
        // Empyrean, 3aa6ab93bad4 125.65 s, logged as normal_skill; its Sunderblade comes without a hit).
        const own = kit?.skills.find((k) => k.skillId === c.skillId);
        const v = own && kit ? kit.skills.find((k) => k.skillId !== c.skillId && !k.followUpOnly && buttonVariants(kit, own, k) && skillAvailable(ctx, st, c.operator, k.skillId, f)) : undefined;
        if (v === undefined) return skip(`a press whose hits had no one to land on: ${c.skillId} isn't available by its kit's state then`);
        const late = lateBy(v.skillId);
        return late === null ? made(v.skillId, "unseen-variant") : skip(`a press whose hits had no one to land on, as the variant ${v.skillId}: ${late}`);
      }
      if (c.beforeHits === true && c.kind === "ultimate") return made(c.skillId, "unseen-ultimate");
      const late = lateBy(c.skillId);
      return late === null ? made(c.skillId, "unseen") : skip(`a press whose hits had no one to land on: ${late}`);
    }
    // A step before the inferred cast, never that cast again (the inferred one is timed by the log's buff end:
    // e9896c8d02be's press at 67244 ms, under the Inksoul, isn't the Final Stroke whose burst comes at 69192 ms).
    if (available(c.skillId)) return skip(`a step before the inferred ${c.leadsTo}: the slot holds ${c.skillId} itself then, made as the inferred cast`);
    const other = kit?.skills.find((k) => k.skillId !== c.skillId && k.skillId !== c.leadsTo && k.kind === c.kind && !k.followUpOnly && available(k.skillId))?.skillId;
    return other !== undefined ? made(other, "leadsTo") : skip(`a step before the inferred ${c.leadsTo}: no other ${c.kind} skill of the operator is available then`);
  }
  // A skill of a slot that holds one of two variants with the same keys (Typhoeus's combo while hovering, her hovering
  // combo otherwise): the one its kit says is available then.
  if (c.kind !== "basic") {
    if (skillAvailable(ctx, st, c.operator, c.skillId, f)) return made(c.skillId, "available");
    const keys = new Set((kit?.skills.find((k) => k.skillId === c.skillId)?.hits ?? []).flatMap((h) => h.events));
    const variant = kit?.skills.find((k) => k.skillId !== c.skillId && k.kind === c.kind && !k.followUpOnly && k.hits.some((h) => h.events.some((e) => keys.has(e))) && skillAvailable(ctx, st, c.operator, k.skillId, f));
    if (variant) return made(variant.skillId, "same-keys");
    // A cast event alone (no landing of its own) logged under the button's skill while the kit's state holds the slot's
    // other variant (complementary availability, logcasts.ts excludes), whose hits the log doesn't show then: a press
    // that found nothing to cast on, not made. 04d401ad257e: Purrchena's presses in the 10 s her battle skill readies
    // her counter (its ChangeSkillAction), logged as normal_skill with the enemy away (264.25, 325.64, 395.79, 400.31,
    // 407.54, 500.37 s); each counter the log shows comes after (269.81, 329.46, 419.96, 505.25 s, its headbutt 0.29 s
    // later as the enemy returns) inside the 10 s of the battle skill before, so these didn't use the counter up. Made
    // as battle skills against her kit, each took 100 SP: 355 SP short in the 381.6–420.2 s away stretch alone.
    // split:event-variant
    const own = kit?.skills.find((k) => k.skillId === c.skillId);
    const other = own && c.landings.length === 0 ? kit?.skills.find((k) => k.skillId !== c.skillId && k.kind === c.kind && !k.followUpOnly && (excludes(own.available, k.available) || excludes(k.available, own.available)) && skillAvailable(ctx, st, c.operator, k.skillId, f)) : undefined;
    return other ? skip(`a press logged as ${c.skillId} while its kit holds the slot's other variant ${other.skillId}, of which the log shows no hit then: it found nothing to cast on`) : made(c.skillId, "event");
  }
  if (startsBy(c.skillId)) return made(c.skillId, "starts");
  const hasKey = (skill: string) => (kit?.skills.find((k) => k.skillId === skill)?.hits ?? []).some((h) => h.events.includes(c.key));
  // The chain's next steps first, then any basic attack of the operator with the key (steps gated by the kit's own
  // state, Typhoeus's ABATK attempts: her hover attacks aren't a chain of windows). The chain's steps are the attack
  // input's (timeline/buttons.ts chainSteps, which nextBasics and attackInputSkill read; round 66).
  const steps = [...chainSteps(st, c.operator, f), ...(kit?.skills.filter((k) => k.kind === "basic").map((k) => k.skillId) ?? [])];
  for (const skill of steps) if (skill !== c.skillId && hasKey(skill) && startsBy(skill)) return made(skill, "chain");
  // None can start by the logged frame by the kit's timing (the log's casts come a few frames sooner than its windows:
  // 9090afbacec9's shots at 91455 and 92002 ms, 16 frames apart, where shot 2's window for shot 3 opens at 18): the one
  // the kit's state allows then (its `available`: the attempt index), not the placed one, whose index is the placement's
  // guess (the placed shot 1 there made the next logged shot the 5th, which ended her hover before the logged 5th).
  if (!skillAvailable(ctx, st, c.operator, c.skillId, f)) for (const skill of steps) if (skill !== c.skillId && hasKey(skill) && skillAvailable(ctx, st, c.operator, skill, f)) return made(skill, "chain-state");
  return made(c.skillId, "logged");
}

/**
 * The branch of replayedSkill that chose a made cast's skill (MadeCast.rule; the MADE lines print it). Round 33, the
 * round-34-several-targets report point 1: 7b54's 24.81 s press was made by the `unseen` branch, and three edits went to
 * castassembly.ts pullingPresses (`as`) first, since the MADE line named no rule.
 */
export type MadeRule = "as" | "shows" | "unseen" | "unseen-variant" | "unseen-ultimate" | "leadsTo" | "available" | "same-keys" | "event" | "starts" | "chain" | "chain-state" | "logged";

/** Each MadeRule as words, with what sets it (the function or ReplayedCast field to change). */
export const MADE_RULES: Readonly<Record<MadeRule, string>> = {
  as: "a press pulling a buff, made as that variant (ReplayedCast.as: castassembly.ts pullingPresses)",
  shows: "the variant the log shows by its keys and the slot holds (ReplayedCast.shows)",
  unseen: "a press whose hits had no one to land on, its own skill (ReplayedCast.unseen)",
  "unseen-variant": "a press whose hits had no one to land on, the button's other variant the slot holds (ReplayedCast.unseen, buttonVariants)",
  "unseen-ultimate": "an ultimate pressed before the log's first hit (ReplayedCast.unseen and beforeHits)",
  leadsTo: "a step before an inferred cast: another skill of its kind (ReplayedCast.leadsTo)",
  available: "its own skill, available by its kit's state",
  "same-keys": "the variant with the same hit keys that its kit holds then",
  event: "its own skill: no other variant held the slot",
  starts: "its own skill, which starts by the logged frame",
  chain: "the chain's next step, or a basic attack with the key, that starts by the logged frame (TimelineState.chainNext)",
  "chain-state": "the step with the key that its kit's state allows then (none starts by the logged frame)",
  logged: "its own skill as placed (nothing else fits)",
};

/** How soon after a hitless press's landing the log's next hit must come for its listing to show what the press gave (ms; inferredPress). */
const INFERRED_PRESS_MS = 1500;

/** What inferredPress reads of the fight: its hits in time order and the kit buffs standing for the decided game buffs. */
interface PressEvidence {
  readonly hits: readonly LogHit[];
  readonly kitIds: readonly { readonly g: string; readonly owner: string; readonly id: string }[];
}

/**
 * A slot press the log shows no hit of (replayedSkill's skip), made after all when the log shows what only its hit
 * gives (2026-11-26): pending/zmdlogs-0c14fb3ce77d.json, Si's battle skill pressed at 153.99 s, its hit unlogged, yet
 * Jade Vessel's enemy_vul (from her battle skill's Immobilization alone) starts a new run on the next logged hit,
 * 155.79 s, and her Artful Intent ends at the log's 181.00 s. Made only when all of these hold, so it never makes a
 * press the log doesn't support: the log has the press's own cast event (a slot press, not `unseen`: the enemy was there,
 * not one the kit or the slot reads as another skill); its skill can start then; the first logged hit after its
 * landing or after the frame its cast itself gives a buff at (castassembly.ts castBuffs: round 128, 8915 111.23 s,
 * Liino's stance ATK at her frame 15, her soundwaves landing from 29), or its operator's own first, comes within INFERRED_PRESS_MS; that hit lists a run of a decided game buff
 * that starts after the hit before the press (round 47; before the landing until then); and the replay with the press has an instance of its kit buff applied between the press and that hit,
 * the replay without it none; and no other placed cast of the same operator and skill starts between the press and
 * that hit (it gives the buff itself: verified dbae's Liino, pressed at 2.95 s and placed at 5.70 s from her landings,
 * the 5.89 s run hers; made twice once a boss rush's start bar paid the press, round 45). Null: not a slot press it
 * reads; `refused`: one it read and didn't make, and which condition failed (round 48, the round-47-statuses-and-bias
 * report point 2: c77c 104.88 s took a scratch script and console.log lines in this function to find the check), on
 * the press's SKIP line (makeCast).
 */
function inferredPress(ctx: TimelineContext, st: TimelineState, c: ReplayedCast, f: number, ev: PressEvidence, list: readonly ReplayedCast[]): { readonly skill: string; readonly why: string } | { readonly refused: string } | null {
  if (!c.slot || c.leadsTo || c.unseen || c.as || c.shows?.length || c.unlogged) return null;
  const skill = ctx.kits.get(c.operator)?.skills.find((k) => k.skillId === c.skillId);
  const first = Math.min(...(skill?.hits ?? []).flatMap((h) => loggedFrames(h) ?? []));
  if (!skill || !Number.isFinite(first)) return { refused: "its skill has no logged hit frame to land at" };
  if (!skillAvailable(ctx, st, c.operator, c.skillId, f)) return { refused: "its skill isn't available then (the kit's availability)" };
  // Its words read earliestStart's frame or error, found only when they are read (round 78: earliestStart's search past
  // the press under every refused press was 7% of c77c's replay).
  if (!startsByLimit(ctx, st, { operator: c.operator, skill: c.skillId }, f + 1)) {
    return {
      get refused() {
        const r = earliestStart(ctx, st, { operator: c.operator, skill: c.skillId });
        return `its skill can't start then (${"error" in r ? r.error : `earliest at ${(r.frame / FPS).toFixed(2)} s`})`;
      },
    };
  }
  const landsAt = ((f + first) * 1000) / FPS;
  // The first logged hit after the landing, and the operator's own first: a buff on the operator alone is listed only
  // on its own hits (round 47, c77c 104.88 s: Typhoeus's battle skill, its arrows unlogged; the next hit, 105.09 s,
  // Kay's, lists none of her buffs, her own at 105.22 s lists intensityup and hovering_atk from the press).
  const near = (h: LogHit | undefined): h is LogHit => h !== undefined && h.t - landsAt <= INFERRED_PRESS_MS;
  const kit = ctx.kits.get(c.operator);
  const gives = (kit ? castBuffs(kit, c.skillId) : []).map((b) => ((f + b.frame) * 1000) / FPS).filter((t) => t < landsAt);
  const nexts = [landsAt, ...gives].flatMap((from) => [ev.hits.find((h) => h.t >= from), ev.hits.find((h) => h.t >= from && h.operator === c.operator)]).filter(near).filter((h, i, a) => a.indexOf(h) === i);
  if (!nexts.length) return { refused: `no logged hit within ${INFERRED_PRESS_MS / 1000} s of its landing at ${(landsAt / 1000).toFixed(2)} s` };
  const refusals: string[] = [];
  const at = (h: LogHit) => `${(h.t / 1000).toFixed(2)} s, ${h.operator === c.operator ? "its own" : (ctx.data.operators[h.operator]?.name ?? h.operator)}`;
  // Runs that start after the hit before the press, not before its landing: a buff the press gives at its cast (a cast
  // trigger) is listed from the press's own ms, also on hits before its first landing (c77c 104.88 s: from the combo
  // tick at the press's ms).
  const pressMs = (f * 1000) / FPS;
  const before = ev.hits.filter((h) => h.t < pressMs - 1).at(-1);
  const listedBefore = new Set(before ? [...before.effects, ...before.boundaryEffects].map((e) => `${e.buff}|${e.since ?? ""}`) : []);
  for (const next of nexts) {
    const fresh = new Set([...next.effects, ...next.boundaryEffects].filter((e) => !listedBefore.has(`${e.buff}|${e.since ?? ""}`) && (e.since === undefined || e.since > (before?.t ?? -Infinity))).map((e) => e.buff));
    const candidates = ev.kitIds.filter((k) => fresh.has(k.g));
    if (!candidates.length) {
      refusals.push(`the hit after its landing (${at(next)}) lists no fresh run of a decided game buff`);
      continue;
    }
    const to = frameOf(next.t);
    if (list.some((o) => o !== c && o.operator === c.operator && o.skillId === c.skillId && frameOf(o.start) >= f && frameOf(o.start) <= to)) return { refused: `another placed cast of its skill starts before the hit at ${at(next)} (it gives the buff itself)` };
    const withIt = advance(ctx, replayCast(ctx, st, c.operator, c.skillId, f, { keepPrevious: true }), to);
    const without = advance(ctx, st, to);
    const gave = (x: TimelineState, k: { owner: string; id: string }) => x.buffs.some((b) => b.owner === k.owner && b.id === k.id && b.appliedAt >= f && b.appliedAt <= to);
    const shown = candidates.find((k) => gave(withIt, k) && !gave(without, k));
    if (shown) return { skill: c.skillId, why: `a press the log shows no hit of, made: the log's next hit after its landing (${(next.t / 1000).toFixed(2)} s) starts a run of ${shown.g}, which only this press gives (${shown.owner}:${shown.id})` };
    refusals.push(`the hit at ${at(next)} starts a run of ${candidates.map((k) => k.g).join(", ")}, but the replay gives it without the press too, or not with it`);
  }
  return { refused: refusals.join("; ") };
}

/**
 * The step a cast that hit nothing is (ReplayedCast.unlogged): the operator's next basic-attack step the kit allows at the
 * frame by its state and timing (the chain's next steps first, then any of its basic attacks in kit order; not a
 * finisher or a dive, which aren't the attack input's repeats), only while it's the controlled operator (holding the
 * attack input). Null: none.
 */
function unloggedStep(ctx: TimelineContext, st: TimelineState, operator: string, f: number): string | null {
  if (st.controlled !== operator) return null;
  const chain = st.chainNext[operator];
  const basic = attackSteps(ctx, operator);
  const steps = [...(chain ? [chain, ...(chain.alternatives ?? [])].filter((x) => x.until >= f).map((x) => x.skill) : []), ...basic].filter((x) => basic.includes(x));
  for (const skill of steps) {
    if (!skillAvailable(ctx, st, operator, skill, f)) continue;
    if (startsByLimit(ctx, st, { operator, skill }, f + 1)) return skill;
  }
  return null;
}

/** How far (ms) around a cast's unlogged tail a logged hit of its operator with one of its skill's events keeps it whole, and a logged hit of anyone after its first landing shows the enemy there (tailCuts). */
const TAIL_NEAR_MS = 1500;
/**
 * How close (ms) to the log's last hit a tail may start and be kept whole (tailCuts' `fight-end`: the kill drops what
 * comes after it). 1.5 s (TAIL_NEAR_MS) until round 21, which kept tails the team's logged hits went on after: 0eef's
 * Liino combo hit2 at 8.80 s (+57.8% of her total, the log's hits to 10.03 s), 79cc's Ardelia attack3 projectiles at
 * 54.47 s (the log's to 55.95 s); measured 2026-11-27 at 0.5 s: 0eef 2.0 → 1.3%, no other log's damage moved.
 */
const TAIL_END_MS = 500;

/** How many frames after one of a tail's landings a buff run it started may begin (tailCuts: a trigger on the landing). */
const TAIL_EFFECT_FRAMES = 1;
/**
 * How far (frames) a logged hit may lie from one of a tail's landings, or from a status landing the tail set off, to
 * stand for it (tailCuts' `landed` and `status` guards): the free match's reach (landingpairs.ts LANDING_NEAR_FRAMES, the
 * landings the replay pairs with logged hits it didn't pin).
 */
const TAIL_LANDED_FRAMES = 16;
/**
 * The most casts tailCuts ends in one fight, one replay each. 8 until round 36 (2026-12-03), which measured 12, 16 and
 * 32 alike on the aggregates (hold-out |damage error| 5.3 → 5.2%, its cast-tail kind 1.46 → 1.36%, earlier 1.2 →
 * 1.1%, development plain 80.1 → 80.2%; a9d7 plain 347 → 395). 32 also took d572 1.3 → 0.8%, but doubled its replay
 * (24.5 → 50.9 s; at 16: 36.8 s, every log's sum +2%), so 16. Round 21 had measured 16 worse.
 */
export const TAIL_CUT_ROUNDS = 16;

/**
 * Whether a cut of a tail no enemy was there for (tailCuts' no-enemy cut) is undone, as another cut is, where its
 * replay loses a logged hit's landing (cutTails' `needed`). Off: such a tail's landings found no target, so nothing they
 * set off can be in the log, and a landing its cut loses is another error the tail's replay-only landings made up for
 * (543f9273c31e: Kay's 22.53 s bash; cut, Arcane's 35.46 s Nature burst loses its stack, her 32.18 s touch's element).
 */
const NO_ENEMY_NEEDED = false as boolean;

/**
 * Which tails whiff instead of ending the cast (round 55, the round-53-laevatain report point 1): their landings from
 * the first one find no target (ReplayedCast.whiffs, replayCast whiffFrom) and the cast plays on, so what its kit does
 * at them without a target happens. `cast-bound`: a tail none of whose landings a cut would have stopped had the enemy
 * there (a logged hit of anyone within TAIL_NEAR_MS after it): a landing launched before the cut, or detached, goes on
 * whatever the cast does, so its absence from the log is a whiff (the enemy out of its reach), and a cast-bound one with
 * no enemy there says nothing of a cut either; only a cast-bound landing the enemy was there for shows the cast ended.
 * 1a77's 60.46 s Laevatain battle skill: three of its Magma Fragment's ten ticks logged, Si's hit at 61.98 s, then no
 * one's until 65.49 s; its empowered extra hit (frame 104) found no enemy, but its FinishBuffAction used Melting Flame
 * up (the 82.04 s Scorching Heart restart); ended at its last logged tick, the replay kept 4 Melting Flame for 25 s.
 * `no-enemy`: only the tails no enemy was there for at their first landing (tailCuts' no-enemy cut). `none`: every
 * tail ends its cast (the no-enemy one the frame before its first landing, round 32).
 * Measured in round 55 (with the JUMPDROP rule by schedule.ts skippedBy,
 * docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff, without which 1a77's extra hit is never on the cast's path;
 * docs/tried/2026-12-06-tail-whiff-cast-bound.diff, applied after it): `cast-bound` development plain 87.3 → 87.4% (1a77
 * plain 305 → 316, damage −0.7 → 0.0%; Laevatain's bias there gone), hold-outs plain 76.1 → 75.3%, mean |damage error|
 * 2.5 → 2.4%, mean |bias| 2.06 → 2.17%; `no-enemy` the same hold-outs and no development log moved: the hold-outs'
 * loss is the no-enemy tails' playing on. Held back: `none`.
 */
const TAIL_WHIFF = "none" as "none" | "no-enemy" | "cast-bound";

/**
 * A cast with an unlogged tail that tailCuts kept whole, and the guard that kept it (round 18, the replay-only report
 * point 3: d774's 103.28 s battle skill had every condition of a cut but one, found by a stderr print in the guard):
 * TAILKEPT lines. `frame` is the tail's first landing (`rounds`: its last logged landing, where the cut would end it).
 */
export interface TailKept {
  readonly cast: ReplayedCast;
  readonly frame: number;
  readonly why: string;
  /** The guard that kept it (TAIL_GUARDS; `zmdlogs decisions` counts the TAILKEPT lines by it). */
  readonly guard: TailGuard;
  /**
   * For the `landed`, `status` and `shown-free` guards: the logged hit it cites, and how far (ms) the log's ms is past
   * the cast's last logged landing's frame time.
   */
  readonly cites?: { readonly hit: LogHit; readonly afterMs: number; readonly lost?: NeededLoss };
}

/**
 * A replay landing as a `needed` line names it (round 22, the needed-pairing report point 1: a TAILKEPT `needed` line
 * named the lost hit but not the landing it had, so a tail kept by its own unlogged landing took a debug print to see):
 * its skill, hit and frame, whether its cast pinned it, the cast it belongs to (its placed start, ms) and whether that is
 * the tail's own cast, and the logged hit it stands for (its index in fx.hits; none: unpaired).
 */
export interface LandingNote {
  readonly skillId: string;
  readonly hitId: string;
  readonly frame: number;
  readonly pinned: boolean;
  readonly castStart: number | null;
  readonly tailOwn: boolean;
  readonly paired: number | null;
}

/**
 * The logged hit a cut's replay lost (cutTails' `needed`): its landing in the run before the cut, and in the run with
 * the cut the nearest landing of its operator with its event (within LANDING_NEAR_FRAMES) and what that one paired with.
 */
export interface NeededLoss {
  readonly hit: LogHit;
  readonly index: number;
  readonly before: LandingNote | null;
  readonly after: LandingNote | null;
}

/** A NeededLoss as words: "paired with attack4 hit_2 @47.50 s, unpinned, the tail's own; with the cut: none". */
export function neededLossText(l: NeededLoss, fx: Pick<LogFixture, "hits">): string {
  const note = (n: LandingNote) => {
    const of = n.tailOwn ? "the tail's own" : n.castStart !== null ? `of the cast placed at ${(n.castStart / 1000).toFixed(2)} s` : "a trigger's";
    return `${n.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${n.hitId} @${((n.frame * 1000) / FPS / 1000).toFixed(2)} s, ${n.pinned ? "pinned" : "unpinned"}, ${of}`;
  };
  const pairedText = (n: LandingNote) => (n.paired === null ? "unpaired" : `standing for ${(fx.hits[n.paired] as LogHit).event} at ${(((fx.hits[n.paired] as LogHit).t) / 1000).toFixed(2)} s`);
  const before = l.before ? `paired with ${note(l.before)}` : "paired with a status landing";
  const after = l.after ? `the nearest landing with its event ${note(l.after)}, ${pairedText(l.after)}` : "no landing of its operator with its event near it";
  return `${before}; with the cut: ${after}`;
}

/**
 * tailCuts' guards, in the order it tries them: `variant` (a logged landing landed as another cast's), `fight-end`
 * (within TAIL_NEAR_MS of the log's last hit), `away` (the tail starts in an away stretch), `landed` (a logged hit no
 * cast holds stands for one of the tail's landings: its operator, one of the
 * landing's events, within TAIL_LANDED_FRAMES), `status` (a logged status hit of its operator stands for a status
 * landing the tail set off), `shown-free` (a logged hit of its operator's casts no cast holds, near the tail), `effect`
 * (a run the tail started that the log lists), `needed` (its cut tried, the replay lost a logged hit's landing:
 * cutTails), `rounds` (no guard kept it, but cutTails' TAIL_CUT_ROUNDS were used). Until round 21 a `shown-own` guard
 * came before `shown-free`: the cast's
 * own last logged landing, logged a fraction of a ms past its frame's time, passed for another hit (143 of the
 * development logs' 217 TAILKEPT lines); what it kept that the log shows is what `landed` and `status` now read.
 * Until round 32 a `no-enemy` guard (no logged hit of anyone within TAIL_NEAR_MS after the tail's first landing) kept
 * the tail whole (31 TAILKEPT lines): such a tail is cut now, the frame before its first landing (tailCuts).
 */
export const TAIL_GUARDS = ["variant", "fight-end", "away", "landed", "status", "shown-free", "effect", "needed", "rounds"] as const;
export type TailGuard = (typeof TAIL_GUARDS)[number];

/**
 * The casts a replay played past what the log shows (engine assumption unlogged-tails `cut`, `cut-all`): a made cast
 * whose own landings after its last logged one stand for no logged hit, with no logged hit of its operator carrying one
 * of the skill's events within TAIL_NEAR_MS of them that no cast holds (the placement may have put the tail's hits
 * elsewhere), the first of them outside the away stretches and a logged hit of anyone within TAIL_NEAR_MS after it (the
 * enemy there, the log recording). The log records every landing that lands, so the cast ended between: right after its
 * last logged landing, at that landing's frame (ReplayCastOptions.endsAt). pending/zmdlogs-0c14fb3ce77d.json: Rossi's battle skill at
 * 35.40 s, its two charge hits logged, then neither her Lift at frame 35 nor the wolves and their bleed.
 */
export function tailCuts(run: ReplayRun, fx: LogFixture, placement: Placement, reading: string, kept?: TailKept[], needed?: ReadonlyMap<ReplayedCast, NeededLoss>, noEnemyCuts?: Set<ReplayedCast>, whiffCuts?: Set<ReplayedCast>): Map<ReplayedCast, number> {
  const out = new Map<ReplayedCast, number>();
  if (reading !== "cut" && reading !== "cut-all") return out;
  const hitDefs = new Map([...run.ctx.kits.values()].flatMap((k) => kitHitEntries(k).map((e) => [`${k.operator}|${e.skillId}|${e.hit.id}`, e.hit] as const)));
  const kinds: ReadonlySet<SkillType> = new Set<SkillType>(reading === "cut-all" ? ["basic", "battle", "combo", "ultimate"] : ["battle", "combo", "ultimate"]);
  const heldBy = new Map(run.made.flatMap((m) => m.c.landings.map((l) => [l.ref, m.c] as const)));
  const away = awayWindows(fx);
  const ms = (f: number) => (f * 1000) / FPS;
  const last = Math.max(0, ...fx.hits.map((h) => h.t));
  for (const m of run.made) {
    const c = m.c;
    if (c.cutAt !== undefined || c.unlogged || c.slot || c.inferred || c.listed || c.expires || c.beforeLog || c.kind === null || !kinds.has(c.kind) || c.landings.length === 0) continue;
    // Every logged landing of the cast landed as its own (not a cast made as another variant, whose path the log's keys don't follow).
    const refs = new Set(c.landings.map((l) => l.ref));
    const lastLogged = Math.max(...c.landings.map((l) => l.frame));
    const tail = landedHits(run.st).filter((h) => h.cast === m.index && h.ref === undefined && h.frame > lastLogged).sort((a, b) => a.frame - b.frame);
    const first = tail[0];
    const keep = (guard: TailGuard, why: string, cites?: TailKept["cites"]) => {
      if (first) kept?.push({ cast: c, frame: first.frame, why, guard, ...(cites ? { cites } : {}) });
    };
    if (landedHits(run.st).filter((h) => h.ref !== undefined && refs.has(h.ref) && h.cast === m.index).length !== refs.size) {
      keep("variant", "a logged landing of it landed as another cast's or not at all (a cast made as another variant: the log's keys don't follow its path)");
      continue;
    }
    if (!first) continue;
    const from = ms(first.frame);
    // Not at the fight's end (the kill drops what comes after it), nor in an away stretch (nothing lands there).
    if (from > last - TAIL_END_MS) {
      keep("fight-end", `its tail starts within ${TAIL_END_MS / 1000} s of the log's last hit (the kill drops what comes after it)`);
      continue;
    }
    const awayAt = away.find((w) => from > w.from && from < w.to);
    if (awayAt) {
      keep("away", `its tail starts in an away stretch (${(awayAt.from / 1000).toFixed(2)}–${(awayAt.to / 1000).toFixed(2)} s: nothing lands there)`);
      continue;
    }
    // No logged hit of anyone after its tail's first landing: the enemy wasn't there to hit (the log records every
    // landing that lands), so the tail's landings found no target and did nothing, while what the cast ran before them
    // without a target stays. Cut the frame before the first of them, not at its last logged landing (543f9273c31e:
    // Kay's battle skill at 22.53 s, its leap hit logged, its salvages at frames 3 / 9 / 15 listed (22.62, 22.83,
    // 23.13 s), no logged hit 23.19–28.04 s; its bash at frame 48 kept its Hot Edgy Naives: the 30.02 s bash's value
    // and Combustion need all three; until round 32 the tail was kept whole, TAILKEPT `no-enemy`, and its bash took them).
    const there = (f: number) => fx.hits.some((h) => h.t >= ms(f) && h.t <= ms(f) + TAIL_NEAR_MS);
    const noEnemy = !there(first.frame);
    // A tail landing a cut at its last logged landing wouldn't have stopped (TAIL_WHIFF `cast-bound`): detached, or
    // launched by then (schedule.ts castBound, from the kit: KitHit.launch on the cast's start; a volley by its first).
    const castFrame = run.st.casts[m.index]?.frame ?? frameOf(c.start);
    const goesOn = (x: LandedHit) => {
      const k = hitDefs.get(`${x.operator}|${x.skillId}|${x.hitId}`);
      const launch = k === undefined ? null : launchOf(k, 0);
      return launch !== null && castFrame + launch <= lastLogged;
    };
    const whiff = TAIL_WHIFF === "cast-bound" ? !tail.some((x) => !goesOn(x) && there(x.frame)) : TAIL_WHIFF === "no-enemy" && noEnemy;
    const cutAt = noEnemy || whiff ? Math.max(lastLogged, first.frame - 1) : lastLogged;
    const end = (tail.at(-1) as LandedHit).frame + 1;
    const atTail = (f: number) => tail.some((h) => f >= h.frame && f <= h.frame + TAIL_EFFECT_FRAMES);
    const after = (h: LogHit) => Math.round((h.t - ms(lastLogged)) * 10) / 10;
    const free = (h: LogHit, i: number) => h.operator === c.operator && h.t > ms(lastLogged) && !heldBy.has(String(i));
    // What the guard stands for: the tail's landings, or what they set off, are in the log (round 21). Not the cast's
    // own logged landings: its last one, logged a fraction of a ms past its frame's time, passed the earlier `h.t >
    // ms(lastLogged)` test for another hit (143 of 217 TAILKEPT lines; docs/tried/2026-11-27-tail-own-landing.diff).
    // A logged hit no cast holds with the event of one of the tail's landings, near it: the free match would pair them
    // (buffreplay.ts), so cutting the tail drops a landing the log has (9847: Liino's battle skill at 75.44 s, its
    // volleys from 78.30 s matched freely, 2.4 s after the tail's first landing, and the stance's ticks after them).
    const events = new Map(kitHitEntries(run.ctx.kits.get(c.operator)).map((e) => [`${e.skillId}|${e.hit.id}`, e.hit.events] as const));
    const landedAt = fx.hits.findIndex((h, i) => free(h, i) && tail.some((x) => Math.abs(frameOf(h.t) - x.frame) <= TAIL_LANDED_FRAMES && (events.get(`${x.skillId}|${x.hitId}`) ?? []).includes(h.event)));
    if (landedAt >= 0) {
      const h = fx.hits[landedAt] as LogHit;
      keep("landed", `a logged hit no cast holds, ${h.event} at ${(h.t / 1000).toFixed(2)} s, stands for one of its tail's landings (its event, within ${TAIL_LANDED_FRAMES} frames): the log has the tail`, { hit: h, afterMs: after(h) });
      continue;
    }
    // A logged status hit of its operator whose nearest status landing of its kind and element the tail set off (at one
    // of its landings): the tail's effect is in the log (c4f3: Pogranichnik's battle skill at 108.08 s, its hit_2 at
    // 109.33 s the Breach the log has at 109.01 s, with its Fervent Morale and weapon's team ATK that 78 later hits read).
    const statuses = landedHits(run.st).filter((x) => x.skillId.startsWith("reaction:") && x.operator === c.operator);
    // Never a Combustion's tick, which comes each second whatever lands then (0c14's 37.59 s tick kept the tail of
    // Rossi's battle skill at 35.40 s, whose Lift, wolves and Razor Clawmark the log never has: round 91).
    const statusAt = fx.hits.findIndex((h) => {
      const r = h.operator === c.operator && h.t > ms(lastLogged) ? parseReactionEvent(h.event) : null;
      if (!r || r.kind === "combustionTick") return false;
      const f = frameOf(h.t);
      const same = statuses.filter((x) => x.skillId === `reaction:${r.kind}` && x.element === r.element && Math.abs(x.frame - f) <= TAIL_LANDED_FRAMES);
      const nearest = Math.min(...same.map((x) => Math.abs(x.frame - f)));
      return same.some((x) => atTail(x.frame) && Math.abs(x.frame - f) === nearest);
    });
    if (statusAt >= 0) {
      const h = fx.hits[statusAt] as LogHit;
      keep("status", `a logged status hit of its operator, ${h.event} at ${(h.t / 1000).toFixed(2)} s, stands for a status landing its tail set off (the nearest of its kind, within ${TAIL_LANDED_FRAMES} frames): the tail's effect is in the log`, { hit: h, afterMs: after(h) });
      continue;
    }
    // A logged hit of the operator's casts (not a status's or a trigger's) that no cast holds, near the tail: this
    // cast's, placed elsewhere or matched freely (a follow-up's, a tick's), so the log shows more of it.
    const shownAt = fx.hits.findIndex((h, i) => free(h, i) && h.t <= from + TAIL_NEAR_MS && (placement.hits.get(h)?.cast.kind ?? null) !== null);
    if (shownAt >= 0) {
      const h = fx.hits[shownAt] as LogHit;
      keep("shown-free", `a logged hit of its operator's casts no cast holds, ${h.event} at ${(h.t / 1000).toFixed(2)} s, may be its tail's (placed elsewhere or matched freely)`, { hit: h, afterMs: after(h) });
      continue;
    }
    // A new run of a decided game buff the replay starts from the cut to the tail's end that the log lists then and not
    // before: the tail's effects came, so its landings did, unlogged (db87's Camille ultimate at 7.61 s: her gear set's
    // DMG and her weapon's ATK and Heat DMG on Laevatain from 13.42 s, after hits the log doesn't have). Only a run that
    // starts at one of the tail's landings (within TAIL_EFFECT_FRAMES after it): another cast's buff in that time says
    // nothing of the tail (d774d0ce7bd3: Zhuang Fangyi's battle skill at 103.28 s, three strikes logged; a gear set's
    // team ATK from Arcane's ultimate hit at 107.07 s, two frames before a tail strike, kept six strikes and a 152k final
    // the log doesn't have).
    const listed = (g: string, a: number, b: number) => fx.hits.some((h) => h.t >= a && h.t <= b && h.effects.some((e) => e.buff === g));
    let effect: { buff: string; start: number } | undefined;
    for (const [key, list] of run.instances) {
      const g = key.split("|", 1)[0] as string;
      const x = list.find((x) => x.start > lastLogged && x.start <= end && atTail(x.start) && listed(g, ms(x.start), ms(x.start) + TAIL_NEAR_MS) && !listed(g, ms(lastLogged) - TAIL_NEAR_MS, ms(lastLogged)));
      if (x) {
        effect = { buff: g, start: x.start };
        break;
      }
    }
    // At its last logged landing's own frame: an end runs after that frame's hits (schedule.ts IN_FRAME), so a tail landing
    // the frame after is cut too (c83c75d02a85: Si's combo final at 56.73 s, a frame after her last logged slash, 5.0% of
    // the fight, landed past a cut at lastLogged + 1).
    if (effect) {
      keep("effect", `a new run of ${effect.buff} starts at its tail's landing (${(ms(effect.start) / 1000).toFixed(2)} s) that the log lists then and not before: the tail's effects came, so its landings did`);
      continue;
    }
    // Its cut tried (cutTails): the replay without the tail lost a logged hit's landing, so what the tail set off is in the log.
    const need = needed?.get(c);
    if (need) {
      const h = need.hit;
      keep("needed", `the replay with it cut lost the landing of a logged hit, ${h.event} of ${h.operator} at ${(h.t / 1000).toFixed(2)} s (${neededLossText(need, fx)}): what the tail set off (a buff, a status, SP or energy, a later cast) is in the log`, { hit: h, afterMs: after(h), lost: need });
      continue;
    }
    if (noEnemy) noEnemyCuts?.add(c);
    if (whiff) whiffCuts?.add(c);
    out.set(c, cutAt);
  }
  return out;
}

/**
 * The logged hits a run has a landing for, by index (cutTails' `needed` guard): a kit hit its kit landing as the check
 * pairs them (landingpairs.ts pairKitLandings: a pinned landing, else a trigger's landing of its operator with its
 * event, each landing once), a status hit a status landing of its operator, kind and element within
 * TAIL_LANDED_FRAMES (the status pairing needs the check's value fits: statuspairs.ts). Up to the run's break. Until
 * round 22 a kit hit took any landing of its operator with its event within TAIL_LANDED_FRAMES, a cast's unpinned
 * tail landing too and none once only: abfd's two 64.10 s Si attack-4 hits, pinned to an attack 4 a cut ended, counted
 * as shown by the next attack 4's tail.
 */
export function loggedShown(run: ReplayRun, fx: LogFixture, casts: readonly ReplayedCast[]): Set<number> {
  return new Set(loggedShownLandings(run, fx, casts).keys());
}

/** loggedShown with each hit's kit landing (null: a status hit, shown by a status landing). */
export function loggedShownLandings(run: ReplayRun, fx: LogFixture, casts: readonly ReplayedCast[]): Map<number, LandedHit | null> {
  const out = new Map<number, LandedHit | null>();
  const before = (i: number) => run.brokenAt === null || frameOf((fx.hits[i] as LogHit).t) < run.brokenAt;
  for (const [i, x] of pairKitLandings(landedHits(run.st), fx, [...run.ctx.kits.values()], casts)) if (x.ref !== undefined || before(i)) out.set(i, x);
  const near = new Map<string, number[]>();
  for (const x of landedHits(run.st)) {
    if (!x.skillId.startsWith("reaction:")) continue;
    const key = `${x.operator}|${x.skillId}|${x.element}`;
    near.set(key, [...(near.get(key) ?? []), x.frame]);
  }
  fx.hits.forEach((h, i) => {
    const r = out.has(i) || !before(i) ? null : parseReactionEvent(h.event);
    if (!r) return;
    const f = frameOf(h.t);
    if ((near.get(`${h.operator}|reaction:${r.kind}|${r.element}`) ?? []).some((x) => Math.abs(x - f) <= TAIL_LANDED_FRAMES)) out.set(i, null);
  });
  return out;
}

/** A run's landing as a LandingNote: its cast by LandedHit.cast (Made.index), the tail's own when that is `tail`. */
function landingNote(run: ReplayRun, x: LandedHit, tail: ReplayedCast, paired: ReadonlyMap<number, LandedHit | null>): LandingNote {
  const made = x.cast !== undefined ? run.made.find((m) => m.index === x.cast) : undefined;
  const at = [...paired].find(([, y]) => y === x)?.[0];
  return { skillId: x.skillId, hitId: x.hitId, frame: x.frame, pinned: x.ref !== undefined, castStart: made ? made.c.start : null, tailOwn: made !== undefined && (made.c === tail || (made.c.operator === tail.operator && made.c.skillId === tail.skillId && made.c.start === tail.start)), paired: at ?? null };
}

/** The logged hit `i` a cut lost (cutTails' `needed`), with its landing before and the nearest one with its event after. */
function neededLoss(fx: LogFixture, i: number, main: ReplayRun, mainShown: ReadonlyMap<number, LandedHit | null>, run: ReplayRun, shown: ReadonlyMap<number, LandedHit | null>, tail: ReplayedCast): NeededLoss {
  const hit = fx.hits[i] as LogHit;
  const had = mainShown.get(i) ?? null;
  const events = new Map([...run.ctx.kits.values()].flatMap((k) => kitHitEntries(k).map((e) => [`${k.operator}|${e.skillId}|${e.hit.id}`, e.hit.events] as const)));
  const f = frameOf(hit.t);
  const near = landedHits(run.st)
    .filter((x) => x.operator === hit.operator && Math.abs(x.frame - f) <= LANDING_NEAR_FRAMES && (events.get(`${x.operator}|${x.skillId}|${x.hitId}`) ?? []).includes(hit.event))
    .sort((a, b) => Math.abs(a.frame - f) - Math.abs(b.frame - f))[0];
  return { hit, index: i, before: had ? landingNote(main, had, tail, mainShown) : null, after: near ? landingNote(run, near, tail, shown) : null };
}

/**
 * Engine assumption unlogged-tails (`cut`, `cut-all`): the casts tailCuts names ended after their last logged landing, the
 * earliest first and the replay made again after each (a cut changes what follows: 0c14's Rossi at 35.40 s takes the
 * Vulnerable stack that her 52.04 s battle skill's follow-up needed), at most TAIL_CUT_ROUNDS. A cut whose replay loses
 * the landing of a logged hit the run before it had (loggedShown) is undone and the tail kept (`needed`): the tail's
 * effects are in the log (round 21; 9847: Liino's battle skill at 75.44 s, the volley timer it opens at its frame 45, after
 * its last logged projectile, whose volleys the log has from 78.36 s). Returns the last run, its casts, the cuts and what
 * the guards kept on that run (TAILKEPT).
 */
export function cutTails(first: ReplayRun, casts: readonly ReplayedCast[], rerun: (casts: readonly ReplayedCast[], from: ReplayRun) => ReplayRun, fx: LogFixture, placement: Placement, reading: string): { main: ReplayRun; casts: readonly ReplayedCast[]; cuts: Map<ReplayedCast, number>; kept: TailKept[] } {
  let main = first;
  let list = casts;
  const cuts = new Map<ReplayedCast, number>();
  const needed = new Map<ReplayedCast, NeededLoss>();
  for (let round = 0; round < TAIL_CUT_ROUNDS; round++) {
    const noEnemy = new Set<ReplayedCast>();
    const whiffs = new Set<ReplayedCast>();
    const next = [...tailCuts(main, fx, placement, reading, undefined, needed, noEnemy, whiffs)].sort((a, b) => a[1] - b[1])[0];
    if (!next) break;
    const [cast, frame] = next;
    const cut = { ...cast, cutAt: frame, ...(whiffs.has(cast) ? { whiffs: true as const } : {}) };
    const tried = list.map((c) => (c === cast ? cut : c));
    // The replay with the cut, from the run without it (rerun's `from`: it resumes there, replayOnce's ReplayPass.from).
    const run = rerun(tried, main);
    const shown = loggedShownLandings(run, fx, tried);
    const mainShown = loggedShownLandings(main, fx, list);
    // Only a logged hit after the cut (its frame past the cast's last logged landing): the tail's landings and what they
    // set off come after it. One logged before it the pairing took a tail landing for (c83c75d02a85 47.17 s: four of eight
    // batched Arcane attack-4 hits, the placement's twins, paired with the 47.23 s cast's unlogged landings at 47.50 and
    // 47.60 s, 13 frames on) says nothing of the tail. split:needed-after
    const lost = [...mainShown.keys()].filter((i) => !shown.has(i) && frameOf((fx.hits[i] as LogHit).t) > frame && (run.brokenAt === null || frameOf((fx.hits[i] as LogHit).t) < run.brokenAt)).sort((a, b) => a - b)[0];
    if (lost !== undefined && (NO_ENEMY_NEEDED || !noEnemy.has(cast))) {
      needed.set(cast, neededLoss(fx, lost, main, mainShown, run, shown, cast));
      continue;
    }
    cuts.set(cut, frame);
    list = tried;
    main = run;
  }
  const kept: TailKept[] = [];
  // Casts the round limit left uncut, said as such (TAILKEPT `rounds`).
  for (const [cast, frame] of tailCuts(main, fx, placement, reading, kept, needed)) {
    kept.push({ cast, frame, guard: "rounds", why: `every guard passed, but the cut's ${TAIL_CUT_ROUNDS} rounds (one replay each) were used: not cut` });
  }
  return { main, casts: list, cuts, kept };
}

/** An operator's basic attacks the attack input repeats: not a finisher (skillSpecification 8) or a dive (6), nor a follow-up. */
function attackSteps(ctx: TimelineContext, operator: string): string[] {
  return (ctx.kits.get(operator)?.skills ?? []).filter((k) => k.kind === "basic" && !k.followUpOnly && ![6, 8].includes(ctx.data.skills[k.skillId]?.timing?.specification ?? 0)).map((k) => k.skillId);
}

/**
 * Whether the kit allows none of a logged basic attack's skills (its placed one and the operator's others with its key)
 * at its frame in the replay (the state there): its `available` isn't met (Typhoeus's floating shots need her hover and
 * their attempt index). Only a cast the log shows by its own hits.
 */
function unmet(ctx: TimelineContext, st: TimelineState, c: ReplayedCast, f: number): boolean {
  if (c.unlogged || c.slot || c.kind !== "basic" || c.landings.length === 0) return false;
  const kit = ctx.kits.get(c.operator);
  const skills = [c.skillId, ...(kit?.skills ?? []).filter((k) => k.kind === "basic" && k.hits.some((h) => h.events.includes(c.key))).map((k) => k.skillId)];
  return skills.every((s) => !skillAvailable(ctx, st, c.operator, s, f));
}

/** The most casts that hit nothing added before one logged cast (Typhoeus's hover takes at most 4 shots before the 5th, which ends it). */
const UNLOGGED_MAX = 4;
/** The most shots that landed in a kill gap unloggedCasts adds for one spent need (a hover's five, its first logged). */
const HOVER_MAX = 5;

/** How many times unloggedCasts looks again for a shot's first frame from a later state (a stop held the earlier one). */
const FIRST_TRIES = 3;

/** The most logged casts the replay adds casts that hit nothing before (unloggedCasts), per fight. */
export const UNLOGGED_ROUNDS = 12;

/** One replay's casts as made and its steps, for unloggedCasts. */
interface UnloggedSearch {
  readonly ctx: TimelineContext;
  readonly made: readonly { readonly c: ReplayedCast; readonly f: number; readonly post: TimelineState }[];
  readonly steps: readonly { readonly frame: number; readonly cast: ReplayedCast | null }[];
}

/**
 * Casts that hit nothing (ReplayedCast.unlogged), which no log shows (ZMDLogs lists hits; a shot that hits nothing leaves no
 * entry: the owner, who plays Typhoeus, 2026-11-15: holding attack while she hovers, she keeps shooting when the shots
 * hit nothing), added before a logged cast the kit allows none of its skills for (unmet): the fewest of the operator's
 * basic-attack steps (unloggedStep) after its previous cast that make the kit allow it, each at the earliest frame that
 * still does, the latest first; none when no number up to UNLOGGED_MAX does (9090afbacec9: Typhoeus's shot at 57615 ms,
 * no hit by anyone from 57.9 to 60.6 s, a shot at 60630 ms that needs her hover, which idles out 1.9 s after a shot). Each
 * candidate is judged by making the casts from the previous one's state to the need's frame (`make`: the replay's own
 * cast making, the others' casts in between included).
 *
 * A spent need whose stretch is a kill gap with a target left (spent `landed`, targets.ts gapsWithTargetsLeft) gets shots
 * that hit that target, which the log leaves out: inside the gap, each at its first frame, and the hover's remaining
 * shots after them up to HOVER_MAX (she holds attack); their hits land (ReplayedCast.unlogged `landed`) and the totals
 * leave them out with the gap (round 39: 9c6e's weapon lists four burst layers from 64.71 to 67.53 s, which shots that
 * hit nothing never gave; with them 73.95 s reads its four layers and the 77.70 s combo its eight Signs).
 *
 * Only the cast steps between are made again (`hold`: the logged ticks, purges, lane ends and target losses as the
 * replay applies them at each frame); the other steps of that span are not (round 28, the hover report point 3): a
 * hidden hold (ReplayStep.hold), a hold at a Stagger break (breakHold), a whole-game pause (pause), a Stagger's start or
 * recovery and a battle event (a target's death). A trial across one of them is judged without it, so an unlogged shot
 * whose need lies past a pause or a break hold may be found too early or not at all. Running the trial over every step
 * (one step function shared with replayOnce's loop) moves verdicts: the backlog's accuracy list.
 */
export function unloggedCasts(r: UnloggedSearch, need: Need, make: (st: TimelineState, c: ReplayedCast, f: number) => { st: TimelineState; skillId: string | null }, hold: (st: TimelineState, frame: number) => TimelineState, hits: readonly Pick<LogHit, "t" | "operator" | "event">[]): ReplayedCast[] {
  const earlier = r.made.filter((m) => m.c.operator === need.c.operator && m.f < need.f);
  if (!need.spent) {
    const prev = earlier.at(-1);
    return prev ? unloggedAfter(r, need, prev, make, hold, hits) : [];
  }
  // A spent stack (spentNeed): the casts that hit nothing come after any of the operator's last SPENT_PREVS casts before
  // the away stretch's end, the latest that has room for them first (9c6e97486a9d: after the 63.30 s shot, not the
  // 76.40 s battle skill before the need).
  const awayTo = need.spent.awayTo;
  const before = awayTo === undefined ? earlier : earlier.filter((m) => m.f <= awayTo);
  for (const prev of before.slice(-SPENT_PREVS).reverse()) {
    const shots = unloggedAfter(r, need, prev, make, hold, hits);
    if (shots.length) return shots;
  }
  return [];
}

/** How many of the operator's casts before a spent need unloggedCasts tries the casts that hit nothing after. */
const SPENT_PREVS = 8;

/** unloggedCasts after one earlier cast of the need's operator (`prev`, as made). */
function unloggedAfter(r: UnloggedSearch, need: Need, prev: UnloggedSearch["made"][number], make: (st: TimelineState, c: ReplayedCast, f: number) => { st: TimelineState; skillId: string | null }, hold: (st: TimelineState, frame: number) => TimelineState, hits: readonly Pick<LogHit, "t" | "operator" | "event">[]): ReplayedCast[] {
  const { ctx } = r;
  const op = need.c.operator;
  const [i, j] = [r.steps.findIndex((s) => s.cast === prev.c), r.steps.findIndex((s) => s.cast === need.c)];
  if (i < 0 || j < 0) return [];
  const between = r.steps.slice(i + 1, j).flatMap((s) => (s.cast ? [{ frame: s.frame, cast: s.cast }] : []));
  const shot = (t: number): ReplayedCast => {
    const start = (t * 1000) / FPS;
    return keptPrevious({ operator: op, key: "", group: "", skillId: need.c.skillId, kind: "basic", start, lastHit: start, keepPrevious: false, landings: [], unlogged: { skill: need.c.skillId, at: need.c.start, hits: need.spent?.landed ? "landed" : "none" } }, prev.c);
  };
  /** The casts from the previous one's state with these shots, to `until`: the skills the shots were made as (null: not every shot was), and the state then. */
  const tried = new Map<string, { skills: string[] | null; st: TimelineState }>();
  const trial = (times: readonly number[], until: number): { skills: string[] | null; st: TimelineState } => {
    const key = `${times.join(",")}|${until}`;
    const known = tried.get(key);
    if (known) return known;
    const r = trialOf(times, until);
    tried.set(key, r);
    return r;
  };
  const trialOf = (times: readonly number[], until: number): { skills: string[] | null; st: TimelineState } => {
    const events = [...between.filter((x) => x.frame <= until).map((x) => ({ ...x, shot: false })), ...times.filter((t) => t <= until).map((t) => ({ frame: t, cast: shot(t), shot: true }))].sort((a, b) => a.frame - b.frame || Number(a.shot) - Number(b.shot));
    let st = prev.post;
    const skills: string[] = [];
    for (const e of events) {
      st = hold(st, Math.max(e.frame, st.frame));
      try {
        const m = make(st, e.cast, Math.max(e.frame, st.frame));
        if (e.shot && m.skillId === null) return { skills: null, st };
        if (e.shot) skills.push(m.skillId as string);
        st = m.st;
      } catch (err) {
        if (e.shot) return { skills: null, st };
        if (!(err instanceof Error)) throw err;
      }
    }
    return { skills, st: advance(ctx, hold(st, Math.max(until, st.frame)), Math.max(until, st.frame)) };
  };
  const ok = (times: readonly number[]) => {
    const t = trial(times, need.f);
    if (t.skills === null) return false;
    if (need.spent) return (t.st.stacks[op]?.[need.spent.stack] ?? 0) < need.spent.atLeast && !unmet(ctx, t.st, need.c, need.f);
    return !unmet(ctx, t.st, need.c, need.f);
  };
  // Shots that landed in a kill gap with a target left (spent `landed`) start inside it: after it the log shows the hits.
  const reach = need.spent?.landed && need.spent.awayTo !== undefined ? Math.min(need.f, need.spent.awayTo + 1) : need.f;
  /** The skill a shot at `t` after `times` is made as, or null. */
  const madeAs = (times: readonly number[], t: number) => trial([...times, t], t).skills?.at(-1) ?? null;
  /**
   * The first frame after `times` a shot can start (the earliest start from the state after them, of a step the kit
   * allows), and its step. Where none can start there, again from the state there: a time stop cast in between holds
   * the earliest start the state before it gave (dbaee23b801d: Typhoeus's battle skill at 0.85 s, then Li Zhiyan's
   * ultimate stop from 0.93 to 2.50 s; her first shot can't start at 1.7 s, the end of her battle skill's action).
   */
  const first = (times: readonly number[]): { t: number; skill: string } | null => {
    let from = (times.at(-1) ?? prev.f) + 1;
    for (let tries = 0; tries < FIRST_TRIES && from < reach; tries++) {
      const st = trial(times, from).st;
      const at = from;
      const starts = attackSteps(ctx, op).flatMap((skill) => {
        if (!skillAvailable(ctx, st, op, skill, at)) return [];
        const e = earliestStart(ctx, st, { operator: op, skill });
        return "error" in e || e.frame >= reach ? [] : [e.frame];
      });
      const sorted = [...new Set(starts)].sort((a, b) => a - b);
      for (const t of sorted) {
        const skill = madeAs(times, t);
        if (skill !== null) return { t, skill };
      }
      if (sorted.length === 0) return null;
      from = Math.max(from, (sorted[0] as number) + 1);
    }
    return null;
  };
  /**
   * The last frame before the need a shot after `times` can start as the same step as at its first (the operator's state
   * ends it: Typhoeus's hover, after which the attack input is her grounded attack 1).
   */
  const last = (times: readonly number[], from: { t: number; skill: string }): number => {
    const same = (t: number) => madeAs(times, t) === from.skill;
    let [lo, hi] = [from.t, reach - 1];
    if (same(hi)) return hi;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (same(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  // Only where the log shows no hit of the need's key from the first frame another attack could start: one there is a cast
  // the placement put elsewhere, not one that hit nothing (fc63a2001251: the shot at 95138 ms, whose cast the placement
  // started at 93999 ms from the burst before it).
  const opening = first([]);
  if (!opening || hits.some((h) => h.operator === op && h.event === need.c.key && frameOf(h.t) >= opening.t && frameOf(h.t) < need.f)) return [];
  // The fewest: each shot as late as it can be (the longest reach), until the need is met.
  const times: number[] = [];
  for (let k = 1; k <= UNLOGGED_MAX; k++) {
    const a = k === 1 ? opening : first(times);
    if (a === null) return [];
    // Inside a kill gap (spent `landed`) each at its first: the gap, not the hover, bounds them.
    times.push(need.spent?.landed ? a.t : last(times, a));
    if (!ok(times)) continue;
    if (need.spent?.landed) {
      // She holds attack while she hovers (the owner, 2026-11-15): the rest of the hover's shots fire too, each at its
      // first, inside the gap (9c6e: four of her weapon's burst layers listed from 64.71 to 67.53 s).
      const hover = (skill: string) => ctx.kits.get(op)?.skills.find((k) => k.skillId === skill)?.available !== undefined;
      for (let a = first(times); a && times.length < HOVER_MAX && hover(a.skill); a = first(times)) times.push(a.t);
      return times.map(shot);
    }
    // The earliest that still meet it: the latest shot first, each as early as it can be with the later ones where they are.
    for (let n = times.length - 1; n >= 0; n--) {
      let [lo, hi] = [first(times.slice(0, n))?.t ?? (times[n] as number), times[n] as number];
      const at = (t: number) => times.map((x, m) => (m === n ? t : x));
      if (ok(at(lo))) hi = lo;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (ok(at(mid))) hi = mid;
        else lo = mid;
      }
      times[n] = hi;
    }
    return times.map(shot);
  }
  return [];
}

/**
 * Whether a logged cast made as `skillId` at `f` comes before the replay's own cooldown has it ready (the state
 * advanced to `f`; a frame's slack as castFlag's): EarlyCast, else undefined. Basic attacks and casts that hit nothing
 * have none. Read only: makeCast forces the cast either way.
 */
export function cooldownEarly(ctx: TimelineContext, st: TimelineState, c: Pick<ReplayedCast, "operator" | "kind" | "unlogged">, skillId: string, f: number): EarlyCast | undefined {
  if (c.unlogged || c.kind === "basic") return undefined;
  const readyAt = Math.ceil(st.readyAt[skillId] ?? 0);
  if (readyAt <= f + 1) return undefined;
  const last = st.casts.findLast((x) => x.operator === c.operator && x.skill === skillId && x.frame < f);
  const readyAfter = last ? st.readySets?.findLast((x) => x.skillId === skillId && x.frame === last.frame)?.to : undefined;
  return { readyAt, ...(last ? { last: { frame: last.frame, cooldownFrames: skillCosts(ctx, c.operator, skillId, last.frame).cooldownFrames, ...(readyAfter !== undefined ? { readyAfter } : {}) } } : {}) };
}

/** Whether a logged cast made as `skillId` at `f` goes against the kit (BuffReplay.castFlags), the state advanced to `f`. */
function castFlag(ctx: TimelineContext, st: TimelineState, c: ReplayedCast, skillId: string, f: number): CastFlag | undefined {
  if (c.unlogged || c.slot || c.kind === "basic") return undefined;
  if (!skillAvailable(ctx, st, c.operator, skillId, f)) {
    const own = [...new Set(st.buffs.filter((b) => b.owner === c.operator && activeAt(b, f)).map((b) => b.id))];
    return { cast: c, skillId, frame: f, kind: "forced", why: `its kit makes it unavailable then (the operator's own buffs: ${own.join(", ") || "none"})` };
  }
  const cur = st.acting[c.operator];
  if (!cur || cur.auto || cur.skill === skillId) return undefined;
  const sec = (frame: number) => ((frame * 1000) / FPS / 1000).toFixed(2);
  // The gates alone (`at`: an interrupt doesn't wait for the running cast's hits): its uncuttable frames.
  if (exclusiveUntil(ctx, st, c.operator) > f + 1) {
    const r = earliestStart(ctx, st, { operator: c.operator, skill: skillId, at: f });
    // The gate that binds, in words (timing.ts startGateWords; round 23, the break-combo report point 1).
    if (!("error" in r) && r.frame > f + 1) return { cast: c, skillId, frame: f, kind: "inside", why: `${r.frame - f} frame(s) before ${cur.skill} lets it start (the kit allows it from ${sec(r.frame)} s; held by ${startGateWords(ctx, st, c.operator, skillId, f, r.frame).words})` };
  }
  // A legal interrupt that cancels hits of the running cast still due (round 8: the flag counted these as uncuttable).
  const landed = ownHitsLanded(st, c.operator);
  if (landed <= f + 1) return undefined;
  const index = cur.cast ?? st.casts.findLastIndex((x) => x.operator === c.operator);
  const pending = st.scheduled.filter((x) => x.kind === "hit" && x.cast?.operator === c.operator && x.cast.index === index && x.frame > f).length;
  // A cast that keeps its previous cast's hits (ReplayedCast.keepPrevious) cuts none of them (round 21: the line said "cuts").
  if (c.keepPrevious) return { cast: c, skillId, frame: f, kind: "cuts", why: `interrupts ${cur.skill} and keeps its ${pending} pending hit(s) (its own hits due until ${sec(landed)} s): keepPrevious, ${c.keepPreviousWhy ?? "set by the cast's assembly"}` };
  return { cast: c, skillId, frame: f, kind: "cuts", why: `cuts ${pending} pending hit(s) of ${cur.skill} (its own hits due until ${sec(landed)} s): an interrupt the kit allows` };
}

/**
 * Replays a logged fight's casts through the timeline (see the file
 * comment). Casts of skills only their own skill casts (KitSkill.followUpOnly)
 * are left to the engine; crits are never rolled (crit-triggered buffs are
 * left to the log: `undecided`). The state is read at every logged hit and
 * REPLAY_EDGE_MS either side of it.
 */
/** A logged cast as one replay made it (replayOnce): its frame, skill, the states either side, and what it found. */
type Made = { c: ReplayedCast; f: number; skillId: string; pre: TimelineState; post: TimelineState; index: number; link: number; windowCount: number | null; consumed: ConsumedBuffs; inferred?: string; rule?: MadeRule; dropped?: readonly JumpDrop[]; keptSkipped?: readonly JumpDrop[]; openers?: readonly WindowOpener[]; early?: EarlyCast };

/**
 * The window a combo's press took from the opener logged inside its own slow-down (openerAhead): the frame the replay
 * opened it at, its count and the source its trigger saw. OPENER lines.
 */
export interface WindowOpener {
  readonly frame: number;
  readonly count: number;
  readonly source?: string;
  /**
   * The battle event behind the opening (TimelineState.comboWindow `event`: the engine's WindowOpener), record only:
   * the OPENER line names it (the backlog-after-round-60 point 4).
   */
  readonly event?: TimelineWindowOpener;
}

/**
 * A kit jump of a replayed cast that its logged landings contradicted, which the engine dropped (drivers.ts replayCast
 * `dropped`): the jump (its frame, from and to on the cast's timeline) and the pinned landings in the part it would have
 * skipped. JUMPDROP lines (`zmdlogs replay`, `zmdlogs decisions`). `path`: the cast's other planned jumps and what became
 * of each (drivers.ts PlannedJump; round 44, the round-43-time-gates report point 2).
 */
export interface JumpDrop {
  readonly frame: number;
  readonly from: number;
  readonly to: number;
  readonly landings: readonly { readonly hitId: string; readonly frame: number }[];
  readonly path?: readonly PlannedJump[];
}
/**
 * A logged cast the kit allows none of its skills for at its frame in the replay (unloggedCasts), and the state before it;
 * with `spent`, one the kit allows whose stack-gated hit the log shows the game didn't have (spentNeed): met where the
 * operator's stack is below `atLeast` at the cast.
 */
/** `spent.awayTo`: the frame the enemy-away stretch the shots flew in ends (replayOnce awaySince). */
/** `spent.landed`: the stretch was a kill gap with a target left (targets.ts gapsWithTargetsLeft): the shots landed there, at no damage the log records. */
type Need = { c: ReplayedCast; f: number; spent?: { readonly stack: string; readonly atLeast: number; readonly awayTo?: number; readonly landed?: true } };

/**
 * A logged basic attack made as a skill whose hit gated on a stack the cast uses up (KitHit.requires with atLeast and
 * consume: Typhoeus's Power Shot on a Hunting Arrow) the replay's state allows at its frame (`pre`), while the log shows
 * none of the gated hits that carry an event of their own (her Power Shot's Nature burst,
 * buff_common_natural_natural_triggered_typhoea) for the cast, though its logged hits killed nothing and the log goes
 * on past it: the game's stack was below the gate there (a plain shot). Its need (unloggedCasts `spent`): casts that hit
 * nothing which used the stack up, after an earlier cast of the operator's (the owner, 2026-11-15: holding attack while
 * she hovers, she keeps shooting when the shots hit nothing). 9c6e97486a9d 77.36 s: her shots there 17,822 on two
 * Wanderers, the plain shot's value exactly (×0.74 the Power Shot's), and no burst; her 63.30 s shot killed the last
 * Wanderer there, the next came at 67.64 s, and the hover's shots 2–4 after the kill used the arrows the 53.47 s combo
 * gave (the 4.3 s stretch without a logged hit: kill-gaps; round 39: a target was left, and those shots hit it, spent
 * `landed`). Of the 369 shots the development logs' replays make, it is the
 * only one (scripts/probes/typhoeus/power-without-burst.ts). Read only after an enemy-away stretch (replayOnce
 * awaySince): under kill-gaps `there` the target stays, no shot hits nothing, and the search (each of the last
 * SPENT_PREVS casts' trials) cost 9c6e's replay ×4.6.
 */
function spentNeed(ctx: TimelineContext, pre: TimelineState, c: ReplayedCast, skillId: string | null, hits: readonly LogHit[]): Need["spent"] | undefined {
  if (skillId === null || c.unlogged || c.slot || c.kind !== "basic" || c.landings.length === 0) return undefined;
  const skill = ctx.kits.get(c.operator)?.skills.find((k) => k.skillId === skillId);
  if (!skill) return undefined;
  const logged = c.landings.map((l) => hits[Number(l.ref)]);
  if (logged.some((h) => !h || (h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value))) return undefined;
  if (!hits.some((h) => h.t > c.lastHit + 1000)) return undefined;
  for (const gate of skill.hits) {
    const req = gate.requires;
    if (!req?.consume || req.atLeast === undefined || (pre.stacks[c.operator]?.[req.stack] ?? 0) < req.atLeast) continue;
    if (!c.landings.some((l) => l.hitId === gate.id)) continue;
    const own = skill.hits.filter((h) => h !== gate && h.requires?.stack === req.stack && h.requires.atLeast === req.atLeast && h.events?.length && !h.events.includes(c.key));
    if (own.length && !own.some((h) => c.landings.some((l) => l.hitId === h.id))) return { stack: req.stack, atLeast: req.atLeast };
  }
  return undefined;
}

/**
 * The frame a combo's cooldown runs from when the replay placed it inside a teammate's ultimate stop (replay reading
 * `combo-press-in-stop` `press`; round 59, docs/open-problems.md "Time gates" item 4): the earliest the game could have
 * taken the press, the stop's start, the combo's window's opening or its own ready frame, whichever is latest. Such a
 * combo's first landing comes after the stop's end (its operator frozen there), so its placed start falls inside the
 * stop, 0.1–0.8 s before its end; its next press came 0.6–1.8 s before the ready frame that start gave in five fights
 * (0c14 129.73, 2ffa 73.60, 8f32 80.63 s the Endministrator, 543f 19.40 s Kay, c4f3 156.43 s Chen Qianyu), and of 39
 * combos placed inside another's ultimate stop as the second of a pair, one (d7fb 41.13 s, Typhoeus) would have been
 * pressed before its ready frame at the stop's start. Undefined: not such a combo, or the reading `cast`. The unaided
 * run plays the same placed starts and reads it too (round 124: its cooldowns had run up to 3 s longer).
 */
export function heldPress(ctx: TimelineContext, st: TimelineState, c: Pick<ReplayedCast, "operator" | "kind" | "unlogged">, skillId: string, f: number): number | undefined {
  if (c.unlogged || c.kind !== "combo" || readingOf(ctx.scenario.options.assume, "combo-press-in-stop") !== "press") return undefined;
  const stops = st.slowdowns.filter((s) => s.ultimate && s.exempt !== c.operator && s.start < f && s.start + s.scales.length > f && Math.min(...s.scales) <= OWN_STOP_SCALE);
  if (!stops.length) return undefined;
  const key = windowKey(ctx, c.operator, skillId);
  const w = st.comboWindow[key];
  // With no window open its opener is unknown: it holds the press back no further.
  const from = Math.max(Math.min(...stops.map((s) => s.start)), Math.ceil(st.readyAt[skillId] ?? 0), w && w.until >= f ? w.from : 0);
  return from < f ? from : undefined;
}

/**
 * A combo's window opened by an opener logged inside the combo's own slow-down (the state advanced to `f`): where the
 * combo's window is shut at its frame and the state run on without it opens it within its own stop (skillStops: from
 * frame 0), the press takes that window, its count and its source, at `f` (replayCast then uses it up); the landings
 * stay where the log has them. Without it the replay opened one at the press counting 1 with no source (replayCast).
 * In such a stop the world barely moves (0.02–5.2 frames of its time in the 12 development cases of 2026-11-28), and
 * the log's ms there are its flush, not the landing's: 7 of them share a ms with the combo's own cast event or first
 * hit (8f32 83.34 s: Estella's projectile, her event at 81.85 s, with Rossi's combo hit 13 frames into his combo; d572
 * 36.34 and 102.15 s: Camille's battle skill with Rossi's), and Estella's battle skill, whose event is its start ±0.07
 * s in 19 of 24 casts, is the event's 0.40–0.81 s earlier in the four whose projectile opens a combo here (4e5e 27.99,
 * c4f3 40.79 and 117.22, 8f32 82.24 s). The press needs its window open, so the opener came first; the combo's own hit
 * pins its press (13 frames before it), not the opener's ms (docs/open-problems.md "Combo windows"). Landing the
 * openers at the press instead moved what they deal (docs/tried/2026-11-28-opener-landed-at-press.diff: Arcane's own
 * ultimate hits before her combo's cast lost its effects the log shows them with).
 */
function openerAhead(ctx: TimelineContext, st: TimelineState, c: ReplayedCast, f: number): { readonly st: TimelineState; readonly opened?: WindowOpener } {
  if (c.kind !== "combo" || c.unlogged) return { st };
  const key = windowKey(ctx, c.operator, c.skillId);
  if (replayWindowCount(ctx, st, c.operator, c.skillId, f) !== null) return { st };
  const own = skillStops(ctx.data, c.skillId, f, { operator: c.operator, skillId: c.skillId, kind: c.kind }).stops.find((s) => s.start === f);
  if (!own) return { st };
  const end = f + own.scales.length;
  const w = advance(ctx, st, end).comboWindow[key];
  if (!w || w.from <= f || w.from > end) return { st };
  const opened = { from: f, until: Math.max(w.until, f + 1), count: w.count, ...(w.source ? { source: w.source } : {}) };
  const taken = withWindowEvent(ctx, { ...st, comboWindow: { ...st.comboWindow, [key]: opened } }, { frame: f, key, kind: "ahead", until: opened.until, count: w.count, ...(w.by !== undefined ? { by: w.by } : {}), ...(w.source ? { source: w.source } : {}), ...(w.event ? { event: w.event } : {}), ...windowBefore(st.comboWindow[key]) });
  return { st: taken, opened: { frame: w.from, count: w.count, ...(w.source ? { source: w.source.kind === "infliction" ? `${w.source.element} infliction` : w.source.status } : {}), ...(w.event ? { event: w.event } : {}) } };
}

/**
 * One cast made at `f` (the state not yet advanced to it): the state after it, the skill it was made as (null: none,
 * a tick or a press the slot doesn't make), the state before it and the combo window count it found.
 */
export function makeCast(ctx: TimelineContext, st0: TimelineState, c: ReplayedCast, f: number, list: readonly ReplayedCast[], ev?: PressEvidence) {
  const first = openerAhead(ctx, advance(ctx, withoutFollowUps(ctx, st0, list, f), f), c, f);
  let st = first.st;
  const openers = first.opened ? { openers: [first.opened] } : {};
  const windowCount = c.kind === "combo" ? replayWindowCount(ctx, st, c.operator, c.skillId, f) : null;
  const pre = st;
  const tick = c.unlogged ? null : loggedTick(ctx, st, c, f);
  if (tick) return { st: tick, skillId: null, pre, windowCount, tick: true as const, why: "a tick of a kit buff (KitBuff.ticksLoggedAs): the buff's tick moved to the event" };
  if (!c.unlogged && endedWithTick(ctx, st0, c, f)) return { st, skillId: null, pre, windowCount, tick: true as const, why: "a tick of a kit buff (KitBuff.ticksLoggedAs) that ended on this very frame: its last tick" };
  if (c.expires) return { st: expiredAt(st, c, f), skillId: null, pre, windowCount, why: "not a cast: the log's end of its buff (ReplayedCast.expires)" };
  let chosen: { readonly skill: string | null; readonly why?: string; readonly rule?: MadeRule } = c.unlogged ? { skill: unloggedStep(ctx, st, c.operator, f), why: "no basic-attack step the kit allows then (a cast that hits nothing)" } : replayedSkill(ctx, st, c, f);
  // A hitless press the log's listing shows (engine assumption hitless-presses `inferred`).
  const inferred = chosen.skill === null && ev ? inferredPress(ctx, st, c, f, ev, list) : null;
  if (inferred && "skill" in inferred) chosen = inferred;
  else if (inferred) {
    // A skip (inferred is asked only of one); its words when read (inferredPress's refusal may be).
    const was = chosen.why;
    return { st, skillId: null, pre, windowCount, get why() { return `${was ?? "skipped"}; not inferred from the listing (hitless-presses inferred): ${inferred.refused}`; } };
  }
  const skillId = chosen.skill;
  if (skillId === null) return { st, skillId, pre, windowCount, ...(chosen.why !== undefined ? { why: chosen.why } : {}) };
  const flag = castFlag(ctx, st, c, skillId, f);
  const early = cooldownEarly(ctx, st, c, skillId, f);
  const press = heldPress(ctx, st, c, skillId, f);
  // A slot cast the log shows only by its press (Si's Initial Stroke during her combo) keeps the running cast's hits.
  const dropped: JumpDrop[] = [];
  const keptSkipped: JumpDrop[] = [];
  st = replayCast(ctx, st, c.operator, skillId, f, { keepPrevious: c.keepPrevious || c.slot === true, landings: c.landings, ...(c.teammate ? { teammate: true } : {}), ...(c.unlogged?.hits === "none" ? { missed: true } : {}), ...(c.cutAt !== undefined ? (c.whiffs ? { whiffFrom: c.cutAt + 1 } : { endsAt: c.cutAt }) : {}), ...(c.chanceJumps ? { chanceJumps: c.chanceJumps } : {}), ...(c.kitJumps ? { kitJumps: c.kitJumps } : {}), ...(c.pressedAt !== undefined ? { pressedAt: frameOf(c.pressedAt) } : {}), ...(press !== undefined ? { cooldownFrom: press } : {}), dropped: (j, landings) => dropped.push({ ...j, landings }), keptSkipped: (j, landings) => keptSkipped.push({ ...j, landings }) });
  // A cast made from the listing alone (castsFromHitBuffs): recorded as an inferred one, its landings dealt nothing.
  const why = (inferred && "why" in inferred ? inferred.why : undefined) ?? (c.listed ? `a cast the log shows only by a buff its hit alone gives, made (listed-casts inferred): ${c.listed.buff} listed from ${(c.listed.since / 1000).toFixed(2)} s` : undefined);
  return { st, skillId, pre, windowCount, ...openers, ...(flag ? { flag } : {}), ...(early ? { early } : {}), ...(why !== undefined ? { inferred: why } : {}), ...(chosen.rule !== undefined ? { rule: chosen.rule } : {}), ...(dropped.length ? { dropped } : {}), ...(keptSkipped.length ? { keptSkipped } : {}) };
}

/** What every replay of a fight (replayOnce) reads that its passes share: the fight, the options, the log's Stagger steps and crits. */
export interface ReplayInput {
  readonly data: GameData;
  readonly fx: LogFixture;
  readonly opts: ReplayOptions;
  /** Who the log shows controlled first (controlledFromLog), else null. */
  readonly control: { readonly first: string } | null;
  /** The kit buffs standing for the decided game buffs (`g` the game buff). */
  readonly kitIds: readonly { readonly g: string; readonly owner: string; readonly id: string }[];
  readonly team: readonly string[];
  /** REPLAY_EDGE_MS in frames. */
  readonly edge: number;
  /** The frames the state is read at: every logged hit's and REPLAY_EDGE_MS either side. */
  readonly sampleFrames: readonly number[];
  /** The crits the log leaves out that the replay takes as logged, by hit index (shownCrits, layerCrits, valueCrits). */
  readonly crits: ReadonlyMap<number, boolean>;
  readonly stagger: LoggedStagger;
  /** The logged hits in time order. */
  readonly hitsInOrder: readonly LogHit[];
}

/**
 * One pass of the replay: the landings whose crit no one gives land as `crit` says, its casts, the hidden holds placed
 * (holds.ts), and what follows the log before each step (`held`: heldTicks, heldToLoggedEnds).
 */
interface ReplayPass {
  readonly crit: "never" | "always";
  readonly casts: readonly ReplayedCast[];
  readonly worldHolds: readonly { readonly frame: number; readonly frames: number }[];
  readonly held: (st: TimelineState, frame: number) => TimelineState;
  /** The landings' crits an earlier run's pairing gave (buffreplay.ts critPairs; TimelineScenario.pairedCrits). */
  readonly pairedCrits?: TimelineScenario["pairedCrits"];
  /** Save its state every RESUME_EVERY cast steps, so a later run of the same fight can resume from it (`from`). */
  readonly resumable?: true;
  /**
   * A resumable run of the same fight, whose casts are these but for cut tails (ReplayedCast.cutAt, whiffs: cutTails'
   * replays): this run goes on from its last saved state before the first step that differs. Any other run is made whole.
   */
  readonly from?: ReplayRun;
}

/** How many cast steps apart a resumable replay saves its state (ReplayPass.resumable). */
const RESUME_EVERY = 8;

/** A replay's state at the top of its step `i`, before that step (ReplayPass.resumable): copies, which the run goes on without changing. */
interface ReplaySnapshot {
  readonly i: number;
  readonly st: TimelineState;
  readonly checkpoints: readonly TimelineState[];
  readonly made: readonly Made[];
  readonly needs: readonly Need[];
  readonly castErrors: readonly { readonly cast: ReplayedCast; readonly error: string }[];
  readonly flags: readonly CastFlag[];
  readonly skipped: readonly SkippedCast[];
  readonly staggerHolds: readonly { readonly frame: number; readonly engineUntil: number | null }[];
  readonly staggerCuts: readonly { readonly frame: number; readonly engineUntil: number }[];
  readonly heldUntil: number | null;
  readonly rec: RecorderState;
  readonly watch: LandingWatchState;
}

/** What a resumable run keeps for a later one (ReplayPass.from): its inputs, context, steps and saved states. */
interface ReplayResume {
  readonly input: ReplayInput;
  readonly pass: ReplayPass;
  readonly controlled: string | undefined;
  readonly ctx: TimelineContext;
  readonly steps: readonly ReplayStep[];
  readonly snapshots: readonly ReplaySnapshot[];
}

/**
 * The resumable runs' saved states, by run: dropped with the run (a WeakMap), or once no later run resumes from it
 * (forgetResume: the run a replay keeps would otherwise keep them).
 */
const resumes = new WeakMap<ReplayRun, ReplayResume>();

/** Drop a run's saved states (ReplayPass.resumable): no later run resumes from it. */
export function forgetResume(run: ReplayRun): void {
  resumes.delete(run);
}

/**
 * Whether two cast lists differ only in cut tails (ReplayedCast.cutAt, whiffs), which a cast's own step alone reads (the
 * other readers of the list, withoutFollowUps, inferredPress, awaySince and the first basic attack, read neither); a cast
 * made before the log never (its state is the run's start).
 */
function sameButCuts(a: readonly ReplayedCast[], b: readonly ReplayedCast[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i] as ReplayedCast, b[i] as ReplayedCast];
    if (x === y) continue;
    if (x.beforeLog || y.beforeLog) return false;
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)]) as Set<keyof ReplayedCast>) if (k !== "cutAt" && k !== "whiffs" && x[k] !== y[k]) return false;
  }
  return true;
}

/** The saved state a run with these steps resumes from: the last one at or before the first step that differs from the saved run's. */
function resumePoint(r: ReplayResume, steps: readonly ReplayStep[]): ReplaySnapshot | undefined {
  const n = Math.min(steps.length, r.steps.length);
  let d = 0;
  for (; d < n; d++) {
    const [a, b] = [steps[d] as ReplayStep, r.steps[d] as ReplayStep];
    if (a.frame !== b.frame || a.cast !== b.cast || stepRank(a) !== stepRank(b)) break;
  }
  let at: ReplaySnapshot | undefined;
  for (const x of r.snapshots) if (x.i <= d) at = x;
  return at;
}

/**
 * A replay run's state at a frame: its latest step at or before it, advanced (pure). The one handle on "the replay's
 * state at another frame" (round 19, the slug report point 3: the status pairing re-wrote it beside the facts' check);
 * BuffReplay.stateAt gives it to views.
 */
export function runStateAt(run: Pick<ReplayRun, "ctx" | "checkpoints">, frame: number): TimelineState {
  let cp = run.checkpoints[0] as TimelineState;
  for (const x of run.checkpoints) if (x.frame <= frame) cp = x;
  // A frame before the first step (a pre-fight press's cast frame) is the state there (round 26, the Kay-pickups report
  // point 4: `replay --sp` threw "can't go back from frame 0 to -30" until its view clamped it itself).
  return cp.frame >= frame ? cp : advance(run.ctx, cp, frame);
}

/** The timeline's damage options for `operator` at a frame of a replay run (damageOptions at runStateAt): its modifiers with their sources, Stagger, the situation. */
export function runOptionsAt(run: Pick<ReplayRun, "ctx" | "checkpoints">, operator: string, frame: number): ReturnType<typeof damageOptions> {
  const st = runStateAt(run, frame);
  return damageOptions(run.ctx, st, operator, st.enemy, frame);
}

/** One replay's run: its record (replayrecord.ts), the casts as made, the states after each step, and what went wrong. */
export interface ReplayRun extends ReplayRecord {
  readonly ctx: TimelineContext;
  readonly st: TimelineState;
  readonly brokenAt: number | null;
  readonly made: readonly Made[];
  readonly needs: readonly Need[];
  readonly steps: readonly ReplayStep[];
  /** The state after each step, for the facts' check at REPLAY_EDGE_MS either side of a cast (stateAt). */
  readonly checkpoints: readonly TimelineState[];
  readonly castErrors: readonly { readonly cast: ReplayedCast; readonly error: string }[];
  readonly flags: readonly CastFlag[];
  /**
   * Where the log's Stagger outlasted the engine's own (loggedStaggerSteps): the frame the engine's would have ended
   * (null: the engine had none running), and where the log's calm hit cut one the engine's still had running.
   */
  readonly staggerHolds: readonly { readonly frame: number; readonly engineUntil: number | null }[];
  readonly staggerCuts: readonly { readonly frame: number; readonly engineUntil: number }[];
  /** The logged casts it didn't make, and why (makeCast). */
  readonly skipped: readonly SkippedCast[];
  /** Why a logged hit's pinned landing never landed, by its ref (landingWatch). */
  readonly dropped: ReadonlyMap<string, string>;
  /** The casts made before the log began (withCastBeforeLog): their SP spend and team energy aren't kept. */
  readonly beforeLog: readonly { readonly operator: string; readonly skillId: string; readonly start: number }[];
}

/**
 * One replay of the logged casts. Landings whose crit the log gives crit as it says (TimelineScenario.loggedCrits);
 * the others as `crit` says: never for the replay the check reads, always for the bound on the buffs a trigger on crits
 * is behind (critDependent: where the two disagree, the replay doesn't decide them).
 */
export function replayOnce(input: ReplayInput, pass: ReplayPass): ReplayRun {
  const { data, fx, opts, control, sampleFrames } = input;
  const { crit, casts: list, held } = pass;
  // Where the log's Stagger outlasted the engine's own (loggedStaggerSteps): the frame the engine's would have ended
  // (null: the engine had none running) and the frame the hold reached; the until a hold last set, to tell them apart.
  const staggerHolds: { frame: number; engineUntil: number | null }[] = [];
  const staggerCuts: { frame: number; engineUntil: number }[] = [];
  const cut = () => {
    if (isStaggered(st, st.frame) && st.stagger.until !== heldUntil) staggerCuts.push({ frame: st.frame, engineUntil: st.stagger.until as number });
  };
  let heldUntil: number | null = null;
  let brokenAt: number | null = null;
  const firstBasic = control ? { operator: control.first } : list.find((c) => c.kind === "basic");
  const enemyHp = loggedEnemyHp(data, fx, readingOf(opts.assume, "enemy-hp"));
  // Engine assumption kill-gaps: with `absent`, from KILL_EDGE_MS after a logged kill to KILL_EDGE_MS before the next logged hit too.
  const killReading = readingOf(opts.assume, "kill-gaps");
  const [killStart, killEnd] = killReading === "tight" ? [1000 / FPS, 1000 / FPS] : [KILL_EDGE_MS, KILL_EDGE_MS];
  // Engine assumption several-targets `targets`: not where targets are left (targets.ts gapsWithTargetsLeft), whom the
  // landings there reach unlogged (a shielded slug's hit deals 0) with their debuffs.
  const gaps = killGaps(fx);
  const kept = new Set(keepsKillGaps(fx, opts.assume) ? gapsWithTargetsLeft(fx, gaps, opts.targets?.assignment) : []);
  const killed = killReading === "absent" || killReading === "tight" ? gaps.filter((g) => !kept.has(g)) : [];
  // Replay assumption fight-opening `absent`: the frames before the log's first hit too (enginecheck.ts openingAway).
  const openingSpan = openingAway(fx, readingOf(opts.assume, "fight-opening"));
  const enemyAway = [
    ...(openingSpan ? [openingSpan] : []),
    ...enemyAwaySpans(fx, readingOf(opts.assume, "enemy-away")),
    ...killed.flatMap((w) => {
      const [from, to] = [Math.round(((w.from + killStart) * FPS) / 1000), Math.round(((w.to - killEnd) * FPS) / 1000)];
      return to >= from ? [{ from, to }] : [];
    }),
  ];
  // A spent stack's shots that hit nothing (spentNeed) flew while no enemy was there: an enemy-away stretch (a kill
  // gap under kill-gaps `absent`) ends between the operator's SPENT_PREVS-th cast before this one and its frame.
  // Round 39: or a kill gap with a target left (kept), where they landed at no damage the log records.
  const keptSpans = [...kept].map((w) => ({ from: Math.round(((w.from + killStart) * FPS) / 1000), to: Math.round(((w.to - killEnd) * FPS) / 1000), landed: true as const })).filter((w) => w.to >= w.from);
  const awaySince = (c: ReplayedCast, f: number): { readonly to: number; readonly landed?: true } | undefined => {
    const prior = list.filter((x) => x.operator === c.operator && x.start < c.start).slice(-SPENT_PREVS)[0];
    if (prior === undefined) return undefined;
    const from = Math.round((prior.start * FPS) / 1000);
    return [...enemyAway, ...keptSpans].filter((w) => w.to <= f && w.to >= from).sort((a, b) => a.to - b.to).at(-1);
  };
  const breaks = breakHoldStarts(fx, breakHoldFrames(opts.assume), opts.assume);
  const scenario: TimelineScenario = {
    team: fx.team,
    target: { enemy: fx.enemy.id, level: fx.enemy.level },
    durationFrames: (sampleFrames.at(-1) ?? 0) + 1,
    rotation: [],
    options: { crit, ...(opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {}) },
    ...(firstBasic ? { controlled: firstBasic.operator } : {}),
    ...(enemyHp?.length ? { enemyHp } : {}),
    ...(enemyAway.length ? { enemyAway } : {}),
    // Each with its logged hit's index: a pinned landing (replayCast landings `ref`) takes its own hit's crit.
    // Crits the log leaves out but a trigger on crits shows by its logged hits (shownCrits), by the layers it adds
    // (layerCrits) or the hits' values show (valueCrits) count as logged.
    loggedCrits: fx.hits.flatMap((h, i) => {
      const crit = h.crit ?? input.crits.get(i) ?? null;
      return crit === null ? [] : [{ operator: h.operator, event: h.event, frame: frameOf(h.t), crit, ref: String(i) }];
    }),
    ...(pass.pairedCrits?.length ? { pairedCrits: pass.pairedCrits } : {}),
    ...(opts.loggedModifiers ? { loggedModifiers: fx.hits.flatMap((h) => {
      const modifiers = (opts.loggedModifiers as NonNullable<ReplayOptions["loggedModifiers"]>)(h);
      return modifiers.length ? [{ operator: h.operator, event: h.event, frame: frameOf(h.t), modifiers }] : [];
    }) } : {}),
    ...(opts.reactionLevels?.length ? { loggedReactionLevels: opts.reactionLevels } : {}),
    // The breaks the log shows: only they hold every clock (engine assumption break-hold), at their own frame; those the
    // log stamped inside their hold are held by a step of their own, from where the hold began (breakHoldStarts).
    loggedBreaks: breaks.filter((b) => b.from === b.at).map((b) => b.at),
    // The statuses per target (target-statuses `per-target`: the second replay): each logged landing's targets.
    ...(opts.targets ? { landingTargets: opts.targets.landings } : {}),
    // A probe's order inside frames (ReplayProbe.orderAt; schedule.ts dueBefore).
    ...(opts.probe?.orderAt ? { orderAt: opts.probe.orderAt } : {}),
    // A probe's watched triggers, whose refusals the run records (ReplayProbe.refusals).
    ...(opts.probe?.refusals?.length ? { watchTriggers: opts.probe.refusals } : {}),
    // The stage's own team SP (stage.ts fixtureStageSp: the Glaiver File's 700 start and max, gains halved).
    ...((sp) => (sp ? { stageSp: sp } : {}))(fixtureStageSp(data, fx)),
    // The stage's ultimate energy at the start (stage.ts fixtureStartEnergy: full on the boss-rush stages and Tower 19).
    ...((energy) => (energy ? { startEnergy: energy } : {}))(fixtureStartEnergy(data, fx)),
    // The chance outcomes the log shows (choices.ts: Purrchena's giftbox items and Prezzies), the rolls drawn as before.
    ...((choices) => (choices.length ? { loggedChoices: choices } : {}))(loggedChoices(data, fx)),
  };
  // A run of the same fight with cut tails resumes from the run it names (ReplayPass.from) and takes its context, the same
  // scenario's (round 78: cutTails' replays were most of the log replays' time, each the whole fight for one cast's cut).
  const earlier = pass.from ? resumes.get(pass.from) : undefined;
  const resumed = earlier && earlier.input === input && earlier.pass.crit === crit && earlier.pass.worldHolds === pass.worldHolds && earlier.pass.held === held && earlier.pass.pairedCrits === pass.pairedCrits && earlier.controlled === firstBasic?.operator && sameButCuts(earlier.pass.casts, list) ? earlier : undefined;
  const ctx = resumed ? resumed.ctx : createContext(data, scenario);
  // Engine assumption hitless-presses: with `inferred`, a press the log shows no hit of is made where its listing shows what only it gives.
  const pressEvidence: PressEvidence | undefined = readingOf(opts.assume, "hitless-presses") === "inferred" ? { hits: input.hitsInOrder, kitIds: input.kitIds } : undefined;
  let st: TimelineState = init(ctx);
  for (const c of list) if (c.beforeLog) st = withCastBeforeLog(ctx, st, c);
  // The targets' deaths (targets.ts targetDeaths, replay assumption target-deaths): where a kit's targetDeath trigger's
  // hit is logged (Camille's Vesperwings moving to the next slug), at the logged kill before it (else the trigger's lead
  // before it), and under `kills` / `statuses` at each logged kill of a fight read per target; the moves' landings
  // pinned at their logged frames (the hit's index the ref, as a cast's landings').
  // With the statuses per target, each kill's target dies (its statuses end there).
  const deaths = targetDeaths(fx, [...ctx.kits.values()], opts.assume, opts.targets?.kills).map((d) =>
    deathEvent(d.frame, d.why, d.moves.map((m) => ({ trigger: m.trigger, hitId: m.hitId, frame: m.landing, ref: String(fx.hits.indexOf(m.hit)), ms: m.hit.t })), { except: d.except, endsStatuses: d.endsStatuses, ...(d.target !== undefined ? { target: d.target } : {}) }, d.moves.map((m) => m.operator)),
  );
  // The log's clock holds (replaysteps.ts logClockHolds): its whole-game pauses (LogFixture.pauses: every clock held
  // there, the operators' own too, engine pauseHold), the placed hidden holds, the break holds placed before their ms.
  const holds = logClockHolds(fx, { hidden: pass.worldHolds, breaks, breakFrames: breakHoldFrames(opts.assume) });
  // And the decorated-hit triggers' firings the log shows by their hit's value alone (valuefirings.ts: Tangtang's early
  // rogue wave after a dive that hit nothing), each a log-driven event only its trigger runs on; and the pickups the log
  // shows by the buff they give (choices.ts loggedPickupEvents: Kay's touch salvages).
  // The number shields the team's hits broke (targets.ts shieldBreaks, read on the assignment of a fight read per
  // target against number-shielded targets, EnemyData.numberShield: Hard 33's slugs), each its team SP at the target's
  // first logged hit.
  const shield = data.enemies[fx.enemy.id]?.numberShield;
  const shieldSp = shield && opts.targets ? shieldBreaks(opts.targets.assignment).map((b) => shieldSpEvent(frameOf(b.t), b.target, shield)) : [];
  // A number shield the enemy is born with (EnemyData.openingShield: Gloomwald's Rage): its team SP at the log's first
  // hit, the latest its count can have reached 0 (enginecheck.ts fightTotals leaves the landings before it out).
  const opening = data.enemies[fx.enemy.id]?.openingShield;
  if (opening && fx.hits.length) shieldSp.push(shieldSpEvent(frameOf(Math.min(...fx.hits.map((h) => h.t))), 0, opening));
  // A boss's revival (stage.ts fixtureRevivals: the Si boss's life's end): the level script's answer after the life's
  // end, the full ultimate bars by the boss's return, each at the log's frame (replaysteps.ts revivalEvents says why).
  const revivals = fixtureRevivals(data, fx).flatMap((r) => revivalEvents(r, frameOf));
  const events = [...deaths, ...valueFiringEvents(data, fx, opts.assume), ...loggedPickupEvents(data, fx), ...shieldSp, ...revivals];
  const steps = replaySteps(input.stagger, holds, list, sampleFrames, events);
  const start = resumed ? resumePoint(resumed, steps) : undefined;
  if (start) {
    st = start.st;
    staggerHolds.push(...start.staggerHolds);
    staggerCuts.push(...start.staggerCuts);
    heldUntil = start.heldUntil;
  }
  const checkpoints: TimelineState[] = start ? [...start.checkpoints] : [st];
  const made: Made[] = start ? [...start.made] : [];
  const needs: Need[] = start ? [...start.needs] : [];
  const castErrors: { cast: ReplayedCast; error: string }[] = start ? [...start.castErrors] : [];
  const flags: CastFlag[] = start ? [...start.flags] : [];
  const skipped: SkippedCast[] = start ? [...start.skipped] : [];
  const rec = replayRecorder({ kitIds: input.kitIds, team: input.team, trace: opts.trace ?? [], staggerFrames: () => staggerFrames(ctx), edge: input.edge }, start?.rec);
  const landings = landingWatch(ctx, start?.watch);
  // The saved states (ReplayPass.resumable): the resumed run's up to where this one began, which are this one's too.
  const snapshots: ReplaySnapshot[] = start && resumed ? resumed.snapshots.filter((x) => x.i <= start.i) : [];
  let resumable = pass.resumable === true;
  let sinceSaved = start ? 0 : RESUME_EVERY;
  const first = start?.i ?? 0;
  let prevStep: ReplayStep | null = first > 0 ? (steps[first - 1] as ReplayStep) : null;
  for (let i = first; i < steps.length; i++) {
    const s = steps[i] as ReplayStep;
    if (s.cast && resumable) {
      if (sinceSaved >= RESUME_EVERY && i !== start?.i) {
        const saved = rec.save();
        if (saved === null) resumable = false;
        else snapshots.push({ i, st, checkpoints: [...checkpoints], made: [...made], needs: [...needs], castErrors: [...castErrors], flags: [...flags], skipped: [...skipped], staggerHolds: [...staggerHolds], staggerCuts: [...staggerCuts], heldUntil, rec: saved, watch: landings.save() });
        sinceSaved = 0;
      }
      sinceSaved++;
    }
    // The state after the step before this one: its changes are that step's.
    if (prevStep) rec.step(st, stepWords(prevStep), stepCause(prevStep));
    prevStep = s;
    const before = st;
    st = held(st, Math.max(s.frame, st.frame));
    if (checkpoints.at(-1) !== st) checkpoints.push(st);
    if (s.cast) {
      const c = s.cast;
      try {
        const f = Math.max(s.frame, st.frame);
        const r = makeCast(ctx, st, c, f, list, pressEvidence);
        if (crit === "never" && unmet(ctx, r.pre, c, f)) needs.push({ c, f });
        else if (crit === "never") {
          const away = awaySince(c, f);
          const spent = away === undefined ? undefined : spentNeed(ctx, r.pre, c, r.skillId, fx.hits);

          if (spent && away !== undefined) needs.push({ c, f, spent: { ...spent, awayTo: away.to, ...(away.landed ? { landed: true as const } : {}) } });
        }
        if ("flag" in r && r.flag) flags.push(r.flag);
        st = r.st;
        landings.after(before, st, s, r.skillId, () => ("why" in r ? r.why : undefined));
        if (r.skillId === null) {
          // Its words when read (makeCast's may be made then).
          if (!c.unlogged) skipped.push({ cast: c, frame: f, ...("tick" in r ? { tick: true as const } : {}), get why() { return ("why" in r ? r.why : undefined) ?? "not made"; } });
          continue;
        }
        const skillId = r.skillId;
        const index = st.casts.findLastIndex((x) => x.frame === f && x.operator === c.operator && x.skill === skillId);
        const carried = st.buffs.filter((b) => b.cast === index && b.id !== "link");
        const consumed: ConsumedBuffs = { buffs: carried.map((b) => b.id).sort(), modifiers: buffModifiers(carried, c.operator, f, index) };
        made.push({ c, f, skillId, pre: r.pre, post: st, index, link: st.casts[index]?.link ?? 0, windowCount: r.windowCount, consumed, ...("inferred" in r && r.inferred ? { inferred: r.inferred } : {}), ...("rule" in r && r.rule ? { rule: r.rule } : {}), ...("dropped" in r && r.dropped ? { dropped: r.dropped } : {}), ...("keptSkipped" in r && r.keptSkipped ? { keptSkipped: r.keptSkipped } : {}), ...("openers" in r && r.openers ? { openers: r.openers } : {}), ...("early" in r && r.early ? { early: r.early } : {}) });
      } catch (e) {
        castErrors.push({ cast: c, error: e instanceof Error ? e.message : String(e) });
      }
      continue;
    }
    try {
      st = advance(ctx, withoutFollowUps(ctx, st, list, Math.max(s.frame, st.frame)), Math.max(s.frame, st.frame));
      landings.after(before, st, s);
      if (s.recover) {
        st = refillPoise(ctx, st);
        continue;
      }
      if (s.hold !== undefined) {
        st = holdWorld(st, st.frame, s.hold);
        continue;
      }
      if (s.breakHold) {
        st = breakHold(ctx, st, st.frame, true);
        continue;
      }
      if (s.pause !== undefined) {
        st = pauseHold(ctx, st, st.frame, s.pause);
        continue;
      }
      // A log-driven event (a target's death): its triggers run, their logged landings pinned (engine replayEvent).
      if (s.event !== undefined) {
        st = runEventStep(ctx, st, s.event);
        continue;
      }
      if (s.bar !== undefined) {
        if (s.calm === true) cut();
        st = setPoise(ctx, st, s.bar, s.calm === true);
        continue;
      }
      if (s.through !== undefined) {
        const running = isStaggered(st, st.frame);
        const until = st.stagger.until;
        if ((!running || (until as number) < s.through) && until !== heldUntil) staggerHolds.push({ frame: st.frame, engineUntil: running ? until : null });
        st = holdStagger(st, st.frame, s.through);
        if (st.stagger.until !== until) heldUntil = st.stagger.until;
        continue;
      }
      if (s.endBar !== undefined) {
        cut();
        if (isStaggered(st, st.frame)) st = setPoise(ctx, st, s.endBar ?? Infinity, true);
        continue;
      }
    } catch (e) {
      // The timeline can't go on (a hit it can't land from what the replay knows): it decides nothing from here.
      brokenAt = s.frame;
      castErrors.push({ cast: list.filter((c) => frameOf(c.start) <= s.frame).at(-1) as ReplayedCast, error: `the replay stops at ${Math.round((s.frame * 1000) / FPS)} ms: ${e instanceof Error ? e.message : String(e)}` });
      break;
    }
    rec.sample(st, s.frame);
  }
  if (prevStep) rec.step(st, stepWords(prevStep), stepCause(prevStep));
  const record = rec.finish(brokenAt);
  if (checkpoints.at(-1) !== st) checkpoints.push(st);
  const run: ReplayRun = { ...record, ctx, st, brokenAt, made, needs, steps, checkpoints, castErrors, flags, staggerHolds, staggerCuts, skipped, dropped: landings.dropped, beforeLog: list.filter((c) => c.beforeLog).map((c) => ({ operator: c.operator, skillId: c.skillId, start: c.start })) };
  if (resumable) resumes.set(run, { input, pass, controlled: firstBasic?.operator, ctx, steps, snapshots });
  return run;
}

/** A logged cast the replay didn't make (BuffReplay.skipped): its frame and why (makeCast: a tick, the slot's variant, its energy, …). */
export interface SkippedCast {
  readonly cast: ReplayedCast;
  readonly frame: number;
  readonly why: string;
  /** A kit buff's tick, not a press (KitBuff.ticksLoggedAs): nothing of the log is left out by it (accountfill.ts; round 102). */
  readonly tick?: true;
}

/**
 * What became of each logged hit's pinned landing (replayCast `landings`, by its ref: the hit's index) that left the
 * schedule without landing (backlog after round 11 point 3: Snowshine's bashes vanished, the cast's end at frame 106
 * dropping the one pinned at 125, found by a scratch script): watched after every step from the schedule before and
 * after it, so no engine change: the step that dropped it and the likeliest cause (another alternative of its branch,
 * its kit hit's `if` at its frame, the operator's next cast, the end of its cast's action, a jump of its cast), or why
 * it was never pinned (its cast skipped, made as another skill, or no such landing on the cast's path).
 */
/** A landingWatch's state between two steps (its `save`): copies, but `live`, which a step replaces whole. */
interface LandingWatchState {
  readonly dropped: ReadonlyMap<string, string>;
  readonly landed: ReadonlySet<string>;
  readonly seen: number;
  readonly live: ReadonlyMap<string, TimelineState["scheduled"][number]>;
}

function landingWatch(ctx: TimelineContext, from?: LandingWatchState) {
  type Sched = TimelineState["scheduled"][number];
  const dropped = new Map<string, string>(from?.dropped ?? []);
  const landed = new Set<string>(from?.landed ?? []);
  let seen = from?.seen ?? 0;
  let live = (from?.live as Map<string, Sched> | undefined) ?? new Map<string, Sched>();
  const sec = (f: number) => `${((f * 1000) / FPS / 1000).toFixed(2)} s`;
  const cause = (prev: TimelineState, x: Sched, s: ReplayStep, now: TimelineState, made: string | null | undefined): string => {
    const op = x.cast?.operator;
    const index = x.cast?.index;
    const where = `${sec(x.frame)} (pinned)`;
    if (x.kind === "hit" && x.branch !== undefined) return `another alternative of its landing (branch ${x.branch}) landed in its place by ${sec(now.frame)}: the first in kit order whose \`if\` holds lands (timeline/landing.ts)`;
    if (x.kind === "hit" && x.frame <= now.frame) {
      const def = (op !== undefined ? ctx.kits.get(op)?.skills.find((k) => k.skillId === x.skillId)?.hits.find((h) => h.id === x.hitId) : undefined);
      if (def?.if !== undefined) return `its kit hit's \`if\` didn't hold at its frame ${sec(x.frame)} (KitHit.if ${JSON.stringify(def.if).slice(0, 120)}): it didn't land`;
      if (def?.poiseOnly) return `a poise-only kit hit (KitHit.poiseOnly): its Stagger, no damage landing`;
    }
    if (s.cast && made && s.cast.operator === op) return `cut by ${op}'s next cast ${made} at ${sec(now.frame)}, before its landing at ${where} (casting.ts endCurrentSkill)`;
    const ofCast = (y: Sched) => y.kind === "jump" && y.cast.operator === op && y.cast.index === index && y.frame <= now.frame;
    const end = prev.scheduled.find((y) => ofCast(y) && y.kind === "jump" && y.end === true && y.frame < x.frame);
    if (end) return `the end of its cast's action at ${sec(end.frame)} (SkillTiming.ends, a kit trigger's jump past it not taken), before its landing at ${where}`;
    const jump = prev.scheduled.find((y) => ofCast(y) && y.kind === "jump" && y.end !== true);
    if (jump && jump.kind === "jump") return `a jump of its cast at ${sec(jump.frame)} (frames ${jump.from}–${jump.to} skipped), before its landing at ${where}`;
    return `dropped by ${stepWords(s)} (from ${sec(prev.frame)} to ${sec(now.frame)}), before its landing at ${where}`;
  };
  return {
    dropped: dropped as ReadonlyMap<string, string>,
    /** Its state now, for a replay that resumes from here (ReplayPass.from). */
    save(): LandingWatchState {
      return { dropped: new Map(dropped), landed: new Set(landed), seen, live };
    },
    /** After a step (`made`/`why`: a cast step's skill, or null and why it wasn't made, read only where a landing it pinned is dropped). */
    after(prev: TimelineState, now: TimelineState, s: ReplayStep, made?: string | null, why?: () => string | undefined): void {
      for (; seen < hitCount(now); seen++) {
        const r = hitAt(now, seen)?.ref;
        if (r !== undefined) landed.add(r);
      }
      if (seen > hitCount(now)) seen = hitCount(now);
      const next = new Map<string, Sched>();
      for (const x of now.scheduled) if (x.kind === "hit" && x.ref !== undefined) next.set(x.ref, x);
      for (const [ref, x] of live) if (!next.has(ref) && !landed.has(ref) && !dropped.has(ref)) dropped.set(ref, cause(prev, x, s, now, made));
      // A cast's landings never pinned: its cast skipped, made as another skill, or no such landing on its path.
      if (s.cast) {
        for (const l of s.cast.landings) {
          if (next.has(l.ref) || landed.has(l.ref) || live.has(l.ref) || dropped.has(l.ref)) continue;
          dropped.set(l.ref, made === null ? `its cast wasn't made: ${why?.() ?? "skipped"}` : made !== undefined && made !== s.cast.skillId ? `its cast was made as ${made}, which has no ${l.hitId} landing ${l.nth + 1}` : `never pinned: ${s.cast.skillId}'s ${l.hitId} has no landing ${l.nth + 1} on the path the cast took`);
        }
      }
      live = next;
    },
  };
}
