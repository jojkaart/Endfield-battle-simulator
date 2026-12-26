// The casts the replay makes (buffreplay.ts replayKitBuffs), assembled from the placement (logcasts.ts):
// replayedCasts (the placed casts with their pinned landings), the logged cast events (withLoggedCasts,
// loggedCastStart), and the passes that add the casts the log implies (castsFromBuffEnds, pullingPresses,
// exitPresses, castsFromBuffLanes, castsFromTriggerHits, castsBeforeLog), in assembleCasts; who the log shows
// controlled (controlledFromLog, controlSwaps), each logged cast event's fate (loggedCastFates) and the stops the
// replay's casts hold (replayedCastStops). Split from buffreplay.ts (improvement round 14).

import { allActions, applyBuff, chanceJumpsOf, hitLandingFrames, pathTwin, skillPaths, skippedHits, takenPathLandings, computeStats, readingOf, kitHitEntries, readingDoesNotApply, triggerSkillId, effectiveKit, parseReactionEvent, FPS, type GameData, type KitBuff, type KitHit, type KitTrigger, type OperatorKit, type SkillType } from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { killGaps, loggedNames } from "./enginecheck.ts";
import { awayWindows } from "./logtimes.ts";
import { deathMoves, moveEvent } from "./targets.ts";
import { buttonVariants, castFrames, excludes, neededBuffs, nominalScale, castTimeStops, distinctCasts, kitSkillOfEvent, loggedFrames, mergeMs, ownStopLoggedFrame, placeHits, skillStops, withResets, worldMs, type LoggedCast, type Placement, type TimeStop } from "./logcasts.ts";
import { ultimateEventRead } from "./ultimateevent.ts";
import { fixtureData, type RunVersion } from "./fixturedata.ts";
import { entityEvent, entityEventKind } from "./entityevents.ts";

// Its readers import it from here as before (views.ts): the placement reads it too (logcasts.ts unplacedCastStops), which
// this module imports, so it lives in a module of its own.
export { ultimateEventRead };

/** The game buffs the log lists with values somewhere (effects or boundary effects). */
export function listedWithValues(fx: LogFixture): Set<string> {
  return new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects].map((e) => e.buff)));
}

export const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);

/** A logged cast as the replay casts it. */
export interface ReplayedCast extends LoggedCast {
  /** Its last logged hit, in ms. */
  readonly lastHit: number;
  /** The operator's cast before it keeps its hits to come: the log has them landing after this one started (replayCast keepPrevious). */
  readonly keepPrevious: boolean;
  /** Why it keeps them (keptPrevious; castsFromBuffEnds), where keepPrevious is set by those: the CUTS line says so. */
  readonly keepPreviousWhy?: string;
  /**
   * Its landings at their logged frames (replayCast landings): each logged hit of the cast whose kit landing the placement
   * knows; `order`, its place among the Stagger events of its logged ms (batchOrder), where the log's bars give one.
   */
  readonly landings: readonly { readonly hitId: string; readonly nth: number; readonly frame: number; readonly ref: string; readonly ms: number; readonly order?: number }[];
  /**
   * A logged cast event of a skill whose damage the log shows elsewhere, kept only for the slot it stands for: the replay
   * makes it only when the skill can't start there and another of the operator's skills of its kind can (replayedSkill:
   * Si's second battle-skill press under Artful Intent is logged as her battle skill, and is Initial Stroke). Only one
   * that `leadsTo` an inferred cast (castsFromBuffEnds) or is the variant pulling a buff (`as`: pullingPresses) is made
   * so: a press is shown as another skill only where the log shows what that skill leads to (Liino's battle skill at
   * 4187 ms in 0eef2474a26f, during her Vocalist Stance, would be End Stance, but the log keeps the stance's ATK on her
   * team after it).
   */
  readonly slot?: true;
  /** The skill of the inferred cast the press leads to: the press is made as another variant, a step before it. */
  readonly leadsTo?: string;
  /** The variant the press is made as while the slot holds it (pullingPresses: Si's first press after her battle skill is Initial Stroke). */
  readonly as?: string;
  /**
   * A slot cast's variants (skills of its kind, not cast near it) whose own keys the log shows within SLOT_SHOWS_MS
   * after the press: the press is the one of them its kit says the slot holds then (3aa6ab93bad4: Zhuang Fangyi's
   * battle-skill presses during her ultimate, logged as normal_skill, are normal_skill_ult, whose keys follow each).
   */
  readonly shows?: readonly string[];
  /** A slot cast whose first landing would come where the log has no hit by anyone within QUIET_MS (no enemy to hit). */
  readonly unseen?: true;
  /** An unseen slot press before the log's first hit (no hit of anyone yet): an ultimate then skips the energy check. */
  readonly beforeHits?: true;
  /**
   * A slot press the log shows no hit of that a first replay made as its skill by the log's listing (inferredPress,
   * engine assumption hitless-presses `inferred`): pullingPresses counts it as a landed cast of its skill.
   */
  readonly inferred?: true;
  /**
   * No cast: the logged end of `whileBuff`'s buff is its expiry, which the replay's clock has later (castsFromBuffEnds:
   * the logged hit's trigger branch rules out the cast that ends it). Made by ending the buff then (it expires at the
   * frame), with no cast event (no battle-skill cast for a trigger by skill type).
   */
  readonly expires?: true;
  /**
   * Inferred from a logged hit of a trigger on this buff's end (castsFromBuffEnds), at `endsAt` ms: cast only while the
   * buff is active and would last past that end by itself (else its expiry is the end: bdf223db8e49's burst at 24321 ms
   * is Artful Intent's own expiry, its mark projectile, not Final Stroke's).
   */
  readonly whileBuff?: { readonly buff: string; readonly endsAt: number; /** Or any of these (exitPresses: the buffs the exit ends). */ readonly or?: readonly string[] };
  /** A basic attack of an operator the log shows isn't controlled then: its own attack beside the controlled one's (controlledFromLog). */
  readonly teammate?: true;
  /**
   * A cast the log doesn't show (unloggedCasts): added only before a logged cast of its operator that the kit allows
   * only with it, `skill` at `at` ms. Its skill is the step the kit allows at its frame (unloggedStep). `hits`: `none`,
   * it hit nothing (makeCast drops its own hits); `landed`, it hit a target the log left out (a kill gap with a target
   * left): its hits land. Round 40 (the round-39-several-targets report point 3): `missed` until then.
   */
  readonly unlogged?: { readonly skill: string; readonly at: number; readonly hits: "none" | "landed" };
  /**
   * A cast before the log began (castsBeforeLog; `start` < 0): none of its hits are in the log, what it left running is
   * (its stance, its ticking buffs). The replay starts with it already made (withCastBeforeLog), not as a step.
   */
  readonly beforeLog?: true;
  /**
   * The log's cast event (ms) a cast made from the event alone stands for (withLoggedCasts), where its start isn't the
   * event's (a tick flushed with its operator's ultimate starts a frame before that ultimate's press): a record for
   * `zmdlogs replay`'s EVENT lines, which pair a skip or a made cast with its own event by it (round 30, the round-31
   * Liino report point 2: af7c's 49.16 s beat named the 43.37 s skip, 6 s off, within the skill's 70 s duration).
   */
  readonly event?: number;
  /** The frame it ends at, its later landings none of them logged (tailCuts, engine assumption unlogged-tails `cut`). */
  readonly cutAt?: number;
  /**
   * The cut is a whiff (tailCuts' no-enemy tail): from the frame after `cutAt` its landings find no target and the cast
   * plays on (replayCast whiffFrom), its consumptions there included, instead of ending at `cutAt`.
   */
  readonly whiffs?: true;
  /**
   * The outcome of its chance jumps the log's listing shows (by trigger id; replayCast chanceJumps): listedPaths, or
   * the path of a cast made from the listing (castsFromHitBuffs).
   */
  readonly chanceJumps?: Readonly<Record<string, boolean>>;
  /** The kit's jumps on its state that its logged landings' values decide (valuePaths; replayCast kitJumps). */
  readonly kitJumps?: readonly { readonly at: number; readonly to: number; readonly taken: boolean }[];
  /**
   * A cast the log shows only by a buff one of its hits alone gives (castsFromHitBuffs, engine assumption listed-casts
   * `inferred`): the game buff and the `since` (ms) of the run it starts. Its own landings stand for no damage the log
   * shows (the totals leave them out, as an inferred press's).
   */
  readonly listed?: { readonly buff: string; readonly since: number };
}

/** How close (ms) a listed run's `since` is to a landing for that landing to have started it (listedPaths, castsFromHitBuffs): a frame. */
const LISTED_SINCE_MS = 1000 / FPS + 1;
/** How long after a landing the log's hits must list a buff it gives for the listing to say it didn't (listedPaths; ms): 0c14's 122.85 s slam, the last hit for 1.7 s. */
const LISTED_AFTER_MS = 3000;

/** The game buffs a kit hit's own buffs stand for (BuffApplication: their kit buffs' logged names). */
function hitGameBuffs(at: RunVersion, kit: OperatorKit, hit: KitHit): string[] {
  return (hit.buffs ?? []).flatMap((b) => {
    const def = kit.buffs.find((d) => d.id === b.buff);
    return def ? loggedNames(at, def) : [];
  });
}

/**
 * The hits of a skill's chance jumps' paths (chanceJumpsOf) and their buffs' game buffs: for each chance jump, the kit
 * hits past its target that apply a buff the log can list, each with the hit it stands for on the path not jumped (the
 * hit in the part the jump skips whose twin it is, engine paths.ts pathTwin: Alesh's slam for slam_ex), if any.
 */
function chancePathHits(at: RunVersion, kit: OperatorKit, skillId: string): { readonly trigger: string; readonly at: number; readonly to: number; readonly hit: KitHit; readonly other: KitHit | undefined; readonly buffs: readonly string[] }[] {
  const skill = kit.skills.find((s) => s.skillId === skillId);
  if (!skill) return [];
  const frames = (h: KitHit) => h.frames ?? [];
  return chanceJumpsOf(kit.triggers, skillId).flatMap((c) =>
    skill.hits.flatMap((hit) => {
      const buffs = hitGameBuffs(at, kit, hit);
      if (!buffs.length || !frames(hit).length || !frames(hit).every((f) => f >= c.to)) return [];
      const other = skippedHits(skill, c.at, c.to).find((x) => pathTwin(skill, x, c.at, c.to) === hit);
      return [{ ...c, hit, other, buffs }];
    }),
  );
}

/**
 * The chance jumps of the replay's casts that the log's listing decides (ReplayedCast.chanceJumps): a jump whose path
 * has a hit applying a buff the log lists (chancePathHits) was taken where a run of that buff starts at the hit's logged
 * landing (its `since` within a frame of it), and not where the log lists the buff somewhere in the fight but none of
 * its hits in LISTED_AFTER_MS after the landing does. A run already going there keeps its `since` when refreshed, so
 * it says which by its end: listed until at least the buff's duration after the landing, refreshed (taken); its last
 * listing sooner than that, with hits after it that don't list it, not (4e36's 42.96 s slam: the run since 32.92 s ends
 * at 47.3–47.6 s, a refresh would last to 53 s; its hits ×1.14 the normal path's, not ×1.6); else undecided (rolled).
 * Alesh's Rare Fin (2026-11-26): her P3 team ATK, which only the Rare Fin's slam gives, is listed from exactly the
 * slam's logged ms in every development log (0c14 60.13 s, 4e36 20.33 and 32.92 s, a9d7 12.52, 39.82 and 61.52 s),
 * where the hits' values are ×1.5–1.6 the normal path's; the replay had rolled the path (0c14 199.57 s: a Rare Fin
 * hook the log hasn't), and the placement matches either path's hits by their frames, the same from the cast's start.
 */
export function listedPaths(data: GameData, kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "team" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  data = fixtureData(data, fx);
  const listedAnywhere = new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects].map((e) => e.buff)));
  return casts.map((c) => {
    if (c.chanceJumps || c.landings.length === 0) return c;
    const kit = kits.find((k) => k.operator === c.operator);
    const build = fx.team.find((b) => b.operator === c.operator);
    const paths = kit && build ? chancePathHits(data, kit, c.skillId) : [];
    const out: Record<string, boolean> = {};
    for (const p of paths) {
      if (out[p.trigger] !== undefined || !kit || !build) continue;
      // The hit's logged landing, else where another logged landing of the cast puts it (its frame from the cast's
      // start on either path: a9d7's 98.88 s hook, its slam unlogged).
      const fromStart = (h: KitHit | undefined) => {
        const f = h?.frames?.length === 1 ? (h.frames[0] as number) : undefined;
        return f === undefined ? undefined : f >= p.to ? f - (p.to - p.at) : f;
      };
      const own = c.landings.find((l) => l.hitId === p.hit.id || l.hitId === p.other?.id);
      const skill = kit.skills.find((s) => s.skillId === c.skillId);
      const near = own ? null : c.landings.find((l) => fromStart(skill?.hits.find((h) => h.id === l.hitId)) !== undefined);
      const nearFrame = near ? fromStart(skill?.hits.find((h) => h.id === near.hitId)) : undefined;
      const names = p.buffs.filter((g) => listedAnywhere.has(g));
      const m = own ? own.ms : near && nearFrame !== undefined ? near.ms + (((fromStart(p.hit) as number) - nearFrame) * 1000) / FPS : undefined;
      if (m === undefined || !names.length) continue;
      const listings = fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects].filter((e) => names.includes(e.buff)).map((e) => ({ t: h.t, since: e.since })));
      const after = listings.filter((e) => e.t > m && e.t <= m + LISTED_AFTER_MS);
      if (listings.some((e) => e.since !== undefined && Math.abs(e.since - m) <= LISTED_SINCE_MS)) out[p.trigger] = true;
      else if (!after.length && fx.hits.some((h) => h.t > m && h.t <= m + LISTED_AFTER_MS)) out[p.trigger] = false;
      else {
        // A run going on: by its end against the buff's duration from the landing.
        const ms = hitBuffMs(data, build, kit, p.hit, c.skillId);
        const since = after[0]?.since;
        if (ms === null || since === undefined) continue;
        const last = Math.max(...listings.filter((e) => e.since === since).map((e) => e.t));
        if (last >= m + ms) out[p.trigger] = true;
        else if (fx.hits.some((h) => h.t > last && h.t < m + ms && !listings.some((e) => e.t === h.t))) out[p.trigger] = false;
      }
    }
    return Object.keys(out).length ? { ...c, chanceJumps: out } : c;
  });
}

