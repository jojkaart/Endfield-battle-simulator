# For the lead: round-111-rollouts

The guided search's rollouts play on the lean core, and the old engine's
are deleted with the probe that asked them more (docs/design/rules.md
"Rollouts on the lean core" names its last commit).

What still runs on the old engine, in "Code layout":

```
@@@ CLAUDE.md
<<<<<<<
  naming what it lacks; what a kept list misses and the rollouts are still
  the old engine's; a table of `diagnose` or of `rules --contribution`
=======
  naming what it lacks; what a kept list misses is still
  the old engine's; a table of `diagnose` or of `rules --contribution`
>>>>>>>
```

The deleted probe, in "Correctness" after `--rollouts`:

```
@@@ CLAUDE.md
<<<<<<<
nothing; docs/design/rules.md "Rollouts from the list's own fight"), and
what a list does wrong, by rule and cue: `node
scripts/probes/planning/rollouts.ts collect|report|explain|improve`; search
a list under
=======
nothing; docs/design/rules.md "Rollouts from the list's own fight"; a
change to which decisions they try is measured with `node
scripts/probes/planning/rollout-draws.ts`, never by whole searches, which
chance decides); search
a list under
>>>>>>>
```
