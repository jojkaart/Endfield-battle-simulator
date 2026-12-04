// Tangtang's ultimate events and the logged ultimate_skill_1 hits after each (her OLDEN STARE ticks and the wave), in
// every development log with her (round 31): seconds from the event, value in brackets. An event logged at the stop's
// end has its first stare at +0.00; one logged at the press at +2.83–2.87 (the 2.73 s stop); the second stare follows
// the first by a tick's 0.5 s (0.41–0.58), not the 0.3 s an unheld frame 91 would give: the stare entity, spawned at
// frame 76 inside the stop, waits for its end (the kit's `world` stares; logcasts.ts ownStopLoggedFrame).
// Run: node scripts/probes/tangtang/stare-spacing.ts (prints; writes nothing).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("Usage: node scripts/probes/tangtang/stare-spacing.ts\nTangtang's ultimate events and her logged stares after each, in every development log with her.\n");
  process.exit(0);
}
const ROOT = join(import.meta.dirname, "../../..");
const dirs = [join(ROOT, "fixtures"), join(ROOT, "fixtures/pending")];
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => join(d, f)));
for (const f of files) {
  const fx = JSON.parse(readFileSync(f, "utf8")) as { team?: { operator: string }[]; hits?: { t: number; operator: string; event: string; value: number }[]; casts?: { t: number; operator: string; skill: string }[] };
  if (!fx.team?.some((b) => b.operator === "chr_0027_tangtang")) continue;
  const stares = (fx.hits ?? []).filter((h) => h.operator === "chr_0027_tangtang" && h.event === "chr_0027_tangtang_ultimate_skill_1");
  const events = (fx.casts ?? []).filter((c) => c.operator === "chr_0027_tangtang" && c.skill === "chr_0027_tangtang_ultimate_skill");
  process.stdout.write(`${f.slice(ROOT.length + 1)}\n`);
  for (const e of events) {
    const after = stares.filter((h) => h.t > e.t - 500 && h.t < e.t + 9000).map((h) => `${((h.t - e.t) / 1000).toFixed(2)}(${h.value})`);
    process.stdout.write(`  event ${(e.t / 1000).toFixed(2)}: ${after.join(" ")}\n`);
  }
}
