// `zmdlogs events <regex>`: a logged event's hits per cast over the development logs, from the fixtures alone (round 50,
// the round-49-missed-hits report point 3: "does this skill whiff at the same place in its cast across fights?" took a
// scratch script per question: Tangtang's battle skill logged 1 to 5 shots over 59 casts, whether the Endministrator's
// ultimate hit ever logs, whether Yvonne's ult_layers is listed anywhere). No replay, no lock.

import type { LogFixture, LogHit } from "./zmdlogs.ts";

/** One operator's hits of the matching events in one fight, grouped into casts: a gap over `gapMs` starts the next. */
export interface EventCasts {
  readonly operator: string;
  /** Each cast's hits' times (ms). */
  readonly casts: readonly (readonly number[])[];
  /** The matching event keys and their hits. */
  readonly events: ReadonlyMap<string, number>;
}

/** The matching hits of one fight by operator, grouped into casts (EventCasts). */
export function eventCasts(fx: Pick<LogFixture, "hits">, event: RegExp, gapMs: number, operators?: readonly string[]): EventCasts[] {
  const by = new Map<string, LogHit[]>();
  for (const h of fx.hits) if (event.test(h.event) && (!operators?.length || operators.includes(h.operator))) by.set(h.operator, [...(by.get(h.operator) ?? []), h]);
  return [...by].map(([operator, hs]) => {
    const sorted = [...hs].sort((a, b) => a.t - b.t);
    const casts: number[][] = [];
    for (const h of sorted) {
      const last = casts.at(-1);
      if (last && h.t - (last.at(-1) as number) <= gapMs) last.push(h.t);
      else casts.push([h.t]);
    }
    const events = new Map<string, number>();
    for (const h of sorted) events.set(h.event, (events.get(h.event) ?? 0) + 1);
    return { operator, casts, events };
  });
}

/** Hits per cast as "n×casts" pairs, by hits ("1×5 2×3"). */
export function perCastWords(casts: readonly (readonly number[])[]): string {
  const hist = new Map<number, number>();
  for (const c of casts) hist.set(c.length, (hist.get(c.length) ?? 0) + 1);
  return [...hist].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}×${k}`).join(" ");
}

/** How a fight's hits list a buff (effects, boundary effects, unquantified): the hits that do and the first and last. */
export function listedIn(fx: Pick<LogFixture, "hits">, buff: RegExp): { readonly ids: readonly string[]; readonly hits: number; readonly of: number; readonly first: number | null; readonly last: number | null } {
  const ids = new Set<string>();
  let hits = 0;
  let first: number | null = null;
  let last: number | null = null;
  for (const h of fx.hits) {
    const names = [...h.effects.map((e) => e.buff), ...h.boundaryEffects.map((e) => e.buff), ...h.unquantified.map((u) => u.buff)].filter((b) => buff.test(b));
    if (!names.length) continue;
    for (const n of names) ids.add(n);
    hits++;
    first ??= h.t;
    last = h.t;
  }
  return { ids: [...ids].sort(), hits, of: fx.hits.length, first, last };
}

/** A kit stack against the development logs (stackListings): the game buff its note names, and how many logs list it. */
export interface StackListing {
  readonly id: string;
  readonly label: string;
  readonly max: number;
  /** The first `buff_…` id its note names (StackDef has no game-buff field), or null. */
  readonly buff: string | null;
  /** The development logs with the operator, and those of them where a hit lists `buff` (listedIn). */
  readonly logs: number;
  readonly listed: number;
}

/**
 * Per kit stack, whether any development log with its operator lists the game buff its note names (round 52, the
 * round-50-signs report point 3: a brief's "last logged Sign" was the replay's count; the export never lists Typhoeus's
 * Signs). A log lists a buff only on a hit's effects, boundary effects or unquantified entries.
 */
export function stackListings(stacks: readonly { readonly id: string; readonly label: string; readonly max: number; readonly note?: string }[], fixtures: readonly Pick<LogFixture, "hits">[]): StackListing[] {
  return stacks.map((st) => {
    const buff = /\bbuff_[a-z0-9_]+/.exec(st.note ?? "")?.[0] ?? null;
    const listed = buff ? fixtures.filter((fx) => listedIn(fx, new RegExp(`^${buff}$`)).hits > 0).length : 0;
    return { id: st.id, label: st.label, max: st.max, buff, logs: fixtures.length, listed };
  });
}

/** A stack's line for `efsim kit` (stackListings). */
export function stackListingLine(s: StackListing): string {
  const head = `  ${s.id} "${s.label}" max ${s.max}`;
  if (!s.buff) return `${head}: no game buff named in its note: the replay's count only`;
  if (!s.logs) return `${head}: ${s.buff}, no development log with the operator`;
  return `${head}: ${s.buff} ${s.listed ? `listed in ${s.listed} of ${s.logs} logs with the operator` : `never listed (${s.logs} logs with the operator): the replay's count only`}`;
}

const s = (ms: number) => (ms / 1000).toFixed(2);

/**
 * The view: per fight and operator the matching hits' casts and hits per cast, then every fight together per operator;
 * with `listed`, per fight how the hits list a buff (none: an export gap or a buff never on). Development logs only;
 * `name`: an operator id in words (the data's names: the view reads no game data, so no version).
 */
export function eventsView(name: (operator: string) => string, logs: readonly { readonly short: string; readonly fx: LogFixture }[], event: RegExp, opts: { readonly gapMs?: number; readonly operators?: readonly string[]; readonly listed?: RegExp } = {}): string {
  const gap = opts.gapMs ?? 1000;
  const out = [`The logged hits of events matching /${event.source}/ grouped into casts (a gap over ${gap} ms starts one), per fight and operator: casts, hits per cast (n×casts), the keys; the log only, nothing replayed (${logs.length} development log(s)):`];
  const all = new Map<string, number[][]>();
  for (const { short, fx } of logs) {
    for (const e of eventCasts(fx, event, gap, opts.operators)) {
      all.set(e.operator, [...(all.get(e.operator) ?? []), ...e.casts.map((c) => [...c])]);
      out.push(`  ${short}  ${name(e.operator)}  ${e.casts.length} cast(s): ${perCastWords(e.casts)}  (${[...e.events].map(([k, n]) => `${k} ${n}`).join(", ")})`);
    }
  }
  if (all.size) out.push("Every fight:", ...[...all].map(([op, casts]) => `  ${name(op)}  ${casts.length} cast(s): ${perCastWords(casts)}`));
  else out.push("  no hit matches");
  if (opts.listed) {
    out.push(`The listing of buffs matching /${opts.listed.source}/ (a hit's effects, boundary effects and unquantified buffs), per fight:`);
    for (const { short, fx } of logs) {
      const l = listedIn(fx, opts.listed);
      out.push(`  ${short}  ${l.hits ? `listed on ${l.hits} of ${l.of} hits, ${s(l.first as number)}–${s(l.last as number)} s: ${l.ids.join(", ")}` : `never listed (of ${l.of} hits)`}`);
    }
  }
  return out.join("\n");
}
