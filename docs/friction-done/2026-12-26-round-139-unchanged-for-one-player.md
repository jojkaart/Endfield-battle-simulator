# Round 139: a timer made while a stop runs waits out its rest (2026-12-26)

Task: one rule of both engines for what is made or falls due inside a stop: a plan with prototypes, a decision by their
numbers, then the code. Branch: worktree-agent-a1ea6f2188223b16b, base 00e36a3c, tested and merged at 38803633.

Four points, 5 weighted, the most costly first. In the first two a tool said "the same" of less than its reader took it
to mean.

## 1. team-ab says "unchanged" of one player, and a decision was taken on it

- **What happened:** the prototype of the world's timers gave ten rows of "unchanged (every seed of its list and its
  scenario's timeline the same: the team page's numbers)". I wrote "every seed of every team the same" into the plan, and
  the lead decided on it. team-ab plays the `tight` player alone, who reacts to everything in 0.3 s. `lean.ts same`, whose
  default player is `logs`, then found other presses in the very same teams. A script showed what each player makes of it
  (final code against the base, 32 seeds, both starts, 64 fights a team):

  | Team | tight | logs | casual |
  |---|---|---|---|
  | Estella | 1 differs | 5, +0.06 ± 0.10% | 8, +0.38 ± 0.33% |
  | Ink Melt | 0 | 0 | 1, −0.01 ± 0.01% |
  | Si-Mimino | 1 differs | 18, +0.29 ± 0.30% | 23, −0.83 ± 0.46% |
  | Typhoeus-Kay | 0 | 0 | 4, +0.26 ± 0.17% |
  | Typhoeus-Perlica | 0 | 1, −0.15 ± 0.15% | 2, +0.03 ± 0.03% |

  The claim had to be corrected in timeline.md, open-problems, the kept diff and the journal, and the rejected prototype
  measured again under all three.
- **Cause:** the table names no player, and neither does the usage. "The team page's numbers" is not true of a row
  whose page leads with the casual player. A rule about what a player can still reach, as an icon's length, is just what the
  fast one doesn't feel. The two tools for "did anything move" have different default players.
- **Suggestion:** team-ab always plays all three players, a row each: how many fights of how many differ, and the paired
  change ± se on both starts. Not "the others only where nothing differs": where the fast player moves, the slow ones may
  move otherwise, and a cheap check in front of the real one has hidden a change here before (round 101, in team-ab's own
  header: 14 of 192 fights moved, "unchanged"). The word becomes "0 of 64 fights differ", which also says how little 32
  seeds exclude: Ink Melt under `logs` has none of 64 and 6 of 192. The bot, the shares and the 60 s timeline stay the
  fast player's. Tried as a script around `efsim rules --player <p> --seeds 32 --json`: all three players, five teams and
  both commits in 73 s of one thread. It goes well with the backlog after round 133, point 10 (lists at commits), which this
  hits again.
- **Files:** scripts/team-ab.ts, tests/team-ab.test.ts, docs/design/tests.md, docs/for-the-lead/ (CLAUDE.md's sentence on
  team-ab)
- **Weight:** 2
- **Why it helps:** every engine and kit round is judged by this table, and the pages' first numbers are the casual
  player's. It costs under a minute more.

Closed by round 140 A, 87e67c5a: a row a list and player, "n of 64 fights differ" and the paired change; no
"unchanged"; with the backlog's point 10.

## 2. `lean.ts same` doesn't compare what a fight ends with, so a changed timer reads as no change

- **What happened:** the lead asked for proof that the prototype had acted at all: a patch that never ran looks the same.
  Nothing said so, and I wrote counters into the core for it, 7 KB of edits and a script, thrown away since. After
  the final code, `same --against 00e36a3c` still said "made-up kits: 240 the same", though the rule lengthens timers in
  many of those fights.
- **Cause:** scripts/lean-same.ts asks the core for the record and the looks, but not for `endState`, which
  packages/lean/src/comparison.ts has in every comparison with the engine. A timer that ends later is seen only where a
  landing or a press hangs on it before the fight is over.
- **Suggestion:** `endState: true` in `sameFights`' call and the state as one more part. Tried in a copy, two lines:

  | | as it is | with the end state |
  |---|---|---|
  | example teams | 5 of 40 differ | 7 |
  | other builds | 25 of 205 | 38 |
  | random lists | 27 of 60 | 37 |
  | made-up kits | **0 of 240** | **66** |

  52 s in all. The last line then says "66 differ, all in the end state alone", which is the proof asked for: it acted, and
  reached no hit. A round that moves a field of the state sees that named too, as it should.
