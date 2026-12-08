// The replay's own decisions as lines (improvement round 14; combo-hold report point 1): what it skipped and why, the
// casts it ended early (TAILCUT), couldn't make (FAILED), added (MISSED), made from the listing (INFER) or as another
// skill than the placement's (MADE), the kit jumps its logged landings contradicted (JUMPDROP: drivers.ts replayCast
// `dropped`), the window a combo took from an opener inside its own slow-down (OPENER: replayrun.ts openerAhead), those
// it made against the kit (FORCED, INSIDE, CUTS) or before its own cooldown had them ready (COOLDOWN: replayrun.ts
// cooldownEarly, round 24), each from BuffReplay's records; with the fixture, the logged crits and reaction levels no
// landing took (LOST: lostfacts.ts, round 24); the draws on the chance stream the log doesn't decide (ROLL:
// rollDecisions, round 26). `zmdlogs
// replay` prints them among its landings; `zmdlogs decisions` prints those that differ between the
// default readings and another (`--assume`), over one log or every one: a new replay rule's false positives in one
// list before its first measure.

import { FPS, parseReactionEvent, withCurveReading, type GameData, type LandedHit, type PlannedJump } from "@efsim/engine";
import type { BuffReplay, MadeCast } from "./buffreplay.ts";

import { batchOrder } from "./castassembly.ts";
import { logBuffReplay } from "./logcheck.ts";
import { MADE_RULES, UNLOGGED_ROUNDS, type EarlyCast } from "./replayrun.ts";
import { lostFacts, type LostFact } from "./lostfacts.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { secondsText as s, shortSkill } from "./labels.ts";
import { openerWords } from "./windowhistory.ts";
import { fixtureData } from "./fixturedata.ts";
import { comboRateBuffs, cooldownSetters, readyAfterCast, setterWords } from "./cooldownsview.ts";


