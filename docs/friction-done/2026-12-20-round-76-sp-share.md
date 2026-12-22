# The SP share in the contribution report (2026-12-20)

Task: replace round 75's planned SP/energy counterfactual with the
owner's cheaper estimate. Split the team's SP income into a common pool
(the passive regeneration and the controlled operator's attacks) and
each operator's skill SP. Net a skill's refund of its own cost. Share
the SP-funded damage by the skill SP. Print the SP rate and the
controlled-operator effect. Commit the owner's gear as an examples
variant. Branch: the worktree agent-a7cca5b3fd2944730, base 48e27b73.

## 1. A state doesn't record what the team regenerated or what each cast spent

- **What happened:** the SP share needs three totals: the passive
  regeneration, each grant, and what the casts cost. Only the grants
  are recorded (TimelineState.spGained). contribution.ts spIncomeOf
  therefore rebuilds the other two:
  - the costs: it calls `skillCosts(ctx, op, skill, 0)` again for every
    cast in `st.casts`, at frame 0, not at the cast's frame;
  - the regeneration: it takes it as the remainder of a balance, SP at
    the end − spStart − spSets + spent − grants + spOverflow.

  This worked on both teams, but a cast whose cost a buff changes, a
  log replay's TOPUP, or any other SP change the balance forgets would
  land silently in "regenerated". packages/logs spview.ts rebuilds each
  cast's spend a third way, from Cast.spAfter and the SP before it. So
  there are now two reconstructions that can disagree.
- **Cause:** the regeneration is lazy by design (resources.ts spAt reads
  it from the clock), and a cast's record (TimelineState.casts) keeps
  `spAfter` but not the cost it paid. spGained's comment says
  "regeneration isn't in it", and nothing else carries it.
- **Suggestion:**
  - Add `spCost` to the cast record, written in casting.ts castSkill
    from `costs.spCost`. Add its STATE_KEY rule: a statistic, nothing
    in the fight reads it.
  - Add a statistic `spRegenerated`, advanced wherever spAt's value is
    committed to `st.sp`. The places are casting.ts (the cast),
    resources.ts gainSp and levelRevivalAnswer: each adds `spAt(st,
    frame) − st.sp` before it writes.
  - spIncomeOf and spview.ts then read these fields. A test asserts the
    balance closes: start + regenerated + grants − costs − overflow
    + sets = SP at the end.
- **Files:** packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/statekey.ts,
  packages/engine/src/timeline/casting.ts,
  packages/engine/src/timeline/resources.ts,
  packages/engine/src/timeline/contribution.ts,
  packages/logs/src/spview.ts.
- **Weight:** 2 (a TimelineState field and a record field).
- **Why it helps:** every SP question (the contribution report, `replay
  --sp`, `zmdlogs resources`, a later energy share) reads one recorded
  number instead of re-deriving it. A wrong derivation can no longer
  hide in the remainder. I checked with `zmdlogs which "how much SP the
  team regenerated and what each cast spent"`: the closest are `replay
  --sp` and scripts/probes/sp/grants.ts. Both rebuild these numbers from
  diffs, so neither records them.

## 2. spGained's sources are strings, and a `kit:<id>` source doesn't say whose trigger it is

- **What happened:** to classify a grant, spIncomeOf parses the source
  key. A `hit <skillId> <hitId>` source needs a split on spaces. A
  `kit:<id>` source needs its trigger found by id. That means searching
  the obtainer's kit, then its worn weapon and gear sets (contribution.ts
  triggerOf), then every teammate's kit. The teammates are needed
  because a `by: controlled` grant (Kay's touch salvage) is recorded
  under the controlled operator, not under the trigger's owner. Trigger
  ids are unique only within one kit, so in principle the search can
  find the wrong trigger.
- **Cause:** gainSp's `SpSource` is `{operator, source: string}`. The
  only operator it keeps is the obtainer, and actions.ts writes
  `kit:${t.id}` without the owner.
- **Suggestion:** give SpSource optional structured fields, for example
  `{ operator, source, owner?, trigger?, skillId? }`, written where
  actions.ts and landing.ts call gainSp. Keep spGained's string keys for
  the views, and keep the structured part in a parallel statistic
  (`spGrants: {owner, obtainer, kind: "hit" | "trigger" | "dodge" |
  "stage", id, sp}[]`, summed per key). spIncomeOf and spview.ts then
  read fields instead of parsing.
- **Files:** packages/engine/src/timeline/resources.ts,
  packages/engine/src/timeline/actions.ts,
  packages/engine/src/timeline/landing.ts,
  packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/statekey.ts,
  packages/engine/src/timeline/contribution.ts,
  packages/logs/src/spview.ts.
- **Weight:** 2 (a TimelineState statistic).
- **Why it helps:** credit questions are about who caused a grant, not
  who received it. With an owner on the record, the contribution report,
  a later energy share (energyGained has the same shape) and the views
  need no kit search.

## 3. The skill kinds named in comments include ones that don't exist

- **What happened:** contribution.ts hitSource's comment and
  PolicyRun.byKind's comment list the kinds as "basic, battle, combo,
  ultimate, finisher, dive". I wrote the attack-SP rule against that
  list, then had to check: KitSkill.kind is a SkillType, which has only
  four values (attributes.ts SKILL_TYPES). Finishers and dives are
  `basic` kind. The rule became `key === "basic"`, but only after a
  detour through the compiled kits (whose JSON shows `"kind": null`
  until compiled).
- **Cause:** the comments describe what the CLI's `--by-kind` rows read
  like, not the type.
- **Suggestion:** fix both comments to "the kit skill's kind (basic,
  battle, combo, ultimate: a finisher's and a dive's are basic)". If the
  report ever needs finishers apart, add a `finisher` / `dive` source
  key from the cast's timing (`specification === 8`), not from the kind.
