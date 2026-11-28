# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 207 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-11-28: Logged crits no landing takes: the landings take their paired hits' crits

**Goal:** the backlog's accuracy entry "Logged crits no landing takes" (docs/friction/2026-11-28-backlog-after-round-24.md):
round 24's 1027 LOST lines, landings a trigger made 2 or more frames from their logged hit (or at its frame under
another key) that took no logged crit, so the triggers on crits there read the replay's own. Base main at d3efc26.

**Found** (scripts/probes/crits/lost-crits.ts at d3efc26): 529 trigger-made landings, 484 status landings, 9 a
cast's, 5 pinned; 445 of them 2–4 frames off, 100 within a frame under another key or among twins that disagree. Only
88 fed a trigger on crits of the team, all Rossi's (Wolven Blood and the gear set's on-crit: her bleed ticks, their
Seething Blood extras, her Combustion ticks). 51 were Si's Inksoul burst, Fixed DMG that never crits (60 of 60 logged
false). The offsets are shared by kind (Rossi's bleed ticks +2 frames in 25 of 54, Liino's projectiles, Combustion
ticks, Arcane's lasers): timing leads, handed back, not fixed here.

**Done:**
- Engine TimelineScenario.pairedCrits (landing.ts loggedCritAt, before the nearest-frame lookup): a landing of an
  operator's skill and hit id (a status landing: its element) at exactly its frame, a kit landing also by its place
  among its unpinned twins there (twinsBefore), takes its paired hit's crit; several status pairs at one key that
  disagree give none. Only the log check's replay sets it.
- buffreplay.ts: once the casts are settled, the run's pairing (pairKitLandings, the status pairing now a function
  of a run: pairStatuses) gives the crits (critPairs: no Fixed DMG; a status key only where every unpinned landing
  there is paired), and the replay is made again with them; the bound run takes them too; BuffReplay.pairedCrits.
- lostfacts.ts: Fixed DMG is no LOST crit; a status landing's paired crit is taken. tests/paired-crits.test.ts,
  tests/lost-facts.test.ts.

**Measured** (`measure --base d3efc26`; `npm run snapshots:update`): LOST crits 1027 → 6 (none heard by a trigger on
crits); verified plain 78.4%, development plain 84.5 → 84.7%, mismatch 4.5%, |damage error| 1.2%; hold-outs plain
82.6 → 82.8%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain 85.4 → 85.5%; the negative control within
its bound. Better: 8f32 409 → 434 plain, d572 1044 → 1052, 0c14 579 → 587, 489c 746 → 749, 9a80 280 → 286. Worse,
explained (docs/open-problems.md "Logged crits no landing takes"): 2fd9 330 → 328 and 4a64's totals 0.9 → 1.1% (a
ms batch's last landing reads the Wolven Blood layers its own batch's crits made, which the log's listing has none
of the batch read); c3c7 2.2 → 2.4% and 9555 2.7 → 2.8% (Si's Inksoul record now counts Last Rite's logged crits:
one record closer to the log, two further, so the record over-counted before). Pairing first or only where the
nearest-frame lookup gives none: the same verdicts (`--variant-patch`). `npm run smoke` passed; team-ab against
d3efc26: every team's own fight the same (the engine field is the replay's only).

**Decisions:** one general rule (the check's pairing, as a pinned landing takes its ref's), not a wider frame
tolerance; the key exact on the frame (the rerun lands the same landings there), with the twins' place so a batch of
Seething Blood extras or returning lances takes its crits one each; not behind an assumption (it gives the log's own
fact to the landing the check already reads it against).

**Left:** the 6 (Arcane's pinned attack4 twins in 4a64, b6aa, c83c; af7b 70.03 s); a ms batch's triggers against its
listing; Si's Inksoul record in c3c7 (62.50, 100.08 s); the landings' shared offsets as timing leads.

## 2026-11-28: Improvement round 24: cooldowns and windows as records, the facts a moved landing loses, measuring in words

**Goal:** the five open friction reports and round 23's backlog (docs/friction-done/2026-11-28-round-24.md), tools
only: no verdict moves.

**Done** (round summary for the details):
- Cooldowns and windows as records: COOLDOWN decision lines (replayrun.ts cooldownEarly, MadeCast.early), `zmdlogs
  replay <fixture> --windows <operator>` (ReplayOptions.trace `window:<operator>`, windowsview.ts), `efsim kit`'s costs
  per skill. 3f78 19.30 s reads off one view: Arcane's window kept shut by her cooldown at 19.17 s, the press 0.83 s
  early.
- The facts a moved landing loses: LOST lines (lostfacts.ts; `decisions`, `replay`'s header, measure's decision counts).
- What a pass or a clock read: `zmdlogs casts --passes`, `casts --event-lags --against-holds`.
- Words: measure's variant section against the reference (headed, indented, a note where the variant undoes the tree's
  change), lead-status's negations, `holds --why`'s stacking type, `kit-census`'s layered buffs.
