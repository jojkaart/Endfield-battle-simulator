# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 483 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-25: Round 127: tools for a timing change, and answers that know a file came later

**Goal:** share 3 of the backlog after round 110 (themes 18 to 22) and points
2, 5 and 6 of round 124's report: tools that cost rounds time, and one kept
answer that could be wrong.

**The one about right answers.** A measure keeps each log's answer under a
key of the code and the data's pins. A listed game file that wasn't fetched
yet read as absent, and the key didn't say so. Shown on a small case: with 52
listed files moved away the key was the same (5ec47f418a98) and the wrong
answer came back after the files did. The keys of kept answers and of test
passes now hold which listed globs aren't fetched. Nothing kept so far is
known to be wrong, and with every file there the keys are the old ones.

**What else changed:**
- *A timing change's quick tests* (theme 18, point 2): `lint:changed` says at
  each commit which of smoke's files have no pass at this code. Round 124
  learned it from a premerge, 18 minutes in.
- *A fight that never ends* (theme 19) is refused with its frame, and measure
  names a job past five minutes.
- *A moved snapshot* (theme 20) says the command that writes it alone.
- *Tests and example lists* (theme 21): both suites were played with another
  list for all five teams and another rotation for seven examples. Beside the
  snapshot five tests failed, far fewer than the reports suggested; they read
  fixed lists now. Round 126, which searches all lists again, should meet the
  snapshot and the examples' own checks alone.
- *team-ab* (theme 22) got simpler: its one-seed check saved minutes on the
  old engine, saves none on the lean core, and had called teams unchanged
  whose fights moved on other seeds.

**Decisions:** three themes asked for new options (`snapshots:update
--kits`, team-ab `--variant-patch`, a register of the tests that read
examples). None was built: an existing command does the first two, and the
third would keep a list of files to guard five tests. Eight options went
(team-ab's `--identity-only`, `--force`, `--phase`, `--moved`; measure's
`--patch-edits` and `--variant-edits`, unaided's `--against-edits`,
unaided-at's `--edits`).

**Not a loosened check:** the comparison of the two engines asked for more
than 1,500 landings to know that a whole fight was compared; one list of the
Estella team lands 1,485. It asks now for what it meant: a last hit in the
fight's last ten seconds.

**What the review found:** of the five places that read "not fetched", four
had no test, and `--expect` by a failure's message excused every stopped
example at once. The first have tests (the five faults put in again are
noticed), the second takes the message only with its file.

## 2026-12-25: Round 125: efsim slot, who fits this slot of the team

**Goal.** The plan of [the entry before](journal/2026-12-25-04-round-125-the-plan-efsim-slot-who-fits-this-slot-of-the-team.md)
built: one command for "who would be better here?".

**Done.** `efsim slot` (cli slot.ts; docs/design/rules.md "Who fits this slot"), with the owner's 30 operators
in examples/roster.json. The guided search, `SearchRuns`, the example checks and `rulesTable` are used as they were.
In guided.ts, whether a search's list is refused is now said in one place, and `keptList` gives the list to go on with.

**The proof**, on the two slots answered by hand, with every list known for them kept out of the command's sight: the
rows were 3.5% short of the best known at most (Pogranichnik beside Si), and beat it for Akekuri, Arcane, Wulfgard and
nobody in Ink Melt and for Arcane beside Si. Whole roster: 42 min on Ink Melt, 36 on the Si team for the casual player. The order at the top is the
hand-made one: Liino, Akekuri, then Perlica above Gilberta, whose hand-made list had been the weak one; Gilberta, then
Pogranichnik. No team page quotes these yet: round 124 may change a rule on ultimates that overlap.

**What the first full runs showed**, both mended before the second:
- A refused search went back to its input as written, without the guards the search itself had put in so that no press cuts
  an ultimate short. Liino's list beside Si came back failing the example checks.
- The second search often began with the first one's start in other words (a rule elsewhere, a condition that never
  matters). A start is now told by what it deals, seed by seed.

