# Round 137: a study of something neither the logs nor the engine have (2026-12-26)

Task: what a failed dodge costs a team, and whether a simulation should count it; a study and a plan, no engine code.
Branch: worktree-agent-a1740e559024419c7, base b5028b9b, tested at 67cbd910, merged.

Six points, 8 weighted, in the order of worth. The common thread: the tools answer questions about what operators do to
enemies. For the other direction, and for a rule the core doesn't have, I wrote fourteen scratch scripts.

## 1. `gamedata find` answers "none" where the question was put wrong, and leaves fields out without a word

- **What happened:** I asked which enemy hits carry which strength and how much armor each operator's cast has. Three of
  the forms I tried gave nothing or half, each looking like an answer, so I wrote walkers of my own (scratch/reacts.ts,
  scratch/armor.ts). Run again for this report:
  - `gamedata find "SuperArmor"`: "0 action(s) in 0 file(s)". `find "^SetSuperArmorAction$"`: 561 actions in 512 files.
  - `find "^SetSuperArmorAction$" --file "chr_0016_laevat_normal_skill$"`: 0 actions. Without the `$`: 6 in 2 files.
  - `find SetSuperArmorAction --file chr_0016_laevat_normal --fields superArmorValue`: 6 lines, no value on any of them.
    `gamedata tree` prints that same field as `value 30`.
- **Cause:** packages/cli/src/gamedata.ts. `findActions` wraps the type's regex as `^(…)(Action)?$`, while the usage says
  "regex on the short $type". It tests `--file` against the name with its `.json`, while the lines print the name without.
  `ownFields` drops an object `valueField` can't read (`superArmorValue` is such an object), and `formatFound` then drops a
  field that was asked for by name.
- **Suggestion:** test `--file` against the name without `.json`. With 0 found, say what was near: the types that contain
  the text with their counts, or how many of the type there are in other files. A field asked for with `--fields` or
  `--count` that an action has and `ownFields` can't show prints its JSON, or "(not a plain value)", never a blank or
  "(absent)". The usage says that the type is matched whole.
- **Files:** packages/cli/src/gamedata.ts (findActions, ownFields, formatFound), packages/cli/src/commands/gamedata.ts,
  tests/gamedata.test.ts
- **Weight:** 2
- **Why it helps:** "none in the data" is a finding agents write into docs. Here it would have read "her battle skill gives
  no armor", which is false.

## 2. No view says what an enemy's attack does to the operator it hits

- **What happened:** the study's first question. `gamedata enemy` prints an enemy's stats, stages and buffs, and nothing of
  its attacks' reactions (`BlowOffCharacterAction`, `CharHurtAnimAction`) or their strength (`overrideSuperArmorLimit`).
  docs/design/failed-dodge.md says "344 of the 607 reactions of the logged enemies" and gives the armor numbers; both come
  from scratch scripts, so nobody can make them again once this worktree is gone. Several logged enemies' SkillData isn't
  fetched (eny_0068_lbtough2 has 0 files), which the census only shows as zeros.
- **Cause:** until now nothing read enemy skills but for their timing.
- **Suggestion:** commit the two scripts as one probe, `scripts/probes/enemy/reactions.ts`: per logged enemy its reactions by
  kind and strength, and "not fetched" where it has no files; with `--armor` each operator's armor by skill and frame.
  failed-dodge.md names it. No view: one study has asked so far.
- **Files:** scripts/probes/enemy/reactions.ts (new), scripts/probes/README.md, docs/design/failed-dodge.md
- **Weight:** 1
- **Why it helps:** a later question about armor, shields or an operator's hover starts from these tables.
- Closed by the round's own branch, commit "Round 137: the probes behind the failed dodge's numbers": reactions.ts, with
  `--armor`; the page cites it.

## 3. The committed idle probe doesn't print the numbers its document quotes

- **What happened:** failed-dodge.md's table is the difference "outside a Stagger minus inside" with its error (±).
  scripts/probes/enemy/controlled-idle.ts prints the two rates side by side. The difference and the error came from
  scratch/idle2.ts, which reads the probe's rows. I noticed it after the merge.
- **Cause:** my own: I committed the probe before the table took its last form. Nothing asks whether the command a document
  names prints the document's numbers.
- **Suggestion:** `tables` in controlled-idle.ts prints the difference and its error, as idle2.ts does (counts n and m over
  a and b minutes: n/a − m/b ± √(n/a² + m/b²)). docs/review.md's list for a study gets one line: run the named command
  and find the document's numbers in what it prints.
- **Files:** scripts/probes/enemy/controlled-idle.ts, docs/review.md
- **Weight:** 1
- **Why it helps:** the ± is what decides here: without it the table looks as if it separated enemies that it doesn't.
- Closed by the round's own branch, commit "Round 137: the probes behind the failed dodge's numbers": the probe prints the
  page's table first. Doing it showed two enemies the page had left out. The line for docs/review.md is still open.

## 4. A trial rule of the core, at several strengths, over the casual lists, took a script of its own

- **What happened:** the experiment was a small patch in packages/lean's compiler, played at five strengths by ten teams.
  team-ab takes a patch (through `at-commit --patch … --run`), but only the example teams' plain lists with the precise
  player, and one variant a run. So the patch reads its strength from an environment variable, and
  scripts/probes/enemy/knocked-down.ts plays every case, pairs the seeds of both starts and works out the error itself. The first tables printed
  NaN: the fields of `rules --json`'s record are told in prose in the help (`byKind` has `mean`, not `dps`; the second start
  is `secondStart`), so I guessed them.
