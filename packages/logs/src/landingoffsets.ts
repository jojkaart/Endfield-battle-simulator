// `efsim zmdlogs landings`: the replay's landings against the logged hits they stand for, by kind and per firing
// (round 25, the trigger-offsets report point 1: every timing lead started with this table, from a 5-minute probe
// dump, scripts/probes/trigger-offsets/dump.ts, then offsets.ts and series.ts over its file). Read from the hit records
// (hitexport.ts: cached per fixture and code, on --workers threads), so a second question costs seconds.
//
// A landing's kind: `pinned` (the replay put it at the logged hit itself: LandedHit.ref; its frame is the log's, so it
// says nothing of the kit's timing), `status` (a status event's), `trigger` (a kit trigger's firing made it:
// LandedHit.fired), `cast` (a cast's own hit), `other`. Its offset: the landing's frame less the logged hit's (its ms
// at 30 frames a second, rounded); `alone`: only the hits no other logged hit shares the ms of (not a flush of
// several). A trigger whose firings are a buff's ticks that the log's hits show (KitBuff.ticksShownByHits) is marked
// `shown`: the replay holds those ticks to the logged ones, so its landings are copies of the log, not a due count
// (the Liino-reach report point 1).

import { FPS, type GameData, type OperatorKit } from "@efsim/engine";
import type { HitRecord } from "./hitexport.ts";

/** One landing paired with a logged hit, as the view groups it. */
export interface LandingRow {
  readonly log: string;
  /** The logged hit's ms, and how many logged hits share it. */
  readonly t: number;
  readonly batch: number;
  readonly frame: number;
  readonly operator: string;
  readonly kind: "pinned" | "status" | "trigger" | "cast" | "other";
  /** `<skill>/<hit>` (a status: the logged event). */
  readonly key: string;
  readonly trigger?: string;
  readonly firedAt?: number;
  readonly firedBy?: string;
  /** The trigger fires on a buff's ticks the log's hits show (ticksShownByHits): its landings copy the log's. */
  readonly shown?: boolean;
}

/**
 * The kit triggers that fire on a ticksShownByHits (or ticksLoggedAs) buff's ticks, as `<operator>:<trigger>`, and
 * `*:<trigger>` for a weapon's or gear set's (its wearer's, whoever that is).
 */
export function shownTriggers(data: GameData): Set<string> {
  const out = new Set<string>();
  const kits = [...Object.entries(data.kits.operators), ...Object.keys(data.kits.equipment).map((id) => ["*", data.kits.equipment[id]] as const)] as [string, Pick<OperatorKit, "buffs" | "triggers">][];
  for (const [owner, kit] of kits) {
    const shown = new Set(kit.buffs.filter((b) => b.ticksShownByHits || b.ticksLoggedAs !== undefined).map((b) => b.id));
    if (!shown.size) continue;
    for (const t of kit.triggers ?? []) {
      const on = t.on as { readonly event?: string; readonly buff?: string };
      if (on.event === "buffTick" && on.buff !== undefined && shown.has(on.buff)) out.add(`${owner}:${t.id}`);
    }
  }
  return out;
}

/** One log's rows from its hit records (the records of a log, `log` its short id). */
export function landingRows(log: string, records: readonly HitRecord[], shown: ReadonlySet<string> = new Set()): LandingRow[] {
  const atMs = new Map<number, number>();
  for (const r of records) atMs.set(r.t, (atMs.get(r.t) ?? 0) + 1);
  return records.flatMap((r): LandingRow[] => {
    const l = r.landing;
    if (!l) return [];
    const status = l.reaction !== undefined;
    const kind = l.ref !== undefined ? "pinned" : status ? "status" : l.fired ? "trigger" : l.cast !== undefined ? "cast" : "other";
    return [
      {
        log,
        t: r.t,
        batch: atMs.get(r.t) ?? 1,
        frame: l.frame,
        operator: r.operator,
        kind,
        key: status ? r.event : `${l.skillId}/${l.hitId}`,
        ...(l.fired ? { trigger: l.fired.trigger, firedAt: l.fired.frame, firedBy: l.fired.event, ...(shown.has(`${l.operator}:${l.fired.trigger}`) || shown.has(`*:${l.fired.trigger}`) ? { shown: true } : {}) } : {}),
      },
    ];
  });
}

const offsetOf = (r: LandingRow) => r.frame - Math.round((r.t * FPS) / 1000);

/** A histogram of offsets: `-2:3 +0:10 +1:4`. */
function histogram(xs: readonly number[]): string {
  const m = new Map<number, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => a[0] - b[0]).map(([o, n]) => `${o > 0 ? "+" : o === 0 ? "±" : ""}${o}:${n}`).join(" ");
}

export interface LandingOffsetOptions {
  /** Only these landing kinds (pinned, status, trigger, cast, other); by default every kind but pinned (at the log's frame by construction). */
  readonly kinds?: readonly string[];
  /** Only landings of triggers whose id matches. */
  readonly trigger?: RegExp;
  /** Groups of at least this many landings (default 10). */
  readonly min?: number;
  /** Each group's offsets per log too. */
  readonly perLog?: boolean;
}

/**
 * The offsets by kind: per operator, kind and key (with its trigger), the count, the offsets' histogram over all
 * landings and over the hits alone at their ms, the share at the logged frame; largest groups first.
 */
