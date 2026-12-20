// Accuracy round 74 (agent C, Typhoeus's unaided deficit): one operator's damage by skill and hit, the log check's
// landings of its logged hits against the unaided simulation's landings (packages/logs unaided.ts unaidedRun: the
// check's presses played as a simulation), each side's count and value, so a deficit splits into hits the simulation
// never made (count) and hits it made for less (value). Round 74: Typhoeus's 22 one-target fights, the check 84.80 M
// against 58.11 M, 21.7 M of the gap her Power Shots' Nature bursts (372 against 283, 175k against 155k a burst): the
// Hunting Arrows her dropped combos didn't convert (docs/open-problems.md "The unaided simulation of the logs", point 5).
//
// Per fight: the log check's replay (each logged hit's landing, valued as the check values it: enginecheck.ts
// landingCheckValue) and the unaided run (its landings: engine landedTotal). Rows are keyed `<skill>:<hit>` with the
// operator's id prefix left out; the totals rank the keys by the check's value less the simulation's.
//
// Usage: node scripts/probes/unaided/skill-counts.ts --operator <op> [ids…] [--rows <file.jsonl>]
//        node scripts/probes/unaided/skill-counts.ts --from <file.jsonl> [--fights]
//
// --operator: a name or id (required without --from). ids: development fights (devFixtures; none: every fight with
// the operator); several-targets fights left out. --rows: each fight's rows (SkillCountRow) one JSON line, written as
// the replays go; --from prints the table from such a file with no replay (seconds, no lock); --fights: per fight its
// summed gap. A replay and an unaided run per fight: run it under the lock in the background (`node
// scripts/with-lock.ts --name skill-counts --kind single --at worktree node scripts/probes/unaided/skill-counts.ts
// --operator Typhoeus --rows scratch/skill-counts.jsonl > scratch/skill-counts.txt`).

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { landedTotal } from "@efsim/engine";
import { devFixtures, engineCheck, fixtureData, landingCheckValue, logBuffReplay, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** One fight's count and value of one skill's hit on each side. */
export interface SkillCountRow {
  readonly log: string;
  readonly key: string;
  /** The check's landings of logged hits: count and value. */
  readonly cn: number;
  readonly cv: number;
  /** The unaided simulation's landings: count and value. */
  readonly sn: number;
  readonly sv: number;
}

/** A fight's rows: the check's landings of the operator's logged hits and the simulation's landings, by skill and hit. */
export function fightRows(data: ReturnType<typeof loadGameData>, d: ReturnType<typeof devFixtures>[number], operator: string): SkillCountRow[] {
  const fd = fixtureData(data, d.fx);
  const replay = logBuffReplay(fd, d.fx);
  const run = unaidedRun(fd, d.short, d.fx, { replay, landings: true });
  const c = engineCheck(fd, d.fx, replay.replay);
  const per = new Map<string, { cn: number; cv: number; sn: number; sv: number }>();
  const prefix = new RegExp(`^${operator}_`);
  const get = (skill: string, hit: string) => {
    const k = `${skill.replace(prefix, "")}:${hit}`;
    return per.get(k) ?? (per.set(k, { cn: 0, cv: 0, sn: 0, sv: 0 }).get(k) as { cn: number; cv: number; sn: number; sv: number });
  };
  for (const hit of d.fx.hits) {
    if (hit.operator !== operator) continue;
    const l = replay.replay.landing(hit);
    if ("unknown" in l) continue;
    const e = get(l.skillId, l.hitId);
    e.cn++;
    e.cv += landingCheckValue(c, l);
  }
  for (const l of run.landings ?? []) {
    if (l.operator !== operator) continue;
    const e = get(l.skillId, l.hitId);
    e.sn++;
    e.sv += landedTotal([l]);
  }
  return [...per].map(([key, e]) => ({ log: d.short, key, ...e }));
}

/** The table: per key over the rows, each side's count and value, the gap and the value a hit; then the totals. */
export function tableLines(rows: readonly SkillCountRow[], fights: boolean): string[] {
  const tot = new Map<string, { cn: number; cv: number; sn: number; sv: number }>();
  for (const r of rows) {
    const t = tot.get(r.key) ?? (tot.set(r.key, { cn: 0, cv: 0, sn: 0, sv: 0 }).get(r.key) as { cn: number; cv: number; sn: number; sv: number });
    t.cn += r.cn;
    t.cv += r.cv;
    t.sn += r.sn;
    t.sv += r.sv;
  }
  const m = (x: number) => (x / 1e6).toFixed(2);
  const out: string[] = [];
  let cv = 0;
  let sv = 0;
  for (const [k, e] of [...tot].sort((a, b) => b[1].cv - b[1].sv - (a[1].cv - a[1].sv))) {
    cv += e.cv;
    sv += e.sv;
    const per = (v: number, n: number) => (n ? (v / n).toFixed(0) : "-");
    out.push(`${k.padEnd(48)} check ${String(e.cn).padStart(5)} ${m(e.cv).padStart(7)} M  sim ${String(e.sn).padStart(5)} ${m(e.sv).padStart(7)} M  gap ${m(e.cv - e.sv).padStart(6)} M  a hit ${per(e.cv, e.cn)} / ${per(e.sv, e.sn)}`);
  }
  out.push(`total: the check ${m(cv)} M, the simulation ${m(sv)} M (${fightsOf(rows).length} fights)`);
  if (fights) {
    for (const f of fightsOf(rows)) {
      const fr = rows.filter((r) => r.log === f);
      const g = fr.reduce((s, r) => s + r.cv - r.sv, 0);
      out.push(`  ${f}: the check ${m(fr.reduce((s, r) => s + r.cv, 0))} M, the simulation ${m(fr.reduce((s, r) => s + r.sv, 0))} M, gap ${m(g)} M`);
    }
  }
  return out;
}

const fightsOf = (rows: readonly SkillCountRow[]) => [...new Set(rows.map((r) => r.log))];

function main(argv: readonly string[]): number {
  const args = [...argv];
  const take = (flag: string): string | undefined => {
    const i = args.indexOf(flag);
    return i >= 0 ? args.splice(i, 2)[1] : undefined;
  };
  const fights = args.includes("--fights");
  if (fights) args.splice(args.indexOf("--fights"), 1);
  const from = take("--from");
  if (from) {
    const rows = readFileSync(from, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as SkillCountRow);
    for (const l of tableLines(rows, fights)) process.stdout.write(`${l}\n`);
    return 0;
  }
  const rowsFile = take("--rows");
  const name = take("--operator");
  if (!name) {
    process.stderr.write("skill-counts: --operator <op> is required (or --from <file.jsonl>)\n");
    return 2;
  }
  const data = loadGameData();
  const operator = operatorId(data, name);
  if (rowsFile) writeFileSync(rowsFile, "");
  const rows: SkillCountRow[] = [];
  for (const d of devFixtures(args.length ? { ids: args } : { withAllOperators: [operator] })) {
    if (d.fx.severalTargets || !d.fx.team.some((b) => b.operator === operator)) continue;
    const fr = fightRows(data, d, operator);
    rows.push(...fr);
    if (rowsFile) appendFileSync(rowsFile, fr.map((r) => `${JSON.stringify(r)}\n`).join(""));
    process.stderr.write(`skill-counts: ${d.short}\n`);
  }
  for (const l of tableLines(rows, fights)) process.stdout.write(`${l}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exit(main(process.argv.slice(2)));
}
