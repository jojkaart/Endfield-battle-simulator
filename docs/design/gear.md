# Gear from the logs

Part of the [design](../design.md): Choosing gear from the loadouts seen in the logs.

`efsim gear <scenario.json>` (packages/cli/src/gear.ts, 2026-11-15; the
owner: different teams do best with different gear, so try every common
setup). Until a real gear search exists, it picks each operator's gear
from loadouts players actually run:

- **Candidates** per operator: the scenario's own loadout; the distinct
  loadouts (four piece IDs as logged) in the log fixtures (fixtures/,
  pending/, multi-target/; hold-out logs live in fixtures/holdout/ and
  are never read: they're only measured), seen at least `--min-count` times (default 2), at most
  `--top` (default 6), ordered by how many of the scenario's teammates
  the log also has (the whole team first), then by count; and loadouts
  from `--candidates file` (`{"candidates": [{operator, gear, source}]}`:
  guide sites, screened logs not imported), each citing its source. One
  loadout from several places is one candidate with every source.
- **Score**: the scenario's rotation replayed with only that operator's
  gear swapped (pieces at full artifice; the scenario's own loadout as
  it is). Where steps of the rotation can't be played with it (a
  finisher whose Stagger now comes later, a combo whose window didn't
  open, an ultimate whose energy now comes later: EngineError), the
  **repaired replay** (2026-11-15): the rotation played in order from the
  state the kept steps left, each step that fails started at the first
  of 0.33–2 s later that works, else kept waiting and tried before each
  later step (an ultimate's energy may come from them), else up to 15 s
  after the last step, else dropped; if at most `--repairs` (default 20)
  steps fail, it's scored against the current loadout's replay: a lower
  bound for the candidate, which plays a rotation made for other gear
  late; taking it takes that rotation. Why (the owner's team): its
  rotation hinges on Stagger and energy timing, so almost every other
  Akekuri, Si or Estella loadout moved Estella's finisher past the
  Stagger or Si's second ultimate past its energy, and the narrow
  searches, 20–30% under the beam-48 skeletons rotation, decided the
  whole ascent: a +0.1% searched "gain" for Akekuri swapped the rotation
  and every later score was on the weak one (−17% overall). With repairs
  the ascent stays on the owner's rotation. A moved or dropped step can
  make later ones fail too (Si without her Ultimate Gain gloves: 2 steps
  later, 5 dropped), so a repaired score can be far below what a rotation
  made for that gear gets. With more failing steps, a
  narrow search (`--search-beam`, default 12, no macros) gives its score instead,
  compared with the current loadout's own narrow search, never with a
  replay (a first version compared them directly: a beam-6 search's
  rotation beat the beam-12 one it was compared with, and a loadout won
  for the search's sake). Narrow searches are noisy (two beam-6 searches of
  one team differed by 50% from zero energy), so a searched winner wants
  a proper search of its own before it's trusted; taking a searched loadout takes its search's
  rotation too. A replayed score favours the gear the rotation was
  searched with, so a candidate's total is a lower bound for it.
- **Coordinate ascent**: each pass takes every varied operator's best
  candidate with the others fixed (ties keep the current one), until a
  pass changes nothing (`--passes`, default 4). `--keep <operator>` holds
  one fixed (the owner's Arcane); for an operator whose mode two
  attributes decide (Arcane's Intellect / Will), the kept operator's
  candidates are listed with the pair, to see which would change the mode.
- **Output**: a table per operator (each candidate, sources, logs by
  teammates, team total, against the chosen one); `--out` writes the
  scenario with the chosen gear and the rotation (repaired or searched
  where a chosen loadout took one). A full search with the chosen gear
  comes after (it may find a better rotation for it; on the owner's team
  and Ink Melt, 2026-11-15, the searches with the new gear found less
  than the old rotation replayed with it: the search is chaotic, a small
  change in the team sends the beam elsewhere, so keep the better of the
  two).

## Candidates per slot from the whole game (round 71)

`efsim gear --rules` (packages/cli/src/gearrules.ts; docs/design/rules.md
"Diagnosis, marginal values, gear on rules") proposes each operator's
candidates from the game's T4 pieces, not only the logs' loadouts:

- **Per slot** (armour, gloves, two kit slots; a kit piece may repeat):
  every T4 piece scored by its lines' worth to the team on this operator,
  each line linear in its size against the diagnosis' marginal value of
  that stat (`pieceWorth`); the report lists each slot's best three
  (`slotPicks`; a piece is played only inside a loadout below).
- **Sets**: each set with T4 pieces gets its best three-or-four-piece
  build by the lines (`setProposals`), all screened by play against the
  scenario's loadout on the screen's seeds (2). The played gain is split
  into the wearer's own damage and the teammates' (each over the team's
  whole-fight damage, `SetScreen`), so a set that buffs the team (Type 50
  Yinglung, Eternal Xiranite) shows on the teammates' side, and the set
  effect's estimate is the played gain less what the lines predict. The
  best two builds per operator go on to the ascent.
- **Swaps**: one piece for another of its part that keeps every active
  set, ranked by the lines' predicted worth (the best four a pass).
- **The logs' loadouts** and a candidates file's (`gearCandidates`).

Every candidate is then played (full artifice, both starts' veto, a change
kept only beyond twice its standard error, the chosen gear checked on
fresh seeds), under the chosen player profile (`--player`).

## The gear loop (round 71)

`efsim gear-loop <scenario> <rules.json>` (packages/cli/src/gearloop.ts;
the owner, 2026-12-19: "iteratively optimizes the gear, does another
rotation search with the new gear and repeats until it settles on either
a clearly best set or a stable set of best gear", played as a casual
player would): under one player profile (default `casual`,
docs/design/rules.md "The player model"), each round

1. the gear on the current list (`gearOnRules`, above: 6 seeds, 2 passes,
   the zero-energy start's veto);
2. the list re-searched with that gear (`guidedSearch`: 3 rounds, 16
   candidates, 24 confirm seeds; kept only when confirmed on 32 seeds
   from 2001, both starts' mean);

until a round changes neither (`settled`), comes back to an earlier
round's gear and list (`cycle`), or the round limit (3). Then, on seeds
from 3001 that no choice was made on, both starts' mean per seed: the
final setup against the start (the scenario's gear and the given list),
and each operator's runner-ups of the last ascent (those not worse beyond
their noise there, two each) against the chosen loadout: a runner-up
within twice its standard error is **tied**, and the report says one
clear best, the set of tied loadouts, or which of them did better (then the ascent needs more `--seeds`). It
takes a searched list only where `rules --guided --out` would: confirmed,
and failing the example checks no more often. It also prints the last round's
shortlists, the final list against the given one, and the cues the list
reads that the profile's player watches badly (a corner bar, a timer).
`--out` writes the final list, `--gear-out` the scenario with the chosen
gear, both refused inside examples/ (advice, never an example).

Cost: each round is a gear ascent (about 1,000–1,500 runs) and a guided
search (about 1,500), the end 32 seeds × 2 starts per setup. The runs
play on the lean core in one thread; the list search's rollouts and its
analysis still take the old engine and its workers, so run it under `node
scripts/with-lock.ts --workers <n>` in background mode. Measured (round
105, 3 workers, a machine others used too): two rounds for
Si–Mimino–Rossi–Endministrator, 4,456 runs, in 4 and in 6 min (three
rounds took 19 min on the old engine). A smoke run (`--duration 40
--seeds 2 --passes 1 --guided-rounds 1 --candidates 4 --confirm-seeds 4
--verify-seeds 4 --final-seeds 4 --rounds 2 --workers 1`) takes 1 min.

**First results** (player `casual`; the teams' pages): the Kay team kept
the round-61 gear advice (Typhoeus's second Deep Rampart Comms and Rift
Trekker HVY Gauntlets, Kay's Bonekrusha Wristband) and gained a rule
(Arcane's battle skill at 200 SP, spending what a slow player lets sit
at the cap): +12.90% ± 1.01 together; the Si team (then with the
Endministrator) changed three
operators' placeholder gear, the list unchanged: +12.36% ± 1.34, five
runner-up loadouts tied ([si-mimino-rossi-endmin.md](../teams/si-mimino-rossi-endmin.md),
[typhoeus-arcane-liino-kay.md](../teams/typhoeus-arcane-liino-kay.md)).

**The set screen's "effect"** column (played gain less the lines'
prediction) reads large and negative for most sets: the lines'
prediction sums each piece's marginal value, which overstates several
steps of the same stat (diminishing returns, a capped crit rate), so the
column ranks sets against each other better than it measures a set's
own effect; the played gain is what the ascent uses.

## A gear search that plays less (round 108, planned)

The owner, 2026-12-23: the search feels like brute force; and "there's two
types of gear switches. Some of them have no effect on the rotation while
others do. The ones that don't should be much cheaper to estimate and not
require even a full re-simulation of the battle."

**The short answer.** He is right about the switches, and it holds for
more than whole switches: *every* loadout has a part that only changes
damage, which half a fight tells almost without noise, and a part that
moves the ultimates, which its lines of Ultimate Gain Efficiency mostly
tell, and one small curve per operator holds that for all its loadouts.
This finds gear as good as 16 seeds of every loadout do with a quarter of
the fights, and as 6 seeds do with half. **But it doesn't make the loop
short**: four fifths of the loop's time is the list search on the old
engine, so that has its own step, and it is the first.

### What was measured

Two teams to design on (the owner's with Gilberta, casual; with Mimino,
0.3 s), then teams the scheme wasn't made on, with round 104's proposals
(~185 loadouts a team, both starts, 64 seeds each).

**Where a loop's time goes** (`gear/loop-phases.ts`, main 93b22be5,
Gilberta casual, 2 rounds, 3,254 runs, 346 s of CPU; the machine was
busy, so only the shares count):

| Phase | Share of the CPU |
| --- | --- |
| List search: rollouts (old engine) | 66% |
| List search and diagnosis: a list's analysis (old engine) | 17% |
| Marginal values 6%, set screen 2%, ascent 3% | 11% |
| The list search's candidates 3%, the ends 2% | 5% |

Round 104 at 6f0c882c plays five times the fights in the third row (its
review is cutting them). In its 13 list searches with rollouts, 5 kept an
edit in the rollouts' round, for +0.8 to +5.2%: they can't just go.

**What a switch changes** (`gear/what-gear-changes.ts`, two compiled
models compared part by part, four teams):

| | Only where the damage classes start | Also buffs and triggers | Energy, SP, cooldowns, Stagger |
| --- | --- | --- | --- |
| Set builds, Gilberta, Mimino and Kay teams (40 or 41 an operator) | 0–1 | 0–5 | the rest: 476 of 486 |
| Set builds, Ink Melt | 1 each | 4–10 | 122 of 160 |
| Single swaps, Gilberta or Mimino team | 11 of 48 | none | 37 |
| Single swaps, Kay team | 18 of 42 | 3 | 21 |
| Single swaps, Ink Melt | 45 of 45 | none | none |

So whole switches of the first type are rare among sets, because nearly
every set build has another amount of efficiency, and among swaps it
depends on what the operator wears. (Of the 646 set builds 161 press just
as the present gear does on 2 seeds, most of them with other efficiency:
the operator's ultimates come soon enough either way.)

**The same presses in other gear.** The lean core already plays given
presses at given frames (`by: { presses }`), so a fight of the present
gear can be made again in another loadout: the panel, the set's
triggered buffs, rolled crits, Si's recorded burst and a Combustion's kept
ATK all come out by the core's own rules, and the player's random delays
are out of it. Wherever the split says a switch moves nothing, and in every
other loadout that happened to press the same, this gave the played
fight's damage to the last bit.

- It costs 4.7 ms against 9–12 for a played fight (no player to run).
- 4 seeds of it have an error of 0.3 to 0.4 points, where 4 played seeds
  have 1.5 to 2.3 and 16 have 0.7 to 1.4. What a player's delays do to a
  paired gain can't be taken out otherwise: drawing them by the press's number
  instead of its frame, so that one shift doesn't deal all later ones anew,
  left 1.56, 1.26 and 1.13 points of 1.93, 1.19 and 1.28 (three teams, 16
  seeds) and moved the casual team's DPS by 7%. Dropped.

**The efficiency.** There are no few distinct levels to try: of the 21
amounts from −4 to +6 lines, for most operators 12 to 21 play different
fights (Typhoeus 7, Ardelia 2). But what it is worth is a smooth curve, and
not a straight line, as marginal values take it: Rossi, precisely played,
−59% at 4 lines less and +12% at 5 more; Gilberta, casually, −10%, and level
from 1.5 more. Five points of it (−4, −2, +2, +4, +6), read on straight
lines between them, say as much as twenty. They miss a cliff where an
operator gets no ultimate at all (Typhoeus −47% at −4, −5% at −3.5): gear
nobody would pick. The curve is also the answer to how much efficiency each
operator wants, which the report can print.

**The prediction**: (the same presses' damage) × (the curve at the
loadout's lines).

| Off by, in points, after the shift they all share (rank correlation) | Gilberta | Mimino | Kay | Ink Melt |
| --- | --- | --- | --- | --- |
| The stat lines, linear | 6.6 (0.48) | 4.2 (0.44) | 5.0 (0.46) | 1.7 (0.84) |
| 2 seeds played | 3.6 (0.67) | 1.7 (0.87) | 1.3 (0.91) | 1.7 (0.74) |
| 16 seeds played | 1.2 (0.88) | 0.8 (0.97) | 0.6 (0.96) | 0.8 (0.85) |
| 1 seed's presses alone | 3.0 (0.69) | 1.8 (0.79) | 1.4 (0.79) | 1.0 (0.90) |
| **1 seed's presses × the curve** (5 points, 16 seeds) | 1.5 (0.94) | 1.2 (0.89) | 1.1 (0.95) | 0.7 (0.89) |

(Judged on 48 other seeds, whose own error is 0.5 to 0.8.)

What it leaves is mostly sets whose own effect moves time (Swordmancer's
Stagger, Qingbo, Frontiers' cooldowns: played up to 5 points better than
said), so eight finalists are played, not one.

Whole ways to one operator's gear, from the same fights (200 splits of the
64 seeds: some say the finalists, 16 more pick one, the rest judge; how
far the pick falls short of the best there is, in points, mean of the
team's operators; a fight of presses alone counts as half):

| | Fights | Gilberta | Mimino | Kay | Ink Melt | Mean |
| --- | --- | --- | --- | --- | --- | --- |
| The stat lines' best 4 | 510 | 2.35 | 2.76 | 2.00 | 0.20 | 1.83 |
| All on 2 seeds, the best 4 | 1,220 | 0.67 | 0.35 | 0.28 | 0.38 | 0.42 |
| All on 2 seeds, the best 8 | 1,730 | 0.54 | 0.24 | 0.21 | 0.32 | 0.33 |
| All on 6 seeds, the best 4 | 2,630 | 0.50 | 0.11 | 0.18 | 0.26 | 0.26 |
| All on 16 seeds, the best 4 | 6,170 | 0.54 | 0.08 | 0.20 | 0.25 | 0.27 |
| 1 seed's presses × the curve on 4 seeds, the best 4 | 850 | 0.82 | 0.12 | 0.20 | 0.22 | 0.34 |
| **The same, the best 8** | **1,360** | 0.51 | 0.12 | 0.22 | 0.21 | **0.27** |

(Kay and Ink Melt are the teams the scheme wasn't made on. Both starts
count in every row.) The plain rival is the second or the third row: no
new idea, just fewer seeds before the finalists. It costs a quarter more
than the scheme and picks a little worse; what it doesn't give is below.

### The scheme

One pass over an operator, on the present list and both starts (which
differ in one field of the compiled model, so one compile serves both):

1. **The fights once**: the present gear on 16 seeds; their presses kept.
2. **The curve**: five amounts of efficiency × 4 seeds. Kept while the list
   is the same: it only ranks, so another operator's new gear doesn't
   make it anew.
3. **Every loadout by the presses of 1 seed × the curve.** Lines are
   valued the same way (a damage line by the presses with it, efficiency by
   the curve), which is what `setProposals` picks each set's pieces by.
4. **The best eight played**, 16 seeds, then round 104's doubling between
   those left and its confirmation on fresh seeds, unchanged. A finalist
   the split calls damage-only and whose rival is too needs no fight: the
   presses are its fight.

What this gives over the plain rival is step 3: the marginal values go (73
steps, some 370 fights and their noise, and the analysis on the old engine
they come with), a damage line's worth is exact, and one loadout more
costs 13 ms.

The split is `movesTime(a, b)`: two compiled models that differ outside
`classes[].start` and `againstStaggered`, or in the crit rate of an
operator with a rolled crit. No list of stats or sets is kept by hand. It
only saves fights in 4; if it were wrong the scheme would still be right in
3, and the test below fails.

**The list search is the time**, so beside it: the rollouts on the lean
core. That is the first part of stage 4 of its migration, taken before the
rest: a third player form, "these presses up to a frame, this press or this
rule held, then the list", with a frame to stop at. A rollout is 45 s; with
the 150 s before it that is some 6 ms against 100: an estimate, to be
checked first.

### Cost

One gear step of a team, one thread, by price: a fight 9.3 ms, presses made
again 4.7, a compile 23 ms on main and 4 after round 109. The scheme has
190 loadouts, 70 lines and 20 steps of the curve; the rival keeps the
marginal values. The first two rows are counted from a run of the gear
step from the owner's gear with Gilberta:

| | Compiles | Fights | Presses made again | At 23 ms | At 4 ms |
| --- | --- | --- | --- | --- | --- |
| Main | 307 | 1,100 | | 17 s | 12 s, and 7 s of analysis on the old engine |
| Round 104 at 6f0c882c | 517 | 7,700 | | 84 s | 74 s |
| The plain rival: 2 seeds, the best 8 on 16 | 260 | 2,350 | | 28 s | 23 s, and the 7 s |
| **The scheme** | 280 | 1,400 | 520 | 22 s | 17 s |

By kind, at a compile of 4 ms: a loadout costs 13 ms, damage-only or not,
since the curve is made once; the curve is 160 fights, 1.5 s a team; a
finalist 0.3 s. On 16 seeds of both starts every loadout costs 0.3 s.

**Recompiling only the panel isn't worth its code.** In those two runs and
one on Ink Melt, of 307, 517 and 238 compiles 61, 62 and 62 had a weapon or
an active set that no team compiled before had, 137, 242 and 88 only other
panel numbers, and 109, 213 and 88 were *the same team from the other
start*, which costs nothing once the start's energy is a field put into
the compiled model. At 4 ms a compile the compiles are 11% of main's
gear step, 3% of round 104's and 7% of the scheme's; with a panel-only step
at 0.85 ms the scheme's would be 3%. That is 0.7 of 17 s, and less than 1%
of a loop while its list search takes minutes.

No step is there to avoid a compile. A damage-only switch would need none
(its classes' starts are all that changes) and no fight either: the landings
of 16 fights, 2,000 to 2,900 each, fall into 1,600 to 7,000 groups that saw
the same (370 to 820 in one fight), and adding those up for another panel
takes 1 to 3 ms. Tried, and left out: where a crit is rolled, a buff records
damage or a status keeps ATK the plain sum is wrong (up to 7 points on
Rossi, 1.3 on Laevatain, 0.4 or less on others, none on Typhoeus), so it
needs a record of who fed whom, a second way to a fight's damage beside the
core's, and it would save 2 of the 17 s. It becomes worth it, and the
panel-only compile with it, if the search ever tries every combination of
pieces (thousands an operator) and not one to three builds a set.

### What goes

- **Main's**: `diagnose` in the gear step with its marginal values (73
  steps × 4 seeds and the noisy ones' 12 more); `pieceWorth` as a predictor;
  the effect column's guess (played less lines), which the presses give
  directly.
- **Round 104's**: the screen of every build on 16 seeds; the first
  round of the ascent on 6. Its wider proposals, doubling, confirmation and
  waiting lists stay, on both starts from the first fight on.
- **The lean core** gains nothing for the gear step. The rollouts' player
  form is one variant of an enum the core has (principle 5), has its
  customer the day it lands (2), and its fights are the core's own (1).

### Proof

1. *The split.* On every example team, every proposal it calls damage-only:
   played and by the presses, the same damage to the last bit on 2 seeds and
   both starts; and at least one of each kind on each side of it, so that the
   test can't pass empty.
2. *The gear.* The scheme against round 104's code from the same gear and
   list, on the two Si teams, Ink Melt, Kay and one team no round has tuned on:
   ends on 256 fresh seeds, both starts. It must not be behind beyond twice
   the error on any, nor by more than 0.3 points on their mean.
3. *The cost.* At most 1,500 fights a team's gear step (one screen
   on 16 seeds is 6,000) and at most main's CPU for the loop. With the rollouts
   on the core: the loop above from 346 s of CPU to at most 130.

**Stop** if 2 fails, or if the plain rival, run beside it there, ends level
at no more CPU: then take the rival, one constant and no new code. Stop if a
rollout on the core costs more than 15 ms; if the split's test finds a
difference that isn't a plain bug: then the core reads something the
compiled model doesn't show, and that comes first.

### Order, and what waits

1. The rollouts on the core: independent of rounds 104, 106 and 107, by far
   the larger gain (two thirds of the loop), and a round of its own.
2. After round 104 merges: the scheme in gearrules.ts (`gearOnRules`,
   `setProposals`), its probes' tables made again.
3. Round 107's record isn't needed (the presses replace it), nor anything of
   round 106. Round 109 makes a compile 4 ms; the scheme works without it.

**Not covered**: a set's own effect on time (left to the finalists'
fights); two operators' gear at once (round 104: not needed once the
list waits); weapons and Artificing below full; the analysis of a kept list,
which stays on the old engine until the rest of stage 4; the current gear's
luck: 16 seeds of the gear worn moved every gain of the casual team
by two points alike, which ranks nothing but flatters or hides the
first change, so the confirmation has to stay on fresh seeds.
