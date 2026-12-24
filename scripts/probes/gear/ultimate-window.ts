// Does it pay to bring a team's ultimates ready together (round 104, the owner 2026-12-23)? Each operator is given
// extra or less Ultimate Gain Efficiency for nothing (a synthetic stat line, no gear swapped) until its bar fills in
// the wanted time, and the team is played on the lean core by its list as it is and by lists that hold the ultimates
// for one window (fights.ts windowLists), paired on common seeds from both starts. The best list of each setup is
// chosen on one set of seeds and reported on another.
//
//   node scripts/probes/gear/ultimate-window.ts <scenario.json> <rules.json> [--player <name>] [--zero <scenario.json>]
//        --main <op> --buffer <op> --buff <id> --others <op>,<op> [--want "<label>:<target>,…"]… [--list <rules.json>]…
//        [--choose 64] [--seeds 256] [--fit-rounds 6] [--all]
//
// A want names one target per operator in team order: `=` its efficiency as it is, `40` that many seconds, `x1` the
// main damage dealer's time in the plain team times that factor, `+1` that many gear lines more (`-1`: less). `--all`
// prints every list on the choosing seeds. One thread, no lock. Ends with `EFSIM-DONE ultimate-window pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { RuleList } from "@efsim/engine";
import { loadGameData, operatorId } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { paired } from "../../../packages/cli/src/diagnose.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";
import { Setup, mean, pct, resolvedLists, windowLists, withLines, type Fight, type Played } from "./fights.ts";

const CHOOSE_FROM = 30001;
const REPORT_FROM = 40001;
const FIT_SEEDS = 24;

/** One operator's target of a want (the header's words): the extra lines themselves, or the time to fit them to. */
export function targetOf(word: string, mainFill: number): { readonly lines: number } | { readonly fill: number } {
  if (word === "=") return { lines: 0 };
  if (/^[+-]/.test(word)) return { lines: Number(word) };
  if (word.startsWith("x")) return { fill: mainFill * Number(word.slice(1)) };
  return { fill: Number(word) };
}

