# The timeline engine

Part of the [design](../design.md): The engine's input, the stepping API, time and skill timing, the simulation model, the modules (core and planning) and the order within a frame, and the result.

## Input: Scenario

```ts
Scenario {
  team: Loadout[]          // 1–4 operators
  enemy: { id, level, count?: 1 }
  duration: Frames
  rotation: Rotation
  options: { crit: "expected" | "never" | "always" | "rolled", seed?, rounding: … }
}
Loadout {
  operator: CharId, level, promotion, potential,
  skillLevels: { basic, battle, combo, ultimate },   // 1–12
  weapon: { id, level, refinement }, gear: GearPiece[]
  food?: ItemId            // a food buff, eaten before the fight
}
```

**Food buffs** (`Build.food`, since 2026-10-22): one UseItemTable item per
operator (all 36 food buffs share one stacking key, so the single field is
the game's rule). The loader (`packages/data/src/foods.ts`) takes the items
whose buffs persist on one operator and reads each buff's attribute
modifiers (BuffData `buff_common_*_potion_*`) at the item's blackboard
values; a buff that does anything else (dispel, heal, damage modifier) or
lasts other than the item is refused. Their lines go into the stat panel
like gear lines (`food <name> (<buff>)`, e.g. the stew's 180 ATK in the flat
slot), for the food's duration (300 s) from the fight's start: the timeline
switches to the panel without them at the end (`panelAt`), the log checker
by hit time. Defensive lines (DMG taken, heal bonuses) are panel lines no
damage reads. DEF +x% uses formula item 1, whose formula isn't known: it's
kept out of DEF (`StatLine.unmodelled`), and whatever reads DEF (kit
values) refuses it, so it never counts as nothing silently (in-game test
98). Items used in battle for an instant effect (heals, ultimate energy)
aren't foods; a build naming one gets the reason.

## Rotation

All three reference simulators take absolute timestamps and, when an action
is illegal (not enough SP, cooldown not ready, combo window closed), run it
anyway with a warning. That breaks search: changing one operator invalidates
every timestamp. So rotations are **programs** the engine schedules:

1. **Action list (MVP):** an ordered list of actions per operator
   (`{ operator, action, after?, at? }`; actions are basic chain segments,
   battle skill, combo, ultimate, swap). The engine runs each at the
   **earliest legal frame** given SP, energy, cooldowns, combo windows and
   animation lock. An explicit `at` frame is allowed for reproducing
   published timelines (ZMDLogs casts, End-DPScope scenarios); if it isn't
   legal there, that's an error.
2. **Generated on the fly (later, for search):** the action list isn't
   given up front. A **battle policy** chooses each next action from the
   current state while the battle runs, and the search explores the tree of
   possible choices (see [stepping API](#stepping-api)). Simple priority
   rules ("ultimate when ready, combo when its window opens, else battle
   skill if SP ≥ cost, else basic") are just one policy.

An illegal action is always an error in the result, never silently run or
skipped.

## Stepping API

The engine's core is a **state machine**, not only a `simulate()` call, so
the same code serves recorded rotations and interactive search:

```ts
init(bundle, scenario) → State
advance(state) → { state, decision? }   // run until the next decision point or the end
legalActions(state) → Action[]          // what can be done now, with earliest frames
apply(state, action) → State            // or an error if illegal
fork(state) → State                     // cheap copy for branching
evaluate(state) → partial Result        // damage so far, resources, timings
```

- A **decision point** is a frame where some operator can act: an
  animation lock or cancel window ends, a combo window opens, SP or energy
  becomes enough, a cooldown ends. Between decision points the engine runs
  events only.
- **Recorded rotations** are a driver that feeds the action list into
  `apply` at each decision point. `simulate(bundle, scenario)` is that
  driver, run to the end.
- `apply` ends with what the action lands on its own frame done: another
  press on that frame is judged after it, by every driver alike (round 97;
  before, on the SP and the hit-stops from before it).
- **Search** is a driver too: at each decision point it asks a policy or
  evaluator for candidate actions, `fork`s the state per candidate, and
  explores the tree (beam search, Monte Carlo tree search, or similar;
  *open*). The evaluator scores partial states, e.g. damage so far plus an
  estimate of what the resources and buffs on hand are worth.
- This is why state must be **plain data** with cheap `fork`, and why
  `legalActions` must be fast and exact: search calls them at every node.
- The Rust port implements the same API; drivers can stay in TypeScript at
  first, calling the Rust engine, or move over later.

## Time

Integer frames at **30 FPS**, the game's own timeline unit (verified across
all operator SkillData files; Zero Sanity's 120 and old Endaxis's 60 are
tool choices). Seconds appear only for cooldowns, buff durations and table
values, and are converted once at load with a documented rounding rule.

A time stop or hold moves what is scheduled (hits on the way, delayed
actions, timers, a current action's end); the presses of a pre-planned
rotation (`simulate`'s list) keep their frames, since each is applied at
once, before earlier landings: a test of a stop's effect on the next press
uses rules or the search, which decide at the time (round 19, the
break-hold report point 4).

**Slow-downs** (engine `slowDown`; rules from Endaxis's time runtime, read
not copied, 2026-10-18): an ultimate's `UltimateTimeAction` (time stop) and
global-layer `TimeDilationAction`s (a combo's slow-down) scale time for
everyone but the caster. The world (enemy statuses, inflictions, DoT ticks,
every buff including the caster's, combo windows, energy blocks)
and the other operators (their hits on the way, delayed actions, current
action) lose the frames the slow-down takes; skill cooldowns run on raw
time (the logs, in-game test 18: 58 combo pairs come back within their
cooldown plus less than the stops between), and so do team SP's regen and its pause after a spend (the logs:
the replay's SP shortfalls drop from 20 to 13 of 38 logs). Overlapping slow-downs: the lowest scale counts, except
that a combo's slow-down doesn't hold an operator whose own combo's slow-down runs as it starts (combos pressed
together each run on their caster's clock; a cast started inside a running slow-down isn't held by its rest either:
slowDown shifts only what was scheduled; engine assumption `combo-overlap`); a reset (SkillTiming.resets: a dilation back to scale 1 in a
priority tag, Arcane's combo at its frame 9) ends every running slow-down of its priority, its own too, and gives
the clocks back what they would still have lost (engine assumption `combo-reset`, clock.ts `resetSlowdowns`): only to what
the slow-down held, not to an operator it spared nor to a skill pressed inside it, Arcane's own combo first of all (round
97: her touch comes no sooner after her cast event inside a teammate's combo, 37 of them, than elsewhere, 203;
scripts/probes/timing/reset-touch.ts). What was made inside it and belongs to no cast gets time back all the same: right
for a buff, a status and a burst, which its rest had held as they were made; too much, by its rest at most, for a combo
window, an infliction and a trigger's own hit, which nothing had held and which don't say when they were made. The engine shifts
what comes after the slow-down's start by the lost frames, which is exact
for a stop and, for a partial slow-down, for everything after it ends;
for an operator still in its own ultimate's stop (which another
ultimate's stop or a combo's slow-down doesn't hold), from that stop's
end, so what's due right then comes on time (Liino's Cosmovoice at her
frame 77 across Xaihi's stop in dbae; Rossi's ultimate crit buff at its
frame 58 across Si's combo slow-down in 9a80).
A later spend never shortens the pause after an earlier one.
Curves: inline Unity curves are evaluated (Hermite); of the named ones only
`ComboSkill` (0.01 for 40% of the duration, up to 1 at 93%, ramp taken as
linear) and `RESETto1` are known; a HitStopAction's are below. Not
modelled yet: jumps (Ti3).
**Layer-1 dilations that aren't a control hold no clock** (round 35,
docs/journal/2026-12-02-21-round-35-freezes-a-layer-1-dilation-holds-no-clock-the.md):
the data's layer-1 TimeDilationActions on an operator or on the enemy
read as their animation only, and the engine leaves them out. On an
operator: Mi Fu's Trail and Mangle runs one at ×1.25 on herself over its
first 15 frames, and its mangle still comes at its kit frame (median 24.8
after the flurry's 3, n 17; 21.6 if sped: scripts/probes/freezes/mifu-speedup.ts);
a Crush's, Breach's or Shatter's own dilation (buff_physical_do_crushed,
_do_fracture, _handle_cryst_break: curve interrupt_weakness on the enemy
and the status's source, 2 / 6 / 11 / 14 frames by the stacks consumed)
doesn't hold the attacker's next press (a27b 32.47 s, d4fb 112.35 s:
scripts/probes/freezes/attacker-next.ts). On the enemy: that same
dilation holds no debuff (d572's Mi Fu combo Susceptibility ends on time
across her 4-stack Crushes; as a hold, docs/tried/2026-12-02-physical-freeze-holds.diff
measured worse), nor does the Stagger Node's (buff_common_mini_poise_break,
the same slot and priority: engine assumption `break-hold`'s evidence),
nor Last Rite's combo's (below). The ultimates' layer-1 self-dilations at
their frame 0 are RESETto1 (scale 1 for 1 s, priority -2059842104: they
end the caster's own layer-1 dilations of that priority, the HitStopActions'),
holding nothing. A layer-1 dilation on an ability entity does play its
own timeline slower (Pogranichnik's harasses, frame 9 → 18), and the
freezes below are controls.
**Hit-stops** (round 34; TriggerAction `timeDilation`, clock.ts
`dilateClocks`): a kit names the BuffData buff a hit creates and on whom
(`self` or `target`), or (round 52) a SkillData skill's own dilation by
its timeline action's frame (`skill`, `frame`: kits.ts skillDilationOf,
targetSource 1 and 4 the owner, a curve the compiler doesn't know only
with the kit's own `scale`; `gamedata dilations --targeted` prints each
skill dilation's frame); the loader reads its one TimeDilationAction's curve
(sampled mid-frame as a slow-down's) and its effectTargets (targetSource
4 the holder, 1 the source, 0 the context's target), and the engine
holds each clock it names by the frames the curve takes (Σ 1 − scale; an
operator's by what it has taken when each frame is reached): the
owner's own clock (its current action, so its next press, and what that
cast still has to do; not a projectile or entity already out, round 91:
Tangtang's spouts tick on time through her battle skill's stops; not the
buffs on it but those that end with the cast: they run on, round 89:
Rossi's Wolven Blood ends on time across her combo's hit-stops, and held
by them 8f32 lost 50 plain hits and 1b17 28; not its Arts
Bursts), as a perfect dodge holds the dodger, and the enemy's (its
timers, statuses per `freeze-ramp`, the debuffs on it, `stagger-freeze`),
as a freeze does, what a running freeze holds counted once; it isn't a
control, so a control-immune enemy is held too. The world's clock runs
on. Typhoeus's 5th arrow (buff_chr_0034_typhoea_normal_skill_hitstop,
created on her: 0.35 s at ×0.135 on her and her target, 8 frames held)
holds her hover's end (frame 15 + 8), her shot's end and so her next
press, and its burst's timer on the enemy (10 + 8); the trigger runs
after the frame's hits (`afterHits` with `delay` 0: the projectile's
hit-stop clip comes after its damage clip, so after the burst's
landing). The logs: her next grounded attack after a 5th shot comes 25–36
frames after the burst, 27–31 in most (unheld it could come 18–22 after
it; scripts/probes/hitstop/next-press.ts). A delayed hit whose cast's
hit-stop holds the enemy at its landing carries the held frames
(KitHit.enemyHeld, derived by the loader), which the log check adds to
its logged frame (logcasts.ts `loggedFrames`). The log gives that
arrow's ms anywhere inside the hit-stop; the log check takes its cast's
start from the burst then (logcasts.ts `delayedStarts`). The data's
other two "hitstop" buffs aren't this: Si's
(buff_chr_0036_jsspsi_normal_skill_hitstop) is her Immobilization, a
layer-1 scale-0 dilation of the enemy alone (a control: the freeze
below), and Last Rite's combo's (buff_chr_0026_lastrite_combo_skill_hitstop,
2 s at scale 0 on her target, not a control) read as a 2 s hold of the
enemy's clock made all her logs worse (docs/tried/2026-12-02-lastrite-combo-freeze-holds.diff):
left out. Its dilation is Si's Immobilization's to the field (buffEvent 5
"while enabled", finishByAction, layer 1, scale 0, the same slot and
priority -1742631616), so it can't be one that ends at once while Si's
holds; what Si's has and hers lacks is the control (applyTags
Immobilization, countAsControlled): the enemy stands still for her
teleport and slash, its timers run on (round 35).
**A skill's HitStopActions** (rounds 89 and 91) are the same action by the
skill and its timeline action's frame, `{ "kind": "timeDilation", "skill",
"frame" }`. No kit writes them: the compiler reads every enabled one on
the attacker (affectType 0 and 2) with the conditions around it
(skillCompile.ts CompiledSkill.hitStops, 294 of them), and the loader makes
each a trigger on the skill's cast, delayed to its frame (kits.ts
`hitStopTriggers`, ids `hitstop:<skill>:<i>`). What the conditions are in
the data: nearly every basic attack's, dive's and finisher's asks for the
main character, so a teammate's own attacks run unheld (Last Rite's attack
2: +2.1 frames between its hits in control, −0.2 as a teammate); most
battle skills', combos' and ultimates' ask for nothing, so they hold a
teammate too (Pogranichnik's battle skill 4.3 of 4.5 frames, Arclight's
combo 4.0 and 4.6 of 4). They sit under a hit's target search, so one does
nothing while the enemy is away (actions.ts). A stop is its time scale in
each frame (CompiledHitStop.scales): a direct curve's own; the named curves
aren't in the data, so theirs is one scale over the whole length, from the
logs' gaps between two landings of one cast
(scripts/probes/hitstop/held-share.ts; skillData.ts `MEASURED_HIT_STOPS`:
`char_normal_attack` 0, `char_hard_stop` 0.2, `common` 0.05), or assumed
(`ASSUMED_HIT_STOPS`); a curve in neither list is refused. What comes after
the stop is later by all it holds, what falls inside it by what it has held
when that frame is reached (events.ts `heldFrames`): Last Rite's attack 3
stops at 26 from ×0.30 down, so its hit at 27 comes 4 frames later, not 10
(the logs: 3.9 to 5.8). The test of the lengths is the next attack's start
(scripts/probes/hitstop/chain-offsets.ts).
While it is stopped the operator casts nothing, an ultimate excepted
(Acting.stoppedUntil, timing.ts `actionGate`; the logs' battle skills and
combos wait for the stop's end; open-problems "Known model errors" 5). A
buff that ends with the cast ends as much later as the action does, and
what its own timer has left is counted without those frames
(ActiveBuff.skipped), so Laevatain's Twilight waits for her whole battle
skill.
A press judged while a stop of the running cast is still to come waits for
it (timing.ts `mayMove`). The loader gives each landing the frames its own
cast's stops hold it by (KitHit.ownHeld, per landing), which `loggedDelay`
adds to the frame the log check places the cast by, and castHitStops gives
the chain views a window's shift.
The target's part holds nothing the logs show: with the enemy's clock and
debuffs held too, 802e's plain hits go 442 → 366 and 489c's 747 → 707
(measured round 89), as the enemy's Stagger isn't lengthened by it.
Not read, their conditions being none the compiler can say: Arclight's
battle skill's at frame 137 (its third hit), Purrchena's counter's by her
block time (10, 14 or 18 frames), the super-armour side of Mi Fu's
normalskill_3, the tag side of Rossi's battle skill. The Endministrator's
combo's, behind a distance of 5 m, is written in the kit as always near,
and Rossi's combo sequence 2's (its perfect path: 0.4 s at frame 27, 10
frames held, before its hit at 29) on her own trigger: read at 29, her
logged presses had come out 10 frames late, after the ring
(scripts/probes/rossi/sequence2.ts). The placement doesn't read the
ring's end: six perfect starts lie past it, each with several teammates'
stops between the sequences, and taken as late presses they read worse
(docs/tried/2026-12-22-ring-end-late-path.diff).
**Haste** (attribute 92, `KeywordSpeedUpScalar`, which the data's
SpeedupAction raises: Si's talent, Tangtang's water) doesn't play casts
faster (a cast's frames are its skill frames: casting.ts `castSkill`): in the logs (in-game test 19,
2026-11-16) basic-attack steps in the 5 s after Si's Inksoul ends (30%)
are 0.995× as far apart as the same steps elsewhere (95% 0.95–1.02; 0.77
if sped). Taken as movement speed, which isn't modelled. Until
2026-11-16 a hasted cast played faster; the inert speed plumbing
(`hasteFrames`, `Acting.speed`) was removed in improvement round 3: an
effect that does speed casts would bring it back where casts are planned.
**Waiting on the enemy's clock**: what a buff on the enemy does after its
`triggerInterval` (`waitFirstTriggerInterval`) is held by every time stop,
the caster's own included. Likewise a trigger's hits marked `world` (the
hits a buff's or an ability entity's timeline deals, as Arcane's Cluster
Strike lasers and her INT early end's lasers): they run on the world's
clock, so the owner's own ultimate stop holds them too, where hits on the
owner's clock aren't (2026-11-18: a7a7a40c97ed's lasers after her
Gloompurge Arcana's stop). A skill's hit can be marked `world`
the same way (KitHit.world: a buff the cast puts on its operator deals
it; Zhuang Fangyi's Thunder Strikes, which the logs resume at her
ultimate's end, d774 102.17 s and 4d60 157.42 s, 2026-11-22). One with a
`launch` is on the world's clock only from its launch, before it on the
caster's (ScheduledHeader.worldFromLaunch, 2026-11-28): Typhoeus's Barrage
Array, the entity her combo's first arrow spawns at frame 35, ticks first
with the arrow in all 32 logged arrays (past her combo's own slow-down,
whose ignore list spares what she spawned), then waits out every stop, her
own ultimate's too, and the hidden holds (its 18 ticks in 5.7–9.8 s of
log time, 5.6–6.2 s of world time). Her
Empyrean strikes, an ability entity's, aren't: in 4bfc at 73.2–73.7 s
they keep their 0.2 s pace through her own combo's slow-down. An Arts Burst lands `burstDelayFrames` (1 s)
after the infliction that made it, on its operator's clock: others' time
stops and slow-downs hold it, also ones already running when it's made
(`operatorClockDue`), its own operator's combo slow-down doesn't (her own
ultimate's stop does: engine assumption `burst-stops`, default `all`), nor a freeze (its buff
doesn't run on time dilation: `useTimeDilationDt` false; dbae's burst
after Xaihi's stop, 0eef's inside Arcane's own combo); a kit hit with `enemyDelay` (Typhoeus's
Power Shot burst: the arrow's hit consumes the stack, gives the energy and
creates `buff_common_natural_natural_triggered_typhoea`, which deals the
burst 0.35 s later) lands its effects at its frame and its damage that many
frames later (`PendingHit.deferred`), reading what the landing consumed.
The logs agree: her bursts come 0.26–0.46 s after the arrow, 1–2.5 s across
an ultimate or combo, and Arcane's touch bursts 1–1.5 s after the touch.
The log check places a delayed landing by its damage's time
(logcasts.ts `loggedFrames`, `joinDelayed`: the latest shot without its
burst, within its frame plus 1 s of the enemy's time).
**Freezes**: a control status with `freezes` (Si's Immobilization,
Tangtang's OLDEN STARE, Rossi's ultimate) stops the enemy's own clock (not its Arts reaction statuses: Corrosion's
ramp and end, Combustion's ticks run on; assumption `freeze-ramp`, clock.ts `statusesRunOn`, `rampRunsOn`: on every
target it held, with several targets' statuses the current one's, the others' left as they were) and every operator's
debuffs on it, unless the enemy is control-immune (game 1.6's
tag 188749032, whose check skips the freeze; 1.7 drops the check and marks
the dilation `countAsControlled`: `efsim gamedata tree <id> --against 1.6`).
On a control-immune enemy it
still holds the freezing operator's own debuffs (each buff's `owner`:
Si's Artful Intent, Jade Vessel and her weapon's; Tangtang's for her
stare), not the others'. No table gives the tag; the scenario's
`target.controlImmune` says, else the enemy's `controlImmune`, set per
enemy from the logs with the evidence (packages/data/src/enemyFacts.ts:
Chiliarch, the enemy Si); every other enemy freezes, bosses too (in-game
test 104, the owner 2026-11-16: most bosses do; until then every Boss was
immune) (clock.ts `controlImmune`, `freezeEnemy`). The logs: on
frozen enemies others' debuffs are held (b6aa: Xaihi's cryo_fragility under
Si's freeze; 489c: Arcane's will_burst), on the two immune ones they aren't
(4a64: holding Arcane's halves her plain matches; c3c7: Ardelia's Arts
Susceptibility), while Si's Artful Intent ends fit only with hers held
(abfd, c3c7, 0c14); Rhodagn's five logs with a freezer check the same
either way; in-game tests 37 and 104. The freeze holds its own control's end no
longer than its duration. **A control ended early** (the kit action `endControl`:
an aura's exit finishing its debuff when its entity jumps past the aura,
Tangtang's OLDEN STARE at a dive, round 32) gives the enemy back the time its
freeze still had to hold: the freeze keeps a record of what it held (status.ts
`HeldFreeze`: the enemy's own timers at their held ends, the debuffs applied by
its start, or the freezer's own on an immune enemy), whose times move with the
enemy's clock, and clock.ts `endControl` runs those that much sooner (a timer
refreshed or a debuff applied during the freeze keeps its end; another freeze
still running keeps its own hold). Tangtang's stare freezes only under her kit
assumption `tangtang-stare-freeze`'s reading `dive`: its default `none` holds no
enemy timer, as the logs' spout Susceptibility ends show (9c13, 2495, c703; in-game
test 37's Tangtang variant).

### Which clock each hold holds

Round 22 (the barrage-array report point 2: whether a `world` hit is held by its caster's own combo slow-down took
reading casting.ts, clock.ts and schedule.ts). Each scheduled item and timer runs on one clock (state.ts `Clock`:
`"world"`, `"enemy"`, `{ operator }`); each hold shifts some clocks (clock.ts `slowDown`, `holdWorld`, `breakHold`;
clock.ts `freezeEnemy`). "held" means what is due after the hold's start comes that many frames later.

| Clock (what runs on it) | Own combo slow-down | Own ultimate stop | A teammate's stop or slow-down | Hidden hold | Freeze | Stagger-break hold |
| --- | --- | --- | --- | --- | --- | --- |
| The world's (`world`: every buff, the caster's too; combo windows, energy blocks, Link; triggers' world cooldowns; hits marked `world`) | held | held | held | held | no | held |
| The enemy's (`enemy`: its statuses, inflictions, Stagger, actions; a freeze's end) | held (the world's shift moves it) | held | held | held | held (not its Arts reaction statuses: `freeze-ramp`) | held |
| Debuffs on the enemy (enemy-target buffs) | held (as buffs) | held | held | held | held (on a control-immune enemy only the freezer's own) | held |
| An operator's (`{ operator }`: her hits on the way, delayed actions, current action, a cast's team energy and jumps) | no | no | held (inside her own ultimate's stop, only from its end) | no | no | held (the breaker's too) |
| Of those, a hit she has thrown (`{ operator, thrown }`: a projectile, an ability entity or a buff on the enemy deals it) | no | held, but for what the ultimate itself throws | held (the same) | no | no | held |
| A `world` hit with a `launch` (ScheduledHeader.worldFromLaunch) | her clock's until the launch, then the world's | the same | held | from the launch | no | held |
| An Arts Burst's delay (its operator's clock, `kind` burst) | no | held (`burst-stops` `all`, the default) | held | no | no | held |
| Skill cooldowns, SP regen and its pause after a spend | no (raw time) | no | no | no | no | no |

Two orders matter. A cast's own slow-down is applied after the cast schedules its hits (casting.ts `castSkill`
returns `slowDown(…)` on the settled state), so a `world` hit the cast schedules is held by its own combo's slow-down;
a hit on her clock isn't.

**What an operator has thrown under their own stop** (round 128). The data names whom a slow-down spares: a
combo's its caster and what they have spawned (49 skills; Rossi's third combo, Camille's second and the later slow-downs
of a few ultimates and finishers only the caster), an ultimate's nobody but its caster (34 of 36 files; Si's and Zhuang
Fangyi's also what that same cast spawned). Both engines have it as: an ultimate's stop holds what its caster has
thrown, a combo's slow-down doesn't (Rossi's third combo would hold the last ticks of her second for 12 frames at
most; nobody else's combo meets a throw of its own). KitHit.thrown says which hits it
is about: those the skill's files deal by a projectile, an ability entity or a buff on another, or by a skill such a
buff casts (skillData.ts `thrownFrom`; Camille's two explosions, an entity's own passive, only her kit says:
tests/thrown-hits.test.ts names some of each). A buff on the operator's own body goes on with them. The logs agree on
both (`node
scripts/probes/timing/own-throws.ts`): of 151 hits due inside such a stop 149 come after it. Si's, Typhoeus's and
Tangtang's 140 come as far apart as thrown, and on the median 94 ms sooner, 322 ms and 64 ms later than what they still
needed (the placement's grain; the stops last 1.6 to 2.7 s), so the whole stop holds them. Arcane's three seals, a buff
on her, are logged in the ms the stop ends, where the log puts everything that happens inside one, though they still
needed 277 to 507 ms: they ran on. The two that come inside are logged in the stop's first 30 ms. A kit trigger with a
`launch` (Purrchena's gift box, Mimino's armed zone) has sent something out by then, so all it does later, a buff given
or SP too, waits as a thrown hit does; a delayed trigger without one goes on with its operator. A frame is held once: a
teammate's stop over the same frames takes nothing more.

The log tools' world time takes the same out
(`zmdlogs worldtime <fixture> <a> <b> --holds --without <op>`; `--series <event>` per tick chain: packages/logs
replayclock.ts, worldclockview.ts). The log placement doesn't take the operator row's "inside her own ultimate's
stop, only from its end": its heldStart (a cast's held start, the in-turn move) walks a start back through every frame
of every other stop (round 42, the round-41-si-record report point 3: heldStart's `own` gives the timeline's answer,
no caller passes it; tests/placement-cases.test.ts "the own-stop rule" pins both at dbae and the in-turn moves at e82d,
fc63, 1d91; one rule for both moves the placement, an accuracy change). Tests: tests/clock-table.test.ts (the table's rows on one synthetic state, each
hold made by its own function: a changed rule fails a named cell; round 23), tests/world-from-launch.test.ts,
tests/world-clock-hits.test.ts, tests/world-clock.test.ts.

### What is made or falls due inside a stop (round 139: the plan, not built yet)

**What it is for.** Two gaps: what falls due inside a slow-down comes by the whole of it later, not by what it has held
until then ([open-problems.md](../open-problems.md) "Known model errors" 10); and what is made inside a stop waits out
its rest in some cases and not in others ([lean-core.md](lean-core.md) "Changes on their way"). Neither weighs much in
a simulation (below), so the change is worth making only as one rule in place of the cases, with less code than now.

**What the logs say** (`node scripts/probes/timing/made-in-stop.ts`, development logs; frames, logged less expected):

| Case | Evidence | Answer |
| --- | --- | --- |
| A cast pressed inside a teammate's combo slow-down | 11 cases: 7 within 2 frames of running free, none of waiting | runs free, as now |
| A trigger's own hit fired inside a combo's or ultimate's stop | 16 firings: 11 free, 2 held, 1 between, 2 later than either. Si's four bursts, whose start the log gives itself, come 12.6, 14.2, 14.2 and 14.4 frames after it; the kit says 13 and 14, waiting would say 19 or 20 | runs free, as now: **not what the brief and lean-core.md expected** |
| The same inside a Stagger break's stop | 6 firings: of three on its first frame two held in full, one by half; one 3 frames in, mostly held; two late in it free | the breaking hit's own triggers seem to come before the stop. At most 14 frames, once a break: written down, not built |
| A buff, a reaction, a burst | engine assumptions `buff-in-stop`, `status-in-stop`, `burst-stops` | waits, as now |
| An infliction, Vulnerable, a Breach, a control, a Link | no log lists such an end. BuffData gives inflictions, Vulnerable and Links the same clock flags as the reactions | waits: from the data, not from the logs |
| A combo's window | 134 presses out of an icon lit inside a stop, 133 before either end, none between the two | the logs can't tell; waits, as every timer of the world |
| An operator the player lets go of, a teammate's pause | nothing separates the answers | begun by an operator: runs free, as now |
| Falling due inside a combo's slow-down | 79 cases: the two answers differ by 0 to 5 frames, and both miss by the same 4.8 (the known longer hold) | the logs can't tell; the clock's own arithmetic decides |

**What it does to teams** (a prototype of each in the core, `team-ab` against 00e36a3c, five teams, 32 seeds, both
starts): the world's timers waiting: every seed of every team the same. Falling due by what was held: −0.13, +0.14,
+0.20, +0.26 and +0.29%, each about its standard error (0.17 to 0.24). Arcane's reset as a step of her cast: of 243 logged
combos of hers 7 have her next cast or a teammate's ultimate before her frame 9, the only ones it could change.

**The rule.** *A timer is over when its own clock has run its frames.* Which stops slow a clock:

- the world's and the enemy's: every one, from when the timer is made;
- an operator's: those that began before the thing did (its cast, or the firing of a trigger's hit), but for their own
  and those they are spared, and none while their own ultimate's stop runs. What they have thrown, and an Arts Burst,
  their own ultimate's too; an Arts Burst also waits for stops older than itself.

**How.** Two questions to the list of stops, in both engines: `run(clock, from, to)`, the frames a clock runs between two
frames, and `over(clock, from, frames)`, the frame it has run so many. Then
- a timer made now is `over(clock, now, frames)`, whatever it is;
- when the stops change (one begins, a reset ends some, a break makes the running ones wait), everything still to come moves
  from `then` to `over(after, now, run(before, now, then))`. One table per clock, frames after now → how much later; an
  own hit-stop has such a table already, a freeze is one of a single length.

An operator's thing of no cast notes when it was made, so that a stop older than it neither holds it nor gives it time back.
A reset can then be a step of the cast, and a cast cut, held or moved before it has none or a later one.

**What goes.**
- Core: `hold_on_new_timer`, `delay_over`, `held_by`, `still_to_take` as what a reset gives back, the second branch of
  `stop_for_break`, `slow_own_skill`'s own mapping, `Stops.reset` and the cut worked out beforehand.
- Engine: `heldFromNow`, `holdNewStatuses` (it guesses which reaction is new and can miss one), `operatorClockDue`,
  `addedHold`, `lost` in `slowDown`, `shiftClock`'s `by`, `TimelineState.resets` and a slow-down's `spares` by a pending
  reset. The readings nobody runs any more, their evidence staying in assumptions.md: `status-in-stop`, `burst-stops`,
  `combo-reset`, and `buff-in-stop` if the tests that use it as an example can name another.
- Docs: three entries of "Changes on their way", "What is made while a stop runs" in the roadmap, error 10.

`stops.rs`, `holds.rs`, `clock.ts` and `schedule.ts` are 173, 174, 821 and 259 lines now. **If either engine ends with more
code than it has, the mapping stays out there:** then only the world's timers get their one function, and error 10 is
closed as "not worth its code" with the numbers above.

**The simplest version considered:** only the world's timers. It closes the differences between the engines but keeps
every special case of a stop that begins, and error 10. **The purest:** keep due times in the clock's own frames, so
that a stop moves nothing. It rewrites the schedule of both engines and every reader of a frame in the log check.

**Left alone:** pinned landings, cooldowns and SP (raw time), hidden holds, freezes, the longer hold of a combo on operators
(`combo-operator-hold`), the few frames of the breaking hit's triggers.

**How it is held**, each a made-up fight played on both engines (tests/lean-rules.test.ts, tests/lean-comparison.test.ts)
and a rule for `lean.ts break`:
1. a hit due 1, 10 and 30 frames into a combo's slow-down lands when its clock has run as long; one after it as now;
2. a shot launched inside the slow-down stays when the cast is cut right after its launch; a teammate's next attack comes on
   the frame its skill is free;
3. a slow-down inside another, and one that begins inside an own ultimate's stop, count each frame once;
4. an infliction, Vulnerable, a Breach, a control, a Link and a combo's window made inside a stop end by its rest later; a
   trigger's own hit and a cast made there don't, and a reset gives them nothing back;
5. a reaction that replaces one of the same start, end and level still waits;
6. a.shot (a hit at 30) at frame 0, b's combo with a stop of 40 frames at 5, a's resetting combo at 10, a's ultimate that
   cuts it at 15: the shot lands at 70.

Then `lean.ts match`, `random` and `speed --against 00e36a3c`, and after the code's review the measure, smoke and
team-ab.

## Skill timing

When an operator may act again after casting a skill (engine
`actionGate`), from SkillData and the native rules Endaxis implements
(read, not copied; research 2026-10-18):

- After the skill's `durationFrame` nothing is casting: anything goes.
- An `AllowNextSkillAction` window lets the skills it lists start from its
  first to its last frame, even before `exclusiveFrame`.
- A skill of higher priority may start at any frame (by
  `skillSpecification`: basic attack 1 < battle skill, finisher 2 < combo 5
  < ultimate 7; plunging attacks always). Others wait for `exclusiveFrame`.
  Endaxis also lets anything through when a skill has no windows; its own
  comment calls that a bypass, so the engine doesn't.
- Basic-attack chains: a step (attack2…, set by the loader when an
  earlier-numbered step's window lists it) starts only while the chain
  points at it; an attack input during that window *is* the step, so
  attack1 waits for the window to close. The game keeps the input for the
  first next step (`ComboCacheAction`) from before the attack is free, so
  that step holds attack1 off from the cast on, before its window too
  (Perlica's attack 1 is free on frame 15, its window opens on 16;
  round 129, tests/skill-timing-data.test.ts); a second choice of step does only
  in its own window. A skill with `dontInterruptCombo`
  keeps the chain for 1 s after its exclusive time; other skills clear it.
- Starting a skill ends the operator's current one: what it hasn't sent
  out yet is lost, its hits still to land, its delayed cast-trigger actions
  (a skill's own effects at frames) and its later energy. A shot, an
  entity's hit or a buff's is out from its `launch` frame (KitHit.launch,
  from the data: the first launch, spawn or buff on the way to its damage)
  and lands whatever its cast does since; one not yet thrown is lost like
  any other (round 134, `node scripts/probes/timing/cut-shots.ts`: in the
  logs none of the 32 shots of 8 casts due over 15 frames after the cut
  landed, and 6 of 29 due 10 to 15 frames after it, about what a cut placed
  a flight too early leaves). A player lets the last shot out before a
  press of their own cuts the cast, so the rule costs a simulated team not
  hits but those frames of waiting. Lost like the hits are the
  buffs that end with it (`endsWithCast`:
  CreateBuffAction `autoFinishByAction`, which also end at the skill's
  `durationFrame`). A recorded action without a time therefore waits for
  the current skill's own hits; one with `at` may interrupt.
- During a `ChannelingCastingAction` with `cantCastSkill` (and a
  finisher's `buff_common_power_attack_disable_cast_skill` frames) the
  operator starts no skill, whatever its priority. Whether ultimates are
  an exception isn't in the data (in-game test 15); for the finisher's
  frames the logs say they are: an ultimate starts at once and cuts the
  finisher (SkillTiming channels' `finisher`, timing.ts afterCantCast,
  engine assumption `finisher-ultimate`). Follow-up casts (CastSkill)
  aren't held.
- A stop moves the action's start by all it takes at once, so its playhead
  falls back and climbs again. Where the action really is, is the playhead
  as much later as the running stops still take (timing.ts `skillFrameAt`,
  the core's `Fight::skill_frame`); when it comes to a frame, `comesTo`:
  at once where it has come to it already. Whatever asks about now asks
  these: the windows, the exclusive frame and the end that let another
  skill in, the channels that let none, a kit's jump from or judged at a
  frame, a counter's range, a condition on the running action (round 129
  the channels, round 134 the rest: a stop after a window had opened it
  again, one after the exclusive frame had held the next skill until the
  stop's end and as long again as the skill had needed to that frame).
  The jumps already taken move with the start, as a teammate's pause counts
  from them. What falls due inside a slow-down that isn't a full stop comes
  as late as the whole takes, a launch too, so a cut inside it can lose a
  shot the skill has thrown by its own frame (open-problems "What falls due
  inside a slow-down").
- Dive attacks (`skillSpecification` 6, `canCastInAir`): a rotation action
  `{operator, skill: "<op>_plunging_attack_end"}` of the controlled
  operator is a jump, the fall (`plunging_attack_start`, no damage) and the
  landing (`_end`, its hits decorated `dive`). Jump physics aren't in the
  data (native MovementSetting); `DIVE_MOTION` in constants.ts takes
  Endaxis's values (read, not copied): the fall starts 2 frames after the
  jump and the landing 22 frames after it (0.73 s). The jump ends the
  current skill (plunging attacks always may); in the air the operator
  starts nothing else. Assumptions for in-game tests: the dive's pace, a
  jump cancelling a skill at once, no dash in the air, a swap mid-fall
  keeping the landing, the chain cleared after a dive. The search dives
  only outside a basic-attack chain and once the current skill is past its
  exclusive frames (search rules, not game rules: unrestricted dives,
  which give no SP, crowded SP-giving chains out of the beam).
- Swapping doesn't wait for the controlled operator's action (which goes
  on), except during a `ChannelingCastingAction` with `cantSwitchPosition`.
  Endaxis ignores those channels; the data is explicit, so the engine
  follows it (in-game test 15).
- Combos: a combo needs its window (TimelineState.comboWindow, opened by
  its operator's `openCombo` trigger for 6 s; a trigger inside the
  combo's cooldown is lost, engine assumption
  `combo-window-cooldown`; Typhoeus's opens at the cooldown's end if she
  holds 8 Signs then, a trigger on `comboCooldownEnded`). The game shows an icon per
  available combo and fires them through one shared key (the owner,
  2026-12-05), so the order between operators' open windows is engine
  assumption `combo-queue` (timing.ts iconQueue, windowsAhead): an icon's
  place is its window's latest opening or refresh, or its combo's
  cooldown's end if later; under `queue` (oldest first) or `stack` (newest
  first) a combo whose press would fire another icon first waits in
  gatesFrom until those icons are pressed or run out (a tie, two icons of
  one frame, goes by the combo priority). The default is `queue`
  (in-game test 126); `free` lets any open combo start. A combo without a
  window (KitSkill.comboWindow false: Camille's Hunter Pursuit, on the
  battle skill's button) isn't the shared key's press: it neither waits
  for an icon nor uses one up. The log replay places presses from the log
  (replayCast), so the reading moves no replay; `zmdlogs gates` (its
  order lines, GateRow.icons) and `replay --windows` name the icons up at
  each logged press.

### A press uses its icon up (rounds 102 and 106)

A combo's press takes its window away: another press needs a new trigger, even where the combo is ready again before the
window's 6 s are over (a cooldown reset, Tower 25's combo rate). And an operator's own combo lights her icon like
anyone's, where her cooldown lets it. Both are settled by the logs (97 one-target development logs at 69376591 to
7973e7af), so neither is a reading. From round 49 to 105 a pressed window stayed open to its end (its diff:
docs/tried/2026-12-23-press-uses-icon-up-the-kept-window.diff), and an own combo opened only the window of its next sequence.

*A used icon doesn't come back.*
- Where a press's combo was ready again inside its window's 6 s with no new trigger, it was pressed in 5 of 185 cases (hold-outs
  2 of 75); an ordinary icon is pressed within 2 s 83–88% of the time (`node
  scripts/probes/timing/cooldown-triggers-report.ts <rows>`, sections 6 and 1). At the same operator's ordinary rate in the
  same log 201 such windows would have given about 157 presses; they gave 17, own combos' triggers among them.
- Where a fresh icon and a used one's window were both up, the fresh one was pressed 110 times of 120, 67 of the 73 where
  the used one was the older (icon-life.ts `--queue`, at 93b22be5).
- Round 49 had kept the window open for Kay's and Wulfgard's second presses, which have triggers of their own: her own
  burst, his own grenade's Heat.
- The game's data has no field for it: only Xaihi's, Rossi's and Liino's trial's triggers are in the files
  (TriggerComboSkillAction), the rest is native code with one 6 s setting (`comboSkillPendingInterval`).

*An own combo lights the icon.*
- The game's text excludes the own combo where the game does: the Endministrator's says "when another operator in the team
  deals DMG with combo skills", no other combo's does. Kay's says "Arts Burst DMG is dealt to the enemy", and her combo
  "forcibly applies a Nature Burst".
- Own combos lit 11 icons no one else had (Kay 10 in 6271 and c77c, Arcane 1 in b7b3): all 11 were pressed; of the same two
  operators' other windows 318 of 326.
- It touches few: the own combo's event mostly comes inside her cooldown, where it is lost. The icons are Kay's under Tower
  25's combo rate, and anyone's whose cooldown is reset while the combo is under way (Si's ultimate, Wulfgard's own at P5).

A trigger that comes before the press on its frame is used with it; one after it is lost to the cooldown. A window the
log replay forces or takes from an opener ahead of its press closes at the press like any other. The presses the rule leaves
without an icon are errors of the replay that the open window had hidden: [open problems](../open-problems.md) "Time gates" 11 to 13.

## Simulation model

Two stages:

1. **Build stage**, per operator and build, cached: the stat snapshot with
   its contributions, plus the list of passive and triggered effects. Search
   reuses it across rotations and teams.
2. **Event stage:** what's due later is one list of scheduled items, run
   by (frame, a documented order within a frame: [below](#order-within-a-frame)).
   Casts schedule hits and buff
   changes; buffs schedule expiry; triggers fire from a registry. Each hit is
   emitted with the modifiers active at that moment, and damage is a cheap
   pure function of (snapshot, active modifiers, hit). Discrete events skip
   idle frames, which keeps long fights cheap.

SP, ultimate energy, stagger and cooldowns are **live state** that gates
actions, not post-passes. (Known details to model: team SP regenerates
8/s with a 0.5 s pause after spending; refunded SP doesn't give ultimate
energy. A stage may set its own start, Max SP and scales:
TimelineScenario.stageSp, kept as TimelineState.spStage, which
resources.ts's spAt, spReachedAt and gainSp read; none in a simulated
fight.) Beside each, a record nothing in the fight reads says where it came
from, for the log replay's views: SP's and energy's grants by source
(spGained, energyGained), and each setting of a ready frame
(TimelineState.readySets, ReadySet: a cast, its cooldown group's cast, a
trigger's `cooldown` action, a combo rate's rebase, a level script's reset;
resources.ts readySettings writes it, round 48), a combo window's
opening trigger (comboWindow `by`), and in a replayed fight each combo
window event (TimelineState.windowEvents, WindowEvent: opened, refreshed,
replaced, kept shut by the cooldown, pressed, used, the log replay's forced
and ahead windows, closed with its buff, reset by a revival; state.ts
withWindowEvent, round 52), which packages/logs windowhistory.ts assembles
into each window's stretches (BuffReplay.windowHistory) for the views,
and the refusals of the kit triggers a probe watches
(TimelineScenario.watchTriggers, TriggerRefusal: an event its `on` matched
that its `by`, cooldown, count, per-cast limit, `if` or chance refused;
`zmdlogs followups`' LOGONLY lines) and their firings (TimelineState.triggerFirings,
WatchedFiring, round 56: `gates --openers` names the sibling trigger that took
an event another refused); timeline/statekey.ts STATE_KEY leaves them out.

A cooldown starts at its cast's frame, plus SkillTiming.startCdFrame
(resources.ts castCooldowns), and runs on raw time at its rate (attributes
93 and 100: rebaseCooldowns at each change of the rate). A kit's
`cooldownGroup` sets every member's ready frame from any member's cast,
unless the cast skill is `cooldownGroupSets: false` (KitSkill): a skill a
ChangeSkillAction swaps in with `inheritOriginSkillCdProgress` reads the
group's progress but leaves the plain skill's own cooldown as it was
(Zhuang Fangyi's Empyrean combo, round 59: 4bfc 98.23 s). In the log
replay alone, a combo placed inside a teammate's ultimate stop (the
placement backs its start out of its first hit after the stop, the
operator frozen until then) starts its cooldown from the earliest frame
the game could have taken its press: the stop's start, its window's
opening or its own ready frame, whichever is latest (replay reading
`combo-press-in-stop`, replayrun.ts heldPress →
CastSkillOptions.cooldownFrom); a simulation presses at its cast's frame.

State is **plain data** (flat records and arrays, no object graph), so a
simulation can be forked by copying: search can simulate a shared opening
once and branch from it.

### The enemy's attacks (round 82)

The owner: "add enemy attacks so those combos light". Until round 82 a
rules run's enemy attacked no one, so whatever an enemy's attack or
charge sets off never fired: Ember's, Purrchena's and Catcher's combos,
Ember's guard and her ATK talent, Snowshine's and Catcher's retaliation
bashes, Purrchena's blocks, Fluorite's Unpredictable (round 80's slot
ranking scored those candidates with their combos never lit). An
EnemyActionSpec `{kind: "attack" | "charge", typical: true}` now asks for
the enemy's **typical** actions, and planning/policy.ts withEnemyAttacks (in rulesFight) adds
both unless the scenario times attacks or charges of its own (an
example's `at` list, a kit test's): every rules run, search and gear loop
meets them. Engine assumption `enemy-attacks` (`typical`, the default;
`none`: the engine until round 81) is read only where a scenario asks for
them, so the log check never reads it.

**The schedule** (timeline/enemyattacks.ts, from EnemyData.attacks:
packages/data enemyAttacks.ts). The attacks are the enemy's own skills:
each SkillData `<template>_skill<n>` with an enabled DamageAction (else its
first `_skill<n>_<k>` variant that has one) is a list of hits at their
frames from the skill's start, each hit's element its damage type's
(Rhodagn: ten skills, 1 to 5 hits, the first hit 46 to 218 frames in,
two of them Heat). The enemy casts one after another, each picked
uniformly; the first starts a lognormal 2 s (cv 0.5) into the fight, each
next one a lognormal gap (mean `gapSeconds`, cv 0.5) after the last hit of
the one before. Its charges run on their own rhythm: the first a lognormal
6 s in, then every 75 s (cv 0.35); a charge is the `enemyCharge` event
alone (no interrupt, no weakness Stagger). Every target is attacked
(`target: "team"`: each operator's `attacked` event, the controlled one
marked): the logs show teammates attacked too (04d4's 20 Purrchena blocks
and 14 Snowshine bashes with Ember controlled throughout; abfd's
Fluorite hit by Heat while Si was controlled), and Rhodagn's
DamageActions find their targets in a radius of 8 around him. The draws
depend on the scenario's seed alone (keyedUnit; never the battle's random
streams), so every rules list played on a seed meets the same attacks: a
paired comparison's attacks are common to both lists. The scheduled list
holds one attack and one charge at a time: as one acts, advance.ts enemyAct
schedules the next (nextTypical) at its own frame plus the schedule's
frames between them, so the team's stops delay what is still to come on
the enemy's clock. Being attacked changes nothing of the player's: no
interruption, no slow-down, no damage taken (heals and shields stay
unvalued).

**The evidence** (scripts/probes/enemy/attack-evidence.ts). No log records
an enemy action or damage taken; the logs show what the attacks set off:
Ember's listed ATK talent runs (she took damage), Ember's and Purrchena's
combos (the controlled operator attacked), Snowshine's and Catcher's bashes
and Purrchena's blocks (a teammate attacked in her shield), Fluorite's
listed Unpredictable; for a charge, Catcher's combo and Rhodagn's
interrupted weaknesses. Merged within 1 s into attack moments: 04d4
(the Centurion, 528 s, Ember, Snowshine, Purrchena and Catcher) 60, 6.8 a
minute, gaps mean 8.8 s, sd 9.5 s, median 5.6 s; Rhodagn's 7e19 (36 s,
Ember) 6.6 a minute; 99fb 6.0 and 2fd9 3.4 a minute; pooled 74 in 694 s,
6.4 a minute. These are lower bounds (a dodged attack, or one on an
operator whose kit reads none, leaves nothing), so `gapSeconds` is set per
enemy to give the schedule the logs' rate of moments, no more: Rhodagn's
8.5 s gives 6.8 a minute over 32 seeds (its skills are long, up to 473
frames), the Centurion's 6.5 s 6.6 (its skills are one hit each); an enemy
without a measured rhythm takes 8.5 s (tests/enemy-attacks.test.ts holds
both rates). Charges: Catcher's combos in 04d4, 74.5 s apart (sd 27 s), the
first at 6.2 s; Rhodagn's interrupted charges, 4 in 505 s of his 7 fights
of 36 s or more: one per 126 s, a lower bound (7e19's 6.32 and 25.81 s,
counted with them until round 124, are Ember's guard beside a Knock Down).

**Taken, not dodged.** The schedule's attacks hit: `attacked` on every
target, never a perfect dodge (options.dodge stays off). The logs agree for
the one kit they can judge: each of Ember's 8 combos in 04d4 comes 1.8 to
2.7 s after a listed start of her ATK talent, which only a hit taken
gives, so its players took the hit that lights her combo. What a hit costs
the controlled operator isn't counted: [failed-dodge.md](failed-dodge.md). Whether a
perfect dodge would light it too is in-game test 53 (the engine's
assumption: it doesn't). A shield's bash or block (Snowshine, Catcher,
Purrchena, Ember's guard) is the defence itself: the attack meets the
shield, no dodge. Snowshine's combo also needs her HP below a threshold,
which a dodging player never reaches: it stays unlit (kit assumption
`snowshine-combo-hp`, default `never`; `any-attack` the interim trigger
before round 82).

**The player's cues** (planning/policy.ts; docs/design/rules.md "The
player model"): `attack` (an attack lands within `within` seconds, seen
by its wind-up: no earlier than its skill's start, the hit's lead in the
SkillData, rank 3, class `windup`) and `rhythm` (the next attack is
expected within `within` seconds by the enemy's rhythm: the previous
skill's last hit plus the mean gap and the hit's lead until its skill
starts, then the hit's own frame; rank 5, class `timer`), so a list can
raise Snowshine's or Catcher's shield to meet an attack.

## Engine modules

**Core and planning** (2026-11-16, architecture review item 12): the
engine is two parts with a lint-enforced boundary.

- The **core** (`packages/engine/src/core.ts`, also the package entry
  `@efsim/engine/core`): the kit DSL (model, expr, events), attributes,
  stats, effects, damage, reactions and statuses, buffs, triggers, units,
  errors, crit moments, and the timeline through its façade. What happens
  in a fight. The core modules stay at the top of `src/` and under
  `timeline/`; none imports the planning code.
- The **planning** code (`packages/engine/src/planning/`: the rotation
  search, bound, macros, setup value, skeletons, the loop, payoffs, a
  rotation's distribution, and the rule driver `policy*`): what to press.
  It imports the core only through `../core.ts`, never a core module or
  `timeline/*` directly; what it needs of the timeline's internals is on
  the façade (`timeline.ts`). `nextBasics` and `diveOf` (what the attack
  input and the dive cast: game rules) live in `timeline/buttons.ts`.
- The data package imports only `@efsim/engine/core`, and the game-data
  cache's key traces the names it imports through `core.ts` (packages/data
  cache.ts `engineSources`). `@efsim/engine` re-exports core and planning,
  as before.

The timeline (`packages/engine/src/timeline.ts`, a façade re-exporting the
stepping API as `@efsim/engine` exports it) is split by concern under
`timeline/` (review 3.3, 2026-10-25; `wc -l packages/engine/src/timeline/*.ts` for their sizes: hand-written counts drifted):

| module | what's in it |
|---|---|
| `state.ts` | the types: scenario, context, state, scheduled items (`Scheduled`), casts, landed hits |
| `statekey.ts` | the rotation search's state key rules beside those records (`STATE_KEY`, `SCHEDULED_KEY`, `BUFF_KEY`; `stateKeyText`, which planning/search.ts stateKeyer calls): a new TimelineState, Pending* or ActiveBuff field gets its rule here (round 56) |
| `rules.ts` | fixed rules: team SP, energy, combo windows, dives, priorities, Link, `timelineAssumptions` |

| (outside timeline/) | the engine's own open readings, switched by `TimelineOptions.assume`: `packages/engine/src/assumptions.ts` (`SIMULATION_ASSUMPTIONS`, read here through `engineReading`; `ENGINE_ASSUMPTIONS`, both lists; `readingOf` for any other reader, `traceReadings` for tests) and `replay-assumptions.ts` (`REPLAY_ASSUMPTIONS`: hidden-holds, stagger-holds, pause-holds, break-hold-place, enemy-away, …, read only by the log check), their evidence in [assumptions.md](assumptions.md) (round 19) |
| `context.ts` | `createContext` (the build stage), panels, kit and skill lookups, skill costs and timing, the enemy's attributes |
| `schedule.ts` | the scheduled list: the order within a frame (`IN_FRAME`, `dueBefore`) and one pass each to shift a clock, end a cast and jump on a cast's timeline |
| `clock.ts` | slow-downs and the clocks they stop (`slowDown`, `shiftWorld`, `shiftEnemy`, `shiftOperator`; `holdWorld`, the world's clock alone held, for the log check's hidden holds), control immunity |
| `resources.ts` | SP (regen, stops, costs), ultimate energy, cooldowns and recovery rates, the enemy's stagger |
| `timing.ts` | when an operator may act: combo windows, action gates, chains, `earliestStart` |
| `situation.ts` | what predicates, values and damage see at a frame |
| `actions.ts` | triggers (`runTriggers`) and their actions, kit buffs and stacks |
| `landing.ts` | a hit or burst landing, status damage, the random streams |
| `stagerules.ts` | the hook for a stage's status rules (`withStageRules`: engine `stage.ts` after every application to the enemy, landing.ts's and actions.ts's; the fight's first Arts element `stageElement`, the stage's SP); nothing against an enemy without `statusRules` ([data.md](data.md), "A stage's status rules"); a stage team buff's cast listener (`withStageCast`, run by `runTriggers` before the kits' triggers on a cast: its SP and cooldown layer; [data.md](data.md), "A stage's team buff") |
| `casting.ts` | casting a skill, ending one, jumps, a dive's jump |
| `advance.ts` | `advance`: everything due up to a frame, in order; enemy actions and perfect dodges; `memoised` |
| `drivers.ts` | `init`, `apply`, `replayCast`, `simulate`, `simulateRuns`, `startsNow` |
| `enemyattacks.ts` | the enemy's typical attacks and charges in a simulation ([above](#the-enemys-attacks-round-82)): the schedule per seed, its next item as one acts |
| `teammates.ts` | teammates' own basic attacks: the chain at its windows, the pause after a full chain, held by the operator's own action |

The modules import each other in cycles (casting runs triggers, triggers
cast), which is safe because no top-level value is computed from another
timeline module (`rules.ts`, whose constants the others use, imports none
of them).

**Scheduled items** (`TimelineState.scheduled`): hits on their way,
delayed trigger actions, team energy given later, jumps and ends on casts'
timelines, Arts Bursts and the enemy's actions are one list. Each item has
a header — its frame, the clock it runs on (`world`, `enemy` or an
operator's), the cast it belongs to (`{operator, index}`), `launchAt`,
`pinned` — and a payload by kind. The header is all that a
slow-down (`shiftClock`: the items on a stopped clock after its start
come later, a launch with them; pinned ones stay), an interrupt
(`cancelCast`) and a jump (`jumpCast`) read, one pass each for every kind:
an item leaves its cast at its launch if it has one, else at its own frame
(`castBound`), and a cut, a jump and the operator's own hit-stop each take
what hasn't left yet. What is out from the start has its launch on the
cast's first frame.
Before, each of five lists had its own copy in each of these, and both
time-stop bugs of 2026-10-24 were a list missing from one.

**A jump and a buff that ends with its cast** (`ActiveBuff.endsWithCast`;
casting.ts `takeJump`): one that would end inside the skipped frames ends
at the jump; one that ends after them ends that many frames sooner
(`expiresAt` less the jump's length), the length added to its `skipped`.
buffs.ts `remainingOf` counts `skipped` as time the buff had left, so its
`buffEnded` event's `remaining` (a trigger's `eventRemaining`) is what its
own timer lost to the jumps and to a cut, in skill frames. Laevatain's
`twilight_pause_cut` takes that much back from the +115 frames her
ultimate's `pause_ult` gave Twilight, so Twilight is held for exactly the
real frames the skill played: a jump inside the ultimate neither shortens
nor lengthens the hold past the cast's own real length (round 70, the
round-69-fire-chains report point 4: round 69 first suspected this for an
early Twilight end at 8555 125.00 s; it isn't this).

## State sharing (round 79)

TimelineState is persistent: every change is a new record, `{ ...st, field }`,
and the callers rely on it (forks for counterfactuals, the rule driver's
lookahead, kept prefixes, replaymemo's frozen replays, statekey.ts
STATE_KEY). Round 78's three speed agents ended at a flat profile and named
the state's per-step copies as the wall (34–36 keys spread per step,
`triggerState` about 31–51 keys per trigger firing, actions.ts runTriggers).
Round 79 measured that before redesigning it, and dropped the redesign: the
copies cost under 2% of a run.

**The census** (`node scripts/probes/speed/spreads.ts -- <efsim args>`: a
loader hook counts every object spread of packages/engine/src and
packages/logs/src per site; base 17c275af):

| run | spreads | keys copied | of a TimelineState | ≥ 26 keys |
|---|---|---|---|---|
| Si team `rules`, 4 seeds, its checks (`--workers 1`) | 1.47 M | 19.0 M | 302 k (34 keys each) | 341 k |
| `zmdlogs totals c77c` | 0.79 M | 9.4 M | 121 k (36 keys) | 134 k |

The state's sites, by keys copied in the rules run: actions.ts runTriggers'
triggerState firing (81 k spreads, the state's 34 keys and triggerState's
about 31), schedule.ts `schedule` (58 k) and `unschedule` (15 k), landing.ts
addHits (48 k), actions.ts addBuff (32 k), clock.ts slowDown (2 × 14 k),
casting.ts castSkill (2 × 14 k); the largest record spread that isn't a state
is damage.ts evalContext's (157 k × 16 keys). `--maps`: the spreads saw 9
TimelineState hidden classes, one of them 93% of the spreads, so the state's
readers are near monomorphic. The scheduled list at advance.ts nextDue (a
temporary counter there) averages 12 items (c77c: 17), the buffs list 21
(c77c: 60).

**What they cost.** Microbenchmarks (Node 22) put a spread of a 34-key
object at 0.2–0.7 µs and of a 10-key one at 0.03–0.1 µs, by the site's
history (how many hidden classes it has seen, which a loop shared between
sizes distorts: one run showed an edge between 25 and 26 keys that the next
didn't), and an eager literal of all 34 fields at about 0.05 µs. So the
state's spreads are the dear kind. But their number is small against the run:
`spreads.ts --double <min keys> --repeat 10` makes every spread of at least
that many keys ten more times at its site and reads the CPU it adds (the
added copies are made at one megamorphic site, the slow path, so an upper
bound; `node scripts/with-lock.ts --kind single node
scripts/probes/speed/spreads.ts --double 26 --repeat 10 --runs 3 -- <efsim
args>`, three runs a side, and `--double 1` for every spread):

| run | plain CPU | ≥ 26 keys | every spread |
|---|---|---|---|
| Si `rules`, 4 seeds, `--workers 1` | 12.0 s | 0.25 s (2.1%) | ≤ 0.43 s (3.4%) |
| `zmdlogs totals c77c` | 17.7 s | 0.23 s (1.3%) | ≤ 0.33 s (1.9%) |

Their garbage dies young, so GC adds little to that (the doubled copies
are garbage too, counted in the added CPU). GC is 6.8% of the rules run and
7.2% of c77c's with the 64 MB young generation (packages/data heap.ts), fed
by allocations the state copies are a small part of (3.8 GB sampled over the
rules run: buffPartsOf 7%, runTriggers, landHit and castSkill 5% each).

**The designs.** Transient steps (one private copy per engine step,
mutated, frozen on the way out), grouped sub-records (a smaller top-level state, the
rarely changed records in a few sub-records) and
persistent maps for triggerState, stacks or readyAt can each win at most
what the copies cost: about 2% of a rule run, about 1% of a log replay,
for a change through every writer of the state (142 spread sites in the
engine, the readers of each moved field in packages/logs). The cheapest of
them, an eager literal of every field at the five hottest state sites
(the diff's copyState), benched
[docs/tried/2026-12-21-state-copy-literal.diff](../tried/2026-12-21-state-copy-literal.diff):
the 32-seed Si `rules` run CPU 58.73 → 58.07 s (×0.99), c77c 18.14 → 17.78 s
(×0.98, six pairs from ×0.88 to ×1.07: the noise is larger than the
change; the digests the same). None was kept; the state stays as it is.

**Where the time is.** The rules run's profile (4 seeds, `--workers 1`,
the young generation flag, 6.95 s sampled): 16% start-up (module compile,
the data's deserialize), the rest the engine's own work, flat: landHit 37%
inclusive (runTriggers and runActions under it 31% of that, computeHit 16%),
earliestStart 20%, checkRuleRun 29%; no function above 4.5% self. About 50 µs
of CPU per landing. c77c (10.6 s): the engine's advance 24%, replayrecord.ts
`sample` 5.8% self, holds.ts negativeCycle 3%, logeffects.ts's string work 4%.
The levers left are work not done (fewer landings evaluated per decision, the
checks' counterfactual runs, the replay's passes), not cheaper copies.

## Compiled kits (round 81)

Round 81's lead suspected the kits' interpretation: every trigger, condition
and value walks the kit's JSON again each time it runs (a Predicate's or
ValueExpr's kind found by a chain of `in` checks, a trigger's `on` matched
field by field, skill values and kit facts looked up by id), so a compile step
where kits load could cut the work per hit. Measured first, it doesn't pay: no
compile step was built.

**The census** (`node scripts/probes/speed/kit-walk.ts -- <efsim args>`: a
loader hook wraps each interpreter function of packages/engine/src and counts
its calls; base 17c275af). The Si team's `rules`, 4 seeds and their checks,
`--workers 1`: 47,660 landings (landing.ts landHit calls), and per landing
15.4 eventMatches, 9.5 kitSkill (a `find` over the kit's skills), 9.4
triggersOn (a map lookup), 6.3 timingOf, 4.2 test and 2.6 evaluate nodes
(by outermost call: one decide, a node or two below it), 3.3 evalContext, 2.9
skillValue, 2.3 causeMatches, 1.6 allActions, 0.7 hasComboTrigger (a scan of
the kit's triggers with an evalContext and a test each, a fact of the build);
about 60 calls a landing in all. The nodes are leaves for the most part
(`evaluate` of a skill value's key 81 k, `buffActive` 49 k,
`enemyInfliction` 44 k, `not` 29 k, a number 23 k, `buffLayers` 20 k, `all`
18 k). `zmdlogs totals c77c`: 18,135 landings, the same 60 calls a landing
(eventMatches 23, triggersOn 11, allActions 7.6, kitSkill 5.2), 5.3 nodes.
The rule driver's cues were compiled to closures in round 78
(planning/policy.ts compileCue); the conditions in earliestStart (a skill's
`available`, through situation.ts decideAt) are 0.02 s of the profile below.

**The bound.** `kit-walk.ts --repeat 10` makes every outermost call of those
functions ten more times after its own (they are pure; a lazy context's field
read again is cheaper, so a repeat costs at most the first) and reads the CPU
it adds, under the lock, alternating with the plain run:

| run | plain CPU (wrapped) | outermost calls | their cost | per landing |
|---|---|---|---|---|
| Si `rules`, 4 seeds, `--workers 1` (3 runs a side) | 12.7 s | 2.51 M | 0.25 s | 5.1 µs |
| `zmdlogs totals c77c` (2 runs a side) | 17.1 s | 1.12 M | 0.22 s | 12 µs |

The wrappers themselves slow the plain run (about 9.5 s unwrapped for the
rules run), so against the real run the interpreter is at most 2.6% of the
rules run and 1.3% of c77c's, its leaf reads (a buff's layers, the enemy's
statuses: work a compiled kit still does) included; the plain runs' spread
(11.7 to 13.7 s) puts the rules run's bound at ±0.1 s. The profile agrees
(scripts/profile.ts, the same rules run, 9.02 s sampled): test 0.12 s
inclusive, evaluate 0.06 s, evalContext 0.15 s, eventMatches 0.05 s,
skillValue 0.05 s, timingOf 0.05 s, talentLevel and talentSource 0.04 s,
allActions, valueKeys and triggersOn 0.03 s each, kitSkill 0.02 s. In
actions.ts runTriggers (0.41 s self) the trigger lookup and `on` match lines
are 61 of its 229 ticks and the cooldown key's string and lookup 23; its
largest line is the triggerState copy of a firing (56 ticks: round 79's state
copies, about 2% of a run in all).

**What that leaves.** A compiled kit (closures for each Predicate and
ValueExpr, an event match per trigger, skill values resolved per build,
hasComboTrigger and the `ends` scans of earliestStart and startsBy kept per
context) would save part of those 2.6%: the match still compares, the leaves
still read the state, a closure call still costs a call. Under the round's 3%
bar for a change on its target, so none was built. A landing's cost is
elsewhere: its situation and modifiers (round 81 A), its counterfactual and
search re-plays (round 81 C), GC (15% of the profile) and the state's
persistence (round 79).

## Allocations per landing (round 83)

Round 79's sampled heap profile put 3.8 GB on the Si team's `rules` run (4
seeds and their checks, `--workers 1`), about 80 KB for each of its 47,660
landings; the owner: "80kb per hit sounds like a ridiculously high
number... definitely look deeper into what that is."

**The count, verified** (`node scripts/probes/speed/alloc-census.ts --
<efsim args>`: V8's GCProfiler, each GC's used heap before it against the
last GC's after; base 9dc99f6d). Three counts agree: GCProfiler 3793 MB,
`--trace-gc-nvp`'s `allocated=` 3814 MB, the sampling profiler 3770 MB. The
landings, counted at landing.ts landHit's entry: 47,660, so 79.6 KB a
landing (76.2 KB without the 161 MB of start-up): 25,361 landings in the
rule driver's runs (82.8 KB each) and 22,299 in checkRuleRun's replays (68.6
KB each; the four checked runs end with 12,362 hits, so a check lands each
hit about 1.8 times: its counterfactuals). `zmdlogs totals c77c`: 6263 MB,
18,135 landings, 345 KB a landing, 302 KB without the 779 MB of start-up:
the log check's own work (replayrun.ts replayOnce's placement and casts,
logeffects.ts countedInstances 694 MB, logcasts.ts placeWith and heldMs,
holdinputs.ts heldTicks, logeffects.ts buffFile's key strings 150 MB) more
than the engine's.

**What it is.** No big object: about a thousand small ones a landing. By size
(the sampled profile's object sizes, calibrated with known shapes: a
sample's size less 32 KB), 32-byte objects (a one- or
two-field record, an empty array) were 21% of the bytes, 64-byte (a closure,
a five-field record) 18%, 16-byte HeapNumbers 17.5%, 48-byte 15%, then 56,
160, 352, 128 and 640 bytes. By site the bytes are flat: at the base the
innermost wrapped functions (`--functions`, the heap's used size read at each
call's entry and exit, nothing sampled) were situation.ts buffPartsOf 11%,
casting.ts castSkill 7%, actions.ts runTriggers 6.8%, landing.ts landHit
5.6%, policy.ts playRules 3.7%, wake.ts nextChangeAfter 3.4%, damage.ts
evalContext 3.3%, buffs.ts activeAt 3.3% (32 bytes a call, 76 calls a
landing: a HeapNumber), teammates.ts teammateAttack 3.2%. The state's copies
(round 79) are about 1% of the bytes: one fight's final state holds 3115
hits, 730 casts, about 31 buffs, 15 scheduled entries.

Two kinds of waste were most of what could go:

- **Closure contexts.** A function holding an arrow that captures its
  parameters or locals allocates its context at every call, whether or not
  the arrow is ever made; inside a loop body, a block context per iteration.
  buffPartsOf, runTriggers, eventMatches, effects.ts applies, kitSkill,
  expireStatus, advance.ts nextDue, wake.ts nextChangeAfter and the buffs.ts
  scans did so on every call. Module-level helpers, plain loops and `??=`
  instead.
- **Lists built to be read once.** A filter or map whose result one loop
  reads, a whole casts list copied for a teammate's attack (castSkill now
  takes `teammate: true`), the buff lists a situation builds for every
  condition when few read them (expr.ts `buffLists`, built when read), a
  group copied, sorted, sliced and spread per logged hit (countedInstances).

**HeapNumbers.** About 700 a landing, 17.5% of the bytes, are doubles boxed
by a load: a megamorphic read of a field V8 stores as a double makes a new
HeapNumber at each read. ActiveBuff.expiresAt is such a field (55% of a
fight's buffs end at Infinity, UNTIL_CAST_LANDS among them), as are a
modifier's fractional value and TimelineState.sp (fractional in 8376 of a
fight's 9001 frames). A loop over 34 real buffs reading expiresAt allocated
16 bytes a buff. Taking them out needs a sentinel for Infinity in every
expiry or fixed shapes for every buff and modifier: worth about 0.5 GB, 2.7%
of the run's CPU at the bound below, so not done.

**The bound.** `alloc-census.ts --bound-garbage 80 --runs 3` (under the
lock) adds 80 KB of short-lived 72-byte records at each landing: +3810 MB
cost +1.9 s CPU over the plain 9.81 s, 0.50 s a GB, so the run's own 3.40
GB were worth 1.69 s, 17.2% of its CPU: over the 10% bar. GC itself isn't
the lever (`--max-semi-space-size` 512 against 64: CPU ×1.01): the cost is
building the objects and the young generation's scavenges together, which
only fewer objects cut.

**The cuts** (one function or rule a commit; every change exact:
`node scripts/identity.ts --base 9dc99f6d` "same", the rule runs' digests
unchanged). Allocated MB on the Si run, 4 seeds, by GCProfiler:

| after | MB | KB a landing |
|---|---|---|
| base 9dc99f6d | 3793 | 79.6 |
| castSkill's `teammate` flag (no casts copy) | 3690 | |
| lazy buff lists (expr.ts `buffLists`) | 3396 | 71.3 |
| eventMatches, runTriggers, applies, actionFrame, kitSkill without closures | 3174 | 66.6 |
| expireStatus, nextDue, nextChangeAfter, buffEndedEvents, buffAttr, buffReach kept per kit buff | 3011 | 63.2 |
| nextExpiry and nextBuffTick from one buffDueOf per list, nextEventAfter | 2976 | 62.4 |

c77c, the log check's cuts on top (logeffects.ts countedInstances by a scan
of groups, buffFile and buffSkillType by version then buff id, teamStackCaps'
answers kept, logModifiers by loops): 6263 → 5060 MB, 345 → 279 KB a
landing (302 → 236 KB without the start-up).

The 32 seeds of the Si run (340,216 landings, 156,012 of them the checks'):
25,329 → 19,566 MB, 74.5 → 57.5 KB a landing (GCProfiler, each under the
lock). CPU (`npm run bench -- -n 3 --lock --names
base-si32,tree-si32,base-c77c,tree-c77c --at 9dc99f6d 'node
packages/cli/src/main.ts rules examples/si-mimino-rossi-endmin.scenario.json
examples/si-mimino-rossi-endmin.rules.json --seeds 32 --workers 1' (both under
examples/variants/ since round 86) --at
worktree '…the same…' --at 9dc99f6d 'node packages/cli/src/main.ts zmdlogs
totals c77c' --at worktree '…the same…'`, medians of 3, load 13 to 15 from
other worktrees' unlocked jobs):

| run | CPU base → tree | µs a landing | GC pauses (alloc-census) |
|---|---|---|---|
| Si `rules`, 32 seeds, `--workers 1` | 53.27 → 47.31 s (×0.89) | 157 → 139 | 19.9% → 9.9% of the CPU (load 18 to 22) |
| `zmdlogs totals c77c` | 18.80 → 17.75 s (×0.94) | 1037 → 979 | 7.6% → 7.9% |

The GC pause shares move with the load (the 4-seed run's plain runs under the
bound's ticket: 4.6%); the bytes don't.

**What's left.** The census is flat now: castSkill 8.7%, landHit 8.0%,
runTriggers 6.6%, nextChangeAfter 3.5%, withBuff 3.3%, evalContext 3.2% (a
spread of the situation and a skillValue closure per call), computeHit
2.7%, applyBuff 2.6%, damageOptions 2.6%, no site above 9% of the 3.0 GB,
and at 0.5 s a GB the whole remaining garbage is about 1.5 s of the 4-seed
run. The rest is the shapes: the state's and the landing's records (round
79 kept them: persistence), the HeapNumbers above, the situation spread
evalContext makes for every condition. None is necessary for a team
comparison's speed today; a further round would start from the HeapNumbers
(a finite sentinel for an endless buff's expiry) and evalContext's spread.

## Order within a frame

What's due at one frame runs in this order (`schedule.ts` `IN_FRAME`);
each step waits for everything before it at that frame and at earlier
ones, and what it does may add to any step still to come:

| # | step | what |
|---|---|---|
| 0 | stop | casts' slow-downs that come later than their start (Camille's finisher at its frame 46); they hold what is due after this frame |
| 1 | burst | Arts Bursts landing (`burstDelayFrames` after their infliction) |
| 2 | statusTick | ticks of a status already on the enemy |
| 3 | buffExpiry | buffs running out (every one ending at the frame at once) |
| 4 | action | delayed trigger actions (`KitTrigger.delay`) |
| 5 | energy | team energy a cast gives later (`KitSkill.teamEnergy`) |
| 6 | enemyAction | the enemy's attacks and charges |
| 7 | buffTick | buffs' periodic ticks |
| 8 | hit | hits landing |
| 9 | afterHits | delayed trigger actions marked `afterHits` |
| 10 | jump | jumps and ends on casts' timelines, a dive's next part (what's at the jump's own skill frame happens first) |
| 11 | auto | teammates' own basic attacks (`teammates.ts`), once the frame's casts and hits are in |
| 12 | cooldownEnd | a combo's cooldown over (`comboCooldownEnded`), for an operator whose kit listens: after the frame's hits |

A status is over at its end frame for every step (situationAt expires
it), but a Combustion's last tick is due on that frame, in step 2: a
burst in step 1 leaves the status its tick (status.ts `withDueTicks`,
round 89; the game ticks on a buff of its own of 11 s, so nothing at 10 s
takes it; 2 of 2384 bursts in 80 example fights met it). A jump (step 10)
on the frame a hit's hold starts (a Stagger break, step 8) finds the
cast's later items moved by the hold and itself not: the skipped part
ends that much later (casting.ts takeJump `held`; round 89).

Steps 2, 3, 7 and 12 come from their own state (the enemy's statuses, the
buffs, the cooldowns); the rest are scheduled items, compared by one function
(`dueBefore`): frame, step, then for two hits the hits of an operator that has a hit consuming an
infliction at that frame before other operators' (`consumerOperators`, round 39: fc63's Power Shot
before Arcane's array at 84.13 s, plain 574 → 685), then for two hits (or two teammates' attacks)
the operator ID, then the order they were scheduled in (a replay's logged ms and Stagger bars, and a
probe's `orderAt`, come before the consumer rule). A trigger without a delay is no scheduled
item: it acts inside the step of the event that fired it, so a hit's
trigger acts after that hit and before the frame's later hits, a second
KitHit of the same skill at the same frame included (round 34: Typhoeus's
5th-arrow hit-stop shifted the enemy's clock before the Power Shot burst
listed after it landed); `afterHits` with `delay: 0` runs its actions in
step 9, after the frame's hits; which hits share a frame is the kit's
own order of the skill's hits. This is the order the engine had (its ten
"next due" scans encoded it, 2026-10-25); none of it is from the game,
whose order isn't in the data. Hits of different operators at one frame
go by operator ID, an arbitrary order that keeps them apart from the
team's order (scheduling order instead moves only si-laevatain, by order
and, with rolled crits, by which hit draws which roll). The owner
(2026-10-25): same-frame hits of two operators are rare enough not to
matter in practice, so the order stays and gets no in-game test. The logs
show one case against it (2026-11-24): Estella's combo lands before Chen
Qianyu's at one ms in three fights (combat-mechanics §3.6); the casts'
order for logged simultaneous hits fixed those and moved batched landings
at a stop's end the wrong way (docs/tried/2026-11-24-same-ms-cast-order.diff).
The log's ms is a batch (it flushes about every 100 ms and at a stop's
end), so its simultaneous hits are up to three frames apart in the game:
the replay lands pinned landings at one logged ms in the order the log's
Stagger bars give (each event's bar is the one before it less its
Stagger), `loggedOrder` from the log check's castassembly.ts `batchOrder`
(2026-11-26: c4f3's Estella at 7.05 s, plain 275 → 398). Over 60 such
pairs of two operators' events the bars follow neither the IDs (28 right)
nor the team's order (39) nor the casts' starts (29 of 44): no rule a
simulation could use, so its hits of one frame keep the ID order
(scripts/probes/physical/batch-rules.ts).

**A trigger's hits inside its event.** A trigger's hits due at its
event's frame are scheduled like any hit and land after the hits already
due there, unless the kit marks the action `now` (a DamageAction inside
the game's event handler, or at frame 0 of a buff the handler creates):
then they land as the trigger acts, before its next action, the event's
later triggers and the frame's other hits, and their own triggers run
there too (actions.ts `landNow`). Rossi's Seething Blood extra is one
(2026-11-28): in every batch of Wolven Ambrage projectiles logged at one
ms whose values read the Wolven Blood layers (2fd9 43.68 and 44.34 s,
4a64 61.13 s, 4e5e 13.31 and 13.41 s), each extra reads its projectile's
layers and the next projectile reads both crits' layers more; scheduled,
the extras landed after all four projectiles and read every one's layers.
The log's listing at such a ms is one state for every hit of it (the
batch's start), so it can't tell this apart; the values can
(scripts/probes/same-ms/batches.ts). A rule for every trigger's frame-0
hits (not only `now` ones) measured mixed outside Rossi and wasn't
adopted (docs/tried/2026-11-28-trigger-hits-at-once.diff).

**Which triggers see a trigger's events.** `runTriggers` (actions.ts)
takes events from a queue, first in first out. For each event, after the
engine's own reactions (a freeze, a combo window closing with its buff),
every trigger of the team on it is looked at in team order, then kit
order: its event match, cause, cooldown and counts against the state as
the earlier triggers on the event left it (a stack one used up no longer
matches a `stackAtLeast`); its `if` against the state at the event; a
`chance` draw; then a delayed trigger is scheduled, and any other's
actions run at once, in kit order, each action's `if` and values reading
the state as its trigger's earlier actions left it (a buff's values: the
state at the event). The events its actions emit (a buff applied, stacks
gained) go to the queue's end: they reach
triggers only after every trigger on the current event has acted, and
after the events queued before them; what the statuses it applies set
off doesn't wait (below). So an action moved from the
event's next trigger into the end of an earlier trigger's list still acts
before any trigger the earlier one's events set off; what changes is that
its `if` reads the earlier actions' state where the next trigger's `if`
read the state at the event, and that the moved action no longer has its
own cooldown, count or match. Three things act inside an action, before
the trigger's next action and the event's next triggers: a `hits` action
marked `now` (above), a hit's statuses on a before-damage run (landing.ts
landHit runs the triggers marked `beforeDamage` on them first), and
every infliction, reaction and physical status an `apply` applies
(landing.ts `landTriggerStatuses`, as a hit's own: the `beforeDamage`
triggers on them, their damage, the other triggers; until round 97 a
Combustion's alone). A loop among them is an error like one in the
queue (actions.ts `MAX_NESTED`). Round 31's merge of
Tangtang's dive action into its trigger moved 9c13's Combustion tick at
47.67 s (8350 → 9603 under `tangtang-stare-freeze=dive`): the action's
`if` reading the earlier actions' state, or this Combustion path, not
traced. Before moving an action between triggers, `node
scripts/identity.ts --base <ref> --kit-readings changed` hashes the
kit's other readings too. `tests/timeline.test.ts` pins the queue's
order on a synthetic kit. Which firings an action's move changed: `node
scripts/cli-ab.ts <ref> -- zmdlogs replay <fixture> --trace-trigger
<owner:id> [--assume <id>=<r>]` (the trigger's firings at both commits,
the lines that differ), the first step of a claim about trigger order.

**A physical status's own damage first.** A Lift, Knockdown or Crush a
hit applies deals its own damage, and the triggers that damage sets off
run (a crit's layers, the status's listeners), before the hit's own
damage (engine assumption `status-hit-order` `first`, landing.ts
landHit): the data's AirborneAction / KnockDownAction / CrushAction come
before the skill's DamageAction, and in all 16 batches where a Lift crit
below the Wolven Blood max the applying hit reads the layer that crit
made. Breach (whose IgniteAction comes before its own DamageAction) and
the Arts reactions keep their place after the hit's damage.

**Team order.** A result depends on the order the team is listed in only
where the game reads team positions: a kit's `teamSlotElement` predicate
(Si's battle skill inflicts Heat when Team Position 01 is a Heat
operator) or a cooldown change for the member in a slot (her ultimate's
talent), both from the data; the default controlled operator is the
first; and combo icons that come up on the same frame fire through the
shared combo key in team order unless the scenario's `comboPriority`
(the game's setting) says otherwise (in-game test 126, engine assumption
combo-queue `queue`; `tests/team-order.test.ts` keeps the original order
as the reordered teams' priority). Beyond that, the engine keeps one order the game doesn't
document: triggers of different operators on one event run in team order.
They judge their conditions on the state at the event, but each one's
actions see the earlier ones' (stacks used up, buffs refreshed, events
queued), and draws for `chance` and `choose` come off one stream in that
order; events made per member (Link gained, team heals, attacks on the
team) come in team order too. No example depends on it:
`tests/team-order.test.ts` runs every example under every order of its
team (with expected and rolled crits) and requires the same hits, Si's
examples aside.

### A landing's phases

Round 42 (the round-41-several-targets report point 1: a per-target fact
took an hour of reading landing.ts landHit's implicit order). One kit
hit's landing runs, in order: its cast's SP; its first target swapped in
(TimelineScenario.landingTargets); whether it happens (`KitHit.if`, a
branch); its applications (`applyPhase(false)`) and the before-damage
triggers on them (`inflictionApplied` first); its stacks, before-damage
buffs and their triggers, before-damage SP; a Lift / Knock Down /
Crush's own damage (`status-hit-order`); its damage, recorded in
TimelineState.hits from here on (`addHits`: the recording buffs count it
now); the after-damage applications and their before-damage triggers;
after-damage buffs, used-up stacks, SP, energy; the statuses' record;
its other targets (`landOnOthers`: both phases on each, their triggers
there, each target's facts a `TargetLanding` joined to the record by its
index, `withOtherTargets`); Stagger; a delayed hit's damage scheduled
(`PendingHit.deferred`, with each other target's consumption); then every
other trigger on its events. The other targets come after the first
target's late phase because their applications read the buffs and stacks
it left; a per-target fact (damage.ts `TARGET_SITUATION_KEYS`: the
enemy's statuses, what the hit consumed, Stagger and HP once the engine
keeps them per target) is a field of `TargetLanding`, which the log
check applies in one place (enginecheck.ts `atTargetSituation`). Each
phase is a function of a `LandingScope` (what the phases read, fixed
before any runs: the kit hit, build, panel, cast, `late`, `away`, who was
controlled at the cast, its Link) and of the two values landHit threads
through them, the state and what the applications consumed so far, which
it returns (`applyPhase`, `applyHitBuffs`, `grantHitSp`, `landOnOthers`;
round 46, the backlog-after-round-44 point 1): a new per-target or
per-phase fact edits one function with its inputs named.

**A landing on several targets: what each phase reads** (round 56, the
round-55-typhoeus-team report point 4: the gains read only the first
target's consumption until round 55's `gainsOnOthers`, found by reading
landHit end to end). tests/target-statuses.test.ts "a landing on two
targets, the second alone consuming" pins each row on one landing whose
second target alone holds what the hit consumes; a row that moves from
"first" to "each" is a verdict move, measured before it lands.

| Phase | Reads |
| --- | --- |
| its cast's SP (`PendingHit.sp`), used-up stacks | no target: once |
| whether it happens (`KitHit.if`, a branch) | the first target |
| applications, both phases (`applyPhase`) | each target (`landOnOthers` on the others) |
| before-damage triggers on the applications' status events | each target, on that target |
| the statuses' record (`recordStatus`) | each target |
| stacks it gains (`KitHit.gains`, a gain's `if`) | the most any target consumed (`gainsOnOthers`) |
| before- and after-damage buffs (`BuffApplication.if`) | the first target |
| SP (`KitHit.sp`, `grantHitSp`) and energy (`KitHit.energy`) | the first target's consumption |
| a Lift / Knock Down / Crush's own damage, the hit's damage | the first target (the others': the log check's, `TargetLanding`) |
| Stagger (`dealPoise`) | the first target's situation; the bar is one |
| after-damage triggers on status events (`inflictionConsumed`, …) | each target's events, the event's own `consumed`; a trigger's `if` on the enemy reads the first (current) target |
| triggers on the hit event | the first (current) target |

## Output: Result

```ts
Result {
  total, dps, perOperator: Record<CharId, number>,
  hits: { frame, operator, source: SkillId, target, damage, breakdown, crit }[],
  events?: … ,               // resources, buffs; only when requested
  errors: RotationError[]
}
```

`TimelineResult.moments` is the battle's own distribution
(`DamageMoments`: min, mean = total, max, var, m3; what's random in it that
changes nothing later); `simulateDistribution` gives the fight's
(`DamageDistribution`: those five with the true bounds, sd, skew, p5 / p95,
the battles it's over and their seeds, the crit mode played, `meanError`,
`boundsOver`).

Breakdowns and event traces are opt-in at run time (search only needs
totals), but always produced in tests.

**A replayed fight's records.** The log check's replay sets
`TimelineContext.replayed` (from `TimelineScenario.loggedCrits`, or
`replayed` for a replay without logged crits); a simulation never does. Every
field that only records reads that one flag, so the search's states stay byte
for byte the same (timeline/statekey.ts KeyRules makes each new PendingHit field
say it is a record; the search's key rules for TimelineState, each Scheduled
kind and ActiveBuff sit there, beside the records, since round 56): `LandedHit.facts` (the enemy and the buffs at a landing),
`PendingHit.fired` / `LandedHit.fired` (the firing behind a trigger's landing,
`zmdlogs followups`) and `keepInputs` (`LandedHit.inputs`). One rule reads it
too: a replay leaves a cast's random landed counts to replayCast, which lands
the ones the log shows (casting.ts landedCounts). A log-driven event no cast
makes (a target's death; a dive that hit nothing, packages/logs
valuefirings.ts, only its trigger running on it through `only`) goes in
through `replayEvent` (drivers.ts), its logged landings pinned by
`pinLanding`, the one pin rule replayCast uses too.
Several targets under one enemy id (`TimelineScenario.landingTargets`, the
log check's second replay only; timeline/targets.ts): `TimelineState.enemy`
is the current target's statuses and `TimelineState.targets` keeps the
others'; a landing swaps its target in (by its ref, else operator, event and
frame), applies what it inflicts on its other targets too, a burst and a
status tick run on their own target, and `targetDies` with a `target` ends
that target's statuses. The Stagger, enemy-side kit buffs and the enemy's
clock stay one. `LandedHit.target` / `otherTargets`, `ReactionRecord.target`
and `PendingBurst.target` are set only there (search KeyRules: records).
Every read of one enemy's fields (`.enemy.statuses`, `physical`,
`infliction`, `vulnerable`) in the packages is listed in
tests/enemy-readers.test.ts with what it means (the landing's target, every
target through `everyTarget` / `targetEnemy`, or one enemy by construction:
the planning, unitsAt's first pass); a new one fails there until classified
(round 21, the statuses-per-target report point 1: the hidden holds shifted
the current target only, found a measure per reader).

**Per-operator contribution** of buffs and debuffs uses LMDI (log-mean
Divisia) attribution, as End-DPScope does: it splits each hit's damage
exactly and additively across the operators whose effects contributed.
