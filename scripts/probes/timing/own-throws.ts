// Where the logs land what an operator has thrown (their hits with a launch) when their own ultimate starts before it lands:
// inside the ultimate's stop, as both engines did until round 128, or after it, spread as it would have come
// (docs/design/timeline.md "What an operator has thrown under their own stop"). A hit logged in the ms the stop ends ran on
// inside it, as the log puts everything there that happens inside a stop.
//   node scripts/probes/timing/own-throws.ts [fixture…] [--summary]
// A line per hit due inside the stop of the development logs: thrown, the stop, when it was due, when the log has it, and
// the time it still needed against what it took after the stop's end, the others' stops taken out; then a line per
// operator and skill kind, how much of the stop the throws waited (the median of came − needed: 0, the whole of it; minus
// the stop's length, none), and the kits that have such throws. A minute.
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, placeHits } from "@efsim/logs";
import { castFrames, castTimeStops, worldMs } from "../../../packages/logs/src/logcasts.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

/** A throw this near the stop's start or end (ms) is undecided: the log's own grain. */
const EDGE_MS = 100;
/** Throws older than this (ms) at the ultimate's start belong to another question. */
const LONGEST_MS = 6000;

function main(): void {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { summary: { type: "boolean", default: false } } });
  const data = loadGameData();
  const name = (operator: string) => data.operators[operator]?.name ?? operator;
  const seconds = (ms: number) => (ms / 1000).toFixed(2);
  /** How long a skill's stop holds everyone else (ms); none: 0. */
  const stopOf = (skillId: string) => {
    const stop = data.skills[skillId]?.timing?.slowdowns.find((x) => x.from === 0 && Math.min(...x.scales) === 0);
    return ((stop?.scales.length ?? 0) * 1000) / FPS;
  };
  const counts = new Map<string, { inside: number; after: number; casts: Set<object>; late: number[] }>();
  for (const { short, fx } of devFixtures(positionals.length ? { ids: positionals } : {})) {
    const placement = placeHits(data, fx);
    const { casts, hits } = placement;
    const stops = castTimeStops(data, casts, castFrames(placement));
    for (const ultimate of casts.filter((c) => c.kind === "ultimate" && stopOf(c.skillId) > 0)) {
      const over = ultimate.start + stopOf(ultimate.skillId);
      const others = stops.filter((s) => s.operator !== ultimate.operator);
      for (const [hit, { cast, frame, hits: slots, sameAs }] of hits) {
        const thrown = cast.operator === ultimate.operator && cast.kind !== "ultimate" && cast.start < ultimate.start && ultimate.start - cast.start < LONGEST_MS;
        if (!thrown || frame === undefined || sameAs !== undefined || !slots.length || !slots.every((x) => x.launch !== undefined)) continue;
        const needed = (frame * 1000) / FPS - worldMs(cast.start, ultimate.start, others);
        const due = ultimate.start + needed;
        if (hit.t < ultimate.start || due < ultimate.start + EDGE_MS || due > over - EDGE_MS) continue;
        const where = hit.t < over - EDGE_MS ? "inside" : "after";
        const key = `${name(cast.operator)} ${cast.kind}`;
        const count = counts.get(key) ?? { inside: 0, after: 0, casts: new Set(), late: [] };
        const came = hit.t < over ? hit.t - over : worldMs(over, hit.t, others);
        counts.set(key, { ...count, [where]: count[where] + 1, casts: count.casts.add(cast), late: [...count.late, came - needed] });
        if (!values.summary) console.log(`${short} ${key} thrown ${seconds(cast.start)}, stop ${seconds(ultimate.start)}–${seconds(over)}, due ${seconds(due)}, logged ${seconds(hit.t)}: ${where}; needed ${Math.round(needed)} ms more, came ${Math.round(came)} ms after the stop`);
      }
    }
  }
  const quantile = (xs: readonly number[], q: number) => Math.round([...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))] ?? 0);
  for (const [key, { inside, after, casts, late }] of [...counts].sort(([, a], [, b]) => b.after - a.after)) console.log(`${key}: ${casts.size} casts, ${inside} hits inside the stop, ${after} after it; came − needed ${quantile(late, 0.5)} ms (the middle half ${quantile(late, 0.25)} to ${quantile(late, 0.75)})`);
  for (const [operator, { skills }] of Object.entries(data.kits.operators)) {
    if (!skills.some((s) => s.kind === "ultimate" && stopOf(s.skillId) > 0)) continue;
    const kinds = new Set(skills.filter((s) => s.kind !== "ultimate" && s.hits.some((h) => h.launch !== undefined)).map((s) => s.kind));
    if (kinds.size) console.log(`kit: ${name(operator)} throws with ${[...kinds].join(", ")}`);
  }
}

if (import.meta.main) main();
