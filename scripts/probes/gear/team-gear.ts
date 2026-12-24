// Does choosing a team's gear together find what one operator at a time misses (round 104)? From the game's T4 pieces,
// each operator gets a short list of real loadouts: for every set and every amount of Ultimate Gain Efficiency the one
// that loses the least by its other lines, played alone beside the team as it is. Then every combination of the short
// lists is played, by today's rule list and by lists that open one window for the ultimates (fights.ts windowLists),
// and the best of them stands against what changing one operator at a time comes to. Lean core, one thread, no lock.
//
//   node scripts/probes/gear/team-gear.ts <scenario.json> <rules.json> [--player <name>] [--zero <scenario.json>]
//        --main <op> --buffer <op> --buff <id> --others <op>,<op> [--keep 5] [--windows <name>]… [--seeds 256]
//
// Seeds: the short lists from 50001, the combinations from 51001 (few first, the best ones on more), the numbers
// reported from 60001, where no choice was made. Ends with `EFSIM-DONE team-gear pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { Attr, type Build, type GameData, type GearData, type PlayerProfile, type RuleList } from "@efsim/engine";
import { loadGameData, operatorId } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { gearProbes, paired, probePiece, type MarginalValue } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { pieceWorth } from "../../../packages/cli/src/gearrules.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";
import { Setup, efficiencyLine, mean, pct, resolvedLists, windowLists, type Fight, type Played } from "./fights.ts";

const FULL = [3, 3, 3] as const;
/** The seeds a line's worth and a loadout alone are read on. */
const WORTH_SEEDS = 12;
const WORTH_FROM = 50001;

/** The team with some operators in other gear, by operator (null: as they are), fully artificed. */
export const wearing = (team: readonly Build[], gear: readonly (readonly string[] | null)[]): readonly Build[] => team.map((b, i) => (gear[i] ? { ...b, gear: (gear[i] as readonly string[]).map((g) => ({ id: g, artifice: FULL })) } : b));

export type PricedPiece = GearData & { readonly lines_: number; readonly worth: number };

/** The game's T4 pieces for one operator of the team: each piece's efficiency in lines, and what its other lines are worth by a line more of each stat. */
export function pricedPieces(data: GameData, starts: readonly Fight[], list: RuleList, player: PlayerProfile | undefined, i: number): PricedPiece[] {
  const team = (starts[0] as Fight).team;
  const operator = (team[i] as Build).operator;
  const probes = gearProbes(data).filter((p) => !p.reference && p.attr !== Attr.UltimateSpGainScalar);
  const wide: GameData = { ...data, gear: { ...data.gear, ...Object.fromEntries(probes.map((p) => [`probe:${p.key}`, probePiece(p)])) } };
  const play = (d: GameData, t: readonly Build[]) => new Setup(d, starts, t).play(list, player, WORTH_SEEDS, WORTH_FROM).perSeed;
  const plain = play(data, team);
  const mv = new Map<string, MarginalValue>(probes.map((p) => {
    const worn = team.map((b, j) => (i === j ? { ...b, gear: [...b.gear, { id: `probe:${p.key}`, artifice: [0, 0, 0] as const }] } : b));
    return [p.key, { operator, probe: p, ...paired(plain, play(wide, worn)), seeds: WORTH_SEEDS }];
  }));
  const { value } = efficiencyLine(data);
  return Object.values(data.gear).filter((g: GearData) => g.id.includes("_t4_")).map((g: GearData) => ({
    ...g,
    lines_: g.lines.filter((l) => l.line > 0 && l.attr === Attr.UltimateSpGainScalar).reduce((a, l) => a + (l.values.at(-1) as number), 0) / value,
    worth: pieceWorth(data, operator, g, mv),
  }));
}

export interface Loadout {
  readonly gear: readonly string[];
  readonly set: string;
  /** Its Ultimate Gain Efficiency, in gear lines. */
  readonly lines: number;
  /** What its other lines are worth, by the marginal values. */
  readonly worth: number;
}

/** Those no other beats in both: at least as much efficiency and worth. */
export function undominated<T extends { readonly lines: number; readonly worth: number }>(xs: readonly T[]): T[] {
  const out: T[] = [];
  for (const x of [...xs].sort((a, b) => b.lines - a.lines || b.worth - a.worth)) if (out.every((y) => y.worth < x.worth)) out.push(x);
  return out;
}

