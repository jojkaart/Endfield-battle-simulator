## 2026-12-02: Round 31: Liino's own damage error ranked; her finale inside Cosmovoice, a beat flushed with her ultimate, a volley cut at the stance's end

**Goal:** accuracy round 31's Liino lead (base 63aa0c0): rank her own damage error (docs/accuracy.md "By operator":
28 fights, mean 17.4%, the largest of any operator, one-sided 16.3%) by fight and cause and fix what has a mechanism.

**Ranked** (docs/open-problems.md "Liino's own damage error", round 31): 8bca's +318.7% is 11.4 of the 17.4 points,
and its matched part is one hit, her bomb at Hard 11's break taken ×1 where the log has ×0.1 (the stages question:
the phase ending at the replay's own break, noted for the lead). The rest is one-sided: replay-only beats (+206
points summed over the fights: the reach, follower-reach), the opening (her stance pressed before the fight's first
logged hit: projectiles +69, the first volley; 5 of 12 such volley ticks landed against 110 of 120 after it),
log-only twins of the song's and the timer's clocks. Her matched parts are within ±1.5% but where teammates' kits
are off (9c13, 2495: Tangtang's spout susceptibility, Sweet Deal's layers).

**Fixed:**
- castassembly.ts withLoggedCasts (a may-touch file, one function): a hitless event of a ticked skill at the very ms
  of its operator's ultimate event logged at that ultimate's stop's end starts a frame before the placed ultimate
  (the log flushed both there): af7c 49.16 s's Vocalist beat was made as a battle-skill press after the ultimate
  had ended the stance (six projectiles and a volley the log never shows; 4bfc 55.27 s read the same way now).
- Her finale lands inside Cosmovoice: the stance's aura is the ultimate's clip 77–527, the finale launched at 508.
  Every logged finale lists it (9 in 8 logs, scripts/probes/liino/finale-cosmovoice.ts); where the replay's own
  clock had ended it (2de9, 9090, 9c6e, 2ca3: ×1.37–1.66 low) the landing gives kit buff cosmovoice_at_finale (the
  same ATK and Amp, 5 frames, no game buff, no category). Two dead ends on the way, both caught only by a full
  measure: re-applying cosmovoice_amp / _atk themselves made the ultimate a hit applying
  buff_chr_0035_liino_atkup (castsBeforeLogByNeeds lost af7b's pre-fight stance, 596 → 239 plain; the short
  instances became hold clocks, 4d60 986 → 560), and an amp-category buff fired her usp02 set's team DMG again
  (9090, 115 hits).
- A volley still to launch ends with her Vocalist Stance (its launchers are child buffs of the volley timer, which
  ends with the stance's action; 4d60 154.13 s, its tick 24 frames before her ultimate).

**Measured** (against 63aa0c0, the final code): development 4 better (2ca3 3.3 → 3.1%, 2de9 plain 492 → 494, 8bca
2.9 → 2.8%, 9090 plain 1041 → 1042), 2 worse (af7c −1.8 → −2.2%: an offset undone, its replay-only projectiles
had covered a log-only burst; 4360 0.0 → −0.1%), several targets 9c6e plain 312 → 314, hold-outs 1 better, none
worse. team-ab: typhoeus-arcane-liino-perlica −0.01% (full), −0.00% (zero). Smoke passed. The scoreboard (snapshots:update
at the merge with main d90cc3a): Liino's mean |own damage error| 17.4 → 16.4%, median 3.0 → 2.8%, weighted by
share 9.0 → 8.2%, without stage fights 6.2 → 5.2%, own one-sided 16.3 → 15.5%, plain 81.7 → 81.9%; several targets
plain 77.1 → 77.3%, |damage error| 4.4 → 4.3%; the other groups unchanged.

**Held back for the lead** (enginecheck.ts and the readings' registry were not this agent's files):
docs/tried/2026-12-02-follower-landings-from-log.diff (a replay-only landing of a followsControlled hit left out
of the totals, the log deciding its reach: development 9 better, 2 worse by offsets, mean 1.5 → 1.4%, hold-outs one
each way; it fits the log by construction) and docs/tried/2026-11-27-opening-away.diff re-measured (now 7b54
2.7 → −15.3%: stays held back).
