// Round 124 (engine assumption ultimate-in-stop): do a team's ultimates' time stops ever overlap, or does the second
// wait for the first's end? The placement of the development logs puts 18 pairs on top of each other. No hit of a
// teammate lands inside a stop, so each stop needs a gap in the log's hits of its length.
//   (default)  A check `waits` can lose. For each overlapping pair one ultimate stays where its own hit puts it; the
//              other's stop then has one possible place before it, fixed by its own first hit carried through the
//              later stop. How far from there is the nearest place without a hit (signed, seconds)? And the same for
//              phantom stops (1.67 and 1.93 s, ending 0.1, 0.5 and 1 s before an ultimate no other is near): chance.
//   --after    How long after another operator's ultimate stop the next ultimate starts, as placed: a histogram.
//   --others   Combos and battle skills whose first landing comes sooner after a teammate's stop than their own frames
//              allow from its end: they started before it, or inside it.
// Run: node scripts/probes/timing/ultimate-turns.ts [--after | --others [--list]] [ids…]   (no replay: about a minute)
// Round 124, 97 logs, the placement before it: of the 13 pairs that can be tested 8 within 0.1 s, of 1218 phantoms 89
// (7%; a pair is tried in both orders, a phantom in one, so 14% is the pairs' chance), median 2.36 s; misses 9c6e, 7910
// (55 s), cb92 (60 s), 4a64 (0.25 s), 2ca3. Since then the placement moves those 8 (logcasts.ts turnsBefore): `node
// scripts/at-commit.ts f87d8656 --run <this file>` prints the old pairs. With it, --after: 382, 72 of them in the first
// 0.5 s after the stop, 26 in the next 0.5 s, 24 in the following 1 s, 27 and 28 in each second after that. --others: 59
// combos and 4 battle skills start before the stop's end by their own frames, up to 1.3 s; 19 and 7 more land in the
// batch at its end, which can be a hit held by the stop.
import { loadGameData } from "@efsim/data";
import { castTimeStops, devFixtures, placeHits } from "@efsim/logs";
import { FPS } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const ms = (frames: number) => (frames * 1000) / FPS;
const sec = (t: number) => (t / 1000).toFixed(2);
/** A hit this near a stop's edge doesn't speak against it (ms): the log's time and the frame round apart. */
const EDGE = 50;

function placed(data: ReturnType<typeof loadGameData>, fx: ReturnType<typeof devFixtures>[number]["fx"]) {
  const p = placeHits(data, fx);
  const first = new Map<object, { t: number; frame: number }>();
  for (const [h, q] of p.hits) {
    if (q.frame === undefined || q.sameAs !== undefined) continue;
    const cur = first.get(q.cast);
    if (!cur || h.t < cur.t) first.set(q.cast, { t: h.t, frame: q.frame });
  }
  const stops = p.casts
    .filter((c) => c.kind === "ultimate")
    .flatMap((c) =>
      castTimeStops(data, [c])
        .filter((x) => x.scales.length > 20 && Math.min(...x.scales) === 0)
        .map((x) => ({ operator: c.operator, start: ms(x.start), length: ms(x.scales.length), first: first.get(c) })),
    )
    .sort((x, y) => x.start - y.start);
  return { p, first, stops };
}

type Stop = ReturnType<typeof placed>["stops"][number];

