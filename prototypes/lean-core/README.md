# The lean core: a measurement, not the engine

Round 87 asked what a lean core costs per landing on the same fight, giving the same hits. This folder is the
smallest prototype that answers it. Nothing in the repository imports it, no command or test runs it, and it is
pinned to the engine it was written against (commit 1ba36bd1): when a kit or an engine rule changes, it may stop
matching, and nobody has to fix it. Round 89's engine changes are in it too (a hit-stop on an operator's own clock, a
press's ring, a jump on the frame a hold starts, a Combustion's last tick on a burst's frame), and `match` and `rules`
agreed over 32 and 8 seeds then; the Rust port under `rust/` is still round 87's and doesn't read the new tables. The
numbers and what they mean:
[docs/design/timeline.md "A lean core, prototyped (round 87)"](../../docs/design/timeline.md#a-lean-core-prototyped-round-87).

| file | what |
|---|---|
| `compile.ts` | the kit compiler: a team's TimelineContext (the kits as they are, builds, panels, readings) → flat tables |
| `features.ts` | the kit features it supports; a team with another is refused, each feature named with its kit, trigger and field |
| `model.ts` | the tables' vocabulary: ids, opcodes, flags |
| `core.ts` | the kernel: one flat state block, a fight played in place, and the gates of a press |
| `match.ts` | the proof: the engine's run beside this one, landing by landing, and the end state |
| `run.ts` | the command (`--help` in its header) |

`node prototypes/lean-core/run.ts match --seeds 32` compares; `npx tsc -p prototypes/lean-core` typechecks (the
root's typecheck leaves the folder out; ESLint covers it with the probes' relaxed rules).
