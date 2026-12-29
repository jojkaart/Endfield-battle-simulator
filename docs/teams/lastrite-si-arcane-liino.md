<!-- scripts/team-pages.ts wrote each number with a comment behind it, from lastrite-si-arcane-liino.forms; code at d3a1f606 with uncommitted changes; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001; made of lists=2943ec0e9c builds=712606d6cd player=88c63afd3a kits=aabf17dea2 core=62018dcb15 -->
# Last Rite, Si, Arcane, Liino

**In short** (2026-12-28): a team built around Last Rite, whom you control. It deals 62,773<!--list casual--> DPS over 300 s to a
casual player with [the list below](#what-to-play) and 71,846<!--fast tight--> to one who reacts to everything in 0.3 s with
[the other list](#if-you-react-fast). Si and Arcane make the team. **Liino's slot is nearly free**: Rossi, Xaihi, Akekuri or
Perlica do as well there ([below](#who-fits-liinos-slot)).

Files: [the team](../../examples/variants/lastrite-si-arcane-liino.scenario.json) (full ultimate energy at the start),
[-zero](../../examples/variants/lastrite-si-arcane-liino-zero.scenario.json), and the lists linked below.

**The builds.** Last Rite, Si and Arcane are the owner's. Last Rite: P0, Sundered Prince without dupes, Wave Swell Heavy Armor, Tide Surge
Gauntlets, Hanging River O2 Tube and LYNX Slab (2026-12-28), full artifice assumed. Arcane is in WILL mode. Only Liino's gear is ours: Eternal
Xiranite Light Armor, LYNX Gauntlets T1, two LYNX Slabs.

The team in its slot order: **Arcane**, Last Rite, Si, Liino. Si shortens the combo cooldown of whoever is in slot 1, and puts Cryo on the
enemy as long as that isn't a Heat operator: Last Rite's combo needs the Cryo. With fast reactions Last Rite goes first
([below](#who-to-control-and-who-is-in-slot-1)).

## What to play

Control Last Rite. At every moment play the first of these that applies and can start; when none does, Last Rite's basic attacks, the
whole chain: its last hit is what Sundered Prince and Last Rite's battle skill wait for.

1. **Liino's battle skill whenever the button offers it.** It starts Liino's song, about four times a fight.
2. **The combos as they light up**, each with what goes right behind it:
   - Arcane's: then **Last Rite's battle skill**.
   - Last Rite's: then **Last Rite's ultimate** if it is ready, else Si's combo if that is lit too.
   - Si's: then **Si's ultimate** if it is ready.
3. Arcane's ultimate when it is ready.
4. Si's ultimate when it is ready.
5. Si's battle skill whenever Artful Intent isn't up.
6. **At every 100 SP: Last Rite's battle skill.**

Last Rite's ultimate is pressed only behind Last Rite's own combo. Never pressed: Arcane's battle skill and Liino's
ultimate. Liino's combo never lights up in this team.

**One rule more:** with [Liino's ultimate when it is ready](../../examples/variants/lastrite-si-arcane-liino-stronger.rules.json), after 4,
it is +2.2% ± 0.2<!--list-stronger/list casual--> for a casual player: 64,129<!--list-stronger casual--> DPS.

*What each part is worth* (one thing changed at a time, both starts, 160 seeds from 31001, for a casual player):

| Change | |
|---|---|
| Si's battle skill never | −18.0% ± 0.3<!--no-si-battle/list casual--> |
| Liino's battle skill never | −15.0% ± 0.3<!--no-liino-battle/list casual--> |
| Arcane's ultimate never | −3.6% ± 0.3<!--no-arcane-ult/list casual--> |
| Last Rite's battle skill only from 200 SP | −1.1% ± 0.4<!--lastrite-battle-200/list casual--> |
| Last Rite's ultimate as soon as it is ready | −2.7% ± 0.3<!--lastrite-ult-ready/list casual--> |
| Arcane's combo without Last Rite's battle skill behind it | −1.5% ± 0.4<!--arcane-combo-alone/list casual--> |
| Si's ultimate only behind Si's combo | −4.8% ± 0.3<!--si-ult-with-combo/list casual--> |

### If you react fast

**Put Last Rite in slot 1** and play [this list](../../examples/variants/lastrite-si-arcane-liino-precise.rules.json). It is the plainest
on this page (complexity 39<!--fast complexity--> against 44<!--list complexity-->), but it pays only for a player who sees everything
at once: +7.5% ± 0.1<!--fast/list tight--> at 0.3 s, −7.6% ± 0.2<!--fast/list casual--> for a casual one.

1. Si's battle skill whenever Artful Intent isn't up.
2. Last Rite's ultimate when it is ready, then Si's.
3. The combos as they light up: Last Rite's, Si's, Arcane's.
4. Arcane's ultimate when it is ready.
5. Liino's battle skill whenever the button offers it.
6. At every 100 SP: Last Rite's battle skill.

[The most damage](../../examples/variants/lastrite-si-arcane-liino-precise-stronger.rules.json) for such a player is +2.1% ± 0.1<!--fast-stronger/fast tight-->
more, 73,328<!--fast-stronger tight-->, with more to watch (complexity 50<!--fast-stronger complexity-->): start with Liino's battle
skill, press Last Rite's ultimate only when Si's combo lights up or the enemy's Stagger bar is 70% full, and press Liino's ultimate
too when it is ready.

## Numbers

DPS over 300 s, 512 seeds from 400001 on which nothing was chosen:

| Player | the list | with Liino's ultimate | for fast reactions | the most at 0.3 s |
|---|---|---|---|---|
| casual | **62,773<!--list casual-->** | 64,129<!--list-stronger casual--> | 57,978<!--fast casual--> | 59,075<!--fast-stronger casual--> |
| as in the logs | 64,494<!--list logs--> | 65,739<!--list-stronger logs--> | 60,498<!--fast logs--> | 61,793<!--fast-stronger logs--> |
| everything in 0.3 s | 66,820<!--list tight--> | 68,868<!--list-stronger tight--> | **71,846<!--fast tight-->** | 73,328<!--fast-stronger tight--> |

The list for a casual player by start: 62,763<!--list casual full--> from full energy, 62,782<!--list casual zero--> from zero.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| the list | 65,718<!--list 0.1--> | 66,361<!--list 0.2--> | 66,820<!--list tight--> | 66,716<!--list 0.45--> | 66,362<!--list 0.6--> |
| for fast reactions | 70,549<!--fast 0.1--> | 72,618<!--fast 0.2--> | 71,846<!--fast tight--> | 70,057<!--fast 0.45--> | 67,841<!--fast 0.6--> |

*How they were found.* First every trio beside a controlled Last Rite on simple lists (969 teams; Typhoeus, Rossi and Laevatain left
out, who would be the damage dealer), then guided searches of this team: from that list and from nothing, for either player, with
several lucks, and with each operator controlled and in slot 1.

## Who to control, and who is in slot 1

Last Rite, nobody else comes near: only the controlled operator lands the whole basic chain, and Last Rite's battle skill and weapon
both work through its last hit. The same lists with another controlled:

| Controlled | Casual player | At 0.3 s, the fast list |
|---|---|---|
| Si | −16.4% ± 0.3<!--list.si/list casual--> | −17.3% ± 0.3<!--fast.si/fast tight--> |
| Arcane | −22.5% ± 0.4<!--list.arcane/list casual--> | −22.4% ± 0.2<!--fast.arcane/fast tight--> |

Liino controlled needs a list of its own, and with one a quick search found is still 28% behind for a casual player.

In slot 1, against Arcane for the list above and Last Rite for the fast one:

| Slot 1 | Casual player | At 0.3 s, the fast list |
|---|---|---|
| Arcane | the list | −3.7% ± 0.2<!--fast.arcane-slot1/fast tight--> |
| Last Rite | −6.8% ± 0.3<!--list.lastrite-slot1/list casual--> | the list |
| Si | −1.2% ± 0.3<!--list.si-slot1/list casual--> | +0.5% ± 0.2<!--fast.si-slot1/fast tight--> |
| Liino | −1.7% ± 0.3<!--list.liino-slot1/list casual--> | +0.5% ± 0.2<!--fast.liino-slot1/fast tight--> |

Each list was made for its own order, so part of these gaps is the list's. What the two say: a casual player keeps Last Rite out of slot 1,
a fast one Arcane.

## Who fits Liino's slot

`efsim slot` (2026-12-28): two to four searches each, 64 seeds, both starts, Last Rite controlled and in slot 1. A gap says something from
5% for a casual player and 10% at 0.3 s ([why](../design/rules.md#how-much-of-it-is-luck-round-141)).

| Instead of Liino | Casual player | At 0.3 s |
|---|---|---|
| Rossi | +4.3% | −0.1% |
| Xaihi | +3.2% | +2.6% |
| Akekuri | +1.6% | +1.3% |
| Perlica | +1.5% | +2.9% |
| Kay | −0.9% | −4.7% |
| the Endministrator | −2.3% | −8.9% |
| Ardelia | −2.5% | +4.5% |
| Gilberta | −7.7% | −3.4% |
| Typhoeus | −11.1% | −16.7% |
| Fluorite | −11.8% | −11.8% |
| Mimino | −14.6% | −14.1% |
| nobody | −19.7% | −20.1% |

**The first seven can't be told apart for a casual player**, nor most of them at 0.3 s. So take whom you like: everybody here has the
weapon and gear they wear in every other team, so nothing has to be switched. Akekuri, Rossi, Gilberta, Mimino and the Endministrator
wear the owner's gear, for the others it is ours. With Arcane in slot 1 it stays as close, except for Akekuri, who loses 4% there. The lists: scripts/probes/planning/found-round-161/lastrite-slot/.

**Si and Arcane can't be replaced so easily.** On simple lists, where this team deals 59,900, the best trio without Arcane
deals 50,800 (Gilberta, Si, Perlica) and the best without Si 46,200 (Arcane, Liino, Kay).

## Who contributes what

`efsim rules --contribution` of the list, both starts, 32 seeds from 500001 ("credited": the damage an operator is responsible for,
its buffs on the others' hits included):

| Operator | casual: own hits | credited | at 0.3 s, the fast list: own hits | credited |
|---|---|---|---|---|
| Last Rite | 59.0%<!--list casual Last Rite own--> | 36.7%<!--list casual Last Rite credited--> | 58.2%<!--fast tight Last Rite own--> | 34.9%<!--fast tight Last Rite credited--> |
| Si | 35.1%<!--list casual Si own--> | 32.2%<!--list casual Si credited--> | 36.1%<!--fast tight Si own--> | 33.2%<!--fast tight Si credited--> |
| Arcane | 4.8%<!--list casual Arcane own--> | 19.7%<!--list casual Arcane credited--> | 4.7%<!--fast tight Arcane own--> | 20.7%<!--fast tight Arcane credited--> |
| Liino | 1.2%<!--list casual Liino own--> | 11.5%<!--list casual Liino credited--> | 1.0%<!--fast tight Liino own--> | 11.2%<!--fast tight Liino credited--> |

SP: 12.5<!--list casual SP--> a second (casual), 12.1<!--fast tight SP--> (at 0.3 s).

## Last Rite's weapon

Against Sundered Prince without dupes, both starts, 128 seeds from 400001, the lists unchanged:

| Weapon | Casual player | At 0.3 s |
|---|---|---|
| Khravengger, without dupes (the owner doesn't have it) | +12.6% ± 0.4<!--list.khravengger/list casual--> | +7.6% ± 0.3<!--fast.khravengger/fast tight--> |
| Sundered Prince with one dupe | +0.8% ± 0.3<!--list.sundered-dupe/list casual--> | +0.8% ± 0.2<!--fast.sundered-dupe/fast tight--> |
| Seeker of Dark Lung (5★) at full dupes | −9.4% ± 0.4<!--list.seeker/list casual--> | −15.3% ± 0.3<!--fast.seeker/fast tight--> |
| Long Heritage at full dupes | −12.7% ± 0.3<!--list.long-heritage/list casual--> | −16.7% ± 0.3<!--fast.long-heritage/fast tight--> |
| Long Heritage without dupes | −16.1% ± 0.3<!--list.long-heritage-one/list casual--> | −19.8% ± 0.3<!--fast.long-heritage-one/fast tight--> |
| Phantom Pain at full dupes | −16.7% ± 0.3<!--list.phantom-pain/list casual--> | −20.7% ± 0.3<!--fast.phantom-pain/fast tight--> |

Nothing from the protocol pass crate is worth it for Last Rite.

## What to farm

`efsim gear-loop` (2026-12-28) for both players. The lists stay the same with these. Against today's gear, 128 seeds from 400001:

| Change | Casual player | At 0.3 s |
|---|---|---|
| Arcane: Eternal Xiranite Bracing Slab for one Auxiliary Arm | +1.2% ± 0.4<!--list.bracing-slab/list casual--> | −3.2% ± 0.2<!--fast.bracing-slab/fast tight--> |
| Si: Type 50 Yinglung Hands PPE and LYNX Slab for the Rift Trekker Gloves and one Beacon, together | +0.7% ± 0.3<!--list.si-pieces/list casual--> | −3.0% ± 0.2<!--fast.si-pieces/fast tight--> |
| Last Rite: Rift Trekker HVY Plate and a second Hanging River O2 Tube for the Wave Swell Heavy Armor and the LYNX Slab, together | +0.5% ± 0.0<!--list.lastrite-pieces/list casual--> | +0.5% ± 0.0<!--fast.lastrite-pieces/fast tight--> |
| All of it, with Bracing Slabs for both of Arcane's arms, Hot Work Hands PPE for Arcane's Wraps, and Pulser Labs Light Armor, two Invasion Cores and Frontiers LITE Gloves for Liino | +3.9% ± 0.4<!--list.gear-all/list casual--> | −4.2% ± 0.3<!--fast.gear-all/fast tight--> |

- **Nothing to farm for this team**: no change by itself gives more than about 1%, and the first two cost a
  fast player 3%. The last row is every change the search made for a casual player, eleven pieces.
- **Last Rite: three pieces of Tide Surge.** In the next best sets the team deals about 9% (MI Security) and 11 to 13% (Type 50 Yinglung,
  AIC Fieldwork) less. The HVY Plate without the second O2 Tube breaks the set and costs 10%.
