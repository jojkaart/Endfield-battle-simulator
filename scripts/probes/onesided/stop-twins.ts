// Round 37 (2026-12-03, the one-sided agent): the development logs' "twin like" one-sided pairs whose logged hit sits
// in or beside a replay time stop: where the replay's twin and the logged hit fall against that stop (the latest one
// starting before the logged hit, within 30 ms of it). Inside combo slow-downs the logged hit comes 0.1–0.9 s after
// the stop's start, mostly near its end, while the replay's twin lands 0–1.3 s before it: trigger and entity hits
// (Arcane's lasers and explosions, Liino's volleys and beats, Typhoeus's arrow rain, Rossi's bleed, Tangtang's water,
// Pogranichnik's harasses), the open problem "The enemy's clock". Usage: node scripts/probes/onesided/stop-twins.ts
// <rows.jsonl> [ids…], the rows from `npm run -s efsim -- zmdlogs totals --all --json --skip several 2>/dev/null >
// scratch/onesided.jsonl` (a few minutes). Columns: twin − stop start (s), logged − stop start (s), the stop's length,
// its kind, the fight, the logged ms, operator, event key, the stop's skill; a summary line at the end.
import { readFileSync } from "node:fs";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, replayTimeStops } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const [file, ...ids] = process.argv.slice(2);
if (!file || file === "--help") {
  process.stdout.write(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n") + "\n");
  process.exit(file ? 0 : 1);
}
interface Row { fight: string; group: string; side: string; context: string; t: number; operator: string; key: string; twin?: { t: number } }
const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Row).filter((r) => r.group === "development" && r.side === "log" && r.context.startsWith("twin") && r.twin && (!ids.length || ids.includes(r.fight)));
const base = loadGameData();
let [inside, later, earlier] = [0, 0, 0];
for (const d of devFixtures({ ids: [...new Set(rows.map((r) => r.fight))] })) {
  const data = fixtureData(base, d.fx);
  const stops = replayTimeStops(data, d.fx).map((s) => ({ start: (s.start * 1000) / 30, end: ((s.start + s.scales.length) * 1000) / 30, s }));
  for (const r of rows.filter((x) => x.fight === d.short)) {
    const st = stops.filter((s) => s.start <= r.t + 30 && s.end >= r.t - 30).sort((a, b) => b.start - a.start)[0];
    if (!st || !r.twin) continue;
    inside++;
    if (r.t - r.twin.t > 300) later++;
    if (r.twin.t - r.t > 300) earlier++;
    const kind = st.s.kind ?? "?";
    const sec = (ms: number) => (ms / 1000).toFixed(2).padStart(6);
    process.stdout.write(`${sec(r.twin.t - st.start)} ${sec(r.t - st.start)} len ${((st.end - st.start) / 1000).toFixed(2)} ${kind.padEnd(8)} ${d.short} ${(r.t / 1000).toFixed(2)} ${r.operator.slice(9)} ${r.key} ${st.s.skillId.slice(9)}\n`);
  }
}
process.stdout.write(`${inside} logged twin-like hit(s) in or beside a stop: ${later} logged more than 0.3 s after their replay twin, ${earlier} more than 0.3 s before\n`);
