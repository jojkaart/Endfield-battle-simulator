## 2026-12-04: Round 45: time gates (Final Stroke beside her action, startCdFrame, Laevatain's combo lock)

**Goal.** Round 45's "time gates" brief (base 19e74c0): open-problems "Time gates" items 1 (Laevatain's combo lock),
7 (castData.startCdFrame unread) and 2 (Si's Final Stroke's empty window), then items 3–4 as time allowed.

**Done.**

- **Si's Final Stroke runs beside her action** (df7954d, chr_0036_jsspsi.json). Its SkillData has a
  switchToBuffConfig with asSkillCast and buff_chr_0036_jsspsi_xianjing_inkboom under a condition that always holds
  (CheckEntityNum on herself; the EntityBB_issoulfinish check disabled): the press creates the inkboom and plays no
  timeline, so her action, lock and chain go on (KitSkill.beside, as Last Rite's and Liino's asSkillCast casts),
  and its trigger ends Artful Intent at once (final_stroke without its delay of 12). The logs agree
  (scripts/probes/timing/final-stroke.ts): of the 39 development Inksoul bursts with a battle-button event in the
  2.5 s before, 9 come 9–14 frames after it (13 in 4), none at the timeline's 25. Its empty window 9–38 is then never
  read for her. Measured against 19e74c0 (scratch/measure/2026-12-04T23-47-58): no development verdict moved; the
  hold-outs' aggregates unchanged (plain 76.0%, mismatch 8.8%, mean |damage error| 3.5%; one hold-out "worse" in
  totals, counts only); time gates, early battle skills development 24/725 → 18/716, hold-outs 12/311 → 5/304.
  `beside` takes a Predicate and `{"all": []}` fails the schema (at least one item): `{"potentialAtLeast": 0}` is the
  always-true one (a `buffActive: inksoul` condition left f4d7's forced Final Stroke on its timeline).
- **castData.startCdFrame** (b4aff7b, 43d2eb9): compiled into SkillTiming.startCdFrame (skillData.ts) and read by
  resources.ts castCooldowns (one function, the "resources" agent's file, committed alone): a skill's cooldown, and
  its group's, start that many frames after the cast (Lifeng's combo 9, Lifeng's and Meurs's ultimates 9, Rossi's
  combo 2 12; many basic attacks, which have no cooldown). Measured against df7954d: no verdict and no gate count
  moved (the log check places casts from the log). `zmdlogs cooldowns`: Lifeng's least combo slacks 0.53 → 0.23 s
  (8273, inside a stop) and 0.87 → 0.57 s (d4fb), still positive; Rossi's combo 2 slacks unchanged (a later cast's
  cooldown decides her ready frame).
- **Laevatain's combo lock: no change.** 64 combo → basic pairs, 33 before frame 57; in Twilight 10 of 17 at 42–45
  frames, outside a spread over 32–56. Ruled out: any clock reading (her slow-down ends at frame 18, before the
  hit's buff starts at 20: hit → lock 16 frames on any clock, hit → basic 4 at the mode), a late start (event lags
  +0.03 s world), one "exclusive less own hold" rule across operators (Arcane, Perlica, Typhoeus press at the lock),
  a frame-45 action in her combo's SkillData. No mechanism, so no per-operator value: in-game test 121 (one ZMDLogs
  upload, mashing the attack through her combo without dodging, in and out of Twilight).
- **Kay's combo before its cooldown** (102 pairs, 7 early): six of them after a cooldown the replay already cut
  (`set` 2.3–5.1 s against 6 s), one (543f) by about the teammates' ultimate stops between; the reduction's source
  not traced. Open-problems "Time gates" items 1, 2, 4, 7 rewritten.

**Team numbers.** `node scripts/team-ab.ts --base 19e74c0`: only estella-si-akekuri-arcane moved (Typhoeus's team
the same). Its 32-seed rules runs are unchanged (full 55,441, zero 55,256: the rules press no Final Stroke); its
scenario's 60 s timeline 61,213 → 60,822 (−0.64%, full) and 37,853 → 37,861 (zero). The examples still play (`npm
run smoke`); five examples' snapshots move with Si. Tests: 0eef's one INSIDE flag was this Final Stroke (held by
Initial Stroke's window), so tests/views.test.ts reads the gate words from b7b3's Estella combo.

**Dead ends.** Rossi's 6a02 combo-2 pair (slack 0.27 s) looked like counter-evidence to startCdFrame until the view
showed its ready frame set by a later cast. A `beside` of `{"buffActive": "inksoul"}` left f4d7's forced Final Stroke
on its timeline.
