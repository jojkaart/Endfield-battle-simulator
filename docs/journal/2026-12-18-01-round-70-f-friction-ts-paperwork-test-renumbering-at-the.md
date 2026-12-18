## 2026-12-18: Round 70 F: friction.ts paperwork, test renumbering at the merge, lead-files sub-records

Goal: agent F of friction round 70 (restarted from f8b1f3b after the owner's pause): friction.ts's paperwork drafts,
in-game test numbers clashing at a merge, the queue table's rank column, a jump's effect on a cast-bound buff
written down, and lead-files for a sub-record's field.

Done:
- friction.ts (the round-68-paperwork report points 1 to 3): a commit of docs alone (the journal, open-problems, a
  design doc: isDocsOnly) is left out of a point a code commit names, and the backlog's Task draft leaves out the
  branches' journal commits; `outcomes --apply <edited printout>` appends each section to its report, all or
  nothing; `carry --title` prints the new backlog's title and a Task placeholder that `summary --backlog` replaces.
- check-links (the round-68-friction-tools report point 2): `--renumber-test <old> <new> --side ours|theirs` inside
  a conflicted merge, by the line texts that side added; refused there without `--side`. `testNumberClashes` names a
  number both sides added or a heading held twice; premerge --preflight reports it (a note in D's file).
- docs/in-game-tests.md's queue table lost its `#` column (the round-69-team-chains report point 4): the rows'
  order is the rank, so an insert is one line. Dropping it was simpler than a generated column: nothing read it.
- docs/design/timeline.md and buffs.ts remainingOf's comment (the round-69-fire-chains report point 4).
- lead-files `--record type:<Name>` and a record header naming its declaration's file (the ticket's said
  testlock.ts); tests/chain-shift.test.ts holds shiftOperator's copy to every ChainStep field through a
  Required<ChainStep> literal (the round-69-cast-locks point 4, the round-68-measure-lock point 5).
- The round-68-friction-tools report point 3 was already so: b7c6aed spreads HOLDOUT_PATHSPECS in RENUMBER_PATHS.

No engine behaviour changed (buffs.ts: a comment). CLAUDE.md lines: docs/for-the-lead/round-70-f.md.
