// Round 49 ("mismatched kits"): is an operator's mismatch share its kit's (wrong in every simulation of it) or a
// teammate's buff, the log's listing, one fight? Per operator, its mismatched hits (`zmdlogs hits` class "mismatch")
// over the development logs with it, each put in the first cause that fits:
//   own <owner:id>       one of its own kit buffs taken the log's way (HitRecord.counterfactuals) reads the logged
//                        value within 0.5%: its own buff's timing or value (a kit candidate when it repeats across fights)
//   teammate <owner:id>  a teammate's kit buff the log's way fits: that teammate's buff, not this kit
//   crit                 the crit flipped fits
//   stagger              Stagger the other way fits
//   listing layers ±n    none fits, the hit reads a layered ATK buff from the log's listing (`log buff <game buff>`
//                        modifiers: BuffReplay.unjudgedKitBuffs) and n layers more or fewer of it read the logged value
//                        (within 0.12 of a whole layer, the operator's ATK per ATK% from two of its hits: baseAtk): the
//                        listing's count is a log-only input (round 49: 9847's Avywenna at 63.04–64.78 s, Liino's
//                        Medicant listed 2 and 3 where the damage has 3 and 4)
//   none                 no single difference fits: the per-event lines give its ratio (logged ÷ primary reading) by fight
// then per fight the counts, and per event the "none" hits by fight with their median ratio: one event off at one ratio in
// several fights is a kit value; one fight's run is that fight's (a placement, a teammate, a stage). Since round 50
// `zmdlogs groups --operator` files the teammate and listing-layers classes before "own" (views.ts mismatchCause, the
// round-49-mismatched-kits report point 1); this probe stays the per-event, per-fight table.
// --class mismatch,fallback (round 64, the round-63-gilberta-camille report point 1: Camille's combo bias, −1.2% in
// most fights, hid in hits whose verdict was "fallback": a counterfactual, a boundary layer taken the log's way, passed
// them, while the totals and the bias count the primary reading, a layer short): the classes read (default mismatch).
// A fallback hit's cause is the counterfactual that passed it, the same classes, and each cause's line adds the counted
// ÷ logged − 1 of the hits it rescued (HitRecord.totalsPredicted against the logged value): a cause that rescues many
// hits at one ratio is a check reading the primary way wrongly, not a kit value.
//
//   node scripts/probes/kits/mismatch-causes.ts <operator>… [--fit 0.005] [--events n] [--class mismatch,fallback]
//
// Operators by name or id. Reads the hit records through hitsOf (this code's cache, scratch/hits-cache/; an uncached log
// takes ~8 s). Development logs only (devFixtures: never a hold-out). Ends with `EFSIM-DONE mismatch-causes pass`.

import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const opt = (name: string, dflt: number) => {
  const i = args.indexOf(name);
  if (i < 0) return dflt;
  const v = Number(args[i + 1]);
  args.splice(i, 2);
  return v;
};
const fit = opt("--fit", 0.005);
const topEvents = opt("--events", 12);
const classAt = args.indexOf("--class");
const classes = classAt < 0 ? ["mismatch"] : (args.splice(classAt, 2)[1] ?? "").split(",").filter(Boolean);
if (!classes.length || classes.some((c) => c !== "mismatch" && c !== "fallback")) {
  process.stderr.write("mismatch-causes: --class takes mismatch, fallback or both (comma-separated)\n");
  process.exit(2);
}
if (!args.length) {
  process.stderr.write("mismatch-causes: name at least one operator (--help)\n");
  process.exit(2);
}
const data = loadGameData();

type Cause = "own" | "teammate" | "crit" | "stagger" | "listing layers" | "none";
const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] as number;
type Rec = Awaited<ReturnType<typeof hitsOf>>[number];
const atkSum = (r: Rec) => (r.landing?.modifiers ?? []).filter((m) => m.zone === "atk").reduce((s, m) => s + m.value, 0);

