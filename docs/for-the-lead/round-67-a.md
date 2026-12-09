# For the lead: round-67-a

The fixture-pauses sentence of "Correctness": the unaided simulation now applies a fixture's pauses too (round 67:
2ca3's 3.64 s pause had made its unaided total −67.9%), and the check's hidden holds on request.

```
@@@ CLAUDE.md
<<<<<<<
fixture's `pauses` with its evidence (docs/design/data.md). After a fixture move,
=======
fixture's `pauses` with its evidence (docs/design/data.md); the unaided
simulation applies it too (unaided.ts stepTo; `zmdlogs unaided --holds
none|pauses|hidden[,…]`: `hidden` adds the check's hidden holds, a
simulation's error they explain; round 67: about 1 point). After a fixture move,
>>>>>>>
```
