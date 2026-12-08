# Round 59 agent A: cooldowns that end late (2026-12-07)

Task: agent A of accuracy round 59 (base 1ce3b19). Which combo cooldowns end late in the replay, by how much and
why; a fix as the simulation reads it; then how many presses combo-window-cooldown `shut` still closes. Branch
`worktree-agent-a845f79442a76e701`. Results: gatesview.ts's window press fix, Zhuang Fangyi's one-way cooldown group
(KitSkill.cooldownGroupSets), the replay reading combo-press-in-stop, scripts/probes/timing/combo-in-stop.ts
(docs/journal/2026-12-07-11-round-59-agent-a-cooldowns-that-end-late.md).

## 1. Five source-scan tests aren't in lint-changed's registry, so a new `.slowdowns` read failed only in premerge

- **What happened:** replayrun.ts heldPress reads `st.slowdowns` (TimelineState's running stops). The tests I ran
  beforehand all passed: `test-inputs.ts --related --named` (42 files), smoke's named files and `lint:changed`.
  tests/stops-source.test.ts then failed inside premerge's default suite, 12 minutes into a 25-minute run. It counts
  `.slowdowns` / `.resets` per file of packages/logs/src as text. The fix took one line (an ALLOWED entry), and a
  second premerge took another 25 minutes plus its lock wait.
- **Cause:** stops-source.test.ts imports nothing I changed, and it names no declaration I changed. It is not in
  scripts/lint-changed.ts REGISTRY_CHECKS either, so test-inputs.ts SOURCE_SCANS doesn't know it scans
  packages/logs/src. `relatedTests` only catches a test that names the changed file's base name or lists its folder
  through the import graph's folders. The same holds for the other tests that `readdirSync` a source tree and grep
  it: cast-event-readers, enemy-readers, stage-factor-readers, buffdata-elements (a quick `grep -l readdirSync
  tests/*.test.ts`). The registry has fixture-data, assumption-readers, doc-links, lead-files, script-help,
  holdout-blindness, landing-value-readers and answer-cache.
- **Suggestion:** add each source-scan test to REGISTRY_CHECKS with the tree it scans (`names: "."`). Add a test
  (in tests/test-inputs.test.ts or a new source-scan registry test) that fails when a test file calls
  `readdirSync` on a path under `packages/` and isn't registered. That way the next scan test registers itself the
  day it is written, and `lint:changed` and `--related` both run it on a change in its tree.
- **Files:** scripts/lint-changed.ts (REGISTRY_CHECKS), scripts/test-inputs.ts (SOURCE_SCANS, read only),
  tests/test-inputs.test.ts.
- **Weight:** 2 (one search over tests/ for every scan test, a registry entry each and the guard test).
- **Why it helps:** a scan test runs in seconds. A failure found by `lint:changed` costs nothing; found by premerge
  it costs a second premerge, 25–40 minutes of lock.

## 2. The round's counts were four different counters, and the brief's 41 included a view error

- **What happened:** the brief asked for "the 41/18 counts and the COOLDOWN count". These turned out to be four
  counters with different rules:
  - `gates --windows-in-cooldown`: pressed stretches before the ready frame (41);
  - `shut-presses.ts`: presses `shut` turns shut that were made before the ready frame (18 of 56);
  - `zmdlogs decisions --kind COOLDOWN`: 36 lines, ultimates and battle skills included;
  - measure's Time gates "cooldown early": 33 of 1048, from gates rows, a different judging.

  I spent an hour finding out which press belonged to which count. 15 of the 41 were not cooldown errors at all:
  gateRows matched any press of the operator's combo kind (`skill === undefined`) to a window, so Rossi's combo-3
  window and Camille's Hunter Pursuit took other combos' presses (fixed: windowSkillsOf). At the end each counter
  moved differently: 41 → 21, 18 → 14, 36 → 31, 33 → 30.
- **Cause:** each counter was added by its own round, and the docs never set them side by side. open-problems item
  4 quotes measure's 33 of 1048 and item 9 quotes the 41 and the 18, with no line saying how they relate.
- **Suggestion:** one short table in docs/design/timeline.md's cooldown paragraph or docs/design/tests.md, "the
  cooldown counters". For each counter: its command, what one count is (a logged cast, a window stretch, a press a
  reading turns, a decision line), whether it reads kept answers, and its value at the last round that quoted it.
  measure's Time gates line names its counter's source in a word ("cooldown early (gates rows)"). A brief that
  quotes a counter names its command.
