// Round 164: datafield.cc's rotations as play.ts played them, against the site's numbers: node scripts/probes/datafield/report.ts <rows.jsonl…>
//
// How well the order of the teams agrees (rank correlation of ours ÷ the site's time with its DPS), overall, for the
// simple rotations and for those that play at least 95% of their steps; a line a team of four; ours ÷ the site's per
// operator; the steps that didn't play.
import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";
if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
interface Row { i: number; names: string[]; p: number[]; site: { dps: number; total: number; time: number; dmg: number[]; reaction: number; burst: number; expert: boolean; note: string }; ours: { total: number; time: number; dmg: number[] }; steps: number; played: number; dropped: { who: string; word: string; why: string }[]; late: { who: string; word: string; by: number }[]; dealt?: number; pause: number; own: number; error?: string; by: Record<string, number> }
const all = process.argv.slice(2).filter((f) => !f.startsWith("--")).flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row));
const bad = all.filter((r) => r.error), rows = all.filter((r) => !r.error);
for (const b of new Set(bad.map((r) => r.error))) console.log(`error ×${bad.filter((r) => r.error === b).length}: ${b}`);
const med = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN; };
const rank = (l: number[]) => { const o = l.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]); const r = Array<number>(l.length); o.forEach(([, i], k) => (r[i] = k)); return r; };
const corr = (a: number[], b: number[]) => { const m = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length, [p, q] = [m(a), m(b)]; const s = (f: (i: number) => number) => a.reduce((x, _, i) => x + f(i), 0); return s((i) => (a[i]! - p) * (b[i]! - q)) / Math.sqrt(s((i) => (a[i]! - p) ** 2) * s((i) => (b[i]! - q) ** 2)); };
const ratio = (r: Row) => r.ours.total / r.site.total, done = (r: Row) => r.played / r.steps;
const f2 = (x: number) => x.toFixed(2);
console.log(`${rows.length} rotations; steps played ${(100 * med(rows.map(done))).toFixed(0)}% (median); ours ÷ site ${f2(med(rows.map(ratio)))}; Stagger at their Finisher ${med(rows.flatMap((r) => (r.dealt ? [r.dealt] : []))).toFixed(0)} against 320`);
for (const [name, l] of [["all", rows], ["simple", rows.filter((r) => !r.site.expert)], ["at least 95% played", rows.filter((r) => done(r) >= 0.95)]] as const) if (l.length > 2) console.log(`  ${name}: ${l.length}, ranks agree ${f2(corr(rank(l.map((r) => r.ours.total / r.site.time)), rank(l.map((r) => r.site.dps))))}, ratio median ${f2(med(l.map(ratio)))}, 10–90% ${f2([...l.map(ratio)].sort((a, b) => a - b)[Math.floor(l.length * 0.1)]!)}–${f2([...l.map(ratio)].sort((a, b) => a - b)[Math.floor(l.length * 0.9)]!)}`);
const fours = new Map<string, Row[]>();
for (const r of rows) { const k = [...r.names].sort().join("+"); fours.set(k, [...(fours.get(k) ?? []), r]); }
const best = [...fours].map(([k, l]) => { const b = [...l].sort((x, y) => y.site.dps - x.site.dps)[0]!; return { k, l, b }; }).sort((x, y) => y.b.site.dps - x.b.site.dps);
const ourRank = rank(best.map(({ b }) => -b.ours.total / b.site.time));
console.log(`\nThe ${best.length} teams (the site's best rotation of each): ranks agree ${f2(corr(rank(best.map(({ b }) => b.site.dps)), rank(best.map(({ b }) => b.ours.total / b.site.time))))}`);
best.forEach(({ k, l, b }, i) => console.log(`${String(i + 1).padStart(3)} → ${String(ourRank[i]! + 1).padStart(2)}  ${(b.site.dps / 1000).toFixed(0).padStart(4)}k ours ${(b.ours.total / b.site.time / 1000).toFixed(0).padStart(4)}k ×${f2(ratio(b))} (all ${l.length}: ×${f2(med(l.map(ratio)))}) steps ${b.played}/${b.steps}${b.site.expert ? " expert" : ""} ${b.names.map((n, j) => `${n} ×${f2(b.ours.dmg[j]! / b.site.dmg[j]!)}`).join(", ")}  [${k}]`));
console.log("\nBy operator: ours ÷ site, the median over rotations at least 90% played (all), their mean share on the site");
const ops = [...new Set(rows.flatMap((r) => r.names))];
for (const o of ops.sort()) { const l = rows.filter((r) => r.names.includes(o)), g = l.filter((r) => done(r) >= 0.9); const q = (x: Row) => x.ours.dmg[x.names.indexOf(o)]! / x.site.dmg[x.names.indexOf(o)]!; console.log(`  ${o.padEnd(14)} ×${f2(med(g.map(q)))} of ${String(g.length).padStart(3)} (×${f2(med(l.map(q)))} of ${String(l.length).padStart(3)})  share ${(100 * l.reduce((a, r) => a + r.site.dmg[r.names.indexOf(o)]! / r.site.total, 0) / l.length).toFixed(0)}%`); }
console.log("\nSteps that didn't play, a rotation");
const drops = new Map<string, number>();
for (const r of rows) for (const d of r.dropped) drops.set(`${d.who} ${d.word}`, (drops.get(`${d.who} ${d.word}`) ?? 0) + 1);
for (const [k, n] of [...drops].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`  ${String(n).padStart(4)} ${k} (${rows.filter((r) => r.dropped.some((d) => `${d.who} ${d.word}` === k)).length} of the ${rows.filter((r) => r.names.includes(k.split(" ").slice(0, k.startsWith("Last") || k.startsWith("Zhuang") ? 2 : 1).join(" "))).length} with them)`);