/**
 * The kit's jumps on a cast's state (KitSkill.jumps, not on control) that its logged landings' values decide
 * (ReplayedCast.kitJumps): of the paths from a jump's frame (none taken, or one), the only one under which the cast's
 * landings' values (crits and hits of unknown crit aside) fit their kit hits' multipliers (logcasts.ts nominalScale)
 * under one scale within PATH_VALUE_TOLERANCE, every other leaving a landing off it. On a jump's path a landing in its
 * skipped part is the hit landing to − at frames later (engine paths.ts takenPathLandings); a path that leaves one there
 * can't be the cast's. Undecided, the replay's state takes them. Pogranichnik's combo (frame 0 to 200, 400, 600 by the
 * Vulnerable stacks his trigger consumed: four, three, two, one): its third slash 2.97 on the 4-stack path, 1.49 on
 * the 3-stack one. c4f307cd039a 13.67 s: the slashes ×1, ×1.28, ×3.13 (the 4-stack path's 0.95, 1.22, 2.97), the
 * replay's Breach at 13.07 s having consumed three stacks; the 3-stack slashes' SP went into his Living Banner's bank
 * with the 4-stack ones', his first Fervent Morale at 15.97 s against the log's 34.04 s.
 */
export function valuePaths(data: GameData, kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "team" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  data = fixtureData(data, fx);
  const tolerance = Math.log(PATH_VALUE_TOLERANCE);
  return casts.map((c) => {
    if (c.kitJumps || c.landings.length < 2) return c;
    const kit = kits.find((k) => k.operator === c.operator);
    const build = fx.team.find((b) => b.operator === c.operator);
    const skill = kit?.skills.find((s) => s.skillId === c.skillId);
    const onState = (skill?.jumps ?? []).flatMap((k) => (k.to !== undefined && !JSON.stringify(k.if ?? null).includes('"controlled"') ? [{ at: k.at, to: k.to }] : []));
    if (!kit || !build || !skill || onState.length === 0) return c;
    const panel = computeStats(data, build);
    const scaleOf = new Map(skill.hits.map((h) => [h.id, nominalScale(data, build, panel, c.skillId, h)]));
    const values = c.landings.map((l) => {
      const h = fx.hits[Number(l.ref)];
      return h && h.crit === false ? (h.uncapped ?? h.value) : null;
    });
    const kitFrame = (l: { hitId: string; nth: number }) => {
      const h = skill.hits.find((x) => x.id === l.hitId);
      return h ? hitLandingFrames(h)[l.nth] : undefined;
    };
    // The landings off one scale under a path (the fewest over every comparable landing as the reference); null when
    // fewer than two landings compare, Infinity when a landing can't be on the path.
    const off = (p: { at: number; to: number } | null): number | null => {
      const ls = p ? takenPathLandings(skill, [p], c.landings) : c.landings;
      if (p && ls.some((l) => {
        const f = kitFrame(l);
        return f !== undefined && f >= p.at && f < p.to;
      })) return Infinity;
      const u = ls.map((l, i) => {
        const v = values[i];
        const m = scaleOf.get(l.hitId);
        return v === null || v === undefined || v <= 0 || m === null || m === undefined ? null : v / m;
      }).filter((x): x is number => x !== null);
      if (u.length < 2) return null;
      return Math.min(...u.map((r) => u.filter((x) => Math.abs(Math.log(x / r)) > tolerance).length));
    };
    const out: { at: number; to: number; taken: boolean }[] = [];
    for (const at of new Set(onState.map((k) => k.at))) {
      const from = onState.filter((k) => k.at === at);
      const paths = [null, ...from];
      const fits = paths.map(off);
      if (fits.some((x) => x === null)) continue;
      const fit = paths.filter((_p, i) => fits[i] === 0);
      if (fit.length !== 1) continue;
      const chosen = fit[0];
      for (const k of from) out.push({ at: k.at, to: k.to, taken: k === chosen });
    }
    return out.length ? { ...c, kitJumps: out } : c;
  });
}

/** How far (×, either way) a cast's landings' values may stray from one scale and fit their path's hits (valuePaths). */
const PATH_VALUE_TOLERANCE = 1.5;

/** The shortest duration (ms) of a kit hit's own buffs with game buffs, or null (none, or one that needs a fight). */
function hitBuffMs(data: GameData, build: LogFixture["team"][number], kit: OperatorKit, hit: KitHit, skillId: string): number | null {
  let out: number | null = null;
  for (const b of hit.buffs ?? []) {
    const def = kit.buffs.find((d) => d.id === b.buff);
    if (!def?.gameBuff) continue;
    try {
      const a = applyBuff(data, build, computeStats(data, build), skillId, def, 0);
      if (a && Number.isFinite(a.expiresAt)) out = Math.min(out ?? Infinity, (a.expiresAt * 1000) / FPS);
    } catch (e) {
      if (!readingDoesNotApply(e)) throw e;
    }
  }
  return out;
}

/**
 * Casts the log shows only by a buff one of their hits alone gives (engine assumption listed-casts `inferred`): a game
 * buff the log lists that exactly one kit hit of the team applies (no trigger, no other hit), whose run starts (its
 * `since`) where no replayed cast of that hit's skill could have landed it, gets a cast of the skill timed so the hit
 * lands at the run's start (its kit frame on the path that has it: a chance jump's path is then the cast's,
 * ReplayedCast.chanceJumps), when the operator has no logged hit from the cast's start to the hit and it starts within
 * the fight. pending/zmdlogs-0c14fb3ce77d.json (2026-11-26): Alesh's P3 team ATK, which only her combo's Rare Fin slam
 * gives, listed from 13.25 s with no hit or cast event of her combo near; the Rare Fin hook's natural SP then gives the
 * second Thermite Cutter layer the log lists from 12.71 s (16 frames before: hook_ex 77, slam_ex 93), and her combo
 * window was open (the Endministrator's Originium Crystals consumed at 11.23 s).
 */
export function castsFromHitBuffs(kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const givers = new Map<string, { kit: OperatorKit; skillId: string; hit: KitHit }[]>();
  const byTrigger = new Set<string>();
  for (const kit of kits) {
    for (const e of kitHitEntries(kit)) for (const g of hitGameBuffs(fx, kit, e.hit)) givers.set(g, [...(givers.get(g) ?? []), { kit, skillId: e.skillId, hit: e.hit }]);
    for (const t of kit.triggers) for (const a of allActions(t.do)) {
      const def = a.kind === "buff" ? kit.buffs.find((b) => b.id === a.buff) : undefined;
      if (def) for (const g of loggedNames(fx, def)) byTrigger.add(g);
    }
  }
  const added: ReplayedCast[] = [];
  for (const [g, list] of givers) {
    const giver = list[0];
    if (list.length !== 1 || !giver || byTrigger.has(g)) continue;
    const { kit, skillId, hit } = giver;
    const skill = kit.skills.find((s) => s.skillId === skillId);
    const kitFrame = hit.frames?.[0];
    if (!skill || skill.followUpOnly || kitFrame === undefined || (hit.frames?.length ?? 0) !== 1) continue;
    // Its frame from the cast's start on the path that has it (a chance jump skips to it).
    const path = chancePathHits(fx, kit, skillId).find((p) => p.hit === hit);
    const frame = path ? kitFrame - (path.to - path.at) : kitFrame;
    const sinces = [...new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects].flatMap((e) => (e.buff === g && e.since !== undefined ? [e.since] : []))))].sort((a, b) => a - b);
    for (const since of sinces) {
      const start = Math.round(since - (frame * 1000) / FPS);
      if (start < 0) continue;
      // A cast of the skill that could have landed it: one starting from the logged cast window before the run to it.
      if ([...casts, ...added].some((c) => c.operator === kit.operator && c.skillId === skillId && c.start <= since + LISTED_SINCE_MS && c.start >= start - LOGGED_CAST_MS)) continue;
      // The operator busy with another cast then (a logged hit of its own between the cast's start and the hit).
      if (fx.hits.some((h) => h.operator === kit.operator && h.t >= start && h.t <= since)) continue;
      // The hit at the run's start, and the path's hits before it at their kit frames before that (the cast's own clock
      // ran as its kit says between them: 0c14's Thermite and P3 `since`s 16 frames apart, as hook_ex 77 and slam_ex 93,
      // inside Si's combo stop), pinned: they stand for no logged hit (`listed:` refs match none).
      const before = path ? skill.hits.filter((h) => h.frames?.length === 1 && (h.frames[0] as number) >= path.to && (h.frames[0] as number) <= kitFrame) : [hit];
      const landings = before.map((h, i) => ({ hitId: h.id, nth: 0, frame: frameOf(since) - (kitFrame - (h.frames?.[0] as number)), ref: `listed:${i}`, ms: since - ((kitFrame - (h.frames?.[0] as number)) * 1000) / FPS }));
      added.push({ operator: kit.operator, key: skillId, group: skillId, skillId, kind: skill.kind, start, lastHit: start, keepPrevious: false, landings, listed: { buff: g, since }, ...(path ? { chanceJumps: { [path.trigger]: true } } : {}) });
    }
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/** How far (ms) each listed run's `since` may be from a grant of a skill's SP shape (castsFromSpBuffs): f574's 477 ms for the combo's 9 frames. */
const SP_SHAPE_MS = 200;

/**
 * Casts the log shows neither by a hit nor by a cast event, only by the runs of the buffs their SP grants give (engine
 * assumption listed-casts `inferred`): the game buffs the operator's own triggers on its SP give (`sp` by self: a weapon's
 * or a gear set's team buff, listed on teammates' hits with the operator as source), whose runs start (their `since`s)
 * where no cast of the operator could have granted, in the shape of exactly one of its skills' grants (its hits with SP,
 * at their frames, two or more: SP_SHAPE_MS each), get a cast of that skill with those landings pinned at the `since`s,
 * when the operator has no logged hit from the cast's start to its last grant. Its landings stand for no damage the log
 * shows (`listed`: the totals leave them out). pending/zmdlogs-f57452bc1f02.json (Hard 33's slugs, 2026-12-01):
 * Akekuri's Thermite Cutter layers and Frontiers listed from 11.20 and 11.68 s, 4.7 s without any logged hit of hers,
 * as from her combo's two landings at 25.80 / 26.22 and 39.82 / 40.26 s (each landing's SP, `spBeforeDamage`): a combo
 * on a shielded slug (0 damage, unlogged); without it every hit from 12.65 to 22.03 s read ×1.207 low.
 */
export function castsFromSpBuffs(kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const msOf = (f: number) => (f * 1000) / FPS;
  const added: ReplayedCast[] = [];
  for (const kit of kits) {
    const marks = new Map<string, string>();
    for (const t of kit.triggers) {
      if (t.on.event !== "sp" || t.by !== "self") continue;
      for (const a of allActions(t.do)) {
        const def = a.kind === "buff" ? kit.buffs.find((b) => b.id === a.buff) : undefined;
        if (def) for (const g of loggedNames(fx, def)) marks.set(g, def.id);
      }
    }
    if (marks.size === 0) continue;
    // Each skill's SP grants: its hits with SP, one per landing frame.
    const shapes = kit.skills.flatMap((s) => {
      const grants = s.hits.flatMap((h) => (h.sp !== undefined ? (h.frames ?? []).map((frame, nth) => ({ hit: h, nth, frame })) : [])).sort((a, b) => a.frame - b.frame);
      return grants.length >= 2 && !s.followUpOnly ? [{ skill: s, grants }] : [];
    });
    if (shapes.length === 0) continue;
    // How long after its start a cast of the operator's grants SP: its SP hits', or a trigger's on its cast (an ultimate's flares).
    const reach = Math.max(
      ...kit.skills.flatMap((s) => s.hits.flatMap((h) => (h.sp !== undefined ? (h.frames ?? []).map(msOf) : []))),
      ...kit.triggers.filter((t) => t.on.event === "cast" && allActions(t.do).some((a) => a.kind === "sp")).map((t) => msOf(t.delay ?? 0)),
    );
    const sinces = [...new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects].flatMap((e) => (marks.has(e.buff) && e.source === kit.operator && e.since !== undefined ? [e.since] : []))))].sort((a, b) => a - b);
    // A grant a cast of the operator's (not a basic attack) could have made: started from its reach (and the logged cast window) before it to it.
    const explained = (s: number) => [...casts, ...added].some((c) => c.operator === kit.operator && c.kind !== null && c.kind !== "basic" && c.start <= s + LISTED_SINCE_MS && c.start >= s - reach - LOGGED_CAST_MS);
    const open = sinces.filter((s) => !explained(s));
    for (let i = 0; i < open.length; i++) {
      const s0 = open[i] as number;
      const fits = shapes.filter((p) => p.grants.every((g, j) => {
        const s = open[i + j];
        return s !== undefined && Math.abs(s - s0 - msOf(g.frame - (p.grants[0] as (typeof p.grants)[number]).frame)) <= SP_SHAPE_MS;
      }));
      const p = fits.length === 1 ? fits[0] : undefined;
      if (!p) continue;
      const at = open.slice(i, i + p.grants.length);
      const start = Math.round(s0 - msOf((p.grants[0] as (typeof p.grants)[number]).frame));
      if (start < 0 || explained(s0) || fx.hits.some((h) => h.operator === kit.operator && h.t >= start && h.t <= (at.at(-1) as number))) continue;
      const g0 = [...marks].find(([g]) => fx.hits.some((h) => [...h.effects, ...h.boundaryEffects].some((e) => e.buff === g && e.since === s0)))?.[0] ?? "";
      const landings = p.grants.map((g, j) => ({ hitId: g.hit.id, nth: g.nth, frame: frameOf(at[j] as number), ref: `listed:${j}`, ms: at[j] as number }));
      added.push({ operator: kit.operator, key: p.skill.skillId, group: p.skill.skillId, skillId: p.skill.skillId, kind: p.skill.kind, start, lastHit: start, keepPrevious: false, landings, listed: { buff: g0, since: s0 } });
      i += p.grants.length - 1;
    }
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/** How far from a placed cast's start a logged cast event of its skill may be to be that cast (ms). */
export const LOGGED_CAST_MS = 2500;
/** A combo's own cast event comes at most this long of the world's time before its placed start or after its last landing (ms; withLoggedCasts). */
const COMBO_EVENT_MS = 1500;
/** How far after a combo's last landing its own cast event may be, in the world's time (ms; loggedCastMatcher). */
const COMBO_EVENT_AFTER_MS = 1000;

