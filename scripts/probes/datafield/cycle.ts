// Round 168: strict rotations that pay for themselves, for Typhoeus, Perlica, Liino and Arcane in the site's fight (docs/design/search.md
// "A strict rotation pays for itself"; docs/explained-rotations.md "Is the Corrosion worth it?").
//
//   node scripts/probes/datafield/cycle.ts search <with|without> <seed> <minutes> <out.jsonl> --teammates --touch [--starts a.jsonl,b.jsonl] [--builds <scenario.json>]
//   node scripts/probes/datafield/cycle.ts play <passes> <rotation.jsonl|site>… --teammates --touch [--builds <scenario.json>]
//
//   search     changes one or a few steps at a time (simulated annealing) and scores the DPS from the second pass's start to the
//              third's end; a pass that ends with less SP, energy, arrows or Signs (two Signs an arrow) than it began with loses
//              score and is never kept. `with`: Corrosion in every pass from the second on; `without`: never any
//   play       passes back to back: each one's DPS, what it began with and which steps couldn't start
//   --starts   the last rotation of each file beside the site's own; --builds: that scenario's builds instead of the site's
//   --pause    frames before each attack chain (default 73, what makes the fight as long as the site's)
//
// Combos fire in the order they lit (combo-queue queue). One search is mostly chance: give both kinds several seeds and the same
// minutes. The site's list: play.ts's header.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS, landedHits, shortfalls, type Build, type TimelineState } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import { modes, namesOf, playAt, settings, siteTeams, type Team } from "./play.ts";

/** The Stagger bar with which the site's Finisher comes where the site has it. */
const BAR = 340.99;
const PASSES = 3;
const HORIZON = 420;
const PS = "Typhoeus:Power Shot", LAST = "Typhoeus:Final Power Shot", SKILL = "Typhoeus:Skill", CHAIN = "Typhoeus:Final Strike";
/** Steps that only make sense together, moved as one. */
const GROUPS: Readonly<Record<string, readonly string[]>> = { VOLLEY: [SKILL, PS, PS, PS, PS, LAST], HALF: [SKILL, PS, PS, PS, PS], FIVE: [PS, PS, PS, PS, LAST] };
const WORDS = [CHAIN, CHAIN, "VOLLEY", "HALF", "FIVE", "Typhoeus:Combo", "Typhoeus:Ultimate", "Typhoeus:Finisher", "Arcane:Skill", "Arcane:Skill", "Arcane:Combo", "Arcane:Ultimate", "Arcane:Ultimate Gloompurge", "Perlica:Skill", "Perlica:Combo", "Perlica:Ultimate", "Liino:Combo", "Liino:Skill Cast", "Liino:Ultimate Cast"];

export const ungroup = (l: readonly string[]): string[] => l.flatMap((w) => GROUPS[w] ?? [w]);
export function group(l: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < l.length; ) {
    const g = Object.entries(GROUPS).find(([, steps]) => steps.every((w, k) => l[i + k] === w));
    out.push(g ? g[0] : l[i]!);
    i += g ? g[1].length : 1;
  }
  return out;
}

const damageIn = (st: TimelineState, from: number, to: number) => landedHits(st).filter((h) => h.frame >= from && h.frame < to).reduce((a, h) => a + h.exact, 0);

/** How much less a pass ends with than it began with, in points: SP and energy as they are, a Sign as 10 and an arrow as two Signs, one paying for the other. */
export function owed(from: TimelineState, to: TimelineState): number {
  const shots = (s: TimelineState) => Object.values(s.stacks).reduce((a, x) => a + 20 * (x.arrows ?? 0) + 10 * (x.signs ?? 0), 0);
  return shortfalls(from, to).filter((s) => s.what === "SP" || s.what === "energy").reduce((a, s) => a + s.start - s.end, 0) + Math.max(0, shots(from) - shots(to));
}

