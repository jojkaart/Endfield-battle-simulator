## 2026-12-27: Round 154: Estella's slots, who to control, and what to farm for Estella and Ink Melt

**Goal.** Roadmap steps 3 and 4 for two pages: `efsim slot` over the three slots beside Estella, and the gear loop
under today's casual player for Estella's team and Ink Melt.

**Done** (numbers: [Estella's page](../teams/estella-si-akekuri-arcane.md), [Ink Melt's](../teams/ink-melt.md)):

- **The slots** (27 operators, both players, the pages' lists handed in; 23 rows searched once more alone). Rossi is ahead in
  all three (Arcane's +34% casual, +31% at 0.3 s; Akekuri's +30 / +25%; Si's +14 / +11%), Last Rite (+33 / +17%) and
  Laevatain (+16 / +22%) in Akekuri's, Laevatain in Arcane's (+9 / +12%). The searches alone changed two rows by more than
  2%: Kay (−9.6 to −0.8%) and Perlica (−9.7 to −6.3%), both in Akekuri's slot at 0.3 s. Three teams have scenarios and lists in
  examples/variants/ now (estella-si-akekuri-rossi, -rossi-arcane, -lastrite-arcane), judged on 256 seeds nothing was
  chosen on.
- **Who to control**: nobody had asked since the page was written. The same list with Si controlled deals 7.7% ± 0.2 more (casual),
  the fast one 2.3% ± 0.1; both searched again so, nothing better. The example keeps Estella controlled.
- **The team's own lists stay**: neither the sweeps nor the searches from other operators' lists found a better one.
- **Gear, Estella's team**: one piece first (Estella's Grizzled Edge Gauntlets, +4%), then two of Si's together, then
  Estella's AIC set. The lists stay the same with each.
- **Gear, Ink Melt**: Si's two pieces, the same ones. Laevatain's AIC Fieldwork set is +2.4 / +4.1% beside
  Wulfgard and −5 to −12% with the three who deal more in his place, so her Hot Work stays, in the roster too.
- The gear sections of November 2026 are gone from both pages (`git show 337c6e26:docs/teams/…`).

**Decisions.** A piece is advised only after it was played in the page's other teams: that turned Laevatain's set and
Estella's gauntlets (nothing once Rossi or Last Rite is in the team). Of Rossi's lists, the version without Estella's ultimate
costs 2.2% for 6 points, just inside the price of 0.4%; the page keeps the ultimate, as "every ultimate when ready" is one habit, and says
what leaving it out costs. Of Last Rite's, the plainer one is the list (−1.2% for 6 points).

**Problems.** A `.forms` case `= x.si` takes x.si's list only, not its controlled operator (the format says so): 14 gear cases
came out against the wrong fight and were caught by a direct run beside them. The sweeps took 63 to 91 min each, and
a `with-lock --each` call (110 min) has room for one, so three calls ended partial.

**Limits, and what is open.** Last Rite's and Laevatain's gear is ours, not the owner's. The sweeps play one controlled operator, Estella:
with Si controlled Laevatain's +8.7% in Arcane's slot is only 1 to 2% (casual; 128 seeds from 710001, today's lists), +10% at 0.3 s.
Rossi and Last Rite together, or whoever would then replace Estella, weren't tried. No development log has any of the three new
teams.
