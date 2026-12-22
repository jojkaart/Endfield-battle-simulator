# Who takes the Endministrator's slot in the Si team (2026-12-21)

Task: rank every operator the owner has (26) in the Endministrator's slot of the owner-gear Si, Mimino, Rossi team. Each
one got a guided search of the same budget. Then: every candidate against the current team on 32 seeds, the top five
on 48 more and under the casual player, the top three's contribution reports, and the write-up on the team page.
Branch: worktree-agent-ade20c5984e22b192, base 17c275af.

## 1. `efsim rules` compares lists on one team only, and has no `--player`

- **What happened:** the question compares teams, so each list has its own scenario. `efsim rules <scenario> <a> <b>…`
  plays every list on the one scenario. A list naming Perlica can't be read against the Endministrator's team, and
  `--scenario-variant` has the same problem: every list on every scenario. So the pairing step had no command. I wrote
  scripts/probes/teams/slot-swap.ts to do it. The probe:
  - builds the rules jobs itself, rebuilding rules.ts seedRuns, which isn't exported;
  - imports packages/cli/src/rulespool.ts and player.ts by relative path, because @efsim/cli exports neither;
  - repeats the zero-companion lookup (assume.ts zeroCompanion, not exported);
  - repeats the paired change ± se (diagnose.ts paired).

  The casual numbers needed the same probe, because `rules` takes no `--player`. `gear --rules`, `diagnose` and
  `gear-loop` take it, and `player` is already a PlayOptions key (diagnose.ts PLAY_OPTION_KEYS). Checking that the
  probe's numbers match the CLI's to the last digit took a run of its own. All of this was about an hour.
- **Cause:** rulesTable (packages/cli/src/rules.ts) takes one scenario and its rows only vary lists, readings, combo
  orders and scenario variants. A team question ("who in this slot?") has no row of its own. `--player` was threaded
  through the searches in round 72 but not through the plain `rules` command or rulesTable's TableOptions.
- **Suggestion:**
  - Let `efsim rules` take `<scenario.json>:<rules.json>` pairs as cases. Each row would carry its own scenario, and
    its zero companion as the second start, which TableRow.scenario / alsoScenario already allow (caseGrid builds
    such rows for `--scenario-variant`). The first pair is the reference, as now. The paired change against the first
    row is already computed per seed, so it pairs across teams unchanged.
  - Add `--player` to `rules` (single list and several), through playOptionsOf into TableOptions and seedRuns' job
    options (`player`).
  - The probe can then be deleted.
- **Files:** packages/cli/src/rules.ts (rulesTable, seedRuns, TableOptions), packages/cli/src/commands/rules.ts,
  scripts/probes/teams/slot-swap.ts (delete), scripts/probes/README.md.
- **Why it helps:** "which operator in this slot", "which team" and "this team under the casual player" are the
  owner's usual questions. Each currently needs a probe that copies the CLI's run setup, and that copy can drift (crit
  mode, delay, seeds).

## 2. Making one team per candidate took a script; the default builds are scattered and some have no gear

- **What happened:** I needed one scenario per candidate: the owner-gear scenario with slot 4 replaced by that
  candidate's "project default build" at the owner's potentials. I wrote two scratch scripts (builds.ts, gen.ts) for
  this.
  - Builds live in three places: `examples/<op>-p5.json` (most), the team examples' inline builds (Akekuri, Estella,
    Arcane, Typhoeus, Liino, Kay, the Ink Melt three), and a mix of both (Laevatain has two -p5 files and three inline
    builds; Perlica's inline weapon differs from her -p5 file's).
  - Potentials differ between them (Wulfgard P0 in Ink Melt, P5 in his file).
  - Four build files have `"gear": []` (arclight-p5.json, snowshine-p5.json, purrchena-p5.json, and Alesh inline in
    alesh-estella.scenario.json). `efsim gear` refuses such a build ("a loadout has four pieces, not 0"), so it can't
    fill the gap either.
  - fluorite-p5.json wears T3 gear.

  I filled those five from the development logs' most common loadouts (a third scratch script). Rarity for the owner's
  "every 4★ and 5★ at P5" rule had no CLI answer: `efsim find --operators` prints no rarity, so I read
  GameData.operators[id].rarity in a script. About 40 minutes in all.
