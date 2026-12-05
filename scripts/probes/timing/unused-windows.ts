// Round 48 (the round-47-combo-windows report point 4): an operator's combo windows as stretches (packages/logs
// gatesview.ts windowStretches: a run of openings and refreshes with no logged press of its combo between, the chance a
// player had), one line each: its span, its openings and refreshes, the first opening's source and the kit trigger that
// opened it (TimelineState.comboWindow `by`), the replay's reactions and inflictions at its opening frame (kind,
// element or status, operator, forced), and the next logged press of the operator's combo; then per first-opening
// source and reaction kind, the stretches and how many a press used. Round 47's scratch/unused.ts (Liino's Cosmovoice
// windows, 0 of about 35 used) was the first version. One replay per log, traced for the operator's windows.
// Run: node scripts/probes/timing/unused-windows.ts --operator <op> <fixture ids…> [--unused]
// (--unused: list only the stretches no press used; the summary counts every one). Development logs only (devFixtures);
// more than ten logs: node scripts/with-lock.ts --name unused-windows --kind single node scripts/probes/timing/unused-windows.ts …
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, fixtureData, gateRows, logBuffReplay, windowStretches, type WindowStretch } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const at = args.indexOf("--operator");
const name = at >= 0 ? args[at + 1] : undefined;
if (!name) throw new Error("unused-windows: --operator <op> (a name or an id)");
const unusedOnly = args.includes("--unused");
const ids = args.filter((a, i) => !a.startsWith("--") && i !== at + 1);
if (!ids.length) throw new Error("unused-windows: fixture ids (development logs)");

const raw = loadGameData();
const op = raw.operators[name] ? name : operatorId(raw, name);
const s = (f: number) => secondsOf(f).toFixed(2);
const summary = new Map<string, { n: number; used: number }>();
for (const { short, fx } of devFixtures({ ids })) {
  if (!fx.team.some((b) => b.operator === op)) continue;
  const data = fixtureData(raw, fx);
  const { replay } = logBuffReplay(data, fx, { trace: [`window:${op}`] });
  const log = gateRows(data, short, fx, { replay, windows: true, traced: true });
  const presses = log.rows.filter((r) => r.operator === op && r.kind === "combo").map((r) => r.frame);
  const reactionsAt = (w: WindowStretch) =>
    (replay.stateAt(w.from + 1)?.reactions ?? [])
      .filter((r) => r.frame === w.from)
      .map((r) => {
        const x = r as { kind: string; operator?: string; element?: string; status?: string; forced?: boolean };
        return `${x.kind} ${x.element ?? x.status ?? ""}${x.operator ? ` by ${raw.operators[x.operator]?.name ?? x.operator}` : ""}${x.forced ? " forced" : ""}`.replace(/ {2,}/g, " ");
      });
  const runs = windowStretches(log).filter((w) => w.operator === op);
  process.stdout.write(`${short}: ${runs.length} stretch(es), ${runs.filter((w) => w.used).length} used\n`);
  for (const w of runs) {
    const kinds = reactionsAt(w);
    const k = `${w.source} | ${kinds.map((x) => x.split(" by ")[0]).join(", ") || "no reaction"}`;
    const e = summary.get(k) ?? { n: 0, used: 0 };
    summary.set(k, { n: e.n + 1, used: e.used + (w.used ? 1 : 0) });
    if (unusedOnly && w.used) continue;
    const next = presses.find((f) => f >= w.from - 1);
    process.stdout.write(`  ${s(w.from)}–${s(w.until)} ${w.key}: ${w.windows} opening(s), ${w.source}${w.used ? ", used" : ", unused"}; at its opening: ${kinds.join("; ") || "no reaction"}; next press ${next !== undefined ? s(next) : "none"}\n`);
  }
}
process.stdout.write("\nPer first-opening source | reactions at it (stretches, used):\n");
for (const [k, v] of [...summary].sort((a, b) => b[1].n - a[1].n)) process.stdout.write(`  ${k}: ${v.n}, ${v.used} used\n`);
