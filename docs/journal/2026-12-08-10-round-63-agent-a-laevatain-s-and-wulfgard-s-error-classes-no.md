## 2026-12-08: Round 63 agent A: Laevatain's and Wulfgard's error classes, no kit change

**Goal** (base 2737b5a): the Ink Melt team's kits. Laevatain's bias by skill kind (6 of 18 fights beyond ±2%), her
matched and one-sided error, Wulfgard's one-sided landings; fix what a simulation reads, a log-only class to
open-problems.

**Found** (docs/open-problems.md "Laevatain and Wulfgard, round 63"): no kind of Laevatain's is off one way (basic
+0.34%, battle +0.43%, combo +0.08% mean, medians 0.00–0.27%; status +14.6% is 7b54's one tick). The six fights
beyond ±2% are one or three hits each, every one log-only or already an item: db87's ×1.435, 1a77's lost Melting
Flame use-up (the held-back JUMPDROP / tail-whiff diffs), c779's combo hit read with the Scorching Heart it starts (1
fight of 3), 8555's edges (a Stagger edge in one ms, Si's Amp, Forgeborn's start), and the two several-target
fights. Her one-sided dots and attack-4 projectiles are cast-gap landings with no own effect (f879 87.13 s's
empowered cast loses 7 dots while 93.97 s's keeps all: no path rule). Wulfgard's one-sided landings pair up as
Combustion ticks and bursts displaced by the enemy's clock (c703, c779, a7a7); Scorching Fangs missing on c703's last
ticks is the hidden holds moving the buff's end and not the tick. His P5 combos and his gain: unchanged items (Ink
Melt's Wulfgard is P0).

**Decided:** no kit or engine change, so no measure, smoke or team-ab: nothing found moves a simulation the same way
across fights. One question only the game answers: in-game test 130, whether a combo hit at 4 Melting Flame restarts
Scorching Heart (c83c 70.06 s yes, 458b 162.24 s no, both in Twilight; test 22's battle-skill gain at 4 never does).

**Dead ends:** the data gives no difference between the combo's and the explosion's gain (both CreateBuff
buff_chr_0016_laevat_energy; its stack-change handler re-creates the icon buff at count 4), so test 130 can't be
answered from the tables.
