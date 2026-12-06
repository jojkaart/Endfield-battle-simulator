// The Liino reach round, 2026-11-28 (docs/open-problems.md "Liino's own damage error"; the owner: "She tends to follow
// the controlled operator, so close range attackers have an advantage there"): how often her projectiles that no press
// of hers aims land, by the controlled operator (query.ts controlSpans) and its reach (SkillTiming.reach of its basic
// attack 1: attackRangeType melee / ranged, castData castDistance in m).
//
// - Beats (Cosmovoice's song: buff ultskill_music_damage launches soundwave_projhit from Liino every 1.5 s of its
//   clock): the denominator is the log's own, not the replay's (whose song takes its beats and its end from the logged
//   beats, kit buff cosmovoice_song ticksShownByHits, and whose matching drops several-target twins). Every Cosmovoice
//   logs its ultimate's cast event at the press (or its stop's end) and again about every 3.3 s while the song runs,
//   a beat or not (1cd1, 1d91: events, no beat): every interval from one repeat event (each after the first) to the
//   next holds two beats (4bfc 147–164 s, 4d60 82–98 s: all logged), counted in [event − SLOT_MS, next − SLOT_MS),
//   at most two; the last repeat one, a beat or the finale within SLOT_MS of it (some songs log an event at the
//   finale's ms, 8915 104.88 s, others not, 4d60 99.87 s: both soundwaves, one reach). The first event's interval is left out (its press may be
//   stamped before the ultimate's stop or at its end: 9847 50.84 s, 2.7 s before the first beat; 4bfc 147.16 s, at it).
//   Several targets: a beat on each (one ms) counts once.
// - Volleys (Vocalist Stance's 10 s timer: buff normalskill_spelllnfliction_extraattack checks Liino within 20 m of
//   her target, CheckDistanceCondition, then 6 projectiles projhit_hit): the replay's volleys (one per trigger firing,
//   its timer) are due, each takes the nearest unused logged group (Liino's normal_skill_projhit_hit, 1.5 s gaps)
//   within 2.5 s, its projectiles landed (at most 6; several targets: distinct ms × value).
// Slots in an away stretch or a kill gap, before the first logged hit or within 1 s of the last are left out.
//
//   node scripts/probes/liino/reach.ts --json > scratch/liino-reach.jsonl     (about 40 s a log: a replay each, for the volleys)
//   node scripts/probes/liino/reach.ts --from scratch/liino-reach.jsonl       (the tables from those rows)
//   node scripts/probes/liino/reach.ts [ids…]                                 (some logs, the tables)
//
// Development logs only (devFixtures: verified, pending, multi-target; never fixtures/holdout/).

