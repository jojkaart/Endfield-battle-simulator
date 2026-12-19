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
// Run: node scripts/probes/player/reaction-delays.ts [ids…] [--json <rows.jsonl>] [--from <rows.jsonl>]
// (every development log by default: about 20 min of one thread, so under the lock:
//  node scripts/with-lock.ts --name reaction-delays --kind single node scripts/probes/player/reaction-delays.ts --json scratch/player/rows.jsonl;
//  --from re-prints the summary from the rows without replaying). Hold-out logs are never read (devFixtures).

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay } from "@efsim/logs";
import { FPS, needsWindow, normalCdf, secondsOf, skillCosts, spAt, startsNow, unavailableBy, windowKey, windowOpen, type TimelineContext, type TimelineState } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

/** One logged press: what gated it last and how long after that gate opened it came. */
export interface DelayRow {
  readonly log: string;
  readonly operator: string;
  readonly kind: "battle" | "combo" | "ultimate" | "finisher";
  readonly skillId: string;
  /** The press's frame in the replay. */
  readonly frame: number;
  /** Frames from the first frame of the run it could have started in to the press. */
  readonly delay: number;
  /** The run reached the look-back's limit: the delay is at least this. */
  readonly censored: boolean;
  /** What held it the frame before the run (several when several did). */
  readonly gates: readonly string[];
  /** The operator was the controlled one at the press. */
  readonly controlled: boolean;
}

export const STEP_FRAMES = 6;
export const LOOK_FRAMES = 20 * FPS;
/** The fit's misses: the delays past this many seconds beyond the body lognormal's share. */
export const MISS_SECONDS = 5;

/** The gates that held a skill at a frame (the state at that frame). */
export function gatesAt(ctx: TimelineContext, st: TimelineState, operator: string, skillId: string, kind: DelayRow["kind"], frame: number): string[] {
  const why: string[] = [];
  if ((st.readyAt[skillId] ?? 0) > frame) why.push("cooldown");
  let costs;
  try {
    costs = skillCosts(ctx, operator, skillId, frame);
  } catch {
    return ["other"];
  }
  if (spAt(st, frame) < costs.spCost) why.push("sp");
  if (kind === "ultimate" && (st.energy[operator] ?? 0) < costs.energyCost) why.push("energy");
  const sk = ctx.kits.get(operator)?.skills.find((x) => x.skillId === skillId);
  if (sk && needsWindow(ctx, operator, sk) && !windowOpen(st, operator, windowKey(ctx, operator, skillId), frame)) why.push("window");
  if (kind === "finisher" && !(st.stagger.until !== null && st.stagger.until > frame)) why.push("stagger");
  try {
    if (unavailableBy(ctx, st, operator, skillId, frame)) why.push("available");
  } catch {
    // An unknown skill's condition: not a gate this probe names.
  }
  if (!why.length) why.push(st.acting[operator] && !st.acting[operator]?.auto ? "lock" : "other");
  return why;
}

/**
 * The cue class a press waited for (the gate that opened last), in the player model's classes (policyplayer.ts
 * cueClassOf reads a rule's cue the same way): a combo's window or cooldown, the combo icon; SP, the gauge; ultimate
 * energy, the ultimate icon; a finisher's Stagger, `stagger`; a kit condition (`available`), `condition`; the operator's own action, `lock`
 * (a chained press, no cue); `forced` and `other` apart.
 */
export function classOf(row: Pick<DelayRow, "kind" | "gates">): string {
  const g = row.gates;
  if (g.includes("forced")) return "forced";
  if (g.includes("censored")) return "censored";
  if (row.kind === "combo" && (g.includes("window") || g.includes("cooldown"))) return "icon";
  if (row.kind === "ultimate" && (g.includes("energy") || g.includes("cooldown"))) return "ultimate";
  if (g.includes("sp")) return "gauge";
  if (g.includes("stagger")) return "stagger";
  if (g.includes("available")) return "condition";
  if (g.includes("cooldown")) return "cooldown";
  if (g.includes("lock")) return "lock";
  return "other";
}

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

/** One log's rows (its replay once). */
export function logRows(short: string, data: ReturnType<typeof loadGameData>, fx: Parameters<typeof logBuffReplay>[1]): DelayRow[] {
  const { replay } = logBuffReplay(data, fx);
  const ctx = replay.context?.();
  if (!ctx) return [];
  const rows: DelayRow[] = [];
  for (const m of replay.made) {
    if (m.cast.unlogged || !m.skillId) continue;
    const ck = m.cast.kind;
    const finisher = ck === "basic" && ctx.data.skills[m.skillId]?.timing?.specification === 8;
    if (ck !== "battle" && ck !== "combo" && ck !== "ultimate" && !finisher) continue;
    const kind: DelayRow["kind"] = finisher ? "finisher" : (ck as DelayRow["kind"]);
    const p = m.frame;
    const a = { operator: m.cast.operator, skill: m.skillId };
    const can = (f: number) => {
      const st = f >= 0 ? replay.stateAt(f) : null;
      return st ? startsNow(ctx, st, a) : false;
    };
    const controlled = replay.stateAt(p)?.controlled === a.operator;
    if (!can(p - 1)) {
      rows.push({ log: short, operator: a.operator, kind, skillId: a.skill, frame: p, delay: 0, censored: false, gates: ["forced"], controlled });
      continue;
    }
    let f = p - 1;
    while (f - STEP_FRAMES >= Math.max(0, p - LOOK_FRAMES) && can(f - STEP_FRAMES)) f -= STEP_FRAMES;
    let lo = f - STEP_FRAMES;
    let hi = f;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (can(mid)) hi = mid;
      else lo = mid;
    }
    const censored = hi - STEP_FRAMES < Math.max(0, p - LOOK_FRAMES) && can(Math.max(0, hi - 1));
    const st = lo >= 0 ? replay.stateAt(lo) : null;
    const gates = censored ? ["censored"] : st ? gatesAt(ctx, st, a.operator, a.skill, kind, lo) : ["start"];
    rows.push({ log: short, operator: a.operator, kind, skillId: a.skill, frame: p, delay: p - hi, censored, gates, controlled });
  }
  return rows;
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
      const mine = logRows(short, fixtureData(raw, fx), fx);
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
