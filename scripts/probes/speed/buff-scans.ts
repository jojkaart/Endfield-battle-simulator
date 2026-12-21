// Round 81 (speed, agent A: suspicions 1 and 2): how much of a landing's buff and modifier work is avoidable, and a
// bound on the CPU it costs. A loader hook rewrites five call sites of packages/engine/src (buffs.ts buffModifiers'
// call of buffModifiersOf; damage.ts computeDamage's hitModifiers / scaleZones / zoneTotals; situation.ts
// damageOptions and buffPartsOf's miss; landing.ts landHit's entry) to go through counters in this process, then runs
// one efsim command there (its pool off: pass `--workers 1` to a rules command).
//   node scripts/probes/speed/buff-scans.ts -- <efsim args>
//       the census: landings (landHit); per damage computation (computeDamage) the buffs in the state's list, those
//       active and reaching the hitter, those whose modifiers reached the hit with a nonzero value (the buffs that
//       changed the damage), the modifiers hitModifiers judged and those that reached the hit, the ones with a `when`
//       (decided per hit on its situation); how often the reaching list was the same objects as the last computation's
//       with the same panel and hit context (the zone totals then recomputed with nothing they read changed), and how
//       often hitModifiers' whole input list was; buffModifiersOf's misses with their scans; buffPartsOf's misses
// node scripts/probes/speed/buff-scans.ts --bound <parts> [--repeat k] [--runs n] -- <efsim args>
//       the cost: the command's CPU seconds plain and with the named parts made k more times (default 10) at their
//       site, alternating, n runs each (default 2); the added CPU ÷ k is what those parts cost the run. Parts:
//       `scan` (buffModifiersOf on a miss), `totals` (hitModifiers, scaleZones and zoneTotals of every damage
//       computation), `parts` (buffPartsOf on a miss, its ring saved and put back), `options` (damageOptions whole,
//       its buffModifiers answered from the ring after the first), comma-joined. Run it under the lock:
//       `node scripts/with-lock.ts --kind single node scripts/probes/speed/buff-scans.ts --bound scan,totals,parts,options --runs 3 -- <efsim args>`
// Writes nothing; the command's own output is dropped. Results: docs/design/damage.md "Buffs per hit (round 81)".
import { spawnSync } from "node:child_process";
import { register } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
// heap.ts by path, not @efsim/data: that would load the engine in the measured process before the hook is registered.
import { YOUNG_GENERATION_FLAG } from "../../../packages/data/src/heap.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.env.EFSIM_BUFFSCANS_MODE ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

/** The loader hook's source: exact replacements per file, each one required (a moved line fails the run). */
const HOOKS = String.raw`
const EDITS = {
  "packages/engine/src/buffs.ts": [
    ["  const mods = buffModifiersOf(buffs, operator, frame, cast);", "  const mods = globalThis.__efsimBuffs.scan(buffModifiersOf, buffs, operator, frame, cast);"],
  ],
  "packages/engine/src/damage.ts": [
    ["  const reaching = hitModifiers(data, build, panel, options, ctx);", "  const reaching = globalThis.__efsimBuffs.totals(hitModifiers, scaleZones, zoneTotals, data, build, panel, options, ctx, spec);"],
  ],
  "packages/engine/src/timeline/situation.ts": [
    ["  const buffs = buffModifiers(st.buffs, operator, frame, cast);", "  globalThis.__efsimBuffs.seen(st.buffs, operator, frame);\n  const buffs = buffModifiers(st.buffs, operator, frame, cast);"],
    ["export function damageOptions(", "export function damageOptions(...a) { return globalThis.__efsimBuffs.options(damageOptions__probed, a); }\nfunction damageOptions__probed("],
    ["  for (const kept of buffPartsKept) if (kept.buffs === buffs && kept.frame === frame && kept.operator === operator && kept.ctx === ctx) return kept;",
     "  for (const kept of buffPartsKept) if (kept.buffs === buffs && kept.frame === frame && kept.operator === operator && kept.ctx === ctx) return kept;\n  globalThis.__efsimBuffs.parts(buffPartsOf, buffPartsKept, () => buffPartsNext, (n) => { buffPartsNext = n; }, ctx, buffs, operator, frame);"],
  ],
  "packages/engine/src/timeline/landing.ts": [
    ["export function landHit(ctx: TimelineContext, state: TimelineState, hit: PendingHit): TimelineState {", "export function landHit(ctx: TimelineContext, state: TimelineState, hit: PendingHit): TimelineState {\n  globalThis.__efsimBuffs.landings++;"],
  ],
};
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  if (!url.startsWith("file:")) return r;
  const file = Object.keys(EDITS).find((f) => url.endsWith("/" + f));
  if (!file) return r;
  let source = typeof r.source === "string" ? r.source : Buffer.from(r.source).toString("utf8");
  for (const [from, to] of EDITS[file]) {
    if (source.split(from).length !== 2) throw new Error("buff-scans: " + file + " hasn't exactly one " + JSON.stringify(from.slice(0, 80)));
    source = source.replace(from, () => to);
  }
  return { ...r, source };
}`;

