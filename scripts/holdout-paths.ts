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

/** A git subcommand's argument array whose output names files: grep, status, diff, log, ls-files, show. */
const LISTING_CALL = /\[\s*"(?:grep|status|diff|log|ls-files|show)"/;

/**
 * The lines of a script's text (1-based numbers) that run a listing git command over the whole tree without the
 * hold-out exclusions: an argument array starting with grep, status, diff, log, ls-files or show whose `--` is followed
 * by "." (or by the spread of a constant of the same file whose array starts with "."), and that spreads neither
 * HOLDOUT_PATHSPECS nor a constant of the file spreading it. One line at a time: a call written over several lines
 * isn't read (tests/holdout-paths.test.ts runs it over scripts/).
 */
export function unexcludedGitLines(text: string): { readonly line: number; readonly text: string }[] {
  const lines = text.split("\n");
  const defOf = (name: string) => lines.find((l) => new RegExp(`\\bconst ${name}\\b[^=]*=`).test(l)) ?? "";
  const spreads = (l: string) => [...l.matchAll(/\.\.\.([A-Z][A-Z0-9_]*)/g)].map((m) => m[1] as string);
  const excludes = (l: string): boolean => l.includes("...HOLDOUT_PATHSPECS") || spreads(l).some((n) => n !== "HOLDOUT_PATHSPECS" && defOf(n).includes("...HOLDOUT_PATHSPECS"));
  const out: { line: number; text: string }[] = [];
  lines.forEach((l, i) => {
    if (/^\s*(\/\/|\*)/.test(l) || !LISTING_CALL.test(l)) return;
    const overDot = /"--",\s*"\."/.test(l) || [...l.matchAll(/"--",\s*\.\.\.([A-Z][A-Z0-9_]*)/g)].some((m) => /=\s*\[\s*"\."/.test(defOf(m[1] as string)));
    if (overDot && !excludes(l)) out.push({ line: i + 1, text: l.trim() });
  });
  return out;
}
