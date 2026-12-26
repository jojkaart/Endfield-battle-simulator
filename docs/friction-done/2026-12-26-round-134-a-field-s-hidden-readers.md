# Round 134: what a cut, a jump and a stop take of a cast (2026-12-26)

Task: a rule of both engines (a shot not yet thrown is lost with its cast), the frame a stopped skill is on, and the
check of the kits' jumps; then a code review's findings.
Branch: worktree-agent-ac51257ce3137e011, base d4b2a98d, tested at b26b82c5, merged.

Four points, 7 weighted, the most costly first. Three of the four are tools that were there and that I didn't use at the
moment they were for: what named the next step named another one.

## 1. An example's broken timeline is repaired by the weaker tool, and the better one is named nowhere

- **What happened:** the new rules left four 60 s timelines not playing. Everything that reports it names `efsim repair`.
  On the Estella team it gave 905,641, with `--reorder` 3,306,338; on Typhoeus-Perlica 4,903,998 of 5,941,343 before. I then
  gave each a whole `efsim search --single`, over half an hour, and both ended lower. I handed the repaired ones in as the
  best there was. While writing this report I ran `node scripts/probes/planning/timeline-from-list.ts`, which writes a
  timeline down from runs of the team's rule list, about 15 s a file:

  | Example | Committed | From the list |
  |---|---|---|
  | typhoeus-arcane-liino-perlica | 4,903,998 | **5,654,203** (+15%) |
  | typhoeus-arcane-liino-perlica-zero | 3,697,047 | **3,888,692** (+5%) |
  | estella-si-akekuri-arcane | 3,306,338 | 3,322,297 (+0.5%, its precise list) |
  | estella-si-akekuri-arcane-zero | 2,965,391 | 2,947,129 |

  The first two committed timelines are therefore worse than they need be. Not changed with this report.
- **Cause:** the probe dates from round 106, made for this very case. The round 135 report met it from the other side
  (point 6: "Neither tool names the other"). Outside its own file only a list of probes in
  docs/design/rules.md and the Perlica page name it. smoke, measure, the failing test in tests/examples.test.ts and
  CLAUDE.md all say `repair`. The lead's brief said "or a timeline from the list", and I didn't look for a tool behind the
  words.
- **Suggestion:** one way, not two. `efsim repair <file> --write` on a scenario whose team has a rules list plays the list's
  runs too and keeps the better total, saying which it kept; the probe goes into repair as its function. A scenario without
  a list is repaired as now. Smaller: the four messages name the probe first where a list exists.
- **Files:** packages/cli/src/commands/repair.ts, scripts/probes/planning/timeline-from-list.ts, scripts/smoke.ts,
  scripts/measure-queue.ts, tests/examples.test.ts, tests/repair.test.ts, docs/for-the-lead/ (CLAUDE.md's sentence on
  `repair`)
- **Weight:** 2
- **Why it helps:** every engine round breaks some timelines. The examples are what a reader tries first, and a timeline 15%
  too low reads as the engine's change.

## 2. A wrongly placed cast looked like proof against a right rule

- **What happened:** the rule said that Arcane's combo loses its touch when her ultimate cuts it before frame 9. In three
  logs the touch lands all the same, so I gave the kit an exception (`launch` 0) with those logs as its reason. The reviewer
  saw that her combo's own Susceptibility, which its frame 11 gives, is listed *before* those ultimates: the casts are placed
  about 11 frames late. The same with 2ca3's Liino ultimate: 21 of the "53 shots that never land" were one misplaced cast.
  The exception, its test, its notes and a count in three documents were made and unmade.
- **Cause:** where a cast has no hit of its own before the cut, the placement takes the log's cast event as its start. It
  doesn't compare that start with the buffs the cast itself gives, which the log lists to the millisecond. No view says that
  a placed cast contradicts its own buffs; `zmdlogs which` with that question names none. `casts` prints the start as if it
  were as sure as any other.
- **Suggestion:** first a probe, `scripts/probes/placement/own-buffs.ts`: for each placed cast, each buff only that cast
  gives at a known frame (the compiled kit has it), the listed start against the one its placement expects; over the
  development logs the spread per operator and skill, and every case over 5 frames. The three combos must be among them.
  If the spread is narrow, `zmdlogs casts` marks such a cast "its own buff starts n frames sooner". Moving the start to the
  buff is an accuracy task (docs/open-problems.md "Three combos placed about 11 frames late"). Until then docs/kit-process.md
  gets a sentence: an exception a log argues for first checks that cast's start against the buffs it gives.
- **Files:** scripts/probes/placement/own-buffs.ts (new), scripts/probes/README.md, packages/logs/src/logcasts.ts,
  docs/kit-process.md
