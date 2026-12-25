// A decorated-hit trigger's firings the log shows only by its own hit's value: a kit trigger on a dive's (or another
// decorated) landing whose hit the log keys like one of its operator's skill hits, logged with no decorated hit that
// could have fired it. Tangtang's OLDEN STARE ends at a dive by the controlled operator (olden_stare_dive: the early
// rogue wave, 700%, under the ultimate's key ultimate_skill_1 beside its 40% stare ticks and its 400% plain wave); the
// game's listener is abilityEvent 104 with decorate mask 1024 and its enemy check switched off
// (buff_chr_0027_tangtang_ultskill_buff), so a dive that hits nothing ends it too: 94e292004a54 38.32 s (×17.5 the
// stare 0.31 s before, three stares in) and c703bd6824e1 86.93 s (×17.5, Stagger 20: the early wave's poise3), neither
// with a logged dive; b7b3762d5da8 15.37 s and c703bd6824e1 44.69 / 129.29 s log the dive's hit.
//
// The placement takes each firing as the trigger group's (logcasts.ts groupsOf `firedAt`: the Riot Bringer Waterspouts
// after it are the trigger's, not a battle skill's), and the replay makes the event there (replayrun.ts: a log-driven
// event step, only that trigger running on it, its hit pinned at the logged landing).

import { allActions, computeStats, effectiveKit, FPS, hitDecorations, triggerSkillId, type BattleEvent, type EventLanding, type GameData, type KitHit, type KitTrigger, type Readings } from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import type { ReplayEventStep } from "./replaysteps.ts";
import { nominalScale, placeHits, type Placement } from "./logcasts.ts";
import { fixtureData } from "./fixturedata.ts";

/** A decorated-hit trigger's firing the log shows by its hit's value alone. */
export interface ValueFiring {
  /** The trigger's owner. */
  readonly owner: string;
  readonly trigger: KitTrigger;
  /** The trigger's hit the logged hit is. */
  readonly hit: KitHit;
  readonly logged: LogHit;
  /** When the event that fired it came (ms): the logged landing less the hit's frame and the trigger's delay. */
  readonly fired: number;
}

/** How far (ms) around a logged hit its key's other logged hits of its operator are its peers (the cast's lowest-valued hit among them). */
const PEER_MS = 5000;
/** How close (as a ratio) the logged value's ratio to its lowest peer must be to the trigger's hit's multiplier ratio. */
const VALUE_FIT = 1.1;
/** How long (ms) before a logged landing a logged decorated hit could have fired it (the decorated firing stands). */
const DECORATED_MS = 1000;

/**
 * The firings: for each kit trigger on a decorated hit (`hit` with `decorations`) whose hits share a log key with a hit
 * of one of its owner's skills, each logged hit of that key whose value's ratio to the lowest of its peers (the key's
 * other logged hits of the operator within PEER_MS) fits the trigger's hit's multiplier over the lowest multiplier of
 * the key's kit hits (within VALUE_FIT) better than any skill hit's does, with no logged decorated hit of anyone the
 * trigger's `by` allows within DECORATED_MS before it.
 */
export function valueFirings(data: GameData, fx: LogFixture): ValueFiring[] {
  data = fixtureData(data, fx);
  return found(data, fx).firings;
}

/**
 * The logged hits whose value says they are a decorated-hit trigger's (as valueFirings reads them), whether a logged
 * decorated hit fired it or the log shows no such hit (the firings): a trigger's landing, not a slot of the skill whose
 * key it shares. The placement's realignment by value leaves them out (logcasts.ts realignByValue: c703bd6824e1's early
 * rogue wave at 129.40 s after Arcane's logged dive at 129.29 s, taken for the plain wave's slot, put Tangtang's ultimate
 * at 122.47 s, its press logged at 125.47 s: six stares replay-only).
 */
export function triggerValueHits(data: GameData, fx: LogFixture): ReadonlySet<LogHit> {
  data = fixtureData(data, fx);
  return found(data, fx).hits;
}

