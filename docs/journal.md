# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 458 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-23: Round 111: a rollout on the lean core costs 2 ms, and the plan for them

**Goal.** Two thirds of a gear loop's CPU are the guided search's rollouts, on the old engine. A plan to play them on the
lean core, with its cost measured first ([the plan](design/rules.md#rollouts-on-the-lean-core-round-111)).

**What was done.** A prototype of 90 lines in the core (docs/tried/2026-12-23-rollouts-on-the-core.diff) and a probe that
plays the old engine's rollouts on both (scripts/probes/planning/rollout-cost.ts). On three teams, both starts, a rollout
costs 1.4 to 1.7 ms for 49 to 71, and all 2,566 gains are the same. A round of rollouts takes under 4 s, a gear loop of 346 s
about 120.

**Decisions.**

- The fight and the player are copied at the decision. Playing again from the start costs four times as much and saves nothing.
- A button is tried as a rule whose cue never holds, so the player needs no second way to press.
- As many rollouts as today. In 41 kept rounds 14 kept one of their edits, 12 of them from a button pressed. With 4 s left to
  save, fewer isn't worth asking.
- The analysis (`guideRules`) stays on the old engine this round: it needs what round 107's contribution step will tell.

**Found on the way.** The prototype first left out ten rollouts, one of them +6.2%: Rossi's second combo tried before its ring
is there. The player waits for the ring and presses on it, as with any rule, so such a try counts. And two draws of the same
method propose no edit in the same words. So whether the new rollouts are as good can only be told by whole searches, which
the plan makes the condition for going on.

**Next.** The plan's review, then the code.

## 2026-12-23: Round 108: a gear search that plays less, planned

Goal: the owner finds the gear search too much like brute force and named
two types of gear switches, those that move the rotation and those that
don't. Find out what is true of that, then plan
([gear.md](design/gear.md#a-gear-search-that-plays-less-round-108)).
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
