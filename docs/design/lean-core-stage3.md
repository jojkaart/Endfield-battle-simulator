# Stage 3 of the lean core: the plan (round 103)

The first commands play on [the lean core](lean-core.md#the-migration). Measured before anything is written: every example team
and variant, both starts, 8 common seeds each (208 fights of 300 s), all of them played by both engines.

| one 300 s run | old engine | core |
|---|---|---|
| playing a rule list | 260 to 590 ms | 8 to 19 ms |
| the example checks on it | 140 to 990 ms | about 10 ms expected (step 1) |
| compiling a team first | in the run | 20 to 85 ms |
| `efsim rules`, one list (15 runs, 5 of them checked; a loaded machine) | 10 s, 19 s of CPU | about 1.5 s expected, 1 of it start-up |

## 1. The steps

Each merges alone. Steps 1 and 2 are this round's; if 2 doesn't fit, 1 stands by itself.

1. **`efsim rules`, the report and the table of lists**, with `--json`, `--by-kind`, `--per-seed`, variants, players and the
   example checks. *Deletes* the older random search, `rules --search` (`searchRules`, `paretoFront`), instead of moving it:
   `--guided` finds what it couldn't (rules.md "The guided rule search"), and no team page uses it. That
   takes an option away, so the review or the owner decides. In the core go the damage of the first minute and the adding up
   of seeds. *Measured:* the report of every example team, as text, against the old engine's; the command's time.
2. **Whatever only asks for a list's DPS**: guided search's candidates and their checks, `gear --rules`, `gear-loop`,
   `diagnose`'s marginal values. *Deletes* the old checks (`checkRuleRun`, `exampleChecks`' play of its own). *Measured:* the
   same final lists as before on the five example teams and their weakened lists (guided-ab.ts); gear-loop's two rounds,
   4,086 runs in 1,780 s of CPU before.
3. **`diagnose`'s statistics** from the record below. *Deletes* `diagnoseRules`, which looks at the old engine's state on
   every frame.
4. **Contribution on request**, `rules --contribution`. *Deletes* contribution.ts's reading of the old engine's landings, and
   what the old engine keeps for it (`attribution`, `poiseDealt`, each landing's inputs).
5. **The last refusals and the docs**: the eight stage enemies refused by a field; every table of the docs made again.

Against the lead's guess, the searches come before diagnosis: they are the owner's long waits, and need no new statistic.
What of the old engine stays after step 5: `playRules`, for the guided search's analysis and the rollouts (stage 4) and as
the fallback. Until then the analysis runs there and only its findings are used: every DPS a search compares is the core's.
The search's test that a run played again for its analysis gives the same DPS goes, since two engines play them.

## 2. Which engine plays

A command compiles everything it will compare (each list, start, variant, player) before the first fight. If the core refuses
any of it, **all of it** plays on the old engine; there is no option to choose. The report's first line says it: "played on
the lean core", or "played on the old engine: the core lacks <the names of the gaps>".

- *Refused today*: all but 306 of the 451 enemies (lean-core.md "What is refused"); a changed engine reading (`--assume`),
  but for seven that play in any; stage factors and clock holds; enemy actions at times of their own; food that ends early;
  dives; a few cues. Kit assumptions, player profiles and both crit modes play, and so does every kept kit: changing gear
  is never refused.
- *The old engine gives the fallback's DPS, shares and kinds, and nothing more.* No checks (the report says "not checked"),
  later no diagnosis and no contribution. Otherwise nothing could be deleted before the last refusal is gone.
- *In a search* a candidate that only the core refuses is left out and counted in the report. The cues the search itself
  writes that the compiler doesn't know (Vulnerable, Breach, "two ultimates are ready") are said with conditions the core has:
  no Rust. Lift, Knock Down and Crush are over at once, and the search stops proposing them.
- `--contribution` plays the whole report on the old engine until step 4, and says so.

## 3. Statistics

Two things, and TypeScript works out every report from them:

- **Sums, always**, of each fight by itself (today a call's seeds are added up, and every ± needs them apart): damage,
  landings and crits by hit and by status, SP by source, energy by operator, the opener's end and damage, rules followed.
  As today, two additions a landing.
- **A record, on request**: lists of what happened, told by the module that knows. It has the landings already: 2,950 of
  them cost 2 ms, a fifth of a run, with writing and reading them. From these alone come damage by minute, the crits' spread and
  damage by kind. Step 1 adds each buff's end before its time, and which press was given up; step 3 when each buff, status and
  Stagger began and ended, what a full bar lost, when each icon was lit and each rule held; step 4 the buffs that counted for a
  landing with zone and value, who made each stack of a status, and who dealt each blow. The auxiliary data (`folded.ts`)
  goes from the compiler to the contribution function and never to the core.

A report asks for the record on its own seeds; no search does.

**The checks** become three. "The press cast what the button showed" and "the run can be replayed" hold in the core by how
it is built: a test shows it once, no report asks again. "A press cut its operator's own ultimate short" stays: the record names
the buffs ended early within 2 s of such a press, and only for those the core plays the presses again without it (4.5 ms).

**Ceilings**: step 1 fits under them, by what it deletes. Steps 3 and 4 will need more lines and state in `statistics.rs`
alone; each says how much in its own plan.

## 4. Many at once

- What plays on the core plays in the command's own thread, **without workers and without the lock**. A worker takes about a
  second to start, in which the core plays 100 runs. So a command takes one of the machine's cores and leaves the others.
- gear-loop's 4,086 runs should take about 45 s, and its hundreds of teams about 40 s of compiling. Only a batch *measured*
  over some minutes gets workers again; these then get compiled fights and load the core alone.
- What stays on the old engine (analysis, fallback) keeps its workers, cores less one, and long runs their lock, until
  stage 4.
- Start-up is then most of a short command (1.0 s for one that plays nothing). Step 1 measures what loading only the asked
  command's modules saves, and does it if that is a third or more.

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