import { readFileSync } from "node:fs";
import { loadGameData } from "@efsim/data";
import { awayWindows, controlSpans, devFixtures, killGaps, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const L = "chr_0035_liino";
const SLOT_MS = 900;
const data = loadGameData();
const args = process.argv.slice(2);
const json = args.includes("--json");
const fromAt = args.indexOf("--from");
const ids = args.filter((a, i) => !a.startsWith("--") && i !== fromAt + 1);

const reachOf = (op: string): string => {
  const r = data.skills[`${op}_attack1`]?.timing?.reach;
  return r ? `${r.ranged ? "ranged" : "melee"} ${r.distance ?? "game"}` : "?";
};

type Slot = { log: string; what: "beat" | "volley"; t: number; ctrl: string; landed: number; of: number };
const slots: Slot[] = fromAt >= 0 ? readFileSync(args[fromAt + 1] as string, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as Slot) : [];
for (const { short, fx, dir } of fromAt >= 0 ? [] : devFixtures({ dirs: ["verified", "pending", "multi"], withAllOperators: [L], ...(ids.length ? { ids } : {}) })) {
  const spans = controlSpans(data, fx);
  const ctrl = (ms: number) => spans.find((x) => x.from <= ms && (x.to === null || ms < x.to))?.operator ?? "?";
  const away = [...awayWindows(fx), ...killGaps(fx)];
  const first = Math.min(...fx.hits.map((h) => h.t));
  const last = Math.max(...fx.hits.map((h) => h.t));
  const out = (ms: number) => ms < first || ms > last - 1000 || away.some((w) => ms > w.from && ms < w.to);
  const mine = fx.hits.filter((h) => h.operator === L);
  const beats = [...new Set(mine.filter((h) => /ultimate_skill_soundwave_projhit$/.test(h.event)).map((h) => h.t))];
  const finales = [...new Set(mine.filter((h) => /ultimate_skill_soundwave_02_projhit$/.test(h.event)).map((h) => h.t))];
  const events = (fx.casts ?? []).filter((c) => c.operator === L && c.skill === `${L}_ultimate_skill`).map((c) => c.t).sort((a, b) => a - b);
  const songs: number[][] = [];
  for (const e of events) {
    const s = songs.at(-1);
    if (s && e - (s.at(-1) as number) < 6000) s.push(e);
    else songs.push([e]);
  }
  for (const s of songs) {
    const repeats = s.slice(1);
    for (const [i, e] of repeats.entries()) {
      const next = repeats[i + 1];
      const [lo, hi, of] = next === undefined ? [e - SLOT_MS, e + SLOT_MS, 1] : [e - SLOT_MS, next - SLOT_MS, 2];
      const mid = next === undefined ? e : (e + next) / 2;
      if (out(e) || out(mid)) continue;
      // The last repeat is the song's last beat or its finale (an event at the finale's ms: 8915 104.88, 9c6e 93.67 s).
      const shown = next === undefined ? [...beats, ...finales] : beats;
      slots.push({ log: short, what: "beat", t: e, ctrl: ctrl(mid), landed: Math.min(of, shown.filter((b) => b >= lo && b <= hi).length), of });
    }
  }
  const replay = logBuffReplay(data, fx).replay;
  const firings = new Map<number, number>();
  for (const l of replay.hits) {
    if (l.operator !== L || l.hitId !== "volley") continue;
    const k = l.fired?.frame ?? l.frame;
    firings.set(k, Math.min(firings.get(k) ?? Infinity, (l.frame * 1000) / 30));
  }
  const logged = mine.filter((h) => /normal_skill_projhit_hit$/.test(h.event)).sort((a, b) => a.t - b.t);
  const groups: (typeof logged)[] = [];
  for (const h of logged) {
    const g = groups.at(-1);
    if (g && h.t - (g.at(-1) as (typeof logged)[number]).t < 1500) g.push(h);
    else groups.push([h]);
  }
  const used = new Set<number>();
  for (const t of [...firings.values()].sort((a, b) => a - b)) {
    if (out(t)) continue;
    let best = -1;
    for (const [i, g] of groups.entries()) {
      const d = Math.abs((g[0] as (typeof logged)[number]).t - t);
      if (!used.has(i) && d <= 2500 && (best < 0 || d < Math.abs(((groups[best] as typeof logged)[0] as (typeof logged)[number]).t - t))) best = i;
    }
    if (best >= 0) used.add(best);
    const g = best >= 0 ? (groups[best] as typeof logged) : [];
    const n = Math.min(6, dir === "multi" ? new Set(g.map((h) => `${h.t}|${h.value}`)).size : g.length);
    slots.push({ log: short, what: "volley", t, ctrl: ctrl(t), landed: n, of: 6 });
  }
  process.stderr.write(`${short} done\n`);
}

if (json) {
  for (const s of slots) process.stdout.write(`${JSON.stringify(s)}\n`);
} else {
  const name = (op: string) => (op === "?" ? "? (unshown)" : (data.operators[op]?.name ?? op));
  const pct = (a: number, b: number) => `${String(a).padStart(4)} / ${String(b).padStart(4)}  ${b ? ((a / b) * 100).toFixed(0).padStart(3) : "  -"}%`;
  for (const what of ["beat", "volley"] as const) {
    const of = slots.filter((s) => s.what === what);
    process.stdout.write(`\n${what}s landed / due, by the controlled operator (its reach), then each log:\n`);
    const groups = new Map<string, Slot[]>();
    for (const s of of) groups.set(`${reachOf(s.ctrl).padEnd(10)} ${name(s.ctrl)}`, [...(groups.get(`${reachOf(s.ctrl).padEnd(10)} ${name(s.ctrl)}`) ?? []), s]);
    for (const [k, ss] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      const logs = new Map<string, [number, number]>();
      for (const s of ss) {
        const e = logs.get(s.log) ?? [0, 0];
        logs.set(s.log, [e[0] + s.landed, e[1] + s.of]);
      }
      const shares = [...logs.values()].filter(([, b]) => b >= 4).map(([a, b]) => a / b).sort((a, b) => a - b);
      const spread = shares.length ? ` logs with ≥ 4 due: ${(shares[0] as number).toFixed(2)}–${(shares.at(-1) as number).toFixed(2)}, median ${(shares[Math.floor(shares.length / 2)] as number).toFixed(2)}` : "";
      process.stdout.write(`  ${k.padEnd(32)} ${pct(ss.reduce((a, s) => a + s.landed, 0), ss.reduce((a, s) => a + s.of, 0))}${spread}\n      ${[...logs].map(([log, [a, b]]) => `${log} ${a}/${b}`).join(", ")}\n`);
    }
  }
}
