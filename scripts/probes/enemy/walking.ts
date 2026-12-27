// Usage: node scripts/probes/enemy/walking.ts --at <dir> --out <file.jsonl> [--walk "<share>:<s>,…"] [--player <profile>] [--team <regex>] [--seeds <n>] | --from <file.jsonl> [--order "melee=<share>:<s>,far=<share>:<s>"]
//
// Round 148: what it costs a team when the controlled operator has to walk after the enemy instead of attacking
// (docs/design/moving-enemy.md). The core has no such thing. <dir> is a copy with docs/tried/2026-12-26-walking.diff on
// it, made by
//   node scripts/at-commit.ts 5df76afa --patch docs/tried/2026-12-26-walking.diff
// There the controlled operator can't start a basic attack for a share of the time outside a Stagger, in walks of so many
// seconds before attacks drawn by the seed; every other button works and time goes on. --walk lists the cases as <share of
// that time>:<length of a walk, s>, by default 0.035:1,0.07:1,0.1:1,0.17:1,0.07:0.5,0.07:3. The example teams' lists:
// the casual ones with the casual player, or with --player tight the precise ones; 300 s, 128 seeds from 1001 and both
// starts. The table: each team's DPS and its paired change against no walk, in percent ± its standard error, beside the
// share of the damage the controlled operator deals with basic attacks.
//
// About 25 min of one thread for all teams, no lock. --from prints the table of a file, nothing played; --order then
// gives each team the case of its controlled operator's reach and lists every two teams whose order that turns.

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { framesOf, reachClass } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import { TEAMS, bothStarts, change, play, type Played } from "./knocked-down.ts";

/** The lists for a player with fast reactions. */
const PRECISE: typeof TEAMS = [
  ["estella-si-akekuri-arcane", "variants/estella-si-akekuri-arcane-precise"],
  ["variants/ink-melt-akekuri", "variants/ink-melt-akekuri-precise"],
  ["variants/ink-melt-liino", "variants/ink-melt-liino-precise"],
  ["variants/ink-melt-arcane", "variants/ink-melt-arcane-precise"],
  ["variants/si-gilberta-rossi-akekuri", "variants/si-gilberta-rossi-akekuri-precise"],
  ["variants/si-arcane-rossi-akekuri", "variants/si-arcane-rossi-akekuri-precise"],
  ["si-mimino-rossi-akekuri", "si-mimino-rossi-akekuri"],
  ["typhoeus-arcane-liino-kay", "typhoeus-arcane-liino-kay"],
  ["typhoeus-arcane-liino-perlica", "typhoeus-arcane-liino-perlica"],
];
const NONE = "0:1";

interface Row {
  readonly team: string;
  readonly walk: string;
  readonly played: Played;
}

function table(rows: readonly Row[]): string[] {
  const data = loadGameData();
  const cases = [...new Set(rows.map((r) => r.walk))].filter((c) => c !== NONE);
  const lines = [`${"team".padEnd(38)}${"controlled".padEnd(12)}reach  basic %     DPS${cases.map((c) => c.padStart(15)).join("")}`];
  for (const team of new Set(rows.map((r) => r.team))) {
    const of = (walk: string) => rows.find((r) => r.team === team && r.walk === walk)?.played;
    const none = of(NONE);
    if (!none) continue;
    const { controlled } = none;
    const basic = none.byKind.filter((k) => k.operator === controlled && k.kind === "basic").reduce((s, k) => s + k.share, 0);
    const dps = bothStarts(none).reduce((a, b) => a + b, 0) / none.perSeed.length;
    const cells = cases.map((c) => {
      const played = of(c);
      return (played ? change(none, played).map((x) => x.toFixed(2)).join(" ± ") : "-").padStart(15);
    });
    lines.push(`${team.padEnd(38)}${(data.operators[controlled]?.name ?? controlled).padEnd(12)}${(reachClass(data, controlled) ?? "melee").padEnd(7)}${(100 * basic).toFixed(0).padStart(7)}${dps.toFixed(0).padStart(8)}${cells.join("")}`);
  }
  return lines;
}

/** The teams by DPS with each one's own case, and the gaps that change sides, in percent of the lower one. */
function order(rows: readonly Row[], cases: Readonly<Record<string, string>>): string[] {
  const data = loadGameData();
  const dps = (p: Played) => bothStarts(p).reduce((a, b) => a + b, 0) / p.perSeed.length;
  const teams = rows.filter((r) => r.walk === NONE).map(({ team, played }) => {
    const reach = reachClass(data, played.controlled) ?? "melee";
    const own = rows.find((r) => r.team === team && r.walk === cases[reach]);
    if (!own) throw new Error(`no case for ${team} (${reach})`);
    return { team, before: dps(played), after: dps(own.played) };
  }).sort((a, b) => b.before - a.before);
  const gap = (a: number, b: number) => 100 * (Math.max(a, b) / Math.min(a, b) - 1) * Math.sign(a - b);
  const pairs = teams.flatMap((a, i) => teams.slice(i + 1).map((b) => ({ a, b, before: gap(a.before, b.before), after: gap(a.after, b.after) })));
  return [
    ...teams.map((t) => `${t.team.padEnd(38)}${t.before.toFixed(0).padStart(7)} -> ${t.after.toFixed(0).padStart(6)}  ${((100 * t.after) / t.before - 100).toFixed(1)}%`),
    `the gap of two teams moves by ${Math.max(...pairs.map((p) => Math.abs(p.after - p.before))).toFixed(1)} points at most; turned:`,
    ...pairs.filter((p) => p.after < 0).map((p) => `  ${p.a.team} over ${p.b.team}: ${p.before.toFixed(1)}% -> ${p.after.toFixed(1)}%`),
  ];
}

function main(argv: readonly string[]): number {
  const given = (o: string) => (argv.includes(o) ? argv[argv.indexOf(o) + 1] : undefined);
  const [at, out, from, player = "casual"] = [given("--at"), given("--out"), given("--from"), given("--player")];
  if (!from) {
    if (!at || !out) throw new Error("--at <the patched copy> and --out <file.jsonl>, or --from <file.jsonl>");
    writeFileSync(out, "");
    const only = new RegExp(given("--team") ?? ".");
    const cases = [NONE, ...(given("--walk") ?? "0.035:1,0.07:1,0.1:1,0.17:1,0.07:0.5,0.07:3").split(",")];
    for (const [team, rules] of (player === "tight" ? PRECISE : TEAMS).filter(([t]) => only.test(t))) {
      for (const walk of cases) {
        const [share, seconds] = walk.split(":").map(Number) as [number, number];
        const played = play(at, team, rules, { WALK: `${share},${framesOf(seconds)}` }, given("--seeds") ?? "128", player);
        appendFileSync(out, `${JSON.stringify({ team, walk, played })}\n`);
        process.stderr.write(`${team} ${walk}\n`);
      }
    }
  }
  const rows = readFileSync((from ?? out) as string, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);
  process.stdout.write(`${table(rows).join("\n")}\n`);
  const cases = given("--order");
  if (cases) process.stdout.write(`\n${order(rows, Object.fromEntries(cases.split(",").map((c) => c.split("=") as [string, string]))).join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
