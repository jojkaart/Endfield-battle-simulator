# Stage 3 of the lean core: the plan (round 103)

The first commands play on [the lean core](lean-core.md#the-migration). Measured before anything is written: every example team
and variant, both starts, 8 common seeds each (208 fights of 300 s), all of them played by both engines.

| one 300 s run | old engine | core |
|---|---|---|
| playing a rule list | 260 to 590 ms | 8 to 19 ms |
| the example checks on it | 140 to 990 ms | 3 to 130 ms (step 1) |
| compiling a team first | in the run | 20 to 85 ms |
| `efsim rules`, one list (15 runs, 5 of them checked; a loaded machine) | 10 s, 19 s of CPU | 1.9 s, 0.9 of it start-up (step 1) |

## 1. The steps

Each merges alone. Steps 1 and 2 are this round's; if 2 doesn't fit, 1 stands by itself.

1. **`efsim rules`, the report and the table of lists**, with `--json`, `--by-kind`, `--per-seed`, variants, players and the
   example checks, and scripts/team-ab.ts, which reads them. *Deletes* the older random search, `rules --search`
   (`searchRules`, `paretoFront`), instead of moving it: `--guided` finds what it couldn't (rules.md "The guided rule
   search"), and no team page uses it (decided in the plan's review). In the core go the damage of the first minute and the
   adding up of seeds. *Measured:* the report of every example team, as text, against the old engine's; the 208 fights once
   more, all equal with round 101's Corrosion; the command's time.
2. **Whatever only asks for a list's DPS**: guided search's candidates and their checks, `gear --rules`, `gear-loop`,
   `diagnose`'s marginal values with the run they are measured against. *Deletes* the old checks (`checkRuleRun`,
   `exampleChecks`' play of its own), once what else calls them has the core's: rule-runs.ts (`measure --with-rule-runs`),
   search-census.ts, alloc-census.ts, rollouts.ts and tests/policy-checks.test.ts. *Measured:* the same final lists as before
   on the five example teams and their weakened lists (guided-ab.ts); gear-loop's two rounds, 4,086 runs in 1,780 s of CPU
   before.
3. **`diagnose`'s statistics** from the record below. *Deletes* `diagnoseRules`, which looks at the old engine's state on
   every frame.
4. **Contribution on request**, `rules --contribution`, and `controlledAttackSp` beside it. *Deletes* contribution.ts's
   reading of the old engine's landings, and what the old engine keeps for it alone: `attribution`, `poiseDealt` and
   `LandedHit.status`. Each landing's inputs stay: the log check reads them.
5. **The last refusals and the docs**: the eight stage enemies refused by a field, and a changed engine reading where
   somebody compares under it; every table of the docs made again.

Against the lead's guess, the searches come before diagnosis: they are the owner's long waits, and need no new statistic.
What of the old engine stays after step 5: `playRules`, for the guided search's analysis and the rollouts (stage 4) and as
the fallback. Until then the analysis runs there and only its findings are used: every DPS a search compares is the core's.
The search's test that a run played again for its analysis gives the same DPS goes, since two engines play them.

## 2. Which engine plays

**The report and the table** compile everything they will compare (each list, start, variant, player) before the first fight.
If the core refuses any of it, **all of it** plays on the old engine; there is no option to choose. The first line says it:
"played on the lean core", or "played on the old engine: the core lacks <the names of the gaps>". That goes for every number
in it: the reference line plays the scenario's own rotation on the core too.

**Everything else refuses** what the core refuses, naming the gap: guided search, `gear --rules`, `gear-loop`, `diagnose`. A
search on the old engine couldn't check the lists it writes. The cost, taken knowingly: no search against the eight stage
enemies or under a changed engine reading until step 5.

- *Refused today*: 42 of the 451 enemies (lean-core.md "What is refused"); a changed engine reading (`--assume`), but for
  seven that play in any; stage factors and clock holds; enemy actions at times of their own (`--attack-every`), `--dodge`
  and `--reach-share`; food that ends early; dives; a few cues. Kit assumptions, player profiles, any reaction delay
  (`--reaction`, and the report's bot and slow player: one table of the compiler) and both crit modes play, and so does every
  kept kit: changing gear is never refused.
- *The old engine gives the fallback's DPS, shares and kinds, and nothing more.* No checks (the report says "not checked").
  Otherwise nothing could be deleted before the last refusal is gone.
- The cues guided search itself writes that the compiler doesn't know (Vulnerable, Breach, "two ultimates are ready") are
  said with conditions the core has: no Rust. Lift, Knock Down and Crush are over at once, and the search stops proposing
  them.
- `--contribution` plays the whole report on the old engine until step 4, and says so in its first line.
- **Two engines are never paired.** Every `--json` record names its engine. team-ab.ts puts `--variant`'s two sides into one
  `rules` table, which plays them on one engine; `--base` refuses to pair records of two.

## 3. Statistics

Two things, and TypeScript works out every report from them:

- **Sums, always**, of each fight by itself (today a call's seeds are added up, and every ± needs them apart): damage,
  landings and crits by hit and by status, SP by source, energy by operator, the opener's end and damage, rules followed,
  each press with its rule, each press given up. As today, two additions a landing.
- **A record, on request**: lists of what happened, told by the module that knows. It has the landings already: 2,950 of
  them cost 2 ms, a fifth of a run, with writing and reading them. From these alone come damage by minute and the crits'
  spread. Step 3 adds when each buff, status and Stagger began and ended, what a full bar lost, when each icon was lit and
  each rule held; step 4 the buffs that counted for a landing with zone and value, who made each stack of a status, and who
  dealt each blow. The auxiliary data (`folded.ts`) goes from the compiler to the contribution function and never to the core.

A report asks for the record on its own seeds; no search does. So lean-core.md's principle 7, which promised uptimes and
breaks in every run, now says "sums always, a record on request" (the owner: contribution "does not need to be part of every
fight").

**The checks** are three. "The press cast what the button showed" and "the run can be replayed" hold in the core by how
it is built: a test shows it once, no report asks again. "A press cut its operator's own ultimate short" stays, and asks what
would have been without the press. The core gets two small things for it:

- *A fight by presses that leaves out what couldn't start.* Without the judged press a later one may have no window, no SP
  or no second stage; played all the same it would bring back round 84's false cuts. The old check presses such a one as
  soon as it can start, and so misses some cuts (rules.md "Checks on a run").
- *The buffs that are on at frames asked for*, with the end each would have. Looked at before a press and 2 s after it, with
  the press and without: gone with it and on without it is a cut, and the end it would have had is what a guard waits for
  (`guardEdits`).

A buff only damage reads (Rossi's `ult_crit_damage`) is cut only if a later hit of the fight without the press has it. That
needs nothing of step 4: the compiled fight says which damage classes a buff raises, the landing its class, and the look at
the buffs whether it was on. A test holds that no such buff has a condition, which would need more.

**Ceilings**: step 1 fits under them, by what it deletes. Steps 3 and 4 will need more lines and state in `statistics.rs`
alone; each says how much in its own plan.

## 4. Many at once

- What plays on the core plays in the command's own thread, **without workers and without the lock**. A worker takes about a
  second to start, in which the core plays 100 runs. So a command takes one of the machine's cores and leaves the others.
- gear-loop's 4,086 runs should take about 45 s on the core, and its hundreds of teams about 40 s of compiling. Only a batch
  *measured* over some minutes gets workers again; these then get compiled fights and load the core alone.
- **That isn't the whole of a search.** Its analysis of a list's fights and the rollouts stay on the old engine until stage 4,
  with workers, cores less one, and the lock. In one measured search the rollouts took 1,961 s of CPU against 385 for all the
  rest (rules.md "Rollouts from the list's own fight"). So until then guided search and gear-loop stay long jobs, unless
  `--rollouts none`. The fallback keeps its workers too.
- Start-up is then half of a short command. Loading only the asked command's modules would save 0.09 of the 0.67 s that
  loading the CLI's code takes, not the third that would have been worth it, so step 1 left it.

## 5. What a log's account will need

Named here, not built. Round 102's account gives every press and hit of a log one fate. Of a simulated log the core would have
to say, for each press it was given: played on which frame, as which skill, or not at all; the gate that held it and for how
long; and what it lacked (SP, energy) if played against the rules. The landings by cast say the rest.

## 6. What a person will see change

Nearly nothing: 186 of the 208 fights are equal but for rounding. The mean change of a team's sustained DPS, and its worst fight's:

| team | full start | from zero | worst fight |
|---|---|---|---|
| Si, Gilberta, Rossi, Akekuri | −0.05% | −0.01% | 0.17% |
| Typhoeus, Arcane (INT), Liino, Perlica | −0.02% | −0.06% | 0.13% |
| Estella, Si, Akekuri, Arcane | 0 | −0.01% | 0.11% |
| Si, Arcane, Rossi, Akekuri | −0.00% | −0.00% | 0.03% |
| the nine others | 0 | 0 | 0 |

All 22 fights that differ have one cause: a Corrosion inside two overlapping stops grows on in the old engine and is held in
the core (lean-core.md "Changes on their way"; the logs haven't decided it). With
docs/tried/2026-12-23-corrosion-held-by-both-stops.diff on the old engine 20 of them are equal, and the other two as well once
it also holds a Corrosion made inside the first stop. If round 101 settles that, the difference is gone before the default
changes. Under the `casual` player Ink Melt's team differs by at most 0.001%.

One list's fights differ by some 4% from seed to seed, so no comparison in the docs turns on this. The tables are made again
once, in step 5, with round 98's lists.
