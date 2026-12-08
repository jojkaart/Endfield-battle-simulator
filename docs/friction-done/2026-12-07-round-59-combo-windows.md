# Round 59 agent B: combo windows the game may not show (2026-12-07)

Task: agent B of accuracy round 59 (base 1ce3b19). Split Liino's combo windows by what opened them, along with the
scatter's openers (Gilberta, Xaihi, Kay). Fix an opener the game doesn't show, measure the fix (scoreboard, presses
with an older icon up, shut presses), run team-ab, and write an in-game test. Outcome: the kit assumption
`liino-combo-cosmovoice` (default `opens`, the reading `vocalist-only` held back as
docs/tried/2026-12-07-liino-combo-vocalist-only.diff), the probe scripts/probes/timing/window-openers.ts, and in-game
test 129. Branch `worktree-agent-acda5c5baeb7b205c`, merged as 2dbe50d.

## 1. Two whole-log replays behind the lock to count presses that measure's kept records already describe

- **What happened:** the brief asked for a measured fix's "presses with an older icon up". measure's summary has no
  such line. Its "Time gates" section gives lock, cooldown and "combo window shut" counts, but not the order of
  presses against the icons up. So I ran scripts/probes/timing/combo-order.ts --list twice under
  `with-lock --kind single`: once plain and once with `--assume liino-combo-cosmovoice=vocalist-only`. They held the
  lock for 819 s and 873 s, plus their waits, and replayed every development log that measure had just replayed
  for the same code and readings. Its classes ("inside this press's slow-down", "opened inside its cooldown",
  "other") are also not split by the older icon's operator. To see that the change moved Liino's "other" presses
  18 → 1 (of 64 → 49), I wrote scratch/others.ts, which parses the `--list` lines ("older: Liino 7.73 (…; other)")
  and tallies them by operator.
- **Cause:** measure keeps GateRow.icons (gatesview.ts pressIcons: the older and newer icons up at each press) and
  GateWindow.ready. These are the inputs combo-order's count and two of its three classes need. But measure's
  gatesLines doesn't sum them, and combo-order.ts replays instead of reading kept records through
  scripts/measured-records.ts, as `zmdlogs gates`, `resources` and the bias probe do.
- **Suggestion:** (a) measure's Time gates section adds a line per group: "presses with an older icon up n → m
  (inside one slow-down a, opened inside its cooldown b, other c)". Compute it from the kept gate rows, the same way
  shutPressLines reads them, with the development rows by the older icon's operator ("other: Liino 18 → 1, …").
  (b) combo-order.ts reads the measured records at this code and readings (`--kept-from <ref>`, `--fresh` to
  replay), and its summary ends with each class split by the older icon's operator. Where the SAME_SLOWDOWN class
  needs the older combo's next press frame, which GateRow may not carry, the row gains it as a describing field.
- **Files:** scripts/measure.ts (gatesLines), packages/logs/src/gatesview.ts (GateRow, if a field is added),
  scripts/probes/timing/combo-order.ts, scripts/measured-records.ts, tests/measure.test.ts, tests/gates-view.test.ts.
- **Weight:** 3
- **Why it helps:** every combo-window round (51, 53, 57, 59) asks this question of a measured change. It becomes a
  line of the measure that already ran, instead of about 30 minutes of lock-held CPU plus two queue waits, and the
  per-operator split saves a scratch parser.

## 2. team-ab --variant queues twice: 37 minutes of waits for a few minutes of runs

