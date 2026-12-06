## 2026-12-06: Round 55 agent C: the rule driver's speed

Goal: a faster rule driver for team simulations (many seeds, many candidate rules), behaviour-preserving, on
9f17737, beside agents A (Laevatain) and B (Typhoeus's team).

Profile first (`node --cpu-prof`, one worker): the claim "the basic-attack start is most of a run" held only for
Typhoeus's team (the basic attack's earliestStart 27% of playRules, its availability 9%); on the owner's team it was
1%. What all three runs shared was simulating the same frames twice by advancing a copy of a state ahead:
- `startsNow` (each press check) judged every gate of a start that had already moved past the state's frame: an
  ultimate's energy, a combo's window, the SP cost and availability on the state advanced to where the operator is
  free (17% of the owner's run, 29% of `gear --rules`);
- each press was applied to the state after the last press, which `apply` advanced to the press's frame again
  (pressing was 28% of the owner's run, three quarters of it that advance);
- the basic attack's earliest start, after each press (Typhoeus's).

Done (team-ab --base 9f17737: every team's own fight the same; identity.ts: the logs unmoved; the four example
lists' runs, full energy and from zero, seeds 1001-1004, the same digests, scripts/probes/planning/rule-runs.ts):
- gatesFrom and startFrom take a `limit`; startsNow passes the state's frame, so a start moved past it answers
  "later" without the gates that advance the state (123e40f, fd9e018 in B's timing.ts; 3076021 in A's drivers.ts,
  one function each). After the cooldown's gate every gate only moves the start later, so the answer is the same.
- The event stepping applies a press to the read state; the `frames` stepping still applies it to the last press's
  state, so tests/policy-stepping.test.ts now also checks that both give the same states (ca7519a; 21% on its own).
- The basic attack is judged with startsNow at each frame visited, as every press; its earliest-start cache and the
  `judgeEveryFrame` check of it are gone (ca7519a).

CPU seconds, base → now (scripts/bench.ts, alternating, load 6-8 on 4 cores): `efsim rules --seeds 32 --first-seed
1001 --workers 1` the owner's team 114.95 → 44.87 (×2.6), Typhoeus/Arcane/Liino/Perlica 158.41 → 103.38 (×1.5);
`gear --rules` on Estella alone (`--keep` the others, `--seeds 2 --passes 1 --workers 1`) 564.21 → 233.47 (×2.4);
`diagnose` (3 seeds, no marginals) 12.24 → 9.72; playRules alone over the four lists 89.3 → 42.0 (×2.1). `diagnose`
gives the same output (cli-ab, the provenance line aside).

Tried and dropped (bench, no gain once the start checks stopped advancing ahead): the stepping going on from the
furthest memo state any read state since the last press had been advanced to (2%), and buttonSkill memoised per
state (−4%). No speed-up found that would change a result.

What is left (docs/design/rules.md "Speed, round 55"): about half of a run is the simulation itself (advance's
hits, `situationAt` built eagerly for every predicate, a state copy per step, GC 10%), the cues' buttons
(`skillAvailable` through `situationAt`, about 15%), the press checks (10%), nextChangeAfter's SP levels (9%). A
lazy `situationAt` (situation.ts, nobody's file this round) is the next lead.
