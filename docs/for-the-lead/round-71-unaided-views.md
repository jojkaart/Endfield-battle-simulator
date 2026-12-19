# For the lead: round-71-unaided-views

Agent C of friction round 71 (the unaided views and records, the teammate
steps). Three additions to CLAUDE.md's `zmdlogs unaided` paragraph: the
view's new state options (`--at-hits`, `--element`; the stack probe's
last options), `--replay` beside `--kept-from`, and the teammate
invariant test, which a change to the teammate model or to a shared
replay function that merges states must keep passing (round 71: a merge
by object identity had doubled every teammate's chain for three rounds).
The teammate-steps probe's `--compare` goes with its sentence.

```
@@@ CLAUDE.md
<<<<<<<
<owner:trigger>` (unaidedstate.ts; a new state question reads
unaidedRun `atPress`, never a record field of its own; round 70); a
teammate-model change (timeline/teammates.ts: engine assumptions
=======
<owner:trigger>`, the stack at each hit of a regex `--at-hits <re>`,
an element's statuses at each press `--element <el>` (unaidedstate.ts; a
new state question reads unaidedRun `atPress` or `afterPress`, never a
record field of its own; round 70, round 71); `--kept-from <ref>
--replay <ids>`: those fights at this code, the rest the ref's kept
runs (a change that reaches only them, round 71); per skill the failed
part of `available` (UnaidedPress.unavailable); one pending teammate
auto per operator in every state (tests/teammate-invariants.test.ts,
tests/helpers/state.ts pendingAutos; round 71: withCastBeforeLog's merge
had doubled every teammate's chain since round 68); a
teammate-model change (timeline/teammates.ts: engine assumptions
>>>>>>>
<<<<<<<
per reading, `--log-timing` the log's first-step delays; round 67: a
share of free time hid +41.8% steps); which view
=======
per reading, `--log-timing` the log's first-step delays, `--from
<after.jsonl> --compare <before.jsonl>` two codes' rows before → after
and the fights that moved; round 67: a share of free time hid +41.8%
steps); which view
>>>>>>>
```

measuredrecords.ts compareUnaided was inlined into measure.ts after the
merge of agent A's split (measure now calls unaidedab.ts unaidedAb
itself); the lead's round-start paragraph cites it:

```
@@@ CLAUDE.md
<<<<<<<
part by fight, operator and held combos (measuredrecords.ts
compareUnaided; an unaided-only run a short job, round 70);
=======
part by fight, operator and held combos (unaidedab.ts unaidedAb, the
view's `--against` pairing too, round 71; an unaided-only run a short
job, round 70, priced by its kept seconds, `zmdlogs list --costs
--unaided`);
>>>>>>>
```
