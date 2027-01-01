# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 533 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2027-01-01: Round 171: a search for a fight with one Stagger

**Goal** (the owner): "Build short-fight search": rotation and gear together, for a short fight as datafield.cc plays it, whose strongest moment falls
into the one Stagger.

**Done**
- `--to-stagger` on `rules` (`--guided` too), `diagnose`, `gear --rules` and `gear-loop`: a fight that ends with its first Stagger
  ([what it is, what it finds](design/rules.md#a-fight-with-one-stagger)). In the core one flag of the compiled fight; the DPS up to there is the whole goal, nothing says what to hold.
- On seven teams a quick search by it finds +11.6 ± 2.5% over one by DPS in 65 s and +18.6 ± 5.2% over one in 300 s, judged up to the Stagger's end;
  gear and list together add 3 to 15%. In a 300 s fight such a list loses 13%.
- With Gilberta's team her ultimate ends up 2 s before the Stagger and the other three in its first 6.5 s: 37% of the time, 87% of the damage.
- The lists and the gear found: scripts/probes/planning/found-round-171/. Ordinary fights play as before (`lean.ts same`).

**Decisions**
- The fight begins with the usual SP, 20 less and 20 more in turn. The first version, judged on 200 SP alone, found lists that lost up to 29% a
  few SP away; in turn they deal 7.8 ± 2.1% more on starts no search played.
- The goal is a play option, not a field of a scenario: a scenario says who fights, not when one stops looking.
- No new ceiling trick for the eight lines of the core: what they buy is named in docs/design/lean-core.md.

**Review.** The plan (a fresh agent, before the code): the flag moved from the scenario to the play options; a try's damage is told with its frame and judged
by DPS, for a branch whose Stagger comes sooner; the example checks play the lists' own fight; held ultimates only if measured to help (they didn't).
The code (another agent): no wrong number; mended were the reference line (the rules' first 60 s, longer than the fight), the length of the example
checks, the gear loop's texts and `gear` without `--rules`, which now refuses the option. The start in turn came after that review: four faults planted in
it, two of them unnoticed until the test used a list that waits for SP, all four noticed now.

**Dead ends**
- More starts of a search with ultimates held until the bar is 50, 75 or 100% full: −1.1 ± 0.8%.
- The first comparison began its fights with 224 SP, datafield.cc's, where the commands use 200: all of it played again.

**Open**: other windows than the Stagger, weapons tuned along, datafield.cc's builds under its conditions (roadmap-details).

## 2027-01-01: Round 170: the searches play on all the machine's threads

**Goal** (the owner): "Speed up rule search"; on the way, the owner's idea for searches with more effort: first
concentrate the damage in a small window, then make gear and rotation place it where the boss takes more.

**Done**
- A search hands the fights it will ask for to a pool of threads and reads the answers in its own order
  (packages/lean `pool.ts`, `poolthread.ts`, `loaded.ts`; cli `SearchRuns.each`, `CorePlayer.each`): `rules --guided`, `slot`, the gear
  search and the tables of `rules`. The same result to the last digit on 1, 2 and 4 threads; a guided search 58 s → 19 s, a pass
  of the gear search 35 s → 18 s on four. `EFSIM_THREADS` limits it; `with-lock` and the tests do.
- The Stagger idea measured in five ways, [with the numbers](design/rules.md#concentrating-the-damage-in-the-stagger-round-170): alignment
  is worth about 9% in a finished rotation, and searches on the whole fight's damage find it without being told. Holding
  for the Stagger, as a rule, a start or a goal, ends no better; gear and holding only add up.
- [Lessons from the friction reports](lessons-learned.md) for other projects, by an agent (the owner's wish).

**Decisions**
- Threads, not a cleverer calculation: a changed list parts from its parent after a tenth of the fight, and compiling is 0.3 ms of some
  10, so there is little to work out beforehand.
- A tally of damage to a Staggered enemy was built into the core and taken out again: nothing that was kept reads it.

**Review** (a fresh agent): no wrong result; four things mended: a short locked job still took every thread, a list twice in a batch undid the batch, a list with
hundreds of seeds kept all its records in memory, and a dead thread left answers for the next batch.

**Dead ends**: random changes to whole lists (no better than today's search in the same time), a fixed repeating order (worse),
every ultimate and battle skill held for the Stagger (worse), a window searched alone with full bars (its ceiling is never reached in a fight).

**Open**: a goal for a short fight with a single Stagger, as datafield.cc plays it (roadmap-details).

## 2026-12-31: Round 169: the rules a fixed order's lead comes from

Goal (the owner: "Find the missing rules"): the fewest rules that, played faithfully, reach the best repeating rotation
of Typhoeus, Perlica, Liino and Arcane (99,980 DPS with datafield.cc's builds; our best lists 81,000).

- The lead isn't pace: lists played with no reaction time at all stay at 72,000 to 86,000. It is what falls inside the Stagger:
  three quarters of the fixed order's damage there, a quarter of our usual list's.
- Fifteen rules that save arrows and SP for the Stagger
  (`scripts/probes/planning/found-round-169/saving.rules.json`): 89,500 DPS at 0.1 s and 83,800 at 0.3 s against the
  usual list's 82,700 and 78,700, a quarter to two fifths of the lead. What each rule is for and worth:
  [explained-rotations.md](explained-rotations.md#is-the-corrosion-worth-it). The rest is the exact order.
- It depends on the fight: at a bar of 265 they lose 5 to 13%. With the owner's builds they lose 28 to 31%, tuned
  for them 3 to 11%: no list of the owner's changes.
- Tried and dropped: a rule that stops the attack until the song is ready, in both engines
  (`docs/tried/2026-12-31-wait-step.diff`). One search with it against one without looked like a win; four against four,
  judged where none was tuned, and the best plain list pruned, took it back.
- New: `scripts/probes/planning/prune-list.ts`. On the owner's list for this team it finds nothing to cut.
- Dead end: lists tuned on one Stagger bar and one reaction time gained 8 to 10% there and lost everywhere else.

## 2026-12-31: Round 168: a strict rotation pays for itself, and what Corrosion is worth then

**Goal.** The owner showed that round 167's answer about Corrosion didn't hold: a rotation better over 67 s can be repeated, or 67 s
was the wrong length. Their rule: a strict rotation ends with at least the resources it began with; not for rule lists. And: find the
fewest rules that play like the best strict rotation.

**Done.**
- The rule is in [search.md](design/search.md) ("A strict rotation pays for itself"): engine `shortfalls` and `rotationShortfalls`,
  a line under the total of `efsim simulate` and `efsim search`, `owes` in the Datafield probe's rows. `search --loop` already followed it.
- Round 167's rotations played again from where they ended: 124,500 → 62,800 DPS with Corrosion, the site's own 110,600 → 83,100 →
  61,800. They lived off the start. They also used the combo order `free`; under the game's `queue` the ones without Corrosion fell to 75–84,000.
- A new search for repeating rotations (scripts/probes/datafield/cycle.ts: a few changes at a time, scored from the second pass to the third's end, with
  what a pass owes held against it). Results and what they mean:
  [explained](explained-rotations.md#is-the-corrosion-worth-it). In short, site builds 99,980 DPS with against 81,000 for the best
  known without; the owner's builds 65,300 against 70,500.
- Rules made from the best cycle, then guided searches from them: scripts/probes/planning/found-round-168/. With the site's builds
  +3.4% ± 1.1 on the best rules without; with the owner's none beats today's lists. No example changed.

**Decisions.** The best rotation without Corrosion is a rule list, as four searches for a fixed one ended below it; so the comparison is
against the list, which has no pauses before its attack chains (a handicap for the fixed order, so the lead is if anything too small).

**Problems.** A search over three passes keeps some that fade later: play a found one five passes (`cycle.ts play 5`) before
quoting it. A fixed order is tied to its pace: without the site's pauses the same steps score 10,000 to 20,000, because combos light in another
order. One round of these searches is mostly chance; each side had about 75 minutes on the site's builds, 40 on the owner's.

## 2026-12-30: Round 167: What Corrosion is worth to Typhoeus, Perlica, Liino and Arcane

**Goal.** The owner's question: how much better is a rotation that applies Corrosion than the best one that doesn't?

**What was done.** All 30 of datafield.cc's rotations for this team use Corrosion, so there was nothing to compare with, and leaving
its steps out says only what the site's rotation loses. So both kinds were searched for.

- *66 s, one Stagger* (the site's fight; expected crits, the Stagger bar fixed at what the site's rotation deals by its Finisher): random
  changes to a hand-built rotation, kept by simulated annealing, 20 to 24 minutes a search. One arm may do anything, the other scores 0 once
  Corrosion stands on the enemy. With: 132,664 DPS (four searches, 125,301 to 132,664; the site's own 118,281). Without: 104,788 (eight searches,
  76,600 to 104,788; more of them, as this arm kept climbing). **+27%.**
- *300 s, rule lists*: Corrosion rules added to the casual list lose 9 to 11%, timed by the Stagger bar 6 to 10%; on the fast list timed
  18 to 23%. Guided searches starting from a list with the rules dropped them in the first rounds and ended without: −0.8% ± 0.5
  against the casual list, and the fast list again but for one condition.

Both on [explained-rotations.md](explained-rotations.md#is-the-corrosion-worth-it), with the reason: one Corrosion covers a window with
nearly three quarters of a short fight's damage, set up while SP has little else to do.

**Decisions.** No list changes. The better rotation the search found (+12% on the site's) isn't published as one to play: it is tuned to one
fight at expected crits and one Stagger bar.

**Problems.** The first searches managed 10 to 30 rotations a minute. Most of it was one bug in `play.ts`: an ultimate without energy is given
it, and where the kit empties the bar again on the way (Arcane's array) the player refilled it for ever, until the call stack was full. One
refill now; the site's rotation plays as before. The rest was waiting for presses that can't come.

**Left.** The arms may both rise with more search, and simple rules may miss a place a planning person would find for Corrosion in a long
fight. A short fight as a second one to search lists for is in [roadmap-details.md](roadmap-details.md#the-searches).

## 2026-12-30: Round 166: What each step of a hand-built rotation is for

**Goal.** The owner's: datafield.cc lists rotations with hardly a word on why, and they remember a rotation by its purpose, not by
rote. The simulator should say what each step is for.

**What was done.** `scripts/probes/datafield/play.ts --explain`: the rotation is played at expected crits, then once more without each
step (a run of shots is one step), every other step at the frame it had. It prints what the team loses, which later steps lose
it, through which buffs and states, the combos the step lights, its Stagger, the energy then missing, and what the enemy and
the team's stacks were before it. For a team with Kay also what is lost when only her battle skill picks her weapons up.
First page: [explained-rotations.md](explained-rotations.md), Typhoeus, Perlica, Liino and Arcane (49 of 49 steps, 98% of the site's
damage). It comes down to preparations (four Electric turned into one level 4 Corrosion, Nature put back) for nine shots with 56% of
the damage.

**Decisions.** The others keep their frames, so a loss is what this rotation uses the step for, not what a better one without it would do; the
page says so. The warnings on the page were played, not inferred: eight altered orders, none better.

**A check that paid.** `--explain` first plays the rotation again with nothing left out, which has to lose nothing ("Nothing left out:
0.0%"). At first it lost 7.1% on a second team (Arcane, Perlica, Liino, Akekuri): the wait before a Finisher counted twice, late combos
came at other moments, and a Stagger bar fitted afresh moved the marks that light Akekuri's combo. On the first team it hid
behind 0.2%, yet one step read −44% where it is −3% (Arcane's skill at 36 s, whose work her next one does as well). Now 0.0% on
all three teams tried.

**A wrong reason, found by the owner.** The page first said the first volley is there to get the arrows for the last one ("spend arrows
to save arrows?"). She starts with four arrows and four Signs, so without the volley she would have them anyway. Played without
volley and combo: −9%, the volley's own damage and little else; with a second volley in the middle, from 0 Signs, the combo never
lights. Leaving out one step at a time can't show that: the combo alone reads −26% only because the volley before it
spent the arrows. A step that undoes what another did has to be left out together with it.

**Dead ends.** With one crit seed a later combo looked 4.5% better than the site's order; at expected crits it is 1% worse. `--expected` is
there for such comparisons.

**Left.** The phases and the wording are still made by hand from the printout; the rotations with steps that don't play here
([roadmap-details.md](roadmap-details.md#the-searches)).

## 2026-12-30: Round 165: Datafield's rotations a second time

**Goal.** The leads round 164 left: why Last Rite, Rossi, Yvonne, Kay and some Typhoeus teams come out under datafield.cc's
numbers, and the owner's idea that a combo our replay rejects was only lit too early.

**The idea is right.** The site gives an order and a length, no times. Played as early as possible, 26 of 40 dark combos had
their trigger come while they still cooled down, 17 in the last 3 s. `play.ts --hold` holds an earlier step back by what the combo lacked and
keeps it where the team deals more: 29 combos stay dark, and the teams' order agrees with the site's at 0.92 (0.75 in
round 164), the median at 0.93 of its DPS (0.87).

**What else was our conversion's.** Two elements started at once landed in the wrong order, a Solidification for a Corrosion;
Kay's thrown weapons were never picked up; nobody hit the controlled operator or Purrchena's shield; Arcane's mode was chosen by steps
played, not by damage. No rule or value of the engine or a kit changed. Numbers and leads:
[datafield-comparison.md](datafield-comparison.md).

**Dead ends.** `--hold` first kept a plan by its steps played, which kept worse rotations; then by damage at one crit
seed, which kept luck; now by expected crits over the site's time. The site's Burst column was first read as the Stagger's
damage; it is the Arts Bursts'.

**Left.** Yvonne (two logs only, and a Reaction column seven times ours and more), Last Rite's combo broken off by a swap, the SP of Purrchena's
teams, and what picking up Kay's weapons is worth in the owner's team ([roadmap-details.md](roadmap-details.md#the-searches)). Our own
rule lists can wait for a combo's cooldown already; round 98 found it worth nothing over 300 s.

## 2026-12-29: Round 164: Datafield's rotations as a check, and human habits as starting lists

**Goal.** Two questions of the owner's: do datafield.cc's teams, played with its own rotations and gear, come out in the same order
here, as a source of leads for our bugs; and can those hand-built rotations be distilled into rules that bring a list close with
little search.

**Datafield** ([datafield-comparison.md](datafield-comparison.md)). 255 rotations of 28 teams converted and played. Each
team's best: where at least 95% of the steps play (14 teams) ours is 0.97 of the site's DPS and the order agrees at 0.91; over all
28 it is 0.87 and 0.74. The big differences were mostly the conversion's (a swap before the Final Strike had hit, Purrchena's
headbutt left out, Arcane's mode, a fight of twice the length), not the engine's. Leads left: Last Rite, whom the logs
show too low as well, then Rossi, Yvonne, Kay.

**The habits** ([rules.md](design/rules.md) "What hand-built rotations share"). `plainLists` is now written by them: one
operator gets the SP, up to two others set up every 15 or 30 s, combos and ultimates as they are ready. Without any search the
best of the 52 deals 88.6% of a searched list's damage, the old ones 83.3%. A whole search ends level with before (+0.4 ± 1.0%),
so the gain is the time to a good list, not a better end. Dropped: ultimates as one block at the Stagger (better before a
search, not after one at its complexity and CPU), a rule for a full gauge, the attacker's ultimate only inside the Stagger.

**A defect of the searches.** Their check for an ultimate cut short blamed Avywenna's combo for the lance her next battle skill
recalls. The search guarded against it, at 22% of the damage, and then dropped her ultimate: lists ended at 42,000 DPS from a start
of 51,800. Fixed in `RuleFight.cutsOwnUltimate`, with a test that fails on the old code. Round 163's Electric results
with Avywenna are too low and are searched again.

**Skills broken off by a dodge.** Followed from the Last Rite lead: the site's hardest rotations cancel her combo, and so does one
log (b6aa), where it keeps the Cryo for Arcane's Corrosion. Over 97 logs players attack again before our rules free them after
205 of 3171 battle skills, combos and ultimates, a median 0.7 s early, mostly once the last hit is out
([open-problems.md](open-problems.md) "What it is worth in all"; `scripts/probes/timing/cut-skills.ts`). Our simulated player
can't; for one who doesn't dodge out of skills the rules are right.

## 2026-12-29: Round 163: the best team for each damage type

**Goal.** The owner's question: the best team for Physical, Cryo, Nature, Electric and Heat. A team's score for a type is its DPS of that type
plus half of its other DPS, and at least two thirds of its damage has to be of the type.

**Done so far.** All 8,855 teams of the 23 operators the owner plays on simple rule lists, then a guided search on that score for the best
20 or so of each type, then a longer one for the best 5 to 14 (casual player, Rhodagn, 300 s, the mean of full and empty ultimate bars). On
96 seeds no search had seen:

| Type | Team | Score | Share of the type | DPS |
|---|---|---|---|---|
| Nature | Typhoeus, Arcane, Liino, Kay | 72,000 | 95% | 74,000 |
| Cryo | Last Rite, Si, Arcane, Liino | 61,900 | 94% | 63,900 |
| Physical | the Endministrator, Rossi, Mimino, Akekuri | 57,700 | 76% | 65,500 |
| Heat | Laevatain, Si, Akekuri, Arcane | 57,200 | 69% | 67,600 |
| Electric | Perlica, Gilberta, Liino, Kay | 53,700 | 73% | 62,300 |

The lists: scripts/probes/planning/found-round-163/. **Nature and Heat stand; the other three were searched again**, for the next reason.

**The builds of the bench were not good enough for this.** The owner doubted the Electric result, rightly:

- Avywenna wore Valiant (Physical DMG), chosen in round 158 for lists that never recalled her lances, and a default gear set. With JET, the
  Bonekrusha pieces datafield.cc lists for her and a rule that recalls the lances, her own damage goes from 3,000 to 20,000 DPS. A
  search doesn't find that rule by itself: the lances on the field are no cue a list can read.
- Perlica wore the supporter's weapon as the damage dealer: Detonation Unit is 16 to 21% ahead of Stanza of Memorials there.
- Every operator's gear against the loadouts datafield.cc lists for them, in the best searched teams of each type: nine operators wear
  a loadout the site lists too; clearly behind its best are only Avywenna's (18 to 22% in Electric teams), Chen Qianyu's (6 to 12% in Physical
  ones), Xaihi's (about 6% in Cryo ones) and Purrchena's (about 6% in Physical ones, far from the best teams).

**The three types again (2026-12-30), with those builds and round 164's fix** (the search's own check had thrown out lists that leave a
lance standing). Casual, and at 0.3 s: Cryo Last Rite, Si, Arcane, Xaihi 64,500 and 77,000; Physical as before, 57,700 and 69,800, level with two
teams around Chen Qianyu; **Electric Perlica, Avywenna, Gilberta, Liino 57,500 and 79,900**, 7% over the team without Avywenna for a casual
player. The fast Electric list is worth nothing to a casual player (60,700 against 60,900 DPS): it waits for Corrosion level 4 to recall the lances.
The page: [the best team for each damage type](teams/by-damage-type.md). examples/roster.json has the better gear of the three operators; no
team page's number moved. Avywenna's weapon there stays Valiant, since Estella wears the one JET.

**Left.** No cue can read Avywenna's lances ([details](roadmap-details.md#the-owners-weapons)); the slot tables and the first sweep used the old builds.

## 2026-12-29: Round 162: what the 21% of the unaided simulation is made of

**Goal:** the owner's "work on timing gap": a logged fight's presses under the
simulator's own rules come out 21.0% low on average (97 fights against one
target). Find what of that is a simulator's error, and fix it.

**Result:** no engine rule or kit was changed: none was found wrong. The gap
is measured now where round 128 had estimated it, and that estimate was wrong
in its main point (docs/open-problems.md "How much of the 21%…").

**What was measured** (each a probe in scripts/probes/, about 1 to 4 minutes on
four threads):

- **Grain** (unaided/noise-floor.ts): the simulation's own legal presses,
  moved at random and played again, lose 2.7% at 2 frames, 6.3% at 4, 14.9%
  at 8. A log's presses are known to 1 or 2 frames, so grain is about 3 of the
  21 points, 2 with every press forced on time.
- **Which refusals cost** (unaided/first-causes.ts `--sizes`; unaidedRun
  `waive` now says how long a gate would hold a press): making every hold of
  30 frames or less on time recovers nothing; making the 400 dropped presses
  recovers 12 points, as much as making all. Round 128 blamed presses a few
  frames early.
- **A player who waits for the icon** (unaidedRun `keep`): stage fights −20.5
  → −14.3%, kit fights −21.5 → −20.0%. Not a replacement for the plain run:
  the log's later presses are timed for the fight that happened.
- **Leaning one way** (unaided/landing-balance.ts, window-balance.ts): combo
  windows 1650 → 1599; hits landing less often lean one way mostly at a cap.
- **Crits** (crits/logged-against-model.ts): 9.3% logged, 9.0% modelled over
  26,912 hits; worth 1.6% of damage, the big hits of uploaded runs.

**False leads, all artefacts of a comparison:** Liino's beats at half value in
24 of 24 fights (the simulation weighs them by their chance to land); Rossi's
stabs at 99.8% crits (the replay infers the crits a log leaves out and not
the others: 465 of 585 known, 79% of all, the model says 81%); Zhuang
Fangyi's blades fewer in 6 of 7 fights (one fight, 4d60; the others by one,
at the cap of nine); Rossi's perfect combo late in 19 of 46 casts (the logs'
perfect presses come 48 to 68 frames after the first sequence where no stop
is between, the ring is up from 52 to 64: the grain at its edges).

**Rossi's ultimate slashes** crit 43 of 44 times against a modelled 79%, worth
most of her 10%. Taken for the runs people upload, not a rule: the second
slash alone is 13 to 20% of a fight, the stabs of the same cast crit 79%, and
the skill's data names no sure crit. The logs flag no crit of that ultimate,
so all are inferred from the values.

**What is left isn't even:** against the logged damage with every press on time
(fights at least 5) the medians are Last Rite −11% (short in 8 of 10, over in
none), Rossi −10%, Gilberta −10%, Arcane −8% (66 fights), Typhoeus −4%, Si
−3%, Laevatain −3%, Kay 0%, Estella +2%. Arcane's own attacks off the field
come fewer (short in about 45 of 65 fights) but are under 3% of her damage.
Last Rite's are her combo's hits, which read what the enemy carries at that
moment (Corrosion at level 4, Si's Amp, a Stagger).

**Decision:** no hidden bias big enough to hold back a search of whole teams;
a gap between two teams under about 5% stays "can't tell", as it was.

**Left open:** hits inside a combo's own slow-down that the logs show together
at its end, and the entities that hit early on average (landing-offsets.ts),
both small.