function found(data: GameData, fx: LogFixture): { readonly firings: ValueFiring[]; readonly hits: ReadonlySet<LogHit> } {
  data = fixtureData(data, fx);
  const known = cache.get(fx);
  if (known?.data === data) return known;
  const all = findFirings(data, fx);
  const entry = { data, firings: all.filter((f) => !f.decorated), hits: new Set(all.map((f) => f.logged)) };
  cache.set(fx, entry);
  return entry;
}

/** valueFirings per fixture object (the placement asks once per trigger group). */
const cache = new WeakMap<LogFixture, { readonly data: GameData; readonly firings: ValueFiring[]; readonly hits: ReadonlySet<LogHit> }>();

/** Each value-fitted trigger hit, `decorated` where a logged decorated hit the trigger's `by` allows could have fired it. */
function findFirings(data: GameData, fx: LogFixture): (ValueFiring & { readonly decorated: boolean })[] {
  const out: (ValueFiring & { readonly decorated: boolean })[] = [];
  const decorated = (decorations: readonly string[]) => {
    const keys = new Set<string>();
    for (const b of fx.team) for (const s of effectiveKit(data, b)?.skills ?? []) {
      const finisher = data.skills[s.skillId]?.timing?.specification === 8;
      for (const h of s.hits) if (hitDecorations(h, finisher).some((d) => decorations.includes(d))) for (const e of h.events) keys.add(`${b.operator}|${e}`);
    }
    return fx.hits.filter((h) => keys.has(`${h.operator}|${h.event}`));
  };
  for (const b of fx.team) {
    const kit = effectiveKit(data, b);
    if (!kit) continue;
    const panel = computeStats(data, b);
    for (const t of kit.triggers) {
      if (t.on.event !== "hit" || !t.on.decorations?.length) continue;
      const fired = decorated(t.on.decorations);
      const skillId = triggerSkillId(kit.operator, t);
      for (const h of allActions(t.do).flatMap((a) => (a.kind === "hits" ? a.hits : []))) {
        const own = nominalScale(data, b, panel, skillId, h);
        if (own === null) continue;
        const others = kit.skills.flatMap((s) => s.hits.filter((x) => x.events.some((e) => h.events.includes(e))).map((x) => nominalScale(data, b, panel, s.skillId, x))).filter((x): x is number => x !== null);
        if (!others.length) continue;
        const low = Math.min(own, ...others);
        const lead = (Math.min(...(h.frames ?? [0])) + (t.delay ?? 0)) * (1000 / FPS);
        const logged = fx.hits.filter((x) => x.operator === kit.operator && h.events.includes(x.event));
        for (const lh of logged) {
          const decorated = fired.some((d) => d.t <= lh.t && d.t >= lh.t - DECORATED_MS);
          const peers = logged.filter((x) => x !== lh && Math.abs(x.t - lh.t) <= PEER_MS).map((x) => x.value);
          if (!peers.length) continue;
          const seen = lh.value / Math.min(...peers);
          const misfit = (scale: number) => Math.abs(Math.log(seen / (scale / low)));
          const best = Math.min(...others.map(misfit));
          if (misfit(own) < Math.log(VALUE_FIT) && misfit(own) < best) out.push({ owner: kit.operator, trigger: t, hit: h, logged: lh, fired: lh.t - lead, decorated });
        }
      }
    }
  }
  return out.sort((a, b) => a.fired - b.fired);
}

/**
 * The replay's event steps for the firings (replayrun.ts replayOnce, beside the targets' deaths): at each firing's
 * frame a landing with the trigger's decorations by the one its `by` names (the controlled operator for `controlled`,
 * else the owner), only that trigger running on it (no other trigger saw a hit: the dive hit nothing), and the trigger's
 * landings the placement gave that firing (its trigger group's cast there: the wave and the Riot Bringer Waterspouts)
 * pinned at their logged frames, as a placed cast's are (24956b97f14e: the spouts held by Arcane's ultimate stop and
 * Liino's combo slow-down, logged 1.1 s after the replay's kit frames would land them).
 */
