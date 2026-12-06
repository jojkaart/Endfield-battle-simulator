// Each floating shot 1–4 the replay made for Typhoeus (round 38, the several-targets branch): her Hunting Arrows just
// after its cast's frame (the replay's state), its landings' kit hits, and a flag where the shot was a Power Shot in the
// replay (an arrow used) with no logged burst among its landings: a kill (its logged hit capped) or not. The question:
// is a Power Shot whose burst the log never shows a plain shot in the game, with the arrows spent by shots that hit
// nothing (replayrun.ts spentNeed)? Round 38, before the rule: of 369 shots in the development logs, 9c6e 77.33 s alone
// (and 9c6e 63.30 s, its shot killing the last Wanderer); dbae's two MISSED shots (casts that hit nothing) use arrows too.
// Run: node scripts/probes/typhoeus/power-without-burst.ts [id,…] (stdout; minutes over every log).
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("Usage: node scripts/probes/typhoeus/power-without-burst.ts [id,…] (see the header)\n");
  process.exit(0);
}
const data = loadGameData();
const TY = "chr_0034_typhoea";
const only = process.argv[2];
let shots = 0;
let flagged = 0;
for (const { fx, short } of devFixtures({ withAllOperators: ["Typhoeus"], ...(only ? { ids: only.split(",") } : {}) })) {
  const { replay } = logBuffReplay(data, fx);
  for (const m of replay.made) {
    if (m.cast.operator !== TY || !/floating_attack[1-4]$/.test(m.skillId)) continue;
    shots++;
    // The state the frame before the cast (`before`) and at its frame, its arrow already used (the hit's `requires` at the cast).
    const before = replay.stateAt(m.frame - 1)?.stacks[TY]?.arrows ?? NaN;
    const after = replay.stateAt(m.frame)?.stacks[TY]?.arrows ?? NaN;
    const ids = m.cast.landings.map((l) => l.hitId);
    const kill = m.cast.landings.some((l) => {
      const h = fx.hits[Number(l.ref)];
      return h !== undefined && h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value;
    });
    const power = !m.cast.unlogged && before >= 1;
    const flag = m.cast.unlogged ? " MISSED (a cast that hits nothing)" : power && !ids.includes("burst") ? (kill ? " no burst logged (a kill)" : " <== no burst logged") : "";
    if (flag.includes("<==")) flagged++;
    process.stdout.write(`${short} ${(m.frame / 30).toFixed(2)} ${m.skillId.replace(`${TY}_`, "")} arrows ${before} → ${after} landings ${ids.join(",") || "-"}${flag}\n`);
  }
}
process.stdout.write(`shots: ${shots}, flagged (an arrow used, no burst logged, no kill): ${flagged}\n`);