const msOf = (frames: number) => (frames * 1000) / FPS;
const label = (data: GameData, op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");

/** One decision of the replay: its time (ms), its kind (the line's tag) and its text. */
export interface DecisionLine {
  readonly t: number;
  readonly kind: "SKIP" | "TAILCUT" | "TAILKEPT" | "FAILED" | "MISSED" | "INFER" | "MADE" | "PATH" | "JUMPDROP" | "BOTHPATHS" | "BATCH" | "LINK" | "OPENER" | "FORCED" | "INSIDE" | "COOLDOWN" | "CUTS" | "LOST" | "DEATH" | "ROLL";
  readonly operator: string;
  readonly text: string;
  /** A sub-kind `zmdlogs decisions` counts the kind's lines by (TAILKEPT: the guard, replayrun.ts TAIL_GUARDS). */
  readonly detail?: string;
}

/**
 * The targets' deaths the replay made (its own record, BuffReplay.deaths: replayrun.ts's death steps from targets.ts
 * targetDeaths, run by engine targetDies), every one: why (the logged kill, a kit's move logged after it), the target
 * that died where the statuses are per target, the moves' pinned landings and the triggers that didn't run: DEATH
 * lines. Its operator: the first move's, else none (an `--operator` filter doesn't show it).
 */
export function deathDecisions(data: GameData, replay: Pick<BuffReplay, "deaths">): DecisionLine[] {
  return replay.deaths.map((d) => {
    const target = d.death.target !== undefined ? `; target ${d.death.target} dies, its statuses end (target-statuses per-target)` : d.death.endsStatuses ? "; the replay's enemy's statuses end (target-deaths statuses)" : "";
    const pinned = d.landings.length ? `; ${d.landings.map((l) => `${l.trigger}'s ${l.hitId} pinned at the logged hit at ${s(l.ms ?? msOf(l.frame))}`).join(", ")} (a cast event of its operator at that ms is no press: targets.ts moveEvent)` : "";
    const except = d.death.except?.size ? `; not run: ${[...d.death.except].join(", ")}` : "";
    return { t: msOf(d.frame), kind: "DEATH" as const, operator: d.operators[0] ?? "", text: `a target's death made at ${s(msOf(d.frame))} (${d.why})${target}${pinned}${except}` };
  });
}

/**
 * A cast made before the replay's cooldown had it ready (MadeCast.early) as a COOLDOWN line, its detail the cast's
 * kind: how early, what its last cast set (the ready frame its step left, EarlyCast.last.readyAfter, beside its table's
 * cooldown where they differ, `setAt`: why, in words; round 48, the round-46-structure report point 2), and how far the
 * ready frame moved from it since; `setBy`: the last setting between, in words (cooldownsview.ts cooldownSetters,
 * setterWords, from the engine's TimelineState.readySets; round 46, the round-45-time-gates report point 3).
 */
export function cooldownDecision(data: GameData, m: Pick<MadeCast, "cast" | "frame" | "skillId"> & { readonly early: EarlyCast }, setBy?: string, setAt?: string): DecisionLine {
  const e = m.early;
  const after = e.last ? (e.last.readyAfter ?? e.last.frame + e.last.cooldownFrames) : 0;
  const moved = e.last ? e.readyAt - Math.ceil(after) : 0;
  const why = setBy ? `last set by ${setBy}` : "no setting recorded between";
  const table = e.last && Math.abs(after - (e.last.frame + e.last.cooldownFrames)) > 1 ? ` (its table's ${s(msOf(e.last.cooldownFrames))} s${setAt ? `: ${setAt}` : ""})` : "";
  const last = e.last
    ? `its last cast at ${s(msOf(e.last.frame))} set ${s(msOf(after - e.last.frame))} s${table}${moved !== 0 ? `, readyAt ${moved > 0 ? "+" : "−"}${s(msOf(Math.abs(moved)))} s from it since (${why})` : ""}`
    : `no earlier cast of it in the replay: ${setBy ? `set by ${setBy}` : "a cooldown group's cast set it"}`;
  return { t: msOf(m.frame), kind: "COOLDOWN", operator: m.cast.operator, text: `${label(data, m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): ${s(msOf(e.readyAt - m.frame))} s before the replay's cooldown had it ready at ${s(msOf(e.readyAt))} (${last}; made all the same: cooldownEarly)`, detail: String(m.cast.kind) };
}

/**
 * A logged fact no landing took (lostfacts.ts) as a LOST line, its detail the fact (`crit`, `level`): a landing more than
 * a frame from its logged hit takes neither its crit nor a reaction's level (landing.ts loggedCritAt,
 * withLoggedReactionLevel), so the replay's triggers on crits and its reactions didn't see them.
 */
export function lostDecision(data: GameData, x: LostFact): DecisionLine {
  if (x.fact === "level") return { t: msOf(x.frame), kind: "LOST", operator: x.operator, text: `${label(data, x.operator)} ${x.element} reaction level ${x.level} (the log's, at ${s(msOf(x.frame))}): no reaction landing of hers or his within a frame took it (a landing moved since the pass that read it: withLoggedReactionLevel)`, detail: "level" };
  const h = x.hit;
  const away = x.landing - Math.round((h.t * FPS) / 1000);
  const from = x.source === "log" ? "the log's" : `the log's by inference (${x.source}: replaycrits.ts)`;
  const why = Math.abs(away) <= 1 ? "within a frame of it, yet no logged crit of its operator and its kit hit's keys there was one answer (another key, or crit and not at one frame: landing.ts loggedCritAt)" : `${away > 0 ? "+" : ""}${away} frame(s) from the logged hit (a landing takes a logged crit by its pinned hit's ref, else within a frame: landing.ts loggedCritAt)`;
  // The flag named (round 25, the lost-crits report point 3: "its crit" read as "a crit", and most LOST lines were no crit).
  const flag = lostCritFlag(x);
  return { t: h.t, kind: "LOST", operator: h.operator, text: `${label(data, h.operator)} ${shortSkill(h.event)} ${h.value} (logged at ${s(h.t)}): its crit flag (${flag}, ${from}) not taken by its landing at ${s(msOf(x.landing))}, ${why}, so the triggers on ${flag === "no crit" ? "non-crits" : "crits"} didn't see it`, detail: `crit: ${flag}` };
}

/** A lost crit fact's flag: the log's crit or no crit, or an inference's (whose value the line doesn't carry). */
export function lostCritFlag(x: Extract<LostFact, { readonly fact: "crit" }>): "crit" | "no crit" | "inferred" {
  return x.hit.crit === true ? "crit" : x.hit.crit === false ? "no crit" : "inferred";
}

/** The decision kinds, in the order `zmdlogs decisions` counts them. */
export const DECISION_KINDS: readonly DecisionLine["kind"][] = ["SKIP", "TAILCUT", "TAILKEPT", "FAILED", "MISSED", "INFER", "MADE", "PATH", "JUMPDROP", "BOTHPATHS", "BATCH", "LINK", "OPENER", "FORCED", "INSIDE", "COOLDOWN", "CUTS", "LOST", "DEATH", "ROLL"];

/**
 * The replay's draws on the chance stream the log doesn't decide (BuffReplay.rolls without `logged`), as ROLL lines
 * (round 26, the Purrchena report point 1): a trigger's `chance` and a `choose` action's option, each seed 1's roll, so
 * a change that adds or removes a draw before one re-deals it (measure says when it did). Its detail: the kind.
 */
export function rollDecisions(data: GameData, replay: Pick<BuffReplay, "rolls">): DecisionLine[] {
  return (replay.rolls ?? [])
    .filter((r) => !r.logged)
    .map((r) => ({
      t: msOf(r.frame),
      kind: "ROLL" as const,
      operator: r.owner,
      text: `${label(data, r.owner)} ${r.trigger} at ${s(msOf(r.frame))}: ${r.kind === "chance" ? `its chance ${r.outcome ? "passed" : "failed"}` : r.outcome < 0 ? "a choose with no option" : `choose took option ${r.outcome}`} on the seed's roll (the log doesn't decide it: a draw added or removed before it re-deals it)`,
      detail: r.kind,
    }));
}

/** The replay's landing of each logged hit (the hit it stands for), as the log check finds it, and why the others have none. */
export function landingsOf(replay: Pick<BuffReplay, "landing" | "statusLanding">, fx: LogFixture): { byLanding: Map<LandedHit, LogHit>; missing: Map<LogHit, string> } {
  const byLanding = new Map<LandedHit, LogHit>();
  const missing = new Map<LogHit, string>();
  for (const h of fx.hits) {
    const l = parseReactionEvent(h.event) ? replay.statusLanding(h) : replay.landing(h);
    if ("unknown" in l) missing.set(h, l.unknown);
    else byLanding.set(l, h);
  }
  return { byLanding, missing };
}

/** A batched ms whose replay landings came in another order than the log's bars give (batchDisagreements). */
export interface BatchDisagreement {
  readonly t: number;
  /** The logged hits in the replay's landing order, and in the bars'. */
  readonly replay: readonly LogHit[];
  readonly bars: readonly LogHit[];
}

/**
 * The batched ms (castassembly.ts batchOrder) where the replay's landings of the logged hits came in another order
 * than the bars' (a place lower than one landed before it): the BATCH lines of `zmdlogs replay` and `zmdlogs
 * decisions`. Pinned landings land in the bars' order since 2026-11-26 (schedule.ts dueBefore), so these are landings
 * the bars didn't order (a trigger's hit, a cast the replay moved).
 */
export function batchDisagreements(fx: LogFixture, landings: readonly LandedHit[], byLanding: ReadonlyMap<LandedHit, LogHit>): BatchDisagreement[] {
  const order = batchOrder(fx.hits);
  const at = new Map<number, LogHit[]>();
  for (const l of landings) {
    const h = byLanding.get(l);
    if (!h || !order.has(h)) continue;
    const list = at.get(h.t) ?? [];
    if (!list.includes(h)) list.push(h);
    at.set(h.t, list);
  }
  const out: BatchDisagreement[] = [];
  for (const [t, replayed] of at) {
    const places = replayed.map((h) => order.get(h) as number);
    if (places.every((p, i) => i === 0 || p >= (places[i - 1] as number))) continue;
    out.push({ t, replay: replayed, bars: [...replayed].sort((a, b) => (order.get(a) as number) - (order.get(b) as number)) });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** A batch disagreement as a BATCH decision (its operator: the first hit the replay landed there). */
export function batchDecision(data: GameData, b: BatchDisagreement): DecisionLine {
  const words = (hs: readonly LogHit[]) => hs.map((h) => `${label(data, h.operator)} ${shortSkill(h.event)}`).join(", ");
  return { t: b.t, kind: "BATCH", operator: (b.replay[0] as LogHit).operator, text: `the replay landed ${words(b.replay)}; the log's bars give ${words(b.bars)}` };
}

/**
 * The replay's decisions (BuffReplay.skipped, tailCuts, failed, missed, made, castFlags), in time order; with the
 * fixture, its BATCH lines too (batchDisagreements: the bars are the fixture's; backlog after round 16 point 3, so
 * `zmdlogs decisions --all` counts them per log and `--assume` shows a reading's effect on the batches).
 */
export function replayDecisions(data: GameData, replay: BuffReplay, fx?: LogFixture): DecisionLine[] {
  if (fx) data = fixtureData(data, fx);
  const out: DecisionLine[] = [];
  const who = (op: string) => label(data, op);
  if (fx) for (const b of batchDisagreements(fx, replay.hits, landingsOf(replay, fx).byLanding)) out.push(batchDecision(data, b));
  if (fx) out.push(...deathDecisions(data, replay));
  // The logged crits and reaction levels no landing took (round 24, the combo-openers report point 1).
  if (fx) for (const x of lostFacts(fx, replay)) out.push(lostDecision(data, x));
  out.push(...rollDecisions(data, replay));
  // Its own event's time where it was made from one at another start (ReplayedCast.event: a tick flushed with an ultimate).
  const loggedAt = (c: (typeof replay.skipped)[number]["cast"]) => (c.event !== undefined && Math.abs(c.event - c.start) > 50 ? `logged at ${s(c.event)}, made at ${s(c.start)}` : `logged at ${s(c.start)}`);
  for (const x of replay.skipped) out.push({ t: msOf(x.frame), kind: "SKIP", operator: x.cast.operator, text: `${who(x.cast.operator)} ${shortSkill(x.cast.skillId)} (${loggedAt(x.cast)}): ${x.why}` });
  // A whiffed tail (BuffReplay.tailCuts `whiff`): the cast plays on, its landings from the frame after finding no
  // target; detail `whiff`, so measure counts TAILCUT:whiff apart (decisionDetails).
  for (const x of replay.tailCuts) {
    out.push(x.whiff
      ? { t: msOf(x.frame), kind: "TAILCUT", operator: x.cast.operator, text: `${who(x.cast.operator)} ${shortSkill(x.cast.skillId)} (placed at ${s(x.cast.start)}): whiffs from ${s(msOf(x.frame + 1))}, after its last logged landing: its later landings find no target, the cast playing on (unlogged-tails, TAIL_WHIFF)`, detail: "whiff" }
      : { t: msOf(x.frame), kind: "TAILCUT", operator: x.cast.operator, text: `${who(x.cast.operator)} ${shortSkill(x.cast.skillId)} (placed at ${s(x.cast.start)}): ended after its last logged landing, none of its later ones in the log (unlogged-tails)` });
  }
  // A tail the cut's guards kept (replayrun.ts tailCuts' `kept`): which guard, and what it found.
  for (const x of replay.tailsKept ?? []) out.push({ t: msOf(x.frame), kind: "TAILKEPT", operator: x.cast.operator, text: `${who(x.cast.operator)} ${shortSkill(x.cast.skillId)} (placed at ${s(x.cast.start)}): its unlogged tail kept [${x.guard}]: ${x.why}`, detail: x.guard });
  for (const x of replay.failed) out.push({ t: x.cast.start, kind: "FAILED", operator: x.cast.operator, text: `${who(x.cast.operator)} ${shortSkill(x.cast.skillId)}: ${x.error}` });
  for (const m of replay.unlogged) out.push({ t: m.start, kind: "MISSED", operator: m.operator, text: `${who(m.operator)} ${shortSkill(m.skillId)} made for ${shortSkill(m.need.skillId)}@${s(m.need.start)} (a cast that hits nothing, which the log can't show)`, detail: "made" });
  // A need the search's round limit left alone (BuffReplay.unloggedUnsearched; round 21).
  for (const m of replay.unloggedUnsearched ?? []) out.push({ t: m.start, kind: "MISSED", operator: m.operator, text: `${who(m.operator)} ${shortSkill(m.skillId)} (logged at ${s(m.start)}): the kit allows it only after casts that hit nothing, not searched: the ${UNLOGGED_ROUNDS} rounds (UNLOGGED_ROUNDS, one replay each) were used`, detail: "rounds" });
  for (const m of replay.made) {
    if (m.cast.unlogged) continue;
    // A chance jump the listing decided (castassembly.ts listedPaths, castsFromHitBuffs: ReplayedCast.chanceJumps).
    for (const [trigger, taken] of Object.entries(m.cast.chanceJumps ?? {})) out.push({ t: msOf(m.frame), kind: "PATH", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): its chance jump ${trigger} ${taken ? "taken: a buff only that path gives starts a run at its hit's landing" : "not taken: a buff only that path gives starts no run at its hit's landing, nor runs on as its refresh would"} (listedPaths)` });
    // A kit jump on the cast's state its landings' values decided (castassembly.ts valuePaths: ReplayedCast.kitJumps).
    const taken = (m.cast.kitJumps ?? []).filter((j) => j.taken);
    if (m.cast.kitJumps?.length) out.push({ t: msOf(m.frame), kind: "PATH", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): ${taken.length ? `its jump ${taken.map((j) => `${j.at} → ${j.to}`).join(", ")} taken` : `no jump from frame ${[...new Set(m.cast.kitJumps.map((j) => j.at))].join(", ")} taken`}: its landings' values fit that path's hits only (valuePaths)` });
    if (m.inferred !== undefined && m.cast.listed) out.push({ t: msOf(m.frame), kind: "INFER", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (no logged hit or cast event): ${m.inferred}` });
    else if (m.inferred !== undefined) out.push({ t: msOf(m.frame), kind: "INFER", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (logged at ${s(m.cast.start)}): a hitless press made from the listing (hitless-presses inferred): ${m.inferred}` });
    else if (m.skillId !== m.cast.skillId) out.push({ t: msOf(m.frame), kind: "MADE", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.cast.skillId)} (placed at ${s(m.cast.start)}) made as ${shortSkill(m.skillId)}${m.rule !== undefined ? ` [${m.rule}: ${MADE_RULES[m.rule]}]` : ""}` });
    // Two casts of one operator at one frame (totals-off report point 1: db87's forced normal_skill beside the placed
    // normal_skill_during_ult, one press, the phantom taking the Link): each says so.
    const beside = replay.made.filter((o) => o !== m && !o.cast.unlogged && o.cast.operator === m.cast.operator && Math.abs(o.frame - m.frame) <= 1);
    if (beside.length) out.push({ t: msOf(m.frame), kind: "MADE", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (${m.cast.landings.length ? "placed" : "logged"} at ${s(m.cast.start)}) made at the frame of ${beside.map((o) => `${shortSkill(o.skillId)} (${o.cast.landings.length ? "placed" : "logged"} at ${s(o.cast.start)})`).join(", ")} too: two casts for one press?` });
    // Link: the stacks the team gained in its step (by expiry less LINK_FRAMES), and those the cast took (Cast.link).
    for (const g of m.linkGained ?? []) out.push({ t: msOf(g.frame), kind: "LINK", operator: m.cast.operator, text: `+${g.n} Link stack(s) for the team at ${s(msOf(g.frame))}, in the step of ${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))})` });
    if (m.link) out.push({ t: msOf(m.frame), kind: "LINK", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}) took ${m.link} Link stack(s)` });
    // A kit jump the logged landings contradicted (drivers.ts replayCast `dropped`): the path the cast took is the log's.
    for (const j of m.dropped ?? []) {
      const at = j.landings.map((l) => `${l.hitId}@${s(msOf(l.frame))}`).join(", ");
      out.push({ t: msOf(j.frame), kind: "JUMPDROP", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): its jump ${j.from} → ${j.to} dropped, the logged landing(s) ${at} in the part it skips (a shared key's other path, or its condition read otherwise in the game)${pathWords(j.path)}` });
    }
    // A combo whose window an opener logged inside its own slow-down opened (replayrun.ts openerAhead).
    for (const o of m.openers ?? []) out.push({ t: msOf(m.frame), kind: "OPENER", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): its combo window shut at the press, opened at ${s(msOf(o.frame))} inside its own slow-down: the press took that window (count ${o.count}${o.source ? `, ${o.source}` : ", no source"}${o.event ? `; event: ${openerWords({ event: o.event }, who, m.cast.operator)}` : ""}; openerAhead)` });
    // Made before the replay's own cooldown had it ready (replayrun.ts cooldownEarly; round 24, the combo-openers
    // report point 2): how early, the last cast's cooldown, and how far readyAt moved from it since (the world's holds
    // push it, a reduction pulls it in, a cooldown group's cast sets it). Counted by the cast's kind.
    if (m.early) {
      const e = m.early;
      // The settings between its last cast and it, as `zmdlogs cooldowns` reads them (TimelineState.readySets).
      const steps = m.skillId !== null ? cooldownSetters(replay, m.skillId, e.last?.frame ?? -1, m.frame) : [];
      const setBy = steps.at(-1);
      // Why its last cast set other than its table's: the settings at the cast besides its own (a trigger's cut), and a
      // combo rate it ran under (round 47: 6271's and c77c's Kay under Tower 25's layers), or its startCdFrame.
      const atCast = e.last && m.skillId !== null ? (readyAfterCast(replay, m.skillId, e.last.frame)?.sets ?? []).filter((x) => x.by !== "cast") : [];
      const rates = e.last ? comboRateBuffs(replay.stateAt(e.last.frame + 1)?.buffs ?? []) : [];
      const rateIds = [...new Set(rates.map((x) => x.id))].map((id) => `${rates.filter((x) => x.id === id).length} × ${id}`).join(", ");
      // Shorter than its table without a setter or a rate: run from a press before its placed start (CastSkillOptions.cooldownFrom).
      const shorter = e.last?.readyAfter !== undefined && e.last.readyAfter - e.last.frame < e.last.cooldownFrames;
      const setAt = [...atCast.map((x) => setterWords(data, m.cast.operator, x)), ...(rates.length ? [`at a combo rate: ${rateIds}`] : [])].join("; ") || (shorter ? "from its press inside a teammate's ultimate stop: combo-press-in-stop" : "its startCdFrame");
      out.push(cooldownDecision(data, { ...m, early: e }, setBy && setterWords(data, m.cast.operator, setBy), setAt));
    }
    // A kit jump kept with pinned landings in its skipped part (drivers.ts replayCast `keptSkipped`): they land all the
    // same, beside the path the jump goes to (round 16, slots-and-paths report point 1: six slashes for one combo).
    for (const j of m.keptSkipped ?? []) {
      const at = j.landings.map((l) => `${l.hitId}@${s(msOf(l.frame))}`).join(", ");
      out.push({ t: msOf(j.frame), kind: "BOTHPATHS", operator: m.cast.operator, text: `${who(m.cast.operator)} ${shortSkill(m.skillId)} (made at ${s(msOf(m.frame))}): its jump ${j.from} → ${j.to} kept, yet the pinned landing(s) ${at} are in the part it skips and land too: both paths' hits in one cast (their SP, stacks and triggers twice)?${pathWords(j.path)}` });
    }
  }
  for (const x of replay.castFlags) {
    const kind = x.kind === "cuts" ? "CUTS" : x.kind === "forced" ? "FORCED" : "INSIDE";
    out.push({ t: msOf(x.frame), kind, operator: x.cast.operator, text: x.kind === "cuts" ? `${who(x.cast.operator)} ${shortSkill(x.skillId)}: ${x.why}` : `${who(x.cast.operator)} ${shortSkill(x.skillId)} made against its kit: ${x.why}` });
  }
  return out.sort((a, b) => a.t - b.t || DECISION_KINDS.indexOf(a.kind) - DECISION_KINDS.indexOf(b.kind));
}

