// A paired timing's noise: whether alternating runs of two sides tell a change from the machine's load, and what other
// processes used the CPU meanwhile. scripts/bench.ts prints both, scripts/probes/speed/hook.ts the first.
//
// Round 84 (the round-78-c-per-landing-core report point 4, the round-78-a-replay-speed report point 1 and the
// round-79-state-sharing report point 2): bench printed medians and one ratio. A first bench of 3 pairs read CPU ×0.90
// for a change its census bounded at 1.3%, and 6 pairs then read ×0.98 with pairs from ×0.88 to ×1.07; nothing in
// either output said the ratio was inside the noise, nor that another worktree's jobs ran beside the locked one.
//
// The rule: the mean of the pairs' log ratios with its 95% interval (Student's t on n − 1 degrees). An interval that
// holds 1 is undecided. A spread rule (the ratio's distance from 1 against each side's (max − min) / median) never
// gets better with more runs; this one does, and it says about how many pairs would decide.
//
// Pure but for cpuTimes, and it imports no package: a measured process may load it before its loader hook.

import { readdirSync, readFileSync, readlinkSync } from "node:fs";
import { basename } from "node:path";

/** Student's t at 97.5% for 1, 2, … degrees of freedom; 2.1 past the table. */
const T975 = [12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14];

/** Pairs past this many aren't worth a bench: the profile's per-function times answer instead. */
export const MAX_PAIRS = 20;

/** B against A over runs taken in turn: each pair's ratio, and the mean ratio's 95% interval. */
export interface PairedRatio {
  readonly pairs: readonly number[];
  /** The pairs' geometric mean, and its 95% interval (undefined for a single pair). */
  readonly mean: number;
  readonly interval?: readonly [number, number];
  /** The interval leaves 1 out. */
  readonly decided: boolean;
  /** About how many pairs would decide a change of this size at this noise (undecided ones with a measured spread only). */
  readonly pairsNeeded?: number;
}

