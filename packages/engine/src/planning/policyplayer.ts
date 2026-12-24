// The rule driver's player model (docs/design/rules.md "The player model"; the owner, 2026-12-19: "it should simulate
// the random variations from a casual player in reaction times and in how long it takes to notice the condition is
// fulfilled"). A player profile gives, per class of cue (what the player must notice: a combo icon lighting up, the SP
// gauge, an ultimate's icon, a corner bar, the enemy's Stagger bar, the enemy's status icons, a buff or count kept in
// mind, a timer), the delay from a thing coming true to the player having noticed it (noticing.ts): a lognormal body
// (median, sigma) and a share missed at first, whose delay is a slower lognormal (the heavy tail). A timer (`since`) is
// also misjudged both ways: the player's "7 s" is 7 s × (1 + timerError × z), z standard normal (clipped at
// ±TIMER_CLIP), drawn per wait.
//
// Without a profile (PolicyOptions.player absent) every class has the same uniform delay (0.3 s ± 50% by default) and a
// wait is counted exactly: the player named `tight` in the CLI, every example's and test's numbers. The delays come from
// uniform draws (policy.ts policyDelay: common random numbers) through each class's quantile function, which is monotone
// in the draw, so two runs that differ a little still draw delays that line up.

import { EngineError, FPS } from "../core.ts";
import type { Reactions } from "./noticing.ts";
import type { PolicyCue } from "./policy.ts";

/**
 * What a cue makes the player notice (the owner's description of the HUD, 2026-12-19, in docs/design/rules.md "The
 * player model"): `icon` a combo icon lighting up where the player looks; `ultimate` an ultimate's icon lighting up;
 * `gauge` the SP gauge just below it, the HUD's own stacks (Typhoeus's arrows) and a buff the rules may read
 * (visibleBuffs: each has a sign besides its small buff icon, which the player can't read: a skill button that changes,
 * Si's Initial Stroke, "comparable to the SP bar", the owner; Typhoeus in the air), noticed like an icon while no rule
 * calls for a combo (noticing.ts); `corner` the small bars in the
 * bottom-left corner (a combo's cooldown, an ultimate gauge read partway), mostly not watched; `stagger` the enemy's
 * Stagger bar and its Staggered state; `status` the enemy's status icons (inflictions, Vulnerable, reactions), which
 * this player still partly counts in their head; `mental` a count kept in mind (Final Strikes); `timer` a wait timed
 * in the head (`since`, and an attack expected from the enemy's rhythm: `rhythm`); `windup` the enemy's attack
 * animation, a wind-up the player sees coming (the owner, 2026-12-21: "most attacks are preceded by visual cues from
 * the enemy's movement animation"; round 82). A `since` ends when the player's own count does, with no delay of the
 * class on top (noticing.ts).
 */
export type CueClass = "icon" | "ultimate" | "gauge" | "corner" | "stagger" | "status" | "mental" | "timer" | "windup";

export const CUE_CLASSES: readonly CueClass[] = ["icon", "ultimate", "gauge", "corner", "stagger", "status", "mental", "timer", "windup"];

/** Each leaf cue kind's class (PolicyCue). */
export const PLAYER_CUE_CLASSES = {
  combo: "icon",
  ultimate: "ultimate",
  ultimates: "ultimate",
  sp: "gauge",
  stacks: "gauge",
  comboCooldown: "corner",
  energy: "corner",
  staggered: "stagger",
  stagger: "stagger",
  infliction: "status",
  status: "status",
  vulnerable: "status",
  statusLevel: "status",
  buff: "gauge",
  finalStrikes: "mental",
  since: "timer",
  attack: "windup",
  rhythm: "timer",
} as const satisfies Readonly<Record<string, CueClass>>;

/** One class's delay from a cue's onset to the press, in seconds. */
export interface CueDelay {
  /** The body: a lognormal's median and sigma. */
  readonly median: number;
  readonly sigma: number;
  /** The share of onsets missed at first (0–1), whose delay is the miss lognormal's. */
  readonly miss: number;
  readonly missMedian: number;
  readonly missSigma: number;
}

