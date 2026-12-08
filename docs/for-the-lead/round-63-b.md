# For the lead: round-63-b

Operator kits, after the gear damage-proc rule: what a status's own hit and a shattering Lift see of the
Solidification (round 63's two Estella fixes), so a kit with a condition on a status reads the order before it
adds a trigger for it.

```
@@@ CLAUDE.md
<<<<<<<
skill's damage (round 45: suit_phy01).
=======
skill's damage (round 45: suit_phy01). What a status's own hit sees of
its status is status.ts OWN_HIT_SEES (a Solidification's own hit: none,
so OBJ Razorhorn's DMG vs Solidified skips it; round 63), and a forced
Lift that Shatters deals its damage before the Shatter (landing.ts
landHit `shattering`: it sees the Solidification and not the Shatter's
beforeDamage triggers; round 63, 5 of 5 Estella combo Lifts).
>>>>>>>
```
