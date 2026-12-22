# Round 78 B: the rule run path's speed (2026-12-21)

Task: speed up the rule run path without changing any number:

- checkRuleRun's counterfactual replays;
- the rule driver's stateAt, earliestStart and advance;
- the guided search.

Proof: rule-runs digests, identity "same" and a final measure with
`--with-smoke --with-team-ab --with-identity --with-rule-runs`.

Kept: checkRuleRun's counterfactuals forked from the played run's own
states, compiled guide cues, and a guided search that plays without the
guide where it isn't read.

Branch: worktree-agent-aaccd761446c660b0, base 17fc5628. The journal
entry is
[2026-12-21-03](../journal/2026-12-21-03-round-78-b-the-rule-run-path-s-speed.md).

## 1. The final proof's rule runs check neither the example checks nor the guide

- **What happened:**
  - The brief's final proof was `npm run measure -- --base <ref>
    --with-smoke --with-team-ab <ref> --with-identity <ref>
    --with-rule-runs <ref>`.
  - Two of my three kept changes are in engine checkRuleRun
    (policydiag.ts) and guideRules' observer (policy.ts cueHolds). The
    plain rule-runs digests read neither. They hold the play's totals
    and casts, not the check's verdicts or the guide record.
  - identity hashes only the logs' replays, so it can't see them
    either. The measure said "same" everywhere, but that proved nothing
    about those two changes.
  - I added `--check` and `--guide` to
    scripts/probes/planning/rule-runs.ts (commit 122f04f8). I then ran
    one more locked ticket by hand: `node scripts/with-lock.ts --kind
    single --at worktree node scripts/probes/planning/rule-runs.ts
    --base 17fc5628 --all --zero --seeds 3 --check --guide --quiet`. It
    worked: every list the same, CPU 59.67 → 43.62 s.
  - Without that run, a change to the checks' verdicts would have
    passed the brief's whole proof.
- **Cause:** scripts/measure.ts builds the `--with-rule-runs` job with a
  fixed argument list (`--base <ref> --all --zero --quiet`). Nothing ties
  the probe's digest to the files the change touched.
- **Suggestion:**
  - In scripts/measure.ts, where the `rule-runs` job's argv is built
    (the `values["with-rule-runs"]` line), add `--check --guide`.
  - The check now costs about a quarter of a run, and the guide about
    ×1.2 of a play. The step's CPU grows by about half: 43.6 s over 3
    seeds against roughly 30 s plain, on HEAD's code.
  - A cheaper alternative: add the two flags only when the measured
    diff touches packages/engine/src/planning/ or packages/cli/src/
    (guided.ts, rulespool.ts, rulesworker.ts). The plain step stays as
    it is.
- **Why it helps:** the brief's one-line proof then covers every part of
  a rules run a speed change can move: the play, the checks and the
  guide record. A later speed round in planning/ won't need the extra
  hand-made ticket, or forget it.
- **Files:** scripts/measure.ts, docs/design/tests.md
- **Weight:** 1

## 2. `bench --at` doesn't bring a git-ignored script into its copy, and fails silently

- **What happened:**
  - My A/B benches ran a probe I had not yet committed. Several of its
    inputs were rules lists under scratch/ (scratch/si-poor.rules.json,
    scratch/estella-noguard.rules.json).
  - `npm run bench -- --at 17fc5628 "node scratch/…"` made the copy,
    then every run failed at once. The only error line was Node's
    version banner.
  - I worked around it:
    - I committed the probe and wrote its diff as scratch/rr-probe.diff
      for the base side's `--patch`.
    - I passed every list by absolute path.
  - Retried now with `npm run -s bench -- -n 1 --names t --at HEAD
    "node scratch/check-runs.ts --help"`: the same thing happens. The
    copy is made, then the run fails with exit 1 and a tail
    of a closing brace and Node's version line ("Node.js v22.23.5"), after the copy's cost.
- **Cause:**
  - scripts/with-lock.ts `--at` already solves this.
    `commandFiles(argv, commit, facts)` finds the files a command names.
    It copies a git-ignored file, or a git-ignored JSON file's paths,
    into the copy with `copyIntoCopy`, and refuses before the queue a
    file the commit lacks.
  - scripts/bench.ts makes its copies with at-commit.ts `pinCopy` and
    reads none of this.
- **Suggestion:**
  - In scripts/bench.ts main, after `pinCopy` makes a variant's copy,
    call with-lock.ts `commandFiles(splitCommand(v.command), commit,
    gitFileFacts(ROOT))`. Then `copyIntoCopy(files.copy, c.dir)`, print
    its "copied into the copy now" line, and exit before any run on
    `files.refuse`.
  - Both functions are already exported. The command must first be
    split into argv words the way with-lock gets them; a bench command
    is one shell string.
  - I have not tried the change itself, only the failing form above.
- **Why it helps:**
  - Every speed round benches scratch probes and scratch lists at two
    commits, and the same command works under `with-lock --at`.
  - The silent failure costs a copy and a lock ticket for nothing. This
    round it cost me a patch file and a rewrite of each command to
    absolute paths.
- **Files:** scripts/bench.ts, scripts/with-lock.ts
- **Weight:** 2

## 3. The guide record's giver counts depend on object identity, so its digest isn't a behaviour digest

- **What happened:**
  - To prove the guide's speed changes, I compared rule-runs `--guide`
    digests. At the base itself they differ between `--stepping events`
    and `--stepping frames`, although both play the same presses.
  - I wrote a scratch probe (scratch/guide-steps.ts) to find out why:
    - every cue bit agreed;
    - only the `givers` counts differed.
  - So `--guide`'s digest is a valid check only between two runs that
    build their ActiveBuff objects the same way. A behaviour-preserving
    change that copies, reuses or rebuilds a buff object moves it
    without moving the play. Examples: a state copy on a quiet frame,
    which I tried and dropped as
    [docs/tried/2026-12-21-guide-quiet-frames.diff](../tried/2026-12-21-guide-quiet-frames.diff),
    or a buff refreshed in place.
- **Cause:**
  - packages/engine/src/planning/policyguide.ts guideRules counts a
    buff once per object: `const seen = new WeakSet<object>()`, then
    `if (seen.has(b)) continue; seen.add(b)`.
  - It also skips a buff whose `appliedAt < f - 1`. Under event
    stepping the observer sees a state the advance rebuilt, so the same
    application can be a new object on a later frame, or an old one.
- **Suggestion:**
  - Count an application once by its value rather than its object: a
    `Set<string>` of `` `${b.owner}:${b.id}:${b.appliedAt}` ``, plus the
    source where two applications of one buff can share a frame.
  - Drop the `appliedAt < f - 1` object test; it is then not needed.
  - This changes what the guide records, so it is a guided-search
    change. Measure it with scripts/probes/planning/guided-ab.ts on the
    example teams first. The giver counts feed the guided search's
    suggested edits.
  - Not tried.
- **Why it helps:**
  - The `--guide` digest becomes a behaviour digest, equal across
    stepping modes.
  - A speed change to state copying (advance.ts, the timeline's buffs)
    can then be proved by it, instead of an agent spending a probe to
    learn that a moved digest means nothing.
- **Files:** packages/engine/src/planning/policyguide.ts,
  scripts/probes/planning/rule-runs.ts
- **Weight:** 2

## 4. rule-runs reports one CPU figure for play, check and guide together

- **What happened:**
  - The brief's premise was that checkRuleRun cost more than the play,
    and the first thing to measure was by how much.
  - rule-runs prints one CPU total a side. With `--check` (my addition)
    that total still includes the play.
  - To see the check alone, before and after each step, I wrote a
    scratch script (scratch/check-runs.ts) that times `playRules` and
    `checkRuleRun` apart. I then ran it at both commits.
- **Cause:** scripts/probes/planning/rule-runs.ts sums one `cpu` per
  side around the whole run, `--check` and `--guide` included.
- **Suggestion:**
  - Time the three phases apart in rule-runs.ts: the play
    (`playRules`), the check (`checkRuleRun`, with `--check`) and the
    guide's extra (`guideRules` minus a plain play, with `--guide`).
  - Print them beside the total on the CPU line, for example "CPU 43.6
    s (play 30.1, check 8.4, guide 5.1)", at both sides.
- **Why it helps:** a speed lead into one phase reads its own before →
  after from the proof run itself, with no scratch timer per round.
- **Files:** scripts/probes/planning/rule-runs.ts
- **Weight:** 1

## What worked well

- `node scripts/profile.ts` on `efsim rules` pointed straight at
  checkRuleRun's `replayTo` / `simulate` as the largest single cost. Its
  inclusive times then gave the irreducible split I handed back:
  `advance` about 50% of the play, landHit about a third, GC 7–10%.
- `npm run bench -- --lock --at <A> … --at <B> …` with `--names` and its
  `to quote:` line made the final A/B one command for both the rules run
  and the guided search.
- `node scripts/cli-ab.ts HEAD -- rules … --guided` proved the guided
  search change in one call: identical output but the run count and
  time.
- The `--with-*` jobs in one measure ticket (identity, team-ab, smoke,
  rule-runs) were the whole final proof at once, apart from point 1.
- `npm run journal` resolved the journal conflict of the merge with main
  in one step.

## Outcome (round 84)

- 1 (The final proof's rule runs check neither the example checks nor the guide): done (d7922232): agent C: measure `--with-rule-runs` always runs rule-runs with `--check --guide` (about 1.5 min of CPU a side), and `--base` names the part that differs.
- 2 (`bench --at` doesn't bring a git-ignored script into its copy, and fails silently): done (2ce1e5e0): agent B: bench `--at` copies a command's git-ignored files into its copy and refuses one the commit lacks before any run.
- 3 (The guide record's giver counts depend on object identity, so its digest isn't a behaviour digest): done (c8d100b3): agent C: an application counts once by owner, buff, frame and cast, so the digest is the same under both steppings; the directed edits on the five example teams are the same.
- 4 (rule-runs reports one CPU figure for play, check and guide together): done (19dd035d): agent C: rule-runs gives the seconds of play, checks and guide apart, on both sides of `--base`.
