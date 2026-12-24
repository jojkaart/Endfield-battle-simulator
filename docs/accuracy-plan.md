# Accuracy plan (2026-10-26)

The owner: "I'd put engine accuracy higher than the search feature
scoring. So, let's do a comprehensive analysis of what is currently not
being simulated accurately and put together a plan for tackling those."

Three read-only audits on 2026-10-26 (HEAD 55ee542): the battle logs (all
29 single-target fixtures through `zmdlogs check`'s path, each fight's
totals error split into unlanded logged hits, unmatched replay landings
and the error on matched hits), the kits against the game data (the 209
`dataOverride` marks, the compiler's notes, kit interims, the batch docs'
open gaps), and the engine's mechanics (interims in the code and docs,
SkillData / BuffData action types the engine ignores, in-game tests).
Their raw tables are not committed; what's below is what they found,
checked where noted.

## What the logs say, in one paragraph

Today's totals errors (−12% to −61% per fight) are mostly **the log
tooling's**, not the engine's: in 5 of the 6 verified fixtures the logged
hits the replay never lands and the replay's own unmatched landings make
most of the error, and the matched hits alone are −2.6% to −19% (0eef
about 0 once unknown crits are read as expected). So the first job is to
make the measuring stick trustworthy; then the engine's own errors, led
by Stagger (wrong windows in 22 of 29 fights), can be measured and fixed.

## Fits need a mechanism (the owner, 2026-11-15)

