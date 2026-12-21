// What one replay of a logged fight records as it goes (replayrun.ts replayOnce fills it, step by step): each kit
// buff's and game buff's instances per recipient, the Stagger windows, the traces of the kit buffs and enemy statuses
// asked for, and the slow-downs the timeline applied. Its own module (improvement round 8: the replay's rules and its
// views were one 800-line closure, so a view's new field locked out every rule change in buffreplay.ts): a view's new
// output is an edit here, not in the replay's run.

import { activeAt, everyTarget, reaches, type ActiveBuff, type EventSource, type TimelineState } from "@efsim/engine";

/**
 * How sure the replay is of when its buffs start and end. A start is a
 * logged landing's (or a trigger's on one), within REPLAY_EDGE_MS. An end by
 * expiry is less sure the longer the instance lasted: the timeline extends
 * buffs by every time stop in full and doesn't model hit-stop, and the logs
 * disagree with both (4e5e1390085e: Estella's Physical Susceptibility, 9 s,
 * lasts 10.1 s in the log across her ultimate's 1.8 s time stop and 10.0 s
 * without one; Gilberta's weapon buff, 15 s, 16.1 s and 16.15 s), so it gets
 * REPLAY_EXPIRY_SLACK of the instance's life on top. Within that of a change
 * in the replay's count the replay doesn't decide, and the log's listing
 * stands.
 */
export const REPLAY_EDGE_MS = 500;
export const REPLAY_EXPIRY_SLACK = 0.1;

/** One replayed instance of a kit buff reaching an operator, in frames; `expired`: it ran out (not ended or replaced early). */
export interface Instance {
  readonly start: number;
  readonly end: number;
  readonly expired: boolean;
}

/** A kit buff's instance at a recipient (ReplayRecord.kitInstances), with the instance an application replaced, if one did. */
export interface KitInstance extends Instance {
  /** The start (frames) of the instance at this recipient that this one's application ended (a refresh in the replay). */
  readonly replaces?: number;
}

/** A change in a buff's replayed instances at an operator: when, by how many, and how sure (± frames). */
export interface Change {
  readonly frame: number;
  readonly delta: number;
  readonly slack: number;
}

/**
 * A kit buff as the replay's records key it: `owner:id` (chr_0016_laevat:twilight), the owner an operator's id. The
 * same key under several names: BuffReplay.kitWindows' `key`, kitBuffNearChange's `kitBuff`, BuffTrace.buff,
 * ReplayOptions.trace, ReplayRecord.kitInstances (with `|operator`). clockview.ts kitBuffKey makes one from a name
 * (round 56, the round-54-views-records report point 1).
 */
export type KitBuffKey = string;

/**
 * One replayed instance of a kit buff at an operator, in ms (BuffReplay.kitWindows), made of frames (`ms × FPS / 1000`
 * is the replay's whole frame). Its three ends (the round-64-log-views report point 4: `hits --layers --sources` took
 * three attempts to read them):
 * - ran out: `expired`, `end` its expiry;
 * - replaced by a later application at the same operator (a refresh): not `expired`, and the next window's `replaces`
 *   is this one's start (its `end` is where the recorder first saw it gone, as below);
 * - ended otherwise (used up by a consuming cast, purged, its target lost, the replay cut): not `expired`, no window
 *   replacing it.
 */
export interface KitWindow {
  readonly start: number;
  /**
   * The frame (in ms) the instance stopped counting: its expiry where it ran out; otherwise the first state sample
   * (replayrecord.ts replayRecorder `sample`: at the logged hits and REPLAY_EDGE_MS either side) without it. A use-up
   * removes a layer at the consuming cast's press, so a consumed layer's window ends at or after the press, before
   * the cast's own landing as a rule (the sample REPLAY_EDGE_MS before its logged hit): compare it with the press frame
   * (a landing's cast: LandedHit.cast, an index into `stateAt(…).casts`, whose `frame` is the press), never the
   * landing's (`Infinity`: still open at the fight's end).
   */
  readonly end: number;
  /** It ran out by its own clock (`end` its expiry); false for a refresh, a use-up, a purge or a cut. */
  readonly expired: boolean;
  /** Its application's frame (ActiveBuff.appliedAt: the instance's identity in BuffReplay.traces); a replay's windows always have it. */
  readonly appliedAt?: number;
  /**
   * Where an application in the replay ended an instance at the operator and took its place (a refresh): that
   * instance's start (ms). The log keeps a refreshed run's `since`; the replay starts a new window, so this is the
   * chain the log shows as one run.
   */
  readonly replaces?: number;
}

/**
 * What a replay step was, for a reader that splits the steps by kind (gatingview.ts stepKind; round 56, the
 * round-54-views-records report point 2: it read the printed words with a regex): a cast's operator and skill; a placed
 * hidden hold (`atBreak`: the hold at a Stagger break, placed before the break's ms); the log's Stagger steps (its
 * recovery, bars, calm hit, listing); a whole-game pause; a battle event the log shows (its words); time passing to the
 * next sample. replaysteps.ts stepCause makes it beside stepWords.
 */
