## 2026-12-26: Round 142: a status's own crit is heard, in both engines

Goal: a Lift's or a reaction's own damage rolls a crit in the game, and the effects "on any crit" of its operator hear it;
no rule list's fight had that. It could only make Rossi and Chen too weak.

- **Who hears it, by the data** ([engine-rules](../engine-rules.md) C4, C11): every status's damage can crit at its
  operator's Crit Rate, only Combustion's ticks can't. Of the four listeners to a crit (abilityEvent 44) three have no
  damage mask and hear all of them: Lupine Scarlet's layer, MI Security's ATK and Rossi's `ult_critical_firedamage`, which
  nothing refers to. Artzy Tyrannical's names battle and combo skills and hears none, nor does Rossi's Seething Blood
  (event 43, masked). The logs agree where they can: at 51 moments with a Lift Lupine Scarlet gained as
  many layers as there were crits, every time (scripts/probes/crits/status-crit-layers.ts); MI Security's layers aren't listed.
- **Built**: a status rolls its crit where rules are played (`distribution`) if a trigger could act on it; the trigger hears it with
  the others of that status, in the kit's order. A team without such an effect plays every fight as before, to the last draw.
  In the core the crit is a field of the status's event; as an event of its own it acted in another order.
- **Why the held-back patch parted on two landings**: its core heard a reaction's crit before the hit's own triggers, the old
  engine after them, so an extra hit of Rossi's already had the final's bonus. The old order stays: in the logs it only
  happens at full layers, where nobody can tell.
- **The teams** (team-ab, 15 lists with Rossi, 256 fights each against round 143): +0.16% ± 0.02 over all, by player
  tight +0.13, logs +0.15, casual +0.19 (each ± 0.04); no list by more than 0.41. A fight of Rossi's has 26 to 31 crits of
  statuses beside 610 to 830 of hits: the 16 layers come a little sooner, no more. One cell is a loss beyond twice its
  error (si-mimino-rossi-akekuri-casual-stronger under the tight player, −0.40% ± 0.17): one of 45, and the same list gains under the
  other two. No list with Chen exists.
- **The logs**: no log's verdict moved. The check takes its crits from the log and never rolls, so nothing counts twice.
  An expected-value run rolls none, `mutedCritTriggers` goes by the team's triggers and named these two already.
- **Not built**: telling a watched fight on the core which status crits the log shows ([why](../design/lean-core-stage5.md)). It
  rolls them: 82.4% of the hits exact against 82.3% before.
- **The review** found two faults no kit meets, both fixed with a test: the core put the triggers of every event in the kit's
  order, a Link's too, whose list goes by who gained it; and it counted an Arts Burst's crit for no cast, where a trigger acts once a cast.
- **Speed** of the core, against round 144: no slower by count, 31,445 instructions a landing for 31,469
  (`node scripts/probes/speed/lean-instructions.ts e3d5b194`); by time undecided, on a busy machine
  (`node scripts/lean.ts speed --against e3d5b194`: a run ×1.011, 0.965 to 1.060, a landing ×1.011, 0.964 to 1.059).
- A dead end: a second event for the crit in the core, equal on every example team, apart on made-up kits. The kits made at
  random found it, not the examples.