export function pairedRatio(a: readonly number[], b: readonly number[]): PairedRatio {
  const pairs = Array.from({ length: Math.min(a.length, b.length) }, (_, i) => (b[i] as number) / (a[i] as number)).filter((r) => Number.isFinite(r) && r > 0);
  const logs = pairs.map(Math.log);
  const n = logs.length;
  const mean = logs.reduce((s, x) => s + x, 0) / Math.max(1, n);
  if (n < 2) return { pairs, mean: Math.exp(mean), decided: false };
  const sd = Math.sqrt(logs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const half = ((T975[n - 2] ?? 2.1) * sd) / Math.sqrt(n);
  const decided = Math.abs(mean) > half;
  return {
    pairs,
    mean: Math.exp(mean),
    interval: [Math.exp(mean - half), Math.exp(mean + half)],
    decided,
    ...(!decided && mean !== 0 ? { pairsNeeded: Math.max(n + 1, Math.ceil((2.3 * sd / Math.abs(mean)) ** 2)) } : {}),
  };
}

const x = (r: number) => `×${r.toFixed(2)}`;

/** `pairs ×0.95–×0.99, 3 of 3 below 1; mean ×0.97, 95% ×0.93–×1.01`. */
export function pairWords(p: PairedRatio): string {
  if (p.pairs.length < 2) return "one pair: no spread to read";
  const below = p.pairs.filter((r) => r < 1).length;
  const [lo, hi] = p.interval as readonly [number, number];
  return `pairs ${x(Math.min(...p.pairs))}–${x(Math.max(...p.pairs))}, ${below} of ${p.pairs.length} below 1; mean ${x(p.mean)}, 95% ${x(lo)}–${x(hi)}`;
}

/** The verdict on a pair of sides' CPU: decided, or what would decide it. */
export function verdictWords(p: PairedRatio): string {
  if (p.decided) return `decided: CPU ${p.mean < 1 ? "less" : "more"}, the 95% interval leaves 1 out`;
  const need = p.pairsNeeded;
  const more = p.pairs.length < 2 ? "more runs (-n)" : need !== undefined && need <= MAX_PAIRS ? `about ${need} pairs (-n ${need}) at this noise` : `over ${MAX_PAIRS} pairs at this noise`;
  return `UNDECIDED, the change is inside the noise: it takes ${more}, a quieter machine (--lock), or the changed functions' own times at both commits (node scripts/profile.ts --base <ref> -- <command>)`;
}

/** The machine's busy CPU seconds so far (/proc/stat), and each live process's (/proc/<pid>/stat), Linux only. */
export interface CpuTimes {
  readonly busy: number;
  readonly processes: ReadonlyMap<number, { readonly cpu: number; readonly parent: number; readonly what: string }>;
}

export function cpuTimes(): CpuTimes | undefined {
  try {
    // cpu  user nice system idle iowait irq softirq steal …, in ticks of 10 ms.
    const f = (/^cpu +(.*)$/m.exec(readFileSync("/proc/stat", "utf8"))?.[1] ?? "").split(" ").map(Number) as number[];
    const at = (i: number) => f[i] ?? 0;
    const processes = new Map<number, { cpu: number; parent: number; what: string }>();
    for (const d of readdirSync("/proc")) {
      if (!/^\d+$/.test(d)) continue;
      try {
        const stat = readFileSync(`/proc/${d}/stat`, "utf8");
        const s = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
        const words = readFileSync(`/proc/${d}/cmdline`, "utf8").split("\0").filter(Boolean).map((w) => (w.startsWith("/") ? basename(w) : w)).join(" ");
        let cwd = "";
        try {
          cwd = basename(readlinkSync(`/proc/${d}/cwd`));
        } catch {
          // another user's
        }
        processes.set(Number(d), { cpu: (Number(s[11]) + Number(s[12])) / 100, parent: Number(s[1]), what: `${cwd ? `${cwd}: ` : ""}${words.length > 60 ? `${words.slice(0, 57)}…` : words || stat.slice(stat.indexOf("(") + 1, stat.lastIndexOf(")"))}` });
      } catch {
        // gone meanwhile
      }
    }
    return { busy: (at(0) + at(1) + at(2) + at(5) + at(6)) / 100, processes };
  } catch {
    return undefined;
  }
}

/** The CPU other processes used beside one run: seconds in all, and the live ones that used most. */
export interface OtherCpu {
  readonly wall: number;
  readonly seconds: number;
  readonly processes: readonly { readonly what: string; readonly cpu: number }[];
}

/**
 * What ran beside a run of `wall` seconds whose own commands used `own` CPU seconds, from the times before and after:
 * the machine's busy time less the run's own, and the live processes by the CPU they added, `self` and its descendants
 * left out (a process that started and ended in between counts in the seconds alone).
 */
export function otherCpu(before: CpuTimes, after: CpuTimes, own: number, wall: number, self: number): OtherCpu {
  const mine = (pid: number): boolean => {
    for (let p: number | undefined = pid, n = 0; p !== undefined && p > 1 && n < 64; p = after.processes.get(p)?.parent, n++) if (p === self) return true;
    return false;
  };
  const processes = [...after.processes].filter(([pid]) => !mine(pid)).map(([pid, p]) => ({ what: p.what, cpu: p.cpu - (before.processes.get(pid)?.cpu ?? 0) }));
  return { wall, seconds: Math.max(0, after.busy - before.busy - own), processes: processes.filter((p) => p.cpu >= 0.5).sort((a, b) => b.cpu - a.cpu) };
}

/** Other processes using less than this many cores through the runs aren't named. */
export const QUIET_CORES = 0.5;

/** A line on what else used the CPU through the runs, or undefined when the machine was quiet. */
export function othersLine(runs: readonly OtherCpu[], locked: boolean): string | undefined {
  const wall = runs.reduce((s, r) => s + r.wall, 0);
  const cores = runs.reduce((s, r) => s + r.seconds, 0) / Math.max(wall, 1e-9);
  if (!runs.length || cores < QUIET_CORES) return undefined;
  const by = new Map<string, number>();
  for (const r of runs) for (const p of r.processes) by.set(p.what, (by.get(p.what) ?? 0) + p.cpu);
  const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `  not alone${locked ? ", though under --lock (these don't take it)" : ""}: other processes used ${cores.toFixed(1)} cores through the runs${top.length ? ` (most: ${top.map(([w, c]) => `${w} ${c.toFixed(0)} s`).join("; ")})` : ""}: read the CPU pairs, not the wall times`;
}
