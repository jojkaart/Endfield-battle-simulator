## 2026-12-08: Round 63 B: Estella's Solidification and shattering Lift, Akekuri

Goal (round 63, agent B, base 2737b5a): Estella's matched-value bias (spread 2.75, three of six fights beyond
±2%) and Akekuri's one-sided landings, SP and energy: the owner's older team.

Found and fixed (both in the two OBJ Razorhorn fights, a27b and ad7f; docs/open-problems.md "Estella and Akekuri,
round 63"):

- **A Solidification's own hit sees no Solidification** (status.ts OWN_HIT_SEES `solidification`, `none`,
  ASSUMED): a27b's three Solidification hits by Estella fit exactly without Razorhorn's DMG vs Solidified (×0.84
  low with it). The status buff's DamageAction runs in its own on-start, as Breach's.
- **A forced Lift that Shatters deals its damage before the Shatter** (landing.ts landHit `shattering`, with
  recordStatus's new `physicalSide`): the Lift sees the Solidification and not the Shatter's beforeDamage triggers.
  Estella's five combo Lifts (the "half the ATK" of the Razorhorn section since 2026-11-14) fit 5 of 5 exactly with
  Razorhorn's DMG and without its ATK; the Shatter and the combo's hit keep the ATK. The data's order says the same
  (Estella's combo: Susceptibility, AirborneAction, then the DamageAction).

Both are engine rules where only Razorhorn's kit now reads them in the logs; a simulation of a team with Razorhorn
(or Yvonne's Freezing Point on her Solidifications) takes them too.

Measure against 2737b5a: development 2 better (a27b plain 205 → 211, mismatch 3 → 0; ad7f 286 → 288, 4 → 2), none
worse; hold-outs, verified, earlier and several targets unchanged; Estella's mean bias +0.63 → +0.25%, development
operator-fights beyond ±2% 27 → 26. team-ab against 2737b5a: every default team's own fight the same (the Estella
team's Estella wields wpn_lance_0011, no Razorhorn), so the team pages' numbers stand.

Left open: two Estella combos fit no Yinglung's Edge layer where the engine has 1 and 3 (a27b 63.63, ad7f 38.17 s;
her other 14 fit, Si's two in ad7f fit 3 from the same casts): pause, own-cast, H11 and expiry ruled out; the
detector's child layers (asChildBuff) with a re-made aura still possible, nothing the log shows. c4f3's −2.18% is
the known same-ms order with Chen Qianyu (assumed hits); a9d7 97.5–101.3 s is a team-wide factor inside
Pogranichnik's ultimate. Akekuri: one undecided replay-only burst (1a77), no TOPUP or short ultimate over her five
fights; 8056's flares at full SP stay with in-game test 112.

Process: status.ts is outside the brief's file list (one table row, committed alone and named in its message); the
landing.ts edits are two commits (recordStatus, landHit), each naming agents A and C.
