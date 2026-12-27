# Round 146: three replays for one question (2026-12-26)

Task: are combos the logs press without an icon a wrong rule or the log's dating? Branch:
worktree-agent-a8394710629e44ae3, merged at 5df76afa. The answer changed no rule.

Two points, by what they cost me.

## 1. Each combo-icon probe replays every log for rows of its own

- **What happened:** the question needed an icon's life, the triggers a cooldown swallowed and the cooldown's end. Each
  has its probe: icon-life.ts, cooldown-triggers.ts (which cooldown-ends.ts reads), and none says what came before and
  after a press found shut, so I wrote a fourth, shut-icons.ts. That is three replays of all 103 logs, about 3 minutes
  each, and three waits for the lock, 24 minutes for one of them. The first rows came at 20:15, the last at 21:10. Only
  then could the three be laid over each other.
- **Cause:** the replay's window history and ready frames aren't kept by `measure` in full: the kept gate rows
  (`zmdlogs gates --kept-from`) say that a press was shut, not which trigger came inside the cooldown or how the last icon
  ended. So each round collects what it needs, in rows only its own report reads. My probe adds one more.
- **Suggestion:** one collector, `scripts/probes/timing/combo-rows.ts --out <absolute .jsonl>`: per log every window event
  with its battle event, every ready frame, every combo press with its cast event and first landing, and the stops and
  hidden holds. The reports of icon-life.ts, cooldown-triggers-report.ts, cooldown-ends.ts and shut-icons.ts read that
  file, each printing what it prints now. cooldown-triggers.ts replays under `combo-window-cooldown: trigger` and the
  others under the default; that has to be a field of the file, and both can be written in one ticket. Not tried.
- **Files:** scripts/probes/timing/cooldown-triggers.ts, cooldown-triggers-report.ts, cooldown-ends.ts, icon-life.ts,
  shut-icons.ts, scripts/probes/README.md
- **Weight:** 3
- **Why it helps:** rounds 94, 95, 102, 143 and 146 all asked about the same icons. The next one starts from one file. If no
  further icon question is expected it isn't worth it: the old probes work.
- **Closed by** worktree-agent-a0743e2db211a9f6a, 0f835ada (round 150), in part: icon-life.ts reads shut-icons.ts's rows
  and has no collector of its own (60 lines fewer), so the question takes two replays. The rest is declined.
  cooldown-triggers.ts replays under other readings, so one collector would still replay each log twice; its rows need
  the running replay (which rivals could start at each press), five other probes read them, and cooldown-ends.ts reads
  the placement, which takes no replay. One file for all would be longer than what there is.

## 2. A Stagger taken from the log lights no icon, and no view says so

- **What happened:** Akekuri's combo at 87.47 s in 458b has no icon, though the log's Stagger begins at 85.67 s and lights
  hers. `zmdlogs stagger` shows the replay Staggered there, `replay --windows` shows no opening, and
  docs/open-problems.md explains the press by the placement of her ultimate. I looked through three views and wrote two
  scratch scripts to print the replay's Stagger frame by frame before the reason showed.
- **Cause:** where the engine's own bar hasn't reached 0, the replay sets the Stagger from the log's list
  (replayrun.ts, engine `holdStagger`). That changes the state and raises no `staggered` event, so no trigger on a break
  hears it. The replay records the case already, in `BuffReplay.staggerHolds` with `engineUntil: null`, but only
  `zmdlogs stagger` reads it.
- **Suggestion:** `replay --windows <operator>`, for a combo with an opener on `staggered`, prints a line at each such frame:
  "the log's Stagger begins here; set from its list, so no trigger hears it". Whether the replay should raise the event
  there instead is a question of its own, for a measure over every log. Not tried.
- **Files:** packages/logs/src/windowsview.ts, packages/logs/src/views.ts, a test beside the view's
- **Weight:** 1
- **Why it helps:** a missing opener then isn't mistaken for a missing rule. It is one press of the 1458 I read, so
  the line is worth having only because it is small.
- **Closed by** worktree-agent-a0743e2db211a9f6a, 940a8c8a (round 150). The case wasn't recorded: `staggerHolds` had only
  the Staggers of the engine's own that the log's end moved, so `zmdlogs stagger 458b` told an end the engine never had.
  Both are right now, and `replay 458b --windows Akekuri` names the trigger. Only hers waits for a break.

## What worked well

- `cooldown-ends.ts report` from round 95: its split by a teammate's stop was the split that answered the question.
- `with-lock --each`: two jobs from one call, each with its own ticket.

## Outcome (round 152)

- 1 (Each combo-icon probe replays every log for rows of its own): done in part by round 150 (0f835ada), two replays in place of three; the rest declined there
- 2 (A Stagger taken from the log lights no icon, and no view says so): done by round 150 (940a8c8a)
