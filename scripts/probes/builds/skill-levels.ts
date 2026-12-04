// Round 28 (the 1.7 builds branch, 2026-12-01): an operator's skill levels fitted group by group from the log check,
// for a roster entry that gives none (the virtual Endministrator chr_9000_endmin: the importer assumes 12 for each;
// fit-build doesn't vary skill levels). Per group and level (the other groups as the fixture reads them), the check's
// verdict counts for that operator: the level whose hits come out plain is the build's. 1b17: basic 9 (144 of 145
// plain), battle, combo and ultimate 12; c703: 12 in every group.
//
//   node scripts/probes/builds/skill-levels.ts <fixture id> <operator id part> [groups=basic,battle,combo,ultimate] [levels=6,…,12]
//
// Development logs only (devFixtures). Prints one line per group and level; writes nothing.
import { loadGameData } from "@efsim/data";
import { checkLog, devFixtures, engineHits, logBuffReplay, verdictCounts } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const id = process.argv[2] ?? "1b17";
const part = process.argv[3] ?? "endmin";
const groups = (process.argv[4] ?? "basic,battle,combo,ultimate").split(",") as ("basic" | "battle" | "combo" | "ultimate")[];
const levels = (process.argv[5] ?? "6,7,8,9,10,11,12").split(",").map(Number);
const found = devFixtures({ ids: [id] })[0];
if (!found) throw new Error(`no development log ${id}`);
const { fx } = found;
const op = fx.team.find((b) => b.operator.includes(part))?.operator;
if (!op) throw new Error(`${id}: no operator matching ${part}`);
for (const g of groups) {
  for (const l of levels) {
    const team = fx.team.map((b) => (b.operator === op ? { ...b, skillLevels: { ...b.skillLevels, [g]: l } } : b));
    const f2 = { ...fx, team };
    const r = logBuffReplay(data, f2);
    const counts = verdictCounts(f2, checkLog(data, f2, { replay: r, engineHits: engineHits(data, f2, r) }))[op];
    process.stdout.write(`${id} ${op} ${g} ${l}${l === fx.team.find((b) => b.operator === op)?.skillLevels[g] ? " (as read)" : ""}: ${JSON.stringify(counts)}\n`);
  }
}
