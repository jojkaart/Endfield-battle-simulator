// Typhoeus's battle-skill arrows (2026-12-01, round 28's Typhoeus branch: docs/journal/2026-12-01-07-typhoeus-her-mismatches-ranked-umbra-s-battle-skill-buffs.md): how many
// frames after her logged battle-skill cast event (normal_skill) do the two volley arrows' logged hits come
// (normal_skill_attack1_projhit / _attack2_projhit, the first of each within 3 s)? The data launches them at frames 2 and
// 7 (LaunchProjectile windows 2–5 and 7–10); the log's times have a ~0.1 s grain, so single values come in steps of ~3
// frames. Development logs only (fixtures/, fixtures/pending/).
// Run: node scripts/probes/typhoeus/battle-arrow-lag.ts (prints per log, then the medians; writes nothing).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const ROOT = join(import.meta.dirname, "../../..");
const OP = "chr_0034_typhoea";
const FPS = 30;
const a1s: number[] = [];
const a2s: number[] = [];
for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(join(ROOT, d))) {
    if (!f.endsWith(".json")) continue;
    const fx = JSON.parse(readFileSync(join(ROOT, d, f), "utf8"));
    if (!fx.hits || !(fx.team ?? []).some((m: { operator: string }) => m.operator === OP)) continue;
    const events = (fx.casts ?? []).filter((c: { operator: string; skill?: string }) => c.operator === OP && /normal_skill$/.test(c.skill ?? ""));
    const hits = fx.hits.filter((h: { operator: string }) => h.operator === OP);
    const row: string[] = [];
    for (const e of events) {
      const after = (key: string) => hits.find((h: { event: string; t: number }) => h.event === `${OP}_${key}` && h.t >= e.t && h.t < e.t + 3000);
      const a1 = after("normal_skill_attack1_projhit");
      const a2 = after("normal_skill_attack2_projhit");
      const f1 = a1 ? ((a1.t - e.t) * FPS) / 1000 : NaN;
      const f2 = a2 ? ((a2.t - e.t) * FPS) / 1000 : NaN;
      if (a1) a1s.push(f1);
      if (a2) a2s.push(f2);
      row.push(`${(e.t / 1000).toFixed(2)}:${f1.toFixed(1)}/${f2.toFixed(1)}`);
    }
    if (row.length) console.log(f.slice(8, 12), row.join(" "));
  }
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
console.log(`arrow 1: n=${a1s.length}, a median ${med(a1s)?.toFixed(1)} frames after the event; arrow 2: n=${a2s.length}, ${med(a2s)?.toFixed(1)}`);
