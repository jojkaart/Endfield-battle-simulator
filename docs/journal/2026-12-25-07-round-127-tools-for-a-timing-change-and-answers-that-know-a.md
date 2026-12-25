## 2026-12-25: Round 127: tools for a timing change, and answers that know a file came later

**Goal:** share 3 of the backlog after round 110 (themes 18 to 22) and points
2, 5 and 6 of round 124's report: tools that cost rounds time, and one kept
answer that could be wrong.

**The one about right answers.** A measure keeps each log's answer under a
key of the code and the data's pins. A listed game file that wasn't fetched
yet read as absent, and the key didn't say so. Shown on a small case: with 52
listed files moved away the key was the same (5ec47f418a98) and the wrong
answer came back after the files did. The keys of kept answers and of test
passes now hold which listed globs aren't fetched. Nothing kept so far is
known to be wrong, and with every file there the keys are the old ones.

**What else changed:**
- *A timing change's quick tests* (theme 18, point 2): `lint:changed` says at
  each commit which of smoke's files have no pass at this code. Round 124
  learned it from a premerge, 18 minutes in.
- *A fight that never ends* (theme 19) is refused with its frame, and measure
  names a job past five minutes.
- *A moved snapshot* (theme 20) says the command that writes it alone.
- *Tests and example lists* (theme 21): both suites were played with another
  list for all five teams and another rotation for seven examples. Beside the
  snapshot five tests failed, far fewer than the reports suggested; they read
  fixed lists now. Round 126, which searches all lists again, should meet the
  snapshot and the examples' own checks alone.
- *team-ab* (theme 22) got simpler: its one-seed check saved minutes on the
  old engine, saves none on the lean core, and had called teams unchanged
  whose fights moved on other seeds.

**Decisions:** three themes asked for new options (`snapshots:update
--kits`, team-ab `--variant-patch`, a register of the tests that read
examples). None was built: an existing command does the first two, and the
third would keep a list of files to guard five tests. Eight options went
(team-ab's `--identity-only`, `--force`, `--phase`, `--moved`; measure's
`--patch-edits` and `--variant-edits`, unaided's `--against-edits`,
unaided-at's `--edits`).

**Not a loosened check:** the comparison of the two engines asked for more
than 1,500 landings to know that a whole fight was compared; one list of the
Estella team lands 1,485. It asks now for what it meant: a last hit in the
fight's last ten seconds.

**What the review found:** of the five places that read "not fetched", four
had no test, and `--expect` by a failure's message excused every stopped
example at once. The first have tests (the five faults put in again are
noticed), the second takes the message only with its file.
