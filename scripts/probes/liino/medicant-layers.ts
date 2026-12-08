// Accuracy round 61 (the Liino lead; kit assumption liino-soundwave-reach): Liino's weapon's Medicant layers
// (wpn_lance_0014.atk) on her teammates, three ways on each teammate's hit with a landing and a logged crit: the
// replay's own count (BuffReplay.kitWindows: the kit's gain rule, even where the check reads the layers from the
// listing, as it does in every log that lists them: her combo heals the controlled operator, replaycrits.ts unjudged),
// the listing's (min(entries, 4)) and the layers the logged value implies with every other input as the check reads
// them (scripts/probes/kits/liino-medicant-layers.ts's formula). Per stance (Vocalist alone, Cosmovoice, neither) and
// controlled or not (the replay's controlled operator), the means on the clean hits (implied within 0.15 of a whole
// number) and how often the replay's count is the damage's, above or below it. 2026-12-08 at 9ddd7e3 (the kit's
// every-tick heals, the reading `team`): Vocalist, the others: replay 3.76, damage 2.25, listing 2.19.
//
// Usage: node scripts/probes/liino/medicant-layers.ts [ids…] [--assume <id>=<reading>]… [--rows]
//        node scripts/probes/liino/medicant-layers.ts --from <rows file>     (the tables from a --rows output)
//
// A replay each (hitsOf's cache for the records): run it under the lock in the background for every log
// (`node scripts/with-lock.ts --name medicant --kind single node scripts/probes/liino/medicant-layers.ts`).
// Development logs only (devFixtures: verified and pending; never fixtures/holdout/).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, hitsOf, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const LI = "chr_0035_liino";
const KEY = `${LI}:wpn_lance_0014.atk`;
const G = "buff_wpn_lance_0014_damageup";

export interface LayerRow { readonly fight: string; readonly op: string; readonly t: number; readonly event: string; readonly listed: number; readonly kit: number; readonly implied: number; readonly controlled: boolean; readonly cosmo: boolean; readonly vocalist: boolean }

const isLayer = (m: { readonly zone: string; readonly source: string; readonly kitBuff?: string }) => m.zone === "atk" && (m.kitBuff === KEY || /lance_0014|Medicant/.test(m.source));

/** The tables (above) from the rows. */
export function layerTables(rows: readonly LayerRow[]): string[] {
  const clean = rows.filter((r) => Math.abs(r.implied - Math.round(r.implied)) <= 0.15 && r.implied > -0.5 && r.implied < 4.5);
  const mean = (xs: readonly number[]) => (xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)).toFixed(2);
  const share = (rs: readonly LayerRow[], f: (d: number) => boolean) => (rs.filter((r) => f(r.kit - Math.round(r.implied))).length / Math.max(1, rs.length)).toFixed(2);
  const out: string[] = [];
  const stances = [["vocalist", (r: LayerRow) => r.vocalist && !r.cosmo], ["cosmovoice", (r: LayerRow) => r.cosmo], ["neither", (r: LayerRow) => !r.vocalist && !r.cosmo]] as const;
  for (const [name, f] of stances) {
    for (const c of [true, false]) {
      const rs = clean.filter((r) => f(r) && r.controlled === c);
      out.push(`${name.padEnd(10)} ${c ? "controlled" : "other     "} hits ${String(rs.length).padStart(5)}  replay ${mean(rs.map((r) => r.kit))}  damage ${mean(rs.map((r) => Math.round(r.implied)))}  listing ${mean(rs.map((r) => Math.min(r.listed, 4)))}  replay = damage ${share(rs, (d) => d === 0)}, above ${share(rs, (d) => d > 0)}, below ${share(rs, (d) => d < 0)}`);
    }
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const fromAt = args.indexOf("--from");
  if (fromAt >= 0) {
    const rows = readFileSync(args[fromAt + 1] as string, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as LayerRow);
    for (const l of layerTables(rows)) console.log(l);
    return;
  }
  const assume: Record<string, string> = {};
  const ids: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i] as string;
    if (a === "--assume") {
      const [k, v] = (args[++i] ?? "").split("=");
      if (!k || !v) throw new Error("--assume takes <id>=<reading>");
      assume[k] = v;
    } else if (!a.startsWith("--")) ids.push(a);
  }
  const data = loadGameData();
  const rows: LayerRow[] = [];
  for (const f of devFixtures({ withAllOperators: [LI], ...(ids.length ? { ids } : {}) })) {
    process.stderr.write(`${f.short}\n`);
    const recs = await hitsOf(() => data, f.file);
    const { replay } = logBuffReplay(data, f.fx, Object.keys(assume).length ? { assume } : {});
    const team = f.fx.team.map((m) => m.operator).filter((o) => o !== LI);
    const windows = new Map(team.map((o) => [o, replay.kitWindows(KEY, o)]));
    const layerValue = recs.flatMap((r) => (r.landing?.modifiers ?? []).filter(isLayer)).find(() => true)?.value;
    if (!layerValue) continue;
    for (const r of recs) {
      if (!team.includes(r.operator) || r.kind !== "skill" || !r.predicted || r.crit === null || !r.landing?.zones) continue;
      const mods = r.landing.modifiers;
      const read = mods.filter(isLayer).length;
      const atk = r.landing.zones.atk as number;
      const base = atk / (1 + mods.filter((m) => m.zone === "atk").reduce((s, m) => s + m.value, 0));
      const ms = (r.landing.frame * 1000) / FPS;
      const st = replay.stateAt(r.landing.frame);
      const on = (id: string) => (st?.buffs ?? []).some((b) => b.owner === LI && b.id === id);
      rows.push({
        fight: f.short,
        op: r.operator,
        t: r.t,
        event: r.event,
        listed: r.listed.filter((x) => x.startsWith(G)).map((x) => Number(/×(\d+)/.exec(x)?.[1] ?? 1)).reduce((s, n) => s + n, 0),
        kit: Math.min(4, (windows.get(r.operator) ?? []).filter((w) => w.start <= ms && ms < w.end).length),
        implied: read + ((r.value / r.predicted - 1) * atk) / (base * layerValue),
        controlled: st?.controlled === r.operator,
        cosmo: on("cosmovoice_amp"),
        vocalist: on("vocalist_stance"),
      });
    }
  }
  if (args.includes("--rows")) for (const r of rows) console.log(JSON.stringify(r));
  for (const l of layerTables(rows)) console.log(l);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
