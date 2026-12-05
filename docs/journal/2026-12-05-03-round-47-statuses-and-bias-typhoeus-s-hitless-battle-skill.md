## 2026-12-05: Round 47 statuses and bias: Typhoeus's hitless battle skill, Gilberta's field, c703

Goal: the round 47 "statuses and bias" questions: Gilberta's Arts Susceptibility at her field's entry (9847's
Avywenna item), Endministrator c703's Stagger timing, Typhoeus's weapon stacks (c77c, dbae), and the operator bias
beyond ±2%, the hold-outs as one aggregate.

Done:

- **Typhoeus c77c (−4.41% → −0.69%)**: not her weapon's stacks. The log names her battle skill `normal_skill` (the
  kit's normal_skill_floating_start); castassembly.ts withLoggedCasts looked the event up by its exact id, so her
  hitless press at 104.88 s was never a press, and inferredPress read the first hit after the landing by anyone
  (Kay's, which lists none of her buffs) for a run starting before the landing. Now an event naming its slot is the
  slot's one pressable skill (castassembly.ts `asKitEvent`, read by withLoggedCasts and loggedCastFates), and
  inferredPress also tries the operator's own next hit, for a run starting after the hit before the press (the cast
  buffs are listed from the press's ms). Measured: development plain 87.1 → 87.2%, mismatch 2.6 → 2.5%, the other
  groups unchanged; c77c alone moved (plain 787 → 838); Typhoeus's mean bias −0.34 → −0.19%; development
  operator-fights beyond ±2% 30 → 29; hold-outs' bias unchanged (+1.16% pooled, mean |bias| 2.06%, 21 of 116
  beyond). tests/slow/log-cases.test.ts pins the press and the 106.90 s burst.
- **Gilberta's field**: the rate 0.30 × (1 + 0.1 n), n the target's Vulnerable stacks at entry, fits 33 of 35
  development fields; 9847 126.09 s and 4a64 65.55 s are the replay's Vulnerable count there, not the rate
  (open-problems, the Avywenna item).
- **c703 Endministrator**: no Stagger rule shows. 50.25 s is a same-frame order or bar value; 91.63 s an
  essence_disintegration hold 0.23 s long (open-problems).
- **dbae Typhoeus**: Xaihi's Stack Overflow amp, listed from 8.61 s, replayed from 9.93 s: the hitless ultimate's
  placement (ultimateevent.ts), not this round's files.
- Laevatain (6 of 18 fights beyond ±2%) and Si (6 of 48) show no kit-wide bias by kind (medians 0.0%); their off
  parts are "assumed" matches or Stagger cases.

Not run: smoke and team-ab. The change is the log check's cast assembly (packages/logs), which no simulation reads.

Problems: a test of a whole c77c replay ran past 60 s under load in tests/decisions.test.ts; it moved to
tests/slow/. checkLog's `replay` takes the whole logBuffReplay, not its `.replay`.
