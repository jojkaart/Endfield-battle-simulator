// A skill's paths: the hits a kit jump skips, and each one's twin on the path the jump goes to. The replay of a logged
// cast (drivers.ts replayCast) moves a logged landing to the path the cast took, and the log tools ask which of a
// chance path's hits stands for which (castassembly.ts chancePathHits). Round 15 (alesh-rare-fin report point 2): "the
// same hit on the other path" was computed by hand in three places, two of them pairing by the keys alone (one key
// covers Alesh's whole combo), so the chance path's first pairing gave slam_ex the hook's landing.

import type { KitHit, KitSkill, SkillTiming } from "../model.ts";
import type { KitTrigger } from "../events.ts";

const framesOf = (h: KitHit) => h.frames ?? [];
const sameKeys = (a: KitHit, b: KitHit) => a.events.length === b.events.length && a.events.every((e) => b.events.includes(e));

/** A skill's hits a jump at kit frame `at` to `to` skips: those with frames, every one in [at, to). */
export function skippedHits(skill: Pick<KitSkill, "hits">, at: number, to: number): KitHit[] {
  return skill.hits.filter((h) => framesOf(h).length > 0 && framesOf(h).every((f) => f >= at && f < to));
}

/**
 * A kit hit's twin on the path a jump at `at` to `to` goes to: among the skill's hits past the target (every frame at
 * or after `to`) with the same keys, the one whose frames lie nearest the hit's moved by the jump's length (to − at),
 * one with as many frames before any other; the first on a tie; undefined when none has its keys. Exactly there for
 * Alesh's Rare Fin (combo 10 → 65: hook 22 → hook_ex 77, slam 38 → slam_ex 93, all four under one key), within a frame
 * for Rossi's attack 4 not controlled (0 → 189: 6, 8, 13, 15, 23 → 195, 198, 203, 205, 213).
 */
export function pathTwin(skill: Pick<KitSkill, "hits">, hit: KitHit, at: number, to: number): KitHit | undefined {
  const by = to - at;
  const fa = framesOf(hit);
  let best: { readonly hit: KitHit; readonly cost: number } | undefined;
  for (const x of skill.hits) {
    const fx = framesOf(x);
    if (x === hit || fx.length === 0 || !fx.every((f) => f >= to) || !sameKeys(hit, x)) continue;
    // As many frames: the summed distance from the moved frames; otherwise after every such hit.
    const cost = fx.length === fa.length ? fa.reduce((s, f, i) => s + Math.abs((fx[i] as number) - f - by), 0) : Number.MAX_SAFE_INTEGER;
    if (!best || cost < best.cost) best = { hit: x, cost };
  }
  return best?.hit;
}

/**
 * A skill's chance jumps (drivers.ts ReplayCastOptions.chanceJumps): its operator's kit triggers on its own cast of the
 * skill with a `chance` whose actions are a jump on the skill, each with the skill frame it jumps at (its delay, within
 * the jump's frames) and to. Alesh's Rare Fin (rare_fin: combo frame 10 → 65, its chance from her Intellect).
 */
export function chanceJumpsOf(triggers: readonly KitTrigger[], skillId: string): { readonly trigger: string; readonly at: number; readonly to: number }[] {
  return triggers.flatMap((t) => {
    if (t.chance === undefined || t.on.event !== "cast" || t.by !== "self" || !(t.on.skills ?? []).includes(skillId) || t.do.length !== 1) return [];
    const a = t.do[0];
    if (a?.kind !== "jump" || a.skill !== skillId) return [];
    const at = Math.max(t.delay ?? 0, a.from);
    return at < a.until && a.to > at ? [{ trigger: t.id, at, to: a.to }] : [];
  });
}

/** A kit hit's landing frames: its frames, and past them, up to a literal count, its last frame `framesEvery` apart. */
export function hitLandingFrames(h: Pick<KitHit, "frames" | "count" | "framesEvery">): number[] {
  const frames = [...framesOf(h as KitHit)];
  if (typeof h.count === "number" && frames.length) for (let i = frames.length; i < h.count; i++) frames.push((frames.at(-1) as number) + (h.framesEvery ?? 0));
  return frames;
}

/**
 * A replayed cast's logged landings on the path its taken jumps (at, to) go to: a landing whose kit frame lies in a
 * taken jump's skipped part is that logged hit's landing on the jumped-to path, the landing to − at frames later of
 * the same hit (a slash both paths have) or of another hit with its keys landing there (its path twin at that frame);
 * left where it is when there is none (drivers.ts replayCast then judges the jump contradicted). Pogranichnik's combo
 * jumps from frame 0 to 200 on three Vulnerable stacks consumed: the placement gives its slashes the 4-stack path's
 * frames 23, 37, 61 by kit order, and the replay landed them there besides the 3-stack path's own 223, 237 and 261
 * (a9d7fcb089c5 49.7–50.9 s and 142.0–145.8 s, d4fb69b036fe 47.2–48.5 s: six slashes a cast, twice its SP into his
 * Living Banner's bank).
 */
