# Round 107: contribution on the lean core (2026-12-23)

Task: step 4 of the lean core's stage 3; branch
worktree-agent-a01a878708823fb3f. The most costly points come first.

## 1. Faults can be put into the core, but not into the TypeScript that reads it

- **What happened:** the report's rules are TypeScript now (packages/lean
  contribution.ts). To see whether its tests notice a broken table I wrote a
  scratch script that puts in one replacement at a time, runs the test file and
  takes it out again: about 55 faults. It found lines that did nothing and
  several rules no test held. The reviewer found two more.
- **Cause:** `node scripts/lean.ts break` does this for a line of the Rust core
  alone. The same work was done by hand for step 3.
- **Suggestion:** let `break` take a TypeScript file and a list of
  replacements ("from", "to", one a block, as scripts/edit.ts reads them), with
  the test files to run, and print a line a fault: which tests fail, or that
  none does. Restore the file when interrupted.
- **Files:** scripts/lean.ts
- **Weight:** 1
- **Why it helps:** docs/review.md asks for tests that notice; this is how to
  know, and stage 4 moves more reports into TypeScript.

## 2. identity.ts calls a deleted field a change of every log

- **What happened:** the port deleted `inflictionBy`, a field of a status event
  that nothing else read. identity.ts said "differ" for 91 development logs and
  27 hold-outs, all of the former in `statuses`. With a script of my own I could
  show on eight development logs that the field alone was the difference. For
  the hold-outs only the count is there, so nobody can tell.
- **Cause:** a part is hashed as JSON, whole. For a job's answers `--worker`
  tells apart a field only the tree adds; a field that went has no such case.
- **Suggestion:** an option that names fields to leave out on both sides
  (`--without inflictionBy`), said in the result line. The hold-outs' count then
  answers too, without naming a log.
- **Files:** scripts/identity.ts, scripts/measure-jobs/identity.ts
- **Weight:** 1
- **Why it helps:** the later stages delete much of the engine's record.

## 3. Nothing says how to play a fight on the old engine

- **What happened:** a test needed the same fight on the old engine, to hold
  the line a report prints there. I used `dodge`, which the core refuses, and
  the test compared two different fights: it gives the enemy attacks. The option
  that changes nothing is `keepInputs`, which I found only by reading the
  compiler's refusals.
- **Cause:** which engine plays follows from what the core refuses.
- **Suggestion:** a helper in tests/helpers/ that returns a scenario only the
  old engine plays, saying which refusal it uses, until step 5 removes the need.
- **Files:** tests/rules-cli.test.ts, tests/helpers/lean-rules.ts
- **Weight:** 1
- **Why it helps:** step 5 tests the same border from the other side.

## 4. lean-instructions.ts prints two units under each other

- **What happened:** I told the lead that one function was over a quarter of a
  run, and they planned a round for it. It is 5.5%: I had divided the function's
  count by the number in the line above.
- **Cause:** the first line says "M a fight"; the functions below it are of all
  five fights. Only the header comment says so.
- **Suggestion:** print the functions per fight as well, with their share of the
  run in percent.
- **Files:** scripts/probes/speed/lean-instructions.ts
- **Weight:** 1
- **Why it helps:** a speed round starts from exactly this number.

## What worked well

- Saving 104 of the old engine's reports before the deletion: every later change
  of the port was compared with them, outside the lock.
- lean-instructions.ts: an exact count on a loaded machine. It decided in
  minutes that asking the flag once a landing was worse, while the timed run
  waited for the lock.
- The made-up kits (scripts/lean-kits.ts): each rule of credit is a fight whose
  numbers can be worked out on paper.

## Outcome (round 133)

- 1 (Faults can be put into the core, but not into the TypeScript that reads it): done by round 112, 7a87708c: scripts/faults.ts
- 2 (identity.ts calls a deleted field a change of every log): dropped: one episode, settled on eight development logs; the old engine's records go whole, not field by field
- 3 (Nothing says how to play a fight on the old engine): no longer needed: round 116, every rule list plays on the core and `rules` has no way back to the old engine
- 4 (lean-instructions.ts prints two units under each other): carried (2026-12-26-backlog-after-round-133.md point 8)
