// Accuracy round 61 (the Liino lead; kit assumption liino-soundwave-reach): which teammates each of Liino's soundwave
// heals reaches, from the log alone. Her Vocalist Stance's ticks are logged as battle-skill cast events (kit buff
// vocalist_stance `ticksLoggedAs`), and each layer of her weapon's Medicant (buff_wpn_lance_0014_damageup, one per heal
// on a teammate, 20 s each, stackingType 11) is a listed entry with its own `since` on the healed teammate's hits. Per
// tick and teammate: "gain" when an entry's since falls in [tick − 0.05 s, tick + 1.5 s], "miss" when none does but the
// teammate has hits up to 20 s later (a gain would show), "unseen" otherwise; the controlled operator at the tick from
// query.ts controlSpans. Ticks inside a Cosmovoice (20 s from her ultimate's first cast event of a run) are left out.
// --cosmovoice instead: per Cosmovoice, each teammate's distinct sinces from the cast to 18 s after it (her ultimate's
// two whole-team heals, CharacterTeamFinder at frames 80 and 513, and a heal at each of the ten beats that reaches).
// 2026-12-08 at 9ddd7e3: the controlled operator 312 of 429, the others 330 of 853; Cosmovoice: controlled mean 7.9,
// others 5.5 sinces.
//
// Usage: node scripts/probes/liino/soundwave-reach.ts [ids…] [--rows] [--cosmovoice]
//
// Development logs only (devFixtures: verified and pending; never fixtures/holdout/); the log only, no replay.

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { controlSpans, devFixtures, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const G = "buff_wpn_lance_0014_damageup";
const LI = "chr_0035_liino";
/** How long after a tick its layer's since may come (95% within 1 s; the soundwave's flight). */
const WINDOW_MS = 1500;
/** An ultimate's repeated cast events (every ~3.3 s while its song runs) within this of the first are one Cosmovoice. */
const COSMOVOICE_MS = 20000;

export interface TickRow { readonly fight: string; readonly tick: number; readonly op: string; readonly ctrl: string; readonly controlled: boolean; readonly result: "gain" | "miss" | "unseen" }

const sincesOf = (fx: LogFixture, op: string) => [...new Set(fx.hits.filter((h) => h.operator === op).flatMap((h) => h.effects.filter((e) => e.buff === G).map((e) => e.since ?? -1e9)))].sort((a, b) => a - b);

/** Her ultimate's first cast event of each run (its later events repeat while the song runs). */
export function cosmovoiceStarts(fx: LogFixture): number[] {
  const ults = (fx.casts ?? []).filter((c) => c.operator === LI && c.skill === `${LI}_ultimate_skill`);
  return ults.filter((c, i) => i === 0 || c.t - (ults[i - 1] as { t: number }).t > COSMOVOICE_MS).map((c) => c.t);
}

/** Each Vocalist tick and teammate of a fight (above). */
export function tickRows(short: string, fx: LogFixture, ctrlAt: (ms: number) => string): TickRow[] {
  const starts = cosmovoiceStarts(fx);
  const ticks = (fx.casts ?? []).filter((c) => c.operator === LI && c.skill === `${LI}_normal_skill` && !starts.some((u) => c.t >= u && c.t <= u + COSMOVOICE_MS)).map((c) => c.t);
  const out: TickRow[] = [];
  for (const { operator: op } of fx.team) {
    if (op === LI) continue;
    const hits = fx.hits.filter((h) => h.operator === op);
    const sinces = sincesOf(fx, op);
    for (const tick of ticks) {
      const ctrl = ctrlAt(tick);
      const gain = sinces.some((s) => s >= tick - 50 && s <= tick + WINDOW_MS);
      const seen = hits.some((h) => h.t > tick + WINDOW_MS && h.t < tick + 20000);
      out.push({ fight: short, tick, op, ctrl, controlled: ctrl === op, result: gain ? "gain" : seen ? "miss" : "unseen" });
    }
  }
  return out;
}

/** "gains/(gains + misses) share". */
export const tally = (rs: readonly TickRow[]) => {
  const g = rs.filter((r) => r.result === "gain").length;
  const m = rs.filter((r) => r.result === "miss").length;
  return `${g}/${g + m} ${(g / Math.max(1, g + m)).toFixed(2)}`;
};

function main() {
  const args = process.argv.slice(2);
  const ids = args.filter((a) => !a.startsWith("--"));
  const data = loadGameData();
  const fights = devFixtures({ withAllOperators: [LI], ...(ids.length ? { ids } : {}) }).filter((f) => f.fx.hits.some((h) => h.effects.some((e) => e.buff === G)));
  const ctrlOf = (fx: LogFixture) => {
    const spans = controlSpans(data, fx);
    return (ms: number) => spans.find((x) => x.from <= ms && (x.to === null || ms < x.to))?.operator ?? "?";
  };
  if (args.includes("--cosmovoice")) {
    const out = { controlled: [] as number[], other: [] as number[] };
    for (const { short, fx } of fights) {
      const ctrl = ctrlOf(fx);
      for (const t0 of cosmovoiceStarts(fx)) {
        for (const { operator: op } of fx.team) {
          if (op === LI || !fx.hits.some((h) => h.operator === op && h.t > t0 + 18000)) continue;
          const n = sincesOf(fx, op).filter((s) => s >= t0 && s <= t0 + 18000).length;
          (ctrl(t0) === op ? out.controlled : out.other).push(n);
          if (args.includes("--rows")) console.log(`${short} ${(t0 / 1000).toFixed(1)} ${op} ${ctrl(t0) === op ? "controlled" : "other"} ${n}`);
        }
      }
    }
    for (const [k, xs] of Object.entries(out)) console.log(`${k}: ${xs.length} Cosmovoices, mean ${(xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)).toFixed(2)} sinces in 18 s (2 whole-team heals + up to 10 beats)`);
    return;
  }
  const rows = fights.flatMap(({ short, fx }) => tickRows(short, fx, ctrlOf(fx)));
  if (args.includes("--rows")) for (const r of rows) console.log(JSON.stringify(r));
  console.log("per fight and teammate: the Vocalist ticks it gained a layer from (gains / gains + misses), all | controlled | not");
  for (const k of [...new Set(rows.map((r) => `${r.fight} ${r.op}`))]) {
    const rs = rows.filter((r) => `${r.fight} ${r.op}` === k);
    console.log(`  ${k.padEnd(28)} all ${tally(rs).padEnd(12)} controlled ${tally(rs.filter((r) => r.controlled)).padEnd(12)} not ${tally(rs.filter((r) => !r.controlled))}`);
  }
  console.log(`all ${tally(rows)}; controlled ${tally(rows.filter((r) => r.controlled))}; not ${tally(rows.filter((r) => !r.controlled && r.ctrl !== "?"))}; control unknown ${tally(rows.filter((r) => r.ctrl === "?"))}`);
  const byTick = new Map<string, TickRow[]>();
  for (const r of rows) byTick.set(`${r.fight} ${r.tick}`, [...(byTick.get(`${r.fight} ${r.tick}`) ?? []), r]);
  const none = [...byTick.values()].filter((rs) => rs.some((r) => r.result !== "unseen") && !rs.some((r) => r.result === "gain")).length;
  console.log(`ticks that reached no teammate who would show it: ${none} of ${byTick.size}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
