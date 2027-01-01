// Questions to the core answered ahead of time, on threads of their own. A search asks the same things in the same order
// with it or without: what was answered ahead it gets at once (core.ts LeanCore.ahead), so threads change how long it
// takes and nothing else.
import { availableParallelism } from "node:os";
import { MessageChannel, Worker, receiveMessageOnPort, type MessagePort } from "node:worker_threads";

/** What a core is asked: one of its calls, with the text for it. */
export interface Question {
  readonly what: "play" | "branch";
  readonly text: string;
}

/** What a thread is told of a batch. Each thread takes the next question nobody has taken. */
export interface Batch {
  readonly fight: number;
  /** The compiled fight's text, the first time a thread hears of it. */
  readonly model: string | undefined;
  readonly questions: readonly Question[];
}

/** What it says back; a question the core stopped at has no answer. */
export type Answers = readonly (readonly [question: number, answer: string])[];

/** What both sides count in shared memory. */
export const [TAKEN, DONE] = [0, 1];

/**
 * How many compiled fights a thread keeps, those it was told of last. The asker tells of each again once it has told of
 * so many, so a thread always has what it isn't told.
 */
export const MOST_FIGHTS = 8;

/** No question takes near so long: a fight is some 10 ms, and one with all that is tried along it a second. */
const STUCK_MS = 60_000;

/** Threads a search plays on: EFSIM_THREADS, else as many as the machine has; 1: all in its own. */
export function threadsToPlayOn(): number {
  const asked = process.env["EFSIM_THREADS"];
  if (asked === undefined || asked === "") return availableParallelism();
  const threads = Number(asked);
  if (!Number.isInteger(threads) || threads < 1) throw new Error(`EFSIM_THREADS is ${asked}, not a whole number from 1`);
  return threads;
}

interface Thread {
  readonly worker: Worker;
  readonly port: MessagePort;
}

/** Threads that play for one process, whatever fights it has. */
class Pool {
  private readonly counts = new Int32Array(new SharedArrayBuffer(8));
  private readonly threads: readonly Thread[];
  /** The fights the threads know. */
  private readonly told = new Set<number>();

  constructor(size: number, module: WebAssembly.Module) {
    this.threads = Array.from({ length: size }, () => {
      const { port1, port2 } = new MessageChannel();
      const worker = new Worker(new URL("./poolthread.ts", import.meta.url), { workerData: { port: port2, counts: this.counts, module }, transferList: [port2] });
      // Neither keeps the process alive once nobody asks.
      worker.unref();
      port1.unref();
      return { worker, port: port1 };
    });
  }

  /** The answers in the order of the questions, undefined where the core stopped; null where a thread died. Waits for them: the asker has nothing to do meanwhile. */
  answer(fight: number, model: string, questions: readonly Question[]): (string | undefined)[] | null {
    if (this.told.size >= MOST_FIGHTS && !this.told.has(fight)) this.told.clear();
    const batch: Batch = { fight, model: this.told.has(fight) ? undefined : model, questions };
    this.told.add(fight);
    this.counts.fill(0);
    for (const { port } of this.threads) port.postMessage(batch);
    if (!this.areDone()) return null;
    const answers = new Array<string | undefined>(questions.length).fill(undefined);
    for (const { port } of this.threads) {
      const said = receiveMessageOnPort(port) as { readonly message: Answers };
      for (const [question, answer] of said.message) answers[question] = answer;
    }
    return answers;
  }

  /** Waits until every thread is done. One that died says nothing here: where none takes a question for so long, one is taken for dead. */
  private areDone(): boolean {
    let taken = 0;
    for (let done = 0; done < this.threads.length; done = Atomics.load(this.counts, DONE)) {
      if (Atomics.wait(this.counts, DONE, done, STUCK_MS) !== "timed-out") continue;
      const now = Atomics.load(this.counts, TAKEN);
      if (now === taken) return false;
      taken = now;
    }
    return true;
  }

  end(): void {
    for (const { worker } of this.threads) void worker.terminate();
  }
}

/** The process's threads, and the built core and the number they are for. */
let pool: { readonly threads: Pool; readonly module: WebAssembly.Module; readonly size: number } | null = null;

/** What the process's threads answer, by question; nothing where it has but one, or where one died: the asker plays those itself. */
export function playedByPool(module: WebAssembly.Module, fight: number, model: string, questions: readonly Question[]): readonly (string | undefined)[] {
  const size = threadsToPlayOn();
  if (size === 1) return [];
  if (pool?.module !== module || pool.size !== size) {
    pool?.threads.end();
    pool = { threads: new Pool(size, module), module, size };
  }
  const answers = pool.threads.answer(fight, model, questions);
  if (answers) return answers;
  process.stderr.write(`a thread of the search has said nothing for ${STUCK_MS / 1000} s: these fights are played without it\n`);
  pool.threads.end();
  pool = null;
  return [];
}
