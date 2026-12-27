// Do our combo cooldowns end when the game's do (round 95)? For each combo cooldown of the development logs, how much
// sooner the next press says it ended, by likelihood under combo-window-cooldown `shut`: the icon comes up at the first
// trigger past the cooldown's end less L, and is pressed at the ordinary icons' rate in world time; a combo without an
// icon almost never is. Then the same by whether a teammate's stop lies around the FIRST press (where the log's
// placement, not the cooldown, can be late), and by the press's own cast event: the log writes it as the combo's own
// stop ends, so an event sooner after the placed start than that operator's usual lag says the press was placed late.
// Wulfgard (his ultimate resets the combo), Typhoeus (her Signs) and a first press that sets no cooldown of its window's
// combo (Zhuang Fangyi's Empyrean one: KitSkill.cooldownGroupSets) are left out, Tower 25 (a rate of its own:
// tower25-rate.ts) is apart.
// The edge itself (round 146): the share of triggers followed by a press within 1.5 s, by the trigger's time against our
// cooldown's end; a cooldown that ends where ours does jumps there from none to the ordinary icons' share.
// Run: node scripts/probes/timing/cooldown-ends.ts place <absolute out.jsonl>
//        the placement's stops and combo casts, a line per development log (no replay, about 1 min)
//      node scripts/probes/timing/cooldown-ends.ts report <rows.jsonl> <placed.jsonl> [--cases]
//        rows: cooldown-triggers.ts's; --cases: each press more than 0.1 s before our end, and each trigger within a
//        second before our end or half a second after it, pressed or passed
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { framesOf, secondsOf } from "@efsim/engine";
import { devFixtures, fixtureData, passStops, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import { clockOf, episodesOf, half, type Episode } from "./cooldown-triggers-report.ts";
import type { LogRow, OpeningRow, PressRow } from "./cooldown-triggers.ts";

/** A teammate's stop as placed: its start and length in frames. */
interface Stop { readonly start: number; readonly len: number; readonly op: string; readonly kind?: string | null | undefined }
/** A placed combo cast: its start, its cast event (none: the log names none) and its first landing, in ms. */
interface Combo { readonly op: string; readonly start: number; readonly pressedAt?: number; readonly fromEvent?: true; readonly land?: number }
interface Placed { readonly log: string; readonly stops: readonly Stop[]; readonly combos: readonly Combo[] }

export interface Case {
  readonly e: Episode;
  /** The press that set the cooldown, as placed. */
  readonly first: PressRow;
  readonly opens: readonly OpeningRow[];
  readonly tower: boolean;
  readonly stops: readonly Stop[];
  readonly combo?: Combo;
  readonly w: (f: number) => number;
}

/** Frames of a logged ms (not whole). */
const msFrames = (ms: number): number => (ms * framesOf(1)) / 1000;
/** The likelihood's step and an icon's life (frames of world time), and the share of dark combos pressed a step. */
const STEP = 3;
const ICON = framesOf(6);
const BINS = ICON / STEP;
const DARK = 0.0012;

const lines = (f: string): string[] => readFileSync(f, "utf8").trim().split("\n");

/** The cases of one row file, with the ordinary icons' press rate a step (hazard); `leftOut`, the operators' names. */
export function loadCases(rowsFile: string, placedFile: string, leftOut: readonly string[] = ["Wulfgard", "Typhoeus"]): { readonly cases: Case[]; readonly rows: LogRow[]; readonly hazard: readonly number[] } {
  const rows = lines(rowsFile).map((l) => JSON.parse(l) as LogRow);
  const placed = new Map(lines(placedFile).map((l) => JSON.parse(l) as Placed).map((p) => [p.log, p]));
  const cases: Case[] = [];
  const kits = loadGameData().kits.operators;
  const setsNone = (p: PressRow) => kits[p.operator]?.skills.find((s) => s.skillId === p.skill)?.cooldownGroupSets === false;
  for (const row of rows) {
    const w = clockOf(row);
    const tower = row.keys.some((k) => k.readies.some((r) => r.source.includes("tower_025")));
    const pl = placed.get(row.log);
    for (const e of episodesOf(row)) {
      if (leftOut.includes(e.name)) continue;
      const first = row.presses.filter((p) => p.key === e.key && p.f < (e.press?.f ?? Infinity)).sort((a, b) => a.f - b.f).at(-1);
      const key = row.keys.find((x) => x.key === e.key);
      if (!first || !key || setsNone(first)) continue;
      const opens = key.openings.filter((o) => o.kind !== "forced" && o.kind !== "ahead" && o.f > first.f && o.f <= (e.press?.f ?? row.end)).sort((a, b) => a.f - b.f);
      const off = (c: Combo) => Math.abs(msFrames(c.start) - first.f);
      const combo = pl?.combos.filter((c) => c.op === first.operator).sort((a, b) => off(a) - off(b))[0];
      cases.push({ e, first, opens, tower, stops: pl?.stops.filter((s) => s.op !== first.operator) ?? [], ...(combo && off(combo) < 5 ? { combo } : {}), w });
    }
  }
  return { cases, rows, hazard: hazardOf(cases) };
}

/** The share of ordinary icons (none with a trigger just inside its cooldown) pressed in each step after they came up. */
function hazardOf(cases: readonly Case[]): number[] {
  const at = new Array<number>(BINS).fill(0), hit = new Array<number>(BINS).fill(0);
  for (const { e } of cases) {
    if (!e.fresh || (e.inside && e.wReady - e.inside.w <= ICON)) continue;
    const p = e.press ? e.press.w - e.fresh.w : Infinity, limit = Math.min(ICON, e.wEnd - e.fresh.w);
    for (let i = 0; i < BINS && i * STEP <= limit; i++) {
      at[i] = (at[i] ?? 0) + 1;
      if (p < (i + 1) * STEP) {
        hit[i] = (hit[i] ?? 0) + 1;
        break;
      }
    }
  }
  const around = (v: readonly number[], i: number) => (v[i - 1] ?? 0) + (v[i] ?? 0) + (v[i + 1] ?? 0);
  return at.map((_, i) => Math.max(0.01, around(hit, i) / Math.max(1, around(at, i))));
}

/** Log-likelihood of the case's press (or none) from world time `from` to `to`, were its cooldown over at frame `ready`. */
export function likelihood(c: Case, ready: number, hazard: readonly number[], from: number, to = Infinity): number {
  const press = c.e.press && c.e.press.w <= to ? c.e.press.w : undefined;
  const ups: { readonly a: number; b: number }[] = [];
  for (const o of c.opens) {
    if (o.f < ready) continue;
    const last = ups.at(-1);
    if (last && o.w <= last.b) last.b = o.w + ICON;
    else ups.push({ a: o.w, b: o.w + ICON });
  }
  const stop = press === undefined ? Math.min(to, c.e.wEnd) : press + STEP;
  let ll = 0;
  for (let t = from; t < stop; t += STEP) {
    const up = ups.find((x) => t >= x.a - STEP && t <= x.b);
    const h = up ? (hazard[Math.min(BINS - 1, Math.max(0, Math.floor((t - up.a) / STEP)))] ?? DARK) : DARK;
    if (press !== undefined && press < t + STEP) return ll + Math.log(h);
    ll += Math.log(1 - h);
  }
  return ll;
}

/** The likelihood were the cooldown over `late` frames sooner than ours: from 3.2 s before our end to 10 s after it. */
const lateLike = (c: Case, late: number, hazard: readonly number[]) => likelihood(c, c.e.ready - late, hazard, c.w(c.e.ready - framesOf(3.2)), c.e.wReady + framesOf(10));

/** Whether a teammate's stop lies between a second before the case's first press and its landing. */
export function touched(c: Case): boolean {
  const landing = c.combo?.land === undefined ? c.first.f + 20 : msFrames(c.combo.land);
  return c.stops.some((s) => s.start < landing && s.start + s.len > c.first.f - framesOf(1));
}
const early = (c: Case, late = 0): boolean => c.e.press !== undefined && c.e.press.f < c.e.ready - late - 3;

/** The constants tried, −1 to 3 s in frames. */
const GRID = Array.from({ length: 41 }, (_, i) => -30 + 3 * i);
export const signed = (n: number): string => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(1)}`;

/** A case that says something of its cooldown's end: its likelihood differs over GRID. */
function telling(c: Case, hazard: readonly number[]): boolean {
  const v = GRID.map((g) => lateLike(c, g, hazard));
  return Math.max(...v) - Math.min(...v) > 0.7;
}

function constants(name: string, cs: readonly Case[], hazard: readonly number[]): string {
  const ll = cs.filter((c) => telling(c, hazard)).map((c) => GRID.map((g) => lateLike(c, g, hazard) - lateLike(c, 0, hazard)));
  const sum = GRID.map((_, i) => ll.reduce((a, v) => a + (v[i] ?? 0), 0));
  const best = sum.indexOf(Math.max(...sum));
  return `${name.padEnd(32)} ${String(cs.length).padStart(4)} cooldowns, ${String(cs.filter((c) => early(c)).length).padStart(2)} of them pressed > 0.1 s before our end | ${ll.length} telling, ${ll.filter((v) => Math.max(...v) > 2).length} for another end; best constant ${secondsOf(GRID[best] ?? 0).toFixed(1)} s sooner (${signed(sum[best] ?? 0)})`;
}

/** A combo trigger against our cooldown's end (frames), and whether the combo was pressed within `within` of it, before any other trigger. */
export interface EdgeTrigger { readonly c: Case; readonly f: number; readonly d: number; readonly pressed: boolean }

/**
 * The triggers within 3 s of a case's end that say something: before the end each one, after it the first; one that
 * another trigger follows sooner than the press, or the fight's end sooner than `within`, says nothing.
 */
export function edgeTriggers(c: Case, within: number): EdgeTrigger[] {
  const at = c.opens.map((o) => o.f).filter((f, i, all) => i === 0 || f - (all[i - 1] ?? 0) > 3);
  return at.flatMap((f, i): EdgeTrigger[] => {
    const d = f - c.e.ready;
    if (Math.abs(d) >= framesOf(3) || (d >= 0 && at.slice(0, i).some((g) => g >= c.e.ready))) return [];
    const next = at[i + 1];
    const toNext = next === undefined ? Infinity : c.w(next) - c.w(f);
    const toPress = c.e.press === undefined ? Infinity : c.w(c.e.press.f) - c.w(f);
    if (toNext < Math.min(within, toPress) || (c.e.press === undefined && c.e.wEnd - c.w(f) < within)) return [];
    return [{ c, f, d, pressed: toPress <= within }];
  });
}

/** The bins' bounds, in seconds from our end. */
const EDGE_BINS = [-3, -2, -1.5, -1, -0.5, -0.3, 0, 0.3, 0.5, 1, 1.5, 2, 3];

function edgeLines(cs: readonly Case[], showCases: boolean): string[] {
  const ts = cs.flatMap((c) => edgeTriggers(c, framesOf(1.5)));
  const bins = EDGE_BINS.slice(1).map((to, i) => {
    const b = ts.filter((t) => t.d >= framesOf(EDGE_BINS[i] ?? 0) && t.d < framesOf(to));
    return `${EDGE_BINS[i]}..${to}: ${b.filter((t) => t.pressed).length}/${b.length}`;
  });
  const near = ts.filter((t) => t.d > -framesOf(1) && t.d < framesOf(0.5)).sort((a, b) => a.d - b.d);
  return [`    ${bins.join(" | ")}`, ...(showCases ? near.map((t) => `      ${signed(secondsOf(t.d)).padStart(5)} ${t.pressed ? "pressed" : "passed "} ${t.c.e.row.log} ${secondsOf(t.f).toFixed(2)} ${t.c.e.name}, first press ${secondsOf(t.c.first.f).toFixed(2)}`) : [])];
}

/** The cast event as a second clock: the press moved earlier by what its event's lag falls short of its operator's median. */
function eventLines(cs: readonly Case[], hazard: readonly number[], placedFile: string): string[] {
  const lags = new Map<string, number[]>();
  for (const l of lines(placedFile)) for (const c of (JSON.parse(l) as Placed).combos) if (c.pressedAt !== undefined && !c.fromEvent) lags.set(c.op, [...(lags.get(c.op) ?? []), msFrames(c.pressedAt - c.start)]);
  const usualLag = (op: string) => {
    const v = (lags.get(op) ?? []).sort((a, b) => a - b);
    return Math.max(framesOf(0.3), v[Math.floor(v.length / 2)] ?? 0);
  };
  const short = (c: Case) => {
    const d = c.combo?.pressedAt === undefined ? 0 : usualLag(c.first.operator) - msFrames(c.combo.pressedAt - c.combo.start);
    return d > 3 ? d : 0;
  };
  const evented = cs.filter((c) => c.combo?.pressedAt !== undefined && !c.combo.fromEvent);
  const tell = evented.filter((c) => telling(c, hazard));
  const gain = (v: readonly Case[], late: (c: Case) => number) => signed(v.reduce((a, c) => a + lateLike(c, late(c), hazard) - lateLike(c, 0, hazard), 0));
  const usual = tell.filter((c) => short(c) === 0), sooner = tell.filter((c) => short(c) > 0);
  const inHalf = (h: string) => sooner.filter((c) => half(c.e.row.log) === h);
  return [
    `events at their operator's usual lag (${usual.length}): ${[0.2, 0.4, 0.5].map((s) => `our end ${s} s sooner ${gain(usual, () => framesOf(s))}`).join(", ")}`,
    `events sooner than usual (${sooner.length}, by a mean ${secondsOf(sooner.reduce((a, c) => a + short(c), 0) / Math.max(1, sooner.length)).toFixed(2)} s), the press moved earlier by k × that:`,
    ...[-1, 0.5, 1, 1.5, 2].map((k) => `  k ${k}: ${gain(sooner, (c) => k * short(c))} (half a ${gain(inHalf("a"), (c) => k * short(c))}, half b ${gain(inHalf("b"), (c) => k * short(c))})`),
    `pressed > 0.1 s before our end, of ${evented.length} with an event: ${evented.filter((c) => early(c)).length}, moved by k = 1: ${evented.filter((c) => early(c, short(c))).length}`,
  ];
}

