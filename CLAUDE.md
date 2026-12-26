# CLAUDE.md

Project overview and goals: [README.md](README.md).

## Branches

Until the first genuinely useful version exists:

- `main` is the working branch. Merge finished work into `main` and push it
  without asking or waiting for approval.
- Other branches are only for running several sub-agents in parallel on
  different parts of the system; merge them back into `main` when done.

After that milestone, a `dev` branch takes over the role `main` has now.

## Journal and roadmap

- At the start of a session read [docs/journal.md](docs/journal.md) (the
  last 10 entries; all of them: [docs/journal/](docs/journal/README.md)) and
  [docs/roadmap.md](docs/roadmap.md) (one screen; details in
  [docs/roadmap-details.md](docs/roadmap-details.md)).
- Keep [docs/open-problems.md](docs/open-problems.md) current: for each
  unexplained accuracy problem, what is ruled out and what is still possible.
  Diagnosis briefs ask for both. A buff the log stops listing is checked
  by damage (`zmdlogs kit-lanes --kit-buff owner:id`, `listing`, `clock
  --by-damage`) before a brief calls it absent in the game (round 33:
  Solemn Phalanx's INT buffs were an export gap). A fixed item shrinks to one line naming
  its journal entry; its open points move to the round's "Still possible".
  A model error whose cause and fix are known, found by a round that may
  not move what the fix moves, is an entry of its "Known model errors"
  section; a test pinning it cites the entry's bold words in a comment
  (cite-example: known model error "<name>"), which check-links.ts
  knownErrorCitations checks (round 72).
- Before a session ends (or after a significant milestone), add a short
  journal entry: goal, what was done, decisions and why, dead ends or
  problems. Each entry is its own file: `npm run journal:new -- "Title"`
  writes `docs/journal/YYYY-MM-DD-NN-slug.md` (first line
  `## YYYY-MM-DD: Title`; where a session's permission check refuses
  it, `node scripts/journal.ts new "Title" --print-path` prints that
  path and line, for the Write tool); write it, then `npm run journal` rebuilds
  docs/journal.md and the index (`npm run check` fails if they're stale).
  Never edit docs/journal.md by hand; `npm run journal` renumbers two
  entries of one day sharing a number (the merged-into side's keep theirs)
  and rewrites their citations; on a merge conflict in it or the
  index, run `npm run journal`. An entry written the old way (at the top of
  docs/journal.md): `npm run journal:adopt` (or `-- --from MERGE_HEAD`).
  Cite an entry by its file (`docs/journal/2026-11-16-03-….md`), never by a
  line of docs/journal.md.
- Update the roadmap's next steps: a line or two each, the open rest in
  roadmap-details.md. Only what is open stands in either: a finished step
  goes out (the journal has it), it isn't rewritten as "done".
- Keep [README.md](README.md) current for a passerby deciding "could this
  be useful for me?" (the owner, 2026-12-01): purpose, current state and
  capabilities, what it isn't for yet, concise. After a milestone (a merged
  round that moves the scoreboard, a new capability, a game version) update
  its Status and the Accuracy table (from docs/accuracy.md's groups). Its
  tables by operator and by stage are written by `npm run accuracy` and
  snapshots:update (scripts/readme-accuracy.ts), never by hand; where the
  error comes from is docs/accuracy-causes.json's words, for a player who
  never saw the code: a round that finds or fixes a cause changes its entry
  (with the link that backs it and the new `at`), and one whose run says
  "read these explanations again" does (round 120).

## Code layout

- `packages/engine`: `src/core.ts` (`@efsim/engine/core`: the kit model,
  damage, statuses and the timeline) and `src/planning/` (search,
  payoffs, the rule driver), which imports the core only through
  `../core.ts` (lint). `@efsim/engine` exports both. landing.ts's phases
  are functions of a `LandingScope` (docs/design/timeline.md); the log's
  away stretches and lives' ends are packages/logs logtimes.ts.
- `packages/data`: tables, the SkillData / BuffData compiler, kits; it
  imports only `@efsim/engine/core`.
- Game versions: `packages/data/versions.json` names the kept versions
  (pins, release windows, newest). A log replays with its version's data
  (`versionOf`: its battle's start), simulations with the newest. Every
  packages/logs function taking the data and a fixture starts with
  `fixtureData` (tests/fixture-data.test.ts: it reads source text, so
  `vitest related` misses it; run it after adding one; its scan,
  scripts/fixture-data-scan.ts, runs first in lint:changed for a changed
  packages/logs/src module, round 72; a view taking a
  list hands `data` on to a function that starts with fixtureData, or
  calls it per fixture; the registry is one module instance's: a job
  loading two trees passes each tree's own loadGameData(), its error
  says so; a view needing
  only the log's id takes `id: string`, one needing only names a
  `name(op)` function, eventsview.ts). Adding or retiring a version
  (the owner, 2026-11-30: few versions, the logs refreshed each patch):
  data/README.md "Game versions"; an update that keeps the client's
  version number is a new kept version `<patch>.<n>`, never a pin move
  (data/README.md "An update within a patch"; `node
  scripts/fetch-data.ts --dry-run --pins <rmx>,<555me>` counts what a
  move would touch; round 71).
- The engine's open readings: `packages/engine/src/assumptions.ts` (the
  simulation's) and `replay-assumptions.ts` (those only the log check
  reads), outside timeline/; each reading's evidence in
  docs/design/assumptions.md (no cache rebuild, no team-ab for its
  prose). Every reader takes the run's readings through `readingOf`
  (`@efsim/engine`), never a default of its own
  (tests/assumption-readers.test.ts), and checks a given `id=reading`
  with assumptions.ts `readingProblem`, never a check of its own (round
  70: five copies, a numeric reading reaching only some). A simulation reading the log
  check reads on its own path names those functions
  (EngineAssumption.checkReaders; `efsim assumptions --readers` lists
  every site); a reading only a simulation reads is `simulationOnly:
  true` (never with checkReaders): a log's whole check that reads one
  fails tests/assumption-readers.test.ts (round 56: combo-queue, e82d);
  a registry entry's metadata: `engineAssumption(id)`, never a reading;
  a timer reading takes `numeric: {unit, min, max, what}` (any
  `<n><unit>` in the range is a reading, `--assume teammate-pause=5.2s`,
  assumptions.ts isReading; its reader passes engineReading's reading to
  readingFrames; round 68), never a registry patch per grid point.
- `packages/logs` (`@efsim/logs`): log import and the log check.
- `packages/lean` (`@efsim/lean`): the lean core simulations are moving to
  (docs/design/lean-core.md: its principles bind every change, "Settled
  rules", what it refuses and "Kept values" are kept current there):
  the kit compiler and the comparison in TypeScript, the core in Rust
  (`core/`, built to WebAssembly by whoever loads it, src/build.ts; never
  committed). Every rule list plays on it (cli ruleruns.ts `CorePlayer`,
  packages/lean `RuleFight`; a search through `SearchRuns`), and what it
  can't play is refused before the first fight, in one line saying what to
  do instead (`CorePlayer.refuse`; docs/design/rules.md "What can't be
  played"; round 116); what a kept list misses is still
  the old engine's, and so is the log check (round 138:
  docs/design/lean-core-stage5.md); `efsim zmdlogs core <fixture>` plays
  a log on the core beside it and names the first hit and the first state
  the two part on; what the driver says to the core is what the log and
  the placement show, never the old engine's states, and has a log that
  loses something without it (tests/slow/watched-inputs.test.ts); a table of `diagnose` or of `rules --contribution`
  comes from what the core recorded (packages/lean diagnosis.ts,
  contribution.ts), its test on a fight small enough to count by hand
  (tests/lean-diagnosis.test.ts, tests/lean-contribution.test.ts);
  a search's new number gets
  its place in tests/rule-searches.test.ts, compared with the same lists and
  seeds played apart from it. `node
  scripts/lean.ts match|builds|random|census|models|same|speed|break|build|lint`
  (a change of the kit compiler that is to change nothing: `models --against
  <base> --lists 200`, every model, name and refusal the same text; round
  109; of the core or the player: `same --against <base>`, every landing and
  press; does a test hold this rule: `break`; round 114); `npm run lint`
  and lint:changed run rustfmt and clippy on it. A new feature: refused
  by name until the compiler (src/compiler/) and the core both know it,
  with a rule's test on a made-up kit (tests/lean-rules.test.ts) and the
  ceilings of tests/lean-principles.test.ts. What time alone changes for a
  cue or a button has its moment in noticing.rs `next_change`; the
  comparison and the made-up kits play on the build that checks it
  (`builtCore("checked")` at a test's top level). A speed claim:
  `node scripts/lean.ts speed --against <ref>` under the lock, a run and a
  landing (round 114). An engine rule changed while
  both live goes into both in the same round (tests/lean-comparison.test.ts
  fails otherwise).
- `packages/cli`: one module per command in `src/commands/<name>.ts`
  (usage lines, options, run), listed in `src/commands/index.ts`. A
  zmdlogs view's options are its module's own (Command.subcommands;
  another view's option is refused naming its owner); every zmdlogs
  view is a module of commands/zmdlogs/ (round 40; zmdlogs.ts keeps the
  dispatch, the shared options and the refusals): a new view is a
  module with its usage place (usageOf) and its name in REPLAYING /
  NOT_REPLAYING, and its import and SUBCOMMANDS line in file-name order
  in commands/zmdlogs/index.ts (tests/zmdlogs-move.test.ts); a view
  that only places casts sets `placement: true`
  and takes the readings its placement reads (PLACING: an `--assume`
  its run didn't read is refused); `node scripts/zmdlogs-move.ts
  --split-shared <view>` splits a branch two views share. The
  lead-files families are data in docs/lead-families.json (a new
  module falls into its directory's default family: `defaults`).
- `docs/design.md`: the principles and an index; each subsystem is in
  `docs/design/<topic>.md`. `node scripts/check-links.ts` (a test runs it)
  checks that relative doc links resolve (a "<file>.ts <identifier>"
  right after "e.g." or on a line holding `cite-example:` is an example,
  not a citation it checks; a docs/for-the-lead/ block's new text is
  checked as CLAUDE.md, round 64), and that a quoted item name
  docs/open-problems.md cites ("…" below, above, in "…") opens a
  heading or bold item there (check-links.ts danglingNames, round 64).
- A module split is a move: `node scripts/split-module.ts <file.ts> --to
  <new.ts>=<name>,… [--dry-run]` (<new.ts> relative to the source's
  folder, one written from the root read so and said, round 68; another folder's too,
  `../timeline/statekey.ts`, `--via <barrel.ts>`: the original and its
  folder's importers read the moved names through the barrel, planning's
  ../core.ts; round 58) (`--copy <name>,…`: a helper the moved
  code reads, copied instead of exported; a split whose files import
  each other is refused unless `--allow-cycle`; it adds the new files to their
  source's lead-files families; it and zmdlogs-move.ts refuse a tree
  whose files they rewrite differ from HEAD: commit the previous move
  first, `--dirty` to override; `--reexport` beside another agent's
  files: no importer changes, the original re-exports the moved names
  until the merge; it ends with the test files quoting the source's path
  and their command, test-inputs.ts pathPinningTests, and warns of a
  top-level await in a source a new file imports back: wrap the entry
  in an async main, round 72), then `npm run measure -- --base HEAD`
  (no log moves). A quicker first check of any behaviour-preserving move:
  `node scripts/identity.ts --base HEAD` (the compiled data and every
  log's replay record (its landings' other targets and the check's
  verdicts too, round 44) hashed at both, about 4 min, the hold-outs a count;
  a change the pending logs' check doesn't read (test-inputs.ts logReach)
  hashes the compiled data alone, no lock, or nothing ("same") where no
  data input changed either, round 64; `--full`: every log anyway; over
  every log under the default readings it hashes each log's snapshot
  entry too, and its "same" keeps a proof: snapshots:update at that tree
  copies the pending step's files of a kept run at the base's inputs
  (snapshots.ts provenPending; round 70);
  `--assume <id>=<r>`: both sides under a reading; `--kit-readings
  changed`: each changed kit's other readings on its logs; a differing
  data line names the sections and kits, "notes only" where only notes
  moved; its "the same" names the changed engine sources' related
  tests: run them, identity hashes no event shape).

## Correctness

The tool is only useful if its numbers are right. What they are for (the
owner, 2026-12-04): theoretical simulations of teams, to find good
rotations in the general case and to compare teams with each other, not
replicating every log to 100%. An error weighs by what it would do to a
simulation: a kit's values, buffs and statuses, its resources (SP,
energy, cooldowns, combo windows) and its casts' lengths first, and an
error one operator makes the same way across fights (a bias skews team
comparisons) before noise; a log-only reconstruction (placement, twins,
whiffs, a several-targets assignment, hidden holds, a stage's own rules)
only where it hides such a mechanism or blocks measuring one. Keep tests up to date and
passing with every change. Follow the architectural principles in
[docs/design.md](docs/design.md#architectural-principles); a log's
replay or simulation says what of the log it rejected, by default and
with its share of the damage (principle 7, the owner 2026-12-23:
packages/logs account.ts `buildAccount`, filled by accountfill.ts; a press
or hit without a reason prints as "unexplained", so a new way to drop one
gets its reason there; round 102). A verdict
exemption (an `UnquantifiedReason`) cites an example;
tests/exemption-examples.test.ts re-runs each example (a new reason
adds its own); a round that
touches it re-runs the example first (round 34: the killing-blow
exemption's 4e5e example had fit exactly for months). A fight-wide
modifier added in createContext goes into logcheck.ts checkLog's
readings for the listing too (round 36: `stageTeamModifiers`); measure
both. Anything derived from damage (a recorded burst, an HP threshold)
reads the log check's value of a landing (enginecheck.ts
landingCheckValue; tests/landing-value-readers.test.ts lists each
`.exact` reader), not `LandedHit.exact`, wherever the check adds
stageFactors or log-only buffs (round 38: 8915's bursts); a
simulation's own total is engine `landedTotal(hits)` / `totalAt(ctx,
state, frame)`, never a `.exact` sum of its own; a state's landings
(`TimelineState.hits`, a persistent append-only HitLog) are read through
hitlog.ts `landedHits(st)`, `hitCount`, `hitAt` or `hitsExact`, never
copied (tests/hit-log-readers.test.ts lists a log's direct uses; round
66). A simulation's crit mode is engine `simulationCritMode(data,
scenario)`: expected crits build no crit-triggered layer (MI Security's
ATK, Wolven Blood), so a scenario meaning the fight's expected value
plays rolled crits where the team has a crit trigger
(TimelineContext.mutedCritTriggers names the muted ones; round 66); a
rule list's fight as `efsim rules` plays it is engine `rulesScenario(data,
scenario)` (rulesFight and its crit mode; round 71). A replay-only hit is a whiff (the enemy moved, out of
reach) only by its own kit effects (a buff, Stagger, status, debuff or
SP it applies): absent from the log at its time → whiff, present →
landed (a model error), no effect of its own → undecided, never a
whiff; another hit's effects prove nothing (the owner, round 38);
`zmdlogs totals <fixture> --whiffs` (or `--all`) gives each replay-only
landing's own effects and the verdict (onesided.ts ownEffects), and the
same hit in the skill's other casts of the fight (OneSided.siblings,
`--json`'s `siblings`: "other casts: 3 of 5 land it" tells a miss of
this cast from a kit or path error). The
totals leave out a whiff's damage under totals-whiffs `left-out` (the
default; onesided.ts whiffsLeftOut keeps counted a twin, a trigger's, an
unlogged cast's, one a logged hit fits better than its match, one an
undecided roll made); a buff the fight never lists is untestable (an
export gap); a new suspect is a whiffsLeftOut rule decided on the
development logs, never a fight list; `zmdlogs totals --whiffs` marks
the left-out rows; tests/leave-out-examples.test.ts re-runs each
leave-out's cited example (round 49). startsNow answers only whether a
start is the state's own frame: it passes that frame as startFrom's
`limit`, and gatesFrom returns as soon as a gate moves the start past it
(round 55: most of a rule run had been those later gates' state
advances); a new gate that can move a start earlier than the frame it is
given goes before gatesFrom's first `limit` check. The rule driver
judges every press, the basic attack included, with startsNow on the
state it reads, and applies a press to that state (`stepping: "frames"`
is the reference that applies it to the last press's state; after
startsNow said yes the press goes through drivers.ts `applyNow`, without
earliestStart, the frame stepping keeping `apply`). The step the
basic-attack input casts is buttons.ts `attackInputSkill` (the
search's filler and the unaided check; the log replay's chain steps are
its `chainSteps`), never a nextBasics loop of its own (round 66). A
basic chain step's chain goes on through its action (ChainStep.until
its durationFrames: the logs' 448 next steps against 68 chain heads
past the window), but a chain head named there waits only for the
window's end (ChainStep.windowEnd: the reset the engine had before;
round 69). Which frame a running skill is on is asked of
timing.ts `skillFrameAt` / `comesTo` (the core's `Fight::skill_frame`),
never `frame - start`: a stop moves the start at once by all it takes
(round 134). A predicate decided
where its context never leaves the call goes through situation.ts
`decideAt` (a LazyContext: prototype getters, computed when read; never
spread or stored: a spread drops them; an object literal with getters
was slower than the eager one,
docs/tried/2026-12-07-situation-getter-literal.diff). events.ts
`onEventTypes` names the event types a trigger's `on` can match and
runTriggers walks only those: a new TriggerOn kind or eventMatches case
updates it (tests/trigger-index.test.ts). A finisher (skillSpecification 8)
is the controlled operator's: control evidence as a basic hit with
Stagger is (castassembly.ts controlSwaps;
scripts/probes/arcane/finisher-control.ts), and so is a cast that takes
control (KitSkill.takesControl: Yvonne's and Laevatain's ultimates),
from its start (round 69: abfd's Yvonne chain had been her teammate's
own attacks, which the unaided run never pressed). Which modifiers the
unaided simulation's hits lack against the check's, by key and kind:
`node scripts/probes/unaided/modifier-census.ts` (under the lock, `--rows
<an absolute path>`; `--from` re-prints, one operator's too: `--operator`,
round 84). A cast's no-jump path waits
for the buff its kit jump's `not buffActive` condition reads when the
operator's own trigger on her previous cast gives it with a delay
(logcasts.ts skipNeeds: Rossi's ring, round 49). A
missed-cast search for a spent stack (replayrun.ts spentNeed) runs only
after an enemy-away stretch, from the casts before its end: ungated it
cost 9c6e's replay ×4.6 (round 38). A pinned tail cut (replayCast
endsAt) drops the cast's detached landings a hold moved past it
(advance.ts, round 38: c83c); a test landing one assumes
`unlogged-tails: kept`. A cut tail can whiff instead of ending its cast
(ReplayCastOptions.whiffFrom: its landings find nothing, its use-ups
apply, the cast plays on); replayrun.ts TAIL_WHIFF `none` leaves it
unread: a whiff by where the enemy was worsened the hold-outs
(docs/tried/2026-12-06-tail-whiff-cast-bound.diff, round 55), so a new
whiff rule reads the log's evidence of the cast's own effect. What a
jump skips is schedule.ts `skippedBy` (jumpCast, and replayCast's check
of a jump inside a kept one) but each landing's own frame in drivers.ts
`replayCast`'s JUMPDROP rule; before changing JUMPDROP, read
docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff (rounds 53 and
55: held back, the hold-outs worse alone and with 1a77's whiffed tail).
The placement's heldStart/castStart walks back
through stops by their scales and reads neither combo-operator-hold nor
combo-curve: a hold reading's measure moves the replay, not the
placement. Before measuring a placement rule (logcasts.ts placeWith),
`node scripts/cli-ab.ts <base> --placement --summary` (a minute, no
lock; it ends with the test files naming the moved logs): each log and
operator it moves is a case of the rule or a false
positive (round 41: Laevatain's Magma Fragments joined as ticks); a skill kind
the rule isn't about only followed, and what a kit times from the moved
casts is checked with the `landings --firings` command it prints (round 147).
Before dropping a placement change, `node scripts/cli-ab.ts
<ref> --hits-zones <fixture>` on each worse log: a loss that reads well
only with the old misplaced stop names the next error (round 38: Si's
batched combo starts, the hold at her combo). A tie rule in schedule.ts
`dueBefore` ranks by operator, never by hit beside the operator id: a
per-hit rule isn't one order (round 39: 4bfc's Zhuang Fangyi reordered
through a third operator's hit). A join to a running cast is a joins.ts
`JOIN_RULES` entry (its place in the order is its negation of the rules
before it); a join-rule change runs `node scripts/cli-ab.ts <ref>
--placement --joins --summary` (each HIT's join rule and window, each
CAST's refusing rules, a By join count; round 44; round 42: a reorder
credited every combo join to the cooling rule, the plain summary
unchanged). A new placement record field (views.ts CastsRecord) is a
`CASTS_RECORD_ADDED` line; cli-ab compares only the fields both refs have.
heldStart walks back through every stop; the timeline's own-stop rule
(clock.ts slowDown `ownStop`) is heldStart's `own`, which no caller
passes (tests/placement-cases.test.ts "the own-stop rule" pins both). A
layered kit buff on one shared timer (KitBuff.sharedTimer: holds.ts
sharedTimerClock) is no clock layer by layer: the log check decides its
whole stack by its newest layer against the log's one run (holdinputs.ts
sharedTimerEnd, hidden-holds `log`; round 51: d4fb's Slashing Edge); its
episodes as hold bounds were dropped
(docs/tried/2026-12-06-shared-timer-bounds.diff). A hold bound inside
the log's Stagger with no conflicting bound in `zmdlogs holds --dropped`
was dropped by `stagger-holds`' flatness, not by another clock (round
51: 9847's ramp). In a fight read per target, a kill gap
a target of the assignment spans is kept (targets.ts
`gapsWithTargetsLeft`): the replay's shots there land and the totals
leave them out (round 39, 9c6e). A several-targets landing's stack
gains read the most any target consumed (landing.ts gainsOnOthers: each
target's projectile hit makes its own consumption check; round 55,
9c6e's 53.98 s Typhoeus press). Under enemy-away `absent` the totals
leave out a landing no logged hit stands for from KILL_EDGE_MS before
an away stretch's last logged hit (enginecheck.ts LEAVING_EDGE_MS,
round 53: 3aa6's ninth strike a frame before the Si boss's life-ending
hits); a wider edge is a whiff by position, the whiff rule's
(docs/tried/2026-12-06-leaving-edge-wide.diff). There a hit's per-target facts are
its own target's, statuses and consumption both (LandedHit.otherTargets,
enginecheck.ts atItsTarget); a loss there names the assignment's error
first (round 41: e2db's third target at 32.60 s). An operator's
consistent error on the hits it matches is its signed bias
(packages/logs bias.ts: counted ÷ logged − 1 per operator-fight, a crit
the log doesn't give, a capped kill, a several-targets twin and a match
assumed as another kit hit left out; a twin is TotalPart.twin, never
inferred from a key's targets, round 45): docs/accuracy.md's By operator
Bias columns (the describing key
`bias operator <id>`, never in a hold-out's entry), measure's "Operator
bias" lines (the hold-outs one aggregate) and `node
scripts/probes/bias/operator-bias.ts --fights [--operator <op>] [ids…]`
per skill kind and fight (`--from scratch/bias/rows.jsonl` re-prints
without replaying); a kit change for a bias names the kind it moves
(round 43: the burst-made weapon debuffs, Arcane's status kind). An
operator's Mismatch share ranks its kit only after `node
scripts/probes/kits/mismatch-causes.ts <op>` splits it (own buff, a
teammate's, listing layers, one fight; round 49: Avywenna's "own" runs
were Gilberta's field and Liino's listing); `--class mismatch,fallback`
reads the hits a counterfactual passed too, each cause with the counted
÷ logged of the hits it rescued, and the bias probe's kind lines give
the fallback share of their |counted − logged| (OperatorBias.fallback;
round 64: Camille's combo bias hid there). A fight's scoreboard
category (kit or stage) is packages/logs fightcategory.ts
`fightCategory`, from the fixture's stage and enemy only (a
high-difficulty stage, a stage rule compiled onto the enemy, a stage
rule or param no reader takes, a stage enemy), never from a hit, a
verdict or a debugging-made field (stageFactors); the describing
`category stage` key carries it, and docs/accuracy.md's "By fight
category" splits the hold-outs only with at least 8 fights a part
(accuracy.ts HOLDOUT_PART_MIN). A new EnemyData stage field joins
STAGE_RULE_FIELDS; a boss mechanic a development fixture's stageFactors
found joins SCRIPTED_ENEMIES (round 49).

Tests: `npm test` is the default suite; `npm run test:logs` (`tests/slow/`:
pending logs, negative control, single tests of tens of seconds) and
`npm run check` (both, plus types and lint) run before a merge. While
working, run only what a change touches: `npx vitest run tests/<file>.test.ts`
(one file; `-t "<name>"` for one test) or `npx vitest related --run
<changed source files>` (every test file that imports them; a change to a
view or report of packages/logs touches most of the suite that way, so
there first the test files naming the changed function, `rg -l '<name>'
tests`, and `related` once before premerge; a changed default reading,
an assumptions.ts `default`, moves view tests that read a fixture's
replay: `npx vitest related --run packages/engine/src/assumptions.ts`
before premerge, round 38's tests/world-clock.test.ts; `node
scripts/test-inputs.ts --fixtures <id…>`: the test files that replay
those development logs (a quoted id prefix, `devFixture("9c6e")`, the
full id); measure's moved-logs section prints the same for the logs a
run moved, a describing key counted; `node
scripts/test-inputs.ts --related <files>` is a narrower related (the
test files naming a changed declaration first, `--named` those alone
with their commands; `--covered` the test files that ran a changed
function, from `node scripts/test-coverage.ts record` (background mode,
the lock: every test file's functions, CPU ×1.40)), name by
name through the barrels, the source-scan tests (fixture-data,
assumption-readers, doc-links) by the trees they scan, and `--chain <test> <source>`: the import path that brings a source into a
test's closure, and --related's "reaches all" line names it for a
changed file every test reaches (round 66; round 68 cut the one every
test had, scripts/usage.ts: vitest.shared.ts imports
scripts/worktree-links.ts, not the setup-worktree.ts command); `--changed
<a> <b>` names the test files
premerge at b runs again after a pass at a (`--why`: each file's
reasons, test-inputs.ts keyReach; a key reads tests/snapshots as the
files its closure names, snapshotReads, the folder whole where a file
lists it or builds a path there, round 62): premerge runs only the
files whose inputs changed since one passed, `--no-reuse` all, and
snapshots:update puts back a kept run whose inputs match, and copies
the pending logs' and hold-outs' files from a kept run whose pending
logs' check reads the same inputs (a planning/, CLI, example or doc
change; premerge reuses those test files' passes at the same narrow key,
test-inputs.ts logCheckFileKeys), `--fresh` regenerates; `--log-reach
[--since <ref>]`: whether a change reaches the pending logs' check, and
by which files, a .ts file by its code without comments (test-inputs.ts
codeIds: a comment alone reaches nothing), and whether snapshots:update
finds a kept run of its inputs (it says why it runs that step); round
68), and `npm run
lint:changed` (ESLint on the files changed since `main` and the
project's typecheck, incremental; its
last line `EFSIM-DONE lint-changed pass|fail` after a `FAIL:` line per
failed step, which names the failing tests; the test files naming a
declaration a changed
script or package changed (test-inputs.ts namedTestsOf: by its code
uses, comments and prose left out; a name more than eight files use
without importing it, "too common", by its importers, `--related
--named` too; after them the test files naming an exported caller of a
changed function, one hop, callersOf, round 84) within 30 s of their
premerge times, a changed source's
own test file (tests/<base>.test.ts) beside that budget
(`--named-budget <s>`); its last lines: the commands still to run
(lint-changed.ts restLines); a test file that passed at
the same inputs, here or in premerge, isn't run again, nor by premerge
after a pass here (round 110); files that only timed out re-run alone
with a 300 s timeout, as in premerge; a failure a later commit mends:
`-- --expect "<words of its line>"`, never `--no-verify`, which hides
the next one too (round 110); a changed file whose code an
added file took runs the tests quoting its path, moveSources; a line at
its start when the branch, its uncommitted changes included, reaches the
pending logs' check (round 68; each tests/ or scripts/ file of it with
the import path from the pending test that holds it: a test-only flag
belongs in its test file, never in tests/snapshot.ts, round 72), the
source-scan registry's text match on each changed test
file, a note when the branch changes code and adds no journal entry,
`smoke --examples` for a changed kit file or a change to the engine's
timing rules (timeline/, assumptions.ts; round 70), the
source-scan tests by the folders they scan (registry-checks.ts
REGISTRY_CHECKS, or a `// scans: <tree>/` line among the test file's
header comments, registry-checks.ts headerScans, round 68: a new test
that scans a packages/ or scripts/ folder registers one way,
tests/test-inputs.test.ts fails otherwise; premerge's reuse reads both;
a file with a header is judged by it alone, and `// scans: none`
declares one that lists folders and reads no tree, round 70),
and the
assumption registries' tests when a registry changed
(tests/engine-assumptions.test.ts for a kit file,
docs/design/assumptions.md or a test file it cites), holdout-blindness
for a change to accuracy.ts, measure.ts or identity.ts,
landing-value-readers for an added `.exact` line, the WORKER_FILES check
for a change to a worker module (scripts/measure-worker.ts,
scripts/measure-jobs/), the fakeReplay tests
when BuffReplay or tests/helpers/replay.ts changed, and
a changed kit file's game buffs whose applying hits or triggers changed
(scripts/kit-appliers.ts: the log check reads a game buff's appliers, so
a log-only correction takes a kit buff of its own)).
A change to a timing rule, a kit or the lean core takes two runs, which
lint:changed names: once the behaviour is final and committed, before
the last measure, `node scripts/premerge.ts --only test,logs` (every
failure in one run, its passes premerge's; round 132; logs moved from their
snapshots are counted apart, and are no failure where a kept measure of the
commit has them moved too: a change that moves logs is measured first; round 147), and before the
first measure, table or search `npm run smoke`
(`npm run smoke -- --examples`: every example
played outside the lock, seconds, the tests reading a failing one;
`--examples --assume <id>=<r>`: each example's total under the readings
beside its default, and the readings' readers; 2 to
3 min: the tests that play whole fights; it prints the test files outside its
own that name what the change touched, and, from a kept measure of its
code (else of the nearest first-parent ancestor's within 30 commits, said
so) against the merge base (the answer cache, nothing replayed), the
logs the change moved with the tests replaying them, `--named` runs
both, and says
when a timeline/ or assumptions.ts change reaches the whole suite, at
queue time; it also runs the tests that
read a changed example by path, test-inputs.ts `--related`'s "by path"
group: tests/team-order); an example that stops
playing: `npm run -s efsim -- repair examples/<file> --write`, which keeps
the best run of the team's rule lists where that deals more
(`simulate` and `repair` read `<ref>:examples/<file>`, its builds at
that commit, under scratch/at-files/: an example's earlier version)
(`--against <ref>`: each moved step at its start at <ref> first,
through scripts/probes/timing/step-starts.ts and at-commit; `simulate`
and `repair` take `--assume`; an engine order rule that breaks an
example, a combo behind an older icon: `repair <file> --reorder` moves a
failing step before an earlier one or a later step before it, scored
from the shared prefix, where plain repair only delays or drops; `repair
<file> --priority [--write]` plays every comboPriority order) (after a
window or cooldown rule, first look for an earlier step that now starts
sooner: round 47's Perlica combo 25.2 s → 26 s kept the total, where
`repair` dropped nine steps; a changed engine reading's default moves
synthetic-kit and log tests smoke doesn't run: `npx vitest related
--run <the timeline file> packages/engine/src/assumptions.ts`, tests/slow
included, before premerge, round 47: six files); a fight
against one enemy for a stage or enemy test: `efsim examples --against
<enemy> [--count combo]`. A kit or
engine change's team numbers: `node scripts/team-ab.ts --base <ref>`
(`--variant <id>=<r>[,…]` instead: a reading's team numbers on one tree;
an example that stops playing is a row, not a failure) (two to four minutes of
one thread, so no lock: per list a row for each of the three players, how
many of 64 fights differ and the paired change ± se; several `--base`, and
`--list <scenario>:<rules>` or `all`: which commit moved a list; a `--base`
before round 123 is refused; `npm run measure -- --with-smoke --with-team-ab <ref>` runs smoke
and team-ab after the measure inside its one lock ticket at its pinned
code (`--with-team-ab-variant <id>=<r>`, repeatable: team-ab --variant
in the same ticket; `npm run smoke -- --at <ref>` alone; `--with-named-tests`:
the test files naming the logs the run moved and those naming what the
change changed, smoke --only-named --moved-from <its folder>, its
EFSIM-DONE line naming the failing files, round 62), and `with-lock --status`
names a ticket another of the worktree's makes redundant). Rules lists
against each other on one tree: `efsim rules <scenario> <a.rules.json>
<b.rules.json>…` (or a folder; `--priorities`: one list under each
combo priority order; `--variant <id>=<r>[,…]` and `--scenario-variant
<file>`, repeatable: every list under a reading or on a scenario, a
gear loadout, too, each case paired against the first; a kit's reading
always, the engine's only of the seven the lean core plays in any
(packages/lean checks.ts ANY_READING), another refused before the first
fight, by team-ab's `--variant` too: whoever reopens one
builds it in the core, round 116;
`--controlled-variant <op>` and `--build-variant <op>.<path>=<v>`: a
variant of both starts without a file, round 71; lists on different
teams: `efsim rules <scenario.json>:<rules.json>
<scenario.json>:<rules.json>…`, each on its own scenario and that from
zero, paired against the first case, round 84; "who in this slot?":
`efsim slot <scenario> <rules> --slot <op> [--with <op>]… [--player
casual]` (docs/design/rules.md "Who fits this slot": its usage says how
long it takes, no lock, taken up again where it was stopped; two searches
each, two more for whoever is within 10% of the operator as they are, round 133; the
owner's operators and builds in examples/roster.json, whose `confirmed` names the
weapons and gear the owner named: any other is ours, never "the owner's"; a changed build
changed there or in the file it names, then wherever tests/examples.test.ts
finds an older copy, its `OTHER_GEAR` the reasons for another; a gap under 5% for the casual player, 10% for any other, is "can't
tell", and so between two teams' searched lists: docs/design/rules.md "How much of it is luck"; round 141); many forms of a list: `efsim rules <scenario>
--forms <file>` (docs/design/rules.md "Many lists in one file": a line
a rule, a form another one with a rule changed; round 130); `--json`: the
per-seed rows, and with one list the report's RulesRecord, which
team-ab reads, its per-seed totals and `byKind`; `--by-kind`: damage by
operator and skill kind; every report prints the example checks'
verdict; seconds in one thread, so no lock): 32 common seeds from 1001 and both starts in
one batch, the paired change ± se against the first list by start and
on the objective; the fight a list plays is engine `rulesFight` (300 s,
no rotation), never an example's 60 s; a list's player is engine
planning/policyplayer.ts's PlayerProfile (PolicyOptions.player; `--player
tight|logs|casual|<profile.json>` on `rules`, `gear
--rules`, `diagnose` and `gear-loop`; `efsim player [<rules.json>…]` prints the profiles and a
list's rules by cue class): `tight`, no profile, the 0.3 s ± 50% every
cue alike, stays every command's default (the examples' and tests'
numbers), and a new delay rule is a profile class, never a
draw of its own (docs/design/rules.md "The player model", round 71); a
new play option (the options a rule run is played under) is a field of
packages/cli/src/diagnose.ts `PlayOptions` and a key of
`PLAY_OPTION_KEYS`, and every `playSettings` call takes
`playOptionsOf(o)` (tests/play-options.test.ts; round 72); a change to
the guided search is measured by whole searches at both commits' code, `node
scripts/probes/planning/guided-ab.ts --cases <names> --out <file>` here
and through at-commit at the base (finished, weakened and bare lists; both
final lists on 96 fresh seeds, each search's CPU; one search is mostly
chance, so 20 lists and more, or the same with other luck, `--luck 0,1,2`; round 141); `--guided` walks: after a round
that keeps nothing it plays every list a step away (`--rounds <n>`: the quick
search without it), and without a rules file it begins with the team's best
simple lists; several starts, a probe's too, go through cli searchstarts.ts,
never a loop of its own (docs/design/rules.md "Where a search begins"; round
133); in every round `--guided` also asks
the list's own fights with other decisions tried along them
(docs/design/rules.md "Rollouts from the list's own fight"; a
change to which decisions they try is measured with `node
scripts/probes/planning/rollout-draws.ts`, never by whole searches, which
chance decides); search
a list under the player who will play it (`--player casual`; round 85;
the player notices what there is to see, not rules, noticing.ts: a list
reworded is worth the same, which a change to the player model checks
with `node scripts/probes/player/wordings.ts`; round 93);
`efsim gear-loop <scenario> <rules.json>` plays gear and list in turn
under a profile (docs/design/gear.md "The gear loop"); `rules --format` (and the
searches' `--out`) writes a list in the examples' form (a guided run
ends with what `--out` carries against the input list, rule by rule, a
kept edit whose own rule `--out` left out as never fired named as a
deletion (round 61's Kay team rule 7), judges every edit and the end list by
one worth, its gain and 0.2% for each point of complexity it saves
(ruleedits.ts `COMPLEXITY_PRICE`, `--price`; a new keep goes by it, never by
the gain alone; round 123), ends with the list's plainer versions
(`--ladder`, `<out>.rung1` and on) and the one to play (ladder.ts
`PLAY_PRICE`, 0.4% a point; examples/variants/ keeps it under the plain name,
the one that asks more as `-stronger`), and writes `--out` only when the list
is worth it on 48 seeds from 2001 (`--verify-seeds`), else
`<out>.unconfirmed`, its rounds' lists in `<out>.partial`; round 62;
and only when it fails the example checks no more often than the input
list, a candidate or final list failing them more often tried with a
guard, policydiag.ts guardEdits, rounds 71 and 140; `--guided` with the
variant options scores a list on every variant's starts, and with
several lists has a quick search from each, pairs what they found on seeds
from 3001 (compareGuided), and goes on from the best one's (searchFromEach,
round 133);
`efsim search --assume <id>=<r>` searches a timeline under a reading). team-ab's default teams are every examples/ team
with a rules file (five: Estella, Ink Melt, Si-Mimino-Rossi-Endmin,
Typhoeus-Kay, Typhoeus-Perlica; a `--team` that leaves out one whose
kits changed says so; rules.ts `exampleTeams`, which
tests/policy-checks.test.ts and policy-stepping read too: a new team's
steps are docs/design/rules.md "Adding an example team", round 71). The
numbers of a page of docs/teams/ with a comment behind them are written by
`node scripts/team-pages.ts [<page>…]` (after `premerge --only test,logs`;
background mode, 3 to 12 min a page after a change of code, else only its
changed cases, one thread, no lock) from the page's cases in `<page>.forms`, never by hand;
`--check` (seconds, premerge prints it) says which pages a changed list,
build, kit, player or core left behind; after a round that changes one they
are filled once, at its merge, and whoever fills them reads again what the
fill prints: numbers, other lists, turned rows, lists to search again
(docs/design/rules.md "The team pages' numbers", which has a refresh's
order too; rounds 130 and 135). A list put into an example goes on with its page: a
.forms line whose rule number now means another rule is refused. A
background test run: add `--reporter=default
--reporter=./scripts/vitest-progress.ts` (a line per finished file, a FAIL
line's failed tests and first error lines, and `EFSIM-DONE vitest
pass|fail <passed>/<files>` at the end to wait on; a file whose only
failures are timeouts prints TIMEOUT, counted apart in the done line
with its re-run-alone command; that command, premerge's, smoke's and
lint:changed's re-runs take vitest-progress.ts RERUN_ARGS and RERUN_ENV,
a 300 s test and hook timeout and EFSIM_TEST_TIMEOUT=300000, and smoke
re-runs such a file once alone; a test's own timeout argument is
tests/helpers/timeout.ts `testTimeout(ms)`, which that variable lifts,
never a bare number: tests/test-timeout.test.ts, round 73); a plain
`npx vitest run` reads the tree as it goes: don't edit meanwhile, or run it
at a snapshot, `node scripts/verify-at.ts --snapshot --files <a,b>` (smoke
fixes its code at queue time too). A test file
that takes over ~40 s gets split, and the suites' whole time is reviewed
periodically (the owner, 2026-12-07: test time balloons unless it is
examined and optimized now and then): every fifth round or so, or when
premerge's median suite time has grown by a quarter since the last
review, one agent of a round measures where the suites' time goes and
cuts the shared costs, behaviour-preserving (its brief names the
replay's shared entry points, packages/logs logcheck.ts logBuffReplay,
logcasts.ts placeHits, logs.ts readLogFixture and replaymemo.ts, as
"may touch with a note": round 57's memo went there; `node
scripts/test-times.ts`: each suite's median premerge run per day, the
slowest files and tests from premerge's own runs, and the flag premerge
prints once five runs after the last review grew a quarter past it; a
review measures before it cuts (a per-file table: `EFSIM_TEST_DIAG=<an
absolute file>` with the progress reporter, then `node
scripts/test-times.ts --diag <file> [--against <before>]`, its moves'
test-count proof, round 66; docs/design/tests.md "The suites' time":
round 57's tables, the replay half the default suite) and ends with
`node scripts/test-times.ts --reviewed [--minutes test=<m>,logs=<m>]`,
docs/test-times.json committed; round 57: the default suite ×0.69; round
65: ×0.79 (CPU ×0.83), `--replays`' "by fixture alone" sums the next lead; the
replays per test file: `EFSIM_REPLAY_LOG=<absolute file> npx vitest run
…`, then `node scripts/test-times.ts --replays <file>`). A
single test of tens of seconds goes
to `tests/slow/` (one file alone: `npx vitest run --config
vitest.logs.config.ts tests/slow/<file>`; round 56: replay-only-cases,
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a script a test runs in a throwaway repository,
its imports along: tests/helpers/script-copy.ts copyScriptClosure, round 70; a source
read as text without its comments: tests/helpers/code-text.ts codeLines / codeText, never a comment regex, round 84;
a landing's kit-buff modifier by kitBuffKey's
spec, its owner checked: tests/helpers/landings.ts hasKitBuff / kitBuffValue,
never `kitBuff?.id` alone; a combo window's timing without its record
fields, tests/helpers/state.ts windowOf (statekey.ts windowKeyPart): never an exact
`toEqual` on a `comboWindow` entry; a state's fork: tests/helpers/state.ts
cloneState, never a bare `structuredClone` (a HitLog loses its
prototype), its landings through `landedHits` / `hitCount`, never
`st.hits`; a rules list of a fixed shape:
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving (tests/example-list-readers.test.ts: a file that reads one
says why there, round 130); a played fight's assertion is its claim's bound, never one
seed's frame; `evalContextFor(data, build, {skill,
situation})`: a build's EvalContext; a test's development fixture by its
short id: tests/helpers/fixtures.ts devFixture; a kit test plays a
rotation through tests/helpers/rotation.ts playRotation: the step that
can't start, and the readings it plays under, an engine rule's refusal,
not the kit's; `{ teammates: "off" }` where it reads the hits after a
cast, so none comes from the teammate model (round 68); it reads an
example only relative to the cast it checks,
never at a fixed frame of a rotation a search may replace, round 61's
kit-camille); a test file's split: `node scripts/split-tests.ts <src>
--to <dest> <title substring>… [--dry-run]` (the describes' statements
go along, relative paths are rewritten for the new folder, both halves
pruned, the test count kept; round 58; it ends with every line citing
the source by name, each with the registry test reading that file, and
warns when the moved tests leave smoke's set, round 66); after a hand split, `npm run
prune-unused -- <files>` drops the imports and helpers each half no
longer uses. Both
suites share a worker's fixtures, plain placements and replays
(packages/logs replaymemo.ts, turned on by tests/setup-shared-data.ts; a
kept replay keeps its placement, round 65;
off in the CLI and measure): a test never changes a fixture
(deep-frozen: it throws), placement, replay or check it didn't make
itself; it copies first, and a replay wanted afresh takes a copy of the
fixture (`{ ...fx }`); `EFSIM_REPLAY_MEMO_CHECK=1 npx vitest run …`
checks that no caller changed a kept replay or placement. Vitest shows a passing file's `console.*` output only
with `--silent=false`: a line every run must show goes through
`process.stdout.write`.

Snapshots (`tests/snapshots/*.json`) and the accuracy scoreboard
([docs/accuracy.md](docs/accuracy.md)) are generated: `npm run
snapshots:update` regenerates them all from the current code (after a
complete measure of the same code, `npm run snapshots:update --
--from-measure scratch/measure/<time>` takes its pending and hold-out
files and skips the pending logs' step; a code variant (`--variant-patch`
or `--set`, no reading) measured over every log writes its own record in
its folder (variant-<n>/ beside other variants): `--from-measure` takes
it once the tree commits that code alone; it prints
the scoreboard's change and which logs got better or worse; it reads the
working tree and fails when the code's content changed since it was
queued, checked every 20 s while it waits too; docs, `*.md`, docs/tried/
and scripts/probes/ may change, and a commit of the same tree is no
change; a test file under tests/, not tests/helpers/, outside the suites
it runs doesn't count (snapshots.ts runReads); it
prints measure's "offset undone" line on the snapshots' own shares;
docs/accuracy.md's By-stage table reads the development fixtures, so a
fixture's `stage` edit needs `npm run accuracy`).
On a merge
conflict in any of them, take either side and run it; never merge them by
hand. Quote the scoreboard's numbers, not scratch sums, in the journal.
A reclassification apart from a change: `node scripts/accuracy.ts
--compare <ref> --regroup`. A tool that prints log keys tells a hold-out
by `isHoldoutKey` (scripts/accuracy.ts), never by a key's prefix;
tests/holdout-blindness.test.ts lists every export of accuracy.ts and
measure.ts as a printer it runs or with why it prints no log; an export
of measure.ts another script imports says "Also imported by <files>" in
its doc comment (tests/measure-importers.test.ts, round 64).
To try an idea, measure instead (the touched test files first: a queued
run keeps its code, a later fix means stopping it and queueing again):
`npm run measure [-- --with <op>]`
(about a minute for every log, writes only `scratch/measure/`; a
measure of at most three logs named with `--logs` runs at once, outside
the test lock; a measure whose answers are kept (scripts/answer-cache.ts,
packages/logs answercache.ts: by code, fixture, readings and job, every
worktree's; a new job kind is a scripts/measure-jobs/context.ts
JOB_KIND_SPECS entry (its module, identity's checks, its view's job
builder; tests/answer-cache.test.ts names each piece it lacks, round
70); a change to a worker module (scripts/measure-worker.ts, a
job kind's scripts/measure-jobs/<kind>.ts): tests/answer-cache.test.ts
says whether to bump ANSWER_FORMAT (an answer computed differently) or
the kinds' JOB_FORMATS that module decides, or neither (a new describing
extra); scripts/measure-format.ts WORKER_FILES, `node
scripts/answer-cache.ts --worker-blob --write` sets the blobs, the bump
left to you; `node scripts/identity.ts --base <ref> --worker` runs every
job kind at both trees' workers on the verified logs: a move of the
worker answers the same; a field only the tree's answers add is said
apart: a describing field) skips the lock too,
and a base measured before costs nothing (`--fresh` measures again); a
`--variant-patch` of kit files only replays the logs with that kit, and a
`--variant` of readings alone only the logs whose plain run read one of
them (a reading never read runs the same replay); a plain `--base` run
of a change to kit files only measures the code on its kits'
development logs and every hold-out, the base's entries for the rest
(`--no-kit-reach`: every log); queued, a measure says its own work and
minutes first; a summary of several sections ends with their index
(headings and line numbers in summary.txt); `--enemy <id>`
measures the development logs against an enemy and every hold-out
whatever its enemy (a stage or enemy change's first answer; a long
queue names it for a diff naming enemy ids); `--at
<ref>` / `--base <ref>` for other commits' code, `--assume <id>=<r>` for
an open reading, `--variant <id>=<r>` (repeatable; `--variant-patch
<diff>`, repeatable, for several patches on one base, one base run;
`--logs-moved-by <view>` with one `--variant-patch`: the view (`hits`,
`windows`, …) at both trees on the development logs before it queues:
none moved, it stops; at most three, they run at once outside the lock;
otherwise the variant runs on the moved logs and every hold-out;
`--plain-from <dir>` reuses an earlier variant run's plain tree for the
same code, readings and logs, `--trust-plain` across a new reading's
branch; `--variants-read-by <logs>`: every other reading of each reading
those logs' plain run read, one plain run, a line per reading at the
end: a default kept by an argument a later change broke moves a log
there) for several in one run
instead of chained measures (each also against the same code without it;
`--set <file>:<CONST>=<value>` for a constant's value, also as a variant;
`--only-decided <KIND[:detail]>,…`: the variant only on the logs whose
plain run has those decisions; an order rule inside a frame:
`ORDER:tiered`, scripts/order-meets.ts),
(a code variant whose differing declarations only the totals read, by
scripts/measure-totals.ts totalsOnly: every differing file a .ts under
packages/{logs,engine,data}/src and no changed declaration that runs
reachable from composeCheck or the worker's calls but through
TOTALS_SIDE's, takes the `totals` job: one replay and check per log on
the plain tree, each such variant's entryOfCheck, engineReport, whiffs,
leave-outs and bias on it (scripts/measure-jobs/totals.ts, round 62);
measure says which variants it routed and why the others weren't, and
`--no-totals-job` replays each; `node scripts/measure-totals.ts <plain>
<variant>` gives the verdict alone; identity's `--worker` checks a
totals answer against the entry job's; `node
scripts/probes/totals/totals-route.ts --variant <file>:<CONST>=<v>
[--logs …]` checks one routed variant's totals answers against its own
replay's; measure's queue-time minutes price a routed variant as part
of one shared replay, round 64),
`--split files|commits|hunks` for which part of a batch moved which log
(no `--base`: HEAD for a working tree with changes, the merge base with
main for a clean one, refused on main's commit; a variant run prints the logs whose hidden holds it placed again, with the dropped bounds inside a Stagger
`n → m`: a
rule on one clock moves others' hits through them; a run queued from a
tree that moved on says so at its start, `--live` keeps its place and
reads the tree then)
(`hunks`: each diff hunk alone, a `split:<name>` comment joining a rule's
hunks; a part whose replay threw is "not measured alone"; the refs are
pinned at queue time; its
first line says when the snapshots compared against aren't the code's
own: `--base HEAD` is then this tree's change alone),
`--several-targets` for a change gated on the fixture mark (the three
several-targets logs; the final measure stays full; `--set`'s value is
source text: `--set 'x.ts:MODE="any"'`; a fight worse only because a
right rule removed what offset another error shows as measure's "offset
undone" line; the several-targets totals count every twin, `targets`;
`targets-gated` counts only a twin that fits its target's state or
killed it, the default until round 37),
`--patch <file>` for a change that is none: a diff or an edits file
(scripts/edit.ts format), here and wherever a patch is taken (at-commit,
with-lock, `--variant-patch`, `--against-patch`), over a copy, never the
tree: the way to measure a change in another agent's files; `node
scripts/tried.ts new <slug> --edits <file>` keeps one:
[docs/design/tests.md](docs/design/tests.md#measuring-a-change); a change
measured and dropped keeps its diff in [docs/tried/](docs/tried/README.md);
a change near a random kit (a `choose` or `chance` trigger) shifts the
replay's rolls: where the log decides them they come from it (choices.ts,
`loggedChoices`; `efsim kit <op> --chooses`: each choose decided by the
log's `cast` or `tick`, or `rolls`, choices.ts chooseDecisions, and `npm
run lint:changed` prints a changed kit's rolling ones), otherwise check a
surprising loss at another replay seed before dropping it;
before measuring a rule change, `node scripts/tried.ts --touching
<file>[:<function>]` lists the tried diffs that touch it, and `node
scripts/tried.ts new <slug> -- <files>` keeps one (`node scripts/tried.ts
adopt <diff>` once it is applied: its file, README entry and the
mentions left) (its `Base:` line;
`--commits <base>..<ref>`: a committed change, its Base the base; a
held-back change on its own branch, `--commits HEAD..<branch>`; `new
<slug> --kit-edit '<kit.json> <path> --set <json>'`: a kit edit as the
diff; `node
scripts/tried.ts run <diff> [--with <view.diff>] -- <efsim args>` runs a
view on that base; `new <slug> --set <file>:<CONST>=<v>` and `run --set
…`: a constant's value as the diff, no edit of the tree), never `git diff >` over
an existing name; a stale one: `node scripts/tried.ts refresh <diff>`
makes it again on HEAD or names the conflicting files; a hand-merged
diff: `refresh <diff> --commits <base>..<ref>` writes it back under its
name),
and run `snapshots:update` once for the final commit (`-- --costs` only
to rebalance the pending shards); `npm run measure -- --help` lists its
options, checked before it queues (`--dry-queue`: its queue-time
decisions, at once or queued, kept answers, the ticket's lane and
minutes, said and nothing queued; round 71); with no reference named and stale
snapshots it measures against the merge base with main (`--against-snapshots`
keeps the snapshots). Which hits a change moved and how their landings
did (lost, with the NOLAND reason; a shift onto another logged hit's):
`npm run measure -- --hits` (the plain entries first, the moved logs'
hit rows a second pass: a base measured without `--hits` comes from
the answer cache; a describing extra a kept answer predates shows only
after `--fresh`) or `zmdlogs hits <fixture> --against
<id>=<r>` (the replay-only landings a reading moved too); per worse or
mixed development log, one digest (the moved hits, the modifiers that
differ, the landings, the totals, the top three counted parts): `npm
run measure -- --explain-worse` (a kept answer that predates a
describing extra says so: `--fresh`);
measure's whiff and leave-out lines: the one-sided whiff verdicts'
share and the totals' damage-only leave-outs (fight-opening=damage) per
group, a hold-out's as means and counts; measure's resource lines: the
team SP and the ultimate energy the replay lacked at logged casts (the
`sp short` / `energy short` describing keys; an ultimate counts only
after its operator's first: the start bar is unknown), hold-outs as
sums; measure's one-sided kinds per fight category ("where they sit,
its stage fights", and "· flag": onesided.ts flags, an away row's
`away before|after|inside`; a hold-out category part only with
HOLDOUT_PART_MIN fights).
Diagnosis views: `efsim zmdlogs
groups|differences|casts|replay|stagger|bursts|holds --why`, `groups
--operator <op> --runs` (an operator's non-plain hits as runs in time, by
damage), `replay <fixture> --targets` (each landing's target; a pass's
landing-target entries no landing took), `node
scripts/probes/rossi/combo-crit-holds.ts` (an unlisted own buff's windows
read from its holder's crit hits' damage, against rules of which stops
hold it: the template for another unlisted buff), `clock --kit-buff
owner:id [fixture…] --by-damage` (an unlisted buff's end from its
holder's damage, against the replay's, each bracket's hit named by its
cast or trigger, damageclock.ts castOfHit; `--verbose` each hit;
`--kept-from <ref>`: measure's kept damageSides record, no replay, and
so `kit-lanes`; round 66;
BuffReplay.kitWindows takes `owner:id`, KitBuffKey, and throws on an id
alone), `clocks`
(each clock's lateness by stop kind; `--fit`: per combo, per episode or
a share; `--around break`; `--json`), `replay <fixture> --energy` (each
ultimate-energy grant's source, a full bar's loss, a block's kept-out
grant: TimelineState.energyBlocked, each spend), `replay <fixture> --sp` (each SP
grant's source, each spend; TOPUP: a cast the replay's SP couldn't pay;
`--sp --summary` over fixtures or `--all`: per fight, the TOPUP casts and
SP), `resources <fixture…|--all>` (a short ultimate's `blocked sp n`,
UltimateEnergy.blocked, and a pre-fight press line, BuffReplay.beforeLog;
per caster the TOPUP casts and SP;
per operator each later ultimate's bar against its cost: the short
presses, and the least ratio of bar plus lost energy over cost, a
gain's upper bound; `--json` a record per fight; `--by-stage`: each
operator's first ultimate by stage kind and stage, short at a start at
0, the start the stage gives, and the TOPUP casts and SP by stage kind
and stage; a short ultimate's line names the logged keys its cast was
placed from, flagged when not its own hits'; `--kept-from <ref>` here, in `gates`,
in `decisions` (round 60), in `totals --all --by event` (its matched error,
MeasuredRecords.matched), in `hits --layers` (its "kit k", MeasuredRecords.kitWindows;
round 64) and in `unaided` (the runs `measure --unaided` kept, round 68): that commit's kept records, nothing replayed, no
lock, after `npm run measure -- --at <ref>` (a record kind is a
measuredrecords.ts RECORD_VIEW_MODULES line; its unit and size budget:
docs/design/tests.md, `node scripts/measured-records.ts --sizes`); a view at a tree whose code kept
none names the newest commit among HEAD and its 29 ancestors whose code did
(measuredrecords.ts keptElsewhere; smoke's moved logs walk the same
way: answercache.ts nearestKeptCommit, round 62), before the lock's queue too;
`scripts/probes/resources/ultimates.ts` one log's detail; this view,
`gates` and the bias probe read a log's record from measure's answers
at this code and readings, no replay: after `npm run measure`, `--all`
takes seconds and no lock; `--fresh` replays every log; gates' combo
windows from the replayed logs only; scripts/measured-records.ts),
`zmdlogs gates <fixture…|--all> --earliest [--list n]` (per logged
press the earliest frame engine startsNow allowed and the gate before
it, per cue class and operator: the player model's calibration,
gatesview.ts earliestRows; a replay per log, round 72),
`zmdlogs gates` order lines (per operator and All operators: presses
with an older or newer icon up; GateRow.icons) and `node
scripts/probes/timing/combo-order.ts [--kept-from <ref>] [--fresh
[--first]] [--assume …]` (each press with an older icon up classed:
inside this press's slow-down (the placement's order inside one stop,
which the log's cast events decide where their times differ, never a
window: 13 of 14 pairs put the older press first; the order inside one
ms is the export's own sort, docs/design/data.md "Cast events of one
ms", round 99), opened inside its
cooldown, or other, each class by the older icon's operator; from
measure's kept gate rows (GateRow.icons `why`, gatesview.ts OLDER_WHY),
`--fresh` replays every log with the full tally; a
combo-window rule is judged on the second class only; measure's Time
gates line sums the classes per group, "older icon up", and lists the
development older icons by class and operator that moved),
BuffReplay.windowHistory / windowEvents (packages/logs
windowhistory.ts: a combo window's whole history), `node
scripts/probes/timing/window-openers.ts --operator <op> [--state
<buff,…>]` (a window's openings by kind, each holding the icon to the
next opening or press: per kind the segments a press ended against
those another operator's newer icon was pressed through, which the
oldest-first key can't do with this icon up: a kind never pressed from
and often passed over is an opener the game may not show; round 59:
Liino's Cosmovoice windows, 1 of 58 pressed, 12 passed over) and `gates --openers
[--openers-span s]` (what could have opened a shut press's window, and
per openCombo trigger the log's side: the logged hits whose key shows
its event, loggedevents.ts; a watched trigger that fired while its
openCombo's condition failed prints "its openCombo refused",
TriggerRefusal `openCombo`, round 55: a burst the by-source line seems
to refuse may have counted; a refusal whose event a sibling trigger of
the same owner took at the same frame says `taken by owner:trigger`,
TimelineState.triggerFirings, watched triggers only), `gates
--windows-in-cooldown [--kept-from <ref>]` (each combo window stretch
opened only inside its combo's cooldown, from the kept gate windows,
GateWindow.ready / pressed, gatesview.ts cooldownStretches: only
`--assume combo-window-cooldown=trigger` has any; `node
scripts/probes/timing/shut-presses.ts --from <ref> [--assume <id>=<r>]
[--list]`: the presses shut now and not under a reading (the old
`trigger` by default), joined by GateRow.key,
gatesview.ts gateRowKey, made in the view; world time between two
replay frames: replayclock.ts `worldFramesBetween(replay, a, b)`
(BuffReplay.appliedStops), never one state's `slowdowns`, a working
list that drops ended stops; the combo skills a window gates: engine
`windowCombos(kit)`, never a filter of its own),
`replay <fixture> --windows <operator>` (a combo's windows: what opened
or refreshed each and by what, an event its cooldown kept out, each
press with the window it found, the logged press and the hits at its
ms; `replay <fixture…|--all> --windows <op> --json`: each press as a
record; it and `gates` name a source-less window's opener by its kit
trigger, WindowTrace.fired; a combo trigger during the cooldown is
lost: `combo-window-cooldown`, default `shut`, round 97; a
press uses its window up, and an operator's own combo may light it again:
docs/design/timeline.md "A press uses its icon up", round
106; a window-timing reading's first check: `node
scripts/probes/timing/kept-triggers.ts`, each press after a kept trigger
that ran out inside the cooldown, against a fresh trigger; round 49
ruled out `ready`),
`decisions` (COOLDOWN: a cast before
the replay's own cooldown had it ready; LOST: a logged crit or reaction
level no landing took, a moved landing's lost facts), `casts <fixture>
--passes` (each placement pass's casts and the stops pass 2 read), `casts
<fixture> --fates` (each logged cast event's fate and the rule that
decided it: a cast event that isn't a press, an entity's start, a slot
swapped back, a tick, a move; castassembly.ts LOGGED_CAST_FATE_RULES,
docs/design/data.md "Cast events that aren't presses"; round 71), `casts
<fixture> --assume <id>=<r>` (the placement under a reading it reads:
combo-operator-hold, break holds, combo-curve), `clocks --fit --by
operator` (each combo operator's own fit: is its hold its own?),
`totals <fixture> --parts` (the matched parts by |counted − logged|:
which landing carries a mixed log's offset undone), `casts
<fixture> --joins` (every join's rule, times and inputs: the newer cast
that superseded it, how far past its next slot, on its way), `away
<fixture…|--all> --casts` (casts stretched past their frames: a pause
shorter than an away stretch), `offsets <fixture…> --edges` (a factor
stretch's edges and a ready stageFactors entry), `fit-build <fixture>
--operator <op> --skill-levels` (each skill group's level: a roster entry
without them), `casts
--event-lags --against-holds` (a cast event's world lag from the start
unheld and held by teammates' stops), `efsim kit <operator> [--levels]`
(each skill's cooldown and cost, and its energy line: per hit, the SP
part, its block, its triggers; its Stacks section: whether a
development log lists each stack's game buff), `efsim assumptions
--cheapest <id> [--n]` (the cheapest development logs whose kept plain
run read a reading: a reading's first measure), `landings <fixture…|--all>` (the
replay's landings against their logged hits by kind, `--firings
<trigger>` per firing), `counterfactuals <fixture> --from s --to s` (which
counterfactual explains a window's off hits; `--pairs`: two singles composed,
for a residual of one buff on and another off, round 64), `record <fixture>` (a
recording buff's bursts hit by hit, each burst's totals value beside
its landings' own; `record <fixture…|--all> --summary`: every recorded
burst, a row each, `--json`), `cooldowns <fixture…|--all>` (each
pair of a skill's casts with its slack, and what set its ready frame,
read from TimelineState.readySets: cast, group, trigger owner:id, rate,
revival; cooldownsview.ts cooldownSetters; COOLDOWN's "set X s (its
table's Y s: why)"), `gates <fixture…|--all>
[--operator <op>]` (per logged cast the lock its previous cast set,
followed through its holds and jumps, the slack, the cooldown's slack
and the combo's window; per operator the windows as stretches between
presses (gatesview.ts windowStretches, from BuffReplay.windowHistory:
GateWindow.stretch, a source-less opening named `forced` or by its
trigger; each opening's trigger is TimelineState.comboWindow `by`, and
the battle event behind it `event` (WindowOpener: type, kind, what,
operator, forced; on its WindowEvent too; windowhistory.ts openerWords;
STATE_KEY leaves it out; printed as "event: …" by `replay --windows`,
`gates` (per operator "windows by opening event", `--windows-in-cooldown`)
and `decisions`' OPENER lines);
a window replayCast opened for a press that found it shut has the
WindowEvent kind `forced`) and used, judged at print time;
`--kept-from` says when a record module differs from the tree;
scripts/probes/timing/unused-windows.ts lists the stretches: does
an operator act as soon as the game lets it? measure's "Time gates"
line sums it per group, and the development combo presses whose window
turned shut or open follow it, from the kept gates records; which
counter counts what (cooldown early, window shut, older icon up,
stretches opened inside the cooldown, presses `shut` turns, COOLDOWN
lines): docs/design/tests.md "The time-gate counters", and a brief
that quotes one names its command;
scripts/probes/timing/chain-slack.ts per pair
of skills), `decisions --kind K,…` /
`--counts` (a MADE line names the replayedSkill rule that chose the
skill), `decisions --kind ROLL` (the chance draws the log doesn't
decide: measure names the moved logs whose rolls a change re-dealt),
`efsim gamedata text <operator|id>` (an entry's texts in English),
`totals --side log|replay --several` (the several-target fights' own
ranking),
`totals --all --side log|replay` (what is still one-sided), `totals
--all --operator <op> --by event [--match <regex>=<label>]` (an
operator's matched, replay-only and log-only hits by logged event or a
class of her kit's keys, summed over the fights from the cache;
onesided.ts oneSidedByEvent; `--json` a row each), `efsim
gamedata curve <id> --frame n` (a dilation's curve), `gamedata dilations
--targeted` (every BuffData TimeDilationAction with its targets),
`zmdlogs buffs --buff <re>` (each listed buff's kit buffs, their zones
and its own BuffData attributes), `holds --dropped --all` (a dropped
bound names the still span it conflicted with: PlacedHolds.conflictStills),
`holds <fixture> --against <id>=<r>` (which units and bounds a reading
moved: the rule or the placement?), `away
<fixture…|--all>` (an away stretch's clocks: a pause or a phase;
`--events`: the events inside each), `hits
<fixture> --against-hit <s>` (a hit's zones against a neighbour's), `ends
<fixture> [--at <s>]` (which listed buffs end at a moment, which go on),
`stack <owner:stack> <fixture…|--all> [--at-cast <re>]` (a kit stack's
value at each cast; `{on the next cast's frame: …}` on a row that
changed nothing: a late use-up there, none a lost one; `{path: …}`: the
cast's jumps, JUMPDROP / BOTHPATHS, where its consumer of the stack sits
on a skipped part), `casts --choices` (a late join's rule, REALIGN,
and why a landing didn't join its key's running cast: "not joined to …",
each failed condition; a landing no twin rule took, each rule that came
close and its failed conditions: packages/logs/src/twins.ts `TWIN_RULES`),
`replay` (TAILKEPT: a tail a guard kept), `decisions <fixture>
--why-kept` (per kept tail, the replay with it cut: which logged hits
lose their landing, those first, LOST; `--top n`, 0 all), `hits <fixture…> --layers <owner:id>` (a layered kit
buff: the log's count, the replay's, the value's; `--by-cast`: per
consuming cast, `--sources` each layer's applying step, age and end;
"listing n": read from the listing, "kit k": the
replay's kit windows of the buff at the hit, hitexport.ts
withKitLayers), `statuses <fixture>
--inflictions` (a stack's arrival per target), `statuses --controls
<fixture…|--all>` (each control status, and whether it froze), `hits
<fixture…> --targets` (the check's target against the replay's),
`worldtime <fixture> <a> <b> --holds --without <op>` and `worldtime
<fixture> --series <event>` (world time with the hidden holds and one
operator's stops out), `clocks --breaks`, `casts --event-lags --all`
(each operator's event lag by skill kind: check before calling a press
late), `replay <fixture> --trace-trigger <spec> --against-starts <buff>`
(a trigger's firings against the log's starts of its buff; a replay-only
firing inside a logged run: "refresh fits" or "not kept"), `zmdlogs
unaided <fixture…|--all>` (the check's replay's presses played as a
simulation, each no earlier than its logged frame, everything else the
engine's: per press the gate that held or dropped it, a held combo's
opener on the check's side, per fight and operator the damage against
the log's beside the check's bias; `--strict` drops a short ultimate
the default tops up; `--hits` on one fixture (`--operator`, `--from s
--to s`): per logged hit the check's landing and the simulation's, the
zones and modifiers only one side has, then the modifiers by how many
hits each side lacks; round 65: −35% a fight where the check's bias is
within ±2.3%, docs/open-problems.md "The unaided simulation of the
logs"; round 67: −23%, with the replay's pre-fight presses made, a
window only an enemy's attack opens forced at its logged combo, and a
combo the icon queue holds behind an older icon pressed after that
icon's press; round 68: the pre-fight press, the forced window and the
enemy-only opener are the check's own (replayrun.ts withCastBeforeLog,
drivers.ts forceComboWindow, model.ts enemyOnlyOpener), never a copy;
a count of held combos reads UnaidedPress.openerClass (`check-event`,
`forced`, `ahead`, `none`), never the opener's words; a press its kit makes unavailable at its
logged frame waits for the state up to the operator's next press, gate
`other` "unavailable to frame n (<the failed part>)" (unaided.ts judgeFrom, round 69; the
part, e.g. `buffActive gloompurge_arcana`, is timing.ts unavailableBy,
which earliestStart's refusal names too, round 70); a stage fight's
simulation takes the fixture's stage factors as
TimelineScenario.damageFactors (stage.ts stageDamageFactors, applied in
situation.ts damageOptions; round 70: the 94 fights' mean −22.3 →
−24.9%, −25.3% with one teammate chain after a pre-fight press), never
a factor summed outside landedTotal, but a break phase (Hard 11's ×0.1)
as an enemy action `breakPhase` at its logged start, ended by the
simulation's own Stagger break (engine stagerules.ts
breakPhaseModifiers, resources.ts breakPhasePoise; round 71: the three
Hard 11 fights −42/−63/−43% → −77/−85/−76%, the simulation never
breaking the bar); `--against <id>=<r>` (repeatable),
`--against-patch <file>` or `--against-set
<file>:<CONST>=<v>` on a few fixtures: the same fights under a reading
or a code variant (scripts/unaided-at.ts: a copy of the working tree)
paired with the plain runs, per fight and operator before → after and
the gates (unaidedab.ts UnaidedAb; round 70) and, there and under
`--against <ref>`, the landings only one side has, "past the fight's end"
marked (unaidedbyhit.ts runLandingMoves, round 84); fewer hits or weaker
hits, the first question of any deficit: `--by-hit [--operator <op>]` (the
gap split exactly in count, value and the check's own error, per operator
and per skill and hit; UnaidedRun.byHit; round 84); `--windows <op>|all
--summary`: whether the shut windows' opener came late, another first or
never (UnaidedPress.simOpener; round 84); `--stagger`: the Stagger bar per
press against the log's; a queue-held press says whether the check pressed
past the same icon (UnaidedPress.ahead; round 84); `--windows <op>` on one
fixture: why the simulation itself shut that operator's windows (every
opening and refresh from the simulation's own window events,
TimelineScenario.recordWindows, round 70), the check's opener followed
back press by press (unaided.ts openerChain); its teammate lines carry
the forced run's count, teammatesteps.ts (its pre-fight press the
check's too, round 70: Liino's free time 599 → 185 s), beside their
own, and the logged teammate
casts by skill ("never as a teammate", UnaidedRun.teammateSkills); its
cast-lock holds by root and drift, each root's kind and skill pair
against the log's gap: `--locks` (unaidedlocks.ts, round 69's
lock-roots.ts; a root whose press the placement chose among a shared
key's skills or opened beside its key's running cast is the
placement's, UnaidedPress placedBy / sharedKey / split, counted apart),
the logged basic pairs against a step's window and action:
`--chain-pairs [--through-skill]` (`--offsets`: by the frames from the
window's first, per operator and step), two commits' kept runs side by side:
`--against <ref>` (no "=": a reading is the variant above), all from
measure's kept unaided runs; per press of an
owner a kit stack's or kit buff's value on both sides: `--stack
<owner:stack>` / `--kit-buff <owner:id>`, a kit trigger's firings
paired, each unpaired one by the other side's refusal: `--trigger
<owner:trigger>`, the stack at each hit of a regex `--at-hits <re>`,
an element's statuses at each press `--element <el>` (unaidedstate.ts; a
new state question reads unaidedRun `atPress` or `afterPress`, never a
record field of its own; round 70, round 71); `--kept-from <ref>
--replay <ids>`: those fights at this code, the rest the ref's kept
runs (a change that reaches only them, round 71); per skill the failed
part of `available` (UnaidedPress.unavailable); one pending teammate
auto per operator in every state (tests/teammate-invariants.test.ts,
tests/helpers/state.ts pendingAutos; round 71: withCastBeforeLog's merge
had doubled every teammate's chain since round 68); a
teammate-model change (timeline/teammates.ts: engine assumptions
teammate-start, teammate-pause) counts the logs' teammate steps first:
`node scripts/probes/teammates/teammate-steps.ts` under the lock (the
log check's presses forced at their logged frames, each operator's
free time the log's, packages/logs teammatesteps.ts; per operator,
stretch length, cause and reach class, `--against <id>=<r>,…` a column
per reading, `--log-timing` the log's first-step delays, `--from
<after.jsonl> --compare <before.jsonl>` two codes' rows before → after
and the fights that moved, the model's share from its steps with a hit
(landedSteps, round 84); the rows' other tables, `node
scripts/probes/teammates/step-value.ts <rows> [--pace] [--runs]
[--consistency] [--by-length] [--operator <op>]`; round 67: a share of free time hid +41.8%
steps); which view
answers a question: `zmdlogs which "<question>"` (the views, scripts/
and scripts/probes/); `zmdlogs events
<regex> [fixture…] [--gap ms] [--listed <re>]` (a logged event's hits
per cast over every development log, and whether the listing names a
buff; the log only, no lock); `zmdlogs list --costs [--max-seconds n]`
(each log's replay seconds from measure's kept answers: a unit test's
fixture); `efsim simulate <scenario> --readings` (the readings a run
read, each other reading's total); `groups --operator` files a
teammate's buff and the listing's layers (±n) before own; `zmdlogs <view> --help`
prints that view's lines; progress lines go to stderr, `--json` stdout is
JSON lines only (`2>/dev/null` where a tool merges them); `efsim gamedata handlers
abilityEvent <n>` (every listener of one event, ALL DISABLED where
nothing runs),
`hits <fixture> --same-listing <s>` (the nearest hits with the same
listing: check a listing lead there first), `boundaries` (a boundary
rule's base rate), `replay --trace-stack owner:stack`, `replay <fixture> --trace-buff
owner:id` (each change of a kit buff's expiry and the step that made
it: a freeze's +frames), `replay --kit-buff
<b> --against-lanes` (each pair's ends: ENDS DIFFER, with the disputed
span by the holder's damage), `kit-lanes --kit-buff owner:id
<fixture…|--all>` (the same over many fights), `gating --kit-buff
owner:id <fixture…|--all> [--long]` (a buff a skill's `available`
reads, Twilight: per window the last cast that needed it and the first
it shut after, the holds before each by kind and its own clock there, a
bracket on the kit's duration; `--long` runs it 600 s through
ReplayProbe.buffSeconds, no kit edit; gatingview.ts), `listing
<fixture…|--all>` (where a log's listing thins out: engine-only kit
buffs on by damage), `casts --gaps <op> <fixture…|--all>` (each landing
against its own cast and the previous one: which anchor is constant),
`hits --at-breaks <ms>` (the hits at each break's ms and after it),
`node scripts/probes/order/flip-batches.ts` and `flip-rules.ts` (a
batch-order question: each decided pair's frames inside one logged ms,
flipped by ReplayOptions.probe `orderAt` (ReplayProbe), unpinned landings included, a
probe's order only;
which static rule fits them; `batch-interactions.ts` the batches where
an infliction meets a consumer), `node
scripts/probes/ticks/listing-snapshots.ts` (each log's ticks that fit
the tick before against the application; the check's tick snapshot
follows the run's `tick-snapshot` and `combustion-snapshot-zones`
readings, logcheck.ts `tickSnapshotSource`),
`hits --help` (every `--json` field; `differences[].decoded`: a value
read from one state count, decoded on each side, engine expr.ts
decodeValue), `offsets --all
--bound` (the factor interval that fits every clean hit within ±1),
`decisions --all` (TAILKEPT by guard: `[shown-own]` a tail kept on the
cast's own landing; TAILCUT detail `whiff`: a cut whose later landings
whiff, BuffReplay.tailCuts `whiff`), `node scripts/cli-ab.ts <ref> --hits-zones <fixture>`
(which kit buff moved each hit), `followups
<fixture…|--all> --operator <op>` (a kit trigger's own landings against
the events that fired them; `--json` a record each, paired, replay-only
or log-only, followupsview.ts FollowUpRecord; a watched trigger's refusals,
ReplayProbe.refusals → TimelineScenario.watchTriggers: LOGONLY lines
print `refused: …`), `holds <fixture> --steps <from>-<to>` (the
hidden holds' per-frame steps); `efsim gamedata enemy <enemy|fixture>`
(an enemy's tables and its stage's text, with a stage's candidate buffs
by their keys: read it first for a stage log; each stage param "read"
by its reader or NOT READ, and so each modifier the enemy has from
birth, round 135; `gamedata stages --census`: every unread
param over the development logs), `zmdlogs targets
<fixture>` (`--carriers`: which targets each enemy-side kit buff's
applying landing reached; a several-targets fight's targets as spans: first and last
hit, kill, hits and who dealt them, shields broken; `--against
<id>=<r>`: two assignments matched by kill and span, the hits that
moved; each target's logged
damage against the fixture's `severalTargets.hp`: a pair off by + and −
the same amount had hits swapped between them; without an `hp`, `node
scripts/probes/targets/target-hp.ts [fixture…]`, a killed target's sum
is its HP), `efsim gamedata stages
--params <key|text>` (every stage with that param, its line filled),
`efsim gamedata diff <old> <new>` (what a patch changes in the compiled
data; `--buffs`),
`gamedata tree <abilityentity_…>` (an entity's spawns); every view
that replays takes `--assume`; what an operator's non-plain matches
assume: `zmdlogs assumed --operator <op>`; what a reading changes: `zmdlogs decisions
<fixture…|--all> --assume <id>=<r>` (the replay's decisions) and `hits
<fixture> --against <id>=<r>` (the hits); one command at two
commits' code, the lines that differ: `node scripts/cli-ab.ts <ref> --
<efsim args>` (`--allow-fail`: a refusal compared as its exit and error
line; `--ignore-times` / `--ignore <regex>`: lines that differ every
run; `--holds <fixture>`: which bounds a change moved;
`--placement`: every log's cast placement and the rules that moved;
`--script <file> [--outs] -- <args>`: a script's own output at the ref's
version of it (the ref's copy runs under scratch/cli-ab/;
`--outs` the folders it wrote; measure's second side
reads the answer cache: pass `--fresh`)). A new
test that should fail before the change: `node scripts/verify-at.ts <base>
--test <file> -t <name>` (`--with-helpers`: the tests/ helpers it imports
go along from the tree; what the base still lacks is named, round 72; a
failure there is checked against the test's type check at the base: an
option or member the base's types lack is named, exit 2, round 73). A build offset: `efsim zmdlogs offsets --all`
finds them, `efsim zmdlogs fit-build <fixture> --operator <op>` fits one
(`--levels`: the operator's level too, for a broken roster entry: 99fb's
Purrchena exported at level 1; a roster entry without skill levels, the
virtual Endministrator: `node scripts/probes/builds/skill-levels.ts
<fixture> <operator>` fits them per group; a team-wide offset fit-build
calls no build: `zmdlogs differences` first, and a weapon buff whose
listed value is another level's shows in `zmdlogs offsets`,
listedSkillLevels; at a cap level (20, 40, 60, 80) the import takes the
lower promotion where the export has none: fit-build tries both there
and `zmdlogs screen` flags it, `promotion`; round 45: 04d4's three
level-80 operators at promotion 4),
kept as the fixture's `buildOverrides` (first steps in
[docs/open-problems.md](docs/open-problems.md)). A whole-game pause
shorter than an away stretch (every clock held, a cast's own landings
stretched: `node scripts/probes/pauses/stretched-casts.ts`) is the
fixture's `pauses` with its evidence (docs/design/data.md); the unaided
simulation applies it too (a fixture's clock holds are replaysteps.ts
logClockHolds, which the replay's steps and unaided.ts unaidedHolds
read: tests/log-clock-holds.test.ts keeps `fx.pauses` read nowhere else,
round 68; the unaided run hands them to the engine as
TimelineScenario.clockHolds, unaided.ts unaidedClockHolds; `zmdlogs unaided --holds
none|pauses|hidden[,…]`: `hidden` adds the check's hidden holds, a
simulation's error they explain; round 67: about 1 point). A
simulation's clock holds timed from outside the fight (a log's pauses
or hidden holds, a stage's scripted stop) are TimelineScenario.clockHolds
(advance.ts advanceHeld applies them, so earliestStart sees them; round
68), never a stepping loop of its own. After a fixture move, `node scripts/snapshot-keys.ts <file> --rename
<regex> <to>` renames snapshot keys (counts only, no values shown).

The owner plays daily and may run simple in-game tests. Keep
[docs/in-game-tests.md](docs/in-game-tests.md) current (link a test by
`#test-N`, never its heading's slug: `node scripts/check-links.ts
--fix`). **No question about the game reaches the owner before a
sub-agent has tried to answer it from what we have** (the owner,
2026-12-22): the logs, the game data and texts, the web sources, the
owner's earlier answers. That a log doesn't record the thing itself is no
answer: its brief asks what else in the logs would differ under each
answer (presses, order, damage), and what separates the cases that
disagree (test 128 stood "ready" on 87 against 47 presses nobody had
compared). It replays the logs under each option (a reading, or a patch
over a copy) and compares how the errors are distributed, not only their
count: signed, over every case, split by what could matter, against the
undisputed cases' shape; a shift, an edge or two populations points to
the cause even when no option tried is the right one (the owner, the same
day). The test's section then carries an "**Investigated:**" line
(round, what was tried, why it can't decide); a test without one isn't
brought up, "ready" or not. The tests there are get theirs on demand,
when a round needs the answer or before one is mentioned, never in bulk.
The owner's own facts (builds, preferences, how play feels) are asked
directly. **An oddity in the logs that neither the simulator's rules nor
the game's data and texts explain goes to the owner for ideas** (the
owner, the same day), after the same investigation: what the logs show in
the game's own words, what was ruled out, and an open "what could this
be?", never a test or a yes/no in disguise. An agent that meets one adds
it to docs/in-game-tests.md "Oddities to think about with the owner";
the lead brings a few at a time, and an idea is a hypothesis to replay
against the logs, not a rule yet. Then tell the owner
when a new test becomes ready. A round whose agents may add tests: the
lead's brief gives each its next number ("B: 132"); a clash (`node
scripts/premerge.ts --preflight` names one: check-links.ts
testNumberClashes): `node scripts/check-links.ts --renumber-test <old>
<new>` on the branch (its heading, links and mentions in the lines it
added; round 68), or inside the conflicted merge with `--side
ours|theirs` (the lines whose text that side added; round 70). The
queue table's rows have no rank number: the order is the rank, and a
new test is one added row at its place (round 70). Logs first: never ask the owner for
anything the logs can decide (timings, durations, paces, damage, listed
buffs, Stagger bars); only what no log records (SP, energy, cooldowns,
inputs, icons, the screen), after trying the logs. A log imported for any
task is also checked against the "ready" tests whose question a log
could answer (round 11: test 69 sat ready for a month on a question a
later log, a27b, had decided). A buff the log stops listing isn't absent
until its holder's damage says so: `efsim zmdlogs clock --kit-buff
owner:id <fixture> --by-damage` (round 33: Solemn Phalanx's INT buffs
"ran once" only in the export's listing).

## Operator kits

Kits (operators, their weapons and gear sets) are implemented in batches,
in phases: analysis of every operator in the batch first (gap reports, no
implementation), then shared features per family, then re-analysis, until
nothing is missing; only then the kits. See
[docs/kit-process.md](docs/kit-process.md). Before implementing anything for
one operator only, check [docs/kit-unique.md](docs/kit-unique.md): if
another operator has it too, it's shared.

After a batch's kits are in, repeat the pattern review in
[docs/kit-abstractions.md](docs/kit-abstractions.md#repeating-the-review)
(`efsim kit-census`; its last section names a kit buff only disabled
create actions make; its "Kit timers by clock" names each operator's
timers on the world's, its own and the enemy's clock: a clock or hold
test picks its kit there and asserts the hold changed something).

A kit change to an energy gain or an energy block runs `zmdlogs
resources` on its operator's logs before and after (round 43: Arcane's
Gloompurge Arcana kept its block 10 s past the cast that ends it; 11
short ultimates). What outlives its cast says from which skill frame on
by `launch`, its one mark (KitHit.launch, KitTrigger.launch, a
`teamEnergy` part's; round 134): a projectile's, an ability entity's or a
buff's frame of leaving, from the data for a hit (kitMatch.ts hitFacts;
the load fails where neither says it), written for a delayed cast
trigger. A cut, a jump and a hit-stop go by it (schedule.ts `castBound`),
so a kit never keeps a hit past a cut that comes before its launch. A
hit from another file that is its cast's own all the same is `"launch":
null` with its reason (Ardelia's Mr. Dolly), a grant kept on the cast its
skill's dataOverride.teamEnergy (Xaihi, Camille).
A stage's start energy is GameData.stageEnergy
(tables/enemies.ts loadStageEnergy: boss-rush stages from the logs,
Tower 19 by its text); the replay reads it through stage.ts
fixtureStartEnergy, a simulation through scenario.startEnergy. A
start-energy or energy-gate change can wake the hitless-press inference
(round 45: dbae's Liino): measure the verified logs too. A hitless
press is inferred from the first hit after its landing or its
operator's own first one (replayrun.ts inferredPress); the run it reads
starts after the hit before the press (round 47).

A log-only correction a kit applies from a hit gets a kit buff of its own
(no `gameBuff`, `categories: []`): applying an existing game buff or
category from a new hit changes the listing's cast inference, the hold
clocks and category triggers (round 31: Liino's `cosmovoice_at_finale`).

A kit buff the replay can't judge (replaycrits.ts buffDecidability:
unjudgedKitBuffs) is read at a hit from the log's listing; a boundary
entry that ends at the hit's ms counts once per entry of the same buff,
source and value that starts there, a layer replaced at its cap
(enginecheck.ts replacedAtTheHit; round 63: Camille's Bloodfount
Revival at five, her heal after her combo's damage; her combo's bias
−1.16 → −0.06%). Before calling a layered kit buff's count wrong, read
`hits --layers <owner:id> --by-cast`'s "kit n" against the listing.

A kit trigger on the `pickup` event (`{ "event": "pickup", "entity":
<aura skill or entity id> }`: Kay's touch salvage) fires only in the log
check's replay, where the log shows what it gives (choices.ts
`loggedPickups`); a simulation never does.

A heal that reaches whom it reaches (a soundwave's path) is a `choose`
between an option healing the team, one healing the controlled operator
and one healing nobody, under a kit assumption with the logs' shares
(liino-soundwave-reach, round 61); on a ticking buff whose ticks the
log records (`ticksLoggedAs`) the log check takes each tick's option
from the listing of a game buff the healer's heals give (choices.ts
reachChoices: Liino's Medicant layers, one listed `since` each); a log
listing none rolls, as a simulation does.

A reading that changes one action of a trigger gives that action its own
`reading` (TriggerAction.reading; under another reading it is skipped,
the others keep their places), not a duplicated trigger; an action that
must act after the triggers its trigger's events set off stays a trigger
of its own (Tangtang's olden_stare_dive_aura).

A SkillData switchToBuffConfig with asSkillCast whose condition always
holds (Si's Final Stroke, round 45) is a kit skill `"beside": true`
(KitSkill.beside; never a predicate that always holds); its timeline's
window and lock are never read.
castData.startCdFrame is SkillTiming.startCdFrame: a cooldown starts
that many frames after its cast (resources.ts castCooldowns, round 45);
a cooldown lead reads `zmdlogs cooldowns`, whose `set` includes it. A
ChangeSkillAction's own timer (its owner, duration, lifeTimeType and the
buff whose end finishes it) is `efsim kit`'s "swapped in by" line under
the skill it swaps in (buffData.ts skillChanges; round 70). A
ChangeSkillAction with `inheritOriginSkillCdProgress` one way (the
swapped-in skill takes the plain one's progress, the swap back none) is
a `cooldownGroup` whose swapped-in member is `cooldownGroupSets: false`
(KitSkill: it reads the group, its cast sets only its own; round 59:
Zhuang Fangyi's Empyrean combo, 4bfc 98.23 s). A combo the log replay
places inside a teammate's ultimate stop starts its cooldown from the
earliest frame the game could have taken its press (replay reading
`combo-press-in-stop`, replayrun.ts heldPress →
CastSkillOptions.cooldownFrom; a simulation presses at its cast's
frame); `gates --windows-in-cooldown`'s presses match the window's own
combos (gatesview.ts gateRows, windowSkillsOf).

A kit's own hit-stop (a BuffData TimeDilationAction on the hitter and/or
its target) is a `timeDilation` trigger action naming the buff, or a
SkillData skill's own dilation, `{kind: "timeDilation", skill, frame}`
(kits.ts skillDilationOf; an unknown curve only with `scale`; `gamedata
dilations --targeted` prints each skill dilation's frame) (clock.ts
dilateClocks; Typhoeus's 5th arrow). A skill's HitStopActions are
compiled for every kit (kits.ts hitStopTriggers, ids
`hitstop:<skill>:<n>`; a new named curve is refused until skillData.ts
MEASURED_HIT_STOPS or ASSUMED_HIT_STOPS has it): a kit writes one only
where the compiler can't say its condition, and a kit test that asserts
SkillData frames reads tests/helpers/rotation.ts withoutHitStops (round
91). A trigger on a hit acts before
another hit of the same skill on the same frame lands, unless it uses
`afterHits` with `delay: 0`; a trigger reading a stack on a frame where
other hits land uses `afterHits` where the log counts those hits' stacks
(round 49: Last Rite's combo_energy, 9555 63.07 s; a Vulnerable count
read from a Gilberta field's listed rate: `node
scripts/probes/statuses/vulnerable-reads.ts`). A `hit` trigger on a
skill fires on its entities' ticks too (`efsim kit` marks a world-clock
hit so); once per cast is a `cast` trigger with a delay. A combo trigger
is the data's event even where the game's text reads as a state
(Typhoeus's max Signs: arrow_energy makes combo_trigger_combo when a
Sign is added at 8; in-game test 124, the owner 2026-12-05: never at
full Signs without a new Sign): the event opens the ordinary window,
never one held while a state lasts (at 8 Signs her cooldown's end is
such an event too, BattleEvent `comboCooldownEnded`, once per cooldown
and raised only for a kit that listens: round 99, the logs against
tests 124 and 127); a press no event explains stays
shut, its cause in open-problems (round 50 undid round 49's
max_signs). openCombo `whileBuff` is for a window the data itself ends
with a buff (Wulfgard's seq2_ready), never ended by a `hit` trigger on
a skill whose entities' ticks are hits of the same skill (round 49:
Barrage Array closed the window at 1d91 14.43 s). A press in another
state than its trigger's (Liino's combo in Cosmovoice) may have taken a
window opened before the state changed: read the window's history before
calling it evidence for that state (round 59, kit assumption
liino-combo-cosmovoice). The game shows each
available combo as an icon and fires them with one shared key in the
order they became available (the owner, 2026-12-05 and test 126,
2026-12-06); the order is the engine assumption `combo-queue` (timing.ts
`windowsAhead`, gatesFrom; default `queue`, oldest first; a tie by
TimelineScenario.comboPriority, the game's setting, else team slot
order, timing.ts comboRank; `free`, `stack` newest first). A replayed
fight orders nothing (windowsAhead returns none when ctx.replayed: the
log check's earliestStart calls reached it, round 55's c77c); of the
logs' 235 presses with an older icon up, 90 are the placement's order
inside one slow-down and 87 an icon opened inside its cooldown
(open-problems "Time gates" 9), which is lost since round 97
(combo-window-cooldown `shut`, decided by the logs in round 94:
scripts/probes/timing/cooldown-triggers-report.ts). A kit
test whose hand-made rotation presses a combo with an older icon up pins
`combo-queue: free`, saying why. A rules list presses every combo its
team can light: under `queue` an unpressed icon blocks every newer one
(round 57: Liino's combo in both Typhoeus lists; `efsim diagnose`'s
"holding newer icons" column and its "no rule presses it" finding). The
rule driver's `combo` cue holds only for the combo the shared key fires
next (round 59: planning/policy.ts comboIcon, timing.ts windowsAhead's
answer; under `free` any lit combo), so a list needs no "no other combo
lit" guard; a sequence whose cue isn't its combo can still start behind
an older icon: diagnose's "started … times a fight while its combo's
icon waited" finding names it. The example checks' ultimateBuffs leaves out a
buff a trigger ends while giving a buff another ultimate of the kit
needs (Arcane's array into Gloompurge Arcana; Liino's End Stance stays a
cut), and a buff only damage modifiers read (policydiag.ts
`onlyModifiersRead`) is a cut only where the run without the press lands
a later hit that reads it (Rossi's ult_crit_damage; round 72; a later
press that needed the one left out is left out alone, round 84), and a
buff the pressed skill spends by design is none (policydiag.ts
`spentByPress`, its test lists every kit's: Da Pan's Prep Ingredients,
Avywenna's Thunderlances EX): the
example checks are ruleruns.ts `exampleChecks`, played on the lean core at
the lists' own fight (`rulesScenario`, 300 s; round 72), which
tests/policy-checks.test.ts holds every example list to (the CLI's
lines name the function, never the test file: round 73). A kit stack a game buff shows names it as
`StackDef.gameBuff` (compiled against BuffData; `efsim kit`'s Stacks
section and the events view read it, never the note); a kit file's raw
JSON is @efsim/data `rawKitFile(id)`. A new kit
assumption adds its line to docs/design/assumptions.md's `# Kit
assumptions` section (its last; assumptionNotes stops there)
(tests/engine-assumptions.test.ts). A kit
trigger fix to a window or an event can stop an example from playing:
`npm run smoke` before premerge, `efsim repair` for the example (round
53: Liino's own bomb). A trigger on the wielder's Arts Burst
(abilityEvent 127, `on: burst`) that buffs or debuffs acts before that
burst's damage (`beforeDamage`; round 43: wpn_funnel_0008, 0016, 0019,
0020, the bursting hit reads with it); a new one without it says why in
its note (wpn_funnel_0014, wpn_lance_0017, 0018 left as they were: no
log decides them). A gear's or weapon's damage proc whose DamageAction
runs inside its event's handler (a physical status's abilityEvent 102)
is a `hits` action with `now: true`, so it lands before the applying
skill's damage (round 45: suit_phy01). What a status's own hit sees of
its status is status.ts OWN_HIT_SEES (a Solidification's own hit: none,
so OBJ Razorhorn's DMG vs Solidified skips it; round 63), and a forced
Lift that Shatters deals its damage before the Shatter (landing.ts
landHit `shattering`: it sees the Solidification and not the Shatter's
beforeDamage triggers; round 63, 5 of 5 Estella combo Lifts).

An event the log times (a boss's revival, a shield break) is a
replaysteps.ts ReplayEventStep at the log's frame; an enemy action runs
on the enemy's clock, which the team's stops hold, and is for a
simulation (round 45: the Si boss's revival refill, EnemyData.revival,
as an enemy action fired 10 s late in 3f78); a simulation of a log (the
unaided run's revival and break phase) gives it EnemyActionSpec
`logTimed`, pinned at the log's frame, which no stop holds (round 72:
Hard 11's phase had opened 0.7–1.9 s late).

A stage's scripted phase (a revival, a cutscene) is in its
LevelScriptData (a `<sceneId>/*` glob in tables.json): `efsim gamedata
enemy <fixture>` prints the handler of a signal the stage reads (round
46: the Si boss's `bossturn` resets team SP and the combo skills). Its
team effect on a boss's revival (ResetComboSkill, SetAtbValue) is
`EnemyData.revival.level` (stageRules.ts loadRevivals from levelScript.ts
`LevelSignalHandler.team`), applied by resources.ts
`levelRevivalAnswer`: the replay runs it as replaysteps.ts
`revivalEvents` the frame after the life's end (the team's presses in
the stretch put the cutscene's exit early, round 47), a simulation's
enemy action `revival` with the refill. A level's SP set is a
`TimelineState.spSets` entry; `zmdlogs replay --sp` prints it.

A stage buff no table links to its stage (Tower 25's) is a
stageRules.ts `STAGE_TEAM_BUFFS` entry (buff id → stage prefix and the
text it must read), its numbers from the stages' params, not the
buff's blackboard; `gamedata enemy` then says "modelled". A
stageRules.ts loader leaves an entry of a shape it doesn't know out
with why (StageLoad.notRead), the build going on: `gamedata enemy` and
`gamedata stages --census` print it. A boss skill that trades its
shields (Hard 18's enrage: stageRules.ts `loadEnrageShields`,
EnemyData.enrage) is a fixture stageFactors entry naming the skill
(`skill`, `from` the cast, `to` its count's end; packages/logs stage.ts
`stageFactorsOf` expands it), and a simulation casts it with an enemy
action `enrage`; a boss's break phase (EnemyData.breakPhases: Hard
11's ×0.1) is a stageFactors phase entry `{from, phase, why}`: its
factors from the data, its end the log's first Stagger break after it
(stage.ts phaseWindow), only its start the log's; a fixture's
stageFactors is read only through
packages/logs stage.ts (stageFactorAt, stageFactorsOf,
stageSkillEntries; tests/stage-factor-readers.test.ts). A new
TimelineState field needs its timeline/statekey.ts STATE_KEY rule
(tests/state-key.test.ts); a Pending* or ActiveBuff field its
SCHEDULED_KEY / BUFF_KEY rule there (`node scripts/lead-files.ts
--record scheduled`). The replay's added casts are "unlogged"
(BuffReplay.unlogged; the views still print MISSED). A logged cast
event naming its slot rather than a kit skill (Typhoeus's
`normal_skill` / `ultimate_skill`) is read through logcasts.ts
`kitSkillOfEvent` (castassembly.ts `asKitEvent`); a new reader of
`fx.casts` goes through it (tests/cast-event-readers.test.ts lists the
exact-id readers left; round 47: c77c's hitless battle skill was never
a press). A skill swap back the log records as a cast event of the
swapped-in skill, with no press, is KitTrigger.loggedCastEvent on the
trigger that swaps (entityevents.ts entityEvent; batch 6: Mimino's
Defender set off by her combo). `checkLog(data, fx, { logReplay })` (or `replay`) takes the
whole `logBuffReplay(...)`; a bare BuffReplay is refused by name. A
SKIP of a hitless press names the condition that refused its inference
(replayrun.ts inferredPress).

## Worktrees and sub-agents

In a git worktree (sub-agents' `.claude/worktrees/…`), run
`node scripts/setup-worktree.ts` once (no `source`, no `EFSIM_DATA_DIR`;
it prints the worktree's commit against main's: a worktree behind its
brief's base merges `--no-stat --ff-only <base>` first): it
links the worktree's own packages, which the CLI refuses to run without.
Vitest does it itself; the game data is found in the main checkout. The
lean core needs Rust: rustup (https://rustup.rs) fetches the version and
the target packages/lean/core/rust-toolchain.toml names, cargo the crates
of its Cargo.lock; setup-worktree says when cargo is missing. After
a merge that changes the data gitlinks or `packages/data/versions.json`,
the main checkout runs `node scripts/fetch-data.ts`. A new SkillData or
BuffData glob in tables.json goes in one commit with the node types
fetch-data then prints for packages/data/src/skillTypes.ts (`node
scripts/fetch-data.ts --types`); a stage round that imports a new boss
asks for its `buff_eny_<template>_*` glob too (`efsim gamedata stages
--census` ends with the fought enemies' unfetched files as globs). A worktree that adds a
tables.json glob fetches it with `node scripts/fetch-data.ts --union`
(main's and the worktree's lists, into the main checkout's data); the
main checkout's plain fetch keeps every live worktree's added globs (it
says which; `--prune` drops them), and after the merge the main
checkout runs `node scripts/fetch-data.ts`. Before
merging a branch into `main`, run `node scripts/premerge.ts`
(`scripts/premerge.sh` is the same: one exec of it): about 15–20 min
(more under load and the lock's queue), so run it in the background with a
limit of 2 h. It
runs every step (but skips the test suites when the journal check,
typecheck or lint fails, `--preflight` asking the journal first),
re-runs files that only timed out, skips a suite another premerge
or verify-at already passed at the same clean tree (`--no-reuse` runs
it), waits for other worktrees'
suites (a shared lock) and ends with a pass/fail table. Its suites
queue once (testlock.ts holdLock: one ticket for both suites and the
timeout re-run), and the line before the wait gives each suite's
estimate. `--budget <min>` (110 by default) gives up the wait or starts
no further suite once they no longer fit, and ends `EFSIM-DONE premerge
partial` (exit 75): the passed steps are reused, so run it again rather
than raising the limit (a run a restart killed: the files its suites
passed are the next run's at the same tree, premerge.ts takePartial,
round 71). Before the final snapshots:update and premerge
queue: `node scripts/premerge.ts --preflight` (seconds, no lock: a clean
tree, the journal entry, main's code or snapshot commits merged, the
docs/for-the-lead/ files still applying; snapshots:update asks the same
before it queues and stops, `--no-preflight` runs anyway; its last line
says whether snapshots:update is due: a kept measure of HEAD's code that
matches the snapshots' log verdicts needs none, answer-cache.ts
snapshotsNeed, round 72); premerge and snapshots:update
say at their start when main has code or snapshot commits the branch
lacks, and in a worktree (`--stop-if-main-moved` elsewhere; premerge.ts
stopsForMain, `--no-stop-if-main-moved` keeps going) stop there or give up
the lock's wait when main moves meanwhile (`partial`: merge main, run it
again). A game-data
rebuild (~10 s) prints why on stderr (which inputs changed). To verify a
commit while you go on editing: `node scripts/verify-at.ts [<ref>]`.

The CLI in a worktree: `npm run -s efsim -- <args>` (`efsim` isn't on the
PATH there). Command shapes the worktree sandbox accepts (others are refused as "too
complex to verify"):

- One plain command per Bash call, run from the worktree, absolute paths.
  No `source`, no `cd … && git …` chains, no loops or pipes around `git`,
  no `git -C`. `git show <ref>:<path> > scratch/x`, then process the file.
  A sequence mixing `git` with other commands goes into `scratch/x.ts`
  (spawnSync per command), run with `node scratch/x.ts`: no shell
  programming anywhere, the repository's scripts included (round 10: a
  tracked `.sh` is one `exec node <script>.ts` line, where the harness
  needs a file; tests/done-line.test.ts checks). Commit messages: write a
  new `scratch/msg-<n>.txt` per commit with the Write tool (a new file
  needs no Read first), then `git commit -F scratch/msg-<n>.txt -- <paths>`
  (a new file `git add`ed first; the guard refuses a commit
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; beside another
  change's failure, `npm run lint:changed -- --paths <files>` checks
  those alone and adds their pass to the record, round 73; `--no-verify`
  overrides; and a message file holding the last commit's message after
  git's cleanup or the subject of one of the branch's last ten commits,
  round 70, `--amend` aside; rewording alone: `git commit --amend --only
  -F <file>`: without `--only` or paths an amend takes all that is
  staged, refused where the last commit didn't touch it, round 110)
  (one function's hunks of a file alone: `node scripts/commit-hunks.ts
  <file> --function <name> -F scratch/msg.txt`, `--with-imports`: the
  import hunks the function's hunks need: it applies the hunks by
  the index's lines and refuses a staged file that doesn't typecheck;
  several points' edits in the same files, one point's edits files
  alone: `node scripts/commit-hunks.ts --edits <edits file>… -F
  scratch/msg.txt`, the index's text with their blocks applied; `node
  scripts/edit.ts <edits file> --reverse` takes them out of the tree,
  round 68) (by pathspec; `git mv` / `git rm` stage on their own, but only the
  index's text: move first, edit after, and commit by the pathspecs of
  both folders, `-- docs/friction docs/friction-done`). Commit in a
  call of its own once the checks passed, never chained after them (the
  guard refuses TypeScript so), and read its answer before the next call:
  a refused commit doesn't stop a measure sent with it. The words
  `source`, `eval` and `exec` are refused anywhere in a command, as an
  argument too (`node scratch/x.ts source` was): name things otherwise.
- Never a heredoc or a multi-line `python3 -c`, even where one has worked
  before: the guard judges the whole text, so the same form passes once
  and is refused the next time, and in double quotes the shell runs a
  doc's backticks as commands (round 8 wrote `the  assumption ()` into
  open-problems.md). Write the file with the Write tool, then run it with
  one plain command. A field of a fixture or of a `--json` line: `jq`
  (installed; `jq '.hits[0]' fixtures/pending/zmdlogs-0c14*.json`), not
  inline Python; a development fixture by its id, no directory: `efsim
  zmdlogs fixture <id> [--path] [--jq <expr>] [--around <s>]`. File edits with the Write/Edit tools; edits to
  TypeScript (template literals, backticks) never through sed: Edit or
  scripts/edit.ts (sed only for a plain identifier); a batch of
  replacements (backticks and all): write `scratch/edits-<n>.txt` with the
  Write tool, then `node scripts/edit.ts scratch/edits-<n>.txt` (exact,
  all or nothing, the format in its header: `@@@ <path>`, then
  `<<<<<<<` old `=======` new `>>>>>>>` blocks; `<<<<<<< end` appends,
  closing at the next `@@@` line or the file's end, a ``` fence's
  lines inside it text; a block holding git's conflict markers (a
  merge's region as the old text) takes `@@<` / `@@=` / `@@>`; `node
  scripts/edit.ts <file> --status`: each block applied, pending or
  neither, after a summary-continued session). A kit's structure
  (a trigger's action moved or merged, a member set or deleted): `node
  scripts/kit-edit.ts <kit> <path> --set|--delete|--insert|--move` (a
  jq-like path, `[id=…]`; `[*]` and `[?field=value]` name several nodes,
  one edit each, printed as a diff; only the changed node's lines rewritten, in the
  file's style).
  `npm test` flags a doc with that damage's shapes (scripts/damaged-text.ts
  damagedText); `node scripts/bash-guard.ts --check '<cmd>'` says whether
  a command is one of the forbidden forms, and the same script runs as a
  PreToolUse hook on every Bash call (.claude/settings.json, the owner
  2026-11-24; the main checkout's copy: a guard edit in a worktree reaches
  the hook from its merge, and `--check-file` from the worktree, which
  names on stderr the copy that judged, tries the edited one; a zmdlogs
  view's options and lock rule are the CLI's of the checkout the command
  runs in, bash-guard.ts viewRoot, round 71): a refused command comes back with the reason and the safe form;
  it ran nothing, its other commands included: run them again (`node
  scripts/bash-guard.ts --check-file <file>` tries a form). No code formatter
  (`.prettierignore` keeps `npx prettier` off): format by hand.
- Every script answers `--help` from its header, and its module body
  sets no process state (an environment variable, a chdir) outside a
  function and its entry guard: tests import scripts for their helpers
  (tests/script-side-effects.test.ts; round 72: premerge.ts's
  EFSIM_TEST_TIMES kept lint:changed's and smoke's runs as premerge's).
- Scripts as files in `scratch/` (git-ignored, ignored by lint, typecheck
  and premerge; `@efsim/*` resolve there; a `.md` there is refused:
  draft a doc in its final path; Node's `fetch` there reaches the network
  only with `NODE_USE_ENV_PROXY=1`): start from
  `scripts/scratch-template.ts` (its work in `main` behind the entry
  guard, its helpers exported: a probe imports another's helpers without
  running it; it names `replayStates` for a simulated
  fight's states, `readRules` for a rule list, `rewriteFixture` for a
  fixture edit, `hitsOf(data, fixture)` for a log's hit records: never a
  scratch/hits-cache/ directory picked by hand; `zmdlogs hits
  --cache-dir`), run `node scratch/x.ts` (`node
  scripts/typecheck-scratch.ts scratch/x.ts` typechecks it). Times go through
  `FPS` (30 frames a second): `withSeconds(scenario, s)` for a fight's
  length, `framesOf(s)` / `secondsOf(f)` otherwise, never a literal `* 60`.
  Operator ids from names: `operatorId(data, "Arcane")` (@efsim/data),
  `efsim find --operators`. A scratch script a doc cites for a number the
  next step builds on moves to `scripts/probes/<topic>/` in that commit,
  with its line in [scripts/probes/README.md](scripts/probes/README.md)
  (scratch/ is per worktree and goes with it; a standing doc's new
  `scratch/<file>.ts` or "scratch script" fails tests/doc-links.test.ts,
  check-links.ts scratchCitations, the older ones `check-links --scratch`
  lists, round 73); a probe is typechecked
  and linted and answers `--help` from its header before any work
  (tests/script-help.test.ts).
- Long runs: start them with the Bash tool's background mode (never `&`,
  which the guard refuses, or `nohup`; `pkill` is off limits; the
  bash guard refuses a foreground zmdlogs view that takes the lock,
  `--all` or more than ten fixtures, naming the background form; a view
  reading measure's kept records, `resources|decisions|gates|unaided --all
  --kept-from <ref>`, goes by the logs it would still replay, as the CLI:
  viewlock.ts viewLockKind `left`), with
  progress to a new file per run; its own completion notice wakes you
  (a locked job's queue outlives Monitor's 30 min); a run whose notice
  you won't get (started before a summary, inside another job): `node
  scripts/runstate.ts wait scratch/x.log <job>` in background mode, 2 h
  limit, its end the wake-up (exit 75: its limit, start it again;
  docs/design/tests.md "The waiting rule"); a sub-agent, whose turn
  ends with its last reply, never gets a background notice: it starts
  the job in background mode, then calls `node scripts/runstate.ts
  wait <file> <job> --limit 9.5` in the foreground, again on each exit
  75 (its line: the lock queue's estimate or the tests' count; exit 0
  on its job's success, identity's `same` too; STOPPED, exit 3, at once
  when no process has the file open: a job without a done line ended,
  round 70); Monitor on
  `until grep -q '^EFSIM-DONE <job> ' scratch/x.log; do sleep 15; done`
  only for a wait sure to end within 30 min,
  with the job's own name (snapshots, premerge, measure, verify-at, bench end with
  `EFSIM-DONE <job> pass|fail|killed` on stdout, with-lock `EFSIM-DONE
  <--name> exit <n>` and a locked zmdlogs view `EFSIM-DONE zmdlogs-<view>
  pass|fail` on stderr, so a redirected stdout keeps only the
  command's output; a foreground `sleep` is refused; a plain command's own
  completion notice is enough, Monitor only for a job with an EFSIM-DONE
  line, one Monitor per run's output file; after a summary, `node
  scripts/runstate.ts --where` first (a run whose process is gone
  without an EFSIM-DONE line reads STOPPED: stop its Monitor, `--rerun`
  starts it again) before a new Monitor; never `| tail` a background test run, give it
  `--reporter=./scripts/vitest-progress.ts` and a file). Every job that takes the
  test lock (measure too) runs this way from the start, with the 2 h limit:
  the queue's wait counts against it ([limits](docs/design/tests.md#measuring-a-change));
  a zmdlogs view replaying `--all` or more than ten fixtures takes the
  lock itself (viewlock.ts): the same background mode, the view a new
  process when its turn comes, so a fix made meanwhile reaches it with
  no requeue (with-lock around it: one ticket); a cached view
  over `--all` or several fixtures says its replays' minutes first, and
  the guard refuses one over 2 min in the foreground.
  measure fixes the code when queued: keep editing meanwhile;
  a fix found while a locked job waits: stop it and queue the same job
  again within 30 min, its place is kept (testlock.ts claimPlace; a measure
  with other options is another job); a measure
  whose plain entries a live ticket's whole measure of the same commit
  and readings is computing waits for it, then reads the answer cache
  (measure-queue.ts coveringPeers, at most PEER_WAIT_MAX_MS; `--no-wait-peer`
  replays at once; round 64). `efsim rules` without `--guided`, and
  `diagnose`, take seconds to a minute of one thread: no lock; `rules --guided`
  1 to 10 minutes (it walks, round 133). Minutes of
  CPU (`gear-loop`, a searches' batch: `--kind single`): `node scripts/with-lock.ts --name <job>
  <command>` (it reads the tree when its turn comes: `--at
  HEAD|worktree|<ref> [--patch f] [--set <file>:<CONST>=<value>]` runs
  the command in an at-commit copy
  made at queue time, removed after; relative paths in the command are
  the copy's: a git-ignored file or folder it names (a scratch/ script,
  scratch/r61/), the git-ignored paths a git-ignored JSON file of it
  names, and a scenario's `-zero` companion, are copied in at queue time (a path in a script's own code
  isn't: give it absolute), one the commit lacks refused before the queue;
  what it writes there under scratch/, or at a path it names, comes back
  after the run, under scratch/from-copy/ where that would overwrite
  another file (copy-outputs.ts bringBack, round 84); many short jobs from
  one call: `with-lock --each <file> --name <prefix>`, a command a line,
  each its own ticket and log, the next queued when the one before has its
  turn, `--lanes <n>`: at most n at once, where a brief gives lanes; it ends
  `partial` before the 2 h limit, and `--from <n>` runs what is
  left (lock-each.ts); `--history [hours]`: what the queue's waits were spent
  behind; `--by-kind`: by waiter kind and the kind running meanwhile;
  `--kind single` for a single-threaded job: up to three run
  side by side, and one of one thread expected under 10 min (`--expect
  <min>`, else its recorded runs) goes in the lane that starts it sooner,
  the side lane beside a long job or the main one beside other single jobs
  (lockqueue.ts jobLane, round 133: declare its real minutes); `--workers <n>` for a job of n threads, n of those
  slots, so single jobs run beside it, and one expected under 10 min goes in
  the side lane (round 72; a plain job says so; `--history 72 --what-if` plays the
  history's arrivals under the lane rule, lockqueue.ts replayArrivals); a holder past its estimate shows
  "overdue" in `--status`; a short job runs beside one other short job only once
  that one is past its estimate), one job per wrap, never a batch script, never inside
  `timeout`: a queue behind premerges and test suites (measure and
  `--kind short` jobs run beside long ones), an estimated wait on stderr
  and at the end the code it ran, its seconds and CPU seconds, `--status` shows it (and what a measure queued
  now waits, and how many tickets this worktree holds: one `--split
  commits` waits once; each measure ticket's commits; a measure with
  `--with-*` jobs queues as a long job, their recorded runs in its
  estimate, measure-queue.ts measureTicket); the queue's model is
  scripts/lockqueue.ts (testlock.ts the lock's jobs); a command under
  with-lock is spawned after its wait, so it loads the tree then;
  `EFSIM_TEST_LOCK_FILE=<file>` gives a test its own queue.
- The container can restart and kill background jobs silently: commit work
  in progress before a long run, and after a restart `node
  scripts/runstate.ts` says which run was in flight, at which code, and
  whether it finished; `node scripts/runstate.ts --where` adds the
  branch, the commits beyond main, the uncommitted paths and each run's
  output tail and EFSIM-DONE line, in one call; `--rerun` prints each
  interrupted run's command line with a new output file, to start again
  in background mode, their queue places kept as any stopped ticket's
  (`with-lock --status` lists them).
- Timing claims: `npm run bench -- "<cmd A>" "<cmd B>"` (alternating runs,
  CPU seconds and load; `--lock --at <A> "<cmd>" --at <B> "<cmd>"`: two
  commits' code in one exclusive ticket, a git-ignored script it names
  copied in; `--keep-output <dir>`; it ends
  with a `to quote:` line, the command a doc's speed claim quotes), never
  two runs at different times. Quote a ratio only where bench says
  `decided` (the pairs' 95% interval leaves 1 out, bench-noise.ts; round
  84: a locked ×0.90 of 3 pairs was a change of at most 1.3%); an
  UNDECIDED change of a few percent takes the pairs it names or the
  changed functions' times (`profile.ts --base <ref>`). A script that
  starts the CLI or a measured command passes young-generation.ts
  `youngGenerationEnv` (tests/young-generation.test.ts; round 84: a
  profile's GC read twice the CLI's). Another
  commit's code beside this one: `node scripts/at-commit.ts <ref>
  [--patch f] [--set <file>:<CONST>=<value>]` (a worktree under
  scratch/at/ with its own packages linked; `--set` as measure's,
  scripts/set-constants.ts, written as one more patch;
  a patched copy is `scratch/at/<hash>-p<patches' hash>`, never the
  plain copy smoke and verify-at use; opening a file of a copy loads this
  whole page again: read the tree's own and the patch, or `git show`;
  `--remove <dir>` after), then bench both CLIs or both test runs
  (`"cd scratch/at/<hash> && npx vitest run <file>"`); a probe or scratch
  script of this checkout against that commit's code: `--run <script> [--
  args]`. Never copy older source files over the tree for an A/B. Where
  the time goes: `node scripts/profile.ts -- <efsim args|script>` (self
  and inclusive time per function; `--children f`, `--base <ref>`: the
  base's profiles kept by commit tree and command, `--fresh`; `--read
  <dir> --lines f` prints that table alone; `EFSIM-DONE profile`); what a
  named function costs a run, a cost no profile line shows: `node
  scripts/probes/speed/repeat-bound.ts --fn <file>:<function> -- <efsim
  args>` (its calls made k more times in place; `--count`; a probe with
  counters of its own starts from speed/hook.ts; round 84); a
  speed lead's files: `node scripts/lead-files.ts --profile
  scratch/profile/<time> --split …`. A
  behaviour-preserving change to the rule driver or the timeline: per
  step `node scripts/probes/planning/rule-runs.ts --team <name> --seeds 4
  --quiet` outside the lock (seconds a team, the digests against the
  base's), and at the end `node
  scripts/with-lock.ts --kind single --at worktree node
  scripts/probes/planning/rule-runs.ts --base <base> --all --zero
  --check --quiet` (both sides, every "all" digest side by side,
  a difference named by part (play, check), the CPU of each part
  and the play's µs per landing, the one a speed round quotes; round 84),
  or the whole proof in one ticket: `npm run measure --
  --base <ref> --with-smoke --with-team-ab <ref> --with-identity <ref>
  --with-rule-runs <ref>`.
  Game-data questions: `efsim gamedata tree <id>` (`--path` for one
  subtree, `--version <v>` / `--against <v>`: a kept version's file, the
  lines two versions' trees differ by), `who <id>` (a tag's number too,
  `who -- -438154626`: its applyTags and tagQuery places), `find <type>`; whether the source has a file at
  all, fetched or not: `node scripts/data-ls.ts <text|glob>` (`--show
  <path>` prints one; never `git -C data/…`). A file not fetched, without
  network rights (`efsim gamedata enemy` counts an enemy's unfetched
  files and names their globs): `node scripts/data-ls.ts --show <path> --local` ("not
  local" names the glob to ask for).

Hold-out logs live in `fixtures/holdout/`: never open, list or grep it
(`.ignore`, fixtures/.ignore and tests/snapshots/.ignore keep ripgrep
out from any root, several roots included; `grep -r` needs `--exclude-dir=holdout
--exclude='*holdout*'`; a glob over `fixtures/*/` reaches them: name
`fixtures/pending/` or go through devFixtures),
nor diff or open `tests/snapshots/log-verdicts-holdout.json` (their verdicts;
`scripts/accuracy.ts --compare` gives the aggregates), nor list or open
node_modules/.cache/efsim/zmdlogs/ (every cached battle's raw detail,
the hold-outs' too: `efsim zmdlogs raw <fixture>` (the cache only;
`--fetch` downloads an uncached battle; `--lanes`: its lane
types, sources and targets, and with a fixture its buff lanes against
its listing, zmdraw.ts buffLanesAgainstListing: they agree but for
buff_common_affixes_combo_trigger and a few keys; `--from/--to <s>`: a
time window) reads one development log's;
scripts/bash-guard.ts refuses a command naming that cache,
fixtures/holdout or the verdict snapshot (but a grep or rg alone whose
files are all source files, the name in its pattern), but an excluding pathspec
(`':!<path>'`, `--exclude=<path>`),
`git add`, a quiet commit or a checkout). Git names files too:
after a commit that touched `fixtures/holdout/`, no `git status`, `git
diff --stat|--name-only`, `git show --stat`, `git log --stat` or `git
merge` with its diffstat over it without `-- . ':!fixtures/holdout'` (or
`--no-stat`, which the bash guard requires of every `git merge`;
tests/slow/pending-costs.json keys a hold-out by a hash,
`node scripts/pending-costs.ts --rekey` after a merge conflict there,
but its git history names hold-outs: never `git diff`, `show` or `log
-p` over it, which the bash guard refuses before its rekeying); `npm
run merge` and premerge print hold-out paths as a
count only. A script's git grep, status, diff, log, ls-files or show
over "." spreads scripts/holdout-paths.ts HOLDOUT_PATHSPECS after it
(tests/holdout-paths.test.ts; round 68). A branch's hold-out reach before a merge: `node
scripts/runstate.ts --holdout-reach <branch>` (counts only). A tool's
hold-out output is aggregates only: never a
hold-out's change split by cast, skill, operator or rule kind, hashed or
not (round 20; the friction backlog's "Declined" section carries it).
`efsim zmdlogs list [--with <operator>]` lists the development logs.
Before importing a log: `efsim zmdlogs screen <battle id…> [--fetch]`
(the "Choosing logs" checks; a hold-out refused unread, no account named;
its "roster" check flags an entry shaped unlike the others: fit its build
with `zmdlogs fit-build --levels`). A log refresh is docs/accuracy-plan.md
"Choosing logs"'s sequence: `efsim zmdlogs candidates --fetch --version <v>
--budget <n> --since <date>` (a new operator's, `--with <op>`; a 404
there, no profile list yet: the version alone, her rosters read from the
export screens, batch 6), `zmdlogs screen --export <id…> --fetch`,
`zmdlogs screen <id…> --fetch`, `zmdlogs import <id>` (from the cache, into
fixtures/pending/, then its several-targets screen (a kill short of the
end beside status twins or a total over Max HP: mark the fixture
`severalTargets` before any check is read) and its offsets screen: a
candidate the round doesn't fit goes on the fixture's `openOffsets` with
why, no code edit; the fixture's hand-written fields: `node
scripts/fixture-fields.ts <fixture> <spec.json>`; the first-checks
table: `node scripts/first-checks.ts [--from <measure dir>]
<fixture…>`), `node
scripts/holdout-split.ts draw --seed <date> <new fixtures…>` before any
check is read (two counts), then `snapshots:update` (it runs the tests over
every development log when one is new).

Reviews (the owner, 2026-12-22; [docs/review.md](docs/review.md)): the
lean core, a new engine mechanism, a shared format or a rewrite across
subsystems has its plan reviewed by a fresh agent before the code; those,
a changed engine rule, a kit with a new feature and a shared script have
their code reviewed by another before the final premerge. Would a test
notice a rule broken? `node scripts/faults.ts <faults file> -- <test
files>` (edit.ts blocks, each alone in a copy; the core's Rust: `node
scripts/lean.ts break`), before a new mechanism's review. A brief says
which of the two its round needs; the hand-back lists the findings and
what became of them. Kits within the features there are, rule lists, docs
and probes need neither.

The lead: at a round's start, run `npm run measure -- --at <base>
--unaided` once (background mode), and from a clean checkout at the base
`node scripts/identity.ts --base <base> --full` (background mode: every
log's identity answer at the base kept, so an agent's identity against
the base hashes its tree's side alone; round 71), so every agent's first measure reads
the base from the answer cache (round 34: 383 s of lock per agent
otherwise; `--unaided` keeps the development logs' unaided runs, about
3.5 min of workers, for `zmdlogs unaided --all --kept-from <base>`, and
a later `measure --unaided` compares each side, variant and `--split`
part by fight, operator and held combos (unaidedab.ts unaidedAb, the
view's `--against` pairing too, round 71; an unaided-only run a short
job, round 70, priced by its kept seconds, `zmdlogs list --costs
--unaided`);
`node scripts/answer-cache.ts --count --at <base>` counts what is kept), with a
`--variant` for each reading a brief's "before" number reads (round 59:
the `shut` count took an agent a 35 min measure of the base); a speed
brief's file list comes from a base profile (`node scripts/profile.ts`,
then `node scripts/lead-files.ts --profile <dir> --split …`; round 57:
the profile led into landing.ts, events.ts, buffs.ts and actions.ts,
none of them the brief's; GC's feeders by allocating function, and a
function's self time by line: `node scripts/profile.ts --alloc` and
`--lines <function>` (round 66; a rule run alone in-process:
scripts/probes/planning/allocations.ts); it cites docs/design/rules.md "Hot-path
shapes" before a record's shape is proposed, round 58); a brief
quoting measure's tables quotes that run's (round 36: a brief's kind
shares were older code's). Check a worktree's first commit is the
base (round 36: one came up before it). A stage lead whose enemy's
BuffData isn't fetched (`node scripts/data-ls.ts <short name>`) names
the glob in the brief, fetched first (round 37: Tower 19's boss), and
names the enemy as `efsim gamedata enemy <fixture>` prints it (round
41: f574's is Woodcraft Slugs, not the babyents). A
brief that calls a logged hit a recorded burst checks it with `efsim
zmdlogs record <fixture>` first (round 41: e82d's 9.12 s final was a
fallback at the expected crit; the recorded burst was the capped
11.11 s killing blow). Name
the round's number (`node scripts/journal.ts round`: the last one in
use, a one-off task's brief too, round 84) and
the base commit (or branch) in a sub-agent's brief (check
each accuracy lead first: `node scripts/lead-status.ts <id@time|words>…`
says whether docs/open-problems.md marks it fixed, open or both, and the
tests citing it, "a live lead" first; with several leads the sections
and journal entries naming most of them first, each list capped,
`--all` whole, round 68; a theme
a friction brief adds beyond the reports names its episode), and
the files each parallel agent is expected to edit (`node scripts/runstate.ts
--touching` lists what other worktrees' branches changed so far, and
`--touching <file>:<function>` the branches that moved, deleted or edited
that declaration, and main's move of it, round 72; `node
scripts/lead-files.ts <fixture id|operator|word>…` the code files earlier
commits naming a lead changed, and first the file and declaration that
own each kind of rule its words name ("a status's own hit" → status.ts
OWN_HIT_SEES: docs/lead-families.json `kinds`, a test keeps each
declaration its file's; round 64), in `--split`'s may-touch line when
no agent holds it (`--command <name>`: a CLI command's
module and the sources it imports, by family; `--split` ends with the
may-touch line every brief pastes as it is; `--functions`: the functions;
`--record state[:<field>]|probe[:<field>]`: the files an engine record
passes through, for an engine-record point, `kept[:<kind>]` those of a
record kind measure keeps for a view, `ticket[:<field>]` the test
lock's Ticket (the jobs whose runLockedAsync / holdLock calls make it),
`type:<Name>` a sub-record other records hold (ChainStep: its
declaration, its holders, the files reading a holder's field by its
word, every file naming it, where a field-by-field copy names its type;
with its holder's `state:<field>`, round 70; a spec or scenario record's
new field too, EnemyActionSpec: context.ts reads `.enemyActions` without
the type's name, round 73),
a field's writers first (the brief pastes it, not the report's Files
line; another shared record's brief names its writers by a grep, round
68); `--files-line "<line>"`: a
report's Files line against the checkout, a package named alone or a name
declared elsewhere flagged, as `friction.ts size --files` prints; a brief
shares one function as "may touch with a note", as it does logcasts.ts
and buffreplay.ts) (and by family: replay, placement, check,
holds, views, timeline), so a split by files sees where the causes
tend to live; a brief lists files, never a family of them ("the replay
modules": `node scripts/lead-files.ts --family <name>` prints one; `--split
<agent>=<files|family:x|~file>,…` (`~file`: may touch with a note; a
CLI command module two agents may add options to prints "SHARED CLI
module": both briefs name each agent's new option names, round 71)
flags a lead whose earlier fixes touched two
agents' files: SHARED; it also prints per term the source files no agent
holds: a question-first brief lists those as "may touch with a note" for
every agent, and `--split` also prints the replay and placement
families' files no agent holds: every brief lists them as "may touch
with a note" by default; split it by question, or name the shared hot files,
logcasts.ts or buffreplay.ts, in both briefs as "may touch with a note":
an edit there is one function, committed alone, its message naming the
other agent; of two commits that depend on each other, the one valid
alone first, an importer repointed to where a name already lives, the
removal after: the guard refuses a commit dropping an export a changed
file it leaves out imports at HEAD, bash-guard.ts droppedExportRefusal,
round 71); where
the cause is unknown, split by question; a fix in
another agent's file goes back as a measured diff in docs/tried/, "held
back", for the lead to apply after the merge), and
merge with `npm run merge -- <branch>…` (`node scripts/test-inputs.ts
--merge <commit>` / `--merges <base>..<ref>`: what a premerge at a merge
runs again, and why) (one or a batch; rebuilds the
journal, keeps both sides of a Markdown file where each only added lines,
naming it to read; an agent's `git merge --no-stat main` stopped at
conflicts gets the same from `npm run merge -- --resolve`, round 84;
saves the tests related to code both sides changed for `npm run
merge -- --tests` (background mode, 2 h, `EFSIM-DONE merge-tests`), says when
snapshots need `npm run snapshots:update`: once per batch). A round's
branches merge as one batch once each passed its premerge, and an agent
merges main once, at its end, right before its final snapshots:update
and premerge (round 36: 1585 min of lock waits in 24 h, mostly premerge
and snapshots suites run again after each merge of main; a merge where
both sides changed engine or data code runs every test file again).
Once a
branch's merge is committed and tested (its premerge passed, the merge's
related tests passed, pushed), remove its worktree and the `scratch/at/`
copies inside it (`git worktree remove`; the branch stays), so finished
worktrees don't fill the disk (the owner, 2026-11-26: 66 of them, 28 GB).
First check that every rule list and scenario behind a table of its docs
is committed (examples/variants/): its scratch/ goes with it (round 88).

## Friction reports

A branch's CLAUDE.md lines (CLAUDE.md is the lead's) go in
docs/for-the-lead/<slug>.md as scripts/edit.ts blocks (its README):
`node scripts/check-links.ts` takes a stale CLAUDE.md citation such a
block replaces as proposed, not failing (`--propose <slug>` writes the
block), `npm run merge` names the file, and the lead applies it with
`node scripts/edit.ts` and `git rm`s it (round 58). A report point that
is a search, a new rule or anything measured carries a `**Weight:** n`
line, which `friction.ts size` counts (round 58).

When a sub-agent finishes a task, resume it once more and ask for a friction
report: structural problems in the code design, repository, docs or tools
that slowed it down, and how to make future agents' work easier, written to
[docs/friction/](docs/friction/README.md) (format and the request to send
are there). When about five unprocessed reports have collected, launch one
sub-agent to read them, deduce the overall improvements and implement them,
then move the reports to [docs/friction-done/](docs/friction-done/README.md)
(docs/friction/ only holds what still needs doing). More than about 15
numbered points, the reports' and the backlog's (`node scripts/friction.ts
size`; an engine state or record point counts as two), are two rounds (at most 12 weighted points an agent:
`node scripts/friction.ts size --split <agent>=<refs>`): split them by the reports' Files
lines (`node scripts/lead-files.ts --split`), one agent each, every
agent committing each point before the next; the paperwork (the new
backlog, the outcomes, the summary, the round's journal entry) is a
fresh agent's once the round's branches have merged, each branch still
writing its own journal entry (docs/friction/README.md step 5; round
64: round 62's paperwork agent ran its context out right before it). A tooling round may add
a snapshot key that only describes, when snapshots:update says "keys added
only" and "No log's verdicts moved"; its summary names the keys. The new
backlog: `node scripts/friction.ts carry <backlog> <n,…|none> --title
"<its title>" --lists [--park <n,…>] [--unpark <words>]` into the new
backlog's file (`--unpark`: a parked point a new report hits, its full
text on stderr; `--title`: its title and a Task placeholder line, which
`summary --backlog` replaces with its draft; round 70). A round's commit messages name the
report's point by its slug ("the round-31-arcane report point 2", "round
29's own report point 1"): `friction.ts outcomes … --commits
<base>..HEAD` fills the outcomes' "done (<hashes>): <subjects>" from
them, each after the agent whose merge brought it (`--agents
<branch>=<letter>,…`), and `friction.ts summary <reports…> --commits
<base>..HEAD --agents … [--backlog <new backlog>]` drafts the whole
round summary (the reports read, every point to group into causes,
"What changed", a checks line per agent to fill from its hand-back's
final checks, what's left): both drafts to edit (a commit of docs alone,
a branch's journal commit, is left out of a point a code commit names;
round 70), then `friction.ts outcomes --apply <the edited printout>`
appends each section to its report, all or nothing (round 70); `friction.ts
move-links <reports…>` names the links their move breaks (the roadmap's
friction line), fixed in the move's commit. Every agent's hand-back
ends with its final checks' line (docs/friction/README.md step 5).

## Data and reference code

- Game data comes from the submodules under `data/` (a node's `$type`
  by `nodeType` / `isNodeType`, @efsim/data: both shapes); see
  [data/README.md](data/README.md). Don't copy their data into this repo.
  The submodules pin the newest kept version; older kept versions sit in
  the pins cache (node_modules/.cache/efsim/pins/), fetched by `node
  scripts/fetch-data.ts`.
- Existing simulators under `reference/` are a starting point; see
  [reference/README.md](reference/README.md) for what each licence allows.
  `reference/Endaxis` has no licence: read it and compare outputs, but never
  copy its code.
- Web sources: follow the terms summarised in
  [docs/data-sources.md](docs/data-sources.md#licences-and-terms-in-short).
  Lookups are fine (including the Talos Wiki API); no scripted mass
  downloads or anything that puts undue load on a site. If a mass download
  really is the only option, ask the owner first. Use a descriptive
  user agent. Track hosts in [docs/network-allowlist.md](docs/network-allowlist.md).
