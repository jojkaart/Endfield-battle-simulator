# Rossi's combo during her ultimate (2026-12-19)

Task: round 71, agent F. Decide from the logs whether a combo can be pressed
during its operator's own ultimate (the owner: Rossi's combo icon is greyed out
then) and what happens to its window. Then decide whether the
Si-Mimino-Rossi-Endministrator list still needs its 7 s guard on Rossi's
combo, and make the team page readable for a player. Branch
worktree-agent-a74a515a4c6edfee0, base d7384bdd.

## 1. Rules runs of two minutes waited over an hour in the main lane

- **What happened:** three `efsim rules` comparisons went under `node
  scripts/with-lock.ts --name rules-r71-A|B|D`. They were 448, 768 and 128
  runs on 3 workers, each about 2 min of work once started. They waited 67
  min in the main lane behind an overdue `p3measure.ts` job (estimated 15
  min, still holding after 44) and two premerges. with-lock's own start line
  estimated "wait plus run ~16 min". Writing up the team waited on them:
  the controlled-operator table, the Mimino basic-attack levels, and the
  opener's from-zero numbers.
- **Cause:** a job of several threads has only the main lane.
  - `--kind single` jobs under 10 min run as short jobs in the side lane
    (CLAUDE.md), but `efsim rules` uses 3 workers and has no recorded
    runs under a stable name.
  - Yet `rules` knows its own size before it starts, as its first line
    shows ("7 cases × 2 starts × 32 seeds = 448 runs on 3 workers").
