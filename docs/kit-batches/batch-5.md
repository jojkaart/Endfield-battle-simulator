# Batch 5: game 1.7 (Kay)

The owner (2026-11-28): game 1.7 is out with a new operator, Kay, now one of
the owner's favourites; the owner tests Typhoeus, Arcane, Liino and Kay.
Operators: Kay (chr_0040_sweetpie, Nature, polearm, rarity 6). 1.7's other new
operator, Minghe (chr_0037_minghe, Electric), wasn't asked for: no kit, and
not analysed beyond noting that his 44 SkillData and BuffData files have no
DelayTriggerAction (G2) and one AuraAction (`buff_chr_0037_minghe_talent_1`,
not checked further for a pickup, G1).

Equipment: 1.7's new weapons, `wpn_lance_0017` Sweet Deal (Kay's
signature), `wpn_lance_0018` Raid Comet, `wpn_sword_0025` Lunar Calling. No
new gear set. The data: both submodules at 1.7 (rmxlinux 19d202b, 555me
e1c9f3a = 12190603); what 1.7 changes for the existing kits and the logs is
in the batch's journal entry and docs/data-sources.md.

Reports: [Kay](batch-5/chr_0040_sweetpie.md).

## Merged gaps

| Gap | Family | Feature | Operators | Status |
|---|---|---|---|---|
| G1 | *new*: battlefield objects | Pickups the controlled operator touches (a thrown weapon salvaged, a Picnic Snack or Waffle eaten): no positions, so the touch time is a reading: `kay-pickups` (`none` default; `all` the upper bound, the snacks' and waffles' SP as they land: test 114, 2026-12-01, they give SP; the owner the same day, rarely at once, a detour that pauses basic attacks); a touch salvage isn't modelled, weapons come back by the battle skill only (33 of 37 logged salvages) | Kay (Ardelia's Mr. Dolly heals are touched too, but heals aren't simulated) | open: interim readings |
| G2 | data compilation | skillCompile.ts follows DelayTriggerAction (a `buff_delay_trigger_*` buff's actions at its end) | Kay's combo | done 2026-11-28 (skillCompile.ts, skillData.ts reachedFiles) |
| G3 | timing | The combo's path by distance (CheckDistanceCondition): the kit picks one | Kay | decided per kit (one enemy at a fixed distance) |

Shared mechanism added: a forced Arts Burst (`applies` `{kind: forcedBurst,
element}`, engine status.ts): a hit that creates the common burst buff
itself. Nothing is unique ([kit-unique.md](../kit-unique.md) checked): kit stacks
(weapons, Hot Edgy Naives), forced bursts and Combustion, layered team buffs
and SP-type triggers all exist.
