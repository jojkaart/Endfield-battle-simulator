# Rotations explained

Hand-built rotations, such as those on [datafield.cc](https://datafield.cc), say what to press and seldom why. The owner
(2026-12-30) remembers a rotation by its purpose, not by rote. So here is what each part of one is for, as the simulator
tells it.

**How.** `scripts/probes/datafield/play.ts … --explain` plays the rotation, then plays it again once for every step with that step left
out and the others at the moments they had. What the team then loses, which later steps lose it, and through which buff or
state, is what the step was for. The percentages below are the share of the whole rotation's damage lost that way. They overlap (two
parts that need each other each show the loss of both), so they don't add up. They also don't say what a rotation made without the step
would do, only what this one uses it for.

## Typhoeus, Perlica, Liino, Arcane

The site's best rotation for these four, 66 s against one boss with one Stagger. Here it deals 98% of the site's total and every step
plays. Arcane has more Will than Intellect, as in the owner's build; the trick with her combo needs that.

**The idea: 56% of the damage is Typhoeus's nine shots in the last eight seconds.** Everything before them prepares three things
and saves SP:

1. four Hunting Arrows in hand (she starts the fight with four, so this means having them again),
2. a full-strength Corrosion on the enemy,
3. Nature on the enemy for her shots to eat.

Then the buffs go up and she shoots.

| When | What happens | What it is for | Lost without it |
|---|---|---|---|
| 0–1 s | Liino's stance; Perlica's skill, then Arcane's combo | The skill puts one Electric on the enemy. That lights Arcane's combo, which copies whatever element lit it: a second Electric. The stance is what lets Liino's combo light later | 4% (stance), 11% (Perlica) |
| 3–7 s | A Final Strike, Perlica's combo, Liino's combo | A chain: the Final Strike lights Perlica's combo, whose Electrification lights Liino's. **Liino's combos do next to no damage; they are energy for her ultimate** | 34 of her energy each |
| 6–13 s | Typhoeus's first volley, then her combo | **A free volley.** She starts the fight with four arrows and four Signs. Each shot gives a Sign, so the volley ends at 8 and her combo pays the four arrows back. It prepares nothing: without volley and combo she would simply still have her first four. The combo is what matters once the arrows are spent, as the last volley needs them | 9% (volley and combo both), 26% (the combo alone) |
| 13–35 s | Final Strikes; Perlica's skill and Arcane's combo a second time | Two more Electric: four in all. The Final Strikes fill the time until Arcane's combo is ready again, fill the Stagger bar, and light Perlica's and then Liino's combo once more. SP is saved up | 27% (Perlica's skill), under 1% (a Final Strike) |
| 36 s | Arcane's skill | **The turning point.** Her Nature lands on the four Electric and makes a Corrosion of level 4 that lasts through the last shot. Corrosion grows stronger the longer it is on, so it goes on well before the shots | 3%: her next skill, five seconds later, would make it instead, with less time to grow |
| 41–47 s | Arcane's skill, combo, skill | The Corrosion used up the elements. These put Nature back, up to four stacks. The combo copies again, Nature this time. They also give Typhoeus her first Signs | 8%, 3%, 3% |
| 47–56 s | Liino's ultimate, Perlica's combo, Arcane's ultimate, Perlica's ultimate, then the Finisher | The buffs, one kind each: Amp and ATK; Electrification; Nature Susceptibility; and ATK for the whole team from Perlica's weapon. So **Perlica's ultimate is as much a buff as a hit** | 30%, 9%, 10%, 9% |
| 58–60 s | Typhoeus's skill and four shots | The saved arrows. Each shot eats one Nature for a bigger burst and gives Signs, so she is back at 8 after the fourth | 57% |
| 60–62 s | Her combo **in the air, before the fifth shot**; Arcane's skill and combo | The combo makes four new arrows and gives her all five shots again. Arcane puts Nature and Susceptibility back meanwhile | 35% (her combo), 9% and 7% (Arcane) |
| 62–65 s | Five more shots | The last is always a Power Shot and needs no arrow | 33% |

