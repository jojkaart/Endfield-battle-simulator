# Rule-based rotations

Part of the [design](../design.md): Rule lists played by a simulated player: the driver, the button model, the diagnosis, gear on rules, the guided search, the objective across starts, rule sets and the assumption switches.

`efsim rules <scenario.json> <rules.json>` (engine `playRules`, policy.ts;
CLI rules.ts; 2026-11-16).
**Why** (the owner, who plays daily): a rotation is only useful if a
person can learn and play it. The search's fixed frame timelines are
hard: timers in your head are hard, and a loop that's a little different
each time is too complex to learn; guide sites' rotations often last over
a minute and must be restartable. The easiest rotation to learn: a couple
of skills that get things started, then reacting to combo skills lighting
up, either casting the combo at once or pre-empting it with an extra
battle skill first. So a rotation here is a **short opener plus a
priority list of rules "when cue X is visible, do Y"**, played by a
simulated player with a reaction delay and measured by its DPS over
a long fight. Rules adapt by themselves when gear changes timing (no
repair needed), which later makes gear comparison cheap.

**Cues, ranked by the owner (2026-11-16), easiest first:**

1. A combo skill lighting up (by far the easiest).
2. Typhoeus's Hunting Arrows and Signs (very easy); SP and how many
   battle skills are ready (easy).
3. Inflictions and vulnerabilities on the enemy (relatively easy, shown
   on the enemy); since 2026-11-22 also a status's level (Corrosion at
   full strength: the infliction stacks it consumed, which the player saw
   go in).
4. An ultimate being ready (harder: it's in the corner of the screen);
   since 2026-11-22 also how many are ready at once (the same corner).
5. Counting Final Strikes (takes practice, doable); since 2026-11-22
   also how full an ultimate's gauge is (its icon fills as energy comes:
   a partial fill takes more reading than "ready").
6. A combo skill's cooldown status (visible, but the owner isn't used to
   looking at it).
7. Anything needing a timer in your head (hardest; avoid, or count
   heavily against).