export type StepCause =
  | { readonly kind: "cast"; readonly operator: string; readonly skillId: string }
  | { readonly kind: "hold"; readonly atBreak?: true }
  | { readonly kind: "stagger" }
  | { readonly kind: "pause" }
  | { readonly kind: "event" }
  | { readonly kind: "sample" };

/** One change of a traced kit buff (ReplayOptions.trace) at a step of the replay: frames. */
export interface BuffTrace {
  /** `owner:id` and the recipient-independent instance (its start frame). */
  readonly buff: string;
  readonly appliedAt: number;
  /**
   * The step's frame and what it was (a cast, the log's Stagger steps, or time passing to a sample): `step` its words
   * to print (stepWords), `cause` the same as a record to split by (stepCause).
   */
  readonly frame: number;
  readonly step: string;
  readonly cause: StepCause;
  /**
   * Its expiry before and after the step (null: it didn't exist / is gone). The state is sampled after each step, so a
   * buff that ran out between two steps shows gone at the later step's frame with `from` its expiry (`from <= frame`):
   * it ran out then, the step didn't cut it (round 6: `zmdlogs clock` first read such an end as a cut).
   */
  readonly from: number | null;
  readonly to: number | null;
  /**
   * On an instance's first trace (`from` null): its modifiers' and attributes' values as the replay resolved them, the
   * numbers the log lists for it (`zmdlogs clock` pairs an instance with the log's run of that value: round 16, the
   * arcane-will report point 2, two kit buffs logged under one common name).
   */
  readonly values?: readonly number[];
}

/**
 * One change of a traced kit trigger's state (ReplayOptions.trace `trigger:<owner:id>`, `zmdlogs replay --trace-trigger`;
 * backlog after round 11 point 11: de6a's Swordmancer ready frame took a stderr print in clock.ts): its ready frame and
 * firing count before and after a step (null: it hadn't fired). A count that rises is a firing; a ready frame that
 * moves without one is its cooldown held (a stop, a hidden hold, a world clock's shift). `key` is the engine's
 * (TimelineState.triggerState: `owner:id`, `owner:id:subject` for a per-subject cooldown).
 */
export interface TriggerTrace {
  readonly key: string;
  readonly frame: number;
  readonly step: string;
  readonly from: { readonly readyAt: number; readonly count: number; readonly world: boolean } | null;
  readonly to: { readonly readyAt: number; readonly count: number; readonly world: boolean };
}

/**
 * One change of a traced kit stack's value (ReplayOptions.trace `stack:<owner:stack>`, `zmdlogs replay --trace-stack`;
 * round 16, the batched-landings report point 3: Pogranichnik's bank read from trigger firings and buff lengths, a
 * shortfall nearly chased that wasn't there): its value before and after a step (null: not set).
 */
export interface StackTrace {
  readonly operator: string;
  readonly stack: string;
  readonly frame: number;
  readonly step: string;
  readonly from: number | null;
  readonly to: number | null;
}

/**
 * One change of an operator's combo windows (ReplayOptions.trace `window:<operator>`, `zmdlogs replay --windows`;
 * round 24, the combo-windows report point 1: what opened a window, when, or why it stayed shut took three views and a
 * kit read per INSIDE line) at a step: per window key (timing.ts windowKey: the operator, or `operator>skill` for a
 * window of its own), the window before and after (TimelineState.comboWindow; null: none), the latest event its
 * openCombo saw (TimelineState.comboTrigger: also when the cooldown kept the window shut), and the ready frames of the
 * operator's skills that changed (TimelineState.readyAt). An openCombo whose event has no source (windowSourceOf) and
 * that the cooldown kept out leaves no trace: the engine records nothing then.
 */
export interface WindowTrace {
  readonly key: string;
  readonly frame: number;
  readonly step: string;
  readonly from: TracedWindow | null;
  readonly to: TracedWindow | null;
  /** The latest openCombo event seen, where it changed in the step (its frame and source). */
  readonly trigger?: { readonly frame: number; readonly source: string };
  /**
   * Where the window opened or moved in the step: the ids of the operator's kit triggers that fired in it
   * (TimelineState.triggerState's counts), its openCombo trigger among them: the opener of a window with no source
   * (round 47: 81 of Liino's 158 unused windows had none; gatesview.ts windowOpener).
   */
  readonly fired?: readonly string[];
  /** The operator's skills whose ready frame changed in the step: from (null: never cast) and to. */
  readonly ready?: readonly { readonly skillId: string; readonly from: number | null; readonly to: number }[];
}

