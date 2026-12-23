# For the lead: round-97-who-may-act

`combo-window-cooldown` defaults to `shut`; the openCombo `onCooldown` override and typhoeus-combo-kept are gone.

```
@@@ CLAUDE.md
<<<<<<<
opened only inside its combo's cooldown, from the kept gate windows,
GateWindow.ready / pressed, gatesview.ts cooldownStretches: a window
question over every log without a replay; `node
scripts/probes/timing/shut-presses.ts --from <ref> [--assume <id>=<r>]
[--list]`: the presses a reading turns shut, joined by GateRow.key,
=======
opened only inside its combo's cooldown, from the kept gate windows,
GateWindow.ready / pressed, gatesview.ts cooldownStretches: only
`--assume combo-window-cooldown=trigger` has any; `node
scripts/probes/timing/shut-presses.ts --from <ref> [--assume <id>=<r>]
[--list]`: the presses shut now and not under a reading (the old
`trigger` by default), joined by GateRow.key,
>>>>>>>
<<<<<<<
trigger, WindowTrace.fired; a combo trigger during the cooldown opens
the window: `combo-window-cooldown`, default `trigger`, round 47; a
=======
trigger, WindowTrace.fired; a combo trigger during the cooldown is
lost: `combo-window-cooldown`, default `shut`, round 97; a
>>>>>>>
<<<<<<<
(open-problems "Time gates" 9); combo-window-cooldown is the reading
with the largest team cost measured (round 57: `shut` −2 to −12%
sustained DPS, shut presses 20 → 67); the logs decide it for `shut`
(round 94: scripts/probes/timing/cooldown-triggers-report.ts; the
default still `trigger` until the examples' lists move with it). A kit
=======
(open-problems "Time gates" 9), which is lost since round 97
(combo-window-cooldown `shut`, decided by the logs in round 94:
scripts/probes/timing/cooldown-triggers-report.ts). A kit
>>>>>>>
<<<<<<<
JSON is @efsim/data `rawKitFile(id)`. A window opener whose game behaviour
inside the cooldown differs from the engine's combo-window-cooldown
reading takes openCombo `onCooldown` under a kit assumption of its own
(TriggerAction.reading), never a branch on the operator in the engine
(round 53: Typhoeus's typhoeus-combo-kept, in-game test 127); a new kit
=======
JSON is @efsim/data `rawKitFile(id)`. A new kit
>>>>>>>
```
