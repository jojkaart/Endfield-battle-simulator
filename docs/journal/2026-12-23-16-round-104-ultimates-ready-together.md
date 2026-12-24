## 2026-12-23: Round 104: ultimates ready together

**Goal:** the owner: people tune a team's Ultimate Gain Efficiency so its
ultimates come ready at about the same time. Does it pay on the owner's
teams, and can the gear search find it?

**Answer:** it pays, but only as gear and list together: matched bars
alone give nothing, a list that waits loses in gear that isn't matched.
What to farm, and the numbers, are on
[the team's page](../teams/si-mimino-rossi-akekuri.md#what-to-farm); how
the search does it, [gear.md](../design/gear.md#ultimates-ready-together-round-104).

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
