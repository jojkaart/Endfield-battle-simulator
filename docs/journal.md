# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 323 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-07: Friction round 58, agent A: the lock, bench and the test-time tools

Goal: the round-57 speed and test-time agents lost about 90 and 40 minutes of queue to locked jobs that read the
tree when their turn came; the rest of agent A's points were the test-time tools (bench, premerge's records, the
replay memo's trace). Base 37962eb, tooling only: no verdict moves.

Done:
- `with-lock --at <ref>|worktree [--patch f]… [--keep]`: an at-commit copy made at queue time (at-commit.ts
  `pinCopy`, a directory of its own per job, removed after, a signal included), the command run there; a plain
  with-lock command says at queue time, when a wait is expected, that it reads the tree at its turn. bench takes
  `--at` / `--patch` per command, `--lock` (one exclusive ticket after its copies), `--keep-output <dir>`, a stderr
  line per run and `EFSIM-DONE bench pass|fail|killed` (done-line.ts).
- rule-runs.ts `--base <ref>` (both sides, digests side by side); measure `--with-identity <ref>` and
  `--with-rule-runs <ref>` in measure's ticket (a note to agent B: measure.ts's --with-* options only).
- profile.ts keeps base profiles by the base's tree and the command (`--fresh`, `--base-from`).
- premerge's step rows carry the commit, the verdict, the timeouts and a re-run mark; test-times reads the trend
  from them (a crashed run left out). A hold expected in two minutes or less queues as a short job, named files
  estimated from their own latest times.
