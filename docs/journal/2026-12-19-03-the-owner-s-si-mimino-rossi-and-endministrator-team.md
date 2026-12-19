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
  whenever it's down, Rossi's battle skill from 100 SP.
- Team numbers (32 seeds from 1001, sustained DPS, the mean of both starts ± se): Si, Mimino, Rossi, Endministrator
  68,084 ± 643 (full 67,681, zero 68,486); Typhoeus-Kay 95,297 ± 431; Ink Melt 70,327 ± 399; Typhoeus-Perlica
  69,887 ± 378; the owner's Estella team 59,744 ± 224.
- Controlled operator (paired against Si): the Endministrator +0.81% ± 1.15 (noise; +0.41% ± 0.68 on 48 more seeds),
  Rossi −2.61% ± 1.02, Mimino −10.29% ± 1.31. The example keeps Si (tied, named first by the owner).
- Mimino controlled, basic attack 9 → 10 / 11 / 12: +0.46% / +1.07% / +1.74% (± 0.00: every press the same); her
  basic attacks 6.2% of the team's damage at 9, 7.6% at 12 (full energy).
- team-ab's default teams are five: SHORT_SEED_TEAMS 4 → 5 (scripts/team-ab.ts), so the default run stays one short
  ticket; tests/team-ab.test.ts reads the constant; the team joins tests/policy-checks and policy-stepping;
  docs/for-the-lead/si-mimino-rossi-endmin-team.md proposes CLAUDE.md's "five" line.

**Decisions:** Si kept as the controlled operator on a tie, the choice left to the owner in the scenario's description
and the team page. The opener's Endministrator ultimate is given up from zero after 6 s; Si's battle skill alone as
the opener is noise (−0.66% ± 0.98), so the searched opener stays.

**Caveats:** the logs fit each kit within ±1% bias (bias probe at 3b37116e); the unaided simulation runs the four
operators −29.0% (Rossi), −22.7% (Si), −22.5% (the Endministrator), −4.7% (Mimino, 3 fights) against every log's
mean −25.2%. `mimino-zone-reach` `none` costs the team −2.20% ± 0.02; tests 137 and 138 read no kit reading.

**Problems:** a guided search from the hand list with Si controlled ended on another list 9% lower than the one found
with Rossi controlled: one search per controlled operator from one start isn't enough here; starting the others from
the best list found settled it. No kit or engine error found.
