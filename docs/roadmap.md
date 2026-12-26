# Roadmap

Only what's next, about one screen. Each step's leads, numbers and open
questions: [roadmap-details.md](roadmap-details.md) (same order), which also
holds the longer-term list. What's done: the [journal](journal.md). Every
playable operator but Argent Flow (out 2026-12-16), weapon and gear set
has a kit (batches 1–6,
[kit-process.md](kit-process.md)); the October review is done but for items
below ([review-2026-10.md](review-2026-10.md)).

**Focus (the owner, 2026-12-04):** the accuracy that matters for
simulating teams in the general case, finding their rotations and
comparing them with each other, not replicating every log. A round
first takes what a simulation reads (a kit's values, its resources and
cast lengths, one operator's consistent bias); log-only reconstruction
(placement, twins, whiffs, several-target assignment, hidden holds)
only where it hides such a mechanism.

## Next steps


- **The six teams' numbers fit the rules of today** (round 126, 2026-12-25): every list searched again for one ultimate
  at a time, all measured at one commit. Left with lists from before: the Endministrator's team and its sweep, the 26
  operators of Mimino's slot, the four others tried in Wulfgard's.
- **The team pages after a changed rule, kit or build**: `node scripts/team-pages.ts` plays and writes their numbers,
  `--check` names those left behind (round 130); all five stand on round 129's rules. Liino's fast list in Ink Melt
  and Gilberta's were searched again after it; beside Gilberta there is now a plain one of six rules (`-precise`), the
  one before it is `-precise-stronger`.
- **`own-slowdown`** (open-problems "Rossi's combo Crit DMG window"): once her combo is placed 10 frames sooner, her
  crit buff's logged ends fit `holds`, not the default; the listed buffs of the hold-outs say the default.
- **Who fits each slot, for the team pages**: `efsim slot` (round 125; docs/design/rules.md "Who fits this slot")
  answers it. **Next:** run it for the pages' slots from round 126's lists. Since round 133 whoever is close gets two more
  searches: of 20 rows with a list known from hours by hand, 18 come within 4% of it; Liino in Wulfgard's slot (tight, −6%)
  and Gilberta in Mimino's (casual, −8%) don't. **For the owner's Gilberta team** a better precise list is saved, not put
  in (scripts/probes/planning/found-round-133/).
  "The team without them" is no table of the pages (the owner, 2026-12-25: a search per operator is more than it's
  worth there).
- **What the contribution report leaves out** (the owner's idea, 2026-12-25; round 131 measured it over six teams,
  details "What the credit leaves out"): no rule found that brings the credit nearer, so the report stays as it is;
  the pages say in a sentence where an operator is worth clearly more (Wulfgard in Ink Melt, Arcane beside Estella).
- **The gear loop's answers** under `casual` and `logs` for the player of round 119 (docs/design/rules.md "Where the
  player looks"), with round 126's lists.
- **The README's rows without a cause** (round 120, its tables by operator and stage): Tower 22's jade orbs
  (open-problems "Mimino"; the boss's BuffData first), Tower 19's 4aa7 (an ultimate that hit nothing, round 121),
  1a77's Heat Burst of Akekuri's.
- **Time gates** (rounds 43, 45, 47, 49, 50): the chain windows match the logs; Si's
  Final Stroke runs beside her action, startCdFrame starts cooldowns; a
  combo trigger during the cooldown is lost (the logs, round 94; the default since round 97),
  a press leaves its window open;
  round 50 undid Typhoeus's max-Signs window (test 124: only a Sign added brings her
  combo); round 53: Liino's own Cosmovoice bomb opens no window of hers (`by: teammate`),
  the other unused windows noise; round 99: Typhoeus's icon comes up at her cooldown's
  end with 8 Signs, for her alone, against the owner's tests 124 and 127 (open-problems "Time gates" 5);
  next Laevatain's combo lock (test 121), 1a77's Melting Flame (round 55: a whiffed tail,
  ReplayCastOptions.whiffFrom, and JUMPDROP by skippedBy fix it but worsen the hold-outs:
  held back, docs/tried/2026-12-06-tail-whiff-cast-bound.diff; next a whiff read from the log).
  Twilight's windows scatter ±1.5 s around the model, no duration fits every window (rounds 53, 55).
  Round 55: test 126 answered, `combo-queue` defaults to `queue` (oldest icon first, a tie
  by team order or the scenario's comboPriority; the Kay team −4–8%). Round 57: the rules lists
  re-tuned under `queue` (Liino's combo pressed, Ink Melt's sequence guarded; each team above its `free`
  numbers, no combo priority beats team order; docs/teams/); of the replay's presses with an older icon
  up (open-problems "Time gates" 9), 87 follow a trigger inside the older combo's cooldown, 47 others seemed to
  need it: cooldowns that end late in the engine. Round 95: Tower 25's layers are ×0.96 each (fixed); the other
  late ones are, by elimination, the log's placement (open), no error found on the 475 clean cooldowns.
  Round 97: `shut` is the default for every operator (the unchanged lists lose 6 to 14%); next, once, `tight` gets its
  buttons' delay and every list is searched again.
  With it, in both engines: a hit-stop inside a longer one no longer ends the gate early; a status a trigger applies
  lands as a hit's does; a slow-down later in a cast starts when it comes, and holds what is there then; Arcane's
  combo gives time back only to what the slow-down it ends had held; a frame's second press is judged after what the
  first landed at once. And the rule driver's attack button is whoever is
  controlled: a teammate Laevatain's or Yvonne's ultimate has the player make her attacks and swap back when they are
  over (before, no basic attack for the rest of the fight: Laevatain's rows in the slot sweeps are artefacts until
  they are run again).
  After it, for the next engine round, one rule instead of single cases (round 97's friction report, point 2): whatever
  is made on the world's clock while a stop runs waits out its rest, read on the logs where they can tell. Buffs,
  reactions and bursts do; an infliction, Vulnerable, a combo window, a trigger's own hit, a Link and the wait before the
  attacks of an operator the player lets go of (inside the stop of the ultimate that took control) don't, and Arcane's
  reset gives them back time they never waited. (A Corrosion that two overlapping stops hold is done: round 101,
  assumption `status-in-stop`.) Found by the lean core's random teams, rare, a few frames: `holdNewStatuses` misses a
  reaction with by chance the start, end and level of the one it replaces. The core follows that round. In it too, found
  the same way: a buff kept for a whole cast (Aspirant's, Glorious Memory's: `whileCasting.until`) isn't held with the
  cast by a teammate's stop. And a teammate whose skill jumped past its exclusive frame before a stop held it is free
  from the jump, not from the skill's moved start (timing.ts `exclusiveUntil`; no kit has it, lean-core.md "Meant
  differences").
  Round 67: no kit trigger is missing behind the unaided simulation's shut combos (round 65's 193 a
  miscount); its pre-fight press, enemy-attack windows and queue order fixed (a fight −35.0 → −23.1%);
  what's left is the simulation's own chains (Melting Flame, Kay's Naives, held openers).
  Round 67: Typhoeus's unaided error (−44.7%) is mostly her aerial combo dropped behind older icons, her
  hover lost with it (−31.8% with the controlled operator's own combo outside the queue, held back): test 131.
  Round 102: the loss by first cause (open-problems "The unaided simulation of the logs"). Round 106: a press uses its
  icon up and an own combo may light it again, in both engines (docs/design/timeline.md). Round 128: an
  ultimate's stop holds what its own operator has thrown ("Time gates" 11), four attacks' projectiles fly; the
  refusals sorted (no one cause left; perhaps 3 to 6 of the 21 points are a simulation's own error). Round 129:
  Rossi's wolves and Laevatain's attack 4 fly; a stop no longer opens or shuts a skill's no-cast frames. Next: known
  model errors 8 and 9 (shots not yet thrown, jumps and windows in a stop), the cooldown edge ("Time gates" 12), and Zhuang Fangyi's attack 2, held back.
- **Resources** (rounds 43, 45, 47, 51: `zmdlogs resources`, measure's energy line; Arcane's bar, the Si
  boss's revival (refill, and its level script's SP set and combo reset), a boss rush's or Tower 19's full
  start bar and the battle skills' detached team energy fixed; no operator short in every fight): next a boss
  rush's SP start (test 123), the combo reset (test 122) and Wulfgard's gain; open-problems "Resources".
- **Architecture review** ([architecture-review.md](architecture-review.md),
  2026-11-16): the quick wins 1–7 first; the button model, one start
  check, event stepping, run checks, visible states in kits and assumption
  switches (8, 9, 3, 4, 10) are done, and the package boundaries and
  the design.md split (12–14, friction round 2); the accuracy scoreboard (11) has
  kit and stage fights since round 49 (hold-outs: kit 1.5%, stage 3.5% after
  round 53's away-stretch leaving edge; the rest of the stage row's
  one-sided share sits before away stretches: open-problems "The hold-outs'
  stage fights"); next
  more open readings registered as kit assumptions (tests 101, 102, 108);
  the rule driver's start checks are cheap since round 55 (2.1×, the same
  runs), its cues, SP levels, triggers and situations since round 57
  (rules.md "Speed, round 57"), the simulation's landings, triggers and
  modifiers since round 65 (×1.15–1.27, rules.md "Speed, round 65"),
  the hits list since round 66 (a persistent append-only list: rules
  ×1.10–1.20, rules.md "Speed, round 66"); round 79 measured the state's
  copies at about 2% of a rule run and 1% of a log replay
  (timeline.md "State sharing (round 79)": no redesign kept); round 81 C
  screens a guided search's candidates on 3 seeds first (CPU ×0.76–0.87,
  the same lists; rules.md "The search's staged seeds (round 81)"); round
  85 gives it edits read from the list's own fights with other decisions
  tried along them (rules.md "Rollouts from the list's own fight": +4–11%
  on three teams whose lists it had called optimal; the examples
  since round 88, all five again in round 98); round
  83 cut the allocations a landing by about a fifth (×0.89 rules CPU,
  timeline.md "Allocations per landing (round 83)": the HeapNumbers
  left); what is left is work not done: a fork of the current list's run
  at a candidate's first differing press, the driver's gates, the
  replay's passes, start-up.
- **The lean core** (the owner, 2026-12-22: go, in Rust): simulations move to
  round 87's design, the same hits at about a sixtieth of the cost, under
  principles that keep it small; [design/lean-core.md](design/lean-core.md)
  has them and the five stages. Stages 1 (round 90) and 2 (round 96) are
  done: all 145 kits, the player who notices things, equal to the engine by
  the rules in 197 of 216 example fights, the rest the Corrosion two
  overlapping stops hold, which the engine plays the core's way since round
  101. Its removing round (100) took a rule run's cost back to what it was
  before stage 2. Stage 3 ([plan](design/lean-core-stage3.md)) is done:
  `efsim rules` plays on it (round 103), and so does whatever only asks
  for a list's DPS (round 105): guided search, gear on rules, `gear-loop`,
  `diagnose`, its tables too, and `rules --contribution` (round 107), and
  the guided search's rollouts (round 111), which since round 113 are all it
  looks into a fight with: the old engine's analysis found nothing they don't
  ([what a search tries](design/rules.md#what-a-guided-search-tries-round-113)).
  Compiling a team takes a third of what it did (round 109), and once does
  for both starts (round 115), which gains no measurable time in today's
  commands: only a new team played on few seeds from both starts is faster
  (×0.83 on 6 seeds), and a search seldom does that.
  Its step 5 (round 116) sorted what the core still refuses
  ([table](design/lean-core.md), "What is refused"): every example's list
  plays, so `rules` no longer falls back on the old engine: it says in one
  line what can't be played and what to do instead. A dodge (`--dodge`) is
  an option of a rotation alone. The gear step itself stays
  as round 104 left it, 11% cheaper: a screen of every loadout ended behind it
  ([round 108](design/gear.md#a-gear-search-that-plays-less-round-108)).
- **Friction rounds** ([friction/](friction/README.md)): the last one
  round 110 (2026-12-24, [summary](friction-done/2026-12-24-round-110.md):
  all 192 points sorted, the lock's queue and the checks before a commit
  done); next: [its backlog](friction/2026-12-24-backlog-after-round-110.md),
  six shares, the first three done (rounds 114, 112 and 127);
  the accuracy list ([after round 84](friction-done/2026-12-22-backlog-after-round-84.md))
  adds the landing phases that read only the first target, a tail cut whose cast's own
  actions run on and one rule for what a jump skips (Laevatain; both built in part, held back),
  Typhoeus's slot-named cast events read by slot,
  after
  6a02's combo ready frames moved by a teammate's slow-down, the situation's enemy and HP per target and the
  own-stop rule's unification to round 25's
  and chance triggers from the log, a kept cast's pending jumps: the casts made before their cooldown (26) and the logged
  crits no landing takes (1027; done 2026-11-28: a landing takes its
  paired hit's crit, `pairedCrits`, 1027 → 6; done 2026-11-28: a ms
  batch's order, Rossi's Seething Blood extra inside its crit's handling,
  her projectiles 5, 3, 4, 2, a Lift's damage before its hit's
  (`status-hit-order`); Si's Inksoul record's condition right, the
  replay's teammates' buffs over-count it (Xaihi's amp gate, c3c7); the
  landings' shared offsets 2026-11-28: Arcane's Final Strike lasers at
  12–24 frames from the data, Rossi's joined bleed ticks, the Combustion
  ticks from the log a reading `status-ticks`; done 2026-12-02 (round 35) a tick's ATK from
  the tick before, its DMG bonus at the tick, in the check too (`combustion-snapshot-zones`), the bleed's ATK
  retaken each tick (`tick-snapshot`), no static order inside a logged ms; next the Combustion series'
  applications, Typhoeus's floating Final Strike, the lasers' hold in a
  stop); declined for blindness: a hold-out's
  change split by cast kind) joins the next round once about five new
  reports have collected.
- **Operator bias** (round 43, 2026-12-04): each operator's signed error on the hits it matches (the
  scoreboard's Bias columns, `scripts/probes/bias/operator-bias.ts` per skill kind, the hold-outs one aggregate);
  done: the burst-made weapon buffs before the burst's damage (Arcane −1.2 → −0.4%); round 45: the totals' twin
  mark, 04d4's promotions (Snowshine +2.3 → +0.4%), the Swordmancer hit before its skill's damage, Ember's layers
  in the totals (−2.2 → −1.1%); round 47: Typhoeus's hitless battle skill read by its slot (c77c −4.4 → −0.7%),
  Gilberta's field rate fits wherever the replay's Vulnerable does; round 49: Avywenna's, Ardelia's, Zhuang
  Fangyi's, Chen Qianyu's and Perlica's mismatches are teammates', the listing's or one fight's, no kit value
  (`scripts/probes/kits/mismatch-causes.ts`); Last Rite's combo energy reads the Cryo stacks after its frame's hits
  (9555), the Vulnerable count checked (33 of 35 fields; 4a64 a placement case), Arcane's one-sided landings by kind
  (timing pairs; a finisher as control evidence and Rossi's ring path adopted, development 0.9 → 0.8%); round 51: a
  shared timer's layers kept to the log (d4fb's Slashing Edge), 9847's ramp bounds dropped by the Stagger's
  flatness, not a conflict; round 61: Arcane's one-sided classes are holds and the fight's end, her bias scatter,
  ultimate 2's INT Amp ends at her next combo (c77c); next the hold-outs' +1.2% mean, dbae's Xaihi hitless ultimate, a hold inside a Stagger
  that isn't a combo's (9847, in-game test 125) ([roadmap-details](roadmap-details.md#operator-bias-round-43)).
- **Rule-based rotations** (phases 1 and 2 done; 2026-11-22 the search
  decides its own questions: the objective across starts, rule sets,
  setups, new cues): for the owner only gear to farm (the owner's team's
  +8.0%; Arcane in INT mode is decided: −1.5% rules against rules, not worth
  the Hot Work loadout) and in-game tests 106, 108 (dives); round 61: the
  lists re-searched under round 59's cue (Ink Melt +3.3%, Kay +0.9–1.2%,
  Perlica +2.6%, Estella kept), the owner's gear ascent on its new list
  (Typhoeus +2.45%), test 129's stakes (docs/teams/); next a cheaper
  variance for the guided search (most of a day's runs), a cheaper worth
  for timeline-moving stats.
- **Stagger breaks:** done 2026-11-27: every clock held 14 frames at a
  break (`break-hold`; owner's team −0.9%); the hold's start from the
  log's moments the default (`break-hold-place` `moments`, 4d60's
  INSIDE gone), a start held by the breaks it ran through a reading
  (`break-held-starts` `held`: fc63, 3aa6; one hold-out −6, not the
  default), the recovery stays 2 s; 2026-11-28 a break inside a combo's
  slow-down holds on top of it (`break-hold-combo` `added`), Akekuri's
  ultimate an ultimate (its file's specification 0), 458b 87.47 s her
  ultimate's event at its stop's end (applied after the placement merge); next the
  hold-outs' INSIDE, a press inside a hold.
- **Typhoeus's team:** done 2026-12-01: Typhoeus's mismatches ranked (open-problems; fc63's
  89–110 s and 9c6e are 80% of her mismatch error, neither her kit), Umbra's buffs from the player's casts only,
  her Hail of Arrows window 20 s, her volley arrows at frames 5 / 10; 2026-12-01 2ca3's long hover a whole-game
  pause (the fixtures' `pauses`: 2ca3 −8.5 → +3.3%; test 116 decided by the logs), 8bca's phantom combo after her ultimate's stop (+13.1 → +2.9%); done 2026-12-02 (round 33) her 5th arrow's
  hit-stop (the hover's end and its burst 8 frames later, the cast from its burst) and bb80's knife edge (Xaihi's
  hitless ultimate event read at its stop's end across Arcane's stop); done 2026-12-02 (round 34) a hit-stop as a
  kit action (`timeDilation`: her 5th arrow holds her clock, so her next press, and the enemy's); next the basic chain
  after a combo by value, 543f's Suffering's End maxup end; done 2026-12-02 (round 35) the data's other targeted
  dilations: a layer-1 one that isn't a control holds no clock (the physical statuses', Last Rite's combo's, the
  ultimates' resets; Mi Fu's speed-up); next d4fb's Breaches past their end; the least converged search (beam 96, or seeded with
  the found rotations); done 2026-12-08 (round 61) Liino's soundwave reach (kit
  assumption liino-soundwave-reach, the ticks' outcomes from the listing: her
  teammates' Medicant layers; team −0.6%); next the reach by position (no log
  input); Zhuang
  Fangyi's Xiranflow layers held by stops the game doesn't hold them by (4d60
  69 s); done 2026-11-27: her attack 4 placement, Liino's linger (disabled in
  the data) and her unlogged End Stance from the beats (team −0.15%); 4d60's
  away stretch 27.4–37.0 s a whole-game pause (`pause-holds` `paused`: her
  Sunderblades and Liino's stance to its last beat, 822 → 987 plain); done
  2026-11-28: her Signs at a Nature burst's application, her Sign conversion
  on her combo's first arrow (team +2.6% / +3.0%); done 2026-11-28: a
  combo's window opened inside its own slow-down taken at the press
  (openerAhead, the 12 INSIDE lines gone, no verdict moved); done
  2026-11-28: combos pressed together each on their caster's clock
  (`combo-overlap` `own`: fc63's conversion on her arrow, team −0.03%);
  done 2026-11-28: casts made before their cooldown, a combo placed twice
  (its landings within its cooldown stay its cast's: Arclight, Lifeng);
  next the seven short gaps of 0.6–1.9 s (3f78's and 4d60's Arcane; six
  first pressed inside another's stop); done 2026-12-01: Purrchena's second events (an entity's start) and her
  chance outcomes read from the log (`loggedChoices`), 99fb's level by `fit-build --levels`; next `chance`
  triggers from the log too; fc63's
  89–110 s stretch (2026-11-28: no stage factor; the Nature stacks after
  Arcane's 80.40 s Corrosion went to Typhoeus's Power Shots in the game, to
  a replay-only Arcane burst refreshing her WILL buff in the replay); done
  2026-12-03 (round 38) `window-reaction` `press` the default with the same-instant rule (development |damage
  error| 1.4 → 1.1%; c28e +4.9 → +1.1%); next fc63's 84.13 s same-ms order (her array before Typhoeus's power
  shot), 2495's Solidification, test 33; done
  2026-11-28: Liino's song beats by the controlled operator's reach
  (`follower-reach` `logged`: 0.84 ranged, 0.51 far as Typhoeus, 0.91 close
  play; `reachShare` the user's own); next a log of Liino beside a melee
  controlled operator; done 2026-12-02 (round 31) her own error ranked (8bca's stage bomb 11.4 of its 17.4
  points; the rest one-sided), her finale inside Cosmovoice, a beat flushed with her ultimate, a volley cut at
  the stance's end; next the lead's call on the opening and on unshown beats (two held-back diffs).
- **Gear:** `efsim gear-loop` under a player profile (round 71); next
  `rules --guided --player`, the owner's own profile file as they learn,
  dodging and a moving enemy (cues that cost a look, Initial Stroke);
  round 82: every rules run meets the enemy's typical attacks and charges
  (taken; Ember's and Purrchena's combos light), next whether a perfect
  dodge lights them too (test 53) and an attack's cost to a player who
  takes it: a heavy hit on the controlled operator (a failed dodge) is "at
  worst several seconds of being unable to perform skills" (the owner,
  2026-12-22). How long is the enemy's data (its attacks' control on a hit
  operator), how often the player profile's; the logs' gaps where nobody
  casts and the controlled chain breaks off are the check. A team with
  Typhoeus or a shield gains from it.
- **The owner's Si team** (rounds 80, 82, 86, 88; docs/teams/si-mimino-rossi-akekuri.md):
  round 126's lists, Mimino's weapon at full dupes: casual 66,742, precise 88,308; for
  Mimino's slot Gilberta is first (75,249 casual, +12.7%; +15.1% precise), then
  Pogranichnik (casual) and Perlica (precise).
  Si is the one to control (docs/teams/si-mimino-rossi-akekuri.md "Who to control").
  Then Laevatain in Mimino's slot (its row predates round 97). New gear for both teams since round 104
  (+5.2% casual, +3.3% precise with Gilberta; +5.5% and +10.2% with Mimino). Estella's team has a second
  list for fast reactions (+3.7%); Ink Melt's stays (+2.5% was the most, harder to play).
- **The search takes away as well as adds** (round 123; docs/design/rules.md "What a point is
  worth, and the ladder"): about as much DPS from lists some 27 points plainer, and at its end the
  list's plainer versions, what each step buys and which to play. Next: ask the owner about another
  team's versions; 0.4% a point is one "probably".
- **It still stops early** (round 118; docs/design/rules.md
  "It stops early"): a walk on from its result gave +4.7 to +10.9%; and judge
  a list at more than one reaction.
- **The gear loop's starts** (round 104; roadmap-details.md "Ultimates ready together"):
  lists that wait for the main damage dealer's ultimate (off by default: a loop more for each); the Kay
  team's to finish.
- **The Typhoeus teams** (docs/teams/): round 126's lists, precise Kay's
  93,459 and Perlica's 79,319, casual 74,504 and 63,206. Next
  their gear, last measured in November and December, and first Arcane in INT
  mode: beside Perlica +3.8% ± 0.2 for the casual player with the
  team's list, −6.3% ± 0.1 for the precise one, no list searched for it; beside Kay not tried.
- **The simulated player notices things, not rules** (round 93, rules.md
  "Noticing"): a reworded list is worth the same, a button costs a look.
- **The precise player looks at buttons too** (round 98, rules.md "The
  precise player's free presses"): `tight` is a plain uniform delay. Next
  the port to lean, whose own player still plays the old one.
- **Contribution:** `efsim rules --contribution` (round 75) credits
  buffs, debuffs, statuses and Stagger, and (round 76) the SP-funded
  damage by the team's skill SP, with the SP rate and the controlled
  operator's effect, and (round 107, on the lean core) an ultimate's by
  the energy a teammate's buff gave. One step only, a recorded burst its
  recorder's: settled.
- **Planning after phase 3:** cheaper macros, a setup value that doesn't
  overvalue held pieces, skeletons that aren't greedy; the owner's opener
  and loop with Arcane in WILL; Ink Melt next to the owner's team.
- **Misprediction statistics** ([analysis/2026-11-24-misprediction-stats.md](analysis/2026-11-24-misprediction-stats.md),
  2026-11-24; Zhuang Fangyi's Empyrean combo key fixed, 4.3% of the error; the candidates worked 2026-11-24: weapon
  buffs logged as their attached buff, the enemy's HP from a kill's total in lives, Ardelia's chain, Si's pre-log
  ultimate; the kit buff leads 2026-11-24: Zhuang Fangyi's Empyrean end logged as an ultimate event, fixed; Arcane's,
  Gilberta's, Typhoeus's leads are bursts, clocks and placements, not kit values; the placement leads 2026-11-24: an
  ultimate whose landing travels placed from its cast event at its stop's edge (Liino, Ardelia, Arclight), Chen's
  stew in 7e19, tick-read events out of the hold placement's stops; Swordmancer's cooldown is on the world's clock,
  assumption `trigger-cooldowns`; the cooldown-clock round 2026-11-24: each trigger's clock from the data
  (KitTrigger.cooldownClock: CD timers and cooldown buffs world, timed markers raw), an Arts Burst held by its own
  operator's ultimate stop (`burst-stops`), every finisher hit Staggered (`finisher-stagger`), KitHit.travels from
  LaunchProjectile in the placement's event rule; the remaining leads 2026-11-25: the Empyrean's end on its event's
  frame, ultimates pressed together placed in turn, the touch's element after a reaction as assumption
  `window-reaction`; holds and placement 2026-11-25: a freeze holds no Arts reaction status, `freeze-ramp`
  `statuses`, 489c 488 → 632 plain; a third placement pass and the in-turn chains tried and dropped; the damage factors
  2026-11-26: 04d4's Catcher at weapon level 3, the Crush's misses Rossi's stacks from an infliction the replay lacks
  (0c14: Si's away press), Ember's listed talent dropped by the check; three diffs held back for the lead; the enemy's
  clock 2026-11-26: across a combo's stop every clock runs late by a fifth to a half of its hold (db87's ticks, casts,
  bursts), not the curve (a flat ComboSkill curve measured worse), not Arcane's Imprisonment (test 37's Arcane part
  decided), no pause while the enemy is away, `stagger-holds` registered off; away and presses 2026-11-26: the replay's
  enemy away (`enemy-away` `absent`), a hitless press inferred from the listing (`hitless-presses` `inferred`), a
  life's end and a kill from the last life's damage, layered unjudged buffs at each count; the held-back diffs
  superseded; one per-edge delay ruled out for the combos; combo hold and replay 2026-11-26: a cast's unlogged tail
  ends it (`unlogged-tails` `cut`: 0c14's Rossi, plain 293 → 336), the operators' combo excess in the stop's first
  half (a uniform extra hold `combo-operator-hold` measured worse), the ComboSkill curve a reading (`combo-curve`),
  a9d7's edge a hidden hold; 0c14 and the operator curve 2026-11-26: the totals read a crit-unknown hit's crit from
  its value (`totals-crits` `read`: 0c14 −3.2 → −1.3%), a teammate's attack on its not-controlled path (Rossi's
  attack 4: 2fd9 +25 plain, 99fb +12); 9c6e's cut is the placement's two-enemy split (a rule for it broke 40d9); the operators'
  own combo curve measured worse in every shape; the tail cuts reviewed, none against the log; bursts and cooldowns
  2026-11-26: 4d60's Perlica and Will runs a whole-game pause inside a Stagger, `pause-holds` `away`, 696 → 806 plain;
  the replay's Stagger windows start where they began; d4fb 97.05 s a Lift that breaks the bar (built in round 124);
  Snowshine's ×0.9846 and test 33's reaction case undecidable by the logs; Alesh's Rare Fin 2026-11-26: chance paths
  from the listing, a cast from a hit's listed buff, `listed-casts`, 0c14 338 → 493 plain; low plain, low mismatch
  2026-11-26: the replay's read crits are the primary reading's, `check-crits`, a status's crit counts for triggers on
  crits, Rossi 51.9 → 73% plain; the fights outside ±5% 2026-11-26: a cast event logged as its button's other variant
  (db87's Link), tail cuts take detached hits (c83c, hold-out 8.4 → 7.4%), a carried Corrosion above its cap unclamped
  (7910 −6.1 → 0.0%); slots and paths by value 2026-11-26: a cast's slots by its landings' values (9c0b's Hunter
  Pursuit), Pogranichnik's combo path by its slashes' values and once (his bank's Fervent Morale on time), a Breach's
  Arts Intensity after its hit's before-damage triggers, a second enemy's landing by value (9c6e); the slug's purges
  read from the log 2026-11-26, `logged-purges`, 6339 plain 28 → 112; a stop's batched landings 2026-11-26: a logged
  ms's landings in its Stagger bars' order (c4f3's Estella, and with it the 13.07 s Breach's four stacks),
  Pogranichnik's Fervent Morale before the damage of the hit that makes it: development plain 74.3 → 76.2%, earlier
  73.0 → 77.7%): next e82d's Doubles Susceptibility ending after a second touch inside her seal (the only such log; a
  second one decides it), 7b54's partial purges, a hold bound from an end-boundary hit's value (c4f3's Wolven Blood),
  Pogranichnik's harasses' logged delays (0.6–1.3 s, d4fb 88.55 s), Estella's weapon ATK in c4f3's 7.05 s batch,
  7910's early rogue wave with no logged dive, other whole-game pauses outside a Stagger, 0c14's Stagger at its
  breaking hit; Arcane's mismatches 2026-11-26: a stage's round damage factor as the fixture's `stageFactors` (8915,
  c6d8; Arcane 697 → 233 mismatches): next 8915's Corrosion step and Hot Work end after two combos pressed together,
  fc63's Corrosion under `window-reaction`; away stretches 2026-11-27: a pause (4d60, both stretches: every clock held,
  the team's and the enemy's) or a phase (the other 29: every clock runs on), told by the clocks (`pause-holds`
  `paused`); 8915's early Corrosion step is at the log's grain, combos pressed together elsewhere run late as single
  ones; exposed totals 2026-11-27: a stage Electrification is Arts-only, a kill
  from a stage-scaled total (207f +5.5 → +1.6%), Rossi's combo 3 on its jumped path (3f78 plain 114 → 151): next d774's
  first Empyrean battle skill (3 strikes, no final, 103.28 s), 3f78's Corrosion ramp ×1.017, a9d7's Chen; log-only
  landings 2026-11-27: Typhoeus's burst Signs by source (`typhoeus-sign-cooldown`, 1d91), Zhuang Fangyi's 3 s
  Sunderblade floor (d774): next Arcane's INT lasers' start, the
  placement's log-only casts (f879 95.10, 5082 45.06, 3aa6 125.65 s: all fixed 2026-11-27); replay-only landings 2026-11-27: a logged
  kill's gap (`kill-gaps`), basic tails cut (`unlogged-tails` `cut-all`, 207f), a tail kept only by its own landings'
  buffs (d774 103.28 s fixed), Si's final placed by value, Typhoeus's bursts across misplaced stops (fc63): hold-out
  |damage error| 7.1 → 6.3%; next the slug's unlogged hits (shield?); status pairing 2026-11-27: one assignment by
  value and time (`status-pairing`, development one-sided 5.35 → 4.99%, matched unchanged), 9c6e marked
  `severalTargets` (its own row); next the pairs a buff's edge puts off in value, judged by the check's reading;
  placement cases 2026-11-27: an ability entity's landings due within the slots' span (f879's empowered battle skill),
  a press due in an away stretch made as its button's variant (3aa6), a used-up cast's second landing by the slots'
  multipliers (9a80's finals): next 5082's Yvonne held at a Stagger break (a break dilation?), Pogranichnik's harass
  entity's own slow-downs; the slugs and status pairs 2026-11-27: Hard 33's "slug" is eight slugs under one id
  (6339, 7b54 `severalTargets`, a reclassification), a kill purges in such a fight (`logged-purges` `log-kills`),
  status pairs fit by the check's reading, at the logged frame where only that fits (`status-pairing` `check`):
  several targets read per target 2026-11-27 (`several-targets` `targets`: each hit's target by its value, each
  target its own debuffs and kill; the row plain 54.1 → 68.5%, |damage error| 20.0 → 16.1%); the placement's twins
  on several targets 2026-11-27 (a batch's alike hits `targets` per landing: 7b54 +26.8 → −3.3%); Camille's
  Vesperwings moving to the next slug 2026-11-27 (engine `targetDeath`, the replay's deaths at logged moves, the move
  a battle-skill cast `vesperwings-move-cast` `battle`: the row |damage error| 8.3 → 6.3%); target deaths
  2026-11-27 (a death at every logged kill, `target-deaths` `kills`; Laevatain absorbs the dead target's Heat: 6339 −6.3
  → +0.1%, the row 6.3 → 4.6%; Arcane's listener all disabled); statuses per target 2026-11-27 (a second replay
  with each landing on its target, `target-statuses` `per-target`: the row plain 72.1 → 75.6%, |damage error| 7.6 →
  10.4% as offsets went; `zmdlogs statuses`): next a target's statuses from landings the log doesn't show (6339's
  29.26 s combo), Si's ink phantom; Camille's Vesperwings and Pogranichnik's harasses 2026-11-27: her debuff
  ends at its entity's check when the enemy leaves (`vesperwings-target-loss` `listed`, e989 plain 260 → 267, one
  hold-out 6.4 → 5.8%), his harasses on the world's clock with their own slow-down (frame 18; d4fb, de6a, c4f3, 7e19
  better), his Decisive Assault in round 121; the
  operators mostly mismatching 2026-11-27: build fits under the screen's 3% (04d4's Ember, Exemplar's skill 1 at 9;
  4e36's Alesh, 2 nodes) and a DEF percentage over the talent's points (Catcher): earlier pending plain 82.3 →
  84.4%; Liino 2026-11-27: her error is one-sided (beats, finale, volleys the log never shows: her own
  projectiles out of reach; her pre-fight presses; 0eef's combo tail), her Medicant 4 a teammate by value,
  overheals count (test 25 decided); two log-check diffs held back in docs/tried/: next the lead's call on the
  opening as away, Snowshine's 04d4 build (undecided); tail cuts 2026-11-27: the shown-hit guard's own-landing pass
  replaced by what it stood for (`landed`, `status`, cutTails' `needed`: c4f3, 9847 kept), the fight's end 0.5 s
  (0eef 2.3 → 1.3%, 6339's 21.60 s hit_2 cut): next several independent tails per replay (TAILKEPT `rounds`);
  interrupted casts 2026-11-27: a capped channel's end from the data (KitHit.latestFrame: Si's attack 4 to frame
  40), no tick joins a cast past it (abfd 412 → 414 plain, c3c7), its ticks in turn in the replay, keepPrevious past
  a hitless event cast (fc63, c779): next the multi-target logs' cut landings, the held-back casts-view line; the
  combo hold 2026-11-28: a constant per episode (overlapping combo stops), not a share; the layer-1 dilations and a
  cut-in holding teammates ruled out; `combo-operator-hold` `4f-episode` registered off (the replay's pinned landings):
  next which casts take it (Zhuang Fangyi's strikes on time in 3aa6), the reading for simulated fights; placement
  cases 2026-11-28: a twin by time on several targets (f574's Mi Fu cast one, its SP short 110 → 56), a cast's slots
  end with its path (de6a's Pogranichnik combo, plain 298 → 317); the Decisive Assault's own curve, the rush's
  slow-down and an earlier trigger ruled out, not built; placement paths 2026-11-28: a landing kept on its cast by
  value against a consumed-scaled multiplier's bounds (8f32's shatter, plain 395 → 409 with the next), a cast's slots
  cut to its first landing's path (8f32's Alesh), the second pass's stops with the ultimate merge (9c6e's array pair,
  4bfc 870 → 876), a hitless ultimate's unplaced stop from ultimateEventRead; 458b's 111 s layer ends fixed
  2026-11-28 (layered buffs on their own timers, stackingType 11, as clocks of the hidden holds): next the INSIDE
  flags that are a shut combo window, the world's per-episode excess (db87 22 s).
- **Engine accuracy** ([accuracy-plan.md](accuracy-plan.md); the owner,
  2026-10-26: above the search's scoring): B2 (SP stop; test 102 isn't
  testable by hand, the owner 2026-11-16) stays on its interim (2026-11-28:
  the regeneration and the start as engine assumptions `sp-regen`, `sp-start`;
  Purrchena's counter presses no longer cost SP; test 113 answered, a stage's
  own SP from its data, the Glaiver File's 700 start: development short 330 →
  39 SP; next the 9c6e and c3c7 shortfalls, indie_hard032's SP phases), B4 waits on
  test 71; tests 18, 19, 101, 104 done from the logs (2026-11-16: bosses
  freeze, Haste isn't attack speed, teammates' pause 6.5 s); tests 9, 17,
  22, 46 decided and 21, 43 partly from the logs (2026-11-18: buffs created
  in a stop are held; Twilight still 0.1–4.6 s longer than its model, 2026-11-22: as are her other buffs, a buff-clock question;
  the buff clock 2026-11-22: unlogged world holds, about a perfect dodge each, on one clock per fight;
  2026-11-23 the replay places them once from the log's clocks for every timer, `hidden-holds` `placed`:
  development plain 59.9 → 62.8%; they don't explain the SP shortfall; 2026-11-23 the enemy's statuses and
  Corrosion's ramp as clocks too, d774 and db87 fixed; Wolven Blood's unlogged crits from its listed layers
  2026-11-23, 489c 517 → 546; the ramp's over-holds 2026-11-23 (freezes run the ramp on; Arcane's combo resets the
  combo slow-down at its frame 9); crits from the hits' values, Combustion ticks with the tick before's side, landings
  batched at a stop's end 2026-11-23 (5082 −8.2 → +0.7%, a7a7 376 → 405); an ultimate cuts a finisher, late instance
  runs without a reapplication as clocks, the stop lists along a cast's path 2026-11-23 (458b 8.0 → 0.8%, 5082 +23,
  489c +10; Rossi's combo_3 dilations worth 2 frames, not built); next test 111, Rossi's bleed tick series across a
  reapplication (489c 52–60 s), a Corrosion end read from the hits as a bound (4d60 102.98 s), 6339's missing hit_2);
  Arcane's reset reaches a combo pressed inside her first 9 frames, Purrchena's combo paths end at her loop's cast
  2026-11-23 (7910 +15 plain, 9555 +9; 489c's bleed series isn't a reapplication: a hold-unit conflict under the
  ramp's cap, next); fight totals 2026-11-23 (the enemy away in Si's phases, the Endministrator's shatters and male
  kit, Hard 27's stage Electrification: development 8.7 → 8.1%, hold-out 10.2 → 9.1%, earlier 8.1 → 5.3%; round 2
  2026-11-23: `zmdlogs totals --all`, build offsets fitted in seven logs (a9d7's and d9e5's missing foods), kills from a
  capped last hit, an ultimate's slots by time, Typhoeus's 4th shot: development 8.1 → 7.3%, earlier 5.3 → 4.9%,
  hold-out 9.1%, one-sided; round 3 2026-11-23: the one-sided landings by kind (`zmdlogs totals --kinds`, measure's
  hold-out means by kind), Zhuang Fangyi's Sunderblade variants in turn, Si's burst paths one landing, Typhoeus's
  Barrage Array at its pace: hold-out 9.1 → 8.2%, development 7.3 → 7.2%, earlier 4.9 → 4.8%; round 4 2026-11-24:
  a Shatter at a later Vulnerable stack is its starter's, Snowshine's counter jump from its logged bash, Rossi's crits
  from her own hits only: earlier 4.8 → 4.3%, 2fd9 −15.6 → −3.6%, hold-out one-sided 10.5 → 9.8%; next the hold-outs'
  physical misses by status kind, Zhuang Fangyi's Empyrean free blades, Rossi's bleed end, slots by value); Arcane's misses grouped (2026-11-18: 908 → 866;
  Imprisonment's end and her INT lasers from the data and the log 2026-11-22); the replay follows the log's Stagger
  windows, and the engine adds a 2 s recovery (2026-11-18, test 110 from
  the logs; with tests 8, 10, 12, 107, 108's tap: the owner's queue holds
  only game-only tests now); Rossi's bleed and ultimate crits (2026-11-22:
  her bleed keeps only ATK, its ticks on the log's clock; her buffs' lengths
  are the buff clock's); Gilberta's Vulnerable count at her ultimate
  (2026-11-22: 489c / d572 fixed, Rossi's combo 3 landed twice; 4360 2026-11-23, an instance buff's run as a
  hold clock; left 9847, next her listed Susceptibility as a Vulnerable-count clock); Si's strokes from the log (2026-11-23: Initial Stroke at the first
  press, Final Stroke by the burst's origin; Yinglung's Edge 61 / 68, left the boss's phase pause, test 106); four
  smaller leads (2026-11-23: Hard 27's resistance 11 from a second player's log; Liino's combo placed from its stop's
  end; statuses created in a stop held; d774's ×1.39 and db87's ramp are the buff clock's hidden holds on enemy
  statuses); build offsets fitted, not hand-set (`zmdlogs
  fit-build`, fixture `buildOverrides`, 2026-11-18; next: weapon levels
  bounded by their skill levels, the old hand fits moved over); then the
  screened logs' leads
  ([open-problems.md](open-problems.md)), diagnosed in parallel; then B8,
  B6, B9, B10.
- **The tool's purpose:** rotations for the owner's favourites (Typhoeus,
  Arcane, Si, Gilberta, Liino, Estella, Laevatain, Rossi, Kay: game 1.7,
  added 2026-11-28; the owner tests Typhoeus, Arcane, Liino and Kay): a search score
  closer to the final damage, then searches and a report; ask the owner for
  their roster.
- **Game 1.7 and Kay** (2026-11-28): the data at 1.7 (what it changes:
  the journal's entry), Kay's kit with Sweet Deal and Raid Comet (batch 5),
  three 1.7 logs, examples/typhoeus-arcane-liino-kay (the owner's build,
  confirmed 2026-12-01: P0, Sweet Deal 9/9/4); data per game version and
  test 114 done 2026-12-01 (her snacks and talent 2's waffle give SP;
  `kay-pickups` `none` again the same day, the owner: a pickup is a rare
  detour, `all` the upper bound); a pickup as a choice with a cost designed,
  not built (in-game test 115: its length); done 2026-12-01 her combo's
  paths by distance (G3, `kay-combo-path`; the replay's by the landing) and
  the salvages judged when they run (development plain 82.4 → 83.1%, af7c's
  Liino ×1.026 gone); done 2026-12-02 (round 32) a tail with no enemy there
  cut before its first landing (543f's bash), af7c's bash placed by its
  Stagger, her touch salvages from the log, Sweet Deal's counts decided (the
  cap); done 2026-12-02 (round 34) a capped kill judged by its uncapped
  value (the hit's own: 54 of 63 kills plain at it), a kept cast's jumps,
  543f's Nature chain fitting under `window-reaction` `press` (test 33);
  next a rule search for her team, 2ca3's overlapping ultimates, Liino's
  weapon layers on her Combustion ticks.
- **Game 1.7.2 and Mimino** (2026-12-18, batch 6): the 2026-12-16 update
  kept as 1.7.2, her kit, Star of Tomorrow, three development logs (her
  bias −0.33%), examples/mimino-chen; next in-game tests 137–139, 4aa7's
  combo after MOVE 2, and Argent Flow's kit (10 of 20 screened 1.7.2
  exports had her).
- **The owner's team's logs** (2026-11-28): Estella 6 fights, Akekuri 5 (four
  imports; a stage variant's rank, Akekuri's combo SP on its landings); test
  112 answered (2026-12-21: her flares count at full SP); next the towers
  21–24 fights after a data pin.
- **Game versions** (2026-12-01): each log replays with its own game
  version's data (1.6 and 1.7 kept, simulations on 1.7; data/README.md
  "Game versions"); 2026-12-01 the 1.7 refresh: 25 logs (17 development,
  8 hold-outs; new bosses Tower 24, Ruan Yi, Hard 1); done 2026-12-01 the
  builds (1b17, 9d9b, aff7, an enemy's own ATK; Rossi's combo crit buff not held by her combo's own slow-down as it is created, `own-slowdown`,
  802e −10.0 → −0.1%; next the early windows' holds) and the stages (Tower 24's status rules from its born buff,
  `EnemyData.statusRules`: c703 −48.6 → −2.3%; Hard 11's, Ruan Yi's and Tower
  24's guard `stageFactors`; Tower 21's SP regeneration −30% measured worse,
  in docs/tried/); done 2026-12-01 (round 30) the stages from their BuffData
  (Tower 24's rule, its SP natural, its Stagger 12 s; Tower 21's natural skill
  SP × 0.7), Tangtang's early rogue wave after a dive that hit nothing (six
  logs: valuefirings.ts; c627 −4.5 → −0.7%, 94e2 mismatch 28 → 1) and
  Xaihi's crystal before the log (e30b); done 2026-12-02 (round 32) Hard
  11's ×0.1 phase from its boss's BuffData, ended at the Stagger break with
  the breaking hit inside (8bca +2.8 → +1.2%), Hard 33's shield-break 20 SP
  (its three logs' SP shortfalls gone); done 2026-12-02 (round 33) the
  phase's start stays the log's (its skill cast by an AI in neither source),
  test 119 decided by the slug's own buffs (the replay's SP rule confirmed);
  next the slug's burrow SkillData (re-breaks), 8bca's replay-only
  burst, in-game test 117; done 2026-12-02 (round 31, Arcane) test 33's
  "first opener" ruled out, `window-reaction` `press` registered (2495's
  52.07 s Corrosion; not the default: e30b), 2495's 48.83 s burst her
  array's held past Liino's stop; done 2026-12-02 (round 31) 94e2's Last
  Rite Mirage (control from its landing, −6.0 → +1.7%), Tangtang's
  ultimates at their presses (9c13, c703); done 2026-12-02 (round 32) a
  control ended early gives its held time back (`endControl`), Tangtang's
  stare holds no enemy timer (`tangtang-stare-freeze` `none`: 2495, 9c13,
  c703 better; test 37's Run B decides it); next what a freeze holds, re-read
  per log (Si's without it: development better, hold-out worse); done
  2026-12-02 (round 33, Arcane) test 118 decided by the logs: Solemn Phalanx's INT buffs come back at every skill
  (the export stops listing them; the damage has them), 00ae's ×0.86 run is item 4's ms order (Tide Surge); next
  in-game test 33, 00ae 64.84 s's order, more
  1.7 logs for Estella, Arcane INT, Yvonne, then retire 1.6;
  a new version at each patch (`efsim gamedata diff`). 2026-12-03 the
  second 1.7 refresh: 23 logs (15 development, 8 hold-outs), its ten build
  offsets fitted (round 36: Kay's nodes in four logs, two weapon levels,
  c28e's Arcane weapon skill 3); done (round 36, stage) Tower 25's stage
  buff (combo +0.5 DMG, 10 SP and a cooldown layer per combo: the six logs'
  COOLDOWN 100 → 9; 6271's Kay nodes 1); round 37 (stage): c28e's
  over-prediction is `window-reaction` (the `press` default with a
  same-instant rule held back for the lead: development plain 84.9 → 86.0%),
  its SP short by a placed second battle skill (fixed: own uncuttable frames),
  Tower 19's shield stacks wait for `buff_eny_0127*`; done round 38 (stages) the bigents' opening number shield
  (`EnemyData.openingShield`: 0 damage and 20 SP to the first logged hit) and recorded bursts valued as the totals
  count their records (8915 +6.5 → +1.1%); done round 39 (stages) Hard 18's windows from its enrage skill
  (`EnemyData.enrage`; a fixture's stageFactors entry names the skill with the log's cast and end; a simulation's
  enemy action `enrage`), Rhodagn's poise rules read (test 100: his phase-change move); next a simulation reading
  the bigents' opening shield, the late COOLDOWN pairs (open-problems "The 2026-12-03 log refresh" item 1).
- **Several targets** (2026-12-01, open-problems "Several targets: the one-sided landings ranked by cause"): kill twins
  and twin landings fixed (the row's |damage error| 14.3 → 9.0%), casts from their SP grants' buffs applied
  (castsFromSpBuffs: f574 −27.4 → −15.7%, the row 9.0 → 6.1%); Si's Artful Intent carried past its slug's death
  (6339 −4.5 → +0.2%, the row 6.1 → 5.0%) and the shielded slugs' casts a reading (shielded-targets, default `none`);
  done 2026-12-02 (round 34) a unit by its latest instance (9c6e per-hit 4.70 → 3.49%), each target's hits checked
  against its HP (scripts/probes/targets/target-hp.ts), 7b54's 47 s combo's Edge (a press after a carried death is no
  Initial Stroke: Si's `death_linkline`, applied after the merge; 7b54 −9.5%, an offset undone); done round 35 a
  buff's applying hit on the target that had it, shielded-targets `casts` and Camille's move no battle cast (7b54 plain
  160 → 187, −9.5 → +2.3%; the HP check in the greedy assignment dropped); done round 36 a basic cast's Final Strike
  logged again on the second enemy a twin (e2db, aff7: the row's cast tail 3.36 → 1.85%, offsets undone); done round
  37 delayed and series twins and every twin counted (`targets`; the row's log-only 7.9 → 1.9%, e2db −10.3 → −0.2%);
  done round 38 missed shots for a spent stack (9c6e 10.7 → 0.3%, the row's cast tail 1.91 → 0.29%) and a recorded
  burst on two slugs (6339, an offset undone), the per-hit whiff test (no whiff: no exemption); done round 39 a
  record on its Artful Intent's carriers (7b54 +8.6 → +4.9%), shots in a kill gap with a target left land (9c6e
  plain 311 → 356, an offset undone), an operator consuming an infliction first in a frame's hits (fc63 plain
  574 → 685); done round 41 f574's lone slot, kill twin and other targets' before-damage triggers (−7.8 → −3.0%), a
  consumption per target (9c6e's 94.32 s burst; e2db's third target an offset undone), forced-reaction-first measured
  and dropped; next an assignment that searches (e2db's third target at 32.60 s, 9c6e's 79.85 s pair, aff7's two
  Rams), the fractional arrows (9c6e 53.47 s, 543f 43.17 s), the slug shield's tags (data not fetched).
- **The hold-outs' one-sided kinds** (round 36, open-problems "The hold-outs' one-sided kinds"): killing statuses
  cast (hold-out kind 1.04 → 0.12%), 16 tail-cut rounds; next the hold-outs' other cast tail (1.36%), unseen in the
  development logs: a Da Pan or Antal log at the next refresh.
- **Replay-only and log-only trigger landings** (round 37, open-problems "Replay-only and log-only trigger
  landings"): a trigger's series paired in order ("no landing" development 0.37 → 0.31%, hold-out 0.81 → 0.76%);
  round 38: Si's combo starts are 8 frames late (her slashes batched in her slow-down), the fix held back
  (docs/tried/2026-12-03-si-batched-combo-starts.diff); round 39: no hold of Si's own (her teammates run as late
  after her combo as after any), db87 wants the operators' excess hold, which as a global reading (`6f`) costs more;
  round 41: every cast kind runs late after a combo (basic, battle, combo, trigger alike; controlled or not), so no
  rule per kind; next whether the excess is the landings' only; Si's recorded bursts follow the record rule (76 of
  88 within 0.2% in the log's own windows), 8056's Artful Intent 0.46 s short a hidden-hold bound to try; Kay's combo stops' twins, Arcane's lasers beside Si's and
  Ardelia's. Liino's beats behind Typhoeus: no clock (round 39), the reach. Round 41 (Tangtang): a detached
  series' remainder joins its running cast (6271 plain 604 → 761); the riot spouts after a logged dive are the
  same hold (round 121); next a8fc's Cryst bursts past his ultimate's stop.
- **Standing lists** (details): log check leads, kit values from the data,
  engine, food, process.
