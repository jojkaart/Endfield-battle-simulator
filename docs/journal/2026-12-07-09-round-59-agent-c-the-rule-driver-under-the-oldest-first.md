## 2026-12-07: Round 59 agent C: the rule driver under the oldest-first order

**Goal.** Round 59's rule-driver lead (base 1ce3b19): under `combo-queue` `queue`, make the rule driver's `combo` cue
the combo the shared key fires next; say in `efsim diagnose` how long each combo waited behind an older icon and
whose; drop checkRuleRun's false cut of Arcane's array so the Kay team joins the stepping test. Simulation only: no
log check, no snapshot but the examples'.

**Done.**
- **The combo cue** (policy.ts `comboIcon`, `comboNext`; docs/design/rules.md "The combo cue under the queue"): it
  holds while the combo's icon is up and timing.ts `windowsAhead` names nothing ahead of it (under `free` as before).
  The reaction delay runs from the icon's coming up: playRules reads an icon cue's onset with the icon up
  (`CueEnv.iconUp`) and its firing with the queue, so a combo fires as soon as the player's own press of the older
  icon makes it next. A fresh delay from becoming next (the first version) cost three of the four teams 0.5–0.8%
  (paired, 32 fresh seeds, both starts). Paired against the base, the kept version (objective across starts):
  Estella −0.17% ± 0.32, Ink Melt +3.29% ± 0.82 (full +9.58% ± 1.31, zero −3.02% ± 1.21), Kay team −0.10% ± 0.36,
  Perlica team −0.06% ± 0.23: noise but Ink Melt.
- **The hand guards**: Ink Melt's rule 5 "no other combo lit" (round 57) is implied by the cue: dropped, +0.06% ±
  0.55, complexity 60 → 57. The Kay team's rule 7 had stayed unguarded (round 57: the guard −1.10% ± 1.47, no gain) and
  needs nothing now.
- **diagnose**: per combo the seconds its icon was up, behind an older icon (and whose), and holding newer icons;
  findings for a combo icon that holds newer ones with no rule pressing it, and for a rule whose first press came
  while a later combo step's icon waited behind an older one (`PolicyDiagnosis.startedBehind`, through a fifth
  `PolicyObserver.press` argument with the state).
- **checkRuleRun**: `ultimateBuffs` leaves out a buff a trigger ends while giving a buff another ultimate of the kit
  needs (`available`): only Arcane's gloompurger_array (into gloompurge_arcana) over every kit; Liino's
  cosmovoice_amp stays a cut. The Kay team is in tests/policy-stepping's EXAMPLE_TEAMS; the checks moved to
  tests/policy-checks.test.ts (the file passed 40 s; scripts/split-tests.ts).
- **team-ab** at the final code against 1ce3b19 (sustained DPS, 32 seeds, full energy / from zero): Estella 63,953 →
  64,039 (+0.13%) / 61,009 → 60,708 (−0.49%); Ink Melt 66,722 → 73,311 (+9.88%) / 66,406 → 64,285 (−3.19%); Kay
  team 95,216 → 95,327 (+0.12%) / 97,491 → 97,185 (−0.31%); Perlica team 68,774 → 68,779 (+0.01%) / 69,950 → 69,863
  (−0.12%). `npm run smoke` passed.

**Decisions.** No registered reading for the old cue: it is a model of the player, not of the game, whose order is
combo-queue's; the evidence is in rules.md. The icon-up onset over a fresh delay: the player has seen the icon and
the press that makes it next is the player's own.

**Dead ends.** Bare Wulfgard and Ardelia combo rules after their Ink Melt sequences (as rule 6 is for Laevatain):
−6.74% ± 0.78 (Wulfgard's), −6.54% ± 0.82 (both): docs/tried/2026-12-07-ink-melt-bare-combos.diff. Ink Melt from
zero stays 3.0% below its round-57 number: its list was searched under the old cue; a guided search under the new
one is the next step (open-problems "The rules lists under `queue`").
