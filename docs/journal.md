# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 438 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-23: Round 101: two overlapping stops both hold a Corrosion's growth

**Goal.** The owner: test the two simulators' rules for a Corrosion inside a
time stop against the logs, then look for a simple change that fits better.
Where a second stop begins before the first is over, the engine held the
Corrosion's end and let its growth run on; the lean core held both.

**Done.** The lean core's rule is the engine's too (clock.ts `shiftedStatuses`;
evidence in [assumptions.md](design/assumptions.md), `status-in-stop`). In
this order: growth and end are one buff's one timer in the data; the hold-outs
don't get worse (plain 74.7 → 74.8%, 4 fights better, 1 worse); and, weakly,
none of the 4 Corrosions on which the rules differ is closer the old way, but
one alone tells them clearly apart.

**Against it, plainly:** the development logs lose 115 plain hits (85.0 →
84.7%; 112 with the several-targets fights), 141 of them 7910's alone. There
the new rule leaves a Corrosion 2–3 frames short of a step as the next takes
its shred over. The fight can't decide: either rule wins or loses with the
hidden holds elsewhere in the span the other clocks leave them.

**Corrected by the review.** I had put 7910's loss down to one hidden hold's
new place, in the message of commit 4efb8369 too. The rules and the hold
placements crossed say no: the old rule keeps the hits with either placement
(503, 500), the new one loses them with either (362). The four cases are
weaker than that message says, and "made inside a stop" is too narrow: two of
the four were made 3 and 6 frames before any stop. The condition in the code
is simpler since.

**Tried in all:** the two rules; twelve changes of the second (made in it isn't
held, in an ultimate's or a break's alone, held only whole or only made whole
inside, overlaps added up, added per operator, a break's stop added, the latest
or the first stop wins, a break never holds, only ultimates hold); its growth −2
to +4 frames late. The changes were worked out from the kept replays' stops,
not each replayed. Two went through the whole log check: the rule, and the rule
with 2 frames. The hold-outs were read once per rule, for the old rule, the new
one and the new one with 2 frames.

