// Round 25 (same-ms task, 2026-11-28): hits logged at one ms and the layered kit buffs their own triggers stack (Rossi's
// and Chen's Wolven Blood, the gear sets' on-crit layers, every `efsim kit-census` layered buff whose layers a hit of
// the batch carries). Per batch of two or more hits of one operator at one logged ms, the layers each hit's logged value
// implies (hitexport.ts layerRows: the replay's layers plus the value's step over the primary reading, one layer's part
// of its zone) against the replay's own layers at that landing; a hit "reads" a count when its implied value is within
// 0.15 of a whole number. Per batch: whether every readable hit reads the replay's count ("replay"), one count for all
// ("one state": what a rule resolving the batch's triggers after all its damage would give), or neither; and per hit
// whether it reads the replay's count. Run it at two codes to compare a rule (the tree, then `node
// scripts/at-commit.ts <ref> --run scripts/probes/same-ms/batches.ts`).
//
//   node scripts/probes/same-ms/batches.ts [--ids a,b] [--buff <owner:id>] [-v]
//
// -v prints every readable batch: its hits by event key, the implied and the replay's layers. Development logs only.

import { loadGameData } from "@efsim/data";
import { effectiveKit } from "@efsim/engine";
import { devFixtures, hitRecords, layerRows, type HitRecord } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
if (args.includes("--help")) {
  process.stdout.write("node scripts/probes/same-ms/batches.ts [--ids a,b] [--buff owner:id] [-v]: per ms batch of one operator's hits, the layers each value implies against the replay's\n");
  process.exit(0);
}
const verbose = args.includes("-v");
const opt = (k: string) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : undefined);
const ids = opt("--ids")?.split(",");
const only = opt("--buff");
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;

const tally = new Map<string, { batches: number; replay: number; oneState: number; neither: number; hits: number; hitsReplay: number }>();
const row = (k: string) => tally.get(k) ?? tally.set(k, { batches: 0, replay: 0, oneState: 0, neither: 0, hits: 0, hitsReplay: 0 }).get(k) as NonNullable<ReturnType<typeof tally.get>>;
const whole = (x: number | null) => x !== null && Number.isFinite(x) && Math.abs(x - Math.round(x)) <= 0.15;

for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  if (fx.hits.some((h) => h.target !== undefined)) continue;
  const records = hitRecords(data, fx, short);
  // The layered kit buffs: any whose modifiers a landing carries more than once.
  const layered = new Set<string>();
  for (const r of records) {
    const n = new Map<string, number>();
    for (const m of r.landing?.modifiers ?? []) if (m.kitBuff) n.set(m.kitBuff, (n.get(m.kitBuff) ?? 0) + 1);
    for (const [k, c] of n) if (c > 1) layered.add(k);
  }
  const byMs = new Map<string, HitRecord[]>();
  for (const r of records) byMs.set(`${r.operator}|${r.t}`, [...(byMs.get(`${r.operator}|${r.t}`) ?? []), r]);
  for (const kitBuff of layered) {
    if (only && kitBuff !== only) continue;
    const [owner, id] = kitBuff.split(":", 2) as [string, string];
    const build = fx.team.find((b) => b.operator === owner);
    const def = build ? effectiveKit(data, build)?.buffs.find((d) => d.id === id) : undefined;
    const gameBuff = def?.gameBuff ?? null;
    for (const [key, group] of byMs) {
      if (group.length < 2 || !key.startsWith(`${owner}|`)) continue;
      const rows = layerRows(group, kitBuff, gameBuff).filter((x) => whole(x.implied));
      if (rows.length < 2) continue;
      const implied = rows.map((x) => Math.round(x.implied as number));
      const t = row(`${name(owner)} ${kitBuff}`);
      t.batches++;
      t.hits += rows.length;
      const same = rows.filter((x, i) => implied[i] === x.replay).length;
      t.hitsReplay += same;
      const kind = same === rows.length ? "replay" : implied.every((v) => v === implied[0]) ? "one state" : "neither";
      if (kind === "replay") t.replay++;
      else if (kind === "one state") t.oneState++;
      else t.neither++;
      if (verbose) {
        const t0 = group[0]?.t ?? 0;
        process.stdout.write(`${short} ${(t0 / 1000).toFixed(3)} ${name(owner)} ${kitBuff} ${kind}: ${rows.map((x, i) => `${x.record.event.replace(/^chr_\d+_[a-z]+_/, "")}${x.record.crit === true ? "(c)" : x.record.crit === false ? "(n)" : ""} ${implied[i]}/${x.replay}`).join(", ")}\n`);
      }
    }
  }
}
process.stdout.write("kit buff: readable batches (every readable hit the replay's count / one count for all / neither); readable hits reading the replay's count\n");
for (const [k, t] of [...tally].sort((a, b) => b[1].batches - a[1].batches)) process.stdout.write(`  ${k}: ${t.batches} (${t.replay} / ${t.oneState} / ${t.neither}); hits ${t.hitsReplay} of ${t.hits}\n`);
