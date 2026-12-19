# Round 69 C: the fire chains in the unaided simulation (2026-12-09)

Task: accuracy round 69, agent C (base d099c54, branch worktree-agent-a7ed652cbb6d9566f). Find why the unaided
simulation loses Laevatain's Melting Flame and Twilight and Si's and Camille's consumed-fire combo windows, and
fix what a log proves. No kit or engine change was kept. The tooling (unaidedRun's `stacks`, `watchTriggers` and
`reactions`, scripts/probes/kits/unaided-stack.ts), a tried diff and in-game test 135 merged.

## 1. A kit stack per press in the simulation needed a shared-file record and a probe

- **What happened:** the question was per press: what is the simulation's Melting Flame against the check's?
  `zmdlogs stack` gives the check's side (stackview.ts stackAtCasts). `zmdlogs unaided` gives presses, gates and
  damage, but no state at a press. I added `stacks` (values at each press's start frame) and `watchTriggers` to
  packages/logs unaided.ts unaidedRun. That file is "may touch with a note" for four agents this round. I also
  wrote a probe of about 200 lines to pair the two sides by logged frame. The probe took about a third of the
  round's investigation time before it read anything.
- **Cause:** the unaided view prints only what a gate decided. The state the simulation carried into a press (a
  stack, a buff, a window) has no output, so every state question about the simulation starts with a record edit
  in unaided.ts.
- **Suggestion:** move the probe into the view as `zmdlogs unaided <fixture…> --stack <owner:stack>`. Per press of
  the stack's owner it prints the check's value before (stackAtCasts) and the simulation's (UnaidedRun.stackAt),
  with DIFF where they part and `--diff` for those rows alone. Take `--kit-buff <owner:id>` the same way (active
  or not, remaining frames). Then retire scripts/probes/kits/unaided-stack.ts.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts, scripts/probes/kits/unaided-stack.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** the next simulation-state question about a stack or buff becomes one command, with no edit to a
  file other agents hold.

## 2. Pairing a trigger's firings, check against simulation, was a hand classification

- **What happened:** Si's and Camille's windows turned out to be Laevatain's final_strike_absorb firings. The useful
  answer was each absorb the simulation lacked, with why: Final Strike missing, refused at the cap, refused as not
  controlled, or fired elsewhere. I wrote scratch/absorbs.ts for it:
  - the check's firings came from a ReplayProbe watch
  - the simulation's came from unaidedRun's new `firings` / `refusals`
  - firings were paired within 1 s
  - refusals were grouped by their condition by hand

  The classes (same 32, missing 26, at cap 18, not controlled 12, fewer 8, more 14, simulation only 14) are in
  open-problems. The script is scratch only.
- **Cause:** `followups` and `replay --trace-trigger` show one side's firings. Nothing pairs a trigger's firings
  across the check and the simulation, and TriggerRefusal's condition text isn't classed.
- **Suggestion:** add `zmdlogs unaided <fixture…|--all> --trigger <owner:trigger>`. It pairs the check's firings
  with the simulation's (nearest within a window, default 1 s) and gives each unpaired one a class:
  - on the simulation's side: refused, with the refusal's failed condition (TriggerRefusal), or no event
  - on the check's side: likewise

  Then print counts per class over the fixtures. This could be one module with point 1's `--stack`.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts
- **Weight:** 2
- **Why it helps:** a window held in the simulation is followed to the trigger that didn't fire, and why, in one
  run. Round 67 C and this round both did it by hand.

## 3. A skill change's own timer in the data is invisible from the kit tools

- **What happened:** Twilight is listed in no log, so I read its data by hand with `gamedata tree`:
  - show_weapon lasts 16 s and ult_end 15 s, both paused by pause_ult.
  - ring_start_asset holds ChangeSkillAction normal_skill → during_ult with its own `duration` 15 and
    `lifeTimeType` 2, and ult_end's end finishes it.

  This took several tree reads to find. The kit gates the empowered battle skill by Twilight's buff instead. I
  then measured the data's own timer as a kit edit (FORCED 3 → 8, dropped).
- **Cause:** buffData.ts reads ChangeSkillAction only to put skills in a slot's group (targetSkillId, skillSlot).
  Its `duration`, `lifeTimeType` and what ends it are compiled nowhere. `efsim kit` shows a skill's `available`
  condition but not the data's change behind it.
- **Suggestion:** in `efsim kit <op>`, per skill that a ChangeSkillAction swaps in, print one line:
  - the action's owner (buff or skill)
  - from → to, slot
  - duration and lifeTimeType
  - the buff whose end finishes it

  Print it beside the kit's `available` condition, so a gate that differs from the data's timer is visible. The
  census is from this round's reading only (Laevatain). Before building, run `efsim gamedata find
  ChangeSkillAction --count duration` to see how many carry a duration.
- **Files:** packages/data/src/buffData.ts, packages/cli/src/commands/kit.ts
- **Why it helps:** a "the icon may turn back on its own clock" question starts from one line instead of a tree walk.

## 4. What a jump does to a cast-bound buff's expiry isn't written down

- **What happened:** the simulation's Twilight ended early at 8555 125.00 s. I suspected that a jump inside her
  ultimate shortened pause_ult's cut, which would make the pause too short. I read takeJump, the expiry shift and
  remainingOf in buffs.ts. The shift is recorded as `skipped` and remainingOf adds it back, so the hypothesis was
  wrong. This took about half an hour of engine reading.
- **Cause:** neither the design docs nor the takeJump / remainingOf doc comments say how a cast-bound buff's expiry
  and its pause behave across a skipped stretch. `grep skipped docs/design/` finds nothing about it.
- **Suggestion:** add a short paragraph in docs/design/timeline.md (the buffs section), and a doc comment on
  remainingOf. A cast-bound buff's expiry moves with the jump (`skipped` recorded), and remainingOf adds `skipped`,
  so a pause or cut timed from the cast keeps its length.
- **Files:** docs/design/timeline.md, packages/engine/src/buffs.ts
- **Why it helps:** the next agent with a "buff ends early after a jump" lead rules this out in a minute.

## 5. FORCED casts per kit edit: the view existed, I wrote a script

- **What happened:** to judge the change-timer edit, I counted Laevatain's FORCED battle skills over every log with
  scratch/lae-bs.ts (replay.made plus castFlags). `zmdlogs decisions --all --kind FORCED` would have given the
  same, and `cli-ab <ref> --patch` would have given both sides. `zmdlogs which` lists decisions second, but its
  line is cut before FORCED in the kinds list, so I didn't see it.
- **Cause:** the decisions entry's kinds list in `which` is truncated, and docs/design/data.md's question table
  has no "casts a kit makes unavailable" question.
- **Suggestion:** add a question row to docs/design/data.md: "which logged casts does a kit make unavailable
  (FORCED), and did a kit edit change them": `zmdlogs decisions <fixture…|--all> --kind FORCED [--counts]`, and
  `cli-ab <ref> --patch <diff> -- zmdlogs decisions --all --kind FORCED`. Also put FORCED first in the decisions
  usage line's kind list.
- **Files:** docs/design/data.md, packages/cli/src/commands/zmdlogs/decisions.ts
- **Why it helps:** a kit-gate edit's first check is one command, not a scratch replay loop.

## What worked well

- `zmdlogs unaided --all --kept-from <base>` gave every operator's numbers in seconds from the lead's base measure.
- `gating --kit-buff ... --all` bracketed Twilight over every log without a kit edit.
- The opener words in `unaided` (`consumed fire by Laevatain`) pointed straight at the shared cause of Si's and
  Camille's windows.
- `runstate wait` made the sub-agent's waits on snapshots and premerge painless.

## Outcome (round 70)

- 1 (A kit stack per press in the simulation needed a shared-file record and a probe): done (1339065c, d4e436ed, cc65a118) but the probe's last options: `zmdlogs unaided --stack <owner:stack>` / `--kit-buff <owner:id>` [--diff] (packages/logs unaidedstate.ts, unaidedRun's `atPress` callback in place of a record field); scripts/probes/kits/unaided-stack.ts stays for `--consumer` and `--element`, which docs/friction/2026-12-19-round-70-unaided-views.md point 6 carries (its own report, not the backlog).
- 2 (Pairing a trigger's firings, check against simulation, was a hand classification): done (1339065c, d4e436ed, cc65a118): agent A: `zmdlogs unaided --trigger <owner:trigger>` pairs the firings within 1 s, then on the same event within 5 s, and classes an unpaired one by the other side's refusal.
- 3 (A skill change's own timer in the data is invisible from the kit tools): done (31ff21ff): agent E: `efsim kit` prints the data's swap that puts a skill in its slot, with its own timer.
- 4 (What a jump does to a cast-bound buff's expiry isn't written down): done (1d9552c2): agent F: docs/design/timeline.md and remainingOf's comment.
- 5 (FORCED casts per kit edit: the view existed, I wrote a script): done (a8ddeaa0): agent A: FORCED first in `zmdlogs decisions`' usage, and a question row for it.