export function takenPathLandings<L extends PathLanding>(skill: Pick<KitSkill, "hits">, jumps: readonly { readonly at: number; readonly to: number }[], landings: readonly L[]): L[] {
  if (jumps.length === 0) return [...landings];
  const used = new Set(landings.map((l) => `${l.hitId}|${l.nth}`));
  return landings.map((l) => {
    const hit = skill.hits.find((h) => h.id === l.hitId);
    const f = hit ? hitLandingFrames(hit)[l.nth] : undefined;
    const j = f === undefined ? undefined : jumps.find((x) => f >= x.at && f < x.to);
    if (!hit || f === undefined || !j) return l;
    const g = f + (j.to - j.at);
    for (const x of [hit, ...skill.hits.filter((y) => y !== hit && sameKeys(hit, y))]) {
      const nth = hitLandingFrames(x).indexOf(g);
      if (nth < 0 || used.has(`${x.id}|${nth}`)) continue;
      used.delete(`${l.hitId}|${l.nth}`);
      used.add(`${x.id}|${nth}`);
      return { ...l, hitId: x.id, nth };
    }
    return l;
  });
}

/** A replayed cast's landing of a kit hit (drivers.ts ReplayCastOptions.landings). */
interface PathLanding {
  readonly hitId: string;
  readonly nth: number;
  readonly frame: number;
}

/**
 * A replayed cast's logged landings on the paths its jumps took: for each jump (at, to, taken or not), a hit it skips
 * and its twin past the target (pathTwin) are one logged hit on either path, so the landings the placement gave either
 * go to the taken path's one, in frame order (renumbered). Not when the cast has more such landings than that hit lands
 * (d5720d9ceb94's attack 4 at 7.91 s: 7 landings placed in one 5-hit cast). The replay decides a jump on control by who
 * the log shows controlled (Rossi's attack 4) and a chance jump by the listing (Alesh's Rare Fin: drivers.ts
 * replayCast).
 */
export function pathLandings<L extends PathLanding>(skill: Pick<KitSkill, "hits">, jumps: readonly { readonly at: number; readonly to: number; readonly taken: boolean }[], landings: readonly L[]): L[] {
  let out = [...landings];
  for (const j of jumps) {
    for (const a of skippedHits(skill, j.at, j.to)) {
      const b = pathTwin(skill, a, j.at, j.to);
      if (!b) continue;
      const path = j.taken ? b : a;
      const mine = out.filter((l) => l.hitId === a.id || l.hitId === b.id).sort((x, y) => x.frame - y.frame);
      if (mine.every((l) => l.hitId === path.id) || mine.length > framesOf(path).length) continue;
      const renamed = new Map(mine.map((l, i) => [l, { ...l, hitId: path.id, nth: i }]));
      out = out.map((l) => renamed.get(l) ?? l);
    }
  }
  return out;
}

/** A conditional jump of a skill's data (SkillTiming.jumps): its frame and destination. */
interface DataJump {
  readonly at: number;
  readonly to: number;
}

/**
 * The skill frames a cast plays with these conditional jumps taken (and no other): from frame 0, every unconditional
 * jump and every taken one moves the playhead on, an end stops it; [from, to) spans.
 */
export function playedSpans(timing: Pick<SkillTiming, "jumps" | "ends" | "durationFrames">, taken: readonly DataJump[]): { readonly from: number; readonly to: number }[] {
  const jumps = [...timing.jumps.filter((j) => !j.conditional && j.to > j.at), ...taken].sort((a, b) => a.at - b.at);
  const spans: { from: number; to: number }[] = [];
  let pos = 0;
  for (let guard = 0; guard < 64 && pos < timing.durationFrames; guard++) {
    const jump = jumps.find((j) => j.at >= pos);
    const end = timing.ends.filter((e) => e > pos).sort((a, b) => a - b)[0];
    if (end !== undefined && (!jump || end <= jump.at)) {
      spans.push({ from: pos, to: end });
      return spans;
    }
    if (!jump) break;
    if (jump.at > pos) spans.push({ from: pos, to: jump.at });
    pos = jump.to;
  }
  if (pos < timing.durationFrames) spans.push({ from: pos, to: timing.durationFrames });
  return spans;
}

