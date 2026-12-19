## 2026-12-19: Gilberta at the owner's P2 in the examples

**Goal:** match the examples to the owner's account. The owner (2026-12-19): "None of my 6* operators are at P5.
They're mostly at P0", and "The only limited operator that I have some dupes for is Gilberta. She's at P2."

**Done:** Gilberta's potential set to 2 in every example that builds her: examples/gilberta-usp02.json (P0 → P2,
the build antal-focus, camille-gilberta, gilberta-gravity-field, rossi-gilberta and si-laevatain-liino-gilberta
read) and the inline builds of fluorite-gilberta and typhoeus-gilberta (P1 → P2), endministrator-crystals and
estella-solidification (P0 → P2). Two descriptions that named her P0 now say P2. Every example still plays (`npm run
smoke -- --examples`); the examples' totals moved with her P1 and P2 and were regenerated (`snapshots:update`). No
log moved: the examples are simulations, not log fixtures.

**Also recorded:** the owner's answers to in-game tests 43 (the controlled 5th aerial shot is always a Power Shot)
and 36 (one combo cooldown bar per operator: Typhoeus's two combos share it), both what the engine had; the roster
note in docs/roadmap-details.md (6-stars P0 but Gilberta P2) and a potentials note in docs/in-game-tests.md: a test
needing another 6-star above P0 isn't asked of the owner. None of the four rules teams has Gilberta, so team-ab's
numbers don't move.
