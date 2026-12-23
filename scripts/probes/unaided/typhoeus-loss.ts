// Round 102: where the unaided simulation (zmdlogs unaided) loses Typhoeus's damage. Per press of hers in the development
// fights against one target: its own hits' logged damage against the same press's in the simulation, her Hunting Arrows
// and Signs at it on both sides, what gate held or dropped it; then the loss summed by kind of press, by fight.
// Run: node scripts/probes/unaided/typhoeus-loss.ts --out <absolute file.jsonl> [ids…]   collects (a replay and a run per log: under the lock)
//      node scripts/probes/unaided/typhoeus-loss.ts --from <file.jsonl> [--list]           the table; --list each lost press
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS, landedTotal, type LandedHit } from "@efsim/engine";
import { devFixtures, logBuffReplay, unaidedRun, type UnaidedPress } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const OP = "chr_0034_typhoea";

interface LossRow {
  readonly log: string;
  /** Null: her hits of no press (statuses, triggers), logged and simulated. */
  readonly press: Pick<UnaidedPress, "skillId" | "logged" | "start" | "as" | "own" | "gate" | "words" | "opener"> | null;
  readonly logged: { readonly hits: number; readonly damage: number; readonly arrows: number; readonly signs: number };
  readonly simulated: { readonly hits: number; readonly damage: number; readonly arrows: number; readonly signs: number };
}