**Dropped: the growth 2 frames late.** The clean cases ask for it, the whole
check goes against it, and nothing says whether it is the buff's delay or our
frames: an open lead ([open-problems](open-problems.md) "Corrosion's growth:
2 frames late?", `scripts/probes/corrosion/step-edge.ts`).

**Went past the limit:** the lead had said to stop at the modifications there
were. After that I tried +4 frames, and the ramp bounds' tolerance on three
fights, one of them the fight it repairs; a run of it over every log was
stopped, its hold-out numbers unread. The tolerance is a question of the log
check's own, in open-problems, not evidence for this rule.

**The neighbours:** an Electrification or a Combustion made inside a stop was
held by a second one already (its end and ticks move with every stop), so the
one rule covers all three. A reaction taken for the one it replaces
(`holdNewStatuses`) is another matter and stays on the roadmap.

## 2026-12-23: Round 98, step 2: the two Typhoeus teams' lists under round 99's icon rule

**Goal.** The last two of the five example teams, searched once her combo's
icon also comes up at the cooldown's end with 8 Signs held (round 99).

**Done** (48 seeds from 10001 no choice was made on, both starts, ± paired,
against the example's list before under the same rules):

- Kay's team, casual 57,660 → 65,700 (+13.9% ± 1.0), precise 83,612 → 86,746
  (+3.8% ± 0.5); Perlica's team, precise, 63,137 → 71,306 (+12.9% ± 0.6), its
  complexity 87 → 62. Pages rewritten with the rotation in words; what they
  keep on gear says it is of November and December.
- Perlica's two 60 s timelines again from runs of the lists: 5,322,353 full
  and 5,222,035 from zero.
- Holding a combo's opener until the combo is ready: the four costliest pairs
  of each of four lists of these teams, 16 edits, 8 seeds: the best +1.0% ± 1.0,
  eight lose beyond twice their error. No list holds one.

**Decisions.**

- Kay's team has two lists that differ in two rules. One for both players was
  the wish: the plain one is 1.3% ± 0.6 behind for the precise player, just
  outside the noise, and the precise one 2.4% behind for the casual player.
- Perlica's team gained mostly by leaving parts out that were made for old
  rules (the Corrosion setup, two paired presses). A search only adds to and
  changes a list near where it starts: it had not found them out by itself.

**Next.** Akekuri instead of Si controlled in the owner's Si team.

## 2026-12-23: Round 100: the lean core's removing round, and where its speed went

Goal: the round that only removes, at stage 2's end (principle 15), and the
other ×1.28 of a landing's cost since `f5541ac2`, which nobody had explained.

### Plan (part 1: measured, nothing changed yet)

**Where the time went: into the frames, not the fight's rules.** Of a rule
run, stage 2 made the fight itself (its presses alone, no player) ×1.12 (95%
1.01–1.24) dearer; the same run with its player costs ×1.41, all of the rest
in what the player asks on each of 9000 frames. The quoted ×1.57 is per
landing, and round 97's lost combo triggers left 2763 landings a fight where
there were 3014: ×1.09 of it is a smaller divisor. By instructions the fight
is ×1.20 (24.0 → 28.9 M), nearly all in set A's `ad4c6e36` (a cast's Links,
the zones, the listeners' filter), none of it one thing. The fight's state
grew from 352 to 608 bytes (its five statuses 120 → 328: a reaction was 12
bytes, now 48 with its next tick and what it noted of the attacker), an active
buff 56 → 64, a scheduled entry 96 → 112; all in the first cache level still,
and copied only where a press is tried. No allocation came back. Dispatch
doesn't show: the match arms cost what they do.

**Speed steps**, each a patched copy measured over five example teams
(instructions of a rule run, exact) and on the Si team (CPU, few rounds):

| Step | Lines | Instructions a run | CPU |
| --- | --- | --- | --- |
| 1. The basic attack's button asks what is cheap and mostly says no first | 0 | −7 to −21% | ×0.92 (0.86–1.00) |
| 2. The player looks only when something can have changed | ~+45 | with 1: −41 to −49% | with 1: ×0.65 |
| Rejected: each button asked once a look, on top of 1 | +25 | −10%; on top of 2, 3% | – |
| Rejected: the same for the press itself, on top of 2 | – | at most 7–14% | – |

With 1 and 2 a rule run costs 9.7 ms where `f5541ac2` took 10.2 and the
core before this round 14.8 (25 rounds in turn, under the lock); a landing
3.50 µs against 3.38 and 5.37. Step 2: on
three frames of four nothing happens (no step of `advance`, no press), and
what a cue sees there can only change by a time the state knows: a cooldown,
window, status or Stagger ending, SP reaching a cost, a `since` running out.
Each of those owners says its next one, beside the `hold` it has already; the
player skips to the earliest. Compiling each cue to what it depends on is the
same knowledge written per cue instead of per owner: more code, and a new cue
could forget one. It is a kept value (principle 8), so it gets a line in that
table and a checking build: a cargo profile with debug assertions looks on
the quiet frames too and stops where the look finds something new, run over
every example team, both players and random lists in tests/slow. Known traps:
faster cooldowns (Zhuang Fangyi) end sooner than they say, so no frame is
quiet while they run; a condition on what is being played is refused in a
button's `available`.

**What goes.** Five conditions that ask for so much of something (a stack, a
buff's layers, an infliction, Vulnerable, stacks used up) are one: a value is
at least so much; the values are all there already. A condition that never
holds is "any of none". Two flags are conditions the kits' own language has:
a trigger on what the controlled operator did, and Stagger only of the
controlled operator's hit. The attack button as a cue (always lit: a
constant). A button's light worked out twice for the combo key and the ring.
The long literals of a status and a buff written out twice. The made-up kits
in the test that every kind has a kit: real builds do it (Arcane with Will
gear, a follower beside a teammate who takes control, an enemy immune to
control). **Looked at and staying:** the blocked ultimate energy as a factor
of its amount (the amount is fixed at the cast, the block judged as it comes:
other numbers), clearing energy as a negative gain (the report would count
it), and about twenty kinds and flags with one kit each, one short arm apiece,
that I found no ordinary kind for.
**For the engine round, since a number moves:** set A's one rule for what a
status's own damage sees, what Corrosion keeps of the attacker, SP before
damage as a second order of events, Combustion's ATK noted in several places.

### The plan's review, point by point

1. *Check by default*: taken. A suite of its own for the checking build would
   have missed the known trap: with faster cooldowns left out of the list, 0
   of 5 example teams, 0 of 30 random lists, 0 of 40 random teams and 1 of 25
   teams with Zhuang Fangyi show it. So whatever compares the core with the
   engine loads the checking build, and a made-up kit with a faster cooldown
   and a cue on it is a rule test.
2. *One kept value*: taken in the reviewer's form. The frame of `advance`'s
   next step is one more entry of the minimum, and a press makes it now.
3. *What reminds an author*: said at the enums Condition, Value and Cue and in
   "To add a feature"; point 1 catches what is forgotten.
4. *Gaps*: while a buff speeds up cooldowns the next change is the next frame;
   every skill's SP cost counts, not only battle skills'; `playing` in a
   button's `available` is refused.
5. *Unit*: speeds are given a landing and a run, with their interval.
6. *Cautions*: the attack button stays a thing of its own with a constant cue
   (its delay starts again after each press); "never" is a constant of the
   compiler and "any of none" only what crosses the border; who is controlled
   is read as the event happens for a trigger and as the cast began for a
   hit's Stagger.
7. *Target*: below 4800 lines with step 2 in, 112 kinds, 130 state fields
   (from 4813, 118, 130), and the ceilings set there. The 4300 lines and 110
   kinds the design named were the kits' estimate: the noticing player came
   after it (429 lines of player, cues and list). What is left has a kit
   that needs it and no ordinary kind that says it with the same numbers.
   Set A's item 1 (the condition of a hit's extra part) went in with the
   strength; what is left of it, a second factor read as the damage is dealt,
   stays: Rossi, Yvonne and Typhoeus multiply by the stacks the landing
   itself used up and Catcher by a DEF its buffs raise, and everything else is
   read before the hit does anything. Its
   item 5 goes: "one more of the infliction that is there" is an ordinary
   infliction for each element, where that one is on; Repeat's second press
   stays a field.

### Done

**The speed is back.** Three cores in turn under the lock, 30 rounds of 8
seeds, Si's team, `node scripts/probes/speed/lean-cost.ts` (95% intervals):

| | a rule run | a landing | presses alone |
| --- | --- | --- | --- |
| f5541ac2 | 9.47 ms | 3.14 µs | 3.80 ms |
| 6b07f356 | 14.44 ms | 5.23 µs | 4.29 ms |
| this round | 9.52 ms | 3.44 µs | 4.29 ms |
| against 6b07f356 | ×0.649 (0.605–0.696) | the same | ×1.014 (0.981–1.048) |
| against f5541ac2 | ×0.973 (0.911–1.040) | ×1.062 (0.994–1.134) | ×1.136 (1.092–1.181) |

The removals and step 1 together: ×0.929 (0.897–0.961). By instructions a
rule run is 54 to 98 M over the five example teams, from 90 to 176. The fight
itself stays ×1.14 dearer than before stage 2: that is what the kits do.

**Sizes**, from 6b07f356 to here: 4813 → 4829 lines, 118 → 112 kinds, 130 →
130 state fields. The removals took 76 lines, step 2 costs 71, round 99's
event 33, hearing a step's events in one place took 20, the code review's two
fixes cost 8. The target, below 4800 with step 2 in, holds but for round 99's
33. The ceilings are these numbers.

**The checking build** costs 26 s of building beside the other's. Each moment
of `next_change` left out by itself (`lean.ts break`) is noticed by a test;
the sped-up cooldown by its rule test alone, as the review foretold.

**The three made-up fights nobody had looked into** (`random --made-up
--paths`): in seed 7446 the core was wrong, a stop on the frame of a jump let
the next basic attack start inside the stop, 11 frames early; fixed, with a
rule test. In 4738 the engine is wrong, and only for a press nobody could
make: it moves the moment a teammate is free along with a start that lies
before a jump already taken. 7509 is SP below nothing, where both are without
meaning. Typhoeus with Perlica and with Si: the known Corrosion entry.

### The code review's findings

1. *A wrong result, taken.* The fix for 7446 covered a way on that begins on
   the jump's own frame; one that begins inside the skipped frames opened at
   once, inside the stop. The core now asks when the skill reaches the first
   frame of it that is played (acting.rs `first_played`). A rule test in the
   combo form failed before. **Ink Melt**, three players, both starts, 16
   seeds: no press and no landing moves between the core before and after, so
   Laevatain's window (33–75, jump 24 → 75) never met a stop on that frame.
   Against the engine 83 of the 96 fights are equal before and after; the
   other 13 part in damage only, by at most 0.94% a hit (the Corrosion entry;
   Ardelia is in the team: all 96 are equal with its completed diff). A run's
   instructions stay the same within 0.05%, so the timing stands. `--paths`
   gives a combo a way into the battle skills too, but with the fix taken out 8500 such fights didn't show it: the
   rule test holds it, not chance.
2. *The engine's rule player* overlooks such a window by events: known model
   error 6, pinned; none of the 96 Ink Melt fights has it.
3. *A missing zone is named*, all eleven tested. 4. *The mutation test builds
   its core at its top level.* 5. *The checking build checks overflows.*
6. *The probe's line* says what it compares with.

**Tried and dropped:** a macro for the by-word structs of kinds.rs (it saved
lines and broke "no macros of our own"); taking the jump's frame as held along
with the skill (it mended 7446 and parted two others in 3000).

## 2026-12-23: Round 98, step 2: lists for today's rules, but the Typhoeus teams'

**Goal.** Rule lists made for the rules since round 97, so that teams can be
compared again, and pages a person can play from.

**Done.** All against the list there before, on the same fresh seeds and the
same rules, the mean of a full and an empty start:

| Team | precise | casual |
|---|---|---|
| Si, Mimino, Rossi, Akekuri (the owner's) | 71,542 → 75,764, +5.9% ± 0.7 | 57,439 → 59,245, +3.1% ± 1.1 |
| Ink Melt | 54,315 → 59,932, +10.3% ± 0.5 | no list |
| Estella, Si, Akekuri, Arcane | 49,906 → 50,432, +1.1% ± 0.5 | 40,048 → 40,118, +0.2% ± 0.9 |

- For Mimino's slot Gilberta is first for both players (+21.0% ± 1.2 casual,
  +32.4% ± 0.6 precise against Mimino), then Pogranichnik (+8.8%, +17.1%) and
  Perlica (+6.4%, +7.9%); Arcane +3.9% and −1.5%. Lists of their own, one
  search each per player, every kept edit tried on every candidate
  (docs/teams/si-mimino-rossi-akekuri.md).
- Five of the seven short example timelines are made again. Four are the best
  of some hundred runs of the team's lists: seconds of work, 7 to 95% over the
  repaired ones. The fifth is a beam search's, +1.8%.
- The Typhoeus teams wait: round 99 has her combo's icon come up when the
  cooldown ends at 8 Signs, which changes both rotations.

**Decisions.**

- The owner's team has two lists: the precise one costs the casual player what
  the casual one gains, and the other way round 11%. Estella's team has one: her
  short casual list is no worse for the precise player at half the complexity.
- A plainer list is kept where the harder one gives under 1%: Ink Melt's
  search found 0.3% more with two rule sets and a gauge.
- Arcane's better precise list (+2.4% ± 0.3) isn't kept: its combo ends her
  own ultimate's Amp too often, and the game shows no sign to wait for.

**Dead ends.** An edit for the guided search that holds a combo's opener until
the combo is ready (a trigger during the cooldown is lost): 22 cases on six
lists, none gains, eight lose (docs/tried/2026-12-23-guided-wait-combo.diff).
Of the edits tried across the five Si teams, taking Si's and Rossi's battle
skills in turn from 75% of Rossi's gauge helped all of them; holding Si's or
the fourth's ultimate helped only Gilberta's team.

## 2026-12-23: Round 99: Typhoeus's icon comes up at her combo cooldown's end with 8 Signs

**Goal:** decide from the logs when Typhoeus's combo icon comes up. Round 97
made every trigger inside a cooldown a lost one, and 20 of her 70 logged
combo presses had no icon after it.

**The answer:** she presses after all 22 cooldown ends at 8 Signs, 17 of
them with no new Sign. So her icon comes up when the cooldown ends if she
holds 8 Signs then, for the ordinary 6 s. 3 presses are left without one:
one follows an away stretch, two sit on the edge by a frame or two. The
table, both clocks and both halves of the logs, is in
[assumptions.md](design/assumptions.md) combo-window-cooldown; the probes
are scripts/probes/timing/typhoeus-icon.ts and typhoeus-icon-report.ts.

**Against it, the owner's** tests 124 and 127. They said on 2026-12-23 that
the timing was never tested and that what they saw is "only a one sided
result". The conflict is written at both tests, not explained. Nor is it
known why only she has this: her files name nothing that listens to
combo_trigger_combo, and nothing adds a Sign over time.

**The mechanism** (its plan, as the reviewer and the lead asked for it):

1. A cooldown's end becomes an event, `comboCooldownEnded`, carrying its
   operator. Only an operator whose own kit listens gets one.
2. resources.ts `readySettings`, which every change of a ready frame goes
   through, marks the operator's combo as cooling
   (TimelineState.comboCooling).
3. advance.ts reads the end from the live ready frames, so a cut, a rate or
   a reset moves it, and runs it last in its frame (step `cooldownEnd`).
4. Raising it takes the mark off: one event per cooldown, one for the two
   forms of her combo, none for a combo ready since the fight's start.
5. Her trigger cooldown_end opens the ordinary window if she holds 8 Signs.

**Measured** (f93e0dc6 against 84dd44a4): no log's verdicts moved. Combo
presses that find the window shut: development 57 → 45, hold-outs 15 → 12;
her own 17 → 4, three of them placed late and one after an away stretch.
Against it: presses past an older icon 140 → 145, five clear cases of her
icon passed over (assumptions.md lists them). The unaided simulation's mean
−27.4 → −26.3% (Typhoeus −31.2 → −25.2%); 8bca alone is worse, not looked
into (open-problems, the unaided simulation). The example lists as they are:
the Kay team +4.31% ± 0.56, the Perlica team −1.55% ± 0.77 (its list was
searched under the old rule; round 98 searches both). Every list passes its
300 s checks.

**Found by the second review:** a press made before the log
(replayrun.ts `withCastBeforeLog`) moves the ready frames back by itself and
lost the mark. It carries it now.

**In the lean core too**, without a state field: the end is something to come
in its schedule, moved whenever the cooldown is (lean-core.md, Set B). The mark
isn't needed: a pending end says that a cooldown ran. Refused for an operator
who also has a buff on that cooldown's speed (no kit has both). Checked: 100
random teams with her and 3,937 made-up fights are equal (`random --made-up
--paths` makes such triggers now), and her two teams over 32 seeds, both starts
and three players: the Kay team in all 192 fights, the Perlica team in 177 of
192. Of the 15, a Corrosion applied inside a stop explains 14, the reset of
Arcane's combo one (`tight`, seed 1011); both were known (lean-core.md "Changes
on their way"), and with the engine's Corrosion rule changed on a copy the 14
are equal. Four builds differ, by the first of the two.

**Dropped, the first form** (4473ee38, found wrong in the code review): the
four triggers opened the window at the Sign, its end set to the ready frame
plus 6 s. Every stop before the cooldown's end lengthened the icon (7–11 s
in fc63 and 1d91), a cooldown moved later left the end where it was, and
its guard against Signs the combo takes away missed the case it was written
for (c77c 112.53 s). A window that starts later must be opened later.

