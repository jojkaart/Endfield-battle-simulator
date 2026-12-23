// Where the logs land what an operator has thrown (their detached hits) when their own ultimate starts before it lands:
// inside the ultimate's stop, as both engines do, or after it, spread as it would have come (docs/open-problems.md "Time
// gates" item 11).
//   node scripts/probes/timing/own-throws.ts [fixture…] [--summary]
// A line per hit due inside the stop of the development logs: thrown, the stop, when it was due, when the log has it, and
// the world time it still needed against what it took after the stop's end; then a line per operator and skill kind, and
// the kits that have such throws. `due` counts no other stop between the throw and the ultimate. A minute.
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, placeHits } from "@efsim/logs";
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
  const counts = new Map<string, { inside: number; after: number; casts: Set<object> }>();
  for (const { short, fx } of devFixtures(positionals.length ? { ids: positionals } : {})) {
    const { casts, hits } = placeHits(data, fx);
    for (const ultimate of casts.filter((c) => c.kind === "ultimate" && stopOf(c.skillId) > 0)) {
      const over = ultimate.start + stopOf(ultimate.skillId);
      for (const [hit, { cast, frame, hits: slots, sameAs }] of hits) {
        const thrown = cast.operator === ultimate.operator && cast.kind !== "ultimate" && cast.start < ultimate.start && ultimate.start - cast.start < LONGEST_MS;
        if (!thrown || frame === undefined || sameAs !== undefined || !slots.length || !slots.every((x) => x.detached)) continue;
        const due = cast.start + (frame * 1000) / FPS;
        if (hit.t < ultimate.start || due < ultimate.start + EDGE_MS || due > over - EDGE_MS) continue;
        const where = hit.t < over - EDGE_MS ? "inside" : "after";
        const key = `${name(cast.operator)} ${cast.kind}`;
        const count = counts.get(key) ?? { inside: 0, after: 0, casts: new Set() };
        counts.set(key, { ...count, [where]: count[where] + 1, casts: count.casts.add(cast) });
        if (!values.summary) console.log(`${short} ${key} thrown ${seconds(cast.start)}, stop ${seconds(ultimate.start)}–${seconds(over)}, due ${seconds(due)}, logged ${seconds(hit.t)}: ${where}; needed ${Math.round(due - ultimate.start)} ms more, came ${Math.round(hit.t - over)} ms after the stop`);
      }
    }
  }
  for (const [key, { inside, after, casts }] of [...counts].sort(([, a], [, b]) => b.after - a.after)) console.log(`${key}: ${casts.size} casts, ${inside} hits inside the stop, ${after} after it`);
  for (const [operator, { skills }] of Object.entries(data.kits.operators)) {
    if (!skills.some((s) => s.kind === "ultimate" && stopOf(s.skillId) > 0)) continue;
    const kinds = new Set(skills.filter((s) => s.kind !== "ultimate" && s.hits.some((h) => h.detached)).map((s) => s.kind));
    if (kinds.size) console.log(`kit: ${name(operator)} throws with ${[...kinds].join(", ")}`);
  }
}

if (import.meta.main) main();
