// Round 124: how often the logs interrupt a boss's weakness, and at which of its values: packages/logs stage.ts
// loggedInterrupts (what the logged Stagger bar loses beyond the replay's landings, as whole weaknesses of
// EnemyData.weaknessPoise) over the development fights against one enemy id each. A replay per fight, no lock for one boss.
//
// Usage: node scripts/probes/stagger/interrupts.ts <enemy id>      (eny_0051_rodin, eny_0120_klbear_tower015, …)
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, landedStaggerByMoment, logBuffReplay, loggedInterrupts, secondsText } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export function interruptsOf(enemy: string): { readonly lines: readonly string[]; readonly count: number; readonly ms: number } {
  const all = loadGameData();
  const lines: string[] = [];
  let count = 0;
  let ms = 0;
  for (const { short, fx } of devFixtures()) {
    if (fx.enemy.id !== enemy || fx.severalTargets) continue;
    const data = fixtureData(all, fx);
    const found = loggedInterrupts(data, fx, landedStaggerByMoment(data, logBuffReplay(all, fx).replay.hits));
    const times = fx.hits.map((h) => h.t);
    const length = Math.max(...times) - Math.min(...times);
    count += found.reduce((n, i) => n + i.count, 0);
    ms += length;
    lines.push(`${short} ${(length / 1000).toFixed(0)} s: ${found.map((i) => `${secondsText(i.t)} s (${i.count} × ${i.poise})`).join(", ") || "none"}`);
  }
  return { lines, count, ms };
}

function main(): void {
  const [enemy] = process.argv.slice(2);
  if (!enemy) throw new Error("which enemy? (--help)");
  const { lines, count, ms } = interruptsOf(enemy);
  if (!lines.length) throw new Error(`no development fight against ${enemy} alone`);
  console.log([...lines, `${count} in ${(ms / 1000).toFixed(0)} s${count ? `: one per ${(ms / 1000 / count).toFixed(0)} s` : ""}`].join("\n"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
