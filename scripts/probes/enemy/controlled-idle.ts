// Usage: node scripts/probes/enemy/controlled-idle.ts [fixture id…] [--rows <file.jsonl>] | --from <file.jsonl>
//
// Round 137: how long the controlled operator does nothing in the logs. No log records a hit taken or a dodge, but an
// operator knocked down casts nothing, so its next press comes late: every stretch between the frame the kit lets the
// controlled operator act again (gatesview.ts gateRows' lock) and its next press, the same operator still controlled.
// A stretch over a second inside a Stagger can't be an enemy's hit (a Staggered enemy doesn't attack), so the rate
// there is the player's own (walking, looking); the rate outside less that one is a ceiling for hits taken, dodges and
// walking out of an attack together. Printed, first the table of docs/design/failed-dodge.md: the stretches by length
// per minute outside a Stagger and inside one, and the first less the second ± its standard error (counts n and m over
// a and b minutes: n/a - m/b ± √(n/a² + m/b²)); then the same by enemy and by operator controlled, with that difference
// at 2 s and more and, for an operator, everyone else's; how often the attack chain starts over after one. A stretch
// that touches an away stretch (the enemy gone) is left out.
//
// Development logs only, several-targets fights left out. About 3 min of one thread for all of them: under the lock
// (`node scripts/with-lock.ts --name controlled-idle --kind single node scripts/probes/enemy/controlled-idle.ts --rows
// <an absolute file>`); --from prints the tables from such a file, nothing replayed.

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS, isStaggered, type GameData } from "@efsim/engine";
import { devFixtures, fixtureData, gateRows, logBuffReplay, worldFramesBetween } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** One stretch between two of the controlled operator's own casts, from the frame its kit let it act. */
export interface IdleRow {
  readonly log: string;
  readonly enemy: string;
  readonly operator: string;
  readonly prev: string;
  readonly next: string;
  /** The frame it could act, and how many world frames later it did (the team's slow-downs in between left out). */
  readonly from: number;
  readonly idle: number;
  readonly staggered: boolean;
  /** The next cast is the chain's first attack where the previous one was a step before its last. */
  readonly restart: boolean;
  /** Another operator's press (not its own attacks) inside it. */
  readonly pressed: number;
}

/** One fight: its rows, and the frames each operator was controlled outside and inside a Stagger. */
export interface IdleFight {
  readonly log: string;
  readonly enemy: string;
  readonly rows: readonly IdleRow[];
  readonly controlled: Readonly<Record<string, readonly [number, number]>>;
}

/** The lengths (s) the tables count a stretch from. */
export const LENGTHS = [0.5, 1, 1.5, 2, 3, 4] as const;

/** Per minute the stretches at least each length. */
export function perMinute(rows: readonly Pick<IdleRow, "idle">[], frames: number): number[] {
  return LENGTHS.map((s) => (frames ? (rows.filter((r) => r.idle >= s * FPS).length * 60 * FPS) / frames : 0));
}

/**
 * How many stretches of at least `s` seconds a minute there are more outside a Stagger than inside, and the standard
 * error of that from the two counts; null without time on both sides. `frames`: controlled outside and inside.
 */
export function moreOutside(rows: readonly Pick<IdleRow, "idle" | "staggered">[], frames: readonly [number, number], s: number): readonly [number, number] | null {
  const [a, b] = [frames[0] / FPS / 60, frames[1] / FPS / 60];
  if (!a || !b) return null;
  const long = rows.filter((r) => r.idle >= s * FPS);
  const m = long.filter((r) => r.staggered).length;
  const n = long.length - m;
  return [n / a - m / b, Math.sqrt(n / a ** 2 + m / b ** 2)];
}

/** A fight's rows; `given`: its replay, where the caller has it (missed-hits.ts, beside it). */
export function idleFight(data: GameData, short: string, fx: Parameters<typeof logBuffReplay>[1], given?: ReturnType<typeof logBuffReplay>["replay"]): IdleFight {
  data = fixtureData(data, fx);
  const replay = given ?? logBuffReplay(data, fx).replay;
  const rows = gateRows(data, short, fx, { replay }).rows;
  const enemy = data.enemies[fx.enemy?.id ?? ""]?.name ?? fx.enemy?.id ?? "?";
  const away: { from: number; to: number }[] = [];
  const ts = [...new Set(fx.hits.flatMap((h) => { const l = replay.landing(h); return l && "frame" in l ? [l.frame] : []; }))].sort((a, b) => a - b);
  for (let i = 1; i < ts.length; i++) if ((ts[i] as number) - (ts[i - 1] as number) >= 5 * FPS) away.push({ from: ts[i - 1] as number, to: ts[i] as number });
  const isAway = (a: number, b: number) => away.some((w) => a < w.to && b > w.from);
  const end = ts.at(-1) ?? 0;
  const controlled: Record<string, [number, number]> = {};
  for (let f = ts[0] ?? 0; f < end; f += 5) {
    if (isAway(f, f + 1)) continue;
    const st = replay.stateAt(f);
    if (!st) continue;
    const c = (controlled[st.controlled] ??= [0, 0]);
    c[isStaggered(st, f) ? 1 : 0] += 5;
  }
  const out: IdleRow[] = [];
  for (const r of rows) {
    if (!r.lock || !r.prev || r.lock.slack < 0) continue;
    const { prev } = r;
    // After Rossi's battle skill the view's lock lies some 5 s before the cast itself: its jump goes past the frame that frees
    // her, and the lock is counted from the start the jump moved. Her last landing of it stands in, a fifth of a second late.
    const landings = replay.made.find((m) => m.cast.operator === r.operator && m.frame === prev.frame)?.cast.landings ?? [];
    const from = r.lock.frame < prev.frame ? Math.max(prev.frame, ...landings.map((l) => l.frame)) : r.lock.frame;
    if (from > r.frame) continue;
    const [a, b] = [replay.stateAt(prev.frame), replay.stateAt(r.frame)];
    if (!a || !b || a.controlled !== r.operator || b.controlled !== r.operator || replay.stateAt(from)?.controlled !== r.operator) continue;
    if (isAway(from, r.frame)) continue;
    const step = (id: string) => /_attack(\d)$/.exec(id)?.[1];
    out.push({
      log: short, enemy, operator: r.operator, prev: prev.skillId, next: r.skillId, from, idle: Math.round(worldFramesBetween(replay, from, r.frame)),
      staggered: isStaggered(replay.stateAt(from) ?? a, from),
      restart: step(prev.skillId) !== undefined && step(r.skillId) === "1" && data.skills[`${r.operator}_attack${Number(step(prev.skillId)) + 1}`] !== undefined,
      pressed: rows.filter((x) => x.operator !== r.operator && x.kind !== "basic" && x.frame > from && x.frame < r.frame).length,
    });
  }
  return { log: short, enemy, rows: out, controlled };
}

