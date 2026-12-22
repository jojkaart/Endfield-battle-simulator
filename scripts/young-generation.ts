// The CLI's young generation (packages/data/src/heap.ts: 64 MB semi-spaces) for a process a script starts itself.
//
// A V8 heap flag is set when a process starts, so a script running `node packages/cli/src/main.ts …` or a command string
// measured another process than `npm run efsim`'s: a profile put GC at 13.0% of a rules run where the CLI's own is 6.8%,
// and a base-against-head bench compared the flag beside the code (round 84, the round-78-c-per-landing-core report
// point 1 and the round-79-state-sharing report point 3). bench, profile, cli-ab, team-ab, tried, with-lock, at-commit,
// unaided-at and measure-gate spawn with youngGenerationEnv(process.env): an older commit's copy gets the flag too, so
// two sides differ by their code alone. tests/young-generation.test.ts lists them. Here, not in heap.ts, so that a
// change to it reaches no log's replay (premerge's and the answer cache's keys).

import { YOUNG_GENERATION_FLAG } from "../packages/data/src/heap.ts";

/**
 * An environment whose node processes take the CLI's young generation: `env` with YOUNG_GENERATION_FLAG in NODE_OPTIONS,
 * unless that names a semi-space size already (a flag on a command's own line wins over NODE_OPTIONS).
 */
export function youngGenerationEnv(env: Readonly<Record<string, string | undefined>>): Record<string, string | undefined> {
  const given = env["NODE_OPTIONS"] ?? "";
  return { ...env, NODE_OPTIONS: given.includes("--max-semi-space-size") ? given : `${given} ${YOUNG_GENERATION_FLAG}`.trim() };
}
