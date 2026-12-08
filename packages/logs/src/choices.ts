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

import { allActions, computeStats, effectiveKit, FPS, type ChooseOption, type GameData, type KitHit, type KitTrigger, type OperatorKit, type Predicate, type TriggerAction } from "@efsim/engine";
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
      if (t.on.event === "buffTick") {
        out.push(...reachChoices(fx, build.operator, kit, t));
        continue;
      }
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

// Round 61 (Liino; kit assumption liino-soundwave-reach): a ticking kit buff whose ticks the log records as cast events
// (KitBuff.ticksLoggedAs: her Vocalist Stance's soundwaves) and whose tick trigger's `choose` picks whom a heal reaches
// (an option healing the team, one healing the controlled operator, one healing nobody). The heal shows where a heal of
// the owner's gives the healed teammate a game buff (an owner's trigger on `heal` buffing its eventSubject: her weapon's
// Medicant, a listed layer with its own `since`): per tick, each teammate whose hits would show a layer (a hit up to
// REACH_SEEN_MS after it) gained one or not, a `since` within REACH_FLIGHT_MS of the tick. Two or more gained: the team
// option; one: the controlled one; none: nobody. A tick no teammate would show stays rolled.

/** How far after a tick its heal's buff may start (ms): the soundwave's flight (scripts/probes/liino/soundwave-reach.ts: 95% within 1 s). */
const REACH_FLIGHT_MS = 1500;
/** How long after a tick a teammate's hit still shows a layer it gained (ms; Medicant's layers last 20 s). */
const REACH_SEEN_MS = 15000;
/** How far from the logged tick (frames) the replay's tick may be: under half her ticks' least logged gap, 3.0 s. */
const REACH_SLACK_FRAMES = 40;

/**
 * A tick trigger's reach chooses the log can decide (reachChoices, without a fixture): the tick buff's logged cast
 * event, each choose with a team, a controlled and a no-heal option (their places), and the game buffs the owner's heals
 * give the healed operator; else why not. Pass the effective kit (engine effectiveKit: the worn equipment's triggers
 * merged): the heal trigger whose buff the listing shows may be the weapon's (Liino's stance_song: wpn_lance_0014,
 * wpn_sword_0023), so an operator's own kit can say "no heal trigger" where a build's weapon makes the log decide.
 */
function reachSetup(kit: Pick<OperatorKit, "buffs" | "triggers">, t: KitTrigger): { readonly loggedAs: string; readonly chooses: readonly { readonly place: readonly number[]; readonly team: number; readonly controlled: number; readonly none: number }[]; readonly shown: ReadonlySet<string> } | { readonly not: string } {
  if (t.on.event !== "buffTick") return { not: "not a tick trigger" };
  const tickBuff = t.on.buff;
  const loggedAs = kit.buffs.find((b) => b.id === tickBuff)?.ticksLoggedAs;
  if (!loggedAs) return { not: `its tick buff ${tickBuff} has no ticksLoggedAs (the log records no event per tick)` };
  const reachOf = (o: ChooseOption): "team" | "controlled" | "none" | undefined => {
    const targets = new Set(allActions(o.do).flatMap((a) => (a.kind === "heal" ? [a.target] : [])));
    return targets.size === 0 ? "none" : targets.size === 1 && (targets.has("team") || targets.has("controlled")) ? ([...targets][0] as "team" | "controlled") : undefined;
  };
  const chooses = choosesOf(t).flatMap((ch) => {
    const reach = ch.options.map(reachOf);
    const at = (r: string) => reach.indexOf(r as "team");
    return at("team") >= 0 && at("controlled") >= 0 && at("none") >= 0 ? [{ place: ch.place, team: at("team"), controlled: at("controlled"), none: at("none") }] : [];
  });
  if (chooses.length === 0) return { not: "no choose of a team heal, a controlled operator's heal and none (the reach the listing tells)" };
  // The game buffs the owner's heals give the healed operator.
  const shown = new Set(kit.triggers.flatMap((h) => (h.on.event === "heal" ? allActions(h.do).flatMap((a) => (a.kind === "buff" && a.to === "eventSubject" ? [kit.buffs.find((b) => b.id === a.buff)?.gameBuff ?? ""] : [])) : [])).filter((g) => g !== ""));
  if (shown.size === 0) return { not: "no heal trigger of the owner's gives the healed operator a game buff the log lists" };
  return { loggedAs, chooses, shown };
}

