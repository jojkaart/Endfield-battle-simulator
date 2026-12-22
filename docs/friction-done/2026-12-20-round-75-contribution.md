# The contribution report (2026-12-20)

Task: build `efsim rules --contribution`, a report that credits each
operator with its own hits and with the share of every hit that its buffs,
debuffs, statuses and Stagger made. Also file `--by-kind`'s "triggered"
rows under what made those hits. Run the report on the owner's teams and
put the tables on their pages. Branch: the worktree agent-ae05929d31b31cd34,
base 0771bc58.

## 1. Nothing tells an agent what number the next round is

- **What happened:** the brief gave no round number. I called the work
  "round 74" in the design doc's heading and anchors, on both team pages,
  in the roadmap, in code comments, in a test comment and in the journal
  entry's title and file name. Round 74 (agents A–D) had already merged
  that morning: its four journal entries and four friction reports were
  in my own checkout. I found the clash only while writing this report,
  after premerge had passed. The rename touched 12 files and a `git mv`
  of the journal entry, and the code files then needed lint:changed
  again.
- **Cause:** nothing states the round number. `journal.ts new` numbers the
  entry within the day (`-09-`) and says nothing about rounds. The only
  way to find the last round is to read the entry titles or
  docs/friction/'s file names by hand. `zmdlogs which "the current round
  number"` finds nothing relevant (tried).
- **Suggestion:**
  - `node scripts/journal.ts new` prints one more line: "the last round in
    the journal: 74 (2026-12-20-08-round-74-agent-b-…)". It takes the
    largest `round <n>` in the entry titles.
  - A lead's brief for a one-off task names the round ("this is round 75")
    the way it names the base commit.
  - Optionally, `journal.ts --check` warns when a new entry's title says
    "Round n" and another branch's entries already use n with a different
    task. That is a weaker check; the printed line is the main fix.
- **Files:** scripts/journal.ts, docs/friction/README.md (the brief
  checklist), CLAUDE.md (the lead's brief: name the round, via
  docs/for-the-lead/).
