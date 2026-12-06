// Probe (scripts/probes/README.md): round 39's combo-hold agent (2026-12-04), docs/open-problems.md "Liino's own
// damage error". node scripts/probes/onesided/liino-songs.ts <rows.jsonl> [--rows], the rows from `npm run -s efsim
// -- zmdlogs totals --all --json --skip several 2>/dev/null > scratch/onesided.jsonl`; reads the development logs.
// Per Cosmovoice (Liino's ultimate: one song per run of her ultimate's cast events) in the development logs: the
// controlled operator over its 15 s (its majority), its logged beats, its replay-only and log-only beat rows; then the
// beats behind Typhoeus, logged against replay-only: how many come within 1 s after her combo's cast event, within
// 0.5 s after her 5th arrow (her hit-stop), in a song with no logged beat at all. --rows: each song and row, with
// the time since Typhoeus's last logged hit.
import { readFileSync } from "node:fs";
import { loadGameData } from "@efsim/data";
import { controlSpans, devFixtures, fixtureData } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (!process.argv[2] || process.argv[2] === "--help") {
  process.stdout.write(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n") + "\n");
  process.exit(0);
}
interface Row { fight: string; group: string; side: string; t: number; share: number; key: string; operator: string; context: string }
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l) as Row).filter((r) => r.group === "development" && r.operator.includes("liino") && /ultimate_skill_soundwave|ultimate_skill (beats|first_beat|finale)/.test(r.key));
const base = loadGameData();
const tally = new Map<string, { songs: number; slots: number; logged: number; rep: number; log: number; repShare: number }>();
const sinceTy: number[] = [];
const cmp = new Map<string, { n: number; combo: number; fifth: number; emptySong: number }>();
for (const { short, fx } of devFixtures({ withAllOperators: ["Liino"] })) {
  if (fx.severalTargets) continue; // the rows leave them out (--skip several)
  const data = fixtureData(base, fx);
  const spans = controlSpans(data, fx);
  const who = (t: number) => {
    const s = spans.find((x) => x.from <= t && (x.to === null || t < x.to));
    return s ? (data.operators[s.operator]?.name ?? s.operator) : "?";
  };
  const ults = (fx.casts ?? []).filter((c) => c.operator === "chr_0035_liino" && c.skill === "chr_0035_liino_ultimate_skill").map((c) => c.t);
  // One song per run of ultimate events (the log repeats the event every ~3.3 s).
  const songs: number[] = [];
  for (const t of ults) if (!songs.some((s) => t - s < 16000)) songs.push(t);
  const beats = fx.hits.filter((h) => h.operator === "chr_0035_liino" && /ultimate_skill_soundwave/.test(h.event));
  const ty = fx.hits.filter((h) => h.operator.includes("typhoea"));
  for (const s of songs) {
    const end = s + 16000;
    const ctl = new Map<string, number>();
    for (let t = s + 2600; t < end; t += 500) ctl.set(who(t), (ctl.get(who(t)) ?? 0) + 1);
    const main = [...ctl].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "?";
    const mine = rows.filter((r) => r.fight === short && r.t >= s && r.t < end);
    const logged = beats.filter((h) => h.t >= s && h.t < end).length;
    const k = `behind ${main}`;
    const x = tally.get(k) ?? { songs: 0, slots: 0, logged: 0, rep: 0, log: 0, repShare: 0 };
    x.songs++;
    x.logged += logged;
    x.rep += mine.filter((r) => r.side === "replay").length;
    x.log += mine.filter((r) => r.side !== "replay").length;
    x.repShare += mine.filter((r) => r.side === "replay").reduce((a, r) => a + r.share, 0);
    tally.set(k, x);
    if (main === "Typhoeus") {
      const combos = (fx.casts ?? []).filter((c) => c.operator.includes("typhoea") && /combo_skill/.test(c.skill)).map((c) => c.t);
      const fifth = ty.filter((h) => /attack5/.test(h.event)).map((h) => h.t);
      const after = (xs: number[], t: number, w: number) => xs.some((a) => t >= a && t - a <= w);
      const note = (cls: string, t: number) => {
        const c = cmp.get(cls) ?? { n: 0, combo: 0, fifth: 0, emptySong: 0 };
        c.n++;
        if (after(combos, t, 1000)) c.combo++;
        if (after(fifth, t, 500)) c.fifth++;
        if (logged === 0) c.emptySong++;
        cmp.set(cls, c);
      };
      for (const h of beats.filter((b) => b.t >= s && b.t < end && who(b.t) === "Typhoeus")) note("logged", h.t);
      for (const r of mine.filter((r) => r.side === "replay" && who(r.t) === "Typhoeus")) note(`replay-only ${r.context.split(":")[0]}`, r.t);
    }
    if (process.argv.includes("--rows")) {
      process.stdout.write(`${short} song ${(s / 1000).toFixed(2)} behind ${main} (${[...ctl].map(([a, n]) => `${a} ${n}`).join(", ")}): logged beats ${logged}, replay-only ${mine.filter((r) => r.side === "replay").length}, log-only ${mine.filter((r) => r.side !== "replay").length}\n`);
      for (const r of mine) {
        const lastTy = ty.filter((h) => h.t <= r.t).at(-1);
        const d = lastTy ? r.t - lastTy.t : NaN;
        if (r.side === "replay" && who(r.t).includes("Typhoeus")) sinceTy.push(d);
        process.stdout.write(`    ${(r.t / 1000).toFixed(2)} ${r.side.padEnd(6)} ${(r.context.split(":")[0] ?? "").padEnd(12)} behind ${who(r.t)}; Typhoeus's last hit ${Number.isNaN(d) ? "-" : `${d} ms before (${lastTy?.event.replace("chr_0034_typhoea_", "")})`}\n`);
      }
    }
  }
}
process.stdout.write("per controlled operator (the song's majority): songs, logged beats, replay-only rows, log-only rows, replay-only Σ share\n");
for (const [k, x] of [...tally].sort()) process.stdout.write(`  ${k.padEnd(28)} songs ${x.songs} logged beats ${x.logged} (${(x.logged / x.songs).toFixed(1)} a song) replay-only ${x.rep} log-only ${x.log} Σ ${x.repShare.toFixed(2)}%\n`);
if (sinceTy.length) {
  const s = [...sinceTy].sort((a, b) => a - b);
  process.stdout.write(`replay-only beats behind Typhoeus: ms since her last logged hit, quartiles ${s[Math.floor(s.length / 4)]} ${s[Math.floor(s.length / 2)]} ${s[Math.floor((3 * s.length) / 4)]} (n ${s.length})\n`);
}
process.stdout.write("beats behind Typhoeus: within 1 s after her combo's cast event, within 0.5 s after her 5th arrow, in a song with no logged beat\n");
for (const [k, c] of cmp) process.stdout.write(`  ${k.padEnd(24)} n ${c.n}: after her combo ${c.combo}, after her 5th arrow ${c.fifth}, in a song with no logged beat ${c.emptySong}\n`);
