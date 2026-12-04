// Every unpinned landing the log check pairs with a logged hit (BuffReplay.landing / statusLanding, LandedHit.ref
// unset), one JSON line each, for the trigger-offsets task (round 25: Arcane's ultimate lasers, Liino's projectiles,
// Combustion and bleed ticks off their logged hits by an offset shared by kind). The analysis reads the file
// (scripts/probes/trigger-offsets/offsets.ts), so the slow pass (a replay per log) runs once.
//
//   node scripts/probes/trigger-offsets/dump.ts [--ids a,b] [--assume id=r] --out scratch/offsets.jsonl
//
// Per line: the log (short id), the logged hit's ms and its exact frame (ms × FPS / 1000, unrounded), the number of
// the log's hits at that ms (a batch), the landing's frame, operator, kind (status, trigger, cast, other), skill and
// hit id (a status: the logged event), the trigger and its firing's frame and event, and the logged crit.

import { writeFileSync } from "node:fs";
import { loadGameData } from "@efsim/data";
import { FPS, parseReactionEvent, type LandedHit } from "@efsim/engine";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
if (args.includes("--help")) {
  process.stdout.write("node scripts/probes/trigger-offsets/dump.ts [--ids a,b] --out <file>: every unpinned paired landing as a JSON line\n");
  process.exit(0);
}
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const ids = opt("--ids")?.split(",");
// --assume id=r (repeatable): the replay under another reading.
const assume = Object.fromEntries(args.flatMap((a, i) => (a === "--assume" && args[i + 1] ? [(args[i + 1] as string).split("=", 2) as [string, string]] : [])));
const out = opt("--out") ?? "scratch/offsets.jsonl";
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;
const lines: string[] = [];

for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  const { replay } = logBuffReplay(data, fx, Object.keys(assume).length ? { assume } : undefined);
  const atMs = new Map<number, number>();
  for (const h of fx.hits) atMs.set(h.t, (atMs.get(h.t) ?? 0) + 1);
  for (const h of fx.hits) {
    const status = parseReactionEvent(h.event) !== null;
    const x = status ? replay.statusLanding(h) : replay.landing(h);
    if ("unknown" in x) continue;
    const l = x as LandedHit;
    if (l.ref !== undefined) continue;
    const kind = status ? "status" : l.fired ? "trigger" : l.cast !== undefined ? "cast" : "other";
    lines.push(
      JSON.stringify({
        log: short,
        t: h.t,
        exact: (h.t * FPS) / 1000,
        batch: atMs.get(h.t),
        frame: l.frame,
        op: name(h.operator),
        kind,
        key: status ? h.event : `${l.skillId}/${l.hitId}`,
        trigger: l.fired?.trigger,
        firedAt: l.fired?.frame,
        firedBy: l.fired?.event,
        cast: l.cast,
        crit: h.crit,
      }),
    );
  }
  process.stderr.write(`${short} done\n`);
}
writeFileSync(out, lines.join("\n") + "\n");
process.stdout.write(`${lines.length} landings to ${out}\n`);
process.stdout.write("EFSIM-DONE trigger-offsets-dump pass\n");
