// Hard 18's enraged shield (round 38, the stages agent): per stageFactors window of a Skydrummer fight
// (eny_0082_hsbear*) holding one, the replay's Arts Reactions and Physical Statuses on the enemy inside it, numbered, with the
// window's end. BuffData: buff_eny_0082_hsbear_skill06_hdg018 starts with counts = 5 + the stack count of
// buff_eny_0082_hsbear_hdg018_phase (0 the first time) and creates buff_eny_0082_hsbear_skill06_hdg018_shield (×0.2 on
// damage taken, attributes 4–7 and 48, formulaItem 8) and that many layers of _count; the shield's abilityEvent 205
// with CheckBuffIdInContextAdvanced tags 1474064594 (an Arts Reaction's buff: the reaction statuses' parent tag) or
// −6380412 (a Physical Status's: buff_equipsuit_physuit_01 reads it so) finishes one layer, and the last layer's
// finish ends skill06_hdg018, its shield child with it. Since round 39 the windows come from the enrage skill (SkillData
// eny_0082_hsbear_skill06_hdg018: EnemyData.enrage, engine stage.ts enrageWindows) around the fixture entry's cast;
// its AI times the cast, so the cast and the end stay the log's (tests/stage-factors.test.ts checks the end against
// the replay's count, engine stage.ts enrageEnd).
//
//   node scripts/probes/stages/hard18-shield.ts [fixture…]
//
// Read with `efsim gamedata enemy <fixture>` and docs/open-problems.md "Stages that err one way" (Hard 18). Development logs
// only (devFixtures).

import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, stageFactorAt, type StageFactor } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/stages/hard18-shield.ts [fixture…]: each Skydrummer log's stage factor windows with the replay's Arts Reactions and Physical Statuses inside them, numbered\n");
  process.exit(0);
}
const data = loadGameData();
const ids = process.argv.slice(2);
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (!fx.enemy?.id.startsWith("eny_0082_hsbear")) continue;
  const replay = logBuffReplay(data, fx).replay;
  const end = Math.max(0, ...replay.hits.map((h) => h.frame));
  const events = replay.stateAt(end)?.reactions ?? [];
  const removers = events.filter((e) => e.kind === "reaction" || (e.kind === "physical" && ["lift", "knockdown", "crush", "breach"].includes(e.status)));
  const name = (op: string) => data.operators[op]?.name ?? op;
  process.stdout.write(`${short} (${fx.stage ?? "?"}, ${fx.enemy.id}): ${removers.length} Arts Reaction(s) and Physical Status(es) in the replay\n`);
  const windows = new Map<StageFactor, typeof removers>();
  for (const e of removers) {
    const w = stageFactorAt(fx, secondsOf(e.frame) * 1000);
    if (w) windows.set(w, [...(windows.get(w) ?? []), e]);
  }
  for (const [w, inside] of windows) {
    process.stdout.write(`  ×${w.factor} ${(w.from / 1000).toFixed(2)}–${(w.to / 1000).toFixed(2)} s: ${inside.length} inside\n`);
    inside.forEach((e, i) => {
      const what = e.kind === "reaction" ? `${e.status} L${e.level}${e.consumed === null ? " (forced)" : ""}` : `${e.kind === "physical" ? e.status : e.kind}`;
      process.stdout.write(`    ${i + 1}. ${secondsOf(e.frame).toFixed(2)} s ${name(e.operator)} ${what}\n`);
    });
  }
}
