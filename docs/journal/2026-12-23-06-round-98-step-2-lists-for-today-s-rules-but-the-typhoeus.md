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
