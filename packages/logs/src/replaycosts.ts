// A development log's replay cost, read from measure's kept answers (round 50, the round-48-views-and-records report
// point 3: a unit test landed on c77c, whose replay took 77 s under load, and timed out; `zmdlogs list --costs`).
// Measure's entry answer keeps the seconds its worker took for the log (scripts/measure-jobs/entry.ts EntryAnswer
// `seconds`); this reads them at this tree's code, else at HEAD's, else at main's (their codes' kept answers: a
// measure there keeps them), nothing replayed. A hold-out's file is refused, as keptRecords refuses one.

import { answerCache, type AnswerCache } from "./answercache.ts";
import { fixtureKey, keptFromCache } from "./measuredrecords.ts";

/** A log's kept replay seconds and the code they were measured at ("this tree", "HEAD" or "main"). */
export interface KeptCost {
  readonly seconds: number;
  readonly at: string;
}

/**
 * The replay seconds measure kept for each development fixture (devFixtures' absolute `file`), at the first of this
 * tree's code, HEAD's and main's that has the log's entry answer under `assume`; a file none has is left out.
 * `caches`: a test's own (name, cache) list in place of those three.
 */
export function keptReplaySeconds(files: readonly string[], assume: Readonly<Record<string, string>> = {}, opts: { readonly root?: string; readonly caches?: readonly (readonly [string, AnswerCache | undefined])[] } = {}): Map<string, KeptCost> {
  const keys = files.map((f) => [f, opts.root ? fixtureKey(f, opts.root) : fixtureKey(f)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`replay costs: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const lazy = (make: () => AnswerCache | undefined) => {
    let c: AnswerCache | undefined | null = null;
    return () => (c === null ? (c = safe(make)) : c);
  };
  const caches: (readonly [string, () => AnswerCache | undefined])[] = opts.caches
    ? opts.caches.map(([n, c]) => [n, () => c] as const)
    : [
        ["this tree", lazy(() => (opts.root ? answerCache(opts.root, assume) : answerCache(rootOf(), assume)))],
        ["HEAD", lazy(() => keptFromCache("HEAD", assume, opts.root ?? rootOf()))],
        ["main", lazy(() => keptFromCache("main", assume, opts.root ?? rootOf()))],
      ];
  const out = new Map<string, KeptCost>();
  for (const [file, key] of keys) {
    for (const [at, cache] of caches) {
      const a = cache()?.get({ key, what: "entry" }) as { seconds?: unknown } | undefined;
      if (typeof a?.seconds === "number") {
        out.set(file, { seconds: a.seconds, at });
        break;
      }
    }
  }
  return out;
}

/** A cache that fails to open (a ref git doesn't know: no main in a fresh clone) is none. */
function safe(make: () => AnswerCache | undefined): AnswerCache | undefined {
  try {
    return make();
  } catch {
    return undefined;
  }
}

/** The repository root (packages/logs/src/../../..). */
const rootOf = () => new URL("../../..", import.meta.url).pathname.replace(/\/$/, "");