type Fn = (...a: never[]) => unknown;
interface ProbeBuff { readonly id: string; readonly owner: string; readonly target: string; readonly appliedAt: number; readonly expiresAt: number; readonly recipients?: readonly string[]; readonly excluded?: readonly string[]; readonly cast?: number }
interface ProbeModifier { readonly zone: string; readonly value: number; readonly when?: unknown; readonly kitBuff?: { readonly owner: string; readonly id: string } }

/** The census's sums (EFSIM-BUFFSCANS payload). */
interface Census {
  landings: number;
  computations: number;
  listed: number;
  activeReaching: number;
  changedDamage: number;
  judged: number;
  reached: number;
  withWhen: number;
  sameReaching: number;
  sameInput: number;
  scanMisses: number;
  scanned: number;
  partsMisses: number;
  partsScanned: number;
  options: number;
}

/** In the measured process (EFSIM_BUFFSCANS_MODE set): the counters, the hook, and the report at exit (stderr). */
function install(mode: string): void {
  const [kind, partsList, repeatText] = mode.split(":");
  const repeat = kind === "bound" ? Number(repeatText) : 0;
  const parts = new Set((partsList ?? "").split(",").filter(Boolean));
  const census = kind === "count";
  const c: Census = { landings: 0, computations: 0, listed: 0, activeReaching: 0, changedDamage: 0, judged: 0, reached: 0, withWhen: 0, sameReaching: 0, sameInput: 0, scanMisses: 0, scanned: 0, partsMisses: 0, partsScanned: 0, options: 0 };
  let sink: unknown;
  let last: { buffs: readonly ProbeBuff[]; operator: string; frame: number } | undefined;
  const lastReaching = new Map<string, readonly unknown[]>();
  const lastInput = new Map<string, readonly unknown[]>();
  const panelIds = new WeakMap<object, number>();
  let panelCount = 0;
  const sameItems = (a: readonly unknown[] | undefined, b: readonly unknown[]): boolean => a !== undefined && a.length === b.length && a.every((x, i) => x === b[i]);
  const reachesOp = (b: ProbeBuff, op: string) => (b.target === "self" ? b.owner === op : b.target === "team" ? (!b.recipients || b.recipients.includes(op)) && !b.excluded?.includes(op) : true);
  let inParts = false;
  const probe = {
    landings: 0,
    seen(buffs: readonly ProbeBuff[], operator: string, frame: number) {
      last = { buffs, operator, frame };
    },
    scan(f: Fn, ...a: unknown[]) {
      const out = (f as (...x: unknown[]) => unknown)(...a);
      if (census) {
        c.scanMisses++;
        c.scanned += (a[0] as unknown[]).length;
      }
      if (parts.has("scan")) for (let k = 0; k < repeat; k++) sink = (f as (...x: unknown[]) => unknown)(...a);
      return out;
    },
    totals(hm: Fn, scale: Fn, zt: Fn, data: unknown, build: unknown, panel: object, options: { modifiers?: readonly ProbeModifier[] }, ctx: { element: string; skillType: string | null; kind: string; staggered: boolean; decorations?: readonly string[] }, spec: { zoneScale?: readonly unknown[] }) {
      const run = (): ProbeModifier[] => (hm as (...x: unknown[]) => ProbeModifier[])(data, build, panel, options, ctx);
      const reaching = run();
      if (parts.has("totals")) {
        for (let k = 0; k < repeat; k++) {
          const r = run();
          const mods = spec.zoneScale?.length ? (scale as (...x: unknown[]) => unknown[])(r, spec.zoneScale) : r;
          sink = (zt as (m: unknown) => unknown)(mods);
        }
      }
      if (census) {
        c.computations++;
        const inputs = options.modifiers ?? [];
        c.judged += inputs.length;
        c.reached += reaching.length;
        c.withWhen += inputs.filter((m) => m.when !== undefined).length;
        const changed = new Set(reaching.filter((m) => m.kitBuff && m.value !== 0).map((m) => `${m.kitBuff?.owner}:${m.kitBuff?.id}`));
        c.changedDamage += changed.size;
        if (last) {
          const { buffs, operator, frame } = last;
          c.listed += buffs.length;
          c.activeReaching += buffs.filter((b) => b.appliedAt <= frame && b.expiresAt > frame && reachesOp(b, operator)).length;
        }
        let pid = panelIds.get(panel);
        if (pid === undefined) panelIds.set(panel, (pid = ++panelCount));
        const key = `${pid}|${ctx.element}|${ctx.skillType}|${ctx.kind}|${ctx.staggered}|${ctx.decorations?.join(",") ?? ""}|${JSON.stringify(spec.zoneScale ?? null)}`;
        if (sameItems(lastReaching.get(key), reaching)) c.sameReaching++;
        if (sameItems(lastInput.get(key), inputs)) c.sameInput++;
        lastReaching.set(key, reaching);
        lastInput.set(key, inputs);
      }
      return reaching;
    },
    options(f: Fn, a: unknown[]) {
      const out = (f as (...x: unknown[]) => unknown)(...a);
      if (census) c.options++;
      if (parts.has("options")) for (let k = 0; k < repeat; k++) sink = (f as (...x: unknown[]) => unknown)(...a);
      return out;
    },
    parts(f: Fn, ring: unknown[], getNext: () => number, setNext: (n: number) => void, ...a: unknown[]) {
      if (inParts) return;
      if (census) {
        c.partsMisses++;
        c.partsScanned += (a[1] as unknown[]).length;
      }
      if (!parts.has("parts")) return;
      inParts = true;
      const saved = ring.slice();
      const next = getNext();
      for (let k = 0; k < repeat; k++) {
        ring.length = 0;
        sink = (f as (...x: unknown[]) => unknown)(...a);
      }
      ring.length = 0;
      for (const x of saved) ring.push(x);
      setNext(next);
      inParts = false;
    },
  };
  (globalThis as unknown as { __efsimBuffs: typeof probe }).__efsimBuffs = probe;
  process.on("exit", () => {
    c.landings = probe.landings;
    const u = process.cpuUsage();
    process.stderr.write(`EFSIM-BUFFSCANS ${JSON.stringify({ ...c, cpu: (u.user + u.system) / 1e6, sunk: sink === undefined ? 0 : 1 })}\n`);
  });
  register(`data:text/javascript,${encodeURIComponent(HOOKS)}`);
}