/** A combo window as a trace sees it (frames): its opening, end, count and source (`whileBuff`: it lasts while that buff does). */
export interface TracedWindow {
  readonly from: number;
  readonly until: number;
  readonly count: number;
  readonly source?: string;
  readonly whileBuff?: string;
  /** The kit trigger whose openCombo opened or last refreshed it (TimelineState.comboWindow `by`; round 48). */
  readonly by?: string;
  /** A press ran in it, which (engine assumption combo-window-press `kept`) left it open to its end (TimelineState.comboWindow `pressed`). */
  readonly pressed?: true;
  /** The log replay opened it for a logged press that found it shut, no game event (TimelineState.comboWindow `forced`; round 54). */
  readonly forced?: true;
}

/** An event source in words (an infliction's element, a physical status). */
export const sourceWords = (x: EventSource): string => (x.kind === "infliction" ? `${x.element} infliction` : x.status);

/** Whether a combo window key (TimelineState.comboWindow) is an operator's: its own window or one of its skills'. */
const windowOf = (op: string, key: string) => key === op || key.startsWith(`${op}>`);

/** Whether a triggerState key is one a `trigger:` trace asks for: `owner:id` (and its per-subject keys), or `id` for any owner. */
export function tracesTrigger(spec: string, key: string): boolean {
  if (key.includes("@")) return false;
  if (spec.includes(":")) return key === spec || key.startsWith(`${spec}:`);
  return key.split(":")[1] === spec;
}

/** An enemy status as a trace sees it (frames): its level or stacks, application and expiry, and a held ramp's end. */
export interface TracedStatus {
  readonly level: number;
  /** The status's application (absent for Vulnerable, which has none): it moves with every stop that holds its ramp. */
  readonly appliedAt?: number;
  readonly expiresAt: number;
  /** Corrosion's ramp held until then (ActiveStatus.rampHeld), standing at `elapsed` frames. */
  readonly rampHeld?: { readonly until: number; readonly elapsed: number };
}

/**
 * One change of a traced enemy status (ReplayOptions.trace `status:<status>`) at a step of the replay: its applier's
 * instance before and after the step (null: none). Keyed by status and applier, not by application: a hold moves
 * appliedAt (timeline/clock.ts shiftEnemy), so a moved application here is a hold, not a new one (round 8: 4d60's
 * Corrosion at 73.65 s, d774's Electrification).
 */
export interface StatusTrace {
  /** `corrosion`, `vulnerable`, a physical or control status. */
  readonly status: string;
  readonly operator: string;
  readonly frame: number;
  readonly step: string;
  readonly from: TracedStatus | null;
  readonly to: TracedStatus | null;
}

/**
 * A slow-down the replay's timeline applied (TimelineState.slowdowns as each step left them: a reset's cut shortens one,
 * an end or a jump never starts one), frames; `operator` the caster it doesn't hold.
 */
export interface AppliedStop {
  readonly start: number;
  readonly scales: readonly number[];
  readonly operator: string | null;
  readonly ultimate: boolean;
  readonly priority?: number;
}

/** One replay's record (replayRecorder's finish). */
export interface ReplayRecord {
  /** Per game buff and operator (`gameBuff|operator`): its instances (summed over the kit buffs standing for it). */
  readonly instances: ReadonlyMap<string, readonly Instance[]>;
  /** Every kit buff's instances per recipient (`owner:id|operator`: a KitBuffKey and the recipient). */
  readonly kitInstances: ReadonlyMap<string, readonly KitInstance[]>;
  readonly staggerWindows: readonly Instance[];
  readonly traces: readonly BuffTrace[];
  readonly statusTraces: readonly StatusTrace[];
  readonly triggerTraces: readonly TriggerTrace[];
  readonly stackTraces: readonly StackTrace[];
  readonly windowTraces: readonly WindowTrace[];
  readonly appliedStops: readonly AppliedStop[];
  readonly changes: ReadonlyMap<string, readonly Change[]>;
  readonly kitChanges: ReadonlyMap<string, readonly Change[]>;
}

/** What a recorder needs of the replay: the decided kit buffs, the team, what to trace, the Stagger's length (frames) and REPLAY_EDGE_MS in frames. */
export interface RecorderInput {
  readonly kitIds: readonly { readonly g: string; readonly owner: string; readonly id: string }[];
  readonly team: readonly string[];
  /** ReplayOptions.trace: kit buffs (`owner:id`), enemy statuses (`status:<status>`) and kit triggers (`trigger:<owner:id>`). */
  readonly trace: readonly string[];
  readonly staggerFrames: () => number;
  readonly edge: number;
}

/** A replay's recorder: `sample` at each sample step, `step` after every step (the traces), `finish` at the end. */
export interface ReplayRecorder {
  /** The state at a sample's frame: the buffs' and the Stagger's instances seen there. */
  sample(st: TimelineState, frame: number): void;
  /**
   * The state after a step (its words: stepWords; its cause: stepCause): the traced buffs' and statuses' changes, the
   * slow-downs it applied.
   */
  step(st: TimelineState, words: string, cause: StepCause): void;
  /** The instances still open closed at the end (or where the replay broke off), and the record. */
  finish(brokenAt: number | null): ReplayRecord;
  /**
   * Its state now, for a replay that resumes from here (replayRecorder's `from`; replayrun.ts replayOnce, ReplayPass.from),
   * or null when it traces anything (its traces aren't kept).
   */
  save(): RecorderState | null;
}

