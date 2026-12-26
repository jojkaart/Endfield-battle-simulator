// `efsim zmdlogs away`: what happens in a fight's away stretches (round 17, the away-statuses report point 1: "does the
// world stop in this stretch?" took a scratch probe in two drafts, now this view, pairing the stretches, an
// enginecheck.ts notion, with the hold placement's clocks, a holds.ts one). Per away stretch (no logged hit for
// ENEMY_AWAY_MS or more: logtimes.ts awayWindows): its length; the clocks of the placement whose log run is listed on
// both sides of it (team and enemy, every kind), each with its ask (world s past the replayed expiry: holds.ts ClockWhy);
// the hold the placement put inside it; each operator's basic step across it (a pause keeps a string going: 4d60's
// Arcane attack 2 → attack 3); and a verdict. A whole-game pause asks most of its length on every clock across it
// (4d60's two stretches, engine assumption pause-holds `paused`); a phase the world runs through asks about nothing.

import { effectiveKit, FPS, readingOf, withCurveReading, type GameData, type OperatorKit } from "@efsim/engine";
import { assembleCasts, replayStops } from "./castassembly.ts";
import { placeHits } from "./logcasts.ts";
import { killGaps } from "./enginecheck.ts";
import { awayWindows } from "./logtimes.ts";
import { clockAt, type ClockWhy } from "./holds.ts";
import { msOfFrame } from "./holdinputs.ts";
import { operatorLabel, secondsText as s, shortSkill } from "./labels.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

/** A clock's ask over a stretch at which the stretch reads as a pause: half its length (the asks of 4d60's are 0.8–1.0 of it, the phases' under 0.1). */
export const PAUSE_ASK_SHARE = 0.5;
/** Every clock's ask under this share of the stretch: the world ran on through it (the phases' asks are −2.8 to +1.1 s over 7–46 s). */
export const RUNS_ON_SHARE = 0.25;

/** One away stretch as the view reads it. */
export interface AwayStretch {
  readonly from: number;
  readonly to: number;
  /** The placement's clocks listed on both sides of it (one per clock, run and instance). */
  readonly clocks: readonly ClockWhy[];
  /** The hold the placement put inside it (ms; null: no holds placed). */
  readonly held: number | null;
  /** Each operator's last basic step before it and first after (its event and time, ms). */
  readonly basics: readonly { readonly operator: string; readonly before: { readonly event: string; readonly t: number }; readonly after: { readonly event: string; readonly t: number } }[];
  /** "pause": most clocks across it ask PAUSE_ASK_SHARE of its length or more; "runs on": every one asks under RUNS_ON_SHARE of it; "mixed"; "no clock": none across it. */
  readonly verdict: "pause" | "runs on" | "mixed" | "no clock";
}

const isBasic = (event: string | undefined) => /_attack\d/.test(event ?? "");

