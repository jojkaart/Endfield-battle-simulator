## 2026-12-26: Round 138: the lean core plays every kept log beside the old check, and both engines stay

**Goal.** Stage 5's question, in one round: play every recorded fight on the
lean core beside the old log check, look at where the two part, and decide by
four numbers written down before whether the old engine can go.

**The answer: no.** Over the 85 development logs that play, the core comes to
82.3% of the hits exactly, the old check to 86.2%; three points were allowed.
A fight's damage is 1.99% off against 1.19%, which would do; five operators
are more than a point off, which wouldn't. The hold-outs say
the same: 78.3 against 73.8% exact, 3.14 against 4.19% off.
[What was asked, the numbers and what would reopen it](../design/lean-core-stage5.md).

**What was built.** A player in the core that is told what somebody saw of a
fight (watched.rs), a driver that makes that from a log (packages/cli/src
watchedlog.ts, watchedbuffs.ts, castpath.ts), and `efsim zmdlogs core`: per
fight the exact hits of both, the first hit and the first buff, stack, status,
SP or energy the two part on. It stays, as a second check of the core.

**What the causes were.** About twenty: whatever parted the two first was
something the driver had left out or said wrongly (who is controlled, a stage's
SP, what a dive met, how long the log lists a buff, the levels of reactions,
hits of a cut cast). No rule of either engine was wrong at one, but for one
wrong in both: a status's own crit is heard by no trigger, and the logs show it
is. That changes simulations, so it is round 142's, with a patch to begin from
("Known model errors" 12 in [open-problems.md](../open-problems.md)).

**What nearly went wrong.** With more and more said the core rose from 77.6 to
84.6% and met all four numbers. The review showed why: four of the things said
were the old engine's own answers, read from its states, so the old engine was
compared with itself. Without them the numbers are the ones above. Nor does the
share of exact hits see SP, energy or the Stagger bar at all: with the core's
SP gains switched off it doesn't move. `node scripts/lean.ts match` holds the
core to the old engine there.

**The order of two hits on one frame.** The logs contradict the core's about
as often as not and know no better one: no kind of hit goes first by both the
milliseconds and the Stagger bar. Turned round it moves the example lists by
0.0 to 0.3%, one by 1.5%.

**Decisions.** The driver may say what the log shows and the placement read
from it, never what the old engine worked out; and what it says needs a log
that loses something without it, or it goes. The rule lists play as before,
every landing, and as fast. The counting that the decision needed is
[kept as a patch](../tried/2026-12-26-core-check-inputs-off.diff), not in the
code.