/**
 * The operator's ATK per point of ATK% in one fight: the ATK zone moves by base × ΔS between two of its hits whose atk
 * modifiers sum to S (the stat panel's ATK% and flat ATK are the same on both), so base = Δzone ÷ ΔS, the median over
 * pairs of hits with different sums. (zone ÷ (1 + S), hitexport.ts layerRows' base, reads the panel's ATK% as base
 * ATK: 9847's Avywenna "implied 2.70" for a hit that one more Medicant layer gives exactly.)
 */
function baseAtk(records: readonly Rec[]): number | null {
  const pts = new Map<number, number>();
  for (const r of records) {
    const z = (r.landing?.zones as { atk?: number } | undefined)?.atk;
    if (z) pts.set(Math.round(atkSum(r) * 1e4) / 1e4, z);
  }
  const xs = [...pts].sort((a, b) => a[0] - b[0]);
  const ks: number[] = [];
  for (let i = 1; i < xs.length; i++) {
    const [s0, z0] = xs[i - 1] as [number, number];
    const [s1, z1] = xs[i] as [number, number];
    if (s1 - s0 > 1e-3) ks.push((z1 - z0) / (s1 - s0));
  }
  return ks.length ? median(ks) : null;
}

/**
 * Whether the logged value is the primary reading with a whole number of layers more or fewer of a kit buff read from
 * the log's listing (`log buff <game buff>` atk modifiers, more than one: an unjudged layered buff): "+1", "−1", …, or
 * null.
 */
function listingStep(r: Rec, base: number | null): string | null {
  const mods = (r.landing?.modifiers ?? []).filter((m) => m.kitBuff === undefined && m.zone === "atk" && m.source.startsWith("log buff "));
  const first = mods[0];
  const z = (r.landing?.zones as { atk?: number } | undefined)?.atk;
  if (!first || mods.filter((m) => m.source === first.source).length < 2 || !base || !z || !r.predicted) return null;
  const k = ((r.value / r.predicted - 1) * z) / (base * first.value);
  const n = Math.round(k);
  return n !== 0 && Math.abs(k - n) <= 0.12 ? `${n > 0 ? "+" : "−"}${Math.abs(n)} (${first.source.slice("log buff ".length)})` : null;
}

/** One cause's hits of a class: how many, and the totals' counted and the logged damage over those with a counted value. */
interface CauseCell {
  n: number;
  counted: number;
  logged: number;
}
const signed = (c: CauseCell) => (c.logged > 0 ? `${c.counted >= c.logged ? "+" : "−"}${Math.abs(100 * (c.counted / c.logged - 1)).toFixed(2)}%` : "-");

