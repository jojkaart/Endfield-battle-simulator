# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 350 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-08: Round 66 agent C: kept damage sides, unaided hits, test diagnostics

Goal: friction round 66's agent C (base 62742bc, beside agents A, B, D and E): the log views, kept records and the
test-time tools, six points.

Done:
- `clock --kit-buff owner:id --by-damage` and `kit-lanes` read a kept record (`--kept-from <ref>`, `--fresh`): measure's
  records job keeps `damageSides` per development log (damageclock.ts damageSidesRecord: every effective kit buff's
  windows per team operator in frames, each read pair's hits with their sides and cast, as tuples, 60–110 KB a fight,
  ~0.2 s beside a 3–5 s check); keptDamage rebuilds the windows and sides, and the views print byte for byte what the
  replay prints (tests/clockview.test.ts on 9a80, listing-gaps on d7fb; measured-records on 40d9). A describing record:
  no format bump, the worker blob set (the backlog-after-round-64 point 2, the round-64-log-views-friction point 1).
- Doc comments on a kit window's three ends (KitWindow: `end` is the expiry, else the first sample without it, a
  use-up at the press) and on a landing's cast frame (BuffReplay.hits: `stateAt(…).casts[landing.cast].frame`), and on
  hitexport's LayerWindow (that report's point 4).
- `zmdlogs unaided <fixture> --hits [--operator] [--from s --to s]`: per logged hit the check's landing (its
  landingCheckValue) and the unaided simulation's nearest one of the same skill and hit, the zones and modifiers only
  one side has, then a tally of the modifiers by side (unaided.ts unaidedHitRows / unaidedHitLines; the
  round-65-unaided-friction point 4).
- `EFSIM_TEST_DIAG=<file>` makes the progress reporter append each file's diagnostic (collect, setup, prepare, tests,
  test count, worker, heap); `test-times --diag <file> [--against <other>]` tabulates it and proves a move's test count
  (the round-65-test-time-friction point 5). Its first bench showed vitest 5's workerId is one per file, not per
  process: the workers' balance groups by the slot (concurrencyId) within each vitest run (`run`, the reporter's pid).
