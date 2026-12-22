# Round 81 B: compiled kits, measured and not built (2026-12-21)

Task: speed round 81, the lead's suspicion 3 (the kits are interpreted:
each trigger, condition and value walks the kit's data every time it runs).
Measure first and stop under about 10%. Base 17c275af. The probe
(scripts/probes/speed/kit-walk.ts) put the interpreter at 2.6% at most of the
4-seed Si rules run and 1.3% of c77c's totals, so no compile step was built.
Numbers: docs/design/timeline.md "Compiled kits (round 81)".

Branch: worktree-agent-a5ba332014d1372e6. Journal entry:
[2026-12-21-08](../journal/2026-12-21-08-round-81-b-compiled-kits-measured-not-built.md).

## 1. Each speed probe writes its own loader hook and its own k× runner

**Weight:** 2

- **What happened:**
  - Round 79's spreads.ts, round 81 A's buff-scans.ts and my kit-walk.ts each
    hand-wrote the same three parts:
    - a `node:module` register hook that rewrites engine sources;
    - a child process that runs `packages/cli/src/main.ts` with `--import`
      of the probe and an env var giving the mode;
    - an EFSIM-… line on stderr at exit, with the alternating plain / added
      runner that turns the added CPU into a bound.
  - I copied spreads.ts's runner from round 79's branch by `git show`. The
    branch wasn't merged, and its worktree no longer had the file at the path
    the brief's doc named.
  - The new part of kit-walk.ts is about 20 lines: the list of functions,
    and the wrapper that renames `function f(` to `function __walk_f(`. The
    other 150 lines are that copy.
  - `zmdlogs which "wrap engine functions with a loader hook to count calls
    or repeat them and measure added CPU"` names the three probes and no
    shared helper.
- **Cause:** the first probe of this kind (round 79) was written as a
  one-off. The second and third copied it, as the cheapest path inside a
  round.
- **Suggestion:** a shared `scripts/probes/speed/hook.ts`, extracted from
  the three probes, behaviour unchanged. It would export:
  - `runUnderHook(probeUrl, mode, efsimArgs)`: the spawn, the flags
    (YOUNG_GENERATION_FLAG, `--import`), and parsing of the EFSIM line;
  - `wrapFunctions(targets)`: kit-walk's rename-and-wrapper hook, by
    [file, name], with the outermost-call depth rule;
  - `alternate(runs, sides)`: the plain / added CPU table and the
    "costs the run about x s (y%)" line.

  Each probe would keep only its counters and report.
- **Why it helps:** the next speed question ("what does X cost") would be
  a list of functions and a counter, about 30 lines and minutes of work. It
  would no longer be a copy of a 150-line probe from another branch.
  Round 81 alone wrote this twice.
- **Files:** scripts/probes/speed/spreads.ts, scripts/probes/speed/buff-scans.ts,
  scripts/probes/speed/kit-walk.ts, scripts/probes/README.md

## 2. The probes' --help test misses the entry guard spreads.ts uses

**Weight:** 1

- **What happened:**
  - kit-walk.ts called printHelp inside its entry guard. The guard was
    `resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)`,
    copied from spreads.ts.
  - `npm run lint:changed` failed tests/script-help.test.ts: "a probe that
    doesn't answer --help before its work".
  - The test's ENTRY is the literal text
    `resolve(process.argv[1]) === fileURLToPath(import.meta.url)`. With
    `?? ""` it finds no guard. It then counts `spawnSync(` inside a helper
    function as work before the help.
  - Three scripts under scripts/ use the `?? ""` form and 74 use the plain
    one. Those three pass only because they call printHelp at the top.
  - The fix cost a second lint:changed run (about 2 min): I moved the help
    check right after the imports, as spreads.ts has it.
- **Cause:** a text match on one spelling of the guard.
- **Suggestion:** in tests/script-help.test.ts, match the guard with a
  pattern that accepts both spellings, e.g.
  `/resolve\(process\.argv\[1\](\s*\?\?\s*"")?\) === fileURLToPath\(import\.meta\.url\)/`.
  Or have the failure message say that the guard must be spelled exactly as
  ENTRY. Not tried in the test.
