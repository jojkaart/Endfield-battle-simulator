# Improvement round 34's own report (2026-12-03)

Task: improvement round 34 (four reports and round 33's backlog, on main at 9f02f5c, every file to itself); its
branch is the round's worktree branch.

## 1. Four reports with twenty points still ran one context out

- **What happened:** the round had four reports (19 numbered points), the backlog's three, and the lead's six themes.
  The context ran out after the thirteenth commit; the work went on from a summary that kept the plan and the
  commits but not the text of the files read (stageRules.ts, castassembly.ts, the backlog were read again, about ten
  minutes), and the scratch edit files of earlier commits came back only as file names.
- **Cause:** round 33's split rule (docs/friction/README.md step 2, this round) counts reports, but the cost is
  points that each need a rerun at the base, a change, a test and a commit: four reports with six, five and four
  points weigh as much as seven short ones.
- **Suggestion:** the split rule counts numbered points: "more than about 15 points (reports' and the backlog's
  carried ones) are two rounds". A `node scripts/friction.ts size` printing the open reports' and the backlog's point
  counts (and the Files lines per point, for lead-files.ts --split) makes it one command.
- **Files:** docs/friction/README.md (step 2), scripts/friction.ts, CLAUDE.md ("Friction reports"; the lead's).
- **Why it helps:** a round finishes in one context; the paperwork's last steps (outcomes, summary) are where a
  summary's missing text costs most.

## 2. A `--all` view replays every log outside the test lock and slows the locked jobs beside it

- **What happened:** to check the new `zmdlogs replay --all --sp --summary` I ran it in the background (a replay per
  development log, about 18 minutes). The identity check queued after it took about three times its
  estimate (its 131 replays shared the cores), and `npm run smoke` waited behind identity in the lock for the whole
  time, its "~4 min" estimate going stale.
- **Cause:** the views that replay every log (`statuses --controls --all`, `stops --all`, `replay --sp --summary
  --all`, …) take no lock, so the lock's estimates don't know the CPU they use; only `statuses --controls --all`
  prints a hint to run it in the background.
- **Suggestion:** a zmdlogs view given `--all` (or more than about ten fixtures) takes the test lock as `--kind
  single` itself (the shared code in zmdlogs.ts's selection, as measure takes it), and prints its estimate and the
  background hint; or the lock's estimate reads the machine's load at queue time.
- **Files:** packages/cli/src/commands/zmdlogs.ts (the `--all` selections), scripts/testlock.ts.
- **Why it helps:** a check queued after a long view gets an honest estimate, and two CPU-heavy jobs don't overlap
  by accident.

## 3. A shell edit that inserts a line was refused as "too complex" for the worktree

- **What happened:** a `sed -i -e '8s|…|…|' -e '108a\…' tests/kit-kay.test.ts` was refused by the worktree
  isolation ("too complex to verify that it stays inside the worktree"), where a one-expression `sed -i` on the same
  file had passed. Redone with two Edit calls: a minute.
- **Cause:** the isolation's verifier rejects an `a\` command (a backslash and an embedded newline in the argument),
  which CLAUDE.md doesn't list among the refused forms (it lists heredocs, multi-line `python3 -c`, chains around
  git).
- **Suggestion:** CLAUDE.md's list of shapes (Worktrees and sub-agents) adds "no sed `a\` / `i\` (an inserted line):
  Edit or scripts/edit.ts"; `scripts/bash-guard.ts --check` could flag it with the same safe form.
- **Files:** scripts/bash-guard.ts, CLAUDE.md (the lead's).
- **Why it helps:** the refused form is named before it's tried.

## 4. A new packages/logs/src file's lead-files family surfaced only in premerge

- **What happened:** the round's first premerge (25 minutes) failed on one test: tests/lead-files.test.ts "puts
  every file of the family directories in a family or in NO_FAMILY with why", for the new
  packages/logs/src/stagereads.ts. `npm run lint:changed` and the touched tests had passed; the fix was one entry in
  scripts/lead-files.ts's `views` family, then a second premerge.
- **Cause:** the test scans the source directories (no import of the new file), so `vitest related` never finds it,
  and lint:changed's REGISTRY_CHECKS run tests/fixture-data.test.ts and assumption-readers for packages/logs/src/
  but not lead-files. The same shape as round 28's fixture-data miss.
- **Suggestion:** lint:changed runs tests/lead-files.test.ts (about a second) whenever a file was added under a
  family directory (`git diff --diff-filter=A` against main); or every source-scan test is listed once with the
  trees it scans, and lint:changed reads that list.
- **Files:** scripts/lint-changed.ts (REGISTRY_CHECKS), tests/lead-files.test.ts.
- **Why it helps:** the miss shows up in seconds instead of after a 25-minute premerge.

## What worked well

- `measure --logs <three>` outside the lock answered "did castassembly's skillPaths move the logs it places" in a
  minute and a half, before the full identity run.
- `friction.ts carry --lists` and `outcomes --commits` filled the backlog and every "done (<hashes>)" from the
  commit messages; this round's fix for the "done … but" sentence came out right in its own outcomes.
- scripts/edit.ts's `<<<<<<< end` appended four outcome sections in one call.

## Outcome (round 35)

- 1 (Four reports with twenty points still ran one context out): done (c8147aa): docs/friction/README.md step 2
  splits a round at more than about 15 numbered points, not six reports; `node scripts/friction.ts size [--files]`
  counts the open reports' and the backlog's points (this round's: 16, two agents) and lists each point's Files line.
- 2 (A `--all` view replays every log outside the test lock and slows the locked jobs beside it): done (7be2344): a
  replaying zmdlogs view over --all or more than ten fixtures runs itself again under the test lock, kind "single"
  (packages/cli/src/viewlock.ts), with a background-mode hint; not from the hit cache, nor inside the lock.
- 3 (A shell edit that inserts a line was refused as "too complex" for the worktree): done (05786a0): bash-guard
  names a `sed -i` insertion (`a\`, `i\`, `c\`) anywhere in its expression and gives the Edit / edit.ts form.
- 4 (A new packages/logs/src file's lead-files family surfaced only in premerge): done (05786a0): lint:changed runs
  tests/lead-files.test.ts when a file is added under a family directory (lead-files.ts FAMILY_DIRS).
