# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 451 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-24: Friction round 110: the paperwork

Goal: close friction round 110 after its triage and its two agents had merged, from main at a0cdf703.

- **The new backlog** (docs/friction/2026-12-24-backlog-after-round-110.md) is the triage's text cut into 38 numbered themes
  in six shares, so that `friction.ts size` and `--split` read it. Each theme got the files its reports name, held to the
  share's own list. The triage's text wasn't judged again.
- **Against what A and B did**: one theme fell away (the slow lean tests are named as not run, 8738e2c0), and B's leftover
  came in (81 of 406 test files read scripts/ whole through the CLI; its weight, 2, is this entry's guess). The three points
  waiting for round 106's icon rule wait for nothing any more: it is merged, and it left the reading `ready` of
  combo-window-cooldown as it was.
- **Every one of the 192 points has its outcome**, written by a script from the triage's lists: 26 done, 80 in the backlog,
  14 waiting or just freed, 8 in the roadmap or the open problems, 64 closed.
- **The old lists stay where they are.** The backlog after round 84 keeps "Parked" and the accuracy list, and the new one
  links them: copying some 200 lines from round to round is what let them go stale. A theme of the fifth share checks the
  accuracy list once and moves the rest to the open problems.

**Problem.** The brief left round 107's lean-diagnosis report out as not triaged, but the triage has a verdict for each of its
three points, so it was closed with the others. As in rounds 73 and 84 the final checks weren't in the brief; premerge's
step records had them (a theme of the second share is about that).

Documents alone: no code changed, no snapshots:update was needed.

## 2026-12-23: Contribution on the lean core, and what passes on ultimate energy

Round 107, stage 3's step 4 ([plan](design/lean-core-stage3.md#step-4-what-contribution-reads)).

**Goal.** `rules --contribution` played the whole report on the old engine. It should come from the core's fights without
making a fight that doesn't ask slower, with the same numbers. Then two changes the owner had decided.

**What was done.**

- A landing's raises name a status or the Stagger as well as a buff, and the record has what the enemy suffered and by whom.
  packages/lean contribution.ts works the report out from that; who made each stack is counted there, not in the core.
- The old engine's report is deleted, with the five things it kept for it alone. A team or list the core can't play gets the
  rest of the report, and a line saying what is lacking.
- *A recorded burst isn't SP-funded* (Si's Artful Intent): the hits it replays have been through the SP share already. The
  SP-funded damage of her teams is a quarter to a half less. It moves credit where a teammate gives SP: from Akekuri to Si,
  1.5 points on their team's page and 1.7 on Estella's.
- *The energy share* (rules.md): an ultimate's damage goes in part to the teammate whose buff raised the energy it was paid
  with. Today that is Gilberta's Messenger's Song alone, 5.7% of Rossi's ultimates from empty gauges.
- The compiler's list of what each folded number was made of (folded.ts) is gone: no kit folds anything into a teammate's.

**Decisions.** Credit is passed on one step only (the owner): the SP share and the energy share both read the per-landing
split, neither reads the other. Battle skills' energy stays the receiver's, for any operator's would have given the same. The
energy share takes for granted that an efficiency buff lasts all fight, and a test over every kit fails when one doesn't.

**Proof.** 104 fights saved from the old engine before it went, 11,103 numbers: all equal but 11 credits, by at most 0.07% of
a fight's damage. There the old report was wrong, by asking for the makers of a status by frame and not by order. After main's
new combo rule 52 fresh fights on both engines, one seed: the same DPS, and no difference but these credits (at most 0.04%)
and the burst's. A rule run takes as long as before steps 3 and 4 (×1.000, 0.973 to 1.027).

**The review** found no wrong number. It asked for the report in a player's words, for a stricter test of what the energy
share takes for granted, and for a test each of two rules nothing held (the order of bursts, two multiplying buffs).

**Found on the way.**