/** Every set's loadouts of the game's T4 pieces that no other of the set beats in both efficiency and the lines' worth. */
export function loadouts(pieces: readonly PricedPiece[], sets: readonly { readonly id: string; readonly name: string; readonly piecesRequired: number }[]): Loadout[] {
  const cut = (xs: readonly PricedPiece[]) => undominated(xs.map((p) => ({ p, lines: p.lines_, worth: p.worth }))).map((x) => x.p);
  const part = (n: number, set?: string) => cut(pieces.filter((p) => p.part === n && (set === undefined || p.setId === set)));
  const out: Loadout[] = [];
  for (const set of sets) {
    if (set.piecesRequired > 3) continue;
    const found: Loadout[] = [];
    for (const free of [0, 1, 2]) {
      // `free`: the part that may be of any set; of the kit pieces only one of the two.
      for (const body of part(0, free === 0 ? undefined : set.id)) {
        for (const hand of part(1, free === 1 ? undefined : set.id)) {
          for (const a of part(2, set.id)) {
            for (const b of part(2, free === 2 ? undefined : set.id)) {
              const all = [body, hand, a, b];
              found.push({ gear: all.map((p) => p.id), set: set.name, lines: all.reduce((x, p) => x + p.lines_, 0), worth: all.reduce((x, p) => x + p.worth, 0) });
            }
          }
        }
      }
    }
    out.push(...undominated(found));
  }
  return out;
}