**What the review found**, mended in one pass, both tables made again from the kept lists (searched nothing anew):
- The search can sell DPS for plainness, and a row had only what was found: Arcane beside Si 62,591 for a list 48 points
  plainer. Each row now keeps what its searches began with too, with the guards the search gave it where it cut an
  ultimate short. Keeping the bare start wasn't enough: hers fails the example checks. Her row is 66,560 (−0.4% on
  Mimino, before −6.3%). Six other rows moved by −2.2 to +0.8%: 32 seeds choose between a row's lists, and two that are
  close can come out either way (Chen Qianyu beside Si went down, Da Pan up). Nobody at the top changed place.
- A folder gone on with under other code said nothing; each list now names the code that found it, and the report counts them.
- The ladder of a refused search began at its input without the guards.
- Five faults no test noticed (the choice's seeds, the example checks' player and second start, the table's player, who
  can't be played); each has a test now.

**Worth knowing.** On a finished list a guided search mostly keeps nothing (Si team, first pass: 25 of 28), so the row is
the list carried over; it is the pool and the second search that find more. And the search may sell DPS for plainness:
Arcane's list beside Si lost 5% for 48 points of complexity. The table shows both numbers, and the row plays the stronger.

**Not found by a test, older than this round:** in tests/lean-rulefight.test.ts "names no press after which nothing would
have read the buff, though it ends it" passes with its own rule broken; another test of the file notices.

**Not done:** both players in one run (one a run, as settled), a cheap first pass that drops candidates (Da Pan was 21st
of 28 after the first pass on Ink Melt and is 12th at the end).

## 2026-12-25: Round 124: a team's ultimates stop time one after the other

**Goal:** the review of the ultimate-event rule asked what a second ultimate
does while the first one's time stop runs. The engine let both run at once;
18 pairs in the development logs were placed so.

**What the logs say:** the second starts when the first's cinematic has
ended, mostly the length of its stop. Read by hand, all but two of the pairs
that can be judged have room for both in turn. 2ca3's Kay and Typhoeus (15.8 s) are 1.1 s short, in a
log with more stops nobody explains; e82d's three are 0.3 s short by the
stops and 0.06 s by the cinematics, the one log that tells the two apart.
Where one ultimate stands by its own hit and the other's place follows from
its own, the log is quiet there within 0.1 s in 8 of 13 pairs, against 14 of
100 by chance. The table, pair by pair:
[ultimate-in-stop](design/assumptions.md#ultimate-in-stop).

**Done**

- **Both engines:** an ultimate starts only once no ultimate's cinematic runs
  (`ultimate-in-stop`, `waits`; its length from the data, UltimateShowAction).
  Combos and the rest start inside one as before: 59 combos in the logs do. A
  replayed fight has its starts from the log and asks nothing.
- **The player:** who has noticed the ready ultimate presses it as that ends,
  and one that gets ready meanwhile is noticed as ever. The first
  version let him notice it anew: a median 1.9 s in the `logs` profile, where
  the logs show about 0.2, and 13–14% off the casual Si lists.
- **The placement** (logcasts.ts turnsBefore): a pair still over each other
  is put in turn where the log leaves the first its one place, chains from the
  last back. Seven of the 24 pairs on the list.
- **A late hit no longer makes a second ultimate:** 11 of Liino's 43 placed
  ultimates and two of Snowshine's were late hits of their last one, held by
  the stop of the teammate pressed after her. Such a landing joins the cast
  before it when a new one would start inside the kit's cooldown. Six more
  overlapping pairs go; one log moves.
- **The unaided run** makes a dive the log shows by its value at its own
  frame, and names the gate that holds an ultimate.

**What it moves:** the lists that chain ultimates lose, some a lot, because
their buffs overlapped for less time than the game gives (the numbers are in
the round's hand-back; the lists are being searched again). Four example
timelines stopped playing: three are the best of 96 60 s runs of their own
list now, si-laevatain-liino-gilberta is repaired.

**The unaided simulation** gets a little worse on the mean, −20.9 → −21.3%
over 97 fights since the round's first part. The largest losses are 4a64,
b6aa and dbae: the placement still leaves two ultimates over each other
there, so the second waits in the simulation where the placed log has it
earlier, and what follows is lost (4a64: 44 hits past the log's end). All
three fit in turn by hand; where each should stand is in
[open-problems](open-problems.md), "Ultimates still over each other".
2ca3 loses 3.6 points on the pair that doesn't fit.

**The example lists** (32 seeds, both starts, against the first part): Ink
Melt −5.5% ± 0.6, Si-Mimino-Rossi-Akekuri −4.7% ± 0.4, Typhoeus-Kay −3.6% ±
0.5, Estella −2.2% ± 0.4, Typhoeus-Perlica +0.1% ± 0.3. They were searched
when ultimates could overlap; new searches come next.

**The timeline search** (`efsim search`, not the rule lists) finds the better
order of two ultimates less reliably now; what it returns, the best of three
widths, still holds. Its strict bound stays on the old reading, the new case
has a bound of its own ([open-problems](open-problems.md), "The timeline
search").

**A finding that didn't hold:** three tight chains with Arcane seemed to fit
only by her cinematic. In one she plays her second ultimate, whose cinematic
is as long as its stop, and one fits both ways; e82d is the only one left.

**Dead end:** `overlaps` can't be scored beside `waits`: the placement had
been built to fit it.

## 2026-12-25: Round 125, the plan: efsim slot, who fits this slot of the team

**For whom.** The owner asks "who would be better here?" about a team; by hand each answer took most of a day. `efsim
slot <scenario> <rules> --slot Wulfgard [--with Liino,Akekuri] [--player casual|tight] [--out <dir>]` prints, per
player (both by default), who, DPS, against the incumbent ± its error, the places it could hold, complexity, the list's file.

**Parts.** Nothing is replaced; `guidedSearch`, `SearchRuns`, `compareGuided` and `teamCases` are used as they are.
- packages/cli/src/commands/slot.ts: options, usage, refusals.
- packages/cli/src/slot.ts: `inSlot` (the team), `carried` (the list), the run, the table.
- examples/roster.json: the owner's 30 operators, `{"Akekuri": {"whose": "owner", "build": {…}}, …}`, the build as in
  schemas/build.schema.json. `whose` is `owner`, `example` (a committed team's build) or `default` (`note` says of what: the
  `-p5.json` file, a 6★ at P0; five whose files have no T4 gear take a loadout from the development logs). The table marks a
  default. The incumbent's and the teammates' builds are the scenario's.

**The team.** The build put in place; start energy, control, combo priority and an enemy action's target go from the
incumbent to the newcomer. With nobody there they go, and control passes to the first who is left.

**The list** (`carried(list, from, to, battle)`). The incumbent's cues and presses become the newcomer's; what only the
incumbent has (a state, a stack, what a button shows) reads as never there and the condition is simplified. Added if
missing: the newcomer's ultimate when ready, and every combo of the team when lit. The battle skill four ways: as the
incumbent's, never, at 200 SP, once in 20 s. The best on 16 seeds and both starts is searched.

**The run**, the same for everyone, the incumbent and nobody too:
1. A guided search from the best start.
2. A second one from the best of the *others'* found lists, carried over.
3. Of the two lists the better one on seeds neither searched on (`compareGuided`, from 3001).
4. All of them on 64 seeds from 9001, which chose nothing, both starts, paired against the incumbent.

**The error** is the seeds' and the search's. Two searches for one operator end apart; the root mean square of that over
all rows is one search's error. Rows closer than twice the sum can't be told apart, and each says its places ("1–3").

**Measured with a prototype** (scratch, code of 635e9ae3, 64 seeds, DPS). It took step 2's start from two searches a row,
not one, so the command may do a little worse. "By hand" is the team page's, on other seeds and earlier code.

| Ink Melt, tight | step 1 | step 2 | by hand | Si team, casual | step 1 | step 2 | by hand |
|---|---|---|---|---|---|---|---|
| Liino | 71,349 | 76,979 | 73,436 | Gilberta | 77,537 | 77,489 | 76,322 |
| Perlica | 69,736 | 71,983 | 63,235 | Pogranichnik | 68,543 | 70,323 | 72,142 |
| Akekuri | 64,769 | 70,440 | 71,156 | Perlica | 68,336 | 68,336 | 69,054 |
| Gilberta | 67,257 | 62,337 | 67,053 | *Mimino* | 65,173 | 66,315 | 65,628 |
| *Wulfgard* | 60,055 | 63,591 | 62,829 | Arcane | 62,591 | 62,591 | 65,088 |
| Antal | 54,608 | 61,941 | 59,745 | nobody | 56,812 | 57,318 | |
| Arcane | 57,750 | 58,061 | 58,470 | | | | |
| nobody | 53,836 | 52,160 | 55,422 | | | | |

- One search's error is 5.0% on Ink Melt and 0.9% on the Si team (where some searches ended on the same list, so that is
  a lower bound). The hand tables' ± 0.6 was the seeds' alone.
- **No cheap first pass.** Before any search Liino was level with Wulfgard, and Gilberta behind Rossi: the starts would
  drop good ones. Nor does step 1 alone settle it: Antal gained 13% in step 2, Wulfgard 6%.
- **Time**: 12 to 95 s of one thread a search, 50 s on average (tight, Ink Melt) and 36 s (casual, Si team). So `--with`
  two names is about 12 minutes for both players, and the whole roster (28 rows, two searches each) about 50 minutes tight
  and 35 casual: an extrapolation, the 20 others weren't searched.

**Long runs.** One thread, no lock. Each found list is a file in `--out` at once; run again, only what is missing is
searched, and every DPS is played afresh. A folder of another question (`asked.json`: scenario, list, builds) is refused.
Progress and the time left go to stderr.

**The simplest version considered**: a name swap and one search each. Half the time, but it leaves the 5% above, and a
swapped name fails on a list that reads the incumbent's state or button. Left out: a ladder a row (the output names the
command for the chosen one), gear searches for the stand-ins, worker threads.

**Proof.** Tests: `carried` on made-up lists (states, `not`, `any`, sets, sequences, nobody, a missing combo), `inSlot`,
the roster (schema, four gear pieces, the owner's potentials, the six they lack), the error and places on made-up numbers, a
stopped run taken up again giving the same table. Against both hand-made answers: each list beside the committed hand-made
one on the same 64 seeds, behind by no more than twice the search's error; and the same order wherever the hand table's gap
is over twice the combined error. Then the whole roster once on Ink Melt, for the time.

**The prototype wouldn't pass that yet.** On the Si team Arcane ends 3.8% behind her hand-made list and Pogranichnik 2.5%,
more than twice 0.9%: there two searches agree with each other and both miss, so the error as defined is too small. On Ink
Melt Perlica is ahead of Akekuri, by hand 11% behind (hers by hand was one search). The reviewer's view is wanted: a floor
under the error from such misses, or a third start for everyone, half as much time again.

**Mimino is P5** (the owner), in the roster and since this plan in the 11 scenarios that had her at P0. The prototype's Si
rows and the hand-made ones were played with her at P0; P5 is worth 1.55% ± 0.52 to her casual list (66,051 → 67,075, 128
seeds) and 2.15% ± 0.19 to her precise one (78,570 → 80,257).

**The plan's review: go, in a simpler shape.** What changed, a line a finding; these replace what is said above.
- **One step done twice, all rows at the same point**, in place of steps 1 to 4. A pool: the given list, others handed in
  (`--lists`), those found so far, each in the four battle-skill ways. A guided search from the best start on 16 seeds
  that this row hasn't searched. What it finds joins the pool, and once more. Then the best list that passes the example
  checks, on fresh seeds, through `rulesTable`.
- **No start is searched twice.** A search that keeps nothing gives back its start: two of the Si team's rows had an
  "error" of 0 that way, and with `--with Liino,Akekuri` Akekuri would have got her first start again (64,769 for 70,440).
- **`carried` crosses a condition out and keeps the press.** Dropping the rule lost Rossi's ultimate from the Si list when
  Akekuri leaves (Gilberta there: 38,418 against 55,461 at the start), Rossi's battle skill when Si does, Arcane's
  ultimate when Kay does. A press that asks for what the button shows is kept too, without asking.
- **No error of the run's own.** Two searches that agree can both miss. One measured margin, 5%, a constant with its
  evidence: below it "can't tell". The output says that found lists fell up to 5% short of the best known.
- **A refused or unconfirmed list** gives way to its input, as `writeGuided` has it.
- **The proof** is each row's shortfall against the best list known for it on the same seeds, not the hand table's order
  (Perlica's hand-made list was the miss there); the committed variants stay out of the pool.
- Settled: one player a run (`--player`, as `rules`); rows and lists by DPS, complexity beside it, the search's price as
  ever; roster.json points at the file that has a build and writes one out only where none does, with a `note` for a
  default; a controlled incumbent's place is tried with each of the new team controlled; Laevatain's row says why it is
  odd. No third start and no battle skill after a combo: the review measured both, neither is worth it.
- `carried` and the search from a list are plain functions, for a table of what each operator is worth.

## 2026-12-25: Round 124: Liino's combo lights in Vocalist Stance only; the first causes again

Goal: the icon queue's refused presses in the unaided runs (Arclight,
Liino), and the Finishers' count.

- **A new sign of an icon that isn't there.** Two icons come up on one
  frame, one is pressed and the other stays: the one that stays should be
  the later in the order the fight's other such pairs show. Over the
  development logs 8 do and 27 don't. Ten of the 27 are Liino's, 8 of them
  in 4bfc and 9d9b; without her Cosmovoice windows those two have 2.
- **Decided: kit assumption liino-combo-cosmovoice is `vocalist-only`**
  (docs/in-game-tests.md test 129 says on what; the lead's decision). No
  verdict of the log check or the hold-outs moves. The 28 unaided fights
  with her −20.6 → −17.4%.
- **What it costs the teams with her** (32 seeds, both starts): the Kay
  team's list −1.56% ± 0.51 (92,414 → 90,976), the Perlica team's −1.41%
  ± 0.27 (80,469 → 79,330); their casual lists −0.3 to −1.0% (128 seeds).
  Every one of these lists has one rule for her combo, on its icon, so
  none is broken by it. Their pages' tables are of before.
- The Perlica team's 60 s example lost its one combo of hers in
  Cosmovoice: 5,412,799 → 5,371,793.
- **The Finishers on an enemy not Staggered yet: 22 → 14**, by the bosses'
  weakness values: late Staggers, no rule of their own.
- **Not explained:** the other 17, of them Tangtang's 6 and Perlica's 5.
  Perlica's come from both of Zhuang Fangyi's attacks that light her
  combo; the same attacks' windows are pressed elsewhere (36 of 45).
  Arclight's queue-held presses have no such sign of their own.
- **Dead end that led on:** the overlapping ultimates' stops, "held for
  both or for their union?": the logs say they don't overlap at all; the
  rule is the round's second part.

## 2026-12-25: Round 124: an ultimate logged after another operator's stop

Goal: f00d's unaided run was −30.9%; its first cause was Laevatain's
ultimate, placed 2 s late.

- **The rule** (packages/logs ultimateevent.ts `ultimateEventRead`): a
  hitless ultimate's cast event is its press or its stop's end. Where
  another's stop covers half of its own, it was always read as the press.
  Now, where that other stop has ended and a teammate's hit comes well
  inside the stop a start at the event would make, it is the stop's end.
- **Against round 41's dropped diff**
  (docs/tried/2026-12-04-ultimate-event-press-over-hit.diff): that one
  read events still inside the other stop the same way (dbae's Xaihi).
  They show the same evidence and are read wrongly still; the placement
  then moves Liino's stop to where her beats refute it, so they stay out.
- **Moved, 2 casts of the development logs:** f00d 60.78 s, plain 855 →
  870, unaided −30.9 → −7.3%, an ultimate 140 energy short no longer is,
  Twilight on its own clock now has the kit's 15 s inside. 04d4 139.87 s,
  plain 919 → 920, but landings of triggers, statuses and teammates' own
  that the log lacks 13 → 15, and Snowshine's hit at 140.06 s reads 603
  for 507, as Purrchena's projectile now lands 0.3 s early (at 358.52 s
  too). The hold-outs unchanged.
- **What it uncovered:** f00d's damage 0.1 → −0.5%, one burst of Si's.
  About 2 s of hold is missing before 65.6 s, near the 1.93 s during which
  the two ultimates' stops overlap (docs/open-problems.md "f00d's clocks").
- The review (another agent) found that a start clamped to the other
  stop's start let the new stop run past the event; fixed with a made-up
  case as a test. The older branch beside it (logged at the other stop's
  end) did the same and takes the same fix: one cast, 4d60's Zhuang Fangyi
  at 157.42 s, plain 989 → 991, damage +1.7 → +1.5%; no other development
  log and no hold-out moves.