/**
 * The replay's casts with the casts the log records without damage (LogFixture.casts) that it lacks: a logged cast of
 * a kit skill whose damage the log never shows for its operator, with no placed cast of the skill within LOGGED_CAST_MS
 * (40d9a3c1da37: Laevatain's ultimate at 3041 ms, whose damage comes as her enhanced attacks). A skill whose hits the
 * log shows elsewhere isn't added where it doesn't (it may be a variant the kit models otherwise: 0eef2474a26f, Liino's
 * battle skill at 4187 ms, whose only damage is her talent's volley); a placed cast keeps its start (the log's cast
 * event can come before the skill acts: Liino's battle skill at 760 ms, its buffs at 1314 ms). Follow-up-only skills
 * are left to the engine.
 */
/** How soon after a slot press the log must show a variant's own keys for the press to be that variant (ms; withLoggedCasts). */
const SLOT_SHOWS_MS = 3000;

/** How far from a slot press's first landing the log has no hit by anyone for the press to be `unseen` (ms). */
const QUIET_MS = 1000;
/** How close two cast events are to be one flush of the log, and the world time a stop's-end event may lie past its placed cast (ms; withLoggedCasts). */
const FLUSH_EVENT_MS = 50;
/** How much log time an ultimate's event must lie after its placed cast to be read as logged at its stop's end (ms; withLoggedCasts). */
const STOP_END_EVENT_MS = 1000;

/** How far inside a stretch without logged hits (awayWindows) a slot press's first landing must be due for the press to be `unseen` (ms; as far as the replay leaves its own landings out there, enginecheck.ts AWAY_EDGE_MS). */
const AWAY_INSIDE_MS = 300;

/**
 * Where a logged cast of a skill without logged hits of its own starts: an ultimate's cast event can come at its time
 * stop's end (b6aa15281db4: Xaihi's at 31027 ms, after 1.8 s without a hit by anyone; her Amp, at frame 58, is on hits
 * from 31592 ms). When no hit by anyone falls in the stop's length before the event, one falls at it, and no other
 * cast's stop covers half of it (dbaee23b801d: Xaihi's at 7606 ms inside Liino's stop, her Amp not yet on 8501 ms), it
 * started that early.
 */
function loggedCastStart(data: GameData | undefined, lc: { t: number; operator: string; skill: string }, kind: SkillType, hits: readonly LogHit[], stops: readonly TimeStop[]): number {
  return ultimateEventRead(data, lc, kind, hits, stops).start;
}

/**
 * Whether a placed cast `c` is the logged cast event `lc` of `skill` (withLoggedCasts; loggedCastFates shows the
 * result per event).
 */
function loggedCastMatcher(kits: readonly OperatorKit[], stops: readonly TimeStop[]): (c: ReplayedCast, lc: { t: number; operator: string }, skill: string) => boolean {
  // A placed cast is the logged one within LOGGED_CAST_MS of the world's time: the log's times run on through time stops
  // (a7a7a40c97ed: Arcane's battle skill pressed at 37415 ms, placed from its hits at 40523 ms, 351 ms later across
  // Wulfgard's and her own ultimates' stops).
  // A combo's own event is within COMBO_EVENT_MS of the world's time before its start or COMBO_EVENT_AFTER_MS after its
  // last landing (it lags frame 0 by 0.3–0.7 s; e82d45c46040: Arcane's press at 3896 ms, her combo placed at 6.52 s after two ultimates'
  // stops): one further off is an entity's CastSkill logged under its id, though within LOGGED_CAST_MS of its start
  // (a7a7a40c97ed: Arcane's INT lasers' events at 42128 and 48886 ms, 2.4 s of the world's time after her combo's touch
  // at 37.08 s and before the one at 51.5 s; with Liino's combo stop placed from its end, 2026-11-23, the one at 42128 ms
  // is 1.35 s of the world's time after the touch: after the last landing the window is COMBO_EVENT_AFTER_MS, the
  // event's lag behind frame 0 (0.3–0.7 s) less the touch's frame 15, with the log's batching).
  // Only for a skill a buff's ticks are logged under (KitBuff.ticksLoggedAs): elsewhere such events stay with the cast.
  const ticked = new Set(kits.flatMap((k) => k.buffs.flatMap((d) => (d.ticksLoggedAs !== undefined ? [`${k.operator}|${d.ticksLoggedAs}`] : []))));
  return (c, lc, skill) =>
    c.operator === lc.operator && c.skillId === skill && worldMs(Math.min(c.start, lc.t), Math.max(c.start, lc.t), stops) <= LOGGED_CAST_MS &&
    !(c.kind === "combo" && ticked.has(`${c.operator}|${skill}`) && (worldMs(Math.min(lc.t, c.start), c.start, stops) > COMBO_EVENT_MS || worldMs(c.lastHit, Math.max(lc.t, c.lastHit), stops) > COMBO_EVENT_AFTER_MS));
}

/**
 * A placed cast that a logged cast event of another skill stands for: the event's skill shows no hit anywhere in the log
 * (`shownElsewhere` false), and a cast of its button's other variant (logcasts.ts buttonVariants) by the same operator,
 * placed from its hits, is near it (loggedCastMatcher) with no cast event of its own skill near. The game logs the
 * button's skill while the kit casts the variant (db8711232de9: Laevatain's four battle-skill presses in Twilight, logged
 * as normal_skill, are normal_skill_during_ult, placed from their hits 0.0–1.9 s later; made also as a cast of their
 * own, each forced a normal_skill whose explosion and Combustion ticks the log never shows, 3.6% of the fight, and took
 * the Link stack Camille's combo gave, which the logged during-ult hits carry: ×1.3 on all eleven).
 */
function variantCastOf(casts: readonly ReplayedCast[], fx: Pick<LogFixture, "casts">, kit: OperatorKit | undefined, skill: OperatorKit["skills"][number], lc: { t: number; operator: string }, near: ReturnType<typeof loggedCastMatcher>, data?: GameData): ReplayedCast | undefined {
  return casts.find((c) => {
    const variant = kit?.skills.find((k) => k.skillId === c.skillId);
    if (c.operator !== lc.operator || variant === undefined || c.skillId === skill.skillId || kit === undefined || c.slot || c.landings.length === 0) return false;
    if (!buttonVariants(kit, skill, variant) && !(followUpVariant(kit, skill, variant) && atItsEvent(data, skill.skillId, c, lc))) return false;
    return near(c, lc, c.skillId) && !(fx.casts ?? []).some((o) => o.operator === lc.operator && o.skill === c.skillId && near(c, o, c.skillId));
  });
}

/**
 * Whether `b` is the follow-up variant of `a`'s button: castable only with a buff `a`'s own cast gives, which `a` needs
 * absent (Purrchena's battle skill and her counter: the battle skill readies the counter, ChangeSkillAction on the
 * slot for 10 s). buttonVariants leaves such a pair out: a press of `a` with `b` pressed after it in `a`'s window is two
 * presses, one event (the counter's isn't logged).
 */
function followUpVariant(kit: OperatorKit, a: OperatorKit["skills"][number], b: OperatorKit["skills"][number]): boolean {
  const needed = neededBuffs(b.available);
  return a.kind === b.kind && excludes(a.available, b.available) && needed.length > 0 && kit.triggers.some((t) => t.on.event === "cast" && (t.on.skills ?? []).includes(a.skillId) && allActions(t.do).some((d) => d.kind === "buff" && needed.includes(d.buff)));
}

/**
 * Whether a placed cast `c` of a follow-up variant starts at the logged event `lc` of the button's first skill: nearer
 * it than half the first frame the first skill's windows let the variant start (SkillTiming.windows), so the event
 * can't be the first skill's press with the variant pressed in its window. 04d401ad257e: the counter's headbutt
 * (frame 9) logged 0.27–0.29 s after a normal_skill event at 269.81, 329.46, 419.96, 505.25 s (the press is the
 * counter's), against 0.70–2.75 s after the battle skill's own presses (the counter pressed in its window, from frame
 * 12); the replay made both a counter and a battle skill there, 100 SP for one press.
 */
function atItsEvent(data: GameData | undefined, first: string, c: ReplayedCast, lc: { t: number }): boolean {
  const windows = data?.skills[first]?.timing?.windows ?? [];
  const opens = windows.filter((w) => w.skills.some((s) => s === c.skillId || c.skillId.endsWith(`_${s}`))).map((w) => w.from);
  if (!opens.length) return false;
  return (Math.abs(c.start - lc.t) * FPS) / 1000 < Math.min(...opens) / 2;
}

/**
 * A logged cast event as its kit skill: an event of a skill the operator's kit doesn't have names its slot (logcasts.ts
 * castEventOf: Typhoeus's battle skill normal_skill_floating_start logged as normal_skill, her hovering ultimate as
 * ultimate_skill), read as the slot's one pressable (not follow-up-only) skill; any other event as it is (round 47).
 */
export function asKitEvent<E extends { readonly operator: string; readonly skill: string }>(kits: readonly OperatorKit[], event: E): E {
  const of = kitSkillOfEvent(kits.find((k) => k.operator === event.operator)?.skills ?? [], event.skill);
  return of?.by === "slot" ? { ...event, skill: of.skillId } : event;
}