/** A recorder's state between two steps (ReplayRecorder.save): a copy, which later steps of either recorder don't change. */
export interface RecorderState {
  readonly instances: ReadonlyMap<string, Instance[]>;
  readonly kitInstances: ReadonlyMap<string, KitInstance[]>;
  readonly staggerWindows: readonly Instance[];
  readonly staggerOpen: { readonly start: number; readonly until: number } | null;
  readonly lastSample: number;
  readonly lastBuffs: TimelineState["buffs"] | null;
  readonly lastBuffsFrame: number;
  readonly open: ReadonlyMap<string, Open>;
  readonly openKit: ReadonlyMap<string, OpenKit>;
  readonly stops: ReadonlyMap<string, readonly { readonly first: number; readonly stop: AppliedStop }[]>;
}

type Open = { key: string; owner: string; id: string; start: number; expiresAt: number };
type OpenKit = { key: string; start: number; expiresAt: number; replaces?: number };
/** A buff's identity at a sample without its `|n`, and with `|0`. */
type Ident = { readonly base: string; readonly first: string } | null;
type KitIdent = { readonly base: string; readonly first: string; readonly key: string } | null;

/**
 * A replay's recorder, from its start or (`from`) from a state another recorder saved. What a saved state shares with
 * the recorder it came from, neither changes: the instance lists (each close makes a new one), the open maps (a sample
 * makes new ones, and a record is changed only in the sample that made it: `replaces`) and the buff list.
 */
