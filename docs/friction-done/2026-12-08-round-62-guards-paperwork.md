# Round 62: guards, lead-files and the paperwork (2026-12-08)

Task: friction round 62's agent D. Eight points (the guard's copy, kept-records views in the guard, `git merge
--no-stat`, `lead-files --files-line`, `--record`'s writers, carry's From flags, windowOf, one definition of "an icon
up"), then the round's paperwork for all four agents after A, B and C merged. Branch of worktree
agent-ac35c449c50ecea1f, base 75a0885.

## 1. The paperwork comes last, after a full share of points, and the context ran out right before it

- **What happened:** my eight points took the context to its end. It was summarized right after I merged main (A, B
  and C) and before any of the paperwork. Then I re-read the outcome drafts, the carry output, A's journal entry for
  its carried part, the round-60 summary as a model, and the eight reports' headings, all of which I had read once
  already. The paperwork itself (carry, outcomes for 30 points over eight files, the summary, the journal, the
  roadmap, the final snapshots:update and premerge) took a fresh third of a context.
- **Cause:** docs/friction/README.md step 2 counts the paperwork as about two points, so the paperwork agent takes
  10 weighted points against the others' 12. But the paperwork can't start until every other branch has merged. So
  it always runs at the end of the longest context of the round, and it reads the other agents' work, which none of
  its own points loaded. My eight points weighed 8 (no engine-record point), plus 2 for the paperwork, which is the
  ceiling, and it still didn't fit.
- **Suggestion:** count the paperwork as three points (`friction.ts size --paperwork` gives that agent 9 points of
  its own, not 10), or hand it to a fresh agent once the branches have merged. A paperwork-only agent's brief is
  short: the processed reports, the branches with their letters, what each one carries (the lead's message to me
  had all of it), and the commands of step 5. With a fresh agent, the fourth agent takes 12 points like the others.
- **Files:** docs/friction/README.md (step 2's paperwork weight, step 5), scripts/friction.ts (sizeReport's
  `--paperwork` ceiling), tests/friction.test.ts
- **Why it helps:** the round's last step, the one that writes what the next round reads, runs on a context with
  room for it, and nothing is read twice across a summary.

## 2. A test's fake checkout tripped the source-scan registry, and only smoke caught it

