// Round 43 ("operator bias"): per operator, the signed error of its matched landings over the development logs, in
// total and per skill kind (packages/logs bias.ts operatorBias: counted ÷ logged − 1 over its own matched hits the check
// can value; the snapshots' `bias operator <id>` key is the total), with the hits left out (a crit the log doesn't
// give, a capped kill, a twin, a match assumed as another kit hit) per operator. Never a hold-out (devFixtures); the hold-outs' bias is measure's one
// aggregate line.
//
//   node scripts/probes/bias/operator-bias.ts [--workers 4] [--operator <op>]… [--fights] [--from <rows.jsonl>] [--fresh] [ids…]
//
//   (round 44, the round-43-bias report point 2) each log's rows are read from measure's kept answers where it has
//   them at this code (scripts/measured-records.ts: `npm run measure` keeps them), the rest replayed
//   --workers n     the logs replayed on n worker threads (default 4); run under the lock when many are replayed:
//                   node scripts/with-lock.ts --name bias node scripts/probes/bias/operator-bias.ts
//   --fresh         replay every log, measure's kept rows unread
//   --operator op   only the logs whose team has it, and only its lines (id or name; repeatable: the logs with any of
//                   them, each one's lines); a name several operators share (Endministrator: chr_0002_endminm and
//                   chr_0003_endminf, the same kit) is all of them (operatorsNamed)
//   --fights        per operator also each fight's bias (short id, total, per kind), and for a fight beyond ±2% its
//                   three largest parts by |counted − logged| (ms, event, verdict class, counted, logged; round 46,
//                   the round-45-bias report point 3: one hit or a kit?)
//   --from file     no replay: the rows an earlier run wrote (scratch/bias/rows.jsonl), summarised again
//   ids             only these development logs
//
// Prints per operator, ranked by |mean bias| × its mean share of a fight's logged total (what its bias weighs in a team
// comparison): fights, hits valued, left out (crit / cap / twin / assumed), share, the bias's mean, median, spread (sd) and fights
// beyond ±2%, then per skill kind (basic, battle, combo, ultimate, trigger, status, other) the mean over the fights with
// that kind and the pooled bias (Σcounted ÷ Σlogged − 1), and the matches "assumed" by another kit hit of the key
// (OperatorBias.otherKitHit: left out of the bias since round 46, shown apart; 99fb's Purrchena, logged 2,752 counted
// at 229). Each kind's line ends with its fallback share (round 64, the round-63-gilberta-camille report point 1:
// Camille's combo bias hid in hits a counterfactual passed): of the kind's |counted − logged|, the % its parts whose
// verdict is "fallback" carry, how many, and the points of the kind's pooled bias they make (OperatorBias.fallback);
// `scripts/probes/kits/mismatch-causes.ts <op> --class fallback` then names the counterfactual that passed them.
// Rows kept before round 46 have neither the assumed matches nor the largest parts, before round 64 no fallback share: --fresh. Writes
// scratch/bias/rows.jsonl (one row per operator-fight).
// Ends with `EFSIM-DONE bias pass|fail` on stdout.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { loadGameData, operatorId } from "@efsim/data";
import * as engine from "@efsim/engine";
import * as logs from "@efsim/logs";
import { BIAS_KINDS, biasPct, composeCheck, devFixtures, readLogFixture, type BiasCell, type BiasKind, type BiasLeftOut } from "@efsim/logs";
import { keptLine, keptRecords, recordsOf, type BiasRow } from "../../measured-records.ts";
import { printHelp } from "../../usage.ts";

/** One operator in one fight (measured-records.ts BiasRow: what measure's worker keeps). */
type Row = BiasRow;

let gameData: ReturnType<typeof loadGameData> | undefined;

