# Round 81 A: buffs per hit, measured (2026-12-21)

Task: the speed brief's suspicions 1 and 2. Every landing scans every buff,
and its modifier totals are worked out again though they change only with the
buffs. Count how much of that is avoidable, bound its CPU, and build only above
10%. Result: the bound was 4.9% of a Si rules run and 2.5% of c77c, so nothing
was built. Branch: the worktree agent-a0c34ee9028ad3261, base 17c275af.

## 1. The profile answered the stop rule; the k× probe took 45 minutes to confirm it

- **What happened:** `node scripts/profile.ts --no-lock -- rules … --seeds 4
  --workers 1` took two minutes. Its inclusive table already capped every
  suspect: landingDamage 5.7%, damageOptions 2.9%, buffPartsOf 1.8%,
  hitModifiers 0.9%, zoneTotals 0.2%. Together that is under the brief's 10%
  even if all of it went away. The brief asked for a k× bound all the same, so
  I wrote a loader-hook probe (scripts/probes/speed/buff-scans.ts) and queued
  two locked runs: about 18 minutes in the queue and 7 minutes each. Unlocked
  runs were too noisy to stand in: the per-part bounds came out between
  −0.5% and 2.0% of a run whose plain CPU varied from 11.05 to 12.35 s.
- **Cause:** the speed brief's rule is "a probe that counts, and a bound
  (time the avoidable part, or make it k×)". It doesn't say that a profile's
  inclusive share is already an upper bound on what removing a function's
  work can save.
- **Suggestion:** state the rule in docs/design/tests.md "Measuring a
  change" and in the lead's speed-brief guidance in CLAUDE.md. A speed
  suspicion first quotes the profile's inclusive share of the functions it
  would change: `node scripts/profile.ts --read <dir> --top 400`, the
  inclusive table, which I ran. Where that sum is under the bar, the census
  alone (the counts) goes in the doc, and no k× probe is built. The k× bound
  is for a share above the bar, where the avoidable fraction decides.
- **Files:** CLAUDE.md, docs/design/tests.md
- **Why it helps:** it saves an agent most of an hour and two lock tickets
  when the answer is "stop". The risk is small: an inclusive share
  over-counts (callees included), so it only ever errs towards building.

## 2. The k× bound needs a hand-written loader hook each time

- **What happened:** round 79's spreads.ts and my buff-scans.ts are the
  same machinery written twice:
  - a `register()`ed data: URL loader hook that rewrites TypeScript source
    text;
  - an env-variable mode that installs counters in the measured process;
  - a payload line on stderr at exit;
  - an alternating plain/variant loop over spawned CLI runs with CPU means.

  Mine rewrites call sites by exact text, five edits in four files. Each
  edit has to be checked to occur exactly once, and a line moved by another
  agent breaks the probe. Getting the hook, the reentrancy guard for
  buffPartsOf's ring and the result parsing right was most of the probe's
  work.
- **Cause:** nothing shared exists for "run this command with function X
  repeated k extra times" or "count calls at these sites".
- **Suggestion:** a module scripts/probes/speed/hook.ts that exports three
  things:
  - `withEdits(edits: Record<file, [from, to][]>)`, the loader hook with the
    once-only check;
  - `measured(mode, args)`, the spawn and payload parse;
  - `alternate(runs, sides)`, the CPU means and the "cost the run about"
    line.

  spreads.ts and buff-scans.ts would import them. Optionally add a generic
  `node scripts/probes/speed/repeat-bound.ts --fn <file>:<function> --repeat
  k -- <efsim args>`: it renames `function f(` to `function f__inner(` and
  adds a wrapper that calls it k+1 times, which suits any pure function
  outside a ring cache. Not tried: this is a refactor and a new script.
- **Files:** scripts/probes/speed/spreads.ts,
  scripts/probes/speed/buff-scans.ts, scripts/probes/speed/hook.ts (new)
- **Weight:** 2
- **Why it helps:** the next speed agent can bound a suspect in one command
  instead of an hour's probe. The risk: a generic rename hook can't repeat a
  function that writes a cache or ring (buffModifiers, buffPartsOf) without
  the save-and-restore my probe does, so it must refuse those or say so.

## 3. "µs per landing" has no command behind it

- **What happened:** the brief quotes "about 50 µs of CPU per landing" from
  round 79 and asks for per-hit cost before → after. Counting landHit calls,
  I got 236 µs a landing for the 4-seed Si rules run with its checks (11.23 s
  locked CPU ÷ 47.7 k landings, start-up included) and 942 µs for c77c, where
  most of the CPU is the log check's. Round 79's basis (the play alone? no
  start-up? one seed?) isn't written anywhere, so the two numbers can't be
  compared, and the owner reads that number.
- **Cause:** no tool counts landings next to CPU. rule-runs.ts prints CPU
  per list but not the landings its runs made.
- **Suggestion:** rule-runs.ts prints, per list and in total, the landings
  (engine `hitCount` of each run's final state, summed) and the CPU per
  landing of playRules alone. That gives a fixed definition: the play
  without start-up or checks, with `--check` adding the checks' time to the
  same denominator. Every speed round quotes that line.
- **Files:** scripts/probes/planning/rule-runs.ts
- **Why it helps:** one comparable per-hit number across rounds, from a
  command that each speed step already runs. It costs nothing at run time.

## 4. The brief pointed at another round's notes by a worktree path that disappeared

- **What happened:** the brief cited round 79's design notes as
  `/home/user/…/worktrees/agent-a539d350d4a9716b8/docs/design/timeline.md`.
  During my task that branch was merged and its worktree removed, so
  spreads.ts, which I wanted as the probe's template, was gone from that
  path. I recovered it with `git show main:scripts/probes/speed/spreads.ts`.
  The branch survives its worktree: `git show
  worktree-agent-a539d350d4a9716b8:docs/design/timeline.md` works (tried).
- **Cause:** a worktree path is only valid until the merge's cleanup, which
  CLAUDE.md asks for right after the merge.
- **Suggestion:** briefs cite an unmerged branch's files as `git show
  <branch>:<path>` (or the commit), never as a worktree path. Add one line
  under "Worktrees and sub-agents" in CLAUDE.md.
- **Files:** CLAUDE.md
- **Why it helps:** the citation stays valid whatever the merge order. The
  cost is one line.

## What worked well

- Round 79's spreads.ts was a good template: the loader-hook idea carried
  over directly.
- `profile.ts --read <dir> --top 400` re-reads a kept profile at once.
- `runstate.ts wait` made the locked jobs easy to wait on from a sub-agent.
- premerge reused earlier passes (4 of 17 log files) and finished in 13
  minutes.

## Outcome (round 84)

- 1 (The profile answered the stop rule; the k× probe took 45 minutes to confirm it): carried (2026-12-22-backlog-after-round-84.md point 18)
- 2 (The k× bound needs a hand-written loader hook each time): done (f553ae96): agent B: scripts/probes/speed/hook.ts, which spreads.ts, buff-scans.ts and kit-walk.ts read, and repeat-bound.ts `--fn <file>:<function>`, a bound with no probe to write.
- 3 ("µs per landing" has no command behind it): done (66cc8b42): agent C: rule-runs prints the landings (new PolicyRun.landings) and playRules' own CPU for each, per list and in total.
- 4 (The brief pointed at another round's notes by a worktree path that disappeared): carried (2026-12-22-backlog-after-round-84.md point 20)
