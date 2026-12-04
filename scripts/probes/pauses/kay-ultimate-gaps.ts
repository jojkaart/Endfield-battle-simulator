// Kay's ultimate hits (frames 95, 111, 138 of her ultimate) in every development log with her (2026-12-01, round 29's
// Typhoeus branch: 2ca3's pause): the gaps between consecutive logged hits, against the kit's 16 and 27 frames (0.53,
// 0.90 s). 2495, 543f, 8bca, 9c13: 0.58–0.75 s and 0.89–1.51 s; 2ca3 4.46 s (its pause, LogFixture.pauses).
// Run: node scripts/probes/pauses/kay-ultimate-gaps.ts (stdout; development logs only, fixtures/ and fixtures/pending/).
import { readFileSync, readdirSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(d)) {
    if (!f.endsWith(".json") || !f.startsWith("zmdlogs-")) continue;
    const fx = JSON.parse(readFileSync(`${d}/${f}`, "utf8"));
    const hs = (fx.hits as { t: number; operator: string; event: string }[]).filter((h) => h.operator === "chr_0040_sweetpie" && h.event === "chr_0040_sweetpie_ultimate_skill");
    if (hs.length === 0) continue;
    const ts = [...new Set(hs.map((h) => h.t))].sort((a, b) => a - b);
    const out: string[] = [];
    for (let i = 0; i < ts.length; i++) out.push(`${((ts[i] as number) / 1000).toFixed(2)}${i > 0 ? ` (+${(((ts[i] as number) - (ts[i - 1] as number)) / 1000).toFixed(2)})` : ""}`);
    process.stdout.write(`${f}: ${out.join(" ")}\n`);
  }
}
