## 2026-12-23: Round 109: the kit compiler at a tenth of the time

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
model, the names, the folded parts or the refusal as text. `speed --against`
times both compilers in turn.

*The simplest version considered* is steps 1 and 2 alone; step 3 only as far
as the target asks. *Not planned:* two stages, kits first and gear after. It
would give the compiler a second value to hand around and every function a side
to be on. If the steps end above the target, what it would buy is measured
before it is built.
