// In what order to put on the pieces of a new gear set-up (round 104): every half-finished state between two scenarios
// of one team is played by the best of some rule lists, and the order whose states come to the most on the way is
// printed, piece by piece: which piece pays by itself, and which only once its set is whole.
//
//   node scripts/probes/gear/piece-order.ts <from.scenario.json> <to.scenario.json> <rules.json> <rules.json>…
//        [--player <name>] [--choose 32] [--seeds 256]
//
// Both scenarios need their -zero companions. The order and each state's list are chosen on seeds from 54001, the table
// is played on seeds from 80001. Lean core, one thread, no lock. Ends with `EFSIM-DONE piece-order pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { paired } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";
import { Setup, mean, pct, type Fight } from "./fights.ts";
import { newPieces } from "./farm-order.ts";
import { wearing } from "./team-gear.ts";

const CHOOSE_FROM = 54001;
const REPORT_FROM = 80001;

/** A piece put on, and the one it takes off. */
export interface Swap {
  readonly operator: number;
  readonly off: string;
  readonly on: string;
}

/** The swaps from one gear to another, each new piece against an old one of its part. */
export function swapsBetween(from: readonly (readonly string[])[], to: readonly (readonly string[])[], part: (piece: string) => number): Swap[] {
  return from.flatMap((now, operator) => {
    const next = to[operator] as readonly string[];
    const off = newPieces(next, now);
    return newPieces(now, next).map((on) => {
      const [old] = off.splice(off.findIndex((x) => part(x) === part(on)), 1) as [string];
      return { operator, off: old, on };
    });
  });
}

/** The order of `n` changes whose states (as bit sets) are worth the most in sum on the way. */
export function bestOrder(n: number, worth: (state: number) => number): number[] {
  const best: { readonly sum: number; readonly order: readonly number[] }[] = [{ sum: 0, order: [] }];
  for (let state = 1; state < 1 << n; state++) {
    const ways = Array.from({ length: n }, (_, i) => i).filter((i) => state & (1 << i)).map((i) => ({ i, before: best[state & ~(1 << i)] as (typeof best)[number] }));
    const way = ways.reduce((a, b) => (b.before.sum > a.before.sum ? b : a));
    best[state] = { sum: way.before.sum + worth(state), order: [...way.before.order, way.i] };
  }
  return [...(best[(1 << n) - 1] as (typeof best)[number]).order];
}

function main(argv: readonly string[]): number {
  const { values: v, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { player: { type: "string" }, choose: { type: "string", default: "32" }, seeds: { type: "string", default: "256" } } });
  const data = loadGameData();
  const [from, to, ...files] = positionals as [string, string, ...string[]];
  const zero = (f: string) => f.replace(".scenario.json", "-zero.scenario.json");
  const starts: Fight[] = [readScenario(from), readScenario(zero(from))];
  const team = (starts[0] as Fight).team;
  const player = readPlayer(v.player);
  const lists = files.map((f) => ({ f, list: readRules(f, data, team) }));
  const worn = team.map((b) => b.gear.map((g) => g.id));
  const swaps = swapsBetween(worn, readScenario(to).team.map((b) => b.gear.map((g) => g.id)), (p) => (data.gear[p] as { readonly part: number }).part);
  if (swaps.length > 9) throw new Error(`${swaps.length} pieces differ: at most 9`);
  const gearAt = (state: number) => swaps.reduce<string[][]>((gear, s, i) => {
    if (!(state & (1 << i))) return gear;
    const mine = gear[s.operator] as string[];
    mine.splice(mine.indexOf(s.off), 1, s.on);
    return gear;
  }, worn.map((g) => [...g]));
  const setupOf = (state: number) => new Setup(data, starts, wearing(team, gearAt(state)));
  const states = Array.from({ length: 1 << swaps.length }, (_, state) => {
    const setup = setupOf(state);
    return lists.map((l) => ({ ...l, dps: mean(setup.play(l.list, player, Number(v.choose), CHOOSE_FROM).perSeed) })).reduce((a, b) => (b.dps > a.dps ? b : a));
  });
  const order = bestOrder(swaps.length, (state) => (states[state] as (typeof states)[number]).dps);
  const n = Number(v.seeds);
  const base = setupOf(0).play((lists[0] as (typeof lists)[number]).list, player, n, REPORT_FROM).perSeed;
  process.stdout.write(`${v.player ?? "tight"}; ${n} seeds from ${REPORT_FROM}, both starts; against ${from} with ${files[0]} (${mean(base).toFixed(0)})\n`);
  let state = 0;
  for (const i of order) {
    state |= 1 << i;
    const s = swaps[i] as Swap;
    const chosen = states[state] as (typeof states)[number];
    const setup = setupOf(state);
    const g = lists.map((l) => ({ f: l.f, ...paired(base, setup.play(l.list, player, n, REPORT_FROM).perSeed) }));
    process.stdout.write(`${data.operators[(team[s.operator] as (typeof team)[number]).operator]?.name}: ${describeGear(data, [s.on])} for ${describeGear(data, [s.off])}; in all, by list: ${g.map((x) => `${x.f === chosen.f ? "* " : ""}${x.f.split("/").at(-1)} ${pct(x.gain, 2)} ± ${(x.se * 100).toFixed(2)}`).join("; ")}\n`);
  }
  process.stdout.write("EFSIM-DONE piece-order pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
