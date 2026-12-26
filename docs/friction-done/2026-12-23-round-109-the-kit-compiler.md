# Round 109: the kit compiler's time (2026-12-23)

Task: make the lean core's kit compiler ten times faster with the same
output, on branch worktree-agent-ad77f9d040f154c18.

## 1. No command says what each step of a compile costs

- **What happened:** the profile was useful until the big causes were gone;
  then every line was below 2% and what was wanted was the time of each step
  (skills, listeners, triggers, …), as a best of many, because the machine's
  load moved a median by a factor of two. I wrote a scratch script that
  makes a copy of compile.ts with a clock around each part, and another that
  applies one edits file, times, takes it back and times again. The second
  one decided which changes stayed: four of them bought 3 or 4% each.
- **Cause:** `node scripts/lean.ts speed --against <ref>` times a whole
  compile, and scripts/profile.ts samples.
- **Suggestion:** a probe scripts/probes/speed/compile-steps.ts: the best time
  of each step of `compileFight`, with `--edits <file>` for the same with and
  without an edits file, in turn. It works on a copy of the package
  (scripts/at-commit.ts makes one), not on the tree.
- **Files:** scripts/probes/speed/compile-steps.ts (new),
  scripts/probes/README.md.
- **Why it helps:** a change to the compiler for its speed can be judged
  alone in a minute. Worth it only if the compiler is worked on again.

## 2. An edits file that deletes can't be taken back

- **What happened:** `node scripts/edit.ts <file> --reverse` refuses an edits
  file with a block whose new text is empty ("a deletion can't be reversed
  (nothing marks its place)"). The header says so, but I met it only after
  applying. My A/B script didn't look at the exit status and went on with the
  tree still changed (my own mistake), and one run of about ten minutes was
  half lost.
- **Cause:** applying says nothing about it, and that is when it is still
  cheap to change the block.
- **Suggestion:** at apply (and `--dry-run`), one line when a block deletes
  its text: "can't be taken back with --reverse: the block at line n deletes
  its text; keep a neighbouring line in both". Small: a note, not a refusal.
- **Files:** scripts/edit.ts.
- **Why it helps:** an edits file meant for an A/B is made reversible before
  it is used.

## What worked well

- Comparing the compiled fight as text against another commit's compiler
  (`node scripts/lean.ts models --against <ref>`, new in this round): a minute
  after each step, and no question whether a step changed something.
- The code review by a fresh agent, who changed the kits on purpose: it found
  that my test of the listeners (every trigger asked about every event of the
  example teams) and `models` both pass with a trigger filed under a wrong
  name. Teams that exist don't show what a new kit would meet.
- `node scripts/at-commit.ts` copies: two compilers in one process, in turn.

## Outcome (round 133)

- 1 (No command says what each step of a compile costs): dropped: worth it only if the compiler's speed is worked on again, says the report itself
- 2 (An edits file that deletes can't be taken back): dropped: one episode; git gives the file back
