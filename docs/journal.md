# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 338 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-08: Round 62 agent C: the log views and kit checks

Goal: the friction round's log-view and kit-check points (the
round-61-arcane report points 1, 2, 4 and 5, the round-61-liino report
points 1 to 3, the backlog-after-round-60 point 4), behaviour-preserving.

Done:
- `zmdlogs totals --all|<fixture…> --operator <op> --by event [--match
  <regex>=<label>]`: an operator's matched, replay-only and log-only hits
  by logged event or by a class of her kit's keys, summed over the fights
  from the cached one-sided rows (onesided.ts oneSidedByEvent).
- `followups --json`: a record each (followupsview.ts FollowUpRecord).
- `clock --kit-buff --by-damage` names the holder's cast or trigger at
  each bracket (damageclock.ts castOfHit), with a count by cast kind.
- `zmdlogs fixture --help` lists the fixture's, hits', casts' and effects'
  fields (FIXTURE_FIELDS, checked against the types with `satisfies`).
- `hits --layers` adds "kit k": the replay's kit windows of the buff at
  each hit (hitexport.ts withKitLayers). bdf2's Medicant runs one layer
  above the listing at the median.
- The combo window's opener event ("event: inflicted cryst by Si") in
  `replay --windows`, `gates` (a per-operator "windows by opening event"
  line, `--windows-in-cooldown`) and `decisions`' OPENER lines.
- choices.ts chooseDecisions: each kit choose decided by the log's `cast`
  or `tick`, or `rolls`; `efsim kit <op>` prints it, `--chooses` alone,
  and `npm run lint:changed` names a changed kit's rolling chooses. Liino's
  cosmovoice_beat and first_beat_heal chooses roll in the log check; her
  stance_song tick choose is log-decided only with a healer's weapon worn.
- kits.ts's stale-dataOverride message now says why a duration wasn't
  compared (a `choose` on its trigger) instead of calling it stale.

identity.ts at the final code against 75a0885: everything the same
(0 of 100 development logs, hold-outs a count, 0 of 29); snapshots:update:
no log's verdicts moved. CLAUDE.md lines for the new options:
docs/for-the-lead/round-62-c.md.

Decision: `--by event` over many fights reads only the caches (no
replay), so it gives matched counts and logged damage, not a matched
hit's damage error; that stays the one-fight `--by event`'s.

## 2026-12-08: Round 62 agent B: rules variants, guided confirmation, the lock's side lane

Goal: friction round 62's agent B (base 75a0885): the rules lists, team-ab and the lock, nine points (11 weighted),
behaviour-preserving.

