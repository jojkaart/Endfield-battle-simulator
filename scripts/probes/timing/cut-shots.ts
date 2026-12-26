// Does a shot whose launch lies after its cast's cut still land (KitHit.launch, round 134)? Every logged cast of a skill
// that throws several shots, cut by its operator's next cast before the last was out: per operator and kind of the next
// cast, of the shots that were to leave so many frames after the cut, how many landed. A cast's landings are its key's
// hits from its start until its operator's next cast with that key, at most FLIGHT frames after its last launch, given
// to its shots in order. The placement takes a cast's start from its first landing at the launch frame, so a cut reads
// up to a flight (3 to 8 frames) too early: a shot 0 to 10 frames after it may have been out. A cast whose first shot
// lands over 5 frames before it can have left (Typhoeus's combo, whose whole volley mostly lands before the cut), or one
// cut where the game lets its operator cast nothing (a cantCastSkill channel: 2ca3's Liino ultimate at 6.96 s, whose 21
// shots land 7 s later), is misplaced, so its cut's frame says nothing: tallied apart in the last lines.
// Teammates' stops are taken out (world time). Development logs of one target.
// Run: node scripts/probes/timing/cut-shots.ts [--list]   (--list: each cast, its launches and landings)
import { loadGameData } from "@efsim/data";
import { FPS, hitLandingFrames, launchOf } from "@efsim/engine";
import { castFrames, castTimeStops, devFixtures, distinctCasts, placeHits, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

/** How long the last shot may fly. */
const FLIGHT = 15;
const BINS = [-Infinity, 0, 5, 10, 15, 25, Infinity];

const data = loadGameData();
const list = process.argv.includes("--list");
interface Shot {
  readonly operator: string;
  readonly next: string;
  /** Frames from the cut to its launch. */
  readonly after: number;
  readonly landed: boolean;
  /** Its cast is placed later than its own first landing allows. */
  readonly misplaced: boolean;
}

const shots: Shot[] = [];
for (const { fx, short } of devFixtures({})) {
  if (fx.severalTargets) continue;
  const placed = placeHits(data, fx);
  const casts = [...distinctCasts(placed)].sort((a, b) => a.start - b.start);
  const allStops = castTimeStops(data, placed.casts, castFrames(placed));
  for (const { operator } of fx.team) {
    const kit = data.kits.operators[operator];
    if (!kit) continue;
    const stops = allStops.filter((s) => s.operator !== operator);
    const frames = (a: number, b: number) => ((a <= b ? worldMs(a, b, stops) : -worldMs(b, a, stops)) * FPS) / 1000;
    const mine = casts.filter((c) => c.operator === operator);
    const throwsOne = (skillId: string, events: ReadonlySet<string>) => kit.skills.find((k) => k.skillId === skillId)?.hits.some((h) => h.events.some((e) => events.has(e)));
    for (const [i, c] of mine.entries()) {
      const skill = kit.skills.find((x) => x.skillId === c.skillId);
      const next = mine[i + 1];
      if (!skill || !next || skill.jumps) continue;
      const thrown = skill.hits.filter((h) => h.travels && !h.if && !h.requires && !h.world && !h.branch && typeof h.count === "number");
      const launches = thrown.flatMap((h) => hitLandingFrames(h).map((lands, k) => ({ lands, leaves: launchOf(h, k) ?? lands }))).sort((a, b) => a.lands - b.lands);
      const last = Math.max(...launches.map((x) => x.leaves));
      const cut = frames(c.start, next.start);
      if (launches.length < 2 || cut > last) continue;
      const events = new Set(thrown.flatMap((h) => h.events));
      const until = mine.slice(i + 1).find((x) => x.skillId !== null && throwsOne(x.skillId, events))?.start ?? Infinity;
      const landings = fx.hits.filter((h) => h.operator === operator && events.has(h.event) && h.t >= c.start - 100 && h.t < until && h.t < c.start + 6000).map((h) => frames(c.start, h.t));
      const landed = landings.filter((f) => f <= last + FLIGHT);
      if (list) process.stdout.write(`${short} ${operator} ${c.skillId} ${(c.start / 1000).toFixed(2)} → ${next.skillId} after ${cut.toFixed(1)}: out at ${launches.map((x) => x.leaves).join(",")}; landed at ${landed.map((f) => f.toFixed(0)).join(",")}\n`);
      const cantCast = data.skills[c.skillId as string]?.timing?.channels.some((x) => x.cantCastSkill && cut >= x.from && cut < x.to - 5);
      const misplaced = cantCast === true || (landed[0] ?? Infinity) < Math.min(...launches.map((x) => x.leaves)) - 5;
      for (const [k, x] of launches.entries()) shots.push({ misplaced, operator, next: next.kind ?? "?", after: x.leaves - cut, landed: k < landed.length });
    }
  }
}

const MISPLACED = "all, misplaced";
for (const operator of [...new Set(shots.map((x) => x.operator)), "all", MISPLACED]) {
  for (const next of [...new Set(shots.map((x) => x.next))]) {
    const of = shots.filter((x) => (!data.operators[operator] || x.operator === operator) && x.next === next && x.misplaced === (operator === MISPLACED));
    if (!of.length) continue;
    const cells = BINS.slice(1).map((to, i) => {
      const inBin = of.filter((x) => x.after > (BINS[i] as number) && x.after <= to);
      return `(${BINS[i]}, ${to}] ${inBin.filter((x) => x.landed).length}/${inBin.length}`;
    });
    process.stdout.write(`${data.operators[operator]?.name ?? operator} → ${next}: ${cells.join("  ")}\n`);
  }
}
