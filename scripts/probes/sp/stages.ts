// Probe (scripts/probes/README.md): the stage-SP round (2026-11-28, in-game test 113): every fight's stage
// (packages/logs stage.ts fixtureStage: the importer's note, else the one stage listing its enemy id at its level) and
// the stages whose feature text speaks of SP: those the engine reads (GameData.stageSp: the Glaiver File's 700 start
// and max, gains halved) and those it does not (no parameter, or a setting from a kill), with their fixtures. Never a
// hold-out (the replay reads their stages by the same code; the scoreboard aggregates show what moved).
//
//   node scripts/probes/sp/stages.ts      (writes nothing; seconds)
import { loadGameData, readTable } from "@efsim/data";
import { devFixtures, fixtureStage } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { featureDesc?: { id?: number; text?: string } }>;
const spText = (stage: string): string[] => {
  const ref = stages[stage]?.featureDesc;
  const text = (ref?.text || (ref?.id ? String(i18n[String(ref.id)] ?? "") : "")).replace(/<@[^>]*>|<\/>/g, "");
  return text.split("\n").map((l) => l.trim()).filter((l) => /\bSP\b/.test(l));
};

const byStage = new Map<string, string[]>();
let unknown: string[] = [];
for (const { short, dir, fx } of devFixtures({ dirs: ["verified", "pending", "multi"] })) {
  const stage = fixtureStage(data, fx);
  if (stage === undefined) unknown = [...unknown, `${short} (${dir})`];
  else byStage.set(stage, [...(byStage.get(stage) ?? []), `${short}${dir === "multi" ? " (multi)" : dir === "verified" ? " (verified)" : ""}`]);
}
process.stdout.write(`Development fixtures by stage: ${byStage.size} stages${unknown.length ? `; no stage known: ${unknown.join(", ")}` : ""}\n`);
for (const [stage, fixtures] of [...byStage].sort(([a], [b]) => a.localeCompare(b))) {
  const lines = spText(stage);
  const read = data.stageSp?.[stage];
  if (!lines.length && !read) continue;
  process.stdout.write(`  ${stage}: ${read ? `READ ${JSON.stringify(read)}` : "SP text, not read"} — ${fixtures.join(", ")}\n`);
  for (const l of lines) process.stdout.write(`      | ${l}\n`);
}
