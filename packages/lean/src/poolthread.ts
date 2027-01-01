// A thread of pool.ts: a core for each fight it was told of, and the next question nobody has taken until none is left.
import { workerData, type MessagePort } from "node:worker_threads";
import { LoadedCore } from "./loaded.ts";
import { DONE, MOST_FIGHTS, TAKEN, type Answers, type Batch } from "./pool.ts";

const { port, counts, module } = workerData as { readonly port: MessagePort; readonly counts: Int32Array; readonly module: WebAssembly.Module };
const cores = new Map<number, LoadedCore>();

port.on("message", ({ fight, model, questions }: Batch) => {
  if (model !== undefined) {
    cores.delete(fight);
    const [oldest] = cores.keys();
    if (cores.size >= MOST_FIGHTS && oldest !== undefined) cores.delete(oldest);
    cores.set(fight, new LoadedCore(module, model));
  }
  const core = cores.get(fight) as LoadedCore;
  const answers: (readonly [number, string])[] = [];
  for (let i = Atomics.add(counts, TAKEN, 1); i < questions.length; i = Atomics.add(counts, TAKEN, 1)) {
    const { what, text } = questions[i] as Batch["questions"][number];
    try {
      answers.push([i, core.ask(what, text)]);
    } catch {
      // The asker asks again itself, and hears what was wrong.
    }
  }
  port.postMessage(answers satisfies Answers);
  Atomics.add(counts, DONE, 1);
  Atomics.notify(counts, DONE);
});
