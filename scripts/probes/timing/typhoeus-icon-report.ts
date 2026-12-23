// Round 99: reads the lines typhoeus-icon.ts collected (no replay) and compares the rules for Typhoeus's combo icon with
// her logged combo presses. Two clocks for a press: `event`, the log's own cast event, the cooldown's end her previous
// event plus the cooldown (the event's lag behind the cast's first frame cancels), and `placed`, the replay's start and
// ready frame.
//   1. each rule: her presses with no icon, a teammate's newer combo cast while hers was up (the shared key fires the
//      oldest, in-game test 126), her icons that ran out unpressed, the seconds from the icon to the press (quartiles);
//   2. the same by half of the logs (cooldown-triggers-report.ts `half`; nothing is fitted, so both halves check);
//   3. every cooldown end at 8 Signs: the last Sign before it, the first after, the press;
//   4. the time she spent at 8 Signs off cooldown with no icon under `shut`, and what ended it;
//   5. the hover's own combo_trigger_combo pulses at 8 Signs.
// Run: node scripts/probes/timing/typhoeus-icon-report.ts <rows.jsonl>… [--placed] [--tolerance <s>]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMBO_WINDOW_FRAMES, FPS } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import { half, iconsOf, OPTIONS } from "./cooldown-triggers-report.ts";
import type { TyphoeusRow } from "./typhoeus-icon.ts";

const FULL = 8;
export type Clock = "event" | "placed";

/** From one of her combo presses (or the fight's start) to the next (or its end). World frames throughout. */
export interface Wait {
  readonly log: string;
  readonly from: number;
  /** The cooldown's end; the start itself before her first combo. */
  readonly end: number;
  readonly first: boolean;
  /** The replay's cooldown end was set by something other than the cast (a reset, a rate): no event clock for it. */
  readonly reset?: string;
  readonly press?: number;
  /** The press on the log's clock, seconds. */
  readonly at?: number;
  readonly stop: number;
  readonly signsAtEnd: number;
  /** Signs added at 8, and the hover's pulses at 8. */
  readonly events: readonly number[];
  readonly pulses: readonly number[];
  /** When she reaches 8 Signs and when she leaves it. */
  readonly full: readonly (readonly [number, number])[];
  /** Teammates' combos: the press and its own icon's place in the queue. */
  readonly others: readonly { readonly w: number; readonly icon: number; readonly who: string }[];
}

const worldOf = (row: TyphoeusRow): ((f: number) => number) => (f) => {
  const i = Math.max(0, f / 3), n = row.clock.length - 1, a = Math.min(n, Math.floor(i)), b = Math.min(n, a + 1);
  return i > n ? row.clock[n]! + f - n * 3 : row.clock[a]! + (i - a) * (row.clock[b]! - row.clock[a]!);
};

export function waitsOf(row: TyphoeusRow, clock: Clock): Wait[] {
  const w = worldOf(row), key = row.keys.find((k) => k.name === "Typhoeus" && !k.key.includes(">"));
  if (!key) return [];
  const event = new Map(row.events.map((e) => [e.press, e.f])), timed = row.presses.map((p, i) => ({ p, t: clock === "event" ? (event.get(i) ?? p.f) : p.f }));
  const mine = timed.filter((x) => x.p.key === key.key).sort((a, b) => a.t - b.t);
  const icons = iconsOf(row, OPTIONS.find((o) => o.name === "shut")!);
  const others = timed.filter((x) => x.p.operator !== key.operator && !x.p.key.includes(">")).map((x) => ({ w: w(x.t), icon: icons.filter((i) => i.press === x.p).at(-1), who: x.p.operator })).flatMap((x) => (x.icon ? [{ w: x.w, icon: w(x.icon.place), who: x.who }] : []));
  const opens = key.openings.filter((o) => o.kind !== "forced" && o.kind !== "ahead");
  const out: Wait[] = [];
  for (let i = -1; i < mine.length; i++) {
    const before = mine[i], press = mine[i + 1], fromF = before ? Math.max(before.p.f, before.t) : 0, stopF = press?.t ?? row.end;
    let endF = 0, reset: string | undefined;
    if (before) {
      let r: (typeof key.readies)[number] | undefined;
      for (const x of key.readies.filter((y) => y.f >= before.p.f && y.f < (press?.p.f ?? row.end)).sort((a, b) => a.f - b.f)) if (!r || x.f < r.to) r = x;
      if (!r) continue;
      if (!/^(cast|group)/.test(r.source)) reset = r.source;
      endF = clock === "placed" || reset ? r.to : before.t + (r.to - before.p.f);
      if (endF >= row.end && !press) continue;
    }
    // Her Signs are gone 35 frames into the combo: what stands before that is the previous combo's.
    const live = before ? before.p.f + 36 : 0;
    const signs = row.signs.filter((s) => s.f <= stopF), signsAt = (f: number): number => signs.filter((s) => s.f <= f).at(-1)?.n ?? 0;
    const full: [number, number][] = [];
    for (const [j, s] of signs.entries()) if (s.n >= FULL) { const a = Math.max(s.f, live), b = Math.min(signs[j + 1]?.f ?? stopF, stopF); if (b > a) full.push([w(a), w(b)]); }
    out.push({
      log: row.log, from: w(fromF), end: w(endF), first: !before, ...(reset ? { reset } : {}), ...(press ? { press: w(press.t), at: press.t / FPS } : {}), stop: w(stopF),
      signsAtEnd: signsAt(Math.max(endF, live)), full,
      events: opens.filter((o) => o.f >= live && o.f <= stopF).map((o) => w(o.f)),
      pulses: row.pulses.filter((p) => p.signs >= FULL && p.f >= live && p.f <= stopF).map((p) => w(p.f)),
      others: others.filter((o) => o.w > w(fromF) && o.w < w(stopF) - 3),
    });
  }
  return out;
}