- Reach: split-module `--reexport`, `zmdlogs which` over the scripts' --help, `runstate --where`, a measure of at most
  three named logs outside the lock, fixtures/.ignore and tests/snapshots/.ignore.
- Conventions: open-problems' head (the state that differs; a wording test on a live lead says so), placeWith's
  stages written down, lead-files by family, data.md's question rows.
- Paperwork: docs/friction/2026-11-28-backlog-after-round-24.md (points 1–4, two new accuracy entries, round 23's
  point 1 parked), the reports and round 23's backlog in docs/friction-done/ with their outcomes.

**Checked:** `node scripts/identity.ts --base 36d6843` at 0a1efea: the data and every log's replay record the same (0
of 65 development, 0 of 13 hold-outs); no engine or data file changed (no team-ab); snapshots:update and premerge as
the round summary says.

**Decisions:** COOLDOWN and LOST as records of the replay read off its own state (no engine change, no new snapshot
key); LOST lines only with the fixture (as BATCH), so `decisions --assume` and measure see a rule that drops them; the
window view from a trace of the state (comboWindow, comboTrigger, readyAt) rather than an engine statistic, which would
catch the sourceless events the cooldown keeps out too (backlog point 3); the measure "bug" reproduced as wording, not
a wrong comparison.

**Problems:** ripgrep 14.1 with several roots ignored the root .ignore for the later roots in most runs (the hold-out
logs listed by `rg --files tests fixtures`; counted only): fixed with per-directory .ignore files and a test. The
opener-landed-at-press diff no longer applies on HEAD, so the LOST lines weren't run on the report's own episode.

## 2026-11-28: The clock through overlapping combo slow-downs; layered buffs on their own timers as clocks

**Goal:** two leads: Typhoeus's clock through overlapping combo slow-downs runs late against her landings (fc63: her
conversion's frame-35 trigger at 59.33 s against her arrow at 58.65 s; five battle skills INSIDE her combo's window 0),
across every development log; 458b's Thermite Cutter team ATK layers ending 0.3 s before the log's at 111 s. Base main
at 400bb44, merged with 88d79bb.

**Found:**
- **Combos pressed together each run on their caster's clock.** A combo's landings all come after the overlapping
  slow-downs, so a start placed from them can't tell a hold; the cast event can: it is stamped on the world's clock (a
  plain combo's event +0.5 s in log time, +0.05 s in world time). Over 132 development combos whose first landing comes
  across another operator's combo slow-down (scripts/probes/combo-hold/overlap-events.ts), the event's world lag from
  the start the landing gives unheld is 0.00 s median (99 within 0.1 s), from the start held by those slow-downs
  +0.25 s (20 within 0.1 s). Held only past her own slow-down's end measured worse (Typhoeus's 0eef, bdf2, fc63 9.26 s
  0.2–0.5 s off). Camille's battle-skill explosion lands where 4e5e logs it (8.33, 56.17 s) only unheld. A slow-down
  starting after hers ended holds her (landing pairs; three events, mixed).
- **458b's layers:** not a hold at a break: a layered kit buff was no clock of the hidden holds (holds.ts NOT_A_CLOCK
  `maxStacks`), though Thermite Cutter's layers (BuffData stackingType 11) have their own timers and the log lists each
  apart from its application.

**Done:**
- Engine assumption `combo-overlap` (default `own`; `lowest` the old rule): timeline/clock.ts slowDown, at a combo
  slow-down's start an operator whose own combo slow-down runs loses no frames to it (slow-downs carry `combo`; a cast
  started inside a running slow-down was already not held by its rest). tests/combo-overlap.test.ts. fc63: the
  conversion on time, INSIDE at 37.67 and 59.03 s gone, 81.83 s 11 → 2 frames, 11.37 s 22 → 6.
- holds.ts notAClock: a layered buff whose game buff is stackingType 11 is a clock (runBounds, heldToLoggedEnds), each
  layer paired with the run nearest its application (nearestRun). 458b: every 111 s hit plain.

**Measured** (against bf6a399 for the layers, against `lowest` for the engine rule): the layers development plain 84.3
→ 84.5%, earlier 85.0 → 85.4%, hold-outs unchanged, 9c6e −4 (a Corrosion step at 76.46 s the moved holds put off);
with stackingType 2 too, 7910 lost 120 plain (its gear-set runs outlast their layers' timers): left out. The engine
rule: verified 4e5e −1 (its 31.07 s explosion 0.4 s early either way, now across a buff's start), db87 236 → 230 (its
Corrosion steps after three combos at 22.0–22.3 s ask 0.15 s more world hold than placed: the world's per-episode
excess), one hold-out +4 plain.

**Scoreboard** (`npm run snapshots:update`, against 88d79bb): verified plain 78.5 → 78.4%; development plain 84.3 →
84.5%, mismatch 4.6 → 4.5%, |damage error| 1.2%; hold-outs plain 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier
pending plain 85.0 → 85.4%; several targets plain 69.4 → 69.0%. `npm run smoke`: the six example snapshots moved
(regenerated); team-ab against 400bb44 (32 seeds): the owner's team sustained DPS +0.41% full energy (54,023 →
54,247), +0.53% zero (52,889 → 53,168); Typhoeus's team −0.03% both (58,428 → 58,411; 56,844 → 56,825), all within
one sd.