function collect(out: string, ids: readonly string[]): void {
  const data = loadGameData();
  const rows: LossRow[] = [];
  for (const { short, fx } of devFixtures(ids.length ? { ids } : { withAnyOperator: [OP] })) {
    if (fx.severalTargets) continue;
    const replay = logBuffReplay(data, fx, { trace: [`stack:${OP}:arrows`, `stack:${OP}:signs`] });
    const { made, stackTraces } = replay.replay;
    const at = (stack: string, frame: number) => stackTraces?.filter((x) => x.operator === OP && x.stack.endsWith(stack) && x.frame < frame).at(-1)?.to ?? 0;
    const before: ({ readonly arrows: number; readonly signs: number; readonly cast: number } | undefined)[] = [];
    const run = unaidedRun(data, short, fx, {
      replay, landings: true,
      atPress: (st, i) => { before[i] = { arrows: st.stacks[OP]?.["arrows"] ?? 0, signs: st.stacks[OP]?.["signs"] ?? 0, cast: st.casts.length }; },
    });
    const byCast = new Map<number | undefined, { hits: number; damage: number }>();
    for (const h of fx.hits.filter((x) => x.operator === OP)) {
      const l = replay.replay.landing(h);
      const cast = "unknown" in l ? undefined : l.cast;
      const e = byCast.get(cast) ?? { hits: 0, damage: 0 };
      byCast.set(cast, { hits: e.hits + 1, damage: e.damage + (h.uncapped ?? h.value) });
    }
    const simulated = new Map<number | undefined, LandedHit[]>();
    for (const h of (run.landings ?? []).filter((x) => x.operator === OP && x.frame <= run.durationFrames)) simulated.set(h.cast, [...(simulated.get(h.cast) ?? []), h]);
    const taken = new Set<number>();
    run.presses.forEach((p, i) => {
      if (p.operator !== OP) return;
      const m = made.find((x) => x.cast.operator === OP && x.frame === p.logged && x.skillId === p.skillId && !taken.has(x.index));
      if (m) taken.add(m.index);
      const s = before[i];
      const mine = p.start === null || !s ? [] : (simulated.get(s.cast) ?? []);
      if (s && p.start !== null) simulated.delete(s.cast);
      const { skillId, logged, start, as, own, gate, words, opener } = p;
      rows.push({
        log: short, press: { skillId, logged, start, own, ...(as ? { as } : {}), ...(gate ? { gate } : {}), ...(words ? { words } : {}), ...(opener ? { opener } : {}) },
        logged: { ...((m && byCast.get(m.index)) ?? { hits: 0, damage: 0 }), arrows: at("arrows", p.logged), signs: at("signs", p.logged) },
        simulated: { hits: mine.length, damage: landedTotal(mine), arrows: s?.arrows ?? 0, signs: s?.signs ?? 0 },
      });
    });
    const rest = [...simulated.values()].flat();
    rows.push({ log: short, press: null, logged: { ...(byCast.get(undefined) ?? { hits: 0, damage: 0 }), arrows: 0, signs: 0 }, simulated: { hits: rest.length, damage: landedTotal(rest), arrows: 0, signs: 0 } });
    writeFileSync(out, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
  }
}

/** What became of a press's own hits; `last`: her last press's frame. */
function kindOf(r: LossRow, last: number): string {
  if (!r.press) return "hits of no press of hers";
  const p = { ...r.press, skill: r.press.skillId.replace(`${OP}_`, ""), as: r.press.as?.replace(`${OP}_`, "") };
  if (/^floating_attack/.test(p.skill)) {
    if (p.start === null || p.as === "attack1") return "an aerial shot not made: her hover was over";
    if (p.as) return "an aerial shot made as another";
    if (r.logged.arrows > 0 && r.simulated.arrows === 0) return "an aerial shot without a Hunting Arrow";
    if (r.simulated.hits < r.logged.hits) return p.logged >= last - 1.5 * FPS ? "the last burst, just past the log's end" : "an aerial shot short of a hit";
    return "an aerial shot made, weaker or stronger";
  }
  if (p.start === null) return /power_attack/.test(p.skill) ? "a finisher dropped: the enemy not Staggered" : /^combo/.test(p.skill) ? "a combo dropped (its own hits)" : "another press dropped";
  return "another press made, weaker or stronger";
}

function report(rows: readonly LossRow[], list: boolean): void {
  const print = (s: string) => process.stdout.write(`${s}\n`);
  const kinds = new Map<string, { n: number; lost: number; by: Map<string, number> }>();
  for (const log of new Set(rows.map((r) => r.log))) {
    const mine = rows.filter((r) => r.log === log);
    const last = Math.max(...mine.map((r) => r.press?.logged ?? 0));
    for (const r of mine) {
      const kind = kindOf(r, last);
      const lost = r.logged.damage - r.simulated.damage;
      const e = kinds.get(kind) ?? { n: 0, lost: 0, by: new Map<string, number>() };
      kinds.set(kind, { n: e.n + 1, lost: e.lost + lost, by: e.by.set(log, (e.by.get(log) ?? 0) + lost) });
      if (list && r.press && !/weaker or stronger/.test(kind)) print(`${log} ${(r.press.logged / FPS).toFixed(2)} ${r.press.skillId.replace(`${OP}_`, "")} ${r.press.start === null ? "dropped" : `made ${(r.press.start / FPS).toFixed(2)}`}${r.press.as ? ` as ${r.press.as.replace(`${OP}_`, "")}` : ""} ${r.press.gate ?? ""}: ${Math.round(lost / 1000)}k, ${kind}; arrows ${r.logged.arrows}/${r.simulated.arrows}, Signs ${r.logged.signs}/${r.simulated.signs}${r.press.opener ? `; the check's icon: ${r.press.opener}` : ""} ${(r.press.words ?? "").slice(0, 120)}`);
    }
  }
  const sum = (k: "logged" | "simulated") => rows.reduce((a, r) => a + r[k].damage, 0) / 1e6;
  print(`Typhoeus in ${new Set(rows.map((r) => r.log)).size} fights: logged ${sum("logged").toFixed(1)} M, simulated ${sum("simulated").toFixed(1)} M`);
  for (const [kind, e] of [...kinds].sort((a, b) => b[1].lost - a[1].lost)) print(`${(e.lost / 1e6).toFixed(2).padStart(6)} M  ${String(e.n).padStart(4)} ${kind}: ${[...e.by].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, d]) => `${f} ${Math.round(d / 1000)}k`).join(", ")}`);
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const [out, from] = [at("--out"), at("--from")];
  if (out) collect(resolve(out), args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--out"));
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as LossRow), args.includes("--list"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
