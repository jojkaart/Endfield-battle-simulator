// Does a totals-routed variant answer as its own replay? (Round 64, the round-62-measure-reach report point 4: round
// 62 checked the totals job against real variants with a scratch script that died with its worktree; identity --worker
// checks it only with a copy of the same code as the variant.) For each variant (a --set constant or a --variant-patch
// diff on --at's code): scripts/measure-totals.ts totalsOnly's verdict on its tree; then, on the development logs, the
// totals job on the plain tree's worker with the variant tree as its variant against the entry job on the variant
// tree's own worker (each side's scripts/measure-worker.ts, no answer cache), compared answer for answer (identity.ts
// comparable and firstDifference: the time left out). "the same on n log(s)", or the logs that differ with the first
// differing field. A variant measure wouldn't route (its change reaches the replay) is skipped unless --force.
//
// Usage: node scripts/probes/totals/totals-route.ts [--at <ref>] (--variant <file>:<CONST>=<value>[,…] | --variant-patch <diff>)…
//                                                   [--logs <id,…>] [--hits] [--workers n] [--force]
//   --at        the plain code (default HEAD; a commit: commit or snapshot first)
//   --variant   a variant of constants (measure's --set rewrite, scripts/set-constants.ts), repeatable
//   --variant-patch  a variant of a diff on --at's code, repeatable
//   --logs      development logs by id prefix (default: the three with the fewest logged hits); never a hold-out
//   --hits      both jobs with their --hits rows (each hit's verdict and landing)
//   --force     compare a variant totalsOnly refuses too (its totals job then answers as the plain tree would: a
//               difference is expected)
// e.g. node scripts/probes/totals/totals-route.ts --variant packages/logs/src/onesided.ts:END_MS=1600 --variant packages/logs/src/enginecheck.ts:LEAVING_EDGE_MS=100 --hits
// Exit 0 when every compared variant answers the same, 1 when one differs. Seconds of CPU a log: outside the test lock
// for a few logs, `node scripts/with-lock.ts --kind short …` for more.

import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isHoldoutKey, readSplit } from "../../accuracy.ts";
import { atCommit, removeAtCommit } from "../../at-commit.ts";
import { comparable, firstDifference } from "../../identity.ts";
import { logKeys, pool } from "../../measure.ts";
import { totalsOnly } from "../../measure-totals.ts";
import type { MeasureJob } from "../../measure-worker.ts";
import { setsPatchFile } from "../../set-constants.ts";
import { printHelp } from "../../usage.ts";

const ROOT = resolve(fileURLToPath(new URL("../../..", import.meta.url)));

/**
 * One variant's comparison: per log the first field its totals answer differs from its own replay's at, or null where
 * they are the same; `moved`, the logs whose own answer differs from the plain tree's (where the route was exercised).
 */
export function routeLine(label: string, verdict: string, byLog: ReadonlyMap<string, string | null>, moved: number): string {
  const differ = [...byLog].filter(([, d]) => d !== null).map(([k, d]) => `${k}: ${d}`);
  const exercised = `; the variant moved ${moved} of them against the plain tree${moved ? "" : " (nothing exercised: name logs it moves, --logs)"}`;
  return `${label}: ${verdict}; totals route ${differ.length ? `DIFFERS from its own replay on ${differ.length} of ${byLog.size} log(s) (${differ.join("; ")})` : `the same as its own replay on ${byLog.size} log(s)`}${exercised}`;
}

