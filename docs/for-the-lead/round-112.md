# For the lead: round-112

The "Reviews" paragraph names the new script (docs/review.md step 4 has it):

```
@@@ CLAUDE.md
<<<<<<<
their code reviewed by another before the final premerge. A brief says
=======
their code reviewed by another before the final premerge. Would a test
notice a rule broken? `node scripts/faults.ts <faults file> -- <test
files>` (edit.ts blocks, each alone in a copy; the core's Rust: `node
scripts/lean.ts break`), before a new mechanism's review. A brief says
>>>>>>>
```