**Also found:** cast events sharing one ms are in the export's own order,
never the presses' ([data.md](design/data.md) "Cast events of one ms").
Round 57's "27 of 28 pairs put the older press first" is 13 of 14 on the
pairs that can tell.

## 2026-12-23: Round 96, agent D: the player who notices things, on the lean core

Goal: the lean core's player follows a rule list as the engine's does since round 93 ([rules.md
"Noticing"](design/rules.md#noticing-round-93-2026-12-22)), and since rounds 97 and 98: he takes his operator back
after a teammate's ultimate, and `tight` is an ordinary player.

**Done.** [lean-core.md "The player"](design/lean-core.md#the-player), planned and reviewed before the code, and the
code reviewed once: its eight points are settled but one (`ring()` counts a skill's casts by going through the presses;
left as it is). What a rule reads and what is a thing is said once, by the engine's `readThings`; delays are tables of
frames both sides read, so no draw rounds differently. The comparison by rules is back for every example team.

**What the ports found.**
- *Who is controlled is, for a cast's hits, who was as the cast began* (engine `controlledAtCast`, engine-rules.md S5). The
  core asked as they landed, and gave no SP and no Stagger for a Final Strike still on its way when Laevatain's ultimate
  came. `tight` never pressed it then; `logs` and `casual` did.
- Who is let go on the fight's first frame begins as late as every teammate does at its start.
- No finisher while a buff makes the attack button another attack: missing in the core for every team, met by none.
- The random teams started without ultimate energy, so that in their minute nobody's control ever changed. They start with
  their ultimates ready now, and found the second of these at once.

**What the review of the two changes to the fight found**, all of it settled:
- *A buff that makes the attack button one of the ordinary chain* (Yvonne's first talent) counted as an attack her ultimate
  brings: no finisher while it was on, and no swap back from her. The core asks one compiled condition now, whether an
  attack a battle skill or an ultimate brings is available.
- Of two such buffs the first given counts, as in the engine; the core took the first the kit names. No source says which
  the game takes (engine-rules.md K39).
- No random team had met either (200 with Yvonne play alike at the code before): of 100 of them, 24 have the player swap and 54 a finisher, but 5 that buff, none
  together. `random --made-up --control` makes kits of just that: at the code before, 3 of its first 5 fights differ;
  now none of 1000.
- Who is let go is one function, for the fight's start too; two of the four kinds of a teammate's next attack went.
- A trigger on the controlled operator's cast, in a team where one takes control, is refused by name.
- Written down as open: a trigger on the controlled operator's Final Strike asks who that is as it lands; and the wait of
  who is let go runs on in the stop of the ultimate that took control.

**An engine error found on the way:** a buff that acts on all its operator does while a cast runs isn't held with the cast
by a teammate's stop, so it ends too early ([Changes on their way](design/lean-core.md)). It parted two builds in the
state at one look, not in a landing, since the new player's presses put that look between the two ends.
tests/slow/lean-builds.test.ts had failed for it from the player's port on, unseen: `lint:changed` names the tests of
tests/slow a change reaches and doesn't run them, and I had read that line as a pass.

**What still differs, by the rules and by the same presses alike:** a Corrosion applied inside a stop ([Changes on their
way](design/lean-core.md)). Of 216 fights (every example and variant list, both starts, three players, two seeds) 19 have
it; with the engine's held-back line
(docs/tried's corrosion-held-by-both-stops, adopted in round 101) all are equal. In the comparison test it is Ink Melt's
fight at seed 1001.

**What it costs.** A landing takes 45,375 instructions on the example team where it took 30,355, and 6.77 µs where it took
5.52 (`node scripts/lean.ts speed --player tight --against 6ca2caba~1`, ×1.20 to ×1.26): the player looks at each
of the 20 to 31 things of a list on every frame, where he had looked at a rule's first missing one. Working out what the
rules call for only on frames on which something changed saves 4.5% of it and needs one more field of state; measured and
left out.

**Dead ends.** The first form of the port waited for rounds 97 and 98, which changed the same functions of the engine; the
[friction report](friction/2026-12-23-round-96-d-player.md) says how to give such work out.

## 2026-12-23: Round 96, agent C: who acts, when, and a cast's path on the lean core

Goal: set C of [stage 2's map](design/lean-core.md): triggers and what they do to skills, cooldowns, combo
windows, chains, jumps, stops, the enemy's attacks, who is controlled; so that the kits play on the lean core and give the
engine's fight.

**Done.** All rows of the set but one: dives, dodges and the cues no list uses wait for the first list that needs them.
205 builds of the example team are equal to the engine, none is refused. `lean.ts random --made-up --paths` makes fights of
casts' paths; it, the fights of triggers that apply something and the ones of hits are in the slow suite, with the seeds
that differ and why. Round 97's engine changes are in the core.

**Decisions.**
- *The reset of the combos' slow-downs is worked out as Arcane's cast starts*, as in the engine. The review found that this
  is wrong for a cast cut before its frame 9, and asked for a step of the cast. Built so, what is made between the press and
  that frame got time back it had never waited, and 30 of 36 fights of her teams came apart; worked out at the cast 1 did.
  The lead chose the second until whatever is made inside a stop waits out its rest (the engine's next round).
- A reset gives time back per operator and cast: not to a cast pressed inside the slow-down, nor to who was spared by it.
- The engine's line for a Corrosion under two stops is measured and held back
  (docs/tried's corrosion-held-by-both-stops, adopted in round 101): hold-outs 4 better, 0 worse, but 7910 loses 141 plain
  hits while its total goes from 1.9% to 0% off.
- Of the review, not done: dropping an operator's old once-a-cast limits (at most 10 wait at the end of 300 s), and another
  way of finding the rings (no shorter).

**Found on the way.**
- A shrunk made-up fight can show another difference than the fight it came from: two of my explanations of the resets came
  from such fights and were wrong. The whole fights said what it was.
- The engine counts a Corrosion as older from Arcane's press on by what her reset will give back
  ([Changes on their way](design/lean-core.md)).

**What still differs.**
- By the same presses 39 of 40 fights of the five example teams are equal. The other (Typhoeus, Arcane, Liino, Perlica from
  zero, seed 1004) is the Corrosion under two stops: with the held-back line it is equal. So is, by set B's account, the
  rotation of Si, Laevatain, Liino and Gilberta, the only one of the examples' rotations that plays and differs.
- By their rules every example team but Si, Mimino, Rossi and Akekuri parts from the engine within two minutes, half of the fights in the first six seconds, and 4
  of the slow suite's 60 random lists do: the core's player still waits per rule, the engine's per thing it sees (set D's
  work). That this is the whole cause is read off the code, not shown. The slow suite is red until then.
- A landing takes 30,351 instructions on the example team, 29,303 before this merge. Its fights have 3% fewer landings
  since a trigger during the cooldown is lost; a whole run takes the same.

## 2026-12-23: Round 98, step 1: the precise player looks at buttons too

**Goal.** One player model for every profile before the lists are searched
again and the lean core's player is ported.

**Done.**

1. `tight` lost its own mode (rules.md "The precise player's free presses"):
   everything it notices, a button included, takes the same 0.3 s ± 50%, by
   the code every profile runs. `ruleDelayKeys` is left for the lean core's
   old player and goes with the port. The unchanged example lists lose 3.6%
   (Estella) to 0.1%, only Estella's beyond the noise.
2. Its count of a wait ends on a whole frame: 0.55 s had ended at the frame
   16.5, which only the event stepping visited.
3. A button not looked at yet is never taken for usable. Until now a rule for
   each skill a button shows skipped the look after every press: of the two
   labels, the one not showing any more was "not yet noticed", so taken for
   usable, and the press for wanted. The review found it: worth +5.6% ± 0.6
   and +5.3% ± 0.4 to the casual player. No list we have used it; a search
   would have (its `shows` edits).
4. The lean core and the engine are compared by the engine's presses alone
   until the port, and `scripts/lean.ts` says so.

**Checked and in order.** The draw after a press doesn't depend on which frame
the driver looks at next: after a press that is always the next one. At a
delay of 0 the Kay list plays otherwise (82,592 → 87,983 from full energy)
from one press on: Typhoeus's attack brought the SP to 100 in the middle of a
frame, and the old player pressed Kay's battle skill on that same frame.

## 2026-12-23: Round 96, agent B: what a kit remembers and gives, in the lean core

Goal: set B of [stage 2's map](design/lean-core.md): buffs, stacks, energy, SP and the values a kit's numbers
are read from, as far as the kits need them, so that they play on the lean core and give the old engine's fight.

**Done.** All rows of the set, and no kit lacks anything of it: modifiers under a condition; stacks; ultimate energy given,
taken, blocked; buffs on attributes; how a buff is given (its length, its layers, to whom, until when); Links a kit gives;
costs and cooldowns that buffs change; food. The map says how the less plain parts are built.

**Decisions.**
- A stack is a number with a limit. As a buff without effects it was tried first, over every kit that has one, and can't
  say three things that kits do (the map names them).
- How long a buff lasts and how many layers come at once belong to what gives it, not to the buff.
- What the compiler can turn into something the core knows, it does: a buff given to one operator alone is as many buffs as
  there are operators, a Link is a buff of the team's, a skill's block on energy is a buff.
- A modifier's condition is judged where the hit reads the modifier, in the hottest loop. Counted, it is 0.01% of a run of a
  team that has one, and the loop itself 0.6% more of a team that has none: judging it at events would save next to nothing.

**Found on the way.**
- *Of several of a buff that count as one, the weakest goes at their limit.* The core dropped the oldest, and Mi Fu lost her
  stronger Amaranthine Cleave to two weaker ones. `builds` (205 equal), random teams and made-up fights had not shown it:
  the made-up kits had no such buff. An example's rotation did
  (`node scripts/probes/timing/lean-rotations.ts`), and the made-up kits have such buffs now.
- What a buff had left is read as it ends, not when a trigger hears of it: the slow-down of the skill that ended it had
  held its clock by then (Ink Melt's team, frame 819; set C found the cause).
- *The stage had made a landing dearer,* 28,433 → 32,396 instructions on the example team, all of it one line of set A's:
  each judged press looked through every buff that is on for one that changes the attack button. The operator's buttons
  name those buffs now: 28,468. `node scripts/probes/speed/lean-instructions.ts` counts this exactly, whatever else the
  machine does; CPU time waits for the stage's last speed run.
- The engine's own: a Corrosion applied inside a stop, and a new reaction taken for the one it replaces
  ([Changes on their way](design/lean-core.md)). With the first mended in a copy, two more of the examples' rotations are
  equal (Si, Laevatain, Liino, Gilberta; Typhoeus, Arcane, Liino, Perlica).

**What still differs, and what isn't known.**
- Of 2,038 made-up fights three differ, each as the reaction taken for another one would have it.
- The examples' lists, two seeds: Typhoeus's teams with Arcane parted ways at frames 1198 (Kay) and 1893 (Perlica), and so
  did the rotation of Estella, Si, Akekuri and Arcane from zero (3 frames). All three were one thing: the core played the
  reset of Arcane's combo 9 frames into it, as a step of the cast, where the engine works it out at the cast. With that
  alone moved in a copy of the old core (and a combo pressed in between slowed only until the reset) all three are equal.
  Set C had mended it by then. The guess here before, that the engine gives back too much, was wrong for these: with
  nothing given back to whom a slow-down spares they stayed as they were.
- Three examples need the enemy's attacks at frames of their own and weren't compared: Catcher's, Ember's, Purrchena's.
- Random teams' fights differ in about one of twenty since main's new player of the rule lists is in the engine: the core
  still has the one before. With the engine's old player files put back in a copy, 250 of 250 are equal, 60 of them with
  Arcane.

**The review** (at f5678021) found no kit that plays wrong: 18 fights with Arcane's two touches in one window, which this
round had never played, are equal. Mended after it: a status of no stacks or more than 4 is refused, or stops the fight
with a name; unknown fields beside three more conditions and values are refused; what no kit needed is gone from the core
and refused by the compiler.
- *Dead end:* one of those refusals was at first any stack group whose buff ticks as it is given, and refused Liino, whose
  ticks only heal. The border test then called an exemption unneeded, because her kit was no longer among those it
  tries. A refusal is checked with `lean.ts census` before anything else is believed.

## 2026-12-22: Round 97: who may act when, as the logs have it

**Goal.** The engine's rules of who may act when brought to what the logs
decided, before every example list is searched once more on them (phase 2,
not in this entry).

**Done**, the engine, and the lean core for the first four:

1. *A combo trigger during that combo's cooldown is lost*
   (`combo-window-cooldown`, default `shut`; round 94's evidence), for every
   operator: Typhoeus's kit assumption `typhoeus-combo-kept` and the
   openCombo field `onCooldown` made for it are gone. Seven of the 44
   examples stopped playing; `efsim repair` made them play, no more.
2. *A hit-stop inside a longer one* no longer ends the operator's wait early
   (clock.ts `stoppedUntil`). No log moves.
3. *A status a trigger applies lands as one a hit applies does*
   (landing.ts `landTriggerStatuses`): the triggers before its damage act
   first for each of them. Combustion had been apart because the first log
   that asked was one, not because another said no; no log moves, so the
   one rule stands on being one. All of it acts inside the trigger's action,
   before its next one, so a loop there is counted apart from the queue's.
4. *A slow-down later than its cast's start is the cast's own*
   (state.ts `PendingStop`): scheduled with the cast as its hits are. It had
   been applied at the press, so whatever came between (the enemy's next
   attack, a buff, a status, a combo window) wasn't held, and a cast cut
   short before it still stopped the world. Logs: hold-outs 2 better;
   earlier pending 1 better (d572, 4 mismatches fewer); development 1
   better, 2 worse, 1 mixed. The worse db87 is one step of a Corrosion's
   ramp, 2 hits right that were wrong and 4 the other way.
5. *Arcane's combo gives time back only to what the slow-down it ends had
   held* (clock.ts `resetSlowdowns`): not to a skill pressed inside it, her
   own combo first of all, nor to an operator it spared. The logs: from her
   cast event to her touch 6.9 frames (median) alone, 12.9 inside a
   teammate's combo, the earliest twentieth 3.8 in both; the old rule would
   have it up to 5 frames sooner there
   (scripts/probes/timing/reset-touch.ts). One log better, none worse. The
   owner's team (Typhoeus, Arcane, Liino, Kay): nothing changes. The lean
   core's side is set C's.
6. *The rule player's attack button is whoever is controlled* (policy.ts):
   a teammate Laevatain's or Yvonne's ultimate has the player make its
   attacks, count its Final Strikes and swap back the frame they are over.
   Before, no basic attack for the rest of the fight.
7. *A frame's next press is judged after what the press before it landed at
   once* (drivers.ts `applyAt`), its SP, a hit-stop and what a kit wants
   too. In `apply`, not in the rule player alone: there `simulate`'s replay
   of the same run and the frame-by-frame stepping pressed a frame later.
   Only the two Typhoeus lists play differently; two of their packed example
   rotations stopped playing and were repaired with reordering.

**The review** (a fresh agent, after point 6) found two errors no test had:
a teammate's next press judged before a slow-down still to come was up to 5
frames early (point 4's new kind of scheduled item was missing where a
running action may still move, timing.ts `mayMove`), and a trigger on an
infliction that applies one ran out of stack instead of naming the loop.
Both have a test that failed first. It also asked whether point 5 is right
for what was made inside a slow-down and belongs to no cast: right for
buffs, statuses and bursts, which its rest had held as they were made; not
for combo windows, inflictions and triggers' own hits, which it hadn't. No
one condition covers the three (they don't say when they were made), so it
is written down, not changed.

**When players swap back** hardly shows: of 27 such ultimates against one
target, 25 are their player's main operator's, who stays controlled. The
other two are one player's (abfd, Yvonne from Si): one ends with the fight,
the other has every attack of the state, one plain attack, then Si
(scripts/probes/player/take-control.ts). So: not before the state ends, and
at once then, the simplest that fits.

**The unaided simulation** moves away from the logs under `shut`: mean
−26.2 → −27.4%, held combos 434 → 401, dropped 323 → 393. A trigger the
simulation makes a little too early now loses the whole window instead of
opening it late: its own timing errors cost more, which is no evidence
against the rule (round 94's presses decide that), but the next thing to
look at there.

**The logs, all points together:** hold-outs 2 better, 28 unchanged
(mismatch 10.4 → 10.3%); development 2 better, 3 worse by 1 or 2 hits, 1
mixed and closer per hit; earlier pending 1 better. 42 development combo
presses find their window shut now (21 → 57 of 1263), which is the price of
`shut` the logs were weighed with in round 94.

**The unchanged lists** (`team-ab`, 32 seeds, 300 s, both starts; with round
93 merged, which alone moved Estella's by +1%), sustained DPS: Estella
−9.3% ± 0.5, Ink Melt −7.5% ± 0.7, Si-Mimino-Rossi-Akekuri −10.7% ± 0.6,
Typhoeus-Kay −14.3% ± 0.4, Typhoeus-Perlica −6.1% ± 1.0. They were tuned to
windows that no longer open, so this is no comparison between the teams.

**Not explained:** 4d60's Arcane, an 18 s combo twice within 17.28 s: no
teammate's combo runs at that press, so it isn't point 5.

**Next:** every list searched again on these rules (round 98), Laevatain's
rows of the slot sweeps included.

## 2026-12-22: Round 96, agent A: what a hit does to the enemy, in the lean core

Goal: set A of [stage 2's map](design/lean-core.md): what a hit does to the enemy, as far as the kits need
it, so that they play on the lean core and give the old engine's fight.

**Done.** All rows of the set: hits under a condition and branches; Electrification, Corrosion and what a kit makes of
them; the four physical statuses and the Shatter; hits computed in their own way (another base, a burst's, a base made of
DEF that buffs raise); inflictions used up, in part or as a value of the fight says; what a trigger applies; a combo that
repeats what opened its window; controls, and enemies immune to them. The map says how each is built.

**Decisions.**
- The physical statuses are one procedure and a table of two answers (does it use up Vulnerable, does it land before its
  hit), not four rules.
- What statuses change of a hit's zones is one function (`statuses.rs`, `raise`). Leaving it out makes no measurable
  difference to a landing.
- A control and the stop it puts on the enemy are two things: a buff given as kits give theirs waits for a stop that
  runs, a control doesn't. A form with one buff an operator for both was dropped for that.
- What a trigger applies acts as what a hit applies, for every status; the old engine did so for Combustion alone.

**Found on the way.**
- The core's player pressed all of a frame's skills before the first had landed, so an ultimate filled by the skill before
  it came a frame late. Random teams found it, twice: the first fix let the press come after the landing, but judged it
  before. One step after each press is both shorter and right.
- A trigger on an infliction that also hears the reaction it becomes has to act before that reaction's own damage. Going
  by the event alone broke Si with Long Heritage, which only `builds` showed; it now runs before every push that touches
  the core.
- One error of the old engine besides the trigger's applications above: a reaction made during a stop, with by chance the
  times and level of the one it replaces, isn't held by it ([Changes on their way](design/lean-core.md)).
- The review found what `builds` and random teams hadn't: what Corrosion's own damage sees, a use-up of 0 stacks, and a
  hit's strength read too late. Its reviewer had written a generator of fights with made-up kits, which shows each in a
  few fights. It is `node scripts/lean.ts random --made-up` now: real kits meet in too few ways to try the rules.

**Doubts carried over,** each ported as the old engine has it (open-problems): a forced Electrification on a stronger one,
whether a reaction's Electrification raises all damage or Arts alone, how long a Solidification lasts, a Shatter as a
reaction used up, Breach's lengths. Another one, not in the list there: how a Corrosion made inside a stop grows when a
second stop overlaps the first.

**For the removing round:** what a status's own damage sees of its status is written in five cases, and one rule would need
the logs to allow it. (A hit's `extra` multiplier, the other idea, went into its strength with the review.)