- **Cause:** the paired comparison inside `rules` is reached only for lists, readings and scenarios on one tree, and
  team-ab's lists and player are fixed.
- **Suggestion:** the same as the backlog after round 133, point 10 (team-ab with `<scenario>:<rules>[:<player>]` and
  several bases), with one addition: a base may be `<ref>+<patch>[+<file>:<CONST>=<value>]`, a column each, so that a
  strength is a constant that at-commit's `--set` changes. And the `--json` lines of `rules --help` name the record's
  fields as they are called, or the type's file with its path.
- **Files:** scripts/team-ab.ts, scripts/at-commit.ts, packages/cli/src/commands/rules.ts, docs/design/tests.md
- **Weight:** 2
- **Why it helps:** "is this mechanism worth building?" is a question before every new feature of the core. With this it is
  a patch and one command. The pairing is done right once.

## 5. Reading one file in a patched copy loads the whole of CLAUDE.md again

- **What happened:** I opened files under scratch/at/<hash>/ to check the patch. The copy has its own CLAUDE.md, and the
  harness adds a folder's CLAUDE.md the first time a file below it is read: 143 KB each, for two copies. My context was
  summarized once in this round. It isn't the Read tool alone: for this report I made a fresh copy and printed three lines
  of one file with `sed -n`, and the whole CLAUDE.md came with them.
- **Cause:** a copy is a whole worktree, and the harness treats it as another project.
- **Suggestion:** at-commit's closing lines, which say how to run the copy's CLI, also say: don't open the copy's files, by
  any tool; read the tree's own file and the patch, or `git show <ref>:<path>` into scratch/. CLAUDE.md's line about
  at-commit says the same in half a sentence. Stronger, not tried: at-commit leaves CLAUDE.md out of a copy
  (`git update-index --skip-worktree`, the file deleted) unless `--for-tests` asks for it, since the link checks read it.
  Whoever builds it checks first that running the copy's CLI loads nothing, which I didn't see it do.
- **Files:** scripts/at-commit.ts, tests/at-commit.test.ts, docs/for-the-lead/ (a block for CLAUDE.md)
- **Weight:** 1
- **Why it helps:** the largest single cost an agent can meet by accident, and it recurs with each new copy.

Closed by round 140 A, 4c0de591: the closing line and the header say so. Leaving CLAUDE.md out of a copy: not built,
the link checks of a copy's suite read it.

## 6. I called a 3 minute job a 20 minute one and it waited behind two test suites

- **What happened:** controlled-idle.ts ran 174 s after a wait of 735 s. I had guessed `--expect 20`; under 10 the job goes
  in the lane that starts sooner.
- **Cause:** nobody knows a new script's time, and a wrong guess upwards costs the wait without a word.
- **Suggestion:** when a job ends far under what was declared (say under half), with-lock's last line says so: "declared
  20 min, took 3: under 10 it could have started sooner (`--expect 3`)". The help of `--expect` says how to get a first
  number: run the script on two logs.
- **Files:** scripts/with-lock.ts, tests/testlock.test.ts
- **Weight:** 1
- **Why it helps:** small, but every probe over all logs meets it.

## Closed in the round itself

- What the export holds of the enemy's side (nothing: no damage taken, no dodge, no healing by the enemy's hits) was
  written nowhere; I looked through a raw battle for it. It is now in docs/design/failed-dodge.md.
- "How long did the controlled operator do nothing, and was the enemy Staggered?" had no view:
  scripts/probes/enemy/controlled-idle.ts.
- The trial patch is kept: docs/tried/2026-12-26-knocked-down.diff with its probe.

## What worked well

- `at-commit --patch`, and the kept diff with a probe beside it: at the end I made the experiment again from the committed
  files and got the same numbers.
- The logs as their own control: a Staggered enemy doesn't attack, so the idle time inside a Stagger shows what the player
  does without any hit. Worth remembering for other things no log records.
- A brief that allowed "not worth it, and here is the number": it kept the experiment small and the question clear.
- `gamedata tree` and `who`, and premerge's reuse for a branch of docs and probes.

## Outcome (round 140)

- 1 (`gamedata find` answers "none" where the question was put wrong, and leaves fields out without a word): done by agent B, 7f74f078: `--file` is held against the name as printed, nothing found says what is near, and a field asked for is printed whatever it holds
- 2 (No view says what an enemy's attack does to the operator it hits): done by the report's own branch: the line under the point says how
- 3 (The committed idle probe doesn't print the numbers its document quotes): done by the report's own branch but for the sentence in docs/review.md, carried (2026-12-26-backlog-after-round-140.md point 4)
- 4 (A trial rule of the core, at several strengths, over the casual lists, took a script of its own): done in part by agent A, 87e67c5a: team-ab plays given lists for all three players at several commits. A patch as a base dropped: `at-commit --patch <file> --run scripts/team-ab.ts` plays one, `--set` changes its strength, and one study has asked; so the names of the `--json` fields in the help
- 5 (Reading one file in a patched copy loads the whole of CLAUDE.md again): done by agent A, 4c0de591: the line under the point says how
- 6 (I called a 3 minute job a 20 minute one and it waited behind two test suites): dropped: from the second run on with-lock knows a job's minutes by itself when `--expect` is left out, so the wrong guess costs one wait
