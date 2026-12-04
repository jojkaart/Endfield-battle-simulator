## 2026-12-04: Round 43 operator bias: the signed bias measure and what it ranks

**Goal.** Round 43's "operator bias" question (base 7a4a1cb): which operators the engine gets consistently high or
low on the hits it matches, and why. The scoreboard's |damage error| and "own matched" share are unsigned: a +2% in
every fight and ±2% noise read the same, but only the first skews a team comparison.

**Done.**

- **The measure** (packages/logs bias.ts `operatorBias`): per operator and fight, counted ÷ logged − 1 over its
  matched landings, in total and per skill kind (basic, battle, combo, ultimate, trigger, status). Left out, and
  counted per operator: a hit whose crit the log doesn't give (TotalsCrit "expected"), a capped kill, a several-targets
  twin (a landing counted on two targets, or two parts on one logged hit; only parts with a `target`, so a volley's
  projectiles sharing skill, hit and frame aren't twins: the first version called 123 of 0c14's Rossi and Si hits
  twins). A recorded burst counts at its own share.
  - The snapshots' describing key `bias operator <id>` (snapshotentry.ts operatorBiasKey; scripts/accuracy.ts
    `isDescribingKey`, and `isHoldoutOmittedKey`: never in a hold-out's entry).
  - docs/accuracy.md's By operator table: Bias mean, median, spread, beyond ±2%, and a line over every
    operator-fight.
  - measure's "Operator bias" lines (measure-worker Shares.bias): per group operator-fights, mean, mean |bias|,
    beyond ±2%, and the development operators whose mean moved; the hold-outs one aggregate
    (tests/holdout-blindness.test.ts: a hold-out-only operator in its fixture would fail a leak).
  - `node scripts/probes/bias/operator-bias.ts --fights`: per operator ranked by |mean| × share, per kind and per
    fight, the hits left out.
- **At the base:** development 260 operator-fights, mean −0.16%, mean |bias| 1.01%, 34 beyond ±2%; the hold-outs
  116, mean +1.60%, mean |bias| 2.58%, 21 beyond. The ranking: Avywenna (−1.51%, two fights), Ember (−2.23%, median
  −1.75%), the Endministrator (c703 −4.0%), Chen (f574), Typhoeus (three fights), then Arcane: 71 fights, mean
  −1.20%, median −0.44%, her status kind −2.19% (pooled −2.09%).
- **Fixed: burst-made weapon debuffs missed the bursting hit.** wpn_funnel_0008's (Detonation Unit), wpn_funnel_0016's
  WILL burst and wpn_funnel_0020's triggers (abilityEvent 127, the wielder applies an Arts Burst) act before the
  burst's damage (`beforeDamage`), as wpn_funnel_0019's did: d774's first bursts read ×1.144 off, the debuff's value
  at its skill level 4, 85b2's and 1cd1's ×1.252 at level 9; 543f's Nature bursts plain with 0020's layer. Measured
  one at a time against the plain tree: 0008 development 6 better, 0 worse, hold-outs 2 better; 0016 development 19
  better, 1 worse, hold-outs 12 better, 0 worse; 0020 543f plain 260 → 264. Arcane −1.20 → −0.4% (median −0.4 → +0.0%, beyond ±2% 15 → 6 of 71 fights).
- **Scoreboard** (snapshots:update against the snapshots at 7a4a1cb):
  - verified plain 78.9 → 79.2%, |damage error| 1.5 → 1.4% (2 better, 1 mixed);
  - development plain 87.0 → 87.1%, mismatch 2.6%, |damage error| 0.9% (25 better, 0 worse, 9 mixed);
  - hold-out plain 75.9 → 76.0%, mismatch 8.8%, |damage error| 3.5% (14 better, 0 worse, 3 mixed);
  - earlier plain 86.8 → 86.9% (5 better); several targets plain 85.4 → 85.9%, |damage error| 3.2 → 3.5% (7b54
    4.9 → 6.8%: within ±5% 5 → 4 of 6);
  - bias: every operator-fight (no hold-out) mean −0.3 → −0.1%, mean |bias| 1.2 → 1.0%, beyond ±2% 68 → 58; the
    hold-outs' aggregate +1.60 → +1.67%, mean |bias| 2.58%, 21 beyond (measure).
  - the snapshots gained `bias operator <id>` (keys added only in 46 logs, 183 keys); tests/hitexport.test.ts
    allows a burst's hit a difference (0eef 3.73 s reads plain with the WILL burst debuff the log doesn't list).
- **team-ab** (--base 7a4a1cb): two teams moved, each by a few hundredths: estella-si-akekuri-arcane sustained DPS +0.01% (full and zero energy; its 60 s timeline +0.06% / +0.03%), typhoeus-arcane-liino-perlica +0.02% (timeline +0.02% / +0.03%). Both carry Solemn Phalanx: its WILL burst debuff now on each burst's own hit; Arcane's share stays about 7%.

**Not changed, and why** (docs/open-problems.md "Operator bias").

- Avywenna's 9847 stretch and Ember's talent layers are the log check's (a listing that lags, layers the totals take
  from the listing where the verdict assumes more), not their kits; Ember's layers come from the enemy's hits.
- The Endministrator's c703 bursts read only Staggered: a Stagger timing question.
- Purrchena's 04d4 is a build offset (fit-build: two attribute nodes, weapon level 87), the fixture's.
- Chen's Swordmancer hit takes the layer her skill hit makes in the replay, not in the game: 1% of her damage.
- The brief's other candidates (Laevatain, Perlica, Estella, Yvonne, Ardelia) have medians within ±0.5%: their
  unsigned "own matched" share counted crit-expected hits and mismatches.
- wpn_funnel_0014's combo burst: no log has it (docs/tried/2026-12-04-funnel-0014-combo-burst-before-damage.diff).
