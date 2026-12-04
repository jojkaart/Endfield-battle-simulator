// The logged crits no landing takes (lostfacts.ts LOST lines), broken down: per operator, landing kind (a status
// event's, a trigger's own hit, a cast's hit, a pinned one) and frame offset from the logged hit, and which of them a
// trigger on crits of the team listens to (its `on` but the crit, and its `by`: landing.ts critMatters' test), by
// trigger. The lost-crits task (round 25): which LOST lines can move a verdict at all.
//
//   node scripts/probes/crits/lost-crits.ts [--ids a,b] [-v]
//
// -v prints every LOST crit with its kind, offset and listeners. Development logs only (devFixtures).

import { loadGameData } from "@efsim/data";
import { causeMatches, effectiveKit, eventMatches, FPS, kitHitEntries, parseReactionEvent, type BattleEvent, type KitHit, type LandedHit, type OperatorKit } from "@efsim/engine";
import { devFixtures, logBuffReplay, lostFacts } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
if (args.includes("--help")) {
  process.stdout.write("node scripts/probes/crits/lost-crits.ts [--ids a,b] [-v]: the LOST crits by operator, landing kind, offset and the triggers on crits that hear them\n");
  process.exit(0);
}
const verbose = args.includes("-v");
const idsAt = args.indexOf("--ids");
const ids = idsAt >= 0 ? (args[idsAt + 1] ?? "").split(",") : undefined;
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;

const count = new Map<string, number>();
const add = (k: string, n = 1) => count.set(k, (count.get(k) ?? 0) + n);
let total = 0;
let heard = 0;
const perLog: string[] = [];

/** The triggers on crits of the team that would hear this landing's crit (critMatters' test, plus its crit). */
function listeners(kits: readonly OperatorKit[], l: LandedHit, status: boolean, kitHit: KitHit | undefined): string[] {
  const e: BattleEvent | null = status
    ? ({ type: "status", frame: l.frame, operator: l.operator, event: { kind: "burst", frame: l.frame, operator: l.operator, element: l.element }, fromKind: "none", crit: { element: l.element } } as unknown as BattleEvent)
    : kitHit
      ? ({ type: "hit", frame: l.frame, operator: l.operator, skillId: l.skillId, kind: kitHit.damageType, element: kitHit.reaction?.element ?? kitHit.element, finalStrike: kitHit.finalStrike ?? false, finisher: false, controlled: false, crit: true, ...(kitHit.reaction ? { reaction: true } : {}) } as unknown as BattleEvent)
      : null;
  if (!e) return [];
  return kits.flatMap((k) => k.triggers.filter((t) => t.on.event === "hit" && t.on.crit !== undefined && eventMatches(t.on, e, k.operator, {}) && causeMatches(t.by, e, k.operator, t.on)).map((t) => `${name(k.operator)}:${t.id}`));
}

for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  const { replay } = logBuffReplay(data, fx);
  const kits = fx.team.flatMap((b) => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  const hitOf = new Map(kits.flatMap((k) => kitHitEntries(k).map((x): [string, KitHit] => [`${k.operator}|${x.skillId}|${x.hit.id}`, x.hit])));
  let mine = 0;
  for (const x of lostFacts(fx, replay)) {
    if (x.fact !== "crit") continue;
    const h = x.hit;
    const status = parseReactionEvent(h.event) !== null;
    const l = (status ? replay.statusLanding(h) : replay.landing(h)) as LandedHit;
    const kind = status ? "status" : l.ref !== undefined ? "pinned" : l.fired ? "trigger" : l.cast !== undefined ? "cast" : "other";
    const away = x.landing - Math.round((h.t * FPS) / 1000);
    const bucket = Math.abs(away) <= 1 ? "±1 (another key or both)" : Math.abs(away) <= 4 ? "2–4" : Math.abs(away) <= 8 ? "5–8" : Math.abs(away) <= 16 ? "9–16" : ">16";
    const hear = listeners(kits, l, status, hitOf.get(`${l.operator}|${l.skillId}|${l.hitId}`));
    total++;
    mine++;
    add(`operator ${name(h.operator)}`);
    add(`kind ${kind}`);
    add(`offset ${bucket}`);
    add(`source ${x.source}`);
    if (hear.length) {
      heard++;
      add(`heard operator ${name(h.operator)} ${kind}`);
      for (const t of hear) add(`heard by ${t}`);
    }
    if (verbose) process.stdout.write(`${short} ${(h.t / 1000).toFixed(2)} ${name(h.operator)} ${h.event} ${kind} ${away > 0 ? "+" : ""}${away}f ${x.source}${l.fired ? ` fired ${l.fired.trigger}` : ""}${hear.length ? ` heard: ${hear.join(", ")}` : ""}\n`);
  }
  perLog.push(`${short} ${mine}`);
}

process.stdout.write(`LOST crits: ${total} in ${perLog.filter((x) => !x.endsWith(" 0")).length} logs; heard by a trigger on crits: ${heard}\n`);
for (const prefix of ["operator", "kind", "offset", "source", "heard operator", "heard by"]) {
  process.stdout.write(`\n${prefix}:\n`);
  const rows = [...count].filter(([k]) => k.startsWith(`${prefix} `));
  for (const [k, n] of rows.sort((a, b) => b[1] - a[1])) process.stdout.write(`  ${String(n).padStart(5)}  ${k.slice(prefix.length + 1)}\n`);
}
process.stdout.write(`\nper log: ${perLog.join(", ")}\n`);
process.stdout.write("EFSIM-DONE lost-crits pass\n");