export interface PlayerProfile {
  readonly name: string;
  /** Where its numbers come from (reports quote it). */
  readonly note?: string;
  readonly delays: Readonly<Record<CueClass, CueDelay>>;
  /** A timed wait's relative error (the sd of the perceived seconds over the seconds, normal, both ways). */
  readonly timerError: number;
  /**
   * The share of ring-timed presses (KitSkill.pressRing: Rossi's sequence 2) the player doesn't wait for the ring with
   * and presses by the icon's delay instead, so early or late as it falls; the others land in the ring. Absent: none.
   */
  readonly ringMiss?: number;
  /** No delay is longer than this (seconds). */
  readonly maxSeconds: number;
}

/** A counted wait's perceived end is clipped to ± this many standard deviations. */
export const TIMER_CLIP = 2;

/** The standard normal's quantile (Acklam's rational approximation; relative error under 1.2e-9). */
export function normalQuantile(p: number): number {
  const q0 = Math.min(1 - 1e-9, Math.max(1e-9, p));
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  const poly = (k: readonly number[], x: number) => k.reduce((acc, v) => acc * x + v, 0);
  if (q0 < lo) {
    const q = Math.sqrt(-2 * Math.log(q0));
    return poly(c, q) / (poly(d, q) * q + 1);
  }
  if (q0 > 1 - lo) {
    const q = Math.sqrt(-2 * Math.log(1 - q0));
    return -poly(c, q) / (poly(d, q) * q + 1);
  }
  const q = q0 - 0.5;
  const r = q * q;
  return (poly(a, r) * q) / (poly(b, r) * r + 1);
}

