# Round 70 F: friction.ts, check-links, lead-files and docs (2026-12-18)

Task: agent F of friction round 70, restarted from f8b1f3b after the owner's pause. The work: friction.ts's
paperwork drafts (`outcomes --apply`, `carry --title`, docs-only commits beside code), `check-links --renumber-test
--side` inside a merge with premerge's preflight clash check, the in-game queue table without its rank column, a
timeline.md paragraph on jumps and cast-bound buffs, and `lead-files --record type:<Name>` with a chain-shift test.
Branch worktree-agent-a3225bfa6ff3022fb, merged at d33e3f55.

## 1. snapshots:update replayed the pending logs for a change identity had called unreachable

- **What happened:** the branch changed scripts, docs and one comment in packages/engine/src/buffs.ts. `node
  scripts/identity.ts --base f8b1f3b` ended `EFSIM-DONE identity same`: "the replay can't move: 17 changed file(s),
  none of them read by the log check … only the compiled data hashed". `npm run snapshots:update` then waited 29 min
  in the lock and ran the pending logs' step anyway: "the pending logs' step runs: no kept run read these inputs (key
  4dc4209aa09b; node scripts/test-inputs.ts --log-reach says the same), and no identity proof of a move from one". The
  step and the check took about 10 min more, and found "No log's verdicts moved". premerge then ran both suites again
  (1184 s, after its own queue). That is about 75 min of lock time for a change no log's check reads.
- **Cause:** two rules disagree about the same change. identity reads the log check's reach by code without
  comments and says no log can move. snapshots:update keys a kept run by its inputs, and the base f8b1f3b had no kept
  run at those inputs. identity keeps a proof only from a run over every log (`--full`), so its cheap "same" was
  no proof. I did not check whether the buffs.ts comment alone changed the key (`--log-reach` said it "says the
  same", without naming the file).
- **Suggestion:**
  - Let identity's cheap "same" keep a proof whenever `--log-reach` finds no changed file the pending logs' check
    reads. The check reads none of them, so the base's verdict snapshots are this tree's. snapshots:update could
    then copy the base's committed pending files, as it does for a planning/ or CLI change (logCheckFileKeys).
  - Have `--log-reach`'s line, in snapshots:update and lint:changed, name the changed files that put the key out of
    reach, so a comment-only engine edit shows up as the cause.
  - Failing both: the lead's round-start measure could also keep a snapshots run of the base, the way it keeps a
    measure of the base (CLAUDE.md "The lead: at a round's start").
- **Files:** scripts/identity.ts, scripts/snapshots.ts, scripts/test-inputs.ts (logReach, logCheckFileKeys),
  tests/identity.test.ts, tests/snapshot-file.test.ts.
- **Weight:** 2
- **Why it helps:** a tooling agent's final snapshots:update is most of its lock time, and in a tooling round most
  branches change nothing the log check reads. Six agents each waiting about 40 min for that step shows up in every
  other agent's queue as well.

## 2. lead-files' brief line names paths that don't exist

- **What happened:** `node scripts/lead-files.ts --record type:ChainStep` (and every `--record`) ends with "For the
  brief … : engine/src/timeline/state.ts, engine/src/timeline.ts, …". The steps above that line print the real
  paths, `packages/engine/src/timeline/state.ts`. The brief line strips `packages/` (lead-files.ts main:
  `f.replace(/^packages\//, "")`). docs/friction/README.md tells a brief to paste that line as it is. So a brief gets
  "engine/src/…" paths. `lead-files --files-line` would flag those as "no such file or folder", and an agent reads
  them as one step removed from the tree.
- **Cause:** the shortening dates from before `--files-line` checked a Files line against the checkout. The two
  forms now disagree, and no test reads the brief line.
- **Suggestion:** print the paths whole in `--record`'s brief line (the same in `--command`'s and `--split`'s, if
  they shorten too). Add a test that every path in the line passes checkFilesLine.
