# Round 33, Typhoeus: her 5th shot's hit-stop and bb80's knife edge (2026-12-02)

Task: round 33's Typhoeus lead (docs/open-problems.md "Typhoeus: her mismatches…"): the 5th shot's burst without
Hovering ATK, bb80's knife-edge hover, then her remaining items; branch worktree-agent-a7698f3616bf18d2e.

## 1. PlacedHit.frame of a delayed landing is its logged frame, not its slot's frame

- **What happened:** the new placement pass `delayedStarts` (logcasts.ts) computed a burst's cast start as
  `h.t - msOf(p.frame + enemyDelay)`, as KitHit.frames and loggedFrames suggest; `p.frame` already holds the logged
  frame (frames + enemyDelay: `zmdlogs casts` prints "frame 18" for a burst at kit frame 0), so every 5th shot moved
  0.6 s too early and a full measure and a replay read went into finding it (fc63's hover ended at 46.77 s by her 4th
  shot's end_4 because the 5th cast had jumped before the 4th's window).
- **Cause:** `PlacedHit.frame`'s doc says "The slot's frame in its cast"; Slot.frame is built from loggedFrames for
  delayed hits, which only the slot builder says.
- **Suggestion:** document on PlacedHit.frame and Slot.frame that a delayed hit's is its logged frame (loggedFrames),
  or rename the field `loggedFrame`; one line in the `zmdlogs casts` HIT line ("frame 18 (logged: 0 + 18)").
- **Files:** packages/logs/src/logcasts.ts (PlacedHit, Slot), packages/logs/src/views.ts (the casts view's HIT
  line).
- **Why it helps:** a rule reading placed frames is the most common new placement code; the wrong reading looks
  plausible and only a moved cast shows it.

## 2. A probe anchored to the wrong event hid the 5th shot's mechanism for three rounds

- **What happened:** round 3 and round 29 both measured the 5th shot's burst and hover end relative to the 5th
  arrow's logged ms (scripts/probes/typhoeus/fifth-shot-hover.ts) and found "0.25–0.72 s, varying": a dead end.
  Measured relative to the previous shot (the 4th), both are constant (1.47–1.63 s) and only the arrow's ms moves,
  inside the arrow's hit-stop. Finding it took tabulating the gaps by hand (three scratch scripts).
- **Cause:** no view lays a cast's landings against its operator's previous cast; every timing view anchors on the
  landing's own cast.
- **Suggestion:** `zmdlogs casts <fixture> --gaps <operator>` (or a `--relative-to previous` option of an existing
  timing view): per cast of a key, the gap from the previous cast's first landing and each of its landings' lags,
  with the spread per key, so a lag that is constant from the previous cast and varying from its own shows at once.
  Ask `zmdlogs which` first: none of the views it named printed this.
- **Files:** packages/logs/src/ (a casts view option), docs/design/data.md (its question line).
- **Why it helps:** a log-ms grain bigger than the frames in question (a hit-stop, a flush) is a recurring cause;
  the anchor choice decides whether it is visible.

## 3. ultimateevent.ts sits in no lead-files family

- **What happened:** bb80's fix lives in `ultimateEventRead` (packages/logs/src/ultimateevent.ts), the placement's and
  the cast assembly's shared read of a hitless ultimate's event. The brief's "may touch with a note" list (the
  replay and placement families) didn't name it, and `node scripts/lead-files.ts --family placement` doesn't print it,
  though it was split from castassembly.ts for logcasts.ts to read.
- **Cause:** the families in scripts/lead-files.ts are fixed lists that a module split doesn't update.
- **Suggestion:** add ultimateevent.ts (and any module split out of a family file since) to the placement family;
  better, have split-module.ts add the new file to its source file's family.
- **Files:** scripts/lead-files.ts, scripts/split-module.ts.
- **Why it helps:** a brief's file list comes from those families; an unlisted shared file is either touched without
  a note or worked around.

## 4. BuffReplay.instances answers null for a kit buff's game buff near its end

- **What happened:** the first version of the new tests asserted `r.instances(hit, "buff_chr_0034_typhoea_potential_atkup")`
  at the 5th shot's burst and got null (the hover's end within REPLAY_EDGE_MS); `kitWindows` was the answer.
- **Cause:** instances' null hides its reason unless instancesWhy is called; the tests near a buff's end are exactly
  the ones a timing fix writes.
- **Suggestion:** a sentence in tests/helpers or the buffreplay test file's header: "near a kit buff's end, assert on
  kitWindows' end against the hits' ms; instances answers null within REPLAY_EDGE_MS".
- **Files:** tests/buffreplay.test.ts (header), packages/logs/src/buffreplay.ts (instances' doc).
- **Why it helps:** one failed test run (100 s) saved per timing test.

## What worked well

- `efsim gamedata curve <buff>` gave the hit-stop's held frames (7.57) in one call, and `gamedata who` found that only
  the 5th arrow creates it.
- `measure --split commits` separated the four commits' effects (the event read's hold-out cost apart from the kit's)
  in one queued run; `cli-ab <ref> -- zmdlogs replay <fx>` showed which ultimate events changed read.
- `verify-at <base> --test … -t …` confirmed the new tests tell the change apart without leaving the tree.

## Outcome (round 32)

- 1 (PlacedHit.frame of a delayed landing is its logged frame, not its slot's frame): done (cd0b477): PlacedHit.frame
  and Slot.frame say a delayed hit's frame is its logged one (loggedFrames) and that a start from it is `t −
  msOf(frame)`; `zmdlogs casts` prints "frame 11 (logged: kit frame 1 + delay 10)". No rename: the field is read in
  many placement rules, and the doc and the line say it where a rule's author reads.
- 2 (A probe anchored to the wrong event hid the 5th shot's mechanism for three rounds): done (cd0b477): `zmdlogs
  casts --gaps <op> <fixture…|--all>` (gapsview.ts): per landing key (cast, event, index, after which skill cast; a
  trigger group is no press) its lag from its own cast's first landing and from the previous cast's, 10–90% range,
  median and spread, the tighter anchor marked. fc63, bb80, 00ae: the 5th shot's burst at median 0.50 s from its own
  arrow and 1.56 s from the 4th shot (tests/listing-gaps.test.ts pins fc63's ~1.5 s); a docs/design/data.md line.
- 3 (ultimateevent.ts sits in no lead-files family): done (cd0b477): ultimateevent.ts and placementwords.ts in the
  placement family, every file of packages/logs/src and the engine's timeline/ in a family (new `import` and `builds`
  families) or NO_FAMILY with why (tests/lead-files.test.ts), and split-module.ts adds a split's new files to their
  source's families (lead-files.ts withFamilyMembers). CLAUDE.md's stopgap sentence can go (round 32's summary, "For
  the lead").
- 4 (BuffReplay.instances answers null for a kit buff's game buff near its end): done (9594738): instances' doc and
  tests/buffreplay.test.ts' header say to assert on kitWindows near a kit buff's end.
