# Lessons learned from 401 friction reports

For someone who starts, or runs, a long software project with AI agents. You don't need to know this project.

## Summary

1. A tool that quietly answers another question than the one asked costs more than a tool that fails.
2. When jobs queue for a shared machine, cut the work first. A cleverer queue helps less.
3. What one agent hands to the next is read as fact. Check its basis against a second source before building on it.
4. Run the cheapest check that could prove you wrong before anything that is slow, or that depends on being right.
5. A check that fails for reasons that aren't yours teaches people to go around it.
6. A written rule doesn't stop a habit. Make the safe way the short way and let the machine refuse the other.
7. Keep the reason for each decision where it is made, also for a decision not to act. Otherwise everyone reconstructs it.
8. Your own tests share your blind spots. A fresh reviewer, tiny made-up cases and faults put in on purpose find the rest.
9. The improvement process grows too: rules, tools, lists. Give each a price, a size limit and a way out.
10. What isn't committed is gone, and a number copied by hand is soon old.

## Where this comes from

The project is a simulator for a video game's battles, checked against recorded fights. One lead agent hands tasks to
several sub-agents, which work in parallel on one four-core machine, each in its own copy of the repository. After a task
the sub-agent writes a *friction report*: what slowed it down, why, and what would help. Every few reports, an *improvement
round* fixes the causes.

**Counted:** 401 reports from 16 November to 28 December 2026, with 1,653 numbered points, and 63 summaries of improvement
rounds. About three in four of the points that have a recorded outcome were marked as done.

**Estimated:** how often a theme came up. I counted points by keywords and corrected the two largest themes by reading 40
hits of each. Take "about one in eight" as a size, not a measurement.

**How to read a lesson:** *Here* is what the reports say, with their numbers. *Why* and *Elsewhere* are my own inference,
unless they say otherwise. The order is my judgement of cost and frequency; the themes that came back after a fix stand
higher.

## The lessons

### 1. A tool must say when it did not do what it was asked

**Why:** a failure is noticed at once. A plausible wrong answer is believed, and the next steps are built on it.

**Here:** about one point in eight, and at least 23 of the 63 summaries name it as a cause.

- A command accepted an option for other random seeds, ignored it and played the usual ones
  ([report](friction-done/2026-12-27-round-151-seeds-that-were-not-the-ones-asked-for.md)).
- A comparison said "unchanged" but had looked at one of three kinds of player. The lead decided on that
  ([report](friction-done/2026-12-26-round-139-unchanged-for-one-player.md)).
- A test run that had been killed printed "pass" ([report](friction-done/2026-11-22-perlica.md)).

**What was done:** each tool was mended when it was caught. That did not stop it: the share of such points was as high in the
last week as in the first two (about 20% by keyword). Each new tool made the mistake afresh. Only at the very end did a fix
go in at the root: every script refuses an option it doesn't know
([report](friction-done/2026-12-27-round-152-a-command-that-ran-nothing.md)). It is too new to judge.

**Elsewhere:** build this into the shared start of all your tools on day one. Refuse unknown or unused options. Let "nothing
found" say what was searched. Let each result name what it covered and what it left out.

### 2. Cut the queued work before you tune the queue

**Why:** four cores stay four cores. A new order only moves the wait from one agent to another.

**Here:** about one point in twelve. Heavy jobs of all agents take turns through one lock. Waits added up to 1,117 minutes in
[one day](friction-done/2026-12-01-round-28.md), later to 1,585 minutes [in a day](friction-done/2026-12-04-round-36.md), and
to 6,600 minutes [in two days](friction-done/2026-12-24-round-110.md), summed over all waiting agents.

**What was done:** round after round changed the order: priorities, lanes, estimates. Some of it backfired. A more honest,
shorter estimate put a job in another lane, where it waited up to five times as long, in part because of that
([report](friction-done/2026-12-25-round-125-slot.md)). The larger levers removed work. Half of a typical measurement turned
out to be a baseline somebody had already measured ([count](friction-done/2026-11-28-round-25.md)), so answers are now kept
and shared. Tests run only when something they read has changed. Branches are merged in batches. In the last week the share of
such points fell from 18% to 7% by keyword. I can't say how much each change did.

**Elsewhere:** write down from the start what each job waited for and how long it ran. Ask first "has this been computed
before?", then "can this change affect it at all?", and only then "who goes first?".