- **Files:** scripts/lead-files.ts (main's `--record` output), tests/lead-files.test.ts.
- **Why it helps:** a brief's may-touch list can then be pasted and checked with the tool the README names for it.

## 3. Every test that needs a throwaway git repository builds its own

- **What happened:** the conflicted-merge test for `--renumber-test --side` needed a repository with two branches,
  a conflicting merge and MERGE_HEAD. tests/doc-links.test.ts already had one hand-made `git` closure (`spawnSync`
  with `-c user.email=t@t -c user.name=t`, `init -q -b main`, add, commit). I wrote a second one beside it. Twelve
  test files do the same (`rg -l '"init", "-q"' tests`: at-commit, commit-hunks, data-ls, doc-links, measure-parts,
  measure, merge, premerge, runstate, split-module, test-inputs, tried). Each writes files, commits and reads
  `rev-parse` in its own way. Finding the right flags for a quiet, identity-free merge that is expected to fail took
  a few tries.
- **Cause:** tests/helpers/ has a script-copy helper for a throwaway repository's scripts (copyScriptClosure), but
  none for the repository itself.
- **Suggestion:** add tests/helpers/git-repo.ts, `tempRepo()`: a temp directory with `git(...args)` (author set,
  status returned), `write(path, text)`, `commit(message)` (add all, return the hash), `branch(name)` and
  `mergeExpectingConflict(ref)`. Move the twelve files to it as they are next touched, not in one sweep.
- **Files:** tests/helpers/git-repo.ts (new), tests/doc-links.test.ts (first user).
- **Why it helps:** every new git-reading script's test (premerge, runstate, check-links, friction) starts from a
  few lines, and the throwaway repository's quirks (identity, default branch, quiet merges) are solved once.

## What worked well

- `node scripts/edit.ts`'s "nearest: line n" pointed at the line my block missed (an unread doc comment before
  the anchor), so the fix took one try.
- `runstate.ts wait … --limit 9.5` carried identity, snapshots:update and premerge through their queues. Its status
  line ("in the lock's queue for 6 min, estimated ~45 min more"; "356 of 356 files done") said what was left.
- The restart note named the base and what had been lost, so starting from f8b1f3b was unambiguous.
- `friction.ts size --files` gave each point with its Files line. That made the restart's first hour reading,
  not searching.

## Outcome (round 71)

- 1 (snapshots:update replayed the pending logs for a change identity had called unreachable): done (cdcc2c28): agent A: snapshots.ts pendingSource takes, in order, a kept run, an identity proof, then premerge's log-suite passes at HEAD's narrow keys (passedPending: HEAD's committed pending and hold-out files are what the step writes), says which at queue time, and where the step runs names the changed files that reach the pending inputs (pendingReachLines through test-inputs.ts logReach); identity's cheap "same" says what snapshots:update will do (snapshotsPlanLine). The lint:changed half, which A left as B's file, was already so: lint-changed.ts logReachLine (2301e09f, round 70) names the first four reaching files (`node scripts/test-inputs.ts --log-reach --since d7384bdd` prints them as "closure packages/engine/src/assumptions.ts", …) and says a comment alone reaches nothing. The suggestion's third bullet (a kept snapshots run of the base) was its fallback, not needed.
- 2 (lead-files' brief line names paths that don't exist): done (4d3ae31d): agent E: the brief lines of `--record`, `--command`, `--split`, `--profile` and the unheld families print whole paths (briefFiles), with a test that every path of those lines passes checkFilesLine.
- 3 (Every test that needs a throwaway git repository builds its own): done (96acfdb9): agent B: tests/helpers/git-repo.ts (a throwaway repository: git, write, commit, branch, a merge expected to conflict), tests/doc-links.test.ts's renumbering tests and tests/edit-guard.test.ts's dropped-export test its first users; the other files move to it as they are next touched.
