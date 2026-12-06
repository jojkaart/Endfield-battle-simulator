# Round 49 friction, mismatched kits (2026-12-05)

Task: round 49's "mismatched kits" agent. For Avywenna, Ardelia, Zhuang Fangyi, Chen Qianyu and Perlica, decide
whether each operator's mismatches are its own kit's or a teammate's, the listing's, a placement's. Worktree branch on
742795d. The result: no kit value, every share carried by teammates, the log or one fight
(docs/journal/2026-12-05-07-round-49-mismatched-kits-no-kit-value-in-five-operators.md).

## 1. `zmdlogs groups --operator` files a teammate's buff and a listing's layer count under "own"

- **What happened:** `zmdlogs groups --operator Avywenna --runs` showed her two largest runs as her own:
  9847 135.25 s (×1.043) and 63.04–64.78 s (×1.033). Round 45 and round 47 each spent a section on them. The first
  is Gilberta's field value (`hits --json` counterfactual chr_0013_aglina:arts_susceptibility). The second is
  Liino's Medicant listing one layer short, which the 2026-11-27 Liino round had already found (open-problems "Liino's
  weapon"). Round 47's item called it "a smash value or layer count the listing doesn't show". I re-derived both by
  hand from the counterfactuals and the ATK zone before writing scripts/probes/kits/mismatch-causes.ts, which splits
  them in seconds.
- **Cause:** groups' "own" means "no teammate mismatches at the same ratio nearby". It doesn't read the hit's own
  counterfactuals, so a teammate's buff that only this operator's hits carry counts as own. It also doesn't test a
  listing-read layered buff at ±n layers.
- **Suggestion:** give `groups --operator` the probe's two classes before "own": "teammate <owner:id>" (the first
  single counterfactual within 0.5% that names a teammate's kit buff) and "listing layers ±n" (a listing-read ATK
  buff, n layers more or fewer within 0.12 of a layer, base ATK from Δzone ÷ ΔATK% over the operator's hits). Then
  retire the probe, or keep it as the per-event, per-fight table.
- **Files:** packages/cli/src/commands/zmdlogs/groups.ts (or its packages/logs report), scripts/probes/kits/mismatch-causes.ts.
- **Why it helps:** a "Mismatch" share becomes a kit ranking only after this split. The next brief that ranks
  operators by mismatch would start from the right list.

## 2. hitexport.ts layerRows' "implied" layers read the panel's ATK% as base ATK

- **What happened:** `zmdlogs hits 9847 --layers chr_0035_liino:wpn_lance_0014.atk`-style readings gave "implied
  2.70" for hits where exactly one more Medicant layer (+0.063 ATK%) gives the logged value. I first took that as
  "not whole layers" and went looking for another cause.
- **Cause:** layerRows (packages/logs/src/hitexport.ts, around line 710) takes base ATK = zone ÷ (1 + Σ atk
  modifiers). The ATK zone also holds the stat panel's ATK% and flat ATK, which aren't atk modifiers, so the base is
  over-read and the implied layer count under-read whenever the panel has ATK%.
- **Suggestion:** read the step per point of ATK% as Δzone ÷ ΔS between two of the operator's hits in the fight with
  different modifier sums S (the median over pairs; mismatch-causes.ts `baseAtk`), and fall back to the current
  formula only when the fight has a single sum. Pin it with 9847 64.755 s (one layer).
- **Files:** packages/logs/src/hitexport.ts (layerRows), a test in tests/ naming layerRows.
- **Why it helps:** `--layers` is the view a layered-buff lead starts from. A wrong "implied" sends the lead after a
  value error that isn't there.

## 3. operator-bias.ts takes several `--operator` flags as AND

- **What happened:** `node scripts/probes/bias/operator-bias.ts --fights --operator Avywenna --operator Ardelia …`
  printed no operator. Its header says "only the logs whose team has it, and only its lines (id or name;
  repeatable)", but it passes them all to devFixtures({ withOperators }), which keeps only the logs having every one.
  I ran it five times, once per operator, each replaying (or reading) its logs again.
- **Cause:** the fixture filter is AND, the line filter OR.
- **Suggestion:** take the union of devFixtures per operator (or a `withAnyOperator` option), and keep the line
  filter as it is.
- **Files:** scripts/probes/bias/operator-bias.ts, packages/logs fixtures listing (devFixtures) if it gains an option.
- **Why it helps:** one run per brief's operator list instead of one per operator.

## 4. `zmdlogs hits --all` runs past ten minutes without saying so

- **What happened:** a foreground `zmdlogs hits --all --json` hit the Bash tool's 600 s limit and was killed. I
  started it again in background mode. measure and the queued views print their own estimate first. This one only
  took the view lock.
- **Cause:** viewlock.ts takes the lock for `--all`, but the view prints no estimate of its work.
- **Suggestion:** have a view that takes the view lock print "n logs, about m min (from the answer cache: k
  cached)" on stderr before its first replay, as measure does, and tell the agent to use background mode above 5 min.
- **Files:** packages/cli/src/viewlock.ts (or zmdlogs.ts's dispatch).
- **Why it helps:** no lost ten-minute run.

## What worked well

- `zmdlogs ramp <fixture>` answered the 9847 Corrosion question at once: per hit, the log's step against the
  replay's, and the hold asked against the hold placed.
- `hitsOf(() => data, file)` with the hits cache made a whole-operator scan over 14 fights a matter of seconds once
  cached. The HitRecord counterfactuals carry exactly what a cause classifier needs.
- The base measure from the lead's `--at` run cost nothing.

## Outcome (round 50)

- 1 (`zmdlogs groups --operator` files a teammate's buff and a listing's layer count under "own"): done (f88efa1): a teammate's buff and the listing's layers are filed before own.
- 2 (hitexport.ts layerRows' "implied" layers read the panel's ATK% as base ATK): done (28689db): layerRows reads a point of ATK% from the fight's hits of different sums (hitexport.ts atkSteps).
- 3 (operator-bias.ts takes several `--operator` flags as AND): done (01c9fd4): several flags take the logs with any of them.
- 4 (`zmdlogs hits --all` runs past ten minutes without saying so): done (eb1e65c): a cached view over `--all` or several fixtures says its replays' work first (viewlock.ts cachedWork, 8 s a log), and the bash guard refuses one over 2 min in the foreground.
