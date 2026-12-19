# Batch 6: game 1.7's 2026-12-16 update (Mimino)

The owner (2026-12-18): a new operator, Mimino, is out (the game version
still says 1.7); add her to the simulator. Operators: Mimino
(chr_0039_mimino, Physical, handcannon, rarity 5). The update adds no other
operator.

Equipment: `wpn_pistol_0013` Star of Tomorrow (her signature), the update's
only new weapon; no new gear set. The data: both submodules at the update
(rmxlinux 54b0ea0 "Update 12/16", 555me 76f796f = 12641590), a kept version
of its own, 1.7.2 (packages/data/versions.json: it only adds to 1.7, and a
version of its own keeps every 1.7 fixture's pins); what it changes is in
the batch's journal entry and docs/data-sources.md.

Reports: [Mimino](batch-6/chr_0039_mimino.md).

## Merged gaps

| Gap | Family | Feature | Operators | Status |
|---|---|---|---|---|
| G1 | data compilation | skillCompile.ts follows TickIntervalActionV2 (`tickMode` 1: `totalTickCount` ticks every `tickInterval`) | Mimino's combo and ultimate | done 2026-12-18 (skillCompile.ts ticks(), skillTypes.ts) |
| G2 | positions | Who stands in an aura zone: kit assumption `mimino-zone-reach` (`team` default, `none`) | Mimino (as Kay's pickups and Liino's soundwave reach: positions, each its kit's reading) | open: a kit reading (the logs' teammates fit `team`), in-game test 139 |
| G3 | buff stacking | A stack group's literal `priority` (stackingType 1, no priority key): the loader reads priority keys only | Mimino's zones (Aura02 over Aura) | kit interim (the Temp zone not given while the Armed one lasts); shared if another group has one |

Nothing is unique ([kit-unique.md](../kit-unique.md) checked): a battle skill
swapped by a buff (Si's Artful Intent), a combo trigger gated by an enemy
buff of the operator's own (Antal's Focus), a team buff a trigger gives under a
kit reading (Kay's pickups), an attribute-scaled value (`{attr: n}`: Xaihi's
Intellect-scaled Amp) and a detached cast trigger's hits (Tangtang's whirlpool and Olden Stare)
all exist.
