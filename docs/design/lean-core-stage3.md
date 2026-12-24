# Stage 3 of the lean core: the plan (round 103)

The first commands play on [the lean core](lean-core.md#the-migration). Measured before anything is written: every example team
and variant, both starts, 8 common seeds each (208 fights of 300 s), all of them played by both engines.

| one 300 s run | old engine | core |
|---|---|---|
| playing a rule list | 260 to 590 ms | 8 to 19 ms |
| the example checks on it | 140 to 990 ms | 3 to 130 ms (step 1) |
| compiling a team first | in the run | 20 to 85 ms |
| `efsim rules`, one list (15 runs, 5 of them checked; a loaded machine) | 10 s, 19 s of CPU | 1.9 s, 0.9 of it start-up (step 1) |

## 1. The steps

Each merges alone. Done: step 1 (round 103), step 2 (round 105; what came of it: rules.md "The search on the lean core") and
step 3 (round 107; section 3, "Looks").

1. **`efsim rules`, the report and the table of lists**, with `--json`, `--by-kind`, `--per-seed`, variants, players and the
   example checks, and scripts/team-ab.ts, which reads them. *Deletes* the older random search, `rules --search`
   (`searchRules`, `paretoFront`), instead of moving it: `--guided` finds what it couldn't (rules.md "The guided rule
   search"), and no team page uses it (decided in the plan's review). In the core go the damage of the first minute and the
   adding up of seeds. *Measured:* the report of every example team, as text, against the old engine's; the 208 fights once
   more, all equal with round 101's Corrosion; the command's time.
2. **Whatever only asks for a list's DPS**: guided search's candidates and their checks, `gear --rules`, `gear-loop`,
   `diagnose`'s marginal values with the run they are measured against. *Deletes* the old checks (`checkRuleRun`,
   `exampleChecks`' play of its own), once what else calls them has the core's: rule-runs.ts (`measure --with-rule-runs`),
   the search census of round 81, alloc-census.ts, rollouts.ts and tests/policy-checks.test.ts. *Measured:* the same final lists as before
   on the five example teams and their weakened lists (guided-ab.ts); gear-loop's two rounds, 4,086 runs in 1,780 s of CPU
   before.
3. **`diagnose`'s statistics** from the record below. *Deletes* `diagnoseRules`, which looks at the old engine's state on
   every frame.
4. **Contribution on request**, `rules --contribution`, and `controlledAttackSp` beside it. *Deletes* contribution.ts's
   reading of the old engine's landings, and what the old engine keeps for it alone: `attribution`, `poiseDealt` and
   `LandedHit.status`. Each landing's inputs stay: the log check reads them.
5. **The last refusals and the docs**: the eight stage enemies refused by a field, and a changed engine reading where
   somebody compares under it; every table of the docs made again.

Against the lead's guess, the searches come before diagnosis: they are the owner's long waits, and need no new statistic.
What of the old engine stays after step 5: `playRules`, for the guided search's analysis (stage 4; the rollouts are the core's since round 111) and as
the fallback. Until then the analysis runs there and only its findings are used: every DPS a search compares is the core's.
The search's test that a run played again for its analysis gives the same DPS goes, since two engines play them.

## 2. Which engine plays

**The report and the table** compile everything they will compare (each list, start, variant, player) before the first fight.
If the core refuses any of it, **all of it** plays on the old engine; there is no option to choose. The first line says it:
"played on the lean core", or "played on the old engine: the core lacks <the names of the gaps>". That goes for every number
in it: the reference line plays the scenario's own rotation on the core too.

**Everything else refuses** what the core refuses, naming the gap: guided search, `gear --rules`, `gear-loop`, `diagnose`. A
search on the old engine couldn't check the lists it writes. The cost, taken knowingly: no search against the eight stage
enemies or under a changed engine reading until step 5.

