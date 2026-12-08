# Round 61 agent B: Arcane's one-sided landings and bias spread (2026-12-08)

Task: accuracy round 61, agent B (base 9ddd7e3, worktree branch agent-aa253862a6fdbe549). The task had three parts:
split Arcane's replay-only and log-only landings by skill, hit and kind; split her bias spread per skill kind; fix the
mechanisms among them. The fix: ultimate 2's INT Amp now ends at her next combo (c065691).

## 1. An operator's one-sided landings by her own kit's classes: six jq pipelines over `totals --json`

- **What happened:** the brief asked for her one-sided landings by skill and hit. Her classes are:
  - the Cluster Strike lasers (keys `…ultimate_skill_inaura_laser…`, from a buff's trigger);
  - the INT lasers (battle skill, `normal_skill_abilityrange…`);
  - the explosions (`seal_…`);
  - the bursts;
  - her basic attacks.

  `zmdlogs totals --all --kinds` ranks by onesided.ts kind: where a landing sits, its nature, and its skill kind
  (basic, battle, combo, ultimate). Its operator-and-key part lists keys one by one. Neither gives "Cluster Strike
  lasers: n landings, m paired, +x / −y % of her logged total". `totals <fixture> --by event` gives that per event,
  but only for one fight. So I ran `totals --all --operator Arcane --json` and wrote six jq pipelines over it
  (scratch/tot-arcane.jsonl, about 30 min). Each pipeline needed its own regex mapping keys to classes, a `group_by`
  and side sums. One failed with `jq: error … null (null) number required` on a group with no replay side
  (`add` of nothing). I then needed `hits --all --json` for the paired counts and the logged total, which is the
  denominator of every share.
- **Cause:** `--by event`, the per-event split, exists only in totals' single-fixture form. The `--all` forms either
  group by onesided.ts's generic kinds or list every row.
- **Suggestion:** let `totals --all --operator <op> --by event` work over the development logs. For each logged
  event key (replay-only landings by their skill and hit, as single-fixture `--by event` already names them), print:
  - the matched, replay-only and log-only counts;
  - the summed damage on each side;
  - the net, as a share of the operator's summed logged total.

  Largest |share| first; `--json` gives a line per key. Hold-outs stay out, as with `--operator` elsewhere, or
  come as one aggregate line. Optionally add `--by event --match <regex>=<label>,…` to sum keys into the kit's own
  classes, so "INT lasers" is one row.
- **Files:** packages/cli/src/commands/zmdlogs/totals.ts, packages/logs/src/views.ts (where single-fixture `--by
  event` sums its parts), packages/logs/src/onesided.ts, tests/onesided.test.ts.
- **Weight:** 2
- **Why it helps:** "split an operator's one-sided landings by class" is a stock accuracy brief (round 31, round 49
  and round 61 all asked it for Arcane). It would take one command instead of half an hour of jq, and every round
  would use the same denominators. Cost: summing over `--all` reads the hit-record cache, which is already there.

## 2. `followups --all` has no machine-readable form: per-fight counts by awk over its text

- **What happened:** to tell holds from missing strikes, I needed per fight the number of replay-only Cluster
  Strike lasers against the `LOGONLY laser:` lines. `zmdlogs followups --all --operator Arcane` ran for about
  15 min in the background and printed text in per-fight blocks (`bb80:` headers). I wrote five awk scripts over
  scratch/fu-all.txt to:
  - count replay-only and LOGONLY lasers per fight;
  - print the blocks of bb80, d469, e30b and 5082;
  - list floating_attack5 strikes by state;
  - list the replay-only finisher lasers.

  One awk script matched a header pattern wrongly and had to be redone. Shell loops over fixtures (`for f in …`)
  were needed to read the logged hits around each case.
- **Cause:** followups prints only the human-readable listing. `--json` exists on totals, hits and resources, but
  not on followups.
- **Suggestion:** add `followups --json`, one line per trigger landing and per LOGONLY hit, with these fields:
  - fight, group, owner, trigger, landing key, skill and hit;
  - the firing event's time, the landing's time, the side (paired, replay-only, log-only);
  - the paired logged hit's time and offset;
  - the refusal, when watched.

  Hold-outs are excluded as in the text form.
- **Files:** packages/cli/src/commands/zmdlogs/followups.ts, packages/logs/src/followupsview.ts (its record type),
  tests/followups-view.test.ts.
- **Weight:** 2
- **Why it helps:** questions like "per fight, how many of a trigger's landings go unpaired on each side, and where"
  become one jq line, and the 15-minute `--all` run is read once instead of re-parsed with fragile regexes.

## 3. The bash guard refuses `resources|decisions|gates --all --kept-from <ref>`, which replay nothing

- **What happened:** after the lead's `measure --at 9ddd7e3`, I ran `zmdlogs resources --all --operator Arcane
  --kept-from 9ddd7e3` in the foreground. The guard refused it: "a foreground zmdlogs resources that takes the test
  lock (a replay per log over --all or more than ten fixtures …)". The same happened for `decisions --all
  --kept-from`. Run in the background, each printed "the records measure kept at 9ddd7e3's code (--kept-from), 71 of
  71 logs; nothing replayed" and finished in seconds. For gates I went straight to the background. Each cost a
  refusal or a background start plus a wait-and-check round trip, for a view CLAUDE.md describes as "nothing
  replayed, no lock". It still reproduces: `node scripts/bash-guard.ts --check 'npm run -s efsim -- zmdlogs resources
  --all --operator Arcane --kept-from 9ddd7e3'` refuses.
- **Cause:** the CLI decides the lock from the logs a view still has to replay. packages/cli zmdlogs.ts asks the
  view module's `replays(…)` for the logs the kept records lack, then calls `viewLockKind` with that count. The guard
  (scripts/bash-guard.ts, around line 344) calls `viewLockKind` with `all: true` and never asks `replays`, so
  `--kept-from` and kept records at this code are invisible to it.
- **Suggestion:** have the guard's lock check follow the CLI's rule. For a view whose module has `replays`, the
  guard calls it, the same function zmdlogs.ts uses, and passes `named: left` and `all: false` to `viewLockKind`.
  A cheaper fallback: allow a foreground run when the args carry `--kept-from <ref>`, and leave it to the CLI's
  `keptMissingLine` to say what it lacks. Add a case to tests/edit-guard.test.ts (the guard's tests).
- **Files:** scripts/bash-guard.ts, packages/cli/src/viewlock.ts (a shared helper taking the view's `replays`),
  tests/edit-guard.test.ts.
- **Why it helps:** the round-60 records views are meant to be the cheap first look (resources, gates, decisions over
  every log in seconds). Today the guard makes each of them a background job with a wait.

## 4. `clock --kit-buff … --by-damage` brackets a buff's end but doesn't name the cast at the bracket

- **What happened:** `hits --all --json`, filtered on `differences[].what ~ int_amp_ult2`, showed c77c's hits ×0.856
  after ultimate 2 (one jq line; this part worked well). To read *what* ends the Amp, I wrote scratch/ult2-next.ts,
  which lists her next own event after each ultimate 2 with its damage ratio. I wrote it twice: her ultimate casts
  are not in `fx.casts`, so the first version found no ultimates and I had to anchor on the ultimate's hits
  instead. Afterwards I found that `zmdlogs clock --kit-buff chr_0032_lizhiyan:int_amp_ult2 c77c --by-damage` gives
  the bracket: "last on 71.15, first off 72.64, late −0.99". It doesn't say that 71.15 is a battle-skill hit and
  72.64 her combo's touch, which was the whole answer: the buff carries finishWithNextSkillIfNotInherited, and the
  combo ends it.
- **Cause:** damageclock.ts reports times only. Linking a time to the holder's cast (kind and skill) is left to
  the reader, who then has to rebuild cast anchors from the fixture, where some cast events are missing.
- **Suggestion:** on each instance's line, name the holder's cast owning the last-on and the first-off hit, as
  `last on 71.15 (battle skill normal_skill), first off 72.64 (combo seal_total)`. Take it from the replay's landing
  (its cast's skill and kind), which exists whether or not the log has the cast event. Optionally add a per-buff
  summary line across fights, "first off by kind: combo 2, basic 3", which reads a "next skill ends it" rule
  directly.
- **Files:** packages/logs/src/damageclock.ts, packages/cli/src/commands/zmdlogs/clock.ts, tests/clockview.test.ts.
- **Why it helps:** "which action ends this buff" (next-skill ends, autoFinishByAction) comes up for many kits. With
  the cast named, the view answers it without a scratch script, and without the trap of fixtures that don't list
  every cast event.

## 5. A fixture's record field names: three `--jq` guesses that returned nulls

- **What happened:** to read 6271's logged combo hits, I wrote
  `zmdlogs fixture 6271 --jq '[.hits[] | select(.event|test(…)) | {t: .ms, e: .event, d: .damage}]'`. The fields are
  `.t` and `.value`, not `.ms` and `.damage`, and jq printed nulls without an error. It took a `.hits[0]` dump and a
  third call. The casts gave the same doubt (`.skill // .event`). `--around s` would have printed the moment
  readably, but I reached for jq first because the brief asked for counts.
- **Cause:** `zmdlogs fixture --help` says the JSON is the fixture, but nothing names its record fields. The format
  lives in docs/design/data.md and the fixture's TypeScript type.
- **Suggestion:** add a line to `zmdlogs fixture --help` naming the top-level fields and each hit's and cast's fields
  (`hits[]: t (ms), operator, event, value, crit, element, …`; `casts[]: t, operator, skill | event`), generated from
  the fixture type's keys so it can't go stale. Alternatively, `--fields` prints them.
- **Files:** packages/cli/src/commands/zmdlogs/fixture.ts, packages/logs/src/logs.ts (the fixture type, if the list
  is derived), tests/fixture-view.test.ts.
- **Why it helps:** jq over a fixture is CLAUDE.md's prescribed way to read a field, and a wrong name fails
  silently. A one-line list saves the dump-and-retry each time.

## What worked well

- `--kept-from 9ddd7e3` on resources, gates and decisions: every log's energy, SP, cooldowns and gates in seconds,
  once in the background (point 3).
- `hits --all --json` with `differences[].what`: one jq line named the kit buff behind c77c's ×0.856 hits.
- `scripts/probes/bias/operator-bias.ts --fights --operator Arcane` and `scripts/probes/kits/mismatch-causes.ts
  Arcane`: the bias spread per kind and fight, and the mismatch causes, each in one command.
- `npm run measure -- --base 9ddd7e3`, reading the lead's base from the answer cache, and team-ab's identity step:
  both quick, and they said plainly what moved (one log, no team).
- `node scripts/lead-status.ts Arcane` and the per-round sections in docs/open-problems.md gave the earlier rounds'
  ruled-out list at once.

## Outcome (round 62)

- 1 (An operator's one-sided landings by her own kit's classes: six jq pipelines over `totals --json`): done (9d772af): agent C: totals --all --by event: an operator's hits by event or class over fights
- 2 (`followups --all` has no machine-readable form: per-fight counts by awk over its text): done (cc76336): agent C: zmdlogs followups --json: a record per landing and log-only hit
- 3 (The bash guard refuses `resources|decisions|gates --all --kept-from <ref>`, which replay nothing): done (d9ecb4f): agent D: bash-guard: judge a kept-records view by the logs its replays leaves, as the CLI does
- 4 (`clock --kit-buff … --by-damage` brackets a buff's end but doesn't name the cast at the bracket): done (0b5f599): agent C: clock --by-damage names the holder's cast at each bracket
- 5 (A fixture's record field names: three `--jq` guesses that returned nulls): done (7ad43ea): agent C: zmdlogs fixture --help names the record fields for --jq