function reachChoices(fx: LogFixture, owner: string, kit: OperatorKit, t: KitTrigger): LoggedChoice[] {
  const setup = reachSetup(kit, t);
  if ("not" in setup) return [];
  const { loggedAs, chooses, shown } = setup;
  const teammates = fx.team.map((m) => m.operator).filter((o) => o !== owner);
  const sinces = new Map(teammates.map((o) => [o, fx.hits.filter((h) => h.operator === o).flatMap((h) => h.effects.filter((e) => shown.has(e.buff) && e.since !== undefined).map((e) => e.since as number))]));
  // A log that lists none of them (1d9198480e75: none of her buffs) shows nothing.
  if (![...sinces.values()].some((s) => s.length > 0)) return [];
  const out: LoggedChoice[] = [];
  for (const c of fx.casts ?? []) {
    if (c.operator !== owner || c.skill !== loggedAs) continue;
    const seen = teammates.filter((o) => (sinces.get(o) ?? []).some((s) => s >= c.t - 50 && s <= c.t + REACH_FLIGHT_MS) || fx.hits.some((h) => h.operator === o && h.t > c.t + REACH_FLIGHT_MS && h.t < c.t + REACH_SEEN_MS));
    if (seen.length === 0) continue;
    const gained = seen.filter((o) => (sinces.get(o) ?? []).some((s) => s >= c.t - 50 && s <= c.t + REACH_FLIGHT_MS)).length;
    // One teammate seen and reached: the team's heal or the controlled one's alike.
    if (gained === 1 && seen.length === 1) continue;
    const frame = Math.round((c.t * FPS) / 1000);
    for (const ch of chooses) out.push({ owner, trigger: t.id, place: ch.place, from: frame - REACH_SLACK_FRAMES, to: frame + REACH_SLACK_FRAMES, option: gained >= 2 ? ch.team : gained === 1 ? ch.controlled : ch.none });
  }
  return out;
}

/**
 * Whether the log check decides a kit `choose` from the log or it rolls (the round-61-liino report point 1: a choose on
 * a tick trigger rolled, and its outcomes' kit buffs, clocks of the hidden holds, moved 22 logs before a word said so):
 * `cast`: a cast trigger's top-level choose with an option whose hits (or the hits a stack it gains gates) are logged
 * events, read per press by loggedChoices; `tick`: a tick trigger's reach choose read from the listing (reachChoices,
 * where a teammate's listing shows it; a tick no teammate shows still rolls); `rolls`: any other, on the replay's
 * chance stream. The same tests loggedChoices makes, without a fixture: whether a fight's log has the evidence is the
 * fight's.
 */
export interface ChooseDecision {
  readonly trigger: string;
  /** The choose's place in the trigger's actions (`do[2]`, `do[1].options[0].do[0]`). */
  readonly where: string;
  readonly decided: "cast" | "tick" | "rolls";
  readonly why: string;
}

/** What a rolling choose costs the log check, for the lines that print one (efsim kit, lint:changed). */
export const ROLLS_WORDS = "rolls in the log check (the replay's chance stream): its outcomes' kit buffs become clocks of the hidden holds and its draws move with any change before them (measure's \"Rolls the log doesn't decide\"): make it log-decided first, or measure it knowing so";

/**
 * Every `choose` of a kit trigger (nested ones too) with whether the log decides it (ChooseDecision). Pass the
 * effective kit (engine effectiveKit: the worn equipment's triggers merged): an operator's own kit can say `rolls` where
 * a build's weapon makes the log decide (a tick choose's heal trigger in the weapon's kit, reachSetup; `efsim kit
 * --chooses` tries each equipment kit and names the ones that do; the round-62-views-kit-checks report point 5).
 */