### 3. A claim that is handed on turns into a fact

**Why:** the "maybe" gets lost on the way. The next agent has no reason to doubt its brief, and starts with the fix.

**Here:** of five claims one agent was given, three were wrong, an hour or more each
([report](friction-done/2026-11-18-si-tests.md)). Most of a round went into a mechanism for an effect that "ran only once"; the
recording had merely stopped listing it, and the damage showed it all along
([report](friction-done/2026-12-02-round-33-arcane.md)). A wrong sentence in a code comment decided for months how a class of
results was judged ([report](friction-done/2026-12-02-round-34-kay.md)). A redesign was ordered to remove a cost that turned
out to be 2% ([report](friction-done/2026-12-21-round-79-state-sharing.md)).

**What was done:** tests now re-run the example behind each exception to the rules, and briefs say what is ruled out and what
is still open. It got rarer but came back: a later brief described an error that an existing test already disproved
([report](friction-done/2026-12-21-round-77-rossi-ambrage-crush.md)).

**Elsewhere:** in a brief, mark each statement as "measured, by this command" or "supposed". Make the first step of a task to
check its premise in another way than the one it came from. Ask for the base rate early: how often does this happen when
nothing is wrong? One plan stood for hours until [somebody asked](friction-done/2026-12-23-round-102-log-account.md).

### 4. Cheap checks first, and expensive results last

**Why:** the cost of a mistake is mostly the work done between making it and seeing it.

**Here:** three of six full checks before a merge failed, each after 18 to 26 minutes, the last on a test that takes 24 seconds
([report](friction-done/2026-12-25-round-124-ultimates-in-turn.md)). A job waited 59 minutes in the queue and then showed that
six of its nine inputs were wrong ([report](friction-done/2026-12-21-round-84-c-rules.md)). Large result tables were made before
the code review. The review changed the rule, and the tables were void, in
[one task](friction-done/2026-12-22-round-91-melee-hit-stops.md) and in
[another](friction-done/2026-12-22-round-93-player-delays.md).

**What was done:** inputs are checked before a job queues. One early run names all failures at once. Tables come after the
review. The tools worked, but the step was still skipped when a change felt small
([report](friction-done/2026-12-26-round-134-a-field-s-hidden-readers.md)).

**Elsewhere:** fix the order once: the shared foundation, its small proof, the review, then the large numbers and the texts
that quote them. Run short tests first. Report all failures of a run, not the first one.

### 5. A check may only fail for the change's own fault

**Why:** the first false alarm costs time. The tenth teaches everyone to switch the check off, and then it misses the real
faults too.

**Here:** in the first week, a change to documents failed twice because tests timed out on a busy machine
([report](friction-done/2026-11-16-journal-files-roadmap.md)). The fix went into that one check. A month later another check
had the same fault and [blocked commits](friction-done/2026-12-19-round-71-guard-registries.md). It also refused every code
commit as long as generated files were due, which was the normal state of a branch. Agents then committed with the "skip all
checks" switch ([here](friction-done/2026-12-19-batch-6-mimino.md) and
[here](friction-done/2026-12-21-round-82-enemy-attacks.md)).

**What was done:** tests that only ran out of time are run again alone. A failure that a later commit will mend can be named
in advance, so the rest still counts.

**Elsewhere:** give a check three answers: pass, your fault, not your fault. Count how often people bypass it. That number tells
you about the check, not about the people.

### 6. Rules in prose don't beat habits

**Why:** an agent knows the rule and still types what it has always typed, above all when the safe way takes one step more.

**Here:** some shell forms damaged files and were forbidden in writing. They came back in report after report
([one](friction-done/2026-11-23-round-7-friction.md), [the next](friction-done/2026-11-23-round-8-friction.md)). The agent that
had just built the guard against them [typed one itself](friction-done/2026-11-23-round-9-friction.md). It was the same with
the test data that nobody may look at. It began as [a list of names](friction-done/2026-11-16-si-haste-initial-stroke.md)
in a shared folder; later the names leaked through a cost file, and then through
[the history of its repair](friction-done/2026-12-05-round-50-tools.md).

**What was done:** a guard refuses the command and names the safe form, and a small tool makes many exact edits at once, all
or none. That tool is named in 100 of the 355 reports that say what worked well. Guards have a price: some refused harmless
commands, and two that were each right together cost
[two more steps per commit](friction-done/2026-12-18-round-70-measure-records.md).