Done:
- `efsim rules` takes `--variant <id>=<r>[,…]` and `--scenario-variant <file>` (repeatable): a case grid of lists ×
  scenarios × readings, each case paired against the first on the common seeds and both starts (a scenario variant's
  second start is its zero companion when it has one, else the variant with the second's start energy); `--json`
  writes per-seed rows (the round-61-teams report point 1).
- `rules --json` with one list writes the report as a RulesRecord (rules.ts RULES_RECORD_KIND); team-ab reads it on a
  tree whose rules.ts has it and the prose `--per-seed` only for an older base (the round-60-lock-team-ab-rules report
  point 1); team-ab's queue path takes its lock, snapshot and stdout as LockedDeps, a test seam (point 4).
- A guided search ends with what `--out` carries against the input list (opener, filler, sets, rules removed and
  added), naming a kept edit whose rule `--out` left out as never fired as a deletion (the round-61-teams report
  point 2), and plays the out list against the input on 48 seeds from 2001 (`--verify-seeds`): `--out` is written
  only when the gain clears 2 se, else `<out>.unconfirmed`; the rounds' partial lists go to `<out>.partial` (point 3).
- command.ts `need(n, { atLeast: true })`: "takes at least n arguments" (the round-60-lock-team-ab-rules report
  point 3).
- with-lock `--at` copies the git-ignored folders a command names (up to 64 MB, else a warning) and the git-ignored
  paths a git-ignored JSON file it names lists (the round-61-teams report point 4).
- A `--kind single` job of one thread expected under 10 min (`--expect <min>`, else its recorded runs) runs as a short
  job in the side lane (testlock.ts singleLane; the backlog-after-round-60 point 3, the lead's decision).
- docs/design/tests.md "A kit test and the examples": the four team examples' kit tests read them relative to their
  casts already; kit-antal's fixed frame made relative (the round-61-teams report point 6).
- CLAUDE.md lines in docs/for-the-lead/round-62-b.md.

Checks: team-ab `--force` against 75a0885: every team +0.00% ± 0.00 (the base read through prose, this tree through
`--json`); snapshots:update: no change.

Problems: the first form of the over-cap folder refusal refused a command's own output folder; now a warning.

## 2026-12-08: Friction round 62 agent A: measure and test reach

Goal: five tooling points on measure and test reach, behaviour-preserving
(base 75a0885).

- **The totals job** (the backlog-after-round-60 point 2, the
  round-60-measure-records report point 1): a code variant whose changed
  declarations only the totals read (scripts/measure-totals.ts
  totalsOnly, a TypeScript reach check from composeCheck and the
  worker's own calls) no longer replays: one check per log on the plain
  tree, each variant's entryOfCheck and totals views on it
  (scripts/measure-jobs/totals.ts, JOB_FORMATS `totals: 1`). On 40d9,
  e82d and 3aa6 with three variants the answers equalled each variant's
  own entry job, in 12 s against 23 s; `identity --worker` (a totals
  check with a copy of the tree as its variant) answered the same. Not
  done: the queue-time estimates still count a routed variant as a
  replay.
- **Sides** (the round-60-measure-records report point 3): measure's
  section printers take one record; offsetLines kept its arguments,
  since scripts/snapshots.ts calls it.
- **nearestKeptCommit** (the round-60-test-reach report point 3): one
  ancestor walk in answercache.ts for smoke and keptElsewhere.
- **--with-named-tests** (the round-61-liino report point 4): smoke
  --only-named --moved-from <the run's folder> in the measure's ticket;
  the EFSIM-DONE line names the failing files.
- **test-inputs** (the round-60-test-reach report points 1, 2):
  `--changed --why` via keyReach; tests/snapshots is read file by file
  where a closure names its files (9 test files narrowed at HEAD, 32
  still whole because measure.ts, snapshots.ts or at-commit.ts are in
  their closures). The key's text is unchanged for a test that reads no
  snapshot, so the log check's keys keep their kept runs.

The CLAUDE.md lines are in docs/for-the-lead/round-62-a.md.

## 2026-12-08: Round 61 agent C: the owner's teams under the new combo cue

**Goal.** Re-search the four example teams' rules lists under round 59's
combo cue (it holds only for the combo the shared key fires next), re-run
the gear ascent on the owner's team, and decide what
`liino-combo-cosmovoice=vocalist-only` (in-game test 129) costs the two
Typhoeus teams.

**Done.** Each change is kept only where its paired gain across starts
exceeded twice its error on fresh seeds (2001–2048), not only on the
search's own seeds:

- Ink Melt: the opener starts with Ardelia's battle skill. +3.33% ± 0.91,
  and +6.03% ± 1.19 from zero, which wins back round 59's zero-start loss.
  Laevatain's ultimate, which waits for Corrosion, now waits 10 s instead
  of 21 s.
- The owner's team (Typhoeus-Arcane-Liino-Kay): rule 7 is gone ("Kay's
  ultimate, then Typhoeus's combo"). +0.84% ± 0.38 and +1.18% ± 0.33.
  Typhoeus's ultimate now meets a Staggered enemy for 57% of its damage
  instead of 20%.
- Typhoeus-Arcane-Liino-Perlica: one hand rule, "Perlica's ultimate on a
  Stagger". +2.62% ± 0.72. The guided search kept nothing for this team.
- Estella: the list stays. The guided search's one edit lost −0.48% ± 0.19
  on fresh seeds.
- Gear on the owner's team, from `efsim gear --rules` on its new list:
  - Typhoeus: a second Deep Rampart Comms and Rift Trekker HVY Gauntlets,
    +2.45%.
  - Kay: a Bonekrusha Wristband, +0.23%.
  - Arcane: a Bracing Slab, +0.45% ± 0.66 (noise).
  - The examples keep their gear: the page is the farming list.
- `efsim search` takes `--assume`. The Perlica team's 60 s example is a
  new search under `vocalist-only` and plays 5,460,193 under both
  readings. The old rotation can't start its 14.23 s Liino combo under
  `vocalist-only`, and `repair --reorder` gave only 5,319,334.

**On the merged code** (round 61 A's `liino-soundwave-reach`), all of
this was re-run:

- Both Typhoeus lists still win: Kay +0.89% ± 0.40, Perlica +2.65% ± 0.75.
  No kept list depends on the old reach.
- The gear ascent picks the same three changes.

Under `vocalist-only` on the merged code (seeds 1001–1032):

| Team | Round-57 list | Round-61 list |
|---|---|---|
| Kay | −2.41% ± 0.63 | −0.78% ± 0.67 (noise; +0.09% on 2001–2048) |
| Perlica | −2.12% ± 0.69 | −1.78% ± 0.70 (−2.84% on 2001–2048) |

The Kay team's new list recovers most of round 59's loss under that
reading. Guided searches under `vocalist-only` kept nothing for either
team. The numbers are in docs/teams/*.md and test 129's stakes.

**Dead ends and problems.**

- Hand variants for Ink Melt all lost:
  - a bare Wulfgard combo below 100 SP, −7.9%;
  - Ardelia's ultimate moved, −0.8%.
- A guided `--out` drops rules that never fired. The Kay result's "move
  into set 1" was really deleting rule 7. The lead's proposal is in
  docs/for-the-lead/round-61-c.md.
- `rules --per-seed` plays one list and one start. Three tickets were
  wasted before scratch/r61/teamgrid.ts ran every case through
  rulespool.ts in one ticket.
- tests/kit-camille.test.ts read Golden Age at a fixed 20 s. The new
  Perlica example's first Liino combo is at 25.33 s, so the test now reads
  relative to that combo.

## 2026-12-08: Round 61 A: Liino's soundwave reach and her Medicant layers

**Goal.** Liino's row (31 fights, |damage error| 8.1%, own one-sided 14.4%, bias −0.0%): split her one-sided
landings by kind, decide whether her weapon's Medicant layers are an export gap or a kit error, fix what a
simulation reads.

**Found.** The layers are a kit error, not a gap: the listing's count is the damage's on 10,474 of 10,573 clean
teammate hits (scripts/probes/liino/medicant-layers.ts). Each Vocalist tick and Cosmovoice beat is a soundwave
projectile whose SkillData heals the operator it hits, and the kit healed every teammate at every tick: the replay
gave the other teammates 3.76 layers in Vocalist where the damage has 2.25. The log's sinces
(scripts/probes/liino/soundwave-reach.ts) show the controlled operator reached at 0.73 of the ticks, the others at
0.38. Her one-sided landings are the beats' and volleys' reach and placement (beats no cast 4.28, volleys no cast
1.58, twins, the opening's unlogged projectiles, finale tails): positions and placement, log-only; the beats' reach
is follower-reach already. docs/open-problems.md "Liino: her one-sided landings and her Medicant layers".

**Done.** Kit assumption liino-soundwave-reach (default `logged`: one roll per soundwave, everyone 0.39, the
controlled operator alone 0.34, nobody 0.27; `team` the old kit). The beats' heals moved from their hits to trigger
actions (first_beat_heal for the first). The log check takes each tick's outcome from the listing (choices.ts
reachChoices; a log listing no Medicant, 1d91, rolls). The rolls alone give the damage's layer means (Vocalist:
controlled 3.53 against 3.53, the others 2.07 against 2.23; Cosmovoice others 3.69 against 3.30). tests/kit-liino.test.ts (the shares over 100 seeds) and
tests/kit-liino-reach.test.ts.

**Measured** (measure --base 9ddd7e3): development plain 87.4% → 87.2%, mismatch 2.5% → 2.7%, |damage error| 0.8%
unchanged, bias beyond ±2% 30 → 28 (Ardelia +0.85% → +0.38%); hold-outs unchanged (one worse, aggregates). Most of
the plain loss is 1d91 (354 → 295 plain, its damage error 2.4% → 1.0%): with no listing its layers roll and can't
match hit by hit. af7c and 9c6e moved through the hidden holds and the beats' placement, log-only. Kept: the
simulation read about 1.5 layers too many on every teammate. team-ab: typhoeus-arcane-liino-kay −0.65% ± 0.03,
typhoeus-arcane-liino-perlica −0.61% ± 0.03 on the objective; four example snapshots moved (snapshots:update).

**Dead ends.** The choose in the ultimate's cast trigger broke the kit's SkillData duration check (a cast trigger
with a choose is left out of it), so the first beat's heal is a trigger of its own. Rolls alone (no log decision)
measured development plain 87.1%.

## 2026-12-08: Round 61 agent B: Arcane's one-sided landings by class, her bias spread, ultimate 2's Amp

**Goal:** accuracy round 61, agent B (base 9ddd7e3): Arcane, in both of the owner's teams and the most-logged
operator (71 development fights). Her one-sided landings by class, her bias spread, and a fix wherever a class is a
mechanism a simulation reads.

**Found** (docs/open-problems.md "Arcane, round 61"):

- **One-sided landings by class** (`zmdlogs totals --all --operator Arcane --json`, `followups --all --operator
  Arcane`): bursts, INT lasers, Cluster Strike lasers, explosions and basic attacks each net within 0.1% of her
  logged total but the INT lasers' held finals (−0.48%: 00ae, a7a7). Cluster Strike: 349 landings, 283 paired at
  |Δ| 0.06 s; the replay-only and log-only lasers pair by fight (holds the placement puts after the lasers); the
  strikes the log lacks altogether are Final Strikes 0.4–0.7 s before the kill (bb80, d469, e30b) and c77c's
  replay-only floating attack 5. Explosions: 148 of 169 paired; the rest held by stops placed a frame after the
  boom (cb92 54.57 against Last Rite's stop at 54.60 s) or round 49's team-wide gap. No count, pace, status tick or
  value of hers is off.
- **Bias spread** (`operator-bias.ts --fights --operator Arcane`, `mismatch-causes.ts Arcane`): scatter by fight;
  every kind's median +0.00%; the pooled basic −0.87% is 2495's Tower 24 stretch. The fights beyond ±2% are a stage,
  Liino's listing and Medicant layers, Ardelia's Susceptibility, one burst cluster and c77c.
- **Resources and gates** (`--kept-from 9ddd7e3`): energy, SP and cooldowns right (1 later ultimate short by 1
  energy, 6 COOLDOWN lines, Tower 25 and Empyrean rates).

**Done:**

- **Ultimate 2's INT Amp ends at her next combo** (kit ult2_amp_end on basic and combo casts; c065691): c77c 72.64
  and 130.44 s, the combo after the ultimate and everything after it ×0.856 the replay's with the Amp; a battle
  skill right after keeps it (a7a7, c77c). tests/arcane-int-logs.test.ts. measure --base 9ddd7e3: c77c mixed (plain
  842 → 857, mean |per-hit error| 1.49 → 1.26%, damage −0.1 → −1%: the Amp's excess had hidden other undercounts),
  everything else unchanged, hold-outs unchanged; development operator bias beyond ±2% 30 → 29. team-ab against
  9ddd7e3: every team's own fight the same (the owner's teams play Arcane in WILL).
- The kit's finisher-strike note corrected from the data: the path shares the Final Strike path's 0.4 s marker and
  gives one strike per Stagger break (is_power_attacked, reset at abilityEvent 21); not modelled, no log case.

**Left** (open-problems): her INT battle skill pressed during ultimate 2 before its window (three presses, the hit
within 0.13 s of the ultimate's own); 6271's logged explosions without an Imprisonment tick in the replay; c77c
78.04 s's final INT laser ×1.62.

**Scoreboard** (snapshots:update): development plain 87.4% unchanged, mismatch 2.5%, mean |damage error| 0.8 →
0.9% (c77c's offset undone); development stage fights plain 85.6 → 85.7%; hold-outs, verified, earlier and several
targets unchanged. Arcane's row: plain 89.3 → 89.4%, beyond ±2% 7 → 6 of 71; every operator-fight beyond ±2%
54 → 53.

## 2026-12-08: Friction round 60 agent D: records, small tools and the paperwork

Goal: friction round 60's agent D (base b4e3b2b, beside agents A, B and C): five report points and the round's
paperwork for all four agents.

Done:
- `friction.ts outcomes --commits` drafts each done point's text from its commits' subjects, each after the agent
  whose merge brought it (agentsOf: the innermost merge naming one; `--agents <branch>=<letter>`; the checked-out
  branch's own line is its own), and `friction.ts summary` drafts the round summary's "What changed". This round's
  outcomes and summary were drafted with it; only the two "already so" points, the partial ones' commits and the
  noise of CLAUDE.md-proposal commits needed hand edits (the round-58-splitting-and-smoke report point 1).
- check-links skips an example citation: right after "e.g." or on a `cite-example:` line (that report's point 3).
- `gamedata who` matches an integer id as a JSON number: `who -- -438154626` names Liino's Vocalist tag's applier
  and its two checkers (the round-59-combo-windows report point 6).
- shut-presses.ts prints the measure that keeps the answers a side lacks (the round-59-cooldowns report point 4).
- An engine record: TimelineState.comboWindow and its WindowEvents carry `event` (WindowOpener: type, kind, what,
  operator, forced), made in actions.ts windowOpenerOf (the openCombo action is there, not in landing.ts as the
  brief said); the state key leaves it out; windowhistory.ts openerWords; window-openers.ts drops RECORD_KINDS and
  its frame match (Kay's "no record at its frame" openings now read "inflicted nature by Arcane" and the like). The
  views' part (`replay --windows`, gates, openerAhead's copy) is the new backlog's point 4 (the round-59-combo-windows
  report point 4).
- The paperwork: docs/friction/2026-12-08-backlog-after-round-60.md (four points), the outcomes of the seven reports
  and the old backlog, moved to docs/friction-done/, docs/friction-done/2026-12-08-round-60.md, the roadmap line.

Checks: one measure ticket with `--with-smoke --with-team-ab b4e3b2b --with-identity b4e3b2b`: identity the same
(0 of 100 development replay records, hold-outs a count), team-ab unchanged, every measure line the same. The smoke
in that ticket failed on kit-arclight's exact comparison of a window entry (now with `event`); fixed, smoke passed.

Problems: the first `who` usage edit put backticks inside the usage template literal (a parse error lint caught).

## 2026-12-07: Round 60 agent A: measure's kept records

**Goal:** friction improvement round 60, agent A (base b4e3b2b): what measure keeps and what the views read back
without a replay, and the totals-only measure's seam (the backlog-after-round-58 point 2; the round-58-records-views
report points 1–2; the round-59-combo-windows report points 1, 7, 8; the round-59-cooldowns report points 2–3).

**Done:**

- measure's section headings name a variant's after side ("→ variant 1 (…)"), not "measured" (a48c9ba).
- A view at a tree whose code kept no records names the newest commit among HEAD and its 29 ancestors whose code
  did (measuredrecords.ts keptElsewhere; keptMissingLine says it before the lock's queue), and `--all` says it leaves
  out the several-targets logs (fd699ba).
- `zmdlogs decisions` reads measure's kept decision lines (a new view record, `decisions`; `--kept-from`, `--fresh`);
  checked equal to a fresh replay's lines on 3f78, 79cc, 4bfc, 40d9 and 1d91; `--all --kind COOLDOWN` gives round
  59's 31 in seconds (feebb4a).
- The gate rows' older icons carry their class (PressIcons.why: `pressed`, `slow-down`, `cooldown`, `other`);
  measure's Time gates line sums them per group ("older icon up") and lists the development classes by operator
  that moved; combo-order.ts reads the kept rows (`--fresh` replays). At 18b8eb0 over the 100 development logs: 240
  presses with an older icon up, 37 of them only behind windows a press already ran in (combo-order's replay counts
  those as no icon), 73 inside one slow-down, 73 opened inside the cooldown, 57 other (6a48d29). combo-order
  `--fresh` (its own replay) at the same code: 230 (80, 85, 65): the two agree press for press on 79cc, 4bfc and
  1d91 but not over every log (the engine's icon queue reads an operator's own-skill windows by their own skill,
  the probe by every combo of the operator: Rossi's 9 "opened inside its cooldown" are the probe's alone).
- docs/design/tests.md "The time-gate counters": the six counters side by side (0b7c546).
- snapshotentry.ts entryOfCheck (825a5af) and scripts/probes/totals/cross-tree-entry.ts (8107d27): a variant
  tree's entryOfCheck on this tree's check gives the variant's own entry (LEAVING_EDGE_MS ×4 on 3aa6, 9c6e, e82d,
  40d9), 0.01–1.0 s against 0.3–18 s.

**Decisions:** the decision lines are a describing record (no JOB_FORMATS bump: an answer kept without it reads as
missing). The `pressed` class keeps the engine's icon queue (GateRow.icons) and combo-order's count reconcilable
instead of changing either. The totals-only worker job, its safety check and measure's routing are carried (a
round's work); the variant tree needs its own GameData (its fixtureData refuses another module instance's).

**Checks:** identity against b4e3b2b the same (every replay record, the data); measure against b4e3b2b: no log's
verdicts moved; snapshots:update unchanged.

## 2026-12-07: Round 60 C: test reach, guards and smoke

Goal: friction round 60's agent C, nine points on which tests a change
pays for, the bash guard, smoke and the finding tools. Base b4e3b2b.

Done:
- bash-guard: an excluding pathspec (`':!…'`, `--exclude=`) may name the
  verdict file. A commit by pathspec is refused for a path git doesn't
  know (`git add` it first), and for TypeScript that lint:changed didn't
  pass at those contents. lint:changed writes the pass record,
  scratch/lint-changed.json; `--no-verify` overrides.
- lint:changed REGISTRY_CHECKS registers every test that scans a
  packages/ folder (`scan: true` beside a test name). test-inputs.ts
  SOURCE_SCANS reads the same list, and tests/test-inputs.test.ts fails
  for an unregistered scanner.
- smoke: `--examples --assume <id>=<r>` gives each example's total under
  the readings beside its default. Its moved logs come from the nearest
  first-parent ancestor whose code has kept answers (30 commits, stopping
  at the base's code), and it says so.
- `zmdlogs which` searches scripts/probes/. scratch-template.ts keeps its
  work in `main` behind an entry guard, with its helpers exported.
- The pending logs' check's reach: test-inputs.ts logCheckKey and
  `--log-reach`. snapshots:update copies the pending and hold-out files
  from a kept run of the same check inputs. premerge reuses the pending
  log test files' passes at a narrow key that an examples.json move
  leaves as it was.

Decisions: the reach is file-level inside the named closure (the
per-file reuse premerge already trusts), not function-level: safe for
any file the check imports. The copy moves the hold-out verdict file as
bytes from git's object store, never read.

Checks: identity against b4e3b2b came back the same (0 of 100
development logs, hold-outs 0 differ). snapshots:update: no log's
verdicts moved.

CLAUDE.md lines: docs/for-the-lead/round-60-c.md. Report:
docs/friction/2026-12-07-round-60-test-reach.md.

## 2026-12-07: Round 60 agent B: the lock, team-ab and rules lists

Goal: friction round 60's theme of comparing teams and rules lists and of jobs at fixed code (base b4e3b2b).

Done, a commit each:
- team-ab: identity and seeds in one short ticket for the default teams (the round-59-combo-windows report point 2),
  and a paired change ± se row per start plus the objective across starts (the round-59-rule-driver report point 1),
  from `efsim rules --per-seed`; a base without that option gets no paired rows, said on stderr.
- with-lock `--at`: the command's files checked at queue time: a git-ignored one copied into the copy, one the commit
  lacks refused before the queue, one that differs said, an absolute script path refused (the round-59-rule-driver
  report point 2 and the round-59-cooldowns report point 5, one fix).
- `efsim simulate|repair <ref>:<path>`: a scenario at a commit, its builds from the same commit under
  scratch/at-files/ (the round-57-teams report point 6).
- Fixed-shape rules lists for tests, tests/helpers/rule-lists.ts (the round-57-teams report point 5).
- The searches' `--out` and `efsim rules --format` in the examples' form; the guided search flags a never-fired rule
  and leaves it out of `--out` when every run is the same without it; a round's estimate on stderr (the
  round-57-teams report point 2).
- `efsim rules <scenario> <a> <b>…` (or a folder, `--priorities`): several lists on common seeds and both starts in
  one table, with the engine's rulesFight (the round-57-teams report point 1).

Decisions: the per-seed numbers go through a prose line, not a JSON output, to keep the change small; my own report's
point 1 asks for `efsim rules --json`. Point 1's third suggestion (single-threaded jobs of minutes in the side lane)
is left: `--kind short` already is that lane, and changing which kinds share it is a scheduling decision of its own.

Checks: identity against b4e3b2b the same (0 of 100 development logs, 0 of 29 hold-outs), team-ab unchanged,
snapshots:update "No log's verdicts moved", nothing written. CLAUDE.md lines: docs/for-the-lead/round-60-b.md.

## 2026-12-07: Round 59 agent A: cooldowns that end late

**Goal:** which combo cooldowns end late in the replay, by how much, and why (round 58: 41 presses of
`gates --windows-in-cooldown` before the replay's ready frame, 18 of the 56 presses combo-window-cooldown `shut`
turns shut); fix what the simulation reads, then re-read how many presses `shut` still closes.

**Done** (docs/open-problems.md "Time gates" items 4 and 9):

- **The view's own error.** 15 of the 41 were another combo's press matched to a window (Rossi's combo 3, Camille's
  Hunter Pursuit): gatesview.ts gateRows matches only the window's own combos (windowSkillsOf).
- **The cases.** 36 COOLDOWN lines at 1ce3b19 by what set each ready frame: Wulfgard's P5 combos inside his own
  ultimate 4 (log reconstruction, known), Tower 25's rate 9, Zhuang Fangyi's Empyrean 1, Rossi's seq2_timeout 1,
  first casts inside a teammate's ultimate stop 5, inside a combo slow-down 3, and a scatter under 0.5 s. No
  operator's table is too long (the smallest slacks sit at +0.3–0.9 s per operator).
- **Zhuang Fangyi's one-way cooldown group** (a simulation change): ult_base's ChangeSkillAction takes the plain
  combo's progress into combo_skill_ult (`inheritOriginSkillCdProgress`), the swap back none. KitSkill
  `cooldownGroupSets: false` (model, kits.ts, schema; resources.ts castCooldowns): the Empyrean combo reads the
  group and sets only its own. 4bfc 98.23 s (5.17 s early) is gone; no team has her.
- **A combo pressed inside a teammate's ultimate stop** (log replay only): the placement backs its start out of the
  first hit after the stop, the operator frozen, so the cooldown started 0.1–0.8 s before the stop's end. Replay
  reading `combo-press-in-stop` `press` (replayrun.ts heldPress → drivers.ts ReplayCastOptions.cooldownFrom →
  casting.ts CastSkillOptions.cooldownFrom): the cooldown runs from the stop's start, its window's opening or its
  ready frame, whichever is latest. 906 combo pairs (scripts/probes/timing/combo-in-stop.ts): early 17 → 13, the
  five firsts inside an ultimate stop all at or past their ready frame; of 41 seconds inside one only d7fb's
  Typhoeus would turn early (−0.53 s), so the reading is the first cast's alone.

**Measured** (1ce3b19 → 89ecf01, every log): no verdict, total or bias moved (the casts are placed from the log);
time gates' cooldown early development 33 → 30 of 1048, hold-outs 32 → 27 of 476 (aggregate), earlier 2 → 0; `decisions --all --kind COOLDOWN` 36 → 31 lines.
`shut` now closes 41 of the development group's presses (was 47); over the 100 development logs 56 → 48, of them 14
pressed before the ready frame (was 18; 8 within 0.4 s) and 33 after it: a window question, so in-game test 128
still decides `trigger` against `shut`. team-ab: every team's fight the same (no 32-seed run needed). Smoke's one
failure was the Zhuang Fangyi kit test pinning the two-way group (updated).

**Left** (item 4's Still possible): Tower 25's high-n rate pairs (up to 4.8 s, cb92), Rossi's seq2_timeout (207f
2.10 s, one case), first casts inside a combo slow-down (Arcane 3f78, 4d60; Avywenna 4360; a press at a combo
slow-down's start would make second casts early, not built), c4f3's Estella 0.63 s with no stop.

**Decisions:** the press reading stays out of the simulation (a simulated combo's cast frame is its press);
one-way group as a kit field read from the swap's data, not an engine rule on swaps.