export function chooseDecisions(kit: Pick<OperatorKit, "buffs" | "triggers">, t: KitTrigger): ChooseDecision[] {
  const out: ChooseDecision[] = [];
  const walk = (actions: readonly TriggerAction[], at: string, top: boolean) =>
    actions.forEach((a, i) => {
      const where = `${at}[${i}]`;
      if (a.kind !== "choose") return;
      out.push({ trigger: t.id, where, ...decide(top ? i : undefined) });
      a.options.forEach((o, j) => walk(o.do, `${where}.options[${j}].do`, false));
    });
  const decide = (top: number | undefined): Pick<ChooseDecision, "decided" | "why"> => {
    if (top === undefined) return { decided: "rolls", why: "a choose inside another choose's option: loggedChoices reads a trigger's top-level chooses only" };
    if (t.on.event === "cast" && t.on.skills?.length) {
      // loggedChoices' evidence: an option's own hits' events, else the hits a stack it gains gates; it decides every
      // top-level choose of the trigger once any option of any of them has some.
      const shows = (o: ChooseOption) => directEvents(o).size > 0 || gainedStacks(o).some((s) => gatedEvents(kit.triggers, t, s).size > 0);
      const ch = choosesOf(t).find((c) => c.place[0] === top);
      if (!choosesOf(t).some((c) => c.options.some(shows))) return { decided: "rolls", why: "a cast trigger whose chooses' options log no hit of their own (nor gain a stack whose gated hits are logged): no hit tells an outcome" };
      if ((ch?.options ?? []).some(shows)) return { decided: "cast", why: "the log decides it: per press of its skill, the option whose hits the operator's logged hits after the cast event show (choices.ts loggedChoices)" };
      return { decided: "cast", why: "the log decides it as its first option on every press (no option of it logs a hit, so loggedChoices takes the first without hits, the trigger's other chooses giving the evidence)" };
    }
    if (t.on.event === "buffTick") {
      const setup = reachSetup(kit, t);
      if ("not" in setup) return { decided: "rolls", why: `a tick trigger's choose the listing can't tell: ${setup.not}` };
      return setup.chooses.some((c) => c.place[0] === top) ? { decided: "tick", why: `the log decides it where a teammate's listed ${[...setup.shown].join(", ")} starts after a logged ${setup.loggedAs} (choices.ts reachChoices); a tick no teammate shows rolls` } : { decided: "rolls", why: "a tick trigger's choose that isn't a team, controlled or no-heal reach" };
    }
    return { decided: "rolls", why: `a trigger on ${t.on.event}: loggedChoices reads only a cast trigger's chooses and a logged tick's reach` };
  };
  walk(t.do, "do", true);
  return out;
}

/** A ChooseDecision as a line: where, whether the log decides it, why. */
export function chooseDecisionLine(d: ChooseDecision): string {
  return `${d.trigger} ${d.where}: ${d.decided === "rolls" ? `${ROLLS_WORDS} (${d.why})` : `log-decided (${d.decided}): ${d.why}`}`;
}

// A logged fight's pickups (round 32, Kay's touch salvages, G1). A pickup is a kit trigger on TriggerOn `pickup` (since
// round 31, the round-32-kay report point 2; before, a hit of a skill no kit casts, a convention nothing named): an
// ability entity's aura (Kay's thrown weapon runs chr_0040_sweetpie_combo_skill_weapon_leave_abilityrange, whose
// AuraAction salvages it when the controlled operator walks onto it). It never fires in a simulation, and when the
// player walked there no log records but by what the pickup gives. Each logged start (`since`) of a game buff its kit
// buffs stand for that no cast of the owner's explains (a cast trigger of the owner making the same kit buff, its skill's
// cast event or logged hit within PICKUP_CAST_MS: Kay's battle skill salvages at its frames 3 / 9 / 15) is a firing.

/** A pickup the log shows by the start of a buff it gives. */
export interface LoggedPickup {
  readonly owner: string;
  readonly trigger: KitTrigger;
  /** The entity (an aura's skill or entity id) whose pickup the trigger listens to (TriggerOn pickup's). */
  readonly entity: string;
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
  const out: LoggedPickup[] = [];
  for (const kit of kits) {
    for (const t of kit.triggers) {
      if (t.on.event !== "pickup") continue;
      const entity = t.on.entity;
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
        for (const at of starts) if (!casts.some((c) => Math.abs(c - at) <= PICKUP_CAST_MS)) out.push({ owner: kit.operator, trigger: t, entity, at, gameBuff });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * The replay's event steps for the pickups (replayrun.ts replayOnce, beside the targets' deaths and the value
 * firings): at each logged start's frame a pickup of the trigger's entity by the controlled operator (the one who walks onto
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
      make: (st) => ({ type: "pickup", frame, operator: st.controlled, entity: p.entity }),
      landings: [],
      only: (t) => t === p.trigger || t.id === p.trigger.id,
    };
    return { frame, event };
  });
}
