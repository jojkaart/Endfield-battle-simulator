// The Rust core in Node: hands a compiled fight over, asks for fights and reads the answer. Everything crosses as one JSON
// text each way (packages/lean/core/src/border.rs), and nothing crosses while a fight plays.
import { readFileSync } from "node:fs";
import { builtCore, type Build } from "./build.ts";

/** What the core lets Node call; border.rs says what each does. */
interface Exports {
  readonly memory: WebAssembly.Memory;
  readonly reserve: (bytes: number) => number;
  readonly address: () => number;
  readonly length: () => number;
  readonly load: () => void;
  readonly play: () => void;
  readonly branch: () => void;
}

/**
 * A press's frame and skill (null: the player takes back whom they control), and the rule it was made for with the place of
 * its step: null for the opener's and an attack in between.
 */
export type MadePress = readonly [frame: number, skill: number | null, step: readonly [rule: number, place: number] | null];
/** Whether a rule was followed with this press. */
export function begins([, , step]: MadePress, rule: number): boolean {
  return step?.[0] === rule && step[1] === 0;
}
/** Presses to play; one that was made for a rule is played as any other. */
export type Presses = readonly (MadePress | readonly [frame: number, skill: number | null])[];
/**
 * Who plays: the player of a compiled rule list, or these presses, whatever a press would wait for. `onlyWhatStarts`: a
 * press that wouldn't start is left out instead. `buffsAt`: frames, in order, at whose end to look at the buffs.
 */
export type Player = { readonly presses: Presses; readonly onlyWhatStarts?: boolean; readonly buffsAt?: readonly number[] } | { readonly rules: object } | { readonly watched: readonly Watched[] };

/** What somebody saw of a fight, by frame, for one compiled to be watched (watched.rs says what each does). */
export type Watched = readonly [frame: number, what: Seen];
export type Seen =
  | { readonly cast: SeenCast }
  | { readonly chose: { readonly trigger: number; readonly options: readonly number[] } }
  | { readonly control: number }
  | { readonly end: number }
  | { readonly goesOn: number }
  | { readonly misses: readonly number[] }
  | { readonly enemy: number }
  | { readonly hold: { readonly frames: number; readonly all: boolean } }
  | { readonly lit: { readonly window: number; readonly element: string } }
  | { readonly sp: number }
  | { readonly energy: readonly number[] }
  | { readonly stacks: number }
  | { readonly staggered: { readonly by: number; readonly stops: boolean } }
  | { readonly lasts: { readonly buff: number; readonly given: number | null; readonly ends: number | null; readonly ticks: number | null } }
  | { readonly touched: number }
  | { readonly undone: { readonly trigger: number; readonly until: number } }
  | "calm"
  | "combosReady";

export interface SeenCast {
  readonly skill: number;
  readonly byItself: boolean;
  /** The jumps it took, at most MOST_JUMPS; null: the core judges them. */
  readonly jumps: readonly { readonly from: number; readonly to: number }[] | null;
  readonly hits: readonly SeenHit[];
}

/** A hit of a cast, the `nth` landing it has there, on the frame it did what it does. */
export interface SeenHit {
  readonly hit: number;
  readonly nth: number;
  readonly frame: number;
  /**
   * Whether it was critical, its place among the hits of its frame, and the frame of its damage where that comes later;
   * null: not known.
   */
  readonly seen: { readonly crit: boolean | null; readonly place: number | null; readonly damage: number | null };
}

/** As many jumps as the core keeps of a cast (acting.rs): the test on three jumps in tests/lean-rules.test.ts holds the two together. */
export const MOST_JUMPS = 3;

/** How a fight played by rules went (player.rs). */
export interface Run {
  /** null: the opener never came to its end. */
  readonly openerEnd: number | null;
  /** Steps that couldn't start for too long, or whose button showed another skill; `rule` null: the opener's. */
  readonly givenUp: readonly { readonly frame: number; readonly rule: number | null; readonly step: number }[];
  readonly presses: readonly MadePress[];
  /** Where they were asked for: what there was to see from a frame and a number of presses on, until the next. */
  readonly looks: readonly (readonly [frame: number, presses: number, look: Look])[] | null;
}