/** Runs the command once under the counters; the EFSIM-BUFFSCANS line's payload. */
function measured(mode: string, args: readonly string[]): Census & { cpu: number } {
  const flags = [YOUNG_GENERATION_FLAG, "--import", fileURLToPath(import.meta.url)];
  const r = spawnSync(process.execPath, [...flags, "packages/cli/src/main.ts", ...args], { env: { ...process.env, EFSIM_BUFFSCANS_MODE: mode }, encoding: "utf8", maxBuffer: 1 << 30 });
  const line = r.stderr.split("\n").find((l) => l.startsWith("EFSIM-BUFFSCANS "));
  if (r.status !== 0 || !line) throw new Error(`the command failed (exit ${r.status}): ${r.stderr.slice(-800)}`);
  return JSON.parse(line.slice("EFSIM-BUFFSCANS ".length)) as Census & { cpu: number };
}

function report(c: Census & { cpu: number }): void {
  const per = (n: number, d: number) => (d ? (n / d).toFixed(1) : "-");
  const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : "-");
  const n = c.computations;
  const out = [
    `${c.landings} landings (landHit), ${n} damage computations (computeDamage), ${c.options} damageOptions; ${c.cpu.toFixed(2)} s CPU with the counters`,
    `per computation: ${per(c.listed, n)} buffs listed, ${per(c.activeReaching, n)} active and reaching the hitter, ${per(c.changedDamage, n)} changed the damage (a modifier reaching the hit, value ≠ 0)`,
    `per computation: ${per(c.judged, n)} modifiers judged by hitModifiers, ${per(c.reached, n)} reached the hit, ${per(c.withWhen, n)} with a \`when\` (decided on the hit's situation)`,
    `the reaching list the same objects as the last computation's at the same panel and hit context: ${c.sameReaching} (${pct(c.sameReaching, n)}); hitModifiers' whole input the same: ${c.sameInput} (${pct(c.sameInput, n)})`,
    `buffModifiersOf misses ${c.scanMisses} (${per(c.scanned, c.scanMisses)} buffs scanned each); buffPartsOf misses ${c.partsMisses} (${per(c.partsScanned, c.partsMisses)} each)`,
  ];
  process.stdout.write(out.join("\n") + "\n");
}

