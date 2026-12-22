// Probe (scripts/probes/README.md): round 89 (2026-12-22): when the logged players press Rossi's combo sequence 2, against
// the ring that makes it perfect (sequence 1's frames 52 to 64), and the hit-stops of her two sequences. From the log
// alone, per sequence 2 (a combo hit whose Stagger's origin is combo_3_skill): the ms between sequence 1's two hits
// (frames 13 and 24; 7 frames more where her hit-stop at 13 held her, which it does only while she's controlled) and
// from its first afterhit (frame 33) to sequence 2's hit. By the placement: the press's frames after sequence 1 on her
// clock (teammates' stops out), and the path the check gives it.
// The perfect hit is frame 29 of sequence 2 behind a 0.4 s hit-stop at 27 (10 frames held): pressed inside the ring it
// lands 58 to 70 frames after frame 33, 1.93 to 2.33 s; the late one (frame 227, 15 after the press) needs 0.5 s.
// Run: node scripts/probes/rossi/sequence2.ts [fixture ids…] (development logs, no replay, seconds; writes nothing)
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { castTimeStops, devFixtures, distinctCasts, placeHits, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const ROSSI = "chr_0028_wulfa";
const SEQ1 = `${ROSSI}_combo_2_skill`;
const SEQ2 = `${ROSSI}_combo_3_skill`;
const AFTERHIT = "buff_chr_0028_wulfa_combo_2_damage";
/** How far back a sequence 1 belongs to a sequence 2 (ms): its 6 s window and the stops in it. */
const BACK_MS = 12_000;

/** Sorted numbers on one line. */
export const sorted = (x: readonly number[]): string => [...x].sort((a, b) => a - b).join(" ");

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const gaps: number[] = [];
  const after: number[] = [];
  const presses: Record<string, number[]> = {};
  for (const { short, fx } of devFixtures({ withAllOperators: [ROSSI], ...(argv.length ? { ids: [...argv] } : {}) })) {
    const hits = fx.hits.filter((h) => h.operator === ROSSI && (h.event === SEQ1 || h.event === AFTERHIT));
    const second = (h: (typeof hits)[number]) => h.poise?.origin === SEQ2;
    const placement = placeHits(data, fx);
    const casts = distinctCasts(placement).sort((a, b) => a.start - b.start);
    const stops = castTimeStops(data, placement.casts).filter((s) => s.operator !== ROSSI);
    for (const [i, h] of hits.entries()) {
      if (!second(h)) continue;
      const before = hits.slice(0, i).filter((x) => x.t > h.t - BACK_MS);
      const [h1, h2] = before.filter((x) => x.event === SEQ1 && !second(x)).slice(-2);
      const first = before.filter((x) => x.event === AFTERHIT).slice(-3)[0];
      const placed = placement.hits.get(h);
      const seq1 = placed && casts.filter((c) => c.skillId === SEQ1 && c.start < placed.cast.start).at(-1);
      const path = placed?.hits[0]?.id ?? "unplaced";
      const lag = placed && seq1 ? Math.round((worldMs(seq1.start, placed.cast.start, stops) * 30) / 1000) : null;
      if (h1 && h2) gaps.push(h2.t - h1.t);
      if (first) after.push(h.t - first.t);
      if (lag !== null) (presses[path] ??= []).push(lag);
      process.stdout.write(`${short} ${(h.t / 1000).toFixed(2)} s: ${path}, pressed ${lag ?? "?"} frames after sequence 1; its hits ${h1 && h2 ? h2.t - h1.t : "?"} ms apart, first afterhit → this ${first ? h.t - first.t : "?"} ms\n`);
    }
  }
  process.stdout.write(`sequence 1's hits apart (ms): ${sorted(gaps)}\nfirst afterhit → sequence 2's hit (ms): ${sorted(after)}\n`);
  for (const [path, x] of Object.entries(presses)) process.stdout.write(`pressed, ${path} (${x.length}): ${sorted(x)}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
