# Friction round 38, the stages agent: two valuations of a landing, the measure queue, a throwing reader (2026-12-03)

Task: round 38's stage leads (Hard 18's +6.5%, Tower 19's shield stacks and the bigents' openers, Hard 32, the
stages that err one way), base 778220a, branch worktree-agent-a1247e28b81e2dcee.

## 1. A landing has two damage values, and what derives from replay damage reads the wrong one

- **What happened:** 8915 (Hard 18) was +6.5%, and the lead pointed at the boss's enraged shield. The shield's data
  explained the ×0.2 window's end, but the fight's error was Si's three Artful Intent bursts: the replay's record sums
  its landings' own `exact` (timeline landing.ts addHits), which has neither the fixture's `stageFactors` nor the
  log-only buffs the check reads, while the fight totals value the same landings with them (enginecheck.ts
  fightTotals). Her bursts read 81,675 / 118,373 / 43,206 against the log's 39,395 / 44,641 / 8,182. Finding that
  took a scratch script comparing raw and counted damage per hitter in a window (now
  scripts/probes/stages/recorded-bursts.ts); `zmdlogs record` prints the replay landing's value, not what the totals
  count.
- **Cause:** the log check adds modifiers the engine never sees (stageFactors, log-only buffs, a matched hit's
  `m.predicted`), so a landing has an engine value and a check value. Everything the engine derives from damage (a
  recorded burst; an HP threshold or kill; any future "deals X% of damage dealt") uses the engine value, and nothing
  says which consumers exist.
- **Suggestion:** one function for "the check's value of a landing" (fightTotals' damage branch, pulled out), used by
  the totals and by recordedBurstRuns, and a static test (like tests/stage-factor-readers.test.ts) that lists every
  reader of `LandedHit.exact` in packages/logs outside that function, each with why the engine value is right there.
  `zmdlogs record` prints the burst's totals part beside the landing's own value.
- **Files:** packages/logs/src/enginecheck.ts (fightTotals, recordedBurstRuns), packages/cli/src/commands/zmdlogs/record.ts,
  tests/landing-value-readers.test.ts (new).
- **Why it helps:** the next stage factor or log-only buff can't silently skew a derived value; a diagnosis of a
  stage fight's error starts from the burst rather than the stage.

## 2. Two measures of stacked commits waited 26 and 71 minutes in the lock's queue

- **What happened:** I queued `measure --base 778220a` at aedadec, then `measure --base aedadec` at 09b52f9: two
  tickets. The second waited 71 min behind four others. `--split commits` would have measured both commits in one
  run, one wait; I didn't think of it, and measure didn't say.
- **Cause:** nothing links a new measure to one the same worktree has queued; the "Moved by an earlier measure too"
  note comes only at the end.
- **Suggestion:** when measure is queued while the same worktree holds a ticket whose code is an ancestor of this one,
  print at queue time: "this worktree's measure of <hash> is queued; `--split commits --base <its base>` measures both
  in one run" (and `--status` already counts tickets: add the commits each measures).
- **Files:** scripts/measure.ts (the queue-time notes), scripts/with-lock.ts (--status).
- **Why it helps:** one wait per batch of commits in a busy round; the lock's queue was the round's largest cost.

## 3. A stage-rule loader that throws on an unknown shape stops the whole data build

- **What happened:** loadOpeningShields first threw on the story slug's number shield (eny_0129_slwood: Final Strike
  and basic masks, another shape), so loadGameData failed for every command and test until I changed it to collect a
  `notRead` list.
- **Cause:** stageRules.ts's loaders differ: some throw on a shape they don't know, some skip silently, one returns
  what it didn't read; the census (`gamedata stages --census`) shows unread stage params but not unread enemy buffs.
- **Suggestion:** every stageRules.ts loader returns `{ rules, notRead: Record<id, why> }`, gameData.ts collects them
  into one list, and `gamedata stages --census` prints it ("born buff not read: <enemy> <buff>: <why>").
- **Files:** packages/data/src/stageRules.ts, packages/data/src/gameData.ts, packages/cli/src/enemyview.ts.
- **Why it helps:** a new boss's odd buff shows up in the census instead of breaking the build or vanishing.

## 4. A test pinned the lead as its example, found only by a related run

- **What happened:** tests/stage-reads.test.ts's NOT READ case was Tower 19's `shieldstack 3`, the lead itself; it
  failed once the lead was fixed, found by `vitest related` (a 20-minute run under load), not before.
- **Cause:** the open-problems rule ("a test that pins a view's words on a live lead names it in a comment") names a
  fixture and time; a stage param has neither, so `rg -l '<fixture> <time>' tests` can't find it.
- **Suggestion:** extend the rule to a stage param or game id: the comment says "a live lead: <id or key>", and
  `node scripts/lead-status.ts <words>` also greps tests/ for "a live lead" comments naming them.
- **Files:** docs/open-problems.md (the rule's paragraph), scripts/lead-status.ts.
- **Why it helps:** a brief's lead check finds the test that will break before the fix's first run.

## What worked well

- `efsim gamedata enemy <fixture>` and `gamedata tree`: the born buff → count → numshield chain read in minutes.
- measure's "offset undone" lines and the per-log better/worse lists made the two changes' trade-offs plain.
- `scripts/fixture-fields.ts --only stageFactors` for the fixture's `why` texts.

## Outcome (round 36)

- 1 (A landing has two damage values, and what derives from replay damage reads the wrong one): done (c96ce76): a landing's check value as one accessor, its readers of LandedHit.exact listed (agent B).
- 2 (Two measures of stacked commits waited 26 and 71 minutes in the lock's queue): done (986f637, 0bd8311): a measure queued behind this worktree's own of an ancestor commit says `--split commits` at queue time (stackedLines); `with-lock --status` names each measure ticket's commits.
- 3 (A stage-rule loader that throws on an unknown shape stops the whole data build): done (362df5a, e60ab90): the entry left out with why, said by `gamedata enemy` and the census (agent B).
- 4 (A test pinned the lead as its example, found only by a related run): done (ccaaeae): `lead-status.ts <lead>` also lists the test lines citing it, those marked "a live lead" first; docs/open-problems.md's rule paragraph asks for "a live lead: <key>" on a lead with no fixture and time.