Rules may read only what the game's UI shows: the list above, plus a few
operator states without buff icons, each for a reason, ranked with 3:
Typhoeus hovering (she's in the air), Laevatain's Twilight (her ultimate's
form; the battle-skill button changes), Liino's Vocalist Stance and
Cosmovoice (the button becomes End Stance in both alike, so only having
pressed her ultimate tells them apart, round 118), Si's Artful Intent and Inksoul
(the button becomes Initial / Final Stroke); and the stacks the HUD shows,
Typhoeus's arrows and Signs. They are **kit data** (2026-11-16): a kit
buff with `visible: { on, off, why }` (the words after the operator's name
while it's on and off, and how the game shows it) or a kit stack with
`visible: { why }` (schemas/kit.schema.json), so a new operator's stance
needs no engine edit (`visibleBuffs`, `visibleStacks`, policy.ts). Any
other stack or buff in a rule is refused.

**The format** (schemas/rules.schema.json; examples/*.rules.json, one per
team next to its scenario):

```json
{
  "opener": [{ "operator": "Si", "cast": "battle" }],
  "rules": [
    { "when": { "combo": "Arcane" }, "do": [{ "operator": "Estella", "cast": "battle" }, { "operator": "Arcane", "cast": "combo" }] },
    { "when": { "all": [{ "sp": { "atLeast": 100 } }, { "not": { "status": "solidification" } }] }, "do": { "operator": "Si", "cast": "battle" } }
  ],
  "filler": "basic"
}
```

- *Presses* (`cast`): an operator's `battle`, `combo` or `ultimate`
  button, resolved to the skill the button casts then (Si's battle skill
  is Artful Intent, then Initial and Final Stroke; Arcane's ultimate is
  her array, then sequence 2; Liino's battle skill ends her stance while
  she's in it). **The button model** (engine timeline/buttons.ts,
  2026-11-16): a button's skills are its kind's kit skills that aren't
  follow-ups (the game's skill slot: CharGrowthTable's groups plus what a
  ChangeSkillAction switches the slot to); it shows those whose kit
  `available` holds then, and a combo on a window of its own (Rossi's
  sequence 2) only while that window is open (`buttonShows`). The kits make
  these exclusive: at every frame of the three example rule runs each
  button shows at most one skill (tests/policy.test.ts). Where they overlap
  (no example team: Camille's Hunter Pursuit has a condition, Heartstake
  Thorn none) `buttonSkill` takes the replacement (an own window, then a
  condition, then kit order). A press casts the skill its button shows, or
  nothing: not "the first startable skill of that kind" as before, which
  could land on a skill the button didn't show. `shows` is a check of that
  skill's label; the controlled operator's `dive`, `basic` (whatever the
  attack input is then) or `finisher`. Operators by ID or by the name the
  game shows. **No swaps** (as the search's default): the scenario's
  controlled operator does every basic attack, dive and finisher, but
  after an ultimate that takes control (Laevatain's, Yvonne's; round 97):
  the attack button is whoever is controlled, so the player makes her
  ultimate's own attacks, and swaps back the frame they are over
  (policy.ts `swapBack`; recorded as a `swap` step). When, the logs hardly
  say: of 27 such ultimates against one target, 25 are their player's
  main operator's, who stays controlled; the two others are one player's
  Yvonne from Si, one at the fight's end, one with every attack of the
  state made and the swap back after one plain attack, 0.95 s
  (scripts/probes/player/take-control.ts).
- *Cues* (`when`): `combo` (lit: off cooldown, its window open,
  available, and the combo the shared combo key fires next: "The combo
  cue under the queue" below; rank 1), `stacks` and `sp` (2), `infliction`, `status`
  (reaction and physical statuses), `statusLevel` (a status at a level, 0
  while it isn't on), `vulnerable`, `staggered`, `buff`, `attack` (the
  enemy's attack lands within `within` seconds, its wind-up seen: round
  82; 3), `ultimate`
  and `ultimates` (how many are ready; 4), `energy` (an ultimate's gauge
  in percent of its cost), `finalStrikes` (the controlled operator's
  since the rule last fired) and `rhythm` (the enemy's next attack
  expected within `within` seconds by its rhythm, before its wind-up
  shows: round 82; 5), `comboCooldown` (6), `since` (seconds
  since an operator's last press of a button: a timer; 7), and `all` /
  `any` / `not`.
- *Sets* (`sets`, a rule's `set`; 2026-11-22): rules read only while a
  condition holds ("Rule sets" below).
- *Rules* are ordered; `do` is one press or a short sequence (at most 3:
  "battle skill A, then combo B"). *Opener*: a few presses played first.
  *Filler*: what the controlled operator does when no rule fires, its
  basic attacks (default) or dives.

**The driver** (`playRules`): on the timeline (init / advance / apply, as
the search and `simulate` use: no fork of the damage model), at each
frame it visits, on the state after the last press advanced to the frame:

1. The opener's presses in order, each at the first frame it can start
   (no reaction delay: planned), basic attacks in between; a press that
   can't start within `waitSeconds` (6 s) is given up. No rule fires
   before the opener is over.
2. Then the first rule whose cue the player has noticed ("Noticing"
   below) and whose first press can start now: 0.3 s after the cue
   appears by default (`--reaction`; 0: a bot), uniform within ±50%
   (seeded; common random numbers, below), a player profile by what there
   is to see. After its press the button has to be noticed anew before it
   fires again. A rule whose
   cue holds but whose press can't start yet doesn't block the rules
   after it. A rule's later presses play as the opener's (each as soon
   as it can start, a combo waiting for its window, up to 6 s), and no
   other rule fires meanwhile.
3. Else the filler: the controlled operator's basic attack as soon as it
   can start (a finisher first when the enemy is Staggered, as the game's
   attack input does: no delay; not while the input is an enhanced basic
   attack, in-game test 108), or its dive.

A dive starts only once the current skill is past its exclusive frames,
as the search dives. Several presses may start at one frame.

**One "can this start now"** (2026-11-16): `canStartAt(ctx, state, action,
frame)` (timeline/drivers.ts) is startsNow on the state advanced to the
frame, and the driver asks only that. Every press is applied to the state
after the last press with the frame as `at`, as `simulate` replays the
recorded rotation, and **earliestStart judges an `at` on the state then**
(advanced to it), so the replay starts each press at exactly its frame.
Before, earliestStart judged an `at` on the earlier state: it read SP
without what hits granted on the way, and the driver had to ask both it
and startsNow (they disagreed for Typhoeus's battle skill after a dive,
48 frames). On seed 1 of the three example lists the old pair disagreed
on 39, 269 and 681 frames, every one of them SP granted between the last
press and the frame (the dive-landing case too: the landing's hit grants
SP); now none. A property test checks, at sampled frames between the
presses of the examples' own rotations and of rule runs, that startsNow
on the advanced state implies earliestStart's `at` start there, and that
the converse fails only by the current skill's own hits (a press without a
time waits for them; one with a time may cut them). SP is also read the
same however a state was advanced: regenerated SP on its grid (2/15 SP a
frame, so fifteenths) is snapped to it (`spAt`), where adding 4/15 frame by
frame gave 99.99999999999997 at a level of 100, a battle skill a frame
late. This moved two example scenarios' snapshots (akekuri-laevatain,
wulfgard-fluorite: ties at an SP level).

**Event stepping** (2026-11-16): the driver visits only the frames where
something it reads can change, which the frame-by-frame driver would see
too: the frame after a press (the cues are read again); anything
scheduled coming due (hits, actions, the enemy's, teammates' own attacks,
buffs' ticks and ends); what the cues and startsNow's gates read changing
with time alone (buffs' starts and ends, the enemy's states' ends,
Stagger's end, cooldowns, combo and chain windows, the current actions'
frames, a detached hit's launch, SP reaching a level a cue or a skill's
cost names, from the frame before); a rule's reaction delay ending; the
queue's wait; a `since` timer (`nextWake`). `stepping: "frames"` visits
every frame from the last press (the reference); tests/policy.test.ts
checks the two give the same rotation on the three example lists (seeds
1–3 full energy, 4 from zero, 90 s). It visits about a third of the
frames. Speed (300 s, one thread, the same machine and load; the old
driver against the new): the owner's team 1.59 → 0.92 s a run, Ink Melt
1.85 → 1.54 s, Typhoeus's 1.90 → 1.64 s; replaying the rotation
(`simulate`, the floor) takes 0.4–0.6 s. With an observer (the
diagnosis, the guided search) every frame is still shown to it, so those
runs gain less: 1.60 → 1.32, 2.40 → 1.66, 2.35 → 2.04 s (diagnosis) and
1.49 → 1.33, 2.30 → 1.79, 2.29 → 2.37 s (guided analysis). `efsim rules
--seeds 10` (the old one in-process): 30 / 43 / 38 s → 20 / 30 / 35 s on
one worker, 11 / 15 / 16 s on three (it plays through the command's pool
now). Most of the rest was the basic
attack's earliest start after each press (earliestStart, which advances a
copy of the state) and the presses themselves.

A "Speed, round N" section quotes the bench's whole command beside its
numbers: the `to quote:` line `npm run bench` ends its table with (round
68, the round-66-engine report point 2: a round's bench of the short form
"`efsim rules --seeds 32` … one worker" measured `rules`' defaults, 5
seeds on every core, and waited 101 min for the lock twice).

**Speed, round 55** (2026-12-06; behaviour-preserving: the same
rotations and totals on the four example lists, team-ab's identity
check). A profile of the two team pages' runs showed most of a run spent
simulating the same frames twice, by advancing a copy of a state ahead:
`startsNow` judged the gates of a start that had already moved past the
state's frame (an ultimate's energy, a combo's window, the SP cost, on
the state advanced to where the operator is free: 29% of `gear --rules`);
each press was applied to the state after the last press, which `apply`
advanced to the press's frame again (a quarter of the owner's team's
run); and the basic attack's earliest start advanced a copy to it after
each press (27% of Typhoeus's). Now startFrom takes a `limit` (startsNow
passes the state's frame: once a gate moves the start past it, the
answer is "later" and the gates after it, which advance the state, are
skipped); a press is applied to the read state (the `frames` stepping
still applies it to the last press's state, so the stepping test also
checks that the two give the same states); the basic attack's options
are judged with startsNow at each frame visited, as every other press
(the earliest-start cache and its `judgeEveryFrame` check are gone).
Tried and dropped (no gain beyond noise once the start checks stopped
advancing ahead): the event stepping going on from the furthest state
any read state since the last press had been advanced to (the memo), 2%;
`buttonSkill` memoised per state, −4%. What is left is the simulation itself
(advance's hits, about 40% of a run) and the cues' buttons
(`skillAvailable` through `situationAt`). The probe
scripts/probes/planning/rule-runs.ts prints each list's runs as digests
and their CPU seconds; the check per step of a behaviour-preserving
change is its `--team <name> --seeds 4 --quiet` outside the lock,
seconds per team, its digests against the base's (round 66, the
round-65-speed report point 5), the locked `--base` the final proof.
With `--check` its CPU lines tell the play and the checks apart, on both
sides (round 84). A speed round's
"µs per landing" is its total's play for each landing (`playRules`
alone, no start-up; round 84, the round-81-a-buffs-per-hit report point
3), quoted with the arguments it ran.

**Speed, round 57** (2026-12-07; behaviour-preserving: the same digests
on the example lists, team-ab's identity check, the logs unmoved).
Round 55's profile left half of a run in the simulation; a profile at
its end (`node scripts/profile.ts`, the owner's team, 4 seeds) put the
rule driver's own reads at about a third: the cues' combo and ultimate
buttons (buttonSkill judging every skill's `available` through an eager
`situationAt`: 9% and 7%), nextChangeAfter's SP levels (11%, skillCosts
and spCostAt worked out per skill at every call), runTriggers asking
every kit trigger about every event (12%), and earliestStart judged
again under each press (4%). Now:
- a skill's `available` is decided on a lazy context (situation.ts
  `decideAt`: a class whose situation fields are prototype getters,
  computed when read; it never leaves the call, since a spread drops
  prototype getters), and `situationAt` gathers its buff lists in one
  pass;
- the combo and ultimate cues answer false before buttonSkill when none
  of the button's skills could be lit (off cooldown, its window open;
  the energy short of the least cost, kept per panel);
- nextChangeAfter keeps each operator's button skills' costs per panel
  and reads the SP cost attribute once per operator (resources.ts
  spCostExtraAt, spCostWith); buffAttr answers 0 when no buff has the
  attribute; maxEnergy is kept per context;
- runTriggers walks the triggers indexed by the event types their `on`
  can match (events.ts onEventTypes beside eventMatches;
  tests/trigger-index.test.ts) and builds a trigger's evaluation context
  only when it has an `if`, a chance or a cooldown;
- a press after startsNow is applied without earliestStart (drivers.ts
  applyNow; the frames stepping keeps apply); landHit hands its own
  situation to damageOptions, which worked out one it threw away.
Tried and dropped: a lazy `situationAt` as an object literal of own
getters (spread-safe), slower than the eager one: V8 builds such a
literal property by property, about 2 µs against 31 ns
(docs/tried/2026-12-07-situation-getter-literal.diff). What is left is
the simulation itself (advance, about 45% of a run, landHit 28%), GC
11%. CPU seconds (`npm run bench`, one worker, at 525a2a9 → after):
the owner's team's 32 seeds 48.8 → 31.4 s (×1.55), the Kay team's
107.5 → 61.0 s (×1.76), `gear --rules` (Estella, 2 seeds, 1 pass)
459.7 → 256.4 s (×1.79); rule-runs `--zero` over the four example
lists 43.1 → 26.2 s (×1.65), every "all" digest the same.

**Hot-path shapes** (round 58, the round-57-speed report point 3: the
obvious lazy situation was slower, an hour and a reverted commit). What
the engine's record shapes cost, measured in round 57 (a scratch
microbenchmark, Node 24); a speed brief cites this list and
docs/tried/2026-12-07-situation-getter-literal.diff before it proposes a
shape:
- an eager object literal of plain fields: about 31 ns to build. The
  default for a record that travels;
- an object literal with own getters (`{ get enemy() { … } }`): about
  2.1 µs, built property by property, so slower than the eager literal it
  would spare. It survives a spread, but that is all it is good for;
- a class whose fields are prototype getters: about 8.5 ns, but a spread
  (`{ ...st, enemy }`, `{ ...before, consumed }`, a reader's own copy)
  drops prototype getters, so only for a context that never leaves its
  call (situation.ts `decideAt`). Situation records are spread on their
  way through landing.ts and the readers: a lazy record there is no
  general answer;
- a per-context cache: a `WeakMap<TimelineContext, Map<…>>` keyed by
  operator and, where the cost reads the frame only through its stat
  panel, by the panel (wake.ts buttonCostsCache, policy.ts
  leastEnergyCache, resources.ts maxEnergyCache, timing.ts
  enhancedCache): it goes with the context, never stale across runs;
- an index by event type (actions.ts triggerIndex, events.ts
  onEventTypes) needs a test that keeps it in step with the matcher it
  stands for (tests/trigger-index.test.ts): an event the index misses is
  a trigger that silently never fires;
- a WeakMap lookup per element costs about what building a small record
  does (round 65: a per-buff entry cache, 0.13 s self of 11 s, as much as
  the allocation it spared;
  docs/tried/2026-12-08-operatorbuff-entry-cache.diff): where the reader
  needs only fields the element already has, hand it the element.

**Speed, round 65** (2026-12-08; behaviour-preserving: both example
teams' totals over seeds 1001-1004 the same after every step; the proof
is `npm run measure -- --base 81f32e6 --with-smoke --with-team-ab
81f32e6 --with-identity 81f32e6 --with-rule-runs 81f32e6`: no log's
verdicts moved; identity: every replay record and the compiled data the
same; smoke passed; team-ab: every team's own fight the same;
rule-runs: every "all" digest the same).
A profile at 81f32e6 (the Kay team, 4 seeds, one worker) and an
allocation profile (inspector HeapProfiler sampling, collected objects
included) put GC at 11% and the allocations in landHit and its
situations, runTriggers' contexts, castSkill and the cues; line-level
self time from the profile's positionTicks (both:
scripts/probes/planning/allocations.ts). Now:
- a landing works its situation and evaluation context out once per
  state and consumption (landing.ts LandingScope.memo: up to six times
  before); its enemy is copied only when a status ended (and status.ts
  expireStatus returns the status unchanged when nothing ended);
- a trigger's check context is a LazyContext subclass (situation.ts
  `triggerCheckContext`: the event's count, link, recorded and remaining
  values and the event operator's context computed when read; it never
  leaves runTriggers' loop), and the event operator's context in
  triggerSituation a LazyContext, not an eager situationAt; runActions
  works its context out again only after an action changed the state or
  the consumption; a refusal's detail (failingLeaf, JSON) only for a
  watched trigger;
- a hit's modifiers in one pass (damage.ts hitModifiers: the panel's,
  the options' and Stagger's, `when` and `applies` judged in the same
  order), the panel's modifiers kept per panel, buffModifiers in loops
  with each buff's attribute modifiers kept per buff, applyBuff's values
  on one lazy context;
- castSkill's cast-frame situation only where a count or jump reads it
  (casting.ts situationThen);
- per-state caches where the rule driver asks the same question at every
  frame it visits: timing.ts ownHitsLanded (its last answer per state,
  in loops), context.ts skillCosts (per context, operator and skill,
  checked against the panel), buttons.ts nextBasics' chain heads (per
  kit), the combo icon once per frame visit (policy.ts CueEnv.icons);
- a situation's operatorBuffs are the ActiveBuffs themselves (the one
  reader, expr.ts `operatorBuff`, reads gameBuff and categories).
CPU seconds (`npm run bench -- --lock`, one worker, 81f32e6 → 7c0d6cd):
`efsim rules --seeds 32` the Kay team 61.95 → 50.55 s (×1.23), the
owner's team 32.43 → 28.31 s (×1.15), each with about 8 s of start-up
(the game data, the modules); `gear --rules` (Estella, `--keep` the
others, 2 seeds, 1 pass) 261.46 → 205.72 s (×1.27); rule-runs `--zero` over the four
example lists 29.36 → 25.15 s (×1.17). Tried and dropped: the per-buff operatorBuffs entry cache
(above). What is left: TimelineState.hits copied whole at every landing
(landing.ts addHits, 16% of the allocations: 2420 hits a 300 s fight, so
O(n²); a persistent list is a type change packages/logs reads),
runTriggers' triggerState spread (about 70 keys, every firing; its
entries are read by the state key and the log replay), GC about 11%.

**Speed, round 66** (2026-12-08, the round-65-speed-friction report
point 3; behaviour-preserving: `npm run measure -- --base 62742bc
--with-smoke --with-team-ab 62742bc --with-identity 62742bc
--with-rule-runs 62742bc`: no log's verdicts moved, identity the same,
smoke passed, every team's own fight the same, every rule-runs digest
the same). TimelineState.hits is a persistent append-only list
(timeline/hitlog.ts HitLog), no longer copied whole at every landing
(landing.ts addHits). A log is a prefix of a shared buffer. Appending to
the newest log pushes onto that buffer; appending to an older one (a
search's sibling, a probe's fork) copies its prefix first.
withOtherTargets' slot replacement goes into a small override map.
Readers use `landedHits(st)` (the array, memoised per log), `hitCount`,
`hitAt` or `hitsExact`, and tests/hit-log-readers.test.ts lists the
direct uses. CPU seconds (`npm run bench -- --lock -n 2`, `efsim rules
--seeds 32 --first-seed 1001 --workers 1`, medians, 62742bc → cc59659):
- the Kay team: 49.09 → 44.83 s (×1.10);
- the owner's team (estella-si-akekuri-arcane): 28.71 → 23.94 s
  (×1.20).

Rule-runs `--zero` over the four example lists at this round's whole
change: 23.61 → 20.70 s (×1.14). What is left is round 65's list
without the hits: runTriggers' triggerState spread, and GC.

**The combo cue under the queue** (round 59). Under the engine
assumption `combo-queue` `queue` (the default; in-game test 126) the game
shows every available combo as an icon and one shared key fires the
oldest. A player sees every icon, but pressing the key while an older one
is up fires that one, so "X's combo lights up" as a cue to press X, or to
set it up ("battle skill A, then combo X"), means X is the combo the key
fires next. The `combo` cue holds only then: its icon is up (policy.ts
`comboIcon`: the button's skill off cooldown, its window open, available)
and timing.ts `windowsAhead` names no icon the key fires first (under
`free` none: the cue is as before; under `stack` the newest icon is
next). The rule's reaction delay runs from the icon's coming up, wherever
it stands: the player has seen it, and the older icon's press that makes
it next is the player's own, so it fires as soon as its combo is next
(playRules reads such a cue twice: its onset with the icon up, its firing
with the queue). With a fresh delay from becoming next instead, three of
the four example teams lost 0.5–0.8% (paired on 32 fresh seeds, both
starts; round 59). `comboCooldown` reads the cooldown alone, lit or not. Until round
59 the cue held for any lit combo, so a sequence whose first press is
another skill could start while an older icon held its combo back, and
no other rule fired until its combo's wait ran out: round 57 guarded Ink
Melt's "Si's battle skill, then Laevatain's combo" by hand ("no other
combo lit"), a guard the cue now implies (at most one icon is next). No
reading was registered for the old cue: it isn't a reading of the game,
and the game's order is combo-queue's. The diagnosis says per combo how
long its icon waited behind an older one and whose, how long it held newer
icons behind it, and which rules fired while a combo of their later
presses waited behind an older icon (a sequence whose cue isn't its
combo can still start there).

**Checks on a run** (the "example checks": `RuleFight.cutsOwnUltimate`,
packages/lean rulefight.ts; its answers are policydiag.ts `CutUltimate`):
no press of an operator's battle or
combo button ended a state its own ultimate gave it (the buffs its hits
and its cast's triggers give its side, Link stacks aside) sooner than
without that press, compared over the next 2 s (Liino's End Stance in
Cosmovoice: the class of the bug found on the damage graph). Two more
invariants of the architecture review had to be checked on the old
engine's runs and hold on the lean core by how it is built: it presses
what the button shows, and its runs are their presses. A buff the kit ends into the
ultimate's own follow-up isn't its state for this check (round 59,
`ultimateBuffs`: a trigger that ends it and gives a buff another ultimate
of the kit needs in its `available`): Arcane's second Cluster Strike ends
her `gloompurger_array` into Gloompurge Arcana, which makes ultimate
sequence 2 castable; End Stance's cosmovoice_cut gates nothing, so it
stays a cut. A buff whose only effect is damage modifiers
(`onlyModifiersRead`: the kit names it nowhere but its definition, its
applications and its `buff` / `endBuff` actions) is judged by effect: a
cut only where the run without the press, to the buff's own end, lands a
hit after the press that reads it (round 72, the
round-71-rossi-combo-ultimate report point 3: Rossi's `ult_crit_damage`
reaches only her ultimate's hits, all landed by frame 131, and her combo
starts from 155; round 71 had left it out of `ultimateBuffs` by its
flags). Akekuri's `squad_atk` is such a buff too, and stays a cut: her
team's later hits read it. In that run without the press, a later press
that needed it (the combo its hit lit, her own combo's second stage) is
left out alone and the rest goes on; until round 84 (the
round-80-slot-swap report point 3) any such press counted as a cut, and
the Si team's list on the owner's gear "cut" `ult_crit_damage` in 11 of
32 runs (13 presses, 155–260 frames after her ultimate), none of them a
hit lost. Rossi's combo icon stays greyed out through her ultimate's
channel in the game; the engine refuses the press there too (0–155: of
the 290 combos within her ultimate's 311 frames none starts before 155,
47 on that very frame). A buff the pressed skill spends by design
(`spentByPress`) isn't cut by it either: a hit of the skill lands once a
layer (Avywenna's Thunderlances EX), or a buff with no modifiers but an
SP cost's that the skill needs, or that a trigger of its cast or hit
pays for (Da Pan's Prep Ingredients, Zhuang Fangyi's free battle skill,
Mi Fu's Trail and Mangle, Camille's Hunter Pursuit); a test lists them
all, so a new kit's is read once. Nor is it cut by the press before that
one (round 164: Avywenna's combo, right before the battle skill that
recalls her ultimate's lance; searches had guarded against it and then
dropped her ultimate). tests/policy-checks.test.ts runs every example list
(ruleruns.ts `exampleChecks`: 2 seeds full energy, 1 from zero,
the lists' own fight, `rulesScenario`'s 300 s and crit mode, since round
72) and expects no cut, and a constructed End Stance
list to be caught.

The run's presses are played again, with a look at the operator's
buffs the frame before each press and 2 s after it; for a buff that is
gone, the fight is played without the press for another look. Two kinds of
presses are left out with it:

- A later press that can't start on its frame. Pressed as soon as it can,
  up to seconds later, it would move the look past the buff's own end.
- The operator's own next battle skills and combos. Of a
  combo and a battle skill right after it, either would have ended the
  buff, so with one of them left in neither would be named.

The old engine's check did neither and is gone since round 105: of the
lists of the example teams and their variants with the guards taken
out, 52 fights, it named 114 cuts, the core's names 134. With their
guards, over 208 fights at the usual delay, only
examples/variants/typhoeus-arcane-int had any, on both: in 10 of its 16
fights Arcane's battle skill or combo cut her `int_amp_ult2`. Its list of
round 106 waits with the combo for that Amp's end
(tests/policy-checks.test.ts holds the variants' lists to the check).

Since round 71 (the si-mimino-rossi-endmin-team report point 1: a
guided search confirmed a list whose Rossi combo cut his own Crit DMG
buff, which the test refused only after every number had been measured
on it) the tools apply the same check. A cut records its rule, the
ultimate's frame and when the buff would have ended (`ends`);
`checkProblems` puts a set of runs' failures in words, by press and rule
("Akekuri's combo (rule 10) cut squad_atk, zone_hold, states of
Akekuri's own ultimate (4 runs)"); `guardEdits` has such a rule read only
while the state isn't on, where the game shows it, else wait `since` that
operator's ultimate for as long as the cut buffs would have lasted, or two
seconds more. `efsim rules` prints the verdict on its
first `REPORT_CHECKED` (10) seeds' runs (an "Example checks" line,
RulesRecord `checks`; they can take several times the run), and with
several lists a `checks` column from each list's first
`TABLE_CHECK_SEEDS` (3) seeds of each start. The guided search keeps a
candidate only when its screening runs fail the checks no more often
than the current list's; one that fails more is tried with each guard
(played on the confirm seeds and judged as an edit), and the report
names it under "Refused". An input list that fails them itself (a list
by rule of thumb for a new team) gets its guards before the first round
(round 84, the round-80-slot-swap report point 4; guided.ts
`repairInput`): one at a time, the guard that leaves the fewest cuts,
kept whatever it costs, the cost said (round 80's Akekuri list without
her guard, 4 seeds: 3 of 4 runs failing → 0 with her combo only 13 s
after her ultimate, +1.41% ± 1.30); the report says so, and names what
the final list still fails. `--out` is written only when the list it
writes fails `exampleChecks` and the verify runs no more often than the
input list (else `<out>.unconfirmed`, as a lost confirmation).

Until round 72 the test played 120 s, shorter than a rules run: on 300 s
runs the Estella example's Akekuri combo (rule 10) cut her own
`squad_atk` and `zone_hold` in 7 runs of 16 (seeds 1–8, both starts).
Round 72 (the round-71-rules-searches report point 1) plays the checks
at the lists' 300 s and gives the rule round 71's 15 s guard: none of
the 16 fail, +0.22% ± 0.48 on the objective (32 seeds from 1001, within
the noise; docs/teams/estella-si-akekuri-arcane.md). The policy-checks
test file takes about 33 s so.

**Learnability** (`learnability`): opener presses, rules, the rules'
presses and their **cue cost** (`ruleCost`): each cue part costs by its
rank (1, 2, 3, then 5, 6, 7 for ranks 4–6, and 20 for a timer), a
combination the sum of its parts, and each rule set's condition once
(when a rule uses the set);
`complexity` = opener presses + rule presses + cue costs, the
one number the search trades DPS against. The report gives each rule's
cost and the hardest rank used.

What a button shows is counted with its rule (round 123, 2026-12-24;
every complexity written down before is by the older count):

- The sign its first press comes ready by costs once, whether the rule
  says it or not: an ultimate's icon 5, a combo's 1, the SP bar 2 for a
  battle skill (whatever SP the rule asks for: the bar is read once).
  "When the enemy is Staggered: Si's ultimate" is played like "when Si's
  ultimate is ready and the enemy is Staggered", so leaving it out makes
  no list plainer: in the 22 lists of examples/, each of the 41 such
  conditions on an ultimate and the 6 "SP at least 100" beside another
  condition could go without a press changing (6 seeds, tight and
  casual). A combo's own icon left out moves some presses (Akekuri's
  combo kept out of her ultimate), but asks for no less watching.
- A press only for one of its button's skills (`shows`) costs 3, as the
  same state written as a cue does (Si's button showing Initial Stroke is
  how Artful Intent is seen).
- Two ultimates' rules made one ("both ready: Rossi's, then Gilberta's")
  save nothing: two icons to watch and two presses either way. A search
  takes it for its damage.

**Common random numbers** (2026-11-16): a delay's uniform draw is a
function of (seed, the frame its press begins to be called for) only
(`policyDelay`; "Noticing" below), not of the rule's index or the order
other presses drew in, so editing a rule re-deals none.
So two runs of a list with a little different gear, or two lists that
differ in one rule, see the same delays wherever their calls line up, and a
difference measured on common seeds is mostly the change's. Measured on
the owner's team (300 s, 10 seeds; sample sd of the per-seed
difference): Estella's gear swapped for the logs' loadout, 64 with common
seeds against 4,006 with independent ones (the old shared stream already
gave 76 here: the gear didn't change the order of draws); two rules
swapped (Akekuri's combo rule above Si's), 1,097 against 3,174 (the old
stream: 3,836, its draw order changed). Every list in the guided search is
scored on the same seeds 1…k. Antithetic delays (seeds 2k and 2k + 1
drawing u and 1 − u) were tried on 2026-11-16 too: on the owner's
team (its list against the same with its first two rules swapped, seeds
2000–2127) the paired difference's standard error was 0.17% antithetic
against 0.14% plain at 128 seeds (0.29% against 0.17% at 64), and no
better on Ink Melt: dropped (a chaotic response isn't monotone in the
draws, so u and 1 − u don't cancel). Stratified draws (a Latin hypercube per
(rule, onset) over the seeds) were tried and dropped: over 20 replicates
of 5 seeds the sd of the mean was 1,029 plain against 997 stratified for
one list, 1,238 against 828 for another, and 467 against 597 for their
difference: no clear gain (a chaotic response isn't additive in the
draws).

**Crits as a distribution** (2026-11-16): crits don't change the
timeline (but crit-triggered effects, below), so each run's
DPS is a distribution over its hits' crits, from each hit's chance
(`PolicyRun.moments`, moments.ts as for `efsim simulate`); the
runs (seeds) combine by the law of total variance (`policyDistribution`):
mean of means, variance E[σ²] + Var[μ], and the 5th / 95th percentiles of
the mixture of each run's normal approximation. The report splits the sd
into the reaction delays' (sd of the runs' means) and the crits' (√ of
their mean variance). With a crit-triggered effect in the team
(`critTriggers`) the battle plays crit mode `distribution` (the crits it
reads rolled, seeded with the delay's seed) and says so. This replaces
the rolled-crit runs. On the three teams the crits' sd is 350–380 DPS,
the delays' 550–2,900: the delays dominate.

**The report**: the DPS of a whole long fight (300 s
default, `--duration`), its mean with its standard error over 48
reaction-delay seeds (`REPORT_SEEDS`), and
the distribution over delays and crits; beside it the same from the other
start, where the scenario has a companion, and the mean of both, which is
what the team pages quote (everything else is from the given start); the damage, damage per minute, the first 60 s
(comparable with a 60 s timeline under the same start); **robustness**:
the DPS as a bot (delay 0), at the default delay and at twice it;
which rules fired how often; presses given up; shares; and the
scenario's own rotation simulated as the reference.

*The whole fight counts* (since round 123, in every command, search, table and
probe). Until then the DPS was "sustained": counted from the
opener's end. From empty bars an opener with an ultimate waits its 6 s with
basic attacks and is given up, and those weak seconds were in no number: a
list that did nothing better read up to 2% better from empty bars, 1% over both
starts, and searches took such openers for it. Only lists that wait for an
opener from empty bars read less now, by about 1% (Ink Melt 1.7%); every
other is the same. A table here or on a team page that says "sustained DPS" was
measured before.

**What can't be played** (cli ruleruns.ts): the report, `--compare`,
`--assumptions`, `--contribution`, the table of several lists and the
searches (the guided one, `gear --rules`, `gear-loop`, `diagnose`) play on
[the lean core](lean-core.md), [on all the machine's threads](#on-all-the-machines-threads-round-170)
and without a lock. Everything a command will play is compiled before its first fight.
What the core can't play ([the table](lean-core.md), "What is refused") is
refused in one line that names it and says what to do instead:

    efsim: a rule list can't be played with the stage's buff on the team (Bonekrusher Ballista, eny_0048_hvybow_tower025): fight another enemy

An edit or a loadout of a search is left out, and the report says which and
why ("Not tried, …"): so far only a dive, which matters to Tangtang alone.
Until round 116 a report fell back on the old engine and said so. Attacks
at given times (`--attack-every`) and dodging them (`--dodge`) are options
of a rotation (`simulate`, `search`); an enemy with a table of attacks makes
them by itself in a list's fight. The reference line is the core's too: the
old engine only says on which frame each press of the rotation starts.

Only `diagnose` has the core write down what a fight looked like (what
was on, lit and called for, and what raised each hit): that takes 52 ms a
fight instead of 11. Nothing that only wants a DPS does: the searches' candidates,
`gear --rules`, `gear-loop`, the marginal values.

**The random rule search** (`rules --search`) is gone since round 103: the
guided search (below) finds what it couldn't. Its last four random edits a
round went in round 123 ("What a point is worth", below).

**Noise.** The fight is chaotic for the driver too: a different
reaction-delay draw moves where Stagger windows, combo triggers and
ultimates fall, and a list's DPS has a standard deviation of
1–5% over seeds (the owner's team 1,402 of 57,096 at 10 seeds). That is
as much as most single edits gain, so at 2–3 seeds the search often
kept a lucky list (before common random numbers: on the owner's team
every "gain" it found vanished at 10 seeds; with them a difference's
noise is a third, but a list's own level still moves). Judge a list at
10 seeds (`--seeds 10`) before taking it; the
bot (delay 0, one run) is one sample of the same noise, sometimes below
the 0.3 s player. Gains that held: Ink Melt +28%, Typhoeus's team +16%.

**How many seeds** (measured 2026-11-16, seeds 2000–2127, 300 s, 0.3 s,
full energy): the standard error of a paired relative difference between
two lists on common seeds, and in brackets the smallest gain it can show
(twice that). A list's own DPS has an sd of 2.5–4.6% a seed
(the owner's 2.9%, Ink Melt 4.4%, Typhoeus's 2.8%), so unpaired
comparisons are hopeless; paired ones depend on how far the edit moves the
timeline:

| Edit (its gain at 128 seeds) | 10 seeds | 32 | 64 | 128 |
|---|---|---|---|---|
| Typhoeus's list without its last rule (+0.98%), a typical small edit | 1.20% (2.4%) | 0.77% (1.5%) | 0.52% (1.0%) | 0.36% (0.7%) |
| The owner's list, first two rules swapped (−0.06%) | 0.34% (0.7%) | 0.32% (0.6%) | 0.17% (0.3%) | 0.14% (0.3%) |
| The owner's list without its last rule (−19.0%) | 0.80% | 0.46% | 0.38% | 0.26% |
| Ink Melt's list without its last rule (−46.2%) | 1.05% | 0.72% | 0.58% | 0.39% |

Swapping the first two rules changes nothing on Ink Melt's and Typhoeus's
lists (their first rules rarely compete; standard error ≈ 0). The
differences are heavy-tailed (the owner's swap: the same standard error
at 10 and 32 seeds), so the first rows are the guide: a gain under 1.5%
needs 64 seeds or more, under 1% 128, and 10 seeds tell only gains over
2.5%. The guided search's 32 confirm seeds match this (0.5–1.2% there).

A comparison of two lists is `efsim rules <scenario> <a.rules.json>
--compare <b.rules.json>`: the paired gain ± standard error on seeds 1–k
and on fresh seeds 1001… (`--fresh`, default 32), where a list found or
judged on seeds 1–k isn't biased up. A gain written in the docs should
come from fresh seeds.

Several lists are `efsim rules <scenario> <a> <b>…` (rules.ts
`rulesTable`, round 60): 32 common seeds from 1001 on both starts, one
batch, each list paired against the first. Round 62 (the round-61-teams
report point 1: a reading's cost to a list and gear loadouts on one list
took a scratch harness over `runRulesJobs` each round) made it a case
grid: `--variant <id>=<r>[,…]` (repeatable) plays every list under each
variant's readings too, `--scenario-variant <file>` (repeatable) on that
scenario too (a gear loadout `efsim gear --out` wrote; its second start
its own `-zero` companion, else it with the second start's start energy,
`variantSecondStart`), each case paired against the first (the first
list, plain, on the given scenario) on the same seeds and starts
(`caseGrid`); one list with a `--variant` is the list against itself.
Lists on different teams ("who in this slot?", "which team?") are cases
of their own since round 84 (the round-80-slot-swap report point 1: a
probe had copied the command's run setup): `efsim rules
<scenario.json>:<rules.json> <scenario.json>:<rules.json>…`
(`teamCases`), each on its own scenario and that from zero energy (its
`-zero` companion, else it without its `startEnergy`), its list resolved
for its own team, paired seed by seed against the first case; `--player`
plays them, like the plain report and `--guided`, under a profile ("The
player model").
Since round 71 (the si-mimino-rossi-endmin-team report point 5: "which
operator to control" and "her basic attack at 9–12" took eight scenario
files, each with its `-zero` companion, written with jq) two kinds of
scenario variant come without a file, derived from both starts:
`--controlled-variant <op>` (`controlledVariant`: that operator
controlled) and `--build-variant <op>.<path>=<value>` (`buildVariant`:
one field of an operator's build set, `Mimino.skillLevels.basic=12`,
`Rossi.weapon.skillLevels.2=5`; the build checked against
schemas/build.schema.json, so a misspelt field is refused), each
repeatable and paired as a `--scenario-variant`; `--slot1-variant <op>`
(`slot1Variant`, round 160) puts an operator in slot 1, and with
`--controlled-variant` every pair of the two is played. A list's filler (its
basic attacks, or dives) is always the controlled operator's, so a
controlled variant also changes who fills: its `note` says so under the
table and before a `--guided` search (`variantNotes`; round 72, the
round-71-rules-searches report point 4: Ink Melt with Si controlled
played 12,024 DPS against 74,497, Laevatain no longer basic-attacking).
`--json` writes a header record and a `TableCaseRecord` per case (each
start's per-seed DPS, the objective's, the paired change), so
a later step pairs them again without replaying; with one list and no
variant, `--json` is the plain report's `RulesRecord`, which
scripts/team-ab.ts reads. Since round
71 (the si-mimino-rossi-endmin-team report point 4: "how much is
Mimino's basic attack?" took a scratch replay, which played expected
crits and gave 14.5M where `efsim rules` said 20.3M) the record also
has each seed's whole-fight damage (`totals`) and the damage per
operator and skill kind (`byKind`, `kindRows`: mean over the seeds ±
its standard error and share; a hit's kind is its cast's, and for a hit
no cast made what made it, round 75: below; engine `PolicyRun.byKind`),
which `--by-kind` prints as a table. A script that plays a list itself starts from engine
`rulesScenario(data, scenario, seconds)`: `rulesFight` with `efsim
rules`' crit mode (`distributionCritMode`: the crits a trigger reads
rolled where the team has a crit trigger, Rossi's), never `rulesFight`
alone, whose scenario keeps the file's expected crits and mutes those
triggers.

**Results** (sustained DPS over 300 s, 0.3 s delay, 32 fresh seeds
1001–1032, common random numbers, the fixed driver (one start check and
event stepping, 2026-11-16); the 10-seed numbers before the fixes are
superseded; each team page's "Rules" has the list in plain words):

| Team | Full energy (sd) | From zero (sd) | First 60 s against the 60 s timeline (full / zero) | 300 s total against a fixed 300 s search (beam 6) | Complexity |
|---|---|---|---|---|---|
| The owner's (hand-written; Artful Intent runs its 20 s, 2026-11-16) | 56,493 (1,913) | 56,055 (1,309) | −10.5% / −6.8% | +21.1% | 44 |
| Ink Melt (searched, then the Twilight hold) | 69,668 (2,657) | 61,716 (2,408) | −27.0% / −46.0% | +27.4% | 46 |
| Typhoeus, Arcane, Liino, Perlica (searched; Perlica's gear of 2026-11-16) | 54,607 (1,566) | 51,076 (1,602) | −26.8% / −43.1% | −3.2% | 50 |

The 60 s timeline is the upper reference for a 60 s window, not
sustained DPS; the fixed 300 s search (the scenario at 300 s, full
energy, beam 6, no macros: 34 min for the owner's team) is the sustained
one. The opener-and-loop searches (`--loop --sync`) take hours per team
(44 min to 5 h in their measurements) and weren't run again; their old
loops for the owner's team (INT build, other team order) aren't
comparable.

### The contribution report (round 75)

The owner (2026-12-20), reading `--by-kind` for the Si team (Rossi 53%
of the damage): "The key question I'm asking when looking at these
stats is 'how much is this operator contributing to the total
damage?'. Their own personal damage is part of it, but we also need to
attribute the buffs and debuffs they apply properly so they get credit
for the damage." `efsim rules <scenario> <rules.json> --contribution`
(with `--json`, RulesRecord.contribution: cli rules.ts
`contributionRecord`) prints, over the seeds (mean ± standard
error), per operator its own landings' damage against what it is
credited with (and how much of that is on its own landings and on
teammates'), then per operator and source the credits, each with the
hitters whose landings it is part of. It is worked out by packages/lean
contribution.ts `contributionOf` from what the lean core records of a
fight on request: every landing with what raised it, what the enemy
suffered and by whom, each gain of SP, and the Links each cast took. The fight is the plain one
(tests/lean-contribution.test.ts). The credits sum to the fight's damage,
each hitter's to its own landings'. A team or list the core can't play
gets the rest of the report, and a line naming what the core lacks.

**The rules of credit.**

1. *What made a landing* (engine sources.ts `skillSource`, which `byKind`
   files under too: until round 75 every hit no cast made was one
   `triggered` row, the owner's first point: "Triggered hits are all
   related to a skill of some sort"). A cast's landing: its skill kind.
   A kit trigger's landing, by its skillId (events.ts triggerSkillId):
   the kind of the operator's own skill where the trigger names one (an
   entity's or a follow-up's hits are its skill's), `talent:<id>` for
   the kit's other triggers (talents, potentials), `weapon:<id>` or
   `gear:<set id>` for what the operator wears. A status's damage:
   `status:<burst | combustion | electrification | solidification |
   corrosion | lift | knockdown | crush | breach | shatter>`.
2. *The base*: the landing without what anyone's buffs, the enemy's
   statuses and the Stagger raised it by: the hitter's panel (what it
   has against a Staggered enemy included), its hit's own skill bonuses,
   a finisher's multiplier, the enemy's defence and resistance.
   A hit's base is its hitter's. A status's base goes to whoever made
   the status, one share per stack (contribution.ts `Makers`): an Arts
   Burst to the stacks it bursts on and the hit that set it off;
   a reaction to the consumed infliction's stacks and the forming hit,
   and so its Combustion ticks; Crush and Breach to the Vulnerable
   stacks they consume and their hit; a Shatter to the Solidification's makers and its hit; Lift and
   Knock Down to their hit. Why stacks: the game computes a status's
   damage with the triggering operator's stats (its Arts Intensity,
   combat-mechanics §3.7), but whether it happens at all, and its level,
   come from the stacks; one share each makes a burst of two operators'
   stacks half each, and credits a reaction's level to who stacked it.
3. *What raised it on top.* What a kit's buff or debuff raises is its
   owner's (a weapon's or gear set's buff is its wearer's); Stagger's multiplier the operators who dealt the Stagger
   since the last break, by the Stagger each dealt (after the scalars, at
   most what was left of the bar); a status's effect (Corrosion's
   resistance shred, Electrification's and Breach's DMG Taken) its
   makers as in 2. A reaction's own damage is still raised by the one of
   its kind that ran before it, and so is a hit that lands before it on
   the same frame: their part is that one's makers' (until round 107 the
   new one's, at most 0.07% of a fight's damage). The damage above the base, D − B, is split by each
   zone's log share (ln of the zone with the credited modifiers over the
   zone without them: the logarithmic mean Divisia split, exact and
   independent of order), each part's credit its log × the logarithmic
   mean of D and B. Within a zone: an additive zone (DMG bonus, Amp,
   Susceptibility, DMG Taken, resistance points, Arts Intensity through
   the reaction's scale part) by the modifiers' values; the
   multiplicative zone by ln(1 + v) each; the crit zone 1 + rate × crit
   DMG by a two-way Shapley split between the rate and the damage
   modifiers, then by value, and nothing on damage that can't crit; ATK by the ATK each modifier adds alone (an
   ATK% by its share of the base ATK, an attribute by its points'
   attribute bonus). One credited modifier on a hit gets exactly what the
   hit would lose without it, and its credit scales with its value
   (tests/lean-contribution.test.ts). The hitter's own buffs are its own
   sources, so an operator's "battle" row is its battle skill's base and
   each of its buffs a row of its own.

   *A Link's bonus* belongs to whoever gave the Link, whoever's cast
   took it, under the name of the buff that is the Link (Akekuri's
   Staying in the Zone); an operator's own Link is their own credit. The owner
   (2026-12-24): "yeah, all links should be credited to the operator
   that provided it." Until round 122 it was a part of the taker's base.
   Several Links in one cast share their bonus equally, each the same
   part of its log. By order the first adds 30% to a battle skill and
   the later ones 15% each, but every Link would have added as much in
   the first one's place: the mean over all orders is the same for each.
   No more than four count (combat-mechanics §7.6), while the cast takes
   all there are; of five each gets a fifth of what four give, since
   none of them is the one too many. A hit that lands only in a cast
   that took a Link (the third of Lifeng's ultimate) stays Lifeng's but
   for that bonus: it is a hit of the taker's own skill, and what lets a
   hit land is credited nowhere else either.
4. *A rolled crit* (the crits a crit trigger reads, under `efsim rules`'
   crit mode) is split in the proportions of its expected value.
5. *Fixed DMG* (a recording buff's burst: Si's Artful Intent) has no
   zones: its whole value is its base, the recorder's, though what it
   recorded is the team's damage. Settled (the owner, 2026-12-23): "Si's
   Artful intent makes most sense to attribute to Si and only Si because
   that damage only exists when she uses her battle skill. It's
   essentially a multiplier on every else's damage."

**One step only.** What someone gave that paid for a teammate's damage,
SP or ultimate energy, is passed on once, from the per-landing split
alone (the SP share and the energy share, below, side by side): neither
reads what the other moved, and nothing passed on is passed on again. So
what an ultimate's buffs are worth on teammates' hits stays with its
operator, whoever gave the energy, as with the SP of a battle skill's
debuff. The owner (2026-12-23): "Got to keep things somewhat sensible
and too much recursion in contribution would make it unwieldy." The two
shares never meet on a landing: no ultimate costs SP
(tests/lean-contribution.test.ts).

**Not credited**: a combo window another's hit opens, control. Round 75
proposed a counterfactual for SP and energy (per operator, the team's
run on the same seeds with its grants to the others removed); the
owner dropped it as too heavy (2026-12-20) for the SP share's cheaper
estimate. The team pages quote the report: [the Si team's](../teams/si-mimino-rossi-akekuri.md#who-contributes-what),
[the Typhoeus, Arcane, Liino, Kay team's](../teams/typhoeus-arcane-liino-kay.md#who-contributes-what).

### The SP share (round 76)

The owner (2026-12-20): "I think we can estimate it more cheaply by
calculating the percentage of the total SP regeneration the operator's
skills are responsible for. The passive is the same for everyone, so
that could be included. The thorny question is how to credit the basic
attack SP, as players will usually choose the controlled operator based
on playstyle preferences rather than tactically. So, I'm inclined to
have the effect size shown in the report, but the SP from controlled
operator attacks credited equally to the whole team. Only the skill SP
should count as increasing the contribution percentage when there's no
differences in the base rate between operators." And of Mimino's MOVE 1
(100 SP, 50 back at once): "it's really a discount on her own skill
rather than producing SP for the team".

**The income** (packages/lean contribution.ts `spIncome`, from the
core's record of each gain, before the cap): every gain is one of

1. *the common pool*: the passive regeneration (8 SP a second, paused
   after a spend, none at the cap: the SP balance's rest, SP at the end
   − at the start + the casts' costs − the grants + the grants lost at
   the cap); the attack inputs' SP (a basic-kind skill's hits: basic
   attacks, Final Strikes, finishers), which is the controlled
   operator's (a teammate's own attacks give none: the Si team's runs,
   round 76);
2. *a refund*, netted against its cast's cost, in neither the income nor
   anyone's share: a kit trigger on the `cast` event, `by: self`, every
   skill it listens to costing SP (contribution.ts `isRefundTrigger`: Mimino's
   MOVE 1, the Endministrator's potential 1, Liino's potential 1,
   Aurora's, Purrchena's, Last Rite's, Tangtang's whirlpools, a gear
   set's SP on its wearer's battle skill), or the own hit SP (`atb`) of
   an SP-costing skill of the obtainer's (Typhoeus's battle skill);
3. *an operator's skill SP*: every other grant of a kit skill's hit or a
   kit trigger, credited to the trigger's owner (who holds it, also when
   the controlled operator obtains it: Kay's touch salvage) by its
   source key (the skill kind, `talent:`, `weapon:`, `gear:`): a combo's
   SP, an ultimate's, a talent's on an event (Pogranichnik's on a Breach
   her battle skill makes: it rewards the Breach), a trigger on anyone's
   casts (Liino's Starry Boost, her combo's, on her own battle skill
   too).

The income I is the pool plus the skill SP; K_o is operator o's skill
SP.

**The SP-funded damage** (contribution.ts `spCost`): the landings of
casts whose skill costs SP (the battle skills), and a trigger's landings
that name such a skill (its entities and follow-ups); not the statuses
they set off (their own sources, rule 2), nor what the SP buys later
(the ultimate energy a natural SP spend gives, Link). Nor what a skill
recorded of other landings and replays (rule 5), though its other hits
are: the recorded landings that SP paid for have been through the share
already, and it would count the same SP twice. The owner (2026-12-23):
"I don't think Akekuri should get SP share contribution from artful
intent's burst, only from the base damage the skill does when it hits
originally. The burst is Si amplifying everyone else's damage, so it's
contribution belongs to Si alone. Akekuri already gets her SP share from
the direct damage of the same skills that the burst amplifies." And of
any other skill that records and replays: "should get the same
treatment"; Si's is the only one so far.

**The credit** (contribution.ts `PaidFor`; ContributionReport.
spCredits, signed, summing to 0): with F the SP-funded damage, operator
o gets F × K_o / I (`sp:<source>`, by the hitters of the funded
landings), and every credit on a funded landing gives up the share
ΣK / I of itself (`sp-funded`: the hitter's base, a teammate's buff on
the battle skill, a debuff, alike). The pool's share (1 − ΣK / I) stays
where the per-landing split put it: the controlled operator's attacks
and the passive are everyone's, so they move nobody's percentage. The
credits after it still sum to the team's total.

*Worked example* (the Typhoeus, Arcane, Liino, Kay team, 32 seeds from
1001): I = 14.71 SP/s, the pool's regeneration 7.32 and Typhoeus's
attacks 4.33, then Kay's combo 2.05 and ultimate 0.40 and Liino's combo
0.62; Typhoeus's battle skill's own 1.03 back is a refund, outside I.
ΣK / I = 3.07 / 14.71 = 20.9%: Kay 16.7%, Liino 4.2%. The SP-funded
landings deal F = 4.6% of the team's damage, which the split credits to
Kay (1.82 points), Liino (1.39), Arcane (0.91) and Typhoeus (0.48).
Each of those credits passes on 20.9% of itself (Kay −0.38, Liino
−0.29, Arcane −0.19, Typhoeus −0.10: 0.96 points, 20.9% of F); Kay gets
16.7% × 4.6 = 0.76 points and Liino 4.2% × 4.6 = 0.19. Net: Kay +0.38,
Liino −0.10, Arcane −0.19, Typhoeus −0.10, summing to 0. On the Si team
no skill gives SP (Mimino's MOVE 1 50 is a refund), so nothing moves.

**What the report prints** (`rules --contribution`; RulesRecord.
contribution.sp, cli rules.ts `SpRecord`): per operator its split share,
its SP share in percentage points and the credit after it; the income a
second (regeneration, each operator's attacks, each skill-SP
source with its share of the income), the refunds and what was spent net
of them, the grants lost at the cap, the SP-funded share of the damage;
and **the controlled-operator effect** (packages/lean rulefight.ts
`controlledAttackSp`): each operator controlled with nothing but basic
attacks for the fight (seed 1, a few seconds), its attacks' SP a
second, the difference from the current controlled operator's and that
difference as a share of the income. It is shown, not credited: the
choice of whom to control is the player's (the owner). The Si team (300
s): the Endministrator 7.80, Rossi 7.35, Si 7.07 (controlled), Mimino
5.87 SP/s (−1.20, −9% of the income).

### The energy share (round 107)

The owner (2026-12-23): "A lot of ultimate energy comes battle skills
and most operators' battle skills are quite interchangeable for the
purpose of generating it and player essentially chooses who gets to
contribute it, so I feel like UE from battle skills doesn't make sense
to count for the contributing operator, at least when any operator
would've contributed the same. For combo skills or ultimates (if they
provide any) and passive buffs it probably makes sense since operators
are not interchangeable in that sense."

**The energy** an operator's ultimates were paid with (contribution.ts
`energyIncome`, over the whole fight, without what a full gauge didn't
take) is

1. what was there at the start: nobody's;
2. what the team's casts gave for the natural SP they spent, 0.065 for
   each SP to everyone, whoever casts: the receiver's own. No battle
   skill gives more. One that did would be credited for the excess
   alone; nothing is built for it, and a test fails when one comes;
3. what the operator's own hits, talents and the like gave: their own;
4. of 2 and 3, *what a teammate's buff on their Ultimate Gain Efficiency
   added*: its points over the whole efficiency, of every gain that has
   the efficiency in it (Arcane's Cluster Strike gives some without).

Only 4 is a teammate's today. Kits' hits and talents give their own
operator energy, never another. And only one buff does it: Gilberta's
Messenger's Song, 7 points for Guards, Supporters and Casters. It is on
from the fight's start to its end, so that every gain has it; a buff that
came and went would need the core to say which gains it was in, and a
test fails when a kit has one.

**The credit** (ContributionReport.energyCredits, signed, summing to 0)
goes as the SP share's: of an ultimate's own landings (rule 1's source
`ultimate`, not a replay of others: rule 5) every credit gives up the
teammates' part of its operator's energy (`energy-funded`), and the
teammate gets that part of the landings' damage (`energy:<buff>`).
Only landings of the skill kind `ultimate` count, so an ultimate without
any passes nothing on. Laevatain's, Yvonne's and Zhuang Fangyi's change
what their other skills do; Messenger's Song doesn't reach these three.
Xaihi's and Antal's only buff the team; it reaches them, but no share of
that buff's credit goes to Gilberta.

*Worked example*: Si, Gilberta, Rossi and Akekuri from empty gauges (the
casual list of round 118, seed 1001). Rossi's efficiency is 116.0% and 7
points of Gilberta's: 7 / 123.0 = 5.7% of her energy. Her ultimates'
landings deal 7.07 million of the team's 23.30, so Gilberta gets 0.40
million, 1.7 points. The landings' credits give it up as they stand:
Rossi herself 0.23, Gilberta 0.09, Si 0.05, Akekuri 0.03. With full
gauges at the start it is 5.1%, for the first ultimate was nobody's gift.

The report prints the energy share beside the SP share, and one line of
where the team's energy came from (cli rules.ts `EnergyRecord`).

### Many lists in one file (round 130)

Trying forms of a list by hand found what the searches didn't, two rounds
in a row (118, 126), and a page's "what each part is worth" is such a set
of forms. A `.forms` file (cli forms.ts) writes them one line a rule, most
of them another case with a rule changed, and
`efsim rules [<scenario>] --forms <file>[:<case>,<case>…]` plays them as
one paired table against the first:

```
// a comment
@scenario examples/ink-melt
# list
file: examples/ink-melt.rules.json
# no-ardelia-battle
= list
-2 Ardelia.b
# by-hand
opener: Ardelia.b Si.b
u:Si & u:Laevatain > Si.u Laevatain.u
sp>=200 & !stag > Laevatain.b
c:Si|c:Laevatain > Si.c
```

| Line | What it does |
|---|---|
| `# <name>` | starts a case |
| `file: <x.rules.json>` | its list from a file; `<ref>:<path>`: as it was at a commit |
| `= <case>` | the list of a case above, and only that; where that case has a `controlled:`, `slot1:`, `without:` or `build:`, this one says its own |
| `opener: <presses>` | the opener; without presses none |
| `<conditions> > <presses>` | one more rule at the end |
| `<n> <its presses>: <rule>` | rule n replaced: `7 Si.b: sp>=200 > Si.b` |
| `-<n> <its presses>` | rule n dropped: `-8 Akekuri.b` |
| `+<n> <its presses>: <rule>` | a rule put in before rule n |
| `mv <n> <m> <its presses>` | rule n moved to place m: `mv 4 1 Rossi.b` |
| `controlled: <operator>`, `slot1: <operator>`, `build: <operator>.<path>=<value>` | as `--controlled-variant`, `--slot1-variant` and `--build-variant` |
| `without: <operator>` | nobody in the operator's slot |
| `@scenario <path>` | the scenario of the cases below, without `.scenario.json` |
| `@seeds <n> from <first> [for <player>…]` | the seeds of the cases below on a team page ("The team pages' numbers"); the table takes the command's |

A line that means a rule by its number names its presses as well, and is
refused when another rule stands there: a searched list put into the file
would otherwise turn an ablation into another experiment under its old
name. The numbers are the list's as the lines above left it. A case that
plays what the case it copies plays is refused too, and so is one that
leaves that case's operator, empty slot or build behind without a word: the
two would be compared in different fights (round 154: a gain came out as a
loss).

A press is `Si.b`, `Si.c` or `Si.u`, with `Si.b[<name>]` where the button
has to show a certain skill. Conditions: `c:Si` the combo is lit, `u:Si`
the ultimate ready, `sp>=100`, `stg>=60` the Stagger bar, `stag` Staggered,
`vul>=1`, `s:corrosion` a status (`s:corrosion>=4` its level), `inf>=2` or
`inf:heat`, `en:Rossi>=50` the ultimate's gauge, `bf:Si.artful_intent` a
visible buff, `stk:Typhoeus.arrows<1` a visible stack; a bound is `>=` or
`<`. `!` is not, `&` and, `|` or, which binds tighter than `&`; brackets
group. `json:{…}` is any other condition as a rules file has it. With one
case, `--out <x.rules.json>` writes it as a rules file.

### Who fits this slot (round 125)

`efsim slot <scenario> <rules> --slot <operator>` (cli slot.ts): the
operator as they are, everyone else of the roster and nobody, each in that
slot, and who is ahead of the operator, who behind, and where that can't
be told. By hand it took most of a day five times.

**The roster** (examples/roster.json) names the owner's operators, each with
the scenario or build file that has their build, or the build itself where
no file has it, and a `note` for the reader ("a default"). `confirmed` says
which weapon and gear the owner named, when, and which doc has it. A weapon is one the owner has
(examples/owned-weapons.json), at its dupes, and nobody else's of the roster, so any two can stand in one team. Another
weapon or piece of gear goes in with `node scripts/roster.ts set <operator> weapon=<weapon> gear.<n>=<piece>`: here and in
every team scenario that has a copy, and it prints the words and pages the change leaves behind. The rest we
chose: the report says so of each build, and no page calls it the owner's. `notPlayed` (the day and
why) is for whom the owner has and doesn't play: a sweep leaves them out and says so, `--with` asks for one. A stand-in has
the operator's place in the team, start energy, combo priority and
control. In the controlled operator's slot each of the new team is tried
controlled, and the row says who it is.

**The searches.** All rows get the first two, the operator who is there too:

1. The lists there are (the given one, any `--lists`) are carried over to
   the row's team (`carried`): the old one's presses and conditions become
   the newcomer's; a state, a stack or a button's words that only the old one
   has are crossed out, and the press stays. The newcomer's ultimate and
   every combo of the team are added where no rule presses them, for a combo
   nobody presses blocks the newer ones. Each in four ways: the newcomer's
   battle skill as the list has it, never, at 200 SP, once in 20 s.
2. The best of them on 16 seeds is the start of a guided search. A search
   that is refused gives way to its input, with the guards the example checks
   ask of it (guided.ts `keptList`).
3. When every row has a list, all of them are carried to every row, and it
   goes once more; never from a list that deals, seed by seed, what one its
   first search began or ended with deals. What one row finds helps another: on
   Ink Melt this second search is what brought Da Pan from 54,900 to 61,100.
4. The operator as they are, and whoever is no more than 10% (`REACH`) behind
   them by now, get two more: one from the best of the team's *simple lists*
   ("Where a search begins", below), and one from the best list the row has,
   which *walks* ("The guided rule search"). The report says who didn't,
   and names those up to 20% behind: the same command with `--reach 20`
   goes on in the finished folder with those alone. Worth it at 0.3 s, seldom for the casual
   player: of ten rows searched so by hand in round 153 Si gained 4 to 9% and turned one of the
   Kay team's slots into "can't tell", the others at most 2%; of 42 in round 157 (6 min each)
   five gained 3 to 6 points, all at 0.3 s, two of them into "can't tell"; 13 casual ones at most 2.
5. A row plays the best of its lists that pass the example checks, on seeds
   from 3001. What its searches began with is among them (with the guards,
   where it cut an ultimate short), for a search can sell DPS for a plainer
   list. The table is played on 64 seeds from 9001, on which nothing was
   chosen, through the same `rulesTable` as `efsim rules` on several lists.
6. On the same seeds the operator as they are and everyone not behind play
   their list with each other of the team controlled, and a line says where
   that is better by more than the margin. The given list is asked so before
   the first search: with Si controlled, not Estella, it dealt 7.7% more, and
   six sweeps had stood on the weaker choice (round 154).

**What can be told.** The ± of the table is the seeds', and small; what the
searches happen to find weighs more. So a gap of at most 5% for the casual
player and 10% for any other (`marginFor`) is "can't tell": twice what the same
gap moves by when it is searched again ("How much of it is luck", below). How far
rows fell short in round 133 of the best list known for the same operator, those of
the team pages, which took hours by hand and which the command isn't given
(`node scripts/probes/planning/slot-shortfall.ts` asks these questions again; before:
the two searches a row had until then):

| Slot, player | Before | Now |
|---|---|---|
| Wulfgard's in Ink Melt, tight | Akekuri −4.6%, Liino −10.3%, Wulfgard +0.5% | Akekuri −1.5%, **Liino −6.1%**, Wulfgard +2.4% |
| the same, casual | Akekuri −0.3%, Liino −0.4%, Wulfgard 0.0% | the same |
| Kay's in the Typhoeus team, tight | Kay 0.0%, Perlica −1.1% | Kay +0.6%, Perlica −1.1% |
| the same, casual | Kay −2.8%, Perlica −2.8% | Kay −0.5%, Perlica −2.8% |
| Mimino's in the Si team, tight | Arcane +1.8%, Gilberta −2.1%, Mimino 0.0%, Perlica −1.7%, Pogranichnik −1.9% | Arcane +1.8%, Gilberta +4.4%, Mimino 0.0%, Perlica +0.3%, Pogranichnik +0.9% |
| the same, casual | Arcane −6.6%, Gilberta −11.9%, Mimino −3.5%, Perlica −4.8%, Pogranichnik −6.1% | Arcane −3.8%, **Gilberta −8.1%**, Mimino −0.9%, Perlica −2.6%, Pogranichnik −1.8% |

The 20 rows' mean shortfall (0 for one that is ahead) went from 3.0 to 1.5%, and
those over 5% from four to two. Which searches a row gets was settled on Ink
Melt, but for one thing: simple lists among the starts of the first two
searches, tried first, left Gilberta 15.5% short in the Si team (tight),
so they have a search of their own. The Typhoeus team's rows chose nothing.
Two rows were over 10% behind and got no more searches: Perlica in the Typhoeus
team, for either player. The walks were made twice, the first time with another
rule for the seeds ("The walk", below): the same rows then ended up to 5%
elsewhere, 0.4% higher on average, so much is luck.

A row that matters and that the margin leaves open is worth a search of
its own: `efsim rules <out>/<who>.scenario.json <lists…> --guided`. The searches
weigh a list's complexity as `--guided` does; the rows go by DPS, with the
complexity beside it. Arcane's search in the Si team gave up 5% of the DPS for
a list 48 points plainer, and her row plays what it began with.

**Its cost** is in its usage (`efsim slot`), and what a run's searches took, by
row, under its table. A sweep over the whole roster took 63 to 106 minutes in rounds 153 and 154 (the minutes it says are left
count the last two searches only for as many rows as are close so far): one a call and lane of
`with-lock --each`. The two more searches of a close row are most of it, and
worth it: on Ink Melt (tight) Gilberta was 8.9% behind Wulfgard after two and is
1.5% ahead after four. It takes no lock. Each list found is written as it comes
to `--out`, and beside it (`.search.json`) what the search began with and its
seconds, so the same command again goes on from there without ranking a start
twice; a folder with another question's lists is refused. Lists found by other
code are gone on with too, played by today's, and the report says how many and
which code; to search again, delete the folder. A folder outlives the files it
was asked with: `efsim slot --go-on <folder>` asks its question again with
today's roster, and searches only for those who have another build there now.

**A stand-in who is dropped early** saves little and costs the good ones: in
the first pass Da Pan was 21st of 28 on Ink Melt, and is 12th at the end. So
nobody is; `--with` names the few one wants to know of.

### Where a search begins (round 133)

A guided search ends at the best list near its first one. In round 131 the best
of three starts was over 5% above the first in 22 of 84 team parts, and a walk
from it added over 3% in 28; each round had built both by hand. They are in one
place now, cli searchstarts.ts, which `efsim rules --guided`, `efsim slot` and
the probe team-parts.ts use:

- **The lists there are**, played on 16 seeds, the best first (`bestStarts`).
- **The simple lists of the team** (`plainLists`), 52, by the habits of the next
  section: ultimates and combos as they get ready, one battle skill at 100 SP, up to
  two others' before it, each again every 15 or 30 s; seconds to play.
- **Several of them** (`searchFromEach`): a quick search from each, the lists
  found paired on seeds from 3001, and the best one's search goes on, walking
  unless `--rounds` is given. It ends with the list a single search from that
  start would have.

`efsim rules <scenario> --guided` without a rules file begins with the three
best simple lists, twice, the second time told and searched from on other seeds
(why: the next section). A start is chosen by its DPS alone, on the scenario and its
zero-energy start: neither its complexity nor a `--scenario-variant` counts.

### What hand-built rotations share (round 164)

The owner's idea (2026-12-29): the rotations on datafield.cc are made by people who play the game, so what they
have in common should bring a list near theirs with little search. Its 251 simple entries are 41 different
rotations of 28 teams of four, about 65 s each (`scripts/probes/datafield/habits.ts`; the site and what it is good for:
[datafield-comparison.md](../datafield-comparison.md)):

- **One operator attacks**, in 35 of 41, and has most of the battle skills.
- **The others' battle skills are setups**: one or two in a rotation each, the first press of the fight among them.
- **A combo goes as soon as it lights**, whatever lit it.
- **SP is spent as it comes**, not saved for the Stagger. (Not a law: the best repeating rotation of Typhoeus, Perlica, Liino and
  Arcane with the site's builds saves both SP and arrows for it, and rules that say so deal 7 to 8% more in its fight than those that don't;
  with the owner's builds they deal less. [Explained](../explained-rotations.md#is-the-corrosion-worth-it), round 169.)
- **The ultimates go as one block at the Stagger**: 48% in the six steps before the Finisher, 36% after it; the
  supporters' first, the attacker's last and inside it.

As rules for a fight of 300 s, against the lists searches had found for 16 teams (casual player, 48 fresh seeds, both starts;
each set's best list as `bestStarts` tells it):

| Lists | How many | Of the searched list's DPS, mean | Worst team |
|---|---|---|---|
| The simple lists until round 164 | 55 | 83.3% | 62.4% |
| Up to two setups, again every 15 s | 28 | 88.2% | 72.4% |
| ... or every 30 s | 52 | 88.6% | 72.4% |
| ... or the ultimates as a block at the Stagger | 104 | 89.3% | 72.7% |

The 52 are what `plainLists` gives now. **A whole search ends where it did before**: from nothing for 12 teams (casual, one
round, 96 fresh seeds), the lists found from them deal 0.4 ± 1.0% more than those found from the old ones, at 52 points of
complexity against 49 and 7% more CPU; with the block 1.1 ± 0.8% more, at 56 points and 20% more CPU, which by the price of
complexity is no better. So what they give is a good list in seconds; a search still adds 4 to 27% to the Typhoeus, Ink
Melt, Mimino and Last Rite teams, 0 to 3% to the other four.

- **The setups are what matters**: none, one and two of them make 66, 85 and 88% (all ways to time the ultimates).
- **The block matters where the attacker's ultimate is most of it**: Last Rite's team 93.0 → 96.4%, the Electric one 74.9 → 81.1%, no
  other by over 0.4 points. A rotation of 65 s has one Stagger and full bars before it; a fight of 300 s has ultimates to spend between.
- **Dropped, worth nothing here**: the attacker's battle skill when their own gauge is full (0.0 to 0.6 points), the supporters'
  ultimates at once with the attacker's inside the Stagger or up to 12 s after a supporter's.
- **What the habits leave to the search** are the Typhoeus teams (72 to 90%) and Liino's Ink Melt (81%).

### On all the machine's threads (round 170)

A search plays its candidates in batches: what it will ask next goes to threads that each
have a core of their own (packages/lean pool.ts), and it waits for the answers, then
reads them in the order it always did. So **a search finds the same list on any
number of threads**, and only the time differs (the same search to the last digit on 1, 2 and 4):

| | One thread | Two | Four |
|---|---|---|---|
| A short guided search, Typhoeus with Perlica | 58.4 s | 32.5 s | 18.8 s |
| ... Si and Mimino | 55.2 s | 32.9 s | 19.3 s |
| One pass of `gear --rules`, Ink Melt | 35.5 s | – | 17.7 s |

It takes as many as the machine has; `EFSIM_THREADS=<n>` says otherwise. A job in a lane that
shares the machine (`with-lock --kind single` or `short`) gets one, with `--workers <n>` n, and a test one. The batches are in `SearchRuns.each` and `CorePlayer.each`
(cli ruleruns.ts): a new loop over lists or teams hands them over at once,
because threads that get one list's few seeds at a time mostly wait. A whole `--guided` run without a
list (Si, Mimino, Rossi, Akekuri: seven searches, the comparison and the ladder) took 5.7 min for
13.5 min of CPU on four cores, ×2.4; its small steps don't fill the threads. Beside a premerge or another
long job, say how many: `with-lock --workers 2`, or `EFSIM_THREADS=2`.

**What else was tried for speed.** A changed list parts from the one it was made of after
about a tenth of the fight, and setting one up costs 0.3 ms against 8 to 16 ms of playing:
neither going on from a saved state nor working more out beforehand would
save much. Random changes to whole lists for two minutes end no better than the guided search does in the same time.

### Concentrating the damage in the Stagger (round 170)

The owner's idea (2027-01-01), after datafield.cc's rotations, which are built around one
strong window: first gather the damage in a short window, then place the window where the
enemy takes more. What came of each way to ask for it, on the five example teams of then
(tight; DPS over the whole 300 s, both starts):

- **Alignment is worth something in a finished rotation**: with a Stagger bar that fills 10% faster
  or slower, and nothing else changed, Si and Mimino's best list loses 9%. Searches that
  only look at the whole fight found that alignment themselves.
- **Everything held for the Stagger loses**: battle skills and ultimates kept for it cost more
  outside it than they bring inside, on average and by up to 17% (Si). Extra
  credit for damage dealt in it is no better (0 to −12%).
- **The ultimates alone held for it** (any set of them, until the bar is 40 to 100%
  full) bring 2 to 6% to the best simple list of four teams of five, and **nothing to any finished
  list**. A search begun from such a list starts 2.8% higher and ends 1.6% lower by what the list is worth
  (22 pairs, 8 of them better): round 164's answer again ("... or the ultimates as a block at the Stagger", above).
- **Gear and holding add up, and no more**: two lines of Ultimate Gain Efficiency for any set of
  operators, every set of ultimates held, apart and together: +11.8% and +6.2% apart are +17.0%
  together on Typhoeus with Perlica's simple list; of the finished ones none gains from holding with any of the lines. So
  `efsim gear-loop`, which takes gear and list in turn, misses no pair of this kind.

Why a fight of 300 s differs from the site's of 65: that one has one Stagger and full bars before
it, this one five or six Staggers (one every 42 to 56 s) and ultimates to spend between them. A single strong window is the
right goal for a short fight: the next section.

### A fight with one Stagger

`--to-stagger` (round 171; the owner's wish, 2027-01-01) ends a fight with the enemy's first Stagger. It goes with `efsim rules`
(one list, several, `--guided`), `diagnose`, `gear --rules` and `gear-loop`:

`efsim rules <scenario> --guided --to-stagger --also none --out <list>.rules.json`, then
`efsim gear-loop <scenario> <list>.rules.json --to-stagger --player tight --out … --gear-out …`

**Why the DPS up to there is the whole goal.** What a team deals before the Stagger counts little and the time until it counts
in full, so the DPS is highest when the bar fills just as the team's strongest moment is ready: neither sooner (the
ultimates aren't there) nor later (time lost). Nothing is said about what to hold, so a search stays free to find out. With Si, Gilberta, Rossi and Akekuri
it found by itself what datafield.cc's rotations are built around: Gilberta's ultimate 2 s before the Stagger, those of Si, Akekuri and Rossi (in
that order) in its first 2 to 6.5 s, then the battle skills of Si (three) and Rossi (two or three): 37% of the time and 87% of the damage.

What the fight is:

- Over with the last frame of the first Stagger; without one after `--duration` seconds (default 120), and the report says how many were.
- Begun with the usual SP, 20 less and 20 more in turn, seed after seed (ruleruns.ts `STAGGER_STARTS`). **A list judged on one start is
  tuned to that start's frames**: at the worst start from 178 to 222 SP such lists dealt 4 to 29% less than at the one they were made for. Searched on the three in turn they deal 7.8 ± 2.1% more
  on starts that no search played (178 to 222 SP), and the searches look at nine fights of their own for what else to do, not three.
- From empty ultimate bars with a `-zero` scenario. With full bars the ultimates are spent at once and nothing is left to line up, hence `--also none`.
- The report adds when the Stagger comes and ends, its share of the time and of the damage by operator, the same list's DPS in
  65 s and 300 s, and the DPS by the SP begun with.

**What it finds** (`scripts/probes/planning/short-fight.ts`: a quick search by each of three goals from the two best simple lists, two lucks,
`tight`, 0 energy; DPS up to the Stagger's end on 32 seeds no search played; best of the two lucks):

| team | by this goal | by DPS in 65 s | by DPS in 300 s | then gear and list together |
|---|---|---|---|---|
| Si, Gilberta, Rossi, Akekuri | 87,300 | 81,600 | 55,100 | +10.3% |
| Typhoeus, Arcane, Liino, Perlica | 76,100 | 69,200 | 63,300 | +13.4% |
| Si, Mimino, Rossi, Akekuri | 74,700 | 66,000 | 66,400 | +5.3% |
| Last Rite, Si, Arcane, Liino | 71,400 | 71,400 | 68,900 | +3.2% |
| Estella, Si, Akekuri, Rossi | 71,200 | 56,000 | 58,600 | +14.6% |
| Typhoeus, Arcane, Liino, Kay | 68,100 | 64,900 | 68,100 | +11.4% |
| Laevatain, Si, Arcane, Ardelia | 67,300 | 52,100 | 59,900 | +7.4% |

- Against a search by DPS in 65 s: +11.6 ± 2.5% (12 pairs of 14 better, none worse); judged by DPS in 65 s itself still +7.3 ± 1.9%.
- Against one by DPS in 300 s: +18.6 ± 5.2% (13 of 14), for a third of the CPU (32 s against 102).
- **In a 300 s fight such a list loses 13.2 ± 2.0%** (14 of 14) to one searched there. It is for this fight alone.
- One quick search is partly luck: Gilberta's team ended between 82,000 and 99,800. Ask with `--luck 0,1,2`.
- The last column is `gear-loop --to-stagger` from a list found so (one to four minutes a team on four threads), on 128 seeds of its own; the ends are in
  `scripts/probes/planning/found-round-171/`. The gear moves the moment of the Stagger as well as the damage in it, which the loop judges by the same DPS.
  What recurs: Bonekrusha Mask as Rossi's fourth piece (+4 to +5% in all three of her teams), a second Deep Rampart Comms and Rift Trekker HVY
  Gauntlets on Typhoeus (+2.5%). Weapons are left as they are.

**What it isn't for**: a team's order by this number alone. It rewards one burst, and the teams' order differs from that in 300 s. Nor for learning a list by
heart at `tight` if one plays slower: search with `--player casual`.

Tried and left out: the best simple lists also with their ultimates held until the bar is 50, 75 or 100% full, as more starts of a search
(−1.1 ± 0.8%, 16 pairs: the search finds the holding where it pays). Every list judged on three starts or on five, all of them on every seed instead of in turn, holds as well for as much CPU (three) or half as much again (five);
in turn, one rule serves the reports, the tables, the searches and the gear loop alike.

### Who is controlled, and who is in slot 1 (round 158)

A search takes both as given, and a finished list can't be asked about them: it was made for the operator it
was searched with. In round 156 three teams were searched for hours with the wrong operator controlled, and
round 154 had published one of them, 8 to 10% behind. So a new team starts with

`efsim rules <scenario> --guided --settle --player <player> --out <name>.rules.json`

(cli settle.ts), which has a quick search (one round, from the simple lists) for each operator controlled in the
given order of the team, then for each other in slot 1 with the best of those, or the best two where the second is
within the margin of the next section. The lists found are paired on seeds from 3001, `<name>.scenario.json` and its `-zero`
are written for the pair that deals most, and the whole search is for that one, from the list found for it and the
simple ones. With `--rounds 0` it stops there, that list written. Those within the margin
are named: a quick search can't tell them from it.

- **4 to 10 quick searches**, 2 to 4 minutes each for the casual player: an operator is asked for in slot 1 only
  where something of the fight changes with them there (Si's battle element and ultimate, Laevatain's kit). Which of
  two combos lit at once goes first changes too, by the team's order; that alone isn't searched for (`--priorities` plays it).
- **Half of them are for slot 1, and playing the list just found with each other there doesn't tell which to leave out**
  (round 160: the 45 such searches of six teams and both players against the first list's loss with the same operator in slot
  1, 48 seeds). A list exaggerates what another in slot 1 costs, by up to 12 points: beside Estella at 0.3 s it lost 15.1 to 16.4% with three
  whose own lists end 4.0 to 8.8% behind the best, within the margin; in Ink Melt it lost 13.7 to 29.8%, and theirs end 10.9 to
  20.7% behind. A bound that keeps the first three, from 17%, would have saved 6 of the 45, all in Ink Melt. So nobody is left out by it.
- **From the simple lists, one round**: on the Estella, Si, Last Rite and Arcane team they named, in 16 minutes, the pair that hours of
  searches ended with. Four rounds from a finished list, a minute each, showed less of the gap (4.6% against 7.4%).
- **Against all sixteen pairs** (Si, Mimino, Rossi and Akekuri, casual, 56 minutes): the best two of all are Akekuri and Si
  controlled, each with Akekuri in slot 1, and the ten searches of the shortcut have both. Only Mimino controlled is
  clearly behind there, 5 to 8% in any order; the other twelve pairs are within 5% of the best.
- **Within the margin it says nothing**: Akekuri controlled and in slot 1 was 3.7 and 2.4% ahead of the given order (Si both) after
  the quick searches (48 and 128 seeds); after a whole search for each the two are level (0.3% apart, 128 seeds from
  9001). Both are 2.5% behind the list that team's page has, which came from many searches: a team with such a list changes only
  where the pair found, with its whole search, beats that list by the margin.

### How much of it is luck (round 141)

A search plays fixed seeds, so it always ends the same way. `--luck <n>`
moves all the seeds it decides on, and the same question
searched with several lucks says how far its answer can be trusted. Spread: the
standard deviation of an end, in % of its DPS on 96 seeds nothing was chosen on:

| Searched | How often | Spread | Furthest apart |
|---|---|---|---|
| from a finished list, the pages' (2 casual, 2 at 0.3 s) | 4 × 3 | **0.6%** | 1.4% |
| from nothing, casual (Ink Melt, Si-Mimino) | 2 × 3 | **1.8%** | 4.5% |
| from nothing, at 0.3 s (those, Estella, Typhoeus-Kay) | 4 × 3 | **4.4%** | 12.8% |
| `efsim slot`, a row's gap to who is there, casual (Mimino's slot, 4 rows) | 2 | **2.7%** | 5.0% |
| the same at 0.3 s (Wulfgard's slot, 2 rows) | 3 | **5.4%** | 12.8% |

Each spread is itself known to a quarter or a third only. The slot's rows are
without "nobody", whose gap moves by 0.4%. What follows:

- **Two given lists** played on the same seeds: the gap is a fact, its ± the seeds'.
  "This list deals 1% more than that one" stands, so do a page's "-stronger" rows, a rule
  left out, another gear set under the same list.
- **Two teams, or two operators in a slot**, each with a list searched for it: the
  gap means something from **5% for the casual player** and **10% at fast reactions**, twice
  the spread of such a gap. Below that another search can turn it round. In
  Wulfgard's slot at 0.3 s Akekuri came out 18.9, 6.1 and 6.9% ahead of him, and
  Liino 9.5, 13.9 and 9.3%: ahead both, the better one a matter of luck.
- **A search from a finished list ends beside it**, whatever the luck. That says the list is
  the best near it, not that there is no better one elsewhere: the first of those Akekuri lists
  deals 11% more than the one that was on her page's row until round 151, which had its own searches
  (scripts/probes/planning/found-round-141/). Two such lists were found in round 144, 2.5 and 1%
  above where the search stopped, each by a change it can't make: a movement of two presses taken
  apart (Kay's ultimate a rule of its own in Liino's song, not right behind hers: 1.1% by itself, for
  8 points of complexity), and two changes that lose 0.5 and 4.9% alone and gain 0.7% together
  (Typhoeus's ultimate by the song, Liino's without waiting). Another order of the rules gave
  nothing (scripts/probes/planning/found-round-144/).
- **Looking for those two kinds of change doesn't pay** (tried in round 147, the
  [diff](../tried/2026-12-27-guided-two-steps.diff)): a last round that takes movements apart, pairs the
  changes of two ultimates and goes on from the best of them finds Perlica's (+0.7 to +0.8% with
  each of three lucks) and never Kay's. Over 40 searches from other teams' lists it gives +0.11 ± 0.07% for 24% more
  CPU: 37 end the same, three better by 0.5, 1.3 and 2.4%. The better of two lucks gives +0.4% for twice the
  CPU (24 of those searches), the same for its time, and needs no code: from Estella's finished fast list the three
  lucks ended 2.3, 2.3 and 4.3% up, from Gilberta's casual one 0, 1.5 and 2.8%. **So a finished list is searched
  again with several lucks**: `efsim rules <scenario> <list> --guided --luck 0,1,2 --out <file>`, a whole search
  each, the best one's list written where it beats the given one.
- **Another operator's list, played by this team, can start a search where luck doesn't**: Ink Melt's
  own list was searched six times from itself and from the finds before (0 to 1.0% at 0.3 s). Akekuri's fast list, which
  `efsim slot` had handed on to Wulfgard, began 8% above it for 20 points of complexity more, and
  searches from its plainer forms ended 5% above it for none (round 151).

**Another luck or more starts?** From nothing at about the same time (`node
scripts/probes/planning/restarts.ts`, those six questions, three lucks each; short of the
best any search found, a walk from the best at the end): three simple lists
once, the rule until then, 2.6% (426 s); six of them once, 2.7% (553 s); three of them
twice, with other luck, **1.2%** (616 s). The gain is where the luck is: +4.3% on
Si-Mimino, +3.5% on Estella and +1.3% on Typhoeus-Kay at 0.3 s, −0.8% on Ink Melt, about
half a percent for the casual player. So a search from nothing goes twice. `efsim slot`'s don't: its
rows begin with lists found for others, and twice would double its hour.

Asked again: `node scripts/probes/planning/guided-ab.ts --luck 0,1,2` and `--spread`
for a list, `slot-shortfall.ts --ask <question> --luck <n>` for a slot. The better
lists among such searches: `guided-ab.ts --found <rows>… --write <folder>` (round 152).

### Adding an example team (round 71)

An example team is three files in examples/: `<team>.scenario.json`,
its zero-energy companion `<team>-zero.scenario.json` (the same but its
`startEnergy`) and `<team>.rules.json`; with all three it is one of
cli exampleteams.ts `exampleTeams`, which scripts/team-ab.ts's default teams,
the example checks
(ruleruns.ts `exampleChecks`, "Checks on a run") and the event stepping's reference
(tests/policy-stepping.test.ts) read, so no list needs an edit (round
71, the si-mimino-rossi-endmin-team report point 2: five hand-kept
lists, one found only by a premerge). What is left by hand:

1. A guided search writes the list (`efsim rules <scenario> <rules>
   --guided --out …`): it keeps only lists that pass the example checks
   (above) and are confirmed on seeds from 2001; `efsim rules` prints
   the checks' verdict for a hand-written one.
2. tests/team-order.test.ts names every example scenario whose kits
   read team slots (Si): a new one that does fails its first test until
   both its files join that list. tests/examples.test.ts snapshots
   every scenario (its failure names the command that writes that
   snapshot alone, seconds). Both carry a `// scans: examples/` header,
   so `npm run lint:changed` runs them for a new example file.
3. A team page in docs/teams/, its numbers by script (below), and its line
   in docs/design/rules.md's results where a round measures every team.
4. The slower subsets keep their own lists on purpose (tests/policy.test.ts,
   tests/policy-startcheck*.test.ts: a team added there costs a minute).

### The team pages' numbers (round 130)

A page in docs/teams/ holds a few hundred measured numbers, and a changed
rule, kit, build or list moves most of them. `node scripts/team-pages.ts`
plays them again and writes them into the page; the words stay whoever's
wrote them. Three pieces:

- **A marker behind the number**, a comment GitHub doesn't show:
  `74,527<!--casual logs-->` is what the case `casual` deals for the player
  `logs`. `--help` lists the kinds. A number without one is the page's own:
  a gear table of `efsim gear`, a round's history, a round figure in a
  sentence.
- **`<page>.forms`** beside the page ("Many lists in one file"): every case
  the markers name, with its seeds. A marker without its case fails, and so
  does a case nobody asks for, or one whose scenario has no start from zero
  energy: every number is of both starts.
- **The page's first line**, a comment as well: the commit, the seeds, and
  what the numbers are made of, a hash each: the lists, the builds with the
  enemy, the players, what the kits compile to, and the core. `--check` makes
  them again without playing a fight and says per page what has changed;
  premerge prints it. Without a page's name the script plays only the pages
  that are behind.

**A fill plays only the cases that are new to it** (round 140: a changed list
moves one or two rows of a page, and all 137 were played again, 12 minutes).
What a case came to is kept in measure's answer cache, and taken from there
only where nothing that could move it is another: every file under packages/
and schemas/, the game data, this script, and of the case the list, the team
with its enemy and both starts, the player and the seeds. A fight is worked
out from these alone, so the kept number is the one a fill would play; nothing
judges whether a change "matters", so any edit of code plays everything again.
The last line of a page says how many it took from there.
`EFSIM_NO_ANSWER_CACHE=1` plays them all.

After a fill it prints what to read again; the words, the bold and a
table's order are for whoever fills the page to put right:

- the numbers whose words may no longer fit: a gain with another sign or on
  the other side of two standard errors, a share or gain moved by more than a
  point, a DPS by more than 1%;
- each `file:` list that is another than at the commit that brought the
  page's last fill, with its changed rules;
- rows of a table that have changed places by their last marked number;
- each `file:` list that is the same and lost over 1%: worth another search?
  Not an ablation, nor a list at a commit;
- each gap between two teams within `marginFor` ("How much of it is luck"), those
  of a table's rows included: no words should rank the two. `--check` prints
  these as well. A gap between two pages isn't seen.

**After a changed build.** A changed mode, weapon or set asks for
`efsim slot --slot <op> --with <op>` with the old lists as `--lists`, not for
a longer search from the old list: that one ended 3 to 4% lower, and said
"confirmed" (round 135, a list made for Arcane in INT mode).

**The order of a refresh.** It starts once no open round changes the engine,
the core or the owner's builds: each of those voids it. Then the ladder over
the pages' lists (`rules --guided --rounds 0`), a new search where a list
lost over 1%, the fill, and the words last. A new layout is checked by
rendering the page with and without its comments, which must look the same
(cmarkgfm in a virtual environment outside the repository).

The check doesn't see everything: how the script itself sums runs up isn't
in it, nor a number changed by hand, and a changed comment in the core's Rust behind code on the same line
counts as a change.

### Diagnosis, marginal values, gear on rules (phase 2, 2026-11-16)

The owner: find the inefficiencies in how a team plays, then the gear
that fixes them (too much Ultimate Gain Efficiency on a main damage
dealer whose ultimate comes faster than the supports' it needs is a gear
line that could have been damage).

**`efsim diagnose <scenario> <rules.json>`** (CLI diagnose.ts; the tables
worked out by packages/lean diagnosis.ts from what the lean core records
of the very fights the DPS is of: [lean-core-stage3.md](lean-core-stage3.md#3-statistics)
"Looks"). A separate command rather than a section of
`efsim rules`: it plays ~300 runs for the marginal values, and
`efsim gear --rules` reuses it whole. Over 5 seeds (`--seeds`), averaged:

- per operator: damage share; ultimate energy gained (after efficiency,
  before the cap; by source: SP spent, own hits, each kit trigger),
  spent, wasted at the cap and held at the end (start + gained = spent +
  wasted + end); ultimates per minute
  and seconds ready but not cast, by why: within a rule's reaction delay,
  behind other presses (the rule's cue was seen: another rule came first,
  a skill still acting, a sequence playing), held by the rule's condition
  (the list presses it, but that rule's cue didn't hold), or no rule for
  it; combos per minute and seconds lit but unused, and under the combo
  queue the seconds each icon waited behind an older one (by whose) and
  held newer ones behind it (round 59); battle skills pressed per minute;
  damage by element, kind and while Staggered;
- team SP: seconds at the cap, SP lost to it by regeneration and by
  grants;
- the main damage dealer (most damage): other operators' buffs on its
  hits (from what raised each hit: the share of its damage, and of its
  ultimate's, each applied to; uptime on it) and the enemy's states
  (Vulnerable, inflictions, statuses, Staggered: uptime, share of its
  damage and ultimate damage landed under them). "While Staggered",
  here and per operator, is what the Stagger raised, so not the hit that
  breaks the bar (until round 107 it counted: 1.3–5.6% of that damage on
  four example teams);
- the DPS as a distribution (mean, sd split delays / crits, 5–95%).

**Marginal values**: per operator, the team's DPS with one
gear-line-sized step more of each stat gear offers, paired on common
seeds (4, `--marginal-seeds`, 16 for noisy ones) with the diagnosis' runs: (probe − base) /
base, ± the per-seed differences' sd / √n. The steps are the game's T4
gear lines at full artifice (each kind's median size: main attribute
+71, secondary +48, other attributes +55 / +75, main attribute +26.9%,
secondary +23%, Crit Rate +13.5%, Ultimate Gain Efficiency +26.7%, Arts
Intensity +45, element DMG +24.9–29.9%, Battle Skill DMG +44.8%, Combo /
Ultimate DMG +35.9%, Basic Attack DMG +29.9%, DMG to Staggered +53.8%;
healing, HP and damage-taken lines left out), worn as a fifth synthetic
piece (`probe:<attr>:<slot>:<target>`) so the panel goes through the
same stat code, plus reference steps for what only sets and weapons give
(ATK +10%, flat ATK +20, Crit DMG +10%). An element's, skill kind's or
Staggered bonus is measured only for an operator with such damage. A
value is "noise" within two standard errors or under 0.1%. Damage-only
steps don't move the timeline, so on common seeds they're exact to
±0.1%; steps that move it (Ultimate Gain Efficiency, an attribute that
flips a mode) don't line up with the base's events and stay at ±1–2% at
4 seeds: those with a standard error over 0.25% get 16 seeds
(`DiagnoseOptions.marginalMaxSeeds`; ±0.6–1.3% then). Findings in
plain words follow from these: an ultimate held or energy wasted while
its efficiency is worth ~0; an ultimate energy bottleneck (efficiency
worth something); no rule for an ultimate; combos lit but unused; a
combo icon holding newer ones behind it ("no rule presses it" when none
does) and a rule that fired while its combo waited behind an older icon
(round 59); SP at the cap; the main damage dealer's ultimate landing outside a support's
buff; each operator's best line.

**`efsim gear <scenario> --rules <rules.json>`** (CLI gearrules.ts):
loadouts scored by the DPS of playing the list (8 seeds by
default here, common random numbers, 300 s), coordinate ascent across
operators as `efsim gear` does, a change taken only when its paired gain
is over twice its standard error. Candidates per operator: the logs' and
a candidates file's (`gearCandidates`), plus two kinds from the
marginal values: **swaps** (one piece for another T4 piece of the same
part that keeps every active set, ranked by the lines' predicted worth,
linear in their sizes, the best 4 a pass) and **set builds** (each set's
best three or four pieces by the lines' worth, the rest the best piece
of any set, and since round 104 its builds with more and with less Ultimate
Gain Efficiency; all screened by play, those not clearly behind on 16
seeds, the best 2 per operator
kept: a set's effect is in no marginal value). A gain whose standard error is over 0.25%
(a change of timing) gets up to 128 seeds, and every change is decided
on seeds of its own before it's taken (round 104, docs/design/gear.md "The
gear loop"). The chosen gear is
told against the start on 16 fresh seeds (1001…; 128 where they are
noisy), since the ascent's
best-of-many gain is biased up (Ink Melt: +7.3% in the ascent, +2.1% and
+3.9% on fresh seeds). A loadout that flips a mode decided by two
attributes (Arcane's Intellect / Will) is flagged. Then the diagnosis
again with the chosen gear, what changed per operator, and which findings
went away or came; `--out` writes the scenario with the chosen gear (the
timeline rotation kept, which a loadout that moves ultimates may not
play: `efsim rules` then reports no reference).

Results (2026-11-16, each team page's "Gear"): the owner's team +8.0% ±
0.9 on fresh seeds with three changes (Estella's Grizzled Edge loadout,
the one the owner's example describes: her efficiency worth ~0, Arts
Intensity +5% a line; Si's logs' LYNX Slab loadout; Akekuri's Fiber
Gloves: more efficiency for a bottleneck support), examples kept; Ink
Melt +3.9% ± 1.0 (Wulfgard's efficiency, a bottleneck) but −1.5% on the
60 s timeline, example kept; Typhoeus's team +0.9% (Perlica, damage only,
example changed) and +5.9% for Arcane in INT mode (on the old list; rules against rules on 2026-11-22, −1.9%: "The search decides"). A
60-list rule search on the owner's new gear found no better list.
Each long command's output starts with the commit
it ran on and whether the code had uncommitted changes (`codeProvenance`).
`gear --rules` takes a change only if it isn't worse on the team's
zero-energy start (`examples/<team>-zero.scenario.json`, by default when
it exists; `--also` overrides) by more than one standard error, and
reports the chosen gear on fresh seeds from there too.

### The guided rule search (2026-11-16)

The owner: "Our rule search needs a similar approach as the one that
worked for precisely timed workflows: we put together ideal combos and
seek to change the rules in directions that can get closer to achieving
the optimal damage output." The random rule search it replaced never found
the edits found by hand the same day (Si's ultimate held for
Laevatain's Twilight; Si's battle skill only when her button shows it;
Liino's stance rule with `shows` and a Cosmovoice cue): each is one
structured change, and a random walk over cues and presses rarely makes it.
`efsim rules <scenario> <rules> --guided` (CLI guided.ts; a flag of
`rules` because it takes the same inputs and gives a list). Each round:

1. **Edits read from the list and the kits** (engine ruleedits.ts
   `listEdits`): what the list could do *without*, each thing alone (a
   rule, a condition, a press; `plainerEdits`); *two ultimates together*,
   once both are ready; *`shows`* on each press of a button that changes;
   *spare SP*, a last rule that spends 200 SP on a battle skill, for each
   operator; the reactions' *setup sets* and rules moved between sets
   ("Rule sets", below).
2. **What the list's own fights speak for**: other decisions tried along
   three fights a start, other ones each round ("Rollouts from the list's
   own fight", below).
   Tried and dropped (round 98): a combo's opener held until that combo is
   off cooldown, where the cooldown loses its trigger (`shut`). Of 22 such
   edits on six lists none gained beyond the noise, eight lost by over twice
   it, up to 18% (docs/tried/2026-12-23-guided-wait-combo.diff).
   Until round 113 the search began with *ideal combos*: what each window's
   hits would gain with every multiplier the team has, and edits aimed at the
   biggest losses. Why they went: "What a guided search tries", below.
3. **Judged by play** (`judgeEdit`), by what it is *worth*: its gain, and
   0.2% for each point of complexity it saves, or less that for each it
   adds ("What a point is worth", below). Every candidate on seeds 1–6
   (300 s), the best four of those that add and of the others on 1–32
   ("Two pools", below), close calls (over 1.2
   standard errors, not 2) on 1–64 with the base; kept when the worth
   is over twice the paired gain's standard error and a point's price, and positive on
   the seeds after the screening six alone (picking the best screened edit
   biases those six up); among several, the one worth most (the
   others are reported beside it).
   Then the next round from the kept list, until two rounds in a row
   keep nothing, the second of them *wide* (below); edits of a round that were worth it and change different
   rules are also tried together; finally the start and final lists on
   32 fresh seeds (1001…). With `--also <scenario>` (the team's
   zero-energy start) the edits played on
   the confirm seeds are played there too, and one is kept only if it
   isn't worse there by more than one standard error. Since 2026-11-16
   the zero-energy companion (`examples/<team>-zero.scenario.json`) is
   the default second start when it exists, and with `--out` the list
   kept so far is written after each round that keeps one (a long run's
   partial result; since round 62 to `<out>.partial`, below).

**The walk** (round 133; `GuidedOptions.walk`): after a round that keeps nothing
the next one also takes every list a step away (engine ruleproposals.ts
`nearbyEdits`: a rule at another place, a condition added or put in another's
place, a press joined to a rule, an opener; what drops something is among any
round's edits, `listEdits`), some 1,000 to 1,300. All are played on 2 seeds, the most
promising 150 on 6, 36 on 16, and the best as any round's; what one finds and
doesn't keep is tried again on the list after it. A wide round begins a new hundred
seeds (from 11001), and so does the round after it, so neither goes on with a list
because the seeds it was found on suit it. The best of a thousand is still in part
the one its own 16 seeds suit, and the gain a wide round reports counts those
too: 11 kept edits promised +2.15% on average and gave +1.66% on fresh seeds, none
less than nothing. So a wide round's gain is about a quarter too high. The honest
numbers are the report's last ones, on seeds from 1001 and 2001, which no edit
was chosen on. For the seeds a walk needs, it refuses `--confirm-seeds` under 32 and
`--max-seeds` over 100. The
search ends where a wide round keeps nothing. `efsim rules --guided` walks unless
`--rounds` is given, which makes it the quick search it was, as is `efsim
gear-loop`'s. Whole searches from 31 lists, without the walk (the base,
a0114279) and with it, on 96 fresh seeds (guided-ab.ts, 2026-12-26):

| Began with | Lists | DPS | CPU a search |
|---|---|---|---|
| a finished list | 17 | +0.5% on average, 0 to +3.3% | 17 s, now 113 s |
| one with a rule weakened | 5 | +6.6%, −4.2 to +13.7% (the −4.2% is 46 points plainer) | 77 s, now 308 s |
| each press's own cue alone | 9 | +0.8%, −1.4 to +5.5% | 89 s, now 201 s |
| all | 31 | **+1.6 ± 0.7%**, and 3.8 points plainer | 48 s, now 170 s |

None ended worse by over 3% beyond what its points are worth. Most of it is the
weakened lists': from a list that was searched already the walk mostly says that
nothing is near. In a first version the round after a wide one stayed on that
one's seeds, and four edits it kept so promised +1.20% and gave +0.42%. With a
new hundred the 16 lists that find something by walking end as high (−0.1 ± 0.3%)
for a fifth less CPU.

Confirming a wide round's best on 96 seeds in place of 32 was tried from six lists
of Liino's and Akekuri's: three ended where they did, one 0.3% higher, one 0.5%
and one 4.3% lower, for 18% more CPU.

The report: each round's edits with their
gains on 6 / 32 / 64 seeds, the fresh seeds' gain, complexity and
hardest cue; the kept edits; the path of kept lists (DPS against
complexity); the final list in
the player's words (`--out` saves it). Since round 62 (the round-61-teams
report point 2: a kept "move into set 1" whose moved rule never fired
was, in `--out`, the deletion of rule 7) it ends with what `--out`
carries, the input list against the list it writes rule by rule
(guided.ts `ruleListDiff`: the opener, sets, each rule removed or
added), and names a kept edit whose own rule `--out` left out as never
fired as one that "acted as a deletion" (`deletionEdits`). The list
`--out` writes is also confirmed against the input list on 48 seeds from
2001 (`--verify-seeds k`, `VERIFY_SEED`: neither the search's 1… nor the
check's 1001…; round 62, the round-61-teams report point 3: each keep
had been confirmed by hand there, and Estella's lost −0.48% ± 0.19), the
objective paired: `--out` is written only when the list's worth clears twice
its standard error (since round 123 the worth, not the gain: a list as good
and plainer is a better one), else the list goes to `<out>.unconfirmed` and `--out`
stays as it was; the rounds' kept lists go to `<out>.partial`, removed
at the end. A search at one delay then plays both lists on those seeds at
0.2, 0.3 and 0.45 s too (round 135): it decides nothing, and shows a list
tuned to the delay it was found at.

**The bar is the noise**: a paired difference's standard error is
0.5–1.2% at 32 seeds (the fight is chaotic: a held ultimate moves every
later event), so gains under ~1.5% can't be told from noise without 64
seeds or more, and most single structured edits gain 0–2%. The screening
seeds' gains shrink by half or more on the confirm seeds (the best of
20–30 noisy screens). Dead ends measured on the way: holding a window's
own trigger for a multiplier loses 7–57% on every team; holding Liino's
ultimate for Typhoeus's hover, the obvious move for the biggest miss of
all, gains nothing.

#### The search on the lean core (round 105)

The same searches before (the old engine, 73477f9e) and after
(`scripts/probes/planning/guided-ab.ts`, its preset, 3 workers): the five
example lists and the five weakened ones end with **the same final list**,
all ten, and so with the same DPS on 48 fresh seeds. The random edits'
pool lost Lift, Knock Down, Crush (over at once, nothing a player could
see) and the dive, which none of the ten kept.

| Search | CPU before | after | wall before | after |
|---|---|---|---|---|
| Ink Melt, weakened (2 rounds, both kept an edit: no rollouts) | 186 s | 35 s | 170 s | 38 s |
| Typhoeus–Kay, the example (round 2 after 3,498 rollouts) | 476 s | 246 s | 372 s | 97 s |
| all ten | 2,969 s | 1,239 s | | |

The wall times are of a shared machine, whose load wasn't the same on the
two sides. What is left is mostly the old engine's: the analysis of the
start list (4 to 34 s passed before a search's first candidates) and the
rollouts, 79 of the 97 s above. `gear-loop`'s two rounds on the Si team
with the Endministrator, 1,780 s of CPU in round 81 (4,086 runs), take
617 s (4,456 runs, the rollouts that a search has had since then and one
build of the core among them).

#### The search's staged seeds (round 81)

Round 81's speed work, agent C: the lead's suspicion 4, whole fights
played more than once (the example checks' counterfactual re-plays, and
every search candidate played in full on every seed). A census of every batch of
runs a search plays and of each round's candidates per seed (its probe
went in round 105, when the searches' fights moved to the lean core), on
the Si team
(`examples/variants/si-mimino-rossi-endmin*`, then the example; 3 workers; `--guided` with the tight
player, gear-loop with its casual one), each kind's share of the CPU:

| Search | Runs | CPU | Shares |
|---|---|---|---|
| `--guided`, the example list (2 rounds, nothing kept) | 652 | 353 s | screen 57.5%, confirm 21.9%, start 20.5% (the pool's warm-up in it) |
| `--guided`, the list without Rossi's combo rule (3 rounds, one edit kept) | 1,470 | 662 s | screen 28.6%, verify 17.6% (192 runs with the checks), confirm 13.9%, start 9.9%, close calls 8.6%, guides 6.6%, check 6.1%, checks of passed candidates 3.8%, guards 3.7%, example checks 1.3% |
| gear-loop, one round | 2,304 | 1,074 s | gear ascent 45.8%, final comparisons 22.9%, screen 16.2%, close calls 8.5%, start 3.6%, confirm 2.9% |
| gear-loop, two rounds | 4,086 | 1,780 s | gear ascent 54.3%, screen 16.2%, final comparisons 11.7%, close calls 10.2%, start 4.2%, confirm 3.4% |

- **Candidates a few seeds rule out.** After 3 of the 6 screen seeds, a
  candidate below zero by more than twice its standard error: 27 of 36
  (the example list's search), 25 of 45 (the list without Rossi's
  combo), 10 of 34 (gear-loop's first search); not one of them did the
  full screen send on to the confirm seeds. Their other screen seeds are
  162 of 432 screen runs (21.5% of that search's CPU), 150 of 528 (8%),
  60 of 408 (2.4% of the loop): over the round's 10% bar on the search.
  After 2 seeds the drops are about as many (25, 24, 17), the bar
  noisier.
- **The checks** (then 0.89 of a plain run) are played only for the candidates that passed (3.8%), the
  verify runs and the example checks: the kept list's own checks, kept
  whole.
- **A fork's bound.** A candidate's run is the current list's until its
  first press that differs: of 72 candidate runs (the example list's
  search, a seed on each start), the median 4.6% of the fight, the mean
  23.6% (11 the same to the end). Forking the current list's run there
  would save at most about a quarter of a candidate's run, at the price of
  the rule driver's state kept at every decision: not built.

What changed (guided.ts): every candidate is screened on its first 3
seeds (`GuidedOptions.screenFirst`, `--screen-first k`; the screen seeds:
one stage), and only those not below zero by more than `DROP_Z` (2)
standard errors there are played on the other screen seeds. A dropped
candidate's gain is negative, so neither a merge (a gain over 0.2%) nor
the confirm seeds (the best positive gains) would take it on its first
seeds' numbers; the full screen could have (a false drop: for a
candidate with no true gain the bar's chance is about 9% at 3 seeds, t
with 2 degrees of freedom; less for one worth keeping). The report marks
a gain on fewer seeds `[3 seeds]`; a survivor's gain is the one-stage
screen's (the same seeds: tests/rules-cli.test.ts "the guided search's
staged seeds"). The confirm seeds staged the same way after twice the
screen seeds saved nothing (0 of 13 candidates sent on were below the
bar there: docs/tried/2026-12-21-guided-confirm-first.diff). gear-loop
reuses a search on a gear and list it has searched before
(`guidedSearch` is deterministic; a loop whose first round's list isn't
confirmed and whose second ascent keeps the gear searched the same
setup twice) and plays the start once when the loop changed nothing.

Proof: `scripts/probes/planning/guided-ab.ts` on one tree, the stage off
(`screenFirst` 6) against on, screen 6, confirm 24, max 32 seeds: the
five example lists (each at its optimum: neither side kept anything) and
four lists each one rule worse (`--rules`: Estella's Akekuri combo
without its guard, Ink Melt's Si battle skill without `shows`, Si's
without Rossi's combo rule, Kay's Typhoeus ultimate without its hover
cue; each side kept the same edit): the same final list on all nine,
runs 7,032 → 5,910 (−16%). Since round 84 (the round-81-c-search-speed
report points 1 and 2) such lists are kept, one per example team, in
scripts/probes/planning/weak/ (each file says what was weakened).
At round 84 with the preset: Estella's +29.2% (a setup set
with her battle skill), Ink Melt's `shows` back, Si's +50.5% (Rossi's
combo, by one of the two random edits a round: the one a change of the
candidates' random stream may lose), Kay's another edit than the one
taken out (Typhoeus's combo only as "Combo skill"), Perlica's +9.5% (the
corrosion setup back): 1,940 runs, 14 min of CPU a side.

Speed (`npm run bench -- -n 1 --lock` at 17c275af and the tree, one
exclusive ticket, 3 workers): `rules --guided` on the Si example wall
93.9 → 75.8 s, CPU 295.6 → 225.5 s (×0.76); from the list without
Rossi's combo rule wall 219.6 → 195.6 s, CPU 719.3 → 623.8 s (×0.87);
`gear-loop --rounds 2` wall 566.7 → 596.4 s, CPU 1,728.6 → 1,801.1 s
(×1.04, one run each: the noise; its searches' screen is 16% of it and a
third of that is saved, about 3% of its runs: 4,086 played where the
one-stage screen plays about 4,200).

Not done: the gear ascent (gearrules.ts, outside this round's files; its
last passes had 5 of 24 and 6 of 34 loadouts below the bar, little to
stop early, most of its runs the marginal values and the loadouts
worth scoring), gear-loop's runner-ups (each within twice its standard
error of the chosen loadout by construction, few to drop), and shorter
screening fights (another objective, not work saved).

#### Rollouts from the list's own fight (round 85)

The owner (2026-12-21): "I think the rule based rotation search could be
made more efficient by including some of the tree search into it. The
tree search could find the rotations that improve the DPS and then the
system could try to match what rules could produce that result or close
to it."

**The branch.** A tree on its own is strong over a short stretch and
empties the resources at its horizon. So the branch here is one other
decision at a state the list's own fight reaches, and *the list plays on
from it*: the end of the branch is worth what the list makes of it.
Decisions are taken where a rule was followed and at moments between; the
other one is the rule held back for a while, or another button that could
start pressed first. How it plays: "Rollouts on the lean core", below.

**Stage 1: the headroom** (scripts/probes/planning/rollouts.ts, on the old
engine: gone, last in commit 0851c17e with engine planning/rollout.ts; the
fights 300 s, both starts, the default 0.3 s player). At a decision, in
seconds of the list's DPS, mean ± se over 135 decisions of 8 fights (the
Si, Mimino, Rossi, Akekuri variant as committed at 932a3b8d; 4 fresh
futures a deviation):

| Horizon | A deviation on average | The best one, picked with hindsight (the run's own future) | That pick on fresh futures | The best one, picked on half the fresh futures, valued on the other half | The tree's best 8 s, then the list, on fresh futures |
|---|---|---|---|---|---|
| 10 s | −1.05 ± 0.15 | +1.45 ± 0.19 | +1.15 ± 0.19 | +1.10 ± 0.19 | +1.64 ± 0.23 |
| 20 s | −1.25 ± 0.18 | +2.38 ± 0.26 | +1.30 ± 0.21 | +1.21 ± 0.21 | −0.54 ± 0.31 |
| 30 s | −1.46 ± 0.23 | +3.53 ± 0.36 | +1.77 ± 0.27 | +1.57 ± 0.25 | −2.32 ± 0.40 |
| 45 s | −2.03 ± 0.27 | +4.62 ± 0.51 | +1.12 ± 0.36 | +1.36 ± 0.32 | −3.37 ± 0.69 |
| 60 s | −2.26 ± 0.32 | +6.49 ± 0.64 | +0.96 ± 0.50 | +1.37 ± 0.39 | −3.71 ± 0.76 |

- *The tree alone* wins its own 8 s (+1.6 s of DPS) and has lost twice as
  much a minute later: what a bare beam finds is mostly the horizon.
- *Hindsight* grows with the horizon (+6.5 s at 60 s), and six sevenths
  of it is the seed's future. The honest gain stays near +1.4 s a
  decision.
- The spread of the deviations' true worth (sd 3.3–5.9 s) is as large as
  one future's noise (1.1–6.9 s): the list's decisions differ a lot in
  worth, which is why anything is to be found.

Gains at neighbouring decisions overlap, so the sum says little. `improve`
plays it out: whole fights in which the best deviation (over a standard
error on 12 futures the fight never plays, 45 s) is made at every moment:

| Team | Fights | Against the list, same seeds | Decisions changed |
|---|---|---|---|
| Si, Mimino, Rossi, Akekuri | 6 | **+16.5% ± 2.6** (full +20.5% ± 2.2, zero +12.6% ± 3.4) | 38 of 180 a fight |
| Typhoeus, Arcane, Liino, Kay | 4 | **+8.8% ± 3.4** (full +6.4% ± 7.5, zero +11.2% ± 1.1) | 37 of 186 |

It isn't hindsight (each pick is made on other futures), but it is no
player either: it reads the whole state, not the cues, and its last 45 s
rightly empty every resource. It costs about 470 s of CPU a fight, so it
measures the room, it doesn't search.

**Stage 2: from deviations to rules** (engine planning/ruleproposals.ts
`proposeRules`). One set of rollouts is read by every cue at once
(`rolloutCues`: the guided search's, finer levels, the combos'
cooldowns): for each rule's holds and each button's presses, the one or
two cues whose moments gain most, less a standard error and the cues'
price, become an edit: a guard, a new rule before the ones it went
before, a sequence after a press just made, or a dropped rule. One draw a
moment is enough: the condition is judged over many moments and never
picked per moment, so it can't see the future. Then play decides (cli
rolloutedits.ts; the probe's `search`): 3 seeds, 6, the best four 32.
Against the guided search's own proposals from the same list, 3 workers,
the machine shared:

| From the list | Guided search at its defaults | Rollout edits alone |
|---|---|---|
| Si, Mimino, Rossi, Akekuri (932a3b8d) | 40 edits, nothing kept; 385 s CPU | one edit kept in round 1 at 328 s, 544 s in all: **+5.3% ± 0.8** on 48 seeds from 3001 |
| the same, Rossi's ultimate by hand only under Lift (+4.1% ± 0.8) | | the second half of the condition: a further **+4.4% ± 0.7** (827 s) |
| Si, Mimino, Rossi, the Endministrator | at its optimum (round 81) | **+4.95% ± 0.7** (764 s) |
| Typhoeus, Arcane, Liino, Kay | at its optimum (round 81) | nothing (303 s) |
| Si, Mimino, Rossi, Akekuri, `--player casual` | not run | **+3.4% ± 0.7** (713 s), another edit |

**What the lists did wrong.** On both Si teams the same rule: *Rossi's
ultimate the moment its gauge is full.* On the Endministrator's team, held
10 s it gains +2.5 s ± 1.6 of DPS a firing while Si's combo is off
cooldown and loses 5.7 s ± 1.2 while it is on (`explain`). The state's numbers name the reason no cue does: the seconds
left on the crit buff Rossi's combo sequence 2 gives Rossi (Crit Rate and
Crit DMG; t −5.2, the strongest of about 60). That combo also Lifts the
enemy and consumes the infliction, which lights Si's combo: so "the enemy
has Lift, and Si's combo is lit or just used" says "right after Rossi's
second combo" in cues a player sees. The guided search can't find it: its
losses skip a multiplier an operator's own combo gives its own window.

The committed list with that one condition, and others, sustained DPS
against it on 48 seeds from 4001 (nothing was chosen on them), both
starts' mean (the gear as committed at 932a3b8d):

| List | Complexity | Tight (0.3 s) | Casual |
|---|---|---|---|
| committed | 57 | 78,885 | 61,405 |
| Rossi's ultimate while the enemy has Lift and Si's combo is lit or on cooldown | 68 | +7.8% ± 0.7 | −2.1% ± 1.0 |
| Akekuri's ultimate first, when ready and neither their own nor Mimino's combo is lit (no waiting for Rossi's) | 54 | −2.2% ± 0.8 | **+3.6% ± 0.9** |
| that, and Rossi's ultimate while Si's combo is on cooldown | 61 | +6.4% ± 0.7 | +1.9% ± 1.0 |
| the whole search's (stage 3) | 65 | **+11.2% ± 0.7** | +2.4% ± 0.9 |

A Lift is over before a casual player has seen it (the status class's
median is 2.8 s), so the precise player's best rule is the casual one's
loss: **search under the player who will play the list.** The cue that
would say it directly, the crit buff itself made visible in a what-if
kit, is worth +5.0% ± 1.2 to the tight player and +1.7% ± 1.3 to the
casual one (24 seeds from 3001), no more than the visible pair.

**What didn't work.** The estimate is first order: the list's own states,
one deviation at a time. Of the 24 edits a round proposes, two in three lose
when played. The worst are battle skills on a shared SP pool: one more
Arcane battle skill gains +0.5% a moment on the Kay team, the rule
pressing it whenever it can −38%. A hold is tried for 10 s while a guard
can hold for a minute. Rossi's battle skill only while the enemy has an
infliction (z −3.7 on the Endministrator's team) came, in its best form,
to +1.0% ± 1.0. So the estimate ranks what to play and never replaces playing it. Why not
judge candidates by rollouts altogether: a 300 s fight's paired noise
stops growing while an edit's gain adds up over its ten firings, so by
the spreads above whole fights tell one given edit apart about twice as
well per CPU second (an estimate); rollouts win only because many
questions share them.

**The sampling's price** (packages/lean rollouts.ts). Thinned from the full
collection on the Endministrator's team: holds of 10 s alone, horizons 20,
30 and 45 s and at most 12 firings a rule and fight still ranked the
Rossi edit in the first ten, in four of six pairs of seeds; 6 firings
lost it in five. Hence 3 fights a start by default. The score (the gain
less a standard error and the cues' price) orders the edits and drops
none that gains: as a bar it had lost the Rossi edit for one in four
triples of seeds.

**Stage 3: in the guided search.** First only in the round after one that
kept nothing: about 1,300–2,700 rollouts, a minute at 3 workers until round
111, two or three seconds since; in every round since round 113. The edits go through
the same screen, merges, confirm seeds, starts and example checks.
`guided-ab.ts` without them against with them (rounds 4, screen 6,
confirm 24, max 32 seeds; the final lists on 24 seeds from 3001):

| Search from | CPU without → with | The list without them against the list with them |
|---|---|---|
| Si, Mimino, Rossi, the Endministrator | 227 → 947 s | **−5.8% ± 0.9** (without: nothing kept) |
| its weakened list | 321 → 774 s | **−6.7% ± 0.9** |
| Estella, Si, Akekuri, Arcane | 232 → 625 s | **−3.8% ± 0.4** (without: nothing kept) |
| its weakened list | 404 → 596 s | the same list |
| Typhoeus, Arcane, Liino, Kay | 240 → 583 s | the same list (nothing kept) |
| its weakened list | 324 → 1,176 s | +0.1% ± 0.7 (noise: an edit kept that isn't one) |

2.7 times the CPU over the six, for +4 to +7% on three of them where the
old search had stopped; the rest pays for nothing. A
list "at its optimum" (round 81) was only at the end of what the losses'
edits can say. At the command's defaults:

| `efsim rules --guided` from | Kept rounds (rollout edits in) | Fresh seeds |
|---|---|---|
| Si, Mimino, Rossi, Akekuri (932a3b8d) | 4 (2, one of them two edits merged); 1,961 s CPU against 385 s and nothing kept | **+11.2% ± 0.8** (48 from 3001) |
| Si, Mimino, Rossi, the Endministrator | 3 (3) | **+9.8% ± 0.8** (48 from 2001) |
| Estella, Si, Akekuri, Arcane | 4 (2) | **+4.7% ± 0.3** (48 from 2001) |

All three pass the example checks (they became the examples in round 88,
below). In plain words the Akekuri list: open with Si's ultimate; Rossi's ultimate only while
the enemy has no Cryo infliction (Rossi's second combo has just used it
up); Akekuri's ultimate whenever ready; Si's battle skill only when
Rossi's ultimate gauge is half full or Si's combo is lit; Mimino's MOVE 1
not above an 85% Stagger bar; the rest as before.

Round 86 made that team the example at the same time, with two of
Akekuri's gear pieces changed, and gave its list eight rounds of 36
directed and 8 random edits from four team orders and two starting lists,
which kept nothing over it. On that example's own gear and list, 48 seeds
from 4001: the rollouts' list **+9.1% ± 0.8** for the 0.3 s player and
**+4.5% ± 1.2** for the casual one, the casual list −2.1% ± 0.9 and
+4.1% ± 1.0: one list serves both there. And from the plain list of the
team with Gilberta in Mimino's place, where round 86's longer search
found room: +6.0% ± 0.6 (48 from 2001; 98,571 against that search's
list's 98,975), Akekuri's ultimate no longer waiting for Rossi's again.

**Promoted (round 88).** These lists are the examples now, played by both
players on fresh seeds at round 89's code (the -rollouts and -casual
variant files are gone; the first two rows 96 seeds from 9001 and 10001, the third
48 from 10001):

| Team | Tight | Casual |
|---|---|---|
| Estella, Si, Akekuri, Arcane | +5.0% ± 0.2 | −0.0% ± 0.5 |
| Si, Mimino, Rossi, the Endministrator | +8.7% ± 0.6 | −0.2% ± 0.6 |
| Si, Mimino, Rossi, Akekuri, with the two edits below | +13.1% ± 0.7 | +3.9% ± 0.9 |

Estella's list reads two timers and a combo's cooldown; for the casual
player the earlier list with its timer replaced by "Akekuri isn't in the
ultimate any more" is better and simpler (+1.3% ± 0.5, complexity 65
against 125). Since round 98 that simpler list is the example, for both
players ([the team's page](../teams/estella-si-akekuri-arcane.md)).

**Trying one team's edits on another (round 88).** Five teams that differ
in one operator (docs/teams/si-mimino-rossi-akekuri.md) were searched from
the same list shape at the default budget. The tight searches kept
something on two of the five, and a different edit on each: Perlica's
found Akekuri's ultimate "below a 70% Stagger bar or when Rossi's combo is
lit", Pogranichnik's Akekuri's battle skill from 250 SP. Played on the
other teams' lists by hand (10 edits on 5 lists, 16 seeds; then the best
again, 20 seeds) those two gave Mimino's list +3.6% over what its own
search had left, and dropping Akekuri's battle skill gave Gilberta's
team +5.9% and Perlica's +2.0% (20 seeds). So a guided search's "nothing
clears the bar" isn't an optimum here either, and comparing operators in a slot
needs every kept edit tried on every candidate's list.

#### Rollouts on the lean core (round 111)

They were two thirds of a gear loop's CPU (round 108), and the last large
part of a list search on the old engine.

**How** (packages/lean core/src/tries.rs, src/rollouts.ts). The list's own
fight is played once for its presses and its damage. From them come the
moments: each frame after the opener on which a rule was followed, at most
12 a rule and fight, evenly thinned, and one every 6 s between them; none
in the last 45 s. Then the fight is played once more, and on each moment
the core goes on with *copies* of the fight and the player, one a try, and
tells their damage 20, 30 and 45 s later, and which cues held. The player's
copy holds what he noticed and when, the delays running, the rule he is in
the middle of and his last presses. He can do something else in two ways:

- *hold a rule back* for 10 s;
- *follow a rule now*, whatever its cue. The buttons to try are rules at
  the list's end whose cue never holds (`{any: []}`), so there is no second
  way to press, and they change nothing in the fight itself. One that
  can't start on that frame isn't tried, nor is any in the middle of a
  sequence; one whose ring is still coming is, and he waits for it.

*What two branches share*: the player's delays and the enemy's attacks, by
their frame and number; crits and chances by their place in the stream, so
that one more rolled hit in a branch shifts all its later rolls. That is
noise in a gain (the old engine's gains have it too), and why an edit is judged
over many moments. A branch in which nothing else is done is the fight itself, to the bit
(tests/lean-tries.test.ts).

The cues at a moment are looked at by a list of their own, which can't
count what the player has pressed: a cue that does (`since`,
`finalStrikes`) is refused by name.

**What one costs**, beside the old engine on the same fights and
decisions, both starts (CPU, a busy machine; rollout-cost.ts at commit
0851c17e):

| Team, player | Old engine | Core: a copy at the moment | Core: from the fight's start |
|---|---|---|---|
| Si, Mimino, Rossi, Akekuri, tight | 71, 59 ms | 1.6, 1.6 ms | 6.5, 6.3 ms |
| Si, Gilberta, Rossi, Akekuri, casual | 58, 49 ms | 1.4, 1.4 ms | 6.0, 5.7 ms |
| Typhoeus, Arcane, Liino, Kay, casual | 65, 55 ms | 1.7, 1.7 ms | 7.0, 7.9 ms |

A round's 2,249 rollouts and 24 edits (the Gilberta team) take 3.7 s of
CPU. A whole guided search of two rounds (Typhoeus, Arcane, Liino, Kay,
casual player, 3 workers; one run each at 4a9b071d and with the core's
rollouts) took 358 s of CPU before and 179 s now, its 3,400 rollouts 87 s
on the clock before and 7 s now, and both kept the same edit.

**The proof** (made before the old engine's rollouts were deleted;
rollout-draws.ts at commit 0851c17e):

- *The gains.* The old engine's rollouts of three fights a start and the
  core's at the same moments, on the five example teams with the usual and
  the casual player: the same 24 edits in the same order in 9 of 10 cases.
  In the tenth (Ink Melt, usual player) 14 of 24 stand in the same place:
  two rules held back change nothing at all there, which the old engine's
  rounding made a gain of 1e-18 and so an edit. With the gains of both cut
  to 9 decimals all 24 are the same. Of the single gains a handful
  differed, and each time the old engine was wrong. With its two errors put
  right in a copy, all 25,688 gains of the ten cases agree within 1e-6.
  Ink Melt, casual player, 2 of 2,545, by up to 1.3% of a fight: after
  Ardelia's ultimate tried in Laevatain's the old
  player presses her next attack 40 frames late
  ([open problems](../open-problems.md), "The rule player overlooks a way
  on whose first frame a jump skipped"). The two Typhoeus teams, by up to
  0.25% (with Kay, casual, 4 of 3,658): the old gain left out what lands on
  the moment's own frame, a hit of Typhoeus's that comes with a press, so
  one that only the list's press or only the other one brings wasn't
  counted. The core counts it; every later landing was the same.
- *The moments*, the one thing that is chosen differently now: the best of
  a draw's 24 edits gains 5.65 ± 0.80% of the list's DPS on fresh seeds,
  from the old moments 5.68 ± 0.82%, draw by draw −0.02 ± 0.15% (50 draws,
  8 to 12 a team, on the example lists and their weakened ones, both
  players). In 29 of them it is the same edit.

**Fewer rollouts?** No: under 4 s are left to save. The kept logs of
rounds 98 to 106 have 41 different rounds with rollouts, and 14 kept one
of their edits (+0.5 to +5.2%), 12 from a button pressed, 2 from a rule
held. An edit's wording is mostly chance: two draws of the same method
share none of their 24. So whole searches can't tell two samplings apart;
`scripts/probes/planning/rollout-draws.ts` does, by what the best edit of
a draw gains.

**Is 45 s far enough?** On the Typhoeus, Arcane, Liino, Kay team an
ultimate pressed now reads as a gain at 20 and 30 s and as a loss at 60 to
120 s, so the mean over 20, 30 and 45 s flatters it. One horizon of 90 s
with half the moments, about the same CPU, is worse all the same: its best
edit gains 0.79 ± 0.35% less (the same 50 draws). What each edit is worth
is told by whole fights anyway.

**Without a successor**: the deleted probe's hindsight and honest picks on
fresh futures (stage 1's table), whole fights with the better decision
made at every moment (`improve`), the numbers of the state that go with a
gain (`explain`), and the tree's best seconds as a branch. Each answered
its question above.

#### What a guided search tries (round 113)

Until round 113 a search played every list it kept on the old engine too,
which looked for what each window's hits lacked and proposed edits
against the biggest losses (the "ideal combos"). That analysis was two
thirds to three quarters of a search's CPU (41 of 63 s and 78 of 105 s,
two rounds, casual player) and the last thing in a search that needed the
old engine. It didn't move to the core, it went: nearly everything it
found the rollouts find too, or better.

**What each kind of edit is worth.** One round's edits from every source, on
all 33 lists there were (the example lists, their weakened ones, the
example lists *bare*, each press once with nothing but its own cue, and
the variants), both players, two draws: 132 rounds, 8,225 edits. Each was
judged as the search judges it, and those that passed on 48 fresh seeds of
both starts. *Without it*: what the edits kept gain less, on average a
round, where the search doesn't have that source (all sources: +10.79%).

| Edits | read from | tried | passed | real on fresh seeds | kept by a round | without it | |
|---|---|---|---|---|---|---|---|
| hold the giver | a window's missing multiplier, its giver, its cues | 1,274 | 70 | 56 | 3 | 0.00 ± 0.03 | dropped |
| start the window | the same | 1,334 | 39 | 34 | 4 | −0.05 ± 0.05 | dropped |
| chain two ultimates | the same | 656 | 51 | 42 | 1 | 0.00 | dropped |
| the giver's rule up | the same | 288 | 4 | 4 | 0 | 0.00 | dropped |
| save SP | a window's cues | 6 | 2 | 2 | 0 | 0.00 | dropped |
| spare SP | how long SP is full | 184 | 34 | 30 | 12 | −0.06 ± 0.08 | kept, always tried |
| *these six together* | | 3,742 | 200 | 168 | 20 | **−0.11 ± 0.10** | |
| by the start | cues that hold more from one start | | | | in 1 of 105 searches | | dropped |
| setups, rules between sets | the kits, the list | 496 | 109 | 102 | 5 | −0.26 ± 0.14 | kept |
| `shows` | the kits | 292 | 19 | 19 | 2 | −0.09 ± 0.07 | kept |
| random | nothing | 528 | 19 | 13 | 4 | −0.52 ± 0.38 | kept |
| rollouts | other decisions along the fight | 3,167 | 568 | 493 | 69 | **−3.94 ± 0.89** | kept, every round |

Many edits of the analysis were good ones, just hardly ever the only
good ones. Spare SP is the one that a round chose often, always for the
casual player, and it needs no look at the fight: a last rule "SP at least
200" does nothing in a fight that never has them. A second one at 150 SP
beside it made whole searches no better (−0.40 ± 0.28%, 35 searches).

**Whole searches**, up to 12 rounds (6 before) from 35 lists of 13 teams, against the search
before: both final lists on 96 fresh seeds of both starts (the finished lists
are each searched for the player they weren't made for). The limit
was set before the first table was read: no more than 1% worse on
average, and none worse by over 3%.

| Starting lists | before: gains | now: gains | now against before | better, worse (over 2 se) | CPU |
|---|---|---|---|---|---|
| 10 finished, casual player | +2.8% | +4.1% | +1.27 ± 0.72%, median +0.8% | 3, 0 | 1,412 → 460 s |
| 13 finished, usual player | +9.4% | +11.7% | +2.14 ± 1.05% | 7, 4 | 2,489 → 644 s |
| 6 weakened | +24.3% | +30.5% | +5.28 ± 1.76% | 5, 0 | 894 → 471 s |
| 6 bare | +92.4% | +115.7% | +11.59 ± 4.13% | 6, 0 | 1,129 → 367 s |
| **all 35** | | | **+4.05 ± 1.04%** (± 1.19 by team), worst −2.01 ± 0.35% | 21, 4 | **5,923 → 1,941 s** |

The number flatters a little: that each round reads other fights, and that there
are twelve rounds, was chosen on these same lists.

*Where the gain comes from.* Not from the analysis' going: with it still
beside the rest, twelve of these searches end +0.11 ± 0.22% better than
without it (the plan's review), at about twice the CPU. With 6 rounds,
as before, the 35 gain +3.64 ± 0.94%, and that is the rollouts',
in every round instead of the round after one that kept nothing (+2.58 ±
0.89%), and of *other* fights each round (+1.07 ± 0.54% more; the same three
fights each time had lost 4.4% on one list, past the limit, since a round
after one that kept nothing asked the same again). The search before could have had
both, at its price. Other fights came after the first 18 searches; the 18
finished lists that weren't among them gain +1.85 ± 0.83% (6 rounds), +1.02 ± 0.67 of
it by the other fights. Which fights they are counts from the search's
own first round (seeds from 5001 + 3 × (round − 1)), never across searches:
`gear-loop` takes over a finished search's result where the same one would
be played again. A 36th list, the Typhoeus team in INT mode for the casual
player, was searched on the first form of the plan alone and isn't in the table.

*More rounds.* Six rounds ended 4 of the 35 searches while they still
found something. With twelve those four gain another +3.3 ± 1.0% (+0.8 to
+5.8), the other 31 are the same to the
last press, since two rounds that keep nothing end a search anyway: +0.38 ±
0.21% on average, for 11% more CPU. The most any kept is nine edits.

**What it can't find: two ultimates that wait for each other.** A rollout
holds one rule back or follows one, and one ultimate alone that waits gains
nothing while the other doesn't. So a rule that waits for three ultimates and
presses them in turn, once split into one rule each, isn't found again (Si,
Gilberta, Rossi, Akekuri, casual player: worth +4.07 ± 0.75%, found +1.12 ±
0.75%). *Tried and dropped then, in the search since round 123*: for each ordered
pair of ultimates one rule "when both are ready: A, then B" in place of their
own ([diff](../tried/2026-12-24-guided-ultimate-pairs.diff)). It finds +4.96 ±
0.71% on that list, and on the 35 final lists alone it is worth +0.28 ±
0.15%. But whole searches gain −0.00 ± 0.07% with it at six rounds and +0.22 ±
0.19% at twelve, for 8% more CPU: four searches end elsewhere, by +4.7, +3.8,
+1.6 and −2.6% (+1.89 ± 1.62% together). For the Gilberta team it is worth trying
by hand: "when both are ready: Si's ultimate, then Akekuri's" (usual player).

**It stops early** (round 118; what became of it: the next section). A probe goes on where it ends: it plays every
list one step away (a rule or condition dropped, swapped or added, a rule
moved, a press joined to a rule), takes the best, again and again (a walk),
then searches again (a probe, neighbour-walk; since round 133 the search itself
does it, "The walk" under "The guided rule search"). The usual
player, from the lists of before the round, one thread, on 96 seeds from
30001; se 0.2 to 0.4 points:

| Team | search alone, until it keeps nothing | and one walk | by turns | more turns, or another start |
|---|---|---|---|---|
| Typhoeus, Kay | +2.5% (1 min) | +6.9% (14 min, not at its end) | | +10.9% (36 min) |
| Typhoeus, Perlica | 0 (1 min) | +6.7% (12 min) | +8.9% (13 min) | |
| Si, Mimino | +4.6% (1 min; the first search +3.4%) | +3.5% (6 min) | +4.7% (9 min) | +6.0% from a bare list |
| Si, Gilberta | 0 (0.3 min) | +1.2% (13 min) | +1.2% | +5.0% from the casual list |

- **The start matters as much as the search**: both Si teams' best lists at
  0.3 s came from another start than their finished list.
- **At one reaction time it finds a rhythm.** Gilberta's +5.0% at 0.3 s is
  −0.6% on average over 0.1 to 0.6 s: it wins at 0.3 and 0.4 s and loses
  9% at 0.1 s. Walked at 0.2, 0.3, 0.4 and 0.5 s together, Mimino's team
  kept +4.3% over that range and Gilberta's nothing (−0.3 ± 0.2%). The
  Typhoeus teams' gains hold at every reaction.
- A step tries 1,300 to 2,300 lists on 2 seeds, the better ones on 6 and 24
  more: 2 to 4 min.

**What it lost on**: the example list with the Endministrator, −2.01 ± 0.35%
(−1.20 of it since the split by start is gone, the one search of 105 that
used it), and three more finished lists by −1.0 to −1.4%: chance decides
which of several good edits a search takes first.

**What a person lost**: the tables "Ideal combos" (a window's missing
multipliers, the owner's idea the search began with) and "Achievement".
`diagnose` and `rules --contribution` tell what was on and who raised
what, not what a missing buff would have added.

**What the old engine's rule player is still for** (`playRules`): the
comparison of the engines (packages/lean comparison.ts, `match`), `efsim
repair` (an example's timeline from its list's runs), seven
probes (rule-runs, allocations, press-value,
twilights, kay-weapons, pickup-value, alloc-census) and some fifteen test
files. No other command plays a list there since round 116, so its pool of
worker threads is gone too (the lean core has one of its own:
["On all the machine's threads"](#on-all-the-machines-threads-round-170)).

**A player who anticipates, a failed dodge that costs time**: neither is
built (the second [isn't worth it](failed-dodge.md), round 137). Both would be
in the core, and a rollout goes on with copies of the fight and the player, so
it has them without a line. Two things to mind. A press that is tried is made at once, which is
an anticipating player's; for one who doesn't, the gain read is too high,
though the edit is still judged by play. And dodges rolled in the order they
come would shift in a branch as crits do, which is noise, unless each is
drawn by its attack's number. An edit that waits for an attack to pass also needs the cue
`attack` among `rolloutCues`, which aren't asked about it today.

#### What a point is worth, and the ladder (round 123)

The searches of round 118 gave precise lists only a probe's walk could
finish, and casual ones cut down by hand, 60 to 130 forms a team. A
search could hardly do anything but add: it tried few edits that take
something *away*, and one had to gain DPS to be kept. At the ends of six
searches, of the 62 lists with one condition less 21 played the
same and 23 were worth it as said below; the searches had tried 7. On
the Gilberta team's casual list one condition less gained 5.1 ± 0.7%, two
ultimates pressed together 6.5 ± 0.7%, and neither was tried.
The walk's other steps are nearly all a condition swapped for another or
added, among some 2,000 there are; no cheap way to pick them was found
(the rollouts rank the good ones 54th to 1,944th; 200 random ones, tried when
stuck, helped one start in six at most; more patience cost 2 to 3 times the
CPU for little), so the walk stayed a probe until round 133, when the search got
one of its own for three to four times its CPU ("The walk").

**One price.** An edit, a pair of them and the list as a whole are judged by
one number, their *worth*: the gain in DPS and 0.2% for each point of
complexity saved, or less that for each added (`COMPLEXITY_PRICE`, `--price`,
`plainerBy`). So a condition that buys nothing goes, one that costs three
points and gains 0.3% isn't added, and a list as good and five points plainer
is written to `--out`. What the example checks refuse is refused at any price.
`gear-loop` goes by the same worth. A list that fails the example checks is
guarded first (round 0), and what the search makes of it is held against the
guarded one, DPS and points both. A final list that the 48 verify seeds a start
are the first to see cut an ultimate short is guarded too, as a last round, and
then confirmed (round 140). The guard offered first is that the state isn't on.

**Two pools.** The price is charged where an edit is judged, on the 32 seeds. On
the 6 seeds before, where a gain is known to ± 2%, it would settle most
places: an edit that takes away starts ahead by its points, one that adds
starts behind. So of each round's edits the four best that ask more of a
player, by gain alone, are taken on beside the four best others, by worth;
each four gives up to three pairs, and all are judged. The pair is
how two additions that each gain too little for their points get in.

**The player's price is higher than the search's.** Asked which version of
the Gilberta team's casual list to play, 49 points or, 2.0% weaker, 44, the
owner said (2026-12-25): "Probably the simpler version, but the more complex
and higher damage versions are worth having in the file as alternatives to
ponder about." So about 0.4% a point (`PLAY_PRICE`), a "probably" from one
question. The search keeps 0.2%, or it would lose the stronger versions; the
0.4% only names the one to play. A rotation is presented the same way,
in a search's report and on the team pages: the version to play first, then
the stronger ones, each with what it has you watch for besides and what that
gains. What gains nothing measurable for any player is no version, it goes. In
examples/variants/ the version to play has the plain name, the one that asks more
is `<name>-stronger`.

**The ladder** (packages/cli/src/ladder.ts) is that family: from the list a
search writes, the thing it can do without at the least loss a point, again
and again, four times (`--ladder`: as long as a rung keeps 97% of the DPS).
They are the edits the search itself tries (`plainerEdits`). Each rung is
chosen on the search's seeds and *told* on 384 others, from 7001: the best of
thirty looks better than it is, and four in a row add up (the plan's review: a
rung said to lose 2.1% lost 4.3%, one said to lose 1.5% lost 3.0%). It is
printed from the plainest up, what each version gains on the one before
beside what it has more; a gain within twice its standard error reads "not
measurable". That needs the 384: on 96 the owner's 2.0% for 5 points read as
0.75 ± 0.42% for three of them and 1.25% for two, and is 0.02 ± 0.24% and
1.66 ± 0.34%. They cost about 40 s more a search. A rung that fails the
example checks more often than the top one, on their three runs and the verify
seeds', is passed over (so the one to play has passed them), and so is one that
loses over 3% on these seeds (on the first 96 already, where it is clear):
the one thing they choose. With `--out` the rungs go to `<out>.rung1` and on;
`--rounds 0` is the ladder of a list as it is.

**Two edits together** (`mergeEdits`) are merged as text is, by
the rules each changed, took out or put in: before, only two edits that both
left the number of rules alone could be tried together, so nothing went
with a rule taken away.

**Against the search before** (24 whole searches, on fresh seeds; tables in
[the journal](../journal/2026-12-24-18-round-123-the-rule-search-takes-away-as-well-as-adds-by-one.md)):
lists 27 points plainer with about the same DPS (−0.9 ± 0.8%), worth 4.5 ±
1.2% more by the price, for 1.2 times the CPU. Single lists end up to 7.2%
lower or 7.9% higher. Two batches of 20 before it, each with one pool of
places for all edits, came to −0.7 ± 0.7 and −0.2 ± 0.7%, and failed the
limits set for them.

*Dropped*: a search for damage alone, its ladder, then a search again. It
ended no better on six lists (+1.8 against +1.9%) for over twice the CPU.

*Deleted*: the four random edits a round. Of 20 whole searches with and
without them 17 ended in the same list, and the other three better without
(+0.4 to +10.6%). They were the only edits that could
add a press to the opener, so a search now drops an opener and never writes one.

### What a second rule for one press buys (round 88)

Nothing, since round 93 ("Noticing" below). Until then the player model
drew a reaction delay per rule, not per press: two rules that named the
same press drew twice, and the earlier draw pressed. For the 0.3 s player
that was noise; for the casual one a hole, and the guided search under
`--player casual` found it by itself: the edits it kept in round 88 were
mostly a second rule for a press the list already had, worth 6 points on
Gilberta's team, and on Estella's team a timer in place of "the combo
lights up and …". A `shows` filter had no delay either, so "Si's battle
skill, only if the button shows it" was pressed the moment it could start
where "while Artful Intent isn't up" cost a gauge's 3.6 s.

### The objective across starts (2026-11-22)

The owner (2026-11-22): "The whole point of this simulator is to discover
[the rules] for each team. If those rules are not currently possible for
the simulator to test, then we need to add them." Three questions had been
left to the owner because the search had no objective across the fight's
two starts (full energy, and the zero-energy companion
`examples/<team>-zero.scenario.json`): an edit kept at full energy could
lose from zero, and the zero start was only a veto.

**The objective:** every list is played on both starts on the same seeds,
and each seed is scored by the **mean of the two starts' DPS**
(`startsObjective`, ruleedits.ts; equal weights, an option of the
function). It is the team's expected DPS when half its fights
start with full bars and half from zero. Why this rather than one long
fight from zero in which the full-energy phase recurs: in play both starts
happen (a boss after the room's trash, with bars charged; a fresh attempt
or a retry from zero, "the harder fights" in the owner's words), and the
player plays one list in both; a fight from zero never returns to four
full bars at once (the bars refill one by one as SP is spent), so a long
fight from zero would only weigh the steady state and drop the charged
opening, which is a situation of its own. Each start is still 300 s
against the scenario's boss (Rhodagn, Lv 90): long enough that a setup costing early damage is judged over the
whole fight (below). Pairing: the per-seed mean of list B minus that of
list A, over A's mean (pairedGain on the objective's values), so the
standard error includes both starts' noise and their correlation. The
guided search uses it by default when the companion exists (`--objective
mean`; `--objective first` is the old objective, the given start with the
companion a veto; `--also none` drops the companion); the report gives
each kept edit's gain per start beside the objective's, and the final
check on fresh seeds per start. `efsim rules --compare` gives the same
verdict (the objective, each start's gain beside it). The cost: twice
the runs of a one-start search.

**Scenario variants and several start lists** (round 71, the
si-mimino-rossi-endmin-team report point 3: with the controlled operator
open, one search per operator found its own local optimum, a
Si-controlled one 9% below another start's list played with Si
controlled). `--guided` takes `--controlled-variant`, `--slot1-variant`, `--build-variant`
and `--scenario-variant`: each variant's scenario and its second start
join the starts (guided.ts `guidedStarts`), every list played on each
and scored by the mean over all of them, so the check's per-start lines
say which variant a list wins on (`--objective first` refuses them).
Several lists (or a folder) with `--guided` search from each, pair
what they found on fresh seeds from 3001 on every start
(`compareGuided`) and go on from the best one's (since round 133: "Where a
search begins"), which `--out` gets. Measured on the five
example teams (a scratch script, not kept; a with-lock ticket: 2 rounds, 12 directed
and 2 random edits, 4 / 12 / 16 seeds, 3 workers, each team plain against
one controlled-operator variant, the team's first operator that isn't
controlled; the three lists then on 24 seeds from 3001, four starts):

| Team (variant) | Runs plain → variant | Seconds | Kept plain / variant | Final lists, four-start mean against the best |
|---|---|---|---|---|
| Estella (Akekuri controlled) | 392 → 848 | 456 → 414 | an Akekuri ultimate hold / a Si ultimate hold | input −0.76% ± 0.40, plain −0.10% ± 0.32, variant best; plain is the best on both given starts (+2.8%, +3.3% on the input) and −2.1% on Akekuri controlled, where the variant's is the best |
| Ink Melt (Si controlled) | 312 → 640 | 120 → 207 | the same Si ultimate hold | the same list; with Si controlled the list plays 12k (the list has no filler of its own: the basic attack is the controlled operator's, Si's there, never Laevatain's) |
| Typhoeus, Perlica (Arcane controlled) | 360 → 864 | 186 → 566 | nothing / Arcane's combo rule up a place | variant +1.53% ± 0.35 on the input (the given starts the same, Arcane controlled from zero +8.7%) |
| Typhoeus, Kay (Arcane controlled) | 408 → 832 | 321 → 394 | nothing / nothing | the same |
| Si, Mimino, Rossi, Endmin (Mimino controlled) | 280 → 656 | 116 → 286 | nothing / nothing | the same |

The cost is the starts' count in runs (×2.1 to ×2.4 for one variant;
×1.56 in time over the five, which stops on a round that keeps
nothing); the benefit is a list that doesn't buy a gain under one
controlled operator with a loss under another (Estella) and an edit
only a variant's starts show (Typhoeus, Perlica). Kept as options: a
search without a variant plays as before. The examples' lists are
unchanged (round 71 is a tooling round).

**What tells the starts apart in play** (measured 2026-11-22, the three
questions, the lists against the edited lists on fresh seeds 1001–1032,
`scratch/startdiff.ts` per minute): the difference between the starts is
in the first one or two minutes, while energy is plentiful (full start)
or scarce (zero start); after that the two converge and the per-minute
differences are the chaos of moved Stagger windows. Visible cues that
say "energy is plentiful": **how many ultimates are ready at once**
(rank 4, new: `ultimates`; four at a full start, none from zero) and
**how full an ultimate's gauge is** (rank 5, new: `energy`, in percent of
its cost). Neither was sayable before (an `any` of pairs of `ultimate`
cues costs 10 a pair). A third, already sayable: another operator's
ultimate ready earlier than this one's (`ultimate` and `not ultimate`).
The rollouts' edits are made of them among other cues (`rolloutCues`).
Until round 113 an edit that gained from one start and lost from the other
was also tried split by such a cue; one search in 105 kept one. The rule
search's pool has the new cues too.

### Rule sets (2026-11-22)

The owner (2026-11-22): "Many teams can benefit from longer term strategy
against harder opponents. For example, any team with Arcane and someone
who can do an infliction other than nature can relatively easily apply
full strength corrosion as a setup phase in the beginning. If we add
support for sets of rules that are conditionally active. [...] we'd have
three sets of rules. Always active ones and then two sets for corrosion
applied and not applied states."

**The format** (schemas/rules.schema.json): `sets: [{ name, when, note? }]`
at the top of a list, and a rule's `set: <name>`; a rule without `set` is
always read. A list without sets is the always-active set alone (every
older list is valid as it was).

```json
{
  "sets": [{ "name": "corrosion setup", "when": { "statusLevel": { "status": "corrosion", "below": 4 } } }],
  "rules": [
    { "when": { "ultimate": "Arcane" }, "do": { "operator": "Arcane", "cast": "ultimate" } },
    { "when": { "infliction": { "element": "heat", "atLeast": 4 } }, "do": { "operator": "Arcane", "cast": "battle" }, "set": "corrosion setup" },
    { "when": { "not": { "infliction": { "element": "heat", "atLeast": 4 } } }, "do": { "operator": "Akekuri", "cast": "battle" }, "set": "corrosion setup" }
  ]
}
```

**Precedence: one ordered list.** The rules keep one priority order, the
set rules among the others, and a set rule is read only while its set's
condition holds (`effectiveRules`: its cue is "the set's condition and its
own", so the reaction delay covers noticing the phase too). Why not "the
active set's rules first, then the always-active ones": a player follows
one priority list in which some lines apply only in a phase; "ultimate
when ready" stays above the setup's presses, which that rule would put
below them, and the ordered list can still put a phase's rules first
where that's better (the search tries both places). **Learnability:** a
set's condition counts once (by its rank, as any cue), however many rules
it has: the player watches the phase, not each rule's copy of it.
**Reports** print each set and, on each of its rules, `[set: while …]`.

**The cue a setup needs:** `statusLevel: { status, atLeast?, below? }`
(rank 3): a reaction's level is the infliction stacks it consumed (1–4:
Corrosion's shred start, rate and cap; Electrification's strength),
Breach's and Crush's the Vulnerable stacks; 0 while it isn't on.
"Corrosion at full strength" is level 4. Its ramp to the cap (whole
seconds) isn't visible, so not a cue. Vulnerable and infliction stacks
were sayable already.

**Search moves:** the guided search proposes **setup sets**
(`reactionSetupEdits`): for a reaction whose element one operator's battle
skill inflicts alone (Corrosion: Arcane's Nature) and another operator's
battle skill inflicting one other element (Akekuri's Heat, Estella's
Cryo, Perlica's Electric), a set read while the reaction isn't at level 4
with two rules: at 4 stacks of that element, the applier's battle skill;
otherwise the inflicter's (from spare SP, 200, or whenever it can); after
the leading ultimate rules or first; with or without the list's own
presses of the applier moved into a set read while the reaction is up (so
they don't spend the stacks early). Corrosion's come first, then
Electrification's, Combustion's and Solidification's; at most 8 a round. **Rules moved between sets**
(`setMoveEdits`): each set rule out of its set, each always-read
battle-skill rule into each set. Every one is judged by play under the objective across starts,
so a setup that costs damage early and pays later is judged over the
whole 300 s of both starts.

### The search decides (2026-11-22)

The guided search under the objective across starts, with the new cues
and moves, on the three teams (300 s, 3 workers on 4 shared cores; each
team page's "Rules" has the list in plain words and the per-start
numbers). Gains on fresh seeds (1001…), the objective's (the starts'
mean), ± one standard error:

| Team | Rounds / runs / time | Kept | Fresh seeds | The open question |
|---|---|---|---|---|
| The owner's | 3 / 1,320 / 15 min | the Corrosion setup set (Akekuri's Heat to 4 stacks from spare SP, then Arcane's Nature) | +1.06% ± 0.33 (64; with the guard on Akekuri's ultimate the rules check asked for; +1.71% as found) | Estella's ultimate only while Staggered: no (−3.8% screened; +0.5% ± 0.4 on 32 fresh seeds) |
| Ink Melt | 6 / 2,780 / 35 min | Si's ultimate also waits for Combustion; Laevatain's ultimate waits for Corrosion; the Twilight hold back | +3.21% ± 0.73 (64; full +7.5%, zero −1.1%) | rule 7 with `shows`: no (−1.7% ± 0.8, both starts lose); the Twilight hold: kept (dropping it −2.3% ± 0.8) |
| Typhoeus's | 6 / 3,316 / 49 min | Arcane's and Liino's ultimates wait for the hover; Arcane's battle skill while the Stagger bar is below half | +8.62% ± 0.65 (32; full +7.9%, zero +9.4%) | (none open; a Corrosion setup: no, +0.13% ± 0.32 on 64 seeds) |
| Typhoeus's, Arcane INT (Hot Work) | 4 / 2,468 / 26 min, from the WILL list | Arcane's battle skill before Perlica's combo; flight from a 70% Stagger bar | +1.97% ± 0.81 over the WILL list on INT gear (32) | INT against WILL, each with its own list: −1.91% ± 0.60 (64): no |

Each question was decided by the measurement, not the start's veto: the
three gains of 2026-11-16 had moved with two days of engine changes (the
owner's Estella-on-Stagger flipped sign between the starts; Ink Melt's
`shows` edit became a loss from both), which the objective judged as
they are now. The split by a start cue had one candidate worth trying,
Ink Melt's Corrosion hold (+4.3% full, −1.9% zero on 64 seeds): read only
while two or more ultimates are ready, or while Si's gauge is at least
half full, it is +3.16% / +3.36% against the old list on the 64 fresh
seeds, against +3.21% for the plain hold, so the simpler hold stays (the
search's split move now also follows a kept edit that disagrees between
the starts). The new cues earn their place in Typhoeus's list (rule 5:
Arcane's gauge below half) and in the setup (Corrosion's level).

### Assumption switches (2026-11-16)

The architecture review's item 10: a recommendation is only as good as
the open readings under it (the Initial Stroke advice was +3% under the
data's reading of Si's Haste and −3% under in-game test 109's
alternative). A kit registers such a reading as data: `assumptions: [{
id, test, question, default, readings }]` on the kit, and a trigger with
`reading: { assumption, reading }` exists only under that reading
(schemas/kit.schema.json; the loader checks both), and so does a trigger
action with one (round 31, the round-32-control-end report point 4: a
reading that changes one action stays one line, not a duplicated trigger;
under another reading the action is marked `off` and skipped, the others
keep their places: Tangtang's stare and its freezing apply; the dive's
8-frame aura stays a trigger of its own, since a trigger's events set
off other triggers before the next trigger of the same event acts, and
as the dive trigger's last action it would act before them). The scenario's
`options.assume` chooses readings (`createContext` keeps the triggers and
actions of the chosen ones, each assumption's default otherwise). The first one is
Si's `si-haste-every-end` (test 109): `data` (the default: the Haste only
on the Inksoul's path) or `every-end` (Artful Intent ending with no
Inksoul gives it too: trigger `artful_intent_haste`). Laevatain's
`laevatain-twilight-clock` (test 21, 2026-11-22): `model` (the default:
the data's 15 s after her stop plus the holds the engine counts) or
`forgeborn` (1.8 s more, trigger `twilight_clock_excess`: the logs'
window-clock excess, which her other buffs show too; a sensitivity, not a
mechanism).

`efsim rules`, `diagnose`, `gear --rules` and the guided search take
`--assume <id>=<reading>` (run under it) and `--assumptions`: for each
other reading of an assumption the team's kits register, `rules` gives
the list's DPS against the reading in use and whether `--compare`'s
verdict holds, flips or is unclear there (a verdict: a gain or a loss
beyond twice the standard error, else noise; it holds when the same,
flips when opposite); `diagnose` gives the DPS and the findings that go
away or come; `gear --rules` and the guided search check the chosen gear
or final list against the start under it on the fresh seeds. A new open
reading needs only kit data. Measured (2026-11-16, the owner's team,
`efsim rules … --compare <the list with rule 9 pressing Si's battle skill
once, no Initial Stroke> --seeds 10 --fresh 32 --assumptions`): dropping
Initial Stroke is +0.35% ± 0.83 on the fresh seeds under the data's
reading (noise; the +3% of the hand-made comparison before the driver's
fixes no longer holds) and +2.84% ± 0.62 under test 109's alternative
(a gain), so the verdict is "unclear" there: test 109 decides it. The
whole command took 160 s on one worker under load.

### The player model (round 71, 2026-12-19)

The owner: the search "won't assume perfect adherence to an ideal
rotation. Instead it should simulate the random variations from a casual
player in reaction times and in how long it takes to notice the
condition is fulfilled to do battle skills and so on." Until round 71
every rule's delay from its cue's onset was 0.3 s ± 50% (uniform), the
same for every cue. A **player profile** (engine planning/policyplayer.ts,
PolicyOptions.player) gives each **cue class** (what the player must
notice) its own delay: a lognormal body (median, sigma) and a share of
onsets missed at first, whose delay is a slower lognormal (the heavy
tail), capped at 15 s. A delay is a uniform draw (common random numbers,
`policyDelay`) put through the class's quantile function, monotone in the
draw; what is noticed, and when it is drawn: "Noticing" below. Commands take
`--player tight|logs|casual|<profile.json>`; `efsim player [<rules.json>…]`
prints the profiles and each list's rules by class, and how each visible
state a cue reads shows on screen (engine `cueSigns`: the kit's
`visible.why`, "Si: the battle-skill button becomes Initial Stroke"),
which `efsim rules`' list prints too, as a "seen as" line under the rule
(round 72, the round-71-rossi-combo-ultimate report point 4: a team page
takes the player's wording from there, not from the kit file).

- **`tight`** has no classes: everything is noticed after the same uniform
  delay (`--reaction`, default 0.3 s ± 50%), buttons included, and a wait is
  counted exactly. It is every command's default, so the examples and the
  tests play it (team-ab all three); a report names the profile only when another is set
  (`gear --rules`, `diagnose`'s header and `gear-loop` always).
- **`logs`**: the development logs' players, calibrated below.
- **`casual`**: slower on top of `logs`, from the owner's own account of
  what they watch (below). A profile file may extend either
  (`{"extends": "casual", "delays": {"gauge": {"median": 1.2}}}`), so the
  owner's profile tightens as they learn (the SP gauge and the enemy's
  status icons first, by their own account).

**Classes** (PLAYER_CUE_CLASSES; the owner's description of the HUD,
2026-12-19):

| Class | Cue kinds | What the player sees (the owner) |
|---|---|---|
| icon | `combo` | "the icon telling the player the combo is available pops right into where players are usually looking at": the fastest cue |
| ultimate | `ultimate`, `ultimates` | an ultimate's icon lighting up (rank 4, a corner of the screen) |
| gauge | `sp`, `stacks`, `buff` | "SP gauge is a permanently visible gauge a bit below that point": quick once learned, "I'm still working on it". A visible buff (visibleBuffs: each has a sign besides its buff icon) reads as the gauge does: Si's battle-skill button showing Initial Stroke while Artful Intent is up is "comparable to the SP bar"; the buff icons themselves are "very small circle shaped icons … difficult to determine what buffs they are" and no rule reads one |
| corner | `comboCooldown`, `energy` | "Combo delays are much smaller progress bars on the bottom left corner … requires moving my eyes away from the battle … Often results in missed dodges if I do it. So, I tend to not look": mostly not watched (long delays, many misses) |
| stagger | `staggered`, `stagger` | the enemy's Stagger bar and its Staggered state |
| status | `infliction`, `status`, `vulnerable`, `statusLevel` | "vulnerable and infliction status can be seen as icons on the enemy … easy to see whenever you want, but I'm still getting used to paying attention to those too … I learned to just count in my head": a moderate delay with misses |
| mental | `finalStrikes` | a count kept in mind |
| timer | `since`, `rhythm` | "timers are pretty much impossible to do in my head": a wait timed in the head, misjudged both ways (`rhythm`, the enemy's next attack anticipated, takes the class's delay without the timer's error) |
| windup | `attack` | "most attacks are preceded by visual cues from the enemy's movement animation" (the owner, 2026-12-21): the enemy's wind-up seen, at most its skill's lead before the hit (round 82) |

#### Noticing (round 93, 2026-12-22)

The player notices things, not rules (engine planning/noticing.ts). Said
twice, or split in two by a condition, a list asks for the same presses,
so it must be worth the same.

- **Things.** Each condition a rule reads (a `not`'s too) is one thing,
  with the frame it last changed. A change is noticed a delay later, by
  its cue class; until then the player takes the thing for the opposite.
  What has long been so costs nothing: "Typhoeus's combo lights up and she
  hovers", seconds into her hovering, is as fast as the icon alone.
- **The button** a rule presses is a thing too, with or without `shows`:
  noticed a delay after it can be used and shows what the step wants
  (off cooldown, SP or energy there, the icon up), and again after each
  press of it. A battle skill's button is the gauge's class, a combo's the
  icon's, an ultimate's the ultimate's.
- **A gauge** is noticed as fast as an icon while the player looks there:
  "Where the player looks", below.
- **One draw per call.** A press is called for from the frame one of its
  rules holds until none does or it is pressed. One uniform draw, by that
  frame, says how attentive the player is meanwhile; each class turns it
  into its own delay. So a faster cue is still faster, but two wordings
  can't race, nor four battle skills waiting for the same SP: the list's
  first goes first.
- **A rule is followed** when it holds in the game and, by what the player
  has noticed, some rule for its press asks for it. "Some rule" is what
  makes a split rule free: as the condition between its halves flips, the
  player goes on wanting the same press.
- **The player's own skill**: what it changes at once (the SP spent, the
  cooldown started) is known at once, but the button.
- **A wait counted in the head** (`since`): the player's "7 s" is
  7 s × (1 + timerError × z), z standard normal clipped at ±2, one draw
  per press counted from, whichever rules read it. It ends, for a
  `not since` too, when the player's count does, with no delay of the
  timer class on top (until round 93 there was one, and a `not since` ended
  at the exact seconds). That class is left with an attack expected from
  the enemy's rhythm.
- A combo behind an older icon is noticed as its icon comes up and pressed
  once the shared key would fire it. So with every button that something
  only holds: who has already noticed it presses as the hold ends (an
  ultimate behind another's stop, round 124; the logs' players do so within
  0.5 s, mostly about 0.2 s, where noticing it anew would take 1.9 s), and
  one that gets ready during the hold is noticed as ever, its delay running
  through the hold. A rule set's condition is a condition
  of its rules like any other. What counts the Final Strikes since a rule
  fired starts anew for every rule of that press.

What this leaves out: a change undone before it was noticed is a fresh
change the next time, though the player never saw it go; and what changes
by itself on the frame after the player's own skill passes for that
skill's doing.

*Considered and dropped*:

- One draw per press occasion with the rule's slowest class for its delay.
  The wording still matters there: a cue that always holds has its delay
  over before the SP is there, and one half of a split rule can be slower
  than the other.
- A new rule waiting for its own conditions: a rule split by the enemy's
  infliction lost 23% (4 seeds), the player noticing each flip of something
  that changed nothing about the press.
- What the player takes each thing for kept per press, with a draw per
  glance (this round's first version). The code review broke it: any press
  made everything still being noticed known (the basic attack as a last
  rule: +5.4% ± 1.4 on Estella's list), and a condition that says nothing
  new ("SP at least 60" beside "at least 100") took part in the draw and
  so changed the delay.

#### Where the player looks (round 119, 2026-12-24)

The owner, asked how soon they notice that there is SP for the skill they
want next: "Noticing the SP depends on whether a battle skill is the next
thing I'm wanting to do in the fight. If it is, you can expect almost
immediate usage of the SP for a skill, if it isn't it could take me several
seconds. It really depends on where my attention is." And: "plus, it depends
on if I'm executing a specific sequence of skills that I've done so often
it's in muscle memory as well as a single cohesive unit in my mind as a
concept."

**The rule.** While no rule calls for a combo, the player looks at the
gauges: a change of one is noticed after the icon's delay, counted from the
change or from when that began, the later. While one does, by the gauge's own
delay, as before; whichever is over first counts. It holds for the whole
class: SP, the HUD's stacks, a visible buff, a battle skill's button. So
`logs` takes 0.89 s at the median and `casual` 1.21 s where it was 2.51 and
3.58; `tight` has no classes and stays.

- **A combo** takes the attention from the frame its icon is up and a rule
  wants it, before the player has noticed it: it pops up where they look.
  One that no rule wants takes none, nor one behind an older icon, where the
  rule names the icon (`combo`; one that waits for something else, "SP at
  least 100", holds behind an older icon too).
- **What a combo itself waits for** is always seen at a glance: with "the
  icon is up and her zone isn't", the zone's end is what the player watches
  for. Without this it was the zone's end that made them look away; casual
  lists gained up to 2.6% by it.
- **An ultimate** takes none: its icon is in a corner, and once noticed it is
  pressed. Counted like a combo
  ([tried](../tried/2026-12-24-sp-alone-at-a-glance.diff)), it kept the player
  from the gauges for a fifth of the fight on three lists, before they had seen
  it.
- **What the list wants next** needs no saying. Where a battle rule lacks more
  than SP, seeing the SP early changes nothing; a version that asked whether
  SP is the last thing missing, and nothing above it wanted
  ([a prototype's](../tried/2026-12-24-when-sp-is-seen-at-a-glance.diff)),
  played the lists the same but for the noise. So several amounts of SP are one gauge, each
  seen as it is passed, a skill's own cost too.
- **A rule above the combo's** is slowed all the same: the icon is what the
  player sees, whatever the list prefers.
- **A second look.** One field says since when the player looks there, for all
  gauges. So SP already noticed has to be seen again if a combo lights up
  before the skill is pressed. A memory per thing (the same prototype's) moved
  the lists by −2 to +4% and is a field each; the logs' players too take 1.3 s from their last
  press (below).
- **A rule's later presses** and the opener need no look at all: the second
  press of a sequence that waits for SP is made on the frame the SP is there.
  That is the owner's sequence in muscle memory. Its first press is wanted
  like any other. A longer one is two rules, the second's cue `since` the
  first's last press.
- **A rollout** that holds a rule back leaves its combo wanted, so the gauges
  stay slow meanwhile, where a list with that condition would leave the player
  free. Rollouts only propose edits; whole fights judge them.

**What the logs say**: the 50 presses whose last gate was SP
(scripts/probes/player/cue-causes.ts, 103 logs), in seconds, and the simulated
player's battle skills whose button was the last thing to come, pressed as it
was noticed (scripts/probes/player/gauge-waits.ts, five lists, 4 seeds):

| | n | p10 | p25 | p50 | p75 | p90 | > 5 s |
|---|---|---|---|---|---|---|---|
| the logs | 50 | 0.30 | 1.03 | 2.37 | 6.30 | 10.63 | 40% |
| nothing pressed since, nothing else ready | 24 | 0.27 | 0.40 | 1.57 | 5.83 | 6.53 | 29% |
| a combo or ultimate ready, and left | 8 | 0.30 | 0.47 | 2.70 | 6.23 | 10.03 | 38% |
| something else pressed since | 18 | 0.97 | 1.80 | 5.30 | 8.80 | 10.63 | 56% |
| the same, from that last press | 18 | 0.63 | 0.97 | 1.33 | 2.67 | 8.23 | |
| `logs`, before | 124 | 0.30 | 0.77 | 2.57 | 4.97 | 8.80 | 25% |
| `logs`, now | 253 | 0.27 | 0.57 | 1.00 | 2.03 | 4.90 | 10% |
| `casual`, before | 100 | 0.40 | 1.23 | 4.13 | 8.73 | 12.27 | 41% |
| `casual`, now | 207 | 0.37 | 0.67 | 1.47 | 3.10 | 6.87 | 15% |

The old player was nearer to the logs' waits: at the median the logs' players
take 2.4 s where the new one takes 1.0, and four times as many of their waits
last over 5 s. The logs can't tell a wait from SP saved on purpose, so they
neither show the rule nor refute it. It stands on the owner's account of their
own play, and `casual` is the player their lists are made for. `logs` follows
it too, and for this class is no longer a fit to the logs: a second way of
noticing for that profile alone isn't worth its lines. Hold-outs weren't read.

**What it changes** (48 seeds from 4001, both starts, 300 s; thousands of DPS
before → after and the paired change in %, its error 0.7 to 1.5):

| List | `casual` | `logs` |
|---|---|---|
| Gilberta's embers | 73.4 → 76.1 (+3.6) | 78.4 → 80.6 (+2.9) |
| Gilberta's new gear | 73.0 → 74.1 (+1.6) | 76.6 → 77.1 (+0.7) |
| Gilberta's / its precise list | 68.6 → 70.7 (+3.0) / 65.3 → 74.5 (+14.0) | 73.0 → 75.5 (+3.4) / 72.1 → 80.5 (+11.6) |
| Pogranichnik's / precise | 62.2 → 66.8 (+7.4) / 61.9 → 67.5 (+9.1) | 68.2 → 71.7 (+5.1) / 67.9 → 74.2 (+9.4) |
| Perlica's / precise | 60.3 → 65.2 (+8.2) / 57.0 → 61.5 (+8.0) | 65.2 → 68.8 (+5.5) / 62.7 → 69.2 (+10.3) |
| Arcane's / precise | 59.7 → 61.4 (+2.8) / 58.4 → 60.3 (+3.3) | 62.6 → 64.3 (+2.7) / 61.3 → 65.8 (+7.2) |
| Mimino's casual / the example | 57.8 → 60.8 (+5.2) / 55.8 → 60.1 (+7.8) | 61.3 → 64.2 (+4.6) / 60.3 → 66.6 (+10.5) |
| Mimino's new gear, casual | 62.3 → 64.5 (+3.6) | 66.6 → 67.3 (+1.0) |
| Typhoeus–Kay casual / the example | 64.0 → 66.5 (+3.9) / 63.1 → 65.7 (+4.2) | 67.2 → 70.3 (+4.6) / 66.6 → 70.2 (+5.4) |
| Typhoeus–Perlica | 55.3 → 60.5 (+9.4) | 59.4 → 63.7 (+7.3) |
| Estella | 39.5 → 43.1 (+9.2) | 42.3 → 45.7 (+7.9) |
| Ink Melt | 48.1 → 50.5 (+4.9) | 49.4 → 52.7 (+6.7) |

Gilberta's precise list is now her best under both players. The three best
teams stay (Gilberta's embers, new gear and own); under `casual`
Pogranichnik's passes Typhoeus–Kay (by 0.5%) and Perlica's passes Mimino's new
gear, which it does under `logs` too. The player is still the logs' kind:
`casual` makes 19.3 to 25.7 skill presses a minute on eight of the lists (18.7
to 24.4 before), `logs` 19.7 to 26.8; the logs' players a median 24.3, half of
them 22.2 to 28.4.

Lists compared or searched under `casual` or `logs` before this were played by
the old player. At a glance of 0.5 s in place of the icon's delay (tried with
SP alone) casual lists moved by a further −2 to +4%, and only teams within 1%
changed places.

*Considered and dropped*: [SP alone at a glance](../tried/2026-12-24-sp-alone-at-a-glance.diff),
a visible buff and the stacks as before: "while Artful Intent isn't up" and "if the button shows the plain
battle skill", one sign, were then up to 2.4% ± 0.7 apart. No delay of its
own for a gauge while something else is wanted
([the prototype's](../tried/2026-12-24-when-sp-is-seen-at-a-glance.diff), while
an ultimate counted too): a press that is held for long stops some lists (−30 to −55%).

**What a wording is worth**: nothing. Twelve of the thirteen of `node
scripts/probes/player/wordings.ts` play the Akekuri list to the hit as it
is written (casual, 8 seeds from 13101, both starts, 300 s: +0.0% ± 0.0
each; tight, that list and Estella's, 2 seeds: +0.0% ± 0.0 each), and
tests/noticing.test.ts holds that for every player on a list of its own.
The thirteenth, a rule for each skill a button shows, says more: the player
has to read the button whenever it changes. It gains nothing beyond the noise: on
the Akekuri list with Si's battle skill at 100 SP whatever the button shows
−0.5% ± 1.7 (casual) and −0.3% ± 0.2 (tight), with Mimino's so +1.3% ± 1.6
and −1.7% ± 1.0 (12 seeds from 13101). Until round 98 it skipped the look
after each press, worth +5.6% ± 0.6 and +5.3% ± 0.4 to the casual player:
a button not looked at yet was taken for usable. Before round 93, under the casual player (24 seeds from 13101, both starts, on the
engine before round 91):

| Wording | Mimino's list | Gilberta's | Perlica's |
|---|---|---|---|
| each rule twice | +22.2% ± 1.3 | +16.1% ± 1.4 | +19.1% ± 1.1 |
| twice, the copy with a condition that always holds | +17.2% ± 1.3 | +13.6% ± 1.5 | +14.9% ± 1.1 |
| twice, the copy from 101 SP | +12.5% ± 1.4 | +10.8% ± 1.8 | +7.9% ± 1.1 |
| split by the enemy's infliction | −15.1% ± 1.6 | −7.9% ± 1.8 | −14.1% ± 1.1 |
| split by a half full Stagger bar | −0.5% ± 1.9 | +0.0% ± 1.7 | −1.8% ± 1.4 |
| "at least 0 SP" for "at least 100" | +5.3% ± 1.4 | +1.4% ± 1.1 | +1.7% ± 1.2 |

Under the player of round 119 all twelve are again +0.0% ± 0.0, `casual` and
`logs`, on Gilberta's embers list, the Mimino example, Typhoeus–Perlica and
Estella's (16 seeds from 13101); among them, since that round, a state that
changes a button said by the button.

Lists compared under `casual` or `logs` before 2026-12-22 were played by the
old player; they are redone with the next search (`shut`).

**What moved** (every example and variant list, 32 seeds from 1001, both
starts, the rule's code at adf92fc3 against main before it, 0944b766; both
with round 91's hit-stops and with `combo-window-cooldown` `trigger`, which
is to become `shut`):

| List | tight | casual |
|---|---|---|
| estella-si-akekuri-arcane | 57,428 → 58,075 (+1.1% ± 0.3) | 45,120 → 43,209 (−4.2% ± 1.2) |
| ink-melt | 57,970 → 57,744 (−0.4% ± 0.7) | 51,624 → 49,325 (−4.5% ± 1.1) |
| si-mimino-rossi-akekuri | 81,712, unmoved | 63,693 → 60,793 (−4.6% ± 1.4) |
| typhoeus-arcane-liino-kay | 94,942 → 94,661 (−0.3% ± 0.5) | 56,057 → 60,687 (+8.3% ± 1.4) |
| typhoeus-arcane-liino-perlica | 68,496 → 68,995 (+0.7% ± 0.7) | 51,670 → 53,075 (+2.7% ± 1.2) |
| estella-si-akekuri-arcane-casual | 55,563 → 55,749 (+0.3% ± 0.4) | 45,374 → 43,744 (−3.6% ± 1.0) |
| si-gilberta-rossi-akekuri-precise | 90,819, unmoved | 67,774 → 66,381 (−2.1% ± 1.6) |
| si-gilberta-rossi-akekuri | 89,464, unmoved | 72,686 → 70,408 (−3.1% ± 1.2) |
| si-mimino-rossi-arcane | 65,388, unmoved | 55,876 → 54,523 (−2.4% ± 1.3) |
| si-mimino-rossi-endmin | 69,218, unmoved | 53,366 → 54,430 (+2.0% ± 1.4) |
| si-mimino-rossi-perlica | 67,653, unmoved | 56,776 → 53,503 (−5.8% ± 1.5) |
| typhoeus-arcane-int | 58,832 → 58,228 (−1.0% ± 0.7) | 52,233 → 49,015 (−6.2% ± 0.9) |

Under `tight` a list that names each press once plays the same fight to the
hit. The five that name one twice move, only Estella's beyond the noise
(+1.1%): there a rule that takes over from another rule for the same
press costs no new delay (without that, +0.6% ± 0.3), and the two rules
share their draws.

The casual player loses 2 to 6% on most lists and gains on the two
Typhoeus lists. Two parts of the rule fit that, their shares not split:
looking at a button now takes time, and "and she hovers", long true, no
longer slows Typhoeus's combo and the ultimates to the gauge's class. The casual wordings the hole had shaped are Estella's two: the
timers of the promoted list (rules 3 and 11) and Akekuri's battle skill
said twice in both. The others were found by precise players or already
said each press once.

**The delays' numbers keep their meaning.** The calibration below measured
each logged press from the last gate that opened before it, by that
gate's class. That is what the player now draws: the last thing to change
decides, by its own class. Before, the slowest class of the whole rule
did, which no log had measured, so nothing needs to be read again
from the logs.

#### The precise player's free presses (gone, round 98)

Until round 98 `tight` had a mode of its own: a rule's whole cue was one
thing, and a button cost no look, so a rule that didn't say its SP (Si's
battle skill while Artful Intent isn't up) or whose `shows` came true
(Mimino's MOVE 1) was pressed on the frame it became possible. The free
presses were worth a different amount to each list, so a precise ranking
was partly one of how far each search had used them. What the change cost
the example lists, unchanged (32 seeds from 1001, 300 s, against 28e0776c):

| List | full energy | from zero | both starts |
|---|---|---|---|
| estella-si-akekuri-arcane | 54,178 → 51,112 (−5.7% ± 0.6) | 49,964 → 49,317 (−1.3% ± 0.7) | −3.6% ± 0.4 |
| si-mimino-rossi-akekuri | 74,042 → 73,455 (−0.8% ± 1.1) | 71,906 → 70,951 (−1.3% ± 0.8) | −1.1% ± 0.7 |
| typhoeus-arcane-liino-kay | 82,485 → 82,292 (−0.2% ± 0.9) | 80,344 → 78,926 (−1.8% ± 1.0) | −1.0% ± 0.7 |
| typhoeus-arcane-liino-perlica | 65,832 → 66,650 (+1.2% ± 1.3) | 62,810 → 61,476 (−2.1% ± 1.2) | −0.4% ± 0.9 |
| ink-melt | 56,610 → 57,147 (+1.0% ± 1.3) | 50,615 → 49,930 (−1.4% ± 1.2) | −0.1% ± 0.8 |

Before round 97 the Akekuri list lost −7.8% by the same change; why it is
less now wasn't looked into.

Reports flag the hard classes a list reads (corner, timer: `efsim player`,
gear-loop's report), since the owner's cost of looking at a corner bar (a
missed dodge) isn't counted: prefer a list without them at the same
damage. What it is worth: 2 s on the ground once a minute costs about 2%
of a team's DPS, 3 to 4% where Laevatain is controlled
([failed-dodge.md](failed-dodge.md)), so a rule that costs one dodge a
minute has to gain more than that.

**A press timed by a ring** (round 89; KitSkill.pressRing, buttons.ts
`pressRing`). The game closes a ring on Rossi's sequence 2 icon
(ShowComboRingQte): 0.5 s after the icon lights, a press counts as
perfect for 0.4 s, one more Vulnerable stack. A player watches it close
and presses in it, so the driver holds the press while the ring is on
its way (no later rule presses that operator's other skills meanwhile)
and makes it the frame it is on, whatever the rule's delay. Until then
the 0.3 s player always pressed 5 to 13 frames after the icon, before the
ring. The logs' players: about 45 of 53 presses fall in the ring, 7 before
it (scripts/probes/rossi/sequence2.ts). A profile's `ringMiss` is the
share it doesn't wait for and presses by its reaction alone: `logs` 0.17,
`casual` 0.35 (judgement), `tight` none. The search tries both frames
(search.ts timingChoices).

**Not modelled.** An enemy-status count read a step early (a miscount
that presses before the stacks are there: only late presses and misses
are); a visible buff's other signs (Si's pulled-out Inksoul shows her
Artful Intent in the world, the owner: "easiest to determine from the
inksoul", an easier cue bought with Initial Stroke's SP; the profile
classes her buff cues as the gauge's either way, so a list pressing
Initial Stroke isn't rewarded for it, and the tactical help of the Inksoul
against a moving enemy isn't either: no enemy moves, so a delayed effect
always lands; the owner, 2026-12-19: the Inksoul "can help ensure they
hit too", Gilberta's battle skill "feels unreliable as enemies that are
not affected by the crowd control feature, often move out of its range
before it applies the infliction"); the opener (planned,
no delay, as before); a press on a cue that has just gone (the player
would still make it: here a rule that no longer holds isn't followed).

**The logs' calibration** (scripts/probes/player/reaction-delays.ts; its
README line; `--from <rows.jsonl>` re-prints without replaying). For each
logged press of a battle skill, combo, ultimate or finisher in each
development log's replay (the log check's own run), the probe walks back
from the press while engine `startsNow` still holds the skill (steps of 6
frames, up to 20 s, then refined frame by frame): the delay is the press
less the first frame of that run, and the gate that held the frame before
it names the cue (window shut → icon; the ultimate's energy → ultimate;
team SP → gauge; the Stagger bar for a finisher → stagger; a kit
condition, `unavailableBy` → condition; the cast lock of the operator's
previous action → lock, not a cue). Presses the replay forced (the check
opened their window or topped up their resource: delay 0) and runs reaching
the 20 s look-back (censored) are left out of the fits. Over 103 logs,
3781 presses (2026-12-19, main d7384bdd's code):

| Gate | n | p10 | p25 | p50 | p75 | p90 | > 5 s | fit: median, sigma, miss (median, sigma) |
|---|---|---|---|---|---|---|---|---|
| icon (combo window) | 1039 | 0.30 | 0.47 | 0.87 | 1.52 | 3.17 | 4% | 0.87, 0.87, 2% (6.4, 0.27) |
| ultimate (energy) | 177 | 0.29 | 0.70 | 1.87 | 3.93 | 7.37 | 19% | 1.87, 1.28, 0% |
| gauge (SP) | 53 | 0.31 | 0.87 | 2.00 | 6.30 | 10.51 | 38% | 2.00, 1.47, 11% (8.4, 0.36) |
| stagger (finisher) | 38 | 0.28 | 0.54 | 0.98 | 1.63 | 1.85 | 0% | 0.98, 0.81, 0% |
| condition (kit) | 36 | 0.63 | 0.79 | 1.90 | 3.01 | 4.63 | 11% | 1.90, 0.99, 0% |
| lock (not a cue) | 1780 | 0.20 | 0.40 | 0.97 | 2.27 | 5.30 | 11% | |
| forced / censored | 457 / 199 | | | | | | | left out |

The fit (the probe's `summarise`): the body's median is the delays' p50
and its sigma ln(p75 / p25) / 1.349; the miss share is the share past 5 s
beyond what that lognormal puts there, the misses' lognormal the median
and log sd of the delays past 5 s. The profile's delay is that mixture's
quantile at the draw (policyplayer.ts cueDelaySeconds): `logs`' icon
class gives a median 0.89 s and a 90th percentile 2.93 s against the
logs' 0.87 and 3.17. The controlled operator's combos are a little faster
(p50 0.83 s, > 5 s 1%) than a teammate's (0.87 s, 5%); the `logs` profile
takes all presses. Caveats: the ultimate and gauge classes are upper
bounds (a player saving an ultimate or SP for a moment of their own reads
as a slow press; the gauge's 38% past 5 s is mostly that), and the
engine's own timing error (a window or a cost the replay reaches early)
reads as delay too. Classes no log isolates take an analogy: status and
mental the condition presses' fit (a kit condition is mostly a status or
a buff), corner the gauge's body with a fifth of the onsets missed (the
owner: "I tend to not look"), timer the icon's reaction once the counted
time has run, with a 15% timing sd, and windup the Stagger class's fit (round 82: no log records an enemy's attack; the Stagger bar is the other cue read off the enemy itself).

**Expected cues** (round 117; not in the model, on purpose). The owner,
2026-12-22: experienced players seem to have inhuman reaction speeds on
combos because they aren't reacting, they're anticipating. If so, one
player presses sooner on an icon their own skill was sure to light than on
one that came as a surprise. The logs, 1090 combo presses with an icon and
its cause (scripts/probes/player/cue-causes.ts, 103 logs), after leaving out
what says something else (below), in seconds:

| The icon came from | n | p10 | p25 | p50 | p75 | p90 | ≤ 0.1 s | ≤ 0.2 s |
|---|---|---|---|---|---|---|---|---|
| an own battle skill, combo or ultimate | 376 | 0.13 | 0.30 | 0.53 | 0.83 | 1.17 | 9% | 15% |
| an own basic attack | 159 | 0.23 | 0.37 | 0.63 | 1.00 | 1.33 | 4% | 9% |
| a trigger's hit, an Arts Burst | 34 | 0.20 | 0.33 | 0.50 | 0.77 | 0.90 | 0% | 15% |
| a teammate's own attack | 1 | | | | | | | |
| none of these (a buff's end, a status the replay places by itself) | 53 | 0.00 | 0.00 | 0.00 | 0.77 | 1.10 | 55% | 57% |
| no icon: the end of an own action | 1213 | 0.10 | 0.20 | 0.47 | 1.03 | 2.07 | 13% | 25% |

- **There are hardly any surprises.** Of the 1090 icons 3 came from a
  teammate's own attack; nearly every one is lit by something the player did.
  The `logs` profile's icon numbers are the numbers of expected cues already.
  The one surprise there is, the enemy's attack, no log records: 38 presses
  of the four operators whose combo it lights have no delay to read.
- **How sure the cue was makes no difference.** Inside one log, icons lit by a
  skill that lit the same icon in at least three quarters of its other casts
  in the fight, against icons of a skill that did so less often: the sure ones
  are pressed 0.03 ± 0.06 s later (38 logs, 205 presses), quicker in 47 ± 6%
  of the pairs. An own attack that usually lights it: later too, 0.27 ± 0.19 s
  (16 logs).
- **An own skill's icon is pressed sooner than an own attack's**, by 0.24 ±
  0.05 s inside one log (50 logs, quicker in 68 ± 3% of the pairs). Why isn't
  known; by the line before it isn't how sure the player could be.
- **Players differ more than cues**: the medians of the logs with six or more
  such presses go from 0.27 s (the quickest tenth) to 0.87 s (the slowest),
  and the share within 0.2 s isn't one share for all (chi² 145 on 72). That
  is what profiles are for.
- **Part of a long delay is another press**: in 320 of the presses the player
  pressed something else between the icon and the combo. From that last press
  the delay is 0.50 s at the median, as from the icon where there was none
  (0.53 s); from the icon it is 1.60 s.

Left out, in steps: a press after another press (one thing at a time, not a
slow look), a combo with a ring to wait for, one whose icon came behind an
older icon or in an ultimate's stop. 104 more combos had no icon in the
replay at all, nor anything near them that lights one (the enemy's 38 among
them): it opens the window at the press, so they say nothing. Where the opener
lands up to 8 frames after the press, the delay counts as 0 (most of the
table's last row but one). A press during a cast can't be told from a
buffered one; the end of an own action has a row of its own, as the delay at a
moment the player surely knows, and its median is hardly shorter than an icon's. A cooldown's
end is the last gate of 2 battle skills and of no combo (a trigger during the
cooldown is lost), SP the last gate of 53 presses (32 with no other press
between, a median 1.60 s), too few to split. The placement's error of a frame
or two should be in every row alike.

**What it would change**: 18 lists of the example and the owner's teams, 300 s,
48 seeds, both starts, the change of each list's DPS in % (its error 0.6 to
1.5), a prototype in the lean core
(docs/tried/2026-12-24-expected-combo-icons.diff):

| The player | `casual` | `logs` |
|---|---|---|
| own skills' icons at 0.69 of the others' delay, as the logs have it, the average kept | −2.1 to +2.2 | −0.9 to +2.0 |
| own skills' icons as the quickest third of the logs presses them (0.30 s) | +0.1 to +8.5 | +0.5 to +4.6 |
| own skills' icons at once | −1.0 to +10.0 | −1.1 to +5.7 |
| a combo's delay from the last press where that came after the icon | +0.6 to +4.7 | −1.1 to +2.3 |

The order of the teams changes only between neighbours up to 3.5% apart, of two
lists for one team only those within 2.1% change places, and the owner's new
gear stays 5 to 9% ahead of the old. In most teams
nine icons of ten are lit by an own skill (Typhoeus's half, Perlica's and Ink
Melt's two thirds), so a shorter delay for those is mostly a quicker player,
which a profile file says already.

**So it isn't built.** It would take a `by_skill` flag on the core's
`OpenWindow` (from the trigger's `Origin`), a second delay table on a combo's
things, a field and three numbers a profile, in both engines: about 40 lines
of the core and 15 of the compiler, no new state beside the flag; a list
reworded plays the same under it. What would reopen it: logs of players
known to be casual, or a kit whose icons teammates' own attacks light.

**The gauge was the number to doubt**, which round 119 took up ("Where the
player looks", above). What decides between lists is how fast
the player sees SP cross a cost, and that class rests on 53 presses, most of
them perhaps SP saved on purpose. Under the icon's numbers for the gauge at all
times (round 117, scripts/probes/player/lists-by-player.ts):

| | `casual` | `logs` |
|---|---|---|
| the lists made for a precise player (four Si teams) and the Mimino example | +5.4 to +17.1% | +6.7 to +15.0% |
| the lists made for a casual one (the same teams) | +2.5 to +8.3% | +0.8 to +4.1% |

With it Gilberta's precise list, 5% behind under `casual`, is 6% ahead.

Every profile's numbers (`efsim player --player <name>` prints median,
mean, 90th and 99th percentiles and the miss share per class; the gauge's
only while a combo is wanted, the icon's otherwise):

| Class | logs median / mean / miss | casual median / mean / miss |
|---|---|---|
| icon | 0.89 / 1.38 s / 2% | 1.21 / 1.94 s / 4% |
| ultimate | 1.87 / 3.47 s / 0% | 2.61 / 4.49 s / 5% |
| gauge | 2.51 / 4.52 s / 11% | 3.58 / 5.44 s / 15% |
| corner | 2.74 / 4.19 s / 20% | 5.04 / 6.13 s / 35% |
| stagger | 0.98 / 1.36 s / 0% | 1.34 / 2.03 s / 3% |
| status | 1.95 / 3.08 s / 2% | 2.79 / 4.24 s / 8% |
| mental | 2.03 / 3.28 s / 5% | 2.97 / 4.46 s / 12% |
| timer | 0.89 / 1.38 s / 2%, sd 15% | 1.21 / 1.94 s / 4%, sd 35% |
| windup | 0.98 / 1.36 s / 0% | 1.34 / 2.03 s / 3% |

**`casual` is judgement, not measurement**: no log records a casual
player (uploaders who export their fights are likely better than
average). On top of `logs`, every body median about ×1.3; the misses
raised where the owner says they don't look (the SP gauge 11 → 15%, the
corner bars 20 → 35%) or count in their head (enemy statuses 2 → 8%, a
mental count 5 → 12%); the icon and Stagger cues stay the quickest (the
icon "pops right into where players are usually looking at"); a timer's
sd 35% of its length ("pretty much impossible to do in my head"). A
profile file changes any of it.

**The example lists by class** (`efsim player examples/*.rules.json
--player casual`): the Si–Mimino–Rossi–Akekuri list is ultimates
(rules 1–4, rule 2 also an enemy status, rule 3 the Stagger bar), icons
(5–8, Akekuri's also reading her ultimate's own state) and gauges (9–12,
SP and Si's button), with one corner bar since round 88 (rule 10, Rossi's
ultimate gauge at half). The
Typhoeus–Kay list reads gauges (Typhoeus's arrows and hovering, SP), icons,
Liino's and Kay's own states and one enemy status (Nature); the
Typhoeus–Perlica list gauges, icons and Liino's song; Estella's list, since round 88, enemy statuses, two timers
(rules 3 and 11) and a corner bar (rule 5, Si's combo's cooldown), its
-casual variant none of them; Ink Melt none hard.
