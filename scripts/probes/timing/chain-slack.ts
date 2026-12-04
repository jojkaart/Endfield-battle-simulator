// Round 43 (cast lengths and time gates): per operator and pair of consecutive casts (the previous skill → the next,
// "[chain]" where the next is a basic-attack chain step), the lock slack (packages/logs gatesview.ts gateRows: the
// press's frame less the frame the kit's gates let it start) over the development logs: count, early (< −1 frame),
// the smallest, and the median and mode within ±15 frames. A mashed chain starts at its window's first frame, so a peak
// away from 0 says the kit's window (or the replay's clock under it) sits off the game's by that much.
// Run: node scripts/with-lock.ts --name chain-slack --kind single node scripts/probes/timing/chain-slack.ts
// [fixture ids…] [--kinds] [--from scratch/gates-rows.json] (about 25 min over every development log; writes
// scratch/gates-rows.json, which --from reads again without replaying). --kinds: pairs by skill kind, not skill.
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, gateRows, type GateRows } from "@efsim/logs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const args = process.argv.slice(2);
const fromAt = args.indexOf("--from");
const from = fromAt >= 0 ? args[fromAt + 1] : undefined;
const ids = args.filter((a, i) => !a.startsWith("--") && (fromAt < 0 || i !== fromAt + 1));

function computed(): GateRows[] {
  const out: GateRows[] = [];
  const logs = devFixtures(ids.length ? { ids } : {});
  for (const [i, { short, fx }] of logs.entries()) {
    process.stderr.write(`${short} ${i + 1}/${logs.length}\n`);
    try {
      out.push(gateRows(data, short, fx));
    } catch (e) {
      process.stderr.write(`${short}: ${(e as Error).message}\n`);
    }
  }
  mkdirSync("scratch", { recursive: true });
  writeFileSync("scratch/gates-rows.json", JSON.stringify(out));
  return out;
}

const logs: GateRows[] = from ? (JSON.parse(readFileSync(from, "utf8")) as GateRows[]) : computed();
const short = (id: string) => id.replace(/^chr_\d+_[a-z0-9]+_/, "");
const name = (op: string) => data.operators[op]?.name ?? op;
const by = new Map<string, number[]>();
for (const r of logs.flatMap((l) => l.rows)) {
  if (!r.lock || !r.prev) continue;
  const chain = r.chainFrom !== undefined ? " [chain]" : "";
  const k = args.includes("--kinds") ? `${name(r.operator)} ${r.prev.kind} → ${r.kind}${chain}` : `${name(r.operator)} ${short(r.prev.skillId)} → ${short(r.skillId)}${chain}`;
  by.set(k, [...(by.get(k) ?? []), r.lock.slack]);
}
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.floor((s.length - 1) / 2)] as number) : NaN;
};
const mode = (xs: number[]) => {
  const c = new Map<number, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
};
const rows = [...by].filter(([, xs]) => xs.length >= 5).map(([k, xs]) => {
  const near = xs.filter((x) => x >= -15 && x <= 15);
  return { k, n: xs.length, near: near.length, early: xs.filter((x) => x < -1).length, min: Math.min(...xs), med: median(near), mode: mode(near) };
});
rows.sort((a, b) => (Number.isNaN(a.med) ? 99 : a.med) - (Number.isNaN(b.med) ? 99 : b.med));
for (const r of rows) process.stdout.write(`${r.k}: n ${r.n}, within ±15 f ${r.near}, early ${r.early}, smallest ${r.min} f, median (±15) ${r.med} f, mode ${r.mode ?? "-"} f\n`);