- **Why it helps:** docs cite rounds everywhere ("round 61's Kay team
  rule 7"). A wrong number is a citation that points at another round's
  work. The fix is a one-line print, with no risk.

## 2. `smoke --examples` prints no EFSIM-DONE line

- **What happened:** I ran `npm run smoke -- --examples` in background
  mode and waited with `node scripts/runstate.ts wait scratch/smoke-1.log
  smoke --limit 9.5`, as CLAUDE.md says. The wait ended with
  `STOPPED ... exit 3` ("a job that prints no done line, or one that
  died"), although the run had passed: its last line was "all 44
  examples play". I had to read the log to tell a pass from a crash.
- **Cause:** in scripts/smoke.ts's entry, the `--examples` branch writes
  `examplesLines` and sets `process.exitCode` itself. Only the plain path
  goes through `doneJob("smoke", …)`, which prints `EFSIM-DONE smoke
  pass|fail|killed`. The file header (line 60) promises that last line for
  every run.
- **Suggestion:** run the `--examples` branch through `doneJob` too, or
  print `EFSIM-DONE smoke pass|fail` from scripts/done-line.ts after its
  lines. Do the same for `--examples --assume`. Add a case to
  tests/done-line.test.ts for `--examples`.
- **Files:** scripts/smoke.ts, tests/done-line.test.ts.
- **Why it helps:** CLAUDE.md tells agents to run smoke --examples before
  premerge and to wait on done lines. Without the line, every such wait
  ends as STOPPED, which reads like a failure.

## 3. Who made a modifier is only in its text, for statuses and Stagger

- **What happened:** to credit a modifier to the operator who made it, I
  needed each modifier's owner.
  - A kit buff names its owner (Modifier.kitBuff `{owner, id}`).
  - Stagger's bonus, Corrosion's resistance shred, Electrification's and
    Breach's DMG Taken name no one. I had to recognise them by their
    `source` text:
    - `m.source === "Staggered" || m.source.startsWith("Staggered × ")`
    - `/^(Corrosion|Electrification|Breach) level /`
  - Enemy and stage factors are left "neutral" by elimination.
  
  I also had to add two records that tie a status landing and a Stagger
  bonus back to who made them: `LandedHit.status` (the ReactionRecord)
  and `TimelineState.poiseDealt`. A rewording of a modifier's source text
  would silently move credit to the hitter, and no test would fail except
  the contribution test's totals for these statuses.
- **Cause:** effects.ts Modifier has a free-text `source` and an optional
  `kitBuff`. There is no structured field for what kind of thing made it:
  a kit buff, a status effect, Stagger, the enemy, the stage, or the
  scenario.
- **Suggestion:** give Modifier an `origin` field:
  `{kind: "kitBuff" | "status" | "stagger" | "enemy" | "stage" | "scenario" | "hit", status?: ReactionStatus}`.
  - The functions that build modifiers set it: damage.ts
    staggerModifier, status.ts's effect modifiers, the stage and enemy
    factors.
  - contribution.ts `credit` then switches on `origin.kind` instead of
    matching text.
  - Add a test that every modifier a rule run's landings carry has an
    origin.
  - This is an engine record field, so it counts two points.
- **Files:** packages/engine/src/effects.ts, packages/engine/src/damage.ts,
  packages/engine/src/status.ts, packages/engine/src/timeline/landing.ts,
  packages/engine/src/timeline/contribution.ts, tests/contribution.test.ts.
- **Why it helps:** the report's credit stops depending on display
  strings. Any other reader asking "whose modifier is this" gets the
  same answer: views, a future counterfactual, `unaided --hits`'
  modifier census. Cost: one field on a hot record (docs/design/rules.md
  "Hot-path shapes").

## 4. Which landings have no `inputs` is not documented

- **What happened:** with `keepInputs` on, I recomputed every landing from
  `LandedHit.inputs`. The first invariant run left 2.2 M damage
  "unsplit": Si's Artful Intent bursts (a Fixed DMG hit, recorded team
  damage) carry no inputs at all. Finding why took a scratch probe
  through the landings by skillId.
- **Cause:** LandedHit.inputs' doc comment says it is kept under
  keepInputs. It doesn't say that a Fixed DMG landing (KitHit.fixedDamage)
  never has inputs, because it doesn't go through landingDamage.
- **Suggestion:** state the exception on `LandedHit.inputs`: "absent on a
  Fixed DMG landing (KitHit.fixedDamage), which landingDamage doesn't
  compute". Or keep `{fixed: value}` there, so a reader tells "not kept"
  from "nothing to keep".
- **Files:** packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/landing.ts.
- **Why it helps:** the next reader of inputs (a recompute, a "what if
  without buff X" view) doesn't rediscover it. The doc line costs
  nothing.

## 5. The owner's gear scenario lives only in the main checkout's scratch/

- **What happened:** the brief asked for the Si team's table "on the
  owner's current gear: scratch/gear/owner.scenario.json in the main
  checkout". I copied it into my worktree.
  - Its `description` is the example's, copied word for word. It says
    "Gear and artifice are placeholders", which is wrong for this file.
  - I had to read its `team[].gear` with jq to see that it is the gear
    loop's set (Eternal Xiranite on Mimino, MI Security on Si, and so on).
  - The team page can't link to it, so its table says "the owner's
    scenario, outside the repository".
- **Cause:** a scenario the owner uses as their own isn't committed
  anywhere. examples/variants/ holds committed variants (the Arcane INT
  ones) but not this one.
- **Suggestion:** commit it as
  `examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json`,
  with its own description naming the gear loop's set (team page "Gear to
  farm", 2026-12-19). Point the team page's "Who contributes what" table
  at it.
- **Files:** examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json,
  docs/teams/si-mimino-rossi-endmin.md.
- **Why it helps:** the owner's numbers can be reproduced from the
  repository, and the next agent doesn't take a misleading description at
  its word.

## What worked well

- `LandedHit.inputs` with `keepInputs` and `landingDamage` let the split
  be an exact recompute of each landing: 1,897 and 2,065 landings matched
  to the last unit. The sum invariant was easy to test.
- `rules --by-kind`'s seed pool and mean ± se code took the new report
  with little change: one more field through rulespool.ts.
- `with-lock --workers 3` ran the three 32-seed runs in sequence while I
  wrote the docs. snapshots:update's "No log's verdicts moved" and
  premerge gave the "nothing moved" proof without any extra work.
- The bash guard's refusal of a heredoc said what to do instead, and
  nothing ran.

## Outcome (round 84)

- 1 (Nothing tells an agent what number the next round is): done (1cdc7a98): agent A: `node scripts/journal.ts round`, over every branch's and worktree's entries and commit subjects, and `new` prints it; the README and CLAUDE.md ask a brief for its number. The optional clash check isn't built: agents of one round share a number.
- 2 (`smoke --examples` prints no EFSIM-DONE line): done (4b7a536a): agent A: the `EFSIM-DONE smoke` line on `--examples`, with readings too; the line alone, no run record, so a queued smoke keeps its own.
- 3 (Who made a modifier is only in its text, for statuses and Stagger): carried (2026-12-22-backlog-after-round-84.md point 1)
- 4 (Which landings have no `inputs` is not documented): carried (2026-12-22-backlog-after-round-84.md point 4)
- 5 (The owner's gear scenario lives only in the main checkout's scratch/): already so: round 76 (e7f02773, before this round) committed examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json with a description of its own, the team page's table links it, and a test holds it to its example but for the gear.
