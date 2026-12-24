## 2026-12-24: Round 121: a Link pressed for on its hit's own frame, the Decisive Assault, a dive that hits nothing

Goal: three errors round 120's README table names that a simulation of a team
would repeat. One of them does; the other two were the log tools' own.

- **Which ultimate takes a Link stack: the one pressed first, all of them, at
  its cast's start.** The data (the Link buff's handler of the event "casts a
  skill") and about 28 near pairs of the logs, down to 0.14 s apart, say the
  same; 4e5e's second ultimate was pressed before the first one's first hit, so
  it isn't the hit. Both engines had it so; tests/lean-rules.test.ts holds it in
  the lean core now. The error was the replay's: Camille's Link comes in the
  same action as her combo's hit, the hit was pinned at its logged frame and the
  Link was not, 0.2 s later, and the ultimate pressed in between held it for its
  whole stop. drivers.ts `withItsHit`: a delayed action of the cast's own
  timeline has come by the logged frame of the hit it shares its frame with.
  4e5e −3.3 → −0.9%, plain 265 → 292; 40d9's stack is right too, its total
  0.2 → 0.4%.
- **Two wider forms of it were worse** (whole measures): moved later as well as
  sooner, 14 development and 5 hold-out logs (the log stamps a batch at its end,
  so a late stamp proves nothing: Liino's song began after its own first beat);
  for projectiles too, 2523 and 9238 (Mimino's bomb only shares the number of a
  frame with a hit).
- **Pogranichnik's Decisive Assault strikes 8 world frames after a slash or a
  teammate's status**, not 25: 13 logged ones at 0.17–0.53 s, median 0.25;
  paired 8 of 9 (4 before) and 5 of 5 (4). The likeliest cause is the rush's own
  1 s slow-down, which spares the Shieldguards; nobody else's hits are late
  after one, though, so the 8 is the logs'. After his own Breach the 25 stays
  (two cases). In a simulation: his team with Si, Rossi and Akekuri 77,376 →
  77,830 DPS (±540 on the difference, so nothing certain); no other list has him.
- **Tangtang's waterspouts are on time.** Where no stop comes between, her
  spouts are on their kit frames; the late ones follow a combo's slow-down that
  holds the whole world longer than the replay's, the known excess. The 172
  against 36 riot spouts of the unaided run were its own: seven of thirteen
  dives hit nothing and are shown only by what they set off, so nothing pressed
  them. unaided.ts makes them now: 161. Tangtang −32.1 → −22.1%, the 97 fights
  −25.3 → −24.7%.
- **Log-only leftovers** (open-problems): 4aa7's and a9d7's Pogranichnik
  ultimates that hit nothing; 9238 16.88 s, where a stack goes to an ultimate
  of the Endministrator's inferred from a Shatter at 13.63 s; de6a 106.74 s, a
  stack probably from a combo of Lifeng's the log lacks after an away stretch.