function turns(data: ReturnType<typeof loadGameData>, fixtures: ReturnType<typeof devFixtures>): void {
  const chance: number[] = [];
  for (const { short, fx } of fixtures) {
    const { stops } = placed(data, fx);
    const opening = Math.min(...fx.hits.map((h) => h.t));
    const quiet = (end: number, length: number) => !fx.hits.some((h) => h.t > end - length + EDGE && h.t < end - EDGE);
    const shift = (end: number, length: number) => {
      for (let d = 0; d <= 6000; d += 10) for (const s of d === 0 ? [0] : [d, -d]) if (quiet(end + s, length)) return s;
      return NaN;
    };
    for (const [i, x] of stops.entries()) {
      if (!stops.some((y) => y !== x && y.start < x.start + x.length + 4000 && y.start + y.length > x.start - 4000)) {
        for (const length of [1667, 1933]) for (const gap of [100, 500, 1000]) chance.push(shift(x.start - gap, length));
      }
      for (const y of stops.slice(i + 1)) {
        if (y.operator === x.operator || y.start > x.start + x.length - 100) continue;
        const inOrder = (a: Stop, b: Stop) => {
          const name = a.operator.slice(9);
          if (!a.first) return `${name} first: no hit of hers`;
          const left = a.first.t - (b.start + b.length);
          if (left < -100) return `${name} first: her hit comes ${sec(-left)} s before the other's stop ends`;
          const end = b.start - (ms(a.first.frame) - a.length) + left;
          if (end > b.start + 70) return `${name} first: she'd end ${sec(end - b.start)} s inside the other's`;
          if (end - a.length < opening) return `${name} first, ending ${sec(end)}: before the log's first hit, quiet by itself`;
          return `${name} first, ending ${sec(end)}: nearest quiet place ${sec(shift(end, a.length))} s off`;
        };
        console.log(`${short} ${x.operator.slice(9)} ${sec(x.start)} + ${y.operator.slice(9)} ${sec(y.start)}: ${inOrder(x, y)} | ${inOrder(y, x)}`);
      }
    }
  }
  const off = chance.map(Math.abs).sort((a, b) => a - b);
  console.log(`chance: of ${off.length} phantom stops ${off.filter((v) => v <= 100).length} within 0.1 s of a quiet place, ${off.filter((v) => v <= 300).length} within 0.3 s; median ${sec(off[off.length >> 1] ?? 0)} s`);
}

function after(data: ReturnType<typeof loadGameData>, fixtures: ReturnType<typeof devFixtures>): void {
  const starts = fixtures.flatMap(({ fx }) => {
    const { stops } = placed(data, fx);
    return stops.slice(1).flatMap((next, i) => {
      const before = stops[i] as Stop;
      return next.operator === before.operator ? [] : [next.start - before.start - before.length];
    });
  });
  const bins = [-3000, -100, 0, 100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000];
  console.log(`${starts.length} ultimates next after another operator's; the start less the stop's end:`);
  bins.slice(1).forEach((to, i) => console.log(`  ${sec(bins[i] as number)} to ${sec(to)} s: ${starts.filter((x) => x >= (bins[i] as number) && x < to).length}`));
}

function others(data: ReturnType<typeof loadGameData>, fixtures: ReturnType<typeof devFixtures>, list: boolean): void {
  const count = { combo: [0, 0], battle: [0, 0] };
  for (const { short, fx } of fixtures) {
    const { p, first, stops } = placed(data, fx);
    // Stops no other is near, and nothing of a teammate's lands inside.
    const lone = stops.filter((s) => {
      const end = s.start + s.length;
      return !stops.some((o) => o !== s && o.start < end + 100 && o.start + o.length > s.start - 100) && !fx.hits.some((h) => h.operator !== s.operator && h.t > s.start + 120 && h.t < end - 120);
    });
    for (const c of p.casts) {
      const f = first.get(c);
      if (!f || (c.kind !== "combo" && c.kind !== "battle")) continue;
      const plain = f.t - ms(f.frame);
      for (const s of lone) {
        const end = s.start + s.length;
        if (c.operator === s.operator || f.t < end - 60 || plain >= end - 70 || plain < s.start - 100) continue;
        const batched = f.t <= end + 110;
        count[c.kind][batched ? 1 : 0] = (count[c.kind][batched ? 1 : 0] as number) + 1;
        if (list && !batched) console.log(`${short} ${c.skillId} lands ${sec(f.t)} at its frame ${f.frame}: ${sec(end - plain)} s before ${s.operator.slice(9)}'s stop ends (${sec(end)})`);
      }
    }
  }
  for (const [kind, [clear, batched]] of Object.entries(count)) console.log(`${kind}: ${clear} start before the stop's end by their own frames, ${batched} more land in the batch at its end`);
}

function main(): void {
  const args = process.argv.slice(2);
  const ids = args.filter((a) => !a.startsWith("--"));
  const data = loadGameData();
  const fixtures = devFixtures().filter(({ short }) => ids.length === 0 || ids.includes(short));
  if (args.includes("--after")) after(data, fixtures);
  else if (args.includes("--others")) others(data, fixtures, args.includes("--list"));
  else turns(data, fixtures);
}

if (import.meta.main) main();
