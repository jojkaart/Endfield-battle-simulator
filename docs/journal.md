# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 489 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-26: Round 133, A: one search from several starts that walks on

Goal: one search that finds a team's rotation well, for everyone who needs one. Until now a guided search stopped at the
best list near its first one, and every round built "several starts, then a walk" by hand.

**What there is now** (docs/design/rules.md "Where a search begins", "The walk", "Who fits this slot"):

- `efsim rules --guided` *walks*: after a round that keeps nothing it plays every list a step away, on seeds of their own,
  and ends when that finds nothing. `--rounds n` is the quick search it was. Without a rules file it begins with the best
  three of the team's simple lists; several lists get a quick search each, and the best one's goes on.
- `efsim slot` gives the operator as they are, and whoever is no more than 10% behind them, two more searches: from the
  simple lists, and a walk from their best list.
- Both and the probe team-parts.ts take their starts from one place, cli searchstarts.ts. neighbour-walk.ts is gone.
- `GuidedResult.given` names the list a result is held against; `ResolvedRuleList` is a list with ids, another type than one
  with names.

**What it brings:**

- 31 whole searches at both commits' code, on 96 fresh seeds: +1.6 ± 0.7% DPS and 3.8 points plainer. From finished lists
  +0.5%, from weakened ones +6.6%. A search takes 170 s of CPU, before 48.
- `slot` against lists of hours by hand, 20 rows of three teams: the mean shortfall went from 3.0 to 1.5%. In Wulfgard's slot
  of Ink Melt, tight: Akekuri −4.6 → −1.5%, Liino −10.3 → −6.1%. The team it wasn't tuned on, Typhoeus's: Kay casual −2.8 →
  −0.5%, nothing worse.
- The whole roster takes about 45 min on Ink Melt, 26 of them the first two searches. Gilberta in Wulfgard's slot went from
  −8.9% to +1.5% by her two further ones.

**The code review** found nothing that blocks. What changed for it:

- The round after a wide one plays new seeds, not those its candidates were picked on. As good (−0.1 ± 0.3% over the 16
  lists it touches), for a fifth less CPU.
- `slot`'s "close" is measured from the incumbent, against whom the verdict is given, not from the best row. Pogranichnik
  beside Si went from −2.0% to +0.9% on Mimino: still "can't tell".
- A walk refuses fewer than 32 confirm seeds or more than 100; a team the core can't play is refused before its simple lists
  are ranked; several searches no longer play the winner's rounds twice.
- A wide round's own gain is about a quarter too high, for it counts the seeds it picked on. The docs say which numbers are
  the honest ones; the rule stays.

**Tried and dropped:** confirming a wide round's best on 96 seeds (six lists: three the same, +0.3, −0.5 and −4.3%, 18% more
CPU). Simple lists among the starts of slot's first two searches: Gilberta ended 15.5% short, for one that dealt more kept
her search from the list that ends higher.

**Left open:**

- *Liino in Wulfgard's slot, tight: still 6.1% behind the list made by hand* (77,020 against 82,053). The walk ends at 77,300
  to 78,500 from two starts and at 73,100 to 74,200 from two others. The hand list differs by several things at once: her
  battle skill unless her own combo is lit, her ultimate held for 150 SP, Si's and Laevatain's ultimates only while a state
  holds. A walk takes one step at a time, each worth its bar by itself, and got to none of these; that they only pay
  together is a guess. Gilberta in Mimino's slot, casual, is 8.1% behind; not looked into.
- A better precise list for the owner's Gilberta team is kept in scripts/probes/planning/found-round-133/, not in the
  examples: the owner has been asked.
- Theme 23 of the backlog (an unconfirmed search leaves what was good): not done, no weight left.

## 2026-12-25: Round 133, B: a change runs the tests that can read it, a short job takes the lane that starts it sooner


Goal: a change runs the tests it can break and no others. Six friction points of rounds 124 to 131, two themes of the
backlog; three of them were done already.

**A probe's data was an input of every test** (round 131's joining study, point 2; theme 38). Between 04eb7d6c and
491adb3d, the two commits of that report, all 448 test files ran again for 13 data files; now 72. As summed file time,
each file's last recorded seconds added up and not what a run takes on the wall: 2,352 s, now 185. None of the 72 is the
lean core's.

- A file under scripts/probes/ that is neither code nor prose counts for the tests that reach a module of its topic, or
  whose code names or imports its place (scripts/test-inputs.ts `probeData`). The log check's own exception for the
  probes went: every key has it now.
- Two wrong dependencies removed instead of exempted: three CLI modules named one script in pieces, which reads as all of
  scripts/, and the lean tests took their fights from scripts/lean.ts and with it the whole CLI (now
  scripts/lean-fights.ts).
- Proof: the default suite in a copy without the 28 data files: 425 of 426 pass, and the one that fails,
  tests/guided-ab.test.ts, still has them in its key. The slow suite wasn't run so.
- 64 of the 72 run because which.ts lists scripts/. That is true, so no line exempts it.

**A one-thread job of a few minutes takes the lane that starts it sooner** (round 125, point 3; theme 34).
`with-lock --kind single` under 10 min always went to the side lane, where short jobs take turns. It now plays the queue
forward in both (lockqueue.ts `jobLane`). `with-lock --history 72 --what-if` plays the history's last 500 runs both ways:
such jobs waited 771 → 380 min, premerges 175 → 134, all 3,544 → 2,897; no kind of job waits longer in sum, and no
longest wait grew. The tickets' format is as it was.

