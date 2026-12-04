// Casts made before their cooldown (2026-11-28, docs/open-problems.md of that name): every pair of an operator's
// consecutive casts of one combo in the development logs whose second comes within 2 s of the replay's ready frame or
// before it, with the slack (the second's frame less that ready frame; negative: a COOLDOWN line), whether the first
// was made inside another operator's stop or slow-down (the placement's passStops), and the others' ultimate stops and
// combo slow-downs between; then per slack bucket the count and how many first casts were inside a stop.
// Run: node scripts/with-lock.ts --name combo-slack --kind short node scripts/probes/cooldowns/combo-slack.ts (4–6 min).
// At d3efc26 with the placement's cooling rule: 138 pairs, 48 first inside a stop; of the 7 short gaps of 0.6–1.9 s (not
// Wulfgard's, Purrchena's, Zhuang Fangyi's, Rossi's variants) 6 inside one, against 27 of 107 at a slack of 0.5–2 s.
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, passStops, placeHits } from "@efsim/logs";
import { framesOf, secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const s = (f: number) => secondsOf(f).toFixed(2);
type Row = { slack: number; inside: boolean; ultHeld: number; comboHeld: number; line: string };
const rows: Row[] = [];
for (const { short, fx } of devFixtures({})) {
  const { replay } = logBuffReplay(data, fx);
  const stops = passStops(data, fx, placeHits(data, fx));
  const made = replay.made.filter((m) => m.skillId !== null && !m.cast.unlogged && m.cast.kind === "combo");
  for (let i = 0; i < made.length; i++) {
    const b = made[i]!;
    const a = made.slice(0, i).findLast((x) => x.cast.operator === b.cast.operator && x.skillId === b.skillId);
    if (!a) continue;
    const ready = replay.stateAt(b.frame - 1)?.readyAt[b.skillId];
    if (ready === undefined) continue;
    const slack = b.frame - Math.ceil(ready);
    if (slack > framesOf(2)) continue;
    const others = stops.filter((x) => x.operator !== b.cast.operator);
    const inside = others.some((x) => x.start <= a.frame && x.start + x.scales.length > a.frame);
    const held = (kindUlt: boolean) =>
      others.filter((x) => (Math.min(...x.scales) === 0) === kindUlt).reduce((n, x) => n + Math.max(0, Math.min(x.start + x.scales.length, b.frame) - Math.max(x.start, a.frame)), 0);
    const ultHeld = held(true);
    const comboHeld = held(false);
    const op = b.cast.operator.replace(/^chr_\d+_/, "");
    rows.push({ slack, inside, ultHeld, comboHeld, line: `${short} ${op}: ${s(a.frame)} → ${s(b.frame)} slack ${s(slack)}${inside ? " [first inside another's stop]" : ""} others' ultimate stops ${s(ultHeld)} s, combo slow-downs ${s(comboHeld)} s` });
  }
}
rows.sort((x, y) => x.slack - y.slack);
for (const r of rows) process.stdout.write(`${r.line}\n`);
const bucket = (lo: number, hi: number) => rows.filter((r) => r.slack >= lo && r.slack < hi);
for (const [lo, hi] of [[-3, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1], [1, 2.05]].map(([x, y]) => [framesOf(x as number), framesOf(y as number)])) {
  const b = bucket(lo as number, hi as number);
  const mean = (f: (r: Row) => number) => (b.length ? secondsOf(b.reduce((n, r) => n + f(r), 0) / b.length).toFixed(2) : "-");
  process.stdout.write(`slack ${s(lo as number)}…${s(hi as number)} s: n ${b.length}, first inside a stop ${b.filter((r) => r.inside).length}, mean ultimate stops ${mean((r) => r.ultHeld)} s, combo slow-downs ${mean((r) => r.comboHeld)} s\n`);
}
process.stdout.write("EFSIM-DONE combo-slack pass\n");
