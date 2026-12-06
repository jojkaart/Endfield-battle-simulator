// Round 45 (time gates): Si's Final Stroke (normal_skill_2) against the logs. Per development Inksoul burst
// (normal_skill_inkmove_2), her battle-button events in the 2.5 s before it, and the histogram of the frames from the
// last one to the burst. Final Stroke runs as its switchToBuffConfig buff (xianjing_inkboom, created at the press:
// Artful Intent ends at once, the burst 13 frames later) rather than its timeline (the inkboom at frame 12, the burst at
// 25): the burst comes 9–14 frames after the event in 9 of the 39 bursts with an event before, none at 25 ± 1 but one.
// The log only (no replay): seconds.
// Run: node scripts/probes/timing/final-stroke.ts [--list]   (--list: each burst's events)
// The hold-outs aren't read.
import { devFixtures } from "@efsim/logs";
import { framesOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const list = process.argv.includes("--list");
const gaps: number[] = [];
for (const { short, fx } of devFixtures({ withAllOperators: ["Si"] })) {
  const si = fx.team.find((b) => b.operator.includes("jsspsi"))?.operator;
  if (!si) continue;
  for (const h of fx.hits) {
    if (h.operator !== si || !/normal_skill_inkmove_2$/.test(h.event)) continue;
    const events = (fx.casts ?? []).filter((c) => c.operator === si && c.t <= h.t && c.t >= h.t - 2500);
    const last = events.filter((c) => /normal_skill/.test(c.skill)).at(-1);
    if (last) gaps.push(Math.round(framesOf((h.t - last.t) / 1000)));
    if (list) {
      const parts = events.map((c) => `${c.skill.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${framesOf((h.t - c.t) / 1000).toFixed(1)} frames before`);
      process.stdout.write(`${short} burst ${(h.t / 1000).toFixed(2)} s: ${parts.join(", ") || "no event in the 2.5 s before"}\n`);
    }
  }
}
const hist = new Map<number, number>();
for (const g of gaps) hist.set(g, (hist.get(g) ?? 0) + 1);
process.stdout.write(`Inksoul bursts with a battle-button event of Si's in the 2.5 s before: ${gaps.length}; frames from the last one to the burst: ${[...hist].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}×${v}`).join(" ")}\n`);
