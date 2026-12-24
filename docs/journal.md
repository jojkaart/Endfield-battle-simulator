# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 463 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-24: Anticipation in the player model: measured, not built (round 117)

Goal: do the logs' players press sooner on cues they expect, would that change
which team, list or gear the simulator names, and what is the smallest design
if so. A plan and a measurement, no code for the engines.

- **No** to the first: of 1090 combo icons 3 came from a teammate's own attack,
  so nearly every icon is one the player lit (the enemy's attacks no log
  records), and inside one log a skill that
  usually lights an icon gets its combo 0.03 ± 0.06 s later than one that seldom
  does. An own skill's icon is pressed 0.24 ± 0.05 s sooner than an own
  attack's, which the certainty of the cue doesn't explain. Players differ more
  than cues do. All of it: docs/design/rules.md "Expected cues".
- **No** to the second: with that difference in a prototype of the lean core, the
  average delay kept, 18 fixed lists move by −2 to +2%, each about its own error.
  Even with every own skill's icon at the quickest players' 0.30 s only
  neighbours up to 3.5% apart change places. The prototype is
  docs/tried/2026-12-24-expected-combo-icons.diff.
- So nothing is built, and the third question has a price only: about 55
  lines and three numbers a profile.
- **What came out instead**: how fast a player sees SP cross a cost decides
  between lists (a precise list gains 5 to 17% where that is as fast as an icon,
  a casual one 1 to 8%), and it is the class the logs say least about: 53 presses,
  mostly SP saved on purpose. The roadmap has it now.

Beware, for the next one who reads delays: a combo's logged cast event comes
0.3 to 0.7 s after its first frame (its own slow-down), so the placement's frame is
the one to count from; and a third of the icon delays hold another press, which
makes them long without anybody being slow.

New probes: scripts/probes/player/cue-causes.ts and lists-by-player.ts.

## 2026-12-24: Round 113, the build: no search needs the old engine

**Goal.** Build the plan of the entry before last with its review's changes: the guided search's analysis on the old engine
goes, the rollouts run in every round. Not more code than the plan said.