- vitest-progress names a file's slowest test past 40 s; `EFSIM_REPLAY_LOG` (replaymemo.ts) and `test-times
  --replays` count the replays per test file and fixture, hold-outs summed; BuffReplay's doc comment says a replay
  belongs to its fixture object.

Decisions: a pinned copy gets its own directory rather than scratch/at/<hash>, so removing it never pulls smoke's or
another ticket's copy from under it. rule-runs imports at-commit by namespace: it runs in an older base's copy too.
premerge's `--slowest` was already test-times' slowest tests (round 57): not built again.

## 2026-12-07: Round 57 agent D: the test suites' time

Goal: the first periodic review of the suites' time (the owner, 2026-12-07): premerge's default suite had grown to a
median of 18.6 min, the logs suite to 12.7 min (12-06), and only timeouts had ever split a file. Behaviour-preserving.

Measured (base 525a2a9, each suite alone under the lock; docs/design/tests.md "The suites' time" has the tables): a
replay (logBuffReplay) was 3036 of the default suite's 3960 file-seconds, and 917 s of it repeated a replay of the same
fixture and readings made earlier in the same worker (408 s inside one file). The logs suite is the pending shards
(one check per log, 1878 of 3941 s), log-cases and three planning searches.

Done:
- packages/logs replaymemo.ts, on in both suites (tests/setup-shared-data.ts; the logs suite now shares a worker's
  modules as the default suite does): readLogFixture keeps one deep-frozen fixture per unchanged file, placeHits' plain
  form and logBuffReplay without a trace or probe answer the same object for the same frozen data, fixture object and
  readings (16 kept). Off in the CLI and measure's workers. `EFSIM_REPLAY_MEMO_CHECK=1` fingerprints each kept answer;
  both suites passed under it, nothing changed a shared answer. The default suite: wall 1142 → 784 s, CPU 3624 → 2505 s
  (×0.69, a paired bench at load 3.8); the logs suite: wall 869 → 877 s, CPU ×0.94 (its busiest worker's chain is a
  shard and log-cases). identity --base 525a2a9: the same.
- check-crits' two d572 cases (~45 s each; one timed out at 66 s at the base) to tests/slow/check-crits-cases.test.ts.
- scripts/test-times.ts: premerge's whole runs' median per day per suite, each file's and test's latest premerge time
  (vitest-progress.ts writes efsim-test-times.jsonl when EFSIM_TEST_TIMES names the run; premerge sets it; a hold-out
  log's tests only summed), and a flag when a suite's last five runs after the review grew by a quarter over the review
  (docs/test-times.json, `--reviewed`); premerge prints the flag after its table.

Decisions: the memo keys a fixture by identity, not content: a replay's maps key LogHit objects, so a replay made from
one read of a log answered another read's hits wrongly (bdf2's Corrosion test lost its matches); sharing the read
fixture (frozen) gave the identity back. A disk cache shared across workers was ruled out (a replay holds closures);
measure's answer cache in the pending shards too (a test trusting a cached answer of its own code). The logs suite's
wall needs less work in its longest chain, not a memo.

Left: search-loop.test.ts (one ~170 s searchLoop at its top level: the default suite's slowest file, planning's speed),
the logs suite's search CLI tests; the review's minutes in docs/test-times.json are premerge's medians before times the
paired ratios (12.8, 13.8 min), to be read again against premerge's runs after the merge.

## 2026-12-07: Round 57 agent B: the owner's teams under the oldest-first order

Goal: re-tune the example teams' rules lists under `combo-queue` `queue` (round 55: one press fires the oldest
icon up), write the Kay team's page, correct the pages' team-order lines, and check round 55's reordered examples.
Base 525a2a9; simulation only (no log check read).

- **The losses were the lists', not the order's.** `efsim diagnose` on the Kay team: Liino's combo lit 65 s of 300
  and never pressed (neither Typhoeus list had a rule for it; under `free` an unpressed icon cost nothing), so her
  icon held every newer icon behind it; Kay's combo sat lit and unused 79 s. "Liino's combo when lit": Kay team
  +15.4% ± 2.0 (screen), Perlica team +13.26% ± 1.28 (seeds 1–16). Ink Melt's "Si's battle skill, then Laevatain's
  combo" started its first press behind an older icon and the rule driver fired nothing else until it ran out:
  guarded by "no other combo lit" with a bare Laevatain combo after it, +13.12% ± 2.37 (seeds 1–8, 300 s).
- **Guided searches** (objective across starts): the Kay team kept Arcane's battle skill out of the Stagger rule and
  Liino's ultimate at 70% Stagger (+10.76% ± 0.79 on fresh seeds), then by hand Kay's ultimate on a Stagger
  (+4.39% ± 0.74: it had sat ready 116 s of 300); the Perlica team a Corrosion setup and Typhoeus's flight waiting
  for Electrification (+4.64% ± 0.67; the hold alone +0.17%); Ink Melt Si's and Laevatain's ultimates together and
  no Twilight battle-skill press (+5.12% ± 0.95; the search's "only if it shows Battle skill" never held in
  Twilight, so the example drops the rule).
- **Combo priority:** 24 orders per team on the lists with Liino's combo or Ink Melt's guard (before the guided
  searches), 8 seeds, both starts: none beats team order beyond the noise (Kay best +0.49% ± 0.30, Perlica +0.78% ± 0.81; Estella's three best of round 55 worse on fresh seeds). No
  example carries a `comboPriority`.
- **Numbers (32 fresh seeds 1001–1032, 300 s, sustained DPS (sd), full energy / from zero, the lists at 525a2a9
  → round 57):** Kay team 72,224 (2,767) → 95,216 (3,513) / 68,090 (2,762) → 97,491 (3,044); Perlica team
  58,979 (2,214) → 68,774 (2,515) / 58,527 (1,879) → 69,950 (3,431); Ink Melt 55,795 (2,671) → 66,722 (3,295) /
  55,517 (2,890) → 66,406 (3,568); Estella's list unchanged, 63,953 (1,544) / 61,009 (1,568). Each is above what
  its old list played under `free` (round 55's base). The lists are harder to learn (complexity Kay 63 → 76,
  Perlica 60 → 78, Ink Melt 47 → 60).
- **Round 55's reordered examples:** ink-melt-zero takes `repair --reorder`'s rotation from the pre-55 timeline
  (2,767,571); antal-focus moves the swap before Antal's combo (618,160 → 722,808); the others kept.
- **docs/teams/typhoeus-arcane-liino-kay.md** new (Kay's build a placeholder; `efsim gear --rules` on the guided list:
  the placeholder within 0.2% of the best loadout). Each page's team-order line now says order matters only for
  icons that come up together (and Si's slot-1 read in Ink Melt).
- **Dead ends:** guarding the Kay team's rule 6 sequence (Kay's ultimate, then Typhoeus's combo) −1.10% ± 1.47;
  the Kay team's guided edits on the Perlica list (−16%, −1.4%); guarding all three Ink Melt sequences +4.9% only.
- **Open (simulation):** the rule driver's `combo` cue is lit while an older icon holds the combo back; checkRuleRun
  calls Arcane's combo a cut of her `gloompurger_array` where the array goes on into `gloompurge_arcana`, so
  tests/policy-stepping can't take the Kay team (open-problems "Time gates", after item 9).

## 2026-12-07: Round 57 agent A: combo windows against icons

**Goal:** class the development logs' combo presses that came with an older icon up (236 of 603, open-problems
"Time gates" item 9) by the replay's windows, fix the mechanism class if the scoreboard agrees, and find the Sign
source Typhoeus's nine test-127 presses lack.

**Done:** scripts/probes/timing/combo-order.ts names each press's least explained older icon and its class
(inside this press's slow-down, opened inside its cooldown, other; world frames read from the slow-downs), and
leaves out Camille's Hunter Pursuit, which has no window and had set her ready frame to 0 (236 → 235). The classes:
90 the placement's order inside one slow-down or logged ms (the log's cast events put the older press first or
together in 27 of 28 pairs: not a window question), 87 an older icon from a trigger inside its combo's cooldown
(19 operators, 37 fights: a mechanism), 58 others (Liino's stance windows 17). Kept or refreshed windows are no
class. combo-window-cooldown `shut`, the mechanism's reading, measured beside fccd520: plain unchanged (development
87.4%, hold-outs 76.1%), mean |damage error| 2.5 → 2.4%, gates' order line 231 → 167, but shut presses 20 → 67
(development) and 10 → 26 (hold-outs); the teams lose 1.6–11.6% of sustained DPS under it (team-ab --variant).
Typhoeus: no Sign source is missing; each of the nine presses lies inside the window of a Sign at 8 from her
cooldown's last 0.2–7.3 s, and test 127's Signs came early in the cooldown, so it rules out only `ready`.

**Decisions:** the default stays `trigger` (and typhoeus-combo-kept `trigger`): the logs disagree with themselves,
87 presses against 47, and the scoreboard doesn't move. In-game test 128 (a trigger in the cooldown's last
seconds, Arclight or Typhoeus) is ready and first in the queue; its answer moves every team's numbers.

**Dead ends:** a full scan of the in-cooldown windows the presses `shut` closes sat behind the lock for over an
hour and was stopped; the docs quote an eight-log sample (12 presses, trigger 0.03–2.0 s before the replay's
cooldown end, 6 pressed before it).

## 2026-12-07: Round 57 agent C: the simulation's speed, part 2

Goal: a faster simulation for team runs (the owner's rotation searches and team comparisons), behaviour-preserving, on
525a2a9, beside agents A (combo windows), B (the owner's rule lists) and D (the test suites' time).

Profile first (`node scripts/profile.ts --base 525a2a9`, unlocked, 4 seeds): on the owner's team at the base,
playRules 11.10 s of 15.73 s sampled; advance 37.5% (landHit 24.4%), runTriggers 11.6%, cueHolds 11.6% (ultimateReady
9.1%), nextChangeAfter 11.3% (spCostAt 6.0%), situationAt 9.2%, buttonSkill 8.3% (skillAvailable 7.4%), GC 15.8% self.
On the Kay team: playRules 23.22 s of 27.57 s; cueHolds 5.10 s, skillAvailable 4.81 s, situationAt 4.61 s, startsNow
4.23 s, spCostAt 2.31 s, advance 9.28 s. `gear --rules` (Estella, 2 seeds, 1 pass): diagnose 64%, advance 51%.

Dead end first: the brief's lazy `situationAt` as an object literal of own getters (spread-safe: a spread reads them
all) made the run slower (15.73 → 16.58 s sampled): V8 builds a literal with accessors property by property, about
2.1 µs each against 31 ns for the eager literal and 8.5 ns for a class with prototype getters (a scratch
microbenchmark). Kept as docs/tried/2026-12-07-situation-getter-literal.diff.

Done (every commit one function where the file is another agent's or nobody's, named in its message):
- situation.ts `decideAt`: a predicate decided on a LazyContext (prototype getters, computed when read), only where
  the context never leaves the call: skillAvailable (timing.ts, a note to A). situationAt gathers its buff lists in
  one pass (the same lists, order and keys).
- policy.ts: the combo and ultimate cues answer false before buttonSkill when none of the button's skills could be
  lit (cooldown, window; the least energy cost, kept per panel).
- wake.ts nextChangeAfter: the button skills' costs kept per panel, the SP cost attribute read once per operator
  (resources.ts spCostExtraAt / spCostWith); buffs.ts buffAttr 0 at once without the attribute on any buff;
  resources.ts maxEnergy kept per context.
- actions.ts runTriggers (a note to A; not openCombo): the triggers indexed by the event types their `on` can match
  (events.ts onEventTypes, tests/trigger-index.test.ts), and a trigger's evaluation context built only when it reads
  one.
- drivers.ts applyNow: the event stepping's press skips earliestStart, which startsNow has just answered;
  landing.ts landHit hands damageOptions its own situation (it worked out one it threw away).
- rule-runs.ts `--all`: every example list.

Sameness, all at 75469e6 against 525a2a9: rule-runs `--zero` on the four example lists (full and from zero), every
"all" digest the same (CPU 43.13 → 26.17 s); team-ab "unchanged" (every team's own fight); smoke passed; measure: no
log's verdicts moved, every group unchanged; identity: 0 of 100 development replay records differ, hold-outs 0 of 29
(a count), the compiled data the same.

CPU seconds (`npm run bench`, one worker, at-commit copies of both): the owner's team's 32 seeds 48.79 → 31.38 s
(×1.55); the Kay team's 32 seeds 107.54 → 60.97 s (×1.76); `gear --rules` (Estella, 2 seeds, 1 pass) 459.70 →
256.38 s (×1.79). After: playRules on the owner's team is advance 45%, landHit 28%, runTriggers 10%, GC 11%.

Not done (would change nothing but is a bigger change): the simulation itself is what's left (advance about 45% of a
run, landHit 28%, GC 11%); triggerSituation's eventOperator as a lazy context (about 1%: it would leave the call). No
speed-up found that would change a result.

## 2026-12-07: Round 56 agent C: CLI tools and the paperwork

Goal: friction round 56, agent C's ten points (base ab276f8): the CLI tools, measure's shut-press list, a kit-test
helper, docs and test messages; then the round's paperwork after A's and B's merges. No number was to move.

Done, a commit each (the round summary, docs/friction-done/2026-12-06-round-56.md, lists the hashes):

- `efsim repair --reorder` (packages/cli/src/gear.ts reorderRotation). At the first failing step it tries a drop, a
  later start, a later step before it, and the step before an earlier one. Each try is scored from a shared prefix
  state, and the best is taken while it beats the total. ink-melt-zero gives 2,767,571, against plain repair's
  1,869,469 and the hand repair's 2,766,448; antal-focus 722,808 against 618,160. `repair --priority [--write]`
  plays every comboPriority order.
- team-ab's teams are every examples/ team with a rules file (four), and a `--team` that leaves out a changed kit's
  team says so.
- tests/helpers/rotation.ts playRotation names the step that can't start and the readings it plays under. Five kit
  tests use it.
- tried.ts: the help says `--commits HEAD..<x>`; `new --kit-edit`. kit-edit.ts takes `[*]` and `[?f=v]` paths.
- gear `--keep` takes names; `--also none` works and a missing file is refused.
- measure lists the development combo presses whose window turned. It reads the kept gates records; the key is
  measure.ts's own, so gatesview.ts was untouched. Under the round-55 Typhoeus diff: 00ae 75.23 and 94.23 s, fc63
  99.03 s turned shut.
- docs/design/assumptions.md ends with `# Kit assumptions`, where assumptionNotes now stops.
- fixture-data's scan accepts a hand-off to a function that starts with fixtureData, and its message names the
  accepted forms.