/** What there is to see of a fight between two presses (looks.rs). */
export interface Look {
  readonly buffs: readonly number[];
  readonly infliction: string | null;
  readonly vulnerable: boolean;
  readonly reactions: readonly string[];
  readonly breached: boolean;
  readonly staggered: boolean;
  readonly spFull: boolean;
  readonly spRegenerates: boolean;
  /** The operators whose is lit up. */
  readonly ultimates: readonly number[];
  /** The operators whose icon is lit up, each with the one whose the shared key fires before it. */
  readonly combos: readonly (readonly [operator: number, behind: number | null])[];
  /** The rules whose needs are there, and whether the player has noticed a call for their press. */
  readonly calledFor: readonly (readonly [rule: number, isNoticed: boolean])[];
}

/** A buff as it is on at a frame (buffs.rs ActiveBuff): what a report asks of it. */
export interface BuffOn {
  readonly buff: number;
  readonly given: number;
  readonly ends: number;
  /** The cast that used it up and keeps it for its own hits alone. */
  readonly kept_by: number | null;
}

/** The frame of what doesn't come by itself (time.rs). */
export const NEVER = 2 ** 30 - 1;

/** What the core counts of a hit, or of a status's damage. */
export interface Tally {
  readonly landings: number;
  readonly crits: number;
  readonly damage: number;
}

export interface Landing {
  readonly frame: number;
  readonly source: { readonly hit: number } | { readonly status: number };
  readonly cast: number | null;
  readonly damage: number;
  readonly crit: boolean;
  readonly crit_chance: number;
  readonly without_crit: number;
  /** What was added to its zones, where looks were asked for. */
  readonly raises: readonly Raise[];
}

export interface Raise {
  readonly by: { readonly buff: number } | "breach" | "corrosion" | "electrification" | "stagger";
  readonly zone: string;
  readonly amount: number;
}

/** An event of what the enemy suffers from (events.rs), by its name. */
export interface StatusEvent {
  readonly operator: number;
  readonly count: number;
  readonly what: string | Readonly<Record<string, unknown>>;
}

/** What happened to the enemy besides damage: to its statuses, or what a hit took off the Stagger bar. */
export type Suffered = { readonly status: StatusEvent } | { readonly stagger: { readonly by: number; readonly taken: number; readonly broke: boolean } };

/** Everything that landed or was given; `lost`: what of it the full bar didn't take. */
export interface FightRecord {
  readonly landings: readonly Landing[];
  /** Each with the number of landings before it. */
  readonly suffered: readonly (readonly [landings: number, what: Suffered])[];
  readonly sp: readonly { readonly source: number; readonly amount: number; readonly lost: number }[];
  /** By all casts. */
  readonly sp_spent: number;
  /** Each Link that was taken, with the cast that took it. */
  readonly links: readonly (readonly [cast: number, buff: number])[];
  readonly energy: readonly { readonly to: number; readonly from: "spentSp" | "hit" | { readonly trigger: { readonly id: number; readonly raised: boolean } }; readonly amount: number; readonly lost: number }[];
}

/** What a fight comes to (statistics.rs). */
export interface Statistics {
  /** By hit. */
  readonly hits: readonly Tally[];
  /** By damage class. */
  readonly statuses: readonly Tally[];
  readonly damage: number;
  /** Where it was asked for. */
  readonly record: FightRecord | null;
}

/** One fight. */
export interface Report {
  readonly statistics: Statistics;
  /** How a rule list was followed; null: it was played by presses. */
  readonly run: Run | null;
  /** By presses: the buffs at each frame asked for. */
  readonly buffs: readonly (readonly BuffOn[])[];
  /** The fight's state at its end as its structs are written, where it was asked for. */
  readonly endState: unknown;
}

/** What to do instead of what the player would: follow this rule now, or don't follow this one for so many frames. */
export type Other = { readonly follow: number } | { readonly holdBack: readonly [rule: number, frames: number] };

/** Other decisions to try along a fight by rules (tries.rs). */
export interface Tries {
  readonly seed: number;
  /** What the operators start with. */
  readonly energy: readonly number[];
  /** A compiled rule list. */
  readonly list: object;
  /** Another, whose rules' needs are looked at on each moment. */
  readonly cues: object;
  readonly moments: readonly (readonly [frame: number, others: readonly Other[]])[];
  /** So many frames after a moment its damage is told. */
  readonly horizons: readonly number[];
}

/** What a moment has to tell. */
export interface Moment {
  /** By rule of `Tries.cues`, whether what it needs was there. */
  readonly cues: readonly boolean[];
  /** By what was done instead, the fight's damage up to each horizon; null: it couldn't be begun on that frame. */
  readonly damages: readonly (readonly number[] | null)[];
}

