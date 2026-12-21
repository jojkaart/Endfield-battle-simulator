## 2026-12-21: Round 81 A: buffs per hit measured, under the bar

Goal: the speed brief's suspicions 1 and 2 (every landing scans every buff;
the modifier totals are recomputed per hit though they change only with the
buffs), measured first, built only above a 10% bound.

Done: scripts/probes/speed/buff-scans.ts, a loader hook (round 79's spreads.ts
pattern) that counts per damage computation the buffs listed, active and
reaching, and that changed the damage, and how often the totals' inputs repeat
the last computation's; `--bound` makes the scans and totals ten more times and
reads the added CPU. Base 17c275af, under the lock: the Si team's 4-seed rules
run 23.4 buffs listed, 11.9 reaching, 4.8 changing the damage, 44.5% of the
totals repeats, the four parts whole 0.55 s of 11.23 s (4.9%, 11.6 µs a
landing of 236 µs); c77c 71.4 listed, 49.4 reaching, 5.0 changing, 14% repeats,
0.43 s of 17.08 s (2.5%). The numbers in docs/design/damage.md "Buffs per hit
(round 81)".

Decision: the suspicions hold as counts but not as CPU: removing the avoidable
half saves at most 2–3% of a rule run, 1–1.5% of a log replay; nothing built
(the brief's stop rule). The owner's later relaxation (small floating-point
drift allowed) doesn't change it: the bound is on the work, not on its order.
