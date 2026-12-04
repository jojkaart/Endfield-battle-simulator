// The replay's frames where two operators' landings both act on the enemy's arts state (round 35, the order agent's
// lead 1: 00ae 64.83 s, Arcane's INT battle skill's Nature against Typhoeus's consuming shot): the landings in the
// replay's order, what each kit hit applies (KitHit.applies: an infliction, a consumption, a forced reaction), the hit
// kinds (a projectile: a `projhit` key; a trigger's landing: no cast), the operator ids and team slots, the logged ms
// of each, and the log's Stagger bars' order (castassembly.ts batchOrder) where they give one. A frame counts only
// where two operators' landings act there and the log puts both at one ms (or one of them is unpinned). A landing
// acts where its kit hit applies something, or where the replay's status record (BuffReplay.reactions, as `zmdlogs
// statuses` prints it) names its operator at that frame: a consumption a trigger action makes, an infliction of a
// conditional element (improvement round 40, the round-39-several-targets report point 4: fc63 84.13 s, Typhoeus's
// Power Shot consuming against Arcane's ultimate array, was missed: the shot's consumption is its trigger's, no kit
// `applies`). Such a landing's applications read `recorded <kind> <element|status>`.
// Run (a replay per log, a few minutes):
// node scripts/with-lock.ts --name batch-interactions node scripts/probes/order/batch-interactions.ts [--ids a,b] [--json]
import { loadGameData } from "@efsim/data";
import { effectiveKit, secondsOf } from "@efsim/engine";
import { batchOrder, devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const argv = process.argv.slice(2);
const ids = argv.includes("--ids") ? (argv[argv.indexOf("--ids") + 1] ?? "").split(",") : undefined;
const json = argv.includes("--json");

/** Every hit object in a kit with its applications, by `skill|hit` and by `hit` (a trigger's hits: their trigger's skill). */
function appliesOf(kit: unknown): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const walk = (x: unknown, skill: string | undefined): void => {
    if (Array.isArray(x)) return x.forEach((y) => walk(y, skill));
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    const s = typeof o.skillId === "string" ? o.skillId : typeof o.skill === "string" ? o.skill : skill;
    if (typeof o.id === "string" && Array.isArray(o.applies)) {
      const a = (o.applies as { kind: string; element?: string; status?: string }[]).map((p) => `${p.kind}${p.element ? ` ${p.element}` : ""}${p.status ? ` ${p.status}` : ""}`);
      if (s) out.set(`${s}|${o.id}`, a);
      if (!out.has(o.id)) out.set(o.id, a);
    }
    for (const v of Object.values(o)) walk(v, s);
  };
  walk(kit, undefined);
  return out;
}

/** The replay's status record per frame and operator, as words (`recorded consumed natural`, `recorded physical lift`). */
function recordedByFrame(reactions: readonly { readonly kind: string; readonly frame: number; readonly operator: string; readonly element?: string; readonly status?: string }[]): Map<number, Map<string, string[]>> {
  const out = new Map<number, Map<string, string[]>>();
  for (const e of reactions) {
    const m = out.get(e.frame) ?? new Map<string, string[]>();
    const words = `recorded ${e.kind}${e.element ? ` ${e.element}` : ""}${e.status ? ` ${e.status}` : ""}`;
    m.set(e.operator, [...new Set([...(m.get(e.operator) ?? []), words])]);
    out.set(e.frame, m);
  }
  return out;
}

let frames = 0;
for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  if (fx.severalTargets) continue;
  const r = logBuffReplay(data, fx).replay;
  const order = batchOrder(fx.hits);
  const slot = new Map(fx.team.map((b, i) => [b.operator, i]));
  const applies = new Map(fx.team.map((b) => [b.operator, appliesOf(effectiveKit(data, b))]));
  const byFrame = new Map<number, typeof r.hits>();
  for (const h of r.hits) if (!h.skillId.startsWith("reaction:")) byFrame.set(h.frame, [...(byFrame.get(h.frame) ?? []), h]);
  const recorded = recordedByFrame(r.reactions);
  for (const [frame, hs] of byFrame) {
    const rec = recorded.get(frame);
    const kitApplies = (h: (typeof hs)[number]) => applies.get(h.operator)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(h.operator)?.get(h.hitId) ?? [];
    const withKit = new Set(hs.filter((h) => kitApplies(h).length > 0).map((h) => h.operator));
    const acting = hs
      .map((h) => ({ h, a: kitApplies(h).length > 0 ? kitApplies(h) : withKit.has(h.operator) ? [] : (rec?.get(h.operator) ?? []) }))
      .filter((x) => x.a.length > 0);
    if (new Set(acting.map((x) => x.h.operator)).size < 2) continue;
    const logged = acting.map((x) => (x.h.ref !== undefined ? fx.hits[Number(x.h.ref)] : undefined));
    const ms = new Set(logged.filter((x) => x !== undefined).map((x) => x.t));
    if (ms.size > 1) continue;
    frames++;
    const rows = acting.map((x, i) => {
      const lh = logged[i];
      return {
        operator: data.operators[x.h.operator]?.name ?? x.h.operator,
        id: x.h.operator,
        slot: slot.get(x.h.operator) ?? -1,
        skill: x.h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, ""),
        hit: x.h.hitId,
        applies: x.a,
        logged: lh ? lh.event.replace(/^chr_\d+_[a-z0-9]+_/, "") : "unpinned",
        index: lh ? Number(x.h.ref) : null,
        projectile: lh ? /projhit/.test(lh.event) : null,
        trigger: x.h.cast === undefined,
        bars: lh ? (order.get(lh) ?? null) : null,
      };
    });
    if (json) process.stdout.write(JSON.stringify({ fixture: short, t: +secondsOf(frame).toFixed(3), ms: [...ms], landings: rows }) + "\n");
    else {
      process.stdout.write(`${short} ${secondsOf(frame).toFixed(2)} s (logged ms ${[...ms].join(", ") || "-"}):\n`);
      for (const x of rows) process.stdout.write(`    ${x.operator} (slot ${x.slot}) ${x.skill} ${x.hit} [${x.applies.join(", ")}] = ${x.logged}${x.index !== null ? ` #${x.index}` : ""}${x.projectile ? " projectile" : ""}${x.trigger ? " trigger" : ""}${x.bars !== null ? ` bars #${x.bars}` : ""}\n`);
    }
  }
  process.stderr.write(`${short} `);
}
process.stdout.write(`${json ? "" : "\n"}${frames} frames where two operators' landings at one logged ms act on the arts state\n`);
