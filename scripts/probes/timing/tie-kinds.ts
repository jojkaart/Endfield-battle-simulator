// Round 69 (agent B, the owner's team): icons that come up on one frame, pressed in which order, by the kind of event
// that opened each (the window opening's WindowOpener: a reaction, forced or not, a status consumed, an infliction, a
// burst, a hit). In the log check's replay of each one-target development log, every pair of two operators' window
// stretches whose latest opening before their first press came on one frame, both pressed: per pair of opening
// kinds, how often the alphabetically first kind was pressed first, and beyond 1 s apart (the placement's order
// inside one slow-down is within it). Round 69: "inflicted vs reaction forced", the infliction's first 0 of 19 (5
// beyond 1 s); docs/open-problems.md "The unaided simulation of the logs" point 3, in-game test 134.
// Run: node scripts/probes/timing/tie-kinds.ts [--list] [ids…]   (--list: each pair)
// Every development log: node scripts/with-lock.ts --name tie-kinds --kind single node scripts/probes/timing/tie-kinds.ts
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const near = 1;
const list = args.includes("--list");
const ids = args.filter((a) => !a.startsWith("--"));
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;
const byKinds = new Map<string, { firstWins: number; n: number; far: number; farFirst: number }>();
let total = 0;
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (fx.severalTargets) continue;
  process.stderr.write(`tie-kinds: ${short}\n`);
  const replay = logBuffReplay(data, fx, {});
  const team = fx.team.map((b) => b.operator);
  const pressed = (replay.replay.windowHistory ?? []).flatMap((s) => {
    const p = s.presses[0];
    const opening = p && [s.first, ...s.refreshes].filter((e) => e.frame <= p.frame && e.kind !== "forced" && e.kind !== "ahead").at(-1);
    const ev = opening?.event;
    const kind = ev ? `${ev.kind ?? ev.type}${ev.forced ? " forced" : ""}` : `none(${opening?.by ?? "?"})`;
    return p && opening ? [{ op: s.operator, open: opening.frame, press: p.frame, cast: p.cast ?? -1, kind, by: ev?.operator ?? "?" }] : [];
  });
  for (let i = 0; i < pressed.length; i++) {
    for (let j = i + 1; j < pressed.length; j++) {
      const [x, y] = [pressed[i], pressed[j]];
      if (!x || !y || x.op === y.op || x.open !== y.open) continue;
      const xFirst = x.press < y.press || (x.press === y.press && x.cast < y.cast);
      const [a, b] = xFirst ? [x, y] : [y, x];
      // Key by kinds in a fixed order, counting how often the alphabetically first kind was pressed first.
      const [k1, k2] = [a.kind, b.kind].sort();
      const key = k1 === k2 ? `${k1} = ${k2}` : `${k1} vs ${k2}`;
      const e = byKinds.get(key) ?? { firstWins: 0, n: 0, far: 0, farFirst: 0 };
      e.n++;
      if (a.kind === k1 && k1 !== k2) e.firstWins++;
      const far = Math.abs(secondsOf(b.press - a.press)) > near;
      if (far) {
        e.far++;
        if (a.kind === k1 && k1 !== k2) e.farFirst++;
      }
      byKinds.set(key, e);
      total++;
      if (list) console.log(`${short} ${secondsOf(x.open).toFixed(2)}: first ${name(a.op)} (${a.kind} by ${name(a.by)}, slot ${team.indexOf(a.op)}) ${secondsOf(a.press).toFixed(2)}, then ${name(b.op)} (${b.kind} by ${name(b.by)}, slot ${team.indexOf(b.op)}) ${secondsOf(b.press).toFixed(2)}`);
    }
  }
}
console.log(`pairs ${total}; per pair of opening kinds (A vs B: A pressed first n of m; beyond ${near} s)`);
for (const [k, v] of [...byKinds].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${k}: ${k.includes(" vs ") ? `first kind first ${v.firstWins} of ${v.n}` : `${v.n}`}; beyond 1 s ${k.includes(" vs ") ? `${v.farFirst} of ${v.far}` : v.far}`);
console.log("EFSIM-DONE tie-kinds pass");