export function landingOffsetLines(data: GameData, rows: readonly LandingRow[], opts: LandingOffsetOptions = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const kinds = opts.kinds?.length ? opts.kinds : ["status", "trigger", "cast", "other"];
  const kept = rows.filter((r) => kinds.includes(r.kind) && (!opts.trigger || (r.trigger !== undefined && opts.trigger.test(r.trigger))));
  const pinned = rows.filter((r) => r.kind === "pinned").length;
  const groups = new Map<string, LandingRow[]>();
  for (const r of kept) {
    const k = `${name(r.operator)} ${r.kind} ${r.key}${r.trigger ? ` [${r.trigger}${r.shown ? ", shown" : ""}]` : ""}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const min = opts.min ?? 10;
  const logs = new Set(kept.map((r) => r.log)).size;
  const out = [
    `The replay's landings against their logged hits (${kept.length} landing(s) in ${logs} log(s)${!opts.kinds?.length && pinned ? `; ${pinned} pinned at their logged hit left out: --landing-kind pinned` : ""}): per operator, kind (pinned: put at the logged hit, its frame the log's; status; trigger: a kit trigger's firing; cast; other), key and trigger; offset = landing frame − the logged hit's (its ms at ${FPS} a second, rounded), "alone" the hits no other logged hit shares the ms of. [shown]: a trigger on a buff's ticks the log's hits show (ticksShownByHits): its landings copy the log's, not a count of what was due. Groups of at least ${min}:`,
  ];
  for (const [k, rs] of [...groups].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1))) {
    if (rs.length < min) continue;
    const alone = rs.filter((r) => r.batch === 1);
    const at = rs.filter((r) => offsetOf(r) === 0).length;
    out.push(`${k}: ${rs.length}, ${Math.round((100 * at) / rs.length)}% at the logged frame`, `  all    ${histogram(rs.map(offsetOf))}`, `  alone  ${histogram(alone.map(offsetOf)) || "–"} (${alone.length})`);
    if (opts.perLog) {
      const byLog = new Map<string, LandingRow[]>();
      for (const r of rs) byLog.set(r.log, [...(byLog.get(r.log) ?? []), r]);
      for (const [l, xs] of [...byLog].sort()) out.push(`    ${l} ${histogram(xs.map(offsetOf))}`);
    }
  }
  if (out.length === 1) out.push(`  none (no group of ${min} or more: --min n)`);
  return out;
}

/**
 * One trigger's landings per firing (log, trigger, firing frame): the replay's frames and the logged hits' exact
 * frames, both from the firing, and the pinned landings of the same skill and hit within the firing's span (the
 * placement may pin a trigger's hit that carries its cast's skill id, Arcane's lasers on her ultimate: a member of the
 * series all the same); then per place in the firing (0 first) the logged hits' delays.
 */
export function landingFiringLines(data: GameData, rows: readonly LandingRow[], trigger: RegExp): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const fired = rows.filter((r) => r.trigger !== undefined && trigger.test(r.trigger) && r.firedAt !== undefined);
  if (!fired.length) return [`No landing of a trigger matching /${trigger.source}/ (efsim kit <operator> lists an operator's triggers)`];
  const firings = new Map<string, LandingRow[]>();
  for (const r of fired) firings.set(`${r.log} ${r.trigger} ${r.firedAt}`, [...(firings.get(`${r.log} ${r.trigger} ${r.firedAt}`) ?? []), r]);
  const byPlace = new Map<number, number[]>();
  const out = [`Each firing of the triggers matching /${trigger.source}/: replay = the landings' frames after the firing; logged = the logged hits' exact frames after it ((bN): N logged hits at that ms); p = a landing pinned to its logged hit, of the same skill and hit within the firing's span:`];
  const order = (rs: readonly LandingRow[]) => rs[0] as LandingRow;
  for (const [k, rs] of [...firings].sort(([, a], [, b]) => (order(a).log < order(b).log ? -1 : order(a).log > order(b).log ? 1 : (order(a).firedAt ?? 0) - (order(b).firedAt ?? 0)))) {
    rs.sort((a, b) => a.frame - b.frame);
    const first = rs[0] as LandingRow;
    const f = first.firedAt as number;
    const last = (rs[rs.length - 1] as LandingRow).frame;
    const keys = new Set(rs.map((r) => `${r.operator} ${r.key}`));
    const pinned = rows.filter((r) => r.log === first.log && r.kind === "pinned" && keys.has(`${r.operator} ${r.key}`) && r.frame >= f && r.frame <= last + FPS);
    const exact = (r: LandingRow) => ((r.t * FPS) / 1000 - f).toFixed(1) + (r.batch > 1 ? `(b${r.batch})` : "");
    out.push(`${k} (${name(first.operator)}): replay ${rs.map((r) => r.frame - f).join(" ")} | logged ${rs.map(exact).join(" ")}${pinned.length ? ` | p ${pinned.map((r) => `${r.frame - f} (${exact(r)})`).join(" ")}` : ""} | ${first.firedBy ?? ""}`);
    rs.forEach((r, i) => byPlace.set(i, [...(byPlace.get(i) ?? []), Math.round((r.t * FPS) / 1000 - f)]));
  }
  for (const [i, ds] of [...byPlace].sort((a, b) => a[0] - b[0])) out.push(`place ${i}: logged ${histogram(ds).replace(/[+±]/g, "")} (frames after the firing: count)`);
  return out;
}