**Elsewhere:** when a written rule is broken a second time, stop rewording it. Build the shorter safe way, then refuse the old one,
and let the refusal say what to do instead. Keep secrets in a place of their own from the first day, not on a list.

### 7. Keep the reason where the decision is made

**Why:** the program knows for a moment why it did something, or why not. If that is thrown away, each question later needs
a reconstruction, and the reconstruction can be wrong.

**Here:** about one point in eight is a question that took a hand-made script. The worst case is silence about what was *not*
done: a rule had looked at a case and declined, and temporary print statements were needed to learn why
([report](friction-done/2026-11-27-replay-only-landings.md)). One analysis took four tries to rebuild reasons that the checker had
already worked out ([report](friction-done/2026-11-24-misprediction-stats.md)). Raw inputs belong here too: the import kept what
was needed that day, and the next question [needed the rest](friction-done/2026-11-16-si-haste-initial-stroke.md).

**What was done:** decisions became records with their reasons, and commands print them. Later reports often praise an answer
"at once" or "in seconds". The theme as a whole didn't shrink, since new questions kept coming.

**Elsewhere:** let each rule return "did it", "didn't, because", not just a result. Keep raw inputs. When the second throwaway
script asks the same question, make it a command.

### 8. One fact, one function, and a test against the second copy

**Why:** two copies agree on the day they are written. Later one is fixed. The difference then looks like an error in the
data, and that is where people search.

**Here:** four places built the same list, and a new rule looked wrong until all four had it
([report](friction-done/2026-11-23-ramp-slowdowns.md)). Two lists of one thing ruled out the right explanation for two rounds
([report](friction-done/2026-11-26-bursts-and-cooldowns.md)). Five copies of one small test accepted different inputs
([report](friction-done/2026-12-09-round-68-engine.md)).

**What was done:** merging copies fixed each case. New ones kept appearing, often because the right function was private or in
another agent's file. What held was a test that searches the code for a second reader of the same fact and names the function
to use.

**Elsewhere:** when you merge two copies, add such a search in the same change. Agents write a fresh copy more readily than
they look for the old one, so let a machine look.

### 9. Your own checks share your blind spot

**Why:** whoever misunderstands a rule writes the same misunderstanding into the test.

**Here:** every check passed, and the [reviewer still found wrong damage](friction-done/2026-12-22-round-96-a-hits.md). A
reviewer put 11 faults into the code at once, and [53 of 53 tests passed](friction-done/2026-12-23-round-105-lean-searches.md).
Fifty random fights came out equal, and [none had met the rule](friction-done/2026-12-23-round-96-d-player.md) they were
run for. More than 10,000 random cases missed an error that [180 small planned ones](friction-done/2026-12-23-round-100-lean-removing.md)
around the rule's own numbers showed. In one study the program under test was fed
[parts of the answer](friction-done/2026-12-26-round-138-an-answer-told-to-its-own-check.md).

**What was done:** a fresh agent reviews the plan and the code of larger changes. A script puts faults in, one by one, and
says which no test notices. The reports credit the reviews with finds to the end.

**Elsewhere:** give the reviewer the code and the goal, not your reasons. Ask of a passed test run what it actually met. Break
each new rule once on purpose. For a rule with a limit, test just below, at and above it.

### 10. Know the noise before you believe a gain

**Why:** try fifty changes and some look good by chance. Keep the best, and you keep luck along with merit.

**Here:** a published gain of 4% from ten runs was [−0.1% ± 0.7 on 64 fresh ones](friction-done/2026-11-16-guided-rule-search.md).
Of 12 automatic searches that kept a change, [5 were not confirmed](friction-done/2026-12-22-round-88-casual-lists.md) on fresh
runs. One of nine cases in a table stood out at +3.2%; [on new runs it was +0.3%](friction-done/2026-12-23-round-98-searches.md).
A right rule was dropped because it had [reshuffled the dice](friction-done/2026-12-01-purrchena.md).

**What was done:** winners are played again on unused seeds. Time comparisons alternate both versions and say "undecided" when
they are. It still came back wherever a new table ranked things without its error.

**Elsewhere:** run the same version against itself first; that is your noise. Never confirm on the data you chose with. Let
the tool print "can't tell".

### 11. An average can hide a whole class of errors

**Why:** a mean mixes many small truths with one large error, and a pass rate says nothing about what "pass" let through.

