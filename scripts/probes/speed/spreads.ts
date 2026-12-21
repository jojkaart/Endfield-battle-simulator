// Round 79 (the state-sharing census): how often the engine and the log check copy records by object spread, and what
// those copies cost. A loader hook rewrites every `...x` / `...x.y` spread in an object literal of packages/engine/src
// and packages/logs/src (destructuring rests left alone) into `...__efsimSpread(x, "<file>:<line>")`, then runs one
// efsim command in that process (its pool off: pass `--workers 1` to a rules command).
//   node scripts/probes/speed/spreads.ts [--top n] -- <efsim args>
//       per site: spreads, keys copied, keys per spread, STATE where the spread value is a TimelineState (an object
//       with `scheduled` and `triggerState`); per file; the totals (round 79: 4 seeds of the Si team's rules run, 1.47 M
//       spreads, 341 k of 26 keys or more; c77c's `zmdlogs totals` 0.79 M, 134 k)
//   node scripts/probes/speed/spreads.ts --maps -- <efsim args>
//       the TimelineState hidden classes the spreads saw (V8 %HaveSameMap; round 79: 9, one of them 87% of the spreads)
//   node scripts/probes/speed/spreads.ts --double <min keys> [--repeat k] [--runs n] -- <efsim args>
//       the cost: the command's CPU seconds plain (spreads counted, none added) and with every spread of an object of
//       at least <min keys> keys made k more times (default 10) at its site, alternating, n runs each (default 2): the
//       added CPU ÷ k is what those spreads cost the run (round 79, under the lock, 4 seeds of the Si rules run with
//       --workers 1: ≥ 26 keys 0.25 s of 12.0 s, every spread at most 0.43 s; c77c: 0.23 s and 0.33 s of 17.7 s). The
//       added copies run at one megamorphic site, so a bound: the small objects' share most of all.
// Writes nothing; the command's own output is dropped.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { printHelp } from "../../usage.ts";
import { alternate, atExit, boundLines, commandArgs, install, measured, probeMode } from "./hook.ts";

