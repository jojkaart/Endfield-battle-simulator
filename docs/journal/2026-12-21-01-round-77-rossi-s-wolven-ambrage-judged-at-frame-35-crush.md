## 2026-12-21: Round 77: Rossi's Wolven Ambrage judged at frame 35; Crush against her battle skill

**Goal.** The owner, in game (2026-12-21): "Rossi's battle skill definitely
doesn't do Wolven Ambrage if used on a target without vulnerability." The
brief suspected the engine gave her the Ambrage from her own Lift (frame
35, before the jump at 37). Then the owner's question: is the
Endministrator's Crush worth pressing in the Si team at all?

**What the engine did.** Not that: the kit's jump (`jumps: [{at: 37, if:
{enemyVulnerable: 1}}]`) was judged at the cast (casting.ts castJumps),
before her Lift, and tests/kit-rossi.test.ts already pinned "no Ambrage on
an enemy without Vulnerable". The owner's team runs agreed: of 97 presses
(seeds 1001–1004) the one without Vulnerable had no Ambrage and the 96 with
it had theirs. The logs agree too: every logged Ambrage (33 in 16 Rossi
fights) matched one to one, no replay-only or log-only projectile, and
the casts on a clean enemy (six of 0c14's eight) without one.

**What was off, and the fix.** The data reads Vulnerable at frame 35
(CheckBuffStackNumAdvanced, before that frame's Lift), not at the cast: a
stack running out (or a teammate's arriving) in those 35 frames flips it.
A new trigger action `judgeJump` (events.ts) judges a kit jump again from
a delayed cast trigger, before that frame's landings; the cast's own
judgement stays the forecast its plans read. Rossi's kit:
`follow_attack_check` (delay 35). The test: a stack from her first Lift
(to frame 635) still up at a press at 630 gives no Ambrage now. A replayed
cast whose landing from the judged frame on the log pinned earlier has
passed the check (0c14 187.95 s: her Lift logged 3 frames before the
kit's 35 read its own stack as one from before, an unlogged tail cut,
tests/tail-cuts.test.ts): the cast's judgement stands there.

**Measured.** `npm run measure -- --base 17fc5628 --hits --unaided
--with-smoke --with-team-ab 17fc5628`: no log's verdicts moved, no
development log moved, the unaided runs the same (−25.6%), team-ab every
team's fight the same. The owner's team (owner gear, 32 seeds from 1001):
the example list 69,316 before and after; of the variants only Crush at 4
stacks before Rossi's battle skill moved (−8.45% → −7.62% ± 1.46), where
her presses meet a stack running out.

**Crush.** scripts/probes/planning/press-value.ts (new): one press alone on
the example's Rossi battle-skill states, 27 s, nothing else pressed: Rossi
122,459 with her Ambrage, 34,054 without; Crush 86,670 / 116,125 / 147,368
/ 179,586 at 1–4 stacks. Alone Crush at 4 beats her by ~57k; in the fight
each costs ~265k downstream (Rossi's battle skills 24.7 → 18.8 a fight, 4.6
of them on a clean enemy, combos 27.8 → 24.4, ultimates 8.1 → 6.9,
Mimino's combos 13.0 → 10.7). Rossi waiting for Vulnerable after it:
−8.37% ± 1.56. Crush then Mimino's combo (her explosion puts a stack back;
Crush doesn't open her window) when her icon is lit: +0.51% ± 0.83 at 4
stacks, +0.43% ± 0.61 at any, half a Crush a fight. The lead's round-76
set-up variants tie (+0.44% ± 1.38). No variant wins: the example list
stays; docs/teams/si-mimino-rossi-endmin.md has the tables.

**Decisions.** judgeJump re-judges a kit jump rather than moving its
decision off the cast: castJumps' forecast feeds the cast's plans,
windows and the search's paths, which a later decision would have broken.
The replay guard keeps log-pinned landings from reading as "before".