**How much of a study's data to keep** (round 131, point 4): a paragraph in scripts/probes/README.md.

**Done before this round:** what a kit change moves shows early (rounds 127 and 132), `vi.mock` refused (132), the answer
cache's key and data fetched later (127).

**The code review** found nothing that blocks and five points, all fixed:

- Three ordinary ways to read a probe's data kept an old pass: an imported JSON, a template holding part of a file's
  name, "../.." and then "probes". No file does so today; the test has them now. A glob over the tree and `git ls-files`
  can't be seen, and the rule says so where it stands.
- A job queued again chose its lane as if it arrived now, then took the place it had left: about 10 min in the main lane
  where the side lane gave it 2. The kept place is looked up first.
- No test held the line that applies the lane rule. The choice is one pure function now; four faults put in (never the
  main lane, several threads asked too, the place ignored, a place kept for one lane only) are each noticed.
- Numbers without what they were counted over, a lane said twice, and "kind" where short and single now share a place.
- The new test's paths were imports to the keys, so some 36 test files reached tests/guided-ab.test.ts. It compares names;
  the docs' tests beside it did the same and do now too.

**Tried and dropped**, played on the history (804 runs, 7,136 min of waits as queued):

- An order by time waited over time expected: 7,263 min for the short jobs, 7,889 with the single ones.
- The same choice of lane for jobs of several threads: 6,736 min against 6,053 with the one-thread jobs alone. In the main
  lane they take the single jobs' slots.
- A premerge as a short job from 5 min instead of 2: one run of 61 moved in 72 h, nothing saved; in the week before two of
  65, 5,502 → 5,430 min.

**Dead ends:** the first rule for the probes' data took "." and "/" for places (100 files). A test's path string as a file
instead of a module: 72 → 71 files, no seconds.

## 2026-12-25: All four ultimates together beside Gilberta: free efficiency pays, gear can't give it

**Goal:** the owner's question whether Si's, Gilberta's, Akekuri's and Rossi's
ultimates belong in one window, and then whether gear could bring them ready
together ("Test synced ultimates"). With the gear as it is, waiting costs (the entry
of the fast lists, the same day).

**Free Ultimate Gain Efficiency** (`scripts/probes/gear/ultimate-window.ts`; 96 seeds
from 40001, both starts, against today's team and list). The lists beside the probe's
own: the team's list with its ultimate rules replaced by "all four ready: Gilberta's,
Si's, Akekuri's" (or Si's, Gilberta's, Akekuri's) and "Rossi's ready and the other
three bars under half: Rossi's". Akekuri's right before Rossi's was better in every
setup than Gilberta's there.

| Lines given for nothing | casual: today's list | casual: all four | at 0.3 s: today's list | at 0.3 s: all four |
|---|---|---|---|---|
| none | 75,535 | −3.1% ± 0.8 | 95,661 | about −10% (24 seeds) |
| Si +1, Akekuri +1 | +2.7% ± 0.7 | +2.3% ± 0.8 | −3.2% ± 0.4 | −3.3% ± 0.3 |
| Si +2, Akekuri +2 | +5.4% ± 0.9 | **+10.4% ± 0.9** | +0.1% ± 0.3 | **+3.8% ± 0.4** |
| Si +2.4 or 2.9, Akekuri +3.3: every bar in Rossi's time | +7.1% ± 0.8 | **+12.7% ± 0.8** | −7.2% ± 0.4 | **+5.6% ± 0.4** |
| Si alone, +2.5 | +3.3% ± 0.8 | three together, Akekuri's when ready: +5.7% ± 0.7 | +1.8% ± 0.4 | worse than today's list |

**Real gear** (`team-gear.ts`, Gilberta's, Si's, Akekuri's before Rossi's, 2,160 teams
and lists, 256 seeds from 60001). The best gear for a list that waits comes to +1.5%
± 0.4 casual and −5.0% ± 0.2 at 0.3 s; the best for today's list to +6.8% ± 0.4 and
+4.8% ± 0.0. The reason is Akekuri: her gear has 2.9 lines of efficiency already, the most
that keeps Frontiers, and the loadouts with more lose 3% and up. Si has 1.0 and could
have 3.6 for −0.6% ± 0.7 at 0.3 s. No weapon was tried on either.

**A find beside it:** Si in MI Security (Overalls, Hands PPE, Armband) with the LYNX
Slab. Against the advised AIC Fieldwork set, 192 seeds from 500001: beside Gilberta
+2.6% ± 0.5 casual, +0.7% ± 0.4 as in the logs, −4.2% ± 0.3 for the six fast rules;
beside Mimino −4.1% ± 0.5 casual. The advice stays: AIC Fieldwork is the one that is
good everywhere. Rossi's Redeemer Gloves for hers are within 0.6% either way.

**Limits:** team-gear.ts keeps five loadouts an operator, chosen alone and with
today's list, which doesn't favour efficiency; the lists that wait weren't searched.

**Next:** worth another look when an operator, a weapon or a set gives Akekuri or the
team Ultimate Gain Efficiency: two lines each on Si and Akekuri is what it takes.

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

## 2026-12-25: Fast lists again after round 129: Liino's, and a plain one beside Gilberta

**Goal:** the two fast lists that round 129's rules had weakened: Liino's in Ink
Melt (−4.1% at 0.3 s) and Gilberta's (nothing at 0.3 s, −4% at 0.45 s).

**Liino in Ink Melt** (0327fa2d): two walks (`neighbour-walk.ts --reactions
0.2,0.3,0.4,0.5`), from the old fast list and from the casual one. The first
one's list is taken: on 96 seeds from 700001, both starts, against the old one
+6.1% at 0.2 s, +5.8% at 0.3, +1.8% at 0.4 and +1.5% at 0.5, complexity 59 → 61.
The other's is stronger from full energy and weaker from none, −2.8% at 0.3 s
over both. For a casual player it deals 2.1% ± 0.7 more than the casual list, at
complexity 66 against 56: under the price of a version to play (0.4% a point),
so not kept.

**Beside Gilberta:** three walks. From the fast list itself: none of 1,370
neighbours kept. From the casual list: 2.3% behind the fast one over the four
reactions. From `-stronger`: 3.6% behind, but **nine rules at complexity 40**
against 64. By the price of a version to play that one wins at every reaction
tried, so it is `-precise` now and the list before it `-precise-stronger`, as the
other lists are named. By hand on it (`efsim rules --forms`): Akekuri's combo
not while her ultimate lasts (complexity 43; without it one check in six failed
at 0.3 s); saving SP for Rossi's battle skill costs 14%. It is worse than the
casual list for a casual player (−4.7%) and as in the logs (−4.8%). With Mimino
in Gilberta's place the same rules deal 34% less than her own list, so they
aren't a rule for the slot.

**The fast list's Combustion condition went** (rule 3; `--guided --rounds 0`
named it): the same DPS at 0.2 to 0.6 s, complexity 64 → 61. The ladder's next
rung, the finish over Rossi's combo, is even at 0.3 s but costs 1.0 to 1.2% at 0.4
and 0.5 s: kept.