**Here:** 125 hits were wrong by a factor of three for weeks. A lenient match counted them as passes, so
[no headline number moved](friction-done/2026-11-27-zhuang-fangyi-liino.md), not even when they were fixed. A third of another
average came from [one ten-second fight](friction-done/2026-11-27-liino-damage-medicant.md). A prototype's score rose while
14 of 59 cases got worse, [all from one bug](friction-done/2026-12-26-round-136-a-plan-built-on-a-prototype.md).

**What was done:** lenient passes have a column of their own, and a new number comes with the cases it made worse.

**Elsewhere:** beside each average, show the largest single contribution and the cases that got worse. Count "passed with an
excuse" apart from "passed".

### 12. Improvement has a cost too, and it grows unseen

**Why:** each rule, tool and list entry is cheap to add and helps somebody. Nobody's task is to remove one. Everybody pays for
reading them.

**Here:** the instruction file that every agent loads grew from 1,300 words to 21,000 in under six weeks, and it is loaded
again each time an agent's memory is condensed ([report](friction-done/2026-12-26-round-147b-a-replay-for-a-tool-no-replay-reads.md)).
The to-do list of improvements reached [192 points](friction-done/2026-12-23-round-110-triage.md). On sorting, 64 were closed,
many long since solved or met only once. Later a count said 97 open points while the same files held
[42 notes of "closed"](friction-done/2026-12-25-round-133-test-inputs-and-lanes.md). Reports asked for tools that
[already existed](friction-done/2026-11-27-round-21-friction.md), even after a search for tools was built
([example](friction-done/2026-12-25-round-130-team-pages.md)).

**What was done:** a rule for what is worth building: missed at least twice, or hours lost once. A part of the instruction file
moved to its own page, and a test now limits its size. Of 22 old questions, 19 still found their answer by search, against 18
before. The list is down to two parked points, two new reports aside.

**Elsewhere:** set the size limit before the file is large. Ask of each new rule whether a tool could hold it instead. Sort the
list often and write down what you decline, so that nobody proposes it again.

### 13. An agent's memory is a budget

**Why:** when it is full, it is condensed. The plan survives; exact texts, numbers and half-finished edits don't.

**Here:** agents with too large a share ran out in the middle, and the closing paperwork always fell on the fullest memory
([report](friction-done/2026-12-08-round-62-guards-paperwork.md)). One wrote a number from its condensed memory into four
places, and [it was wrong](friction-done/2026-12-25-round-133-test-inputs-and-lanes.md).

**What was done:** it took from [3 December](friction-done/2026-12-03-round-33-friction.md) to 8 December and several tries to
settle. A limit by number of reports failed, then one by points, then one with extra weight for hard points. What lasted: a
weighted limit, a commit after every point, and a fresh agent for the closing work. I found no later report that blames the
size of its share.

**Elsewhere:** commit after each finished piece. Give the summary to someone who starts empty. After a break, take every number
from its source again.

### 14. If it isn't committed, it is already lost

**Why:** an agent's private folder feels permanent while it works there, and it disappears with the agent.

