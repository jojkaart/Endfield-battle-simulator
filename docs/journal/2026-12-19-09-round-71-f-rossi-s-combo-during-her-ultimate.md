## 2026-12-19: Round 71 F: Rossi's combo during her ultimate

**Goal.** The owner: "Rossi's Combo trigger stays visible, but greyed out
while she's performing her ultimate." Decide from the logs whether a combo
can be pressed during an operator's own ultimate and what happens to its
window, then whether the Si-Mimino-Rossi-Endministrator list still needs
rule 6's 7 s guard after Rossi's ultimate.

**The logs.** Of the 160 development combos started inside their
operator's own ultimate's action, 153 start after its cantCastSkill
channel and the 7 others are the placement's; Rossi's five start at her
ultimate's frames 165–216 of 311 (channel 0–155), in the recovery the
combo cuts. "Performing" is the channel, where the engine already refused
every cast: no new press rule. Whether the greyed icon's countdown runs on
the logs don't decide (33 windows ran out in a channel's reach: two
presses right after it, d572 128.00 and 8555 53.70, fit a paused timer;
four non-presses don't).

**Done.** Engine assumption `combo-window-ultimate` (default `runs`,
`held`: the window's timer paused for its operator's own channel;
timeline/casting.ts ultimateChannelHold, read in castSkill and openCombo),
docs/design/assumptions.md, in-game test 140. Measured (`measure --base
d7384bdd --unaided --variant combo-window-ultimate=held`): the plain tree
moves no log; `held` moves no verdict, total or bias, turns d572 128.00
open, adds 18 development presses past an older icon (Liino's long
channel mostly) and takes the unaided simulation −25.2 → −26.1%. `runs`
kept. planning/policydiag.ts ultimateBuffs (agent D's file, one function)
leaves out a buff that ends with its cast and reaches only ultimate hits:
Rossi's ult_crit_damage, whose hits all land by frame 131, so a combo
after the channel cuts nothing; tests/policy-checks.test.ts pins it.

**The team.** Without the guard: −2.06% ± 1.28 (32 seeds from 1001),
−0.68% ± 1.05 (48 from 2001), noise, for complexity 64 → 44; kept, and
checkRuleRun's cutsOwnUltimate finds nothing on the five teams
(team-ab against d7384bdd: the other four teams' fights unchanged). Si
controlled 68,084 (was 69,515 ± 639); the Endministrator ties (+0.81% ±
1.15), Rossi −2.61%, Mimino −10.29%. The team page now reads as a player's
priority list (≥ 100 SP, MOVE 1's return, Si's battle skill by her
button, the opener from zero, the owner's Inksoul note). Opening with
Si's battle skill alone is noise at full energy but −2.68% ± 1.61 and
−3.45% ± 1.15 from zero (why not followed).