function main(argv: readonly string[]): void {
  const at = (n: string) => { const i = argv.indexOf(n); return i < 0 ? undefined : argv[i + 1]; };
  const team = siteTeams().filter((t) => namesOf(t).sort().join("+") === "Arcane+Liino+Perlica+Typhoeus").sort((a, b) => Number(b.DPS) - Number(a.DPS))[0];
  if (!team) throw new Error("the site's list has no rotation for Typhoeus, Perlica, Liino and Arcane");
  settings.horizon = HORIZON;
  settings.order = "queue";
  settings.quick = true;
  const builds = at("--builds");
  if (builds) settings.builds = (JSON.parse(readFileSync(builds, "utf8")) as { team: Build[] }).team;
  const pause = Number(at("--pause") ?? 73);
  const site = group(String(team.team_rotation).split(";").map((w) => w.trim()).filter((w) => w && !/Cluster/.test(w)));
  const lastOf = (f: string) => (f === "site" ? site : (JSON.parse(readFileSync(f, "utf8").trim().split("\n").at(-1)!) as { rotation: string[] }).rotation);
  const run = (steps: readonly string[]) => {
    const t: Team = { ...team, team_rotation: steps.join(";") };
    modes.set(t, true);
    return playAt(t, 0, false, BAR, pause, new Map());
  };

  if (argv[0] === "play") {
    const passes = Number(argv[1]);
    for (const f of argv.slice(2, argv.findIndex((a, i) => i > 1 && a.startsWith("--")))) {
      const l = ungroup(lastOf(f)), p = run([...Array.from({ length: passes }, () => l).flat(), l[0]!]), n = l.length;
      console.log(`${f}: ${n} steps a pass`);
      for (let k = 0; k < passes; k++) {
        const a = p.was.get(k * n), b = p.was.get((k + 1) * n);
        if (!a || !b) break;
        const missed = p.dropped.filter((d) => d.step >= k * n && d.step < (k + 1) * n).map((d) => `${d.who} ${d.word}`);
        console.log(`  pass ${k + 1}: ${Math.round((damageIn(p.st, a.frame, b.frame) / (b.frame - a.frame)) * FPS)} DPS over ${((b.frame - a.frame) / FPS).toFixed(1)} s; begins with ${Math.round(a.sp)} SP, energy ${Object.values(a.energy).map(Math.round).join("/")}; owes ${Math.round(owed(a, b))}; not played: ${missed.join(", ") || "none"}`);
      }
    }
    return;
  }
  const [mode, kind, seed, minutes, out] = argv;
  if (mode !== "search" || (kind !== "with" && kind !== "without") || !(Number(minutes) >= 0) || !out) throw new Error("search <with|without> <seed> <minutes> <out.jsonl>, or play <passes> <file>… (--help)");

  let x = 12345 + Number(seed) * 7919;
  const rnd = () => (x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]!;
  type Score = { score: number; time: number; owes: number; dropped: string[] };
  const kept = new Map<string, Score>();
  const score = (l: readonly string[]): Score => {
    const key = l.join(";"), had = kept.get(key);
    if (had) return had;
    const steps = ungroup(l), n = steps.length;
    let r: Score = { score: 0, time: 0, owes: 0, dropped: [] };
    const p = n > 0 ? run([...Array.from({ length: PASSES }, () => steps).flat(), steps[0]!]) : undefined;
    const a = p?.was.get(n), b = p?.was.get(PASSES * n);
    // Without the whole of the last pass inside the fight there is nothing to score.
    if (p && a && b && b.frame < (HORIZON - 2) * FPS) {
      const corroded = Array.from({ length: PASSES }, (_, k) => [...p.was].some(([i, s]) => i >= k * n && i < (k + 1) * n && s.enemy.statuses.some((e) => e.status === "corrosion")));
      const right = kind === "with" ? corroded.slice(1).every(Boolean) : !corroded.some(Boolean);
      const time = (b.frame - a.frame) / FPS, owes = owed(a, b);
      r = { score: right ? (damageIn(p.st, a.frame, b.frame) / time) * Math.max(0.3, 1 - Math.max(0, owes - 1) / 300) : 0, time, owes, dropped: p.dropped.filter((d) => d.step >= n).map((d) => `${d.who} ${d.word}`) };
    }
    if (kept.size > 20000) kept.clear();
    kept.set(key, r);
    return r;
  };
  const change = (l: readonly string[]): string[] => {
    const n = [...l], k = rnd(), i = Math.floor(rnd() * n.length);
    if (k < 0.3) { const [w] = n.splice(i, 1); if (w) n.splice(Math.max(0, Math.min(n.length, rnd() < 0.6 ? i + Math.round((rnd() - 0.5) * 8) : Math.floor(rnd() * n.length))), 0, w); }
    else if (k < 0.45) n.splice(i, 1);
    else if (k < 0.75) n.splice(i, 0, pick(WORDS));
    else if (k < 0.85) n[i] = pick(WORDS);
    else if (k < 0.93) n.splice(i, 0, ...pick([["Arcane:Skill", "Arcane:Combo"], ["Perlica:Combo", "Liino:Combo"], ["VOLLEY", "Typhoeus:Combo"]]));
    else { const some = n.splice(i, 2 + Math.floor(rnd() * 4)); n.splice(Math.floor(rnd() * (n.length + 1)), 0, ...some); }
    return n;
  };
  const starts = [site, ...(at("--starts")?.split(",").map(lastOf) ?? [])];
  let cur = starts.reduce((a, b) => (score(b).score > score(a).score ? b : a)), now = score(cur), top = cur, best = now;
  const T0 = Date.now(), end = Number(minutes) * 60_000;
  let tried = 0, said = 0;
  writeFileSync(out, "");
  while (Date.now() - T0 < end) {
    const f = (Date.now() - T0) / end, temperature = 0.012 * (1 - f) ** 2 + 0.0002;
    let next = change(cur);
    while (rnd() < 0.35) next = change(next);
    const r = score(next);
    tried++;
    if (r.score > 0 && (now.score === 0 || Math.log(rnd() + 1e-12) < (r.score / now.score - 1) / temperature)) { cur = next; now = r; }
    if (now.owes <= 1 && (best.owes > 1 || now.score > best.score)) { top = cur; best = now; }
    if (Date.now() - said > 60_000) {
      said = Date.now();
      appendFileSync(out, `${JSON.stringify({ min: Number(((said - T0) / 60_000).toFixed(1)), tried, now: Math.round(now.score), ...best, rotation: top })}\n`);
      if (f > 0.5 && now.score < best.score * 0.98) { cur = top; now = best; }
    }
  }
  // Steps that do nothing go out.
  for (let i = top.length - 1; i >= 0 && end > 0; i--) {
    const l = top.filter((_, k) => k !== i), r = score(l);
    if (r.owes <= 1 && r.score >= best.score) { top = l; best = r; }
  }
  appendFileSync(out, `${JSON.stringify({ done: true, kind, seed: Number(seed), tried, ...best, rotation: top })}\n`);
  console.log(`${Math.round(best.score)} DPS, ${best.time.toFixed(1)} s over ${PASSES - 1} passes, owes ${Math.round(best.owes)}\n${top.join("; ")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
