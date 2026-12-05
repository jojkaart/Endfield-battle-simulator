## 2026-12-05: Round 49: statuses and stacks, the Vulnerable count right, Last Rite's combo energy after its hits, Arcane's lasers by kind

Goal (the statuses agent, base 742795d): the replay's stack counts against the game's (9847 126.09 s, 4a64 65.55 s,
9555 63.07 s), Arcane's one-sided landings split by kind, and the hold-outs' bias, one aggregate.

Done:
- **The Vulnerable count is the game's** wherever the log reads it. scripts/probes/statuses/vulnerable-reads.ts
  decodes each Gilberta field's listed rate into the counts it allows and compares them with the replay's at her
  ultimate: 35 fields, 33 agree, and every Crush and Breach level agrees. So there is no missing cap, refresh or
  consumption rule.
  - 4a64 65.55 s is a placement case. Rossi's 57.55 s sequence 2 is placed on its perfect path 0.46 s before
    sequence 1's ring (the qte_ring trigger the kit jump reads), which gives an extra Vulnerable stack. The fix is
    held back for the lead (docs/tried/2026-12-05-rossi-perfect-before-ring-held-back.diff, logcasts.ts):
    development 2 better, hold-outs 1 better, 0 worse.
  - 9847 126.09 s stays open: the replay's stacks expire 0.73 s of world time early, and no dilation or hold explains
    it.
- **Last Rite's combo energy** (40 + 15 × Cryo stacks at frame 13) now reads the stacks after that frame's hits
  (`afterHits`). In 9555, Arcane's touch lands at the same ms (233 → 248 of 240). No verdict moved; the
  open-problems Resources item is fixed.
- **Arcane's one-sided landings** (5.4% of her total) are timing pairs, not a status or trigger value of hers.
  - Her Cluster Strike and INT lasers are on the world clock, against stops placed elsewhere.
  - In 14 of 162 natural-end explosions, the explosion comes 0.9–1.7 s after the logged tick instead of 14 frames,
    over a team-wide gap: hidden holds.
  - b6aa and c627 come from a teammate's finisher inside a Stagger, where the control spans still name another
    operator controlled. A finisher is the controlled operator's: 99 development finishers, none within 2 s of
    another operator's (scripts/probes/arcane/finisher-control.ts). The fix is held back for the lead
    (docs/tried/2026-12-05-control-finisher-held-back.diff, castassembly.ts): development and earlier 2 better,
    hold-outs 3 better, 0 worse.
- **The hold-outs' bias** stays +1.17% (mean |bias| 2.06%, 21 of 116 beyond ±2%) against development's +0.01%. The
  kept change and both held-back diffs left it unchanged.

Tried and dropped:
- `burst-stops` `ultimates` fits d469's 21.32 s burst but is worse over every log (development 4 better, 7 worse;
  hold-outs 1 better, 1 worse, 3 mixed; their bias +1.20%).
- `others` is worse too (development 2 better, 5 worse; hold-outs 2 worse).

Decisions:
- castassembly.ts and logcasts.ts were nobody's or another agent's files, so both rules went back as measured
  diffs, not commits.
- After merging main: the mismatched-kits round's 9847 Corrosion hold and this round's 126.09 s Vulnerable expiry
  ask the same missing hold on the enemy's status clock; open-problems names one lead in both places.

Checks:
- smoke passed; team-ab against 742795d left every team unchanged.
- Scoreboard (snapshots:update): no verdict moved in any group (development 65 fights, plain 87.2%, mismatch 2.5%,
  mean |damage error| 0.9%; hold-outs 29, 76.0%, 8.8%, 3.5%; verified 79.2%; earlier 89.2%; several targets 85.9%).
  Only the kits digest changed (Last Rite).
