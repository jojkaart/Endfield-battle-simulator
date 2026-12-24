## 2026-12-24: The lean core or nothing for a rule list (round 116)

Goal: the second half of the round: `efsim rules` without its fallback to the
old engine, which no list of ours met any more.

- **What can't be played is refused before the first fight, in one line that
  says what to do instead**, by the report, the table and every search alike
  (cli ruleruns.ts `CorePlayer.refuse`; docs/design/rules.md "What can't be
  played"): another enemy, leave the reading or option out, `efsim simulate`
  for the scenario's rotation, change the list, another weapon. Of several
  lists or variants it names those it is about. That line is all the owner
  sees of a refusal, so it has the game's names, and where two kits clash both
  of them: "a control that stops the enemy and that Tangtang can end early
  (Si's Battle skill (Artful Intent))".
- **A scenario's own `crit: rolled`** no longer refuses a list, whose seeds
  stand for the rolls. `never` and `always` stay refused: they ask for another
  number.
- **Gone with the fallback**: its worker jobs, its 5 seeds, "not checked", the
  engine in every record and first line, `rules --per-seed` (nobody but
  scripts/team-ab.ts read it, for trees before round 62), and `--dodge` and
  `--attack-every` of `rules`, which only ever meant the fallback; the refusal
  names `simulate` and `search`, which have them. 139 lines of code and tests
  fewer.
- **scripts/team-ab.ts** reads records alone. A `--base` before round 103 is
  refused before the queue; a team that a commit of rounds 103 to 115 played on
  the old engine is a row that says so. A `--variant` under a reading the core
  lacks is refused with the same line before the queue.
- The test that a report's numbers are both engines' went with the fallback,
  and with it, as the review found, what held the report to its seeds, its crit
  mode and several of its numbers: the run was compared, the report made of it
  wasn't. One test compares the whole record with the old engine's runs now;
  each of 13 wrong numbers put into the report fails it.

Left for whoever ends the guided search's analysis on the old engine (stage 4):
the worker pool (cli rulespool.ts, `--workers`), which nothing else asks now.
The plain report still takes `--workers` and does nothing with it, since the
option is `--guided`'s and scripts/profile.ts passes it.