function main(argv: readonly string[]): number {
  const { values: v, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { player: { type: "string" }, zero: { type: "string" }, main: { type: "string" }, buffer: { type: "string" }, buff: { type: "string" }, others: { type: "string" }, want: { type: "string", multiple: true, default: [] }, list: { type: "string", multiple: true, default: [] }, choose: { type: "string", default: "64" }, seeds: { type: "string", default: "256" }, "fit-rounds": { type: "string", default: "6" }, all: { type: "boolean", default: false } },
  });
  const data = loadGameData();
  const file = positionals[0] as string;
  const starts: Fight[] = [readScenario(file), readScenario(v.zero ?? file.replace(".scenario.json", "-zero.scenario.json"))];
  const team = (starts[0] as Fight).team;
  const ops = team.map((b) => b.operator);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const player = readPlayer(v.player);
  const id = (x: string | undefined) => operatorId(data, x as string);
  const main_ = id(v.main);
  const buffer = id(v.buffer);
  const watched = { main: main_, owner: buffer, buff: v.buff as string };
  const today = readRules(positionals[1] as string, data, team);
  const lists = new Map<string, RuleList>([["today's list", today], ...resolvedLists(data, team, windowLists(today, main_, buffer, (v.others as string).split(",").map(id), { not: { infliction: { element: "cryo" } } }, name)), ...v.list.map((f): [string, RuleList] => [f, readRules(f, data, team)])]);
  const setupOf = (lines: readonly number[]) => {
    const w = withLines(data, team, lines);
    return new Setup(w.data, starts, w.team);
  };
  const fills = setupOf([]).play(today, player, FIT_SEEDS, 1).fill;
  const mainFill = fills[ops.indexOf(main_)] as number;
  const efficiency = new Map<string, readonly number[]>([["the gear as it is", ops.map(() => 0)]]);
  for (const w of v.want) {
    const at = w.lastIndexOf(":");
    const targets = w.slice(at + 1).split(",").map((t) => targetOf(t.trim(), mainFill));
    if (targets.length !== ops.length) throw new Error(`--want ${w}: ${targets.length} targets for ${ops.length} operators`);
    // Each round moves an operator's lines by what the energy lacks, a line taken for a sixth of it at first, then for
    // what the last move gave.
    let lines = targets.map((t) => ("lines" in t ? t.lines : 0));
    let before: { readonly lines: readonly number[]; readonly rate: readonly number[] } | undefined;
    for (let round = 0; round < Number(v["fit-rounds"]) && targets.some((t) => "fill" in t); round++) {
      const rate = setupOf(lines).play(today, player, FIT_SEEDS, 1).fill.map((f) => 1 / f);
      const next = lines.map((l, i) => {
        const t = targets[i] as ReturnType<typeof targetOf>;
        if ("lines" in t) return l;
        const now = rate[i] as number;
        const moved = before ? l - (before.lines[i] as number) : 0;
        const slope = before && Math.abs(moved) > 0.1 ? (now - (before.rate[i] as number)) / moved : now / 6;
        return Math.max(-7, l + (1 / t.fill - now) / Math.min(now / 3, Math.max(slope, now / 10)));
      });
      before = { lines, rate };
      lines = next;
    }
    efficiency.set(w.slice(0, at), lines);
  }
  process.stdout.write(`${ops.map(name).join(", ")}; ${v.player ?? "tight"}; both starts; each setup's best list chosen on ${v.choose} seeds from ${CHOOSE_FROM}, numbers on ${v.seeds} from ${REPORT_FROM}\n`);
  let base: Played | undefined;
  for (const [label, lines] of efficiency) {
    const setup = setupOf(lines);
    const chosen = [...lists].map(([k, l]) => ({ k, l, p: setup.play(l, player, Number(v.choose), CHOOSE_FROM, v.all ? watched : undefined) }));
    const own = setup.play(today, player, Number(v.seeds), REPORT_FROM, watched);
    base ??= own;
    process.stdout.write(`${label}: lines ${lines.map((l) => `${l >= 0 ? "+" : ""}${l.toFixed(2)}`).join(" ")} (net ${lines.reduce((a, b) => a + b, 0).toFixed(1)}), a bar in ${own.fill.map((f) => f.toFixed(0)).join(" ")} s\n`);
    if (v.all) {
      for (const c of chosen) {
        const g = paired((chosen[0] as (typeof chosen)[number]).p.perSeed, c.p.perSeed);
        process.stdout.write(`    ${c.k.padEnd(28)} ${pct(g.gain, 2)} ± ${(g.se * 100).toFixed(2)}  under the buff ${(c.p.underBuff * 100).toFixed(0)}%  casts/min ${c.p.perMinute.map((p) => p.toFixed(2)).join(" ")}\n`);
      }
    }
    const best = chosen.slice(1).reduce((a, b) => (mean(b.p.perSeed) > mean(a.p.perSeed) ? b : a));
    for (const [k, p] of [["today's list", own], [best.k, setup.play(best.l, player, Number(v.seeds), REPORT_FROM, watched)]] as const) {
      const x = paired(base.perSeed, p.perSeed);
      const y = paired(own.perSeed, p.perSeed);
      process.stdout.write(`  ${k.padEnd(28)} ${mean(p.perSeed).toFixed(0)}  ${pct(x.gain, 2)} ± ${(x.se * 100).toFixed(2)} (${p.perStart.map((s, i) => pct(paired((base as Played).perStart[i] as readonly number[], s).gain)).join(" / ")})${p === own ? "" : `, ${pct(y.gain, 2)} ± ${(y.se * 100).toFixed(2)} over today's list here`}; ${name(main_)}'s ultimate ${p.mainUltimate.toFixed(0)} DPS, ${(p.underBuff * 100).toFixed(0)}% under ${name(buffer)}'s ${v.buff}; casts/min ${p.perMinute.map((c) => c.toFixed(2)).join(" ")}\n`);
    }
  }
  process.stdout.write("EFSIM-DONE ultimate-window pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
