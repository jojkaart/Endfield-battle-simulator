// Typhoeus's 5th shot and its arrow's hit-stop (2026-12-02, round 33's Typhoeus branch): per 5th shot
// (floating_attack5_01_projhit) of every development log, the logged gaps between the hover's shots before it (held
// attack: 0.63 s), the 5th arrow's gap after the 4th, its burst's delay after the arrow (BURST; shots 1-4: ~0.33 s), the
// burst's time after the 4th shot, and the hover's end as her other hits list Hovering ATK (last listed / first
// unlisted after the arrow, buff_chr_0034_typhoea_potential_atkup). The question it answers: is the burst (and the
// hover's end) placed after the arrow, or after the 4th shot, the arrow's logged ms moving within the hit-stop?
// Run: node scripts/probes/typhoeus/fifth-shot-hitstop.ts (stdout; writes nothing). Development logs only.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const ROOT = join(import.meta.dirname, "../../..");
const OP = "chr_0034_typhoea";
const BURST = "buff_common_natural_natural_triggered_typhoea";
const ATK = "buff_chr_0034_typhoea_potential_atkup";
type Hit = { t: number; operator: string; event: string; effects?: { buff: string }[] };
const s = (ms: number) => (ms / 1000).toFixed(2);
for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(join(ROOT, d))) {
    if (!f.endsWith(".json") || !f.startsWith("zmdlogs-")) continue;
    const fx = JSON.parse(readFileSync(join(ROOT, d, f), "utf8"));
    const mine = (fx.hits as Hit[]).filter((h) => h.operator === OP);
    const lists = (h: Hit) => (h.effects ?? []).some((e) => e.buff === ATK);
    const shots = [...new Set(mine.filter((h) => /floating_attack[15]_01_projhit/.test(h.event)).map((h) => h.t))].sort((a, b) => a - b);
    let last = -1;
    for (const shot of mine.filter((h) => h.event === `${OP}_floating_attack5_01_projhit`)) {
      if (shot.t === last) continue;
      last = shot.t;
      const i = shots.indexOf(shot.t);
      const seq = shots.slice(Math.max(0, i - 4), i + 1);
      const gaps = seq.slice(1).map((t, k) => s(t - (seq[k] as number)));
      const fourth = seq.at(-2);
      const burst = mine.find((h) => h.event === BURST && h.t > shot.t && h.t <= shot.t + 2600);
      const after = mine.filter((h) => h.t > shot.t && h.t <= shot.t + 2500 && h.event !== BURST);
      const listed = after.filter(lists).at(-1);
      const unlisted = after.find((h) => !lists(h));
      const hover = mine.some(lists) ? ` hover listed to +${listed ? s(listed.t - shot.t) : "-"}, gone by +${unlisted ? s(unlisted.t - shot.t) : "-"}` : "";
      process.stdout.write(`${f.slice(8, 12)} ${s(shot.t)} gaps ${gaps.join(" ")} | BURST +${burst ? s(burst.t - shot.t) : "-"} (4th +${burst && fourth !== undefined ? s(burst.t - fourth) : "-"})${hover}\n`);
    }
  }
}