/** A span her icon is up under a rule: from, to (world frames). */
type Span = readonly [number, number];
export interface Rule { readonly name: string; readonly spans: (x: Wait, tolerance: number, pulses: boolean) => Span[] }
/** The spans of 6 s windows opened at these moments, joined: a later opening renews the window but keeps the icon's place. */
function joined(at: readonly number[]): Span[] {
  const out: [number, number][] = [];
  for (const a of [...at].sort((p, q) => p - q)) { const last = out.at(-1); if (last && a <= last[1]) last[1] = Math.max(last[1], a + COMBO_WINDOW_FRAMES); else out.push([a, a + COMBO_WINDOW_FRAMES]); }
  return out;
}
const all = (x: Wait, pulses: boolean): number[] => [...x.events, ...(pulses ? x.pulses : [])];
export const RULES: readonly Rule[] = [
  { name: "shut", spans: (x, _t, p) => joined(all(x, p).filter((e) => e >= x.end)) },
  { name: "kept 6 s from the Sign", spans: (x, _t, p) => joined(all(x, p)).flatMap(([a, b]): Span[] => (b >= x.end ? [[Math.max(a, x.end), b]] : [])) },
  { name: "kept to the end, 6 s from there", spans: (x, _t, p) => { const e = all(x, p); return joined([...(e.some((y) => y < x.end) ? [x.end] : []), ...e.filter((y) => y >= x.end)]); } },
  { name: "kept to the end, until pressed", spans: (x, _t, p) => { const e = all(x, p); return e.length ? [[Math.max(x.end, Math.min(...e)), Infinity]] : []; } },
  { name: "up at the end if she holds 8, 6 s", spans: (x, _t, p) => joined([...(x.full.some(([a, b]) => a <= x.end && b >= x.end) ? [x.end] : []), ...all(x, p).filter((y) => y >= x.end)]) },
  { name: "up whenever she holds 8", spans: (x) => x.full.filter(([, b]) => b >= x.end).map(([a]): Span => [Math.max(a, x.end), Infinity]) },
];

interface Tally { presses: number; none: string[]; passed: string[]; ranOut: string[]; delays: number[] }
export function tally(waits: readonly Wait[], rule: Rule, pulses: boolean, tolerance: number): Tally {
  const r: Tally = { presses: 0, none: [], passed: [], ranOut: [], delays: [] };
  for (const x of waits) {
    const spans = rule.spans(x, tolerance, pulses);
    if (x.press !== undefined) {
      r.presses++;
      const own = spans.filter(([a, b]) => a <= x.press! + tolerance && b >= x.press! - tolerance).at(-1);
      if (!own) r.none.push(`${x.log} ${x.at!.toFixed(2)}`); else r.delays.push((x.press - own[0]) / FPS);
    }
    for (const [a, b] of spans) {
      if (b < x.stop - tolerance) r.ranOut.push(`${x.log} after ${((a - x.from) / FPS).toFixed(1)} s`);
      for (const o of x.others) if (o.w > a + tolerance && o.w < Math.min(b, x.stop) && o.icon > a + tolerance) r.passed.push(`${x.log} ${x.at?.toFixed(2) ?? "end"}: up ${((o.w - a) / FPS).toFixed(1)} s when ${o.who.split("_").at(-1)}'s newer one went`);
    }
  }
  return r;
}
const quartiles = (v: readonly number[]): string => { const s = [...v].sort((a, b) => a - b); return s.length ? [0, 0.25, 0.5, 0.75, 0.9, 1].map((q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]!.toFixed(1)).join(" ") : "-"; };

