// A logged fight's chance outcomes for the replay (TimelineScenario.loggedChoices; round 27, Purrchena). A kit trigger's
// `choose` rolls on the replay's chance stream (seed 1), so the replay's giftbox items and Prezzies were whatever that
// seed gave: replay-only bombs and Handicraft series beside logged ones it never landed (04d401ad257e: 7 replay-only
// Prezzie bombs, 19 Handicraft pulls), and any change to the casts before them (a cast more or less, its rolls) dealt
// them anew (99fb3c35fda2's Ambassador at 46.19 s, whose Arts Susceptibility and set DMG the log lists on teammates to
// 53.66 and 60.08 s, was rolled at seed 1 only with a second ultimate cast that was no press). Here each firing of a
// cast trigger with a `choose` reads its outcome from the operator's logged hits after the cast event: an option whose
// hits (an event only it has first) the log shows, else one whose hits it shows, else the option without hits (the
// giftbox's Yummy Dessert, a heal: no landing); an option that only gains a stack (Purrchena's ult_rolls: box_num) by
// how many landings of the hits that stack gates the log shows (her Ambassador's Specials, `ult_red` at least k).

import { allActions, computeStats, effectiveKit, FPS, triggerSkillId, type ChooseOption, type GameData, type KitHit, type KitTrigger, type Predicate, type TriggerAction } from "@efsim/engine";
import type { LogFixture } from "./zmdlogs.ts";
import type { ReplayEventStep } from "./replaysteps.ts";
import { cooldownMs } from "./logcasts.ts";
import { entityEvent } from "./entityevents.ts";
import { fixtureData } from "./fixturedata.ts";

/** One forced outcome (TimelineScenario.loggedChoices). */
export interface LoggedChoice {
  readonly owner: string;
  readonly trigger: string;
  readonly place: readonly number[];
  readonly from: number;
  readonly to: number;
  readonly option: number;
}

/** How far a firing's evidence reaches past its cast event when no later cast of the skill comes first (ms). */
const CHOICE_WINDOW_MS = 15000;
/** How far from the cast event (less before, the delay more after) the replay's run of the choose may be: an ultimate placed at its stop's start, 2.3 s before its event (frames). */
const CHOICE_SLACK_FRAMES = 3 * FPS;

/** The top-level `choose` actions of a trigger, in the order they run, with their places (triggerActionAt). */
function choosesOf(t: KitTrigger): { readonly place: readonly number[]; readonly options: readonly ChooseOption[] }[] {
  return t.do.flatMap((a, i) => (a.kind === "choose" ? [{ place: [i], options: a.options }] : []));
}

/** How many landings a kit hit makes: its literal count, else its frames. */
const landingsOf = (h: KitHit): number => (typeof h.count === "number" ? h.count : (h.frames?.length ?? 1));

/** Each logged event an option's hits are keyed as, with how many landings one run of the option makes of it. */
function directEvents(o: ChooseOption): Map<string, number> {
  const out = new Map<string, number>();
  for (const a of allActions(o.do)) {
    if (a.kind !== "hits") continue;
    for (const h of a.hits) for (const e of h.events) out.set(e, (out.get(e) ?? 0) + (landingsOf(h)));
  }
  return out;
}

/** The stacks an option gains by a literal positive amount (ult_rolls' box_num). */
function gainedStacks(o: ChooseOption): string[] {
  return allActions(o.do).flatMap((a: TriggerAction) => (a.kind === "gain" ? a.gains.filter((g) => typeof g.amount === "number" && g.amount > 0).map((g) => g.stack) : []));
}

/** The events of the hits a trigger of the same skill (this one too) gates on `stack` being at least some count. */
function gatedEvents(triggers: readonly KitTrigger[], t: KitTrigger, stack: string): Map<string, number> {
  const out = new Map<string, number>();
  const gates = (p: Predicate | undefined): boolean => p !== undefined && "stack" in p && p.stack === stack && p.atLeast !== undefined;
  for (const s of triggers) {
    if (s.skill === undefined || s.skill !== t.skill) continue;
    // One gated action's landings per count (the Ambassador's one hit for each of ult_red ≥ 1, 2, 3).
    for (const a of allActions(s.do)) if (a.kind === "hits" && gates(a.if)) for (const h of a.hits) for (const e of h.events) out.set(e, Math.max(out.get(e) ?? 0, landingsOf(h)));
  }
  return out;
}

