# What an enemy that moves costs (round 148)

A simulated enemy stands still and every hit lands. In the game bosses walk,
jump and leave. If that cost a melee operator 15% and a ranged one 3%, our team
comparisons would lean.

**In short.** They hardly do. Hits almost never miss, near or far. What a moving
enemy costs is time, only the controlled operator's, and at most 4 to 9% of it.
For a casual player that takes 1 to 5% off a team's DPS, moves the gap between
two teams by 6 points at most and turns no order that wasn't a tie. No slot gets
another best operator. So **nothing is built**. To keep in mind: a team that plays
through Laevatain stands up to 3 points too high beside one that plays through
Typhoeus, more with lists for fast reactions.

## How it was read

The logs have no positions. But a Staggered enemy stands still, so every number
is taken twice, outside a Stagger and inside one. What is there inside too is the
player's habit or our own error; only what there is **more of outside** can be the
enemy's moving. Dodges and hits taken are in that as well, so it is a ceiling.

97 development fights with one target, 18 enemies, by
[missed-hits.ts](../../scripts/probes/enemy/missed-hits.ts) (`--from` its rows prints the
tables). Reach is that of the operator's first basic attack: melee, ranged, far
(cast from over 10 m: of those the players control, Typhoeus alone).

## Hits that miss

Part of the damage the replay deals and the log lacks, in casts of which something
else did hit (%, ± standard error over the fights):

| | Outside a Stagger | Inside |
|---|---|---|
| Basic attacks, controlled: melee | 1.7 ± 0.3 | 0.5 ± 0.3 |
| … ranged | 2.0 ± 0.5 | 0.9 ± 0.5 |
| … far | 0.2 ± 0.1 | 0 |
| A teammate's own attacks: melee | 1.4 ± 0.2 | 1.0 ± 0.5 |
| … ranged | 1.1 ± 0.3 | 0.7 ± 0.4 |
| … far | 2.2 ± 1.0 | 0.7 ± 0.7 |
| Battle skills | 2.1 ± 0.7 | 0.3 ± 0.2 |
| Combos | 0.6 ± 0.3 | 0.0 |
| Ultimates | 2.8 ± 2.3 | 0.3 ± 0.2 |
| **All, melee** (90 fights) | **1.9 ± 0.6** | 0.4 ± 0.1 |
| **All, ranged** (84) | **1.2 ± 0.3** | 0.4 ± 0.2 |
| **All, far** (39) | **0.3 ± 0.1** | 0.0 |

- **Melee against ranged: no difference** that shows. Far misses less, by 1 to 2
  points.
- By operator, the largest are single events: one of Last Rite's ultimates (b7b3)
  makes her 7.3 ± 6.1, one of Kay's battle skills (543f) makes Kay's 6.3 ± 4.7.
  Over 1% in ten and more fights, and past twice the error: Pogranichnik
  4.3 ± 1.2, Tangtang 2.9 ± 0.9 (her waterspouts, known), Laevatain 2.4 ± 0.9
  (her battle skill's last hits), Ardelia 1.6 ± 0.7.
- **A press that hits nothing at all** shows only for skills whose cast the log
  records apart from its hits: Arcane's combo 10 of 253, her battle skill 3 of
  137, Laevatain's combo 3 of 77, Perlica's 2 of 75, Si's 2 of 164, Kay's 0 of 106.
  So 0 to 4%, some of them at a fight's end.
- Left out: hits no cast of ours makes (Liino's beats and volleys, 0.4% of the
  damage with bursts and statuses). Her volleys' misses are in the simulation
  already (`follower-reach`).

## Time lost

Pauses of the controlled operator before a basic attack of its own, in % of the time
it is controlled. "Same enemy": as if all had fought the same ones.

| | Fights, enemies | Outside a Stagger | Same enemy | Inside | More outside |
|---|---|---|---|---|---|
| **Melee** | 49, 14 | 15.3 ± 0.8 | 15.8 ± 0.8 | 6.8 ± 0.9 | **8.5 ± 1.0** |
| **Ranged** | 28, 11 | 15.4 ± 1.2 | 14.5 ± 1.0 | 8.6 ± 1.3 | **6.9 ± 1.6** |
| **Far** (Typhoeus) | 19, 8 | 12.9 ± 1.2 | 12.6 ± 1.3 | 9.4 ± 2.0 | **3.5 ± 2.4** |
| Arcane, ranged | 16, 9 | 16.0 ± 1.6 | 13.8 | 7.1 | 8.9 ± 2.6 |
| Si, melee | 15, 10 | 16.6 ± 1.4 | 16.1 | 12.6 | 4.0 ± 3.2 |
| Laevatain, melee | 14, 8 | 16.3 ± 2.0 | 16.8 | 5.9 | 10.4 ± 1.9 |
| Rossi, melee | 8, 6 | 14.5 ± 2.7 | 15.7 | 5.1 | 9.4 ± 3.7 |
| Zhuang Fangyi, ranged | 7, 5 | 13.7 ± 2.3 | 13.9 | 5.2 | 8.5 ± 2.8 |
| Endministrator, melee | 4, 4 | 17.2 ± 1.4 | 19.3 | 7.9 | 9.3 ± 1.5 |
| Mi Fu, melee | 4, 3 | 12.2 ± 1.2 | 12.4 | 5.3 | 6.9 ± 3.1 |
| Chen Qianyu, melee | 3, 3 | 16.2 ± 1.6 | 17.4 | 6.0 | 10.2 ± 2.2 |
| Perlica, ranged | 3, 3 | 17.3 ± 1.9 | 18.8 | 13.4 | 3.9 ± 2.1 |

Ember and Last Rite (2 fights each) say nothing.

- **Reach decides little.** Melee and ranged are 1.6 ± 1.9 apart, and one
  operator's fights spread wider (Laevatain's middle half 9 to 20%). Only Typhoeus
  against melee is likely real, and she also hovers above what others dodge.