/** A fight's away stretches with their clocks, held time, basic steps and verdicts, under `assume`'s readings. */
export function awayStretches(data: GameData, fx: LogFixture, assume: Readonly<Record<string, string>> = {}): AwayStretch[] {
  data = fixtureData(data, fx);
  const ws = awayWindows(fx);
  if (!ws.length) return [];
  const { replay } = logBuffReplay(withCurveReading(data, assume), fx, { assume });
  const h = replay.hiddenHolds;
  return ws.map((w) => {
    const seen = new Set<string>();
    const clocks = (replay.holdClocks ?? []).filter((c) => {
      if (!c.instance || !c.run || !(c.run.since < w.from && c.run.lastListed >= w.to)) return false;
      const k = `${c.clock}|${c.run.name}|${c.run.since}|${c.run.lastListed}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const basics = [...new Set(fx.hits.map((x) => x.operator))].flatMap((op) => {
      const own = fx.hits.filter((x) => x.operator === op && isBasic(x.event));
      const before = own.filter((x) => x.t <= w.from).sort((a, b) => b.t - a.t)[0];
      const after = own.filter((x) => x.t >= w.to).sort((a, b) => a.t - b.t)[0];
      return before && after ? [{ operator: op, before: { event: before.event, t: before.t }, after: { event: after.event, t: after.t } }] : [];
    });
    const len = w.to - w.from;
    const asks = clocks.map((c) => (c.ask ?? 0) * 1000);
    const verdict = !asks.length ? "no clock" : asks.every((a) => a < RUNS_ON_SHARE * len) ? "runs on" : asks.filter((a) => a >= PAUSE_ASK_SHARE * len).length * 2 > asks.length ? "pause" : "mixed";
    return { from: w.from, to: w.to, clocks, held: h ? clockAt(h, h.mid, w.to) - clockAt(h, h.mid, w.from) : null, basics, verdict };
  });
}

/**
 * Two consecutive own landings of one cast (none it has thrown) logged further apart than their kit frames by more than the
 * stops of other operators' casts between them hold (round 28, the hover report point 2: 2ca3's 5 s hover past the
 * data's idle was a whole-game pause of 3.96 s without a hit, under the away screen's 6 s, found by a probe):
 * an unlogged hold of the caster's own clock. A pause holds every clock, the casters' too, so several operators'
 * casts stretched by one length over one hitless stretch is a pause (the fixture's `pauses`).
 */
export interface StretchedCast {
  readonly operator: string;
  readonly skillId: string;
  readonly basic: boolean;
  /** The two landings (ms) and their hit ids with the landing's number. */
  readonly from: number;
  readonly to: number;
  readonly fromHit: string;
  readonly toHit: string;
  /** Seconds: the log's gap, the kit frames' gap, the other operators' stops between, and what is left (extra). */
  readonly log: number;
  readonly frames: number;
  readonly stops: number;
  readonly extra: number;
  /** Anyone's logged hits between, and the longest stretch without one (s). */
  readonly between: number;
  readonly longestGap: number;
  /**
   * When the second landing also fits a new cast of the same skill (its kit frame from a start after the first
   * landing): that start (ms). The pairing put both into one cast; a restart is the other reading (round 29, the
   * own-buff holds report point 4: 8056's two stretched basic pairs were new casts).
   */
  readonly restartAt?: number;
}

/** A pair stretched by at least this (s) is listed (the probe's default). */
export const STRETCH_MIN_S = 0.8;
/** A basic attack's pair is listed only across a hitless stretch this long (s): basic strings stretch often (a pairing across swings). */
export const STRETCH_GAP_S = 2;

/** The casts of a log whose own landings are stretched (StretchedCast), from the placement's casts and their stops (scripts/probes/pauses/stretched-casts.ts, moved). */
export function stretchedCasts(data: GameData, fx: LogFixture, min = STRETCH_MIN_S): StretchedCast[] {
  data = fixtureData(data, fx);
  const placement = placeHits(data, fx);
  const kits = fx.team.flatMap((b): OperatorKit[] => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  const casts = assembleCasts(data, fx, placement, kits);
  let stops: readonly { readonly start: number; readonly scales: readonly number[]; readonly operator: string }[] = [];
  try {
    stops = replayStops(data, kits, casts, casts).stops;
  } catch {
    stops = [];
  }
  // World frames the stops of others' casts take from [a, b): frames at scale < 1, weighted.
  const held = (a: number, b: number, who: string) => {
    let n = 0;
    for (let f = a; f < b; f++) {
      let m = 1;
      for (const st of stops) if (st.operator !== who && f >= st.start && f < st.start + st.scales.length) m = Math.min(m, st.scales[f - st.start] as number);
      n += 1 - m;
    }
    return n;
  };
  const out: StretchedCast[] = [];
  for (const c of casts) {
    const skill = kits.find((k) => k.operator === c.operator)?.skills.find((x) => x.skillId === c.skillId);
    if (!skill || c.landings.length < 2) continue;
    const own = c.landings
      .flatMap((l) => {
        const h = skill.hits.find((x) => x.id === l.hitId);
        const kf = h?.frames?.[l.nth];
        return h && h.launch === undefined && kf !== undefined ? [{ l, kf }] : [];
      })
      .sort((a, b) => a.l.ms - b.l.ms);
    for (let i = 1; i < own.length; i++) {
      const [p, q] = [own[i - 1], own[i]] as [(typeof own)[number], (typeof own)[number]];
      const log = (q.l.ms - p.l.ms) / 1000;
      const frames = (q.kf - p.kf) / FPS;
      const stopped = held(Math.round((p.l.ms * FPS) / 1000), Math.round((q.l.ms * FPS) / 1000), c.operator) / FPS;
      const extra = log - frames - stopped;
      if (extra < min) continue;
      const times = [p.l.ms, ...fx.hits.filter((h) => h.t > p.l.ms && h.t < q.l.ms).map((h) => h.t), q.l.ms].sort((a, b) => a - b);
      const longestGap = Math.max(0, ...times.slice(1).map((t, k) => t - (times[k] as number))) / 1000;
      const restartAt = Math.round(q.l.ms - (q.kf * 1000) / FPS);
      out.push({ operator: c.operator, skillId: c.skillId, basic: c.kind === "basic", from: p.l.ms, to: q.l.ms, fromHit: `${p.l.hitId}#${p.l.nth}`, toHit: `${q.l.hitId}#${q.l.nth}`, log, frames, stops: stopped, extra, between: times.length - 2, longestGap, ...(c.kind === "basic" && restartAt > p.l.ms ? { restartAt } : {}) });
    }
  }
  return out;
}

/** `zmdlogs away --casts`: per log, the stretched casts a pause would make (a non-basic cast's, or across a hitless stretch of STRETCH_GAP_S). */
export function stretchedCastsView(data: GameData, logs: readonly DevFixture[], opts: { readonly min?: number; readonly progress?: (line: string) => void } = {}): string {
  const min = opts.min ?? STRETCH_MIN_S;
  const out = [
    `Casts whose own landings are logged further apart than their kit frames, beyond the stops of others' casts between them, by ${min} s or more (an unlogged hold of the caster's clock): a non-basic cast's, or a basic one's across ${STRETCH_GAP_S} s or more without anyone's hit. Several operators' casts stretched by one length over one hitless stretch is a whole-game pause: the fixture's \`pauses\` (2ca3). "Or a new cast": the pairing joined the two landings into one cast, but the second also fits a basic cast of the same skill started after the first landing (a restart, not a hold). Times in s:`,
  ];
  let n = 0;
  for (const d of logs) {
    opts.progress?.(`away --casts ${d.short}`);
    const fd = fixtureData(data, d.fx);
    const rows = stretchedCasts(fd, d.fx, min).filter((r) => !r.basic || r.longestGap >= STRETCH_GAP_S);
    const pauses = d.fx.pauses?.length ? ` (the fixture's pauses: ${d.fx.pauses.map((p) => `${s(p.at)} s for ${s(p.ms)} s`).join(", ")})` : "";
    for (const r of rows) {
      n++;
      const restart = r.restartAt !== undefined ? `; or a new cast from ${s(r.restartAt)} (the second landing fits its frames)` : "";
      out.push(`${d.short} ${s(r.from)}–${s(r.to)} ${operatorLabel(fd, r.operator)} ${shortSkill(r.skillId)} ${r.fromHit} → ${r.toHit}: log ${r.log.toFixed(2)}, frames ${r.frames.toFixed(2)}, others' stops ${r.stops.toFixed(2)}, extra ${r.extra.toFixed(2)}; ${r.between} hit(s) between, the longest gap ${r.longestGap.toFixed(2)}${restart}${pauses}`);
    }
  }
  out.push("", `${n} stretched cast pair(s) in ${logs.length} log(s).`);
  return out.join("\n");
}

/** `efsim zmdlogs away [<fixture…>|--all]`: each log's away stretches (awayStretches) and a count of the verdicts. */
/**
 * Each away stretch's logged cast events (LogFixture.casts) inside it, with their offsets from its start and its end,
 * and the last hit before it and the first after (round 48, the round-47-stage-resources report point 1: the team's
 * presses inside the Si boss's cutscene, 4a64 +4.2 s, 0c14 +11.1 s, took a scratch parser of `zmdlogs raw`). The log
 * alone: nothing replayed. `zmdlogs raw <fixture> --from s --to s` gives every record inside one.
 */
export function awayEventsView(data: Pick<GameData, "operators">, logs: readonly DevFixture[]): string {
  const out = ["Away stretches (no logged hit for 6 s or more: logtimes.ts awayWindows) and the cast events the log records inside each, with their offsets from its start (+) and to its end (−); times in s:"];
  for (const d of logs) {
    for (const w of awayWindows(d.fx)) {
      const before = d.fx.hits.findLast((h) => h.t <= w.from);
      const after = d.fx.hits.find((h) => h.t >= w.to);
      const inside = (d.fx.casts ?? []).filter((c) => c.t > w.from && c.t < w.to);
      const hit = (h: typeof before) => (h ? `${operatorLabel(data, h.operator)} ${shortSkill(h.event ?? "?")} at ${s(h.t)}` : "none");
      out.push(`${d.short} ${s(w.from)}–${s(w.to)} (${s(w.to - w.from)} s): last hit before ${hit(before)}; first after ${hit(after)}; ${inside.length} cast event(s) inside${inside.length ? ":" : ""}`);
      for (const c of inside) out.push(`  ${s(c.t)} (+${s(c.t - w.from)}, −${s(w.to - c.t)}) ${operatorLabel(data, c.operator)} ${shortSkill(c.skill)}`);
    }
  }
  return out.join("\n");
}

export function awayView(data: GameData, logs: readonly DevFixture[], opts: { readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void } = {}): string {
  const assume = opts.assume ?? {};
  const reading = readingOf(assume, "pause-holds");
  const out = [
    `Away stretches (no logged hit for 6 s or more: logtimes.ts awayWindows) and the hold placement's clocks listed on both sides of each, with their asks (world s past the replayed expiry; a pause asks most of the stretch, a phase about nothing), the hold placed inside it and each operator's basic step across it; engine assumption pause-holds ${reading}; times in s:`,
  ];
  const counts = new Map<AwayStretch["verdict"], number>();
  for (const d of logs) {
    opts.progress?.(`away ${d.short}`);
    const fd = fixtureData(data, d.fx);
    const stretches = awayStretches(fd, d.fx, assume);
    for (const st of stretches) {
      counts.set(st.verdict, (counts.get(st.verdict) ?? 0) + 1);
      const len = st.to - st.from;
      const asks = st.clocks.filter((c) => (c.ask ?? 0) * 1000 >= PAUSE_ASK_SHARE * len).length;
      out.push(
        "",
        `${d.short} ${d.fx.enemy.id} away ${s(st.from)}–${s(st.to)} (${s(len)} s): ${st.verdict}${st.clocks.length ? ` (${asks} of ${st.clocks.length} clock(s) ask ≥ ${PAUSE_ASK_SHARE * 100}% of it, asks ${Math.min(...st.clocks.map((c) => c.ask ?? 0)).toFixed(2)} to ${Math.max(...st.clocks.map((c) => c.ask ?? 0)).toFixed(2)} s)` : ""}; held inside it ${st.held === null ? "- (no holds placed)" : `${s(st.held)} s`}`,
      );
      for (const c of st.clocks) {
        const inst = c.instance as NonNullable<ClockWhy["instance"]>;
        const run = c.run as NonNullable<ClockWhy["run"]>;
        out.push(`  clock ${c.clock} on ${operatorLabel(fd, c.holder)}: instance ${s(msOfFrame(inst.start))}–${s(msOfFrame(inst.end))}, run ${run.name.replace(/^buff_/, "")} ${s(run.since)}–${s(run.lastListed)}${c.ask !== undefined ? `, asks ${c.ask.toFixed(2)} s` : ""}: ${c.verdict}`);
      }
      for (const b of st.basics) out.push(`  basic ${operatorLabel(fd, b.operator)}: ${shortSkill(b.before.event)} ${s(b.before.t)} → ${shortSkill(b.after.event)} ${s(b.after.t)}`);
    }
    // The logged kills before the fight's end beside the away stretches (round 18, the replay-only report point 4: a
    // kill mid-fight showed only in a jq dump of the hits): after a capped hit, to the next logged hit.
    const kills = killGaps(d.fx);
    if (kills.length) out.push("", `${d.short} logged kills before the fight's end (a capped hit; enginecheck.ts killGaps, engine assumption kill-gaps): ${kills.map((k) => `${s(k.from)}–${s(k.to)}`).join(", ")}`);
  }
  const order: AwayStretch["verdict"][] = ["pause", "runs on", "mixed", "no clock"];
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  out.push("", total ? `${total} away stretch(es) in ${logs.length} log(s): ${order.filter((v) => counts.has(v)).map((v) => `${counts.get(v)} ${v}`).join(", ")}` : `No away stretch in ${logs.length} log(s).`);
  return out.join("\n");
}
