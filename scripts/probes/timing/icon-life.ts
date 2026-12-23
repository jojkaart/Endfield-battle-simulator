// Round 102: how long a combo icon lives. Over the log check's replay of each development log, every logged combo press
// against its operator's newest icon before it: the world frames from the icon's opening to the press less its 6 s (engine
// COMBO_WINDOW_FRAMES), signed (below 0 the press came while it was up), at the placed start and at the press's own cast
// event; what opened it, and the stops, break holds, hidden holds and pauses inside its life.
// Run: node scripts/probes/timing/icon-life.ts --out <absolute file.jsonl> [--assume <id>=<reading>[,…]] [ids…]
//      collects (a replay per log: under the lock)
//      node scripts/probes/timing/icon-life.ts --from <file.jsonl> [--list]
//      the signed histogram, by what fell inside the icon's life and by what opened it; --list each press past 0
// The hold-outs aren't read. Fights read per target are left out of the tables. What a press leaves of its icon was
// `--queue` and `--kept` here until round 106, which made a press use it up (at 93b22be5).
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { COMBO_WINDOW_FRAMES, FPS, type WindowOpener } from "@efsim/engine";
import { devFixtures, logBuffReplay, replayHolds, worldFramesBetween } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export interface LifeRow {
  readonly log: string;
  readonly several: boolean;
  readonly operator: string;
  readonly skill: string;
  readonly frame: number;
  /** The press's own cast event, in frames, where the log has one near it. */
  readonly event?: number;
  /** The replay found its window shut. */
  readonly shut: boolean;
  /** Its newest opening before the press (none: no trigger yet) and whether an earlier press had used that icon up. */
  readonly opened?: { readonly frame: number; readonly by?: string; readonly event?: WindowOpener; readonly used: boolean };
  /** World frames from that opening to the press, less the icon's 6 s; `atEvent` to its cast event. */
  readonly signed?: number;
  readonly atEvent?: number;
  /** World frames from the replay's own end of that window to the press (a window that ran out before it). */
  readonly afterEnd?: number;
  /** Inside the icon's life, up to the press or its end: frames held by casts' stops, by a break, by hidden holds, by pauses. */
  readonly held?: { readonly stops: number; readonly breaks: number; readonly hidden: number; readonly pauses: number };
}

function collect(out: string, ids: readonly string[], assume: Readonly<Record<string, string>>): void {
  writeFileSync(out, "");
  const data = loadGameData();
  for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
    const { replay } = logBuffReplay(data, fx, { assume });

    const history = replay.windowHistory ?? [];
    const events = (fx.casts ?? []).filter((c) => /combo/.test(c.skill)).map((c) => ({ operator: c.operator, frame: (c.t * FPS) / 1000 }));
    const rows: LifeRow[] = [];
    for (const m of replay.made) {
      if (m.cast.kind !== "combo" || m.cast.teammate || m.frame < 1) continue;
      const { operator } = m.cast;
      const f = m.frame;

      const mine = history.filter((w) => (w.key === operator || w.key === `${operator}>${m.skillId}`) && w.first.frame <= f);
      const forced = (k: string) => k === "forced" || k === "ahead";
      const shut = mine.some((w) => forced(w.first.kind) && w.first.frame === f);
      const real = mine.filter((w) => !forced(w.first.kind)).at(-1);
      const opening = real ? [real.first, ...real.refreshes].filter((e) => e.frame <= f).at(-1) : undefined;
      const event = events.filter((e) => e.operator === operator && e.frame > f - 3 * FPS && e.frame < f + 2 * FPS).sort((a, b) => Math.abs(a.frame - f) - Math.abs(b.frame - f))[0]?.frame;
      const row = { log: short, several: !!fx.severalTargets, operator, skill: m.skillId, frame: f, ...(event !== undefined ? { event: Math.round(event * 10) / 10 } : {}), shut };
      if (!real || !opening) {
        rows.push(row);
        continue;
      }
      const world = (a: number, b: number) => (b >= a ? worldFramesBetween(replay, a, b) : -worldFramesBetween(replay, b, a));
      const to = Math.min(f, Math.max(opening.frame, real.end.frame));
      const heldBy = (breaks: boolean) => {
        let n = 0;
        for (let g = opening.frame; g < to; g++) {
          const scales = replay.appliedStops.filter((s) => (s.operator === "stagger-break") === breaks && s.start <= g && g < s.start + s.scales.length).map((s) => s.scales[g - s.start] as number);
          if (scales.length) n += 1 - Math.min(...scales);
        }
        return Math.round(n * 10) / 10;
      };
      const ms = 1000 / FPS;
      rows.push({
        ...row,
        opened: { frame: opening.frame, ...(opening.by !== undefined ? { by: opening.by } : {}), ...(opening.event ? { event: opening.event } : {}), used: real.press !== undefined && real.press.frame < f },
        signed: Math.round((world(opening.frame, f) - COMBO_WINDOW_FRAMES) * 10) / 10,
        ...(event !== undefined ? { atEvent: Math.round((world(opening.frame, Math.round(event)) - COMBO_WINDOW_FRAMES) * 10) / 10 } : {}),
        ...(real.end.how === "ran out" && real.end.frame <= f ? { afterEnd: Math.round(world(real.end.frame, f) * 10) / 10 } : {}),
        held: {
          stops: heldBy(false), breaks: heldBy(true),
          hidden: Math.round(replayHolds(replay).filter((h) => h.frame >= opening.frame && h.frame < to).reduce((a, h) => a + h.frames, 0) * 10) / 10,
          pauses: Math.round((fx.pauses ?? []).filter((p) => p.at >= opening.frame * ms && p.at < to * ms).reduce((a, p) => a + p.ms / ms, 0)),
        },
      });
    }
    appendFileSync(out, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
  }
}

