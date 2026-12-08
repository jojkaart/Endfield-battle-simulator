# Round 63 B: Estella's bias by kind, Akekuri's one-sided parts (2026-12-08)

Task: work Estella's matched-value bias by skill kind and Akekuri's one-sided landings, SP and energy. Fix what a
simulation reads, measure it, and send log-only classes to open-problems. Branch `worktree-agent-a06cdee0b5c7d5735`,
base 2737b5a. Outcome: status.ts OWN_HIT_SEES `solidification` and landing.ts landHit `shattering` (the Lift's damage
comes before its Shatter). Development 2 better, 0 worse.

## 1. A two-buff residual read as "half of one buff" for weeks

- **What happened:** open-problems' Razorhorn section had said since 2026-11-14 that Estella's Lifts on a Solidified
  enemy "get about half" of OBJ Razorhorn's ATK (+0.336), −8 to −12% on 5 hits in a27b and ad7f. That reading led to
  a hunt for a half-strength ATK. The real answer was two kit buffs flipped at once:
  - the weapon's DMG vs Solidified on (+0.224 / +0.176 in the DMG zone);
  - the Shatter-made ATK off (+0.336 / +0.264).
  The net of those two looks like about half the ATK. I found it only by working out each zone by hand from `zmdlogs
  hits <f> --zones --reading log` and the hit's `--json` modifiers. That took about an hour before any code changed.
- **Cause:** `zmdlogs counterfactuals` tries single readings only (one kit buff off or on, a boundary, a value, the
  crit). A residual made of one buff missing and another present matches no single counterfactual. The view prints
  nothing for it, so the nearest human reading ("half of X") wins.
- **Suggestion:** add `--pairs` to `zmdlogs counterfactuals`. For each off hit it tries every pair of the single
  counterfactuals it already builds, limited to the kit buffs of the hit's own operator, weapon and gear plus the
  statuses the hit reads (a few dozen pairs a hit). It then prints the pairs that put the hit on its logged value,
  after the singles. Within one window (`--from/--to`), it ranks a pair by how many off hits it explains together, so
  "5 of 5 Lifts exact with DMG on and ATK off" is the top line.
