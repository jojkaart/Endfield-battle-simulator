# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 335 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-07: Round 59 agent B: combo windows the game may not show, Liino's Cosmovoice

**Goal (base 1ce3b19, beside agents A and C):** windows the engine opens that the game may show no icon for
(open-problems "Time gates" items 6 and 9's "others"): Liino's first, then Gilberta, Xaihi and Kay; fix a hidden
opener in the kit, or make an in-game test.

**Done:**
- scripts/probes/timing/window-openers.ts: an operator's window openings by kind (the kit trigger, her own state
  buffs with `--state`, the event and its maker); each opening holds the icon to the next opening, the first press
  or the end (a segment); per kind the segments a press ended, and those "passed over" (another operator's newer
  icon pressed while it was up, which the oldest-first key of test 126 can't do with this icon there).
- Liino, 36 development logs: Vocalist 153 segments, 90 pressed, 5 passed over; Cosmovoice 58, 1 pressed, 12
  passed over. The one is d774 21.37 s, the only Cosmovoice combo in the logs and in-game test 27's evidence that
  her combo opens there; its window opened at 8.90 s in Vocalist and stays open to the press without the Cosmovoice
  refresh. The data agrees with the logs: the text names Vocalist alone, and her trial's TriggerComboSkillAction
  checks the Vocalist tag, which Cosmovoice's buff doesn't carry. Her Vocalist kinds (a teammate's reaction, a
  consumption) are all pressed.
- Kit assumption liino-combo-cosmovoice (`opens`, the default; `vocalist-only`), an openCombo twin per trigger
  gated on vocalist_stance (tests/kit-liino-log.test.ts, d774 under both). In-game test 129, second in the queue;
  test 27's paragraph points to it.
- The scatter: Gilberta's Combustion windows 14, 1 pressed, 0 passed over (mostly at fights' ends); Xaihi 25, 21,
  3; Kay's burst windows 204, 59, 4: no hidden kind. combo-order.ts at 33d4865: 228 presses with an older icon up
  (80 one slow-down, 84 in the cooldown, 64 other: Liino 18, Perlica 10, Kay, Rossi, Gilberta 6 each).

**Measured:** `vocalist-only` beside 1ce3b19 (every log): no verdict moved in any group, development or hold-outs;
totals, bias, whiffs and combo-window shut presses unchanged (development 20 of 1202, hold-outs 10 of 566).
combo-order: older icon up 228 → 215, other 64 → 49 (Liino 18 → 1). team-ab --variant: the Kay team −1.81% sustained
DPS full, −2.46% zero; the Perlica team −2.02%, −2.57%; Estella's and Ink Melt unchanged. The plain tree (default
`opens`) moved nothing.

**Decisions:** the default stays `opens`. `vocalist-only` is the likely reading (data and logs), but the Perlica
team's example (examples/, not this agent's) stops playing under it (its Liino combo at 14.23 s, in Cosmovoice), and
`efsim repair` drops 18 of its steps. The flip is docs/tried/2026-12-07-liino-combo-vocalist-only.diff, held back for
test 129 or for the lead with the example rebuilt. Round 57's "+15% from pressing Liino's combo whenever lit" in the
Kay team's page includes Cosmovoice presses: under `vocalist-only` that team's number is about 2% lower.

**Dead ends:** a stretch-level split (a stretch filed by its openings when all share a kind) left most of Liino's
stretches "mixed"; the per-opening segments separate the stances.

## 2026-12-07: Round 59 agent C: the rule driver under the oldest-first order

**Goal.** Round 59's rule-driver lead (base 1ce3b19): under `combo-queue` `queue`, make the rule driver's `combo` cue
the combo the shared key fires next; say in `efsim diagnose` how long each combo waited behind an older icon and
whose; drop checkRuleRun's false cut of Arcane's array so the Kay team joins the stepping test. Simulation only: no
log check, no snapshot but the examples'.

**Done.**
- **The combo cue** (policy.ts `comboIcon`, `comboNext`; docs/design/rules.md "The combo cue under the queue"): it
  holds while the combo's icon is up and timing.ts `windowsAhead` names nothing ahead of it (under `free` as before).
  The reaction delay runs from the icon's coming up: playRules reads an icon cue's onset with the icon up
  (`CueEnv.iconUp`) and its firing with the queue, so a combo fires as soon as the player's own press of the older
  icon makes it next. A fresh delay from becoming next (the first version) cost three of the four teams 0.5–0.8%
  (paired, 32 fresh seeds, both starts). Paired against the base, the kept version (objective across starts):
  Estella −0.17% ± 0.32, Ink Melt +3.29% ± 0.82 (full +9.58% ± 1.31, zero −3.02% ± 1.21), Kay team −0.10% ± 0.36,
  Perlica team −0.06% ± 0.23: noise but Ink Melt.
- **The hand guards**: Ink Melt's rule 5 "no other combo lit" (round 57) is implied by the cue: dropped, +0.06% ±
  0.55, complexity 60 → 57. The Kay team's rule 7 had stayed unguarded (round 57: the guard −1.10% ± 1.47, no gain) and
  needs nothing now.
