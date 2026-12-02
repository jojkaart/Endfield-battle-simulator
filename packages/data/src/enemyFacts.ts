// Enemy facts no game table gives, read from the logs, each with its evidence.
//
// Control immunity (EnemyData.controlImmune). A freezing control status (Si's Immobilization, Tangtang's OLDEN STARE)
// runs a TimeDilationAction on the enemy. In game 1.6 only while it has no buff tagged 188749032 (BuffData
// buff_chr_0036_jsspsi_normal_skill_hitstop, buff_chr_0027_tangtang_ultskill_debuff: CheckBuffStackNumAdvanced on
// that tag before the dilation); 1.7 drops that check from both and marks the dilation `countAsControlled: true`
// instead, so the immunity is whatever makes an enemy ignore a control (`efsim gamedata tree <id> --against 1.6`
// shows the change). No enemy file in either version carries the tag or says which enemies ignore controls, so which
// are immune comes from the logs, as before. The owner
// (in-game test 104, 2026-11-16): most bosses do freeze, some rare ones ignore it. So an enemy freezes unless listed
// here. A listed enemy's clock and teammates' debuffs run on through the freeze; the freezing operator's own debuffs
// are still held (timeline/actions.ts runTriggers: Si's Artful Intent ends fit only so).
//
// The test for each: the log check with the enemy frozen against immune (2026-11-16, scratch: rank override). Under
// both readings Si's own debuffs are held, so her Artful Intent ends don't tell them apart; teammates' debuffs on the
// enemy (and its own clock) do.
//
// An alias (a stage variant, `eny_0134_jsspsi_…`) takes its template's entry (gameData.ts copies the template).

/**
 * Resistances the logs show where the tables give others: enemy id (a stage variant's own) → the elements' resistance
 * points and the evidence. Only the elements the logs' hits pin; the rest stay the table's.
 */
export const LOGGED_RESISTANCES: Readonly<Record<string, { readonly resistance: Readonly<Partial<Record<"physical" | "natural" | "cryst" | "pulse" | "fire", number>>>; readonly evidence: string }>> = {
  // Hard 27 (indie_hard027_s), YSTF Captain Blightshade. EnemyTable gives this variant the base template's attributes
  // (attrTemplateId eny_0124_kltdcap, no attrModifiers): physical 20, pulse 35, the rest 0; its born buffs
  // (buff_eny_klcommon_mech, buff_eny_0121_klbud_tdcapeye) have no BuffData file in the data. Every hit fits 11 for
  // each element the logs have, from the first hit on, under no buff: two players, two game versions. 2fd915292bb7 and
  // 99fb3c35fda2 (one player, parser v58): Mi Fu's and Rossi's physical hits ×1.1125 (zone 0.89 for 0.80), Rossi's
  // Heat hits ×0.890. 207fff414d82 (another player, parser v59, 2026-10-22): Rossi's physical hits from 4.7 s ×1.112,
  // Si's Cryo and Arcane's and Gilberta's Nature hits ×0.890 (zone 0.89 for 1.00). Not DEF (it would move every
  // element alike). Electric (35 in the table) isn't in any log: the table's.
  eny_0124_kltdcap_hdg027: {
    resistance: { physical: 11, natural: 11, cryst: 11, fire: 11 },
    evidence: "2fd915292bb7, 99fb3c35fda2 (physical ×1.1125, Heat ×0.890), 207fff414d82 (another player: physical ×1.112, Cryo and Nature ×0.890)",
  },
};

/**
 * Enemies (a stage variant's id) fought several at once whose shield takes whole hits: a hit on one shielded deals 0, so
 * the log, which records only the hits that deal damage, never shows it, and which of several targets a replay landing
 * the log doesn't show was on can't be told from a missing one (the log check's replay assumption shielded-targets;
 * packages/logs targets.ts). Each with the data's and the logs' evidence.
 */
export const NUMBER_SHIELD_ENEMIES: Readonly<Record<string, string>> = {
  // Hard 33 (indie_hard033_s), eight Woodcraft Slugs under one id (docs/open-problems.md "Hard 33's Woodcraft Slugs").
  // The stage's text: a slug burrows and restores all its shield stacks on a regular basis; one random slug loses
  // them for good, and its death unshields another. BuffData buff_common_eny_numshield: DamageScaleProcessor addition
  // −9999 in the product zone (the hit deals 0), its abilityEvent 101 (is hit) only shakes the count's UI, and it
  // carries none of the immunity tags buff_common_full_immune adds to buff_common_damage_immune's (−808036568,
  // −279045144, 486381712; the armour and control-immunity tags neither): the damage alone is taken.
  // buff_common_enemy_numshield_zero (the count at 0) gives the team 20 SP and ends buff_eny_0129_slwood_numshield
  // (not in the data). The logs: 7b54dc249bcd's first 5.27 s show no hit while Camille's and Si's battle skills are
  // pressed (2.67, 2.90 s); 63398339803e's Camille battle skill pressed at 13.63 s lands no logged hit, yet her fire
  // Susceptibility is listed from 14.089 s on the next slug's hits (14.57 s on: a debuff from a hit that dealt 0);
  // f57452bc1f02's Akekuri combo at 10.47 s, no hit or event logged, ran the buffs its SP grants give
  // (castassembly.ts castsFromSpBuffs: a shielded hit's SP).
  eny_0129_slwood_hdg033: "Hard 33's slugs: buff_common_eny_numshield's −9999 product zone; 7b54dc249bcd's battle skills at 2.67 and 2.90 s with no hit; 63398339803e's Camille Susceptibility from an unlogged 14.089 s hit; f57452bc1f02's unlogged Akekuri combo's SP buffs",
};

/** Template enemy id → the logs' evidence that it's control-immune. */
export const CONTROL_IMMUNE_ENEMIES: Readonly<Record<string, string>> = {
  // Alleikhreos, Chiliarch (Boss). c3c735dbb022 (Si's freezes): frozen, Ardelia's Arts Susceptibility is held past
  // where the log's hits fit without it (48.3–54.5 s: Ardelia 139 → 122 plain, Si 120 → 110; they turn assumed or
  // log-listing fallback, no new mismatches). 04d401ad257e has no freezer.
  eny_0125_fdcentur: "c3c735dbb022: frozen holds Ardelia's Arts Susceptibility past the log's (Ardelia 139 → 122 plain, Si 120 → 110)",
  // Si (the enemy; Boss). 4a64e58e75ad: frozen, Si's freezes at ~51–53 s hold Arcane's WILL weapon debuff
  // (buff_wpn_funnel_0016_will_atk, logged to 54731 ms, the frozen replay keeps it to 56.9 s): Arcane 64 → 32 plain,
  // Si 37 → 25, fight damage −36.1 → −33.6% (closer, but by hits ~10% over the log's). 3f78ceb15bc3 leans the other
  // way (Si 20 → 23 plain frozen); 0c14fb3ce77d and e9896c8d02be don't tell. Kept immune on 4a64's 32 hits.
  eny_0134_jsspsi: "4a64e58e75ad: frozen holds Arcane's will_atk past the log's 54.7 s (Arcane 64 → 32 plain, Si 37 → 25); 3f78ceb15bc3 leans frozen (Si 20 → 23)",
};
