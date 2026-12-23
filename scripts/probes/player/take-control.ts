// When does a player swap back after an ultimate that makes its caster the controlled operator (KitSkill.takesControl:
// Laevatain's, Yvonne's)? For every such cast of the development logs with one target: who was controlled before, the
// caster's basic attacks only the ultimate's state has (`ultimate`) and her plain ones after it, and when the log first
// shows another operator controlled again (query.ts controlSpans), from the end of her last attack of the state. Log and
// placement only, no replay. Never a hold-out (devFixtures).
//
//   node scripts/probes/player/take-control.ts [ids…]
//
// `back`: seconds from the start of her last attack of the state to the next shown operator's first attack, with that
// attack's own frames taken off (0: at once). Ends with `EFSIM-DONE take-control pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { controlSpans, devFixtures, loggedSkillInstances, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

interface Row { readonly log: string; readonly caster: string; readonly before: string; readonly cast: number; readonly own: number; readonly plain: number; readonly back: number | null; readonly to: string; readonly rest: number }

function rows(ids: readonly string[]): Row[] {
  const data = loadGameData();
  const takers = Object.values(data.kits.operators).flatMap((k) => k.skills.filter((s) => s.takesControl).map((s) => ({ operator: k.operator, skill: s.skillId })));
  const name = (op: string | undefined) => (op ? (data.operators[op]?.name ?? op) : "?");
  const out: Row[] = [];
  for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
    if (!fx.team.some((b) => takers.some((t) => t.operator === b.operator))) continue;
    const placement = placeHits(data, fx);
    const spans = controlSpans(data, fx, placement);
    const casts = loggedSkillInstances(data, fx, { placement });
    const end = Math.max(...fx.hits.map((h) => h.t));
    for (const c of casts.filter((x) => takers.some((t) => t.skill === x.skillId))) {
      const next = casts.find((x) => x.skillId === c.skillId && x.start > c.start)?.start ?? Infinity;
      const attacks = casts.filter((x) => x.operator === c.operator && x.start >= c.start && x.start < next && /attack/.test(x.skillId));
      const ofState = attacks.filter((x) => /_ult_attack/.test(x.skillId));
      const last = ofState.at(-1);
      const before = spans.filter((x) => x.from < c.start - 1).at(-1)?.operator;
      const from = last?.start ?? c.start;
      const swap = spans.find((x) => x.from > from && x.from < next && x.operator !== c.operator);
      const plain = attacks.filter((x) => !ofState.includes(x) && x.start > from && x.start < (swap?.from ?? Infinity));
      const taken = last ? ((data.skills[last.skillId]?.timing?.durationFrames ?? 0) * 1000) / FPS : 0;
      out.push({ log: short, caster: name(c.operator), before: name(before), cast: c.start / 1000, own: ofState.length, plain: plain.length, back: swap ? (swap.from - from - taken) / 1000 : null, to: name(swap?.operator), rest: (Math.min(end, next) - from) / 1000 });
    }
  }
  return out;
}

function main(): void {
  const all = rows(process.argv.slice(2).filter((a) => !a.startsWith("--")));
  const teammate = all.filter((r) => r.before !== r.caster && r.before !== "?");
  const line = (r: Row) => `${r.log} ${r.cast.toFixed(1).padStart(6)} s ${r.caster} from ${r.before.padEnd(10)} ${String(r.own).padStart(2)} attacks of the state, ${r.plain} plain after; ${r.back === null ? `nobody else shown in the ${r.rest.toFixed(1)} s left` : `back ${r.back.toFixed(2)} s to ${r.to}`}`;
  process.stdout.write(`Another operator controlled before the cast (${teammate.length}):\n${teammate.map(line).join("\n")}\n\nThe caster controlled already, or nobody shown before (${all.length - teammate.length}):\n${all.filter((r) => !teammate.includes(r)).map(line).join("\n")}\nEFSIM-DONE take-control pass\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
