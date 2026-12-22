## 2026-12-21: Round 84 B: speed measurements that say their noise, and the lock's copies

**Goal.** Friction round 84's agent B: the speed rounds' tools (bench,
profile, the speed probes), with-lock's copies and queue, and the merge
script; nine points from the reports of rounds 74 and 78–81.

**Done.**

- **The process measured** (round-78-c-per-landing-core 1,
  round-79-state-sharing 3): bench, profile, cli-ab, team-ab, tried,
  with-lock, at-commit, unaided-at and measure-gate start their commands
  with the CLI's 64 MB young generation (scripts/young-generation.ts
  `youngGenerationEnv`, through NODE_OPTIONS), an older commit's copy too.
  The helper is a script of its own, not in packages/data heap.ts as
  proposed: there it would have changed the key of every log's replay.
- **`profile.ts --alloc` of a rules command** (round-78-c-per-landing-core
  2) runs it with `--workers 1`: the pool's threads die before writing
  their heap profile. Fewer heap profiles than threads is said.
- **bench's noise** (round-78-c-per-landing-core 4, round-78-a-replay-speed
  1, round-79-state-sharing 2): each pair's CPU ratio, the mean's 95%
  interval, `decided` or `UNDECIDED` with about how many pairs would decide
  (scripts/bench-noise.ts), and what else used the CPU, under `--lock` too.
- **profile's done line** and `--read` printing only the table asked for
  (round-78-c-per-landing-core 5).
- **`bench --at`** copies a command's git-ignored files into its copy and
  refuses one the commit lacks (round-78-b-rule-run-speed 2), as with-lock
  does; a file `--patch` adds now counts as there in both.
- **`with-lock --at`** brings back what the command wrote under scratch/ or
  at a path it names (round-81-c-search-speed 4, round-74-d-si-rossi 3),
  never over a tracked file or one that isn't what was copied in.
- **`with-lock --each <file>`** (round-80-slot-swap 5): a ticket and a log a
  line, one of them waiting at a time.
- **merge** (round-81-b-compiled-kits 3) keeps both sides of a Markdown file
  where each only added lines; `npm run merge -- --resolve` for a plain git
  merge. Round 81's two merges of main, made again, left nothing by hand.
- **scripts/probes/speed/hook.ts** (round-81-a-buffs-per-hit 2,
  round-81-b-compiled-kits 1): what spreads.ts, buff-scans.ts and
  kit-walk.ts each copied; their censuses print the same counts.
  `repeat-bound.ts --fn <file>:<function>` bounds a function's cost with no
  probe to write.

**Decisions.**

- The noise rule is a paired t interval, not the reports' "distance from 1
  against each side's spread": a spread never shrinks with more runs, so
  that rule could not say what would decide.
- The other processes' CPU is /proc/stat's busy time less the runs' own,
  not a load average: a command with workers raises its own load.
- repeat-bound.ts refuses a function that writes its module's ring or
  cache; the check reads the function's own text only.

**Problems.** None left open. The docs/design/rules.md half of the
round-79-state-sharing report (its points 1 and 4) is not in this list.
