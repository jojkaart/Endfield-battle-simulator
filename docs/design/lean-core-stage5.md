# Stage 5 of the lean core: can it carry the log check? (rounds 136 and 138)

**No, so both engines stay.** The lean core can play a recorded fight, told by a driver outside it what only the recording
knows, and `efsim zmdlogs core` does so for every kept log beside the old check. It comes to fewer of the hits exactly than
the old check, by more than the three points set down before the round, and where it is wrong it is wrong for one operator at
a time. The old engine stays as the log check's; the lean core stays what the rule lists play on, and has a second check now.

"Plain" is the share of logged hits a check comes to within ±1; "error" the mean error of a fight's damage; both counted as
[the scoreboard](../accuracy.md) does, missing hits and landings nobody logged included.

## 1. What was asked, and the answer

Four conditions, written down before the round, over the development logs that play:

| | asked | all 85 fights: old / core | 51 without a stage's rules |
|---|---|---|---|
| plain | within 3 points | 86.2 / 82.3%: **3.9 apart, no** | 88.9 / 85.9%: 2.96 apart, just |
| error | at most 1 point more | 1.19 / 1.99%: yes | 0.93 / 1.74%: yes |
| an operator's bias | none more than 1 point off | **no**: Yvonne −11.7 (2 fights), Xaihi −4.7, Ardelia −2.4, Typhoeus −1.9, Rossi −1.2 | **no**: Yvonne −11.7, Xaihi −5.5, Ardelia −3.0, Typhoeus −1.8, Rossi −1.6, Gilberta −1.1 |
| rules in the core that only a log needs | none | none | none |

The hold-outs, once, at the end: 22 fights play, plain 78.3 / 73.8% and error 3.14 / 4.19%; without a stage's rules 15 fights, 89.5 / 84.6% and 1.70 / 2.40%.

