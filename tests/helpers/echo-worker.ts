// A stand-in for scripts/measure-worker.ts in pool's tests (tests/measure-pool.test.ts): it loads nothing, says ready,
// and answers each job with its key and kind (an `error` answer for a job whose key starts with "fail"), after a short
// delay that differs by kind, so answers of one log's two jobs can come back in either order (a key that starts with
// "slow" half a second).
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (job: { key: string; what: string }) => {
  setTimeout(() => {
    if (job.key.startsWith("fail")) parentPort?.postMessage({ key: job.key, error: `failed ${job.what}` });
    else parentPort?.postMessage({ key: job.key, echoed: job.what, seconds: 0 });
  }, job.key.startsWith("slow") ? 500 : job.what === "entry" ? 5 : 1);
});
parentPort?.postMessage({ ready: true });