- **The enemy** decides no more: 13 to 19% outside for each of thirteen.
- Without the high-difficulty stages (52 fights) it looks the same: melee 11.1,
  ranged 6.3, far 1.6 more outside.
- **Not counted twice**: the simulated player attacks again at once when no rule
  presses, so none of this is in a rules run. A pause before a skill isn't in the
  table: waiting for an icon or SP is as common inside a Stagger, and the player's
  delays have it. Teammates' walking is in the runs (`teammate-start`: 3.5 s for
  melee, 2 s for the others).

**How much of it is walking?** The logs can't say: no position, dodge or hit
taken is in them. What the shapes tell:

- The enemy attacks about 6 times a minute. Half a second of dodging each time
  would already be 5% of the time, most of what there is.
- In pauses of 1 s and more, somebody else's hits mostly go on landing. Pauses in
  which nobody hits are 1.9% of the time (0.3% inside a Stagger): there the enemy
  may be away from everyone, and that costs all alike.
- What there is more of outside in pauses that long is mostly the chain going on after
  a gap or beginning anew, a fifth of it the first basic attack after a skill, a tenth
  the same step again, a dash's sign ([test 133](../in-game-tests.md#test-133)).

## What it is worth

A throwaway change to a copy of the core
([the diff](../tried/2026-12-26-walking.diff), played by
[walking.ts](../../scripts/probes/enemy/walking.ts)): outside a Stagger the controlled
operator can't start a basic attack for a share of the time, in walks of 1 s. All
other buttons work. 300 s, both starts, 128 seeds, change in DPS in % (± 0.2 to
0.7):

| Controlled | Lists | 3.5% | 7% | 10% | 17% |
|---|---|---|---|---|---|
| Si (4 teams) | casual | −0.2 to −2.3 | −1.7 to −2.8 | −0.6 to −3.3 | −3.1 to −5.4 |
| Estella | casual | −0.7 | −1.8 | −2.8 | −4.9 |
| Laevatain (3) | casual | −0.8 to −1.6 | −2.9 to −3.3 | −4.3 to −5.3 | −9.3 to −10.3 |
| Typhoeus (2) | casual | −2.0, −2.5 | −3.8, −4.9 | −5.9, −6.7 | −10.0, −11.2 |
| Si (3) | fast | −1.4 to −3.4 | −1.2 to −5.4 | −1.8 to −8.3 | −5.3 to −12.8 |
| Estella | fast | −1.6 | −1.8 | −2.7 | −5.3 |
| Laevatain (3) | fast | −3.3 to −7.5 | −6.1 to −9.0 | −9.7 to −14.5 | −18 to −19 |
| Typhoeus (2) | fast | −2.6, −3.1 | −5.1, −6.6 | −6.5, −9.4 | −10.1, −14.2 |

- **Typhoeus walks least and pays most for it**: 70 to 75% of the damage is her basic
  attacks, Si's are 13%. With their measured shares the two come out even.
- 7% in walks of 3 s costs her 9 to 10%, everyone else at most 1.3 points more
  than in walks of 1 s.

**With the measured shares** (melee rounded up to 10%, far 3.5%:
`--order melee=0.1:1,far=0.035:1`):

- **Casual**: Si −0.6 to −3.3%, Estella −2.8%, Laevatain −4.3 to −5.3%, Typhoeus −2.0
  and −2.4%. Of the ten teams' 45 pairs one turns: Ink Melt with Arcane over Si
  with Mimino, +1.8 to −1.9%. We call under 5% "can't tell".
- **Fast reactions**: four pairs turn, all within 5% before, and one ends beyond
  10%: Ink Melt with Liino over Typhoeus with Perlica, +2.0 to −11.0%. A third of
  that is the list: made for an enemy that never moves, it falls out of step.
  [Searched again](../../scripts/probes/enemy/found-round-148/) with the walks it
  ends at −7.1%, and Ink Melt with Arcane at −0.8% instead of −4.6%. We call under
  10% "can't tell" there.
- **Slots**: whoever is in a slot, the same operator is controlled and loses the
  time. Casual, Mimino's, Wulfgard's and Kay's slots keep their order, and the gaps
  move by 2.4 points at most. Fast, Arcane over Mimino turns from +4.3 to −2.7%, a
  tie before and after.

## How sure

- That hits seldom miss, and melee no more than ranged: sure for these players.
- The time: a ceiling. The share by reach rests on one far operator.
- These are good players. One who loses an enemy more often pays more, and the
  table above says how much.
- An operator who is good against a moving enemy may be picked for one. The logs
  can't show that.
- The two lists searched with the walks lose 5.2 and 2.4% where the enemy stands
  still. So walking changes which list is best more than which team.

## If it is ever wanted

What would reopen it: a boss that spends a third of the fight away from the
operator, logs with positions, or a wish for fast lists that hold up when the
enemy moves.

The smallest form is the diff's: a share of the time and the length of a walk in
the player's profile, by whether the operator is far or not, and not by boss, since
the logs don't bear that out. It is some 40 lines in the core's player, drawn by
the seed. The fast lists would have to be searched again with it. Misses need
nothing.
