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
}

/** Each press's frame and skill; null: the player takes back whom they control. */
export type Presses = readonly (readonly [frame: number, skill: number | null])[];
/** Who plays: these presses, whatever a press would wait for, or the player of a compiled rule list. */
export type Player = { readonly presses: Presses } | { readonly rules: object };

/** How a fight played by rules went (player.rs). */
export interface Run {
  readonly damage: number;
  readonly damageInFirstMinute: number;
  /** null: the opener never came to its end. */
  readonly openerEnd: number | null;
  readonly damageInOpener: number;
  /** By rule, how often it was followed. */
  readonly followed: readonly number[];
  readonly givenUp: number;
  readonly presses: Presses;
}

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
}

/** What a call's fights come to together (statistics.rs). */
export interface Statistics {
  /** By hit. */
  readonly hits: readonly Tally[];
  /** By damage class. */
  readonly statuses: readonly Tally[];
  /** By source. */
  readonly sp: readonly number[];
  /** By operator. */
  readonly energy: readonly { readonly fromSpentSp: number; readonly fromKits: number }[];
  readonly damage: number;
  readonly landings: readonly Landing[] | null;
}

export interface Report {
  readonly statistics: Statistics;
  /** By seed, for a rule list. */
  readonly runs: readonly Run[];
  /** The last fight's state as its structs are written, where it was asked for; for tests alone. */
  readonly endState: unknown;
}

const compiled = new Map<Build, WebAssembly.Module>();

function compiledCore(build: Build): WebAssembly.Module {
  const core = compiled.get(build) ?? new WebAssembly.Module(readFileSync(builtCore(build)));
  compiled.set(build, core);
  return core;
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
  play(seeds: readonly number[], by: Player, also: { readonly landings?: boolean; readonly endState?: boolean } = {}): Report {
    const order = { seeds, by, landings: also.landings ?? false, endState: also.endState ?? false };
    return JSON.parse(this.ask("play", JSON.stringify(order, refuseHoles))) as Report;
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

  private ask(what: "play", text: string): string {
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

/** Calls the core with a text; its answer. The core's memory moves when it grows, so each look at it is a new one. */
function call(core: Exports, what: "load" | "play", text: string): string {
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