export function withLoggedCasts(casts: readonly ReplayedCast[], fx: Pick<LogFixture, "casts" | "hits" | "provenance"> & Partial<Pick<LogFixture, "team">>, kits: readonly OperatorKit[], data?: GameData, stops: readonly TimeStop[] = []): ReplayedCast[] {
  if (data) data = fixtureData(data, fx);
  if (!fx.casts?.length) return [...casts];
  const logged = new Set(fx.hits.map((h) => `${h.operator}|${h.event}`));
  const added: ReplayedCast[] = [];
  const near = loggedCastMatcher(kits, stops);
  for (const event of fx.casts) {
    // An event naming its slot is the slot's skill (asKitEvent), so a hitless press of it is a press too (c77c 104.88
    // s: Typhoeus's battle skill, its arrows unlogged, its cast buffs listed from the press on).
    const lc = asKitEvent(kits, event);
    const skill = kits.find((k) => k.operator === lc.operator)?.skills.find((x) => x.skillId === lc.skill);
    if (!skill || skill.followUpOnly) continue;
    if (casts.some((c) => near(c, lc, lc.skill))) continue;
    // An ability entity's start logged under its source skill at its first landing (entityevents.ts): no press.
    if (data && fx.team && entityEvent(data, { ...fx, team: fx.team }, lc)) continue;
    const shownElsewhere = skill.hits.some((h) => h.events.some((e) => logged.has(`${lc.operator}|${e}`)));
    if (!shownElsewhere && variantCastOf(casts, fx, kits.find((k) => k.operator === lc.operator), skill, lc, near, data)) continue;
    const own = new Set(skill.hits.flatMap((h) => h.events));
    const kit = kits.find((k) => k.operator === lc.operator);
    const shows = shownElsewhere
      ? (kit?.skills ?? [])
          .filter((k) => k.skillId !== lc.skill && k.kind === skill.kind && !k.followUpOnly && !casts.some((c) => near(c, lc, k.skillId)))
          .filter((k) => k.hits.some((h) => h.events.some((e) => !own.has(e) && fx.hits.some((x) => x.operator === lc.operator && x.event === e && x.t >= lc.t && x.t <= lc.t + SLOT_SHOWS_MS))))
          .map((k) => k.skillId)
      : [];
    const landsAt = lc.t + (Math.min(...skill.hits.flatMap((h) => loggedFrames(h) ?? [])) * 1000) / FPS;
    // Or its first landing due inside a stretch the log has no hit in for ENEMY_AWAY_MS or more (awayWindows: the
    // replay's enemy away), however soon after the last hit before it (3aa6ab93bad4 125.65 s: Zhuang Fangyi's battle
    // skill in her Empyrean, 0.08 s after Perlica's last hit, then none by anyone to 139.57 s; its Sunderblade, made
    // without a hit, is her 145.74 s cast's ninth).
    const away = awayWindows(fx).some((w) => w.from < lc.t && landsAt - w.from > AWAY_INSIDE_MS && w.to - landsAt > AWAY_INSIDE_MS);
    const unseen = shownElsewhere && Number.isFinite(landsAt) && (away || !fx.hits.some((h) => Math.abs(h.t - landsAt) <= QUIET_MS));
    const beforeHits = unseen && fx.hits.every((h) => h.t > lc.t);
    // A hitless event of a skill a kit buff of its operator ticks as (KitBuff.ticksLoggedAs), at the very ms of its own
    // operator's ultimate event logged at that ultimate's stop's end (its placed cast that stop's length of log time
    // before it, no world time between): the log flushed both there, so the tick came as the ultimate was pressed, a
    // frame before it, while the stance the ultimate ends was still on (af7ca2c6337c 49.16 s: Liino's Vocalist beat,
    // due 3.3 s after the one at 43.36 s, logged with her ultimate pressed at 46.64 s; read at the event, after the
    // ultimate had ended the stance, it was made as a battle-skill press: six projectiles and a volley the log never
    // shows, 20% of her total there).
    const flushedWith = !kit?.buffs.some((d) => d.ticksLoggedAs === lc.skill)
      ? undefined
      : casts.find((c) => {
          if (c.operator !== lc.operator || c.kind !== "ultimate" || c.landings.length === 0) return false;
          const ev = (fx.casts ?? []).find((o) => o.operator === lc.operator && o.skill === c.skillId && Math.abs(o.t - lc.t) <= FLUSH_EVENT_MS && near(c, o, c.skillId));
          return ev !== undefined && ev.t - c.start >= STOP_END_EVENT_MS && worldMs(c.start, ev.t, stops) <= FLUSH_EVENT_MS;
        });
    const start = flushedWith ? flushedWith.start - 1000 / FPS : shownElsewhere ? lc.t : loggedCastStart(data, lc, skill.kind, fx.hits, stops);
    added.push({ operator: lc.operator, key: lc.skill, group: lc.skill, skillId: lc.skill, kind: skill.kind, start, lastHit: start, keepPrevious: false, landings: [], ...(shownElsewhere ? { slot: true as const } : {}), ...(shows.length ? { shows } : {}), ...(unseen ? { unseen: true as const } : {}), ...(beforeHits ? { beforeHits: true as const } : {}), event: lc.t });
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/**
 * Casts in time order, each keeping its operator's previous cast's hits when the log shows them after it started. The
 * previous cast is the latest with a logged landing: a cast made from a log event alone (no landing; the replay may
 * skip it, as a press that did nothing or a kit buff's tick) isn't the one whose hits the next cast would cut
 * (fc63a2001251 94.79 s: Arcane's attack 2 hit 3, logged after her attack 3 started, was cut because her combo event
 * at 94.49 s, a tick of her Imprisonment that the replay skips, stood between; c7790d76a4f0 70.73 s, her attack 3's
 * second hit, at her battle skill's event).
 */
// split:keep-past-hitless
export function withKeptPrevious(casts: readonly ReplayedCast[]): ReplayedCast[] {
  const previous = new Map<string, ReplayedCast>();
  return [...casts].sort((x, y) => x.start - y.start).map((c) => {
    const prev = previous.get(c.operator);
    const r = keptPrevious(c, prev);
    if (isPreviousCast(c, prev)) previous.set(c.operator, r);
    return r;
  });
}

/**
 * The one rule for a cast's keepPrevious (round 21, the interrupted-casts report point 3: three assembly steps had
 * their own): it keeps its previous cast's hits to come where the log has that cast's last hit after it started, with
 * the reason (ReplayedCast.keepPreviousWhy) the CUTS line prints. withKeptPrevious and replayedCasts call it, and
 * castsFromBuffEnds for the cast after an inferred one.
 */
export function keptPrevious(c: ReplayedCast, prev: ReplayedCast | undefined): ReplayedCast {
  const keep = prev !== undefined && prev.lastHit > c.start;
  const { keepPreviousWhy: _old, ...rest } = c;
  return keep ? { ...rest, keepPrevious: true, keepPreviousWhy: `${prev.skillId} (from ${(prev.start / 1000).toFixed(2)} s) has a logged hit at ${(prev.lastHit / 1000).toFixed(2)} s, after this cast's start` } : { ...rest, keepPrevious: false };
}

/**
 * Whether a cast is its operator's previous cast for the next one (withKeptPrevious): the latest with a logged landing.
 * A cast made from a log event alone (no landing, no hit after its start) while the previous one's hits go on past it
 * isn't (the replay may skip it).
 */
export function isPreviousCast(c: ReplayedCast, prev: ReplayedCast | undefined): boolean {
  return !prev || c.landings.length > 0 || c.lastHit > c.start || prev.lastHit <= c.start;
}

export function castsFromBuffEnds(kits: readonly OperatorKit[], placement: Placement, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const added: ReplayedCast[] = [];
  const leads = new Map<number, string>();
  for (const pc of placement.casts) {
    if (!pc.group.startsWith("trigger:")) continue;
    const kit = kits.find((k) => k.operator === pc.operator);
    const t = kit?.triggers.find((x) => `trigger:${x.id}` === pc.group);
    if (!kit || !t || t.on.event !== "buffEnded" || !("buff" in t.on)) continue;
    const buff = t.on.buff;
    // The trigger's actions the logged hits come from: their conditions say which state the buff ended in.
    const ids = new Set([...placement.hits].flatMap(([h, p]) => (p.cast === pc ? p.hits.filter((k) => k.events.length === 0 || k.events.includes(h.event)).map((k) => k.id) : [])));
    const branches = allActions(t.do).filter((a) => a.kind === "hits" && a.hits.some((k) => ids.has(k.id)));
    // The skill the logged hits' Stagger is credited to (LogHit.poise.origin: the cast whose id the hit's skill inherits).
    const origins = new Set([...placement.hits].flatMap(([h, p]) => (p.cast === pc && h.poise?.origin ? [h.poise.origin] : [])));
    for (const e of kit.triggers) {
      if (e.on.event !== "cast" || !e.on.skills?.length || !allActions(e.do).some((a) => a.kind === "endBuff" && a.buff === buff)) continue;
      const skillId = e.on.skills[0] as string;
      const skill = kit.skills.find((x) => x.skillId === skillId);
      if (!skill) continue;
      // A skill castable only with a buff can't have ended it where the logged hits come from the branch without that
      // buff: its expiry did, which the replay's clock has later (Si's Final Stroke needs the Inksoul; the mark's own
      // burst, inkmark_projhit, is Artful Intent's end without one: 0c14fb3ce77d at 66.37 s, 489c0be3e162 at 100.2 s,
      // each made a Final Stroke against its kit and a Yinglung's Edge layer the combo's damage doesn't have;
      // bdf223db8e49 at 24.32 s). The buff ends at the logged end, with no cast.
      // So is a skill the logged hits aren't credited to, where the log says whose they are (LogHit.poise.origin): Si's
      // Final Stroke casts the Inksoul's return inheriting its own cast (origin normal_skill_2, 0eef2474a26f at 10030 ms);
      // the Inksoul returning by itself at Artful Intent's expiry has its own (normal_skill_inkmove_2: c83c75d02a85 at
      // 23.54, 57.26 and 87.89 s, 9555de54bb3d at 53.09 and 85.56 s, each 2–3 s after her last press, where a Final
      // Stroke inferred from the burst gave a Type 50 Yinglung's Edge layer the combo's damage doesn't have).
      if ((branches.length && branches.every((a) => excludes(a.if, skill.available))) || (origins.size > 0 && !origins.has(skillId))) {
        added.push({ operator: pc.operator, key: skillId, group: skillId, skillId, kind: skill.kind, start: pc.start, lastHit: pc.start, keepPrevious: false, landings: [], whileBuff: { buff, endsAt: pc.start }, expires: true });
        break;
      }
      const start = pc.start - ((e.delay ?? 0) * 1000) / FPS;
      if ([...casts, ...added].some((c) => c.operator === pc.operator && e.on.event === "cast" && (e.on.skills ?? []).includes(c.skillId) && c.start <= pc.start && c.start >= start - LOGGED_CAST_MS)) continue;
      added.push({ operator: pc.operator, key: skillId, group: skillId, skillId, kind: skill.kind, start, lastHit: start, keepPrevious: false, landings: [], whileBuff: { buff, endsAt: pc.start } });
      // A slot press of its kind shortly before it is the step that leads to it (Si's Initial Stroke before Final Stroke).
      for (const [i, c] of casts.entries()) {
        if (c.slot && c.operator === pc.operator && c.kind === skill.kind && c.start <= start && c.start >= start - 2 * LOGGED_CAST_MS && !leads.has(i)) leads.set(i, skillId);
      }
      break;
    }
  }
  // In time order, without recomputing the others' keepPrevious: an inferred cast the replay may skip isn't anyone's
  // previous cast (it keeps the running cast's hits itself).
  if (!added.length) return [...casts];
  const all = [...casts.map((c, i) => (leads.has(i) ? { ...c, leadsTo: leads.get(i) as string } : c)), ...added.map((c) => ({ ...c, keepPrevious: true, keepPreviousWhy: `a cast inferred from ${c.whileBuff?.buff ?? "a buff"}'s logged end: it keeps the running cast's hits itself` }))].sort((x, y) => x.start - y.start);
  // The operator's next cast before the logged end keeps what the inferred cast has to come (a7a7a40c97ed: Si's attack 2
  // 0.3 s after the Final Stroke that ends her Artful Intent at 56469 ms, its burst the killing hit).
  return all.map((c, i) => {
    const prev = all.slice(0, i).reverse().find((x) => x.operator === c.operator);
    return prev && added.some((a) => a.operator === prev.operator && a.start === prev.start && a.skillId === prev.skillId) && prev.whileBuff && c.start < (prev.whileBuff.endsAt as number) ? { ...c, keepPrevious: true, keepPreviousWhy: `the inferred ${prev.skillId} before it has its ${prev.whileBuff.buff} end at ${((prev.whileBuff.endsAt as number) / 1000).toFixed(2)} s, after this cast's start` } : c;
  });
}

/**
 * Slot presses that are the variant pulling a buff: a skill castable only while one buff is on and another off (its
 * `available`: all of A, not B) whose cast gives B (a trigger on its cast with a `buff` of it): Si's Initial Stroke,
 * castable under Artful Intent before the Inksoul, which it pulls. The first slot press of its kind after each landed
 * cast whose hits apply A (her battle skill's hit), before the next, is made as that variant (ReplayedCast.as), unless
 * the log shows A ending on a branch without B (the mark's own burst, inkmark_projhit: no Initial Stroke; its one press,
 * 20–34 s after the battle skill, ends Artful Intent and gives no Type 50 Yinglung's Edge layer: 0c14fb3ce77d 81.7,
 * 4e3651100056 37.4). The logs make the first press after her battle skill Initial Stroke: the Inksoul's bursts at
 * Artful Intent's end (inkmove_2) need it, and Type 50 Yinglung's Edge counts it (c83c75d02a85 35.8 and 82.3 s,
 * 0c14fb3ce77d 122.1, e9896c8d02be 53.0; open-problems "Type 50 Yinglung's Edge"). Her later presses under Artful
 * Intent (every ~3.3 s) leave nothing in the log: no hit, no end, her basic chain goes on (in-game test 16), no layer:
 * not made (replayedSkill), as before.
 */
export function pullingPresses(kits: readonly OperatorKit[], placement: Placement, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const marks = new Map<number, string>();
  for (const kit of kits) {
    for (const v of kit.skills) {
      const all = v.available && "all" in v.available ? v.available.all : [];
      const on = all.flatMap((p) => ("buffActive" in p ? [p.buffActive] : []));
      const off = all.flatMap((p) => ("not" in p && "buffActive" in p.not ? [p.not.buffActive] : []));
      const pulled = kit.triggers.filter((t) => t.on.event === "cast" && (t.on.skills ?? []).includes(v.skillId)).flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "buff" && off.includes(a.buff) ? [a.buff] : [])));
      const [a] = on;
      if (on.length !== 1 || a === undefined || pulled.length === 0) continue;
      const appliers = new Set(kit.skills.filter((s) => s.hits.some((h) => (h.buffs ?? []).some((b) => b.buff === a))).map((s) => s.skillId));
      // A's logged ends on a branch without the pulled buff: a trigger on A's end whose logged hits come only from such branches.
      const noPull: number[] = [];
      for (const pc of placement.casts) {
        const t = kit.triggers.find((x) => pc.operator === kit.operator && `trigger:${x.id}` === pc.group);
        if (!t || t.on.event !== "buffEnded" || !("buff" in t.on) || t.on.buff !== a) continue;
        const ids = new Set([...placement.hits].flatMap(([h, p]) => (p.cast === pc ? p.hits.filter((k) => k.events.length === 0 || k.events.includes(h.event)).map((k) => k.id) : [])));
        const branches = allActions(t.do).filter((x) => x.kind === "hits" && x.hits.some((k) => ids.has(k.id)));
        if (branches.length && branches.every((x) => x.if !== undefined && "not" in x.if && neededBuffs(x.if.not).some((b) => pulled.includes(b)))) noPull.push(pc.start);
      }
      const own = casts.flatMap((c, i) => (c.operator === kit.operator ? [{ c, i }] : []));
      const starts = own.filter(({ c }) => appliers.has(c.skillId) && (c.landings.length > 0 || c.inferred === true));
      for (const [k, { c }] of starts.entries()) {
        const next = starts[k + 1]?.c;
        if (noPull.some((t) => t > c.lastHit && t <= (next?.lastHit ?? Infinity))) continue;
        const press = own.find(({ c: x }) => x.slot && x.kind === v.kind && x.start > c.lastHit && x.start < (next?.start ?? Infinity));
        if (press && !marks.has(press.i)) marks.set(press.i, v.skillId);
      }
    }
  }
  return marks.size ? casts.map((c, i) => (marks.has(i) ? { ...c, as: marks.get(i) as string } : c)) : [...casts];
}

/**
 * Exit presses the log doesn't record: a logged cast (with landings) of a skill castable only outside a state (its
 * `available` is `not` P), where the operator's skill of its kind castable only inside it (`available` P: the slot's
 * variant then) ends a buff of that state (a trigger on its cast with an `endBuff`). The game can't cast the logged skill
 * while the variant holds the slot, so the variant was pressed first: an inferred cast of it after the last logged hit
 * that lists that buff's game buffs (loggedNames) before the logged cast (no later than a frame before it), made only while the buff is on and would last past then by itself (whileBuff). Liino's End Stance before a battle
 * skill during Cosmovoice: 4360447193ac lists Cosmovoice's Amp to 62.10 s, not from 62.76 s, and her battle skill's
 * projectiles land from 64.41 s, with no finale (End Stance skips it); 984748cfa662 to 73.13 s, the battle skill's at
 * 75.84 s. The replay made the battle skill inside Cosmovoice and kept its Amp and ATK on everyone (Perlica's hits there
 * ×0.62–0.70 the replay's).
 */
export function exitPresses(kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const added: ReplayedCast[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  for (const c of casts) {
    if (c.landings.length === 0 || c.kind === null || c.slot) continue;
    const kit = kits.find((k) => k.operator === c.operator);
    const skill = kit?.skills.find((s) => s.skillId === c.skillId);
    const avail = skill?.available;
    if (!kit || !avail || !("not" in avail)) continue;
    const exit = kit.skills.find((s) => s.skillId !== c.skillId && s.kind === c.kind && same(s.available, avail.not));
    if (!exit) continue;
    const ended = kit.triggers.filter((t) => t.on.event === "cast" && (t.on.skills ?? []).includes(exit.skillId)).flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "endBuff" ? [a.buff] : [])));
    // The last logged hit before the cast that lists one of the ended buffs' game buffs.
    const names = new Set(ended.flatMap((id) => {
      const def = kit.buffs.find((b) => b.id === id);
      return def ? loggedNames(fx, def) : [];
    }));
    const last = fx.hits.filter((h) => h.t < c.start && h.effects.some((e) => names.has(e.buff))).at(-1);
    const [first, ...rest] = ended;
    if (!last || first === undefined) continue;
    const start = Math.min(last.t + 1000 / FPS, c.start - 1000 / FPS);
    if (casts.some((d) => d.operator === c.operator && d.skillId === exit.skillId && d.start >= last.t && d.start <= c.start)) continue;
    added.push({ operator: c.operator, key: exit.skillId, group: exit.skillId, skillId: exit.skillId, kind: exit.kind, start, lastHit: start, keepPrevious: false, landings: [], whileBuff: { buff: first, endsAt: start, or: rest } });
  }
  if (!added.length) return [...casts];
  return [...casts, ...added].sort((x, y) => x.start - y.start);
}

