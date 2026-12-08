# For the lead: round-64-c

Round 64's agent C (the log views). Apply with `node scripts/edit.ts docs/for-the-lead/round-64-c.md`, then `git rm`
this file.

The Correctness paragraph's whiff sentence: a replay-only row now says how its hit fared in the skill's other casts
(the round-63-laevatain-wulfgard report point 3).

```
@@@ CLAUDE.md
<<<<<<<
landing's own effects and the verdict (onesided.ts ownEffects). The
=======
landing's own effects and the verdict (onesided.ts ownEffects), and the
same hit in the skill's other casts of the fight (OneSided.siblings,
`--json`'s `siblings`: "other casts: 3 of 5 land it" tells a miss of
this cast from a kit or path error). The
>>>>>>>
```

The kept-records sentence of the diagnosis views: two more views read measure's kept records (the
round-62-views-kit-checks report points 2 and 4).

```
@@@ CLAUDE.md
<<<<<<<
placed from, flagged when not its own hits'; `--kept-from <ref>` here, in `gates`
and in `decisions` (round 60): that commit's kept records, nothing replayed, no
=======
placed from, flagged when not its own hits'; `--kept-from <ref>` here, in `gates`,
in `decisions` (round 60), in `totals --all --by event` (its matched error,
MeasuredRecords.matched) and in `hits --layers` (its "kit k", MeasuredRecords.kitWindows;
round 64): that commit's kept records, nothing replayed, no
>>>>>>>
```

The counterfactuals view: pairs (the round-63-estella-akekuri report point 1).

```
@@@ CLAUDE.md
<<<<<<<
<trigger>` per firing), `counterfactuals <fixture> --from s --to s` (which
counterfactual explains a window's off hits), `record <fixture>` (a
=======
<trigger>` per firing), `counterfactuals <fixture> --from s --to s` (which
counterfactual explains a window's off hits; `--pairs`: two singles composed,
for a residual of one buff on and another off, round 64), `record <fixture>` (a
>>>>>>>
```

The layers view: the casts that fed each layer (the round-63-estella-akekuri report point 3).

```
@@@ CLAUDE.md
<<<<<<<
buff: the log's count, the replay's, the value's; `--by-cast`: per
consuming cast; "listing n": read from the listing, "kit k": the
=======
buff: the log's count, the replay's, the value's; `--by-cast`: per
consuming cast, `--sources` each layer's applying step, age and end;
"listing n": read from the listing, "kit k": the
>>>>>>>
```

The shared test builders: a kit-buff modifier matched by owner and id (the round-63-estella-akekuri report point 5).

```
@@@ CLAUDE.md
<<<<<<<
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a combo window's timing without its record
=======
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a landing's kit-buff modifier by kitBuffKey's
spec, its owner checked: tests/helpers/landings.ts hasKitBuff / kitBuffValue,
never `kitBuff?.id` alone; a combo window's timing without its record
>>>>>>>
```
