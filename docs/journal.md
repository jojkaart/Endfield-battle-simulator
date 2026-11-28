# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 209 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-11-28: Game 1.7's data and Kay (batch 5)

**Goal:** both data submodules at game 1.7 (rmxlinux 19d202b, 555me e1c9f3a = 12190603), what 1.7 changes for the
existing kits and the logs (stop if the old logs depend on it), then Kay (chr_0040_sweetpie, the owner's new
favourite): analysis, shared mechanisms, kit, logs, examples.

**What 1.7 changes** (the compiled data at the two pins, same code: scratch dumps of loadGameData, every listed
SkillData file compiled and every listed BuffData file normalised, EFSIM_DATA_DIR at each pin):
- Loads only after two loader changes: BattleConst drops charDmgResistMinValue (nothing reads it: optional now);
  Camille's battle skill wraps its Vesperwings spawn in an IfElse on CheckPartTagMatch whose match side replaces an
  enemy part with its main body (decided false for one enemy; at 1.6.4 only notes change). 1.7's four new node
  types listed (skillTypes.ts).
- Values a replay could read: SP source type 0 → 3 for the battle skills' SP of Snowshine, Catcher, Estella (her
  natural `atb`), Zhuang Fangyi, Purrchena and Arcane's combo, Si's attack 5 0 → 1 (only four weapons filter SP by
  type, wpn_sword_0012/0016/0019 and wpn_lance_0015, and no development log puts one on these operators: Estella
  wields polearms 0004/0010/0013/0014, Snowshine and Catcher greatswords, Zhuang Fangyi Lone Barge, Purrchena
  swords 0023/0026); stackingType 4 → 1 for Lustrous Carmine's and Beacon of Duty's buffs and 7 → 1 for Typhoeus's Barrage
  Array debuff (a stack group: each reapplication an instance of its own; Lustrous Carmine's moves logs, below); Zhuang Fangyi's talent mark's cap a
  literal 3 (the same 3); Liino's music tags gain two tags (nothing checks them); every enemy loses the DmgResistScalar
  attributes 81–85 (the cross-check of the points the engine reads); Si's ink phantom lasts its soul's time + 2 s
  (×1.2 before; not built), Deepfin's and Last Rite's fake Cryo consumption only with no target, Tangtang's ultimate
  renumbered sites, the Endministrator's combo a literal-0 unit gone. No operator's, weapon's or gear set's
  compiled values changed; 15 new gear pieces, 73 stages, 19 enemies, Kay and Minghe.
- Every example (39 scenarios, the bump's code at f8ab5b5) simulates to the same total under both pins. The logs:
  see **Measured**.

**Kay:** the gap report (docs/kit-batches/batch-5/chr_0040_sweetpie.md, 26 rows; batch-5.md) found three gaps: G1
pickups on the battlefield (her thrown weapons, her ultimate's Picnic Snacks: no positions), G2 the compiler not
following DelayTriggerAction (her combo), G3 her combo's path by distance. Built: skillCompile.ts and reachedFiles
follow DelayTriggerAction (G2), an application `forcedBurst` (status.ts: a hit that creates the common burst buff
itself; a kit hit with `reaction: burst` under the status's key isn't paired with the log's burst), her kit (weapons
and Hot Edgy Naives as stacks; the battle skill's three salvages with Bottomless Arsenal's layer; the bash by min(naives,
3) with forced Combustion at 3; the combo's window on a Nature infliction or a burst with a weapon in hand; the
snacks' SP as kit assumption `kay-pickups`, `none` default), Sweet Deal and Raid Comet. Weapons come back only by her
battle skill: 33 of 37 salvages in nine screened 1.7 logs are within 1.5 s of one.

**Logs:** nine screened (`zmdlogs screen --fetch`), three imported as development logs (af7c, 2ca3, 543f: three
accounts). Kay's first checks: 0 plain in each, every hit one factor off (Typhoeus 4, Arcane 3 plain in af7c). Fixed:
Sweet Deal's ATK buff as layers (`maxStacks: "max_stack"`: the logs list three on every teammate), and Kay's
attribute nodes fitted per log (0, 2, 0: fit-build; her nodes' materials, Kay being new). Kay now 43 plain / 1
mismatch (af7c), 27 / 0 (2ca3), 33 / 4 (543f); Typhoeus 103 and Arcane 61 plain in af7c. Left: 543f's 30.02 s bash
(a replay-kept tail used the naives first: open-problems "Kay (game 1.7)"). In-game test 114 (the snacks).

**Measured** (the bump alone: f8ab5b5's code, every log, `measure --at f8ab5b5` once with `EFSIM_DATA_DIR` at the
1.6.4 data and once at 1.7, their verdict files compared; scratch/cmp-verdicts*.ts): **1.7 changes verdicts of
logs played on 1.6.** 5 development logs move (zmdlogs-4e5e, pending 012a, 6339, 9c0b, d572: every one with Camille
on Lustrous Carmine; Camille +1 mismatch in four, Laevatain +1 in 9c0b, a few plain → assumed in d572), 2 of 13
hold-outs differ (a count only). The cause is Lustrous Carmine's buffs' stackingType 4 → 1: with that one value kept
at 1.6.4's in f8ab5b5's data reader, 4e5e is the same under both pins (scratch/hits-both.ts; 4e5e 58.88 s, Camille's
Hunter Pursuit 15111, match → mismatch 14822). The brief's stop: the bump is committed on the branch, not
snapshotted; the data per game version is the lead's question (the fixtures already record their data pins,
`provenance.verifiedAgainst`). Team numbers: all 39 examples simulate to the same total at both pins (f8ab5b5's
code), and team-ab of the Kay work against f8ab5b5 on 1.7: every team's fight the same.

**Dead ends / problems:** every A/B tool builds the other side in a worktree that reads the main checkout's data, so
`identity.ts --base` and `measure --base` can't see a pin bump (both sides 1.6.4); the bump was measured with
`EFSIM_DATA_DIR` and `--against-snapshots`, and the first run's `--hits` phase (the snapshots' writer at 00db2f8,
which can't load 1.7) failed after the measure itself (friction report). HEAD can't load 1.6.4 (Kay's kit needs her
files): the data is now one version for every log (the report's question for the lead).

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

## 2026-11-28: Casts made before their cooldown: a combo placed twice, the short gaps grouped

**Goal:** the 26 COOLDOWN lines of `zmdlogs decisions --all` (replayrun.ts cooldownEarly): group them by cause, fix
the double placements as one general rule, decide what the logs say about the short gaps (docs/open-problems.md
"Casts made before their cooldown", new).

**Found:**
- 4 were one combo placed twice: Arclight's combo hits 2–3 (4bfc ×3) and Lifeng's hit_2 (d4fb 145.02 s) opened a
  second combo once a basic attack placed inside the combo (from a hit batched beside them) had superseded the first.
- 3 are Purrchena's second combo and ultimate events, 3–4 s after the first, at her giftbox's and Prezzies' first
  landings (99fb, 04d4); 4 are Wulfgard P5's combo inside his own ultimate, then a second 1.5–2.5 s later (read as a
  press before or at the ultimate whose cooldown the P5 reset clears; 8056 111.05 s: the event 0.72 s before the
  ultimate); one is Zhuang Fangyi's plain combo after her Empyrean (4bfc 98.23 s: the data's swap inherits the
  cooldown one way only, `inheritOriginSkillCdProgress`); one is 9c6e's Typhoeus array ticks past the kit's 18.
- 13 short gaps: five within the press's grain, Rossi's variants, and seven of 0.6–1.9 s (Arcane ×2, Endministrator
  ×2, Avywenna, Estella, Chen). Six of the seven have their first cast made inside another operator's stop or
  slow-down, against 27 of 107 pairs at a slack of 0.5–2 s (scripts/probes/cooldowns/combo-slack.ts). Every
  SetSkillCdAtOnce and attribute 47/93 source in the data is a kit's already, an orphan, or doesn't fit; the tables
  aren't shorter for everyone (each operator's smallest slacks +0.3–0.9 s); Si's Patronage on another slot fits
  neither 3f78 nor 0c14. Two foods cut combo cooldowns (×0.82, ×0.74), and no log records food.

**Done:** logcasts.ts placeWith `cooling`: a combo's landings within its cooldown (the data's at the build's level,
the panel's combo scalar; logcasts.ts cooldownMs) join its last cast while that cast has landings of the key to come,
unless a combo press of the operator's is logged since its last landing (PlacedJoin `cooldown`);
tests/placement-cooldowns.test.ts. COOLDOWN lines 26 → 22.

**Measured** (`measure` against d3efc26): verified, development, hold-out and several targets unchanged; earlier
pending plain 85.4 → 85.5% (d4fb 871 → 879, Chen's ultimate's Link after Lifeng's combo; 4bfc 876 → 874, a hidden
hold placed anew), as snapshots:update has the scoreboard.

**Dropped:** the same join past the cast's last slot (9c6e's ticks): docs/tried/2026-11-28-cooling-series.diff, 9a80
−12 plain (Si's next combo's slashes joined: the placement doesn't run her Patronage's cut). Purrchena's second events
taken for her entities' and not made: docs/tried/2026-11-28-entity-events.diff, 99fb 190 → 160 plain (the second
ultimate's buffs are what the log lists on her teammates; Arcane's tick events also stopped moving her Doubles
Susceptibility).

**Problems:** the lock queue beside another agent's probes (4–6 min per measure); three scratch probes for a
baseline no view gives (friction report docs/friction/2026-11-28-cooldowns.md).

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
