// Round 121: how soon after its event Pogranichnik's Decisive Assault strikes, from the logs' own times (no replay).
// Every logged Assault (finish4) and harass (attack2) against the nearest event before it that can make it, at least
// 100 ms earlier: a physical status on the enemy or a slash of his own combo (buff_…_ultimate_skill_abilityentity_inaura,
// abilityEvents 59 and 101). An event at the strike's own ms is another strike's (the log stamps several hits at once).
//   node scripts/probes/entities/assault-delays.ts [--rows]
// Prints the quartiles per kind of event, `--rows` each Assault. Development logs only; seconds, no lock.
import { loadGameData } from "@efsim/data";
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const P = "chr_0029_pograni";
const rows = process.argv.includes("--rows");
const data = loadGameData();
const delays = new Map<string, number[]>();
for (const { short, fx } of devFixtures({ withAllOperators: [P] })) {
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const kindOf = (h: (typeof hits)[number]) =>
    h.operator === P && h.event.startsWith(`${P}_combo_skill`) ? "a slash of his combo"
    : /^buff_physical_/.test(h.event) ? (/crushed|fracture/.test(h.event) ? "a Crush or Breach" : "a Lift or Knock Down")
    : null;
  for (const h of hits) {
    const what = h.event.endsWith("abilityentity_finish4") ? "Assault" : h.event.endsWith("abilityentity_attack2") ? "harass" : null;
    if (!what) continue;
    const cause = hits.findLast((x) => x.t <= h.t - 100 && kindOf(x) !== null);
    if (!cause || h.t - cause.t > 3000) continue;
    const key = `${what} after ${kindOf(cause)}`;
    delays.set(key, [...(delays.get(key) ?? []), h.t - cause.t]);
    if (rows && what === "Assault") process.stdout.write(`${short} ${(cause.t / 1000).toFixed(2)} -> ${(h.t / 1000).toFixed(2)} s: ${h.t - cause.t} ms after ${data.operators[cause.operator]?.name ?? cause.operator}'s ${cause.event}\n`);
  }
}
for (const [key, ms] of [...delays].sort(([a], [b]) => a.localeCompare(b))) {
  ms.sort((a, b) => a - b);
  const at = (q: number) => ms[Math.round(q * (ms.length - 1))];
  process.stdout.write(`${key}: n ${ms.length}, least ${ms[0]}, quartiles ${at(0.25)} / ${at(0.5)} / ${at(0.75)}, most ${ms.at(-1)} ms\n`);
}
