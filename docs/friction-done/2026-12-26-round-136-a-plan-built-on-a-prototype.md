# Round 136: a plan built on a prototype (2026-12-26)

Task: a plan for the last stage of the lean core (the log check played on it), with a throwaway prototype, reviewed and
reworked. Branch: worktree-agent-a543116bb6b8578f5, base b5028b9b, tested at 31a033ab, merged.

Five points, 7 weighted, most costly first. The common thread: two of my claims were wrong in the first plan (which probes
are unused, why the prototype lost hits). Both times I had a right number for another question than the one I answered.

## 1. Which files name this file: no command says so, and three counts gave three answers

- **What happened:** the plan said "71 probes not named once since round 46: those can go at once", and the lead asked me to
  delete them, each checked first. Two could go: 68 of the 71 are named by a standing doc, code, a test or another probe,
  mostly as the source of a number in docs/open-problems.md; the last stays for an open oddity.
- **Cause:** mine first. My script searched only the journal and the friction reports since a date. That answers "who has
  talked about it lately", and I wrote it down as "nobody needs it". Two things then made the right count hard:
  - Docs cite a probe in three ways: by its path, by folder and name, by its bare name (`tick-gaps.ts`). A search for
    paths alone calls 24 of today's 227 probes unnamed; 14 of those are cited by their bare name.
  - A search for the bare name finds other files: `casts.ts` is a probe and a zmdlogs view, and `stats/names.ts` shares
    its name too.
  - `zmdlogs which "which probe does no document or test name"` offers nothing near. `test-inputs.ts --related` knows who
    names a declaration, not a file.
