## 2026-12-02: Round 33: Typhoeus, her 5th shot's hit-stop and Xaihi's ultimate at its stop's end

**Goal:** round 33's Typhoeus lead (docs/open-problems.md "Typhoeus: her mismatches…"): (1) Hovering ATK listed
on the 5th shot's burst where the replay's hover had ended (8 bursts), (2) bb80's knife-edge hover, never a bb80 fix.
Base main eb6ed78, beside the stages and Arcane agents; main (Arcane's merge) merged before the final snapshots.

**Found:**
- **The 5th arrow has a hit-stop**, the only one of her shots: floating_attack5_01_projhit creates
  buff_chr_0034_typhoea_normal_skill_hitstop when she's controlled, a 0.35 s layer-0 TimeDilationAction at ×0.135
  on its source and target (7.6 frames held: `efsim gamedata curve`). The logs (scripts/probes/typhoeus/fifth-shot-hitstop.ts,
  44 5th shots): shots 1–4 come 0.63 s apart (held attack), the 5th's arrow 0.78–0.98 s after the 4th's with its
  burst 0.60–0.72 s later, or 1.15–1.32 s after it with its burst 0.25–0.35 s later; the burst is 1.47–1.63 s after
  the 4th's arrow wherever the 5th's is logged, and so is the hover's last listing. Every earlier probe anchored on the
  5th arrow's ms and saw "a varying 0.03–0.7 s": the arrow's ms is what varies, logged anywhere inside the hit-stop.
  Ruled out on the way: a world pause (her Barrage Array keeps its phase; one tick inside the hit-stop is unlogged).
- **bb80's knife edge is Xaihi's ultimate.** Her hitless ultimate event at 20.255 s was read as her press because no
  other's hit came within 1.4 s of log time after it; Arcane's ultimate stop (20.37–21.93 s) held them, the team
  resuming at 21.937 s, 0.12 s of world time after the event. Read as her press, 1.6 s of world time passed without a
  hit by anyone and her Cryo burst (due 18.93 s) landed replay-only where the log has it at 21.937 s; read at her
  stop's end (18.76–20.26 s) the burst lands at 22.00 s and Typhoeus's idle hover lasts to 23.7 s: no shot that hit
  nothing, her shots 1–4 as logged.

**Done:** the kit: end_5 at frame 15 + 8 when controlled (off-field 15: no hit-stop), the 5th burst's enemyDelay 18;
logcasts.ts `delayedStarts` (after inTurn): a cast's start from its delayed landing where that is more than 100 ms
earlier than its first landing's (a log ms never precedes what it logs; only Typhoeus's bursts are delayed landings);
ultimateevent.ts `ultimateEventRead`: the stop a start at the event would make counted in world time (other operators'
stops after the event left out). Tests in tests/buffreplay-typhoeus.test.ts (fc63 15.28 / 46.82 s, bb80), failing at
the base (verify-at).

**Measured** (`--split commits --base eb6ed78`): the kit's hover end: bdf2 (verified) plain 157 → 159, −0.7 → −0.1%,
9090, e30b better, bb80 and d7fb mixed, fc63 +3.3 → +3.8% (its bursts now read with Hovering ATK, ×1.11–1.13 each,
exact; the fight's surplus is its 87.8–110 s Corrosion, test 33: an offset undone), af7c −1 (a fast case, fixed by
delayedStarts); hold-outs 1 better, 1 worse. delayedStarts: 9090, af7c, fc63 better, one hold-out better; 9c6e
(several targets) per-hit 3.69 → 4.70%, damage −1.2 → +4.7%: its 52.80 s bursts now plain on both slugs, four of
Arcane's and Ardelia's 77–79 s hits assumed (Arcane's arts_taken), the second slug's totals; at 40 ms a shot 1–4 moved
by its burst's 0.30 s (grain), hence 100 ms. The event read: d774 +17, bb80 +6, 5082 +2 (Xaihi, Yvonne), 79cc +1
(Laevatain: at her stop's end in every log), 8555 −2 (Laevatain's read the same way; its Link stack at 25.93 s);
**two hold-outs worse (plain −7, mismatch +15, aggregates only)**: kept, as the reads it makes match the known
per-operator patterns (Xaihi b6aa, Laevatain every log) and bb80's burst decides it; the cost is named here.
Scoreboard (snapshots:update, docs/accuracy.md): verified plain 78.6 → 78.9%, |damage error| 1.5 → 1.4%;
development plain 85.9% (matched 94.0 → 94.1%), mismatch 3.7%, 1.4%; earlier plain 86.4 → 86.6%, 1.2 → 1.1%; several
targets plain 77.3 → 77.2%, mismatch 10.8 → 10.6%, 4.3 → 5.0% (9c6e); all but the hold-outs plain 85.6 → 85.7%,
|damage error| 1.5 → 1.6% (9c6e, fc63); hold-outs plain 76.0%, matched 87.0 → 86.9%, mismatch 10.2 → 10.3%, 6.8%
(1 better, 3 worse, 1 other). team-ab (against eb6ed78, 32 seeds): Typhoeus's team full −0.99% (58,178 → 57,604,
sd 1,916), zero +2.99% (56,659 → 58,351, sd 2,599), within one sd; the other team unchanged. smoke: the three Typhoeus
examples moved (snapshots regenerated), the rest passed. tests/replayrecord.test.ts's 5082 holds --why line moved to
the 22.53 s instance (Xaihi's ultimate read at its stop's end).

**Left:** the hit-stop holds her next press too (the next grounded attack 1.51–1.76 s after an early-logged arrow,
1.25–1.54 s after a late one), which the kit can't say (no kit action holds its own operator's clock): simulations play
her follow-up 8 frames early; the Barrage Array tick the log drops inside the hit-stop; the basic chain after a combo
by value; 543f's Suffering's End. Arcane's round notes 00ae's 64.83 s same-ms order (her Nature before Typhoeus's
consuming shot): not touched here (open-problems item 4's ms-order case).
