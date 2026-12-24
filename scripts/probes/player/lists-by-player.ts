// What a change of the player is worth to fixed rule lists (round 117): each list's DPS under a first player, and under
// each other player its paired change in %, the mean of both starts (full energy and zero), at the same seeds; then the
// order of the teams under each player, each by its first list here. A profile file with one class at once
// (`"delays": {"gauge": {"median": 0.001, "sigma": 0, "miss": 0}}`) gives the most that class's numbers can move: the
// check before measuring a class more finely.
// Usage: node scripts/probes/player/lists-by-player.ts --player casual,<profile.json>… [--seeds 48]
//          [--list <scenario>:<rules>]…  (the example teams and the owner's by default: a player takes about 15 s)

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { POLICY_REACTION_SECONDS, resolveRuleList, startsObjective } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { RULES_SECONDS, readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

/** Seeds no search or its check has played (theirs start at 1001, 2001 and 3001). */
const FIRST_SEED = 4001;

const si = (fourth: string, list: string) => `examples/variants/si-${fourth}-rossi-akekuri.scenario.json:examples/variants/si-${list}.rules.json`;
const LISTS = [
  "examples/si-mimino-rossi-akekuri.scenario.json:examples/variants/si-mimino-rossi-akekuri-casual.rules.json",
  "examples/si-mimino-rossi-akekuri.scenario.json:examples/si-mimino-rossi-akekuri.rules.json",
  "examples/variants/si-mimino-rossi-akekuri-new-gear.scenario.json:examples/variants/si-mimino-rossi-akekuri-new-gear-casual.rules.json",
  ...["gilberta", "perlica", "pogranichnik", "arcane"].flatMap((x) => [si(x, `${x}-rossi-akekuri`), si(x, `${x}-rossi-akekuri-precise`)]),
  ...["new-gear", "embers"].map((x) => `examples/variants/si-gilberta-rossi-akekuri-${x}.scenario.json:examples/variants/si-gilberta-rossi-akekuri-${x}.rules.json`),
  "examples/typhoeus-arcane-liino-kay.scenario.json:examples/variants/typhoeus-arcane-liino-kay-casual.rules.json",
  "examples/typhoeus-arcane-liino-kay.scenario.json:examples/typhoeus-arcane-liino-kay.rules.json",
  ...["typhoeus-arcane-liino-perlica", "estella-si-akekuri-arcane", "ink-melt"].map((x) => `examples/${x}.scenario.json:examples/${x}.rules.json`),
];

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function change(from: readonly number[], to: readonly number[]): string {
  const apart = to.map((x, i) => x - (from[i] as number));
  const se = Math.sqrt(apart.reduce((s, x) => s + (x - mean(apart)) ** 2, 0) / (apart.length - 1) / apart.length);
  const percent = (x: number) => ((100 * x) / mean(from)).toFixed(1);
  return `${mean(apart) >= 0 ? "+" : ""}${percent(mean(apart))} ± ${percent(se)}`;
}

function main(argv: readonly string[]): void {
  const all = (name: string) => argv.flatMap((a, i) => (a === name ? [argv[i + 1] as string] : []));
  const seeds = Number(all("--seeds")[0] ?? 48);
  const players = all("--player").flatMap((x) => x.split(",")).map(readPlayer);
  if (!players.length) throw new Error("name the players: --player casual,<profile.json>");
  const data = loadGameData();
  const runs = players.map((player) => new SearchRuns(data, { seconds: RULES_SECONDS, reaction: POLICY_REACTION_SECONDS, player }));
  const names = players.map((p, i) => p?.name ?? `tight${i || ""}`);
  console.log(["list".padEnd(46), ...names.map((n) => n.padStart(16))].join(" "));
  const teams = new Map<string, number[]>();
  for (const spec of all("--list").length ? all("--list") : LISTS) {
    const [scenario, rules] = spec.split(":") as [string, string];
    const starts = [scenario, scenario.replace(".scenario.json", "-zero.scenario.json")].filter((f, i) => i === 0 || existsSync(f)).map((f) => readScenario(resolve(f)));
    const list = resolveRuleList(data, (starts[0] as (typeof starts)[number]).team.map((b) => b.operator), readRuleList(resolve(rules)));
    const by = runs.map((r) => startsObjective(starts.map((s) => r.dps(s, list, seeds, FIRST_SEED))));
    const first = by[0] as readonly number[];
    console.log([rules.split("/").at(-1)?.replace(".rules.json", "").padEnd(46), ...by.map((x, i) => (i ? change(first, x) : mean(x).toFixed(0)).padStart(16))].join(" "));
    if (!teams.has(scenario)) teams.set(scenario, by.map(mean));
  }
  console.log("\nThe teams in order, thousands a second:");
  for (const [i, name] of names.entries()) {
    const order = [...teams].sort(([, a], [, b]) => (b[i] as number) - (a[i] as number));
    console.log(`  ${name}: ${order.map(([file, dps]) => `${file.split("/").at(-1)?.replace(".scenario.json", "")} ${((dps[i] as number) / 1000).toFixed(1)}`).join(", ")}`);
  }
  console.log("EFSIM-DONE lists-by-player pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
