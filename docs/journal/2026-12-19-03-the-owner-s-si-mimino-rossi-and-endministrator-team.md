## 2026-12-19: The owner's Si, Mimino, Rossi and Endministrator team

**Goal:** the owner's new team as a fifth example team (scenario, zero-energy companion, a searched rules list, its
numbers beside the other four), the owner's builds of 2026-12-19; the controlled operator is the owner's open choice,
so each of the four as the controlled one; Mimino's basic attack level when she is controlled.

**Done:**
- examples/si-mimino-rossi-endmin.scenario.json, -zero.scenario.json, .rules.json; docs/teams/si-mimino-rossi-endmin.md
  (builds, how the team works, the rules in words, the controlled operator table, the caveats). Builds inline: P0 but
  the Endministrator P4 (chr_0003_endminf: the owner, the gender makes no difference to the kit), weapons [9, 9, 4],
  Rossi's [9, 9, 5] (one dupe), Mimino's skills 9/12/12/12; gear the placeholder builds' (the owner).
- The list: a hand list screened by hand (Si's battle skill from 100 SP +7.5%), then `efsim rules --guided` with Rossi
  controlled (+7.00% ± 0.69 on seeds 2001–2048); guided searches from it with Si, Mimino and the Endministrator
  controlled kept nothing confirmed. Ultimates when ready, combos when lit, Mimino's MOVE 1, Si's Artful Intent
  whenever it's down, Rossi's battle skill from 100 SP; Rossi's combo not within 7 s of his ultimate's press (the
  rules check, tests/policy-checks.test.ts: a combo past the ultimate's uncuttable frames cancels it and its Crit DMG
  buff, 3 runs of 8 without the guard; the guard +0.69% ± 1.06 on 48 seeds, noise; complexity 44 → 64).
- Team numbers (32 seeds from 1001, sustained DPS, the mean of both starts ± se): Si, Mimino, Rossi, Endministrator
  69,515 ± 639 (full 69,305, zero 69,725); Typhoeus-Kay 95,297 ± 431; Ink Melt 70,327 ± 399; Typhoeus-Perlica
  69,887 ± 378; the owner's Estella team 59,744 ± 224.
- Controlled operator (paired against Si): the Endministrator −1.22% ± 1.32 (noise; −0.03% ± 0.91 on 48 more seeds),
  Rossi −4.07% ± 1.08, Mimino −12.57% ± 1.04. The example keeps Si (tied, named first by the owner).
- Mimino controlled, basic attack 9 → 10 / 11 / 12: +0.46% / +1.08% / +1.75% (± 0.00–0.01: every press the same);
  her basic attacks 6.25% of the team's damage at 9, 7.64% at 12 (full energy).
- team-ab's default teams are five: SHORT_SEED_TEAMS 4 → 5 (scripts/team-ab.ts), so the default run stays one short
  ticket; tests/team-ab.test.ts reads the constant; the team joins tests/policy-checks and policy-stepping, and
  tests/team-order.test.ts's examples that read a team slot (Si's);
  docs/for-the-lead/si-mimino-rossi-endmin-team.md proposes CLAUDE.md's "five" line.

**Decisions:** Si kept as the controlled operator on a tie, the choice left to the owner in the scenario's description
and the team page. The opener's Endministrator ultimate is given up from zero after 6 s; Si's battle skill alone as
the opener is noise (−0.66% ± 0.98), so the searched opener stays.

**Caveats:** the logs fit each kit within ±1% bias (bias probe at 3b37116e); the unaided simulation runs the four
operators −29.0% (Rossi), −22.7% (Si), −22.5% (the Endministrator), −4.7% (Mimino, 3 fights) against every log's
mean −25.2%. `mimino-zone-reach` `none` costs the team −2.15% ± 0.03; tests 137 and 138 read no kit reading.

**Problems:** a guided search from the hand list with Si controlled ended on another list 9% lower than the one found
with Rossi controlled: one search per controlled operator from one start isn't enough here; starting the others from
the best list found settled it. The searched list failed the example rules check (Rossi's combo cutting his own
ultimate) only in the test, after the searches: the searches don't apply that check, so a guard went in by hand. No
kit or engine error found; whether the game lets a combo cancel Rossi's ultimate there no log was read for.
