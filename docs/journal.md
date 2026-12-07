# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 329 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-07: Friction round 58, agent B: records, views and the window question

Goal: the friction points on views, records and measure's jobs (round 57's combo-windows report points 1–3 and
5, round 56's cli-paperwork 1 and 3 and engine-records 3, the backlog's totals-only job). Base 37962eb, tooling
only: no verdict moved (measure 38b780b against the base; identity at 9d7d02f "the same: a move"; smoke passed).

Done:
- engine `windowCombos(kit)`: the combo skills a window gates, read by gatesview and the timing probes.
- `zmdlogs gates --windows-in-cooldown` from the kept gate windows (GateWindow.ready, `pressed`;
  gatesview.ts cooldownStretches): a window question over every log without a replay, `--kept-from <ref>`.
- replayclock.ts `worldFramesBetween(replay, a, b)` from BuffReplay.appliedStops (TimelineState.slowdowns is a
  working list that drops ended stops: a last state's list overcounts world time).
- `efsim assumptions`: the evidence error names where a round's line goes; `--cheapest <id> [--n]`: the cheapest
  development logs whose kept plain run read a reading (KeptCost.read).
- engine `landedTotal` / `totalAt`: simulate.ts and gear.ts no longer read `.exact` themselves (two
  landing-value-readers lines gone).
- GateRow.key (gateRowKey), made in the view; measure's shutPressKey removed.
- Time gates item 9 over every development log (scripts/probes/timing/shut-presses.ts at 38b780b): `shut` turns
  56 presses shut (the development group's 47), their last opening a median 0.93 s before the replay's ready
  frame, 18 of 55 pressed before it: a cooldown error there whatever the reading.

Carried: the totals-only measure job (the seam is snapshotentry.ts snapshotEntry: composeCheck, then the entry
from the check; the variant worker needs the diff's reach and a JOB_FORMATS kind): the friction report
docs/friction/2026-12-07-round-58-records-views.md point 2.

Problems: every edit under packages/ moves the answer cache's code key, so a view over kept answers reads a
measured commit (`--kept-from`) while one works; the report's point 1 asks keptLine to name the newest one.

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
