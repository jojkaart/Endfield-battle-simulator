## 2026-12-07: Round 57 agent B: the owner's teams under the oldest-first order

Goal: re-tune the example teams' rules lists under `combo-queue` `queue` (round 55: one press fires the oldest
icon up), write the Kay team's page, correct the pages' team-order lines, and check round 55's reordered examples.
Base 525a2a9; simulation only (no log check read).

- **The losses were the lists', not the order's.** `efsim diagnose` on the Kay team: Liino's combo lit 65 s of 300
  and never pressed (neither Typhoeus list had a rule for it; under `free` an unpressed icon cost nothing), so her
  icon held every newer icon behind it; Kay's combo sat lit and unused 79 s. "Liino's combo when lit": Kay team
  +15.4% ± 2.0 (screen), Perlica team +13.26% ± 1.28 (seeds 1–16). Ink Melt's "Si's battle skill, then Laevatain's
  combo" started its first press behind an older icon and the rule driver fired nothing else until it ran out:
  guarded by "no other combo lit" with a bare Laevatain combo after it, +13.12% ± 2.37 (seeds 1–8, 300 s).
- **Guided searches** (objective across starts): the Kay team kept Arcane's battle skill out of the Stagger rule and
  Liino's ultimate at 70% Stagger (+10.76% ± 0.79 on fresh seeds), then by hand Kay's ultimate on a Stagger
  (+4.39% ± 0.74: it had sat ready 116 s of 300); the Perlica team a Corrosion setup and Typhoeus's flight waiting
  for Electrification (+4.64% ± 0.67; the hold alone +0.17%); Ink Melt Si's and Laevatain's ultimates together and
  no Twilight battle-skill press (+5.12% ± 0.95; the search's "only if it shows Battle skill" never held in
  Twilight, so the example drops the rule).
- **Combo priority:** 24 orders per team on the lists with Liino's combo or Ink Melt's guard (before the guided
  searches), 8 seeds, both starts: none beats team order beyond the noise (Kay best +0.49% ± 0.30, Perlica +0.78% ± 0.81; Estella's three best of round 55 worse on fresh seeds). No
  example carries a `comboPriority`.
- **Numbers (32 fresh seeds 1001–1032, 300 s, sustained DPS (sd), full energy / from zero, the lists at 525a2a9
  → round 57):** Kay team 72,224 (2,767) → 95,216 (3,513) / 68,090 (2,762) → 97,491 (3,044); Perlica team
  58,979 (2,214) → 68,774 (2,515) / 58,527 (1,879) → 69,950 (3,431); Ink Melt 55,795 (2,671) → 66,722 (3,295) /
  55,517 (2,890) → 66,406 (3,568); Estella's list unchanged, 63,953 (1,544) / 61,009 (1,568). Each is above what
  its old list played under `free` (round 55's base). The lists are harder to learn (complexity Kay 63 → 76,
  Perlica 60 → 78, Ink Melt 47 → 60).
- **Round 55's reordered examples:** ink-melt-zero takes `repair --reorder`'s rotation from the pre-55 timeline
  (2,767,571); antal-focus moves the swap before Antal's combo (618,160 → 722,808); the others kept.
- **docs/teams/typhoeus-arcane-liino-kay.md** new (Kay's build a placeholder; `efsim gear --rules` on the guided list:
  the placeholder within 0.2% of the best loadout). Each page's team-order line now says order matters only for
  icons that come up together (and Si's slot-1 read in Ink Melt).
- **Dead ends:** guarding the Kay team's rule 6 sequence (Kay's ultimate, then Typhoeus's combo) −1.10% ± 1.47;
  the Kay team's guided edits on the Perlica list (−16%, −1.4%); guarding all three Ink Melt sequences +4.9% only.
- **Open (simulation):** the rule driver's `combo` cue is lit while an older icon holds the combo back; checkRuleRun
  calls Arcane's combo a cut of her `gloompurger_array` where the array goes on into `gloompurge_arcana`, so
  tests/policy-stepping can't take the Kay team (open-problems "Time gates", after item 9).
