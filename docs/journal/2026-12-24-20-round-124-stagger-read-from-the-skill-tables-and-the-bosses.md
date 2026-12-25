## 2026-12-24: Round 124: Stagger read from the skill tables and the bosses' own buffs

Goal: every kit hit's Stagger right, not only the two values the logged bar
had shown wrong.

- Two kit values were a buff file's default where its creator gives the
  skill's: Arcane's last combo laser dealt 10 for the table's 0
  (`poise_laser`), Kay's combo 0 for the table's 5 (the payload of a
  DelayTriggerAction is the skill's own actions, so it reads the skill's
  values though its buff is assigned none; only her three hits' `poise`
  moved, and no other kit has such an action). The log check moved no
  verdict; the unaided run −23.0 → −22.4%, Kay −21.8 → −16.9%.
- The class, checked over every kit (`scripts/probes/stagger/kit-stagger.ts`:
  the kits against the skill tables, and the replay against the logged
  bars): nothing else is off. A test now refuses a Stagger number written
  in a kit.
- Tower 19's boss lies Staggered for 16 s, not 8: its born buff has the
  same attribute as Tower 24's and Hard 11's, which were read one loader
  each. One loader reads them all now (`loadBornStaggerScales`).
- Together with the unaided run's three corrections (entry 19): the 97
  fights −23.9 → −22.5%, held combos 390 → 297; log check and hold-outs
  unchanged but one hit of 489c (its break comes 0.46 s late in the
  replay, so its Stagger now ends just past the three hits at 74.18 s).
- Of the example teams only Typhoeus-Arcane-Liino-Kay moves, by Kay's
  combo: +3.3% ± 0.6 over both starts. Arcane's laser belongs to her
  Intellect form, which no example plays.
- The game data folder is every worktree's: five bosses' files fetched for
  the next step reached every tree's `weaknessPoise` and attack skills at
  once (hvybow, jzmking, klbear; kltdcap's attacks), because six loaders list the folder.
  They read only what their own tables.json covers now
  (sources.ts `listedFiles`, tests/listed-files.test.ts).
- What the bar still loses beyond the kits is mostly the bosses'
  interrupted weaknesses, one constant per boss; five bosses have none
  loaded (docs/open-problems.md): the next step.
- Dead end: the leftovers by the hit they fall on (Arcane's combo end, Si's
  attack5, Mimino's, Pogranichnik's) looked like kit errors; by enemy and
  by team they were the weaknesses, Last Rite's P1 and Tower 22's rule.
