## 2026-12-21: Round 84 D: the unaided simulation's questions from kept runs

**Goal.** Friction round 84, agent D: nine points of the round-74 reports
(a-teammates 1, 2, 4; b-stagger 1, 3; c-typhoeus-signs 2, 3; d-si-rossi 1,
2), tools for the next accuracy round's question: why the unaided
simulation of the logs comes out about 25% low.

**Done** (one commit a point; options of `efsim zmdlogs unaided` but for
the last two):
- `--by-hit`: the gap split exactly in count, value and the check's own
  error, per operator and per skill and hit. Every UnaidedRun carries its
  hits (UnaidedRun.byHit, unaidedbyhit.ts: a frame and a value a landing),
  so kept runs answer in seconds. scripts/probes/unaided/skill-counts.ts
  is gone.
- A queue-held press says what the check has of the same icon at the same
  press (UnaidedPress.ahead, gatesview.ts checkIcon).
- `--stagger`: the Stagger bar per press against the log's, and each
  side's spans of Staggered landings (a replay a fight).
- After `--against…`: the landings only one run has, those pushed past
  the fight's end marked.
- `--windows <op>|all --summary`: a shut window's opener late, another
  first, an earlier one or none (UnaidedPress.simOpener), from kept runs;
  scripts/probes/unaided/late-openers.ts is gone.
- `--chain-pairs --offsets`: presses by their frames from the window's
  first, per operator and step.
- step-value.ts `--pace --runs --consistency --by-length --operator`, and
  modifier-census.ts `--from --operator`, from rows files; the teammate
  tables hold the model's steps with a hit against the log's
  (landedSteps).

**Decisions.** What a question reads is computed in the run and kept, not
joined later: the check's icon class and the simulation's openers cost
nothing where the replay is at hand. Every unaided run now records its
window events. The kept run grew to a median 32 KB a fight (largest 78,
budget 100). No format bump: a run kept before says it carries no hits.

**Seen on the way** (docs/open-problems.md, the unaided section, "The gap
split"): −26.8% = count −13.9%, value −10.9%, the check's own −2.1%;
Rossi's combo sequence 2 lands late in 39 of 43 casts (7 of 53 in the
check), Tangtang's riot_spout2 172 → 36. The census keys a Hard 11 fight's
×0.1 as "stage factor" on the check's side and "break phase …" on the
simulation's, two large keys that cancel (c6d8 −0.91 M and +0.16 M):
not fixed, no point asked it.

**Checks.** measure --base bc557a4d --unaided: no log's verdicts moved, no
unaided total moved (97 fights, −25.6%).