- *Refused today*: 42 of the 451 enemies (lean-core.md "What is refused"); a changed engine reading (`--assume`), but for
  seven that play in any; stage factors and clock holds; enemy actions at times of their own (`--attack-every`), `--dodge`
  and `--reach-share`; food that ends early; dives; a few cues. Kit assumptions, player profiles, any reaction delay
  (`--reaction`, and the report's bot and slow player: one table of the compiler) and both crit modes play, and so does every
  kept kit: changing gear is never refused.
- *The old engine gives the fallback's DPS, shares and kinds, and nothing more.* No checks (the report says "not checked").
  Otherwise nothing could be deleted before the last refusal is gone.
- The cues guided search itself writes that the compiler doesn't know (Vulnerable, Breach, "two ultimates are ready") are
  said with conditions the core has: no Rust. Lift, Knock Down and Crush are over at once, and the search stops proposing
  them.
- `--contribution` plays on the core since step 4; where the core refuses the team or the list the report has none, and says
  what is lacking.
- **Two engines are never paired.** Every `--json` record names its engine. team-ab.ts puts `--variant`'s two sides into one
  `rules` table, which plays them on one engine; `--base` refuses to pair records of two.

## 3. Statistics

Three things, and TypeScript works out every report from them:

- **Sums, always**, of each fight by itself (a call's seeds were added up, and every ± needs them apart): damage, landings
  and crits by hit and by status, the opener's end and damage, each press with the step of a rule it was for, each
  press given up. Two additions a landing. The sums of SP and energy by source are gone (round 107): no report read them,
  and the record has each gain.
- **A record, on request**: lists of what happened, told by the module that knows. The landings: 2,950 of them cost 2 ms, a
  fifth of a run, with writing and reading them. From these alone come damage by minute and the crits' spread. Each gain of
  SP and of energy: from what, how much, and what the full bar lost of it. What the enemy suffered: each event of a status,
  whose and how many stacks, and each blow to the Stagger bar, at its place among the landings.
- **Looks, on request** (below), and with them on each landing what raised it, each with its zone and amount.

**Looks.** The plan was a list of beginnings and ends: each buff, status, Stagger, icon and rule. Round 107 keeps instead what
somebody who looks at the fight sees (looks.rs `Look`): the buffs that are on, the enemy's statuses and Stagger, a full SP
bar, whose ultimate and whose combo icon is lit and behind whose, which rules are called for and which of these the player has
noticed. The player takes a look before each press and after a frame's last one, and keeps it if it isn't the one before.
Why: beginnings and ends would be told from many places, each of which can forget one (a buff ends by its time, by
a use, by a trigger, by the end of a cast, by a better one of its group), and every rule changed later would have to tell
them too. A look is one function that asks what the rules themselves ask, and no rule knows of it. The tables count frames
or ask for one moment, and a look answers both without putting anything together again. It costs only the fight that asks: with
its looks, its raises and the tables worked out, 300 s take 52 ms instead of 11, of which the record alone is 3.

*What a look can't see* is what begins and ends between two looks of one frame: a buff given and used up inside one press, an
infliction that becomes a reaction on the frame it lands. No table of today needs it: the uptimes are of whole frames, as
they were, and what raised a hit is told by the landing itself, not by what is on (a buff used up as the cast begins raises
that cast's hits, and its uptime can be 0). A question about such a moment is one for the record.

*What raised a landing* is what went into its zones, wherever they are from: a reaction has the DMG bonus of the moment before
the triggers on it, a tick the ATK of an earlier one, and each brings its raises along (zones.rs `take`, `set_whole_atk`).
`node scripts/lean.ts match` and every made-up fight of the tests compare the buffs of each landing with the engine's.
The list is kept in `Zones` behind a flag. A second walk over the buffs for the report alone would be a second place that
says which buffs count, and cost every fight 2% more instructions, since the compiler then no longer folds the walk into its
callers; a type for each of the two would have doubled nearly the whole fight.
A fight that doesn't ask pays for all of steps 3 and 4 with 0.6% more instructions (29,843 to 30,036 a landing): half is the
flag, asked at each raise, the rest the empty list that goes along and a branch wherever something would be recorded. Asking the
flag once a landing, with the walk compiled once for each answer, cost 1.2% more instead: the same loss of folding.
Timed (`lean.ts speed` under the lock, against 93b22be5): a rule run ×1.000 (0.973 to 1.027), its presses alone ×1.009
(1.003 to 1.015).

**Step 3 against the old engine**: every number of `diagnose`'s tables, 23,574 of them, on the five example teams and the
variants, from both starts, for the 0.3 s player and `casual`, two seeds each (104 fights). All equal but for three things:

- *Lift, Knock Down and Crush* have no row among the enemy's states: they are over at once (section 2).
- *Behind whose icon* a combo waited, where two older icons had come up on one frame: the old table named the one that comes
  first in the engine's list of windows, this one the one the shared key fires next. How long it waited was the same.
- *Battle skills a minute* are the presses now. The old table counted the battle skills a trigger casts by itself as well:
  Liino had 3.2 a minute where 1.0 are pressed.

### Step 4: what contribution reads

The credit's rules stayed as they were (rules.md "The contribution report", "The SP share"); only where they read from
changed. Two changes the owner decided came after, each a commit of its own: a recorded burst isn't SP-funded, and the
energy share (rules.md "The energy share").

*From the core, on the fight that asks:*

1. **What raised each landing**, there since step 3, with two more sources: a raise is of a buff, of a status (Corrosion's
   resistance, Electrification's and Breach's damage taken) or of the Stagger. All go through one `add` (zones.rs), and the
   checked build asserts on every landing that a class's start and the raises make its zones: nothing can be missing from
   the list, now or for a later kit.
2. **What the enemy suffered**: the core's own events of statuses (an infliction, a reaction made or forced, a burst
   applied, Vulnerable, a physical status, a Shatter, an infliction used up), each with its operator and stacks, and each
   blow to the Stagger bar: whose, how much of it the bar took, whether it broke it. One list, in the order things
   happened, each with the number of landings before it. Who made each stack is counted outside (contribution.ts `Makers`),
   and no status in the core has to carry names. An infliction says how many stacks were there before, as Vulnerable does,
   or a stack made after the others ran out couldn't be told from one on top of them.
3. SP and energy by source, there since step 3; what the casts cost, and whether an energy gain has the efficiency in it.

*From the compiler, beside the fight:* what each zone of a damage class starts at. A landing's base is these starts and its
strength; what is above it are the raises, in the unit of their zone, so that the shares inside a zone are their amounts
(ATK and the attributes' bonus as each would add alone, crit rate and crit damage by the two-way split). The model has the
starts already.

*The auxiliary data goes.* The owner asked for it so that what the compiler folds into a number still gets its credit. That
matters only where a teammate gave it, since an operator's own part is their base either way, and no teammate gives any:

- What a damage class starts at and what a hit's strength is made of come from one build (`computeStats`: its level, gear,
  weapon, talents, potentials, food), the hit's own numbers and the enemy's data.
- What a kit gives others, for the whole fight too (Gilberta's Messenger's Song), is a buff its trigger gives. The core has it
  as any other buff, and its raises name the giver.
- What the fight itself would give everyone (a stage's team buff, fight-wide modifiers) is refused by name.

Measured: each of the 147 kits (operators, weapons, gear sets) put into a team moved none of the 16,790 folded numbers of
its teammates, while taking one teammate's gear off moved 3,066. So the auxiliary data (`folded.ts`: the parts of each
folded number) is deleted, and a test with a made-up kit (tests/lean-border.test.ts) holds what it was for: a teammate's
permanent buff moves no start and no strength, and its raise names them. The old engine does the same, so no credit changes
by this.

The old engine's report is deleted with what it kept for it alone (`attribution`, `poiseDealt`, `LandedHit.status`,
`inflictionBy`); what is left there are the names of sources (sources.ts), which its `byKind` has too.
`controlledAttackSp` is one fight an operator, with no rule and only basic attacks. *What changes for a person:* a team or
list the core refuses gets no contribution, by the name of what is lacking, and the rest of its report as before.

**Step 4 against the old engine**: every credit by operator, source and hitter, the SP income and the controlled operators'
SP, 11,103 numbers and 104 rates, on the five example teams and the variants, from both starts, for the 0.3 s player and
`casual`, two seeds each (104 fights). All equal but 11 credits, by at most 0.07% of a fight's damage, where the old report
was wrong: it asked who had made the last Electrification or Corrosion up to a landing's *frame*. So a landing that came
before a new one on that frame, and the new one's own damage, which the earlier one raises, went to the makers of the new
one. By that rule the port gave every number of the old report. The largest: Perlica's part, as a maker of Electrification,
of her own hits, on the team of Si, Mimino, Rossi and her from empty bars (`casual`, seed 1001): 121,714 before, 130,915 now.

### Who asks for what

`diagnose` asks for the record and the looks, on its own seeds, as will the guided search's analysis once it plays on the
core (stage 4), and `rules --contribution` the raises. `efsim rules` asks for the landings alone (damage by minute, the
crits' spread). Whatever only wants a DPS asks for none of it: the searches' candidates, `gear --rules`, `gear-loop`, the
marginal values.

A report asks for the record on its own seeds; no search does. So lean-core.md's principle 7, which promised uptimes and
breaks in every run, now says "sums always, a record on request" (the owner: contribution "does not need to be part of every
fight").

**The checks** are three. "The press cast what the button showed" and "the run can be replayed" hold in the core by how
it is built: a test shows it once, no report asks again. "A press cut its operator's own ultimate short" stays, and asks what
would have been without the press. The core gets two small things for it:

- *A fight by presses that leaves out what couldn't start.* Without the judged press a later one may have no window, no SP
  or no second stage; played all the same it would bring back round 84's false cuts. The old check presses such a one as
  soon as it can start, and so misses some cuts (rules.md "Checks on a run").
- *The buffs that are on at frames asked for*, with the end each would have. Looked at before a press and 2 s after it, with
  the press and without: gone with it and on without it is a cut, and the end it would have had is what a guard waits for
  (`guardEdits`).

A buff only damage reads (Rossi's `ult_crit_damage`) is cut only if a later hit of the fight without the press has it. That
needs nothing of step 4: the compiled fight says which damage classes a buff raises, the landing its class, and the look at
the buffs whether it was on. A test holds that no such buff has a condition, which would need more.

**Ceilings**: step 1 fits under them, by what it deletes. Step 3 took 162 lines and no kind or state field: about 80 the look
and what takes it, 60 the raises, 30 the gains and what a full bar loses.

## 4. Many at once

- What plays on the core plays in the command's own thread, **without workers and without the lock**. A worker takes about a
  second to start, in which the core plays 100 runs. So a command takes one of the machine's cores and leaves the others.
- gear-loop's 4,086 runs should take about 45 s on the core, and its hundreds of teams about 40 s of compiling. Only a batch
  *measured* over some minutes gets workers again; these then get compiled fights and load the core alone.
- **That isn't the whole of a search.** Its analysis of a list's fights and the rollouts (until round 111) stay on the old engine until stage 4,
  with workers, cores less one, and the lock. In one measured search the rollouts took 1,961 s of CPU against 385 for all the
  rest (rules.md "Rollouts from the list's own fight"). So until then guided search and gear-loop stay long jobs, unless
  `--rollouts none`. The fallback keeps its workers too.
- Start-up is then half of a short command. Loading only the asked command's modules would save 0.09 of the 0.67 s that
  loading the CLI's code takes, not the third that would have been worth it, so step 1 left it.

## 5. What a log's account will need

Named here, not built. Round 102's account gives every press and hit of a log one fate. Of a simulated log the core would have
to say, for each press it was given: played on which frame, as which skill, or not at all; the gate that held it and for how
long; and what it lacked (SP, energy) if played against the rules. The landings by cast say the rest.

## 6. What a person will see change

**Since round 101 nothing: all 208 fights are equal but for rounding**, in every number of a report. As planned, before it,
nearly nothing: 186 of them were. The mean change of a team's sustained DPS, and its worst fight's:

| team | full start | from zero | worst fight |
|---|---|---|---|
| Si, Gilberta, Rossi, Akekuri | −0.05% | −0.01% | 0.17% |
| Typhoeus, Arcane (INT), Liino, Perlica | −0.02% | −0.06% | 0.13% |
| Estella, Si, Akekuri, Arcane | 0 | −0.01% | 0.11% |
| Si, Arcane, Rossi, Akekuri | −0.00% | −0.00% | 0.03% |
| the nine others | 0 | 0 | 0 |

All 22 fights that differed had one cause: a Corrosion inside two overlapping stops grew on in the old engine and was held in
the core. Round 101 settled it: both hold it now.

One list's fights differ by some 4% from seed to seed, so no comparison in the docs turns on this. The tables are made again
once, in step 5, with round 98's lists.