- **Files:** packages/logs/src/counterfactual.ts, packages/cli/src/commands/zmdlogs/counterfactuals.ts
- **Weight:** 2
- **Why it helps:** a timing rule (which hit's damage comes before which status change) almost always moves two
  modifiers at once: one condition starts to hold and another stops. Pairs name such a rule directly, where singles
  stay silent. The cost is CPU per off hit, which only `--pairs` pays.

## 2. The brief's file list missed the table that carried the rule

- **What happened:** the first fix (Estella's Solidification hits read their own status) belonged in status.ts
  OWN_HIT_SEES, beside Breach's row. The brief listed landing.ts, buffs.ts and actions.ts as "may touch", not
  status.ts. I wrote the fix there, then asked whether I could keep it. The lead confirmed it after the fact (a
  status.ts row in the coordinator's message).
- **Cause:** `node scripts/lead-files.ts <lead>` names the files earlier commits for that operator or fixture changed.
  Estella's history touched kits and landing.ts, not the own-hit table, because no earlier Estella fix was an own-hit
  rule. The rule's *kind* (what a status event's own hit sees) has one home, and the history-based lookup can't find
  it.
- **Suggestion:** add a `kinds` map to docs/lead-families.json (a short phrase, then the file and declaration that own
  that kind of rule), for example:
  - "own hit of a status" → status.ts OWN_HIT_SEES;
  - "status-hit order" → assumptions.ts `status-hit-order`;
  - "same-ms order" → schedule.ts `dueBefore`.
  `lead-files.ts --split` would then print, under each agent, the kind-owners the agent's lead words match as "may
  touch with a note".
- **Files:** scripts/lead-files.ts, docs/lead-families.json
- **Why it helps:** a lead about a mechanism, rather than about a kit, gets the file where its rule lives in the
  brief. The risk is that the map goes stale; a test could check that each named declaration still exists.

## 3. A layered buff's per-cast counts, but not the casts that fed them

- **What happened:** two Estella combos fit 0 Yinglung's Edge layers where the engine has 1 and 3 (a27b 63.63 s,
  ad7f 38.17 s). To rule causes out I needed, per combo, which battle skills (whose, when, how old) made the engine's
  layers. `zmdlogs hits --layers chr_0021_whiten:suit_atk02.edge --by-cast` gives the counts. I rebuilt the feeding
  casts by hand from `zmdlogs casts` over each window, for four combos in two fights, plus Si's combos for the H11
  comparison. That took about 30 minutes, and once a cast was missed and had to be redone.
- **Cause:** the `--by-cast` rows (hitexport.ts layerRows) keep the layer count at the consuming cast, not the layers'
  origins. The replay knows each layer's applying landing, but the view drops it.
- **Suggestion:** add `--sources` to `hits --layers <owner:id> --by-cast`. Per consuming cast it lists each replayed
  layer's applying cast (time, operator, skill) and its age at the consuming cast. It also lists any layer that ended
  in between (expiry, cleared) and what ended it. `zmdlogs which "which casts fed each layer of a layered kit buff at a
  cast"` finds only the counts view and scripts/probes/edge/layer-combos.ts (two readings' counts), so this doesn't
  exist yet.
- **Files:** packages/logs/src/hitexport.ts, packages/cli/src/commands/zmdlogs/hits.ts
- **Why it helps:** every layer-count question (Edge here, Si's in round 34, the on-crit sets) starts with "which
  layers did the engine count". It would also have made open-problems' "Ruled out" list for these two combos a single
  command.

## 4. A measure replayed 55 base logs the lead's base measure was meant to cover

- **What happened:** my first `npm run measure -- --base 2737b5a` said "the answer cache holds … 74 of 129 at base
  2737b5a … this run replays 184 log(s) … (129 at the code, 55 at the base): ~42 min of work". The lead had queued
  `measure --at 2737b5a` at the round's start so that agents' base reads would be free. My run did the 55 again
  (about 30 minutes at a load of 12.5 on 4 CPUs). My second measure then queued behind it.
- **Cause:** the most likely cause is that the lead's base measure was still running or queued when mine started.
  measure counts only finished answers in the answer cache. It doesn't look at the lock queue for a ticket that is
  computing the same (code, fixture, readings, job) answers, so two agents' tickets replay the same base logs side by
  side.
- **Suggestion:** when measure counts the answers it lacks, it should also read the test lock's tickets (testlock.ts)
  for a measure ticket at the same code key. Where one holds or waits for those logs, measure says "55 of them are
  being measured by <ticket> (eta n min)". By default it waits for that ticket and re-reads the cache; `--no-wait-peer`
  replays at once.
- **Files:** scripts/measure.ts, scripts/testlock.ts
- **Why it helps:** the lead's base measure exists to give every agent's first measure the base for free. Without this
  check, the agents of a round that start together each pay for the base again. The cost is one lock-file read at
  queue time.

## 5. A kit-buff modifier is matched differently in tests and in views

- **What happened:** my Razorhorn test matched `m.kitBuff === "chr_…:wpn_lance_0013.dmg"`, as the views and
  `--json`'s `differences` print it. It failed: a landing's modifier carries `kitBuff` as an object `{owner, id}`. Other
  tests match only on `m.kitBuff?.id` (tests/buffreplay-fixtures.test.ts, tests/buffreplay.test.ts), which ignores the
  owner. A jq query of mine failed the same way (I used `.zones` where the record has `.landing.zones`; `hits --help`
  does say so).
- **Cause:** there is no shared helper for "does this landing carry kit buff owner:id". clockview.ts kitBuffKey
  resolves a spec string, but nothing tests a modifier against one.
- **Suggestion:** add `hasKitBuff(modifiers, "owner:id")` and `kitBuffValue(modifiers, "owner:id")` to
  tests/helpers/. They should take the same spec kitBuffKey reads, operator names included, and existing tests that
  match on `kitBuff?.id` alone should use them.
- **Files:** tests/helpers/landings.ts (new), packages/logs/src/clockview.ts
- **Why it helps:** one form for kit tests, and a match that also checks the owner. A second wearer of the same gear
  (Edge on Estella and Si) can't pass a test meant for the other.

## 6. The stale-message refusal's advice fails the first time

- **What happened:** two commits were refused with "scratch/msg.txt still holds the last commit's message … write
  this commit's message into it first (the Write tool)". The guard is right. But the Write tool then refused too,
  because msg.txt had changed on disk since I last read it (the previous commit's Write). The fix took a Read, a Write
  and a new commit call each time.
- **Cause:** the refusal names the Write tool but not the Read that Write needs on a file it didn't write in this
  context.
- **Suggestion:** in bash-guard.ts staleMessage, say "Read it, then Write this commit's message (or write a new file,
  scratch/msg-<n>.txt, and commit with -F that)". The CLAUDE.md line on commit messages could name the per-commit file
  as the plain form.
- **Files:** scripts/bash-guard.ts
- **Why it helps:** this saves two calls per commit after the first in every session. It is a small change of words.

## What worked well

- `node scripts/probes/bias/operator-bias.ts --fights --operator Estella` gave the bias per fight at once: three
  fights beyond ±2%, two of them the only Razorhorn fights.
- `zmdlogs hits <f> --zones --reading log` together with `--json` (logReading, differences, counterfactuals): every
  zone of a hit could be reconstructed exactly.
- measure's better/worse lines and the named test files for the moved logs. team-ab's identity step was quick and
  showed every team the same.
- `node scripts/commit-hunks.ts <file> --function <name>`: each landing.ts change was one commit naming agents A and
  C, as the brief required.
- `node scripts/lead-status.ts` at the start: the Razorhorn and Edge leads' state at once.

## Outcome (round 64)

- 1 (A two-buff residual read as "half of one buff" for weeks): done (0a896ba): agent C: `counterfactuals --pairs`: pairs of singles that explain off hits together
- 2 (The brief's file list missed the table that carried the rule): done (4aec8e2): agent D: lead-files names the rule kinds a lead's words name, with their homes
- 3 (A layered buff's per-cast counts, but not the casts that fed them): done (5a949ea): agent C: `hits --layers --by-cast --sources`: each layer's applying step, age and end
- 4 (A measure replayed 55 base logs the lead's base measure was meant to cover): done (089a8ba): agent A: measure waits for a peer ticket computing the answers it lacks
- 5 (A kit-buff modifier is matched differently in tests and in views): done (e7aa717): agent C: tests/helpers/landings.ts hasKitBuff / kitBuffValue by kitBuffKey's spec
- 6 (The stale-message refusal's advice fails the first time): done (ba9b4b2): agent B: the stale-message refusal names the Read the Write tool needs, or a new message file