function main(): void {
  const argv = process.argv.slice(2);
  const dash = argv.indexOf("--");
  if (dash < 0) throw new Error("usage: the efsim command after `--` (see --help)");
  const { values } = parseArgs({ args: argv.slice(0, dash), options: { bound: { type: "string" }, repeat: { type: "string" }, runs: { type: "string" } } });
  const args = argv.slice(dash + 1);
  if (values.bound === undefined) return report(measured("count", args));
  const repeat = Number(values.repeat ?? 10);
  const runs = Number(values.runs ?? 2);
  const cpu = { plain: [] as number[], repeated: [] as number[] };
  for (let i = 0; i < runs; i++) {
    for (const side of ["plain", "repeated"] as const) {
      const r = measured(side === "plain" ? "bound::0" : `bound:${values.bound}:${repeat}`, args);
      cpu[side].push(r.cpu);
      process.stderr.write(`buff-scans: ${side} run ${i + 1}: ${r.cpu.toFixed(2)} s CPU\n`);
    }
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const added = mean(cpu.repeated) - mean(cpu.plain);
  process.stdout.write(`plain ${cpu.plain.map((x) => x.toFixed(2)).join(", ")} s CPU; ${values.bound} made ${repeat} more times: ${cpu.repeated.map((x) => x.toFixed(2)).join(", ")} s\n`);
  process.stdout.write(`${values.bound} cost the run about ${(added / repeat).toFixed(3)} s (${((100 * added) / repeat / mean(cpu.plain)).toFixed(1)}% of ${mean(cpu.plain).toFixed(2)} s)\n`);
}

const mode = process.env.EFSIM_BUFFSCANS_MODE;
if (mode) install(mode);
else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
