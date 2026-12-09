## 2026-12-09: Round 68 E: friction tools, lead files and the waiting rule

Goal (friction round 68, agent E): twelve weighted points on the friction
tools, the lead's file lists, edit.ts and commit-hunks, check-links, the
waiting rule. A tooling round: no verdict, snapshot or team number moves.

Done:
- docs/lead-families.json `kinds`: "unaided", "combo order" and "press
  order" name timing.ts windowsAhead, and two new kinds name timing.ts
  gatesFrom and buttons.ts attackInputSkill, so `lead-files.ts unaided`
  prints the engine's press-order homes first (round 67's Typhoeus fix
  sat in windowsAhead, nobody's brief).
- lead-status.ts with several leads ranks open-problems sections and
  journal entries by how many leads each names, orders each lead's
  mentions by that rank, caps each list at 20 lines (`--all`): `2ca3
  Typhoeus hold` 158 KB → 33 KB.
- `check-links.ts --renumber-test <old> <new> [--since <ref>]`: renumbers
  the branch's in-game test in the lines it added (heading, links, queue
  row, reply, "test N"), refuses a number taken, lists the other lines
  still naming the old number.
- `edit.ts --reverse` and `commit-hunks.ts --edits <file>…`: one point's
  edits taken out of the tree, or staged alone (the index's text with its
  blocks applied). Decided: a block a later point superseded (an import
  line two points extend) stages its own intermediate text; only a block
  still pending in the tree is refused, since the stricter "the tree
  holds it" check refused exactly the case the report described.
- `runstate.ts wait`'s exit-75 line carries the run's progress (the lock
  queue's estimate or the tests' file count), and docs/design/tests.md
  "The waiting rule" names the sub-agent's foreground form.
- `lead-files.ts --record ticket[:<field>]`: the lock's Ticket, its makers
  (runLockedAsync / holdLock callers) and a field's writers under scripts/.
- friction.ts: a From parenthesis read to its balancing `)`
  (numberedParts); `outcomes --backlog` flags every backlog point's From
  line; a merge names no point and journal-plus-design-doc commits beside
  a code commit are left out; `summary --merge-tests`; outcomes' tally
  by kind; summary's backlog Task paragraph; a test that every open
  report's brief name credits it alone.
- docs/friction/README.md: each branch writes its own journal entry, a
  shared record's writers in the brief, the merge tests' line.

CLAUDE.md proposals: docs/for-the-lead/round-68-e.md (the waiting rule's
sub-agent form, `--record ticket`, the journal line, a test number per
agent, `commit-hunks --edits`, lead-status's ranking).
