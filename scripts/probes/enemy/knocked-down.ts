// Usage: node scripts/probes/enemy/knocked-down.ts --at <dir> --out <file.jsonl> [--down "<s>:<s>,…"] [--team <regex>] [--seeds <n>] | --from <file.jsonl>
//
// Round 137: what it costs a team when an enemy's attack puts the controlled operator down (docs/design/failed-dodge.md).
// The core has no such thing. <dir> is a copy with docs/tried/2026-12-26-knocked-down.diff on it, made by
//   node scripts/at-commit.ts b5028b9b --patch docs/tried/2026-12-26-knocked-down.diff
// There the first attack after every so many seconds ends the controlled operator's cast (its hits still to leave are
// lost) and its basic chain, and it can press nothing for so long; an ultimate of its own keeps it safe. --down lists
// the cases as <every>:<for how long>, by default 10:0.5,10:1,10:2,10:4,30:2 (the enemy attacks about 6 times a minute,
// so every 10 s is nearly every attack). The example teams' casual lists, the casual player, 300 s, 128 seeds from 1001
// and both starts: a table of each case's paired change in DPS against no knock-down, in percent ± its standard error,
// beside the share of the damage the controlled operator deals, in all and with basic attacks.
//
// About 25 min of one thread for all teams, no lock. --from prints the table of a file, nothing played.

import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { framesOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

/** A team's scenario and the list a casual player plays, both under examples/. */
export const TEAMS: readonly (readonly [string, string])[] = [
  ["estella-si-akekuri-arcane", "estella-si-akekuri-arcane"],
  ["ink-melt", "ink-melt"],
  ["si-mimino-rossi-akekuri", "variants/si-mimino-rossi-akekuri-casual"],
  ["typhoeus-arcane-liino-kay", "variants/typhoeus-arcane-liino-kay-casual"],
  ["typhoeus-arcane-liino-perlica", "variants/typhoeus-arcane-liino-perlica-casual"],
  ["variants/si-gilberta-rossi-akekuri", "variants/si-gilberta-rossi-akekuri"],
  ["variants/si-arcane-rossi-akekuri", "variants/si-arcane-rossi-akekuri"],
  ["variants/si-mimino-rossi-endmin", "variants/si-mimino-rossi-endmin"],
  ["variants/ink-melt-liino", "variants/ink-melt-liino"],
  ["variants/ink-melt-arcane", "variants/ink-melt-arcane"],
];

/** The part of `efsim rules --json --by-kind`'s record read here. */
export interface Played {
  readonly controlled: string;
  readonly perSeed: readonly number[];
  readonly secondStart?: readonly number[];
  readonly byKind: readonly { readonly operator: string; readonly kind: string; readonly share: number }[];
}

/** One team under one case; `down` is "<every s>:<for how long, s>", "0:0" without a knock-down. */
interface Row {
  readonly team: string;
  readonly down: string;
  readonly played: Played;
}

/** A list's fights by the patched copy's core, which reads its throwaway's sizes from the environment. */
export function play(at: string, scenario: string, rules: string, sizes: Readonly<Record<string, string>>, seeds: string, player = "casual"): Played {
  const file = (name: string) => resolve("examples", name);
  const args = [resolve(at, "packages/cli/src/main.ts"), "rules", file(`${scenario}.scenario.json`), file(`${rules}.rules.json`), "--json", "--by-kind", "--player", player, "--seeds", seeds, "--first-seed", "1001"];
  const run = spawnSync("node", args, { encoding: "utf8", env: { ...process.env, ...sizes }, maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(`${scenario} ${JSON.stringify(sizes)}: ${run.stderr.slice(0, 2000)}`);
  return JSON.parse(run.stdout.trim().split("\n").at(-1) as string) as Played;
}

/** Each seed's DPS, the mean of both starts. */
export const bothStarts = (p: Played): readonly number[] => p.perSeed.map((x, i) => (x + (p.secondStart?.[i] ?? x)) / 2);

/** A case's paired change against none, in percent of none's DPS, and its standard error. */
export function change(none: Played, down: Played): readonly [number, number] {
  const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const [before, after] = [bothStarts(none), bothStarts(down)];
  const diffs = after.map((x, i) => x - (before[i] as number));
  const m = mean(diffs);
  const se = Math.sqrt(mean(diffs.map((x) => (x - m) ** 2)) / (diffs.length - 1));
  return [(100 * m) / mean(before), (100 * se) / mean(before)];
}

function table(rows: readonly Row[]): string[] {
  const data = loadGameData();
  const cases = [...new Set(rows.map((r) => r.down))].filter((c) => c !== "0:0");
  const lines = [`${"team".padEnd(38)}${"controlled".padEnd(12)}own %  basic %${cases.map((c) => c.padStart(16)).join("")}`];
  for (const team of new Set(rows.map((r) => r.team))) {
    const of = (down: string) => rows.find((r) => r.team === team && r.down === down)?.played;
    const none = of("0:0");
    if (!none) continue;
    const own = none.byKind.filter((k) => k.operator === none.controlled);
    const share = (ks: typeof own) => (100 * ks.reduce((s, k) => s + k.share, 0)).toFixed(0).padStart(5);
    const cells = cases.map((c) => {
      const played = of(c);
      return (played ? change(none, played).map((x) => x.toFixed(2)).join(" ± ") : "-").padStart(16);
    });
    lines.push(`${team.padEnd(38)}${(data.operators[none.controlled]?.name ?? none.controlled).padEnd(12)}${share(own)}  ${share(own.filter((k) => k.kind === "basic")).padStart(7)}${cells.join("")}`);
  }
  return lines;
}

function main(argv: readonly string[]): number {
  const given = (o: string) => (argv.includes(o) ? argv[argv.indexOf(o) + 1] : undefined);
  const [at, out, from] = [given("--at"), given("--out"), given("--from")];
  const read = (file: string) => readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);
  if (!from) {
    if (!at || !out) throw new Error("--at <the patched copy> and --out <file.jsonl>, or --from <file.jsonl>");
    writeFileSync(out, "");
    const only = new RegExp(given("--team") ?? ".");
    const cases = ["0:0", ...(given("--down") ?? "10:0.5,10:1,10:2,10:4,30:2").split(",")];
    for (const [team, rules] of TEAMS.filter(([t]) => only.test(t))) {
      for (const down of cases) {
        appendFileSync(out, `${JSON.stringify({ team, down, played: play(at, team, rules, { KNOCK: down.split(":").map((s) => framesOf(Number(s))).join(",") }, given("--seeds") ?? "128") })}\n`);
        process.stderr.write(`${team} ${down}\n`);
      }
    }
  }
  process.stdout.write(`${table(read((from ?? out) as string)).join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