/** Presses per bin of `width` frames from −60 to +60, the ones outside at the ends. */
export function signedBins(xs: readonly number[], width: number): { readonly from: number; readonly n: number }[] {
  const out: { from: number; n: number }[] = [];
  for (let a = -60; a < 60; a += width) out.push({ from: a, n: xs.filter((x) => x >= a && x < a + width).length });
  return out;
}

const seconds = (f: number) => (f / FPS).toFixed(2);

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const out = at("--out");
  const assume = Object.fromEntries((at("--assume") ?? "").split(",").filter(Boolean).map((x) => x.split("=") as [string, string]));
  if (out) collect(resolve(out), args.filter((a, i) => !a.startsWith("--") && !["--out", "--assume"].includes(args[i - 1] ?? "")), assume);
  const from = at("--from");
  if (!from) return;
  const data = loadGameData();
  const name = (op: string) => data.operators[op.split(">")[0] as string]?.name ?? op;
  const print = (s: string) => process.stdout.write(`${s}\n`);

  const rows = readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as LifeRow).filter((r) => !r.several);
  print(`${new Set(rows.map((r) => r.log)).size} logs, ${rows.length} combo presses`);
  // The hidden holds, which hold the window too, aren't among the applied stops the collected number leaves out.
  const ofRow = (r: LifeRow): LifeRow => ({ ...r, signed: r.afterEnd ?? Math.round(((r.signed as number) - (r.held?.hidden ?? 0)) * 10) / 10, ...(r.atEvent !== undefined ? { atEvent: Math.round((r.atEvent - (r.held?.hidden ?? 0)) * 10) / 10 } : {}) });
  const fresh = rows.filter((r) => r.opened && !r.opened.used && r.signed !== undefined).map(ofRow);
  const line = (what: string, xs: readonly LifeRow[]) => {
    const near = xs.filter((r) => Math.abs(r.signed as number) <= 60);
    print(`  ${what.padEnd(46)} n ${String(xs.length).padStart(4)} | ${signedBins(near.map((r) => r.signed as number), 5).map((b) => String(b.n).padStart(3)).join("")} | past 60: ${xs.filter((r) => (r.signed as number) > 60).length}`);
  };
  print(`  world frames from the opening to the press less ${COMBO_WINDOW_FRAMES}, bins of 5 from −60 to +60 (the 13th begins at 0)`);
  line("every fresh icon", fresh);
  line("  at the press's cast event", fresh.filter((r) => r.atEvent !== undefined).map((r) => ({ ...r, signed: r.atEvent as number })));
  const h = (r: LifeRow) => r.held as NonNullable<LifeRow["held"]>;
  line("  nothing held it", fresh.filter((r) => !h(r).stops && !h(r).breaks && !h(r).hidden && !h(r).pauses));
  line("  a cast's stop inside its life", fresh.filter((r) => h(r).stops > 0));
  line("  a break's hold inside", fresh.filter((r) => h(r).breaks > 0));
  line("  a hidden hold inside", fresh.filter((r) => h(r).hidden > 0));
  line("  a pause inside", fresh.filter((r) => h(r).pauses > 0));
  const opener = (r: LifeRow) => (r.opened?.event ? `${r.opened.event.type}${r.opened.event.kind ? ` ${r.opened.event.kind}` : ""}` : "no event");
  for (const k of [...new Set(fresh.map(opener))].sort()) line(`  by ${k}`, fresh.filter((r) => opener(r) === k));
  if (args.includes("--list")) for (const r of fresh.filter((x) => (x.signed as number) > -10 && (x.signed as number) < 60).sort((a, b) => (a.signed as number) - (b.signed as number))) print(`    ${r.signed} (event ${r.atEvent ?? "-"}, after the replay's end ${r.afterEnd ?? "-"}) ${r.log} ${seconds(r.frame)} ${name(r.operator)} opened ${seconds(r.opened!.frame)} by ${r.opened!.by ?? "?"} (${opener(r)}) held ${JSON.stringify(r.held)}${r.shut ? " SHUT" : ""}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