A log check that finds a hit fits "if buff X is added / removed / ends
later" (the 500 ms boundary toggles; the buff timing report, `efsim
zmdlogs timing`, design.md, tries every buff in the battle at any
distance, as a diagnostic outside the scored verdicts) gives a hint, not
a fix. A hint becomes a change to
a kit or the engine only with a plausible mechanism for the buff to be
applied or removed there: a trigger, cast, reaction, time stop or rule in
the game data (or one the owner confirms in game) that would create or
end it at that moment. Patterns over runs of hits count; single fits
don't. A hint without a mechanism goes to open-problems.md, not into a
kit.

## Phase A: make the log check measure the engine (tooling, from logs alone)

| # | problem | evidence | fix |
|---|---|---|---|
| A1 | Casts closer than `CAST_SLACK_MS` (1 s, packages/logs/src/logcasts.ts:17) merge into one: Typhoeus's hover shots (0.6 s apart, one event name) and Zhuang Fangyi's empowered battle skill lose every second cast | unlanded 34% of 92b4, 51% of dbae, 22% of bdf2, 20% of d9e5, 21–29% of 3aa6 / 4bfc / c6d8 / d774 | place repeated casts by their landings' count per cast (shot index), not a time gap |
| A2 | Si's second battle-skill press (Final Stroke, logged under the same ID) isn't replayed, so Artful Intent's burst (Fixed DMG) never lands where the log has it | 19 hits in 12 fixtures; 0eef −16%, e82d −12%, b6aa a 971k hit | map a second press during Artful Intent to Final Stroke; add `casts` to the 8 Si fixtures without them |
| A3 | A hit whose crit the log doesn't give counts as a non-crit (packages/logs/src/enginecheck.ts:193), in the totals too | e82d −31%, 0c14 −24%, 99fb −16%, 0eef −11% | expected crit for unknown, or the crit the ratio implies |
| A4 | The replay deals damage past the kill (`fightTotals` has no HP cap) | b7b3 +25% after Rhodagn's 2.29M HP | stop at the log's last hit (the kill), both sides; time to kill on its own (2026-10-30) |
| A5 | The Endministrator logged under `chr_0002_endminm_*` events | d4fb 286 hits unplaced (18%); the replay's own ultimates +11–18% in d4fb, 7e19, 0c14 | map the event prefix like the operator ID |
| A6 | Casts without damage (Xaihi's ultimate) aren't inferred, so their Amp is missing | e82d all 20 Si combo / ultimate hits ×2.04 (−47%); 90 hits ×1.73 in abfd / b6aa / 9555; 26 Typhoeus hits in dbae | infer a hitless cast from its buff's lane (as `castsFromBuffLanes` does for others) |
| A7 | d9e5 predates the 1.6 tables | its leads changed shape after the 1.6 data | exclude it from leads |

**Progress.** A1 done (2026-10-26). It was four things, not a time gap
alone: a cast whose landings of a key are all known and all logged takes
no more (logcasts.ts `exactSlots`); hits with a stack requirement are
alternatives at one frame like `if` and `branch` (Typhoeus's power and
plain shots were two slots); `distinctCasts` merged casts of one skill
placed from the same key; and basic-attack steps sharing a key are
chosen as the step after the latest cast (the windows; Rossi's chain) or,
in the replay, the step the engine's state allows (`chainStepFor`;
Typhoeus's hover attacks gated by her ABATK attempts). Typhoeus's
arrowrain key is restored (A7 retires the mark). Totals errors: 92b4
−34.8 → −3.1%, bdf2 −28.0 → −9.3%, dbae −43.9 → −20.6%, 4e5e −12.5 →
−6.5%, d572 −44.1 → −34.0% (plain 367 → 551), 99fb −62.3 → −50.0%, 2fd9
−52.3 → −42.3%, 0c14 −24.0 → −17.4%, abfd −46.4 → −42.0%. Some plain
matches drop where more landed hits make the replay's Stagger come even
earlier (3aa6's staggered-hit error +183% → +456%; bdf2 Si 19 → 12):
B1's bug showing through. Left in Typhoeus: a hover shot the replay
lands 0.7 s late, and her hover ending early in 92b4 (kit state, B8).

A3 and A4 done (2026-10-26): a hit whose crit the log doesn't give counts
at expected crits in the totals (the readings still try both): 4e5e −6.5
→ −0.7%, d572 −34.0 → −25.5%, abfd −42.3 → −34.7%, 0c14 −17.4 → −9.3%,
99fb −50.0 → −42.5%; e82d barely moves (its gap is A6's Amp). A fight
that ends in a kill (the log's total is the enemy's HP) stops the
replay's damage at that HP, so the totals' "last hit" is the time to
kill: b7b3 +23.1% damage → 0, the replay kills 10.5% sooner; 7e19 +48.1%
→ 0, 6.6% sooner (the engine's damage too high there).

A2 done (2026-10-26). Si's second battle-skill press, logged as her
battle skill, is Initial Stroke, and Final Stroke's press isn't logged at
all; the burst after Artful Intent's end is. So: a logged cast of a skill
whose damage the log shows elsewhere is kept as a slot cast, made as the
skill of its kind the slot holds then (Initial Stroke) only when it leads
to a cast inferred from the log (castsFromBuffEnds: a logged hit of a
trigger on a buff's end, the kit ending that buff on a skill's cast,
the replay's buff lasting past the logged end by itself: Final Stroke).
Liino's logged press during her stance in 0eef leads to nothing the log
shows and stays skipped (as End Stance it would drop the stance's ATK
the log keeps). A Fixed DMG landing of a logged hit the log capped at
the enemy's remaining HP is capped in the totals too. 0eef −26.0 →
−11.8%, bdf2 −9.1 → +0.5%, b6aa −30.3 → −20.5%, c3c7 −12.4 → −5.1%, e82d
−59.6 → −51.8%, 40d9 → 0 (a kill). Not done: `casts` for the 8 Si
fixtures without them (a re-import with `--detail`).

A5 reclassified (2026-10-26): the male Endministrator (`chr_0002_endminm`,
d4fb) isn't the female's events under another name. All 13 of his skill
files differ from hers in timing and actions (his attack 1 ends at frame
120, hers at 179; his power attack differs in 2,473 lines), so mapping
the events would place his hits on her timeline. He needs a kit variant
(her kit's structure, his SkillData) and the importer needs to tell the
genders apart (it reads the virtual ID as her): a kit item now (B8).

A6 done (2026-10-26), but not as planned: e82d's missing Amp was Si's
own (her ultimate's, 0.432 Cryo / Heat), not a hitless cast's. Arcane's
ultimate at 5455 ms inside Si's from 5096 ms: the engine held Si's
delayed Amp (her cast's frame 62) through Arcane's stop while her
logged slashes (frame 63 on) land on time, unheld. Shifting cast starts
by other operators' stops instead (the placement) made b7b3 and dbae
worse (plain 38 → 13, 23 → 4): wrong. The engine's rule now: an
ultimate's time stop doesn't hold an operator whose own ultimate's time
stop covers those frames (Si's stop's ignoreTargets name the "dazhao"
group; an interim from one log, in-game test 18). e82d −51.8 → −32.7%,
c3c7 −5.1 → +0.1%, 9555 plain 110 → 124; 458b plain 300 → 294.
Examples with overlapping ultimates move: camille-gilberta +13.0%,
si-laevatain-liino-gilberta +5.2%, gilberta-gravity-field +4.2%,
antal-focus +2.2%. Xaihi's own ultimate Amp (a hitless cast whose Amp
shares the affix names with Si's) is still not inferred: e82d's 0.607
Cryo / Nature entries.

A7 done: d9e5 is marked excluded in fixtures/pending/README.md.

Done when the verified fixtures' totals are within a few percent once
matched-hit errors are taken out, so the matched hits' error is the
engine's.

## Phase B: engine fixes the data or the logs can settle

Ranked by breadth (every fight first), then the owner's favourites.

| # | mechanic | now | what the data / logs say | impact |
|---|---|---|---|---|
| B0 | **Teammates' own basic attacks** (done 2026-10-28: the replay since B1, `simulate` and the search below) | only the controlled operator basic-attacks (timing.ts:297) | the owner: they do, slower than the controlled operator, and some skills stop it for their own operator only (Liino's Vocalist Stance and ultimate stop Liino's basic attacks, not the others'; the stance deals its damage through the skill instead; the owner, 2026-10-26). To settle from the logs: each operator's pace when not controlled (the gaps between its basic chains in fights where another is controlled), which chain steps it uses, whether its Final Strikes count; from the data: the main-character-only flags (`onlyEnableForMainChar` on 48 basic-attack files, `onlyExecuteWhenSourceIsMainChar` on 125) say which effects an uncontrolled attack doesn't get, and what blocks an operator's own (Liino's stance and ultimate: find the tag or action) | every team: ~2% per teammate plus what their hits trigger |
| B1 | **Stagger** (done 2026-10-26, below) | the bar only falls (packages/engine/src/timeline/resources.ts:211–240); the 50% node is only an event | logs: the engine's first Stagger comes at 0.25–0.96× the game's time (4e5e 23 s vs 67 s; bdf2 Staggered where the game never was); windows ~10 s vs the log's 7–19 s; 1,447 hits Staggered only in the engine (×0.77), 1,329 only in the log. Data: RecoverPoiseAction (`buff_common_recoverpoise`, `enemy_patrolregen`), ModifyResilienceDecreaseFactor; the node's buff (`buff_common_mini_poise_break`, 2.5 s, an interrupt and 0.5 s slow) | every fight: ×1.3 for ~10 s per window; per-fight totals −10% to +30% |
| B2 | **SP recovery after spending** | 8/s, paused 1.5 s after spending (rules.ts:14, from older Endaxis notes) | the game's native skill settings (Endaxis's extraction, revision 1.5.3) have `atbRecoverInterval: 0.5`, which Endaxis's simulator reads as the pause; Zero Sanity: 7.69/s, no pause | every SP-bound team: rossi-gilberta +7.8% with 0.5 s; whether 0.5 is the pause or a tick interval needs a check (a log with SP, or an in-game test). **2026-11-12: 0.5 s** (666bj's in-game test; the logs rule out 1.5 s: the replay couldn't afford the logged casts), and regen runs through others' time stops (the logs); test 102 pins the pause |
| B3 | **Corrosion** (carry-over done 2026-10-28, below) | ramp in whole seconds from application, paused only by a full stop; no carry-over on reapplication (reactions.ts:79–87) | data: the wrapper copies the existing Corrosion's `def_decrease` (carry-over); the settings' initial shred by level (−3.6 / −4.8 / −6 / −7.2) and 15 s; logs need ~4.5 points at 6.5 s where the model gives ≥ 11.9 | Arcane, Gilberta, Typhoeus, Ardelia: likely 5–10% too high while Corrosion is up |
| B4 | **Solidification duration** | 5.75–8.75 s (status.ts:82) | the native settings: 6 / 7 / 8 / 9 s (settles in-game test 71) | Estella teams, +0.25 s each |
| B5 | **Combustion duration** (checked 2026-10-28: 10 s stays, below) | 10 s / 10 ticks (status.ts:79) | `buff_common_burning_status` has 11 s (lifeType 1); count ticks in Heat logs | Laevatain and Heat teams |
| B6 | **Hits that ignore others' time stops** | pending hits shift with every time stop (clock.ts:40) | SetIgnoreGlobalTimeScaleAction on Si's battle-skill entities and Arcane's and Pogranichnik's ultimates | Si + Laevatain (Laevatain's ultimate stops time) |
| B7 | **A reaction's own damage hit** (Corrosion's done 2026-10-28, below) | not modelled (reactions.ts:105–111) | `buff_common_{fire,pulse,cryst}_triggered` carry a DamageAction (PrimaryAttrCalculation, atkScale 50); the logs' unexplained ×1.42 on one-element reaction keys (batch 1 L2) | about a third of Arcane's logged damage in 0eef |
| B8 | **Kit fixes the logs show** | — | Typhoeus's `hovering_atk` (P1 ATK) ends at her combo in the engine but lasts in the log (91 hits, ×1.10); her arrowrain `events` mark hides dbae's verified hit; Liino's ATK buff windows offset (389 hits ×1.087 the other way 207); Rossi's ultimate ×2.8–3.3 (Wolven Blood layers); Last Rite's perfusion on only in the engine on 76 hits (×0.77) | per operator, up to −43% (Rossi) |
| B9 | **Crit-triggered effects under expected crits** | never fire (`simulate`'s default); the search switches to rolled crits | an expected-value model (each trigger at its crit rate), or `simulate` defaulting to rolled crits with many runs | Rossi about −30%, crit-trigger weapons |
| B10 | **Hit-stop** | not modelled (281 files, 33 operators) | log chain timings: Camille and Si match the engine, Arcane ~4% slower, Rossi 15–20% slower; the curves exist (Endaxis's catalogue, read only) | timing; settle per operator from the logs' chain timings before modelling |
| B11 | Smaller | `NOT_MODELLED` text still lists Link and finisher as ×1 (damage.ts:83; both are modelled); a skill's SP arrives at its first hit; hitless skills' SP; perfect-dodge SP 7 vs 7.5 (test 52) | — | small |

B1 done (2026-10-26), with B0's half in the replay. From all 29 logs'
`poiseDamage` (now each fixture hit's `poise`, `efsim zmdlogs refresh`):
- **Stagger per hit is right.** The engine's bar follows the log's hit
  for hit wherever the replay has the right controlled operator (4e5e
  to 28.8 s and from 42 s on). The reactions' poise in the log is the
  triggering hit's, credited twice (the bar drops once). Lift and Knock
  Down do deal their own 10 × (1 + AI/200) (this bullet's first reading;
  taken back 2026-11-11, shown by the bar in round 124).
- **The bar doesn't recover on its own.** No rise between hits in 29
  fights, even over gaps of 10–38 s (in-game test 99 answered). It
  refills at a Stagger's end, and in jumps straight to full that are the
  enemy's own: a second life (3aa6, c3c7, d774 at HP 0 → 100%), and
  Rhodagn at 29.5 / 33.2 / 37–45 s in three of five fights, not at a
  fixed HP (two fights passed 70% without it). The engine gains an enemy
  action `recover` (refillPoise), and the replay takes these jumps from
  the log (loggedRecoveries). What sets off Rhodagn's is test 100.
- **Stagger lasts PoiseRecTime** (attribute 21 × 31) **plus the time
  stops**: the logged windows (real time) are the enemy's 9–11 s plus
  the ultimates' and combos' stops inside them, plus 0.3–2.3 s (median
  ~1.1 s) nothing explains yet (hit-stop, B10?). Short windows are the
  fight's end, or a recovery cutting them. (2026-11-18, test 110 from the
  logs, with the replay following the listing: a median 2.3 s over 30
  bracketed windows; the engine adds 2 s, `stagger-recovery`.)
- **Teammates' Final Strikes deal no Stagger** (onlyEnableForMainChar):
  one operator per fight has Stagger on its basic hits. The replay made
  every basic attacker controlled, so teammates' attacks (B0) Staggered
  and took the controlled path. Now the controlled operator comes from
  the log (controlledFromLog: basic hits with Stagger; the swap at the
  start of the next one's run of basic casts), and the others' basic
  casts replay as their own (`replayCast` `teammate`).
- Along the way: the refresh added the logged casts to 23 fixtures (A's
  "casts missing" leftover), and a logged cast placed inside its
  operator's own cantCastSkill channel no longer cuts the running cast
  (Xaihi's ultimate Amp: A6's leftover).

Measured (totals error, plain matches) from before the refresh:
abfd −34.6 → −6.5% (31 → 270), e82d −32.7 → −9.1% (3 → 18), 458b
−15.2 → −1.7% (294 → 442), 99fb −42.5 → −26.4%, a7a7 −33.4 → −19.4%
(0 → 137), 9555 −20.9 → −15.5% (124 → 179), c6d8 −19.5 → −9.1%, b6aa
−20.5 → −5.6%, 012a −13.6 → −2.3%, dbae −20.6 → +5.7%; plain d572
551 → 637, 4bfc 121 → 198, 4e5e 189 → 228, 40d9 23 → 51, bdf2 79 → 104.
Some totals moved away from 0 as the replay stopped Staggering where the
game didn't (that had offset other deficits): 4e5e −0.7 → −5.2%, bdf2
+0.5 → −2.7%, 40d9 0 → −1.9%, c3c7 +0.1 → +7.9%, 4e36 +17.2 → +21.5%.
dbae moved to pending: Xaihi's hits need Arcane's
Nature burst at 10341 ms, which the reaction replay doesn't make (B8).
Left: 4e5e's bar 24 lower than the engine's from 53.2 s (unattributed
Stagger at Estella's projectile and a Cryo-on-Heat reaction), which
costs Rossi's killing blow its Stagger.

B1 follow-up, the Stagger windows (2026-11-17). The replay's Stagger
ended 0.4–12 s (median 3.5 s) before the log's in 34 windows and broke
the bar again at the next logged Stagger hit; the damage sides with the
log (597 hits it lists as Staggered and the replay didn't: ×1.30, 214
the other way: ×0.77). The replay now follows the log's listing
(`loggedStaggerSteps`, engine `holdStagger`) as it follows the bar.
Development plain 47.3 → 48.5%, mean |damage error| 15.8 → 14.9%;
hold-out plain 62.1 → 63.6%, 13.5 → 13.1%; earlier pending plain
45.1 → 45.9%; 16 development logs better, 1 worse (f978 −3.5 → −3.7%).
Why the game's windows are longer isn't known (open-problems, "The
replay's Stagger windows"; in-game test 110); the engine's own Stagger
is unchanged, so the simulated teams don't move.

B0 done (2026-10-28). Measured in 28 logs (the replay's teammate casts,
from the controlled operator the log's Stagger names): a teammate runs
its chain at the chain's windows (step intervals 0.82× the steps'
exclusive time), its runs end in a pause (235; median 3.5 s, quartiles
2.1–6.8 s) or at its own battle skill or combo (246); it spends a median
39% of its free time attacking (64 operator-fights; the controlled
operator 60–80%). The engine (`teammates.ts`, scenario `teammateAttacks`,
default on in scenario files, off in the engine API for tests and the
log replay): each operator that isn't controlled runs its chain whenever
its own action is over (exclusive time and own hits), the next step at
its window, a 3.5 s pause after a full chain; its own casts cut it at
once; a swap (or a skill that takes control) hands the attacks over;
same-frame attacks go by operator ID (team order doesn't matter).
Liino's stance holds hers (her battle skill's action), not the others'.
Their Final Strikes deal no Stagger and they get no controlled-only SP
(both from the data). Examples: akekuri-laevatain +66.1%,
endministrator-crystals +43.5%, fluorite-gilberta +37.5%, antal-focus
+37.4%, pogranichnik-chen +37.3%, ember-guard +34.2%, wulfgard-fluorite
+29.9%, gilberta-gravity-field +26.2%, alesh-estella +25.9%, xaihi-si
+24.4%, perlica-estella +19.9%, camille-gilberta +13.4%, lastrite-si
+10.5%, si-laevatain +8.5%, si-laevatain-liino-gilberta +7.6%,
typhoeus-gilberta +5.5%; solo examples and liino-laevatain unchanged;
rossi-gilberta's one seed −18.7% (its rolled crits share one stream; the
mean of 50 seeds +2.3%). Largest where the controlled operator is a
support and a damage dealer is a teammate: the support's idle waits now
hold the teammate's chains. In-game test 101 checks the pace. The search
takes ~1.5× as long (si-laevatain, beam 24: 20 → 30 s) and finds +4.4%
there.

B3, B5, B7 (2026-10-28):
- **B3 Corrosion.** The logs don't show it too strong. Against the
  simulation of the logged casts, hits under Corrosion are 1.00–1.10× the
  engine's where the same operator's hits outside are 1.00 (Arcane in
  bdf2 1.000 under and outside; Typhoeus 1.065–1.096 under: hers, not the
  shred's). What the data shows and the engine lacked: a Corrosion
  applied while one is on starts from the running one's shred (the
  wrapper's GetTargetBuffBBAdvanced of `def_decrease`; the new one keeps
  the stronger of that and its own start, ramps to its own cap, clamped
  from its first tick): `corrosionShred` `carried`. a7a7 −19.4 → −8.8%,
  plain 137 → 315; nothing else moves.
- **B5 Combustion.** `buff_common_burning_status` says 11 s, but the
  logs count 10 ticks per Combustion run to its end (0c14, d572), as
  the engine does now, and 11 s (with the last tick before the end) makes
  the replay's ticks worse: 458b 60 → 53, 012a 13 → 11 (logged 58, 13).
  A Heat reaction inside the extra second meets the running Combustion,
  which the game must handle otherwise. Kept at 10 s.
- **B7 Corrosion's own hit.** The log's one-element key
  `buff_common_natural_triggered` (all 10 logged) is Corrosion's initial
  hit: the Nature wrappers create it (with the damage) before the status
  buff. So it doesn't see its own Corrosion's shred. With that, 0eef,
  bdf2, d572 and a7a7's first match plainly (were ×0.91–0.94, or not
  checked), b6aa's at level 3 (the replay's 2), 4e5e's assumed; 04d4's
  Purrchena one and an a7a7 one (×1.003, with a Corrosion running) don't.
  Examples: camille-gilberta −0.22%, si-laevatain-liino-gilberta −0.03%.
  The other elements' reactions name their damage key by both elements
  and need nothing.

B8, Typhoeus's hover (2026-10-28). Her ×1.07–1.10 under Corrosion was
her P1 hover ATK (`hovering_atk`), not Corrosion: the replay's hover
ended early. Two replay faults: (1) a logged cast after which the
previous one's logged hits go on (`keepPrevious`) kept everything the
running cast had to come, including the follow-up casts on its timeline
(the loop shot 2 starts lands her at its frame 27 unless shot 3 cuts it):
now it keeps all but those (`castSkill` "uncast"); (2) both her combos
share their log keys, so the placement cast the grounded one, which ends
the hover: the replay now casts a slot's variant its kit says is
`available` then (`skillAvailable`). bdf2 −2.9 → +0.5%, plain 105 →
123 (Typhoeus 27 → 45), 92b4 −3.1 → 0% (plain 5 → 25), 7e19 plain 50 →
64, 0eef −12.0 → −10.1%; 0c14 −5.5 → −7.6%. d9e5's total −28.9 → −1.9%,
but its hits still mismatch (Typhoeus +7.7%, the others −12 to −16%):
still excluded (A7). Examples don't move (replay only).

B8, Zhuang Fangyi's ultimate (2026-10-28). Her battle-skill presses during
her ultimate are logged as `normal_skill`; the slot then holds
`normal_skill_ult`, and the placement had merged two of five presses'
hits into the casts before them (1.05 M of her ult battle skill unlanded
in 3aa6). A slot press is now made as the variant its kit says is
available when the log shows that variant's own keys within 3 s after it
(`ReplayedCast.shows`; a logged consequence, as A2's rule asks: Liino's
End Stance has none). 3aa6 −40.7 → −23.8%, 4bfc −37.4 → −31.4%, c6d8
−9.1 → +7.9% (Zhuang −20.3 → −1.2%; Perlica +144% and Arcane +116% there
were hidden by it: their hits are 0.33–0.40× the engine, her ultimate's
0.100× exactly: from 15.8 s to its Stagger at 75.6 s every operator's
hits there are ×0.1, then ×1 again: a 90% damage reduction phase of
eny_0090_wgabyss that ends when its 980-point bar breaks; neither the log
nor its attributes show it (its AI, as Rhodagn's refill); a scenario
could model it as an enemy action, once the owner confirms the mechanic). Zhuang's own values in her ultimate still mismatch
(normal_skill_ult ×1.02–1.55, buff_sword_triggerd 887 k unlanded in 3aa6,
attack1_ult_2 not in her kit).

B8, Arcane's Nature burst in dbae (2026-10-28). It needed Typhoeus's
Power Shot burst on the enemy's clock. Her arrow's hit consumes the Nature
stack and creates `buff_common_natural_natural_triggered_typhoea`, which
deals the burst 0.35 s later (its `triggerInterval`), held by time stops
(her own ultimate's too). The logs show 0.26–0.46 s, and 1–2.5 s across
an ultimate or combo. The kit had the burst at the arrow's frame. Beyond
1 s the placement made each such burst a shot cast of its own, and the
next arrow joined that cast. In dbae the extra cast consumed the stack
Arcane's battle skill left at 8258 ms, so her touch at 8501 ms didn't
burst and her weapon's `will_atk` never came. Now a kit hit's
`enemyDelay` lands its effects at its frame and its damage that many
frames later on the enemy's clock (`PendingHit.deferred`; the replay pins
the damage at its logged frame, `damageFrame`). The placement joins a
delayed landing to the latest shot of any step that lacks one, within its
frame plus 1 s of the enemy's time (`joinDelayed`). Two replay faults
came with it:
- A delayed landing no longer counts as its cast going on (`lastHit`,
  `keepPrevious`). Shot 4's burst kept its hover end past the hovering
  combo that cuts it (92b4).
- A logged hit's cast is its own before a same-skill cast within 1 s
  (`ofCast`). The next shot's landings had been left unpinned.

dbae verifies again (fixtures/): Typhoeus plain 1 → 18, Xaihi 0 → 6,
Arcane −62.5 → −33%, the total +5.7 → +9.9% (the old total hid the
missing burst behind an extra shot; one off-field shot the log lacks
remains, from her chain at 22 frames). bdf2 +0.5 → +0.1% (plain 123 →
129), 92b4 plain 25 → 29, 0eef −10.1 → −10.0%, d9e5 −1.9 → −0.1%. 012a
−2.3 → +1.5% (Camille's two combos at 33.5 / 34.2 s now pinned move a
Stagger that's already wrong: the replay breaks the bar at 35.9 s, the
log at 53.4 s, a B1 lead). The bursts credited to Arcane 1–1.5 s after
her touch are its own, after the 1 s burst delay plus time stops: the
replay lands them within 30 ms in 0eef and bdf2 (in-game test 33's first
half). Her touch's element is the enemy's current one in 0eef: the
trigger's element (`element: "event"`) took Si's Cryo after the combo cast
at the same frame and gave 0eef −23.8%; test 33 keeps the second half.
Examples: one Typhoeus example −0.004%.

B8, Liino's ATK (2026-10-29). The logs list her team ATK without a break
through runs of her battle-skill presses every 3–4 s. Only the first
press of a stance launches the six projectiles. Under the later ones her
stance and its volleys go on, so they're neither new stances nor End
Stance: they match its 3 s soundwave heal, and the replay skips them
as before. Two faults:
- **A stance cast on no one.** In d774 the enemy is gone from 30.6 to
  54.6 s (no hit by anyone). Liino's battle skill at 49863 ms hit
  nothing, so the replay took the press for an unshown variant and never
  cast it: her stance's ATK was missing on the team for 61 s (Arcane's
  109 hits all fit the log). A press whose first landing would come
  where the log has no hit within 1 s (`unseen`) is now cast when the kit
  says the slot holds that skill. Casting every available press instead
  made 458b, c3c7 and dbae worse: Arcane's press at 2706 ms in dbae comes
  while Typhoeus's hits land, and Si's and Xaihi's presses have no
  landings (open: Zhuang Fangyi's, Arcane's combo and Si's runs of
  presses in 4bfc, 3aa6, 0c14).
- **The linger.** When the stance's per-member buff ends, it creates
  `buff_chr_0035_liino_atkup_finishtime` for `finish_duration` (5 s on
  the battle skill, a SkillData default; 0 on the ultimate) with the same
  ATK and stacking key (kit buff `vocalist_linger`). c6d8's log ends the
  ATK 1.7 s after an End Stance press at 26807 ms (in-game test 28 (e)).

d774 −22.1 → −19.2% (plain 33 → 147), c6d8 +7.9 → +9.9% (plain 0 → 29,
Liino's mismatches 90 → 67; its boss's ×0.1 phase is still unmodelled),
e82d −9.1 → −8.6%. Examples don't move (none ends a stance early).

B8, Typhoeus's off-field shots (2026-10-29). Off-field her shots chain
by themselves (kit: a shot casts the next 22 frames in); the log's next
shot comes 2 frames later and is placed as a cast of its own, so the
replay made both (dbae: one shot and its burst more, ~14% of the
total). A follow-up cast a trigger would make within 10 frames before a
logged cast of the same operator with its key is now left to the logged
cast (`withoutFollowUps`). dbae +9.9 → −4.2% (no unlogged shot left),
0eef plain 31 → 36. The 2-frame lag itself may be hit-stop (B10).

B1 follow-up, 012a's early Stagger (2026-10-29). Hit for hit against the
log's bar, the replay matched until 34.7 s, then dealt two things the log
doesn't:
- **Arcane's Cluster Strike lasers dealt 20 Stagger each.** The kit read
  a literal 20 as their poise, but `ultimate_skill_laser` has one damage
  unit (damageAttributeType 0, no poise calculation), and none of the 68
  lasers in seven logs moves the bar. Removed.
- **Camille's one combo was placed as three.** An attack 3 placed
  between its hits counted as a newer cast that ended it. A landing that
  comes at its next slot's own frame (within 150 ms, from the key's first
  landing) now stays in its cast (`ON_TIME_MS`).

The replay's Stagger now starts near the log's: 012a 49.0 s (log 53.4,
was 35.9), b6aa 46.8 (45.7), d774 139.7 (138.7). Plain: 012a 138 → 226,
3aa6 192 → 206, 9555 179 → 194. Totals moved down where the false Stagger
(×1.3) had covered deficits: b6aa −5.6 → −15.3% (Arcane's 65
mismatches there are older), d774 −19.2 → −25%, 9555 −15.5 → −17.4%,
3aa6 −23.8 → −25.5% (whose Stagger at 145.6 s the replay still lacks),
012a +1.5 → −2.9%.

b6aa's Corrosion (2026-10-29). Arcane's 65 mismatches there, and every
operator's hits under Corrosion in b6aa, imply exactly ×1.25 the engine's
shred: level 3's start, ramp and cap are ×1.25 level 2's. The reaction
replay had level 3; the buff replay lacked a Cryo stack: Last Rite's
Mirage at 6141 ms (on her Final Strike, needing her battle skill's
perfusion), whose battle skill the log never shows. Cast inside her own
basic attack it runs beside it (`KitSkill.beside`, no timeline, no hits).
New `castsFromTriggerHits`: a trigger's logged hit that needs a buff only
one skill's cast gives, with no cast of it within the buff's duration
before, gets that cast 3 frames before the event that fired the trigger;
only for skills that can run beside (elsewhere it added a second Tangtang
ultimate in b7b3 and an Arcane combo in a7a7, from a buff's reading
ending before a later trigger hit). b6aa −15.3 → −8.4% (plain 62 → 216),
9555 −17.4 → +5.7% (Last Rite −26 → +3%, Arcane −10 → −3%, Si −9 →
+10%: a lead).

Then that lead: two wearers of Eternal Xiranite (usp02) gave the team two
+0.16 instances in the replay, one in the log. The game buff is
stackingType 2 with a literal one layer; across all logs no such buff is
listed twice on one hit (those listed several times take their layers
from a `max_stack` key). The loader now makes such a buff on others one
stack group (self buffs keep their refresh as before: grouping one broke
Zhuang Fangyi's ultimate state). 9555 +5.7 → +2.3% (plain 199 → 214).
Left there: Xaihi's ultimate Amp in b6aa shows 0.57 s after its logged
cast (1.9–2.5 s in four other logs).

B8, Zhuang Fangyi's strikes (2026-10-29). Her kit's values were right:
the replay's strikes rise by her talent's Amp per strike exactly as the
log's do. The placement put them in the wrong landings. Her strikes are
variants by Sunderblade count (strike_N / final_N, as `if` stack ranges),
and the small variants' finals sit between the large ones' strikes
(final_1 at frame 32, between 27 and 33), so a cast's second strike took
final_1's slot, the cast filled up, and its seven strikes went to three
casts. The slots now follow the variant with the most landings, the
others' hits being alternatives at its frames (`variantOrder`). And since
a variant cast may make fewer landings than its slots, a logged press of
a skill of the cast's kind since its first landing starts a new cast (a
bound by the slots' frames instead broke her plain battle skill, whose
strikes come 2.6 s apart in d774, and Last Rite's combo in b6aa). Plain:
3aa6 206 → 311 (−25.5 → −10.6%), 4bfc 209 → 406 (−31.4 → −12.9%), d774
148 → 224 (−25 → +17.9%: Liino's +124% there was hidden; her 100 hits
mismatch), c6d8 29 → 39 (its boss's ×0.1 phase). Left: her Sunderblade
count runs above the game's (d774 at 104 s: 8 strikes, the log 3).

Then Liino's +124% in d774: the replay cast four ultimates, the log has
two. Her ultimate's keys don't keep the kit's spacing (beats, projectiles
and side projectiles placed up to 2 s apart), and casts of one skill
from different keys merged only within 1 s, so one ultimate became three,
each with its bomb and beats. An ultimate isn't cast again within its own
action: such casts now merge within its duration (`mergeMs`). Liino
d774 +124 → +29%, 4bfc +21.7 → −5.7% (her ultimate +17.6 → −1.7%); 4bfc's
total −12.9 → −14.8% (the extra bomb's Stagger had moved its window
early: staggered hits −5 → −24%).

And a trigger's landing on a skill's cast (an anchored trigger: Liino's
song beats on her ultimate) now moves the cast earlier when it puts it
earlier than the skill's own keys do (the beat at frame 77 at 8258 ms in
dbae: the ultimate at 5691 ms, not its projectiles' 6080). 4e5e −4.9 →
−2.8% (Rossi −8 → −5%), d774 +17.3 → +11.8%, a7a7 −8.6 → −8.3%. Two
checks that turned out not to be engine errors: 0eef's Si −27% is one
logged crit (her combo final, 380 k, against its expected value), and
Liino's +59% there is her combo's second hit, which ZMDLogs logs only
under Corrosion. dbae's Arcane −33% stays: the log has Cosmovoice's Amp
on Typhoeus from 5.9 s, before the beat that dates her ultimate, so either
the ultimate came earlier or that Amp is another (Xaihi's is Will-based
too).

a7a7's Si −28%: her killing Inksoul burst at 56469 ms (464 k, 662 k
uncapped) didn't land. The replay infers the Final Stroke that ends her
Artful Intent from it (castsFromBuffEnds), but her attack 2, logged 0.3 s
later, cut the inferred cast before its delayed end ran. The operator's
next cast before the logged end now keeps what the inferred cast has to
come. a7a7 −8.3 → −2.2%.

Open, for in-game test 103: Liino's battle-skill presses every 3–4 s in
her stance. In a7a7 her battle skill's keys never appear, so each press is
cast as a battle skill (60 projectiles the log hasn't: Liino +61%).
Skipping the presses the kit says the slot doesn't hold made her +1% but
the team worse (a7a7 plain 322 → 261: two Corrosions change level or
time, Arcane, Si and Wulfgard mismatch more), so they do something in
game: an End Stance / restart toggle, or a cast teammates' effects count.
Reverted until the test says which.

A4 revisited, a kill's span (2026-10-30, the owner: "If the logs stop
counting damage at a kill, then the total damage accumulation should stop
there too for both the engine and the log"). Capping the replay at the
enemy's HP stopped its sum at its own kill (b7b3: 17.0 s, the log's at
18.0 s), so the log's last second counted on one side only: Arcane's
−43% was that, not her kit. Both totals now end at the log's kill, the
replay's past the HP if it gets there sooner; when it reaches the HP is
its own row, "time to kill" (b7b3 −10.5%, 7e19 0). That uncovered what
the cap hid: b7b3 +25.2%, 7e19 +15.4%, 92b4 +1.6%. In b7b3 most of it
was the placement: Arcane's plunging attack at 15374 ms is the dive that
fires Tangtang's OLDEN STARE dive, whose riot spouts (from 15928 ms)
share her battle skill's key, and with no anchor for a trigger fired by
a hit they were placed as a battle skill the log doesn't have (its five
shots, and the spouts twice). A trigger on decorated landings now takes
the logged hits that can fire it as its firings' starts (`firedAt`).
b7b3 +25.2 → +15.5%; no other log moves. Then Last Rite's third
ultimate slash (305 k at 16.1 s; her +42%), which the log hasn't though
Rhodagn lives 2.4 s on (three slashes in b6aa, c3c7 and 9555; the data
puts no condition on it). The log can't have it: its hits sum to his HP
(2,292,921 against 2,292,909) with the killing blow capped at the HP
left, so the slash didn't damage him (out of reach, or dropped). A
fixture's hand-written `absent` now names such landings with why, and the
totals leave them out (the report says how many, and flags an entry the
replay has no landing for): b7b3 +15.5 → +1.8% (Last Rite +2.8%, time to
kill 17.6 vs 18.0 s). Left in b7b3: Arcane's Cryo bursts at other times
than the log's (+13.7%).

Bosses and freezes (2026-10-31). Those bursts: two from Arcane's
ultimate and touch at 7150 ms, logged at 10910 ms, which the ultimates'
time stops alone put at 10917 ms (`zmdlogs reactions`). The replay also
froze Rhodagn's clock for Tangtang's OLDEN STARE from 10.2 s and held them
to 17.6 s. The data skips that freeze on control-immune enemies, and no
table says which those are. Bursts on the world clock instead (the burst
buffs' `useTimeDilationDt` is false) fit as well, but every common buff
has that flag false, Si's Artful Intent too, which bdf2 shows stretched by
her freeze; so it says nothing. As control-immune, per enemy: Rhodagn
(b7b3), Chiliarch (c3c7 +7.9 → +4.7%) and agdisk / bigents improve,
klbear (an Alpha) goes both ways (a7a7 plain 322 → 337, b6aa 216 → 197).
So a Boss (rank 2) is control-immune unless the scenario says otherwise:
b7b3 +1.8 → +1.4% (Arcane +13.7 → −0.3%, plain 38 → 40), c3c7 +7.9 →
+4.7%, 0c14 −7.8 → −8.5% (unverified, no plain match; its Si −3 →
−1.5%), abfd −6.3 → −6.4%. In-game test 104 asks.

dbae's Arcane −33% (2026-10-31): her hits from 8258 ms were ×1.50 the
engine's, missing Cosmovoice's Amp (0.41) and ATK the log lists. Two
causes. The kit put Cosmovoice on her ultimate's first projectile pair
(frame 76), and the log check pins that landing to its logged time
(8613 ms); the data starts it at frame 77 (the music aura), so a cast
trigger there does now (the logs list it on her first beat and on every
projectile, which travel). And Xaihi's ultimate stop from 7606 ms, inside
Liino's own, held her from her stop's end and shifted her frame-77 action
due right then by 1.2 s (to 9500 ms); the hold now starts after it. With
the ultimate a cast trigger's buff, `castsFromBuffLanes` read Vocalist
Stance's listings (the same game buff, by a hit) as hitless ultimates
(bdf2 and 0eef stopped verifying); a game buff a hit applies isn't
inferred from. dbae −4.3 → −2.2% (Arcane −33 → −19.3%, plain 40 → 43),
a7a7 −2.2 → −0.7% (mismatches 87 → 75), d9e5 −13.1 → −11.6%. Left in
dbae: Arcane's burst at 10341 ms ×1.66 (placed nowhere). The log's
ultimate cast at 2947 ms is not the cast: the beats fit 5691 ms (its time
stop's end is logged at 8258 ms).

Then dbae's Arcane burst at 10341 ms (×1.66, 2026-10-31): 1 s after her
touch at 8501 ms, which lands inside Xaihi's ultimate stop. A time stop
shifted what was scheduled when it began, but a burst made during it ran
on unheld (9.9 s, before Xaihi's Amp and Typhoeus's debuff the log has
on it). Walking the enemy's clock through every slow-down fixed dbae but
held 0eef's Cryo burst inside Arcane's own combo, which the log has 1 s
after the touch (0eef plain 36 → 28); ultimate stops alone left dbae's
at 10.1 s. A burst now runs on its operator's clock: others' stops and
slow-downs hold it, running ones too, its own operator's and freezes
don't. dbae Arcane −19.3 → +0.1% (plain 43 → 52), e82d plain 18 → 20,
0eef unchanged, the rest ±1.

b6aa's Last Rite (2026-10-31): her combo at 32034 ms ×1.346 lacked
Xaihi's ultimate Amp (0.415; (1.2 + 0.415) / 1.2 exactly), the lead "her
Amp 0.57 s after its logged cast". Her cast event (31027 ms) is her time
stop's end: no hit by anyone for 1.8 s before it, Arcane's attack 2 at
31027 ms itself (what waited lands as the stop ends), her Amp (frame 58)
on hits from 31592 ms. A hitless ultimate's logged cast now starts its
stop's length earlier when nobody hits in that span, no other known stop
covers half of it, and another operator's hit lands at the event. Without
the last condition e82d's Xaihi moved too (plain 20 → 2: her Amp then on
Arcane's ultimate at 7022 ms, which the log has without), and d774's
Zhuang Fangyi (her own sword hit at the event). Plain: b6aa 217 → 236
(−8.4 → −7.1%), c3c7 96 → 113 (+4.6 → +10%: its Xaihi +165% and Ardelia
+75% kits drive its total), 4bfc 390 → 400, 458b 442 → 445; abfd −6.4 →
−5.5%. Left in b6aa: Last Rite's weapon battle-skill buff from 38.8 s
(no logged Mirage then), and her 814k ultimate slash whose crit the log
doesn't give (×1.55 the expected value).

Build offsets (2026-11-01). All 100 of Liino's hits in d774 mismatched,
every one ×0.937. Her stats checked out (the log's gear lines are the
engine's, her Cosmovoice Amp 0.5045 = 0.0004 × the engine's Will 1261),
the duplicate accessory is real (two identical Slabs in the raw log). It
was her weapon's level: the export has none, the importer assumes 90
(skill level 9 needs only the last breakthrough, at 80), and level 80's
ATK is ×0.93696. A scan of every operator for one factor on most of its
hits found more: 458b's Akekuri (weapon 80, ×0.9394), 458b's Si (×0.9648:
two attribute nodes of four), 04d4's Purrchena (weapon 84). The log check
now reports such offsets with the build inputs that give them
(`buildOffsets`: weapon level, attribute nodes), and those four fixtures
carry the inputs, each with a note. Plain: 458b 445 → 895 (mismatches
560 → 27, the rest Combustion ticks), d774 233 → 278 (Liino +28.5 →
+20.4%), 04d4 0 → 160. Then pairs (2026-11-03): 4bfc's Arclight ×0.8815 is the
weapon at 80 and no attribute node together (×0.8813, the only pair);
4bfc plain 400 → 558, mismatches 286 → 115. Unexplained offsets left:
04d4's Snowshine ×0.96, 99fb's Mi Fu ×1.11 and Ember ×1.04 (also 2fd9),
92b4's Liino ×1.031 (6 hits).

Duplicate accessories (2026-11-03). Three of the unexplained offsets are
builds the export lists with one accessory twice (two slots, identical
lines): 9555's Si (her hits split ×0.94 / ×1.05), 04d4's Snowshine
(×0.96), 92b4's Liino. Counted once, Si's and Snowshine's hits turn
uniform but stay off (×0.991, ×0.987): between the two builds, as if the
second slot held another item with fewer of those lines. d774's Liino
wears one too, and there it is real: her Cosmovoice Amp (0.0004 × Will)
needs the duplicate's Will exactly. Open: the export can't say which.
Also open: Ember (chr_0009_azrila) is low in every log, uniformly per
build: ×1.044 in 99fb and 2fd9 (one build), ×1.023 in 04d4 (another
weapon, no set in common): her kit or stats, not a build input. And the
Si boss (eny_0134_jsspsi, bar 400 as the log has it) Staggers 5 s late
in 3aa6 (150.9 against 145.6 s): a small Stagger shortfall over 145 s
(B1).

458b's Combustion ticks (2026-11-01; 25 of its 27 mismatches). Two
ticks of one burn (82333 / 85696 ms, no Heat reaction between) are ×1.3
apart, the Stagger alone, though the second also lists new ATK buffs on
Wulfgard: the ATK snapshot holds (in-game test 77 answered). The replay's
ticks miss for two other reasons: its Stagger windows (B1: hits under
Stagger 139 vs 187), and the burn's value stepping up ×1.28 at 86690 ms
after Laevatain's combo, as if a Heat infliction on a burning enemy took
the snapshot anew with Wulfgard's ATK then (+37% ATK% fits ×1.28 at
32% ATK%; the later ×0.92 doesn't fit as simply). Open.

bdf2's Si −11.1% is one hit: her combo finisher at 13143 ms, ×1.456 the
engine's (count 2 + P5 = 3), the ten slashes before it under the same
buffs and Corrosion exact. The log needs a count of about 6; none fits
(stacks go to 4). The check calls it Corrosion within range, which hides
it. Open.
 7e19's +15.4% is
the Endministrator's Crush and ultimate landings unmatched to the log's
(+46%).

## Choosing logs (agreed with the owner, 2026-11-08)

More logs come from ZMDLogs, chosen so their builds need no guessing:
the export never gives a weapon's level, attribute nodes, talents or
promotion. 50 loadouts may be screened (authorized 2026-11-08).

- **Required:** every operator level 90 (so promotion 4); parser v59 or
  later (the 1.6 tables); one main target; a kit for every operator.
- **Not filtered:** weapon skill levels (sub-max ones are wanted as test
  cases), gear artifice (Arcane's INT / WILL builds keep a weapon skill
  or gear lines low on purpose), two copies of one kit (common and often
  best; d774 shows the game counts both).
- **The weapon's level:** its breakthrough stage bounds its skill
  levels (WeaponBreakThroughTemplateTable: skill 1 or 2 at 9 needs stage
  4, level 80–90; skill 1 at 6 allows level 40–90). Prefer builds whose
  skills pin the stage; sub-max cases from logs best with another skill
  at 9 (Liino [9, 5, 4]). Fixtures note the allowed range; the offset
  search stays within it (`zmdlogs fit-build` reads the table since
  round 34, @efsim/data weaponLevelBounds, and prints the levels tried). Weapon potential (duplicates) only raises the
  unique third skill (+1 per level, WeaponTalentTemplateTable); whether
  the export's skill level includes it (`weaponRefine`,
  `potentialLevel`) is decoded from the loadouts first.
- **Preferred:** at least 3 logs per favourite (Typhoeus, Arcane, Si,
  Gilberta, Liino, Estella, Laevatain, Rossi, Kay), Arcane 2 each in INT and
  WILL; some bosses no log covers yet, none with a phase known to be
  unmodelled; 30–150 s; at most two logs per account.
- **Screening:** in stages, cheapest first (the lists give boss, date
  and duration; then the 64 KB export's loadout; then the full detail),
  3 s or more between requests. IDs, accounts and screening notes stay
  in the session's scratch folder, never in the repository. The rules
  as checks: `efsim zmdlogs screen <battle id…> [--fetch]` (round 22).
- **The sequence** (round 27, after the 1.7 refresh did most of it by
  hand; every step reads and fills the git-ignored raw cache, one user
  agent, `NODE_USE_ENV_PROXY=1` behind a proxy). Every step prints and
  takes a battle's bare 12-character hex id (round 34): the bash guard
  refuses any command naming the raw cache's file prefix, so an id is
  pasted as printed, never with that prefix:
  1. `efsim zmdlogs candidates --fetch --version <v> [--with <op>…]
     --budget <n> --since <the round's start>`: every operator's profile
     list (3.5 s apart, once), joined by battle; a version, 30–150 s, not
     already a log, at most two per account (its development logs
     counted, where the lists name the uploader), ranked by need (the
     `--with` operators, then the operators with the fewest development
     logs), cut at the loadouts the budget leaves. A battle whose lists
     show an operator without a kit is dropped before it costs an export
     (the kitless operators' lists are fetched for that). A new
     operator's refresh (batch 6, the batch-6-mimino report point 3: the
     site had no list for Mimino two days after her release, and 10 of
     20 exports went to Argent Flow, kitless, in the same update): a
     `--with` operator without a list (HTTP 404) is not required seen,
     only room for her (fewer than four seen), and with `--with` kit
     fights rank first (fightcategory.ts from the list's boss key; the
     rows show the category), so her first logs measure the kit rather
     than a stage's factors.
  2. `efsim zmdlogs screen --export <id…> --fetch --version <v>`: levels,
     kits (the virtual Endministrator as the importer reads it), builds,
     weapons; each export read is a screened loadout (the budget counts
     the cached ones since `--since`).
  3. `efsim zmdlogs screen <id…> --fetch` on the usable ones: the
     detail's checks (one enemy id, the stage, the enemy's facts, clear,
     the account's development logs, and "stage rules": a stage param
     no reader takes is a stage round's work first, before any hit is
     read; round 34, after Tower 25's combo +50%).
  4. `efsim zmdlogs import <id>` per usable log: from the cached detail
     and export (nothing fetched again), into fixtures/pending/
     (fixtures/multi-target/ for several enemy ids), then the new log's
     build-offset screen: a candidate the round doesn't fit goes on the
     fixture's `openOffsets` with why (no code edit; the log suites fail
     on one nothing accounts for). `efsim gamedata stages --census` lists
     every development log's stage with its params NOT READ by any
     reader; `zmdlogs fit-build` bounds a weapon's level by its skill
     levels (WeaponBreakThroughTemplateTable, round 34); a fit or a
     several-targets mark is written with `node scripts/fixture-fields.ts
     <spec.json> --only buildOverrides,openOffsets,severalTargets`.
  5. `node scripts/holdout-split.ts draw --seed <the round's date, YYYY-MM-DD or YYYYMMDD>
     <new fixtures…>` before any check is read: a third (rounded) drawn as
     Python's `random.sample` over the sorted ids, moved to
     fixtures/holdout/, the rest registered as development; it prints two
     counts. Commit with `git add fixtures/holdout fixtures/pending`, no
     `git status` over fixtures/holdout.
  6. The development logs' first checks (`node scripts/first-checks.ts
     <id…> [--from scratch/measure/<time>]`: the open-problems table's
     rows), then `npm run snapshots:update`: a new development log also
     runs the tests that pin a list over every development log
     (snapshots.ts testsOverEveryLog: a `devFixtures({…})` without `ids:`
     counts, round 34), so their lists are updated before premerge.
- **After import:** a third of the new logs are a hold-out, only ever
  measured (before any change and after each round), never debugged:
  their errors are the honest accuracy. Hold-out fixtures live in
  fixtures/holdout/ (with the split, holdout.json), apart from the
  development logs, so no glob or listing over fixtures/pending touches
  one; `efsim zmdlogs list` (or `logFixtureFiles`) is the safe way to
  find development logs. `holdout-split.ts draw` registers the new
  development logs; one added later goes on the split's development list
  with `node scripts/holdout-split.ts add-development <fixture>` (it
  shows nothing else of the file; round 6), else it counts as "earlier
  pending" on the scoreboard. Every new log's first check is
  recorded before any fix. An operator with a build offset sends us to
  another log first; a log is corrected only when no cleaner one exists,
  with the evidence in its notes.

Done 2026-11-08 / 09: 80 loadouts screened in two rounds, 29 imported:
17 single-target (fixtures/pending), 9 multi-target (the export doesn't
show it: Towers 3 and 12, Hard 10 and 32 have more than one enemy), 2
refused (Tower 1's stage buff, a zone the importer doesn't know), 1 more
multi-target on retry. Hold-out: 6 of the 17 (then fixtures/pending/
holdout.json, since 2026-11-16 fixtures/holdout/; drawn by a fixed seed before any check was read). What the
loadouts showed: `weaponRefine` is the weapon's potential + 1, and the
unique skill's logged level already includes it (refinement 6: 9);
`potentialLevel` on weapon skills is the operator's potential copied.
Estella has only 2 logs (no more candidates in her profile). Single-
target stages so far: Towers 15, 16, 19; Hard 2, 15, 27, 33; the Rhodagn
rush and dungeon 2's rushes 3 and 4.

Round three (2026-11-13, the owner: logs with Ardelia's ultimate): her
ZMDLogs profile, 56 exports and 18 details screened (3.5 s apart), 23
ultimates counted for test 96 (open-problems, Wooly Party); 6 imported
that pass the rules above (fixtures/pending), 2 drawn as hold-outs
(random.seed(20261113)) before any check was read. First checks of the 4
development ones (total damage error): +20.9, −8.9, +45.4, +21.8%, the
engine high in three (Ardelia's 11 sheep hits a part of it). New
baseline with them: development plain 36.1%, mismatch 19.3%, mean
|damage error| 22.1%; hold-out 44.1%, 6.2%, 17.7%.

Round four (2026-11-14, the owner's team: Estella, Si, Akekuri, Arcane):
Estella's and Akekuri's ZMDLogs profiles, 13 game-1.6 exports and 5
details (authorized by the owner). Imported: 4 single-target with
Estella (fixtures/pending; 1 hold-out by random.seed(20261114)) and 1
multi-target with Akekuri (5d1a). ad7f has three of the four (Arcane,
Alesh, Si, Estella). Not imported: Akekuri's 5 logs with Si at level 80
(rule: level 90), one with her at level 1, Hard 33 (slug problem), one
with an operator without a kit. First checks (development): ad7f +0.2%
(Arcane +1.6%, Si +0.8%, Estella −8.3%, Alesh +19.4%); c4f3 −8.0%
(Estella −12.4%); a9d7 −15.4% (Estella −24.3%, Chen −17.2%, Alesh
−18.2%: no plain matches for three operators). New baseline: development
plain 34.0%, mismatch 23.7%, mean |damage error| 19.3%; hold-out 44.4%,
6.0%, 15.1%.

Round five (2026-11-15, Ink Melt, EndfieldHub's top team: Laevatain, Si,
Wulfgard, Ardelia; authorized download batch): the four operators'
profiles (1,158 listed battles), 36 exports screened 3.6 s apart (the
battles with two or three of the four in the lists), 14 imported.
**No battle with all four was found** (none of the 36 has more than
three; the profile lists only 20 per boss and operator, so the overlap
is undercounted). Not imported: 10 with an operator below level 90
(Wulfgard 80 in six), 4 multi-target stages imported to
fixtures/multi-target/ (Tower 11 and 18, two dungeon 2 rushes; not
counted), the rest unchosen. 10 single-target imported
(fixtures/pending): Wulfgard in 6 (with Laevatain and Si 3, Laevatain
and Ardelia 1, Laevatain 1, Si 1), Laevatain with Si and Ardelia 3,
Laevatain with Si 1. 3 hold-outs by random.seed(20261115). First checks
of the 7 development logs (total damage error): -3.4, +4.5, -7.0, -2.4,
+59.7, -2.7, -13.1%. Wulfgard has no plain match in 4 of 4 development
logs (damage +11.8, +8.7, -5.1, +92.2%), and Si has 0 plain matches in
two (c83c, f978); next: Wulfgard's kit against these.

Round 28 (2026-12-01, the 1.7 log refresh; the owner: "up to 50
loadouts"): every operator's ZMDLogs profile list (36 lists and the
boss list, 3.5 s apart) joined into 4,261 listed battles, 202 of them
on game 1.7 (started after 1.7's release window), 174 of 30–150 s and
not yet fixtures; a battle seen in several profiles shows part of its
team before any export. **46 loadouts screened** (exports), 30 details
downloaded. Refused at the export: 16 (11 with Argent Flow, a 1.7
operator without a kit, four of them also with an operator at level
80; 5 with an operator at level 80). Refused at the detail (`zmdlogs
screen`): 5 multi-target (four enemy ids: 4 on the Marble
Aggelomoirai's rush stage, 1 on Tower 2). Two more the screen refused
for "no kit: chr_9000_endmin" were imported: the importer reads the
game's virtual Endministrator id as the Endministrator's kit (the
screen's check doesn't). **25 imported**, all single-target, at most
two per account; **8 hold-outs** drawn before any check was read
(random.seed(20261201), a third of 25 rounded), the other **17
development** (`holdout-split.ts add-development`). New bosses: Tower
24 (Bonekrusher Siegeknuckles, a stage whose consumed Arts Inflictions
give Vulnerability), Ruan Yi, Hard 1. No candidate with Estella, Da
Pan, Catcher, Avywenna or Fluorite passed (Argent Flow beside most of
them, or no 1.7 battle listed). The development logs' first checks
(total damage error; open-problems "The 1.7 log refresh"): nine within
±2%, one at −2.4%, four of 7–10%, Hard 11's two at +102% and +61% (its ×0.1 phase,
as c6d8's stageFactors), Tower 24's Endministrator fight −48.6%.

## The screened logs, first rounds (2026-11-11)

Baseline before any change (development 11 logs / hold-out 6): plain
matches 24.0% / 47.7%, mismatches 39.0% / 9.1%, mean |total damage
error| 26.4% / 20.0%. Recorded by `measure.py`-style sums over
log-verdicts-pending.json and fixtures/pending/holdout.json.

1. **The Stagger bar from the log.** Hard 33's Woodcraft Slug refills its
   bar on its own (27 → 42 in 1.9 s in 7b54); the replay's bar only fell,
   so it Staggered the slug twice where the log never does. And replayed
   casts the log shows without hits (7b54: battle skills at 3 s, before
   its first logged hit) dealt Stagger the game didn't. The replay now
   sets its bar to the log's before every hit with Stagger
   (`loggedPoiseBars`: the bar after plus what it dealt; hits under
   50 ms apart as one group), and ends a Stagger of its own where the log
   shows the enemy not Staggered (a bar above 0, no Stagger listed); the
   first logged hit finding the bar full counts as a refill. Staggered-
   hit errors: 3aa6 −100 → −11%, a27b −100 → +12%, de6a −27 → +1%, 6339
   +1400 → 0%, 0c14 +36 → +7%, plain +207 over all logs (6968 → 7175).
   Measured: development plain 24.0 → 25.2%, hold-out 47.7 → 49.3%
   (mean |damage error| 20.0 → 19.7%). The cost: Stagger's timing comes
   from the log in a replay, so "hits under Stagger" no longer tests the
   engine's Stagger sums; their per-hit values still show in the bar's
   steps. Worse: 4e5e (verified) +6.2% total (−2.8%), its Stagger 1.5 s
   early: at 65097 ms the log lists one 24 on both Estella's ultimate hit
   and the Lift it causes, and one 10 on Camille's battle skill and its
   reaction; the replay deals all four (68 where the game took 34). The
   engine's Stagger from a hit and from the Lift or reaction it causes is
   one event in game: a lead (B1).
2. **e989 (bossrush04) low for everyone**, constant per operator: an
   unlisted food (item 7 below).
3. **Lift and Knock Down deal no Stagger of their own** (wrong, round 124:
   the lines list the hit's, the bar falls by both; docs/combat-mechanics.md
   §5). Over 40 logs the
   log lists one Stagger event shared by the hit and the Lift or Knock
   Down it applies, its value the hit's: 155 of 156 Lifts, 69 of 69
   reactions (Rossi's Lifts at 5, below any 10 × (1 + AI/200)). The
   engine dealt the hit's Stagger and then the formula's again; the
   formula is gone (actions.ts). 4e5e total +6.2 → −1.7%, its staggered
   hits +154 → +8%; plain 7175 → 7191. Measured: development plain 25.2 →
   25.5%, hold-out 49.3% (unchanged). Open: the one exception, 4e5e at
   12219 ms, Estella's Lift listing 10 apart from her ultimate's 24.
4. **Diagnosis in parallel** (the owner, 2026-11-11): small models
   diagnose one log each, a larger one what they can't; fixes are made and
   verified here. Their reports are leads, checked before use.
5. **The totals' window edge.** a27b's killing Crush landed 65 ms after
   the log's last hit and was dropped: a logged hit's landing now counts
   wherever the replay puts it, other landings to the log's end, and a
   kill's last hits are capped at the log's value. a27b −14.1 → −7.1%.
6. **Unjudged buffs of an operator the log lists none of.** 1d91 never
   lists Liino's buffs (stance, lance ATK layers, which go to her heals'
   targets, so the replay can't judge them and took them from the log:
   none). Such an operator's buffs stay the engine's. 1d91 plain 33 →
   251, total −8.4 → +4.0% (Liino's presses aside, every operator within
   3%).
7. **Food the eny_0134 logs don't list.** No log of this boss lists a
   food buff (the Rodin logs do: 40d9, b7b3). Hits fit (1 + p + f) /
   (1 + p) exactly, p the panel ATK%: Bottled Duskberry Juice (0.2935) in
   3f78 and 4a64, Jakub's Legacy (0.27) in e989. Annotated as builds'
   `food`, evidence in the notes (as 7e19's stew). e989 plain 0 → 179;
   3f78, 4a64 −46 → −36.5% (left: Corrosion-routed hits, Rossi). Si in
   e989 fits 0 attribute nodes (×0.940): left as is, the log to replace.
   de6a and 0c14 (a scan of 36 foods per operator, one fitting each):
   Jakub's Legacy for Pogranichnik and Lifeng, Kunst Tube (DMG +24.65%)
   for Chen, Mi Fu and 0c14's Endministrator; de6a −10.2 → +1.1%, 0c14
   −2.4 → +1.6%. Weaker: most of those matches are log-listing fallbacks,
   and a food chosen from 36 per operator can overfit. 0c14's Rossi
   (×1.51), Si (×1.15) and Alesh (×0.86) fit none.
8. **Mi Fu's World Splitter is Crush DMG** (in-game test 91 answered):
   Crush's level coefficient and Arts Intensity apply (`KitHit.status`).
   a27b's hit exact (×3.22 low before), four of d5720's five; Mi Fu's
   totals a27b −11 → +1%, d5720 −37 → −11%, de6a −25 → −6%. Open: ×1.11
   more in Hard 27 (2fd9, 99fb, Mi Fu P5).
9. **An operator's own ultimate stop isn't held by a combo's slow-down.**
   9a80: Si's combo slow-down inside Rossi's stop held her crit buff
   (frame 58) to after her first stabs, which crit at ×2.9 with it. Plain
   +11 (hold-out +4), but some totals rise (hold-out mean |damage error|
   19.7 → 20.3%). Rossi's ultimate hits are still ×1.090 low in 9a80
   (2fd9: ×1.081), on crits and non-crits alike: open. Not P5 (4a64, P5,
   matches) nor Rossi's ultimate alone (a sonnet pass, 2026-11-11): in
   9a80 Aglina's susceptibility is 0.42 in the log, 0.39 in the engine
   (×1.022 of it; d5720 matches only with 0.42), and the replay's
   Corrosion is level 1 where the log's reaction is level 2 (Rossi's
   physical hits after 24.97 s ×1.33 low). In Hard 27 (2fd9, 99fb, one
   player) every physical hit of Mi Fu and Rossi is ×1.1125 low from the
   first, no buffs listed (World Splitter's ×1.11 is that), Ember's
   ×1.044: an enemy- or build-side term not found yet; the replay also
   lacks the log's Electrification at the ultimate there.
10. **Leads not yet acted on** (each problem's candidates still standing, not only what's ruled out: [open-problems.md](open-problems.md)). Hard 33 (7b54, 6339): the Woodcraft
   Slug's number shield (buff_eny_0129_slwood_numshield_hdg033, not in our
   checkout) goes with debuffs the engine keeps but the damage shows off
   (Jade Vessel's 0.12, Arcane's stacks, the affixes): a boss phase the
   engine doesn't model; such logs are to be avoided (Choosing logs).
   3f78 (acted on): Si's press at 19708 ms leads to the Final Stroke
   inferred from the burst, but replayedSkill read her battle skill as
   available (earliestStart waits out Artful Intent), so Initial Stroke
   wasn't made and the burst took the mark branch. A `leadsTo` press is
   now the variant its kit's state holds at the press, never the inferred
   skill itself (e989's 67244 ms press would have been an early Final
   Stroke). The bursts now land in 3f78 (22689), 40d9 (18836, the kill:
   Si −2.3 → −17.9%, battle +111.6 → −1.6%, the old early burst's
   uncapped damage hid her combo's −22.6%), 6339 (19914), 9555 (85556);
   458b plain −2, no hold-out log moved. db87: Arcane's ATK ×0.94 (her Will
   term; an in-game panel read would settle it). Laevatain's enhanced
   battle skill (`ratio`, test 20): ×0.833 in e989, ×1.083 in db87.
   6339 (the same slug): Laevatain's power-attack hit_2 and Combustion
   the log doesn't have; the pair is in 0206 and 3440 (1.4–2 s apart), so
   the slug's shield (it zeroes whole hits) is the likelier cause.
   Measured after items 5–9: development plain 25.5 → 37.9%, mismatches
   38.2 → 25.4%, mean |damage error| 26.2 → 22.5%; hold-out plain 49.3 →
   49.7%, mismatches 9.1 → 9.0%, mean |damage error| 19.7 → 20.3%.
11. **Round 3** (the register's next checks, seven small-model agents):
   e989's Si has 0 attribute nodes (71 of 73 hits match; a level-80
   weapon, ×0.937 against ×0.940, matches none); the totals counted an
   unlogged crit at expected rates even when the hit's value equals the
   crit reading (40d9's killing combo finish ×1.5: 40d9 −9.1 → −0.1%,
   hold-out mean |damage error| 20.3 → 18.4%); 0c14's Alesh has a level-60
   weapon (×0.807 exactly) and Rossi a Kunst Tube (0c14 mismatches 502 →
   205); db87's Arcane a level-80 weapon (plain 0 → 50). Measured:
   development plain 40.7% (mismatches 22.0%), hold-out 49.7% (9.0%).
   What each left standing: [open-problems.md](open-problems.md).
12. **Round 4.** The Corrosion buff on Cryst is the engine's Corrosion
   (a sonnet pass overturning round 3's "DEF decrease"); the misfits were
   the replay's level, now taken from the logged reaction's damage where
   it fits one level (opus, `loggedReactionLevels`): 4a64 plain 68 → 114.
   Rossi's 4th Vulnerable stack in 9a80 is her own Lift, missed twice
   (her combo placed 2 frames late; no infliction for it to consume at
   7.8 s); her combo's crit window is 3 s longer in the log than the
   replay's, cause not found; Hard 27's physical ×1.11 isn't a Hard-stage
   pattern (other Hard enemies fit their data). Measured: development
   plain 41.9%, hold-out 49.9% (mean |damage error| 18.7%).
13. **Round 5.** Hot Work's buffs count on the hit whose reaction makes
   them, not on Corrosion's own hit (Arcane's forming hits ×1.5 exactly in
   3f78 and 4a64; test 51 answered for Hot Work): plain +14. Arcane's
   WILL touch applies the element of what opened her window (opus,
   `element: "window"`; 21 of 94 logged touches had no infliction to
   copy, a later consumer shows one): 9a80 −30.7 → −23.6%, 3f78 plain 34 →
   41. Ruled out: Ember (chr_0009_azrila) for Hard 27; the slug's shield ending debuffs
   (Hard 33). Measured: development plain 42.4% (mismatches 21.7%, mean
   |damage error| 21.5%), hold-out 50.0% (9.0%, 18.5%).

## Phase C: questions for the owner (they decide what to model)

- **Do teammates act on their own?** Answered (the owner, 2026-10-26):
  "Yes, the non-controlled operators do basic attacks on the enemies,
  though not quite at the pace the controlled operator does and certain
  skills, like liino's stance and ultimate prevent that." So the engine
  is missing every teammate's basic attacks (in 4e5e, 23 of 42 seconds have
  basic hits from two or more operators; about 1.5–2.3% of a fight per
  teammate, plus their triggers, inflictions and Final Strikes). Now item
  B0 below.
- **Dodging and enemy attacks by default:** the default scenario has none.

## Phase D: in-game tests (re-ranked by what they decide)

1. **100** what makes Rhodagn's Stagger bar snap back to full (B1; 99
   is answered by the logs: the bar doesn't recover on its own).
2. **New: SP recovery** — cast battle skills from empty SP and time 3–4
   casts: with a 1.5 s pause each costs about 1 s more than with 0.5 s (B2).
3. **18** what a time stop freezes (cooldowns, the caster's buffs, SP):
   every ultimate; Laevatain's Twilight, Estella's Susceptibility.
4. **54** dash cancels (every operator).
5. **51** an effect acting on the hit that creates it: 13 kits, Arcane's
   Solemn Phalanx, Hot Work; 10–25% on those hits.
6. **38** two Arts Susceptibility sources (Gilberta, Estella).
7. **35 / 60 / 64** combo windows (reaction-opened, a trigger during the
   cooldown, Vulnerable on Vulnerable): one combo more or fewer per event.
8. **21** Twilight held through combos (+1.9 s each: Laevatain's biggest
   state, at P0).
9. **19** Haste's scope (Si), **29** sub-skills as battle skills (Si,
   Liino, Typhoeus), **17** jumps inside Laevatain's battle skill (1.7–2.5 s
   each).
10. **4 / 37** Corrosion under slow-downs, Imprisonment (B3).

## Phase E: structural (no number moves, but safer)

`Modifier` with an attacker / defender side instead of `SNAPSHOT_ZONES`
(and in-game test 77's ATK part); buff expiry and ticks as scheduled
items; slow-downs shifting what's created between their cast and start;
the compiler's leftovers (145 `dataOverride` marks are compiler limits,
96 of them Zhuang Fangyi's Thunder Strikes: no number moves, but a patch
wouldn't be caught there).

## Settled or excluded

Negative resistance uncapped (the data's 94–99 have no minimum): right.
Laevatain's battle-skill scales follow a third-party table against the
data (test 20): P1+ only, nothing at the owner's P0. HitStop aside, the
ignored action types that touch damage are hand-written in kits or have
an engine rule. d9e5 is excluded (pre-1.6).

## Order of work

A1–A7, B1, B0, B3 (carry-over), B5 (checked) and B7 (Corrosion) done
(2026-10-26 / 28). B2 and B4 wait on in-game tests 102 and 71. Next B8
per favourite, B6, B9, B10; ask C now; D as
the owner plays; E alongside when a change touches it. Every step reports
the verified fixtures' totals and matched-hit error before and after.
