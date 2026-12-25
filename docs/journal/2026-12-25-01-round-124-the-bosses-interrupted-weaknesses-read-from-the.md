## 2026-12-25: Round 124: the bosses' interrupted weaknesses, read from the data

Goal: the Stagger a logged bar loses when the team interrupts a boss's
weakness, for the bosses whose value wasn't loaded.

- **Two ways in the data.** The interruption creates a buff that deals
  the Stagger (its value assigned by the skill, or the buff's own), or the
  weakness has a DamageAction of its own. klbear has both: 20 by the
  buff, 30 by the action, which is why a bar showed 30 beside the table's
  20. No factor was needed.
- **Loaded** (stageRules.ts `loadWeaknessPoise`): klbear 20 and 30 (and
  40 and 80 of skill05_angry_02, on no bar so far), fdcentur, hvybow and
  kltdcap 20, jzmking 10 and 25, the bear of Hard 18 also 30, 50 and 100.
  Every drop the logs show is one interruption at one of these values
  (new probe: scripts/probes/stagger/interrupts.ts).
- **Files added to tables.json:** SkillData `eny_0120_klbear_*`,
  `eny_0125_fdcentur_*`, `eny_0114_jzmking_*`, `eny_0048_hvybow_*`,
  `eny_0124_kltdcap_*`; BuffData `buff_eny_0125_fdcentur_interrupt`,
  `buff_eny_0124_kltdcap_interrupt`. With them those bosses' typical
  attacks in a simulation come from their own skills.
- **Measured:** the log check and the hold-outs unchanged; the unaided
  runs −22.5 → −22.1%, 20 fights moved (beff −34.2 → −19.0%, 9090 −30.1
  → −24.1%; 4d60 worse, −20.0 → −24.6%).
- Rhodagn's interrupts get no rule in simulated fights (the lead's
  decision); the numbers are in docs/open-problems.md.
