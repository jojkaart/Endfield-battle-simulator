// Round 99: when does Typhoeus's combo icon come up? Replays each development log with her once and writes a line a log:
// cooldown-triggers.ts's row (every combo press, icon opening and ready frame, under combo-window-cooldown `trigger`)
// and, for her, her Signs over the fight, the frames her hover's end makes combo_trigger_combo without a condition
// (floating_attack4 58 frames into its part, floating_attack5 frame 20, floating_end frame 21) with whether her cast got
// there, and each combo's own cast event in the log beside its placed start.
// typhoeus-icon-report.ts reads the lines (no replay) and compares the rules for her icon.
// Run: node scripts/probes/timing/typhoeus-icon.ts --out <absolute file.jsonl> [--half 0|1|2|3] [ids…]
//   --half  one quarter of the logs with her, so that each run ends within a minute or two without the lock
// The hold-outs aren't read.
import { appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { FPS, type GameData } from "@efsim/engine";
import { devFixtures, fixtureData, logBuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import { collectLog, worldClock, type LogRow } from "./cooldown-triggers.ts";

/** Skill frames at which her hover's end makes combo_trigger_combo, whatever her Signs (SkillData, frames of the skill). */
export const PULSES: Readonly<Record<string, readonly number[]>> = { floating_attack4: [58, 210, 359, 509, 659], floating_attack5: [20], normal_skill_floating_end: [21] };

export interface TyphoeusRow extends LogRow {
  /** Her Signs: the frame and world frame each new value starts at. */
  readonly signs: readonly { readonly f: number; readonly w: number; readonly n: number }[];
  readonly pulses: readonly { readonly f: number; readonly w: number; readonly from: string; readonly signs: number; readonly controlled: boolean }[];
  /** Every combo press: its place in `presses`, and its operator's own cast event nearest to it (frames; the log's ms). */
  readonly events: readonly { readonly press: number; readonly f: number; readonly w: number }[];
  /** Combo cast events no placed press stands beside. */
  readonly loose: readonly { readonly operator: string; readonly skill: string; readonly f: number }[];
  /** World frames at each second, for a report's own clock. */
  readonly clock: readonly number[];
}

/** One log's row, or null where its replay didn't run. */
export function collectTyphoeus(raw: GameData, log: string, fx: LogFixture): TyphoeusRow | null {
  const her = operatorId(raw, "Typhoeus");
  const row = collectLog(raw, log, fx);
  if (!row) return null;
  const { replay } = logBuffReplay(fixtureData(raw, fx), fx, { assume: { "combo-window-cooldown": "trigger", "typhoeus-combo-kept": "shut" } });
  const clock = worldClock(replay, row.end + 60 * FPS), w = (f: number): number => Math.round(clock(f) * 10) / 10;
  const signs: { f: number; w: number; n: number }[] = [], pulses: { f: number; w: number; from: string; signs: number; controlled: boolean }[] = [];
  let before: { cast: string; at: number } | undefined;
  for (let f = 0; f <= row.end; f++) {
    const st = replay.stateAt(f);
    if (!st) continue;
    const v = st.stacks[her]?.["signs"] as unknown, n = typeof v === "number" ? v : ((v as { readonly count?: number } | undefined)?.count ?? 0);
    if (signs.at(-1)?.n !== n) signs.push({ f, w: w(f), n });
    const a = st.acting[her];
    if (!a) { before = undefined; continue; }
    const skill = a.skill.replace(`${her}_`, ""), cast = `${a.skill} ${a.cast ?? a.frame}`;
    const at = f - a.frame + (a.skips ?? []).filter((x) => x.at <= f).reduce((s, x) => s + x.length, 0);
    const from = before?.cast === cast ? before.at : at - 1;
    if ((PULSES[skill] ?? []).some((p) => p > from && p <= at)) pulses.push({ f, w: w(f), from: skill, signs: n, controlled: st.controlled === her });
    before = { cast, at };
  }
  // A combo's own cast event: the operator's combo event nearest to the placed start, each used once, in time order.
  const casts = (fx.casts ?? []).filter((c) => /combo/.test(c.skill)).map((c) => ({ operator: c.operator, skill: c.skill, f: (c.t * FPS) / 1000 }));
  const events: { press: number; f: number; w: number }[] = [], used = new Set<number>();
  for (const [i, p] of row.presses.entries()) {
    const mine = casts.map((c, j) => ({ c, j, d: Math.abs(c.f - p.f) })).filter((x) => x.c.operator === p.operator && !used.has(x.j) && x.c.f > p.f - 4 * FPS && x.c.f < p.f + 3 * FPS).sort((x, y) => x.d - y.d)[0];
    if (!mine) continue;
    used.add(mine.j);
    const f = Math.round(mine.c.f * 10) / 10;
    events.push({ press: i, f, w: w(Math.max(0, Math.round(f))) });
  }
  return {
    ...row, signs, pulses, events,
    loose: casts.filter((_c, j) => !used.has(j)).map((c) => ({ ...c, f: Math.round(c.f) })),
    clock: Array.from({ length: Math.ceil(row.end / 3) + 1 }, (_x, i) => w(i * 3)),
  };
}

function main(): void {
  const args = process.argv.slice(2), valueOf = (flag: string): string | undefined => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const out = valueOf("--out"), part = valueOf("--half");
  if (!out) throw new Error("typhoeus-icon: --out <absolute file.jsonl> (see --help)");
  const ids = args.filter((a, i) => !a.startsWith("--") && !["--out", "--half"].includes(args[i - 1] ?? ""));
  const data = loadGameData();
  writeFileSync(out, "");
  const all = devFixtures({ withAllOperators: ["Typhoeus"], ...(ids.length ? { ids } : {}) });
  for (const [i, { short, fx }] of all.entries()) {
    if (part !== undefined && i % 4 !== Number(part)) continue;
    const t = performance.now(), row = collectTyphoeus(data, short, fx);
    if (row) appendFileSync(out, `${JSON.stringify(row)}\n`);
    process.stderr.write(`typhoeus-icon ${short}: ${row ? `${row.presses.length} presses` : "no replay"} (${((performance.now() - t) / 1000).toFixed(1)} s)\n`);
  }
  process.stdout.write("EFSIM-DONE typhoeus-icon pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