- **Files:** scripts/lean-same.ts, scripts/lean.ts (its header), tests/slow/lean-same.test.ts
- **Weight:** 1
- **Why it helps:** "behaviour-preserving" is claimed by this command. Today it would pass a change of any status's length
  that the fights at hand don't happen to ask about.

Closed by round 140 A, 65352cb0: `same` compares each part of the end state too, named "<part> at the end".

## 3. The unaided simulation gives up a combo by the gate's name, not by what holds it

- **What happened:** the unaided mean went from −21.2 to −21.4%, nearly all of it one fight, d9e5, from −16.1 to −40.7%. The
  rule was right; the view dropped Arcane's combo for good. unaided.ts has the case: a combo held behind an older icon lets
  that icon's combo go first. But it asks `best.gate === "queue"`, and the gate it reads is the one at the logged frame.
  There her cast lock still held too, so it said `lock`. The older icon ended past the fight's end, the engine
  answered "can't start before the fight ends", and nobody judged the press again.
- **Cause:** one press can be held by two gates, and the record keeps the first. The rescue is keyed on that word though
  the icons themselves (`windowsAhead`) are asked right below it.
- **Suggestion:** the condition takes a drop with the gate `lock` too. Tried on d9e5 (`zmdlogs unaided d9e5
  --against-patch`): −40.7 → −16.1%. Not run over `--all`, so a mean before and after belongs to the fix. A made-up case in
  tests/unaided.test.ts: a cast lock and an older icon at once, the icon outlasting the fight. The entry "A press behind an
  icon that outlasts the fight is dropped too soon" in docs/open-problems.md names `judgeFrom` as the place; it is this
  condition, and the entry goes with the fix.
- **Files:** packages/logs/src/unaided.ts, tests/unaided.test.ts, docs/open-problems.md
- **Weight:** 1
- **Why it helps:** the unaided mean judges engine rules, and here again it counted against a right one (the backlog after
  round 133, point 12, from another side).

Closed by round 140 A, 262bde29: as suggested. d9e5 −16.1%, the mean −21.4 to −21.2%, no other fight. Asked of a drop
by any gate nine more moved, both ways: not taken.

## 4. The run that names every failure came last once more

- **What happened:** lint:changed named `premerge --only test,logs` as still to run, before the last measure, after each
  of my commits. I went on to the measure, the five pages (28 minutes) and the journal, and the whole premerge
  then failed after 16: seed 72's pinned difference had other numbers, and the mutation test had no fight that shows a trigger's
  Lift isn't forced. Both were the tests' alone, by luck: had it been the core's, all pages would have been filled twice.
- **Cause:** the same as the round 134 report's point 4, a round later and without a review in between, so its
  sentence in docs/review.md wouldn't have reached me. The line stands at the end of a check that passes. Nothing that
  costs something asks for it.
- **Suggestion:** besides that point's: `scripts/team-pages.ts`, asked to fill, says first when the code it is about to
  play has no such pass, and goes on. The record is there, since premerge reuses it. The filling is the most expensive
  step that depends on the behaviour being final, and the one done last by habit.
- **Files:** scripts/team-pages.ts, tests/team-pages.test.ts, scripts/premerge.ts
- **Weight:** 1
- **Why it helps:** two rounds running lost a premerge to it, and the next may lose the pages.

## What worked well

- **The random fights of made-up kits, both engines.** They showed at once which meant differences the rule had closed.
- **`at-commit --patch` and `efsim rules --player --json`:** each "what would it move?" (the icons alone, the Stagger, the
  rejected prototype) was an edits file of ten lines and three minutes.
- **`team-pages.ts` naming the rows that turned:** two to read instead of 280 changed numbers.
- **A lead who asked for proof of a "nothing moved".** That question found point 1.

## Worth keeping from scratch/

Nothing. The rejected mapping is in docs/tried/. The other files of scratch/proto/ are its steps (the timers, the triggers'
hits, the icons, the waits each alone) and are superseded by the merged code or refuted by the logs; the counters are what
point 2 makes unneeded. scratch/players-ab.ts, 22 lines, is point 1's table: whoever builds that writes it into team-ab, and
`efsim rules --player` gives the same numbers until then.

## Outcome (round 140)

- 1 (team-ab says "unchanged" of one player, and a decision was taken on it): done by agent A, 87e67c5a: the line under the point says how
- 2 (`lean.ts same` doesn't compare what a fight ends with, so a changed timer reads as no change): done by agent A, 65352cb0: the line under the point says how
- 3 (The unaided simulation gives up a combo by the gate's name, not by what holds it): done by agent A, 262bde29: the line under the point says how
- 4 (The run that names every failure came last once more): done by agent B, 2ed71ec5: team-pages.ts counts the test files without a pass at the code it is about to play, names the run, and goes on
