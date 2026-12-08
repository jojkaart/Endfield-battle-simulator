// Round 58 (time gates item 9): which combo presses a reading turns shut, and where they sit in their cooldown.
// Reads the measure's kept gates rows of every development log at one commit, plain against the reading (default
// combo-window-cooldown=shut), joined by GateRow.key; each press the reading turns shut is matched with the plain
// run's window stretch (gatesview.ts cooldownStretches, GateWindow.ready): the last opening before the press against
// the replay's ready frame, and the press against that frame (negative: pressed before the replay's cooldown ended).
// Needs both measures kept: `npm run measure -- --at <ref> --variant <id>=<r>` first; nothing is replayed, no lock.
// A side short of answers prints that command (round 60, the round-59-cooldowns report point 4).
// Run: node scripts/probes/timing/shut-presses.ts --from <ref> [--assume <id>=<r>] [--list]
//   --from    the measured commit whose kept answers it reads (required: any edit of packages/ moves the code key)
//   --assume  the reading to compare against the plain run (default combo-window-cooldown=shut)
//   --list    a line per turned press
// Round 58 at 38b780b: 56 turned shut (39 → 95 shut combo rows), 55 in a stretch, the last opening a median 0.93 s
// before the ready frame, 18 pressed before it. The hold-outs aren't read (keptRecords refuses them).
import { loadGameData } from "@efsim/data";
import { cooldownStretches, devFixtures, gateRowKey, keptRecords } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const valueOf = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const from = valueOf("--from");
if (!from) {
  process.stderr.write("shut-presses: --from <ref> names the measured commit (see --help)\n");
  process.exit(2);
}
const [id, reading] = (valueOf("--assume") ?? "combo-window-cooldown=shut").split("=");
if (!id || !reading) {
  process.stderr.write("shut-presses: --assume takes <id>=<reading>\n");
  process.exit(2);
}
const list = args.includes("--list");

const data = loadGameData();
const fixtures = devFixtures();
const files = fixtures.map((d) => d.file);
const plainRows = keptRecords("gates", files, {}, { from }).kept;
const plainWin = keptRecords("gateWindows", files, {}, { from }).kept;
const varRows = keptRecords("gates", files, { [id]: reading }, { from }).kept;
process.stdout.write(`kept at ${from}: plain gates ${plainRows.size}, plain windows ${plainWin.size}, ${id}=${reading} gates ${varRows.size} of ${files.length} development logs\n`);
// Round 60 (the round-59-cooldowns report point 4): a side short of answers names the measure that keeps them (a
// variant run measures the plain code too).
const keepCommand = keptCommand(from, id, reading, { plain: Math.min(plainRows.size, plainWin.size), variant: varRows.size }, files.length);
if (keepCommand) process.stdout.write(`${keepCommand}\n`);

/** The measure that keeps the answers a side lacks (the variant's measures the plain code too), or null when both are whole. */
function keptCommand(ref: string, reading: string, value: string, kept: { readonly plain: number; readonly variant: number }, total: number): string | null {
  if (kept.plain >= total && kept.variant >= total) return null;
  const variant = kept.variant < total ? ` --variant ${reading}=${value}` : "";
  return `missing answers: \`npm run measure -- --at ${ref}${variant}\` keeps them (background mode, the lock; a round's start measure can carry the variant)`;
}

const s = (f: number) => secondsOf(f).toFixed(2);
const q = (xs: readonly number[], f: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.max(0, Math.ceil(f * xs.length) - 1))] ?? NaN;
const leads: number[] = [];
const lines: string[] = [];
let turnedN = 0;
let before = 0;
let plainShut = 0;
let varShut = 0;
let reopened = 0;
for (const d of fixtures) {
  const p = plainRows.get(d.file);
  const v = varRows.get(d.file);
  if (!p || !v) continue;
  const shutKeys = (rows: typeof p) => new Set(rows.filter((r) => r.kind === "combo" && r.window === false).map((r) => r.key ?? gateRowKey(r)));
  const wasShut = shutKeys(p);
  const nowShut = shutKeys(v);
  plainShut += wasShut.size;
  varShut += nowShut.size;
  for (const k of wasShut) if (!nowShut.has(k)) reopened++;
  const stretches = cooldownStretches({ rows: p, windows: plainWin.get(d.file) ?? [] }).stretches;
  for (const r of v.filter((x) => x.kind === "combo" && x.window === false && !wasShut.has(x.key ?? gateRowKey(x)))) {
    turnedN++;
    const name = data.operators[r.operator]?.name ?? r.operator;
    const x = stretches.find((y) => y.operator === r.operator && y.pressed === r.frame);
    if (!x) {
      lines.push(`${d.short} ${s(r.frame)} ${name}: no cooldown stretch`);
      continue;
    }
    leads.push(x.ready - x.last);
    if (r.frame < x.ready) before++;
    lines.push(`${d.short} ${s(r.frame)} ${name}: last opening ${s(x.last)}, ready ${s(x.ready)} (lead ${s(x.ready - x.last)} s, press ${s(r.frame - x.ready)} s)`);
  }
}
if (list) process.stdout.write(`${lines.join("\n")}\n`);
process.stdout.write(`shut combo rows: plain ${plainShut}, ${reading} ${varShut}; turned shut ${turnedN}, opened ${reopened}\n`);
process.stdout.write(
  leads.length
    ? `in a cooldown stretch: ${leads.length} (pressed before the ready frame ${before}); the last opening before the ready frame: median ${s(q(leads, 0.5))} s, quartiles ${s(q(leads, 0.25))}, ${s(q(leads, 0.75))}, range ${s(Math.min(...leads))}–${s(Math.max(...leads))}\n`
    : "in a cooldown stretch: none\n",
);
