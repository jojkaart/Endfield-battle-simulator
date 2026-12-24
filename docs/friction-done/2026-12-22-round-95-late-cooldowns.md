# Round 95: why some combo cooldowns end late (2026-12-22)

Task: find out why presses come before our combo cooldowns' ends, before
`shut` becomes the default. Result: Tower 25's cooldown layers were summed
where they multiply; the other cases are, by elimination, the log's first
press placed late. Base 15950f43.

## 1. "Who uses this attribute, and in which formula slot?" has no command

- **What happened:** the finding hung on how the data stores attribute 100
  (0.04 in the multiplying formula slot, where every other modifier in it
  stores a factor). `efsim gamedata who 100` answers any number 100: 12,310
  places in 2,430 files. `gamedata find` lists actions, and an attribute
  modifier isn't one (`find Modifier`: none). I wrote two scripts that walk
  every JSON file under data/: one for the users of attributes 47, 93 and
  100, one for every BuffData modifier in slot 8. My first plan had
  overstated the data's argument for want of the second.
- **Cause:** the gamedata views know actions, tags and ids; a buff's
  `attributeModifiers`, and the gear, weapon and food tables' ones, have no
  view.
- **Suggestion:** `efsim gamedata attribute <number|name> [--slot <n>]`: every
  modifier of an attribute in BuffData and the gear, weapon and food tables,
  each with its slot by name, stored value and blackboard key, stacking, and
  whether a kit or the compiler reads it; `--slot 8` alone lists a slot's
  users over every attribute.
- **Why it helps:** any new stage buff, gear set or weapon asks this first:
  "how do the data's other users of it store their value?"
- **Weight:** 2
- **Files:** packages/cli/src/commands/gamedata.ts, packages/data/src/buffData.ts

## 2. Two rounds read a press's cooldown end from their own code, and one was wrong

- **What happened:** round 94's report took a cooldown's end from its first
  setting and missed later cuts, so its key group was 28 presses, not 35, and
  the brief of round 95 was written on the 35. My own cooldown-ends.ts then
  paired Zhuang Fangyi's Empyrean combo with her plain one, whose cooldown it
  doesn't set (KitSkill.cooldownGroupSets), and an "example" of a late
  cooldown was that artefact; the reviewer found it, not a test.
- **Cause:** "from which press, until when, set by what" is answered by
  cooldownsview.ts cooldownSetters for `zmdlogs cooldowns`, but the probes
  read rows of their own (cooldown-triggers.ts StateRow) and rebuild it.
- **Suggestion:** one function in packages/logs that gives each combo
  cooldown of a replay as {set by which press or trigger, its end after every
  cut and rate change, the triggers inside it, the next press}, tested on a
  made-up kit with a cut, a rate change and a cooldownGroupSets skill;
  cooldownsview.ts and cooldown-triggers.ts both write from it, and the
  reports only read.
- **Why it helps:** the next questions of this family (test 127, the
  leftover at 30–40 layers, `shut`'s default) all start from those rows.
- **Weight:** 2
- **Files:** packages/logs/src/cooldownsview.ts, scripts/probes/timing/cooldown-triggers.ts, scripts/probes/timing/cooldown-triggers-report.ts, scripts/probes/timing/cooldown-ends.ts

## 3. A probe's numbers stand in four documents by hand

- **What happened:** the review skipped 25 pairs in one probe, which moved
  about 25 figures by 0.1 to 0.3 each, in docs/open-problems.md,
  docs/design/assumptions.md, docs/roadmap.md and the journal entry. I
  compared them by eye. The reviewer also found numbers that no tracked
  script printed: they came from a scratch script.
- **Cause:** no rule on where a probe's figures live, so each document quotes
  them.
- **Suggestion:** no tool, two lines in docs/kit-process.md's or
  docs/design/tests.md's place for probes: the likelihood figures stand in
  one place (open-problems' item), the other documents give the verdict and
  a pointer; before a review, each quoted figure is found in a tracked
  script's output.
- **Why it helps:** a changed probe is one edit, and a reviewer checks one
  passage.
- **Files:** docs/design/tests.md

## 4. A rule that reaches six logs costs `measure --unaided` every base run

- **What happened:** the Tower 25 rate moves only six development logs. The
  measure with `--unaided` replayed the base's unaided runs too, 966 s of
  workers, because the round's base had none kept. The six fights' numbers
  under `shut` came from `zmdlogs unaided --against`, which plays named fights
  only.
- **Cause:** measure narrows by kit files (`--no-kit-reach`'s default) and by
  readings, not by a stage buff; and the round's start-up measure at the base
  with `--unaided` (CLAUDE.md, "The lead") hadn't been run at 15950f43.
- **Suggestion:** where the entries of the base and the tree are the same but
  for a few logs, let `--unaided` play only the logs whose read rows or
  events moved, after the entries are in, the rest "same by its entry" only
  if the identity hash covers the unaided run; if it doesn't, keep it as it
  is and say so in measure's `--help`: "for a few fights use `zmdlogs unaided
  --against`".
- **Why it helps:** the help line alone would have saved the run.
- **Files:** scripts/measure.ts

## 5. A reviewed round has no waiting state

- **What happened:** the brief says "its code is reviewed before the final
  premerge", so I had to stop with the work committed and wait. A sub-agent
  can only end its run through its hand-back, so I handed back a report that
  wasn't final, and the lead resumed me with the review.
- **Cause:** docs/friction/README.md and docs/review.md describe the review
  as if the agent could wait for it.
- **Suggestion:** docs/review.md says it: before a review the agent hands
  back "ready for review" with the commits, the checks run and the ones that
  wait; the lead resumes it with the findings, and the final hand-back
  follows the premerge.
- **Why it helps:** the lead doesn't take the first hand-back for the last.
- **Files:** docs/review.md

## What worked well

- Round 94's rows and probes: after one fresh collection every reading,
  clock and rate could be tried in seconds, without a replay.
- The plan's review before the code: it asked which numbers were fitted on
  which logs, and that took the placement's share out of the rate's.
- `zmdlogs cooldowns`, which already names what set each ready frame.
- The hold-outs as a judge: they had no part in the form and went from 27 to
  8 early casts.

## Outcome (round 110)

- 1 ("Who uses this attribute, and in which formula slot?" has no command): in the backlog (2026-12-24-backlog-after-round-110.md point 35, share 6)
- 2 (Two rounds read a press's cooldown end from their own code, and one was wrong): in the backlog (2026-12-24-backlog-after-round-110.md point 37, share 6)
- 3 (A probe's numbers stand in four documents by hand): in the backlog (2026-12-24-backlog-after-round-110.md point 30, share 5)
- 4 (A rule that reaches six logs costs `measure --unaided` every base run): closed: the lead's measure of the base with `--unaided` covers it; once (hit by one report, and a fix costs more)
- 5 (A reviewed round has no waiting state): in the backlog (2026-12-24-backlog-after-round-110.md point 8, share 2)