**What was done** ([rules.md](design/rules.md#what-a-guided-search-tries-round-113) has the tables).

- policyguide.ts (935 lines) became ruleedits.ts (about 210): the edits read from the list and the kits, and how an edit
  is judged. guided.ts plays on the core alone, in one thread. Gone with the analysis: `--rollouts`, `--edits`, gear-loop's
  `--candidates`, `--workers` on `gear`, `gear-loop` and `rules --guided`, the old driver's `frame` hook, rule-runs' and measure's
  `--guide`, three probes of the plan (at c245b12a). Code, scripts and tests are some 1,200 lines shorter.
- Against the search before, from 35 lists: **+4.05 ± 1.04%** on fresh seeds, worst −2.01 ± 0.35%, CPU 5,923 → 1,941 s. The
  limits fixed for the plan (−1% on average, −3% on one list) hold. Reading other fights each round and the twelve rounds
  were chosen on these same lists.
- *Two ultimates pressed together* in place of their own rules (the plan review's finding): built, then dropped. As an edit of
  the 35 final lists it repeats (+0.28 ± 0.15%, with other seeds throughout +0.32 ± 0.15%), and the Gilberta team's rule for
  three ultimates, split into three, is found again (+4.96 ± 0.71%, without it +1.12). But the four whole searches that
  kept one end +1.89 ± 1.62% apart from the same searches without it (+4.7, +3.8, +1.6, −2.6%), all 35 +0.22 ± 0.19%, for
  8% more CPU. The code review had fixed the limit: over 2 standard errors, or it goes
  ([diff](tried/2026-12-24-guided-ultimate-pairs.diff)).
- *Twelve rounds* instead of six: +0.38 ± 0.21% on average, all of it from the 4 of 35 searches that six had cut short
  (+3.3 ± 1.0% there). Kept: it is one number, and the other searches end as before.
- *Spare SP at 150 beside 200*: −0.40 ± 0.28% in whole searches. Dropped.
- One `gear-loop`, two rounds, Gilberta team, casual: 147 → 81 s of CPU, its end the same +6.8% over the start.

**Decisions.**

- The gain is the rollouts', not the deletion's: with the analysis left in beside the rest twelve searches end +0.11 ± 0.22%
  better, at twice the CPU. The doc says so now.
- What a search keeps is tested on fights nobody plays: the test says what each edit is worth by seed (tests/rule-searches.test.ts
  "what the guided search keeps"). The review had broken the search in 17 ways, and no test noticed nine.
- The tables "Ideal combos" and "Achievement" are gone; whether something replaces them is asked of the owner.

**Problems.** The first build wasn't the plan's search on one list: a random edit that was one of the round's own used to be
drawn again, and wasn't any more. Playing the plan's lists again and comparing the final lists rule by rule found it; the tests
hadn't.

**After the merge of round 116**, which took the report's fallback out, nothing used the pool of old-engine workers
(rulespool.ts, rulesworker.ts, `rules --workers`): deleted.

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

**After the merge: the old engine held Hunter Pursuit up.** Catcher, Arclight
and Camille together differed between the engines on 2 of 24 seeds: the old
one's `combo` cue made Camille's Hunter Pursuit wait behind Catcher's older
icon, though it is on the battle skill's button and needs no icon. Its start
check let the press through all along; only the player's look asked
`windowsAhead`, which now answers "none" for a combo without a window (it is the
only one). The game's files say nothing of icons, but Hunter Pursuit's touch no
other operator's combo, and in e989 Laevatain's icon, up before it, is pressed
0.1 s after it. A rule on a made-up kit tests it (tests/lean-player.test.ts), so
the fight that found it isn't kept as a test. No example list has Camille.

Left for whoever ends the guided search's analysis on the old engine (stage 4):
the worker pool (cli rulespool.ts, `--workers`), which nothing else asks now.
The plain report still takes `--workers` and does nothing with it, since the
option is `--guided`'s and scripts/profile.ts passes it.

## 2026-12-24: Round 115: a team compiled once for both starts

**Goal:** the energy a fight starts with is an argument of a play on the lean core, so that a team is compiled and handed
over once for full bars and empty ones.

**Plan** (written by the brief, no plan review; the code review is asked for):

- The compiled fight says nothing of the start; each play brings the energy by operator. Owners: compile.ts `energyAtStart` turns a scenario's start into numbers, border.rs takes
  them with the order, ruleruns.ts keeps a fight by its scenario without the start.
- It replaces `energyAtStart` in the model. A second scenario that differs in more is another fight, by
  the key alone: no rule for it. All 16 `-zero` companions under examples/ are the same fight as their scenario.
- Not taken: the energy as an option of a play, which would start from empty bars wherever a caller forgot it; it is
  asked for by type instead. A "fight from this start" object between the fight and its plays: a second thing to hold
  with one use.

**Done.** The core has one state field fewer (128) and as many lines as before (5178). The lead's reading found that a
start with more numbers than operators was taken in silence, and one with fewer stopped the fight only at the first gain
or cost of who had none: the count is checked now where the fight is made (resources.rs `Energy::new`).

**Proof**, against f4ed7407:

- `lean.ts same`: example teams, other builds, random lists and made-up kits, 545 fights the same, none different.
- One compiled fight for four starts (empty, full, some, the scenario's own) against one compiled for each: 59 scenarios,
  the example's and two random lists, with and without the casual player, each with record, `diagnose` and `contribution`,
  the cut ultimates and 120 fights' rollouts: 2488 answers the same, none different.
- `rules`, `--contribution`, `--by-kind`, `--json`, `--controlled-variant`, `diagnose` and `simulate` on two teams: the
  same text but for the commit and the seconds. A gear step on both and a guided search on one, the same: same runs, same
  gear, same list.

**What it is worth.** Before: compiling and handing over were 9 and 10% of a gear step, 3% of a rules report, 0.6% of a
guided search's main thread. A new team from both starts now takes ×0.83, but the commands seldom ask for one: a gear step
plays the second start only to decide on a finalist, 4 or 5 fights fewer of 350, which can't be measured in its time
([table](design/lean-core.md)). It stays because the code is simpler, not because it is faster.

**Dead end:** one running core for all fights, round 109's idea, whose reason against it was the reload at each change of
start. Without that reason it still saves less than the 3% asked for: a gear step ×0.97 (0.95 to 1.00) and ×0.99, undecided, a
guided search undecided. Its diff is kept in docs/tried/.

**For the next round on speed:** three quarters of a gear step is playing. What the shares of a "gear candidate" promise is
to be checked with how often a command does that: a quarter of a candidate was a tenth of the step.

## 2026-12-24: Round 113: the guided search without the old engine, planned

**Goal.** Plan how the guided search's analysis (`guideRules`), the last thing in a search that needs the old engine, moves to
the lean core, and try the riskiest part of the plan. No finished code; the plan is to be reviewed first.

**The plan** ([rules.md](design/rules.md#what-a-guided-search-tries-round-113), as built; the plan's own text is at c245b12a): it doesn't move, it goes. The
rollouts, 3 to 6 s a round since round 111, run in every round, each time from other fights. A last rule that spends spare SP
is the one of its findings worth keeping, and it needs no look at the fight. The core gets no line, kind or field; some 640
lines of policyguide.ts and 110 of guided.ts go.

**What was measured.**

- *Where the CPU goes*, two rounds, casual player: the analysis is 41 of 63 s (Typhoeus, Arcane, Liino, Kay) and 78 of 105 s
  (Si, Gilberta, Rossi, Akekuri). Compiling and handing over is half a second.
- *What each kind of edit is worth*: one round's edits of every source on 33 lists, for both players, two draws: 132 rounds, 8,225
  edits. Without the analysis' six kinds a round's kept edit gains 0.11 ± 0.10% less, without the
  rollouts 3.94 ± 0.89% less. On the 92 rounds from finished lists: 0.02 ± 0.08 and 1.66 ± 0.29%.
- *The kept logs of rounds 98 to 111* say the same less sharply: of the kept edits 6 were the analysis' (four times a giver
  held, one chain, one spare SP), some 15 the rollouts', which until now ran only after a round that had kept nothing. None was
  split by the start.
- *Whole searches*, from 35 lists: the plan's final lists are 3.67 ± 0.93% better than today's on 96 fresh seeds, at 30% of the
  CPU (1,761 against 5,923 s). The worst is −1.37 ± 0.41%.

**Decisions.**

- The limits were written down before the searches' first table: at most 1% worse on average, no list worse by over 3%.
- The first form of the plan played the same three fights' rollouts each round. It was 2.58 ± 0.89% better on average but broke
  the second limit (−4.41 ± 0.70% on Si, Perlica, Rossi, Akekuri): after a round that kept nothing the next one asked the same
  again. With other fights each round it holds. This was changed after 18 searches; the 18 finished lists not among them
  give +1.91 ± 0.81%, worst −1.37%.
- The rollouts' cues at a moment stay in the core (tries.rs, 13 lines), though round 111 meant them to go now: the core
  answers what held, by the same code the player looks with.

**What the numbers don't say.** The bare and weakened lists' searches as they are ran at 72fefa0a, all others at f4ed7407, which
differs in the rollouts by the review of round 111. The census looked through 8 fights a start for the analysis, the search
32. Each list was searched once a side, so one row of the table is mostly chance; only the averages and the limit are read.

**Next.** The plan's review; then building it, by one agent. The owner should hear before that the search's table "Ideal
combos" goes with it: the search began with their idea.

## 2026-12-24: What the lean core refuses of a fight, and that no list meets it

**Goal:** round 116, stage 3's step 5: what the lean core still refuses, so that rule lists no longer need the old engine.
This is its first part; the fallback itself goes in the second, after round 115.

**Done:**

- *A table of every refusal*, who meets it and until when ([lean-core.md](design/lean-core.md), "What is refused").
  Most of it nobody meets with a list, so it stays refused.
- *Two compiler lines*, no rule of the core and no state: the scenario's own share of the hits that follow the
  controlled operator; an attribute buff alone in its stack group (Farsight's, beside Catcher).
- *A test names each remaining refusal* (tests/lean-border.test.ts).
- *All 23 lists of the examples and their variants play*, from both starts and as three players: 138 fights, none refused.
- *A simulation against an enemy without a rank plays on the old engine too*: 26 enemies have none in the data, and Rossi's
  ultimate, which asks for one, threw. A log's replay still stops there and names what is missing. Identity over every log:
  0 of 103 differ, 0 of 30 hold-outs.

**Corrected in the docs:** `--dodge` doesn't play on the core; "changing gear is never refused" was wrong for three meetings
of kits, 200 of 9,000 random teams in random weapons and sets.

**Tried and taken back after the review:** letting a stage enemy's shield or break phase through, since neither engine takes
off in a simulation of a list what they cost. That gave a DPS several times too high without a word. They are refused by
name, and so is Hard 18's boss now, whose shield halves damage from the start and which had always slipped through: 408 of
the 451 enemies play.

**On the way:** the stack group's line first looked only at how many buffs share the group. Several instances of one buff
are ranked too, so it asks for one instance as well.

## 2026-12-24: Round 114: the lean core's tools

**Goal:** share 1 of the backlog after round 110, themes 1 to 7: what made work on the lean core slow, or let an error by.
No rule of the core changes.

**Done**, a commit a theme:

- *A built core is kept once*, in the main checkout's cache, for every worktree and `--at` copy; before, each built its
  own, some 40 s. No lock: whoever finds none builds in their own folder and renames the result into place, so two at
  once cost one build twice and never a wait. Four builds at once from two copies ended with the same bytes.
- *`lean.ts`'s long commands end with a done line*, after an error too.
- *`break` says what holds a line*: a rule's test, a comparison only, or nothing. `--tests` asks some files alone.
- *`random` plays on after a difference* and lists every seed; one that is meant to differ is known by its seed (`MEANT` in
  lean-made-up.ts) and no failure; the last line says what the fights had, so that 100 equal ones without the thing they
  were run for show it.
- *`same --against <ref>`*: both commits' compiler, player and core over 546 fights, exactly equal, in about a minute.
  *`speed --against <ref>,…`* does what the lean-cost probe did, which is gone.
- *The mutation test names the fight* that has an entry nothing shows, and takes some entries alone: seconds in place of
  five minutes.
- *"To add a feature"* has the generator's line, the count of instructions, and a small grid over a rule's own numbers,
  with a helper that names the first cell in which the engines part.

**Found on the way:**

- The probe that played the examples' rotations on both engines had stopped working in round 107: every example but one
  "differed", since the comparison had begun to ask for what the probe didn't record. Nobody had run it since. As a test
  it can't happen again. All the examples are equal, the three that differed in round 96 too.
- A finisher can come again after a later Stagger (stagger.rs `take`, `finished = false`): only the example teams' whole
  fights noticed when that line went. It has a test on a made-up kit now.
- lean-core.md named three seeds that differ for a meant reason and were equal by now. It names the list instead.

**The review** found three tools that said "proved" where nothing was, all fixed: `same` called a core equal that had lost
a rule of Corrosion's (305 of 305: no example team has it; the made-up kits of `random` are in it now, and find it);
`break` took a test that was red anyway, or a file that didn't load, for one that holds; a seed of `MEANT` passed
whatever its difference was. And cargo, which goes by the files' times, could have kept another state's core under a key,
now for every checkout: the key is a flag of the build.

**Decided against:** a parameter for the advice in bench-noise.ts (bench and lean.ts have different options, a sentence each
is less); a helper that finds a frame with a quick or slow draw (one test needed it).

## 2026-12-24: Round 108, the build: the gear step that plays less ends behind, and is dropped

Goal: step 2 of round 108's plan, a gear step that screens every loadout on
few seeds and races the best eight on both starts; and the team page's gear
numbers again under round 106's combo rule.

Result ([gear.md](design/gear.md#a-gear-search-that-plays-less-round-108)):

- **Dropped.** Against round 104's step from the same gear and list: the same
  gear on three teams, Gilberta casual −0.76% ± 0.43, Estella casual −2.19% ±
  0.76, for 1.1 to 1.5 times the CPU. The plan's limits were twice the error on
  a team and 0.3 points on the mean. The diff is kept
  ([tried](tried/2026-12-24-gear-screen-every-proposal.diff)).
- **Kept: a team compiled once.** Asking the core whether it can play a
  loadout compiles the team, and the step asked long before it played. The
  same fights and gear on five teams, 40% fewer compiles, 11% less CPU.
- A gear loop starts from no waiting list that fails the example checks more
  often than the given one.
- **The page**: the five pieces and their order stay. New gear is worth about
  7% to a casual player with either teammate (8 and 7% before), +3.3% to
  Gilberta played precisely (+5.0%), +10.2% to Mimino played precisely (+6.0%),
  for whom the new rotation now pays from Si's armour on.

How it went wrong: the constants were picked by replaying the choice on kept
fights, some ten ways on the same data, where the new step looked level and a
fifth cheaper. Those fights held 1 to 26 swaps a team, where the step had up
to about 180, and no compile made twice. The gear step's own count came first, but the target
for its cost was not written down before the change, as the round's brief had
asked; the counts of the whole step on five teams then showed there was no
saving. A first version, on 2 seeds, had already ended 1.16% ± 0.43 behind on
Gilberta: the best eight were one build in eight armours.

Also tried: the race on both starts in round 104's step (level), another
condition for the rule after three givers' ultimates (level), Akekuri's and
Rossi's ultimates in one rule for Gilberta precise (0.00%).

## 2026-12-24: Round 112: the review's text and small tools

Goal: share 2 of [the backlog after round 110](friction/2026-12-24-backlog-after-round-110.md), themes 8 to 17, the
smallest change for each cause.

Done, a commit each; the backlog has a line under every theme. The one new tool is `scripts/faults.ts`: a file of faults
in edit.ts's format, each put alone into a copy of the working tree, the named tests run, and "noticed by n", "NOTHING
FAILS" or "THE TESTS COULDN'T RUN". Everything else is a refusal, a header line or a rule in docs/review.md.

It was used on this round's own changes and found two gaps in tests I had just written: nothing failed when edit.ts took
the line break of a deleted line's end, nor when friction.ts named an agent's first snapshots run instead of the last.
Both have a test now. A third, `summary` not handing its records on, has none: it was tried on round 110's branches.

Decisions:

- faults.ts applies a fault with edit.ts's own `applyEdits`, not lean-break.ts's `brokenAt`: that one reads a text of
  digits as a line's number, and knows no `all`. It runs the tests once without a fault first, since a test that fails
  anyway would "notice" everything, and stops a run after four times that and a minute.
- A fault only the typecheck would refuse still runs: a typecheck a fault would cost more than the tests.
- Theme 15 asked for the commands' options to be imported. Tried, and lint:changed still didn't pick the test, because it
  goes by declared names and a command is a default export. One `// scans:` line does it.
- An old entry's dead link is a note only where the entry had the link before the branch, so a mistyped link in a new entry
  still fails.
- The snapshots' runs file had no commit, only a worktree's name, and a merged branch's name often isn't its worktree's. It
  records the commit from now on, so older rounds read "no full run recorded".

The code review found three faults, fixed with a test for the first two: faults.ts said "NOTHING FAILS" of a named test
file that never ran (vitest ends with 0 when any other file passes), commit-hunks applied `--edits a b --edits c` as a, c,
b, and a looping script that a test had started outlived the time limit, which now kills instead of asking.

## 2026-12-24: Round 111: the guided search's rollouts play on the lean core

**Goal.** Build round 111's plan: the rollouts, two thirds of a gear loop's CPU, on the lean core instead of the old engine
([how](design/rules.md#rollouts-on-the-lean-core-round-111)).

**What was done.** The core plays the list's fight once more and goes on from chosen moments with copies of the fight and the
player (tries.rs and player.rs, 109 lines more). packages/lean/src/rollouts.ts chooses the moments and hands the gains to the same
`proposeRules` as before. Then the old engine's rollouts were deleted, with the parts of the rule driver only they used and the
two probes about them.

**Proof, before the deletion.**

- The old engine's rollouts and the core's at the same moments give the same 24 edits in the same order in 9 of 10 cases (five
  teams, two players). The tenth had 14 of 24 in place: two rules held back change nothing there, and the old engine's rounding
  made that a gain of 1e-18, so an edit. With gains cut to 9 decimals all are the same.
- The core's own moments are as good as the old ones: the best edit of a draw gains −0.02 ± 0.15% of DPS against theirs (50
  draws, 8 to 12 a team). The runs were stopped there: planned were 100, and the limit of −1% was more than six standard errors
  away.
- One horizon of 90 s instead of 20, 30 and 45 s: 0.79 ± 0.35% worse. The three stay.
- A whole guided search of two rounds (Typhoeus, Arcane, Liino, Kay, casual): 358 s of CPU before, 179 s now, the same edit
  kept (one run each). In an earlier pair at other code the old one kept an edit the new one didn't propose: which moments are
  tried is chance, and only the draws above can judge that.

**Decisions.**

- The cues at a moment are still looked at by a list of their own in the core. The review's shorter way, the first run's notes
  before each press, has no rule that is looked at and never followed. A cue that counts presses is refused by name, and the
  part goes when the analysis does.
- The core's ceiling goes up by those 109 lines, no kinds and no state.

**The review** found the port right and made it simpler: the branches begin from the fight itself, brought to the moment's
frame, not from a copy. A tried press now counts as following its rule, for the Final Strikes counted since. It also found why
two gains of Ink Melt differed by up to 1.3% of a fight: the old player's known error, which overlooks a way on after a jump
([open problems](open-problems.md)). The Typhoeus teams' gains differed by up to 0.25% for another reason, found after the
merge: the old gain left out the damage landing on the moment's own frame, which the core counts. With both errors put right
in a copy of the old engine all 25,688 gains of the five teams and two players agree within 1e-6.

**Found on the way.** `node scripts/lean.ts break` showed a line no test held: that a button is tried as it is on the moment's
own frame, not the one before. It has a test now.

**Next.** What a guided search still needs the old engine for is `guideRules` (stage 4).
