## 2026-12-08: Round 65 A: the unaided simulation of the logs

**Goal:** measure the simulation's own error on the development logs, which
the log check hides (it places every cast at the log's frame, holds the
clocks the log shows held and reads unjudged buffs from the listing), rank
it by cause and fix what can be proven.

**Done:** `efsim zmdlogs unaided <fixture…|--all>` (packages/logs/src/unaided.ts,
its CLI module, tests/unaided.test.ts; docs/design/tests.md "The unaided
simulation of the logs"). The presses the check's replay made are played as
a rotation, each no earlier than its logged frame, per operator in order
(across operators the head that starts first goes first), the attack input's
chain presses before a logged step; everything else the engine's. Per press
the gate that held or dropped it and its own hold; a short ultimate (or SP)
topped up at its logged frame (`--strict` drops it); a basic attack the
engine refuses cast as the input's step; a held combo names what opened the
check's window; crits rolled where a crit trigger is in the team, as a search
plays (searchCritMode). Per fight and operator the damage against the log's
by bias.ts kind; over fights per operator beside the check's mean bias from
measure's kept records. Development logs only: no hold-out is run.

**Found** (94 fights against one target): a fight's total −35.0% on average
where the check's per-operator bias stays within ±2.3%. Ranked in
docs/open-problems.md "The unaided simulation of the logs, round 65": the
team's buffs and statuses the simulation doesn't reach (per hit, not per
count: ten fights' controlled basics 3669 a hit against 11948, with more
hits), the log's own holds (2ca3: Typhoeus's ultimate spans 7.23 s of log
time for 2.31 s of world time; her hover ends in the simulation), combo
windows (786 of 1669 combo presses held or dropped; the check had the
opening event for 593, neither side for 193), energy (later ultimates short
95 of 221 against the check's 6 of 222: the simulation's hits, not the kits'
values), cast locks (drift and the placement's grain) and teammates' own
attacks (+54% steps, +31% damage).

**Decisions:** no engine or kit change: none of the causes is a single
mechanism the logs prove; each is a cascade or a calibrated reading
(teammate-pause, in-game test 101) that needs its own check first. The
measure's own defaults were chosen so one gap doesn't hide the rest: a short
ultimate topped up (otherwise its damage and what it enables go), the input's
step for a refused basic (as the check's replay makes it), rolled crits
(expected crits never build crit-triggered layers).

**Dead ends:** the first runs, with dropped ultimates and expected crits,
read −64% on ten fights; most of that was the measure (5082: Yvonne's whole
ultimate chain dropped for 78 energy).
