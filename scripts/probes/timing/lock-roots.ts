// Round 69 (open-problems "The unaided simulation of the logs" point 5): the unaided simulation's cast-lock holds split
// into roots and drift, and the roots by kind. A lock hold is a press the previous cast's lock held (UnaidedPress gate
// `lock`, own > 0). A root: the operator's previous started press began within 2 frames of its logged frame and this
// press was judged from its own logged frame (no earlier hold carried into it); drift: the rest. Each hold is also
// attributed to its run's root (the earliest press of the late run of the operator's presses ending at it: a lock
// root, its kind, or another gate). The kinds: a chain step reached through attack presses the log doesn't show
// ("fill": the logged step past its window, the same step again, steps missing from the log, after a skill), a chain
// step before its window opens, a step held by a skill's lock, a skill held by a cast's lock.
// `--chains`: the logged consecutive basic presses whose second came after the first's chain window had ended: the next
// step against a chain head, inside the first's action and after it (the evidence for timing.ts chainAfter's rule).
// Reads the unaided runs measure kept (`npm run measure -- --at <ref> --unaided`; nothing replayed, no lock) or a
// `zmdlogs unaided --all --json` file; the development logs only (keptUnaided refuses a hold-out).
// Run: node scripts/probes/timing/lock-roots.ts (--from <ref> | --jsonl <file>) [--pairs n] [--operator <id part>] [--chains]
//   --from      the measured commit whose kept unaided runs it reads
//   --jsonl     a file of `zmdlogs unaided --json` lines instead
//   --pairs     how many (operator, previous → held skill) root pairs to print (default 25)
//   --operator  only operators whose id contains this text
//   --chains    the chain-continuation table instead
// Round 69 at d099c54: 2807 lock holds (2098 s), 769 roots (565 s); by their runs' roots 1536 holds (1472 s) behind a
// fill, 1153 (535 s) behind another lock root; at e2d34a9 (a chain step's chain goes on through its action): 2002 lock
// holds (1105 s), 778 roots (327 s), 440 of them (75 s) a chain step before its window opens.
import { loadGameData } from "@efsim/data";
import { devFixtures, keptUnaided, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "../../usage.ts";

/** Frames a press may start after its logged frame and still count as on time (the placement's grain). */
export const ON_TIME = 2;

type Data = ReturnType<typeof loadGameData>;
type Press = Pick<UnaidedPress, "operator" | "skillId" | "kind" | "logged" | "start" | "own" | "gate" | "fillers" | "as">;

/** A press that started late (more than ON_TIME after its logged frame). */
export function late(p: Press): boolean {
  return p.start !== null && p.start > p.logged + ON_TIME;
}

/** Each operator's presses of a run in logged order. */
export function byOperator(run: Pick<UnaidedRun, "presses">): Map<string, Press[]> {
  const out = new Map<string, Press[]>();
  for (const p of run.presses) out.set(p.operator, [...(out.get(p.operator) ?? []), p]);
  for (const ps of out.values()) ps.sort((a, b) => a.logged - b.logged);
  return out;
}

const short = (s: string) => s.replace(/^chr_\d+_[a-z]+_/, "");

/** A basic attack of the chain (skillSpecification 1) with a window naming a chain step after it. */
function chainWindow(data: Data, skillId: string, next: string): { from: number; to: number } | undefined {
  const t = data.skills[skillId]?.timing;
  if (!t || t.specification !== 1) return undefined;
  return t.windows.find((w) => !w.conditional && w.skills.includes(next));
}

/** A lock root's kind (see the header). */
export function rootKind(data: Data, prev: Press, p: Press): string {
  const x = prev.as ?? prev.skillId;
  if (p.kind !== "basic") return `${p.kind} held by a ${prev.kind} cast's lock`;
  if (p.fillers) {
    if (prev.kind !== "basic") return `fill: a chain step after a ${prev.kind}`;
    if (chainWindow(data, x, p.skillId)) return "fill: the next step past its window";
    if (x === p.skillId) return "fill: the same step again";
    return "fill: steps missing from the log";
  }
  if (prev.kind === "basic") return chainWindow(data, x, p.skillId) ? "a chain step before its window opens" : "a basic held by a basic's lock";
  return `a basic held by a ${prev.kind}'s lock`;
}

interface Tally {
  n: number;
  frames: number;
}
const add = (m: Map<string, Tally>, k: string, f: number) => {
  const e = m.get(k) ?? { n: 0, frames: 0 };
  e.n++;
  e.frames += f;
  m.set(k, e);
  return e;
};
const s = (f: number) => (f / 30).toFixed(0);

export function lockRootLines(data: Data, runs: readonly UnaidedRun[], opts: { readonly pairs?: number; readonly operator?: string } = {}): string[] {
  let [holds, frames, roots, rootFrames] = [0, 0, 0, 0];
  const kinds = new Map<string, Tally>();
  const runRoots = new Map<string, Tally>();
  const pairs = new Map<string, Tally & { logGap: number[]; simGap: number[] }>();
  const ops = new Map<string, Tally & { rn: number; rf: number }>();
  for (const r of runs) {
    if (r.several) continue;
    for (const [op, all] of byOperator(r)) {
      if (opts.operator && !op.includes(opts.operator)) continue;
      const ps = all.filter((p) => p.start !== null);
      ps.forEach((p, i) => {
        if (p.gate !== "lock" || p.own <= 0) return;
        holds++;
        frames += p.own;
        const o = ops.get(op) ?? { n: 0, frames: 0, rn: 0, rf: 0 };
        o.n++;
        o.frames += p.own;
        ops.set(op, o);
        const prev = ps[i - 1];
        const base = (p.start as number) - p.own;
        const isRoot = prev !== undefined && !late(prev) && base <= p.logged + ON_TIME;
        // Its run's root: walk back while the press and the one before it are both late.
        let k = i;
        while (k > 0 && late(ps[k - 1] as Press) && late(ps[k] as Press)) k--;
        const root = ps[k] as Press;
        const rootPrev = ps[k - 1];
        let behind: string;
        if (k === i && !isRoot) behind = "another operator's press first (the simulation's frame)";
        else if (root.own > 0 && root.gate !== "lock") behind = `a ${root.gate} gate`;
        else if (root.own > 0 && rootPrev) behind = `lock root: ${rootKind(data, rootPrev, root)}`;
        else behind = "another operator's press first (the simulation's frame)";
        add(runRoots, behind, p.own);
        if (!isRoot || !prev) return;
        roots++;
        rootFrames += p.own;
        o.rn++;
        o.rf += p.own;
        add(kinds, rootKind(data, prev, p), p.own);
        const key = `${short(op).padEnd(12)} ${short(prev.as ?? prev.skillId)} → ${short(p.skillId)}${p.fillers ? " [fill]" : ""}`;
        const e = pairs.get(key) ?? { n: 0, frames: 0, logGap: [], simGap: [] };
        e.n++;
        e.frames += p.own;
        e.logGap.push(p.logged - prev.logged);
        e.simGap.push((p.start as number) - (prev.start as number));
        pairs.set(key, e);
      });
    }
  }
  const med = (a: readonly number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? NaN;
  const out = [`lock holds ${holds} (${s(frames)} s); roots ${roots} (${s(rootFrames)} s), drift ${holds - roots} (${s(frames - rootFrames)} s)`, "", "roots by kind (count, own seconds):"];
  for (const [k, e] of [...kinds].sort((a, b) => b[1].frames - a[1].frames)) out.push(`  ${k.padEnd(48)} ${String(e.n).padStart(5)} ${s(e.frames).padStart(5)} s`);
  out.push("", "every lock hold by its run's root (count, own seconds):");
  for (const [k, e] of [...runRoots].sort((a, b) => b[1].frames - a[1].frames)) out.push(`  ${k.padEnd(64)} ${String(e.n).padStart(5)} ${s(e.frames).padStart(5)} s`);
  out.push("", "per operator: lock holds (count, s), roots (count, s):");
  for (const [op, o] of [...ops].sort((a, b) => b[1].frames - a[1].frames)) out.push(`  ${op.padEnd(24)} ${String(o.n).padStart(5)} ${s(o.frames).padStart(5)} s   roots ${String(o.rn).padStart(4)} ${s(o.rf).padStart(4)} s`);
  out.push("", "root pairs (operator, previous → held press): count, own s, the log's gap and the simulation's (medians, frames):");
  for (const [k, e] of [...pairs].sort((a, b) => b[1].frames - a[1].frames).slice(0, opts.pairs ?? 25)) out.push(`  ${k.padEnd(56)} ${String(e.n).padStart(4)} ${(e.frames / 30).toFixed(1).padStart(6)} s  log ${String(med(e.logGap)).padStart(4)}  sim ${String(med(e.simGap)).padStart(4)}`);
  return out;
}

/** The chain-continuation table (--chains): consecutive basic presses past the first's chain window. */
export function chainLines(data: Data, runs: readonly UnaidedRun[]): string[] {
  const tab = new Map<string, number>();
  for (const r of runs) {
    if (r.several) continue;
    for (const ps of byOperator(r).values()) {
      for (let i = 1; i < ps.length; i++) {
        const [x, y] = [ps[i - 1] as Press, ps[i] as Press];
        if (x.kind !== "basic" || y.kind !== "basic") continue;
        const tx = data.skills[x.skillId]?.timing;
        if (!tx || tx.specification !== 1 || data.skills[y.skillId]?.timing?.specification !== 1) continue;
        const w = tx.windows.find((v) => !v.conditional && v.skills.some((k) => /attack\d/.test(k)));
        const next = w?.skills[0];
        if (!w || !next || /attack1(_ult)?$/.test(next)) continue;
        const gap = y.logged - x.logged;
        if (gap <= w.to) continue;
        const what = y.skillId === next ? "the next step" : /attack1(_ult)?$/.test(y.skillId) ? "a chain head" : "another basic";
        const where = gap <= tx.durationFrames ? "inside the first's action" : "after the first's action";
        tab.set(`${where.padEnd(26)} ${what}`, (tab.get(`${where.padEnd(26)} ${what}`) ?? 0) + 1);
      }
    }
  }
  return ["consecutive basic presses, the second after the first's chain window ended:", ...[...tab].sort().map(([k, n]) => `  ${k.padEnd(44)} ${n}`)];
}

function main(): void {
  const args = process.argv.slice(2);
  const valueOf = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const from = valueOf("--from");
  const jsonl = valueOf("--jsonl");
  if (!from === !jsonl) {
    process.stderr.write("lock-roots: --from <ref> or --jsonl <file> (see --help)\n");
    process.exit(2);
  }
  const data = loadGameData();
  let runs: UnaidedRun[];
  if (jsonl) runs = readFileSync(jsonl, "utf8").trim().split("\n").map((l) => JSON.parse(l) as UnaidedRun);
  else {
    const files = devFixtures().map((d) => d.file);
    const { kept, missing } = keptUnaided(files, {}, { from: from as string });
    if (missing.length) process.stderr.write(`lock-roots: ${missing.length} of ${files.length} logs have no kept run at ${from} (\`npm run measure -- --at ${from} --unaided\`)\n`);
    runs = [...kept.values()];
  }
  const operator = valueOf("--operator");
  const lines = args.includes("--chains") ? chainLines(data, runs) : lockRootLines(data, runs, { pairs: Number(valueOf("--pairs") ?? 25), ...(operator ? { operator } : {}) });
  process.stdout.write(`${lines.join("\n")}\n`);
}

// The entry guard: run as a script, it answers --help and runs main; imported, it runs nothing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
