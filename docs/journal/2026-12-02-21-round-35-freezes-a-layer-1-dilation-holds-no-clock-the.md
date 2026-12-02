## 2026-12-02: Round 35, freezes: a layer-1 dilation holds no clock (the physical statuses, Last Rite's combo, the ultimates)

**Goal:** round 35's freezes lead (base main 57931b9, beside the several-targets and order agents): the data's
targeted dilations round 34 left unmodelled. (1) The Crush / Breach / Shatter freezes, (2) Last Rite's combo
dilation, (3) whether a layer-1 dilation on an operator holds her clock as Typhoeus's layer-0 hit-stop does.

**Found:**
- **The data.** A scan of every enabled TimeDilationAction with effectTargets: 45 in BuffData (44 layer 1), 60 in
  SkillData (57 layer 1). buff_physical_do_crushed, _do_fracture and _handle_cryst_break run one at their start on the
  enemy and the status's source (targetSource 4 and 1), layer 1, curve interrupt_weakness (a named curve whose
  inline keys the files carry: about 0 for most of it, up to 1 at its end), 0.1 / 0.1 / 0.25 / 0.5 / 0.65 s by the
  count (Vulnerable stacks consumed; a Shatter's Solidification level): 2 / 2 / 6 / 11 / 14 frames held. The same
  slot and the count-0 priority as buff_common_interrupted's and the Stagger Node's (buff_common_mini_poise_break),
  which holds no clock the logs show (break-hold's evidence). The ultimates' frame-0 layer-1 self-dilations are
  RESETto1 (scale 1 for 1 s, priority -2059842104): resets, holding nothing. Last Rite's combo dilation is Si's
  Immobilization's to the field (buffEvent 5, finishByAction, layer 1, scale 0, slot, priority), less the control
  (applyTags Immobilization, countAsControlled).
- **The attacker isn't held** (scripts/probes/freezes/attacker-next.ts): a27b 32.47 s Mi Fu's attack 1 655 ms after a
  4-stack Crush (held, at least 767 ms), d4fb 112.35 s the Endministrator's attack 4 595 ms after hers (held, at least
  700 ms); no applying hit's gaps to the next press sit higher with a status than without. Spanning casts are few
  (scripts/probes/freezes/physical-freeze.ts: the status mostly comes with its cast's last hit).
- **An operator's own layer-1 dilation doesn't change her skill clock** (scripts/probes/freezes/mifu-speedup.ts): Mi
  Fu's Trail and Mangle runs ×1.25 on herself over frames 0–15; its mangle comes at median 24.8 frames after the
  flurry's 3 (n 17, 21.1–26.5), against 24 unsped and 21.6 sped. Her kit's Ti1b decided (not sped).
- **The enemy's debuffs aren't held:** as engine assumption `physical-freeze` (prototype: runTriggers calling
  dilateClocks at each Crush, Breach and Shatter; `measure --variant physical-freeze=enemy --variant
  physical-freeze=both`): `enemy` development 1 better, 1 worse (2495), 4 mixed, earlier pending 3 worse (d572 plain
  1056 → 1046: Mi Fu's combo Susceptibility held past its logged end by her own Crushes, at 28.15, 72.46, 100.31,
  156.79 s; 2fd9 mismatch 2 → 9), hold-outs 1 better, 1 worse (aggregates); development plain 86.0 → 86.0%, earlier
  86.6 → 86.5%, hold-outs 76.1 → 76.2%. `both`: worse (d4fb 881 → 876, d572 −11, c4f3 −3). The hidden holds shrank
  where Crushes and Breaches are many (d4fb 7.90 → 5.72 s, de6a 6.05 → 5.28 s) without the hits following.

**Decided:** a layer-1 dilation that isn't a control holds no clock the logs show; the engine leaves them out
(docs/design/timeline.md "Slow-downs"). `physical-freeze` dropped, not registered: the logs decide it
(docs/tried/2026-12-02-physical-freeze-holds.diff). Last Rite's combo dilation stays left out, its kit note giving the
reason: an "ends at once" reading would end Si's identical dilation too, so where Si's freeze holds, its control
holds, not the dilation (open-problems "Freezes: what round 32 left"). No engine or kit behaviour changed, so no
smoke, team-ab or snapshot change.

**Left:** d4fb's three Breaches listed 1.5–3.5 s past the replay's end (`zmdlogs holds d4fb --why status:breach`);
the perfect dodge's layer-1 freeze of the dodger, which simulations hold (advance.ts enemyAct: shiftOperator by
dodgerSlowdown) against this reading (not this branch's file); HitStopAction's attacker pauses (not a
TimeDilationAction, not measured here).
