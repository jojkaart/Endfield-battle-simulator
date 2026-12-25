# Roadmap details

The detail behind [roadmap.md](roadmap.md)'s next steps, one section per
step, and the longer-term list. Keep the roadmap itself to about one
screen: a step's leads, numbers and open questions go here; done work goes
to the [journal](journal.md) and the docs it produced. Moved here from the
roadmap on 2026-11-16 unchanged; the dates are when each item was last
updated.

## Resources (2026-12-04)

Round 43 asked whether the engine's SP and ultimate energy allow the casts the players made, and no
more. The measure: `efsim zmdlogs resources <fixture…|--all>`, measure's "Ultimate energy the replay
lacked" line (the describing `energy short` keys), `scripts/probes/resources/ultimates.ts`. After
Arcane's fix (Gloompurge Arcana ends at her second ultimate's cast): 13 of 222 later ultimates short
by 475 energy over the development logs (round 45, with the Si boss's refill and a stage's start bar: 6 by 226;
first ultimates 132 short by 9492 → 19 by 268); SP 17 casts / 290 SP, unchanged ("Team SP"). The players'
presses at 1.00–1.05 of the replay's bar for most operators bound the gains from above. Next:

- done in round 45: the Si boss's revival (its passive's `bossturn` at 1 HP; every bar full by its return:
  EnemyData.revival, a log event in the replay, an enemy action `revival` in a simulation) and the start
  bar (GameData.stageEnergy: full on the boss-rush stages, from the logs, and Tower 19, by its text);
- done in round 47: the Si boss's level script on its revival (the team's SP set to its start the frame after
  the life's end, every combo reset: EnemyData.revival.level, engine levelRevivalAnswer; 3f78's 20 SP gone);
  what ResetComboSkill resets no log decides (test 122);