/** A log's rows replayed: the same recipe as measure's worker (measured-records.ts recordsOf). */
function fixtureRows(file: string): Row[] {
  const data = (gameData ??= loadGameData());
  const fx = readLogFixture(file);
  return [...(recordsOf({ logs, engine }, data, fx, composeCheck(data, fx)).bias ?? [])];
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null);
const median = (xs: readonly number[]) => {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? (v[m] as number) : ((v[m - 1] as number) + (v[m] as number)) / 2;
};
const sd = (xs: readonly number[]) => {
  const m = mean(xs);
  return m === null || xs.length < 2 ? null : Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};
const sgn = (x: number | null) => (x === null ? "-" : `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(2)}%`);
const pooled = (cells: readonly BiasCell[]) => {
  const c = cells.reduce((a, x) => a + x.counted, 0);
  const l = cells.reduce((a, x) => a + x.logged, 0);
  return l > 0 ? 100 * (c / l - 1) : null;
};

/**
 * The operator ids `--operator` names (round 71, the si-mimino-rossi-endmin-team report point 6: the Endministrator's
 * name is two ids, and @efsim/data operatorId threw a stack trace): an id as it is, a name several operators share
 * exactly (case aside) as all of them, anything else through operatorId, whose refusal is the probe's one-line error.
 */
export function operatorsNamed(data: Pick<engine.GameData, "operators">, op: string): string[] {
  if (/^chr_\d+_/.test(op)) return [op];
  const same = Object.values(data.operators).filter((o) => o.name.toLowerCase() === op.toLowerCase());
  return same.length > 1 ? same.map((o) => o.id) : [operatorId(data, op)];
}

/**
 * One kind's fallback share over an operator's rows (OperatorBias.fallback): the % of the kind's |counted − logged| its
 * "fallback" parts carry, how many, and the points of the kind's pooled bias they make; "" where no row has the kind, a
 * note where the rows predate the field.
 */
export function fallbackWords(rs: readonly Pick<Row, "kinds" | "fallback">[], k: BiasKind): string {
  const withKind = rs.filter((r) => r.kinds[k]);
  if (!withKind.length) return "";
  const cells = withKind.flatMap((r) => (r.fallback?.[k] ? [r.fallback[k]] : []));
  if (!withKind.some((r) => r.fallback)) return "  fallback: the kept rows predate it (--fresh)";
  const abs = cells.reduce((a, f) => a + f.abs, 0);
  const hits = cells.reduce((a, f) => a + f.fallbackHits, 0);
  if (!hits) return "  fallback none";
  const logged = withKind.reduce((a, r) => a + (r.kinds[k] as BiasCell).logged, 0);
  const points = logged > 0 ? (100 * cells.reduce((a, f) => a + f.fallbackSigned, 0)) / logged : null;
  return `  fallback ${hits} hits carry ${abs > 0 ? ((100 * cells.reduce((a, f) => a + f.fallbackAbs, 0)) / abs).toFixed(0) : "-"}% of its |counted − logged|, ${points === null ? "-" : `${points >= 0 ? "+" : "−"}${Math.abs(points).toFixed(2)}`} points of its pooled bias`;
}