On the way the core stood closer: 84.6%, an error of 1.25%, and over the 85 fights no operator 1 point off, so by numbers
alone all four were met. That was because it was told four things only the old engine's state knew: which icon was lit, which skill went on past the next, when a buff ended as
the enemy left, and the ticks of buffs whose hits no log has. So part of the old engine's answer was held against the old
engine. They are out; the numbers above are without them. With everything out that the old engine's states or values help
to read off the log (the lines of [the table below](#4-each-thing-it-is-told) marked so) it is 78.1% and 3.5%.

**What the plain share can't see.** Nothing in a watched fight asks whether a press could be paid, so SP, ultimate energy and
the Stagger bar don't show in either number: with the core's SP and energy gains switched off, or the bar three times as
long, plain stays the same to the last hit. Nor are a buff's ticks judged where the log says when they came (ticks a fifth
slower: −0.1). A buff the core has much too long shows; one the log lists longer than the core has it is told, within 20
frames of its end. What holds the core to the old engine in all of these is `node scripts/lean.ts match`; `zmdlogs core`
compares SP and energy as states, and names the first difference.

**Tower 24** (7 fights) has rules on statuses the core doesn't know and is left out. Played without those rules, its fights
took the closer state above from 84.6 to 82.3%. Several targets (6 fights) and Si beside Tangtang
(5) don't play either: 85 of 103 do.

## 2. Why both stay, and what would reopen it

- Moving the check would only pay as a whole: some 3,900 lines of replay go, but the searches that play the old engine again
  and again (presses without hits, tail cuts, hidden holds) are to be written anew, and `efsim simulate`, `repair`, the
  timeline search and a third of the tests play on the old timeline besides.
- Keeping both costs a rule written twice: from 22 to 26 December about half as much again as the core's own share. The
  comparison (`lean.ts match`, `random`) says when the two disagree.
- What the gap is made of: crits a status makes, which the core isn't told (below); and that the old check reads some
  answers off the log as it goes (which chain step it was, a buff's end, a combo's icon), where the core plays by its own
  rules and stays wrong from there on.

It is worth asking again once the old engine has to be rewritten for a reason of its own. The question then costs a run of
`zmdlogs core --all`, five minutes.

**The crits of statuses** are heard in both engines since round 142, but a watched fight isn't told which of them the log
shows: the core rolls them, so it now has such a layer at about the right number of moments, not at the right ones
(82.4% plain over the 85 fights, 82.3% before).
Saying them is some seventy lines, driver and core, for about 0.9 points of the hits exact; it was built and
measured once (`git show c41cd068:docs/tried/2026-12-26-status-crits-heard.diff`, its input `crits`) and waits for the
question above.

## 3. How a recorded fight is played

**A third player in the core**, `watched.rs`, beside the one that follows a rule list and the one with planned presses. It is
given what was seen, by frame, and says it to the fight in that order. It decides nothing and asks no gate.

| Said | What the core does with it |
|---|---|
| `cast`: skill, by itself or pressed, its jumps, its hits | casts it, whatever a gate would say. Its jumps are those it was seen to take, else the core judges. A hit it was seen to land comes on that frame, critical or not, in its place among those of the frame, and no cut, stop or jump moves it. The others come as the kit has them; a cast cut short still does what it does up to the last hit seen of it |
| `misses` | what is still to come of these hits finds nobody |
| `control` | the player controls them |
| `staggered`, `calm` | the bar breaks, or is full again; it never breaks by itself |
| `hold` | the world's clock stands still, or everyone's |
| `chose` | the options a kit's trigger takes next |
| `touched` | what a trigger waits for came: a pickup, a dive that met something, the enemy's shield breaking |
| `lasts` | a buff that is on ends, or ticks next, on this frame |
| `stacks` | the enemy's infliction has so many stacks, before the reaction that uses it |
| `enemy`, `sp`, `energy` | the enemy's share of its HP; the team's SP and each operator's energy where a stage sets them |

What a hit does comes on the frame the hit lands, not on the frame its damage shows: where the two differ (Typhoeus's
bursts, 10 frames) the driver takes the difference off.

**The driver**, packages/cli/src: `watchedlog.ts` makes that list from the log and from how the old check's placement read it
(which casts there were, when, on which way: `castpath.ts`; the hidden holds), `watchedbuffs.ts` the ends and ticks of
buffs. What it leaves unsaid the view prints. `corecheck.ts` pairs the landings with the logged hits and works the damage
out again from what raised each, with what only the log or the stage can tell; `corestates.ts` compares the two engines'
states at every landing and names the first difference that lasts 10 frames. **That state is where to look for a cause**,
often hundreds of hits before the first wrong one.

A rule kept from the round: the driver says what the log shows, and the placement read from it, never what the old engine
worked out. An input gets a log that loses something without it (tests/slow/watched-inputs.test.ts, watched-cases.test.ts),
or it goes. Each line of the driver that takes something from the old replay is listed with why in
tests/old-replay-readers.test.ts.

## 4. Each thing it is told

Plain and error of the core with one thing left out, over the 85 fights
([the patch that measures it](../tried/2026-12-26-core-check-inputs-off.diff)):

| Left out | plain | error |
|---|---|---|
| nothing | 82.3% | 1.99% |
| hidden holds (the placement) | 74.0% | 2.82% |
| that a cast was cut short (the placement) | 81.8% | 2.17% |
| *the skill where the old engine's state chose among those one logged key can be* | 80.7% | 2.83% |
| *crits the log doesn't mark, read from the hit's damage* | 81.6% | 2.11% |
| *the levels of reactions, read from the log's status* | 81.5% | 2.15% |
| *all of `lasts`* | 81.1% | 2.38% |
| · ends the log lists | 81.7% | 2.06% |
| · ends that only what follows shows (Si's Artful Intent) | 82.3% | 2.31% |
| · ticks shown by their hits | 81.7% | 2.01% |
| all lines in italics | 78.1% | 3.50% |

In italics what the log shows, but only with the old engine's help to read it. Left out as worth a tenth of a point or
less: SP topped up where a cast couldn't be paid, casts nobody logged, a follow-up the old replay skipped, that a skill is
over, combos made ready by a revival, breaks inside an ultimate's stop.

## 5. What the round found

**Every cause looked at was something the driver had left out or said wrongly. No rule of either engine was wrong at one**,
so no rule list's number changed. The exception was the status crits above, wrong in both until round 142. What stays open is a list in
[open-problems.md](../open-problems.md) ("Where the lean core and the old check part on a log").

**The order of two hits on one frame** is arbitrary in the core (an operator who uses up an infliction first, then by
operator), and the logs know no better rule. Of the pairs a log orders, the core's own order is right in 66 of 99 told by
their milliseconds, but in 37 of 100 told by the Stagger bar, and no kind of hit goes first in both (a battle skill in 38 of
43 by milliseconds, 17 of 52 by the bar). Little hangs on it: with the operators' order turned round, a rule list's damage
moves by 0.0 to 0.3%, and once by 1.5% (Ink Melt from a start at zero)
(`node scripts/probes/order/core-order.ts`, `--lists`).
