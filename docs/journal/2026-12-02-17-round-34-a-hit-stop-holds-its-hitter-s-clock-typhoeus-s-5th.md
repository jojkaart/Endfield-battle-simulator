## 2026-12-02: Round 34: a hit-stop holds its hitter's clock (Typhoeus's 5th arrow, her next press)

**Goal:** round 34's hit-stop lead: model a kit's own hit-stop once (round 33 left "no kit action holds its own
operator's clock": simulations played Typhoeus's follow-up to her 5th shot 8 frames early), across the data's three
hitstop buffs. Base main b0fcc51, beside the Kay and several-targets agents.

**Found:**
- **Only Typhoeus's is a hit-stop on the hitter.** buff_chr_0034_typhoea_normal_skill_hitstop: created on her by
  floating_attack5_01_projhit (clip [0–3], after the damage clip, controlled only), layer 0, 0.35 s at ×0.135 easing
  to 1, effectTargets its source (her) and the context's target (10 frames, 7.6 held). Si's
  (buff_chr_0036_jsspsi_normal_skill_hitstop) is her Immobilization: layer 1, scale 0, on the enemy alone, already the
  freeze (clock.ts freezeEnemy). Last Rite's combo's (buff_chr_0026_lastrite_combo_skill_hitstop): layer 1, scale 0 on
  her target group for the buff's 2 s, not a control; unmodelled.
- **Her next press is held (the logs).** scripts/probes/hitstop/next-press.ts, 27 controlled 5th shots: her next
  grounded attack's first arrow 25–36 frames after the burst in 15 of 19, 27–31 in nine, never under 25 (unheld it
  could come 18–22 after it, held 26–30); 45–53 frames after an early-logged arrow (unheld ≥ 40, held ≥ 48).
- The data has 105 enabled targeted dilations (scratch scan): most are layer-1 self-dilations at an ultimate's first
  frame, and the physical statuses' attacker freezes (buff_physical_do_crushed and kin: 0.1–0.65 s at scale 0 on the
  enemy and the source), none modelled.

**Done:** TriggerAction `timeDilation` (events.ts): the kit names the buff and on whom it's created; the loader
(kits.ts `dilationOf`) reads its one TimeDilationAction's curve (sampled mid-frame as a slow-down's) and its
effectTargets (targetSource 4 the holder, 1 the source, 0 the target); clock.ts `dilateClocks` holds the owner's
clock (shiftOperator: its current action, hits on the way, delayed actions; and the buffs only it holds; not its Arts
Bursts), as a perfect dodge holds the dodger, and the enemy's (holdEnemy, freezeEnemy's body now shared: timers,
statuses per freeze-ramp, debuffs, stagger-freeze), what a running freeze holds counted once, a control-immune enemy
held too. Typhoeus: `fifth_arrow_hitstop` (on her 5th shot's arrow, controlled); end_5 back to the data's frame 15 (one
trigger instead of two), the burst's enemyDelay back to 10. The trigger runs after the frame's hits (`afterHits` with
`delay` 0, which the loader now allows): run at the arrow's hit it came before the burst's landing (a second hit of
the skill at the same frame) and missed its damage. The log check's placement read enemyDelay as the logged delay,
so a delayed hit carries the hit-stop's held frames (KitHit.enemyHeld, derived by the loader; logcasts.ts
`loggedFrames` adds them): without it every late-logged 5th shot was placed 8 frames late (fc63 46.82 s).
tests/timeline-hitstop.test.ts (a hand-made hit-stop on Laevatain: next press +8, the target's infliction +8; Typhoeus's
curve, hover end 23, burst 18, off-field 15).

**Measured** (`measure --base b0fcc51`): development plain 85.9 → 86.0%, as other kit hit 71 → 68, 4 better (543f
+5, 8bca +3, af7b +10, af7c +17 plain), 2 worse (1d91 mismatch 195 → 198: Li Zhiyan's 56.56 s attack 2 assumed →
mismatch at the same ×0.930; fc63 −1 plain), 3 mixed (00ae, 2ca3, 9090): the moves are the hidden holds placed again,
the enemy's 8-frame holds taking part of what they held (00ae 4.60 → 4.06 s, 9090 5.03 → 4.46 s, fc63 4.04 → 3.78 s);
hold-outs 2 mixed (plain +12, aggregates only). Last Rite's combo freeze as a 2 s hold of the enemy's clock
(`measure --logs`): 9555 plain 252 → 226, c3c7 340 → 308, 94e2 −5, b6aa mixed: dropped
(docs/tried/2026-12-02-lastrite-combo-freeze-holds.diff). Scoreboard (snapshots:update, docs/accuracy.md): development
plain 85.9 → 86.0% (matched 94.1%, mismatch 3.7%, |damage error| 1.4%); all but the hold-outs plain 85.7 → 85.8%
(94.5%, 1.6%); hold-outs plain 76.0 → 76.1%, |damage error| 6.8 → 6.9% (matched 86.9%, mismatch 10.3%); after
merging main (round 34 Kay) the same development move, all but the hold-outs 85.8%, 94.5%, 1.5%, hold-outs 76.1%,
86.9%, 10.4%, 6.9%. team-ab
(against b0fcc51, 32 seeds): the owner's team unchanged (its own fight the same); Typhoeus's team full −2.07% (57,604 →
56,413, sd 1,741 / 2,224), zero −1.67% (58,351 → 57,376, sd 2,194 / 2,713), within one sd (her follow-ups 8 frames
later). smoke: the three Typhoeus examples moved (snapshots regenerated), the rest passed.

**Left:** Last Rite's dilation (ends at once? animation only?); the other targeted dilations (the physical statuses'
attacker freezes, ultimates' layer-1 self-dilations); whether a layer-1 dilation on an operator holds her clock as
this layer-0 one does; views.ts's slot-frame line still subtracts enemyDelay alone (a view, prints the 5th shot's
burst slot 8 frames off; not this branch's file).
