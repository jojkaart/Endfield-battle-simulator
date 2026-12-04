## 2026-12-04: Round 43 resources: the replay's SP and ultimate energy against the logged casts, Arcane's bar after Gloompurge Arcana

**Goal.** Round 43, agent "resources" (base 7a4a1cb, beside the operator-bias and cast-length agents): do the
engine's resource rules allow the casts players made, and no more? A rule that gives too little keeps a simulated
team from what players cast; one that gives too much lets it cast more often than the game. First a measure per
operator over the development logs, then the largest lacks by mechanism, then the upper bound.

**Done.**
- **The measure.** BuffReplay.ultimates (buffreplay.ts ultimateEnergies): each made ultimate's bar at the press, the
  overflow a full bar lost since its operator's previous ultimate, and the gain by source (`sp` the team's 0.065 per
  natural SP, `hits`, `kit:<trigger>`) from the state's energyGained. `efsim zmdlogs resources <fixture…|--all>`
  (resourcesview.ts): the TOPUP casts per caster and skill kind, the SP income by source, a row per operator (later
  ultimates, short, lacked, least and median ratio of bar plus overflow over the cost, first ultimates apart), the
  short presses, the energy SKIPs and forced casts; `--json` a record per fight. Snapshot keys `energy short` /
  `energy short casts` (describing: accuracy.ts isDescribingKey) and measure's "Ultimate energy the replay lacked"
  line beside the SP one, hold-outs as sums. The probe scripts/probes/resources/ultimates.ts gives one log's detail.
- **Arcane's bar after her second ultimate** (chr_0032_lizhiyan.json `ult2_ends_arcana`): ultimate_skill2's
  FinishBuffAdvanced (finishAll) at frames 0–3 ends buff_chr_0032_lizhiyan_ultimate_skill_listener and its layer, so
  the cast ends Gloompurge Arcana and its energy block; the kit kept the window 10 s, so her gains after the cast
  were lost. fc63's 82.57 s ultimate 56.6 → 100.4 of 100, 6a02's 74.50 s 66.2 → 104.1. In-game test 32 is answered
  by it. tests/resources-arcane.test.ts pins fc63's.

**Numbers.** `zmdlogs resources --all` (100 development fights): later ultimates short 22 / 222 by 672 energy → 13
by 475; Arcane 11 → 2. SP unchanged: 17 TOPUP casts, 290 SP in 11 fights. Measure at 4ad0d94 against 7a4a1cb: no
log's verdicts moved in any group; the energy line (new key, so from 0): development 7 logs / 13 casts / 474,
hold-outs 3 logs / 6 casts / 300. The Arcane commit alone (b7c3263 against 4220696): no verdict moved; energy short development 14
logs / 21 casts / 641 → 7 / 13 / 474, earlier 1 / 1 / 30 → 0, hold-outs 6 logs / 10 casts / 405 → 3 / 6 / 300. team-ab
(the two Arcane teams moved): estella-si-akekuri-arcane sustained +2.25% (full energy) / +3.93% (zero), Arcane's
share 7.0 → 7.8% / 7.5 → 6.9% at seed 1001; typhoeus-arcane-liino-perlica +0.65% / −0.79% (within one sd), its bot
at full energy −8.09% (the bot's own rotation over Arcane's earlier refill; not looked into further); the scenarios' fixed
60 s timelines +0.00%. smoke passed.

**Decisions.**
- A lack counts only at a later ultimate: a first one's start bar is unknown (132 of 327 first ultimates short,
  many pressed at 0 in the first seconds: players start with energy). The upper bound reads the later presses too:
  a first press's ratio bounds nothing while the start is unknown.
- The ratio adds the overflow a full bar lost: a press long after full reads above 1 rather than capped at 1.
- The helpers (energyLack, laterUltimate, ENERGY_LACK_MARGIN 0.5) live beside BuffReplay in buffreplay.ts, so
  snapshotentry.ts and the view read one definition without an import cycle.

**Open.** open-problems "Resources": the Si boss's revival (3f78, 4a64: the whole team short after the ~21 s gap;
the boss's files not fetched), f00d's Laevatain inside Twilight's block, 2ffa's Endministrator (placement),
Wulfgard's least ratio 1.18 (six presses), the start bar and Tower 19's max-energy start (text only, unread). The
team rate is ruled out as generally off: most operators' least ratio is 1.00–1.05.

**Dead ends and problems.** `zmdlogs resources --all` replays every fight (about 40 min under the lock's queue); a
run started before the kit change was stopped and run again at HEAD. The boss's data needs a network fetch, which
this round had none of.