if (printHelp(probeMode() ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

/** The loader hook's source, registered as a data: URL in the measured process. */
const HOOKS = String.raw`
const ROOTS = ["/packages/engine/src/", "/packages/logs/src/"];
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  if (!url.startsWith("file:") || !ROOTS.some((p) => url.includes(p)) || !url.endsWith(".ts")) return r;
  const file = url.slice(url.indexOf("/packages/") + 1);
  const lines = (typeof r.source === "string" ? r.source : Buffer.from(r.source).toString("utf8")).split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    lines[i] = line.replace(/([{,]\s*)\.\.\.([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*)(?=\s*[,}])/g, (m, pre, expr, offset) => {
      const before = line.slice(0, offset);
      const after = line.slice(offset + m.length);
      if (/(const|let|var)\s*\{[^}]*$/.test(before)) return m;
      if (/^\s*\}\s*(:[^=]*)?=(?![=>])/.test(after)) return m;
      if (/^\s*\}\s*[\])]/.test(after) && /[(\[,]\s*\{[^{}]*$/.test(before)) return m;
      if (/^\s*\}\s*(:\s*[^)]*)?\)\s*(:\s*[^=]*)?=>/.test(after) && /\(\s*\{[^}]*$/.test(before)) return m;
      return pre + "...globalThis.__efsimSpread(" + expr + ", " + JSON.stringify(file + ":" + (i + 1)) + ")";
    });
  }
  return { ...r, source: lines.join("\n") };
}`;

interface Site { calls: number; keys: number; state: number; arrays: number }

/** In the measured process: the counters, the hook, and the payload at its exit. */
function start(mode: string): void {
  const g = globalThis as unknown as { __efsimSpread: (v: unknown, site: string) => unknown };
  const isState = (v: object) => "scheduled" in v && "triggerState" in v;
  if (mode.startsWith("double:")) {
    const [, min, repeat] = mode.split(":").map(Number);
    let sink: unknown;
    let doubled = 0;
    g.__efsimSpread = (v) => {
      if (v === null || typeof v !== "object" || Array.isArray(v)) return v;
      let n = 0;
      for (const _ in v) if (++n >= (min as number)) break;
      if (n >= (min as number)) {
        for (let k = 0; k < (repeat as number); k++) sink = { ...v };
        doubled++;
      }
      return v;
    };
    atExit(() => ({ doubled, sunk: sink === undefined ? 0 : 1 }));
  } else {
    const sites = new Map<string, Site>();
    // %HaveSameMap needs --allow-natives-syntax, which the --maps run passes.
    const sameMap = mode === "maps" ? (new Function("a", "b", "return %HaveSameMap(a, b)") as (a: object, b: object) => boolean) : undefined;
    const maps: { o: object; n: number }[] = [];
    g.__efsimSpread = (v, site) => {
      if (v === null || typeof v !== "object") return v;
      let s = sites.get(site);
      if (!s) sites.set(site, (s = { calls: 0, keys: 0, state: 0, arrays: 0 }));
      s.calls++;
      if (Array.isArray(v)) {
        s.arrays++;
        return v;
      }
      let n = 0;
      for (const _ in v) n++;
      s.keys += n;
      if (isState(v)) {
        s.state++;
        if (sameMap) {
          const m = maps.find((r) => sameMap(r.o, v));
          if (m) m.n++;
          else maps.push({ o: v, n: 1 });
        }
      }
      return v;
    };
    atExit(() => ({ rows: [...sites].map(([site, s]) => ({ site, ...s })), maps: maps.map((m) => m.n).sort((a, b) => b - a) }));
  }
  install(HOOKS);
}

function report({ rows, maps }: { readonly rows: (Site & { site: string })[]; readonly maps: number[] }, top: number): void {
  const sum = (f: (s: Site) => number) => rows.reduce((a, s) => a + f(s), 0);
  const out: string[] = [];
  out.push(`${rows.length} sites; ${sum((s) => s.calls)} spreads, ${sum((s) => s.keys)} keys copied; ${sum((s) => s.state)} of a TimelineState`);
  if (maps.length) out.push(`TimelineState hidden classes: ${maps.length}; spreads per class ${maps.join(", ")}`);
  const byFile = new Map<string, Site>();
  for (const s of rows) {
    const f = s.site.replace(/:\d+$/, "");
    const e = byFile.get(f) ?? { calls: 0, keys: 0, state: 0, arrays: 0 };
    byFile.set(f, { calls: e.calls + s.calls, keys: e.keys + s.keys, state: e.state + s.state, arrays: e.arrays + s.arrays });
  }
  out.push("", "by file (keys copied, spreads, of a state):");
  for (const [f, e] of [...byFile].sort((a, b) => b[1].keys - a[1].keys).slice(0, top)) out.push(`  ${String(e.keys).padStart(10)} ${String(e.calls).padStart(9)} ${String(e.state).padStart(8)}  ${f}`);
  out.push("", "by site (keys copied, spreads, keys per spread):");
  for (const s of rows.sort((a, b) => b.keys - a.keys).slice(0, top)) out.push(`  ${String(s.keys).padStart(10)} ${String(s.calls).padStart(9)} ${(s.keys / Math.max(1, s.calls - s.arrays)).toFixed(1).padStart(6)} ${s.state ? "STATE" : "     "}  ${s.site}`);
  process.stdout.write(out.join("\n") + "\n");
}

function main(): void {
  const { own, command } = commandArgs();
  const { values } = parseArgs({ args: own, options: { top: { type: "string" }, maps: { type: "boolean" }, double: { type: "string" }, repeat: { type: "string" }, runs: { type: "string" } } });
  // %HaveSameMap, the --maps mode's.
  if (values.double === undefined) return report(measured(import.meta.url, values.maps ? "maps" : "count", command, values.maps ? ["--allow-natives-syntax"] : []), Number(values.top ?? 30));
  const repeat = Number(values.repeat ?? 10);
  const r = alternate("spreads", Number(values.runs ?? 2), (side) => measured<{ doubled: number }>(import.meta.url, `double:${side === "plain" ? 1e9 : Number(values.double)}:${repeat}`, command), { plain: "plain", added: "doubled" });
  process.stdout.write(boundLines(r.plain.map((x) => x.cpu), r.added.map((x) => x.cpu), repeat, { head: `plain {plain} s CPU; ${r.added.at(-1)?.doubled ?? 0} spreads of ≥ ${values.double} keys each made ${repeat} more times: {added} s`, what: "those spreads" }).join("\n") + "\n");
}

const mode = probeMode();
if (mode) start(mode);
else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
