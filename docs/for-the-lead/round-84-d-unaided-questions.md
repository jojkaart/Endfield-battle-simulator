# For the lead: round-84-d-unaided-questions

Round 84 D's new `zmdlogs unaided` options and the two probes they replaced
(scripts/probes/unaided/skill-counts.ts, late-openers.ts), in CLAUDE.md's
diagnosis views; the modifier census and the teammate rows beside their
commands.

The census paragraph (Correctness): one operator from a whole run's rows.

```
@@@ CLAUDE.md
<<<<<<<
`node scripts/probes/unaided/modifier-census.ts` (under the lock, `--rows`;
`--from` re-prints).
=======
`node scripts/probes/unaided/modifier-census.ts` (under the lock, `--rows
<an absolute path>`; `--from` re-prints, one operator's too: `--operator`,
round 84).
>>>>>>>
```

The `zmdlogs unaided` paragraph (Diagnosis views): the options, the first
question first.

```
@@@ CLAUDE.md
<<<<<<<
the gates (unaidedab.ts UnaidedAb; round 70); `--windows <op>` on one
=======
the gates (unaidedab.ts UnaidedAb; round 70) and, there and under
`--against <ref>`, the landings only one side has, "past the fight's end"
marked (unaidedbyhit.ts runLandingMoves, round 84); fewer hits or weaker
hits, the first question of any deficit: `--by-hit [--operator <op>]` (the
gap split exactly in count, value and the check's own error, per operator
and per skill and hit; UnaidedRun.byHit; round 84); `--windows <op>|all
--summary`: whether the shut windows' opener came late, another first or
never (UnaidedPress.simOpener; round 84); `--stagger`: the Stagger bar per
press against the log's; a queue-held press says whether the check pressed
past the same icon (UnaidedPress.ahead; round 84); `--windows <op>` on one
>>>>>>>
<<<<<<<
`--chain-pairs [--through-skill]`, two commits' kept runs side by side:
=======
`--chain-pairs [--through-skill]` (`--offsets`: by the frames from the
window's first, per operator and step), two commits' kept runs side by side:
>>>>>>>
<<<<<<<
<after.jsonl> --compare <before.jsonl>` two codes' rows before → after
and the fights that moved;
=======
<after.jsonl> --compare <before.jsonl>` two codes' rows before → after
and the fights that moved, the model's share from its steps with a hit
(landedSteps, round 84); the rows' other tables, `node
scripts/probes/teammates/step-value.ts <rows> [--pace] [--runs]
[--consistency] [--by-length] [--operator <op>]`;
>>>>>>>
```