function main(argv: readonly string[]): number {
  const { values: v, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { player: { type: "string" }, zero: { type: "string" }, main: { type: "string" }, buffer: { type: "string" }, buff: { type: "string" }, others: { type: "string" }, keep: { type: "string", default: "5" }, windows: { type: "string", multiple: true, default: ["all four, by the gauge", "the pair, supports before"] }, seeds: { type: "string", default: "256" } },
  });
  const t0 = performance.now();
  const note = (s: string) => process.stderr.write(`${((performance.now() - t0) / 1000).toFixed(0)} s: ${s}\n`);
  const data = loadGameData();
  const file = positionals[0] as string;
  const starts: Fight[] = [readScenario(file), readScenario(v.zero ?? file.replace(".scenario.json", "-zero.scenario.json"))];
  const team = (starts[0] as Fight).team;
  const ops = team.map((b) => b.operator);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const id = (x: string | undefined) => operatorId(data, x as string);
  const player = readPlayer(v.player);
  const watched = { main: id(v.main), owner: id(v.buffer), buff: v.buff as string };
  const today = readRules(positionals[1] as string, data, team);
  const windows = resolvedLists(data, team, windowLists(today, watched.main, watched.owner, (v.others as string).split(",").map(id), { not: { infliction: { element: "cryo" } } }, name));
  const lists = new Map<string, RuleList>([["today's list", today], ...v.windows.map((w): [string, RuleList] => {
    const l = windows.get(w);
    if (!l) throw new Error(`no list "${w}": ${[...windows.keys()].join("; ")}`);
    return [w, l];
  })]);
  const setupOf = (gear: readonly (readonly string[] | null)[]): Setup => new Setup(data, starts, wearing(team, gear));
  const play = (s: Setup, l: RuleList, n: number, first: number) => s.play(l, player, n, first);

  const plain = play(new Setup(data, starts, team), today, WORTH_SEEDS, WORTH_FROM).perSeed;
  const short = ops.map((op, i) => {
    const pieces = pricedPieces(data, starts, today, player, i);
    const found = loadouts(pieces, Object.values(data.gearSets));
    const own = (team[i] as Build).gear.reduce((a, g) => a + (pieces.find((p) => p.id === g.id)?.lines_ ?? 0), 0);
    const played = found.map((l) => ({ ...l, ...paired(plain, play(setupOf(ops.map((_, j) => (j === i ? l.gear : null))), today, WORTH_SEEDS, WORTH_FROM).perSeed) })).sort((a, b) => b.gain - a.gain);
    note(`${name(op)}: ${found.length} loadouts played alone`);
    // The best two, and the best at each amount of efficiency away from its own.
    const at = (from: number, to: number) => played.find((l) => l.lines - own >= from && l.lines - own < to);
    const kept = [...new Set([...played.slice(0, 2), at(0.5, 1.5), at(1.5, 2.5), at(2.5, 9), at(-9, -0.5)].filter((x) => x !== undefined))].sort((a, b) => b.gain - a.gain).slice(0, Number(v.keep));
    process.stdout.write(`${name(op)} (${own.toFixed(1)} lines of efficiency now), alone, today's list, 12 seeds:\n${kept.map((l) => `  ${l.lines - own >= 0 ? "+" : ""}${(l.lines - own).toFixed(1)} lines  ${pct(l.gain, 2)} ± ${(l.se * 100).toFixed(2)}  ${l.set}: ${describeGear(data, l.gear)}`).join("\n")}\n`);
    return [null, ...kept.map((l) => l.gear)];
  });

  interface Case { readonly gear: readonly (readonly string[] | null)[]; readonly list: string; perSeed: readonly number[] }
  let cases: Case[] = short.reduce<(readonly string[] | null)[][]>((acc, xs) => acc.flatMap((a) => xs.map((x) => [...a, x])), [[]]).flatMap((gear) => [...lists.keys()].map((list) => ({ gear, list, perSeed: [] })));
  const total = cases.length;
  for (const [n, left] of [[4, 160], [24, 40], [96, 8]] as const) {
    note(`${cases.length} teams and lists on ${n} seeds`);
    let last: { key: string; setup: Setup } | undefined;
    for (const c of cases) {
      const key = JSON.stringify(c.gear);
      if (last?.key !== key) last = { key, setup: setupOf(c.gear) };
      c.perSeed = play(last.setup, lists.get(c.list) as RuleList, n, 51001).perSeed;
    }
    // Each list keeps its own best too, so that a window list isn't out before it has been given its gear.
    const sorted = [...cases].sort((a, b) => mean(b.perSeed) - mean(a.perSeed));
    cases = [...new Set([...sorted.slice(0, left), ...[...lists.keys()].flatMap((l) => sorted.filter((c) => c.list === l).slice(0, Math.max(1, Math.round(left / 8))))])];
  }
  const joint = [...lists.keys()].map((l) => cases.find((c) => c.list === l) as Case);

  // One operator at a time, from the team as it is, a change taken beyond twice its error, by each list.
  const ascents = [...lists].map(([k, l]) => {
    let gear: readonly (readonly string[] | null)[] = ops.map(() => null);
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      ops.forEach((_, i) => {
        const now = play(setupOf(gear), l, 48, 52001).perSeed;
        const tries = (short[i] as (readonly string[] | null)[]).filter((x) => x !== gear[i]).map((x) => ({ x, ...paired(now, play(setupOf(gear.map((g, j) => (j === i ? x : g))), l, 48, 52001).perSeed) })).sort((a, b) => b.gain - a.gain);
        const best = tries[0];
        if (best && best.gain > 2 * best.se) {
          gear = gear.map((g, j) => (j === i ? best.x : g));
          changed = true;
        }
      });
      if (!changed) break;
    }
    return { k, gear };
  });

  const n = Number(v.seeds);
  const base: Played = new Setup(data, starts, team).play(today, player, n, 60001, watched);
  const show = (title: string, gear: Case["gear"], list: string) => {
    const p = setupOf(gear).play(lists.get(list) as RuleList, player, n, 60001, watched);
    const g = paired(base.perSeed, p.perSeed);
    process.stdout.write(`${title}: ${mean(p.perSeed).toFixed(0)}, ${pct(g.gain, 2)} ± ${(g.se * 100).toFixed(2)} (${p.perStart.map((s, i) => pct(paired(base.perStart[i] as readonly number[], s).gain)).join(" / ")}); casts/min ${p.perMinute.map((c) => c.toFixed(2)).join(" ")}, a bar in ${p.fill.map((f) => f.toFixed(0)).join(" ")} s, ${(p.underBuff * 100).toFixed(0)}% of ${name(watched.main)}'s ultimate under ${v.buff}\n${gear.map((x, i) => (x ? `    ${name(ops[i] as string)}: ${describeGear(data, x)}\n` : "")).join("")}`);
  };
  process.stdout.write(`\n${total} teams and lists played; on ${n} seeds from ${60001}, both starts, against the team as it is with today's list (${mean(base.perSeed).toFixed(0)}, casts/min ${base.perMinute.map((c) => c.toFixed(2)).join(" ")}, a bar in ${base.fill.map((f) => f.toFixed(0)).join(" ")} s, ${(base.underBuff * 100).toFixed(0)}% under ${v.buff}):\n`);
  for (const k of [...lists.keys()].slice(1)) show(`the team as it is, "${k}"`, ops.map(() => null), k);
  for (const a of ascents) show(`one operator at a time, "${a.k}"`, a.gear, a.k);
  for (const c of joint) show(`the best of every combination, "${c.list}"`, c.gear, c.list);
  process.stdout.write("EFSIM-DONE team-gear pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