- A friction README line. `assumptions --readers` marks a simulation-only reading (B's carry).

Decisions:

- The reorder tries no variants by default and has no cap on repairs. Variants gave worse totals, and a cap of 8 lost
  ink-melt's best move. Typhoeus took 230 s before the shared context and prefix states; it is still the slowest.

Paperwork: six reports and round 54's backlog are in docs/friction-done/ with their outcomes. The new backlog is
docs/friction/2026-12-06-backlog-after-round-56.md: points 1–2 carried whole, point 3 is smoke's part of the
round-55-typhoeus-team point 3, and the accuracy list gains the first-target landing phases. The roadmap's friction
line is updated. The three round-56 reports stay open for the next round.

Final checks after main's merge (b7f2a71, A's and B's branches): snapshots:update said every group unchanged and "No
log's verdicts moved", and left the snapshots and docs/accuracy.md byte-identical; premerge passed ("ready to merge
into main").

Problems: landing-value-readers flagged the reorder's `.exact` sum two commits late. I had run only repair.test.ts
for that commit; lint:changed would have caught it. The context ran out once before the paperwork. Both are in
docs/friction/2026-12-06-round-56-cli-paperwork.md.

## 2026-12-06: Round 56 agent B: engine records and views

Goal: friction round 56, agent B's eight points (base ab276f8): engine records, the readings' reach and the log
views. No number was to move.

Done, a commit each:

- EngineAssumption.simulationOnly: combo-queue is marked. tests/assumption-readers.test.ts fails when a log's whole
  check reads such a reading. The test uses e82d, 0.8 s; the brief's c77c took 85 s.
- The search's key rules (STATE_KEY, SCHEDULED_KEY, BUFF_KEY) moved from planning/search.ts to timeline/statekey.ts,
  beside their records. `lead-files --record scheduled` names them for a Pending* or ActiveBuff field.
- `gates --openers`: a refusal names the sibling trigger that took the same event at the same frame. This uses a new
  engine record, TimelineState.triggerFirings (WatchedFiring), recorded only for watched triggers.
- docs/design/timeline.md has a table of which landing phases read only the first target. tests/target-statuses.test.ts
  pins it with a synthetic two-target run. Those phases go to the backlog's accuracy list; fixing them would move
  verdicts, so they were left.
- TAILCUT says when a cut whiffs (BuffReplay.tailCuts `whiff`, decision detail `whiff`).
- `stack --at-cast` prints `{path: …}` when the cast's consumer of the stack sits on a part its jumps skip.
- BuffReplay.kitWindows takes a KitBuffKey and throws on an id without its owner.
- BuffTrace.cause (replayrecord.ts StepCause): gatingview.ts stepKind switches on it instead of a regex on the
  printed words.

Checks: smoke passed and team-ab printed "the same" after the record points. Identity at the end: 0 of 100
development logs differ, hold-outs 0 of 29, compiled data the same. snapshots:update: "No log's verdicts moved".

Problems:

- split-module.ts refuses a target in another directory, so the statekey.ts move was done by hand.
- CLAUDE.md cites "planning/search.ts STATE_KEY", so doc-links fails on this branch. The lead fixes that line at merge.

Both are in docs/friction/2026-12-06-round-56-engine-records.md.

## 2026-12-06: Round 55 combo order: oldest icon first

Agent D of round 55. Goal: the owner's answer to [in-game test 126](in-game-tests.md#test-126) (one press of the
shared combo key fires the oldest icon up; icons that come up together by team order, which the game's combo
priority setting changes) as the simulation's rule, the log check unmoved.

