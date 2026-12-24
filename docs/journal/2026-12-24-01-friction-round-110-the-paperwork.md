## 2026-12-24: Friction round 110: the paperwork

Goal: close friction round 110 after its triage and its two agents had merged, from main at a0cdf703.

- **The new backlog** (docs/friction/2026-12-24-backlog-after-round-110.md) is the triage's text cut into 38 numbered themes
  in six shares, so that `friction.ts size` and `--split` read it. Each theme got the files its reports name, held to the
  share's own list. The triage's text wasn't judged again.
- **Against what A and B did**: one theme fell away (the slow lean tests are named as not run, 8738e2c0), and B's leftover
  came in (81 of 406 test files read scripts/ whole through the CLI; its weight, 2, is this entry's guess). The three points
  waiting for round 106's icon rule wait for nothing any more: it is merged, and it left the reading `ready` of
  combo-window-cooldown as it was.
- **Every one of the 192 points has its outcome**, written by a script from the triage's lists: 26 done, 80 in the backlog,
  14 waiting or just freed, 8 in the roadmap or the open problems, 64 closed.
- **The old lists stay where they are.** The backlog after round 84 keeps "Parked" and the accuracy list, and the new one
  links them: copying some 200 lines from round to round is what let them go stale. A theme of the fifth share checks the
  accuracy list once and moves the rest to the open problems.

**Problem.** The brief left round 107's lean-diagnosis report out as not triaged, but the triage has a verdict for each of its
three points, so it was closed with the others. As in rounds 73 and 84 the final checks weren't in the brief; premerge's
step records had them (a theme of the second share is about that).

Documents alone: no code changed, no snapshots:update was needed.
