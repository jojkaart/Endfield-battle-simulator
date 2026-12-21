## 2026-12-21: Round 87: a lean core, prototyped

**Goal.** The owner believes per-hit work can fall by one or two orders of
magnitude; rounds 79, 81 and 83 measured the engine's suspects one by one
and found no single part to blame. Build the smallest prototype that says
what a lean core costs per landing on the same fight, giving the same hits.
Midway the owner proposed a compiler for the kits that keeps the kit file
format: the prototype's compiler was reported on as its own result.

**Done.** prototypes/lean-core/ (a measurement, imported by nothing):
- A kit compiler: a team's TimelineContext to flat tables, by asking the
  engine's own evaluate, test, eventMatches and skillCosts once; a feature
  it lacks is refused with its kit, trigger and field.
- The kernel: one 40 KB block changed in place. On Si, Mimino, Rossi and
  Akekuri (300 s) every landing and the end state match the engine's over
  32 seeds (worst relative difference 8e-16), and over 96 builds of other
  weapons, gear sets and controlled operators it was never fitted to.
- The rule driver: the same presses at the same frames and the same report,
  32 seeds from both starts. Snapshots and a search's branches. The kernel
  in Rust, native and as WASM, the same to the bit.
- The locked bench: 77.8 → 1.22 µs of CPU a landing for the press schedule
  (÷64), 137 → 2.15 µs for the whole rule run (÷64), 47 to 68 KB → 0.1 to
  0.2 KB allocated; Rust 0.52 µs, WASM 0.77. A snapshot 0.9 µs, a search's
  branch ÷71.
- docs/design/timeline.md "A lean core, prototyped (round 87)": the table,
  what the gain is made of, the compiler, forking, a migration's size and
  order, what it would cost to keep.

**Decisions.** Go for simulations (rules runs, the gear loop, searches); the
log check keeps today's engine, which stays the reference the lean core is
proven against. Tables rather than generated JavaScript: specialised code
for a hit's triggers and conditions gained a tenth at most. TypeScript
first: the design gives the gain, Rust adds little.

**Problems.** Several cores made by one module in a process run at half
speed (V8 shares their feedback): one core that loads any team's tables, or
a module instance each. The bench waited over an hour behind other rounds'
tickets; the matching and profiling ran outside the lock.
