## 2026-12-22: Round 86: Akekuri's team as the example, and who takes Mimino's slot

**Goal** (the owner, 2026-12-21): "consider the Si, Mimino, Rossi, Endmin
team replaced with Si, Mimino, Rossi, Akekuri team from now on. Also, run
a sweep to see if Mimino is the best option for her slot in the team."

**Done.**
- Akekuri's gear: the owner confirmed the Frontiers set and full upgrades,
  the pieces not; "most likely" datafield.cc's set, now worn in place of
  the placeholder (−0.46% ± 0.86 on the same list: noise).
- The reference: five guided searches at a larger budget (each operator in
  slot 1, two starting lists) kept nothing over round 80's list; Si,
  Akekuri or Rossi first tie, Mimino first no better. Akekuri's battle
  skill rule dropped (+0.39% ± 0.52), her ultimate's rule moved above
  Rossi's (the same play).
- The sweep: 26 candidates in Mimino's slot, three to four starting lists
  each (8 seeds), one search at round 80's budget, 32 seeds from 1001; the
  top five at the reference's budget, 48 seeds from 2001, tight and casual.
- The team promoted to examples/, the Endministrator's three files to
  examples/variants/ with the tests that pin that team; Gilberta's team
  kept as examples/variants/si-gilberta-rossi-akekuri.*; page
  docs/teams/si-mimino-rossi-akekuri.md.

**Result.** Mimino isn't the best: Gilberta +25.91% ± 0.73 (casual +10.88%
± 0.96 on her plain list; in Mimino's own gear +17 to +25%, casual +9.6%),
Arcane +8.50% ± 0.73 (casual +7.69%), Pogranichnik +8.91%, Perlica +7.28%,
Liino +4.31% (these three about 0 played casually); the Endministrator ties
Mimino (+0.15% ± 1.04). Mimino's battle skill takes a net 50 SP 15 times a
fight from Rossi, and Rossi's own Lifts keep the Vulnerable her Ambrage
needs (37.4 of 38.4 battle skills with Gilberta). The new example team is
+11.5% over the Endministrator's (casual +10.3%).

**Decisions.** The candidates' lists were found under the tight player: for
Gilberta the longer the search, the worse the casual player did (+10.9,
+9.1, +7.8%), so the page gives the owner the plain list first. The sweep
ran on one tree (932a3b8d with the gear); main was merged after it, and the
rows the old example checks had touched (Mimino first, Pogranichnik's long
list) were played again there.

**Problems.**
- Ardelia's ultimate threw ("13 landings of 11 planned"): a jump during a
  hold skips too little (docs/open-problems.md, "A jump under a running
  hold skips too little"). An engine fix moves logs, so it is left; her row
  was played in a copy with that throw off.
- The lock's queue: up to 65 min of wait per ticket. Resumable batch
  scripts that read their inputs when their turn comes kept the waits to
  one per phase, but one held the main lane 24 min past its estimate and
  was stopped for the lead's premerge.

**Left.** The owner's gear for Gilberta and `efsim gear-loop` on that team;
lists searched under the casual player for the top two; the controlled
operator on the new team.
