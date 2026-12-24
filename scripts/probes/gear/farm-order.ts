// Which gear to farm first (round 104): from the team as it is, one change at a time, the most gain a piece first, each
// step with the rule list it wants. A change is one piece on one operator, or a whole loadout of another set where the
// single pieces only break the one worn. Real T4 pieces, fully artificed, so the lines given up are counted. Tried in a
// slot: the pieces no other beats in both efficiency and the worth of its other lines (of those that keep or complete a
// set, and of all); whole loadouts so too (team-gear.ts), after the first step each operator's 30 best there.
//
//   node scripts/probes/gear/farm-order.ts <scenario.json> <rules.json> [--player <name>] [--zero <scenario.json>]
//        --main <op> --buffer <op> --buff <id> --others <op>,<op> [--windows <name>]… [--steps 6] [--seeds 256]
//        [--out <dir>]
//
// `--out`: the last step's team as step-<n>.scenario.json with its -zero companion, and the window lists as rule lists.
// `--windows`: the lists beside today's (fights.ts windowLists). Each step's change and list are chosen on seeds from
// 53001 (few first, the best on more); the table is played on seeds from 70001, where nothing was chosen. Lean core, one
// thread, no lock. Ends with `EFSIM-DONE farm-order pass`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Build, RuleList } from "@efsim/engine";
import { loadGameData, operatorId } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { paired } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { ruleListText } from "../../../packages/cli/src/rules.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";
import { Setup, mean, pct, resolvedLists, windowLists, type Fight, type Played } from "./fights.ts";
import { loadouts, pricedPieces, undominated, wearing, type PricedPiece } from "./team-gear.ts";

const CHOOSE_FROM = 53001;
const REPORT_FROM = 70001;
/** Seeds a round of the choice plays, and how many changes and lists go on to the next. */
const ROUNDS = [[4, 80], [24, 16], [128, 1]] as const;

