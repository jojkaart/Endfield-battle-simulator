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