- **Cause:** there is no single "an operator's default build" and no command that swaps one slot. `--build-variant
  <op>.<path>=<v>` changes a field of an operator already in the team, never the operator itself.
- **Suggestion:**
  - Add `efsim rules … --slot-variant <slot|operator>=<build.json|operator>` (repeatable; a case per variant, both
    starts). With an operator name, it takes that operator's default build. The case's list is the list given with the
    old operator's name replaced (what gen.ts did), or a `--slot-list <file>`.
  - Name the default build in one place, e.g. a `defaultBuild` file per operator, the `-p5.json` one, and give every
    such file four gear pieces. The logs' most common loadout is one query (scratch/loadouts.ts read fixtures/pending's
    `team[].gear`). A test can then hold every kit's build to four pieces.
  - Add the rarity column to `efsim find --operators`.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts (caseGrid), packages/cli/src/commands/find.ts,
  examples/arclight-p5.json, examples/snowshine-p5.json, examples/purrchena-p5.json, examples/fluorite-p5.json,
  examples/alesh-estella.scenario.json, tests/examples.test.ts.
- **Why it helps:** a swap study becomes one command, with builds the owner can read off one file per operator. Gearless
  builds stop handicapping a candidate silently (unnoticed, Arclight and three others would have played naked).

## 3. The example checks flag the reference itself on this scenario, and two kits' designed spending

