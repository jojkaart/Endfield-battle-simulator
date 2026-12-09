// Round 67 (combo windows, agent C): do icons that come up on one frame go by team slot order (timing.ts comboRank,
// no comboPriority) in the logs? In the log check's replay of each one-target development log, every pair of two
// operators' combo window stretches whose latest opening before their first press came on one frame, both pressed:
// which was pressed first (the replay's press frames, the placement's), against slot order, split by how far apart
// the two presses came (within --near s, default 1: the placement's order inside one slow-down, "Time gates" item 9),
// and per pair of operators. docs/open-problems.md "Time gates" item 9, round 67.
// Run: node scripts/probes/timing/tie-order.ts [--near s] [--list] [ids…]   (--list: each pair)
// Every development log: node scripts/with-lock.ts --name tie-order --kind single node scripts/probes/timing/tie-order.ts
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const nearAt = args.indexOf("--near");
const near = nearAt >= 0 ? Number(args[nearAt + 1]) : 1;
const list = args.includes("--list");
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--near");
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;
const counts = { near: { slot: 0, against: 0 }, far: { slot: 0, against: 0 } };
const pairs = new Map<string, { slot: number; against: number }>();
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (fx.severalTargets) continue;
  process.stderr.write(`tie-order: ${short}\n`);
  const replay = logBuffReplay(data, fx, {});
  const team = fx.team.map((b) => b.operator);
  const pressed = (replay.replay.windowHistory ?? []).flatMap((s) => {
    const p = s.presses[0];
    const opening = p && [s.first, ...s.refreshes].filter((e) => e.frame <= p.frame && e.kind !== "forced" && e.kind !== "ahead").at(-1);
    return p && opening ? [{ op: s.operator, open: opening.frame, press: p.frame, cast: p.cast ?? -1 }] : [];
  });
  for (let i = 0; i < pressed.length; i++) {
    for (let j = i + 1; j < pressed.length; j++) {
      const [x, y] = [pressed[i], pressed[j]];
      if (!x || !y || x.op === y.op || x.open !== y.open) continue;
      const [lo, hi] = team.indexOf(x.op) < team.indexOf(y.op) ? [x, y] : [y, x];
      const slotFirst = lo.press < hi.press || (lo.press === hi.press && lo.cast < hi.cast);
      const part = Math.abs(secondsOf(hi.press - lo.press)) <= near ? counts.near : counts.far;
      if (slotFirst) part.slot++;
      else part.against++;
      const k = `${name(lo.op)} (lower slot) and ${name(hi.op)}`;
      const e = pairs.get(k) ?? { slot: 0, against: 0 };
      if (slotFirst) e.slot++;
      else e.against++;
      pairs.set(k, e);
      if (list) console.log(`${short} ${secondsOf(x.open).toFixed(2)}: ${name(lo.op)} ${secondsOf(lo.press).toFixed(2)}, ${name(hi.op)} ${secondsOf(hi.press).toFixed(2)}: ${slotFirst ? "slot order" : "against slot order"}`);
    }
  }
}
console.log(`Pairs pressed from one opening frame: within ${near} s of each other slot order ${counts.near.slot}, against ${counts.near.against}; further apart ${counts.far.slot}, against ${counts.far.against}`);
for (const [k, v] of [...pairs].sort((a, b) => b[1].slot + b[1].against - a[1].slot - a[1].against)) console.log(`  ${k}: slot order ${v.slot}, against ${v.against}`);
