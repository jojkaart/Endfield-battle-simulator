// Round 38 (2026-12-03, the slow-downs agent): Liino's one-sided share per development fight, split into her
// ultimate's beats and finale, her stance volleys and the rest (battle-skill projectiles, combo), replay-only and
// log-only apart, as % of the fight's logged total; then her beats and finale by who was controlled as they landed
// (controlSpans), by side and by the row's context (no cast, twin like, ...). docs/open-problems.md "Liino". Usage:
// node scripts/probes/onesided/liino-split.ts <rows.jsonl> [--rows], the rows from `npm run -s efsim -- zmdlogs
// totals --all --json --skip several 2>/dev/null > scratch/onesided.jsonl` (a few minutes); --rows prints each beat.
import { readFileSync } from "node:fs";
import { loadGameData } from "@efsim/data";
import { controlSpans, devFixtures, fixtureData } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const file = process.argv[2];
if (!file || file === "--help") {
  process.stdout.write(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n") + "\n");
  process.exit(file ? 0 : 1);
}
interface Row { fight: string; group: string; side: string; t: number; share: number; key: string; operator: string; context: string }
const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Row).filter((r) => r.group === "development" && r.operator.includes("liino"));
const part = (r: Row) => (/ultimate_skill/.test(r.key) ? "beats" : /projhit_hit|extraattack|volley/.test(r.key) ? "volley" : "rest");
interface Sides { rep: number; log: number }
const per = new Map<string, Record<string, Sides>>();
for (const r of rows) {
  const m = per.get(r.fight) ?? {};
  const x = (m[part(r)] ??= { rep: 0, log: 0 });
  if (r.side === "replay") x.rep += r.share;
  else x.log += r.share;
  per.set(r.fight, m);
}
const tot: Record<string, Sides> = {};
const f = (x?: Sides) => (x ? `${(x.rep + x.log).toFixed(2).padStart(6)} (+${x.rep.toFixed(2)}/${x.log.toFixed(2)})` : "     -              ");
const rep = (m: Record<string, Sides>) => Object.values(m).reduce((s, x) => s + x.rep, 0);
process.stdout.write("fight  beats/finale net (replay-only/log-only) | volleys | rest   (% of the fight's logged total)\n");
for (const [k, m] of [...per].sort((a, b) => rep(b[1]) - rep(a[1]))) {
  process.stdout.write(`${k}  ${f(m["beats"])} | ${f(m["volley"])} | ${f(m["rest"])}\n`);
  for (const [p, x] of Object.entries(m)) {
    const t = (tot[p] ??= { rep: 0, log: 0 });
    t.rep += x.rep;
    t.log += x.log;
  }
}
process.stdout.write(`sum over ${per.size} fights: beats/finale ${f(tot["beats"])}, volleys ${f(tot["volley"])}, rest ${f(tot["rest"])}\n\n`);

const beats = rows.filter((r) => part(r) === "beats");
const base = loadGameData();
const tally = new Map<string, { n: number; share: number }>();
for (const { short, fx } of devFixtures({ ids: [...new Set(beats.map((r) => r.fight))] })) {
  const data = fixtureData(base, fx);
  const spans = controlSpans(data, fx);
  for (const r of beats.filter((x) => x.fight === short)) {
    const s = spans.find((x) => x.from <= r.t && (x.to === null || r.t < x.to));
    const who = s ? (data.operators[s.operator]?.name ?? s.operator) : "?";
    const k = `${r.side} ${r.context.split(":")[0]} behind ${who}`;
    const t = tally.get(k) ?? { n: 0, share: 0 };
    tally.set(k, { n: t.n + 1, share: t.share + r.share });
    if (process.argv.includes("--rows")) process.stdout.write(`${short} ${(r.t / 1000).toFixed(2)} ${r.side} ${r.key.replace("chr_0035_liino_", "")} ${r.context.split(":")[0]} behind ${who} ${r.share}\n`);
  }
}
process.stdout.write("beats and finale by side, context and the controlled operator:\n");
for (const [k, v] of [...tally].sort((a, b) => b[1].share - a[1].share)) process.stdout.write(`  ${k}: ${v.n}, Σ ${v.share.toFixed(2)}%\n`);
