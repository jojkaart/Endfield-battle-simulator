// Round 71 (agent G, the owner's 2026-12-19 request for a casual-player model in the rule driver): how long the logged
// players took to press a skill once the engine says they could. Per logged press of a battle skill, combo, ultimate or
// finisher in each development log's replay (logBuffReplay, the log check's own run): the run of frames before the
// press at which startsNow held on the replay's state (the press could have started there), walked back in steps of
// 6 frames up to 20 s and refined to the frame; the delay is the press's frame less the run's first frame, and the
// gate that held it the frame before (cooldown, SP, ultimate energy, the combo's window, the kit's `available`
// condition (a buff), the enemy not Staggered for a finisher, else the operator's own running action, `lock`, or
// `other`). A press the replay made where startsNow didn't hold a frame before (forced, a cooldown early) is `forced`,
// left out of the fits. Then per cue class the rule driver's player model reads (policyplayer.ts PLAYER_CUE_CLASSES:
// the gate that opened last is what the player had to notice): the quantiles, the shares past 2 and 5 s and censored
// at 20 s, and a lognormal fitted to the delays up to 3 s (median, and sigma from the quartiles) with the share past
// 3 s. A delay mixes reaction and choice (a player saving SP or an ultimate for a Stagger waits on purpose), so a long
// tail is an upper bound of the misses; docs/design/rules.md "The player model" reads the body and says how.
// Round 72 (the round-71-player-model report point 3): the walk back and its gates are packages/logs gatesview.ts
// earliestRows, earliestGates and earliestClass, which `efsim zmdlogs gates --earliest` prints per class and operator;
// this probe keeps the fit (summarise) and the rows' file.
// Run: node scripts/probes/player/reaction-delays.ts [ids…] [--json <rows.jsonl>] [--from <rows.jsonl>]
// (every development log by default: about 20 min of one thread, so under the lock:
//  node scripts/with-lock.ts --name reaction-delays --kind single node scripts/probes/player/reaction-delays.ts --json scratch/player/rows.jsonl;
//  --from re-prints the summary from the rows without replaying). Hold-out logs are never read (devFixtures).

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, earliestClass, earliestRows, fixtureData, type EarliestRow } from "@efsim/logs";
import { normalCdf, secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

/** One logged press: what gated it last and how long after that gate opened it came (gatesview.ts EarliestRow). */
export type DelayRow = EarliestRow;

/** The fit's misses: the delays past this many seconds beyond the body lognormal's share. */
export const MISS_SECONDS = 5;

/** The cue class a press waited for (gatesview.ts earliestClass). */
export const classOf = earliestClass;

const quantile = (xs: readonly number[], q: number) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  const lo = Math.floor(i);
  return (s[lo] as number) + ((s[Math.ceil(i)] as number) - (s[lo] as number)) * (i - lo);
};


/**
 * A class's delays (seconds; the censored ones apart): quantiles and tail shares, and the profile's fit (policyplayer.ts
 * CueDelay): the body a lognormal with the delays' median and sigma from their quartiles (ln(p75 / p25) / 1.349);
 * the misses the share past MISS_SECONDS beyond what that lognormal puts there, their lognormal the median and log sd
 * of the delays past MISS_SECONDS.
 */
export function summarise(delays: readonly number[], censored: number): { n: number; q: number[]; past2: number; past5: number; censored: number; median: number; sigma: number; miss: number; missMedian: number; missSigma: number } {
  const n = delays.length;
  const [q25, q50, q75] = [quantile(delays, 0.25), quantile(delays, 0.5), quantile(delays, 0.75)];
  const sigma = (Math.log(q75) - Math.log(q25)) / 1.349;
  const past = delays.filter((d) => d > MISS_SECONDS);
  const logs = past.map((d) => Math.log(d));
  const lm = logs.reduce((a, b) => a + b, 0) / Math.max(1, logs.length);
  const expected = sigma > 0 ? 1 - normalCdf(Math.log(MISS_SECONDS / q50) / sigma) : 0;
  return {
    n,
    q: [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => quantile(delays, q)),
    past2: delays.filter((d) => d > 2).length / n,
    past5: past.length / n,
    censored: censored / n,
    median: q50,
    sigma,
    miss: Math.max(0, past.length / n - expected),
    missMedian: quantile(past, 0.5),
    missSigma: logs.length > 1 ? Math.sqrt(logs.reduce((a, b) => a + (b - lm) ** 2, 0) / (logs.length - 1)) : 0,
  };
}


/** The summary's lines: per cue class, then per class split controlled / teammate. */
export function summaryLines(rows: readonly DelayRow[]): string[] {
  const s2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : "–");
  const pc = (x: number) => `${(x * 100).toFixed(0)}%`;
  const lines = [`${rows.length} presses in ${new Set(rows.map((r) => r.log)).size} logs (delay: the press less the first frame of the run it could have started in; seconds)`, ""];
  const head = "class      who        n     p10   p25   p50   p75   p90   >2s   >5s   cens  | fit: median sigma  miss  missMedian missSigma";
  lines.push(head);
  const classes = [...new Set(rows.map(classOf))].sort();
  for (const c of classes) {
    for (const who of ["all", "controlled", "teammate"] as const) {
      const mine = rows.filter((r) => classOf(r) === c && (who === "all" || (who === "controlled") === r.controlled));
      if (!mine.length) continue;
      const s = summarise(mine.map((r) => secondsOf(r.delay)), mine.filter((r) => r.censored).length);
      lines.push(`${c.padEnd(10)} ${who.padEnd(10)} ${String(s.n).padStart(4)}  ${s.q.map((x) => s2(x).padStart(5)).join(" ")} ${pc(s.past2).padStart(5)} ${pc(s.past5).padStart(5)} ${pc(s.censored).padStart(5)}  |       ${s2(s.median).padStart(5)} ${s2(s.sigma).padStart(5)} ${pc(s.miss).padStart(5)} ${s2(s.missMedian).padStart(10)} ${s2(s.missSigma).padStart(9)}`);
    }
  }
  return lines;
}

function main(argv: readonly string[]): number {
  const opt = (name: string) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const from = opt("--from");
  const json = opt("--json");
  const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--from" && argv[i - 1] !== "--json");
  let rows: DelayRow[] = [];
  if (from) rows = readFileSync(from, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as DelayRow);
  else {
    const raw = loadGameData();
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
      const t0 = performance.now();
      const mine = earliestRows(fixtureData(raw, fx), short, fx);
      rows.push(...mine);
      process.stderr.write(`reaction-delays ${short}: ${mine.length} presses, ${((performance.now() - t0) / 1000).toFixed(1)} s\n`);
    }
    if (json) writeFileSync(json, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }
  process.stdout.write(summaryLines(rows).join("\n") + "\n");
  if (!from) process.stdout.write("EFSIM-DONE reaction-delays pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
