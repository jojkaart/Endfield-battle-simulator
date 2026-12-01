## 2026-12-01: Kay: talent 2's Picnic Waffle, test 114 answered, the owner's build

**Goal:** the owner's addition of 2026-12-01 for Kay, after the per-version data
(docs/journal/2026-12-01-01-data-per-game-version-1-6-logs-on-1-6-simulations-on-1-7.md): her build (P0, Sweet Deal
9/9/4) confirmed; in-game test 114 answered ("picking up her picnic snacks, as well as the snack from her talent that
drops when enemy gets staggered all give SP"); talent 2's waffle built under `kay-pickups`, the default decided from
the logs first.

**Done:**
- Talent 2 (Have a Waffle!): passive_talent2's aura puts _fx on the enemies, whose abilityEvents 21 (Stagger) and 241
  (Stagger Node) signal Kay; passive_talent2_2 (talent_2 > 0, its timed marker gone) launches a waffle (the
  ultimate's second snack's projectile: heal and atb_food 10). Kit triggers waffle_staggered / waffle_node sharing kit
  buff waffle_cd (the marker's cd: 30 s at talent 2 level 1, 20 s at level 2; the file's 15 is a default).
- A pickup's SP is the toucher's (the snacks' ObtainCostAction is on the controlled operator): a kit sp action's
  `by: "controlled"` (events.ts, actions.ts, the kit schema). Given to Kay, the snacks fired her Sweet Deal's ATK layer
  at the throw: 2ca3's listing shows one layer from the ultimate's last hit (24.5 s) to her combo (27.3 s) and none for
  the snacks, and under `all` 2ca3 fell 58 → 37 plain.
- `kay-pickups` defaults to `all` (eaten as they land). The logs don't tell `none` from `all`: no TOPUP line of
  `zmdlogs replay <fixture> --sp` differs (543f's two are before its ultimate), and with `by: controlled` no log's
  verdicts move (measure --logs 2ca3,af7c,543f --base 6a381dd; snapshots:update: none moved). When they're eaten
  stays an assumption (the kit's question, test 114's answer). docs/in-game-tests.md 114 answered; the examples and
  the gap report say the build is the owner's; tests/kit-kay.test.ts.

**Team numbers** (`team-ab --base 6a381dd --team typhoeus-arcane-liino-kay --force`, 32 seeds): Typhoeus, Arcane,
Liino, Kay full energy 69,843 → 70,412 (+0.81%), from zero 67,883 → 70,185 (+3.39%): the snacks' and waffles' SP.

**Problems:** the first `all` measure moved 2ca3 and af7c; `zmdlogs hits --layers chr_0040_sweetpie:wpn_lance_0017.atk`
under both readings found the cause (Sweet Deal's OnObtainAtb). 2ca3's replay grants the ultimate's SP at its first
landing (18.93 s) while the log's Sweet Deal layer starts at its last (24.5 s), inside the overlapping-ultimates
episode (open-problems "Kay (game 1.7)").
