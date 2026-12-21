// V8's young generation for every process and thread that replays or simulates (round 78, the speed round's agent C).
//
// A replay or a simulation allocates a state record per step and drops it a few steps later (docs/design/rules.md
// "Hot-path shapes"): almost every object dies young, and the default young generation (16 MB semi-spaces) filled so
// often that the scavenges copied the live states again and again: GC was 14–18% of a log's replay. With 64 MB
// semi-spaces the same work takes far fewer scavenges, each no dearer (round 78's benches, `zmdlogs totals c77c` CPU
// 66.2 → 54.3 s, ×0.82; four replay-heavy test files CPU ×0.76; 32-seed `efsim rules` CPU ×0.96). 128 and 256 MB
// measured the same as 64 on c77c within the noise, so 64 keeps the memory down (each isolate may hold up to twice
// this).
//
// A V8 flag sizes a heap when its isolate starts: set at run time (v8.setFlagsFromString) it reaches only isolates
// made later, never the running one. So a process takes YOUNG_GENERATION_FLAG on its command line (package.json's
// `efsim` script and packages/cli/src/main.ts's shebang; the vitest configs' `execArgv` for their forks), and a worker
// thread takes WORKER_RESOURCE_LIMITS (its own heap's limits: measure's, the rule pool's, the hits workers'), whatever
// its parent's flags were. tests/young-generation.test.ts keeps each place in step with SEMI_SPACE_MB.

/** The young generation's semi-space size, in MB (V8's `--max-semi-space-size`; Node 22's default 16). */
export const SEMI_SPACE_MB = 64;

/** The node command-line flag for SEMI_SPACE_MB. */
export const YOUNG_GENERATION_FLAG = `--max-semi-space-size=${SEMI_SPACE_MB}`;

/**
 * A worker thread's resourceLimits for SEMI_SPACE_MB: its young generation holds two semi-spaces and a new large-object
 * space of one semi-space (V8 Heap::YoungGenerationSizeFromSemiSpaceSize), so three of them.
 */
export const WORKER_RESOURCE_LIMITS = { maxYoungGenerationSizeMb: 3 * SEMI_SPACE_MB } as const;