- Fixture-packed shards (that report's point 6): tried and dropped, docs/tried/2026-12-08-fixture-packed-shards.diff.
  Three single-worker vitest processes, the files naming one development log packed together (extra first replays
  100 → 52 of 86 fixtures; 47 still in more than one list: a file names 2.6 fixtures on average, 6339 is named by 25
  files). One paired bench in one exclusive ticket: wall 595.4 → 585.2 s, CPU 1885 → 1840 s (×0.98), 3785 tests in
  347 files both sides (`test-times --diag --against`): inside one pair's noise, for a second way to run the suite.
- Already so: the round-64-log-views-friction point 3 (tests/onesided.test.ts split, round 65 C's eca5f7e).

Checks: identity against 62742bc the same (0 of 100 development replay records, hold-outs 0 of 29, a count; the
compiled data the same); a measure of 9a80 and d7fb with the record kept every line the same.

Decisions: the record stores frames, not ms (rounded ms moved hits across a window's edge), and the windows of every
effective kit buff rather than only the pairs the log reads, so `--kit-buff` takes any buff. The kit-lanes lock count
counts the logs without the buff's holder too (a slight overcount, said in the code).

Problems: the first record was 224 KB a fight as objects; tuples and a cast table brought it to 60–110 KB. The test
lock's queue was 70–80 min behind three premerges for each locked run.

## 2026-12-08: Round 65 C: the suites' time

**Goal.** The second review of the test suites' time (CLAUDE.md "Tests:", the owner 2026-12-07), behaviour-preserving:
measure first, cut the shared costs, split the files over 40 s. Base 81f32e6. The numbers and what is left:
[docs/design/tests.md](design/tests.md#the-suites-time) "Round 65, the second review".

**Measured.** A per-file diagnostic reporter and `EFSIM_REPLAY_LOG` over both suites, each alone under the lock. The
memo's own repeats were small (51 s); counted by fixture alone, a fixture replayed again in the same worker took 818 s
(other readings, a copied fixture, or a placement the LRU had dropped while it kept the replay keyed by it: 271
placements re-made) and a fixture's first replay made again in another worker 524 s. Collect was 573 s, 270 of it two
files' top-level work (search-loop's two searches, arcane-int-logs' c77c replay), each made again in the logs suite.

**Done.**
- The searches' checks beside the CLI tests that make the same searchLoop (tests/slow/search-loop-cli*.test.ts): one
  search each instead of two. smoke still runs them without `--full`, leaving out only the CLI tests
  (smoke.ts SMOKE_SLOW_PLAIN); `--full` adds the --sync file too.
- c77c's INT checks beside log-cases' c77c case (one replay of c77c's 60–69 s).
- replaymemo.ts: a kept replay keeps its placement (an entry another kept entry's key names isn't evicted; the
  capacity counts the loose ones), and none and `{}` readings are one key (`readingsPart`, placeHits and
  logBuffReplay, one commit each with a note).
- Tests that copied a fixture for no change read the plain one (logcasts-offsets, buildfit-fit's 04d4).
- Splits of the files over 40 s: buffreplay-typhoeus (three files; 9090's tests together, buffreplay's 9090 Stagger
  test with them), gates-view, logcasts, views, onesided, buffreplay-listing, logcasts-offsets' Ardelia test,
  policy-startcheck's Typhoeus team.
- `test-times --replays` prints the by-fixture sums (the share no memo key shares).
- Paired by `npm run bench --lock`: the default suite wall 868 → 687 s, CPU 2603 → 2169 s (×0.79, ×0.83). The logs
  suite wall 722 → 769 s, CPU 2153 → 2139 s: its wall is its busiest worker's chain.
- Proof:
  - identity against 81f32e6: "the same".
  - `EFSIM_REPLAY_MEMO_CHECK=1` over the default suite passes.
  - Tests: 3778 + 412 → 3769 + 422. Ten moved to the logs suite, and one test was added (the memo's pinning).

**Problems.** tests/engine-assumptions.test.ts failed after the Typhoeus split: docs/design/assumptions.md's kit
assumptions index cites each assumption's test file, and that file must name the assumption. Its two Typhoeus lines
now cite the -signs file. A split checks the registries citing the old file first (`rg -l <old file> docs packages
scripts`).

**Left.**
- A fixture's first replay in each worker (350 s): Vitest's pool hands the next file to whichever worker frees
  first, so only a premerge-level sharding by fixture would share it.
- c77c's replay cost (resources.ts and replayrecord.ts: the engine's speed).
- payoffs-chains' top-level search.

## 2026-12-08: Round 65 A: the unaided simulation of the logs

**Goal:** measure the simulation's own error on the development logs, which
the log check hides (it places every cast at the log's frame, holds the
clocks the log shows held and reads unjudged buffs from the listing), rank
it by cause and fix what can be proven.

**Done:** `efsim zmdlogs unaided <fixture…|--all>` (packages/logs/src/unaided.ts,
its CLI module, tests/unaided.test.ts; docs/design/tests.md "The unaided
simulation of the logs"). The presses the check's replay made are played as
a rotation, each no earlier than its logged frame, per operator in order
(across operators the head that starts first goes first), the attack input's
chain presses before a logged step; everything else the engine's. Per press
the gate that held or dropped it and its own hold; a short ultimate (or SP)
topped up at its logged frame (`--strict` drops it); a basic attack the
engine refuses cast as the input's step; a held combo names what opened the
check's window; crits rolled where a crit trigger is in the team, as a search
plays (searchCritMode). Per fight and operator the damage against the log's
by bias.ts kind; over fights per operator beside the check's mean bias from
measure's kept records. Development logs only: no hold-out is run.

**Found** (94 fights against one target): a fight's total −35.0% on average
where the check's per-operator bias stays within ±2.3%. Ranked in
docs/open-problems.md "The unaided simulation of the logs, round 65": the
team's buffs and statuses the simulation doesn't reach (per hit, not per
count: ten fights' controlled basics 3669 a hit against 11948, with more
hits), the log's own holds (2ca3: Typhoeus's ultimate spans 7.23 s of log
time for 2.31 s of world time; her hover ends in the simulation), combo
windows (786 of 1669 combo presses held or dropped; the check had the
opening event for 593, neither side for 193), energy (later ultimates short
95 of 221 against the check's 6 of 222: the simulation's hits, not the kits'
values), cast locks (drift and the placement's grain) and teammates' own
attacks (+54% steps, +31% damage).

**Decisions:** no engine or kit change: none of the causes is a single
mechanism the logs prove; each is a cascade or a calibrated reading
(teammate-pause, in-game test 101) that needs its own check first. The
measure's own defaults were chosen so one gap doesn't hide the rest: a short
ultimate topped up (otherwise its damage and what it enables go), the input's
step for a refused basic (as the check's replay makes it), rolled crits
(expected crits never build crit-triggered layers).

**Dead ends:** the first runs, with dropped ultimates and expected crits,
read −64% on ten fights; most of that was the measure (5082: Yvonne's whole
ultimate chain dropped for 78 energy).

## 2026-12-08: Round 65 agent B: the simulation's speed

Goal: cut the simulation's structural costs, behaviour-preserving, on 81f32e6, beside agents A (unaided simulation
and accuracy) and C (the suites' time).

Profile first (`node scripts/profile.ts`, the Kay team, 4 seeds, one worker), then an allocation profile (inspector
HeapProfiler sampling, collected objects included) and line-level self time from the profile's positionTicks: GC
11%, the allocations in landHit (its situation worked out up to six times a landing), runTriggers' trigger contexts
(an eager situationAt for the event operator per context), damage's modifier lists rebuilt per hit, castSkill's
cast-frame situation, and questions the rule driver asks at every frame it visits (ownHitsLanded, skillCosts, the
basic attack's chain heads, the combo icon).

Done (docs/design/rules.md "Speed, round 65"): a landing's situation and context kept per state and consumption;
lazy trigger check contexts (situation.ts triggerCheckContext); a hit's modifiers in one pass with the panel's kept
per panel; buffModifiers in loops; castSkill's situation only where read; per-state and per-context caches for the
rule driver's repeated questions; a situation's operatorBuffs are the ActiveBuffs themselves. Two edits outside my
files, one function each: timing.ts ownHitsLanded (a note to agent A in both commits) and status.ts expireStatus;
context.ts skillCosts (nobody's file).

Proof (`npm run measure -- --base 81f32e6 --with-smoke --with-team-ab 81f32e6 --with-identity 81f32e6
--with-rule-runs 81f32e6`): no log's verdicts moved, identity the same (0 of 100 development and 0 of 29 hold-out
replay records differ, the compiled data the same), smoke passed, team-ab every team's own fight the same, rule-runs
every "all" digest the same.

CPU seconds (`npm run bench -- --lock`, one worker, 81f32e6 → 7c0d6cd): `efsim rules --seeds 32` the Kay team
61.95 → 50.55 (×1.23), the owner's team 32.43 → 28.31 (×1.15), each with about 8 s of start-up; `gear --rules`
(Estella alone, 2 seeds, 1 pass) 261.46 → 205.72 (×1.27); rule-runs over the four lists 29.36 → 25.15 (×1.17).

The allocation profiler and the line-ticks reader are scripts/probes/planning/allocations.ts now.

Dead end: a WeakMap of each buff's operatorBuffs entry cost what the allocation had
(docs/tried/2026-12-08-operatorbuff-entry-cache.diff); handing the ActiveBuff itself replaced it.

What is left: TimelineState.hits copied whole at every landing (landing.ts addHits, 16% of the allocations, O(n²)
over 2420 hits a fight; a persistent list is a type change packages/logs reads), runTriggers' triggerState spread
(about 70 keys a firing), GC about 11%.

## 2026-12-08: Round 64: friction improvements

Goal: friction round 64, seven open reports and round 62's backlog, split
between four agents on d91f283 (tooling only, behaviour-preserving), then
the paperwork by a fifth agent, E, once the four had merged: the first
round to run docs/friction/README.md step 5 that way (the
round-62-guards-paperwork report point 1).

- **A** (measure, identity, team-ab): identity's log reach first, team-ab
  runs one team's seeds when its own reader changed, measure waits for a
  peer ticket computing the answers it lacks, the totals job's queue-time
  estimates and a probe against its own replay, `--set` for at-commit and
  with-lock `--at`, the bias's fallback share per kind
  (docs/journal/2026-12-08-13-round-64-a-measure-identity-and-team-ab.md).
- **B** (lint, tests' reach, premerge, the guard): lint:changed's verdict
  line, the tests naming a changed declaration, the source-scan registry's
  match on a changed test file, the journal note; premerge `--preflight`
  and `--stop-if-main-moved` (snapshots too); runstate's STOPPED; the
  guard's stale-message and hold-out-commit refusals give the form that
  passes.
- **C** (the log views): `totals --all --by event`'s error and `hits
  --layers`' kit column from measure's kept records (`matched`,
  `kitWindows`), `hits --layers --by-cast --sources`, `counterfactuals
  --pairs`, a replay-only row's siblings, hasKitBuff
  (docs/journal/2026-12-08-12-round-64-agent-c-the-log-views.md).
- **D** (check-links, lead-files, friction.ts): the fresh paperwork agent,
  the outcome and summary drafts without paperwork commits, a proposal's
  and open-problems' citations checked, `<sub> --help`, the rule kinds a
  lead's words name.
- **E** (the paperwork): the eight processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-08-round-64.md; the new backlog,
  docs/friction/2026-12-08-backlog-after-round-64.md, has three points:
  `measure --enemy`'s hold-out count (the owner's decision), the damage
  side of `clock --kit-buff --by-damage` and `kit-lanes` (C's kept
  windows don't spare their replay), runstate.ts's `<sub> --help` (D's
  rest, another agent's file that round). Every other point of the seven
  reports is done.

Decisions: the paperwork agent proposes no CLAUDE.md lines; the four
agents' were applied at their merges. README.md is unchanged: no number
moved and no capability a passerby would weigh. roadmap-details.md keeps
no friction section, so only the roadmap's friction line moved.

Problems: `friction.ts outcomes` and `summary` drafted every line right
(paperwork commits left out, a commit once, agents by letter); the only
edit was wording, and ee16727's subject naming C's CLAUDE.md proposals.
B and D wrote no journal entries of their own; this entry covers them.

Checks: after merging main (already up to date at 81f32e6), `premerge
--preflight` found nothing to fix; the final `npm run snapshots:update`
changed no file (every group "unchanged", "No log's verdicts moved");
premerge runs at the commit of this entry.

## 2026-12-08: Round 64 A: measure, identity and team-ab

Goal: friction round 64's agent A, nine points on measure, identity, team-ab
and the bias tools. Behaviour-preserving: snapshots:update left the scoreboard
unchanged, and no log's verdicts moved.

Done:
- measure prices a totals-routed variant as part of one shared replay at
  queue time (variantRoutes mirrors the run's routing from text,
  measure-totals.ts totalsOnlyOf and applyFileHunks; a variant it can't decide
  is priced as a full replay). scripts/probes/totals/totals-route.ts checks a
  routed variant's totals answers against its own replay. END_MS=3000 and
  LEAVING_EDGE_MS=2000 on 3aa6, 9c6e and e82d came out the same.
- measure waits for a live ticket measuring the same commit and readings
  (coveringPeers; `--no-wait-peer`; PEER_WAIT_MAX_MS 90 min).
- identity runs log-reach first: only the compiled data, outside the lock,
  when the pending logs' check reads nothing changed, and "same" when no data
  input changed either. `--full` keeps the old run.
- team-ab runs the smallest team's seeds when team-ab.ts or the rules
  command's files differ from the base (READER_FILES).
- `--set <file>:<CONST>=<value>` for at-commit.ts and with-lock --at. The set
  helpers moved out of measure.ts into scripts/set-constants.ts.
- fixtureData's error names another module instance's GameData as a cause.
  tests/measure-importers.test.ts requires an "Also imported by" line on each
  measure.ts export that another script imports.
- OperatorBias.fallback gives, per kind, the share of |counted − logged| that
  "fallback" parts carry. operator-bias.ts prints it, and mismatch-causes.ts
  takes `--class mismatch,fallback`. Camille now: 5 fallback hits, 2 of them
  passed by her own Bloodfount at −4.00%.

Decisions: peer-wait matching reads tickets' command words. A subset or
patched ticket never counts as covering. identity's `--worker` and
`--kit-readings` always run in full. CLAUDE.md lines are proposed in
docs/for-the-lead/round-64-a.md.

Problems: tests/measure-importers.test.ts isn't in lint-changed.ts's
REGISTRY_CHECKS (another agent's file this round); carried.

## 2026-12-08: Round 64 agent C: the log views

Goal: friction round 64's log-view points (the round-62-views-kit-checks
report points 2, 4 and 5, the round-63-estella-akekuri report points 1, 3
and 5, the round-63-laevatain-wulfgard report point 3), behaviour-preserving.

Done:
- `zmdlogs totals --whiffs` / `--json`: each replay-only row of a cast
  carries `siblings` (the same hit in the skill's other casts of the fight:
  "other casts: 3 of 5 land it"; onesided.ts OneSidedSiblings), and
  `totals --all --whiffs` counts per operator and skill kind the rows whose
  siblings all land.
- `zmdlogs hits --layers <owner:id> --by-cast --sources`: per consuming cast
  each instance's applying replay step, its age at the press and the step
  that ended it (a replay traced on the kit buff), then those that ended
  since the previous consuming cast.
- `zmdlogs counterfactuals --pairs`: per off hit no single explains, pairs of
  its singles composed from their two readings (two zones multiplied, one
  additive zone added), ranked by the hits they explain together.
- Two describing records in measure's kept answers (scripts/measured-records.ts
  recordsOf; no JOB_FORMATS bump): `matched` (the totals' matched parts by
  operator and logged event), read by `totals --all --by event` for each
  row's counted − logged error (matchedError), and `kitWindows` (the replay's
  kit-buff windows), read by `hits --layers`' "kit k" column (`--kept-from`,
  `--fresh`). After a two-log measure, `hits --layers` printed the same
  lines from the kept records as from its own replays.
- tests/helpers/landings.ts hasKitBuff / kitBuffValue (kitBuffKey's spec, the
  owner checked); three tests that matched `kitBuff?.id` by hand use them.
- choices.ts: reachSetup and chooseDecisions say to pass the effective kit.

Decisions: the pairs are a composition of the cached singles, not new
readings (no replay, no change to the hit records); a record reader lives in
the CLI, since packages/logs' views never import the answer cache.

Carried: `clock --kit-buff --by-damage` and `kit-lanes` read a damage side of
the replay beyond the windows (damageSides, hit places), so the kitWindows
record alone doesn't spare their replay.

## 2026-12-08: Round 63 agent C: Gilberta and Camille, the widest bias spreads

Goal: the two widest bias spreads of any operator with more than ten fights (Gilberta 3.5%, Camille 3.6%,
base 2737b5a): each one's bias by skill kind and fight, Gilberta's statuses as her teammates read them, Camille's
one-sided landings; fix what a simulation reads.

- **Camille's combo, the one kind off one way** (pooled −1.16%, negative in 11 of 14 fights): its last hit (hit 3,
  Hunter Pursuit's hit 4) read +2% or +4% above the check's primary reading wherever her Bloodfount Revival was at
  its cap. Her heal after that hit's damage adds two layers; at five the two oldest lanes end at the same ms. The
  check read the layers from the listing (the buff is unjudged: a heal by anyone) and counted only the entries
  spanning the hit, so it lost the replaced ones; the damage reads all five. The kit's own count was right (`hits
  --layers chr_0033_camille:bloodfount --by-cast`: kit 5), so no simulation number moves: a log-check reading
  that hid her combo's real bias. Fixed in enginecheck.ts primaryParts (replacedAtTheHit: a boundary entry that
  ends at the hit's ms counts once per entry of the same buff, source and value starting there; one function of a
  may-touch file, noted for A and B). Her combo's pooled bias −1.16 → −0.06%, her median −0.28 → +0.01%, sd
  3.58 → 3.45; development 7 better, 1 mixed (f4d7, totals 0.1 → 0.2%: an offset undone), verified 4e5e better, the
  hold-outs one mixed (plain +5, fallback −4, mismatch −1). Test: tests/kit-camille.test.ts (4e5e 58.88 s).
- **Gilberta: scatter, no kind off one way.** Each fight beyond ±2% is one hit: Link assignment (40d9, 4e5e),
  Liino's Medicant listing (9847), a Stagger edge (25db), a teammate's buff at the boundary (9a80, 00ae). Her
  Susceptibility as teammates read it is right: vulnerable-reads 34 of 35 fields agree (9847 126.09 s, the open
  item); its clock over 26 bracketed windows median 0.00 s (quartiles −0.26 / +0.21). 6a02 37.67 s one window 3 s
  long, left as still possible.
- **Camille's one-sided 1.6%** is the several-target fights': 6339 29.73 s and 7b54 33.90 s, an explosion on a
  dead target or one without the Vesperwings. A simulation's one enemy never dies: to open-problems, not fixed.
- **Her remaining spread** is 40d9's explosion (the order inside one ms, +89% on one hit), f4d7's ×0.2 stage factor
  still on at an explosion, and the check's hidden holds keeping the Vesperwings 2.4–2.9 s past the log's end (f00d,
  f879; the replay's own clock −0.4 and +2.0 s).

team-ab against 2737b5a: every team unchanged (each example timeline and a 300 s rules seed, full and zero, the
same). No default team has Gilberta or Camille, and the change is the log check's alone.

Scoreboard (snapshots:update): verified plain 79.2 → 79.4%; development plain 87.2 → 87.3% (mismatch 2.7%, mean
|damage error| 0.8%, unchanged); all but the hold-outs, hits matched 95.5 → 95.6%; hold-outs plain 76.1% and mean
|damage error| 2.5% unchanged (their kit fights plain 88.9 → 89.0%). Camille's row: plain 94.3 → 95.8%, mismatch
1.2 → 0.9%, own matched 1.4 → 1.2%, bias median −0.3 → +0.0%, spread 3.6 → 3.4% (mean +0.5 → +0.8%: 40d9's one
explosion now weighs more); Gilberta's unchanged (spread 3.5%).

Details: docs/open-problems.md "Gilberta and Camille, round 63".

## 2026-12-08: Round 63 agent A: Laevatain's and Wulfgard's error classes, no kit change

**Goal** (base 2737b5a): the Ink Melt team's kits. Laevatain's bias by skill kind (6 of 18 fights beyond ±2%), her
matched and one-sided error, Wulfgard's one-sided landings; fix what a simulation reads, a log-only class to
open-problems.

**Found** (docs/open-problems.md "Laevatain and Wulfgard, round 63"): no kind of Laevatain's is off one way (basic
+0.34%, battle +0.43%, combo +0.08% mean, medians 0.00–0.27%; status +14.6% is 7b54's one tick). The six fights
beyond ±2% are one or three hits each, every one log-only or already an item: db87's ×1.435, 1a77's lost Melting
Flame use-up (the held-back JUMPDROP / tail-whiff diffs), c779's combo hit read with the Scorching Heart it starts (1
fight of 3), 8555's edges (a Stagger edge in one ms, Si's Amp, Forgeborn's start), and the two several-target
fights. Her one-sided dots and attack-4 projectiles are cast-gap landings with no own effect (f879 87.13 s's
empowered cast loses 7 dots while 93.97 s's keeps all: no path rule). Wulfgard's one-sided landings pair up as
Combustion ticks and bursts displaced by the enemy's clock (c703, c779, a7a7); Scorching Fangs missing on c703's last
ticks is the hidden holds moving the buff's end and not the tick. His P5 combos and his gain: unchanged items (Ink
Melt's Wulfgard is P0).

**Decided:** no kit or engine change, so no measure, smoke or team-ab: nothing found moves a simulation the same way
across fights. One question only the game answers: in-game test 130, whether a combo hit at 4 Melting Flame restarts
Scorching Heart (c83c 70.06 s yes, 458b 162.24 s no, both in Twilight; test 22's battle-skill gain at 4 never does).

**Dead ends:** the data gives no difference between the combo's and the explosion's gain (both CreateBuff
buff_chr_0016_laevat_energy; its stack-change handler re-creates the icon buff at count 4), so test 130 can't be
answered from the tables.

## 2026-12-08: Round 63 B: Estella's Solidification and shattering Lift, Akekuri

Goal (round 63, agent B, base 2737b5a): Estella's matched-value bias (spread 2.75, three of six fights beyond
±2%) and Akekuri's one-sided landings, SP and energy: the owner's older team.

Found and fixed (both in the two OBJ Razorhorn fights, a27b and ad7f; docs/open-problems.md "Estella and Akekuri,
round 63"):

- **A Solidification's own hit sees no Solidification** (status.ts OWN_HIT_SEES `solidification`, `none`,
  ASSUMED): a27b's three Solidification hits by Estella fit exactly without Razorhorn's DMG vs Solidified (×0.84
  low with it). The status buff's DamageAction runs in its own on-start, as Breach's.
- **A forced Lift that Shatters deals its damage before the Shatter** (landing.ts landHit `shattering`, with
  recordStatus's new `physicalSide`): the Lift sees the Solidification and not the Shatter's beforeDamage triggers.
  Estella's five combo Lifts (the "half the ATK" of the Razorhorn section since 2026-11-14) fit 5 of 5 exactly with
  Razorhorn's DMG and without its ATK; the Shatter and the combo's hit keep the ATK. The data's order says the same
  (Estella's combo: Susceptibility, AirborneAction, then the DamageAction).

Both are engine rules where only Razorhorn's kit now reads them in the logs; a simulation of a team with Razorhorn
(or Yvonne's Freezing Point on her Solidifications) takes them too.

Measure against 2737b5a: development 2 better (a27b plain 205 → 211, mismatch 3 → 0; ad7f 286 → 288, 4 → 2), none
worse; hold-outs, verified, earlier and several targets unchanged; Estella's mean bias +0.63 → +0.25%, development
operator-fights beyond ±2% 27 → 26. team-ab against 2737b5a: every default team's own fight the same (the Estella
team's Estella wields wpn_lance_0011, no Razorhorn), so the team pages' numbers stand.

Left open: two Estella combos fit no Yinglung's Edge layer where the engine has 1 and 3 (a27b 63.63, ad7f 38.17 s;
her other 14 fit, Si's two in ad7f fit 3 from the same casts): pause, own-cast, H11 and expiry ruled out; the
detector's child layers (asChildBuff) with a re-made aura still possible, nothing the log shows. c4f3's −2.18% is
the known same-ms order with Chen Qianyu (assumed hits); a9d7 97.5–101.3 s is a team-wide factor inside
Pogranichnik's ultimate. Akekuri: one undecided replay-only burst (1a77), no TOPUP or short ultimate over her five
fights; 8056's flares at full SP stay with in-game test 112.

Process: status.ts is outside the brief's file list (one table row, committed alone and named in its message); the
landing.ts edits are two commits (recordStatus, landHit), each naming agents A and C.
