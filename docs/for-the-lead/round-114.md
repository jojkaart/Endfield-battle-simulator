# For the lead: round-114

"Code layout", `packages/lean`: the command's list gains `random` and `same`, and the speed probe is `lean.ts speed` now.

```
@@@ CLAUDE.md
<<<<<<<
  scripts/lean.ts match|builds|census|models|speed|build|lint` (a change of
  the kit compiler that is to change nothing: `models --against <base>
  --lists 200`, every model, name and refusal the same text; round 109); `npm run lint`
=======
  scripts/lean.ts match|builds|random|census|models|same|speed|break|build|lint`
  (a change of the kit compiler that is to change nothing: `models --against
  <base> --lists 200`, every model, name and refusal the same text; round
  109; of the core or the player: `same --against <base>`, every landing and
  press; does a test hold this rule: `break`; round 114); `npm run lint`
>>>>>>>
<<<<<<<
  scripts/probes/speed/lean-cost.ts under the lock, a run and a landing
  (round 100). An engine rule changed while
=======
  `node scripts/lean.ts speed --against <ref>` under the lock, a run and a
  landing (round 114). An engine rule changed while
>>>>>>>
```
