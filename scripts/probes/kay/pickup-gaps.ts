// Kay's pickups (2026-12-01, the pickups branch: docs/journal/2026-12-01-03-…): does a pickup detour show in the logs?
// The controlled operator's basic-attack gaps after Kay's ultimate's snacks land (its cast + frame 148) and after a
// waffle's Stagger / Stagger Node (the moments `zmdlogs replay <fixture> --sp --assume kay-pickups=all` gives,
// hard-coded below), against that operator's other gaps in the same fight; world time (the replay's stops out).
// Run: node scripts/probes/kay/pickup-gaps.ts [min gap ms, default 1000] (prints; writes nothing).
import { join } from "node:path";
import { loadGameData } from "@efsim/data";
import { secondsOf } from "@efsim/engine";
import { controlSpans, loggedSkillInstances, readLogFixture, replayTimeStops, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const ROOT = join(import.meta.dirname, "../../..");
const KAY = "chr_0040_sweetpie";
// The waffles' moments under kay-pickups all (zmdlogs replay --sp --assume kay-pickups=all), ms.
const WAFFLES: Record<string, number[]> = { "2ca3fd1b7041": [64300], "543f9273c31e": [47570], af7ca2c6337c: [57600] };
const SNACK_MS = secondsOf(148) * 1000;
const MIN_GAP = Number(process.argv[2] ?? 1000);

for (const id of Object.keys(WAFFLES)) {
  const fx = readLogFixture(join(ROOT, `fixtures/pending/zmdlogs-${id}.json`));
  const spans = controlSpans(data, fx);
  const at = (t: number) => spans.find((x) => x.from <= t && (x.to === null || t < x.to))?.operator;
  const inst = loggedSkillInstances(data, fx);
  const stops = replayTimeStops(data, fx);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const kayUlts = inst.filter((i) => i.operator === KAY && i.kind === "ultimate").map((i) => i.start);
  const marks = [...kayUlts.map((t) => ({ t: t + SNACK_MS, what: `snacks (Kay ult ${(t / 1000).toFixed(2)})` })), ...WAFFLES[id]!.map((t) => ({ t, what: "waffle" }))];
  const basics = inst.filter((i) => i.kind === "basic" && i.firstHit !== null && at(i.start) === i.operator).sort((a, b) => a.start - b.start);
  const gaps: { from: number; to: number; world: number; own: string[]; swap: boolean; mark: string[] }[] = [];
  for (let k = 1; k < basics.length; k++) {
    const a = basics[k - 1]!;
    const b = basics[k]!;
    const from = a.lastHit!;
    const to = b.firstHit!;
    const world = worldMs(from, to, stops);
    const own = inst.filter((i) => i.kind !== "basic" && i.operator === at(from) && i.start >= from - 300 && i.start <= to).map((i) => i.skillId.replace(/^chr_\d+_[a-z0-9]+_/, ""));
    const swap = a.operator !== b.operator;
    const mark = marks.filter((m) => m.t >= from - 3000 && m.t <= to).map((m) => m.what);
    gaps.push({ from, to, world, own, swap, mark });
  }
  const plain = gaps.filter((g) => !g.own.length && !g.swap).map((g) => g.world).sort((x, y) => x - y);
  const q = (p: number) => Math.round(plain[Math.floor(p * (plain.length - 1))] ?? NaN);
  process.stdout.write(`\n${id}: controlled ${spans.map((s) => `${name(s.operator)} ${(s.from / 1000).toFixed(1)}–${s.to === null ? "end" : (s.to / 1000).toFixed(1)}`).join(", ")}\n`);
  process.stdout.write(`  marks: ${marks.map((m) => `${m.what} at ${(m.t / 1000).toFixed(2)}`).join("; ")}\n`);
  process.stdout.write(`  ${gaps.length} gaps between the controlled operator's basic segments; without an own cast or swap: ${plain.length}, world ms quartiles ${q(0.25)} ${q(0.5)} ${q(0.75)}, p90 ${q(0.9)}, max ${q(1)}\n`);
  for (const g of gaps) {
    if (g.world < MIN_GAP && !g.mark.length) continue;
    process.stdout.write(`  ${(g.from / 1000).toFixed(2)}–${(g.to / 1000).toFixed(2)} world ${(g.world / 1000).toFixed(2)} s${g.own.length ? ` own: ${g.own.join(", ")}` : ""}${g.swap ? " SWAP" : ""}${g.mark.length ? `  <= ${g.mark.join(", ")}` : ""}\n`);
  }
  // After each mark: the next 8 s of the controlled operator's basic segments.
  for (const m of marks) {
    const next = basics.filter((b) => b.firstHit! >= m.t - 1000 && b.firstHit! <= m.t + 8000);
    process.stdout.write(`  after ${m.what} (${(m.t / 1000).toFixed(2)}): ${next.map((b) => `${name(b.operator).slice(0, 4)} ${b.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}@${(b.firstHit! / 1000).toFixed(2)}`).join(" ")}\n`);
  }
}