- **Why it helps:** a probe copied from one of the three scripts with
  `?? ""` would pass with its help in its entry guard, which the test's own
  message offers as an option.
- **Files:** tests/script-help.test.ts

## 3. Rows and sections appended by parallel agents conflict at every merge of main

**Weight:** 1

- **What happened:**
  - Merging main at the end (round 79's and round 81 A's work were in it by
    then) conflicted in four files: docs/journal.md and its index (`npm run
    journal` fixes those), scripts/probes/README.md and
    docs/design/timeline.md.
  - In scripts/probes/README.md all three speed agents append their row at
    the table's end.
  - In docs/design/timeline.md, round 79's section and mine both went right
    before "## Order within a frame".
  - Both conflicts are "keep both". I wrote scratch/both.ts (main's side,
    then the branch's; `--tight` for table rows, with no blank line between).
    It resolved both files and check-links passed.
  - `zmdlogs which` names no tool for this.
- **Cause:** append-only docs, where every parallel agent adds at the same
  place.
- **Suggestion:**
  - A `scripts/merge-both.ts <file>… [--tight]` that keeps both sides of
    each conflict region, main's first. It is the 20-line scratch script,
    tried on both files.
  - `npm run merge` could call it for scripts/probes/README.md, where the
    order of rows carries no meaning.
- **Why it helps:** a parallel round's merges of main and the lead's batch
  merge stop needing a hand-edit of conflict markers in table files. The
  guard makes those edits awkward: no heredocs, and an edits file has to
  quote the markers with `@@<`.
- **Files:** scripts/merge.ts, scripts/probes/README.md

## 4. Most of the session was lock queue, for a few minutes of CPU

**Weight:** 1

- **What happened:**
  - Three lock waits came to about 55 minutes:
    - the profile of the 4-seed rules run waited 11 min for 1 min of work;
    - the bound waited 19 min for 3 min of work;
    - premerge waited about 25 min.
  - Each wait was behind other agents' premerge suites and search jobs.
  - The profile was only there to read shares of a run. A share is a ratio,
    and the machine's load affects it little.
- **Cause:** I queued the profile under the lock out of habit. profile.ts has
  `--no-lock` for this. The bound needs quiet CPU less than it seems: the
  probe already alternates plain and added runs, so drift cancels.
- **Suggestion:**
  - A speed brief's first step says: "a share from a profile: `node
    scripts/profile.ts --no-lock`; under the lock only for an absolute CPU
    claim (bench)".
  - Whether an alternating bound (spreads.ts, kit-walk.ts `--repeat`) holds
    up outside the lock with more runs a side is untested. It is worth one
    paired check before a speed round makes that its default.
- **Why it helps:** in a round of three speed agents, each one's first
  answer would take minutes instead of most of an hour.
- **Files:** docs/design/tests.md, scripts/probes/README.md

## What worked well

- The brief's "measure first, stop under ~10%" ended this branch in a few
  hours with one probe and no engine change. Before it, a compile step
  through expr.ts, events.ts and actions.ts looked like the obvious build.
- Round 79's doubling method transferred directly. Making a pure call k
  more times at its outermost site gives a clean upper bound that the
  profile's per-function lines couldn't.
- `profile.ts --read <dir> --lines <f>` on the kept profile answered the
  per-line question with nothing run again.
- Round 78 had already compiled the rule cues (policy.ts compileCue), with a
  comment on what keys the cache. Finding it took one grep.

## Outcome (round 84)

- 1 (Each speed probe writes its own loader hook and its own k× runner): done (f553ae96): agent B: with the round-81-a-buffs-per-hit report's point 2; the three probes' censuses print the same counts.
- 2 (The probes' --help test misses the entry guard spreads.ts uses): done (56951c69): agent A: with the round-74-d-si-rossi report's point 4.
- 3 (Rows and sections appended by parallel agents conflict at every merge of main): done (82ce329f): agent B: `npm run merge` keeps both sides of a Markdown file where each only added lines, naming it to read, and `npm run merge -- --resolve` does so for a plain git merge.
- 4 (Most of the session was lock queue, for a few minutes of CPU): carried (2026-12-22-backlog-after-round-84.md point 18)
