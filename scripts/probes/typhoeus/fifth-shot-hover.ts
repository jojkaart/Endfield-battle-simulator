// After each of Typhoeus's 5th shots (floating_attack5_01_projhit; 2026-12-01, round 29's Typhoeus branch): her hits
// within 2.5 s, each marked +H where it lists Hovering ATK (buff_chr_0034_typhoea_potential_atkup), BURST her Nature
// burst: when does the hover's ATK stop being listed, and do the bursts list it later than her other hits?
// Development logs that list Hovering ATK at all (P1+). Run: node scripts/probes/typhoeus/fifth-shot-hover.ts (stdout).
import { readFileSync, readdirSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const op = "chr_0034_typhoea";
type Hit = { t: number; operator: string; event: string; value: number; effects?: { buff: string; since?: number }[] };
for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(d)) {
    if (!f.endsWith(".json") || !f.startsWith("zmdlogs-")) continue;
    const fx = JSON.parse(readFileSync(`${d}/${f}`, "utf8"));
    const hits = (fx.hits as Hit[]).filter((h) => h.operator === op);
    const lists = (h: Hit) => (h.effects ?? []).find((e) => e.buff === "buff_chr_0034_typhoea_potential_atkup");
    // Only logs that list Hovering ATK at all (P1+).
    if (!hits.some(lists)) continue;
    for (const s of hits.filter((h) => h.event === `${op}_floating_attack5_01_projhit`)) {
      const after = hits.filter((h) => h.t >= s.t && h.t <= s.t + 2500 && h !== s);
      const row = after.map((h) => `${((h.t - s.t) / 1000).toFixed(2)} ${h.event.replace(op + "_", "").replace("buff_common_natural_natural_triggered_typhoea", "BURST")}${lists(h) ? "+H" : "-"}`).join(", ");
      process.stdout.write(`${f.slice(8, 12)} ${(s.t / 1000).toFixed(2)} fa5${lists(s) ? "+H" : "-"}: ${row}\n`);
    }
  }
}
