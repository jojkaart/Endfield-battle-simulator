// Reads flip-batches.ts's output (JSON lines) and scores order rules against the frames it decided (round 35, the
// order agent's lead 1): for each frame where one order read more hits plain, which side came first in the game, and
// whether each rule puts it first: the lower operator ID (the replay's), the earlier team slot, a projectile (a
// `projhit` key) before a hit that isn't, a consumer (consumeInfliction) before an inflicter, a forced reaction before
// an infliction, a trigger-made landing before a cast's, the side the log lists first at that ms. A rule that can't tell
// the two sides apart abstains.
// Run: node scripts/probes/order/flip-rules.ts <flip-batches output>
import { readFileSync } from "node:fs";
import { devFixtures } from "@efsim/logs";

interface Landing { skill: string; hit: string; applies: string[]; projectile: boolean | null; trigger: boolean }
interface Side { operator: string; id: string; slot: number; landings: Landing[] }
interface Frame { fixture: string; t: number; s: number; verdict: string; dPlain: number; first: Side; second: Side }

const file = process.argv[2];
if (file === "--help" || file === "-h") {
  process.stdout.write(`${readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n")}\n`);
  process.exit(0);
}
if (!file) throw new Error("usage: node scripts/probes/order/flip-rules.ts <flip-batches output>");
const frames = readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as Frame).filter((f) => f.verdict === "replay" || f.verdict === "flipped");
const has = (s: Side, p: (l: Landing) => boolean) => s.landings.some(p);
// The log's listing order at the frame's ms: each operator's first hit there by its index in the fixture.
const fixtures = new Map(devFixtures({ ids: [...new Set(frames.map((f) => f.fixture))] }).map((d) => [d.short, d.fx]));
const listedAt = (f: Frame, s: Side) => fixtures.get(f.fixture)?.hits.findIndex((h) => h.operator === s.id && h.t === Math.round(f.t * 1000)) ?? -1;
const rules: Record<string, (a: Side, b: Side) => Side | null> = {
  "lower operator ID": (a, b) => (a.id < b.id ? a : b),
  "earlier team slot": (a, b) => (a.slot === b.slot ? null : a.slot < b.slot ? a : b),
  "projectile first": (a, b) => (has(a, (l) => !!l.projectile) === has(b, (l) => !!l.projectile) ? null : has(a, (l) => !!l.projectile) ? a : b),
  "consumer first": (a, b) => {
    const c = (s: Side) => has(s, (l) => l.applies.some((x) => x.startsWith("consumeInfliction")));
    return c(a) === c(b) ? null : c(a) ? a : b;
  },
  "forced reaction first": (a, b) => {
    const c = (s: Side) => has(s, (l) => l.applies.some((x) => x.startsWith("forcedReaction")));
    return c(a) === c(b) ? null : c(a) ? a : b;
  },
  "trigger first": (a, b) => (has(a, (l) => l.trigger) === has(b, (l) => l.trigger) ? null : has(a, (l) => l.trigger) ? a : b),
};
process.stdout.write(`${frames.length} decided frames\n`);
for (const [name, rule] of Object.entries<((a: Side, b: Side) => Side | null) | null>({ ...rules, "listed first": null })) {
  let right = 0;
  let wrong = 0;
  for (const f of frames) {
    const game = f.verdict === "replay" ? f.first : f.second;
    const [ia, ib] = [listedAt(f, f.first), listedAt(f, f.second)];
    const said = rule ? rule(f.first, f.second) : ia < 0 || ib < 0 ? null : ia < ib ? f.first : f.second;
    if (!said) continue;
    if (said.id === game.id) right++;
    else wrong++;
  }
  process.stdout.write(`  ${name}: right ${right}, wrong ${wrong}, abstains ${frames.length - right - wrong}\n`);
}
for (const f of frames) {
  const game = f.verdict === "replay" ? f.first : f.second;
  const other = game === f.first ? f.second : f.first;
  const desc = (s: Side) => `${s.operator}#${s.slot} ${s.landings.map((l) => `${l.skill}/${l.hit}${l.projectile ? "*P" : ""}${l.trigger ? "*T" : ""}[${l.applies.join(",")}]`).join(" ")}`;
  process.stdout.write(`${f.fixture} ${f.s.toFixed(2)} (Δplain ${f.dPlain}): first ${desc(game)}; then ${desc(other)}\n`);
}
