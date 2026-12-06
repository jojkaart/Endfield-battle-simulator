// Does a layer-1 TimeDilationAction on an operator change her own skill clock (round 35, the freezes lead 3)? Mi Fu's
// battle skill Trail and Mangle (chr_0031_mifu_normalskill_2) runs one at its frame 0 on herself (targetSource 4,
// layer 1, scale 1.25, finishByAction: its first 15 frames), which the kit leaves out (her kit's Ti1b). If it played
// her skill faster, its mangle (kit frame 24) would come 3 frames sooner after its first flurry hit (kit frame 3): at
// 21.6 against 24. Per placed cast of every development log: each landing's kit frame against the log's, in world
// frames from the first landing (anchored at its kit frame; the replay's stops of other operators out).
//   node scripts/probes/freezes/mifu-speedup.ts
// 2026-12-02: 17 casts with a mangle, at 21.1–26.5 frames (median 24.8): not sped (the kit's frames).
import { loadGameData } from "@efsim/data";
import { devFixtures, placeHits, replayTimeStops, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const mangles: number[] = [];
for (const { short, fx } of devFixtures({ withAllOperators: ["Mi Fu"] })) {
  if (fx.hits.some((h) => h.target)) continue;
  const placement = placeHits(data, fx);
  const stops = replayTimeStops(data, fx, placement);
  const byCast = new Map<object, { t: number; frame: number }[]>();
  for (const [h, p] of placement.hits) if (p.frame !== undefined && p.cast.skillId === "chr_0031_mifu_normalskill_2") byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), { t: h.t, frame: p.frame }]);
  for (const [c, list] of byCast) {
    const others = stops.filter((s) => s.operator !== (c as { operator: string }).operator);
    const l = [...new Map(list.map((x) => [`${x.t}|${x.frame}`, x])).values()].sort((a, b) => a.t - b.t);
    const first = l[0]!;
    const at = (x: { t: number }) => (worldMs(first.t, x.t, others) * 30) / 1000 + first.frame;
    for (const x of l) if (x.frame === 24) mangles.push(at(x));
    process.stdout.write(`${short} ${(first.t / 1000).toFixed(2)} kit:log frames ${l.map((x) => `${x.frame}:${at(x).toFixed(1)}`).join(" ")}\n`);
  }
}
mangles.sort((a, b) => a - b);
process.stdout.write(`mangle (kit 24; 21.6 if sped): n ${mangles.length}, ${mangles[0]?.toFixed(1)}–${mangles.at(-1)?.toFixed(1)}, median ${mangles[Math.floor((mangles.length - 1) / 2)]?.toFixed(1)}\n`);
