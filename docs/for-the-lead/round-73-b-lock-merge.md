# For the lead: round-73-b-lock-merge

"Correctness", the verify-at sentence: a test that fails at the base is now
typechecked there too, and an option or member the base's types lack turns
the verdict into "can't run there" (round 73, the round-72-lock-queue report
point 2).

```
@@@ CLAUDE.md
<<<<<<<
go along from the tree; what the base still lacks is named, round 72). A build offset:
=======
go along from the tree; what the base still lacks is named, round 72; a
failure there is checked against the test's type check at the base: an
option or member the base's types lack is named, exit 2, round 73). A build offset:
>>>>>>>
```
