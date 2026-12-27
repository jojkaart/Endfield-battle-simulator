# Diagnosis views

Which command answers a question about a log, a kit's place in it or a simulated
fight, with the options worth knowing and the rounds they come from. Moved word
for word from CLAUDE.md on 2026-12-26 (the owner: shorten it), one point per
view. To find one: `efsim zmdlogs which "<question>"`, then `efsim zmdlogs
<view> --help`, then search this page for the view's name. A new view or option
gets its line here, not in CLAUDE.md: `which` reads this page, the question
table in [data.md](data.md) and every command's own help.

- `efsim zmdlogs groups|differences|casts|replay|stagger|bursts|holds --why`, `groups --operator
  <op> --runs` (an operator's non-plain hits as runs in time, by damage),
- `replay <fixture> --targets` (each landing's target; a pass's landing-target entries no landing
  took),
- `node scripts/probes/rossi/combo-crit-holds.ts` (an unlisted own buff's windows read from its
  holder's crit hits' damage, against rules of which stops hold it: the template for another
  unlisted buff),
- `clock --kit-buff owner:id [fixture…] --by-damage` (an unlisted buff's end from its holder's
  damage, against the replay's, each bracket's hit named by its cast or trigger, damageclock.ts
  castOfHit; `--verbose` each hit; `--kept-from <ref>`: measure's kept damageSides record, no
  replay, and so `kit-lanes`; round 66; BuffReplay.kitWindows takes `owner:id`, KitBuffKey, and
  throws on an id alone),
- `clocks` (each clock's lateness by stop kind; `--fit`: per combo, per episode or a share;
  `--around break`; `--json`),
- `replay <fixture> --energy` (each ultimate-energy grant's source, a full bar's loss, a block's
  kept-out grant: TimelineState.energyBlocked, each spend),
- `replay <fixture> --sp` (each SP grant's source, each spend; TOPUP: a cast the replay's SP
  couldn't pay; `--sp --summary` over fixtures or `--all`: per fight, the TOPUP casts and SP),
- `resources <fixture…|--all>` (a short ultimate's `blocked sp n`, UltimateEnergy.blocked, and a
  pre-fight press line, BuffReplay.beforeLog; per caster the TOPUP casts and SP;
  - per operator each later ultimate's bar against its cost: the short presses, and the least ratio
    of bar plus lost energy over cost, a gain's upper bound; `--json` a record per fight;
  - `--by-stage`: each operator's first ultimate by stage kind and stage, short at a start at 0, the
    start the stage gives, and the TOPUP casts and SP by stage kind and stage;
  - a short ultimate's line names the logged keys its cast was placed from, flagged when not its own
    hits';
  - `--kept-from <ref>` here, in `gates`, in `decisions` (round 60), in `totals --all --by event`
    (its matched error, MeasuredRecords.matched), in `hits --layers` (its "kit k",
    MeasuredRecords.kitWindows; round 64) and in `unaided` (the runs `measure --unaided` kept, round
    68): that commit's kept records, nothing replayed, no lock, after `npm run measure -- --at
    <ref>` (a record kind is a measuredrecords.ts RECORD_VIEW_MODULES line; its unit and size
    budget: docs/design/tests.md, `node scripts/measured-records.ts --sizes`);
  - a view at a tree whose code kept none names the newest commit among HEAD and its 29 ancestors
    whose code did (measuredrecords.ts keptElsewhere; smoke's moved logs walk the same way:
    answercache.ts nearestKeptCommit, round 62), before the lock's queue too;
  - `scripts/probes/resources/ultimates.ts` one log's detail;
  - this view, `gates` and the bias probe read a log's record from measure's answers at this code
    and readings, no replay: after `npm run measure`, `--all` takes seconds and no lock; `--fresh`
    replays every log;
  - gates' combo windows from the replayed logs only; scripts/measured-records.ts),
- `zmdlogs gates <fixture…|--all> --earliest [--list n]` (per logged press the earliest frame engine
  startsNow allowed and the gate before it, per cue class and operator: the player model's
  calibration, gatesview.ts earliestRows; a replay per log, round 72),
- `zmdlogs gates` order lines (per operator and All operators: presses with an older or newer icon
  up;
  - GateRow.icons) and `node scripts/probes/timing/combo-order.ts [--kept-from <ref>] [--fresh
    [--first]] [--assume …]` (each press with an older icon up classed: inside this press's
    slow-down (the placement's order inside one stop, which the log's cast events decide where their
    times differ, never a window: 13 of 14 pairs put the older press first; the order inside one ms
    is the export's own sort, docs/design/data.md "Cast events of one ms", round 99), opened inside
    its cooldown, or other, each class by the older icon's operator;
  - from measure's kept gate rows (GateRow.icons `why`, gatesview.ts OLDER_WHY), `--fresh` replays
    every log with the full tally;
  - a combo-window rule is judged on the second class only;
  - measure's Time gates line sums the classes per group, "older icon up", and lists the development
    older icons by class and operator that moved), BuffReplay.windowHistory / windowEvents
    (packages/logs windowhistory.ts: a combo window's whole history),
- `node scripts/probes/timing/window-openers.ts --operator <op> [--state <buff,…>]` (a window's
  openings by kind, each holding the icon to the next opening or press: per kind the segments a
  press ended against those another operator's newer icon was pressed through, which the
  oldest-first key can't do with this icon up: a kind never pressed from and often passed over is an
  opener the game may not show;
  - round 59: Liino's Cosmovoice windows, 1 of 58 pressed, 12 passed over) and `gates --openers
    [--openers-span s]` (what could have opened a shut press's window, and per openCombo trigger the
    log's side: the logged hits whose key shows its event, loggedevents.ts;
  - a watched trigger that fired while its openCombo's condition failed prints "its openCombo
    refused", TriggerRefusal `openCombo`, round 55: a burst the by-source line seems to refuse may
    have counted;
  - a refusal whose event a sibling trigger of the same owner took at the same frame says `taken by
    owner:trigger`, TimelineState.triggerFirings, watched triggers only),
- `gates --windows-in-cooldown [--kept-from <ref>]` (each combo window stretch opened only inside
  its combo's cooldown, from the kept gate windows, GateWindow.ready / pressed, gatesview.ts
  cooldownStretches: only `--assume combo-window-cooldown=trigger` has any;
  - `node scripts/probes/timing/shut-presses.ts --from <ref> [--assume <id>=<r>] [--list]`: the
    presses shut now and not under a reading (the old `trigger` by default), joined by GateRow.key,
    gatesview.ts gateRowKey, made in the view;
  - world time between two replay frames: replayclock.ts `worldFramesBetween(replay, a, b)`
    (BuffReplay.appliedStops), never one state's `slowdowns`, a working list that drops ended stops;
  - the combo skills a window gates: engine `windowCombos(kit)`, never a filter of its own),
- `replay <fixture> --windows <operator>` (a combo's windows: what opened or refreshed each and by
  what, an event its cooldown kept out, each press with the window it found, the logged press and
  the hits at its ms;
  - `replay <fixture…|--all> --windows <op> --json`: each press as a record;
  - it and `gates` name a source-less window's opener by its kit trigger, WindowTrace.fired;
  - a combo trigger during the cooldown is lost: `combo-window-cooldown`, default `shut`, round 97;
  - a press uses its window up, and an operator's own combo may light it again:
    docs/design/timeline.md "A press uses its icon up", round 106;
  - a window-timing reading's first check: `node scripts/probes/timing/kept-triggers.ts`, each press
    after a kept trigger that ran out inside the cooldown, against a fresh trigger; round 49 ruled
    out `ready`),
- `decisions` (COOLDOWN: a cast before the replay's own cooldown had it ready; LOST: a logged crit
  or reaction level no landing took, a moved landing's lost facts),
- `casts <fixture> --passes` (each placement pass's casts and the stops pass 2 read),
- `casts <fixture> --fates` (each logged cast event's fate and the rule that decided it: a cast
  event that isn't a press, an entity's start, a slot swapped back, a tick, a move; castassembly.ts
  LOGGED_CAST_FATE_RULES, docs/design/data.md "Cast events that aren't presses"; round 71),
- `casts <fixture> --assume <id>=<r>` (the placement under a reading it reads: combo-operator-hold,
  break holds, combo-curve),
- `clocks --fit --by operator` (each combo operator's own fit: is its hold its own?),
- `totals <fixture> --parts` (the matched parts by |counted − logged|: which landing carries a mixed
  log's offset undone),
- `casts <fixture> --joins` (every join's rule, times and inputs: the newer cast that superseded it,
  how far past its next slot, on its way),
- `away <fixture…|--all> --casts` (casts stretched past their frames: a pause shorter than an away
  stretch),
- `offsets <fixture…> --edges` (a factor stretch's edges and a ready stageFactors entry),
- `fit-build <fixture> --operator <op> --skill-levels` (each skill group's level: a roster entry
  without them),
- `casts --event-lags --against-holds` (a cast event's world lag from the start unheld and held by
  teammates' stops),
- `efsim kit <operator> [--levels]` (each skill's cooldown and cost, and its energy line: per hit,
  the SP part, its block, its triggers; its Stacks section: whether a development log lists each
  stack's game buff),
- `efsim assumptions --cheapest <id> [--n]` (the cheapest development logs whose kept plain run read
  a reading: a reading's first measure),
- `landings <fixture…|--all>` (the replay's landings against their logged hits by kind, `--firings
  <trigger>` per firing),
- `counterfactuals <fixture> --from s --to s` (which counterfactual explains a window's off hits;
  `--pairs`: two singles composed, for a residual of one buff on and another off, round 64),
- `record <fixture>` (a recording buff's bursts hit by hit, each burst's totals value beside its
  landings' own; `record <fixture…|--all> --summary`: every recorded burst, a row each, `--json`),
- `cooldowns <fixture…|--all>` (each pair of a skill's casts with its slack, and what set its ready
  frame, read from TimelineState.readySets: cast, group, trigger owner:id, rate, revival;
  cooldownsview.ts cooldownSetters; COOLDOWN's "set X s (its table's Y s: why)"),
- `gates <fixture…|--all> [--operator <op>]` (per logged cast the lock its previous cast set,
  followed through its holds and jumps, the slack, the cooldown's slack and the combo's window;
  - per operator the windows as stretches between presses (gatesview.ts windowStretches, from
    BuffReplay.windowHistory: GateWindow.stretch, a source-less opening named `forced` or by its
    trigger; each opening's trigger is TimelineState.comboWindow `by`, and the battle event behind
    it `event` (WindowOpener: type, kind, what, operator, forced; on its WindowEvent too;
    windowhistory.ts openerWords; STATE_KEY leaves it out; printed as "event: …" by `replay
    --windows`, `gates` (per operator "windows by opening event", `--windows-in-cooldown`) and
    `decisions`' OPENER lines); a window replayCast opened for a press that found it shut has the
    WindowEvent kind `forced`) and used, judged at print time;
  - `--kept-from` says when a record module differs from the tree;
  - scripts/probes/timing/unused-windows.ts lists the stretches: does an operator act as soon as the
    game lets it? measure's "Time gates" line sums it per group, and the development combo presses
    whose window turned shut or open follow it, from the kept gates records;
  - which counter counts what (cooldown early, window shut, older icon up, stretches opened inside
    the cooldown, presses `shut` turns, COOLDOWN lines): docs/design/tests.md "The time-gate
    counters", and a brief that quotes one names its command;
  - scripts/probes/timing/chain-slack.ts per pair of skills),
- `decisions --kind K,…` / `--counts` (a MADE line names the replayedSkill rule that chose the
  skill),
- `decisions --kind ROLL` (the chance draws the log doesn't decide: measure names the moved logs
  whose rolls a change re-dealt),
- `efsim gamedata text <operator|id>` (an entry's texts in English),
- `totals --side log|replay --several` (the several-target fights' own ranking),
- `totals --all --side log|replay` (what is still one-sided),
- `totals --all --operator <op> --by event [--match <regex>=<label>]` (an operator's matched,
  replay-only and log-only hits by logged event or a class of her kit's keys, summed over the fights
  from the cache; onesided.ts oneSidedByEvent; `--json` a row each),
- `efsim gamedata curve <id> --frame n` (a dilation's curve),
- `gamedata dilations --targeted` (every BuffData TimeDilationAction with its targets),
- `zmdlogs buffs --buff <re>` (each listed buff's kit buffs, their zones and its own BuffData
  attributes),
- `holds --dropped --all` (a dropped bound names the still span it conflicted with:
  PlacedHolds.conflictStills),
- `holds <fixture> --against <id>=<r>` (which units and bounds a reading moved: the rule or the
  placement?),
- `away <fixture…|--all>` (an away stretch's clocks: a pause or a phase; `--events`: the events
  inside each),
- `hits <fixture> --against-hit <s>` (a hit's zones against a neighbour's),
- `ends <fixture> [--at <s>]` (which listed buffs end at a moment, which go on),
- `stack <owner:stack> <fixture…|--all> [--at-cast <re>]` (a kit stack's value at each cast; `{on
  the next cast's frame: …}` on a row that changed nothing: a late use-up there, none a lost one;
  `{path: …}`: the cast's jumps, JUMPDROP / BOTHPATHS, where its consumer of the stack sits on a
  skipped part),
- `casts --choices` (a late join's rule, REALIGN, and why a landing didn't join its key's running
  cast: "not joined to …", each failed condition; a landing no twin rule took, each rule that came
  close and its failed conditions: packages/logs/src/twins.ts `TWIN_RULES`),
- `replay` (TAILKEPT: a tail a guard kept),
- `decisions <fixture> --why-kept` (per kept tail, the replay with it cut: which logged hits lose
  their landing, those first, LOST; `--top n`, 0 all),
- `hits <fixture…> --layers <owner:id>` (a layered kit buff: the log's count, the replay's, the
  value's; `--by-cast`: per consuming cast, `--sources` each layer's applying step, age and end;
  "listing n": read from the listing, "kit k": the replay's kit windows of the buff at the hit,
  hitexport.ts withKitLayers),
- `statuses <fixture> --inflictions` (a stack's arrival per target),
- `statuses --controls <fixture…|--all>` (each control status, and whether it froze),
- `hits <fixture…> --targets` (the check's target against the replay's),
- `worldtime <fixture> <a> <b> --holds --without <op>` and `worldtime <fixture> --series <event>`
  (world time with the hidden holds and one operator's stops out),
- `clocks --breaks`, `casts --event-lags --all` (each operator's event lag by skill kind: check
  before calling a press late),
- `replay <fixture> --trace-trigger <spec> --against-starts <buff>` (a trigger's firings against the
  log's starts of its buff; a replay-only firing inside a logged run: "refresh fits" or "not kept"),
- `zmdlogs unaided <fixture…|--all>` (the check's replay's presses played as a simulation, each no
  earlier than its logged frame, everything else the engine's: per press the gate that held or
  dropped it, a held combo's opener on the check's side, per fight and operator the damage against
  the log's beside the check's bias;
  - `--strict` drops a short ultimate the default tops up;
  - `--hits` on one fixture (`--operator`, `--from s --to s`): per logged hit the check's landing
    and the simulation's, the zones and modifiers only one side has, then the modifiers by how many
    hits each side lacks;
  - round 65: −35% a fight where the check's bias is within ±2.3%, docs/open-problems.md "The
    unaided simulation of the logs";
  - round 67: −23%, with the replay's pre-fight presses made, a window only an enemy's attack opens
    forced at its logged combo, and a combo the icon queue holds behind an older icon pressed after
    that icon's press;
  - round 68: the pre-fight press, the forced window and the enemy-only opener are the check's own
    (replayrun.ts withCastBeforeLog, drivers.ts forceComboWindow, model.ts enemyOnlyOpener), never a
    copy;
  - a count of held combos reads UnaidedPress.openerClass (`check-event`, `forced`, `ahead`,
    `none`), never the opener's words;
  - a press its kit makes unavailable at its logged frame waits for the state up to the operator's
    next press, gate `other` "unavailable to frame n (<the failed part>)" (unaided.ts judgeFrom,
    round 69; the part, e.g. `buffActive gloompurge_arcana`, is timing.ts unavailableBy, which
    earliestStart's refusal names too, round 70);
  - a stage fight's simulation takes the fixture's stage factors as TimelineScenario.damageFactors
    (stage.ts stageDamageFactors, applied in situation.ts damageOptions; round 70: the 94 fights'
    mean −22.3 → −24.9%, −25.3% with one teammate chain after a pre-fight press), never a factor
    summed outside landedTotal, but a break phase (Hard 11's ×0.1) as an enemy action `breakPhase`
    at its logged start, ended by the simulation's own Stagger break (engine stagerules.ts
    breakPhaseModifiers, resources.ts breakPhasePoise; round 71: the three Hard 11 fights
    −42/−63/−43% → −77/−85/−76%, the simulation never breaking the bar);
  - `--against <id>=<r>` (repeatable), `--against-patch <file>` or `--against-set
    <file>:<CONST>=<v>` on a few fixtures: the same fights under a reading or a code variant
    (scripts/unaided-at.ts: a copy of the working tree) paired with the plain runs, per fight and
    operator before → after and the gates (unaidedab.ts UnaidedAb; round 70) and, there and under
    `--against <ref>`, the landings only one side has, "past the fight's end" marked
    (unaidedbyhit.ts runLandingMoves, round 84);
  - fewer hits or weaker hits, the first question of any deficit: `--by-hit [--operator <op>]` (the
    gap split exactly in count, value and the check's own error, per operator and per skill and hit;
    UnaidedRun.byHit; round 84);
  - `--windows <op>|all --summary`: whether the shut windows' opener came late, another first or
    never (UnaidedPress.simOpener; round 84);
  - `--stagger`: the Stagger bar per press against the log's;
  - a queue-held press says whether the check pressed past the same icon (UnaidedPress.ahead; round
    84);
  - `--windows <op>` on one fixture: why the simulation itself shut that operator's windows (every
    opening and refresh from the simulation's own window events, TimelineScenario.recordWindows,
    round 70), the check's opener followed back press by press (unaided.ts openerChain);
  - its teammate lines carry the forced run's count, teammatesteps.ts (its pre-fight press the
    check's too, round 70: Liino's free time 599 → 185 s), beside their own, and the logged teammate
    casts by skill ("never as a teammate", UnaidedRun.teammateSkills);
  - its cast-lock holds by root and drift, each root's kind and skill pair against the log's gap:
    `--locks` (unaidedlocks.ts, round 69's lock-roots.ts; a root whose press the placement chose
    among a shared key's skills or opened beside its key's running cast is the placement's,
    UnaidedPress placedBy / sharedKey / split, counted apart), the logged basic pairs against a
    step's window and action: `--chain-pairs [--through-skill]` (`--offsets`: by the frames from the
    window's first, per operator and step), two commits' kept runs side by side: `--against <ref>`
    (no "=": a reading is the variant above), all from measure's kept unaided runs;
  - per press of an owner a kit stack's or kit buff's value on both sides: `--stack <owner:stack>` /
    `--kit-buff <owner:id>`, a kit trigger's firings paired, each unpaired one by the other side's
    refusal: `--trigger <owner:trigger>`, the stack at each hit of a regex `--at-hits <re>`, an
    element's statuses at each press `--element <el>` (unaidedstate.ts; a new state question reads
    unaidedRun `atPress` or `afterPress`, never a record field of its own; round 70, round 71);
  - `--kept-from <ref> --replay <ids>`: those fights at this code, the rest the ref's kept runs (a
    change that reaches only them, round 71);
  - per skill the failed part of `available` (UnaidedPress.unavailable);
  - one pending teammate auto per operator in every state (tests/teammate-invariants.test.ts,
    tests/helpers/state.ts pendingAutos; round 71: withCastBeforeLog's merge had doubled every
    teammate's chain since round 68);
  - a teammate-model change (timeline/teammates.ts: engine assumptions teammate-start,
    teammate-pause) counts the logs' teammate steps first: `node
    scripts/probes/teammates/teammate-steps.ts` under the lock (the log check's presses forced at
    their logged frames, each operator's free time the log's, packages/logs teammatesteps.ts; per
    operator, stretch length, cause and reach class, `--against <id>=<r>,…` a column per reading,
    `--log-timing` the log's first-step delays, `--from <after.jsonl> --compare <before.jsonl>` two
    codes' rows before → after and the fights that moved, the model's share from its steps with a
    hit (landedSteps, round 84); the rows' other tables, `node
    scripts/probes/teammates/step-value.ts <rows> [--pace] [--runs] [--consistency] [--by-length]
    [--operator <op>]`; round 67: a share of free time hid +41.8% steps); 
- which view answers a question: `zmdlogs which "<question>"` (the views, scripts/ and
  scripts/probes/);
- `zmdlogs events <regex> [fixture…] [--gap ms] [--listed <re>]` (a logged event's hits per cast
  over every development log, and whether the listing names a buff; the log only, no lock);
- `zmdlogs list --costs [--max-seconds n]` (each log's replay seconds from measure's kept answers: a
  unit test's fixture);
- `efsim simulate <scenario> --readings` (the readings a run read, each other reading's total);
- `groups --operator` files a teammate's buff and the listing's layers (±n) before own;
- `zmdlogs <view> --help` prints that view's lines;
- progress lines go to stderr, `--json` stdout is JSON lines only (`2>/dev/null` where a tool merges
  them);
- `efsim gamedata handlers abilityEvent <n>` (every listener of one event, ALL DISABLED where
  nothing runs),
- `hits <fixture> --same-listing <s>` (the nearest hits with the same listing: check a listing lead
  there first),
- `boundaries` (a boundary rule's base rate),
- `replay --trace-stack owner:stack`, `replay <fixture> --trace-buff owner:id` (each change of a kit
  buff's expiry and the step that made it: a freeze's +frames),
- `replay --kit-buff <b> --against-lanes` (each pair's ends: ENDS DIFFER, with the disputed span by
  the holder's damage),
- `kit-lanes --kit-buff owner:id <fixture…|--all>` (the same over many fights),
- `gating --kit-buff owner:id <fixture…|--all> [--long]` (a buff a skill's `available` reads,
  Twilight: per window the last cast that needed it and the first it shut after, the holds before
  each by kind and its own clock there, a bracket on the kit's duration; `--long` runs it 600 s
  through ReplayProbe.buffSeconds, no kit edit; gatingview.ts),
- `listing <fixture…|--all>` (where a log's listing thins out: engine-only kit buffs on by damage),
- `casts --gaps <op> <fixture…|--all>` (each landing against its own cast and the previous one:
  which anchor is constant),
- `hits --at-breaks <ms>` (the hits at each break's ms and after it),
- `node scripts/probes/order/flip-batches.ts` and `flip-rules.ts` (a batch-order question: each
  decided pair's frames inside one logged ms, flipped by ReplayOptions.probe `orderAt`
  (ReplayProbe), unpinned landings included, a probe's order only; which static rule fits them;
  `batch-interactions.ts` the batches where an infliction meets a consumer),
- `node scripts/probes/ticks/listing-snapshots.ts` (each log's ticks that fit the tick before
  against the application; the check's tick snapshot follows the run's `tick-snapshot` and
  `combustion-snapshot-zones` readings, logcheck.ts `tickSnapshotSource`),
- `hits --help` (every `--json` field; `differences[].decoded`: a value read from one state count,
  decoded on each side, engine expr.ts decodeValue),
- `offsets --all --bound` (the factor interval that fits every clean hit within ±1),
- `decisions --all` (TAILKEPT by guard: `[shown-own]` a tail kept on the cast's own landing; TAILCUT
  detail `whiff`: a cut whose later landings whiff, BuffReplay.tailCuts `whiff`),
- `node scripts/cli-ab.ts <ref> --hits-zones <fixture>` (which kit buff moved each hit),
- `followups <fixture…|--all> --operator <op>` (a kit trigger's own landings against the events that
  fired them; `--json` a record each, paired, replay-only or log-only, followupsview.ts
  FollowUpRecord; a watched trigger's refusals, ReplayProbe.refusals →
  TimelineScenario.watchTriggers: LOGONLY lines print `refused: …`),
- `holds <fixture> --steps <from>-<to>` (the hidden holds' per-frame steps);
- `efsim gamedata enemy <enemy|fixture>` (an enemy's tables and its stage's text, with a stage's
  candidate buffs by their keys: read it first for a stage log; each stage param "read" by its
  reader or NOT READ, and so each modifier the enemy has from birth, round 135; `gamedata stages
  --census`: every unread param over the development logs),
- `zmdlogs targets <fixture>` (`--carriers`: which targets each enemy-side kit buff's applying
  landing reached; a several-targets fight's targets as spans: first and last hit, kill, hits and
  who dealt them, shields broken; `--against <id>=<r>`: two assignments matched by kill and span,
  the hits that moved; each target's logged damage against the fixture's `severalTargets.hp`: a pair
  off by + and − the same amount had hits swapped between them; without an `hp`, `node
  scripts/probes/targets/target-hp.ts [fixture…]`, a killed target's sum is its HP),
- `efsim gamedata stages --params <key|text>` (every stage with that param, its line filled),
- `efsim gamedata diff <old> <new>` (what a patch changes in the compiled data; `--buffs`),
- `gamedata tree <abilityentity_…>` (an entity's spawns);
- every view that replays takes `--assume`;
- what an operator's non-plain matches assume: `zmdlogs assumed --operator <op>`;
- what a reading changes: `zmdlogs decisions <fixture…|--all> --assume <id>=<r>` (the replay's
  decisions) and `hits <fixture> --against <id>=<r>` (the hits);
- one command at two commits' code, the lines that differ: `node scripts/cli-ab.ts <ref> -- <efsim
  args>` (`--allow-fail`: a refusal compared as its exit and error line; `--ignore-times` /
  `--ignore <regex>`: lines that differ every run; `--holds <fixture>`: which bounds a change moved;
  `--placement`: every log's cast placement and the rules that moved; `--script <file> [--outs] --
  <args>`: a script's own output at the ref's version of it (the ref's copy runs under
  scratch/cli-ab/; `--outs` the folders it wrote; measure's second side reads the answer cache: pass
  `--fresh`)).