export function valueFiringEvents(data: GameData, fx: LogFixture, assume?: Readings): { readonly frame: number; readonly event: ReplayEventStep }[] {
  data = fixtureData(data, fx);
  const key = JSON.stringify(assume ?? {});
  const known = eventCache.get(fx)?.get(key);
  if (known?.data === data) return known.events;
  const firings = valueFirings(data, fx);
  const placement = firings.length ? placeHits(data, fx, assume) : null;
  const events = firings.map((f) => {
    const frame = Math.max(0, Math.round((f.fired * FPS) / 1000));
    const decorations = f.trigger.on.event === "hit" ? (f.trigger.on.decorations ?? []) : [];
    const why = `${f.owner}'s ${f.trigger.id}, shown by its ${f.hit.id} at ${(f.logged.t / 1000).toFixed(2)} s (its value, no logged ${decorations.join("/")} hit)`;
    const event: ReplayEventStep = {
      words: `a firing the log shows by value (${why})`,
      why,
      operators: [f.owner],
      make: (st): BattleEvent => {
        const by = f.trigger.by === "controlled" || f.trigger.by === "anyone" ? st.controlled : f.owner;
        // At the frame it is made: the unaided run makes it as late as its ultimate, where a stare begun since counts.
        return { type: "hit", frame: st.frame, operator: by, skillId: `${by}_plunging_attack_end`, kind: "basic", element: "physical", finalStrike: decorations.includes("finalStrike"), finisher: decorations.includes("finisher"), dive: decorations.includes("dive"), controlled: by === st.controlled };
      },
      landings: placedLandings(fx, placement, f),
      only: (t) => t === f.trigger || t.id === f.trigger.id,
    };
    return { frame, event };
  });
  eventCache.set(fx, new Map([...(eventCache.get(fx) ?? []), [key, { data, events }]]));
  return events;
}

/** valueFiringEvents per fixture object and readings (each replay run asks again). */
const eventCache = new WeakMap<LogFixture, Map<string, { readonly data: GameData; readonly events: { readonly frame: number; readonly event: ReplayEventStep }[] }>>();

/**
 * The logged landings the placement gave a firing's trigger group (its cast within two frames of the firing plus the
 * trigger's delay), in time order, each at its logged frame; else the firing's own logged hit alone.
 */
function placedLandings(fx: LogFixture, placement: Placement | null, f: ValueFiring): EventLanding[] {
  const at = (h: LogHit, hitId: string): EventLanding => ({ trigger: f.trigger.id, hitId, frame: Math.round((h.t * FPS) / 1000), ref: String(fx.hits.indexOf(h)), ms: h.t });
  const start = f.fired + ((f.trigger.delay ?? 0) * 1000) / FPS;
  // The cast's start, or the firing its key's choice anchored it to (CastChoice `anchor`: a cast placed from a landing
  // the stops held, 2495's spouts at 44.87 s from the 42.21 s firing).
  const near = (ms: number | undefined) => ms !== undefined && Math.abs(ms - start) <= (2 * 1000) / FPS;
  const mine = placement ? [...placement.hits].filter(([, p]) => p.cast.operator === f.owner && p.cast.group === `trigger:${f.trigger.id}` && (near(p.cast.start) || (p.cast.chosen?.rule === "anchor" && near(p.cast.chosen.ref)))) : [];
  // The firing's own hit always (the placement may have put it on its ultimate's slot: 2495's wave at frame 196).
  const own = mine.some(([h]) => h === f.logged) ? [] : [[f.logged, f.hit.id] as const];
  const placed = mine.flatMap(([h, p]) => (p.hits[0] ? [[h, p.hits[0].id] as const] : []));
  return [...own, ...placed].sort(([a], [b]) => a.t - b.t).map(([h, id]) => at(h, id));
}
