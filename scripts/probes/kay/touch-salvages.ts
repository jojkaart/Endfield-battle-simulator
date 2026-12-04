// Kay's salvages in each development log (round 31): the starts (`since`) of Bottomless Arsenal layers
// (buff_chr_0040_sweetpie_combo_skill_atk_up, one per salvage), each against her nearest battle skill (cast event or
// logged hit); "TOUCH?" where none is within 1.5 s: a salvage by the controlled operator touching a thrown weapon (G1,
// modelled since round 32 as a log-driven pickup: choices.ts loggedPickups, the same rule). Round 31: 2495 at 9.95 s, 2ca3 at 37.69 and 50.09 s; the rest are battle skills'.
// Run: node scripts/probes/kay/touch-salvages.ts (prints; writes nothing).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("Usage: node scripts/probes/kay/touch-salvages.ts\nKay's salvages (Bottomless Arsenal layer starts) against her battle skills, per development log.\n");
  process.exit(0);
}
const K = "chr_0040_sweetpie";
const DIR = join(import.meta.dirname, "../../../fixtures/pending");
type Fx = { team?: { operator: string }[]; hits?: { t: number; operator: string; event: string; effects: { buff: string; since?: number }[] }[]; casts?: { t: number; operator: string; skill: string }[] };
for (const name of readdirSync(DIR).filter((f) => f.endsWith(".json"))) {
  const fx = JSON.parse(readFileSync(join(DIR, name), "utf8")) as Fx;
  if (!fx.team?.some((b) => b.operator === K)) continue;
  const since = new Set<number>();
  for (const h of fx.hits ?? []) for (const e of h.effects) if (e.buff === `buff_${K}_combo_skill_atk_up` && e.since !== undefined) since.add(e.since);
  const skills = [...(fx.casts ?? []).filter((c) => c.operator === K && c.skill === `${K}_normal_skill`).map((c) => c.t), ...(fx.hits ?? []).filter((h) => h.operator === K && h.event === `${K}_normal_skill`).map((h) => h.t)];
  const lines = [...since].sort((a, b) => a - b).map((s) => {
    const near = skills.reduce((m, t) => (Math.abs(t - s) < Math.abs(m - s) ? t : m), Infinity);
    return `${(s / 1000).toFixed(2)}${Math.abs(near - s) <= 1500 ? "" : ` TOUCH? (battle skill ${Number.isFinite(near) ? ((near - s) / 1000).toFixed(1) + " s away" : "none"})`}`;
  });
  process.stdout.write(`${name}: ${lines.join(", ")}\n`);
}