/** The forced outcomes of every cast trigger's chooses in a fixture (above). */
export function loggedChoices(data: GameData, fx: LogFixture): LoggedChoice[] {
  data = fixtureData(data, fx);
  const out: LoggedChoice[] = [];
  for (const build of fx.team) {
    const kit = effectiveKit(data, build);
    if (!kit) continue;
    const panel = computeStats(data, build);
    for (const t of kit.triggers) {
      if (t.on.event !== "cast" || !t.on.skills?.length) continue;
      const chooses = choosesOf(t);
      if (chooses.length === 0) continue;
      const skills = t.on.skills;
      // The presses: the operator's cast events of the skills, not an entity's (entityevents.ts) nor one within the
      // skill's cooldown of the last press kept (an ultimate's repeated events).
      const presses: number[] = [];
      for (const c of fx.casts ?? []) {
        if (c.operator !== build.operator || !skills.includes(c.skill) || entityEvent(data, fx, c)) continue;
        const last = presses.at(-1);
        if (last !== undefined && c.t - last < cooldownMs(data, build, panel, c.skill)) continue;
        presses.push(c.t);
      }
      const evidence = chooses.map((ch) =>
        ch.options.map((o) => {
          const direct = directEvents(o);
          if (direct.size) return { events: direct, gains: false };
          const gated = new Map(gainedStacks(o).flatMap((s) => [...gatedEvents(kit.triggers, t, s)]));
          return { events: gated, gains: gated.size > 0 };
        }),
      );
      const all = new Set(evidence.flatMap((ev) => ev.flatMap((o) => [...o.events.keys()])));
      if (all.size === 0) continue;
      presses.forEach((at, i) => {
        const until = Math.min(presses[i + 1] ?? Infinity, at + CHOICE_WINDOW_MS);
        // Every landing of the operator's in the window by event (counts), those an option tells by (seen, used up).
        const counts = new Map<string, number>();
        for (const h of fx.hits) if (h.operator === build.operator && h.t >= at && h.t < until) counts.set(h.event, (counts.get(h.event) ?? 0) + 1);
        const seen = new Map([...counts].filter(([e]) => all.has(e)));
        const from = Math.round((at * FPS) / 1000) - CHOICE_SLACK_FRAMES;
        const to = Math.round((at * FPS) / 1000) + (t.delay ?? 0) + CHOICE_SLACK_FRAMES;
        // A stack's count the log shows (ult_red: the Ambassadors), by its sibling triggers' gated hits: a choose
        // gated on it runs only where that count lets it (ult_prezzies' Prezzie k is a choose while ult_red < k).
        const shownCount = (stack: string): number | undefined => {
          const gated = gatedEvents(kit.triggers, t, stack);
          return gated.size ? Math.max(...[...gated].map(([e, per]) => Math.round((counts.get(e) ?? 0) / per))) : undefined;
        };
        const runs = (p: Predicate | undefined): boolean => {
          if (p === undefined || !("stack" in p)) return true;
          const n = shownCount(p.stack);
          return n === undefined || ((p.atLeast === undefined || n >= p.atLeast) && (p.below === undefined || n < p.below));
        };
        // A stack-gaining choose (ult_rolls' three rolls): the first n gain, n the gated hits' landings over each's count.
        const gainedSoFar = new Map<string, number>();
        chooses.forEach((ch, k) => {
          if (!runs(t.do[ch.place[0] as number]?.if)) return;
          const ev = evidence[k] as { events: Map<string, number>; gains: boolean }[];
          const gainer = ev.findIndex((o) => o.gains);
          const empty = ev.findIndex((o) => o.events.size === 0);
          let option: number | undefined;
          if (gainer >= 0 && empty >= 0) {
            const gated = ev[gainer] as { events: Map<string, number> };
            const n = Math.max(...[...gated.events].map(([e, per]) => Math.round((seen.get(e) ?? 0) / per)));
            const key = [...gated.events.keys()].join("|");
            const so = gainedSoFar.get(key) ?? 0;
            option = so < n ? gainer : empty;
            if (option === gainer) gainedSoFar.set(key, so + 1);
          } else {
            const others = (j: number) => new Set(ev.flatMap((o, x) => (x === j ? [] : [...o.events.keys()])));
            // The seen events of option j that tell it: those only it has (own), else any.
            const telling = (j: number, own: boolean) => [...(ev[j] as { events: Map<string, number> }).events.keys()].filter((e) => (seen.get(e) ?? 0) > 0 && (!own || !others(j).has(e)));
            let used: string[] = [];
            option = ev.findIndex((_, j) => (used = telling(j, true)).length > 0);
            if (option < 0) option = ev.findIndex((_, j) => (used = telling(j, false)).length > 0);
            if (option < 0 && empty >= 0) [option, used] = [empty, []];
            // The landings this run accounts for: of the events that told it (a Handicraft series, not the bomb its
            // option makes once a Handicraft is out).
            if (option >= 0) for (const e of used) seen.set(e, Math.max(0, (seen.get(e) ?? 0) - ((ev[option] as { events: Map<string, number> }).events.get(e) ?? 1)));
          }
          if (option !== undefined && option >= 0) out.push({ owner: build.operator, trigger: t.id, place: ch.place, from, to, option });
        });
      });
    }
  }
  return out;
}

