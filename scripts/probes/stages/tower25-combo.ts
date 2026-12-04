// Tower 25 ("Pierced File: Ballista", indie_battletower025*): its feature text's "Combo Skill DMG Dealt +50% [dmg
// 0.5]" is buff_tower_025_combo_cd_down_on_combo's DamageScaleProcessor (CheckDamageDecorateMask 8192, zone
// NormalCalcZone, addition from the blackboard key dmg), which no table links to the stage (round 36, 2026-12-03; the
// engine models it since the round's stage agent: EnemyData.teamBuff, so the replay's landings carry it and `dmg` 0, the
// default since, asks what is left). Per development log on the stage, its combo-skill hits with a landing (non-crit,
// the landing's skill a combo skill): logged ÷ the landing's exact value, against (damageBonus + dmg) ÷ damageBonus,
// the factor a +dmg in the additive DMG-bonus zone gives; a hit "fits" within 1% of it, "plain" within 1% of ×1.
// Round 36: every Tower 25 log's combo hits fit +0.5 (Xaihi's combo ×1.500 at damageBonus 1, Arcane's touch ×1.368 at
// 1.36), none of them plain: the stage's combo bonus in the DMG-bonus zone. With it modelled (and 6271's Kay at
// attribute nodes 1), `dmg` 0: 615 of 797 at the replay's value.
//
//   node scripts/probes/stages/tower25-combo.ts [dmg (default 0: the bonus is the replay's)] [ids…]
//
// Development logs only (devFixtures); the hit records come from hitsOf (this code's cache or one check). Writes nothing.
import { loadGameData } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const dmg = args[0] !== undefined && /^[0-9.]+$/.test(args[0]) ? Number(args.shift()) : 0;
const data = await loadGameData();
const logs = devFixtures(args.length ? { ids: args } : {}).filter(({ fx }) => /^indie_battletower025/.test(String(fx.stage ?? "")));
let allFit = 0, allPlain = 0, allN = 0;
for (const { short } of logs) {
  const records = await hitsOf(() => data, short);
  let n = 0, fit = 0, plain = 0;
  const off: string[] = [];
  for (const r of records) {
    const l = r.landing;
    if (!l || r.crit || r.value === null || r.value === undefined || !/combo_skill/.test(l.skillId)) continue;
    const db = l.zones.damageBonus;
    const ratio = r.value / l.exact;
    const want = (db + dmg) / db;
    n++;
    if (Math.abs(ratio / want - 1) <= 0.01) fit++;
    else if (Math.abs(ratio - 1) <= 0.01) plain++;
    else if (off.length < 4) off.push(`${(r.t / 1000).toFixed(2)} s ${l.skillId}:${l.hitId} ×${ratio.toFixed(3)} (want ×${want.toFixed(3)})`);
  }
  allN += n; allFit += fit; allPlain += plain;
  console.log(`${short}: ${n} non-crit combo hits with a landing, ${fit} at +${dmg} in the DMG-bonus zone, ${plain} at ×1${off.length ? `; others e.g. ${off.join("; ")}` : ""}`);
}
console.log(`Tower 25: ${logs.length} logs, ${allN} combo hits, ${allFit} fit +${dmg}, ${allPlain} plain`);
