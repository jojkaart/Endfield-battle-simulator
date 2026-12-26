## 2026-12-26: Round 143: three timing rules asked of the logs

Goal: three rules that may be a little wrong in every simulated fight: when a combo's cooldown ends, when Laevatain may
act after her combo, and what holds Rossi's crit buff. First what each is worth, then what the logs say.

| Question | Worth to the example teams | Answer |
| --- | --- | --- |
| Combo cooldowns end 0.1 s sooner, 0.4 s beside a teammate's stop | −1.7 to +1.9%, either sign | Ours is right |
| Laevatain free 12 frames sooner | +3.1 to 3.4% ± 0.7 for Ink Melt, nothing elsewhere | Open, only the game can say |
| A combo's slow-down holds its caster's own buffs | +0.1 to +0.4% for Si, Mimino and Rossi, nothing elsewhere | It does: changed |

**The cooldown.** Two populations, and only one is off: cooldowns whose press stood beside a teammate's stop. There the
log doesn't say when the press was made, and dated by its cast event most of the difference is gone. The 486 others ask
for nothing. A simulation knows its own presses, so nothing changes in it.

**Laevatain.** No rule fits her and the other combos, the data names no release, and four of her attacks come before any
frame one could name. A dodge would do that, and logs don't show dodges. In-game test 121 is worth more than it said.

**Rossi's crit buff.** Round 30 had made an exemption: a combo's slow-down doesn't hold what its caster gives herself in
it. Two errors of the placement hid each other there. Rossi's second sequence stood 0.33 s late until round 89, and Si's
combos stand 0.27 s late: the log writes her slashes at one ms as the world resumes, and we dated the combo by the first
of them. Dated by the last (a rule held back since round 38, because it made some fights worse), Si's own buff lasts as
long as Rossi's does, and the exemption goes, from both engines.

**What it costs.** The hold-outs are a little worse, 4 fights better and 8 worse, and nearly all of that is the date of
Si's combos:

| Hold-outs | Before | Si's combos dated by the last hit | and the exemption gone |
| --- | --- | --- | --- |
| Plain hits | 75.5% | 75.5% | 75.6% |
| Mismatch | 10.3% | 10.5% | 10.4% |
| Mean damage error | 2.8% | 3.0% | 3.0% |

We keep it because the date is right: from the first hit those combos stood 8 frames behind all their later ones. What
now shows was wrong before and hidden: 9238 loses 17 plain hits, about half to Mimino's bomb, which goes off 10 frames early
in our kit (worth nothing to a team, left open), and f00d gains 11 mismatches on hits that were off by the same 5% before.
The exemption's end costs 802e, whose Rossi loses the buff on her last ultimate hits (0 → −13.3%): they need a hidden hold
which Si's buff asks for and Corrosion's growth refuses. The development logs have 19 fights better and 7 worse.

**The review** (a fresh agent, on the code) had the batch rule kept to combos and to a cast's own hits, and found the bomb.

**Lesson:** two rules held back for the same losses belong in one measure.