// A logged fight's pickups (round 32, Kay's touch salvages, G1). A pickup is a kit trigger on the hit of a skill no kit
// casts or fires (an ability entity's aura: Kay's thrown weapon runs chr_0040_sweetpie_combo_skill_weapon_leave_abilityrange,
// whose AuraAction salvages it when the controlled operator walks onto it): it never fires in a simulation, and when the
// player walked there no log records but by what the pickup gives. Each logged start (`since`) of a game buff its kit
// buffs stand for that no cast of the owner's explains (a cast trigger of the owner making the same kit buff, its skill's
// cast event or logged hit within PICKUP_CAST_MS: Kay's battle skill salvages at its frames 3 / 9 / 15) is a firing.

/** A pickup the log shows by the start of a buff it gives. */
export interface LoggedPickup {
  readonly owner: string;
  readonly trigger: KitTrigger;
  /** The skill the trigger listens to (the event's). */
  readonly skillId: string;
  /** The logged start (ms). */
  readonly at: number;
  /** The game buff whose start shows it. */
  readonly gameBuff: string;
}

/** How far (ms) from a cast of a skill whose own cast trigger makes the buff a logged start is that cast's (scripts/probes/kay/touch-salvages.ts: 33 of 37 salvages within 1.5 s of a battle skill). */
const PICKUP_CAST_MS = 1500;

/** The pickups (above), in time order. */
export function loggedPickups(data: GameData, fx: LogFixture): LoggedPickup[] {
  data = fixtureData(data, fx);
  const kits = fx.team.flatMap((b) => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  const cast = new Set(kits.flatMap((k) => [...k.skills.map((s) => s.skillId), ...k.triggers.map((t) => triggerSkillId(k.operator, t))]));
  const out: LoggedPickup[] = [];
  for (const kit of kits) {
    for (const t of kit.triggers) {
      if (t.on.event !== "hit" || !t.on.skills?.length || t.on.skills.some((s) => cast.has(s))) continue;
      const made = new Set(allActions(t.do).flatMap((a) => (a.kind === "buff" && a.buff !== undefined ? [a.buff] : [])));
      for (const buff of made) {
        const gameBuff = kit.buffs.find((b) => b.id === buff)?.gameBuff;
        if (!gameBuff) continue;
        // The owner's casts that make the buff themselves: their skills' cast events and logged hits.
        const skills = new Set(kit.triggers.filter((x) => x !== t && x.on.event === "cast" && allActions(x.do).some((a) => a.kind === "buff" && a.buff === buff)).flatMap((x) => (x.on.event === "cast" ? (x.on.skills ?? []) : [])));
        const keys = new Set(kit.skills.filter((s) => skills.has(s.skillId)).flatMap((s) => s.hits.flatMap((h) => h.events)));
        const casts = [...(fx.casts ?? []).filter((c) => c.operator === kit.operator && skills.has(c.skill)).map((c) => c.t), ...fx.hits.filter((h) => h.operator === kit.operator && keys.has(h.event)).map((h) => h.t)];
        const starts = new Set<number>();
        for (const h of fx.hits) for (const e of h.effects) if (e.buff === gameBuff && e.since !== undefined) starts.add(e.since);
        for (const at of starts) if (!casts.some((c) => Math.abs(c - at) <= PICKUP_CAST_MS)) out.push({ owner: kit.operator, trigger: t, skillId: t.on.skills[0] as string, at, gameBuff });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * The replay's event steps for the pickups (replayrun.ts replayOnce, beside the targets' deaths and the value
 * firings): at each logged start's frame a hit of the pickup's skill by the controlled operator (the one who walks onto
 * it), only that trigger running on it.
 */
export function loggedPickupEvents(data: GameData, fx: LogFixture): { readonly frame: number; readonly event: ReplayEventStep }[] {
  data = fixtureData(data, fx);
  return loggedPickups(data, fx).map((p) => {
    const frame = Math.max(0, Math.round((p.at * FPS) / 1000));
    const why = `${p.owner}'s ${p.trigger.id}, shown by ${p.gameBuff} starting at ${(p.at / 1000).toFixed(2)} s with no cast of hers that makes it`;
    const event: ReplayEventStep = {
      words: `a pickup the log shows by its buff (${why})`,
      why,
      operators: [p.owner],
      make: (st) => ({ type: "hit", frame, operator: st.controlled, skillId: p.skillId, kind: "none", element: "physical", finalStrike: false, finisher: false, controlled: true }),
      landings: [],
      only: (t) => t === p.trigger || t.id === p.trigger.id,
    };
    return { frame, event };
  });
}
