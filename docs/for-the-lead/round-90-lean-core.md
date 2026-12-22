# For the lead: round-90-lean-core

"Code layout" gains the new package, after `packages/cli`'s neighbour `packages/logs`, and "Worktrees" what a checkout
needs for it.

```
@@@ CLAUDE.md
<<<<<<<
- `packages/logs` (`@efsim/logs`): log import and the log check.
=======
- `packages/logs` (`@efsim/logs`): log import and the log check.
- `packages/lean` (`@efsim/lean`): the lean core simulations are moving to
  (docs/design/lean-core.md: its principles bind every change, "Settled
  rules" and the maps of its missing features are kept current there):
  the kit compiler and the comparison in TypeScript, the core in Rust
  (`core/`, built to WebAssembly by whoever loads it, src/build.ts; never
  committed). No command plays on it before stage 3. `node
  scripts/lean.ts match|builds|census|speed|build|lint`; `npm run lint`
  and lint:changed run rustfmt and clippy on it. A new feature: refused
  by name until the compiler (src/compiler/) and the core both know it,
  with a rule's test on a made-up kit (tests/lean-rules.test.ts) and the
  ceilings of tests/lean-principles.test.ts. An engine rule changed while
  both live goes into both in the same round (tests/lean-comparison.test.ts
  fails otherwise).
>>>>>>>
<<<<<<<
Vitest does it itself; the game data is found in the main checkout. After
=======
Vitest does it itself; the game data is found in the main checkout. The
lean core needs Rust: rustup (https://rustup.rs) fetches the version and
the target packages/lean/core/rust-toolchain.toml names, cargo the crates
of its Cargo.lock; setup-worktree says when cargo is missing. After
>>>>>>>
```
