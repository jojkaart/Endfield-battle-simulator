// `zmdlogs replay --trace-trigger <spec> --against-starts <game buff>` (round 22, the Estella-Akekuri report point 3):
// a kit trigger's firings in the replay beside the log's distinct starts (`since`) of the game buff it makes, from its
// owner, each firing with the nearest start within STARTS_NEAR_MS (each once), the unpaired on both sides, and the
// replay's SP just before each firing (an SP trigger's grant at the cap obtains nothing). `--against-lanes` pairs a kit
// buff's chain starts only, so a refreshed or layered buff (Positive Feedback's shared timer) or one listed per
// application (Thermite Cutter, OBJ Edge) didn't show the count; scripts/probes/sp/spcap.ts did it for three triggers.

import { allActions, computeStats, effectiveKit, FPS, kitBuffSeconds, SP, spAt, spMax, triggerSkillId, type GameData } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import { tracesTrigger } from "./replayrecord.ts";
import { operatorLabel, secondsText as s } from "./labels.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

/** How far (ms) a firing and a logged start may be apart and pair. */
export const STARTS_NEAR_MS = 400;

const msOf = (f: number) => (f * 1000) / FPS;

/** One row of a firing / start pairing: either side may be missing; the replay's SP before a firing. */
export interface StartPair {
  readonly firing: number | null;
  readonly logged: number | null;
  readonly sp: number | null;
}

/** The firings (frames) of each trigger key a trace spec names (TriggerTrace: a count that rises). */
export function triggerFirings(replay: Pick<BuffReplay, "triggerTraces">, spec: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const t of replay.triggerTraces) {
    if (!tracesTrigger(spec, t.key) || !(t.from === null || t.to.count > t.from.count)) continue;
    out.set(t.key, [...new Set([...(out.get(t.key) ?? []), t.frame])].sort((a, b) => a - b));
  }
  return out;
}

/** The distinct starts (since, ms) the log lists of a game buff from `source` (effects and boundary effects). */
export function loggedStarts(fx: Pick<LogFixture, "hits">, buff: RegExp, source: string): number[] {
  const sinces = new Set<number>();
  for (const h of fx.hits) for (const e of [...(h.effects ?? []), ...(h.boundaryEffects ?? [])]) if (e.source === source && buff.test(e.buff) && e.since !== undefined && e.since !== null) sinces.add(e.since);
  return [...sinces].sort((a, b) => a - b);
}

/** One logged run of a game buff from a source: its start (since, ms), the last hit that lists it (ms), and who listed it. */
export interface LoggedRun {
  readonly since: number;
  readonly last: number;
  readonly holders: readonly string[];
}

/** The logged runs (since, last listing and the operators whose hits list it) of a game buff from `source`, by since. */
export function loggedRuns(fx: Pick<LogFixture, "hits">, buff: RegExp, source: string): LoggedRun[] {
  const runs = new Map<number, { last: number; holders: Set<string> }>();
  for (const h of fx.hits) {
    for (const e of [...(h.effects ?? []), ...(h.boundaryEffects ?? [])]) {
      if (e.source !== source || !buff.test(e.buff) || e.since === undefined || e.since === null) continue;
      const r = runs.get(e.since) ?? { last: -Infinity, holders: new Set<string>() };
      r.last = Math.max(r.last, h.t);
      r.holders.add(h.operator);
      runs.set(e.since, r);
    }
  }
  return [...runs].map(([since, r]) => ({ since, last: r.last, holders: [...r.holders].sort() })).sort((a, b) => a.since - b.since);
}

/** How far (ms) a run's last listing may fall short of a refresh's end and the refresh still fit it (the log's flush grain and more). */
const KEPT_MS = 500;

/**
 * A replay-only firing inside a logged run (round 30, the round-31 Arcane report point 1: "replay only" mixed
 * refreshes the game made, whose run keeps its since, with ones it skipped): the run it falls in and, with the kit
 * buff's duration, whether the run's last listing fits the refresh (it lists to the refresh's end: "fits", the game
 * kept it or a later refresh did) or not (a hit of its holders after the last listing and before the refresh's end
 * lists it no more: "not kept"); "refresh?" where the log can't say; "" outside every run. `hits`: the fight's
 * logged hits (time, operator), for the holders' hits after the run's last listing.
 */
export function refreshWords(runs: readonly LoggedRun[], firing: number, duration: number | null, hits: readonly { readonly t: number; readonly operator: string }[] = []): string {
  const run = runs.filter((r) => r.since < firing && firing <= r.last + 1000 / FPS).at(-1);
  if (!run) return "";
  const listed = `inside the run since ${s(run.since)}, listed to ${s(run.last)}`;
  if (duration === null) return `  refresh? ${listed} (its span ${s(run.last - run.since)} s)`;
  const end = firing + duration;
  if (end <= run.last + KEPT_MS) return `  refresh fits: ${listed}, as long as this refresh (to ${s(end)}; its since's own ${s(duration)} s end at ${s(run.since + duration)})`;
  const unlisted = hits.find((h) => h.t > run.last + KEPT_MS && h.t < end - KEPT_MS && run.holders.includes(h.operator));
  return unlisted ? `  refresh not kept: ${listed}, unlisted on ${s(unlisted.t)}'s hit though this refresh would run to ${s(end)} (its since's own ${s(duration)} s end at ${s(run.since + duration)})` : `  refresh? ${listed}; no hit of its holders between there and this refresh's end at ${s(end)}`;
}

/**
 * The duration (ms) of the kit buffs a trigger key applies, resolved for its owner's build as the timeline resolves
 * it (actions.ts: the action's own duration, else the buff's; the trigger's skill's values), where they agree; else
 * null (none, or one the situation decides).
 */
