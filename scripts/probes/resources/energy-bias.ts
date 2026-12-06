// Probe (scripts/probes/README.md): round 51 (energy): per operator over `zmdlogs resources --json` lines (a file:
// `efsim zmdlogs resources --all --json 2>/dev/null > scratch/res.jsonl`, or `--kept-from <ref>`), the later
// ultimates' ratio of the bar plus its overflow over the cost: how many, in how many logs, the short ones, the least,
// quartiles and greatest, the presses within [1, 1.05) and the mean overflow per press. A gain the kits miss puts an
// operator's least ratio below 1 in every fight; one they overstate puts every press well above 1 (an upper bound only:
// a player may hold a full bar). Sorted by the median.
//
//   node scripts/probes/resources/energy-bias.ts <resources --json lines> [<operator id>]
//
// With an operator id: that operator's presses one by one (log, time, ratio, lack, overflow, gains by source).
import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const file = process.argv[2];
if (!file) throw new Error("name a file of `zmdlogs resources --json` lines");
interface Ultimate {
  readonly frame: number;
  readonly operator: string;
  readonly cost: number;
  readonly energy: number;
  readonly overflow: number;
  readonly sources: Readonly<Record<string, number>>;
  readonly first: boolean;
  readonly beforeHits: boolean;
}
interface Row {
  readonly log: string;
  readonly ultimates: readonly Ultimate[];
}
interface Press {
  readonly log: string;
  readonly t: number;
  readonly r: number;
  readonly lack: number;
  readonly over: number;
  readonly src: Readonly<Record<string, number>>;
}
const rows = readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as Row);
const by = new Map<string, Press[]>();
for (const r of rows)
  for (const u of r.ultimates) {
    if (u.first || u.beforeHits) continue;
    const list = by.get(u.operator) ?? [];
    list.push({ log: r.log.slice(0, 4), t: u.frame / 30, r: (u.energy + u.overflow) / u.cost, lack: Math.max(0, u.cost - u.energy), over: u.overflow, src: u.sources });
    by.set(u.operator, list);
  }
const q = (xs: readonly number[], p: number): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? NaN;
};
const lines: [number, string][] = [];
for (const [op, list] of by) {
  const rs = list.map((x) => x.r);
  const logs = new Set(list.map((x) => x.log)).size;
  const near = list.filter((x) => x.r >= 0.995 && x.r < 1.05).length;
  const short = list.filter((x) => x.lack > 0.5).length;
  const overMean = list.reduce((a, x) => a + x.over, 0) / list.length;
  lines.push([q(rs, 0.5), `${op.padEnd(22)} n ${String(list.length).padStart(3)} logs ${String(logs).padStart(2)} short ${short} least ${Math.min(...rs).toFixed(2)} p25 ${q(rs, 0.25).toFixed(2)} med ${q(rs, 0.5).toFixed(2)} p75 ${q(rs, 0.75).toFixed(2)} max ${Math.max(...rs).toFixed(2)} [1,1.05) ${near} over/press ${overMean.toFixed(1)}`]);
}
for (const [, l] of lines.sort((a, b) => a[0] - b[0])) process.stdout.write(l + "\n");
const op = process.argv[3];
if (op) for (const x of by.get(op) ?? []) process.stdout.write(`  ${x.log} ${x.t.toFixed(2)} ratio ${x.r.toFixed(3)} lack ${x.lack.toFixed(1)} over ${x.over.toFixed(1)} ${JSON.stringify(x.src)}\n`);
