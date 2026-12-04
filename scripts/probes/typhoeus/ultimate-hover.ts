// Typhoeus's logged facts around each ultimate (2026-12-01, round 29's Typhoeus branch: her hover after an ultimate
// cast from the ground, in-game test 116): every cast event and her hits (key, value, Hovering ATK
// buff_chr_0034_typhoea_potential_atkup with its `since`, the hover's creation) from 4 s before the first ultimate event
// of a group to 16 s after it, every development log with her. Optional argument: a fixture id part (2ca3).
// Run: node scripts/probes/typhoeus/ultimate-hover.ts [id] (stdout; development logs only).
import { readFileSync, readdirSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const op = "chr_0034_typhoea";
const only = process.argv[2];
type Hit = { t: number; operator: string; event: string; value: number; effects?: { id?: string; buff?: string }[] };
for (const d of ["fixtures", "fixtures/pending"]) {
  for (const f of readdirSync(d)) {
    if (!f.endsWith(".json") || !f.startsWith("zmdlogs-")) continue;
    if (only && !f.includes(only)) continue;
    const fx = JSON.parse(readFileSync(`${d}/${f}`, "utf8"));
    const casts = (fx.casts ?? []).filter((c: { operator: string }) => c.operator === op);
    const ults = casts.filter((c: { skill: string }) => c.skill.endsWith("ultimate_skill"));
    if (ults.length === 0) continue;
    const groups: number[] = [];
    for (const u of ults) if (groups.length === 0 || u.t - (groups.at(-1) as number) > 25000) groups.push(u.t);
    for (const g of groups) {
      process.stdout.write(`\n== ${f} ultimate group from ${(g / 1000).toFixed(2)}\n`);
      const evs = (fx.casts ?? []).filter((c: { t: number }) => c.t >= g - 4000 && c.t <= g + 16000);
      const hits = (fx.hits as Hit[]).filter((h) => h.operator === op && h.t >= g - 4000 && h.t <= g + 16000);
      const rows = [
        ...evs.map((c: { t: number; operator: string; skill: string }) => ({ t: c.t, s: `EVENT ${c.operator === op ? "" : c.operator.replace(/^chr_\d+_/, "") + " "}${c.skill.replace(/^chr_\d+_[a-z]+_/, "")}` })),
        ...hits.map((h) => {
          const pa = (h.effects ?? []).find((e) => e.buff === "buff_chr_0034_typhoea_potential_atkup") as { since?: number } | undefined;
          const hov = !!pa;
          return { t: h.t, s: `  hit ${h.event.replace(op + "_", "")} ${h.value}${hov ? ` [hoverATK since ${((pa?.since ?? 0) / 1000).toFixed(2)}]` : ""}` };
        }),
      ].sort((a, b) => a.t - b.t);
      for (const r of rows) process.stdout.write(`${(r.t / 1000).toFixed(2)} ${r.s}\n`);
    }
  }
}