async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      at: { type: "string", default: "HEAD" },
      variant: { type: "string", multiple: true, default: [] },
      "variant-patch": { type: "string", multiple: true, default: [] },
      logs: { type: "string", multiple: true, default: [] },
      hits: { type: "boolean", default: false },
      workers: { type: "string", default: String(Math.min(3, Math.max(1, cpus().length - 1))) },
      force: { type: "boolean", default: false },
    },
  });
  const variants = [...values.variant.map((v) => ({ label: `--variant ${v}`, sets: v.split(",").filter(Boolean), patch: undefined as string | undefined })), ...values["variant-patch"].map((p) => ({ label: `--variant-patch ${p}`, sets: [] as string[], patch: resolve(p) }))];
  if (!variants.length) throw new Error("totals-route: name a variant (--variant <file>:<CONST>=<value>, --variant-patch <diff>)");
  const workers = Number(values.workers);
  const tag = `${process.pid}`;
  const dirs: string[] = [];
  process.on("exit", () => {
    for (const d of dirs) removeAtCommit(d);
  });
  const plain = join(ROOT, "scratch/at", `totals-route-${tag}`);
  const commit = atCommit(values.at, plain);
  dirs.push(plain);
  const split = readSplit();
  const dev = logKeys(plain).filter((k) => !isHoldoutKey(k, split));
  const wanted = values.logs.flatMap((x) => x.split(",")).filter(Boolean);
  const hitsOf = (k: string) => (JSON.parse(readFileSync(join(plain, "fixtures", k), "utf8")) as { hits: unknown[] }).hits.length;
  const keys = wanted.length ? dev.filter((k) => wanted.some((w) => k.includes(w))) : [...dev].sort((a, b) => hitsOf(a) - hitsOf(b)).slice(0, 3);
  if (!keys.length) throw new Error(`totals-route: --logs ${wanted.join(",")}: no development log of these ids`);
  process.stderr.write(`totals-route: ${variants.length} variant(s) on ${values.at} (${commit.slice(0, 9)}), ${keys.length} development log(s): ${keys.join(", ")}\n`);
  const lines: string[] = [];
  let same = true;
  const compared: { label: string; verdict: string; tree: string }[] = [];
  for (const [i, v] of variants.entries()) {
    const patches = [...(v.patch ? [v.patch] : []), ...(v.sets.length ? [setsPatchFile(commit, v.sets, v.patch ? [v.patch] : [])] : [])];
    const tree = join(ROOT, "scratch/at", `totals-route-${tag}-v${i + 1}`);
    atCommit(commit, tree, patches);
    dirs.push(tree);
    const verdict = totalsOnly(plain, tree);
    const words = verdict.ok ? `routed (its change reaches only the totals' rules: ${verdict.changed.join(", ")})` : `not routed: ${verdict.why}`;
    if (!verdict.ok && !values.force) {
      lines.push(`${v.label}: ${words}; not compared (--force compares it)`);
      continue;
    }
    compared.push({ label: v.label, verdict: words, tree });
  }
  if (compared.length) {
    const extra: Partial<MeasureJob> = values.hits ? { hits: true } : {};
    const worker = (dir: string) => pathToFileURL(join(dir, "scripts/measure-worker.ts"));
    // The totals job once per log on the plain tree, every compared variant in it (as measure runs it).
    const routed = new Map<string, readonly unknown[]>();
    await pool(plain, keys.map((key): MeasureJob => ({ key, what: "totals", variants: compared.map((c) => c.tree), ...extra })), workers, (a) => {
      if ("error" in a) throw new Error(`${a.key} (the totals job): ${a.error.split("\n")[0]}`);
      if ("totals" in a) routed.set(a.key, a.totals);
      process.stderr.write(`totals-route: the totals job: ${a.key}\n`);
    }, {}, undefined, worker(plain));
    // The plain tree's own answers: whether a variant moved a log at all.
    const plainOwn = new Map<string, unknown>();
    await pool(plain, keys.map((key): MeasureJob => ({ key, what: "entry", ...extra })), workers, (a) => {
      plainOwn.set(a.key, comparable(a));
      process.stderr.write(`totals-route: the plain tree's own replay: ${a.key}\n`);
    }, {}, undefined, worker(plain));
    for (const [i, c] of compared.entries()) {
      const own = new Map<string, unknown>();
      await pool(c.tree, keys.map((key): MeasureJob => ({ key, what: "entry", ...extra })), workers, (a) => {
        own.set(a.key, comparable(a));
        process.stderr.write(`totals-route: ${c.label}'s own replay: ${a.key}\n`);
      }, {}, undefined, worker(c.tree));
      const byLog = new Map(keys.map((k) => [k, firstDifference(own.get(k), routed.get(k)?.[i])]));
      if ([...byLog.values()].some((d) => d !== null)) same = false;
      lines.push(routeLine(c.label, c.verdict, byLog, keys.filter((k) => firstDifference(plainOwn.get(k), own.get(k)) !== null).length));
    }
  }
  process.stdout.write(`${lines.join("\n")}\n${same ? "Every compared variant's totals route answers as its own replay." : "A routed variant's totals answer differs from its own replay: the totals route (TOTALS_SIDE, totalsOnly's rules) is wrong for it."}\n`);
  return same ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (e: unknown) => {
      process.stderr.write(`totals-route: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 2;
    },
  );
}
