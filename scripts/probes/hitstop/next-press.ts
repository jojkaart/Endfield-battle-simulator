// Typhoeus's 5th arrow's hit-stop and her next press (2026-12-02, round 34's hit-stop branch): per controlled 5th
// shot (a floating_attack5_01_projhit with its Power Shot burst after it) of every development log, her next own
// cast's first landing (a grounded attack's arrow, her finisher's, a combo's, her ultimate's), in frames after the
// burst and, where the arrow is logged early (its burst 0.55 s or more after it: logged near the hit-stop's start),
// after the arrow. Her shot ends at its frame 35; a grounded attack's first arrow is its frame 5. Unheld, that arrow
// comes at least 40 frames after the 5th arrow (35 + 5), 18–22 after the burst (the burst 18–22 after the arrow:
// 10 frames of the enemy's clock held 8 by the hit-stop, the log's grain); with her clock held 8 frames by the
// hit-stop, at least 48 after the arrow, 26–30 after the burst. Players mash the basic attack, so the lower edge of
// the gaps is the test. Others' hits between are counted (a stop between would hold her; a teammate's attack
// doesn't), not left out.
// Run: node scripts/probes/hitstop/next-press.ts [--all] (stdout; writes nothing). Development logs only.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const ROOT = join(import.meta.dirname, "../../..");
const OP = "chr_0034_typhoea";
const BURST = "buff_common_natural_natural_triggered_typhoea";
// Her own landings that aren't a cast's first: the burst, the Barrage Array's ticks, second arrows.
const NOT_FIRST = new RegExp(`^(${BURST}|${OP}_combo_persistentdamage|${OP}_combo_02_projhit|${OP}_normal_skill_attack2_projhit|${OP}_attack1_02_projhit)$`);
type Hit = { t: number; operator: string; event: string };
const all = process.argv.includes("--all");
const frames = (ms: number) => Math.round((ms * 30) / 1000);
const afterBurst = new Map<string, number[]>();
const afterArrow: number[] = [];
let n = 0;
for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(join(ROOT, d))) {
    if (!f.endsWith(".json") || !f.startsWith("zmdlogs-")) continue;
    const fx = JSON.parse(readFileSync(join(ROOT, d, f), "utf8")) as { hits: Hit[] };
    const hits = [...fx.hits].sort((a, b) => a.t - b.t);
    const mine = hits.filter((h) => h.operator === OP);
    let last = -1;
    for (const shot of mine.filter((h) => h.event === `${OP}_floating_attack5_01_projhit`)) {
      if (shot.t === last) continue;
      last = shot.t;
      const burst = mine.find((h) => h.event === BURST && h.t > shot.t && h.t <= shot.t + 1000);
      if (!burst) continue;
      const next = mine.find((h) => h.t > burst.t && !NOT_FIRST.test(h.event) && h.event !== `${OP}_floating_attack5_01_projhit`);
      if (!next || next.t - burst.t > 3000) continue;
      n++;
      const kind = next.event.replace(`${OP}_`, "");
      const others = hits.filter((h) => h.operator !== OP && h.t > burst.t && h.t < next.t).length;
      afterBurst.set(kind, [...(afterBurst.get(kind) ?? []), frames(next.t - burst.t)]);
      const early = burst.t - shot.t >= 550;
      if (early && kind === "attack1_01_projhit") afterArrow.push(frames(next.t - shot.t));
      if (all) process.stdout.write(`${f.slice(8, 12)} 5th arrow ${(shot.t / 1000).toFixed(2)} burst ${(burst.t / 1000).toFixed(2)} (+${frames(burst.t - shot.t)}) next ${kind} +${frames(next.t - burst.t)} after the burst${early ? `, +${frames(next.t - shot.t)} after the arrow` : ""}${others ? ` (${others} others' hits between)` : ""}\n`);
    }
  }
}
for (const [kind, xs] of afterBurst) process.stdout.write(`next ${kind}: n ${xs.length}, frames after the burst ${xs.sort((a, b) => a - b).join(" ")}\n`);
process.stdout.write(`next grounded attack after an early-logged arrow: frames after the arrow ${afterArrow.sort((a, b) => a - b).join(" ")} (unheld ≥ 40, held ≥ 48)\n`);
process.stdout.write(`${n} controlled 5th shots with a next landing within 3 s of the burst\n`);
