// Round 34 (several targets, 2026-12-02): a layered kit buff per combo from `zmdlogs hits --layers` output files (hits
// within 2.5 s of a combo's first one grouped): the replay's layers, the layers the logged values imply (their mode, at
// 0.05) and how many hits are plain. With two files (the same view under two readings), only the combos whose replay
// count the second changes, side by side: battle-sub-skills `main-only` against the default breaks 8 Si combos that
// fit (c83c 9.50, 36.25, 82.80 s; 0c14 122.52; e989 7.39; c779 65.41; 8056 143.54; f4d7 116.87) and fixes only 7b54
// 47.18 s.
//
//   npm run -s efsim -- zmdlogs hits --all --layers chr_0036_jsspsi:suit_atk02.edge --operator Si > scratch/a.txt
//   npm run -s efsim -- zmdlogs hits --all --layers chr_0036_jsspsi:suit_atk02.edge --operator Si --assume battle-sub-skills=main-only > scratch/b.txt
//   node scripts/probes/edge/layer-combos.ts scratch/a.txt [scratch/b.txt]
//
// Writes nothing. Since round 33 `zmdlogs hits --all --layers <owner:id> --by-cast` prints the per-cast table itself
// (one line per replayed cast, its hits' medians; the owner's fights only); this probe stays for the two-file
// comparison of two readings.
import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

interface Combo { fx: string; t0: number; replay: number[]; implied: number[]; verdicts: string[] }
function read(path: string): Map<string, Combo> {
  const out = new Map<string, Combo>();
  let cur: Combo | null = null;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = /^(zmdlogs-\w+)\s+t=(\d+)\s+\S+\s+\S+\s+(\S+)\s+listed \S+\s+replay (\S+)\s+implied (\S+)/.exec(line);
    if (!m) continue;
    const [, fx, ts, verdict, rep, imp] = m as unknown as string[];
    const t = Number(ts);
    if (!cur || cur.fx !== fx || t - (cur.t0 + 0) > 2500) {
      cur = { fx: fx!, t0: t, replay: [], implied: [], verdicts: [] };
      out.set(`${fx} ${t}`, cur);
    }
    cur.replay.push(Number(rep));
    cur.implied.push(Number(imp));
    cur.verdicts.push(verdict!);
  }
  return out;
}
function mode(xs: number[]): string {
  const c = new Map<string, number>();
  for (const x of xs) { const k = Number.isFinite(x) ? (Math.round(x * 20) / 20).toFixed(2) : "?"; c.set(k, (c.get(k) ?? 0) + 1); }
  const best = [...c].sort((a, b) => b[1] - a[1])[0]!;
  return `${best[0]} (${best[1]}/${xs.length})`;
}
function line(c: Combo | undefined): string {
  if (!c) return "-";
  const rep = [...new Set(c.replay)].join("/");
  const plain = c.verdicts.filter((v) => v === "plain").length;
  return `replay ${rep} implied ${mode(c.implied)} plain ${plain}/${c.verdicts.length}`;
}
const a = read(process.argv[2]!);
const b = process.argv[3] ? read(process.argv[3]) : null;
for (const [k, c] of a) {
  if (b) {
    const d = b.get(k);
    if (d && [...new Set(d.replay)].join("/") === [...new Set(c.replay)].join("/")) continue;
    console.log(`${k.slice(8, 12)} ${(c.t0 / 1000).toFixed(2)}  A: ${line(c)}  |  B: ${line(d)}`);
  } else console.log(`${k.slice(8, 12)} ${(c.t0 / 1000).toFixed(2)}  ${line(c)}`);
}