export function replayRecorder(o: RecorderInput, from?: RecorderState): ReplayRecorder {
  const instances = new Map<string, Instance[]>(from?.instances ?? []);
  const kitInstances = new Map<string, KitInstance[]>(from?.kitInstances ?? []);
  const staggerWindows: Instance[] = [...(from?.staggerWindows ?? [])];
  // The instances seen at the last sample, by identity (kit buff, owner, start, recipients, and which of several at one start).
  let open = from ? (from.open as Map<string, Open>) : new Map<string, Open>();
  const close = (key: string, start: number, end: number, expired: boolean) => instances.set(key, [...(instances.get(key) ?? []), { start, end, expired }]);
  let openKit = from ? (from.openKit as Map<string, OpenKit>) : new Map<string, OpenKit>();
  const closeKit = (rec: OpenKit, end: number, expired: boolean) =>
    kitInstances.set(rec.key, [...(kitInstances.get(rec.key) ?? []), { start: rec.start, end, expired, ...(rec.replaces !== undefined ? { replaces: rec.replaces } : {}) }]);
  let staggerOpen: { start: number; until: number } | null = from?.staggerOpen ? { ...from.staggerOpen } : null;
  let lastSample = from?.lastSample ?? 0;
  let lastBuffs: TimelineState["buffs"] | null = from?.lastBuffs ?? null;
  let lastBuffsFrame = from?.lastBuffsFrame ?? 0;
  const traced = new Set(o.trace.filter((x) => !x.startsWith("status:") && !x.startsWith("trigger:") && !x.startsWith("stack:") && !x.startsWith("window:")));
  const tracedWindows = o.trace.filter((x) => x.startsWith("window:")).map((x) => x.slice("window:".length));
  const windowTraces: WindowTrace[] = [];
  let windowsNow: Pick<TimelineState, "comboWindow" | "comboTrigger" | "readyAt"> = { comboWindow: {}, comboTrigger: {}, readyAt: {} };
  // The trigger counts after the step before (a window's opener: WindowTrace.fired).
  let firedBefore: TimelineState["triggerState"] = {};
  const tracedStacks = o.trace.filter((x) => x.startsWith("stack:")).map((x) => x.slice("stack:".length).split(":") as [string, string]);
  const stackTraces: StackTrace[] = [];
  let stacksNow: TimelineState["stacks"] = {};
  const tracedStatuses = new Set(o.trace.filter((x) => x.startsWith("status:")).map((x) => x.slice("status:".length)));
  const tracedTriggers = o.trace.filter((x) => x.startsWith("trigger:")).map((x) => x.slice("trigger:".length));
  const traces: BuffTrace[] = [];
  const statusTraces: StatusTrace[] = [];
  const triggerTraces: TriggerTrace[] = [];
  let triggersNow: TimelineState["triggerState"] = {};
  let tracedNow = new Map<string, number>();
  let statusesNow = new Map<string, TracedStatus>();
  // Its records are changed in place (a shorter stop at a start replaces a record's): copied both ways.
  const copyStops = (m: ReadonlyMap<string, readonly { readonly first: number; readonly stop: AppliedStop }[]>) => new Map([...m].map(([k, recs]) => [k, recs.map((r) => ({ ...r }))]));
  const stops: Map<string, { readonly first: number; stop: AppliedStop }[]> = from ? copyStops(from.stops) : new Map();
  // A buff's identity strings per teammate (null: it doesn't reach them), kept per buff object (round 78: building them
  // at every sample was most of `sample`'s time). Nothing invalidates them: an ActiveBuff is never changed in place (a
  // changed buff is a new object), and the strings read only its owner, id, start, recipients and reach.
  const recipientsOf = (b: ActiveBuff) => b.recipients?.join(",") ?? "";
  const kitIdentCache = new WeakMap<ActiveBuff, readonly KitIdent[]>();
  const kitIdents = (b: ActiveBuff): readonly KitIdent[] => {
    let x = kitIdentCache.get(b);
    if (!x) {
      x = o.team.map((op) => {
        if (!reaches(b, op)) return null;
        const base = `${b.owner}:${b.id}|${op}#${b.appliedAt}|${recipientsOf(b)}`;
        return { base, first: `${base}|0`, key: `${b.owner}:${b.id}|${op}` };
      });
      kitIdentCache.set(b, x);
    }
    return x;
  };
  // The decided kit buffs' ids by owner (RecorderInput.kitIds).
  const decidedIds = new Map<string, Set<string>>();
  for (const { owner, id } of o.kitIds) decidedIds.set(owner, (decidedIds.get(owner) ?? new Set()).add(id));
  // The same for each decided kit buff (RecorderInput.kitIds), its game buff first; and its keys per teammate.
  const gameKeys = o.kitIds.map(({ g }) => o.team.map((op) => `${g}|${op}`));
  const gameIdents = o.kitIds.map(({ g, owner, id }) => {
    const cache = new WeakMap<ActiveBuff, readonly Ident[]>();
    return (b: ActiveBuff): readonly Ident[] => {
      let x = cache.get(b);
      if (!x) {
        x = o.team.map((op) => {
          if (!reaches(b, op)) return null;
          const base = `${g}|${op}#${owner}|${id}|${b.appliedAt}|${recipientsOf(b)}`;
          return { base, first: `${base}|0` };
        });
        cache.set(b, x);
      }
      return x;
    };
  });
  return {
    sample(st, frame) {
      // The Stagger window (TimelineState.stagger: until when the enemy is Staggered).
      // One window while it lasts: a time stop or freeze moving its end keeps it (its new end); it closes where it ran
      // out or was ended (a refill, the log's calm hit), and a Stagger after that is a new one.
      // (A Stagger that began after the last sample's ended is a new one: its end less its length is past that end; a
      // stop between the samples only moved the running one's.)
      const until = st.stagger.until !== null && st.stagger.until > frame ? st.stagger.until : null;
      if (staggerOpen && (until === null || (staggerOpen.until <= frame && until - o.staggerFrames() >= staggerOpen.until))) {
        staggerWindows.push({ start: staggerOpen.start, end: Math.min(staggerOpen.until, frame), expired: staggerOpen.until <= frame });
        staggerOpen = null;
      }
      if (until !== null && staggerOpen) staggerOpen.until = until;
      // Its start: its end less its length, but not before the last sample, which had none (a Stagger the log's listing
      // held, holdStagger, ends at the listing's next moment: pending/zmdlogs-d4fb69b036fe.json's from 97.26 s read 86.50 s).
      if (until !== null && !staggerOpen) staggerOpen = { start: Math.max(0, lastSample, until - o.staggerFrames()), until };
      lastSample = frame;
      // Nothing of the buffs moved since the last sample (the same buffs, each live or not as then): every instance seen
      // then is seen again, as it was (round 78: most samples come between two steps). An ActiveBuff list is never changed
      // in place, so the same list holds the same buffs.
      const sameBuffs = st.buffs === lastBuffs && st.buffs.every((b) => b.cast !== undefined || activeAt(b, frame) === activeAt(b, lastBuffsFrame));
      lastBuffs = st.buffs;
      lastBuffsFrame = frame;
      if (sameBuffs) return;
      const seen = new Map<string, Open>();
      // The live buffs (no cast's, active at the frame) in the state's order, and those of a decided kit buff by owner and
      // id: one pass per sample, not a filter of every buff per kit id (round 78: 9.5% of c77c's replay).
      const live: ActiveBuff[] = [];
      const liveBy = new Map<string, Map<string, ActiveBuff[]>>();
      for (const b of st.buffs) {
        if (b.cast !== undefined || !activeAt(b, frame)) continue;
        live.push(b);
        if (!decidedIds.get(b.owner)?.has(b.id)) continue;
        let byId = liveBy.get(b.owner);
        if (!byId) liveBy.set(b.owner, (byId = new Map()));
        const list = byId.get(b.id);
        if (list) list.push(b);
        else byId.set(b.id, [b]);
      }
      // An identity's `|n` (which of several at one start): the count of the same base before it in this sample.
      const counted = new Map<string, number>();
      o.kitIds.forEach(({ owner, id }, i) => {
        const ofKit = liveBy.get(owner)?.get(id);
        if (!ofKit) return;
        counted.clear();
        const idents = ofKit.map(gameIdents[i] as (b: ActiveBuff) => readonly Ident[]);
        for (let t = 0; t < o.team.length; t++) {
          const key = gameKeys[i]?.[t] as string;
          for (let j = 0; j < ofKit.length; j++) {
            const b = ofKit[j] as ActiveBuff;
            const ident = (idents[j] as readonly Ident[])[t];
            if (ident == null) continue;
            const n = counted.get(ident.base) ?? 0;
            counted.set(ident.base, n + 1);
            const k = n === 0 ? ident.first : `${ident.base}|${n}`;
            // The same instance as at the last sample, unchanged: its record (an Open record is never changed).
            const prev = open.get(k);
            seen.set(k, prev && prev.expiresAt === b.expiresAt ? prev : { key, owner, id, start: b.appliedAt, expiresAt: b.expiresAt });
          }
        }
      });
      // Every kit buff (KitBuff.gameBuff or not), by identity as above.
      const seenKit = new Map<string, OpenKit>();
      counted.clear();
      for (const b of live) {
        const idents = kitIdents(b);
        for (const ident of idents) {
          if (ident === null) continue;
          const n = counted.get(ident.base) ?? 0;
          counted.set(ident.base, n + 1);
          const k = n === 0 ? ident.first : `${ident.base}|${n}`;
          const prev = openKit.get(k);
          // The same instance as at the last sample, unchanged: its record (a record a later sample marks `replaces`
          // is only ever a new one).
          if (prev && prev.expiresAt === b.expiresAt) seenKit.set(k, prev);
          else seenKit.set(k, prev?.replaces !== undefined ? { key: ident.key, start: b.appliedAt, expiresAt: b.expiresAt, replaces: prev.replaces } : { key: ident.key, start: b.appliedAt, expiresAt: b.expiresAt });
        }
      }
      for (const [k, rec] of openKit) {
        if (seenKit.has(k)) continue;
        const expired = rec.expiresAt <= frame;
        // Ended early with a new instance at the recipient since the last sample: that one replaced it (KitInstance.replaces).
        if (!expired) {
          let by: OpenKit | null = null;
          for (const [k2, v] of seenKit) if (!openKit.has(k2) && v.key === rec.key && v.start > rec.start && v.start <= frame && (!by || v.start > by.start)) by = v;
          if (by) by.replaces = rec.start;
        }
        closeKit(rec, expired ? rec.expiresAt : frame, expired);
      }
      openKit = seenKit;
      for (const [k, rec] of open) {
        if (seen.has(k)) continue;
        // Gone: it ran out, or ended early (used up, or replaced by a new instance at its start: the replacement's start is its end).
        const expired = rec.expiresAt <= frame;
        const replacement = [...seen.values()].filter((x) => x.key === rec.key && x.owner === rec.owner && x.id === rec.id && x.start > rec.start && x.start <= frame).map((x) => x.start);
        close(rec.key, rec.start, expired ? rec.expiresAt : replacement.length ? Math.max(...replacement) : frame, expired);
      }
      open = seen;
    },
    step(st, words, cause) {
      // Per start, caster, priority and kind; a cast may start two there (Purrchena's shielded combo: its frame-0
      // slow-down and its path's, 20 and 18 frames), each matched to the record first seen at least as long.
      const groups = new Map<string, TimelineState["slowdowns"][number][]>();
      for (const x of st.slowdowns) {
        const k = `${x.start}|${x.exempt ?? ""}|${x.priority ?? ""}|${x.ultimate ? 1 : 0}`;
        groups.set(k, [...(groups.get(k) ?? []), x]);
      }
      for (const [k, xs] of groups) {
        const recs = stops.get(k) ?? [];
        const free = new Set(recs);
        for (const x of [...xs].sort((a, b) => a.scales.length - b.scales.length)) {
          const rec = recs.filter((r) => free.has(r) && r.first >= x.scales.length).sort((a, b) => a.first - b.first)[0];
          const stop: AppliedStop = { start: x.start, scales: x.scales, operator: x.exempt ?? null, ultimate: x.ultimate === true, ...(x.priority !== undefined ? { priority: x.priority } : {}) };
          // A reset cuts a running one short: the shortest the steps saw is what the timeline applied.
          if (!rec) recs.push({ first: x.scales.length, stop });
          else {
            free.delete(rec);
            if (x.scales.length < rec.stop.scales.length) rec.stop = stop;
          }
        }
        stops.set(k, recs);
      }
      if (traced.size) {
        const now = new Map<string, number>();
        const values = new Map<string, number[]>();
        for (const b of st.buffs) {
          if (b.cast !== undefined || !traced.has(`${b.owner}:${b.id}`)) continue;
          now.set(`${b.owner}:${b.id}|${b.appliedAt}`, b.expiresAt);
          values.set(`${b.owner}:${b.id}|${b.appliedAt}`, [...b.modifiers.map((m) => m.value), ...(b.attrs ?? []).map((a) => a.value)]);
        }
        for (const [k, to] of now) {
          if (tracedNow.get(k) === to) continue;
          const from = tracedNow.get(k) ?? null;
          traces.push({ buff: k.split("|")[0] as string, appliedAt: Number(k.split("|")[1]), frame: st.frame, step: words, cause, from, to, ...(from === null ? { values: values.get(k) ?? [] } : {}) });
        }
        for (const [k, from] of tracedNow) if (!now.has(k)) traces.push({ buff: k.split("|")[0] as string, appliedAt: Number(k.split("|")[1]), frame: st.frame, step: words, cause, from, to: null });
        tracedNow = now;
      }
      if (tracedStatuses.size) {
        const now = enemyStatuses(st, tracedStatuses);
        const same = (a: TracedStatus, b: TracedStatus) => JSON.stringify(a) === JSON.stringify(b);
        for (const [k, to] of now) {
          const from = statusesNow.get(k) ?? null;
          if (!from || !same(from, to)) statusTraces.push({ status: k.split("|")[0] as string, operator: k.split("|")[1] as string, frame: st.frame, step: words, from, to });
        }
        for (const [k, from] of statusesNow) if (!now.has(k)) statusTraces.push({ status: k.split("|")[0] as string, operator: k.split("|")[1] as string, frame: st.frame, step: words, from, to: null });
        statusesNow = now;
      }
      if (tracedTriggers.length && st.triggerState !== triggersNow) {
        for (const [k, to] of Object.entries(st.triggerState)) {
          if (!tracedTriggers.some((spec) => tracesTrigger(spec, k))) continue;
          const from = triggersNow[k];
          if (from && from.readyAt === to.readyAt && from.count === to.count) continue;
          triggerTraces.push({ key: k, frame: st.frame, step: words, from: from ? { readyAt: from.readyAt, count: from.count, world: from.world === true } : null, to: { readyAt: to.readyAt, count: to.count, world: to.world === true } });
        }
        triggersNow = st.triggerState;
      }
      if (tracedWindows.length && (st.comboWindow !== windowsNow.comboWindow || st.comboTrigger !== windowsNow.comboTrigger || st.readyAt !== windowsNow.readyAt)) {
        const was = windowsNow;
        const win = (w: TimelineState["comboWindow"][string] | undefined): TracedWindow | null => (w ? { from: w.from, until: w.until, count: w.count, ...(w.source ? { source: sourceWords(w.source) } : {}), ...(w.whileBuff ? { whileBuff: w.whileBuff } : {}), ...(w.by !== undefined ? { by: w.by } : {}), ...(w.pressed ? { pressed: true as const } : {}), ...(w.forced ? { forced: true as const } : {}) } : null);
        for (const op of tracedWindows) {
          const ready = Object.entries(st.readyAt).filter(([k, v]) => k.startsWith(`${op}_`) && was.readyAt[k] !== v).map(([skillId, to]) => ({ skillId, from: was.readyAt[skillId] ?? null, to }));
          const keys = [...new Set([...Object.keys(was.comboWindow), ...Object.keys(st.comboWindow), ...Object.keys(st.comboTrigger)])].filter((k) => windowOf(op, k)).sort();
          let readyGiven = false;
          for (const key of keys) {
            const [from, to] = [win(was.comboWindow[key]), win(st.comboWindow[key])];
            const t = st.comboTrigger[key];
            const trigger = t && t.frame !== was.comboTrigger[key]?.frame ? { frame: t.frame, source: sourceWords(t.source) } : undefined;
            const changed = JSON.stringify(from) !== JSON.stringify(to);
            if (!changed && !trigger && (readyGiven || !ready.length)) continue;
            const moved = to && (!from || from.from !== to.from);
            const fired = moved ? [...new Set(Object.entries(st.triggerState).filter(([k, v]) => k.startsWith(`${op}:`) && !k.includes("@") && v.count > (firedBefore[k]?.count ?? 0)).map(([k]) => k.split(":")[1] as string))] : [];
            windowTraces.push({ key, frame: st.frame, step: words, from, to, ...(trigger ? { trigger } : {}), ...(fired.length ? { fired } : {}), ...(!readyGiven && ready.length ? { ready } : {}) });
            if (ready.length) readyGiven = true;
          }
          if (!readyGiven && ready.length) windowTraces.push({ key: op, frame: st.frame, step: words, from: win(was.comboWindow[op]), to: win(st.comboWindow[op]), ready });
        }
        windowsNow = { comboWindow: st.comboWindow, comboTrigger: st.comboTrigger, readyAt: st.readyAt };
      }
      if (tracedWindows.length) firedBefore = st.triggerState;
      if (tracedStacks.length && st.stacks !== stacksNow) {
        for (const [op, name] of tracedStacks) {
          const [from, to] = [stacksNow[op]?.[name] ?? null, st.stacks[op]?.[name] ?? null];
          if (from !== to) stackTraces.push({ operator: op, stack: name, frame: st.frame, step: words, from, to });
        }
        stacksNow = st.stacks;
      }
    },
    save() {
      if (o.trace.length) return null;
      return { instances: new Map(instances), kitInstances: new Map(kitInstances), staggerWindows: [...staggerWindows], staggerOpen: staggerOpen ? { ...staggerOpen } : null, lastSample, lastBuffs, lastBuffsFrame, open, openKit, stops: copyStops(stops) };
    },
    finish(brokenAt) {
      for (const rec of open.values()) close(rec.key, rec.start, brokenAt ?? rec.expiresAt, brokenAt === null && Number.isFinite(rec.expiresAt));
      for (const rec of openKit.values()) closeKit(rec, brokenAt ?? rec.expiresAt, brokenAt === null && Number.isFinite(rec.expiresAt));
      const lastStagger = staggerOpen as { start: number; until: number } | null;
      if (lastStagger) staggerWindows.push({ start: lastStagger.start, end: brokenAt ?? lastStagger.until, expired: brokenAt === null });
      return {
        instances,
        kitInstances,
        staggerWindows,
        traces,
        statusTraces,
        triggerTraces,
        stackTraces,
        windowTraces,
        appliedStops: [...stops.values()].flatMap((recs) => recs.map((r) => r.stop)).sort((a, b) => a.start - b.start),
        changes: countChanges(instances, o.edge),
        kitChanges: countChanges(kitInstances, o.edge),
      };
    },
  };
}