- **What happened:** tests/friction.test.ts gives `sizeReport` a fake checkout whose paths include
  `"packages/logs"`. The file also lists folders with readdirSync elsewhere. tests/test-inputs.test.ts "registers every
  test that lists a packages/ folder" took it for a source scan that is missing from REGISTRY_CHECKS. `npm run
  lint:changed` passed and so did the commit guard. The failure came in `npm run smoke` (the test-inputs file is
  among those it runs). Then I had to rewrite the fake (`l.startsWith("packages/logs.")`, ecfda8a), run the related
  files again, and make one more commit.
- **Cause:** the check is a whole-file text match (LISTS and PACKAGES_FOLDER anywhere in the file), and only the
  registry's own test file runs it. lint:changed runs the registry checks by the folders a check scans. A changed
  test file under tests/ is in no scanned folder, so nothing at commit time runs the match on it.
- **Suggestion:** lint:changed runs the same match (move LISTS, PACKAGES_FOLDER and NOT_SCANS from
  tests/test-inputs.test.ts to scripts/test-inputs.ts, which the test then imports) on each changed `tests/**/*.test.ts`.
  When the match is found, it prints the test's message (add the test to REGISTRY_CHECKS, or to NOT_SCANS with why)
  and the line that holds the literal. It is a text check of the changed files, so it costs milliseconds.
- **Files:** scripts/test-inputs.ts, scripts/lint-changed.ts, tests/test-inputs.test.ts
- **Why it helps:** a test file that looks like a scan fails at its commit, with the line to change, not in a
  smoke run several commits later.

## 3. The outcome and summary drafts list the paperwork commits under every point they name

- **What happened:** `friction.ts outcomes --commits 75a0885..HEAD --agents …` drafted every point's line from the
  subjects of the commits that name it. Four commits name points only because CLAUDE.md asks every message to:
  - e01af3f, my for-the-lead file, named in six of my points;
  - 99f3b17, A's journal entry and for-the-lead file;
  - f6c04b5, B's for-the-lead file;
  - ecfda8a, the test fix of point 2 above.

  Each line came out as "done (3bb1968, e01af3f, ecfda8a): …; for-the-lead: round 62 D's CLAUDE.md lines; friction.test:
  …". I wrote a scratch script (scratch/apply-outcomes.ts) to strip those hashes and subjects from 30 lines before
  appending them. `friction.ts summary` drafts the same lines. It also lists 71af6ce twice under A, once per point it
  names, and orders the agents B, C, D, A, by their first commit instead of their letters.
- **Cause:** outcomes and summary take every commit in the range whose message names a point as that point's work.
  A commit that touches only docs/for-the-lead/, docs/journal/ or docs/journal.md is paperwork, but nothing tells it
  apart.
- **Suggestion:** outcomes and summary decide by the files a commit changed (`git show --name-only`). A commit that
  changes only docs/for-the-lead/, docs/journal/, docs/journal.md or docs/roadmap.md is left out of a point that
  has another commit, or printed after it as "(paperwork: e01af3f)". summary orders agents by their `--agents`
  letters and joins one commit's points on one line ("71af6ce (backlog-after-round-60 point 2,
  round-60-measure-records point 1)").
- **Files:** scripts/friction.ts (outcomes, summary), tests/friction.test.ts
- **Why it helps:** the drafts go into the reports nearly as they are; the paperwork's editing pass shrinks to the
  carried parts.

## 4. A for-the-lead block's new citations aren't checked, so the lead fixed one by hand

- **What happened:** my round-62-d.md block for the test helpers cited "state.ts windowOf (statekey.ts
  windowKeyPart)". `node scripts/check-links.ts` passed on my branch. When the lead applied the block,
  check-links didn't resolve "state.ts windowOf": packages/engine/src/timeline/state.ts declares no windowOf, and the helper
  is tests/helpers/state.ts. The lead rewrote it as "tests/helpers/state.ts windowOf". I had not checked the short
  form against the other files of that name.
- **Cause:** check-links reads a proposal's old text, to mark the CLAUDE.md citations it replaces as proposed, but
  it doesn't check the new text (scripts/check-links.ts, "A branch's proposals carry the old citations on purpose:
  not checked"). So a citation that would fail in CLAUDE.md passes in docs/for-the-lead/.
- **Suggestion:** check-links runs its citation check (staleCitations' resolution) on each proposal's new text as if
  it were CLAUDE.md, and fails on a citation there that no file of that name declares. Its message names the file
  that does declare it, like `--propose`'s proposedLine. The old text stays unchecked.
- **Files:** scripts/check-links.ts (leadProposals, staleCitations), tests/doc-links.test.ts
- **Why it helps:** a proposal reaches the lead in a form that applies and passes, and the citation is fixed by the
  agent who knows which file it meant.

## 5. friction.ts's subcommands don't answer `--help`

- **What happened:** `node scripts/friction.ts outcomes --help` failed with "Unknown option '--help'". So did a
  guessed `--out`. I grepped the script's header and its usage line for the options instead.
- **Cause:** each subcommand parses its own options, and none of them declares `--help`.
  tests/script-help.test.ts runs only `<script> --help`, which friction.ts answers from its header, so no test
  reaches a subcommand.
- **Suggestion:** friction.ts answers `<sub> --help` with that subcommand's header paragraph, as `tried.ts new
  --help` already prints its usage. script-help runs `<script> <sub> --help` for each subcommand a header's usage
  lines name.
- **Files:** scripts/friction.ts, tests/script-help.test.ts
- **Why it helps:** the paperwork's commands show their options where they are run.

## What worked well

- The From line's part form ("point 2 (the queue-time estimates of a totals-routed variant)") made `outcomes` write
  "done (71af6ce) but the queue-time estimates … (carried: … point 2)" on both points that share the part, with no
  editing. carry printed no flags on the carried point.
- `node scripts/edit.ts docs/for-the-lead/round-62-d.md --status` confirmed after merging main (with A's, B's and
  C's CLAUDE.md lines applied) that all six of my blocks still applied.
- `node scripts/identity.ts --base 75a0885` proved the moves in one run, and its "the same" line named the related
  tests to run.
- The lead's message carried each branch's letter, its carried part and the decision on the round-62 reports, so
  the paperwork needed no questions.

## Outcome (round 64)

- 1 (The paperwork comes last, after a full share of points, and the context ran out right before it): done (e822a2b): agent D: the paperwork is a fresh agent's, launched after the round's merges (docs/friction/README.md steps 2 and 5; `friction.ts size --paperwork` refused saying so)
- 2 (A test's fake checkout tripped the source-scan registry, and only smoke caught it): done (0de0f33): agent B: lint:changed runs the source-scan registry's text match on each changed test file
- 3 (The outcome and summary drafts list the paperwork commits under every point they name): done (f84864d): agent D: friction.ts outcomes and summary leave a paperwork commit out of a point another commit names, list a commit once, and order the agents by letter
- 4 (A for-the-lead block's new citations aren't checked, so the lead fixed one by hand): done (feadb40): agent D: check-links checks a for-the-lead block's new citations as CLAUDE.md's
- 5 (friction.ts's subcommands don't answer `--help`): done (7dcd2e8) but runstate.ts's subcommands (carried: 2026-12-08-backlog-after-round-64.md point 3): agent D: `<sub> --help` prints a subcommand's usage lines (scripts/usage.ts printSubcommandHelp), and script-help runs it for each subcommand a header names
