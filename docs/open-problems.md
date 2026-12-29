# Open problems

One entry per accuracy problem not yet explained: what the logs show, what
is **ruled out** (with the evidence), what is **still possible** (every
candidate not yet tested or not yet excluded, however unlikely), and the
**next check**. A problem leaves this file only when its cause is found,
or when it's settled as out of scope (with the reason). Diagnosis reports
(the agents', and our own) update it: each names what it ruled out *and*
what it left standing; a candidate goes from "still possible" to "ruled
out" only with evidence. The accuracy plan says what was done; this file
says what isn't known.

A stated cause cites the check that showed it (a command, a script, a
count); without one it goes under "still possible" (round 3: a guess
written as a finding sent a Stagger diagnosis the wrong way). The first
steps of a diagnosis, before hunting a mechanism: `efsim zmdlogs groups
--operator <op>` (the operator's mismatches split into team-wide, no
landing and own, by skill and by what the log and the replay disagree on)
and `efsim zmdlogs differences` (does the damage side with the log's
listing or with the replay, per thing they disagree on); then `zmdlogs
casts`, `replay`, `stagger` for the fight itself, and `npm run measure`
for each idea (docs/design/tests.md "Measuring a change"). An operator off
by one factor on most hits: `efsim zmdlogs fit-build <fixture> --operator
<op>` first (attribute nodes, weapon level, food), so a build offset
doesn't hide a kit error; its fit goes into the fixture's
`buildOverrides`. Which operators those are, over every development log:
`efsim zmdlogs offsets --all` (a tight median of logged ÷ primary off by
3% or more; the log suites fail on one nothing accounts for). A fix tried
and dropped keeps its diff in [docs/tried/](tried/README.md), named here
with its measure, so it can be measured again later.

A buff the log stops listing is checked by damage before it's called
absent in the game: the export drops entries (round 33, Arcane: round 31
ranked "Solemn Phalanx's INT buffs run once" as an item, wrote in-game
test 118 and named a data mechanism, from the listing alone; the damage
had them on in all three fights). `efsim zmdlogs kit-lanes --kit-buff
owner:id <fixture…|--all>` reads each ENDS DIFFER span by the holder's
damage ("on in the game, the export stopped listing it"), `zmdlogs
listing <fixture…|--all>` where a log's listing thins out, `zmdlogs clock
--kit-buff owner:id --by-damage` per instance. An item resting on a
listing names that check under "ruled out" or "still possible".

A "still possible" names the smallest state that differs between the
log and the replay (a combo's window at the press, an operator's SP
before a cast, a buff's end) beside the mechanism that might make it
(where a landing goes, which rule places it), so a brief's file list
covers both the replay's facts and the placement (round 24, the
combo-openers report point 3: a lead read as "re-place the landing" was
fixed in the replay's makeCast; `node scripts/lead-files.ts <term>`
counts a theme's earlier fixes by family). A test that pins a view's
words on a live lead names it in a comment ("a live lead: fails when it
is fixed", with its fixture and time, or a lead with neither, a stage
param or a game id, by its key: "a live lead: shieldstack"), so `node
scripts/lead-status.ts <lead>` names it (its "tests citing it" lines,
LIVE first) before a fix's premerge (round 24, the combo-windows report
point 5; round 36, the round-38-stages report point 4: a stage param's
test was found only by `vitest related`); a wording test takes a settled
or a synthetic case where it can.

A candidate about the log's listing ("the log lists X five times, the
engine has two") names the neighbour hit that would rule it out, and is
checked against it first (round 16, the arcane-will report: the combo
slash 0.19 s before e82d's final listed the same five lines and read
plain with two): `efsim zmdlogs hits <fixture> --same-listing <s>` gives
the nearest hits with the very same listing and their verdicts, `hits
--all --event <regex> --listed <regex>` one key's listings across logs. A
listing difference that reads plain next door is no cause. An early end:
`efsim zmdlogs ends <fixture> --at <s>` says whether it ended alone or
with everything else listed there, and the moment spacing (an end within
one grain of an event has no order against it).

An effect no table has but the log shows on every operator's hits at once
(a stage's shield or phase factor, a build input the export omits) is a
fixture field with its evidence, not out of scope (round 17, the Arcane
stage-factors report point 2: 8915's and c6d8's factors were "out of
scope" in four docs for months; one `stageFactors` field took an hour
and development mismatch 10.2 → 6.9%): `stageFactors` or `buildOverrides`
([docs/design/data.md](design/data.md), the fixture paragraphs). `efsim
zmdlogs offsets --all` ends with the fight-wide factors no fixture holds
yet (every operator's hits at one ratio over a stretch).

**A fixed item** (round 16, the batched-landings report point 4) shrinks
to one line naming the journal entry that fixed it ("Fixed: … —
docs/journal/<file>.md"); its points still open move to its round's
"Still possible" list, so no fixed history sits under a "not fixed"
heading.

Operators are named here by display name; their ids (an internal name:
Arcane is `chr_0032_lizhiyan`, Gilberta `chr_0013_aglina`) come from `efsim
find --operators`, or `operatorId(data, "Arcane")` (@efsim/data) in a
script; `devFixtures({ withAllOperators })` takes names too.

Started 2026-11-11 (the owner: keeping a record of what hasn't been ruled
out is necessary, not only of what has). Hold-out logs aren't debugged, so
none appear here.

## Known model errors (since round 71, 2026-12-19)

Errors whose cause and fix are known, found by a round that may not move
what the fix moves (a tooling round: an example's total, a log's
verdict), left for a round that may. Each entry is a numbered bold item
(its name), then the error with the evidence that found it, its
**Fix:**, what the fix moves, and the test that pins it. That test cites
the entry in a comment by its bold words, `known model error "<name>"`,
which check-links checks (scripts/check-links.ts knownErrorCitations,
tests/known-model-errors.test.ts; round 72, the round-71-unaided-views
report point 3: round 71's KNOWN_DOUBLED had only a hand-back to point
at). An engine or accuracy round's lead reads this section as it reads a
live lead. The round that fixes one empties its pin and shrinks the
entry to a line naming its journal entry, as for a fixed item above.
Round 71's two (its summary, docs/friction-done/2026-12-19-round-71.md):

1. **Laevatain's teammate chain doubled after her ultimate takes
   control**: fixed (teammates.ts controlChange;
   docs/journal/2026-12-20-05-round-74-agent-a-the-teammate-model.md).
2. **The Estella example list fails the example checks at 300 s**: fixed
   (the checks at the lists' 300 s, a 15 s guard on rule 10:
   docs/journal/2026-12-19-14-round-72-c-the-rules-tools.md).
3. **Perlica's controlled chain restarts at its first step**: fixed
   (round 129: the chain's first next step holds the first attack off from
   the cast on;
   docs/journal/2026-12-25-10-round-129-liino-in-wulfgard-s-slot-her-volley-in-the-air-and.md).
4. **A jump under a running hold skips too little**: fixed (casting.ts
   takeJump `held`; no log moved;
   docs/journal/2026-12-22-03-round-89-rossi-s-ring-and-hit-stops-jumps-under-a-hold-the.md).
5. **A controlled melee operator's basic attacks run too fast: their own
   hit-stops aren't held**: fixed (round 91,
   docs/journal/2026-12-22-05-round-91-a-melee-operator-s-own-hit-stops-hold-their-clock.md;
   docs/design/timeline.md "A skill's HitStopActions").
   **Still possible** (`node scripts/probes/hitstop/chain-offsets.ts
   --steps`, `held-share.ts`; none moves a chain by more than a few
   frames):
   - The stops whose condition the compiler can't say (listed there), and
     the curves no log shows (skillData.ts ASSUMED_HIT_STOPS, read at
     ×0.95 held): Alesh's combo (54 of its 130 frames) and Estella's combo
     and finisher rest on them, and no log has Estella's chain in control.
     `common` has 7 gaps, all of Kay's ultimate.
   - One stop of `char_normal_attack` reads shorter than its length: the
     0.65 s of Laevatain's empowered battle skill in Twilight (frame 98)
     holds 20 frames here; her combos start 13 to 18 frames after its hit
     (15 of 18), which about 16 would fit. So the check flags 15 logged
     combos as INSIDE, 3 to 5 frames early. The stops under 8 frames hold
     their whole length.
   - Whether an operator can act in the freeze: battle skills and combos
     wait for its end in the logs (4 of 87 and 0 of 68 start inside, but for
     the stop above), as the engine has it. Ultimates and dodges are
     **assumed** free: 2 of 12 ultimates start 4 frames into a stop of 6,
     and 2 of Typhoeus's follow her 5th arrow by 2 and 17 frames (its stop:
     10); a log records no dodge.
   - Rossi's attack 5 → 1. The engine lets the next chain start from the
     exclusive frame, 30, and her stop holds 7: 12 of the 34 logged
     restarts come at 37 to 41, **12 at 25 to 29.5, before even the
     unheld 30, unexplained**, 7 between, 3 late. The 12 are in five fights
     (4e5e, 8f32, d572, 207f, 9a80), three of d572's right beside ones that
     wait; nothing of hers or a teammate's lies between, the chain before
     and after is like the others', and neither the crit nor a status sets
     them apart. Arcane's attack 5 → 1 has such a group too (exclusive 41,
     19 of 58 at 32 to 37).
   - Rossi's combo sequence 1 holds 7 frames; 11 gaps say 4.4 ± 0.6.
   - Zhuang Fangyi's attack 3 → 4, pressed before its window.
   - Camille's second combo as a teammate's, whose hits at frames 20 and 33
     come 6.4 frames apart instead of 13 (6 gaps): 4e5e's battle skill at
     63.01 s then reads 8 frames before the combo lets it start.
   - Code: kits.ts `skillDilationOf` walks the raw file for a stop the
     compiled skill's hitStops has; clock.ts `dilateClocks` holds the
     operator's running cast, not the one that made the stop (they differ
     only in a replay's kept tail).
6. **The rule player overlooks a way on whose first frame a jump skipped**:
   fixed (round 134, with 9: the way on is open on the jump's own frame,
   where the driver looks, whatever stop begins there;
   tests/policy-stepping.test.ts "looks where a jump lands").
7. **Liino's volley is dropped in the air**: fixed (round 129: a volley
   launches only while its launchers are up, kit buff `volley_launching`;
   docs/journal/2026-12-25-10-round-129-liino-in-wulfgard-s-slot-her-volley-in-the-air-and.md).
8. **A shot not yet thrown survives its cast's cut**: fixed (round 134:
   every hit that outlives its cast has its launch frame, from the data;
   docs/journal/2026-12-26-06-round-134-a-cut-a-jump-and-a-stop-take-of-a-cast-what-has.md).
9. **Jumps and windows read a stopped skill's frame too low**: fixed (round
   134: whatever asks where a skill is, asks timing.ts `skillFrameAt`, the
   core's `Fight::skill_frame`; docs/design/timeline.md "A stop moves the
   action's start").
10. **What falls due inside a slow-down comes as late as the whole of it
   takes**: not worth its code (round 139). In a combo's slow-down, where the
   clock runs on slowly, a landing, a launch, a jump or a teammate's next
   attack (casts.rs `busy_until`) comes up to 18 frames later than its clock
   says; a cut there can lose a shot already thrown. Done right in the core as
   a prototype (docs/tried/2026-12-26-due-by-what-was-held.diff) it moves the
   five example teams by −0.27 to +0.30% under the fast player (± 0.06 to
   0.21) and by −0.14 to +0.72% under the two slower ones (± 0.19 to 0.44),
   and in 79 logged landings both answers miss by the same 4.8 frames. It
   would be worth it for a kit that lives inside slow-downs, or a list that
   cuts there on purpose.
11. **The breaking hit's own triggers wait for the break's stop**: their hits
   (6 logged: of three on its first frame two were held in full, one by half,
   one 3 frames in mostly, two late in it free) seem to have come before it.
   At most 14 frames, once a break; not built (round 139).
12. **A status's own crit is heard by no trigger**: fixed (landing.ts statusCritMatters; the core's status_damage.rs
   land_heard; docs/journal/2026-12-26-16-round-142-a-status-s-own-crit-is-heard-in-both-engines.md). Open: a second
   error in a9d7, played on the core (61.0% of its hits exact, the old check 90.4%): not telling the core which hits found
   nothing raises that fight. Ruled out as the crit's: Chen's Breach there (46 hits) and Fervent Morale, which hear no crit. Undecided by the logs:
   whether a reaction's crit is heard before or after the triggers of the hit that made it (all cases at 16 layers), and
   MI Security's ATK, whose layers aren't listed.
13. **A buff's or an entity's tag that forbids a battle skill**: the game's query DisableNormalSkill (tag −1486085048) is
   read from a skill's own frames and for Typhoeus's hover (round 149), not where a buff or an entity gives the tag.
   Four do: Bounda's explosive (buff ..._normal_skill_onlymark, on her from her battle skill's frame 10 until it goes off
   at 99 or an ultimate sets it off: no second one meanwhile, which the kit leaves open); Zhuang Fangyi's battle skill in
   her ultimate state (its thunder entity, frames 0 to 71, so 15 to 86 of the skill: the logs' 39 next ones come 91 frames
   later at the soonest, while the engine lets her from 30); her plain battle skill while its strikes last (from 13 on);
   Last Rite's battle skill beside an attack (1 s). **Fix:** a kit condition on each skill, as on Typhoeus's, with the
   buff's time from the data. No example team has one of them; Zhuang Fangyi's teams would lose what they gain by casting
   too soon.

## Where the lean core and the old check part on a log (round 138, 2026-12-26)

`efsim zmdlogs core <fixture>` names the first hit and the first state of each kind they part on. No rule of the core was
wrong at any of the causes looked at. What is left, a line each, is small or the reconstruction of one log; the order is by
what a simulation could feel.

**Still possible**
- A combo pressed out of an icon the core finds out doesn't repeat the infliction that lit it (Arcane's, Xaihi's): 0eef,
  dbae, 5082, 4d60 and 3f78, some 350 hits and most of Xaihi's bias. The old replay opens such an icon itself. **The core's
  rule is right** (round 146, "Time gates" 17): in 0eef and dbae the log writes the opener after the press it lit, in the
  other three the press before is placed late. What is left is the watched fight's own: hand the core such an icon as the
  old replay does. c77c, 6a02 and beff want Tower 25's cooldown layers instead.
- Yvonne's channelled ultimate, cut in the core by a skill of hers that the log has inside it (−12% in both her fights).
- Liino's volley in the air: `volley_launching` is what 16 fights part on first; few hits hang on it.
- Arcane's doubled Susceptibility after her combo, a few frames too long or short: first in 10 fights, 136 hits.
- c7dd: a burst delayed into two stops comes at another time (what falls due inside a stop: "Known model errors" 10).
- af7c: Arcane's lasers 3 frames early; a launch 3 frames later mends it and makes 1b17 and 489c worse.
- 4e5e 59.07 s: Rossi's ultimate takes two Links in the old replay and one in the core (26 hits); Camille's second
  combo gives them at 56.83, 57.17 and 58.87 s.
- Energy and SP apart by a few points: 8f32 (Snowshine 22 against 28), 0eef (Typhoeus 15 against 18), 5903, a9d7.
- After a stop something can land later than the seen hit that proves it had come (frame 54 against 44 on a made-up kit).
- 6a02: Tower 25's layer for every cast, which a watched fight isn't told (`combo_p2_atk`, 18 hits).
- c627, 9238: a Stagger that breaks inside an ultimate's stop holds the clocks twice (30 hits).
- c6d8: a hold at 75.59 s, as the bar reaches 0, that fits no evidence (16 hits).
- 1d91 2.00 s: whom Liino's heal reached, a draw the log leaves open.
- A hit against the Stagger's break on its own frame: a27b 64.14 s, 9090 52.72 s, 8555 47.73 s, c4f3 7.05 s and three
  more.
- d4fb: Slashing Edge and Fervent Morale; 9238 60.85 s and 25db 22.59 s: not looked at.
- 40d9 12.95 s: a cast placed later than its own hits allow. 00ae: a burst a frame late.
- 166 logged hits only the old check comes to, for which the core has no landing, over some 40 fights.

## The timeline search: the beam loses the better order of two ultimates (round 124, 2026-12-25)

`efsim search` only (engine planning/search.ts); rule lists and their guided search don't use it. Since an ultimate
waits for another's cinematic (`ultimate-in-stop`), one beam width alone can find much less than a narrower one. Si and
Laevatain, both ultimates ready at the start:

| Fight | reading | width 2 | 4 | 8 | 12 | 16 | 24 | 32 |
|---|---|---|---|---|---|---|---|---|
| 10 s | `overlaps` | 959,521 | 971,540 | 1,053,826 | 1,058,210 | 1,055,475 | 1,058,210 | 1,058,210 |
| 10 s | `waits` | 564,877 | 825,618 | **748,915** | 855,845 | 860,756 | 860,756 | 860,756 |
| 20 s | `overlaps` | 1,568,748 | 1,750,803 | 1,834,540 | 1,873,479 | 1,873,479 | 1,838,923 | 1,838,923 |
| 20 s | `waits` | 1,326,101 | 1,421,792 | 1,523,069 | 1,518,394 | 1,595,298 | 1,891,047 | **1,751,614** |

At 10 s width 4 begins with Si's ultimate and Laevatain's right after, width 8 with Laevatain's and Si's 4 s later. What
`efsim search` returns is safer: each of its three widths is guided by the best so far, and it keeps the best (within
1%, tests/slow/search-beams.test.ts, which also holds the 10 s fight's own bound).

- **Ruled out:** a change of the search's code (`overlaps` gives the old numbers at every width); states taken for equal
  (the cinematic's end is in the state's key as long as it lies ahead); an order that isn't offered (both are, at frame
  0, and what the others can do meanwhile is). While something else can start, the waiting ultimate itself isn't offered;
  offering it leaves the 10 s fight as it is up to width 24 and moves the 20 s one both ways (width 8 1,523,069 →
  1,654,082, width 24 1,891,047 → 1,667,340: docs/tried/2026-12-25-search-waiting-ultimate.diff).
- **Still possible:** the ranking. The beam ranks by the damage so far and a small price on what a state holds, and the
  line that spends 4 s on two cinematics first is behind for as long. A running ultimate's worth, or a rollout, would
  see it (docs/design/search.md "How far to trust a result").

## Mimino (game 1.7.2): her first logs (batch 6, 2026-12-18)

Four logs with her (the only usable ones among 20 screened exports: ZMDLogs has no profile list of her yet),
drawn 3 development (2523, 4aa7, 9238: Tower 22, Tower 19, Tower 22; one account plays 4aa7 and 9238) and 1
hold-out. The export lists none of her own buffs (no lane of `buff_chr_0039_mimino_*` or `buff_wpn_pistol_0013_up`:
`zmdlogs raw <f> --lanes`): her zones, Star of Tomorrow and the ultimate's Susceptibility are read by damage only
(`zmdlogs hits <f> --json`: logged ÷ predicted, grouped by the replay's Mimino modifiers on each hit).

- **Fixed: the Defender's set-off logged as a `normal_skill` cast event** (12 of 13 combos, at the ms of the combo's
  projhit01): no press (KitTrigger.loggedCastEvent, entityevents.ts entityEvent). The replay had pressed MOVE 1 there.
- **Fixed: the zones' lingering Amp** (Aura / Aura02 on finish: a new Amp application that her Eternal Xiranite reads):
  armed_zone_linger, temp_zone_linger. With it and her attribute nodes (fixtures' buildOverrides: 0 or 1, a new
  operator), every group of her own and her teammates' hits in 2523 and 9238 is at 1.000; her bias +4.04% → −0.33%
  (`node scripts/probes/bias/operator-bias.ts --fights --operator Mimino`), none beyond ±2%. Her combo cooldown (19 s
  at P3) has slack ≥ 0.50 s on 10 pairs (`zmdlogs cooldowns`), none of her later ultimates is short (`zmdlogs
  resources`), and the unaided run is −4.7% on her (`zmdlogs unaided`).
- **Open: 4aa7 85.72–91.75 s, a combo sets off a Defender MOVE 2 had detonated.** 75.39 s MOVE 1, 85.72 s a
  `normal_skill` event with MOVE 2's `abilityrange01combo` at 86.04 s, 90.75 s her combo (and the set-off's
  `normal_skill` event) with the Armed explosion at 91.75 s (NOLAND: the replay has no Defender), and the team's hits
  ×1.10 over the replay from 91.87 to 102 s (the Armed zone the replay lacks). **Ruled out:** a press between (no
  event 85.73–90.74 s); the Defender's 20 s running out (75.39 + 20 s is after 91 s, and MOVE 2's buff finishes it:
  `buff_chr_0039_mimino_normal_skillcombo` FinishBuffAdvanced `buff_…_normal_skill_frozen`). **Still possible:** the
  86.04 s hit is MOVE 1's failure path (a Defender that didn't stick detonates at once, the text's last sentence) and
  the slot stayed MOVE 1 (then 85.72 s is a MOVE 1 whose Defender stuck after its failed detonation). In-game test
  137 asks a nearby case (an icon lit before MOVE 2, pressed after it; the owner guesses no icon without a Defender,
  2026-12-19), not this one: the replay finds no opener of her window from 75.39 s to the 90.75 s press (`zmdlogs
  replay 4aa7d619dcbd --windows Mimino`), so the press's opener is open too.
- **Open: the Armed DEF-Zone explodes about 10 frames sooner in the replay than in the logs** (round 143, seen once her
  combos stood right). In the 7 combos with no other stop near (2523, 4aa7) the logged explosion comes 45 to 51 frames
  after the start and 9.5 to 14.4 after her combo's last hit; the kit has both at frame 37 (the bomb leaves at 7, its
  own frame 30). What the data offers falls short: held by the rest of her slow-down, 5.6 frames, the bomb comes at 43,
  and the slow-down's own list spares what she has spawned (ignoreTargets, spawnedObjectType 512). Hits other triggers
  make inside a stop run free (docs/design/timeline.md "What is made inside a stop"). At 47 frames the plain hits go
  456 → 469 (2523) and 358 → 366 (9238), at 43 to 462 and 367. **Worth nothing to a team**: at 47 the Si, Mimino and
  Rossi list moves by +0.21% ± 0.23, −0.16% ± 0.76 and +0.46% ± 0.82, so the kit stays. **Still possible:** the first
  shot's flight, slowed too (no file has its speed), or a clock on the entity itself; the text says 1.5 s.
- **Open: 4aa7's other stretches** (Tower 19): her ultimate's first projectiles ×1.31 (19.70–20.61 s, Lifeng too), the
  Temp zone after MOVE 2 at 26.10 s ×0.94 on her and the Endministrator (the log shows no Amp there; in 2523 and 9238
  the Temp zone's few hits fit), ×1.10 on the teammates' hits without a zone at 64.6–65.8 and 114.5–118.5 s. One
  fight: the zone reach (who stands in it: mimino-zone-reach) or a stage factor; not followed further.
- **Open, a stage's (not hers): Tower 22's ×0.1 hits are its boss's jade orbs** (round 120; before it, "windows").
  The stage's text (`efsim gamedata enemy 2523`): "When Maned Measure becomes Staggered, the jade orb hemispheres on
  its sides no longer provide DMG Reduction." 140 hits of 2523 and 117 of 9238 are logged at 0.08 to 0.15 of the
  counted value (median 0.098; `zmdlogs totals <fixture> --parts --top 2000`), and every one lies outside the boss's
  logged Staggers (`zmdlogs stagger`: 2523 30.2–61.8 and 86.4–121.6 s, 9238 39.5–75.4 and from 102.1 s); Tower 19's
  4aa7, 9238's team, has none. They are nearly all of both fights' error: Mimino 17.7 of 18.1 points and
  9.7 of 10.5, Lifeng 17.4 of 17.0, Pogranichnik 11.2 of 11.7 and 15.1 of 14.9, 2523's Endministrator 23.4 of 27.5
  matched. Outside a Stagger other hits land in full: which side a hit reaches seems to decide it, and no log records that. **Not modelled**, so a simulation there reads too high: the reduction (the boss's
  BuffData, `buff_eny_0133*`, isn't fetched; the stage's extra Stagger is modelled since round 128). **Still possible:** the share of hits an orb takes per operator, as a kit's reach share; 2523's Endministrator
  (the virtual id, chr_0002_endminm), whose build the orbs' hits had kept from fitting (`zmdlogs fit-build 2523
  --operator Endministrator --levels`: best ×0.95), fitted without them.
- **Open: the explosion's Vulnerable stacks** (one, as the text; the data's combo_skill_frozen adds its own
  `buff_physical_no_guard` too): the Crush and Breach after an explosion read the replay's level in 5 cases (2523
  36.84, 93.81, 116.99 s; 9238 27.35, 102.86 s) and +50% over the log in 2 (9238 53.07, 73.58 s, `assumed`), a cap
  at 4 hiding the rest; in-game test 138.
- **The unaided simulation (round 74, agent D; three fights, not built on):** −4.7% on her (`zmdlogs unaided
  2523 4aa7 9238`), her combo −19.6%: of 13 presses one dropped by the icon queue (2523 27.97 s behind an
  Endministrator icon only the simulation lit), one by a shut window (4aa7 90.75 s: the MOVE 2 item above), four
  held by the queue 5.4 s (behind the Endministrator's or Lifeng's icon; 4aa7 65.17 s the check's too, opened inside
  its cooldown: test 128's question). Under `--against combo-queue=free` −4.7% → −0.0%. No kit or window rule of
  hers shows.

## The unaided simulation of the logs, round 65 (2026-12-08)

**Shows** (`efsim zmdlogs unaided --all`, packages/logs/src/unaided.ts;
docs/design/tests.md "The unaided simulation of the logs"): the presses
the log check's replay made, played as a simulation (each no earlier
than its logged frame; cooldowns, SP, energy, combo windows and their
icon queue, cast locks, buffs, statuses, crits and teammates' own
attacks the engine's; a short ultimate topped up at its logged frame,
`--strict` drops it). Over the 94 development fights against one target
(6 several-targets fights left out) a fight's total comes out −35.0% on
average (mean |·| 36.1%), where the log check's per-operator bias sits
within ±2.3% for every operator (measure's kept bias records at
81f32e6). Per operator the mean error runs from Mi Fu −65.9%, Yvonne
−52.4%, Typhoeus −48.5% and Rossi −47.0% to Estella +2.0% and Arclight
+12.4%. Of the 8657 presses: 2731 held by a cast lock (2019 s summed),
459 combos held or dropped by a shut window and 328 by the icon queue,
66 by a cooldown, 26 by SP; 173 ultimates topped up (5636 energy).

**Round 140: −21.4 → −21.2%, the view's own drop** of a combo that its
operator's cast lock held beside an older icon: one fight, d9e5, −40.7 →
−16.1%, as before round 139. Asked of a drop by any gate it moved nine
more, both ways (6271 −27.6 → −20.4%, c77c −6.3 → −11.1%; the mean
−21.1%): not taken, since a combo without an icon of its own waits behind
none.

**The gap split, round 84 (agent D's tools; not diagnosed)**, the 97
fights at bc557a4d's rules, −153.5 M of 572.3 M (−26.8%): fewer
landings −13.9%, weaker ones −10.9%, the check's own −2.1% (`zmdlogs
unaided --all --by-hit`). Two landing keys that look like a mechanism of
their own, not late presses: Rossi's combo sequence 2 lands its perfect
hit 46 times in the check and 4 in the simulation, its late one 7 and 39
(fixed in part, round 89: her hit-stop before the perfect hit unread, the
check had put each press 10 frames late, past the ring; now 15 and 30,
the rest pressed a few frames off a ring that a teammate's stop, a held
sequence 1 or the log's grain has moved;
docs/journal/2026-12-22-03-round-89-rossi-s-ring-and-hit-stops-jumps-under-a-hold-the.md),
and Tangtang's `ultimate_skill:riot_spout2`
172 against 36 (fixed, round 121: the dives that hit nothing, "Tangtang's
and Pogranichnik's one-sided landings"; 161 now). The icon
queue's 306 held or dropped presses: 108 the check pressed past the same
older icon (28 dropped), 119 a tie there (16), 74 behind an icon only
the simulation had (41). Of 270 shut windows the check's event opened,
the simulation had the same event later in 112 and none within 10 s in
79 (`--windows all --summary`).

**Round 124: −24.7 → −23.9%, the Stagger bar.** With every refused press
made at its logged frame (`unaidedRun`'s `waive`,
scripts/probes/unaided/first-causes.ts) 52 kit fights are −9.5% instead
of −24.4%, so about 15 of the 24 points come from refused presses and
what follows. What the hits on time still lacked most was the Staggered
× 1.3: a Lift and a Knock Down deal Stagger of their own, which the
engine had not (docs/combat-mechanics.md §5). The 35 fights with one
−26.5 → −24.3%, their Staggered time off by 10.2 → 6.0 s a fight.
**Still possible** for the rest: hits that take 5 or 15 more than listed
now and then (Arcane's battle skill 5 in 26 of 103, in nine fights at her
Corrosion; Si's fifth attack 15 in 18 of
104); 5082's and ad7f's bars, which never break.

**Round 124, the run's own three errors: −23.9 → −23.0%.** The log check
is unchanged; each made the run play other than the player could have:
(1) icons that come up on one frame went by team slot, where the game has
a priority setting the log doesn't name; the order of a pair is one per
fight (163 of the 178 pairs a fight has twice or more, pressed 0.2 s
apart or more, and 30 of 31 beyond 1 s: `node
scripts/probes/timing/tie-order.ts --agree`), so the run takes it from
the log (packages/logs comboorder.ts); (2) a combo placed inside a
teammate's ultimate stop started its cooldown at the placed frame, not at
the first frame its press could come (reading `combo-press-in-stop`, as
the check does); (3) a boss's refill of his own Stagger bar that the log
shows (Rhodagn, docs/engine-rules.md S10a; stage.ts `loggedRefills`, nine
fights) is made at its logged time: 4e5e −29.3 → −13.8%. One fight's
number is no measure of a rule: a single press made or missed carries on,
so 802e goes −51.2 → −16.5% and b7b3 −0.9 → −19.8%, 6271 −16.6 → −29.3%;
read the mean. The first causes after them (52 kit fights; a refused
press made at its logged frame, over 3 frames late or dropped; the cost
is the gate obeyed alone against every press made, −8.5%), counted again
with the bosses' weaknesses and f00d's ultimate in its place, before
Liino's Cosmovoice windows went ("Time gates" item 6), plain −21.6%:

| class | first causes (the check shows the gate too) | fights | dropped | cost |
|---|---|---|---|---|
| shut window | 70 (27) | 24 | 54 | 4.7 points |
| cast lock | 466 (350) | 51 | 13 | 2.7 |
| icon queue | 84 (55) | 31 | 42 | 1.7 |
| cooldown, energy | 10 (10), 2 | 9, 2 | 7, 1 | about 0 |
| SP | 10 | 7 | 0 | not run alone |
| other | 30 (0) | 15 | 19 | not run alone; 14 are Finishers on an enemy not Staggered yet (22 before) |

Of the Finishers six are 04d4's, two each 458b's, 4d60's and c4f3's: a
Stagger bar that fills later than the log's, no rule of their own.

*The Staggered time* in the 35 fights with a Lift is 15.6 s against the
check's 21.0 (16.3 before the refills cut it): the 19 kit fights 17.4
against 19.8, and 19.2 with every press made, so late presses; the 16
stage fights 13.3 against 22.3, 15.6 with every press made: 2523 and 9238
carry 69 of the 144 s (Tower 22's rule below, modelled since round 128). Tower 19's boss lay down
for half its time until its born buff was read (PoiseRecTimeScalar +1:
16 s, not 8; 489c, 9847).

**Open, the bosses' interrupted weaknesses (round 124,** `node
scripts/probes/stagger/kit-stagger.ts --list`**).** What the logged bar
loses beyond the kits' Stagger is mostly one constant per boss: 15 for the
Si boss, 20 for the Rodin, 150 for Hard 11's (all three loaded,
`EnemyData.weaknessPoise`), and 30 for klbear (Tower 15, nine drops, two
of 20 and 10 beside), 20 for fdcentur and hvybow (Tower 25), 10 for
jzmking (Tower 21), 10 and 20 for kltdcap: no value loaded, so no
simulation of those logs deals it. Loaded since: the data deals it in two
ways, by a common buff the interruption creates (its assigned value, or
the buff's own: fdcentur's and kltdcap's 20) and by the weakness's own
DamageAction (klbear's 30, in skill01_angry, 05_angry and 08; the
buff's 20 is skill03's and 11's). `scripts/probes/stagger/interrupts.ts
<enemy>` counts them: every drop it finds is one interruption at one of
the boss's values: klbear one per 204 s (nine of 30, one of 20),
fdcentur 84, jzmking 126, hvybow 139, kltdcap 250, the bear of Hard 18
one of 30 in 110 s. Not seen on any bar: klbear's 40 and 80
(skill05_angry_02), jzmking's 25, the bear's 20, 50 and 100.
*Rhodagn's interrupts in a simulated fight, settled, no rule:* the logs
show 4 in 518 s over 11 fights (20 each of his 280 bar), about 46 Stagger
in 300 s. A simulation draws his charges, but they only light combos. A
rule would need which hit interrupts inside a charge's window (frames
134–188 of skill02_3, 42–134 of skill13), which no log names, and its
Stagger dealt then in both engines; it would give every team the same
sixth of a bar, but for who hits inside the charge.
The kits themselves are right: every Stagger parameter of the skill tables
a logged hit uses is read (`--table`), and no hit is left with a steady
error of its own but what a landing of Stagger alone gives (Last Rite's P1,
which the engine deals).

**Open, what a Lift's or Knock Down's bar shows (round 124,** `node
scripts/probes/stagger/status-stagger.ts --list`**).** (1) *The replay's
Arts Intensity is off* where the bar misses by 0.4 to 0.8 (0.05 a point):
4aa7 16.21, 19.00, 20.37 s and a9d7 97.53, 99.23, 101.27 s lack 8 or 16,
c4f3 157.97 s has 8 too many, 99fb 40.41 and 43.41 s 14 too many. At 4aa7
20.37 s it is Pogranichnik's Fervent Morale: the log lists ×2 on Lifeng
(8 a layer), the replay has none. Cause, for 4aa7 and a9d7: the log has
the follow-ups of an ultimate of his with no hit of its own logged (4aa7
19.00–23.54 s, a9d7 97.97 and 99.78 s), so the replay never makes that
press, and the follow-ups give the layers. c4f3 and 99fb: no cause yet
(he isn't in 99fb).
(2) *Tower 22's extra Stagger* (2523, 9238; eight Lifts and Knock Downs, 5
to 45 over, and four of the refused ones and Breaches): "For every instance
of Skill DMG … 5 additional Stagger", cd 0.05 s
(`buff_tower_022_extra_poise_on_skill_dmg_hit`), a stage rule modelled
since round 128 (EnemyData.stageStagger, tests/stage-stagger.test.ts), with
the buff's Stagger 2.5 times as long. (3) *No cause yet:* 04d4 102.99, 131.17 (+20) and 515.46 s
(−36: the bar the same before and after), 0c14 58.09 (+18), a9d7 154.03
(+25), ad7f 38.17 (+20), de6a 36.13 s (+18).

**Round 128: which refusals cost, and why (−21.3%, 52 kit and 45 stage
fights).** Counted at c0ff2190 (`node
scripts/probes/unaided/first-causes.ts`; the shut windows followed back by
`window-causes.ts` beside it). Obeying one gate and making every other
refused press at its logged frame, the mean error of kit / stage fights:

| obeyed | kit | stage | first causes, kit (the check shows it too) | stage |
|---|---|---|---|---|
| nothing (every press made) | −8.4% | −7.3% | | |
| shut window | −13.2 | −10.2 | 70 (27), 24 fights | 52 (16) |
| cast lock | −11.2 | −9.3 | 466 (350) | 315 (245) |
| icon queue | −9.6 | −9.4 | 79 (51) | 90 (46) |
| cooldown | −8.2 | −7.6 | 10 | 8 |
| energy | −8.1 | −7.6 | 2 | 2 |
| everything | −21.6 | −21.0 | | |

*The shut windows, by what shut them* (cases in kit + stage fights, what
making these presses alone gives back, points of the mean ± se):

| cause | cases | kit | stage |
|---|---|---|---|
| (a) the trigger came up to 1.7 s before our cooldown's end and was lost | 14 + 11 | 0.59 ± 0.07 | 0.91 ± 0.37 |
| (b) the check's window is shut too, no trigger just before | 13 + 6 | 1.24 ± 0.42 | 0.67 ± 0.57 |
| (c) open in the check, each its own story (a chain step missed, a status gone) | 21 + 15 | 1.69 ± 0.68 | 0.14 ± 0.68 |
| (d) the opener due within a frame of the press | 14 + 7 | 0.38 ± 0.50 | 0.03 |
| (e) Snowshine's counter bash, an enemy's attack nobody logs (2fd9) | 4 | | 0.30 |
| (f) the opener on its way when its operator's own ultimate starts (1a77, 8056) | 4 | 0.18 | 0 |
| (g) the opening cast cut short in the log | 7 | 0.03 | 0.17 |
| (h) Kay's weapons, whose touch nobody presses | 4 | 0.04 | 0.06 |
| (i) a battle skill cut by a basic attack placed inside it | 2 | 0.01 | 0 |

(f) is fixed (docs/design/timeline.md "What an operator has thrown under
their own stop"). (a) is "Time gates" item 12: the press that
set the cooldown stands beside a teammate's stop, and the placement has it
too late, which only a log's replay meets; the rival reading, a trigger in the cooldown's last
0.5 s is kept, gave −27.0 points in one half of the fights and +3.7 in the
other. (b) has 1cd1's Ardelia at 10.33 s, 28.7 points of her fight and the
largest single one but for 5082's: nothing is logged before 10.99 s (the boss's opening
number shield, most likely), so no log shows the Final Strike that lit her
icon. The next: 5082 35.27 (29.2, a flight, below), a1aa 50.63 (26.6), 0eef 6.77
(25.1), bb80 17.13 (17.4), db87 32.57 (15.2), fc63 35.97 (14.2), 00ae
54.97 s (13.7).

*The other refusals* (each made alone, kit / stage): a Finisher on an
enemy not Staggered yet 14 + 13 cases 0.92 / 0.75; a skill its kit has
unavailable 16 + 20, 0.29 / 0.95; a chain step the chain isn't at 58 + 47,
0.14 / 2.32 (c627 alone 1.4); icons that came up together 19 + 33, 0.46 /
0.89, the queue's others 17 + 16, 0.78 / 1.58 (c627 alone 1.0); another's
ultimate 8 + 4, 0.26 / 0.45 (4a64, dbae and f00d, whose ultimates the
placement puts over each other). The locks' first causes made as a class
give nothing (a chain step alone −0.22 / −2.47): their cost is what
the late press shuts later.

*One cause under several of these, fixed in part:* **a flight the kits
had as none.** A projectile's launch frame is in the data and its speed
isn't, so a kit had it land at launch; the log's hit then put the cast's
start half a second late, and the next step came too early for the chain.
5082's Yvonne (attack 3's shots fly 12 frames beyond an ordinary shot's)
lost a whole chain by it: −71.0 → −41.8% with the flight. Measured from
casts whose start another hit or a listed buff gives (`node
scripts/probes/timing/flight-times.ts`): Zhuang Fangyi's, Kay's and
Yvonne's attack 3, Liino's battle skill, Rossi's Wolven Ambrage (12 to 13
frames) and Laevatain's attack 4 (3; both round 129). The others are under
0.15 s but for Zhuang Fangyi's attack 2, whose swords fly 22 frames (58
casts). `efsim kit-census` lists every projectile that still lands on its
launch frame without a measurement in its note.
**Held back:** that one makes the hold-outs worse (mean |error| 2.8 → 3.4%,
the same in round 134 with every shot's launch from the data: one fight of the
30), and no development log shows why
(docs/tried/2026-12-25-zhuangfy-attack2-flight.diff).
Liino's volley, thrown by a trigger, flies 15 frames too (counted from her
stance ATK's logged start, 25 casts in 18 logs).
**Still possible:** her ultimate drops what of the volley is in the air. The
data has nothing that would, and an ultimate's stop holds what its operator
threw ("Time gates" 11); but the four volleys the replay has in the air as her ultimate
starts aren't logged after it (4360 52.73 s, one hit of six before it; 4d60
157.63 s, whose tick the replay has some 16 frames early; 8bca 68.40 s; 9847
129.40 s, none before it either). Two at a combo aren't either (9c6e 29.60 s,
af7c 24.50 s), against five that are (round 129's journal entry).
**Can't be measured:** Perlica's, Gilberta's, Mimino's and Wulfgard's
chains and most of Tangtang's, where every step flies: no hit says when the
cast began; a combo's projectiles inside its own slow-down, where the
world stands still. **Not settled:** Ardelia's basics (attack 3 flies at
least 4 frames by attack 4's start, 41 casts, attack 1 at most 10 by the
step before; no cast fixed from both sides), Xaihi's attack 4 (at least 3,
62 casts), Mimino's ultimate (4 by the median, 5 casts, 3 to 6 apart) and
Typhoeus's floating shots, whose burst may fly with the arrow.

*Repeated chain steps:* the log check places the same step of a chain
twice, or two steps at once, for Arcane (attack 3 or 4, 33), Si 26,
Typhoeus 15, Laevatain 11 and Tangtang 10. Arcane's 33 are mostly one attack 4 whose
hits come twice while Si's Inksoul stands (docs/in-game-tests.md,
"Oddities to think about with the owner" 5); the others aren't looked into. First steps
right after a Final Strike come 280 to 450 ms before the chain's window
(Rossi, Perlica, Typhoeus, Zhuang Fangyi): a dash, perhaps (test 133).

*With every press made, weaker hits, not fewer.* The check at expected crits is
−1.8 ± 0.5 / −1.3 ± 0.5% against the log; the simulation on time −6.3 ± 1.3 /
−5.8 ± 1.4% against that check: weaker −4.9 / −4.7, fewer −1.5 / −1.5. By
what the hits lack, a mean share of the fight: Staggered 0.49 (Tower 22's
two fights 14.0 and 11.9 before its rule was read, 9a80 12.4), Liino's Cosmovoice
Amp 0.34, Arts Susceptibility 0.28, Si's ultimate's Amp 0.26, Corrosion's
levels 0.21, Rossi's combo Crit 0.14. Each is one or two fights' (2ca3,
25db, 2ffa, 802e), none a modifier the simulation gets wrong throughout.

*The four fights that lose most by one thing,* looked at one by one: 5082
is the flight above, the only cause others share. 25db (−38.9%): the bar is
17 of 320 short of a Stagger when Arcane's Finisher comes at 46.97 s, so
neither it nor the second ultimate its energy pays happens. 1cd1 (−34.8%):
the unlogged opener above. 2ca3 (−3.4%): its Amp share is a whole-game
pause's. Each is its fight's own; nothing built.

*How much of the 21% is a simulation's own error?* Measured in round 162
(docs/journal/2026-12-29-01-round-162-what-the-21-of-the-unaided-simulation-is-made-of.md; 97 fights, one
target each); round 128's estimate here was wrong in its main point.

- **13 points: the presses the simulation drops**, 400 of 9096, 257 of them
  combos. Not the ones a few frames early, as this paragraph said: making
  every press held for 4 frames or less on time changes nothing (kit fights
  −21.5 → −20.6%, stage −20.5 → −20.4%), for 30 or less neither; making only
  the dropped ones does nearly all (−9.3 and −9.5%, every press made −9.0
  and −6.7%; `first-causes.ts --sizes`). A dropped combo is one whose
  trigger comes a second or two after the log's press, because the presses
  before it had drifted. The test then throws it away; a player presses when
  the icon lights. With a dropped skill kept wanted until it can be made
  (unaidedRun `keep`) the stage fights come to −14.3%, the kit fights only
  to −20.0%: a late combo isn't what the log's next presses were timed for.
- **8 points with every press on time**, whose known parts are 1.8 (2.9) for
  moving presses by 2 (4) frames, which a log's own grain is
  (`noise-floor.ts --on-time`); 1.6 for lucky crits (the rate itself is
  right, 9.3% of 26,912 hits against the model's 9.0%: it is the big hits of
  uploaded runs that crit; `crits/logged-against-model.ts`); 0.5 for buffs
  only the log has (potions, a stage's); 0.2 for hits the simulation counts
  at their chance to land (Liino's beats, Ardelia's sheep); and the log
  check's own error, up to 2.2. So 2 to 4 points at most are left. They
  aren't spread evenly: with every press on time the median against the log
  is Last Rite −11%, Rossi −10% (most of it her ultimate's slashes, 43 crits
  of 44 in uploaded runs), Gilberta −10%, Arcane −8% (66 fights), Typhoeus
  −4%, Si and Laevatain −3%, Kay 0%, Estella +2%.
- **No rule leans one way.** Combo windows an event opened: 1650 in the
  check, 1599 in the simulation with the presses on time (−3.1%;
  `window-balance.ts`). Hits that land less often: 3.2 of 8.6 points, most of
  it at a cap, where a disturbed state can only lose (`landing-balance.ts`):
  Zhuang Fangyi's nine-blade strikes are one fight's (4d60, ten → four), Mi
  Fu's and the Endministrator's Crushes come at three stacks instead of four.

**Still possible:** Last Rite's combo hits, weaker in 7 of 10 fights and
stronger in none; Arcane's own attacks off the field and her ultimate's
lasers, fewer in most fights (small). A combo's hits inside its own slow-down
come out together
at its end in the logs (Liino's first hit 26 frames after the cast in 93 of
93 casts, the simulation 9; Si's first slash 23 frames in 71 of 162, 14 in
46): a few frames on a small hit, not looked into. Projectiles and entities
that hit early on average (Liino's fireworks 16 frames, Tangtang's spouts
11, Typhoeus's volley 5, Ardelia's sheep 23; `landing-offsets.ts`) have no
measured flight.

**Not looked into (round 99):** 8bca went from −39.8 to −44.2% when
Typhoeus's icon began to come up at her cooldown's end (kit assumption
`typhoeus-combo-kept`), the one of six moved fights that got worse; the
mean over the 97 went −27.4 → −26.3%, hers −31.2 → −25.2%. Two teammates'
combos of 8bca (58.37 and 59.20 s) are logged past her new icon, which the
icon queue would hold: a first place to look, not a finding.

**Ranked by cause** (each with the check that shows it):

1. **Per-hit value, not count: the team's buffs and statuses the
   simulation doesn't reach.** The controlled operators' basic attacks
   (every development fight): 89.4 M simulated against 151.8 M logged;
   in ten fights (UnaidedRun.landings against the logged hits, a
   run each of 1a77 207f 2495 2ca3 3f78 543f 7910 79cc 5082 4360) 1375
   simulated basic hits against 1094 logged, a mean of 3669 against
   11948. What is missing is a cascade: 5082's bomb at 11.73 s lacks
   Detonation Unit's Arts DMG Taken (Arcane's burst comes later in the
   simulation) and, before the measure rolled crits, MI Security's
   layers; 2ca3's Typhoeus makes none of the log's nine Nature bursts
   (1.17 M), her hover having ended (next point). **Round 69 (agent D;
   docs/journal/2026-12-09-10-round-69-agent-d-what-the-unaided-simulation-s-hits-miss.md):
   the census** (scripts/probes/unaided/modifier-census.ts, d099c54,
   the 94 fights against one target): each logged hit's primary reading
   matched one to one to an unaided landing of its skill and hit. The
   count is the larger part: 6668 logged hits (the check's 120.80 M)
   have no unaided landing within 20 s, 9516 unaided landings (33.94 M)
   no logged hit; the 41191 matched hits are 395.55 M in the check
   against 352.64 M (−10.8%), the modifier keys explaining 48.80 M of
   it one at a time (the rest 0.44 M). By key: Staggered +12.20 M (the
   simulation never Staggers in 12 of its 74 fights: the log Staggers
   once, late, and the simulation deals less poise; the engine's per-hit
   poise matches the log's; **round 74 (agent B) split it**, below: of
   the 12 fights' shortfall to the log's first break, 2505 Stagger, 410
   is the dropped and held presses and 2095 bar drops no kit hit
   explains, 1800 of them Hard 11's interrupted weaknesses), Corrosion
   level 4 +4.15 M, Rossi's Moment of Blazing Shadow (combo_crit) +3.63
   M on 616 hits against 18 (her sequence 2 dropped behind a dropped or
   queue-held sequence 1: 9a80 23.4 s), Arcane's doubles and t1
   susceptibility +3.29 M, Ardelia's +1.71 M, Si's Amp +1.64 M, the two
   Detonation Units +2.72 M (Xaihi's burst never made in bb80 and d469:
   her combo the check's own forced window), Tangtang's three-Whirlpool
   susceptibility +0.73 M (her combos held or dropped by the queue, two
   Whirlpools at the battle skill). By kind: kit buffs 33.49 M, Stagger
   12.20 M, statuses 4.83 M, log-only buffs 3.00 M (Camille's talent
   ATK 0.78 M, a buff no kit models, never in 12 of 12 fights: agent C's;
   Hard 27's Electrification 0.90 M and Ruan Yi's weakness 0.68 M, stage
   buffs; 40d9's and b7b3's food 0.63 M, the fixtures leaving it to the
   listing), Link 0.90 M, and −5.57 M of stage factors the unaided run
   doesn't apply (8915 +31%, 8bca +34%, the two most positive fights).
   **Fixed: a cast that takes control** (castassembly.ts controlSwaps,
   KitSkill.takesControl): Yvonne's enhanced chain after her ultimate
   (abfd 28.78–37.65 s) and Laevatain's in Twilight had been read as
   teammates' own attacks, so the unaided run never pressed them and the
   operator, controlled in the simulation, did nothing: abfd −21.4 →
   −14.0% (Yvonne there −33.0 → −13.5%), f978 −34.3 → −3.1%, Yvonne
   −53.3 → −43.6%, Laevatain −22.8 → −20.5%, the 94 fights' mean −23.8 →
   −23.4% (|·| 25.6 → 25.2%); the scoreboard didn't move (the check's
   hits land the same).
   **Ruled out:** a kit or engine buff error behind the top keys: each
   one the simulation lacks follows a dropped or held press or a status
   it didn't reach (above); Mi Fu's 20 dropped battle skills are her
   combo's cascade (its window needs a 3-stack Vulnerable event, which
   Rossi's sequence 2 and the team's inflictions make: d572 6.20 s;
   Trail and Splitter then never come) and the check's hidden holds
   only +4.7 points of her −51.2% (`--holds pauses,hidden`); Akekuri's
   staggered and staggerNode windows are the Stagger cascade; the
   enemy's own Stagger refills (Rodin's phase move, 14 fights) as
   simulated enemy actions: 10 of 12 moved fights worse
   (docs/tried/2026-12-09-unaided-stagger-recover.diff). **Still
   possible:** Rossi's sequence 2 outside the icon queue (in-game
   [test 136](in-game-tests.md#test-136)). **Round 70 (agent B,
   docs/journal/2026-12-18-03-round-70-agent-b-unaided-variants-stage-factors-refusal.md):
   the unaided run applies the fixture's stage factors**
   (TimelineScenario.damageFactors from stage.ts stageDamageFactors, the
   log's windows in frames, a break phase to the log's Stagger break):
   8915 +43.3 → −16.7%, 8bca +34.5 → −42.1%, c627 −10.0 → −63.0%, c6d8
   −5.9 → −43.0%, 94e2 −48.4 → −59.5%, f4d7 −29.8 → −35.3%; the 94
   fights' mean −22.3 → −24.9% (|·| 24.3 → 25.3%). And in the 13
   fights with a pre-fight press every teammate had run two chains
   (replayrun.ts withCastBeforeLog kept both st's scheduled attacks and
   the pre-fight run's; 1d91's Arcane 73 steps against 38 logged): one
   chain each, those fights 1.5–5 points lower, the 94 fights' mean
   −25.3% (|·| 25.6%). **Round 71 (agent E,
   docs/journal/2026-12-19-06-round-71-agent-e-versions-log-refresh-cast-fates-lead-files.md):
   the Hard 11 break phase ends at the simulation's own Stagger break**
   (an enemy action `breakPhase` at the log's start, its ×1.5 Stagger
   taken applied): 8bca −42.1 → −77.2%, c627 −63.0 → −84.9%, c6d8 −43.0
   → −75.9%; the simulation never breaks the bar there (476, 606 and 430
   poise left at the last press). Still possible: why its Stagger falls
   that short (the presses it drops or holds, a Stagger value). **Round
   72 (agent D): the phase starts at the log's frame** (an enemy action's
   `logTimed`, which no stop holds; the revival too; the
   round-71-versions-casts-leadfiles report point 1): c6d8 −75.9 →
   −81.8%, 8bca −77.2 → −80.1%, c627 −84.9 → −85.1%, de6a (a revival)
   −37.9 → −37.6%; the 97 fights' mean −26.1 → −26.2% (`npm run
   measure -- --base 1f85bb17 --unaided`). Earlier is worse: the
   ×0.1 phase now covers the 0.7–1.9 s the enemy clock had left it
   out, so the gap is the missing Stagger break, not the start.
   **Round 74 (agent B,
   docs/journal/2026-12-20-08-round-74-agent-b-the-unaided-simulation-s-stagger-shortfall.md):
   the Stagger the simulation lacked was the boss's own, not the
   presses'.** scripts/probes/stagger/unaided-poise.ts (per fight with
   a bar, the kit Stagger the check's replay and the unaided run land up
   to the log's first break, by class, and the log's bar drops no kit
   Stagger of the check's explains, "unlisted"): over the 75 fights the
   log breaks, bars 26440, the check's kit 23942 (91%), the simulation's
   22264 (84%; the 1678 short mostly combos 6739 → 5746 and the
   controlled operator's Final Strikes 9258 → 8818), unlisted 3011
   (11%). In the 12 the simulation never broke: bars 5780, the check's
   kit 3685, the simulation's 3275, so 410 of the 2505 short is the
   cascade (per fight 0–136: a7a7 136, c627 56, 94e2 50, 5082 42, c6d8
   42, 8bca 30, 9a80 25, others ≤ 10) and 2095 the unlisted drops: each
   Hard 11 fight's four drops of exactly 150 inside the phase (600 of
   its 980 bar), the Rodin's 20s (7e19 20, 20.4), 30s during Si's
   combo slashes (207f 61, 5082 60, 9a80 62, ad7f 30). Two rules,
   fixed: (1) **an interrupted weakness deals Stagger**: a boss skill's
   SkillData SetWeaknessAction, interrupted, creates a buff whose
   DamageAction deals its `poise_value` (Hard 11's boss 100 from the
   skill's poise_damage, ×1.5 in the phase = 150; the Rodin 20; the Si
   boss 15 and 20; babyents 10): EnemyData.weaknessPoise (stageRules.ts
   loadWeaknessPoise), an enemy action `interrupt` (resources.ts
   interruptPoise), which the unaided run places at the log's bar drops
   one explains (stage.ts loggedInterrupts: the drop less the check's
   kit Stagger, a count of the value × the Stagger taken within 1.5).
   (2) **Hard 11's calm state takes ×0.2 Stagger**: State_Normal_hdg010
   (PoiseDamageTakenScalar formulaItem 4, 0.2, a child of State_Normal,
   which the passive gives from the start and the phase's buff
   finishes; the logs' Stagger before the phase reads ×0.2: Perlica's
   combo 2 for 10), EnemyBreakPhase.calmPoiseTaken, only where the
   scenario plays the phase (the check's replay follows the bars). With
   both the simulation's bar tracks the log's within a point to c6d8's
   60.8 s; c6d8 −81.8 → −32.7% (broken at 91.9 s, the log 75.6 s),
   8bca −80.1 → −39.4% (between 71.1 and 76.5 s, the log 69.8 s), c627 still
   −85.1% (74 short at its last press: its cascade); 7e19 −19.3 →
   −35.5% (a fight-end edge: the simulation now breaks the Rodin's bar
   during Chen Qianyu's ultimate, whose break hold puts its 378k final
   hit past the log's end; the log's bar refilled at 33.15 s, the
   Rodin's phase move, which the simulation lacks), 8056 −35.1 →
   −42.6% (offset undone: the base's simulation broke the Si boss at
   112 s, inside her revival's burst, where the log didn't; the run now
   breaks between 81.6 and 100 s, the log 75.3 s, and stays 20–40 above the log's bar after
   the revival), d774 +9.0 → +1.8%; the 97 fights' mean −26.2 → −25.6%
   (|·| 26.5 → 25.7%; `npm run measure -- --base 63499072 --unaided`,
   the scoreboard unchanged). **Ruled out:** the engine's per-hit kit
   Stagger in Hard 11's phase (×1.5 as the data's) and the phase's ×1.5;
   the cascade as the main cause (16% of the 12 fights' shortfall).
   **Still possible:** the Hammer Bear Tower 15's drops of 24–31
   (klbear_tower015: neither a weakness value nor a listed hit; not a
   Lift's: 5082 has none); an
   interrupt's frame (placed a frame before the bar that shows it, which
   may be up to seconds after the interrupt); the Rodin's phase-move
   refill as an enemy action (round 69's diff, before these rules).
   **Found, round 124:** what looked like about 30 of Stagger at Si's
   combos in 207f and 9a80 was Gilberta's forced Lift there (18.46) and
   its Swordmancer hit (12): a Lift and a Knock Down deal Stagger of
   their own, which the engine had not (docs/combat-mechanics.md §5).
2. **The log's own holds: a measure gap and the perfect-dodge holds, no
   engine stop (round 67, agent A).** 2ca3's 7.23 s of log time for
   2.31 s of world time was its fixture's whole-game pause (`pauses`,
   19.00 s, 3.64 s; round 29 had found it,
   docs/journal/2026-12-01-09-typhoeus-2ca3-s-hover-was-a-pause-the-fixtures-pauses-test.md),
   which the unaided run didn't apply: it now does by default (round 68:
   as TimelineScenario.clockHolds, unaided.ts unaidedClockHolds; `--holds
   none|pauses|hidden`): 2ca3 −67.9% → +0.6%, Typhoeus
   there −86.9% → −2.6% (her idle hover ends on her own clock, which only
   a pause holds). The check's hidden holds on top (`--holds hidden`,
   266.8 s over 87 fights) move little: over the 94 fights against one
   target the total's mean −35.0% (none) → −34.3% (pauses) → −33.5%
   (hidden); per operator the largest moves none → hidden are small-sample
   (Endministrator 3 fights +9.6 points, Kay 12 fights +5.6 of which the
   pause +1.9, Mi Fu +4.5), Typhoeus +3.8 by the pause and −0.3 by the
   hidden holds (`zmdlogs unaided --all --holds none,pauses,hidden`).
   Typhoeus's remaining −44.7% is her hover's cascade from her floating
   combo (combo_skillfloating, Hovering's ABATK reset), dropped in 20 of
   36 presses: 11 by the icon queue (older icons up: Si, Liino, Arcane,
   Kay), 9 by a shut window or its cooldown; the next five floating
   attacks then go as ground attacks or drop (0eef, bdf2, 1cd1, 543f,
   8bca, a1aa, af7b, bb80, c77c, d469, d9e5). Under combo-queue `free` her
   mean is −24.2% (the 22 fights' totals −37.3% → −20.9%; bdf2 −47.0 →
   +0.8%, 543f −54.2 → −1.8%, c77c −43.9 → −1.3%); with only the
   controlled operator's own combo out of the queue, −31.8%
   (docs/tried/2026-12-08-controlled-combo-unqueued.diff, the unaided run
   only, not measured on the scoreboard: the check's replay orders
   nothing). The check's gate rows show the same: 16 of her 70 combo
   presses with an older icon up, 13 of the 36 floating ones (over a
   third, 3 of her 34 ground ones, 241 of 1640 over every operator): the queue
   question for the controlled operator's own combo is in-game test 131.
   **Round 102 (replacing round 74's account): where her 22.3 M of 86.1 M go** (22 one-target development fights;
   `node scripts/probes/unaided/typhoeus-loss.ts --out <file>`, then `--from <file> --list`):

   | lost | presses | what | most of it |
   |---|---|---|---|
   | 7.4 M | 339 | aerial shots made, but weaker (Stagger, Corrosion's level, teammates' debuffs) | beff 2.6, bb80 1.0, 1cd1 0.9 |
   | 5.9 M | 33 | aerial shots not made: her hover was over | 9090 1.3, dbae 1.2, af7b 1.2, c77c 1.1, 00ae 0.7 |
   | 4.1 M | 24 | aerial shots with no Hunting Arrow | fc63 2.6, 00ae 1.3 |
   | 2.7 M | 10 | the last burst, landing just past the log's end (the unaided run's own artefact; the summary says so) | ten fights, 0.2–0.5 each |
   | 2.0 M | 7 | finishers dropped: the enemy not Staggered (point 1) | beff 1.0, fc63 0.5, 9090 0.4 |
   | 0.5 M | 13 | dropped combos' own hits | |

   The shots lost to a finished hover or missing arrows go back to a few first causes, most of them a dropped combo of
   hers (it resets the hover and turns Signs into arrows):
   - *her icon had run out:* fc63 35.97 (2.6 M), 00ae 54.97 (1.3 M), 9090 60.63 s (1.3 M). Not the icon's length: over
     1570 combo presses on a fresh icon the ends show no edge past its 6 s (scripts/probes/timing/icon-life.ts), and by
     the log's cast event 00ae's press is inside it, 9090's 3 frames and fc63's 15 frames late. In 00ae and 9090 the
     simulated icon ends far earlier, a teammate's dropped press having taken its stop away.
   - *a tie of 1–2 frames with the hover's end:* a1aa 3.87 s (1.6 M). Fixed: the unaided run makes a press up to 3 frames
     past its kit's last frame (unaided.ts `NOISE_FRAMES`) and says so; a1aa −33.3 → −5.2%, no other fight moved.
   - *the queue behind an icon already pressed:* c77c 60.03 s (1.0 M), Liino's: fixed in round 106 (docs/design/timeline.md
     "A press uses its icon up"); behind a fresh one, Arcane's: 543f 20.77 and af7b 91.83 s.
   - *the check's own placing:* dbae 3.83 s (1.2 M, a shot the check invented 7 frames early), 00ae 99.17 s (0.7 M, a
     ground attack inside the hover).
   - *an event the simulation lacks:* af7b 68.97 s (1.1 M), her icon from Arcane's Nature burst.

   **Ruled out:** the hover's length (it ends 57 frames after her last shot; every longer gap between shots has a stop
   inside); her cast locks (−30.3 → −30.8% without any); an icon longer than 6 s; a 5-frame tolerance for a run-out icon
   (docs/tried/2026-12-23-unaided-icon-run-out-tolerance.diff); the log's hitless skill presses played as casts
   (docs/tried/2026-12-23-hitless-presses-played.diff: 240 of 312 can't start; in-game test 141). **Still possible:** the
   order of icons that come up together (tests 131, 134).
3. **Combo windows: an event the check has, not a trigger the kits
   lack.** Of 1669 combo presses, 786 were held or dropped by a shut
   window or the queue. The 193 round 65 counted as "neither side opens
   the window" were a miscount: it took an opener's words containing
   "forced" (a forced reaction, `reaction combustion forced by self`) for
   the check's forced window. By the opener's kind (UnaidedPress.opener
   `forced`, `ahead`, `none` against an event) the check had the event
   for 703 and neither side for 83, these the check's own shut presses
   ("Time gates" item 5). **Round 67 (agent C;
   docs/journal/2026-12-09-01-round-67-agent-c-combo-windows-the-unaided-simulation-lost.md):
   no kit trigger is missing for Laevatain, Liino, Arclight, Ember or
   Purrchena; three of the unaided run's own gaps were** (unaided.ts
   unaidedRun):
   - **Fixed: the replay's pre-fight press.** BuffReplay.beforeLog
     (Liino's Vocalist Stance in ten development fights, Xaihi's battle
     skill in three) was never made, so Liino's stance-gated trigger
     never fired there (1d91 8.63 s). Now made at frame 0, its SP and
     energy not kept, as replayrun.ts withCastBeforeLog. Round 68 (agent
     A): through withCastBeforeLog itself (run as long as it ran before
     the log, where frame 0 had put Liino's stance 2.2 s late): over the 94
     fights −24.2% → −23.8% (mean |·| 26.0% → 25.6%), 13 fights moved,
     the most 1d91 −49.7 → −45.2%, Liino's own mean +9.3 → +8.0%. Why the
     simulation shut one operator's window: `zmdlogs unaided <fixture>
     --windows <op>` (the check's opener followed back press by press).
   - **Fixed: a queue-held combo whose older icon is pressed next.** Two
     combos pressed inside one slow-down, the check's placement putting
     the newer first ("Time gates" item 9's 90), dropped the newer for
     good: f978 5.17 s Ardelia behind Si took her forced Corrosion,
     Laevatain's combo, Melting Flame and the empowered battle skill's
     forced Combustion with it (the fight −57.2% → −29.5%). The older
     goes first now.
   - **Fixed: a window only an enemy's attack opens** (Ember's,
     Purrchena's, Snowshine's `attacked`, Catcher's `enemyCharge`: no log
     records the event, the check forces it at the press) is opened at
     each logged combo of hers. Not as an enemy attack, which opened
     Snowshine's window too (her kit's interim HP reading) and its
     unpressed icon held Ember's in the queue (2fd9 −64.8% → −83.0%).
   With the three: the fight's total −35.0% → −23.1% on average (mean
   |·| 36.1% → 25.2%), combos held or dropped 786 → 654 (the check's
   event 613, neither side 41), Ember 14 → 1, Purrchena 14 → 0, Catcher
   7 → 0, Liino 82 → 70, Laevatain 41 → 33, Arclight 25 → 25 (`zmdlogs
   unaided --all --json`, a302c03 against this branch; with round 67
   A's log pauses merged, −22.4%, mean |·| 24.6%). **What is left
   for the five is the simulation's state, not a trigger:** of
   Laevatain's 33, 19 have her own opener's presses on time and the
   event absent: her battle skill not empowered (Melting Flame short:
   the absorbs a dropped combo's Heat or a teammate's Final Strike
   would have made) or a plain battle skill pressed in a Twilight the
   simulation keeps longer (8555 9.80 s: dropped as unavailable); the
   rest follow a held or dropped opener press (Ardelia's combo, her own
   chain). Liino's 70: 37 follow a held or dropped opener press, 26
   have the opener's presses on time and the reaction absent (Kay's
   forced Combustion needs 3 Hot Edgy Naives, which a dropped or
   delayed combo of hers left unthrown: c77c 24.40 s; a Corrosion no
   longer on the enemy: 1cd1 21.83 s). Arclight's 25: Zhuang Fangyi's
   or Perlica's opener press held or dropped by a lock or the queue (22), the
   placement's order inside one slow-down. **Ruled out** (round 67): a
   kit trigger missing or read wrongly for any of the five (each
   window the check opens has its event at the press there, the
   simulation's absence of it follows its own state); the tie order of
   icons that come up together against team slot order as a cause
   (over the development logs' 307 pressed pairs with one opening
   frame, slot order 96 against 211, but 176 of the 211 within 1 s of
   each other, the placement's order; beyond 1 s 33 against 35: no
   order the logs show). **Tried and dropped:** a battle skill or
   ultimate the kit makes unavailable pressed as the skill its button
   casts then (buttonSkill): 8555 −21.6 → −26.4%, 4d60 −11.5 →
   −13.4% (Liino's End Stance outside her stance then enters it,
   Arcane's Gloompurge Arcana as her array). **Still possible:** the
   simulation's own combo and status chains (above); Kay's touch
   salvage, which a simulation never makes (`pickup`, CLAUDE.md), as a
   source of the Naives the check has.
   **Round 69 (agent B), the owner's team (Kay, Arcane, Liino):**
   - **Kay's Naives: the queue, not touch salvage.** Of her 28 battle
     skills of 9000 damage or more in 12 fights (the three-Naive bash),
     the simulation had fewer Naives than the check at 8, more at none
     (2 with no unaided bash near). Causes: her combos (the salvaging
     ones) held or dropped by the queue in 6 (c77c ×5 behind Arcane's
     icon of the same frame, 543f 14.90 and 19.40 s, 6271 55.53 s), a
     shut window in 1 (c627 43.80 s), touches in 1 (a1aa 47.86 s: the
     touches at 43.07 and 44.21 s). Touch salvage over the 14 Kay
     fights (940 s): 116 weapons thrown, 77 salvaged by her battle
     skill, 14 by a touch (a1aa 5, c77c 3, 2ca3 2, e2db 2, 2495 1, 25db 1;
     none in 8 fights), 25 left lying; a touch comes 3.8 to 20.2 s after
     the throw (median 10.6 s), about 15% of the weapons still lying at
     any age from 3 to 15 s touched later (a flat hazard). A reading
     with that rate would move one bash in 28: not built. **Ruled
     out:** touch salvage as the main source of the Naives the
     simulation lacks.
   - **The queue is the team's main gate.** On 8 of the team's fights
     (c77c a1aa 2495 543f af7c d7fb 8bca 6271) the unaided mean is
     −20.8% under `queue`, −8.5% under `combo-queue=free`; a reversed
     slot tie −24.6%, a refreshed window keeping its first opening's
     place in the queue −21.7%, ties free (neither waits) −26.1%.
   - **The tie order the logs do show: a forced reaction's icon first.**
     Round 67 found no slot order in the 307 same-frame pairs; by the
     openers' kind they split: of the pairs where one window came from a
     forced reaction and the other from an infliction of the same frame,
     the infliction's was pressed first 0 of 19 times (5 of them more
     than 1 s apart; 18 are Kay's three-Naive bash: Liino's window from
     the forced Combustion, Kay's and Arcane's from the Nature
     Infliction; Kay's data applies the infliction first;
     `scripts/probes/timing/tie-order.ts --by kind`). In the
     Kay-team fights Liino goes before Kay 10 of 10 and before Arcane 9
     of 9 whatever the slots (`tie-order.ts --by pair`). The
     rule (docs/tried/2026-12-09-forced-reaction-icon-first.diff) fits
     Liino's presses better (queue holds 5 → 2, queue drops 3 → 0,
     window holds 5 → 1) and the totals worse: 10 team fights −19.9% →
     −21.4%, Liino +43.5% → +62.1% (her damage overshoots already), d7fb
     −14.1% → −27.0% (Typhoeus's combo dropped behind Liino's icon).
     Held back for in-game test 134 (the game's order, or the players'
     priority settings). **Still possible:** the players' priority
     setting putting Liino first; the forced reaction lighting its icon
     ahead of the same hit's infliction in the game.
   - **Liino's held and dropped combos, recounted** (`zmdlogs unaided
     --all`, 0151962, her 28 fights): window 27 held and 20 dropped,
     queue 19 held and 6 dropped; by the check's opener: a forced
     Electrification 25, a Corrosion 13, an Electrification consumed 12,
     a forced Combustion 9 (Kay's three-Naive bash, the Naives above),
     4 more kinds; the check's own forced window 3, ahead 2. What stays
     is the queue's order above and the opener chains (the reaction
     absent because its maker's press was held or dropped), no kit
     trigger. Her damage per fight +7.9% mean (median −11.0%, mean |·|
     38.1%): battle skill +45.2%, combo −26.6%.

   **Round 69 (agent C; Laevatain, Si, Camille: the fire chains).** At
   d099c54 (`zmdlogs unaided --all --kept-from d099c54`) Si's 46 fights
   are −23.9% (her combo −34.6%), Laevatain's 16 −22.8% (battle skill
   −31.4%, combo −43.8%), Camille's 12 −12.8% (combo −30.8%). Si's and
   Camille's consumed-fire windows are Laevatain's: by opener, Si's
   check-side openers are 39 "consumed fire by Laevatain", 14 consumed
   Cryst by Last Rite, 7 Arcane's Corrosion; Camille's 20 all "consumed
   fire by Laevatain", each her Final Strike absorb
   (final_strike_absorb). So the three chains are one: Laevatain's
   Melting Flame. Per press, the simulation's stack against the check's
   (scripts/probes/kits/unaided-stack.ts): the check has 22 empowered
   battle skills the simulation lacks, the simulation 1 the check lacks
   (1a77 60.47 s, the check's JUMPDROP); 3 of the 22 (1a77 85.27, 8056
   84.60, e989 94.60 s) are the simulation's MF 4 with the extra landing
   past the life's end. Over the one-target fights the check's absorbs
   against the simulation's: the same 32; the simulation's Final Strike
   missing 26 (a basic chain held by a lock or cut by a cast: 1a77
   19.87 s, attack4 held 3.03 s, attack5 cut by the ultimate; 458b
   92.43 s), refused at MF 4 18 (an earlier absorb, 012a 12.47 s: her
   attack5 held, so Camille's 12.37 s Heat came first), refused as not
   controlled 12 (a teammate's Final Strike near hers: Arcane's 1.2 s
   late at 79cc 31.47 s, one frame after the battle skill read MF),
   fewer 8, more 14, the simulation's alone 14. The causes behind each
   traced case are upstream: a lock hold (agent A's), a teammate's combo
   dropped (8056 8.40 s, Wulfgard's second combo by its 17 s cooldown,
   the check's COOLDOWN early), a teammate's burst missing (012a 31.67 s,
   Arcane's fire burst), a plain battle skill's +1 MF lost with the press
   (8555 9.80 s, dropped by the lock), and Twilight's end (below).
   **Twilight:** 42 of her enhanced presses play plain in the simulation
   (34 under `--holds hidden`), never the reverse; Twilight is listed in
   no log (`kit-lanes`: replay only), and `gating --kit-buff
   chr_0016_laevat:twilight --all` gives 3 windows inside the kit's
   duration, 8 short (0.13 to 7.93 s), 3 long (0.07 to 4.03 s), 10
   undecided: no constant duration error. The logs press plain battle
   skills before enhanced attacks (458b 111.04 → 116.03 s, 9c0b 37.00 →
   41.13 s, 8555 120.43 and 121.16 → 121.63 s, f00d 88.03 s): the battle
   skill's change may end before the sword's. **Ruled out** (round 69): a
   kit trigger or status rule for the three (each absorb the simulation
   lacks has its cause in the simulation's timing; the infliction and
   consumption rules give the check's events wherever its hits are
   there); pause_ult's cut of Twilight shortened by a jump (remainingOf
   adds the jump's `skipped`). **Tried and dropped:** the battle skill's
   change on its own 15 s timer from the ultimate (ring_start_asset's
   ChangeSkillAction): FORCED casts 3 → 8
   (docs/tried/2026-12-09-laevatain-battle-skill-change-timer.diff); a
   change the combo's re-creation extends fails 9c0b (combo 26.17 s,
   plain 37.00 s), one of Twilight less the combo's extensions db87
   53.30 s. **Still possible:** the change's own clock (in-game test 135
   asks when the icon turns back); Wulfgard's combo cooldown at 8056;
   Arcane's late presses; the lock holds, agent A's.
4. **Energy: the simulation's hits, not the kits' values.** Later
   ultimates (not an operator's first in its fight) short of energy: 95
   of 221 in the unaided simulation (2182 energy), 6 of 222 in the log
   check's replay (`zmdlogs resources --all --kept-from 81f32e6`). The
   same kits grant the energy; the presses and hits the simulation
   dropped or delayed don't.
   **Round 69 (agent B), Arcane and Liino:** at d099c54, Arcane's first
   ultimates short 10 of 58 (149 energy; the start bar is unknown), her
   later arrays 5 of 15 (252), her Gloompurge Arcana (ultimate 2, which
   needs the second Cluster Strike's buff) dropped 17 of 37; Liino's
   first 9 of 25 (442), later 3 of 6 (118); Kay's first 2 of 7 (19). Of
   nine dropped Gloompurge Arcana presses read one by one: in 5 (1d91,
   25db, 4d60, 6a02, 9090) the check's second Cluster Strike was a
   finisher (Typhoeus's, Zhuang Fangyi's or Arcane's own) and the
   simulation never Staggered the enemy in time (its lost hits: 1d91's
   Typhoeus combo dropped by the queue); in a1aa the buff ran out at
   52.4 s where the check's teammates' combo slow-downs (combos the
   simulation dropped) and hidden holds kept it to 53.13 s; in 8555 a
   lock hold of Laevatain's ult_attack4 (1.63 s); in 7910 the check's
   second strike was replay-only; in 8915 drift (attack 5 0.6 s late).
   **Fixed: an unaided press its kit makes unavailable then waits** for
   the state (frame by frame, up to the operator's next press: gate
   `other`, "unavailable to frame n"), as energy and a combo window do,
   instead of being dropped (unaided.ts judgeFrom; tests/unaided-available.test.ts,
   8915 96.13 s): the 94 fights −23.8% → −23.5% (mean |·| 25.6% both),
   Arcane −6.6% → −6.1% (her ultimate kind −55.1% → −50.0%), Kay and
   Liino unchanged; 8915 +32.9% → +44.9% (her basic attacks +96% a hit
   there already, per-hit). **Ruled out:** a kit error in Arcane's
   array, Cluster Strike or energy grants (each drop follows the
   simulation's state). **Still possible:** the Stagger the simulation's
   lost hits don't make (its finisher-made Cluster Strikes).
5. **Cast locks: the chain's length fixed (round 69, agent A); the rest
   the log's dashes and the placement's grain.** Split by
   `node scripts/probes/timing/lock-roots.ts --from <ref>` into roots
   (the operator's previous press on its logged frame ±2, this one
   judged from its own) and drift: at d099c54 2807 holds (2098 s), 769
   roots (565 s), 2038 drift (1533 s). The largest root kind, a logged
   next step past its step's chain window (120 roots, 153 s; with the
   holds behind them 572, 515 s), was the engine's: the chain ended with
   the window, where the logs go on with the next step while the step's
   action runs (`--chains`: past the window, inside the action, 448 the
   next step against 68 a chain head; after it 5 against 12). **Fixed:**
   timing.ts chainAfter keeps the chain to the step's durationFrames
   (a step whose timing picks between two next steps keeps its window),
   a chain head named past the window still starts then
   (ChainStep.windowEnd, the reset the engine had before), and the
   unaided run drops the chain for a logged chain head (unaided.ts
   withChainReset: the dash the log doesn't record). At c70d842: 2001
   holds (1105 s), 777 roots (327 s), 1224 drift (778 s); the unaided
   total's mean −23.8% → −22.9% (mean |·| 25.6% → 24.9%), Si −23.9 →
   −22.0%, Typhoeus −27.4 → −25.4%, Arcane −6.6 → −7.0%, Laevatain
   −22.8 → −23.4%; the scoreboard neutral (development 2 better, 2
   worse; the hold-outs 1 mixed, closer); team-ab: every team's own
   fight the same; Ember Guard's rotation 0.4% lower (an attack1 named
   after a skill that keeps the chain waits for it). **What is left**
   (c70d842's roots, own seconds): a chain step before its window opens
   440 (75 s; with their runs 265 s): 1–3 frames each (Typhoeus attack2
   → attack3 logged 11 frames, the window at 12; Arcane attack2 → attack3
   13 against 14), but Zhuang Fangyi's attack3 → attack4 logged 3 frames
   apart (39, 28 s): her attack4 shares attack2's key
   (chr_0030_zhuangfy_attack2_abilityrange), the placement's; the same
   step again 35 (57 s; Arcane's attack4 → attack4 9, 25 s: 16 hits a
   cast in 207f, 4a64, 6a02, 79cc, 9555, 9c6e, a7a7, 94e2, two casts
   placed from one), the logs' X → X 110 times (Typhoeus's attack4 three
   times in 2.7 s at 00ae 79 s, the first two cut before their volleys:
   a dash, [test 133](in-game-tests.md#test-133)); a chain step after a
   battle skill or combo 47 (68 s), mostly Si's attack4 → skill → attack4
   (12 of 14 where the skill came before attack4's window: the same
   dash); Arcane's ultimate → combo logged 32 frames apart in five
   fights against the ultimate's window at 48: the combo placed from
   buff_chr_0032_lizhiyan_combo_skill_seal_total, which lands with the
   ultimate's first hit (b7b3 7.15 s), so the placement's, not a window.
   **Ruled out:** the chain steps' windows as compiled (each
   AllowNextSkillAction range as the data has it; a logged next step
   beats its window by more than 3 frames in at most 12 of a pair's
   presses, Zhuang Fangyi's shared key aside: at c70d842, Si attack1 → attack2 8 of 132, Arcane attack4 → attack5 12
   of 123); a skill that keeps the chain keeping it longer than
   exclusive + 30 frames (past it, inside the skill's action, 13 the
   next step against 12 not: no rule the logs show); the placement's
   pick among a shared key's skills as the cause of its roots (round
   71, `zmdlogs unaided --locks`' "another candidate on time",
   UnaidedPress.otherFits: in 4bfc and c6d8 no such root had another
   candidate that would have started on time; Zhuang Fangyi's attack2
   is refused there as a chain step the chain isn't at, so her shared
   key's roots are the chain's timing, not the pick). **Still
   possible:** attack 1 after the final strike comes 4–19 frames before
   the final strike's window and uncuttable end in many fights
   (Wulfgard 36 of 42, Typhoeus 24 of 86, Perlica's attack4 → attack1
   20 of 33, Arcane 17 of 95; few seconds, "a basic held by a basic's
   lock" 61 roots, 12 s), spread like a player's timing: a dash
   cancelling the recovery, as test 133 asks of a step; the attacker's
   own hit-stop, ruled out (round 91 holds it; the three are ranged);
   the 1-frame grain of the placement against a window's
   first frame.
   **Round 74 (agent C), Typhoeus's holds** (`zmdlogs unaided <her 22
   fights> --locks --kept-from 63499072 --operator Typhoeus`): 526 holds
   (232 s), 200 roots (46 s of their own) and 326 drift (185 s). The
   roots by kind: the placement's pick inside her floating shots' shared
   key 85 (14 s; with their runs 184 holds, 62 s); a chain step before
   its window opens 74 (5 s; with runs 93, 14 s); the same step again 9
   (12 s; with runs 77, 69 s: attack4 → attack4 logged 33 frames apart
   against its 75-frame action, the dash of test 133); a fill after her
   ultimate or combo 3 (10 s); steps missing 7 (2 s). `--chain-pairs`:
   610 pairs, the next step before its window 145, inside it 370, past it
   inside the action 47; her early pairs sit 1–3 frames before the window
   in a split mode (attack2 → attack3: 35 at 10–11 frames, the rest
   13–14, the window at 12; attack4 → attack5 21–26 against 27+): over
   every operator's kept pairs (the gap less the window's first frame),
   1–3 frames early against 0–2 frames late, Typhoeus 125 against 268,
   Arcane 94 against 268, Perlica 35 against 73, Chen 30 against 129, Si
   31 against 115, Laevatain 11 against 126: no operator's window is off
   by a constant, the early side small in seconds (her 74 roots, 5 s).
   **Ruled out:** her cast locks as her deficit:
   with none of her casts holding her presses
   (docs/tried/2026-12-20-unaided-typhoeus-no-lock.diff, holds 543 →
   198 in the view's count) her mean −30.3 → −30.8%, the fights swinging
   both ways by her combo and hover cascades (a1aa −33.2 → +1.5%, d9e5
   −15.8 → −40.1%, c77c −38.0 → −48.9%); a shift of her chain steps'
   windows (most of her pairs start at the window's first 3 frames).
   **Still possible:** the dash (test 133); the hit-stop and grain points
   above. Her deficit is point 2's (her combos' Signs and the queue).
6. **Teammates' own attacks: fixed in round 67**
   (docs/journal/2026-12-09-02-round-67-teammates-own-attacks.md; engine
   assumptions teammate-start and teammate-pause, docs/design/assumptions.md).
   Counted step by step with the log check's presses forced at their
   logged frames (scripts/probes/teammates/teammate-steps.ts), the model
   had played +41.8% steps, +40.9% damage in the logs' free time: it
   started a chain the frame a teammate became free (the logs: a median
   1.3 s later ranged, 2.7 s melee, 4.8 s at the fight's start), and
   attacked into away stretches. Now +2.0% steps, −4.2% damage (melee
   +7.6% with Liino, ranged −3.1%, far −0.3%); in the unaided simulation
   8808 steps against 8052, damage −4.2% (was +31.2%), the fights' mean
   error −35.0% → −36.9% (the excess had offset point 1's deficit); on
   main after round 67 C's windows, 12030 → 8306 steps (+49.4% → +3.2%),
   teammate damage +34.1% → −4.6%, the fights' mean −22.4% → −24.2%.
   Liino's excess (50 logged steps in 599 s of free time over 28 fights,
   the engine 217) was the forced run's: it never made the replay's
   pre-fight press, her Vocalist Stance, so she was free where the log
   has her in it; with it (round 70, agent B,
   docs/journal/2026-12-18-03-round-70-agent-b-unaided-variants-stage-factors-refusal.md)
   185 s of free time over 21 fights, 50 logged steps against 27
   (−46%); all operators +3.2% → +0.7% steps, damage −2.5% → −5.2%.
   **Still possible:** Liino's remaining deficit in her free time (her
   first-step delay and pace against the defaults: the logs'
   `teammate-steps.ts --log-timing`; [test 132](in-game-tests.md#test-132)
   is decided by the logs, 2026-12-19: she attacks on her own; the
   AIConfig files, `Json/AIConfig/*`, aren't fetched). The per-operator spread at the
   new defaults (Alesh +38%, Tangtang +30%, Estella +22%, Si +13%;
   Rossi −28%, Chen Qianyu −20%) and the steps' damage: the forced run's
   later chain steps of ranged teammates deal 10–40% less a step than the
   logged ones with the same hits (point 1's buffs and Stagger, not the
   teammate model).
   **Round 74 (agent A,
   docs/journal/2026-12-20-05-round-74-agent-a-the-teammate-model.md):
   the remaining −6.0% split.** The unaided run's teammates: 8738 steps
   against 8497, 27.04 M against 28.78 M (`zmdlogs unaided --all
   --kept-from 63499072`); the forced run's, in the log's free time:
   8121 against 8089 steps, 25.20 M against 26.75 M, −5.8% (`node
   scripts/probes/teammates/teammate-steps.ts --rows <f>` under the lock,
   the 97 one-target fights). So the unaided run's own free time is
   about nothing in all (per operator a few points: Si +13.4% steps
   forced, +20.6% unaided; Tangtang +31.6 → +39.4%; Rossi −23.8 →
   −15.8%); the deficit is the teammate model's and the steps' value.
   Its parts (`node scripts/probes/teammates/step-value.ts <f>`, each
   factor of the log's replaced in turn per operator and skill): count
   +1.7%, skill mix +3.5% (the model's runs reach the Final Strike
   77% of the time against the log's 57%, Arcane), hits a step −4.3%
   (287 of the model's steps land nothing: started a median 6 frames
   before the operator's own press at its logged frame, 138 before a
   combo; a log never shows such a step), value a hit −6.8%. The value
   a hit on hits matched one to one (`node
   scripts/probes/unaided/modifier-census.ts --teammates`: 15589 hits,
   −4.8%): Staggered +0.33 M, the team's Vulnerable, Corrosion and
   susceptibility buffs, a stage factor −0.32 M net; Tangtang's −20% a
   hit is her 31.6% more steps landing outside the team's buffs (her
   matched hits −12.2%, her damage +3.1%), Last Rite's her four-step
   chain's Final Strikes (42 logged hits, 0.43 M, with no forced landing
   within 20 s). **Ruled out:** the chain's pace (each step pair's
   median start-to-start gap within 1–2 frames of the log's for Si,
   Rossi, Tangtang, Xaihi, Estella, Last Rite; Alesh's attack3→4 16
   against 22 frames); a shorter start delay with a longer pause
   (docs/tried/2026-12-20-teammate-start-short.diff: the 2–8 s
   stretches overfilled, the per-operator spread no smaller); a kit
   reading a teammate's hit lacks (no key of the census explains more
   than 0.04 M for one hitter but Stagger and the stage's). **Still
   possible:** which free stretches a teammate attacks in at all (the
   logs: about 3 in 10 of the 4–8 s stretches after an own skill have
   no step, 3 in 4 at the fight's start, and after a full chain the
   next comes a median 0.75 s later where one comes; the model's one
   6 s pause stands for both), operator-consistent (Tangtang over the
   log in 6 of 9 fights with 6 steps or more, under in none; Rossi
   under in 5 of 8, Xaihi in 7 of 11): no data file read gives it
   (Json/AIConfig/AIGlobalSetting.json, not fetched, has global timers
   only: characterAttackRandomDelay, a 0–1 s curve peaking at 0.5 s,
   randomStopAttackTime 0–0.5 s, playerStopAtkTime 10 s); whether the
   game cuts a teammate's basic attack at its own skill press as the
   engine does (the 287 hitless steps, −4.3%).
7. **Si and Rossi (the owner's team): their kits' windows and triggers
   follow the team's timing; the icon queue is the largest single part
   (round 74, agent D).** At 63499072 (`zmdlogs unaided --all --kept-from
   63499072 --json`, the 54 one-target fights with Si, Rossi or Mimino):
   Si 46 fights −22.7% (logged 94.25 M, simulated 69.58 M: combo −32.2%,
   63% of her deficit; Artful Intent's burst, kind trigger, −26.3%, 32%),
   Rossi 16 fights −29.0% (58.01 → 41.76 M: ultimate −32.1%, 60% of hers;
   basic 12%, trigger 12%, combo 9%), Mimino 3 fights −4.7%.
   - **Si's combo: count and value, neither her kit's.** 162 presses, 35
     dropped (window 25, queue 9, cooldown 1), 27 held (16.8 s); a
     combo's value −13.5%, the count −21.6%. Her windows open on anyone's
     consumed Cryst or Heat infliction, so a shut press follows a
     teammate's reaction: of 36 window cases the check opened by an
     event, the simulation had the same event later in 15 (median 1.43 s,
     0.00–9.53 s; 6271 105.23 s: Kay's Heat burst at 104.93 s in the
     check, 106.77 s in the simulation) and none within 10 s in 21 (the
     check's openers Laevatain's 11, Last Rite's 5, Arcane's 3:
     now `zmdlogs unaided --all --kept-from <ref> --windows Si --summary`).
   - **Si's Artful Intent burst follows the team's damage.** It is a
     record of every hit on its target while Artful Intent lasts (the
     kit's `records`), so its −26.3% is the team's deficit in those
     stretches. 206 battle-skill presses, 7 dropped: three Final Strokes
     (6a02 71.37, c779 59.93, f4d7 63.83 s) and two battle skills after
     them, the check's Final Stroke made without an Initial Stroke (the
     next item).
   - **Rossi's ultimate: on time, lower in value.** 24 of 24 at their
     logged frames; per-hit value: her own combo_crit (3.21 M over her
     hits on the check's landings the simulation lacks, by
     scripts/probes/unaided/modifier-census.ts; 9a80 0.94 M, a sequence 1
     dropped behind Arcane's older icon and its sequence 2 with it),
     Staggered (3.65 M, the Stagger's), Corrosion level 1 (0.81 M). Her
     basic presses: 336, 106 held by a lock (56.6 s; the lock rules').
     Her 18 dropped combos: 7 by the queue (four a sequence 2 behind an
     older icon, 4e5e 56.57, 489c 51.90 and 79.10, 99fb 59.00 s:
     [test 136](in-game-tests.md#test-136)), 11 by a shut window: 7 a
     sequence 2 whose sequence 1 was dropped, 2fd9 11.47 and 34.37 s by
     Snowshine's counter bash (Cryst at 10.40 and 33.80 s; her battle
     skill bashes only through her counter's jump on an enemy attack,
     which the simulation never has), 6a02 61.20 s by Tower 25's combo
     cooldown buff (the simulation's fewer combos leave her cooldown
     0.06 s past the window's end), 8f32 63.30 s not followed.
   - **The icon queue.** Under `--against combo-queue=free` the 54 fights'
     mean goes −23.3% → −16.6% (Si +6.8 points, Rossi +10.0, Mimino
     +4.6; every operator's window drops 102 → 69: teammates' combos pressed on time open
     Si's windows). The queue held or dropped 31 presses of the three (17
     dropped); of Si's 9 drops, 3 are behind an icon the check too had up
     before her press, opened inside its cooldown (c28e 49.23 and 100.80
     s behind Arcane, c83c 82.33 s behind Laevatain: combo-window-cooldown
     `trigger`, the default until round 97, [test 128](in-game-tests.md#test-128)), 6 behind icons
     only the simulation lit (a8fc 28.93 and 45.40, 1b17 80.97, 458b
     151.53, a7a7 21.60, e989 6.93 s); Rossi's 8f32 35.07 s is the first
     kind, 9a80 23.40 and d572 74.30 s the second.
   **Ruled out:**
   - A crit rate of theirs: logged crits against the model's rate on the
     check's landings, Rossi 1641 of 2372 against 1660.2 expected (z
     −0.90), Si 257 of 4853 against 244.9 (z +0.79).
   - Si's combo count (combo-window-count `highest`, her final hit's
     scale 4.025 + 1.15 × count): on 116 combos with a simulated final
     within 3 s, the scale's mean 6.456 in the check and 6.425 in the
     simulation (lower 16, the same 87, higher 13).
   - A kit trigger or window of Si's or Rossi's missing or firing
     differently: every shut window above has a teammate's event (or her
     own sequence 1) as its check opener, none a trigger of her own that
     fired in the check and not in the simulation.
   **Still possible:**
   - **Si's Initial Stroke taken by her next battle skill** (placement,
     castassembly.ts loggedCastMatcher and pullingPresses): her one
     logged `normal_skill` event before an Artful Intent end (the Initial
     Stroke, no hit) matched to the battle skill placed from its hit
     0.66–2.28 s later (6a02 69.98, c779 59.04, f4d7 63.82 s), so the
     check made no Initial Stroke and forced the Final Stroke, though the
     log's burst is inkmove_2 (the Inksoul's). Over the development logs
     17 of Si's battle-skill events are 0.87–2.49 s before their placed
     cast against 3 of every other operator's
     (scripts/probes/placement/cast-event-lags.ts). Worth 6a02's and
     f4d7's Si (−37.7%, −36.9%) in part; the check's own error small (the
     Final Stroke is made either way).
   - Snowshine's counter bash in a simulation of a log (2fd9, 04d4: 16
     bashes): the counter at a logged bash, as the forced windows are.
   - The queue's two classes: test 128 (an icon opened inside its
     cooldown) and test 136 (Rossi's sequence 2); the simulation's own
     icons (Si 6, Rossi 2 drops) follow its teammates' windows.

**Ruled out:**
- Kit energy values as the cause of the short later ultimates: the log
  check's replay, with the same kits, pays 216 of 222 (point 4).
- Crit mode as a measure artifact: with expected crits no hit counts as
  a crit, so crit-triggered layers never build (5082: −80.5% → −72.7%
  once the measure rolled crits like a search, searchCritMode).
- A one-frame chain-window miss as a large share: 3 basic presses in
  the ten fights were refused by a window closing 1–6 frames before
  their logged frame.

**Still possible:**
- The teammate pause: fixed in round 67 with teammate-start (point 6);
  the replay's teammate casts don't group steps (each step's hits the
  same on both sides in ten fights, scratch counts).
- The controlled operator's own combo (Typhoeus's floating combo while
  hovering) outside the icon queue (point 2; in-game test 131), and her
  windows the check has and the simulation doesn't (9 floating combos
  dropped by a shut window or its cooldown; 7 of her combo presses
  `forced` in the check: point 3's kind, test 127's `ready`).
- The hidden holds as perfect dodges (test 111): a simulation dodges only
  with `--dodge`; worth about 1 point of the unaided total (point 2).
- unjudgedKitBuffs: the check reads them from the listing; the unaided
  simulation's own instances weren't compared buff by buff.
- A forced window per operator (point 3's 193): each operator's kit
  trigger, one at a time (`zmdlogs gates --openers`).

**Ruled out (round 67, point 2):**
- An ultimate's stop shorter or longer than the game's, as a world hold
  the simulation lacks: the clocks across an ultimate's stop run on time
  (`zmdlogs clocks --all --fit`: 112 cast clocks with an ultimate inside,
  share of the held time −0.003 ×, rms 169 ms; the combos' lateness,
  0.36 × or 135 ms a combo, is combo-operator-hold's), and the check's
  applied stops are the engine's own at the placed casts; the hidden
  holds fit no constant per ultimate ("The buff clock").
- The hidden holds as the unaided error's cause: −34.3% → −33.5% over
  the 94 fights (point 2).
- 2ca3's hover as a game hold: a whole-game pause (its fixture).

**Next check:** in-game test 131; the unaided run under the queue
reading test 131 answers (the per-step count of the teammates' chains
is done: point 6).

## Estella and Akekuri, round 63: Estella's bias by kind, Akekuri's one-sided landings and resources (2026-12-08)

Base 2737b5a. Estella: 6 fights (a27b, ad7f, a9d7, c4f3, 4e5e, 8f32; 69e7 is multi-target), bias mean +0.65%,
spread 2.75, beyond ±2%: c4f3 −2.18%, a27b +2.84%, ad7f +5.09% (`node scripts/probes/bias/operator-bias.ts --fights
--operator Estella`). The three are three causes, not one kind the same way: Razorhorn's two (a27b, ad7f: the only
fights with OBJ Razorhorn) and c4f3's same-ms order with Chen Qianyu (assumed hits; below, "Same-ms order").

- **Fixed: her Solidification hits had OBJ Razorhorn's DMG vs Solidified** (a27b 13.19 / 43.49 / 62.23 s,
  `buff_common_cryst_natural_triggered`, ×0.84 low, exact without it). The status buff's DamageAction runs in its
  own on-start, before its tag counts: status.ts OWN_HIT_SEES `solidification` (`none`, ASSUMED: one fight; as
  Breach's), docs/combat-mechanics.md §3.8.
- **Fixed: her combo's Lift on a Solidified enemy** (a27b 14.63 / 44.99 / 63.63 s, ad7f 12.17 / 38.17 s: −8 to −12%,
  "half the ATK" in the Razorhorn section below). The Lift reads with Razorhorn's DMG vs Solidified (+0.224 / +0.176)
  and without the ATK the Shatter's consumption makes (+0.336 / +0.264), 5 of 5 exactly: the data's AirborneAction
  (the Lift's damage) runs before the Shatter, while the enemy is Solidified (landing.ts landHit `shattering`,
  docs/combat-mechanics.md §3.6). The Shatter and the combo's own hit keep the ATK (plain before and after).
  Both: [journal](journal/2026-12-08-09-round-63-b-estella-s-solidification-and-shattering-lift.md).
- **Open: two combos with fewer Yinglung's Edge layers than the engine** (`zmdlogs hits <f> --layers
  chr_0021_whiten:suit_atk02.edge --by-cast`): a27b 63.63 s fits 0 where the engine has 1 (her own battle skill at
  61.53 s), ad7f 38.17 s fits 0 where it has 3 (Estella 30.69, Si 32.05, Alesh 34.73 s), each exact to the unit
  (×0.9240 = 2.434 / 2.634, ×0.7795 = 2.121 / 2.721 in the DMG zone); her other 14 combos with the set fit the
  engine (a27b 14.63 2, 44.99 3; ad7f 12.17 3; a9d7 1, 3 × 6 but 97.53 s, inside a team-wide factor; 8f32 2, 3, 3, 3).
  **Ruled out:** a pause (ad7f has no away stretch: `zmdlogs away ad7f`); her own battle skill not counting (8f32
  50.90 s needs it for 3; a27b 14.00 s for 2); another wearer's combo clearing hers (H11: ad7f's Si combo at 11.03 s
  before her 12.17 s combo with 3; a27b has no other wearer); the Razorhorn ATK missing instead (without it no layer
  count fits: ad7f's nearest, 2 layers, reads 1.1% off, a27b's ×0.87); an expiry (a27b's layer was 1.5 s old). Si's two combos in ad7f (11.49,
  36.82 s) fit 3 and 3 from the same casts: only Estella's layers went. **Still possible:** the layers are child
  buffs of the detector on each caster (`buff_equipsuit_atk_02_aruadetect`, CreateBuffAction `asChildBuff`): a
  re-made aura (the wearer's set buff disabled and enabled, its AuraAction made again) takes every detector and its
  layers with it; what would disable it the log doesn't show (no death, no swap logged). For a simulation: the
  engine's count is right in 14 of 16 Estella combos and 61 of 68 Si combos (the Edge section below).
- **Not hers: a9d7 97.5–101.3 s** every hit of Estella and Chen ×1.14–1.18 (inside Pogranichnik's ultimate): a
  team-wide factor, Pogranichnik's lead.
- **Akekuri** (5 fights, share 1.7%): one replay-only landing in four single-target fights (1a77 77.80 s, a Heat
  burst, no effect of its own: undecided; `zmdlogs totals 1a77 --whiffs`), f574's two combo mismatches (several
  targets, the f574 section). Resources over her five fights (`zmdlogs resources … --kept-from 2737b5a`): no TOPUP
  cast, no short ultimate (her least ratio 1.02 over 4 later presses). The one open part is 8056's first ultimate's
  second and third flares (Positive Feedback layers the log lacks, 25.0–30.2 s ×0.862): not the full SP, which test 112
  ruled out (2026-12-21); its cause is open ("Akekuri: her SP grants" below).

## Gilberta and Camille, round 63: the widest bias spreads (2026-12-08)

Base 2737b5a; Gilberta's 22 development fights (spread 3.48 at the base), Camille's 14 (3.58). The commands:
`scripts/probes/bias/operator-bias.ts --fights --operator Gilberta --operator Camille`,
`scripts/probes/kits/mismatch-causes.ts Gilberta Camille`, `scripts/probes/statuses/vulnerable-reads.ts`, `zmdlogs
clock --kit-buff chr_0013_aglina:arts_susceptibility` and `chr_0033_camille:vesperwings` over their fights, `zmdlogs
totals <her 14> --operator Camille --by event`, `totals 6339|7b54 --whiffs`.

**Fixed: Camille's combo read her Bloodfount layers short where her heal replaced them at the cap** —
docs/journal/2026-12-08-11-round-63-agent-c-gilberta-and-camille-the-widest-bias.md. Her combo's pooled bias
−1.16% → −0.06% (mean −0.74 → −0.01%), her median −0.28 → +0.01%, sd 3.58 → 3.45: a log-check reading (enginecheck.ts
replacedAtTheHit), the kit's own count was right (`hits --layers chr_0033_camille:bloodfount --by-cast`: kit 5).

**Gilberta: scatter by fight, no kind off one way; her statuses read right.** Pooled by kind within ±0.8% but the
trigger kind (23 hits, −2.41%: 9847's two airborne/physuit hits), medians +0.00% in every kind. The fights beyond ±2%
are single hits: 40d9 12.95 s ultimate ×1.200
and 4e5e 63.11 s ultimate ×1/1.0833 (both Link: fixed, docs/journal/2026-12-24-14-round-121-a-link-pressed-for-on-its-hit-s-own-frame-the.md:
Camille's stack came at the placed cast's frame, not at her combo's logged hit; of the 75 casts whose stacks the damage
tells, two are left: 9238 16.88 s, the stack gone to an Endministrator ultimate inferred from a Shatter at 13.63 s, and
de6a 106.74 s, one stack more in the log, probably of a Lifeng combo that hit nothing), 9847 80.98 s (Liino's Medicant listing, +9 layers: mismatch-causes' "listing layers", round 49's
class), 25db 46.81 s combo (Stagger ending within 500 ms), 9a80 31.60 / 32.51 s (Arcane's Will burst at the
boundary, a teammate's), 00ae 60.10 s ultimate (Perlica's wpn_funnel_0005 ATK starting at the hit's ms). Her
Susceptibility as her teammates read it: **values** 34 of 35 fields agree with the replay's Vulnerable count
(vulnerable-reads; the one is 9847 126.09 s, the open item of "Gilberta's Susceptibility" below); **durations** 26
bracketed windows, the last listed hit less the replay's own expiry median 0.00 s (quartiles −0.26 / +0.21 s, max
+1.29 s 9847 126.10 s, the same open item). **Still possible:** 6a02 37.67 s, the replay's own clock holds the field
8.1 s (its end 51.13 s) where the log's ends 47.41–47.54 s (3.0 s of world time shorter; Gilberta's hits at
49.3–51.3 s ×0.74 read it off): one window, Arcane's imprisonment inside it; her Delivery Guaranteed (wpn_funnel_0011)
ends −0.12 to +0.34 s from the replay's own expiry in 4360's four bracketed instances, −0.71 and −0.79 s in 4e5e's
two (4e5e 23.69 s: Camille's attack 3 reads it off on its non-crit hit and on at its crit of the same ms).

**Camille's one-sided landings (her 1.6%): the several-target fights'.** Over her 12 single-target fights her
one-sided rows sum to +0.17 / −0.12% of her logged total (`totals … --by event`: one replay-only explosion, one
log-only delay_damage). The rest are 6339 29.73 s and 7b54 33.90 s, a Vesperwings explosion the log lacks (+0.50 and
+0.42% of the fight, "[no cast]: undecided", no own effect): in 6339 her combo's hit 3 killed the slug at 29.26 s, so
the explosion's buff sat on a dead target; in 7b54 target 9 died at 32.93 s and the Vesperwings didn't move
(`vesperwings_move` not run), so her 33.46 s combo hit a target without them. **Still possible:** the replay's
explosion condition reading the enemy state of the dead target (the trigger fires at frame 47, the death the same
frame); a simulation's one enemy never dies, so no team number moves.

**Camille's remaining spread is 40d9 and two stage factor ends.** 40d9 12.95 s: the explosion (+89%) reads without
Gilberta's Susceptibility and Si's Amp, both from ultimates at that ms (the order inside one ms, round 35: no static
order). f4d7 6.84 s (logged ×5.0 the replay's): the fixture's ×0.2 stage factor still on at the explosion 0.41 s after
the combo hit it covers; db87 54.75 s ×1.52, one hit. Her basic kind (+0.31% mean): f00d 106.78–109.14 s her hits
read the Vesperwings off where the check's hidden holds keep them 2.4 s past the log's end (own clock 107.20 s, the
log's ≤ 106.78 s); f879 34.67 s the check's end 114.83 s against the log's ≤ 111.97 s. **Still possible:** the hidden
holds holding an enemy-side debuff (the Vesperwings' entity) more than the game: two bracketed natural ends, own
clock −0.4 and +2.0 s (no simulation bias), the check's +2.4 and +2.9 s; the f4d7 stage factor's end at the combo's
last hit rather than its span.

**Gilberta's battle skill against an enemy that moves (the owner, 2026-12-19).** The owner finds it unreliable:
an enemy its gravity pull doesn't control often walks out of the field before the explosion (frame 108, 3.6 s)
applies its Nature infliction. The logs can't decide it: over the 97 development fights (`zmdlogs totals --all
--operator Gilberta --by event`, base d7384bdd) her battle skill's hits (key chr_0013_aglina_normal_skill) are 60
matched, none replay-only and none log-only, but only 6 of her 22 fights press it at all (about 12 casts), against
bosses that mostly stand their ground. A simulation (one enemy, no movement) lands every explosion, so a team with
Gilberta reads high against a mobile, control-immune enemy. **Still possible:** a kit assumption for the explosion's
reach (lands / misses, a share), as mimino-zone-reach is for Mimino's zones, once logs against such enemies exist;
the owner anchors delayed skills on Si's inksoul against such enemies (a positioning benefit no simulation counts).

## Laevatain and Wulfgard, round 63: the Ink Melt team's kits (2026-12-08)

Base 2737b5a; Laevatain's 18 development fights (2476 hits), Wulfgard's 10 (1244). The commands: `node
scripts/probes/bias/operator-bias.ts --fights --operator Laevatain`, `node scripts/probes/kits/mismatch-causes.ts
Laevatain` (and Wulfgard), `zmdlogs totals --all --by event` and `--json` (the one-sided rows by key), `zmdlogs stack
chr_0016_laevat:melting_flame --all`, `zmdlogs kit-lanes --kit-buff chr_0016_laevat:scorching_heart --all` (and
`wpn_sword_0006.valid`), `zmdlogs decisions|resources --all --operator Wulfgard`, `zmdlogs hits <fixture> --from s --to
s --json` per hit. **No kit change: every class below is a log-only reconstruction, one fight's, or already an open
item.**

**Laevatain's bias by kind is scatter by fight.** Mean +0.20%, median +0.12%, sd 1.68; by kind basic +0.34% (median
+0.27%), battle +0.43% (−0.00%), combo +0.08% (+0.00%), status +14.63% (+0.18%: 7b54's one 37.75 s tick ×3.26, several
targets). No kind is off one way across fights. The six beyond ±2%, each its own cause:

- db87 −2.89%: the 55.31 s battle skill in Twilight ×1.435 ("db87: ×1.3 on Laevatain's hits under her sword buff").
- 1a77 −2.70%: her 82.94, 84.17 and 86.00 s hits ÷1.2, Scorching Heart missing from the 82.04 s restart. The 60.47 s
  empowered battle skill's use-up never ran in the replay (its 30 → 80 jump dropped for a logged fragment tick at
  frame 33, and the extra hit that consumes found no enemy: Time gates' item at 1a77's Si 72.50 s, held back in
  [docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff](tried/2026-12-06-launched-landing-no-jumpdrop.diff) and
  [docs/tried/2026-12-06-tail-whiff-cast-bound.diff](tried/2026-12-06-tail-whiff-cast-bound.diff)). Log-only: a
  simulation's extra hit always lands.
- c779 −2.58%: one hit, the 66.31 s combo hit (×1.2 the replay's) that brings Melting Flame to 4. It reads with the
  Scorching Heart that hit starts (the counterfactual "scorching_heart boundary on" fits exactly); f978 9.43 s and
  79cc 9.76 s, combo hits that also bring 4 and list the new run, read without it. A same-frame order between the
  stack gain (combo_skill_hit_self) and the damage (combo_skill_hit, both frame 41 of the combo's buff), one fight of
  three: not modelled.
- 8555 +2.05%: three hits. 47.73 s extra hit ÷1.3 (the replay Staggered, the log not; Arcane's combo end in the same
  ms ×1.3 the other way: a Stagger edge in one ms); 104.01 s ult_attack3 (Si's ultimate_amp at its edge); 34.51 s
  ult_attack4 ×0.584 (Forgeborn's edge at its start: the log's `since` is the ultimate's stop end, +2.02 s, in most
  fights, its ends agree with the replay's). Boundaries, log-only.
- 6339 +2.20%, 7b54 +3.44%: several targets (the slugs: "Hard 33's Woodcraft Slugs").

**Laevatain's matched error (0.8% mismatches)** is 7b54's (14 of 19, several targets) and db87's 55.31 s. **Her
one-sided landings** outside the several-target fights: +0.13% replay-only Combustion ticks (8; the ticks' hold
offsets: "Trigger-made landings off their logged hits by a shared offset"), +0.10% battle-skill dots (22 in 5 fights),
+0.05% attack-4 projectiles (8 in 7 fights), −0.07% log-only ticks (5). The dots and projectiles are "cast gap"
landings with no own effect (verdict undecided): f879 87.13 s's empowered cast has 7 replay-only dots while her
93.97 s one there lands every dot the replay makes (the empowered path keeps its fragment's ticks, so no mechanism
removes them: a whiff by position), 8056 74.67, 8555 47.47, f00d 24.03, 458b 134.13 s a few ticks each at a cast's
end. **Ruled out:** a kind or skill off the same way across fights; the empowered path dropping the fragment's dots.

**Still possible (Laevatain):**

1. **A capped Melting Flame gain from her combo restarting Scorching Heart.** In-game test 22 (decided by the logs)
   covers the battle skill's explosion gain at 4: no restart. The combo hit at 4 (both inside Twilight, both
   `combo_skill_hit` logged): c83c 70.06 s restarts it (the log's run since 70.06 s, the replay's 51.90 s run kept),
   458b 162.24 s doesn't (since 150.25 s stays to 174.21 s); 1a77 82.04 s restarts it, but the replay's 4 there is
   the lost use-up above. No consumer of Melting Flame in c83c's log between (one cast, the combo). The damage
   moved: c83c's 80.50–81.23 s, none counted. In-game test [130](in-game-tests.md#test-130) (ready, lower priority).
2. **The combo hit's order against its own gain** (c779 above): one of three fights.
3. **db87's ×1.435** (its own entry).

**Wulfgard's one-sided landings are Combustion ticks and bursts displaced in time.** Over the 94 single-target fights:
replay-only ticks +0.82% (9), bursts +0.40% (2), basic projectiles +0.05% (3); log-only ticks −0.51% (7), a burst
−0.23% (1). They come in pairs of like size a few seconds apart: c703 68.90 against 70.63 s, c779 64.70 against
65.72 s (the burst), a7a7 37.43 against 40.87 s; the net per fight is within ±0.4% (1a77 +0.35%, c779 +0.41%). The
enemy's clock (its status ticks) held by stops the replay places elsewhere ("The enemy's clock"): log-only.
**Scorching Fangs at c703's last ticks:** six Combustion ticks ×0.669, read without Scorching Fangs and
suit_fire_natr01.heat; `replay --trace-buff chr_0006_wolfgd:scorching_fangs` shows the buff's expiry moved 61.30 →
61.57 s by hidden holds while the 61.33 s tick isn't held (the holds move the hitter's buff clocks, not the enemy's
ticks). In a simulation the 10 s run ends before that tick either way: log-only (Tower 24). **Mismatches (2.5%):**
8056's ×0.86 run at 19.8–23.4 s (attack projectiles and a tick: Akekuri's squad_atk, mismatch-causes' teammate),
c703's two ×0.200 ticks (Tower 24), the rest teammates' (Karin's weapon, Liino's lance, Si's Amp). **His gain**
(least bar/cost 1.18 over six later presses; 1a77 77.80 s with 66.8 energy lost to a full bar) and **his P5 combos
inside his own ultimate** (1a77 13.57 and 81.63 s, 8056 8.40 and 114.77 s: COOLDOWN records, each 26–41 frames
before AllowNextSkill's frame 75; 8056 49.58 s's ultimate has the same ComboCacheAction and no second combo, a
player's choice) are unchanged ("Casts made before their cooldown", "Wulfgard's gain up to 18% high"). Ink Melt's
Wulfgard is P0: neither reaches the example team. **Ruled out:** Scorching Fangs' 10 s and its beforeDamage start
(every other tick under it reads plain); a tick count or burst count off one way.

## Arcane, round 61: her one-sided landings by kind, her bias spread (2026-12-08)

Base 9ddd7e3; her 71 development fights, 10746 hits, 47.96 M logged. The commands: `zmdlogs totals --all --operator
Arcane --json` (her one-sided rows, classed by key), `zmdlogs followups --all --operator Arcane` (each trigger's
landings against its event and the logged hit), `scripts/probes/bias/operator-bias.ts --fights --operator Arcane`,
`scripts/probes/kits/mismatch-causes.ts Arcane`, `zmdlogs resources|decisions|gates --all --operator Arcane
--kept-from 9ddd7e3`.

**Fixed: ultimate 2's INT Amp outlived her next combo** (c77c 72.64 and 130.44 s, ×0.856) —
docs/journal/2026-12-08-02-round-61-agent-b-arcane-s-one-sided-landings-by-class-her.md. A combo ends it as a basic attack does; a battle skill right after doesn't.

**Her one-sided landings by class** (replay-only / log-only summed over the 71 fights, % of her logged total): bursts
+0.91 / −0.98% (8 / 6 rows), INT lasers +0.44 / −0.92% (4 / 4), Cluster Strike lasers +0.49 / −0.58% (62 / 69),
explosions +0.46 / −0.48% (22 / 20), basic attacks +0.02 / −0.03%. Every class nets out within 0.1% of her total
but the INT lasers (−0.48%: 00ae 68.82 s and a7a7 50.01 s, the final laser held by a stop the replay places after
it, round 49's item). Per class, the mechanism a simulation reads against the reconstruction:

- **Cluster Strike lasers: the count and the pace are right; the misses are holds and the fight's end.** 349
  cluster_strike landings, 283 paired (median Δ +0.01 s, |Δ| 0.06 s); 97 finisher landings, 82 paired (Δ +0.01 s).
  Per fight the replay-only and log-only lasers pair in number (2ffa, 4d60, 543f, 7910, 79cc, 8915, 9090, 9c0b, c28e,
  c7dd, cb92, f978: a shifted series, the log's 1–9 s later behind a stop the placement puts after the replay's
  lasers). The replay's strikes the log lacks altogether: bb80 29.13, d469 30.38, e30b 46.21 s, each a Final Strike
  (Typhoeus's floating attack 5) 0.4–0.7 s before the fight's last logged hit, the kill (the lasers after it are
  left out already; bb80's first at 29.70 s, 0.06%, counted), and c77c 116.20 s (round 49: a replay-only floating
  attack 5). A finisher strike's later lasers held after a logged first one (c7dd 40.27, 2ffa 48.40, cb92 50.97,
  5082 50.73 s): the same holds. **Ruled out:** an extra or missing strike outside the fight's end (every replay-only
  finisher laser belongs to a strike the log shows lasers of), the laser frames 12/16/20/24 (the 2026-11-28 fit
  stands).
  **Not modelled, no log case:** the finisher path shares the Final Strike path's 0.4 s marker and, by
  is_power_attacked, gives one strike per Stagger break (the kit's cluster_strike_finisher note).
- **Explosions: holds.** 169 explosion landings, 148 paired (Δ −0.01 s). The others: the replay's boom 0.7–0.9 s
  before the log's (2ffa 14.63, 4a64 13.30, 5082 17.77, 9555 38.93, ad7f 10.77, c28e 10.67, 9090 96.0 s: round
  49's team-wide gap), and 3–9 s before it behind a teammate's ultimate stop the placement starts after the boom
  (cb92 54.57 s against 59.43 s, the boom one frame before Last Rite's stop at 54.60 s; c28e 52.70 s, 94e2 39.70 s).
  6271 67.47, 74.86 and 101.91 s: logged explosions with no Imprisonment tick in the replay (touches at 52.34,
  63.88, 88.80 s with no explosion of their own in either). **Still possible:** Imprisonment's slow-down of the
  enemy's clock (not modelled, test 37) behind 6271's long seals; a new touch ending the running seal (74.86 s,
  0.34 s after the 74.52 s touch: the end cast by abilityEvent 1403/1601).
- **Bursts: round 31's items** (2495 Tower 24; 9a80, c28e 119.27 s, d469 23 s: a second burst from the ultimate's
  or the touch's WILL infliction, test 33's `window-reaction` territory; 7b54 and cb92 twins).
- **INT lasers:** the held final lasers above; 7 of 150 int_lasers landings replay-only.

**Her bias spread** (mean −0.36%, median −0.00%, sd 2.57, 7 of 71 beyond ±2% at the base): scatter by fight, no kind
off one way. Pooled by kind all within ±0.9%, and the basic kind's −0.87% is 2495's (−17.45% on 126 hits, Tower 24's
×1.325 stretch); medians +0.00% in every kind. The fights beyond ±2%: 2495 (stage), 1cd1 37.97 s (Liino's listing
layers: mismatch-causes), bb80 (wpn_funnel_0016 will_burst at the boundary, round 55), 92b4 (Liino's listing), 2ca3
(one burst cluster, the pause fixture), 1d91 (Liino's Medicant layers and Ardelia's replay-only Susceptibility: 60 of
its 63 mismatches) and c77c (+2.44%, the Amp fixed above). mismatch-causes: 227 mismatches, 181 "none", each "none"
run one fight's (1d91, 2495 and 2ffa ×0.200, 8bca attack 1 ×1.430 six hits).

**Her resources and gates read right:** 53 later ultimates, 1 short by 1 energy (9090, a misplaced cast), least
bar/cost 0.99, median 1.62; one TOPUP (9c6e, 35 SP); 6 COOLDOWN lines, 4 Tower 25's rate, 1 Zhuang Fangyi's
Empyrean rate.

**Three combos placed about 11 frames late** (round 134's code review): e82d 3.90 s, af7b 66.58 s, db87 11.29 s, each
cut by her ultimate before its touch lands (logged as the ultimate's stop ends). Nothing else of theirs is logged, so
the placement takes the log's cast event as the start; but the Susceptibility their frame 11 gives is listed within
0.1 s of that event (3.983, 66.575, 11.400 s), and in her other combos the event comes 0.27 to 0.30 s after the start.
**Still possible:** her combo's event is always that late (another check of a press by it), or only where it is cut;
the way out is a start from the first buff a cast lists of its own.

**Still possible (gates):** her INT battle skill pressed during ultimate 2 before its window: c77c 70.37 and 127.67 s,
a7a7 55.67 s, slack −0.70 to −1.27 s against the window at frame 60 (AllowNextSkillAction 60–91, the
ChannelingCastingAction cantCastSkill to 63); the battle skill's hit lands within 0.13 s of ultimate 2's own (frame
58) in all three, where a press at frame 60 would land it 0.73 s after. The ComboCacheAction 0–91 caches a press
(it names Gilberta's skills, a copy) but releases it no sooner than the window. Candidates: ultimate 2's hit later
than its frame 58 (its placement from that hit would then start the cast late), or a release inside the stop. INT
only (the owner's teams play WILL); 3 cases. Also c77c 78.04 s: the final INT laser ×1.62 the replay's, one hit.

## Liino: her one-sided landings and her Medicant layers (round 61, 2026-12-08)

Her row at 9ddd7e3: 31 fights, |damage error| 8.1%, own matched 0.8%, own one-sided 14.4% (8bca 3.8 points), bias
−0.0%. **Her Medicant layers: fixed in round 61** ([journal](journal/2026-12-08-03-round-61-a-liino-s-soundwave-reach-and-her-medicant-layers.md)): each Vocalist tick
and Cosmovoice beat is a soundwave that heals whom it reaches, kit assumption liino-soundwave-reach; the log check
takes each tick's outcome from the listing (choices.ts reachChoices).

- **The layers.** Not an export gap: on the 10,573 clean teammate hits of the 21 fights that list Medicant
  (scripts/probes/liino/medicant-layers.ts `--rows`, then listed against implied), the listing's count is the
  damage's on 10,474, short 41 times (9847 3: round 49's 63.04–64.78 s "one layer short" is three hits), over 58. The
  kit was wrong: every tick healed every teammate, so the replay had 3.76 layers on the others' hits in Vocalist
  where the damage has 2.25 (controlled 3.74 against 3.53). The log's sinces (scripts/probes/liino/soundwave-reach.ts):
  the controlled operator gains at 312 of 429 ticks (0.73), the others at 325 of 845 (0.38), every fight but aff7
  the controlled more; Cosmovoice: 7.9 sinces in 18 s controlled, 5.5 otherwise, of the 12 heals. The `logged`
  reading's rolls alone (296e313, no log decision, the probe's tables): Vocalist controlled 3.53 against the damage's
  3.53, the others 2.07 against 2.23; Cosmovoice controlled 3.88 against 3.82, the others 3.69 against 3.30 (the
  beats reach the others less often than the ticks' 0.39). **Ruled out:** the
  listing short (above); a 0.1 s per-subject cooldown or the 4-layer cap as the cause (the misses are whole ticks,
  53 of 439 ticks reaching nobody who would show it). **Still possible:** the reach's real rule is positional (the
  soundwave's path from Liino, who follows the controlled operator): the shares by teammate class (behind Perlica
  0.64, others lower) and by Liino's own position are no log input; one roll per tick ties the others together
  (the simulation's Arcane and Perlica gain at the same ticks), where the log has them apart at some ticks; the beats'
  shares are taken as the ticks' (their own 7.9 / 5.5 sinces would read about 0.6 / 0.35 per beat). A simulation's
  layers are a mean, so a team comparison reads the shares, not the positions.
- **Her one-sided landings** (at 9ddd7e3, her rows of `zmdlogs totals --all`, % of each fight's logged total summed
  over her fights): Cosmovoice beats no cast 4.28 (37 beats, 14 fights), volleys no cast 1.58 (80, 14), volley twins
  ±0.96 (39 pairs, 13), beat twins ±0.79 (7), a beat no landing −0.80 (7, 5 fights), battle-skill projectiles of an
  unlogged cast 0.74 + 0.15 (the opening, 4 fights), first beats no cast 0.53, volleys no landing −0.44 (23, 7),
  finale cast tails 0.38 (3). 8bca's 3.8 points are four replay-only beats at 71–78 s and one log-only twin at 80 s.
  - Beats no cast and twins: the beat's reach (follower-reach, scripts/probes/liino/reach.ts: behind Typhoeus 22 of
    43) is a mechanism a simulation reads and has; which beat missed is position, log-only.
  - Volleys: a 10.5 s tick on its own clock (`ticksShownByHits`), each volley needing a marked enemy within 20 m;
    the replay-only ones sit after the log's last volley of a stance or where the enemy was away. **Ruled out:** the
    pace (the logged volleys 10.0–11.7 s apart with her own stops left in, no time stop between). **Still
    possible:** the mark's reach (the 20 m check, positions), an unlogged stance end.
  - The opening's projectiles before the first logged hit and the finale's tails: log-only placement (an unlogged
    press, a cut). No kit value in either.

- **What shows which stance she is in** (round 118). Her battle-skill button doesn't: both the battle skill
  (buff_chr_0035_liino_normalskill_music_cd_uishow) and the ultimate (frame 77) swap in the one skill
  chr_0035_liino_normal_skill_end, with the one icon icon_skill_liino_02 (SkillPatchTable; the plain battle skill's is
  _01), and her skills' texts say of both stances "her battle skill is replaced with End Stance". The kit's cue for
  Cosmovoice had named the button; it names the 15 s after her ultimate now. The simulated player tells the two apart
  as if by a look. **Still possible:** the song's own effect on screen (buff_chr_0035_liino_ultskill_music_vfx) as the
  sign; no data say how plain it is.

## Missed hits: which whiffs the totals leave out (round 49, 2026-12-05)

The owner (2026-12-05): "do we still count missed hits as errors? I think that's one aspect that we should probably
not count as that. Unless there's a serious chance it hides real errors." A logged hit's verdict never counted a
replay-only landing; the fight totals did. Replay assumption totals-whiffs `left-out` (onesided.ts whiffsLeftOut)
leaves a whiff's damage out (TotalsComparison.leftOut `whiff`, its effects kept in the replay). Every development whiff
row at 742795d (`zmdlogs totals --all --json`, `own.verdict` whiff: 63 rows in 30 fights, development and earlier
pending; the several-targets fights have none), by class:

- **Export gaps, not whiffs (18 rows):** Yvonne's ult_layers (abfd 12 shots of her ultimate's enhanced attacks, 5082
  3), Purrchena's ult_spell_vulnerable (04d4 47.77 s, 2 rows) and Mi Fu's normalskill_3 (d572 125.63 s): no fight of
  theirs lists that buff on any hit, and abfd's odd shots beside the "whiffing" even ones landed. A buff the fight never
  lists is now untestable (ownEffects buffInListing; the round-33 lesson), so these are undecided and counted.
- **Twins, a placement error (12 rows):** Li Zhiyan's combo boom `twin like` in 2ffa, 4a64, 5082, 9090, 9555, ad7f,
  c28e, c77c, cb92, d7fb (0.2–1 s off its logged boom, its Stagger dealt by that logged hit). Counted. (Pogranichnik's
  Decisive Assaults in a9d7 and c4f3: fixed in round 121.)
- **A trigger's, possibly firing too often (10 rows):** Li Zhiyan's booms with no cast (c77c 95.47, d7fb 19.33, f4d7
  88.33 s), Purrchena's ultimate gifts (04d4 520.93 s ×3, 99fb 45.87 s), the physical gear proc (d4fb 3.37, 19.47 s),
  Si's mark burst (cb92 98.13 s, 3.75%; its Stagger's amount unresolved, now untestable anyway). Counted.
- **A press the log confirms nowhere (2 rows):** 2ffa 13.70 and 36.87 s, the Endministrator's ultimate placed from
  buff_common_originum_frozen, none of its landings logged (`cast unlogged`). Counted.
- **A miscount or a late hit the match hides (6 rows):** 9d9b 53.40 s, Zhuang Fangyi's 9-Sunderblade final (88,932):
  the logged final (85,488) is matched "assumed" to an 8th strike (14,248), so the replay's cast has one Sunderblade
  more than the game's; c4f3 109.33 s, Pogranichnik's second battle-skill hit (30,300) against the one logged hit
  (29,561, matched to the first at 23,848); 0c14 66.37 s, Rossi's battle-skill lift (9,614) 0.1 s after the logged
  11,470 hit (matched as a fallback at 8,516) and its logged Lift; c627 54.97–55.10 s, three Tangtang shots beside a
  logged shot matched "assumed" 8.8% off (the replay-only shot within 2.4%: a plausible miss kept by the rule's
  margin). Counted: a logged hit of the operator fits the row better than its own match.
- **A roll the log doesn't decide (1 row):** ad7f 13.73 s, Alesh's Rare Fin slam beside the logged plain hook and slam
  (the replay ran both paths on its rare_fin draw at 12.47 s, ROLL). Counted.
- **Plausible misses, left out (14 rows):** Tangtang's battle-skill shots (2495 1.43–1.50, 6271 83.37–83.60, 7910
  26.63, c627 4.70–4.83, c703 12.07–12.20 s; 13 rows): a channel whose five shots land on an enemy in reach late, its
  logged casts 1 to 5 shots (59 casts: 14 of 1, 13 of 2, 6 of 3, 7 of 4, 19 of 5), so the count is the enemy's place,
  not the kit's; abfd 72.10 s Yvonne's combo explosion (one tick of the combo logged at 68.61 s, none after).

**Ruled out:** a whiff exemption over every whiff row (above: of the 45 whiffs after the export fix, 31 are a
placement, a trigger, an unlogged press, a miscount or a roll); a per-fight list (the owner: a rule, never a fight).
**Still possible:** the Tangtang shots' first frames (the replay lands the first shots at frames 27–32 of the channel,
the game when the enemy comes in reach: a range the kit doesn't model); the 2ffa ultimates' placement from
buff_common_originum_frozen (the round-48 short-ultimate line); Li Zhiyan's booms 0.2–1 s off in ten fights (the combo
boom trigger's timing); 9d9b's 9th Sunderblade (Zhuang Fangyi's strike_n stack one high at 53.14 s); 0c14's lift
0.1 s late. The undecided rows (no testable effect of their own: 0.77% development, 2.83% hold-outs at the base) stay
counted: the replay can't tell a whiff from a hit put at the wrong time or one too many (Liino's beats, round 38).

## Operator bias: the signed error of each operator's matched landings (round 43, 2026-12-04)

Base 7a4a1cb. The measure: per operator and fight, its matched landings' counted ÷ logged − 1 (packages/logs
bias.ts `operatorBias`; a crit the log doesn't give, a capped kill and a several-targets twin left out, counted per
operator), the snapshot's describing key `bias operator <id>`, docs/accuracy.md's By operator columns (mean, median,
spread, beyond ±2%), measure's "Operator bias" lines (hold-outs: one aggregate) and the per-kind probe
`node scripts/probes/bias/operator-bias.ts --fights` (ranked by |mean| × the operator's mean share of its fights).
At the base: development 260 operator-fights, mean −0.16%, mean |bias| 1.01%, 34 beyond ±2%; **the hold-outs 116
operator-fights, mean +1.60%, mean |bias| 2.58%, 21 beyond ±2%** (measure of 8dde3f2, which moved no log).
Journal: docs/journal/2026-12-04-13-round-43-operator-bias-the-signed-bias-measure-and-what-it.md.
Round 45 (base 19e74c0, docs/journal/2026-12-04-17-round-45-operator-bias-the-twin-mark-04d4-s-promotions-the.md): operatorBias leaves out the totals' own twin mark (TotalPart.twin) in place
of a landing key on several targets, which saw none of the real twins (every part of a landing counted again carries
the landing's own target) and left out distinct landings sharing a key (9c6e 51.23 s, Arcane's attack4 projectiles on
targets 3 and 4); the several-targets group's mean −0.51 → −0.95%, mean |bias| 1.88 → 1.49%, beyond ±2% 10 → 8.
Round 49 (base 742795d, docs/journal/2026-12-05-10-round-49-statuses-and-stacks-the-vulnerable-count-right-last.md):
the hold-outs' aggregate stays **+1.17% (mean |bias| 2.06%, 21 of 116 beyond ±2%)** against development's +0.01%
(0.92%, 29 of 260). Neither the kept change (Last Rite's combo energy after the frame's hits) nor the two held-back
fixes, adopted since (Rossi's perfect path before the ring: development +0.01 → +0.00%; a finisher as control
evidence) moved the hold-outs' bias. `burst-stops` `ultimates` moved it the wrong way (+1.17 → +1.20%). What the gap is made of stays
unread: it is one aggregate by rule, and no development kind of the round explains a one-way +1%.

- **Fixed: Arcane's burst-made weapon debuffs missed the bursting hit** (her status kind −2.19%, pooled −2.09%; her
  battle kind pooled −2.16%) — the journal entry: wpn_funnel_0008's (Detonation Unit), wpn_funnel_0016's WILL
  burst and wpn_funnel_0020's triggers on abilityEvent 127 act before the burst's damage (`beforeDamage`, as
  wpn_funnel_0019's already did). Arcane's mean bias −1.20 → −0.4% (median −0.4 → +0.0%, beyond ±2% 15 → 6 of 71 fights). **Still possible:** the other burst
  buff triggers without `beforeDamage` acting before the damage too: wpn_lance_0017's and wpn_lance_0018's team
  elemental DMG (Kay's, nine development logs; 6271's bursts read plain with the buff already up, none decides it;
  the operator kits' burst triggers open combo windows or give resources, no buff); wpn_funnel_0014's (no log has it: tried:
  docs/tried/2026-12-04-funnel-0014-combo-burst-before-damage.diff); 85b2 7.64 s, her first burst there, reads plain
  without the debuff (Last Rite's Perfusion and the Endministrator's crystals engine-only at it): the one counter-case;
  7b54 (several targets) further with 0016's (damage 4.9 → 6.8%). Her 2495 ×1.325 stretch (−19.1%) stays round 31's
  item 3 and Tower 24's.
- **Fixed (round 55): Arcane's battle-skill hit that makes the second Nature stack missed Tide Surge's Arts DMG**
  (suit_burst01, abilityEvent 102: `beforeDamage`, as Pulser Labs', Hot Work's and Perlica's P3). Her bias spread
  (`node scripts/probes/bias/operator-bias.ts --fights --operator Arcane` at 9f17737: 71 fights, mean −0.41%, median
  −0.02%, sd 2.56, 6 beyond ±2%) is scatter but for one kind: outside 2495 (Tower 24, all kinds −17…−22%: the
  stage item) her kinds pool within ±0.5% except the battle skill, −1.37%, from nine `assumed` hits in 00ae (7.42,
  45.78, 79.05 s), c77c (9.78, 30.64, 49.94, 103.00 s) and af7c (4.28, 27.30 s), each logged ×1.13–1.17 of the replay,
  which applied Tide Surge's buff at the hit after its damage. All nine plain with it. Left: bb80 18.23 s
  (wpn_funnel_0016.will_burst at the boundary), 1cd1 34.06 s (wpn_funnel_0008.arts_taken), 92b4 3.19 s (Liino's
  listing), 1d91 (+4.1%: Liino's Medicant layers, "1d91 (the coordinator's lead)"), 2ca3 +3.8% (one burst cluster,
  the pause fixture). `node scripts/probes/kits/mismatch-causes.ts Arcane`: 227 mismatches, 1d91 63 and 2495 36 of
  them; the "none" rows are runs of one fight each (1d91's strings, 2495's ×0.2 guard), no event off at one ratio in
  several fights. Typhoeus (25 fights, median −0.04%, sd 1.17) and Kay (14, median −0.30%, sd 1.24): scatter (dbae's
  Power Shot ×0.71 one fight, e2db several targets, 2ca3 the pause fixture; Kay's a1aa combo `assumed` and e2db's
  burst), their mismatches Liino's Medicant listing layers and teammates' buffs.
- **Avywenna (−1.51%, two fights): 9847's combo lances read Gilberta's Arts Susceptibility at 0.36, the replay's
  0.30** (round 45). `zmdlogs groups --operator Avywenna --runs`: her two largest runs are 9847's combo
  lance_back at 135.25–136.10 s (13 hits, ×1.043, 40% of her error) and 63.04–64.78 s (11, ×1.033, 32%); at 135.25 s
  `zmdlogs hits --json` lists chr_0013_aglina:arts_susceptibility as "other values", the log's 0.36 against the
  kit's 0.30 beside her own Tactful Approach's 0.10: (1 + 0.36 + 0.10) ÷ (1 + 0.30 + 0.10) = ×1.043, the run's
  ratio. The kit's rate is 0.30 × (1 + 0.1 n) at P0, n the enemy's Vulnerable stacks on entering the field: 0.36
  is two stacks the replay hasn't there (`zmdlogs statuses 9847 --inflictions`: its first Vulnerable at 80.97 s,
  after the 60.77 s field). Her suit_attri01.smash and wpn_lance_0011.combo show as replay-only on the same hits
  but read with the log's value. **Ruled out:** a kit value of hers (4360 +0.06%, same kit; the ratio is
  Gilberta's buff's). **Round 47: Gilberta's field rate is right where the replay's Vulnerable count is.** Every
  field of her 22 development fights, the log's listed buff_common_affixes_vulnerable_spell value against the
  replay's arts_susceptibility on the same hits (a scratch census of 35 fields): 33 agree, so the rate is read at
  the entry, from the stacks there (not later), in 0.30–0.54 alike. The two that don't: **9847 126.09 s** (log 0.36,
  replay 0.30: the "Gilberta's Susceptibility" section's open item, the stacks from 101.43 s outliving 20 s by
  0.73 s of world time no hold the replay places explains) and **4a64 65.55 s** (log 0.39, replay 0.42: the replay
  one stack over: Gilberta 54.93 +1, Rossi's combo-3 perfect hit 57.57 +2 (it consumes Arcane's Nature infliction),
  Rossi 59.70 +1; the same sequence at 6.40 / 9.90 / 17.70 s gives the 26.89 s field 0.42 as logged). The log
  lists no Vulnerable lane (buff_physical_no_guard is on no hit of any fixture), so the field's rate is the only
  count. **9847's 60.77 s field reads 0.30 in both** (the log's listing at 64.76 s); the 63.04–64.78 s run's ×1.033
  is not Gilberta's: its hits differ from the log only by Avywenna's suit_attri01.smash (2 layers, 0.30 each,
  replay-only, needed: without it ×0.83). **Round 49: 63.04–64.78 s is Liino's Medicant listing one layer short**
  (the 2026-11-27 Liino round's finding: listed 2 and 3 where the damage has 3 and 4; every hit needs +0.063 ATK%,
  one layer, `scripts/probes/kits/mismatch-causes.ts`: "listing layers +1"), a log-only input, not smash and not her
  kit ("Mismatched kits" below). Round 61: the listing is the damage's count on 10,474 of 10,573 clean teammate hits
  (9847 short on 3 of 318; "Liino: her one-sided landings and her Medicant layers" above): a local gap, no rule.
  **Round 49: the replay's Vulnerable count is the game's wherever a log reads it, but for one placement and one
  expiry** (`node scripts/probes/statuses/vulnerable-reads.ts`: 35 fields over 21 development fights, 33 agree; every
  Crush and Breach level of `zmdlogs hits --all --kind crush|breach` agrees, its 11 non-plain ones off by a non-level
  factor (c703 50.25 s's Stagger, 85b2's ×1.060); every Rossi battle skill whose wolves the Vulnerable ≥ 1 jump decides
  lands them). So no stack cap, refresh or consumption-order rule is missing. **Fixed: 4a64 65.55 s, Rossi's
  sequence 2 placed perfect before the ring** (logcasts.ts skipNeeds; the journal entry
  docs/journal/2026-12-05-12-round-49-held-back-fixes-a-finisher-as-control-evidence.md). **Ruled out** (the census): a Lift on a Lifted enemy
  adding no stack (4e5e 55.40 s and b657 23.43 s add one, the fields agree), a non-forced Lift's own rule, the
  4-stack cap, Crush or Breach levels, and for 4a64 a perfect hit without its extra stack (the late path fits by
  itself). 9847 126.09 s: the "Gilberta's Susceptibility" section, and the mismatched-kits round's lead there:
  9847's Corrosion hold that `zmdlogs ramp` asks for but no hold places.
- **Fixed (round 45): Ember's ferric_atk layers in the totals** — the journal entry (docs/journal/2026-12-04-17-round-45-operator-bias-the-twin-mark-04d4-s-promotions-the.md): engineReadings
  counts a layered kit buff the replay can't judge (unjudgedLayered: listed once whatever its layers) at the
  `layers` reading nearest the logged value, as the verdict's reading does, where the log gives the crit
  (tests/bias.test.ts: 7e19 28.60 s, 30,833 → 32,241). measure: Ember −2.25% → −1.13% (04d4 damage −1.3 → +0.1%, 7e19 −1.0 → −0.9%; 99fb moved, no verdict; the hold-outs unchanged). **What a simulation assumes:** her layers come
  only from the scenario's enemy attacks on her (`enemyActions`, kind `attack`, target `controlled` by default or
  her id; examples/ember-guard.scenario.json attacks at 1 and 8 s); a scenario without them gives her none, so
  her simulated numbers at one to three layers rest on the attack rate the scenario states, which no log measures.
  **Still possible:** 7e19's remaining −4.7% is one hit: her finisher's hit_2 at 33.15 s, 323,160 against 294,923
  (×1.096, two layers) where the log lists no ferric entry, so no layer reading applies (a listing gap or the
  finisher-stagger reading's).
- **Endministrator c703 (−3.96%, status −4.23%): no Stagger rule; a same-frame order and a hidden hold** (round 47).
  `operator-bias.ts --fights --operator chr_0002_endminm`: the fight's three largest parts are 50.25 s (his battle
  skill, its crush and the crystals' frozen hit, ×1.300 each: Staggered) and 91.63 s (the crush, ×1.204: his
  essence_disintegration ATK). **50.25 s:** the log's bar is 11 after his 48.72 s combo; Perlica's attack 4 (15
  Stagger) and his battle skill (10) land at one ms, all four at frame 1508 in the replay. Perlica's hit reads
  unstaggered, his three read Staggered: in the game her hit broke the bar first; in the replay his three read
  unstaggered (`zmdlogs stagger c703` gives its window from 50.73 s). An order inside one frame (schedule.ts
  dueBefore, by operator) or the replay's bar there (replaysteps.ts loggedPoiseBars sets it to the group's highest
  "before", 15, not the 11 his combo left), not a Stagger timing rule. **91.63 s:** essence_disintegration from 70.63 s, ended
  by the replay at 91.40 s, still on (`zmdlogs clock --kit-buff chr_0002_endminm:essence_disintegration c703
  --by-damage`: last hit on 91.63 s, late +0.23 s): the buff clock's hidden holds (20 s of world time and 0.23 s
  more). 35.59 and 98.51 s read plain. **Still possible:** the order of a breaking teammate hit and another
  operator's hits at one frame (`scripts/probes/order/flip-batches.ts`); the holds in 70.63–91.63 s.
- **Fixed (round 47): Typhoeus c77c (−4.41% → −0.69%), her hitless battle skill at 104.88 s** — the journal entry
  (docs/journal/2026-12-05-03-round-47-statuses-and-bias-typhoeus-s-hitless-battle-skill.md): the log names her
  battle skill normal_skill (the kit's normal_skill_floating_start), and castassembly.ts withLoggedCasts looked the
  event up by exact id, so a hitless press of it was never a press (her arrows unlogged; intensityup and hovering_atk
  listed from 104.88 s); and inferredPress read the next hit by anyone (Kay's, 105.09 s, lists none of her buffs) for
  runs starting after the hit before the landing (the cast buffs are listed from the press's ms). c77c plain 787 →
  838, damage −2.1 → −0.5%; Typhoeus's mean bias −0.34 → −0.19%; nothing else moved. Her other hitless events in
  c77c stay skipped (82.30 s and 114.53 s battle skill, 84.68 and 88.63 s ultimate: no listing shows them).
  **dbae (−3.52%):** not her weapon: 8.61 and 9.86 s read Xaihi's Stack Overflow amp (0.568) listed from 8.61 s,
  the replay's from 9.93 s (her hitless ultimate made at its 7.61 s event inside Liino's 5.70–8.27 s stop, the
  buff at frame 58): the hitless ultimate's start (ultimateevent.ts, the placement's), and 9.86 s's spelldmgup one
  layer over the log's. **e2db (−3.41%, several targets):** the several-targets items. Not a kit-wide bias: her 25 fights' median
  −0.02%.
- **Fixed (round 45): 04d4's level-80 operators at promotion 3** (Snowshine +2.30% → +0.35%, her mismatch share
  88.8% from one fight; Purrchena; Catcher) — the journal entry (docs/journal/2026-12-04-17-round-45-operator-bias-the-twin-mark-04d4-s-promotions-the.md): the export has neither promotion
  nor weapon level, and the import takes promotion 3 at level 80 (zmdlogs.ts promotionFor: the lower of the two a
  level-80 operator can have; round 46 fixed its comment, which said the highest); `zmdlogs fit-build 04d4 --operator <op> --levels
  --no-foods` gives all three their best fit at promotion 4 (one more attribute node) with a lower weapon level
  (Snowshine weapon 80: 0 → 203 of 213, 194 of 194 clean; Purrchena 80: 192 → 226 of 236; Catcher 1: 229 → 238 of
  248); the fixture's buildOverrides, its round-9 openOffsets entry gone; 04d4 mismatch 282 → 3. **Still
  possible:** other level-80 (60, 40, 20) entries at the lower promotion: none is an offsets candidate now
  (`zmdlogs offsets --all`), so the import's default stays; since round 46 `zmdlogs fit-build` tries the other
  promotion at a cap level without `--levels` (04d4's three fit so) and `zmdlogs screen` flags such an entry
  ("promotion").
- **Fixed (round 46): Purrchena's −4.0% was 99fb's "assumed" matches valued off another landing of the cast** (46.66
  s: logged 2,752 counted at 229): bias.ts leaves them out (`assumed`, the round-45-bias report point 3), her mean
  −4.00% → −1.05%, no log's verdicts moved. Still possible: the pairing of her combo and ultimate projectiles in 99fb
  (a log-only reconstruction; `operator-bias.ts --fights` shows such matches apart).
- **Chen Qianyu (−1.23%, median −0.36%):** f574 (several targets, −7.0%: two combo hits at −21.6%) carries it; the
  other six fights −0.92 to +0.35%. The several-targets items above. Round 45's twin mark: −1.00%.
- **Lifeng (−1.47% → −2.63% with round 45's twin mark): f574 alone** (several targets, −7.5% over 4 hits: ultimate
  −13.0%, trigger −10.7%); d4fb −0.34%, de6a −0.08%. Not a kit bias: the several-targets items.
- **Fixed (round 45): Chen Qianyu's Swordmancer hit with Slashing Edge** — the journal entry (docs/journal/2026-12-04-17-round-45-operator-bias-the-twin-mark-04d4-s-promotions-the.md):
  buff_equipsuit_physuit_01's DamageAction runs inside its status's abilityEvent 102 handler, before the applying
  skill's DamageAction (status-hit-order `first`), so suit_phy01's hits action lands `now`, before the skill hit's
  damage and its hit event's layer; measure: 15 hits assumed → plain (Chen's in d4fb, de6a, a27b; Ember's 04d4
  three; 0c14's Endministrator and c7dd's Gilberta, proc and skill hit no longer swapped), 2 plain → assumed.
  **Still possible:** d4fb 173.67 s now reads ×1.045 without Pogranichnik's Fervent Morale from the same ms (the
  team buff's order against the proc); 25db 46.81 s Gilberta's combo and proc swapped.
- **No consistent bias** (median within ±0.5%, the mean from one or two fights): Laevatain +0.22% (status mean
  +14.6% from 7b54 alone; basic median +0.27%; round 63: her six fights beyond ±2% each its own cause, "Laevatain and
  Wulfgard, round 63"), Perlica −0.49% (d774), Estella +0.64% (median −0.43%), Yvonne −0.33%,
  Ardelia +1.33% (median +0.23%; 7910 and 5082), Zhuang Fangyi −0.17% (basic −0.30 / battle −0.31%, per fight
  −1.5 to +1.5%), Si +0.40% (median +0.06%). The brief's candidates came from the share key `share own matched`,
  which counts crit-expected hits and mismatches.
- **The hold-outs' +1.60% mean** (21 of 116 beyond ±2%) against development's −0.16%: the aggregate only (never by
  operator). **Still possible:** the operators the hold-outs weigh more; the several-targets and stage hold-outs.
  Round 45: +1.67% at its base (measure of 19e74c0); the twin mark, 04d4's promotions and the totals' layers left it
  as it was, the Swordmancer's `now` +1.67 → +1.68% (mean |bias| 2.58%, 21 beyond ±2% throughout): none of the
  round's mechanisms is what the hold-outs weigh. **Next check:** the aggregate after each round (measure's
  "Operator bias" lines).

## Mismatched kits: Avywenna, Ardelia, Zhuang Fangyi, Chen Qianyu, Perlica (round 49, 2026-12-05)

Base 742795d. The question: is an operator's mismatch share its own kit's (an error every simulation of it repeats)
or a teammate's buff, the log's listing, a placement, one fight? `node scripts/probes/kits/mismatch-causes.ts <op>`
puts each mismatched hit under the first single cause that reads the logged value within 0.5% (own kit buff, a
teammate's, crit, Stagger, n layers more or fewer of a listing-read ATK buff, none) and lists the unexplained ones per
event and fight; the per-kind bias is `scripts/probes/bias/operator-bias.ts --fights --operator <id>` (one
`--operator` per run: several are ANDed). **No kit value error in the five**: each one's share is carried by
teammates, the log or one fight, so no kit node changed. Operator bias at the base (measure of 742795d):
development 260 operator-fights mean +0.01%, mean |bias| 0.92%, 29 beyond ±2%; hold-outs (aggregate) mean +1.17%,
mean |bias| 2.06%, 21 beyond ±2%.

- **Avywenna (37 mismatches of 186 hits, 35 in 9847; 4360 2, bias +0.06%).** By cause: Gilberta's
  arts_susceptibility 12 (9847 126.09 s field: the log's 0.36 against 0.30, ×1.043 on every operator's hits at
  131.7–138 s; the "Gilberta's Susceptibility" Vulnerable-count item), Liino's Medicant listing one layer short 11
  (63.04–64.78 s, above), her own Tactful Approach 1, none 13: attack 4 / 5 at 80.4–81.9 s ×1.40 (every operator's
  hits there: the Corrosion below), lance-back at 143.24 s ×0.976 (`zmdlogs ramp 9847`: log step 8, replay 9, the
  126.10 s Corrosion's placed hold 1.09 s against the 1.33–2.33 s asked), battle skill 136.10 / 138.15 s ×1.073
  (Gilberta's field and one Corrosion step), 131.44 s ultimate ×1.075 (the field's ×1.043 and ×1.03 unexplained).
  **Ruled out:** her kit's values (4360's same kit +0.06%; every 9847 run is team-wide). **Still possible:** the
  131.44 s ultimate's remaining ×1.03.
- **9847's Corrosion from 60.77 s runs one step behind the replay's and outlasts it** (Gilberta's, level 4; leads for
  the hold and status modules, not a kit): `zmdlogs ramp 9847` lists 20 hits at 65.31–74.56 s one step below the
  replay's (hold asked 0.03–0.30 … 1.0–1.3 s, placed 0.00: the bounds conflict, "!"), and every hit at 80.40–81.92 s
  needs the full 40.18 shred the replay's Corrosion had before it ran out (Avywenna's attacks ×1.40, Perlica's
  ×0.975 stretch at 63–74.5 s is the same step: needed shred = the replay's − 2.81, one tick). Round 51 (the journal
  entry docs/journal/2026-12-06-01-round-51-holds-a-shared-timer-s-layers-kept-to-the-log-9847.md): every bound
  asking there lies inside the Stagger 58.46–83.17 s — the ramp's, Gilberta's field run (vulnerable_spell from 60.77
  s, 0.54 s), Avywenna's vuln_pulse and weapon runs — and is dropped against the holds' flatness in a Stagger
  (`stagger-holds` `none`), so `holds --dropped` names no conflicting bound; under `combos-full` only the 74.56 s step
  is kept (no combo stop in 60.77–73.73 s). The 126.10 s Corrosion's further 0.23 s (141.87–143.10 s) is inside the
  second Stagger (135.25 s on) too; the 126.09 s Vulnerable expiry is outside both, but no lane bounds it (Vulnerable
  isn't listed: only Gilberta's field rate shows the count). **Ruled out:** the conflict rule (the bounds are
  dropped by the Stagger's flatness, not each other); one hold for the step, the late end and the Vulnerable expiry
  (two Staggers and a stretch outside them). **Still possible:** a hold inside a Stagger that isn't a combo's: the
  0.30 s asked at 64.75 s and 135.25 s matches Avywenna's EX-lance recall dilation
  (chr_0012_avywen_ultimate_skill_lance_back, TimeDilationAction 0.4 s on its target and source, layer 1,
  interrupt_weakness: about 0.30 s), but `freeze-ramp` `statuses` keeps enemy-clock holds off Corrosion, round 35
  ruled a layer-1 dilation that isn't a control holds no clock, and the loader reads no SkillData dilation (in-game
  test, docs/in-game-tests.md).
- **Ardelia (144 of 1470; 1d91 117, 79cc 17; bias median +0.23%).** 1d91 is "1d91's Ardelia" (Liino's heal reach:
  her Medicant layers come slower, attack 3 ×0.914, attack 1 ×0.873). Round 61: the reach is kit assumption
  liino-soundwave-reach (Ardelia's development bias +0.85% → +0.38%); 1d91 lists none of Liino's buffs, so its ticks
  roll and its hits can't all match (its damage error 2.4% → 1.0%, plain 354 → 295). 79cc's 17 read ×0.987 on every event: Arcane's
  WILL layers listed at other values there (one fight). 9c6e's combo bomb ×0.528 is one hit. **Ruled out:** a kit
  value (the other nine fights 0–3 mismatches). **Still possible:** the reach (positions, no log input).
- **Zhuang Fangyi (84 of 1817; bias mean +0.01%, every fight within ±1.5%).** 2de9 31: the missed first ultimate
  strike at 70.70 s (log-only, "The 1.7 log refresh" item 6) puts her t1_amp_plus ramp one behind for the cast; the rest of
  2de9 are placement values (attack 2 ×0.200, attack 3 sword ×0.868) in that fight alone. 9d9b 51.10 s: one
  Sunderblade too many in a single cast (a replay-only final at 53.40 s, "The hold-outs' one-sided kinds" item 3);
  her other casts' strike counts match the log's (a scratch census of `zmdlogs replay` per battle skill). 3aa6 / 4d60
  / 4bfc / d774: 4–15 each, scattered events. **Ruled out:** a Sunderblade count or ult-range value of the kit
  (normal_skill_ult_abilityrange ×1.012 in 2de9, ×0.980 in 4d60: opposite signs). **Still possible:** the strike
  placement in 2de9 and 9d9b (placement, not hers).
- **Fixed (round 51): Chen Qianyu's Slashing Edge layers ending early** (d4fb 19.46–26.99 s and 97.05–100.34 s,
  a9d7 169.40 s): a shared timer's stack kept to the log's listing by its newest layer (holdinputs.ts
  sharedTimerEnd) — the journal entry
  (docs/journal/2026-12-06-01-round-51-holds-a-shared-timer-s-layers-kept-to-the-log-9847.md). Left: f574's 21
  (several targets), a9d7's and c4f3's Lift ×1.18 / ×1.02 (reads like its applying hit). **Still possible:** the
  same timer's episodes as hold bounds placed only on its holder's own stops (the plain bounds were dropped:
  docs/tried/2026-12-06-shared-timer-bounds.diff).
- **Perlica (56 of 1385, 14 fights, none above 19; bias −0.29%).** 9847 19: the Corrosion step above. c703: all
  five Electrification reactions (pulse_cryst) read ×0.776 at 3 and 4 stacks alike (fallback or mismatch; her Arts
  Intensity 0 there), e82d's one within +0.8%: c703's or Tower 24's ("The 1.7 log refresh"'s c703 item; no other fight's is off), not the reaction formula. Her
  ultimates ×1.5–1.7 in 3aa6, d774 and fc63 are crits the log doesn't give (bias leaves them out). 4360's 5 are Liino's
  listing (+2 layers). **Ruled out:** a kit value (no event off in two fights at one ratio). **Still possible:** c703's
  ×0.776.

## Time gates: cast locks, chain steps, cooldowns and combo windows against the logs (round 43, 2026-12-04)

The question: do the kits' time rules let a simulated operator act as soon as the game does, and no sooner. The
measure: `efsim zmdlogs gates <fixture…|--all> [--operator <op>]` (packages/logs gatesview.ts: per logged cast the
lock its operator's previous cast set in the replay (its end, uncuttable frames, a window listing it, a priority, a
chain step's window, followed through the previous cast's holds and jumps), the slack (press − lock), the cooldown's
slack, whether a combo's window was open; per operator the windows opened and used), measure's "Time gates" line
(early/judged per group, the hold-outs one aggregate) and `node scripts/probes/timing/chain-slack.ts` (per operator
and pair of skills the slack's median and mode within ±15 frames). Early: a slack below −1 frame. Over the 100
development logs at 3a4520d: 17119 logged casts, 16687 with a lock. Journal:
docs/journal/2026-12-04-14-round-43-cast-lengths-and-time-gates.md.

**Ruled out:**

- **A chain step's window off the game's** (a simulated basic-attack chain too slow or too fast): a mashed chain
  starts each step at its window's first frame, so the slack's peak sits there. Per operator, basic → chain step, the
  median slack within ±15 frames is −1…+2 frames for every operator (Arcane 1920 pairs +1, Si 1021 +2, Typhoeus 513
  +1, Perlica 487 0, Gilberta 455 0, Rossi 370 +1, Xaihi 313 −1, Endministrator 298 +1, Wulfgard 270 +1, Camille 252
  +1, Chen 247 0, Pogranichnik 229 0); the early ones (most of measure's "lock basic" count) are a frame or two, the
  press's grain and the placement of each attack from its own hit.
- **A combo started inside its operator's own ultimate before the window** (21 INSIDE lines at the base: Arcane 6,
  each 16 frames, Wulfgard 5, Endministrator 3, Si 2, Gilberta, Estella, Laevatain, Last Rite, Arclight): Arcane's
  and Estella's ultimates forbid every cast until their windows (ChannelingCastingAction cantCastSkill, frames 0–48
  and 0–60), so a start before it is the placement's (the ultimate's stop freezes world time, and the combo's start
  inside it is pinned by nothing); Wulfgard's ultimate holds the combo's press (ComboCacheAction, frames 0–89: "Casts
  made before their cooldown" above). Log reconstruction: left.
- **Wulfgard's battle skill's four JUMPDROP lines in c779 (and the others' in 4e36, 8915)**: fixed, an unreached jump
  (drivers.ts replayCast: a jump in the part an earlier kept jump skips; tests/decisions.test.ts).

**What it is worth in all** (round 164, `node scripts/probes/timing/cut-skills.ts`): in 97 logs a basic attack comes over 5 frames
before the data frees its operator after 205 of 3171 battle skills, combos and ultimates (6%), a median 0.7 s early: Laevatain's
combo 29 of 74, Typhoeus's 28 of 62, Si's 15 of 162. Nearly always the last hit is out; 19 lose one (11 Typhoeus's last
arrows). One changes the fight: b6aa 7.95 s, Last Rite's combo broken off after its shard, so its slash never took the Cryo, Arcane
made a Corrosion of it, and the unaided simulation, which holds her in the combo, ends 67% under the log. Rotations on datafield.cc name it
("Combo Cancel", by a swap and a dodge). No player of ours dodges out of a skill.

**Still possible:**

1. **Laevatain's combo frees her before its exclusive frame 57.** Worth 3.1 to 3.4% ± 0.7 on the Ink Melt team if 12
   frames are too many, nothing on the other example teams (round 143). Of the 33 basic attacks her logs have before
   that frame, those in Twilight pile up at 42 to 45 frames, those outside it spread over 32 to 56 with no peak.
   **Ruled out:** one rule for every combo, the exclusive frame less the combo's own slow-down (Perlica's, Arcane's,
   Chen's and Typhoeus's next attacks start at the lock; Si's came at 25 to 32 frames of 35 only because her combos
   were placed 8 frames late, and start at 34 since round 143 but for two; Wulfgard 3 of 13 and Ardelia 4 of 15 come up to 9
   frames early, too few for a rule); any clock for the exclusive frame (her slow-down is over before the hit, which
   is 16 frames before the lock and 4 before the attack at the mode); her combo placed late (its hit is logged every
   time); a release in the data (the only AllowNextSkill, 41 to 85, is the battle skill's); a frame she is always
   free from (four attacks come at 32 to 39 frames, before any candidate, and three players' fights, f879, f4d7
   and c83c, have none early).
   **Still possible:** dodges or jumps, which no log shows, outside Twilight; in it, a release near frame 45 the data
   doesn't name. [Test 121](in-game-tests.md#test-121) tells. No kit change without a mechanism.
2. **Fixed: Si's Final Stroke runs beside her action** (docs/journal/2026-12-04-19-round-45-time-gates-final-stroke-beside-her-action.md):
   its SkillData switchToBuffConfig casts the inkboom (asSkillCast) and plays no timeline, so its empty window 9–38
   is never read for her. Still possible: Purrchena's Finisher's empty window (37–56): no logged pair after it
   decides what an empty list allows.
3. **Rossi's next basic attack after her battle skill's jump comes before its lock in 9 of 19 cases** (round 149,
   `node scripts/probes/timing/after-skill.ts`; the kit stays as it is). The skill jumps from frame 37 to 215, throws
   its wolves at 230 and frees a basic attack at 272. The nine come on frames 239 to 268, the other ten on 280 and
   later. **Ruled out:** a lock too long by a constant (no pile on any frame: 239, 242, 245, 248,
   254, 256, 259, 260, 268, where six of her seven attacks after her ultimate come from 1 frame before to 9 after its
   lock); the placement (her charge hits and her wolves, logged every time, sit where the kit has them, and measured
   from the wolves the nine are as spread); a release in the data (its only window there, 258 to 277, is her battle
   skill's and combos'; the tag on 215 to 248 forbids a combo). **Speaks for the lock:** where the game plays her, she
   attacks again on 301, 303, 316, 332 and 340, 29 frames after 272 at the soonest, as Arcane's attacks pile up 28 to
   30 frames after her battle skill's lock (one more, c7dd 23.63 s, comes on 245, where the replay may have the wrong
   operator controlled). **Still possible:** a dash or a jump, which the log doesn't record: the data forbids a dash
   (its query InDisableDash) in finishers, in Liino's battle skill and ultimate and while Typhoeus is in the air, not
   here, and all nine come after the wolves have left, when a dash costs nothing; Laevatain's combo (item 1) looks the
   same, early only once its hit is out. For a player who doesn't dash the lock is right.
   **Smaller early pairs, unchecked**: Arcane battle → basic chain step (4 of 9, mode −10), Purrchena combo → battle
   (3 of 10, mode −11). Si battle → battle (10 of 42) went with item 2 (round 45: Final Stroke runs beside her action,
   so the press after it meets no lock of its own; `zmdlogs gates --all --operator Si` lists none early).
   **Two of Zhuang Fangyi's combos start on frames that forbid one** (round 149's rule, docs/design/timeline.md: the
   first 16 frames of her battle skill in her ultimate state): 4bfc 72.90 and 159.63 s, on its frames 13 and 9; her other
   eight after that skill come on 17 to 51. The placement is off, not the rule: her Thunder Strikes come from an entity
   the skill spawns on its frame 15 and all land in both cases, so the combo can't have cut it before. Both lie inside
   Alesh's combo slow-down, where nothing pins a start.
4. **Casts before their cooldown** (measure's "cooldown early", development 33 of 1048 judged; which counter counts
   what: docs/design/tests.md "The time-gate counters"): the causes in "Casts made before their
   cooldown" above. **Kay's combo cooldown cut traced (round 47,
   docs/journal/2026-12-05-04-round-47-combo-windows-kept-through-the-cooldown.md):** in c77c and 6271 it is Tower
   25's stage team buff (buff_tower_025_combo_cd_down_on_combo: each combo cast adds a team layer of
   buff_tower_025_combo_cd_down, attribute 100 +0.04, up to 40: the rate 1 + 0.04n, round 36's reading, ×0.96 a layer
   since round 95; 32–40 layers
   by then, rebaseCooldowns at each layer); in 8bca and aff7 the ×0.85 combo-cooldown gear (attribute 47). Round 47
   kept the sum over compounding because compounding left the players idle: 10 pairs early under the sum, least slacks
   0.07–0.17 s for n < 30, against 4 early and least slacks over 2 s at high n. **Round 95: that reason no longer
   holds.** The idle time is the wait for a trigger, which the slacks alone don't show: under ×0.96 the first trigger
   after the cooldown comes a median 1.9–3.4 s after its end from 10 layers up, and the press 0.9–2.0 s after that
   trigger. Under the sum 28 of 121 presses at 10 or more layers had no trigger at all since the cooldown's end, 17 of
   35 at 30–40 layers; under ×0.96 10 and 8 (tower25-rate.ts prints the table).
   **Round 95, the form** (scripts/probes/timing/tower25-rate.ts; 183 cooldowns of the six logs, log-likelihood against
   1 + 0.04n, on rows collected at 15950f43, `--rows-rate sum`): 1/0.96^n +50.3 (half a +32.1, half b +18.3; 6a02 −2.5,
   the other five for it), 1.04^n +43.9, 1.045^n +46.1, 1.035^n +38.7, 1 + 0.06n +42.5, 1 + 0.05n +28.3, 1 + 0.08n
   +17.2, 1.03^n −4.4, 1.06^n −8.5; presses before the end 8 → 1. On rows collected with the fix (185): 1/0.96^n +48.3,
   1.04^n +44.6, 1 + 0.06n +38.2. All forms were tried on the same six logs, so the best one's +50.3 flatters it. Part of
   it is the placement (item 9): with no teammate's stop around the first press (73) ×0.96 has +5.2, 1.04^n +6.3, 1 +
   0.06n +2.8; with every end 0.2–0.6 s sooner the sum recovers at most +26.3, ×0.96 keeps +35.5 to +47.2, 1 + 0.05n
   reaches +45.5. The text gives one layer's ×0.96: "Combo Skill Cooldown Reduction +4%" (连携技冷却缩减) is gear's own
   term, whose "+15%" is ×0.85, a reduction of the length, not a faster recovery. It doesn't say how layers add up (three
   stages of Tower 8 use the same words for a stored −0.5, `combo_cd_enhance`, shown as +50%): that they compound is the
   logs', which reject 1 − 0.04n. The data doesn't spell it out: the multiplying formula slot (8) stores 0.04 here, where
   every other modifier in it stores its factor (gear 0.85, shields 0.5 and 0.2). **Ruled out:** 1 + 0.04n; the length
   less 4 points a layer (1 − 0.04n: −2.2); a literal ×0.04. **Still possible:** 1 + 0.05n to 0.06n and 1.035^n to
   1.045^n by the logs alone; layers that count only at the cast (+47.6); **a leftover at the cap:** 8 of 35 presses at
   30–40 layers still have no trigger since the cooldown's end (0 of 47 at 10–19, 2 of 39 at 20–29), so there the
   cooldown may end sooner still, or an opener is missing. **Not done:** the placement's join rule (logcasts.ts
   cooldownMs) and the planner's payoffs (planning/payoffs.ts, a skill's or a sequence's cooldown) read a combo's length
   from its table without the layers, 5.1 times too long at 40. **With the fix**
   (rows collected again): next presses > 0.1 s before our end 7 of 191 → 0 of 194, no constant shift of our end helps
   (best +1.6; +36.2 before), and Tower 25's part of item 9's group (9 presses after a trigger 0.5–2 s before our end) is
   gone; `decisions --kind COOLDOWN` on the six logs 9 → 1 (c28e's Tangtang at the fight's end, its cooldown past the
   last frame, which the report leaves out). Over all logs (measure, 15950f43 → 138b3b85) no verdict or total moved;
   casts before their cooldown: development 30 → 22 of 1123, hold-outs (not used for the form) 27 → 8 of 496. Under
   `trigger` more older icons are up (development 180 → 196, hold-outs 91 → 114) and the unaided c28e falls from −25.5 to
   −33.6%, 6271 from −11.1 to −13.6%: combos the cooldown no longer holds queue behind icons `trigger` alone keeps. Under
   `shut` the six fights go from −33.2 to −29.5%, the combos the cooldown drops from 22 to 11. `zmdlogs cooldowns`
   names a combo-rate buff's start or end as the step that set a ready frame and `decisions --kind COOLDOWN` the
   rate's layers (2d5b10e, a6fa4ea). **Still possible:** 9c13's 5.00 s set (no rate buff, no gear traced; round 49: its pair's slack −0.13 s, within
   the press's grain, so no mechanism shows); 543f −1.50 s through
   1.70 s of teammates' ultimate stops (one case).
   **Round 59 (agent A, cooldowns that end late; the journal entry "Round 59 … agent A"):** the cases, by what set
   each ready frame (`zmdlogs decisions --all --kind COOLDOWN`, 36 lines at 1ce3b19; `zmdlogs cooldowns`). No
   operator's table is too long: per operator the smallest slacks sit at +0.3–0.9 s, and the early pairs are a
   scatter of single cases outside four classes. **Fixed: Zhuang Fangyi's Empyrean combo set her plain combo's
   cooldown** (4bfc 98.23 s, 5.17 s early): ult_base's ChangeSkillAction takes the plain combo's progress into
   combo_skill_ult (`inheritOriginSkillCdProgress`), and the swap back takes none; KitSkill.cooldownGroupSets false
   on combo_skill_ult (resources.ts castCooldowns: its cast sets only its own ready frame). Her plain combo's least
   slack is now 3.80 s (d774). **Fixed (log replay): a combo placed inside a teammate's ultimate stop** (0c14
   129.73, 2ffa 73.60, 8f32 80.63 s Endministrator 1.13, 1.17, 1.83 s; 543f 19.40 s Kay 1.50 s; c4f3 156.43 s Chen
   0.63 s): the placement backs the first cast's start out of its first hit after the stop, 0.1–0.8 s before the
   stop's end, the operator frozen until then; the game took the press earlier. Replay reading `combo-press-in-stop`
   `press` (replayrun.ts heldPress → CastSkillOptions.cooldownFrom): the cooldown runs from the stop's start, its
   window's opening or its own ready frame, whichever is latest. Over the development logs' 906 combo pairs (no
   setter, no rate, not Wulfgard's; `node scripts/probes/timing/combo-in-stop.ts`) early pairs 17 → 13, the five
   firsts inside an ultimate stop at or past their ready frame (2ffa −0.13 s, the press's grain); of 41 second
   casts inside an ultimate stop only d7fb's Typhoeus 41.13 s would be early by a press at its start (−0.53 s), so
   the reading is for the first cast's cooldown alone. A simulation presses at its cast's frame: no team number
   moved. Measure (1ce3b19 → 89ecf01): no verdict, total or bias moved; cooldown early, development 33 → 30 of
   1048, hold-outs 32 → 27 of 476, earlier 2 → 0; COOLDOWN lines 36 → 31 in 20 logs. **Still possible:** Tower 25's
   high-n rate pairs (9 lines at 89ecf01: Kay 6271 0.10–0.13 s and c77c 0.50 s, Tangtang 6271 1.33 s and c28e 3.40 s,
   Arcane 6271 0.67 s, c28e 1.43 s, cb92 0.27 and 2.30 s: fixed in round 95 by ×0.96 a layer, above; one line left,
   c28e's Tangtang 118.40 s, 1.33 s); Rossi's seq2_timeout (207f 31.40 s, 2.10 s: its
   SetSkillCdAtOnce at the usetimer's end sets the whole cooldown, one case); first casts inside a teammate's combo
   slow-down (3f78 19.30 s and 4d60 97.00 s Arcane 0.83, 1.03 s, 4360 18.60 s Avywenna 1.03 s; not built: a press at
   a combo slow-down's start would make 4 of the 160 second casts inside one early, `combo-in-stop.ts --kind combo`); c4f3 22.77 s Estella 0.63 s
   (no stop); Kay 8bca 0.47, aff7 0.37, 9c13 0.13 s (the ×0.85 gear); the rest under 0.5 s (Laevatain, Si ×2,
   Perlica, Gilberta, Typhoeus ×2, Liino's battle skill, Alesh's ultimate): the press's grain. Wulfgard's four P5
   lines are log reconstruction ("Casts made before their cooldown" above). **The view's own error:** 15 of round
   58's 41 presses before the ready frame (`gates --windows-in-cooldown`) were another combo's press matched to the
   window (Rossi's combo 3 window, Camille's Hunter Pursuit): gatesview.ts gateRows now matches only the window's
   own combos (windowSkillsOf). With both fixes the view's pressed stretches are 70 (21 before the ready frame).
5. **Combo windows shut at the press** (development 121 of 1215 at the base; 92 of 1202 after Camille's below; 31
   after round 47's rule): **Fixed (round 47, the journal entry above):** Camille's 13 were Hunter Pursuit
   (KitSkill.comboWindow false, no window to find: gatesview.ts, 6636362); Kay's Nature application that forms a
   reaction opens her window (2495 19.10 s: `reactions`, 76e166d); Ardelia's window is judged after her Final Strike's
   triggers (79cc 5.19 s: Laevatain's absorb of the Heat Infliction, 9b2cef2); a trigger during the combo's cooldown
   opens the window (engine assumption combo-window-cooldown `trigger`, until round 97, 9766495: Arcane 13 of her 16 presses came at
   or just after an event the cooldown kept shut, Kay's Tower 25 fights and Typhoeus's max Signs too; in-game test 60
   decided). Hold-outs 76 → 23 of 566 over the last three. **Round 49
   (docs/journal/2026-12-05-09-round-49-combo-gates-max-signs-and-presses-that-keep-their.md):** development
   31 → 12 of 1202, hold-outs 23 → 9 of 566, no verdict, total or bias moved (the presses are placed from the log).
   **Undone (round 50,
   docs/journal/2026-12-05-14-round-50-typhoeus-s-signs-max-signs-undone-no-sign-source.md):** round 49's
   Typhoeus max Signs holding her combo's window (kit buff max_signs): [test 124](in-game-tests.md#test-124), the
   owner 2026-12-05, her combo comes up only when something adds a Sign, even at full Signs; shut presses back
   development 12 → 20, hold-outs 9 → 10, several targets 5 → 6, no verdict moved. **Undone (round 106):** round 49 left a window open after its press
   (23 → 12 shut presses: Kay's at the Tower 25 rate, Wulfgard's across a cooldown reset), which hid what items 11 to 13 name. **Ruled out:** `ready` for the event triggers (the 6 s
   count from the cooldown's end): of the presses after a kept trigger whose 6 s ran out inside the cooldown, within
   6 s of its end, every operator but Typhoeus has 36 pressed after a fresh trigger (a median 2.90 s past the
   cooldown's end, 0.57 s after that trigger) against 4 before any (scripts/probes/timing/kept-triggers.ts); test 60
   closed. **Still possible** (over the 100 non-hold-out fights 82 → 60 shut presses, 37 of them 04d4's enemy-hit
   combos, expected; the 23 others by opener): Ardelia 4 (1cd1 10.33 s: no logged hit before 11.00 s, the fight's opening, log reconstruction; 9c6e ×3, several targets: the assignment's Final Strike
   target); Liino 5 (4360 48.27, 4bfc 124.97 s: the opener 0.86 s after the placed press, 9090 51.83 and 99.93 s:
   the placement of a combo inside her own slow-down; c77c 118.27 s, a Tower 25 cooldown of 3.08 s, 2.4 s past the
   end of the window from 109.90 s her 111.67 s press ran in, no event between); 1a77's Si 72.50 s, a Heat absorb the replay lacks
   (round 53: no gain too many: Melting Flame was 4 at 58.13 s, the log's Scorching Heart restart there; her 60.46 s
   battle skill was the empowered one, its extra hit at frame 104 found no enemy (3 of its fragment's 10 ticks logged,
   no hit by anyone 61.98–65.49 s), and the data's use-up (FinishBuffAction, frame 104) runs without a hit: the
   82.04 s combo hit restarts Scorching Heart, so it was below 4. The replay's tail cut at 61.53 s, its last logged
   tick, drops the use-up the kit ties to the extra hit (`consumeAt: "hit"`; replayrun.ts tailCuts; at the base its
   30 → 80 jump is dropped too, for a fragment tick: Laevatain's Scorching Heart in "Next on the list, not kit values"
   below). The replay then has no
   Scorching Heart from 82.10 s (the log 82.04–87.08 s): her 82.94, 84.17 and 86.00 s hits counted ÷1.2, her −2.70%
   bias in 1a77 (`node scripts/probes/bias/operator-bias.ts --operator Laevatain --fights`). Log-only: a
   simulation's extra hit always lands. A fix: a cut tail's landings whiff while the cast's own actions run on (a
   ReplayCastOptions field), the only such case in her 23 logs (with the held-back jump rule below in: `zmdlogs stack chr_0016_laevat:melting_flame
   --at-cast normal_skill`: 4 → 4 here and at 7b54 34.47 s, whose extra hit lands at 36.84 s). **Round 55
   (docs/journal/2026-12-06-13-round-55-laevatain-a-whiffed-tail-one-jump-rule.md): built and held back.**
   ReplayCastOptions.whiffFrom (PendingHit.whiffFrom; landing.ts: a landing from that frame finds nothing, only its
   `usesUp` applies) is in the tree, unread: replayrun.ts TAIL_WHIFF `none`. With the jump rule by skippedBy and
   TAIL_WHIFF `cast-bound` (a tail whiffs unless a landing the cut would stop had the enemy there) 1a77's Melting
   Flame goes 4 → 0 at 60.47 s (plain 305 → 316, damage −0.7 → 0.0%), development plain 87.3 → 87.4%, but the
   hold-outs' plain 76.1 → 75.3%, stage fights 67.4 → 66.2%; `no-enemy` (only tailCuts' no-enemy cuts) the same
   hold-outs and no development log moved (docs/tried/2026-12-06-tail-whiff-cast-bound.diff). Ruled out: a whiff by
   the enemy's absence alone (the hold-outs' loss is the no-enemy tails' playing on). Still possible: a whiff read
   from the log, where the cast's own unlogged action shows (a listed use-up or buff, 1a77's 82.04 s restart), not
   from where the enemy was; cb92's Arcane 124.90 s, a second combo the replay
   made 2.60 s before the logged press (placement); Typhoeus 10 since round 50 (logged times), her Sign sources
   being only her floating shots' Nature consumption, any Nature burst on the enemy and the fight start (`gamedata who
   buff_chr_0034_typhoea_normal_skill_arrow_energy_buffer_2`, `…_buffer_1`, `…_buffer_3`): **no Sign source in the 6 s
   before seven, in the log or the replay**: 1d91 28.57 and 70.29 s, af7c 50.30 s, fc63 35.24, 55.10 and 78.68 s come
   in her grounded basic chain (which adds none) 8–20 s after the replay's last Sign, five of them 0.3–1.3 s after its Final
   Strike, which opens Perlica's and Ardelia's combos (1d91 70.29 s with Ardelia's at the same ms, fc63 35.24 s with
   Perlica's, the teammate first in the log's order); 9c6e 26.17 s as the enemy returns after a 13 s away stretch,
   with Ardelia's at the same ms (hers shut too: a window kept across the away stretch?); **a source only if the enemy
   held Nature**: 9090 60.63 s (a floating combo with her shot at the same ms), 3.0 s after a plain shot at 57.62 s
   whose consumption would add one, the replay's last Nature stack consumed at 48.73 s; **a count**: 9c6e 53.98 s has
   its source (her 5th shot's burst at 52.80 s) with the replay at 7 Signs (each shot on two targets: a consumption on
   the second target the per-target statuses lack?); **a placement**: 00ae 53.47 s, inside the window from 45.77 s
   (to 53.57 s), placed at 54.97 s after Arcane's ultimate (52.93 s). Ruled out: her grounded Final Strike
   (attack5_01_projhit adds no Sign, makes no combo_trigger_combo), her battle skill's volley (no infliction), the
   hover's own combo_trigger_combo pulses (floating_attack4 frame 58, floating_attack5 frame 20, floating_end frame
   21: none in the 6 s before the seven), a teammate's file (only hers name the Sign buffers). Still possible for the
   seven: a Sign the export can't show (a burst whose buff is applied and removed before its damage would give one
   with no logged hit); `ready` for her alone (five of the six grounded presses 0.1–4.8 s after her cooldown's end,
   a Sign at 8 inside it; no other operator fits it). **Round 53
   (docs/journal/2026-12-06-06-round-53-combo-windows-liino-s-own-bomb-and-typhoeus-s-kept.md):** Typhoeus has 7
   presses after a Sign inside the cooldown with no fresh one before them (a median 1.27 s after its end) against 5
   after a fresh one, every other operator 4 against 36. How the game would keep such a Sign to the cooldown's end is
   not in the data, and [test 127](in-game-tests.md#test-127) (the owner) says it doesn't.
   Ruled out: `ready` for every operator again (combo-window-cooldown `ready`, 20 → 11 and 10 → 6, one hold-out
   stage fight worse by its totals, 5.6 → 5.7%; the probe's 36 against 4 stand). 9c6e 26.13 s: Ardelia's 25.77 s
   press in the same fight is shut too, as all her three there (the several-targets assignment, above): one cause,
   not judged. The single ones of other operators: item 17.
   **Round 55 (Typhoeus's three left, the journal entry "Round 55 … agent B"):** **Fixed: 9c6e 53.98 s** (placed
   53.47 s), the count. Her 49.95 s plain shot landed on T4 (its first target, no Nature) and T3 (one stack): each
   target's projectile hit makes its own consumption check in the data (floating_attack1_01_projhit creates
   arrow_energy_buffer_2 on a consumption, its 0.2 s adding cooldown one Sign a shot), but a landing's stack gains read
   its first target's consumption only. landing.ts gainsOnOthers adds a gain another target's consumption makes,
   once per landing; the 5th shot's burst then adds the 8th Sign at 52.20 s and opens the window (52fe4f5). A
   several-targets mechanism (a simulation has one target). Arcane's 47.73 s Nature burst wasn't refused: it gave her
   5th Sign through talent_sign_team, and `gates --openers` listed only talent_sign_own's `by self` refusal of it;
   a firing whose openCombo condition failed is now a TriggerRefusal `openCombo` ("fired on …, its openCombo
   refused"). **00ae 54.97 s: a placement.** The logged press (53.47 s) is inside the window (to 53.57 s); the cast is
   placed from its first arrow at 56.13 s, 0.96 s of world time after the event. Her combo events come 0.6–1.8 s of
   world time before the placed start in 6 of 39 casts (`casts --event-lags --operator Typhoeus --verbose`: fc63 57.48
   and 80.30, 9090 96.94, 123.11 and 146.57 s, 00ae 54.96 s), two of them shut presses. **Still possible:** a press
   the game holds before its cast starts (an input buffer: the window judged at the press, the cast later); the
   cause of the hold isn't in the replay (00ae: no action of hers runs from 50.93 s). **9c6e 26.13 s: still open.**
   The press precedes the enemy's return (first hit 27.32 s, the combo's own arrow) after the 12.76–27.32 s away
   stretch. Ruled out: a window paused while the enemy is away (over the development logs 86 unused windows ran out
   inside an away stretch; 10 of them were followed by a press within their time left after the return, each with
   a window open anyway: a scratch count over measure's kept gateWindows); the leaving-battle reset (passive_arrowrecover's
   abilityEvent 150 / 6: Signs finished, then energy_enterfight's 4 created at once on re-entering, no Sign added at
   8; her four Power Shots after the combo fit 8 Signs and 4 alike). Still possible: a stage event at the new wave
   (Ardelia's press at the same ms is shut too, the several-targets assignment). **Fixed (round 99,
   docs/journal/2026-12-23-05-round-99-typhoeus-s-signs-are-kept-to-her-combo-cooldown-s.md):** her icon comes up
   at her cooldown's end if she holds 8 Signs then, for her alone (kit assumption typhoeus-combo-kept `ready`, the event
   comboCooldownEnded; docs/design/assumptions.md combo-window-cooldown). Ruled out: a Sign that comes by itself over time (nothing creates arrow_recovertimer or
   combo_skill_arrowrecover_speedup), a grounded Final Strike or the hover's pulses as the opener, a Sign source the replay
   lacks. **Still possible:** an icon that stays until pressed (three presses at the 6 s limit). Unexplained: why only she, and the owner's tests 124 and 127.
6. **Windows opened and never used** (round 47: split by opener, `zmdlogs gates` names a source-less window's kit
   trigger, f2ef389 and b824f9a). A "window" there counts each refresh, so one long unused stretch counts several.
   Liino (`scratch` probe over her logs): her Cosmovoice windows, 0 used of about 35 (her ultimate's own forced
   Electrification and the teammates' reactions during it), against Perlica's forced Electrification 22 of 32,
   Ardelia's forced Corrosion 13 of 16, Kay's Combustion 13 of 15; d774 logs one combo in Cosmovoice (in-game test 27),
   so the game opens it and the players left it; combo_on_consumed 15 of 36 and Zhuang Fangyi's consumed
   Electric 4 of 18 (long unused stretches, 4bfc 148.77–166.43 s, 9d9b 75.47–96.03 s). Rossi's 38 unused source-less
   windows are her combo 3's (seq2_open, while seq2_ready). Perlica combo_window 67 of 83, Gilberta's Heat infliction
   1 of 7. **Fixed (round 53, docs/journal/2026-12-06-06-round-53-combo-windows-liino-s-own-bomb-and-typhoeus-s-kept.md):**
   Liino's own Cosmovoice bomb (the forced Electrification at her ultimate's frame 116) opened her window in 24
   stretches, none used: d774's one Cosmovoice combo came after Perlica's reaction at 17.03 s refreshed it, and her
   trial buff chrdung_combo_teammate (TriggerComboSkillAction on abilityEvent 102) is an aura with excludeOwner: the
   kit's combo_on_reaction is `by: teammate` (b8b1162; tests/buffreplay-typhoeus.test.ts, 9090 65.03 s). **Noise (the
   players left them, round 53, scripts/probes/timing/unused-windows.ts, which now names a stretch that ran out
   inside the cooldown):** Liino 180 stretches, 104 used, 11 ran out in the cooldown, 65 pressable and unused before
   the fix (23 of them her own bomb's): the rest by opener Perlica's pulse 9 of 39, Zhuang Fangyi's statusConsumed 7
   of 23 and consumed pulse 10 of 18, Arcane's Nature 4 of 17, Ardelia's 1 of 15 and corrosion consumed 4 of 6, Kay's
   0 of 13, every one an event the game fires (other fights' presses come off each kind). Perlica 136 stretches, 74
   used, 32 ran out in the cooldown, 30 pressable and unused: her trigger is the controlled operator's Final Strike,
   refreshed every chain; 11 of the 24 with a next press had it 0.6–2.9 s after the window's end (the player a
   moment late). No kit change. **Still possible:** a stance or Cosmovoice end the replay keeps longer (9d9b: the
   log's ATK buff from 69.93 s, the replay's Vocalist Stance none); not judged further.
   **Round 59 (agent B): Liino's Cosmovoice windows are likely no icon.** scripts/probes/timing/window-openers.ts
   splits a window's openings by kind (trigger, her stance, the event and who made it); each holds the icon to the
   next opening, the first press or the end (a segment), and a segment is "passed over" when another operator's
   newer icon was pressed while it was up, which the oldest-first key (test 126) can't do with her icon there. Over
   her 36 development logs: Vocalist 153 segments, 90 pressed, 5 passed over (20 ran out inside the cooldown);
   Cosmovoice 58, 1 pressed, 12 passed over (17 presses). The one is d774 21.37 s, the only Cosmovoice combo in the
   logs (test 27's evidence), whose window opened at 8.90 s in Vocalist and is still open at the press without the
   17.03 s Cosmovoice refresh. The data agrees: the text names Vocalist alone, and her trial's TriggerComboSkillAction
   checks the Vocalist tag −438154626, which only normalskill_music_tag applies (Cosmovoice's ultskill_music_tag
   carries −499637408). By kind in Vocalist, a teammate's reaction and a consumption are both pressed (Electrification
   forced 31 of 57, consumed 13 of 35, Corrosion 28 of 35, Combustion forced 14 of 15): no other kind stands out.
   **Decided in round 124: `vocalist-only`** is the default of kit assumption liino-combo-cosmovoice
   ([test 129](in-game-tests.md#test-129); tests/kit-liino-log.test.ts). Beside the above, two icons lit on one frame
   of which one was pressed and the other stayed up: hers was the earlier one by the order the fight's other such pairs
   show in 8 cases of 4bfc and 9d9b, in 2 without her Cosmovoice windows. No verdict of the log check or the hold-outs
   moves; development presses past an older icon of hers 19 → 1; the 28 unaided fights with her −20.6 → −17.4% on average
   (af7b −28.4 → +1.7%, 2de9 −22.4 → 0.0%). d774 is worse, −1.1 → −1.4%: it holds the one Cosmovoice combo, whose
   Vocalist window (the check's, from 8.90 s) the simulation never opens.
   **The scatter (same probe):** Gilberta's Combustion-opened segments 14, 1
   pressed, 0 passed over (4 in the cooldown, the rest at fights' ends or resets: no evidence); Xaihi's
   crystal_used_up 25, 21 pressed, 3 passed over; Kay's burst windows 204, 59 pressed, 4 passed over (59 ran out in
   the cooldown), her Nature infliction 93, 49, 3: each kind is pressed, none a kind the game hides. **Ruled out:**
   a teammate's reaction or consumption in Vocalist Stance as no icon (pressed alone 28 times: no other icon up).
7. **Fixed: castData.startCdFrame starts the cooldown** (docs/journal/2026-12-04-19-round-45-time-gates-final-stroke-beside-her-action.md;
   SkillTiming.startCdFrame, resources.ts castCooldowns). Still possible: Lifeng's combo pairs' least slack is now
   0.23 s (8273, inside a stop) and 0.57 s (d4fb): consistent, not decisive; Rossi's combo 2 pairs keep their slacks
   (her later casts' cooldowns decide the ready frame).
8. **A teammate's combo slow-down moving the other combos' ready frames** (the backlog after round 46, 6a02):
   **ruled out as an engine artifact (round 47):** 6a02 is a Tower 25 fight; every move is a layer of
   buff_tower_025_combo_cd_down added by a teammate's combo (rebaseCooldowns at the rate change), which the cooldowns
   view had named "at others' stops". The engine's world-clock readyAt shift (clock.ts) moved none of them; the view
   now names the rate buff (a6fa4ea; 134 "at others' stops" pairs at the base, all in Tower 25 logs).

9. **The order of several combo icons** (round 51; engine assumption combo-queue, docs/design/assumptions.md;
   scripts/probes/timing/combo-order.ts, from measure's kept gate rows since round 60, `--fresh` replays; measure's
   "older icon up"; `zmdlogs gates` order lines; the counters this item quotes side by side: docs/design/tests.md
   "The time-gate counters"). **Decided by the game (round 55,
   [test 126](in-game-tests.md#test-126), the owner 2026-12-06):** one press fires the oldest icon up, first in,
   first out; icons that come up together by team order or the game's combo priority setting. `queue` is the
   default, a tie by TimelineScenario.comboPriority, else slot order (docs/journal/2026-12-06-14-round-55-combo-order-oldest-icon-first.md).
   **Ruled out:** newest first (`stack`) and any order (`free`) as the game's rule. Round 51's "a used icon comes back
   without a new trigger" is refuted (round 102: 5 of 185 such windows pressed, 2 of 75 in the hold-outs; its 22 second
   presses, in Kay's Tower 25 fights and across Wulfgard's reset, have own-combo triggers), and out of both
   engines since round 106 (docs/design/timeline.md "A press uses its icon up"). **So the replay's windows are wrong
   where the logs press a newer icon with an older one up:** 236 of 603 presses with another operator's icon up, 93 of
   them with that older combo pressed next from the same window, no new trigger between, mostly 0.1–0.6 s later
   (3aa6, 4bfc, 9d9b: Arclight, then Perlica or Zhuang Fangyi, 14 times). **Still possible (which openings are
   wrong):** a trigger inside the cooldown that gives no icon (`combo-window-cooldown` `shut`: 127 older against 74
   newer, but shut presses 108 → 170; test 127 says so for Typhoeus's Signs); a window the replay opens from an
   event the game doesn't count (Arclight's or Liino's, often unused: item 6); an icon kept up longer than the game
   keeps it (a refresh moving its place); a press the log stamps
   at a later ms than its key (the replay's order inside one logged ms). The tie order (254 presses met only ties) is
   not checked against the logs. A lead for a later round: `node scripts/probes/timing/combo-order.ts` lists the 236.
   **Round 57 (agent A), classed:** combo-order.ts now names each press's least explained older icon. Camille's
   Hunter Pursuit, which has no window, had set her ready frame to 0; fixed in the probe, the count is 235.
   - **90: the placement's order, not a window.** In 79 the older combo was pressed within 3 world frames after the
     newer one, inside the newer's slow-down: 3aa6, 4bfc, 9d9b's Arclight or Liino, then Perlica or Zhuang Fangyi,
     0.1–0.4 s later in log time and 0–2.4 world frames. Each start is backed out of its own hits through the
     other's stop, which can't order them. Where both presses have a logged cast event (28 pairs), the older's comes
     first in 13 and in the same ms in 14; the newer's comes first in 1. In 11 more, the log's events put the older
     press first or in the same ms (8 in one ms: 00ae 4.33, 458b 231.90, bb80 24.47 s…). **Recounted (round 99):** the
     same ms says nothing (its order is the export's own, docs/design/data.md "Cast events of one ms"), so the
     "27 of 28" is 13 of the 14 pairs with two different times, and the 11 more are 3. The class stands on those.
   - **87: an older icon from a trigger inside its cooldown.** Such a trigger is lost: decided in round 94, the
     default since round 97 (below).
   - **58 others.** 17 rows are Liino's windows from a teammate's reaction or consumption in her stance, never
     pressed (item 6: her players leave them; under first-in-first-out an unused icon would block the queue, so
     these windows may be ones the game doesn't show). Also Gilberta 4, Xaihi's crystal_used_up 4, Perlica 5 pressed
     later 3–6 world frames after (just past the slow-down bound), Kay's burst windows and a scatter.
     **Round 59 (agent B), at 33d4865:** 228 presses with an older icon (80 inside one slow-down, 84 opened inside
     its cooldown, 64 other); the other's icons by operator: Liino 18, Perlica 10, Kay 6, Rossi 6, Gilberta 6,
     Xaihi 4, then 1–3 each. Liino's 18 are her Cosmovoice windows (item 6): under liino-combo-cosmovoice
     `vocalist-only` 228 → 215, other 64 → 49, Liino 18 → 1 (2 move to "opened inside its cooldown"). The rest is a
     scatter: most older icons were pressed 4–50 world frames after the newer press (2ca3, c627, d469, d9e5, fc63),
     a placement order past the slow-down bound, not one opener kind.
   **Ruled out:** a window kept up past its use: no class needs it; a refresh moving the
   place (`--first` reads worse, round 51). Liino's Cosmovoice windows are no icons (item 6, round 124).
   **Round 62: one definition of "an icon up".** combo-order.ts's `--fresh` replay now reads the engine's icon queue
   (timing.ts iconQueue through gatesview.ts pressIcons), as measure's kept gate rows do. Round 60's two counts at
   18b8eb0 differed by the definitions alone: `--fresh` 230 (80 slow-down, 85 cooldown, 65 other), the kept rows 240
   (37 `pressed`, 73, 73, 57). The probe had left out an older window a press had already run in, and it took an
   operator's ready frame as the least of all its combos' (Rossi's 9 "cooldown" presses were the probe's alone).
   The kept rows' counts are the ones to quote; on 4bfc, 79cc and 1d91 the two paths now agree (26 presses, 5 of
   them `pressed`). The 37 `pressed` ones were no disagreement: a used icon is gone (round 102).
   **Round 67 (agent C), the tie order:** icons that come up on one frame go by TimelineScenario.comboPriority, else
   team slot order (timing.ts comboRank), unchecked against the logs so far. In the log check's replay of the 94
   one-target development logs, 307 pairs of two operators' stretches had their latest opening on one frame and both
   were pressed: the lower slot first 96 times, the higher 211; but 176 of the 211 come within 1 s of each other (the
   placement's order inside one slow-down, above), and beyond 1 s the split is 33 against 35. Per pair some run one
   way (Camille before Si 0 of 13, Arcane before Tangtang 0 of 13, Kay before Liino 0 of 10), all within the
   placement's second. Ruled out: a tie order the logs show (slot order or its reverse); still possible: the
   players' own priority settings, which no log records. Round 69 (agent B): by the openers' kind a forced reaction's
   window went first 19 of 19 against an infliction's of the same frame (the round-65 unaided section's point 3;
   in-game test 134). The unaided run's queue drops of this kind are judged by
   the older icon's press going first (the round-65 unaided section's point 3, above; scripts/probes/timing/tie-order.ts).
   **Round 94 (docs/journal/2026-12-22-08-round-94-the-logs-drop-a-combo-trigger-that-comes-during-the.md): the 87 and the 47 are told apart by the time before the cooldown's end, and `shut`
   explains both** (docs/design/assumptions.md combo-window-cooldown: the options' table, the likelihoods; `node
   scripts/probes/timing/cooldown-triggers-report.ts <rows>`, `--cases`). Now 78 presses pass an icon only `trigger` has, up a
   trigger a median 2.3 s before the cooldown's end (quartiles 1.3, 4.0 s), none of these icons ever pressed; `shut` adds 50 shut
   presses, 30 of them from a trigger in the last 0.5 s. **Ruled out:** `trigger` and `ready` (log-likelihood −248 and −473
   against `shut` on the logs not fitted on), a trigger kept in the last 1 s or more (−12 to −125), one kept while its
   condition is still true (−60), a place in the queue from the trigger (110 passed), a field in the game data. **Still
   possible:** a grace of up to half a second (−2 to 0: no difference). Some cooldowns end late in the replay: 28 presses
   come after a trigger 0.5–2 s before our cooldown's end, 14 of them before that end (corrected in round 95; round 94
   counted 35 and 19 because its report ignored a cooldown's later cuts). **Answered in round 95, below.** Typhoeus's
   presses without a new Sign after her cooldown (item 5) come after the cooldown's end at 8 Signs, which brings her icon since round 99. `shut` is the default
   since round 97.
   **Rounds 102 and 106:** a press uses its icon up, and an operator's own combo may light it (docs/design/timeline.md "A
   press uses its icon up"). It leaves more presses without an icon (items 11 to 13), 17 more in the hold-outs, where a used
   icon is pressed again only in 2 of 75 cases, too: errors of ours that the open window hid.
   **Round 95 (the journal entry "Round 95"): the late cooldowns are Tower 25's rate and, by elimination, the log's
   placement; one case (4d60) is unexplained** (scripts/probes/timing/cooldown-ends.ts over every combo cooldown of the
   development logs; Wulfgard and Typhoeus left out, Tower 25 apart: item 4). By the press that SET the cooldown:

   | around the first press | cooldowns | next press > 0.1 s before our end | best constant for our end |
   |---|---|---|---|
   | no teammate's stop | 475 | 2 | 0.1 s later (+0.2: none) |
   | its cast event before its placed start | 61 | 0 | 0.2 s sooner (+4.1) |
   | a teammate's stop | 604 | 11 | 0.4 s sooner (+14.2) |

   The 2 are 207f Rossi's seq2_timeout (item 4) and c7dd Si, 0.37 s, her landings batched. No error of the cooldown's
   was found on the 475 clean ones; the 11 sit where a stop can hold the first press's landing or its log line back, so
   by elimination that press was made earlier than the placement has it, which a simulation, pressing at its cast's
   frame, never meets. **Ruled out** on the clean ones (log-likelihood against ours): the cooldown
   running faster through ultimates' stops (×0.05 −3.2, ×0.1 −4.1, ×0.5 −23.2) or combos' (×0.1 −0.5, ×0.5 −20.4;
   ×0.05 has +11.0 from three cooldowns alone whose trigger lies a frame or two before our end), a cooldown 3% shorter
   (−5.2) or 5% (−18.1), a start-frame constant (a frame sooner −5.7, three −10.6).
   **Open, log-only: how late the press was placed.** The combo's cast event is a second clock. At its operator's usual
   lag no shift of our end helps; sooner than usual (84 cooldowns, by a mean 0.48 s) the press moved earlier by just
   that scores best (+14.5), but all of it on one half of the logs (−0.1 and +14.6): not built. **Unexplained:** 4d60
   Arcane, 80.13 → 97.00 s; her attack 4's hits keep the first press at 79.72 s or later, so at most
   17.28 s for an 18 s cooldown, Liino's ultimate starting right after the press.
10. **A combo window under its operator's own ultimate** (round 71; the owner, 2026-12-19: Rossi's combo icon stays,
   greyed out, while she performs her ultimate; engine assumption `combo-window-ultimate`, docs/design/assumptions.md).
   **Ruled out:** a combo pressed inside the ultimate's cantCastSkill channel (153 of the 160 combos inside an
   operator's own ultimate's action start after it, the 7 others the placement's; Rossi's five at her frames
   165–216 of 311: the combo cuts the recovery, as the engine lets it); a check reason to hold her combo after her
   ultimate (ult_crit_damage reaches only her ultimate's own hits, all landed by frame 131: policydiag.ts
   ultimateBuffs). **Still possible:** the window's timer paused under the grey (`held`): two presses right after a
   channel fit it (d572 128.00 s Rossi, 8555 53.70 s Camille), four non-presses don't, and it makes 18 more
   development presses pass an older icon (Liino's 18 s channel mostly) and the unaided simulation −0.9 points.
   In-game: [test 140](in-game-tests.md#test-140). Round 94: the case arises in 1 of 573 logged ultimates (d572 57.00 s, not
   pressed: `runs`), so nothing hangs on it.
11. **Fixed (round 106): a combo pressed just before the operator's own ultimate was placed after it**
   (docs/design/data.md "A combo just before the operator's own ultimate"; ten casts of Wulfgard, Arcane and Si in 7
   development logs). One of them now comes 0.73 s before our cooldown's end (e989 62.06 s, Arcane; her event is at
   62.06 s too, so this is item 12's kind). The five without a second combo to check them by couldn't have been
   pressed after the stop, by the world time from its end to the combo's first hit:

   | Combo | World time there was | The hit needs after its press |
   | --- | --- | --- |
   | Arcane's seal, af7b, db87, e82d, e989 | 0 ms each | 500 ms |
   | Si's slashes, cb92 | 230 ms (the log is silent from 116.63 to 122.49 s, her event at its start) | 467 ms |

   That test alone would miss three of Wulfgard's five. **Still possible:** a7a7 49.50 s, his grenade landing 0.6 s
   before Si's ultimate resets the team's combos. **Unexplained:** b7b3, two seal hits of Arcane's (4.95 and 7.15 s, the
   second as her ultimate's stop ends) for one combo event.

   **Fixed (round 128): the ultimate's stop holds what its own operator has thrown** (docs/design/timeline.md "What an
   operator has thrown under their own stop"), in both engines; until then a simulation had those hits up to two
   seconds early. The placement needed no change: `beforeOwnUltimate` already starts such casts before the ultimate.
   Tried beside it and dropped: a cut tail's landings outliving their cast
   (docs/tried/2026-12-25-tail-cut-outlives-cast.diff) and the tail guards by the unheld frame
   (docs/tried/2026-12-25-tail-guards-unheld.diff).
   **Still possible:** Laevatain's and Yvonne's combo hits come from a buff whose holder the files don't settle
   (targetSource 4 in a projectile's or an entity's own file), so they still go on inside their own ultimate.
12. **Combo cooldowns that end too late in the replay: the placement's error, not the cooldown's** (round 143). The end
   of a cooldown whose press has no teammate's stop beside it is right: 486 cooldowns ask for no shift (2 pressed
   early), whichever clock or start is tried (item 9). Beside a teammate's stop 609 ask for 0.4 s sooner (10 pressed
   early), because the log can't say when that press was made: dated by its cast event instead of its hits it takes most
   of that away. A simulation presses at its cast's frame and never meets it. Si's combos were one part of it, placed 8
   frames late until round 143. Worth nothing consistent either: the example teams with every such end sooner by those
   amounts move by −1.7 to +1.9%, with either sign (every combo cooldown 0.4 s shorter: −0.9 to +3.1%).
13. **3aa6: Zhuang Fangyi's battle skill** is logged at 40.41 s and placed at 42.89 s; Arclight's combo at 41.30 s has
   no trigger without it (round 102). Not looked into.
14. **Kit jumps judged at the cast's start that an earlier hit of the same skill can change**: none but Rossi's, fixed
   in round 77 (round 134: the data sets the flag the others' jumps read on frame 0, Wulfgard's, Arclight's and both
   of Laevatain's, and Ardelia's is her potential; Mi Fu's reads the enemy's Super Armor on frame 7, which only a
   Stagger changes. In the logs all 13 of Wulfgard's shots at a reaction had the additional shot and none of the 3
   others, one of which made a Combustion itself, 4e36 60.76 s). `efsim kit` says when a jump's `if` is judged.
15. **Rules marked [ASSUMED] that no reading names** (round 110's triage: 34 lines of docs/engine-rules.md, 29 of
   docs/combat-mechanics.md, less those with a reading or an old tag): nobody doubted them, so `efsim assumptions`
   doesn't list them and no round checks them. K20, "an own combo doesn't open its own window", was wrong for Kay and
   hid behind another reading for 50 rounds. Put the tags right, then check the rest against the logs one at a time,
   those a simulation meets often first: A12 (a reapplied reaction takes the new level), K6 (when a skill's SP
   arrives), K35 and T16 (the order inside a frame), K21, C4.
16. **Two Si combos the unaided simulation can't press** (round 106; until then it pressed used icons there, so the two
   fights got worse: c7dd −24.2 → −35.9%, 6a02 −28.1 → −39.5%). Si's icon needs an infliction used up or a reaction, and
   the simulation has no Cryst left for either: Arcane's Corrosion before it comes late and takes the new Cryst too.
   - c7dd 42.93 s: Rossi's combo 3 uses up two Cryst at 40.03 s in the log. The simulation's Corrosion came at 34.83 s
     and not at 32.47 s, so her combo finds none.
   - 6a02 38.33 s: Gilberta's ultimate makes a Corrosion at 37.67 s in the log. The simulation's one before it came at
     29.63 s and not at 28.50 s, so her Nature finds nothing to react with.
17. **Combos the logs press without an icon by our rules: the log's dating, not a rule** (round 146). 1458 combo presses
   of 90 logs, 100 without a lit icon. Left out: Tower 25's 218, 55 of fights read per target, 38 of icons only an
   enemy's attack lights, which no log records. `node scripts/probes/timing/shut-icons.ts --from <rows>`, `--list`:

   | What lies around the press | presses | what it is |
   | --- | --- | --- |
   | the opener is logged just after the press | 51 | dating: the log writes them at one moment |
   | a trigger inside our cooldown, less than 6 s before | 35 | dating: mostly the combo's previous press, placed late |
   | the icon ran out up to 2 s before | 8 | six by at most 0.2 s; Typhoeus's two by 0.7 and 1.1 s |
   | nothing near | 6 | four known, two unexplained |

   - **The same moment.** Hits held by a slow-down reach the log together. The opener's comes a median 0.43 s after the
     placed press; where the combo has a cast event of its own, 15 of 19 stand within a frame and a half of the opener's.
     Many operators and kinds of opener, none gathered.
   - **The cooldown.** Ours ends where the game's does. Triggers followed by a press within 1.5 s, by their seconds from
     our end (`cooldown-ends.ts report`):

     | around the press that set the cooldown | −3 to −1.5 | −1.5 to −0.5 | −0.5 to −0.3 | −0.3 to 0 | 0 to 0.3 | 0.3 to 3 |
     | --- | --- | --- | --- | --- | --- | --- |
     | no teammate's stop | 0 of 44 | 1 of 26 | 1 of 4 | 6 of 16 | 8 of 13 | 93 of 117 |
     | a teammate's stop | 1 of 61 | 13 of 42 | 4 of 7 | 6 of 9 | 21 of 27 | 99 of 124 |

     Without a stop it is an edge, a few tenths of a second wide. With one it has a tail to one side: that press was made
     up to 1.5 s before we place it. 23 of the 35 have such a stop, 8 of the other 12 a trigger at most 0.4 s before
     the end. **That speaks against a grace** at the cooldown's end: without a stop only 6 of the 16
     triggers in its last 0.3 s were pressed, where an ordinary icon is four times in five.
   - **The icon's 6 s stand.** Presses on one icon thin out evenly to its end, 4 in the last half second; past it six
     within 0.2 s, each with a stop or a hidden hold inside the icon's life, then Typhoeus's two (00ae 54.97 s, inside by
     its cast event, and fc63 35.97 s: item 5). The files have no other length and nothing that holds its clock.
   - **No opener is missing.** The six with nothing near are of six operators. Known: 1cd1 10.33 s Ardelia (no hit
     logged before), 3aa6 41.30 s Arclight (item 13), 4aa7 90.17 s Mimino ([test 137](in-game-tests.md#test-137)), 458b
     87.47 s Akekuri (the Stagger that lights her icon is set from the log's list, and that raises no event).
     **Unexplained:** 1a77 72.30 s Si, 4d60 36.20 s Zhuang Fangyi.
   - **Still possible:** the clock of an icon held a few frames more through a slow-down's end (worth nothing to a team);
     c779 42.20 s, Wulfgard's press at his cooldown's end, 1.4 s after the trigger, the one case a kept trigger would fit
     better; whether Si's ultimate resets his combo before or after his grenade lights it (8056 29.80 s, a7a7 49.50 s).

The simulation's own gaps (the README's opening shield) were not looked into; the owner's team's examples still
play (`npm run smoke`).

**The rules lists under `queue`:** fixed in round 57 (the lists, docs/journal/2026-12-07-04-round-57-agent-b-the-owner-s-teams-under-the-oldest-first.md)
and round 59 (the `combo` cue reads the queue, checkRuleRun's false cut of Arcane's array:
docs/journal/2026-12-07-09-round-59-agent-c-the-rule-driver-under-the-oldest-first.md). **Still possible
(simulation only):** a sequence whose cue isn't its combo can still start behind an older icon (`efsim diagnose`
names it); whether the HUD shows which icon the key fires next is no log's question (a player who knows the
order sees it from when the icons came up). Ink Melt's zero-start loss under the new cue: fixed in round 61 (the
guided search's Ardelia battle skill first in the opener, from zero 64,285 → 68,159;
docs/journal/2026-12-08-04-round-61-agent-c-the-owner-s-teams-under-the-new-combo-cue.md); bare Wulfgard and Ardelia combos lose 5–10% there
(docs/tried/2026-12-07-ink-melt-bare-combos.diff; round 61: gated on SP below 100, −7.0% to −7.9%).

## Resources: do the replay's SP and ultimate energy allow the logged casts? (round 43, 2026-12-04; round 45)

Base 7a4a1cb. Journal: docs/journal/2026-12-04-15-round-43-resources-the-replay-s-sp-and-ultimate-energy.md. The
measure: `efsim zmdlogs resources <fixture…|--all>` (per caster the TOPUP casts and SP, the SP income by source; per
operator the later ultimates, those short of their cost and by how much, the least and median ratio of the bar plus
its overflow over the cost; `--json` a record per fight; development logs only), measure's "Ultimate energy the
replay lacked" line (the snapshots' describing `energy short` / `energy short casts` keys, hold-outs as sums), and
`node scripts/probes/resources/ultimates.ts` (one log's ultimates with their gains by source and the casts between).
A **later** ultimate is one after its operator's first in the fight: the start bar is unknown (a lack at a first
ultimate isn't a gain the kits miss).

- **Fixed: Arcane's bar after her second ultimate** (chr_0032_lizhiyan.json `ult2_ends_arcana`; the journal entry):
  ultimate_skill2's FinishBuffAdvanced at frames 0–3 ends Gloompurge Arcana (its energy block) at the cast; the kit
  kept it 10 s and blocked her gains. Arcane's later ultimates short 11 → 2; development 22 short later ultimates,
  672 energy → 13, 475 (`zmdlogs resources --all`); no verdict moved anywhere; measure (b7c3263 against 4220696):
  development 21 casts / 641 → 13 / 474, hold-outs 10 casts / 405 → 6 / 300 (sums). In-game test 32
  is decided by it.
- **SP** (unchanged this round): 17 TOPUP casts, 290 SP in 11 development fights, every one a battle skill; measure:
  development 5 logs / 6 casts / 85 SP, targets 1 / 3 / 116 (9c6e), earlier 2 / 5 / 79, verified 2 / 2 / 10,
  hold-outs 1 log / 37 SP. The cases are "Team SP" below. Looked at once more: c3c7 40.60–54.57 s (Si 100, Xaihi
  15.7 short, Si 15, Last Rite 21.6): only regeneration between the spends; the teammates' Final Strikes there
  (Xaihi's attack 4, Ardelia's) grant `atb` only when controlled in the data.
- **Ruled out:** the team rate (0.065 energy per natural SP spent, rules.ts ENERGY) or the kits' gains running
  generally high or low: the least ratio over the later presses is 1.00–1.05 for Liino, Camille, Alesh (1.01 at all
  13 of a9d7's), Pogranichnik, Akekuri, Arclight, Lifeng, Snowshine, the male Endministrator: players press right at
  the replay's full bar (a gain much too high would put every press above 1; one too low would make them short).
  The nine energy SKIPs (2ca3, 9c6e, 9d9b, d774) are hitless presses of Liino's ultimate inferred from the listing
  (`hitless-presses`), 13–16 energy short: whether those presses happened at all is the inference's question.

- **Fixed (round 45): the Si boss's revival** (docs/journal/2026-12-04-18-round-45-resources-the-si-boss-s-revival-and-a-boss-rush-s.md):
  its passive (eny_0134_jsspsi_passive_phase_ctrl) sends the level `bossturn` at HP ≤ 1, and the logs show every
  operator's bar full by its return (EnemyData.revival, stageRules.ts loadRevivals; the replay's log event at the
  boss's return, stage.ts fixtureRevivals). The other seven Si fights were short of nothing because their
  bars were full already when the first life ended (54–135 s in, the ultimates held through the stretch and pressed
  1–16 s after the return at a full bar, at the base too: `node scripts/probes/resources/ultimates.ts` over
  them), so a refill gives them
  nothing; 3f78's and 4a64's first lives ended at 22.7 and 29.2 s, their bars just spent. **The level's script**
  (round 46: Json/LevelScriptData/dung02_bdg007/*, fetched; `efsim gamedata enemy 3f78` prints it): on `bossturn`
  (files 54200010001–3, one handler) a cutscene with a teleport (cutscene_e12m5_2), the boss's
  buff_eny_0134_jsspsi_second (a heal, its Stagger recovered, super armor), its position reset; on the cutscene's exit
  ResetComboSkill and SetAtbValue with `_setToInitValue` (the team's SP set to its initial value, not filled). **Ruled
  out:** a level action giving ultimate energy (none of the script's does): the bars' refill stays read from the
  logs. **Still possible:** the cutscene's or the teleport's own handling refills the bars (no data shows it); SP
  set to the fight's start value (fixed in round 47, below); the combo skills' cooldowns reset (modelled in round 47,
  not decided: below).
- **Fixed (round 47): the level script's answer, the team's SP set and the combos reset**
  (docs/journal/2026-12-05-02-round-47-stage-events-and-resources-the-si-boss-s-revival-as.md): EnemyData.revival.level
  (stageRules.ts loadRevivals from levelScript.ts levelScriptSignals' LevelSignalHandler.team; engine resources.ts
  levelRevivalAnswer), the replay's log event the frame after the life's end (replaysteps.ts revivalEvents), a
  simulation's enemy action `revival` with the refill. 3f78's 2 TOPUPs (20 SP) gone, no other Si fight short; measure
  (44c69e3 against 735acfc): no log's verdicts moved in any group, SP short development 5 logs / 6 casts / 85 → 4 / 4 /
  65, hold-outs unchanged. **The exit's time** isn't in the export (the cutscene's length) or the log (nothing logged
  in the stretch but the team's presses): the presses 4.2 s (4a64's Si at 33.33 s), 11.1 s (0c14) and 13.9 s (8056)
  after the life's end put it that early. **Ruled out:** the set at the boss's return (the frame before its first
  hit): five of the nine fights short, 213 SP in 9 casts
  (docs/tried/2026-12-05-revival-level-answer-at-return.diff). **Not decided by any log: what ResetComboSkill
  resets** (the action has no argument): no combo cooldown runs and no window is open at any of the nine returns
  (every stretch, 19.9–33.4 s, outlasts every cooldown of their teams), so the reset moves no replay; the engine reads
  it as the fight's start (cooldowns over, windows shut), which only a simulation without the stretch reads (in-game
  test 122).
- **Fixed (round 45): the start bar** (the same entry): full on every boss-rush stage (the logs: 98 of 103 first
  ultimates short at a start at 0, 16 under 5% of the cost) and Tower 19 (its text), 0 elsewhere (21 of 208 short,
  all by under a third but the two Endministrators'); GameData.stageEnergy, stage.ts fixtureStartEnergy. Both
  together (`zmdlogs resources --all`, 100 development fights): first ultimates short 132 by 9492 energy → 19 by
  268, later ones 13 by 475 → 6 by 226. Measure (194c7a7 against 19e74c0): no log's verdicts moved in any
  group; energy short development 7 logs / 13 casts / 474 → 5 / 6 / 225, hold-outs 3 / 6 / 300 unchanged. A full
  start bar let the hitless-press inference make a Liino press beside her placed ultimate (verified dbae, plain
  68 → 45): replayrun.ts inferredPress now refuses a press whose evidence a placed cast of its skill explains.

- **Fixed (round 51): team energy from a spawned entity outlives a cut of its cast**
  (docs/journal/2026-12-06-03-round-51-energy-team-energy-from-a-spawned-entity-outlives-a.md): buff_common_obtain_ultimate_sp sits in the file of an entity the battle skill spawns (Arcane's
  normal_skill_abilityrange2 at frame 0, Laevatain's Magma Fragment at 4, Si's normal_skill_abilityrange_1 at 9), so
  compileSkill marks it `detached`; the three kits' explicit teamEnergy had dropped the flag (kitMatch compares frame
  and ratio only). fc63 35.56 s: Arcane's combo cut her battle skill at frame ~10 and the team's frame-20 grant was
  lost; the three first ultimates after it (Arcane 38.23 s, Gilberta 39.93 s, Perlica 41.77 s, short 11.0, 8.3, 7.4)
  are paid. `zmdlogs resources --all` (100 development fights, against fe7c1b7's kept records): first ultimates short
  19 by 261 → 16 by 234, later 7 by 226 unchanged; only fc63's bars moved (Laevatain's and Si's change no log: no cut
  falls between their spawn and the grant). Measure (eeba3bd against fe7c1b7): no log's verdicts moved in any group,
  energy short unchanged. `node scripts/probes/resources/team-energy-detached.ts --flagged` lists the rest: Xaihi's
  and Last Rite's battle skills (their spawned buff ends with the next skill, finishWithNextSkillIfNotInherited: not
  detached), Whiten's and Camille's (at the launch frame: moot).
- **Bias (round 51):** no operator short in every fight. Per operator the least ratio of bar plus overflow over cost
  over the later presses (`node scripts/probes/resources/energy-bias.ts` over `zmdlogs resources --all --json`) is
  0.98–1.08 for 19 of 29 operators; below 1 only at the cases below (the virtual Endministrator 0.37, Laevatain 0.63,
  Gilberta 0.82, Arcane 0.99, Perlica 0.98). Upper bounds of a gain the kits overstate (a player may hold the bar):
  Wulfgard 1.18 (efficiency 1.59: Qingbo gloves and armour, Redeemer Seal), Xaihi 1.19, Last Rite 1.17, Zhuang
  Fangyi 1.13 (her strike hits alone give the 240), Tangtang 1.10.
- **Ruled out (round 51):** the later shorts by a mechanism of the energy: each is a placement or a Twilight length
  (below), but 9090's and 9847's ~1-energy ones. **Not adopted:** natural SP spent before returned SP (casting.ts; no
  data decides the order): no verdict moved, energy short development 6 casts / 225 → 4 / 220 (those two paid),
  hold-outs 5 / 250 → 5 / 245, earlier +1 (04d4, 2 energy) (docs/tried/2026-12-06-natural-sp-first.diff).

**Still possible** (the later ultimates still short, by size):
- **f00d's Laevatain at 115.43 s** (189 of 300): the replay's Twilight runs to 89.10 s (show_weapon, the energy
  block, to 90.20 s) while her first plain cast is at 88.03 s (FORCED: the replay still has Twilight on), so her
  89.83 s empowered extra hit's 116 energy is blocked; through it the press is affordable (305 of 300). Here the
  replay's Twilight is ≥1.1 s too long, the opposite of the seven closed windows of in-game test 21 (the game's
  longer by 0.1–4.6 s): which of its holds (the combo's +1.9 s at 73.53 s, Arcane's ultimate_skill2 +50 frames at
  79.20 s, others' stops) the game doesn't count here is the Twilight model's question ("Laevatain's Twilight runs
  longer than its model"), not the energy's. **Round 53:** no rule of which stops hold Twilight fits it with the
  other windows (that section's round-53 survey): f00d is the short end of a ±1.5 s scatter around the model.
  **Round 55:** on Twilight's own clock (`zmdlogs gating --kit-buff chr_0016_laevat:twilight --all --long`) f00d's
  window brackets its duration at (12.80, 13.93] s, 9c0b's 2.9 s at (19.30, 19.90]: no kit duration fits both, so
  no kit change (that section's round-55 paragraph).
- **2ffa's Endministrator (endminf, the virtual roster entry)** at 35.20 and 52.13 s (34.0 and 29.5 of 80): her
  replay-only ultimate hits (a placement case, "The placement cases the one-sided rounds left"). Round 47: her first
  at 12.03 s too, and c703's male Endministrator's at 1.83 s (6.5 of 80) is placed from a `buff_common_originum_frozen`
  hit (3.50 s, the crystals' shatter, which his combo's crystals give) taken as the ultimate's frame-50 hit (`zmdlogs
  casts c703`): placement, not a start bar; 85b2 on the same stage (Tower 24) has its Endministrator's first
  ultimate at a full bar after 43 s. Round 51: without her first two (placed from originum_frozen hits) the 52.13 s
  press has 81.2 of 80: the placement's, not a gain's.
- **fc63's Gilberta at 84.23 s** (74.2 of 90): her combo hit's 18 energy lands at 84.25 s, after the ultimate placed
  at 84.23/84.24 s; the ultimate's frame-60 hit at 87.91 s puts the press at 84.18 s at the latest (round 51): 1–2
  frames of placement. 9090's and 4a64's Arcane at 98.9 of 100, 9847's Perlica 66.6 of 68: small, no mechanism shows.
- **A pre-fight press's resources** (round 51): replayrun.ts withCastBeforeLog keeps a beforeLog cast's buffs and
  pending actions but not its SP spend or the team energy it gave before frame 0 (by design: "the log shows none of
  them"). 25db's and e30b's Xaihi battle skill at −1.27 s: e30b's Arcane's first ultimate has 92.5 of 100, and that
  cast's 13.1 team energy pays it; 25db's Gilberta stays 6.4 short with it. First ultimates only (the start bar is
  unknown): weak evidence, not changed.
- **Wulfgard's gain up to 18% high** (`zmdlogs resources`' "Full long before every press"): his six later presses
  (1a77, 458b, 8056) at 1.18–1.88, on a cadence of 60–77 s; players holding it is as likely. More logs decide it.
  Round 63: unchanged (1a77's 77.80 s press after 66.8 energy lost to a full bar; "Laevatain and Wulfgard, round 63").
- **The first ultimates left short at a start at 0** (round 45): 2ffa's and c703's Endministrators at Tower 24
  (placement, round 47: above), c4f3's Whiten at 5.23 s (45.2 of 63), the rest at 0.70–0.99 of the cost after 30 s or
  more. **indie_hard032_s's two** (round 47; `resources --by-stage`'s only high-difficulty shorts): 1cd1's Liino at
  35.37 s (125.7 of 136) and 9555's Last Rite at 69.73 s (233 of 240), late presses, not a start's sign (the other
  three first ultimates there and Hard's other 34 aren't short). **Ruled out:** a stage mechanism in the data: the
  stage has no paramList; its Max SP 400 and the Woodcraft Wanderers' 200 SP are text only, give no energy of their
  own (the energy from SP is the casts' spends, the same either way), and the log records no hit on a Wanderer.
  Last Rite gains energy only from her kit (her combo's 40 + 15 per Cryo Infliction stack, chr_0026_lastrite.json
  `combo_energy`): her 63.07 s combo read 3 stacks (85), one more stack pays the press. **Fixed (round 49):**
  Arcane's touch adds the fourth Cryo stack at the shard's logged ms, and the trigger read the stacks in the
  action step, before every hit at its frame; it reads them after the frame's hits now (`afterHits`), 248 of 240
  (her 42 development combos: only this one and c28e 116.43 s, with no press after, have a Cryo landing at the read's
  frame; no verdict moved). Liino's: from her hits (82.7) and the team's spends (43.0), no lead.
- **A boss rush's starting SP** (round 47): three of the 27 development boss-rush fights have battle skills the
  replay's SP can't pay, the team's SP never at its cap before them (c3c7 40.60–54.57 s, 52 SP; 543f 35.70 s, 34 SP;
  b657 22.27 s, 12 SP), and a full start (300, as their ultimate bars) pays all three (`zmdlogs resources c3c7 543f
  b657 --assume sp-start=full`). Not adopted: the logs bound SP from below only, and other stages run as short (7 of
  73 fights); in-game test 123 asks.

**Next check:** `zmdlogs resources --all` after any kit change to a gain or a block; in-game tests 122 (the combo
reset) and 123 (a boss rush's SP start).

## Tangtang's and Pogranichnik's one-sided landings: what round 41 left (2026-12-04)

Base d8505f7; Tangtang's ten fights (b7b3, 2495, 6271, 7910, 94e2, 9c13, c28e, c627, c703, cb92) and Pogranichnik's.
Journal: docs/journal/2026-12-04-08-round-41-tangtang-a-detached-series-remainder-joins-its-cast.md.

- **Fixed: a detached series' remainder opened a new cast** (the journal entry; logcasts.ts placeWith, PlacedJoin
  `remainder`, its value fitting the cast's next slot: fitsNextSlot): 6271's twelfth riot spout at 69.16 s made a battle skill at 68.40 s with no logged shot, which spent
  her Whirlpool; cb92's 112.28 s battle skill's last 14 spouts (122.49–124.78 s, across three ultimates' stops) made
  one at 121.72 s; c28e's twelve riot spouts after her combo's stop (60.14–60.76 s) took the battle skill's spout2
  slots, a path it never took. Tangtang's one-sided shares over the ten fights (`zmdlogs totals --json`, summed): 25.8
  → 11.7%; the scoreboard's own one-sided 9.1 → 4.2%; 6271 plain 604 → 761, mismatch 187 → 24.
- **Riot spouts after a logged dive "0.3–5 s later in the log": the stops, not her kit** (round 121; 6271 62.33 and
  100.73 s, c703 45.56, 47.27 and 130.43 s, cb92 67.63 s, c28e 59.03 s). Where nobody's combo or ultimate stop lies
  between the dive and the spouts (b7b3, 2495, 7910, 94e2, 9c13, c627, c703 86.9 s) they are on their kit frames
  (18, 26, 34, …; median 0.00 s off, 0.01 s apart), which rules out the frames and the dive's trigger. In every late
  case the log has no hit of anyone between the last spout on time and the first late one (6271 62.04 → 62.93 → 63.63
  s and 100.37 → 101.19 s, c703 46.96 → 48.53 s and 130.17 → 131.33 s, cb92 67.41 → 68.68 s, c28e 59.20 → 60.14 s):
  a combo's slow-down, which holds the whole world 0.2–0.5 s longer than the replay's (three combos in a row in 6271:
  about 1.0 s), the known excess ("The enemy's clock" below); a hit due just before it is stamped in the batch after
  it, and the pairing by tick then reads up to 5 s. The unaided simulation's gap (`riot_spout2` 172 landings against
  36) was its own: seven of the logs' thirteen dives hit nothing, so no press of the check's stood for them; made since
  round 121 (unaided.ts divesBy), 161. **Still possible:** her combo's own 0.15 s layer-1 slow-down on herself
  and the entities she spawned (ignored by her combo's global one), not modelled: her spouts late 0.19–0.21 s in c28e
  and 0.11–0.18 s in cb92 after her own combo, two fights.
- **Positions, no rule:** 94e2 42.40–43.20 s (one logged spout of each pair, Ruan Yi rushing) and 7910 18.70–19.73 s
  (round 31's notes) stay undecided by the whiff rule (their only effect, the spout Susceptibility, a lane running
  from before); the battle-skill shots the replay lands with no bar step in the log (2495 1.43, 6271 83.36, 7910
  26.63, c627 4.70 and 54.96, c703 12.06 s) are whiffs by the rule.
- **4aa7 (Tower 19), Pogranichnik −23.3%, Lifeng −7.3%** (round 120): his first ultimate, before 18.99 s (the first
  Shieldguard's harass), hit nothing and has no cast event, so the replay never opens the banner: no harass at 19.00,
  19.50, 21.03 and 21.13 s, no Assault at 23.54 s (57,768), their Stagger, SP and Fervent Morale missing (round 121; the
  same in a9d7 at 97.97 and 99.78 s). The log check's alone: castassembly.ts castsFromTriggerHits infers only `beside`
  casts. The stretch 18.99–24.5 s reads ×1.12 to ×1.35 over the replay's on everyone's hits and ×2.0 on Lifeng's
  second slam at 20.37 s. **Still possible:** those follow from the missing banner too (Fervent Morale on the team, a
  Stagger sooner). **Next check:** his ultimate made at 18.99 s less the harass's 18 frames and its trigger, by hand.
- **Fixed: Pogranichnik's Decisive Assault 0.4–0.7 s late** — docs/journal/2026-12-24-14-round-121-a-link-pressed-for-on-its-hit-s-own-frame-the.md
  (what is left: "The placement cases the one-sided rounds left"). His harasses' early twins (7e19, 1b17, a9d7) are the combo slow-down hold (round 37 item 2); a9d7's 97.97 /
  99.78 s log-only harasses follow an unlogged second ultimate (castassembly.ts castsFromTriggerHits infers only
  `beside` casts). **Open: a8fc's four Cryst bursts** (−2.1%): inflicted by his battle skill at 36.98 s, due 37.98 s,
  logged at 41.33 s after his ultimate's stop (placed 38.57–41.07 s from its hit at frame 76; Si's attack 4 string
  logged at 37.98 then 40.58 s, so the world stopped about 0.6 s before the placed start); the replay's at 37.97 s.
  **Still possible:** the ultimate's stop starting at its press (a placement of the ultimate's start, the hold
  agents' files), the burst held by it; then 0.75 s after the world resumes is still unexplained.

## Several targets, round 41: f574's slots, kill twin and other target's triggers; a consumption per target (2026-12-04)

Base d8505f7; the six several-targets fights. Journal:
docs/journal/2026-12-04-10-round-41-several-targets-f574-s-slots-kill-twin-and-other.md.

- **f574 (−7.8%, the worst development fight): three causes fixed.** Its enemy is Woodcraft Slugs
  (eny_0129_slwood_hdg033, Hard 33's "Critters That Dig: Agony"), not the babyents the brief named (`efsim gamedata
  enemy f574`). Not a kill cap, shield or weakness behind the counted values: the counted values side with the log
  wherever the replay's cast and buffs are right. (1) 34.69 s, Lifeng's battle-skill slam on two slugs: its Knock Down
  on the fresh slug is a first Vulnerable stack, whose before-damage turbid_susceptibility the game ran there (the log
  lists his Physical Susceptibility and his set's DMG Dealt from 34.687 s); the replay ran before-damage triggers only
  on the first target (landing.ts, the other targets' loop). (2) Mi Fu's lone attack-4 landing on its cast's wrong slot
  (a cast whose key lands once: logcasts.ts realignByValue's lone-landing pass, the slot its value fits against the
  group's other casts' units). (3) 31.75 s, Mi Fu's attack 3 a flush after its final's kill on the next slug: a twin
  (twins.ts killLaterRule). f574 at ec0525e: plain 72 → 85, mismatch 25 → 23, damage −7.8 → −3.0%.
- **9c6e 94.32 s Typhoeus's burst on T7 (+26.7k): fixed.** Her Power Shot's arrow found Nature on one Wanderer and none
  on the other; each target's burst takes its own arrow's consumption (LandedHit.otherTargets `consumed`, read by
  enginecheck.ts atItsTarget): both bursts plain, 9c6e damage +1.6 → +0.8%. It costs e2db −0.2 → −2.6% (plain 200 →
  199), an offset undone: the 32.33 s Power Shot's arrow hit both Rams (logged on T0 and T1), and its bursts are logged
  at 32.60 s on T0 (the kill, capped) and at 32.73 s with the consumption's ×1.3 (167,325) on the target the assignment
  calls T2, a third target it opened at the kill (Arcane's 32.60 s attack-4 hits fit no live target's units) for the
  Ram it called T1 until 32.58 s (T1 350,773 with no kill, then T2 from 32.60 s to its 33.88 s kill, 452,273). The
  replay's T2 has no Nature, so its burst reads without the bonus; until now it read T0's consumption.
- **The batch order's next rule (forced reaction first): measured, dropped.** The flip probe at d8505f7 (466 frames, 57
  decided): forced reaction first right 11, wrong 3; as FIRST_IN_FRAME variants each was worse on the development logs
  and level on the hold-outs (docs/tried/2026-12-04-first-in-frame-forced.diff, …-consumer-forced.diff).

**Ruled out:** f574's error as a kill cap or a number shield behind the counted values (above: each fixed part was a
placement or a trigger); a static forced-reaction tier in a frame's order (above).

**Still possible:**
- f574 22.03 s, Chen's combo and its Lift on T1 ×1.209 / ×1.101 above the replay (fallback): Shadowless (P1, DMG Dealt
  +0.2 below half HP) read per target would give about ×1.107 (replayrun.ts loggedEnemyHp is one HP fraction for the
  fight); the rest (×1.09) unexplained.
- f574 35.68 s, Chen's combo on the slug its Lift kills: ×1.3 on the breaking hit (Stagger read at the break) against
  4,348 on the other (capped).
- f574 30.71 s, Lifeng's ultimate entity and talent 2 on T4 ×1.30: unexplained (the check drops his Physical
  Susceptibility there, the listing thins out).
- f574 33.30–42.84 s, Chen's hits ×0.98 then ×0.94: the replay holds Slashing Edge 3–4 layers and Æthertech 4 where the
  listing has none (`zmdlogs hits f574 --layers chr_0005_chen:slashing_edge`: implied 2.6–2.9; `suit_poise01.dmg`:
  implied 2.4–3.5); `clock --kit-buff … --by-damage` decides no end (the layers' refresh, in-game test 62).
- e2db's third target at the 32.60 s kill (above): the assignment opens a target for Arcane's attack-4 hits that fit
  no live target's units (T1 read without wpn_funnel_0016's will_burst and will_susc from its earlier hits). Ruled
  out as a fixture field: `fromStart` (no more than two targets in all, the stage's two Rams) gives e2db plain 199 →
  203, −2.6 → +2.1%, but aff7 plain 270 → 148 (scratch measure --logs aff7,e2db, round 41), so it isn't the rule.
  Next: why T1's units were decided off (`zmdlogs targets e2db`, `casts --choices`), an assignment that searches.
- f574's assignment: each slug's sum against `severalTargets.hp` (132,072) is off for several targets; it hardly moves
  the counted values, but could constrain the assignment (targets.ts assignTargets reads no HP).
- 6339 29.26 s Laevatain's combo `if` on T5 (lead 2, unchanged): the slug number shield's
  buff_common_eny_numshield has a −9999 ProdCalcZone modifier and 7 applyTags whose meaning the local data doesn't
  give: which statuses a shielded slug takes needs `Json/GameplayConfig/GameplayTagPredefineTable*` and
  `Json/GameplayConfig/ForbidByGameplayTagTable*` (both fetched since; unread for this).

## Several targets, round 38: Power Shots without a burst, recorded bursts on two slugs, the per-hit whiff test (2026-12-03)

Base 778220a; the six several-targets fights (6339, 7b54, 9c6e, f574, aff7, e2db). Journal:
docs/journal/2026-12-03-13-round-38-several-targets-missed-shots-for-spent-arrows-a.md.

- **9c6e 77.36 s Typhoeus Power Shot burst (9.7% of the fight): fixed** (the journal entry): her 2nd and 3rd shots
  in the 63.34–67.64 s kill gap hit nothing and used their Hunting Arrows (replayrun.ts spentNeed, missed casts for a
  spent stack; 9c6e damage 10.7 → 0.3%). Her other logs: scripts/probes/typhoeus/power-without-burst.ts lists every
  Power Shot whose burst the log lacks; the one left is 543f 46.73 s (below).
- **6339 19.91 s Si Inksoul burst twin (5.8%): fixed** (the journal entry): one recorded burst on two slugs takes one
  landing (landingpairs.ts recordedTwins) and counts per logged hit (enginecheck.ts fightTotals). 6339's damage −0.3 →
  +6.1% (with main's round-38 record values): the log-only twin had offset the replay-only landings below.
- **The per-hit whiff test** (the owner, 2026-12-03: a replay-only hit is a whiff only when the effects its kit
  attaches to it are absent from the log; present, it landed and only its damage line is missing; no testable effect
  of its own, undecided). Over the five fights' replay-only rows after both fixes (scratch tabulation of `zmdlogs
  totals --json`, the kit's own effects per hit, the logged Stagger bars and listings near it): **whiff 0** in every
  fight; landed 7b54 1 row (0.65%: Laevatain's 46.47 s Final Strike, whose 18 Stagger shows on two slugs' bars, 60 →
  42 before Si's 48.06 s kills) and 9c6e 1 row (0.04%: Liino's 4.13 s battle-skill hit, her ATK buff listed since
  4.159 s); undecided 6339 14 rows (6.25%), 7b54 6 (6.18%), 9c6e 43 (2.29%), aff7 13 (0.56%), e2db 17 (2.01%); f574
  none. Most have no own effect (Typhoeus's arrow waves and volleys, Laevatain's dots, Camille's explosions), or only
  SP or energy (unlogged), or Stagger on a fight that logs no bar on any target they could be on (6339 after 32.16 s:
  not even the 35.70 s empowered hit carries one). So no hit supports a whiff exemption (an UnquantifiedReason): the
  landed ones match Hard 33's number shields (a shielded slug takes the hit's effects at 0 damage, unlogged; Tower 19's
  bigents above: an Artful Intent burst logged at 1), the replay assumption shielded-targets' case, not a miss.

**Ruled out:** a whiff reason for the slug fights' replay-only hits (above: none passes the test); 7b54 25.77 s Inksoul
burst (3.7%) as an Inksoul from the 16.36 s kills alone: with it gone (docs/tried/2026-12-03-debuff-reader-death-target.diff)
the 24.81 s hitless press is Move 2, which pulls the Inksoul anyway, and 6339's logged burst was lost.

**Still possible:**
- Fixed (round 39, docs/journal/2026-12-04-05-round-39-several-targets-a-record-on-its-carriers-shots-that.md): 7b54
  25.77 s Si's Inksoul burst, its record read on the Artful Intent's carriers (targets.ts onRecordCarriers; 7b54
  +8.6 → +4.9%). Still possible: 6339's counted burst (about 67.8k against the logged 60,940): its record moves T0 →
  T1 → T3 at each carrier's death (T3's logged hits 312,552 against the 304,700 the burst implies), the hand-over
  target at a death a guess (the next landing's first live target).
- 6339 32.97 s Laevatain's battle-skill explosion and its ten dots (4.3%), her 35.70 s empowered hit logged: every
  other empowered hit in 29 logs has its explosion and dots logged before it (scratch laev-emp tabulation); a shielded
  slug under the entity or the 31.62 s kill leaving nothing under it. Undecided by the whiff test.
- 6339 29.26 s Laevatain's combo hit (log-only 1.9%, the killing blow, 77,475 uncapped): its kit `if` (Combustion or
  Corrosion on its target) fails on T5, the slug it kills. The replay's only Combustion before it is the 24.02 s
  empowered hit's forced one on T4, which dies at that ms (`zmdlogs statuses 6339`). That hit is logged once (the
  kill); an area hit that also reached a shielded T5 would put Combustion there at 0 damage, unlogged. The smallest
  differing state: T5's Combustion at 29.26 s. Mechanism: a landing's statuses on every target it reaches, shielded
  ones included (the shielded-targets reading's per-target half). Round 39, against it: 6339 logs no Combustion tick
  at all (scratch tabulation of burning ticks after each empowered hit, every log: 7b54's forced Combustion ticked
  once and stopped), while T5 was hit from 24.55 to 29.26 s, where a Combustion would tick about 7 times at P5;
  Burning's BuffData snapshots ATK only (takeAtkSnapshot), so a shield reads at the tick, and a 0 tick isn't logged.
  So a Combustion on T5 is possible only as one whose ticks the shield zeroed; a Corrosion there has no log trace
  either. The slugs' own data (`Json/BuffData/buff_eny_0128_babyents*` and `buff_cc_eny_0128_babyents*`, the SkillData `eny_0128*`, not fetched: `node
  scripts/data-ls.ts eny_0128`) is unread. Not built.
- 6339 10.93 / 11.03 s Si combo slashes (1.4%), 29.73 s Camille explosion (0.5%): no own effect.
- 7b54 39.23–42.53 s Combustion ticks (2.05%) on the slug hit at 37.75 s; 33.90 s Camille explosion (0.42%).
- Fixed (round 39, the journal entry above): 9c6e 78.88–94.97 s, Typhoeus's hits 11–18% low. Her hover's shots in
  the 63.34–67.64 s kill gap hit the Wanderer left there (targets.ts gapsWithTargetsLeft with the assignment;
  replayrun.ts spent `landed`): their bursts gave the four Arts DMG layers the log lists from 64.71 s and her Signs
  (73.95 s four layers; the 77.70 s combo 6 → 8 Signs). 9c6e plain 311 → 356, mismatch 39 → 19, mean |per-hit error|
  3.96 → 2.14%, damage +0.3 → +1.6%: an offset undone, the low hits had offset the 94.32 s burst on T7 (counted
  115,862, logged 89,125, ×1/1.3: its arrow's ×1.3 when it consumed a Nature stack, which T7 didn't have and T8 did;
  per-target consumption, still possible) and Ardelia's 75.10 s bomb (+6.0k).
- Fixed: 9c6e 94.32 s Typhoeus's burst on T7, a consumption per target (round 41 several targets above).
- The replay's Signs short of 8 at 9c6e's 53.47 s combo (7) and 543f's 43.17 s (7): fractional arrows (543f 46.73 s:
  replay plain shot, log Power Shot). Round 39's landed shots moved only 9c6e's 77.70 s (6 → 8).
- aff7 / e2db: the assignment puts the first Ram's early hits (T0, 2.75–44.72 s, no kill) apart from the second's
  after the 23.19 s kill (T2), where two Rams make T0 and T2 one; fromStart read 233 plain against 259. An assignment
  that searches over the kill's two choices is not built.
- 9c6e 76.40 s battle-skill cancel: Typhoeus's attack-4 volleys after it (5 × 0.09%) land as detached hits without
  `launch`: an engine question (casting), not a several-targets one.

## The bigents' opening number shield: what round 38 left (2026-12-03)

Fixed for the log check: the opening's landings deal 0 and the shield's 20 SP come at the log's first hit
(`EnemyData.openingShield` from the born buff, stageRules.ts loadOpeningShields: Gloomwald's Rage 5 stacks, Tower 19's
showhp_tower019 3 (its `shieldstack 3` now read), Hard 32's showhp_hdg032 4; 9c0b +0.7 → +0.2%, b657 +0.4 → +0.3% (its SP shortfall 32 → 12);
9847, db87 and 1cd1 0.1–0.4% more under, the replay-only openers having offset their errors) —
docs/journal/2026-12-03-12-round-38-stages-recorded-bursts-valued-as-counted-the.md. Tower 19's stacks are
the game version's: 1.6's DungeonTable says shieldstack 5 and 1.6's compiled shield holds 5 (the four 1.6 fights
489c, 9847, 9c0b, db87), 1.7's says 3 and holds 3; round 49's "1.6 replays 5 where the game had 3" was stagereads.ts
pairing the newest table with 1.6's data, fixed in friction round 50 (the round-49-categories report point 1).

**The rule (BuffData buff_eny_0127*, fetched for round 38 in 60404b2):** the count buff (buff_eny_0127_bigents_numshield, _numshield via
showhp_tower019, _numshield_hdg032) creates buff_common_eny_numshield (−9999 in the product zone: every hit deals 0)
and loses one stack per cast id of a battle skill, combo or ultimate that hits (decorate mask 8960) and per Final
Strike of the controlled operator (2097152); at 0, buff_common_enemy_numshield_zero gives 20 natural SP and
buff_common_mini_poise_break_bigents interrupts the boss. The owner confirmed the basic attacks' part in game
(in-game test 120, 2026-12-03): of the basic attacks, only the Final Strike takes a stack. Per cast or per hit for a
skill is still the test's open half. The owner remembers Typhoeus's hovering arrows taking one stack each (five
with a full set); this boss's data has no path for them (enhanced basic attacks, decorate 128), only the slugs'
shields do (per hit, gated on buff_chr_0034_typhoea_selfstory_markbuff, which no fetched file gives): test 120's
notes; 1cd1 doesn't decide it.

**Still possible:**

1. The shield's end inside the log. The log check ends it at the log's first hit, since the log can't count it: db87
   (one Camille ultimate before it) and 9c0b (Si's ultimate, Camille's combo: two) show fewer casts than stacks, so
   the rest are Final Strikes the export never lists (a Final Strike's hit at 0 isn't logged), or the boss's spawn
   skill (buff_eny_0127_bigents_skill_spawn) holds the opening apart. Next: a simulation's count (casts and Final
   Strikes) against the four fights' first logged hit.
2. 489c: Si's battle-skill presses at 5.13 and 5.53 s stay SKIPped (`decisions --kind SKIP`: "its buff artful_intent
   isn't on past the log's end of it", "a press the log shows nothing of"), so Jade Vessel is missing from 5.96 to
   8.67 s; her presses at 38.30 and 67.27 s are SKIPped the same way with no shield, so the shield isn't the cause by
   itself (castassembly.ts `unseen`).
3. buff_common_mini_poise_break_bigents: a 6.7 s interrupt and a combo time dilation at 0, not modelled.
4. **Not modelled:** a simulation against eny_0127_bigents* deals its opening in full (the simulation doesn't read
   `openingShield`). The charging phases' shields (round 39): SkillData eny_0127_bigents_skill11 re-creates the
   number shield mid-fight (Hard 32's skill11_hdg032: 8 or 16 stacks, with global_buff_dung_atb_recoverspeed_hdg028),
   cast when the AI decides (aiconf_eny_0127*: in neither source), each zero giving the 20 SP and
   mini_poise_break_bigents again. The log check reads none, and none of the seven development fights shows one: a
   later shield's hits deal 0 and go unlogged, and their only hitless stretches over 3 s after the first hit are
   ultimates' stops (1cd1 34.39–37.97 s and 9847 50.47–53.53 s Liino's, 9555 69.59–72.69 s Last Rite's:
   scripts/probes/stages/bigents-gaps.ts). BuffData
   buff_abilityentity_eny_0127_bigents_skill05(_1) (fetched): skill05's spawned entities, each with its own HP (a
   share of Max HP) and a 3-stack shield, separate targets rather than a factor on the boss (not read).

## The hold-outs' stage fights: what round 53 found (2026-12-06)

Base 2c04861 (the scoreboard: hold-out stage fights 14, mean |damage error| 5.6%, mismatch 13.5%, plain 67.4%;
their kit fights 1.5%; the development stage fights 1.0%). The question: are the hold-outs' stage fights worse because
the development ones' stage rules are fitted per fight (a fixture's stageFactors, pauses, a scripted boss)?

**The census** (`efsim gamedata stages --census`, StageLoad.notRead through `gamedata enemy`, every development
fixture's hand-written stage fields; scratch census scripts over DungeonTable's high-difficulty, tower and boss-rush
stages):

| Kind | Fights | Data rule possible? |
|---|---|---|
| stageFactors, a break phase (Hard 11's ×0.1) | 8bca, c627, c6d8 | yes but its start: done (round 53, below) |
| stageFactors, an enrage skill (Hard 18) | 8915 | data already but the cast and the shield's end (the AI's; the data's count, read from the replay: tests/stage-factors.test.ts) |
| stageFactors, a guard window: Ruan Yi ×0.05 to a mini break | 94e2 (2 windows) | no: buff_eny_0081_ruanyi_P1_weakness_5 and the guard's buffs aren't fetched (Json/BuffData/buff_eny_0081*, Json/SkillData/eny_0081*); buff_common_mini_poise_break_ruanyi (fetched) creates the weakness at a Stagger node after HP and bar checks |
| stageFactors, a guard window: Tower 24's ×0.2 | f4d7 (3 windows; c703, 2495, 2de9 show it unwritten) | no: the boss's skills aren't fetched (Json/SkillData/eny_0075_lbroshan_*), and the guard is by where a hit comes from |
| pauses | 2ca3 | no: a whole-game pause, no stage text |
| SCRIPTED_ENEMIES / STAGE_ENEMIES (category only) | 94e2; 6339, 7b54, f574 | - |
| StageLoad.notRead | babyents ×3 variants, slwood ×2 (loadOpeningShields: is-hit paths) | the number shields of Hard 31–33, read by numberShield and the several-targets replay instead |
| unread stage params, development stages | none | - |
| unread stage params, every high-difficulty, tower and boss-rush stage | towers 1, 2, 3, 6, 8, 11, 14, 17, 18, 22, 23 (all three difficulties) | no development log on any; 1.7 added towers 21–26, and 22 (extra Stagger per skill hit: buff_tower_022_extra_poise_on_skill_dmg_hit, fetched), 23 (enemy HP per kill) and 26 have none |

**A hold-out against Hard 11, Hard 18 or Ruan Yi without its entry** would read ×10, ×2–×5 or ×20 on its phase's hits:
Hard 11's or Hard 18's would put one fight's error past +100% and the stage row's mean past 7%, so none is among the
hold-outs; Ruan Yi's two guards would add about +8% (94e2's guarded hits are 0.6% of its total, ×20). **Ruled out** as
the hold-outs' stage error: the per-fight stage factors of Hard 11 and Hard 18 (the arithmetic above).

**Where the hold-outs' stage error lives** (measure's new per-category line, kindLines, base 2c04861): every hold-out
cast tail is a stage fight's: stage fights' "cast tail" 2.66% of a fight's total (37 points summed over 14 fights,
about half the row's |error|), against the development stage fights' 0.01% and the earlier pending stage fights'
0.09%; "no cast" 1.53% (development stage 0.77%), "cast gap" 0.66% (0.22%). By flag (the new "· flag, its stage fights" line, OneSided
flags `away before|after|inside`): **all 2.45 of the 2.66% cast tail sits within 1 s before an away stretch's last
logged hit** (`cast tail · away before`), with 0.48% `no cast · away before`; the log-only side 0.22% `no landing ·
away after`. The development stage fights have 0.02% `cast gap · away` in all, the earlier ones 0.09% `cast tail · away
before`. The development cases: 3aa6 45.53 s (Zhuang Fangyi's ninth Empyrean strike, a frame before the Si boss's
life-ending hits at 45.568 s, which the replay lands on their frame 1367) and 94e2 45.47 s (Tangtang's spout2 before
Ruan Yi's 45.71 s stretch). **Ruled out:** the hidden holds across the stretch (engine assumption pause-holds `away`
and `none`: the hold-out stage row 5.6 → 5.6%, both; development 4d60 worse); the stretch's far side (`away after`
carries no replay-only share).

**Fixed in part (round 53, docs/journal/2026-12-06-08-round-53-stage-the-stage-fields-census-hard-11-s-phase-from.md):
the leaving edge** (enginecheck.ts LEAVING_EDGE_MS = KILL_EDGE_MS, 0.15 s before the stretch's last logged hit, under
enemy-away `absent`): hold-out stage fights' mean |damage error| 5.6 → 3.5%, nothing worse. 0.5 s (2.8%) and 1 s (2.6%)
not kept: a landing a whole step before the leaving hit, its cast's logged hits on both sides (94e2), is a whiff by
position, undecided under the owner's rule without an effect of its own (docs/tried/2026-12-06-leaving-edge-wide.diff).
**Still possible** for the rest of the `away before` share (about 0.9 of the 2.45 points, by the 1 s variant): the
landings' own kit effects absent from the log (the whiff rule, onesided.ts ownEffects; `zmdlogs totals --whiffs` on
the development cases first), a boss that turns untargetable before its last hit lands (a hit already in flight
logged after: 94e2's projhit_1 at 45.706 s), the replay's casts late by a step at a life's end.

**Still possible:** a stage the development logs don't cover (towers 22, 23, 26; the boss rushes against Nefarith,
the Trinity, the Pale Sentinel, the Blightshade miniboss) whose boss is out of reach in stretches shorter than an away
stretch (6 s) or behind a damage immunity (Hard 2's Heavy Sting α, Tower 26's undeadable Ethillu); Ruan Yi's guard
in a hold-out. **Next:** a log refresh that imports development logs of those stages (`zmdlogs candidates --version
1.7`), before any rule for them; the Ruan Yi and Tower 24 globs fetched for their guards.

## Stages that err one way: what round 38 found (2026-12-03)

The stage leads of round 38 (the stages agent), each fight against its stage's data (`efsim gamedata enemy
<fixture>`):

- **Hard 18 (8915, +6.5 → +1.1%):** fixed — the error was Si's three recorded bursts (Artful Intent: rate × what her
  record holds) valued from the replay's own damage, which has no stage factor (×0.5 and ×0.2 shields), not the
  shield: the totals now value a recorded burst from its record's landings as counted
  (docs/journal/2026-12-03-12-round-38-stages-recorded-bursts-valued-as-counted-the.md; f4d7 +1.5 → +0.1%; 0eef
  +1.1 → +2.1%, its burst closer, an offset undone; 9555 +2.8 → +3.7%, its 53.10 s burst carrying the matched
  over-predictions below; the six moved logs' 12 bursts: |error| 232k → 62k, 9 closer:
  scripts/probes/stages/recorded-bursts.ts). The shield's windows: the ×0.2 window's end is the data's rule
  (buff_eny_0082_hsbear_skill06_hdg018 ends after 5 + phase Arts Reactions or Physical Statuses on the boss; 8915's
  5th is the window's end, scripts/probes/stages/hard18-shield.ts), the ×0.05 window is the ×0.5 shield beside
  skill06's ratio_damagetaken −0.9. The windows are the enrage skill's since round 39
  (docs/journal/2026-12-04-03-round-39-stages-hard-18-s-shields-from-the-enrage-skill.md). **Still possible:** the
  cast's moment from the AI (aiconf_eny_0082_hsbear_hdg018, LevelScriptData indie_hdg018: in neither source), so a
  fixture's entry keeps the log's cast and end; a hold-out against this boss reads no enrage (none named); a second
  enrage after the 30 s cooldown (8915 ends first); the Vortices' layers (0 in 8915).
- **Hard 32 (1cd1 −2.6%, 9555 +3.7%):** kit errors, no stage mechanism: 1cd1's is Typhoeus's burst at 40.12 s (logged
  401,332, predicted 308,717; Liino's cosmovoice differs there); 9555's are Last Rite's combo bonus (87,039 against
  116,052) and Si's combo final (123,630 against 150,243), now carried into Si's burst. Its opening shield: above.
- **dung01_bossrush01_04 (11 fights, signed −1.2%):** three fights carry it: e82d −8.7% (Si's combo crit), 543f −5.2%
  (log-only Power Shot, Kay), 4e5e −3.3% (Rossi); the other eight within ±2.2%, no stage text. **Ruled out (round
  39):** a Rhodagn damage factor: his nine buffs (buff_eny_0051_rodin_*, fetched) change no damage on either side
  (skill13_dungeon's team aura is MoveSpeed −0.5, attributes 13 and 91; passiveskill a BGM signal below 10% HP;
  skill09 his own damage ticks); and a poise rule the replay lacks: recoverpoise ends a Stagger on any damage once
  his HP is at most 70% (RecoverFromPoiseBreak), SkillData eny_0051_rodin_changemodel refills the bar (BattlePhase2,
  RecoverPoiseAction) and ends recoverpoise, both of which the replay follows from the log's bars. **Still
  possible:** the three fights' kit errors above (not this lead's); changemodel's moment from his AI (aiconf_eny_0051:
  in neither source; in-game test 100), which only a simulation to the kill would read.
- **dung02_minibossrush01_02:** dbae −3.0% and 2ca3 +3.2%, opposite signs, no fight-wide factor (`zmdlogs offsets`).
- **Tower 15 (mostly +0.7 to +1.9%, fc63 +3.8%):** born buffs buff_eny_klcommon_mech (no file in either source) and
  buff_eny_0120_klbear_born_fx; the errors are each fight's kits (Tangtang replay-only landings,
  matched over-predictions). **Still possible:** the mech buff, unexported.

## The hold-outs' one-sided kinds: cast tails and killing statuses (round 36, 2026-12-03)

Base c7da3a3. measure's "One-sided landings by kind" table there (mean % of a fight's logged total): hold-out "cast
tail · kit hit" 1.47% replay-only (development 0.09%, earlier 0.20%, several targets 3.36%), hold-out "no landing: a
status the replay didn't deal near the logged hit (none within 5 s)" 1.04% log-only (development 0.08%). Hold-outs
were read as these aggregates only; every instance below is a development log's (`zmdlogs totals --all --kinds
--json`, `decisions --all --kind TAILKEPT`).

1. **Fixed: a physical status that killed the enemy, its skill's own hit unlogged** (docs/journal/2026-12-03-03-round-36-error-kinds-killing-statuses-final-strike-twins.md). All five
   development instances of the status kind are a Lift, Knock Down, Crush or Breach at the log's last ms (or a
   killGaps stretch's start) with no hit of the skill that dealt it: c703 132.58 s (the Endministrator's battle skill,
   −2.29% of the total), 1b17 149.63 s (−0.66%), d572 158.90 s (Rossi's sequence 2, −0.16%), a9d7 275.51 s (with
   Chen's Shatter, −0.39 / −0.09%). The status deals its damage first (hit order `first`), kills, and the game logs
   nothing after it; where it didn't kill, the skill's hit is logged beside it (99fb, b657). castsFromKillingStatuses
   (castassembly.ts) places the one kit skill whose first hit on its shortest path deals that status (an
   unconditional applier first), the status at the logged ms. Measured: hold-out kind 1.04 → 0.12%, hold-out log-only
   3.2 → 2.0%, mean |damage error| 6.4 → 5.3%; development kind 0.08 → 0.03% (1b17 −0.5 → 0.1%, a9d7 −1.4 → −0.9%; c703
   −0.9 → +1.9%, an offset undone: its "no cast" +1.05% and Tangtang's replay-only landings stay). Earlier d572 1.1 →
   1.3%. **Still possible:** the remaining hold-out 0.12% (a status of a skill the rule can't single out: two dealers
   with the status first, or a dealer whose cast is already placed within 3 s); Da Pan and Antal (both deal physical
   statuses) are in no development log (scripts/probes/onesided/roster.ts: 0 each; Catcher and Fluorite 1 each).
   The instances: scripts/probes/onesided/killing-statuses.ts (2fd9 70.05 s and a27b 68.07 s, Mi Fu's Crush with no
   own hit at the ms, were landed already: their casts are placed).
2. **Fixed: a basic cast's Final Strike logged again on the second enemy** (several targets; the same entry). e2db
   11.86 / 12.25 s and aff7 23.13 / 23.19 s: Typhoeus's Power Shot (floating_attack5, once per hover) logged twice at
   one value, 0.06–0.39 s apart, no other cast of hers between; the placement opened a second cast for the second, and
   its burst landed replay-only (e2db 5.5%, aff7 3.5% of the totals: most of the several-target row's cast tail).
   placeWith's `finalAgain` takes it for a twin (rule `later`), assignTargets puts a landing's twins on distinct targets
   across ms. Several-target cast tail 3.36 → 1.85%, replay-only 6.4 → 4.9%; |damage error| 4.8 → 6.0%, offsets undone
   (measure: aff7 1.1 → −3.1%, e2db −4.6 → −10.1%). What they exposed is item 4. No hold-out moved.
3. **The development cast tails are small and scattered** (0.09%): Zhuang Fangyi's final on a strike slot (9d9b 53.4
   s, a count), tails kept by TAILKEPT `rounds` (8056, a9d7, 3aa6), by `fight-end` near a kill. Over all logs the
   kept tails by guard: fight-end 79, rounds 64, effect 14, shown-free 6, variant 6, status 4, needed 2, landed 1.
   **Ruled out** as the hold-outs' cast tail: `fight-end` (TAIL_END_MS 0 measured: development 1 better, hold-out 1
   worse, earlier 92b4 −0.4 → −0.5%; the kind 1.46 → 1.46%; kept as
   docs/tried/2026-12-03-tail-end-zero.diff). **Fixed in part: the round limit** (TAIL_CUT_ROUNDS 8 → 16, the same
   entry): 12, 16 and 32 measured alike (hold-out cast tail 1.46 → 1.36%, |damage error| 5.3 → 5.2%, earlier 1.2 →
   1.1%, development plain 80.1 → 80.2%: a9d7 347 → 395, though its damage −0.9 → −1.4%; 8056 1.1 → 0.3%; 8f32 −0.1 →
   −0.2%). 32 also took d572 1.3 → 0.8% (at 32 no development or earlier log keeps a tail by `rounds`: `decisions
   --all --kind TAILKEPT`), but doubled d572's replay (24.5 → 50.9 s; 16: 36.8 s, every log's sum +2%), so 16. The
   hold-outs' other 1.36% isn't the round limit.
4. **Still possible:** the hold-outs' cast tail is several-target fights' twins of another shape than Power Shot's
   (e2db 32.73 s and aff7 22.47 s: fixed in round 37,
   docs/journal/2026-12-03-07-round-37-several-targets-delayed-and-series-twins-every-twin.md; the several-target
   row's cast tail left is 9c6e's 77.70 s burst); a kit whose tail the log never shows and no development log has (Da
   Pan, Antal); casts the placement ends
   late (a missing interrupt: "Casts their operator's next press interrupts" below). **Next check:** the hold-out kind
   table after each several-targets round; a Da Pan or Antal development log at the next refresh.

## Replay-only and log-only trigger landings: series out of order, hits held into combo slow-downs (round 37, 2026-12-03)

Base 7d6f560. measure's kind table there: hold-out "no cast" 0.90% replay-only, "no landing: a landing the replay
didn't land" 0.81% log-only (development 0.59 / 0.37%), "twin like" 0.69% (0.60%). The development rows ranked by key
(`zmdlogs totals --all --json --skip several`; several-target fights and Tower 25's Si / Tangtang left to their
rounds): "no cast" is trigger hits most (0.30 of 0.59%: Liino's beats 33 landings, Arcane's Cluster Strike lasers 39,
her combo explosion 9, Tangtang's riot spouts 47, Rossi's bleed 16, Liino's volleys 71), then bursts one at a time.

1. **Fixed: a trigger's series paired out of order** (docs/journal/2026-12-03-08-round-37-one-sided-trigger-series-paired-in-order-combo-slow.md).
   pairKitLandings took, in the logged hits' time order, each one's nearest free landing: where the game's series ran
   a few frames behind the replay's, a logged hit took the replay's next landing and the last logged hit had none (00ae
   47.07 s and c77c 33.17 s, Arcane's INT lasers 0.07–0.25 s behind, a laser replay-only and the final log-only).
   Now one order-kept assignment per operator and logged event, the most pairs and then the least distance
   (landingpairs.ts orderedPairs). Measured: development 15 better, 2 worse (plain 84.9 → 85.0%; "no landing" 0.37 →
   0.31%, "no cast" 0.59 → 0.57%, "twin like" 0.60 → 0.58%); hold-out 6 better, 2 worse (plain 75.9 → 76.0%, "no
   landing" 0.81 → 0.76%, "no cast" 0.90 → 0.88%); verified b7b3 0.7 → 0.1%; earlier "twin like" 0.31 → 0.23%. c28e
   (plain 575 → 573) is the hidden holds re-placed: its Corrosion ramp is read from the paired hits' damage.
2. **Open, in part found (round 38): trigger and entity hits due just before a combo's slow-down are logged inside it.** Of the 73 development
   twin-like log-side hits in or beside a replay stop, 65 are logged more than 0.3 s after their replay twin, 2
   before (scripts/probes/onesided/stop-twins.ts, at the base): 69 in combo slow-downs; the replay's twin 0–1.3 s
   before the stop's start, the logged hit 0.1–0.9 s after it, often at its end (the log's flush). They are trigger
   and entity hits: Arcane's lasers and explosions, Liino's volleys and beats, Typhoeus's arrow rain, Rossi's bleed,
   Tangtang's water, Pogranichnik's harasses. Arcane's combo explosion: 148 of 167 paired within ±0.05 s; the late ones
   (2ffa 14.63 → 15.35 s, 4a64 13.30 → 14.11 s, 5082, 9555, ad7f, c28e +0.71–0.81 s, 9090 +0.91 / +1.26 s) all beside
   Si's, Ardelia's or Perlica's combo slow-downs 0.10–0.30 s after the replay's explosion; beside Camille's (0.03 s),
   Kay's and Last Rite's it is on time. In world time about 8 frames late (2ffa: Si's combo event "0.03 s of world
   time apart, 0.47 s of log time"). Arcane's Cluster Strike lasers: no lead before the stop separates held from on
   time (8915: a laser 0.36 s before the stop held; 25db: 0.13 s before, on time); their chain (inaura → death entity
   → laser_target → laser buff → laser entities, inheritSourceTimeScale false) has no wait. **Found (round 38,
   docs/journal/2026-12-03-11-round-38-slow-downs-si-s-batched-combo-slashes-the-fight-s.md): Si's combos were placed
   8 frames late.** Her slashes at frames 14, 17, 20 and 23 land inside her 24-frame slow-down and the log writes
   them at one ms as the world resumes (53 of her 60 isolated development combos; her cast event with them, +0.67 s
   median lag), and the placement dates the batch by its first slot. **Fixed (round 143):** dated by its latest slot (logcasts.ts
   `ownSlowdownBatchFrame`), 113 of Si's combos and 13 of Mimino's; in the combos with nobody else's stop near, all that
   scripts/probes/combo-hold/batched-starts.ts reads, Si's stand 273 → −5 ms and Mimino's 309 → 30 ms off what their later
   hits say. **It costs the logs' check** (alone, before the rule of "Rossi's combo Crit DMG window"): hold-outs mismatch
   10.3 → 10.5% and mean |damage error| 2.8 → 3.0%, plain 75.5% as before. What is left of it on the development logs:
   9238 (−17 plain, 8 of them back with the bomb of "Mimino (game 1.7.2)" 10 frames later), db87's 41.04 s Laevatain press (−10), f00d
   (mismatch 1 → 12: Si's slashes at 98.42–99.55 s read three layers of her set's edge the log doesn't list; wrong before
   too, and let pass because one began within 500 ms), Corrosion a step off in 802e and c7dd. **Ruled out:** a series
   paired out of order (item 1);
   the deep phase as a pause of the log only (other operators' logged hits in an isolated combo's deep phase: Kay 8
   of 37 stops, Wulfgard 7 of 19, the others next to none: scratch count over `castTimeStops`); a later combo curve
   or a longer operator hold for every combo, re-measured on top of the rule (combo-curve `middle`,
   combo-operator-hold `4f`, `plateau-0.7`: each worse, docs/design/assumptions.md). **Not built:** a pairing window
   reaching back from a logged hit inside a slow-down to the stop's start (it would pair them and hide the timing).
   **Round 39 (2026-12-04, the combo-hold agent, base 4283614; docs/journal/2026-12-04-04-round-39-combo-hold-si-s-hold-is-every-combo-s-liino-s-beats.md):
   no hold of Si's own.** Her combo's TimeDilationAction is the ComboSkill curve for 0.8 s (SkillData clip 0–21,
   ignoring herself and her spawned objects), as Ardelia's (0.8 s) and near Perlica's (0.833 s); under the
   rule the teammates' landings after her stop run 232 ms late within 0.8 s of its end (12; 226 ms over 17), as after
   Camille's 191, Laevatain's 179, Arcane's 9-frame combo's 210, Liino's 263, Tangtang's 245 ms
   (scripts/probes/combo-hold/edges.ts --by-op): the operators' excess every combo shows ("The enemy's clock"), Si's no
   larger. The rule's losses split
   in two: db87's 41.04 s asks for that excess (combo-operator-hold `6f` puts it back, 224 → 234 plain), and 6a02,
   c7dd and 802e are the Corrosion ramp a step off both ways (c7dd gains 6 such hits and loses 14), at hits far from
   Si's combos too, with the hidden holds placed again (6a02 3.23 → 2.99 s): no hold of hers asked for. **Ruled out
   (round 39):** a Si-only curve or hold (above); combo-operator-hold `6f`, `6f-episode` and `flat` on top of the rule
   (development 8 / 7 / 7 better, 18 / 17 / 18 worse each against the rule alone; b7b3 verified 49 → 43 under `6f`, Si's
   ultimate Amp ending early, 2de9 494 → 478, Zhuang Fangyi's strike stack's `if`). **Found, not built:** the placement's
   held start under an extra-hold reading (clock.ts operatorHeldStops) adds the frames to a combo inside the caster's
   own ultimate stop, which the timeline doesn't hold her by (slowDown's ownStop): b7b3's Si ultimate at 2.67 s, with
   Tangtang's combo at 4.27 s inside her stop, placed 6 frames early under `6f`; no default reading has extra frames.
   **Still possible:** the operators' excess hold acting on some casts and not others (which: not Zhuang Fangyi's
   strike stack, not Si's ultimate in b7b3; db87's Laevatain and Arcane yes), then the batch rule again; Arcane's
   lasers beside Si's and Ardelia's combos 0.37–0.63 s before the log (f978 50.68 s: Si's combo pressed inside
   Ardelia's slow-down, its slashes logged one at a time; Ardelia's projectile at frame 20 batched with other
   operators' hits); Kay's combo stops hold 18 of the 68 stop twins (a travel time of her frame-16 hit?); a combo's
   slow-down reaching entities some frames before its listed start ("The enemy's clock": landings 0–200 ms before a
   stop's start on time); the combo's window-opening event itself late (2ffa: Si's window opened by a Cryst
   infliction at 13.70 s). **Next check:** per cast kind (basic string, battle skill, ultimate, trigger), the excess
   after a combo's end (edges.ts --rows by the cast's skill kind), against the casts `6f` made worse.
   **Round 41 (2026-12-04, Si's record agent): no kind carries it** (`node scripts/probes/combo-hold/edges.ts
   --by-kind`, at d8505f7, without the batch rule: the teammates' landings after an isolated combo's end against
   their cast's first landing before it, quartiles 25/50/75 within 0.8 s of the end): basic 186/235/282 ms (175
   landings), battle skill 135/236/407 (110), combo 236/274/345 (37), a trigger's landing 178/215/250 (23: Tangtang's
   stare entities, Liino's songs), ultimate 15/40/230 (12 landings of six casts: 4a64's Wulfgard, eight landings,
   and c28e's Last Rite on time, 4a64's Si, d4fb's Chen and 6271's Sweetpie late, 458b's Si 4.1 s off; undecided); the controlled operator's casts as
   late as the others' (basic 250 against 224, battle 215 against 286 ms medians). Per operator every one runs late
   (Zhuang Fangyi's battle skills 114–539 ms but six strikes on time, 16–54 ms: the 2de9 / 3aa6 strikes of round 37).
   So the operators' excess is every cast's, as round 39 found it every combo's; nothing per kind to build, and the
   batch rule not measured again (nothing new under it). **Still possible:** the excess on the landings only, not on
   what the operators' clocks carry (the strike stack, Si's ultimate Amp): the replay pins its landings to the log
   anyway, so only a simulation would read it.
3. **Single cases, open:** 2495 58.17 s, Kay's Nature burst from her bash at 54.70 s, held through her own
   ultimate's stop (54.83–57.30 s; burst-stops `all`, b7b3's evidence): the log has none from that infliction (the next
   at 59.03 s, from her 58.00 s hit). **Ruled out:** a newer infliction of the element replacing a pending burst (of
   the 112 overlapping same-element pairs in the development logs, 102 have both logged,
   10 a replay-only burst). 543f 47.05 s, Typhoeus's Power Shot burst lost: the cast made as floating_attack4
   by the chain though its value (8758) is the Power Shot's.

## Arcane's remaining error: her one-sided landings and runs ranked (round 31, 2026-12-02)

Base 63aa0c0 (docs/journal/2026-12-02-04-round-31-arcane-test-33-s-readings-measured-2495-s-burst-the.md). Her
56 fights: plain 85.2%, mismatch 3.2%, own one-sided 7.3%. Ranked with `zmdlogs totals --all --operator Arcane --side
log|replay` and `groups --operator Arcane --runs` (1197 non-plain hits in 289 runs, Σ |logged − primary| 2.06 M):

1. **Fixed (no change needed): Solemn Phalanx's INT buffs don't run once; the export stops listing them**
   (docs/journal/2026-12-02-12-round-33-arcane-solemn-phalanx-s-int-buffs-don-t-run-once.md; test 118 answered by
   the logs). Read from her hits' damage (`zmdlogs clock --kit-buff chr_0032_lizhiyan:wpn_funnel_0016.int_arts
   <fixture> --by-damage`) both buffs are on at every later skill in 00ae, a7a7, d7fb and 8915 (0 hits off; 00ae 191 of
   her 237 hits plain with them unlisted), as the kit fires them; at those hits the export lists few buffs at all
   (a7a7 41.19 s: Si's weapon debuff and Hot Work unlisted too), as 1d91's lists no Solemn Phalanx buff while its
   will_susc is on by damage (36 on, 0 off). A once-per-fight cap (`maxCount` 1 on both INT triggers) measured worse:
   docs/tried/2026-12-02-solemn-int-once.diff. maxTriggerCnt 1 isn't a per-fight cap: the WILL listener, built the
   same way, is listed at every Susceptibility in every WILL fight (scripts/probes/arcane/susceptibility-firings.ts).
   What the item's runs were: 00ae 66.71–77.86 s ×0.860 (33 hits) is Tide Surge's Arts DMG the replay refreshes at
   64.83 s and the game doesn't (without it the hits fit exactly): item 4's 00ae ms order; a7a7's 49.37 / 52.87 s runs
   are her lasers' placement (item 5).
2. **Test 33 (the touch's element):** see "Arcane's WILL combo touch" (its round-31 paragraph): `press` (the latest
   event before the press, a reaction's applied element) registered and measured, not the default; `first` ruled out.
3. **2495 45–53 s:** the 48.83 s Nature burst is her 44.07 s ultimate array's, held past Liino's 46.17 s ultimate stop
   (1.30 s of world time after the array against the replay's 0.82 s at 45.67 s: three combo slow-downs between, the
   combos' excess hold of "The enemy's clock"; her own 45.50 s combo's slow-down holding it too, `burst-stops` `every`,
   lands it at 45.97 s, still before the stop: docs/tried/2026-12-02-burst-stops-every.diff). So no Nature was on the
   enemy before her 46.01 s touch (the touch's own burst would come at ≥ 49.57 s), and Tower 24's conversion isn't
   needed for it: no Vulnerable is consumed at 45.47 s (the Shatter consumes the Solidification; Vulnerable 4 stays),
   and a converted Cryst would have formed a reaction with the touch's Nature, leaving none for the 52.07 s Corrosion.
   The 52.07 s Corrosion needs the touch's Cryst (`press`: the Solidification is the window's latest event before her
   45.50 s press), and with it Hot Work's Nature DMG on her and Kay at 57.5–64.2 s (27 hits ×1.44, 19.4% of her runs'
   sum; under `press` ×1.09 left: Tangtang's spout Susceptibility, Tangtang's lead).
4. **Round 35 (the order inside one logged ms; docs/journal/2026-12-02-20-round-35-order-a-tick-s-atk-from-the-tick-before-its-dmg.md):
   no static order.** Over the development logs' 377 frames where two operators' pinned landings at one ms act on the
   arts state and the bars don't order them (scripts/probes/order/flip-batches.ts: the fight checked again with the
   other order), 55 read better one way: the ID order 31 of them, the team slot's 32, the listing's 26; the same pair
   goes both ways (1b17: Si's attack before Rossi's perfect combo hit at 6.57 s, after it at 128.53 s). Reversing the
   ID order fixes 00ae 64.83 s and af7b 68.27 s (Typhoeus's consumption first both times) and measures neutral to
   worse (docs/tried/2026-12-02-batch-tiebreak-reverse.diff). **Ruled out:** the operator ID or its reverse, the team
   slot, the log's listing order (26 of 55), a consumer first (6 of 10). **Still possible:** the hits' frames inside
   the ~100 ms the log flushes as one ms (lost); a forced reaction first (10 of 11 decided frames, 3 of them against
   the ID order: Perlica's arrows, Ardelia's bomb; not built: a scheduled hit carries no applications to order by).
   00ae's consumption is a delayed hit's effect at its kit frame (Power Shot's burst: unpinned, no logged ms), which no
   ms rule reaches. af7c 5.27 s is plain since round 31.
   Before round 35: **Bursts the replay deals and the log doesn't (or later):** 00ae 65.83 s (her INT battle skill's Nature at 64.83 s
   lands after Gilberta's stack in the replay's batch, before Typhoeus's consuming shot in the game's: one ms, the
   order; the same order refreshes her Tide Surge Arts DMG at 64.83 s in the replay only, which carries 00ae
   66.71–77.86 s ×0.860, 33 hits, 75% of her non-plain error there: round 33, item 1; the log's listing at 64.837 ms
   has Arcane's hits before Typhoeus's shot, so it isn't the listing's order); 543f 33.17 s (her touch at 32.17 s on Kay's Nature: the game had Kay's Combustion, its ticks log-only from
   32.08 s: Kay's lead); af7b 69.80 s (her touch and ultimate array at one ms, two bursts against the log's one); af7c
   5.27 s log-only with Tide Surge's Arts DMG (suit_burst01, ≥ 2 stacks) log-only 4.28–21.27 s: the game had a Nature
   stack before her 4.28 s battle skill that the replay lacks (Kay's 3.28 s combo is a forced burst, no stack in the
   data: buff_common_natural_natural_triggered has no SpellInfliction).
5. **Her INT lasers** (a7a7 50.01, 00ae 68.82, d7fb 21.62 s, 8915, c627): unchanged, "Log-only landings" below.
6. Round 61 split them again by class, with her bias spread: "Arcane, round 61" above.
   **Round 49: her one-sided landings by kind** (base 742795d, `zmdlogs totals --all --json`, her rows outside the
   several-targets fights; shares of her own total). They are 5.4% of her total over 71 fights. Nearly all are
   timing pairs: a replay-only landing beside a log-only one of the same key and value. Only two cases are a rule of
   hers, and neither is a status or a trigger value.
   - **Cluster Strike lasers** (trigger hits; replay +4.1%, log −5.5%). In 19 of 23 fights the counts pair at shifted
     times (`zmdlogs followups <fixture> --operator Arcane`). They are world-clock lasers against stops placed
     elsewhere: 7910's second strike at 42.07 s lands at 44.92 / 47.78 s in the log, held by stops the placement puts
     at 44.27 and 45.07 s. 2ffa's lasers 2–4 come after a chain of four ultimates the placement starts 3.4 s after the
     first laser. Placement and holds, left.
     **Fixed: b6aa 46.63 s and c627 61.56 s, a teammate's finisher as control evidence** (castassembly.ts
     controlSwaps; docs/journal/2026-12-05-12-round-49-held-back-fixes-a-finisher-as-control-evidence.md).
     c77c 116.20 s: the replay's strike comes from Typhoeus's floating attack 5, which the log doesn't have (a
     replay-only Final Strike, placement), so its second strike ends the array before the log's 125.52 s finisher.
   - **Natural-end explosions** (replay +3.9%, log −2.6%). The log's explosion comes 0.35–0.65 s after the seal's
     logged tick in 142 of 162 explosions (14 frames). 14 come 0.9–1.7 s after, 9 of them the fight's first
     (e30b, 7910, 2ffa, 5082, ad7f, 9555, 4a64, c28e, e2db). The log shows a team-wide gap there: 5082
     17.52–18.49 s, no hit while Arcane's chain pauses 1.1 s. It looks like a hidden hold, not the seal's duration:
     most later explosions in the same fights pair. Holds, left.
   - **INT lasers** (00ae 66.2 s, a7a7 48 s, c77c 126 s): the same lasers held by a stop the replay places after them
     (00ae: the final laser logged 2 s after the first four).
   - **Bursts:** 2495 (round 31's item 3, Tower 24). 9a80 30.50 s against the log's 35.05 s: her 24.97 s touch shares
     its ms with her battle skill's Corrosion. Under `window-reaction` `press` it gives Cryo, the consumed element,
     and her 29.10 s ultimate adds a second Cryo (a burst the game hasn't). Test 33 territory. d469 21.32 s: her
     touch's Cryo burst lands at the end of Xaihi's ultimate stop in the log, after her own ultimate's stop in the
     replay (23.33 s). `burst-stops` `ultimates` fits it but measures worse over every log (development 4 better, 7
     worse; hold-outs 1 better, 1 worse, 3 mixed; hold-out bias +1.17 → +1.20%). `others`: development 2 better, 5
     worse, hold-outs 2 worse. Both dropped, `all` kept.
   - **Ruled out:** a status count or a trigger value of hers behind any of these. Every listed Vulnerable count
     agrees but two (Gilberta's fields, "Operator bias" above). Her explosions' and lasers' values pair wherever their
     times do.

## Typhoeus: her mismatches and "as other kit hit" matches ranked by cause (2026-12-01)

Base main 2747fdf: 15 fights, 2,531 hits, plain 79.1% (2,001), assumed 151, listing-only (fallback) 155, unquantified
75, mismatch 149, as other kit hit 25 (`zmdlogs groups --operator Typhoeus`; the hits cache clustered into runs within
2 s by scratch scripts, ranked by hits and by |logged − the verdict's reading|). Fixed this round:
docs/journal/2026-12-01-07-typhoeus-her-mismatches-ranked-umbra-s-battle-skill-buffs.md (Umbra's battle-skill buffs
only from the player's casts, the Hail of Arrows window 20 s, her volley arrows' landing frames).

**What's left, ranked (2026-12-01, round 29; 2ca3's hover fixed as a pause, 8bca's phantom combo after her
ultimate's stop fixed: +13.1 → +2.9%):** (1) fc63's and e30b's Corrosion
readings, team-wide (test 33; Arcane's); (2) e30b's Xaihi Amp: fixed (Xaihi's battle skill before the log,
docs/journal/2026-12-01-12-round-30-team-buffs-tangtang-s-dive-that-hit-nothing-xaihi-s.md; Typhoeus 53 → 72 plain of
108; the rest of e30b's −9.3% is the 39–46 s Corrosion, (1)); (3) 9c6e's second slug (several targets); (4) her own: the 5th shot's burst without Hovering ATK and bb80's
knife-edge hover, both fixed (round 33: the 5th arrow's hit-stop; Xaihi's ultimate event at its stop's end —
docs/journal/2026-12-02-13-round-33-typhoeus-her-5th-shot-s-hit-stop-and-xaihi-s.md), the basic chain one step off
after a combo (10 hits, "As other kit hit" below: a value-based step choice), 543f's Suffering's End (waits on a
second log).

**The mismatches, by hits (damage share of her 602k mismatch error):**
1. **fc63 87.8–110 s: 87 (55%; 63 team-wide, 12 fight-wide).** The replay's inflictions after Arcane's 80.40 s
   Corrosion (`window-reaction`, "Fight-wide factor stretches" below): her weapon's Arts DMG layers and Arcane's WILL
   buffs show as `values` differences, symptoms of the Corrosion level and Solemn Phalanx's refresh, not her kit. Not
   hers to fix; in-game test 33.
2. **9c6e: 23 (25%: 52.5 s, a 5th shot's burst on the second slug, 139k; 73.9–79.3 s ×1.10–1.18, the second
   target).** The several-targets work (its fixture is `severalTargets`), not her kit. Round 33: the 52.49 s 5th
   shot started from its burst made both 52.80 s bursts plain and gave Arcane's 58.90 s burst its landing, but the
   fight's totals −1.2 → +4.7% and the third replay's target assignment numbers the 58.90–63.34 s slug T10 where the
   replay ran on T9 (33 hits, all plain: tests/slow/target-statuses-assignment.test.ts; logcheck.ts TARGET_REPLAYS leaves it).
   Fixed round 34 (docs/journal/2026-12-02-18-round-34-several-targets-yinglung-s-edge-in-the-slug-fights.md: a unit
   read by its latest instance, targets.ts unitsAt): per-hit 4.70 → 3.49%, plain 313 → 318, the numbering one target
   again; the 79.85 s pair's split stays open ("Several targets…", round 34's HP finding).
3. **1d91: 14 (3%).** 55.50 / 56.75 s bursts ×0.931: the fight-wide ×0.929 stretch on Arcane's strings (Liino's
   weapon ATK layers, the export lists none of Liino's or Ardelia's buffs); 29.9–32.4 s seven hits ×0.991, 10.72 s a
   combo arrow's twin ×0.711, 2.2 s ×0.965: the same listing gaps. Not her kit.
4. **543f: 11 (0.3%), with 34 unquantified and 32 assumed.** 28.0–30.0 s ×0.83 and 30.4–45 s ×0.89–0.93 are
   team-wide under Arcane's Corrosion (listed without a value: Kay, Si and Arcane at the same ratios). Her own part:
   Suffering's End (her only log with it). The log lists buff_wpn_funnel_0020_intensityup ×4 … ×14 entries (the
   kit's cap is the BuffData's 4, and the damage fits 4 layers through 23 s) and drops maxup between 32.58 and 33.17 s
   (`zmdlogs ends 543f --at 33`: maxup listed 10.13–32.97 s, created at 9.31 s) while still listing 11 layers; the
   replay keeps maxup to the end (the 32 assumed hits at 45.5–52.5 s take it off). **Still possible:** maxup not
   refreshed by later bursts (stackingType 4 read as "kept", ending 23.7 s after 9.31 s with the two ultimates'
   stops), the game's layer count for CheckBuffStackNumAdvanced capped below what the listing counts so the first
   layer's end drops it below 4. **Next:** a second log with Suffering's End.
5. **d9e5: 7 (1%).** 11.7–14.8 s ×1.009 under Liino's Cosmovoice (replay only); 2 hits without a landing: her rain
   held by her own combo (T7, "Typhoeus's smaller misfits" below).
6. **2ca3: 4 (0.1%), and 84 listing-only matches.** (a) Fixed: Umbra's Arts Intensity and Arts DMG from her hover's
   idle steps (floating_loop / floating_end, cast by her skills): the log lists neither until her battle skill at
   61.1 s. (b) Fixed: the Hail of Arrows window, 20 s (her 5 rains at 5.5–11.6 s after the ultimate's hit).
   (c) Fixed: the hover after an ultimate alone was a whole-game pause of about 3.6 s from about 19 s (every clock
   held: Kay's ultimate hits 4.46 s apart for 16 frames), now the fixture's `pauses`; no shot that hit nothing, plain
   59 → 115, damage −8.5 → +3.3% — docs/journal/2026-12-01-09-typhoeus-2ca3-s-hover-was-a-pause-the-fixtures-pauses-test.md. Every other
   ultimate of hers from the ground fits the data's idle (in-game test 116 decided by the logs). Still open there: (d)
   Kay's Sweet Deal counts (the Kay section).
7. **1cd1: 2 (15%: one burst).** 40.12 s burst ×1.300, 92.6k (a Nature infliction the replay lacks: "Typhoeus's
   smaller misfits"), 12.70 s ×0.948. By damage the order is fc63 55%, 9c6e 25%, 1cd1 15%, 1d91 3%, d9e5 1%.

**The 1.7 import's Typhoeus logs** (8bca, aff7, bb80, d7fb, e30b): **bb80's knife edge fixed (round 33): Xaihi's
hitless ultimate event (20.255 s) is its stop's end**, not its press (packages/logs/src/ultimateevent.ts
`ultimateEventRead`: the stop a start at the event would make counted in world time, Arcane's ultimate stop
20.37–21.93 s holding the hits that show the team resumed; her stop 18.76–20.26 s, Xaihi's Cryo burst due 18.93 s
then lands at 22.00 s against the log's 21.937 s, where read as the press it fell, replay-only, in 1.6 s of world time
without a hit by anyone). Typhoeus's idle hover then lasts to 23.7 s: no shot that hit nothing, her shots 1–4 as
logged (bb80 plain 161 → 169, +0.7 → +0.3%) — docs/journal/2026-12-02-13-round-33-typhoeus-her-5th-shot-s-hit-stop-and-xaihi-s.md.
The same read moved 5082's Xaihi and Yvonne, 79cc's and 8555's Laevatain (whose events are at their stop's end in
every log) to their stops' ends (d774 +17, 5082 +2, 79cc +1, 8555 −2 plain: its Link stack at 25.93 s; two hold-outs
worse, plain −7, mismatch +15: aggregates only). Still possible there: the rule's reading where another's stop after
the event is itself misplaced (a hitless one of its own, placed from its event).

**aff7 (Hard 1): 74 mismatches, 67 team-wide** (`zmdlogs groups aff7 --operator Typhoeus`, before the Builds round):
the enemy's own `buff_eny_0023_aghornb_hdg001_assult_atk_up` read as the team's and two Heavy Rams; fixed by the Builds
round (the 1.7 refresh section's item 6; her matched total −2.2% after it). Her own 7 then: four attack 4 ticks ×0.988
(Arcane's will_burst values), two bursts ×0.774 (her Barrage Array replay-only), one attack 1 ×2.019.

**e30b's −10.3%**: the Amp part fixed (round 30: Xaihi's battle skill cast before the log, castsBeforeLogByNeeds; −9.6 →
−9.3%, plain 140 → 175) — docs/journal/2026-12-01-12-round-30-team-buffs-tangtang-s-dive-that-hit-nothing-xaihi-s.md.
Left: 33 burst and shot hits at 39–46 s under Corrosion at no level that fits (Arcane's; "Arcane's WILL combo touch"
below, 2026-12-01).

**As other kit hit (25):** 6 casts whose every landing matched as the other step (10 hits): attack 1's second arrow
logged after her combo (and its stop) is pinned to the attack 1 before the combo, so the next press is placed as
attack 2 and the chain runs one off (00ae 96.42 / 96.52 / 96.94 s: 1,635 ×2 fit attack 1's two arrows, 3,981 attack 2;
9090 152.25 s; 2ca3 6.00 / 12.45 s); 9c6e 77.36 s a plain shot for a power shot (the second slug's arrows). The rest
are single landings of her ultimate's rains (85 → 81 development with the 20 s window). **Found (2026-12-01):** her
combo keeps the basic chain in the data (keepsChain, dontInterruptCombo), so choose (logcasts.ts) takes the chain
from the attack 1 before it ("window", any step within attack 1's 150 frames plus CAST_SLACK_MS); 00ae's 96.42 s
arrow joins that attack 1 "to come" (its slot overdue by 1.9 s, but keptByValue keeps it because the chosen other
group is attack 2, whose one arrow's scale 1635 doesn't fit); 9090 152.25 s and 2ca3 6.00 s are attack 1's two arrows
at one ms (equal values, 1948 × 2, 1018 × 2) read as attack 2 and its twin (`used`), pressed inside attack 1's window
9–43 frames. So the windows don't decide her chain there; the values would (attack 1: two arrows of atk_scale ÷ 2,
attack 2: one). **Still possible:** a value-based step choice between basic steps that share a key but not their
landing count (two equal landings within a flush can't be one arrow and its twin outside several-targets), a restart
after a combo in the game whatever keepsChain says. Measured nothing (a rule that superseded an overdue landing on its
way after any newer cast moved nothing: valueKept restored it).

**Hovering ATK listed where the replay's hover had ended (about 60 hits):** 2ca3 30 (above, fixed); the 5th shot's burst
(8 bursts) fixed in round 33: the 5th arrow's hit-stop (below, and the journal entry named above); her combo's last arrows at a floating start (fc63
37.61, 58.99, 81.81 s, 9c6e 27.75 s, af7c 51.30 s): the battle skill was placed 0.14 s after its press, its volley
arrows' flight not counted (fixed: frames 5 and 10, the journal entry above). The 5th shot's listings
(2026-12-01, every development log with Hovering ATK, 33 5th shots; scripts/probes/typhoeus/fifth-shot-hover.ts):
her other hits list it to +0.29–0.72 s after the shot's hit and not from +0.52–1.71 s on (without a stop between: last
listed +0.34–0.46 s, first unlisted +0.52–0.57 s: frame 15, as the data), while all 33 bursts after them list it,
at +0.25–2.35 s (00ae 66.71 s +2.00 s across Arcane's ultimate stop, 9090 50.39 s +1.12 s by Perlica's combo): the
bursts that read without it in the replay are the ones its own clock lands after frame 15. **Fixed (round 33): the
arrow's hit-stop.** floating_attack5_01_projhit creates buff_chr_0034_typhoea_normal_skill_hitstop when she's
controlled: a 0.35 s layer-0 TimeDilationAction at ×0.135 on her and the target (7.6 frames held; `efsim gamedata curve
buff_chr_0034_typhoea_normal_skill_hitstop`), the only one of her shots with one. scripts/probes/typhoeus/fifth-shot-hitstop.ts
(44 5th shots): shots 1–4 come 0.63 s apart (held attack), the 5th's arrow 0.78–0.98 s after the 4th's (its window
from frame 28) with its burst 0.60–0.72 s later, or 1.15–1.32 s after it with its burst 0.25–0.35 s later (1.01–1.11:
0.44–0.50): the burst is 1.47–1.63 s after the 4th's arrow wherever the log gives the 5th's, and so is the hover's last
listing (+0.1 s). So the hit-stop holds her clock and the burst's timer, and the log gives the arrow anywhere inside
it. The kit: the hover ends at frame 15 + 8 when controlled (end_5; off-field 15), the burst enemyDelay 18; the
placement takes the cast's start from the burst where that is more than 100 ms earlier than the arrow's (logcasts.ts
`delayedStarts`: a log ms never precedes what it logs). Ruled out on the way: the hold as a world pause (her Barrage
Array ticks keep their phase: one tick is missing inside the hit-stop, 0.0–0.3 s after the arrow's earliest time, not
held). **Still possible:** what drops that Barrage Array tick (the enemy inside the hit-stop: a tick landing then
unlogged or merged). Her next press held too: fixed in round 34 (a hit-stop as a kit action holding the owner's clock
and the target's, TriggerAction `timeDilation` — docs/journal/2026-12-02-17-round-34-a-hit-stop-holds-its-hitter-s-clock-typhoeus-s-5th.md).

**The data's hit-stop buffs (round 34).** Three BuffData buffs are named hitstop; only Typhoeus's is a hit-stop on the
hitter: buff_chr_0034_typhoea_normal_skill_hitstop (layer 0, 0.35 s at ×0.135, effectTargets her and her target),
now the kit's `fifth_arrow_hitstop` (the hover's end, her shot's end and so her next press, the burst's timer on the
enemy, each 8 frames). Si's (buff_chr_0036_jsspsi_normal_skill_hitstop) is her Immobilization, a layer-1 scale-0
dilation of the enemy alone, modelled as a freeze since 2026-11-13. Last Rite's combo's
(buff_chr_0026_lastrite_combo_skill_hitstop: layer 1, scale 0 on her target group for the buff's 2 s, no
countAsControlled) read as a 2 s hold of the enemy's clock and debuffs made all four of her moving logs worse (9555
plain 252 → 226, c3c7 340 → 308; docs/tried/2026-12-02-lastrite-combo-freeze-holds.diff). The logs on Typhoeus's
next press (scripts/probes/hitstop/next-press.ts, 27 controlled 5th shots): her next grounded attack's first arrow
25–36 frames after the burst in 15 of 19 (27–31 in nine), never under 25 (unheld it could come 18–22 after it, held
26–30), and 45–53 frames after an early-logged arrow (unheld ≥ 40, held ≥ 48). The other targeted dilations, round
35 (docs/journal/2026-12-02-21-round-35-freezes-a-layer-1-dilation-holds-no-clock-the.md): a layer-1 dilation that
isn't a control holds no clock the logs show (docs/design/timeline.md "Slow-downs"). **Ruled out:** Last Rite's combo
dilation holding the enemy's timers its 2 s (above), and its ending at once (it is Si's Immobilization's dilation to
the field: buffEvent 5, finishByAction, layer 1, scale 0, slot and priority; hers lacks only the control, applyTags
Immobilization and countAsControlled); the physical statuses' dilations (buff_physical_do_crushed, _do_fracture,
_handle_cryst_break: curve interrupt_weakness from its inline keys, 2 / 6 / 11 / 14 frames held by the stacks
consumed, on the enemy and the source) holding the attacker's next press (scripts/probes/freezes/attacker-next.ts:
a27b 32.47 s Mi Fu's attack 1 655 ms after a 4-stack Crush, 767 ms at least if held; d4fb 112.35 s the
Endministrator's attack 4 595 ms, 700 ms at least) or the enemy's debuffs (d572's Mi Fu combo Susceptibility ends on
time across her 4-stack Crushes; measured as engine assumption `physical-freeze`: `enemy` mixed to worse, d572 plain
1056 → 1046, `both` worse: docs/tried/2026-12-02-physical-freeze-holds.diff); a layer-1 dilation on an operator
changing her skill clock (Mi Fu's ×1.25 over Trail and Mangle's first 15 frames: the mangle at median 24.8 frames
after the flurry's 3, n 17, against 24 unsped and 21.6 sped: scripts/probes/freezes/mifu-speedup.ts; her kit's
Ti1b decided: not sped). The ultimates' layer-1 self-dilations at their frame 0 are RESETto1 (scale 1, 1 s,
priority -2059842104): they hold nothing. **Still possible:** the hidden holds placed where Crushes and Breaches are
many shrink under an enemy hold (d4fb 7.90 → 5.72 s) without the hits following: d4fb's three Breaches run 1.5–3.5 s
past the replay's end (`zmdlogs holds d4fb --why status:breach`), unexplained; the attacker pauses of HitStopAction
(not a TimeDilationAction) and the perfect dodge's layer-1 freeze of the dodger, which simulations hold
(advance.ts enemyAct: shiftOperator by dodgerSlowdown) against the reading above.

## The 2026-12-03 log refresh: the new logs' first checks (round 36)

The refresh (docs/accuracy-plan.md "Choosing logs"): 23 game-1.7 logs, 8 hold-outs (seed 20261203), 15 development.
New stage: **Tower 25** ("Pierced File: Ballista-B", indie_battletower025_ex, Bonekrusher Ballista) in six of them
(6271, 6a02, beff, c28e, c77c, cb92); Tower 21 in four (25db, a1aa, c7dd, d469), Tower 24 in three (2ffa, 85b2, a8fc),
dungeon 2's rush 3 (b657, eny_0127_bigents), Hard 1 (e2db, severalTargets as aff7). Arcane is in all 15.

**The import's flags, settled before any check was read.** The build-offset screen's ten candidates are build inputs,
each a `buildOverrides` entry with its fit
(docs/journal/2026-12-03-02-round-36-refresh-the-2026-12-03-logs-build-offsets-and-first.md): Kay's attribute nodes in
e2db (0), c77c (1), 25db (2), a1aa (2); Arcane's weapon at level 80 in a8fc (17 of 17 clean); Xaihi's at level 80 in 25db
(11 of 11); c28e's team-wide +4.0% was Arcane's wpn_funnel_0008 skill 3, exported 4, listed at level 7's 0.198 (the
screen's listedSkillLevels line; Arcane 58 → 200 hits read, the fight-wide ×1.20 at 60.5–63.9 s gone). **Kay: not a
shared cause.** Her potential-5 logs (2495, 9c13, d7fb) fit every node as exported; the four ratios (×0.935, 0.947,
0.960, 0.960) are her Strength nodes' steps (+10, +15, +15, +20 by break stage), each fit at a median ×1.000, as
af7c, 543f (0), 2ca3, aff7, 8bca, c627 (2) before. **Ruled out** for Kay: a talent, potential or attribute the kit
misses (one constant would show in the potential-5 logs and give one ratio). 6271's Kay: attribute nodes 1 once Tower 25's
combo bonus is in (70 of 83, median ×1.0001; docs/journal/2026-12-03-04-round-36-stage-tower-25-s-team-buff.md). **Tower 24's twins** (85b2, 2ffa, a8fc): not several targets. Each
log totals exactly 9.500 × the boss's Max HP, as c703 does (the stage's "Enemies have better stats"), and the twins
are triples of same-ms Cryst bursts after Crushes, c703's shape (the stage's n − 1 bursts per Crush; item 5 of the
2026-12-01 section): `efsim gamedata enemy <fixture>`, scripts/probes/targets/two-targets.ts.

The first checks after the fits (`npm run measure`, round 36; plain of hits and mismatches per operator; an operator's
total shown at 5% or more; kinds: each kind's own damage error):

| Log | Stage | Plain (mism.) | Total | Per operator (plain/hits, mismatches) | Kinds off |
|---|---|---|---|---|---|
| 25db | Tower 21 | 89.2% (3) | +0.0% | Arcane 175/197, 3; Xaihi 37/40, 0; Kay 82/89, 0; Gilberta 38/46, 0 | |
| 2ffa | Tower 24 | 79.0% (11) | +3.2% | Si 99/114, 0; Last Rite 34/44, 0; Arcane 174/228, 11; Endministrator 59/77, 0 (+6.7%) | ultimate +11.6% |
| 6271 | Tower 25 | 48.7% (269) | −1.7% | Si 108/228, 59 (−8.1%); Tangtang 200/348, 118; Kay 0/121, 46; Arcane 128/198, 46 (−10.5%) | combo −17.4% |
| 6a02 | Tower 25 | 61.6% (62) | −5.1% | Si 26/147, 31 (−8.8%); Rossi 155/244, 27; Arcane 224/291, 1; Gilberta 61/75, 3 (−9.9%) | combo −13.2% |
| 85b2 | Tower 24 | 91.7% (8) | −1.7% | Endministrator 53/72, 7; Pogranichnik 74/74, 0; Last Rite 29/34, 1; Arcane 164/169, 0 | ultimate −10.5% |
| a1aa | Tower 21 | 92.9% (3) | −0.5% | Typhoeus 166/177, 3; Arcane 122/131, 0; Liino 42/49, 0; Kay 90/95, 0 | |
| a8fc | Tower 24 | 87.0% (15) | −0.6% | Si 134/154, 9; Last Rite 38/45, 1; Pogranichnik 54/67, 5; Arcane 82/88, 0 | |
| b657 | rush 3 (bigents) | 74.1% (0) | +0.4% | Si 22/31, 0 (+6.3%); Arcane 34/42, 0; Rossi 75/108, 0; Gilberta 18/20, 0 | |
| beff | Tower 25 | 80.9% (64) | −1.5% | Arcane 194/238, 4 (−7.1%); Typhoeus 254/338, 59; Xaihi 63/79, 1 (−15.0%); Gilberta 147/158, 0 | combo −24.9% |
| c28e | Tower 25 | 56.6% (45) | −2.3% | Arcane 147/243, 12; Si 135/265, 12 (−6.5%); Tangtang 235/386, 13; Last Rite 32/76, 8 | combo −13.5% |
| c77c | Tower 25 | 57.8% (251) | −5.2% | Typhoeus 163/426, 210 (−5.3%); Arcane 194/283, 25; Kay 115/156, 10 (−5.2%); Liino 96/118, 6 (−6.7%) | combo −14.7% |
| c7dd | Tower 21 | 80.0% (3) | −0.0% | Si 91/109, 2; Rossi 108/171, 1; Arcane 162/178, 0; Gilberta 43/47, 0 | |
| cb92 | Tower 25 | 70.4% (149) | −7.1% | Si 167/284, 80 (−14.2%); Last Rite 36/71, 25 (−6.0%); Arcane 202/253, 16 (−7.1%); Tangtang 301/395, 28 | combo −16.8% |
| d469 | Tower 21 | 89.4% (0) | −0.4% | Typhoeus 62/74, 0; Arcane 60/62, 0; Xaihi 21/23, 0; Si 34/39, 0 | ultimate −10.9% (a small share) |
| e2db | Hard 1 (two targets) | 82.6% (16) | −4.8% | Typhoeus 89/104, 7 (−5.2%); Kay 32/33, 1; Arcane 63/79, 8; Liino 15/25, 0 | basic −6.5%, combo +14.9% |

Before the fits (the base c7da3a3): c28e plain 6 of 970 (−6.1%), c77c 445 (−4.3%), a1aa 330 (−0.3%), 25db 213 (+0.2%),
a8fc 226 (−0.5%), e2db 167 (−4.6%); the other nine as above. What they show, ranked by cause:

1. **Tower 25's stage buff: modelled** (docs/journal/2026-12-03-04-round-36-stage-tower-25-s-team-buff.md: combo
   +0.5 DMG, 10 SP and a cooldown layer per combo, attribute 100 read as a second recovery rate; after it, mismatches and totals: 6271 187, +1.8%; 6a02 9, +1.7%; beff
   4, −0.2%; c28e 7, +5.6%; c77c 17, −2.0%; cb92 19, +1.7%). **Still possible**
   in the six, ranked by damage: **c28e +5.6%** (an offset undone: its total is exactly 17 × Max HP, a capped kill;
   Si +4.1% matched, her listing-fallback attacks at ×0.968 and ultimates ×0.847 of the replay, Tangtang +3.3%: both
   over-predict where the missing bonus hid it; the listing's readings take the bonus too, logcheck.ts checkLog:
   mismatches 12 → 7); **the COOLDOWN pairs left** (100 → 9 in the six: c28e Tangtang 118.40 s −3.4 s and Arcane 117.20 s
   −1.43 s, cb92 Arcane 124.90 s −4.8 s, 6271 Tangtang 91.80 s −2.0 s, the rest under 0.7 s: late in the fights, where
   a layer the replay drops or counts later shifts every combo after it; the cap of 40 is across the team, an owner's
   own cap or a per-caster count still possible); **c28e's SP** (41 short over 4 casts at 22.8–37.1 s: Last Rite's,
   Arcane's and Si's battle skills; the other five logs and the hold-outs 0); **the combo hits off the +0.5**
   (scripts/probes/stages/tower25-combo.ts: 615 of 797 at the replay's value; 6a02 Si slash ×1.500 at 5.78 s and
   ×1.06 at 30.24 s, c28e Si combo ×1.107 at 11.37 s with suit_atk02.edge and wpn_claym_0018.combo_ready replay-only,
   beff Typhoeus floating ×1.300 and Arcane boom ×1.108, cb92 Last Rite ×0.934, c77c Arcane's lasers ×0.24 / ×4.3, a
   pairing). **Round 37 (2026-12-03, stage agent):** c28e's over-prediction was engine assumption `window-reaction`:
   fixed in round 38 (`press` the default with the same-instant rule; c28e plain 576 → 833, +4.9 → +1.1%:
   docs/journal/2026-12-03-14-round-38-combo-window-element-the-same-instant-rule-adopted.md).
   **c28e's SP:** the four TOPUPs (41.5 SP short) are one battle skill too many: Tangtang's 20.84 s shot, frame 36 of
   her 18.82 s battle skill behind Arcane's 20.33 s combo stop, missed its join by 40 ms (channel end plus slack 800
   ms) and opened a second battle skill at frame 34 of the first, inside its uncuttable frames (to 50), with no
   Waterspout of its own in the log (the replay-only spout1 ×13 / shot ×4 tail of the error-kinds list):
   **fixed** (joins.ts `ownUncuttableRule`: a battle skill's landing that would start a new cast inside the
   running cast's uncuttable frames joins it; c28e TOPUPs 4 → 0, plain 575 → 578, +5.6 → +4.8%; development c703
   better, cb92 mixed, plain +1, 1.7 → 1.8%; hold-out plain 75.9 → 76.0%, mismatch 9.0 → 8.9%, |damage error| 4.1 →
   4.0%, 2 better, 0 worse). **The COOLDOWN pairs:** Tangtang's combo pairs 1.7 s (c28e 117.58 → 119.28 s, both jets 75,368)
   and 2.0 s (6271 90.62 → 92.66 s) apart fit no recovery rate (her 12 s at 40 layers still 4.6 s): not a cap. Both
   jets of each pair are real combos (each deals its Stagger 10; 6271's 101.5 s battle skill makes three Waterspouts,
   which needs both pairs' Whirlpools); the log has no cast event of hers; no Si ultimate near either (her Proxy's
   Patronage cut, the only kit change of the combo's cooldown, goes to squad slot 0: Arcane in c28e, Si in 6271).
   **Round 38 (combo window element):** not Tangtang's alone, and not her kit's. Her combo has one charge (castData
   maxChargeTime 1) and nothing in the data resets it (`gamedata who chr_0027_tangtang_combo_skill`: only her
   ultimate's ComboCacheAction, an input cache); the replay's COOLDOWN pairs in the six Tower 25 logs (`zmdlogs
   cooldowns c28e 6271 cb92 beff 6a02 c77c --within 0.5`) are all late in their fights and three operators': cb92
   Arcane 122.17 → 124.90 s (slack −4.80), c28e Tangtang (−3.40), 6271 Tangtang (−2.00), c28e Arcane (−1.43), 6271
   Arcane (−0.67), c77c Kay (−0.50): the stage's cooldown reduction at many layers. Read as a length multiplier
   (1 − 0.04 n, none from 25 layers; attribute 100's minimum is 0) it moves no development log (the replay casts the
   logged combos either way) and one hold-out worse: dropped, docs/tried/2026-12-03-tower25-cd-reduction-length.diff.
   **Ruled out:** a charge, a reset in Tangtang's kit. **Fixed (round 95): attribute 100's formula**, ×0.96 a layer
   ("Time gates" 4): her 12 s last 2.3 s at 40 layers, against 4.6 s under 1 + 0.04 n. **Still possible:** the pairs
   1.7 and 2.0 s apart are still sooner than that. cb92's Arcane cast placed at 122.17 s, 5.55 s of log time after its
   116.63 s event, past a stop. Open.
2. **e2db (Hard 1, two targets) −4.8%:** Typhoeus's 32.73 s Nature burst log-only (−10.1% of the fight) and her
   12.73 s floating attack 5's burst replay-only as a cast tail (+5.5%), her 26.19 s attack 1 log-only (−0.4%): the
   two Heavy Rams' assignment or her hover's tail. Still possible: the burst on the other target (`zmdlogs targets
   e2db`), the hover's 5th shot cut by its end.
3. **cb92's Si −14.2%** (beside Tower 25's combos): her Artful Intent burst at 100.56 s log-only (inkmark_projhit,
   −4.4%), the replay's mark burst at 98.13 s (+3.4%): the record's end 2.4 s early; her 52.10 s Final Strike hit 4
   replay-only in a cast gap (+0.7%).
4. **2ffa's Endministrator +6.7%:** her ultimate's 13.70 s and 36.87 s hits replay-only in cast gaps (+0.3, +0.5,
   +0.7%; the ultimate kind +11.6%); 85b2's ultimate kind −10.5% (her −1.3% matched). Still possible: the virtual
   id's skill levels (2ffa exports 9 for every group), her ultimate's hit count on the guarded boss (Tower 24's guard,
   test 117).
5. **Tower 25's other one-sided bursts:** Tangtang's and Kay's Cryst / Nature bursts as twin pairs (6271 87.3 / 88.0
   s ±0.55%, c28e 116.53 / 117.48 s ±0.43%) and replay-only bursts with no cast (6271 70.3 s, cb92 123.5 s, +0.4%
   each): a burst's timing on the enemy's clock, under combos the replay holds at other moments (item 1's cooldown).
6. **The fight-wide factor left:** 6271 84.19–94.41 s ×1.039 and 95.61–99.56 s ×1.183: Tangtang's spout
   Susceptibility (counterfactual values: spout_susceptibility_2 + _3, 72 and 8 hits), as 2495's and 9c13's
   ("Tangtang, Last Rite and Kay: what round 31 left").
7. **Arcane's 25db ultimate lasers** at 53.03 s replay-only against 54.83 s log-only (±0.4%), beff 120.27 s and c77c
   73.42 s combo seals log-only (−0.3, −0.7%): placements.
8. **Four new overlapping ultimate pairs as placed:** two fixed in round 124 (b657, cb92 119.5 s), two left (2ffa,
   cb92 60.4 s): "Ultimates still over each other" below.

**For the error-kinds agent's question (listed, not sent):** replay-only **cast tails**: e2db 12.73 s Typhoeus
floating_attack5 burst (+5.51%) and 21.60 s attack3 wave2 (+0.28%); c28e 21.00–23.87 s Tangtang's battle skill (spout1
×13, shot ×4: +0.03–0.05% each, 0.65% together); a1aa 32.93 s Typhoeus attack4 volley (+0.05%); beff 115.97 and
116.03 s Gilberta attack4 projhit_2 (+0.06% each); 25db 19.23 s Arcane attack3 (+0.04%); b657 14.17 s Si attack4
(+0.01%); c77c 98.47 s Typhoeus combo (floating) area (+0.003%). **Logged statuses the replay never deals (none within 5
s): no physical status** in the 15 (6a02's 86.80 s Rossi Lift is replay-only, no cast, +0.28%). The Arts ones: 6271
101.59 s Tangtang Cryst-onto-Nature reaction (−0.30%); 6a02 85.19 s Gilberta's Nature reaction (−0.17%); beff 100.95 s
Arcane's Nature burst (−0.21%); c28e 88.94 s Last Rite's Cryst-onto-Nature reaction (−0.20%); c77c 120.25, 124.41,
125.42, 128.90 s Kay's Combustion ticks (−0.06 to −0.10%). Dealt within 5 s (a status's timing): a8fc 41.33 s
Pogranichnik's four Cryst bursts (−2.1% together, the replay's at 37.97 s), c77c 93.47 s Kay's Nature burst (−0.59%,
the replay's at 91.03 s), c28e 99.28 s Tangtang's Cryst burst, d469 21.32 s Arcane's, 6271 58.79 and 67.70 s Kay's
ticks, c77c 119.27 s.

## The 1.7 log refresh: the new logs' first checks (2026-12-01)

The round's import (docs/accuracy-plan.md, round 28): 25 game-1.7 logs, 8 of them hold-outs, 17 development in
fixtures/pending/ (all replay with 1.7's data, tests/data-versions.test.ts). Their first checks, before any fix (`zmdlogs
check`: total damage error; per operator plain of hits and mismatches); nothing was fixed in the import round. Arcane
plays WILL in 12 of the 13 with her, INT in one (d7fb): her INT mode still has few 1.7 logs.

| Log | Stage | Team | Total | Per operator (plain/hits, mismatches) |
|---|---|---|---|---|
| 1b17 | Tower 21 | Rossi, Endministrator, Si, Pogranichnik | −0.1% | Rossi 302/372, 12; Endministrator 26/145, 118; Si 330/342, 2; Pogranichnik 0/185, 185 |
| 2495 | Tower 24 | Kay, Liino, Arcane, Tangtang | −7.2% | Kay 36/65, 16; Liino 18/64, 25; Arcane 26/148, 37 (−28.3%); Tangtang 47/198, 33 |
| 2de9 | Tower 24 | Zhuang Fangyi, Perlica, Arcane, Liino | −2.4% | Zhuang Fangyi 188/227, 31; Perlica 52/57, 2; Arcane 177/186, 1; Liino 76/81, 2 |
| 802e | Tower 21 | Camille, Rossi, Si, Gilberta | −10.0% | Camille 96/99, 3; Rossi 157/176, 8 (−13.0%, ultimate −17.8%); Si 127/135, 3; Gilberta 59/60, 0 |
| 8555 | dungeon 2's rush 3 (eny_0125_fdcentur, as 04d4's) | Laevatain, Arcane, Si, Camille | +1.8% | Laevatain 179/187, 0; Arcane 156/160, 0; Si 132/139, 1; Camille 143/148, 0 |
| 8bca | Hard 11 | Typhoeus, Kay, Arcane, Liino | +101.7% | Typhoeus 52/228, 165; Kay 0/96, 96; Arcane 49/159, 105; Liino 2/50, 43 |
| 94e2 | Ruan Yi's rush | Si, Arcane, Tangtang, Last Rite | +1.4% | Si 18/87, 46; Arcane 63/159, 83; Tangtang 51/123, 62; Last Rite 2/30, 17 |
| 9c13 | Tower 21 | Kay, Liino, Arcane, Tangtang | −0.6% | Kay 85/102, 0; Liino 22/47, 0; Arcane 130/168, 4; Tangtang 151/203, 10 |
| 9d9b | Tower 21 | Zhuang Fangyi, Perlica, Liino, Arclight | −1.1% | Zhuang Fangyi 9/198, 68; Perlica 2/96, 69; Liino 1/102, 2; Arclight 6/82, 76 |
| aff7 | Hard 1 | Typhoeus, Kay, Arcane, Liino | +1.0% | Typhoeus 51/135, 74; Kay 0/27, 27; Arcane 54/107, 48; Liino 17/32, 14 |
| bb80 | Tower 21 | Typhoeus, Arcane, Xaihi, Si | +0.1% | Typhoeus 57/75, 0; Arcane 42/52, 0; Xaihi 19/23, 0; Si 43/47, 0 |
| c627 | Hard 11 | Kay, Tangtang, Arcane, Xaihi | +61.3% | Kay 0/54, 42; Tangtang 61/242, 148; Arcane 30/155, 121; Xaihi 15/61, 45 |
| c703 | Tower 24 | Perlica, Wulfgard, Tangtang, Endministrator | −48.6% | Perlica 46/156, 4; Wulfgard 46/180, 5 (−63.2%); Tangtang 116/416, 183; Endministrator 1/135, 5 (−66.8%) |
| d7fb | Tower 21 | Typhoeus, Arcane (INT), Kay, Liino | +0.4% | Typhoeus 156/172, 2; Arcane 102/114, 3; Kay 65/72, 4; Liino 38/43, 0 |
| e30b | Tower 21 | Typhoeus, Arcane, Xaihi, Gilberta | −9.6% | Typhoeus 53/108, 0 (−10.3%); Arcane 22/60, 1; Xaihi 32/44, 0; Gilberta 33/51, 0 |
| f00d | Tower 21 | Camille, Si, Laevatain, Arcane | 0.0% | Camille 185/204, 0; Si 148/183, 1; Laevatain 218/248, 0; Arcane 291/306, 0 |
| f4d7 | Tower 24 | Laevatain, Si, Camille, Arcane | +8.4% | Laevatain 183/213, 18; Si 113/171, 18; Camille 143/173, 21; Arcane 258/293, 14 |

What stands out, for the next accuracy round (each still open; `zmdlogs offsets` names the first six, recorded as
open entries so the log suites pass: since round 27 each fixture's `openOffsets`, with why, no longer
OFFSETS_EXPLAINED entries in packages/logs/src/buildoffsets.ts; a fit or a stageFactors entry drops its line):

1. Fixed: c703's Crushes, Tower 24's status rules (an infliction consumed gives Vulnerable, a Vulnerable consumed the
   first element; c703 −48.6 → −2.3%) — docs/journal/2026-12-01-09-stages-tower-24-s-status-rules-hard-11-s-and-ruan-yi-s-phase.md.
2. Fixed: Hard 11's ×0.1 phase as `stageFactors` (8bca, c627) — the same entry.
3. Fixed: Ruan Yi's ×0.05 guard as `stageFactors` (94e2) — the same entry.
4. Fixed: 1b17's Pogranichnik (weapon skill 2 at 9) and Endministrator (basic attack 9; the virtual id's other groups
   at 12, as c703's all four) — docs/journal/2026-12-01-09-the-1-7-logs-builds-two-weapon-skills-and-a-basic-attack.md.
5. Fixed: 9d9b, Arclight's weapon skill 3 at 9 (the log lists its team buff at level 9's value; 18 → 434 plain) — same
   entry. `zmdlogs offsets` now names such a weapon (listedSkillLevels).
6. Fixed: aff7's Kay (attribute nodes 2), its two Heavy Rams (severalTargets) and the enemy's own ATK buff read as the
   team's (also e49e 92–108 s) — same entry. The Hard 11 logs' Kay: attribute nodes 2 fitted in 8bca and c627
   once their ×0.1 phase was in (the stages round's entry: 74 of 77, 38 of 40). aff7's JET combo buff: the log
   stops listing it after 19.1 s though Kay's later combos should refresh it, and her later hits fit with it on (a
   listing gap, not a kit error).
7. 802e's Rossi −13.0% is a hidden hold's ("Rossi's combo Crit DMG window"). **e30b's Typhoeus
   −10.3%**: the Amp fixed (round 30,
   docs/journal/2026-12-01-12-round-30-team-buffs-tangtang-s-dive-that-hit-nothing-xaihi-s.md); Arcane's Corrosion left.


**The stages against their BuffData** (round 30, docs/journal/2026-12-01-11-round-30-stages-tower-24-s-and-tower-21-s-rules-from-their.md):
Tower 24's rule now read from its born and team buffs (shape and values as the text; its SP natural, not returned:
no verdict moved); its Stagger 12 s (the born buff's PoiseRecTimeScalar +1; 2495 −6.3 → −6.0%); Tower 21's "SP Regen
Rate" is buff_tower_021_atb_gain_up, natural SP from skills × 0.7, not the regeneration (no verdict moved, SP short
96 → 124: 9c13 23 → 51). **Ruled out:** a guard in the stage's buffs (none: "no_guard" is Vulnerability); the guard
per damage unit by `reduceDamageForGuard` (every operator unit false but Laevatain's Forged Swords, two of whose three
45.42 s swords were blocked); Tower 21's regeneration cut (the data's filter is skills' natural SP). **Still
possible:** the guards as a side (hits at one ms split both ways: 2de9 42.65 s, 2495 3.49–3.72 s; in-game test 117),
so c703's, 2495's and 2de9's guarded hits stay unwritten and f4d7's a factor; the Tower 24 Stagger windows still
0.6–3.6 s longer in the logs than the engine's own in three fights (c703 ×2, 2de9) and 3.1 s shorter in f4d7: which
holds stretch it; 9c13's shortfall (its Kay's natural SP × 0.7; 44 SP with `kay-pickups all`): an SP source the
replay lacks there; the stage's Vulnerable stacks shattering a Solidified enemy (2495 45.47 s, one case) and the
bursts' timing (the log's 1.0–2.3 s after a Crush, the replay's 1.0–2.1 s); Ruan Yi's guard from her data
(buff_common_mini_poise_break_ruanyi's weakness buff, in neither source). Hard 11's phase from its boss's own buffs:
fixed (round 32, docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md: the born
buff ends State_Cold_hdg010, ×0.1, at the Stagger break). **Its start stays the log's** (round 33,
docs/journal/2026-12-02-11-round-33-stages-hard-11-s-phase-start-stays-the-log-s-hard.md): the boss's skill
eny_0090_wgabyss_skill01_hdg010 creates State_Cold_hdg010 at its frame 0 (the only creator; skill01_end_hdg010 ends
it), cast when its AI decides (aiconf_eny_0090_wgabyss_hdg010: in neither source, `node scripts/data-ls.ts
aiconf_eny_0090`), and the logs record no boss action. Ruled out: a fixed time from the timer (8bca's phase starts
after 12.398 s, c627's at or before it, c6d8's at 14.46–15.75 s; the three use the same skill and buff files in 1.6
and 1.7); State_Normal's HP_Aim (its HP at the start − 0.15) as the first phase's trigger (the damage logged by each
start, 157–174k, 157k and 238k, is 6–10% of the fight's 2.48M total, under 15% of any Max HP the boss can have);
one damage threshold with a fixed lag (c627 started 0.7 s after its 156.5k, c6d8 3.1 s or more after the same).
Still possible: the AI's own order of skills (its first skill01 after some opening action), a damage threshold
checked only between the boss's actions; the AI file decides it if a source ever ships it. State_Cold_hdg010's
PoiseDamageTakenScalar ×1.5: read, not applied in the replay (it follows the log's bars); a simulation applies it
inside its `breakPhase` enemy action's phase, started at the log's start (round 71).

**What these logs have left, by damage** (measured at 80f18c6, `zmdlogs totals <fixture> --kinds`, % of each fight's
logged total):
1. **8bca +13.1% → +2.9%:** Fixed: Typhoeus's 77.10 s burst and 75.3 s combo arrows (+7.7%) were a combo the
   placement made at 73.71 s from her Barrage Array's last four ticks after her ultimate's stop (not a missed shot):
   its conversion gave the Hunting Arrows her plain 76.78 s shot shows she hadn't — logcasts.ts `worldToCome`,
   docs/journal/2026-12-01-09-typhoeus-2ca3-s-hover-was-a-pause-the-fixtures-pauses-test.md. 68.53–69.72 s's ×1.56
   is fixed at 13c7fd2 (Liino's ultimate amp and ATK, cosmovoice, now in the replay: the 28 hits match). The
   breaking hit at 69.84 s (Liino's bomb, 4,425): fixed, round 32 (+2.8 → +1.2%;
   docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md: the phase is the boss's
   State_Cold_hdg010, ended at the break, the hit listing a Stagger bar there inside it). Left: the other hits of that
   ms read ×1.3 (the Combustion tick exactly; Arcane's attack 1 ×1.43, a further ×1.1 open) before the log lists
   Staggered at 70.46 s, where the replay's window starts at 70.33 s (after the break's 14-frame hold): the game's
   Stagger multiplier is on from the break itself (c627's four Tangtang hits at 59.23 s read ×1.3 too, matched under
   the `stagger` reading's other side); the ×1.1 is a kit's vs-Staggered bonus the replay's Stagger doesn't have there.
   Round 33 (every development log's breaks, scripts/probes/stages/break-ms-hits.ts: the hits at a break's ms and in
   the 600 ms after):
   not every hit of the break's ms. At 13 logs' breaks the other hits of that ms read ×1 where the replay has them
   Staggered (19 hits at −23.1%: 7910's Tangtang hits after Ardelia's breaking bomb, 2fd9, 8555, c83c, f879, …), at
   others ×1.3 where it hasn't (c627, 8bca, 0c14, 1b17, c4f3, d572: 12), the same operator and event either way (c627's
   and 7910's Tangtang ultimate hits, both listed after the breaking hit): neither the log's order in the ms nor the
   event tells, so the check's two-sided reading stays; every hit in the hold after a break matches Staggered (none at
   ×1.3 off). Still possible: the order within the game's frame (a hit's damage before or after the bar's break).
2. **94e2 −6.6% → −6.0%** (mismatch 28 → 1): Tangtang's part fixed (round 30: her early rogue wave at 38.32 s, ×17.5 a
   stare tick, came from a dive that hit nothing; the replay ran the stare on and placed her Riot Bringer Waterspouts
   as a battle skill: shots replay-only, spouts without dmg_up_water_ult, a Bonekrusha layer used up the game kept, so
   the 43.76 s battle skill has two layers) — docs/journal/2026-12-01-12-round-30-team-buffs-tangtang-s-dive-that-hit-nothing-xaihi-s.md.
   Not will_susc: the replay applies it; the log lists buff_wpn_funnel_0016_will_dmg twice per application (a lane with
   effects 1 and one with effects 0), and the listing's reading counts one. Fixed (round 31, −6.0 → +1.7%): Last
   Rite's Mirage never fired because the replay had Si controlled at Arcane's 23.73 s attack 5 (no hit with Stagger
   in 94e2: every basic cast's operator was "controlled"); the Mirage's own landing now shows the controlled Final
   Strike — docs/journal/2026-12-02-02-round-31-tangtang-last-rite-and-kay-control-from-a-mirage.md. Left: Tangtang's
   replay-only Riot Bringer spouts after 42.43 s (+1.8%, Ruan Yi's rush; "Tangtang, Last Rite and Kay: what round 31
   left").
3. **2495 −6.3% → −4.5%** (plain 128 → 140): its early wave (42.37 s) and Riot Bringer spouts fixed with 94e2's (the
   spouts anchored in the world's time across Arcane's ultimate stop and Liino's combo slow-down, pinned). The
   +1.1% a first measure showed was the old battle-skill placement offsetting the statuses below. **Left, for the
   Stages question:** after the 45.47 s Solidification and Shatter (both right now), the log has Arcane's Nature burst
   at 48.83 s and her 52.07 s Corrosion, the replay her bursts at 45.67 s and 53.10 s (±3%): the game had a Nature
   on the enemy before her 46.01 s touch (the touch alone gives one stack) and a non-Nature element at 52.07 s. Tower
   24's conversions (a Vulnerable consumed gives the first element: the Shatter consumed one) are the first candidate,
   the touch's element (test 33) the second (round 31: the 48.83 s burst is her 44.07 s array's, held past Liino's
   stop, no conversion needed; the 52.07 s Corrosion needs the touch's Cryst, reading `press`: "Arcane's remaining
   error" item 3); Kay's 58.17 s burst replay-only (+3.1%). Round 31: Kay's arsenal values are a touch salvage at
   9.95 s (G1) and Sweet Deal's twin lanes; Tangtang's 50.31 s spout Susceptibility (×1.076 on 56 hits; the Arcane
   agent's ×1.09 left on Arcane's and Kay's Nature hits at 57.5–64.2 s in 2495 and 9c13) comes once her 0.15 instance
   ends, which the replay holds 4.4 s too long through her stare's freeze: both in "Tangtang, Last Rite and Kay: what
   round 31 left".
4. **c627 −4.5% → −0.7%:** fixed (the 61.2 s battle-skill shots were Riot Bringer spouts after a 60.46 s dive that hit
   nothing; the spouts detached: a finisher no longer ends their cast) — the same entry. Left: Arcane's 61.9–62.3 s
   lasers log-only (−0.9%); 34.61–34.96 s ×1.14 and 42.08–42.18 s ×1.39 inside the ×0.1 phase.
   Round 30 (Stages): the other Hard 11 logs have such bumps too, at other factors (c6d8 40.34–40.80 s ×1.09, 13
   hits, four operators; 8bca 5.76–5.98 s ×1.09, two), so no one constant. **Ruled out** (round 32, the boss's
   BuffData fetched): its own buffs (State_Cold_hdg010 a flat ×0.1; State_Normal / _Weak, skill01_01–03,
   skill03_coldfire, normaltag carry no damage-taken attribute; 8bca's bump is before the phase). Its 59.23 s
   breaking hit (Arcane's seal, 706 for 7,058): fixed with 8bca's (item 1; −0.9 → −1.2%, per-hit |error| 1.94 →
   1.76%: the 7,058 had offset the deficit, now Arcane's 61.9–62.3 s lasers and the bumps).
5. **c703 −2.3%:** (round 31: Tangtang's ultimates now at their presses, plain 683 → 697: the 129.40 s early wave
   had put the third at 122.47 s) the 132.58 s Crush (the fight's last hit, −2.3%: its cast the replay's tail); Tangtang 47
   mismatches (the 4.5–5.8 s guard, ×0.934 at 12.86 s); Perlica's 52.38 / 119.88 s Electrifications ×0.776. Its 18
   Cryst-burst twins at one ms (two-targets.ts, the Builds round) are the stage's n − 1 bursts after each Crush (two
   Crushes of 3 stacks and eight of 4: 1 + 1 + 8 × 2 same-ms pairs), the replay's at the log's values: one target.
6. **2de9 (unchanged −2.4%):** Zhuang Fangyi's 70.70 s ultimate-strike landing log-only (−1.5%).
7. **f4d7 +1.4%:** Laevatain's 109.07 s `ult_attack4 hit_2` replay-only tail (+0.5%), Si's combo ×0.256 in the 6.0 s
   guard (round 30: at 5.89 s one of two same-ms combo hits ×0.2, the other ×1; the guard a side, test 117).
8. The screen refuses `chr_9000_endmin` as "no kit" where the importer reads it as the Endministrator (1b17 and c703
   were imported); a tooling point (docs/friction/2026-12-01-1-7-log-refresh.md).

## Tangtang, Last Rite and Kay: what round 31 left (2026-12-02)

Round 31 (docs/journal/2026-12-02-02-round-31-tangtang-last-rite-and-kay-control-from-a-mirage.md) fixed 94e2's
Mirage (control from its landing), 9c13's and c703's ultimates (the early wave out of the realignment, the stares on
the world's clock) and 9c13's battle-skill tick across the stop. What stays:

- **Tangtang's stare freeze:** fixed in round 32
  (docs/journal/2026-12-02-08-round-32-tangtang-a-control-ended-early-gives-its-held-time.md): an engine action ends a
  control early and gives the held time back (`endControl`), and the stare holds no enemy timer by default (kit
  assumption `tangtang-stare-freeze` `none`). Open points: "Freezes: what round 32 left" below.
- **94e2's Riot Bringer spouts after 42.43 s** (8 replay-only, +1.8%) and its 44.40–45.47 s battle-skill pairs: the
  log has one spout of two from 42.43 s and none 43.0–43.7 s, Ruan Yi rushing (her guard, the boss leaving at 45.71 s);
  positions, no rule.
- **7910's battle-skill pairs at 18.70–19.73 s** replay-only beside pinned ones (a cast's 23 spout2 slots, the
  logged ones held by Liino's and Tangtang's combo slow-downs, the unlogged ones at their kit frames).
- **Last Rite, c3c7's Mirages at 8.61 and 66.49 s** come 1.0 and 1.1 s after Si's Final Strikes (7.59, 65.37 s), as
  9 frames of world time across Ardelia's combo stop (the log has no hit 7.69–8.51 s) and Xaihi's (65.37–66.26 s):
  the replay places those combos at 8.04 and 65.69 s from their projectiles, their stops after the Mirage's landing
  (Ardelia's and Xaihi's combo placement, not her kit).
- **Last Rite, 9555's first Mirage (16.26 s, `_phantom_main`)** is the log's first hit: her battle skill and the Final
  Strike that fired it came before the log; the replay's inferred battle skill (castsFromTriggerHits) runs its
  controlled path (perfusion at frame 32, 16.53 s) and its perfusion fires a replay-only Mirage at 21.57 s (2 ×
  11,446). **Still possible:** a firing the log shows by its own landing as a log-driven event (as valuefirings.ts
  does for the dive), with the cast before it.
- **Fixed: Kay's touch salvages (G1)**, log-driven since round 32
  (docs/journal/2026-12-02-07-round-32-kay-a-bash-with-no-enemy-there-a-battle-skill.md: trigger `touch_salvage`,
  choices.ts loggedPickups). **Still possible:** a simulation's touches (none: the owner's play notes, weapons picked
  up only when not using the battle skill, after three combos; a reading would need a rule for when).
- **Fixed: 543f's 22.53 s bash** (a tail with no enemy there is cut before its first landing; same entry). What its
  kept replay-only landings had offset: 543f −5.2% (offset undone), Arcane's 35.46 s Nature burst, Kay's 41.81 s and
  Typhoeus's 47.05 s log-only: the Nature stack at Arcane's 34.47 s battle skill (round 34: Arcane's and Kay's land
  under `window-reaction` `press`, "Kay: what round 34 left"). **Ruled out:** Kay's forced burst
  leaving a Nature stack (2495: no burst from her 54.70 s bash after her 53.41 s forced burst). **Still possible:**
  Arcane's 32.18 s WILL touch Nature (test 33; the replay's window last opened at 11.73 s on Cryst, the 30.03 s Cryst
  and Kay's Corrosion kept out by her cooldown, ready 31.47 s, press 31.57 s): docs/tried/2026-12-02-no-enemy-needed.diff.
  543f's 33.17 s Combustion (round 31's Arcane agent) came with it: the 30.02 s bash's ticks now match from 32.08 s.
- **Fixed: af7c's Nature stack before Arcane's 4.28 s battle skill**: Kay's bash, logged at 1.72 s with Stagger 10,
  was placed on her leap's slot (same entry). **Decided: Sweet Deal's counts** (ATK listed 4–8× against the replay's
  3×, Arts DMG 2–5 instances against 1): the damage says the replay's cap. `zmdlogs hits 2495 2ca3 9c13 af7c --layers
  chr_0040_sweetpie:wpn_lance_0017.atk`: listed 4, implied 3 on 357 of 392 hits; listed 5, 3 on 151 of 192; Arts DMG
  over her nine logs, implied 1 on 368 of 432 hits at one instance listed, 693 of 840 at two. The log reading caps a
  layered buff at its kit's maximum already (logeffects.ts countedInstances); only the `differences` lines show the
  listing's count. The Liino agent's 9c13 ×1.10 on Kay's ultimate: Tangtang's weaker spout Susceptibility (0.10) the
  replay lacks (the controls lead), 101,097 with it against the logged 103,304.

## Kay: what round 34 left (2026-12-02)

Round 34 (docs/journal/2026-12-02-16-round-34-kay-a-capped-kill-judged-by-its-uncapped-value-a.md), her nine fights
ranked with `zmdlogs groups 2495 2ca3 543f 8bca 9c13 af7c aff7 c627 d7fb --operator Kay --runs` (53 non-plain hits of
576, Σ |logged − primary| 75,945):

- **Fixed: a capped kill's uncapped value is the hit's own damage** (2495 64.18 s, 55.7% of that sum). Across every
  development log's capped hits (scripts/probes/kay/capped-kills.ts) 54 of the 63 single-target killing blows with a
  primary reading are plain at their uncapped value (4e5e's 261,745, which logcheck.ts called "×13 the prediction",
  among them), 3 more match by the log's listing; the check now judges a capped kill by it (a mismatch where nothing
  fits, no longer "unquantified"). 2495's Kay bash (×1.543) and Arcane's Nature burst at the same ms (×2.045, no
  uncapped value) are Hot Work's Nature DMG after the 52.07 s Corrosion: both plain under `window-reaction` `press`,
  with Arcane's ×1.325 hits 60.7–63.2 s. **Still possible:** nothing for the kill; the Corrosion is test 33's.
- **Fixed: a kept cast's jumps** (casting.ts endCurrentSkill `keep` takes the kept cast's jumps and ends on its kept
  items: keptJumps; d572 1.4 → 1.1%, nothing else moved: 543f's case was already drivers.ts's by its landings).
- **543f's Nature chain: fits under `press`** (Arcane's 32.18 s touch must give Nature for her 35.46 s burst and Kay's
  41.81 s). Her window was last opened at 11.73 s; the cooldown (ready 31.47 s) kept out the 30.03 s Cryst and Kay's
  Corrosion; she pressed at 31.57 s. Reading the latest event the cooldown kept out, within a window's length before a
  press the replay found shut, is now part of `press` (landing.ts windowSourceAt): the touch takes the Corrosion's
  applied Nature, 543f plain 249 → 257, −5.2 → +1.4% under `press`. Under `consumed` the same rule gives Cryst and
  measured worse (543f 249 → 170; docs/tried/2026-12-02-window-shut-seen-consumed.diff), so the default stays: test
  33. **Ruled out:** "a window opens while the cooldown runs" as a general explanation of presses the replay finds
  shut: of 143 such presses in the single-target development logs, 53 had an event kept out before them and 29 within
  6 s, 90 none (scratch census, round 34).
- **Kay's remaining runs are teammates'** (the 2495 kill aside): Liino's Bedazzling Night Debut ATK layers
  (buff_wpn_lance_0014_damageup, 0.098 each): 2495's Combustion ticks ×1.060 / ×0.943 (36.77, 41.21, 46.01, 59.16 s)
  and d7fb's 21.37 s burst (its kit buff wpn_lance_0014.atk at its boundary: 19,808 exact); Tangtang's spout
  Susceptibility (9c13 58.25–59.25 s ×1.022, 51.64 s); Typhoeus's Barrage Array on 543f's 21.82 s burst (×0.935,
  replay only); 2ca3's opening ultimates (23.41 s ×0.884, above). **Fixed: 2495's ticks** (round 35,
  docs/journal/2026-12-02-20-round-35-order-a-tick-s-atk-from-the-tick-before-its-dmg.md): the game takes a
  Combustion's ATK again at each tick for the next one (combustion-snapshot `last-tick`, the engine's already) and the
  check now reads a buff the replay can't judge that way too (logcheck.ts tickSnapshotSource); its DMG bonus comes from
  the tick itself (combustion-snapshot-zones). Not a listing lag: Kay's own hits between ticks read their own listing.
  Rossi's bleed retakes its ATK each tick too (tick-snapshot). **Ruled out:** a listing lag (Kay's 58.57 s ultimate
  hit and 59.03 s burst read the listing without the layer, the 59.16 s tick has it); the whole attacker side from the
  snapshot (e989's ticks follow Camille's Heat DMG layers at the tick itself). **Still possible:** 4e5e 68.45 s,
  Camille's own tick keeps her talent's fifth Heat DMG layer its listing lacks (the one tick against the zones); the
  tick before where the log shows none (f978 41.87 s, 3.1 s after the logged one: unlogged ticks between, or none);
  the status pairing reads a tick's fit at its own listing (buffreplay.ts pairStatuses' asChecked).

## Freezes: what round 32 left (2026-12-02)

Round 32 (docs/journal/2026-12-02-08-round-32-tangtang-a-control-ended-early-gives-its-held-time.md) built the end
of a control before its time (`endControl`; clock.ts freezeEnemy records what a freeze held, endControl gives it
back) and found that Tangtang's stare holds nothing in the logs that decide it.

- **Ruled out:** the stare holding the enemy's timers its 4 s (the replay kept 9c13's 0.15 Susceptibility 12 s past
  its logged end) and holding them until the dive (the data: the dive's jump past the first aura finishes the
  debuff, the aura of entity frames 128–136 puts it on 8 frames more). From the spout Susceptibility's logged ends
  (the last listing of the stronger instance and the weaker's first, `zmdlogs replay <fx> --trace-buff
  chr_0027_tangtang:spout_susceptibility_3` for the replay's holds), the hold the stare can have had is 0–0.12 s in
  9c13 (Tower 21; at its dive 1.35 s in), 0.19–0.51 s in 2495 (Tower 24; 1.33 s) and 0.30–0.43 s in c703's second
  stare (Tower 24; 1.33 s): the dive reading's 1.4–1.6 s also keeps 9c13's stronger instance past the spout ticks, so
  its weaker one never starts and the 54–58 s hits lose 0.10 (`measure --hits`). Every Tangtang stare of the
  development logs ends with an early wave (a dive), 1.2–1.4 s after its first stare except 7910's and b7b3's (stops
  between); none shows the no-dive case.
- **Still possible:** (a) these bosses ignore the stare's dilation: game 1.7 replaced both freezes' control-immune
  tag check (188749032, 1.6) with `countAsControlled` on the dilation (`diff` of the two pins' BuffData
  buff_chr_0027_tangtang_ultskill_debuff and buff_chr_0036_jsspsi_normal_skill_hitstop), and all three deciding logs
  are 1.7 bosses (rank 1 and 4); 7910 (1.6, Tower 15, the stare running its whole 4 s before Liino's stop) fits a
  little better without the freeze too (damage 2.3 → 1.9%, plain −1); (b) a freeze holds the enemy's own timers but
  not the operators' debuffs on it. Si's freeze measured without its hold
  (docs/tried/2026-12-02-si-immobilization-holds-nothing.diff): 9 development logs better on 1.6 and 1.7 alike (b6aa, the log that once showed it holding
  Xaihi's debuff, among them), but the hold-out's |damage error| 7.0 → 7.4% and 7b54, 1b17 worse: the freeze's
  evidence (clock.ts freezeEnemy, 2026-11-13) wants re-reading per log before a rule moves. In-game test 37's
  Tangtang Run B (no dive, a dummy) decides whether the stare holds anything on an enemy that can be frozen.
- c627 (hdg011, 1.7) got 0.1 point worse without the stare's hold (−1.2 → −1.3% on main after the stages round, no
  verdict moved).
- Round 35 (the freezes branch): Last Rite's combo dilation is Si's Immobilization's to the field without the
  control (applyTags Immobilization, countAsControlled), and it holds nothing in her logs; layer-1 dilations that
  aren't controls hold no clock (docs/design/timeline.md "Slow-downs"). So where a freeze does hold the enemy's
  timers, the control holds them, not its dilation: a re-reading of Si's freeze per log reads her Immobilization's
  control, and Tangtang's stare (a control too) still holds nothing in the three deciding logs.

## Purrchena: what her round left (2026-12-01)

Fixed this round (docs/journal/2026-12-01-05-purrchena-99fb-s-level-and-potential-her-second-events-are.md): 99fb's
level and potential (a broken roster entry: level 90, one attribute node, P5, `fit-build --levels`); her second cast
events (an entity's start, entityevents.ts); her giftbox items and Prezzies read from the log (choices.ts,
TimelineScenario.loggedChoices); delayed triggers' conditions settled per kit (tests/kit-delayed-conditions.test.ts).

**Still possible / open:**
- 99fb's level and node count are one constant (`fit-build --levels`: level 90 with one node, level 92 with none and
  level 98 with weapon level 66 all fit 27–28 of 32): the record's weapon level 90 picks level 90; a second log of
  this player's Purrchena would decide it.
- `chance` triggers (actions.ts's other draw: a trigger's own `chance`) still roll on seed 1; only `choose` actions
  of cast triggers are read from the log. A landing from a roll isn't marked in the views (friction
  docs/friction/2026-12-01-purrchena.md point 1).
- A choose whose logged option the kit's weights give 0 (the giftbox's combo_last: never the same item twice) is
  left to the roll; none in 04d4's twelve combos, 99fb's two or 146d's seven.
- Xaihi's crystal_heal amp: the log lists buff_chr_0011_seraph_potential_1_atkup on Xaihi (c3c7 8.51–17.30 s,
  17.60–50.72 s), the kit gives it to the Final Strike's operator; not checked further (the event-time `if` is the
  data's: the listener creates the heal buff, its tick is unconditional).
- The giftbox's landing 1.3 s later in 99fb (heal at 39.61 s, 3.36 s after the 36.25 s press) than the kit's frame 61
  (04d4's at +2.0 s): the projectile's travel, which the data doesn't give.

## Several targets: the one-sided landings ranked by cause (2026-12-01)

**Shows** (base 52d6ea2; `zmdlogs totals <6339 7b54 9c6e f574> --json`, each landing's share of its fight's logged
total, summed over the four fights, so the row's means are a quarter): mean |damage error| 14.3%, log-only 68.9
points, replay-only 35.6, |matched| 26.8. Per fight: f574 −27.4% (matched −11.2, log-only −16.3), 6339 −15.6% (−10.0,
+7.8, −13.4), 9c6e −11.3% (−1.3, +12.3, −22.3), 7b54 +2.7% (+4.2, +15.4, −16.9). By cause, largest first (a group's
points are its landings' shares at the base; journal docs/journal/2026-12-01-04-several-targets-the-one-sided-landings-ranked-kill-twins-and.md):

1. **Hits on shielded slugs** (Hard 33: the casts and landings the game made on a slug whose number shield took them,
   0 damage, unlogged; 6339, 7b54 and f574 are all Hard 33), about 60 points in three shapes:
   - **What they gave is missing** (about 25: f574's matched −11.2 and most of its −16.3 log-only): Akekuri's combo
     at 10.47 s, no hit or event logged, shown by Thermite Cutter's layers and Frontiers listed from 11.20 and 11.68 s
     (477 ms apart, as her logged combos' landings, 418 / 440 ms, whose SP starts the same runs at 25.80 / 26.22 and
     39.82 / 40.26 s); without it every hit 12.65–22.03 s read ×1.207 low (`zmdlogs differences f574`: the two buffs
     "log only" on 43 hits) and no slug's state fitted their twins. **Applied 2026-12-01** (the Purrchena round,
     castassembly.ts castsFromSpBuffs, docs/tried/2026-12-01-casts-from-sp-buffs.diff): a cast shown only by its SP
     grants' buff runs (listed-casts `inferred`): measured on that branch f574 −27.4 → −15.7%, plain 33 → 72, the row's
     |damage error| 9.0 → 6.1%, nothing else moved.
   - **Their landings counted** (about 22 replay-only at the base): built 2026-12-01 as replay assumption
     shielded-targets (docs/journal/2026-12-01-07-hard-33-s-shielded-slugs-si-s-artful-intent-carried-past-its.md),
     default `none`. `casts` (a cast none of whose kit landings is logged lands on a shielded target, uncounted, its
     statuses there its own) takes 7b54's Camille 3.07 s, Si 3.40 s and their 4.40 s Heat burst, and Laevatain's
     36.84 s combo, whose kit hit's `if` (Combustion or Corrosion on its target) then lands nothing: 7b54 +2.7 → −5.9%,
     the row 5.0 → 5.8%, because those landings offset its 47–48 s twins (item 3, log-only, gated). Left replay-only
     (no whole cast, or a trigger's): 7b54 Si's 25.77 s Inksoul burst (3.7: the Artful Intent of her shielded 3.40 s
     hit; a trigger's landing goes to the target hit last, and the record is the one enemy's), Laevatain's Combustion
     ticks 39.23–42.53 s on the slug hit at 37.75 s (2.1: a burrow's new shield?), Camille's 33.90 s explosion (0.4),
     Laevatain's 46.47 s attack-5 tail (0.7); 6339 Laevatain's 32.24 s battle skill's explosion and dots (4.3: its
     35.70 s empowered hit logged, so not a whole cast; `landings` takes them and makes 6339 +0.2 → −5.3%), Si's
     10.93 / 11.03 s combo slashes (1.4), Camille's 29.73 s explosion (0.5). 6339's 10.83 s burst mark is gone (below).
   - **What they enabled is missing: fixed 2026-12-01** (the same journal entry): not a shielded press but the 10.35 s
     kill's purge ending Si's Artful Intent, which the game carries into her ink phantom (inkhurteffect's abilityEvent
     1: SaveBuffLifeTime; targets.ts carriedPastKill). Her 10.91 s press is an Initial Stroke, the Inksoul burst lands
     on the logged 19.91 s ink: 6339 −4.5 → +0.2%, plain 124 → 123 (26.31 s, Frontiers' DMG on Si's attack 2, which
     the log hasn't). Its value is the replay's record of every slug (73,466 counted against 60,940 each), the second
     slug's twin still log-only (5.8: a Fixed DMG twin has no reading to fit).
2. **One landing on two targets read as two slots, or as none** (about 21 points; fixed this round, the journal
   entry): 6339 11.31 s, Si's combo final on two slugs, 121,248 uncapped both, capped at 117,149 and 98,788 (the first
   on a slash's slot: matched −10.4; the second's landing the unlogged slot-9 slash nearby, counted as 7,461); 9c6e
   31.088 / 31.089 s and 95.58 / 95.60 s, Typhoeus's burst on both Wanderers 1 and 21 ms apart (5.5 log-only); 9c6e
   79.85 s, her burst's twin capped at 143,320 gated out as fitting no state (4.3). Now: two kills of one key within a
   flush of one value before their caps (equal at one crit, or the crit factor apart) and a used-up cast's landing one
   ms after its last are twins (logcasts.ts placeWith `killTwin`, `usedNext`); a twin takes its twin's landing, not a
   free one nearby (landingpairs.ts pairKitLandings, its `twins` argument, in a fight read per target only: in 207f, a single target, the free
   pairing corrects a placed twin); a killing twin of its landing's uncapped value counts whatever its fit
   (enginecheck.ts fightTotals `killedBySame`). 6339 −15.6 → −4.5%, 9c6e −11.3 → −1.4%.
3. **Twins whose value fits no target's state** (about 23 log-only, "a landing a teammate's hit's", besides f574's):
   7b54 47.18–48.06 s, Si's combo slashes on three slugs ×1.26 high in the replay (15.6: Arcane's Doubles and talent
   Susceptibilities and her weapon's WILL lines, which the third slug lacks and the assignment can't drop: "7b54's
   partial purges" in "Hard 33's Woodcraft Slugs" below); 9c6e 52.80 and 94.32 s, Typhoeus's Nature bursts on the
   Wanderer whose Corrosion and infliction the replay has otherwise (7.4). Under `targets-ungated` they count: the row
   14.3 → 14.6% at the base (7b54 +2.7 → +20.6%, the shielded slugs' replay-only no longer cancelled), so the gate
   stays.
4. **A tail a twin kept** (9.7 replay-only): 9c6e 77.70 s, Typhoeus's floating attack 1 kept (TAILKEPT `shown-free`)
   for her combo's 78.88 s persistent damage on the second Wanderer, a twin no cast's landing holds. Leaving twins
   out of the guard (docs/tried/2026-12-01-tail-guard-twins.diff) cuts the cast but not its 314,793 burst, a trigger's
   landing on the Power Shot: 9c6e −6.9 → −7.5%, not adopted. Still possible: the game's Nature on both Wanderers
   consumed by Arcane's 77.46 s bursts before the Power Shot's burst is due.
5. **Smaller:** 6339 Laevatain's 29.26 s combo hit (1.9, "Hard 33's Woodcraft Slugs"); f574 Mi Fu's attack-4 hit 2
   (14,946) placed on a 1,000 slot at 24.97 and 33.40 s; f574 38.9–42.8 s every hit ×1.02–1.26 (Akekuri's combo
   ×1.26, a buff the replay lacks on the last slug); f574 20.70 s Chen Qianyu's battle skill on three slugs, none fits.

**The hold-outs' log-only (4.7%) is not this:** their largest kind is "a status the replay didn't deal near the
logged hit · physical" (2.08%, unchanged), and "a landing a teammate's hit's" is 0.36% there; no rule of this round
moved a hold-out's total (aggregates).

**Ruled out:** counting every twin (`targets-ungated`, above); the twin-landing rule in single-target fights (207f's
attack-4 twins).

**Round 34 (2026-12-02, docs/journal/2026-12-02-18-round-34-several-targets-yinglung-s-edge-in-the-slug-fights.md):**
7b54's 47.18–48.06 s twins are Yinglung's Edge, 2 layers where the replay counts 3: Si's 33.15 s press, 0.2 s after
the 32.94 s kill of the slug her 29.50 s Artful Intent was on, isn't an Initial Stroke (inkhurteffect at the death,
no Inksoul yet: the ink phantom takes her linkline and the slot moves on to Final Stroke). Built as a `targetDeath`
trigger giving her the Inksoul (Si's `death_linkline`, applied after the merge:
docs/journal/2026-12-02-19-si-s-press-after-a-carried-death-is-no-initial-stroke.md: 7b54 plain 151 → 160, mismatch 48
→ 36, per-hit 5.70 → 4.95%, its total 2.7 → −9.5%, an offset undone: the shielded casts' replay-only points no longer
cancel its log-only landings). **Ruled out:** battle-sub-skills `main-only` (every
Si combo in the development logs, scripts/probes/edge/layer-combos.ts: it breaks 8 that fit, c83c 9.50, 36.25,
82.80 s, 0c14 122.5, e989 7.39, c779 65.41, 8056 143.5, f4d7 116.9, and fixes only 7b54 47.18 s); a press past 20 s
of her battle skill's hit as the ending press, no Initial Stroke (docs/tried/2026-12-02-pull-within-20s.diff: 7b54
2.7 → −17.8%, its 24.81 s stroke took the Link stack the 29.50 s hit lacks without it; 8056 plain 518 → 504: strokes
past 20 s across the boss's phase pause); shielded-targets `casts` as the default on top of the held-back diff (7b54
−9.7 → −11.4%, no verdict; the default since round 35, below). 7b54's 31.89 s combo: fixed round 35 (below:
Camille's move no battle-skill cast, Jade Vessel on).
The recorded value of Si's Inksoul burst per target (the record of its slug, then the phantom's; the replay records
every target's damage). Hard 33's shield break's 20 SP: fixed (round 32,
docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md: 6339 28 → 0, 7b54 18 → 0,
f574 30 → 0 SP short, no verdict moved); which unshielding gives it decided by the slug's own buffs (round 33,
docs/journal/2026-12-02-11-round-33-stages-hard-11-s-phase-start-stays-the-log-s-hard.md, in-game test 119 closed:
stageRules.ts loadNumberShieldRules): 3 stacks per slug, each qualifying hit takes 1 (the controlled operator's every
hit, a teammate's skill once per cast, Typhoeus's floating hits), 20 SP at 0, a burrow restores 3; the stage's
unshielding (one slug at the start, the next at that slug's death only, picked among the living, broken or not)
gives none (the `_zero_first` variant is the story slug's). The replay's rule fits the data's chain in all three logs
(scripts/probes/stages/slug-chain.ts: 6339's and f574's "stage" targets are the chain; 7b54's first slug died no
earlier than 37.19 s by the logged damage, after every other's first hit, so its seven breaks stand). Still possible:
re-breaks after a burrow (+20 each; 7b54 T3's 21.06 → 39.83 s and T7's 16.36 → 47.18 s gaps; the burrow's timing is
the slug's SkillData, Json/SkillData/eny_0129_slwood_*, not fetched: a glob for the lead; no logged cast is short of
SP, so no verdict waits on it); 7b54's T0 the slug Camille's 3.07 s and Si's 3.40 s battle skills and their 4.40 s
burst broke (three qualifying hits, none logged: then the stage's slug was another and the count 6 or 7, either
paying every logged cast).

**Ruled out** (2026-12-01): no purge at all at a logged kill in a fight read per target
(docs/tried/2026-12-01-no-purge-at-kills.diff: 6339 −4.5 → +5.3%, the dead slug's statuses kept); every unlogged kit
landing on a shielded target (shielded-targets `landings`: the row 5.0 → 7.3%).

**Found (round 34): each target's hits sum to its HP.** In a fight read per target that ends in a kill every target
dies of capped damage, so the assignment's per-target sums check it (scripts/probes/targets/target-hp.ts, the HP the
total over the kills): 9c6e nine Wanderers of 369,801, 6339 and f574 eight slugs of 132,072. At b0fcc51 9c6e's
58.90–63.34 s "T10" (78,903) and T4's hits before 58.90 s (290,277) were one target; 6339's two 19.91 s Inksoul bursts
(Fixed DMG, no landing the check reads) both on T3, +60,940 over (T4 −60,937). Fixed in round 34: a unit by its latest
live instance (targets.ts unitsAt; 9c6e's 63.34 s slug one target, −2,870; tests/slow/target-statuses-assignment.test.ts's bound back
to 1). Tried and dropped: unread twins of one key, ms and value on two targets (docs/tried/2026-12-02-unread-twins.diff:
6339's T3 and the next slug exact, no verdict, but the twin's new target breaks the second assignment's ids).
**Still possible:** 9c6e's pair killed at 79.85 s (507,839 / 230,830 against 369,801 each: among equal fits the
assignment takes the target hit last, not its HP left), 6339's two 19.91 s Inksoul bursts on one slug (+60,940), its
11.31 s twins (+33,281 / −33,285), 29.26 / 35.70 s (∓12k), 7b54's
and f574's larger ones (each target against its HP: `zmdlogs targets`, the fixture's severalTargets.hp since round 35).

**Round 35 (2026-12-02, docs/journal/2026-12-02-22-round-35-several-targets-a-buff-s-applying-hit-camille-s.md):**
- **Fixed: 7b54's 36.84 s Laevatain extra hit (8.26% log-only) and 31.89 s Si combo.** Si's 29.50 s battle skill
  went to the slug hit last while its Jade Vessel DMG taken was read on the slug killed at 32.94 s (her Artful
  Intent's); the second replay put its Heat on the wrong slug, so Laevatain's 31.05 s Final Strike absorbed none and
  her 34.47 s battle skill (Melting Flame 3, not 4) wasn't the empowered one. targets.ts appliedHitTargets moves a
  buff's applying hit to the target that had the instance where the evidence is one-sided. With it her 36.84 s combo
  (its event only) finds Combustion and lands 72k replay-only, which shielded-targets `casts` (now the default) puts
  on a shielded slug. The 31.89 s combo fits 1 Yinglung's Edge layer with Jade Vessel on: Camille's 16.59 s move is no
  battle-skill cast (vesperwings-move-cast `none`, the default; 6339's 28.39 s combo, the old evidence for `battle`,
  has its 3 layers without it since Si's death_linkline). 7b54 plain 160 → 187, mismatch 36 → 19, −9.5 → +2.3%.
- **Ruled out:** the HP check inside the greedy assignment (docs/tried/2026-12-02-hp-check-assignment.diff): as a
  filter the sums come near the HP (9c6e's pair +138,038 / −138,971 → +28,576 / −29,509, 6339's 19.91 s bursts exact)
  but f574 −15.7 → −18.7% (its 35.68 s lift lost); as a tie-break among equal fits only 7b54's total moved, by a
  replay-only burst. The applier rule without its guards (9c6e's 57.96 s Arcane ultimate and her talent
  Susceptibility moved: the next slug's sum −308k). What Jade Vessel's asChildBuff / finishWithNextSkillIfNotInherited
  do at 31.89 s: nothing (the trigger is on).
- **7b54's remaining one-sided, ranked** (`zmdlogs totals 7b54 --kinds`, after the round): its 48.06 s combo final on
  the second slug, 72,464 log-only (6.9%): both finals at 48.06 s are kills of one state (uncapped 88,488 and 132,733,
  the crit factor apart), ×1.328 above the reading (66,628), so a twin no target's state fits (item 3; the slashes
  before it are plain with 2 Edge layers: what the final alone has is open); Si's 25.77 s Inksoul burst, 3.7%
  replay-only (the Artful Intent of her shielded 3.40 s hit: its burst on the shielded slug would deal 0, but a
  trigger's landing isn't a cast's for `casts`); Laevatain's 39.23–42.53 s Combustion ticks (2.0%, on the slug hit at
  37.75 s); Arcane's 47.39 s Heat burst log-only (0.8; the replay's 46.70 s one is gone with the per-target statuses moved), Laevatain's 46.47 s attack-5 tail (0.7).
- **Still possible:** an assignment that searches (pairs of targets alive together, hits that fit both equally moved
  to meet each target's HP and each kill's capped value), judged by the second replay's statuses, not the sums.

**Round 37 (2026-12-03, docs/journal/2026-12-03-07-round-37-several-targets-delayed-and-series-twins-every-twin.md):**
base 7d6f560's kind table (mean % of a fight's logged total, the six fights) had log-only "landing a teammate's
hit's" 5.20% and "a landing the replay didn't land" 2.31%; ranked (`zmdlogs totals --all --side log --several`):
e2db 32.73 s 10.1%, 7b54 48.06 s 6.9%, 6339 19.91 s 5.8%, f574 20.70 s 3.5 + 1.6%, f574 35.68 s 3.1%, aff7 22.47 s
2.9%, 9c6e 94.32 s 2.7%.
- **Fixed: a delayed landing on the second target** (placeWith `delayedAgain`): e2db's 32.33 s Power Shot reached both
  Heavy Rams (its arrow logged twice), its burst killed one at 32.60 s and came on the other 0.13 s later (167,325, the
  replay's value exactly), which no twin rule took: the burst slot was used up. e2db −10.3 → −2.2%.
- **Fixed: a series' twin by time** (placeWith `byTime` without the alike value where the next slot is the same kit
  hit): 9c6e's Barrage Array ticks on two Wanderers at 54.63 / 54.95 s (554 and 785) were four slots; the array ran out
  two ticks early and its last two opened a combo 9.9 s inside its cooldown (COOLDOWN gone, its four replay-only
  arrows and its Sign conversion too). 9c6e 4.8 → 4.4%.
- **Fixed: every twin counted** (several-targets `targets` now counts a landing on each target its logged hits are on,
  a kill at no more than its capped value; the old gate is `targets-gated`): 7b54 48.06 s (Si's final killing two
  slugs at one state a crit apart), f574 20.70 s (three slugs, each its own state) and 35.68 s, aff7 22.47 s and 9c6e
  94.32 s (Typhoeus's burst ×1.17 and ×1.30 under the reading on the second enemy: a debuff, or the infliction its
  Power Shot consumed, on the first only). Row log-only 7.9 → 1.9%; offsets undone: 7b54 2.3 → 8.6% (its replay-only
  6.8%), 9c6e 4.4 → 10.6% (below).
- **Ruled out:** 9c6e 77.70 s's replay-only burst (9.7%) as Arcane's 77.46 s Nature bursts taking the Power Shot's
  burst away (the round-34 lead): of 20 floating-shot arrows with a teammate's Nature burst logged before her own, 17
  have her burst logged (scripts/probes/typhoeus/power-shot-bursts.ts). The stage's HP restoration after a kill (Hard
  1, aff7 / e2db: "the remaining enemies … gain ATK and HP restoration") as the cause of their log-only: every logged
  hit is counted at its landing, so restored HP moves only the second Ram's kill time and its HP sum, not the totals;
  their log-only was the twins above.
- **Still possible, ranked** (after the round): 9c6e 77.70 s burst replay-only 9.7% (the 77.36 s shots, 17,822 on both
  Wanderers, ×0.74 the Power Shot reading, may be plain: a Hunting Arrow the game didn't have; the replay's arrows
  3.5 from its 53.47 s combo at 7 Signs, `zmdlogs stack chr_0034_typhoea:arrows 9c6e`; the 63.34 s shot's burst is
  missing because the shot killed its slug; with two targets her Signs come per target, which the replay's one enemy
  doesn't give: the kit's question); 6339 19.91 s Si's second Inksoul burst 5.8% (Fixed DMG, no reading: the replay's
  record is every slug's, 73,466 against 60,940 each); 7b54 25.77 s Inksoul burst 3.7% replay-only; 6339 32.97 s
  Laevatain's battle-skill head 2.2%; 6339 29.26 s Laevatain's combo hit's `if` 1.9%. The assignment: aff7 and e2db
  make three and four targets of two Rams (a none-fits hit goes to the target hit last, and Arcane's WILL debuffs,
  one instance in the replay, are decided on both Rams), so a Ram's state flips between its hits; `zmdlogs targets`.

**Next:** 9c6e's Hunting Arrows at 77.36 s (a Typhoeus kit question: her Signs per target); an assignment that
searches (9c6e's 79.85 s pair, aff7's and e2db's two Rams).

## Fight-wide factor stretches and element-less log buffs (2026-11-28)

**Element masks: fixed** — docs/journal/2026-11-28-14-factor-stretches-and-element-masks.md (a log-only buff
listed without an element acts on its game buff's elements, BuffData CheckDamageTypeMask / CheckDamageType as
`damageElements`; 207f's stage-Electrification special case in the engine check dropped).

**The stretches** (`zmdlogs offsets --all`, last section, at c29f857): 7b54's four, 9c6e's three and 3f78's one
are gone (several-targets per target, 2026-11-27); six were left in four logs. None is a stage factor: no
`stageFactors` entry.
- **4e5e 61.17–66.62 s ×1.083:** Rossi's crit-unknown ultimate stabs (crit source `layers`), each matched by its
  assumed reading; the screen now reads a hit against its verdict's reading where that isn't a mismatch
  (buildoffsets.ts factorStretches): gone.
- **fc63 89.92–110.04 s (×0.951, ×0.909, ×1.132): the replay's inflictions after Arcane's 80.40 s Corrosion,
  `window-reaction`.** Under `consumed` (the default) the enemy keeps Pulse, Gilberta's 87.90 s Nature forms a
  Corrosion level 2 (the log has no reaction event there) and its ramp runs ahead: every operator ×0.97 → ×0.835.
  Under `applied` the Corrosion stays level 1 (107.9–110 s plain), but a Nature burst of Arcane's at 88.53 s
  (and Gilberta's at 88.90 s) the log doesn't have refreshes her Solemn Phalanx WILL buff
  (buff_wpn_funnel_0016_will_atk, kit wpn_funnel_0016.will_burst), which the log ends at 93.72 s: 108 of the 119
  hits off at 93.7–107.6 s read exactly without it (counterfactual tally: `zmdlogs counterfactuals fc63 --from 93.7
  --to 107.6 --assume window-reaction=applied`, the retired probe's view since round 25). The
  log's Nature stacks went to Typhoeus's Power Shots instead (one consumed at 88.35 s, ×1.29 on its burst; the
  replay consumes at 88.03 and 88.70 s). `applied` measured again (2026-11-28, a variant): fc63 mismatch 179 → 95,
  9a80 15 → 27 (its touches, as on 2026-11-26), hold-outs unchanged: still not the default. Still possible: the applied element after a reaction (test 33), the order
  of same-ms events at 84.13 s, the Power Shot's consumption timing. Round 37 (2026-12-03): the stretch is still the
  only one `offsets --all` lists beside 6271's and 9847's. Round 38: `press` with the same-instant rule is the default
  (fc63 mismatch 180 → 91, plain 535 → 574, total 3.8 → 4.0%; its touch 17 placed frames after the Corrosion, Nature).
  What is left (`zmdlogs differences fc63`): Solemn Phalanx's WILL burst buff (wpn_funnel_0016.will_burst) replay-only
  on 128 hits (78 mismatches, ×0.92) and its Susceptibility (will_susc) off on 89: the replay's 88.53 s instance
  (`clock --kit-buff chr_0032_lizhiyan:wpn_funnel_0016.will_burst fc63 --by-damage`: 5 on, 42 off) comes from a
  replay-only Nature burst of Arcane's, the stack her ultimate array added at 84.13 s onto the touch's Nature (`zmdlogs
  statuses fc63 --inflictions --from 80 --to 90`): the replay lands the array before Typhoeus's power shot at that ms,
  the log's shot consumed the Nature first and the array found none (its listing order: the shot, then the array;
  Arcane's array holds the only Stagger bar there, so the bars don't order them). Fixed in round 39 (docs/journal/2026-12-04-05-round-39-several-targets-a-record-on-its-carriers-shots-that.md):
  within a frame's hits, an operator consuming an infliction there goes before the others (schedule.ts
  consumerOperators; by operator, so her own hits keep their order): fc63 plain 574 → 685, mismatch 91 → 16, damage
  +4.0 → +0.7%, 00ae and af7b (round 35's two flips) better too. Still possible: the power shots' consumption times
  (88.03 and 88.70 s against the log's 88.35 s); whether the game's order is the consumer's or the frames' inside the
  logged ms. The per-frame flips don't single the rule out: scripts/probes/order/flip-batches.ts at 5b4c36a (before
  it; 439 frames, orderAt with the unpinned ones) scores consumer first 6 right, 6 wrong of 62 decided frames (1b17's
  Rossi before Si at 6.57 s, after at 128.53 s), forced reaction first 13 of 16, the ID 36 of 62; it lists no frame at
  fc63 84.13 s. The rule was kept on the measure (development 5 better, 3 worse by one plain or 0.1%, hold-outs 2
  better, 0 worse), not as the game's order: a forced-reaction-first rule is the next one to measure. The same order shows in the hidden holds: Lizhiyan's Corrosion ramp
  80.40–95.14 s has 6 replay steps against the log's 7, and under `press` it drops Typhoeus's 87.91 s combo tick series
  as a bound (`holds fc63 --against window-reaction=consumed`: 3.78 → 4.30 s of holds; tests/world-clock.test.ts).
  The boss's own BuffData (`Json/BuffData/buff_eny_0120_klbear*` and `buff_cc_eny_0120_klbear*`, none fetched: `node scripts/data-ls.ts klbear`) is unread.
- **1d91 55.50–59.30 s ×0.929:** Arcane's own strings (the ×0.965 / ×0.929 / ×0.894 steps, "Arcane's mismatches
  after the stage factors": Liino's weapon ATK layers on her); the export lists no funnel_0016 buff, so the WILL
  buffs' counterfactuals fitting as well is a coincidence of size (0.096 Arts DMG Taken ≈ one ATK layer).
- **9847 135.25–141.87 s ×1.043:** Gilberta's Arts Susceptibility value (16 of 24 off hits fit its `values`
  counterfactual: her listed Susceptibility as a Vulnerable-count clock, the roadmap's Gilberta lead).

**Ruled out** for all four: a stage factor (`efsim gamedata enemy`: fc63's and 1d91's tower Files name no phase,
shield or damage factor, 9847's Construct File starts the boss with shield stacks, which would lower the game's
hits, not raise them ×1.043; 4e5e is no stage), a food or build offset (no operator's offset tight across the
fight).

## Game 1.7's data against logs played on 1.6 (2026-11-28)

**Fixed:** each log replays with its own game version's data (1.6 logs on 1.6, simulations on 1.7):
docs/journal/2026-12-01-01-data-per-game-version-1-6-logs-on-1-6-simulations-on-1-7.md.

## Kay (game 1.7): her first three logs (2026-11-28)

Kit: packages/data/kits/operators/chr_0040_sweetpie.json, report docs/kit-batches/batch-5/chr_0040_sweetpie.md. Logs
(1.7, parser v60; first checks before any fix): pending/zmdlogs-af7ca2c6337c (the owner's team: Typhoeus, Arcane,
Liino, Kay with Sweet Deal), pending/zmdlogs-2ca3fd1b7041 (the same four, Sweet Deal), pending/zmdlogs-543f9273c31e
(Typhoeus, Arcane, Kay with J.E.T., Si). The first checks: Kay 0 plain in all three, every hit off by one factor
(×0.94 in 543f, ×0.988 in af7c and 2ca3), Typhoeus 4 and Arcane 3 plain in af7c. Fixed the same day: Sweet Deal's
ATK buff layers (buff_wpn_lance_0017_atkup stackingType 11, maxStackCntKey max_stack: the kit buff's `maxStacks:
"max_stack"`; the logs list three layers on every teammate), then each log's Kay attribute nodes fitted
(`buildOverrides`: 0 in af7c and 543f, 2 in 2ca3; fit-build, 543f 21 of 21 clean; the nodes' materials, Kay being
new). Now Kay 43 plain / 1 mismatch (af7c), 27 / 0 (2ca3), 33 / 4 (543f); Typhoeus 103 and Arcane 61 plain in af7c.
What her kit reads right: her basic attacks, the combo hit, the forced Nature Burst (`forcedBurst`, at the log's ms
±10), the bash at 3 Hot Edgy Naives with its forced Combustion ticks, Bottomless Arsenal's layers.

- **The attribute nodes are fitted, not known:** af7c's 0 fits 36 of 56 with one clean hit (her hits sit under listed
  layers the replay and the log count alike); a weapon level 80 fits 34. **Still possible:** a lower weapon level
  instead (Sweet Deal's skills [9, 9, 4] allow 80–90). **Next:** a Kay log whose player has her nodes.
- **Fixed: 543f 30.02 s, the bash ×2.06**: a tail with no enemy there is cut before its first landing
  (docs/journal/2026-12-02-07-round-32-kay-a-bash-with-no-enemy-there-a-battle-skill.md).
  **Still possible** (why the game's bash kept them): no target at frame 48, the sequence stopped at its
  InterruptAction (no `alwaysNext`, unlike the DamageAction and IfElseAction after it), or the cast cut before frame 48;
  the replay's result is the same.
- **Fixed: af7c's Liino ×1.026**: Sweet Deal's ATK layers the replay lacked, from the SP of the combos landed on the
  4–6 m path (docs/journal/2026-12-01-04-kay-s-combo-paths-by-distance-the-salvage-fix-applied-af7c-s.md; `zmdlogs
  offsets af7c`: Liino +0.0%, 92% tight). Its OFFSETS_EXPLAINED entry is gone (none at e1ffdf5; round 27 moved the
  open ones to their fixtures' `openOffsets`).
- **2ca3's opening ultimates** (10–17 s, Liino, Arcane, Kay, Typhoeus) overlap as placed (tests/logcasts-stops.test.ts
  lists the four pairs; "Ultimates still over each other" below); inside that episode the replay grants Kay's ultimate SP at its first landing (18.93 s), while
  the log's Sweet Deal layer (which that natural SP makes) starts at its last, 24.5 s
  (docs/journal/2026-12-01-02-kay-talent-2-s-picnic-waffle-test-114-answered-the-owner-s.md): `zmdlogs check 2ca3`
  shows Sweet Deal's ATK on every operator 22.9–24.4 s that the log doesn't list (fit the log 24 of 24). From 35.8 s on
  the log lists 4–6 instances of it where the replay has 2–3 (fit the log 70 of 75 on Arcane, Liino, Typhoeus), while
  in af7c the same counts (log 4–5, replay 3) fit the replay 90 of 102 on Typhoeus. **Still possible:** the three
  logged ultimate hits pinned to the wrong cast, the SP's landing. The later counts are decided (round 32, "Tangtang,
  Last Rite and Kay: what round 31 left"): the damage implies the cap of 3 on most hits; 2ca3's 70 of 75 read the
  log's listing without the cap or under its touch salvages' Arsenal layers (37.69, 50.09 s, log-driven since then).
- **543f 19.40 s: a combo 1.50 s before the replay's cooldown had it ready** (COOLDOWN, since her 4–6 m landing at
  20.21 s makes the cast): the log's events at 15.03 and 19.65 s are 4.62 s apart against her 6 s (combo level 12).
  **Ruled out:** Si's ultimate (9.21 s) cutting it: its cooldown cut is slot 0's (Typhoeus). **Still possible:**
  Typhoeus's ultimate stops (15.03, 18.34 s) holding the log's clock but not the cooldown's, the combo's own slow-down
  (`influenceSkillCdTime` 0.25) read otherwise. Round 32: unchanged (`zmdlogs cooldowns 543f`: 4.50 s between the
  placed casts, 1.70 s of it ultimate stops; Kay is in slot 2 of the fixture's team, so Si's cut needs the log's team
  order not to be the squad's).
- **Touch salvages and Picnic Snacks** (G1): the touch salvages are log-driven since round 32 (trigger
  `touch_salvage`, choices.ts loggedPickups; a simulation has none). The snacks' and talent 2's waffles' SP
  is kit assumption `kay-pickups` (in-game test 114, 2026-12-01: each gives SP when picked up; `none` the default,
  `all` the upper bound: the owner, 2026-12-01, a pickup is rare and a detour that pauses basic attacks; when they're
  eaten is the assumption; Kay's three logs don't tell `none` from `all`: no TOPUP line differs). **What a detour
  costs** (2026-12-01, docs/journal/2026-12-01-03-kay-s-pickups-none-again-the-owner-the-logs-show-no-detour-a.md):
  ruled out from the logs: a detour after the snacks (2) or a waffle (3) in Kay's three logs, none of the controlled
  operator's basic-attack gaps there stands out from its own casts' (scripts/probes/kay/pickup-gaps.ts). **Still
  possible:** any detour length (no log records positions), one trip for all three snacks or one each; in-game test
  115 asks. The break-even: 0.03 s of the controlled operator's basic attacks per SP from a full-energy start, 0.135 s
  from zero (scripts/probes/kay/pickup-value.ts).
- **Fixed: the combo's paths (G3) and the salvages judged when they run**
  (docs/journal/2026-12-01-04-kay-s-combo-paths-by-distance-the-salvage-fix-applied-af7c-s.md). **Still possible:**
  the travel (the landing 0.0–0.6 s after the path's frame, Ti2) is the replay's pin only; which path a simulated cast
  takes is kit assumption `kay-combo-path` (`far` the default: 30 of 45 logged landings; off the field her teleport puts
  her 2–8 m from the target at random, so the share may differ by the enemy's size); a combo pressed while Kay is
  controlled (none in her fixtures) is at the player's distance.

## Casts made before their cooldown (2026-11-28)

`zmdlogs decisions --all` at d3efc26: 26 COOLDOWN lines in 17 development logs (replayrun.ts cooldownEarly), 23 combos
and 3 ultimates. By cause (scripts/probes/cooldowns/combo-slack.ts: every pair of an operator's casts of one combo within
2 s of the replay's ready frame or before it, whether the first was made inside another operator's stop or slow-down,
the others' stops between; `zmdlogs replay <fixture> --windows <operator>`, `zmdlogs casts`):

- **Fixed: one combo placed twice (4)**
  (docs/journal/2026-11-28-13-casts-made-before-their-cooldown-one-press-placed-twice.md): a combo's landings within
  its cooldown join its last cast while that cast has landings of the key to come (joins.ts `cooldownRule`:
  4bfc 44.00, 47.43 and 154.13 s Arclight, whose hits 2–3 a basic attack placed inside the combo had superseded; d4fb
  144.37 s Lifeng's hit_2 the same).
- **Purrchena's second events: fixed** — docs/journal/2026-12-01-05-purrchena-99fb-s-level-and-potential-her-second-events-are.md
  (an entity's start logged under its source skill at its first landing 3 s or more after the press; the 2026-11-28
  drop was seed 1's rolls re-dealt, fixed by reading her chance outcomes from the log).
- **9c6e 60.60 s, Typhoeus (9.87 s early):** her Barrage Array's ticks 19 and 20 (61.75, 62.07 s; the kit has 18, the
  fight two targets) open a combo with no press logged. Joining them to her 53.47 s combo as its series was measured
  and dropped (docs/tried/2026-11-28-cooling-series.diff: 9a80 −12 plain, Si's next combo's slashes joined, her
  cooldown cut by her own Patronage, which the placement doesn't run; the two ticks landed nowhere). **Still
  possible:** the ticks past the 18th are the second target's (a twin on several targets).
- **Wulfgard P5, a combo inside his own ultimate (1a77, 8056): fixed** (round 106, "Time gates" item 11).
- **Zhuang Fangyi's plain combo after her Empyrean (4bfc 98.23 s): fixed**, a one-way cooldown group
  (KitSkill.cooldownGroupSets false on combo_skill_ult;
  docs/journal/2026-12-07-11-round-59-agent-a-cooldowns-that-end-late.md, "Time gates" item 4).
- **Short gaps (13):** five within the press's grain (0.07–0.37 s: 1a77 22.30 s Laevatain, 4360 67.27 s Perlica, a27b
  62.53 s Gilberta, fc63 99.03 s Typhoeus, a9d7 52.17 s Alesh's ultimate; combo events lag their placed starts by
  −0.5…+0.7 s, `casts --event-lags --all`); 207f 31.40 s Rossi 2.43 s (her combo 2 and 3's shared cooldown, a variant
  question); and seven of 0.6–1.9 s: 3f78 19.30 s and 4d60 97.00 s Arcane (0.83, 1.13 s), 0c14 129.73 s and 8f32
  80.63 s Endministrator (1.13, 1.83 s, P4: no P5 cut), 4360 18.60 s Avywenna 1.03 s, c4f3 22.77 s Estella and
  156.43 s Chen 0.63 s each. **Shows:** the first cast of six of the seven was made inside another operator's stop or
  slow-down (3f78 2.13 s in Si's combo's, 4d60 80.13 s in Liino's ultimate's, 0c14 114.87 s in Alesh's ultimate's,
  4360 7.63 s in Liino's combo's; not c4f3's Estella, the first of three combos), against 27 of 107 pairs at a slack of
  0.5–2 s (combo-slack.ts). **Ruled out:** a kit, gear, weapon or stage cut (every SetSkillCdAtOnce and every attribute
  47 / 93 source in the data: Endministrator's P5, Wulfgard's P5, Si's Patronage, Chen's combo listener (cd_reduction
  0), Arcane's P5, Zhuang Fangyi's Empyrean rate, the Qingbo and Frontiers sets, the orphans buff_chr_0036_jsspsi_ayao_*,
  buff_chr_0006_wolfgd_talent_1, wpn_sk_cscd*); the tables shorter for everyone (per operator the smallest slacks
  cluster at +0.3–0.9 s: Arcane's 92 pairs have two negatives, Chen's 40 one, Si's 65 none; scratch combo-slack at
  d3efc26); Si's Patronage on another slot (3f78's Arcane is slot 2, 0c14's Endministrator slot 1, Si herself
  controlled at both ultimates: no slot rule fits both, and c779's slot-0 Arcane fits the fixture's order); the cast's
  press before its placed start (3f78's first event 0.10 s after, 4d60's at the start). **Still possible:** a combo
  pressed inside another operator's stop or slow-down starting its cooldown before the replay's start, or its cooldown
  running faster there (the six); a combo-cooldown food on those operators (UseItemTable: Bottled Milk [A],
  item_inn_drink_7, ComboSkillCooldownScalar ×0.82, and item_ethillu_1_wgslime_1_wgthorns_1_1 ×0.74; a log doesn't
  record food, and a cooldown food changes no damage, so fit-build can't see it). Not testable by hand: the differences
  are about 1 s. **Round 59 (docs/journal/2026-12-07-11-round-59-agent-a-cooldowns-that-end-late.md): fixed for a first
  cast inside a teammate's ultimate stop** (0c14, 8f32, 2ffa's Endministrator, 543f's Kay, c4f3's Chen): the log
  replay's cooldown runs from the press the game took inside the stop (replay reading `combo-press-in-stop`). Ruled
  out for the seconds: a press at the stop's start makes only d7fb's Typhoeus early of 41. Open: the first casts inside
  a teammate's combo slow-down (3f78, 4d60's Arcane, 4360's Avywenna) and c4f3's Estella ("Time gates" item 4).

## Trigger-made landings off their logged hits by a shared offset (2026-11-28)

**Shows** (scripts/probes/trigger-offsets/dump.ts at c29f857: every unpinned landing the check pairs with a logged
hit, its frame against the hit's; offsets.ts by kind, series.ts per firing): Arcane's Cluster Strike lasers +1 to +5
(108 of 168), Rossi's bleed ticks +1 to +3 (63 of 354), Laevatain's Combustion ticks −2 to −6 (85 of 224) and +2 to +4
(28), Wulfgard's likewise (121), Liino's volley −16 to +15 (479, no mode but 0/+1).

- **Fixed: Arcane's lasers from the data** (docs/journal/2026-11-28-14-trigger-made-landings-off-their-logged-hits-arcane-s-lasers.md):
  the Final Strike path's target_mark (0.1 s) ticks once at once (waitFirstTriggerInterval false), so the lasers come
  at 12, 16, 20, 24 frames as the Finisher path's, not 15–27; the firings with all four lasers average 12.0 frames to
  the first from the strike's logged ms. Mean landing − logged 2.5 → 0.8 frames.
- **Fixed: Rossi's bleed ticks the placement joined to the tick before** (same entry): holdinputs.ts loggedJoinedTicks,
  a joined tick's start brings a tick forward by the log's flush grain (4 frames) at most. 274 → 351 of 356 at their
  logged frame.
- **Registered, not the default: Combustion ticks from the log** (replay assumption `status-ticks` `logged`,
  heldStatusTicks): 15 → 211 of 224 (Laevatain), 7 → 116 of 121 (Wulfgard) at their logged frame; verdicts mixed
  (development 3 better, 1 worse, 2 mixed; hold-outs 1 better, 2 worse; the aggregates the same).
- **Worse, explained:** the laser change moves firings inside a time stop (79cc 30.37 s, c83c 51.90 s, 012a 33.13 s,
  489c 36.90 s: the replay holds the lasers less than the game, 16 frames against 19–22, which the old 3-frame lead
  partly hid) and Typhoeus's floating attack 5 firings (af7b 73.60 s, 1d91, fc63 97.57 s, 9090 120.33 s: the first
  laser 19 frames after her projectile's logged hit, not 12); 489c also through the hidden holds placed from the
  bleed's clock (`node scripts/cli-ab.ts HEAD --holds 489c`: its first unit 15.56 → 15.98 s).
- **Ruled out:** a per-kind constant for Liino's volley: her projectiles' flight isn't in the export, and the logged
  volleys bunch (most often four hits at the first ms, two 3 frames later) against the launch frames 24–33; a later
  slot's landing as a tick start brought the volleys 4–9 frames early (tried in this round, dropped). Joined ticks
  bringing a tick forward by half an interval: 8f32's 70.85 s tick 8 frames early, an unlogged hold after, ended its
  Razor Clawmark 1 s early (plain 434 → 427).
- **Still possible:** the Combustion series' cause: each series' application off the game's (a hit logged at its
  stop's end, a trigger's landing), or the tick clock (the logged gaps 0.99 s on average, tick-gaps.ts; the bleed's
  too); which hit of Typhoeus's floating attack 5 carries the Final Strike (its later projectile?); the lasers' hold
  in a stop (world: true, the replay's stop shorter); Arcane's INT lasers (laser_wait, ticksLoggedAs): the logged cast
  event and the first laser share a flush (0.0–0.2 frames apart in 6 of 15 firings), the replay's lasers 2 frames
  late, not taken from the landings (a tick taken early would leave the event a combo press: replayrun.ts makeCast's
  loggedTick finds no buff).

## Logged crits no landing takes: the LOST lines (2026-11-28)

**Shows** (round 24's LOST lines, `zmdlogs decisions --all` at d3efc26; scripts/probes/crits/lost-crits.ts breaks
them down): 1027 crit facts (the log's flag, crit or not; 4 inferred from layers) in 64 development logs whose
landing took none: 529 landings a trigger made, 484 status landings, 9 a cast's, 5 pinned; 445 of them 2–4 frames
from their logged hit, 245 5–8, 176 9–16, 61 more, 100 within a frame under another key (Si's Inksoul burst logged as
inkmove_2, several twins at one frame that disagree). By operator: Liino 206, Arcane 197, Laevatain 193, Wulfgard 117,
Rossi 88, Si 69. Only 88 fed a trigger on crits of the team (critMatters' test): all Rossi's (Wolven Blood and the
gear set's on-crit, from her bleed ticks, their Seething Blood extras and her Combustion ticks).

- **Fixed: the landings take their paired hits' crits** (docs/journal/2026-11-28-13-logged-crits-no-landing-takes-the-landings-take-their-paired.md):
  engine TimelineScenario.pairedCrits (landing.ts loggedCritAt: by operator, skill, hit id or a status's element,
  exact frame, and a kit landing's place among its unpinned twins there), from the check's pairing of the run before
  (buffreplay.ts critPairs: pairKitLandings, pairStatuses), the replay made again once the casts are settled. LOST
  1027 → 6 (none heard by a trigger on crits); development plain 84.5 → 84.7%, hold-out 82.6 → 82.8%, earlier 85.4 →
  85.5%; the negative control within its bound. Pairing first or only where the nearest-frame lookup gives none:
  the same verdicts (`measure --variant-patch`). Si's Inksoul burst (Fixed DMG, never a crit: 60 of 60 logged
  false) is no LOST line any more.
- **Fixed: a ms batch's order** (docs/journal/2026-11-28-14-hits-logged-at-one-ms-a-trigger-s-hits-inside-its-crit-s.md):
  not "every trigger after the batch" (the log's listing is one state for every hit of a ms, the batch's start, but
  the values step): Rossi's Seething Blood extra lands inside its crit's handling (kit `now`), her projectiles land
  5, 3, 4, 2, a Lift's own damage and triggers come before its applying hit's (engine assumption `status-hit-order`
  `first`); scripts/probes/same-ms/batches.ts: Rossi's hits whose value reads the replay's Wolven Blood count in a
  ms batch 987 → 1039 of about 1155, Chen's 35 → 39 of 48. `measure --base c29f857`: development plain 84.7 → 84.9%,
  hold-out 82.8 → 83.1% (|damage error| 5.9 → 6.0%), earlier 85.6 → 85.8%; no log worse; 2fd9 328 → 338, 9a80 286 →
  292, 3f78 151 → 159, 0c14 587 → 593, d572 1052 → 1058, 8f32 434 → 439, a9d7 341 → 345. Mixed, explained: 207f,
  3f78, 99fb totals +0.1 point and 7e19 −0.7 → −1.0%: the applying hits now read plain at the logged values (207f
  13.80, 3f78 50.55 / 52.21, 99fb 40.41 / 43.41 s; 7e19 33.73 s, the Endministrator's battle skill without the
  crystals' +0.2) and no longer offset the fights' other errors; 99fb's two extras at 40.41 / 43.41 s, already
  mismatches, read the same layer more (−4.9 → −6.7%).
- **Ruled out for Si's Inksoul record (c3c7, 9555): its condition.** The log's own record (recordedburst.ts: 20% of
  every logged hit on the target, any hitter, crits as dealt, Fixed DMG out, from the battle skill's hit to an end
  within the lag) gives 54 of the 59 single-target bursts within 0.2% (the 5 others are "Si's Artful Intent bursts
  that fit no reading"), c3c7's three exactly (scripts/probes/same-ms/inksoul.ts at c29f857). The replay's record is
  its own landings' damage and carries their errors: c3c7 62.50 s, 116,795 recorded against the log's 101,294, from
  Xaihi's Auxiliary Crystal amp ×1.18 on Si's hits 56.68–61.04 s (buff_chr_0011_seraph_mainchr_heal gives
  potential_1_atkup only after a CheckHp ≥ 100% on the healed operator, which her kit takes as always, interim N2;
  ZMDLogs lists the buff in none of Xaihi's 7 logs, and the replay's hits that carry it fit in 106 of 132, 153 of 174,
  60 of 67, 82 of 155, 12 of 30), Ardelia's Dolly Rush Arts Susceptibility ×1.24 on 15 hits at 48.68–52.25 s (the
  log's lane ends at 34.55 s) and Last Rite's kept attack3 tail at 44.87 s (3,169); 100.08 s is the crystal amp alone
  (the replay's Si share 64,093, 56,546 without the amp, the log's 56,125), while 33.73 s needs it (922,088 with,
  841,411 without, the log's 919,533). Last Rite's crits (56.18, 57.06 s) are right in the replay now.
- **Still possible:** the 6 left: Arcane's attack4 pinned at 4a64 16.93, b6aa 45.05, c83c 47.17 s (two landings of
  one ref? a pinned twin's crit is its ref's), af7b 70.03 s a Nature reaction 7 frames off its unpaired twin. 2fd9
  43.68 s: the replay's Stagger bar 1.25 under the log's (5 left before the batch in the log: the second projectile,
  projhit3, breaks it there, the first in the replay), so projhit3 and its extra read Staggered; whether a nested
  extra after its projectile's break is Staggered (the log has the break's own batch unstaggered) isn't decided by
  it. In c3c7: whom Xaihi's amp reaches (no log records HP), Ardelia's Dolly Rush Susceptibility at 48.68 s, Last
  Rite's non-crit phantom at 56.18 s ×0.844 the log's 7,174. Every trigger's frame-0 hits at once (the general `now`):
  tried, Rossi's logs better but 7910, 04d4, d4fb, d9e5, 00ae, 4d60 worse (docs/tried/2026-11-28-trigger-hits-at-once.diff).
- **Timing leads:** fixed in part, "Trigger-made landings off their logged hits by a shared offset" (above).

## Combo windows: INSIDE flags where the replay's window is shut at the press (2026-11-28)

The development logs' 18 INSIDE lines held by the cast's combo window (`zmdlogs decisions --all`, at 967d460; the
line now names the window's last opening, the skill's last cast, its latest recorded trigger, the cooldown that kept
one shut, and a start inside the combo's own slow-down: timing.ts startGateWords). Three causes:

- **Fixed: Typhoeus's Signs at a Nature burst's damage (5)** — her Sign listener runs when the burst's buff is added
  (one triggerInterval before its damage): engine event `burstApplied`, kit trigger `applied`
  (docs/journal/2026-11-28-10-combo-windows-typhoeus-s-signs-at-a-burst-s-application.md). 0eef 6.77, bdf2 11.00, 1d91 8.63, d9e5 11.17, af7b 68.97 s.
- **Fixed: the opener logged inside the combo's own slow-down (12)**
  (docs/journal/2026-11-28-11-combo-windows-the-opener-logged-inside-a-combo-s-own-slow.md): replayrun.ts openerAhead,
  the press takes the window its opener opens within the combo's own stop (its count and source), the landings
  unmoved; OPENER lines in `zmdlogs decisions` / `replay`. 4e5e 28.73, 00ae 100.57, 7b54 42.17, 8056 112.70 (its
  opener Wulfgard's ultimate's Combustion at its frame 45, 113.27 s), 8f32 82.90, d572 35.90 and 101.73, 9847 141.07,
  a9d7 38.20 and 212.43, c4f3 41.13 and 117.60 s. **The evidence:** the log's ms inside such a stop is its flush (7
  share the combo's own cast event or first hit; Estella's battle skill, its event its start ±0.07 s in 19 of 24
  casts, is 0.40–0.81 s off it in the four whose projectile opens a combo here), and the combo's own first hit pins
  the press (8f32, d572: 13 frames before it): the opener came first. **Ruled out:** the press on the frame its
  window opens (the combo's own hit at the opener's ms, 13 frames too early for it); landing the openers at the press
  (docs/tried/2026-11-28-opener-landed-at-press.diff: they lose the logged facts keyed to their frame, and Arcane's own
  ultimate hits the combo's cast-time effects; hold-outs plain 82.6 → 80.9%). **Still possible:** the window the
  opener later opens again in the replay (as before the change) is a phantom the game didn't have; nothing reads it
  in the development logs so far.
- **3f78 19.30 s, Arcane (64 frames):** her combo 17.17 s after the one at 2.14 s, against an 18 s cooldown (level 12,
  P0): one of the seven short gaps of "Casts made before their cooldown" (above: what is ruled out and still
  possible there). **Ruled out here:** a reduction in her kit, her gear or the stage (her cooldown 540 frames from the
  data's level 12; 8915's 12 s is that stage's, c779's 14.1 s gap Si's ultimate on slot 0, Arcane there); the first
  combo's placement (its event after its placed start); a Stagger break between (none in 3f78). **The state that
  differs:** the skill's ready frame at the press (TimelineState.readyAt), a COOLDOWN line of `zmdlogs decisions`;
  tests/combo-windows.test.ts pins 3f78 19.30 s as a live lead (the test fails once a change moves it).
- **Fixed: Typhoeus's clock through overlapping combo slow-downs** (fc63 59.33 s; engine assumption `combo-overlap`
  `own`, docs/journal/2026-11-28-11-the-clock-through-overlapping-combo-slow-downs-layered-buffs.md): 37.67 and 59.03 s
  no longer INSIDE; 81.83 s 11 → 2 frames (the press's grain), 11.37 s 22 → 6 (Gilberta's combo at 10.77 s, after her
  own slow-down ended, holds her), 102.33 s the break's (below).

## The hold at a Stagger break (2026-11-27)

**Shows** (scripts/probes/stagger/break-hold.ts, on the code before the fix): across a logged break (a bar-0 hit
after a bar above 0) every clock runs late by about half a second: the placed casts' first landings 0.6 s or more
after it 0.41–0.61 s late but two (26 rows: other operators' casts, the breaker's own, Combustion, Rossi's bleed and
Snowshine's ultimate ticks; median 0.54 s), against +10 ms for clocks with no break. Every operator, the breaker
included (04d4 298.00 s Catcher's own ultimate +0.54 s; c83c 55.83 s Si's combo +0.56 s), on every enemy of the
development logs (klbear, kltdcap, bigents, jsspsi, rodin, fdcentur). The next logged moment after a break comes
0.45 s or more later in 58 of 72 breaks (median 0.68 s); the others are inside a stop or among the cases below.
**Found and fixed** (docs/journal/2026-11-27-10-the-hold-at-a-stagger-break-rossi-s-bleed-through-her-freeze.md):
engine assumption `break-hold` `14f` (timeline/clock.ts breakHold, landing.ts at dealPoise's `staggered`): the
breaking hit holds the world, the enemy and every operator 14 frames at scale 0; not inside an ultimate's stop. The
replay's tick bounds take the logged breaks as stops (holds.ts breakStops), so the hidden holds don't place it again;
the replay holds only at the breaks the log shows (TimelineScenario.loggedBreaks). 5082 45.06 s: Yvonne's press
continues her chain. Tried and dropped: the replay's Stagger window recorded from the break rather than 14 frames
later (docs/tried/2026-11-27-break-window-start.diff: hold-outs 2 better without it, development mixed).
**The parts, measured** (against f96757f; `measure --split hunks`, and leave-one-out variants of each part on the
branch; hold-outs as aggregates):

| Part | Development plain | Hold-outs plain | Earlier pending plain |
|---|---|---|---|
| Rossi's bleed alone | 83.9 → 84.0% | 82.9% (1 mixed) | 81.9% (1 better, 1 mixed) |
| the engine hold (with the tick stops and the gate) alone | 83.9 → 84.1% | 82.9 → 82.4% (2 worse) | 81.9 → 82.0% |
| without the gate | 84.2% | 82.4%, mismatch 5.4 → 5.5% | 82.2 → 82.1% |
| without the tick stops | 84.2% | 82.4% (1 better) | 82.2 → 82.0% |
| without the window start (dropped) | 84.2% (mixed) | 82.4 → 82.5% | 82.2% |
| the hold's Stagger end not held | no verdict moves in any group | | |
| no hold (`none`), the rest kept | 84.2 → 84.0% | 82.4 → 82.9% | 82.2 → 81.9% |

So the hold-outs' loss is the hold itself; no other part carries it.
**Ruled out:** a length in the data (every one of the 1514 damage units carries enablePoiseBreakTimeDilation true; no
table or BuffData file gives the break's dilation; BattleConst has none); the Stagger Node's buff
(buff_common_mini_poise_break, its own 0.5 s layer-1 dilation) holding any clock: 86 node crossings, casts and ticks
across them on time (median +3 ms, NODES=1); a hold of the breaker only.
**Still possible:** the exact length and curve (12f–18f measure alike in plain matches; 14f is the Node buff's curve,
0.46 s held, and the lowest damage error; 16f, the logs' median, keeps Si's combo final in c83c, a tail cut's
threshold).
**The open points, 2026-11-27 (round 2; docs/journal/2026-11-27-12-the-break-s-open-points-the-hold-s-place-combos-the-stagger.md):**
- **Where the hold sits against the breaking hit's ms** (scripts/probes/stagger/break-place.ts: each clock's lateness
  up to the break's ms and after it): of the 22 breaks a clock reads, 16 are late after the ms only (pre −149 … +93
  ms); 9090 128.92 s late before it only (pre +320, post −15; the moment before 0.42 s earlier, the next 0.10 s
  later), c4f3 33.58 s and 5082 44.43 s on both sides (+381 / +124, +210 / +289): the log stamps a breaking hit at
  the hold's start, inside it or at its end. No logged moment falls inside a hold, so the log's next moment bounds
  it: engine assumption `break-hold-place` reading `moments` (holds.ts breakHoldStarts, a replay step at the hold's
  start: replaysteps.ts, clock.ts breakHold `placed`): where the next moment comes sooner after the ms than the hold
  lasts, the hold ends at it. 12 of 71 development breaks move (3–12 frames; 4d60 56.30 s, 9a80 34.93 s, 4e36
  56.07 s into an ultimate's stop, so not held: 4d60's INSIDE at 56.60 s gone). Measured as the default against `ms`:
  development plain 84.2% either way (4d60 +2; 9090 −2: Liino's two volleys due at 128.57–128.60 s, logged at
  128.50 s, held past their landing, the replay's clock 0.07–0.10 s late there; d4fb −1, hidden holds placed
  elsewhere), hold-outs unchanged; tests/buffreplay-typhoeus.test.ts's 58 volleys in 9090 fail. Adopted in round 3
  (below) with its hold starting no sooner than 134 ms after the moment before.
  **Ruled out** as the hold-outs' 30 hits: the hold's start as the log's moments place it (unchanged). Under
  `break-hold=none` the 2 better hold-outs lose one INSIDE decision (measure's decision counts): an action the hold
  lengthens past the next press.
- **Round 3, the casts across a break** (docs/journal/2026-11-27-15-casts-across-a-stagger-break-the-hold-from-the-moments-break.md;
  scripts/probes/stagger/press-in-hold.ts, ult-edge.ts; `zmdlogs decisions --all --assume break-hold=none`): the development INSIDE flags the
  hold makes are four: fc63 102.33 s (Typhoeus's combo ran through the 101.11 s break, its event at 98.42 s, placed
  from its landing without the hold, so the replay held it again: her battle skill inside its uncuttable frames), 3aa6
  145.73 s (Zhuang Fangyi's battle skill 3 frames after her own combo's breaking hit, the combo's window at frame 25
  pushed past it: with `moments` the hold ends at the 145.74 s moment, her breaking hit stamped inside it), 4d60
  56.60 s (a break on Arcane's ultimate stop's end frame: the clocks on time after it, no hold), 458b 87.47 s (an
  INSIDE without the hold too, 14 frames deeper with it). **Found and fixed:** `break-hold-place` `moments` the default,
  its hold no sooner than 134 ms after the moment before (9090's 128.50 s volleys land): 4d60 +2 plain, 9090 −1 and
  d4fb −1 (hidden holds placed elsewhere), hold-outs unchanged; 4d60's INSIDE gone. The placement takes the run's
  readings (placeHits' `assume`; checkLog takes the composed placement), and engine assumption `break-held-starts`
  (default `unheld`) has the held start as a reading: `held` moves a start the landing puts before a break (not inside
  another operator's combo slow-down) by its hold (logcasts.ts heldBreaks; fc63 99.03 → 98.57 s, 3aa6's combo 144.83 →
  144.47 s): fc63's and 3aa6's INSIDE gone, development unchanged, earlier d4fb +2, one hold-out −6 plain with no
  decision kind's count moved, the same under every variant tried (every break; outside every combo slow-down, which
  left fc63 out by its pass-1 stop; under `ms`): not the default. **Ruled out:** a press inside a hold always waiting it
  out (d4fb 196.05 s: Chen Qianyu's combo 0.27 s into the hold of her own battle skill's break, which the kit's
  uncuttable frames forbid before 196.07 s; 9847 57.64 s: Perlica's combo event at the break and its landing 0.82 s
  later at its frame 24, unheld) as a placement rule; a start inside a hold moved before it (round 3's first try:
  new INSIDE flags at d4fb 40.43, 195.87 s and 3aa6 145.53 s). Tried and dropped: no hold on an ultimate stop's end
  frame ([tried](tried/2026-11-27-break-ultimate-stop-end.diff): under `moments` development unchanged, one hold-out
  plain −1).
- **Inside a combo's slow-down the hold applies, unscaled** (break-place.ts STRADDLE=1): a7a7 48.14 s and f879
  57.12 s (Wulfgard's combo breaking in its own stop) +468–501 ms after the ms, c83c 55.83 s (in Si's combo) +458
  ms, as outside one. The three with hits 0.13–0.25 s after (4360 49.14 s, c4f3 82.65 s, d4fb 97.05 s) are the
  stamped-inside case: `moments` would hold them 6, 11 and 7 frames before the ms. Inside an ultimate's stop no hold
  stands (as the engine).
- **The Stagger's end in a simulation** (scripts/probes/stagger/stagger-end-fit.ts on `zmdlogs stagger`): 38
  bracketed runs (the last Staggered hit and the next hit), the engine's own end with the hold at the 2 s recovery 21
  late / 17 early, the median +0.32 s past the bracket's middle (+0.20 s over the 27 within 2 s, a standard error of
  about 0.24 s); −0.3 s centres it (18 / 18) and moves the mean |error| 2.74 → 2.72 s. The logs don't choose:
  `stagger-recovery` stays `2s` (no fight moved, so no team-ab).
- **Round 4, breaks inside a combo's slow-down and 458b 87.47 s (2026-11-28;
  docs/journal/2026-11-28-08-breaks-inside-a-combo-s-slow-down-akekuri-s-ultimate-as-an.md;
  scripts/probes/stagger/break-combo.ts).** **Found: 458b 87.47 s is a placement of Akekuri's ultimate**, not a hold:
  its hitless cast event at 84.37 s was read as the press (castassembly.ts loggedCastStart: no other hit within 500 ms
  after it), while the team's next hits (85.57, 85.70, 86.46 s) fall inside the 1.83 s a stop from it would hold. Read
  at its stop's end (made at 82.53 s) her combo at 87.47 s is past the ultimate's cantCastSkill channel (frames 0–119,
  the gate the INSIDE line called "uncuttable") and the log's own buff starts agree: her Thermite Cutter team ATK layers
  since 84.47, 86.03, 87.14 s are the ultimate's SP grants at its frames 59, 86, 119 from 82.53 s, not from 84.37 s.
  Held back while castassembly.ts was the placement agent's file, applied after its merge
  ([tried](tried/2026-11-28-ult-event-stop-end-held-back.diff): loggedCastStart reads such an event at its stop's end;
  against 3717a31 with the round's other changes 458b 1093 → 1089 plain, 04d4 597 → 599, 3aa6 mixed, the rest
  unchanged). **Found and fixed: Akekuri's ultimate carries
  skillSpecification 0** in its file, the only one of 34 operators' ultimates (all others 5), though its
  UltimateTimeAction stops time: the engine gave it a plain skill's priority (2) and no ultimate's stop, so 458b
  158.53 s, her ultimate at her combo's frame 34 (the combo's frame-31 hit landed, logged at her stop's end), was
  INSIDE the combo's uncuttable frames, and the 85.57 s break inside her stop was held by the engine and not by the
  replay's stop list. skillData.ts ultimateSpecification reads it as 5 (tests/timeline.test.ts). **Found: inside a
  combo's slow-down the hold applies, on top** (engine assumption `break-hold-combo`, `added` the default: the
  running slow-downs pause through the hold, their rest that many frames later; clock.ts addedHold, holds.ts
  breakStops): `none` measured worse (hold-outs 82.5 → 82.4%, one −7), `added` against `lowest` development 00ae +2
  (its Corrosion steps after the 55.14 s break inside Typhoeus's combo plateau), 9090 +1, hold-outs one +2 and one
  −1. Of the 18 development breaks inside a combo's slow-down most come at its end (scale 0.56–1.0), where the two
  readings differ by a frame or two; the clocks across a7a7 48.14, f879 57.12, 8056 176.76 and c83c 55.83 s show a full
  hold (+0.37–0.48 s). **The stamped-inside cases** (4360 49.14, c4f3 82.65, d4fb 97.05, f574 35.68 s; the next
  moment 0.13–0.27 s after) fit `moments`: the next moment is the clock the hold released (f574's Mi Fu attack 2 frame
  16 at 35.95 s, +0.24 s across the whole combo and the hold, its due time inside the hold), as 458b 85.70 s's
  Combustion tick is (due 85.2–85.7 s, logged at the hold's end). **A press in a hold** (press-in-hold.ts): two of the
  30 starts inside a hold have the operator's cast event near; 9847 57.64 s (Perlica's combo, event at the break):
  unheld its event lags its start −0.01 s, held from 57.19 s +0.45 s, both inside her combos' event-lag spread (−0.21 …
  +0.72 s over 34 plain casts, `casts --event-lags`), and 489c 54.41 s's event is another skill's: still undecided.
  Seen, not this lead's: Wulfgard's combos pressed inside his own ultimate (1a77 11.03, 79.97; 8056 6.87, 51.60,
  112.90 s: INSIDE 26–41 frames; the ultimate's later hits land after the combo's start, so the combo runs beside it),
  012a 39.37 s (Laevatain's combo placed inside her ultimate from a landing batched at its stop's end: the placement's).

**Still possible:** the stamp's place inside the hold from something else than the moments (c4f3 33.58 s's +381 and
5082's +210 before the ms, where the next moment allows the hold at the ms; the log's ~100 ms flush on the world's
clock would put the stamp anywhere in it); what the 2 hold-outs' INSIDE is (not fc63's case alone: `held` costs one
hold-out 6 plain and moves none of its decisions; a press in the hold waiting it out or running unheld, which the
landings and the one cast event can't tell); `lowest` against `added` where a break falls deep in a combo's plateau
(00ae 55.14, d4fb 97.05 s have no clock across); the length (above).
**Fixed: 458b's team ATK layers at 111.04–111.61 s** (docs/journal/2026-11-28-11-the-clock-through-overlapping-combo-slow-downs-layered-buffs.md):
not a hold at a break: a layered buff was no clock of the hidden holds; Thermite Cutter's layers (stackingType 11, own
timers) are now, every 111 s hit plain. **Next check:** a press in a
hold, from a log with a cast event and a kit window there; `held` once
a second log decides the hold-out's kind; a `stagger-recovery` refit once more Staggers are bracketed (the median's
error is as large as its offset).

## The placement cases the one-sided rounds left (2026-11-27)

**Shows** (docs/journal/2026-11-27-05-…, -06-…; `zmdlogs totals <fixture> --kinds`): f879 95.94 s (−2.12%), 3aa6
148.68 s (−2.71%), 5082 45.32–45.53 s (−1.93%), Arcane's INT lasers (8915, 00ae, a7a7, about −2.4% each), 9a80
34.94 / 36.10 s, Pogranichnik's harasses (0.06% each), 99fb's bleed ticks (0.54%).

**Found and fixed** (docs/journal/ entry of this round, tests/placement-cases.test.ts):
- **An ability entity's landings are due within the slots' span** (logcasts.ts onEntityClock): the placement joined a
  key's next landing to the open cast while it had slots to come within the skill's whole duration (toCome), and a
  battle skill lasts 9.4 s. An entity's landings (`launch`, no flight, no buff timeline, no enemy delay) come at their
  frames whatever the cast does, so a later one is a new cast's. f879: the 94.71 s explosion (23,961, the 87.12 s
  cast's ticks unlogged) was taken for the 87.12 s cast's first tick, so the 95.94 s empowered hit made a battle skill
  at 92.48 s, before her final strike's Heat absorption at 92.49 s, with no empowered hit; now one cast at 93.98 s, the
  162,889 lands. Also 6339 31.62 s (Laevatain), Zhuang Fangyi's attack 2 / 4 ranges in 3aa6 and 4bfc (a 10.4 s late
  "slot" of an 80.24 s attack 2). Not a buff's timeline: Rossi's combo afterhits (buff_chr_0028_wulfa_combo_2_damage,
  9a80 29.20 s, 3.7 s after the second) stay their cast's.
- **A slot press whose first landing is due in an away stretch is `unseen`** (castassembly.ts withLoggedCasts,
  awayWindows) **and made as the button's variant the kit's state holds** (replayrun.ts replayedSkill): 3aa6 125.65 s,
  Zhuang Fangyi's battle skill in her Empyrean, 0.08 s after Perlica's last hit, then no hit by anyone to 139.57 s,
  was skipped (the ±1 s quiet test saw Perlica's hit); as normal_skill_ult its Sunderblade (made without a hit) is the
  145.74 s cast's ninth, and the 148.68 s final of 9 lands (158,900).
- **A second landing at a used-up cast's last ms is no second enemy's when the values say so** (logcasts.ts
  nextByValue: both non-crits, in the ratio of the key's slot 0 to the last landing's slot, where those multipliers
  differ by more than SAME_VALUE_TOLERANCE; by the values' ratio alone 9c6e's two targets lost 36 plain): 9a80 34.94 s,
  Si's 25.00 s combo's final (349,888) and her 32.51 s combo's first slash (28,396), ×12; the slash had been the final
  "on another enemy", every
  later slash a slot early and the 36.10 s final (495,353) on a slash's slot (the round before's unknown-crit case:
  docs/tried/2026-11-27-unknown-crit-slots.diff is no longer needed for it).

**Tried and dropped:** a kit jump not contradicted by a logged landing launched before it (engine drivers.ts
replayCast; f879's empowered jump 30 → 80 dropped by the Magma Fragment's ticks): no development log moves, one
hold-out −23 plain: docs/tried/2026-11-27-jump-launched-landings.diff. The basic-attack chain's window held by the
hidden holds (Yvonne, below): the holds near 44.23 s are spread over 1.5 s, most before her 43.98 s cast, so its
window gains 3 frames of the 15 the log shows (not measured).

**Diagnosed, not fixed:**
- Fixed: 5082 45.06 s, Yvonne's chain: the hold at the Stagger break (above, "The hold at a Stagger break") —
  docs/journal/2026-11-27-10-the-hold-at-a-stagger-break-rossi-s-bleed-through-her-freeze.md. Its diagnosis:
- **5082 45.06 s, Yvonne's enhanced attack made as enhanced attack 1** (replay MADE): her 43.98 s ult_attack3_2's shots
  4–8 land 0.22–0.51 s late (44.43 → 44.88 s between shots 5 and 6, two frames apart in the kit): her own timeline
  was held about 0.5 s at her combo's Stagger-breaking explosion (44.43 s; the log's first Staggered hit 44.88 s, as
  in "The replay's Stagger windows": no logged hit between a break and the first Staggered one, median 0.65 s). Its
  window for the next repeat (frames 16–24) had closed in the engine's time by the 45.06 s press, so the chain
  restarted (five shots unlanded). Still possible: a hold at the Stagger break (the data's damage units carry
  enablePoiseBreakTimeDilation; no table gives its length) of the operators' timelines; the chain window measured
  from the cast's own logged landings. Next check: the lateness of every operator's landings right after a logged
  break, over every development log (a probe), then a rule for one of the two. That check is now `efsim zmdlogs
  clocks --all --clock cast` (round 18: rows with a logged Stagger break inside summed apart, `--rows` marks them):
  at 2efdd3a 40 cast clocks hold a break, residual median +186 ms (16 of them 0.4 s or more off), against 4,785
  without at +10 ms; 5082's Yvonne +0.51 s. Ruled out by it: a lateness only Yvonne's; still possible: a break
  dilation of every operator's timeline (its length unknown), or the cast clocks' placement across a break.
- **Arcane's INT lasers** (8915, 00ae, a7a7): a7a7 48.89 s, the lasers logged at 49.37 (×2), 49.79 (×2) and 50.01 s,
  each at a ms that batches every hit then, around Wulfgard's 49.50–50.10 s stop; the replay's at 48.97–49.47 s from
  the event. The log's grain can't place the start better (as the 2026-11-22 entry found); 00ae's 0.29 s with no stop
  listed stays a hold no clock places.
- Fixed: Pogranichnik's harasses 0.2–2 s off: the entity's own slow-down (frame 9 → 18) on the world's clock —
  docs/journal/2026-11-27-11-camille-s-vesperwings-at-an-away-stretch-pogranichnik-s.md. Ruled out: the teleport
  (TeleportAction at frames 0–3 takes no time; the slow-down alone fits 7e19's 0.54–0.68 s and d4fb's 0.61 s).
  **Fixed: the Decisive Assault 0.4–0.7 s late** — docs/journal/2026-12-24-14-round-121-a-link-pressed-for-on-its-hit-s-own-frame-the.md:
  8 frames on the world's clock after a slash or a teammate's status, no longer 25; 4 → 8 of 9 and 4 → 5 of 5 paired.
  The reading behind it: the final rush's own 1 s ComboSkill slow-down holds everything but the four Shieldguards,
  whose 25 frames pass in about 5.5 of the held world's. But nobody else's hit is late after an Assault (his own
  slashes go on, if anything sooner), as a held world's would be, so the 8 rests on the logs' 13 cases (0.17–0.53 s,
  median 0.25), the data's slow-down only its likeliest cause. **Still open:** (a) after his own Breach (c4f3 148.45, 1.04 s; one more at 0.71
  s) the 25 is kept: a 4-stack Breach's 14-frame freeze and 8 would be 22, two cases don't say; (b) 2523 121.60 s,
  2.76 s after its slash across the Endministrator's stop, and de6a 28.66 s, 0.70 s after its slash; (c) his harasses
  after his own Breach or Crush come −9 to +10 frames off theirs, not by the stacks consumed. `node
  scripts/probes/entities/assault-delays.ts` lists every one.
- Fixed: 99fb's bleed ticks: her ultimate's freeze of an Elite held her bleed in the replay (+93 frames at 51.03 s),
  and the log's ticks run on through it in every Elite log (99fb, 2fd9, 207f): Razor Clawmark `runsThroughFreeze` —
  docs/journal/2026-11-27-10-the-hold-at-a-stagger-break-rossi-s-bleed-through-her-freeze.md. Its diagnosis (the
  "ended" bleed was a held one):
- **99fb's bleed ticks at 51.44–55.43 s:** five ticks of the 47.43 s battle skill's bleed after Rossi's 49.12 s
  ultimate (one per second, held by its stop); the replay's bleed lands two (47.43, 48.43 s), so the placement's
  "a landing whose order the kit doesn't give" is a bleed the replay ended, the statuses' side (buffreplay.ts, not this
  round's files): the open "Rossi's bleed tick series" item.

**The placement cases of 2026-11-28** (docs/journal/2026-11-28-07-placement-cases-a-twin-by-time-a-cast-s-path-end-the.md; tests/target-twins.test.ts,
tests/placement-cases.test.ts):
- **Fixed: a twin by time on several targets** (logcasts.ts placeWith `byTime`, PlacedTwin `time`): f574 16.98 s, Mi
  Fu's Trail and Mangle on two slugs, its two flurries (frames 3 and 10, alike in value) at one ms read as one slug's
  two flurries, the 17.75 s mangles a second cast (50 SP twice). A key's second hit at its slot's landing's ms, alike
  in value, where the next slot is due more than ON_TIME_MS later and no stop holds the world in the ON_TIME_MS
  before the ms, is that landing on another target. Also 9c6e's Barrage Array ticks on its two enemies (27.32 s and
  79.21–79.85 s pairs) and 7b54's Laevatain attack 2 at 16.36 s. The several-targets row: |damage error| 14.1 →
  14.3% (f574 −26.5 → −27.4%, 9c6e −11.0 → −11.1%: the replay's one cast lands less than the two did; f574's
  slugs' values run ×0.83 of the log's anyway), plain and mismatch unchanged; f574's SP short 110 → 56. 9c6e
  78.88 s (the array's first tick pair, two slots) was a phantom stop of the first pass: fixed, "The placement
  paths of 2026-11-28" below.
- **Fixed: a cast's slots end with its path** (logcasts.ts pathEnd): de6a 132.20 s, Pogranichnik's combo (de6a logs
  no cast events) joined to the 108.61 s combo, whose path-0 slots ran on into the jumped paths' 223, 237, 261
  (de6a plain 298 → 317, damage −0.5 → +0.1%); d572 Rossi's attack 4 hits 9.89 / 10.10 s and 93.64–93.99 s no longer
  taken as a controlled-path cast's not-controlled hits (hit_ai, past the jump to 189; a cast of their own: plain
  1039 → 1044, damage 1.3 → 1.4%).
- Fixed: 8f32 38.50 s, the Endministrator's crystal shatter (Rossi's combo 2 hit_2 at 36.11 s kept on its combo 2 by
  its value against the perfect strike's multiplier bounds: logcasts.ts keptByValue; 8f32 plain 395 → 405, damage
  +2.1 → −0.2%) — docs/journal/2026-11-28-10-placement-paths-a-value-rule-on-multiplier-bounds-slots-cut.md.

**The placement paths of 2026-11-28** (docs/journal/2026-11-28-10-placement-paths-a-value-rule-on-multiplier-bounds-slots-cut.md;
tests/placement-paths.test.ts):
- Fixed: a cast's slots cut to its first landing's path (logcasts.ts pathSlots, onPathFrom): 8f32 10.02 s, Alesh's
  combo joined to her 1.29 s combo 7.4 s late as its Rare Fin slots (77, 93). The cast's world time runs from its
  first landing's slot (a jumped path's too), and realignByValue assigns one path's slots only.
- A hitless ultimate's unplaced event stop now starts where ultimateEventRead reads the event (458b: Akekuri's
  ultimate stop from 82.53 s, not 84.37 s): no log's verdicts moved (4bfc's 144.37 s Liino volley pair moved to her
  140.73 s volley, same verdicts). 458b's 111 s layer ends stay 0.3 s early: not this stop (still possible: the
  world holds between 88.7 and 111.5 s, as before).
- Fixed: 9c6e 78.88 s, the Barrage Array's first tick pair: the second pass read the first pass's stops without the
  final placement's ultimate merge, so Liino's ultimate (cast at 67.85 s, its events repeating every ~3.3 s) placed
  again from her song's 78.88 s beat at 76.31 s made a stop 76.30–78.87 s, a frame before the pair, and `byTime`
  rightly saw a stop's end that could batch it. passStops now merges an ultimate's casts within its duration
  (logcasts.ts ultimateMerge): the pair a twin by time, the array's ticks in turn; also 4bfc better (plain 870 → 876,
  damage −0.6 → +0.1%: Liino's 59.37 / 76.07 s landings on her 52.67 s ultimate, and its 74.99 s beat landed).

## Casts their operator's next press interrupts (2026-11-27)

Fixed: abfd 64.10 s (Si's attack 4 is a channel to frame 40, capped at 6 ticks: no tick joins a cast past its
channel's end), c3c7 33.64 / 60.64 s, fc63 94.79 s and c779 70.73 s (the previous cast for keepPrevious is the latest
with a logged landing) — docs/journal/2026-11-27-21-casts-their-operator-s-next-press-interrupts-a-channel-s-end.md.

**Shows:** of the logged hits placed into a cast after another of their operator's casts started (a scratch pass over
every placement), nearly all belong there: detached hits, combos beside, a chain step's hit at its own frame that the
next step's placed start (its first landing less its frame) precedes. The replay cut a logged landing with the next
cast in 10 places of 6 logs at 5b08218 (`zmdlogs replay`'s NOLAND "cut by … next cast"); 7 of them in three
multi-target logs.

**Ruled out:** a press alone ends Si's attack 4 (9555 49.87 s, abfd 51.08 s, 9c0b 40.92 s, c83c 18.66 s: her battle
presses are logged 0.23–0.56 s before the channel's last ticks); a bound for every channel hit (a skill's separate
one-tick channels, Laevatain's normal_skill_during_ult: db87 236 → 199 plain); a slack of 150 ms (9090 Liino's attack 2
and 4bfc Arclight's attack 4 run 0.21–0.23 s past the data's end, no press between).

**Still possible / left:**
- The multi-target logs' cut landings (69e7 66.61 / 69.49 s, 7b4e 29.92 s, b74c 19.00 / 45.32 s): Si's hits batched on
  several targets, not followed.
- What runs a channel 0.2 s past its data end (9090, 4bfc, c3c7 60.64 s): a hold the replay doesn't know of, or a
  start later than its first landing says; kept by CHANNEL_SLACK_MS (400 ms).
- A channel inside a detached file (round 22, docs/journal/2026-11-28-01-needed-on-the-check-s-pairing-a-channel-s-end-in-a-detached.md):
  it has its end now (Tangtang's ultimate stare to frame 196: b7b3 10.15–15.28 s across Last Rite's 12.30–15.13 s
  ultimate stop and 7910 47.78–51.32 s have no tick past it; Rossi's wolves and Zhuang Fangyi's ranges are single
  landings, nothing reads their end). Fixed: Typhoeus's Barrage Array past its entity's 180 frames is its world clock
  (the area hits `world`, launch 35, the data's end kept; the placement's `onWorld`) —
  docs/journal/2026-11-28-02-typhoeus-s-barrage-array-on-the-world-s-clock.md. Ruled out there: a longer life
  (persistent_time 6 s at every level), a refresh (18 ticks, the cap, in every full array), a press logged late
  for the first tick beyond her usual combo-event lag (the first tick at the first arrow's ms in all 32 arrays).
  Still possible: dbae 10.10–16.24 s and 00ae 24.63 s run 0.4 s past 170 frames with every stop and hidden hold out
  (the latter in Perlica's and Gilberta's combo stops: the combos' known excess hold, "the enemy's clock").
- The CUTS record (replayrun.ts castFlag) flags an interrupt whose hits keepPrevious keeps (c779 70.67 s): a record only.
- The casts view's line for the rule is held back: docs/tried/2026-11-27-channel-decision-line.diff.

## Replay-only landings: what the replay makes and the log never shows (2026-11-27)

**Shows** (`zmdlogs totals --all --kinds`, `--json`; the shares per fight from the `totals --all` table): development
replay-only 4.5% of a fight's logged total (mean), hold-outs 4.0%. Over 61 fights: cast tail 1.12%, no cast 0.73%, twin
like 0.43%, cast gap 0.40%, cast unlogged 0.23%. 6339 (+37.4%) and 7b54 (+30.6%, both Hard 33's slug) and 9c6e (+18.6%,
two targets) carry 2.7 of development's 4.5 points; outside them no key above 0.1% of the mean but Typhoeus's floating
bursts (fc63) and basic-attack tails in small pieces (32 fights).

**Found and fixed** (docs/journal/2026-11-27-06-replay-only-landings-kill-gaps-basic-tails-tails-kept-by.md):
- **A logged kill's gap** (engine assumption `kill-gaps` `absent`, enginecheck.ts killGaps): a hit capped at the HP
  left (`uncapped` above its value) before the fight's last hit is a kill (a life, a phase, one of several targets);
  until the next logged hit the replay's enemy is away, 0.15 s inside both ends. 9c6e 63.34–67.64 s (Typhoeus's burst
  160k), 6339's slug at 11.31 and 24.02 s. Hold-out |damage error| 7.3 → 6.3%; with no edge 5.4% but −13 plain in one
  hold-out (`tight`).
- **Basic attacks' unlogged tails** (`unlogged-tails` `cut-all`, now the default): 207f's Rossi attack 4 hit_ai
  (17.42 and 20.72 s, two of five hits logged), +1.6 → +0.4%; 14 development logs closer, 6 further (under-predicted
  fights the tails had cancelled).
- **A tail kept by another cast's buff** (tailCuts): the new-run check now asks a run that starts at one of the tail's
  own landings; d774's Zhuang Fangyi battle skill at 103.28 s (3 strikes, no final in the log) was kept by a gear set's
  team ATK Arcane's ultimate hit started at 107.07 s. d774 plain 392 → 409, +5.8 → −0.6%.
- **The shown-hit guard's own-landing pass** (round 21, docs/journal/2026-11-27-19-tail-cuts-what-the-shown-hit-guard-stands-for.md):
  a cast's own last logged landing, logged a fraction of a ms past its frame's time, kept 143 tails; now the guard
  asks what it stands for (a logged hit or status for a tail landing, or a replay with the cut that loses a logged
  hit's landing). Replay-only (docs/accuracy.md): development 1.1 → 0.9%, earlier 0.9 → 0.8%, hold-outs 2.4 → 2.3%,
  several targets 16.4 → 13.1%; by operator Liino 8.5 → 5.6%, Laevatain 9.0 → 6.5%.
- **A final whose multiplier reads its event's count** (logcasts.ts nominalScales): Si's combo final (atk_scale2 +
  count × atk_scale2_1) had no nominal scale, so realignByValue never moved a logged final off a slash's slot (6339
  11.31 s; the final's value at counts 1–4 now). Per-hit |error| 6339 30.4 → 21.5%; its total −10.4 → −14.1% (the
  replay-only final had cancelled the second 11.31 s hit, the same final on another part of the slug at 98,788 of
  121,248 uncapped); one hold-out mismatch −6 / assumed +6, its total further.
- **A delayed landing across stops the pass misplaced** (logcasts.ts joinDelayed): fc63 43.58 / 87.81 s, Typhoeus's
  bursts 3.6 s after their arrows across Gilberta's and Perlica's ultimates; pass 1 placed Gilberta's from its hit alone
  (1.7 s late), so pass 2's stops held the burst half as long and it opened a shot the log doesn't have. Now the latest
  cast without its landing takes it when the stops between, laid end to end, hold it that long. fc63 plain 513 → 523,
  and the fc63 87.87 s burst 0.48 s early (the log-only round's list below) is gone with it.

**Tried and dropped:** a value of unknown crit fitting a slot up to ×3 above it (9a80's Si combo final at 36.10 s,
495,353 of unknown crit, on a slash's slot): 9a80 +1 plain, one hold-out's total worse (mean 6.3 → 6.8%):
docs/tried/2026-11-27-unknown-crit-slots.diff.

**Ruled out as general:** the logged gaps of 2.5–6 s (under ENEMY_AWAY_MS): 119 in the development and earlier-pending
logs, replay-only landings more than 0.3 s inside 21 of them, most under 0.5% of their fight; 7b54 21.06–26.98 s (Si's
burst mark, 7.2%) and 9c6e 63.34 s (a kill gap, now fixed) are the large cases (a scratch probe, not kept: no rule from
a gap's length alone).

**Still possible / left:**
- 6339 and 7b54 (the slug): Laevatain's 38.2 s combo and 6339's 32.97 s battle skill, made from their events, no hit of either
  logged; 7b54's overlapping Si combos (two finals at 16.36 s, eleven landings for eleven slots, so no realignment);
  Combustion ticks. Since 2026-11-27 both are eight slugs under one id, marked `severalTargets` ("Hard 33's Woodcraft
  Slugs" below): hits on a shielded slug (0, unlogged) fit all of them; no log lists the shield.
- 9c6e's second target (Typhoeus's bursts as twins of a teammate's hit). Marked 2026-11-27 (fixture `severalTargets`,
  scripts/probes/targets/two-targets.ts: Typhoeus's Nature burst twice within a frame nine times, 79.85 s two capped
  values from one uncapped 412,733, eight kills); a reclassification, not a fix: the engine has no second target. No
  other development log has the shape; b7b3 10.91 s, c4f3 7.05 s and db87 14.01 s have one status twin each and no
  kill (db87's enemy, a bigents, has a second entity in the Hard 32 multi-target logs: still possible).
- Si's combo final of unknown crit on a slash's slot (9a80 36.10 s, +6.6% replay-only).
- Basic-tail cut's knock-on: 4a64 16.93 s, two logged attack-4 hits that matched the cut tail's landings 0.30 s later
  now Arcane's first attack 4's, with its set's Nature DMG (−2 plain): a batch's values, not the interrupted-cast
  shape ("Casts their operator's next press interrupts" below). abfd 64.10 s fixed there (a channel's end).
- Tail cuts the round limit leaves (TAILKEPT `rounds`, round 21): 45 casts in 10 development and earlier logs (d4fb
  11, d572 9, 458b 7) after all 8 of TAIL_CUT_ROUNDS; 16 rounds measured: development |damage error| 1.2 → 1.3%, no
  plain change, 135 s against 115 s for every log; kept at 8. Fixed in round 36: 16 rounds (64 tails kept by
  `rounds` over every log; "The hold-outs' one-sided kinds" above, item 3; 32 left d572 to cut, at twice its time). Still possible: cutting several
  independent tails per replay (the cost: one replay per cut).
- What `needed` (cutTails) can't see: a tail whose effect only changes later hits' values (a kit stack, a buff the
  log doesn't list), not whether a logged hit has a landing. Since round 22 its landing test is the check's own
  pairing (landingpairs.ts pairKitLandings; the statuses' half its own) and only a logged hit after the cut counts:
  on the pairing alone a logged hit before the cut, given one of the tail's unlogged landings, kept the tail (c83c
  47.17 s, 4a64 16.93 s, 9847 44.53 s; hold-out |damage error| 5.9 → 6.8%); with both, nothing moved (abfd's 64.10 s
  case was gone with the channel's end).
- The log-only round's placement cases: worked in "The placement cases the one-sided rounds left" above (f879, 3aa6,
  9a80 fixed; 5082, the INT lasers, Pogranichnik, 99fb diagnosed).

## Log-only landings: what the log shows and the replay never makes (2026-11-27)

**Shows** (`zmdlogs totals --all --kinds`, `--json`): development log-only 3.2% of a fight's logged total (mean), of
which 9c6e (−37.8%: two targets, a multi-target log under one enemy id; since 2026-11-27 the fixture's
`severalTargets`, its own scoreboard row, out of the development mean) and 6339 (−25.6%: Hard 33's eight slugs, "Hard
33's Woodcraft Slugs" below, marked `severalTargets` since 2026-11-27 too) carry 2.0 points; over the other 54 development, earlier-pending and verified fights the mean is −1.0%, no
key above −0.1% of the mean (Zhuang Fangyi's strikes, Arcane's INT lasers, Typhoeus's 4th-shot burst the largest). By
cause:
- **A counted resource one short (kit side; fixed).** Typhoeus's Signs (1d91: a combo cast with 7, its 4th shot a
  plain one, no burst; kit assumption `typhoeus-sign-cooldown`) and Zhuang Fangyi's Sunderblades (d774 70.46 s: 5
  blades, the log's 8; the 3 s floor at each battle skill's frames 0–3) — docs/journal/2026-11-27-05-log-only-landings-typhoeus-s-signs-zhuang-fangyi-s.md.
  In the simulation, the Sign reading moves Typhoeus's team's zero-energy bot (one deterministic 300 s run) by −4.0%:
  at 136.43 / 136.57 s Arcane's and her bursts both give a Sign, her combo is cast one shot sooner (137.17 s, rule 3),
  and the drifted run ends without Liino's 276.97 s ultimate (240–300 s −14%; the same to 120 s). A consequence of the
  mechanism on one path, not a sign the reading is wrong: the 32-seed means move +0.44% (zero) and −0.38% (full),
  within one sd; under `shared` the bot is the base's exactly (the journal entry has the trace).
- **Arts Bursts and Combustion ticks 0.55–0.85 s later in the game than in the replay** (twin like: 15 bursts, 6
  ticks): a stop starting 0–300 ms after the replay's burst is due holds the game's about half the time, both ways at
  the same offsets (scripts/probes/bursts/burst-before-stop.ts: 13 held, 16 not, 11 unclear; Wulfgard's combo at
  +200–300 ms held Arcane's in c779 and c83c, Camille's at +167–267 ms didn't in 40d9 and 012a). Ties at +0 ms (an
  ultimate's stop at the burst's frame: 7910 28.27, c3c7 20.83, c83c 30.73 s) go both ways too (8915 81.80 s not held).
  The pairing (BuffReplay.statusLanding: nearest within 16 frames, in time order) then left both sides one-sided, and
  once paired them crosswise (c779: logged 9.68 s took the replay's 10.03 s, so 9.27 and 10.08 s stayed unpaired).
  **Fixed as far as the values decide it** (engine assumption `status-pairing` `assignment`, statuspairs.ts; journal
  docs/journal/2026-11-27-07-status-landings-paired-by-value-two-target-fights-marked.md): one assignment per operator,
  kind and element, the most pairs and then the closest, a landing 16–60 frames away only where its value fits within
  1%. One-sided bursts in `zmdlogs bursts --all` 31 log-only / 40 replay-only → 19 / 28 (30 frames), and c3c7 22.32,
  c83c 32.31, 79cc 24.23, 3aa6 12.31 s (1.5–2.1 s late, equal values) at 60 frames. **The pairs a buff's edge put off
  (2026-11-27, `status-pairing` `check`, docs/journal/2026-11-27-09-hard-33-s-eight-slugs-status-pairs-read-by-the-check.md):**
  a pair fits too where the check's primary reading of it does (enginecheck.ts primaryParts: the unjudged kit buffs as
  the logged hit lists them), with the landing's modifiers or the replay's at the logged hit's frame (then read
  there: BuffReplay.statusInputs); the window 60 → 90 frames. By case, what the log decides: 1d91 50.47 / 51.02 s, the
  game's burst after Arcane's combo touch (its listing has Tactical Doubles since 50.50 s; the replay's lands 0.13 s
  before the touch): paired, plain; 7910 28.27 / 29.85 s, held by Arcane's own ultimate stop starting at the burst's
  frame (+0 ms, the tie the burst-before-stop probe can't order), the value the replay has after it: paired, plain;
  a7a7 39.27 / 40.87 s, not an edge: Liino's Medicant ×4 on Wulfgard in the replay's burst, an unjudged kit buff the
  logged burst lists none of: paired by the check's reading, plain; abfd 100.93 / 103.48 s, held past Fluorite's combo
  and Xaihi's ultimate (2.55 s, 76 frames; ×1.30, the replay's value at the logged frame): paired at 90 frames, plain. Not an edge:
  e989 86.65 / 88.70 s, Camille's Firefang Weakness kept through an away stretch: fixed (the next paragraph);
  7b54 46.70 / 47.39 s: the slugs (below). A 10% fit was mixed
  (docs/tried/2026-11-27-status-value-fit-10.diff).
- **The placement and the cast assembly:** fc63 87.87 s Typhoeus's burst landed 0.48 s early, inside the 0.2 s Sign
  cooldown of the one before, so her 101.87 s combo has 7 Signs. Fixed 2026-11-27 (above, "The placement cases the
  one-sided rounds left"; none log-only at 2f4afbd, checked 2026-11-28): f879 95.10 s, 5082 45.06 s, 9a80 34.94 s,
  3aa6 125.65 s, Pogranichnik's harasses (his Assault left: above), 99fb's bleed ticks. **What is log-only at
  2f4afbd** (`zmdlogs totals --all --json`, outside the several-targets row, largest first): Arcane's INT lasers
  (a7a7 50.01 s −2.3%, 00ae 68.82 s −1.6%; below), 8f32 38.50 s the Endministrator's crystal shatter (−1.28%: below,
  "the placement cases of 2026-11-28"), Pogranichnik's Assaults (a9d7 210.50 −0.67%, c4f3 73.69 −0.61%, a9d7 26.11,
  d4fb 89.82: above), de6a 132.20–133.66 s his combo's three slashes (−0.5%, fixed 2026-11-28: pathEnd), a9d7
  275.51 s Chen's physical status, d4fb 106.13 s Chen's gear proc; the rest under 0.37% each.
- **Arcane's INT lasers (seal_finisher_wisd; 8915, 00ae, a7a7, about −2.4% each):** started from the logged combo
  event (ticksLoggedAs); 00ae's at 66.32 s run 0.29 s longer to the second laser than frames 2 → 5 with no stop listed
  (a hold no clock places), so the replay's last two land before her ultimate's stop and the game's after it; a7a7's
  48.89 s event comes 14 frames before the first laser (0–4 in the kit note's cases).
- **Hold-outs** (aggregates only): log-only 5.1%, its largest kind "a status the replay didn't deal near the logged hit
  (none within 5 s) · physical" 2.08%. In development every logged physical status but 5 of 335 has a landing (Lift,
  Knockdown, Breach, Crush, Shatter of 11 operators: `zmdlogs hits --all --json`, `landing` set), so it is an operator
  or situation the development logs don't have.

**Ruled out:** a burst that never fires: every logged burst but two (af7b 92.68 s, 9c6e 58.90 s) has a replay burst of
its operator and element within 5 s; a missing physical-status trigger in the development logs (above); for 1d91, the
shots' consumption Signs (the replay's two match the Nature it had).

**Still possible:** the bursts: the replay's timing against a stop's start at about its precision (±0.2 s), the
enemy's clock running late across combos ("The enemy's clock" below) on bursts due near a stop (the pairing no longer
depends on it where the values fit); the pairs a buff's edge puts off in value (above). Arcane's lasers: a hold on the
world's clock that only her lasers show, or the lasers' start not at the logged event.

**Fixed 2026-11-27: Camille's Firefang Weakness through an away stretch** (e989; docs/journal/2026-11-27-11-camille-s-vesperwings-at-an-away-stretch-pogranichnik-s.md).
The hovering Vesperwings entity checks its target every 0.5 s (buff_chr_0033_camille_normal_skill_bat_checktarget:
FindTargetAction, CheckEntityNum, FinishOwnerAction unless retargeting) and its debuff ends with it
(autoFinishByAction). e989 lists it to 19.67 s (the first away stretch's start; no purge read there, the stretch being
longer than PURGE_GAP_MS) and to 69.19 s (1.74 s before the stretch 70.93–84.83 s, at the boundary of a check 7.5 s
after the battle skill's 61.69 s hit), where the replay kept it to her next battle skill. Now KitBuff.targetCheck and
Camille's kit assumption `vesperwings-target-loss` `listed` (buffreplay.ts targetLosses): the check at the debuff's
last listing within TARGET_LOSS_LEAD_MS (4 s) before a stretch, else the first after the stretch's last logged hit
(`away`). e989 plain 260 → 267, |damage error| 0.5 → 0.1%, its 86.65 s Heat burst paired (by value; 2 s off in
time, the burst's own timing); one hold-out better (mean |damage error| 6.4 → 5.8%). **Ruled out:** her debuff's
duration (bat_duration 45 / 60 s: every other Camille run ends at a refresh, a kill or the fight's end; f879's 77 s run is
the hidden holds'), a consumed trigger (the entity's explosion's FinishOwnerAction is disabled). **Still possible:**
why the boss stops being a target 1.74 s before its last hit (Si's boss, eny_0134_jsspsi, leaves as the damage
reaches about 50% and 85% of twice its Max HP: a phase; the hits between still land); `listed` reads that from the
debuff's own listing, `away` measured worse (e989 plain 264, 0.8%). Only e989 has Camille and an away stretch.

**Next check:** the INT lasers' start against the logged combo event across every INT log (`zmdlogs casts --operator
Arcane`).

## The totals that rose once hits read right (2026-11-27)

The fights whose totals rose in the attack-4 round (207f, 3aa6, d774, 9847, a9d7) and 3f78's Rossi combo 3. No
cause is shared by all of them; each is split by `zmdlogs totals <fixture> --by event | --by crit | --kinds`.

**Found and fixed (207f +5.5 → +1.6%):** Hard 27's stage Electrification was added to every element: the log lists it
without one, and its damageModifier reaches CheckDamageTypeMask 92 (Arts) only, physical (mask 129) only with
`if_contain_physicdamage` = 1, which nothing in the data sets. Rossi's and Gilberta's physical hits 21–36 s read ×0.847
(1.33 ÷ 1.57) with it, plain without. And 207f ends in a kill the log doesn't flag (no `uncapped` on its last hit):
its total is 5.7600 × the data's Max HP (stageScaledKill; every capped single-life kill sits within 1.3e-5 of such a
multiple; 5082 is the other, ×7.6000), so Rossi's ultimate final (1,134,403 against a predicted 1,218,124) is the HP that
was left. Fixed — docs/journal/2026-11-27-03-exposed-totals-stage-electrification-kills-rossi-s-combo-3.md.

**Found and fixed (3f78 plain 114 → 151, 0.9 → 0.2%):** Rossi's combo 3 at 50.55 s was placed by its perfect hit
(frame 29) at 49.59 s, 13 frames before combo 2's window opens (its frame 37); its late hit (frame 227, 15 after the
jump 0 → 212) puts it at 50.05 s, inside the window, where the perfect-timing ring (combo 2's frame 52) isn't on, so the
kit's own condition jumps. The 50.55 s hit comes 1.0 s after combo 2's second hit, 2.2–5 s in every other cast of hers.
Gilberta's ultimate Susceptibility at 58.90 s now 0.39, the log's. (All 28 logged combo-3 hits carry Stagger 5, poise_f,
perfect ones too: the Stagger doesn't tell the paths apart.)

**Still possible / left:**
- **3f78 50.55–61.5 s, ×1.017 team-wide (unquantified):** Corrosion's resistance shred ramps later in the replay than
  in the game (59.12 s reads 18.27, the game's value 20.23, which the replay reaches at 59.43 s): the enemy's clock
  (another agent's files this round), present before the combo-3 change too (54.65 s unchanged).
- **d774 +4.9% (Zhuang Fangyi +6.2%):** her first Empyrean battle skill at 103.28 s strikes 3 times in the log
  (104.18–104.50 s) and has no final; the replay's 9-blade cast lands 6 strikes and a 152k final more (+4.7% of the
  fight). Her attacks go on (105.02 s), Arcane's ultimate stop is 105.50–107.07 s, nobody else hits 104.5–107.1 s.
  Every other cast without its final ends at an enemy-away stretch (3aa6 42.89 s, d774 29.41 and 122.84 s). Ruled out:
  the blade count (the next battle skill at 111.25 s strikes 9 times with its final), an attack cutting the strikes
  (attacks at 112.29 / 112.98 s don't), half a life's HP (the damage reaches 1.4953 Max HP by 105.1 s, life 2's half is
  ~1.506). Still possible: a short enemy-away (2 s, under ENEMY_AWAY_MS), a boss action the log doesn't name.
- **a9d7 −1.5% (Chen −3.0%):** spread over her battle skill (−0.57% of the fight), combo (−0.50%, fallbacks ×1.104 with
  Pogranichnik's Fervent Morale and team ATK listed), Lifts and the Shatter at 275.51 s (log-only); not worked.
- **207f +1.6% left:** Rossi's attack 4 hit_ai replay-only landings 17.7–21.3 s (+1.3%: her not-controlled path's
  tail) and four log-only bleed ticks.
- 3aa6 (+0.9%) and 9847 (−0.9%) are within 1%: not worked.

## Zhuang Fangyi's and Liino's mismatches (2026-11-27)

**Found and fixed: Zhuang Fangyi's attack 4 was placed as attack 2** in every log of hers (125 fallback hits, ×3.125 =
attack 4's range atk_scale 0.25 ÷ attack 2's 0.08): attack 4 spawns attack 2's range entity, so both log
`attack2_abilityrange` (logcasts.ts choose). Three causes: attack 2's own start placed from its swords (1.87 s in 4d60,
0.7 s after its real start: the swords travel) anchored every later range hit within 1.5 s, attack 4's too, though
attack 2's own range hit had taken it (a skill's own anchor now decides one cast); at a logged ms the range hit came
before attack 3's swords, so attack 3's cast wasn't there to say the next step (one-group keys first in a batch); and
where attack 3's swords are unlogged (4d60 148.72 s, 4bfc 136.59 s, 3aa6 107.32 s) the chain went to a "restart" (a step
through an unlogged basic step by both windows now). A cut attack 4's entity also took attack 2's range hits 7 s later
(3aa6 106.11 s): a landing on its way isn't an older cast's once a newer cast with its key started and it's overdue by
its frame. tests/logcasts-chains.test.ts.

**Found and fixed: Liino's Vocalist Stance has no linger.** normalskill_buff_atkup's on-finish CreateBuffAction
(atkup_finishtime, 5 s team ATK) is disabled in the data (`gamedata tree buff_chr_0035_liino_normalskill_buff_atkup`):
the kit's vocalist_linger is gone. 9847 (ATK gone by 30.11 s, last beat 25.54 s), 0eef (gone by 8.74 s, last beat
4.19 s) and 4d60 (plain without ATK from 73.65 s, last beat 73.37 s) all read without one.

**Found and fixed: an unlogged End Stance from the beats.** No log has Liino's basic attack inside a run of her beats
(scratch count over every Liino log: eight runs of attacks, all after the beats stop); the stance's buffs end with
her action (autoFinishByAction, `finishWithNextSkillIfNotInherited`). castassembly.ts silentExits infers the exit after
the last logged beat, past the last landing of her casts between (9847: her combo at 27.68 s, hits to 28.80 s with the
ATK, the team's without it from 30.11 s). 9847 plain 304 → 413.

**Fixed: 4d60 43–60 s (Zhuang Fangyi's Sunderblades, 3, 5, 3 strikes against the log's 6, 8, 8) and 4d60 66–71 s
(Liino's stance out at 66.43 s, its beats to 73.37 s), one cause: the away stretch 27.38–37.00 s is a whole-game pause**
— docs/journal/2026-11-27-02-away-stretches-a-whole-game-pause-holds-every-timer-a-boss.md (engine assumption
`pause-holds` `paused`; the "Away stretches" entry below).

**Still possible / left:**
- **4d60 69.35–69.84 s (exposed by the pause):** Zhuang Fangyi's hits ×0.857 (assumed): three Xiranflow layers in the
  replay, one in the log. The two layers from her 43.17 s consumption are listed to 68.77 s, gone by 69.35 s (25.6–26.2 s
  real for a 25 s layer), but the replay holds them by every stop between (Liino's and Perlica's combos, Arcane's
  ultimate's 47 frames and her combo: 3.0 s) to 71.17 s. Still possible: its layers on a clock the stops (an ultimate's
  among them) don't hold; the stop list's holds over-counted there. Its layers are no clock of the placement
  (`maxStacks`), so `holds --why` doesn't show them: `zmdlogs replay --trace-buff
  chr_0030_zhuangfy:suit_expend_spell01.spell_dmg`.
- **4d60 73.37 s:** Zhuang Fangyi's combo ×0.945 (assumed): the replay's stance ATK still on, the log's gone; the
  End Stance is made at 73.40 s, one frame after the logged event at 73.37 s (INSIDE her combo's uncuttable frames).
- Rossi's combo 3 in 3f78 and 207f's total: fixed — docs/journal/2026-11-27-03-exposed-totals-stage-electrification-kills-rossi-s-combo-3.md.
- **1d91 (the coordinator's lead):** Arcane's strings fall ×0.965 per step from 53.2 s (−3.5, −7.1, −10.6% at 53, 56.5,
  60.3 s) with constant modifiers in the replay: her Medicant layers (wpn_lance_0014, 20 s each) from Liino's beats at
  31.8, 35.0, 38.1, 41.4 s expiring one by one, the beats from 44.9 s giving her none in the game. Still possible:
  only in range (the soundwave's reach). Ruled out 2026-11-27: only when it heals (overheals give layers: "Liino's
  weapon" below).
- **8915 7.07–8.90 s (the coordinator's lead):** a Corrosion ramp step and Hot Work's end early after Liino's and Si's
  combos pressed together (stops 7.07–8.00 and 8.10–8.90 s, Si's cast event at 7.94 s). The amounts are at the log's
  grain: Corrosion applied at 6.795 s (a batch of three hits; Arcane's battle skill event at 6.06 s puts its frame-20
  hit at 6.73 s) steps to level 2 by 8.776 s in the game and after 9.006 s in the replay, so the game held it at most
  0.98 s against the stop list's 1.13 s (`zmdlogs worldtime 8915 6.795 8.776`): 0.15 s, 0.08 s from the cast event;
  the later steps 0.08 s (9.85 s), then 0.00–0.04 s; Hot Work's end ≥ 0.05 s. **Ruled out:** two combos pressed
  together holding the clocks less than their stops in general: the 16 tick and cast clocks across two combos within
  0.3 s of each other (or overlapping) and no other stop run late as single combos do (residual median +347 ms, Σ
  residual ÷ Σ held 0.82, against 94 single-combo rows: +212 ms, 0.86; scripts/probes/combo-hold/combo-pairs.ts).
  **Still possible:** the placement of the two combos (Liino's hits at 7.94 and 8.46 s are her frames 9 and 33, 0.52 s
  apart for 0.80 s of frames, against a placed start of 7.07 s; Si's first two hits are batched at 8.564 s, so her
  frames 17–35 put her start at 8.00 s, not the placed 8.10 s), which moves her stop but not, by the guessed curve, the
  total hold (an overlap of Liino's ramp with Si's plateau saves about 2 frames); the Corrosion's application time
  inside its batch. Not built: one log, under the grain.
- **c6d8 / 8915:** stage factors (main's `stageFactors`, merged 2026-11-27).

## Liino's own damage error (2026-11-27)

**Shows:** the largest by-operator mean |damage error| (docs/accuracy.md "By operator"): 8.5% over 19 fights (5.6% since the round-21 tail cuts),
median 3.1%, weighted by share 6.8%; every fight's error positive (the replay over), her share 0.9–6.5%.

**Round 39 (2026-12-04): her beats behind Typhoeus are no clock's** (scripts/probes/onesided/liino-songs.ts, the
development rows at the batch rule's code, several-target fights out). Behind Typhoeus her songs log 3.1 beats of 10
(15 songs), behind Zhuang Fangyi 5.6, Arcane 5.2, Perlica 4.8; the replay-only beat rows behind her are 31 (Σ 3.93%),
26 of them "no cast". Of those 26, none comes within 1 s after Typhoeus's combo's cast event and none within 0.5 s
after her 5th arrow (her hit-stop, clock.ts dilateClocks, which holds only her and her target), against 2 and 2 of the
47 logged beats behind her; 10 sit in songs with no logged beat at all (1cd1 37.95 s, 1d91 64.22 s, af7b 75.07 s);
their time after her last logged hit spreads as her string does (quartiles 57, 241, 612 ms). **Ruled out:** her
hit-stop or her combo's slow-down holding the song's clock; a window the log shows closed (the log writes her
ultimate's cast event every ~3.3 s while the song runs, stretched by the stops between: of the 45 development
replay-only beats, 40 sit between two of them or at the first (the gaps up to 5.6 s), 4 within 1.9 s after a song's
last (af7b's 75.47–76.97 s beats and finale after its event at 75.07 s, the song held about 4 s by Ardelia's and
Arcane's ultimates; 4d60 172.47 s at the fight's end), and only 9d9b 93.50 s, 3.94 s after its song's last event,
may be past its end: scratch count over the rows, each event's side within 3.6 s). So it is the reach (`follower-reach`'s far class,
0.51): judged per hit the beats stay undecided (no effect of their own). The twin-like pairs (4 replay-only, 4
log-only behind her) are a beat logged with a stop's flush (2ca3 26.20 s inside Typhoeus's combo slow-down, 8bca
80.24 s at her ultimate's arrows).

**Round 38 (2026-12-03): her one-sided share split** (scripts/probes/onesided/liino-split.ts at 778220a, the 18
development fights with a one-sided row of hers, as points of each fight's logged total, summed): beats and finale
net +3.71 (+4.94 replay-only, −1.23 log-only), volleys +0.91 (+1.77 / −0.87), the rest +0.91 (her battle skill's
projectiles before the fight's first logged hit). 2ca3, 8bca, 1cd1, 1d91 and af7b lead. Her replay-only "no cast"
beats: 30 of 38 behind Typhoeus (Σ 3.58), 3 behind Arcane, 3 behind Zhuang Fangyi, 1 behind Perlica; her twin-like
beats (4 replay-only, 4 log-only behind Typhoeus, ±0.5) are timing, not reach. Round 38's lead 1 (hits held into a
combo's slow-down) explains little of it: 11 of the 73 stop twins are hers (8 volleys, 3 beats, held into Kay's,
Liino's own, Typhoeus's and Avywenna's combos: scripts/probes/onesided/stop-twins.ts), and dating Si's
batched combos by their last slash moves none of them. **Weighed, not
built: an exemption** for a follower's projectile out of reach (the owner: her distance to the enemy, which no log
records), as the general reason "a replay-only hit whose effects the log also lacks" (the several-targets agent's
cast tails are the same reason), judged per hit by the effects the kit attaches to that hit: a beat's are its damage
alone (pulse element, no infliction, no Stagger), so the log can't tell a beat that whiffed from one the replay put
at the wrong time; every beat is undecided, never a whiff, and an exemption over them would hide the twin-like
timing errors too. UnquantifiedReason exempts a logged hit's verdict; these are replay-only totals (the exemption
needs its own place in fightTotals, one for both agents' kinds). **The opening:** engine assumption `fight-opening`
(round 38, docs/design/assumptions.md): `absent` (the enemy away until 0.15 s before the first logged hit) measured
mixed, so the default stays `there`. **Still possible** (leads): the volleys' timer and the beats' song clock (their
twins), the opening's projectiles (its SP and statuses are in the log where its damage isn't: a totals-only reading).

**Round 31 (2026-12-02): ranked by fight and cause** (at 63aa0c0: 28 fights, mean 17.4%, median 3.0%; her own
error per fight from the snapshots' `operator`/`share own` keys, the one-sided by kind from `zmdlogs totals --all
--json --operator Liino`, scratch sums as points of her own logged total):
- **8bca's bomb: fixed (round 32, docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md:
  her 8bca +316.2 → +119.1%, her mean 16.3 → 9.3%, 8bca's share 11.3 → 4.3 points; left there: the one-sided below).**
  As it read: **8bca +318.7% is 11.4 of the 17.4 points, and a stage's, not her kit's:** her matched +197 points is one hit,
  her bomb at the Hard 11 break (69.84 s, 4,425 logged, 44,248 replayed: the ×0.1 phase's `to` exclusive, the
  stages round's open item); her logged total there is tiny (0.8% of the fight), so her replay-only beats after the
  break (71–79 s, four of 5,528, Typhoeus controlled: the reach) and her pre-fight stance (1.85 s: six projectiles,
  a volley) weigh +200 points. With the phase ending at the replay's break her 8bca would read about +121% (mean
  about −7 points): **for the lead / the stages question**, not built here.
- **The rest, all one-sided** (her matched within ±1.5% but 9c13 −7.3%, 9c6e −4.0%, 9847 −2.8%, 92b4 −2.6%:
  teammates' buffs, below): replay-only beats +206 points summed over the fights (2ca3 19.5, 1d91 13.8, 1cd1 11.6,
  af7b 9.2, 9c6e 8.5, 8915 7.3, d9e5 6.3; the reach, follower-reach), replay-only volleys +70 (the opening and
  two kit causes below), the battle skill's projectiles +69 (all but af7c's a stance pressed before the fight's
  first logged hit: 1cd1, 8bca, 9847, 9c6e, 9d9b, c6d8), log-only beats −55 and volleys −28 (twins of the
  replay's: the song's and the timer's clocks), first beats +13, finales +11.
  Round 55 (8bca, her largest one-sided share, 3.8 points): `zmdlogs totals 8bca --whiffs --operator Liino` gives 15
  replay-only rows, 1 landed (her 2.23 s stance projectile, its buff listed), 14 undecided (+1.22% of the fight):
  Cosmovoice beats with no cast at 68.30–78.87 s (Typhoeus controlled: the reach, engine assumption follower-reach
  for simulations) and her pre-fight stance's projectiles and first volley (the opening). Log artefacts, no kit hit
  the game doesn't make: nothing changed.
- **Fixed (docs/journal/2026-12-02-03-round-31-liino-s-own-damage-error-ranked-her-finale-inside.md):** af7c 49.16 s,
  a Vocalist beat logged with her ultimate at its stop's end, made as a battle-skill press (af7c +22.7%, about 20 of
  it); the finale after the replay's Cosmovoice had ended (2de9, 9090, 9c6e, 2ca3: ×1.37–1.66 low; the stance is
  the ultimate's clip 77–527, the finale launched at 508); a volley due as the stance ends (4d60 154.13 s, its tick
  24 frames before her ultimate: the launchers are child buffs of the volley timer, which ends with the stance).
- **The opening (her first volley):** of the volley ticks before the fight's first logged hit, 5 of 12 landed (1d91,
  4d60, 7910, 8bca, c6d8, each within 0.7 s of that hit), against 110 of 120 after it (scratch count, followUps over
  every development log). The timer's tick checks CheckSquadInFight (buff spelllnfliction_extraattack) and her
  battle skill's projectiles find a target within 15 m or fly to a point 6 m ahead (projhit_start's FindTarget):
  both fit an enemy not yet engaged, but the first logged hit only bounds it. Held back again for the lead
  (enginecheck.ts): docs/tried/2026-11-27-opening-away.diff, re-measured 2026-12-02 (its header).
- **Beats and finales the log never shows:** a rule that leaves out a replay-only landing of a `followsControlled`
  hit from the totals (the log decides each, as loggedChoices do a roll) is held back for the lead:
  docs/tried/2026-12-02-follower-landings-from-log.diff (measured in its header; it needs a replay reading, and the
  readings' registry was another agent's file this round).
- **Teammates' kits, not hers:** 9c13 57.6–59.8 s and 2495 50.4–51.0 s, her ultimate ×1.10 / ×0.957: Tangtang's
  spout susceptibility (log only) and Sweet Deal's ATK layers 6× against 3× (Kay); 2495 45.47 s her volley ×1.54 at
  the stage's Shatter ("The 1.7 log refresh"); 4d60 101.7 s and 2de9's Arcane WILL buffs' values.

**Found: none of it is in her matched hits; all one-sided** (`zmdlogs totals --all --json`, her parts per fight
as % of her logged total). Her matched landings are within ±0.5% in every fight (1cd1 −0.2%, af7b −0.4%); the
error is replay-only landings, in four kinds:
- **Fixed 2026-11-27: 0eef +57.8%**, her combo's hit2 at 8.80 s, cut (the fight's-end guard at 0.5 s, the cast's own
  landing no evidence; docs/journal/2026-11-27-19-tail-cuts-what-the-shown-hit-guard-stands-for.md; 0eef 2.3 → 1.3%).
- **The opening:** her stance pressed before the fight's first logged hit (1cd1 3.05 s, first hit 11.00 s; 9c6e,
  c6d8, 9847): the replay's projectiles and first volley there, none logged (1cd1 +8.2, c6d8 +6.5, 9847 +2.7, 9c6e
  +5.7 points of hers). Held back: docs/tried/2026-11-27-opening-away.diff (hold-outs unchanged; three development
  totals 0.1–0.4 points worse, whose matched parts run low).
- **Cosmovoice beats and finale the log never shows** (1cd1 +15.2, 1d91 +16.9, af7b +18.2, d9e5 +6.3, 8915 +4.6
  net, 9090 +4.1 points): every Cosmovoice logs its Pyrotechnics and bomb, but its beats 0–10 of the kit's 10 (1cd1
  and 1d91 none, while the song's heals still give the team Medicant layers at its beats: 1cd1 39.79, 41.51 s) and
  its finale in 5 of 24 (scripts/probes/kits/liino-cosmovoice-beats.ts). Missing beats come in runs inside
  Cosmovoice too (9847 56.6–60.8 s, 9090 68.5–75.8 s). Beats and finale are projectiles launched from Liino
  (buff ultskill_music_damage LaunchProjectile from the owner), so the enemy out of her reach; by the controlled
  operator: Zhuang Fangyi 52 of about 67 beats, Arcane 16 of 20, Perlica 15 of 27, Typhoeus 13 of 30 (a ranged
  controlled operator, Liino with her, far from the enemy?). **2026-11-28, for simulations: engine assumption
  `follower-reach`** (docs/journal/2026-11-28-14-liino-s-reach-her-song-s-beats-land-by-the-controlled.md; docs/design/assumptions.md "follower-reach"):
  counted from the log alone (scripts/probes/liino/reach.ts: the song's slots from the ultimate's cast events the log
  has every ~3.3 s, a beat or not), 0.84 behind a ranged controlled operator (Arcane, Zhuang Fangyi, Perlica: 76 of
  90; per log 0.70–1.00), 0.51 behind a far one (Typhoeus, castDistance 15: 22 of 43; per log 0.40–0.86), 0.91 in the
  best logs (close play); a simulated beat's damage × the share, its heals and buffs whole; the user's own share
  `reachShare`. The replay keeps every logged landing: no verdict moved.
- **Volleys the log never shows** (4360 +2.8, 4d60 +2.1, 9847 +2.1, d774 +1.2 points): the 10 s timer's volley due
  with no logged one near (4d60 ~24 s, the stance on; 154.9 s), the same reach. **2026-11-28: not the reach**: 177 of
  210 projectiles behind Typhoeus, 333 of 378 behind the ranged ones (her buff checks her within 20 m first), the
  misses mostly in several-target logs (9c6e 12/24, 4bfe 11/24, 0b4a 9/18); not in follower-reach.

**Ruled out:** her kit's values (matched within ±0.5% per fight, test 6), her build (no `offsets` row), the
Medicant layers on her teammates (not her damage), the volleys' and beats' timers (the logged ones fit them); for the
beats' misses (2026-11-28): the enemy away (left out), several targets (Typhoeus's beats 9 of 20 in single-target
logs, 13 of 23 in several-target ones).

**Still possible:** the replay can't tell a beat that missed from one that landed unlogged but by the log's rule that
every landing is logged; a reading that drops a projectile of Liino's own the log doesn't show near its due time
would fit the log by construction, so not built (the replay keeps reading the log). Open for follower-reach: a melee
controlled operator (no log has one beside Liino: taken as close play's 0.91; a log of such a fight decides it);
the far class's edge (only Typhoeus at 15 m is measured; Wulfgard's and Xaihi's 12 m are classed far by the rule);
Typhoeus's flight (slots with only her floating attacks 7 of 12 landed, only her ground string 4 of 17: too few);
other operators' projectiles launched from a buff off the field (BuffData LaunchProjectile in Xaihi's, Laevatain's
passive_teammate, Yvonne's, Tangtang's, Zhuang Fangyi's combo mark, Camille's, Si's, Purrchena's files: unchecked
against their logs); her volleys' several-target misses.

## Away stretches: a pause or a phase (2026-11-27)

**Shows:** do the enemy's statuses (and the team's buffs) run on, stop, or something else while the enemy is away (no
logged hit by anyone for 6 s or more: 31 stretches in 11 development logs)? `efsim zmdlogs away <fixture…|--all>`
(round 17; the probe scripts/probes/away/away-clocks.ts before) lists, per stretch, every clock of the hold placement
listed on both sides of it with what it asks past the replay's expiry, the hold placed inside it, each operator's
basic string across it and a verdict (at 44a72be: 2 pause, 11 runs on, 4 mixed, 14 no clock).
**Found and fixed: two kinds, told apart by the clocks, not by the enemy.** 4d60's two stretches (27.38–37.00 and
117.22–124.45 s, eny_0120_klbear_tower015) are whole-game pauses: Arcane's basic string goes on across both (attack 2
→ attack 3, no reset after 9.6 and 7.2 s), and every clock spanning them runs past its end by most of the stretch, the
enemy's and the team's alike (27.38 s: Perlica's Electrification from 21.37 s listed to 37.00 s, 5.9 s past the
replay's expiry; her weapon's team buff 6.6–8.6 s on each holder; Liino's 20 s Medicant layers listed 30–31 s; Arcane's
will_dmg 8.1 s). Every other stretch (29: Si's phases in 0c14, 3aa6, 3f78, 4a64, a9d7, d774, de6a, e989;
eny_0125_fdcentur in 04d4, c3c7; eny_0128_babyents_hdg031 in 9c6e) runs on: its spanning clocks ask −2.8 to +3.2 s
(0c14's Jade Vessel enemy_vul 0.8 s across 19.9 s, a9d7's Breach −2.7 s across 24.2 s, 4a64's will_dmg −0.9 s across
22.2 s, c3c7's Xaihi buffs 0.7–1.1 s across 7.4 s), and no string goes on to its next step across one. The enemy's
statuses don't differ from the team's buffs in either kind. The placement had dropped 4d60's 27.38 s clocks as asking
past HIDDEN_HOLD_SHARE of their lives; engine assumption `pause-holds`, new default `paused` (holdinputs.ts runBounds,
holds.ts statusBounds and pausedBound): a run across an away stretch may ask the stretch's length on top of its share,
and a bound past its share is laid inside the stretch. 8.4 s placed in 27.67–36.46 s; nothing in the other stretches.
**Ruled out:** an enemy-kind rule (eny_0120_klbear_tower015 is the enemy of 16 other development logs, none with an
away stretch; the pauses are the player's, mid-string); enemy statuses held apart from the team's buffs (above).
**Still possible:** a pause no clock spans (nothing to place, and nothing it would change); a pause shorter than 6 s
(not an away stretch: its clocks keep HIDDEN_HOLD_SHARE, so one asking past it is dropped as before); a boss phase
that pauses the world in a log not yet imported (the clocks would say so: the rule is the same).
**8056 62–68 s is no pause (round 30, 2026-12-01):** `zmdlogs away 8056 --casts` paired Si's attack 1 (62.55 →
67.09 s, extra 4.24 s) and Laevatain's attack 2 (63.96 → 68.60 s, extra 4.41 s) as strings stretched by one length,
2ca3's shape. A whole-game pause can't fit both: Si's hit 2 was due at 62.85 s and Laevatain hit at 63.76 and 63.96 s,
so a pause holding Si's from 62.85 s would have held Laevatain's too; one from after 63.96 s (her attack 2's second hit
due 64.19 s, logged 68.60 s) has Wulfgard's 66.34 s hit, Si's battle-skill event and her hits at 67.09 / 67.42 s
inside it. Read as casts: Si's 62.55 s hit 1 (a crit, 1,226 = 1.5 × 817) lost its hit 2, and 67.09 / 67.42 s are a new
attack 1's two hits (0.33 s apart, the kit's frames 6 → 15: 0.30 s); Laevatain's 63.76 / 63.96 and 68.60 / 68.82 s
are each one attack 2's two hits (0.20 / 0.22 s, her frames 6 → 13: 0.23 s). No clock spans the gap (Wulfgard's
Combustion ticks end at 62.35 s with their 10 s; his combo_cd01 layers, stackingType 2, are no clock), and `worldtime
8056 62 69 --holds` has nothing held. No `pauses` entry. `away --all --casts` (85 logs) shows no other several-operator
stretch of one length: 2ca3's (in its fixture) and single casts (04d4 Ember's leap 1.44 s, 458b Akekuri's combo 1.94
s, basic pairs in 0c14, 4d60, 9c13, abfd, c83c, d4fb that read as new casts the same way).

## Arcane's mismatches after the stage factors (2026-11-26)

**Found and fixed** (docs/journal/2026-11-26-15-arcane-s-mismatches-a-stage-s-damage-factor-from-the-fixture.md):
of Arcane's 697 mismatches (`zmdlogs groups --operator Arcane`), 492 were 8915's and c6d8's stages, one round factor
on every operator's hits in a window (8915 ×0.5 / ×0.05 / ×0.2, c6d8 ×0.1; scripts/probes/stage/stage-factors.ts),
now the fixtures' `stageFactors`: 233 left. The brief named the operator Akekuri; the numbers (5688 hits, 40 fights,
12.3%) and the file are Arcane's (chr_0032_lizhiyan); Akekuri (chr_0019_karin) has 202 hits in 2 fights, no mismatch.

**Left, largest first (none hers alone):**
- **1d91 60:** steps of ×0.965 / ×0.929 / ×0.894 on her strings (2.1, 53–62, 66.9–71.9 s); the log lists none of
  Liino's or Ardelia's buffs there (Liino's weapon ATK layers, "Arcane's mismatches as one group"): the Liino lane.
- **fc63 55 (52 team-wide):** 89–110 s every operator ×0.97 → ×0.835 as the replay's Corrosion ramps (Gilberta's
  level 2 from 90.17 s, the log lists no Corrosion anywhere in this export); under `window-reaction=applied` 37 turn
  plain and 45 assumed (`zmdlogs hits fc63 --against window-reaction=applied`), but 101–106 s stays ×0.92: the
  touch's element after a reaction (test 33), not built.
- **7b54 28:** Hard 33's slugs, its partial purges and factors ×0.90 / ×0.91 / ×0.835 at 11–29 s that aren't one
  round factor (the probe's runs): not a stage factor; 2026-11-27, eight slugs whose debuffs the log lists together
  ("Hard 33's Woodcraft Slugs").
- **8915 26 (newly checkable):** a ×1.012–1.015 team-wide step at 8.8–19.1 and 93–99.5 s, one Corrosion ramp step
  (resistance ×1.0132 a second) that the game reaches 0.1–0.3 s before the replay (8.78, 9.85, 11.93, 15.90, 19.0 s);
  Hot Work's Nature buff 6.80–18.07 s in the replay, gone from the listing by 18.02 s. Both after Liino's and Si's
  combos pressed together (stops 7.07–8.00 and 8.10–8.90 s): the replay holds the enemy's clock longer there than the
  game. Si's combo at 32.7–33.9 s ×0.945 (her Yinglung's Edge, not Arcane's).
- **9c6e 25:** two targets (a multi-target import). **4d60 11:** ×1.02 on her strings at 73–85 s, team-wide ×1.13 at
  37–43 s (Zhuang Fangyi's lane). **9c0b 8:** her lasers ×1.20 at 21 s, a first strike placed before Laevatain's stop
  (placement).

**Ruled out:** her kit values (every skill has plain matches; the stage windows' 900 hits now read exactly at the
factor); 8915's and c6d8's windows as per-operator build offsets (`zmdlogs offsets`: all four operators at one factor,
none left after it).

**Still possible:** for 8915's step lead, the combo stops' hold on the enemy's clock (the "enemy's clock" entry below
says the game runs late across a combo's stop, here early: two combos 0.1 s apart, maybe overlapping in the game); the
stage windows' edges (a window runs to the next one's first hit, so a landing in the gap takes the earlier factor:
8915 37.71–38.45, 39.72–41.01 and 85.93–86.77 s; which the game had there no hit says). c6d8's window ends at the
boss's Stagger break (75.59 s, bar 0: roadmap-details' "the Abyss boss's ×0.1 until its Stagger"); 8915's edges sit at
no logged bar or break, so its phases' cause (the shields' count) stays unread.

**Next check:** a log with two combos pressed together and a Corrosion ramp running (8915's lead: at the log's grain,
pressed-together combos elsewhere run late like single ones; "Zhuang Fangyi's and Liino's mismatches" above).

## Low plain, low mismatch: Rossi, Chen Qianyu, Yvonne, Lifeng, Pogranichnik, the Endministrator (2026-11-26)

**Shows:** at 36e3bc8 Rossi 51.9% plain (2305 hits), Chen 30.2% (810), Yvonne 31.9% (323), Lifeng 43.5% (260),
Pogranichnik 44.1% (649), the male Endministrator 52.6% (310), each with a mismatch share under 8%: most of their hits
match only under an assumption or by the log-listing fallback. Grouped by what the first fitting reading assumes
(`efsim zmdlogs assumed --operator <op>`, round 15, from that round's probe: the check's own composition, per kind,
kind set, event and label).

**Found and fixed:**
1. **The crit the replay already read (Rossi, Yvonne).** 418 of Rossi's 1109 non-plain matches and 150 of Yvonne's
   assumed only `crit`: the log leaves the crit out of every ultimate stab of Rossi's (and Yvonne's ultimate), the
   check's primary reading took none, and the crit reading was the assumption; yet the replay had read those crits
   from the log (replaycrits.ts: a Seething Blood extra at the stab's ms, the Wolven Blood layers its crits add, the
   hits' values; `hits --json` critSource `shown` 200, `layers` 205 of them). Engine assumption `check-crits`, new
   default `replay`: the primary reading takes the replay's read crit and the other reading is `no crit`
   (enginecheck.ts readingBasis, primaryCritRead). Rossi plain 1196 → 1610 alone; 9 of her hits now need `no crit`
   (the read crit wrong there). The totals are unchanged by it (critFromValue is symmetric in its two readings).
2. **A status's damage that crits counts as a crit (Chen, Rossi; Lupine Scarlet and MI Security).** Chen's Wolven Blood
   layers in a9d7, one per crit, gain one at each of her Lift hits that crit (12.04, 25.86, 40.46, 61.52 s), none at
   the Lifts that don't (23.91, 38.76 s); the replay counted kit hits only and fell a layer further behind at each,
   ×1.013 → ×1.044 under the log by 69 s on every one of her hits (a9d7 Chen plain 0 of 186). Rossi in d572: two
   layers at 5.50 s from her combo's crit and its Lift's. The game's abilityEvent 44 (the wielder deals Critical DMG,
   its damage mask disabled) is the trigger of both Lupine Scarlet and MI Security. A status event's battle event now
   carries its damage's crit (engine landing.ts recordStatus `crits`, asEvents), and a trigger on crits with no filter
   a status's damage fails (kinds without `none`, skills, Final Strike, decorations, `reaction: false`) fires on it
   (events.ts statusCritMatches); a replayed status's hit takes its logged crit (eventDamage, reactionEventKeys).
   Seething Blood and the Wolf Pistol's crit trigger (kinds battle / combo) don't see it.

**Measured** (`measure --variant check-crits=none`, against 36e3bc8's snapshots; the status crits alone): development
plain 69.7 → 70.1%, hold-out 81.0 → 81.2%, earlier pending 70.2 → 70.7% (mean |damage error| 3.5 → 3.4%); a9d7 plain
101 → 177, 0c14 493 → 509, d572 925 → 952, 2fd9, 99fb, 4e5e better; c4f3 worse (243 → 223, −2.5 → −2.9%): Chen's
second Wolven Blood final ends at 104.5 s in the replay against the log's 99.1 s, and with the layers now counted right
the hidden-hold placement, which reads that run as a clock, moves its units 10–21 (111.6 → 80.9 s and on), so the third
final and Pogranichnik's hits at 116–146 s read ×1.04 off. `check-crits` on top: development 70.1 → 71.8%, hold-out
81.2 → 82.1%, earlier 70.7 → 72.9% (docs/accuracy.md: Rossi 73.2%, Yvonne 71.2%, Chen 38.8%, Pogranichnik 41.9%
for c4f3, Lifeng and the Endministrator unchanged).

**Only the check's tolerance (left as they are):** a buff starting or ending at the hit's ms (`boundary buffs
applied`, 80 of Rossi's: the log's resolution); a kit buff changing within 500 ms of the hit, read as listed or off
(the replay's edge); Link stacks the replay can't say (4e5e's 27 ultimate stabs); a crit the log doesn't give and no
inference reads (57 of Rossi's).

**Still possible (not fixed):**
- **Pogranichnik's SP-driven team buffs (Chen, Lifeng, Pogranichnik, the Endministrator: a9d7, c4f3, d4fb, de6a).**
  Worked 2026-11-26 (round 6 of the fights, "slots by value"): neither buff reads the team's SP. **Thermite Cutter is
  right in the replay:** its `other values` (245 of Pogranichnik's hits in the four logs) are the log's listing, once
  per application (7 at d4fb 92.0 s), where the replay's two layers read the hits' values (d4fb 61.76 s plain with
  2 × 0.09, the log listing one); d4fb's 60–72 s ×1.0195 on the Endministrator is his gear set's
  `suit_crush_fracture.phys` (0.24 in the replay, 0.27 listed: the Vulnerable stacks a Crush or Breach consumed, and
  whether the enemy was Susceptible), not Thermite. **Fervent Morale's bank was double-fed:** his combo jumps from
  frame 0 to 200 / 400 / 600 by the Vulnerable stacks consumed (4 / 3 / 2 / 1), the placement gives the slashes the
  4-stack path's frames 23, 37, 61 by kit order, and the replay landed them there besides the jumped-to path's own
  (six slashes, both paths' SP into the bank: a9d7 48.9 and 141.2 s, d4fb 46.5 s, c4f3 13.7 s). Now a logged landing
  in a taken jump's skipped part goes to its hit's landing on the jumped-to path (engine paths.ts
  `takenPathLandings`, drivers.ts replayCast), and the path is the values' where they decide (castassembly.ts
  `valuePaths`, replayCast `kitJumps`; PATH lines in `zmdlogs decisions`): the third slash ×3.13 the first is the
  4-stack path's 2.97, ×1.36–1.85 the 3-stack path's 1.49 (25 combos, all as the values say). c4f3's first Fervent
  Morale 15.97 → 34.03 s (the log's 34.04 s Breach), d4fb's 194.43 s layer (none in the log) gone, 174.50 s (log
  174.03 s). A Breach now takes its applier's Arts Intensity after its hit's before-damage triggers (timeline
  landing.ts: the data's SP before its FractureAction, so the bank's layer counts). Pogranichnik plain 41.9 → 52.1%,
  Chen 38.8 → 43.0% (docs/accuracy.md). **Fixed 2026-11-26 (a stop's batched landings):** c4f3 13.07 s's Breach
  consumed three stacks in the replay, four in the game: a knock-on of the batch at 7.05 s (Chen's Shatter, below); with
  the batch's order every Breach or Crush before a combo whose path its values decide consumes the path's stacks
  (scripts/probes/physical/breach-path.ts, 25 combos). d4fb 86.67 s: the layer listed since the Breach is talent 2's,
  from his ultimate's follow-up on his own Breach, which comes with the data's FractureAction before the battle skill's
  DamageAction (the follow-ups `beforeDamage`); the bank's layer came at the follow-up's harass 0.3 s later in the
  replay, which the log has 1.3 s later (87.97 s, beside the combo's own follow-up layer: two since 87966). And a hit's
  bank gains with its SP before the damage raise their trigger then (landing.ts: d4fb 47.92 s, the slash with the
  layer it made). d4fb plain 516 → 844, de6a 71 → 287, a9d7 282 → 333, c4f3 398 → 464. The harasses' delays fixed
  2026-11-27 (the entity's own slow-down, the world's clock: d4fb 844 → 851, de6a 291 → 298, c4f3 464 → 468; the
  Assault's in round 121). **Still open:** c4f3 92.93 and 147.41 s (a layer short, ×1.10: an earlier layer's end), a9d7 239.40 s (a layer too many, ×0.93); the
  harasses' layers on whom (c4f3 68.83 s on Pogranichnik in the log, the replay's at 71.17 s twice); a9d7 197.07 s (a
  layer the log lists from 205.06 s).
  de6a 26–61 s ×1.004 on every Pogranichnik hit and the ×1.003 on the Endministrator's d4fb fallbacks: a small
  factor not traced.
- **Estella's set and Susceptibility on Chen in c4f3** (`log only`, 29 and 16 hits, ×1.15–1.33). **Fixed 2026-11-26
  (a stop's batched landings): the order of the hits the log stamps with one ms is its Stagger bars'.** The log flushes
  every ~100 ms and at a stop's end, so a batch's hits are up to three frames apart, in an order the log keeps only in
  each Stagger event's bar (before less dealt: 274 → 264 Estella's combo and the Shatter, 254 → 234 her ultimate, 234 →
  224 Chen's combo and the Lifts; the earlier note read the bars backwards). The replay lands pinned landings at one
  ms in that order (castassembly.ts `batchOrder`, the engine's `loggedOrder`); over the development logs' 60 pairs of
  two operators' events at one ms the bars follow neither the IDs (28 right), the team's order (39) nor the casts' starts
  (29 of 44: why docs/tried/2026-11-24-same-ms-cast-order.diff was mixed), so simulations keep the ID order
  (scripts/probes/physical/batch-rules.ts). c4f3 plain 275 → 398, −3.4 → −1.4%; 3f78 91 → 147, −3.7 → 0.0%; a9d7, 4bfc
  (Arclight's burst now matched, Zhuang Fangyi's replay-only one gone), b7b3 (Tangtang's shot read as an exact crit)
  and hold-outs 2 better. **Still open:** at 7.05 s Estella's combo, Shatter and first Lift read with her weapon's
  ATK +0.42 (buff_wpn_lance_0004_atk_up, listed since 7049 ms: the Vulnerable her combo's Lift adds to a clean enemy),
  her ultimate after them by the bars without it (plain); the weapon's trigger runs after the damage in the engine.
  One batch only, not built. The earlier finding: every one of these hits is in 8.25–22.4 s,
  from the runs the log starts at 7.05 s (buff_common_affixes_vulnerable_physical and buff_equipsuit_usp_02_AddAttack
  from Estella, `zmdlogs lanes`). At 7.05 s the log batches seven hits: Chen's combo and its Lifts, Estella's ultimate,
  her combo (12416) and a Shatter credited to her combo (buff_common_cryst_triggered_physical_break, poise origin
  whiten_combo_skill). The replay (`zmdlogs replay`, 7.03 s) lands Chen's combo first, shatters the Solidification
  with it (a replay-only Chen Shatter, 11202) and so takes Estella's combo as its `not_solidified` variant (4345 against
  the logged 12416, ×2.86), which gives neither the Susceptibility nor the set's trigger; the log's NOLANDs there are
  Estella's Shatter and two Lifts.
- **Rossi's `unlogged own combo_crit`** (108 fallbacks with the listing): her combo's crit buff on hits where the
  engine reading also misses a Wolven Blood layer or a teammate's buff; not grouped further.
- **Chen's Wolven Blood final's end** (c4f3 99.1 s in the log, 104.5 s in the replay). **Found 2026-11-26: a layer
  short from 50 s, not the final's clock.** The second final starts at 72.30 s in the check's replay against the log's
  69.62 s (`zmdlogs clock --kit-buff chr_0005_chen:wpn_sword_0022.final`): the replay is one Wolven Blood layer behind
  the listing on every hit from 50.08 s (scratch count of the listed layers against the replay's modifiers). The first
  final's lane ends at 49958 ms, her crit attack3's ms; that hit reads with neither the final nor its 16 layers
  (`hits --json` counterfactuals: `boundary off`), and the layer it adds (49958–98995 ms, `zmdlogs raw --buffs
  sword_0022`) outlives the clear. The replay's final ends at 50.00 s (the placement's bound is the last listed hit,
  49958 ms, the boundary counted as listed) and clears that layer. A rule taking every end-boundary hit as past the run
  (engine assumption `boundary-ends` `before`) fixes c4f3's finals (69.63 → 99.53 s, 114.90 → 149.37 s; plain 223 →
  233) but measured mixed (tried: docs/tried/2026-11-26-boundary-ends-before.diff: development |damage error| 6.3 →
  6.4%, 4360 and 9555 worse). **Next:** a bound only where the end-boundary hit's own value decides it (the check's
  `boundary` reading of that hit). The earlier note:
  run of 20 s over the hidden holds.

## Misprediction statistics: candidates across the logs (2026-11-24)

**Shows:** one statistical pass over every development log's hits and one-sided landings
([analysis/2026-11-24-misprediction-stats.md](analysis/2026-11-24-misprediction-stats.md); tables from
scripts/probes/stats/build.ts, every number from analyze.py). Stage logs aside, the off hits' error (|logged − primary
reading|, 5.0% of the logged damage) is: one kit buff the replay has wrong at the hit, the log's listing right, 20.4%;
matched only through an alternative or the listing with alternatives 30.2%; Corrosion unquantified 8.5%; fight-wide
factors 2.3%; unexplained 35.1%, nearly all in fight-operators already open below. The top 20 of 216 fight-operators
carry 61%.

**Found and fixed:** Zhuang Fangyi's Empyrean combo logged under the base combo's key (4.3% of the error, 21 hits in
four logs, all ×1.500 = atk_scale 5.4 / 3.6, `poise.origin` combo_skill_ult on every one): the kit's Empyrean combo hit
now carries the base key (c9cf9a3; 4d60, 3aa6, 4bfc and a hold-out better, d774's total +3.8 → +7.2%: the strikes it
hid).

**Found and fixed (2026-11-24, the candidates worked; [analysis](analysis/2026-11-24-misprediction-stats.md#follow-up-the-candidates-worked-2026-11-24)):**
- **Candidate 3, the weapon "ready" buffs: a double count, not a consumption.** The consuming cast's hits list the
  attached buff that carries the modifier (`buff_wpn_sword_0021_valid`, `buff_wpn_sword_0017_valid`), never the kit
  buff's gameBuff (`_exist`, no modifier), so the check added the log's entry beside the kit buff: 59 hits in 0c14,
  7e19, d4fb, a27b read with the bonus twice (×0.75–0.92), and fit with it once (`cf` readings equal to the unit). The
  kit buffs name their attached buff in `loggedAs` (also Aspirant's `_pdi_up`, Cohesive Traction's `skill_pulse01`, no
  log yet, and Yvonne's P5 child `potential_5_new` on her ultimate states: 5082's 72 hits, the "Yvonne's ultimate
  state" item). The screen (scripts/probes/stats/doublecount.py: a kit buff and an unmapped log buff with one zone and
  value at one hit) found no other pair.
- **Chen's d4fb readings: her P1 (Shadowless) below half HP, which the replay never had.** The replay knew the enemy's
  HP only when the logged total was the data's Max HP; the stages scale it (tower015 ×7.6). Now a kill's logged total
  is the HP, in lives split at away stretches (Si: two lives; engine assumption `enemy-hp`, `kill`; `max-hp` the old
  reading). d4fb Chen below half ×1.16 (89 hits), above ×1.00 (79); a27b (Max HP) fits P1 off above and on below:
  in-game test 69 decided from the logs. d4fb +9.6 → +0.5%, c4f3 plain 214 → 242.
- **The ×1.5 band: Alesh's ultimate is his P5 below half HP** (atk_up 1.5, the kit's `enemyHpBelow`), the same HP:
  a9d7 6 of 6, ad7f and 4e36 2 of 2, 0c14 2 of 3 (its 18.39 s hit ×1.34 at 92% HP, open). **Ardelia's basic attacks**
  were placements: attacks 1 and 2 share one key, and after her attack 3 and combo the placement took an older attack
  1's window to attack 2 (logcasts.ts `choose`: among basic steps the latest cast says the step).
- **Si's ultimate Amp in 9c0b** (the analysis's largest one-buff item): her ultimate at 7.02 s, before the log's
  first hit, wasn't made for want of energy the log can't show; made now (ReplayedCast.beforeHits). Every unseen
  ultimate made regardless was worse (tried: docs/tried/2026-11-24-unseen-ultimates-without-energy.diff).

**Ruled out (as broad causes):** the log's crit flags (flipping one fits 32 of 7,565 off hits; hold-outs 6 of 624); any
generic hit feature predicting the error across fights (a tree fitted on the development logs explains R² 0.007 of the
earlier ones', 0.039 the other way; slow-downs, placed holds, the landing's dt, parser version, import date, fight
length, enemy and team members don't concentrate beyond the fights themselves); the one-sided twin window (pairs 1.5–3
s apart 0.35% of a fight).

**Still possible / next checks (largest first):**
- **One buff's state at the hit** (20.4%; the hold-outs' largest class, 34.0%): ~140 kit buffs, none above 2.0%; the
  largest worked 2026-11-24 (below, "The kit buff leads"): one fixed (Zhuang Fangyi's Lone Barge, the Empyrean's end),
  the rest not kit values but the replay's bursts, clocks, placements and an unsimulated HP. `zmdlogs differences
  --all --what <buff>` and `python3 -I scripts/probes/stats/onebuff.py <buff>` per buff.

**The kit buff leads (2026-11-24; tables rebuilt at c6f1874 with build.ts, per buff scripts/probes/stats/onebuff.py;
shares of the off error at that code):**
- **Fixed: Zhuang Fangyi's Lone Barge ultimate buff** (1.0%, 4bfc 27 hits and 4d60 9, ×0.849): the log's
  `ultimate_skill` cast events 30–35 s after an ultimate's (4bfc 92.68 and 179.51 s, 4d60 106.47 s, d774 135.57 s)
  are the Empyrean's end (ult_end casts ultimate_skill_end), not casts: no time stop follows (her hits go on through
  the 78 frames), her next hits are her plain forms, and Lone Barge's ultimate buff isn't listed after them (4 of 4;
  the 9 real casts all list it; scripts/probes/kits/zhuangfy-empyrean-end.ts). The replay made each a press: a
  78-frame stop, Lone Barge's buff for 25 s more, the Empyrean's end on its own clock (4d60's 6 s after the log's).
  The empyrean buff ticks once at its end, logged as the ultimate (`every`, `ticksLoggedAs`, `endFollowsTick`).
  4bfc plain 795 → 819, mismatch 29 → 15 (per hit closer, total 0.3 → −0.8%); a hold-out better; **4d60 worse** (707 →
  696, −1.8 → −4.1%): the fake stop held Arcane's Solemn Phalanx runs (98.5→131.7 s), Perlica's weapon (115.8→143 s)
  and a Sunderblade's timer 2.6 s, which the game holds 3.6–6.1 s by something unlogged (`zmdlogs holds 4d60`: those
  bounds dropped; the replay's Stagger window 114.30–133.37 s takes no holds; the enemy away 117.22–124.45 s): open.
  **2026-11-25 (the remaining leads):** not the Empyrean's clock (below: its end is on time in every log); the runs
  asking 3.6–6.1 s all span the enemy-away stretch 117.22–124.45 s, but Perlica's weapon asks 6.6–8.6 s in its
  21.4 s run too (a refresh the replay misses: no clean clock) and no ultimate pair overlaps there (scratch
  ult-overlap probe). Still possible: a boss-phase pause of the operators' timers while the enemy is away (no log
  with an away stretch has been checked for it: d774's 24 s away window at 30.6–54.6 s is the test), Arcane's Will
  burst runs refreshed by a burst the replay doesn't make.
  **2026-11-26 (the enemy's clock): a pause of the operators' timers while the enemy is away is ruled out**, in both
  logs: Xiranflow's layers (buff_equipsuit_expend_spelldamage, each layer its own 25 s) on Zhuang Fangyi run on time
  across the away windows: 4d60's layer from 108.12 s is listed to 135.90 s and gone by 137.88 s (24.38–26.36 s of
  world time across 117.22–124.45 s: 0–2.0 s of hold, not the 7.2 s gap), d774's from 29.59 s to 56.21 s, gone by
  56.79 s (26.62–27.20 s of world time across the 24 s away window). Its layers aren't one of the placement's clocks
  (`maxStacks`), so `zmdlogs holds` doesn't show them; `zmdlogs lanes <fx> --buff expend`, `zmdlogs worldtime`. What
  asks 3.6–6.1 s in 4d60 is Perlica's weapon and Arcane's Will burst runs: a refresh the replay misses, still open.
  **Fixed 2026-11-26 (bursts and cooldowns): not a refresh, a whole-game pause in a Stagger.** The ruling-out above
  doesn't hold for 4d60: Xiranflow's 108.12 s layers can't show a pause, a later consumption replaces them (3 layers at
  most; Zhuang Fangyi consumes again at 124.94 and 137.49 s, and the layer is gone by 137.88 s); and the counts above
  took Zhuang Fangyi's Empyrean end at 106.47 s as a 78-frame stop (query.ts replayTimeStops still does: 28 frames of
  it inside the window), so its world time is 25.3–26.7 s. d774's away window (Si's phase) does run on: Perlica's
  weapon from 17.05 s is unlisted at 54.59 s. In 4d60 (eny_0120_klbear_tower015) every clock across 117.22–124.45 s
  runs about 6–7 s long: the log's Stagger 115.75–133.34 s (the engine's own 12 s; `zmdlogs stagger`), Perlica's Wild
  Wanderer (15 s; 21.3 s of world time to its end), her Qingbo layer (15 s; listed through 18.8 s of world time with no
  combo of hers to refresh it), Arcane's two Solemn Phalanx debuffs on the enemy (5.5–5.8 s past the replay's, whose
  other runs end 1.4–2.6 s before it), Liino's beats (10.5 s between two, else 2.7–4.3 s). The placement couldn't
  place it: the Stagger was a still span. Engine assumption `pause-holds`, new default `away` (holds.ts withoutGaps:
  the away stretches cut out of the Stagger's still span): 5.4 s placed in 117.50–124.18 s, 13 clocks spanning each
  unit, earliest and latest within 0.4 s; 4d60 plain 696 → 806, −4.1 → −1.5%, no other log moved, hold-outs
  unchanged. Also on the way: the replay's Stagger window record took its start as its end less the Stagger's length,
  so a Stagger the log's listing holds read 10 s early (d4fb 97.26 → 86.50 s, 41.41 → 30.70 s), and the placement
  took that as still (replayrecord.ts: no earlier than the last sample; c4f3 −3.0 → −2.5%, c6d8 plain 112 → 125).
  The hold placement's stop list (buffreplay.ts, before replayedCastStops) leaves out an event the replay read as a
  tick since 2026-11-24 (placement leads); query.ts replayTimeStops (the views' world time) still counts it.
  **4bfc 179.51 s (2026-11-24, the lead's question): Empyrean's end, not a cast**, but the replay makes a cast there
  (stop 179.50–182.10 s) because its empyrean buff has already ended: Arclight's attack chain runs unbroken through
  that stop (179.50, 179.93, 180.17, 180.57 s), Zhuang Fangyi's _ult forms are logged to 179.17 s and her plain
  finisher after. **Fixed 2026-11-25: a frame boundary, not the clock.** The replay's Empyrean ended at 179.50 s
  (frame 5385), the event's own frame; d774's at 135.20 s was held 0.37 s to its event at 135.57 s (heldTicks), which
  ends it on the event's frame too. The advance to that frame ticks and ends the buff before loggedTick looks, so the
  replay made a real ultimate (a 78-frame stop) at both. holdinputs.ts endedWithTick reads an event on its buff's end
  frame as the last tick (4bfc plain 819 → 820, d774 374 → 379, nothing else moved; tests/slow/log-cases.test.ts).
  **Ruled out: ExtendBuffAction as a pause.** Each Empyrean action holds ult_base over its first 17–35 frames; as a
  pause of its timer, 4bfc's third Empyrean (about 685 frames of actions) would last 47 s of world time, the log's
  26.65 s (`zmdlogs worldtime 4bfc… 144.37 179.51`, less 1.02 s of placed holds): it can only hold an end that falls
  inside an action's window (the kit's G4 reading, at most 35 frames), which no log's end tells apart.
- **Ruled out: Arcane's Susceptibility layers** (1.5%): 170k of the 194k is one hit, e82d 9.12 s (Si's combo, crit
  unlogged, a fallback) that fits two ways (the crit with Arcane's Susceptibility the log's way, or the verdict's reading: the crit with
  suit_atk02.edge ×2 and wpn_claym_0018.combo_ready unlogged); the rest is 24 hits over 16 fights at start / end boundaries.
- **Ruled out: "Arcane's weapon Arts DMG Taken ×0.80"** (1.2%): it is Detonation Unit's (wpn_funnel_0008, Arcane's weapon in 9c6e,
  7910, 1cd1, 5082, d774), not Solemn Phalanx's, and 147k of the 153k is 9c6e at 27–28 and 90–95 s: two targets in a single-target fixture (the
  second target lacks the debuff). A multi-target import.
- **Arcane's Will burst buff (Solemn Phalanx, 0.9%): not the weapon, her bursts.** Every listed run of
  buff_wpn_funnel_0016_will_atk starts at a logged Arcane burst's ms (90 of 91 at +0 ms;
  scripts/probes/kits/arcane-will-burst.ts), as the kit has it. Of her 130 logged bursts, 87 land within 150 ms in the
  replay, 19 at 0.15–0.55 s, 24 with no landing near. The buff's error is where the replay bursts and the game
  doesn't: after her WILL touch (b7b3 5.97 s, c83c 65.10 s: fire onto fire, the log credits Wulfgard alone; 9a80
  30.50 s) and her ultimate's infliction (fc63 40.80 and 85.13 s), or the game's burst seconds later (b7b3 10.34, 9a80
  35.05, c779 9.68 s).
  **Fixed 2026-11-24 (the cooldown-clock round): her own ultimate's stop holds her burst** (engine assumption
  `burst-stops`, reading `all`; `others` the old). b7b3: the touch at 4.95 s, her ultimate's stop 5.60–7.17 s; the
  replay burst at 5.97 s inside it, the game at 10.34 s after hers and Tangtang's. Her own combo slow-down still
  doesn't hold it (0eef: the touch comes after its reset at frame 9). Over her 130 logged bursts (the new
  scripts/probes/bursts/arcane-bursts.ts): within 150 ms 89 → 94, none near 23 → 20, replay-only 24 → 21; Perlica's and
  Xaihi's one each better, no operator's worse; b7b3 plain 44 → 47, 489c, 984748, 9c0b, c779 better, hold-outs 2
  better. **Ruled out:** the ultimates' stops alone (no combo slow-down holds a burst): 79cc's 24.23 s burst fits it,
  but e82d, c6d8, d774, dbae and four hold-outs worse. **Left:** 79cc 24.23 s (Ardelia's combo placed 0.8 s late from
  its travelling projectile holds the replay's; her combo's own event at 23.03 s would end the slow-down before the
  touch); 9a80 35.05 s (`zmdlogs bursts`: 1.44 s of world time after her array at 29.09 s, 0.44 s more than the
  delay with every stop held: what starts it later is open); fc63 40.80 / 85.13 s (her ultimate's WILL stack on an
  element the replay's enemy has and the game's doesn't: Typhoeus's Nature consumption before it, not her clock);
  c83c 65.10 s (fire onto fire after her touch, the log credits Wulfgard alone). In-game test 33 isn't needed for these:
  the element question decides none of them.
  **2026-11-25 (the remaining leads):** **fc63 40.80 s fixed: ultimates in turn, not Typhoeus.** Gilberta's ultimate
  (hit frame 60 at 43.58 s) was placed at 41.58 s over Perlica's (41.77 s); the log has no hit by anyone in
  39.94–41.73 s, Typhoeus's Barrage Array ticks at its frame 65 (38.17 s) and next at frame 75 (41.73 s), and her shot's
  burst (39.94 s, 10 enemy frames) and Arcane's array burst come after the second stop (43.58, 44.63 s): the two stops
  played one after the other, Gilberta's from 39.92 s (logcasts.ts inTurn; Ultimates pressed together, below). The
  44.63 s burst now pairs (−430 ms). **fc63 85.13 s: the touch's element, not Typhoeus.** The replay's enemy had Pulse
  at 84.13 s because Arcane's touch at 81.47 s applied the Corrosion opener's consumed element (`--trace-buff
  status:infliction`); the game's had Nature: Typhoeus's power shot at that ms consumed it (its burst at 87.81 s reads
  ×1.169 the replay's and the shot itself ×0.897, so ×1.303 = enchence_burst_damage_rate 1.3 on the burst) and Arcane's
  array found none left (no burst). So the touch applied Nature here, the opener's applied element (Arcane's own
  battle skill onto Perlica's Pulse at 80.40 s): the reading round 5 ruled out on b74c, a multi-target log. Measured
  as the touch's element for every reaction opener (scratch patch, eventSourceOf: the reaction's element instead of
  the consumed one): see "Arcane's WILL combo touch" below. **Ruled out for the late bursts: Imprisonment's
  slow-down of the enemy's clock** (SealAction, the curve 0.3 → 0.2 → 1 over its `duration`, default 1 s: about 0.42 s
  of the enemy's time): 45 of the 50 bursts the bursts view gives a logged touch within 1.6 s as cause come 0.97–1.12 s of world
  time after it, on time. 9a80 35.05 s: the replay's burst is due just as Gilberta's ultimate stop starts (30.50 s);
  0.44 s more delay, from whatever source, puts it after Rossi's ultimate stop, the log's 35.05 s; open
  (2026-11-25: the log has no hit by anyone in 29.66–30.00 s, before Gilberta's combo slow-down, where one hidden hold
  of a dodge's 0.4–0.5 s would carry the burst into her ultimate's stop and past Rossi's; the placement puts none
  there, and a burst isn't one of its clocks: a burst's world-time delay from its infliction's logged hit as a hold
  bound would decide it; 2026-11-26: not sound, the placed holds don't hold bursts and bursts run late with the
  combos between, as every clock does: "The enemy's clock" below). 79cc 24.23 s:
  the log's burst comes 1.01 s after the touch with no hold at all, so Ardelia's combo slow-down (its event at 23.03 s
  with Arcane's) didn't hold it: a combo pressed before Arcane's frame-9 reset (23.02 s placed) would be cut by it;
  a frame either way; open.
- **Gilberta's weapon Arts DMG (1.2%): a clock, not the kit's 15 s.** 150k of 159k is 4a64's first instance: listed
  to 29.15 s (16.5 s of world time), the replay's ends at 28.23 s; an instance buff, so not one of the hidden holds'
  clocks (`zmdlogs holds 4a64 --why wpn_funnel_0011`: runApart). Rossi's (24.53 s, 57 frames) and Gilberta's (24.90 s,
  52 frames) ultimate stops overlap 1.53 s in the placement; held one after the other they give the 1.5 s. Elsewhere
  the 15 s fits (4360 4 of 4 within 0.35 s, 00ae, 207f); fc63 12.37 s runs 18.6 s with no stop, which the placed holds
  take (check 30.70 s against the logged 30.99 s). Still possible: ultimates pressed together play their stops in turn.
- **Typhoeus's Hovering ATK (0.7%): two placements.** The 5th shot's burst (9090 ×4, bdf2, fc63 16.00 and 47.16 s,
  00ae 30.02 s; fixed in round 33, the arrow's hit-stop: docs/journal/2026-12-02-13-round-33-typhoeus-her-5th-shot-s-hit-stop-and-xaihi-s.md) and her combo's last arrows at a floating start
  (fc63 37.61, 58.99, 81.81 s, 9c6e 27.75 s): the log's battle-skill press comes 0.14–0.18 s before the replay's
  start, made inside her combo's uncuttable frames (the kit allows it 0.2–0.7 s later); press → first arrow over 36
  presses 85–334 ms (one across a stop), about 105 or 215 ms (scripts/probes/kits/typhoeus-press.ts): a buffered press, at the log's batched ms.
  2026-12-01: mostly her volley arrows' flight, not the buffer (never 0 ticks at the log's grain): they land at frames
  5 and 10 (docs/journal/2026-12-01-07-typhoeus-her-mismatches-ranked-umbra-s-battle-skill-buffs.md; fc63 plain
  +7); the 5th shot's burst stays open.
- **Next on the list, not kit values:** Xaihi's Auxiliary Crystal Amp (c3c7 56.13 s, 59 hits: no listed run; it needs
  the treated operator at Max HP, which the engine doesn't simulate: the N2 interim); Laevatain's Scorching Heart
  (f879 112.55 s found in round 53, docs/journal/2026-12-06-07-round-53-laevatain-a-tick-drops-no-jump-twilight-s-windows.md:
  a Magma Fragment tick, launched at frame 4, drops her 30 → 80 jump (drivers.ts replayCast judges a skipped landing
  by its frame, jumpCast by its launch), so the replay's battle skills there take the plain path and never use
  Melting Flame up; 96 of the development logs' 139 JUMPDROP lines, all hers. The fix (by castBound) moved no
  development verdict and one hold-out the wrong way (plain −25): held back,
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff, until 1a77's kind of lost use-up is fixed (the shut
  presses, item 5 of "Time gates"). Round 55 made "what a jump skips" one function (schedule.ts skippedBy: jumpCast
  and replayCast's kept-jump check) and measured JUMPDROP by it again, alone (the same: development unchanged, the
  one hold-out plain −25) and with 1a77's use-up fixed by a whiffed tail (hold-outs plain 76.1 → 75.3%): held back
  again (the aggregates don't show the use-up taking the mixed hold-out back; it is never debugged); still
  possible: a development log with a fragment tick past frame 30 beside a battle skill on the wrong path today
  (none of her 23 moves a verdict); c83c 70.06 s left: a restart at her combo hit with the replay at 4 since 51.90 s and no battle skill between,
  against 458b 162.23 s, where a capped combo gain restarts nothing, test 22); Si's ultimate Amp (1–6 hits a fight at its start or end); Liino's stance
  (its own sections below).
- **Zhuang Fangyi's Sunderblades, left:** d774 104.18 s, the Empyrean's free battle skill: 3 logged hits, no final,
  where the replay plays 8 and the final (300k replay-only); 4d60 125.40 s: the replay's 8 against the log's 9 since
  the fix above (a Sunderblade's 36 s ran out without the fake stop: the same unlogged holds). **d774 104.18 s
  (2026-11-25): not the Empyrean's clock; the team's hits thin out.** After the third strike (104.50 s) nobody but
  her hits until Arcane's ultimate at 107.08 s (her attacks at 105.02, 107.18, 108.68 s, 1.5–2 s apart; Perlica and
  Liino none from 103.9 to 109.8 s), as at 30.63 s, where her series stops at three as the enemy leaves for 24 s.
  Truncated series elsewhere resume after a stop (4bfc 168.24 s: five, then the last three and the final after
  Perlica's ultimate). Still possible: the enemy out of the Sunderblades' reach (a boss's move: positional, not
  simulated), an end of the strike entity the data doesn't show.
- **Ultimates pressed together play their stops in turn (2026-11-25, logcasts.ts inTurn).** Of the 27 pairs of
  different operators' ultimates whose placed stops overlapped (scripts/probes/placement/ult-overlap.ts), 12 had a
  stretch with no logged hit by anyone of about the first one's stop length right before it (fc63 1.66 s for 1.73 s,
  00ae 1.74 / 1.73, 4a64 1.97 / 1.93, d774 1.61 / 1.67, …): the first stop was there, and its landing after its own
  stop (Gilberta's frame 60, Arcane's ultimate_skill2 frame 58) was held by the second's. 489c: Arcane's attack 4
  split by a 1.84 s gap at 25.94–27.78 s; fc63: Typhoeus's Barrage Array ticks once between the two stops. A pass
  after the placement moves an ultimate placed from its landing's frame to where its landing's world frames put it
  through the other's stop (heldStart), or, logged at that stop's end, to the latest start the log leaves quiet; only
  where no logged hit falls inside the moved stop, by no more than the stops it overlapped, in time order against the
  stops as moved (one of a pair moves). Development plain 67.9 → 68.1%, hold-out 78.5 → 78.7% (none worse); 00ae 607
  → 687, 9090 995 → 1027 (a shot that hit nothing no longer needed: Arcane's stop holds Typhoeus's hover), 1d91,
  7910, c4f3 better. **Worse:** 489c plain 591 → 488 (its total −1.9 → −0.3%): the hidden holds re-placed (units at
  37.73 / 50.75 s gone, the Corrosion ramp's bounds dropped as conflicting; Si's, Arcane's and Gilberta's Corrosion
  readings fail from 46 s on), not the moved stop itself; 40d9 two plain hits assumed (Link and Gilberta's weapon
  within 500 ms of the moved cast); 3f78's total −4.8 → −5.6%. **Left:** 15 overlapping pairs, mostly chains of three
  stops (d774 Liino, Arcane, Perlica at 118–123 s) or pairs whose first is anchored to its cast event (Liino's, Si's,
  Tangtang's); 489c's hold placement. **489c's holds, the mechanism found (round 12, `cli-ab 4188729^ --patch <view
  diff> --holds 489c`, holds --verbose's pins and conflicts):** the in-turn stop holds the replay's Corrosion by Li
  Zhiyan 2.07 s more of world time (its expiry 47167 → 49233 ms), so its status bound turns from a hold of 1.19–1.84 s
  over 13.1–48.8 s into at most 0.19 s over 13.1–49.2 s (the log's Corrosion ends at 48.81–49.22 s); the ramp readings
  asking 0.3–0.4 s there now conflict with it and with the bleed ticks 41667⇒47127, and the placement drops them.
  Ruled out: the units moving by themselves (each unit's pins name the bounds). **Found and fixed 2026-11-25 (holds and
  placement round): the Corrosion's end, held by Si's freeze.** The in-turn stop is right by the ramp itself: the log's
  steps lag the replay's by a steady 0.31–0.41 s from step 3 (17.7 s) to step 12 (33.0 s), across both stops in turn
  (25.94–27.91 s: the log's ramp gained under 0.41 s in 1.97 s, Gilberta's stop there); overlapped, the replay's would
  have run 1.6 s ahead. The odd clock out was the status bound: Si's Immobilization at 43.62 s held the replay's
  Corrosion's end 1.5 s (`--trace-buff status:corrosion`: expiry 47.17 → 48.67 s with no application moved, the
  ramp already capped), against four clocks that agree on about 1 s of hidden hold over 13–49 s (the Vulnerable run
  from 12.03 s ≥ 0.35 s by 27.8 s, the ramp ≥ 0.35–0.40 s by 19 s, the bleed and Combustion ticks 36.5–38.0 s
  0.42–0.55 s, the bleed 45.66–47.13 s ≥ 0.03 s). With a freeze holding neither Corrosion's ramp (since 2026-11-23)
  nor its end, the status bound asks 1.06–1.71 s and every early ramp bound is kept (`zmdlogs holds 489c --assume
  freeze-ramp=runs --verbose` for the old). Combustion's ticks run on through a freeze too (f978's at 57.80 and
  58.80 s, across Si's Immobilization at 57.6 s, land plain): engine assumption `freeze-ramp`, new default
  `statuses` (clock.ts statusesRunOn: none of the four Arts reaction statuses held; the operators' debuffs still
  are). Measured: development plain 68.1 → 69.0%, hold-out 78.7 → 79.0% (1 better, 0 worse); 489c plain 488 → 632
  (above the 591 before the in-turn move), mismatch 45 → 14. **Worse: db87** (plain 209 → 208, damage −4.5 →
  −6.0%): its Corrosion (unlisted, read from the damage) still acts at 54.75 and 55.31 s, 0.58 s past this reading's
  end; the same window's Combustion ticks come every ~1.5 s (50.67, 52.17, 53.75 s) inside a Stagger, where the
  placement places no hold (holds.ts `still`), an enemy-clock delay of about 0.6 s nobody explains yet. A
  Corrosion-only reading (its end and ramp, the other statuses held) measured the same on 489c and db87 but not on
  f978's ticks. Still possible: Electrification and Solidification held after all (no log decides them); db87's
  Stagger-time delay. The holds per stretch (round 12's backlog point 5) weren't needed for this.
  **2026-11-26: the delay is the combos'** (below, "The enemy's clock"): each of db87's four Combustion tick pairs in
  47.4–53.7 s spans one combo stop and comes 0.09–0.21 s late (0.59 s in all); no Stagger, enemy action or
  Imprisonment does it. Not fixed: holds allowed at the combos' stops in a Stagger (`stagger-holds` `combos`) move
  db87 −6.0 → −5.9% only (the least total takes the 0.44 s from holds placed earlier), and no clock bounds the
  Corrosion past the replay's end (db87 lists none; its ramp steps read only hits the replay's Corrosion reaches).
- **The placement's 20 unsettled casts (round 12's settleCheck; 2026-11-25): a third pass doesn't settle them.** One
  more pass 2 from the in-turn placement's stops, then the in-turn rule again (docs/tried/2026-11-25-third-placement-pass.diff):
  12 settle, but 4a64's, 7910's and 9090's oscillate (a fourth pass moves them back: Rossi 21.23 ↔ 24.55 s, Arcane
  43.33 ↔ 46.06 s and 59.03 ↔ 61.62 s) and bring new overlapping ultimate pairs (14 → 15). Development plain 68.1 →
  67.8% (9090 1027 → 985, 4a64 166 → 156, fc63 511 → 521). Pass 2's rules read stops pass 2 itself moves; iterating
  swaps two placements instead of converging. Still possible: a pass that moves a cast only where the log's quiet
  stretches favour the new start.
- **The 14 overlapping ultimate pairs (2026-11-25): what the log says per pair** (inTurnStart's checks, per pair):
  six have logged hits inside the stop the earlier one would take in turn (04d4 Snowshine / Ember at 46.9 s, 4a64
  Si / Rossi at 67.1 s, 7910 Ardelia / Liino at 55.1 s, the earlier anchored to its event too, 9c6e Liino / Arcane,
  a7a7 Si / Liino, d774 Arcane / Perlica): not in turn by the log, or landings batched there. Five are 2–4 frames
  (04d4 135.9 s, 4a64 Arcane / Gilberta at 62.0 s and Si / Gilberta at 23.1 s, 3f78 Si / Rossi, d9e5 Typhoeus /
  Gilberta): the log's ms. The other three (3f78's chain Rossi / Gilberta, b6aa Arcane / Si, d9e5's chain Gilberta /
  Arcane) resolve with
  two extensions of the rule (a moved stop allowed 3 frames into a third one's, and the reach counting a teammate's
  combo slow-down: docs/tried/2026-11-25-in-turn-chains.diff), but the logs get worse: d9e5 plain 86 → 50 (Gilberta's
  ultimate 3.6 s earlier, before the fight's first logged hit), b6aa mixed. The pinned list stays as it is.
- **Liino's ultimate windows: fixed 2026-11-24 (placement).** Her Pyrotechnics (frame 76, `detached`) fly 0.1–0.8 s
  of the world's time before they land (dbae: the first song beat, frame 77, at 8.26 s with the cast event, the
  projectiles at 8.61 s), so a cast placed from them came late, its stop over teammates' logged hits and its Amp
  (frame 77) after hits the log has under it. The log's ultimate event sits at an edge of the stop: at its end for
  most operators (no hit by anyone for the stop's length before it: Si 26 of 35, Liino 13 of 21, Laevatain 11 of 16;
  scripts/probes/placement/ult-events.ts), at the press for others (Liino's 1d91, 8915, 9847; Ardelia's af7b, 7910;
  Cosmovoice ATK's listed `since` equals the event where the log has one: scripts/probes/placement/liino-amp.ts).
  logcasts.ts eventStopStart: an ultimate whose first landing is on its way (`detached` or a random landed count) and
  whose landing's frame puts its stop over a teammate's logged hit starts from such an event. 1cd1 −7.5 → −3.5%,
  af7b plain 588 → 599, 1d91, 9c6e (Ardelia's ×1.5 attack 3s under the Amp), 5082 (Ardelia's sheep). Left: 9c6e's
  total (−13.1%, two targets) and 9090's Electrification at 64.40 s (Perlica's run 0.1 s short after the stop moved,
  a knife edge). **2026-11-24: a kit field for a travelling landing** (KitHit.travels, the compiler from the data's
  LaunchProjectile: packages/data skillData.ts projectileSkills). It reproduces the event rule for every projectile
  ultimate (Liino, Ardelia, Fluorite), with or without the contradiction check, but not for the ability entities the
  rule also takes: Tangtang's stare (b7b3 plain 47 → 45 from its frame, its 10.34 s burst off) and Arclight's dash
  (3aa6 +1 plain from its frame). So the rule stays, with the field: a travelling first landing always from its event,
  another detached one only under the check (the same placements as before; tried:
  docs/tried/2026-11-24-travelling-landings-only.diff). **2026-11-25: the data has no movement for them.** Neither
  entity's SkillData (chr_0027_tangtang_ultimate_skill_1: ContinuousFindTargetAction in an 8 m cylinder,
  ChannelingAction at 0.5 s per target; chr_0007_ikut_ultimate_skill_abentity: FindTarget, Damage, Interrupt) has a
  LaunchProjectile or a move, and the AbilityEntity definitions aren't in the data sources; marking both `travels`
  (measured, scratch patch to kits.ts) moves no log: the contradiction check already places them from their events.
  So no field; the check stays for Si's slashes.
- **7e19's Chen ×1.15: her food, fixed 2026-11-24** (fixture buildOverrides: Ginseng Meat Stew, fit-build 17 of 19,
  the ultimate's lower ratio included). Ruled out first: P1 (the fight starts at the data's Max HP, her hits ×1.15
  from 5.4 s at 99.9% HP; a27b, the same enemy, fits P1 off above half, d4fb switches it on at 0.499 of the HP; P1's
  +0.2 DMG would be ×1.185 on her basic attacks, not ×1.152; the log lists P1 on every hit of hers in every log, the
  buff and not its condition), a listing difference (only Pogranichnik's team ATK `values`, plain elsewhere). The
  Endministrator has the same stew by hand in this fight, d9e5's whole team against the same enemy. Ember and
  Pogranichnik fit as exported.
- **7e19's Ember −21.5%: fixed 2026-11-24, every finisher hit deals as on a Staggered enemy** (engine assumption
  `finisher-stagger`, reading `cast`), as the Stagger a finisher needs to be cast: 7e19 −4.9 → −1.1%, both hits ×1.096
  now (tests/slow/log-cases.test.ts). The only development finisher with a hit after its Stagger's end (the other 38
  multi-hit finishers list the Stagger on every hit: `zmdlogs hits --all --json`, power_attack events); Chen's ultimate
  hit at the same ms is plain unstaggered, so it is the finisher's, not a longer Stagger. 6339 37.5 → 40.8%: its
  finisher's hit_2 at 21.60 s is replay-only (the log has none; Hard 33's slug, below). Left: the ×1.096 (Pogranichnik's
  team ATK layers listed as `values`?). Before: her finisher's second hit at 33.15 s ×1.564, 117k of her 128k: ×1.43 is the Staggered
  parts (multiplicative 0.3 and DamageToBrokenUnitIncrease 0.27) the first hit at 30.86 s has, times the ×1.096 her
  hits from 25.8 s share (Pogranichnik's team ATK as `values`?). The log's Stagger ends at 30.86 s (no
  poise_break buff on the 33.15 s hit) and the replay's at 33.13 s. **Still possible:** a finisher's hits all deal
  with the Stagger its first hit had (04d4's pairs, 0.6 s apart and both Staggered, can't tell); the ×1.096 a team
  ATK layer count. **Next:** the other logs' Finisher second hits after a Stagger's end (`zmdlogs hits --all --event
  power_attack`). **2026-11-25: not Pogranichnik's layers.** The log lists 7–9 instances of buff_wpn_sword_0012_atk_up
  (stackingType 11, max_stack 2 at every level: SkillPatchTable) on everyone's hits from 25 s; the replay gives two,
  and Chen's ultimate hits and the Endministrator's attacks under the same nine-instance listing match plain (`zmdlogs
  hits 7e19… --json`): two act. The ×1.096 is Ember's own, on four hits of three kinds (knockdown, combo, both
  finisher hits) from 28.60 s; her 25.81 s knockdown (×1.182) is her weapon's layers (another reading fits it).
  **2026-11-26: the check and her talent's layers** ("The damage factors" above). Before: still possible: her gear set (suit_poise01: the replay's +0.08 ×4 and +0.16 the log never lists, its
  poisedmg_01_attackbuff listed only on the finisher), Pogranichnik's talent 1 at two layers from 28.60 s.
- **Trigger cooldowns: the clock from the data (2026-11-24, the cooldown-clock round; KitTrigger.cooldownClock, engine
  assumption `trigger-cooldowns` `kit`).** The game has two mechanisms (cooldownTimers in packages/data skillData.ts):
  a CD timer (AddGlobalCDTimer / CheckGlobalCDTimerAction, named by a buff ID; or a `…_cd` buff whose duration the key
  sets) and a timed marker (CreateTimedMarker / CheckTimedMarkerCondition). The compiler matches a trigger's cooldown
  key (or literal seconds) to them: CD timers and cooldown buffs on the world's clock (Swordmancer, Mi Fu's P3 shield
  ATK, Antal's talent heal, wpn_claym_0004 / 0006 / 0007, suit_spellburst; Laevatain's Final Strike absorb by hand: its
  passive_teammate_cd buff isn't reachable from the trigger), timed markers on raw time (Glorious Memory's 0.5 s
  layers, Sundering Steel's, Xaihi's crystal and 19 more; 8 whose mechanism the trigger's sources don't reach stay raw
  too: the Endministrators' P5, Xaihi's crystal count, Estella's and Fluorite's P5, Typhoeus's two, wpn_lance_0006,
  wpn_sword_0010; tests/cooldown-clock.test.ts). Measured: the same as `world` for every trigger (earlier
  pending 04d4, 2fd9, d4fb, de6a better). **The two hold-outs' worse totals are Swordmancer's** (a measure with only
  its trigger on the world's clock moves both; Laevatain's alone moves no log): their verdicts don't move, replay-only
  4.9 → 4.8% and log-only 4.9% unchanged, so the procs it drops are ones the game didn't deal and the totals are low
  for other reasons. The four kit tests that failed under `world` are timed markers (stay raw) but for chen-solo,
  whose second combo's Swordmancer proc the ultimate's stop between now holds (tests/kit-chen.test.ts). **Not decided
  by a log:** a timed marker's clock (no development log moves with `world` for them) and a BuffData addingCooldown's
  (Typhoeus's arrow buffers 0.2 s, wpn_lance_0006 30 s; raw). Before: the largest "no cast" one-sided kind is Swordmancer's proc (191k replay-only over 10 landings; de6a 51.80,
  137.83 s). Every wearer's Physical status with no logged proc came under 15 s of the world's time since the last proc
  (de6a 15.01 and 14.98 s, at 18.8 and 20.5 s of log time; d4fb 11.85, 14.16 s; fc63 14.28 s), every proc past it
  (17.8 s and more); one exception, d4fb 97.05 s at 16.67 s (scripts/probes/cooldowns/physuit.ts, `zmdlogs
  worldtime`). Mi Fu's P3 ATK in 2fd9 fits the same. Skill cooldowns stay on raw time (test 18). `world` for every
  trigger: earlier pending 4 better, development 1, two hold-outs' totals worse, and four kit tests' fights change
  (Glorious Memory's 0.5 s layers, Xaihi's crystal, Sundering Steel's layers, chen-solo): not every trigger cooldown
  is a CD timer, so not the default (done above). **Left:** the d4fb exception (97.05 s at 16.67 s of world time) an
  unlogged hold the placement doesn't place? **2026-11-25:** the same kind of Lift (Chen's combo) as the procs at
  78.34 and 106.13 s, no chance on the trigger, no gap over 1.2 s in the log between 78.3 and 97.1 s and no placed
  hold there, no ultimate pair in turn; 1.67 s of hold would be needed. Open, the only exception of 30.
  **2026-11-25 (`--trace-trigger suit_phy01.proc`):** the replay's cooldown is ready at 94.87 s (78.33 s + 15 s + the
  three combo slow-downs between, 46 frames), so 2.18 s more world time is needed by 97.05 s; the Lift is logged
  there (buff_physical_airborne at 97.05 s), so the status was applied. **Ruled out:** a Stagger holding the cooldown
  (86.50–109.93 s is Staggered: held, the 106.13 s proc couldn't come either); an unplaced cast's stop (the log has no
  cast event there; Lifeng's only slow-down is at 96.93 s). Open.
  **2026-11-26:** also ruled out: one cooldown shared by the set's wearers (Chen Qianyu and Lifeng both wear it in
  d4fb; Chen's proc at 196.89 s comes 7.5 s after Lifeng's at 189.37 s); a cooldown restarted by every Physical status
  in it, proc or not (106.13 s procs 9 s after the 97.05 s Lift). The combos' extra hold ("The enemy's clock", below)
  gives at most 0.2 s a combo, 0.6–0.8 s over the three between 78.33 and 97.05 s, not 2.18 s. Open.
  **2026-11-26 (bursts and cooldowns):** the "86.50–109.93 s is Staggered" above was the replay's window record, not
  its state: the log's Stagger begins at 97.05 s, **the Lift itself is the breaking hit** (bar 3.56 → 0, the next
  hit lists Stagger), and the replay's enemy isn't Staggered before 97.26 s (its hits there plain); the record read
  its start as its end less the Stagger's length (fixed, above). Across every wearer (scripts/probes/cooldowns/lifts.ts,
  each status with the cooldown clear): no other breaking Lift with the cooldown clear; 0c14's 182.30 s Crush breaks
  the bar and procs (a Crush isn't a control). So "a Lift that breaks the bar applies no status (the break's own
  control replaces it) though its damage is dealt" fits, on one case. The other combo-Lift misses are cascades:
  3.37 s (the fight's first, no proc before, bar 296: unexplained; the replay's proc there takes 9.38 s's, which the
  game made) and 126.13 s (14.16 s of world time after 106.13 s, which the replay misses because of 97.05 s). No
  listed buff tells the procs from the misses (Vulnerable, Fracture, Stagger alike). Not built: one case each.
- **0c14 (−4.9%), 4e36 (+2.2%), de6a:** not placements. 0c14: Rossi's ultimate stabs −2.5% of the total (crits
  unlogged: "Rossi" below), Si's log-only inkmove_2 at 181.42 s −1.5%, the Endministrator's Crush ×2.2 −1.6% (the
  last two one cause, found 2026-11-26: "The damage factors" below). 4e36:
  small replay-only basic-attack tails (Si's attack4, Ardelia's attack3 projectiles) and +1.6% matched. de6a: the
  Swordmancer procs (above, fixed) and Pogranichnik's combo hit_3 / ultimate harass replay-only against his log-only
  combo hits at 132–134 s (a placement of his combo: open).
- **The damage factors (2026-11-26, damage-factors round; largest first).**
  - **Crush ×2.2 (0c14) and ×1.90 (2fd9): one cause, not Crush.** Every development Crush hit (`zmdlogs hits --kind
    crush`: 0c14 133.1 and 182.3 s, 2fd9 22.3, 47.9 and the killing 70.0 s, 7e19 33.7 s) reads exactly with the data's
    multiplier (CRUSH 300–750% by the Vulnerable stacks consumed), the physical level coefficient and Arts Intensity:
    **ruled out** the formula, its stack scaling and its modifiers. Both misses were stacks: Rossi's perfect combo
    (combo_3 frame 29) consumes an infliction for a Lift **and** one more Vulnerable stack, so one infliction the
    replay lacks costs the Crusher two stacks. 2fd9's was fixed by round 4 (Snowshine's counter bash supplies the
    infliction at 14.56 s: 22.3 and 47.9 s now plain at 4 stacks). 0c14 182.30 s: the replay consumes 2, the log 4
    (172,059 = the log's listing read at 7.5, exactly); the missing infliction is Si's Cryo from a battle-skill press
    at 153.99 s the log shows no hit of, which the replay skips because it made her 139.68 s press inside the away
    stretch (134.97–152.91 s) as her battle skill, whose Artful Intent then ran on to 162.10 s (so the 153.99 s press
    read as Initial Stroke). The game's away press landed nothing: no Artful Intent burst at its end (the replay's
    163.13 s burst_mark is replay-only), no Jade Vessel on the 152.9–154.2 s hits (×0.92 with it); and the 153.99 s
    press was her battle skill: Jade Vessel's enemy_vul (only its Immobilization gives it) is listed from 155.79 s,
    the next logged hit after its landing, and its Artful Intent ends at the log's 181.00 s with the inkmove_2 burst at
    181.42 s. With both presses so (then hard-coded as a measurement): Rossi's 165.49 s Lift, the crystal shatter
    and the Endministrator's Essence Disintegration team ATK (165.49–186.28 s) appear, the Crush and Si's 167 s combo
    slashes read plain; 0c14 plain 172 → 293. **Built in general (2026-11-26, away and presses; the diff deleted):**
    (1) the replay's enemy is away in the away stretches (engine assumption enemy-away `absent`, the default:
    TimelineScenario.enemyAway, timeline/landing.ts): a hit landing there applies nothing to the enemy (no damage,
    application, Stagger, enemy-side buff or hit event; an Arts Burst still lands, its effects coming: 4a64's Nature
    burst at 29.30 s, unlogged, gives Arcane's weapon debuff the log lists from 51.31 s; held back it cost 6 plain),
    while what it gives its own team still comes: d774's Liino presses her battle skill at 49.86 and 53.20 s inside its stretch and the log lists her
    stance's ATK on the team after it (9c6e's three presses at 15.3–21.4 s the same), so the operators' own buffs from
    such a hit apply. (2) A hitless press is made from the listing (`hitless-presses` `inferred`, the default:
    replayrun.ts inferredPress): only with the log's own cast event, a slot press the enemy was there for, its skill
    able to start, the log's first hit after its landing within 1.5 s listing a new run of a decided game buff, and
    the replay with the press giving that buff's kit buff there and without it not; the press after it is then the
    variant it pulls (pullingPresses: Initial Stroke), and its own landings aren't counted (the log would show them).
    Across the development logs it makes two presses: 0c14's Si at 153.99 s and 891566c224f8's Liino at 111.23 s
    (her stance's ATK from 111.65 s). Alesh's 12.5 s combo ("0c14" below) has no cast event: not made so (made from the listing since, listed-casts). With
    both, 0c14 plain 172 → 293 as hard-coded, its total −3.4 → +2.7%: the hits that now fit raise it onto what the
    replay over-predicts elsewhere (Rossi's 58 replay-only landings, 0.30M). **Found (2026-11-26, combo hold and
    replay): most of those 58 were one cast's tail.** Rossi's battle skill at 35.40 s lands its two charge hits (35.94,
    36.06 s, logged) and then nothing the log has: no Lift at frame 35 (36.57 s), no wolves (37.13 s), none of the 16
    bleed ticks they start (to 52.83 s), and no Endministrator combo shatter (36.57 s) that Lift sets off, while Si's
    attack4 hits around them are logged (the enemy there). Without that Lift the Vulnerable stack it adds is missing,
    so her 52.04 s battle skill takes no follow-up: the log has its Lift's hit (53.55 s, exactly the replay's value
    once the first cast ends) but neither the Lift status nor the wolves. Built as engine assumption `unlogged-tails`
    `cut` (the new default; replayrun.ts tailCuts, ReplayCastOptions.endsAt): a battle skill, combo or ultimate whose
    landings after its last logged one are none of them in the log ends there; not where the log has a hit of its
    operator's casts no other cast holds in that span (a follow-up's, a tick's, a variant's: 3f78's Rossi combo_2
    whose combo_3 the log has), where a decided game buff the tail starts is listed as a new run (db87's Camille
    ultimate: her gear set's and weapon's buffs on Laevatain after its unlogged hits), in an away stretch or in the
    fight's last 1.5 s (2fd9's killing Crush); the earliest first, the replay made again after each. 0c14 plain 293 →
    336 (43.5–60.2 s plain: the Endministrator's Essence Disintegration ATK and Razor Clawmark no longer there), the
    replay-only landings 58 → 14 (0.30M → 0.07M); its total +2.7 → −3.2%: its Rossi landings that stand for logged
    hits are ×0.943 (−5.7%) and Si's ×0.964 below the log, which the tail had covered. **Next:** 0c14's Rossi and Si
    under-prediction (−5.7%, −3.6% on matched landings). **Found (2026-11-26, 0c14 and the operator curve; "0c14"
    below):** half of Rossi's was the totals counting crit-unknown hits at expected crits (`totals-crits` `read`), 18k
    her attack 4 on the controlled path while a teammate (paths.ts pathLandings), the rest Alesh's unlogged
    12.5 s combo (her weapon's second layer, her P3) and a Stagger at its breaking hit: the team −3.2 → −1.3%.
    **The tail rule's cuts across the logs (2026-11-26; scripts/probes/tails/cuts.ts):** 16 cuts in the development
    logs, 7 dropping a landing the `kept` replay has; none against the log. 0c14's Rossi (the rule's case) and Alesh's
    60.17 s slam_ex (her combo on the Rare Fin path, "0c14" below; gone since the path is the listing's, 2026-11-26); 4bfc's Arclight combos at 44.27 and 48.23 s (the
    placement made one combo's three hits two casts: the cut drops the first's extra hit2s); 9c6e's Liino combo at
    48.53 s (two enemies: her 47.72 s hit 1 on both, the second taken for hit 2, the 48.49 s hit 2 for a new combo's
    hit 1, whose hit 2 the cut drops; the total −13.2 → −13.5% only lost a landing that stood for nothing; a placement
    rule taking a landing at its cast's previous one's ms as a second enemy's, its next slot 3 frames or more later
    and no other's stop ending there, fixed the combo and broke 40d9's Si, whose combo slashes the log batches at one
    ms, Si −23%: dropped); de6a's Pogranichnik combo hit_3 (its hit_2 0.3 s later than his other combos' and the log
    has no hit by anyone from 29.73 to 32.05 s: the enemy out of reach; its −0.4 → −0.8% total a replay-only landing
    gone). The other 9 move nothing (the kept replay lands no more). **Still possible:** a cut where the placement's
    split of one cast into two hides the tail (4bfc: right by luck), so a cast split view first. Also fixed on the way: a recorded burst
    whose record's applier isn't logged (recordedburst.ts: the latest logged applier more than twice the buff's life
    before the burst) is unread, not read over 73 s of every hit (0c14's 181.42 s burst had shifted Si +0.18M).
  - **04d4 Catcher ×0.470: his weapon at level 3** (fixed: fixture buildOverrides). fit-build threw on him (his P1
    hits scale with DEF and a DEF food's % is in an unknown formula slot: such candidates are now unscored): weapon
    level 3 alone fits 188 of 248, 160 of 167 clean. 04d4 plain 185 → 376, mismatch 833 → 616, per-hit 17.9 → 6.5%
    (its total +2.1 → −3.0%: the over-prediction had hidden a deficit; Snowshine's ×0.962 is one part). Not checked
    against the weapon's skill levels (3, 2, 3): the breakthrough table isn't in the data sources.
  - **04d4 Catcher's P1 strikes ×1.027: fixed 2026-11-27, a percentage of DEF covers his talent's DEF**
    (docs/journal/2026-11-27-16-ember-alesh-and-catcher-s-mismatches-two-build-fits-and-def.md). Every strike (300 + 5 × DEF) read DEF 231.5 = 160 × 1.252 +
    31.2: OBJ Heavy Burden's DEF +25.2% (skill 3 level 3, formulaItem 6) of the panel line alone, Resilient Defense's
    31.2 (1.2 × ⌊Will ÷ 10⌋, formulaItem 5) after it. The game sums a buff's add-slot points before the percentage:
    (160 + 31.2) × 1.252 = 239.4 fits every strike (bound ×[1.02649, 1.02786] of the old reading, ×1.02697 the
    new). Engine buffs.ts buffAttr; Catcher 35 → 15 mismatches. Left: his ultimate's hits and strikes under
    Purrchena's listed set DMG and Susceptibility (×1.091, the listing's), and his ATK hits at ×1.0005 (bound
    [1.00023, 1.00080]: Will ≥ 267 for the export's 266.4, one point the logs can't place).
  - **04d4 Ember ×1.0226: fixed 2026-11-27, Exemplar's skill 1 at level 9** (fixture buildOverrides; exported 8).
    Under the screen's 3% (60% tight), so never a candidate. One factor in [1.02263, 1.02265] fits every clean hit
    within ±1, at every damage bonus and with or without her listed talent, so ATK: her attribute bonus
    5.521 → 5.646, Strength +25; skill 1's Strength 112 → 132 under LYNX Slab's main attribute +26.9% is the only
    single change of fit-build's 124. Ember 310 → 9 mismatches in 04d4; the 9 left are Exemplar's Physical DMG
    layers and Purrchena's listed buffs. The same build in multi-target 146d (no buildOverrides there).
  - **9847 Avywenna (35 of 106 mismatch): not her kit, not a build** (2026-11-27). 12 are the fight-wide stretch
    135.25–141.87 s ×1.043 (`zmdlogs offsets --all`), 10 team-wide; of her own 13, 11 are her combo's and
    ultimate's lance-back hits at 64.76 and 135.25 s (×1.033, ×1.043) under Liino's listed Medicant layers
    (buff_wpn_lance_0014_damageup ×3 and ×7, the kit's max_stack 4: the listing counts more layers than the buff
    keeps) beside the replay's Bonekrushing Smash (suit_attri01, not listed), 2 her combo at 57.64 s and ultimate at 131.44 s. A lead for
    Liino's Medicant layers (the roadmap's 1d91 item), not Avywenna's kit; her 4360 has 2 mismatches. **2026-11-27
    (the Liino round):** the listing under-counts there: the damage has 2, 3, 4 layers at 57.64, 63.04, 64.75 s
    where it lists 0, 2, 3 (the replay's own 4 gives 64.75 s exactly); the ×7 entries elsewhere read as 4, the cap
    ("Liino's weapon" below). The check reads this unjudged buff from the listing, so these stay mismatches.
  - **04d4 Snowshine ×0.9624: still open, narrowed.** (2026-11-26, combo hold and replay: **ruled out** her
    operator level, potential, weapon skill levels 1 and 2 and each pairing of them, scratch scan on computeStats: levels
    74 and 75 bracket it at ×0.9596 and ×0.9656, P0–P3 ×0.988, the weapon's skill 1 at levels 1–3 ×0.971–0.990 in steps
    of 0.0096, none of 336 pairings within 0.001; one gear piece fewer moves 2.5–16.6%, so a piece's variant line, its
    artifice or a node subset are what's left.) The ratio is one constant on every hit kind, reactions included
    (0.9621–0.9629 at damage bonuses 1.00, 1.16, 1.22, no ATK buffs on her), so it's ATK; exactly her attribute bonus
    3.325 → 3.200 (Str −25 or Will −62.5) with base ATK unchanged. **Ruled out:** a weapon level, an attribute-node
    count, or both (scratch scan of every pair: nearest nodes 3 + weapon 84 ×0.9606, nodes 2 + weapon 88 ×0.9646);
    her nodes give Str 10, 15, 15 (and 20 at promotion 4), so no count drops 25. fit-build's two-input fits (a level
    and a food, 86 of 148 clean) are coincidences of that kind. **Still possible:** a gear line (one piece's variant:
    her gauntlets' Str 43, an edc's Will 41), Former Finery's skill-1 level (Will 68 at level 4), her potential's Will
    (+20 at P4), a subset of nodes (the engine takes the first n). (2026-11-26: her nodes are 1, 3, 5, 7 at Str 10,
    15, 15, 20, break stages 1–4; nodes 5 and 7 need favorability 300 (fc63, 0c14's Si), so at promotion 3 two nodes,
    1 and 3, give ×0.9774 of the ×0.9624; the rest, ×0.9846, is attribute bonus −0.05: Str −10 or Will −25, which no
    node gives alone. Still a gear line or the weapon's skill 1 with the two nodes: fit-build's pairs next.)
    (2026-11-26, bursts and cooldowns: **the logs can't decide it.** Her nodes' favorability in CharGrowthTable is 60,
    150, 300, 300, so no favorability gives the ×0.9624 alone (two nodes ×0.9774, one ×0.955). On top of the two
    nodes, every single change and every pair of 97 (potential, each weapon skill 1–9, operator and weapon levels,
    each piece swapped for another of the set's eleven or left out; scripts/probes/stats/snowshine-builds.ts): no
    single change within 0.001, 46 pairs within it (her weapon's skill 1 at 5 with one edc fewer ×0.9624, the body
    and an edc swapped ×0.9621, …). One constant on every hit is one number: any of them fits, and the multi-target
    146d is the same build. What no log records (her gear's lines, favorability) is the player's screen, not the
    owner's: leave it as the fixture's offset.) (Round 16: `efsim zmdlogs fit-build 04d4 --operator Snowshine --pairs`
    is the same search from the build as read: no single change, 26 pairs of 7,268, 7 distinct ATK values.)
    (2026-11-27, Ember's and Snowshine's mismatches: **narrowed to one number.** One factor in [0.96232, 0.96258]
    fits all 157 of her clean hits within ±1: her attribute bonus 3.325 → 3.200, exactly −0.125 (Strength −25, or
    −15 and Will −25, …). **Ruled out:** an element resistance (Cryo 23 would give ×0.9625, but her physical basic
    attacks read the same ×0.962 as her Cryo skill hits); every build of attribute nodes 0–3, weapon level 40–90
    and weapon skill 1 at 1–9 (scratch scan on computeStats) but one with three changes (no nodes, level 89, skill 1
    at 7: ×0.96237), and none of fit-build's pairs is in the bound with fewer. So no build with a precedent fits
    (the fixes in this round, Ember's skill 1 and Alesh's nodes, are single changes); Snowshine stays out of scope
    as a build the logs don't name, OFFSETS_EXPLAINED's entry. **Still possible:** a gear line or favorability as
    above; the same player's Ember reads +0.125 exactly too, a coincidence of the 0.005 / 0.002 grain.)
  - **7e19 Ember ×1.096: half the check, half her talent's layers.** (1) The check dropped her listed Pay the Ferric
    Price (+0.09 ATK, talent 2, on `attacked`, so its state is the log's) as if it were one of Pogranichnik's two
    Thermite Cutter layers (+0.09 ATK each): loggedEntries matches an unjudged buff's entry against any engine
    modifier of the same zone and value. Matched against its own game buff only (adopted by the lead 2026-11-26 in
    enginecheck.ts loggedEntries; the held-back diff deleted), her 25.81 s slam fits
    with Fervent Morale at its boundary (+0.17 ATK%), and the hold-outs go 79.0 → 80.4% plain (3 better, 0 worse).
    (2) Left ×1.0457 at 28.6–30.9 s and ×1.0957 at 33.15 s: one and two more +0.09 ATK layers. Ferric Price stacks to
    3 (stackingType 10, one timer each layer refreshes), and the log lists one entry whatever its layers: 04d4's Ember
    hits under its listing read ×1.023 (her build offset), ×1.085 and ×1.147, steps of exactly one layer
    (`zmdlogs hits 04d4 --operator Ember --json`), 99fb ×1.08. So 7e19's second layer came at about 26.2 s and ran to
    about 33.2 s (the lane's 24.85–31.85 s is the first layer's). **Ruled out** for the ×1.096: Pogranichnik's weapon
    layers (all four operators list the same nine instances, the others plain with two), Fervent Morale (one
    instance on her), her gear set (the replay's Æthertech lines the log doesn't list would lower, not raise, the
    reading). **Built (2026-11-26, away and presses):** the check reads a kit buff the replay can't judge whose
    layers run on one timer (BuffData stackingType 8 or 10) and the log lists once at a hit at each count up to its
    maximum (enginecheck.ts unjudgedLayered, an assumption of kind `layers`): 7e19's 28.6–30.9 s hits fit at 2 layers
    (mismatch 4 → 1), 04d4 mismatch 616 → 614, 99fb 116 → 111; the negative control holds. **Still open:** the
    33.15 s finisher ×1.096: the log lists no run of Ferric Price then (its lane 24.85–31.85 s), so the layer that
    refreshed it past 31.85 s is unlisted, and no listing-based reading reaches it.
  - **Rossi's ultimate ×1.090 (9a80) and ×1.081 (2fd9): fixed earlier.** Every stab of both fits within ±1 now (27 and
    27 hits, `zmdlogs hits 9a80 2fd9 --operator Rossi --event 'ultimate_skill$'`; plain or crit-assumed).
  - **Rossi's slash2 extras: not the bleed clock.** Of the 13 slash2s on an enemy listing her bleed, the 3 without a
    Seething Blood extra (207f 42.85 s, 4a64 29.15, 71.46 s) are each the last logged hit of the fight or of Si's first
    life (no hit by anyone within 3 s; scripts/probes/rossi/slash2.py); the other 10 have theirs at the slash's ms and
    bleed ticks after. The enemy dies or leaves at the slash. Neither fight reads as a kill (no capped last hit), so
    the totals counted the extras; a rule taking every unlogged landing of a fight's last frame was mixed (4a64 +2.9 →
    +2.0%, 207f −2.9 → −3.5%) and too broad (0c14's same-frame extra before another hit's kill is logged).
    **Superseded (2026-11-26, away and presses; the diff deleted):** two general rules cover 4a64's both. Under
    enemy-away `absent` the enemy leaves with an away stretch's last logged hit, so a landing no logged hit stands for
    at that hit's frame or later in the stretch isn't counted (29.15 s, Si's first life's end; with it Arcane's Nature
    burst at 29.30 s, 47k); and a fight of several lives ends in a kill when the damage after its last life's end is
    one Max HP within 0.5% (enginecheck.ts lastLifeKilled: 4a64 1.074 then exactly 1.000; also read by enemy-hp
    `kill`), so the kill rule leaves out the 71.47 s extra. 4a64 +2.9 → +0.7%. Neither touches 0c14's logged extra
    (a matched landing counts). **Still open:** 207f's 42.85 s: a fight's last hit with no kill the log shows (5.760
    × Max HP of hdg027, the other two hdg027 logs' kills 5.280).
  - **a9d7 Chen Qianyu's Slashing Edge to 169.40 s (2026-11-26, combo hold and replay): a hidden hold, not a landing.**
    Her ultimate's six slashes are logged to 158.59 s, the stretch's last hit (away 158.59–166.21 s); its final, a
    ~0.4M hit at 159.33 s in the replay, isn't in the log, while the same ultimate's final is logged at 45.12 and
    235.94 s. The edge (buff_chr_0005_chen_talent_0, abilityEvent 13: a landing that deals damage; 10 s) refreshed by
    the last slash at 158.60 s runs to 169.03 s in the replay with its 0.43 s of placed holds; the log lists it at
    169.07 and 169.40 s and not at 169.87 s. A final that landed would end it at 169.76 s (in range), but a landing
    that refreshes it deals damage and the log records every damage (no zero-value hit in any development log), so
    it didn't land; and the weapon's crit layers (wpn_sword_0022) stay at 22 across the stretch, as they would. A
    hold of 0.37–0.84 s between 158.60 and 169.40 s fits: the placement's unit at 153.30 s may go anywhere in
    151.05–166.84 s, and the edge isn't one of its clocks (a layered buff: "not a clock: the kit buff has maxStacks").
    **Not changed:** the away rule's edge (a hit 0.74 s into the stretch landing would contradict d774's unlogged
    strikes 0.23 and 0.27 s in and the totals' rule). **Still possible:** a layered buff whose every layer the replay
    refreshes at pinned landings as a hold clock (its last layer's start to the log's run end), which would place
    a9d7's unit after 158.60 s; it needs the replay's refreshes to be complete, which a missed refresh breaks.
  - **Rossi's bleed ticks and combo_3's over-hold: not reached past the views.** The bleed's unlanded logged ticks
    (489c 44.66, 45.66, 52.18, 72.81, 102.55 s; d572 64.16, 128.21 s: "a landing whose order the kit doesn't give")
    and combo_2 / combo_3's 0.15–0.2 s over-hold (3f78 5.77–8.43 s: the replay's stops are as listed, combo_3 on its
    perfect path as logged) are the hold placement's and the clock's (holds.ts, timeline/), not a kit value: for
    that code's owner.
  - **Cast tails (item 5): no kit cause among the largest.** `zmdlogs totals --all --kinds`: Typhoeus's floating
    attack bursts (9c6e, two targets; fc63), Laevatain's finisher hit_2 (6339, a stage log), Si's combo final (7b54, a
    stage log; c83c), Zhuang Fangyi's Empyrean strikes (d774: the team's hits thin out); basic attacks 1.33% over 32
    fights in small pieces.
- **Moments of change:** hits with a boundary effect are off at 42.8% against 24.2% (hold-outs 29.9 / 9.0%) in every
  skill kind, yet a boundary kit buff taken the other way fits only 1.8%: a marker of a state change, not its own cause.
- **Drift with time:** off rate 12.5% in the first 10 s, 38% at 120–200 s; per fight higher in the second half in 34 of
  57 (p = 0.18; hold-outs 8 of 11): against the placed holds' running total in long fights next.
- **Fight-wide factors below the screen (checked 2026-11-24): not builds.** `fit-build` fits Liino's clean hits as
  exported in both (7910 14 of 19, af7b 20 of 21), so the screen is right not to flag them: 7910's ×1.143 is on the
  hits where Tangtang's weapon Arts DMG Taken is listed with other values (the open 7910 Tangtang ×1.10, `zmdlogs
  differences 7910 --what wpn_pistol_0011`: 311 hits, median 1.000, upper quartile 1.099); af7b's ×1.161 is her
  ultimate at 59.9–60.6 s, where the log lists Eternal Xiranite's team DMG (+0.16, 19 hits fit with it) and the
  Amp's start (above, Liino's windows).

## Corrosion's growth: 2 frames late? (round 101, 2026-12-23)

**Shows:** where nothing holds a Corrosion between its application and a hit (no stop; hidden holds left out), the
log's next step comes some 40–50 ms after the full second, not on it: 78 moments near a step's edge, of 20 Corrosions
in 14 fights, 20 on the wrong side of it as the engine steps, 11 with every step 2 frames later (1 frame 17, 3 frames
15; `node scripts/probes/corrosion/step-edge.ts`).
**For a delay:** steps 1–3 go 17 → 10 wrong of 64 moments (19 Corrosions); steps 4–7 3 → 1 of 14, only 5 Corrosions,
and none at 8 or later, so a steady offset isn't shown past step 3. Arcane's battle skill (8 Corrosions) 11 → 5 of 46;
Ardelia's combo, forced (11), 8 → 5 of 31.
**Against it:** the whole log check. On top of the rule for two stops, 73 plain hits fewer over all but the hold-outs,
the several-targets fights among them (14 fights up, 23 down; development 84.7 → 84.6%), hold-outs 74.8 → 74.7%.
Combustion's first tick, the same kind of timer, comes 997–1021 ms after its application in 4 of the 6 cases nothing
holds (438 and 927 ms in the others).
**Not taken.** Still possible: a real delay of the buff's first tick; or the frames we put the applying hit and the reader
on (nearly all the readers sit on their own ms, so they can't say). **Not looked at:** the end of an Electrification.

**The log's Corrosions look younger than ours, beside that:** without the hidden holds, of 84 Corrosions held only by
stops that began after they were made the log's is younger than the replay's in 63, by 7 frames in the median of those,
and older in 8; of the 9 no stop held, 8 fit at 0 (the review of round 101 counted 61 of 82, the same 7). Either
something holds or delays them that isn't modelled, or the hidden holds are exactly that. The 2 frames are at most a
part of it. No more was done on it in that round.

**The ramp bounds' tolerance** (packages/logs rampsteps.ts RAMP_TOL_MS, 70 ms), a question of the log check's own: does
it place hidden holds wrongly near a step's edge? Seen on 7910, whose 141 lost hits (assumption `buff-in-stop`) come
back with a tolerance of 0. That fight can't be the evidence: the question arose from it. Tried on 7910, 6a02 and 9847
alone, not over the other logs.

## The enemy's clock: a combo holds every clock more than its stop list says (2026-11-26)

**Shows:** db87's Combustion ticks in its Stagger (47.39, 49.26, 50.67, 52.17, 53.74 s) run 0.59 s late over 6.4 s
where the placement allows no hold (no dodge while the enemy is Staggered), and its Corrosion (read from the damage)
acts 0.58 s past the replay's end. Each of those tick pairs spans exactly one combo's stop.
**Found: across a combo's stop every clock the logs show runs late**, by about a fifth to a half of what the stop
list says the combo holds; across an ultimate's stop, on time (scripts/probes/combo-hold/):
- the enemy's tick chains (Combustion, Rossi's bleed): inside the log's Stagger, chains with no combo stop 0.02 s
  over 30 pairs, with one 3.43 s over 87 pairs (15.36 s held by the combos: 0.17–0.20 ×, about 50–70 ms a combo);
  outside the Stagger, chains with no pair of a dodge's size, the same (0.24 ×; no stop: −11 ms a pair);
- an operator's own cast across a teammate's combo (its first and last landings, both outside every stop): +263 ms
  median over 112 casts (combo-held median 395 ms; 0.33 ×), +9 ms over 4,629 casts with no stop, −13 ms across an
  ultimate's; Arcane's 9-frame combo (her reset at frame 9) +200 ms too;
- Arts Bursts: the world delay past the burst delay 181 ms median over 45 bursts with combos between (0.40 ×), 14 ms
  over 106 with no stop;
- buff runs (exact single runs): excess = 0.45 × combo-held + 0.04 × ultimate-held + 0.008 × duration (532 runs;
  dodges correlate with combos there, so the upper end).
**Ruled out:**
- **Arcane's Imprisonment slowing the enemy's clock** (SealAction's 0.3 → 0.2 → 1 curve, in-game test 37's Arcane
  part): over its duration (6.6 s, about 2.8 s lost) the ticks after a seal ask none (20 pairs with ≥ 0.3 s of that
  loss: residual − loss median −623 ms); over 1 s (0.42 s lost) the tick right after a seal is on time in 207f
  31.91 s, 489c 46.54 and 74.05 s, a7a7 51.88 s, f978 22.37 s, and the seal windows' lateness (54–385 ms) is the
  combos' at those casts (scripts/probes/combo-hold/seal-ticks.ts). Test 37's Arcane part is decided from the logs:
  no.
- **A Stagger or the enemy's own actions** holding the enemy's statuses: Staggered chains with no combo run on their
  period (above).
- **A longer ComboSkill curve** (the named curve is a guess: skillData.ts NAMED_CURVES): 0.01 for its whole duration
  measured verified plain 78.0 → 73.0%, development 69.0 → 68.0%, hold-out 79.0 → 76.7%; 0.01 to 70% then a ramp,
  verified 75.6%, development 68.6%, hold-out 77.8% (docs/tried/2026-11-26-combo-curve-flat.diff). The Corrosion
  ramps, buff ends and landings the verified logs pin fit the guessed curve: whatever holds the clocks above isn't
  the curve every timer follows.
- **A burst's delay from its infliction as a bound for the hold placement** (9a80 35.05 s): the placed holds don't
  hold bursts (012a 31.91, 458b 174.11, 489c 75.17, 7910 29.85 s: on time with 0.10–0.42 s placed between), and the
  bursts' lateness goes with the combos between (above), not with the holds; 9a80's 0.44 s has Gilberta's combo at
  30.00 s inside it. Not built.
**Registered, not the default:** engine assumption `stagger-holds` (`none` the default; `combos`: inside the replay's
Stagger the holds may rise within a combo's stop, up to half its own hold; `combos-full`: its whole hold; holds.ts
comboHoldSpans, placeHolds `slow`). Measured: `combos` development plain 69.0 → 69.2%, hold-out 79.0 → 79.2% (3 better,
2 worse), earlier pending 64.7%, verified 78.0 → 77.5% (0eef 45 → 41: a hold moved into its replay's Stagger window
puts a Corrosion step off at 7.57 s, the log having no Stagger there); `combos-full` development 69.3%, the rest the
same. db87 −6.0 → −5.9% only. Not the default with a verified log worse.
**Still possible:** the time scale's change at a combo's start or end taking effect a few frames late on the clocks
(about 2 frames a combo for the enemy's ticks, 6 for the operators' landings: no single curve does both); the
combo's camera or cut-in holding the teammates' actions apart from the world's clock; the caster's layer-1
TimeDilationAction (dropped by the compiler) on its targets (Arcane's has the enemy among them: 0.25 s, about
0.17 s lost; most combos have none, and their stops show the same excess).
**2026-11-26 (away and presses): a fixed delay at each stop's edge doesn't explain both.** One constant per combo
fits as well as a share of its hold, on both sides (scripts/probes/combo-hold/edge-casts.ts, edge-ticks.ts): the
operators' casts across combos only (76 within 0.4 s) 140 ms a combo, rms 149 ms, against 0.333 × held, rms 147 ms
(none: 223 ms), the residual not rising with the one combo's hold (169, 196, 84, 263 ms at about 300, 400, 500,
600 ms held); the enemy's tick chains 57 ms a combo (rms 117) against 0.190 × held (rms 112; none 153), Arcane's
9-frame combo (177, 12, 105 ms) as late as Si's 24-frame one (164). So the logs can't tell a per-edge delay from a
share, but one delay on the world's clock is ruled out: it would hold the enemy's ticks and the operators' landings
alike, and they differ by ×2.5 (about 1.7 frames a combo against 4.2; `zmdlogs clocks --all`, round 13, gives the
shares as Σ residual ÷ Σ held: 0.23 tick chains, 0.40 casts, 0.33 bursts). **Still possible:** two delays, the
operators' own clock resuming later than the world's at a combo's end (their animation's cut-in); not built
(`stagger-holds` stays off). **Next check:** whether the operators' excess sits at the combo's end (their first
landing after it late, their last before it on time) against its start, from casts.ts --rows split by where the
stop falls in the cast.
**2026-11-26 (combo hold and replay): neither at its end nor before its start; inside its first half**
(scripts/probes/combo-hold/edges.ts, 301 isolated combo stops, within one placed cast against its first landing):
the landings 0–200 ms before a stop's listed start are on time (39, residual 9–22 ms median), so the hold doesn't
begin early; the teammates' landings come at full density from the listed end on (no frozen frames after it), and
those 0–100 ms after it are already 186 ms late (39), 200–400 ms after 240 ms (51): so it doesn't resume late either;
inside the stop the landings at 0.5–0.6 of it are already 294 ms late (the plateau of the guessed curve is 0.4 of it),
at 0.7–1.0 about 200 ms. Arcane's 9-frame combo the same (176 ms after its end). So the operators' clock is held
about 4–6 frames more than the guessed curve within the stop's first half (a longer or deeper plateau for them),
while the enemy's ticks and the buffs follow the guess (the flat curve measured worse). The teammates' landing
density thins out 5 frames before the listed start (7 for Arcane's combos), but combos open on events (a finisher,
a status), so that dip is the windows' selection, not a hold: the on-time landings there say so. **Built and
measured, not the default:** engine assumption `combo-operator-hold` (timeline/clock.ts slowDown: a combo's
slow-down holds each operator it holds N frames more, their bursts included, the world's clock as its scales):
`3f` verified plain 78.0 → 77.4%, earlier pending 67.3 → 66.4%; `4f` 77.1%, 66.4% (9a80 +4, 9c0b +3, c6d8 +13 plain,
4bfc −92, 3aa6 −33); `6f` 76.4%, 66.3%; development and hold-out within 0.1. A uniform extra hold on every operator
at every combo isn't it. **Also a reading now:** the curve itself (`combo-curve`: `guess`, `flat`, `middle`, round
13's backlog point 4), so a curve for the operators alone could be tried next. **Still possible:** the operators'
own animation pause in a combo's cut-in that only some combos have (4bfc's and 3aa6's Xaihi and Zhuang Fangyi got
worse with it), the caster's layer-1 dilation on its targets.
**2026-11-26 (0c14 and the operator curve): a curve for the operators alone measured worse too.** Engine assumption
`combo-operator-hold`'s curve readings (timeline/clock.ts comboOperatorCurve: the operators a combo holds lose the
frames of their own curve, the world keeps combo-curve's guess, 0.01 to 40% then a ramp to 1 at 93%): `plateau-0.5`
(0.01 to 50%, about 1.2 frames more on a 24-frame combo) verified plain 78.0 → 77.9% (4e5e −1), earlier pending 68.0 →
67.9% (3aa6 −13, 4bfc −3, 9a80 +4, c6d8 +4), development and hold-out plain unchanged; `plateau-0.6` (about 2.4
frames) verified 77.7%; `plateau-0.7` (about 4) 77.6%, development 68.9%; `flat` (the operators at 0.01 for the whole
stop) verified 76.0%, earlier 67.6%, hold-out 80.8 → 80.6%. Arcane's team's 9a80 gains (`plateau-0.5`), 3aa6 (Zhuang
Fangyi, Xaihi) loses more. The engine shifts what comes after a slow-down's start by the frames it takes (clock.ts
slowDown), so a curve and a constant differ only in how the total scales with the combo's length: with the uniform
`3f`/`4f`/`6f` and the share-like curves all worse on the verified logs, **ruled out:** one extra hold of the
operators' clocks at every combo, constant or in proportion. Not pursued further (the brief's stop rule). **Still
possible:** a per-combo cause (the cut-in some combos have, the caster's layer-1 dilation), which a per-operator split
of the `plateau-0.5` hits (that measure's variant-2/hits.txt: 9a80's moved hits are Si's, Arcane's and Rossi's, 3aa6's mostly Zhuang
Fangyi's) would start from.
**2026-11-28 (combo hold per episode): remeasured on today's code (development plain 84.2%), the excess is still there,
and it is a constant per episode, not a share** (docs/journal/2026-11-28-05-a-combo-s-excess-hold-per-episode-not-a-share-the-still.md).
`zmdlogs clocks --all --clock tick,cast,burst --breaks --by operator`: combos only, Σ residual ÷ Σ held 0.23 for the
enemy's tick chains (0.22 in the log's Stagger, 0.24 outside), 0.40 for casts (109 rows, median 240 ms, held 395 ms),
0.30 for bursts; an ultimate 0.00 (casts) and −0.03 (bursts); no stop 9 ms (casts). One constant per combo fits a
little better than a share for every clock (scratch fit over the rows, |r| < 0.6 s: ticks 80 ms a combo rms 214 against
0.161 × held rms 221; casts 164 ms rms 156 against 0.362 rms 164; bursts 122 ms rms 185 against 0.262 rms 194), and the
casts say constant (scripts/probes/combo-hold/episodes.ts): across one combo the residual is 212, 212, 218, 285 ms at
291, 395, 549, 615 ms held; across two pressed together (one episode, 10 casts) 363 ms median at 870 ms held, Zhuang
Fangyi's battle skills across Liino's and Xaihi's 265, −187, 363, 79 ms. The still-possible list, decided:
- **Ruled out: the caster's layer-1 TimeDilationAction on its targets** (`gamedata dilations combo`, `gamedata tree`):
  6 of the 38 combo skills with a dilation have one, and 5 of them hold only the caster (Endministrator, targetSource 4) or her own spawned
  objects (Liino, Yvonne, Tangtang, spawnedObjectType 512); only Arcane's names her target (targetSource 1, 0.25 s, about
  4 frames held), and only "onlyExecuteWhenSourceIsGuard", a flag the data otherwise puts on camera actions (Si's combo's
  AddDynamicCcsAction). The combos without one show the same excess; across Arcane's combos alone the enemy's statuses
  run late as across others' (489c 55.72 s bleed +0.18 s in the Stagger, 4a64 27.30 s +0.01, c83c 44.67 s Combustion
  +0.10 s; her high tick share, 0.68, is Typhoeus's Barrage Arrays, not her targets).
- **Ruled out: the combo's camera or cut-in holding the teammates apart from the world's clock**: the controlled
  operator's casts run late too (episodes.ts: 28 casts, 162 ms an episode, against 41 teammates' casts, 211 ms; the
  controlled one from the log's controlled-only Stagger), and so do the enemy's ticks, which no camera holds.
- **Ruled out (2026-11-26, edges.ts, rerun today): the time scale's change a few frames late at the edges**: landings
  0–200 ms before a stop's start are on time (9–22 ms), those 0–100 ms after its end already 186 ms late.
- **Measured again, not the default** (`measure --variant`, against the plain tree): `combo-curve` `middle` verified
  78.5 → 76.1%, development 84.2 → 83.5%, hold-out 82.5 → 81.5%; `flat` 73.5%, 82.9%, 80.0%; `combo-operator-hold` `4f`
  verified 77.6%, earlier pending 84.6 → 83.4% (4bfc −97, 3aa6 −40); `plateau-0.6` verified 78.2%, earlier 84.4%;
  `stagger-holds` `combos` development 84.4%, verified 78.0% (0eef −4), hold-out unchanged. **Built, not the default:**
  `combo-operator-hold` `4f-episode` / `5f-episode` / `6f-episode` (timeline/clock.ts slowDown: the extra frames only at a
  slow-down that starts while none runs; tests/combo-operator-hold.test.ts): `4f-episode` verified, development and
  hold-out unchanged, earlier pending 83.9% (4bfc −36, 3aa6 −40). The loss is the replay's landings pinned to the log
  while the hold moves Zhuang Fangyi's strike_n stack on her clock past them (3aa6 21.26, 32.90 s: the strike's `if`
  fails, each later strike takes the one before's value); her strike at 21.26 s, after Arclight's combo, lands where
  `none` puts it (−10 ms), and her 3aa6 strikes across Perlica's combo are on time (+12 ms). So in the replay the
  operators' excess changes almost nothing (landings pinned) and breaks what rides on their clocks.
**Still possible:** a hold per episode that only some casts take (Zhuang Fangyi's empowered strikes on time in 3aa6,
late in 4bfc and d774: 135–408 ms); a cause inside the combo's entry that the data doesn't hold (the teammate's
spawn); a per-episode hold of the world's clock too (about 2.5 frames: the enemy's ticks across one combo 100–160 ms
median), which the hidden holds take outside a Stagger. **Next check:** the casts' rows split by whether the cast was
pressed before the combo's slow-down or inside it (3aa6 21.26 s), and for simulated fights `4f-episode` as their own
reading (the replay can't judge it while its landings are pinned).
**2026-11-28 (the overlap clock; docs/journal/2026-11-28-11-the-clock-through-overlapping-combo-slow-downs-layered-buffs.md):
the casters of combos pressed together aren't held by each other's slow-downs.** The log's cast event is stamped on
the world's clock (scripts/probes/combo-hold/overlap-events.ts): over 132 development combos whose first landing comes
across another operator's combo slow-down, its world lag from the start the landing gives unheld is 0.00 s median (99
within 0.1 s), from the start held by them +0.25 s (20 within 0.1 s), by class alike (a slow-down starting inside hers:
45 of 54 within 0.1 s unheld, 8 held; hers starting inside another's: 23 of 38 against 8). Camille's battle-skill
explosion (an operator-clock delayed action) lands where 4e5e logs it, 8.33 and 56.17 s, only unheld. **Built, the
default:** engine assumption `combo-overlap` `own` (timeline/clock.ts slowDown: at a combo slow-down's start, an
operator whose own combo slow-down runs loses no frames to it, its whole length; a cast started inside a running
slow-down was already not held by its rest). The placement's start (logcasts.ts castStart, "a combo isn't held by
another's combo") already read it so. **Ruled out:** her clock held only past her own slow-down's end (R1: 42 of 54
within 0.1 s, Typhoeus's 0eef 6.77, bdf2 11.00, fc63 9.26 s 0.22–0.48 s off: Perlica's, Jsspsi's slow-downs running 10
frames past hers hold her not at all); the lowest scale for her (above). **Relation to the per-episode excess:** the
casters inside an episode take neither the stop nor the excess; the operators outside it are held by the union at the
lowest scale plus the ~180 ms an episode (episodes.ts, rerun: 115 casts, 0.40 of the held time); `4f-episode` adds its
frames only where the stop holds, so under `own` never to an episode's own casters. **Still open:** `own` against `own-stop`
(held by the other's frames past her own slow-down's end): the events favour `own` by 5 of 132, fc63 59.03 s's press
needs her unheld, a7a7's Wulfgard burst (36.43 s) needs him held 0.23 s by Arcane's combo past his own; both hang on an
Arcane combo's placed stop; a7a7 +1 plain under `own-stop`, nothing else moves. A combo pressed
after hers ended but before her landing (3 rows with an event: 1a77 12.51, 8056 175.27 s unheld, f879 55.62 s held;
Laevatain's with Wulfgard's at her frame 32–33: held as before); db87's Corrosion steps after Si's, Camille's and
Laevatain's combos at 22.0–22.3 s now ask 0.15 s more world hold than the hidden holds place (the world's per-episode
excess, which `lowest` covered through the operators' clocks the holds read).

## Fight totals: what moves them (2026-11-23)

**Shows:** the mean |damage error| of the fight totals had stalled (development 8.7%, hold-out 10.2%, earlier pending
8.1%) while per-hit matching improved. Every development and earlier-pending fight (but 7b54, 6339, 8915, c6d8) split by
`zmdlogs totals` into matched scale (predicted − logged of the landings standing for logged hits), replay-only and
log-only landings, as shares of the logged total (scratch/totals-split.ts, scratch/matched-by-event.ts). Most of the
large errors weren't matched scale: they were landings on one side only.

**Found and fixed** (shares of the fight's logged total):
1. **The enemy away (Si's phases).** Gaps between consecutive logged hits fall apart at 6 s (18 of 4–6 s, 1 of 6–7 s,
   30 of 7–46 s), every long one against a boss with phases: 19 in the 8 fights against Si (eny_0134_jsspsi: one of
   about 20–24 s, then 13–14 s, the team pressing and nothing logged), 7 against eny_0125_fdcentur, 3 against
   eny_0128_babyents_hdg031, 2 against tower015. The replay kept landing there (Zhuang Fangyi's Empyrean strikes and
   finale, Liino's finale, Si's Inksoul bursts, Combustion and bleed ticks): d774 25.9%, 4a64 11.1%, 3f78 9.7%, 0c14
   8.4%, 3aa6 5.6%, a9d7 4.8%, e989 2.6%, 9c6e 2.4%. Engine assumption `enemy-away` (`away`; `counted` the old totals),
   read only by fightTotals. d774 +27.2 → +3.7%, 4a64 +11.4 → +1.4%, e989 +3.3 → +0.7%, 3aa6 +3.0 → −2.1%; worse where
   the landings hid an under-prediction: 3f78 −5.0 → −8.0%, a9d7 −13.9 → −18.5%, 9c6e −10.2 → −12.6%.
2. **The Endministrator's crystal shatters placed as ultimates.** buff_common_originum_frozen is both her ultimate's
   third hit and her crystals' trigger hit; the placement chose the ultimate whenever no ultimate was near, so every
   shatter at a teammate's Lift made an ultimate the log doesn't have (0c14: 7, each at Rossi's Lift's very ms, 19.5% of
   the fight; 7e19: 2, 12.5%). Triggers on physical statuses are now placed from the logged status hits (logcasts.ts
   `statusHits`, a trigger's `firedAt`). 0c14 +26.1 → −3.4%, 7e19 +10.4 → +2.0%.
3. **The male Endministrator read with the female's kit.** d4fb's hits are keyed chr_0002_endminm_* for every skill
   (the import reads the roster's virtual ID as the female's): none had a landing (log-only 36.1%, her ultimates
   replay-only 20.0%). logs.ts `withEndminVariant` reads such a log as the male's kit. Her basic attacks were then
   ×0.804 high: basic level 9, not the assumed 12 (the roster gives no skill levels; a `buildOverrides` may now set
   skill levels). d4fb −8.5 → +10.2% (plain 198 → 368, per-hit 7.4 → 4.9%): a compensating error gone.
4. **Hard 27's Electrification.** 207f, 2fd9 and 99fb list buff_common_pulse_pulse_conduct_triggered_do (Arts DMG Taken
   +0.24) with no giver from ~20 s, renewed about every 20 s; no team member is Electric, and it is the only giver-less
   status in the development logs. The stage's: read from the log (enginecheck.ts `stageStatus`). Rossi's fire hits
   ×1.18 → plain (207f mismatch 79 → 16). 207f −15.0 → −1.2%, 2fd9 −19.1 → −13.1%, 99fb −7.4 → −2.5%.
5. Smaller: a kill leaves no HP for replay-only landings at the killing blow's frame (abfd 3.9 → 3.7%); Si's bursts
   (Fixed DMG, no reading) are now their logged hits' parts in `zmdlogs totals`, not a replay-only landing beside a
   log-only hit (no total moves).

**Ruled out:** that the long gaps are the team idling (presses inside them: d774 30.6–54.6 s Liino's ultimate and battle
skills, Arcane's combo; a9d7 158.6–166.2 s cuts Chen's ultimate before its final hit); a Hard 27 team buff (the
Electrification has no giver in three logs from two players).

**Round 2 (2026-11-24): found and fixed.** The view first: `efsim zmdlogs totals --all` (every development fight's
shares, largest |error| first) and measure's "Totals by where the error lives" (each group's means, the hold-outs'
only view). The hold-outs are one-sided: 12 of 13 have replay-only + log-only over |matched| (replay-only 7.3%, log-only
6.2%, |matched| 2.5%), the development logs 24 of 32 (6.4%, 3.9%, 5.3%).
6. **Build offsets: one factor per operator for the whole fight.** a9d7's "fight-wide factor" was every operator's food
   (Jakub's Legacy, ATK +27%; no log against eny_0134_jsspsi lists food, the other seven have theirs by hand): hits
   ×1.15–1.24 from the first second, different per operator by their ATK%; `zmdlogs fit-build` fits Estella 9 of 10
   clean, Pogranichnik 18 of 20 (fixture `buildOverrides`). A screen over every development log (scratch/op-medians.py
   over `zmdlogs hits --all --json`: per log and operator the median logged ÷ predicted of non-crit hits, and how many
   sit within 1% of it) found six more, each confirmed by fit-build: d9e5 every operator's Ginseng Meat Stew (Liino 24 of
   24, Gilberta 8 of 8), 012a Akekuri attribute nodes 0 (14 of 14 clean), 92b4 Liino weapon level 80 (9 of 9), c3c7
   Xaihi nodes 0 and weapon level 1 (29 of 29), ad7f Alesh nodes 0 and weapon 80 (4 of 5), d4fb Lifeng weapon 82 (4 of
   5). a9d7 −18.5 → −5.0%, d9e5 −11.5 → +0.2%; plain +95, +86, +37, +9, +48, +16, +97.
7. **A kill from a capped last hit** (4360). The data's HP is the stage's ÷5.5 (tower016), ÷7.6 (tower015), ÷2 (Si's
   phases): only the Rodin fights were read as kills. Now a capped last logged hit makes the fight a kill (the log's
   total its HP), and the killing frame is the replay's landing of a killing hit when sooner (4360's twelve returning
   lances land in one frame at 119.20 s; the log has eight up to 119.235 s): 4360 +6.9 → +0.5%. A Fixed DMG landing
   standing for a logged hit still counts there (0eef −4.4 → −20.3% otherwise). Compensating errors exposed: 2fd9
   −13.1 → −15.6% (Mi Fu's mangle splitter and a shatter at the killing Crush's frame, the replay's only), dbae −2.3 →
   −2.6%.
8. **An ultimate's fewer landings by time** (3f78). An ultimate isn't cut: when its landings of a key are fewer than
   its slots they take the slots their world time from the first landing fits best (logcasts.ts `realignUltimates`,
   when better than the turn order by 150 ms in all; not for a random landed count, Ardelia's sheep): Rossi's two
   slashes into the slashes' slots (frames 122 and 131, from 111 and 122). 3f78 −8.0 → −3.4%, 7910 −5.9 → −5.8%.
9. **Typhoeus's 4th shot as her 5th** (fc63, 9090, 1d91, 00ae, af7b, bdf2, 9c6e): an off-field-only hit isn't a
   candidate while the log shows its operator controlled, and a cast with a delayed landing logged already isn't joined
   by an earlier frame's landing ("Typhoeus, Arcane, Liino, Perlica" below, with what it exposed: the 5th shot's burst's
   Hovering ATK). fc63 +7.2 → +6.8%.

**Ruled out (round 2):** a9d7's factor as the enemy's (the other seven fights against the same boss and stage,
dung02_bossrush04_03, have no such factor; the factor differs per operator, as an ATK% food does); Si's combo final in
e82d as a placement (one hit, ×1.30 the primary, the log's listing reading it exactly: a listing difference, Yinglung's
Edge and Jade Vessel against the log's damageTaken entries); an ATK snapshot for Typhoeus's bursts (BuffData
takeAtkSnapshot false).

**Still possible / left (largest first; `zmdlogs totals --all`):**
- **The stage logs** (8915 and c6d8 fixed 2026-11-26: their round factors are the fixtures' stageFactors, 8915 +62.3 →
  +6.8%, c6d8 +43.9 → +0.5%; 7b54 +49%, 6339 +38% left): the stages' shields and phase factors (×0.1–0.7 on
  every hit; "Arcane's mismatches", "Hard 33's Woodcraft Slugs"), not the totals' to fix.
- **2fd9 −15.6%** (fixed by round 4, item 14: Rossi's perfect combo's Lift and Vulnerable stack on Snowshine's
  counter-bash infliction; both Crushes plain at 4 stacks, "The damage factors" above)**:** Mi Fu's Crush ×1.90 low at 2 Vulnerable stacks (22.3, 47.9 s), while her killing Crush at 3 stacks
  is ×1.02 uncapped: the stack count the replay consumes (4.5 against 7.5 would be ×1.67), or her weapon's and set's
  DMG lines the log doesn't list; not checked further.
- **9c6e −12.6%:** two targets (Typhoeus log-only −31%, replay-only +17%): a multi-target import.
- **d4fb +9.6%:** Chen's ultimate matched +6.0% (28 hits); her hits ×1.11 the replay's elsewhere, 0 clean hits to fit.
  Chen's readings mismatch in most logs (35% overall): a Chen kit question first.
- **e82d −8.9%:** one hit, Si's combo final (above; 2026-11-26: Arcane's doubles Susceptibility gone by the hit, round 5
  below; round 6: the only second touch inside her seal in any log, not decided). **1cd1 −7.2%** (Typhoeus matched −7.0%), **7910 −5.8%** (Tangtang
  matched −7.5%, replay-only +6.2%), **db87 −4.5%** (Laevatain −9.0 / +4.9): not looked into.
- **Over:** c83c +7.9% (Si's combo final at 56.73 s replay-only, 384k: the log has no final there), fc63 +6.8% (her
  95.1 and 96.5 s shots plain in the log, power shots with bursts in the replay: the replay's Hunting Arrows after her
  hovering ultimate, **fixed round 3**, item 12; 88.35 s a burst the replay doesn't land).
- **Si's Artful Intent burst paths** as replay-only / log-only twins (c779 60.4 s burst_mark against the log's
  inkmove_2, 4e36 35.9 against inkmark_projhit 36.8 s: **fixed round 3**, item 11; 9a80 36.0 s a combo final 1.1 s off,
  open: below).
- The hold-outs: 9.1 → 9.1% (2 better, 1 mixed); their error is one-sided landings (above), which no round-2 fix but
  the kill and the placement touched.

**Round 3 (2026-11-23, the one-sided landings by kind).** The view first: onesided.ts classifies every replay-only
landing and log-only hit of a fight's totals by where it sits (a twin: an opposite-side landing of its operator within
1.5 s, values within ×1.5 "like" or ×3 "other"; `unread`; `twin uncounted (<why>)`: a landing the totals left out;
then a replay-only landing's cast: `no cast`, `cast unlogged`, `cast tail` / `head` / `gap` against its cast's logged
landings; a log-only hit's: the replay's reason for no landing, for a status whether it was dealt within 5 s, by
another operator, or not at all), its nature (kit hit, trigger hit, Fixed DMG, burst, reaction, tick, physical), its
skill kind and flags (`stop`, `cut`, `next cast`, `end`, `away`). `efsim zmdlogs totals <fx> --kinds` lists a fight's,
`zmdlogs totals --all --kinds` ranks them per group and by operator and key; measure's summary gives each group's
means by kind, the hold-outs' only view (no log, operator or key). Before the fixes (development, earlier pending and
verified but the stage logs and 9c6e, 54 fights: mean gross one-sided 4.70% of a fight): twin like 1.10%, a landing
the replay didn't land 0.89%, cast tail 0.84%, no cast 0.70%; by operator and key: Zhuang Fangyi's Sunderblade strikes
log-only (3aa6 −6.5%, d774 −4.6%, 4d60 −3.8%, 4bfc −1.4%), Si's Artful Intent bursts as twins (c779, 4e36), Typhoeus's
bursts (fc63, 1d91), Rossi's Seething Blood extras without a cast (7 fights). The hold-outs' means: cast tail · kit
hit 2.2%, twin like 2.3%, no cast 2.3% (no cast · Fixed DMG 1.0%: Si's bursts), fight end 2.8%.

**Found and fixed (round 3):**
10. **Zhuang Fangyi's Sunderblade variants unpinned.** strike_N / final_N are slotted by the variant with the most
    landings (strike_9's frames 22, 28 … and final_9 73); another variant's hits were alternatives only where they fell
    on a slot's frame, which an 8-blade cast's (23, 29 …, final 70) never do, so none was pinned and the logged strikes
    took the replay's landings nearest in time: 3aa6 at 83.7–87.5 s matched a strike to final_8 (82,869 for 13,193) and
    left the logged final (124,304) log-only. Now a variant's n-th landing of the key is the slot's n-th turn at its
    own frame (logcasts.ts `Slot.at`, castassembly.ts replayedCasts): the final lands on the logged final, exactly.
    3aa6 −2.1 → −1.6% (plain 380 → 394), 4bfc and d774 closer per hit, 4d60, c6d8.
11. **A trigger's alternative paths as twins.** Si's Artful Intent burst is one landing by one of two hits actions
    (through the Inksoul, inkmove_2; as the mark, inkmark_projhit), the same damage (the record) either way; a log of
    one path didn't take the replay's landing of the other (c779 60.37 s: the log's through an Inksoul the replay
    lacked: its Final Stroke there is FORCED), and the replay's record can end 0.9 s from the game's (4e36). Now a
    trigger's hits actions under complementary conditions share their events (landingpairs.ts `alternativeEvents`: Si's
    burst, Typhoeus's arrow rain sub1 / sub2, Last Rite's phantom), and a recorded burst looks 60 frames either way.
    The hold-outs 9.1 → 8.2% (1 better, 1 mixed; their "no cast · Fixed DMG" 1.0% gone).
12. **Typhoeus's Barrage Array tick as a combo** (fc63). Her combo's field ticks 18 times every 1/3 s while the enemy
    stands in it; across her own ultimate's stop (90.6–92.7 s: not taken out of its own cast's elapsed time) the 18th
    tick at 94.26 s fell out of its cast's reach and was placed as a combo of its own, which the replay cast as the
    hovering combo: its conversion gave three Hunting Arrows, so her 95.1 and 96.5 s shots (plain in the log, 14,064 and
    8,876) were power shots with bursts. Now a detached series takes its next slot when its landing comes within the
    slots' gap of the last one's (logcasts.ts `paced`). fc63 +6.8 → +3.3%; no other log moved.

**Ruled out (round 3):** the hold-outs' log-only physical hits as landings the totals left out (after the kill, away:
no `twin uncounted` among them); for Typhoeus's 5th shot's burst (bdf2, 9090), an ATK or attacker-side snapshot at the
arrow: bdf2's combo tick at the burst's ms (+706 ms) lists Hovering ATK too, while the hover's end varies from before
+524 ms (9090 67.67 s, a combo tick without it) to after +706 ms (bdf2), every one past frame 15 (500 ms): the hover's
end comes on her own clock, later than the data's frame 15 by a varying 0.03–0.2 s (hit-stop on a final strike?
Yes: her 5th arrow's hit-stop, fixed in round 33, the arrow logged anywhere inside it).

**Still possible / left (round 3; `zmdlogs totals --all --kinds`):**
- **Cast tails** (development 1.9%, hold-outs 2.3%): many small basic-attack tails (Si's attack 4, Mi Fu's hit_2, Rossi's
  attack 4, Laevatain's ult_attack2: a dodge or a swap the log doesn't show, or a miss) and a few big ones (c83c Si's
  combo final +5.0%, d774 Zhuang Fangyi's Empyrean strikes +4.4%, 7910 Tangtang's rogue wave +2.5%, fc63 Typhoeus's
  first shots' bursts 40.4 and 84.5 s). Within a cast, a logged hit placed in the wrong slot leaves the other slot's
  landing replay-only (scratch/misslot.ts: mean 0.18%, 9a80 6.6% Si's combo final against a slash, 7910 1.1%, a9d7
  0.7%, a27b Mi Fu's attack 3 hit_2 against hit): slots by value as well as time, not built.
- **Zhuang Fangyi's Sunderblade count** (4d60 −10.8% log-only): the replay's casts make 6 and 8 Sunderblades where the
  log shows 8 and 9 (77.8 and 83.8 s), so the logged finals have no slot: her Sunderblade gains (a kit question).
- **The hold-outs' log-only physical status hits** (2.45%, "no landing: a status the replay didn't deal near the logged
  hit"): 2.08% of it none within 5 s (measure's split: no such status by anyone near, so a physical status the replay
  never makes: a Lift, Knock Down, Crush, Breach or Shatter from an infliction or a Vulnerable count it lacks, not a
  timing), 0.45% by another operator (in development 04d4's Ember shatters, which the replay deals as Catcher's,
  1.6%).
- **Rossi's Seething Blood extras** (no cast, 7 fights, 207f 1.9%, 4a64 2.0%): one per crit stab in the replay, fewer in
  the log (207f 41.0–41.5 s): the crits the replay infers for her ultimate (`values`) or the extra's own condition.

**Next check (round 3):** slots by value within a cast (9a80, 7910, a27b), Zhuang Fangyi's Sunderblade gains (4d60),
the hold-outs' physical misses by the new split, an offsets screen as a command and a test (friction 2026-11-24 point
1), Mi Fu's Crush stacks (2fd9).

**Round 4 (2026-11-24, physical statuses, Rossi's extras).** Every development log's log-only physical status hit
(scripts/probes/physical/physmiss.ts: the logged hits at its ms, the replay's status landings within 1.5 s and the enemy there) and every
logged Shatter with whom the log credits (scripts/probes/physical/shatters.ts; 42 Shatters in 6 logs). The development logs' share was
small (none within 5 s 0.08%, by another operator 0.03%): 04d4's Ember Shatters (3.7%), Rossi's Lifts, three
Estella / Chen Qianyu pairs.

**Found and fixed (round 4):**
13. **A Shatter at a later Vulnerable stack is the Vulnerable's.** The log credits Ember with the Shatter at Catcher's
    Knock Down (04d4 52.78, 143.12, 300.02 s: her value, 25,993, about ×6 Catcher's); the BuffData agrees:
    `buff_physical_no_guard` is one instance whose on-stack event creates `buff_physical_handle_cryst_break` from the
    buff's own source, before the Knock Down's own handler. status.ts: the Vulnerable keeps who started it (`by`), a
    stack joining it (a Lift's, a Knock Down's or a direct one) shatters as theirs; a first stack, Crush, Breach as
    the applier's. Checked against the other 39 logged Shatters: none changes (scripts/probes/physical/shatter-credit.ts).
14. **Snowshine's counter bash.** Her battle skill ends at frame 106 unless she is attacked in frames 0–51 (a kit
    trigger's jump to 107, its bash at 125); the replay sees no enemy attack, so six of 04d4's 14 logged bashes were
    dropped by the end (those not kept by a later cast of hers), with the Cryo they inflict, the Solidification they
    cause and four Ember Shatters ("none within 5 s"), and in 2fd9 the infliction Rossi's perfect hit consumes for
    its Lift (14.56 s). drivers.ts `eventJumps`: an end that would drop a pinned landing wasn't reached; the trigger's
    jump past it was taken, at the frame that puts the landing at its kit frame. 04d4 plain 180 → 185 (−1.8 → +2.4%:
    the Shatters were hiding Catcher's ×0.47 build offset, "Catcher's weapon (04d4)"), 2fd9 −15.6 → −3.6% (plain
    188 → 246).
15. **Rossi's extras on borrowed crits.** A pinned landing whose own logged hit has no crit took the crit of another
    logged hit of its event within a frame (207f 41.03 s: a stab of 13,441 took the 38,980 one's crit, fired a
    Seething Blood extra the log hasn't). landing.ts `loggedCritAt`: a pinned landing takes its own hit's crit or
    none. And valueCrits compared raw values across a Stagger's start (207f 41.24 s: 13,441 after 6,714, ×1.3 Stagger
    and Susceptibility +0.54 listed from 41.03 s): now values over their listed effects (buffreplay.ts
    `listedFactor`; scripts/probes/crits/value-xval.ts: 1110 of 1222 inferred crits right, 0.908, before 1132 of 1260,
    0.898; Rossi 327 of 327). Rossi's replay-only extras in 3f78 1.36 → 0.24% of the fight. Totals worse where they hid
    Rossi's matched under-prediction: 3f78 −3.4 → −4.8% (her matched −6.6% over 140 landings), 207f −1.2 → −2.9%,
    489c −1.2 → −1.9%, 99fb −2.5 → −2.9%; better 4a64 +1.4 → +0.1%, 9a80 +1.3 → 0.0%.

**Scoreboard (round 4, `npm run snapshots:update`):** development mean |damage error| 7.2 → 7.3% (the Rossi logs
above), plain 67.1%; hold-out plain 77.5 → 77.6%, 8.2% (2 better, 1 mixed, none worse), replay-only 5.2 → 4.9%,
log-only 5.3 → 4.9%; earlier pending plain 63.0 → 63.6%, 4.8 → 4.3%, within 5% 18 → 19; all but the hold-outs 5.8 →
5.6%.

**Tried and dropped (round 4):** two operators' landings at one logged ms in their casts' order (Estella's combo
before Chen Qianyu's: a9d7 178.98 s, c4f3 7.05 and 157.01 s, her Solidified-target hit ×2.0, her Shatter, his full
Lift): c4f3 plain +26, 3f78 +15, but 4bfc −14 (batched landings at a stop's end the other way), hold-out 4 worse
(tried: docs/tried/2026-11-24-same-ms-cast-order.diff).

**Ruled out (round 4):** the hold-outs' 2.08% (log-only physical, none within 5 s) as a Shatter credit or Snowshine's
counter: the hold-out mean didn't move with either fix (2.08% before and after), so it isn't the development logs'
mechanisms; Rossi's slash2 extras as an extras count limit (19–28 extras before it with or without one) or the
reaction at its ms (logged in fights with and without the extra).

**Still possible / left (round 4):**
- **The hold-outs' log-only physical status hits** (2.08% of a fight, unchanged): a physical status the replay never
  makes, of a kind the development logs barely have; measure can split them by status kind (Lift, Knock Down,
  Crush, Breach, Shatter) as a next step, the kinds the hold-outs' operators apply.
- **Rossi's slash2 extras** (2026-11-26: the fight's or a life's last hit, not the bleed: "The damage factors"
  above) (4a64 29.15, 71.46 s, 207f 42.85 s replay-only): a crit (slash2 ÷ slash1 ×3.0, as where
  both crit) on an enemy listing her bleed, yet no extra in the log, where the other nine slash2 crits have one; in
  all three the bleed's last logged tick is at or before it (4a64 28.61 s and 71.458 s at the hit's ms, 207f 42.83 s)
  and later ticks follow in the nine: the bleed ending as the slash lands (its listing lags), the replay's bleed
  running on (4a64 a replay-only tick at 29.60 s): Rossi's bleed clock, open above.
- **Zhuang Fangyi's Sunderblades in 4d60** (−10.8% log-only before the round): the replay's count is 2 + 1 + 3 = 6 at
  77.0 s (the 48.9 s cast's two from an L1 Electrification, 53.0 s's one, the Empyrean's free three) where the log has
  8; the counts before (12.6, 43.0, 48.7, 52.8 s: 3, 3, 5, 3) all match, so two blades come from something the kit
  lacks between 53 and 77 s with no battle skill of hers logged: the free path's data (`normal_skill_ult` frames
  0–15, a branch the tree printer cuts) is the next read; the 83.8 s cast is 9 in the log (the cap), 8 in the replay.
- **Same-ms order** (above), and a9d7 275.51 s (Estella's Lift and Chen Qianyu's Shatter with no logged cast: the
  fight's end).
- Rossi's Lifts on infliction consumed by her perfect hit where the replay has no infliction (0c14 165.49 s: Si's
  presses at 160.48 and 164.71 s show no hit, their infliction the replay lacks).

**Next check:** measure's physical misses by status kind for the hold-outs; Zhuang Fangyi's Empyrean free path in the
data; Rossi's bleed end against the listing; slots by value within a cast (9a80, 7910, a27b).

**Round 5 (2026-11-26, the fights outside ±5%).** Before: development 8915 +62.3, 7b54 +49.0, 6339 +40.8 (stage
logs), 9c6e −13.5 (two targets), c83c +7.9, 7910 −6.1, db87 −6.0%; earlier pending c6d8 +43.9 (stage), e82d −8.9%.
The by-operator means the brief named (Perlica, Liino, Camille, Wulfgard, Laevatain, Purrchena) are the operators'
own totals (scripts/accuracy.ts perOperator), mostly the stage logs' (Perlica c6d8 +165%, Wulfgard 8915 +93%,
Laevatain and Camille 7b54 / 6339 +59–90%) and small totals with a few one-sided landings (Liino's beats the log
never shows: 1cd1 +23%, af7b +20%, 1d91 +18%, 0eef +58% on a 9 s fight; Purrchena 99fb −43%).

**Found and fixed (round 5):**
16. **A cast event logged as its button's other variant** (db87 −6.0 → −1.2%): "db87: ×1.3 on Laevatain's hits"
    below. The Link stack Camille's combo gives went to a forced normal_skill the replay made from the log's
    `normal_skill` events in Twilight. logcasts.ts `buttonVariants` (two skills of a kind, one castable only without
    a buff the other needs, neither giving it on its cast: not Purrchena's battle skill and the counter it readies),
    castassembly.ts `variantCastOf`, and the placement times the variant from that event.
17. **A tail cut takes its detached landings** (c83c +7.9 → +1.9%): Si's combo final at 56.73 s (374k, an ability
    entity's detached hit) came a frame after her last logged slash; the cut at lastLogged + 1 ran after that frame's
    hits and left detached ones alone, though the rule's premise (none of the tail is in the log) covers them. Now
    the cut is at the last logged landing's frame and drops the cast's later hits, detached ones too (drivers.ts
    replayCast `endsAt`). Hold-out mean 8.4 → 7.4% (4 better, 1 mixed), the largest move of the round.
18. **A carried Corrosion shred above the new one's cap stays** (7910 −6.1 → 0.0%, plain 340 → 456, mismatch 102 →
    15): every hit 51–62 s ×1.099 (Liino's ×1.143: one resistance step, +11.35 points either way) after Ardelia's
    forced level-1 Corrosion at 49.37 s replaced Arcane's level 4; the data's tick adds and clamps only while the shred
    is below the cap (combat-mechanics §3.5), so the carried 25.5 stood where the engine clamped to 14.2.

**Ruled out (round 5):** db87's ×1.3 as the sword buff's value, Laevatain's P1 ratio or a Stagger (the engine's
Stagger is on the 42–46 s ones and the log's ×1.3 is on top); 7910's ×1.099 as Liino's weapon layers (cap 4, test
25) or the Stagger.

**Still possible / left (round 5):**
- **The stage logs** (8915, 7b54, 6339, c6d8): unchanged; 6339's largest one-sided landings are Si's combo final at
  11.30 s (16.5%, at the start of the 11.3–14.6 s gap with no hit by anyone: the slug's number shield?) and
  Laevatain's finisher hit_2 at 21.60 s (14.3%).
- **e82d's Si combo final (2026-11-26): not the WILL lines, Arcane's doubles Susceptibility ended before it.** Ruled
  out, the five lines: the game counts one of each (both buffs stackingType 1 by priority, as the engine has them). The
  combo slash at 8.93 s lists the same five lines and reads plain with two (46417 exactly), and Si's finals with ×3–×4
  will_dmg and ×2–×3 will_atk listed read plain with one each (79cc 32.22 and 52.35 s, 9c0b 36.79 s, b6aa 39.08 and
  45.05 s, f978 52.03 s; scratch tables from `hits --all --operator Si --event combo_skill_abilityrange --json`). Found:
  Arcane's combo Susceptibility (doubles_susceptibility, logged as buff_common_affixes_vulnerable_* 0.179399 from 8.56 s)
  is listed to the slash at 8.93 s and gone at the final at 9.12 s (`zmdlogs raw --buffs vulnerable`: lane 8561–8925
  ms); the final read as a crit without it is the logged value to 0.01% (11.25 = 8.625 × 1.5 / 1.15). The replay keeps
  it to the fight's end (`zmdlogs clock --kit-buff chr_0032_lizhiyan:doubles_susceptibility`: the latest of 110
  instances, −6.3 s). 6339 shows the same: its doubles listed to Si's last combo slash at 29.38 s, none at her final at
  29.57 s. Ruled out as the cause: Si's and Arcane's combos cast together (207f ×2, 3f78 ×2, 4a64 ×2, 489c 15.21 s do
  that and their finals list it), the time since its start (489c's final 0.59 s after it lists it), a Stagger break at
  the final (none).
  **Round 6 (2026-11-26, every Arcane log: each listed run of it, its world length and what sits at its end,
  scripts/probes/kits/arcane-doubles-runs.ts; second touches, arcane-second-touch.ts; Si's Immobilization,
  arcane-doubles-immobilization.ts).** In WILL every run ends at its seal's tick (6.1–7.6 s of world time) but four: **6339 at 10.35 and 29.38 s
  and 7b54 at 47.48 s are the slug's, not Arcane's**: the team's other debuffs on the enemy end at the same logged
  moment (6339: Jade Vessel, Camille's Susceptibility, Arcane's weapon lines, none listed on; 7b54: Camille's and
  Arcane's six, six others listed on). 6339's two are now read from the log (engine assumption `logged-purges`,
  "Hard 33's Woodcraft Slugs" below: kills); 7b54's partial one isn't (it doesn't qualify). **e82d's is the only one left, and the only
  second touch while her seal lasts in any log** (multi-target included: the first combo's touch 7.02 s, the second's
  8.73 s, 1.1 s of world time apart). Only the Doubles Susceptibility goes (her ultimate's Susceptibility, Jade Vessel
  and her weapon lines are listed on to the end); the first run's listing ends at 8.56 s where the second's begins (one
  value, 0.179399), the second's after the slash at 8.82 s, at the 8.93 s slash's boundary. Ruled out (round 6): Si's
  Immobilization ending it (seals applied 0.1–1.5 s after her battle-skill hit run their full length: db87 11.40 s,
  f978 22.38 s, 79cc 23.14 s, c83c 63.97 s), Si's Initial Stroke (0eef presses it at 8.74 s inside the run; its final
  at 9.33 s lists it), a Stagger node (Rhodagn's 50% node at bar 140; the bar is 225 at the final), an early end of the
  seal by abilityEvent 8 / 1403 / 1601 (that casts abilityentity_end, logged as a combo cast as at 6339's 10.46 s:
  none in e82d after 8.37 s), the Imprisonment's own tick (6.1 s after its start). **Still possible** (the data doesn't
  say which instance a second application keeps: the seal is maxStackCnt 1 with no stackingType, the Susceptibility
  stackingType 2, maxStackCnt 1, the seal's child): the second application refreshing the first instance (the log
  moving its since), which then ends with the first seal, ended by the second touch's InterruptAction (immobilizedTime
  1, after the second seal's SealAction: a control from an earlier cast, finishByAction); 8.82 s is 87 ms after the
  touch, inside the log's batching. Arcane's passive's TagQueryListener (tags 1105446346 / 507365453, named in no
  other file) finishing every seal and clone is the other path. **Next:** a log with a second touch inside an
  Imprisonment, the Susceptibility's end against that touch; until then nothing to implement (one hit in one log).
  **Round 41 (2026-12-04, Si's record agent): still one hit in one log, and the second touch alone is ruled out.** The
  final isn't a recorded burst (round 41's brief read it so): its value is the slash's ×(4.025 + (3 + 1) × 1.15), a
  fallback with its crit unknown, counted at the expected crit (941,872 = 870,315 × 1.082); crit and no Doubles fits
  the logged 1,135,323 to 0.002%. The recorded burst is the 11.11 s Inksoul return, the killing blow, capped at the
  fight's Max HP (its record 401,586, logged 284,977): no error of the record reaches the total. **Ruled out (round
  41):** a second touch inside the seal ending the second Doubles (cb92 125.41 s, `node
  scripts/probes/kits/arcane-second-touch.ts`: the first seal from 122.55 s, the second Doubles listed from 125.30 s to
  the fight's end at 129.54 s); Si's Initial Stroke pulling the Inksoul (frame 8: e82d 8.73 + 0.27 = 9.00 s, inside the
  (8.925, 9.116] s the end must lie in) with or without a second seal (cb92's Initial Stroke at 127.93 s inside that
  second Doubles, kept to 129.54 s; of every hitless Si press inside an Arcane Doubles run, 123 press-run pairs over 36
  logs keep it past the pull, and the six others ending near one end at a natural length (db87 45.00 s, 4f7e 21.21 s),
  in a7a7's INT run or in 4a64's away stretch: scripts/probes/kits/si-press-doubles.ts). **Still possible:** what differs in e82d alone: the first seal only 0.89 s of
  world time old at the second touch (cb92's 1.89 s), the second combo pressed in the ms of Si's combo event (8.37 s),
  the seal_total buffs' 1402 / precheck listeners; none testable on one log. e82d's other loss, apart: Si's ultimate
  placed from 3.53 s (heldStart's earliest start through the stops before it), where Arcane's Doubles listed from
  3.98 s and Xaihi's Amp's start (7.20 s) read about 4.1 s; its 7.28 and 7.37 s slashes −9.3k together. Not changed
  (the placement's in-turn rule against the timeline's own-stop rule: the dbae try in
  docs/tried/2026-12-04-ultimate-event-press-over-hit.diff). **Every Si recorded burst (round 41, `zmdlogs record`
  over the 36 development logs with her, 88 bursts):** the record rule holds: the log's own record (rate × the
  window's logged hits) fits the logged burst within 0.2% for 76, and every other one is off in the log's own window
  (458b 85.57 s −6.1% and 131.44 s +1.8%, a7a7 34.59 s +1.4%, f4d7 96.47 s +1.3%, 8915 78.13 s +0.9%, 9c0b 41.44 s
  +0.7%, 6339's two slugs) or has no logged applier (0c14 181.42 s, cb92 69.61 s, 489c 5.96 s). So a counted burst's
  error is its window's landings' errors × the rate, already counted on those hits, with one exception by time:
  8056's 74.80 s burst −37% (counted 28,542 against 45,288), Artful Intent run out 0.46 s before the log's end (the
  check's 73.90 s against the log's 74.36 s Final Stroke event, read as its expiry): the replay's record closes before
  Si's combo final at 74.02 s (110,452) and Laevatain's 13,256. The replay's enemy clock holds 0.46 s less over
  48.77–74.36 s than the game's (the hidden holds place 0.51 s units at 50.44 and 53.79 s; Artful Intent is never
  listed, so no hidden-hold bound reads its end). Other bursts the replay times 0.37–0.90 s off (6271 64.00 s, 8056
  140.24 s early; 1b17 79.52 s, 4e36 36.81 s, 458b 85.57 s late, each after a hitless stretch) lose nothing.
  **Next:** a hidden-hold bound from a buff's logged end read by its end trigger's hit (castassembly.ts
  castsFromBuffEnds' `expires`, holdinputs.ts runBounds): one burst, 0.3% of 8056's total (16,746), and every hidden hold
  of a fight moves with it, so not tried this round.
- **9c6e** (two targets) and **e82d** −8.9% (Si's combo final ×1.205: the log lists Arcane's weapon WILL lines five
  times, will_dmg ×3 and will_atk ×2 at 0.168, the engine has two; five would be ×1.26: not exact, Arcane's weapon's
  stacking, not looked into further).
- **Slots by value: done (2026-11-26, round 6).** logcasts.ts `realignByValue`: a cast's landings of a key fewer than
  its slots, where the slots' kit multipliers differ by more than ×2 (VALUE_TOLERANCE), take the slots their logged
  values fit under one scale (crits aside), then by world time; only where that leaves fewer landings off their
  slot's value; the first slot moves (and the cast's start with it) only for a key that is the cast's only one, when
  the values or the times of the landings no other cast's stop separates fit better. Six casts in five development
  logs: 9c0b's Hunter Pursuit (hits 2–4: started 0.43 s earlier, its Link before Arcane's ultimate; plain 414 → 423,
  2.9 → 1.1%), db87's Camille ultimate at 10.1 s (hit_2 and hit_3, plain 228 → 234), a27b's Mi Fu attack 3 hit_2,
  00ae's Arcane INT lasers (the last laser and the final), 7910's wave. **7910's wave is the early rogue wave by its
  value** (352,792 = ×17.5 her stares, atk_scale_3 8.05 ÷ 0.46, as b7b3's dive wave; the plain wave's 4.6 gives ×10):
  now matched to the plain wave (predicted 201,595, ×1.75 under), 0.0 → −0.2% in total; no dive is logged near
  54.3 s, so what ended her stare early (a dive whose own hit the log lacks?) is open. Tried: the first slot free
  for every key alone by the time cost moved 7910's stares a slot each (Liino's stops between hold her stares less
  than the stop list says), hence the clean-landings rule. **9c6e's Liino combo on two enemies** (round 5's left
  item): a landing at its cast's last landing's ms whose value is that landing's (within ×1.25) and not the next
  slot's is the same landing on a second enemy (twins.ts `sameByValue`): her 47.72 s hit 1 (6368 and 6035) one
  slot, the 48.49 s hit 2 (10,743, ×1.69: hit2's 3.15 ÷ 1.89) the same cast's. 40d9's Si combo slashes, batched at one
  ms, are unchanged (no placement there moved); 7b54's Camille combo at 16.34 s (three hit-2 landings, its 17.04 s
  hit 3 the same cast's) moved too.

## Arts Intensity: what the logs settle and what they leave (2026-11-16)

The owner asked whether the engine's Arts Intensity handling is right (it
carries the Grizzled Edge and Arts Intensity gear advice for Estella).
Every status hit of the 79 development logs (1,424 hits; hold-outs
skipped) was compared with the engine's reading at its landing, with the
source operator's AI from the engine's scale part. Details:
combat-mechanics §3.7.

**Ruled out:**
- A wrong damage coefficient: exact matches at AI 0–287 for bursts (179
  hits) and reaction hits (58), 0–182 for Combustion ticks (182), 0–163
  for Lift (81), 31–209 for Breach (11), 119–180 for Crush (9), 0 and 98.7
  for Shatter (11, Estella); logged ÷ predicted shows no slope against AI
  (within ±0.01 per 100 AI for bursts, reactions, ticks and Lift; ±0.03
  for Shatter). The stat hint has one `{Damage}` value for every kind.
- A wrong strength curve: Electrification exact at AI 0–287.4 (47 of 53
  instances), Breach at 31–209 (9 of 21; the rest below), 2,110 plain
  matches under Corrosion from appliers with AI > 0 (up to 287.4).
- The wrong owner: 81 reactions and bursts whose consumed infliction came
  from an operator with a different AI fit the trigger's AI exactly;
  Shatter takes the shattering operator's AI (a9d7: Estella's Shatters of
  Deepfin's Solidification sit at her Lift's ratio, not ×1.70).
- A missing scaled effect: the stat hint lists only damage, strength and
  Lift / Knock Down Stagger; durations aren't on it.

**Found and fixed:** Breach's own hit saw its own new DMG Taken (×1.29–1.44
too high; no Breach hit had a plain match). Now it sees no Breach: plain
0 → 7, assumed 0 → 4, fallback 17 → 6 (combat-mechanics §4).

**Checked with the logged givers (2026-11-16):** since the refresh every
development fixture's effects but 40d9's and 4e5e's carry their giver
(`source`). Of 3,505 kit hits listing an Electrification where the
replay has one, the log's giver is the replay's applier in 3,497; the 8 others
are all 3aa6 (log Perlica 7, Zhuang Fangyi 1, the replay Arclight).
At an agreeing giver each (level, AI) the replay has gives one logged
strength, but for its level III at AI 0: 0.16 (3aa6, d774) and 0.24
(3aa6) besides 0.20, so the replay's level differs there: probably
§3.7's 6 instances off the curve (levels or appliers). The replay has no
Electrification at 237 hits that list one (4d60 96, 9090 41, 4bfc 37, fc63 26,
00ae 16, others ≤ 7). Breach can't be checked this way: the hit export's
enemy facts list reaction statuses, not physical ones (scratch check,
`hitRecords` landing.enemy).

**Still possible:**
- Pogranichnik's Breach strength: 12 of 21 logged instances carry his AI
  ± one Fervent Morale layer (+8) against the replay's (c4f3, a9d7, de6a,
  10df, d4fb). In c4f3 the battle skill's own SP layer counts for the
  strength (71150: hit lists 2 layers, strength 3) though not for the
  hit's listing; elsewhere the replay has a layer the log doesn't. A layer
  timing (talent bank, expiry) rather than the curve. Next check: the
  strength read after the battle skill's `beforeDamage` SP trigger, against
  each instance.
- Shatter's coefficient itself is checked at two AIs only (0 and 98.7);
  it shares the `{Damage}` value with the kinds checked to 287.
- Lift / Knock Down Stagger × (1 + AI/200): fixed, round 124 (the bar shows
  it; docs/combat-mechanics.md §5).
- Ember's status hits in 04d4 are ×1.0226 at AI 0 and 12 alike (Knock
  Down and Shatter): AI-independent, the ×1.023 her other hits there have
  too (accuracy plan: Ember low in every log, uniformly per build). Her
  ATK: Exemplar's skill 1 at 9 (fitted 2026-11-27, 04d4's buildOverrides).
- Multi-target logs (10df, 8273) leave their Breach hits as mismatches
  (a9d7's "fight-wide factor" was its team's food: fixed 2026-11-24, "Fight totals").

## Buff timing leads (the buff timing report, 2026-11-15)

**Shows:** `efsim zmdlogs timing` (docs/design/data.md, "The buff timing
report") over the 27 development logs: of 4,487 fallback and mismatch
hits, 1,209 fit one kit buff toggled (at stake 1.80M), 148 only a pair,
3,130 none (19.66M: most misfits aren't timing). Hints, not fixes ("Fits
need a mechanism"). The top runs, by damage at stake (|logged − engine|):

1. **Yvonne's MI Security ATK** (suit_criti01.atk), 5082: absent in the
   engine 45.1–48.7 s (19 hits, 418k; its nearest instance 7 s away), and
   ending 3.1–3.7 s early at 38.1 s (5 hits 41.2–41.8 s, 88k); the log
   lists it at all 24, none against. *Mechanism candidate:* its trigger is
   on Yvonne's crits, and her combo and ultimate hits from 41.2 s have no
   crit flag in the log; the replay counts those as non-crits, so the set
   never re-stacks. Plausibly part of 5082's Yvonne −23% (journal
   2026-11-15).
2. **Si's ultimate Amp**, 9c0b: absent in the engine 13.8–25.4 s on all
   four operators (47 hits, 402k; listed at 47/47; nearest instance
   46.6 s away). *Mechanism candidate:* the log's hitless Si ultimate at
   7.0 s (a cast event): the replay doesn't make it, or its Amp doesn't
   land; Arcane's ultimate lasers at 21 s are ×1.200 low.
3. **Typhoeus's Barrage Array** (Nature Burst DMG Taken), 1d91 and 9c6e:
   "starts early" (7 hits, 80k) and "ends late" (4 hits, 36k) on the same
   windows (1d91 9.8–16.2 s and 51.5–57.5 s): the hits fit without it
   across the engine's whole window, the log lists it at none. No
   mechanism near (its source is the combo's first arrow). **Closed
   2026-11-15: the log check's, not the engine's.** The kit buff had no
   `gameBuff`, so the check counted the logged
   buff_chr_0034_typhoea_combo_enemy_debuff as a log-only buff on top of
   the kit's (Typhoeus's bursts ×1.07 over the log), and toggling the
   kit's off "fitted". The replay's own landings of her bursts under it,
   with it, match the log exactly (1d91 11 of 15, among them the
   11.4–14.4 s hits above; bdf2 4 of 5; fc63 14 of 30; 00ae 7 of 13); the
   log lists it there (the "lists it at 0" above counted the kit's name).
   With the `gameBuff`, 1d91's listed bursts go from 11 mismatches to 12
   plain. Left: 1d91 at 55.5 and 56.7 s fit without it exactly (the log
   stops listing it ~2 s before the engine's end: the boss leaving the
   6 m area?).
4. **Laevatain's Forgeborn Scathe basic DMG** (wpn_sword_0006.valid), 9c0b:
   absent in the engine 32.0–34.8 s (5 hits, 71k), listed at 5/5. NO
   MECHANISM: its trigger is her ultimate cast, and none is within 20 s
   before.
5. **Gilberta's Arts Susceptibility**, 489c, 4360, 9847: 42 hits fit the
   log's values, not the engine's (59k): a value, not timing. No mechanism.
6. **Liino's Vocalist Stance ATK**, af7b: absent in the engine 1.5–53.8 s
   (245 hits, 56k, listed at all); the candidate is her logged hitless
   battle skill at 1.6 s, which the replay doesn't make (af7b's placement,
   "Buffs through stops" below). Ambiguous: vocalist_linger and
   cosmovoice_atk fit the same hits (same values).
7. **Laevatain's Hot Work Heat DMG** (suit_fire_natr01.heat), 79cc and f879:
   ends 2.2–4.8 s early (6 hits, 46k), and absent in f879 107.5–108.6 s (3
   hits, 20k), listed at all. *Mechanism candidate:* its trigger is on
   Combustion (reaction), and her Combustion ticks come at 100.0 and
   106.5 s in the windows: a tick (or a re-application) may refresh it in
   the game, the kit's trigger only the application.
8. **Estella's Physical Susceptibility** (combo), c4f3: ends 2.6–2.7 s early
   at 34.3 s (2 hits, 26k). *Mechanism candidate:* Gilberta's ultimate
   stop starts at 34.5 s and Pogranichnik's combo slow-down ends at 34.4 s,
   at the engine's end: a hold (B11) of another length.
9. **Gilberta's Delivery Guaranteed Arts DMG** (wpn_funnel_0011), 4a64: ends
   2.9–4.4 s early at 23.9 s (14 hits, 23k, listed at all). Three ultimate
   stops (Si, Rossi, Gilberta) run 24.5–26.6 s, 0.6 s after the engine's
   end: a hold candidate if its end really falls inside them (outside the
   report's ±0.5 s, so marked NO MECHANISM).
10. **Liino's Medicant ATK** (wpn_lance_0014.atk), 1d91: "starts early" by
    0–3 s in 11 runs (78 hits, 20k), "ends late" in 8 (44 hits, 12k): each
    engine start is at one of her logged hitless battle-skill events (the
    stance's beats, `ticksLoggedAs`). *Mechanism candidate:* the heal that
    triggers it lands after the beat (its projectile), not at it. The log
    lists none of it (1d91 doesn't list Liino's buffs), so only the damage
    says so.

Also: Si's Amp carried past its end by Combustion's snapshot (db87, c83c,
6 hits; "Ink Melt logs" below); Arcane's Imposing Champion Arts DMG Taken
ending 2.6–3.6 s late in 9c6e (7 hits, 20k, no mechanism); Camille's
Vesperwings Susceptibility absent by the damage in e989 69.2–70.9 s (5
hits, 18k) with the engine's instance 61.7–89.3 s.

**Ruled out:** none of these yet (the report only reads).
**Still possible:** chance fits where two buffs' values fit alike (the
report lists them as "also fits"), and on small hits (±1 above 0.05%:
"coarse"); a run that fits "starts early" and "ends late" on one window
is one buff absent across it (3 above), not two shifts.
**Next check:** 1 (replay the unknown crits' bound), 2 (why the replay
skips the logged ultimate), 7 (whether Hot Work refreshes on ticks).

## Rossi: her bleed, her ultimate's crits and what remains (2026-11-22)

**Shows:** Rossi had 594 mismatches in her 9 development logs (`efsim
zmdlogs groups --operator Rossi`), 402 of them in 2fd9 and 99fb (Hard 27:
every hit, "Hard 27" below); in the others her bleed ticks and Seething
Blood extras led (113 and 144), with 116 hits without a landing.

**Found and fixed:**
1. **The bleed keeps only ATK from its application.** One d572 bleed
   (applied 13751 ms) ticks 1750 → 1595 when Camille's set DMG +0.16 ends
   ((1.80 − 0.16) / 1.80 = ×1/1.0972), 1363 → 844 when Wolven Blood's
   max-stack bonus and its layers end (×1/1.614), then 1287, 1346, 1386,
   1426, 1466 as new layers come; its crits go ×2.0 → ×1.5 as the combo's
   Crit DMG ends; it stays 1595 when Camille's weapon ATK +0.096 ends
   (`zmdlogs hits d572 --operator Rossi --event bleed --json`, listing per
   tick: scratch). So `takeAtkSnapshot` on the bleed keeps ATK (and the
   attributes behind it), not the whole attacker side as Combustion does
   (engine effects.ts ATK_SNAPSHOT_ZONES). measure: 489c, d572, 9a80, 4e5e
   plain up, mismatches down.
2. **A tick at its buff's application doesn't see the buff's own
   modifiers** (`tickOnApply`): every bleed's first tick lacks its +12%
   DMG Taken (d572 13751, 46554, 114924 ms ×1/1.12; 489c 25917, 60612;
   9a80, 4e5e, 2fd9, 99fb alike), as its end-frame tick does (timeline
   PendingHit.firstTickOf).
3. **The bleed's clock is the log's** (`KitBuff.ticksShownByHits`, as
   Liino's volleys). Logged ticks against the unpinned replay's
   (scratch: each logged tick's offset from the nearest replayed one):
   ±0.1 s of jitter tick to tick, and steps of 0.3–0.6 s at other casts'
   time stops and slow-downs (489c 30.6 s after Gilberta's and Rossi's
   overlapping ultimates −368 ms; 52.2 s after three combos +310; 4e5e,
   2fd9, 99fb likewise), a few without a placed stop (489c 37.97 s +420 ms
   by Rossi's attack 5 and Arcane's laser; 55.7 s by her finisher). The
   bleed runs through Rossi's own combo slow-down in the log and in the
   replay alike (2fd9 20.2–22.3 s, 99fb 22.7–25.8 s: ~1 s apart through
   it). No kit timer explains the steps; they follow where the replay
   places others' stops, which it can't know better, so the replay takes
   each tick from its logged one. 489c mismatches 108 → 95 with 1 and 2
   in (measure).
4. **Crits the log leaves out of her ultimate.** Every development log
   gives Rossi's ultimate stabs (and the hits during them) no crit (crit
   null: 489c 54 stabs, d572 54, 4a64 54, 3f78 53, 0c14 64; scratch count
   over the fixtures), so the replay's main run critted none and landed
   none of the Seething Blood extras, which the log has at each crit
   stab's very ms. The replay now counts as crits the largest m of an
   operator's crit-less hits at a moment where a trigger on crits logs m
   hits (replaycrits.ts shownCrits). measure (with 3): development plain
   52.0 → 52.4%, mismatch 18.2 → 17.7%, mean |damage error| 12.6 →
   10.1% (489c −12.6 → −0.7%, 9a80 −14.7 → −0.4%, 3f78 −32.2 → −6.2%,
   4a64 −30.9 → +7.2%); hold-out 1 better, 0 worse (12.1 → 11.7%); 0c14's
   total +8.5 → +10.4% (it over-predicts already: Si and Alesh, "0c14"
   below; its per-hit error closer, 36.1 → 35.3%).

**Ruled out:** the bleed snapshotting its DMG bonus or crit (1 above);
Rossi's own combo slow-down holding the bleed's ticks (3); a kit-side
tick timer for the steps (none fits both the steps and the steady
stretches between them).

**Still possible / open:**
- **Hard 27** (2fd9, 99fb): 402 of the 546 left, the enemy-wide term below.
- **The combo's Crit DMG window** (combo_crit, 15 s): in world time (time
  stops out, castTimeStops) from the combo_3 cast, the game's ends between
  Rossi's last ×2.0 crit and her first ×1.5 one: 489c (16.21, 16.43),
  (14.95, 15.96), (14.13, 14.37) s; 9a80 (16.48, 16.49); d572 (14.78,
  15.45), (14.02, 14.38); the replay's are 14.57 each (scratch: per cast,
  the crit zone each crit hit implies). Longer and shorter than 15 s by up
  to 1.9 s: the stops' placement again, or a hold the replay lacks (489c's
  and 9a80's long ones hold no ultimate of hers, so not her ultimate).
- **Wolven Blood at max stacks** (wpn_sword_0022.final, 20 s): the log's
  runs last 19.5–20.3 s of world time where no ultimate of hers falls
  inside (d572 three runs, 2fd9, 99fb), but 21.9–22.3 s in 489c's first
  (her ultimate overlapping Gilberta's) and 20.55–20.8 s in d572's second
  (her ultimate alone); the replay's are ~19.6 s. Its layers then restart
  ~2.5–3.5 s early in the replay (489c 43.9 s against the log's 46.6 s,
  74.0 against 77.5 s): 489c's ×0.95 / ×1.12 at 47.0–48.8 s and ×0.72–0.78
  at 81.2–84.8 s, d572 66.9 s ×1.48. Candidates: her own buffs held longer
  than her ultimate's 57-frame stop (~1 s in d572), overlapping stops
  holding them for their sum (489c: Gilberta's 1.73 s + hers 1.9 s against
  their union 2.0 s), the stops' placement. 2026-11-22 ("The buff clock"): the sum is ruled out (Si's Amp);
  the runs' length is the fight's hidden holds (perfect dodges), which the replay now takes from the log's
  listing (`hidden-holds`); its layers' restart is still the replay's.
- **Corrosion's ramp in 489c at 30.2–32.5 s**: her stabs rise 16220 →
  16378 → 16536 and the bleed 4781 → 4894 by ~1% a second while the
  engine's Corrosion is already at its level-2 shred (17.12 → 17.6 at
  30.80 s): the ramp later or slower in the game (under the ultimates'
  stops), the bleed ticks at 30.6 and 31.6 s mismatching.
- 0c14: her Combustion ticks ×1.55–1.68 at 28.7–37.6 s, Lifts ×0.61 (58.1
  s), ×1.49 (132.4 s), ×1.60 (179.9 s); not looked into.

**Next check:** the final's and the combo window's runs against every
stop in their windows (which stop's placement or hold moves them), in
489c and d572.

## Rossi's ultimate ×1.090 (9a80) and ×1.081 (2fd9)

**Closed 2026-11-26:** every stab of both logs fits within ±1 (`zmdlogs hits 9a80 2fd9 --operator Rossi --event
'ultimate_skill$'`, 27 and 27 hits). The rest of this entry is the history.

**Shows:** every ultimate hit low by one factor, crits and non-crits alike
(9a80: 16058 logged vs 14727, crits 46567 vs 42708). Matches in 4e5e,
489c, 4a64. **2026-11-22:** 9a80's stabs fit plain at commit 1ab4647
already (non-crit 16058 predicted 16058, `zmdlogs hits 9a80 --operator
Rossi --event 'ultimate_skill$'` there; fixed by an earlier change, not
traced); 2fd9's ×1.081 on non-crits remains, with every hit of that log
(Hard 27, below).

**Ruled out:** the kit's per-hit scale and hit count (SkillData and
SkillPatchTable; 27 per cast, as logged); the crit zone (the crit ratio is
exactly the engine's ×2.9); her potential 5 (4a64, P5, matches); the ult's
crit buff timing (fixed: the slow-down rule); the blackboard's
`atk_scale_crit_fire` (not the ultimate's); seven foods (the six ATK foods
and the stew).

Also ruled out (2026-11-11, round 3): Corrosion in 9a80. The replay's
level 1 (shred 19.31) fits: physical hits at 25.4, 29.2, 31.6 and 32.5 s
match exactly, where a level-2 ramp would be ≥24.8 by 29.2 s; no level or
ramp gives the ×1.09 on fire. Rossi's ×1.33 after 24.97 s is crit-only
(crit zone 1.5 in the replay, 2.0 in the log; non-crits match).

**Still possible:**
- Gilberta's susceptibility (found: buff_common_affixes_vulnerable_spell,
  rate 0.30 × (1 + 0.10 × n), n the enemy's Vulnerable stacks): the
  engine's n is 3 at her ultimate (landing frame 975), the log's 0.42
  means 4 (×1.022 of the ×1.09; ×1.067 remains). Round 4: the 4th stack is
  Rossi's Lift; two misses, either enough: (a) her combo is placed at
  frame 948 where the log implies ~946, so its Lift (frame 977) lands
  after Gilberta's ultimate; (b) at 7.807 s the log has a Lift and her
  combo consumed 1 infliction (48646 / 30023), the replay none (no enemy
  Arts Infliction from 2.04 to 9.46 s: Arcane's touch was element "enemy",
  a no-op without one; fixed 2026-11-12, the touch applies the Cryst her
  window's Corrosion consumed and the replay's Lift consumes 1 there). Her 32.489 s combo hit is the perfect-timing
  variant, consumed 2 in the log, 1 in the replay. Ruled out: the perfect
  hit's own Vulnerable rule (perfect and late predict the same there);
  a stack expiry (none before 34.9 s; the "3 then 2" at 31.60 s is a stale
  snapshot of Gilberta's combo's pre-state). 2026-11-22: the replay
  landed both of combo 3's variants where the log has the perfect hit (the
  late one 14 frames earlier, consuming first; "Gilberta's
  Susceptibility: the engine's Vulnerable count" below); without the late
  one the replay reads 4 stacks at her ultimate.
- Rossi's crit DMG at 22–25 s (found: buff_chr_0028_wulfa_combo_criticalrate,
  combo_3, crit_damage_increase_rate 0.5, 15 s): the replay's ends at
  21.8–22.1 s, the log's zone is still 2.0 at 22.13–24.97 s and 1.5 at
  25.37 s: the game's window ~3 s longer. Ruled out: other Crit DMG
  sources (no food, gear set or weapon line gives it; the ultimate's crit
  buff is 5 s). Round 4: the replay makes it once, at the cast (6.840 s),
  15 s raw, to 21.84 s; the world clock's stops to 22 s add ~0.8 s (two
  of ~0.42 s), all to 25 s ~1.7 s. Also ruled out: a full 15 s refresh
  from combo_3's second CreateBuff (frames 212–215, 13.90 s: it would run
  to ~28.9 s); stops alone; hit-stops as world pauses and a longer combo
  slow-down curve (d572's window matches the replay to 0.12 s with as
  dense hits); Si's ultimate placement (placed at 27.1 s from its hits,
  logged at 25.47 s, 0.5 s after her combo: the press during the combo,
  the ultimate starting at the combo's end; its first hit at 29.20 s is
  the kit's offset from 27.1 s; either way after 25 s). Still possible: a
  stop or freeze only 9a80 has between 6.8 and 25 s; a refresh at frame 212 with another
  timer; the qte_ring state at the cast (frame 0 jumps to 212 without it);
  the evidence itself (22.13 s is unquantified, 24.97 s matches without
  the buff, so the window's end is weaker than ×2.0 suggests). 2fd9 and
  489c lean the same way (0.4–1 s past the replay), noisily.

**Next check:** the enemy's inflictions at 2–9.5 s in 9a80 (the source
of the 7.8 s one); the reaction-level fix (round 4) may change the
consumed counts; every stop and freeze in 9a80 from 6.8 to 25 s against
d572's (where the window matches).

## Arcane's WILL combo touch: which element (in-game test 33)

**Round 38 (2026-12-03, docs/journal/2026-12-03-14-round-38-combo-window-element-the-same-instant-rule-adopted.md):
`press` with the same-instant rule is the default** (a reaction within 10 frames of the placed cast gives the
infliction it consumed; casting.ts SAME_INSTANT_FRAMES). The 17 development presses whose window a reaction opened or
refreshed last (`zmdlogs replay <f> --windows Arcane`): 1–9 placed frames after the reaction in the touches that took
the consumed infliction (e30b 11.23 s 5, 6a02 77.60 s 8, beff 68.83 s 9), 17–42 in those that took the applied one
(fc63 17, e82d 21, 3f78, 4a64, e30b 30.40 s 25, 489c, b657, 207f, c28e 34). **Ruled out** as the bound's game side: the
press's logged ms (6a02: logged 510 ms after its Corrosion, consumed; 2495: the same ms as its Solidification, applied;
the cast event lags the press by ±0.3 s); "a reaction refreshing an open window gives the consumed one" ties the
frames on the development logs (beff, e30b's first touch, 6a02 refreshes; c28e, fc63, e30b's second fresh openings),
one hold-out worse (docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff). **Against the rule:** 2495
45.47 s (a Solidification refreshing the window 1 frame before the cast: its own Cryo; the bound 0 fits it and loses
beff, e30b and 6a02). **Still possible:** the reaction kind (2495's is the only non-Corrosion case), a game-side
delay before a reaction's own element replaces what it consumed (the touch lands 15 frames into the cast, so the
cases split at 24 against 32 frames between reaction and touch), and the simpler case of test 33 for a reaction well
before the press (the engine says applied). 6271's +0.3% (1.8 → 2.1%): its 94.87 s press, the replay's window shut by
Tower 25's cooldown (COOLDOWN 0.67 s), reads Kay's 94.28 s Corrosion's Nature, and Tangtang's 100.73 s Cryo then forms
a replay-only Solidification; under `consumed` a replay-only Cryo burst at 105.03 s instead: neither reading fits.

**Found (round 6, 2026-11-12, implemented):** the touch applies the
element of what opened her window (`element: "window"`: the latest event
her combo trigger saw since the cast began, else the window's opener at
the cast; for a reaction, the infliction it consumed; for a window the
replay didn't see open, the enemy's current one). 9a80 plain 157 → 160,
mismatches 95 → 88, −30.7 → −23.6%; 3f78 plain 34 → 41; 489c, 4a64, e82d
closer; fixtures/ and the hold-out counts unchanged (hold-out mean
|damage| a little lower). Dead ends: the opener at the cast only
(`element: "event"`): 0eef −19.9%, the replay casts her combo before
Si's Cryo hit at the same ms; every event the trigger saw, before the
cast too: 1cd1 10 → 13.9% (a Nature 1.6 s before a cast the replay's
cooldown kept shut) and a hold-out log much worse.

**Shows (before):** the kit took the enemy's current infliction's
element; with none, nothing. The data switches on `EntityBB_consumed_type`.

**Ruled out (round 5, 94 touches in 30 logs):** "nothing when the enemy
has none": in 21 such touches a later consumer (Rossi's combo, whose Lift
needs a consumed infliction) consumes one, at 1.5–1.7× the replay's
consumed-0 value (9a80 7807; 3f78 8763, 50552; 4a64 9904, 57555; 489c
19734; 4f7e 8566, 86309); a fixed Heat (the switch's 0): b74c's next
burst is Cryst; the opener's *applied* element where it was a reaction
(b74c: Nature onto Cryst, then a Cryst burst). No touch has a current
element other than the opener's.

**Still possible:** the enemy's last infliction before the opener
consumed it (indistinguishable from the consumed element); the window's
first opener instead of the latest (no log tells them apart: every touch
with a current infliction has the latest's element); events while the
cooldown keeps the window shut counting before the cast too (only 1cd1,
where the replay's cooldown may be wrong); b74c's Cryst coming from Si's
combo or ultimate instead (the kit says they apply none). Not fixed with
it: e82d's replay landed a third touch the log hasn't (226 frames), which
applied Cryst (Arcane's own total +8 → +47%; gone since 2026-11-13: the
logged combo at 3896 ms is the one placed at 7033 ms, matched in the
world's time across the time stops between, Arcane −2.5%); the multi-target logs
move both ways (b74c +23 → +34%, c516 +131 → +159%, 4f7e −2.7 → +3.4%:
their replay already over-predicts).

**2026-11-25: the applied element in a single-target log.** fc63 81.47 s: after a Corrosion opener (Arcane's Nature
onto Perlica's Pulse at 80.40 s) the game's enemy had Nature, not Pulse, at 84.13 s (Typhoeus's power shot consumed a
Nature stack: its burst ×1.303 the replay's; Arcane's array, same ms, found none). That is the opener's applied
element, the reading round 5 ruled out on b74c, a multi-target log. Registered as engine assumption
`window-reaction` (`consumed` default, `applied`); measured `applied`: see the journal entry of 2026-11-25. Still
possible: the applied element after a reaction (fc63), the consumed one (9a80's touches: worse under `applied`), or
the order of same-ms events (Typhoeus's arrow and Arcane's array at 84.129 s).

**Next check:** in-game test 33 (latest opener against first, and the
consumed element).

**2026-11-26 (bursts and cooldowns): the reaction kind doesn't tell them apart.** 9a80's touches at 2.17 and 24.97 s
follow the same kind of opener as fc63's 81.47 s: Arcane's own battle skill's Nature onto another infliction
(Corrosion; Si's Cryst at 1.83 s, Perlica's Pulse at 80.40 s). Under `applied` 9a80's touch puts Nature where
`consumed` puts Cryst, and Si's combo at 34.94 s then reads its P2 ATK at 0.14 instead of the log's 0.17 (10 hits
plain → mismatch: `zmdlogs hits 9a80 --against window-reaction=applied`); fc63 fits `applied` (Typhoeus's shot
consuming a Nature stack at 84.13 s). The touch's switch (buff_chr_0032_lizhiyan_combo_skill_seal_total, frame 6,
EntityBB_consumed_type) has all four elements, so the Pulse case isn't a default. Still possible: the blackboard set
by the latest infliction event of any kind, not the opener's reaction (fc63's touch lands at the ms of Typhoeus's
first combo arrow, Nature, which the kit applies no infliction with); the game's order of same-ms events. A log
can't show which: test 33's simpler case (an icon) stays.

**2026-12-02 (round 31): `first` ruled out, `press` registered (not the default).** `first` (the window's first
opener, a reaction's applied element) fixed e30b (−9.3 → −0.6%) but 489c 103.57 s rules it out: her window opened at
92.30 s (Nature), was refreshed at 96.77 s and at 102.43 s by Si's Cryst, and the touch gave Cryst (the Cryst bursts at
106.62 / 108.37 s, Rossi's Lift at 107.32 s consuming three); c627 32.17 s the same (opened at 23.90 s by Kay's
Corrosion, refreshed by Cryst at 29.83 s; c627 −1.0 → −10.4%; docs/tried/2026-12-02-window-reaction-first.diff).
9a80 then says why `applied` failed there: both its Corrosions (1.83, 24.97 s) land after her press (1.67, 24.47 s),
read by windowSourceAt's "since the cast began" branch. `press` (what opened or refreshed the window last before the
press, a reaction's applied element, nothing after the press where a window was open) fits 9a80, fc63, e30b's second
touch, 2495, c627 and 489c; only e30b's first touch is against it: its Corrosion (11.248 s) is at the ms of the logged
press (11.25 s) and 0.16 s before the replay's placed cast (11.39 s; her combo's event lag is ±0.3 s,
`casts --event-lags`), so the game's press came first and the replay's comes after. Measured (docs/design/assumptions.md
`press`): 2495 better, fc63 closer, e30b −9.3 → −19.6%, hold-outs 1 better, 2 mixed (plain −77): not the default.
**Ruled out:** `first`; `applied` with events after the press counting (9a80). **Still possible:** `press` with the
cast at its logged press (a placement question: e30b's touch lands 0.64 s after its event against the kit's 0.5 s);
`consumed` (the default), for which only e30b's first touch and the hold-outs' mixed counts speak. Test 33's simpler
case decides between them.

**2026-12-02 (round 34, Kay): 543f under `press`.** Her 31.57 s press found the replay's window shut (opened last at
11.73 s; the cooldown, ready 31.47 s, kept out the 30.03 s Cryst and Kay's Corrosion). `press` now reads the latest
event the cooldown kept out, within a window's length before such a press: the Corrosion's Nature, the stack of her
35.46 s burst and Kay's 41.81 s (543f −5.2 → +1.4%, 1cd1 and one hold-out better too). Under `consumed` the same rule
gives Cryst and loses 543f (docs/tried/2026-12-02-window-shut-seen-consumed.diff). `press` against `consumed` now:
development mismatch 3.7 → 3.3%, |damage error| 1.4 → 1.5% (e30b), hold-out plain 76.0 → 75.6%, |damage error| 6.8 →
6.4%: still not the default, but one more fight (543f) needs the applied element.

**2026-12-01 (round 30): the 1.7 logs don't decide it; e30b needs both readings in one fight.** Measured over every log
(`measure --variant window-reaction=applied` on the round's code): development 1 better (2495 −4.5 → −3.3%), 2 worse
(9a80 plain 292 → 280, mismatch 15 → 27; e30b plain 175 → 116, −9.3 → −19.6%), 1 mixed (fc63 mismatch 179 → 94, its
total 3.3 → 3.6%); hold-out 1 better, 1 worse (plain −316, mismatch +122), 1 mixed: not the default. e30b's two touches
both follow Arcane's battle-skill Nature forming Corrosion on Cryst (11.25 s, 30.42 s): the first must have given
Cryst (Xaihi's 24.05 s Cryst burst, her 23.07 s Cryst the second stack; the 30.42 s Corrosion needs Cryst), the second
Nature (Arcane's 39.37 s Nature burst: her ultimate array at 35.07 s takes the enemy's element, `element: "enemy"`,
so a Nature was there; Gilberta's 40.11 s Nature burst after). Under `consumed` the replay makes a Corrosion at
39.17 s and a Cryst burst (the log has neither); under `applied` the first touch gives Nature and the 24.05 s burst and
30.42 s Corrosion go. What tells the two touches apart: the first's window had Xaihi's Cryst combo hit (10.70 s) before
the Corrosion, and Arcane's combo event is at the Corrosion's own ms (11.25 / 11.248 s); the second's window opened
with the Corrosion alone (her combo on cooldown until about 29 s). **Still possible:** the window's first opener
(Xaihi's Cryst; the Corrosion's applied Nature for the second), or the latest with the press before the same-ms
Corrosion; either way a reaction opener gives its applied element in e30b's second touch and fc63's. **Ruled out:**
`consumed` alone (e30b 39.17 s), `applied` alone (e30b 24.05 s). Next: register "first opener" as a reading and
measure it; test 33's simpler case still decides the consumed element.

## Arcane's mismatches as one group (2026-11-18)

**Shows:** Arcane had 908 mismatches of 5,575 hits in the logs the
scoreboard counts (all but the hold-outs), 866 after the two fixes below.
Grouped (scratch: `zmdlogs hits --json` over every log, each Arcane
mismatch against teammates' mismatches within 1.5 s at the same ratio
±1.5%, and the engine's modifiers against the log's listing per hit):

- **Stage logs** (8915 323, c6d8 200, 7b54 28, 6339 6: 557; 8915's and
  c6d8's round factors are their fixtures' stageFactors since 2026-11-26,
  their Arcane mismatches 292 → 42 and 200 → 20) and the
  fight-wide factor of **d9e5** (15: every operator ×1.12–1.20 from 4.4 s,
  Arcane ×1.116–1.134, Liino ×1.20; the old ×1.7–2.0 is gone): not hers.
- **Team-wide** (another operator's mismatch at the same ratio within
  1.5 s): 143 outside the stage logs (fc63 43, 1d91 26, 9c6e 26, 4d60 23,
  a7a7 9, 7910 9): Stagger windows (×1.3 runs: 1d91 70–72 s, 4d60 80 s),
  Typhoeus's shot count in fc63 (placement), Corrosion levels in 9c6e.
- **Teammates' buffs on her basic-attack strings** (only she attacks then,
  so no teammate shares the ratio), ~110: **ad7f 30** (Alesh's P3 team ATK
  after a Rare Fin the replay rolled; fixed: below), **1d91 ~50** (×0.965,
  ×0.929, ×0.983, ×0.894 steps: the replay's modifiers identical on plain
  and mismatched hits 0.2 s apart, i.e. an ATK layer ending in the game
  earlier; 1d91 doesn't list Liino's buffs: her Medicant layers, "Buff
  timing leads" 10; ×1.208 / ×1.254 at 70–72 s are that times Stagger's
  ×1.3), **af7b 16** (×1.131 at 61.8–63.4 s with Typhoeus and Ardelia
  fallbacks at the same ratio: Ardelia's Susceptibility after 60 s, "Teammates'
  enemy debuffs"), **db87 9** (Camille's talent-1 ATK, listed, absent in the
  engine: ×1.093 on Arcane, ×1.038 on Si), b6aa 9 (×0.98), 5082 2, f978 2.
- **Her lasers without a landing** (70 of 238 logged had none; 29
  mismatches): (a) a second Cluster Strike inside her own Gloompurge
  Arcana stop (players cast it as the strike makes it castable): fixed,
  below; (b) a second strike the replay never makes because an earlier
  final strike made two (fc63 47 s: Typhoeus's 4th shot replayed as her
  5th, "Typhoeus, Arcane, Liino, Perlica"; 9090 51–53 s); (c) a first
  strike the replay lands 2 s early because a teammate's ultimate stop is
  missing in the placement (db87 16.4 s: Laevatain's attack 5, lasers
  logged at 18.98 s after her ultimate, whose stop the placement lacks;
  9c0b 21 s): cast placement across stops, not her kit.
- **INT early-end lasers** (a7a7 23.0–23.5 s and 49.4–50.0 s, landed
  0.4 s and 1.1 s early): explained and pinned 2026-11-22 (below, Fixed
  4). Left: why `seal_again`'s frame 41 comes 0.2–1.1 s later than the
  hit + 41 frames + the world's holds (a7a7 3.86 s: +0.18 s, 20.54 s:
  +1.0 s, 41.19 s: its start logged at 42.13 s, 0.94 s after the hit;
  8915 6.79 s +1.1 s, 31.01 s +1.1 s; 00ae 79.05 s +0.48 s with no stop
  between; 00ae 7.41 s and d9e5 +0.0): not in the data decoded so far
  (the clones' skill `combo_skill_abilityentity_seal`, exclusive to its
  frame 150, would hold it 2–4 s, too long).
- **The combo's explosion and Imprisonment's natural end**: decoded and
  fixed 2026-11-22 (below, Fixed 4). Left: the seal's tick, where nothing
  between holds it, comes 5.4–6.6 s after the touch against 6.0 s (WILL;
  the ends: `efsim zmdlogs census --select 'event:combo_skill_seal_total'
  --operator chr_0032_lizhiyan --near 'cast:combo_skill$' --near-operator
  chr_0032_lizhiyan --window 5000,9500 --list`; the world's time from the
  touch − 4 frames to each end under every placed stop, logcasts.ts
  worldMs: median 6057 ms over 85 natural ends, 16 within ±150 ms of
  6133): 4d60 −0.55 s at 38.4 and
  57.1 s (its Susceptibility lane ends with it, ~6.1 s after its `since`:
  the whole seal ran short), 1d91 / af7b / fc63 +0.3–0.45 s. Ruled out:
  potentials and skill levels (`duration_will` 6, `duration` 4 at every
  level, no potential touches them), abilityEvents 8 / 1403 / 1601 (they
  cast the end but don't shorten the seal, whose child lane ends 0.5 s
  later), the touch's lag behind the seal (since → touch 80–210 ms
  everywhere). Still possible: hit-stops or the enemy's own time scale
  reaching the seal's timer in a way `useTimeDilationDt: false` doesn't
  say; the replay takes the logged end as a fact meanwhile. e9896c8d02be
  at 62.4 s: the combo pressed before her own ultimate (cast event
  62.06 s, Susceptibility since 62.41 s), placed after its stop at
  63.58 s; the logged end at 69.07 s is 6.66 s after the seal (her own
  stop didn't hold the tick) while its Susceptibility is listed to 70.93 s
  (held): with the end moved to the log's, its hits at 70.0–70.9 s turn
  log-listing fallbacks (Arcane, Si: plain 252 → 246).
- Small: 9c6e 51–52.5 s ×0.729 (its second target), cryst bursts without
  a landing (489c, 9a80), 1cd1's touch at 38 s (placement).

**Fixed (2026-11-18):**
1. Her lasers run on the world's clock (the "hits" action's `world`): the
   Cluster Strike lasers and the INT early end's are buff timelines
   (`buff_…_inaura_laser1/2`, `seal_finisher_wisd`), which the game runs on
   the world's time, so her own ultimate's stop holds them. a7a7 Arcane
   mismatches 28 → 19 (the lasers at 55.99–56.47 s now land within 4
   frames), 79cc, c779 +1 plain; scoreboard rows unchanged.
2. A buff only a chance path's hit applies is one the replay can't judge
   (replaycrits.ts `chancePathBuff`): ad7f Arcane 34 → 1 mismatches, Si 80
   → 100 plain, 4e36 plain 117 → 239. Development plain 47.3 → 47.7%,
   mismatch 19.8 → 19.6%; hold-out plain 62.1 → 63.3%, mismatch 7.6 →
   7.7%, mean |damage error| 13.5 → 13.4%.
3. (Tests 51 and 7, 2026-11-18.) Her Corrosion's own hit has Solemn
   Phalanx's INT Arts DMG, which the same infliction creates (abilityEvent
   126 comes before the game resolves the infliction into a reaction; Hot
   Work, on the reaction, stays off it): before-damage triggers on the
   infliction now run ahead of those on the reaction (timeline/landing.ts).
   a7a7 3.86 s and 8915 6.79 / 31.01 / 85.61 s now plain or exactly on the
   stage factor. And her second ultimate's Amp: the cast replaces
   Gloompurge Arcana's Amp with its own, gone by her next basic attack
   (00ae, 8915; was up to 10 s more), kit `int_amp_ult2`. 8915's basics at
   99–104 s ×0.84 → ×0.986 (the residue left).

**Fixed (2026-11-22, Imprisonment's end and the INT lasers):**
4. The seal's natural end isn't its end: the combo sets `trigger_time` =
   duration_final − 0.5 (SimpleCalcBB), and the seal's one tick
   (`triggerInterval trigger_time`, `waitFirstTriggerInterval`,
   `maxTriggerCnt 1`, buffEvent 1) casts `abilityentity_end`, whose
   explosion lands 14 frames later, 0.03 s before the seal and its child
   Susceptibility end. The kit cast it at the seal's end, 0.5 s late
   (kit `imprisonment` `every`, trigger `explosion` on its `buffTick`).
   Where nothing holds it the logged end is 6.0 s after the touch (b6aa
   5972 / 5961 ms, 1d91 5987 ms, 012a 5965 ms), and the Susceptibility's
   logged lane ends 0.5 s after it (4d60, b6aa, 1d91, af7b, fc63).
   abilityEvents 8 / 1403 / 1601 cast the same end when the holder goes
   (docs/game-data-format.md): none mid-fight. The replay takes the logged
   end as a timing fact (`ticksLoggedAs` on the seal, `endFollowsTick`,
   `childOf` for the Susceptibility): its explosions land within 0.1 s of
   the log's in 67 of 77 (was 10), within 0.02 s of the end event + 0.467
   in 82 of 83. Freezes don't hold the seal (`runsThroughFreeze`: b6aa
   19.56 s with Si's freeze inside ends on time, ad7f 3.91 s 0.37 s late
   where the replay had 2.4 s). INT: seal2 (the early end's window) ends
   with the tick (`early_end_window`); a battle-skill hit in the seal's
   last 0.5 s after the tick still casts `seal_again` (seal_listener lasts
   as long as the seal): its 12 s Susceptibility (`post_susceptibility_late`;
   8915 109.94 s, listed to the fight's end) and no lasers (the clones go
   at the end's frame 44). The early end's lasers wait on their own timer
   (`laser_wait`, 41 frames, `ticksLoggedAs`): the log's combo event 0–4
   frames before the first laser is the lasers' start (a7a7 5.41, 22.93,
   48.89 s; 8915 9.24, 33.44 s; 00ae, d9e5); a combo's own event is one
   within 1.5 s of it (castassembly.ts COMBO_EVENT_MS, for skills a buff's
   ticks are logged under), and a due tick waits up to 1 s for one
   (TICK_HOLD_FRAMES). a7a7's lasers at 5.4 and 23.0 s land within 0.06 s
   (were 0.2 and 0.4 s off); at 48.9 s they start at the logged start, the
   log's batches at 49.37–50.01 s (one ms shared with every hit then) can't
   say more (were 1.1 s early). Scoreboard: development plain 52.0 → 52.7%,
   hold-out 67.3 → 68.7% (mismatch 6.7%, mean |damage error| 12.1 →
   11.9%); Arcane's mismatches 863 → 854.

The 8915 share of the stage logs (323) is the stage's own factor on her
hits (test 7: 238 of her 278 hits in its windows within 1% of it, as
Si's and Wulfgard's); after the stage, a ×0.986 on her hits at 92–103 s
and ×0.81–0.84 / ×1.10–1.21 steps at 104–112 s remain (not looked at).

**Ruled out:** her own buffs' timing as a group (`zmdlogs timing`: her
only patterns are funnel_0008 in 9c6e, 7 hits, and int_amp in 8915, a
stage log); her kit values on the matched hits (her plain matches cover
every skill); a freeze holding only the freezer's own debuffs on every
enemy (the experiment, 2026-11-18: 489c plain 367 → 353, b6aa 238 → 220,
7910 −17.6 → −20.5%, hold-out plain 63.3 → 62.9%; ad7f's Imprisonment is
the one case against).

**Still possible:** Imprisonment ended early by the events its buff
listens to (BuffData `buff_…_combo_skill_seal`: abilityEvent 8, 1403 and
1601 cast the explosion before the timer; undecoded), which would explain
4d60's 1 s; Imprisonment (and so the Doubles Susceptibility) not held by
freezes while other debuffs are (ad7f only); the INT lasers' batches being
the log's timestamps rather than the game's timing.

**Next check:** decode abilityEvent 8 / 1403 / 1601 (which event ends
Imprisonment early); then take Imprisonment's end from the log's
natural-end cast in the replay, as the reaction levels are; Alesh's own
×0.85 on every hit in ad7f (his build).

## Hard 27: every physical hit ×1.1125 low (2fd9, 99fb; resistance 11, fixed 2026-11-23)

(Ember is chr_0009_azrila; this entry called her Azrila before 2026-11-12.)

**Shows:** Mi Fu's and Rossi's physical hits from the first one, with no
buffs listed (Mi Fu's attack 3 at 5143 ms: every zone ×1); Mi Fu's World
Splitter residual is the same factor; Ember ×1.044. One player, one
enemy (eny_0124_kltdcap_hdg027), Mi Fu P5 in both.

**Ruled out:** Mi Fu's kit (World Splitter exact in a27b, d5720); seven
foods; defense (×1.1125 needs DEF ≈ 79.8; 80 gives 1.1111); the level
(DEF 100 at every level); other variants of the template (all share it and
its born buffs; no other log hits it with physical or fire); a modifier in
the stage's DungeonTable entry (indie_hard027_s: paramList null); Ember's
×1.044 as an element resistance (no value fits).

**Found:** the enemy (EnemyTable alias of eny_0124_kltdcap, no attribute
modifiers) has physical resistance 20 (zone 0.8) in the data; the hits
need 0.89, resistance 11. Rossi's fire hits (8, weak) are ×0.890, as if
fire were 11 too (the data: 0).

Round 4, other Hard stages: no Hard-stage pattern. Hard 15
(eny_0058_agdisk_hdg015, data resistances 12): fire fits 12 exactly (233
of 234 hits), physical fits no single value and is one operator per log
(Akekuri in 012a, Alesh in 4e36), and its hits are low, not high; R = 11
gives 0 matches there. hdg005 (eny_0033_lbhunt, physical 0): no value
fits; Estella's hits with few effects match at 0. Control: Tower 15
(klbear, physical 20) peaks sharply at 20 (132 of 132 plain in 458b).

Round 5, Ember: not the source. Her kit, potentials (P3 in both),
talents, weapon (wpn_claym_0006) and gear give no team Physical DMG or
susceptibility; the factor starts at 5.1 s (Mi Fu) and 6.0 s (Rossi),
her first hit at 10.3 s; with her in 7e19 the physical hits are 1.0000.
Mi Fu's and Rossi's ratio is 1.1125–1.1130 whatever their other zones.

**Still possible:**
- An enemy-side physical term of eny_0124_kltdcap_hdg027 only (no other
  log has physical hits on it; 1d91's tower016 variant has none).
- Per-log operator factors on Hard 15 and hdg005 (Akekuri's, Alesh's,
  Estella's buffs), untested. (2026-11-27: Hard 15's two are builds,
  attribute nodes: 012a's Akekuri 0, 4e36's Alesh 2, ×0.9745 on every hit,
  fixture buildOverrides; Estella's hdg005 left.)
- Ember's own ×1.044: her ATK ~6% high in the engine (×0.9386 after the
  ×1.1125); P2's attributes (+3.8% ATK) don't fit. Aurora ×0.655
  (whatever the zones); Purrchena's 99fb level: fixed 2026-12-01 (level 90, one node, P5: the fixture's
  buildOverrides).
- A Hard 27 resistance setting outside the tables we read, or an enemy
  buff giving it (no longer favoured).
- Ember: 1.044 = 1.1125 × 0.9388, her ATK inputs ~6% high (a weapon
  level, nodes) on top of the same term.
- An unlisted team debuff (Physical Susceptibility) or a build input
  common to this player's operators (gear, food: 29 not scanned).
- The two factors (physical ×1.11, all-element ×1.044) being one term in
  different zones.

**Found and fixed (2026-11-23): the enemy's resistance is 11 for every
element the logs have.** A log from another player on the same stage,
parser v59 (game 1.6; the pair is v58, before 1.6), Rossi, Si, Arcane and
Gilberta: fixtures/pending/zmdlogs-207fff414d82.json. Rossi's physical
hits from the first (attack 4 at 4.7 s, no buff) are ×1.112, the same
×1.1125; Si's Cryo and Arcane's and Gilberta's Nature hits are ×0.890
from their first (zone 0.89 for 1.00). Its first check: 0 plain of 342,
damage −12.4%. So not a player's build input, food, a game version or
Ember: the live enemy has resistance 11 where the table (the base
template's, attrTemplateId eny_0124_kltdcap, no attrModifiers) has
physical 20 and 0 for the others. Its two born buffs
(buff_eny_klcommon_mech, buff_eny_0121_klbud_tdcapeye) have no BuffData
file in the data, the likeliest place. Now an enemy fact from the logs
(packages/data/src/enemyFacts.ts `LOGGED_RESISTANCES`: physical, Nature,
Cryo, Heat 11; Electric, which no log has, stays the table's 35).
207f plain 0 → 102. **Builds:** with it Ember's hits are ×0.9389 in
both logs; weapon level 80 alone fits 21 of 21 (2fd9) and 9 of 10 clean
(99fb): a `buildOverrides` in both. Snowshine (chr_0014_aurora) ×0.590:
weapon level 20 fits 14 of 20 clean (its skills [2, 1, 6]): 2fd9's
override. Purrchena (level 1 in 99fb's export, ×2.47): fixed 2026-12-01,
`fit-build --levels` (docs/journal/2026-12-01-05-purrchena-99fb-s-level-and-potential-her-second-events-are.md).

**Still possible:** what sets the 11 (the born buffs; Hard 15's own
template is a uniform 12 and fits). Electric on this enemy (no log).
Snowshine's 6 other clean misfits.

**Found (2026-11-23, fight totals):** the stage also Electrifies the enemy (Arts DMG Taken +0.24, no giver, from
~20 s, renewed about every 20 s, in all three logs): read from the log (enginecheck.ts `stageStatus`); Rossi's fire
hits ×1.18 → plain in 207f. Left in 2fd9: Mi Fu's Crush hits ×1.90 low ("Fight totals" above).

**Next check:** a Hard 27 log with Electric hits (Electric 35 or 11).

## Hard 33's Woodcraft Slugs: eight targets under one id (7b54, 6339)

**Found (2026-11-27): the "slug" is eight slugs.** The logged total of both fights is 9.600 Max HP (the data's
110,060 at level 90), eight slugs of 1.2 each, and the kills (hits capped at the HP left) fall at whole slugs of
damage: 6339 at 1.00 (10.35 s), 3.00 (11.31 s: two at one ms from one uncapped 121,248), 4.46, 5.00, 6.00, 7.00 and
8.00; 7b54 at 2.07 (16.36 s: two at one ms), 3.03, 4.01, 6.57 and 8.00 (48.06 s: two at one ms), one death without a
capped hit (scripts/probes/targets/slugs.ts). One event key at one ms with differing values: 5 times in 6339, 17 in
7b54 (Si's combo slashes 6040 / 6569 / 9853 at 15.60 s). The stage's own text (I18nTextTable_EN, indie_hard033's
dungeonDesc): "They are legion"; a slug burrows and restores its shield stacks, one random slug loses them for good
and its death unshields another. The data's number shield (buff_common_eny_numshield) adds −9999 in the product zone
(a shielded slug's hit deals 0, and the log has no zero hit), zero (buff_common_enemy_numshield_zero) gives 20 SP and
ends the shield buffs by id; the slugs' own buffs (buff_eny_0129_slwood_*: fetched 2026-12-02, read in round 33 above,
"Several targets: the one-sided landings ranked by cause") and their AI (aiconf_eny_0129_slwood_hdg033: in neither
source) weren't in the data then. ZMDLogs lists every slug's debuffs under the one id: 7b54's Laevatain attack 1 at 5.27 and
10.99 s, one listing (Jade Vessel 0.12, Camille's fire Susceptibility 0.07), 1,927 and 1,608 (×1.198 = 1.12 × 1.07:
the second slug had neither). So "debuffs the engine keeps don't act" and the partial purges were other slugs'
debuffs, and 6339's purges at 10.35 and 29.38 s are kills.

**Done:** both fixtures carry `severalTargets` with that evidence (their own scoreboard row with 9c6e, out of the
development means: a reclassification, not a fix); engine assumption `logged-purges` reading `log-kills`
(enginecheck.ts killPurges): in a several-targets fight the replay's enemy sheds the team's debuffs at each kill too.
Measured against `log` (the row's three fights): plain 40.9 → 54.0%, mismatch 34.9 → 27.6%, mean |damage error|
24.5 → 20.0%; 7b54 plain 1 → 65, mismatch 174 → 116, +40.4 → +15.7%; 9c6e plain 200 → 244, per hit 10.3 → 7.9%,
total −20.6 → −24.5% (its second target's log-only share left uncancelled); 6339 plain 114 → 107, −12.6 → −19.8%
(after the 20.37 s kill the next slug had Camille's Susceptibility, 0.12: Laevatain's hits at 23.04–23.64 s read
×1.12 low without it).

**Ruled out:** one enemy with lives or phases (two kills at one ms, a hit's key at two values at one ms); a
damage-scaling shield (the number shield zeroes whole hits); the debuffs' end by the shield or by tag (round 5).

**Done (2026-11-27, per target: docs/journal/2026-11-27-14-several-targets-read-per-target.md):** engine assumption
`several-targets` `targets` (packages/logs targets.ts; docs/design/data.md "Several targets"): each logged hit on a
target (a landing's twins on others, else the alive target its value fits), each target its own enemy-side units, a
kill its own; the fixtures' `atOnce` / `fromStart`. The row (scoreboard): plain 54.1 → 68.5%, mismatch 27.6 → 15.4%,
mean |damage error| 20.0 → 16.1%; 6339 108 → 115 plain, −19.7 → −10.3%; 7b54 65 → 99, +15.7 → +26.8%; 9c6e 244 →
314, −24.5 → −11.3%. Jade Vessel, which the replay's one enemy has from 3.4 s in 7b54, is on one slug only (the
values: every Camille and Laevatain hit at 11–16 s and 27–31 s reads without it).

**Fixed (2026-11-27, docs/journal/2026-11-27-16-twins-on-several-targets.md): the placement's twins.** 7b54's Si
combos: the slashes logged on two or three slugs at one ms took one slot per slug (15.60 s: 2 slashes × 4 slugs
took eight of ten), the final's slot two slugs' slashes, and a second combo was opened for the rest (16.6–17.7 s
replay-only; the same at 47.29 s). Now a batch of alike hits is `targets` hits per landing (targets.ts batchTargets,
logcasts.ts placeWith `batch`; `later`: a third slug's final 125 ms after two slugs'): 7b54 +26.8 → −3.3%, plain
99 → 115. `zmdlogs casts --choices` names each twin's rule; `zmdlogs hits --json` each hit's target.

**What remains one-sided, and why** (`zmdlogs totals <fixture> --kinds`, after the twins; the four fights' one-sided
landings ranked by cause on 2026-12-01: "Several targets: the one-sided landings ranked by cause" above):
- **7b54:** the twins of its 47.2–48.1 s combo (three slugs) are log-only "a landing a teammate's hit's": every slug's
  slash reads ×1.26 high (5445 against 6840: Si's gear set's Yinglung's Edge ×3 and Arcane's Doubles Susceptibility in
  the replay, which the log lists otherwise), so no target's state fits and the gated totals don't copy them
  (`targets-ungated` copies them: 7b54 −3.3 → +21.5%). Not a placement error: the 47 s slashes mismatched as single
  landings before too. Si's 26.47 s burst mark and Laevatain's 38.20 s combo in stretches without a logged hit: hits on
  shielded slugs (0, unlogged).
- **6339 log-only:** (fixed 2026-11-27 below: the 29.26 and 31.62 s kills' Heat, absorbed at the slugs' deaths) Laevatain's
  35.70 s empowered hit (−9.6%): the replay's battle skill at 32.24 s takes the
  unempowered path (its Melting Flame 3 of 4, `--trace-stack chr_0016_laevat:melting_flame`), so its explosion and
  dots at 32.97–34.43 s are replay-only. **Not the move's Heat alone** (2026-11-27, with the move landed): the replay
  now has the 29.67 s move's Heat infliction, but nothing of Laevatain's absorbs it before the cast (her Melting Flame
  comes from her battle skill's explosion, +1, and a controlled Final Strike or finisher absorbing Heat; between the
  24.02 s empowered hit, which used all four, and 33.24 s she lands her combo, an attack 2 and the 31.62 s
  explosion: 0 → 3). Still possible: a Final Strike or finisher of hers on a shielded slug (unlogged), her combo's
  gain. Si's 19.91 s ink hit on two slugs (−11.5%): fixed 2026-12-01
  (docs/journal/2026-12-01-07-hard-33-s-shielded-slugs-si-s-artful-intent-carried-past-its.md: the 10.35 s kill's
  purge had ended her Artful Intent, which her ink phantom carries on). Fixed 2026-11-27: Laevatain's 21.60 s finisher hit_2 (+10.2%, no log
  line) is cut (docs/journal/2026-11-27-19-tail-cuts-what-the-shown-hit-guard-stands-for.md); 6339's total +0.1 →
  −10.4% (after the target-deaths round): what it hid is the log-only side above and the shielded slugs.
- **Fixed 2026-11-27: Camille's `normal_skill_abilityrange`** (6339 ×5, 7b54 ×1: her Vesperwings moving to the next
  target; docs/journal/2026-11-27-17-camille-s-vesperwings-moving-to-the-next-target.md): engine event `targetDeath`,
  kit trigger `vesperwings_move` landed by the replay at each logged move (pinned), its normal_skill events no press,
  the move a battle-skill cast for the team (`vesperwings-move-cast` `battle`). The row plain 70.6 → 71.3%, |damage
  error| 8.3 → 6.3%; 6339 −10.3 → −6.3%, 7b54 −3.3 → −1.2%. **Still possible:** what moved it at 6339's 19.68 s (no
  logged kill within 8 s before; every slug's kill is logged: a burrow?); moves onto shielded slugs (7b54's
  normal_skill event at 19.90 s, 0.31 s after the 19.59 s kill, no hit: a move dealing 0, not made, its debuff and
  cast event missing); the moves' Heat bursts (6339 21.60, 25.57, 33.17 s) fixed by
  Laevatain's absorption at each death (below).
- **9c6e:** its twins are the placement's already (`used` / `value`; the batch rule moves none of its casts); the
  log-only twins whose value fits no target (Typhoeus's Nature bursts on the second Wanderer, 52.80, 79.85, 94.32 s)
  need that target's own inflictions, Corrosion level and Stagger: statuses per target, not a placement error (built
  2026-11-27, below: its T4 hits at 49–52 s now read without Corrosion as values; the 52.80 s burst on T4 still ×1.078
  low and the crit on T2 ×0.55 of its reading, which no status of either target gives: open).

**Fixed 2026-11-27 (docs/journal/2026-11-27-19-target-deaths-laevatain-absorbs-the-dead-slug-s-heat.md): the moves'
Heat bursts and Laevatain's 35.70 s empowered hit.** Laevatain's passive_enemy (abilityEvent 1 on the enemy) absorbs
a dying target's Heat layers as Melting Flame (kit trigger death_absorb), and the replay makes a death at every logged
kill of a fight read per target (replay assumption target-deaths `kills`; Camille's triggers only where her move is
logged). 6339: the 21.60, 25.57, 33.17 s bursts gone (the next slug's Heat is its own), Melting Flame 4 at 32.24 s,
−6.3 → +0.1%; 7b54 Si's 30.50 s burst gone. The row (scoreboard) |damage error| 6.3 → 4.6%. **Ruled out:** a death
ending the replay's enemy's statuses (target-deaths `statuses`, 6339 −5.0%: its 29.26 s Laevatain combo hit needs
Combustion or Corrosion on its slug, which the one enemy's kept 24.03 s Combustion stood for). **Still possible:**
6339's replay-only Combustion ticks at 25.03–28.47 s (the 24.03 s Combustion was its dying slug's) against that combo
hit: the slug it killed at 29.26 s had a Combustion or Corrosion the replay doesn't make (an unlogged reaction on it
shortly before, or the 24.02 s empowered hit's Combustion on a slug shielded then, whose ticks dealt 0); Si's ink
(below).

**Built 2026-11-27 (docs/journal/2026-11-27-20-statuses-per-target-a-second-replay-with-each-landing-on-its.md):
statuses per target** (replay assumption target-statuses `per-target`; docs/design/data.md "Statuses per target"): a
second replay with each logged landing on its first-pass targets, the engine's enemy statuses per target, each kill
its target's death; the check reads a hit at its target's status levels. The row plain 72.1 → 75.6%, mismatch 14.5 →
11.2%, mean |damage error| 7.6 → 10.4% (offsets gone: 6339's dead slug's Combustion ticks, 7b54's 16.36 s twins
now fitting). **Ruled out:** holding each hit to its first-pass target in the second assignment (7b54 plain 151 →
142); the Stagger per target as a lead here (the logged bar is the hit's target's, the twins at one ms share one;
2 Staggered replay landings in the three fights). **Still possible:** 6339's 29.26 s Laevatain combo hit (log-only
since, its `if` needs Combustion or Corrosion on its slug: a status from a landing the log doesn't show, on a slug
shielded at 24.02 s, the empowered hit's explosion reaching it for 0); a twin's second target missing a status its
applier's unlogged landing gave (9c6e 74.47 s: Liino's ultimate on T6 without the log's Electrification; 53.98 s
Ardelia's attack 3 ×1.011 on a Corrosion ramp of another age); 7b54's 36.08–36.84 s Laevatain battle skill over
×1.2–1.3 under per-target (Scorching Heart on from 31.03 s, Melting Flame 4 from her absorption then); a freeze
on a twin's other target (landing.ts: the other target's control event reaches runTriggers after the first target is
current again, so it holds the first one's clock; the three freezes in these fights, 6339 4.53 s, 7b54 3.40 and
29.50 s, are single-target landings with no status on any target, so nothing reads it yet).

**Fixed 2026-11-28 (docs/journal/2026-11-28-01-the-check-s-targets-are-the-replay-s-and-a-freeze-s-run-on.md): 7b54's check targets not
its landings'.** The second assignment numbered its targets afresh, so a candidate `t` was read at the replay's target
`t`, another slug (147 of 210 hits with both, round 21's `≠ landing`). Now a new target takes an id its landing has in
the replay (SECOND_PASS_TARGETS `mapped`: 147 → 55, the rest hits the two assignments put on other slugs from 16.36 s,
Laevatain's 1701 attack 2 read on a slug of its own in the second replay), and the replay is made again on the check's
assignment while it differs (TARGET_REPLAYS: 7b54's third replay gives the same assignment back, 0 of 210). No
verdict moved (the full measure, and the third replay's `--several-targets`): 7b54 reads no Corrosion,
Electrification or Breach (its only reaction status Combustion, a dot), so atItsTarget's per-target levels were
nothing there; the ids decide only which replay target a candidate is read at. 7b54 |damage error| 4.0 → 2.8% (the
row 10.4 → 10.0%) from the third replay's landings on their slugs. **Ruled out:** a freeze per target as a lead
here (rampRunsOn and statusesRunOn run on every target it held since, verdict-neutral: no target has a status at
any of the three freezes).

**Still possible / left:** the other
listeners on a target's death (BuffData abilityEvent 1 on a buff on the target): Arcane's
buff_chr_0032_lizhiyan_combo_skill_spell_vulnerable has every action disabled (no early seal finisher: nothing to
build), Typhoeus's combo_trigger_combo none; Si's buff_chr_0036_jsspsi_xianjing_inkhurteffect (kill_damage × rate into
EntityBB_ink_damage, then an ink phantom entity with linkline carrying her Artful Intent's time left, and the battle
skill's slot set to Final Stroke) is built as far as the logs read it (2026-12-01: the Artful Intent outlives the
kill's purge, targets.ts carriedPastKill; the phantom's Inksoul given at the death, which would spare the Initial
Stroke's 15 SP, and its record are not); Zhuang Fangyi's normal_skill_trigger_sword_tar, Seraph's
finishball, Tangtang's ultskill_buff, Yvonne's ultimate are in no several-targets fight; a landing
on a shielded slug as "there, 0 damage, no infliction, buffs applied" (6339 14.09 s: Camille's Vesperwings reached
the next slug, her weapon's Heat DMG, which needs an infliction, didn't; `targets-gaps-away` measured 6339 plain +1,
total −2.3 points). Built 2026-12-01 as a target, not a span: replay assumption shielded-targets `casts` (a whole
unlogged cast on targets.ts SHIELDED_TARGET in the replay with the statuses per target, its statuses there its own,
its kit buffs and SP as anywhere; default `none` while 7b54's gated twins need its replay-only to offset them: "Several
targets: the one-sided landings ranked by cause" above). Si's 10.91–18.40 s presses in 6339 were the kill's purge
of her Artful Intent, not shielded presses. Not a kit or timing question: such logs are to be avoided for kit work.

## Liino's battle-skill presses during Vocalist Stance (every Liino log)

**Shows:** a press every 3–4 s, no hits; the stance and its volleys go on.
Replayed as presses: 1d91 +113%, 1cd1 +96%, a7a7 +59% for Liino.

**Ruled out:** replaying them as full battle skills (60 projectiles the
log hasn't); players pressing every 3–4 s (the owner, who plays her,
2026-11-13: a press in the stance is rare); a beat re-opening or
refreshing her volley window (the data: spelllnfliction_check and
_extraattack are clips of the battle skill's own action, frames 45–1691,
created once per cast; the beats, normalskill_music_damage's soundwave
launches, and normalskill_music_tag create neither; extraattack's 10 s
interval is per instance, so only a real cast restarts it); the teammates'
losses when the events were skipped (a7a7 322 → 261 plain) being Liino's:
the recasts drained the team's SP, so Arcane's press at 37415 ms, 3.1 s
before the battle skill placed from its hits at 40523 ms (351 ms later in
the world's time, across two ultimates' stops), couldn't start and wasn't
made; skipped, the SP was there and it was made as a second cast, landing
a Corrosion at 39.4 s the log hasn't. A logged cast now matches a placed
one within 2.5 s of the world's time (worldMs), which also removes e82d's
extra Arcane touch.

**Done (2026-11-13):** they are the stance's beats (the owner): the kit's
vocalist_stance has `ticksLoggedAs` its battle skill, and the replay reads
such an event while its own stance is on as a beat: no cast, no SP; the
beat comes at the event (a tick due within half an interval is held to
it or brought to it; the next comes 3 s on), since bdf2, 0eef, d774 and
4bfc list one more layer of her weapon's heal ATK on teammates after each
event. Liino's damage error: 1d91 +113 → +2%, 1cd1 +96 → +27%, a7a7 +58 →
+2%, 8318 +230 → −7%, 4bfe +121 → +7%, 7910 +31 → −7%; teammates
unchanged but 1d91 (Typhoeus 162 → 152 plain, Arcane 63 → 51, Ardelia
3 → 4).

**Still possible:** 1d91's damage wants one more heal than the beats give:
Arcane's hits fit 2 weapon layers at 5940 ms (a heal near 5.9 s, before
the event at 6255) and 3 from 6797 to 10024 ms (another after it); 1d91
lists none of Liino's buffs, so only the damage tells; the recast reading
gave both (its own tick, then the recast's). A heal at the cast besides
the first beat (the data's unused normal_skill_projhit_health heals the
team) would fit 1d91 but not bdf2's or 0eef's listing (one layer after
the cast). A real End Stance press in a stance is read as a beat (rare,
the owner).

**Next check:** in-game test 103 (a) only (End Stance); 1d91's extra heal
if another log without Liino's buffs listed shows it.

## Liino's stance ATK ends early in 0eef and 1cd1 (the 5 s linger)

**Settled 2026-11-27: there is no linger** (its CreateBuffAction is disabled in the data; "Zhuang Fangyi's and Liino's
mismatches (2026-11-27)" above). 0eef's ATK going at 8.74 s fits a stance that ended without one.

**Shows:** the team ATK of Vocalist Stance leaves teammates' hits long
before the stance's 60 s, with no End Stance in the log (no log has one):
0eef at 8739 ms (cast ~760 ms; beats at 760 and 4187 only, her combo at
7570), and the next teammates' hits are ×0.934 of the engine's (it keeps
the stance, or its 5 s linger); 1cd1 at 34388 ms (last beat 34285; her
ultimate events at 37948 and 41265), and from +4.6 s on Typhoeus ×0.917
and Arcane ×0.839 of the engine's, with no Liino ATK listed.

**Ruled out:** players cancelling and recasting the stance for its ATK
(the owner's point, 2026-11-13: no log has an End Stance; the logged
"presses" are beats). The data's linger (`finish_duration` 5 s) doesn't
add to a new stance's ATK, so there's nothing to gain from it.

**Ruled out (also):** her combo ending the stance (its description: it
doesn't cancel the stance, the owner 2026-11-13; the kit resumes it).

**Found (haiku, 2026-11-13):** 1cd1's stance ends at her ultimate (cast
37948 ms, its projectiles 38725–39580 are real damage; the ultimate leaves
no linger), so the ATK going at 37974 fits. But Cosmovoice's ATK and Amp
never show on anyone (no beats either; dbae logs them, same parser), and
teammates' hits are a steady ×0.917 / ×0.838, as without them. Both
endings come in the fight's last seconds: 0eef ends at 10030 ms (ATK gone
1.3 s before), 1cd1 at 42702 ms (4.7 s after). The ATK auras are team-wide
(AuraAction auraType 1, no radius; only her talent's shelter has 5.5–6 m),
so distance isn't it.

**Found (sonnet + check, 2026-11-13):** no end-of-fight effect (last-5 s
mismatch rate 34%, as elsewhere). The real pattern: Cosmovoice's buffs
(team ATK buff_chr_0035_liino_atkup; Amp logged as
buff_common_affixes_enhance_natural / _pulse) are on teammates' hits after
her ultimate in 4bfe, 7b4e, 4bfc, d774, dbae and on none in 1cd1, 1d91,
a7a7, c6d8, d9e5 (19–80 teammates' hits each in the 2.6–15 s after). Not
Vocalist being on at the cast (4bfc: on before, buffs after; 1cd1, a7a7:
on before, none after). The engine gives them in every log.

**Found (sonnet, 2026-11-13): mostly the log's listing.** In a7a7 and
c6d8 teammates' hits after the ultimate match the engine plainly with
Cosmovoice's buffs (a7a7 Arcane 27/29, c6d8 Zhuang Fangyi 20/24): the
damage has them, the listing drops them (and Vocalist's ATK with them at
the cast). 1d91: a standing offset before and after (Arcane ×0.894 /
×0.929), not a loss at the ultimate. d9e5 (the one log of parser v58):
teammates ×1.14 before and after. Only **1cd1** lacks something in the
damage: ×0.917 / ×0.838 from 39036 ms, with Cosmovoice's Amp seemingly in
it (with Amp 7839, without 5217, logged 7187), so about the ATK, though
Arcane's ×0.838 is below what +0.16 ATK alone explains (≥ 0.862).

**Ruled out (also):** her ultimate cut short (she casts only its own
events after it in all 10 logs); who's controlled; potential, skill
levels, weapon, enemy; the beats. The engine stays as it is for a7a7,
c6d8, 1d91.

**Still possible:** for 1cd1 (P5, fight ends 4.7 s later): a real loss of
the ATK (or part of the Amp); its weapon layers (up to 11 on Typhoeus,
see the next entry) changing at the ultimate; for 0eef: Liino down or off
the field (HP and swaps aren't logged); the log dropping Liino's buffs
from the listing when her ultimate replaces Vocalist (a7a7, c6d8, 1cd1,
1d91); whether the 5 s linger
exists (0eef: if End Stance-like, the ATK went at once, against it; no
other log has teammates' hits in the 5 s after a stance's end); why the
engine still has Liino ATK in 1cd1 after 39 s.

**Next check:** 1cd1 together with the weapon-layer entry below (its
Typhoeus carries 11 layers just before); 0eef none planned.

## Liino's weapon: more than 4 layers listed on one teammate (test 25)

**Shows:** buff_wpn_lance_0014_damageup listed up to 11–13 times on one
hit (1cd1's Typhoeus 3–11, a7a7's Arcane up to 10).

**Settled (haiku + check, 2026-11-13): the damage fits the cap of 4,
the listing over-counts.** 18 Liino logs, ~4,500 teammates' hits where the
engine has 4 layers: those listed with 8–12 still match the engine
exactly at the same rate as those listed with 0–4 (e.g. listed 9: 118 of
238; listed 3: 360 of 691); 11 real layers would put them ~20% higher.
Log/engine ratios peak at 1.00, no peak at more layers. The cap is per
recipient, shared by every heal source (per-source caps would show steps
past 4; none). Rises come within 4 s of her heals, expiry 20 s after
(median 19.9 s). The listing errs the other way too: 1d91 lists none and
fits 4; Ardelia lists 1 in 1cd1 and fits 4. (On 2026-11-13 the lead read
1cd1's fallback matches as support for 11 layers: wrong, a coincidence of
the log's other listed buffs.) Other stackingType-11 buffs (wpn_sword_0012,
cap 2) are listed up to 12 times too: a log habit.

**Ruled out:** the listed count in the damage; the buff's own default cap
(2); a cap of 4 per heal source.

**Re-checked by value (2026-11-27, the Liino round):** 19 Liino logs, 6,500
teammates' hits listing 1–13 entries (scripts/probes/kits/liino-medicant-layers.ts over `zmdlogs hits --json`:
logged ÷ the primary reading, which reads min(entries, 4), turned into layers
with the hit's ATK zone): every count reads as min(entries, 4), about 90%
within 0.3% at each (entries 9: 369 of 412 imply 4, 2 imply 9; entries
5–13: 3,097 of 3,434 imply exactly 4). Entries whose `since` is 20–35 s
before the hit still count (60 of 71 hits whose only entry is that old imply
one layer): the buff clock's holds, not a 20 s life from `since`. The listing
under-counts too: 9847's Avywenna at 57.64, 63.04 and 64.75 s lists 0, 2, 3
entries where the damage has 2, 3 and 4 (the replay's 4 gives 64.75 s's 11
lance-back hits exactly, 115,108; the ×1.033 the 2026-11-27 build round saw);
65.63 s lists 4, plain. So no kit change: 4 per recipient stands.
**Overheals give a layer (2026-11-27; in-game test 25 decided):** Liino's
stance heals before a fight's first logged hit, when nobody has been hit
(1cd1 three by 11.0 s: Typhoeus and Arcane a layer at each, 3 on Typhoeus's
hits from 11.95 s by value; 9c6e Typhoeus 2 by 8.5 s, by value; 9847, c6d8,
8318, multi-target 4bfe listed). A teammate a heal misses there misses it at
full HP as well (1cd1's Ardelia 1 of 3, 4bfe's Arcane 1 of 4 listed, 9847's
Gilberta none to 20 s and c6d8's Arcane none to 25 s by value): the
soundwave's reach (its projectiles: the data's tables don't give their
targeting; positions aren't logged), not HP (scripts/probes/kits/liino-opening-layers.ts).

**Still possible (not the weapon):** 1cd1's team-wide step at 24.0–24.6 s
(×0.936 → ×0.820 for Ardelia, Arcane, Typhoeus alike) and Typhoeus ×0.820
→ ×0.917 at 39.0 s; the engine giving Typhoeus's ultimate hits no layers
(37974, 41265 ms); c6d8's engine values ×10 off on every hit.

**1d91's Ardelia (2026-11-18): her layers come slower than the engine's.**
118 of her 130 hits mismatch, all with the engine's Liino stance ATK and
4 Medicant layers (the log lists none of Liino's buffs there). Her first
hit (6.0 s, 1 layer) is exact; the ATK% her later hits need with every
other zone the engine's (scratch: logged ÷ reading × the reading's ATK
÷ her panel's): +0.156 to 18 s (stance + 1 layer: the same 5287 at 12.0 and
16.6 s, while the engine goes to 3 and 4 layers), +0.100 at 23–32 s (stance
only: the layer ran out at 20 s), +0.212, +0.268 at 35–49 s, +0.324 (4
layers) from 51 s. Typhoeus fits 4 from 10 s and Arcane from 17 s (both
had more than the engine before), Arcane fewer again at 53–70 s
(×0.965 → ×0.893). So the heals reach the three at different times.

**Ruled out (1d91's Ardelia):** her build (the hit at 6.0 s is exact; the
pattern follows the layers, not a factor).

**Still possible (1d91's Ardelia):** the stance's heal being the
soundwave projectile's area (normal_skill_soundwave_projhit, an AOE
HealAction): teammates out of its reach get no heal and no layer (not
modelled: positions). **Ruled out (2026-11-27):** a heal on a teammate at
full HP giving none (heals before the fight's first hit give layers; the
paragraph above). The reach is the one left, and the logs show it in
other fights too (9847's Gilberta, c6d8's Arcane): a simulation that gives
every teammate a layer at every heal over-counts for those out of reach,
which no log input can predict.

**Next check:** 1cd1's step at 24 s (sonnet); the log check's fallback
should not trust stackingType-11 listings' counts; whether other logs
without Liino's buffs listed show a teammate's layers lagging like
1d91's Ardelia.

## Ardelia's Wooly Party: a random hit count (test 96)

**Shows:** 7 sheep hits in 4e36 and 3 in c3c7 (her only ultimates that
hit in our logs), against the engine's 11 below P3 (14 from P3), which
assumed the 0.3 s per-enemy cap is always reached (until 2026-11-13).

**Done (2026-11-13):** the count below is now the kit's (`landedCount` on
the sheep hit; docs/design/damage.md "Damage distributions"): expected crits deal
each planned landing's damage and Stagger × E[N] / L (6.1 / 11, 8.6 / 14),
the distribution counts a cast's sheep as a random sum, rolled crits draw
the count (stream `landed`) and land that many at random. The example went
from 152,724 to 114,744 (the mean; standard deviation 17,650; 5–95%
≈ 83,975–142,039). Log replays land the sheep the log shows and drop
the cast's other planned landings (2026-11-14, below). Left: the Stagger
at E[N] / L is an expected value of a
threshold effect (Stagger nodes), and every planned landing still fires a
hit event at expected crits (a trigger on her ultimate's hits, from gear or
a teammate, would fire 11 / 14 times, not N).

**Ruled out:** a fixed count: the sheep fly at random, not aimed (the
owner, 2026-11-13), so the count varies cast to cast.

**Counted (2026-11-13):** 21 ultimates in 18 more ZMDLogs battles
(screened from her profile, not imported; IDs in the session's scratch
folder) and our 2 logs, sheep hits on the main target per cast:
- below P3 (engine 11): 2, 3, 3, 4, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9: mean
  6.1, median 6.5, never 10 or 11 (×0.55 of the engine);
- from P3 (engine 14): 4, 8, 8, 9, 10, 10, 11: mean 8.6 (×0.61).
One more cast (Hard 32, several enemies, potential not exported) hit
nothing. Hits on one enemy are 0.2–0.45 s apart (the 0.3 s cap, roughly),
spread over 2–6 s; towers 15/16 (large bosses) and smaller enemies alike.

**Still possible:** enemy size mattering (too few casts per enemy to
tell); the counts being a small sample (14 and 7 casts).

**Impact:** small. She's a support (the owner): teams run her for her
effects on others, not her own damage. What it can move: the search
valuing her ultimate's damage too high and timing it for that rather than
for her support.

**Next check:** more Ardelia ultimates (logs to import, or the owner's
counts); low priority.

**Her own damage in the log replays (opus, 2026-11-14):** a sonnet
diagnosis found her per-log errors (5082 +204%, af7b +158%, 4e36 +199%,
c3c7 +70%, 9c6e +57%) to be the log check's, not the engine's. Verified
and fixed, three log-check problems and one fixture problem:
- *One ultimate placed as several casts.* The sheep fly at random, so
  they miss their slots' frames; a cast placed from them was superseded by
  any later cast of hers (her combo's misplaced bomb in 5082, an attack 3
  in af7b), and distinctCasts didn't merge casts from one key: 3 casts in
  5082, 4 in af7b, 14 sheep each. Now an ultimate isn't cast again within
  its action (joins.ts `sameUltimateRule`, and distinctCasts merges an
  ultimate's casts from one key).
- *Her combo's bomb split from its projectile across time stops* (5082:
  6.4 s apart across Yvonne's ultimate and her own; 9c6e: two bombs at one
  time, the second at half, another enemy's). Now joinable and choose's
  window count world time, every stop but the cast's own; the placement
  also takes the stops of logged cast events nothing placed is near
  (Yvonne's hitless ultimate). Fixed on the way: 0c14 and 489c Wulfgard's
  combo 2 ticks across a stop (an extra combo each; 489c's combo 3 perfect
  hit is placed as combo 3 again: choose takes the latest cast whose
  windows list the step), 9a80 −23.6 → −17.3%.
- *Every planned sheep landed in the replay* (11 / 14 per cast, the log
  2–11). Now replayCast drops a landedCount hit's planned landings the log
  doesn't show.
- *Build inputs* (fixtures): 4e36's weapon at level 1 with no attribute
  node (her buff-free combo projectile ×0.4075; 128 of 130 hits match,
  none before), c3c7's at 60 with none (143 of 164 non-crit hits exact;
  its logged skill level 7 needs the third breakthrough, at 60, which
  rules out 56 with 2 nodes).
Ardelia's error: 5082 −8.4%, af7b −5.3%, 9c6e +9.8%, 4e36 +0.6%, c3c7
+4.8%, 791 −13.7 → −27.4%, 1cd1 and 1d91 unchanged. Some fights' totals
fall where her extra landings had hidden others' shortfalls: 5082 +6.8 →
−21.5% (Yvonne −4.2 → −22.9%: the extra combo and ultimates had covered
her), 791 −11.3 → −18.4%.

**Ruled out:** Ardelia's second "ultimate" event ~3 s after the first
(5082 +3065 ms, 4e36 +3073, c3c7 +2934, af7b +3417, 9c6e and 791 a third
~3.1 s later) as another cast: no sheep group of its own follows, and the
log repeats ultimate events while one lasts (Liino's every ~3.5 s of
Cosmovoice, 2026-11-12). Not chosen: dropping placed casts without a
logged cast event (fixtures without `casts` can't, and Si's Final Stroke
is never logged).

**Still possible:**
- 791: all 8 of her mismatches are sheep at ×1.407 the engine's reading
  (176,418 logged): a missing multiplier on her ultimate there (its cast
  is placed from the first sheep, 59235 ms, the log's ultimate events are
  at 55120 / 59235 / 62299 ms: an earlier cast whose sheep all missed, or
  buffs timed to the cast), or a debuff.
- Her ultimate's cast placed ~0.4–1.4 s late (2700 ms before the first
  logged sheep, which flies first): its time stop and buffs land late for
  others' hits.
- The build-offset report (`buildOffsets`) missing such cases: ATK buffs
  with flat parts move an operator's ratio from hit to hit (4e36: ×0.34 /
  0.46 / 0.53 at the assumed build), so no 75% sit within ±0.003 of one
  ratio. A robust search would replay each candidate build (~0.7 s each)
  and count exact readings; and the logged weapon skill levels bound the
  weapon's breakthrough, so its level (WeaponBreakThroughTemplateTable's
  skillLevelBounds, not in the loaded data yet). Not done.
- 4e36's remaining 79 log-listing matches: Alesh's weapon ATK layers
  (wpn_sword_0012_atk_up) differ between the replay and the log
  (instances log 1 / replay 2 at 12–19 s), and his potential-3 ATK.

## db87: ×1.3 on Laevatain's hits under her sword buff

**Shows:** the 8 Laevatain hits carrying buff_wpn_sword_0006_valid
(listed 1.2) are ×1.30 of the engine's in both readings of her battle
skill (test 20); her two hits without it match exactly; e989 lists the
buff at 2.1 and fits exactly.

**Ruled out:** her battle skill's multipliers (both readings carry it).

**Found (2026-11-26): not the sword buff, the Link.** All eleven of
db87's normal_skill_during_ult hits are ×1.3000 = Link (1) on a battle
skill (Camille's combos give the team one stack). The log records her four
Twilight presses as `normal_skill` cast events; the replay made each as a
cast of its own besides the placed during-ult cast: a forced normal_skill
(its explosion and ticks replay-only, 3.6% of the fight) that took the
Link stack. Now such an event is the placed cast of its button's other
variant (logcasts.ts `buttonVariants`, castassembly.ts `variantCastOf`;
the placement times the cast from it, so the 27.13 s press comes before
Si's ultimate and takes the stack): db87 −6.0 → −1.2%, plain 208 → 228.
**Left:** 55.31 s extra ×1.435 (×1.3 × 1.104); 9c0b's three during-ult
hits ×1/1.3 (the replay gives them the Link that Arcane's ultimate takes
in the game: Camille's Hunter Pursuit at 12.70 s is placed with its first
logged landing as `hit` where its values say hit_2 to hit_4, so its frame-70
Link comes after Arcane's ultimate press: slots by value); f879's 94.7–96.2 s
dots ×1/1.3 (a Link the game's cast didn't carry, not traced).

## Ink Melt logs (round five): Combustion ticks, a stage factor, Si's late combo buffs

**Shows (sonnet diagnosis, 2026-11-15):** Wulfgard's kit and weapons fit
(implied scales exact); the four new development logs' "0 plain" were
build offsets the export omits (fixed in the fixtures: c83c Si's Jade
Vessel third skill 9 and 0 nodes, c7790 and 8915 Wulfgard weapon 81,
f879 Wulfgard weapon 80, f978 Si 1 node, 8915 Liino weapon 80). Left:
- **Combustion ticks: fixed (2026-11-15).** c7790's Wulfgard ticks
  ×2.2223 = 1.448 × 2.2962/1.4962: the snapshot was taken before the
  `beforeDamage` triggers on the Combustion's own reaction (Hot Work +0.5,
  Scorching Fangs +0.3, Rational Farewell ATK +0.448). Now retaken after
  them (combat-mechanics §3.3); the log check reads the application hit's
  boundary buffs that its ticks list. The reaction's own hit takes the new
  ATK but not the new Heat DMG (7 of 7 hits in c7790 and 4e36; one where
  Hot Work was still active from his ultimate, 22472, keeps it):
  combat-mechanics §3.2. c7790 Wulfgard 6 → 0 mismatches, 56 → 63 plain,
  simulated total +5.9% → +2.2%. Left of the tick problems (none worse):
  - f879: 4 ticks at 71–83 s ×0.83–0.95 (was 10, ×0.83–1.14) and the
    Heat burst at 105.5 s ×0.84.
  - 458b: the re-snapshot pattern (×1.28 / ×1.18 at 88–94 s after a Heat
    infliction on a burning enemy; the tick before's side, fixed 2026-11-23 below), Wulfgard's ticks at 162–164 s ×1.91
    and 227–234 s ×1.49–1.62 (were ×2.33 and ×1.82–1.97).
  - db87: ×1.4353 ticks at 37.5, 47.4, 49.3 s and ×0.7353 at 50.7–53.7 s
    (the ratio's inverse: as if the snapshots of two Combustions were
    swapped), unchanged.
  - 4e36 (not a development log): Wulfgard's first Combustion's ticks
    ×1.1315 (were ×1.84), at 65.5 s ×1.36.
  - c7790: the engine ticks 10 times in 22.5–32.1 s where the log has 7
    (and 3 against 2 at 63.7 s); the log's ticks there are 1.5–2.6 s
    apart.
- **8915's stage:** fixed (the fixture's stageFactors) —
  docs/journal/2026-11-26-15-arcane-s-mismatches-a-stage-s-damage-factor-from-the-fixture.md.
- **c83c Si's combo from ~55 s: now only the Yinglung stack count
  (2026-11-18).** The +21% is gone (consumed buffs end at their cast's
  last hit, 2026-11-14): her combos at 55.6, 82.8 and 98.4 s are ×0.9494,
  ×1.0528, ×0.9518 = exactly one Edge layer (0.2 of DMG 3.95 / 3.79 /
  4.15) fewer, more, fewer than the engine's 2, 2, 3 (scratch edge fit on
  `zmdlogs hits --json`; Jade Vessel's 0.7 and the P2 ATK the engine has
  fit). Her first combo (9.5 s) wants one more too (engine 2). Which casts
  count: "Type 50 Yinglung's Edge" below (2026-11-22: all five fit there
  with her first press after her battle skill counting and her other
  hitless presses not; the engine's replay doesn't make those presses).
- **f978 Ardelia: found (2026-11-18).** Her weapon at level 60 (the third
  breakthrough's cap; c3c7's is at 60 too): `efsim zmdlogs fit-build`
  fits 107 of 139 hits, all 55 clean ones (0 as exported); the earlier
  "no pair fits exactly" read the ATK ratio alone (×0.81663 against
  ×0.8167, inside the hits' rounding). Fixture `buildOverrides`; f978
  plain 258 → 365, mismatches 139 → 2.
- **f879**: Wulfgard's late hits (104–126 s) ×1.06–1.10 with many
  Camille talent-1 stacks listed; Laevatain −8.3% (−9.1% before the
  Combustion snapshot fix) not diagnosed.

**Ruled out:** Wulfgard's kit (scales, frames, extra shot, talent,
potential), his weapons pistol_0004 and 0009, enemy level/DEF, food and a
fight-wide factor for c83c, c7790, f879, f978. For the ticks left: the
buffs a Combustion's own application creates (in the snapshot now).

**458b (2026-11-23): found and fixed (ticks and layers).** Wulfgard's ticks read 1917 (79.33, 82.33 s), 2493 at
85.70 s (the Stagger's ×1.3 only, though Akekuri's ATK, +0.28 as the engine counts it, came at 84.37 s), 3190 at
86.69 and 88.33 s (with it: ×1.2796 = 1.28), 2941 from 89.34 s (×1.18: her potential's +0.10 gone by the 88.33 s
listing); at 230.62 s 3190 though its own listing lacks the +0.10 (the 229.58 s one has it). Each tick deals with the
owner's attacker side as it was at the tick before: the snapshot is taken again at every tick for the next (engine
assumption `combustion-snapshot`, `last-tick`; situation.ts `retakeTickSnapshots`; combat-mechanics §3.3). Across
the 21 Combustion logs 52 ticks plain that weren't, 1 the other way (f978 23.68 s: the replay has no tick near the
log's 22.62 s one, so its tick before is another). Left in 458b: 86.69 s (×1.28, the replay's tick before comes
before Akekuri's ultimate in its timing), 227.60 s (×1.49, a first tick). **458b's damage 6.1 → 7.5% isn't the
ticks:** the snapshots' history puts it at 74bc686 (Si's strokes merged onto the placed holds), all in Laevatain's
total (9.0 → 11.3%; Wulfgard −0.1%); this fix moves 458b 7.8 → 7.9%. **Traced and fixed (2026-11-23, remaining leads):**
74bc686 made her enhanced battle skills at 92.9–94.3 s right (70,033 / 78,522 / 225,834 → the logged 91,043 / 102,079 /
293,585), which took away an under-prediction that had hidden two replay-only landings: her finisher's hit_2 at
156.93 s (225,802) and 223.27 s (281,334), which the log never shows. The replay kept the finisher's hits because her
ultimate (156.27 s, 223.17 s) came inside the finisher's disable-cast buff (frames 0–42), which held every cast. Every
logged ultimate inside a finisher's frames cut it (458b ×2; d572 121.89 s, Rossi's placed from its own hits 17 frames
into hers, whose window runs to 65: neither her frame-15 hit nor hit_2 logged): engine assumption `finisher-ultimate`,
`cuts` (timing.ts afterCantCast; SkillTiming channels' `finisher`). 458b damage 8.0 → 0.8%, d572 4.2 → 2.1%; teams
unchanged. 6339's missing hit_2 (Laevatain at 21.60 s, no own cast before 22.31 s) is something else: open.

**Still possible (ticks left):** which Combustion a logged tick belongs to where two overlap (db87's swapped ratios);
ticks the log drops or the engine adds under time stops (c7790's 7 against 10); 4e36's Wulfgard ticks (×1.1315 with
the application's side, ×0.954 with the tick before's: between); 0c14's and 489c's Rossi ticks, c83c's Laevatain.

**Check improvement:** the build-offset line only reads hits with
`crit === false`; Si's hits there have crit null, so no offset was
reported. Weapon skill levels could be inferred from logged weapon-buff
values (c83c's 0.21). Done in part (2026-11-18): `efsim zmdlogs
fit-build` scores attribute nodes, weapon level and food on every landed
kit hit (crit null tried both ways) by the recomputed reading, foods' DMG
lines too; its fits go into a fixture's `buildOverrides` with the counts
(docs/design/data.md, the log check's rule). Left: the weapon level's
bound from its logged skill levels (WeaponBreakThroughTemplateTable isn't
loaded), weapon skill levels and gear artifice as candidates.

## Akekuri: her SP grants and the buffs they make (5 logs, 2026-11-28)

**Fixed earlier:** 012a's Thermite team ATK too early (teammates' Link gives no layer, `fromSelf`, 2026-11-14) and
its ×0.89 on her own hits (attribute nodes 0, a fixture buildOverride: docs/journal/2026-11-23-11-fight-totals-2-an-all-fights-view-kills-from-capped-hits.md).
Her combo's SP after its pinned landings (8056 76.98 s, 1a77 80.35 s, 458b 127.5 / 197.6 s: ×1.262 on the combo,
the Frontiers DMG and a Positive Feedback layer missing) fixed 2026-11-28 (the SP on the landings, before their
damage: docs/journal/2026-11-28-03-estella-and-akekuri-logs-four-imports-a-stage-variant-s-rank.md).

**Shows (8056, 2026-11-28):** her first ultimate (cast event 17.06 s) makes one SP grant's buffs in the log, at
+0.10 s (Frontiers, OBJ Edge of Lightness, Positive Feedback, all listed from 17.17 s), where the replay makes three
(17.27, 18.33, 19.20 s); her basic attacks at 25.0–30.2 s are ×0.862 the engine's (7 mismatches, the extra Positive
Feedback layers' ATK), the teammates' Heat hits there fall off with the two missing OBJ Edge layers. Her other two
ultimates in 8056 and all three in 458b show three grants each (1a77 and 012a have none).

**Ruled out:** a target the flares need (the ultimate's three ObtainCostActions, frames 59, 86, 119, have no
condition: `efsim gamedata tree chr_0019_karin_ultimate_skill`); a cut ultimate (both missing grants are before its
exclusiveFrame 150, and nothing of hers is logged until 25.0 s); the trigger's timing (every buff her SP makes is
missing, not late).

**Ruled out (2026-12-21, in-game test 112 by the owner's rule):** a grant at full SP that gives no "recovers SP"
event: every trigger fires on the event that applies its thing, whether or not the resource changes anything, so the
engine's reading stands and 458b's 22 capped firings agree. What follows is the earlier reasoning, kept for its
probe.

**Was possible:** a grant that recovers nothing at full SP gives no "recovers SP" event (abilityEvent 142): the
replay's SP is 284 before the second grant and 300 before the third, and it is known to run short of the game's
("Team SP" below), so the game may have been at 300 for both; against it, 22 firings of such triggers where the
replay is at 300 and the log shows the buff (458b's third ultimate, 227.5–229.5 s, all three), each only as good as
the replay's SP (scripts/probes/sp/spcap.ts: replay firings against the log's starts of Thermite's, OBJ Edge's and Frontiers'
buffs, with the replay's SP; 54 replay-only firings in all, 11 at the cap). In-game test 112 decides it.
2026-11-28 ("Team SP"): the replay's SP is a lower bound of the game's where the replay makes no spend and no grant
the game didn't (its own SP runs short, never over); with that, a firing at the replay's cap is at the game's too,
and 458b's three (the buffs shown) say a grant at full SP counts, 8056's 17.06 s (one of three shown) that it
doesn't. 458b's team (no Purrchena) had none of the spends the round removed, so the two still disagree: test 112.

**Still possible for 8056's 17.06 s:** an export gap (the second and third grants' buffs made but not listed: check by
damage, `zmdlogs clock --kit-buff <owner:id> 8056 --by-damage` on Positive Feedback, as CLAUDE.md asks before calling
a buff absent), or a flare that missed (each flare's ObtainCostAction needs no target, ruled out above, but a flare
the game never spawned would give nothing). The 11 capped replay-only firings (a9d7 Pogranichnik 92.6, 200.6, 211.1,
244.8 s; 458b 88.2, 88.9 s; a9d7 Alesh 209.4 s) are then not explained by the cap either.

## Type 50 Yinglung's Edge: how many stacks a combo gets (Estella, Si)

**Data (`efsim gamedata tree buff_equipsuit_atk_02`, `_aruadetect`,
`_addcombodamage`):** the wearer's aura puts a detector on every team
member (no stackingSettings: each wearer's aura its own); a member's own
battle-skill cast (ability event 30, CheckSkillType [2]) adds a layer to
the aura's source, the wearer (stackingType 2, max `max_stack` 3,
lifeType 1, no duration); the wearer's combo cast ([6]) turns the layers
into a one-cast +0.2 × layers (CheckSkillCastId) and finishes them all.
`finishWithNextSkillIfNotInherited` is on every CreateBuff in the data
(Estella's batch notes), so it decides nothing. The log never lists the
buff.

**The test (2026-11-22, the hypothesis brief):** for every combo of a
wearer in the development logs (Si in 26 logs, Estella in a27b, ad7f,
a9d7, Chen in 7e19, a9d7, Bounda in abfd), the layers its damage implies:
per combo hit, the DMG bonus the log's own reading lacks (every listed
buff as listed, the unlisted consumed ones out: Edge and Jade Vessel's
next-combo 0.3–0.7, not a multiple of 0.2, so the two separate) and the
same from the replay's reading; a combo is decided when a reading's
median over its hits sits within 0.05 layer of a count (two exact
readings that differ leave it open). Decided: 68 Si and Bounda combos.
Left out with their non-Edge causes: a9d7 (then a factor on every
operator: its team's food, fixed 2026-11-24), 8915 to 86.8 s (the stage's shields), 7b54's split combos,
7e19's Chen (the readings disagree), 4e36 11.6, 9c0b 71.5 (two exact
readings: the replay's ATK buff and one layer, or neither and two), 489c
50.5, a7a7 45.4; Estella's five single-hit combos (the Razorhorn ATK on
that hit was fitted on the same hits: two unknowns, one hit). Each
hypothesis is a rule on the log's casts (`zmdlogs instances`: placed
casts and cast events; Laevatain's event and her during-ultimate hits
one press; Last Rite's battle skill from her phantom's keys), scored
exact / first-combo lower bound (layers from before the log may add) /
wrong, of 68. Scripts: scripts/probes/edge/ (edge-export.ts, edge-score.py);
edge-search.py stayed in that session's scratch.

| Hypothesis | Exact | Lower | Wrong |
|---|---|---|---|
| H0 the engine's replay (base 1ab4647) | 52 | 4 | 12 |
| H1 every logged battle cast and cast event, anyone | 58 | 0 | 10 |
| H2 only casts with a battle-skill hit | 41 | 9 | 18 |
| H3 H1 without Si's hitless presses | 55 | 4 | 9 |
| H4 H3 + every ultimate | 41 | 4 | 23 |
| H5 the wearer's own casts only (not the set text, not the aura) | 6 | 23 | 39 |
| H6 teammates' casts only | 27 | 20 | 21 |
| H7 H3, layers taken at the combo's first hit | 47 | 6 | 15 |
| H8 H3, layers added at the battle skill's first hit | 50 | 8 | 10 |
| H9 H3 with an expiry of 5 / 10 / 15 / 20 / 30 s | 11 / 21 / 28 / 39 / 48 | | |
| H10 H3, the cap keeps the newest | 51 | 6 | 11 |
| H11 H3, any wearer's combo clears everyone's | 47 | 7 | 14 |
| H12 H3, the wearer's ultimate clears | 43 | 9 | 16 |
| H13 H3, a hitless combo event consumes | 51 | 6 | 11 |
| **N1** H3 + layers lost over a pause in the fight (no hit for 5 s / 10 s) | 57 / 56 | 4 | 7 / 8 |
| **N2** H3 + Si's first hitless press within 20 s after her battle-skill hit (her stroke under Artful Intent) | 61 | 1 | 6 |
| **N1 + N2** (5 s) | **64** | 1 | **3** |
| N1 + N2 (10 s) | 63 | 1 | 4 |
| **S** (2026-11-23) H3 + Si's strokes from her bursts: Initial Stroke at her first press after each battle-skill hit unless the burst is the mark's (no Inksoul); Final Stroke where the burst's poise.origin is normal_skill_2 | 62 | 1 | 5 |
| S + N1 (5 s) | **65** | 1 | **2** |
| S, Final Stroke's layer left out | 62 | 1 | 5 |
| S, Initial Stroke at the last press before a Final Stroke | 61 | 2 | 5 |
| S, Initial Stroke also at the press that ends a mark-burst Artful Intent (20–34 s after the hit) | 59 | 1 | 8 |
| **H0 the engine's replay, 2026-11-23** (S built: 2a9a267) | **61** | 2 | **5** |

(N2 with the first two presses, or within 10 s: the same counts; all her
presses within 20 s: 60 / 1 / 7, wrong 9555 92.3 and c83c 55.1.) The
engine's 5 wrong after S: 3f78 46.9 and 4a64 53.8 (N1), 0c14 166.7, c779
43.7, db87 41.2 (Laevatain's battle skill made twice, below); against
base 6b117c1 it gains 0c14 122.1, c83c 55.1, 82.3, 97.9 and 9555 92.3, and
two first combos (c83c 9.0, e989 6.9) become exact.

**Decided by the logs:** anyone's battle skill feeds every wearer (H5, H6
out; abfd: Si's and Bounda's counts from the same casts, ad7f Si's 3 and
3); no expiry inside a fight (H9: c83c 55.1 keeps Laevatain's 18.3 s old
layer, 0c14 59.3 Rossi's 23.9 s old one); one wearer's combo leaves the
other's layers (H11 worse: abfd); casts count at their press, combos take
them at their cast (H7, H8 no better); ultimates don't count (H4); Si's
periodic hitless presses don't count (H1's misses: c83c 55.1 fits 1 with
five of them in the window, 0c14 81.7, 4e36 37.4, c83c 97.9 alike), but
her first press after her battle skill does (N2: c83c 35.8, 82.3, 0c14
122.1, e989 53.0 need it; the press in Artful Intent's 20 s is Initial
Stroke). Pauses: 3f78 (no hit 22.7–43.5 s) and 4a64 (29.2–51.3 s) fit
one layer fewer than a cast before the pause gives, 7b54 (21.1–27.0 s)
two fewer; abfd's 4.9 s pause keeps them (so 5–5.9 s, if it is a time;
leaving battle, which the log doesn't record, is the likelier cause).

**Fixed (2026-11-22), the replay (buffreplay.ts):** (1) castsFromBuffEnds
inferred Si's Final Stroke from every Artful Intent burst the replay's
mark outlasted, also from the mark's own burst (`inkmark_projhit`, the
kit's branch without an Inksoul), where Final Stroke can't be cast (it
needs the Inksoul): a forced Final Stroke and an Edge layer the damage
hasn't (0c14 81.7, 489c 107.6: 3 → 2, the implied count). A skill that
needs a buff the logged hit's branch says was off is no longer inferred;
the logged end is the buff's expiry instead (an `expires` step: it ends
then, with no cast; bdf2's burst at 24.32 s keeps its landing). The
engine's score: 52 / 4 / 12 → 54 / 4 / 10. **Found, not fixed:**
withLoggedCasts makes Laevatain's battle skill in Twilight twice when a
stop holds its hits back (db87: the `normal_skill` event at 27.13 and
40.78 s, the `normal_skill_during_ult` placed from hits at 29.00 and
41.57 s, across Si's ultimate stop and combo slow-down: db87 41.2 has 3,
the damage 2). Merging the press with the placed variant at the press
fixed db87 (41.2 → 2, plain 114 → 126; its 29.43 s hit 65,139 → 84,681,
logged 84,681) but broke Purrchena (04d4 at 5.23 s: there the press is
her battle skill and the placed counter its next step), and the two kits
look alike to a static rule (`not X` / `X`): the replay's state at the
press has to decide (reverted, 69360fd).

**Si's strokes from the log (2026-11-23, built: 2a9a267).** What each
press is and how each Artful Intent ended, from her bursts
(the hits' `poise.origin`, in imports and refreshes since 2026-11-16;
73 bursts in the development and multi-target logs; scratch scripts, not
committed: si-bursts.py, si-after.py, press-where.py, ai-natural.ts,
edge-strokes.py):
- **The burst's origin says the end.** Final Stroke's inkboom casts the
  Inksoul's return inheriting its cast (SkillData normal_skill_2 →
  BuffData xianjing_inkboom → CastSkill normal_skill_inkmove_2,
  inheritSourceSkillCastId): origin `normal_skill_2`, 26 bursts, 6–26 s
  after the battle-skill hit. The Inksoul returning by itself as Artful
  Intent runs out: origin `normal_skill_inkmove_2`, 22 bursts, 20–38 s
  after (on the replay's enemy clock within −1.0 to +0.8 s of its expiry,
  but for 0c14 181.4 and 458b 85.6). The mark's own burst (no Inksoul):
  `inkmark_projhit`, origin `normal_skill` (Artful Intent's own
  LaunchProjectile at its end), 26 bursts.
- **Initial Stroke is the first press after the battle skill.** Of her
  276 hitless battle-button events, 269 fall inside an Artful Intent (the
  other 7 at a log's start or at an edge), every 2.7–14 s (quartiles 3.2 /
  3.4 / 3.9 s, 180 intervals). An Artful Intent with an Inksoul burst has
  its first press 1.6–19.4 s after the hit; scoring Initial Stroke at the
  first press beats the last press before Final Stroke (S rows above:
  e989 53.0 needs the first).
- **Her later presses under Artful Intent do nothing the log shows:** no
  hit, no end (by the kit the second would be Final Stroke and end it),
  her basic chain goes on (test 16), no layer. What they are (strokes the
  game refuses, presses without SP) is open; the replay doesn't make them.
- **A mark-burst Artful Intent ends at its one press.** All 26 have
  exactly one press before the burst, 20.6–33.7 s after the hit, the burst
  0.42–0.58 s after it (13–17 frames: the projectile's own) in 20, up to
  1.16 s in 6; on the replay's clock the press is 1.44 s before to 3.80 s
  after the expiry (4e36 36.8: still recording at 32.92 s, 1.0 s past the
  replay's expiry). So without Initial Stroke Artful Intent lasts until
  that press; the press gives no layer (S with it: 59 / 1 / 8, 0c14 81.7,
  489c 107.6, 4e36 37.4 wrong). The replay ends it at the logged end (an
  `expires` step, as before).
- **Final Stroke's layer:** no log tells (S with and without it: the same
  counts); in each case its layer falls past the cap of 3 or before the
  same combo as another (test 106 (d) stays).

The replay (buffreplay.ts): castsFromBuffEnds infers a cast that ends a
buff only from a logged hit credited to it (poise.origin) or credited to
nothing (fixtures before 2026-11-16); else the end is an expiry.
pullingPresses makes the first slot press after each landed battle skill
Initial Stroke (ReplayedCast.as: the variant castable under Artful Intent
before the Inksoul, whose cast gives the Inksoul), unless the log shows
the mark's burst for that Artful Intent. The kit's initial_stroke trigger
is detached (the Inksoul comes from the entity Initial Stroke spawns at
frame 0: SpawnAbilityEntity, normal_skill_abilityrange frame 8): the
replay's next basic attack cut it before frame 8 (c83c 29.30 s), so its
burst at 57.26 s took the mark's branch. Bursts the replay lands: a7a7
17.22 now (was none), c83c 87.89 at +15 ms (was +415); none lost.
Scoreboard (measure): development plain 59.9 → 60.1%, mismatch 16.4 →
16.2%, mean |damage error| 9.2 → 9.3%; earlier pending 53.1 → 53.2% plain;
verified and hold-out unchanged. c83c mismatches 31 → 0, 9555 11 → 1;
7b54 damage 48.2 → 49.0% (its combo at 46.7 s now has 3 layers, from
Initial Stroke at 33.15 s; that combo is out of the Edge test, its hits'
other zones off by the slug's caps: no truth either way).

**Pauses (N1), 2026-11-23:** every pause of 4.5 s or more in the logs
(scripts/probes/stagger/pause-bars.py: each pause's Stagger bars and listed enemy
debuffs either side): the bar is back to full after every pause of ~5 s or more (abfd
174 → 275 over 4.9 s, 7b54 7 → 55 over 5.9 s, c3c7 128 → 315 over 7.4 s),
so it marks no new enemy. The two clear cases, 3f78 (22.7–43.5 s) and
4a64 (29.2–51.3 s), are the boss Si's (eny_0134) half-HP pause: ~21 s, at
50.3% / 51.8% of the logged damage, most enemy debuffs gone after (2 of
11, 1 of 13 still listed); the same pause in 0c14 (87.4–107.3 s, 51.2%)
and e989 (19.7–43.1 s, 50.9%) fits either way. 7b54's 5.9 s pause (the
slug, 38% dealt) is weak: its 31.4 combo reads 3.00, one layer with Jade
Vessel (on: Si's Immobilization at 29.0 s) or three without, and one of
the casts before it is Camille's hitless press at 19.9 s. 0c14 166.7 is
no pause case: its burst at 181.4 s (×0.288 of the reading, below) fits
0.17 × every hit from 155.79 (exclusive) to 158.76 s (inclusive) onward
(90,026 logged, 90,026 computed), so a battle skill re-made Artful Intent
then (her press at 157.42 s, its hit not in the log): with it and
Initial Stroke at 160.48 s, the combo's 3 layers. **The data has no
battle-exit clear for the set:** none of its four buffs handles leaving
battle (ability event 7; event 6 is entering it: buff_chr_0016_laevat
_potential_1), and no buff field ends a buff out of battle
(`finishOnRepatriate` is false); event 7 is in six buffs only (Laevatain's
P1, three of Typhoeus's, Si's normal_skill_check: exit_fight_delay 2 s,
then Artful Intent ends; her inkhurteffect's own is disabled). The layer
is a child of the caster's detector (aruadetect CreateBuffAction
`asChildBuff`), so a member's layers go with that member's aura buff;
but 3f78 and 4a64 lose the wearer's own too ("others' layers only": 63 /
1 / 4), so not a member leaving the aura. Not built; test 106 (e) asks
about the phase change.

**Round 34 (2026-12-02), every Si combo again** (scripts/probes/edge/layer-combos.ts on `zmdlogs hits --all
--layers chr_0036_jsspsi:suit_atk02.edge`; the logs have grown, 1.7 ones among them): the replay's count against the
implied one is off at b7b3 12.2 / 15.0 (2 vs 3), 3f78 47.3 and 4a64 54.3 (the phase pause, N1), 489c 14.3 (2 vs 3),
7b54 31.9 (3 vs 1: "Several targets…" above), 8056 35.0 (1 vs 2) and 124.3 (3 vs 2), 8915 32.7, c779 44.2, f00d 98.4
(3 vs 2), f00d 71.2 (1 vs 2), f4d7 58.0 (1 vs 0), 9555 39.7 (3 vs ~1.9); battle-sub-skills `main-only` breaks 8 that
fit and fixes only 7b54 47.18 (the press after a carried death: docs/tried/2026-12-02-si-death-linkline.diff). Not
diagnosed one by one.

**Left (S + N1: 2 of 68; the engine: 5):** c779 43.7 fits 2 where every
reading gives 3 (64.9 fits now); 0c14 166.7 (the unlogged battle skill
above); 3f78 46.9 and 4a64 53.8 (the phase pause); db87 41.2
(Laevatain's battle skill made twice, above).

**Still possible:** what Si's later presses are; why Artful Intent
without Initial Stroke outlives its clock until a press; whether Final
Stroke counts (test 106 (d)); what the boss Si's phase pause does to the
layers (test 106 (e)); c779's layer.

**Round 63 (Estella):** a27b 63.63 s and ad7f 38.17 s fit no layer where the engine has 1 and 3, her other 14
combos with the set fit (the section "Estella and Akekuri, round 63"); Si's ad7f combos fit 3 and 3 from the same casts.

**Next check:** in-game test 106 (e) and (d); Laevatain's press made once
(db87); a battle skill re-made where a burst's value says its record
restarted (0c14 157.4 s).
## Estella's Razorhorn ATK: on the Shattering hit; Lifts get about half

**Fixed 2026-11-14 (sonnet diagnosis):** wpn_lance_0013's atk_up (+0.336)
is on the Shatter and the combo hits at that moment (a27b 14630 / 44993 /
63630 ms ×1.2446 / ×1.292 / ×1.245, ad7f 12173 ×1.215 = the engine's
without it + 0.336 ATK); its triggers are beforeDamage now. Estella
a27b −9.5 → +2.7% (plain 11 → 16), ad7f −8.3 → +5.0% (18 → 21).

**Fixed (round 63): her Lifts at that moment** ("half the buff") read with the weapon's DMG vs Solidified and without
its ATK, 5 of 5 exactly: the Lift's damage comes before its Shatter ([journal](journal/2026-12-08-09-round-63-b-estella-s-solidification-and-shattering-lift.md), the
section "Estella and Akekuri, round 63" above). **Still open:** ad7f 38169's combo fits no Yinglung stack
where the engine has three (that section). Her other weapon in c4f3 (wpn_lance_0004,
ATK +0.42 on the first Vulnerable) triggers at other times than the log
(8.9–23.4 s listed, engine none; from 81 s the reverse). a9d7: all four
operators ×1.15–1.33 low from the first hit (a stage factor).

**8f32 (2026-11-28, Estella on Valiant, no Razorhorn):** 60 of 63 plain, no mismatch (once the stage variant had its
rank: the replay had stopped at 44.8 s); her four combos fit the engine's Yinglung's Edge (2, 3, 3, 3 stacks), her
Valiant hits and Lifts the engine's: no lead for the Razorhorn half or the Edge count, which need a Razorhorn log.

## OBJ Razorhorn's ATK lasts longer than its 15 s

**Shows:** wpn_lance_0013's atk_up (Estella's weapon) still listed 17.2 s
after its Shatter in a27b (44993 → 62229) and 18.7 s in 69e7 (13030 →
31681), against the data's 15 s at L9; the check says "log lists it,
replay isn't sure".

**Ruled out:** nothing yet.

**Still possible:** a refresh by a later Shatter or other trigger; the
duration read wrong; the listing lagging (stackingType habits, cf. Liino's
weapon).

**Next check:** each listing's start and the Shatters between (small model).

## Freezes on bosses: Si's Immobilization holds her Artful Intent (tests 104, 37)

**Shows (sonnet, 2026-11-13):** Si's Artful Intent ends (the Inksoul
burst: an exact expiry marker) fit only when her Immobilization freezes
the boss: abfd (Rhodagn) residuals 318 / −7 / 174 ms frozen against 1318 /
393 / 1174 immune; c3c7 (Chiliarch) 0 / 4 / 15 against 0 / 971 / 949;
0c14 (eny_0134) 1 / 5 against 834 / 39. Non-bosses fit frozen, as the
engine has. Jade Vessel's 30 s in abfd and c3c7 fits being stretched by
her freeze too. The engine makes every Boss (rank 2) control-immune
(clock.ts controlImmune, from b7b3's Cryo bursts during Tangtang's stare).

**Tried (2026-11-13, reverted):** no Boss immune. Development plain 36.1 →
35.4%, mean |damage error| 22.1 → 21.9%, hold-out unchanged; 4a64 (the
same boss as 0c14) loses Arcane 64 → 32 plain and Si 37 → 25: the whole
enemy clock frozen stretches timers the log says weren't.

**Ruled out:** "bosses ignore freezes" as a property of the enemy (Si
freezes Rhodagn in abfd, while b7b3's Tangtang stare on Rhodagn doesn't
hold Arcane's bursts); freezing the boss's whole clock (4a64).

**Still possible:** the freeze holds some timers and not others (Si's own
Artful Intent and Jade Vessel yes; Arcane's statuses, Corrosion, her
bursts?); Tangtang's stare differing from Si's Immobilization; the control
-immune tag 188749032 (only in Tangtang's and Si's buff files, no enemy
carries it in the data).

**Found (sonnet, 2026-11-13):** in the engine only the enemy-target buffs
matter (statuses, Corrosion, inflictions, Vulnerable, Stagger, enemy
actions: freezing them or not changes no verdict). On 4a64, freezing only
Si's own enemy debuffs (Artful Intent, her weapon's enemy_vul) keeps every
match (Si 37, Arcane 64 plain); freezing Arcane's (will_burst with another
of hers) costs the 64 → 32. The log agrees: her weapon's will_atk is listed
51313–54731 ms only, the frozen engine keeps it to 56.9 s. Si's Artful
Intent ends fit with only it frozen (abfd −318 / +7 / −174; c3c7 0 / −4 /
−15 ms).

**Proposed rule:** a freeze holds the freezing operator's own debuffs on
the enemy (and the enemy's own statuses, which no verdict tells apart),
not other operators' debuffs; bosses not immune.

**Measured (opus, 2026-11-13):** as proposed (no Boss immune, only the
freezer's debuffs held everywhere): development plain 36.1 → 35.9%,
mismatch 19.3 → 19.4%, mean |damage error| 22.1 → 22.3%; hold-out 44.1 →
44.4%, 6.2%, 17.7 → 17.6%. The loss is all on non-bosses, where others'
debuffs held fit better: b6aa (eny_0120 tower) Si 89 → 77 plain (Xaihi's
cryo_fragility under Si's freeze at 37.9–39.4 s, then "as the log lists
it"), 489c (eny_0127) Arcane 132 → 123 and Rossi 125 → 131 mismatches
(Arcane's will_burst under Rossi's freeze at 45.4–46.7 s), 791 (Tangtang's
stare) damage −8.9 → −11.7%. On bosses others' debuffs held is worse: 4a64
Arcane 64 → 32, Si 37 → 25 plain; c3c7 Si 86 → 82. abfd and 0c14 don't tell.

**Implemented:** bosses stay control-immune by default (their clock and
others' debuffs run on), but a freeze holds the freezing operator's own
debuffs on any enemy (actions.ts runTriggers; TimelineState.enemyFrozenBy
counts each operator's overlapping freezes once); non-bosses freeze whole,
as before. Against the branch base: development and hold-out unchanged at
one decimal (36.1 / 19.3 / 22.1%; 44.1 / 6.2 / 17.7%); 0c14 Endministrator
32 → 34 plain, damage +8.7 → +7.9%; abfd −4.5 → −4.4%; b7b3 (Tangtang's
stare on Rhodagn, the old evidence for immunity) unchanged: Arts Bursts run
on their operator's clock now, so it no longer tells.

**Ruled out (this round):** "a freeze holds only the freezer's debuffs" on
every enemy (b6aa, 489c, 791); every debuff held on a boss (4a64, c3c7).

**Still possible:** the boss/non-boss split being something else (the
control-immune tag on some enemies only; the debuff kinds: Arcane's weapon
buff against her kit's); whether a boss's own clock (its statuses,
Corrosion) stops, which no verdict tells apart; Tangtang's stare on a boss
holding her own debuffs (b7b3 doesn't tell).

**Next check:** in-game test 104 (does a boss visibly freeze?) and 37.

**Changed (2026-11-16, test 104 answered by the owner: most bosses freeze,
a few rare ones don't):** an enemy freezes unless it's listed as
control-immune (packages/data/src/enemyFacts.ts), the freezer's own
debuffs held on a listed one as before. Each boss with a freezer in the
logs, checked frozen against immune (Si's own debuffs held under both, so
her Artful Intent ends don't tell them apart):
- Rhodagn (40d9, b7b3, abfd, c7790, e82d): every verdict the same; frozen
  (the default). b7b3: one Tangtang assumed match becomes a fallback.
- Chiliarch (c3c7): frozen holds Ardelia's Arts Susceptibility past where
  the log's hits fit without it (48.3–54.5 s): Ardelia 139 → 122 plain, Si
  120 → 110 (assumed or fallback, no new mismatch). Listed immune.
- The enemy Si, eny_0134 (4a64, 3f78, 0c14, e989): 4a64 frozen holds
  Arcane's will_atk past its logged end (54.7 s; 56.9 s frozen): Arcane 64
  → 32 plain, Si 37 → 25; 3f78 leans frozen (Si 20 → 23); 0c14, e989 don't
  tell. Listed immune.
Scoreboard unchanged in every group (no hold-out moved).

**Still possible (now):** Chiliarch and eny_0134 being frozen after all,
with something else holding teammates' debuffs less than a freeze would
(their evidence is one log each, 4a64 against 3f78 for eny_0134); the tag
being a buff the enemy carries only at times (the data checks the enemy's
buffs for tag 188749032 at each freeze, CheckBuffStackNumAdvanced, so a
boss could be immune in some phases only: 4a64's freezes at 51–53 s
against 3f78's); why an immune enemy still holds the freezer's own debuffs
(no data mechanism found: Artful Intent and Arcane's will_atk have the same
time-dilation flags).

**Found (2026-11-23, ramp slow-downs round):** Corrosion's ramp, which no
verdict could tell apart before, runs on through a freeze on an enemy that
freezes: f978 (Si, 57.6 s: at most 0.51 s of its 1.5 s held), a7a7 (Si,
18.1 s: 0.68 s), 7910 (Tangtang's stare, 47.8 s: about 0.7 s of 4 s), from
the ramp's steps (scripts/probes/corrosion/freezeramp.ts). The engine now
holds Corrosion's end but not its ramp in a freeze (assumption
`freeze-ramp`, default `runs`); its end isn't tested by any log yet.
**2026-11-25:** its end runs on too (489c's Corrosion against Si's freeze at 43.6 s), and Combustion's ticks (f978 at
57.80 and 58.80 s): no Arts reaction status is held by a freeze, the debuffs are (`freeze-ramp` default `statuses`;
"Ultimates pressed together", above, has the evidence and db87's one worse log).

## The buff clock: unlogged world holds keep buffs past their end (2026-11-22; test 111)

**The hold-outs test the lane-based rules now (2026-11-23, refreshed blind):** until then all 13 hold-outs and the
verified 40d9 and 4e5e listed effects without `since` / `source` (imported before 2026-11-16), so every rule below
that reads the log's runs (the hidden holds' run and status clocks, `heldToLoggedEnds`, Wolven Blood's `layerCrits`)
had nothing to read there. `node scripts/holdout-refresh.ts` refreshed the 13 without anyone seeing one (13 ok); 40d9
and 4e5e were refreshed normally (`zmdlogs refresh`, which now keeps an older `unquantified` listing the detail no
longer marks). Same code (main at 636bbc0), the fixtures only: hold-out plain 74.0 → 77.6%, matched 91.7 → 92.1%,
mismatch 6.4 → 6.3%, mean |damage error| 10.8 → 10.6%, within 5% 7 → 8 (5 better, 1 worse, 6 mixed; the worse one
can't be traced: a hold-out). Then `measure --variant` on the refreshed hold-outs against the default `placed`
(77.6%, 6.3%, 10.6%): `none` 70.3%, 6.5%, 10.9% (1 better, 7 worse); `log` 73.0%, 6.5%, 10.7%; `holds` 76.8%, 6.3%,
10.5%. **Confirmed on the hold-outs:** the placed holds with `log` on top beat every other reading there, by about
as much as on the development logs (`none` → `placed`: development 57.8 → 65.4%, hold-out 70.3 → 77.6%). Not
separable: `layerCrits` and `valueCrits` have no assumption reading (`valueCrits` reads values, not lanes, and ran on
the hold-outs before); `layerCrits`' share is inside the refresh's 74.0 → 77.6%.

**Shows:** every run of a listed game buff a team kit stands for, over the 77 development logs whose listings carry the
runs' start and owner (verified, pending, multi-target; 40d9 and 4e5e didn't then): its start as logged (the lane's
`since`), its end bracketed by the last hit that lists it and the next hit of a holder that doesn't (exact at a
boundary hit, or from the raw detail's lane end for the 19 cached), its length in world time (the placed casts' stops
taken out, `worldMs`) against the data's duration, and against the replay's own expiry. 6,991 runs; 724 single runs
(not refreshed in the log, bracket ≤ 1.5 s, a canonical duration, excess −1…8 s; one per log, buff, owner, start and
end) run a median **+0.49 s** of world time past their duration (quartiles +0.03 / +1.35; within ±0.25 s: 23%).
The commonest (scripts/probes/buff-clock/lanes.ts, and table.ts in that session's scratch/bc/):

| buff | owner | D (s) | runs (logs) | world excess: median (p10–p90) | no ultimate inside: median (n) | over the replay: median |
|---|---|---|---|---|---|---|
| equipsuit_usp_02_AddAttack | Gilberta | 15 | 81 (33) | 0.28 (−0.63–1.72) | 0.24 (52) | 0.25 |
| equipsuit_fninflict_01_firedamageadd | Laevatain | 10 | 51 (17) | 0.66 (0.18–3.09) | 0.65 (33) | 0.57 |
| wpn_funnel_0011_valid | Gilberta | 15 | 40 (9) | 0.36 (−0.45–1.84) | 0.37 (27) | 0.51 |
| equipsuit_combosuit_01_adddamage | Camille | 15 | 39 (15) | 0.42 (−0.18–2.43) | 0.42 (23) | 0.48 |
| common_affixes_enhance_crystal (Si's Amp) | Si | 12 | 32 (19) | 0.80 (−0.18–3.60) | −0.04 (4) | 0.82 |
| common_affixes_vulnerable_spell | Gilberta | 5 | 30 (16) | 0.14 (−0.35–1.01) | 0.14 (14) | 0.14 |
| common_affixes_vulnerable_physical | Mi Fu | 20 | 30 (13) | 0.16 (−0.65–3.03) | 0.22 (9) | 0.62 |
| common_affixes_enhance_pulse | Zhuang Fangyi | 5 | 27 (9) | 0.02 (−0.62–0.73) | 0.10 (15) | 0.04 |
| chr_0006_wolfgd_talent_0_effectbuff | Wulfgard | 10 | 23 (9) | 1.20 (0.02–4.56) | 1.20 (17) | 0.56 |
| chr_0034_typhoea_combo_enemy_debuff | Typhoeus | 6 | 21 (7) | 0.36 (0.02–0.96) | 0.32 (16) | 0.37 |
| chr_0004_pelica_potential_3_atkup | Perlica | 5 | 21 (9) | 0.17 (−0.43–1.68) | 0.02 (18) | 0.17 |
| wpn_funnel_0008_magic_damage_taken_up | Arcane | 15 | 15 (8) | 0.75 (−0.03–1.56) | 0.75 (11) | 0.71 |
| wpn_sword_0022_final (Wolven Blood) | Rossi | 20 | 13 (6) | 0.23 (−0.41–0.95) | 0.16 (6) | 0.80 |
| chr_0016_laevat_ignore_fire_resist (Scorching Heart) | Laevatain | 20 | 10 (8) | 0.48 (−0.43–1.48) | 0.48 (7) | 0.47 |

Si's Amp, one ultimate's 12 s buff with nothing that refreshes or extends it (`gamedata tree
buff_chr_0036_jsspsi_atk_buff_2`), is the cleanest probe: its runs end at one ms on every holder (the raw lanes),
whatever each holder's own stops or hits; exactly on time where no other ultimate falls inside (e989 9.5 s −0.12, f978
49.2 s −0.16: its 12 s 10.8 s Staggered), long elsewhere (79cc +0.65, c779 +0.52, c83c +1.41, e49e +1.62, db87 +2.49,
632c +3.60, 489c +3.81; exact ends, over the replay). Over all exact ends, by the ultimates inside: 0 → median 0.34 s,
1 → 0.60, 2 → 1.09, 3+ → 1.83 (but a per-operator constant per ultimate fits no better: 156 → 171 of 440 within 0.3 s).

**Found (what holds them):**
- **The buffs really act there** (not a listing lag): of the hits the log lists a buff on past the replay's expiry (runs
  ≥ 0.4 s past it), the damage fits the log's reading (buff on) at 802, the engine's (off) at 92, both 195, neither 703
  (`zmdlogs hits --all --json`, scripts/probes/buff-clock/dmg.ts).
- **One clock per fight, shared by the buffs and the enemy's ticks.** Hidden holds P(t) (what the placed stops don't
  explain), nondecreasing, one per log: each run asks P(end) − P(start) ≈ its world excess (±0.2 s); difference
  constraints, the conflicting run with the largest excess dropped until feasible (scripts/probes/buff-clock/clock2.ts). Of 1,378 runs,
  one clock per log drops 152 (each run alone, about 106 can't be met at all: ended early); with the runs' excesses
  shuffled among the log's runs, 341. Adding the 588 consecutive pairs of the enemy's 1 s tick series (Combustion,
  Rossi's bleed: each pair's world gap less 1 s, ±0.15 s) costs 6 more runs and drops 28 pairs. The 8 runs a tick
  series covers end where its ticks say: all within 0.3 s (2fd9 Mi Fu's set +0.98 against +0.99).
- **The holds are about a perfect dodge each, and never while the enemy is Staggered.** Tick pairs with no placed stop
  between: median residual 0, and 34 of 378 outside the log's Stagger come +0.31–0.79 s late (most +0.42–0.56 s), 1 of
  92 inside it (scripts/probes/buff-clock/tickstag.ts). A perfect dodge's world slow-down (buff_common_dash_behit_listener,
  TimeDilationAction layer 0, the dodger exempt; the engine's `--dodge` reads it) holds 0.512 s; a Staggered enemy
  doesn't attack, so nothing is dodged. Two series see the same hold at once (489c 36.55→37.97 and 37.43→38.98 s). The
  log records no dodge (no event, and the SP they give, 7 each, is in no log: "Team SP" below runs short).
- 9c0b's ten seconds with no hit by anyone after Laevatain's ultimate hold about 7.5 s (one clock: Forgeborn +6–7.8 s,
  Si's Amp from 9.5 s only +0.8 s): the world all but stood still, as in 4d60's 7.2 s (test 110): a pause the log's
  clock runs through, not dodges.

**Ruled out (each against the table, the clock or the ticks):**
- A listing lag (the log listing a buff after it ended): the damage (802 against 92 above).
- A clock per holder (its own hit-stops, animations, swaps): Si's Amp ends at one ms on all four holders, whose own
  stops in its window differ by up to 2 s; HitStopAction is 0.03–0.05 s a hit and her Amp is exact in e989 and f978
  with her hits in them.
- Overlapping stops holding for their sum (Rossi's candidate): Si's Amp in 4f7e overlaps 2.29 s of stops and ends
  −0.27; 458b 76.6 s none and +1.31.
- A clock rate (excess ∝ length): free tick pairs run at 1.000 between holds; Si's Amp exact in some windows, +3.8 s
  in others of 12 s.
- A constant per ultimate or per combo: fits no better than none (above); Wulfgard's talent buff and Laevatain's set
  buff run long with no ultimate inside.
- The game timer pausing (the log's `timeSource` game_timer): e989's official timer ran 6.9 s more than its timeline,
  so a paused game is out of the log's ms, not in it.

**Fixed (2026-11-22): the replay keeps a buff on while the log lists it** (engine assumption `hidden-holds`, `log`
default, `none` the replay before; holdinputs.ts `heldToLoggedEnds`): a timed kit buff whose single run (from its
application ±3 s, not refreshed in the log) the log lists past the replay's expiry runs on to a frame after its last
listed hit, before any hit of a holder past the expiry that doesn't list it, a step at a time (the replay's later
stops don't hold it past that end), within 40% of its life (the probes' most: Si's Amp 32%, Forgeborn 39%). Measured:
all but the hold-outs plain 55.7 → 57.5%, mismatch 18.8% unchanged, mean |damage error| 8.3 → 8.1% (development 57.8
→ 59.9%, 16.5 → 16.4%, 9.8 → 9.2%), within 5% 33 → 31 (fc63 and c83c, which over-predict already, cross 5%);
hold-outs unchanged; per-hit error closer in 15 of the 16 mixed logs. Simulations don't read it (they dodge with
`--dodge`).

**Placed (2026-11-23): the holds once per fight, for every timer** (engine assumption `hidden-holds`, new default
`placed`; packages/logs holds.ts, `efsim zmdlogs holds <fixture>`). The replay runs once without holds; each of its
buffs that ran out (as `log` takes them) bounds the hidden clock P against the log's run of it: P(last listed hit) −
P(application) at least its lateness over the replay's expiry, P(next hit without it) − P(application) at most, both
±0.2 s and in world time past the expiry (a placed stop after it holds the buff once it lasts: without that, b6aa's
Xaihi debuff ran to 46.6 s against 43.8). The enemy's tick series (Combustion, Rossi's bleed, Typhoeus's combo field,
Aurora's ultimate) bound it per pair and per tick against its chain's first (a tick's jitter doesn't add up along a
chain). P rises no faster than real time and not inside the replay's Stagger. Difference constraints; a bound in a
negative cycle is dropped (the largest ask first, a tick's at half weight). The estimate is the least total hold, midway
between its earliest and latest placement (feasible: the bounds are convex), held on the world's clock a frame at a
time (timeline/clock.ts `holdWorld`: buffs, the enemy's statuses and debuffs, combo windows; not cooldowns, which the
perfect dodge's slow-down doesn't hold by the data, nor SP or the operators' own timing, which is the log's). Then `log`
keeps a listed buff to its listing's end.
- **How well determined** (`zmdlogs holds` shows each log's; the totals: scripts/probes/hidden-holds/determined.ts):
  108.6 s of holds over the 60 logs' 5,899 s (verified, development, earlier pending; 1.8%, 211 dodge-sized units of 0.512 s; per log
  0–9.2 s, c4f3 9.2, fc63 5.9, 0c14 5.7, de6a 5.5, af7b 5.2, 9c0b 3.9, e989 0.2, 3f78 / 5082 / 6339 / 7b54 none). Of
  the units, 50 are placed within 1 s (earliest to latest), 92 within 3 s; every unit is spanned by a kept clock, 56 by
  one only, 155 by two or more (median 3). Bounds kept: 897 buff runs (45 dropped), 1,559 tick bounds (255 dropped,
  most in 489c, fc63, 04d4; in 489c the bleed's ticks inside the Stagger run 0.2–0.3 s fast across the placed stops
  there, which no hold can explain). The least total is a lower bound: a span no clock covers gets none (dodges there are invisible).
- **Measured against `log`** (scoreboard): development plain 59.9 → 62.8%, mismatch 16.4 → 15.6%, mean |damage error|
  9.2 → 9.1%, within 5% 14 → 16; hold-outs 69.6 → 69.9%, 6.7 → 6.6%, 11.0% (2 better, 1 worse); earlier pending 53.1
  → 54.0%, 23.3%, 8.1%; verified 75.6 → 77.4% (matched 95.6 → 98.0%); all but the hold-outs 57.5 → 59.6%, 18.8 →
  18.3%, 8.1 → 8.0%, within 5% 31 → 34. Better: db87 (plain 121 → 166, mismatch 109 → 59), f879 (651 → 772), af7b
  (473 → 560, mismatch 16 → 0), 4bfc (692 → 767, damage −6.8 → −1.4%), 9847, 489c, 00ae. Worse: d572 (921 → 908,
  mismatch 17 → 26: Wolven Blood at max stacks from 30.1 s, a layer held past its end; Corrosion's ramp a step behind at
  68–76 s, held by a hold that its listed levels say didn't hold it), 0c14 (135 → 133, damage 14.5 → 16.3%: Wolven Blood
  again, and Endministrator's P2 talent ATK held past 51.8 s), de6a (73 → 71: Pogranichnik's Never Rest held 0.1 s past
  92.27 s), a27b, ad7f, 4e5e (damage only, ≤0.6 pt); over-predicting logs over-predict more (c83c 6.9 → 8.2%, fc63 5.4
  → 7.2%: more buffs held). Held on the operators' clocks too (slowDown with nobody exempt), the holds moved kit-timed
  landings off the log's: bdf2 lost Typhoeus's Nature burst at 13.14 s to one frame of hold at 12.27 s (verified mean
  |damage error| 1.9 → 3.2%); on the world's clock alone 1.9%. Simulations unchanged (team-ab against 6b117c1: every
  team's fight the same).
- **The dodger's own clock:** the data's dodge holds the world 0.512 s (layer 0, the dodger exempt) and the dodger 0.315 s
  (layer 1, ten frames at 0.06). Pairs of runs in one log with nearly the same window (overlap ≥ 60%), one whose owner
  was controlled through ≥ 60% of it, one whose owner was controlled ≤ 25%: excess ratio median 1.12 (62 pairs, p25 0.71,
  p75 1.98), not the 0.62 a buff on its dodging owner's clock would show; by holder 1.00 (213 pairs: one instance stands
  for every holder). So no sign of the dodger's own time scale on its buffs; the 0.315 s stays the dodger's freeze (its
  actions), as the engine has it. Rossi's Wolven Blood, short against Si's Amp on the same window in 489c (2.3 against
  3.8 s) and held too long in d572 / 0c14, is the one buff that looks like its own clock.
- **Arcane's Imprisonment** (its end from the log, so not a bound): the 37 seals with a hold placed inside run 0.484 s
  from the free seals' median world length, 0.450 s with the placed holds taken out (102 not ended early): barely
  better; the seal's ±0.5 s doesn't follow the clock. **Gilberta's Vulnerable** stacks on the tower bosses (4360 116.0
  s, 9847 126.1 s: listed 0.39 / 0.36, the replay's 0.33 / 0.30): unchanged, the clock places too little in those 20 s
  windows (4360 1.1 s in all, 9847 2.8 s; one clock spans each unit).

**More clocks (2026-11-23, docs/journal/2026-11-23-02-hold-clocks-enemy-statuses-and-corrosion-s-ramp.md):**
- **The enemy's listed statuses** (holds.ts `statusBounds`): each Electrification, Corrosion or Breach the replay
  without holds let run out, against the log's run of it (same applier, from its application ±3 s, not refreshed;
  the enemy's side of every hit lists them, whatever the element): the last listed hit at least its lateness (±70 ms:
  no holder's hits bracket a status), the next hit without it at most, but only for a status no team kit consumes
  (d774's Electrification ends at Zhuang Fangyi's battle skill, not its clock). **d774 fixed:** Perlica's forced
  Electrification (87.22 s, listed to 97.44 s, the replay's out at 96.6 s) asks 0.84 s; placed 0.83 s, the first
  Sunderblade strike at 97.87 s now plain (12127), and all eight strikes land one for one with the log's (lead 4's
  extra strike gone).
- **Corrosion's ramp** (rampsteps.ts, `efsim zmdlogs ramp <fixture>`): every hit under Corrosion read at each step of
  the replay's Corrosion (its level, applier's Arts Intensity, cap, carried shred); the steps whose damage fits the
  logged value (±1; the primary reading, else the log's listing of the kit buffs) give the log's world time since its
  application in whole seconds, against the replay's own world time there (its Corrosion's time at the landing, its
  placed holds added back: the placement's stops lack an ultimate the replay places from its event, db87's Laevatain
  at 16.60 s, which made a first version double-count 1.5 s). logcheck.ts `logBuffReplay` places the holds again with
  these bounds (first and last hit per run of steps), a step from the replay's at most (the ramp is read from the
  damage the check judges: three steps let the negative control's ×0.97 values place holds that fit them, bdf2 34
  chance matches). A log listing no Corrosion (db87) takes the replay's. **db87:**
  190 readings, 3 off the replay's step (was 24 of 186), plain 166 → 206, mismatch 59 → 18.
- **The ramp inside a stop** (engine, timeline/clock.ts shiftEnemy, status.ts `rampElapsed`): a running Corrosion's
  appliedAt moved past a stop at its start, so a hit inside the stop read a ramp younger by the rest of the stop
  (4d60 73.65 s: Arcane's hit inside Zhuang Fangyi's ultimate stop read a level-4 Corrosion 2.6 s younger, 14.4 against
  22.5 shred, logged step 4); now it stands at what it reached until the stop ends (ActiveStatus.rampHeld).
- **What the ramp says against the other clocks:** 9847's tower boss (Gilberta's Corrosion from 126.1 s) allows 0.6–0.94
  s of hold before 134.2 s and the Stagger after, where her Vulnerable spell run asks 1.76 s (dropped): the Vulnerable
  stacks outliving 20 s there are **not** the world's hidden holds (10 hits ×0.975 at 138.5–139.6 s turned mismatch).
- **The other direction is the replay's stops:** across the 28 development logs with Corrosion (3,553 readings:
  scripts/probes/corrosion/rampprobe.ts), the replay's ramp runs behind the log's (needs a
  hold below zero) on 146 readings, 139 of them with a combo slow-down in the window (f978 33, 3f78 26, 9c6e 25, a7a7
  22, 4d60 20, 9a80 8, 4a64 4), against 669 that need a hidden hold:
  the replay holds the ramp longer than the game across some combos (a combo pressed inside another's slow-down: 3f78,
  4a64, a7a7's openers), which no hidden hold can undo. a7a7 (lead 3: Si's combo stop alone holds 0.53 s where the log
  allows 0.42) is one of them: unchanged.
- **What over-holds it (2026-11-23, ramp slow-downs round; scripts/probes/corrosion/ramp-pairs.ts, freezeramp.ts):**
  read per reading against its stops, the 146 aren't one combo rule but four causes:
  - **Freezes, not combos (f978 33, 7910):** the replay's freeze held the ramp its whole length; the log's steps run on
    through it: Si's Immobilization in f978 at 57.6 s allows at most 0.51 s of hold in its 1.5 s, a7a7 at 18.1 s
    0.68 s, Tangtang's stare in 7910 at 47.8 s about 0.7 s of 4 s (the combos the old probe saw in those windows hold
    what they should). **Fixed:** a freeze holds Corrosion's end but not its ramp (engine assumption `freeze-ramp`,
    default `runs`; clock.ts `rampRunsOn`). f978 plain 444 → 469, a7a7 351 → 376 (mismatch 71 → 45), 7910 318 → 323;
    alone: development 64.4 → 64.6%, hold-outs 73.5 → 74.0% (2 better, 0 worse).
  - **Arcane's combo resets the combo slow-down (3f78, 4a64, 9a80, 9c6e, fc63):** her combo's SkillData has, besides
    its 0.6 s ComboSkill dilation, a layer-0 TimeDilationAction back to scale 1 (curve RESETto1, 1 frame) at frame 9,
    in the same priority tag as every combo's (timeDilationPriority −593023102). Under the lowest-scale rule a reset
    does nothing; the game keeps one dilation per priority, so it ends her own slow-down at frame 9 and any teammate's
    combo slow-down running then. 3f78's opener (Corrosion at 1.33 s, whose battle-skill event 0.63 s + 20 frames puts
    the application where it's logged, so the reading is sound): the steps allow 0.61–0.73 s held by 3.0 s; the
    lowest-scale rule 0.92 s, with the reset 0.72 s. **Built:** SkillTiming.resets and each slow-down's `priority`
    (skillData.ts), the engine ends the running slow-downs of that priority at the reset and gives each clock back
    what they would still have taken (clock.ts `cutAtResets`, `resetSlowdowns`: negative shifts), and every stop list
    the views and bounds use is cut the same way (logcasts.ts `skillStops`, `withResets`). Engine assumption
    `combo-reset`, default `resets` (the views cut at resets whatever the reading). 3f78 plain 53 → 63, 4a64 150 →
    156 (mismatch 2 → 0), 9c6e 164 → 169, 9a80 221 → 223. Alone (with the views uncut) it was mixed (hold-outs 73.5
    → 73.4%: the bounds counted her stop whole while the engine cut it); with the views cut, against that: hold-outs
    2 better, 0 worse. **Ruled out (round 7):** cutting the placement's unplaced cast events' stops at resets too
    (and their resets cutting the placed stops): 1cd1 plain 182 → 177, Typhoeus's basics moved by Arcane's combo
    event at 34.70 s, which the replay casts at 35.70 s; an event's time is the press, so its reset is no time to cut
    at (logcasts.ts placeHits says so). A test now keeps the stop lists on skillStops + withResets
    (tests/stops-source.test.ts); `efsim gamedata dilations` lists what the compiler drops (204 switched off, 49 on
    layer 1, no unknown curve). **The reset's reach (round 8 found it, fixed 2026-11-23):** the engine applied a reset
    only to the slow-downs running when the resetting cast started, so a teammate's combo slow-down starting between
    Arcane's combo and her frame 9 ran whole (1d91 at 50.30 s: Typhoeus's, 25 frames; 7910 at 4.90 s: Ardelia's, 24;
    9555 at 31.73 s: Xaihi's, 27), where the log tools' lists cut it (3, 4, 2 frames). **The logs side with the
    lists:** 9555's Imprisonment burst (on the world's clock from Arcane's cast + 11 frames) is logged 1.46 s after her
    cast, as with no teammate's combo (81.53 s: 1.48 s), where the whole slow-down put it 1.84 s after (−382 ms); her
    touch, Xaihi's and Last Rite's hits after it carry her Susceptibility and gear-set bonus at the logged values
    (assumed ×1.07–1.41 → plain); 7910's touch, Tangtang's and Ardelia's hits likewise (×1.18–1.30 → plain), its burst
    −200 → 0 ms; 1d91's Liino volleys 0.5 s late → within 0.08 s, its burst −292 → −25 ms. A reset still to come
    (TimelineState.resets) now cuts a slow-down of its priority that starts before it, which then doesn't hold the
    reset's caster (her frame 9 comes on time): engine assumption `combo-reset`, default `reaches` (`resets` the old
    rule). The lists already cut so (withResets). `replay --stops` over the development and verified logs since: no
    length difference left; one-sided only a skill's own slow-down at its jump's frame beside the frame-0 one (Rossi's
    combo_3 judged late, Pogranichnik's combo, Purrchena's shielded combo: "covered", the same holds), 3f78's Rossi cast
    at 50.13 s (not in the lists), and Liino's ultimate at −2 s in two multi-target logs (7b4e, dd08). **Open (round 97):**
    her touch comes later after her cast event inside a teammate's combo, median 12.9 frames over 37 combos, than
    elsewhere, 6.9 over 203 (the earliest 5% at 3.8 both; scripts/probes/timing/reset-touch.ts): the slow-down holds the
    event or the touch some more than the model has it. Measured: development 5 better (7910 plain 324 → 339, 1d91 336 → 341, c83c
    563 → 569, 489c, db87), 3 worse (8915 −6 plain: the hidden holds placed again move a unit to 90–95 s, where it holds
    a Corrosion the log doesn't list, ×1.015; fc63 +2 mismatch at 107.97–108.33 s, where her Susceptibility now covers
    two hits the log reads without it, among five replay-only Typhoeus combo landings; 6339 damage 35.7 → 37.5%,
    Laevatain's 35.70 s battle skill lost its landing in a log already off by a third); earlier pending 9555 mixed
    (plain 261 → 270, per hit closer); hold-outs 1 better, 1 worse. **Purrchena's combo (round 8: 30 list-only stops in
    04d4 and 99fb, 6 the other way), fixed 2026-11-23:** two causes. (1) Her combo has no hits of its own (the giftbox
    deals its damage), so no landing shows its path, and the lists kept every slow-down (0, 210, 270) for every cast:
    the unshielded casts' phantom 210 and 270 slow-downs 7 and 9 s later. Without a landing the lists now take the path
    with no conditional jump (logcasts.ts pathOf). (2) The engine's shielded path from 210 reached the frame-270
    slow-down, though the combo casts her loop at 250 (a CastSkill of her own skill on the timeline): SkillTiming.recasts
    end a path's slow-downs as an end does (pathSlowdowns), her shield's extension on that path 41 − 13 frames. Left: her
    5 shielded casts (and one of Rossi's combo_3 on its late path, 99fb 39.43 s) carry the path's own slow-down at the
    jump's frame beside the frame-0 one the lists have; it's covered (the frame-0 one runs lower at every frame: 13.2
    frames held either way), so the holds agree. The replay's record kept one per start and priority until then
    (replayrecord.ts), which had hidden these and Rossi's and Pogranichnik's like them.
  - **The application's logged ms (a7a7 3.87 s and 20.53 s, 489c 49.31 s):** readings that put the log's ramp ahead
    of real time since its `since` (a7a7 20.65 s: step 1 at 0.12 s), so the application was earlier than logged.
    a7a7 3.87: Arcane's battle-skill event at 2.31 s puts its hit (frame 20) at 2.98 s, just before Liino's combo
    stop (3.00–3.93 s), and the log has it at 3.86 s, the stop's end (a hit before a stop logged at its end); the
    placement starts the cast from the hit through the stop (castStart, heldStart: 2.56 s, never before the event),
    so the replay's Corrosion comes at 3.86 s and misses the 0.32 s of world time Liino's stop lets through. A pair of
    readings doesn't depend on `since` (ramp-pairs.ts): without it, a7a7, 489c and 9a80 need no hold below zero.
    Not built: castStart taking a battle skill's event over the held start when a stop starts within a few frames
    of event + hit frame.
  - **Left (ramp-pairs.ts, 150 ms a side, readings inside stops left out):** Rossi's combos in 3f78 (combo_2 at
    5.77 s and combo_3 at 7.80 s: 0.87 s held where the pairs allow 0.72 s) and 4a64 (combo_3 at 8.93 s: 0.35 s where
    0.14 s), her combo_3 carrying two dilations at frame 0 (0.4 s in priority −361293424, 0.633 s in the combo
    priority) that the engine takes at the lowest scale (2026-11-23: either alone holds only 1.5–2.2 frames less,
    3f78's excess 167 → 114–135 ms: "3f78 and 4a64", not built); Zhuang Fangyi's ultimate in 4d60 placed from its cast
    event (73.63 s: 2.60 s held, 2.43 s allowed).

**Still possible / open:**
- Where in a window the holds fall: half the units are placed only to 3 s or worse; the least total misses dodges no
  clock sees.
- Which combo slow-downs hold Corrosion's ramp less than the engine: answered in part (above, 2026-11-23: freezes,
  Arcane's reset, the application's logged ms); left Rossi's two-dilation combo_3 (whether one priority outranks the
  other, or the latest replaces the earlier: the data names the tags, not their order; worth 1.5–2.2 frames either
  way, 2026-11-23) and whether one combo's
  dilation replaces another's in general (latest wins) rather than the lowest scale (the logs' steps can't tell them
  apart: the curves differ by tens of ms). Si's hits keep her own cadence while Arcane's combo slow-down runs in
  3f78's opener (2.10–2.73 s): a combo's caster may not be held by another's combo slow-down at all.
- **What else besides dodges** (holds a dodge can't be): 12 units fall in hitless spans of 3 s or more (0c14, 458b, a9d7,
  abfd, b6aa, c4f3, de6a: pauses the log's clock runs through, as 9c0b's and 4d60's); 9c0b's ~7.5 s after Laevatain's
  ultimate is placed only 3.9 s (its Forgeborn and Amp runs conflict, 7 dropped). Holds inside ultimates' stops: 489c's
  Amp asks 3 s more inside 24.7–30.6 s, where three ultimates and a combo overlap (the placed stops leave 3.3 s of world
  time there), against Wolven Blood's 2.3 s over the same span: the stops of overlapping ultimates held longer than the
  lowest-scale union (ruled out as a sum in 4f7e, not as something less). Ticks inside the Stagger running fast across
  placed stops (489c 52–64 s, −0.2 s a pair): stops in the Stagger holding the enemy's ticks less than the engine says.
- The other direction: runs that end before the replay's expiry (about 7%: a refresh or a cut the replay doesn't make,
  or a kit's duration).
- Liino's beats running fast (4d60 1.36 s for 1.5) are the other direction: not a hold.
- **Rossi's combo Crit DMG window: fixed (round 143, both engines).** A combo's slow-down holds the buffs its caster
  gives herself in it, as it holds every other, a self buff's first tick too; round 30 had exempted them on two readings
  that were the placement's. What decides it: of the ten ends of Rossi's buff known to 0.6 s, five fit the rule with no
  hidden hold, where the exemption asks for 0.2 to 0.4 s at least in each, the rest of her slow-down
  (scripts/probes/rossi/combo-crit-holds.ts; her second sequence had stood 0.33 s late until round 89). All 37 windows
  don't separate the two: each leaves one it can't explain (8f32 84.97 s). Si's listed ATK buff (combo_p2_atk) seemed to
  end 0.3 s too soon because her combos stood 0.27 s late (the batched slashes, "Replay-only and log-only trigger landings"
  item 2); now one run needs the rule (f4d7 57.53 s) and one ends 0.1 s too soon for it (a7a7 21.60 s). On top of the batch
  rule it moves the hold-outs' mismatch 10.5 → 10.4%, their mean |damage error| stays 3.0%. Worth +0.1 to +0.4% on the Si,
  Mimino and Rossi team, nothing elsewhere. **Still open, the
  hidden holds' placement:** 802e loses the buff on Rossi's last ultimate hits (59.0 s, the fight −13.3%), which need 0.47 s
  of hidden hold after 33.17 s: Si's buff asks for it too, Corrosion's growth refuses it; early windows ask more than is placed
  (802e 4.33 s: 1.7 to 2.1 against 1.1 s, 9a80 7.30 s: 2.2 to 2.6 against 1.4 s).
- Gilberta's 5 s Susceptibility listed
  8.6–12.5 s (beyond 40%: a refresh?); her Vulnerable stacks outliving 20 s by 0.4–1.6 s on the tower bosses: within
  what dodges hold (4360 fixed 2026-11-23: an instance buff's run as a clock; 9847 open, "Gilberta's Susceptibility").

- **Rossi's Wolven Blood is not on a clock of its own** (2026-11-23): the data has no time scale of its own
  (buff_wpn_sword_0022_final and _layer: onlyUseSelfTimeDilation and useTimeDilationDt false, as on Si's Amp); its
  bounded runs last 19.5–20.8 s of world time under the placed casts' stops (d572 four, 2fd9, 99fb, 489c's second),
  489c's first 21.9–22.3 s (the overlapping ultimates above). Its misfits are its start: the 16th layer. 489c's second
  final is listed from 55.61 s, on a power attack the log gives no crit (and Rossi's next five hits none either: crit
  null), so the replay (crit `never` there) reaches 16 layers at 59.5 s; d572's 9.89 / 79.87 s finals start 0.03–0.2 s
  late in the replay. The replay's 0.1–0.2 s overhang at d572 30.0 s is that start. **Fixed 2026-11-23 (layerCrits):**
  the log lists each layer with its start (`since`, one entry per layer and element), so n layers listed from a moment
  are n crits there (abilityEvent 44: one layer per crit, any hit kind, Seething Blood extras and Lifts included); the
  replay counts as crits that many of Rossi's crit-less hits at the moment, after the logged and shownCrits ones (all
  of them when as many, else the largest when they stand apart ×1.4). Every crit flag of the operator hidden, over the
  development logs: 956 of 973 inferred crits right (0.98; base rate 0.64); the listed starts moved to random other
  moments of her hits (the negative control): 0.63, the base rate (scripts/probes/crits/layer-xval.ts; the test on 489c in
  tests/buffreplay-fixtures.test.ts). 489c's final now starts at 56.73 s (the log's 55.61 s; 55.93 s before the hold
  bounds below moved its bleed ticks); the 1.1 s left is two layers from bleed ticks the replay lands off the log's: the
  47.13 s tick at 46.60 s, before the first final's end (46.60 s) clears the layers, and the 52.18 s tick not at all ("a
  landing whose order the kit doesn't give"). Not crits: the bleed's pinning (ticksShownByHits). d572's
  10.10 / 80.00 s finals (log 9.89 / 79.87 s) are one layer short from ~8 s on, with every crit logged and landed: not
  crits; not traced. The count can't see crits at the cap (a layer at 16 replaces one) or on hits the log doesn't list
  (4a64 18.78 s: six layers from a moment with four logged crits and four crit-less projectiles that don't fit crits).

**Next check:** test 111 (perfect dodges during Si's Amp, counted: whether the holds are dodges at all); a battle
skill's hit just before a stop logged at its end (a7a7 3.86 s: castStart from the event); Rossi's combo_3 dilations;
the Stagger's ticks across stops (489c).

## Laevatain's Twilight runs longer than its model (tests 17, 18, 21; 2026-11-22: her buffs' clock, not Twilight's)

**Shows (2026-11-18, replacing the 2026-11-16 brackets):** the 22 Twilight windows of
the 18 Laevatain logs, each bracketed by her last enhanced cast and her first plain cast
after it (the placed casts, `efsim zmdlogs casts`), against the replay's Twilight
(`efsim zmdlogs replay <log> --kit-buff chr_0016_laevat:twilight`), its holds counted
with the kit's duration set long so that an early end doesn't drop the later holds
(scripts in scratch/: twilight2.ts, dneed.ts, holds.ts). The base duration from the press
each closed window needs on top of the holds the engine counts (her battle skills'
pauses, her combos' 1.9 s and slow-downs, others' stops): 458b 80.3 s 17.6–19.6 s,
458b 156.3 s 18.8–19.4, f879 45.4 s 17.1–18.2, f879 97.8 s 18.9–19.6, c83c 42.5 s 20.1–21.6,
e49e 55.2 s 17.6–18.6 (its first combo, logged at 54.86 s, is before the ultimate),
0206 41.7 s 19.2–19.7 (two targets); 9c0b 2.9 s 21.5–23.0 (no hit by anyone for the
first 10 s: left out). The engine since 2026-11-18: 17.03 s (15 s after her own stop,
engine assumption `buff-in-stop`).

**Ruled out:**
- Twilight running through her own stop (15 s from the press, the kit's default until
  2026-11-18): every closed window needs at least 17.1 s.
- Her ultimate placed at its cast event (the stop's end) instead of its press: fixed
  (castassembly.ts `loggedCastStart`, another's hit within 0.5 s after the event); in 6
  windows that had moved the window 2 s later.
- The battle skill's pause at its full 115 frames (no jump skips): f879 45.4 s, 458b
  156.3 s, 0206 and e49e would end after the first plain cast (and test 17's timings
  say the jumps skip).
- A constant on top of 17.03 s, or show_weapon's 16 s as Twilight's length: f879 45.4 s
  allows at most +1.2 s, f879 97.8 s and 0206 need at least +1.8 s, c83c +3.1 s.

**Diagnosed (2026-11-22): the excess isn't Twilight's.** Her weapon's 20 s buff,
Forgeborn Scathe's `buff_wpn_sword_0006_valid` (listed on her hits; created by the same
ultimate, at its stop's end, with none of Twilight's own pauses: no combo channel, no
battle-skill pause), runs past the replay by about as much in the same windows. Each
window's bracket, as the residual over the replay's end with every hold the replay
counts (holds taken from a run with the buff's duration set long; instances' starts, not
the placed casts, so the numbers differ a little from those above; Forgeborn's end
bracketed by its last listed hit and the next hit of hers that doesn't list it, `efsim
zmdlogs lanes <log> --buff sword_0006`; scripts scratch/twl/both.ts, fit.ts, fg.ts):

| window (press) | Twilight's residual | Forgeborn's | Twilight − Forgeborn | her combos, battle skills, others' ultimates |
|---|---|---|---|---|
| 0206 41.7 s | 2.19–2.71 | 0.16–3.31 | −1.12–2.55 | 2, 2, 4 |
| 458b 80.3 s | 0.55–2.54 | 1.09–2.11 | −1.56–1.45 | 2, 1, 1 |
| 458b 156.3 s | 1.77–2.41 | 0.89–1.34 | 0.43–1.52 | 2, 2, 1 |
| c83c 42.5 s | 3.08–4.59 | 1.66–2.80 | 0.28–2.93 | 1, 0, 3 |
| e49e 55.2 s | 0.94–2.01 (its combo pressed before the ultimate, 2.3 s, taken out) | 0.58–1.73 | −0.79–1.43 | 2, 2, 3 |
| f879 45.4 s | 0.05–1.15 | 1.27–2.27 | −2.22–−0.12 | 2, 1, 2 |
| f879 97.8 s | 1.84–2.54 | 1.73–3.07 | −1.23–0.81 | 1, 1, 1 |
| 3440 43.4 s (bracket 4.7 s wide) | 1.32–3.74 | 3.12–5.01 | −3.69–0.62 | 1, 1, 1 |
| 9c0b 2.9 s (no hit for its first 10 s) | 4.45–5.97 | 6.06–7.77 | −3.32–−0.09 | 1, 1, 3 |

Twilight's residual spreads over 0.05–4.6 s; with Forgeborn's taken off, what is left
contains 0 in five of the nine windows and misses it by 0.09–0.43 s in four, both ways
(458b 156.3 and c83c a little long, f879 45.4 and 9c0b a little short), about the
brackets' placement error (±0.3 s). So Twilight's own model (15 s after her stop, her
combos' 1.9 s channel plus slow-down, her battle skill's pause with the jumps skipping)
holds; what runs long is the clock of her buffs in these windows (all of them: Scorching
Heart's natural ends outside Twilight run 0.2–1.5 s past the replay in 8 of 9 lanes,
`efsim zmdlogs raw <log> --buffs ignore_fire_resist`). No change to the kit: a longer
Twilight would put a world-clock effect into one kit. Kit assumption
`laevatain-twilight-clock` (reading `forgeborn`: +1.8 s, the median of Forgeborn's) is
the switch for how much rides on it (Ink Melt: +3.80% ± 1.30 sustained DPS, 32 paired seeds).
Measured as a kit change (Twilight 17 s on every Laevatain log): no verdict moves, the
development and hold-out rows unchanged (the replay takes her enhanced casts from the log).

**Ruled out (2026-11-22), each against the nine brackets:**
- A constant on top of the model: c83c needs ≥3.08, f879 45.4 ≤1.15 (and Twilight 16 s,
  show_weapon's, is +1: misses 0206, 458b 156.3, c83c, f879 97.8, 9c0b).
- Per combo, per battle skill, per other ultimate or combo, and any two of them with a
  constant (scratch/twl/fit.ts, a grid over the coefficients: no 1- or 2-feature model
  fits all eight closed windows); her combo's hold other than 1.9 s (one combo: c83c
  ≥3.08 over the model, two: f879 45.4 ≤1.15).
- Her attacker hit-stops (HitStopAction in ult_attack1–4, the battle skill, the combo:
  2.1–3.1 s per window) at any fixed fraction: 458b 156.3 allows ≤0.80 of them, c83c
  needs ≥1.45.
- A clock rate (residual ∝ window length): f879 45.4 ≤3.9%, c83c ≥10.5%.
- Others' stops longer than their UltimateTimeAction: the hit-free gaps around them
  bound it (c83c's three at most +1.6 s, it needs 3.1; f879 97.8's Camille +0.1, it
  needs 1.8).
- The Stagger (and its 2 s recovery): c83c and f879 45.4 each have one ~14 s Stagger,
  residuals 3.1+ against ≤1.2.
- P5's kill extension (potential_5: +extend_duration per kill in Twilight): c83c is the
  only P5 window and a single enemy with no kill.
- A refresh of Twilight: by a combo to 15 s (458b 156.3 would end 5 s after its
  bracket), by a Scorching Heart (re)start or Melting Flame (no data mechanism: `efsim
  gamedata who buff_chr_0016_laevat_ult_end` names only her combo, potential_5 and
  show_weapon's start; per-start fits disagree, c83c 1.54–2.30 s, 0206 1.10–1.36).
- The window starting later than the press: her own stop's hit-free gaps are 2.14–2.54
  s (2.03 modelled); c83c's press is already the latest its cast event allows.
- An enhanced step after the end (each ult_attack checks ring_start_asset at its frame
  0 for the next step's ComboCacheAction): taking the bracket's low end back one step
  still leaves c83c ≥2.39 against f879 45.4 ≤1.15.

**Still possible (the buff clock, not Twilight's):** holds the replay can't see: perfect
dodges (buff_common_dash_behit_listener: a 0.6 s world TimeDilation, the dodger exempt;
the engine has it in simulations, `--dodge`, but the log doesn't record dodges), world
pauses at a fight's start (9c0b: 10 s with no hit by anyone after her ultimate,
Forgeborn +6–7.8 s), hit-stops holding the hitter's own buffs in part. **2026-11-22,
"The buff clock" above:** every team's buffs run long the same way, on one clock per fight
shared with the enemy's ticks, its holds about a perfect dodge's 0.512 s each and never while
the enemy is Staggered; 9c0b's ten seconds a pause; hit-stops ruled out. The replay now keeps
a listed buff on to the log's end (`hidden-holds`), Forgeborn and Scorching Heart among them;
Twilight's own windows come from her logged casts and are unchanged. Liino's beats and
volleys (below) and Rossi's crit DMG window (9a80) run slow the same way; cooldowns don't
(test 18: 58 combo pairs within their cooldown), so it isn't the log's clock as a whole.
A Twilight-only remainder within ±0.5 s (the four near misses) is not excluded.

**Next check:** the buff clock over every log, not Laevatain's: each listed buff with a
natural end against the replay's (Forgeborn and Scorching Heart here), the excess per
window against the team's dodge SP (perfect dodges give SP) and against the hit-free
gaps.

**Round 53 (docs/journal/2026-12-06-07-round-53-laevatain-a-tick-drops-no-jump-twilight-s-windows.md): with the
placed hidden holds, the windows scatter both ways.** The 29 windows of her 23 logs, Twilight's kit duration set to
60 s so no early end drops a later hold, each closed window's base (bracket less every hold the replay counts by
then, per kind: her combos, her battle skills' pauses and their cut, others' ultimates, others' other casts, the
placed hidden holds, from `zmdlogs replay --trace-buff chr_0016_laevat:twilight` with a scratch kit edit, and `zmdlogs casts`): 14 closed within 4 s. Long side: 0206 41.7 s 18.72–19.24, c83c
42.5 s 18.61–20.12, 8056 116.0 s 18.27–21.70, 9c0b 2.9 s 17.89–19.17, 458b 156.3 s 17.73–18.37, 3440 43.4 s
17.39–19.87, f879 97.8 s 17.34–18.04; short side: e49e 55.2 s 14.81–15.75 (17.2–18.2 with its pre-ultimate combo out),
f00d 60.8 s 14.81–15.96, 8056 12.9 s 12.54–16.43, f879 45.4 s 15.89–16.96; 458b 80.3, 8555 84.5 and f4d7 72.9 s
contain 17.03. The model (17.03 s from the press) misses 11 of 14 by 9.76 s in all; the best constant, 17.39 s,
9.02 s; reading `forgeborn` (18.83 s) 13.92 s. **Ruled out (round 53):** a kind of stop that doesn't hold Twilight
(others' ultimates out: 16.72 s missed at the best constant; others' other casts 9.60; her combos' 1.9 s 11.06; the
hidden holds 10.45; and every union of them worse than the model); Arcane's ultimate_skill2 (+50 frames) not
holding it (f00d and e49e would fit, c83c and 9c0b miss by more); her battle skill's pause uncut and no combo hold
(6.98 s, the only rule below the model's, still no constant inside every bracket: 20.91 > 16.56); the Stagger (no
order by it, `zmdlogs replay` STAGGER lines beside the windows). Forgeborn's 20 s buff (none of Twilight's own
holds) now ends within 0.3 s of the replay in 17 of the 19 runs of those ten logs (`zmdlogs kit-lanes --kit-buff
chr_0016_laevat:wpn_sword_0006.valid`); f00d's (60.78 s) and 8555's (86.56 s) the replay keeps ≥0.6 s past the
log's listing: the clock there counts ≥0.6 s of holds the game doesn't, and f00d's Twilight is too long by 0.35–1.9 s
beyond that. (f00d's was its press, 2.03 s late until round 124: pressed at 58.73 s, inside Camille's stop, its own
clock is (14.03, 15.17], the kit's 15 s inside; what is open there now is the item "f00d's Stagger" below.) So the
scatter is Twilight's own: c83c's window, with
one combo and no battle skill, still needs 1.6 s more. **Still possible:** Twilight's own holds varying
by window (her combo's ult_end re-created every 0.1 s over frames 0–57, stacking type 5 read as adding time, as
potential_5 uses it; her battle skill's pause by the path its jumps take), and the placement of her first plain
cast, with no bias the logs show for a simulation (best constant 0.36 s over the model, misses both ways): the
kit stays at 17.03 s, `laevatain-twilight-clock` `model`; in-game test 21's "How" times it.

**Round 55 (docs/journal/2026-12-06-13-round-55-laevatain-a-whiffed-tail-one-jump-rule.md): the gating brackets
over every Laevatain log scatter; no duration fits them all.** `efsim zmdlogs gating --kit-buff
chr_0016_laevat:twilight --all --long` (Twilight on its own clock: the time since the press less every hold the
replay counts by then), 24 windows over 18 logs: 3 with the kit's 15 s inside, 8 short, 3 long, 10 with a bound
missing. Long side f00d 60.8 s (12.80, 13.93], f879 45.4 s (13.87, 14.93], 8056 12.9 s (10.50, 14.40]; short side
9c0b 2.9 s (19.30, 19.90], 458b 80.3 s (18.33, 18.97], c83c 42.5 s (16.57, 18.10], 8056 116.0 s (16.23, 19.67],
8555 84.5 s (16.27, 18.30], 458b 156.3 s (15.70, 16.33], f879 97.8 s (15.30, 18.23], 8555 3.9 s (15.13, 16.57]. No
duration lies in every bracket (f00d's upper 13.93 s against 9c0b's lower 19.30 s, 5.4 s apart), so no kit value:
the round-53 scatter, on Twilight's own clock as the gating view reads it. The kit stays as it is (the data's 15 s
on Twilight's own clock, about 17 s from the press).

## Ultimates still over each other (round 124)

An ultimate starts only once no other's cinematic runs (engine assumption `ultimate-in-stop`: every pair by hand there),
so every pair the placement leaves over each other (tests/logcasts-stops.test.ts's list, 11) is misplaced. logcasts.ts
turnsBefore put seven pairs in turn. Where the rest should stand, and what keeps the placement from it:

- **b6aa 35.4 s:** Si 33.36–35.30 s, Arcane 35.41–36.98 s. Si's first slash at 37.56 s says 0.2 s later: a combo's
  slow-down of Arcane's (37.27 s) and its hidden hold lie between. **cb92 60.4 s:** Arcane's in the quiet 57.55–59.33 s,
  Tangtang's in 59.43–63.14 s; hidden stops of combos between.
- **4a64:** 23.1 s, Rossi's, Si's and Gilberta's stops (5.57 s) in 5.48 s: Rossi's and Si's first hits come a frame after
  the last stop's end, 5 and 6 of their frames early. 67.1 s: Si's from Gilberta's stop's end at 65.28 s, with Gilberta's
  hit at 65.55 s inside it. 62.0 s is 2 frames.
- **d9e5's opening:** everything before the first hit (4.42 s) is quiet, so nothing decides it (moving Gilberta's to 0.69
  s made it worse, docs/tried/2026-11-25-in-turn-chains.diff). **2ffa:** four ultimates, 7.9 s of stops in the 7.0 s
  quiet before 57.53 s; the first's may be the 1.77 s from 48.76 s.
- **Ultimates known only by an event** aren't put in turn at all: f00d's Laevatain, 4d60's Zhuang Fangyi, dbae's Xaihi.
  f00d in turn (Camille 56.19–58.62 s, Laevatain 58.62–60.78 s) goes −0.5 → +0.1% and its dropped hold bounds 10 → 5; the
  same crude edit for all three made 4d60, 04d4 and dbae worse. **Not tried:** a multi-hit ultimate's slashes as a second
  clock for where it began.
- **2ca3 15.8 s (Kay, Typhoeus)** doesn't fit in turn by 1.1 s, the one clear case against the rule. The log has a quiet
  stretch of 4 s right after it and 8.5 s of hidden holds.
- **9c6e 70.4 s:** Liino's is no ultimate: hits of a third target, whose keys' slots the other two's hits took.

**Fixed (round 124): a late hit read as a second ultimate.** 11 of Liino's 43 placed ultimates came 1.1 to 5.0 s after
her last one and two of Snowshine's in 04d4: her soundwaves and finale wait behind the ultimate a teammate presses right
after hers, too long for her running cast, and the new one's stop stood where the teammate's should. Such a landing now
joins the cast before it when a new one would start inside the kit's cooldown (no kit shortens an ultimate's). An
exception for a cast whose own event says it was pressed can't be read for Liino, whose song writes one on every beat,
and Snowshine's two have none.

**A combo can be pressed inside a stop:** 59 combos and 4 battle skills start before a teammate's ultimate stop has ended
by their own frames, up to 1.3 s before, with their first landing well after the stop (`node
scripts/probes/timing/ultimate-turns.ts --others --list`); 26 more land in the batch at its end, which says nothing. So
only ultimates wait.

**Open, f00d's clocks lose about 2 s before 65.6 s (round 124).** Laevatain's ultimate read at its press (58.73 s,
inside Camille's stop 58.37–60.67 s) took away the 2 s stop the replay had made after it, which had hidden this: Si's
Artful Intent of 44.67 s now ends 1.8 s before the log's (its burst at 78.12 s −7%), Camille's wpn_lance_0015 Heat buff
from 44.34 s is 3.04 s late (1.13 s before) and her ATK one from 49.22 s ends 4.49 s early (0.42 s before). It isn't
in the Stagger after it: the log's runs 65.60 → 83.41 s allow at most 1.08 s more hold and Laevatain's 72.93 → 85.26 s
at most 0.46 s. **The likely cause:** the two stops came one after the other (above), 1.93 s more of stop than the
placement gives them.

## Arcane's Array Arcana on a knife edge (0206, b6aa): closed 2026-11-13

**Shows:** 0206's Arcane (Intellect 472.44, Will 473.50) had a 12.15 s
combo gap, INT's 12 s, with WILL's Susceptibility.

**Settled:** 0206 is from game 1.5 (2026-10-04, parser v57), the only
pre-1.6 log of hers; the owner copied its exact loadout in game 1.6:
Intellect 472, Will 473, WILL mode, combo cooldown 18 s. Every game-1.6
WILL gap is 16.9 s or more. The engine (1.6) is right. Possibly a 1.5
bug fixed in 1.6 (the owner). The game does
decide her mode in two places (the skill condition table's lizhiyan_wisd
for the talent's cut and the skill set; her passive buff's CompareDeckAttr
for her skills' branches), but nothing now shows them disagreeing; the
stat-panel warning added for it was removed.

**Still possible (low priority):** a whole-parts tie (b6aa: 431.44 /
431.50) splitting if one check floors; 3f78's and e989's gaps ~1 s under
18 s (no cut source in the data).

## Buffs a cast consumes ended at its planned last hit: closed 2026-11-14

**Shows:** Si's combo final lost Jade Vessel's next-combo DMG and
Yinglung's Edge when it landed after the frame planned at the cast: 0eef
(10 frames late, 179,405 against 379,860 logged), bdf2 (1 frame, ×1.456),
9a80 (her combo stretched by her ultimate: 20 mismatches).

**Settled:** a consumed buff (and Link) acts on every hit of its cast
however late it lands; it ends the frame after the cast's last own hit has
landed (casting.ts settleCastBuffs). The game's attached buff checks the
cast's ID (buff_equipsuit_attrisuitup_02: CheckSkillCastId, 20 s). bdf2's
final is now exact (287,297); 9a80 Si 20 → 14 mismatches; 0eef's final
266,134 (the rest: its unlogged crit and Liino's stance ATK, "Liino's
stance ATK ends early"). Free simulation too: another's stop inside the
caster's own combo slow-down holds its hits more than the world.

**Still possible:** the game's `finishWithNextSkillIfNotInherited` ending
such a buff at the caster's next skill: 9a80's combo hits keep it across
her ultimate (cast during the combo), so not for every next skill.

## Buffs through stops: the log lists them longer than the damage says (Si's Amp, Ardelia's; 2026-11-14)

**Shows (two sonnet diagnoses):** the log lists Si's ultimate Amp 0.5–2.5 s
past the engine's end: db87 to 48.7–49.0 s (engine 45.7–46.6), 458b
(ult 76514) to (96.7, 97.4] s (engine (95.6, 96.3]), 458b (ult 152238)
(173.4, 174.1] (engine (173.2, 173.4]), 489c (ult 87091) past 108.6 s
(engine (107.3, 108.0]). Ardelia in af7b: her weapon's Arts DMG Taken
listed to 63.5 s (engine 56.9), her Susceptibility to 72.1 s (engine
~69.9); 791: her funnel_0016 ATK listed to 62.9 s (engine 59.4).

**Found (opus):** where the damage decides, it fits the engine's end, not
the listing: db87 Arcane's 7 hits 47.3–48.8 s and Camille's 3 hits
46.6–48.7 s fit without the Amp the log lists; 458b Wulfgard's 11 listed
hits fit the engine 3, the log 0; 489c (ult 24447) Rossi's 15 hits
42.6–58.7 s, where the engine has it and the log doesn't, fit the engine
6, the log 0; af7b's Susceptibility 70.5–72.1 s fits the engine 12–15,
the log 0–2. The hold itself is right in db87: the Amp's hits put its end
between 45.7 and 46.6 s (Camille's ultimate hits at 44.7–45.6 s with it,
at 46.6 s without; unheld it would end at 41.5 s), and the engine's 151
frames of stops put it at 46.5 s. So team buffs are held by others'
stops as the engine has it (B11), measured by damage in one log.

**Ruled out:** a longer hold for team buffs (the damage); per-operator
clocks for Si's Amp (the "Amp on Laevatain to 53.7 s" were her Combustion
ticks, which keep the attacker side from their application; Si's and
Laevatain's listings end at the same 49027 ms boundary);
`useTimeDilationDt` as what tells buffs apart (false in 1436 of 1450
BuffData files, Si's atk_buff_2 and funnel_0016's ATK alike); and in db87
not even every slow-down holding for its whole length reaches the listing
(47.2 s against 48.7).

**Still possible:** af7b's Arts DMG Taken at 59.6–63.4 s fits the log
(Liino 19 of 21 hits, Typhoeus 11 of 13), but the replay lacks Liino's
logged ultimates at 59.9 and 64.5 s and makes Ardelia's ultimate four
times (57.6–60.2 s), so its stops aren't the game's: recheck after the
cast placement is fixed (logcasts.ts). 791's ATK at 59.2–62.7 s fits
neither (0 / 0 / 10), and every Susceptibility she applies refreshes it
(funnel_0016 int_susceptibility), so its listed end may be a refresh.
Whether a combo slow-down holds buffs by its lost frames (engine) or its
whole length: under a second each, no log separates it. Why the log lists
a buff 0.5–2.5 s after it stopped acting: unknown (a ZMDLogs lag?). Over every
log (2026-11-22, "The buff clock") the damage sides with the listing past the replay's expiry (802
hits against 92): db87's are the exception, not the rule. The
enemy clock: db87's Combustion ticks are 1024–1025 ms apart with nothing
between, and 90–180 ms further apart than the modelled holds across each
stop (a clock ~2.5% slow against the log's, or holds a little longer).

**Next check:** in-game test 107 (Si's Amp across three ultimates); af7b
after the placement fix.

## Liino's volley doubles in 1d91: closed 2026-11-18

**Shows:** 442 at 1990 ms, 886 (2.007×) at 13713 ms, later 985, 1152.
**Cause: the team's buffs, not the volley.** Once the replay lands the
volleys (the next entry), 1d91's 886s match the engine plainly: from its
second volley on the volley carries Ardelia's Arts Susceptibility (0.28)
and Tidal Murmurs' Arts DMG Taken (0.16), Arcane's WILL Susceptibility
(0.096) and the usp02 set's DMG (0.16), ×1.28 × 1.352 × 1.16 = 2.007 the
first's (`efsim zmdlogs hits --json` on 1d91, t=13713: plain, predicted
886). 1d91 lists none of Liino's buffs and no teammate's on her, which is
why the log looked unbuffed. 4360 (419 → 785) and 9090 (388 → 567) are
the same: the first volley comes before the teammates' debuffs.
**Left:** the first volley (1990 ms) landed nowhere: her stance was cast
before the log began (fixed 2026-11-22: next entry, "stances cast before
the log"). The volley at 51.0 s is ×1.11 the engine's (985 against 886), 62.2
and 64.0 s (1152 = 886 × 1.3) are under the log's Stagger, split in two
by a stop.

## Liino's volleys: a 10 s timer, reaction or not (in-game test 26 from the data and the logs, 2026-11-18)

**Shows:** 9090 logged 10 volleys, the replay 1 (the kit's reading B of
test 26: an Arts Reaction while her listener is up, then 10 s of
cooldown); no reaction hit is logged in the 2 s before the one at 15.2 s,
and its first comes 1.9 s after her cast, before any reaction.
**Cause (the data):** buff spelllnfliction_extraattack (the battle skill's
frame 45) ticks every hit_tigger = atk_trigger (10 s), the first at once
(waitFirstTriggerInterval false), and each tick launches the volley at a
marked enemy within 20 m; the tick's first condition, CheckBuffIdInContext
spelllnfliction_hit (the 2 s mark an Arts Reaction leaves), has
`isEnable false`. `efsim gamedata tree` left disabled actions out as
defaults, so the condition read as live; it now prints `DISABLED`.
**The logs agree:** 103 volleys in 24 Liino logs, 10.0–11.7 s of world
time apart (time stops taken out; `scratch` count over all Liino logs,
logcasts `worldMs`), also with no stop between (1d91 11.29, 4bfe 10.70,
8915 11.67, a7a7 10.02, c6d8 10.70 s); a stance's first comes 1.6–2.4 s
after its first projectile (the kit: 1.9 s), with no reaction needed.
**Fixed:** the kit's volley_window ticks every atk_trigger from frame 45
and fires the volley (kit-liino test). The game's clock for it runs
slower than the replay's world time (mean gap ~10.5 s; her beats drift the
same way, "Liino's battle-skill presses" above), so the replay takes each
tick from its logged volley (`KitBuff.ticksShownByHits`, buffreplay
`loggedTickLandings`): held to one up to 5 s later, brought forward to one
up to 5 s sooner. 9090: Liino's volleys 60 logged, 58 replayed (the first
volley's last two lie after Arcane's combo stop at 2.5 s), her totals
−10.4 → +2.5%.
**Ruled out:** the volley waiting for a beat (but for the 37 at 0 ms,
below, the volleys' offsets from the last logged beat spread evenly over
0.1–3 s); a cooldown from a reaction (9090's first volley comes before any
reaction, and its 15.2 s one has none in the 2 s before).
**Decided (2026-11-22): the events at a volley's first hit are beats.**
30 of 104 volleys have a Liino battle-skill event at their first hit's ms;
every one comes 2.5–6 s after her previous event (3.0–3.5 s most), and her
next event 3 s or more after it, where the volleys without one come 0–2.9 s
after her last event (`scratch` count over every Liino log): a beat due then
is logged at the volley. 10 of 25 of them in logs listing her weapon's heal
ATK have a heal at the event's ms, as 174 of 258 plain beat events do.
Read as no beat (1d91: plain 328 → 331, no other log moved; after the
stances before the log, below) they'd lose those heals; kept as beats.
**Fixed (2026-11-22): stances cast before the log.** 1d91, 7910, 4d60 (and
a7a7, af7b) begin inside a Vocalist Stance: 4d60 lists its ATK since
-811 ms, 7910 since -576 ms, a7a7 -1776, af7b -1444; 1d91 lists none, its
first volley at 1990 ms with the volley's own event. The replay made a
stance at the first event instead, so its first volley landed nowhere and
the stance's projectiles and volley came as its own. Now (buffreplay.ts
`castsBeforeLog`, `withCastBeforeLog`) a stance whose buff's listing starts
before the log, or whose first shown volley no cast could have opened, was
cast before it: its timer and beats run from there, its hits and the
volley launched before the log (the fight hadn't begun) aren't replayed.
Development plain 52.0 → 56.1% with the beats' fixes (scoreboard; 4d60
386 → 677, af7b 105 → 414, 1d91 280 → 328). Liino's damage error: 1d91
+14.8 → +11.6% (the rest: its last Cosmovoice's beats, never logged), 7910
−7.9 → −7.1%, 4d60 −6.4 → +8.5% (two replay-only beats and a finale after
her last logged hit at 170.9 s), a7a7 +7.5 → +0.2%; af7b's teammates (her
stance ATK from the start): Typhoeus −7.8 → −4.6%, Ardelia −6.0 → −2.0%,
Arcane −7.2 → −4.5%, its Liino −5.8 → +10.5% (her volleys now land; two
replay-only ones at 47.1 and 57.7 s where the log has none: her ultimate,
whose Cosmovoice the log lists from 56.50 s, is placed at 57.4 s from its
projectiles, which flew 3.4 s; the 47 s one is due on the kit's 10 s where
her logged volleys came 11.7 and 11.5 s apart, its tick then inside her
combo at 47.97 s, which drops a volley still to launch).
**Still possible:** the game's slower clock: hit-stop or a time scale on
Liino herself (useTimeDilationDt false on the buff), or stops longer than
the engine's; the data's listener end at frame 1691 (54.9 s; the kit ends
it with the stance at 60 s, which no tick falls between).
**Next check:** none for the volley. Rossi's bleed ticks take the same
pinning since 2026-11-22 ("Rossi: her bleed" above).

## Liino's Cosmovoice beats: logged at other moments than the replay's (2026-11-18; 2026-11-22)

**Shows:** of her ultimate's 572 checked hits (in-game test 6, decided:
the values hold, 332 plain, dbae 25 of 25), 21 were beats or finales the
replay landed nowhere, beside beats it landed where the log has none: 4d60
82.6–99.9 s (logged 1.35–1.38 s apart, the replay 1.5 s), 7910 59.0–62.1 s,
9090 (finale logged 79.82 s, the replay's 79.03 s), 8915, 9847 one each.
**Cause (2026-11-22): the beats run on a clock of their own, the finale on
the ultimate's timeline.** The data: buff ultskill_music_damage (frame 77,
vfx_music_duration = ultmusic_duration 15 s, triggerInterval
music_damage_trigger = ultmusic_trigger 1.5 s, first tick at once) launches
a soundwave projectile each tick; the finale (soundwave_02) is launched at
the ultimate's frame 508. The logs: without a time stop between, 4d60's
beats are a steady 1.36 s apart in both its Cosmovoices (`zmdlogs cadence
--operator liino --event ultimate_skill_soundwave`), 4bfc's 1.36–1.59,
7910's 1.38–1.55, c6d8's 1.52, while in the same logs the ultimate's
projectiles (fixed frames) keep the kit's to ±15 ms and Zhuang Fangyi's
Empyrean strikes (6 frames) are 189–230 ms apart (4d60 a mean 195, c6d8
234). The song's clock isn't the log's (4d60's 10 beats took 13.0 s of world
time, the kit 13.5) and differs per log; its volleys' timer runs off it the
same way (4d60 9.0–9.4 s, others 10.3–11.7 s). The finale comes 14.3–14.75 s
of world time after the first beat (4d60, 4bfc, 8915; the kit 14.37 s): the
ultimate's timeline, not the song's.
**Fixed (2026-11-22):** the kit's beats are the song's ticks: kit buff
cosmovoice_song (`every` ultmusic_trigger, `noTickAtEnd`: ten beats, never
an eleventh at its 15 s end, as the logs; End Stance ends it), its first
beat the ultimate's own at frame 77 (trigger ult_song, so the placement
times the ultimate by it), the rest `ticksShownByHits`: the replay takes
each from its logged beat, and the song's end with them (one clock: 4d60's
second Cosmovoice, pinned 1.36 s apart, ran on to two replay-only beats).
The finale is the ultimate's own hit at 508, which the replay pins to its
logged landing (End Stance in Cosmovoice leaves a marker, cosmovoice_cut,
that skips it; a launch frame would have held her combo beside the
ultimate until 508). The placement gives a trigger on casts one cast per
anchor (logcasts.ts `anchorFree`: each later beat had made an `ult_song` of
its own). Simulations keep the frames (kit-liino test) but the song, a buff,
is held by every slow-down, Liino's own combo's too, where the ultimate's
frames weren't (the example liino-laevatain: its beats from 10.6 s 0.6 s
later, −0.05%); d774 agrees (beats 2.85 s apart across her combo and Zhuang
Fangyi's, 1.84 s with both stops taken out). An ultimate logged at the very end of another's
stop that covers it was pressed inside it (buffreplay.ts
`loggedCastStart`): 4d60's Zhuang Fangyi ultimate at 157421 ms, Liino's stop
ending at 157.47 s; her Empyrean attacks land from 158.38 s and Liino's
beats at 158.66 and 160.03 s, which a 2.6 s stop from the event would have
held (her strikes there now match plainly).
**Left:** the replay's own stops still differ from the game's around some
beats (4d60 91.2–95.0 s: a replay beat at 92.73 s before Perlica's ultimate
stop, placed at 92.80 s from its hit, where the log has none until 95.01 s;
9847 139.5–142.0 s); a pinned beat at the same frame as another's hit is
ordered by operator id, not the log's order (9847 60.77 s: Gilberta's
ultimate's Arts Susceptibility on the beat, ×1.5). Fixed 2026-12-02: the
finale landing after the replay's Cosmovoice had ended (2de9, 9090, 9c6e,
2ca3) — docs/journal/2026-12-02-03-round-31-liino-s-own-damage-error-ranked-her-finale-inside.md
(still possible: the stance's end as the ultimate's frame 527 on the cast's
own timeline, which the replay's own clock runs 0.2–0.8 s off; only the
finale's own landing reads it now).
Beats the log never shows (1d91's last Cosmovoice from 67.5 s, its
projectiles logged; af7b's after 70.5 s; d774's two): an enemy out of reach.
**Ruled out:** the values (test 6); nine beats; the log's ms running at
another rate than the game's (the projectiles keep their frames to ±15 ms in
4d60, whose beats run 9% fast); adopting each log's shown interval for the
next unshown tick (mean |damage error| over the Liino logs 10.44 → 10.41,
plain ±1: af7b's Liino +10.5 → +2.9%, 9847's +10.2 → +15.6%; not kept).
**Still possible:** what sets the song's clock (frame pacing on the
player's device, a time scale on Liino; nothing in the data).

## Si's Artful Intent bursts that fit no reading (6 of 40)

**Shows (2026-11-14, recordedburst.ts):** the log check values each burst
as the build's ink_damage_rate × every logged hit from Si's battle-skill
hit to the record's end (docs/design/data.md, "What a log check verifies").
34 of 40 single-target bursts in non-hold-out logs fit within the per-hit
rounding (most within ±3: 489c 38772 ms 446279 vs 446281, 9555 53088 ms,
db87 45457 ms, e82d 11111 ms, c3c7 100082 ms; abfd's three at rate 0.11,
battle skill 10; 0c14's first two at 0.17, P1 with battle skill 9 — the
diagnosis's "abfd ×0.84" and "0c14 P1" misfits were the skill level).
489c 5961 ms has no battle-skill hit before it (unquantified). Misfits:

- 0c14 181424 ms ×0.288: the window from the battle-skill hit at
  108670 ms is 73 s long; Si's battle skill is cast every ~3 s from
  116 s with no logged hit. **Explained (2026-11-23):** the record ran
  from a battle skill whose hit the log lacks: 0.17 × every hit after
  155.79 s (from 158.76 s) to the burst is 90,026, the logged value; her
  press at 157.42 s, after the boss's 74% pause (open-problems "Type 50
  Yinglung's Edge", Pauses).
- 458b 85571 ms ×1.065: the log has no hit at all in the 3.2 s before the
  burst (a gap in the log?).
- 458b 131439 ms ×0.98 and a7a7 34593 ms ×0.986: a cut 1.2–1.7 s before
  the burst comes closest (458b ±12 against ±9.5 allowed); a combo cast
  (458b, 479 ms before) may stretch the projectile's 14 frames.
- 6339 19914 ms ×0.66 (logged twice): the slug (eny_0129_slwood_hdg033)
  caps hits mid-fight (11308 ms: 117149 and 98788 both "uncapped
  121248"), as if its HP came in phases; a window from ~11.1 s would fit.
- 9a80 38099 ms ×0.9998: the sum is 1115 too high (one reading), with
  rows the log lists two or three times at 35280–35767 ms.

**Ruled out:** the rate (the engine's ink_damage_rate fits 34 bursts at
P0–P5 and battle skill 9–12); a fixed end lag (fits stop 294–393 ms
before the burst in 3f78 61538 ms, 681–869 ms in 458b 23727 ms); only
Si's hits, or no status hits (every exact fit counts all of them).

**Still possible:** for 0c14, a battle-skill hit the log doesn't have
(resetting the record: SkillData normal_skill sets EntityBB_ink_damage to
0 at frame 0); for 6339, the slug's phase change resetting or splitting
the record (BuffData xianjing_inkhurteffect event 1, hp_zero, adds
kill_damage × rate); time dilation stretching the burst's delay past 1 s;
duplicate log rows.

**Next check:** 6339 and 7b54 (the same slug) with a window from each
phase change.

## 0c14: Si, and Rossi's later windows

Found (2026-11-11): Alesh's weapon at level 60 (her buff-free hits
×0.807 exactly), Rossi's food (Kunst Tube; early hits exact).

**Found (2026-11-18): Si's build is two inputs, food and nodes.** Her
hits with the log's listing in place of the replay's (scratch
recomputation on `zmdlogs hits --json`) are ×1.1543 where she has no DMG
from others and ×1.1322 under Alesh's set DMG (+0.16), whatever the ATK
buffs: a ratio that depends on her DMG bonus is an additive DMG, and only
+0.247 with ATK ×0.962 fits both. +0.2465 is Kunst Tube (all-element DMG),
the food Rossi's and the Endministrator's hits fit; ×0.962 is two
attribute nodes of four (nodes 5 and 7 need trust 300, as in 40d9).
`efsim zmdlogs fit-build`: 46 of 191 hits within ±1, all 25 clean ones
(0 as exported); the next best fits 26. Fixture `buildOverrides`; 0c14
mismatches 212 → 23, plain 77 → 123 (the fight's total +7.5 → +8.5%: Si's
hits were the low ones under Rossi's and Alesh's highs). The earlier "a
food alone" was right: it takes both.

**Found (2026-11-18): the step ×1.0965 at 13.25 s** is Alesh's P3 team
ATK (+0.15, buff_chr_0024_deepfin_potential_3, listed since 13254),
which only her combo's Rare Fin slam gives; with her weapon's team ATK
listed since 12707 (Thermite Cutter on natural SP, which her combo's hook
grants) it says Alesh cast a combo at ~12.5 s whose hits the log hasn't
(her combo window opened by the Endministrator's Crystals shattered at
11.2 s). The replay makes no cast there (no logged hit or cast event), so
it lacks the team ATK until Alesh's ultimate (18.4 s) and the P3 ATK until
her next combo (60.6 s): Si's combo hits from 13.25 s and Si's ultimate's
carry them (log-listing fallbacks now).

**Ruled out:** a food alone for Si (residual 0.91–1.15 with the best);
a weapon level or nodes for Rossi (they only lower ATK; she is predicted
low); for Si either alone (two inputs, above).

**Still possible:** Rossi at 22–40, 62–82, 150–195 s: Wolven Blood layer
and max-stack timing (the log lists two entries per layer), Si's ultimate
window, the Endministrator's ATK buff and Razor Clawmark timing (the
engine has Razor Clawmark's 0.12 at 52–60 s, the log doesn't). Si: her
combos' Yinglung's Edge count (82.2 s one layer fewer: fixed 2026-11-22,
a Final Stroke the replay inferred from the mark's own burst; 122.5 s one
more: her press 7.7 s after her battle skill; 167.1 s one more and Jade
Vessel's next-combo bonus the engine hasn't, open: "Type 50 Yinglung's
Edge"). Alesh: ×1.146 at 26 s (the log lists her ATK buff twice, the
engine once), ×1.38–1.44 at 59–60 s, her ultimates ×1.34 and ×1.90.
For the replay: a cast inferred from a buff only it gives (a logged
effect whose `since` no replayed cast explains, like
castsFromBuffEnds for ends): built 2026-11-26 for a press with its own
cast event (`hitless-presses` `inferred`: Si's 153.99 s here); Alesh's
combo has no event, so it stays open (a press made from a listing
alone could invent casts the log doesn't support).

**Found (2026-11-23, fight totals):** the +26.1% was the Endministrator's crystal shatters at Rossi's Lifts placed
as seven ultimates the log doesn't have (19.5% of the fight) and Si's bursts in her two phases ("Fight totals" above):
now −3.4%.

**Found (2026-11-26, damage factors):** the Endministrator's Crush ×2.2 at 182.30 s and Si's log-only inkmove_2 at
181.42 s are one cause, Si's battle-skill presses at 139.68 s (in the away stretch) and 153.99 s ("The damage factors"
under "Misprediction statistics"; built in general 2026-11-26: plain 172 → 293, the total −3.4 → +2.7%).

**Found (2026-11-26, combo hold and replay):** Rossi's 58 replay-only landings (0.30M, the +2.7% total) were
mostly her 35.40 s battle skill's tail (Lift, wolves, 16 bleed ticks, the Endministrator's combo shatter it sets
off) and, from its missing Vulnerable stack, her 52.04 s battle skill's follow-up: engine assumption `unlogged-tails`
`cut` ("The damage factors" under "Misprediction statistics"); plain 293 → 336, replay-only 58 → 14, the total
+2.7 → −3.2% (her matched landings ×0.943, Si's ×0.964). Alesh's eventless 12.5 s combo and the remaining
under-prediction: next.

**Found (2026-11-26, 0c14 and the operator curve): of Rossi's −186k matched, about 87k was the totals' expected
crits, 18k her attack 4 on the wrong path; the rest is Alesh's unlogged combo and one Stagger.**
(scripts/probes/totals/parts.ts, by window and crit kind):
- **Expected crits** (−108k at 25.2–27.7 s, −23k at 160–176 s): her ultimate's stabs log no crit; a crit-unknown hit
  whose value neither reading gives exactly was counted at expected crits, so one fight's crit luck went into the
  total (her first ultimate's two finals, 326,856 and 108,952, both crits, at ×0.766). Her readings there are ×1.032
  below the log on every stab, crit and non-crit alike, so the values say which crit: 17 of its 28 crit-unknown
  landings by their values against 18.5 expected. Engine assumption `totals-crits` `read` (the new default;
  enginecheck.ts critFromValue): the reading the value is within ×1.08 of, the other not. 0c14 −3.2 → −1.3% with the
  rest.
- **Her attack 4 as a teammate** (−18k at 154.1 and 174.3–174.9 s, ×0.40): her kit jumps 0 → 189 to the not-controlled
  path (hit_ai, × 0.5 a hit against the controlled path's × 0.2) when she isn't controlled, and the log shows Si, then
  the Endministrator controlled there; the placement had matched the logged hits to the controlled path's frames
  (the same after the jump) and the replay dropped the jump the pinned landings contradicted. Built in general:
  paths.ts pathLandings (a jump on whether its operator is controlled follows who the log shows
  controlled; the landings go to its path's hit of the same keys). 2fd9 plain 250 → 275 and 99fb 161 → 173 (Rossi
  under Mi Fu), 0c14 +2.
- **Alesh's 12.5 s combo** (×1.032 on everyone's hits at 20.7–43.3 s, Rossi's first ultimate and Si's 30 s combo among
  them; Si ×0.917 at 13.3–20 s): the log lists two layers of her Thermite Cutter team ATK (+0.06 each; since 12.71 and
  20.72 s) where the replay has one (from her ultimate's SP), and her P3 team ATK from 13.25 s. Both come from her
  combo's Rare Fin path (P3 only after slam_ex; the two `since`s 0.55 s apart, hook_ex 77 to slam_ex 93 = 16 frames),
  pressed with Si's combo (12.52 s) and no hit of it logged. **Built (2026-11-26, Alesh's Rare Fin round):** a cast
  made from the listing alone, engine assumption `listed-casts` `inferred` (castassembly.ts castsFromHitBuffs): a
  game buff exactly one kit hit of the team gives (no trigger, no other hit), its run's `since` where no cast of that
  skill could have landed it, gets a cast timed so the hit lands there, its path's chance jump taken, the path's
  earlier hits pinned at their kit frames before it (hook_ex 16 frames before slam_ex: the replay's Thermite layer at
  12.73 s against the log's 12.71 s, inside Si's stop, which would otherwise have held them to 13.3–13.8 s), its
  landings counted for nothing. Made at 12.00 s; `zmdlogs decisions --all --assume listed-casts=none`: the only
  such cast in 61 development logs. Its own effect (measure `--variant listed-casts=none`): 0c14 plain 404 → 493,
  mismatch 17 → 12, total −1.6 → −0.3% (Rossi's first ultimate final now reads exactly: tests/listed-paths.test.ts).
- **The Stagger at 80.48 s** (−30k): Rossi's combo_2 hit and its Lift's airborne hit read ×1.3 (the Stagger) though
  they are the hits that break the bar (3 → 0); the replay's window starts the frame after. "The replay's Stagger
  windows" below: the breaking hit at its ms.
Left after these (with totals-crits `read`): Rossi −1.0% (matched −2.5%), Si −1.5% (shifts included), the team −1.3%.
**Still possible** for the rest: the 80.48 s Stagger (the Alesh combo and her 59.56 s path are built, below).
**Alesh's Rare Fin path from the values (2026-11-26):** her combo's two paths share keys and the placement takes the
normal one's hits (hook 22, slam 38) for every cast; the casts whose values are ×1.5–1.6 that reading are the Rare
Fin path (hook_ex 77, slam_ex 93, after the trigger's chance jump 10 → 65): 0c14 59.56 s (assumed), 4e36 19.87 and
32.32 s (4 mismatches), a9d7 11.68, 39.37, 60.72 s (assumed, fallback).
**Built from the listing, not the values (2026-11-26, Alesh's Rare Fin round):** her P3 team ATK, which only the
Rare Fin slam gives, is listed from exactly that slam's logged ms in every case (0c14 60129, 4e36 20332 and 32919,
a9d7 12520, 39815, 61516; the 12.0 s cast's 13254), so the listing decides the path, a frame's tolerance
(castassembly.ts listedPaths → ReplayedCast.chanceJumps → drivers.ts replayCast `chanceJumps`: the trigger isn't
rolled, a taken jump is scheduled at its frame, the logged landings go to the path's hits of the same keys at the same
frames from the cast's start, chancePathLandings). Not taken where the log lists P3 somewhere but none of its hits in
3 s after the slam does; a run already going is decided by its end (a refresh keeps the `since`: 4e36's 42.96 s slam,
the run since 32.92 s ending at 47.3–47.6 s, not refreshed); a slam the log hasn't is placed from the cast's logged
hook (a9d7 98.88 s). 17 decisions in 3 logs (`zmdlogs decisions --all --operator Alesh`: PATH lines), none against
the values; the rolled Rare Fin landings the log hasn't gone (0c14 122.83 and 199.57 s, a9d7 12–184 s: Alesh's
replay-only 56k → 16k there, her matched −5.6 → −0.7%). P3 itself stays the log's (replaycrits.ts chancePathBuff):
judged by the replay where every cast's path was decided, one hold-out log lost 47 plain and nothing in
development gained (tried: docs/tried/2026-11-26-chance-path-buffs-decided.diff). Measured against ade98a1 (both
rules): 0c14 plain 338 → 493, total −1.3 → −0.3%; 4e36 281 → 368, +2.2 → +0.9%; a9d7 99 → 101, −2.2 → −2.6% (its
replay-only Rare Fin landings gone; its Estella and Chen under-predicted, −5 and −4% matched); hold-out plain
80.8 → 81.0% (1 better, 1 mixed: +4 plain, its total further). **Still possible:** a path the listing can't decide
(an Alesh below P3, a log that doesn't list her buffs: ad7f, P3 never listed, still rolled) by the hits' values.

**Next check:** Rossi's Wolven Blood layers against the log's listing,
window by window (2026-11-22: the max-stack bonus's length is the open
part, "Rossi: her bleed" above).

## 3f78 and 4a64: −36.5% after food

**Shows:** most hits carry buff_common_natural_cryst_triggered; the check
routes them to Corrosion and finds "no level that fits".

**Found (round 4, a sonnet pass correcting round 3's):** the buff *is*
the engine's Corrosion (Nature onto Cryst): its modifiers are on
attributes 94–98, resistance points for Physical, Nature, Cryst, Pulse
and Fire (`def_decrease` is only the blackboard key; its values come from
the wrapper's ReadSkillSettingData "腐蚀每跳减抗"). With the right level
the engine's curve fits exactly: 4a64's first Corrosion (4517 ms, level
1) gives 1.000 ± 1 on Si's, Arcane's and Gilberta's hits at every shred
step from 7.8 to 23.2. The misfits are the replay's level: 4a64's second
Corrosion (52982 ms) is level 1 in the reaction check, level 2 in the
check's replay (hits ×0.95–0.97; at level 1 they fit); 3f78's second
(46994 ms) the other way round.

**Found (2026-11-11, the level fix):** the replay's enemy held other Cryst
stacks than the game's. 4a64 at 52982 ms: level 2 in the replay from a
Cryst stack of Xaihi's battle skill cast at 33.3 s, whose hit the log
never shows; level 1 by the logged reaction hit (16537) and the reaction
check. 3f78 at 46994 ms: level 1 in the replay (at 45458 ms Arcane's
ultimate lands before Xaihi's Cryst, so its "enemy's element"
infliction adds nothing); level 2 in the reaction check (the hit fits 2,
or 1 with a set buff the replay isn't sure of). The replay now takes the
level the log shows (docs/design/data.md, "The log check's rule"): 4a64 plain
68 → 114, unquantified 193 → 131, mismatches 3 → 1; 3f78 plain 30 → 32,
assumed 6 → 25, unquantified 208 → 179, mismatches 8 → 5. Totals: 4a64
−36.5 → −38.7%, 3f78 −36.5 → −35.0% (less shred in 4a64; the
under-prediction is elsewhere).

**Ruled out:** a DEF decrease (round 3's reading: attributes 94–98 aren't
DEF, and a full −15% gives at most ×1.081); a different status from the
engine's Corrosion; the food running out (300 s); the second windows'
Corrosion levels (the log's now).

**Still possible:**
- The replay's inflictions themselves (casts whose hits the log doesn't
  show, same-frame order across operators) still differ from the game's;
  only the reaction levels are taken from the log.
- 3f78's second window, ×1.079 (54–61.6 s): found (round 5): one Will
  ATK instance (funnel_0016 will_atk, made by Arcane's bursts, ~24 s)
  the replay lacks on all 101 hits: its only Arcane burst is at ~20.7 s;
  the log's second, buff_common_cryst_cryst_triggered at 47230 ms
  (credited to her), isn't replayed; its source perhaps her touch's
  element (entry above). The ×1.158 hits: an extra 0.192 that isn't Will
  (candidates: log-only entries in Rossi's window, wpn_sword_0022.final
  0.384, wpn_funnel_0005.atk_up 0.224, suit_usp02.team_dmg 0.16).
  Elsewhere the Will buffs' counts agree (0eef, bdf2, dbae, 4a64, e82d;
  b7b3 has 63 hits with a will_atk the log doesn't list; d9e5 12 the
  other way).
- The first windows (4a64 6.3–18.8 s, 3f78 3–15 s) are still "no level
  fits" in the check (nearest ×1.012–1.014, ×0.987 at 15–17 s in 4a64),
  though their level (1) is the replay's and the round-4 hand fit is
  1.000: the check's reading differs from that fit somewhere.
- ×1.5 on hits at a reaction's own millisecond: found and fixed (round
  5): Hot Work's Nature DMG on the hit that forms the Corrosion. 4a64 at
  52982 ms is ×1.39, not 1.5: open.
- Rossi's combo_2 ×0.94 in 3f78's second window.
- Si's ultimate and Fixed DMG, Rossi's and Si's ultimate hits (×1.4 to
  ×36): not Corrosion. Si's Inksoul burst (Fixed DMG from the fight's hit
  sum) isn't computable; Rossi's Seething Blood extras after null-crit
  stabs need the stab's crit.

**Found (2026-11-23):** the totals are no longer −36.5%: 3f78 −6.1%,
4a64 +7.6% (the scoreboard's snapshots; the earlier rounds' fixes). **The
first windows' ×1.012–1.014 is Corrosion's ramp one step ahead in the
log**, not a level or a Will buff: read as a resistance step (level 1 at
Arcane's Arts Intensity: 1.48 points, ×1.0138), every such hit is exactly
one step past the replay's, every other hit between is plain at the
replay's step (scripts/probes/corrosion/corrosion-lag.ts). The
replay holds the ramp too long across the opener: Corrosion at 1.33 s
(3f78) and 4.52 s (4a64), then Gilberta's combo slow-down and Si's and
Arcane's, both pressed inside Gilberta's (their cast events at its end:
2.23 s, 5.41 s); the replay holds 0.93 s (3f78) and 0.91 s (4a64) at the
lowest scale, the log's steps allow at most 0.73 s and 0.75 s (lag
−0.2…−0.9 s and −0.17…−0.3 s through the window). The other direction
from the hidden holds elsewhere (db87 above). Ruled out for these windows:
the Corrosion level (the hits between steps fit it exactly), a team buff
(Gilberta's, Si's, Arcane's and Rossi's hits move alike, by one shred
step), food.

**Still possible (the first windows):** Si's and Arcane's combos starting
earlier inside Gilberta's stop than their hits place them (a combo pressed
during another's slow-down: the placement doesn't hold a combo by
another's, castStart), so their slow-downs overlap more; a combo's
slow-down not holding the world while another's runs (the lowest-scale rule
is per frame); the slow-down curves' ramps. Rossi's ultimate stabs at
58.8–59.3 s ×2.7 and their Seething Blood extras ×2.1 in 3f78 are Rossi's
crit reading ("Rossi: her bleed…"), not food.

**Found and fixed (2026-11-23, ramp slow-downs round):** Arcane's combo
resets the combo slow-down at its frame 9 (a RESETto1 dilation in the
combo priority: "The buff clock", What over-holds it): the opener holds
0.72 s (3f78) and 0.74 s (4a64), inside what the steps allow. 3f78 plain
53 → 63 (mismatch 5 → 2), 4a64 150 → 156 (2 → 0). Left in these windows:
Rossi's combo_2 and combo_3 (3f78 5.77–8.43 s, 4a64 8.93 s) still hold
about 0.15–0.2 s more than the steps allow.

**Rossi's combo_3's two dilations (2026-11-23, remaining leads): not the
0.15–0.2 s.** One replacing the other changes the hold by 1.5–2.2 frames, not
7: the 19-frame combo-priority one ramps up from its frame 8 (held time: both
at the lowest scale 14.1 frames, the 12-frame one alone 11.9, the combo one
alone 12.5). ramp-pairs (150 ms a side, inside stops dropped): 3f78's excess
167 ms → 114 (the 12-frame alone) or 135 ms (the combo one alone); 4a64 isn't
infeasible there. Only Rossi's combo_3 has two world dilations at one frame
(`efsim gamedata dilations`), so the data can't order the priorities; with one
slot per priority and the higher one counting, only "the combo priority
outranks −361293424" differs from now (the combo one alone), measured on the
Rossi logs: 3f78 damage −5.0 → −5.2%, 489c plain 579 → 571, hold-outs 1
better. Not built. **Next check:** the rest of 3f78's 0.1–0.17 s (Rossi's
combo_2 at 5.77 s pressed inside another's slow-down?); then the Will buffs'
instances in 3f78's second window.

## The slow-down rule's reach (2026-11-11)

**Shows:** "an operator in its own ultimate's stop isn't held by another's
slow-down" fixed 9a80's crit buff and raised plain matches (hold-out +4),
but some totals rose (hold-out mean |damage error| 19.7 → 20.3% at the
time, before the crit fix).

**Evidence so far (round 3):** in 1cd1 and 0c14 every overlap starts
inside the stop (Liino's 77-frame stop with Arcane's and Typhoeus's
slow-downs; the Endministrator's 44-frame stops with Rossi's). 0c14 at
80.5 s: Rossi's airborne (log 34792: old rule 24079, new 31303) and
combo_2 (log 113417: old 78495, new 102043) move toward the log; the
Endministrator's frozen buff (log 26783: old 32873, new 42734) moves
away. 1cd1: Liino's ultimate projectiles fit neither (log 1391: old 1128,
new 1696; her stance buffs may be the cause).

**Ruled out:** the old rule as the only fit (Rossi's 80.5 s hits favour
the new one); "only the ultimate's own action and hits" alone (it reverts
those hits and worsens the ultimate-kind total, −2.0 → −15.6%), though
not excluded as part of the answer.

**Still possible:** (a) every scheduled item of the operator (as now);
(b) only its ultimate's own action and hits (the Endministrator's total
fits it: +24% against +44%); (c) only slow-downs that start inside the
stop: no log separates it from (a) yet; a mix (the Endministrator's
frozen buff on another clock than her hits).

**Next check:** a log where a slow-down starts before an ultimate's stop
and runs into it; the Endministrator's frozen buff's clock in her kit.

## Laevatain's battle-skill multipliers: data and logs against Zero Sanity

**Shows (kit review 2026-11-12, Laevatain F3, F4):** the kit follows Zero
Sanity's in-game table (game ~1.1): the empowered extra hit × extra_scaling,
Twilight's enhanced battle-skill hits 1 and 2 × ratio. The data (1.6) has
× ratio on the extra hit and none on hits 1 and 2; with the data's reading
e989 (P5, game 1.6) goes from 6 mismatches to 0, its extra hit logged at
0.8 of the kit's (1.2 / 1.5).

**Ruled out:** nothing yet.

**Still possible:** a game change since 1.1 (the data and logs are 1.6);
a log or import effect in e989; a P1–P2 difference (db87, P1, still ×1.30
on the Twilight hits with either reading).

**Next check:** in-game test 20; the owner's decision on whether game-1.6
logs outrank Zero Sanity's older in-game values.

## Fight-wide factors in older imports (kit review)

- Da Pan's only log (multi-target 10df): ×1.25 on half his hits and on
  Pogranichnik's in the same fight.
- 04d4: Catcher's weapon at level 3 (fitted 2026-11-26, buildOverrides), Ember ×1.0226 (as
  in 146d; fitted 2026-11-27, Exemplar's skill 1 at 9); Ember ×1.0444 in Hard 27's pair (fitted, weapon level
  80), none in 7e19.
- c3c7: Xaihi's hits all ×0.337.

**Still possible:** build inputs the export doesn't give (weapon levels,
nodes, food), stage effects. **Next check:** none planned (not screened
logs).

## Team SP: the replay's SP runs short (web review row 2)

**Shows:** with the engine's own SP, the log check's replay can't afford casts the log made (BuffReplay.spTopUps:
replayCast raises SP to a logged cast's cost silently, so verdicts don't show it; `node
scripts/probes/sp/shortfall.ts`, per log and cast). The logs record no SP, only casts, so they bound the game's SP
from below: a model under which a logged cast is unaffordable lacks SP the game had; one that affords every cast
isn't shown right by that. History: 28 of 40 logs at the old 1.5 s pause; 2026-11-12 (0.5 s, regeneration through
stops) 9 of 17 development logs, 1193 SP; 2026-11-13 (Liino's beats free) 8 of 15, 1038 SP; 2026-11-23 1,766 SP at
50 casts in 16 logs. 2026-11-28 at 10aa577: 16 of 65 development logs, 41 casts, 1,327 SP, every one a battle
skill; 04d4 621 of it.

**Fixed (2026-11-28):** Purrchena's counter presses made as battle skills (04d4 621 → 0 SP, 99fb) —
docs/journal/2026-11-28-06-team-sp-purrchena-s-counter-presses-the-sp-readings-as.md. After it: 15 of 65 logs, 27
casts, 706 SP (0eef 8, bdf2 2, 1d91 100, 3f78 20, 6339 9, 79cc 169, 7b54 18, 9c6e 138, ad7f 13, af7b 22, c3c7 75,
d572 4, de6a 11, f574 110, f879 6).

**Ruled out:** a 1.5 s pause after every spend (old rule K1). Regen held during others' time stops and slow-downs
(old rule K2: about 1400 SP of the shortfall, 7 logs). SP for basic-attack hits on which the log shows poise (the
replay's controlled operator already matches the log's). Teammates' Final Strike SP as the main gap (2026-11-13:
in the data most operators' Final Strike SP has no controlled gate and the engine grants it; only Laevatain,
Ardelia, Zhuang Fangyi, Antal and Tangtang gate it, Tangtang's attack5_projhit inside an IfElse on
CheckMainCharacterCondition; granting all of it anyway: 10 → 7 of 15 logs short). Liino's stance "presses" (her
beats, no SP, 2026-11-13). Perfect dodges where the clocks place holds (2026-11-23: 185 dodges cover 87 of 1,766 SP;
scripts/probes/hidden-holds/sp.ts). Teammates' basic attacks the replay doesn't land (2026-11-28: the 232 placed basic
casts with SP in the 15 short logs have every logged hit landed; scripts/probes/sp/unlanded.ts). A kit
reading no SP key the data grants (2026-11-28, scripts/probes/sp/keys.ts: none in these fights; Pogranichnik's P1
return needs two targets, Antal's P3 a kill, Purrchena's `atb_return_2` a block; Laevatain's P1 `atb` on her
empowered hit is read, 20 at P1 on a key the table defaults to 0). The db87 10117 ms artefact (gone: db87 short of
nothing at 10aa577).

**The readings (engine assumptions, 2026-11-28; docs/design/assumptions.md):** `sp-regen` (`pause`, the default:
0.5 s after a spend, then 8/s; `ticks`: 4 SP every 0.5 s, the timer starting over at each spend, both fitting 666bj's
"0.5 s after a battle skill" and the native settings' atbRecoverInterval 0.5) and `sp-start` (`200`, the default;
`full`). After the fix (scripts/probes/sp/readings.ts): `pause` 15 logs / 706 SP, `ticks` 11 / 577, `pause` +
`full` 5 / 323, `ticks` + `full` 5 / 251; a 0.2 s pause 10 / 527, none (continuous, which 666bj's test rules
out) 8 / 428 (scripts/probes/sp/pause.ts). Five logs are short in their first 12 s whatever the regeneration (0eef
3.20 s, bdf2 7.63 s, 79cc 9.10
and 10.73 s: 92 SP, four battle skills in 11 s, no pause reading pays more than 12 of it; ad7f 9.40 s, 7b54 11.03 s):
a full start covers all five. In-game test 113 (the bar at a fight's start) decides `sp-start`; test 102 stays not
testable by hand.

**Test 113 (the owner, 2026-11-28):** battles generally start with 2 segments (`200`); some special battles change
the start, the maximum or both. The stage data says which: 79cc's tower stage raises the starting SP and Max SP to
{atb_max} and changes all SP recovery and regeneration by {get_atb_reduce}; some of 0eef's and bdf2's stages have
"SP Recovery is faster". **Fixed (2026-11-28, the stage-SP round):** a stage's own SP from DungeonTable paramList
(GameData.stageSp; `atb_max` 700, `get_atb_reduce` −0.5 on indie_battletower016*), the fight's stage from the fixture
(packages/logs stage.ts: the importer's note, else the one stage listing its enemy id at its level), played as
TimelineScenario.stageSp: the Glaiver File's 1d91, 4360, 79cc, af7b start at 700 of 700 with every gain halved;
development short 6 logs / 11 casts / 330 SP → 3 / 4 / 39 (1d91 100, 79cc 169, af7b 22 → 0), hold-outs 6 / 13 / 356
→ 1 / 1 / 17, no verdict moved —
docs/journal/2026-11-28-14-stage-sp-the-glaiver-file-s-700-start-and-max-sp-gains.md. Ruled out with it: 0eef's
and bdf2's "SP Recovery is faster" (their stages are indie_hard021_s and indie_hard016_s by their enemy ids at 90; the
takestwo stages with that text list the templates at 50 and 85); ad7f's and 7b54's stages have no SP setting. Not
read: indie_hard032_s (1cd1, 9555; Max SP 400 in its text only, no regeneration while the boss is shielded, 200 SP
per Wanderer shattered: phases no fixture records; neither log is short), the multi-target stages' SP from a kill
(scripts/probes/sp/stages.ts).

**Still possible:** indie_hard032's SP phases (above; 1cd1, 9555 short of nothing); the four short openings under
`200` (0eef 8, bdf2 2, ad7f 13, 7b54 18 SP: SP before the log's first hit, or a start the data doesn't give); no SP lost to a spend (`ticks`); perfect dodges no clock sees (7
SP each); Purrchena's block refund (+20 at a block: the log shows no block; 04d4 and 99fb short of nothing now);
multi-target Final Strikes giving SP per target (the several-targets logs f574, 9c6e, 7b54, 6339 are short: unread
in the data, which grants a Final Strike's `atb` by no ObtainCostAction one could count); other hitless presses free
(Si, Laevatain in db87: dubious). Fixed 2026-11-28: f574 16.88 s, one Mi Fu Trail and Mangle on two slugs placed as
two casts, 50 SP spent twice: a twin by time (logcasts.ts placeWith `byTime`, PlacedTwin `time`; f574 short 110 → 56
SP, its one short cast now Lifeng's 32.60 s battle skill) — docs/journal/2026-11-28-07-placement-cases-a-twin-by-time-a-cast-s-path-end-the.md.

**Next check:** what's left under `pause` (12 logs, 360 SP; 9c6e 138 and c3c7 75 the most; under `full` only
9c6e 51.83 / 76.50 s and f574 4 SP) cast by cast with the replay's SP changes
(scripts/probes/sp/grants.ts: every grant and spend between two times; scripts/probes/sp/shortfall.ts lists the
short casts).

## Solidification as a freeze (web review row 4)

**Shows:** the data's buff_common_do_frozen stops the enemy's clock
(TimeDilation 0), behind CheckSuperArmor (20, compareType 1); the engine
has no freeze for Solidification (rule A37).

**Ruled out:** a freeze on 4e36's enemy (super armor 30: Combustion ticks
on time through it).

**Still possible:** a freeze on enemies under the gate (super armor 0:
agmelee2, lbhunt); the dilation holding only animation (T10 open).

**Next check:** CheckSuperArmor's compareType direction (other buffs using
it); a log with a Solidified enemy of super armor 0. Also seen: 4f7e at
40603 ms, the engine's Solidification consumed Nature where the log's
was Heat.

## Teammates' enemy debuffs "×4" (7b54, 6339, 4e36, c3c7): 2026-11-14

**Shows (two sonnet diagnoses):** Arcane's Solemn Phalanx will_susc /
will_burst ×4 and her Doubles Susceptibility ×2 (7b54, 6339), Ardelia's
weapon and Arts Susceptibility ×4 (4e36: 143 Si hits at 0.82), Xaihi's
crystal Amp ×4 (c3c7: 86 Si hits at 1/1.18), read as instances the engine
counts where the logs show one.

**Cause found (one of them):** none of these is several instances. The
engine and the log list an elemental modifier once per element (an Arts
Susceptibility or Amp: four; Doubles: Nature and Cryo). The engine applies
one acting instance of each (stackingType 1 with a priority key and
maxStackCnt 0 keeps every instance, only the strongest acts: B6; the logs
list each instance, up to 4, and the damage fits one). The 0.82 in 4e36
(and ×0.838 / 0.850 in c3c7) was the log check, not the engine: Ardelia's
Susceptibilities are child buffs (buff_chr_0025_ardelia_affixes_vulnerable_
spell_child, _physic_child) that the log lists under the common affix
(buff_common_affixes_vulnerable_spell / _physical); the check didn't know
the name, took the log's entries for buffs no kit defines and added them
to the engine's own (1.28 / 1.56 = 0.821). Fixed: the affix of the action
that creates a child buff is one of its logged names (affixesAsChild).
4e36 Si plain 6 → 51, c3c7 Si 86 → 120, 5082 and 1cd1 likewise.

**Ruled out:** several acting instances of funnel_0016, funnel_0013,
funnel_0010, funnel_0008 (the hits listing them ×2–4 match the engine's
one exactly: B6); the engine counting a stack group's instances in the
damage (buffModifiers takes one per group).

**Still possible (separate problems):**
- 7b54 / 6339: the "Hard 33's Woodcraft Slugs" entry above (7b54 18999 ms: 722 /
  (1.312 × 1.1105) = 496, the log's value, with Jade Vessel's, both
  funnel_0016 debuffs and Doubles not acting).
- c3c7 56.7–80.1 s: the engine gives Si Xaihi's crystal Amp (0.18) that
  the log doesn't list and the damage doesn't show (×0.847, 46 hits): the
  treatment's at-Max-HP condition (HP isn't simulated) or its timing.
- af7b 60–72 s: the log lists Ardelia's Arts Susceptibility (0.28) and the
  damage fits it, 12 s past the engine's (battle skills at 10.5 and
  30.1 s, 30 s each); her ultimate (56.8 s; the event at 60.2 s is its
  repeat, 2026-11-14) creates none in the data. The old double count
  happened to match those 30 hits.
- Hits where the log lists a funnel_0016 or funnel_0008 debuff and the
  engine has none (012a 0 of 35 exact, 3f78, 489c, 9c6e, 7910, d774):
  trigger timing, not stacking.

**Next check:** af7b's Ardelia Susceptibility after 60 s (an unlogged
battle skill?), then c3c7's crystal Amp window.

## Typhoeus, Arcane, Liino, Perlica: what the team's logs leave open (2026-11-15)

From the kit check before simulating the team
([teams/typhoeus-arcane-liino-perlica.md](teams/typhoeus-arcane-liino-perlica.md)).

- **Typhoeus's hover outlasts her logged shots** (narrowed 2026-11-15:
  9090 and dbae explained; 1cd1 and fc63 are placement errors, not missed
  shots). Shows: the log lists Hovering ATK (P1) on hits where the replay's
  hover had idled out (floating_loop, then floating_end) after her last
  logged shot. Ruled out: the loop's data; an idle hover longer than the
  data (in-game test 42). Explained: shots that hit nothing (the owner:
  holding attack, she keeps shooting; ZMDLogs lists only hits). The replay
  now adds them where a logged shot needs them (buffreplay.ts
  `missedCasts`, listed in the check's report as assumed): 9090 one at
  58.7 s (no hit by anyone 57.9–60.6 s; her shot at 60.6 s is then the
  3rd, her combo at 62.6 s the hovering one, the 29 hits 63.7–68.0 s
  replay with Hovering ATK: plain 331 → 346); dbae at 3.8 and 6.6 s
  (plain 22 → 33; the second may be Liino's ultimate stop holding the
  hover instead: her ultimate's placement at 5.7 s is unsure). Also a
  replay bug, not a missed shot: 9090 at 93.9 s, shots 16 frames apart
  against the kit's 18-frame window made the replay keep the placed
  index (shot 1 again), so a logged 4th was replayed as a 5th and ended
  the hover; the step is now the one her attempt index allows.
  **Still open:**
  - Closed 2026-11-18: 1cd1 at 37.5 s, 9090's combo, dbae's battle skill
    (casts placed too late across other operators' time stops). Root: a
    cast's start was its first landing less the landing's frame, with no
    regard for the stops between, so a cast pressed before a teammate's
    ultimate started up to 3 s late (1cd1: combo pressed 34.70 s, its arrows
    at 39.04 s, placed 37.87 s, after the hover had ended). Now (logcasts.ts
    `castStart`, `heldStart`) the start is counted back in the world's time
    when the log's cast event of the skill is nearer that held start than
    the plain one, and not before the event: 1cd1 35.30 s (Typhoeus plain
    42 → 65, mismatches 27 → 4), 9090 60.63 s (after her shot at 60.60 s),
    dbae 0.85 s (its two missed shots kept: `missedCasts` looks for a first
    shot past a stop that holds it). An event of the slot's skill counts
    (the log names her battle skill normal_skill, her hovering ultimate
    ultimate_skill; this also stops `unplacedCastStops` from adding a second
    stop for her ultimate from its event). Ruled out: counting every cast
    back across every stop (development plain 47.3 → 45.9%, verified 71.0 →
    64.9%: a stop placed a little off moves a cast pressed as it ended to
    before it, dbae's Li Zhiyan combo); a combo held by others' combos (bdf2:
    Jsspsi's combo at its event 10.46 s held Corrosion's ramp 0.4 s too
    long; combos pressed together take their turns); events logged at the
    same ms as another operator's time-stopping cast's event (pressed during
    its stop, logged at its end: 5082 at 33.71 s, e82d at 3.90 s, a7a7 at
    45.59 s). Still possible: casts without a cast event (basic attacks,
    older imports) keep the plain start; ultimates' own events come at their
    stop's end, so an ultimate held by another's stop is rarely moved; two
    ultimates whose stops hold each other in the first placement (fc63's
    Aglina and Pelica at 41.6 s, no events) stay where they are.
  - fc63 at 46.8 s (4 hits): no shot is missing (39.94 s and 44.43–45.66 s
    are shots 1–4, 46.82 s the 5th). The replay has one too many: the
    burst at 43.58 s (39.94 s's, held by the stops before everyone's hits
    resume at 43.58 s) became a shot of its own, so 45.66 s was replayed
    as the 5th. Joining an orphan burst to the latest shot (tried) fixes
    the count but moves its Nature consumption to the shot's frame (the
    stops don't hold it in the replay): Typhoeus's totals there −11%, and
    in 9090 −8.5%; not kept. Also tried: a landing can't join a cast
    whose delayed landing was logged before it (fixes fc63 92–98 s, where
    bursts opened casts the next shots joined), but distinctCasts then
    merges the 4th shot (placed as floating_attack5 by its off-field key)
    with the 5th (bdf2 −11%, 00ae −7%): not kept. Root: the 5th shot's
    off-field key is the other shots' key, so the placement anchors a 4th
    shot to the 5th's cast. **Fixed 2026-11-24** (logcasts.ts): a hit that
    happens only off-field (`if: not controlled`) isn't a candidate while the
    log shows its operator controlled (`controlEvidence`: the nearest
    controlled-only Stagger hit is hers; `zmdlogs control`: Typhoeus is
    controlled throughout fc63), and with that the join rule above
    is kept (a cast with a delayed landing of a later frame logged already
    isn't joined by an earlier frame's landing). The 4th and 5th shots now
    plain (×1.538 → ×1.000) in fc63, 9090, 1d91, 00ae, af7b, bdf2; fc63's
    88–94 s shots and bursts pair up (+7.2 → +6.8%). **Exposed:** the 5th
    shot's burst, logged 0.67–0.72 s after its arrow with no stop between
    (fc63 16.00 s, bdf2 16.30 s, 9090 28.26, 120.97, 143.97 s), carries
    Hovering ATK in the log, but the replay's hover ends at the 5th shot's
    frame 15 (0.5 s): those hits plain → assumed ×1.09–1.13 (9090 −0.6 →
    −0.9%, bdf2 −0.1 → −0.7%). Ruled out: an ATK snapshot (the burst's
    BuffData buff_common_natural_natural_triggered_typhoea has
    takeAtkSnapshot false); an attacker-side snapshot at the arrow (2026-11-23,
    scratch/shot5.ts: bdf2's combo tick at the burst's ms, +706 ms, lists
    Hovering ATK too; the end varies from before +524 ms, 9090 67.67 s, to
    after +706 ms, bdf2 15.60 s, always past frame 15: her own clock, e.g.
    hit-stop on the final strike, "Fight totals" round 3). **Fixed (round 33):
    the hit-stop it was** (her arrow's buff_chr_0034_typhoea_normal_skill_hitstop:
    the hover ends at frame 15 + 8 and the burst 18 frames after the arrow; "Typhoeus:
    her mismatches…" above,
    docs/journal/2026-12-02-13-round-33-typhoeus-her-5th-shot-s-hit-stop-and-xaihi-s.md).
  - 9c6e: two targets in a single-target fixture (two hits per shot, and
    of Li Zhiyan's and Liino's skills). Since 2026-11-18 a landing logged
    at its cast's last landing's time, all of the cast's landings logged,
    is the same landing on another enemy (PlacedHit.sameAs: same cast,
    slot and replay landing), not a second cast: Typhoeus's totals +61.9 →
    −9.8% (the log's plain 114 → 148, mismatches 121 → 130; hers 58 → 67:
    the second enemy's hits read against the first's landing). The totals simulate one enemy (Li Zhiyan +17.3 → −34%). The
    honest fix is importing it as a multi-target fixture. The same rule
    merges same-instant duplicate basic attacks elsewhere (af7b, b6aa,
    00ae, 79cc: totals ±0.2 points).
  - fc63 96.5–98.2 s (10 hits, fit neither), 9090 51.5 s (a delayed burst
    after the 5th shot's hover end), 00ae 30.0 s, 9c6e 52.5 s: not touched
    by the 2026-11-18 placement fix (no stop between those casts and their
    landings; fc63 92–98 s: bursts logged before their shots' projectiles
    still open casts, as before; 2026-11-24 they no longer do). Left in
    fc63 95.1 and 96.5 s: the log's two shots after its ultimate's first two
    are plain (14,064 and 8,876, no burst: no Hunting Arrow left), the
    replay's power shots with bursts (+4.0% of the fight): the replay has
    more arrows after the hovering ultimate than the game (its
    arrow_num_given, or the combo's Sign arrows at 93.10 s); not checked.
- **Typhoeus's smaller misfits seen deciding tests 9, 43, 46 (2026-11-18).** 1cd1
  40.12 s: her burst logged ×1.300 the replay's, whose arrow (39.69 s) consumed no Nature
  Infliction in the replay: an infliction the replay lacks (whose: not checked). d9e5
  11.73 s: the rain of her shot at 10.88 s lands as three ticks at one ms, 0.46 s after
  the replay's (11.07–11.27 s), as if held by her own combo (slow-down 11.17–12.00 s),
  which the engine doesn't let hold her own entities (T7). Both single instances; not
  pursued.
- **9090 (the whole team): Liino −15.0%, Perlica −13.0% in the totals**
  (the simulation of the logged casts). **Narrowed (2026-11-17):** the
  replay follows the log's Stagger: Liino −15.0 → −10.4%, Perlica −13.0 →
  −10.7%, the fight −5.4 → −2.1%. **Liino closed (2026-11-18):** her
  volleys are a 10 s timer (entry "Liino's volleys" above): 58 of 60
  volley hits replayed, Liino −10.4 → +2.5%, her plain 100 → 148.
  Perlica's −9.6% is left: her 130 hits all match (101 plain), so it's
  hits the replay doesn't land or lands differently, not their values.
  **Perlica closed (2026-11-22): not missing hits, her combo's value.**
  The replay lands all 130 (per skill: attack1 20, attack2 34, attack3
  51, attack4 16, combo 7, ultimate 2; no NOLAND, no replay-only
  landing: `zmdlogs replay 9090`). Her 7 combo hits matched only through
  the log-listing fallback, each ×1.500 of the primary reading, so the
  totals (primary readings) were short by them: Pulser Labs' Electric DMG
  +0.5 acts on the hit whose forced Electrification makes it (entry
  "Perlica's combo hits" below). Perlica −9.4 → −2.7%, the fight −1.5 →
  −1.3%, her plain 104 → 110. The −2.7% left is the crits' luck: the
  totals take expected crits, the log has three basic-attack crits and
  one ultimate at ×1.5 (48.63 s; ZMDLogs gives no crit flag on her
  ultimate in any log, 19 of 19 null).
- **Perlica's combo hits ×1.10–1.50 above the engine (2026-11-22,
  fixed).** In 4360, 9090, 9847 and fc63 every combo hit the replay made
  without another DMG bonus was ×1.500 (fc63 ×1.401 = 1.5 × its ×0.934
  ATK), elsewhere ×(1.5 + bonus) / (1 + bonus) (9090 ×1.431 at +0.16,
  9847 ×1.343 at +0.46): an additive +0.5, Pulser Labs' Electric DMG
  (the four logs are her Pulser Labs ones). In 3aa6 and d774 (Wild
  Wanderer, no Pulser Labs) ×1.103 and ×1.142: + 0.192 and + 0.224,
  Wild Wanderer's dmg_up at her logged skill-3 levels 8 and 9. **Cause:**
  both triggers ran after the applying hit's damage, while P3's (the
  same abilityEvent 102 and CheckBuffIdInContext tag 1466867135; Wild
  Wanderer's is event 206 on the same tag) ran before it, and the combo
  creates its forced conduct buff before its DamageAction. Now both are
  `beforeDamage`: of her 59 combo hits in 10 logs 46 are now exactly the
  primary reading (14 before; `zmdlogs hits <log> --operator perlica
  --json`); development plain 52.0 →
  52.1% (with fc63's override below 52.5%). **Ruled out:** a combo
  multiplier (atk_scale and extra_scaling are the data's; the hits with
  the bonus are exact), the Electrification level (the conduct buff's
  value matches the listed one), P-levels (P5 in every log), Qingbo's
  layers (one listed layer is ×3 entries, as the engine), the
  consumption. ZMDLogs lists none of the three (P3, Pulser Labs, Wild
  Wanderer) on that hit: its listing comes before the hit's own
  applications (docs/design/data.md, "Common misreadings"). **Also from
  this:** the reaction's own hit. e82d's Electrification hit (7544 ms,
  the only reaction Electrification in the development logs) got the
  +0.5 too once the trigger moved (Perlica's totals there +14.8 → +64%);
  it fits P3's ATK without Pulser Labs' DMG and without its own
  Electrification (×1.008), so an Electrification's own hit now takes
  its triggers' ATK but not their DMG bonuses, as Combustion's
  (landing.ts `reactionHitSide`), and sees the Electrification before it
  (status.ts OWN_HIT_SEES, ASSUMED on that one hit): e82d Perlica −3.4%.
  **Left:** 4d60's three combos ×1.07–1.08 (the log lists Liino's ATK
  +0.1 there, the replay hasn't: Liino's stance, not Perlica's kit),
  3aa6 147.2 s ×1.065 and 4bfc 154.3 s ×1.093 (teammates' buffs and a
  second Qingbo layer differ there), c6d8 32.3 / 62.9 s ×0.10 (team-wide:
  `zmdlogs groups`, 38 of 47 of her c6d8 mismatches).
- **Perlica in fc63: every hit ×0.934** from the first (4.8 s), before
  any reaction or buff. Her ATK from 30 unbuffed hits is 3,570.8–3,571.5
  against the engine's 3,822.0 (×0.9343), the same on every skill kind
  (basic level 6, battle 6, combo 10, ultimate 9), so it's ATK, not a
  skill level. Ruled out: her weapon at level 80 (its skills allow
  80–90), 2 or 3 attribute nodes, talents at 1 (each tried: worse); the
  enemy (eny_0120 tower015, where 9090, 4bfc and 00ae fit her); **the
  export's empty artifice lists read as 0** (2026-11-18: missing artifice
  only lowers the engine's stats, and the log is the lower; 4360 has the
  same three Pulser Labs pieces at [0, 0, 0] and fits); **the weapon's
  level and skill levels** (not in the log, assumed the highest: a
  search over weapon level 60–90 and skills 1–9 at her logged level 90
  comes no nearer than 3,568.9 and 3,573.9, scratch/fc63atk.ts); her
  hand piece's variant (usp02 hand_01–_04: 4,023–4,139) and its
  artifice. Still possible: an ATK% of 22.6% instead of 31.2% or 54 less
  Wisd from a source the export misreads (the nearest single inputs:
  weapon skill 2 at 7, ×0.939; skill 1 at 5–6, ×0.930 / ×0.946), her
  operator level (the log's 90; at 80 ×0.933). Not a kit lead (her
  other logs fit). **Fitted (2026-11-22): two unlogged inputs together.**
  `efsim zmdlogs fit-build fc63 --operator perlica`: attribute nodes 2
  with Stanza of Memorials at level 86 fit 57 of 81 hits and 20 of 21
  clean ones (×1.0000; as exported 0); 1 node at level 89 comes next
  (×1.0009, 47). Both give her ATK within 0.1%, so the hits can't tell
  them apart. Nodes chr_0004_pelica_5 and _7 (Intellect 15 + 20) need
  favorability 300 (CharGrowthTable), trust no export records, as Si's
  two missing nodes in 0c14. Kept as the fixture's `buildOverrides` (the
  first): fc63 plain 384 → 441, mismatch 242 → 185 hits, Perlica's 81
  hits 0 → 68 matching. **Still possible:** any other input worth
  ×0.934 in ATK (her operator level, a misread ATK% or Intellect line);
  the pair is a fit, not a reading. Her ultimate at 88.0 s (×1.457) is an
  unflagged crit (above).
- **Perlica's misfits elsewhere** (4360, 9847, 4bfc, 3aa6, d774) come in
  runs of ×1.3–1.5 (or their inverse) on basic attacks and ultimates.
  **Ruled out (2026-11-17): the Stagger windows.** **Ruled out
  (2026-11-18): her talent 1 (DMG vs Staggered).** Where the engine gives
  it (CheckPoiseValue = 0: Staggered), 9090's 26 and 4bfc's 22 of her
  hits match plainly; 9847's misfits under it sit beside plain matches
  with the same modifiers (64107, 65735 plain; 65313, 66539 ×0.972–0.973),
  and they're **team-wide**: Gilberta, Avywenna and Liino are ×0.972–0.979
  at 65–74 s and 139–142 s, ×1.40–1.50 at 80.9–81.9 s and ×1.29 at 138 s
  too (zmdlogs hits on 9847; groups: 22 of 26 team-wide). So 9847's runs
  are the enemy's or the fight's (Bigents, tower019, whose Stagger windows
  run 18–20 s: "The replay's Stagger windows" below), not Perlica's kit.
  **Found and fixed (2026-11-18): 4360's ×0.62–0.70 run (62.8–73.5 s) was
  Liino's Cosmovoice.** The log lists its Amp and ATK on the team to
  62.10 s, not from 62.76 s, with no finale, then her battle skill at
  63.57 s (projectiles 64.41 s): she pressed End Stance (unlogged: no log
  has an End Stance event) and recast Vocalist. The kit can't cast her
  battle skill while End Stance holds the slot (the ultimate's
  ChangeSkillAction, frames 77–527), but the replay made it anyway inside
  Cosmovoice and kept the Amp. Now the replay infers the exit press after
  the last listing (castassembly `exitPresses`, made only while the stance
  is on and would last past then): 4360 Perlica plain 104 → 111,
  mismatches 16 → 12, Liino's totals +29 → +5.7%; 9847 the same at 73.1 s
  (its Amp unlisted from 74.44 s, battle skill 75.84 s). 4d60's inferred
  End Stance (Amp unlisted after 98 s, battle skill 101.7 s) is wrong in
  kind, its finale is logged at 99.87 s (the stance ran out), but right in
  effect: the replay's Cosmovoice, 1.5 s behind the log's beats, was
  still on at the battle skill (4d60 mismatch +1, damage −0.4 points).
  Still possible: 4360's 74.6–75.3 s (×1.58–1.72, not Staggered, 3 hits),
  63.3 s (×1.54 now), 59.5 / 61.5 s (×0.97 under talent 1); 3aa6 ×1.16 /
  ×1.60 under talent 1 (2 hits); d774 ×1.29 / ×1.71 (3). Next: 4360's
  74.6 s (what the log lists there that the engine lacks).

## The replay's Stagger windows: the game's last longer than the engine's (2026-11-17)

**Shows:** over the development logs the replay's Stagger ended 0.4–12 s
before the log's (median 3.5 s, 34 windows that ended before the fight
did; the engine's own end, from the replay's holds: BuffReplay
`staggerHolds`), then broke the bar again at the next logged Stagger hit
(the log lists them at bar 0 with Stagger dealt) and ran a full new
window past the log's end. Starts mostly agree (a frame or so); a few
come seconds early or late where the replay's own hits break a bar the
log's don't, or miss the breaking hit (d4fb 92.4 against 97.0 s, c6d8,
a9d7 197 s). Bigents (tower019) windows run 18–20 s of world time
against its 8 s (489c, 9847, 9c0b).
**Settled: the log's listing is right.** Where the two disagreed, the
597 hits the log lists as Staggered and the replay didn't were ×1.30
(median) the replay's reading, the 214 the other way ×0.77. And no
logged hit falls between a hit that breaks the bar and the first that
lists Stagger (77–2676 ms later, median ~0.65 s). So the replay now
follows the listing (replaysteps.ts `loggedStaggerSteps`, engine
`holdStagger`), as it follows the bar: Staggered through each listed
moment to the next listed one, not Staggered at a moment that lists none
(unless a hit there breaks the bar).
**Ruled out as what lengthens the game's:** a ZMDLogs listing lag (the
damage, above); Stagger dealt while Staggered (no relation to the
excess; and the Talos Wiki's Stagger article, 2026-11-18: "While
staggered, Enemies can't receive more stagger", as the engine has it:
resources.ts `dealPoise` deals nothing while `isStaggered`, the 2 s
recovery included; in-game test 108); target hit-stop (HitStopAction affectType 1/2: per-window sums
3–14 s, no relation); Finishers, Lifts and Knock Downs in the window
(none); the modelled stops (no relation, if anything windows with more
of them run short less); the Slow status (SlowAction: Gilberta's
`move_speed_scalar` 0.8, Typhoeus's combo `persistent_slow` 0.6, movement).
**Still possible:** the Stagger lasting longer than PoiseRecTime (a
recovery animation, an AI state; bigents' far longer); enemy-side slows
the engine doesn't model holding its clock (Arcane's combo SealAction, a
0.2–1.0 time-scale curve over 5 s; Rossi's `ult_stopenemy_elite`,
Tangtang's and Aurora's enemy TimeDilationActions); time stops the data
gives no curve for. Windows with Typhoeus (2.5–5.5 s) and Liino run
long, but so do some with neither. The cost of not knowing is small for
the teams: the engine's Stagger 3.5 s longer moves the three simulated
teams' sustained DPS −1.2% (the owner's), +0.7% (Ink Melt), −0.2%
(Typhoeus's), 32 fresh seeds, within the noise.
**Also left:** hits at the breaking hit's own ms the log lists without
Stagger while the engine counts them (~20 over all logs; their damage is
mixed: ×0.77 and ×1.0), so whether a Stagger starts the frame after
the break is open (2026-11-26, scripts/probes/stagger/break-order.ts over every development log: the hit that breaks
the bar reads without the Stagger in 45 of 47, the hits after it at the same ms with it in 10 of 29, among them every
combo hit whose own Lift's airborne hit broke it, a27b 64.14, c4f3 82.65, d4fb 40.68 s, and 0c14's 80.48 s (both its
hits with it, ×1.256 = 1.3 × Alesh's weapon layer the log doesn't list there: −30k of Rossi's total); de6a 122.05 s,
Chen's battle skill and its airborne hit, both without. A rule "the hits after the breaking one at its ms" would get
19 of 29 wrong; a combo's hit after its own Lift breaks the bar, 4 of 4, isn't built on four). And 4e5e's unattributed Stagger (accuracy plan B1's
lead): from 53.2 to 55.4 s the bar falls 68 more than the logged hits
deal, in three steps: 24 at 53.177 s (with Estella's battle skill and
its Cryo-on-Heat reaction, 12 listed), 29.92 at 54.882 s (her combo and
Shatter, 12 listed), 14.04 at 55.403 s (Gilberta's combo, 5 listed);
after that every step matches. The non-whole steps suggest a scaled or
time-based amount (Solidification or Shatter?), not a hit. The replay
takes the bar from the log, so only the engine's own sums miss it.
**Found (test 110 from the logs, 2026-11-18):** the Stagger itself lasts
about 2 s longer. Over 30 windows bracketed within 3 s (bigents, 4d60's
paused one and three the replay broke seconds early aside) the log's end
is a median 2.3 s after the engine's own end (quartiles 1.4–3.9); with 2 s
more on the enemy's clock, a median 0.1 s off, 12 short and 13 long (rms
3.15 → 1.40 s; `staggerRuns(data, fx, { assume })`, the engine's own end
also where the log's calm hit cut it: `BuffReplay.staggerCuts`). The
engine adds it (engine assumption `stagger-recovery`, `2s`): a recovery
after PoiseRecTime that still counts as Staggered. Also ruled out now:
hits extending it (Staggers outlast hitless gaps of 1.8–7 s past the
data's end and end 0.1 s after a hit), the hit rate (r −0.01), Finishers
(r 0.24). A fit: 1.8 s + 1.18 × the ultimates' stops + 0.79 × the combos'.
**Still open:** the spread around the 2 s (sd ~1.4 s, every enemy; the same
scatter as Gilberta's Susceptibility ends, below); whether a freeze holds
it (`stagger-freeze`: rms 1.40 held, 1.42 not); bigents (tower019) 11–14 s
more in 489c, 9847, 9c0b (its own recovery?); 4d60 at 117.2–124.5 s, a
7.2 s gap with no hit from anyone and Akekuri's chain going on after it (a
whole-game pause the log's clock runs through: anything timed across it is
off by 7 s).
**Next check:** a per-enemy recovery for bigents if a team fights it; the
spread against the enemy's actions (not logged).

## Gilberta's Susceptibility: the engine's Vulnerable count (test 12, 2026-11-18)

**Shows:** the listed value is `rate × (1 + 0.1 × Vulnerable stacks)` (0.30–
0.42 at P0/P1); where the engine's differs (4360 0.33 / 0.39, 489c and d572
0.39 / 0.42, 9847 0.30 / 0.36: one or two stacks low when the ultimate
lands), the damage follows the log's value (86 hits against 24). Her
windows' ends scatter −1 to +2 s around the engine's 5 s plus stops (16
bracketed windows, median +0.4 s), the late listed hits' damage with them.
**Found and fixed (2026-11-22), 489c and d572 (3 against 4):** Rossi's
sequence-2 perfect hit landed twice in the replay. The kit's combo_3 jumps
0 → 212 without the qte_ring (the late path, its hit at real frame 15);
the replay read no ring, took the jump, and also landed the logged hit it
pinned as the perfect one (frame 29) 14 frames later. The late hit
consumed the infliction, so the perfect one's Lift and extra Vulnerable
(`consumedAtLeast 1`) didn't happen: +1 where the game gave +2. Every
Lift of Rossi's combo 3 in d572 was 0.46 s before its logged airborne hit.
Now the replay drops a jump that would skip a pinned landing of a hit only
the skipped part has, and the path it jumps to (drivers.ts `replayCast`;
it also ends Rossi's attack 4 landing both its controlled and
uncontrolled hits in 2fd9, and sequence 2 its late hit in 4e5e), and pinned landings of one frame land
in the log's order (9a80 32.49 s: her perfect hit consumed 2 before
Gilberta's ultimate at 32.51 s, now 149,554 as logged); the four ultimates read 4,
as listed (489c 30.02 / 92.31, d572 52.14 / 117.47 s). Of the 21
ultimates whose Susceptibility is listed (11 logs), 18 now agree with the
replay's stack count (a scratch census: her ultimate's listed value
against the replay's latest Vulnerable add before it).
**Open, 4360 and 9847 (0 / 1 against 2 / 3; 4360 fixed 2026-11-23, below):** the stacks outlive 20 s.
4360's 54.97 s ultimate lists 2 stacks 24.4 s after her last Lift (30.60
s), 9847's 126.09 s 2 stacks 24.7 s after its last (101.43 s); 4360's
116.00 s lists 3, so its 70.83 / 90.87 s stacks lasted past 113.40 s
(22.5 s). The world's time between (the logged casts' stops held,
`worldMs`) is 20.40, 21.24 and 21.64 s: 0.4–1.6 s more than the engine
holds. Both fights are the tower bosses (kltdcap_tower016,
bigents_tower019) with Avywenna, Perlica and Liino, where her own 5 s
Susceptibility is listed 8.6 s (4360 54.97 s) and 8.7 / 12.5 s (9847).
**Ruled out:** a teammate's Vulnerable the kits lack (Liino's soundwaves
create buff_physical_no_guard only with buff_chr_0035_liino_chrdung_armorbreak,
which nothing creates; Mi Fu's chrdg_addusp is a dungeon buff; no
ExtendBuff or PauseBuffTime names buff_physical_no_guard or its tag
1075718177, whose only holder is buff_physical_no_guard); another buff
counted by the tag (none applies it); the replay's Stagger (none between
in 9847).
**Found and fixed for 4360 (2026-11-23): the hidden holds, with a clock the
replay had thrown away.** The windows' world time, counted again with
today's placement (`zmdlogs worldtime`): 4360 90.88–113.42 s is 20.41 s
(0.41 s past 20 s), 30.59–54.97 s 18.84 s (no longer open), 9847
101.43–126.09 s 21.24 s (1.24 s past). Inside 4360's, Perlica's Arts DMG
Taken (wpn_funnel_0008, enemy-side, 15 s) from 92.24 s is listed to
108.27 s, 0.74 s of world time past the replay's expiry: a clock asking a
hold there. Two rules had dropped it: loggedLaneEnds called the run
refreshed because another run (from 104.92 s) starts inside it, though the
two are listed side by side to 108.27 s (two instances of a stackingType 1
buff, not a refresh); and runBounds took no instance buff
(KitBuff.instances). Now a run is refreshed only when it stops being
listed within 200 ms of the other's start; an instance buff's run is a
clock where the log shows it apart (every replay application inside it has
its own run, some run overlaps it and none ends within 1 s of it), it is
the run nearest the instance, and it is at most 1 s late (Arcane's
will_dmg / will_atk runs are refreshed in place with their start kept: 489c
12.0 / 14.6 s, 9c0b 31.5 / 34.3 s end together; b6aa's from 2.1 s asks
2.2 s, 4d60's from 10.8 s 7.7 s, which placed 11 s of holds there before the
cap). The hold then placed (4360 0.68 → 1.37 s, a unit at 94.6 s) keeps
the stacks: Gilberta's 116.0 s Susceptibility reads 3 (0.39, as listed;
Avywenna's ultimate at 117.98 s under it was a mismatch, now plain:
tests/buffreplay-fixtures.test.ts). So not an enemy-side clock (the same
bosses' Perlica and Avywenna debuffs run +0.07 to +1.28 s late, the holds'
size), not the stack timer, not the data (no time dilation on
buff_physical_no_guard; its stackingType 8 shared timer is the engine's).
**Still open: 9847 126.1 s** (0.30 against 0.36; round 49: the only expiry among 35 fields that disagrees, and no
stack, cap or consumption rule moves it: `scripts/probes/statuses/vulnerable-reads.ts`; the mismatched-kits round's
9847 Corrosion asks the same of the enemy's status clock, 0.3–1.3 s of hold in 60.77–74.56 s and ≥ 1.1 s by 81.92 s
that no hold places: "Mismatched kits" above, so one missing hold on that clock may answer both): the clocks place 0.51 s
in its window (a unit at 103.6 s) and the next unit at 126.13–126.74 s,
just after the ultimate; nothing listed asks the other 0.73 s before 126.09
s. A clock the replay doesn't have yet: the Vulnerable count her listed
Susceptibility shows (rate × (1 + 0.1 × stacks)), read as a bound on the
holds since the last add (P(read) − P(add) ≥ the world time past 20 s, when
the listed count is above the replay's); a bound builder for holds.ts. 9847's
plain count is 300 (as before the ramp cap); its one new mismatch is
Gilberta's attack 3 at 140.30 s (×0.975), from the moved holds.
**Still open:** her 5 s Susceptibility listed 8.6–12.5 s (d572's runs 8.8
s too: not the tower bosses'); holds.ts statusLanes keeps the old
`refreshed` rule for the enemy's statuses (left alone in this branch: the
bound builders there were another agent's).

## Smaller, not yet diagnosed

- 5082 after the hold bounds moved to the replay's own stops (2026-11-23, with main's instance-buff clocks): damage
  −2.1 → −8.2%. **Found and mostly fixed (2026-11-23, ticks and layers):** not Arcane's Arts DMG Taken (the replay has
  both layers, 0.216, on every hit there) and not the moved 0.77 s unit (36.77 or 38.14 s, both inside the instances it
  spans). Arcane's combo reset (engine, same round) made the replay's own clock 0.1–0.2 s shorter for every instance,
  which tipped two buffs over hits: (1) Yvonne's MI Security layers (×1.166 on her finisher at 49.78 s), refreshed by
  her crits: the log gives none of her 85 ultimate hits a crit flag, so the replay let them run out at 49.73 s (49.83 s
  before), though the log lists them on her to the end. Fixed by crits read from the values (buffreplay.ts
  `valueCrits`): 5082 −8.2 → +0.7%. (2) Xaihi's weapon team ATK (`wpn_funnel_0010.atk`, ×1.18 on Arcane's hits from
  50.51 s and Yvonne's power attack at 51.11 s): the instance from 27.37 s is listed on Arcane and Yvonne to 51.1 s,
  1.67 s of world time past its own expiry (49.43 s), over INSTANCE_LATE_MS (1 s), so it isn't a clock; the placed holds
  give it 1.04 s (ends 50.47 s). With the cap at 2 s, 2.17 s of holds fit every clock (none dropped). **Fixed
  (2026-11-23, remaining leads):** a refresh in place needs a reapplication on the holder inside the run, and the 27.37 s
  instance is Xaihi's last: INSTANCE_LATE_MS now applies only where the replay reapplies the buff inside the run (the
  22.53 s instance's runs, 2.9–3.6 s late, still skipped: the 27.37 s one may have refreshed them); otherwise the run is
  a clock up to HIDDEN_HOLD_SHARE (holdinputs.ts runBounds). Arcane's hits from 50.51 s plain; 5082 plain 224 → 247,
  4d60 697 → 703 (Arcane's last will_dmg / will_atk runs from 97.4 / 98.5 s, 2.7–3.0 s late, now clocks: 3.0 s of holds
  in 98.5–131.8 s, which also hold her level-4 Corrosion past the log's end at 102.98 s, 15 hits plain → fallback: a
  Corrosion end read from the hits isn't a bound yet), af7b +2, c3c7 +1; hold-outs plain 77.6 → 77.7% (one mixed).
  **Still possible:** a reapplication the replay doesn't make (an Arcane burst it misses) passing for holds; the cap's
  1 s where a reapplication exists.
- db87 after the ultimate-placement fix (2026-11-18): Laevatain's ultimate now
  starts at 16.60 s (its event at 18.62 s, the last hit 2.19 s before it, the team
  resuming 0.36 s after, her first enhanced cast at 19.01 s, which the old start
  at 18.62 s put inside her 73-frame cast). Plain 152 → 114: Arcane's level-4
  Corrosion shreds 20.9 instead of 17.6 Heat RES at 20.1 s (Camille's hits ×0.973
  low from 19 s), because her stop now overlaps Camille's combo slow-down
  (16.70–17.20 s) and holds the ramp 0.5 s less. **Decided (2026-11-23): the
  lowest scale stays; the 0.5 s is a hidden hold, not the stops' sum.** Read
  from every db87 hit with the replay's Corrosion (the logged value ÷ the
  primary as a resistance step, scripts/probes/corrosion/corrosion-lag.ts), the log's ramp runs behind the replay's by a growing amount:
  0.11–0.45 s at 19.0–19.4 s, 0.26–0.47 s at 20.2–20.4 s, 0.51–0.63 s at
  23.2–23.3 s, 0.57–0.72 s at 24.3–25.4 s. A sum would add Camille's 0.5 s at
  once from 17.2 s and, at 22.0–22.9 s where Si's, Camille's and Laevatain's
  combo slow-downs overlap, 0.60 s more (held 1.32 s summed against 0.72 s at
  the lowest scale: scripts/probes/corrosion/stop-sum.ts): over 0.86 s by 23.3 s, above the
  0.63 s the hits allow. A growth of 0.05–0.37 s over 20.4–23.3 s is what the
  buff clock's hidden holds give (Si's Amp runs +2.49 s long in db87), and
  the buff clock already rules the sum out for buffs (4f7e, 458b). Across the
  Corrosion logs the ramps mostly run 0.1–0.8 s behind the replay's
  (1cd1, 5082, 7910, 79cc, af7b, f879, f978, bdf2, b6aa), with or without an
  overlap. Exceptions run ahead: 3f78 and 4a64's openers (below, "3f78 and
  4a64"). **Fixed 2026-11-23:** the ramp's steps are a clock of the hidden
  holds ("The buff clock", More clocks): db87 plain 166 → 206, mismatch
  59 → 18, 3 of 190 readings off the replay's step. (The world-time views
  `zmdlogs worldtime`, `lanes --world` and `cadence` count the stops of the
  replay's casts since round 6, db87's Laevatain at 16.60 s, placed from its
  cast event, among them.)
- a7a7 after Liino's combo placement (2026-11-23, plain 386 → 351): her
  first combo (hit 1 logged at 3.86 s) now starts at 3.0 s, its stop ending
  before the Corrosion Arcane's battle skill forms (logged at 3.86 s, the
  stop's end), so Si's combo stop (3.97–4.77 s) alone holds the ramp
  0.53 s where the log allows at most 0.42 s; the old placement overlapped
  the two stops (0.30 s): ×1.013 on 35 hits, 5.3–22 s. **Still possible:**
  Si's combo, pressed during Liino's stop (its event at the stop's end),
  started earlier; the Corrosion formed inside Liino's stop (the hit pinned
  at its logged time, the stop's end, not its kit frame). The same knock-on
  of the move in 4d60 (−6 plain), 9847 and c6d8 (−1), not traced.
  **Fixed 2026-11-23 (ticks and layers):** a landing logged at another cast's frozen stop's end whose cast event puts it
  just before the stop (≤ 0.2 s) landed there: the cast starts at its event and that landing, with what it set off
  (its reaction, a trigger's hit), lands at its kit frame (logcasts.ts `beforeStopStart`, LoggedCast.beforeStop;
  castassembly.ts `batchedFrame`). a7a7's Corrosion from 2.97 s: ramp readings off the replay's step 15 → 4. Not 489c's
  49.31 s: there Arcane's event (48.11 s) puts the hit inside Rossi's combo slow-down (48.37–49.00 s), logged 0.31 s
  after it, so the placement's held start (48.21 s) stays; 48 of its 204 readings are off a step. **Diagnosed
  (2026-11-23, remaining leads): 49.31 s is right.** The held start fits it (48.21 s + 20 frames + the 0.42 s Rossi's
  combo_2 slow-down takes = 49.29 s). The readings "ahead" at 49.77–50.00 s are Rossi's combo_2 afterhits, ×1.013 for a
  reason that isn't Corrosion: every Rossi hit from 47.00 s (before this Corrosion) is ×1.013 and the log's reading of
  the kit buffs fits them (her weapon's layers, `wpn_sword_0022.layer`, listed as one more +0.016 than the replay has),
  so they read one shred step too many (dropped as bounds already). The real residual runs the other way: from 55 s the
  log's ramp is a step behind the replay's (0.4–0.6 s more hold asked, 0.12 s placed), its bounds dropped against
  Rossi's bleed tick series 52.18⇒59.72 s (≤ 0.09 s), whose ticks after 55.72 s may be a new application's (a 1.54 s
  gap). One cause found and fixed: the stop lists put a phantom 0.42 s stop at 58.97 s, combo_3's frame-212 slow-down
  on its perfect path, which ends at frame 211 (logcasts.ts pathOf: the stops follow the path the landings show): 489c
  plain 579 → 589, mismatch 31 → 23. **The bleed tick series (2026-11-23, reset-reach round): not a reapplication.**
  Its ticks run 1.00 s apart on both sides of the one 1.54 s gap (54.17 → 55.72 s), and that pair asks +0.54 s of hold
  (±0.15), what Corrosion's ramp asks from 55 s (0.4–0.6 s): two clocks agree on about one dodge-sized hold between
  54.2 and 55.7 s. The chain's other conflict is its first tick (52.18 s), logged inside Rossi's combo_3 slow-down
  (51.90–52.53 s), whose pairs ask −0.19 s (the slow-down holds less than the engine's, as in 3f78 and 4a64: 0.15–0.2 s,
  "Left" under the buff clock). Dropping chains' anchors inside a slow-down's held frames
  (holds.ts tickBounds; scratch diff measured, not adopted) keeps the chain from 53.18 s, but the 0.54 s is still
  dropped: the ramp from 49.31 s caps the hold to 63 s at 0.72–0.79 s, and the unit placed at 49.56 s (latest 52.99 s,
  for 26 other clocks) already takes 0.51 s of it. Measured: development 2 better, 3 worse (489c 590 → 580 plain,
  mismatch 23 → 32), verified 1 mixed, hold-outs 1 better, 1 mixed. **Next:** which clock puts a unit at 49.4–53.0 s
  (it and the 54–56 s hold can't both be under the ramp's cap), or whether the ramp's application at 49.31 s is early.
- d774's totals (2026-11-18): Zhuang Fangyi's ultimate at 102.17 s now starts
  2.6 s before its event (the same placement rule); her simulated total +11.3 →
  +15.4%, no verdict moved. **Explained 2026-11-23** ("Fight totals" above): the replay's strikes and finales in
  Si's two phases (30.6–54.6 s, 124.5–137.8 s), where the log has no hit; with `enemy-away` +27.2 → +3.7%.
- Zhuang Fangyi's `attack1_ult_2_abilityrange` (seen 2026-11-18; **found
  and fixed 2026-11-22**): Empyrean attacks 1 and 2 both spawn four
  entities, `attack1_ult_1..4_abilityrange` (SpawnAbilityEntity at 12–15
  and 10–13), each a cylinder at its own offset and angle that hits a
  target only without the 0.4 s marker attack1UltHitMark the one that hit
  leaves: one hit, logged under the first entity whose shape held the
  target (`efsim zmdlogs census --select 'event:attack1_ult_._abilityrange'`:
  _1, _2 and _3 all seen, 50 groups). Both kit hits now name the four keys.
  The two attacks then share every key, so the placement tells them apart
  by attack 1's windows (attack 2 from frame 22, attack 1 from 60), past
  her Empyrean battle skill, which keeps the chain (logcasts.ts `choose`,
  only for steps alike in every key); 16 Empyrean hits that read ×1.4 or
  ×0.71 (the other step) now fit. Left: the entity k lands k − 1 frames
  after the first (the kit lands every key at the first's frame).
- Zhuang Fangyi's Sunderblade count in d774 ("8 strikes where the log has
  3", **explained 2026-11-22**): the log has all 8 (97.87–99.56 s and
  102.17–102.58 s, the final at 102.89 s): her ultimate (pressed at ~99.6
  s, logged at its end, 102.17 s) held the battle skill's strikes, which a
  buff on her deals (normal_skill_trigger_sword). 4d60 the same: the final
  at 157.42 s, her ultimate's logged end. The strikes are now on the
  world's clock (KitHit.world). **The ×1.39 (2026-11-23): an
  Electrification the replay let expire.** The first strike's ×1.3858 is
  exactly a consumed level-1 Electrification: the scale's conductCnt 1
  (atk_scale + atk_up_per_conduct × 1: ×1.2) and one more layer each of
  Lone Barge's consume DMG (+0.32) and Xiranflow (+0.15), DMG 3.037 →
  3.507 (8751 × 1.2 × 3.507 / 3.037 = 12126; logged 12127). The log lists
  Perlica's forced Electrification (since 87.22 s, P1's 8.75 s) to 97.44 s,
  where the battle skill (event 97.24 s, its consumption at frame 6) takes
  it: 9.61 s of world time against 8.75 s; the replay's ended at ~96.6 s
  (no Electrification on Perlica's hit at 96.69 s). So the cause is the
  buff clock's hidden holds on an enemy status ("The buff clock": the holds
  placed once for every timer), not the strikes' zones. The remaining
  ×1.342 on strikes 2–4 was the strikes' Amp marks: the replay struck 3
  times before Liino's combo stop where the log struck once, because the
  placement put her combo 0.6 s late (**fixed 2026-11-23**, logcasts.ts
  `ownStopLoggedFrame`: a hit inside its own cast's stop is logged at the
  stop's end; every Liino combo in the logs shows it). **Fixed 2026-11-23 (the
  enemy's statuses as clocks, "The buff clock"):** the Electrification's
  run places 0.83 s of hold before 97.44 s; the first strike is plain
  (12127) and the eight strikes land one for one with the log's.

- Si's talent Haste after a burst without an Inksoul (2026-11-16): the
  data (only xianjing_linkline's finish and xianjing_inkboom create
  talent1_speedup; xianjing_inkhurteffect's end doesn't) and the kit give
  none. **Ruled out:** a log check: ZMDLogs records no Haste (no speed-up
  buff in four raw details with 2 Final Stroke, 4 Inksoul-expiry and 3
  no-Inksoul ends), and fixtures keep only buffs with damage effects.
  **Shows (2026-11-16, refreshed fixtures):** `poise.origin` tells the
  path of each Artful Intent burst that dealt Stagger: of the 79 bursts
  in the development logs (multi-target included), 39 are credited to
  Final Stroke (`normal_skill_2`), 33 to an Inksoul expiry
  (`normal_skill_inkmove_2`); 7 deal no Stagger (40d9, 3f78, a7a7, db87,
  e82d, 064b, 4f7e: one each), so their path isn't recorded.
  **Still possible:** the game acting otherwise than its data reads (no
  sign of it). It flips the owner's team's rule comparison (Initial
  Stroke right away +3.0% now, −3.0% with Haste on every burst).
  **Next check:** in-game test 109.

- Laevatain's enhanced battle skill (`normal_skill_during_ult`): ×0.833
  in e989, ×1.083 in db87; its `ratio` key has no value in the data
  (in-game test 20).
- Arcane's talent 1, paramType 4 (−6 on the INT combo) ignored by the
  engine: a second cooldown cut would make INT combos twice as frequent
  (kit review N1; an in-game timing decides).
- 1d91: Typhoeus's natural-triggered hits get Barrage Array's +0.10 in the
  engine, which the damage doesn't show (seen before the lance fix: recheck).
- From the roadmap: Snowshine ×0.96
  (04d4), Liino ×1.031 (92b4) offsets; 3aa6's Stagger at 145.6 s; Xaihi's Amp timing (b6aa); Last
  Rite's weapon buff (b6aa); Ember low by one factor (fixed 2026-11-27: build fits in every log). (bdf2's Si combo
  finisher ×1.456: closed 2026-11-14, see "Buffs a cast consumes".)
- b7b3: Tangtang's waterspouts from 15927 ms are ×1.13 the log's in the
  replay (11060 logged against 12495), as before 2026-11-14; it runs the
  replay's total over and the time to kill 1.2% early (test bound 1.5%).
- f879: the placement gives Laevatain's battle skill at 87.1 s the burn
  ticks and explosion logged at 94.7–96.1 s (another cast's): they keep
  its Link since 2026-11-14 (10 mismatches ×1.3). A placement fix
  (logcasts.ts), not an engine one.
- db87: Laevatain's Combustion ticks from 49.3 s lack Si's Amp in the log
  (12325 against 16762 at 47.4 s); the engine keeps the Amp its snapshot
  took at the forced Combustion at 45.7 s. A Combustion re-applied at
  48.6 s (her combo) taking a new snapshot would fit; not checked.