export function triggerBuffDuration(data: GameData, fx: Pick<LogFixture, "team" | "provenance">, key: string): number | null {
  data = fixtureData(data, fx);
  const [owner, id] = key.split(":", 2) as [string, string | undefined];
  const build = fx.team.find((b) => b.operator === owner);
  const kit = build ? effectiveKit(data, build) : undefined;
  const trigger = kit?.triggers.find((t) => t.id === id);
  if (!build || !kit || !trigger) return null;
  const panel = computeStats(data, build);
  const seconds = allActions(trigger.do).flatMap((a) => {
    if (a.kind !== "buff") return [];
    const def = kit.buffs.find((d) => d.id === a.buff);
    if (!def) return [];
    try {
      // The timeline's own resolution (engine buffs.ts kitBuffSeconds: the action's duration, else the buff's).
      const x = kitBuffSeconds(data, build, panel, triggerSkillId(owner, trigger), def, a.duration);
      return Number.isFinite(x) ? [x] : [];
    } catch {
      return [NaN];
    }
  });
  const distinct = [...new Set(seconds)];
  return distinct.length === 1 && Number.isFinite(distinct[0]) && (distinct[0] as number) > 0 ? (distinct[0] as number) * 1000 : null;
}

/** Firings against starts: in time order, the nearest unused start within STARTS_NEAR_MS each; the starts left after. */
export function startPairs(replay: Pick<BuffReplay, "stateAt">, firings: readonly number[], starts: readonly number[]): StartPair[] {
  const used = new Set<number>();
  const out: StartPair[] = firings.map((f) => {
    const st = replay.stateAt(Math.max(0, f - 1));
    const sp = st ? spAt(st, Math.max(0, f - 1)) : null;
    const ms = msOf(f);
    const near = starts.filter((t) => !used.has(t) && Math.abs(t - ms) <= STARTS_NEAR_MS).sort((a, b) => Math.abs(a - ms) - Math.abs(b - ms))[0];
    if (near !== undefined) used.add(near);
    return { firing: ms, logged: near ?? null, sp };
  });
  for (const t of starts) if (!used.has(t)) out.push({ firing: null, logged: t, sp: null });
  return out.sort((a, b) => (a.firing ?? a.logged ?? 0) - (b.firing ?? b.logged ?? 0));
}

/** The lines: per trigger key, its pairs and counts (both, replay only, log only; replay only at the SP cap). */
export function triggerStartLines(data: GameData, fx: LogFixture, replay: Pick<BuffReplay, "triggerTraces" | "stateAt">, specs: readonly string[], buff: RegExp, window: { readonly from?: number; readonly to?: number } = {}): string[] {
  data = fixtureData(data, fx);
  const out: string[] = [];
  const inWindow = (ms: number) => (window.from === undefined || ms >= window.from) && (window.to === undefined || ms <= window.to);
  for (const spec of specs) {
    const firings = triggerFirings(replay, spec);
    if (!firings.size) out.push(`STARTS ${spec}: no firing in the replay (trace it with --trace-trigger ${spec})`);
    for (const [key, frames] of firings) {
      const owner = key.split(":")[0] as string;
      const pairs = startPairs(replay, frames, loggedStarts(fx, buff, owner)).filter((p) => inWindow((p.firing ?? p.logged) as number));
      const runs = loggedRuns(fx, buff, owner);
      const duration = triggerBuffDuration(data, fx, key);
      // The fight's Max SP: a stage's own (TimelineState.spStage: the Glaiver File's 700), else SP.max.
      const first = replay.stateAt(0);
      const cap = (sp: number | null) => sp !== null && sp >= (first ? spMax(first) : SP.max) - 0.5;
      const both = pairs.filter((p) => p.firing !== null && p.logged !== null).length;
      const replayOnly = pairs.filter((p) => p.firing !== null && p.logged === null);
      const logOnly = pairs.filter((p) => p.firing === null).length;
      // The replay-only firings inside a logged run: refreshes the game kept or skipped (refreshWords).
      const refresh = new Map(replayOnly.map((p) => [p, refreshWords(runs, p.firing as number, duration, fx.hits)] as const));
      const [kept, skipped] = [[...refresh.values()].filter((w) => w.startsWith("  refresh fits")).length, [...refresh.values()].filter((w) => w.startsWith("  refresh not kept")).length];
      const inside = [...refresh.values()].filter(Boolean).length;
      out.push(`STARTS ${key} against /${buff.source}/ from ${operatorLabel(data, owner)} (the log's distinct since values, within ±${STARTS_NEAR_MS} ms): ${both} both, ${replayOnly.length} replay only (${replayOnly.filter((p) => cap(p.sp)).length} at the SP cap), ${logOnly} log only${inside ? `; of the replay only, ${inside} inside a logged run (refreshes)${duration !== null ? `: ${kept} the run's listing fits, ${skipped} it doesn't (its buff ${s(duration)} s)` : ", no fixed duration to judge them by"}` : ""}`);
      for (const p of pairs) {
        const sp = p.sp !== null ? `  SP ${p.sp.toFixed(0)}${cap(p.sp) ? " (at the cap)" : ""}` : "";
        const text = p.firing !== null && p.logged !== null ? `fired ${s(p.firing)}  logged ${s(p.logged)} (${p.logged - p.firing >= 0 ? "+" : ""}${s(p.logged - p.firing)})` : p.firing !== null ? `fired ${s(p.firing)}  replay only` : `logged ${s(p.logged as number)}  log only`;
        out.push(`  ${s((p.firing ?? p.logged) as number).padStart(7)}  ${text}${sp}${refresh.get(p) ?? ""}`);
      }
    }
  }
  return out;
}