**The combo rules weren't an order** (the owner, the same day: "you can't choose the
combo order"). The engine and the core play it so (`combo-queue`: a combo cue holds
only for the oldest icon), and another order of the three combo rules plays the same
fights to the digit; but the page wrote them as rules 1, 2, 3 and 9. Asked again with
that in mind (96 seeds from 31001): all four combos first and without the guard is even
at 0.3 s (−0.2% ± 0.2), +0.5% ± 0.2 at 0.45 s and +0.7% ± 0.3 at 0.6 s, likely because a combo
that waits holds up the queue. So the list is six habits, complexity 40; the pages now
say what a combo line's place means. The check that no press cuts its operator's own
ultimate passes at 0.3 s and fails for a casual player, for whom the list isn't.

**All four ultimates in one window?** (the owner's idea, the same day.) By hand on the
six habits and on the casual list, the other rules left as they are, nothing searched
again; 32 seeds from 31001, both starts. Waiting for all four, the best of six orders:
−10.3% ± 0.6 at 0.3 s (Gilberta, Si, Akekuri, Rossi), −3.5% ± 1.3 casual (Si, Gilberta,
Akekuri, Rossi). Each ultimate of Rossi's then deals about 17% more, but there are 7 in
300 s instead of 10 (hers is ready every 30 s, Si's every 46 s, Akekuri's every 43 s), and
her battle skills deal 23% less; why those do wasn't followed up. Si's, Gilberta's and
Rossi's together only when all three happen to be ready (48 seeds): even at 0.3 s, −1.5%
± 0.7 casual. Not tried: more Ultimate Gain Efficiency on Si and Akekuri, so that the four
come ready together.

**Learned:** a ladder judged at 0.3 s alone passes over what a condition is for at
other reactions; and a walk from the plainest list there is found what none from
the strong ones did.

**Next:** `complexity` counts each "press it when lit" as a rule of its own, though
they are one key and one habit: a list with all four pays for it in every search.

## 2026-12-25: Round 132: what a change breaks, asked for early and found in one run

Goal: seven friction points of rounds 124, 128 and 129 with one theme: what a change breaks shows only in premerge, one
failure at a time, 15 to 30 minutes each.

**Two causes underneath.** What was at risk was only named, in lines of up to 319 test files in the middle of
lint:changed's output, and smoke, the tests that play whole fights, was asked for after a timing rule but not after a
kit or the lean core. And tests of the tools pinned what one fight of today's kits happens to deal, so a right change
turned them red. Of these the ladder's test (tests/rule-searches.test.ts, "has no rung on which its own player cuts an
ultimate short") still depends on today's kits: another change can take its cut away, and it then says so and asks for
another list.

**What was done**

- smoke runs the slot, rule-list and repair tests too, each part to its end whatever failed before (50 → 53 files,
  179 s here at a load of 5).
- lint:changed ends with what is still to run. For a change that moves fights (a timing rule, a kit, the lean core) these are
  always two commands in order: smoke, then `premerge --only test,logs` before the last measure, every failure in one
  run, its passes premerge's. For any other change, the files it reaches without a pass: a few by name, more by that run.
  smoke names the same command, in place of two without the lock.
- The made-up kits' fights about who acts when (600) run at lint:changed for a changed timing rule, compiler or core
  (tests/lean-made-up-fights.test.ts). The file fails at 21c6cb75, the commit round 129 had to undo, and passes at 62a59c1f.
  A quarter of their skills have a channel now, round 129's case: 1,000 fights, one different, as meant.
- repair's test compares with the total of the same code; the ladder's test says when its fight no longer shows the cut.
- ESLint refuses `vi.mock`, whose module stays mocked for the worker's later files; the guard refuses a job started with `&`.
- What a taken jump's frame says stands at the field in both engines, no more: only a teammate's pause reads it as "how
  long ago", so two fields weren't clearer.

**Against the past** (the premerges kept since 2026-12-24, eight red suite runs, 63 min, 12 failing files): smoke as it is
now has 5 of them (search-beams, repair, rule-searches, slot, the synchronized loop) and the `vi.mock` rule prevents one
(rule-searches again). Four of the eight runs would have been green, 30 min. The other 6 (account, policy-combo-cue,
unaided, a pending log, the core's mutations and its random lists) only the early run of both suites finds, all at once.
**Added to an ordinary lint:changed:** nothing; for a changed timing rule, compiler or core about 20 s (32 at a load of 6.5).
Both runs still have to be started by whoever makes the change.

**The code review** found that the last line said nothing of the early run for a kit alone, where nothing names a test,
though six of the twelve files are found by it only; that smoke named other commands for it; that repair's second test took any total;
that no made-up kit had a channel though a doc said so; and `&` in arithmetic and a `case` refused. All fixed. Four faults
put in (a channel's frame in a stop, no channels in the core, the two others) are each noticed.

**Declined**

- A record of the kits each test plays (round 129 point 1a's own suggestion): a hook in both engines, and by name one
  kit already leads to 104 files. The tests that play whole fights are the group that matters.
- A helper that takes the first of several fights that shows a condition (1b): it fits one of the three tests; the other
  two needed another list and another kit.
- One function for the frame a skill is on (point 2b): it moves both engines, and belongs with known model error 9.
- `measure --clean` (point 4): measuring an uncommitted tree is its normal use, and premerge refuses one in seconds. One
  sentence for CLAUDE.md instead: read a commit's answer before the next call.
- New double counts in measure, and its test files by what got worse (round 128 point 1): one episode; the early run has both.
- A script for two test files in a given order, and the files that ran before a failing one (round 128 point 4b, 4c): with `vi.mock`
  refused, no known way is left for one file to reach another but the switches tests/setup-shared-data.ts names.
- premerge running the likely files first and stopping at a red: in the same history about 23 min won and 8 lost, and
  one failure at a time again.

Round 124's points 2 and 5 were done in round 127; the first is carried on here.

**Dead end:** the made-up fights say nothing of round 124's red (they pass at bac1e955): its fault was in the random
lists' cues, which stay in the logs suite (92 s).

**After the merge: the round's own report, points 1 to 3**

- **A commit of docs alone** ran 88 of 448 test files again (2,018 s of file time, tests/slow/lean-mutations.test.ts 733 of
  them), so the early run of both suites was half lost by the journal entry that follows it. Two modules named docs/ for
  nearly every test. A doc named from a module's own place ("../../docs/x.md") is now that one file in the key, as one
  named from the top is, and scripts/edit.ts takes `damagedText` from scripts/damaged-text.ts, which names no doc. Now: 49
  files, 277 s, none of the lean core's.
- **Against a pass kept that should have run again:** three tests on this checkout's own files (tests/test-inputs.test.ts "a
  doc of this checkout, changed": a changed assumptions.md, a file in a scanned folder, a journal entry). And once by hand:
  the 34 tests of the default suite that lost the folder, run in a copy where docs/ held only the two files their keys
  still name. 33 passed; the last failed for the new words of point 3, in its own expectation. The slow five weren't
  run so; they reach docs/ by the same imports.
- **Dead end that showed an old hole:** the same rule for every folder would have taken a scenario for one file, and a
  scenario names its builds' files. Six tests that name a scenario from the top were already so: a changed build left
  them their pass (tests/enemy-attacks.test.ts and catcher-p5.json). An example is now always its folder.
- premerge's step record names the files that failed (`StepRun.failed`), and `friction.ts summary` prints them.
- The made-up fights' last line counts the presses with a jump, a channel and a stop; their test asks that none is 0.

## 2026-12-25: Round 130: the team pages' numbers by script

**Goal** (docs/friction/2026-12-25-round-126-lists-and-pages.md points 1, 2, 4, 7, 8): a changed rule, kit or build costs
machine time for docs/teams/, not a day of hand work, and a page that is out of date says so.

**What there is now.**
- `node scripts/team-pages.ts [<page>…]` plays the cases a page asks for and writes its numbers; `--check` plays nothing
  and says per page what has changed: lists, builds, player, kits, core, 60 s timelines. Premerge prints the check without
  failing on it: a round that changes the engine can't always play the pages. docs/design/rules.md "The team pages' numbers".
- `docs/teams/<page>.forms`: the page's cases, in the notation of `efsim rules --forms` (packages/cli/src/forms.ts,
  docs/design/rules.md "Many lists in one file").
- `neighbour-walk.ts --bare`, and tests/example-list-readers.test.ts: a test that reads an example's rule list has a line
  saying why any list will do. Its first count: 23 files.
- scripts/probes/planning/page-numbers.ts is gone.

**The marker** is an HTML comment right behind the number: `74,527<!--casual logs-->`. GitHub shows nothing of it, in a
table and inside bold too. Behind and not in front, because a line that begins with a comment begins an HTML block.
Weighed: a comment on both sides (twice the noise for nothing, the number's shape finds it); a template beside the page
(two texts, and an edit made on GitHub goes into the one that is overwritten); a side file that finds numbers by the words
around them (breaks when the words change); whole generated tables as in the README (these numbers stand in sentences and
in tables with hand-made columns). The simplest version, round 126's fill script with its templates and list of jobs,
keeps two copies of each page and says nothing when one is stale.

**The proof.** With the code of f60ee752 the script wrote 599 numbers into the five pages. 593 are round 126's to the
digit; the other six differ by one in the last place (three of them a ±), because round 126 rounded printed text a second
time (Kay's page: SP 14.35 as printed became 14.3, 14.4 now; −3.65% became −3.6%, −3.7% now). Rendered with cmark-gfm, GitHub's
own renderer, each page is the same HTML with and without its comments.
After that proof the contribution tables changed: the pages said "both starts", `rules --contribution` counts the full one
alone, and the script now plays both. One share moved by more than a point: casually, Liino's credited share beside Kay
21.3 to 20.2%. No SP number moved by more than 0.1.

**Out of the pages.** A number of an engine older than round 124 can't be made again, so what was measured against one
is out: the column "before the rule" of all five tables of the new lists against the old, which now compare both on
today's rules, and the sentences that gave a gain over it (Estella, Ink Melt and Kay "In short", beside Mimino and beside
Gilberta, Perlica's "lost least by the rule"). What is said above of the rule's cost stands in round 124's and 126's
entries.

**What the script doesn't write**, because it isn't a list played on a team, or was made for one question and stays as old
as it says: the gear sections and gear tables (`efsim gear`, gear-loop, the logs' roster), the sweep of 26 operators and "Everyone else
in the slot" (`efsim slot`'s forerunners), "In which order" to farm, "Why it is so far ahead" (64 seeds before round 128),
payoffs, chains and kit checks of November, the controlled lists of round 118, Mimino's potentials, and ranges and
round figures in sentences.

**The pages on round 129's rules** (its merge defd59c8, and 0327fa2d's new fast list for Liino in Ink Melt), the first
real use: the script printed 47 numbers whose words might no longer fit, and some fifteen sentences and three tables' row orders
were put right by hand. No team, slot or list changed places, but:
- *Ink Melt:* Liino's lead for a fast player +17.7 → +19.7% with her new list (80,344 → 81,809), Akekuri's +10.3 → +9.4%.
  Pressing Wulfgard's ultimate at once now costs a casual player 1.2% ± 0.4, before nothing measurable.
- *Beside Gilberta:* the fast list stays at 0.3 s (101,635) but loses 4% at 0.45 s (101,469 → 97,469; from full bars
  107,198 → 99,351), and three of its rules are worth less: the finish waiting for Rossi's combo (−1.6 → −0.2% ± 0.2), 150 SP
  for Akekuri's battle skill (−3.9 → −0.9%), and no Combustion at 250 SP (nothing at 0.1 to 0.6 s, 128 seeds from 31001).
- *Pogranichnik* is level with Mimino for a fast player (+0.2% ± 0.2), ahead only casually.
- *Perlica controlled* beside Typhoeus: −72.8 → −21.4%, her attack chain put right. The controlled lists of round 118 for
  her and Arcane are no better than the plain one any more.
- Estella's page and Kay's: nothing beyond a few tenths of a percent.
The paragraph on the known error of round 126 is out of all five pages: round 129 fixed it.

**Cost.** All five pages: 27 min in one thread, 15 min as two processes (Si-Mimino-Rossi-Akekuri 10.5, the other four 2.3 to 5.2).
The check: about 5 s.

**Kept rule runs (point 2): counted, not built.** Over the last ten merges that touched the core, the engine or a kit
(rounds 118 to 128) the core's Rust was the same in 5, comments aside; by team page model (14 scenarios), 60 of 140 replays would
have been spared, 43%; over the last 18 merges 116 of 252, 46%. Under the half the point asks for, and nothing in a
round that changes the core, the usual one.

**The code review** found five real errors, all fixed. The first would have cost the most: 128 lines of the .forms files
named a rule by its number alone, so with another list in the example all 22 ablations of two pages still parsed and
`-8` dropped Akekuri's combo under the name `no-akekuri-battle`. Such a line names the rule's presses now
(`-8 Akekuri.b`) and is refused when they differ, and so is a case that plays what its base plays. Then: a page could get the hash of a core
changed while it was played; words edited during a fill were overwritten; `-3.0%` with a keyboard's minus became
`-−3.0%`; a scenario without its start from zero was compared over other starts. A fill also prints the numbers whose
words may no longer fit (another sign, across two standard errors, by more than a point or 1% of a DPS).

**Would a test notice?** Of 20 faults put into the two files, five passed at first (own and credited swapped, the full
start alone, the shares' seeds, a changed start from zero, what the lists compile to). Each has its test now, and so have the review's findings, but for three about what the hashes are made of: the core's
files read once before the first fight and without tries.rs, and the model's names among the kits.

**Dead ends.** Keeping old means in the .forms file so that a gain over an older engine's number could still move with
the new list: machinery for numbers that only grow older. The page's head first called the code uncommitted when only
another page or a doc had changed; it looks at packages/, examples/ and the script now.

## 2026-12-25: Round 129: Liino in Wulfgard's slot, her volley in the air, and what an attack press casts

**Goal:** one unchanged list for Laevatain, Si, Liino and Ardelia lost about
5% over round 128. Is Liino undervalued now, or was she overvalued before?

**She was overvalued: the old number held a press the game doesn't allow.**
The list on 96 seeds from 1001, DPS over 300 s:

| commit | full start | empty start | both |
|---|---|---|---|
| c0ff2190, before | 78,063 | 70,254 | 74,159 |
| 4cdd3d0f, an ultimate's stop holds what its own operator threw | 77,594 | 70,258 | 73,926 |
| 7e611bbd, Yvonne's, Kay's and Zhuang Fangyi's flights | the same | the same | the same |
| d23d3b7c, Liino's battle skill flies | 71,654 | 70,246 | 70,950 |
| a24a95a2, her volley flies; b4067349, now | 71,635 | 70,236 | 70,935 |

The loss is the full start's opening. At 6 s Si's combo stops Liino's clock on
the first frame of her battle skill, and her ultimate started on that same
frame. The battle skill lets no other skill in for its first 90 frames
(cantCastSkill), but in a stop its own frame count is below 0, and the check
reads "from frame 0" as not begun. Since d23d3b7c the ultimate waits for the
battle skill's projectiles instead. The old code with only that check
corrected gives 70,946: today's number. Her flights themselves cost this team
about nothing.

What a list wins back: eight small changes by hand, nothing (-1.7 to -5.0%). A
guided search: +3.2% ± 0.3 on the same seeds (73,231), +3.4% ± 0.4 on 48
fresh ones, by leaving out Liino's ultimate and holding Laevatain's battle
skill while Liino's combo is lit. It gains 11.8% on the full start and loses
5.5% on the empty one.

### What changed

The plan was reviewed before the code; what became of each finding is said
with its part.

**1. Liino's volley (known model error 7).** The game ends the buffs that
launch (`…_animation_hitl` / `hitr`), and nothing in the combo's or the battle
skill's file ends a projectile. In the logs a volley in the air comes: five
combos and one end of her stance fell between launch and landing (2495
44.60 s, 9c6e 46.85, a1aa 50.00, d774 97.88, d7fb 14.01; 2ca3 50.60), and 19 or
20 hits landed after the press.

- Each tick now gives her a buff `volley_launching`; 28 frames later (the
  middle of the launches at 24 to 33) the six hits leave if it is still on. Her
  combo and the stance's end end it. `cancelHits` is gone from both engines, the
  compiler and the schema: she was its only user. The log check reads a tick
  from its first hit less the trigger's delay.
- *Finding: let the buff end with the cast (`endsWithCast`), without her combo's
  trigger.* Not done: it would also drop the volley of a tick inside her combo,
  when the stance resumes at the combo's frame 67. The logs have those: first
  hits 86 to 99 frames after the combo's start, where a tick at the resume can't
  hit before 106 (bdf2 10.87 s, 4bfc 38.90 and 124.97, 9847 99.03, a7a7 20.87).
- A pre-fight press leaves out its delayed hits too (replayrun.ts
  `withCastBeforeLog`): five logs had a volley in their first two seconds, from
  a tick before the fight, that none of them shows.
- The log check: seven volleys land that didn't before. One is in its log (2ca3
  50.60 s, all six hits). The other six aren't: 4d60's tick is some 16 frames
  early in the replay, 9847's log lacks the hits before the cut too, 4360's has
  one hit of the six before it; 9c6e 29.60 s, af7c 24.50 and 8bca 68.40 are
  unexplained. Four of the six are at her ultimate: whether a shot in the air
  outlives her own ultimate is open for her (open-problems).

**2. A channel that lets no skill start, in a stop.** The cause was wider than
the plan's "below 0" (the review): a stop moves the running skill's start by all
it takes at once, so its frame falls back and climbs again. A channel just begun
let a skill in, one long over shut again. Both engines now add what the running
stops are still to take: no field stored, exact inside a slow-down too. An
operator's own hit-stop isn't among those; only an ultimate starts inside one,
and of the skills with such a channel only ultimates have one
(tests/skill-timing-data.test.ts). Alone it moves no log and no unaided fight,
and the example teams by at most 0.08%, within their noise. Jumps and windows
still read the fallen-back frame: known model error 9. The code review found
that a stop also moved the jumps its skill had already taken, so it counted as
not jumped inside the stop, both ways wrong (Ardelia's and Purrchena's ultimates
can meet it). Leaving the jump's frame where it was mends that but lets a
teammate attack a stop's length too early, whose pause counts from the jump
(`lean.ts random --made-up --paths` found it, seed 242); so the jump still moves
with the skill's start, and the frame the skill is on is read as much later as
the stops are still to take. Both forms mend the same cells of the review's
1,152 (46 left, all slow-downs that aren't a full stop). No log and
no unaided fight moves with it.

**3. Perlica's chain (known model error 3).** The plan's field is not needed (the
review): no attack is free before the game keeps its next step's input
(ComboCacheAction), which a test holds over every kit. So the chain's first next
step holds attack 1 off from the cast on, a later choice of step from its window
as before. Perlica alone in 60 s: 121 first attacks before, 18 chains now; every
other operator's chain is unchanged to the frame.

**4. Projectiles that landed on their launch frame.** `efsim kit-census` lists
them; docs/kit-process.md has the step; each flight is from
scripts/probes/timing/flight-times.ts.

| kit hit | launch | flight in the logs (frames) | casts, logs | |
|---|---|---|---|---|
| Rossi's wolves | 230 | 12 to 13 | 34, 15 | changed |
| Laevatain's attack 4 | 12, 19 | 3 | 86, 15 | changed |
| Estella's battle skill | 21 | 1 | 23, 6 | within the grain, noted |
| Wulfgard's battle shots | 6, 23 | 4, 3 | 15 and 16, 5 | within the grain, noted |
| Ardelia's attack 3 | | at least 4 | 41, 9 | not settled |
| Mimino's ultimate | | about 4 | 5, 3 | not settled |
| Xaihi's attack 4 | | at least 3 | 62, 12 | not settled |

The attack chains of Perlica, Gilberta, Mimino and Wulfgard can't be measured:
every step flies, so nothing marks the cast. Akekuri, Si and Arcane have no such
hit. Zhuang Fangyi's attack 2 stays held back. Each change alone in the log
check: Rossi, 2 hold-outs better and none worse, their stage fights' mean error
4.1 → 3.9%, the unaided mean −20.5 → −20.6%; Laevatain, no verdict moved,
unaided −20.6 → −20.7%.

**Parts 1 to 3 together in the log check:** one development log better, two
worse, one mixed, one hold-out worse, the development ones by 0.1 to 0.3 points;
every group's mean the same but the several-targets one, 3.3 → 3.2%; the unaided
mean −20.7 → −20.6%.

**The whole round against main with round 126** (f60ee752): development 1 log
better, 2 worse, 1 mixed; hold-outs 2 better, 1 worse, their stage fights 4.1 →
3.9%; several targets 3.3 → 3.2%, the other groups the same; the unaided mean
−20.5 → −20.6%, mean size 20.9 → 21.1%. The example teams, both starts, 32
seeds: Ink Melt +1.4% ± 0.6, Si-Mimino-Rossi-Akekuri +1.1% ± 0.3, the other
three within their noise. The pages' main lists, both starts, 96 seeds from
600001: all within 1.3% but one, **Ink Melt's fast list with Liino, 80,913 →
77,564 (−4.1% ± 0.4)**. All of that is Laevatain's attack 4 landing 3 frames
later: the list was tuned on one narrow loop, and now falls out of step (the
spread over reaction delays 910 → 4,206 DPS, Si's combos 2.4 → 2.0 a minute,
the ultimates less often inside the Stagger). A list to search again, not a
kit's fault; the casual list with Liino is unmoved (+0.2% ± 0.5).

Tests moved with a cause (three more took another list or left the flight out, for
what they check needs a fight that shows it): tests/search.test.ts's ranking by damage alone
finds a rotation 3% worse with its beam of 8 (the old one still totals the same,
and the default ranking finds it); in 9c6e the replay fires one volley where it
had made two, 3 frames apart, of one logged volley.

**Found and left:** 100 kit hits are `detached` with no launch, so no cut drops
them before they leave (known model error 8). The logs' late hits after a combo
(0.6 to 1.2 s) look like the export's batches in a stop, which nothing here
decides.

## 2026-12-25: Round 126: every team's list again, for one ultimate at a time

**Goal:** since round 124 an ultimate waits until another operator's is over.
Every list was found when they could overlap, so no two teams could be
compared fairly.

**Done:** the six teams of docs/teams/ and the stand-ins for Mimino's and
Wulfgard's slots have new lists; all numbers of the pages come from one
commit, 512 seeds nothing was chosen on, today's builds. DPS over 300 s,
both starts, before the rule → the old list under it → the new one:

| Team | casual | fast (0.3 s) |
|---|---|---|
| Si, Gilberta, Rossi, Akekuri | 76,783 → 74,747 → 75,209 | 92,819 → 77,163 → 102,227 |
| Typhoeus, Arcane, Liino, Kay | 72,548 → 72,199 → 74,527 | 91,015 → 87,533 → 93,452 |
| Si, Mimino, Rossi, Akekuri | 69,146 → 67,032 → 66,791 | 82,698 → 78,082 → 88,276 |
| Typhoeus, Arcane, Liino, Perlica | 63,499 → 63,162 → 63,162 | 79,585 → 79,226 → 79,281 |
| Estella, Si, Akekuri, Arcane | 43,483 → 43,390 → 43,563 | 52,764 → 51,120 → 53,258 |
| Ink Melt | 50,355 → 50,233 → 58,947 | 56,375 → 55,362 → 68,274 |

**What the lists have in common.** The support's ultimate goes first and the
damage dealer's waits for it: Gilberta's field before Rossi's, Si's before
Laevatain's. Gilberta's precise list gained most, its field now lies over
nearly all of Rossi's ultimate. Where ultimates chained freely before, the
old lists let one fire into the other's stop and arrive late.

**Decisions**

- *Forms by hand first, then a search from the best.* A guided search from
  the old list stayed near it; plain forms with an answer to the new rule,
  and a walk over every small change from the best (neighbour-walk), went
  further and ended simpler.
- *Precise lists are judged at 0.2 to 0.5 s*, not at 0.3 s alone: some tuned
  at 0.3 s fell apart at 0.45 s.
- *The casual list where both do about as well.* Ink Melt keeps one list for
  both players.
- *Not searched again:* the Endministrator's team (replaced) and the INT
  loadout, which plays the team's casual list.

**On the way**

- The owner's 5-star weapons are at full dupes and Wulfgard is P5: Star of
  Tomorrow and Rational Farewell at 9/9/9 in the examples, a commit of its
  own. No list lost to a small change by it (788 and 869 tried for Mimino).
- Round 128 (what an operator has thrown stands still in their own ultimate's
  stop) moved no list by more than 1.7%. Searched once more under it: Perlica's
  fast list, and the four for Wulfgard's slot, each with the same walk (Rational
  Farewell, Star of Tomorrow, Akekuri, Liino, casual and fast). Only Liino's
  fast one gained enough to change (+3.8% at 0.3 s).
- The 20 s rotation of Si, Laevatain, Liino and Gilberta, searched again:
  2,364,563 against 1,487,477 for the repaired one.
- A known error stays in the numbers (round 129: a press on the first frame of
  a skill that forbids it, inside a combo's slow-down); the pages say how much
  it moves. No list opens with such a press.
- tests/slot.test.ts read the examples' lists and broke with them; it reads
  fixed ones now.

**Dead ends:** a mental timer of 20 s in Mimino's list (too much to ask of a
player); a second casual walk for Ink Melt, no better; one more for its new
builds, +1.4% casual but −3.5% at 0.3 s, left out.

**Next:** the gear loop with these lists; `efsim slot` for the pages' other
slots.

## 2026-12-25: Round 128: why the unaided simulation refuses what players pressed

**Goal:** played by its own rules, the simulation deals 21.3% less than the
97 logged fights. Which rule refuses or delays what the game let players do?

**What came out:** no single wrong rule. The refused presses, sorted by cause
(open-problems "Round 128: which refusals cost, and why"), split into nine
kinds of shut window, and each of the largest single losses is its own
fight's story. Three things were wrong in the engine or the kits, and a
stage's rule was missing:

- *An ultimate's stop holds what its own operator has thrown.* A projectile
  in the air, a bomb on its fuse went on through its caster's own
  stop, up to two seconds early. The logs: of 151 hits due inside such a stop
  149 come after it. In both engines; reviewed, the findings in a commit of
  their own.
- *Projectiles that fly.* The data has a projectile's launch and no speed, so
  some kits landed them at launch. Measured from casts whose start something
  else gives: Yvonne's, Kay's and Zhuang Fangyi's attack 3, Liino's battle
  skill (her stance itself comes at the data's frame 15).
- *Tower 22's extra Stagger* (5 for each skill hit) is read from its stage.

**Numbers.** The unaided mean, all of it together: −21.3 → −20.5% (mean size
21.9 → 20.9), 47 of 97 fights moved; the own stop alone −21.1. Most comes from
three fights: 5082 −71.0 → −41.8% by Yvonne's flight, Tower 22's two −23.0 →
−7.1%; Liino alone moves nothing. So the question's gap stands nearly whole.
The log check: verified logs 82.8 → 83.7% plain, development as before (85.0% plain, mean error 1.2%, 9 logs
better and 5 worse). **The hold-outs: plain 75.3% → 75.6%, but the mean error 2.6 →
2.9%:** all from the stage fights (3.5 → 4.1%), with the own stop. It stays, for
the logs decide it 149 to 2; what goes wrong there isn't known.
Teams (32 seeds, against the base): five of five within the noise, four of them
lower by 0.4% (± 0.3 to 0.4).

**Two examples repaired** for the own stop, which cost them presses: Estella
3,548,272 → 3,529,716, Si-Laevatain-Liino-Gilberta 2,054,729 → 1,486,642. The
second is a hand-made timeline that lost a chain of steps, not a team that
got weaker: it wants a new search.

**How much of the 21% is a simulation's own error?** Perhaps 3 to 6 points,
an estimate and no measurement; the rest is replaying a log (a press placed a
few frames before our gate opens costs its fight 10 to 30 points, and all that
follows). Team comparisons suffer from the first only.

**Dead ends:**
- Zhuang Fangyi's attack 2 flies too (58 casts, 22 frames), but the hold-outs
  get worse by it (plain 75.3 → 74.9%, mean error 2.9 → 3.5%). 154 altered copies
  of her development fights don't show why: totals within 0.4 points, the
  ultimates the same. Held back on the hold-outs' word alone
  (docs/tried/2026-12-25-zhuangfy-attack2-flight.diff).
- Two tail rules beside the own stop, dropped with their diffs.
- A combo trigger kept in the cooldown's last half second: +3.7 points in one half
  of the fights, −27.0 in the other.
- Arcane's fourth attack hits twice while Si's Inksoul is out, against the
  skill's text, in 30 of 43 casts. Neither the time in the Inksoul nor who is
  controlled separates them, so no kit change: in-game-tests.md "Oddities to
  think about with the owner" 5.


**Three checks that were right:** Liino's change had cost 8915 a press, for the
replay recognised a press by its first hit only; it now reads what the cast
itself gives, too. And the negative control went over its bound in 0eef: her stance's
volley, which I had written off as unmeasurable, flies 15 frames as her waves
do, and without that the replay missed it. It has its flight now; one already in
the air is still dropped by her combo (open-problems "Known model errors" 7).
Last, the double-count screen found the check trying Yvonne's talent DMG on a
shot already flying; the kit now names the Final Strike it belongs to, as the
game's data does.

**An older fault the premerge met:** tests/slot.test.ts left its stand-in for the
example checks in its worker, and tests/rule-searches.test.ts failed six tests
whenever it ran there next, at the base too. It gives them back now.

**A lesson:** a landing frame taken from the placement confirms itself, for the
placement puts the cast where the kit's frame says. A flight can only be measured from
a cast whose start something else gives.