- **Suggestion:** `node scripts/check-links.ts --named-by <file or folder>`: per file who names it, in four groups:
  standing docs with their line, code and tests, other probes, history (journal, friction reports, docs/tried, the
  probes' own README). A bare name counts as "maybe" where another tracked file has the same one, and as a citation
  where none has. A folder ends with the list "only history names these", which is the only list one may delete from. I
  tried the count on today's tree (a script of 20 lines, half a second): ten probes are named in history alone, e.g.
  rossi/combo-crit-ends.ts and totals/stage-kills.ts. I haven't looked at whether they can go. scripts/probes/README.md
  says in a sentence that a probe is deleted only from that list.
- **Files:** scripts/check-links.ts, tests/doc-links.test.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** without the lead's check of each file, 68 probes that something still names would be gone.
  Every clean-up round asks this question of probes, views or docs.

## 2. A prototype's average hid that its main input did harm

- **What happened:** the first plan reported 73.8% of the hits exact, up from 57.7% with presses alone, and put the rest
  down to Kay's pickups, the enemy's HP and "order, perhaps". The reviewer looked fight by fight: with the logged
  landings given, 14 of 59 fights were *worse* than without. That was a mistake in my driver (landings put on hits the
  cast skips), worth several points, and the plan's list of causes was wrong with it.
- **Cause:** I had switched each input off and looked only at the average over all fights. An input that carries only facts
  from the log can't rightly make a fight worse, so every such fight is a bug, and I never listed them.
- **Suggestion:** docs/review.md, step 1, one sentence: a prototype's number comes with the cases its change makes
  worse, each with its cause or "not looked at"; and step 2, the reviewer asks for them. `measure` prints such a list
  for a change of the engine; a prototype outside it has to make its own.
- **Files:** docs/review.md
- **Weight:** 1
- **Why it helps:** the review found this by building the prototype again. A list of 14 names in the plan would have said
  it in a line.

## 3. Two fights were compared by their hits, though the words for their states were there

- **What happened:** d4fb loses hits from frame 2600 on, 260 of them. I read those hits' buffs and guessed. The cause is one
  banked amount of SP at frame 1417. Comparing the two engines' states at each landing names it at once, and took 40 lines
  once I knew that both halves exist: `BuffReplay.stateAt(frame)` on the old side, and packages/lean/src/comparison.ts
  `engineWords` / `coreWords` for both.
- **Cause:** `stateAt` is known as a means of single views, and comparison.ts's `compareStates` as part of `lean.ts match`,
  which starts from a rule list or a schedule. No document says that any two fights can be laid side by side, or that the
  first lasting difference in state comes long before the first wrong hit.
- **Suggestion:** the round that builds `zmdlogs core` makes the tool (its brief has it, lean-core-stage5.md section 5,
  steps 3 and 4). Still open is the document: in docs/design/data.md's question table a row "Where do two plays of one
  fight first part, and in what?", naming `lean.ts match` for a list, `zmdlogs core` for a log, and the two functions
  for anything else, with the sentence "look at the states before the hits".
- **Files:** docs/design/data.md
- **Weight:** 1
- **Why it helps:** most accuracy work starts from wrong hits and walks back. This starts at the moment itself.

## 4. A prototype in a patched copy: edited by scripts, and the copy is handed out as if it were untouched

- **What happened:** the prototype changed packages/lean, which another agent held, so it lived in an `at-commit
  --patch` copy.
  - `at-commit` with the same patch gives the edited copy back without a word. Tried for this report: a line added to
    play.rs by hand, the command run again, "with docs/tried/….diff applied", and the line still there. The code says
    "reused as it is" on purpose; the printed line doesn't. A run that quotes the diff's numbers may play something
    else.
  - `tried.ts new` writes a diff from the working tree, from commits, constants or edits files, not from a copy. I wrote
    that three times (scratch/mkdiff.ts to mkdiff3.ts), new files needing `git add -N` in the copy first.
- **Cause:** a copy was made for running another commit's code. Prototyping in one is a second use nobody planned for.
- **Suggestion:** a reused patched copy whose files differ from its commit plus its patches is said so, with the files
  ("edited since: …; --remove it for a fresh one"); its commands go on working, as edited copies are useful. `tried.ts
  new <slug> --from-copy <dir> [-- <paths>]` writes the copy's difference to its commit, new files too, with the `Base:`
  line; `refresh <diff> --from-copy <dir>` the same under an existing diff's header.
- **Files:** scripts/at-commit.ts, scripts/tried.ts, tests/at-commit.test.ts, tests/tried.test.ts
- **Weight:** 2
- **Why it helps:** any trial in a file another agent holds is made this way, and its diff is what the next one builds on.

Closed by round 140 A, 4c0de591: as suggested; `refresh −-from-copy` not built (nobody needed it yet).

## 5. "What gives the order of two hits of one frame?" has its answer in the code only

- **What happened:** the first plan called the order inside a frame unknown, and the reviewer, taking "the log's own
  order" for the order of its rows, found that it changes nothing. The log does have it, in the Stagger bars written
  with the hits, and every placed landing already carries it (`ReplayedCast.landings[].order`, castassembly.ts
  batchOrder). With it 802e goes from 48 to 82%.
- **Cause:** docs/design/lean-core.md's table "Order" says of the core's rule "settled by one log" and "arbitrary; the
  owner: too rare to matter", without a word that the logs say more. timeline.md "Order within a frame" does name the
  bars, but as part of how a replay sorts.
- **Suggestion:** in lean-core.md's two rows, name the evidence: "the logs give it where hits of one ms carry Stagger bars
  (castassembly.ts batchOrder); c4f3 and 802e contradict it, how often is step 6 of the next round".
- **Files:** docs/design/lean-core.md
- **Weight:** 1
- **Why it helps:** the round that counts it changes these rows anyway; until then a reader takes "arbitrary" for "can't be
  known".

## What worked well

- The review by a fresh agent with the plan and the code. It built the thing again instead of arguing about it, and left its
  runs and drivers where I could use them.
- `replay.stateAt`, `playOne` with a shorter fight and `endState`: cheap enough to ask at every landing of 59 fights.
- `measure` with one need of the old check switched off at a time gave the rows of the plan's table their weight.
- `npm run merge -- --resolve` solved the one merge, and premerge took two minutes for a branch of docs.

## Outcome (round 140)

- 1 (Which files name this file: no command says so, and three counts gave three answers): dropped: asked once, answered by 20 lines, and the list of deletions was checked before anything went. Looked at for this: of 984 citations of a probe by its path, no standing document names a gone one without saying so
- 2 (A prototype's average hid that its main input did harm): done by agent B, 5a01b9da: docs/review.md, for the plan and for its reviewer
- 3 (Two fights were compared by their hits, though the words for their states were there): done by agent B, 5a01b9da: a row in docs/design/data.md's question table
- 4 (A prototype in a patched copy: edited by scripts, and the copy is handed out as if it were untouched): done by agent A, 4c0de591: `tried.ts new --from-copy`, and a copy edited since says so; `refresh --from-copy` isn't built, nobody needed it yet
- 5 ("What gives the order of two hits of one frame?" has its answer in the code only): done by agent B, 5a01b9da: docs/design/lean-core.md's rows name what the logs say
