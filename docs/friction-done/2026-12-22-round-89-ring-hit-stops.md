# Round 89: Rossi's ring, hit-stops, jumps under a hold (2026-12-22)

Task: four engine leads by what they do to a team comparison; branch
worktree-agent-aa0bae18994b7d137. Point 1 cost the most wall time (over an
hour), points 2 and 3 are why the round's main error had to be dug for.

## 1. A fight that never ends stops a measure without a word

- **What happened:** the round's third measure, queued at 04:45, had all its
  test files done, and then said nothing: one fight never ended.
  `runstate.ts wait` went on answering "still running (tests: 17 of 17 files
  done)". I waited five rounds of it before looking (05:37), then found the
  log by running six candidates one by one under `timeout` (6a02), and the
  place with three throwaway scripts, the last attaching to `node --inspect`
  and pausing it for the stack and its locals: earliestStart had answered
  frame Infinity, and `advance` played the teammates' attacks towards it.
  Killed at 05:53. The base had the bug too; the change only led a fight into
  it.
- **Cause:** no worker job has a limit, though measure knows each log's
  seconds (`zmdlogs list --costs`), and no line names the logs still running.
  In the engine, a frame that isn't finite passes from a window's `until`
  through earliestStart's gates into `advance`, which has no check either (the
  round guards two places in gatesFrom, not `advance`).
- **Suggestion:**
  1. measure: a heartbeat line naming the jobs running past, say, 5× their
     kept seconds (and 2 min), and past 20× the job ended as a failure of that
     log, by its id (a hold-out as a count); `runstate.ts wait` prints that
     line.
  2. `advance` throws an EngineError on a target frame that isn't finite, with
     the caller's action where it has one.
  3. A script `scripts/stack-of.ts [--after <s>] [--expr <e>] -- <efsim
     args>`: runs the command under the inspector and prints its stack a few
     times, and an expression in each frame. scratch/r89/hang3.ts did it in 40
     lines (`node:child_process`, `fetch` and `WebSocket`, no package);
     scripts/profile.ts gives nothing for a run that doesn't end. The same
     would serve the lean core.
- **Files:** scripts/measure.ts, scripts/measure-worker.ts, scripts/runstate.ts, packages/engine/src/timeline/advance.ts, scripts/profile.ts
- **Weight:** 3
- **Why it helps:** an endless fight costs its author minutes, not a lock
  ticket of over an hour that other worktrees wait behind.

## 2. The replay overrides a kit's jump again and again, and nothing says so

- **What happened:** the replay drops a jump when the log shows a landing in
  the part it skips (JUMPDROP). At the round's base it did so 40 times for
  Rossi's sequence 2 alone: the kit's condition ("late unless the ring is up")
  disagreed with the log in most casts, which is what a wrong frame or a wrong
  condition looks like. The check still read 46 of 53 as perfect and looked
  healthy, so the error showed only when the unaided simulation, which has no
  log to override it, landed 4 of 43. The brief's reason, "her ring isn't up
  at the simulated press", was the symptom.
- **Cause:** `zmdlogs decisions --all --kind JUMPDROP` lists each case and
  `--counts` one sum over every operator (117 in 25 logs now). Neither gives
  the share: how often a given jump was decided against its own condition, of
  the casts that met it.
- **Suggestion:** in `decisions --all --counts` (kept records, no replay), a
  table by operator, skill and jump: casts that met it, dropped, the share,
  over half flagged; measure prints a development jump whose share moved. With
  `unaided`'s kept runs, the simulation's share of each side of the jump
  beside it. The counts at 6b45d293, the last column of what that table would
  show: Laevatain's battle skill 37 → 215 dropped 52 times and 30 → 80 44
  times, Rossi's 0 → 212 40, Mi Fu's 7 → 105 3. Laevatain's two may be a
  proper either-or path; the table's share would tell.
- **Files:** packages/logs/src/decisionsview.ts, packages/cli/src/commands/zmdlogs/decisions.ts, scripts/measure.ts, docs/design/data.md
- **Weight:** 2
- **Why it helps:** an override made in most of a skill's casts is a kit or
  timing error by itself. This one would have been a lead of its own with its
  size, on the check's side, without the unaided simulation.

## 3. `efsim kit` doesn't say which of a skill's hit-stops the engine drops