/**
 * Exit presses the log shows by a stance's beats stopping: a state whose buff's ticks the log records as cast events
 * (KitBuff.ticksLoggedAs) and whose exit skill ends it (as exitPresses finds them), and a logged basic attack of its
 * operator after the last logged tick with no cast ending the state between. No log has the operator's basic attack
 * inside a run of the state's ticks (Liino: none of her basic-attack runs in eight logs), and the state's action ends
 * with any other action of hers (its buffs are autoFinishByAction), so the state was over: an inferred exit after the
 * last logged tick, past the last landing of the operator's casts between (her combo hands the stance on only from
 * its frame 67; cut before, it ends it), no later than a frame before the attack, made only while the state's buff is
 * on (whileBuff). 984748cfa662: Liino's beats every ~3.2 s to 25.54 s, her combo at 27.68 s (hits to 28.80 s with
 * the stance's ATK), the team's hits without it from 30.11 s, her own basic attacks from 33.78 s; the replay kept the
 * stance to her ultimate at 50.97 s (her and her teammates' hits ×0.86–0.92 the replay's).
 */
export function silentExits(kits: readonly OperatorKit[], fx: Pick<LogFixture, "casts">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const added: ReplayedCast[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const frame = 1000 / FPS;
  for (const kit of kits) {
    for (const skill of kit.skills) {
      const avail = skill.available;
      if (!avail || !("not" in avail)) continue;
      const exit = kit.skills.find((s) => s.skillId !== skill.skillId && s.kind === skill.kind && same(s.available, avail.not));
      if (!exit) continue;
      const ended = kit.triggers.filter((t) => t.on.event === "cast" && (t.on.skills ?? []).includes(exit.skillId)).flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "endBuff" ? [a.buff] : [])));
      const ticked = kit.buffs.find((b) => ended.includes(b.id) && b.ticksLoggedAs !== undefined);
      if (!ticked?.ticksLoggedAs) continue;
      // The casts that end the state: the exit and any skill a trigger ends the ticked buff on (the ultimate).
      const enders = new Set([exit.skillId, ...kit.triggers.filter((t) => t.on.event === "cast" && allActions(t.do).some((a) => a.kind === "endBuff" && a.buff === ticked.id)).flatMap((t) => (t.on.event === "cast" ? (t.on.skills ?? []) : []))]);
      const ticks = (fx.casts ?? []).filter((e) => e.operator === kit.operator && e.skill === ticked.ticksLoggedAs).map((e) => e.t);
      const mine = casts.filter((c) => c.operator === kit.operator);
      let after = -Infinity;
      for (const c of mine) {
        if (c.kind !== "basic" || c.landings.length === 0 || c.start <= after) continue;
        const last = ticks.filter((t) => t < c.start).at(-1);
        if (last === undefined) continue;
        if ([...mine, ...added].some((d) => d.operator === kit.operator && enders.has(d.skillId) && d.start >= last && d.start < c.start)) continue;
        const between = mine.filter((d) => d !== c && d.start > last && d.start < c.start && d.landings.length > 0);
        const at = Math.min(Math.max(last, ...between.map((d) => d.lastHit)) + frame, c.start - frame);
        const others = ended.filter((b) => b !== ticked.id);
        added.push({ operator: kit.operator, key: exit.skillId, group: exit.skillId, skillId: exit.skillId, kind: exit.kind, start: at, lastHit: at, keepPrevious: false, landings: [], whileBuff: { buff: ticked.id, endsAt: at, or: others } });
        after = c.start;
      }
    }
  }
  if (!added.length) return [...casts];
  return [...casts, ...added].sort((x, y) => x.start - y.start);
}

/**
 * Casts the log shows only by a buff they apply (its buff lanes: the hits listing it): a game buff the log lists with
 * values that one trigger of the team applies, on the owner's casts of skills whose damage the log never shows for it
 * (dbaee23b801d: Xaihi's ultimate, no damage, applies her weapon's team ATK, buff_wpn_funnel_0005_atk_up). Each run of
 * the buff's listings (gaps no longer than its duration) without a cast of such a skill within its duration before
 * gets one, its trigger's delay and a frame before the run's first listing (its start is no later; within
 * REPLAY_EDGE_MS of it, the replay doesn't decide the buff). Returns the casts with those added.
 */