/**
 * A JUMPDROP / BOTHPATHS line's path: the cast's other planned jumps and what became of each (drivers.ts PlannedJump:
 * kept, dropped, unreached and why), "; the path: none other" where it had none. Round 44 (the round-43-time-gates
 * report point 2: Wulfgard's dropped 117 → 247 sat behind the Combusted path's kept 31 → 118, found in the SkillData
 * tree). Empty for a record from before it.
 */
export function pathWords(path: readonly PlannedJump[] | undefined): string {
  if (!path) return "";
  if (!path.length) return "; the cast's path: no other planned jump";
  return `; the cast's path: ${path.map((p) => `${p.from} → ${p.to} ${p.fate}${p.why ? ` (${p.why})` : ""}`).join(", ")}`;
}

/** A decision line as `zmdlogs replay` and `zmdlogs decisions` print it (the tag padded to the views' column). */
export const decisionText = (d: DecisionLine): string => `${d.kind.padEnd(6)} ${d.text}`;

/** The decisions only one of two replays made: `-` the first's (the defaults), `+` the second's (the reading), keyed by time and text. */
export function decisionsDiff(a: readonly DecisionLine[], b: readonly DecisionLine[]): { readonly side: "-" | "+"; readonly d: DecisionLine }[] {
  const key = (d: DecisionLine) => `${Math.round(d.t)}|${d.kind}|${d.text}`;
  const inA = new Map<string, number>();
  for (const d of a) inA.set(key(d), (inA.get(key(d)) ?? 0) + 1);
  const inB = new Map<string, number>();
  for (const d of b) inB.set(key(d), (inB.get(key(d)) ?? 0) + 1);
  const only = (list: readonly DecisionLine[], other: Map<string, number>, side: "-" | "+") => {
    const left = new Map(other);
    return list.flatMap((d) => {
      const n = left.get(key(d)) ?? 0;
      if (n > 0) {
        left.set(key(d), n - 1);
        return [];
      }
      return [{ side, d }];
    });
  };
  return [...only(a, inB, "-"), ...only(b, inA, "+")].sort((x, y) => x.d.t - y.d.t || (x.side === y.side ? 0 : x.side === "-" ? -1 : 1));
}