/** The enemy's statuses of the names asked for (or every one, for `*`), by `status|applier` (Vulnerable's applier ""). */
function enemyStatuses(st: TimelineState, names: ReadonlySet<string>): Map<string, TracedStatus> {
  const want = (s: string) => names.has(s) || names.has("*");
  const out = new Map<string, TracedStatus>();
  // With the statuses per target (target-statuses `per-target`), every target's, its key suffixed `@T<n>`.
  for (const { target, enemy: e } of everyTarget(st)) {
    const on = target !== undefined ? `@T${target}` : "";
    for (const x of e.statuses) if (want(x.status)) out.set(`${x.status}|${x.operator}${on}`, { level: x.level, appliedAt: x.appliedAt, expiresAt: x.expiresAt, ...(x.rampHeld ? { rampHeld: x.rampHeld } : {}) });
    for (const x of e.physical) if (want(x.status)) out.set(`${x.status}|${x.operator}${on}`, { level: x.level, appliedAt: x.appliedAt, expiresAt: x.expiresAt });
    for (const x of e.controls) if (want(x.status)) out.set(`${x.status}|${x.operator}${on}`, { level: 1, appliedAt: x.appliedAt, expiresAt: x.expiresAt });
    if (e.vulnerable && want("vulnerable")) out.set(`vulnerable|${on}`, { level: e.vulnerable.stacks, expiresAt: e.vulnerable.expiresAt });
    // The Arts infliction: its element in the key, its stacks as the level (`status:infliction`).
    if (e.infliction && want("infliction")) out.set(`infliction:${e.infliction.element}|${e.infliction.by?.join(",") ?? ""}${on}`, { level: e.infliction.stacks, expiresAt: e.infliction.expiresAt });
  }
  return out;
}

/** The changes in each key's count: starts and ends at one frame net out (a refresh), each with its slack (REPLAY_EDGE_MS, and an expiry's share of its life). */
export function countChanges(instances: ReadonlyMap<string, readonly Instance[]>, edge: number): Map<string, Change[]> {
  const changes = new Map<string, Change[]>();
  for (const [key, list] of instances) {
    const at = new Map<number, { delta: number; slack: number }>();
    const add = (frame: number, delta: number, slack: number) => {
      const cur = at.get(frame) ?? { delta: 0, slack: 0 };
      at.set(frame, { delta: cur.delta + delta, slack: Math.max(cur.slack, slack) });
    };
    for (const i of list) {
      add(i.start, 1, edge);
      if (Number.isFinite(i.end)) add(i.end, -1, edge + (i.expired ? Math.round(REPLAY_EXPIRY_SLACK * (i.end - i.start)) : 0));
    }
    changes.set(key, [...at].filter(([, c]) => c.delta !== 0).map(([frame, c]) => ({ frame, ...c })).sort((a, b) => a.frame - b.frame));
  }
  return changes;
}