function summary(rows: readonly Row[], names: (op: string) => string, opts: { readonly operators: readonly string[]; readonly fights: boolean }): string[] {
  const byOp = new Map<string, Row[]>();
  for (const r of rows) if (r.all.hits > 0 && (!opts.operators.length || opts.operators.includes(r.operator))) byOp.set(r.operator, [...(byOp.get(r.operator) ?? []), r]);
  const ranked = [...byOp].map(([op, rs]) => {
    const biases = rs.flatMap((r) => (biasPct(r.all) === null ? [] : [biasPct(r.all) as number]));
    const share = mean(rs.map((r) => r.share)) ?? 0;
    const m = mean(biases) ?? 0;
    return { op, rs, biases, share, m, score: (Math.abs(m) * share) / 100 };
  });
  ranked.sort((a, b) => b.score - a.score);
  const out = [
    "Per operator over the development logs, ranked by |mean bias| × mean share (points of a fight's total its bias moves): the signed error of its matched landings (counted ÷ logged − 1; packages/logs bias.ts), the hits left out (crit the log doesn't give / capped kill / twin), then per skill kind the mean over the fights with it and the pooled bias.",
    "",
  ];
  for (const { op, rs, biases, share, score } of ranked) {
    const hits = rs.reduce((a, r) => a + r.all.hits, 0);
    const left = (k: BiasLeftOut) => rs.reduce((a, r) => a + (r.leftOut[k] ?? 0), 0);
    out.push(
      `${names(op)}  score ${score.toFixed(2)}  fights ${rs.length}  hits ${hits}  left out ${left("crit")}/${left("cap")}/${left("twin")}/${left("assumed")}  share ${share.toFixed(1)}%  bias mean ${sgn(mean(biases))} median ${sgn(median(biases))} sd ${sd(biases)?.toFixed(2) ?? "-"}  beyond ±2%: ${biases.filter((x) => Math.abs(x) > 2).length}  pooled ${sgn(pooled(rs.map((r) => r.all)))}`,
    );
    const other = rs.flatMap((r) => (r.otherKitHit ? [r.otherKitHit] : []));
    if (other.length) {
      const n = other.reduce((a, c) => a + c.hits, 0);
      const share = other.reduce((a, c) => a + c.logged, 0) / Math.max(1, rs.reduce((a, r) => a + r.all.logged, 0));
      out.push(`    assumed as another kit hit: fights ${other.length}  hits ${n}  of its matched ${(100 * share).toFixed(0)}%  pooled ${sgn(pooled(other))}  (left out above; the bias with them: ${sgn(pooled(rs.map((r) => (r.otherKitHit ? { counted: r.all.counted + r.otherKitHit.counted, logged: r.all.logged + r.otherKitHit.logged, hits: r.all.hits + r.otherKitHit.hits } : r.all))))} pooled)`);
    }
    for (const k of BIAS_KINDS) {
      const cells = rs.flatMap((r) => (r.kinds[k] ? [r.kinds[k] as BiasCell] : []));
      if (!cells.length) continue;
      const ks = cells.flatMap((c) => (biasPct(c) === null ? [] : [biasPct(c) as number]));
      const kshare = cells.reduce((a, c) => a + c.logged, 0) / Math.max(1, rs.reduce((a, r) => a + r.all.logged, 0));
      out.push(`    ${k.padEnd(8)} fights ${String(cells.length).padStart(3)}  hits ${String(cells.reduce((a, c) => a + c.hits, 0)).padStart(5)}  of its matched ${(100 * kshare).toFixed(0).padStart(3)}%  mean ${sgn(mean(ks)).padStart(8)}  median ${sgn(median(ks)).padStart(8)}  sd ${(sd(ks)?.toFixed(2) ?? "-").padStart(5)}  pooled ${sgn(pooled(cells)).padStart(8)}${fallbackWords(rs, k)}`);
    }
    if (opts.fights)
      for (const r of [...rs].sort((a, b) => (biasPct(a.all) ?? 0) - (biasPct(b.all) ?? 0))) {
        out.push(`      ${r.fx}${r.several ? " (several targets)" : ""}  ${sgn(biasPct(r.all))}  share ${r.share.toFixed(1)}%  ${BIAS_KINDS.flatMap((k) => (r.kinds[k] ? [`${k} ${sgn(biasPct(r.kinds[k] as BiasCell))} (${(r.kinds[k] as BiasCell).hits})`] : [])).join("  ")}${r.otherKitHit ? `  assumed as another kit hit ${sgn(biasPct(r.otherKitHit))} (${r.otherKitHit.hits})` : ""}`);
        if (Math.abs(biasPct(r.all) ?? 0) <= 2) continue;
        if (!r.largest) out.push("        (largest parts: the kept row predates them; --fresh)");
        for (const p of r.largest ?? []) out.push(`        ${(p.t / 1000).toFixed(2)} s ${p.event}  ${p.verdict}${p.otherKitHit ? " (as another kit hit)" : ""}  counted ${Math.round(p.counted)} logged ${Math.round(p.logged)} (${sgn(100 * (p.counted / p.logged - 1))})`);
      }
  }
  const every = rows.filter((r) => r.all.hits > 0).flatMap((r) => (biasPct(r.all) === null ? [] : [biasPct(r.all) as number]));
  out.push("", `Every operator-fight: ${every.length}, mean ${sgn(mean(every))}, median ${sgn(median(every))}, mean |bias| ${(mean(every.map(Math.abs)) ?? 0).toFixed(2)}%, beyond ±2%: ${every.filter((x) => Math.abs(x) > 2).length}`);
  return out;
}