/** The pieces of `next` that `now` lacks, a piece worn twice counted twice. */
export function newPieces(now: readonly string[], next: readonly string[]): string[] {
  const left = [...now];
  return next.filter((g) => {
    const at = left.indexOf(g);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

/** The pieces worth trying in one slot beside the other three: undominated among all, and among each set the others wear two of. */
export function slotPieces(pieces: readonly PricedPiece[], part: number, others: readonly (string | null)[]): PricedPiece[] {
  const fit = pieces.filter((p) => p.part === part);
  const cut = (xs: readonly PricedPiece[]) => undominated(xs.map((p) => ({ p, lines: p.lines_, worth: p.worth }))).map((x) => x.p);
  const sets = new Set(others.filter((s, i) => s !== null && others.indexOf(s) !== i));
  return [...new Set([...cut(fit), ...[...sets].flatMap((s) => cut(fit.filter((p) => p.setId === s)))])];
}

/** A scenario file and its companion written with other gear, for the commands that read files. */
export function writeSetup(files: readonly [string, string], out: string, gear: readonly (readonly string[] | null)[]): void {
  for (const [file, suffix] of [[files[0], ""], [files[1], "-zero"]] as const) {
    const raw = JSON.parse(readFileSync(file, "utf8")) as { readonly team: readonly Build[] };
    const { description: _description, $schema: _schema, ...rest } = raw as { readonly description?: string; readonly $schema?: string; readonly team: readonly Build[] };
    writeFileSync(`${out}${suffix}.scenario.json`, `${JSON.stringify({ ...rest, team: wearing(raw.team, gear) }, null, 2)}\n`);
  }
}

/** Whole loadouts tried on an operator after the first step. */
const LOADOUTS_KEPT = 30;

function main(argv: readonly string[]): number {
  const { values: v, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { player: { type: "string" }, zero: { type: "string" }, main: { type: "string" }, buffer: { type: "string" }, buff: { type: "string" }, others: { type: "string" }, windows: { type: "string", multiple: true, default: ["the pair, supports free", "all four, by the gauge"] }, steps: { type: "string", default: "6" }, seeds: { type: "string", default: "256" }, out: { type: "string" } },
  });
  const t0 = performance.now();
  const note = (s: string) => process.stderr.write(`${((performance.now() - t0) / 1000).toFixed(0)} s: ${s}\n`);
  const data = loadGameData();
  const file = positionals[0] as string;
  const zero = v.zero ?? file.replace(".scenario.json", "-zero.scenario.json");
  const starts: Fight[] = [readScenario(file), readScenario(zero)];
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

  type Gear = readonly (readonly string[])[];
  const setupOf = (gear: Gear) => new Setup(data, starts, wearing(team, gear));
  const priced = ops.map((op, i) => {
    const pieces = pricedPieces(data, starts, today, player, i);
    note(`${name(op)}'s lines priced`);
    return { pieces, sets: loadouts(pieces, Object.values(data.gearSets)) };
  });
  const worn: Gear = team.map((b: Build) => b.gear.map((g) => g.id));
  const piece = (g: string) => data.gear[g] as { readonly part: number; readonly setId: string | null };
  const keyOf = (gear: readonly string[]) => [...gear].sort().join();
  let whole = priced.map((p) => p.sets.map((l) => l.gear));

  interface Change { readonly operator: number; readonly gear: readonly string[]; readonly pieces: readonly string[] }
  interface Step { readonly gear: Gear; readonly list: string; readonly change?: Change }
  const changesFrom = (gear: Gear): Change[] => gear.flatMap((now, operator) => {
    const all = [
      ...now.flatMap((old, slot) => slotPieces((priced[operator] as (typeof priced)[number]).pieces, piece(old).part, now.filter((_, s) => s !== slot).map((g) => piece(g).setId)).map((p) => now.map((g, s) => (s === slot ? p.id : g)))),
      ...(whole[operator] as readonly (readonly string[])[]),
    ];
    const seen = new Map<string, Change>();
    for (const next of all) {
      const pieces = newPieces(now, next);
      if (pieces.length > 0) seen.set(keyOf(next), { operator, gear: next, pieces });
    }
    return [...seen.values()];
  });

  const steps: Step[] = [{ gear: worn, list: "today's list" }];
  while (steps.length <= Number(v.steps)) {
    const last = steps.at(-1) as Step;
    const at = (gear: Gear, list: string, n: number) => setupOf(gear).play(lists.get(list) as RuleList, player, n, CHOOSE_FROM).perSeed;
    let tries = changesFrom(last.gear).flatMap((change) => [...lists.keys()].map((list) => ({ change, list, gain: 0, se: 0 })));
    for (const [n, left] of ROUNDS) {
      note(`step ${steps.length}: ${tries.length} changes and lists on ${n} seeds`);
      const now = at(last.gear, last.list, n);
      let setup: { readonly change: Change; readonly s: Setup } | undefined;
      for (const t of tries) {
        if (setup?.change !== t.change) setup = { change: t.change, s: setupOf(last.gear.map((g, i) => (i === t.change.operator ? t.change.gear : g))) };
        Object.assign(t, paired(now, setup.s.play(lists.get(t.list) as RuleList, player, n, CHOOSE_FROM).perSeed));
      }
      if (steps.length === 1 && n === ROUNDS[0][0]) {
        const byGain = [...tries].sort((a, b) => b.gain - a.gain);
        whole = whole.map((gears, i) => {
          const mine = [...new Set(byGain.filter((t) => t.change.operator === i).map((t) => keyOf(t.change.gear)))];
          return [...gears].sort((a, b) => ((mine.indexOf(keyOf(a)) + 1 || Infinity) - (mine.indexOf(keyOf(b)) + 1 || Infinity)) || 0).slice(0, LOADOUTS_KEPT);
        });
      }
      tries = tries.filter((t) => t.gain > (n === 128 ? 2 * t.se : 0)).sort((a, b) => b.gain / b.change.pieces.length - a.gain / a.change.pieces.length).slice(0, left);
    }
    const best = tries[0];
    if (!best) break;
    steps.push({ gear: last.gear.map((g, i) => (i === best.change.operator ? best.change.gear : g)), list: best.list, change: best.change });
    note(`step ${steps.length - 1}: ${name(ops[best.change.operator] as string)} ${describeGear(data, best.change.gear)}, "${best.list}", ${pct(best.gain, 2)}`);
  }

  if (v.out) {
    mkdirSync(v.out, { recursive: true });
    writeSetup([file, zero], join(v.out, `step-${steps.length - 1}`), (steps.at(-1) as Step).gear);
    for (const [k, l] of lists) writeFileSync(join(v.out, `${k.replace(/[^a-z0-9]+/gi, "-")}.rules.json`), ruleListText(data, l));
  }

  const n = Number(v.seeds);
  const play = (gear: Gear, list: string): Played => setupOf(gear).play(lists.get(list) as RuleList, player, n, REPORT_FROM, watched);
  const base = play(worn, "today's list");
  const against = (a: Played, b: Played) => {
    const g = paired(a.perSeed, b.perSeed);
    return `${pct(g.gain, 2)} ± ${(g.se * 100).toFixed(2)}`;
  };
  process.stdout.write(`${ops.map(name).join(", ")}; ${v.player ?? "tight"}; ${n} seeds from ${REPORT_FROM}, both starts\nhis gear, today's list: ${mean(base.perSeed).toFixed(0)}; casts/min ${base.perMinute.map((c) => c.toFixed(2)).join(" ")}; ${(base.underBuff * 100).toFixed(0)}% of ${name(watched.main)}'s ultimate under ${v.buff}\n`);
  for (const l of [...lists.keys()].slice(1)) process.stdout.write(`his gear, "${l}": ${against(base, play(worn, l))}\n`);
  let before = base;
  steps.slice(1).forEach((s, i) => {
    const c = s.change as Change;
    const now = play(s.gear, s.list);
    const alone = worn.map((g, j) => (j === c.operator ? c.gear : g));
    const perList = [...lists.keys()].map((l) => `${l} ${against(base, play(s.gear, l))}`).join("; ");
    process.stdout.write(`${i + 1}. ${name(ops[c.operator] as string)}: ${c.pieces.length} piece(s), ${describeGear(data, c.pieces)}\n     now wears ${describeGear(data, c.gear)}; list "${s.list}"\n     this step ${against(before, now)}, in all ${against(base, now)}; casts/min ${now.perMinute.map((x) => x.toFixed(2)).join(" ")}, ${(now.underBuff * 100).toFixed(0)}% under ${v.buff}\n     in all by list: ${perList}\n     ${name(ops[c.operator] as string)}'s gear alone on the rest as it is now: ${[...lists.keys()].map((l) => `${l} ${against(base, play(alone, l))}`).join("; ")}\n`);
    before = now;
  });
  process.stdout.write("EFSIM-DONE farm-order pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