export function castsFromBuffLanes(data: GameData, fx: LogFixture, kits: readonly OperatorKit[], casts: readonly ReplayedCast[]): ReplayedCast[] {
  data = fixtureData(data, fx);
  const logged = new Set(fx.hits.map((h) => `${h.operator}|${h.event}`));
  const listed = listedWithValues(fx);
  const appliers = new Map<string, { kit: OperatorKit; t: KitTrigger; def: KitBuff }[]>();
  for (const kit of kits) {
    for (const t of kit.triggers) {
      for (const a of allActions(t.do)) {
        const def = a.kind === "buff" ? kit.buffs.find((b) => b.id === a.buff) : undefined;
        if (def?.gameBuff && listed.has(def.gameBuff)) appliers.set(def.gameBuff, [...(appliers.get(def.gameBuff) ?? []), { kit, t, def }]);
      }
    }
  }
  // A game buff a skill's hit applies too isn't one trigger's (bdf223db8e49: Liino's Vocalist Stance ATK by her battle
  // skill's hit and Cosmovoice's by her ultimate's frame-77 trigger share buff_chr_0035_liino_atkup; the stance's
  // listings made an ultimate at 0 ms).
  for (const kit of kits) for (const e of kitHitEntries(kit)) for (const b of e.hit.buffs ?? []) {
    const def = kit.buffs.find((x) => x.id === b.buff);
    if (def?.gameBuff) appliers.delete(def.gameBuff);
  }
  const added: ReplayedCast[] = [];
  for (const [g, list] of appliers) {
    if (list.length !== 1) continue;
    const { kit, t, def } = list[0] as { kit: OperatorKit; t: KitTrigger; def: KitBuff };
    if (t.on.event !== "cast" || t.by !== "self" || (!t.on.skills?.length && !t.on.kinds?.length)) continue;
    const on = t.on;
    const skill = kit.skills.find((s) => (on.skills?.includes(s.skillId) || on.kinds?.includes(s.kind)) && !s.followUpOnly && !s.hits.some((h) => h.events.some((e) => logged.has(`${kit.operator}|${e}`))));
    const build = fx.team.find((b) => b.operator === kit.operator);
    if (!skill || !build) continue;
    let ms: number;
    try {
      const b = applyBuff(data, build, computeStats(data, build), triggerSkillId(kit.operator, t), def, 0);
      if (!b || !Number.isFinite(b.expiresAt)) continue;
      ms = (b.expiresAt * 1000) / FPS;
    } catch (e) {
      if (!readingDoesNotApply(e)) throw e;
      continue; // its duration needs a fight
    }
    const times = [...new Set(fx.hits.filter((h) => h.effects.some((e) => e.buff === g)).map((h) => h.t))].sort((a, b) => a - b);
    const starts = times.filter((x, i) => i === 0 || x - (times[i - 1] as number) > ms);
    const delayMs = ((t.delay ?? 0) * 1000) / FPS;
    for (const first of starts) {
      const at = first - delayMs - 1000 / FPS;
      const near = (c: ReplayedCast) => c.operator === kit.operator && c.skillId === skill.skillId && c.start <= first && c.start >= first - ms;
      if ([...casts, ...added].some(near)) continue;
      added.push({ operator: kit.operator, key: skill.skillId, group: skill.skillId, skillId: skill.skillId, kind: skill.kind, start: Math.max(0, at), lastHit: Math.max(0, at), keepPrevious: false, landings: [] });
    }
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/**
 * Casts the log shows only by a trigger's hits that need a buff from them: a kit trigger with hits whose condition reads
 * a buff (`buffActive`, or `operatorBuff` of a game buff) that one cast trigger of the team applies, on its owner's casts
 * of one skill. Each logged landing of the trigger's hits with no cast of that skill replayed within the buff's duration
 * before gets one (only for a skill that can run beside its operator's action), INFERRED_LEAD_FRAMES before the event that fired the trigger (the landing less its frame; the log's
 * milliseconds round to either frame). b6aa15281db4: Last
 * Rite's Mirage at 6141 ms (her perfusion's, on a Final Strike) with no battle skill in the log: cast inside her own
 * basic attack, it plays no timeline. Returns the casts with those added.
 */
/** How many frames before the event that fired a trigger an inferred cast comes (castsFromTriggerHits). */
const INFERRED_LEAD_FRAMES = 3;

export function castsFromTriggerHits(data: GameData, fx: LogFixture, kits: readonly OperatorKit[], casts: readonly ReplayedCast[]): ReplayedCast[] {
  data = fixtureData(data, fx);
  const added: ReplayedCast[] = [];
  const reads = (p: unknown, out: { kit?: string; game?: string }[] = []): { kit?: string; game?: string }[] => {
    if (Array.isArray(p)) for (const x of p) reads(x, out);
    else if (p && typeof p === "object") {
      for (const [k, v] of Object.entries(p)) {
        if (k === "buffActive" && typeof v === "string") out.push({ kit: v });
        else if (k === "operatorBuff" && typeof v === "string") out.push({ game: v });
        else reads(v, out);
      }
    }
    return out;
  };
  for (const kit of kits) {
    for (const t of kit.triggers) {
      const hits = allActions(t.do).flatMap((a) => (a.kind === "hits" ? a.hits : []));
      if (!hits.length || !t.if) continue;
      for (const need of reads(t.if)) {
        // The buff and the one cast trigger of the team that applies it.
        const appliers = kits.flatMap((k) => k.triggers.flatMap((x) => allActions(x.do).flatMap((a) => {
          const def = a.kind === "buff" ? k.buffs.find((b) => b.id === a.buff) : undefined;
          const match = def && (need.kit ? k === kit && def.id === need.kit : def.gameBuff === need.game);
          const on = x.on;
          return match && on.event === "cast" && x.by === "self" && on.skills?.length ? [{ k, x, def, skills: on.skills }] : [];
        })));
        const skills = new Set(appliers.flatMap((a) => a.skills));
        if (skills.size !== 1) continue;
        const { k, x, def } = appliers[0] as (typeof appliers)[number];
        const skill = k.skills.find((sk) => sk.skillId === [...skills][0] && !sk.followUpOnly);
        const build = fx.team.find((b) => b.operator === k.operator);
        if (!skill || !build) continue;
        // Only a skill that can run beside its operator's action (KitSkill.beside: switchToBuffConfig, no timeline of its
        // own), the casts a log can lack: elsewhere a trigger landing later than the buff's reading lasts is the reading's
        // limit, not an unlogged cast (b7b3762d5da8: Tangtang's ultimate; a7a7a40c97ed: Arcane's combo; d9e59d0fb737, whose
        // kit leaves Typhoeus's ultimate key off).
        if (!skill.beside) continue;
        let ms: number;
        try {
          const b = applyBuff(data, build, computeStats(data, build), triggerSkillId(k.operator, x), def, 0);
          if (!b || !Number.isFinite(b.expiresAt)) continue;
          ms = (b.expiresAt * 1000) / FPS;
        } catch (e) {
          if (!readingDoesNotApply(e)) throw e;
          continue;
        }
        for (const h of hits) {
          const frame = Math.min(...(h.frames ?? [0]));
          for (const lh of fx.hits.filter((y) => y.operator === kit.operator && h.events.includes(y.event)).sort((a, b) => a.t - b.t)) {
            const at = Math.max(0, lh.t - ((frame + INFERRED_LEAD_FRAMES) * 1000) / FPS);
            const near = (c: ReplayedCast) => c.operator === k.operator && c.skillId === skill.skillId && c.start <= lh.t && c.start >= lh.t - ms;
            if ([...casts, ...added].some(near)) continue;
            added.push({ operator: k.operator, key: skill.skillId, group: skill.skillId, skillId: skill.skillId, kind: skill.kind, start: at, lastHit: at, keepPrevious: false, landings: [] });
          }
        }
      }
    }
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/** How long before a killing status a cast of its operator that could deal it rules the inference out (castsFromKillingStatuses; ms). */
const KILLING_STATUS_CAST_MS = 3000;

/**
 * Casts the log shows only by the physical status that killed the enemy: a logged Lift, Knock Down, Crush or Breach at
 * a kill's ms (the log's last, or a kill gap's start: enginecheck.ts killGaps) whose operator has no cast placed within
 * KILLING_STATUS_CAST_MS before it of a skill that applies it. A status runs its own damage before the skill hit's that
 * applied it (engine assumption status-hit-order `first`), so when the status kills, the skill's hit lands on no one
 * and the log shows the status alone (pending/zmdlogs-c703… 132.58 s: the Endministrator's Crush, 179,843, and her
 * crystals' shatter, no battle-skill hit; 1b17 149.63 s her Crush capped at 42,258 of 187,435; d572 158.90 s Rossi's
 * Lift capped at 12,515 of 13,379, no combo hit; a9d7 275.51 s Fluorite's Lift with Chen's Shatter). Where the status
 * didn't kill, the skill's hit is logged beside it and placed (99fb 59.98 s, Rossi's sequence 2 hit beside its Lift; b657
 * 39.50 s, the hit capped). The cast is the operator's skill whose first hit (no hit of the skill at an earlier frame)
 * applies that status, unconditionally if one does, else the one that does at all; none or several: no cast. It starts
 * that hit's frame before the logged ms (the replay judges whether it can be made then, and its path).
 */
export function castsFromKillingStatuses(data: GameData, fx: LogFixture, kits: readonly OperatorKit[], casts: readonly ReplayedCast[]): ReplayedCast[] {
  data = fixtureData(data, fx);
  const added: ReplayedCast[] = [];
  const last = fx.hits.reduce((m, h) => Math.max(m, h.t), -Infinity);
  const kills = new Set([last, ...killGaps(fx).map((k) => k.from)]);
  const PHYSICAL = new Set(["lift", "knockdown", "crush", "breach"]);
  const applies = (h: KitHit, status: string, unconditional: boolean) => (h.applies ?? []).some((a) => a.kind === "physicalStatus" && (a.status === status || (!unconditional && a.status === "event")) && (!unconditional || a.if === undefined));
  const appliers = (s: OperatorKit["skills"][number], status: string) => s.hits.filter((h) => applies(h, status, false));
  // The frame its first applying hit lands at on each of its paths (none taken, or one of its kit jumps), where no other
  // hit of that path lands sooner; the latest of them (the shortest path), so a cast whose replay takes a longer path
  // lands its status past the logged ms, not before it with a skill hit the log lacks (d572: Rossi's sequence 2 late,
  // its hit at frame 227 past the jump 0 → 212: 15 frames on, against the perfect hit's 29).
  const firstOnPaths = (s: OperatorKit["skills"][number], status: string): { frame: number; unconditional: boolean } | null => {
    const timing = data.skills[s.skillId]?.timing;
    // Its paths and a frame's place on each (the engine's paths.ts skillPaths: skipped inside a taken jump, sooner by
    // each taken jump before it).
    const paths = timing ? skillPaths(timing) : [{ frameOn: (f: number): number | null => f }];
    let best: { frame: number; unconditional: boolean } | null = null;
    for (const p of paths) {
      const onPath = p.frameOn;
      const frames = (h: KitHit) => hitLandingFrames(h).flatMap((f) => (h.launch !== undefined ? [] : [onPath(f)])).filter((f): f is number => f !== null);
      const first = (h: KitHit) => Math.min(...frames(h));
      const own = appliers(s, status).filter((h) => frames(h).length > 0);
      if (!own.length) continue;
      const frame = Math.min(...own.map(first));
      if (s.hits.some((h) => frames(h).length > 0 && first(h) < frame)) continue;
      const hit = own.find((h) => first(h) === frame) as KitHit;
      const unconditional = own.some((h) => first(h) === frame && applies(h, status, true));
      // Inside the cast's own stop the log has it at the stop's end (logcasts.ts ownStopLoggedFrame), on the kit's frames.
      const kitFrame = hitLandingFrames(hit).find((f) => onPath(f) === frame) as number;
      const logged = ownStopLoggedFrame(timing, [hit], kitFrame) - (kitFrame - frame);
      if (!best || logged < best.frame) best = { frame: logged, unconditional };
    }
    return best;
  };
  for (const h of fx.hits) {
    if (!kills.has(h.t)) continue;
    const r = parseReactionEvent(h.event);
    if (!r || !PHYSICAL.has(r.kind)) continue;
    const kit = kits.find((k) => k.operator === h.operator);
    if (!kit) continue;
    const dealers = kit.skills.filter((s) => !s.followUpOnly && s.kind !== null && s.kind !== "basic" && appliers(s, r.kind).length > 0);
    if ([...casts, ...added].some((c) => c.operator === h.operator && c.start <= h.t && c.start >= h.t - KILLING_STATUS_CAST_MS && dealers.some((s) => s.skillId === c.skillId))) continue;
    const firsts = dealers.flatMap((s) => {
      const first = firstOnPaths(s, r.kind);
      return first ? [{ s, ...first }] : [];
    });
    const sure = firsts.filter((x) => x.unconditional);
    const pick = sure.length ? sure : firsts;
    if (pick.length !== 1) continue;
    const { s, frame } = pick[0] as (typeof pick)[number];
    const at = Math.max(0, h.t - (frame * 1000) / FPS);
    added.push({ operator: h.operator, key: s.skillId, group: s.skillId, skillId: s.skillId, kind: s.kind, start: at, lastHit: at, keepPrevious: false, landings: [] });
  }
  return added.length ? withKeptPrevious([...casts, ...added]) : [...casts];
}

/** How far apart two basic casts of one operator may be (ms, the first's last hit to the next's start) to be one run of its attacks. */
const RUN_GAP_MS = 1500;

/** How far (ms) a logged Final Strike may be from the moment a controlled-only trigger's landing says it came (controlSwaps): the log's grain, four frames. */
const TRIGGER_EVIDENCE_MS = (4 * 1000) / FPS;

/**
 * Who the log shows controlled, and the basic casts of the others (`teammate`: teammates attack on their own, slower;
 * the owner, 2026-10-26). Every basic-attack hit with Stagger is controlled-only (a Final Strike's: KitHit
 * poiseControlledOnly), so a logged one with Stagger (LogHit.poise) names the controlled operator then; teammates'
 * Final Strikes deal none (4e5e1390085e: Camille's attack 5 at 14516 ms, Gilberta's attack 4 at 13314 ms, while
 * Rossi's at 8.6, 16.2 and 23.4 s each deal 18). Between two such hits of different operators the swap is at the
 * start of the second one's run of basic casts (RUN_GAP_MS apart) that ends with it. Null when no hit names anyone (the
 * replay then makes each basic cast's operator the controlled one, as before).
 */
export function controlledFromLog(placement: Placement, casts: readonly ReplayedCast[], kits: readonly OperatorKit[] = [], data?: GameData): { readonly first: string; readonly casts: ReplayedCast[] } | null {
  const c = controlSwaps(placement, casts, kits, data);
  if (!c) return null;
  const controlledAt = (t: number) => c.swaps.filter((x) => x.at <= t).at(-1)?.operator ?? c.first;
  return { first: c.first, casts: casts.map((x) => (x.kind === "basic" && x.operator !== controlledAt(x.start) ? { ...x, teammate: true as const } : x)) };
}

/**
 * The evidence of controlledFromLog: the first operator the log shows controlled (and the hit that shows it), and each
 * swap (at the start of the new operator's run of basic casts ending with the hit that shows it). Null when no hit
 * names anyone. Also read by `zmdlogs control` (query.ts controlSpans).
 *
 * A Final Strike that fired a kit trigger only the controlled operator's Final Strike fires (`by: "controlled"`, on a
 * Final Strike hit) shows its operator controlled too, where the log has the trigger's own landing (its trigger group's,
 * under the trigger's own key): the logged Final Strike nearest the landing less its frame and the trigger's delay,
 * within TRIGGER_EVIDENCE_MS. 94e292004a54 logs no Stagger at all (Ruan Yi's guard): its Last Rite Mirage at 24.05 s
 * (`_phantom`, another holder's: frame 9) shows Arcane's attack 5 at 23.73 s controlled, where every operator's own
 * basic attacks (all four attack on their own) had made Si controlled then and the Mirage never fired. Only in a log
 * where no hit with Stagger names anyone: the nearest Final Strike may be a teammate's own (its mask without control),
 * and Arcane's Gloompurger lasers (ultimate_skill_laser, held by stops) land off their firing's frame; read beside the
 * Stagger evidence, they named Kay (2ca3fd1b7041 31.99 s), Ardelia (5082ceaffad1 50.30 s) and Arcane (f4d7fbdda14a
 * 43.18 s) against it, four logs worse (round 31's first measure).
 *
 * A finisher (skillSpecification 8, with `data`) is the controlled operator's too, Staggered or not: of the 99 in the
 * development logs at round 49 none comes within 2 s of another operator's, and the 3 the Stagger evidence calls a
 * teammate's come after its last basic hit with Stagger, inside a Stagger (none shows anyone then). Two of them fired
 * Arcane's controlled-only Cluster Strike (Finisher path, its lasers 0.36–0.42 s after): b6aa15281db4 Si's at 46.63 s
 * and c627 Tangtang's at 61.56 s, where the spans had Xaihi and Arcane controlled and the replay fired none.
 *
 * A cast of a skill that makes its caster the controlled operator (KitSkill.takesControl: Yvonne's and Laevatain's
 * ultimates, the game's "becomes the controlled operator") is evidence too, from its start (ControlEvidence `take`);
 * the swap away from it is at the next evidence's operator's first basic cast after the taker's last one (split:take-control).
 * abfd4b7478ec's Yvonne ultimate at 28.78 s: her enhanced chain to 37.65 s (2_1, 2_2, 3_1, 2_1, 3_2 ×7, the player's
 * held repeats of 5082ceaffad1 where she is shown controlled) had been her teammate's own attacks, Si controlled with
 * no basic attack for 14 s while Xaihi and Fluorite attacked on their own (round 69 D).
 */
export function controlSwaps(placement: Placement, casts: readonly ReplayedCast[], kits: readonly OperatorKit[] = [], data?: GameData): { readonly first: string; readonly firstEvidence: ControlEvidence; readonly swaps: readonly { readonly at: number; readonly operator: string; readonly evidence: ControlEvidence }[] } | null {
  const ofCast = (c: LoggedCast) => casts.find((d) => d.operator === c.operator && d.skillId === c.skillId && Math.abs(d.start - c.start) <= mergeMs(placement, c.skillId));
  const byStagger = [...placement.hits]
    .filter(([h, p]) => h.poise !== undefined && p.cast.kind === "basic" && p.hits.some((k) => k.poise !== undefined && k.poiseControlledOnly))
    .flatMap(([h, p]) => {
      const cast = ofCast(p.cast);
      return cast ? [{ t: h.t, operator: h.operator, cast, event: h.event, by: undefined as string | undefined }] : [];
    });
  // The triggers only the controlled operator's Final Strike fires, by their groups (`trigger:<id>` of their owner).
  const controlledOnly = new Map<string, KitTrigger>(kits.flatMap((k) => k.triggers.filter((t) => t.by === "controlled" && t.on.event === "hit" && (t.on.finalStrike || t.on.decorations?.includes("finalStrike"))).map((t) => [`${k.operator}|trigger:${t.id}`, t] as const)));
  const finalStrikes = [...placement.hits].filter(([, p]) => p.cast.kind === "basic" && p.hits.some((k) => k.finalStrike));
  const byTrigger = byStagger.length > 0 || controlledOnly.size === 0 ? [] : [...placement.hits].flatMap(([h, p]) => {
    const t = controlledOnly.get(`${p.cast.operator}|${p.cast.group}`);
    const hit = p.hits[0];
    if (!t || !hit) return [];
    const fired = h.t - ((Math.min(...(hit.frames ?? [0])) + (t.delay ?? 0)) * 1000) / FPS;
    let best: (typeof finalStrikes)[number] | undefined;
    for (const e of finalStrikes) if (Math.abs(e[0].t - fired) <= TRIGGER_EVIDENCE_MS && (!best || Math.abs(e[0].t - fired) < Math.abs(best[0].t - fired))) best = e;
    const cast = best && ofCast(best[1].cast);
    return best && cast ? [{ t: best[0].t, operator: best[0].operator, cast, event: best[0].event, by: h.event }] : [];
  });
  // Each finisher cast's first logged hit (split:finisher-control).
  const finishers = new Map<LoggedCast, (typeof byStagger)[number]>();
  if (data) {
    for (const [h, p] of placement.hits) {
      if (p.cast.kind !== "basic" || data.skills[p.cast.skillId]?.timing?.specification !== 8) continue;
      const cast = ofCast(p.cast);
      const prev = finishers.get(p.cast);
      if (cast && (!prev || h.t < prev.t)) finishers.set(p.cast, { t: h.t, operator: h.operator, cast, event: h.event, by: undefined });
    }
  }
  const byFinisher = [...finishers.values()].filter((e) => !byStagger.some((s) => s.cast === e.cast));
  const hitShown = [...byStagger, ...byFinisher, ...byTrigger.filter((e) => ![...byStagger, ...byFinisher].some((s) => s.t === e.t && s.operator === e.operator))];
  const first = [...hitShown].sort((a, b) => a.t - b.t)[0];
  if (!first) return null;
  // A cast that takes control (KitSkill.takesControl), from its start (split:take-control).
  const takers = new Set(kits.flatMap((k) => k.skills.filter((s) => s.takesControl).map((s) => `${k.operator}|${s.skillId}`)));
  const takes = casts.filter((c) => takers.has(`${c.operator}|${c.skillId}`)).map((c) => ({ t: c.start, operator: c.operator, cast: c, event: c.key, by: undefined as string | undefined }));
  const shown = [...hitShown, ...takes].sort((a, b) => a.t - b.t);
  const evidence = (e: (typeof shown)[number]): ControlEvidence => ({ t: e.t, event: e.event, ...(e.by ? { by: e.by } : {}), ...(byFinisher.includes(e) ? { finisher: true as const } : {}), ...(takes.includes(e) ? { take: true as const } : {}) });
  const swaps: { at: number; operator: string; evidence: ControlEvidence }[] = [];
  let current = first.operator;
  let prev: (typeof shown)[number] | undefined;
  for (const e of shown) {
    if (e.operator !== current) {
      let at: number;
      if (takes.includes(e)) at = e.t;
      else if (prev && takes.includes(prev)) {
        // Away from a taker: the next shown operator's first basic cast after the taker's last one.
        const taker = prev.operator;
        const takeT = prev.t;
        const last = casts.filter((c) => c.operator === taker && c.kind === "basic" && c.start >= takeT && c.start <= e.cast.start).reduce((a, c) => Math.max(a, c.start), takeT);
        at = casts.filter((c) => c.operator === e.operator && c.kind === "basic" && c.start > last && c.start <= e.cast.start).reduce((a, c) => Math.min(a, c.start), e.cast.start);
      } else {
        const from = prev?.t ?? -Infinity;
        const own = casts.filter((c) => c.operator === e.operator && c.kind === "basic" && c.start > from && c.start <= e.cast.start).sort((a, b) => b.start - a.start);
        let start = e.cast;
        for (const c of own) if (c !== start && start.start - c.lastHit <= RUN_GAP_MS) start = c;
        at = start.start;
      }
      swaps.push({ at, operator: e.operator, evidence: evidence(e) });
      current = e.operator;
    }
    prev = e;
  }
  return { first: first.operator, firstEvidence: evidence(first), swaps };
}

/** The logged hit that shows an operator controlled (controlSwaps): a basic hit with Stagger, or a Final Strike whose controlled-only trigger's landing the log has (`by`: that landing's key). */
export interface ControlEvidence {
  readonly t: number;
  readonly event: string;
  readonly by?: string;
  /** A finisher's hit (controlSwaps: only the controlled operator's), Staggered or not. */
  readonly finisher?: true;
  /** A cast that makes its caster the controlled operator (KitSkill.takesControl): its start, `event` its key. */
  readonly take?: true;
}

/** What the replay made of one of the log's cast events (loggedCastFates; `zmdlogs replay`'s EVENT lines). */
export interface LoggedCastFate {
  readonly t: number;
  readonly operator: string;
  readonly skill: string;
  /**
   * "placed": a placed cast's own event (`cast`: its start and the world time between, ms); "tick": a tick of a buff
   * (KitBuff.ticksLoggedAs) or "press" / "cast": added as a cast of its own (a slot press when the skill's hits show
   * elsewhere); "follow-up": a follow-up-only skill, left to the engine; "move": the log's record of a kit's move at a
   * target's death (targets.ts moveEvent: Camille's Vesperwings), no press, its trigger `move`; "entity": an ability
   * entity's start logged under its source skill at its first landing (entityevents.ts entityEvent), no press, or
   * (with `swap`) a slot swapped back at a cast trigger's frame (KitTrigger.loggedCastEvent); "unknown": no kit skill
   * of that id. LOGGED_CAST_FATE_RULES names the rule behind each.
   */
  readonly fate: "placed" | "tick" | "press" | "cast" | "follow-up" | "move" | "entity" | "unknown";
  /** "move": the targetDeath trigger whose landing the event is at. */
  readonly move?: string;
  /** "entity" as a swap back: the kit trigger whose KitTrigger.loggedCastEvent names the event's skill (Mimino's Defender set-off). */
  readonly swap?: string;
  /** The kit skill an event naming its slot was read as (logcasts.ts kitSkillOfEvent by slot: Typhoeus's `normal_skill`). */
  readonly as?: string;
  readonly cast?: { readonly start: number; readonly world: number };
  /** "placed" as a cast of another skill of its kind, the variant the kit casts in its place (variantCastOf). */
  readonly variant?: string;
  readonly buff?: string;
}

/**
 * Each of the log's cast events with what the replay's cast assembly made of it (withLoggedCasts' choice, the same
 * matcher): a placed cast's own, a buff's tick, a press or cast of its own, or nothing. Round 5: Arcane's INT lasers'
 * events were silently taken as her combo's (2.4 s of world time away), found only with a debug print.
 */
/**
 * The rule that decides each fate of a logged cast event (`zmdlogs casts --fates`; the batch-6-mimino report point 4:
 * the kinds of cast events that aren't presses were each handled where found, and finding where took 1.5 h).
 * docs/design/data.md "Cast events that aren't presses" lists them with an example log each.
 */
export const LOGGED_CAST_FATE_RULES: Readonly<Record<LoggedCastFate["fate"] | "swap", string>> = {
  placed: "a placed cast's own event (castassembly.ts loggedCastMatcher; a variant: variantCastOf)",
  tick: "a tick of a kit buff (KitBuff.ticksLoggedAs): the replay makes the cast only when the buff is off",
  press: "a press of its own (withLoggedCasts: the skill's hits show elsewhere)",
  cast: "a cast of its own (withLoggedCasts: no hit of the skill in the log)",
  "follow-up": "a follow-up-only skill (KitSkill.followUpOnly): left to the engine",
  move: "a kit's move at a target's death (targets.ts moveEvent): no press",
  entity: "an ability entity's start at its first landing (entityevents.ts entityEvent): no press",
  swap: "a slot swapped back at a cast trigger's frame (KitTrigger.loggedCastEvent, entityevents.ts entityEventKind): no press",
  unknown: "no kit skill of that id (logcasts.ts kitSkillOfEvent): ignored",
};

export function loggedCastFates(data: GameData, fx: LogFixture, placement: Placement = placeHits(data, fx)): LoggedCastFate[] {
  data = fixtureData(data, fx);
  const kits = fx.team.flatMap((b) => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  const followUps = new Set(kits.flatMap((k) => k.skills.filter((x) => x.followUpOnly).map((x) => `${k.operator}|${x.skillId}`)));
  const placed = replayedCasts(placement, fx).filter((c) => !followUps.has(`${c.operator}|${c.skillId}`));
  const stops = castTimeStops(data, placement.casts, castFrames(placement));
  const near = loggedCastMatcher(kits, stops);
  const moves = deathMoves(fx, kits);
  return (fx.casts ?? []).map((event): LoggedCastFate => {
    // As the cast assembly reads it (withLoggedCasts): an event naming its slot is the slot's skill.
    const lc = asKitEvent(kits, event);
    const base = { t: event.t, operator: event.operator, skill: event.skill, ...(lc.skill !== event.skill ? { as: lc.skill } : {}) };
    const kit = kits.find((k) => k.operator === lc.operator);
    const skill = kit?.skills.find((x) => x.skillId === lc.skill);
    if (!skill) return { ...base, fate: "unknown" };
    if (skill.followUpOnly) return { ...base, fate: "follow-up" };
    const move = moveEvent(moves, lc);
    if (move) return { ...base, fate: "move", move: move.trigger };
    const c = placed.find((x) => near(x, lc, lc.skill));
    if (c) return { ...base, fate: "placed", cast: { start: c.start, world: Math.max(0, worldMs(Math.min(c.start, lc.t), Math.max(c.start, lc.t), stops)) } };
    const tick = kit?.buffs.find((d) => d.ticksLoggedAs === lc.skill);
    if (tick) return { ...base, fate: "tick", buff: tick.id };
    const entity = entityEventKind(data, fx, lc);
    if (entity) return { ...base, fate: "entity", ...(entity.kind === "swap" ? { swap: entity.trigger } : {}) };
    const shownElsewhere = skill.hits.some((h) => h.events.some((e) => fx.hits.some((x) => x.operator === lc.operator && x.event === e)));
    const variant = shownElsewhere ? undefined : variantCastOf(placed, fx, kit, skill, lc, near, data);
    if (variant) return { ...base, fate: "placed", cast: { start: variant.start, world: Math.max(0, worldMs(Math.min(variant.start, lc.t), Math.max(variant.start, lc.t), stops)) }, variant: variant.skillId };
    return { ...base, fate: shownElsewhere ? "press" : "cast" };
  });
}

/**
 * The time stops of casts the replay makes (a slot press only when made as a variant, `as`), each with whether the
 * placement has the cast from its hits (`placed`: false for one from its cast event or inferred, such as an ultimate
 * placed at its logged stop's end: db8711232de9's Laevatain at 16.60 s, which castTimeStops of the placed casts lacks).
 */
export function replayedCastStops(data: GameData, casts: readonly ReplayedCast[]): (TimeStop & { readonly placed: boolean })[] {
  return withResets(
    casts.flatMap((c) => {
      if (c.slot && c.as === undefined) return [];
      const skillId = c.as ?? c.skillId;
      // The kit frames of its landings (their hit and nth), which show the path it took (skillStops).
      const hits = data.kits.operators[c.operator]?.skills.find((s) => s.skillId === skillId)?.hits ?? [];
      const landed = c.landings.flatMap((l) => {
        const f = hits.find((h) => h.id === l.hitId)?.frames?.[l.nth];
        return f === undefined ? [] : [f];
      });
      const { stops, resets } = skillStops(data, skillId, Math.round((c.start * FPS) / 1000), { operator: c.operator, skillId, kind: c.kind }, landed);
      return [{ stops: stops.map((s) => ({ ...s, placed: c.landings.length > 0 && !c.listed })), resets }];
    }),
  );
}

/** A time stop of a cast the replay makes, and whether the placement has that cast from its hits. */
export interface ReplayTimeStop extends TimeStop {
  /** False for a cast the replay makes without placed hits: from a cast event (an ultimate at its stop: withLoggedCasts), or inferred. */
  readonly placed: boolean;
  /** A hitless cast event of a skill a kit buff of its operator ticks as (KitBuff.ticksLoggedAs), listed without a replay to say whether it was made (replayStops). */
  readonly tickRead?: true;
}

/** The skills a kit buff of their operator ticks as (KitBuff.ticksLoggedAs), as `operator|skillId`. */
export function tickSkills(kits: readonly OperatorKit[]): Set<string> {
  return new Set(kits.flatMap((k) => k.buffs.flatMap((d) => (d.ticksLoggedAs !== undefined ? [`${k.operator}|${d.ticksLoggedAs}`] : []))));
}

/** A cast's key for "the replay made it": its operator, skill and start (a made-cast record's `c` / `cast`). */
export const madeKey = (c: Pick<ReplayedCast, "operator" | "skillId" | "start">) => `${c.operator}|${c.skillId}|${c.start}`;

/**
 * The replay's stops: the one list of them, which the hidden-hold placement (buffreplay.ts replayKitBuffs) and the
 * world-time views (query.ts replayTimeStops) both read (bursts-and-cooldowns report point 1: the views counted a
 * hitless event the replay read as a buff's tick, Zhuang Fangyi's Empyrean end in 4d60e7fe92c2 at 106.47 s, as a
 * 78-frame stop the placement left out, and a ruling-out rested on the 2.6 s). With `made` (the casts a replay made:
 * BuffReplay.made, a run's made), a hitless cast of a skill a kit buff ticks as (KitBuff.ticksLoggedAs) that the replay
 * didn't make is that buff's tick, never a stop: it is left out before the resets cut the list, and `ticks` names it.
 * Without, it stays, its stops marked `tickRead` (a view without the replay says so).
 */
export function replayStops(data: GameData, kits: readonly OperatorKit[], casts: readonly ReplayedCast[], made?: readonly Pick<ReplayedCast, "operator" | "skillId" | "start">[]): { readonly stops: ReplayTimeStop[]; readonly ticks: readonly ReplayedCast[] } {
  const ticksAs = tickSkills(kits);
  if (!made) return { stops: replayedCastStops(data, casts).map((st) => (!st.placed && ticksAs.has(`${st.operator}|${st.skillId}`) ? { ...st, tickRead: true as const } : st)), ticks: [] };
  const done = new Set(made.map(madeKey));
  const ticked = (c: ReplayedCast) => c.landings.length === 0 && ticksAs.has(`${c.operator}|${c.skillId}`) && !done.has(madeKey(c));
  return { stops: replayedCastStops(data, casts.filter((c) => !ticked(c))), ticks: casts.filter(ticked) };
}

/**
 * The casts the replay makes, before control and the casts that hit nothing: the placed casts (not follow-up-only
 * skills), the log's hitless cast events it lacks (withLoggedCasts), and the casts inferred from buff lanes, trigger
 * hits, buff ends and exits (castsFromBuffLanes, castsFromTriggerHits, castsFromBuffEnds, exitPresses), and the presses
 * that pull a buff (pullingPresses).
 */
export function assembleCasts(data: GameData, logged: LogFixture, placement: Placement, kits: readonly OperatorKit[], assume: Readonly<Record<string, string>> = {}): ReplayedCast[] {
  data = fixtureData(data, logged);
  if (kits.length === 0) return [];
  // The log's record of a kit's move at a target's death (targets.ts moveEvent: Camille's normal_skill event at her
  // Vesperwings' landing on the next slug) is no press: left out of every pass; the replay lands the move itself
  // (replayrun.ts, a death step at each logged move).
  const moves = deathMoves(logged, kits);
  const fx: LogFixture = moves.length ? { ...logged, casts: (logged.casts ?? []).filter((lc) => !moveEvent(moves, lc)) } : logged;
  const followUps = new Set(kits.flatMap((k) => k.skills.filter((s) => s.followUpOnly).map((s) => `${k.operator}|${s.skillId}`)));
  // Engine assumption listed-casts: with `inferred`, the casts the log shows only by a buff one of their hits alone gives.
  const listedCasts = readingOf(assume, "listed-casts") === "inferred";
  const paths = valuePaths(data, kits, fx, listedPaths(data, kits, fx, castsBeforeLogByNeeds(kits, fx, castsBeforeLog(kits, fx, placement, silentExits(kits, fx, exitPresses(kits, fx, pullingPresses(kits, placement, castsFromBuffEnds(kits, placement, castsFromKillingStatuses(data, fx, kits, castsFromTriggerHits(data, fx, kits, castsFromBuffLanes(data, fx, kits, withLoggedCasts(replayedCasts(placement, fx).filter((c) => !followUps.has(`${c.operator}|${c.skillId}`)), fx, kits, data, castTimeStops(data, placement.casts, castFrames(placement))))))))))))));
  return listedCasts ? castsFromSpBuffs(kits, fx, castsFromHitBuffs(kits, fx, paths)) : paths;
}

/** The buffs a cast of the skill gives by itself, not by its hits (a trigger on this skill's cast alone), and how many frames after its start. */
export function castBuffs(kit: OperatorKit, skillId: string): { readonly buff: string; readonly frame: number }[] {
  return kit.triggers
    .filter((t) => t.on.event === "cast" && t.by === "self" && t.on.skills?.length === 1 && t.on.skills[0] === skillId)
    .flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "buff" ? [{ buff: a.buff, frame: t.delay ?? 0 }] : [])));
}

/**
 * Casts made before the log began: a buff a cast opens (a trigger on the cast's skill, `delay` frames on, with a `buff`
 * action) whose ticks the log shows by their hits (KitBuff.ticksShownByHits), its first shown tick before any cast of
 * that skill with landings could have opened it. The skill was cast before the log: at the earliest listing of a game
 * buff its hits, or a trigger on its cast, apply (its `since`, less that hit's frame or the trigger's delay: Liino's
 * stance ATK, her frame 15 since round 128) when the log lists one from before its start, else at the
 * first shown tick less the trigger's delay (and an interval more without KitBuff.tickOnApply); no later than its last
 * hit's frame before the log (the log has none of them). Not where a cast of the skill (its hits placed, or a logged
 * cast event that isn't the tick's own, at its first hit's ms) could have opened it (c6d80590f5ea: Liino's battle skill
 * logged at 2020 ms, its stance ATK listed from 2497 ms, its projectiles hitting nothing). Liino's Vocalist Stance: 4d60e7fe92c2 lists her stance ATK
 * since -811 ms and its first volley lands at 1354 ms, 791020039384 since -576 ms (1898 ms), 1d9198480e75 lists none
 * of her buffs (1990 ms); the replay made the stance at the volley's cast event instead (the volley's own: an event at
 * its first hit's ms), so its first volley landed nowhere and the stance's projectiles and volley came as its own.
 */
export function castsBeforeLog(kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "provenance">, placement: Placement, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const added: ReplayedCast[] = [];
  for (const kit of kits) {
    for (const def of kit.buffs) {
      if (!def.ticksShownByHits || def.every === undefined) continue;
      const opener = kit.triggers.find((t) => t.on.event === "cast" && t.by === "self" && t.on.skills?.length === 1 && allActions(t.do).some((a) => a.kind === "buff" && a.buff === def.id));
      const ticks = kit.triggers.filter((t) => t.on.event === "buffTick" && "buff" in t.on && t.on.buff === def.id);
      const skillId = opener && "skills" in opener.on ? opener.on.skills?.[0] : undefined;
      const skill = kit.skills.find((x) => x.skillId === skillId);
      if (!opener || !skill || ticks.length === 0) continue;
      // The buffs its hits or its cast give, listed from before the log (`since` < 0): the earliest, less the frame. Not
      // an ultimate's cast, whose bar is filled in the fight: Liino's gives the ATK her stance is listed by, too.
      const givers = [
        ...skill.hits.flatMap((h) => (h.buffs ?? []).map((b) => ({ buff: b.buff, frame: Math.min(...(loggedFrames(h) ?? [0])) }))),
        ...(skill.kind === "ultimate" ? [] : castBuffs(kit, skill.skillId)),
      ];
      const fromListing = givers.flatMap(({ buff, frame }) => {
        const d = kit.buffs.find((x) => x.id === buff);
        const names = new Set(d ? loggedNames(fx, d) : []);
        return fx.hits.flatMap((x) => x.effects.flatMap((e) => (names.has(e.buff) && e.since !== undefined && e.since < 0 ? [e.since - (frame * 1000) / FPS] : [])));
      });
      const lastHit = Math.max(0, ...skill.hits.flatMap((h) => loggedFrames(h) ?? []));
      const before = -((lastHit + 1) * 1000) / FPS;
      let start: number;
      if (fromListing.length) {
        // Not when a cast with hits in the log made it (9090afbacec9: Liino's projectiles at 275 ms, her stance ATK listed
        // since -185 ms).
        start = Math.min(...fromListing, before);
        if (casts.some((c) => c.operator === kit.operator && c.skillId === skill.skillId && c.landings.length > 0 && c.start <= start + LOGGED_CAST_MS)) continue;
      } else {
        const delayOf = (c: LoggedCast) => ((ticks.find((t) => c.group === `trigger:${t.id}`)?.delay ?? 0) * 1000) / FPS;
        const first = placement.casts.filter((c) => c.operator === kit.operator && ticks.some((t) => c.group === `trigger:${t.id}`)).sort((x, y) => x.start - y.start)[0];
        if (first === undefined || (!def.tickOnApply && typeof def.every !== "number")) continue;
        const shown = first.start - delayOf(first);
        // The tick's own landing: a cast event at its first logged hit's ms is the tick's (Liino's volley), not a cast.
        const landsAt = Math.min(...[...placement.hits].filter(([, p]) => p.cast === first).map(([h]) => h.t));
        const delayMs = ((opener.delay ?? 0) * 1000) / FPS;
        // Any cast of the skill that could have opened it (a logged event or placed hits) up to its first shown tick.
        if (casts.some((c) => c.operator === kit.operator && c.skillId === skill.skillId && c.start <= shown - delayMs + LOGGED_CAST_MS && Math.abs(c.start - landsAt) > 1000 / FPS)) continue;
        start = Math.min(shown - delayMs - (def.tickOnApply ? 0 : (def.every as number) * 1000), before);
      }
      added.push({ operator: kit.operator, key: skill.skillId, group: skill.skillId, skillId: skill.skillId, kind: skill.kind, start: Math.round(start), lastHit: Math.round(start), keepPrevious: false, landings: [], beforeLog: true });
    }
  }
  return added.length ? [...added, ...casts] : [...casts];
}

/**
 * Casts made before the log began that a listed buff shows by the buff it needs: a kit buff the log lists from its
 * owner, which only the owner's triggers needing another of its kit buffs (`buffActive`) apply, that one applied by one
 * cast trigger on one skill, listed before any cast of that skill the replay has (placed, or a logged cast event). The
 * skill was cast before the log (a logged fight records every cast event of its own: Xaihi's battle skill is a hitless
 * event): its timeline run before the log so the needed buff is up at the log's start (the cast trigger's delay and a
 * frame before 0), as castsBeforeLog's. e30ba5d3b63a: Xaihi's Auxiliary Crystal Amp listed on Arcane from 4.12 s (her
 * Final Strike at 3.91 s) and on Typhoeus from 11.25 s, Xaihi's combo (the crystal used up) at 10.58 s, her battle
 * skill's first cast event at 14.96 s; bb809d7281ec and c6274a5b458b log the battle skill before their first Amp.
 */
export function castsBeforeLogByNeeds(kits: readonly OperatorKit[], fx: Pick<LogFixture, "hits" | "provenance">, casts: readonly ReplayedCast[]): ReplayedCast[] {
  const added: ReplayedCast[] = [];
  const needsOf = (p: unknown, out: string[] = []): string[] => {
    if (Array.isArray(p)) for (const x of p) needsOf(x, out);
    else if (p && typeof p === "object") for (const [k, v] of Object.entries(p)) if (k === "buffActive" && typeof v === "string") out.push(v); else needsOf(v, out);
    return out;
  };
  for (const kit of kits) {
    for (const def of kit.buffs) {
      if (!def.gameBuff) continue;
      const appliers = kit.triggers.filter((t) => allActions(t.do).some((a) => a.kind === "buff" && a.buff === def.id));
      if (!appliers.length || appliers.some((t) => t.on.event === "cast")) continue;
      // The kit buff every applier needs.
      const needs = [...new Set(needsOf(appliers[0]?.if))].filter((n) => n !== def.id && appliers.every((t) => needsOf(t.if).includes(n)));
      for (const need of needs) {
        const openers = kit.triggers.filter((t) => t.on.event === "cast" && t.by === "self" && allActions(t.do).some((a) => a.kind === "buff" && a.buff === need));
        const skills = [...new Set(openers.flatMap((t) => (t.on.event === "cast" ? (t.on.skills ?? []) : [])))];
        if (openers.length !== 1 || skills.length !== 1) continue;
        const opener = openers[0] as KitTrigger;
        const skill = kit.skills.find((s) => s.skillId === skills[0] && !s.followUpOnly);
        if (!skill) continue;
        // Listed under names no other kit buff of the owner's has (Arcane's Susceptibilities share
        // buff_common_affixes_vulnerable_*: a listing is no one buff's).
        const names = new Set(loggedNames(fx, def));
        if (kit.buffs.some((o) => o !== def && loggedNames(fx, o).some((n) => names.has(n)))) continue;
        const listed = fx.hits.flatMap((h) => h.effects.filter((e) => names.has(e.buff) && e.source === kit.operator).map((e) => e.since ?? h.t));
        if (!listed.length) continue;
        const first = Math.min(...listed);
        if ([...casts, ...added].some((c) => c.operator === kit.operator && c.skillId === skill.skillId && c.start <= first)) continue;
        const start = -(((opener.delay ?? 0) + 1) * 1000) / FPS;
        added.push({ operator: kit.operator, key: skill.skillId, group: skill.skillId, skillId: skill.skillId, kind: skill.kind, start: Math.round(start), lastHit: Math.round(start), keepPrevious: false, landings: [], beforeLog: true });
      }
    }
  }
  return added.length ? [...added, ...casts] : [...casts];
}

/** How close (ms) to a cast's batched landings' ms (LoggedCast.beforeStop) a logged hit of it is one of them. */
const BATCHED_MS = 50;

/**
 * Where a logged hit landed when the log batched it with an operator's cast's landings at another cast's stop's end
 * (LoggedCast.beforeStop): at that cast's first landing (what the hit set off, its reaction or a trigger's hit, landed
 * with it), else null.
 */
export function batchedFrame(casts: readonly ReplayedCast[], h: Pick<LogHit, "t" | "operator">): number | null {
  const c = casts.find((x) => x.operator === h.operator && x.beforeStop !== undefined && Math.abs(h.t - x.beforeStop) <= BATCHED_MS && x.landings.length > 0);
  return c ? Math.min(...c.landings.map((l) => l.frame)) : null;
}

/**
 * The game's order of the Stagger events the log stamps with one ms: each hit with Stagger at a ms several casts' events
 * share, by its event's place among them (0 first). The log flushes its hits in steps of about 100 ms and at a stop's
 * end (docs/design/data.md "What the log records"), so a ms can hold hits up to three frames apart, in no order; the
 * Stagger bar each event leaves (LogHit.poise.bar, the bar before it less its dealt) falls from one to the next in the
 * order they came. Events whose bars don't tell them apart (the same bar; several leaving it at 0, a break) share a
 * place. Over the development logs' 60 such pairs of two operators' events, the bars follow neither the operators' IDs
 * (wrong in 32) nor the team's order (21) nor the casts' starts (15 of the 44 whose casts the replay made): the game's
 * time order inside the batch, which the log keeps only in the bars (scripts/probes/physical/batch-rules.ts).
 * c4f307cd039a at 7049 ms: Estella's combo (274 → 264, the Shatter credited to it), her ultimate (254 → 234), then
 * Chen Qianyu's combo and its Lifts (234 → 224); the replay had landed Chen's first by ID, shattered with it and taken
 * her combo as its not-Solidified variant, a Vulnerable stack short at Pogranichnik's Breach at 13.07 s
 * (scripts/probes/physical/breach-path.ts: the only Breach whose stacks the next combo's path contradicted).
 */
/**
 * The logged hits a logged Stagger (LogHit.poise) may stand for: its operator's hits logged at its ms that list the
 * same Stagger (dealt and bar), itself among them, in the log's order (round 31, the round-32-kay report point 3: a
 * placement rule read a hit's logged poise as that hit's own and broke 9a80, where at 34.94 s Si's combo's final and
 * the next combo's first slash both list dealt 10, bar 20.17 → 10.17, while the kit gives the Stagger to the final
 * only). The log lists a ms batch's Stagger on its hits, not only on the hit that dealt it: a rule reading LogHit.poise
 * reads it as the batch's, and only a batch of one is the hit's own. `zmdlogs casts` marks a HIT whose batch has more.
 */
export function loggedPoiseBatch(hits: readonly LogHit[], h: LogHit): LogHit[] {
  const p = h.poise;
  if (!p) return [h];
  return hits.filter((x) => x === h || (x.t === h.t && x.operator === h.operator && x.poise?.dealt === p.dealt && x.poise.bar === p.bar));
}

export function batchOrder(hits: readonly LogHit[]): Map<LogHit, number> {
  const byMs = new Map<number, LogHit[]>();
  for (const h of hits) if (h.poise) byMs.set(h.t, [...(byMs.get(h.t) ?? []), h]);
  const out = new Map<LogHit, number>();
  for (const batch of byMs.values()) {
    if (new Set(batch.map((h) => h.poise?.origin ?? "")).size < 2) continue;
    // An event's place: its bar's (several at 0 one place, after every bar above 0).
    const bars = [...new Set(batch.map((h) => h.poise?.bar as number))].sort((a, b) => b - a);
    if (bars.length < 2) continue;
    for (const h of batch) out.set(h, bars.indexOf(h.poise?.bar as number));
  }
  return out;
}

/**
 * The logged casts (distinctCasts) as the replay casts them, in time order,
 * each with its logged landings: the timeline lands the cast's hits the log
 * shows at their logged frames (the log's time has other casts' time stops
 * and hit-stop in it), the others at their kit frames. `unpinned`, when given, gets why a placed hit has no pinned
 * landing (by its ref), for BuffReplay.droppedLanding.
 */
export function replayedCasts(placement: Placement, fx?: Pick<LogFixture, "hits">, unpinned?: Map<string, string>): ReplayedCast[] {
  const casts = distinctCasts(placement);
  // A landing's reference: its logged hit's index in the fixture (replayCast `ref`: its LandedHit carries it).
  const hitIndex = new Map((fx?.hits ?? [...placement.hits.keys()]).map((h, i) => [h, i]));
  // Its own cast, else the one it merged into (distinctCasts: the same skill placed from another key, within mergeMs).
  const ofCast = (c: LoggedCast): LoggedCast | undefined => (casts.includes(c) ? c : casts.find((d) => d.operator === c.operator && d.skillId === c.skillId && Math.abs(d.start - c.start) <= mergeMs(placement, c.skillId)));
  const last = new Map<LoggedCast, number>();
  const landings = new Map<LoggedCast, { hitId: string; nth: number; frame: number; ref: string; ms: number; order?: number }[]>();
  const used = new Map<string, Set<number>>();
  // Pinned landings due in one frame land in the log's order (schedule.ts dueBefore): a batched ms's by its bars.
  const order = fx ? batchOrder(fx.hits) : new Map<LogHit, number>();
  for (const [h, p] of [...placement.hits].sort((a, b) => a[0].t - b[0].t)) {
    const d = ofCast(p.cast);
    if (!d) {
      // A trigger group's "cast" (logcasts.ts groupsOf `trigger:<id>`) is placed for the trigger's own pairing and never
      // cast (round 20, the Vesperwings report point 2: its NOLAND line read like a placement error).
      const trigger = p.cast.group.startsWith("trigger:");
      unpinned?.set(String(hitIndex.get(h)), trigger ? `a trigger's landing (${p.cast.group}): the replay lands it from the trigger's event and matches it by time, never pinned from a placed cast` : `no pinned landing: its placed cast (${p.cast.skillId} from ${(p.cast.start / 1000).toFixed(2)} s) isn't one the replay casts (distinctCasts)`);
      continue;
    }
    // A delayed hit's damage (KitHit.enemyDelay) lands whatever comes after its cast: it doesn't show the cast going on.
    if (!p.hits.every((k) => k.enemyDelay !== undefined)) last.set(d, Math.max(last.get(d) ?? -Infinity, h.t));
    if (p.frame === undefined || p.cast.skillId !== d.skillId) continue;
    for (const k of p.hits) {
      const frames = loggedFrames(k) ?? [];
      // The n-th landing of the kit hit at the slot's frame not taken yet (several landings may share a frame).
      const key = `${d.operator}|${d.start}|${k.id}`;
      const taken = used.get(key) ?? new Set<number>();
      // Another variant's hit at its own frame for the slot's turn (Slot.at: Zhuang Fangyi's strike_8 against strike_9's slots).
      const frame = p.at?.get(k) ?? p.frame;
      const nth = frames.findIndex((f, i) => f === frame && !taken.has(i));
      if (nth < 0) {
        unpinned?.set(String(hitIndex.get(h)), `no pinned landing: its slot's frame ${frame} is no landing of ${k.id} left (its frames ${frames.join(",") || "none"}${taken.size ? `, ${taken.size} taken by earlier hits of the cast` : ""})`);
        continue;
      }
      taken.add(nth);
      used.set(key, taken);
      // Batched at another cast's stop's end, it landed at its kit frame before the stop (LoggedCast.beforeStop).
      const at = d.beforeStop !== undefined && Math.abs(h.t - d.beforeStop) <= BATCHED_MS ? frameOf(d.start) + p.frame : frameOf(h.t);
      const place = order.get(h);
      landings.set(d, [...(landings.get(d) ?? []), { hitId: k.id, nth, frame: at, ref: String(hitIndex.get(h)), ms: h.t, ...(place !== undefined ? { order: place } : {}) }]);
    }
  }
  const out: ReplayedCast[] = [];
  const previous = new Map<string, ReplayedCast>();
  // In the placement's order (not re-sorted: five development logs' casts aren't in start order here), by the one rule.
  for (const c of casts) {
    const prev = previous.get(c.operator);
    const r = keptPrevious({ ...c, lastHit: last.get(c) ?? c.start, keepPrevious: false, landings: landings.get(c) ?? [] }, prev);
    if (isPreviousCast(r, prev)) previous.set(c.operator, r);
    out.push(r);
  }
  return out;
}