function place(out: string): void {
  const raw = loadGameData();
  writeFileSync(out, "");
  for (const { short, fx } of devFixtures({})) {
    const data = fixtureData(raw, fx);
    const p = placeHits(data, fx);
    const stops: Stop[] = passStops(data, fx, p).map((s) => ({ start: s.start, len: s.scales.length, op: s.operator, kind: s.kind }));
    const land = new Map<object, number>();
    for (const [h, x] of p.hits) if (x.frame !== undefined && !x.sameAs && x.cast.kind === "combo") land.set(x.cast, Math.min(h.t, land.get(x.cast) ?? Infinity));
    const combos = p.casts.filter((c) => c.kind === "combo").map((c) => ({ op: c.operator, start: c.start, pressedAt: c.pressedAt, fromEvent: c.fromEvent, land: land.get(c) }));
    appendFileSync(out, `${JSON.stringify({ log: short, stops, combos })}\n`);
  }
  console.log("EFSIM-DONE cooldown-ends pass");
}

function report(rowsFile: string, placedFile: string, showCases: boolean): void {
  const { cases, hazard } = loadCases(rowsFile, placedFile);
  const cs = cases.filter((c) => !c.tower);
  const eventFirst = (c: Case) => c.combo?.pressedAt !== undefined && msFrames(c.combo.pressedAt) < c.first.f - 3;
  const clean = cs.filter((c) => !touched(c) && !eventFirst(c));
  console.log("Outside Tower 25, by the press that set the cooldown:");
  console.log(constants("  no teammate's stop around it", clean, hazard));
  console.log(constants("  its cast event before its start", cs.filter((c) => !touched(c) && eventFirst(c)), hazard));
  console.log(constants("  a teammate's stop around it", cs.filter(touched), hazard));
  console.log(constants("Tower 25", cases.filter((c) => c.tower), hazard));
  console.log("\nTriggers pressed within 1.5 s, by their seconds from our end (minus: inside the cooldown):");
  console.log(["  no teammate's stop around the first press, nor its event before it", ...edgeLines(clean, showCases), "  a teammate's stop around it", ...edgeLines(cs.filter(touched), showCases)].join("\n"));
  const wulfgard = loadCases(rowsFile, placedFile, []).cases.filter((c) => c.e.name === "Wulfgard" && !c.tower);
  console.log(["  Wulfgard's (his own and Si's ultimate reset his combo)", ...edgeLines(wulfgard, showCases)].join("\n"));
  console.log("\nClocks and rates, no teammate's stop around the first press (log-likelihood against ours; a few triggers a frame or two before an end move it by ±10, as the constants of 1 to 3 frames show):");
  const held = (c: Case, kind: string) => c.stops.filter((s) => s.kind === kind && s.start > c.first.f && s.start < c.e.ready).reduce((a, s) => a + s.len, 0);
  const gain = (late: (c: Case) => number) => signed(clean.reduce((a, c) => a + lateLike(c, late(c), hazard) - lateLike(c, 0, hazard), 0));
  console.log(`  over sooner by ${[1, 2, 3].map((f) => `${f} frames ${gain(() => f)}`).join(", ")}`);
  for (const k of [0.05, 0.1, 0.5]) console.log(`  over sooner by ${k} × the ultimates' stops inside it ${gain((c) => k * held(c, "ultimate"))}, × the combos' ${gain((c) => k * held(c, "combo"))}`);
  for (const k of [0.03, 0.05]) console.log(`  ${k * 100}% shorter ${gain((c) => k * (c.e.ready - c.first.f))}`);
  console.log(`\nThe cast event, outside Tower 25:\n${eventLines(cs, hazard, placedFile).join("\n")}`);
  if (!showCases) return;
  console.log("\nPressed more than 0.1 s before our end:");
  for (const c of cases.filter((x) => early(x))) {
    const at = c.e.press?.f ?? 0;
    console.log(`  ${c.e.row.log} ${c.e.name} ${secondsOf(c.first.f).toFixed(2)} → ${secondsOf(at).toFixed(2)} s, ${secondsOf(c.e.ready - at).toFixed(2)} s before (${c.e.source})${c.tower ? " | Tower 25" : touched(c) ? " | a teammate's stop around the first press" : ""}`);
  }
}

function main(args: readonly string[]): void {
  const [mode, a, b] = args;
  if (mode === "place" && a) place(a);
  else if (mode === "report" && a && b) report(a, b, args.includes("--cases"));
  else throw new Error("place <out.jsonl>, or report <rows.jsonl> <placed.jsonl> [--cases]");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
