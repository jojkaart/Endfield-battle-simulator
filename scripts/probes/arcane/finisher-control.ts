// Round 49 (statuses and stacks): every development log's finisher casts (skillSpecification 8) against the control
// spans (query.ts controlSpans: a basic hit with Stagger names the controlled operator). Is a finisher the controlled
// operator's? It lists the finishers by an operator the spans call a teammate, and finishers of two operators within
// 2 s (both can't be controlled). Log and placement only, no replay. Never a hold-out (devFixtures).
//
//   node scripts/probes/arcane/finisher-control.ts [ids…]
//
// Round 49 at e724d86: 99 finishers, 3 by an operator the spans call a teammate (7910 63.33 s, b6aa 46.53 s, c627
// 61.26 s: each inside a Stagger, after the spans' last basic hit with Stagger), 0 pairs. In b6aa and c627 Arcane's
// Cluster Strike lasers (Finisher path, controlled only) follow the finisher by 0.36–0.42 s: the held-back
// docs/tried/2026-12-05-control-finisher-held-back.diff reads a finisher as control evidence. Ends with
// `EFSIM-DONE finisher-control pass`.

import { loadGameData } from "@efsim/data";
import { controlSpans, devFixtures, loggedSkillInstances, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
let total = 0;
let mismatch = 0;
let pairs = 0;
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const placement = placeHits(data, fx);
  const spans = controlSpans(data, fx, placement);
  const at = (t: number) => spans.find((x) => x.from <= t && (x.to === null || t < x.to))?.operator;
  const fins = loggedSkillInstances(data, fx, { placement }).filter((i) => data.skills[i.skillId]?.timing?.specification === 8);
  for (const [k, f] of fins.entries()) {
    total++;
    const who = at(f.start);
    if (who && who !== f.operator) {
      mismatch++;
      process.stdout.write(`${short} ${(f.start / 1000).toFixed(2)} s: ${data.operators[f.operator]?.name ?? f.operator}'s finisher; the spans have ${data.operators[who]?.name ?? who} controlled\n`);
    }
    const prev = fins[k - 1];
    if (prev && prev.operator !== f.operator && f.start - prev.start < 2000) {
      pairs++;
      process.stdout.write(`${short} PAIR ${(prev.start / 1000).toFixed(2)} s ${data.operators[prev.operator]?.name ?? prev.operator} / ${(f.start / 1000).toFixed(2)} s ${data.operators[f.operator]?.name ?? f.operator}\n`);
    }
  }
}
process.stdout.write(`${total} finishers, ${mismatch} by an operator the spans call a teammate, ${pairs} pairs of two operators within 2 s\nEFSIM-DONE finisher-control pass\n`);
