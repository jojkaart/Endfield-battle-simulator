# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 342 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-08: Friction round 62 agent D: guards, lead-files and the paperwork

Goal: eight tooling points on the bash guard, lead-files and the
paperwork's tools, behaviour-preserving (base 75a0885), then the round's
paperwork for all four agents.

- **The guard's copy** (the round-60-test-reach report point 4): the
  hook runs the main checkout's scripts/bash-guard.ts; `--check` and
  `--check-file` now say on stderr which copy judged (guardCopy), and
  the header says how to try an edited guard from a worktree.
- **Kept-records views** (the round-61-arcane report point 3): the
  guard asks the view module's own `replays` for the logs it would
  still replay (viewLogsLeft), as the CLI does, so `resources|decisions|
  gates --all --kept-from <ref>` runs in the foreground; viewlock.ts
  viewLockKind takes that count (`left`).
- **`git merge` with its diffstat** (the round-61-teams report point
  5): refused unless `--no-stat` (`-n`), `--abort`, `--continue` or
  `--quit`; setup-worktree's note says `--no-stat --ff-only`.
- **Files lines** (the round-60-lock-team-ab-rules report point 2):
  `lead-files --files-line "<line>"` and `friction.ts size --files`
  flag a missing path, a package named alone, and a mixed-case name its
  file never mentions while another file declares it.
- **`--record`'s writers** (the round-60-records-paperwork report point
  1): a state field's assignments in timeline/ and packages/logs/src
  come first, STATE_KEY's rule lines left out.
- **windowOf** (the round-60-records-paperwork report point 2):
  statekey.ts windowKeyPart (the comboWindow rule's own map) and
  tests/helpers/state.ts windowOf; kit-arclight compares a window
  through it, so a new record field on the window breaks no exact test.
- **carry's From flags** (the round-60-records-paperwork report point
  3): a From entry naming docs/friction/ or a parenthesis that reads as
  history is printed on stderr before outcomes misreads it.
- **One definition of "an icon up"** (the round-60-measure-records
  report point 2): combo-order's `--fresh` counts through gatesview.ts
  pressIcons, the engine's iconQueue, as the kept rows do; on 4bfc, 79cc
  and 1d91 `--fresh` and the kept rows agree (79 presses, 26 with an
  older icon up), where the old `--fresh` gave 82 and 21.

Checks: `node scripts/identity.ts --base 75a0885` said "Everything
hashed is the same: a move"; smoke passed once friction.test's fake
stopped naming a packages/ folder (the source-scan registry took it for
a scan, ecfda8a); the named related test files passed. After merging main (A, B and C):
the final `npm run snapshots:update` changed no file ("No log's verdicts
moved"), and premerge passed (1669 s).

Paperwork: the eight processed reports (seven and round 60's backlog)
moved to docs/friction-done/ with their outcomes; every point done but
two, carried in docs/friction/2026-12-08-backlog-after-round-62.md:
`measure --enemy`'s hold-out count (the owner's decision) and A's
queue-time estimates of a totals-routed variant. measure's offsetLines
keeps its positional arguments (scripts/snapshots.ts calls it), noted
in the outcome, not carried. The round summary is
docs/friction-done/2026-12-08-round-62.md; the round's three reports of
A, B and C stay in docs/friction/ for the next round. The tests.md
counters table now says the two counts share one definition.

The CLAUDE.md lines are in docs/for-the-lead/round-62-d.md.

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
