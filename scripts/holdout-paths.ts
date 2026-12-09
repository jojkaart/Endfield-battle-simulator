// What a git command over the tree leaves out so that it never names a hold-out (CLAUDE.md "Hold-out logs": the
// hold-out logs, their verdicts' snapshot and the pending costs, whose history names hold-outs). One module for the
// pathspecs (round 68, the round-66-tests-reach report point 3: eight scripts spelled them out again, each its own
// way, and nothing checked a new `git grep` or `git status` over "."); tests/holdout-paths.test.ts fails for a script
// that spawns git grep, status, diff, log or ls-files over "." without spreading HOLDOUT_PATHSPECS.
//
// Usage: imported. `git <cmd> … -- . ...HOLDOUT_PATHSPECS` (a script's own skips beside them: `...HOLDOUT_PATHSPECS,
// ":!docs/journal"`); a message telling an agent how to run such a command quotes HOLDOUT_EXCLUDE_ARG.

/** The hold-out logs' folder, their verdicts' snapshot, and the pending costs (which key hold-outs and whose history names them). */
export const HOLDOUT_PATHS = ["fixtures/holdout", ["tests/snapshots/log-verdicts", "holdout.json"].join("-"), "tests/slow/pending-costs.json"] as const;

/** HOLDOUT_PATHS as excluding pathspecs, spread after a git command's `--` and its "." (`git grep -l x -- . ...HOLDOUT_PATHSPECS`). */
export const HOLDOUT_PATHSPECS: readonly string[] = HOLDOUT_PATHS.map((p) => `:!${p}`);

/** HOLDOUT_PATHSPECS as a shell argument tail, for a message that tells an agent how to run such a command. */
export const HOLDOUT_EXCLUDE_ARG = `-- . ${HOLDOUT_PATHSPECS.map((p) => `'${p}'`).join(" ")}`;
