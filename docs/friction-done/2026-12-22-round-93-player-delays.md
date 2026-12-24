# Round 93: the player's delays (2026-12-22)

Task: a reaction delay for each thing the player notices instead of each
rule of the list, so that a list reworded is worth the same; then every
list and the slot of Mimino again. Branch: the worktree
agent-acdba71be0f19b338, base 8c7445e0, main merged at 0944b766.

## 1. The expensive tables were made before the code review, twice for nothing

- **What happened:** the brief put the review after "the code and
  measurements are done". The review replaced the rule, so every casual
  number made before it was void. The second
  set was cut short when the next round was decided to change the engine
  under it anyway, and part of the first set was void once more by round
  91's merge.
- **Cause:** docs/review.md step 4 asks for "the comparison or measure that
  the change needs" before the review, without separating the small proof (does
  the rule do what it says) from the big tables (what it does to every
  list).
- **Suggestion:** in docs/review.md, step 4 says "the named tests and the
  smallest measurement that shows the rule works; a table over every list,
  log or team only after the review's findings are in and main is merged",
  and a brief that asks for such tables names what is about to change under
  them (a merge due, a default about to move).
- **Files:** docs/review.md
- **Why it helps:** the tables are the largest cost of a rule change, and a
  review that finds something voids all of them.

## 2. `with-lock --each` was stopped by the 2 h limit in the middle of a job, and nothing had said so

- **What happened:** nine jobs in one `--each` file, each declared
  `--expect 8`; they took 20 to 37 min each with their waits. The background
  limit killed the chain in job 6, whose half hour was lost. `--each` had
  not said how the sum of its jobs stood against the limit. Job 5, waiting
  to write a file, left the file of the same name from an earlier run
  behind, and I read its old numbers for a minute as the new ones.
- **Cause:** a single job prints its wait and warns at 2 h; the chain never
  adds its lines up.
- **Suggestion:** `--each` prints its lines' expected minutes added up at
  the start and warns over 100 min; given the same file again it skips the
  lines whose log ended with exit 0 at the same commands
  (`<its log>.done`, or the exit lines it already prints), so "start it
  again" carries on where the limit cut it.
- **Files:** scripts/lock-each.ts, scripts/with-lock.ts
- **Why it helps:** the limit is the same for every agent, and a chain is
  how several short jobs are meant to be run.

## 3. bench took an option it doesn't know for a command to time

- **What happened:** `npm run bench -- --lock --runs 5 --at A "…" --at B "…"`
  (the option is `-n`) timed four "commands", `--runs` and `5` among them,
  each failing three times, and ended `fail` after the two real ones had
  run. Its ticket was estimated at 120 min for the two unknown commands, so
  the first start would have blocked every other agent's long jobs.
- **Cause:** every argument that isn't a known option is a command.
- **Suggestion:** bench refuses an argument that starts with `-` where a
  command is expected, naming `-n` for `--runs`.
- **Files:** scripts/bench.ts
- **Why it helps:** the mistake costs an exclusive ticket, the scarcest
  thing on the machine.

## 4. Whether each rule of a new mechanism is tested was a hand-made script

- **What happened:** the reviewer found rules of noticing.ts that no test
  would miss. I wrote a scratch script that takes each rule out in turn (22
  text replacements) and runs the two test files; it found
  untested rules, and after each redesign it said
  which rules no test would miss any more.
- **Cause:** nothing in the repository does it; the coverage record says a
  function ran, not that a test would fail without it.
- **Suggestion:** `node scripts/mutate.ts <file of replacements> --
  <test files>`: each replacement (scripts/edit.ts's format, one block each,
  named) applied alone to a copy, the tests run, the ones nothing fails
  for listed. docs/review.md names it as what an author runs before
  asking for a review of a new mechanism.
- **Files:** scripts/mutate.ts (new), docs/review.md
- **Weight:** 2
- **Why it helps:** "is each rule tested" is a question every review asks,
  and a reader can only guess at it.

## What worked well

- The code review. A fresh agent with a prototype of its own found
  what my tests had not: the design kept state that a wording could
  touch. The rewrite is shorter than what it replaced.
- A wording as a named function from a list to a list
  (scripts/probes/player/wordings.ts): the unit test and the probe share
  them, and each exploit the reviewer thought of became one line.
- `scripts/at-commit.ts <ref> --run <script>`: the same probe on both codes,
  which the pinned seeds made exact ("+0.0% ± 0.0" was a proof, not a
  figure).

## Outcome (round 110)

- 1 (The expensive tables were made before the code review, twice for nothing): in the backlog (2026-12-24-backlog-after-round-110.md point 8, share 2)
- 2 (`with-lock --each` was stopped by the 2 h limit in the middle of a job, and nothing had said so): done (f1b5def1, 73af51a7): agent A: `with-lock --each` ends before the limit, `--from <n>` goes on
- 3 (bench took an option it doesn't know for a command to time): in the backlog (2026-12-24-backlog-after-round-110.md point 10, share 2)
- 4 (Whether each rule of a new mechanism is tested was a hand-made script): in the backlog (2026-12-24-backlog-after-round-110.md point 9, share 2)