function main(): void {
  const args = process.argv.slice(2), files = args.filter((a) => a.endsWith(".jsonl")), at = args.indexOf("--tolerance"), clock: Clock = args.includes("--placed") ? "placed" : "event";
  if (!files.length) { console.error("typhoeus-icon-report: name the rows typhoeus-icon.ts wrote"); process.exit(2); }
  const tolerance = (at < 0 ? 0.3 : Number(args[at + 1])) * FPS, rows = files.flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l) as TyphoeusRow));
  const waits = rows.flatMap((r) => waitsOf(r, clock)), s = (f: number): string => (f / FPS).toFixed(2);
  console.log(`${rows.length} logs, ${waits.filter((x) => x.press !== undefined).length} combo presses of hers; clock ${clock}, tolerance ${tolerance / FPS} s\n`);
  console.log("1. rule | presses with no icon | newer combos past hers | icons run out | seconds from the icon to the press: least, quartiles, 90%, most");
  for (const pulses of [false, true]) for (const rule of RULES) {
    if (pulses && rule.name.startsWith("up whenever")) continue;
    const t = tally(waits, rule, pulses, tolerance);
    console.log(`${(rule.name + (pulses ? " + pulses" : "")).padEnd(46)} ${String(t.none.length).padStart(3)}/${t.presses} | ${String(t.passed.length).padStart(3)} | ${String(t.ranOut.length).padStart(3)} | ${quartiles(t.delays)}`);
    if (t.none.length && t.none.length < 12) console.log(`      no icon: ${t.none.join(", ")}`);
    if (t.passed.length) console.log(`      passed: ${t.passed.join("; ")}`);
    if (t.ranOut.length) console.log(`      ran out: ${t.ranOut.join("; ")}`);
  }
  console.log("\n2. by half: presses with no icon, newer combos past hers, icons run out");
  for (const rule of RULES) console.log(`${rule.name.padEnd(36)} ${(["a", "b"] as const).map((h) => { const xs = waits.filter((x) => half(x.log) === h), t = tally(xs, rule, false, tolerance); return `half ${h}: ${t.none.length}/${t.presses}, ${t.passed.length}, ${t.ranOut.length}`; }).join(" | ")}`);
  console.log("\n3. cooldown ends at 8 Signs, seconds from the end: the last Sign at 8 before it, the first after it, the press");
  const ends = waits.filter((x) => !x.first && x.full.some(([a, b]) => a <= x.end && b >= x.end));
  const row = (x: Wait): { lead: number; fresh: number; press: number } => ({ lead: (x.end - Math.max(...x.events.filter((e) => e < x.end), -Infinity)) / FPS, fresh: (Math.min(...x.events.filter((e) => e >= x.end), Infinity) - x.end) / FPS, press: ((x.press ?? Infinity) - x.end) / FPS });
  for (const x of ends) { const v = row(x); console.log(`  ${x.log} ${x.at?.toFixed(2).padStart(7) ?? " no more"} | ${v.lead === Infinity ? "none" : `-${v.lead.toFixed(2)}`} | ${v.fresh === Infinity ? "none" : `+${v.fresh.toFixed(2)}`} | ${v.press === Infinity ? `none in the ${s(x.stop - x.end)} s left` : v.press.toFixed(2)}${x.reset ? ` (${x.reset})` : ""}`); }
  const alone = ends.filter((x) => row(x).fresh === Infinity && x.press !== undefined).map(row);
  for (const [name, f] of [["last Sign under 6 s before the end", (l: number) => l < 6], ["6 s and more before", (l: number) => l >= 6]] as const) console.log(`  no new Sign, ${name}: ${alone.filter((v) => f(v.lead)).length} presses, ${quartiles(alone.filter((v) => f(v.lead)).map((v) => v.press))} s after the end`);
  const fresh = waits.filter((x) => x.press !== undefined && !x.full.some(([a, b]) => a <= x.end && b >= x.end && !x.first)).map((x) => (x.press! - Math.min(...x.events.filter((e) => e >= x.end), Infinity)) / FPS).filter(Number.isFinite);
  console.log(`  the ordinary icon, a Sign at 8 off cooldown: ${fresh.length} presses, ${quartiles(fresh)} s after the first such Sign`);
  console.log("\n4. at 8 Signs, off cooldown, no icon under shut: seconds a stretch lasted by what ended it");
  const dark = waits.flatMap((x) => x.full.filter(([, b]) => b > x.end).flatMap(([a, b]) => {
    const from = Math.max(a, x.end), sign = x.events.filter((e) => e >= from).at(0), to = Math.min(sign ?? Infinity, b);
    return to - from > 3 ? [{ x, d: (to - from) / FPS, how: sign !== undefined ? "a new Sign" : x.press !== undefined ? "her combo" : "the fight's end" }] : [];
  }));
  for (const how of ["her combo", "a new Sign", "the fight's end"]) { const v = dark.filter((d) => d.how === how); console.log(`  ${how}: ${v.length}, ${quartiles(v.map((d) => d.d))} s${how === "her combo" ? "" : ` (${v.map((d) => `${d.x.log} ${d.d.toFixed(1)}`).join(", ")})`}`); }
  console.log("\n5. pulses at 8 Signs, off cooldown, seconds to the press, and to the last Sign at 8 before the pulse");
  for (const x of waits) for (const p of x.pulses.filter((q) => q >= x.end - 15)) console.log(`  ${x.log}: press ${x.press === undefined ? "none" : `+${s(x.press - p)}`}; last Sign ${x.events.some((e) => e <= p) ? `-${s(p - x.events.filter((e) => e <= p).at(-1)!)}` : "none"}; cooldown's end ${s(x.end - p)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