**Done.**
- Engine assumption `combo-queue` defaults to `queue` (packages/engine/src/assumptions.ts). A tie (the same
  queueFrame) now goes by `TimelineScenario.comboPriority` (new, optional: the game's setting, operator IDs first to
  last, the unlisted after in team order), else team slot order (timing.ts comboRank; windowsAhead). createContext
  refuses a priority naming an operator outside the team or twice; the scenario schema, readScenario and scenarioDoc
  carry it. `free` and `stack` read no tie order. tests/combo-queue.test.ts: oldest first as the default, a tie by
  slot order, a tie by the priority (which never puts an older icon behind), the refusals, `free` / `stack` unchanged.
- **The log check:** identity at eea9c69 first said c77c differed: the replay's button-variant and kit-gate checks
  reach gatesFrom through earliestStart (Typhoeus's combo_skillfloating at 135.13 s SKIPped instead of MADE, ten
  INSIDE lines). windowsAhead now orders nothing in a replayed fight (TimelineContext.replayed): the log decides the
  presses and the replay's windows aren't the game's icons. Identity after: the same for every log (0 of 100
  development logs, 0 of 29 hold-outs).
- **Examples:** six stopped playing (a combo waiting behind an older icon until its own window closed). Each by the
  older icon's combo first where that plays (antal-focus 625,771 → 618,160; endministrator-crystals 291,040 → 330,159;
  ink-melt-zero 2,856,415 → 2,766,448), the combo priority (si-laevatain-liino-gilberta: Si, Gilberta, Laevatain:
  Gilberta's and Laevatain's icons come up together; total unchanged, 2,658,064), or a reorder with efsim repair's
  later starts (typhoeus-arcane-liino-perlica 5,447,772 → 5,584,023; its zero companion 4,861,534 → 4,332,014, no
  priority better). A scratch search (each failing step moved later, or a later step moved before it, then repair)
  beat plain `efsim repair` everywhere it differed; each description names both. Antal's swap moved before Gilberta's
  combo gives 716,721: the old rotation missed it (not taken: not a repair).
