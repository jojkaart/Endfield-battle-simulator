## 2026-12-20: Round 74 agent A: the teammate model

Goal: accuracy round 74, agent A (base 63499072): fix the known model
error "Laevatain's teammate chain doubled after her ultimate takes
control", then split the teammates' remaining damage deficit in the
unaided simulation (−6.0%: 8738 steps, 27.04 M against 8497, 28.78 M)
into step count, the steps' value and the forced run's free time.

Done:

- The fix: teammates.ts `controlChange` (drivers.ts applyAt's swap,
  casting.ts's takesControl cast) drops both the left and the taken
  operator's pending `auto` before the left one's fresh start.
  tests/teammate-invariants.test.ts KNOWN_DOUBLED is empty. Moved: the
  examples antal-focus 805451.705 → 688333.851 (−14.5%) and
  gilberta-gravity-field 470714.634 → 418083.053 (−11.2%), Laevatain's
  second chain gone; team-ab: every default team's fight the same (no
  team has Laevatain); measure --unaided: no log's verdict moved, the 97
  fights' mean −26.2% → −26.2% (c627, 79cc, bb80, d469 by 0.1 point).
- The split (docs/open-problems.md "The unaided simulation of the
  logs" point 6, round 74): the forced run is −5.8% too, so the
  unaided run's own free time is about nothing in all. Its parts, new
  probe scripts/probes/teammates/step-value.ts from teammate-steps.ts's
  rows: count +1.7%, mix +3.5%, hits a step −4.3% (287 steps cut by the
  operator's own press a median 6 frames after they start), value a hit
  −6.8%, of which the matched hits' −4.8% is the team's cascade
  (modifier-census.ts `--teammates`, new: the forced run's teammate
  landings against the logged teammate hits; Staggered +0.33 M).
- Tried and dropped: shorter start delays with a longer pause
  (docs/tried/2026-12-20-teammate-start-short.diff): every 2–8 s free
  stretch overfilled.

Decisions: no teammate-model change for the deficit. The logs'
teammates attack in some free stretches and not at all in others
(about 3 in 10 after an own skill, 3 in 4 at the fight's start), each
operator the same way across fights (Tangtang over the model's count in
none of 9 fights, Rossi under in 5 of 8): a mechanism no data file read
so far gives (Json/AIConfig/AIGlobalSetting.json, not fetched, holds
only global timers), so no per-operator fit.

Dead ends: the chain's pace (step to step within 1–2 frames of the
logs'); the stretch-length shape is a deterministic model's compromise
(no stretch under 2 s filled, 4–8 s overfilled by 19%).
