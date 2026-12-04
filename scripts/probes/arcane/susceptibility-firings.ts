// Probe (scripts/probes/README.md): accuracy round 33, Arcane (2026-12-02). For every development fixture whose team
// wears Solemn Phalanx: the wearer's Susceptibility starts (vulnerable_* since values, her source) against the starts
// of the weapon's Susceptibility buff as the log lists it (will_dmg on the enemy in WILL, wisd_atkup on her in INT):
// "Y" a new since within 0.6 s, "r" listed 18–21 s after (refreshed), "?" too near the fight's end, "-" neither. It
// read the WILL listener (the same maxTriggerCnt 1 as INT's) listed at every Susceptibility in every WILL fight but
// 1d91 (whose export lists no Solemn Phalanx buff at all), so maxTriggerCnt 1 isn't a cap on the fight.
// node scripts/probes/arcane/susceptibility-firings.ts [dir,dir…]  (default fixtures/pending,fixtures,fixtures/multi-target)
import { readdirSync, readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
type Effect = { buff: string; source: string | null; since: number | null };
type Hit = { t: number; operator: string; effects: Effect[] };
const dirs = (process.argv[2] ?? "fixtures/pending,fixtures,fixtures/multi-target").split(",");
for (const d of dirs) {
  for (const f of readdirSync(d)) {
    if (!f.startsWith("zmdlogs-") || !f.endsWith(".json")) continue;
    const fx = JSON.parse(readFileSync(`${d}/${f}`, "utf8")) as { stage: string | null; team: { operator: string; weapon: { id: string } }[]; hits: Hit[] };
    for (const m of fx.team) {
      if (m.weapon.id !== "wpn_funnel_0016") continue;
      const op = m.operator;
      const susc = new Set<number>();
      const starts = new Map<string, Set<number>>();
      const listedAt = new Map<string, number[]>();
      for (const h of fx.hits) {
        for (const e of h.effects) {
          if (e.source !== op || e.since === null) continue;
          if (/vulnerable_(natural|crystal|fire|pulse)$/.test(e.buff)) susc.add(e.since);
          const k = e.buff.match(/funnel_0016_(will_dmg|wisd_atkup|will_atk|wisd_natureup)$/)?.[1];
          if (k) {
            if (!starts.has(k)) starts.set(k, new Set());
            starts.get(k)!.add(e.since);
            if (!listedAt.has(k)) listedAt.set(k, []);
            listedAt.get(k)!.push(h.t);
          }
        }
      }
      const end = fx.hits.at(-1)!.t;
      const mode = starts.has("wisd_atkup") || starts.has("wisd_natureup") ? "INT" : starts.size ? "WILL" : "none";
      const key = mode === "INT" ? "wisd_atkup" : "will_dmg";
      const st = [...(starts.get(key) ?? [])];
      const la = listedAt.get(key) ?? [];
      const marks = [...susc].sort((a, b) => a - b).map((s) => {
        const y = st.some((x) => Math.abs(x - s) <= 600);
        const r = la.some((t) => t >= s + 18000 && t <= s + 21000);
        const tail = s + 18000 > end ? "?" : "";
        return `${(s / 1000).toFixed(1)}${y ? "Y" : r ? "r" : tail || "-"}`;
      });
      console.log(`${f.slice(8, 12)} ${op.slice(9)} ${mode} stage ${fx.stage ?? "null"} | ${marks.join(" ")}`);
    }
  }
}
