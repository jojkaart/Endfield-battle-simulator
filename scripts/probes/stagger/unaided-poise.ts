// The unaided simulation's Stagger against the log's, per fight: the kit Stagger (each landing's kit `poise`, no
// attacker or enemy scalar, a break phase's ×1.5 where the fixture's stageFactors has one) the log check's replay and
// the unaided run land up to the log's first Stagger break, by class (the controlled operator's basic attacks and Final
// Strikes, a teammate's, battle skill, combo, ultimate, other: a status's or a poise-only landing's Stagger isn't
// counted), and the log's bar drops no listed Stagger and no kit Stagger of the check's explains ("unlisted": between
// two logged bars, the drop less the check's kit Stagger there, at least MIN_UNLISTED). Round 74 (B): Hard 11's three
// fights each have four unlisted drops of exactly 150 inside the ×0.1 phase (600 of the 980 bar: the boss's interrupted
// weakness, buff_eny_0090_wgabyss_interrupted_face_to_attacker, poise_damage 100 × 1.5), which no simulation makes.
//
//   node scripts/with-lock.ts --name unaided-poise --kind single node scripts/probes/stagger/unaided-poise.ts [ids…] [--rows <file.jsonl>]
//   node scripts/probes/stagger/unaided-poise.ts --from <file.jsonl>      the summary again from the rows, no replay
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { createContext, FPS, maxPoise, resolveValue, type GameData, type LandedHit } from "@efsim/engine";
import { devFixtures, logBuffReplay, stageBreakPhaseStarts, unaidedRun, unaidedScenario, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export type PoiseClass = "basic own" | "basic mate" | "final own" | "final mate" | "battle" | "combo" | "ultimate" | "other";

/** A landing's kit Stagger (its KitHit.poise resolved, × a random count's scale), its class; null without one. */
export function kitPoise(data: GameData, h: LandedHit): { readonly value: number; readonly cls: PoiseClass; readonly controlledOnly: boolean } | null {
  const i = h.inputs;
  if (!i || i.kind !== "hit" || i.hit.poise === undefined) return null;
  const value = resolveValue(data, i.build, i.panel, h.skillId, i.hit.poise, i.options.situation ?? {}) * (h.landed?.scale ?? 1);
  const own = i.options.situation?.controlled === h.operator;
  const s = h.skillId;
  const basic = /_attack\d/.test(s) && !/normal_skill|combo|ultimate/.test(s);
  const cls: PoiseClass = basic ? (i.hit.finalStrike ? (own ? "final own" : "final mate") : own ? "basic own" : "basic mate") : /normal_skill/.test(s) ? "battle" : /combo/.test(s) ? "combo" : /ultimate/.test(s) ? "ultimate" : "other";
  return { value, cls, controlledOnly: !!i.hit.poiseControlledOnly };
}

/** The log's Stagger bar groups (the hits at one ms with a logged Stagger): the bar before them, after them, and when. */
export function barGroups(fx: Pick<LogFixture, "hits">): { t: number; before: number; bar: number }[] {
  const out: { t: number; before: number; bar: number }[] = [];
  for (const h of fx.hits.filter((x) => x.poise).sort((a, b) => a.t - b.t)) {
    const p = h.poise as NonNullable<typeof h.poise>;
    const g = out.at(-1);
    if (g && g.t === h.t) {
      g.before = Math.max(g.before, p.bar + p.dealt);
      g.bar = Math.min(g.bar, p.bar);
    } else out.push({ t: h.t, before: p.bar + p.dealt, bar: p.bar });
  }
  return out;
}

/** A drop the check's kit Stagger leaves unexplained by at least this much is "unlisted". */
export const MIN_UNLISTED = 20;

/** One fight's row. */
export interface PoiseRow {
  readonly log: string;
  readonly enemy: string;
  readonly bar: number;
  /** The log's first Stagger break (s), null: none. */
  readonly logBreak: number | null;
  /** The unaided run's first Staggered landing (s), null: none. */
  readonly simBreak: number | null;
  /** Kit Stagger up to the log's first break (or the fight's end), per class: the check's replay's and the unaided run's. */
  readonly check: Readonly<Record<string, number>>;
  readonly sim: Readonly<Record<string, number>>;
  /** The log's unlisted drops before its first break: [from s, to s, drop less the check's kit Stagger]. */
  readonly unlisted: readonly (readonly [number, number, number])[];
  readonly simPct: number;
}

function fightRow(data: GameData, short: string, fx: LogFixture): PoiseRow | null {
  if (fx.severalTargets) return null;
  const ctx = createContext(data, unaidedScenario(data, fx, undefined));
  const bar = maxPoise(ctx);
  if (!Number.isFinite(bar)) return null;
  const brk = fx.hits.filter((h) => (h.poise && h.poise.bar === 0) || h.effects.some((e) => /poise_break/.test(e.buff))).sort((a, b) => a.t - b.t)[0];
  const last = fx.hits.reduce((m, h) => Math.max(m, h.t), 0);
  const until = Math.round(((brk?.t ?? last) / 1000) * FPS);
  const phases = stageBreakPhaseStarts(fx);
  const factor = (f: number) => (phases.some((p) => f >= p) ? 1.5 : 1);
  const lr = logBuffReplay(data, fx);
  const run = unaidedRun(data, short, fx, { replay: lr, landings: true, keepInputs: true });
  const sum = (hs: readonly LandedHit[], from: number, to: number) => {
    const out: Record<string, number> = {};
    for (const h of hs) {
      if (h.frame <= from || h.frame > to) continue;
      const p = kitPoise(data, h);
      if (!p || (p.controlledOnly && p.cls.endsWith("mate"))) continue;
      out[p.cls] = (out[p.cls] ?? 0) + p.value * factor(h.frame);
    }
    return out;
  };
  const landings = (run as { landings?: readonly LandedHit[] }).landings ?? [];
  const simBreak = landings.find((h) => h.inputs?.options.staggered)?.frame;
  const unlisted: [number, number, number][] = [];
  const groups = barGroups(fx);
  let prev = { t: 0, bar: groups[0]?.before ?? bar };
  for (const g of groups) {
    if (brk && g.t > brk.t) break;
    const drop = prev.bar - g.before;
    const kit = Object.values(sum(lr.replay.hits, Math.round((prev.t / 1000) * FPS), Math.round((g.t / 1000) * FPS) - 2)).reduce((a, b) => a + b, 0);
    if (drop - kit >= MIN_UNLISTED) unlisted.push([prev.t / 1000, g.t / 1000, Math.round((drop - kit) * 10) / 10]);
    prev = { t: g.t, bar: g.bar };
  }
  return {
    log: short, enemy: fx.enemy.id, bar, logBreak: brk ? brk.t / 1000 : null, simBreak: simBreak !== undefined ? simBreak / FPS : null,
    check: sum(lr.replay.hits, -1, until), sim: sum(landings, -1, until), unlisted,
    simPct: Math.round((run.simulated.total / run.logged.total - 1) * 1000) / 10,
  };
}

const total = (o: Readonly<Record<string, number>>) => Object.values(o).reduce((a, b) => a + b, 0);

/** A row's line. */
export function rowLine(r: PoiseRow): string {
  const keys = [...new Set([...Object.keys(r.check), ...Object.keys(r.sim)])].sort();
  const un = r.unlisted.reduce((a, u) => a + u[2], 0);
  return `${r.log} ${r.enemy}: bar ${r.bar}, log break ${r.logBreak?.toFixed(1) ?? "never"}, sim ${r.simBreak?.toFixed(1) ?? "never"}; kit Stagger to it check ${total(r.check).toFixed(0)} sim ${total(r.sim).toFixed(0)} (${keys.map((k) => `${k} ${(r.check[k] ?? 0).toFixed(0)}/${(r.sim[k] ?? 0).toFixed(0)}`).join(", ")}); unlisted ${un.toFixed(0)}${r.unlisted.length ? ` [${r.unlisted.map((u) => `${u[0].toFixed(1)}–${u[1].toFixed(1)} s ${u[2]}`).join(", ")}]` : ""}; unaided ${r.simPct}%`;
}

/** The summary over rows: fights by who breaks, and the kit and unlisted Stagger to the log's break. */
export function summaryLines(rows: readonly PoiseRow[]): string[] {
  const broke = rows.filter((r) => r.logBreak !== null);
  const simNever = broke.filter((r) => r.simBreak === null);
  const out = [`${rows.length} fights against one target with a Stagger bar; the log breaks in ${broke.length}, the unaided run never in ${simNever.length} of them (${simNever.map((r) => r.log).join(" ")})`];
  const share = (rs: readonly PoiseRow[], what: string) => {
    const [bar, check, sim, un] = [rs.reduce((a, r) => a + r.bar, 0), rs.reduce((a, r) => a + total(r.check), 0), rs.reduce((a, r) => a + total(r.sim), 0), rs.reduce((a, r) => a + r.unlisted.reduce((x, u) => x + u[2], 0), 0)];
    out.push(`  ${what} (${rs.length}): bars ${bar.toFixed(0)}; kit Stagger to the log's break: the check's ${check.toFixed(0)} (${((check / bar) * 100).toFixed(0)}%), the unaided run's ${sim.toFixed(0)} (${((sim / bar) * 100).toFixed(0)}%); unlisted drops ${un.toFixed(0)} (${((un / bar) * 100).toFixed(0)}%)`);
  };
  share(broke, "the fights the log breaks");
  share(simNever, "of them the unaided run never");
  const classes = [...new Set(broke.flatMap((r) => [...Object.keys(r.check), ...Object.keys(r.sim)]))].sort();
  out.push(`  by class, check/sim over the fights the log breaks: ${classes.map((k) => `${k} ${broke.reduce((a, r) => a + (r.check[k] ?? 0), 0).toFixed(0)}/${broke.reduce((a, r) => a + (r.sim[k] ?? 0), 0).toFixed(0)}`).join(", ")}`);
  return out;
}

function main(argv: readonly string[]): number {
  const fromAt = argv.indexOf("--from");
  const rowsAt = argv.indexOf("--rows");
  let rows: PoiseRow[];
  if (fromAt >= 0) rows = readFileSync(argv[fromAt + 1] as string, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as PoiseRow);
  else {
    const data = loadGameData();
    const ids = argv.filter((a, i) => !a.startsWith("--") && (rowsAt < 0 || i !== rowsAt + 1));
    rows = [];
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
      const r = fightRow(data, short, fx);
      if (!r) continue;
      rows.push(r);
      process.stderr.write(`${short} done\n`);
    }
    if (rowsAt >= 0) writeFileSync(argv[rowsAt + 1] as string, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }
  for (const r of rows) process.stdout.write(`${rowLine(r)}\n`);
  for (const l of summaryLines(rows)) process.stdout.write(`${l}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
