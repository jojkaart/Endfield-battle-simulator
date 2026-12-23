// How late after a full second does Corrosion's next step come in the logs? Each hit whose value fits one step alone,
// where nothing held the Corrosion since its application (no stop of the replay's; no hidden holds, which this replay
// leaves out): is it past the step nearest to its age, or not yet? The delay that misplaces fewest, over all of them and
// split by step, by who applied it and by what reads it (docs/open-problems.md "Corrosion's growth: 2 frames late?").
// A moment is one Corrosion at one ms on one side of the edge: hits of the same ms count once.
// Run (about 5 min, so under scripts/with-lock.ts --kind single): node scripts/probes/corrosion/step-edge.ts [ids…]
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { corrosionRamp, devFixtures, logBuffReplay, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** How far from an edge a moment may be to be shown and counted (ms). */
const NEAR_MS = { before: -150, after: 200 };

interface Moment {
  readonly log: string;
  readonly corrosion: string;
  readonly step: number;
  /** Its age past the full second: in the log's ms, and in frames of the replay's landings. */
  readonly ms: number;
  readonly frames: number;
  readonly past: boolean;
  readonly applier: string;
  readonly forced: boolean;
}

function print(label: string, moments: readonly Moment[]): void {
  if (moments.length === 0) return;
  const count = (of: (m: Moment) => string) => new Set(moments.map(of)).size;
  const wrong = [0, 1, 2, 3, 4].map((late) => `+${late} ${moments.filter((m) => m.past !== m.frames >= late).length}`);
  console.log(`${label}: ${moments.length} moments of ${count((m) => m.corrosion)} Corrosions in ${count((m) => m.log)} fights; wrong with the steps n frames late: ${wrong.join(", ")}`);
}

function main(): void {
  const data = loadGameData();
  const assume = { "hidden-holds": "none" };
  const found = new Map<string, Moment>();
  for (const { short, fx } of devFixtures({ ids: process.argv.slice(2) })) {
    const placement = placeHits(data, fx, assume);
    const { replay } = logBuffReplay(data, fx, placement, { assume });
    const made = (replay.reactions as unknown as Record<string, unknown>[]).filter((r) => r["kind"] === "reaction" && r["status"] === "corrosion");
    if (made.length === 0) continue;
    for (const s of corrosionRamp(data, fx, placement, replay)) {
      if (s.low !== s.high || s.capped || !s.replay) continue;
      const [applied, landing] = [s.replay.applied, s.replay.landing].map((ms) => Math.round((ms * FPS) / 1000)) as [number, number];
      if (replay.appliedStops.some((x) => x.start + x.scales.length > applied && x.start < landing)) continue;
      const age = s.hit.t - s.since;
      const step = Math.round(age / 1000);
      const ms = age - step * 1000;
      if (step < 1 || ms < NEAR_MS.before || ms >= NEAR_MS.after) continue;
      const by = made.find((r) => Math.abs(Number(r["frame"]) - applied) <= 1);
      const moment: Moment = {
        log: short, corrosion: `${short} ${applied}`, step, ms, frames: landing - applied - step * FPS, past: s.low >= step,
        applier: data.operators[s.source]?.name ?? s.source, forced: by?.["initialHit"] === false,
      };
      found.set(`${moment.corrosion} ${s.hit.t} ${moment.past}`, moment);
    }
  }
  const moments = [...found.values()].sort((a, b) => a.ms - b.ms);
  for (const m of moments) console.log(`  ${m.ms} ms (${m.frames} frames) past step ${m.step}: ${m.past ? "past it" : "not yet"}, ${m.corrosion}, ${m.applier}`);
  print("all", moments);
  print("steps 1-3", moments.filter((m) => m.step <= 3));
  print("steps 4-7", moments.filter((m) => m.step >= 4 && m.step <= 7));
  print("steps 8+", moments.filter((m) => m.step >= 8));
  print("made by an infliction", moments.filter((m) => !m.forced));
  print("forced", moments.filter((m) => m.forced));
  for (const applier of new Set(moments.map((m) => m.applier))) print(applier, moments.filter((m) => m.applier === applier));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
