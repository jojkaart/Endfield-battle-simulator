// What n of Tower 25's stage layers (attribute 100, "+4%" a layer, at most 40) do to a combo cooldown (round 95): each
// form's cooldown ends against the next presses, by cooldown-ends.ts's likelihood, for every combo cooldown of the
// stage's development logs, against 1 + 0.04n (the engine's rate before round 95). By halves of the logs, by log and by
// layers; then with each end a constant sooner, split by whether a teammate's stop lies around the first press (a press
// the placement puts late reads as a faster rate); then, without the likelihood, the next presses by the triggers since
// the cooldown's end, under the sum and under the product (a press with none had no icon to press).
// Run: node scripts/probes/timing/tower25-rate.ts <rows.jsonl> <placed.jsonl> [--rows-rate sum] [--cases]
//   rows: cooldown-triggers.ts's; placed: cooldown-ends.ts place's
//   --rows-rate sum  rows collected before round 95 (the rate 1 + 0.04n; without it 1/0.96^n)
//   --cases          the cooldowns that tell the two apart
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { framesOf, secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import { type Case, likelihood, loadCases, signed, touched } from "./cooldown-ends.ts";
import { half } from "./cooldown-triggers-report.ts";

type Rate = (n: number) => number;
const SUM: Rate = (n) => 1 + 0.04 * n;
const PRODUCT: Rate = (n) => 0.96 ** -n;
const CAP = 40;

function main(args: readonly string[]): void {
  const [rowsFile, placedFile] = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--rows-rate");
  if (!rowsFile || !placedFile) throw new Error("name the rows and the placed file");
  const rowsRate = args.includes("--rows-rate") ? SUM : PRODUCT;
  const { cases, rows, hazard } = loadCases(rowsFile, placedFile);
  const presses = new Map(rows.map((r) => [r.log, r.presses.map((p) => p.f)]));
  const layers = (c: Case, frame: number, cap = CAP) => Math.min(cap, presses.get(c.e.row.log)?.filter((x) => x <= frame).length ?? 0);
  /** The cooldown's length at rate 1, from what the replay set at the cast. */
  const length = (c: Case): number => {
    const r = c.e.row.keys.find((k) => k.key === c.e.key)?.readies.find((x) => Math.abs(x.f - c.first.f) <= 1 && x.source.startsWith("cast"));
    return r ? (r.to - r.f) * rowsRate(layers(c, c.first.f - 1)) : NaN;
  };
  const end = (c: Case, rate: Rate, cap = CAP): number => {
    let left = length(c), f = c.first.f;
    for (; left > 0 && f < c.first.f + framesOf(40); f++) left -= rate(layers(c, f, cap));
    return f;
  };
  const tower = cases.filter((c) => c.tower);
  // The ones whose end is the cast's cooldown under the layers alone (no cut, no kit rate): the form is all that sets it.
  const cs = tower.filter((c) => Math.abs(end(c, rowsRate) - c.e.ready) <= 6);
  const logs = [...new Set(cs.map((c) => c.e.row.log))];
  console.log(`${cs.length} of ${tower.length} cooldowns in ${logs.length} logs end by the layers alone`);
  const like = (c: Case, ready: number) => likelihood(c, ready, hazard, c.w(c.first.f + framesOf(0.5)));
  const was = new Map(cs.map((c) => [c, like(c, end(c, SUM))]));
  const total = (v: readonly Case[], of: (c: Case) => number) => signed(v.reduce((a, c) => a + like(c, of(c)) - (was.get(c) ?? 0), 0));
  const show = (name: string, of: (c: Case) => number) => {
    const bin = (a: number, b: number) => total(cs.filter((c) => layers(c, c.first.f) >= a && layers(c, c.first.f) <= b), of);
    const inHalf = (h: string) => total(cs.filter((c) => half(c.e.row.log) === h), of);
    const early = cs.filter((c) => c.e.press && c.e.press.f < of(c) - 3).length;
    console.log(`${name.padEnd(26)} ${total(cs, of).padStart(6)} (half a ${inHalf("a")}, half b ${inHalf("b")}) | pressed > 0.1 s before the end ${early} | layers 0–9 ${bin(0, 9)}, 10–19 ${bin(10, 19)}, 20–29 ${bin(20, 29)}, 30–40 ${bin(30, 40)} | ${logs.map((l) => `${l} ${total(cs.filter((c) => c.e.row.log === l), of)}`).join(", ")}`);
  };
  console.log("\nlog-likelihood against 1 + 0.04n");
  for (const k of [0.04, 0.045, 0.05, 0.06, 0.07, 0.08, 0.1]) show(`1 + ${k}n`, (c) => end(c, (n) => 1 + k * n));
  show("1 + 0.06n, 30 layers", (c) => end(c, (n) => 1 + 0.06 * n, 30));
  for (const r of [1.02, 1.03, 1.035, 1.04, 1.045, 1.05, 1.06]) show(`${r}^n`, (c) => end(c, (n) => r ** n));
  show("1/0.96^n (the engine)", (c) => end(c, PRODUCT));
  show("1/0.96^n, 30 layers", (c) => end(c, PRODUCT, 30));
  show("1/0.96^n, fixed at the cast", (c) => {
    const n = layers(c, c.first.f);
    return end(c, () => PRODUCT(n));
  });
  show("1/(1 − 0.04n), at most 5", (c) => end(c, (n) => 1 / Math.max(0.2, 1 - 0.04 * n)));
  console.log("\nwith every end a constant sooner (a press placed late)");
  const forms: readonly (readonly [string, Rate])[] = [["1 + 0.04n", SUM], ["1 + 0.05n", (n) => 1 + 0.05 * n], ["1 + 0.06n", (n) => 1 + 0.06 * n], ["1.035^n", (n) => 1.035 ** n], ["1.04^n", (n) => 1.04 ** n], ["1/0.96^n", PRODUCT]];
  for (const [name, v] of [["all", cs], ["no teammate's stop around the first press", cs.filter((c) => !touched(c))], ["one around it", cs.filter(touched)]] as const) {
    console.log(`${name} (${v.length})`);
    for (const s of [0, 0.2, 0.4, 0.6]) console.log(`  ${s.toFixed(1)} s: ${forms.map(([f, r]) => `${f} ${total(v, (c) => end(c, r) - framesOf(s))}`).join(", ")}`);
  }
  console.log("\nthe next presses by the first trigger since the cooldown's end (quartiles in s)");
  const quartiles = (v: readonly number[]) => {
    const s = [...v].sort((a, b) => a - b);
    return [0.25, 0.5, 0.75].map((q) => secondsOf(s[Math.floor(q * (s.length - 1))] ?? NaN).toFixed(1)).join(" / ");
  };
  for (const [name, rate] of [["1 + 0.04n", SUM], ["1/0.96^n", PRODUCT]] as const) for (const [a, b] of [[0, 9], [10, 19], [20, 29], [30, 40]] as const) {
    const pressed = cs.flatMap((c) => (c.e.press && layers(c, c.first.f) >= a && layers(c, c.first.f) <= b ? [{ end: end(c, rate), at: c.e.press.f, opens: c.opens }] : []));
    const lit = pressed.flatMap((p) => {
      const o = p.opens.find((x) => x.f >= p.end && x.f <= p.at);
      return o ? [{ wait: o.f - p.end, after: p.at - o.f }] : [];
    });
    console.log(`  ${name.padEnd(9)} ${`${a}–${b}`.padEnd(5)} layers: ${pressed.length} presses, ${pressed.length - lit.length} with no trigger since the end; the first trigger ${quartiles(lit.map((x) => x.wait))} after the end, the press ${quartiles(lit.map((x) => x.after))} after that trigger`);
  }
  if (!args.includes("--cases")) return;
  console.log("\nthe cooldowns that tell 1 + 0.04n from 1/0.96^n by over 1.5");
  for (const c of cs) {
    const a = end(c, SUM), b = end(c, PRODUCT), d = like(c, b) - like(c, a);
    if (Math.abs(d) > 1.5) console.log(`  ${c.e.row.log} ${c.e.name} ${secondsOf(c.first.f).toFixed(2)} → ${c.e.press ? secondsOf(c.e.press.f).toFixed(2) : "no press"}, ${layers(c, c.first.f)} layers: ends ${secondsOf(a).toFixed(2)} by the sum, ${secondsOf(b).toFixed(2)} by the product; ${signed(d)}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