/** What a fight starts with, and what to tell of it besides its statistics. */
interface How {
  /** By operator (compile.ts `energyAtStart`). */
  readonly energy: readonly number[];
  readonly record?: boolean;
  /** By rules, what there was to see at any time; and in the record, what the buffs did for each landing. */
  readonly looks?: boolean;
  readonly endState?: boolean;
}

const compiled = new Map<Build, WebAssembly.Module>();

function compiledCore(build: Build): WebAssembly.Module {
  const core = compiled.get(build) ?? new WebAssembly.Module(readFileSync(builtCore(build)));
  compiled.set(build, core);
  return core;
}

/** The buffs that raised a landing, as often as each is listed. */
export function buffsOf({ raises }: Pick<Landing, "raises">): number[] {
  return raises.flatMap(({ by }) => (typeof by === "object" ? [by.buff] : []));
}

/** JSON leaves out what is undefined and writes a number that isn't finite as null; the core would take both for "none". */
function refuseHoles(field: string, value: unknown): unknown {
  if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) {
    throw new Error(`the compiled fight has ${String(value)} at ${field}`);
  }
  return value;
}

export class LeanCore {
  private exports: Exports | undefined;
  private readonly model: string;
  private readonly build: Build;

  constructor(model: object, build: Build = "release") {
    this.model = JSON.stringify(model, refuseHoles);
    this.build = build;
  }

  /** Plays a fight with each seed. */
  play(seeds: readonly number[], by: Player, how: How): Report[] {
    return JSON.parse(this.ask("play", JSON.stringify(orderOf(seeds, by, how), refuseHoles))) as Report[];
  }

  playOne(seed: number, by: Player, how: How): Report {
    return this.play([seed], by, how)[0] as Report;
  }

  /** Plays a fight with other decisions tried along it. */
  branch(tries: Tries): Moment[] {
    return JSON.parse(this.ask("branch", JSON.stringify(tries, refuseHoles))) as Moment[];
  }

  /** What the core's memory has grown to. */
  memoryBytes(): number {
    return this.loaded().memory.buffer.byteLength;
  }

  /** The core with its fight loaded: one is made for the first call, and after an error. */
  private loaded(): Exports {
    if (this.exports) return this.exports;
    const exports = new WebAssembly.Instance(compiledCore(this.build)).exports as unknown as Exports;
    call(exports, "load", this.model);
    this.exports = exports;
    return exports;
  }

  private ask(what: "play" | "branch", text: string): string {
    const core = this.loaded();
    try {
      return call(core, what, text);
    } catch (error) {
      // What stopped in the middle of a fight can't play another.
      this.exports = undefined;
      throw error;
    }
  }
}

/** What the core is asked, as it reads it (border.rs Order). */
export function orderOf(seeds: readonly number[], by: Player, { energy, record = false, looks = false, endState = false }: How): object {
  if ("rules" in by) return { seeds, energy, by, record, looks, endState };
  if ("watched" in by) return { seeds, energy, by: { watched: { seen: by.watched.map(([frame, what]) => [frame, withPath(what)]) } }, record, looks, endState };
  const { presses, onlyWhatStarts = false, buffsAt = [] } = by;
  const planned = { presses: presses.map(([frame, skill]) => [frame, skill]), onlyWhatStarts, buffsAt };
  return { seeds, energy, by: { presses: planned }, record, looks, endState };
}

/** The core has a place for each jump. */
function withPath(what: Seen): object | string {
  if (typeof what === "string" || !("cast" in what) || what.cast.jumps === null) return what;
  const { jumps } = what.cast;
  if (jumps.length > MOST_JUMPS) throw new Error(`a cast with ${jumps.length} jumps: the core keeps ${MOST_JUMPS}`);
  return { cast: { ...what.cast, jumps: Array.from({ length: MOST_JUMPS }, (_, i) => jumps[i] ?? null) } };
}

/** Calls the core with a text; its answer. The core's memory moves when it grows, so each look at it is a new one. */
function call(core: Exports, what: "load" | "play" | "branch", text: string): string {
  const bytes = new TextEncoder().encode(text);
  const at = core.reserve(bytes.length);
  new Uint8Array(core.memory.buffer, at, bytes.length).set(bytes);
  const answer = () => new TextDecoder().decode(new Uint8Array(core.memory.buffer, core.address(), core.length()));
  try {
    core[what]();
  } catch (error) {
    throw new Error(`the lean core stopped: ${answer()}`, { cause: error });
  }
  return answer();
}