- **Weight:** 3
- **Why it helps:** any rule about cuts, windows or order is judged on such casts, and a wrong start speaks for the wrong
  answer. It hits the backlog after round 133, point 12, again: two of these casts alone took the unaided simulation's mean
  0.5 points down (af7b +1.7% to −35.2%) though the rule got righter.

## 3. A kit field was read by the log placement, and nothing said so until every log had been replayed

- **What happened:** I removed the field `detached`, which said nothing more than `launch`. Tangtang's waterspouts are a
  *trigger's* hits, had the one and not the other, and the engine doesn't care. The log placement does: it uses the mark to
  tell a series on its way. Types, both engines' comparison, 87 test files and smoke passed. The whole measure then showed
  six development logs worse, one from −0.7 to +10.8%.
- **Cause:** two. The first is mine: I compared the compiled kits before and after with a script that left `detached` out,
  as "the field I remove", so the one place that lost its meaning was the one it couldn't show. The second: CLAUDE.md
  gives `node scripts/cli-ab.ts <ref> --placement --summary` as the check of a *placement rule*. A kit's mark that
  packages/logs reads is one too, and nothing says so.
- **Suggestion:** lint:changed's "still to run" names that command when a changed kit file or the loader changes a field
  of the compiled kits that packages/logs reads by name (`launch`, `world`, `travels`, `enemyDelay`, `events`, `frames`).
  Tried on this case, my commit against the one before it: it names 9 logs and "Tangtang 8 casts, 193 hits" and nobody
  else, without the test lock. One sentence in docs/kit-process.md: when a field goes, the comparison shows it as gone.
- **Files:** scripts/lint-changed.ts, tests/lint-changed.test.ts, docs/kit-process.md
- **Weight:** 1
- **Why it helps:** a minute instead of a measure in the queue, and the answer has the operator's name on it.

## 4. After the review the change was "small", and I skipped the run that names every failure

- **What happened:** before the review I ran `premerge --only test,logs` as asked. After the review's fixes, which touched
  the loader, ten kits and both engines, I went on to the measure, the five pages, the journal and the snapshots.
  lint:changed's last lines named the run each time. The premerge then failed after 30 minutes: a slow test plays a made-over
  Laevatain whose hits had their `launch` taken off, and that meant something else now.
- **Cause:** docs/review.md puts the whole premerge after the fixes and says nothing of the run before it. The brief asked
  for it "once the behaviour is final", which I had read as done. The test makes its data by leaving a field out, so its
  meaning hung on the loader's default.
- **Suggestion:** docs/review.md step 6: fixes that touch the engine, the loader or a kit start again at smoke and `premerge
  --only test,logs`, before the measure and the pages. The preflight of snapshots:update says so too where the branch's code
  has no such pass at HEAD (the record is there: premerge reuses it).
- **Files:** docs/review.md, scripts/premerge.ts, tests/premerge.test.ts
- **Weight:** 1
- **Why it helps:** the failure comes before the hour of numbers that depends on it. Here the fix was the test's alone; had
  it been the engine's, the pages, the snapshots and the measure would have been void.

## What worked well

- **The code review.** The blocking finding was one no test and no aggregate could show, and it came with the logs' times
  and a script to run.
- **Two engines and one comparison:** a slip between them shows at once, with the frame.
- **Planted faults** (`faults.ts`, `lean.ts break`): the ones no test noticed became tests worth having.
- **`premerge` and passes that count again:** the second run took 113 s.
- **`team-pages.ts` and what it prints about the words:** it found three signs of the fast Perlica list that no longer pay.

## Worth keeping from scratch/

Nothing. The count of shots after a cut is committed (scripts/probes/timing/cut-shots.ts). The rest are one-off edits, and
the numbers above come from committed commands.

## Outcome (round 140)

- 1 (An example's broken timeline is repaired by the weaker tool, and the better one is named nowhere): done by agent B, f184f4b5: `efsim repair` plays the team's lists too and keeps the better timeline, one that still plays only for over 1%; the probe is part of it. Three timelines rose, Ink Melt's from zero by 20.7%
- 2 (A wrongly placed cast looked like proof against a right rule): carried: it waits for round 138's decision (2026-12-26-backlog-after-round-140.md, "Waiting for round 138's decision")
- 3 (A kit field was read by the log placement, and nothing said so until every log had been replayed): carried: it waits for round 138's decision (2026-12-26-backlog-after-round-140.md, "Waiting for round 138's decision")
- 4 (After the review the change was "small", and I skipped the run that names every failure): done by agent B, 2ed71ec5: docs/review.md step 6 says where fixes start again. The preflight of snapshots:update doesn't ask: the page fill does (round 139's point 4), and a second place would repeat it
