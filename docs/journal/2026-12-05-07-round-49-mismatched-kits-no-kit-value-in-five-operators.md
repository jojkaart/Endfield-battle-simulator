## 2026-12-05: Round 49 mismatched kits: no kit value in five operators' mismatches

**Goal.** Base 742795d. For Avywenna and Ardelia, then Zhuang Fangyi, Chen Qianyu and Perlica: is an operator's
mismatch share its own kit's (an error every simulation of it repeats) or a teammate's buff, the log's listing, a
placement, one fight?

**Done.** `scripts/probes/kits/mismatch-causes.ts`: each mismatched hit of an operator over its development logs
under the first single cause that reads the logged value within 0.5% (its own kit buff the log's way, a teammate's,
crit, Stagger, n layers more or fewer of a listing-read ATK buff, none), per fight, and the unexplained ones per event
and fight with their median ratio. With the per-kind bias probe and `zmdlogs ramp`, `hits --json` and a scratch
ATK-deficit reading (base ATK per ATK% from Δzone ÷ ΔS), every one of the five operators' shares is carried by a
teammate, the log or one fight (docs/open-problems.md "Mismatched kits"):

- Avywenna (35 of her 37 in 9847): Gilberta's 126.09 s field (0.36 against 0.30), Liino's Medicant listing a layer
  short at 63.04–64.78 s (each hit needs +0.063 ATK%, one layer: round 47's "a smash value" is not it), and 9847's
  Corrosion from 60.77 s one step behind the replay's at 65–74.5 s (`zmdlogs ramp 9847`: hold asked, none placed)
  and still on at 80.4–81.9 s, past the replay's end.
- Ardelia: 1d91's Liino heal reach (117 of 144); 79cc one fight at ×0.987.
- Zhuang Fangyi: bias +0.01%; 2de9's missed first ultimate strike, 9d9b's one extra Sunderblade; ult-range events
  off with opposite signs in different fights.
- Chen Qianyu: f574 (several targets); d4fb's Slashing Edge ends early twice by exactly two layers (+0.160 ATK%), the
  hold placement skipping a layered buff as a clock (a9d7's 169.40 s case).
- Perlica: 9847's Corrosion step; c703's five Electrification reactions ×0.776 at 3 and 4 stacks (e82d's fits).

**Decisions.** No kit node changed: no fix has a mechanism in these kits, and the causes found sit in the hold
placement, the status clocks and the listing (other agents' files, the leads handed back). With no change, measure,
smoke and team-ab had nothing to compare; the scoreboard is the base's.

**Problems.** hitexport.ts layerRows' "implied" layers read base ATK as zone ÷ (1 + ATK%), which takes the panel's
ATK% for base and under-reads layers (9847's "implied 2.70" for a hit one more layer gives exactly); the probe uses
Δzone ÷ ΔS. The bias probe ANDs several `--operator` flags (no operator); `zmdlogs hits --all` ran past 10 min
without saying it would.