if (!isMainThread) {
  parentPort?.on("message", (file: string) => {
    try {
      parentPort?.postMessage({ file, rows: fixtureRows(file) });
    } catch (e) {
      parentPort?.postMessage({ file, error: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
    }
  });
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  const args = process.argv.slice(2);
  const valued = new Set(["--workers", "--operator", "--from"]);
  const values = (flag: string) => args.flatMap((a, i) => (a === flag && args[i + 1] !== undefined ? [args[i + 1] as string] : []));
  const workers = Number(values("--workers")[0] ?? 4);
  const data = loadGameData();
  let operators: string[];
  try {
    operators = values("--operator").flatMap((op) => operatorsNamed(data, op));
  } catch (e) {
    process.stderr.write(`operator-bias: --operator: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exit(2);
  }
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const names = (op: string) => `${data.operators[op]?.name ?? op} (${op})`;
  const from = values("--from")[0];
  let rows: Row[] = [];
  let failed = 0;
  if (from) rows = readFileSync(from, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);
  else {
    // Several operators: the logs with any of them (round 50, the round-49-mismatched-kits report point 3: devFixtures'
    // withAllOperators keeps the logs with every one, and five operators printed none).
    const every = devFixtures(ids.length ? { ids } : {})
      .filter((f) => f.dir !== "multi" && (!operators.length || operators.some((op) => f.fx.team.some((b) => b.operator === op))))
      .map((f) => f.file);
    // Measure's kept rows at this code (its entry answers), the rest replayed.
    const { kept, missing } = args.includes("--fresh") ? { kept: new Map<string, readonly BiasRow[]>(), missing: every } : keptRecords("bias", every, {});
    if (!args.includes("--fresh")) process.stderr.write(`${keptLine("bias", kept.size, every.length)}\n`);
    for (const r of kept.values()) rows.push(...r);
    const files = missing;
    const queue = [...files];
    const one = () =>
      new Promise<void>((done) => {
        const w = new Worker(new URL(import.meta.url));
        const next = () => {
          const f = queue.shift();
          if (f === undefined) {
            void w.terminate().then(() => done());
            return;
          }
          w.postMessage(f);
        };
        w.on("message", (m: { file: string; error?: string; rows?: Row[] }) => {
          if (m.error) {
            failed++;
            process.stderr.write(`${m.file}: ${m.error}\n`);
          } else {
            rows.push(...(m.rows ?? []));
            process.stderr.write(`done ${m.file} (${files.length - queue.length}/${files.length})\n`);
          }
          next();
        });
        w.on("error", (e) => {
          process.stderr.write(`worker: ${String(e)}\n`);
          failed++;
          done();
        });
        next();
      });
    if (files.length) await Promise.all(Array.from({ length: Math.max(1, Math.min(workers, files.length)) }, one));
    rows = rows.sort((a, b) => a.fx.localeCompare(b.fx) || a.operator.localeCompare(b.operator));
    const OUT = join(process.cwd(), "scratch", "bias");
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, "rows.jsonl"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }
  process.stdout.write(summary(rows, names, { operators, fights: args.includes("--fights") }).join("\n") + "\n");
  process.stdout.write(`EFSIM-DONE bias ${failed ? "fail" : "pass"}\n`);
}