/**
 * `zmdlogs decisions <fixture…|--all> --assume <id>=<r>`: per log, the replay's decisions that differ between the
 * default readings and the given ones (`-` only under the defaults, `+` only under the reading), then a count per kind
 * and the logs with any; without `--assume`, every decision of each log. Two replays per log (seconds each).
 */
export function decisionsView(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], opts: { readonly assume?: Readonly<Record<string, string>>; readonly operators?: readonly string[]; readonly kinds?: readonly string[]; readonly counts?: boolean; readonly progress?: (line: string) => void; readonly kept?: ReadonlyMap<string, readonly DecisionLine[]> } = {}): string {
  const assume = opts.assume ?? {};
  const under = Object.keys(assume).length > 0;
  const mine = (d: DecisionLine) => !opts.operators?.length || opts.operators.includes(d.operator);
  // --kinds (round 25, the cooldowns report point 2 and round 24's own point 3: 26 COOLDOWN lines among 3,100): only
  // those kinds' lines are printed; the per-kind table stays whole. --counts: the table alone.
  const shown = (d: DecisionLine) => !opts.counts && (!opts.kinds?.length || opts.kinds.includes(d.kind));
  const lines: string[] = [];
  const counts = new Map<string, { minus: number; plus: number; logs: Set<string>; details: Map<string, number> }>();
  const counted = (d: DecisionLine) => {
    const c = counts.get(d.kind) ?? { minus: 0, plus: 0, logs: new Set<string>(), details: new Map<string, number>() };
    if (d.detail !== undefined) c.details.set(d.detail, (c.details.get(d.detail) ?? 0) + 1);
    counts.set(d.kind, c);
    return c;
  };
  let changed = 0;
  let replayed = 0;
  const toReplay = logs.filter(({ short }) => under || !opts.kept?.has(short)).length;
  for (const { short, fx } of logs) {
    // A log measure kept the lines of (MeasuredRecords.decisions; round 60, the round-59-cooldowns report point 3):
    // read, nothing replayed, under the default readings only.
    const kept = under ? undefined : opts.kept?.get(short);
    if (!kept) opts.progress?.(`decisions: ${short} (${++replayed}/${toReplay})`);
    // Each side's data under its own readings (combo-curve is a reading of the data: logBuffReplay refuses a mix).
    const fd = fixtureData(data, fx);
    const plain = withCurveReading(fd, {});
    const base = (kept ?? replayDecisions(plain, logBuffReplay(plain, fx).replay, fx)).filter(mine);
    if (!under) {
      const printed = base.filter(shown);
      if (printed.length) lines.push(`${short}:`, ...printed.map((d) => `  ${s(d.t).padStart(7)}  ${decisionText(d)}`));
      for (const d of base) {
        const c = counted(d);
        c.plus++;
        c.logs.add(short);
      }
      continue;
    }
    const readData = withCurveReading(fd, assume);
    const other = replayDecisions(readData, logBuffReplay(readData, fx, { assume }).replay, fx).filter(mine);
    const diff = decisionsDiff(base, other);
    if (!diff.length) continue;
    changed++;
    const printed = diff.filter(({ d }) => shown(d));
    if (printed.length) lines.push(`${short}:`, ...printed.map(({ side, d }) => `  ${side} ${s(d.t).padStart(7)}  ${decisionText(d)}`));
    for (const { side, d } of diff) {
      const c = counted(d);
      if (side === "-") c.minus++;
      else c.plus++;
      c.logs.add(short);
    }
  }
  const reading = Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ");
  const only = opts.counts ? " (--counts: the table alone)" : opts.kinds?.length ? ` (the lines of ${opts.kinds.join(", ")} only; the table counts every kind)` : "";
  const head = under
    ? `The replay's decisions that differ under ${reading} (decisionsview.ts; - only under the defaults, + only under the reading), ${changed} of ${logs.length} log(s)${only}:`
    : `The replay's decisions (decisionsview.ts: ${DECISION_KINDS.join(", ")}), ${logs.length} log(s)${only}:`;
  // A kind with sub-kinds (TAILKEPT's guards) says how its lines split (round 20, the twins report point 1: that the
  // own-landing pass keeps most tails, before a change to it is measured).
  const summary = DECISION_KINDS.filter((k) => counts.has(k)).map((k) => {
    const c = counts.get(k) as { minus: number; plus: number; logs: Set<string>; details: Map<string, number> };
    const by = [...c.details].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([x, n]) => `${x} ${n}`);
    return `  ${k.padEnd(7)} ${under ? `-${c.minus} +${c.plus}` : String(c.plus)} in ${c.logs.size} log(s)${by.length ? ` (by ${under ? "line, either side" : "line"}: ${by.join(", ")})` : ""}`;
  });
  return [head, ...lines, "", under ? "Per kind (only under the defaults, only under the reading):" : "Per kind:", ...(summary.length ? summary : ["  none"])].join("\n");
}
