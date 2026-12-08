## 2026-12-08: Round 61 A: Liino's soundwave reach and her Medicant layers

**Goal.** Liino's row (31 fights, |damage error| 8.1%, own one-sided 14.4%, bias −0.0%): split her one-sided
landings by kind, decide whether her weapon's Medicant layers are an export gap or a kit error, fix what a
simulation reads.

**Found.** The layers are a kit error, not a gap: the listing's count is the damage's on 10,474 of 10,573 clean
teammate hits (scripts/probes/liino/medicant-layers.ts). Each Vocalist tick and Cosmovoice beat is a soundwave
projectile whose SkillData heals the operator it hits, and the kit healed every teammate at every tick: the replay
gave the other teammates 3.76 layers in Vocalist where the damage has 2.25. The log's sinces
(scripts/probes/liino/soundwave-reach.ts) show the controlled operator reached at 0.73 of the ticks, the others at
0.38. Her one-sided landings are the beats' and volleys' reach and placement (beats no cast 4.28, volleys no cast
1.58, twins, the opening's unlogged projectiles, finale tails): positions and placement, log-only; the beats' reach
is follower-reach already. docs/open-problems.md "Liino: her one-sided landings and her Medicant layers".

**Done.** Kit assumption liino-soundwave-reach (default `logged`: one roll per soundwave, everyone 0.39, the
controlled operator alone 0.34, nobody 0.27; `team` the old kit). The beats' heals moved from their hits to trigger
actions (first_beat_heal for the first). The log check takes each tick's outcome from the listing (choices.ts
reachChoices; a log listing no Medicant, 1d91, rolls). The rolls alone give the damage's layer means (Vocalist:
controlled 3.53 against 3.53, the others 2.07 against 2.23; Cosmovoice others 3.69 against 3.30). tests/kit-liino.test.ts (the shares over 100 seeds) and
tests/kit-liino-reach.test.ts.

**Measured** (measure --base 9ddd7e3): development plain 87.4% → 87.2%, mismatch 2.5% → 2.7%, |damage error| 0.8%
unchanged, bias beyond ±2% 30 → 28 (Ardelia +0.85% → +0.38%); hold-outs unchanged (one worse, aggregates). Most of
the plain loss is 1d91 (354 → 295 plain, its damage error 2.4% → 1.0%): with no listing its layers roll and can't
match hit by hit. af7c and 9c6e moved through the hidden holds and the beats' placement, log-only. Kept: the
simulation read about 1.5 layers too many on every teammate. team-ab: typhoeus-arcane-liino-kay −0.65% ± 0.03,
typhoeus-arcane-liino-perlica −0.61% ± 0.03 on the objective; four example snapshots moved (snapshots:update).

**Dead ends.** The choose in the ultimate's cast trigger broke the kit's SkillData duration check (a cast trigger
with a choose is left out of it), so the first beat's heal is a trigger of its own. Rolls alone (no log decision)
measured development plain 87.1%.
