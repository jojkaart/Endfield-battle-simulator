# What a failed dodge costs (round 137)

Every rules run meets the enemy's typical attacks, about 6 a minute, and
dodges them all at no cost. What if the player fails? The owner: a heavy
hit can mean "at worst several seconds of being unable to perform skills".

**In short.** Going down for 2 s once a minute costs a team about 2% of
its DPS, and a team that plays through Laevatain 3 to 4%. That is the
only difference between teams found. It takes about three such hits a
minute to move a comparison by the 5% under which our numbers say "can't
tell". The logs' good players go down at most every minute and a half. So
**nothing is built**: quote the two numbers instead.

## What a hit does

From the enemies' skill files (game 1.7.2), counted by
[reactions.ts](../../scripts/probes/enemy/reactions.ts) (`--armor`: the
operators' armor):

- **Two kinds of reaction**: a flinch, or a blow that throws the operator
  into the air and down. 344 of the 607 reactions of the logged enemies
  whose files we have are blows, and only the Woodcraft Slug has none.
- **How long** isn't there to read. The hurt animations last 2.5 to 3.0 s
  in all, and the push in them ends after 0.4 to 2.4 s (the root motion
  curves in `anim_cfg_<operator>.json` for Typhoeus, Si, Rossi, Laevatain
  and Arcane: where each ends, and where it last moves). When the player
  gets control back is in the game's code. The numbers below are for 0.5
  to 4 s.
- **What still works**: an operator who is down can't use a skill, a combo
  or an ultimate, nor be swapped out. The rule for the dash doesn't list
  this state, so by the data the player may dash out of it; nobody has
  checked. The teammates' skills can all be pressed.
- **What prevents it**: an operator's armor during a cast, against the
  hit's strength. A basic attack has 15 while winding up, its last hit,
  battle skills and most combos 25, a few skills 30 to 35, a dash 35, an
  ultimate 50 and no damage at all. Where an enemy's hit has a strength of
  its own, it lies just above or below one of these; most take a default
  the files don't show.
- **A shield** takes the damage, not the blow: the two are separate
  actions, and none asks for a shield.
- **Typhoeus** hovers with 25, 35 under her Protective Barrier. Only one
  enemy attack we have is marked as missing a hovering operator
  (`efsim gamedata who -- -157829992`: the Ballista's fifth skill). She
  avoids the others by being above them, which no table says.

## How often

The export has no damage taken, no healing, no dodge and no reaction, and
the raw battle has nothing from an enemy at all. What would differ is the
controlled operator's next press: it comes late. So
[controlled-idle.ts](../../scripts/probes/enemy/controlled-idle.ts) takes,
over 103 development fights, each stretch between the moment the
controlled operator could act and its next press. A Staggered enemy
doesn't attack, so the stretches inside a Stagger are the player's own
habit, and what there is more of outside is a ceiling for hits, dodges and
walking together (what walking alone could cost: [moving-enemy.md](moving-enemy.md)).

| Idle at least | Outside a Stagger (116 min) | Inside (26 min) | More outside, a minute |
|---|---|---|---|
| 1 s | 5.31 a minute | 4.63 | 0.68 ± 0.47 |
| 2 s | 1.65 | 0.95 | 0.70 ± 0.22 |
| 3 s | 0.52 | 0.15 | 0.37 ± 0.10 |

(Round 148 took out an error of ours: the pause after Rossi's battle skill was
counted some 5 s too long.)

- By enemy, 2 s and more: Si as a boss 2.9 ± 0.9, Alleikhreos 1.9 ± 0.8,
  Rhodagn 1.6 ± 0.5, the YSTF Captain 1.1 ± 0.4, the Blitzcrash Blightshade
  0.7 ± 0.4, a stage boss without a name in our data
  (`eny_0090_wgabyss_hdg010`, 3 fights) 3.1 ± 1.0; the Craghowler, the
  Siegeknuckles and the Ballista none.
- Typhoeus: 0.2 ± 0.5 against 0.8 ± 0.3 for everyone else. It fits "she is
  hit less" and doesn't prove it.
- A blow also breaks the basic chain. After 1.5 s and more between two
  basic attacks the chain began anew 20 times in those 116 min.

These are good players. How often a casual one goes down, no log says.

## What it is worth

A throwaway change to a copy of the core
([the diff](../tried/2026-12-26-knocked-down.diff), played by
[knocked-down.ts](../../scripts/probes/enemy/knocked-down.ts)): an attack
ends the controlled operator's cast and basic chain, and that operator can
press nothing for a while, but for its own ultimate. The casual lists and
player, 300 s, both starts, 128 seeds, change in DPS in percent (± 0.3 to
0.7):

| Controlled | Teams | Twice a minute, 2 s | Nearly every attack, 0.5 s | 1 s | 2 s | 4 s |
|---|---|---|---|---|---|---|
| Si | 4 | −2.6 to −4.4 | −4.7 to −6.3 | −5.5 to −8.4 | −9.8 to −11.8 | −17 to −20 |
| Typhoeus | 2 | −3.7, −4.8 | −3.2, −4.0 | −6.1, −6.8 | −12.0, −11.3 | −21, −23 |
| Estella | 1 | −4.6 | −9.4 | −11.3 | −14.2 | −22 |
| Laevatain | 3 | −7.0 to −8.5 | −10.0 to −13.4 | −14.6 to −17.2 | −22 to −26 | −36 to −40 |

- Once a minute for 2 s: Ink Melt −2.8 ± 0.4, the Si team with Arcane
  −1.4 ± 0.5. It grows about evenly with the number of hits.
- **Why Laevatain**: her damage comes in long sequences, and a blow breaks
  them off. She loses a third of her basic attacks and a quarter to a
  third of her battle skill in the 2 s column, and half of that loss is
  there at 0.5 s: it is the break, not the time on the ground.
- **Not the share of basic attacks**: Typhoeus deals 71 to 75% of the
  damage with hers and loses no more than Si, who deals 13%. She goes
  straight on shooting.
- **What avoiding hits is worth** follows: about 2% of DPS for each hit a
  minute that Typhoeus's hovering avoids. A shield saves no DPS by the
  data. Whether a player survives stays a yes or no about the team, as
  the owner has it.

Not in these numbers: armor and dashing out (both make it cheaper), lists
searched under hits, a different rate for each operator. They would change
the sizes, not the order.

## If it is ever wanted

What would reopen it: a player who goes down three times a minute and more,
or a wish for lists that forgive a hit. Then the smallest form is the
diff's: four small places in the core, `hitsTaken` a minute and `downFor`
in the player's profile, each hit drawn by its attack's number so that two
lists meet the same ones, armor compared where the hit's strength is known,
and one line in the report ("5 hits taken: −4%"). The plain player keeps
none, so no number moves until it is asked for.

## A dodge that works

- It gives the team 7 SP and half a dash's stamina and slows the world for
  0.6 s (`buff_common_dash_behit_listener`). At most 6 a minute, that is
  under a tenth of the SP that comes by itself; and each dash breaks off a
  cast. Neither is in a rules run.
- **Does it light Ember's and Purrchena's combos** ("when the controlled
  operator is attacked")? Not decided. The dodge itself answers to the
  game's "is hit" event, so the event is raised for a dodged hit too. But
  the condition of these combos is in the game's code, and the logs show
  neither a dodge nor who was attacked
  ([test 53](../in-game-tests.md#test-53)).
