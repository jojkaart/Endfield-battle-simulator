## 2026-12-23: Round 105: the rule searches play on the lean core

Goal: step 2 of the lean core's stage 3
([lean-core-stage3.md](../design/lean-core-stage3.md)): whatever only asks for
a list's DPS plays on the core, and the old example checks go.

**Done.**

- `efsim rules --guided`, `gear --rules`, `gear-loop` and `diagnose`'s DPS and
  marginal values play on the core alone (cli ruleruns.ts `SearchRuns`), in the
  command's own thread. A team or list it can't play is refused before the
  first fight, by what it lacks. An edit or a loadout it can't play is left out
  and named in the report; so far only a dive.
- The old engine still plays what a kept list's fights are looked through for,
  the rollouts and the diagnosis' tables, on its workers. No DPS a search
  compares comes from there.
- `checkRuleRun` and its helpers are deleted. The example checks are the core's
  for everyone: the searches, the example lists' test, rule-runs.ts and
  rollouts.ts.
- The core learnt a rule's finisher: the attack button while it is one, so that
  a rule can put it before the skills of the rules below. The cues "so many
  stacks of Vulnerable" and "so many ultimates ready" are said with conditions
  it had.
- `efsim rules` plays 48 seeds where it played 5, gives both starts and their
  mean, which is what the team pages quote, each with its error, and says
  whose reaction times the Robustness line is about. The first build of the
  core in a checkout says so on stderr.

**Numbers.** Ten guided searches, the five example lists and the five weakened
ones, end with the same final list as on the old engine, for 1,239 s of CPU
where it took 2,969, and `gear-loop`'s two rounds take 617 s where they took
1,780 (docs/design/rules.md "The search on the lean core"). In
400 random fights of random teams and 150 random lists for the casual player,
whose rules may now press the finisher, both engines agree but once: a Link
given while a stop runs, a known difference.

The plan had hoped for about 85 s for `gear-loop`. It hadn't counted the
rollouts, which came after round 81 and stay on the old engine until stage 4.

**The code review** found no wrong number, but hardly a test: 11 faults put
into the searches at once left every test passing. tests/rule-searches.test.ts
now has each search on fights of 20 s, its numbers compared with the same
lists, gear and seeds played apart from it. Each of the 11 faults alone fails
a test now, and so do eight more for what else the review found:

- `gear-loop` took a confirmed list that fails the example checks more often
  than the one before, which `rules --guided --out` wouldn't write. It no
  longer does.
- `rules --guided` with several lists, and `gear --rules` with a second start,
  refused a later one only after minutes of playing the first.
- A report on one seed said "± 0", and `--compare` called its difference "a
  gain beyond twice its standard error". One seed now has no error and settles
  nothing.
- A finisher of an operator who has none is refused by name, as before.

**Decisions.**

- Lift, Knock Down and Crush are no longer offered as cues: they are over at
  once, and a player can't wait for them.
- scripts/probes/speed/search-census.ts is deleted with the batches it
  counted: it answered round 81's questions about the old engine.

**An old error found.** `gear-loop`'s final comparison said "worse" of every
runner-up that differs beyond the noise, one that did better too, since the
command came (d0f960f1, 2026-12-19). The two pages with its results (round 71)
quote only ties and losses with their numbers, and those are right. Whether
one of their runs had a better runner-up printed as worse can't be told: the
printouts weren't kept.

**Seen on the way.** On three example teams both engines' searches still find
a little (48 fresh seeds: the owner's team +0.9% ± 0.5, Ink Melt +0.9% ± 0.4,
Typhoeus with Perlica +2.1% ± 0.6). No list was changed here.