/** The standard normal's distribution function (Abramowitz and Stegun 26.2.17; absolute error under 7.5e-8). */
export function normalCdf(z: number): number {
  if (z < 0) return 1 - normalCdf(-z);
  const t = 1 / (1 + 0.2316419 * z);
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return 1 - (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * poly;
}

const lognormalCdf = (x: number, median: number, sigma: number) => (sigma > 0 ? normalCdf(Math.log(x / median) / sigma) : x >= median ? 1 : 0);

/** The share of a class's delays (uncapped) that are no longer than some seconds. */
function shareWithin({ median, sigma, miss, missMedian, missSigma }: CueDelay, seconds: number): number {
  const body = lognormalCdf(seconds, median, sigma);
  return miss > 0 ? (1 - miss) * body + miss * lognormalCdf(seconds, missMedian, missSigma) : body;
}

/**
 * A class's delay for a uniform draw u (0–1), in seconds: the quantile of the mixture (1 − miss) × body lognormal +
 * miss × miss lognormal (by bisection on its distribution function; the body's own quantile without misses), capped
 * at the profile's maxSeconds. Monotone in u, so common random numbers stay paired across lists and loadouts.
 */
export function cueDelaySeconds(profile: PlayerProfile, cls: CueClass, u: number): number {
  const d = profile.delays[cls];
  if (d.miss <= 0) return Math.min(profile.maxSeconds, d.median * Math.exp(d.sigma * normalQuantile(u)));
  if (shareWithin(d, profile.maxSeconds) <= u) return profile.maxSeconds;
  let lo = Math.log(1e-4);
  let hi = Math.log(profile.maxSeconds);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (shareWithin(d, Math.exp(mid)) < u) lo = mid;
    else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}

/** A delay's mean in seconds (numerically, over the draw), for reports. */
export function cueDelayMean(profile: PlayerProfile, cls: CueClass): number {
  const n = 2000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += cueDelaySeconds(profile, cls, (i + 0.5) / n);
  return sum / n;
}

/** The leaf cues of a cue, each with whether it sits under an odd number of `not`s. */
export function cueLeaves(cue: PolicyCue, negated = false): { readonly cue: PolicyCue; readonly negated: boolean }[] {
  if ("all" in cue) return cue.all.flatMap((c) => cueLeaves(c, negated));
  if ("any" in cue) return cue.any.flatMap((c) => cueLeaves(c, negated));
  if ("not" in cue) return cueLeaves(cue.not, !negated);
  return [{ cue, negated }];
}

/** A leaf cue's class (PLAYER_CUE_CLASSES). */
export function leafClass(cue: PolicyCue): CueClass {
  const kind = Object.keys(cue)[0] as keyof typeof PLAYER_CUE_CLASSES;
  const c = PLAYER_CUE_CLASSES[kind];
  if (!c) throw new EngineError(`no player cue class for a ${String(kind)} cue`);
  return c;
}

/**
 * How long something takes, rounded to frames, as a table: by a number of frames the share of the uniform draws (0–1)
 * for which it takes no longer; its last is 1. A draw's delay is the first number of frames whose share is above it.
 * The lean core reads the same tables (packages/lean), so that no draw rounds to another frame there.
 */
export type FrameShares = readonly number[];

function frameShares(shortestSeconds: number, longestSeconds: number, within: (seconds: number) => number): FrameShares {
  const [shortest, longest] = [shortestSeconds, longestSeconds].map((seconds) => Math.round(seconds * FPS)) as [number, number];
  return Array.from({ length: longest + 1 }, (_, frames) => (frames === longest ? 1 : frames < shortest ? 0 : within((frames + 0.5) / FPS)));
}

/** A class's delays, none longer than the profile's maxSeconds. */
export function noticeShares(profile: PlayerProfile, cls: CueClass): FrameShares {
  return frameShares(0, profile.maxSeconds, (seconds) => shareWithin(profile.delays[cls], seconds));
}

/** What a wait of some seconds seems to take, counted in the head: wrong both ways, clipped at ±TIMER_CLIP sd. */
export function countShares({ timerError }: PlayerProfile, seconds: number): FrameShares {
  const wrongBy = (sd: number) => seconds * (1 + timerError * sd);
  return frameShares(wrongBy(-TIMER_CLIP), wrongBy(TIMER_CLIP), (seems) => normalCdf((seems / seconds - 1) / timerError));
}

/** The frames a draw comes to. */
export function drawnFrames(shares: FrameShares, u: number): number {
  let [lo, hi] = [0, shares.length - 1];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (u < (shares[mid] as number)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** A profile as the driver asks it (noticing.ts), its tables made as they are first asked for. */
export function playerReactions(profile: PlayerProfile): Reactions {
  const kept = new Map<CueClass | number, FrameShares>();
  const table = (of: CueClass | number): FrameShares => {
    const shares = kept.get(of) ?? (typeof of === "number" ? countShares(profile, of) : noticeShares(profile, of));
    kept.set(of, shares);
    return shares;
  };
  return { notices: (cls, u) => drawnFrames(table(cls), u), counts: (seconds, u) => drawnFrames(table(seconds), u) };
}

const cue = (median: number, sigma: number, miss = 0, missMedian = 0, missSigma = 0): CueDelay => ({ median, sigma, miss, missMedian, missSigma });

/**
 * The named profiles (docs/design/rules.md "The player model" has their evidence): `logs`, the development logs'
 * players (scripts/probes/player/reaction-delays.ts), and `casual`, slower on top of them by the owner's own account of
 * what they watch (2026-12-19). `tight` has no numbers here: PolicyOptions.player absent.
 */
export const PLAYER_PROFILES: Readonly<Record<string, PlayerProfile>> = {
  // The development logs' players (scripts/probes/player/reaction-delays.ts over 103 logs, 3781 presses; the fit and
  // its evidence: docs/design/rules.md "The player model"). Fitted: icon (1039 combo presses), ultimate (177),
  // gauge (53 SP-gated battle skills), stagger (38 finishers); ultimate and gauge are upper bounds (a deliberate hold
  // reads as a slow press). By analogy: status and mental from the logs' "condition" presses (36, a kit condition
  // the last gate), corner the gauge's body with the misses the owner describes, timer the icon's reaction once the
  // counted time has run.
  logs: {
    name: "logs",
    note: "the development logs' players, fitted per cue class (docs/design/rules.md \"The player model\")",
    delays: {
      icon: cue(0.87, 0.87, 0.02, 6.4, 0.27),
      ultimate: cue(1.87, 1.28),
      gauge: cue(2, 1.47, 0.11, 8.4, 0.36),
      corner: cue(2, 1, 0.2, 8, 0.4),
      stagger: cue(0.98, 0.81),
      status: cue(1.9, 0.99, 0.02, 9, 0.4),
      mental: cue(1.9, 0.99, 0.05, 9, 0.4),
      timer: cue(0.87, 0.87, 0.02, 6.4, 0.27),
      // By analogy (no log records an enemy's wind-up): the Stagger class's fit, the other cue read off the enemy.
      windup: cue(0.98, 0.81),
    },
    timerError: 0.15,
    // Of the 53 logged sequence-2 presses 7 are placed late, early ones but one (round 89), and a press by the icon's
    // delay falls in the ring a quarter of the time: 0.13 / 0.75.
    ringMiss: 0.17,
    maxSeconds: 15,
  },
  // A casual player (the owner's notes, 2026-12-19; no log measures one): the logs' players slowed. Every body median
  // about ×1.3 (log uploaders are likely better than average), the misses raised where the owner says they don't look
  // (the SP gauge, the corner cooldown bars) or count in their head (enemy statuses), a timer's sd 35% of its length.
  // Judgement, not measurement: a profile file changes any class (`{"extends": "casual", "delays": {…}}`).
  casual: {
    name: "casual",
    note: "the logs' players slowed by judgement from the owner's notes (docs/design/rules.md \"The player model\")",
    delays: {
      icon: cue(1.15, 0.9, 0.04, 7, 0.35),
      ultimate: cue(2.4, 1.3, 0.05, 9, 0.4),
      gauge: cue(2.6, 1.47, 0.15, 9, 0.4),
      corner: cue(2.6, 1, 0.35, 10, 0.4),
      stagger: cue(1.3, 0.85, 0.03, 7, 0.4),
      status: cue(2.5, 1, 0.08, 9, 0.4),
      mental: cue(2.5, 1, 0.12, 9, 0.4),
      timer: cue(1.15, 0.9, 0.04, 7, 0.35),
      windup: cue(1.3, 0.85, 0.03, 7, 0.4),
    },
    timerError: 0.35,
    ringMiss: 0.35,
    maxSeconds: 15,
  },
};

/** Checks a profile's numbers (a profile file's). */
export function checkPlayerProfile(p: PlayerProfile): PlayerProfile {
  const where = `player profile ${p.name ?? "?"}`;
  if (typeof p.name !== "string" || !p.name) throw new EngineError(`${where}: a name`);
  for (const c of CUE_CLASSES) {
    const d = p.delays?.[c];
    if (!d) throw new EngineError(`${where}: no delay for the ${c} class (${CUE_CLASSES.join(", ")})`);
    const ok = d.median > 0 && d.sigma >= 0 && d.miss >= 0 && d.miss < 1 && (d.miss === 0 || (d.missMedian > 0 && d.missSigma >= 0));
    if (!ok) throw new EngineError(`${where}: ${c}: median > 0, sigma ≥ 0, miss 0–1 (and with a miss, missMedian > 0, missSigma ≥ 0): ${JSON.stringify(d)}`);
  }
  if (!(p.timerError >= 0 && p.timerError < 1 / TIMER_CLIP)) throw new EngineError(`${where}: timerError 0–${1 / TIMER_CLIP} (a relative sd)`);
  if (p.ringMiss !== undefined && !(p.ringMiss >= 0 && p.ringMiss <= 1)) throw new EngineError(`${where}: ringMiss 0–1`);
  if (!(p.maxSeconds > 0)) throw new EngineError(`${where}: maxSeconds > 0`);
  return p;
}
