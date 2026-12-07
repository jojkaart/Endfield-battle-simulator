# For the lead: round-59-a

Round 59 agent A (cooldowns that end late). Two rules for the Operator kits paragraph on cooldowns
(after castData.startCdFrame): a one-way cooldown group, and the log replay's press inside a teammate's
ultimate stop.

```
@@@ CLAUDE.md
<<<<<<<
a cooldown lead reads `zmdlogs cooldowns`, whose `set` includes it.
=======
a cooldown lead reads `zmdlogs cooldowns`, whose `set` includes it. A
ChangeSkillAction with `inheritOriginSkillCdProgress` one way (the
swapped-in skill takes the plain one's progress, the swap back none) is
a `cooldownGroup` whose swapped-in member is `cooldownGroupSets: false`
(KitSkill: it reads the group, its cast sets only its own; round 59:
Zhuang Fangyi's Empyrean combo, 4bfc 98.23 s). A combo the log replay
places inside a teammate's ultimate stop starts its cooldown from the
earliest frame the game could have taken its press (replay reading
`combo-press-in-stop`, replayrun.ts heldPress →
CastSkillOptions.cooldownFrom; a simulation presses at its cast's
frame); `gates --windows-in-cooldown`'s presses match the window's own
combos (gatesview.ts gateRows, windowSkillsOf).
>>>>>>>
```