**Decisions:** `own` the default: the events decide it across 132 combos and the placement already reads combos this
way; the verdicts barely move because the replay pins its casts to the log. stackingType 2 layers stay out of the
clocks (measured).

**Found late (premerge):** tests/status-pairing-check.test.ts's a7a7 case: Wulfgard's Heat burst (inflicted at
36.43 s in his combo) needs him held 0.23 s by Arcane's combo slow-down running past his own, so under `own` it comes
at 37.43 s, which the log doesn't show. Registered `own-stop` (held only past her own slow-down's end, as an ultimate's
stop spares its caster): a7a7 +1 plain, nothing else moved; fc63 59.03 s INSIDE again under it, and the events favour
`own` by 5 of 132, so `own` stays; the test pins `lowest`, the reading its case was found under.

**Left:** `own` against `own-stop` (both cases hang on an Arcane combo's placed stop); a combo pressed after hers ended but before her landing (three rows); the world's per-episode excess (db87
22 s, the hidden holds); fc63's Typhoeus combo events 0.6–2.4 s before her placed starts (a placement question);
11.37 s's 6 frames.

## 2026-11-28: Combo windows: the opener logged inside a combo's own slow-down opens the press's window

**Goal:** the combo-windows lead's 12 INSIDE lines whose window opener the log has inside the combo's own slow-down
(docs/open-problems.md "Combo windows"), then 3f78 19.30 s (Arcane's combo 17.17 s after her last, 18 s cooldown).
Base main at 400bb44; files: packages/logs/src/replayrun.ts and buffreplay.ts (shared with the clocks agent, one
commit each), decisionsview.ts, views.ts, scripts/probes/placement/.

**Found:**
- The opener's ms inside the combo's stop is the log's flush, not its landing: 7 of the 12 share a ms with the combo's
  own cast event or first hit; Estella's battle skill, its event its placed start ±0.07 s in 19 of 24 casts
  (`casts --event-lags --operator Estella --verbose`), is 0.40–0.81 s off it in exactly the four whose projectile
  opens a combo here (4e5e 27.99, c4f3 40.79 and 117.22, 8f32 82.24 s); 8f32: her event at 81.85 s puts the
  projectile before Rossi's 82.90 s press, the log has it at 83.34 s with his combo's first hit. The combo's own hit
  pins its press (13 frames before it), so the press-at-the-opener reading is out. 8056 112.70 s's opener is
  Wulfgard's ultimate's Combustion at its frame 45 (113.27 s), not his later combo.
- 3f78: no reduction in Arcane's kit, gear or stage (540 frames from the data's level 12; 8915's 12 s cooldown is
  its stage's, c779's short gap Si's ultimate on slot 0, Arcane there); her cast events 16.93 s apart.
  scripts/probes/placement/combo-cooldowns.ts: 22 replayed combos made before the replay's own cooldown, 10 double
  placements (0.3–7 s apart) and 12 early by 0.07–2.4 s across 11 operators: a shared cause, open.

**Done:** replayrun.ts openerAhead (makeCast's first step): a combo whose window is shut at its frame takes the
window the state run on without it opens within its own stop (skillStops from frame 0), its count and source; the
landings stay. OPENER decision lines (`zmdlogs decisions`, `replay`). tests/opener-ahead.test.ts (fails at 400bb44,
verify-at); tests/burst-applied.test.ts's window-words test reads 3f78's line now.

**Dead end:** re-pinning the openers at the press (docs/tried/2026-11-28-opener-landed-at-press.diff): hold-outs
plain 82.6 → 80.9%, 9a80 −27 plain. A moved landing loses the logged facts the engine keys to its frame (a reaction's
logged crit within a frame: 4e5e's Cryst reaction), and Arcane's own ultimate hits moved before her combo lost its
cast-time effects the log shows them with.

**Measured** (`measure --base 400bb44`): no log's verdicts moved, the negative control within its bound. `zmdlogs
decisions --all`: the development logs' INSIDE lines held by a combo window 13 → 1 (3f78 19.30 s), OPENER 29 in 20
logs (17 more combos whose window the replay had opened at the press with count 1 and no source). Scoreboard (`npm
run snapshots:update`: no snapshot changed): development plain 84.3%, mismatch 4.6%, |damage error| 1.2%; hold-outs
plain 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain 85.0%, |damage error| 1.2%. Log-side only: no
simulated fight moves, so no team-ab.

**Decisions:** the window's facts, not the landings: the brief said only the flag and the window at the cast were at
stake, and the measure agrees (nothing else moved). Not behind an assumption: it changes no verdict, and the press
can't come before its window. The phantom window the opener opens again after the cast stays as before.

**Left:** the 12 early combos (a COOLDOWN decision line would show them; the friction report suggests it); fc63's
battle skills INSIDE her combo's window 0.

## 2026-11-28: Placement paths: a value rule on multiplier bounds, slots cut to a path, hitless ultimate stops

**Goal:** the three placement entries round 23 added to the backlog's accuracy list
(docs/friction/2026-11-28-backlog-after-round-23.md): a cast's slots cut to its path, a value rule on a
consumed-scaled multiplier's bounds (8f32 38.50 s), the unplaced ultimate events' stops at the cast assembly's
reading (458b 84.37 s); then 9c6e's 78.88 s array tick pair. Base main at 967d460; files: packages/logs/src/
logcasts.ts, castassembly.ts, placementwords.ts, the new ultimateevent.ts.

**Done:**
- **A landing kept on its cast by value** (logcasts.ts keptByValue, Group.bounds from multiplierBounds, PlacedJoin
  `value`): a landing a newer cast of its operator's would take off its open cast (`superseded`) stays on it where
  its value, against the cast's last landing with crits taken out, fits the next slot's multiplier within
  VALUE_TOLERANCE and lies outside every slot of the group the key's choice would open (widened by the same). The
  choice is now worked out lazily before the join (openChoice). 8f32 36.11 s: Rossi's combo 2 hit_2 (×0.60, as hit 1)
  against a combo 3 perfect strike (×3.45–11.73): kept, so the 38.50 s perfect strike opens the combo 3, its Lift at
  38.50 s, and the Endministrator's crystal shatter is made.
- **A cast's slots cut to its first landing's path** (pathSlots, onPathFrom): after the first landing, a slot on the
  same path before its end, or on a path a jump on it (at or past the first landing) goes to; the slots before it
  stay as they are (PlacedHit.index counts in the whole list). The world time from the first landing is measured
  against its own slot (`head`), not slot 0, for a jumped first landing; realignByValue assigns one path's slots only.
  8f32 2.02 / 10.02 s: Alesh's 10.02 s hook and slam had joined her 1.29 s combo 7.4 s late as its Rare Fin slots;
  now a combo of their own, and the 2.02 s cast the Rare Fin path by value.
- **A hitless ultimate's unplaced event stop** (unplacedCastStops): from ultimateEventRead's start against the placed
  casts' stops (458b: Akekuri's from 82.53 s, not 84.37 s). ultimateEventRead moved to ultimateevent.ts (a move:
  logcasts.ts can't import castassembly.ts, which imports it); castassembly.ts re-exports it.
- **The second pass's stops with the ultimate merge** (passStops, ultimateMerge): the first pass's stops were built
  without Placement.merge, so 9c6e's Liino ultimate (cast at 67.85 s) placed again from her song's 78.88 s beat made a
  stop 76.30–78.87 s, a frame before the Barrage Array's first tick pair: `byTime` saw a stop's end that could batch
  it. Now one cast: the pair a twin by time, the array's ticks in turn.

**Measured** (`measure --at HEAD --base`, one commit at a time): the value rule 8f32 plain 395 → 405, damage +2.1 →
−0.2%; the ultimate stops no verdict moved (4bfc's 144.37 s volley pair placed elsewhere); the path cut 8f32 405 → 409,
one hold-out mixed (+1 plain, −1 assumed, its mean per-hit error closer); the merge 4bfc 870 → 876, damage −0.6 →
+0.1%, 9c6e other (combo kind +7.6 → +7.0%, Typhoeus −12.2 → −12.3%, damage −11.1% both). Nothing worse.

**Scoreboard** (`npm run snapshots:update`): verified unchanged; development plain 84.2 → 84.3%, mismatch 4.6%,
|damage error| 1.3 → 1.2%; hold-outs plain 82.5 → 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain
84.9 → 85.0%, |damage error| 1.2%; several targets unchanged but 9c6e's totals. Log-side only (packages/logs): no
simulated fight moves, so no team-ab.

**Decisions:** the value rule asks the choice the placement would make (not every other group), since a new cast of
the cast's own skill fits the same value; it only overrides `superseded`, not `pressed`, the channel end or `used`.
The path cut stays a prefix of the slot list, so the slot indices realign and the replay read stay valid. The pass
merge is the final placement's own rule applied to the stops pass 2 reads; castTimeStops' other callers (the cast
assembly's stop list) keep their list unmerged (not measured: their merge would move the replay's stops).

**Left:** 458b's 111 s layer ends 0.3 s early (world holds 88.7–111.5 s: not the ultimate's stop); the Decisive
Assault's frame (open, a fit only).

## 2026-11-28: Combo windows: Typhoeus's Signs at a burst's application; openers logged inside a combo's slow-down

**Goal:** the backlog's accuracy entry "INSIDE flags that are a shut combo window" (docs/friction/2026-11-28-backlog-after-round-23.md):
the development logs' 18 INSIDE lines held by the cast's combo window, by cause; fix what the data decides.

**Found** (docs/open-problems.md "Combo windows"):
- **Typhoeus, 5 lines** (0eef 6.77, bdf2 11.00, 1d91 8.63, d9e5 11.17, af7b 68.97 s): each floating combo pressed after a
  Power Shot's arrow (or Arcane's Nature infliction, af7b) and before its burst's damage, where the replay's 8th Sign
  came. Her talent's listener (passitive_enemy_listennaturalspellbrust) runs on abilityEvent 9, a buff added to the
  enemy, with the Nature-burst tag that buff_common_natural_natural_triggered and her Power Shot's own burst buff
  carry: the Sign comes at the burst's application, one triggerInterval (1 s, or 0.35 s for her shot) before its damage.
- **12 lines: the opener logged inside the combo's own slow-down** (2–17 frames into 18–25 frames at 0.01: 0.05–1.6
  frames of the world's time), mostly at a ms the combo's own first hit or cast event shares. The kit triggers are
  right; it is the pinned landing's ms (a placement lead, handed back).
- **3f78 19.30 s** (Arcane): her combo 17.17 s after the last against an 18 s cooldown; Gilberta's ultimate's
  infliction came while it ran. Unexplained (a reduction the kit lacks, or either combo's placement).

**Done:**
- Engine: StatusEvent `burstApplied` (landing.ts delayBursts at each burst's infliction, landHit at a burst hit's
  landing, a delayed one's before its damage; not recorded) and StatusOn burst `applied` (events.ts, the kit schema);
  Typhoeus's three Sign triggers read it. tests/burst-applied.test.ts (fails at the base: verify-at).
- Her Sign conversion moved from a delayed cast trigger (frame 35) onto her combo's first arrow (launched at frame 35):
  with the Sign at the application, fc63's conversion (her clock through Gilberta's and Arcane's combo slow-downs put it
  at 59.33 s, the logged arrow at 58.65 s) removed the Sign of Arcane's 58.77 s burst, and her 4th Power Shot at
  89.23 s became a plain shot the log contradicts. A simulated fight's frame 35 is the same.
- timing.ts startGateWords: a shut window's last opening, the skill's last cast, its latest recorded trigger and the
  cooldown that kept it shut, and a start inside the combo's own slow-down (views only).

**Measured** (`measure --at HEAD --base 1c11c35`, the views commit): no log's verdicts moved (the replay makes the
casts as logged; only the flags and the windows' facts at the casts moved); the first version, without the conversion
move, had fc63 "better" (3.2 → 0.9%) by losing that Power Shot, the reason for the move. `typhoeus-sign-cooldown`
`shared` against the default still loses 1d91's Sign (plain 354 → 352), at the applications' times now (10.83 and
10.93 s): `by-source` stays. Final measure against main at f031780 and `npm run snapshots:update`: see the
scoreboard. `npm run smoke`: only the Typhoeus zero-energy example moved (its snapshot, regenerated).

**Team numbers** (team-ab against 967d460, 32 seeds): the owner's team unchanged (its fight the same); Typhoeus's team
sustained DPS +2.60% full energy (56,949 → 58,428, sd 1,942–2,096), +3.03% zero (55,172 → 56,844, sd 2,669–3,039),
within about one sd: her combo windows open 10 frames earlier after her own shots, 30 after a teammate's infliction.

**Decisions:** not behind an assumption: the data names the event (abilityEvent 9, the tag on both burst buffs) and
five presses fit only it. The 12 slow-down cases left to the placement (their files); the INSIDE flag still counts
them (the friction report suggests a kind of its own).

**Left:** the 12 openers' placement; 3f78's cooldown; fc63's battle skills INSIDE her combo's window 0 (her clock
through overlapping combo slow-downs runs late against her pinned landings, as the conversion did).

## 2026-11-28: Improvement round 23: why a change moves a log, the replay's SP as a record, measuring without re-measuring

**Goal:** the five open friction reports and round 22's backlog (docs/friction-done/2026-11-28-round-23.md), tools
only: no verdict moves.

**Done** (round summary for the details):
- Why a change moves a log: packages/logs landingmoves.ts in `measure --hits` (a `landings:` line per moved log:
  lost its landing with the NOLAND reason, a shift onto another logged hit's) and `zmdlogs hits --against`
  (HitRecord.dropped): 3aa6 under `combo-operator-hold=4f-episode` loses 4 of Zhuang Fangyi's landings to their `if`.
  The INSIDE line names the gate that bound (timing.ts startGateWords): 0eef's Typhoeus combo at 6.77 s is her combo
  window, not her attack's frames. `efsim kit` prints skillSpecification, priority, channels; every kit skill's
  specification is held to its kind (tests/skill-specification.test.ts).
- SP as a record: TimelineState.spGained (a statistic), `zmdlogs replay --sp` and TOPUP lines (spview.ts), the
  describing snapshot keys `sp short` / `sp short casts` and measure's "Team SP the replay lacked" line.
- Measuring: `measure --plain-from` / `--trust-plain` (a variant run's plain.json), snapshots:update stops at the
  first code change, `zmdlogs clocks --json / --fit / --around break`, `efsim gamedata curve`.
- One rule per question: the EVENT line's nearest cast, castassembly.ts ultimateEventRead, Slot.path.
- Traps and rules: heldMs and an ESLint rule on exact worldMs, multiplierBounds, `zmdlogs totals --all --side`,
  scripts/lead-status.ts, --help in every script, the assumptions notes' form written down, edit.ts's part-of-a-line
  form documented, tests/clock-table.test.ts.
- Paperwork: docs/friction/2026-11-28-backlog-after-round-23.md (points 1–2, three new accuracy entries), the reports
  and round 22's backlog in docs/friction-done/ with their outcomes.

**Checked:** `node scripts/identity.ts --base e865411`: the compiled data and every log's replay record the same (0 of
65 development, 0 of 13 hold-outs) at 4fe2e66 and at the last code commit; snapshots:update and team-ab as the round
summary says; premerge at the final commit.

**Decisions:** SP shortfall as a describing key (not a worker field), so measure's reference side comes from the
snapshots for free; the INSIDE gate in words from a mirror of actionGate's options (views only), not by instrumenting
the hot gate path; `--plain-from` reuses only on equal git trees of packages/, scripts/ and fixtures/ unless
`--trust-plain`, since an identity check costs as much as the plain run it would save; --help answered on the first
argument only, so wrappers (with-lock, cli-ab) pass a command's own `-h` through. The zmdlogs CLI split (round 22's
own point 2) needs a subcommand layer in command.ts and cli.ts: carried as a task of its own.

**Problems:** none beyond the round's own: edit.ts always matched a part of a line (only its header said whole lines);
the first `--plain-from` tries measured again, rightly, on code changed in between.

## 2026-11-28: Breaks inside a combo's slow-down; Akekuri's ultimate as an ultimate

**Goal:** docs/open-problems.md "The hold at a Stagger break": 458b 87.47 s (Akekuri's combo INSIDE her ultimate),
whether and how a break inside a combo's slow-down holds, a press inside a hold.

**Found:**
- 458b 87.47 s is the placement of Akekuri's ultimate: its hitless event at 84.37 s was read as the press
  (castassembly.ts loggedCastStart wants another's hit within 500 ms after it), though the team's next hits fall
  inside the 1.83 s stop a press there would make. From its stop's end (82.53 s) the combo clears the ultimate's
  cantCastSkill channel (frames 0–119), and the log's team ATK layer starts (84.47, 86.03, 87.14 s) are the ultimate's
  SP grants at its frames 59, 86, 119. castassembly.ts was the placement agent's file: held back
  (docs/tried/2026-11-28-ult-event-stop-end-held-back.diff), then applied on this branch after that agent's merge.
- Akekuri's ultimate file says skillSpecification 0, the only ultimate of 34 not 5: the engine gave it a plain skill's
  interrupt priority and no ultimate's stop (458b 158.53 s INSIDE her combo; a break inside her stop held by the
  engine, not by the replay's stop list). skillData.ts ultimateSpecification reads it as 5.
- A break inside a combo's slow-down holds, on top of it: engine assumption `break-hold-combo` (`added`: the running
  slow-downs pause through the hold; `lowest`, the earlier rule; `none`), clock.ts addedHold and holds.ts breakStops.
  scripts/probes/stagger/break-combo.ts: 18 development breaks inside a combo's slow-down, most at its end where the
  readings differ by a frame or two; the stamped-inside ones (4360, c4f3, d4fb, f574, 458b 85.57 s) fit `moments`, the
  next moment being the clock the hold released.

**Measured** (`measure --variant`, on 2f4afbd): `added` against `lowest` development 00ae +2, 9090 +1, hold-outs one +2
and one −1 plain, 458b damage 0.6 → 0.5%; `none` hold-outs 82.5 → 82.4% (one −7), development 00ae −2, 9090 −3. The
specification fix alone: 458b 1093 → 1087 (its ultimate's third SP grant, from the misplaced 84.37 s start, at 88.33 s
displaces the combo's 88.20 s team ATK layer); with the held-back diff 1089, the rest unchanged: the layers then start
where the log has them (88.20, 88.68 s) and end 0.3 s before the log's at 111.0–111.6 s (the base's plain there came
from a layer the log's starts contradict: the ultimate's grant at 88.93 s).

**Decisions:** `added` the default (the breaker's own clocks are held by its break, and a combo's slow-down is an
action on its caster's timeline; measured better than `lowest`, `none` worse). The specification read as 5 (the
data's 33 other ultimates, the skill's own time stop, 458b 158.53 s); its 458b cost explained above, recovered in part
by the held-back diff. A press in a hold stays undecided (9847 57.64 s's event lag fits both).

**Scoreboard** (`npm run snapshots:update`; measure against main at 3717a31, the ultimate-event diff applied):
verified 78.5% and development 84.2% plain (00ae 689 → 691, 9090 1030 → 1031), hold-outs 82.5% (one +2, one −1
plain), earlier pending 84.9% (04d4 597 → 599; 3aa6 mixed, 419 → 420, mismatch 19 → 17; 458b 1093 → 1089, as
above), several targets 69.4%: every row's percentage unchanged. **Team numbers**
(team-ab against 2f4afbd, 32 seeds): the owner's team sustained DPS +0.95% full energy (53,513 → 54,023, sd 1,319),
−0.32% zero (53,059 → 52,889, sd 1,392), within one sd; Typhoeus's team unchanged (its fight the same). `npm run
smoke` passed. The ultimate-event diff is log-side (castassembly.ts, read only by the replay): no simulated fight
moves, so team-ab wasn't rerun for it.

**Left:** 458b's layer ends at 111 s, 0.3 s early (world holds between 88.7 and 111.5 s);
Wulfgard's combos pressed inside his own ultimate (1a77, 8056: INSIDE 26–41 frames, the ultimate's hits running on).

## 2026-11-28: Placement cases: a twin by time, a cast's path end, the Decisive Assault ruled out

**Goal:** three placement leads (docs/open-problems.md): Pogranichnik's Decisive Assault logged 0.21–0.44 s after
its event against the data's frame 25; f574's one Mi Fu Trail and Mangle on two slugs placed as two casts (50 SP
spent twice); the placement's log-only casts (f879 95.10, 5082 45.06, 3aa6 125.65 s). Base main at 2f4afbd.

**Done:**
- **A twin by time** (logcasts.ts placeWith `byTime`, PlacedTwin `time`; tests/target-twins.test.ts): in a fight
  read per target, a key's second hit at its slot's landing's ms, alike in value, where the next slot is due more
  than ON_TIME_MS later and no stop holds the world in the ON_TIME_MS before that ms (the log flushes about every
  100 ms and at a stop's end), is that landing on another target. f574's flurries (frames 3 and 10, alike) at one
  ms had been one slug's two flurries; now one cast, f574's SP short 110 → 56. It also pairs 9c6e's Barrage Array
  ticks on its two enemies and 7b54's Laevatain attack 2 at 16.36 s.
- **A cast's slots end with its path** (logcasts.ts pathEnd; tests/placement-cases.test.ts): a cast's slots, span
  and reach end at the skill's first InterruptCurSkillAction after its first landing (no jump between skipping it).
  de6a 132.20 s: Pogranichnik's combo (de6a logs no cast events) had joined the 108.61 s combo, whose path-0 slots ran
  into the jumped paths' 223–261. d572: Rossi's attack 4 hit_ai (past the jump to 189) no longer joined to a
  controlled-path cast.
- Lead 3: all three named casts were fixed 2026-11-27; the log-only list at 2f4afbd is in open-problems ("Log-only
  landings": Arcane's INT lasers, 8f32's crystal shatter, the Assaults, de6a's combo, now fixed).

**Scoreboard** (snapshots:update against HEAD): verified, development and hold-out unchanged; earlier pending plain
84.7 → 84.9%, mismatch 4.4%, |damage error| 1.2% (de6a better, plain 298 → 317, damage −0.5 → +0.1%; d572 mixed,
plain 1039 → 1044, damage 1.3 → 1.4%: its attack 4 a cast of its own); several targets plain 69.4%, mismatch 14.9%,
|damage error| 14.1 → 14.3% (f574 −26.5 → −27.4%, 9c6e −11.0 → −11.1%: the one cast lands less than the phantom
second did; f574's replay values run ×0.83 of the slugs' logged ones anyway). No engine or kit change: no team-ab.

**The Decisive Assault (not built):** by event kind, after his combo slash 0.21–0.25 s (one 0.70 s), after a
teammate's Lift 0.25–0.44 s, after his own Breach 1.04 s; the harasses after a slash 0.6 s. Ruled out: its own
slow-down (finish4's curve: frame 25 at 34.9 frames, `harass-slowdown.ts finish4`), the final rush's 1 s slow-down as
a world-wide one (teammates' hits at their kit frames across it in d4fb and 7e19; the buff is on the enemy), an
earlier trigger (none 1.0–1.2 s before six of the nine). A frame from the logs alone would be a fit.

**Dead end:** 8f32 38.50 s (the Endministrator's crystal shatter, −1.28%): Rossi's combo 2 hit_2 at 36.11 s taken
for a combo 3 perfect strike (its Lift 2.4 s early, before the crystals). A rule keeping it on the open combo by its
value was dropped unmeasured: the perfect strike's multiplier (`consumed`-scaled) has no nominal scale, so no value
rule can compare it; next a lower bound for such multipliers. Friction: docs/friction/2026-11-28-placement-cases.md.

## 2026-11-28: Team SP: Purrchena's counter presses, the SP readings as assumptions

**Goal:** the replay's SP runs short of what the logs' casts need (open-problems "Team SP"): recount it, work
through "Still possible" from the data and the logs, fix what they decide.

**Done:**
- Recount at 10aa577 (scripts/probes/sp/shortfall.ts): 16 of 65 development logs short, 41 casts, 1,327 SP, all
  battle skills; 04d4 621 of it, Purrchena's presses in the away stretches.
- Purrchena: the log records every press of her battle-skill button as a normal_skill event, the counter's too.
  The replay made each hitless event a battle skill (100 SP, forced against her kit while the counter was readied)
  and, where the counter's headbutt is logged 0.29 s after the event, both. castassembly.ts variantCastOf now takes
  a follow-up variant placed at its event (nearer than half the first frame the battle skill's windows allow the
  counter: 269.81, 329.46, 419.96, 505.25 s); replayrun.ts replayedSkill skips a hitless event while the kit holds
  the slot's other variant (the enemy away: 264.25, 325.64, 395.79, 400.31, 407.54, 500.37 s; each later counter
  comes inside the 10 s of the battle skill before, so these didn't use it up). 04d4 621 → 0 SP; measure: 04d4 plain
  590 → 597, per-hit error 5.82 → 5.68%, 99fb plain 183 → 190; earlier pending plain 84.6 → 84.7%. After it: 15 of 65
  logs, 27 casts, 706 SP.
- Ruled out: teammates' unlanded Final Strikes (232 placed Final Strike casts in the 15 short logs, every logged hit
  landed: scripts/probes/sp/unlanded.ts); a kit missing an SP key the data grants (scripts/probes/sp/keys.ts; Laevatain's
  P1 return on her empowered hit was already read).
- Engine assumptions `sp-regen` (`pause`, the default; `ticks`: 4 SP every 0.5 s, the timer restarting at each spend)
  and `sp-start` (`200`, the default; `full`), resources.ts spAt / spReachedAt, the state's spTick, timing.ts and
  wake.ts reading it, the search keying the ticks' phase. Under them (scripts/probes/sp/readings.ts): `ticks` 11 logs /
  577 SP, `pause` + `full` 5 / 323, `ticks` + `full` 5 / 251. Five logs are short in their first 12 s whatever the
  regeneration (79cc: four battle skills in 11 s, 92 SP); a full start covers them all. In-game test 113 (the bar at
  a fight's start) is ready; 102 stays not testable.
- Scoreboard (snapshots:update): verified, development, hold-out and several targets unchanged; earlier pending plain
  84.6 → 84.7% (04d4 mixed: plain 590 → 597, mismatch 293 → 292, damage −1.4 → −1.5%, its skipped presses no longer
  making Purrchena's on-cast gear buff; 99fb better, 183 → 190). team-ab against 10aa577 at the defaults: every
  number +0.00% (only the rule text differs). With `ticks` and `full` as the defaults (a run to see what they'd move,
  not committed), sustained DPS: the owner's team 53,513 → 54,517 (+1.9%) full energy, 53,059 → 53,482 (+0.8%) zero;
  Typhoeus's team 56,949 → 57,845 (+1.6%), 55,172 → 58,090 (+5.3%); the scenarios' 60 s timelines +0.7% / 0 / 0 / 0.
  main merged at 1771492 (the combo hold's readings, no fight moved); the final measure against it.

**Decisions:** the defaults stay: the logs only bound SP from below, so a more generous reading can't be shown
right by them; the start's 200 is the native settings' (as Endaxis reads them) and test 113 can decide it by eye;
`ticks` fits 666bj's test and the data no better than `pause`, and keys a search state's tick phase (fewer merges).
A hitless counter press is skipped, not made: making it used the counter up, and the counters the log shows after
it were then forced against the kit.

**Problems:** the lock queue (another agent's measures) cost about 15 min per measure; a first version made the
hitless presses as counters, measured, then replaced by the skip (the forced counters after them).

**Left:** test 113; 1d91 52.27 s, 79cc 28.70 / 31.47 s, 9c6e 51.83 / 76.50 s, af7b 36.60 s; f574's Mi Fu Trail and
Mangle on two slugs placed as two casts (a several-targets placement case: 50 SP spent twice).
