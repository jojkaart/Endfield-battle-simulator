## 2026-12-01: Kay's pickups: none again (the owner), the logs show no detour, a pickup detour designed; her weapons and battle skill in the rule runs

**Goal:** the owner's note of 2026-12-01 ("It's quite rare that the snacks are picked up immediately. The player has to
go out of their way to pick them up. Often this means pausing basic attacks for that."): `kay-pickups` back to `none`,
what a pickup costs from the logs, a pickup as a choice with a cost; then the owner's three follow-ups on her weapons
(the combo needs one; the battle skill both salvages them and is strongest after three combos; its SP against a
teammate's). Base main at d7cf2c5.

**Done:**
- `kay-pickups` defaults to `none` again, `all` the upper bound (the reading's text, tests/kit-kay.test.ts, the
  examples' descriptions, test 114's answer, the gap report). Team numbers (team-ab --base d7cf2c5, 32 seeds; every
  other team's fight the same): Typhoeus, Arcane, Liino, Kay 70,412 → 69,843 (−0.81%) full energy, 70,185 → 67,883
  (−3.28%) from zero.
- The logs: in Kay's three 1.7 logs (af7c has no ultimate; 2ca3 one at 15.78 s, 543f one at 37.73 s; the replay's
  waffles at 64.30, 47.57 and 57.60 s) the controlled operator, Typhoeus throughout, shows no basic-attack gap after
  the snacks land or a waffle drops beyond his own casts' gaps (his median gap 0.3–0.7 s, an own combo's 1.2–2.2 s;
  2ca3's snacks land inside his own ultimate, 543f's beside his combo, the 543f waffle at his hover's end): no detour
  seen in 0 of 5, and no log records positions (scripts/probes/kay/pickup-gaps.ts). In-game test 115 (ready) asks
  how long a trip takes and how often it's taken.
- The break-even from the rule runs (scripts/probes/kay/pickup-value.ts, `all` against `none`, 32 seeds, 300 s): an SP
  from a pickup is worth 0.030 s of Typhoeus's basic attacks (64,000 a second as controlled) from a full-energy start,
  0.135 s from zero (88 / 80 pickup SP a run): three snacks pay for a trip under about 0.9 s (full) to 4 s (zero), a
  waffle under 0.3 to 1.35 s.
- A pickup as a choice with a cost, designed and not built (docs/kit-batches/batch-5/chr_0040_sweetpie.md G1): a
  `drop` kit action and pickups in the state, a `pickup` pseudo-action of D seconds beside the perfect dodge's (no
  existing action costs basic-attack time without damage: the dodge is forced by an attack, a swap is free), a
  `pickup` event that kit triggers listen to, a rule press and cue, the searches' legal actions. One trip for an
  ultimate's three snacks (thrown together; the owner's one detour). A touch salvage would be a drop of a thrown
  weapon whose pickup replaces the battle skill's salvage of it (the owner: you pick them up only if you don't mean to
  use her battle skill), never an extra.
- `zmdlogs replay --sp` threw on af7c ("can't go back from frame 0 to -30": a pre-fight press); its frames are sampled
  from 0 now (tests/sp-view.test.ts).
- Her weapons and battle skill in the rule runs (scripts/probes/kay/kay-weapons.ts, 5 seeds, 300 s, the example
  list): every one of her battle skills comes at 0 weapons in hand and salvages 3 (59 of 59 full energy, 60 of 60 from
  zero: the list's cue `weapons below 1`); 36 combos a run (cooldown 6 s), her combo off cooldown with no weapon 8.1 s
  (full) / 11.7 s (zero) of 300; battle skills a run: Typhoeus 21.6, Arcane 13.4, Kay 11.8, Liino 4.0 (from zero 22.0,
  12.8, 12.0, 3.8). A 3-salvage cast: its hits (leap 0.6 + bash 2.4 + 1 × 3 naives) and the forced Combustion, 66,000
  on average (Combustion about 16,000 of it); a 1-salvage cast would be 4.0 of 6.0 scale and no Combustion, about half.
  Casting it at one thrown weapon (`weapons below 3`) loses 8.26% ± 0.79 (fresh seeds, the objective across starts).
  No early cast for her infliction: none in the list, and the rule search scores whole fights, so the later value of
  the salvages is in every list's score. A 60 s beam search (`efsim search --single`) didn't finish in 45 min and was
  stopped (it held the test lock).
- A kit bug found on the way: pressing at two thrown (`below 2`: the third combo's weapon still in flight, or one in
  hand) gained +3.60% ± 1.21 full energy, −1.72% ± 0.98 from zero (+0.98% ± 0.77 across starts), and every such cast
  got three naives: salvage_1–3's `if` (weapons below 3) is the trigger's, judged at its event (the cast), not when the
  delayed salvage runs, so a cast with one weapon in hand salvages three. The fix (the condition on the actions;
  tests/kit-kay.test.ts 0 / 1 / 3 in hand → 3 / 2 / 0 naives, failing at the base) makes af7c and 543f worse (measure
  --logs: development plain 82.4 → 81.9%): af7c's 16.19 s combo landed on its jumped path (`combo_skill_projhit_2`,
  G3), which no kit hit lists, so the replay never threw that weapon and needs the cast-time condition to salvage three
  at 21.2 s as the log shows. Held back as docs/tried/2026-12-01-kay-salvage-at-run.diff until the jumped paths are in
  the kit (roadmap). Other kits' delayed triggers with a state `if` (Purrchena's combo listeners and giftboxes,
  Seraph's crystal heal) are judged at the event too: whether that's meant wasn't checked.

**Decisions:** stopped after the logs with a design note, as the brief allowed: the model spans the timeline, the kit
model and the rule driver and both searches, for a choice the break-even says is seldom worth it here (from a full
start a trip must cost under a second of Typhoeus's basic attacks). Test 115's trip length, or a team whose controlled
operator deals less a second, decides whether to build it. The snacks' and waffles' readings stay `none` / `all`.

**Checked:** `npm run smoke` pass; `snapshots:update`: tests/snapshots/kits.json only (Kay's digest), no log's verdicts
moved; premerge at the final commit (the lead's report has its result).