- **Files:** packages/engine/src/timeline/contribution.ts,
  packages/engine/src/planning/policy.ts.
- **Why it helps:** the next attribution rule (an energy share, a
  finisher's SP) won't be written against kinds that never occur.

## 4. examples/variants/ has no naming rule, no test and no doc

- **What happened:** the brief asked me to "check how examples/variants/
  files are named and tested, and follow that". There was one variant
  team (typhoeus-arcane-int: scenario, zero companion and rules). No
  test reads the folder (tests/examples.test.ts and team-order read
  `examples/*.scenario.json` only), and no doc describes it. I added a
  test that holds the new file to its example except for the gear
  (tests/contribution.test.ts, "the owner's gear variant …"). That
  covers one file; a stale variant elsewhere would still pass every
  suite.
- **Cause:** the folder grew from one search's output (round 57), and
  "Adding an example team" in docs/design/rules.md covers only
  top-level teams.
- **Suggestion:**
  - A paragraph in docs/design/rules.md "Adding an example team":
    - a variant is `examples/variants/<team>-<what>.scenario.json`;
    - its `$schema` is `../../schemas/…`;
    - it is the team's example but for the part its name says, and its
      description says which;
    - a rules list beside it only when one was searched for it.
  - One test over the folder: each variant reads (readScenario), names a
    top-level example team by prefix, and differs from it only in
    `team[].gear`, `team[].weapon`, `controlled` or `startEnergy`. My
    test becomes one case of it.
- **Files:** docs/design/rules.md, tests/contribution.test.ts (move its
  variant test into the new file), a new tests/example-variants.test.ts.
- **Why it helps:** variants are what team pages quote ("on the owner's
  gear"). Round 75's page described the owner's scenario as "the gear
  loop's set", while the file it ran lived outside the repository. A
  checked variant keeps a page's numbers reproducible.

## 5. `efsim rules`'s fight length is `--duration`, but the code and the tests call it `seconds`

- **What happened:** to check that the new variant played, I ran `efsim
  rules … --seconds 20`, the name RulesOptions and the tests use
  (`{ seconds: 20 }`). The CLI refused it with "did you mean
  --search-seconds?". I took that to mean there was no fight-length
  option and ran the full 300 s instead. Writing this report, I found
  the option does exist as `--duration` (commands/rules.ts: `opt("seconds",
  positive(values.duration, …))`, usage line "[--duration s] Fight
  length"). The near-name suggestion went to `--search-seconds`, the
  search's own fight, which is a different thing.
- **Cause:** the flag's name (`duration`) and its field's name
  (`seconds`) differ. cli.ts nearestNames compares spellings only, so
  "seconds" lands on "search-seconds".
- **Suggestion:** in cli.ts's refusal, also name a declared option whose
  parse target is the given name. The command modules' `opt("<field>",
  values.<flag>)` calls make a field → flag map per command. For
  `--seconds` that gives "did you mean --duration (RulesOptions.seconds)?".
  The simpler alternative is to accept `--seconds` as an alias of
  `--duration` in rules, gear-loop and diagnose. I haven't tried either:
  both are CLI changes, not a guard form.
- **Files:** packages/cli/src/cli.ts, packages/cli/src/commands/rules.ts.
- **Why it helps:** an agent who knows the engine's option names finds
  the flag at once, rather than running full 300 s fights for a shape
  check (my case) or concluding the option is missing.

## What worked well

- The lead's starting probe (sp-by-controlled.ts) and the brief's
  numbers. I reproduced 7.07 / 7.35 / 7.80 / 5.87 SP/s exactly, which
  confirmed spGained was the right source within minutes.
- scripts/edit.ts for multi-block edits across the CLI, the docs and the
  tests: exact, all or nothing.
- `with-lock --workers 3`: each 32-seed contribution run took about 30 s,
  and the variant reproduced round 75's owner-gear table exactly. That
  proved the variant is the same scenario as round 75's file outside
  the repository.
- measure's answer cache and premerge's "No log's verdicts moved" line:
  a one-line proof that a report-only change touched nothing.

## Outcome (round 84)

- 1 (A state doesn't record what the team regenerated or what each cast spent): carried (2026-12-22-backlog-after-round-84.md point 2)
- 2 (spGained's sources are strings, and a `kit:<id>` source doesn't say whose trigger it is): carried (2026-12-22-backlog-after-round-84.md point 3)
- 3 (The skill kinds named in comments include ones that don't exist): carried (2026-12-22-backlog-after-round-84.md point 4)
- 4 (examples/variants/ has no naming rule, no test and no doc): carried (2026-12-22-backlog-after-round-84.md point 5)
- 5 (`efsim rules`'s fight length is `--duration`, but the code and the tests call it `seconds`): carried (2026-12-22-backlog-after-round-84.md point 7)
