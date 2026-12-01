## 2026-11-28: Game 1.7's data and Kay (batch 5)

**Goal:** both data submodules at game 1.7 (rmxlinux 19d202b, 555me e1c9f3a = 12190603), what 1.7 changes for the
existing kits and the logs (stop if the old logs depend on it), then Kay (chr_0040_sweetpie, the owner's new
favourite): analysis, shared mechanisms, kit, logs, examples.

**What 1.7 changes** (the compiled data at the two pins, same code: scratch dumps of loadGameData, every listed
SkillData file compiled and every listed BuffData file normalised, EFSIM_DATA_DIR at each pin):
- Loads only after two loader changes: BattleConst drops charDmgResistMinValue (nothing reads it: optional now);
  Camille's battle skill wraps its Vesperwings spawn in an IfElse on CheckPartTagMatch whose match side replaces an
  enemy part with its main body (decided false for one enemy; at 1.6.4 only notes change). 1.7's four new node
  types listed (skillTypes.ts).
- Values a replay could read: SP source type 0 → 3 for the battle skills' SP of Snowshine, Catcher, Estella (her
  natural `atb`), Zhuang Fangyi, Purrchena and Arcane's combo, Si's attack 5 0 → 1 (only four weapons filter SP by
  type, wpn_sword_0012/0016/0019 and wpn_lance_0015, and no development log puts one on these operators: Estella
  wields polearms 0004/0010/0013/0014, Snowshine and Catcher greatswords, Zhuang Fangyi Lone Barge, Purrchena
  swords 0023/0026); stackingType 4 → 1 for Lustrous Carmine's and Beacon of Duty's buffs and 7 → 1 for Typhoeus's Barrage
  Array debuff (a stack group: each reapplication an instance of its own; Lustrous Carmine's moves logs, below); Zhuang Fangyi's talent mark's cap a
  literal 3 (the same 3); Liino's music tags gain two tags (nothing checks them); every enemy loses the DmgResistScalar
  attributes 81–85 (the cross-check of the points the engine reads); Si's ink phantom lasts its soul's time + 2 s
  (×1.2 before; not built), Deepfin's and Last Rite's fake Cryo consumption only with no target, Tangtang's ultimate
  renumbered sites, the Endministrator's combo a literal-0 unit gone. No operator's, weapon's or gear set's
  compiled values changed; 15 new gear pieces, 73 stages, 19 enemies, Kay and Minghe.
- Every example (39 scenarios, the bump's code at f8ab5b5) simulates to the same total under both pins. The logs:
  see **Measured**.

**Kay:** the gap report (docs/kit-batches/batch-5/chr_0040_sweetpie.md, 26 rows; batch-5.md) found three gaps: G1
pickups on the battlefield (her thrown weapons, her ultimate's Picnic Snacks: no positions), G2 the compiler not
following DelayTriggerAction (her combo), G3 her combo's path by distance. Built: skillCompile.ts and reachedFiles
follow DelayTriggerAction (G2), an application `forcedBurst` (status.ts: a hit that creates the common burst buff
itself; a kit hit with `reaction: burst` under the status's key isn't paired with the log's burst), her kit (weapons
and Hot Edgy Naives as stacks; the battle skill's three salvages with Bottomless Arsenal's layer; the bash by min(naives,
3) with forced Combustion at 3; the combo's window on a Nature infliction or a burst with a weapon in hand; the
snacks' SP as kit assumption `kay-pickups`, `none` default), Sweet Deal and Raid Comet. Weapons come back only by her
battle skill: 33 of 37 salvages in nine screened 1.7 logs are within 1.5 s of one.

**Logs:** nine screened (`zmdlogs screen --fetch`), three imported as development logs (af7c, 2ca3, 543f: three
accounts). Kay's first checks: 0 plain in each, every hit one factor off (Typhoeus 4, Arcane 3 plain in af7c). Fixed:
Sweet Deal's ATK buff as layers (`maxStacks: "max_stack"`: the logs list three on every teammate), and Kay's
attribute nodes fitted per log (0, 2, 0: fit-build; her nodes' materials, Kay being new). Kay now 43 plain / 1
mismatch (af7c), 27 / 0 (2ca3), 33 / 4 (543f); Typhoeus 103 and Arcane 61 plain in af7c. Left: 543f's 30.02 s bash
(a replay-kept tail used the naives first: open-problems "Kay (game 1.7)"). In-game test 114 (the snacks).

**Measured** (the bump alone: f8ab5b5's code, every log, `measure --at f8ab5b5` once with `EFSIM_DATA_DIR` at the
1.6.4 data and once at 1.7, their verdict files compared; scratch/cmp-verdicts*.ts): **1.7 changes verdicts of
logs played on 1.6.** 5 development logs move (zmdlogs-4e5e, pending 012a, 6339, 9c0b, d572: every one with Camille
on Lustrous Carmine; Camille +1 mismatch in four, Laevatain +1 in 9c0b, a few plain → assumed in d572), 2 of 13
hold-outs differ (a count only). The cause is Lustrous Carmine's buffs' stackingType 4 → 1: with that one value kept
at 1.6.4's in f8ab5b5's data reader, 4e5e is the same under both pins (scratch/hits-both.ts; 4e5e 58.88 s, Camille's
Hunter Pursuit 15111, match → mismatch 14822). The brief's stop: the bump is committed on the branch, not
snapshotted; the data per game version is the lead's question (the fixtures already record their data pins,
`provenance.verifiedAgainst`). Team numbers: all 39 examples simulate to the same total at both pins (f8ab5b5's
code), and team-ab of the Kay work against f8ab5b5 on 1.7: every team's fight the same.

**Dead ends / problems:** every A/B tool builds the other side in a worktree that reads the main checkout's data, so
`identity.ts --base` and `measure --base` can't see a pin bump (both sides 1.6.4); the bump was measured with
`EFSIM_DATA_DIR` and `--against-snapshots`, and the first run's `--hits` phase (the snapshots' writer at 00db2f8,
which can't load 1.7) failed after the measure itself (friction report). HEAD can't load 1.6.4 (Kay's kit needs her
files): the data is now one version for every log (the report's question for the lead).
