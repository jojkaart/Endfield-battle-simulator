## 2026-12-08: Round 61 agent C: the owner's teams under the new combo cue

**Goal.** Re-search the four example teams' rules lists under round 59's
combo cue (it holds only for the combo the shared key fires next), re-run
the gear ascent on the owner's team, and decide what
`liino-combo-cosmovoice=vocalist-only` (in-game test 129) costs the two
Typhoeus teams.

**Done.** Each change is kept only where its paired gain across starts
exceeded twice its error on fresh seeds (2001–2048), not only on the
search's own seeds:

- Ink Melt: the opener starts with Ardelia's battle skill. +3.33% ± 0.91,
  and +6.03% ± 1.19 from zero, which wins back round 59's zero-start loss.
  Laevatain's ultimate, which waits for Corrosion, now waits 10 s instead
  of 21 s.
- The owner's team (Typhoeus-Arcane-Liino-Kay): rule 7 is gone ("Kay's
  ultimate, then Typhoeus's combo"). +0.84% ± 0.38 and +1.18% ± 0.33.
  Typhoeus's ultimate now meets a Staggered enemy for 57% of its damage
  instead of 20%.
- Typhoeus-Arcane-Liino-Perlica: one hand rule, "Perlica's ultimate on a
  Stagger". +2.62% ± 0.72. The guided search kept nothing for this team.
- Estella: the list stays. The guided search's one edit lost −0.48% ± 0.19
  on fresh seeds.
- Gear on the owner's team, from `efsim gear --rules` on its new list:
  - Typhoeus: a second Deep Rampart Comms and Rift Trekker HVY Gauntlets,
    +2.45%.
  - Kay: a Bonekrusha Wristband, +0.23%.
  - Arcane: a Bracing Slab, +0.45% ± 0.66 (noise).
  - The examples keep their gear: the page is the farming list.
- `efsim search` takes `--assume`. The Perlica team's 60 s example is a
  new search under `vocalist-only` and plays 5,460,193 under both
  readings. The old rotation can't start its 14.23 s Liino combo under
  `vocalist-only`, and `repair --reorder` gave only 5,319,334.

**On the merged code** (round 61 A's `liino-soundwave-reach`), all of
this was re-run:

- Both Typhoeus lists still win: Kay +0.89% ± 0.40, Perlica +2.65% ± 0.75.
  No kept list depends on the old reach.
- The gear ascent picks the same three changes.

Under `vocalist-only` on the merged code (seeds 1001–1032):

| Team | Round-57 list | Round-61 list |
|---|---|---|
| Kay | −2.41% ± 0.63 | −0.78% ± 0.67 (noise; +0.09% on 2001–2048) |
| Perlica | −2.12% ± 0.69 | −1.78% ± 0.70 (−2.84% on 2001–2048) |

The Kay team's new list recovers most of round 59's loss under that
reading. Guided searches under `vocalist-only` kept nothing for either
team. The numbers are in docs/teams/*.md and test 129's stakes.

**Dead ends and problems.**

- Hand variants for Ink Melt all lost:
  - a bare Wulfgard combo below 100 SP, −7.9%;
  - Ardelia's ultimate moved, −0.8%.
- A guided `--out` drops rules that never fired. The Kay result's "move
  into set 1" was really deleting rule 7. The lead's proposal is in
  docs/for-the-lead/round-61-c.md.
- `rules --per-seed` plays one list and one start. Three tickets were
  wasted before scratch/r61/teamgrid.ts ran every case through
  rulespool.ts in one ticket.
- tests/kit-camille.test.ts read Golden Age at a fixed 20 s. The new
  Perlica example's first Liino combo is at 25.33 s, so the test now reads
  relative to that combo.
