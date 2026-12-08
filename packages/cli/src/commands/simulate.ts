// efsim simulate: a team rotation on the timeline.

import { allAssumptions, simulate, traceReadings, type GameData, type TimelineScenario } from "@efsim/engine";
import { parseAssume, underAssume } from "../assume.ts";
import { command } from "../command.ts";
import { num } from "../format.ts";
import { formatRuns, formatSimulation, readScenario, scenarioFile } from "../simulate.ts";
import { BATTLE_OPTIONS, withBattleOptions, withDuration } from "./shared.ts";

/**
 * `simulate --readings`: the readings the run read (engine and kit assumptions, through readingOf's tracer), each with
 * the reading it took (default or given) and the total under each of its other readings, the rest of the run's readings
 * kept. Round 50 (the round-48-views-and-records report point 2: five readings were tried by hand on an example before
 * one moved it).
 */
export function readingsView(data: GameData, scenario: TimelineScenario): string {
  const read = new Map<string, { reading: string; given: boolean }>();
  const base = traceReadings((r) => read.set(r.id, { reading: r.reading, given: r.given }), () => simulate(data, scenario)).total;
  const known = allAssumptions(data);
  const total = (id: string, reading: string) => simulate(data, underAssume(scenario, { [id]: reading })).total;
  const lines = [`Total ${num(Math.round(base), 0)} damage; the readings the run read (${read.size}), each with the total under its other readings:`];
  for (const [id, r] of [...read].sort(([a], [b]) => a.localeCompare(b))) {
    const others = Object.keys(known.find((a) => a.id === id)?.readings ?? {}).filter((x) => x !== r.reading);
    const each = others.map((x) => {
      let t: number;
      try {
        t = total(id, x);
      } catch (e) {
        // A reading under which the rotation no longer plays (a press its window or cooldown refuses).
        return `${x} stops the rotation (${(e instanceof Error ? e.message : String(e)).slice(0, 160)})`;
      }
      const d = t - base;
      return `${x} ${num(Math.round(t), 0)} (${d === 0 ? "the same" : `${d > 0 ? "+" : "−"}${num(Math.round(Math.abs(d)), 0)}`})`;
    });
    lines.push(`  ${id} = ${r.reading} (${r.given ? "given" : "default"})${each.length ? `: ${each.join("; ")}` : ": no other reading"}`);
  }
  return lines.join("\n");
}

export default command({
  name: "simulate",
  usage: `  efsim simulate <scenario.json>          Run a team rotation on the timeline (--verbose: every hit); with
                                          expected crits also the total's distribution (mean, standard
                                          deviation, 5–95%, bounds); <ref>:<path> (as git show names it): the
                                          scenario at a commit, its builds read there too (under scratch/at-files/)
                [--duration s]            Fight length instead of the scenario's (also for search)
                [--seed n]                Seed of the battle's rolls (scenario crit "rolled")
                [--battles k]             Seeded battles for the distribution when random outcomes change
                                          what follows (crit-triggered effects, dodges, chances; default 8)
                [--runs n]                n battles with rolled crits: the spread of the damage
                [--attack-every s]        The enemy attacks the controlled operator every s seconds
                [--dodge p]               Dash at every enemy attack, perfect with chance p (0–1)
                [--reach-share s]         The share (0–1) of Liino's song beats and finale that reach the enemy
                                          (a follower's projectiles: engine assumption follower-reach; default
                                          the logs' share for the controlled operator's reach: 0.84 ranged,
                                          0.51 far as Typhoeus, 0.91 melee; close play reaches about 0.91)
                [--assume <id>=<reading>] Run under another reading of a kit's or the engine's open assumption
                                          (repeatable; round 48: an engine reading's effect on an example)
                [--readings]              The readings the run read, each with its reading (default or given)
                                          and the total under each other one: which --assume moves this example
`,
  options: { ...BATTLE_OPTIONS, duration: { type: "string" }, runs: { type: "string" }, battles: { type: "string" }, verbose: { type: "boolean", default: false }, assume: { type: "string", multiple: true, default: [] }, readings: { type: "boolean", default: false } },
  run: (ctx) => {
    ctx.need(1);
    const { values } = ctx;
    const seeded = underAssume(withDuration(values, withBattleOptions(values, readScenario(scenarioFile(ctx.args[0] as string)))), parseAssume(ctx.data(), values.assume as string[]));
    if (values.readings) return readingsView(ctx.data(), seeded);
    const runs = values.runs === undefined ? undefined : Number(values.runs);
    if (runs !== undefined && !(Number.isInteger(runs) && runs >= 1)) throw new Error(`--runs must be a whole number ≥ 1`);
    const battles = values.battles === undefined ? undefined : Number(values.battles);
    if (battles !== undefined && !(Number.isInteger(battles) && battles >= 1)) throw new Error(`--battles must be a whole number ≥ 1`);
    return runs === undefined ? formatSimulation(ctx.data(), seeded, values.verbose, battles) : formatRuns(ctx.data(), seeded, runs);
  },
});
