# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 442 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-23: Round 103: the first command on the lean core, efsim rules

Goal: stage 3 of the lean core's migration. Its plan
([lean-core-stage3.md](design/lean-core-stage3.md)), reviewed before any
code, and its first step: `efsim rules`' report and tables play on the core.

**Done.**

- What a report asks of a list's fights comes from the core
  (packages/lean `RuleFight`): each run's sums, the presses with their rules,
  the damage by minute and its spread by crits, and which presses cut an
  ultimate's buff short.
- `efsim rules` compiles all it will play first (cli ruleruns.ts
  `listPlayer`). If the core refuses any of it, all of it plays on the old
  engine, unchecked, and the first line and the `--json` record say so.
- team-ab puts a variant and the plain run into one table and doesn't compare
  two sides that played on different engines.
- `rules --search` is gone: `--guided` finds what it couldn't.

**Numbers.** One list's report takes 1.9 s where it took 10 (0.9 of it is
loading the code); 32 seeds of it 2.6 s. Every number a report has of a fight
is the old engine's in all 208 compared (the example teams and their variants,
both starts, 8 seeds), since round 101 made the two engines agree on a
Corrosion that two overlapping stops hold; before it, in 186.

**Seen on the way.** The list of examples/variants/typhoeus-arcane-int fails
the example checks on both engines: in 10 of 16 fights Arcane's battle skill
or combo cuts her ultimate's buff `int_amp_ult2`. The variants' lists are held
to those checks now, with this one as the known failure.

**Decisions.**

- One engine for everything in a report, never two numbers from two engines
  beside each other. The searches will refuse what the core refuses instead of
  falling back: on the old engine they couldn't check their lists once the old
  checks are deleted.
- The check for a cut ultimate leaves out a later press that can't start on
  its frame. The old one makes it as soon as it can, up to seconds later, and
  looks only then. It leaves out the operator's own next battle skill and
  combo too, which would have ended the buff as well (the review). On the
  example teams' lists without their guards (52 fights) the old check names
  114 cuts, the core's 134.
- No loading of commands one by one: it would save 0.09 of 0.67 s.

**The code review** found the numbers and the choice of engine right, and the
cut check hardly tested: five ways to break it passed every test. Each fails
one now. It also found an old error: `rules --compare --first-seed n` played
the first list from seed n and the other from 1, since `--first-seed` came
(1de265e3, 2026-11-16), so a list against itself gained +3.12% ± 2.55; the
fresh seeds' line and the tables of several lists were right. `--assumptions`
had the same. No command quoted in the docs has both options.

**Dead ends.** The cut check first replayed whole fights; it needs only the
presses until the buff's end. A reference rotation that hands control to
another operator was first read as the player taking control back; it is
refused now, and the report goes without that line.

**A mistake.** I had written into rules.md that the old check misses "a third
more" of the cuts, without a count behind it; the count said one in eight.
Its correction said that no list with its guards has a cut, from two seeds a
start; eight a start found those of the INT variant.

**Next.** Step 2 of the plan: whatever only asks for a list's DPS.

## 2026-12-23: Round 98's end: Si stays controlled, the fourth slot's casual table again

**Goal.** The owner's open question, who to control in the Si team; then a
rule less in the casual lists.

**Done** (± paired, both starts, 48 seeds; docs/teams/si-mimino-rossi-akekuri.md
"Who to control"):

- The same list under Akekuri against under Si: with Mimino −2.2% ± 1.1 casual,
  −9.7% ± 0.6 precise; with Gilberta −6.9% ± 1.0 and −8.0% ± 0.4. Two casual
  searches under Akekuri kept nothing. Played precisely she had no search of
  her own.
- Akekuri's battle skill leaves the casual lists of Mimino, Pogranichnik and
  Perlica; Gilberta's and Arcane's lose by it and keep it. The casual slot
  table on fresh seeds: Gilberta +18.3% ± 1.2, Pogranichnik +7.2% ± 1.1,
  Perlica +6.7% ± 1.1, Arcane +1.2% ± 1.1 over Mimino (58,717).

**Problems.** The list without that rule showed +3.2% ± 1.0 where it was first
noticed, on 48 seeds that had chosen nothing, and +0.3% ± 1.0 on 48 others.
Picking it out of a table for its number was itself a choice; it is kept for
being plainer. The owner's casual list is worth +1.9% ± 1.2 over round 88's on
the last seeds, +3.1% ± 1.1 (with the rule) on the first.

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

**In the example teams** next to nothing: Ink Melt and Typhoeus with Perlica
+0.00% ± 0.00 over 32 seeds and both starts; the other three teams' fights at
one seed are the same. Of the hand-made timelines one moves, Si, Laevatain,
Liino and Gilberta's: 2,499,634 → 2,492,527 (−0.28%). The lean core and the engine agree in all 192 fights of
the Perlica team (32 seeds, both starts, three players) and on Ink Melt's, which
had parted at seed 1001. Round 99 had 177 of 192 with that team's list of then;
its one fight parted by Arcane's reset doesn't come up with today's.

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
