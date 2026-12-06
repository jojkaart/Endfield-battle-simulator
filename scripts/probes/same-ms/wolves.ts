// Round 25 (same-ms task, 2026-11-28): Rossi's Wolven Ambrage projectiles logged at one ms, their keys by value (the
// Wolven Blood layers each reads), with the log's listed layers and final at the ms, and each value's step over the
// lowest in layers (the listed damage bonus zone, so approximate: the panel's own bonus isn't listed; a crit's step
// is the crit zone's). Below the max, the ascending orders counted: the projectiles' landing order (kit wolf_1–4).
//
//   node scripts/probes/same-ms/wolves.ts        (development logs with Rossi; prints to stdout)
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const order = new Map<string, number>();
for (const { short, fx } of devFixtures({ withAllOperators: ["Rossi"] })) {
  const byMs = new Map<number, (typeof fx.hits)[number][]>();
  for (const h of fx.hits) {
    if (h.operator !== "chr_0028_wulfa" || !/normal_skill_projhit|crit_extra/.test(h.event)) continue;
    byMs.set(h.t, [...(byMs.get(h.t) ?? []), h]);
  }
  for (const [t, all] of byMs) {
    const xs = all.filter((h) => /projhit/.test(h.event));
    if (xs.length < 2) continue;
    const ref = xs[0] as (typeof xs)[number];
    const eff = ref.effects ?? [];
    const layers = eff.filter((e) => e.buff === "buff_wpn_sword_0022_layer" && e.element === "fire");
    const final = eff.some((e) => e.buff === "buff_wpn_sword_0022_final");
    const per = layers[0]?.value ?? 0;
    const zone = 1 + eff.filter((e) => e.zone === "damageBonus" && (e.element === "fire" || e.element === null)).reduce((s, e) => s + (e.value ?? 0), 0);
    const s = [...xs].sort((a, b) => a.value - b.value);
    const min = s[0]?.value ?? 1;
    const step = (v: number) => (per ? (((v / min - 1) * zone) / per).toFixed(1) : "?");
    const seq = s.map((x) => `${x.event.replace(/.*projhit/, "p")}${x.crit === true ? "c" : x.crit === false ? "n" : ""}+${step(x.value)}`).join(" ");
    const extras = all.length - xs.length;
    process.stdout.write(`${short} ${(t / 1000).toFixed(3)} listed ${layers.length}${final ? "+final" : ""} extras ${extras}: ${seq}\n`);
    if (!final && layers.length < 16) {
      const key = s.map((x) => x.event.replace(/.*projhit/, "")).join("");
      order.set(key, (order.get(key) ?? 0) + 1);
    }
  }
}
process.stdout.write(`\nbelow max, by ascending value: ${[...order].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join(" ")}\n`);
