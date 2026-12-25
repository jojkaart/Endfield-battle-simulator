## 2026-12-25: Round 131: is the contribution report's credit the damage a team gains by an operator?

**Goal:** the owner's idea: teams without an operator could "suggest how to
value the contribution for things that do not directly affect the damage
output of others in a measurable way". A study first, code only if it finds a
rule.

**Answer: no rule.** For the supports whose work is buffs, SP or energy, the
credit is mostly within 3 points of what a team gains by them (Liino's 6 beside
Typhoeus are the split described below). Rossi's large difference is mostly
how a raised hit is split between who deals it and who raises it, a
convention. Si's is so for a third at most: Si is credited 5 to 9 points more
than joining gives on top of it. What the credit misses most is an operator whose inflictions others use up: Ink Melt's Wulfgard,
Estella's team's Arcane. No simple rule tried gives them that without making
other rows worse.

### The two numbers

Per team, the casual player's list, 300 s, both starts. *Credited*: the
report. *By joining*: the average gain over every order of joining, from the
DPS of all 15 parts of the team. *Split alike*: the report's own fights, with
raised damage (and SP, energy and Artful Intent's bursts) shared half and half
as joining does, and nothing else changed. So credited to split alike is
convention, and split alike to joining is what the report doesn't see.

| Team | Operator | Credited | Split alike | By joining | Team without them |
|---|---|---|---|---|---|
| Si, Gilberta, Rossi, Akekuri | Si | 31.7 | 29.2 | 24.1 | −36% |
| | Gilberta | 16.9 | 14.7 | 15.3 | −25% |
| | Rossi | 37.2 | 45.1 | 44.7 | −57% |
| | Akekuri | 14.2 | 11.0 | 15.9 | −26% |
| Si, Mimino, Rossi, Akekuri | Si | 35.5 | 32.8 | 24.1 | −34% |
| | Mimino | 11.5 | 10.5 | 8.8 | −15% |
| | Rossi | 36.0 | 43.2 | 49.6 | −61% |
| | Akekuri | 17.1 | 13.6 | 17.6 | −25% |
| Typhoeus, Arcane, Liino, Kay | Typhoeus | 38.9 | 51.3 | 45.7 | −64% |
| | Arcane | 22.9 | 18.1 | 19.0 | −34% |
| | Liino | 20.2 | 14.3 | 14.1 | −28% |
| | Kay | 18.0 | 16.4 | 21.2 | −33% |
| Ink Melt with Wulfgard | Laevatain | 41.9 | 49.9 | 40.1 | −36% |
| | Si | 32.9 | 27.4 | 26.7 | −37% |
| | Wulfgard | 6.3 | 7.6 | **16.4** | −14% |
| | Ardelia | 18.8 | 15.1 | 16.7 | −22% |
| Ink Melt with Liino | Laevatain | 34.8 | 45.0 | 45.7 | −58% |
| | Si | 29.7 | 25.4 | 22.3 | −34% |
| | Liino | 16.1 | 12.8 | 13.8 | −24% |
| | Ardelia | 19.5 | 16.8 | 18.3 | −23% |
| Estella, Si, Akekuri, Arcane | Akekuri | 19.4 | 17.7 | 18.0 | −17% |
| | Si | 36.0 | 35.4 | 33.9 | −47% |
| | Estella | 26.0 | 31.3 | 21.1 | −13% |
| | Arcane | 18.5 | 15.7 | **27.0** | −27% |

**How sure:** each part had three searches from different starts, then its
best list was walked on (neighbour-walk.ts). The walk raised a part's DPS by
up to 10% and moved no share by more than 1.2 points. Redrawing the three
searches scatters a share by 0.3 to 1.5 points, Estella's the most. One
search a part, as in the first draft, is 5 to 8 points off in places (Rossi
beside Gilberta 48.7 from one start, 44.4 from another; Arcane 23.5 to 31.2).
So a difference under 2 points says nothing, and one of 3 or more is real for
these lists. Only the casual player was measured.

**SP:** the bar's own regeneration and the controlled operator's attacks give
11 to 13.5 SP a second whoever is there, and nearly every part spends it (Liino
alone doesn't: 0.7 spent, 5.8 lost). So a part has as much of that SP as the
whole team, for fewer users: a joiner who only spends it takes it from the
others. That is why Estella deals 41.8% of the damage, is credited 26.0%, and
the team loses 13% without them. Skills' SP (Akekuri's and Kay's, 1.3 to 3.0 a
second) comes on top, and there credit and joining agree within 2 points for
Akekuri and 3 for Kay.

**Convention:** Rossi beside Gilberta gains 7.5 points from credited to
joining, and the split alone gives 7.9. Beside Mimino it gives 7.2 of 13.6.
Si's 7.6 and 11.4 points less are the split for 2.5 and 2.7. Part of the rest
is Akekuri's SP, which is worth more to the team than its average share (below):
moving half of what it made possible to Akekuri brings the split-alike numbers
beside Gilberta from 3.6 to 1.8 points off, Si at 27.0. The credit itself has
Akekuri about right, for it gives the SP's whole share and not half. The rest
of Si's difference beside Mimino isn't explained by any one effect.
In the Liino team
Liino's lower number and Laevatain's higher one are the split almost entirely.

### One effect off at a time

The effect cut from the kit, 48 seeds a start; where the team lost 3% or more,
the list searched again. The loss is in points of the team's damage. "Unseen"
is what the others lost on their own hits, which the report credits the
effect's owner nothing for.

| Effect | The team | Unseen |
|---|---|---|
| Wulfgard's inflictions and Combustion | −10.7 ± 0.6 | 5.8: Laevatain 3.5, Si 2.5 |
| Kay's Nature inflictions and bursts | −26.3 ± 0.7 | 13.4 |
| Arcane's inflictions, beside Typhoeus | −19.8 ± 0.5 | 7.4 |
| Arcane's inflictions, beside Estella | −12.5 ± 0.5 | 6.1 |
| Mimino's Vulnerable and Lift | −9.9 ± 0.9 | 4.9 |
| Gilberta's inflictions and Lift | −7.1 ± 0.9 | 2.8 |
| Ardelia's Corrosion, beside Wulfgard / Liino | −19.5 / −23.4 | 2.6 / 5.9 |
| Si's inflictions (five teams) | −9.2 to −23.6 | 3.4 to 14.4 |
| Combos lit by Laevatain, beside Wulfgard / Liino | −31.9 / −35.5 | 18.8 / 23.6 |
| by Rossi, beside Gilberta / Mimino | −11.7 / −17.2 | 6.9 / 11.7 |
| by Akekuri, beside Estella | −9.8 ± 0.6 | 8.8 |
| by Si (five teams) | 0 to −9.5 | 0 to 6.0 |
| by Ardelia, beside Wulfgard / Liino | −1.5 / −6.3 | 0.8 / 4.7 |
| by Arcane / Kay, beside Typhoeus | −7.0 / −6.2 | 4.7 / 4.8 |
| by Wulfgard | −0.3 ± 0.5 | 0.4 |
| Stagger, a support's | 0 to −6.1 | 0 to 4.3 |
| Akekuri's SP (three teams) | −19.2 to −22.9 | 5.7 to 10.1, beside 13 credited |
| Kay's SP | −12.0 ± 0.5 | 4.4, beside 7.3 credited |
| Liino's heals (both teams) | −11.4 | 3.6 and 4.3, beside 7.1 to 7.8 credited |
| Gilberta's Ultimate Gain Efficiency | −2.1 ± 0.9 | 0.4 |

These are upper bounds: one search from a list built around the effect can
stay stuck. Estella's inflictions read −49% and the combos Estella lights −36%,
while the team without Estella at all loses 13%; Rossi's statuses, −47.6% beside
Gilberta and −14.8% beside Mimino, are as doubtful. Those are left out above.

### Why no rule

**A combo to who lit it** gives most to the carries, who press most:
Laevatain lights Si's and Ardelia's combos, often by using up Wulfgard's
infliction, and credit goes one step only. Wulfgard would fall from 6.3 to
5.6, Laevatain rise from 41.9 to 50.6 (by half).

**What an infliction made possible to who applied it** helps Wulfgard (6.3 to
9.2 by half, 12.0 whole; 16.4 by joining) and hurts others: beside Mimino, Si
goes from 35.5 to 40.2 with joining at 24.1, for Rossi uses Si's inflictions.
And these amounts come from a second fight: one fight's record has who applied
a status, not which presses there would have been without it.

Over the six teams (24 rows), the root mean square distance from joining:

| | Points off |
|---|---|
| the credit as it is | 6.4 |
| split alike | 5.3 |
| credit, with half (all) of what statuses made possible | 8.0 (10.8) |
| with half (all) of what lit combos made possible | 6.9 (10.1) |
| with Stagger's | 6.5 (6.8) |
| with SP's | 6.5 (6.9) |
| with heals' | 6.6 (6.8) |

Leaving out one team at a time turns one of these around: without Estella's,
half of the lit combos gives 5.6 against the credit's 6.6. That is the carries
getting back what the split takes from them, not a support's work: begun from
split alike it is worse there too (6.7 against 4.6).

**Wulfgard's 16.4% isn't all enabling, either.** Joined to Laevatain's parts
Wulfgard adds 5.2 to 8.4 thousand DPS (9 to 14% of the team's); alone, or with
Si and without Laevatain, 11.8 to 18.6 thousand, for there the SP and the
inflictions are Wulfgard's to use. The whole team's list never presses Wulfgard's battle skill. So for
the team as it is played, the fair number is between the credited 6.3% and
the 14% it loses.

**Tools:** scripts/probes/planning/ team-parts.ts (the parts' lists),
joining.ts (the three shares), effects-off.ts, enabled-credit.ts (the rules
against joining); the lists and one output a table in
scripts/probes/planning/joining-round-131/. All numbers are of the code and
builds at efcb95a4.
No product code changed.

**Dead ends:** the unchanged list alone misleads for effects its rules wait
on (Arcane's inflictions beside Typhoeus −63.9%, −19.8% searched again).
