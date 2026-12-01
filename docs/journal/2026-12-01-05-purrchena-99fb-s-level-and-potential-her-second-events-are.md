## 2026-12-01: Purrchena: 99fb's level and potential, her second events are her entities', chance outcomes from the log, delayed triggers' conditions

**Goal:** Purrchena (chr_0038_purrche), the worst operator row (3 fights, mismatch 29.7%, |damage error| 26.1%, own
one-sided 45.8%): 99fb's level 1, her second cast events, and when a delayed trigger's `if` is judged. Base main
52d6ea2, merged with main d2eedab (Kay's combo paths) before the final checks.

**Done:**
- **99fb's level and potential.** Her roster entry is unlike every other of the 41 cached development rosters
  (characterLevel 1, the only weaponLevel that isn't null, the only null weapon icon; scratch roster scan). `efsim
  zmdlogs fit-build --levels` (buildfit.ts: each level row of the data with its promotion, beside the node counts and
  weapon levels; buildChanges counts a level past its promotion's cap at the next one) finds a ridge: level 90 with
  one attribute node, level 92 with none, level 98 (past 1.6's cap) with weapon level 66 fit 28 of 32 (15 of 16
  clean, ×1.0000; as exported 0, ×2.4794). The record's weapon level 90 and the cap pick level 90, one node. The same
  entry's potential 4 is wrong too: her Ambassador's Special is ×1.2000 her P4 reading (P5's atk_scale_ult ×1.2) and
  the log lists its susceptibility at 0.024 (0.02 × 1.2): P5. The fixture's buildOverrides; `offsets --all` flags no
  other exported level (the rosters at 60–80 are real: no offset). measure --logs 99fb: plain 194 → 222, mismatch
  109 → 71, mean |per-hit error| 18.46 → 2.53%; P5 then the Ambassador mismatch → plain.
- **Her second events are her entities' starts.** Every Purrchena log: a combo's first giftbox landing 3 s or more
  after the press has a second combo event at its ms (99fb +3.84 s, 146d +3.23, +4.49, +9.30 s), one at +1.76 to
  +2.40 s none (9 of them); the Prezzies' first black hole at +3.01 to +3.72 s has a second ultimate event, at +0.43 to
  +2.88 s none; her Ambassador's projectile hit (no entity) never, even at +4.37 s. The data: SpawnAbilityEntity with
  inheritSourceSkillCastId (combo_skill_gene → giftbox; the Prezzie → the black hole) gives the entity the source
  skill's cast, which the log groups under a new event after about 3 s (as an ultimate's repeated events).
  packages/logs/src/entityevents.ts `entityEvent`: a cast event of S within S's cooldown at the first landing of a key a
  detached trigger of S lands; the cast assembly doesn't make it (no second 2.3 s ultimate stop, no second giftbox),
  the replay view says so (EVENT `entity`).
- **Chance outcomes from the log.** The round-26 drop of the same rule (docs/tried/2026-11-28-entity-events.diff) and
  this round's first measure (99fb 223 → 191) were seed 1's rolls re-dealt: her giftbox items and Prezzies roll on one
  stream, so a cast less re-deals every later roll (at seed 1 her 43.53 s ultimate then rolled no Ambassador, whose
  susceptibility and set DMG the log lists on teammates). A seed patch: the rule at seeds 1 / 7 / 13 gave 99fb
  191 / 225 / 193 against 222 / 224 / 223. So TimelineScenario.loggedChoices (engine actions.ts: a `choose` at a
  place, run in a frame window, takes the log's option where its weight is positive, the roll drawn all the same) and
  packages/logs/src/choices.ts: per cast trigger firing (the operator's presses, entity events and repeated events
  left out), the option whose own logged events show, else any whose do, else the hitless one (the Yummy Dessert); a
  stack-gaining choose (ult_rolls) by how many landings of the hits that stack gates show (her Ambassadors), and a
  choose gated on that stack only where the count lets it run. 04d4's twelve items never repeat consecutively, as the
  kit's combo_last says.
- **Measured** (measure --at 1c2eca3, variants): the entity rule alone 99fb 223 → 191 (worse), 04d4 mixed; the chance
  outcomes alone 04d4 599 → 642 plain (damage −1.4 → +0.1%), 99fb 223 → 227; both: 04d4 599 → 644 (damage −1.4 →
  −0.3%), 99fb 223 → 228 (mismatch 70 → 71, damage +1.3 → +0.1%); development, verified, hold-outs unchanged (no
  Purrchena). Both kept.
- **Delayed triggers' conditions.** The engine judges a trigger's `if` at its event and an action's `if` when it runs;
  the game puts a condition in the action that checks it. Purrchena's delayed combo listeners, loop casts and giftboxes
  follow frame 0's IfElse (CheckBuffStackNum aura_block, then JumpToAction 210 / 270): event time, right; the logs
  agree (a battle skill 0.62–0.97 s into a plain combo, 04d4 430.13 and 479.86 s, 146d 159.65 s, and the giftbox still
  lands). Xaihi's crystal_heal: the crystal's listener creates the heal buff at the Final Strike, its tick acts
  unconditionally: event time, right. A DelayTriggerAction's payload (ExecuteDelayTriggerBuffActions, at its buff's
  tick) and a timeline action's own IfElse decide when they run: the actions' `if` (Kay's salvages, fixed in her kit by
  her combo-paths round). The compiler already walks the payload at its tick (skillCompile.ts walkBuff): no compiler
  change, so Kay's kit needs nothing more. The rule in schemas/kit.schema.json (`if`) and docs/design/data.md ("A
  delayed trigger's conditions"); tests/kit-delayed-conditions.test.ts lists every delayed trigger with a
  state-reading trigger-level `if` and where the game decides it.
- After the merges (main d2eedab, then da33536): OFFSETS_EXPLAINED's stale af7c Liino entry dropped; the several-targets
  round's held-back docs/tried/2026-12-01-casts-from-sp-buffs.diff (castassembly.ts castsFromSpBuffs) applied, measured
  on this branch (measure --at 90f1376 --variant-patch): the several-targets row plain 69.6 → 74.0%, mismatch 15.1 →
  12.6%, |damage error| 9.0 → 6.1% (f574 plain 33 → 72, −27.4 → −15.7%), nothing else moved.
- Checks: `npm run smoke` pass; team-ab --base 52d6ea2: every team's own fight the same (loggedChoices is the
  replay's only).

**Decisions:** the level override takes level 90 with one node, not the equally fitting level 92 with none, by the
record's explicit weapon level 90 and 1.6's cap; one constant, written in its `why`. The chance outcomes are a log fact
like loggedCrits, not a registered reading (the readings' registry was another agent's file this round). The engine's
roll is still drawn when the log decides, so every other roll stays where it was.

**Dead ends:** taking the measure's first verdict on the entity rule (twice now); P5 alone changes no stat.

**Open:** `chance` triggers still roll on seed 1; a landing from a roll isn't marked in the views (friction
docs/friction/2026-12-01-purrchena.md); 99fb's level/node ridge; Xaihi's amp attribution (docs/open-problems.md
"Purrchena: what her round left").