**If you forget the rest, remember the questions it answers:**

- *Will the arrows come back?* With about four Signs before the first shot, yes: shoot, then combo. With none, no: keep them for the Stagger.
- *Is there four Electric?* Then, and only then, Arcane's Nature.
- *Is the Nature back?* Then the buffs.
- *Fourth shot fired?* Combo before the fifth.

**What each mistake costs**, the whole rotation played that way (expected crits, everything else in its order; none came out better
than the original):

| Done differently | Damage |
|---|---|
| All five shots first, then her combo | −29%: the second round of shots then doesn't play, as she has none left without her skill again |
| Arcane's Nature early, on two Electric | −25% |
| A second volley in the middle | −12%: her Signs start from 0 there, five shots bring only 5, her combo stays dark and the last volley has no arrows |
| No first volley and no combo after it | −9% |
| The first volley and its combo at 33 s instead of 7 s | −2% |
| Liino's ultimate last of the buffs | −10%: Arcane's and Perlica's hits and the Finisher miss it |
| Arcane's or Perlica's ultimate before Liino's | −3%, −2% |
| Her last combo after Arcane's skill and combo instead of before | −1% |
| One Final Strike less in the middle | under 1% |

So the order of the three buffs hardly matters as long as Liino's isn't last. The four Electric and the combo in the air do.

### Is the Corrosion worth it?

**With the site's builds yes, for as long as the fight lasts. With the owner's builds not shown: our best rules without it still deal
more.** (2026-12-31.)

The first answer here (2026-12-30: "+27% in a short fight, a loss in a long one") was wrong, and the owner said why: a rotation that
deals more for 67 s can be repeated and keeps its DPS, and if it can't, 67 s was the wrong length to compare over. It couldn't. Those rotations
emptied what the fight starts with (224 SP, four arrows, four Signs): played again from where they ended, their second pass dealt half.
They also fired combos in an order the game doesn't allow.

So now each rotation has to **end with at least the SP, energy, arrows and Signs it began with**, fires combos in the order they lit, and
counts from its second pass on. Same boss, everything as soon as it can start:

| DPS that can be kept up | the site's builds | the owner's builds |
|---|---|---|
| fixed order, with Corrosion | **99,980** | 65,300 |
| fixed order, without | 69,900 | 55,700 |
| best rule list without (0.3 s reactions) | 81,000 | **70,500** |
| best rule list with Corrosion (round 169, below) | **83,800** | 59,200 |

Those with Corrosion hold over five passes; 69,900 is the second and third pass alone, after which that one fades too. The two kinds of
pass take turns (an ultimate every other one), so what a pass owes the next one gives back.

The fixed orders carry a handicap: they keep the site's 2.4 s pause before every attack chain, the rule lists have none. Every number is
the best a search found, not a proven best; the fixed orders without Corrosion are plainly not the best there is, as the rule lists
without it beat them. So the fair comparison is with the rule list without: +23% on the site's builds, −7% on the owner's.

**The repeating rotation, by purpose** ([the plainer of the two best](../scripts/probes/planning/found-round-168/cycles.md), 99,800 DPS;
71.5 s a pass, checked over five; from the second on each begins with 186 SP):

1. *While the Stagger bar is low, collect Electric.* Perlica's skill three times, with her combo and Liino's as they light up. In
   between, Typhoeus's combo refills her arrows and one volley spends them.
2. *As the bar fills, turn it into Corrosion.* Two of Arcane's skills: her Nature lands on Perlica's Electric, and Nature last means
   Corrosion. Her combo adds more.
3. *Right before the break, everything that boosts.* Liino's ultimate, a third Arcane skill, Perlica's ultimate, Arcane's ultimate.
4. *In the Stagger, shoot.* The Finisher, a volley, Arcane's skill and Typhoeus's combo for new arrows, and the second volley.

Arcane's ultimate is ready only every other pass, so passes of 96,000 and 103,000 take turns.

