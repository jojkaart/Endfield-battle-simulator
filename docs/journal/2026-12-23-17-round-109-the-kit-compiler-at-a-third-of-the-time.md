## 2026-12-23: Round 109: the kit compiler at a third of the time

Goal: the gear search compiles a team for each candidate, and compiling one
costs more than two fights. The owner expects an order of magnitude: 2.3 ms
where it takes about 20, on examples/variants/si-gilberta-rossi-akekuri and
examples/typhoeus-arcane-liino-kay, the compiled fight the same to the byte.

**Plan.** The compiler's shape stays: the same files, the same parts, each
function still said once. Only how a part finds what it needs changes:

1. *Who hears an event* (listeners.ts, a third of the time): `hear` asks each
   of the team's triggers about each of about a thousand events, and copies
   the trigger's `on` each time. Instead the triggers are sorted once by the
   event types they can match (the engine's `onEventTypes`, which its own
   `runTriggers` uses and a test holds), and `hear` asks those of the event's
   type.
2. *Damage classes* (classes.ts, a quarter): what a panel gives each zone is
   worked out once per operator, not per class and zone; the buffs that reach
   an operator with some modifier are picked once per operator; an equal class
   is found by its text in a Map, not by deep equality.
3. *What is left* after those, by profile: a value worked out twice in one
   compile is worked out once, a list walked for each entry gets a Map where it
   is made.

Proof: `node scripts/lean.ts models --against <ref>` (new) compiles the
examples, the census' teams, other builds, random teams, made-up kits and kits
with one thing changed at random by both commits' compilers, and compares the
model, the names or the refusal as text. `speed --against`
times both compilers in turn.

*The simplest version considered* is steps 1 and 2 alone; step 3 only as far
as the target asks. *Not planned:* two stages, kits first and gear after. It
would give the compiler a second value to hand around and every function a side
to be on. If the steps end above the target, what it would buy is measured
before it is built.

**What came of it.** ×0.30 of the CPU on both teams (95% 0.28 to 0.32; 17.7 →
5.2 ms and 24.5 → 7.4 ms, medians), ×0.38 for the first compile in a process
(78 → 31 and 108 → 41 ms): 3.3 times faster, not ten. The best of 40 say 15.1 →
4.0 and 23.0 → 5.8 ms. The target of 2.3 ms isn't reached; lean-core.md "Speed"
has the table and what is left.

- *The listeners* ask by the event's type: 55,167 questions became 7,590 and
  94,900 became 14,923, of which 560 and 638 are answered yes. The largest gain.
  Filing them by the skill, buff or status they name too, the owner's idea,
  left 2,187 and 2,943 and took the compile to ×0.27. The code review found
  that the names are a second copy of part of the engine's `eventMatches`: a
  made-up trigger on a heal that names a buff was missed without a word, and
  one filed under a wrong name passed the test and `models`. 46 lines for a
  tenth of what is left: out.
- *Damage classes*: the panel read once per operator, an equal class found by
  its text.
- *A hit's fields*: taking forty fields out of each hit to see whether one is
  unknown was 0.14 ms; a set of the known names does it, in 21 lines fewer.
- *Taken out again*: numbers of parts by name, the buffs by the attribute they
  raise, the engine's contexts kept, and the engine's rule of what needs a
  fight said a second time. Each bought 3 or 4%, together a tenth, for 45
  lines.
- The compiler is 37 lines longer: the class for a panel's attributes as
  modifiers (classes.ts), the one walk for a buff's givers (buffs.ts), the walk
  that finds the controls a kit asks for (team.ts), which was a search in the
  kit's JSON, and the triggers by type (listeners.ts); the hits are 31 shorter.

**Fewer questions still?** The owner asked whether 2,000 aren't far too many.
Tried on the Typhoeus team while the names were in, its listeners at 0.50 ms: making the events and
the tables with nobody asked takes 0.21; passing over the kinds of event nobody
listens to gains nothing (0.50); and if every status and heal event, the only
ones with a dimension an answer could be shared over, cost nothing at all, 0.32
would be left, above the 0.25 the try was to reach. So nothing was built.

**Proof:** 1,674 teams the same against e0d030ed (`models --against e0d030ed
--lists 200`), none different: 131 of them are the same refusal by name, 3 the
same error of the compiler, on kits changed at random. After the merge of round
107's contribution, 1,686 the same against main 4a9b071d, none different.

**The hand-over,** a second small change: the core looks for the place of a
misfit only after a plain read failed (a load ×0.70 on the Typhoeus team,
inside the noise on the Gilberta team). One running core for all fights, loaded
again when another plays, was built and taken out: the two together were ×0.97
of a candidate on 6 seeds on one team and inside the noise on the other, and
every change of fight cost 2 to 3 ms, which a search on two starts in turn pays
each time.

**For a gear step:** a third of its compiles are a team at its other start. For
all 107 example fights that compile, both starts give the same fight but for
the operators' `energyAtStart`, so one compile can serve both. The place for it
is a play's arguments: the roadmap has it as the lean core's next step.
