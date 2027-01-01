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
  build by the lines (`setProposals`), and beside it those that trade
  Ultimate Gain Efficiency for other lines or the other way round, each at
  least one gear line of it from the others (round 104). The marginal
  values count every line of efficiency alike, but it pays only until the
  ultimates come when they are wanted; how much a build should have, only
  its fights say. That makes about 40 builds an operator instead of 16,
  all screened by play against the scenario's loadout: 6 seeds each, 16
  for those not clearly behind an operator's second best. The report shows
  the best five an operator. The played gain is split
  into the wearer's own damage and the teammates' (each over the team's
  whole-fight damage, `SetScreen`), so a set that buffs the team (Type 50
  Yinglung, Eternal Xiranite) shows on the teammates' side, and the set
  effect's estimate is the played gain less what the lines predict. The
  best two builds per operator go on to the ascent.
  Measured on the Si teams (scripts/probes/gear/screen-luck.ts: 64 seeds
  no pick was made on): in four of eight cases the best build is a new
  one, by 1.1 to 2.8 points over the best of one a set; the best two by 2
  seeds, the count until then, lose up to 3.1 points to the best there is,
  by 6 up to 0.9, by 16 up to 0.6. On two unrelated teams (Ink Melt,
  Kay) only one new build is best, Kay's, by 0.25 points, and 16 seeds
  lose at most 0.4.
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
2. the list re-searched with that gear (`guidedSearch`: 3 rounds at most, where
   `rules --guided` goes on until nothing a step away is better, and 24 confirm seeds; kept only when confirmed on 32 seeds
   from 2001, both starts' mean);

until the list search changes nothing after an ascent whose last pass
changed nothing either (`settled`: another round would play the same
again), a round comes back to an earlier one's gear and list (`cycle`),
or the round limit (3). Then, on seeds
from 3001 that no choice was made on, both starts' mean per seed: the
final setup against the start (the scenario's gear and the given list) on
128, and each operator's runner-ups of the last ascent (those not worse
beyond their noise there, two each) against the chosen loadout on the
first 32: a runner-up
within twice its standard error is **tied**, and the report says one
clear best, the set of tied loadouts, or which of them did better (then the ascent needs more `--seeds`). It
takes a searched list only where `rules --guided --out` would: confirmed,
and failing the example checks no more often. It also prints the last round's
shortlists, the final list against the given one, and the cues the list
reads that the profile's player watches badly (a corner bar, a timer).
`--out` writes the final list, `--gear-out` the scenario with the chosen
gear, both refused inside examples/ (advice, never an example).

**For a fight with one Stagger** (`--to-stagger`, round 171): gear and list are both judged by the DPS up to the first Stagger's end, so a piece that
fills the bar sooner or later is worth what the line-up of the Stagger and the team's strongest moment gains by it
([what it finds](rules.md#a-fight-with-one-stagger)).

**Which piece to farm** (gearparts.ts, round 147). The loop ends with a
whole loadout, and one piece of it may do all it does: beside Kay (casual)
Arcane's two new pieces gave +2.0% ± 0.3, one of them alone the same, and
Typhoeus's two +2.4%, each alone a loss. So it ends with the new gear taken
apart: every operator's changes together, then each changed piece alone,
against the given gear with the final list on both sides, on the 128
seeds from 3001, with the ±. Below the table stand the same as cases
of a `.forms` file (`build: Typhoeus.gear.0.id=…`, docs/design/rules.md
"Many lists in one file"), for `efsim rules --forms` or a team's page.

**A piece's worth is the team's, not its wearer's** (round 154): play the advice in the page's other
teams too, before it is called something to farm. Laevatain's AIC Fieldwork set was
+3 to +4% beside Wulfgard and −6 to −12% with Arcane, Liino or Akekuri in his place, who all
deal more (Hot Work's bonus needs the Combustion to be hers); Estella's gauntlets, +4% in her
own team, bring nothing once Rossi or Last Rite is in it; Si's two pieces +2% with Estella controlled,
+4% with Si. `--in <scenario>:<rules>` (repeatable) plays the same table in another team, or the same
team with another controlled, with that team's list.

Beside a gear search's result stands, per operator, the smallest gain its
seeds could have told from the noise (gearrules.ts `leastSeen`): twice
the largest standard error among the loadouts that weren't clearly
behind. "No change" says only that nothing above it was there among those
compared; `--seeds` lowers it.

Since round 104 the ascent is a race (gearrace.ts): every loadout plays 6
seeds, then those that may still be the best twice as many, up to 128,
until the best is beyond its noise. It is taken only when it holds on
seeds it wasn't chosen by (from 6001: 16, all 128 where the gain is still
noisy there), whose gain is reported; one refused there is set aside and
the race goes on among the others. On 16 seeds, the most until then, a
change of the ultimates' timing has an error of about 2%, so no gain
under 4% was ever taken; and of so many loadouts some look good by luck:
Si's +8.9% ± 2.9 on the first seeds was +1.8% ± 0.6 on fresh ones.

Cost since then (2 workers, a machine others used too): the loop from the
given list with Gilberta, casual, takes 10,908 runs in 8 min (two rounds,
the list search included). Before the review's cuts (the screen's two
stages, no repeat ascent, runner-ups on 32 seeds) the gear's part alone
was about 13,700, and about 3,500 under the seeds from before round 104.
Its end, on 128 seeds from 170001 (after round 106's icon rule), is +1.78%
± 0.56 over the end of the last loop before those cuts, with today's
list, and level with the farm set with its list (+0.48% ± 0.68); it is
+7.5% ± 0.6 over the start. With `--waiting-starts 2` (below) three loops
took 47 min before the cuts, so it is off by default.

Cost before: each round was a gear ascent (about 1,000–1,500 runs) and a guided
search (about 1,500), the end 32 seeds × 2 starts per setup. Since round
113 all of it plays on the lean core, since round 170 on all the machine's threads, so run it under `node
scripts/with-lock.ts --workers 3` in background mode. Two rounds for
the Gilberta team (casual) took 147 s of CPU before that round and take 81 s
now, with the same end (+6.8 ± 0.6% over the start).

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

## Ultimates ready together (round 104)

The owner (2026-12-23): people tune the Ultimate Gain Efficiency of a team
so that its ultimates come ready at about the same time. Tried on the
owner's team ([its page](../teams/si-mimino-rossi-akekuri.md#what-to-farm)),
with free efficiency first, then with real pieces:

- **Matching the bars alone gives nothing.** A list that presses each
  ultimate as it comes ready doesn't use the overlap.
- **A list that waits loses in gear that isn't matched.** It puts the main
  damage dealer's ultimate under its teammates' buffs, and costs casts.
- **Both together pay, where the overlap wasn't there already**: with
  Gilberta, casually, new gear +6.1%, waiting −1.8%, both +7.0% (under
  round 106's rule; +5.5, −0.5 and +8.0% before it). Her precise list
  already covers 70% of the ultimate with Si's Amp: there waiting loses
  18%.
- **No search over pairs of operators' gear is needed**: every combination
  of a few real loadouts each ended level with one operator at a time
  (+5.76% ± 0.22 against +5.61% ± 0.02 precise, +8.50% ± 0.43 against
  +7.51% ± 0.47 casual), once the list waits.

So what the searches lack is a start. The gear ascent (on a list that
doesn't wait) and the list search (on gear that isn't matched) each see a
loss at the first step.

**The waiting lists** (packages/cli/src/waitinglists.ts) are made from the
given list and the kits, no operator named. The main damage dealer is the
one with the most damage when the list is played. A teammate is a *giver*
when its ultimate (its hits, its kit's triggers on the cast) gives a team
buff or an enemy debuff that the main damage dealer's ultimate hits can
read, by zone, element and kind, at the build's potential. What they can
read, not what they did in a fight: where the ultimates never overlap, a
fight shows nothing. For each set of givers there is one list: the
givers' and the main damage dealer's ultimates in one rule, once all are
ready and what the list asks for the main damage dealer's holds; every
other rule stays. One that fails the example checks more often than the given
list isn't tried (round 108; of the ten for the owner's team with Gilberta and
the Kay team, none does). With three givers the main damage dealer's ultimate
follows in a rule of its own, once the last giver's gauge is under 50%: asking
for "at most 15 s since its press" instead plays the same (+0.04% ± 0.06).

**Which to start from** (gearstarts.ts): each list is played with one
line of efficiency more on every giver. On the gear as it is the order
misleads: with Gilberta, casually, the two best there don't include the
one that wins in the new gear; with the free line the winner was among
the first two in all four cases tried (two teams, two players; the "new
gear" had been tuned with a list much like the winner).

**Does the loop find it by itself?** `efsim gear-loop --waiting-starts 2`
from today's gear and list, its end against the set the probes had found
with its list, 512 seeds from 160001, before round 106's icon rule and
the review's fixes: Gilberta casual +1.2% ± 0.3 (−1.6%
from the given start, +4.2% from zero energy), Mimino precise +5.1% ±
0.1. In both the end kept came from a waiting list, +3.4% ± 0.5 and
+5.5% ± 0.2 over the end of the loop from the given list. An earlier
form of the ascent's seeds had missed (Gilberta +1.9% over today's where
the farm set has +8%), so the ascent was changed on these two teams and
they don't show what it does on others. Ink Melt has no teammate whose
ultimate buffs the main damage dealer's, and stays as it was; the Kay
team's loop was stopped unfinished, its ends not compared.

**The diagnosis** prints how the ultimates come ready
(ultimateready.ts): how often each does, and how far on average from the
main damage dealer's nearest.

Probes: scripts/probes/gear (ultimate-window, team-gear, farm-order,
piece-order).

## A gear search that plays less (round 108)

The owner, 2026-12-23: the search feels like brute force, and there are two
types of gear switches, those that change the rotation and those that don't,
which "should be much cheaper to estimate". Both hold. But no cheaper way to
choose the gear has passed its proof yet, and the brute force is mostly
elsewhere.

**1. Where a loop's time goes.** On main 93b22be5 the list search's rollouts
were 66% of a loop's CPU and the whole gear step 11% (Gilberta casual,
`gear/loop-phases.ts`). They can't just go: in 5 of 13 list searches they
found an edit worth +0.8 to +5.2%. Since round 111 they play on the lean
core, a few seconds a round
([how](rules.md#rollouts-on-the-lean-core-round-111)).

**2. The gear step.** Counted on round 104's code (`gear/gear-step.ts`, five
teams and players): 3,100 to 6,200 fights and some 500 compiled teams, 39 to
70 s of CPU. A compiled team costs about 31 ms, a fight 9 ms. A quarter less
was wanted, without gear that is behind.

- **Built and dropped: every loadout screened.** Every set build, every
  single-piece swap and the logs' loadouts on 4 seeds, the best eight into the
  race, whose choosing fights came half from each start. From the same gear
  and list it ended in the same gear on three teams and behind on two: Gilberta
  casual −0.76% ± 0.43, Estella casual −2.19% ± 0.76. The limits set before
  were twice the error on any team and 0.3 points on the mean (it was 0.6). It
  also cost 1.1 to 1.5 times the CPU: with every swap there are up to 2.2 times
  as many loadouts, each a team to compile (twice, the next point)
  ([diff](../tried/2026-12-24-gear-screen-every-proposal.diff)).
- **Kept: each team compiled once.** The step asked the core whether it can
  play a loadout, which compiles the team, long before it played it, and
  compiled it again then. The same fights and the same gear on all five, 40%
  fewer compiles, 11% less CPU (272 → 241 s for the five steps).
- **The race on both starts** isn't worth a change: it chooses on one start
  while the decision reads both, but half the choosing fights from each start
  ends the same (0.64 against 0.65 points short of the best a team).
- One compile for both starts (round 115) spares 4 or 5 of a step's 350, for
  the second start is played only to decide. Since round 109 compiling and
  handing over are a tenth of the step.

**Two lessons about judging such a change.** Replaying the choice on kept
fights (`gear/race-ways.ts`: four teams, each way 400 times on seeds drawn
anew) had put the dropped screen level at a fifth less cost. It had few of the
swaps, one pass of the race and no compile made twice, so only a whole gear
step says what a step costs. And a gear step is one draw: on Estella both ways
saw the change worth 1% that only one took. The error above is that of
comparing the two ends, not of the luck in reaching them; what a way is worth
on average takes several steps on other seeds.

**3. The scheme, not built.** It is worth the work only if the gear step
becomes a large part of a loop, and only if with it the whole step takes at
least a quarter less CPU at level results. It says what a loadout is worth
without playing the list in it: (the damage of the present gear's presses,
made again in that loadout) × (what its lines of Ultimate Gain Efficiency do
to the timing, one curve per operator). For a builder:

- The core already plays given presses (`by: { presses }`), in about half a
  fight's time and without the delays' noise, so one seed is enough. Where the
  list would press the same in the other gear, that is the played damage to
  the last bit.
- Presses the other gear couldn't make are made all the same: the ultimate's
  gauge stops at zero, and the curve carries the timing.
- The curve: −4, −2, +2, +4 and +6 lines on 4 seeds and both starts, 40
  fights an operator, made again after any change of gear.
- For a precise player it isn't smooth: Si +4.9, +0.4 and +3.0% at 3.5, 4 and
  4.5 lines more (each ±0.4). So what it says is only good enough to rank.
- Predictions compare with each other, never with the gear worn: from a
  Swordmancer set every other loadout read 6.1 points too high in the review,
  and Rossi's 5.0 too low in another try, both ranked well.
- Eight finalists, not four: sets that move time by themselves (Swordmancer,
  Qingbo, Frontiers) play up to 6 points better than said.

**What each way ends with** (`gear/frozen-presses.ts`, some 180 loadouts a
team, 64 seeds, 200 splits; points short of the best there is, mean of 16
operators; the finalists play 16 seeds, and one is worn if it beats the
present gear on 16 fresh ones, not counted in the fights):

| | Fights a team | The finalists' best | The one picked | Worn at the end |
| --- | --- | --- | --- | --- |
| Do nothing | 0 | | | 1.04 |
| The stat lines' best 8 | 1,020 | 0.97 | 1.11 | 0.49 |
| **All on 2 seeds, the best 8** | 1,730 | 0.13 | 0.34 | 0.29 |
| All on 6 seeds, the best 8 | 3,150 | 0.03 | 0.26 | 0.27 |
| The scheme, the best 8 | 1,360 | 0.06 | 0.27 | 0.30 |

The scheme's shorter list is lost again in the pick, whose noise is most of
what every way falls short by. By team, doing nothing is 1.78 short with
Gilberta, 1.53 with Mimino, 0.80 with Kay and 0.05 on Ink Melt, which so tests
little.

**Proof**, for whichever is built next: against the present code from the same
gear and list, at least two of the teams from poor gear and one no round tuned
on, each way several times on other choosing seeds, the ends on 256 fresh
seeds from both starts, with a "do nothing" row; not behind by more than twice
the error on any team, nor by 0.3 points on their mean. Fights, compiles and
CPU of the whole gear step. A set's own effect on time is left to the
finalists' fights; weapons and Artificing below full aren't covered.
