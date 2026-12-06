// Round 49 (statuses and stacks): every place a development log reads the enemy's Vulnerable count, against the
// replay's count there. Gilberta's ultimate field lists its Arts Susceptibility, computed once on entering from the
// Vulnerable stacks then (rate × (1 + 0.1 n) below P2, rate × (1 + 0.2 min(n + 1, 4)) from P2, rate 0.30 at level
// 12): the log's n against the replay's at her ultimate's landing (facts.enemy.vulnerable, unexpired). Crush and
// Breach consume all n stacks: their levels are the check's (`zmdlogs hits --kind crush|breach`, every one plain or a
// non-level factor at round 49), not repeated here. Never a hold-out (devFixtures). Since round 52 the check decodes a
// differing field rate itself: `zmdlogs hits <fixture> --json`, differences[].decoded (engine expr.ts decodeValue).
//
//   node scripts/probes/statuses/vulnerable-reads.ts [--all] [ids…]
//
//   --all   also print the fields that agree (default: only those that don't, each with the replay's Vulnerable and
//           physical-status events in the 25 s before it)
//   ids     only these development logs (default: every one whose team has Gilberta)
//
// Round 49: 35 fields over 21 fights, 33 agree; 4a64 65.55 s (the replay one stack over: Rossi's 57.55 s sequence 2
// placed perfect before the ring; logcasts.ts skipNeeds places it late since round 49's held-back fixes) and
// 9847 126.09 s (the replay's stacks from 101.43 s expired just before: 0.73 s of world time no hold explains).
// Replays each log (about 10 s): run it under the lock for many, `node scripts/with-lock.ts --name vreads --kind
// single node scripts/probes/statuses/vulnerable-reads.ts`. Ends with `EFSIM-DONE vulnerable-reads pass`.

import { loadGameData, operatorId } from "@efsim/data";
import { secondsOf } from "@efsim/engine";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const G = operatorId(data, "Gilberta");
const args = process.argv.slice(2);
const all = args.includes("--all");
const ids = args.filter((a) => !a.startsWith("--"));
const FIELD = "buff_common_affixes_vulnerable_spell";

/** The Vulnerable counts a listed rate allows at a potential (from P2, 3 and 4 both give 0.54; empty: none fits). */
function countsOf(rate: number, potential: number): number[] {
  const out: number[] = [];
  for (let n = 0; n <= 4; n++) {
    const v = potential >= 2 ? 0.3 * (1 + 0.2 * Math.min(n + 1, 4)) : 0.3 * (1 + 0.1 * n);
    if (Math.abs(v - rate) < 0.004) out.push(n);
  }
  return out;
}

let fields = 0;
let agree = 0;
for (const { short, fx } of devFixtures(ids.length ? { ids } : { withAllOperators: [G] })) {
  const potential = fx.team.find((b) => b.operator === G)?.potential ?? 0;
  const entries = new Map<number, number>();
  for (const h of fx.hits) for (const e of h.effects ?? []) if (e.buff === FIELD && e.source === G && e.since != null && !entries.has(e.since)) entries.set(e.since, e.value);
  if (!entries.size) continue;
  const r = logBuffReplay(data, fx).replay;
  const ults = r.hits.filter((h) => h.operator === G && h.skillId === `${G}_ultimate_skill`);
  for (const [since, rate] of [...entries].sort((a, b) => a[0] - b[0])) {
    const ult = ults.reduce<(typeof ults)[number] | undefined>((m, h) => (Math.abs(secondsOf(h.frame) * 1000 - since) < Math.abs(secondsOf(m?.frame ?? -1e9) * 1000 - since) ? h : m), undefined);
    const v = ult?.facts?.enemy.vulnerable;
    const replayN = ult && v && v.expiresAt > ult.frame ? v.stacks : 0;
    const logNs = countsOf(rate, potential);
    const logN = logNs.length ? logNs.join(" or ") : null;
    fields++;
    const ok = logNs.includes(replayN);
    if (ok) agree++;
    if (ok && !all) continue;
    process.stdout.write(`${ok ? "agree" : "DIFF "} ${short} P${potential} ${(since / 1000).toFixed(2)} s: listed ${rate} (n ${logN ?? "?"}), replay n ${replayN}${ult ? ` at ${secondsOf(ult.frame).toFixed(2)} s` : " (no ultimate landing)"}\n`);
    if (ok) continue;
    for (const e of r.reactions) {
      const t = secondsOf(e.frame);
      if (t < since / 1000 - 25 || t > since / 1000) continue;
      if (e.kind === "vulnerable") process.stdout.write(`      ${t.toFixed(2)} Vulnerable ${e.before} → ${e.stacks} (${data.operators[e.operator]?.name ?? e.operator})\n`);
      else if (e.kind === "physical") process.stdout.write(`      ${t.toFixed(2)} ${e.status}${e.forced ? " (forced)" : ""} (${data.operators[e.operator]?.name ?? e.operator})\n`);
    }
  }
}
process.stdout.write(`${fields} fields, ${agree} agree\nEFSIM-DONE vulnerable-reads pass\n`);
