// Round 102: how long a combo icon lives. Every logged combo press of the development logs against its operator's newest
// icon before it: the world frames from the icon's opening to the press less its 6 s (engine COMBO_WINDOW_FRAMES),
// signed (below 0 the press came while it was up), at the placed start and at the press's own cast event, by what fell
// inside the icon's life (stops, break holds, hidden holds, pauses) and by what opened it.
// Run: node scripts/probes/timing/icon-life.ts --from <file.jsonl> [--list]
//      the rows are shut-icons.ts's (--out, a replay per log); --list each press near its icon's end
// Fights read per target are left out. What a press leaves of its icon was `--queue` and `--kept` here until round 106,
// which made a press use it up (at 93b22be5); the probe replayed the logs itself until round 150.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMBO_WINDOW_FRAMES, FPS } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import type { ShutRow } from "./shut-icons.ts";

type Lit = ShutRow & { readonly last: NonNullable<ShutRow["last"]> };

/** World frames from the end of the press's icon to the press; to `at`, from its trigger: the hidden holds, which hold the icon too, aren't among the stops that clock leaves out. */
const pastSix = (r: Lit, at = r.last.world): number => Math.round((at - COMBO_WINDOW_FRAMES - r.last.held.hidden) * 10) / 10;
const signed = (r: Lit): number => (r.last.how === "ran out" && r.last.end <= r.f ? r.last.pastEnd : pastSix(r));

/** Presses per bin of `width` frames from −60 to +60, the ones outside at the ends. */
function signedBins(xs: readonly number[], width: number): { readonly from: number; readonly n: number }[] {
  const out: { from: number; n: number }[] = [];
  for (let a = -60; a < 60; a += width) out.push({ from: a, n: xs.filter((x) => x >= a && x < a + width).length });
  return out;
}

const seconds = (f: number) => (f / FPS).toFixed(2);
const print = (s: string) => process.stdout.write(`${s}\n`);

function main(): void {
  const args = process.argv.slice(2);
  const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : undefined;
  if (!from) throw new Error("icon-life: --from <rows of shut-icons.ts --out> (see --help)");
  const rows = readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as ShutRow).filter((r) => !r.several);
  print(`${new Set(rows.map((r) => r.log)).size} logs, ${rows.length} combo presses`);
  const fresh = rows.filter((r): r is Lit => r.last !== undefined && !r.last.used);
  const line = (what: string, xs: readonly number[]) => print(`  ${what.padEnd(46)} n ${String(xs.length).padStart(4)} | ${signedBins(xs, 5).map((b) => String(b.n).padStart(3)).join("")} | past 60: ${xs.filter((x) => x > 60).length}`);
  const of = (what: string, which: (r: Lit) => boolean) => line(what, fresh.filter(which).map(signed));
  print(`  world frames from the opening to the press less ${COMBO_WINDOW_FRAMES}, bins of 5 from −60 to +60 (the 13th begins at 0)`);
  of("every fresh icon", () => true);
  line("  at the press's cast event", fresh.flatMap((r) => (r.last.toEvent === undefined ? [] : [pastSix(r, r.last.toEvent)])));
  of("  nothing held it", ({ last: { held: h } }) => !h.stops && !h.breaks && !h.hidden && !h.pauses);
  of("  a cast's stop inside its life", (r) => r.last.held.stops > 0);
  of("  a break's hold inside", (r) => r.last.held.breaks > 0);
  of("  a hidden hold inside", (r) => r.last.held.hidden > 0);
  of("  a pause inside", (r) => r.last.held.pauses > 0);
  for (const on of [...new Set(fresh.map((r) => r.last.on))].sort()) of(`  by ${on}`, (r) => r.last.on === on);
  if (args.includes("--list")) for (const r of fresh.filter((x) => signed(x) > -10 && signed(x) < 60).sort((a, b) => signed(a) - signed(b))) print(`    ${signed(r)} (event ${r.last.toEvent === undefined ? "-" : pastSix(r, r.last.toEvent)}) ${r.log} ${seconds(r.f)} ${r.name} opened ${seconds(r.last.f)} by ${r.last.by} (${r.last.on}) held ${JSON.stringify(r.last.held)}${r.icon === "lit" ? "" : " SHUT"}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
