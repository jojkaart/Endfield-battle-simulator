// The built core with one fight in it: a text in, a text out (packages/lean/core/src/border.rs). Apart from core.ts, so
// that a thread which only plays (poolthread.ts) loads nothing else.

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

export class LoadedCore {
  private exports: Exports | undefined;
  private readonly module: WebAssembly.Module;
  private readonly model: string;

  /** `model`: a compiled fight's text. Nothing is loaded before the first question. */
  constructor(module: WebAssembly.Module, model: string) {
    this.module = module;
    this.model = model;
  }

  ask(what: "play" | "branch", text: string): string {
    const core = this.loaded();
    try {
      return call(core, what, text);
    } catch (error) {
      // What stopped in the middle of a fight can't play another.
      this.exports = undefined;
      throw error;
    }
  }

  /** What the core's memory has grown to. */
  memoryBytes(): number {
    return this.loaded().memory.buffer.byteLength;
  }

  /** One is made for the first question, and after an error. */
  private loaded(): Exports {
    if (this.exports) return this.exports;
    const exports = new WebAssembly.Instance(this.module).exports as unknown as Exports;
    call(exports, "load", this.model);
    this.exports = exports;
    return exports;
  }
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
