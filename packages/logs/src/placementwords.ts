// The placement's records in words (round 21, the interrupted-casts report point 5: the casts view's words lived in
// views.ts, so a placement round's new record, LoggedCast.pastChannel, had its decision line held back as another
// agent's file). A placement rule and its line land in one commit here: views.ts castsRecords and the replay's view
// call these. Moved from views.ts (lateJoin, twinWords, joinWords, choiceWords, inTurnWords), with the CAST line's
// paths and past-channel brackets.

import { CAST_SLACK_MS, type CastChoice, type InTurnRecord, type LoggedCast, type PlacedJoin, type PlacedTwin } from "./logcasts.ts";
import { secondsText as s, shortSkill } from "./labels.ts";
import type { TwinMiss } from "./twins.ts";

/**
 * Whether a join is one the casts view prints: later than its slot's frame by more than CAST_SLACK_MS (where the slot's
 * frame is unknown: than the slack itself), or kept on its cast against a newer one by its value (PlacedJoin.value).
 */
export const lateJoin = (j: PlacedJoin) => j.value === true || j.elapsed > (j.due ?? 0) + CAST_SLACK_MS;

/** The rule that made a hit another target's landing of its slot (PlacedHit.twin), in words. */
export function twinWords(t: PlacedTwin): string {
  if (t.rule === "batch") return `twin: batch, ${t.targets} targets per landing of the ${t.batch} alike hits at this ms (by ${t.by}: targets.ts batchTargets)`;
  if (t.rule === "later") return "twin: later, the used-up cast's last landing on another target, one flush after it";
  if (t.rule === "time") return `twin: time, at its slot's landing's ms with the next slot due ${s(t.due ?? 0)} s later, no stop between`;
  if (t.rule === "used") return "twin: used, the cast's landings of its key all logged";
  return "twin: value, its value the slot's again, not the next slot's";
}

/**
 * A hit no twin rule took (PlacedHit.twinMiss: twins.ts twinMiss) in words: each rule within its reach and the
 * conditions that failed (round 35, the round-37-several-targets report point 1: "why not a twin" took reading
 * placeWith's one-line conditions beside the view).
 */
export function twinMissWords(m: TwinMiss): string {
  return `not a twin of the ${s(m.last)} s landing: ${m.rules.map((r) => `${r.rule} (failed: ${r.failed.join(", ") || "none"})`).join("; ")}`;
}

/** A late join (PlacedHit.joined) in words: the rule and the times. */
export function joinWords(j: PlacedJoin): string {
  // An ultimate's cooldown is counted from its cast's start, a combo's (joins.ts cooldownRule) from its first landing.
  const from = j.by === "delayed" || j.by === "reach" || (j.by === "cooldown" && j.rule === undefined) ? "its cast's start" : "the cast's first landing";
  const rule = j.by === "span" ? "within the cast's landings' span" : j.by === "to come" ? "slots to come within the skill's action" : j.by === "paced" ? "a detached series at its pace" : j.by === "same ultimate" ? "within the ultimate's action" : j.by === "delayed" ? "a delayed hit's landing (joinDelayed)" : j.by === "cooldown" ? "its combo still cooling down (a new cast had superseded it)" : j.by === "remainder" ? "a detached series' remainder (the new cast's own landings unlogged, its slots to come enough for the key's logged landings)" : "within an earlier cast's reach (joinable)";
  const value = j.value ? "; kept against a newer cast by its value (the next slot's multiplier fits it, the other group's can't: keptByValue)" : "";
  // Round 28 (the hover report point 1): the decision's inputs placeWith recorded.
  const inputs = [
    j.superseded ? `superseded by ${shortSkill(j.superseded.skillId)}@${s(j.superseded.start)}` : "",
    j.overdue !== undefined ? `${s(j.overdue)} s past its next slot's frame` : "",
    j.onItsWay ? "that slot on its way (a projectile or detached hit)" : "",
  ].filter(Boolean);
  // Round 42 (the round-41-tangtang report point 2): the join rule, where `by` is its window (joins.ts JOIN_RULES).
  const by = j.rule === "cooling" || j.rule === "own uncuttable" ? `${j.by} (${j.rule} rule)` : j.by;
  return `joined: ${by}, ${rule}: ${s(j.elapsed)} s after ${from}${j.due !== undefined ? `, its slot's frame at ${s(j.due)} s` : ""}${value}${inputs.length ? `; ${inputs.join(", ")}` : ""}`;
}