- **Files:** docs/design/timeline.md (or docs/design/tests.md), scripts/measure.ts (the Time gates line's label),
  docs/open-problems.md ("Time gates" items 4 and 9 cite the table).
- **Why it helps:** the next cooldown or window round starts from what each number means. A view's false matches
  then show up as one counter moving apart from the others, rather than an hour of reading rows.

## 3. COOLDOWN decisions over every log replay behind the lock right after a measure replayed them all

- **What happened:** after my measure (every log, its answers kept), `zmdlogs decisions --all --kind COOLDOWN` still
  replayed all 100 development logs behind the lock. It waited about 45 minutes in the queue behind premerges and
  snapshots, for a count of 31 lines. `gates`, `resources` and the bias probe read measure's kept records at the same
  code; `decisions` doesn't. `zmdlogs which "COOLDOWN decisions over every log from kept answers"` names only
  `measure --only-decided`, which reads the plain run's decision kinds, not their lines.
- **Cause:** measure keeps each log's decision kinds (`--only-decided` reads them), but not the decision lines, and
  decisionsview has no `--kept-from` path.
- **Suggestion:** measure's entry job keeps the decision lines a log's plain run printed: kind, detail, time, text,
  as `zmdlogs decisions` would print them. They are small: a few dozen lines a log. `zmdlogs decisions <…|--all>
  [--kind K] [--kept-from <ref>]` then reads them like gates, nothing replayed, and refuses `--assume` or `--why-kept`
  there. The hold-outs are read only as counts, which keptRecords already enforces.
- **Files:** scripts/measure-jobs/ (the entry job's record; a JOB_FORMATS bump), packages/logs/src/measuredrecords.ts,
  packages/logs/src/decisionsview.ts, packages/cli/src/commands/zmdlogs/decisions.ts, tests/measured-records.test.ts.
- **Weight:** 3 (a worker record and its format bump, a view path, a test).
- **Why it helps:** COOLDOWN, MISSED, SKIP and FORCED counts over every log are what a timing round quotes before and
  after each change. From kept answers they take seconds instead of a lock ticket.

## 4. The brief's "before" number needed a variant measure of the base that the round's start measure hadn't run

- **What happened:** the brief asked for shut-presses at my tree against the round's 56 / 18. `shut-presses.ts
  --from 1ce3b19` found no `shut` variant answers at the base: the lead's round-start measure was plain only. I
  queued `npm run measure -- --at 1ce3b19 --variant combo-window-cooldown=shut`, about 35 minutes of queue and run,
  before my own measure could be compared.
- **Cause:** the round-start measure (CLAUDE.md, "The lead") covers the plain base. A brief whose question is a
  variant's count needs that variant at the base too, and nothing links the two.
- **Suggestion:** in CLAUDE.md's lead paragraph: the round-start measure carries every `--variant` a brief's
  question reads at the base (`npm run measure -- --at <base> --variant combo-window-cooldown=shut`), one run. Also,
  shut-presses.ts's "0 of 100" line prints the measure command that keeps them.
- **Files:** CLAUDE.md (the lead's round-start paragraph, through docs/for-the-lead), scripts/probes/timing/shut-presses.ts.
- **Why it helps:** one shared variant run at the round's start, instead of each agent queueing its own base
  variant mid-round behind everyone's premerges.

## 5. A `with-lock --at HEAD` job ran a probe the commit didn't have yet

- **What happened:** I queued `node scripts/with-lock.ts --name … --at HEAD node scripts/probes/timing/combo-in-stop.ts`
  before committing the new probe. The at-commit copy wouldn't have the file, so the job would have failed after its
  queue wait. I noticed only by reading my own command, stopped the job and queued it again after the commit.
- **Cause:** with-lock `--at HEAD` copies HEAD at queue time, but it doesn't check that the command's script paths
  exist there. An untracked or modified script gives no warning.
- **Suggestion:** at queue time, with-lock `--at <ref>` checks each argument that names an existing file in the
  worktree. If the file is missing at `<ref>`, it refuses: "scripts/probes/…/x.ts is untracked: commit it or use
  `--at worktree`". If it differs from `<ref>`, it warns.
- **Files:** scripts/with-lock.ts, scripts/at-commit.ts (read only), tests/testlock-hold.test.ts or a with-lock test.
- **Why it helps:** a lock job that fails after a 20-minute wait is the most expensive kind of typo. The check is a
  few `git cat-file -e` calls.

## What worked well

- `zmdlogs cooldowns` (cooldownPairs, cooldownSetters) and TimelineState.readySets named what set every ready frame,
  so the 36 COOLDOWN lines split into classes in one pass.
- `shut-presses.ts --from <ref> --list` and `gates --windows-in-cooldown --kept-from` answered the round's question
  from kept answers in seconds, once both measures existed.
- `npm run measure -- --base … --variant … --with-smoke --with-team-ab` in one ticket gave the scoreboard, the
  variant's count, smoke and the team numbers in one wait.
- CastSkillOptions (replay-only options through drivers.ts replayCast) made a log-only cooldown start a three-line
  change, with the simulation untouched by construction.

## Outcome (round 60)

- 1 (Five source-scan tests aren't in lint-changed's registry, so a new `.slowdowns` read failed only in premerge): done (45e3c68): agent C: lint:changed: register every test that scans a packages/ folder
- 2 (The round's counts were four different counters, and the brief's 41 included a view error): done (0b7c546): agent A: docs: the time-gate counters side by side
- 3 (COOLDOWN decisions over every log replay behind the lock right after a measure replayed them all): done (feebb4a): agent A: zmdlogs decisions: read measure's kept decision lines (--kept-from, --fresh)
- 4 (The brief's "before" number needed a variant measure of the base that the round's start measure hadn't run): done (542dcd2, the lead's b4e3b2b for the CLAUDE.md half: the round-start measure carries a brief's variants): agent D: shut-presses: a side short of kept answers prints the measure that keeps them
- 5 (A `with-lock --at HEAD` job ran a probe the commit didn't have yet): done (31a3ae8): agent B: with-lock --at: the command's own files checked at queue time
