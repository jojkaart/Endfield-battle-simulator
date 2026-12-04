// Probe (scripts/probes/README.md): round 43 (resources): every ultimate the replay made in the named development
// logs (BuffReplay.ultimates), its operator's bar at the press against the cost, what a full bar lost since its previous
// ultimate, the gain by source, and the operator's own casts between the two by kind (how many combos and battle skills
// fed it): the detail behind a `zmdlogs resources` row.
//
//   node scripts/probes/resources/ultimates.ts <short id...> [--operator <name>] [--short] [--assume id=reading]...
//
// --short: only the ultimates whose bar was short of the cost; --operator: only that operator's (a name).
import { loadGameData, operatorId } from "@efsim/data";
import { secondsOf } from "@efsim/engine";
import { devFixtures, fixtureData, logBuffReplay, energyLack } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const args = process.argv.slice(2);
const assume: Record<string, string> = {};
let only: string | undefined;
const ids: string[] = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i] as string;
  if (a === "--assume") {
    const [k, v] = (args[++i] ?? "").split("=");
    if (k && v) assume[k] = v;
  } else if (a === "--operator") only = operatorId(data, args[++i] ?? "");
  else if (!a.startsWith("--")) ids.push(a);
}
const shortOnly = args.includes("--short");
if (!ids.length) throw new Error("name development logs (ids such as 3f78)");
for (const { short, fx } of devFixtures({ ids })) {
  const d = fixtureData(data, fx);
  const r = logBuffReplay(d, fx, Object.keys(assume).length ? { assume } : {}).replay;
  const ults = (r.ultimates ?? []).filter((u) => !only || u.operator === only);
  process.stdout.write(`${short} (${fx.stage ?? "no stage"}):\n`);
  for (const u of ults) {
    if (shortOnly && energyLack(u) <= 0.5) continue;
    const prev = (r.ultimates ?? []).filter((x) => x.operator === u.operator && x.frame < u.frame).at(-1);
    const from = prev?.frame ?? 0;
    const own = r.made.filter((m) => m.cast.operator === u.operator && m.frame > from && m.frame < u.frame && !m.cast.unlogged);
    const kinds = new Map<string, number>();
    for (const m of own) kinds.set(d.operators[u.operator]?.skillGroups[m.skillId] ?? "?", (kinds.get(d.operators[u.operator]?.skillGroups[m.skillId] ?? "?") ?? 0) + 1);
    const name = d.operators[u.operator]?.name ?? u.operator;
    process.stdout.write(`  ${secondsOf(u.frame).toFixed(2).padStart(7)} s ${name} ${u.skillId.replace(/^chr_\d+_/, "")}${u.first ? " (first)" : ""}: bar ${u.energy.toFixed(1)} of ${u.cost}, lost to a full bar ${u.overflow.toFixed(1)}; since ${prev ? `${secondsOf(prev.frame).toFixed(2)} s` : "the start"} gained ${u.gained.toFixed(1)} (${Object.entries(u.sources).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", ") || "nothing"}); own casts between: ${[...kinds].map(([k, n]) => `${k} ${n}`).join(", ") || "none"}\n`);
  }
}