- a boss rush's starting SP (c3c7, 543f, b657 short under 200, paid at 300; in-game test 123);
- indie_hard032_s's two short first ultimates: no stage mechanism; 9555's Last Rite a Cryo stack at her combo
  (the statuses' question);
- f00d's Laevatain: the replay's Twilight ≥1.1 s too long there (her 89.83 s extra hit's energy blocked):
  the Twilight model's question;
- Wulfgard's least ratio 1.18 over six presses: more logs;
- done in round 51: Arcane's, Laevatain's and Si's battle-skill team energy `detached` (in a spawned entity's
  file: a cut of the cast after the spawn still gives it; fc63's three first ultimates paid); no operator short
  in every fight (`scripts/probes/resources/energy-bias.ts`); the later shorts left are placements and f00d's
  Twilight; a pre-fight press's SP and energy (replayrun.ts withCastBeforeLog drops them) only first ultimates
  read.

Details: [open-problems.md](open-problems.md) "Resources".

## Rule-based rotations

**The contribution report (round 75, docs/design/rules.md "The
contribution report"; round 76, "The SP share"):** each landing split
among the operators who made it, then the SP-funded damage (the battle
skills' own landings) shared by the team's SP income: each operator's
skill SP moves its share of it, the passive and the controlled
operator's attacks stay the team's, a refund of a skill's own cost is
netted. The round-75 plan, a counterfactual per operator with its SP
and energy grants to the others removed, was dropped (the owner,
2026-12-20: too heavy). Round 107: the energy share (Gilberta's
efficiency buff), and a recording buff's Fixed DMG burst (Si's Artful
Intent) is its recorder's alone and not SP-funded (the owner,
2026-12-23). The shares count only the battle skills' or ultimates' own
landings, not the statuses, stacks or ultimate energy the SP buys (on
the Typhoeus, Kay team 5% of the damage is SP-funded, so Kay's 21% of
the SP moves under 1%): one step only, the owner's rule.

**What the credit leaves out (planned, 2026-12-25):** the owner: "What this
approach of calculating the damage without a specific operator could do,
however, is suggest how to value the contribution for things that do not
directly affect the damage output of others in a measurable way." The
measure to hold beside the credit is not the loss without an operator
(the losses add up to more than 100%) but each one's average gain over
every order of joining, from the DPS of every part of the team with a list
searched for it, which adds up to the team's damage. A first draft (casual,
before the rule on overlapping ultimates, one search a part, so a few points
uncertain; credited / by joining):

| Operator | beside Gilberta | beside Mimino |
|---|---|---|
| Rossi | 36.7 / 46.5% | 36.4 / 52.7% |
| Si | 31.4 / 24.0% | 36.1 / 24.7% |
| Gilberta, Mimino | 16.9 / 16.0% | 9.8 / 7.4% |
| Akekuri | 15.1 / 13.5% | 17.8 / 15.3% |

So the two supports' credit is about right there, and Rossi and Si differ
most, by 7 to 16 points: how a hit's damage is split between who deals it and
who raises it. Ink Melt's Wulfgard is the other kind: credited 5.1%, the team
10.3% worse without him, for his Heat Infliction and Combustion make others'
presses possible. The steps: (1) both numbers for five or six teams that
differ in what their supports do; (2) where they part, one effect switched
off at a time (an infliction that enables a press, a combo window another
opens, Stagger, SP, energy), which says what that effect is worth; (3) a rule
the report can apply from what a fight records, one step only as before,
tested on teams that weren't used to find it. Every report stays as cheap as
now.

**Rule-based rotations (2026-11-16, phases 1 and 2 done: design/rules.md
"Rule-based rotations", `efsim rules`, `efsim diagnose`, `efsim gear
--rules`, examples/*.rules.json, each team page's "Rules" and "Gear"):**
what's left for the owner is gear they'd have to farm: the owner's
team's (Estella's Grizzled Edge loadout, Si's LYNX Slab loadout,
Akekuri's Fiber Gloves: +8.0% ± 0.9 together, played by the rules of
2026-11-16; the gear ascent on the new lists is next); Arcane in INT
mode for Typhoeus's team is decided, rules against rules: −1.91% ± 0.60
on 64 fresh seeds, not worth the Hot Work loadout
(docs/teams/typhoeus-arcane-liino-perlica.md "Gear played by the rules");
timeline-moving stats (Ultimate
Gain Efficiency, mode-flipping attributes) are noisy even on common
seeds (±1–2% a line at 4 seeds, ±0.6–1.3% at 16): a cheaper estimate of
their worth (energy held / wasted against the ultimate's value per
cast, or many short fights) would let the ascent decide those without
16–24 seeds; the ascent is path-dependent where gains are within the
noise (a first run took Akekuri's change, a second Si's): a joint check
of the top changes on fresh seeds; the diagnosis report as a reason
list for the rules' gap to the timeline (which presses come late, which
windows are missed); the rule search re-run on the new gear (a first
60-list search: see the journal); Typhoeus's team is the furthest from
its timeline (hover upkeep and SP sharing are hard to say as cues);
in-game test 108 (the Finisher input) decides the filler's assumption
(the tap decided by the logs; 2026-11-18 also no Finisher under an
enhanced attack, Typhoeus's hover included, from the Talos Wiki and the
logs; the dive part still the game's).
The guided rule search (`efsim rules --guided`, 2026-11-16: ideal
combos per window, losses per missing multiplier, directed edits:
`shows`, holds for a window's visible cue, chains) now makes the moves
found by hand; its limit is the noise (a paired difference's standard
error 0.5–1.2% at 32 seeds, most structured edits gain 0–2%). Next
there: cheaper variance (more, shorter fights). The ideal combos went in
round 113 (design/rules.md "What a guided search tries": rollouts find
nearly all they found). Done 2026-11-22 (design/rules.md "The objective across
starts", "Rule sets", "The search decides"): every list scored by the
mean of the two starts per seed; cues for what tells the starts apart
(ultimates ready at once, an ultimate's gauge) and for setups (a
status's level); conditional rule sets with Corrosion setups, set moves
and a split of an edit by a start cue; the three teams re-searched, the
open questions decided by the search (Estella's ultimate on Stagger: no;
Ink Melt's rule 7 with `shows`: no; the Twilight hold: kept), the
examples changed (the owner's +1.1% with a Corrosion setup, Ink Melt
+3.2%, Typhoeus's +8.6%, fresh seeds). Next there: a cheaper screening
(shorter fights or a control variate: a search is 1,300–3,300 runs of
300 s on both starts), a rules check inside the search (it caught a
setup press ending Akekuri's ultimate after the search; setups now keep
the list's own guards), and the split move judged on more teams.
Whether Initial Stroke is worth pressing no longer hangs on Si's talent
Haste: the logs and the owner (2026-11-17) agree it doesn't speed up
attacks, so it's movement only (test 109 kept, lower priority, in case
it shortens cooldowns); re-measure Initial Stroke's worth without it. The Arts Intensity effects behind
Estella's Grizzled Edge advice are log-verified (2026-11-16,
combat-mechanics §3.7); left from that review: Pogranichnik's Breach
strength one Fervent Morale layer off in 12 of 21 instances
(open-problems "Arts Intensity").

## Typhoeus, Arcane, Liino, Perlica

**Typhoeus, Arcane, Liino, Perlica (2026-11-15, done: 5.76 / 4.99M,
docs/teams/typhoeus-arcane-liino-perlica.md):** its zero-energy search
is the least converged of the three teams (+27% at beam 48 alone): a
beam 96 run, or the search seeded with the found rotations; casts
across others' time stops are placed from their cast events since
2026-11-18 (open-problems.md, Typhoeus's hover); left: Typhoeus's 4th
shot anchored to her 5th's cast (fc63), 9c6e as a multi-target fixture;
Liino's volleys done 2026-11-18 (a 10 s timer: the data's reaction
check is disabled; 9090's Liino −10.4 → +2.5%), and 4360's Perlica run
(an unlogged End Stance out of Cosmovoice, now inferred); Perlica's
combo hits and 9090's −9.6% done 2026-11-22 (Pulser Labs' and Wild
Wanderer's Electrification buffs act on the hit that applies it: 9090's
Perlica −9.4 → −2.7%, the rest crit luck), fc63's ATK fitted as a build
override (attribute nodes 2, weapon level 86; one input alone fits none);
Liino's stances cast before a log starts and her Cosmovoice beats on their
own clock done 2026-11-22 (open-problems.md "Liino's Cosmovoice beats");
left: 9847's team-wide ×0.975 / ×1.3–1.5 runs (Bigents), 4d60's combos
×1.08 (Liino's stance ATK listed, not replayed), a reaction
Electrification with Wild Wanderer (in-game test 68's open half), the
replay's stops around some beats (Perlica's ultimate in 4d60 at 92.8 s),
Cosmovoice ending before its logged finale (9090, 8915, 4bfc), a pinned
beat ordered after another's hit at its frame (9847 60.77 s); gear
chosen jointly with the rotation (a search per candidate set, not a
replay). Combo windows 2026-11-28 (docs/open-problems.md "Combo
windows"): Typhoeus's Signs come at a Nature burst's application (engine
`burstApplied`, the listener's abilityEvent 9), 5 INSIDE lines gone;
her conversion rides on her combo's first arrow (fc63's 59.33 s delayed
trigger against its 58.65 s arrow); team-ab against 967d460: sustained
+2.60% full, +3.03% zero (within one sd). The 12 openers logged inside a
combo's own slow-down, 2026-11-28: the press takes the window its opener
opens within the combo's own stop, its count and source (replayrun.ts
openerAhead; OPENER lines), the landings unmoved; no log's verdicts moved.
Re-pinning the openers at the press was measured and dropped
(docs/tried/2026-11-28-opener-landed-at-press.diff: hold-outs plain −1.7
points). Next: 3f78 19.30 s, one of 12 combos the replay makes 0.07–2.4 s
before its own cooldown across 11 operators
(scripts/probes/placement/combo-cooldowns.ts: a shared cause, not
Arcane's kit), a COOLDOWN decision line for them. Done 2026-11-28: fc63's
battle skills INSIDE her combo's window 0 were her clock through
overlapping combo slow-downs: a combo's slow-down doesn't hold an operator
whose own combo slow-down runs as it starts (engine assumption
`combo-overlap` `own`; the log's cast events, stamped on the world's clock,
put 99 of 132 such combos' starts where the landing gives them unheld,
scripts/probes/combo-hold/overlap-events.ts); left 11.37 s (6 frames:
Gilberta's combo after her own slow-down ended) and 102.33 s (a break).
Done 2026-11-28 (casts made before their cooldown, docs/open-problems.md of
that name): of the 26 COOLDOWN lines, 4 were one combo placed twice, now
one cast (joins.ts `cooldownRule`: a combo's landings within its
cooldown join its last cast while it has landings of the key to come:
Arclight ×3, Lifeng; d4fb plain 871 → 879). Measured and dropped: the same
past the last slot (docs/tried/2026-11-28-cooling-series.diff, 9a80 −12)
and Purrchena's second events taken for her entities'
(docs/tried/2026-11-28-entity-events.diff, 99fb −30). Left:
Wulfgard P5's combo inside his own ultimate (4; read as a press before the
reset, not built), Zhuang Fangyi's plain combo after the Empyrean (one
case: a one-way cooldown group would decide it), 9c6e's Typhoeus array ticks past the kit's 18, and 13 short gaps, seven
of 0.6–1.9 s, six of them first pressed inside another operator's stop or
slow-down (scripts/probes/cooldowns/combo-slack.ts); next: a mechanism for
those six, or a log with a combo-cooldown food named.

Done 2026-12-02 (round 33, docs/journal/2026-12-02-13-round-33-typhoeus-her-5th-shot-s-hit-stop-and-xaihi-s.md):
Typhoeus's 5th arrow's hit-stop (0.35 s at ×0.135 on her and the target, 7.6 frames held): her hover's end and
the burst 8 frames later; the log gives the arrow anywhere inside the hit-stop, so the log check takes the cast's
start from its burst where that is earlier (logcasts.ts `delayedStarts`); bb80's knife edge: Xaihi's hitless
ultimate event at its stop's end, the stop a start there would make counted in world time (ultimateevent.ts). Done
2026-12-02 (round 34, docs/journal/2026-12-02-17-round-34-a-hit-stop-holds-its-hitter-s-clock-typhoeus-s-5th.md): a
hit-stop as a kit action (TriggerAction `timeDilation`, clock.ts `dilateClocks`: the BuffData buff's curve and
effectTargets, the owner's clock and the target's held by the frames it takes), her 5th arrow's now holding her next
press too (the logs: her next grounded attack never under 25 frames after the burst); Last Rite's combo freeze as a
2 s enemy hold dropped (her logs worse). Done 2026-12-02 (round 35,
docs/journal/2026-12-02-21-round-35-freezes-a-layer-1-dilation-holds-no-clock-the.md): the data's other targeted
dilations decided from the logs: a layer-1 dilation that isn't a control holds no clock (a Crush's, Breach's or
Shatter's on the attacker and the enemy: as engine assumption `physical-freeze` both readings measured worse,
docs/tried/2026-12-02-physical-freeze-holds.diff; Last Rite's combo's, Si's Immobilization's dilation without the
control; Mi Fu's ×1.25 self speed-up plays nothing faster; the ultimates' frame-0 ones are resets to scale 1). Next:
d4fb's three Breaches listed 1.5–3.5 s past the replay's end, the perfect dodge's layer-1 freeze of the dodger in
simulations (advance.ts), the Barrage Array tick the log drops inside the hit-stop,
the basic chain after a combo by value (00ae, 9090, 2ca3: open-problems.md "As other kit hit").

fc63's fight-wide stretch at 89.9–110.0 s (2026-11-28, docs/open-problems.md
"Fight-wide factor stretches"): not a stage factor. Under `window-reaction`
`consumed` a Corrosion level 2 the log has no reaction for; under `applied`
a replay-only Nature burst of Arcane's at 88.53 s keeps her WILL burst buff
(Solemn Phalanx) past the log's 93.72 s end, 108 of 119 off hits exact
without it, where the game's Nature stacks fed Typhoeus's Power Shots. Next:
the reaction order there (the Power Shot's consumption against the burst;
the applied element, test 33), the agent on reactions. Round 38 (2026-12-03): `press` with the same-instant rule is
the default (a reaction within 10 frames of the placed combo gives the infliction it consumed: beff, e30b's first
touch, 6a02; further back its own element: c28e, fc63, e30b's second); fc63's touch now Nature (mismatch 180 → 91),
and what is left is the 84.13 s ms: the replay lands Arcane's array before Typhoeus's power shot, so the array's
Nature stacks onto the touch's into the 88.53 s replay-only burst (the log: the shot consumed first, the array found
none). Next: that ms's order (round 35's flip probes found no static rule), 2495's Solidification (the one log
against the rule), test 33's two cases (docs/in-game-tests.md).

Typhoeus's own row (2026-12-01, docs/journal/2026-12-01-07-typhoeus-her-mismatches-ranked-umbra-s-battle-skill-buffs.md;
the ranking in open-problems "Typhoeus: her mismatches … ranked by cause"): of her 149 mismatches fc63 89–110 s has
87 (55% of the error, the Corrosion above) and 9c6e 23 (25%, several targets); the rest are listing gaps (1d91), a
team-wide Corrosion (543f), Liino's Cosmovoice (d9e5). Fixed: Umbra of Frigid Eventide's battle-skill buffs from her
hover's idle steps (2ca3 lists none after an ultimate alone; in-game test 29's Typhoeus part decided), the Hail of
Arrows window 20 s (its entity's 600 frames; 2ca3's rains 5.5–11.6 s after the ultimate), her volley arrows at
frames 5 and 10 (the battle skill was placed 0.14 s after its press). 2026-12-01 (round 29): 2ca3's hover after an
ultimate alone was a whole-game pause of 3.6 s (Kay's ultimate hits 4.46 s apart for 16 frames), the fixture's
`pauses` (2ca3 plain 59 → 115, −8.5 → +3.3%), in-game test 116 decided by the logs (the data's idle). Next: the 5th
shot's burst listing Hovering ATK where the replay's lands after frame 15 (all 33 bursts list it), the basic chain
after a combo by value (her combo keeps the chain in the data; 00ae 96.42 s, 9090 152.25 s, 2ca3 6.00 s), bb80's hover
one frame short (a battle-skill event floor was dropped: d774 worse), 543f's Suffering's End (maxup ends at the first
layer's end while the log lists 11 layers); e30b's −10.3% is Xaihi's Auxiliary Crystal Amp and Arcane's Corrosion,
aff7's 67 team-wide mismatches the enemy's own ATK buff (fixed by the Builds round).

## Gear

**The gear loop (round 71, 2026-12-19):** `efsim gear-loop` (gear
ascent and guided re-search in turn until they settle, docs/design/gear.md
"The gear loop") under a player profile (`tight`, `logs`, `casual`, a
file; docs/design/rules.md "The player model"). Run on the owner's two
teams under `casual` (their pages). Next: `rules --guided --player` on
the command line (rules.ts); a profile file of the owner's own as they
learn the SP gauge and the enemy's status icons; dodging and an enemy
that moves, so a cue that costs a look (a corner bar) and Initial
Stroke's Inksoul (its visibility, delayed effects that land) are
counted; enemy-status miscounts that press early; the Typhoeus–Perlica,
Estella and Ink Melt teams under `casual`.

**Ultimates ready together (the owner, 2026-12-23):** "one thing people
often do when optimizing gear for teams is to finetune the ultimate
efficiency bonuses so all team members get their ultimates ready at
roughly the same time." Round 104: it pays on the owner's teams, but only
with a list that waits for the ultimates, so the gear loop can start from
such lists (`--waiting-starts`, docs/design/gear.md "Ultimates ready
together"); no candidates of whole-team gear were needed. Left:

- the Kay team's loop with waiting starts, stopped unfinished: its end
  against the loop's before round 104, and any third team, since the
  ascent's seeds were changed on the Si teams;
- the loop's time (47 min with two waiting starts, before the review's
  cuts): off by default until a loop is shorter.

Settled in round 108: the race's one start and the three givers' rule (both
level with the alternative, docs/design/gear.md), the waiting lists' example
checks, the page's numbers under round 106's rule, and Akekuri's edit for
Gilberta precise in the new gear: the precise list has pressed Akekuri's
ultimate when Rossi's is ready since round 106, and both in one rule add
nothing (0.00% on 512 seeds).

**Gear (2026-11-15, `efsim gear` done for all three teams):** the
search is chaotic: a small build change sends the beam to other
rotations (the owner's team with Estella's +0.7% loadout: −15% / −9% by
the search that reproduces the examples), so searches can't confirm
gear gains of a few percent: a search seeded with the current rotation
(its moves as the guide's first line) would make "re-search with the
new gear" meaningful; then the owner's team with Si on the logs' LYNX
Slab loadout (4–5% better on every rotation found for it, but none of
those reaches the owner's 3.99M rotation, which needs her Rift Trekker
Gloves' Ultimate Gain). Owner told about Estella's logs loadout (Type 50
Yinglung Heavy Armor, Gloves T1, Radar + LYNX Slab) +0.6–0.7%.

## Planning from the payoffs, after phase 3

**First (2026-11-15):** after phase 3 (journal 2026-11-15, design/search.md
"Payoffs and chains": macros are `efsim search`'s default, skeletons and
the setup value opt-in): make macros cheaper (the macros played at every
node: 145 ms a state against 57 on Ink Melt; from zero energy they lose
at equal run time), the setup value without its overvaluing of held
pieces (worse on both teams; its extra-share variant `--setup share`
unmeasured at 60 s), skeletons that aren't greedy (a schedule over the
fight with slack, the merges' setups placed by their leads), macros in
the loop's rounds; search the owner's opener and loop again with Arcane in WILL mode
(docs/teams/rotations/ are still the INT build's, with Estella in slot 1); simulate Ink Melt (EndfieldHub's top team)
next to the owner's team under the same assumptions; the buff timing
report's leads (`efsim zmdlogs timing`, done 2026-11-15; open-problems
"Buff timing leads": Yvonne's MI Security on unlogged crits in 5082,
Si's hitless ultimate in 9c0b, Hot Work on Combustion ticks); the loop's long openers and a 2-round loop; in-game tests 106
(Yinglung's Edge: now only the boss Si's phase pause and Final Stroke; the logs decided the rest, 2026-11-22/23) and
107 (Si's Amp across ultimates); Si's strokes read from the log since 2026-11-23 (Initial Stroke at her first press,
Final Stroke only from a burst credited to it: Edge 61 / 68 exact); left: what her later presses are, why Artful Intent
without Initial Stroke lasts to a press, a battle skill re-made where a burst's record restarts (0c14 157.4 s), and
Laevatain's Twilight battle skill the replay makes twice across a stop (db87; decided by the replay's state at the
press, not statically).

## Misprediction statistics (2026-11-24)

[analysis/2026-11-24-misprediction-stats.md](analysis/2026-11-24-misprediction-stats.md): the ranked candidates with
their shares and next checks (open-problems "Misprediction statistics"); the tables are rebuilt in a minute
(`node scripts/probes/stats/build.ts`) and every table comes from `python3 -I scripts/probes/stats/analyze.py`, so a
later round can measure what its fixes moved by class. In order: the ×1.5 band's rest (Alesh's ultimate by
`poise.origin`, the Liino ultimate windows in 1cd1 / 1d91 / 9c6e), the one-buff list (20.4% of the error, the
hold-outs' 34.0%: Si's ultimate Amp in 9c0b, Gilberta's weapon Arts DMG, Arcane's Susceptibility layers and Will burst
buff), the Endministrator's and Chen Qianyu's "ready" weapon buffs on ultimates (2.8%), `zmdlogs fit-build` for Liino
in 7910 and af7b, the drift against the placed holds' running total. A view promoting the explanation classes
(`zmdlogs explain --all`?) if a second round asks the same question.

**Worked 2026-11-24** (the analysis's follow-up section; journal
[2026-11-24-02](journal/2026-11-24-02-misprediction-candidates-logged-as-buffs-the-enemy-s-hp.md)): the "ready" buffs
were a double count (`loggedAs` on the attached buffs; Yvonne's P5 too); Alesh's ×1.5 and Chen's d4fb factor were the
enemy's HP the replay didn't have (engine assumption `enemy-hp`: a kill's total in lives; test 69 decided); Ardelia's
were placements (basic steps sharing a key); Si's Amp in 9c0b a pre-log ultimate; Liino's 7910 / af7b factors aren't
builds. Left, in order: Liino's ultimate Amp starting late against her stop (1cd1 36–39.7 s, af7b 57–60.8 s: the
replay's stop of her ultimate covers teammates' logged hits), 7e19's Chen ×1.15 (a build element of hers?), the rest of
the one-buff list (Arcane's weapon Arts DMG Taken and Will burst buff, Zhuang Fangyi's weapon ultimate buff, Gilberta's
weapon Arts DMG, Typhoeus's Hovering ATK), the drift.

**The kit buff leads, 2026-11-24** (journal
[2026-11-24-03](journal/2026-11-24-03-kit-buff-leads-zhuang-fangyi-s-empyrean-end-the-rest-not-kit.md); open-problems
"The kit buff leads"; per buff `python3 -I scripts/probes/stats/onebuff.py <regex>`): Zhuang Fangyi's Lone Barge buff
was the Empyrean's end logged as an ultimate event (fixed in the kit); the others aren't kit values. Next, in order:
(1) 4d60's unlogged holds, 3.6–6.1 s around 98–143 s (`zmdlogs holds 4d60`: the bounds dropped; the replay's Stagger
window 114.30–133.37 s takes no holds, the enemy is away 117.22–124.45 s); (2) the hold placement's stop list for a
cast event the replay reads as a buff's tick (castassembly.ts replayedCastStops: the Empyrean end's phantom 78 frames;
friction report 2026-11-24-kit-buff-leads point 2); (3) Arcane's bursts: replay-only after her WILL touch and
ultimate (the enemy's infliction then, in-game test 33) and the 1 s burst delay across her own ultimate's stop (b7b3
4.95 → 10.34 s); (4) Gilberta's weapon in 4a64 (two ultimates' overlapping stops: in turn?); (5) Zhuang Fangyi's d774
104.18 s Empyrean battle skill (3 hits, no final).

**The placement leads, 2026-11-24** (journal
[2026-11-24-04](journal/2026-11-24-04-placement-leads-ultimates-from-their-cast-events-chen-s-stew.md); open-problems
"Misprediction statistics"): Liino's ultimate windows were her travelling projectiles placing the cast late (logcasts.ts
eventStopStart: from the cast event at an edge of the stop, where the frame's stop covers a teammate's hit); 7e19's
Chen her food; Swordmancer's and Mi Fu's P3 cooldowns on the world's clock (engine assumption `trigger-cooldowns`,
`world` not the default: it takes every trigger, and four kit tests' fights and two hold-outs move);
(2) above done (the hold placement; query.ts replayTimeStops, the views', still counts the tick). Next: (1) a kit field
for a travelling landing (the compiler from LaunchProjectile / projectile entities) to replace the
event-and-contradiction rule; (2) 7e19's Ember finisher, its second hit with the Staggered parts after the log's
Stagger ended; (3) a kit trigger field for the cooldown's clock (`cooldownClock`, from the data's AddGlobalCDTimer; Swordmancer, Mi
Fu's P3), then `trigger-cooldowns` per trigger, smoke and team-ab;
(4) 0c14's −4.9%: Rossi's ultimate stabs (−2.5%, crits unlogged), Si's log-only inkmove (−1.5%), the
Endministrator's Crush ×2.2.

**The cooldown-clock round, 2026-11-24** (journal
[2026-11-24-06](journal/2026-11-24-06-cooldown-clocks-from-the-data-arcane-s-burst-held-by-her-own.md); open-problems "Misprediction statistics"): (1)–(3)
above done. (1) KitHit.travels (the compiler, from LaunchProjectile) reproduces the event rule for every projectile
ultimate but not for the ability entities it takes (Tangtang's stare in b7b3), so the rule keeps its check for them;
(2) every finisher hit deals as on a Staggered enemy (`finisher-stagger` `cast`: 7e19 −4.9 → −1.1%); (3)
KitTrigger.cooldownClock from the data's CD timers, cooldown buffs and timed markers (`trigger-cooldowns` `kit`; the two
hold-outs' worse totals are Swordmancer's dropped replay-only procs); and Arcane's bursts: her own ultimate's stop holds
her burst (`burst-stops` `all`: b7b3, 89 → 94 of her 130 within 150 ms). Next: (a) ability entities that fly to the
target (Tangtang's, Arclight's) as a field of their own, then the event rule without its check; (b) 9a80's 35.05 s
burst (0.44 s of world time later than every stop held allows); fc63's Nature state before her ultimate's stack
(Typhoeus's consumption); (c) 4bfc 179.51 s: the log says Empyrean's end (Arclight's chain unbroken through the stop
the replay makes, Zhuang Fangyi's _ult forms to 179.17 s, plain after), the replay's empyrean buff ended before it;
(d) 7e19's ×1.096 (Pogranichnik's team ATK layers as `values`).

**The remaining leads, 2026-11-25** (journal
[2026-11-25-01](journal/2026-11-25-01-the-remaining-leads-the-empyrean-s-end-on-its-frame.md); open-problems "Misprediction
statistics"): (c) done: the Empyrean ended on its logged event's own frame (holdinputs.ts endedWithTick), not early;
ExtendBuffAction as a pause ruled out. (b) fc63 40.80 s: Gilberta's and Perlica's ultimates played in turn
(logcasts.ts inTurn, 12 of 27 overlapping pairs with a quiet stretch of the first's stop length); fc63 85.13 s: the
touch's element after a Corrosion opener (Nature, the applied one: assumption `window-reaction`, default `consumed`);
9a80 35.05 s and 79cc 24.23 s open (Imprisonment's enemy slow-down ruled out). (a) no field: the data has no movement
for the two ability entities, and marking them `travels` moves no log. (d) not Pogranichnik's layers (teammates fit
with two under the same listing); Ember's own. d4fb 97.05 s open. Next: 489c's hold placement after the in-turn move
(plain 591 → 488, its Corrosion readings), the 15 pairs left (three-stop chains), d774's away window as the test of a
boss-phase pause of the operators' timers (4d60), test 33's reaction case.

**Holds and placement, 2026-11-25** (journal: the holds-and-placement entry of 2026-11-25; open-problems "Ultimates
pressed together"): 489c's loss after the in-turn move was the Corrosion's end held by Si's freeze, not the in-turn
stop (the ramp agrees with it) nor the ramp bounds: no Arts reaction status is held by a freeze (`freeze-ramp`
`statuses`: development plain 68.1 → 69.0%, 489c 488 → 632; db87 one worse, its Stagger-time Combustion ticks). A third
placement pass oscillates (2-cycles, plain −0.3 points: docs/tried/); the 14 overlapping pairs: six with logged hits in
the in-turn stop, five of 2–4 frames, three the extensions resolve and the logs refuse (docs/tried/). Next: a burst's
world-time delay from its infliction as a hold bound (9a80 35.05 s: a dodge-sized hold at 29.66–30.00 s, where the
log is quiet), db87's slow Combustion ticks in a Stagger (50.7–53.8 s, ~0.6 s), d4fb 97.05 s (2.18 s short; not the
Stagger), a placement pass that moves a cast only where the quiet stretches favour it.

**Damage factors, 2026-11-26** (journal
[2026-11-26-01](journal/2026-11-26-01-damage-factors-catcher-s-weapon-the-crush-s-stacks-from-si-s.md); open-problems
"Misprediction statistics", The damage factors): the Crush's formula is right on every logged Crush; both misses were
Vulnerable stacks from Rossi's perfect combo (a Lift and one more stack per consumed infliction): 2fd9's fixed in round
4, 0c14's from Si's battle-skill press in the away stretch (the replay makes it; the game's lands nothing) and her
next, hitless one that Jade Vessel's listing proves. 04d4's Catcher fitted (weapon level 3, fit-build no longer throws
on a DEF food): plain 185 → 376. Ember's ×1.096: the check's loggedEntries dropped her talent's listed ATK as one of
Thermite Cutter's layers, and the listing hides her talent's layers (stackingType 10). Three diffs held back for the
lead (docs/tried/2026-11-26-*): the loggedEntries fix (hold-out plain 79.0 → 80.4%, none worse), the 0c14 presses
(hard-coded: 0c14 plain 172 → 293) and a fight's-last-frame rule (mixed). Next: those three as general rules in the
replay and the check (an enemy-absent state for the away stretches; a hitless press inferred from a buff only it
gives; an unjudged layered buff read at 1 … maxStacks), Snowshine's ×0.9624 (her attribute bonus 3.325 → 3.200: a gear
line, a weapon skill level or the node subset), Rossi's unlanded bleed ticks and combo_3's over-hold (the holds' and
the clock's).

**The enemy's clock, 2026-11-26** (journal: the enemy's-clock entry of 2026-11-26; open-problems "The enemy's
clock"): db87's Stagger-time delay is the combos': across a combo's stop every clock runs late (the enemy's tick
chains 0.17–0.24 × the combo-held time, an operator's cast across a teammate's combo 0.33 ×, bursts 0.40 ×, buff runs
0.45 ×; across an ultimate's stop on time; scripts/probes/combo-hold/). Ruled out: Arcane's Imprisonment (test 37's
Arcane part decided), a Stagger, a longer ComboSkill curve (flat: verified 78.0 → 73.0%; docs/tried/), a burst bound
(placed holds don't hold bursts), a pause of the operators' timers while the enemy is away (Xiranflow's layers on
time in 4d60 and d774). `stagger-holds` `combos` registered off (development +0.2 points, 0eef worse). Next: whether
the combos' excess is a fixed delay per stop edge, and a stop reading that holds the operators' clocks (bursts,
landings) without moving the statuses; d4fb 97.05 s (2.18 s short, the combos give 0.6–0.8 s); 4d60's Perlica weapon
and Will burst runs (a refresh the replay misses); not reached: freezes on Electrification / Solidification, the
quiet-stretch placement pass.

**Away and presses, 2026-11-26** (journal: the away-and-presses entry of 2026-11-26; open-problems "The damage
factors" and "The enemy's clock"): the damage-factors round's hard-coded fixes as general rules. The replay's enemy
is away in the away stretches (engine assumption `enemy-away` `absent`, the default: TimelineScenario.enemyAway): a hit
there applies nothing to the enemy, the operators' own buffs from it still come (d774's and 9c6e's Liino stances). A
press the log shows no hit of is made when its cast event is logged and the next hit lists a new run of a buff only it
gives (`hitless-presses` `inferred`: 0c14's Si, 891566c224f8's Liino); 0c14 plain 172 → 293. The enemy leaves with a
stretch's last logged hit (the totals leave out the unmatched landings of its frame), and a fight of several lives
ends in a kill when its last life dealt one Max HP (4a64 +2.9 → +0.7%). The check reads a layered unjudged buff
listed once at each count to its maximum (7e19, 04d4, 99fb). A fixed delay per stop edge can't give both the enemy's
ticks (57 ms a combo) and the operators' casts (140 ms). Next: where the operators' extra hold sits in a combo (its end
against its start, casts.ts --rows by where the stop falls), 0c14's Rossi (58 replay-only landings, 0.30M), 207f's
last slash2 (no kill the log shows), a9d7's Slashing Edge refresh from Chen's ultimate final inside its stretch (a hit
that landed, or a hold), Alesh's eventless 0c14 combo.

**Combo hold and replay, 2026-11-26** (journal: the combo-hold-and-replay entry of 2026-11-26; open-problems "The
damage factors", "The enemy's clock", "0c14"): 0c14's Rossi replay-only landings were one battle skill's tail the log
doesn't have (no Lift, wolves or bleed after its two charge hits) and, from the Vulnerable stack it didn't add, her
next battle skill's follow-up: engine assumption `unlogged-tails` `cut` (the default until 2026-11-27, `cut-all` since: replayrun.ts tailCuts,
ReplayCastOptions.endsAt), guarded by the operator's other logged hits, the listing's new runs, the away stretches
and the fight's end; 0c14 plain 293 → 336, its total +2.7 → −3.2% (its matched Rossi ×0.943, Si ×0.964). a9d7's
Slashing Edge past Chen's unlogged ultimate final is a hidden hold, not a landing (the away edge unchanged). The
operators' combo excess sits inside the stop's first half (landings before its start on time, right after its end
already late at full density: scripts/probes/combo-hold/edges.ts); a uniform extra hold on the operators
(`combo-operator-hold`) measured worse. The ComboSkill curve is a reading (`combo-curve`); `zmdlogs casts --choices`
and `placement --choices` show the placement's rules. Next: 0c14's Rossi and Si under-prediction, an operators-only
curve, Snowshine's ×0.9624 (level, potential and weapon skill levels ruled out), Alesh's eventless combo, 207f.

**0c14 and the operator curve (2026-11-26, [journal](journal/2026-11-26-06-0c14-and-the-operator-curve-a-teammate-s-attack-on-its-own.md)):**
half of 0c14's Rossi deficit was the totals counting crit-unknown hits at expected crits where their values show the
crit (engine assumption `totals-crits` `read`, enginecheck.ts critFromValue); Rossi's attack 4 as a teammate takes
the kit's not-controlled path (paths.ts pathLandings; 2fd9, 99fb, 0c14). The rest of 0c14 is
Alesh's: her 12.5 s Rare Fin combo the log shows only by its buffs, and her 59.56 s combo's Rare Fin path; and a
Stagger at its breaking hit (80.48 s). The operators' own combo curve (`combo-operator-hold` `plateau-0.5/0.6/0.7`,
`flat`) measured worse on the verified logs in every shape: stopped. The 16 tail cuts over the development logs
(scripts/probes/tails/cuts.ts) are none against the log; 9c6e's was the placement's two-enemy split (a rule taking a
landing at its cast's previous one's ms as a second enemy's fixed it and broke 40d9's Si, whose combo slashes the log
batches at one ms: dropped), de6a's hit_3 falls in a 2.3 s gap with no hit by anyone. Next: a chance jump's path from the values (Alesh's Rare Fin: 0c14, 4e36,
a9d7), a combo made from the listing, Snowshine's ×0.9846 after her node 5.

**The combo hold per episode (2026-11-28, [journal](journal/2026-11-28-05-a-combo-s-excess-hold-per-episode-not-a-share-the-still.md)):**
remeasured at development plain 84.2%, the excess stands (ticks 0.23, casts 0.40, bursts 0.30 of the combo-held time)
and is a constant per episode: a cast across one combo is 212–285 ms late whatever its hold, across two pressed
together about as late (scripts/probes/combo-hold/episodes.ts). The layer-1 dilations (only Arcane's names her
target) and a cut-in holding the teammates (the controlled operator is as late) are ruled out. `combo-operator-hold`
`4f-episode`/`5f-episode`/`6f-episode` registered, not the default: earlier pending 84.6 → 83.9%, the rest unchanged,
the loss from the replay's pinned landings against Zhuang Fangyi's strike_n stack on her clock (3aa6). Next: which casts
take the hold (her strikes on time in 3aa6, late in 4bfc and d774), a world hold per episode inside a Stagger, the
reading for simulated fights.

**Bursts and cooldowns (2026-11-26, [journal](journal/2026-11-26-08-bursts-and-cooldowns-4d60-s-runs-a-whole-game-pause-in-a.md)):**
4d60's Perlica weapon and Will burst runs weren't a missed refresh: a whole-game pause (117.22–124.45 s, no hit by
anyone) inside a Stagger, where the hold placement allowed none (engine assumption `pause-holds` `away`: 696 → 806
plain). The replay's Stagger window record started a log-held Stagger 10 s early (d4fb), fixed. d4fb's 97.05 s miss
is a Lift that breaks the bar (its Stagger built in round 124; that such a Lift sets off no Swordmancer hit isn't); Snowshine's offset and test 33's reaction case can't be decided
from the logs. Next: whole-game pauses outside a Stagger (9c0b's 7.5 s after Laevatain's ultimate: does the placement
already take it?), the world-time view without tick-read stops (query.ts replayTimeStops), Alesh's combo paths.

**Away stretches (2026-11-27, [journal](journal/2026-11-27-02-away-stretches-a-whole-game-pause-holds-every-timer-a-boss.md)):**
of the development logs' 31 away stretches, 4d60's two are whole-game pauses (Arcane's string goes on across them;
every clock spanning them, the enemy's statuses and the team's buffs alike, runs past its end by most of the stretch),
the other 29 boss phases or retreats where every clock runs on ([open-problems](open-problems.md#away-stretches-a-pause-or-a-phase-2026-11-27)).
The hold placement now lets a clock's run ask an away stretch's length past its share and lays that bound in the
stretch (`pause-holds` `paused`): 4d60 plain 822 → 987, Zhuang Fangyi's Sunderblades and Liino's stance as logged.
8915's early Corrosion step after two pressed-together combos is 0.08–0.15 s, at the log's grain; such pairs elsewhere
run late as single combos (scripts/probes/combo-hold/combo-pairs.ts). Next: Zhuang Fangyi's Xiranflow layers, held
3.0 s by the stops in 4d60 43–69 s where the game holds them 0.6–1.2 s (an ultimate's stop among them); 4d60's End
Stance one frame after its 73.37 s event.

**Alesh's Rare Fin (2026-11-26, [journal](journal/2026-11-26-09-alesh-s-rare-fin-chance-paths-and-a-cast-from-the-listing.md)):**
a chance jump's path read from the listing (her P3, which only the Rare Fin slam gives, listed from exactly the
slam's ms: castassembly.ts listedPaths, drivers.ts replayCast `chanceJumps`), and a cast the log shows only by a buff
one of its hits alone gives (engine assumption `listed-casts` `inferred`: 0c14's 12.0 s combo). 0c14 plain 338 → 493,
−1.3 → −0.3%; 4e36 281 → 368; hold-out plain 80.8 → 81.0%. P3 stays the log's (judged by the replay, a hold-out log
lost 47 plain: docs/tried/). Next: 0c14's 80.48 s Stagger at its breaking hit (four combo cases, more evidence
first), a path the listing can't decide read from the hits' values (ad7f still rolls), one model of a fight's lives.

**Low plain, low mismatch (2026-11-26, [journal](journal/2026-11-26-10-low-plain-low-mismatch-the-replay-s-read-crits-and-a-status.md)):**
Rossi, Chen, Yvonne, Lifeng, Pogranichnik and the Endministrator matched mostly under assumptions
([open-problems](open-problems.md#low-plain-low-mismatch-rossi-chen-qianyu-yvonne-lifeng-pogranichnik-the-endministrator-2026-11-26)).
Rossi's and Yvonne's were the crit the replay had read from the log and the check assumed (engine assumption
`check-crits` `replay`); Chen's Wolven Blood layers missed her Lifts' crits (a status's crit now fires triggers on
crits: events.ts statusCritMatches). Next: Pogranichnik's Thermite Cutter and Fervent Morale, both on SP the log
doesn't record ("Team SP"), behind most of Chen's, Lifeng's, Pogranichnik's and the Endministrator's fallbacks; c4f3's
Wolven Blood final ending 5 s late (a clock).

**Arcane's WILL lines and Chen's late final (2026-11-26, [journal](journal/2026-11-26-12-arcane-s-will-lines-and-chen-s-late-wolven-blood-final.md)):**
e82d's Si combo final isn't the five Solemn Phalanx lines (the game counts one of each; plain finals with ×3–×4 listed)
but Arcane's combo Susceptibility ending before it (e82d, 6339), its cause open. c4f3's late second final is a layer
lost at 49958 ms, where the first final's lane ends at a crit's ms and the replay ends it 42 ms later; a rule taking
end-boundary hits as past the run measured mixed (docs/tried/2026-11-26-boundary-ends-before.diff). c4f3's Estella at
7.05 s: Chen's combo shatters first in the replay's batch, so her combo is the not-Solidified variant. Next: the seal
chain's data for the doubles' end; a hold bound only where the end-boundary hit's value decides; the batch order at a
stop's end.

**Log-only landings (2026-11-27, [journal](journal/2026-11-27-05-log-only-landings-typhoeus-s-signs-zhuang-fangyi-s.md)):**
development log-only 3.2% is two thirds 9c6e (two targets) and 6339 (the slug); the rest −1.0% a fight, spread. Kit
side fixed: Typhoeus's own and teammates' Nature bursts each with their own 0.2 s Sign cooldown (kit assumption
`typhoeus-sign-cooldown` `by-source`: 1d91's 28.68 s combo has its 8 Signs), Zhuang Fangyi's battle skills keep every
Sunderblade at least 3 s (d774: 8 blades at 68.21 s). Next ([open-problems](open-problems.md) "Log-only landings"):
the status landings' pairing as an assignment by value (bursts 0.55–0.85 s off, held by a stop starting just after
the replay's, both ways: scripts/probes/bursts/burst-before-stop.ts); Arcane's INT lasers' start against the logged
combo event (00ae 66.32 s, a7a7 48.89 s); the placement's casts that leave hits log-only (fc63 87.87, f879 95.10, 5082
45.06, 9a80 34.94, 3aa6 125.65 s: the replay-only agent's files); the hold-outs' physical statuses (2.08% of their
log-only, none of the development logs').

**Placement cases (2026-11-27, [journal](journal/2026-11-27-07-placement-cases-entity-landings-by-their-span-presses-in.md)):**
three of the log-only placement cases were the placement's late joins and one a skipped press. Fixed: an ability
entity's landings are due within the slots' span, not the skill's whole duration (logcasts.ts onEntityClock: f879's
94.71 s explosion was the 87.12 s cast's "tick", and its empowered hit came before the Heat absorption); a slot press
whose first landing is due in an away stretch is `unseen` and made as its button's variant (3aa6's Empyrean battle
skill at 125.65 s: the ninth Sunderblade); a used-up cast's second landing at its last ms isn't a second enemy's when
the values say so (9a80's Si finals). Next ([open-problems](open-problems.md) "The placement cases the one-sided rounds
left"): 5082's Yvonne, whose own timeline the log shows held ~0.5 s at a Stagger break (the data's
enablePoiseBreakTimeDilation, no length: a probe of every operator's lateness after logged breaks first);
Pogranichnik's harass entity's own 0.4 s slow-downs and teleport; 99fb's bleed after Rossi's ultimate (statuses);
docs/tried/2026-11-27-jump-launched-landings.diff once a development log shows the case.

**The slugs and status pairs (2026-11-27, [journal](journal/2026-11-27-09-hard-33-s-eight-slugs-status-pairs-read-by-the-check.md)):**
Hard 33's slug is eight Woodcraft Slugs of 1.2 Max HP under one id (totals 9.6 Max HP, kills at whole slugs, two kills
at one ms, the stage's text; scripts/probes/targets/slugs.ts): 6339 and 7b54 marked `severalTargets` (their own row,
a reclassification), the replay's enemy shedding the team's debuffs at each kill there (`logged-purges` `log-kills`).
The status pairs a buff's edge put off pair by the check's reading (`status-pairing` `check`, window 90 frames): 1d91,
7910, a7a7, abfd plain. Next ([open-problems](open-problems.md) "Hard 33's Woodcraft Slugs", "Log-only landings"):
per-target state for several-targets fights (an engine with more than one enemy).

**Camille's Vesperwings and Pogranichnik's harasses (2026-11-27, [journal](journal/2026-11-27-11-camille-s-vesperwings-at-an-away-stretch-pogranichnik-s.md)):**
the hovering Vesperwings' debuff ends at its entity's 0.5 s target check once the enemy leaves (KitBuff.targetCheck,
kit assumption `vesperwings-target-loss` `listed`: the check at its last listing within 4 s before an away stretch;
e989 plain 260 → 267, |damage error| 0.5 → 0.1%, one hold-out 6.4 → 5.8%); Pogranichnik's harasses at frame 18 (the
entity's own layer-1 slow-down, 9.24 frames) on the world's clock (his combo's slow-down holds them): median |Δ| 299
→ 88 ms over his five logs, d4fb, de6a, c4f3, 7e19 better, a9d7 mixed (closer per hit). Next
([open-problems](open-problems.md) "The placement cases the one-sided rounds left"; his Decisive Assault: round 121):
why Si's boss stops
being a target 1.74 s before it leaves (a second Camille log with an away stretch would test `listed` against `away`).

**The hold at a Stagger break (2026-11-27, [journal](journal/2026-11-27-10-the-hold-at-a-stagger-break-rossi-s-bleed-through-her-freeze.md)):**
a break holds every clock 14 frames, the breaker's too, not inside an ultimate's stop (engine assumption `break-hold`;
the logs' 0.41–0.61 s, the Stagger Node buff's curve 0.46 s); the replay holds only at the logged breaks. Rossi's bleed
runs through her ultimate's freeze (99fb's ticks). Owner's team −0.9% (within one sd). Next ([open-problems](open-problems.md)
"The hold at a Stagger break"): the hold's position against the breaking hit's logged ms (9090, c4f3, 3aa6), breaks
inside a combo's slow-down, a `stagger-recovery` refit with the hold on the enemy's clock, the two hold-outs' 30 hits
plain → assumed. Round 2 (2026-11-27, [journal](journal/2026-11-27-12-the-break-s-open-points-the-hold-s-place-combos-the-stagger.md)):
the log stamps a breaking hit at its hold's start, inside it or at its end; the replay's hold ends at the next moment
where that comes sooner (`break-hold-place` `moments`, registered, not the default: development flat, hold-outs
unchanged, 9090's Liino volleys held past their landing); a break inside a combo's slow-down holds
unscaled (a7a7, f879, c83c); `stagger-recovery` stays 2 s (a −0.3 s refit centres the median, within its error).
Next: the 2 hold-outs' INSIDE under the hold (an action held past the next press: 3aa6's breaker, fc63's cast across
a break; two placement diffs in docs/tried measured flat or worse). Round 4 (2026-11-28,
[journal](journal/2026-11-28-08-breaks-inside-a-combo-s-slow-down-akekuri-s-ultimate-as-an.md)): a break inside a
combo's slow-down holds on top of it, the combo's rest after the hold (`break-hold-combo` `added`, the default; `none`
worse); Akekuri's ultimate read as specification 5 (its file's 0: no ultimate's priority or stop in the engine, 458b
158.53 s); 458b 87.47 s her ultimate's event at its stop's end, held back and applied after the placement merge
([tried](tried/2026-11-28-ult-event-stop-end-held-back.diff)). Next: a press inside a hold (9847 57.64 s's event lag
fits both readings), the hold-outs' INSIDE, 458b's team ATK layer ends at 111 s (0.3 s early).

**Exposed totals (2026-11-27, [journal](journal/2026-11-27-03-exposed-totals-stage-electrification-kills-rossi-s-combo-3.md)):**
the totals the attack-4 round exposed have no shared cause. Fixed: Hard 27's stage Electrification on Arts hits only
(207f's physical hits ×0.847), a kill read from a total that is a two-decimal multiple of Max HP (207f, 5082: no
uncapped last hit), Rossi's combo 3 placed on its jumped path where the perfect one would start inside combo 2 (3f78).
Next ([open-problems](open-problems.md) "The totals that rose once hits read right"): d774's first Empyrean battle
skill at 103.28 s (3 strikes, no final: +4.7% of the fight), 3f78's Corrosion ramp late after 50.55 s (×1.017, the
enemy's clock), a9d7's Chen −3.0% (spread), 207f's Rossi attack 4 hit_ai tail.

**Arcane's mismatches (2026-11-26, [journal](journal/2026-11-26-15-arcane-s-mismatches-a-stage-s-damage-factor-from-the-fixture.md)):**
492 of her 697 mismatches were 8915's and c6d8's stages: one round factor on every operator's hits in a window, now
the fixtures' `stageFactors` (enginecheck.ts stageModifiers; development mismatch 10.2 → 6.9%, earlier pending 11.3 →
7.7%). Left: 1d91's steps (Liino's lane), fc63's Corrosion 89–110 s (`window-reaction`, test 33), 7b54's slug, 8915's
Corrosion step and Hot Work end 0.1–0.3 s early after two combos pressed together (the enemy's clock), 9c6e's two
targets. A stage factor for a new stage log: scripts/probes/stage/stage-factors.ts, then the fixture's field.

**Arcane's Doubles end (2026-11-26, [journal](journal/2026-11-26-13-what-ends-arcane-s-doubles-susceptibility-the-slug-s-purges.md)):**
6339's two early ends (and 7b54's at 47.48 s) are Hard 33's slug shedding every team debuff at once; the log check's
replay reads those purges from the log (`logged-purges`: development plain 73.8 → 74.3%, 6339 28 → 112 plain). e82d's
is the only second touch inside a running seal in any log; ruled out Si's Immobilization and Initial Stroke, Rhodagn's
Stagger node, the seal's early-end events. Next: a log with a second touch inside an Imprisonment; 7b54's partial
ends (other debuffs listed on, not purges by the rule).

**Slots and paths by value (2026-11-26, [journal](journal/2026-11-26-12-slots-and-paths-by-value-hunter-pursuit-pogranichnik-s-combo.md)):**
a cast's landings fewer than its slots take the slots their values fit (logcasts.ts realignByValue: 9c0b's Hunter
Pursuit hits 2–4, db87's Camille ultimate, a27b's Mi Fu, 00ae's Arcane lasers); neither of Pogranichnik's buffs reads
the team's SP: Thermite Cutter was right (its `other values` the listing's, once per application), Fervent Morale's
bank was fed twice by combos landed on both paths (now the landings go onto the path the cast took, and the values
choose the path where they decide: castassembly.ts valuePaths); a Breach's Arts Intensity after its hit's
before-damage triggers; a second enemy's landing by value (9c6e's Liino combo). Development plain 72.7 → 73.8%,
6.3 → 6.1%, hold-out unchanged; Pogranichnik 41.9 → 52.1% plain, Chen 38.8 → 43.0%. Next:
the Vulnerable stacks a Breach consumed from the next combo's path (c4f3 13.07 s: three in the replay, four in the
game; the battle skill's SP and the Crush/Breach gear set's layers follow it), d4fb 86.67 s (the bank 0.3 s late),
7910's early rogue wave without a logged dive.

## Operator bias (round 43)

The measure (packages/logs bias.ts): per operator and fight, counted ÷ logged − 1 over its matched landings, leaving
out a crit the log doesn't give, a capped kill and a several-targets twin (counted per operator). The snapshots keep
it as the describing key `bias operator <id>` (never in a hold-out's entry); docs/accuracy.md's By operator table
gives its mean, median, spread and the fights beyond ±2%; measure prints each group's aggregate and the development
operators whose mean moved; `node scripts/probes/bias/operator-bias.ts --fights` the per-kind split, ranked by
|mean| × share. Done: the burst-made weapon debuffs before the burst's damage (wpn_funnel_0008, 0016, 0020);
round 45: the twin left out by the totals' own mark (TotalPart.twin), 04d4's level-80 operators at promotion 4
(buildOverrides), the Swordmancer hit landing as its status's handler runs (suit_phy01 `now`), an unjudged layered
kit buff counted at the layers nearest the logged value in the totals (Ember). Round 47
([journal](journal/2026-12-05-03-round-47-statuses-and-bias-typhoeus-s-hitless-battle-skill.md)): a logged cast
event naming its slot (Typhoeus's normal_skill) is the slot's skill (castassembly.ts asKitEvent), and a hitless
press is inferred from its operator's own next hit too (c77c −4.41 → −0.69%; development beyond ±2% 30 → 29, the
hold-outs unchanged at +1.16%); Gilberta's field rate 0.30 × (1 + 0.1 n) fits 33 of 35 fields, the two others the
replay's Vulnerable count; c703's Endministrator is a same-frame order and a hidden hold, no Stagger rule. Round 49
([journal](journal/2026-12-05-10-round-49-statuses-and-stacks-the-vulnerable-count-right-last.md)): Last Rite's combo
energy reads the Cryo stacks after its frame's hits (`afterHits`: 9555 63.07 s, Arcane's touch at the same ms); the
Vulnerable count is the game's wherever the log reads it (scripts/probes/statuses/vulnerable-reads.ts: 33 of 35
fields, every Crush and Breach level); 4a64 65.55 s is Rossi's sequence 2 placed on its perfect path before the ring,
and b6aa's and c627's Cluster Strike lasers need a finisher as control evidence: both adopted
([journal](journal/2026-12-05-12-round-49-held-back-fixes-a-finisher-as-control-evidence.md));
Arcane's other one-sided landings are timing pairs against stops and holds. The hold-outs' bias stays +1.17%. Next
(docs/open-problems.md "Operator bias"): the hold-outs' mean (+1.17%), dbae's Xaihi amp (her hitless ultimate's
start, ultimateevent.ts), 9847 126.09 s's Vulnerable expiry (0.73 s of world time), the other burst buff triggers' order
(wpn_lance_0017, 0018), a bias that leaves out "assumed" matches valued at another landing (99fb's Purrchena).
Round 49 (mismatched kits, docs/open-problems.md "Mismatched kits"): `scripts/probes/kits/mismatch-causes.ts`
splits an operator's mismatches by the first single cause that reads the logged value (own kit buff, teammate's,
crit, Stagger, listing layers, none) per fight and event; Avywenna's are 9847's (Gilberta's field, Liino's
Medicant listing a layer short, 9847's Corrosion one step behind and outlasting the replay's), Ardelia's 1d91's
heal reach, Zhuang Fangyi's 2de9's missed strike and 9d9b's extra blade, Chen Qianyu's d4fb Slashing Edge ending
early (a layered buff the hold placement doesn't take as a clock, as a9d7's), Perlica's 9847's Corrosion and c703's
×0.776 reactions: no kit value. Next: 9847's Corrosion holds (`zmdlogs ramp 9847`: asked, not placed), layered kit
buffs as hold clocks, c703's reactions.

## Fight categories (round 49)

The owner (2026-12-05): divide the logs into fights whose error is likely the kits' and fights whose error is likely
the stage's. packages/logs fightcategory.ts decides it from the fixture's stage and enemy alone (a high-difficulty
stage, a stage rule the data compile onto the enemy, a stage rule or param no reader takes, a stage enemy: 48 of the
100 development fights are stage fights); the scoreboard's "By fight category" table splits each group, the hold-outs
too since each part has at least 8 fights (kit 15 fights at 1.5% mean |damage error|, stage 14 at 5.7%; matched 95.3
against 83.6%). So the kit model holds on the hold-outs about as well as on the development logs (the development kit
fights 0.8%), and the hold-outs' error is mostly the stages'. Next: the stage mechanics no reader models on the
development logs (the high-difficulty stages' summons, immunities, Finisher and Stagger rules: `efsim gamedata stages
--census`), whose hold-out share can only be read as that aggregate; and whether 1.6's Tower 19 data reads 5 opening
shield stacks where the stage gives 3 (docs/friction/2026-12-05-round-49-categories.md point 1).

## Engine accuracy

**What round 129 left** ([journal](journal/2026-12-25-10-round-129-liino-in-wulfgard-s-slot-her-volley-in-the-air-and.md)):
the detached hits without a launch frame get the data's, one measure over every such kit (open-problems "Known model
errors" 8); jumps and windows in a stop read the frame the skill is on, as the no-cast channels do since (9); the
flights of Ardelia's, Mimino's and Xaihi's projectiles once more logs have them; whether Liino's volley outlives her
own ultimate; Ink Melt's fast list with Liino searched again (−4.1%: Laevatain's attack 4 lands 3 frames later and the
list's loop falls out of step).

**Time gates (round 43, 2026-12-04, [journal](journal/2026-12-04-14-round-43-cast-lengths-and-time-gates.md)):**
does a simulated operator act as soon as the game does? `efsim zmdlogs gates` (per logged cast the lock its previous
cast set, the cooldown's slack, the combo's window; per operator the windows opened and used) and measure's "Time
gates" line (early/judged per group, hold-outs one aggregate); scripts/probes/timing/chain-slack.ts per pair. The
chain-step windows fit (median slack −1…+2 frames for every operator); a combo inside its own ultimate before the
window is the placement's (Arcane's and Estella's ultimates forbid casting until then). Next, by what a simulation
reads (open-problems "Time gates"): Laevatain's combo → basic gaps peak at 45 frames against its exclusive frame
57 (0.4 s per combo; her combo's slow-down hold is 11.8 frames, but other combos don't show theirs); Si's Final
Stroke's window listing no skill (does an empty allowedSkillIdList allow every skill?); castData.startCdFrame unread
(Lifeng, Meurs, Rossi: 9–12 frames); the windows opened and never used (Liino, Rossi, Gilberta, Perlica).
Round 45 ([journal](journal/2026-12-04-19-round-45-time-gates-final-stroke-beside-her-action.md)): Si's Final Stroke
is a switchToBuffConfig cast beside her action (its inkboom ends Artful Intent at the press: the logs' bursts 9–14
frames after it), so its empty window is never read (Purrchena's Finisher's stays undecided); castData.startCdFrame
starts the cooldown (resources.ts castCooldowns). Laevatain's combo → basic pairs split by Twilight: in it 10 of 17
at 42–45 frames, outside a spread over 32–56 (a dash or jump fits it); the clocks, the start and her combo's
SkillData are ruled out, no mechanism yet: in-game test 121. Next: that test; Kay's seven early combos (each after a
cooldown the replay cut: the reduction's amount); the windows opened and never used.
Round 47 ([journal](journal/2026-12-05-04-round-47-combo-windows-kept-through-the-cooldown.md)): a combo trigger
during the cooldown opens the window (engine assumption combo-window-cooldown `trigger`, `shut` since round 97;
development shut presses 92 → 31, hold-outs 60 → 23); Kay's Nature application that forms a reaction and
Ardelia's window after her Final Strike's triggers open theirs; Camille's Hunter Pursuit needs no window. Kay's
cooldown cut is Tower 25's combo-rate layers (additive, round 36's reading) and the ×0.85 gear; 6a02's moved ready
frames the same layers, not a slow-down. Next: `ready` against `trigger` (test 60's rest: 1d91's Typhoeus);
Typhoeus's Sign windows the replay lacks; Liino's Cosmovoice windows (0 of about 35 used: the players' choice, or a
stance end the replay keeps longer) and Perlica's unused ones.
Round 49 ([journal](journal/2026-12-05-09-round-49-combo-gates-max-signs-and-presses-that-keep-their.md)): `ready`
ruled out (36 presses after a fresh trigger against 4 before one; test 60 closed); Typhoeus's max Signs hold her
window until the combo converts them (kit buff max_signs; test 124); a press leaves its window open, its count used
(undone in round 106: Kay at a Tower 25 cooldown, Wulfgard across a reset). Shut
presses development 31 → 12, hold-outs 23 → 9, nothing else moved. Next: 1a77's Si press (Laevatain's Melting Flame
one too many in the replay), Liino's five (placement inside her own slow-down), test 121, test 124.
Round 50 ([journal](journal/2026-12-05-14-round-50-typhoeus-s-signs-max-signs-undone-no-sign-source.md)): test 124
answered by the owner (her combo comes up only when something adds a Sign, even at full Signs; combos show as
on-screen icons triggered by the shared combo key in the order they became available), max_signs undone: shut
presses development 12 → 20, hold-outs 9 → 10, several targets 5 → 6, no verdict moved; team-ab (32 seeds)
Typhoeus-Arcane-Liino-Perlica −0.05% full, +1.61% zero, round 49's move back. Of her 10 shut presses, seven have no
Sign source in the log or the replay (her grounded chains, five just after its Final Strike; 9c6e's away stretch),
9090 60.63 s one only if the enemy held Nature, 9c6e 53.98 s a count (7 Signs, two targets), 00ae 53.47 s a
placement. Next: the seven (an unlogged Sign, or `ready` for her alone), the order of combos pressed at one ms (the
lead's next brief).
Round 55 ([journal](journal/2026-12-06-14-round-55-combo-order-oldest-icon-first.md)): test 126 answered by the
owner (one press fires the oldest icon up; icons that come up together by team order, which the game's combo priority
setting changes): engine assumption `combo-queue` defaults to `queue`, a tie by TimelineScenario.comboPriority (the
setting, a scenario field) else slot order (timing.ts comboRank); a replayed fight orders nothing: no log moved. Six
examples repaired (reorders; si-laevatain-liino-gilberta by its combo priority). team-ab (32 seeds, full / zero):
Estella-Si-Akekuri-Arcane +0.25% / +0.90%, Typhoeus-Arcane-Liino-Perlica −0.30% / −1.12%, Typhoeus-Arcane-Liino-Kay
−4.37% / −7.90%, Ink Melt −8.99% / −5.07%. Next: those rules lists under `queue` (written for `free`); which of the
replay's windows the game shows no icon for (the logs' 236 presses with an older icon up; open-problems "Time
gates" item 9); the tie order against the logs' 254 tie-only presses.

**Fight totals (2026-11-23, [journal](journal/2026-11-23-10-fight-totals-the-enemy-away-the-endministrator-s-shatters.md)):**
the large total errors were landings on one side only, not matched scale: replay landings while the enemy is away
(engine assumption `enemy-away`, read by the totals only), the Endministrator's crystal shatters placed as ultimates
and her male kit's keys, Hard 27's giver-less Electrification. Left, by share (open-problems "Fight totals"): a9d7's
matched −19.6% (a fight-wide factor), 2fd9's Mi Fu Crush ×1.90, 3f78's Rossi ultimate with one stab fewer logged (its
slashes in the wrong slots: placement by value), 9c6e's two targets, fc63's Typhoeus burst keys, 4360's kill not
detected (capped last hit, data HP not the total), then matched scale in d9e5, e82d, 1cd1, 7910, db87.

**Fight totals, round 2 (2026-11-23, [journal](journal/2026-11-23-11-fight-totals-2-an-all-fights-view-kills-from-capped-hits.md)):**
`efsim zmdlogs totals --all` and measure's per-group shares (the hold-outs: 12 of 13 one-sided). Done: a9d7 and d9e5
were missing foods, five more logs a node count or weapon level (fixture `buildOverrides`, fit-build); a capped last
hit is a kill; an ultimate's fewer landings by time (3f78); Typhoeus's off-field 5th-shot key and burst joins (fc63 and
six more). Next: (1) an offsets screen (per log and operator, the median logged ÷ primary and its tightness) as a
command and a slow test, so a missing food never waits for a totals round; (2) what the hold-outs' replay-only and
log-only landings are by kind (measure: counts per landing kind, no log named); (3) 2fd9's Crush stack count; (4)
fc63's Hunting Arrows after the hovering ultimate and the 5th shot's burst's Hovering ATK; (5) Chen's readings (d4fb,
a9d7), e82d's Si combo listing.

**Fight totals, round 3 (2026-11-23, [journal](journal/2026-11-23-12-fight-totals-3-the-one-sided-landings-by-kind-sunderblade.md)):**
the one-sided landings by kind (packages/logs onesided.ts; `zmdlogs totals <fx> --kinds`, `totals --all --kinds`,
measure's "One-sided landings by kind", the hold-outs' means by kind only). Done: Zhuang Fangyi's Sunderblade variants
pinned in turn (3aa6), a trigger's alternative paths as one landing (Si's Artful Intent bursts: hold-out 9.1 → 8.2%),
a detached series at its own pace (fc63's Barrage Array: +6.8 → +3.3%). Next: (1) slots by value as well as time
within a cast (9a80's Si combo final on a slash 6.6%, 7910, a27b: scratch/misslot.ts in the journal); (2) Zhuang
Fangyi's Sunderblade gains (4d60: 6 and 8 where the log shows 8 and 9); (3) the hold-outs' log-only physical status
hits (2.45%, 2.08% of it a status the replay deals nowhere within 5 s: a physical status it never makes); (4) cast tails (1.9% /
2.3%: basic attacks cut by inputs the log lacks); (5) Rossi's Seething Blood extras; (6) Typhoeus's 5th-shot Hovering
ATK (her own clock: the end varies 0.52–0.71 s); then round 2's (1), (3), (5).

**Fight totals, round 4 (2026-11-24, [journal](journal/2026-11-23-13-fight-totals-4-whose-shatter-snowshine-s-counter-rossi-s.md)):**
done: a Shatter at a stack joining a running Vulnerable is its starter's (04d4's Ember), Snowshine's counter jump from
its logged bash (04d4, 2fd9 −15.6 → −3.6%), a pinned landing's crit only its own hit's and valueCrits over listed
effects (Rossi's extras). Next: (1) measure's hold-out physical misses split by status kind (2.08%, unmoved: no
development mechanism); (2) Zhuang Fangyi's Empyrean free path (4d60: 6 blades, the log 8, earlier counts right);
(3) Rossi's bleed ending at her slash2 (3 replay-only extras); (4) slots by value; (5) same-ms order where a stop
doesn't batch (docs/tried/2026-11-24-same-ms-cast-order.diff); then round 3's (4), (6).

**Tests 18, 19, 101, 104 from the logs (2026-11-16,
[journal](journal/2026-11-17-01-tests-18-19-101-104-from-the-logs-bosses-freeze-haste-isn-t.md)):** bosses freeze by default, control immunity per enemy
(Chiliarch, the enemy Si; packages/data/src/enemyFacts.ts); cooldowns run
through others' ultimate stops (settled); Haste doesn't speed attacks (the
engine no longer plays hasted casts faster); teammates' pause 6.5 s. Left:
Laevatain's Twilight runs past its model (open-problems; since
2026-11-18 her own stop holds it, engine assumption `buff-in-stop`, and it
is still 0.1–4.6 s longer; 2026-11-22: not Twilight's own, her Forgeborn
buff from the same ultimate runs as far past the replay, so the next step
is the buff clock over every log: each listed buff's natural end against
the replay's, against dodges' SP and hit-free gaps; kit assumption
`laevatain-twilight-clock` for what rides on it; done 2026-11-22, below); re-search the five Si example
timelines with the full beams (after Haste's change they hold the old
timeline repaired or a single-beam search: lower bounds);
per-operator and per-fight teammate pace (the logs' R² 0.41 each) if a
favourite's numbers lean on teammates' attacks; why an immune enemy holds
the freezer's own debuffs (test 37).

**The buff clock (2026-11-22, open-problems "The buff clock"):** every
team's listed buffs run a median 0.5 s past their duration in world time,
on one hidden clock per fight that the enemy's tick timers share (152 runs
of 1,378 conflict with it, 341 with the excesses shuffled); its holds are
about a perfect dodge's 0.512 s each and never come while the enemy is
Staggered (tick pairs: 34 of 378 outside, 1 of 92 inside); the damage
sides with the listing (802 hits against 92). The replay keeps a listed
buff on to the log's end (engine assumption `hidden-holds`, `log`:
plain 55.7 → 57.5% but for the hold-outs, unchanged). **Placed
(2026-11-23):** the holds estimated once per fight from every clock the
log shows (the replay's buff expiries against the log's runs, the enemy's
tick series; the least total, midway between its earliest and latest
placement; packages/logs holds.ts, `efsim zmdlogs holds`) and held on the
world's clock for every timer, then the log's ends (default `placed`):
development plain 59.9 → 62.8%, mismatch 16.4 → 15.6%, hold-outs 69.6 →
69.9%. 108.6 s of holds in 5,899 s of fights, a quarter of the 0.512 s
units placed within 1 s. Read as dodges they cover 87 of the 1,766 SP the
replay lacks (not the gap); no sign of the dodger's own 0.315 s clock on
its buffs (pairs: ratio 1.12). **More clocks (2026-11-23):** the enemy's
listed statuses' runs and Corrosion's ramp steps (read from the hits'
damage, `efsim zmdlogs ramp`), and the engine's ramp standing still inside
a stop: d774's strikes and db87's ramp fixed (numbers in the journal).
Rossi's Wolven Blood has no clock of its own: its misfits are its 16th
layer's crit (no logged crit): fixed 2026-11-23 (layerCrits: n layers listed
from a moment are n crits; 0.98 right with the flags hidden, the base rate
with the listing moved). Instance buffs' runs are clocks too where the log
shows them apart (4360's tower-boss Vulnerable stacks fixed; 9847 left: a
Vulnerable-count clock from Gilberta's listed Susceptibility, a holds.ts
bound). **The ramp's over-holds (2026-11-23):** four causes, not one combo
rule: freezes (the ramp runs on: `freeze-ramp`), Arcane's combo reset at
its frame 9 (a RESETto1 dilation in the combo priority: `combo-reset`,
every stop list cut the same way), the application's logged ms (a
battle-skill hit before a stop logged at its end: a7a7), Rossi's combo_3
(two dilations). The reset's reach (2026-11-23): a combo pressed inside
Arcane's first 9 frames ends at her frame 9 too (`combo-reset` `reaches`;
9555's Imprisonment burst on time, 7910 +15 plain). Next: test 111;
castStart from a battle skill's event when its hit falls just before a
stop; Rossi's combo_3 (489c's bleed ticks at 52.18 s ask 0.19 s less hold
across it, as 3f78 and 4a64 do); 489c's hold at 54.2–55.7 s, asked by the
bleed ticks and the ramp alike, dropped because a unit at 49.4–53.0 s and
it exceed the ramp's cap; Rossi's bleed ticks the replay lands off the
log's (489c 46.60 s for 47.13 s, 52.18 s none: her final 1.1 s late);
pauses and overlapping ultimates' stops (489c), which a dodge can't be;
a rotation (`simulate`, `search`) already dodges with `--dodge`, a rule
list on the lean core doesn't, and the owner's dodge rate
would decide how much rides on it.

**Stagger windows (2026-11-17, accuracy plan B1 follow-up):** the replay
follows the log's Stagger listing (the damage confirms it). The game's
windows run longer than the engine's own (median 3.5 s past its end).
**Decided by the logs (2026-11-18, test 110):** about 2 s past
PoiseRecTime and the stops, a recovery the engine now adds (engine
assumption `stagger-recovery`); the teams moved −0.5 / −1.5 / −1.0% (full
energy), within the noise. Left: the ±1.4 s spread, bigents' 11–14 s
(open-problems.md "The replay's Stagger windows").

**Engine accuracy first** (the owner, 2026-10-26: above the search's
scoring): [accuracy-plan.md](accuracy-plan.md). Phase A, B1 (Stagger)
and B0 (teammates' own basic attacks; the pause set to 6.5 s from the
logs' attack share, in-game test 101, 2026-11-16) are done, and B3 / B5 / B7 as far as the data and logs go; B2
(SP stop: 0.5 s since 2026-11-12, regen through time stops; test 102
pins it) and B4 (Solidification) wait on in-game tests 102 and 71; the
SP the replay still lacks (open-problems "Team SP", 2026-11-28: Purrchena's
counter presses fixed, 1,327 → 706 SP in 16 → 15 logs; teammates' unlanded
Final Strikes ruled out; the regeneration and the start as engine
assumptions `sp-regen` and `sp-start`, a full start covering every short
opening: in-game test 113 next; f574's split Mi Fu cast a placement case;
test 113 answered 2026-11-28, `200` stays and a stage's own SP is read from
its data: the Glaiver File's 700 start and max with every gain halved, so
1d91, 79cc, af7b short of nothing, the development logs 330 → 39 SP; left:
9c6e's and c3c7's mid-fight casts, four openings of 2–18 SP, indie_hard032's
Max SP 400 and shielded phases, which no fixture records);
next the screened logs' leads ([open-problems.md](open-problems.md):
what each has ruled out and what still stands; Rossi's ultimate ×1.081 in 2fd9 (9a80's fits since before 2026-11-22), Mi Fu ×1.11 in Hard
27 (done 2026-11-23: the enemy's resistance 11, from a second player's log, 207f; Ember's and Snowshine's weapon levels
fitted), the food logs' openers (3f78, 4a64: the replay holds Corrosion's ramp 0.2–0.3 s too long across Gilberta's,
Si's and Arcane's combos; next the same opener elsewhere), Si's combo −22.6% in 40d9 (unmasked), db87's Arcane ATK, the
eny_0134 logs' food in de6a (0c14's: Kunst Tube on all but Alesh, 2026-11-18); Yvonne −23% in 5082 and
Ardelia's sheep ×1.407 in 791, both unmasked 2026-11-14), diagnosed in parallel (small
models first, the owner's call 2026-11-11); then the favourites' kit
leads (B8: the build offsets the log check
reports without an explanation (04d4's Snowshine ×0.96,
92b4's Liino ×1.031), and those it can't see (flat ATK buffs spread the
ratio: 4e36 / c3c7's Ardelia, set by hand; now `efsim zmdlogs fit-build`, still
to be bounded by the weapon's logged skill levels), 458b's Combustion ticks (Zhuang Fangyi's Sunderblade count in d774:
explained 2026-11-22, her ultimate's stop holds the strikes); Si's build in 9555 (found
2026-11-18: no attribute nodes, a fixture buildOverride; 0c14's Si and
f978's Ardelia too); logged presses with no damage of their own while the enemy is
there: Zhuang Fangyi's, Arcane's combo and Si's in 4bfc, 3aa6, 0c14),
3aa6's Stagger at 145.6 s (the replay has none), Xaihi's ultimate Amp in
b6aa 0.57 s after its logged cast (elsewhere 1.9–2.5 s), bdf2's Si combo
finisher ×1.456 (no stack count fits), 7e19's Crush landings unmatched (Endministrator
+46%),
bosses' own phases the logs show (Rhodagn's refill, test 100; the Abyss
boss's ×0.1 until its Stagger in c6d8: the fixture's stageFactors since 2026-11-26, read from the log, not simulated),
then B6 (Si's battle-skill entity and Arcane's and
Pogranichnik's ultimates ignore others' time stops: small), B9, B10.

## The tool's purpose: the favourites' rotations

**The tool's purpose: team rotations for the owner's favourites**
(Typhoeus, Arcane, Si, Gilberta, Liino, Estella, Laevatain, Rossi
(the owner, 2026-11-08); 6-stars P0 but Gilberta P2, the only limited
6-star with dupes (the owner, 2026-12-19: most 6-stars P0, none P5),
4- and 5-stars P5 unless the owner's account says otherwise; no swaps by
default, the owner's call 2026-10-25). The search's beams still disagree
by 4–14%: a score closer to the final damage (a cheap rollout, or a value
for what a state holds), then searches of the favourites' teams and a
report of the best rotations found. Ask the owner for their roster.
Damage distributions are in (design/damage.md "Damage distributions"); next
there: the mean of crit-triggered teams from one deterministic battle
with those buffs at their expected state (so the search ranks by it
and stays one battle), then `--percentile` from the distribution.

**The owner's team's logs** (2026-11-28, docs/journal/2026-11-28-03-estella-and-akekuri-logs-four-imports-a-stage-variant-s-rank.md):
ZMDLogs lists every battle with an operator in its profile (Estella 45, Akekuri 75, most before game 1.6); four
imported (8f32 Estella on Valiant, 1a77 and 8056 Akekuri with Si P0, f574 Akekuri on Hard 33's slugs). Estella 5 → 6
fights, Akekuri 2 → 5; no fight yet with Estella and Akekuri together on 1.6 tables, nor Estella on JET (one on Tower
24, waits on a data pin with towers 21–24: the "Patch update routine" below). In-game test 112 answered (2026-12-21:
Akekuri's flares count at full SP; 8056's first ultimate's missing grants are open, open-problems "Akekuri: her SP
grants"). Next: a Razorhorn log for Estella's
Lift half; the profiles again after the next data pin (towers 21 and 24 have 1.6+ Estella and Akekuri fights).

**Game 1.7 and Kay** (2026-12-01, docs/journal/2026-12-01-03-kay-s-pickups-none-again-the-owner-the-logs-show-no-detour-a.md):
`kay-pickups` defaults to `none` (the owner: snacks are rarely picked up at once; a detour pauses basic attacks), `all`
the upper bound (Typhoeus, Arcane, Liino, Kay +0.81% full energy, +3.39% from zero). A pickup as a choice with a cost
(a `drop` kit action, a `pickup` pseudo-action of D seconds beside the dodge's, a `pickup` event, a rule press and
cue): designed in docs/kit-batches/batch-5/chr_0040_sweetpie.md G1, not built; build it when test 115 gives a trip
under the break-even (three snacks: about 0.9 s full energy, 4 s from zero), or for a team whose controlled operator
deals less a second. Her weapons and battle skill in the rule runs are fine (journal): every battle skill salvages 3
(the list's cue `weapons below 1`); casting at one weapon thrown loses 8.3% ± 0.8. Done 2026-12-01
(docs/journal/2026-12-01-04-kay-s-combo-paths-by-distance-the-salvage-fix-applied-af7c-s.md): the combo's paths by
distance (a hit per path, kit assumption `kay-combo-path` `far` / `mid` / `near` as `KitSkill.jumps` with a `reading`;
the log check takes each cast's path from its landing) and the salvages judged when they run; the "below 2" exploit is
gone (−1.80% ± 0.79 across starts). Next: a rule search for her team (the list is a first one, not searched); 2ca3's
opening ultimates and its Sweet Deal instance counts from 35.8 s; 543f's 22.53 s bash tail (a 6 s stretch without
hits just under the away threshold); the path share off the field (her teleport 2–8 m, the enemy's size) if a log of
another enemy disagrees with `far`.

## Log check leads

**Several targets** (2026-12-01; docs/journal/2026-12-01-04-several-targets-the-one-sided-landings-ranked-kill-twins-and.md):
the four fights' one-sided landings ranked by cause in open-problems (hits on shielded slugs about 60 points of the
summed shares, one landing on two targets 21, twins fitting no state 23, a tail a twin kept 9.7). Fixed: kill twins
within a flush, a used cast's landing 1 ms on, a twin's landing its twin's, killing twins counted (row 14.3 → 9.0%).
Applied 2026-12-01: castsFromSpBuffs (f574 −27.4 → −15.7%, the row 9.0 → 6.1%). Done 2026-12-01
(docs/journal/2026-12-01-07-hard-33-s-shielded-slugs-si-s-artful-intent-carried-past-its.md): 6339's Si was the
10.35 s kill's purge of her Artful Intent, which her ink phantom carries (targets.ts carriedPastKill: 6339 −4.5 →
+0.2%, the row 6.1 → 5.0%); the shielded slugs' whole unlogged casts on a shielded target in the replay, replay
assumption shielded-targets `casts` (7b54's 2.67 / 2.90 s battle skills, its 36.84 s Laevatain combo), default
`none` while they offset 7b54's gated 47–48 s twins (row 5.0 → 5.8% under `casts`). Done 2026-12-02 (round 34,
docs/journal/2026-12-02-18-round-34-several-targets-yinglung-s-edge-in-the-slug-fights.md): `main-only` ruled out
(breaks 8 Si combos); 7b54's 47 s combo's 2 layers from a press after a carried death being no Initial Stroke (held
back for Si's kit: docs/tried/2026-12-02-si-death-linkline.diff, 7b54 plain 151 → 171, total 2.5 → −9.7%, an offset
undone; `casts` on top −11.4%); a unit read by its latest instance (9c6e per-hit 4.70 → 3.49%);
each target's hits against its HP (scripts/probes/targets/target-hp.ts). Done 2026-12-02 (round 35,
docs/journal/2026-12-02-22-round-35-several-targets-a-buff-s-applying-hit-camille-s.md): a buff's applying hit on the
target that had it (targets.ts appliedHitTargets: 7b54's 29.50 s Immobilization, then Laevatain's empowered 34.47 s
battle skill), shielded-targets `casts` the default, Camille's move no battle-skill cast (vesperwings-move-cast
`none`: 7b54's 31.89 s combo, 1 Edge layer with Jade Vessel); 7b54 plain 160 → 187, mismatch 36 → 19, −9.5 → +2.3%;
`zmdlogs targets` prints each target's damage against the fixture's severalTargets.hp. Dropped: the HP check inside
the greedy assignment (docs/tried/2026-12-02-hp-check-assignment.diff: sums nearer the HP, no verdict better). Next:
7b54's 48.06 s final (×1.328, a twin no state fits) and 25.77 s Inksoul burst (a shielded hit's Artful Intent); an
assignment that searches, judged by the second replay's statuses (9c6e's 79.85 s pair 398k / 340k against 370k each
with the HP as a tie-break); the Inksoul burst's record per target; 9c6e's 77.70 s Power Shot burst.

**Log check leads** (design/data.md "The log check's rule"; the report names
them, largest first): Stagger the log has that no logged hit explains
(4e5e: 68 over 53.2–55.4 s in three steps, two not whole numbers:
Solidification or Shatter?), Rossi's Wolven Blood max-stack bonus and combo Crit DMG lasting
0.5–2.5 s longer or shorter than the replay's (2026-11-22: her bleed keeps only ATK, its first
tick lacks its DMG Taken, its ticks follow the log's clock, her ultimate's crits come from
the logged Seething Blood extras: open-problems "Rossi: her bleed"), Typhoeus's hover through
her combo, Arcane's Solemn Phalanx WILL buffs, Camille's weapon ATK the
log stops listing, the replay's inflictions against the log's reactions
(one enemy replay instead of reactioncheck.ts's own; reaction levels
already come from the log where it shows them, and 4a64's Xaihi
battle-skill casts without logged hits still add inflictions), statuses and
landings the replay misses (Arcane's Final Strike in b6aa, 9555's casts);
458b's ×1.3 on Laevatain's `normal_skill_during_ult`; then tighten the
totals' bound (45%). The fallbacks in verified fixtures (~300) are the
work queue; a build fitter with structured `buildOverrides` instead of
hand fits in notes (done 2026-11-18: `efsim zmdlogs fit-build`; next: the
weapon level bounded by its logged skill levels from
WeaponBreakThroughTemplateTable, the older hand fits moved into
`buildOverrides`, weapon skill levels and artifice as candidates); the negative control on the unscaled replay; d9e5
(now a fight-wide ×1.12–1.20 on every operator from 4.4 s, not Arcane's);
whether mostly-assumed matches (Rossi in 4e5e) hold hit by hit.

**Logged crits no landing takes (2026-11-28,
[open-problems](open-problems.md#logged-crits-no-landing-takes-the-lost-lines-2026-11-28)):**
done: an unpinned landing takes the crit of the logged hit the check pairs
it with (`TimelineScenario.pairedCrits`, the replay made again once its
casts are settled), LOST 1027 → 6. The landings' own shared offsets
(2026-11-28, [open-problems](open-problems.md#trigger-made-landings-off-their-logged-hits-by-a-shared-offset-2026-11-28)):
Arcane's Final Strike lasers at 12, 16, 20, 24 frames (target_mark ticks at
once), Rossi's bleed ticks the placement joined to the tick before
(loggedJoinedTicks), the Combustion ticks from the log a reading
(`status-ticks` `logged`, mixed verdicts); Liino's volley no constant (her
projectiles' flight). Next: why each Combustion series' phase is off (its
application), Typhoeus's floating attack 5 lasers 19 frames after her
projectile's hit, the lasers' hold in a stop, Arcane's INT lasers 2 frames
late against a flushed cast event. Done 2026-11-28 (same-ms round): a ms
batch's order (Seething Blood's extra `now`, the projectiles' order, engine
assumption `status-hit-order`); Si's record's condition ruled out as the
cause of c3c7's over-count. Next there: Xaihi's P1 amp gate (CheckHp ≥ 100%
after the heal; no log records HP: a reading from the values?), Ardelia's
Dolly Rush Susceptibility end in c3c7 (48.68 s), 2fd9 43.68 s's Stagger bar
(1.25 under the log's), and the general `now` (docs/tried/2026-11-28-trigger-hits-at-once.diff:
six non-Rossi logs worse, read them hit by hit).

**Arcane's mismatches as one group (2026-11-18,
[open-problems](open-problems.md#arcanes-mismatches-as-one-group-2026-11-18)):**
908 → 866 (her lasers on the world's clock; buffs a chance path's hit
applies left to the log). Imprisonment's end and the INT lasers done
(2026-11-22: the seal's tick at duration − 0.5 s casts the explosion,
freezes don't hold it, the replay takes the logged end and the lasers'
logged start). Left there: the seal's own ±0.5 s where nothing holds it
(4d60 short, 1d91 / af7b long), seal_again's 0–1.1 s delay before the
lasers, e989's combo pressed before her own ultimate; the rest is teammates'
buffs (Liino's Medicant in 1d91, Camille's talent ATK in db87, Ardelia's
Susceptibility in af7b), Stagger and placement (db87's Laevatain ultimate
stop, fc63's shot count). In-game tests 4, 7, 30, 31, 51, 57 and
Akekuri's part of 62 decided by the logs (2026-11-18): the Corrosion
ramp, her talent-1 Susceptibility's 10 s, the finisher's Cluster Strike and
Akekuri's Link and P1 timer were already the engine's; two fixes
(Solemn Phalanx's INT Arts DMG on the Corrosion its infliction forms; her
second ultimate's own Amp, gone by her next basic attack). Left in 8915
after its stage: ×0.986 at 92–103 s and ×0.81–1.21 steps at 104–112 s.

## Kit values from the data

**Kit values from the data** (design/data.md "Kits and the game data"): fill
launch frames, applications and bonuses; SP of hitless skills as cast
triggers; the Typhoeus arrowrain `dataOverride` that hides dbae's
verified hits; Mi Fu's per-fixture factor (2fd9 / 99fb / de6a).

## Engine

**Engine:** slow-downs don't shift what's created between their cast and
their start (`shiftClock`'s caller in clock.ts); buffs' expiry and ticks
as scheduled items; `Modifier` with an attacker / defender side instead
of `SNAPSHOT_ZONES`; Solidification durations (in-game test 71);
Corrosion's time dilation and carry-over (test 4).

## Food

**Food:** a search over foods per operator; the importer setting a food
the log lists; in-game test 98 (DEF +x%'s formula item 1).

## Process

**Process:** a generated table of which mechanics are verified against
real data and which only against the engine's own reading (the in-game
tests' queue is at the top of in-game-tests.md: keep it current); shared
test helpers. Still open from setup: a `Result` schema,
`NOTICE` when MIT code is first copied.

**Game versions** (2026-12-01, journal
2026-12-01-01-data-per-game-version-1-6-logs-on-1-6-simulations-on-1-7.md):
1.6 keeps 84 development logs and the 13 hold-outs, 1.7 the three Kay logs.
1.6 retires once its logs are replaced (the owner refreshes the list at each
patch): data/README.md "Retiring a version" (the Zero Sanity stat fixture
re-checked on 1.7). Open: the 1.7 release window (2026-11-22 11:19 –
2026-11-25 21:38, +08) narrows as logs or the patch time come in; a log
inside it names `provenance.dataVersion`. The friction point left: a log
check's raw BuffData facts compiled into GameData
(docs/friction/2026-12-01-data-per-game-version.md point 2).

## Later

- Interactive search: drivers on the engine's stepping API that generate
  the action list on the fly, with a battle policy / evaluator exploring the
  tree of choices ([design.md](design/timeline.md#stepping-api)).
- **Account import** from the SKPORT capture extension
  ([player-data.md](player-data.md)), only once the system is verified and
  can find useful new team rotations (owner's call, 2026-10-18). Until then,
  fixtures use published, fully specified setups.
- Team-composition search with constraints (must-include / always-exclude
  operators, available weapons and gear).
- Web interface for browsing and comparing results.
- Rust implementation of the engine, validated against the same fixtures.
- **Patch update routine:** bump data submodule pins, re-run the data
  cross-check, review every fixture whose result changed (balance change vs
  bug), and record it in the journal. Document once the first update is done.