- **What happened:** the cause of lead 1 was a HitStopAction in
  chr_0028_wulfa_combo_3_skill at frame 27. `efsim kit Rossi` prints every
  time dilation of the skill, even the ones it drops with why ("dropped: layer
  1"), and says nothing about its hit-stop. I found it in the raw action tree
  after about 45 commands on the ring's buffs and the placement. The larger
  error of the same kind (a controlled melee operator's basic attacks run 10
  to 20% too fast, known model error 5) was as invisible: the only record was
  a half sentence in open-problems, "unmodelled; 1–5 frames".
- **Cause:** the compiler reads HitStopAction only where a kit's trigger names
  one, and a node type it leaves out leaves no trace in the compiled skill.
  `efsim gamedata find HitStopAction` lists them all, for whoever already
  suspects them.
- **Suggestion:** a line per skill in `efsim kit` beside "time dilations":
  "hit-stops: frame 27, 0.4 s on the attacker (affectType 0): held by
  perfect_hitstop", or "not modelled". The same for any timing node the
  compiler knows and leaves out. The coming melee round needs that list
  anyway, and the lean core's compiler can refuse a kit with an unread one.
- **Files:** packages/cli/src/commands/kit.ts, packages/data/src/kits.ts, packages/data/src/skillData.ts
- **Why it helps:** the first command anyone runs on a kit then names what is
  missing from it.

## 4. A hold in the kit has to be told to the log's placement a second time

- **What happened:** the kit trigger that stops Rossi at frame 27 moves her
  perfect hit in the engine by itself. The placement works from the kit's
  frames (logcasts.ts landingFrames), so it went on expecting the hit at 29
  and put the press 10 frames late. It took a compiled field per hit
  (KitHit.ownHeld, kits.ts withOwnHitStops), beside the target's
  (`enemyHeld`) and the projectile's (`enemyDelay`), added up in
  model.ts loggedDelay. withOwnHitStops only knows a `cast` trigger with a
  fixed delay: a stop set off by a hit, or one that stands only while she's in
  control (sequence 1's), stays unknown to the placement.
- **Cause:** when a hit lands after a press is derived twice, by the timeline
  and by a sum of static fields, with nothing comparing them.
- **Suggestion:** a test over every kit: play each skill alone from frame 0 in
  a neutral state and compare each hit's landing frame with landingFrames plus
  loggedDelay; a difference is listed with its reason or fails. Later, and in
  the lean core from the start, the placement takes the frames from such a
  play instead of adding fields. The melee hit-stops will meet this at every
  basic attack, so the test should come before them.
- **Files:** packages/data/src/kits.ts, packages/engine/src/model.ts, packages/logs/src/logcasts.ts, tests/placement-paths.test.ts
- **Weight:** 2
- **Why it helps:** an engine hold that the placement doesn't know misplaces
  every press of the skill by its length, and the check calls it a match.

## 5. commit-hunks takes the first `--edits` and drops the others silently

- **What happened:** `commit-hunks --edits a.txt --edits b.txt --edits c.txt
  -F msg` committed a.txt's blocks alone, exit 0. The rest of the point went
  into a second commit (bed27fb8 and 8173429c are one change), and the first
  isn't complete by itself.
- **Cause:** editsMain reads the files after the first `--edits` up to the
  next word that starts with "-", and ignores what follows. measure's
  `--variant-edits` is repeated once per file, so the repeated form is the one
  at hand.
- **Suggestion:** take a repeated `--edits` as more files, and refuse any
  option it doesn't know. Tried: `--edits <a> --edits <b> --dry-run` still
  judges a's file only.
- **Files:** scripts/commit-hunks.ts, tests/commit-hunks.test.ts
- **Why it helps:** a commit holds the whole point or is refused.

## What worked well

- **The unaided simulation's `--by-hit`** beside the check: the one view that
  showed the error, and the kept runs answered it in seconds.
- **A log-only probe** (scripts/probes/rossi/sequence2.ts): the times between
  the logged hits decided who was wrong without the placement in question.
- **`measure --variant-edits`**: two alternatives (holding the target too, no
  stop in sequence 1) measured in one ticket without touching the tree.
- **The lean core's `match`** named each missing piece of the port at its
  first landing that differed.

## Outcome (round 110)

- 1 (A fight that never ends stops a measure without a word): in the backlog (2026-12-24-backlog-after-round-110.md point 19, share 3)
- 2 (The replay overrides a kit's jump again and again, and nothing says so): in docs/open-problems.md already (Laevatain's Scorching Heart); the table of shares it asks for would be a new tool, once
- 3 (`efsim kit` doesn't say which of a skill's hit-stops the engine drops): closed: every hit-stop is compiled, an unknown curve refused (49eb9636)
- 4 (A hold in the kit has to be told to the log's placement a second time): in the backlog (2026-12-24-backlog-after-round-110.md point 31, share 5)
- 5 (commit-hunks takes the first `--edits` and drops the others silently): in the backlog (2026-12-24-backlog-after-round-110.md point 12, share 2)
