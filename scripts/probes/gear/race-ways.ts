// What the constants of the gear step's screen and race (gearrace.ts) are worth, without playing (round 108,
// docs/design/gear.md "A gear search that plays less"): each operator's screen and race made again on fights kept by
// frozen-presses.ts `collect`, every try on seeds drawn anew from the 64 there are (one can come twice). Told: how far
// the gear worn at the end falls short of the best there is, by all of the seeds, and what a team's four races cost in
// fights and compiled teams (at 9.2 ms and 31.3 ms).
//
//   node scripts/probes/gear/race-ways.ts <collected.json>… [--tries 400]
//
// One team state (no second pass), the logs' loadouts left out. Seconds, one thread. Ends with `EFSIM-DONE race-ways pass`.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { MARGINAL_NOISY, paired } from "../../../packages/cli/src/diagnose.ts";
import { race, screen } from "../../../packages/cli/src/gearrace.ts";
import { printHelp } from "../../usage.ts";
import { mean } from "./fights.ts";
import type { Case, Collected } from "./frozen-presses.ts";

const FIGHT = 0.0092;
const COMPILE = 0.0313;

interface Way {
  readonly text: string;
  /** Every loadout's seeds in the screen, from the first start or from each; without them only the set builds are screened, on 6 seeds and 16, and the best two go on with the four swaps of the best lines (the gear step's own way). */
  readonly seeds?: number;
  readonly bothStarts?: true;
  readonly keep?: number;
  /** Those a better one is known to beat stay among the kept. */
  readonly twins?: true;
  /** Fights to choose by in the race, the first and the most. */
  readonly fights: number;
  readonly most: number;
  /** The first start alone has those fights; else each has half. */
  readonly oneStart?: true;
}

const EVERY = { seeds: 4, keep: 8, fights: 16, most: 128 } as const;
const WAYS: readonly Way[] = [
  { text: "the gear step's (round 104)", fights: 6, most: 128, oneStart: true },
  { text: "its race on both starts, half the fights each", fights: 6, most: 128 },
  { text: "its race on both starts, from 12 up to 256", fights: 12, most: 256 },
  { ...EVERY, text: "every loadout on 4 seeds, the best 8" },
  { ...EVERY, text: "on 2 seeds", seeds: 2 },
  { ...EVERY, text: "on 6 seeds", seeds: 6 },
  { ...EVERY, text: "on 2 seeds of each start", seeds: 2, bothStarts: true },
  { ...EVERY, text: "the best 5", keep: 5 },
  { ...EVERY, text: "the best 8, twins left in", twins: true },
  { ...EVERY, text: "race from 6 fights", fights: 6 },
  { ...EVERY, text: "race up to 64", most: 64 },
  { ...EVERY, text: "race from 12 up to 256", fights: 12, most: 256 },
];

/** The `keep` best by their DPS on the same seeds, best first, without those that a better one kept is known to beat (`twins`: with them). */
export function finalists(dps: readonly (readonly number[])[], keep: number, twins = false): number[] {
  const on = (j: number) => dps[j] as readonly number[];
  const best: number[] = [];
  for (const j of dps.map((_, i) => i).sort((a, b) => mean(on(b)) - mean(on(a)))) {
    if (best.length < keep && (twins || !best.some((k) => paired(on(k), on(j)).se <= MARGINAL_NOISY))) best.push(j);
  }
  return best;
}

/** A row of numbers in [0, 1) that a seed fixes. */
export function drawsFrom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const over = (x: Case) => mean(x.played.flat());

/** One try of one operator's screen and race: what is worn at the end, and what was played for it. */
function tryOne(way: Way, worn: Case, own: readonly Case[], draw: () => number): { readonly end: Case; readonly fights: number; readonly compiles: number } {
  const kept = worn.played[0]?.length as number;
  const [chosen, fresh] = [0, 1].map(() => Array.from({ length: 512 }, () => Math.floor(draw() * kept))) as [number[], number[]];
  const played = new Map<string, number>();
  const dps = (x: Case, start: number, seeds: readonly number[], from: number, n: number, of: string) => {
    const key = `${own.indexOf(x)}#${start}#${of}`;
    played.set(key, Math.max(played.get(key) ?? 0, from + n));
    return Array.from({ length: n }, (_, i) => x.played[start]?.[seeds[from + i] as number] as number);
  };
  const first = (x: Case, n: number) => dps(x, 0, chosen, 0, n, "chosen");
  /** `n` fights, every other one from the second start. */
  const shared = (x: Case, n: number) => {
    const [a, b] = [0, 1].map((start) => dps(x, start, chosen, 0, n / 2, "chosen")) as [number[], number[]];
    return a.flatMap((v, i) => [v, b[i] as number]);
  };
  let field: Case[];
  if (way.seeds === undefined) {
    const sets = own.filter((x) => x.kind === "set");
    const swaps = own.filter((x) => x.kind === "swap").sort((a, b) => b.linear - a.linear).slice(0, 4);
    field = [...swaps, ...screen(sets.length, 2, 6, 16, (j, n) => first(sets[j] as Case, n)).best.map((j) => sets[j] as Case)];
  } else {
    const n = way.seeds;
    field = finalists(own.map((x) => (way.bothStarts ? shared(x, 2 * n) : first(x, n))), way.keep ?? own.length, way.twins).map((j) => own[j] as Case);
  }
  const raced = [worn, ...field];
  const { taken } = race(raced.length, { seeds: way.fights, maxSeeds: way.most, starts: 2 }, (j, n, from, start) => {
    const x = raced[j] as Case;
    if (from !== 1) return dps(x, start, fresh, 0, n, "fresh");
    return way.oneStart ? first(x, n) : shared(x, n);
  });
  return { end: taken ? (raced[taken.loadout] as Case) : worn, fights: [...played.values()].reduce((a, n) => a + n, 0), compiles: new Set([...played.keys()].map((k) => k.split("#").slice(0, 2).join())).size };
}

function report(teams: readonly Collected[], tries: number): string[] {
  return WAYS.map((way) => {
    const short: number[] = [];
    const spent = { fights: 0, compiles: 0 };
    for (const c of teams) {
      const worn = { played: c.base.played } as Case;
      const ofTeam = c.operators.map((op, i) => {
        const own = c.cases.filter((x) => x.kind !== "lines" && x.operator === op);
        if (own.length === 0) return 0;
        const best = Math.max(over(worn), ...own.map(over));
        return mean(Array.from({ length: tries }, (_, k) => {
          const { end, fights, compiles } = tryOne(way, worn, own, drawsFrom(k * 1000 + i * 17 + 5));
          spent.fights += fights / tries;
          spent.compiles += compiles / tries;
          return (best - over(end)) / over(worn);
        }));
      });
      short.push(100 * ofTeam.reduce((a, b) => a + b, 0));
    }
    const [fights, compiles] = [spent.fights / teams.length, spent.compiles / teams.length];
    return `${way.text.padEnd(46)} short of the best ${mean(short).toFixed(2)} points a team (${short.map((x) => x.toFixed(2)).join(" ")}); ${fights.toFixed(0)} fights, ${compiles.toFixed(0)} compiles, ${(fights * FIGHT + compiles * COMPILE).toFixed(1)} s`;
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { tries: { type: "string", default: "400" } } });
  const teams = positionals.map((f) => JSON.parse(readFileSync(f, "utf8")) as Collected);
  process.stdout.write(`${report(teams, Number(values.tries)).join("\n")}\nEFSIM-DONE race-ways pass\n`);
}