/** A cast's choice (LoggedCast.chosen) in words: the rule, what decided it and the candidates. */
export function choiceWords(c: CastChoice): string {
  const of = `of ${c.candidates.map(shortSkill).join(", ")}`;
  switch (c.rule) {
    case "anchor": return `anchor: its anchor's start ${s(c.ref ?? 0)} s, ${c.d ?? 0} ms off, ${of}`;
    case "alike": return `alike: nearest the windows of ${shortSkill(c.by?.skillId ?? "")}@${s(c.by?.start ?? 0)} (${c.d ?? 0} ms outside), ${of}`;
    case "window": return `window: the chain step after ${c.via ? `${shortSkill(c.via)} (unlogged) after ` : ""}${shortSkill(c.by?.skillId ?? "")}@${s(c.by?.start ?? 0)}, ${of}`;
    case "restart": return `restart: ${shortSkill(c.by?.skillId ?? "")}@${s(c.by?.start ?? 0)} lists none of them, the first, ${of}`;
    case "late": return `late: a later landing of an opened cast, ${of}`;
    case "first": return `first in kit order, nothing else deciding, ${of}`;
  }
}

/** An in-turn record (Placement.inTurn) in words: the verdict and, for a tried start, its checks. */
export function inTurnWords(r: InTurnRecord): string {
  const c = r.checks;
  const checks = c ? `: early ${c.early ? "yes" : "no"}, reach ${c.reach ? "yes" : "no"} (${s(c.reachMs)} s), free ${c.free ? "yes" : "no"}, quiet ${c.quiet ? "yes" : `no (${c.hitsInside} hits inside)`}` : "";
  return `${r.verdict}${r.candidate !== undefined ? ` at ${s(r.candidate)}` : ""}${checks}`;
}

/** The first landing's other paths (LoggedCast.paths) in words: each start it would give and whether the previous cast allows it; "" without. */
export function pathsWords(c: LoggedCast): string {
  return c.paths?.length ? `paths: ${c.paths.map((p) => `${p.hitId}@${p.frame}${p.jump ? ` on ${p.jump.at}→${p.jump.to}` : " (no jump)"}: start ${s(p.start)}${p.allowed ? ", allowed" : ", not allowed"}${Math.abs(p.start - c.start) < 1 ? " (taken)" : ""}`).join("; ")}` : "";
}

/**
 * Why a cast's first landing didn't join its key's running cast that still had slots to come (LoggedCast.notJoined:
 * logcasts.ts placeWith's join stage) in words; "" without.
 */
export function notJoinedWords(c: LoggedCast): string {
  const n = c.notJoined;
  // Round 42 (the round-41-tangtang report point 2): each other join rule within its reach, as twinMissWords prints the twin rules.
  const rules = n?.rules?.length ? `; other rules: ${n.rules.map((r) => `${r.rule} (failed: ${r.failed.join(", ") || "none"})`).join("; ")}` : "";
  return n ? `not joined to ${shortSkill(n.skillId)}@${s(n.cast)} (its slot ${n.slot + 1} of ${n.slots} to come; ${s(n.elapsed)} s after its first landing${n.entityElapsed !== undefined ? `, ${s(n.entityElapsed)} s on the entity's clock` : ""}, span ${s(n.span)} s, whole action ${s(n.longest)} s): ${n.failed.join("; ") || "no condition recorded"}${rules}` : "";
}

/** A cast opened past the channel's end of the cast before (LoggedCast.pastChannel: logcasts.ts placeWith) in words; "" without. */
export function pastChannelWords(c: LoggedCast): string {
  const pc = c.pastChannel;
  return pc ? `past channel: ${s(pc.elapsed)} s after ${shortSkill(c.group)}@${s(pc.cast)}'s first landing, its channel's end at ${s(pc.end)} s (${pc.by === "slack" ? "past the slack" : "a press between"})` : "";
}