- **What happened:**
  - On the owner-gear scenario at seeds 1001+, checkRuleRun flags "Rossi's combo (rule 6) cut ult_crit_damage, a state
    of Rossi's own ultimate" in 11 of 32 runs of the current example list. The team page says every example list passes
    on exampleChecks' runs (seeds 1 and 2). So every candidate's "checks failing" column carried that noise.
  - Alesh's guided search ended with `Did not write …: the final list fails the example checks more often than the
    input list`: 1 of 3 runs against 0 of 3. Its only edit was Mimino's ultimate before Rossi's, and the failure was
    the same Rossi cut.
  - Da Pan's combo is flagged for cutting `prep_ingredients` in 6 of 6 runs. His prep_cut trigger ends that buff on a
    combo hit by design, to cut the cooldown.
  - Avywenna's battle skill is flagged for cutting `thunderlance_ex`, which it pulls back by design.

  Telling the real cut (Akekuri's combo inside her ultimate) from these took reading each list's problems (the probe
  prints them now).
- **Cause:** checkRuleRun's own-ultimate-state rule (policydiag.ts) judges any end of such a buff by the operator's
  press as a cut. It doesn't ask whether a kit trigger spends the buff on that press. The "--out only when it fails no
  more often" gate compares three runs a side, so a 1-in-3 noise flips it.
- **Suggestion:**
  - Leave out of the cut rule a buff that a kit trigger of the same operator ends on the pressing skill's hit
    (`endBuff` under an `on: hit kinds [combo]` trigger: Da Pan's prep_cut) or that the skill consumes by design (a
    `consume` of the buff in its own actions).
  - Find out why Rossi's ult_crit_damage reads as cut in a third of the owner-gear runs. round 72's onlyModifiersRead
    rule should keep it out unless a later hit reads it, so either a hit after frame 131 reads it on this gear, or the
    rule misses a case.
  - Give the guided search's --out gate more than three runs a side, or a tolerance of one run.
- **Files:** packages/engine/src/planning/policydiag.ts (checkRuleRun, ultimateBuffs), packages/cli/src/guided.ts,
  tests/policy-checks.test.ts.
- **Weight:** 2
- **Why it helps:** a check that fails on the reference can't tell a bad list from noise, and here it made one search
  throw its result away.

## 4. A search whose input list already fails the checks never gets the "since" guard

- **What happened:** Akekuri's starting list (combo when lit) pressed her combo inside her own ultimate, cutting
  squad_atk and zone_hold, in 4 of 6 runs. The guided search tries a `since` guard only on a candidate that fails more
  often than the current list. The input failed already, so it was never offered. The search kept another edit and
  wrote a list still cutting her ultimate (+13.63%). I added the guard by hand (`not buff zone_hold`): +12.01%, which
  passes.
- **Cause:** guardEdits (policydiag.ts / guided.ts) reacts to new failures only.
- **Suggestion:** at the start of a guided search, offer the input list's own failing rules their guard as directed
  edits (the same guard guardEdits builds), screened like any edit. Then say in the report when the final list still
  fails.
- **Files:** packages/cli/src/guided.ts, packages/engine/src/planning/policydiag.ts (guardEdits).
- **Why it helps:** a starting list built by rule of thumb for a new team (every swap study, every new team) gets the
  game's rule applied instead of a number that the checks refuse.

## 5. Queueing 27 one-minute searches took 27 tool calls of the same long line

- **What happened:** the guided searches each needed their own with-lock ticket (CLAUDE.md: one job per wrap, never a
  batch script; with-lock warns of a batch). That meant 27 background Bash calls with a 400-character command
  differing only in a slug. I queued them in fives so that the other agent's premerge wouldn't wait behind all of
  them. Each search took 70–90 s.
- **Cause:** with-lock queues one command. There is no way to queue a list of commands as separate tickets.
- **Suggestion:** `node scripts/with-lock.ts --each <file>`: one command per line, each its own ticket with
  `--name <prefix>-<n>` and its output to `<dir>/<n>.log`. It queues the next one only when the previous one starts, so
  one worktree never holds more than one waiting ticket and others' jobs interleave. A new option, not tried.
- **Files:** scripts/with-lock.ts, scripts/lockqueue.ts.
- **Why it helps:** a sweep (a list per candidate, per reading, per gear) becomes one call, and the queue stays fair
  without the agent pacing it by hand.

## What worked well

- `efsim rules --guided` with a small budget was cheap (70–90 s a team on 3 workers) and stopped by itself after a round
  that kept nothing.
- `--contribution --by-kind` answered "what does each give Rossi and Si" directly, in 26 s a team.
- `runstate.ts wait` made the waits simple, and the with-lock queue ran 30 tickets without trouble.
- @efsim/cli's readRules / readScenario and engine rulesFight / distributionCritMode made the probe's runs match the
  CLI's to the last digit at once.

## Outcome (round 84)

- 1 (`efsim rules` compares lists on one team only, and has no `--player`): done (3605e113): agent C: `efsim rules <scenario.json>:<rules.json> …` (rules.ts teamCases), each case on its own scenario and that from zero energy, paired against the first; `--player` on every form but `--search`; scripts/probes/teams/slot-swap.ts is gone, its numbers the same to the last digit.
- 2 (Making one team per candidate took a script; the default builds are scattered and some have no gear): carried (2026-12-22-backlog-after-round-84.md point 6)
- 3 (The example checks flag the reference itself on this scenario, and two kits' designed spending): done (7b9e08ec, 7665bb53): agent C: all 13 of Rossi's flagged presses were the check's error (its run without the press stopped at the first later press that needed it), and a buff the pressed skill spends by design is no cut (policydiag.ts spentByPress): 11 → 0 of 32 runs. The `--out` gate stays at three example runs a side, a decision: the noise was the false cut.
- 4 (A search whose input list already fails the checks never gets the "since" guard): done (ad4c5661): agent C: guided.ts repairInput gives an input list's own cuts their guards before the first round, kept whatever they cost, and the report names what the final list still fails.
- 5 (Queueing 27 one-minute searches took 27 tool calls of the same long line): done (60f432b1): agent B: `with-lock --each <file> --name <prefix>` (scripts/lock-each.ts): a ticket and a log a line, one of them waiting at a time.
