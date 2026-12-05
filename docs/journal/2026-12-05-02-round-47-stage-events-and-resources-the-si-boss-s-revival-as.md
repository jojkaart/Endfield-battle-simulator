## 2026-12-05: Round 47 stage events and resources: the Si boss's revival as its level script runs it

**Goal.** The backlog's accuracy entry: the Si boss's revival as its level script (dung02_bdg007) runs it, then
indie_hard032_s's short first ultimates and Tower 24's Endministrators (base 735acfc).

**Done.** levelScript.ts reads what a signal's handler and its cutscenes' exits do to the team
(LevelSignalHandler.team: ResetComboSkill, SetAtbValue); stageRules.ts loadRevivals puts the stages' agreeing answer
on EnemyData.revival.level (the Si boss: `{ comboReset: true, sp: "start" }`); engine resources.ts
levelRevivalAnswer resets every combo skill (cooldown over, no window open) and sets the team's SP to the fight's
start (spStart: initialState's value), recorded in TimelineState.spSets (a statistic; `replay --sp` prints it). The
replay runs it the frame after the life's end (replaysteps.ts revivalEvents, beside round 45's refill at the
return); a simulation's enemy action `revival` runs both at once. 3f78's two TOPUPs (20 SP) are gone and no Si
fight is short; measure (44c69e3 against 735acfc): no log's verdicts moved in any group, SP short development 5 logs
/ 6 casts / 85 SP → 4 / 4 / 65, hold-outs unchanged.

**Decisions.** The exit's time is in neither the export nor the log, but the team's presses inside the stretch (4.2 s
after the life's end in 4a64, 11.1 s in 0c14, 13.9 s in 8056) put it early; at the return instead five of the nine
fights come short (docs/tried/2026-12-05-revival-level-answer-at-return.diff). What ResetComboSkill resets (no
argument) no log decides: every stretch outlasts every combo cooldown of the nine teams and no window is open at a
return; the engine reads it as the fight's start (in-game test 122, its SP part closed).

**Dead ends.** indie_hard032_s: no paramList, its Max SP 400 and the Wanderers' 200 SP are text only and give no
energy; 9555's Last Rite lacks one Cryo stack at her 63.07 s combo (her combo energy is 40 + 15 per stack: the
statuses' question). Tower 24: c703's 1.83 s Endministrator ultimate is placed from a crystal shatter hit
(`buff_common_originum_frozen`), 2ffa's are the known placement case; 85b2 on the same stage is full at 43 s. A boss
rush's SP start at 300 pays c3c7's, 543f's and b657's shortfalls (the logs only bound SP from below): in-game test 123.
