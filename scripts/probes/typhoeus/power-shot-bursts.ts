// For each logged Typhoeus floating shot (an ABATK arrow; 2026-12-03, round 37's several-targets branch): whether her
// burst follows within 1.2 s, and the teammates' Nature bursts (buff_common_natural_natural_triggered) logged between
// the arrow and that burst: does a teammate's Nature burst landing after a Power Shot's arrow take its burst away (9c6e
// 77.36 s, the round-34 lead)? Prints each arrow with one between, then the counts (round 37: 20, 17 with her burst
// logged, so no). Development logs with Typhoeus. Run: node scripts/probes/typhoeus/power-shot-bursts.ts (stdout).
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("Usage: node scripts/probes/typhoeus/power-shot-bursts.ts (see the header)\n");
  process.exit(0);
}
const TY = "chr_0034_typhoea";
let withBetween = 0;
let withBetweenBurst = 0;
for (const { fx, short: id } of devFixtures({ withAllOperators: ["Typhoeus"] })) {
  const arrows = [...new Map(fx.hits.filter((h) => h.operator === TY && /floating_attack\d_01_projhit/.test(h.event)).map((h) => [h.t, h])).values()];
  const bursts = fx.hits.filter((h) => h.operator === TY && h.event === "buff_common_natural_natural_triggered_typhoea");
  for (const a of arrows) {
    const next = arrows.find((x) => x.t > a.t);
    const b = bursts.find((x) => x.t > a.t && x.t <= a.t + 1200 && (!next || x.t < next.t + 250));
    const end = b ? b.t : a.t + 1200;
    const others = fx.hits.filter((h) => h.event === "buff_common_natural_natural_triggered" && h.t > a.t && h.t < end);
    if (!others.length) continue;
    withBetween++;
    if (b) withBetweenBurst++;
    const between = others.map((o) => `${(o.t / 1000).toFixed(2)} ${o.operator.replace(/^chr_\d+_/, "")} ${o.value}`).join(", ");
    process.stdout.write(`${id} arrow ${(a.t / 1000).toFixed(2)} ${a.event.replace(`${TY}_`, "")} ${a.value}: burst ${b ? `${(b.t / 1000).toFixed(2)} ${b.value}` : "NONE"}; between: ${between}\n`);
  }
}
process.stdout.write(`arrows with a teammate's Nature burst between: ${withBetween}, of them with her burst logged: ${withBetweenBurst}\n`);