**Here:** the analysis behind a document's numbers existed only in
[another agent's private folder](friction-done/2026-11-23-hidden-holds.md). A rule followed: a script that a document relies on is
committed. It was met again and again ([example](friction-done/2026-12-19-round-72-enemy-clock.md),
[example](friction-done/2026-12-21-round-82-enemy-attacks.md)), up to the newest report, where a folder was deleted between two
halves of a task and [about 100 minutes of runs](friction/2026-12-28-round-159-a-search-cannot-keep-an-operators-presses.md) were
repeated.

**What was done:** a check now refuses documents that cite a private script. It can't see what nobody cites.

**Elsewhere:** before each hand-back, also an interim one, commit the scripts, inputs and raw rows. Let the tool that removes a
workspace list what would be lost.

### 15. Generate numbers, and tie kept results to what they depend on

**Why:** a copied number has no link to its cause. Nothing tells it that the cause has changed.

**Here:** numbers in documents were [old within the same task](friction-done/2026-12-25-round-124-ultimates-in-turn.md). One
character's settings stood in [up to a dozen files](friction-done/2026-12-28-round-158-slot-1-can-t-be-asked-for.md). Generating the
numbers solved half of it: the page was current, and the
[sentences around them](friction-done/2026-12-25-round-130-team-pages.md) still described the old state. Kept results have two
ways to go wrong. Tied to too much, they are useless: a documents-only commit made
[88 test files run again](friction-done/2026-12-25-round-132-early-checks.md). Tied to too little, they are wrong: old numbers
could be [kept under the new code's name](friction-done/2026-12-26-round-140-b-a-fill-that-names-its-code-too-late.md).

**Elsewhere:** write the command beside each number and let a script fill it in. For sentences, have the script list those whose
numbers changed sign or order. For kept results, start with a key that is too wide, and narrow it where you can prove it.

### 16. Divide work by question until the cause is known

**Why:** dividing by files assumes you know where the fault is. In a search for causes that is the very thing you don't know.

**Here:** of five errors one agent was to explain, [four had their cause in files](friction-done/2026-11-26-damage-factors.md) that
belonged to others. At least a dozen reports tell the same. A speed task had the files of earlier speed tasks, while
[the next cost](friction-done/2026-12-06-round-55-rule-driver.md) lay elsewhere. Shared counters clash too: two agents gave
[the same number](friction-done/2026-12-09-round-67-teammates.md) to different things. And two branches that each passed all tests
[broke each other](friction-done/2026-11-22-batch-merge.md).

**What was done:** briefs name files that several may touch with a note. A fix in another's file comes back as a measured patch.
For speed work the file list comes from a profile. It got rarer and didn't vanish.

**Elsewhere:** let one agent find the cause and then divide the repair by files. Give each entry of a shared list its own file,
and hand out numbers in the brief. Test again after the merge, where both sides changed the same area.

### 17. A test should hold the claim, not today's accident

**Why:** a test that compares everything breaks with every harmless change. People then update it without looking.

**Here:** a new descriptive field [broke tests](friction-done/2026-11-16-round-1-friction.md) that compared whole objects. Tests
borrowed an example file for something it happened to contain; when the example was improved,
[they failed](friction-done/2026-12-23-round-98-searches.md). This was noted in the first week and was still there in the last.

**What was done:** helpers compare only the relevant fields, and a test must say why it reads a shared example.

**Elsewhere:** write the claim as a sentence, and assert that sentence. Give a test its own small input. Example files belong to
the users.

### 18. A search answers the score you gave it, inside the frame you gave it

**Why:** an optimiser doesn't know what you left out, and it doesn't say that the frame was the larger question.

**Here:** the best plans found by search were too complicated for a person to play. Simplifying them by hand
[is what won](friction-done/2026-12-24-round-118-new-rotations.md) for the ordinary player. Long searches worked on details,
while a choice they held fixed [was worth 8 to 10%](friction-done/2026-12-28-round-156-who-is-controlled-is-asked-last.md).

**What was done:** complexity has a price in the score, and the large fixed choices are now asked first, with short searches.

**Elsewhere:** before a long search, vary each thing it holds fixed, once and roughly. Put into the score what a person would
object to in the result.

## Where remedies pulled against each other

- **Which version does a waiting job test?** At first the code could change while a job ran, so nobody knew what had been
  [tested](friction-done/2026-11-18-round-4-friction.md). Then the version was fixed on joining the queue, and every later repair
  [lost its place](friction-done/2026-12-04-round-41-tangtang.md). A command to swap the version followed, and was deleted again
  for a simpler rule: a stopped job [keeps its place](friction-done/2026-12-22-round-85-rollouts.md) for 30 minutes. Keep the
  version fixed, and make starting over cheap.
- **Two tools, one question, two answers.** One tool had proven that a change could not affect the results; another
  [ran them all again](friction-done/2026-12-18-round-70-friction-docs.md). Lesson 8 holds for tools as well.
- **Safety against speed.** The stricter the guard, the more often it was bypassed (lesson 5); the looser, the more slipped
  through (lesson 6). What eased it was more precise answers, not a middle level of strictness.

## Only true here

I found no general principle worth a line in the habits of the recorded fights' file format, the game's rules for pausing and
overlapping time, its internal names for characters, or the exact shell forms that this agent environment refuses.

## What this document can't tell

- The reports come from agents that were asked what slowed them. They don't show what nobody noticed, and some praise or blame
  a tool after one use.
- There was no comparison group. "It got rarer" can also mean that the work had changed.
- I read the causes in every summary, and the title and the start of the cause of every point. I read the accounts behind the
  cases I cite and some others, not every report from end to end.
