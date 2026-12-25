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

### Plan (for review; no code of it is written)

**1. Liino's volley (known model error 7), in the kit alone.** The game ends
the buffs that launch (`…_animation_hitl` / `hitr`), and nothing in the combo's
or the battle skill's file ends a projectile. In the logs a volley in the air
comes: five combos and one end of her stance fell between launch and landing (2495
44.60 s, 9c6e 46.85, a1aa 50.00, d774 97.88, d7fb 14.01; 2ca3 50.60), and 19 or
20 hits landed after the press. a1aa's volley has four of six, as if two
weren't launched yet. No volley whose tick a logged hit fixes speaks against.

- The kit says what the game does: the tick gives Liino a buff
  `volley_launching`; the volley's trigger waits 28 frames (the middle of the
  launches at 24 to 33) and lands its six hits only while that buff is on; her
  combo and the stance's end end the buff.
- `cancelHits` goes from both engines, the compiler and the schema: Liino is
  its only user.
- The log check reads a volley's tick from its first hit's frame; it has to
  add the trigger's delay (packages/logs holdinputs.ts loggedTickLandings,
  loggedJoinedTicks; castassembly.ts castsBeforeLog, to check).
- *Instead of* the `launch` on a trigger's hits that open-problems proposed: a
  new field through both engines for one kit. *Not chosen:* one trigger for
  each pair of launches, right for a press inside those nine frames. Tried in
  copies, the two forms give the same on every list with Liino, and neither
  moves one by 0.05%: this error costs no team anything, so the smallest form
  that is right wins.
- Proof: the made-up kits' delayed trigger with a condition, cut before and
  after; a kit test for Liino's volley both ways; the logs with Liino.

**2. A channel from a cast's first frame holds in a stop too.** gates.rs
`held_off` and timing.ts `afterCantCast` read the skill's frame as at least 0.
One line each; a test on a made-up kit (a stop on the cast's first frame, a
skill the channel forbids). With it, 17 of the 44 team-page numbers move, the
largest by -1.1% ± 0.5 (si-gilberta-rossi-akekuri-precise), the others by at
most 0.4%.

**3. Perlica's chain (known model error 3): the attack button is the next step
as soon as the data says so.** On the lean core too, 60 s of attacks alone
give her 121 first steps; every other operator's chain completes. The data
has the rule: attack 1's ComboCacheAction makes the button attack 2 from
frame 5, AllowNextSkillAction lets it start from 16, and the skill is free at
15. The engines keep the first step back only from 16. The logs: after her
attack 1 comes attack 2 178 times, attack 1 four times (17 later than 2 s).
- The compiler reads the cache's first frame beside each window (it reads the
  mapped skills already); the chain keeps the first step back from there
  instead of from the window's start. Both engines, one field.
- *Simpler, and wrong:* any step still to come keeps the first one back.
  Rossi's attack 4 has a second window at 225 to 250, which her data maps
  from 207 only.
- Whom it reaches (a window that opens after the skill is free): Perlica, and
  late windows of Rossi's attack 4 and Mi Fu's battle skill, where the next
  step can start anyway.

**Left out:** 101 kit hits are `detached` with no launch, so no cut drops them
before they leave (an entry in open-problems, no change here); the logs' late
hits after a combo (0.6 to 1.2 s) look like the export's batches in a stop,
which nothing here decides.
