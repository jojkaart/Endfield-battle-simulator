// Round 164: what datafield.cc's hand-built rotations have in common, each rotation once whatever its builds:
// node scripts/probes/datafield/habits.ts [--expert] (default the simple ones)
//
// Who attacks, when the battle skills, combos and ultimates come around the Finisher, whose ultimate comes first, what
// each kind of step follows, how the fight opens.
//
// The list is datafield.cc's own and never committed (docs/data-sources.md): one GET of https://api.datafield.cc/v1/teams
// saved as scratch/datafield/teams.json, or wherever EFSIM_DATAFIELD says (an absolute path; a worktree names the main
// checkout's). Its totals are computed in its authors' sheets, not measured in the game: a difference is a lead, never a proof.
import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";
if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
const TEAMS = process.env.EFSIM_DATAFIELD ?? "scratch/datafield/teams.json";
type Team = Record<string, string | number | boolean>;
const expert = process.argv.includes("--expert");
const teams = (JSON.parse(readFileSync(TEAMS, "utf8")) as Team[]).filter((t) => String(t.team_rotation ?? "").trim() && (String(t.expert_rotation).toLowerCase() === "true") === expert);
type Kind = "FS" | "skill" | "combo" | "ult" | "finisher" | "swap" | "other";
const kind = (w: string): Kind => (/^swap/i.test(w) ? "swap" : /finisher/i.test(w) ? "finisher" : /cluster|explosion|ult basic|gloompurge|inksoul/i.test(w) ? "other" : /power shot|aerial|dive/i.test(w) ? "other" : /strike/i.test(w) ? "FS" : /^combo/i.test(w) ? "combo" : /^ultimate/i.test(w) ? "ult" : /^skill/i.test(w) ? "skill" : "other");
// One rotation a team of four, build variants of the same steps counted once.
const seen = new Map<string, { names: string[]; steps: { who: string; w: string; k: Kind }[]; time: number; n: number }>();
for (const t of teams) { const s = String(t.team_rotation); const had = seen.get(s); if (had) { had.n++; continue; } seen.set(s, { names: [1, 2, 3, 4].map((i) => String(t[`Char ${i}`])), time: Number(t.time), n: 1, steps: s.split(";").filter((x) => x.trim()).map((x) => { const [who, w] = x.split(":").map((y) => y.trim()) as [string, string]; return { who, w, k: kind(w) }; }) }); }
const rots = [...seen.values()];
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const pct = (n: number, of: number) => `${((100 * n) / of).toFixed(0)}%`;
console.log(`${teams.length} ${expert ? "expert" : "simple"} entries, ${rots.length} different rotations of ${new Set(rots.map((r) => [...r.names].sort().join("+"))).size} fours`);
const count = (r: (typeof rots)[number], k: Kind) => r.steps.filter((s) => s.k === k).length;
for (const k of ["FS", "skill", "combo", "ult", "finisher", "swap"] as const) console.log(`  ${k}: ${mean(rots.map((r) => count(r, k))).toFixed(1)} a rotation`);
console.log(`  operators who ever attack: ${[1, 2, 3, 4].map((n) => `${n}: ${rots.filter((r) => new Set(r.steps.filter((s) => s.k === "FS").map((s) => s.who)).size === n).length}`).join(", ")}`);
// Around the Finisher.
const withF = rots.filter((r) => r.steps.some((s) => s.k === "finisher"));
const f = (r: (typeof rots)[number]) => r.steps.findIndex((s) => s.k === "finisher");
console.log(`\n${withF.length} have a Finisher, at ${pct(mean(withF.map((r) => f(r) / r.steps.length)), 1)} of the steps`);
for (const k of ["FS", "skill", "combo", "ult"] as const) { const all = withF.reduce((a, r) => a + count(r, k), 0), after = withF.reduce((a, r) => a + r.steps.slice(f(r)).filter((s) => s.k === k).length, 0), near = withF.reduce((a, r) => a + r.steps.slice(Math.max(0, f(r) - 6), f(r)).filter((s) => s.k === k).length, 0); console.log(`  ${k}: ${pct(after, all)} after it, ${pct(near, all)} in the 6 steps before`); }
const ultWho = new Map<string, { before: number; after: number; first: number; n: number }>();
for (const r of withF) { const ults = r.steps.map((s, i) => ({ ...s, i })).filter((s) => s.k === "ult"); ults.forEach((u, j) => { const e = ultWho.get(u.who) ?? { before: 0, after: 0, first: 0, n: 0 }; e.n++; if (u.i < f(r)) e.before++; else e.after++; e.first += j / Math.max(1, ults.length - 1); ultWho.set(u.who, e); }); }
console.log("  ultimates by operator: before / after the Finisher, place among the team's ultimates (0 first, 1 last)");
for (const [w, e] of [...ultWho].sort((a, b) => a[1].first / a[1].n - b[1].first / b[1].n)) console.log(`    ${w.padEnd(14)} ${e.before} / ${e.after}  ${(e.first / e.n).toFixed(2)}`);
// Who gets the SP.
console.log("\nBattle skills: whose, before and after the Finisher, a rotation with them");
const names = [...new Set(rots.flatMap((r) => r.names))].sort();
for (const n of names) { const l = withF.filter((r) => r.names.includes(n)); if (l.length < 2) continue; const b = mean(l.map((r) => r.steps.slice(0, f(r)).filter((s) => s.who === n && s.k === "skill").length)), a = mean(l.map((r) => r.steps.slice(f(r)).filter((s) => s.who === n && s.k === "skill").length)), c = mean(l.map((r) => r.steps.filter((s) => s.who === n && s.k === "combo").length)), fs = mean(l.map((r) => r.steps.filter((s) => s.who === n && s.k === "FS").length)); const first = mean(l.map((r) => { const i = r.steps.findIndex((s) => s.who === n && s.k === "skill"); return i < 0 ? NaN : i; }).filter((x) => !Number.isNaN(x))); console.log(`  ${n.padEnd(14)} ${b.toFixed(1)} + ${a.toFixed(1)}  combos ${c.toFixed(1)}  Final Strikes ${fs.toFixed(1)}  first skill at step ${first.toFixed(0)}  (${l.length})`); }
// What a skill, a combo and an ultimate come right after.
const pairs = (k: Kind, by: (a: { who: string; w: string }, b: { who: string; w: string }) => string) => { const m = new Map<string, number>(); for (const r of rots) r.steps.forEach((s, i) => { if (s.k !== k || !i) return; const key = by(r.steps[i - 1]!, s); m.set(key, (m.get(key) ?? 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
for (const k of ["skill", "combo", "ult"] as const) { const l = pairs(k, (a) => kind(a.w)); const all = l.reduce((a, [, n]) => a + n, 0); console.log(`\nA ${k} comes right after: ${l.map(([x, n]) => `${x} ${pct(n, all)}`).join(", ")}`); console.log(`  ${pairs(k, (a, b) => `${a.who} ${kind(a.w)} → ${b.who}`).slice(0, 12).map(([x, n]) => `${x} ×${n}`).join("; ")}`); }
// Openings, and Final Strikes between battle skills.
const open = new Map<string, number>();
for (const r of rots) { const key = r.steps.slice(0, r.steps.findIndex((s) => s.k === "FS") < 0 ? 3 : Math.max(1, r.steps.findIndex((s) => s.k === "FS"))).map((s) => s.k).join(" "); open.set(key, (open.get(key) ?? 0) + 1); }
console.log(`\nBefore the first Final Strike: ${[...open].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x, n]) => `[${x}] ×${n}`).join(", ")}`);
const gaps: number[] = []; for (const r of withF) { let n = 0, had = false; for (const s of r.steps.slice(0, f(r))) { if (s.k === "FS") n++; if (s.k === "skill") { if (had) gaps.push(n); had = true; n = 0; } } }
console.log(`Final Strikes between two battle skills before the Finisher: ${[0, 1, 2, 3, 4].map((n) => `${n}: ${pct(gaps.filter((g) => (n === 4 ? g >= 4 : g === n)).length, gaps.length)}`).join(", ")}`);
const lastBefore = withF.map((r) => { let i = f(r) - 1, n = 0; for (; i >= 0 && r.steps[i]!.k !== "skill"; i--) if (r.steps[i]!.k === "FS") n++; return n; });
console.log(`Final Strikes since the last battle skill as the Finisher comes: ${mean(lastBefore).toFixed(1)}`);
console.log(`\nThree of the simple ones in full:`);
for (const r of [...rots].sort((a, b) => b.n - a.n).slice(0, 3)) console.log(`  ×${r.n} ${r.time.toFixed(0)} s: ${r.steps.map((s) => `${s.who}:${s.w}`).join("; ")}`);