/**
 * The frames from a cast's start to its skill frame `frame` (the playhead's elapsed frames: the jumps before it
 * skipped what they skip), on the path that plays it: the skill's own path (no conditional jump) first, else one
 * conditional jump's; undefined when none plays it. Kay's combo (0 → 185 or 414 by the target's distance, then 184 and
 * 413 → 504): its 4–6 m landing at frame 209 comes 24 frames after the press, its < 4 m one at 436 22 after.
 */
export function pathElapsed(timing: Pick<SkillTiming, "jumps" | "ends" | "durationFrames">, frame: number): { readonly elapsed: number; readonly jump: DataJump | null } | undefined {
  for (const p of skillPaths(timing)) {
    const elapsed = p.frameOn(frame);
    if (elapsed !== null) return { elapsed, jump: p.jump };
  }
  return undefined;
}

/** One path a cast of a skill can play (skillPaths): the conditional jump it takes (null: none), and a skill frame's place on it. */
export interface SkillPath {
  readonly jump: DataJump | null;
  /** The frames from the cast's start to skill frame `f` on this path (playedSpans), null where the path doesn't play it. */
  readonly frameOn: (f: number) => number | null;
}

/**
 * A skill's paths: its own (no conditional jump: the unconditional ones only) first, then one per conditional jump,
 * each with its frames' places (round 34, the round-36-error-kinds report point 3: castassembly.ts
 * castsFromKillingStatuses enumerated the paths and shifted the frames by hand, and its first version, which ignored
 * them, placed d572's Rossi 0.47 s early). pathElapsed is the first path that plays a frame.
 */
export function skillPaths(timing: Pick<SkillTiming, "jumps" | "ends" | "durationFrames">): SkillPath[] {
  const paths: (DataJump | null)[] = [null, ...timing.jumps.filter((j) => j.conditional && j.to > j.at)];
  return paths.map((jump) => {
    const spans = playedSpans(timing, jump ? [jump] : []);
    return {
      jump,
      frameOn: (f: number) => {
        let elapsed = 0;
        for (const s of spans) {
          if (f >= s.from && f < s.to) return elapsed + f - s.from;
          elapsed += s.to - s.from;
        }
        return null;
      },
    };
  });
}

/**
 * The conditional jumps of a replayed cast its logged landings decide by where they lie, as KitSkill.jumps' replay
 * outcome (drivers.ts ReplayCastOptions.kitJumps): for each frame the data jumps from on a condition the kit can't
 * judge (a jump the kit lists under a reading of one of its assumptions: a distance), of the paths from it (none
 * taken, or one) the only one that plays every landing's kit frame decides: each jump from there taken or not.
 * Not a conditional jump the kit leaves out (measured 2026-12-01: deciding those too moved 3f78ceb15bc3 159 → 123
 * plain and nine other logs worse, a hold-out among them).
 * Undecided (no landing tells them apart, or none plays them all), the cast's own decision stands. Kay's combo: a
 * landing of combo_skill_projhit_2 (frame 209) is on the 4–6 m path only (0 → 185), projhit_3 (436) on the < 4 m one
 * (0 → 414), projhit (16) on the far one (no jump: 184 → 504 skips the others).
 */
export function landingPathJumps(
  timing: Pick<SkillTiming, "jumps" | "ends" | "durationFrames">,
  skill: Pick<KitSkill, "hits" | "jumps">,
  landings: readonly { readonly hitId: string; readonly nth: number }[],
): { readonly at: number; readonly to: number; readonly taken: boolean }[] {
  const frames = landings.flatMap((l) => {
    const h = skill.hits.find((x) => x.id === l.hitId);
    const f = h ? hitLandingFrames(h)[l.nth] : undefined;
    return f === undefined ? [] : [f];
  });
  if (frames.length === 0) return [];
  const byReading = (j: DataJump) => (skill.jumps ?? []).some((k) => k.at === j.at && (k.to === undefined || k.to === j.to) && k.reading !== undefined);
  const open = timing.jumps.filter((j) => j.conditional && j.to > j.at && byReading(j));
  const out: { at: number; to: number; taken: boolean }[] = [];
  for (const at of new Set(open.map((j) => j.at))) {
    const from = open.filter((j) => j.at === at);
    const plays = (p: DataJump | null) => {
      const spans = playedSpans(timing, p ? [p] : []);
      return frames.every((f) => spans.some((s) => f >= s.from && f < s.to));
    };
    const fit = [null, ...from].filter(plays);
    if (fit.length !== 1) continue;
    for (const j of from) out.push({ at: j.at, to: j.to, taken: j === fit[0] });
  }
  return out;
}
