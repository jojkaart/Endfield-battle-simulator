## 2026-12-25: Round 133, B: a change runs the tests that can read it, a short job takes the lane that starts it sooner


Goal: a change runs the tests it can break and no others. Six friction points of rounds 124 to 131, two themes of the
backlog; three of them were done already.

**A probe's data was an input of every test** (round 131's joining study, point 2; theme 38). Between 04eb7d6c and
491adb3d, the two commits of that report, all 448 test files ran again for 13 data files; now 72. As summed file time,
each file's last recorded seconds added up and not what a run takes on the wall: 2,352 s, now 185. None of the 72 is the
lean core's.

- A file under scripts/probes/ that is neither code nor prose counts for the tests that reach a module of its topic, or
  whose code names or imports its place (scripts/test-inputs.ts `probeData`). The log check's own exception for the
  probes went: every key has it now.
- Two wrong dependencies removed instead of exempted: three CLI modules named one script in pieces, which reads as all of
  scripts/, and the lean tests took their fights from scripts/lean.ts and with it the whole CLI (now
  scripts/lean-fights.ts).
- Proof: the default suite in a copy without the 28 data files: 425 of 426 pass, and the one that fails,
  tests/guided-ab.test.ts, still has them in its key. The slow suite wasn't run so.
- 64 of the 72 run because which.ts lists scripts/. That is true, so no line exempts it.

**A one-thread job of a few minutes takes the lane that starts it sooner** (round 125, point 3; theme 34).
`with-lock --kind single` under 10 min always went to the side lane, where short jobs take turns. It now plays the queue
forward in both (lockqueue.ts `jobLane`). `with-lock --history 72 --what-if` plays the history's last 500 runs both ways:
such jobs waited 771 → 380 min, premerges 175 → 134, all 3,544 → 2,897; no kind of job waits longer in sum, and no
longest wait grew. The tickets' format is as it was.

**How much of a study's data to keep** (round 131, point 4): a paragraph in scripts/probes/README.md.

**Done before this round:** what a kit change moves shows early (rounds 127 and 132), `vi.mock` refused (132), the answer
cache's key and data fetched later (127).

**The code review** found nothing that blocks and five points, all fixed:

- Three ordinary ways to read a probe's data kept an old pass: an imported JSON, a template holding part of a file's
  name, "../.." and then "probes". No file does so today; the test has them now. A glob over the tree and `git ls-files`
  can't be seen, and the rule says so where it stands.
- A job queued again chose its lane as if it arrived now, then took the place it had left: about 10 min in the main lane
  where the side lane gave it 2. The kept place is looked up first.
- No test held the line that applies the lane rule. The choice is one pure function now; four faults put in (never the
  main lane, several threads asked too, the place ignored, a place kept for one lane only) are each noticed.
- Numbers without what they were counted over, a lane said twice, and "kind" where short and single now share a place.
- The new test's paths were imports to the keys, so some 36 test files reached tests/guided-ab.test.ts. It compares names;
  the docs' tests beside it did the same and do now too.

**Tried and dropped**, played on the history (804 runs, 7,136 min of waits as queued):

- An order by time waited over time expected: 7,263 min for the short jobs, 7,889 with the single ones.
- The same choice of lane for jobs of several threads: 6,736 min against 6,053 with the one-thread jobs alone. In the main
  lane they take the single jobs' slots.
- A premerge as a short job from 5 min instead of 2: one run of 61 moved in 72 h, nothing saved; in the week before two of
  65, 5,502 → 5,430 min.

**Dead ends:** the first rule for the probes' data took "." and "/" for places (100 files). A test's path string as a file
instead of a module: 72 → 71 files, no seconds.