- **Suggestion:**
  - Let `efsim rules` (and `search --verify-seeds`) take the lock
    themselves, as the zmdlogs views do (viewlock.ts). Price the job from
    runs × a per-run cost recorded per team, and queue it as a short job
    with `--workers 3` when the price is under 10 min.
  - Failing that, let with-lock's short-job rule accept `--workers n
    --expect <min>`.
- **Files:** packages/cli/src/commands/rules.ts, scripts/with-lock.ts,
  scripts/lockqueue.ts, scripts/testlock.ts.
- **Weight:** 3
- **Why it helps:** most rules comparisons are a few minutes long, and
  team-page work is made of them. The risk is short jobs crowding the side
  lane; the existing 3× estimate rule bounds that.

## 2. No view answers "what does an operator press during her own ultimate"

- **What happened:** the first question needed two scratch scripts, and the
  first version was wrong. The question was:
  - Does any combo start inside its operator's own ultimate's
    cantCastSkill channel?
  - Does a combo window run out there?

  The scripts were scratch/ult-next.ts (each ultimate's next own cast
  against the channel's end, read from SkillTiming.channels) and
  scratch/ult-windows.ts, rewritten as ult-windows2.ts. The first version
  missed 8555 53.70 s's forced press: its key matching didn't see
  `comboWindow.forced`. `replay --windows Camille` showed it shut at the
  press. About 40 minutes in all.
- **Cause:**
  - `gates` and `replay --windows` judge a press against the window and
    the cooldown. Neither judges it against the operator's own ongoing
    cast and its channels.
  - `gates --windows-in-cooldown` exists, but nothing like it for a
    channel.
  - The numbers I quote in docs/design/assumptions.md "combo-window-ultimate"
    (153 of 160, the 33 run-outs) come from scratch scripts that leave
    with the worktree.
- **Suggestion:** move ult-next.ts and ult-windows2.ts into
  scripts/probes/timing/own-channel.ts, with a `--help` header and a line
  in scripts/probes/README.md. Its output:
  - Per operator, the own presses inside, at the end of, and after her
    current cast's channel.
  - The windows that ran out within a channel's reach, with the press that
    follows each.

  Also cite the probe from the assumptions section. A later `gates
  --in-channel` could reuse it.
- **Files:** scripts/probes/timing/own-channel.ts (new), scripts/probes/README.md,
  docs/design/assumptions.md.
- **Why it helps:** test 140's answer will need these numbers again, and so
  will any later "greyed out" question about another operator (Liino's 18 s
  channel moved most under `held`).

## 3. checkRuleRun's cutsOwnUltimate judged a buff by its flag, not by what it could still reach

- **What happened:** round 70's list carried a 7 s guard on Rossi's combo
  (rule 6). The reason was that policydiag.ts checkRuleRun `cutsOwnUltimate`
  refused any press that cut her ultimate while ult_crit_damage
  (`endsWithCast`) was up.
  - That buff's modifiers reach only her ultimate's own hits (`onlyKinds:
    ["ultimate"]`), and they have all landed by frame 131. The combo can
    only start from 155.
  - So the "cut" lost nothing, and the owner's list paid in complexity
    (64 against 44) for a guard a player would have had to time in their
    head.
  - Finding this took reading the kit, the ultimate's timing and
    ultimateBuffs. I fixed it narrowly: ultimateBuffs leaves out an
    `endsWithCast` buff whose modifiers all have `onlyKinds` ultimate.
- **Cause:** the check reads a buff's ending flag as "a cut loses it". It
  doesn't ask whether any hit after the cut frame could have read it.
- **Suggestion:** judge a cut by effect.
  - Replay the run with the press moved past the cast's end, or simply
    with the buff kept to its natural end.
  - Flag the cut only when a landing's modifiers differ.
  - At least, generalize the round-71 rule: a buff whose modifiers all
    have `onlyKinds` that only this cast's hits match is no cut once the
    cast's last hit has landed.
- **Files:** packages/engine/src/planning/policydiag.ts (ultimateBuffs,
  checkRuleRun), tests/policy-checks.test.ts.
- **Weight:** 2
- **Why it helps:** a false refusal in the rules check turns into a timer
  rule in an owner's list. The owner says timers are the one cue a player
  can't keep in their head.

## 4. Whether a rule's cue is on screen is in the kit file, not in the rules tools

- **What happened:** the coordinator asked to write rule 10 (Si's battle
  skill when Artful Intent isn't up) with a `shows` step, "only if her
  button shows the battle skill", if the language allows.
  - The cue `{"not": {"buff": {"operator": "Si", "buff": "artful_intent"}}}`
    is already the button's state: the Si kit declares the buff `visible`
    with "why": "the battle-skill button becomes Initial Stroke".
  - I found that only by grepping chr_0036_jsspsi.json. The rules file,
    `rules --format` and the team page show the cue as a buff name.
- **Cause:** StackDef/KitBuff `visible` is read by the driver (visibleBuffs),
  but nothing prints it beside a rule.
- **Suggestion:** have `efsim rules --format` (and `diagnose`) print, after
  each rule with a `buff` cue, the kit's `visible.on/off` text and its
  `why`. For example: "rule 10: Si hasn't Artful Intent up (seen as: the
  battle-skill button becomes Initial Stroke)". A team page can then copy
  the player's wording.
- **Files:** packages/cli/src/commands/rules.ts,
  packages/engine/src/planning/policy.ts (visibleBuffs, read only).
- **Why it helps:** the owner's notes this round were all about what a
  player can see (icons, the SP bar, buttons, the Inksoul). Page wording
  should come from the kit's declared on-screen state, not be re-derived
  each time.

## 5. `efsim rules` prints no ± for a list's own objective

- **What happened:** the team page quoted round 70's "69,515 ± 639".
  - The plain table gives each start's mean and sd, and the paired
    changes, but not the objective's standard error for list #1.
  - To quote the new list's "68,084 ± …" I would have had to rerun with
    `--json` and compute it, so the page and hand-back quote the paired
    change instead.
- **Cause:** the table's objective column is a bare mean.
- **Suggestion:** print the objective as "68,084 ± se" (the per-seed
  objective's sd ÷ √seeds) in `rules`' table.
- **Files:** packages/cli/src/commands/rules.ts.
- **Why it helps:** team pages quote that number, and every quote then
  matches the tool's output.

## What worked well

- `measure --unaided --variant <id>=<r>`: one run gave the scoreboard, the
  time-gate counters by operator and the unaided simulation's change for a
  new reading. That was enough to keep the default with numbers.
- `node scripts/team-ab.ts --base`: the identity step skipped the four
  unchanged teams, so only the changed team's seeds ran.
- The assumption registry's tests (engine-assumptions, assumption-readers)
  named every place a new reading has to appear.
- `node scripts/runstate.ts wait … --limit 9.5` made waiting on queued jobs
  safe from a sub-agent.

## Outcome (round 72)

- 1 (Rules runs of two minutes waited over an hour in the main lane): done (b438186d): agent B: with-lock runs a job of several threads expected under 10 min in the side lane (one theme with the round-71-player-model point 2).
- 2 (No view answers "what does an operator press during her own ultimate"): done (0eeadc46): agent D: scripts/probes/timing/own-channel.ts lists what an operator presses during her own ultimate.
- 3 (checkRuleRun's cutsOwnUltimate judged a buff by its flag, not by what it could still reach): done (3fbe6297): agent C: checkRuleRun judges a modifier-only buff's cut by its effect.
- 4 (Whether a rule's cue is on screen is in the kit file, not in the rules tools): done (17b51b03): agent C: the rules tools say how a cue's visible state shows on screen.
- 5 (`efsim rules` prints no ± for a list's own objective): done (362019db): agent C: `efsim rules`' table gives each list's objective ± its standard error.