**What is fragile about it.** The order works at one pace: with the pauses taken out it falls apart, as combos then light up in
another order. Of two nearly equal ones for the owner's builds, one broke down when a waiting combo was tried again after 1 s instead of
1.5. A person adjusts, a fixed list can't.

**As rules, first try.** [Rules made from it](../scripts/probes/planning/found-round-168/corrosion.rules.json) (13, against 11 without Corrosion) deal 3.4% ± 1.1 more than the best rules without, with the site's
builds and the game's own Stagger bar, which is shorter than the site's; with the site's bar they deal 7% less than our usual list.
With the owner's builds a search that began with them dropped
the Corrosion for the player with fast reactions; for the casual one [it kept
it](../scripts/probes/planning/found-round-168/corrosion-casual.rules.json) and ended level with the list there is (−0.4% ± 0.5).

**What those rules missed: saving.** (Round 169.) Three quarters of the fixed order's damage falls inside the Stagger, a sixth of the
time; of our usual list's, a quarter. Its shots there are worth 84,000 each against about 50,000, as everything is on at once: Staggered, Liino's
song, full Corrosion, Perlica's and Arcane's boosts. [Fifteen rules](../scripts/probes/planning/found-round-169/saving.rules.json) say
so, three of them just "press the combo when it lights":

| rule | why | without it |
|---|---|---|
| Typhoeus's skill as soon as the boss is Staggered | the arrows are kept for it | −51% |
| Typhoeus's combo only with no arrows left | it refills four; earlier wastes some | −36% |
| Perlica's skill until Corrosion is on, below 70% of the bar, from 150 SP | builds the Electric | −39% |
| Arcane's skill at 4 Electric, from 150 SP | turns it into full Corrosion | −4% |
| otherwise Arcane's skill only from 250 SP | the SP is saved for the break | −30% |
| in the Stagger Arcane's skill from 150 SP when the arrows are gone | brings the next arrows | −5% |
| Liino's ultimate only once Corrosion is on | both fall together | −29% |
| Perlica's ultimate only during the song | the same | −7% |
| Arcane's ultimate when ready | | −13% |
| Typhoeus's ultimate with no arrows left | | −5% |
| Liino's skill while no song plays | her combos need the stance | −23% |
| one early volley, bar below 50% | small: the free shots would go to waste | −2% |

| DPS kept up, the site's builds and fight | reactions of 0.1 s | 0.3 s |
|---|---|---|
| our usual list | 82,700 | 78,700 |
| the fifteen rules | **89,500** | **83,800** |
| the fixed order, played exactly | 99,980 | |

So the rules carry over a quarter to two fifths of the lead. The rest is the exact order: every combo caught so that Liino's energy
fills just as the bar does. Rules play each round a little differently, and in some the break comes before the song. That is also why it isn't a
safe bet: with a boss that staggers sooner (a bar of 265 instead of 341) they lose 5 to 13% to the usual list, with one in between (295 and 325) they
range from −1 to +16%. Holding back the attack until the song is ready, the obvious way out, [was
tried](tried/2026-12-31-wait-step.diff): it got no further than these rules, and helped none of the owner's teams.

With the owner's builds the same rules lose 28 to 31%, and tuned for those builds still 3 to 11%: there it pays to shoot all the time. For a casual player
saving loses with either set of builds.

Which part of the gear makes the difference isn't settled. With Arcane's gear alone changed from the site's to the owner's, the rules
with Corrosion go from 13% ahead to 13% behind; no single operator's site gear is enough to put them ahead in the owner's team.

**For play, with the owner's builds:** no reason to change; leaving Perlica's skill alone is as good or better.

## Kay's weapons: by hand or by her skill

Kay's combo throws a weapon, and with none in hand it doesn't light. Some rotations have the player walk over them, others
leave them to her battle skill. For a team with Kay `--explain` begins with that: the same rotation with only her skill picking them
up. The site's best one for Typhoeus, Kay, Arcane and Xaihi **needs the walking**: without it 33% of its damage goes, with three of Kay's
combos and one of Typhoeus's. (Three of its 64 steps don't play here, so it isn't explained step by step yet.)
