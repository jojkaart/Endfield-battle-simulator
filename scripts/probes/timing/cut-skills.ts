// Battle skills, combos and ultimates the player broke off (round 164): every logged one of them whose operator attacks again
// with a basic, which can't interrupt it, over EARLY frames before the data lets one, no window of the skill opened for it. The
// log records no dodge; the game lets one end most actions at once. Per operator and kind how many of the casts were broken
// off, and how many of those lost hits that were still to come (kit hits of its own frames without a condition, launched after
// the break): such a break changes the fight (Last Rite's combo at b6aa 8.08 s, whose slash never consumed the Cryo).
// Teammates' stops are taken out (world time). Development logs of one target.
// Run: node scripts/probes/timing/cut-skills.ts [--list]   (--list: each broken off cast)
import { loadGameData } from "@efsim/data";
import { FPS, hitLandingFrames, launchOf } from "@efsim/engine";
import { castFrames, castTimeStops, devFixtures, distinctCasts, placeHits, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

/** Frames the placement may be off by. */
const EARLY = 5;
const list = process.argv.includes("--list");
const data = loadGameData();
interface Tally { casts: number; broken: number; lost: number; saved: number[]; logs: Set<string> }
const tallies = new Map<string, Tally>();
let logs = 0;
for (const { fx, short } of devFixtures({})) {
  if (fx.severalTargets) continue;
  logs++;
  const placed = placeHits(data, fx);
  const casts = [...distinctCasts(placed)].sort((a, b) => a.start - b.start);
  const allStops = castTimeStops(data, placed.casts, castFrames(placed));
  for (const { operator } of fx.team) {
    const kit = data.kits.operators[operator];
    if (!kit) continue;
    const stops = allStops.filter((s) => s.operator !== operator);
    const frames = (a: number, b: number) => (worldMs(a, b, stops) * FPS) / 1000;
    const mine = casts.filter((c) => c.operator === operator);
    for (const [i, c] of mine.entries()) {
      const skill = kit.skills.find((x) => x.skillId === c.skillId);
      const timing = data.skills[c.skillId as string]?.timing;
      if (!skill || !timing || skill.kind === "basic" || skill.beside) continue;
      const key = `${data.operators[operator]?.name} ${skill.kind}`;
      const tally = tallies.get(key) ?? { casts: 0, broken: 0, lost: 0, saved: [], logs: new Set<string>() };
      tallies.set(key, tally);
      tally.casts++;
      const next = mine[i + 1];
      if (!next || next.kind !== "basic" || skill.jumps) continue;
      const cut = frames(c.start, next.start);
      // Free as timing.ts freeAt has it, on the soonest path.
      const free = Math.min(timing.durationFrames, timing.exclusiveFrames, ...(timing.interruptibleFrom ?? []));
      const windows = timing.windows as readonly { from: number; to: number; skills?: readonly string[] }[];
      if (cut >= free - EARLY || windows.some((w) => cut >= w.from - EARLY && cut <= w.to && JSON.stringify(w).includes("attack"))) continue;
      const events = (h: { events: readonly string[] }) => fx.hits.some((x) => x.operator === operator && h.events.includes(x.event) && x.t >= c.start && x.t < c.start + 8000 && frames(c.start, x.t) > cut);
      const later = skill.hits.filter((h) => !h.if && !h.requires && !h.world && !h.branch && hitLandingFrames(h).some((lands, k) => (launchOf(h, k) ?? lands) > cut));
      const lost = later.filter((h) => !events(h));
      tally.broken++;
      tally.saved.push((free - cut) / FPS);
      tally.logs.add(short);
      if (lost.length) tally.lost++;
      if (list) process.stdout.write(`${short} ${key} ${(c.start / 1000).toFixed(2)}: next ${next.skillId?.split("_").slice(3).join("_")} at frame ${cut.toFixed(0)}, free at ${free}; still to come ${later.map((h) => h.id).join(",") || "nothing"}${lost.length ? `; never came: ${lost.map((h) => h.id).join(",")}` : ""}\n`);
    }
  }
}
const median = (x: readonly number[]) => ([...x].sort((a, b) => a - b)[Math.floor(x.length / 2)] ?? 0).toFixed(2);
process.stdout.write(`${logs} logs; casts, broken off by a basic attack, of those with hits lost; the time saved, median\n`);
for (const [key, t] of [...tallies].filter(([, x]) => x.broken).sort((a, b) => b[1].broken - a[1].broken)) process.stdout.write(`  ${key.padEnd(24)} ${String(t.casts).padStart(5)} ${String(t.broken).padStart(4)} ${String(t.lost).padStart(4)}  ${median(t.saved)} s, in ${t.logs.size} logs\n`);
const sum = (f: (t: Tally) => number) => [...tallies.values()].reduce((s, t) => s + f(t), 0);
process.stdout.write(`  ${"all".padEnd(24)} ${String(sum((t) => t.casts)).padStart(5)} ${String(sum((t) => t.broken)).padStart(4)} ${String(sum((t) => t.lost)).padStart(4)}  ${median([...tallies.values()].flatMap((t) => t.saved))} s\n`);
