// A follower's projectiles: how often a projectile its operator launches off the field reaches the enemy, by where the
// controlled operator keeps her (engine assumption follower-reach; KitHit.followsControlled; docs/design/assumptions.md).

import type { Modifier } from "../effects.ts";
import type { FollowerShares, GameData, KitHit } from "../model.ts";
import { engineReading } from "../assumptions.ts";
import type { TimelineContext } from "./state.ts";

/**
 * A ranged basic attack whose own castDistance (m) is above this is `far`: Typhoeus's 15, and unmeasured Wulfgard's and
 * Xaihi's 12 (Arcane's, Zhuang Fangyi's and Perlica's leave theirs to the game; Yvonne's and Fluorite's are 10).
 */
export const FAR_CAST_DISTANCE = 10;

/** An operator's reach class (FollowerShares' keys): its basic attack 1's SkillTiming.reach; null when the data has none. */
export function reachClass(data: GameData, operator: string): Exclude<keyof FollowerShares, "close"> | null {
  const r = data.skills[`${operator}_attack1`]?.timing?.reach;
  if (!r) return null;
  return !r.ranged ? "melee" : (r.distance ?? 0) > FAR_CAST_DISTANCE ? "far" : "ranged";
}

/**
 * The share of a follower's projectile's landing that reaches the enemy (KitHit.followsControlled), under engine
 * assumption follower-reach: `logged` the kit's share for the reach class of the operator controlled at the landing,
 * `close` its close-play share, `full` 1; TimelineOptions.reachShare, when set, in place of any. 1 for any other hit,
 * for a landing of the controlled operator's own (she aims it herself) and in a replayed fight (a logged landing
 * landed; the log check counts the log's).
 */
export function followerShare(ctx: TimelineContext, kitHit: KitHit, operator: string, controlled: string): number {
  const shares = kitHit.followsControlled;
  if (!shares || ctx.replayed || operator === controlled) return 1;
  const given = ctx.scenario.options.reachShare;
  if (given !== undefined) return given;
  const reading = engineReading(ctx.scenario, "follower-reach");
  if (reading === "full") return 1;
  if (reading === "close") return shares.close;
  const cls = reachClass(ctx.data, controlled);
  return cls ? shares[cls] : shares.ranged;
}

/** followerShare as a landing's modifier (none at 1): its damage × the share, its other effects whole. */
export function followerModifiers(ctx: TimelineContext, kitHit: KitHit, operator: string, controlled: string): readonly Modifier[] {
  const share = followerShare(ctx, kitHit, operator, controlled);
  return share === 1 ? [] : [{ zone: "multiplicative", value: share - 1, source: `a follower's projectile (KitHit.followsControlled): ${share} of its landings reach the enemy (engine assumption follower-reach)` }];
}