- **What happened:** `node scripts/team-ab.ts --variant liino-combo-cosmovoice=vocalist-only` waited 19 min for the
  identity phase's ticket ("team-ab identity: the test lock's turn came after 19 min"). After that phase found two
  teams moved, it queued again and waited another 18 min for the seeds ("team-ab seeds: the test lock's turn came
  after 18 min"). Both phases were short jobs, and the runs took a few minutes.
- **Cause:** scripts/team-ab.ts `locked` runs the phases as two runLockedAsync tickets (identity as `short`, then
  the seeds as seedsKind(teams)). The second ticket goes to the back of the queue, behind whatever arrived during
  the first wait. With the default four teams, both are short (SHORT_SEED_TEAMS = 4), so splitting them saves
  nothing in the lock's lanes.
- **Suggestion:** when seedsKind of the teams the identity phase could move is `short` (always so for the default
  teams), run both phases in one short ticket. Its estimate is identity plus the seeds of every team the call names
  (the worst case), and the seeds still run only for the moved teams. Keep two tickets only for a `--team`/`--force`
  set large enough to make the seeds a long job.
- **Files:** scripts/team-ab.ts (locked, the `--phase` handling), tests/team-ab.test.ts.
- **Why it helps:** it halves a variant's or kit change's team-ab wall time in a busy round. CLAUDE.md asks for
  team-ab on every kit or engine change, so every round pays this.

## 3. `zmdlogs which` doesn't search scripts/probes/, where the window tools are

- **What happened:** I needed "per opening of a combo window, was it pressed from or passed over by another
  operator's press". `zmdlogs which` named gates, `--windows-in-cooldown` and `replay --windows`. It never named
  scripts/probes/timing/combo-order.ts, unused-windows.ts or kept-triggers.ts, which are the closest tools. I found
  those only through CLAUDE.md's prose. Classifying whole stretches (unused-windows.ts) left most of Liino's stretches
  "mixed", so I wrote scripts/probes/timing/window-openers.ts (per-opening segments by trigger, state or event,
  counting "pressed" and "passed over"). That probe is now just as invisible: `zmdlogs which "window openings passed
  over by another operator's press"` doesn't return it.
- **Cause:** packages/cli/src/which.ts allScriptEntries reads `readdirSync(join(root, "scripts"))`, the top level
  only: 60 scripts. The 153 probes under scripts/probes/*/ are left out, although tests/script-help.test.ts holds
  each of them to a `--help` header, and scripts/probes/README.md gives each one a line.
- **Suggestion:** allScriptEntries also reads scripts/probes/*/*.ts, as `node scripts/probes/<topic>/<file>`
  entries, ranked like the rest. If the probes' headers are too long to rank well, also read
  scripts/probes/README.md's one-line descriptions.
- **Files:** packages/cli/src/which.ts (allScriptEntries), tests/which.test.ts.
- **Why it helps:** most diagnosis questions are first answered by a probe. The brief's "ask which first" then finds
  them, and a new probe becomes findable on the day it lands.

## 4. The window history doesn't record what event opened a window, or whose

- **What happened:** window-openers.ts keys each opening by its event (a reaction, a burst, a consumption) and, for
  Liino, by the stance she was in. WindowEvent carries only `by` (the trigger id) and `source` (an infliction element
  or a physical status: model.ts EventSource). So the probe looks up `replay.reactions` at the opening's frame and
  matches the trigger's `on.event` through a hand table (RECORD_KINDS). Kay's openings show the gap: many lines read
  "inflictionApplied (no record at its frame)" or "burst (no record at its frame)", because those events leave no
  reaction record. The question behind in-game test 129, whose reaction lit the combo (Liino's own or a teammate's),
  could be answered only by matching frames.
- **Cause:** timeline/landing.ts writes comboWindow and its WindowEvent from the trigger's `seen` source, and drops
  the BattleEvent that fired it (its type and its operator).
- **Suggestion:** the comboWindow entry and its WindowEvent (opened, refreshed, shut) carry
  `event: { type, operator? }` from the BattleEvent that fired the openCombo trigger. STATE_KEY leaves it out, as it
  does `forced`, since it only describes. windowhistory.ts's `source` words use it when present, and `replay --windows`
  and gates print "by Arcane's corrosion". window-openers.ts then drops RECORD_KINDS.
- **Files:** packages/engine/src/timeline/state.ts (comboWindow), packages/engine/src/timeline/landing.ts,
  packages/engine/src/timeline/statekey.ts, packages/logs/src/windowhistory.ts, scripts/probes/timing/window-openers.ts,
  tests/state-key.test.ts, tests/window-history.test.ts.
- **Why it helps:** every combo-window question splits openings by their event and its owner first. Today that is a
  frame match that fails for event kinds without a record.

## 5. smoke --examples can't run under a reading, so a default flip's example breakage was found by editing the kit

- **What happened:** to see whether `vocalist-only` could become the default, I flipped the default in
  chr_0035_liino.json and ran `npm run smoke -- --examples`.
  examples/typhoeus-arcane-liino-perlica.scenario.json stopped playing (frame 427: "its combo trigger hasn't
  happened"). That example is not my file, and `efsim repair` would drop 18 steps, so I reverted the kit, re-ran its
  tests, and kept the flip as a held-back diff. team-ab --variant reported the same breakage as a row, but only after
  its 19-minute wait (point 2).
- **Cause:** scripts/smoke.ts `--examples` simulates each example under the defaults only. `efsim simulate` and
  `repair` take `--assume`, but smoke has no way to pass a reading to each example.
- **Suggestion:** `npm run smoke -- --examples --assume <id>=<r>` (repeatable) passes the readings to every example's
  simulate. Like team-ab's variant table, it prints only the examples that stop playing or whose total moves under
  them.
- **Files:** scripts/smoke.ts, a new tests/smoke-examples.test.ts (no test file covers smoke.ts's options today).
- **Why it helps:** a kit assumption's default flip is judged in seconds without touching the kit. Measure and
  team-ab already take readings, so smoke is the one check of the three that doesn't.

## 6. `efsim gamedata who` misses a numeric id such as a tag

- **What happened:** the decisive data fact was that Liino's trial listener (buff_chr_0035_liino_chrdung_combo_teammate,
  TriggerComboSkillAction) checks tag −438154626, and that only buff_chr_0035_liino_normalskill_music_tag (Vocalist)
  applies that tag. `npm run -s efsim -- gamedata who -- -438154626` answers "no fetched BuffData or SkillData file
  names it". I found the applier by reading `gamedata tree` of each Liino buff in turn.
- **Cause:** packages/cli/src/gamedata.ts whoMentions matches only string values (`needle = JSON.stringify(id)` and
  `v === id`). A tagId (applyTags, tagQuery.tags) is a JSON number.
- **Suggestion:** when the id parses as an integer, whoMentions also matches number values equal to it, and the
  output names the action and field ("applyTags[0].tagId" under the buff, "tagQuery … CheckBuffStackNumAdvanced" for
  a reader), so `who <tag>` lists both the appliers and the checkers.
- **Files:** packages/cli/src/gamedata.ts (whoMentions), tests/gamedata.test.ts.
- **Why it helps:** a combo trigger's or a condition's tag is the usual link between a game listener and the state it
  reads. One `who` call replaces a search by hand over an operator's buffs.

## 7. `--all` reads "every log" but leaves out the several-targets logs without saying so

- **What happened:** `zmdlogs gates --all --operator Liino` printed "gates: every log's records (31) from measure's
  kept answers", while `zmdlogs list --with Liino` lists 36 development logs. The 5 missing are the several-targets
  logs (fixtures/multi-target/). I first suspected missing kept answers. Before the turn came it had also said "no
  kept records at this code for 23 log(s) … queueing for the test lock" and waited 5 min for the lock, then read kept
  answers that the lead's base measure had written meanwhile. That part worked as designed.
- **Cause:** packages/logs/src/logs.ts devFixtures defaults to `dirs: ["verified", "pending"]`, while `zmdlogs list`
  includes `multi`. measuredrecords.ts keptLine's "every log's records" counts only the selection.
- **Suggestion:** when the selection is `--all`, keptLine (or the view's selection line) says what `--all` means:
  "every verified and pending log (31; the 5 several-targets logs with Liino are left out)". Count the left-out logs
  with devFixtures({ dirs: ["multi"] }) and the same operator filter.
- **Files:** packages/logs/src/measuredrecords.ts (keptLine), packages/cli/src/commands/zmdlogs/gates.ts,
  tests/measured-records.test.ts.
- **Why it helps:** a count that disagrees with `list` costs a detour each time. The fix is one clause.

## 8. In a variant run, measure's "→ measured" means the variant, which the label doesn't say

- **What happened:** in my variant measure, the Time gates heading read "…, the plain tree → measured:". I couldn't
  tell whether "measured" was the variant or the plain tree against its base, so I didn't trust "combo window shut
  20/1202 → 20/1202" until I had read scripts/measure.ts lines 1086–1091. There, `after` is the variant's field and
  `before` is the plain tree's.
- **Cause:** the section headings use a fixed "measured" for the after side (scripts/measure.ts gatesLines,
  biasLines, leftOutLines, shutPressLines, the totals and one-sided headings). In a variant section, that side is
  `Variant n`.
- **Suggestion:** pass an `afterLabel` beside `beforeLabel` ("variant 1 (liino-combo-cosmovoice=vocalist-only)" in a
  variant section, "measured" otherwise) and use it in those headings.
- **Files:** scripts/measure.ts (the section heading functions and their calls at lines 1086–1091), tests/measure.test.ts.
- **Why it helps:** a variant's own effect on a gates or bias line reads correctly without reading measure's source.

## What worked well

- The answer cache: the lead's base measure made my plain measures cost nothing, and a reading variant replayed only
  the logs whose plain run read it (129 logs).
- BuffReplay.windowHistory / windowEvents gave a whole window history per operator. The probe and the kit test
  (tests/kit-liino-log.test.ts) are built on it with no engine change.
- Action-level `reading` plus `if: {buffActive}` made the kit assumption two actions per trigger, with no new engine
  feature. `node scripts/tried.ts new --kit-edit` kept the held-back flip as a diff in one command.
- team-ab --variant reported an example that stops playing as a table row, not a failure. smoke `--examples` ran
  in seconds. lead-status.ts placed the round's leads in open-problems at once.

## Outcome (round 60)

- 1 (Two whole-log replays behind the lock to count presses that measure's kept records already describe): done (6a48d29, 337d566): agent A: measure and combo-order: presses with an older icon up from the kept gate rows; combo-order's two counts
- 2 (team-ab --variant queues twice: 37 minutes of waits for a few minutes of runs): done (aafdcab): agent B: team-ab: identity and seeds in one short ticket for the default teams
- 3 (`zmdlogs which` doesn't search scripts/probes/, where the window tools are): done (bc3d38c): agent C: zmdlogs which: search the probes under scripts/probes/ too
- 4 (The window history doesn't record what event opened a window, or whose): done (41eacc7, 7ded89f) but the views' part: replay --windows and gates print the opener (carried: 2026-12-08-backlog-after-round-60.md point 4): agent D: engine: a combo window and its events record the battle event that ran the openCombo (WindowOpener: type, kind, what, operator, forced; the state key leaves it out); windowhistory.ts openerWords; window-openers.ts reads it instead of matching reaction records at the frame
- 5 (smoke --examples can't run under a reading, so a default flip's example breakage was found by editing the kit): done (e01687f): agent C: smoke --examples --assume: the examples under readings, against the defaults
- 6 (`efsim gamedata who` misses a numeric id such as a tag): done (2c2ca33): agent D: gamedata who: an integer id (a tag) is matched as a JSON number too
- 7 (`--all` reads "every log" but leaves out the several-targets logs without saying so): done (fd699ba): agent A: kept records: name the commit that kept them, and what --all left out
- 8 (In a variant run, measure's "→ measured" means the variant, which the label doesn't say): done (a48c9ba): agent A: measure: a variant section's headings name the variant, not "measured"