/** The tables of the fights' rows. */
export function tables(data: GameData, fights: readonly IdleFight[]): string[] {
  const lines: string[] = [];
  const all = fights.flatMap((f) => f.rows);
  const more = (rows: readonly IdleRow[], frames: readonly [number, number], s: number) => moreOutside(rows, frames, s)?.map((x) => x.toFixed(2)).join(" ± ") ?? "-";
  const line = (label: string, rows: readonly IdleRow[], frames: readonly [number, number], others = "") => {
    const out = rows.filter((r) => !r.staggered);
    const cell = (xs: number[]) => xs.map((x) => x.toFixed(2).padStart(6)).join("");
    lines.push(`${label.padEnd(30)} outside ${(frames[0] / FPS / 60).toFixed(1).padStart(5)} min${cell(perMinute(out, frames[0]))}   inside ${(frames[1] / FPS / 60).toFixed(1).padStart(5)} min${cell(perMinute(rows.filter((r) => r.staggered), frames[1]))}   2 s: ${more(rows, frames, 2)}${others}`);
  };
  const sum = (fs: readonly IdleFight[], op?: string): [number, number] => {
    const s: [number, number] = [0, 0];
    for (const f of fs) for (const [o, [a, b]] of Object.entries(f.controlled)) if (op === undefined || o === op) { s[0] += a; s[1] += b; }
    return s;
  };
  const frames = sum(fights);
  const [outside, inside] = [all.filter((r) => !r.staggered), all.filter((r) => r.staggered)].map((rows, i) => perMinute(rows, frames[i as 0 | 1])) as [number[], number[]];
  lines.push(`idle at least   outside a Stagger (${(frames[0] / FPS / 60).toFixed(0)} min)   inside (${(frames[1] / FPS / 60).toFixed(0)} min)   more outside, a minute`);
  for (const [i, s] of LENGTHS.entries()) lines.push(`${`${s} s`.padStart(13)}${(outside[i] as number).toFixed(2).padStart(29)}${(inside[i] as number).toFixed(2).padStart(18)}   ${more(all, frames, s).padStart(22)}`);
  lines.push("", `Stretches a minute of at least ${LENGTHS.join(" / ")} s, the enemy not Staggered (outside) and Staggered (inside), and how many more of 2 s outside`);
  line(`all ${fights.length} fights`, all, frames);
  for (const e of [...new Set(fights.map((f) => f.enemy))].sort()) line(e, all.filter((r) => r.enemy === e), sum(fights.filter((f) => f.enemy === e)));
  lines.push("by operator controlled");
  for (const o of [...new Set(all.map((r) => r.operator))].sort()) line(data.operators[o]?.name ?? o, all.filter((r) => r.operator === o), sum(fights, o), `, everyone else ${more(all.filter((r) => r.operator !== o), sum(fights).map((x, i) => x - sum(fights, o)[i as 0 | 1]) as [number, number], 2)}`);
  const mid = all.filter((r) => /_attack\d$/.test(r.next) && data.skills[r.prev.replace(/_attack(\d)$/, (_, n: string) => `_attack${Number(n) + 1}`)] !== undefined && /_attack\d$/.test(r.prev));
  for (const s of [0, ...LENGTHS]) {
    const xs = mid.filter((r) => r.idle >= s * FPS);
    lines.push(`attack → attack with at least ${s} s between: ${xs.length}, the chain started over in ${xs.filter((r) => r.restart).length}`);
  }
  return lines;
}

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const at = (o: string) => (argv.includes(o) ? argv[argv.indexOf(o) + 1] : undefined);
  const [rowsFile, from] = [at("--rows"), at("--from")];
  const ids = argv.filter((a, i) => !a.startsWith("--") && !["--rows", "--from"].includes(argv[i - 1] ?? ""));
  const fights: IdleFight[] = [];
  if (from) for (const l of readFileSync(from, "utf8").split("\n")) if (l) fights.push(JSON.parse(l) as IdleFight);
  if (rowsFile) writeFileSync(rowsFile, "");
  if (!from) {
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {}).filter((d) => d.dir !== "multi")) {
      const f = idleFight(data, short, fx);
      fights.push(f);
      process.stderr.write(`${short} ${f.enemy}: ${f.rows.length} stretches\n`);
      if (rowsFile) appendFileSync(rowsFile, `${JSON.stringify(f)}\n`);
    }
  }
  process.stdout.write(`${tables(data, fights).join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
