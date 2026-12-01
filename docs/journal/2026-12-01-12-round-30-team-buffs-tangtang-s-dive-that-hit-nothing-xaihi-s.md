## 2026-12-01: Round 30, team buffs: Tangtang's dive that hit nothing, Xaihi's crystal before the log

**Goal:** accuracy round 30's "team buffs and Arts readings the 1.7 logs list and the replay lacks" (Arcane, Tangtang,
Xaihi): 94e2's Tangtang (−6.6%), e30b's Xaihi Amp (−10.3% on Typhoeus), 2495's Nature at 45–53 s, c627's replay-only
battle-skill shots, test 33's Corrosion readings. Base main 13c7fd2, beside the Holds and Stages agents.

**Found:**
- **Tangtang's early rogue wave after a dive that hit nothing (six logs).** 94e2's "ultimate first hit ×17.5 the
  reading" at 38.32 s is the early rogue wave (700% against a stare tick's 40%), which the kit makes only after a dive
  by the controlled operator; no dive is logged. The game's listener (buff_chr_0027_tangtang_ultskill_buff) is
  abilityEvent 104 with decorate mask 1024 and its enemy check switched off (its abilityEvent 13 "deals damage"
  handler is disabled): a dive that hits nothing ends the stare. Six development logs have such a wave with no logged
  dive (2495, 7910, 94e2, 9c13, c627, c703; c703's carries the wave's Stagger 20), three log the dive (b7b3, c703 44.69
  and 129.29 s). The replay ran the stare on (stares and the plain wave replay-only) and placed the Riot Bringer
  Waterspouts as a battle skill: shots replay-only (c627's 61.2 s "cast gap", 94e2's 38.97 s), the spouts ×1.14–1.47
  low (no dmg_up_water_ult), and a Bonekrusha layer used up that the game kept (94e2's 43.76 s battle skill has two
  layers, ×1.176). The brief's will_susc lead was a misread: the replay applies it; the log lists will_dmg twice per
  application (an effects-0 twin lane).
- **Xaihi's crystal before the log (e30b).** Her Auxiliary Crystal Amp is listed on Arcane from 4.12 s (Arcane's Final
  Strike at 3.91 s) and on Typhoeus from 11.25 s, her combo (the crystal used up) at 10.58 s, her first battle-skill
  event at 14.96 s: she cast it before the log began. bb80 and c627 log the battle skill before their first Amp.
- **Test 33 (fc63's and e30b's Corrosion):** `window-reaction` `applied` over every log: e30b −9.3 → −19.6%, 9a80
  worse, fc63 mismatch 179 → 94, a hold-out much worse: not the default. e30b needs Cryst from its first touch and
  Nature from its second, both after the same kind of Corrosion; the first's window also had Xaihi's Cryst hit before
  the Corrosion, so "the window's first opener" is a candidate reading (open-problems, test 33's section).
- **2495's Nature at 45–53 s** stays after the fix (the log's Nature on the enemy before Arcane's 46.01 s touch, a
  non-Nature at 52.07 s): Tower 24's conversion after the Shatter is the first candidate, the Stages agent's question.

**Done:** packages/logs valuefirings.ts (a decorated-hit trigger's firing the log shows by its hit's value: the hit
under a skill's key whose value fits the trigger's multiplier over the key's lowest peer better than any skill hit's,
no logged decorated hit before it): the placement fires the trigger group there (logcasts.ts groupsOf `firedAt`;
choose: a fired group lands nothing before its firing, and its landings are measured from it in the world's time), the
replay makes the event (a log-driven step only that trigger runs on, replaysteps.ts `only`; the group's placed landings
pinned). The kit's Riot Bringer spouts are `detached` (Waterspout entities: a finisher no longer ends their cast in the
placement). castassembly.ts castsBeforeLogByNeeds (a kit buff listed from its owner, only applied by triggers needing a
buff one cast trigger of one skill applies, under names no other kit buff of the owner's has, before any cast of that
skill: cast before the log). tests/value-firings.test.ts.

**Measured** (`measure --base 13c7fd2`, the final code c4b9717): development plain 83.2 → 83.7%, mismatch 4.1 → 4.0%,
mean |damage error| 1.8 → 1.7%, as other kit hit 200 → 85; 6 better (2495 −6.3 → −4.5%, 94e2 mismatch 28 → 1 and −6.6 →
−6.0%, 9c13 −0.6 → +0.3%, c627 −4.5 → −0.7%, c703 −2.3 → −0.6% plain 661 → 699, e30b plain 140 → 175 −9.6 → −9.3%), 1
mixed (7910 plain +25, −1.2 → +1.7%: an offset undone, a replay-only cast gap that offset its spouts' late landings);
hold-out 1 worse (plain −15, assumed +12, fallback +3; mean |damage error| 7.4 → 7.4%, plain 73.3 → 73.2%; `--split
commits`: the placement part, logcasts.ts groupsOf / choose). The scoreboard (snapshots:update): development matched
93.2 → 93.4%, within 5% 46 → 47, |matched| 2.1 → 1.7%; all but the hold-outs plain 83.9 → 84.2%, mean |damage error|
1.8 → 1.7%, as other kit hit 259 → 144; Tangtang plain 66.7 → 73.5%, mismatch 8.4 → 6.3%, as other kit hit 129 → 14,
weighted by share 5.3 → 4.8%, own one-sided 14.0 → 8.6% (her mean |damage error| 5.3 → 6.3%: 2495's and 7910's
totals, offsets undone). team-ab: every team's own fight unchanged; smoke passed. Premerge first failed on a b7b3
regression (its first Riot Bringer spout read 44 ms before Arcane's logged dive: the "nothing before the firing" rule
now allows the log's grain, four frames), 7910's Liino@55.2 overlap back (it had joined her 51.65 s ultimate only
across a phantom stop of the early wave's: tests/logcasts-stops.test.ts) and skillTypes.ts missing the towers' stage
action types (failing at the base: listed as uninterpreted).

**After merging main** (the Stages and Holds rounds; snapshots:update against main's snapshots): development plain
83.1 → 83.6%, mismatch 4.1 → 3.9%, mean |damage error| 1.6 → 1.5%, within 5% 47 → 48, as other kit hit 200 → 85;
hold-out plain 73.5 → 73.3%, matched 85.7%, mismatch 11.4%, mean |damage error| 7.0% (unchanged but plain); all but
the hold-outs plain 83.8 → 84.1%, mean |damage error| 1.7 → 1.6%; Tangtang plain 65.4 → 72.4%, as other kit hit 129 →
14; 2495 −6.0 → −4.2%, c627 −4.7 → −1.0%, c703 plain 642 → 683.

**Decisions:** the dive is a log-driven event, not an inferred press: a press would land a dive the log doesn't show
and would fire every hit trigger. The first castsBeforeLogByNeeds fired on Arcane's Susceptibilities and Pogranichnik's
Fervent Morale (game buffs shared by several kit buffs: eight logs worse); a listing no other kit buff of the owner's
shares is its condition. 2495's total moved from −6.3 to −4.5% (a first measure, before the world-time anchor, showed
+1.1%: the misplaced battle skill offset the statuses' error); kept for the mechanism, plain +12.

**Dead ends:** `window-reaction` `applied` as the default (above). commit-hunks misplaced a hunk (the friction report).
