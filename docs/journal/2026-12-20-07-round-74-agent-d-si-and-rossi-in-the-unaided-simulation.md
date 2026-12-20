## 2026-12-20: Round 74 agent D: Si and Rossi in the unaided simulation

Goal: split the unaided simulation's error on the owner's new team's operators (Si 46 fights −22.7%, Rossi 16
−29.0%, Mimino 3 −4.7% at 63499072) into the simulation's own timing upstream and a kit or window rule of theirs.

Found (docs/open-problems.md "The unaided simulation of the logs" item 7, and the Mimino section's last bullet): no
kit change. Si's combo loses count (35 of 162 dropped) and value (−13.5% a combo); her windows open on teammates'
consumed Cryst or Heat, and every shut window has a teammate's event as its check opener, the same event later in the
simulation (15 of 36) or absent there (21). Her Artful Intent burst is a record of the team's damage, so it follows
the team's deficit. Rossi's 24 ultimates are all on time; their loss is value (her combo_crit after dropped sequences,
the Stagger). The icon queue is the largest single part: under `combo-queue=free` the 54 fights' mean −23.3% →
−16.6% (Si +6.8 points, Rossi +10.0); of the three's 17 queue drops, 4 are an icon opened inside its cooldown in the
check too (test 128), 4 Rossi's sequence 2 (test 136), the rest icons only the simulation lit. Ruled out: their crit
rates (z −0.90, +0.79), Si's combo count (the final hit's scale 6.456 against 6.425).

One placement lead left open: Si's Initial Stroke event matched to her next battle skill (6a02, c779, f4d7), so the
check forces a Final Stroke the unaided run drops (no Inksoul). Not fixed: castassembly.ts is shared, the check's
own error small, the unaided gain three presses. Two probes kept: scripts/probes/unaided/late-openers.ts and
scripts/probes/placement/cast-event-lags.ts.
