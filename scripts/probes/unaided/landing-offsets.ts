// Round 162: do a press's hits land as long after it in the simulation as in the logged fight? Every logged press is made
// at its logged frame whatever the gates say (unaidedRun `waive`), and each of its hits' frame is held against the log
// check's landing of the same press and hit, whose frame is the logged hit's. A hit that comes late throughout is a
// kit's or a stop's timing; and a trigger that waits on it comes late with it.
// Usage: node scripts/probes/unaided/landing-offsets.ts --out <absolute file.jsonl> [--workers n] [ids…]   (under the lock)
//        node scripts/probes/unaided/landing-offsets.ts --from <file.jsonl> [--min n] [--operator <id part>] [--list <hit id part>]
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, fightCategory, logBuffReplay, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export interface OffsetRow {
  readonly log: string;
  readonly category: string;
  readonly operator: string;
  readonly skill: string;
  readonly hit: string;
  /** The press's logged frame and the frame it was made at. */
  readonly logged: number;
  readonly start: number;
  /** The hit's frame after its press: in the simulation less in the check; null: the check's hit doesn't land here. */
  readonly offset: number | null;
  /** The check's hit's frame after its press. */
  readonly after: number;
  /** The landing's damage in the check. */
  readonly damage: number;
}

function collect(out: string, ids: readonly string[], shard: number, shards: number): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const replay = logBuffReplay(data, fx);
    const castOf = new Map<number, number>();
    const run = unaidedRun(data, short, fx, { replay, waive: () => true, landings: true, afterPress: (st, press) => castOf.set(press, st.casts.length - 1) });
    const { category } = fightCategory(data, fx);
    const byCast = new Map<number, Map<string, number[]>>();
    const put = (m: Map<number, Map<string, number[]>>, cast: number, hit: string, frame: number) => {
      const hits = m.get(cast) ?? new Map<string, number[]>();
      hits.set(hit, [...(hits.get(hit) ?? []), frame]);
      m.set(cast, hits);
    };
    for (const h of run.landings ?? []) if (h.cast !== undefined) put(byCast, h.cast, h.hitId, h.frame);
    const made = new Map(replay.replay.made.map((m) => [`${m.cast.operator}|${m.skillId}|${Math.max(0, m.frame)}`, m]));
    const checkHits = new Map<number, { hit: string; frame: number; damage: number }[]>();
    for (const h of replay.replay.hits) if (h.cast !== undefined && h.ref !== undefined) checkHits.set(h.cast, [...(checkHits.get(h.cast) ?? []), { hit: h.hitId, frame: h.frame, damage: h.damage }]);
    for (const [k, p] of run.presses.entries()) {
      const m = made.get(`${p.operator}|${p.skillId}|${p.logged}`);
      const cast = castOf.get(k);
      if (!m || cast === undefined || p.start === null) continue;
      const seen = new Map<string, number>();
      for (const h of checkHits.get(m.index) ?? []) {
        const n = seen.get(h.hit) ?? 0;
        seen.set(h.hit, n + 1);
        const sim = byCast.get(cast)?.get(h.hit)?.[n];
        const row: OffsetRow = { log: short, category, operator: p.operator, skill: p.skillId, hit: h.hit, logged: p.logged, start: p.start, offset: sim === undefined ? null : sim - p.start - (h.frame - m.frame), after: h.frame - m.frame, damage: h.damage };
        appendFileSync(out, `${JSON.stringify(row)}\n`);
      }
    }
    process.stderr.write(`landing-offsets ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);

function report(rows: readonly OffsetRow[], min: number, operator: string | undefined, list: string | undefined): void {
  const data = loadGameData();
  const groups = new Map<string, OffsetRow[]>();
  for (const r of rows.filter((x) => !operator || x.operator.includes(operator))) groups.set(`${r.operator}|${r.skill}|${r.hit}`, [...(groups.get(`${r.operator}|${r.skill}|${r.hit}`) ?? []), r]);
  const of = (xs: readonly OffsetRow[]) => {
    const o = xs.flatMap((r) => (r.offset === null ? [] : [r.offset])).sort((a, b) => a - b);
    return { n: xs.length, gone: xs.length - o.length, late: o.filter((x) => x > 3).length, early: o.filter((x) => x < -3).length, q: (f: number) => o[Math.min(o.length - 1, Math.floor(f * o.length))] ?? NaN };
  };
  const whole = of(rows);
  print(`${rows.length} logged hits of made presses: ${whole.gone} don't land in the simulation, ${whole.late} land over 3 frames late, ${whole.early} over 3 early`);
  print("Per hit: count, not landing, late, early; its offset's quartiles (frames)");
  const ranked = [...groups].map(([k, xs]) => ({ k, xs, s: of(xs) })).filter(({ s }) => s.n >= min).sort((a, b) => b.s.gone + b.s.late + b.s.early - (a.s.gone + a.s.late + a.s.early));
  for (const { k, xs, s } of ranked.slice(0, 60)) {
    const [op, , hit] = k.split("|") as [string, string, string];
    print(`  ${(data.operators[op]?.name ?? op).padEnd(14)} ${hit.replace(/^chr_\d+_[a-z]+_/, "").padEnd(44)} ${String(s.n).padStart(5)} ${String(s.gone).padStart(5)} ${String(s.late).padStart(5)} ${String(s.early).padStart(5)}   ${s.q(0.25)} / ${s.q(0.5)} / ${s.q(0.75)}`);
    if (list && hit.includes(list)) for (const r of xs.filter((x) => x.offset === null || Math.abs(x.offset) > 3)) print(`      ${r.log} ${(r.logged / FPS).toFixed(2)} s, hit ${r.after} frames after: ${r.offset === null ? "none" : `${r.offset > 0 ? "+" : ""}${r.offset}`}`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard", "--min", "--operator", "--list"]);
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const [out, from, shard] = [at("--out"), at("--from"), at("--shard")];
  if (out && shard) {
    const [i, n] = shard.split("/").map(Number) as [number, number];
    collect(resolve(out), ids, i, n);
  } else if (out) {
    writeFileSync(resolve(out), "");
    const n = Number(at("--workers") ?? 1);
    for (let i = 0; i < n; i++) {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--out", resolve(out), "--shard", `${i}/${n}`, ...ids], { stdio: "inherit" })
        .on("exit", (code) => { if (code) process.exitCode = 1; });
    }
  }
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as OffsetRow), Number(at("--min") ?? 8), at("--operator"), at("--list"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
