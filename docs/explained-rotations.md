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

**In this 66 s fight yes, by about a quarter. In a long fight no.** (2026-12-30; the owner's question.) Leaving a step out can't
answer that, as a rotation made without Corrosion would spend its SP otherwise. So both kinds were searched for, from
several starting points: about 4,700 rotations with it, 7,900 without.

| Best rotation found, 66 s fight, one Stagger | DPS | Damage and length |
|---|---|---|
| with Corrosion | 132,700 | 8.95 M in 67 s |
| the site's own (with Corrosion) | 118,300 | 7.84 M in 66 s |
| without | 104,800 | 8.50 M in 81 s |

So with it +27% for the best against the best. The searches from other starts ended between 125,000 and 133,000 with it and between 77,000
and 105,000 without, so read it as "about a quarter", not as 27.

**Why it pays there.** Nearly three quarters of the damage falls in one window of about 11 s, and one Corrosion covers all of it. It costs
Perlica's skill two or three times and one of Arcane's, all in the quiet part before, where SP has little better to do. Without it the
best plan needs a third round of shots in the Stagger, which takes 14 s more, and still deals less.

**Why it doesn't over 300 s.** There the damage is spread out, and there is no quiet part: SP that goes to Perlica's Electric is missing for
Arcane's Nature, which feeds Typhoeus's Signs and so her arrows. Corrosion rules added to our own
[lists for this team](teams/typhoeus-arcane-liino-perlica.md) lose:

| 300 s | kept up all the time | only as the Stagger bar fills (from 40, 60 or 75%) |
|---|---|---|
| casual player | −9 to −11% | −6 to −10% |
| fast reactions | about −23% | −18 to −23% |

A search that began with such rules threw them out in its first rounds, for either player, and ended where the lists without
Corrosion are. These rules are simple ones, though: a person who plans a whole fight ahead may find a place for it that they don't.

**For play:** a short fight decided by one Stagger: set the Corrosion up. A long one: leave Perlica's skill alone and give the SP to Arcane.

## Kay's weapons: by hand or by her skill

Kay's combo throws a weapon, and with none in hand it doesn't light. Some rotations have the player walk over them, others
leave them to her battle skill. For a team with Kay `--explain` begins with that: the same rotation with only her skill picking them
up. The site's best one for Typhoeus, Kay, Arcane and Xaihi **needs the walking**: without it 33% of its damage goes, with three of Kay's
combos and one of Typhoeus's. (Three of its 64 steps don't play here, so it isn't explained step by step yet.)