- **Kit tests:** five files' hand-made rotations press a combo with an older icon up (the Endministrator's sealed
  opening, Pogranichnik's Da Pan paths, Yvonne's Navigator, Aspirant on Estella, Antal's Lift repeat): they pin
  `free` with why, being about kits. The Endministrator example's P2 check reads Estella's next basic attack (her
  combo now comes before the battle skill).
- **Team numbers** (team-ab against eea9c69, 32 seeds from 1001, sustained DPS, full / zero energy):
  Estella-Si-Akekuri-Arcane +0.25% / +0.90% (63,794 → 63,953; 60,466 → 61,009); Typhoeus-Arcane-Liino-Perlica
  −0.30% / −1.12% (59,154 → 58,979; 59,188 → 58,527): within one to two standard errors (sd 1,500–2,200 over 32
  seeds: a standard error near 0.6% of the mean). The owner's other team, Typhoeus-Arcane-Liino-Kay, loses
  clearly: −4.37% / −7.90% (75,524 → 72,224; 73,932 → 68,090; Kay's share 20.3% → 17.4% at seed 1001), and Ink Melt
  −8.99% / −5.07% (61,306 → 55,795; 58,483 → 55,517). Their rules lists were written under `free` ("combos when
  lit"): a press now waits behind an older icon, and its own window can close meanwhile. Re-tuning them under
  `queue` (`efsim rules --guided`, or a combo priority in the scenario) is the next step for those pages.

**Decisions.** The owner's words read as a tiebreak: the priority setting orders icons of one frame, never an older
icon behind a newer one (open to the owner's confirmation). `stack` keeps "a tie no order" (a counter-reading, left
as it was). The replay guard sits in windowsAhead, not in the replay's callers: every route from the log check to
gatesFrom (button variants, INSIDE's kit gate) stays unordered.

**Open.** The logs' 236 of 603 presses with an older icon up now say the replay's windows are wrong there: windows the
game shows no icon for (a trigger inside the cooldown, test 127 for Typhoeus), events the game doesn't count, icons
kept up longer (open-problems "Time gates" item 9). The tie order isn't checked against the logs' 254 tie-only
presses.

## 2026-12-06: Round 55, Laevatain: a whiffed tail, one jump rule

Agent A of accuracy round 55 (base 9f17737). Goal: the round-53-laevatain report's points 1 and 3. Point 1 is a tail
cut that lets the cast's own actions run on (1a77's lost Melting Flame use-up). Point 3 is one rule for what a jump
skips. If time was left, f00d's Twilight.

**Built and kept (behaviour-preserving):**
- `PendingHit.whiffFrom` / `ReplayCastOptions.whiffFrom`: from that frame the cast's landings find no target. In
  landing.ts landHit only their `usesUp` applies; the cast plays on, so its jumps, Link and own buffs happen.
- `ReplayedCast.whiffs`, set by replayrun.ts tailCuts under `TAIL_WHIFF` (`none`, `no-enemy`, `cast-bound`).
- schedule.ts `skippedBy(jump, item)`: jumpCast's predicate as one function, which replayCast's kept-jump check also
  reads.
- Tests: tests/timeline.test.ts (a whiffed Laevatain battle skill uses its Melting Flame up; under `endsAt` it
  doesn't) and tests/schedule.test.ts (skippedBy on a launched, a detached and a cast-bound item).

**Measured and held back** (scratch/measure/2026-12-06T14-33-57, against 9f17737):
- JUMPDROP by skippedBy alone: round 53's result again. The development logs are unchanged; the hold-outs' plain
  goes 76.1 → 76.0% (kit fights 88.9 → 88.6%), with one mixed fight.
- With `cast-bound` (a tail whiffs unless a landing the cut would stop had the enemy there): 1a77's Melting Flame goes
  4 → 0 at 60.47 s (plain 305 → 316, damage −0.7 → 0.0%), and the development plain goes 87.3 → 87.4%. But the
  hold-outs' plain goes 76.1 → 75.3% and stage fights 67.4 → 66.2%; mean |bias| goes 2.06 → 2.17%.
- `no-enemy`: the same hold-outs, and no development log moved. So the loss comes from the no-enemy tails playing on.
- The brief said to keep this only if the scoreboard agrees, so both are held back: TAIL_WHIFF is `none`, and JUMPDROP
  goes back to the landing's frame.
- The diffs: docs/tried/2026-12-06-tail-whiff-cast-bound.diff and
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff (round 53's diff, remade on skippedBy).

**Twilight (lead 3):** `zmdlogs gating --kit-buff chr_0016_laevat:twilight --all --long` over 18 logs brackets
24 windows. f00d's (12.80, 13.93] s and 9c0b's (19.30, 19.90] s don't overlap, so no duration fits every bracket and
the kit is unchanged (open-problems, the Twilight section's round-55 paragraph).

**Dead ends:**
- The first whiff (no-enemy only) did nothing for 1a77, for two reasons. Its cut isn't a no-enemy one (Si hits at
  61.98 s). And at the base the 30 → 80 jump is dropped for a Magma Fragment tick, so the extra hit is never on the
  path. The two leads only help 1a77 together.
- Under `cast-bound`, four test files moved: burst-applied (0eef), tail-cuts (9847 Liino's guard), replay-only (the
  kill-gap hover) and buffreplay-typhoeus (9c6e). Each was a tail now playing on, not a 1a77-like case.

**The kept tree:** `node scripts/identity.ts --base 9f17737` says every replay record and the compiled data are the
same as at 9f17737 (0 of 100 development logs, 0 of 29 hold-outs differ). snapshots:update: no log's verdicts moved,
and the scoreboard is unchanged. team-ab: every team's own fight is the same. smoke passed.

**Still possible:** a whiff read from the log rather than from where the enemy was: a listed use-up or buff that the
cast's own unlogged action gives, as 1a77's 82.04 s Scorching Heart restart shows.

## 2026-12-06: Round 55 agent C: the rule driver's speed

Goal: a faster rule driver for team simulations (many seeds, many candidate rules), behaviour-preserving, on
9f17737, beside agents A (Laevatain) and B (Typhoeus's team).

Profile first (`node --cpu-prof`, one worker): the claim "the basic-attack start is most of a run" held only for
Typhoeus's team (the basic attack's earliestStart 27% of playRules, its availability 9%); on the owner's team it was
1%. What all three runs shared was simulating the same frames twice by advancing a copy of a state ahead:
- `startsNow` (each press check) judged every gate of a start that had already moved past the state's frame: an
  ultimate's energy, a combo's window, the SP cost and availability on the state advanced to where the operator is
  free (17% of the owner's run, 29% of `gear --rules`);
- each press was applied to the state after the last press, which `apply` advanced to the press's frame again
  (pressing was 28% of the owner's run, three quarters of it that advance);
- the basic attack's earliest start, after each press (Typhoeus's).

Done (team-ab --base 9f17737: every team's own fight the same; identity.ts: the logs unmoved; the four example
lists' runs, full energy and from zero, seeds 1001-1004, the same digests, scripts/probes/planning/rule-runs.ts):
- gatesFrom and startFrom take a `limit`; startsNow passes the state's frame, so a start moved past it answers
  "later" without the gates that advance the state (123e40f, fd9e018 in B's timing.ts; 3076021 in A's drivers.ts,
  one function each). After the cooldown's gate every gate only moves the start later, so the answer is the same.
- The event stepping applies a press to the read state; the `frames` stepping still applies it to the last press's
  state, so tests/policy-stepping.test.ts now also checks that both give the same states (ca7519a; 21% on its own).
- The basic attack is judged with startsNow at each frame visited, as every press; its earliest-start cache and the
  `judgeEveryFrame` check of it are gone (ca7519a).

CPU seconds, base → now (scripts/bench.ts, alternating, load 6-8 on 4 cores): `efsim rules --seeds 32 --first-seed
1001 --workers 1` the owner's team 114.95 → 44.87 (×2.6), Typhoeus/Arcane/Liino/Perlica 158.41 → 103.38 (×1.5);
`gear --rules` on Estella alone (`--keep` the others, `--seeds 2 --passes 1 --workers 1`) 564.21 → 233.47 (×2.4);
`diagnose` (3 seeds, no marginals) 12.24 → 9.72; playRules alone over the four lists 89.3 → 42.0 (×2.1). `diagnose`
gives the same output (cli-ab, the provenance line aside).

Tried and dropped (bench, no gain once the start checks stopped advancing ahead): the stepping going on from the
furthest memo state any read state since the last press had been advanced to (2%), and buttonSkill memoised per
state (−4%). No speed-up found that would change a result.

What is left (docs/design/rules.md "Speed, round 55"): about half of a run is the simulation itself (advance's
hits, `situationAt` built eagerly for every predicate, a state copy per step, GC 10%), the cues' buttons
(`skillAvailable` through `situationAt`, about 15%), the press checks (10%), nextChangeAfter's SP levels (9%). A
lazy `situationAt` (situation.ts, nobody's file this round) is the next lead.

## 2026-12-06: Round 55, Typhoeus's team (agent B): a shot's Sign on its other target, Tide Surge before the damage

**Goal** (base 9f17737, beside agent A's Laevatain and agent C's rule driver): the owner's team (Typhoeus, Arcane,
Liino, Kay). Typhoeus's three shut presses left, Arcane's bias spread, then Liino's one-sided share.

**Found and done:**
- **9c6e 53.98 s (52fe4f5).** The replay didn't refuse Arcane's 47.73 s Nature burst: talent_sign_team took it as
  her 5th Sign. `gates --openers` showed only talent_sign_own's `by self` refusal, so it read as refused. The Sign the
  replay lacked was her 49.95 s plain shot's. It landed on T4 (its first target, no Nature) and T3 (one stack). A
  landing's stack gains read only the first target's consumption, but each target's projectile hit makes its own
  consumption check in the data, and buffer_2's 0.2 s adding cooldown keeps it to one Sign a shot.
  landing.ts gainsOnOthers now adds such a gain once per landing. The 5th shot's burst then brings the 8th Sign and
  opens the window. This is a several-targets mechanism only.
- **TriggerRefusal `openCombo` (b69cdd5).** A watched trigger that fired while its openCombo's own condition failed
  is now recorded. `gates --openers` prints it as "fired on …, its openCombo refused".
- **00ae 54.97 s: a placement, left.** The logged press is inside the window. The cast is placed from its first
  arrow, 0.96 s of world time after the event. Her combo events come 0.6–1.8 s of world time before the placed
  start in 6 of 39 casts. Still possible: an input buffer, with the window judged at the press.
- **9c6e 26.13 s: open.** Ruled out:
  - a window paused while the enemy is away (86 unused windows ran out inside away stretches; none was pressed shut
    after the return)
  - the leaving-battle Sign reset (it adds no Sign at 8)
- **Arcane's bias (1928204).** Outside 2495 (Tower 24's stage item) her kinds pool within ±0.5%, except the battle
  skill at −1.37%. That came from nine hits in 00ae, c77c and af7c, each ×1.13–1.17 low. Each hit made the second
  Nature stack, and Tide Surge's Arts DMG (abilityEvent 102) came after its damage. The trigger is now
  `beforeDamage`, as Pulser Labs', Hot Work's and P3's are. Everything else is scatter:
  - Arcane's mismatches: 1d91's Medicant reach, 2495's guard
  - Typhoeus's and Kay's bias spreads: single fights, several targets, the pause fixture
- **Liino's 8bca:** replay-only Cosmovoice beats while Typhoeus was controlled (the reach: follower-reach covers
  simulations) and her pre-fight stance. These are log artefacts, not kit hits the game doesn't make, so nothing
  changed.

**Measured:**
- The gains rule against 9f17737: no verdict or total moved. Shut presses for several targets 6 → 5; development
  stays at 20 of 1202, hold-outs at 10 of 566.
- Tide Surge against b69cdd5:
  - development: plain 87.3 → 87.4%, 6 logs better, 1 worse (94e2 1.8 → 2.1%: the offset undone, since Last Rite's
    matched part moved −0.5 → −0.2%)
  - development kit fights' mean |damage error| 0.8 → 0.7%, stage fights' 1.0 → 0.9%
  - hold-outs: aggregates unchanged (1 better, 1 worse)
  - Last Rite's mean bias −0.37 → −0.28%
- Smoke: only lastrite-si's snapshot moved (Tide Surge on Last Rite). Team numbers: team-ab against 9f17737
  found no team's own fight moved (its example's hits and a 300 s rules seed, full energy and from zero), so the team
  pages' 32-seed numbers stand.

- **Test 127's strict reading (dropped).** I measured Typhoeus's window triggers with openCombo `onCooldown: "shut"`:
  no verdict moved, and shut presses went development 20 → 28, hold-outs 10 → 12 (hers 9 → 18). Nine logged presses
  need the Sign from the cooldown (docs/tried/2026-12-06-typhoeus-combo-shut.diff), so `trigger` stays.
- **Test 126 (FIFO), for the record.** At 9f17737's gates order lines, her team's presses made while an older icon
  was up are: Typhoeus 15, Arcane 39, Kay 12, Liino 19. Under FIFO the game wouldn't have fired those. Not changed
  here: combo-queue is a separate task.

**Problems:** the test lock's queue (three agents' measures). The brief's "refused burst" came from the view's
by-source refusal line; the new refusal reason closes that gap.