- **diagnose**: per combo the seconds its icon was up, behind an older icon (and whose), and holding newer icons;
  findings for a combo icon that holds newer ones with no rule pressing it, and for a rule whose first press came
  while a later combo step's icon waited behind an older one (`PolicyDiagnosis.startedBehind`, through a fifth
  `PolicyObserver.press` argument with the state).
- **checkRuleRun**: `ultimateBuffs` leaves out a buff a trigger ends while giving a buff another ultimate of the kit
  needs (`available`): only Arcane's gloompurger_array (into gloompurge_arcana) over every kit; Liino's
  cosmovoice_amp stays a cut. The Kay team is in tests/policy-stepping's EXAMPLE_TEAMS; the checks moved to
  tests/policy-checks.test.ts (the file passed 40 s; scripts/split-tests.ts).
- **team-ab** at the final code against 1ce3b19 (sustained DPS, 32 seeds, full energy / from zero): Estella 63,953 →
  64,039 (+0.13%) / 61,009 → 60,708 (−0.49%); Ink Melt 66,722 → 73,311 (+9.88%) / 66,406 → 64,285 (−3.19%); Kay
  team 95,216 → 95,327 (+0.12%) / 97,491 → 97,185 (−0.31%); Perlica team 68,774 → 68,779 (+0.01%) / 69,950 → 69,863
  (−0.12%). `npm run smoke` passed.

**Decisions.** No registered reading for the old cue: it is a model of the player, not of the game, whose order is
combo-queue's; the evidence is in rules.md. The icon-up onset over a fresh delay: the player has seen the icon and
the press that makes it next is the player's own.

**Dead ends.** Bare Wulfgard and Ardelia combo rules after their Ink Melt sequences (as rule 6 is for Laevatain):
−6.74% ± 0.78 (Wulfgard's), −6.54% ± 0.82 (both): docs/tried/2026-12-07-ink-melt-bare-combos.diff. Ink Melt from
zero stays 3.0% below its round-57 number: its list was searched under the old cue; a guided search under the new
one is the next step (open-problems "The rules lists under `queue`").

## 2026-12-07: Round 58 agent C: splitting, smoke's moved logs and the paperwork

Goal: friction round 58, agent C's points (base 37962eb): the splitting tools, smoke naming the logs a change moved,
friction.ts's weights, a hot-path doc; then the round's paperwork after A's and B's merges. No number was to move.

Done, a commit each (the round summary, docs/friction-done/2026-12-07-round-58.md, lists the hashes):

- friction.ts `size` and `--split` count a point's own `- **Weight:** n` line over the engine rule.
- scripts/split-tests.ts moves tests out of a file by title substring (describes whole), both files pruned
  (prune-unused), the counts checked; it refuses an existing destination and stages the new file (`git add -N`).
  tests/target-statuses.test.ts (51 s at the base) went through it: tests/target-statuses-9c6e.test.ts (27 s),
  tests/slow/target-statuses-assignment.test.ts (28 s), the main file 6 s; 18 tests in all.
- split-module.ts moves into another folder (`--to <path>`, the specifiers respecified, `--via <barrel>` re-exports
  there), a cited folder follows the move, and the new file joins its folder's default lead-files family.
- docs/for-the-lead/: a branch's CLAUDE.md lines as edit.ts blocks. `check-links --propose <slug>` writes a stale
  CLAUDE.md citation's line there, doc-links accepts a citation a proposal fixes, and `npm run merge` prints the
  proposals a merged branch brings. split-module no longer edits CLAUDE.md. C's own lines:
  docs/for-the-lead/round-58-c.md.
- smoke names the development logs a kept measure of its code moved against its base's (entry, decisions, details
  and records compared, never seconds), and their test files; `--named` runs them. It reads only the answer cache:
  "no kept answers" when no measure of the code ran.
- docs/design/rules.md "Hot-path shapes": the object shapes measured cheap or slow on the rule driver's path.

Decisions:

- smoke reads the answer cache rather than replaying: a replay of every log is measure's, and smoke stays under
  two minutes. A code with no kept measure says so instead of guessing.
- A proposal is a file, not a CLAUDE.md edit on the branch: CLAUDE.md is the lead's, and the branch's doc-links
  test passes with the stale citation's fix proposed rather than applied.

Paperwork: six reports and round 56's backlog are in docs/friction-done/ with their outcomes. The new backlog is
docs/friction/2026-12-07-backlog-after-round-58.md: points 1 (the owner's) and 2 carried whole, point 2 with B's
seam (snapshotentry.ts snapshotEntry into composeCheck and entryOfCheck); round 56's point 3 closed. The roadmap's
friction line is updated. The three round-58 reports and round 57's teams report stay open for the next round.

Final checks after main's merge (7a5f21a, A's and B's branches): snapshots:update said "current" (every suite's
inputs as at a kept run) and left the snapshots and docs/accuracy.md unchanged; premerge passed, every group
unchanged, "No log's verdicts moved", "ready to merge into main". No package, kit or example file differs from main,
so the team numbers can't move.

Problems: the README example of a proposal with nested fences showed its conflict markers to damagedText (one fence
now), and a comment's example citation in split-module.ts read as a stale one to doc-links (reworded, 0fb3fb8).