- "The same fight on the old engine" can't be had with `--dodge`: it gives the enemy attacks. `keepInputs` is the one option
  the core refuses that changes nothing.
- Faults put in one by one showed four lines of the port that did nothing, now gone, and tests that were missing: whose a
  forced reaction is, a buff that reaches its owner alone, another operator's energy.
- Arcane's Cluster Strike gives energy with and without her efficiency in one trigger, so an energy gain has to say which.
- **A small lead for speed, not followed here:** damage.rs `outranked` asks, for each buff of a stack group that would raise a
  landing, whether another of its group counts instead, and walks over all active buffs each time. It is about 5.5% of a rule
  run's instructions: 23.0 of some 417 million over five fights (lean-instructions.ts, the Akekuri team), in a trial build
  where the compiler had not inlined it. In the build we use it is inside `zones`, which is 41.4 million with all it does.

**Next.** Step 5: what the core still refuses.

## 2026-12-23: Round 108: a gear search that plays less, planned

Goal: the owner finds the gear search too much like brute force and named
two types of gear switches, those that move the rotation and those that
don't. Find out what is true of that, then plan
([gear.md](design/gear.md#a-gear-search-that-plays-less-round-108-planned)).
No simulator code changed.

Found (scripts/probes/gear: frozen-presses, loop-phases; designed on the two
Si teams, judged on Kay and Ink Melt too):

- Main's loop spent 83% of its CPU on the old engine: the list search's
  rollouts 66%, analyses 17%. The whole gear step was 11%.
- Damage-only switches: of the set builds hardly any (nearly every one has
  another amount of Ultimate Gain Efficiency), of the swaps 11 of 48 to 45
  of 45 a team.
- The presses of a fight made again in other gear give the played damage to
  the last bit where the list presses the same (161 loadouts). Times a curve
  over efficiency they shortlist as well as 6 to 16 played seeds do.
- That lead is lost in the final pick, whose noise is most of what every way
  falls short by: 0.30 points for the scheme, 0.29 for 2 seeds of every
  loadout, 1.04 for doing nothing.

Decided after the plan's review: the rollouts first (round 111), then 2 seeds
of everything and the best eight into round 104's race; the presses and
the curve only if the gear step is still worth cutting after that. The
review also found that predictions can't be compared with the gear worn, and
that a proof needs teams in poor gear: Ink Melt's has nothing to gain.

Dropped:

- Drawing the player's delays by the press's number instead of its frame: it
  hardly lowers the noise of a paired gain (1.93 to 1.56, 1.19 to 1.26, 1.28
  to 1.13 points at 16 seeds) and plays another player.
- Adding up a fight's landings for another panel, no fight at all: up to 7
  points wrong where a crit is rolled, damage recorded or ATK kept.
- Compiling only the panel anew: 0.7 of 17 s a gear step at 4 ms a compile.

Problem: a queue behind a premerge took 40 min of the round; a fifth team
(Estella) was left out for it.

## 2026-12-23: The checks before a commit run once per state of their inputs

Round 110 (friction), agent B: ten points about `lint:changed`, the commit guard and premerge's reuse.

**Goal.** Every point's commit ran the same slow tests again, and the commit guard let some commits past the checks
or refused a good one. The owner's measure: complexity has to have a useful purpose.

**What was done.**

- `lint:changed` keys a test file by its inputs, as premerge does, and both use one file of passes. A second run of the same
  tree takes 12 s, where it took 153. Two points one after the other, the second an edit of a script no test of the first
  imports: 239 and 174 s before, 174 and 134 after (one run each, load 13 to 15). The typecheck is tsc's own incremental one
  over the whole project: 6 to 11 s where no other file sees the edit, about 40 where one does.
- `test-inputs.ts --related` takes 4 to 6 s, 59 to 65 before: a file's imports, folders and snapshots are read once a run.
  All test files' keys: 6 s, 28 before (the commit message of 06718b3e says 23, which was CPU time).
- A failed step names the tests that failed. `--expect "<words>"` says beforehand which failure a later commit mends, so that
  another one still shows; nothing is kept between runs.
- The guard judges each `git commit` it can read in a call, by its paths, `--all` or the index; one inside `$(…)`, an alias
  or a script it doesn't. An amend without a path is refused while
  another point's files are staged. A message file is judged by its text alone, no longer by when it was written. A shift
  operator in a one-line command is no heredoc.
- A describe's hook that times out counts as a timeout, so its file runs again alone.
- A row in scripts/probes/README.md runs the documentation's tests, not every test. This moves every test's key once: the
  first premerge after the merge runs both suites whole.

**What the review changed.** The first version kept passes it had no right to: of a run with an unhandled error, of a
tests/slow/ file the default config leaves out, and of a test that read the last commit while its key was the disk's.
Premerge would have skipped all three.

- The reporter (vitest-progress.ts `readRun`) writes what happened in a run: which files passed, which tests, hooks or files
  failed, which only timed out, how many errors no test owns. `lint:changed`, premerge, smoke and `npm run merge -- --tests`
  read that; each had guessed it from vitest's JSON or output in its own way. A run with an error no test owns keeps no pass,
  and no `--expect` covers it. 17 lines more in all.
- Tests of this checkout read the files on the disk (tests/helpers/disk.ts); a source check in tests/test-inputs.test.ts
  keeps it so.
- `lint:changed` names the logs suite's files at its end, to run before premerge, and doesn't start them.

**Decisions.**

- `EFSIM_SNAPSHOTS_STRICT` stays unset in `lint:changed`: with it no new kit could be committed before `snapshots:update`.
  The passes of the one test that reads it keep a key of their own.
- Gone: `treeWithDisk` (a snapshot commit's tree says the same, with keys premerge knows), the typecheck of changed files and
  their importers with its two helpers, the pass record's list of re-run files, the message file's time.
- No `lint:changed --snapshot` (the round-84-d-unaided report's wish to edit on during the run). The wait it was for is
  mostly gone, and its commit would need the tree put back or the hunks picked.
- No `hookTimeout` in vitest.config.ts: the one long hook has a limit of its own.

**Left.** 81 of the 406 default test files read scripts/ whole, because the CLI they import does (packages/cli which.ts lists
it, repair.ts, viewlock.ts and unaided.ts join a path from it), so an edit of any script runs them again, here and in
premerge: tests/rules-cli.test.ts, over a minute, in the measurement above. Tests that need one command could import it alone.

## 2026-12-23: Jobs waiting behind the test lock (round 110, agent A)

Goal: the friction reports' points on the lock's queue, whose waits summed
to 6,600 min in 48 h.

What changed:
- A short job past its expected time (6 min at least) no longer holds the
  side lane alone; it took 3 times that before. 72 h of the history
  replayed: 6,980 → 5,460 min of waits.
- A ticket that ends before its run (stopped for a fix, killed at the
  2 h limit, its wait given up) leaves its place to the same job queued
  again within 30 min. Round 70 did this for a restart only. It covers
  what `measure --repoint` did for a measure alone, so that is deleted.
- `with-lock --each` stops queueing before the 2 h limit, ends `partial`
  and names the first line left; `--from <n>` goes on there.
- An efsim command's wrong options are refused before the queue, by the
  command itself, run as far as its first use of the game data.
- with-lock ends with the code it ran, its seconds and its CPU seconds. The
  waiting line is long once, then short every 5 min. `--at` copies both
  files of a `<scenario>:<rules>` argument.

Decisions:
- The review found a second call of `--each` skipping 5 of 6 lines whose
  inputs had changed (a file in a named folder, a list a spec names, an
  imported module). No check of a line's files sees them all, and a search
  wrongly skipped is worse than one run twice, so nothing is inferred.
- Do jobs of seconds need the lock? No, but taking them out doesn't empty
  the queue: without every run under a minute the 72 h replay gives 9%
  less. The waits are runs of 1 to 10 minutes behind each other. What helps
  is not declaring 3 workers for `efsim rules`, which has had one thread since
  round 103: the hint and the docs said so and are corrected.
- No side lane of two short jobs always, though the replay halves the
  waits (3,250 min): it keeps each run's length, and the machine already
  runs at a load of 11 to 15 on 4 cores.
- No `with-lock --first`, no type for a resolved rule list: trying a
  script's inputs before queueing it is the author's one command.
- `--at worktree` is not the default: each copy builds the lean core again
  (40 s), and its relative outputs are the copy's.

The places are in a new folder (`<queue>.places`): a process on older
scripts empties the old one (`.pruned`) once the machine is up 30 min.

## 2026-12-23: Round 104: ultimates ready together

**Goal:** the owner: people tune a team's Ultimate Gain Efficiency so its
ultimates come ready at about the same time. Does it pay on the owner's
teams, and can the gear search find it?

**Answer:** it pays, but only as gear and list together: matched bars
alone give nothing, a list that waits loses in gear that isn't matched.
What to farm, and the numbers, are on
[the team's page](teams/si-mimino-rossi-akekuri.md#what-to-farm); how
the search does it, [gear.md](design/gear.md#ultimates-ready-together-round-104).

**Done:**

- `efsim gear-loop --waiting-starts n`: a loop also from lists in which
  the teammates' ultimates wait for the main damage dealer's, made from
  the kits (waitinglists.ts, gearstarts.ts).
- More than one build a set, with more and with less efficiency; the set
  screen on up to 16 seeds instead of 2.
- The gear ascent's seeds: up to 128 for those that may still be the
  best, and a change decided on seeds it wasn't chosen by.
- `efsim diagnose` prints how far apart the ultimates come ready.

**The proof**, from today's gear and list against the farm set with its
list, 512 fresh seeds, played before round 106's icon rule and before the
review's fixes: Gilberta casual +1.2% ± 0.3 (−1.6% from the given
start, +4.2% from zero energy), Mimino precise +5.1% ± 0.1. Split by the
lead: on the same list the loop's gear is ahead by 1.2% ± 0.6 and 0.6% ±
0.1, so the farm advice stays; with Mimino it is the list the loop found,
now the new gear's precise list (examples/variants/).

**What it doesn't show:** the ascent was changed after a first whole run
missed (+1.9% where the farm set has +8%), and a second was stopped to
add the confirmation; the third passed, on the same two teams. Ink Melt
stays as it was, and no list waits there (no teammate's ultimate buffs
the main damage dealer's). The Kay team's loop was stopped unfinished.

**Decisions:** no search over whole-team gear: one operator at a time
gets there once the list waits. Waiting starts are off by default: three
loops took 47 min, before the review's cuts.

**The code review** found that the race stopped at the first loadout
beyond its noise, so where the fresh seeds refused it the others never got
theirs (a change worth 4.1% ± 0.8 was passed over for one that wasn't).
It is now decided inside the race and set aside. Seven ways to break the
selection passed every test; race and screen are a module of their own
now (gearrace.ts), tested on made-up numbers, and each of the seven fails
a test. The loop also settles without repeating its last ascent, screens
in two stages and plays runner-ups on 32 seeds, and the command prints
all its loops' runs and time, not the kept one's alone. One plain loop on
the fixed code and round 106's rule (Gilberta, casual, no waiting starts):
10,908 runs in 8 min; its end is +1.8% ± 0.6 over the last plain loop's
gear and level with the farm set with its list (+0.5% ± 0.7, 128 seeds).
Its list search made Si's ultimate wait for Rossi's by itself; the last
plain loop had kept the list.

**Dead ends:** screening the waiting lists in today's gear (they lose
there, and the order misleads: one line of efficiency more on each giver
puts the winner among the first two); telling the loops' time from the
screen's pace (8 min said, 47 taken).

## 2026-12-23: The diagnosis comes from the lean core

Round 107, stage 3's step 3 ([plan](design/lean-core-stage3.md)).

**Goal.** `efsim diagnose` played its tables on the old engine, with an observer that looked at the state on every frame, and
its DPS on the core. Both should come from the core's fights, and the observer go.

**What was done.**

- The core keeps, for a fight that asks, what there was to see between two presses (looks.rs), each gain of SP and energy
  with what a full bar lost, and on each landing what raised it. packages/lean diagnosis.ts works every table out from that.
  `diagnoseRules` is deleted, with `diagnose --workers`: one play a seed gives the DPS, its spread and the tables.
- The comparison of the two engines also compares which buffs raised each landing, on every made-up fight, random fight and
  example team.
- tests/lean-diagnosis.test.ts holds each table on fights small enough to count by hand. 37 faults put in one by one are all
  noticed, eight of them only by tests written for them then.

**Decisions.** The plan was a list of when each buff, status and icon began and ended. A look instead is one function that
asks what the rules ask, where beginnings and ends would have to be told from everywhere, by each later rule too; the plan's
section 3 has the reason and what a look can't see. The core grew by 162 lines, and its ceiling with it.

**Found on the way.**

- A tick with the ATK of an earlier moment lost the credit of that ATK's buffs at first: the ATK now brings along what
  raised it. A reaction that takes its DMG bonus from the moment before does the same.
- The old tables were wrong in two places: behind whose icon a combo waited where two had come up on one frame, and battle
  skills a minute, which counted those a trigger casts (Liino 3.2 a minute, 1.0 of them pressed). All else is equal in 104
  fights, 23,574 numbers, but for the rows of Lift, Knock Down and Crush, which are over at once in the core.
- `diagnose`'s "while Staggered" counts the hit that breaks the bar, which doesn't have the ×1.3 yet (1.3–5.6% of that
  damage on four teams). The old tables did too. Step 4 mends it, when a landing says what the Stagger did for it.
- The old engine lists an ATK buff on a hit whose strength isn't of the ATK, where it does nothing. The comparison leaves
  those out by that name.

**The code review** found two gaps in the tests, both closed (a rule waiting for a combo's icon behind an older one; a raise's
zone and amount, which nothing had held), and had each press say which step of a rule it was for, so that no second list says
when a rule was followed. `profile.ts --alloc` still added `--workers` to `diagnose`: fixed.

**Next.** Step 4: contribution, from what raised each landing. The compiler's list of what a folded number was made of
(`folded.ts`) goes then: no kit folds anything into a teammate's numbers.

## 2026-12-23: Round 106: a combo press uses its icon up, in both engines

Goal: the plan of round 102 (the logs say that a used combo icon is gone, and
that an operator's own combo can light it again), built in both engines at
once, and the example teams' lists searched again under it.

**The rule.** A press takes its combo's window away. The window an own combo
opens is an ordinary one, where the cooldown lets it. The reading
`combo-window-press` is gone, `kept` with it
([its diff](tried/2026-12-23-press-uses-icon-up-the-kept-window.diff)), and
so are the ban on own combos in both engines, the class `pressed` of the older
icons, and the opening "again" of the lean core, which only a second press in
one window could read. The plan would have ended the core's window and kept it
for that reader; without the reader the press simply takes it.

- The packages lose more lines than they gain (engine −25, lean −20, logs
  −19), and the lean core has 15 lines of code and one state field fewer.
- [timeline.md](design/timeline.md) "A press uses its icon up" has the rule
  and its evidence, engine-rules.md K18 and K20 the short form.

**The one measure** (93b22be5 against the change, every log, the unaided runs
too). No log's verdicts moved, nor a total, a bias or a resource. The presses
the replay finds without an icon are the ones round 102 had counted: 98 → 110
in the development logs, 12 → 29 in the hold-outs. The older icons up at a
press fall from 204 to 136, in the hold-outs from 87 to 41. The unaided
simulation of the logs comes closer, −26.1 → −25.4% on the mean fight.

**A combo just before the operator's own ultimate.** The new rule showed four
presses of Wulfgard's without an icon. The placement had put the combo before
each inside his own ultimate, because its hit comes only when the ultimate's
stop ends. It now goes before the ultimate where the log's cast event says so
([data.md](design/data.md) "A combo just before the operator's own
ultimate"; logcasts.ts `beforeOwnUltimate`). It moves ten casts of three
operators in 7 of 103 logs. A first version without the event as witness moved
four more, all wrong, and one that took another cast's event moved b7b3's.
The presses without an icon go from 110 to 107 in the development logs and
from 29 to 30 in the hold-outs; that one stands, as the rule stands on what
the log says of each press and not on the count.

**What an operator has thrown waits for their own ultimate's stop.** That is
why those combos' hits come after it: 119 of 121 such hits in the logs do, as
far apart as they would have been. Both engines let them land inside the stop.
It is a round of its own ([open-problems.md](open-problems.md) "Time gates"
item 11, scripts/probes/timing/own-throws.ts).

**The code review** found the rule and the placement right and asked for small
things: the core gave a press on a run-out window no opener where the engine
gives one, tests for three lines nothing held, and the `forced` mark, which
nothing read any more.

**Both engines agree** on the example lists, on 120 random lists and 1,200
made-up fights, but for two fights with made-up triggers that apply something
to the enemy, which differ at the base as well.

**Examples.** Four fixed timelines pressed used icons and stopped playing. Two
Estella timelines and the Perlica one from zero were repaired; the Perlica one
with full energy lost up to 41% to every repair, so it is now one fight of the
team's rule list, written down by a new probe
(scripts/probes/planning/timeline-from-list.ts).

**The lists** (step 4). Every list of the example teams and of Mimino's slot
was searched again on the lean core, chosen on one set of seeds, confirmed on a
second and reported on a third (128 seeds from 40001, both starts, paired):

| Team, player | the old rule | its list, new rule | new list |
|---|---|---|---|
| Kay, precise | 86,716 | 78,543 | 81,514 (+3.8% ± 0.2) |
| Kay, casual | 65,518 | 63,877 | kept |
| Perlica, precise | 70,956 | 69,166 | 74,168 (+7.2% ± 0.3) |
| Perlica, casual | 50,514 | 49,917 | 55,573 (+11.3% ± 0.8) |
| Arcane in INT mode, precise | 56,975 | 56,975 | 73,087 (+28.3% ± 0.3) |
| Arcane in INT mode, casual | 46,986 | 46,986 | 55,629 (+18.4% ± 0.7) |
| Si and Mimino, precise | 76,052 | 73,192 | 74,683 (+2.0% ± 0.3) |
| Si and Mimino, casual | 58,777 | 58,297 | kept |
| Si and Gilberta, precise | 100,760 | 95,385 | 97,752 (+2.5% ± 0.2) |
| Si and Gilberta, casual | 69,063 | 68,460 | kept |
| Si and Perlica, precise | 81,584 | 79,486 | 81,668 (+2.8% ± 0.3) |
| Si and Perlica, casual | 62,015 | 61,628 | kept |
| Si and Pogranichnik, precise | 88,154 | 84,542 | kept |
| Si and Pogranichnik, casual | 63,433 | 63,033 | kept |
| Si and Arcane, precise | 74,905 | 72,652 | kept |
| Si and Arcane, casual | 60,148 | 59,188 | kept |
| Estella, precise | 50,091 | 48,955 | 51,240 (+4.7% ± 0.2) |
| Estella, casual | 40,373 | 40,092 | 39,634 (−1.1% ± 0.5) |
| Ink Melt, precise | 59,691 | 59,779 | 60,729 (+1.6% ± 0.3) |
| Ink Melt, casual | 48,754 | 49,180 | 48,140 (−2.1% ± 0.5) |

- **Why the precise lists had lost.** Kay's combo went from 42 presses a fight
  to 31 and Liino's from 12 to 8: the window that stayed up had let one icon be
  pressed twice. Making Arcane light Kay's icon again loses 3 to 10%.
- **The Perlica team's gain came from the INT list**, which had Arcane's battle
  skill before Perlica's combo since November. Searches from the team's own
  list hadn't found it: try the lists of a team's variants on it first.
- **The INT list passes the example checks**: her combo waits 12 s after her
  ultimate. A 10 s wait is worth more and still cuts the Amp in 5 of 60 runs.
  The known failure of tests/policy-checks.test.ts is gone.
- **Two losses are kept on purpose.** Estella's and Ink Melt's lists are the
  precise player's gain; their small casual losses were not there on the seeds
  that confirmed them (+0.2% ± 0.6 and +0.2% ± 0.7). Ink Melt's plainer form
  costs the precise player 0.7% on the report's seeds, which the choice hadn't
  shown; the choice stands, since those seeds may not make it.
- **One correction after the report's seeds were read**: three Si lists had
  lost the condition that Akekuri's combo waits for her own ultimate's end, and
  failed the example checks for the casual player. It went back in.
- Two fixed timelines follow the new lists: Estella's with full energy
  3,683,900 → 3,878,864, Perlica's 4,994,780 → 5,412,799. The others' own are
  still the better ones.
- The variants of the old team (the Endministrator, Arcane and Perlica in
  Akekuri's slot) were not searched.

## 2026-12-23: Round 105: the rule searches play on the lean core

Goal: step 2 of the lean core's stage 3
([lean-core-stage3.md](design/lean-core-stage3.md)): whatever only asks for
a list's DPS plays on the core, and the old example checks go.

**Done.**

- `efsim rules --guided`, `gear --rules`, `gear-loop` and `diagnose`'s DPS and
  marginal values play on the core alone (cli ruleruns.ts `SearchRuns`), in the
  command's own thread. A team or list it can't play is refused before the
  first fight, by what it lacks. An edit or a loadout it can't play is left out
  and named in the report; so far only a dive.
- The old engine still plays what a kept list's fights are looked through for,
  the rollouts and the diagnosis' tables, on its workers. No DPS a search
  compares comes from there.
- `checkRuleRun` and its helpers are deleted. The example checks are the core's
  for everyone: the searches, the example lists' test, rule-runs.ts and
  rollouts.ts.
- The core learnt a rule's finisher: the attack button while it is one, so that
  a rule can put it before the skills of the rules below. The cues "so many
  stacks of Vulnerable" and "so many ultimates ready" are said with conditions
  it had.
- `efsim rules` plays 48 seeds where it played 5, gives both starts and their
  mean, which is what the team pages quote, each with its error, and says
  whose reaction times the Robustness line is about. The first build of the
  core in a checkout says so on stderr.

**Numbers.** Ten guided searches, the five example lists and the five weakened
ones, end with the same final list as on the old engine, for 1,239 s of CPU
where it took 2,969, and `gear-loop`'s two rounds take 617 s where they took
1,780 (docs/design/rules.md "The search on the lean core"). In
400 random fights of random teams and 150 random lists for the casual player,
whose rules may now press the finisher, both engines agree but once: a Link
given while a stop runs, a known difference.

The plan had hoped for about 85 s for `gear-loop`. It hadn't counted the
rollouts, which came after round 81 and stay on the old engine until stage 4.

**The code review** found no wrong number, but hardly a test: 11 faults put
into the searches at once left every test passing. tests/rule-searches.test.ts
now has each search on fights of 20 s, its numbers compared with the same
lists, gear and seeds played apart from it. Each of the 11 faults alone fails
a test now, and so do eight more for what else the review found:

- `gear-loop` took a confirmed list that fails the example checks more often
  than the one before, which `rules --guided --out` wouldn't write. It no
  longer does.
- `rules --guided` with several lists, and `gear --rules` with a second start,
  refused a later one only after minutes of playing the first.
- A report on one seed said "± 0", and `--compare` called its difference "a
  gain beyond twice its standard error". One seed now has no error and settles
  nothing.
- A finisher of an operator who has none is refused by name, as before.

**Decisions.**

- Lift, Knock Down and Crush are no longer offered as cues: they are over at
  once, and a player can't wait for them.
- scripts/probes/speed/search-census.ts is deleted with the batches it
  counted: it answered round 81's questions about the old engine.

**An old error found.** `gear-loop`'s final comparison said "worse" of every
runner-up that differs beyond the noise, one that did better too, since the
command came (d0f960f1, 2026-12-19). The two pages with its results (round 71)
quote only ties and losses with their numbers, and those are right. Whether
one of their runs had a better runner-up printed as worse can't be told: the
printouts weren't kept.

**Seen on the way.** On three example teams both engines' searches still find
a little (48 fresh seeds: the owner's team +0.9% ± 0.5, Ink Melt +0.9% ± 0.4,
Typhoeus with Perlica +2.1% ± 0.6). No list was changed here.

## 2026-12-23: Round 102: a replay says what it skipped, and a combo's press uses its icon up

**Goal:** (1) a short summary, always printed, of what a log's replay or
simulation skipped or played though it wasn't possible (principle 7); (2)
why Typhoeus loses aerial shots when logged fights are played as
simulations.

**1. The account.** Every played log now accounts for all its presses and
hits: played as logged, late, not played, played as another attack, or
played against the simulator's rules, each with its reasons and its share
of the damage (packages/logs account.ts, accountfill.ts). It must add up to
the log's own counts, and a press or hit without a reason is "unexplained".
Over the 103 development logs both the check's and the unaided run's add
up, with nothing unexplained.

**2. Typhoeus's loss** is 22.3 M of 86.1 M over 22 fights. The table by
kind and cause is in [open-problems.md](open-problems.md), "The unaided
simulation of the logs"; `scripts/probes/unaided/typhoeus-loss.ts` prints
it. What came of its causes:

- *A press tied with her hover's end* by 1–2 frames was dropped. The
  unaided run now makes a press up to 3 frames after its kit's last frame,
  and the account calls it late. One fight of 97 moved: a1aa −33.3 → −5.2%.
- *Icons that had run out:* the icon's 6 s are right. Of 1570 presses on a
  fresh icon there is no edge past its end, only our own placing's blur of
  up to 5 frames (`scripts/probes/timing/icon-life.ts`).
- *An already pressed icon holding the queue:* this led to the plan below.

**A plan, no code yet:** a press uses its icon up, and an operator's own
combo may light it again ([assumptions.md](design/assumptions.md),
combo-window-press). A used window is pressed again in 5 of 185 cases. What
round 49 kept it open for were other triggers: Kay's own burst, which the
engine refused on an assumption nobody had checked, Wulfgard's own grenade
after his ultimate's reset, and cooldowns that end late in the replay.
Against it stood the hold-outs: 17 more presses find no icon there, where
the development logs' rate gives 4. One count, its criterion committed
first, asked whether used icons come back there: 2 of 75, the same rate. So
the plan stands, and the 17 are errors of the replay that the open window
hid. What it hid in the development logs is in open-problems "Time gates"
11 to 13. The rule is a round of its own, its plan reviewed first: both
engines change, and the example lists are searched again (the precise
Typhoeus and Kay list loses 8.8% as it is).

**Dead ends:** playing the log's hitless skill presses as casts (240 of 312
can't start; the owner is asked in test 141 whether a button pressed in her
hover does anything), and a tolerance of 5 frames for a run-out icon (two
fights moved). Both diffs are in docs/tried.
