# Backlog after improvement round 84 (2026-12-22)

Task: the points of the reports round 84 read (docs/friction-done/2026-12-22-round-84.md lists them) that round 84
didn't take. Round 84 ran as four agents on bc557a4d, beside round 83 (the engine's allocations), and a fifth did the
paperwork after the merges. Agent A did test run records, lint:changed and small tools (the suites' run records off
scratch/runs/, a changed function's callers' tests, tests/helpers/code-text.ts, the guard's redirections, `smoke
--examples`' done line, `journal.ts round`). Agent B did the speed tools and the lock's copies (the young generation
for every script that starts the CLI, bench's `decided`, profile's done line, `with-lock --at`'s outputs and `--each`,
merge's both-sides Markdown, the speed probes' hook.ts and repeat-bound.ts). Agent C did the rules tools (the example
checks' false cuts, an input list's own guards, `efsim rules <scenario>:<rules>`, guided-ab `--weak`, rule-runs' parts
and µs per landing). Agent D did `zmdlogs unaided`'s questions from kept runs (`--by-hit`, `--stagger`, `--windows
--summary`, `--chain-pairs --offsets`, two runs' landings) and the teammate and census probes.

They took 44 of the 69 points and did them whole. One of the other 25 was done before the round (the
round-75-contribution point 5: round 76 committed the owner's gear scenario). The other 24 are the 20 points below,
three of which join two or three reports' points. They were left because most of them edit engine or log check files that
round 83 was changing; each was checked against the code at d1a7307e and still holds. Points 1 to 4 are the engine's records and
comments, 5 to 7 examples/ and `efsim rules`, 8 and 9 views of an enemy and of the unaided simulation, 10 to 13 kits
and their conditions, 14 to 16 the log replay, 17 to 20 speed rounds and briefs.

Point 1 brought the parked "Status and Stagger modifiers identified by their `source` text" back; its audit is in the
point. The accuracy list lost the Si boss's revival (modelled in round 47, 44c69e39), and three entries say what later
rounds did of them. Otherwise the parked list, the Declined section and the accuracy list are round 73's.

Not read by round 84, so still beside this file: the reports of rounds 82, 83, 84 (A to D) and 87.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. Who made a modifier is only in its text, for statuses and Stagger

- **What happened:** round 75's contribution report credits each modifier to the operator who made it. A kit buff names
  its owner (Modifier.kitBuff `{owner, id}`); Stagger's bonus, Corrosion's resistance shred, Electrification's and
  Breach's DMG Taken name no one, so contribution.ts recognises them by their `source` text (`STATUS_EFFECT =
  /^(Corrosion|Electrification|Breach) level /`, `isStagger`: `"Staggered"` or `startsWith("Staggered × ")`), and
  enemy and stage factors are neutral by elimination. Two records tie a status landing and a Stagger bonus back to
  who made them (LandedHit.status, TimelineState.poiseDealt). A reworded source text would move credit to the hitter
  silently. Round 5 had parked the same cause (the guided rule analysis keys multipliers by regexes over the same
  strings).
- **Cause:** effects.ts Modifier has a free-text `source` and an optional `kitBuff`; nothing says what kind of thing
  made it.
- **Suggestion:** an `origin` on Modifier, `{kind: "kitBuff" | "status" | "stagger" | "enemy" | "stage" | "scenario" |
  "hit", status?: ReactionStatus}`, set where modifiers are built (damage.ts staggerModifier, status.ts's effect
  modifiers, the stage and enemy factors); contribution.ts `credit` switches on `origin.kind`; a test that every
  modifier a rule run's landings carry has one. First audit the log check's comparisons of engine and log modifiers
  (logcheck.ts `signature`, enginecheck.ts `loggedEntries`, logeffects.ts): a field on one side only could change
  verdicts; `npm run measure` before and after. One field on a hot record: docs/design/rules.md "Hot-path shapes".
- **Needs:** packages/engine/src/effects.ts, packages/engine/src/damage.ts, packages/engine/src/status.ts,
  packages/engine/src/timeline/landing.ts, packages/engine/src/timeline/contribution.ts, packages/logs/src/logeffects.ts,
  packages/logs/src/logcheck.ts, tests/contribution.test.ts
- **Weight:** 2
- **Why it helps:** the credit, and any other reader asking whose modifier this is (views, the unaided modifier census),
  stops depending on display strings.
- **From:** docs/friction-done/2026-12-20-round-75-contribution.md point 3;
  docs/friction-done/2026-11-22-backlog-after-round-5.md point 3.
- **Round 107:** the contribution report no longer needs it: it reads the lean core's record, whose raises name a buff, a
  status or the Stagger. The other readers (views, the unaided census) are left.

## 2. A state doesn't record what the team regenerated or what each cast spent

- **What happened:** the contribution report's SP share needs the passive regeneration, each grant and what the casts
  cost; only the grants are recorded (TimelineState.spGained). contribution.ts spIncomeOf rebuilds the costs by calling
  `skillCosts(ctx, op, skill, 0)` again for every cast (at frame 0, not at the cast's; `spCostOf`) and takes the
  regeneration as the remainder of a balance, so a cost a buff changes, a log replay's TOPUP or any SP change the
  balance forgets lands in "regenerated" silently. packages/logs spview.ts rebuilds each cast's spend a third way, from
  Cast.spAfter.
- **Cause:** the regeneration is lazy by design (resources.ts spAt reads it from the clock), and a cast's record keeps
  `spAfter` but not the cost it paid.
- **Suggestion:** `spCost` on the cast record, written in casting.ts castSkill from `costs.spCost`; a statistic
  `spRegenerated`, advanced by `spAt(st, frame) − st.sp` wherever spAt's value is committed to `st.sp` (casting.ts,
  resources.ts gainSp and levelRevivalAnswer); their STATE_KEY rules (statistics: nothing in the fight reads them).
  spIncomeOf and spview.ts read the fields, and a test asserts the balance closes: start + regenerated + grants − costs
  − overflow + sets = SP at the end.
- **Needs:** packages/engine/src/timeline/state.ts, packages/engine/src/timeline/statekey.ts,
  packages/engine/src/timeline/casting.ts, packages/engine/src/timeline/resources.ts,
  packages/engine/src/timeline/contribution.ts, packages/logs/src/spview.ts
- **Weight:** 2
- **Why it helps:** every SP question reads one recorded number, and a wrong derivation can't hide in the remainder.
- **From:** docs/friction-done/2026-12-20-round-76-sp-share.md point 1.
- **Round 107:** the contribution report no longer needs it: the core's record has what the casts cost. spview.ts is left.

## 3. spGained's sources are strings, and a `kit:<id>` source doesn't say whose trigger it is

- **What happened:** to classify a grant, contribution.ts spIncomeOf parses the source key: `hit <skillId> <hitId>`
  split on spaces, `kit:<id>` looked up in the obtainer's kit, then its weapon and gear sets, then every teammate's kit
  (a `by: controlled` grant, Kay's touch salvage, is recorded under the controlled operator, not the trigger's owner).
  Trigger ids are unique only within one kit, so the search can find the wrong trigger.
- **Cause:** resources.ts gainSp's `SpSource` is `{operator, source: string}`: the only operator it keeps is the
  obtainer, and actions.ts writes `kit:${t.id}` without the owner.
- **Suggestion:** optional structured fields on SpSource (`owner?`, `trigger?`, `skillId?`), written where actions.ts
  and landing.ts call gainSp; spGained's string keys stay for the views, the structured part in a parallel statistic
  (`spGrants: {owner, obtainer, kind: "hit" | "trigger" | "dodge" | "stage", id, sp}[]`, summed per key), which
  spIncomeOf and spview.ts read. With point 2: the same files.
- **Needs:** packages/engine/src/timeline/resources.ts, packages/engine/src/timeline/actions.ts,
  packages/engine/src/timeline/landing.ts, packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/statekey.ts, packages/engine/src/timeline/contribution.ts, packages/logs/src/spview.ts
- **Weight:** 2
- **Why it helps:** credit is about who caused a grant, not who received it; the contribution report, an energy share
  (energyGained has the same shape) and the views need no kit search.
- **From:** docs/friction-done/2026-12-20-round-76-sp-share.md point 2.
- **Round 107:** the contribution report no longer needs it: the core's gains name the trigger and its owner. The views are
  left.

## 4. Two engine doc comments mislead: `LandedHit.inputs` and the skill kinds

- **What happened:** (a) a recompute of every landing from `LandedHit.inputs` (keepInputs on) left 2.2 M damage
  "unsplit": Si's Artful Intent bursts, a Fixed DMG hit, carry no inputs, and finding why took a scratch probe. (b)
  contribution.ts hitSource's comment and policy.ts PolicyRun.byKind's list the kinds as "basic, battle, combo,
  ultimate, finisher, dive"; an attack-SP rule was written against that list, but KitSkill.kind is a SkillType of four
  values (attributes.ts SKILL_TYPES): finishers and dives are `basic`.
- **Cause:** (a) the comment says when inputs are kept, not that a Fixed DMG landing (KitHit.fixedDamage, LandedHit's
  `fixed`) doesn't go through landingDamage and never has any; (b) the comments describe how the CLI's rows read, not
  the type.
- **Suggestion:** (a) on `LandedHit.inputs`: "absent on a Fixed DMG landing (`fixed`), which landingDamage doesn't
  compute". (b) in both comments: "the kit skill's kind (basic, battle, combo, ultimate: a finisher's and a dive's are
  basic)". Should a report need finishers apart, a key from the cast's timing (`specification === 8`), not the kind.
- **Needs:** packages/engine/src/timeline/state.ts, packages/engine/src/timeline/contribution.ts,
  packages/engine/src/planning/policy.ts
- **Weight:** 1
- **Why it helps:** the next reader of inputs, and the next attribution rule, doesn't rediscover either.
- **From:** docs/friction-done/2026-12-20-round-75-contribution.md point 4;
  docs/friction-done/2026-12-20-round-76-sp-share.md point 3.
- **Round 107:** hitSource is in sources.ts now, and nothing but the log check keeps inputs.

## 5. examples/variants/ has no naming rule, no test over the folder and no doc

- **What happened:** round 76 was asked to follow how examples/variants/ files are named and tested; no doc describes
  the folder, tests/examples.test.ts and team-order read examples/*.scenario.json only, and one test holds one file (the
  owner's gear variant, tests/contribution.test.ts). A stale variant elsewhere passes every suite. Since then round 80
  added three variants of another shape: a teammate swapped, with a rules list and a zero companion
  (si-mimino-rossi-akekuri, -arcane, -perlica).
- **Cause:** the folder grew from one search's output; docs/design/rules.md "Adding an example team" covers only
  top-level teams.
- **Suggestion:** a paragraph there: a variant is `examples/variants/<team>-<what>.scenario.json` (`$schema`
  `../../schemas/…`), a top-level example team but for the part its name and description say (its gear or weapons, or
  one slot's operator); a rules list and a `-zero` companion beside it only where a page quotes them. One test over the
  folder: each variant reads (readScenario), names the example it varies, and differs from it only in that part; the
  owner-gear test becomes a case of it. Whichever agent does the round-82-enemy-attacks report's point 4 (a team
  page's slot cases kept there) reads this first.
- **Needs:** docs/design/rules.md, tests/contribution.test.ts, a new tests/example-variants.test.ts
- **Why it helps:** variants are what the team pages quote; a checked one keeps a page's numbers reproducible.
- **From:** docs/friction-done/2026-12-20-round-76-sp-share.md point 4.

## 6. One team per candidate takes a script: no slot option, scattered default builds, four without gear

- **What happened:** round 80 needed the owner-gear scenario with slot 4 replaced by each candidate at its default
  build. Two scratch scripts and about 40 min: builds live in `examples/<op>-p5.json`, inline in the team examples, or
  both (Laevatain has two files and three inline builds; Wulfgard is P0 in Ink Melt, P5 in his file); four have `"gear":
  []` (arclight-p5.json, snowshine-p5.json, purrchena-p5.json, Alesh inline in alesh-estella.scenario.json), which
  `efsim gear` refuses to fill, and fluorite-p5.json wears T3 gear; `efsim find --operators` prints no rarity (the
  owner's rule is per rarity). Round 84 let `efsim rules` pair lists on different teams (`<scenario>:<rules>` cases,
  rules.ts teamCases), so the comparison is one command once the files exist; making them is what's left.
- **Cause:** no single "an operator's default build", and no option that swaps one slot (`--build-variant
  <op>.<path>=<v>` changes a field of an operator already in the team).
- **Suggestion:** (a) `efsim rules … --slot-variant <slot|operator>=<build.json|operator>` (repeatable; both starts):
  with a name, that operator's default build; the case's list is the given one with the old operator's name replaced,
  or `--slot-list <file>`. (b) The default build is the `-p5.json` file, one per operator, each with four gear pieces
  (the development logs' most common loadout, fixtures/pending's `team[].gear`), and a test holding them to it. (c) A
  rarity column in `efsim find --operators`.
- **Needs:** packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts (caseGrid, teamCases),
  packages/cli/src/commands/find.ts, examples/arclight-p5.json, examples/snowshine-p5.json, examples/purrchena-p5.json,
  examples/fluorite-p5.json, examples/alesh-estella.scenario.json, tests/examples.test.ts
- **Weight:** 2
- **Why it helps:** a swap study becomes one command, and a gearless build stops handicapping a candidate silently.
- **From:** docs/friction-done/2026-12-21-round-80-slot-swap.md point 2.

## 7. `efsim rules --seconds` is refused naming the wrong option

- **What happened:** `efsim rules … --seconds 20` (the name RulesOptions and the tests use) was refused with "did you
  mean --search-seconds?", the search's own fight, so an agent ran the full 300 s for a shape check; the option exists
  as `--duration` (commands/rules.ts: `opt("seconds", positive(values.duration, "duration"))`).
- **Cause:** the flag and its field have different names, and command.ts nearestNames compares spellings only.
- **Suggestion:** cli.ts's refusal also names a declared option whose parse target is the given name ("did you mean
  --duration (RulesOptions.seconds)?"), from the command modules' `opt("<field>", values.<flag>)` calls; or simply
  accept `--seconds` as an alias of `--duration` in rules, gear-loop and diagnose. Neither tried.
- **Needs:** packages/cli/src/cli.ts, packages/cli/src/command.ts, packages/cli/src/commands/rules.ts
- **Why it helps:** an agent who knows the engine's option names finds the flag at once.
- **From:** docs/friction-done/2026-12-20-round-76-sp-share.md point 5.

## 8. An enemy's attribute buffs the engine doesn't read are invisible

- **What happened:** the simulation dealt about 50 Stagger too much before Hard 11's phase (×1 where the log reads
  ×0.2). `efsim gamedata enemy <fixture>` printed the break phase but nothing about the calm state:
  buff_eny_0090_wgabyss_State_Normal_hdg010 (attribute 24, 0.2) reaches the boss through its passive skill →
  State_Normal → an asChildBuff. It was found by hand with `gamedata who` and `gamedata tree` over four buffs. Round 74
  models that factor (stageRules.ts calmPoiseTaken); a rule of the next new shape is as invisible as it was.
- **Cause:** stageRules.ts's loaders each follow one known shape; nothing lists the attribute modifiers of every buff
  reachable from an enemy's born buffs and passive skills, read or not.
- **Suggestion:** a `gamedata enemy` section "attribute buffs": walk the enemy's born buffs and its template's passive
  SkillData `buffs`, following CreateBuffAction (on start, ability events, asChildBuff) to a fixed depth, and print each
  buff's attribute modifiers with the loader that reads it or NOT READ, as the stage-param lines do. `gamedata stages
  --census` could count the NOT READ ones over the fought enemies.
- **Needs:** packages/cli/src/enemyview.ts, packages/data/src/stageRules.ts, tests/gamedata.test.ts
- **Weight:** 2
- **Why it helps:** an enemy-side Stagger or damage factor is a team-comparison error in every simulation against that
  boss; the view shows it in the first call of a stage lead.
- **From:** docs/friction-done/2026-12-20-round-74-b-stagger.md point 2.

## 9. An unaided bound for one operator takes a hand-written engine patch and a locked copy

- **What happened:** "how much of her deficit do her locks make, and her shut windows" has a cheap answer: the fights
  with the gate off for her alone. No option does that, so round 74 wrote two one-line patches hard-coding Typhoeus
  into timing.ts actionGate and unaided.ts unaidedRun (docs/tried/2026-12-20-unaided-typhoeus-no-lock.diff and
  docs/tried/2026-12-20-unaided-typhoeus-forced-combo-windows.diff) and ran each through `--against-patch`, about 10
  min in the queue and replay. The bounds decided the question (no lock −30.3 → −30.8%, forced windows → −24.5%, the
  queue free → −25.0%).
- **Cause:** the unaided run's gates (UnaidedOptions) have no per-operator switch.
- **Suggestion:** `zmdlogs unaided … --bound <gate>:<op>[,…]`: `lock` (the operator's own current action holds nothing,
  through a TimelineScenario field only the unaided run sets, like clockHolds), `window` (its combo window forced at
  each logged combo: unaidedRun's `enemyOnly` set extended) and `queue` (its combo outside the icon queue), paired with
  the plain runs by unaidedab.ts UnaidedAb, in process, no copy. A bound, never a simulation reading, its lines saying
  so; a test that rulesScenario and the examples leave the field unset.
- **Needs:** packages/logs/src/unaided.ts, packages/logs/src/unaidedab.ts,
  packages/cli/src/commands/zmdlogs/unaided.ts, packages/engine/src/timeline/timing.ts,
  packages/engine/src/timeline/state.ts
- **Weight:** 3
- **Why it helps:** "is it the locks, the windows or the queue?" becomes one command of a few minutes per bound, after
  `--by-hit` (round 84) says whether hits are missing or weaker. The round-84-d-unaided report's point 5 splits
  unaided.ts: do that one first.
- **From:** docs/friction-done/2026-12-20-round-74-c-typhoeus-signs.md point 1.

## 10. A brief can state a model error that a passing test already rules out

- **What happened:** round 77's brief said Rossi's battle skill took its Wolven Ambrage from her own Lift. The engine
  judges a kit jump's `if` at the cast's start (casting.ts castJumps), tests/kit-rossi.test.ts "on an enemy without
  Vulnerable …" pinned the right behaviour and passed at the base, and the logs agreed (33 of 33). Finding that out took
  about a third of the agent's first context; the real gap was smaller (a stack running out between frame 0 and the
  data's check at 35).
- **Cause:** `efsim kit`'s line "kit: jump at frame 37 if …" names the frame the playhead jumps at, not the frame the
  condition is judged at; scripts/lead-status.ts lists the test but doesn't run it; nothing asks for a claimed model
  error to come with a failing check.
- **Suggestion:** (a) packages/cli/src/commands/kit.ts, the `kit: jump at frame …` text: append "(its if judged at the
  cast's start, casting.ts castJumps)", or, where a trigger of the kit has a `judgeJump` for that skill and frame,
  "(judged again at frame <the trigger's delay> by <trigger id>)". (b) `lead-status.ts --run`: the tests it lists, by
  file and title, one vitest start a file, pass or fail beside each. (c) A line in CLAUDE.md's lead paragraph (through
  docs/for-the-lead/): a brief that states a model error names the check that shows it at the base (a failing test, a
  probe's line, a log's hit), or says it is read from the game's text alone.
- **Needs:** packages/cli/src/commands/kit.ts, scripts/lead-status.ts, docs/for-the-lead/ (CLAUDE.md)
- **Why it helps:** a mistaken brief is a two-minute check on the lead's side, and a round doesn't "fix" what a test
  pins.
- **From:** docs/friction-done/2026-12-21-round-77-rossi-ambrage-crush.md point 1.

## 11. No census of kit jumps whose condition the skill's own earlier hits can change

- **What happened:** Rossi's case (point 10) is a kit jump judged at the cast's start where the data checks it later,
  after a hit of the same skill could have changed what it reads. Seven kit jumps have an `if` at a frame after 0:
  Wulfgard's battle skill at 31 (Combustion or Electrification), Ikut's at 4, Laevatain's at 30 and her Twilight one at
  24 (melting_flame ≥ 4), Ardelia's ultimate at 171 (a potential), Rossi's at 37 (a judgeJump trigger since round 77),
  chr_0031_mifu's at 7. Wulfgard's may share the error: his `shot3` lands at 23 and applies a Heat infliction, which can
  make Combustion on an enemy carrying another element's, and his jump at 31 is still judged at the start. Not checked:
  whether the data's check sits at 31 or at the start.
- **Cause:** a kit jump's `if` has one implicit judging time; kits.ts validates a jump's frame, not when its condition
  is read.
- **Suggestion:** a section of `efsim kit-census`: each kit jump with an `if` and `at > 0`, the data's check action and
  its frame where its SkillData has one before the jump, and the same skill's hits before that frame that apply what the
  `if` reads. A jump with such a hit and no judgeJump trigger is flagged; each flag is a kit decision (a judgeJump
  trigger at the data's frame, or a note saying why the cast's start is right), measured. Its measured half is an
  accuracy agent's work.
- **Needs:** packages/cli/src/commands/kit-census.ts, packages/data/src/kits.ts,
  packages/data/kits/operators/chr_0006_wolfgd.json
- **Weight:** 3
- **Why it helps:** the error is a skill's extra damage and its SP or energy taken or not, which weighs first; a census
  finds it without an in-game remark.
- **From:** docs/friction-done/2026-12-21-round-77-rossi-ambrage-crush.md point 2.

## 12. A trigger timed in kit frames meets the replay's pinned landings, and no doc or helper says so

- **What happened:** the first judgeJump re-judged Rossi's jump at kit frame 35 in the log replay too; in 0c14 at 187.95 s
  her logged Lift was pinned 3 frames before it, so the judgement read the Vulnerable stack from her own Lift, the error
  being fixed. Only tests/tail-cuts.test.ts caught it (a new TAILCUT). A guard now lets the cast's own judgement stand
  where a landing of the cast between the trigger and the jump has already landed: one fix cycle and a re-measure.
- **Cause:** the replay moves a cast's landings to their logged frames, while triggers with a `delay` fire at kit frames,
  so any trigger that reads state at a kit frame can see its own cast's later hits. The guard is written by hand in
  actions.ts's judgeJump case.
- **Suggestion:** hitlog.ts `castLandedWithin(st, cast, fromKitFrame, toKitFrame)`, with the frame map it needs;
  judgeJump calls it; a sentence in docs/design/timeline.md's trigger section: a delayed trigger that reads its own
  cast's effects uses it.
- **Needs:** packages/engine/src/timeline/hitlog.ts, packages/engine/src/timeline/actions.ts, docs/design/timeline.md
- **Weight:** 1
- **Why it helps:** the next kit-frame check (point 11's Wulfgard, if it needs one) reuses the rule.
- **From:** docs/friction-done/2026-12-21-round-77-rossi-ambrage-crush.md point 3.

## 13. operatorId refuses "Endministrator" even where the team holds only one of the two

- **What happened:** `operatorId(data, "Endministrator")` throws `names 2 operators` (the female and the male one), though
  the scenario's team holds one; scripts/probes/planning/press-value.ts wrote its own lookup (pressOf).
- **Suggestion:** an optional third argument, `among?: readonly string[]`: those ids searched first, every operator only
  when none of them matches. press-value.ts and scripts/scratch-template.ts's comment use it.
- **Needs:** packages/data/src/operatorIds.ts, scripts/probes/planning/press-value.ts, scripts/scratch-template.ts
- **Why it helps:** a team probe that takes the Endministrator by name needs no lookup of its own; an ambiguous name is
  still refused.
- **From:** docs/friction-done/2026-12-21-round-77-rossi-ambrage-crush.md point 4.

## 14. No view lists the replays one log's check runs, and why each runs

- **What happened:** where c77c's time went depended on how many times replayOnce runs and why: c77c 20 runs, 12 of them
  cutTails reruns; d572 40, 32; 6271 14, 8, and the reaction-level pass repeats the sequence. Resuming those reruns gave
  d572 ×0.84 (95ef379b). The numbers took a temporary counter in buffreplay.ts and a debug print in replayrun.ts,
  removed before each commit; `zmdlogs which` finds only the several-targets replay count of `hits --targets`.
- **Cause:** the run structure is spread over replayKitBuffs (main run, inferred-press rerun, cutTails' rounds, holds
  rerun, unlogged rounds, crit "always" run) and logBuffReplay's passes (reaction levels, ramp bounds), unrecorded.
- **Suggestion:** a ReplayProbe `runs` sink: replayOnce appends `{pass, why: main | inferred | cut k | holds | unlogged k
  | crit, steps, resumedFrom?, ms}` per call; `zmdlogs replay <fixture> --runs` prints them and the sums per reason.
- **Needs:** packages/logs/src/replayrun.ts (replayOnce, ReplayPass), packages/logs/src/buffreplay.ts (replayKitBuffs),
  packages/logs/src/logcheck.ts, packages/cli/src/commands/zmdlogs/replay.ts
- **Weight:** 2
- **Why it helps:** the next speed or replay-structure question is one command; the cost is a few counters, off unless
  the probe is set.
- **From:** docs/friction-done/2026-12-21-round-78-a-replay-speed.md point 2.

## 15. replayOnce's loop state lives in many closure locals

- **What happened:** resuming a replay (95ef379b) had to save and restore everything replayOnce's step loop mutates: `st`,
  the skipped, unlogged and pending arrays, `heldUntil`, the recorder's maps, Stagger windows and stops, the landing
  watch's state, spread over a function of several hundred lines and two factories (replayRecorder, landingWatch). A
  missed field would show only as a different replay record on some log, so identity on three logs after every edit (2 min,
  about ten times) was the only check.
- **Cause:** the loop's state was never one record.
- **Suggestion:** one `ReplayLoopState` interface; the recorder and the landing watch expose theirs as fields of it, so a
  snapshot is that record's copy; a test that a resumed run equals a fresh one by comparing records. A move: `node
  scripts/identity.ts --base HEAD`. With point 14, the same functions.
- **Needs:** packages/logs/src/replayrun.ts (replayOnce, landingWatch), packages/logs/src/replayrecord.ts (replayRecorder)
- **Weight:** 2
- **Why it helps:** a new mutable local in the loop can't silently break resuming.
- **From:** docs/friction-done/2026-12-21-round-78-a-replay-speed.md point 3.

## 16. `zmdlogs list --costs` falls back to main's answers, not to the nearest measured ancestor

- **What happened:** a measure was queued at 9b5bc43e and two small commits landed while it waited; `zmdlogs list --costs`
  then printed every log "measured at main", though 9b5bc43e's answers were kept. The head's replay seconds took a second
  full measure (about 33 min of workers).
- **Cause:** measuredrecords.ts's kept-costs lookup tries this tree's code, HEAD's, then main's; other views walk back
  with answercache.ts nearestKeptCommit.
- **Suggestion:** go through nearestKeptCommit before main, naming the commit read ("measured at 9b5bc43e, 2 commits
  back"); the usage line of list.ts says so.
- **Needs:** packages/logs/src/measuredrecords.ts, packages/cli/src/commands/zmdlogs/list.ts
- **Why it helps:** a speed agent sees its replay seconds without measuring again for every small commit.
- **From:** docs/friction-done/2026-12-21-round-78-a-replay-speed.md point 4.

## 17. Nothing counts how often a hot function's arguments repeat, which every cache decision needs

- **What happened:** whether to cache situationAt, buffPartsOf and buffModifiers depended on how many calls repeat an
  earlier call's key (c77c: 390,664 situationAt calls, 184,868 repeats; one rules seed 9,590 and 3,272). Counters were
  written into the engine as a temporary edits file three times, once a cache. One cache built without the count (a
  WeakMap per buffs list) cost a third of what it saved.
- **Cause:** profile.ts gives time. Round 84's repeat-bound.ts `--count` gives a function's calls, not how often their
  arguments repeat.
- **Suggestion:** scripts/probes/speed/repeats.ts `--fn <file>:<function> [--key <argument indexes>] -- <efsim args>`:
  calls, distinct keys, repeats of the last key (a last-answer cache's hit rate) and of any earlier one (a map's). On
  scripts/probes/speed/hook.ts now: countCalls already takes an `onCall(name, args)`. Its line in
  scripts/probes/README.md.
- **Needs:** scripts/probes/speed/repeats.ts (new), scripts/probes/README.md
- **Weight:** 1
- **Why it helps:** a cache is a measured decision before its code is written.
- **From:** docs/friction-done/2026-12-21-round-78-c-per-landing-core.md point 3.

## 18. The cheapest answer to a speed question isn't written down

- **What happened:** three speed rounds paid for the same missing rules. Round 79 was a redesign round because round 78's
  hand-backs named the state's copies as "the wall" by counting keys (34–36 a step); measured, they were about 2% of a
  rule run. Round 81 A's `profile.ts --no-lock` run answered its stop rule in two minutes (the inclusive shares of every
  suspect summed under the 10% bar) and the brief's k× probe took 45 min to confirm it. Round 81 B waited 55 min in the
  lock's queue for a few minutes of CPU, 11 of them for a profile read only for shares.
- **Cause:** a speed brief asks for "a probe that counts, and a bound"; nothing says that a profile's inclusive share
  already bounds what removing a function's work saves, that a share needs no lock, or that a cost named as the next
  target needs a measured share.
- **Suggestion:** three lines in docs/design/tests.md's "Speed" bullets ("Measuring a change"; round 84 added the process
  measured and a ratio's noise there): a suspicion first quotes the profile's inclusive share (`node scripts/profile.ts
  --no-lock -- <command>`, then `--read <dir> --top 400`), and where that is under the bar the counts alone go in the
  doc; the k× bound (repeat-bound.ts) is for a share above it; the lock only for an absolute CPU claim (bench). And one in
  docs/friction/README.md's request: a speed hand-back's "what's left" quotes a measured share for each cost it names,
  never a count of keys or calls. Untested: whether an alternating bound holds up outside the lock with more runs a side;
  one paired check before it becomes the default.
- **Needs:** docs/design/tests.md, docs/friction/README.md
- **Weight:** 1
- **Why it helps:** a speed round's first answer takes minutes, and a redesign rests on a number.
- **From:** docs/friction-done/2026-12-21-round-79-state-sharing.md point 1;
  docs/friction-done/2026-12-21-round-81-a-buffs-per-hit.md point 1;
  docs/friction-done/2026-12-21-round-81-b-compiled-kits.md point 4.

## 19. "Hot-path shapes" quotes nanoseconds that depend on the benchmark's own site

- **What happened:** three versions of one object-spread microbenchmark disagreed (a sharp edge between 25 and 26 keys, 34
  keys at 55 ns, 21 keys at 210 ns): the site's history, how many hidden classes it had seen, decided. A false edge went
  into the design doc and out again; the doubling in place, in the real engine, was the only stable number.
- **Cause:** docs/design/rules.md "Hot-path shapes" lists ns figures from a round-57 microbenchmark without saying so.
- **Suggestion:** a line there: a shape's ns figure in a microbenchmark varies several-fold with the site's history, so it
  only ranks shapes; a construct's cost in the engine is measured in place, made k more times at its sites
  (scripts/probes/speed/spreads.ts `--double` for spreads, repeat-bound.ts for a function's calls, hook.ts for another
  construct). With the round-83-allocations report's point 4, which adds the closure paragraph to the same list.
- **Needs:** docs/design/rules.md
- **Why it helps:** it saves the hour spent on microbenchmarks, and keeps a wrong threshold out of the docs.
- **From:** docs/friction-done/2026-12-21-round-79-state-sharing.md point 4.

## 20. Two lines for the lead's briefs: a command's phases, an unmerged branch's files

- **What happened:** (a) round 81 C was asked to make gear-loop faster, and 46–54% of its CPU sat in the gear ascent
  (gearrules.ts gearOnRules, diagnose.ts's marginal values), files its brief didn't name: the list came from the
  suspicion's words. (b) Round 81 A's brief cited round 79's notes by a worktree path, gone once that branch merged; `git
  show <branch>:<path>` worked.
- **Suggestion:** two lines for CLAUDE.md, through docs/for-the-lead/: (a) beside "a speed brief's file list comes from a
  base profile": for a search command, the census first (`node scripts/probes/speed/search-census.ts --search both`, under
  the lock), the files of every phase above about 20% in the brief, "may touch with a note" where another agent holds them;
  (b) under "Worktrees and sub-agents": a brief cites an unmerged branch's file as `git show <branch>:<path>`, never a
  worktree path. (Point 10 (c) is a third.)
- **Needs:** docs/for-the-lead/ (CLAUDE.md)
- **Why it helps:** the agent that finds the largest share can act on it in the same round, and a citation outlives the
  merge.
- **From:** docs/friction-done/2026-12-21-round-81-c-search-speed.md point 3;
  docs/friction-done/2026-12-21-round-81-a-buffs-per-hit.md point 4.

## Parked

A new report that hits one brings it back with its full text from there.

Point 2 of docs/friction-done/2026-12-02-backlog-after-round-30.md (full text there under the same number), carried twice without a new report:

- 2. New globs for a version a checkout already holds.

Point 3 of docs/friction-done/2026-12-02-backlog-after-round-29.md (full text there under the same number), carried twice without a new report:

- 3. A logged buff's carrier isn't kept at import.

Point 3 of docs/friction-done/2026-12-01-backlog-after-round-28.md (full text there under the same number), carried twice without a new report:

- 3. The profile list reader is unchecked against a real list.

Points 2, 3, 4, 5, 6, 7 of docs/friction-done/2026-12-01-backlog-after-round-27.md (full text there under the same number), carried twice without a new report:

- 2. The replay has no run object: every entry point takes the data and the fixture apart.
- 3. What the log check reads of the BuffData files isn't in GameData.
- 4. A logged hit's landing is decided in three places.
- 5. A kept previous cast's hits past its own jumps land silently.
- 6. A skill's default SP on its first hit, on exclusive paths.
- 7. A replay-side rule has no narrow measure.

Points 2, 3, 4, 5, 6 of docs/friction-done/2026-12-01-backlog-after-round-26.md (full text there under the same number), carried twice without a new report:

- 2. A LOST line doesn't say whether any trigger hears it.
- 3. The status pairing is a closure of replayKitBuffs.
- 4. A skill's cooldown for a build needs a TimelineContext.
- 5. A backlog's quoted counts go stale.
- 6. The replay's own landings aren't cached.

Points 2, 3 of docs/friction-done/2026-11-28-backlog-after-round-25.md (full text there under the same number), carried twice without a new report:

- 2. placeWith's per-hit stages as functions.
- 3. openCombo's outcomes as the engine's record.

Point 1 of docs/friction-done/2026-11-28-backlog-after-round-23.md (full text there under the same number), carried twice without a new report:

- 1. A hold that isn't a cast's stop: the views' one list.

Round 8's layers point (docs/friction-done/2026-11-23-backlog-after-round-8.md point 1), its other parts after round 21's
`hits --layers` (full text in docs/friction-done/2026-11-27-backlog-after-round-20.md point 3):

- 1 (the rest). `logReading` as an object (value, zones, modifiers, the kit buffs dropped) and `zmdlogs consumed` per
  consuming cast.

Point 1 of docs/friction-done/2026-11-27-backlog-after-round-18.md (full text there under the same number), carried twice without a new report:

- 1. A layered buff's layers have no clock view.

Round 12's backlog point 5 (holds per stretch) moved to the accuracy list below: it moves verdicts.

Round 11's points 1, 2 and 4 (full text in docs/friction-done/2026-11-24-backlog-after-round-11.md under the same
number), each carried twice without a new report:

- 1. A slow-down's identity through the stop lists and the replay's record (carry SkillDilation `n` into TimeStop,
  TimelineState.slowdowns and AppliedStop; pair by it in stopsAgainstList).
- 2. A logged hit placed in the wrong slot is invisible in the totals' parts (TotalPart's cast, a `slot?` flag, a parts
  export).
- 4. `zmdlogs explain`: each off hit's first explanation from the counterfactuals, and the per-class shares for the
  hold-outs in measure.

Round 9's points (full text in docs/friction-done/2026-11-23-backlog-after-round-9.md under the same number):

- 2. A kit value written as "the data's length minus what the engine holds" (an extendBuff `pauseFrames` form:
  engine timing, smoke, team-ab).
- 3. No test that a hit's replay-only and log-only twins don't come back (a count of the `twin like` / `twin other`
  contexts in snapshotEntry's `oneSided`, in the pending suite; its bound is an accuracy agent's).

Round 7's points (full text in docs/friction-done/2026-11-23-backlog-after-round-7.md under the same number):

- 2. `zmdlogs clock`'s remainders: `--on/--off` cast brackets, `--all` in place of scripts/probes/buff-clock/lanes.ts,
  the owner's trigger hit after the end with its origin.
- 5. Probes have no "still runs" check (none rotted; round 13 ran tick-chains.ts and tickstag.ts on the shared
  Stagger-span helper).
- 7 (the rest). `zmdlogs statuses <fixture>`: the replay's status events with the logged status hits interleaved.

Round 6's points 1–10 and 12 (full text in docs/friction-done/2026-11-23-backlog-after-round-6.md under the same
number):

- 1. groups: off under both readings or only under the replay's (split by logError, FORCED casts as a cause).
- 2. No interval selectors in census (`stagger:`, `control:<op>`, `--inside`).
- 3. A ticking buff's ticks and holds: logged against replayed (`zmdlogs ticks`, `--trace-buff` nextTick).
- 4. A cast's two variants both landing raises no flag (CastFlag "both-variants").
- 5. One skill's hits across logs with their zones (`hits --operator --event --zones`).
- 6. `differences` blames the applying hit for a buff it creates ("created by this hit").
- 7. A no-landing reason that hides an unlogged crit.
- 8. Open rule questions go stale as the engine moves (`examples/<team>.questions.json`).
- 9. Who inflicts what, as a team table (`kit-census --team`).
- 10. A buff's holds past its modelled end need a kit edit (`--buff-duration`; `measure --patch` covers measuring).
- 12. `zmdlogs instances` and the replay's casts disagree silently (`instances --replay`).

Round 5's points (full text in docs/friction-done/2026-11-22-backlog-after-round-5.md under the same number):

- 1. Game-data file reads scattered; table files keyed by size and time (one dataFiles.ts module, exact cache key).
- 2. Status-event landings record no `facts` (`statusFacts` on LandedHit).
- 4. Test files carry copies of the same helpers (move onto tests/helpers/, drop @efsim/cli's re-export).
- 5. SP kept path-independent by a snap (an SP anchor, only when a shortcut needs it).
- 6. Fixed-length search times not documented (a table in docs/design/search.md).
- 7. Prose citations of doc sections and source paths not checked (extend scripts/check-links.ts).
- 9. Status log keys only in a doc table (`STATUS_LOG_KEYS`; a lane's `since` semantics).
- 10. The importer has no test of its own (on tests/helpers/zmdlogs.ts `syntheticDetail`).
- 11. No shared measure of teammates' attack share (`zmdlogs pace`).
- 13. The cast table's gaps and units (`SkillInstance` world gaps and cooldowns, branded ms / frames).
- 14. The weapon breakthrough table isn't loaded (needs the lead: tables.json, fetch-data in the main checkout).
- 15. A generic "in her ultimate" rules cue (`{ "inUltimate": op }`; team-ab).
- 16. Kit tests pin absolute expiries (`expectLasts`).
- 17. Loop tests depend on engine readings they don't test (pin `options.assume`).
- 18. Test texts in step with the kits (a kit-census warning).
- 19. Kit notes may rest on disabled actions (`efsim gamedata dilations` lists the switched-off dilations).
- 20. Who wears what; an operator's event keys (`zmdlogs list --weapon/--gear`, `census --by-key`).
- 21. `--assumptions` doesn't run the engine's readings (cli/assume.ts `alternatives()`).

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): measure's summary was to count the moved hold-outs'
  replayed casts by cast kind and shift bucket (and the breaks or stops near them), paired by a hash of operator and
  skill, for a placement rule that moved one hold-out by −6 plain with no decision kind's count moved. Round 20 built
  it and the lead had it removed: the standing rule for hold-outs is aggregates only, no per-mechanism-class split and
  no stable per-hold-out labels; counts of moved casts by kind and shift are a mechanism-class split of the
  hold-outs' change and point a blind agent at which kind of rule to tune against the hold-outs, hashed names or not
  (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is traced on development
  logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates as the check.

## Needs an accuracy or search task (not friction work)

- **Hidden holds per stretch, and conflicts ranked by evidence** (round 12's backlog point 5, carried there from the
  remaining-leads report): holds.ts placeHolds solves one least-total problem over the whole fight, so a local change
  (489c's Gilberta ultimate 1.9 s earlier) moved units 25 s away and lost 103 plain hits. Place holds per stretch
  between moments every clock agrees on (a long Stagger, an away stretch), and rank a conflict by the bound's evidence
  (a listed status's end against a ramp reading's) rather than its ask. Round 13's `zmdlogs holds --dropped --all`
  gives the systematic conflicts first: tick bounds inside the log's Stagger with a combo's stop inside are dropped
  47 times in 9 logs against 35 kept (the enemy-clock round's combo lateness), tick bounds across an ultimate in a
  Stagger 17 dropped, none kept. Moves verdicts: measure.
- **One model of a fight's lives** (docs/friction-done/2026-11-26-away-and-presses.md point 1): the totals' kill
  (enginecheck.ts lastLifeKilled, fightTotals) and the replay's enemy HP (replayrun.ts loggedEnemyHp) each find the
  lives' ends at the away stretches with their own rule, and the two rules differ: lastLifeKilled takes a stretch whose
  damage so far is a whole number of Max HPs to 10% over, loggedEnemyHp one within −0.1% to the fight's excess +0.5%
  over j × Max HP, and only for fights of at least two lives with an excess under 10%. One `fightLives(data, fx)` (each
  life's from, to, HP, killed, what ends it) that both read, and onesided.ts's `away` flag, has to pick one rule:
  it moves verdicts (measure, snapshots:update), so it isn't a move. Test per fixture shape: Si's two lives, a tower's
  ×7.6, a capped kill, 4a64's uncapped one.
- **Combos hold every clock more than their stops** (the enemy-clock round; engine assumption `stagger-holds`,
  registered, off): `zmdlogs clocks --all --by operator` (round 13) gives the lateness per clock kind and combo
  operator in one run: Σ residual ≈ 0.23 × held for tick chains across combos, 0.40 for casts, 0.33 for bursts
  (bursts from the nearest candidate cause then; since round 14 from the replay's recorded infliction: rerun before
  citing); ultimates on time (−0.00). The curve is a reading (`combo-curve`, 2026-11-26). The combo
  hold and replay round placed the operators' excess in the stop's first half and measured a uniform extra hold on
  the operators (`combo-operator-hold`, worse): docs/open-problems.md "The enemy's clock".
- **The placement isn't a fixed point for 21 casts** (round 12's settleCheck, `efsim zmdlogs placement --all`): the
  holds-and-placement round measured a third pass and dropped it (docs/tried/); the 14 overlapping ultimate pairs
  left are pinned in tests/logcasts-stops.test.ts.
- **An "enemy HP unknown" hit's other reading** (round 11's backlog point 7, its second half): round 12 labels such
  hits (buffreplay.ts unknownFacts; `check`, `differences`, `hits --json`); trying the below-half reading as an
  alternative moves verdicts (assumed matches). No development log has the label under the default reading.
- **Engine readings by cooldown mechanism** (round 11's backlog point 12, its second half): KitTrigger.cooldownFrom
  says each trigger's mechanism since round 12; `trigger-cooldowns` could select by it (a reading per mechanism class
  in place of every trigger at once). Moves fights: measure, team-ab.
- **The build-offset screen's open lead** (round 9, `efsim zmdlogs offsets --all`; since round 27 the fixture's
  `openOffsets`, no longer packages/logs/src/buildoffsets.ts OFFSETS_EXPLAINED): Snowshine in 04d4, ×0.962 on 77% of
  her 193 counted hits; `zmdlogs fit-build 04d4 --operator chr_0014_aurora`'s best needs two inputs (weapon level 51
  and a food, 91 of 207 fit): undecided. A fitted override moves the verdicts: measure, snapshots:update; drop the
  fixture's openOffsets entry with it (so the 1.7 refresh's ten in 8bca, c627, 94e2, 1b17, 2495, 9d9b:
  docs/open-problems.md "The 1.7 log refresh"). Round 16: `fit-build
  --pairs` counts the wider space's singles and pairs by ATK, so Snowshine's is "no single, 26 pairs": undecidable by
  the logs. Purrchena's in 99fb (level 1 in the export, ×2.47) was closed by the Purrchena round, 2026-12-01
  (`fit-build --levels`, the fixture's buildOverrides: level 90 and P5); round 26's import note and `zmdlogs screen`
  check flag such a roster entry (zmdlogs.ts rosterOddities).
- **The log tools' stop lists from the timeline's applied slow-downs** (docs/friction-done/2026-11-23-remaining-leads.md
  point 3): BuffReplay.appliedStops has them; replayedCastStops could read the first run's, so a cast cut early or a
  kit trigger's jump shows. `zmdlogs stops --all --differ` gives what is left in a few minutes. Moves the placement:
  measure.
- **Ramp readings anchored on the application's logged ms** (docs/friction-done/2026-11-23-ramp-slowdowns.md point 2):
  where the applying hit landed before a stop and was logged at its end (a7a7 3.86 s, 489c 49.31 s) every reading of
  the instance looks over-held. Pair bounds between consecutive readings of one instance (scripts/probes/corrosion/
  ramp-pairs.ts) and a softer application bound. Moves the placement: measure, the negative control.
- **`launch` delays the next cast, `beside` casts included** (docs/friction-done/2026-11-22-liino-beats.md point 4):
  exempting `beside` casts from timing.ts `ownHitsLanded` changes engine timing; smoke and team-ab.
- **Which skill a logged press is** (docs/friction-done/2026-11-22-yinglung-edge.md point 4): mark a press and a nearby
  placed variant as alternatives of one slot in withLoggedCasts and let makeCast drop the one the state rules out
  (db87's double Twilight battle skill; 04d4's Purrchena counter must stay); measure moves. The replay's SKIP lines
  (round 12) say why each press it didn't make was skipped.
- **A cheaper guided rule search** (docs/friction-done/2026-11-22-rule-objective.md point 3): a screening stage on
  shorter fights or a control variate, and resumable guided searches.
  Closed in part by round 81 C, 3f8b1d43: every candidate is screened on 3 seeds first and only those not below the
  bar play on (guided.ts, docs/design/rules.md "The search's staged seeds"); left: a fork of the current list's run at
  a candidate's first differing press (about a fifth of the search's CPU), and resumable searches.
- **Zhuang Fangyi's two extra Sunderblades in 4d60** (physical-statuses report point 3): not Empyrean's free-path or
  Electrification branches (round 10). Still open; the replay's NOLAND lines (round 12) give each Sunderblade landing
  that didn't land its kit hit's `if`.
- **Arcane's bursts** (kit-buff leads): `zmdlogs bursts --all --operator Arcane` (round 11) lists each logged burst
  against the replay's with each side's likely cause and the stops between: the first table for test 33's element and
  the burst's clock across her own ultimate's stop.
- **A reaction's level tried every way where the log decided it** (assumptions.ts ASSUMPTION_FACTS `stacks`, round
  15): logBuffReplay replays again with the levels the log shows (loggedReactionLevels), yet readingBasis still tries
  every other level 1–4 of a non-burst reaction, labelled "the replay's arts state isn't checked against the log's
  reactions yet". Offering them only where the log's level is unknown turns some assumed matches into mismatches:
  measure.
- **The log-listing fallback's readings try both crits whatever the replay read** (ASSUMPTION_FACTS `crit`;
  tests/assumption-facts.test.ts exempts the fallback class): logcheck.ts candidates enumerates crit and no crit with
  a "crit" assumption even where the replay read the crit (0c14 165.49 s and 199.14 s, a9d7 101.27 s). A fallback
  stays one either way; the verdict's reading and its labels would follow the replay. Small: measure for the readings.
- **The enemy's side of a value or condition from the replay** (ASSUMPTION_FACTS `situational`, `value`): the replay
  has its inflictions and Vulnerable at each landing, but the check takes the enemy's side as unknown ("its
  inflictions aren't checked against the log's reactions") and tries both ways; a check of the replay's inflictions
  against the log's reactions first, then the replay's side as the primary reading's. Moves verdicts: measure.
- **A batch's Lift before the ultimate the bars put first** (round 16's BATCH line, c4f3 7.05 s): the replay lands
  Estella's first Lift (bar 234 → 224, logged 4,353, the replay's 2,044) right after her combo, before her ultimate
  (254 → 234), which the bars put first; pinned landings follow the bars (schedule.ts dueBefore), a status event's
  landing doesn't. Whether her ultimate's buffs are on that Lift's damage (×2.1) is the question; moves verdicts:
  measure. With Estella's weapon ATK at 7.05 s (open-problems), one batch.
- **The replay's Stagger window starts recorded, not derived** (round 16's backlog point 1, parked, brought back by
  docs/friction-done/2026-11-27-break-hold.md point 3): replayrecord.ts derives a window's start as its end less the
  Stagger's length, which a stop at the break moves: with `break-hold` the replay's windows started 15–17 frames after
  every break, and the hidden holds' still spans let holds rise in those frames (the break-hold round dropped its fix
  on the hold-outs). A `since` frame on TimelineState.stagger, set where resources.ts dealPoise breaks the bar and
  where holdStagger starts one, read by replayrecord.ts in place of the derivation. A record for the engine
  (team-ab), but the still spans, the windows' edges (kitBuffNearChange) and the holds read the windows: measure,
  snapshots:update.
- **A shielded target's landing** (docs/friction-done/2026-11-27-several-targets.md point 3): in 6339's kill gaps the
  next slug takes Camille's Vesperwings as the log lists, but no infliction (her weapon's Heat DMG the replay applies):
  a shielded slug takes 0 damage and no status while kit buffs on hit still apply. TimelineScenario.enemyAway is all
  or nothing; a `shielded` span kind (landings at 0 damage, no infliction or status, on-hit kit buffs applied), read
  only by the replay. Measured as `targets-gaps-away`: one plain and 2.3 points of 6339's total either way; Hard 33
  only so far. Moves verdicts: measure, snapshots:update.
- **Casts made before their cooldown** (round 24's COOLDOWN lines, replayrun.ts cooldownEarly; `zmdlogs decisions
  --all` at 0a1efea): 26 in 17 development logs, 23 combos and 3 ultimates (3f78 19.30 s Arcane 0.83 s, 4d60 97.00 s
  Arcane 1.13 s, fc63 99.03 s Typhoeus 0.27 s among them; the combo-openers probe counted 22 combos, 10 a second
  placement 0.3–7 s after the first). docs/open-problems.md "Combo windows" has what is ruled out (a kit, gear or stage
  reduction for 3f78) and still possible (a team-wide recovery, Si's Proxy's Patronage on another slot, the game's
  cooldowns shorter than the tables). The double placements are placement leads, the short gaps a cooldown question:
  `zmdlogs replay <fixture> --windows <operator>` per case. Moves verdicts where a fix moves a cast: measure.
  tests/combo-windows.test.ts pins 3f78 19.30 s as a live lead: a fix there updates it.
  Partly closed by worktree-agent-a1c18fee3ac2f8317: the 4 that were one combo placed twice (logcasts.ts placeWith
  `cooling`); the rest grouped in docs/open-problems.md "Casts made before their cooldown". `zmdlogs cooldowns --all
  --within 2` (round 25) lists every pair with its slack, the cooldown set and the stops between.
- **A trigger group's tick joined to the tick before** (docs/friction-done/2026-11-28-trigger-offsets.md point 3):
  Rossi's bleed ticks +2 to +4 frames came from placed trigger "casts" spanning two ticks (PlacedHit.joined `span`,
  0.91 s apart); the tick holds read only each cast's start, so the joined tick had no logged start (the trigger-offsets
  round's loggedJoinedTicks caps it at the log's flush grain). placeWith never joining a landing of a `trigger:` group
  on a buffTick to a cast whose slots it used up (each tick its own cast) moves the placement: measure, `cli-ab
  --placement`.
- **`chance` triggers read from the log** (docs/friction-done/2026-12-01-purrchena.md point 1 (c)): the Purrchena
  round reads a `choose` action's outcome from the log (packages/logs/src/choices.ts, TimelineScenario.loggedChoices);
  a trigger's `chance` (actions.ts runTriggers, the other draw on the stream: Antal's, Deepfin's, Bounda's kits) still
  rolls on seed 1. Round 26's ROLL lines (`zmdlogs decisions --kind ROLL`) list the undecided draws per log, and
  measure names the moved logs whose rolls a change re-dealt. Reading a chance's outcome from its effect in the log
  (a listed buff, a landing only that outcome makes) moves verdicts: measure.
- **missedCasts' trials over every step** (docs/friction-done/2026-12-01-typhoeus-hover-pause.md point 3): a missed
  shot's trial (replayrun.ts missedCasts) makes only the cast steps between the operator's previous cast and the need,
  so a hidden hold, a break hold, a whole-game pause, a Stagger step or a battle event in that span doesn't hold its
  state (round 28 wrote it into the function's comment). One step function shared with replayOnce's loop and the
  trial run over `r.steps.slice(i + 1, j)` moves the missed shots where such a step lies between: measure.
- **Readings one log reads better under** (round 33's first `measure --logs 6339 --variants-read-by 6339` run, at
  98e8b60): `break-hold=12f`, `break-hold=none` and `totals-crits=expected` read 6339 better, `battle-sub-skills=main-only`
  worse. One log's verdicts, not a reading's case: a `--variants-read-by` run over every development log (or
  the several-targets three) says whether any default's evidence went stale (docs/design/assumptions.md's
  checklist). Moves verdicts if a default changes: measure, snapshots:update.

- **Fight-opening `damage` measured** (round 36, 436a8c8): replay assumption fight-opening's new reading `damage`
  (`absent`'s totals with `there`'s replay: the opening's landings left out of the totals by their damage alone, what
  they set off kept) is neither the default nor measured; 9d9b under it leaves 12 landings, 9,297, out. A measure
  over every development log (`--variant fight-opening=damage`) says whether it should become the default. Moves
  verdicts if it does: measure, snapshots:update.
- **The combo-operator-hold readings measured again, now that the placement reads them** (round 36, 0a50c44: clock.ts
  operatorHeldStops gives logcasts.ts placeWith other operators' combo slow-downs as they hold an operator, so a hold
  reading's variant moves the placement's casts too; db87's Laevatain press, logged at 40.78 s, lands at 41.04 s
  under `none`, 40.90 s under `4f` and `plateau-0.7`, 40.78 s under `flat`). The readings' measures in
  docs/design/assumptions.md predate it: `measure --variants-read-by` over the logs with a combo, or a `--variant` per
  reading. Moves verdicts if a default changes.
- **A "logged press" window rule** (round 36, 43569e2: logcasts.ts LoggedCast.pressedAt reaches castSkill as
  CastSkillOptions.pressedAt, read by nothing yet): a combo's window judged at the logged press instead of the placed
  start, docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff as a one-file variant (casting.ts). Moves
  verdicts if kept: measure, snapshots:update.
- **A twin's situation read wholly at its own target** (docs/friction-done/2026-12-04-round-41-several-targets.md
  point 2, the part round 42 held back): enginecheck.ts atTargetSituation (0280acc) applies a target's
  TargetSituation (damage.ts TARGET_SITUATION_KEYS: enemy, consumed, staggered, enemyHp) to a twin's landing, but
  keeps the situation's `enemy` the first target's; docs/tried/2026-12-04-target-situation-enemy.diff (039828c) sets
  it to the target's statuses too: no verdict moved on the six several-targets logs, hold-outs not measured. Stagger
  and the HP fraction are one per fight in the engine (replayrun.ts loggedEnemyHp), so f574's Chen at 22.03 s
  (×1.209, Shadowless's "below half HP" per target) still can't be read per target: loggedEnemyHp per target from
  the assignment's targets is the next step. Moves verdicts if kept: measure (`--several-targets`, then every log),
  snapshots:update.
- **The own-stop rule, one answer for the placement and the timeline** (docs/friction-done/2026-12-04-round-41-si-record.md
  point 3, the part round 42 held back): logcasts.ts heldStart walks a cast's start back through every stop, the
  timeline's clock.ts slowDown holds it only by its caster's own (ownStop); heldStart's optional `own` (7c7abd4)
  gives the timeline's answer, passed by no caller, and tests/placement-cases.test.ts "the own-stop rule" pins both
  (dbae's Liino stop 5.03 s against the replay's 5.70 s; the in-turn moves at e82d, fc63, 1d91). Pass `own` from
  castStart and inTurnStart and measure it, with docs/tried/2026-12-04-ultimate-event-press-over-hit.diff (round
  41's try: dbae −3.0% → +2.7% from the neighbour's walk) as the case to re-run; update the pinned test in the same
  branch. Moves verdicts: measure, snapshots:update.
- **A teammate's combo slow-down moves the other combos' ready frames** (round 46, agent B: 6a02): in 6a02 every
  teammate's combo slow-down moves the other operators' combo ready frames 0.1–0.3 s sooner (`zmdlogs cooldowns 6a02`,
  the COOLDOWN lines naming the step that set a ready frame, 66cab5a and ade9535). Whether the game's cooldowns run
  through another operator's combo stop this way or it is an engine artifact (clock.ts: which clocks a combo's
  slow-down holds; a cooldown counted on the world clock against the caster's) is undecided; `zmdlogs gates 6a02` and
  `cooldowns --all --within 2` first. An engine change moves fights: smoke, team-ab, measure.
- **Typhoeus's slot-named cast events read by slot in the replay's other readers** (round 48, agent B: the
  round-47-statuses-and-bias report point 1). Round 47's castassembly.ts `asKitEvent` reads an event that names its
  slot (Typhoeus's `normal_skill`) as that slot's pressable skill in withLoggedCasts and loggedCastFates, and round 48
  gave the readers one helper. Three readers still take an event by its exact id: choices.ts, logcasts.ts' join
  groups and channel end, and castassembly.ts' duplicate and flush checks. Reading the slot there moves Typhoeus's logs,
  so it is a measured round's job, not a tooling one: measure (`--with Typhoeus` first), snapshots:update.
- **A tail cut whose cast's own actions run on** (docs/friction-done/2026-12-06-round-53-laevatain.md point 1): in
  1a77 Laevatain's 60.46 s empowered battle skill's frame-104 hit found no enemy, but its use-up (FinishBuffAction
  at frame 104) ran: the 82.04 s Scorching Heart restart shows it. The replay's tail cut at the last logged tick
  (61.53 s) ends the cast's own actions with its landings (replayrun.ts tailCuts: ReplayCastOptions.endsAt, or the
  noEnemy variant), so the replay keeps 4 Melting Flame for 25 s and three hits at 82.9–86.0 s read 1/1.2 low
  (her −2.70% bias in 1a77). Suggested: a ReplayCastOptions `whiffFrom` frame (landings land nowhere, the cast's
  non-landing actions and the consumptions its kit ties to them happen), chosen by tailCuts where the log shows the
  cast went on, the noEnemy case first. It moves the replay: measure (`--with Laevatain` first), snapshots:update.
  Files: packages/logs/src/replayrun.ts, packages/engine/src/timeline/drivers.ts, advance.ts, model.ts,
  tests/decisions.test.ts.
  Closed in part by round 55, b7b3a4d0: ReplayCastOptions.whiffFrom is built and unread (replayrun.ts TAIL_WHIFF
  `none`): both rules that chose it by where the enemy was made the hold-outs worse
  (docs/tried/2026-12-06-tail-whiff-cast-bound.diff); left: a rule that reads the whiff from the log's evidence of the
  cast's own effect (docs/open-problems.md).
- **What a jump skips, one rule** (docs/friction-done/2026-12-06-round-53-laevatain.md point 3): schedule.ts
  jumpCast skips by `castBound`, drivers.ts replayCast's `contradicted` (JUMPDROP) by each landing's frame, so a
  Magma Fragment tick spawned at frame 4 and landing past frame 30 dropped Laevatain's 30 → 80 jump.
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff was held back for one hold-out (round 53). Suggested: a
  schedule.ts `skippedBy(jump, item)` both read, with a test on a launched hit, a detached item and a cast-bound
  hit; it moves the replay: measure, smoke, snapshots:update. Files: packages/engine/src/timeline/schedule.ts,
  drivers.ts, tests/decisions.test.ts.
  Closed in part by round 55, 9eb6dd1f: schedule.ts skippedBy is the one rule for jumpCast and replayCast's kept-jump
  check; JUMPDROP still judges by each landing's frame, measured with skippedBy twice and held back both times for one
  hold-out (docs/open-problems.md).
- **The landing phases that read only the first target** (docs/friction-done/2026-12-06-round-55-typhoeus-team.md
  point 4; round 56's agent B wrote the table in docs/design/timeline.md and a two-target test pinning it, 62ce821): in
  a several-targets fight, KitHit.if, a hit buff's `if`, the KitHit.sp and KitHit.energy values (the first target's
  consumption), Stagger and the triggers on the hit event read the first target only, where "each target" may be the
  game's. Each phase changed to each target moves verdicts on the several-targets logs: one measure per phase
  (`--several-targets` first), then snapshots:update.

## Outcome (round 110)

- 1 (Who made a modifier is only in its text, for statuses and Stagger): waits for stage 3 step 4, contribution on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 2 (A state doesn't record what the team regenerated or what each cast spent): waits for stage 3 step 4, contribution on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 3 (spGained's sources are strings, and a `kit:<id>` source doesn't say whose trigger it is): waits for stage 3 step 4, contribution on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 4 (Two engine doc comments mislead: `LandedHit.inputs` and the skill kinds): waits for stage 3 step 4, contribution on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 5 (examples/variants/ has no naming rule, no test over the folder and no doc): closed: tests/policy-checks.test.ts holds every variant's list
- 6 (One team per candidate takes a script: no slot option, scattered default builds, four without gear): in the roadmap: "Next steps", "Who in this slot?" as one command
- 7 (`efsim rules --seconds` is refused naming the wrong option): closed: `--duration` is in the usage; once (hit by one report, and a fix costs more)
- 8 (An enemy's attribute buffs the engine doesn't read are invisible): in the backlog (2026-12-24-backlog-after-round-110.md point 35, share 6)
- 9 (An unaided bound for one operator takes a hand-written engine patch and a locked copy): closed: once: hit by one report, and a fix costs more than it has cost, and three weighted
- 10 (A brief can state a model error that a passing test already rules out): in docs/open-problems.md: "Time gates", kit jumps judged at the cast's start
- 11 (No census of kit jumps whose condition the skill's own earlier hits can change): in docs/open-problems.md: "Time gates", kit jumps judged at the cast's start
- 12 (A trigger timed in kit frames meets the replay's pinned landings, and no doc or helper says so): closed: once: hit by one report, and a fix costs more than it has cost
- 13 (operatorId refuses "Endministrator" even where the team holds only one of the two): closed: once: hit by one report, and a fix costs more than it has cost
- 14 (No view lists the replays one log's check runs, and why each runs): closed: once: hit by one report, and a fix costs more than it has cost; no round has worked on the replay's speed since
- 15 (replayOnce's loop state lives in many closure locals): closed: once: hit by one report, and a fix costs more than it has cost; no round has worked on the replay's speed since
- 16 (`zmdlogs list --costs` falls back to main's answers, not to the nearest measured ancestor): closed: measuredrecords.ts still goes from HEAD to main; once, 33 min of workers
- 17 (Nothing counts how often a hot function's arguments repeat, which every cache decision needs): closed: old-engine speed; the core has lean-cost.ts and lean-instructions.ts
- 18 (The cheapest answer to a speed question isn't written down): closed: old-engine speed; the core has lean-cost.ts and lean-instructions.ts
- 19 ("Hot-path shapes" quotes nanoseconds that depend on the benchmark's own site): closed: old-engine speed; the core has lean-cost.ts and lean-instructions.ts
- 20 (Two lines for the lead's briefs: a command's phases, an unmerged branch's files): closed: search-census.ts is deleted (541ff34a); the other half once