for (const name of args) {
  const op = /^chr_\d+_/.test(name) ? name : operatorId(data, name);
  const fights = devFixtures({ withAllOperators: [op] });
  const byCause = new Map<string, Map<string, CauseCell>>(classes.map((c) => [c, new Map()]));
  const byFight = new Map<string, { hits: number; mismatch: number; causes: Map<Cause, number> }>();
  const noneByEvent = new Map<string, Map<string, number[]>>();
  const perClass = new Map<string, CauseCell>(classes.map((c) => [c, { n: 0, counted: 0, logged: 0 }]));
  let total = 0;
  let mismatches = 0;
  for (const { short, file } of fights) {
    const records = (await hitsOf(() => data, file)).filter((r) => r.operator === op);
    const base = baseAtk(records);
    const f = { hits: records.length, mismatch: 0, causes: new Map<Cause, number>() };
    byFight.set(short, f);
    total += records.length;
    for (const r of records) {
      const whole = perClass.get(r.class);
      if (!whole) continue;
      mismatches++;
      f.mismatch++;
      const counted = r.totalsPredicted;
      whole.n++;
      if (counted !== undefined) (whole.counted += counted), (whole.logged += r.value);
      const fits = (r.counterfactuals ?? []).filter((c) => c.reading !== null && c.reading > 0 && Math.abs(r.value / c.reading - 1) <= fit);
      fits.sort((a, b) => Math.abs(r.value / (a.reading as number) - 1) - Math.abs(r.value / (b.reading as number) - 1));
      const first = fits[0];
      let cause: Cause;
      let key: string;
      if (first?.what === "crit flipped") (cause = "crit"), (key = "crit");
      else if (first?.what === "Stagger") (cause = "stagger"), (key = "stagger");
      else if (first) {
        const owners = first.what.split(" + ").map((w) => w.split(":")[0]);
        cause = owners.includes(op) ? "own" : "teammate";
        key = `${cause} ${first.what}`;
      } else {
        const step = listingStep(r, base);
        if (step) (cause = "listing layers"), (key = `listing layers ${step}`);
        else (cause = "none"), (key = "none");
      }
      const cells = byCause.get(r.class) as Map<string, CauseCell>;
      const cell = cells.get(key) ?? (cells.set(key, { n: 0, counted: 0, logged: 0 }).get(key) as CauseCell);
      cell.n++;
      if (counted !== undefined) (cell.counted += counted), (cell.logged += r.value);
      f.causes.set(cause, (f.causes.get(cause) ?? 0) + 1);
      if (cause === "none" && r.predicted) {
        const ev = noneByEvent.get(r.event) ?? noneByEvent.set(r.event, new Map()).get(r.event) as Map<string, number[]>;
        ev.set(short, [...(ev.get(short) ?? []), r.value / r.predicted]);
      }
    }
  }
  const label = data.operators[op]?.name ?? op;
  const what = classes.length === 1 && classes[0] === "mismatch" ? "mismatches" : `${classes.join(" or ")} hits`;
  process.stdout.write(`${label} (${op}): ${mismatches} ${what} of ${total} hits (${total ? ((mismatches / total) * 100).toFixed(1) : "-"}%) over ${fights.length} development fights\n`);
  for (const c of classes) {
    const whole = perClass.get(c) as CauseCell;
    const ratio = c === "fallback" ? `; the totals' counted ÷ logged over them ${signed(whole)}` : "";
    process.stdout.write(`  ${c} by cause (${whole.n} hits${ratio}; the first single difference that reads the logged value within ±${(fit * 100).toFixed(1)}%${c === "fallback" ? ", each with the counted ÷ logged of the hits it rescued" : ""}):\n`);
    for (const [k, cell] of [...(byCause.get(c) as Map<string, CauseCell>)].sort((a, b) => b[1].n - a[1].n)) process.stdout.write(`    ${String(cell.n).padStart(4)}  ${k}${c === "fallback" ? `  counted ÷ logged ${signed(cell)}` : ""}\n`);
  }
  process.stdout.write(`  by fight (${what} of hits; causes):\n`);
  for (const [short, f] of [...byFight].sort((a, b) => b[1].mismatch - a[1].mismatch)) {
    if (!f.mismatch) continue;
    process.stdout.write(`    ${short}  ${String(f.mismatch).padStart(4)} of ${String(f.hits).padStart(4)}  ${[...f.causes].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(", ")}\n`);
  }
  const events = [...noneByEvent].map(([ev, m]) => ({ ev, m, n: [...m.values()].reduce((s, xs) => s + xs.length, 0) })).sort((a, b) => b.n - a.n).slice(0, topEvents);
  if (events.length) process.stdout.write("  'none' by event (per fight: hits, median logged ÷ reading):\n");
  for (const { ev, m, n } of events) {
    process.stdout.write(`    ${String(n).padStart(4)}  ${ev}  ${[...m].map(([s, xs]) => `${s} ${xs.length}×${median(xs).toFixed(3)}`).join(", ")}${m.size > 1 ? "  (several fights)" : ""}\n`);
  }
}
process.stdout.write("EFSIM-DONE mismatch-causes pass\n");
