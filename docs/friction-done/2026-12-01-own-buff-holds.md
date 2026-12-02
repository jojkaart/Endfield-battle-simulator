# Which holds stretch an operator's own buff (2026-12-01)

Task: accuracy round 30's "own buffs" lead: why the replay's end of Rossi's unlisted combo crit buff is late in some
windows and early in others (802e −10.0%), which stops hold a self buff, checked against the listed ones; and whether
8056's 62–68 s is a whole-game pause. Branch worktree-agent-a4bc9cafda9686cd3.

## 1. A rule that shortens buffs moves every other clock through the hidden holds, and no view says so

- **What happened:** own-slowdown `spares` (and less so `created`) cost 00ae 106 plain, c703 33, 9555 21. Each took a
  `zmdlogs hits <fixture> --against own-slowdown=spares` run (several minutes each) to see that none of the moved hits
  were Rossi's: Gilberta's Susceptibility at another Vulnerable count (00ae), Wulfgard's Combustion ticks 0.1–0.37 s
  late (c703), Arcane's debuffs around 86 s (9555), all because the shorter listed own buffs asked more hidden hold and
  the placement put a unit elsewhere (a WIDE unit at its window's midpoint in 9555). Then a 70-minute scratch probe
  (scratch/drops.ts: logBuffReplay under each reading, hiddenHolds.dropped and total per log) to compare the readings'
  clock agreement.
- **Cause:** the hold placement couples every clock of a fight; measure reports the verdicts that moved, not that the
  hidden holds moved under them; `zmdlogs holds` shows one reading at a time.
- **Suggestion:** measure's per-variant summary: one line per moved log with the hidden holds' change (total, units
  added/moved, dropped bounds) when the variant moved them, and a run-wide sum of dropped bounds and their asks per
  variant (what scratch/drops.ts printed); `zmdlogs holds <fixture> --against <id>=<r>` listing the units each side
  places and the clocks that differ.
- **Files:** scripts/measure.ts, packages/logs/src/views.ts (holdsView), packages/logs/src/holds.ts.
- **Why it helps:** a timing rule's knock-on through the holds is the commonest cause of a "worse" log in this family
  (rounds 9, 22, 30); seeing it in the measure saves a `hits --against` per log and the decision "the rule or the
  placement?" becomes a line.

## 2. No tool reads an unlisted buff's end from the damage

- **What happened:** the lead's starting probe (scripts/probes/rossi/combo-crit-ends.ts) looked 1.5 s around each
  replay end and missed windows (9a80 6.83 s, ×1.333 at 24.97 s, 1.7 s past the replay's end). I wrote three scratch
  scripts (cc1/cc2/cc3: hit records' logged ÷ predicted against the crit zone, the replay's applied stops, ends under
  each subset of stops) before the rule question could even be asked; the hit records' `landing.modifiers` carry the
  kit buff key (`owner:id`), which I first matched as a bare id and got nothing.
- **Cause:** `zmdlogs clock --kit-buff` and `replay --against-lanes` read a buff's end from its listing only;
  `zmdlogs timing` toggles buffs per hit but groups by pattern, not per instance end.
- **Suggestion:** `zmdlogs clock --kit-buff owner:id --by-damage`: for an unlisted buff, per instance, its holder's last
  hit that fits only with it and the first after that fits only without it (the damageclocks.ts logic in
  docs/tried/2026-12-01-damage-clocks.diff, `damageSides`), beside the replay's end, as the listed lanes are now.
- **Files:** packages/logs/src/clockview.ts, a damage-read helper (docs/tried/2026-12-01-damage-clocks.diff's
  damageSides).
- **Why it helps:** every unlisted own buff (Rossi's, Kay's, Arcane's modes) has the same question; the scratch work was
  most of the first hour.

## 3. Variant measures take an hour and queue behind premerges

- **What happened:** `measure --variant a --variant b --variant a,b` ran ~50 min (106 logs per variant, serial), the
  second (two variants) another 45 min, plus 20–30 min queues behind other agents' premerges for each locked job
  (smoke, team-ab, a single-threaded probe); `--plain-from` refused the earlier plain tree because the WIP commit had
  changed packages/.
- **Cause:** each variant replays every log; the plain tree's reuse keys on the whole packages/ tree, so a commit of a
  reading's registry entry (no behaviour change at the default) invalidates it.
- **Suggestion:** `--plain-from` accepting a tree whose difference from the earlier one `node scripts/identity.ts`
  (or the answer cache) shows to be behaviour-neutral at the defaults; measure's estimate line naming the per-variant
  minutes so a three-variant run is planned as such.
- **Files:** scripts/measure.ts, scripts/answer-cache.ts.
- **Why it helps:** a reading's variants are the normal way to test a rule; halving the wall time doubles the rules
  tried per round.

## 4. Small view rough edges

- **What happened:** `zmdlogs holds --why` takes a required regex argument (`--why .` for all) that the usage doesn't
  name; `zmdlogs clocks --around` accepts only `break`; holdClocks' verdict text differs between the replay
  (`bound: …`) and the view (`a clock (asks …): kept`), so my filter on the view's word found nothing; `away --casts`
  pairs basic hits across two casts (8056's "stretched" pairs were new casts) without saying a pairing across a
  restart is possible.
- **Cause:** options documented by example, not by signature; the view rewords the record.
- **Suggestion:** the usage lines `holds --why <regex>`, `clocks --around break`; one verdict vocabulary (the view
  prints the record's); `away --casts` flags a basic pair whose second hit fits a new cast of the same skill (its kit
  frames from a later start) as "or a new cast".
- **Files:** packages/cli/src/commands/zmdlogs.ts (usage), packages/logs/src/views.ts, packages/logs/src/awayview.ts,
  packages/logs/src/holds.ts (ClockWhy verdicts).
- **Why it helps:** minutes each, but they recur.

## What worked well

- The engine assumption registry: a reading per hypothesis, measured side by side, kept or dropped without code churn.
- `zmdlogs clocks --all --json` answered "does Rossi's combo hold the enemy less?" in one jq line.
- `node scripts/tried.ts new` plus `git revert -n` / `git add -N` kept a committed-then-dropped module as a diff cleanly.

## Outcome (round 29)

- 1 (A rule that shortens buffs moves every other clock through the hidden holds, and no view says so): done but the
  holds view under two readings (carried: 2026-12-02-backlog-after-round-29.md point 4). Done (89be955): the measure
  worker records each log's holds in brief (HoldsSig) and measure prints per variant the logs whose holds it placed
  again, with the run's dropped bounds and their asks (hold-outs a count). `measure --logs 00ae,c703,9555 --variant
  own-slowdown=spares` at round 29: "2 of 3 logs; dropped bounds over the run 25 → 27, asking 6.30 → 8.68 s", 00ae
  4.60 → 6.22 s of holds (9 → 12 units, placed elsewhere), c703 dropped bounds 13 → 15.
- 2 (No tool reads an unlisted buff's end from the damage): done (6e9cf87): `zmdlogs clock --kit-buff owner:id
  [fixture…] --by-damage [--verbose]` (packages/logs damageclock.ts, the tried diff's damageSides as a view): 9a80's
  6.83 s instance reads on to 24.99 s and off from 25.37 s, +2.23 s past the check's replay's end.
- 3 (Variant measures take an hour and queue behind premerges): the reuse is already so: `--trust-plain` (round 23)
  reuses an earlier plain tree across a code change, and the refusal at the base already says "(--trust-plain would
  reuse it)". Done (89be955): a variant run says when queued "n variant(s) beside the plain tree: n+1 replays of every
  selected log, ~m min each, ~… min of work" with the narrower forms.
- 4 (Small view rough edges): the usage lines were already so at the base (`[--why <regex>]` and `[--around break]`
  in `zmdlogs`' usage); done (785cea8): `holds --why` prints a bound as the record does (`bound: <tag> (a clock asking
  … s): kept`), and `away --casts` names a basic pair whose second landing fits a new cast of the same skill ("or a new
  cast from 66.59": both of 8056's pairs).
