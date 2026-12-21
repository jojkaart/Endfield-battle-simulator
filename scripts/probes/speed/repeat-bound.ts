// What a named function costs a run (round 84, the round-81-a-buffs-per-hit report point 2): one efsim command played
// plain and with every outermost call of the named functions made k more times, in turn; the CPU added ÷ k is what those
// calls cost, their callees included: a bound on what removing or caching them saves. No probe to write: a loader hook
// (hook.ts wrapHook) puts a wrapper in each function's place.
//   node scripts/probes/speed/repeat-bound.ts --fn <file>:<function>[,<function>…] [--fn …] [--repeat k] [--runs n] -- <efsim args>
//       e.g. --fn expr.ts:test,evaluate --fn timeline/context.ts:kitSkill; the file from packages/engine/src, or a
//       repository path (packages/logs/src/clock.ts); --repeat default 10, --runs default 3 a side; a rules command
//       with `--workers 1`; under the lock: `node scripts/with-lock.ts --kind single node scripts/probes/speed/…`
//   node scripts/probes/speed/repeat-bound.ts --fn … --count -- <efsim args>
//       the calls instead (all, and outermost: inside none of the others), with the run's landings (landHit's calls)
//   --cached-ok   a function that writes a binding of its module (a ring, a cache: situation.ts buffPartsOf) is refused:
//       its second call reads what the first one kept and costs next to nothing (such a one needs its cache saved and
//       put back, buff-scans.ts `parts`); this runs it all the same. The check reads the function's own text, not its
//       callees', and a function that changes its arguments or a random stream isn't seen: only repeat a pure one.
// Writes nothing; the command's own output is dropped.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { printHelp } from "../../usage.ts";
import { alternate, atExit, boundLines, commandArgs, countCalls, measured, probeMode, repeatCalls, type Calls, type Target } from "./hook.ts";

if (printHelp(probeMode() ? [] : process.argv.slice(2), import.meta.url)) process.exit(0);

const LANDING: Target = ["packages/engine/src/timeline/landing.ts", "landHit"];

/** `--fn`'s values as targets: each file from packages/engine/src unless it is a repository path. */
export function targetsOf(fns: readonly string[]): Target[] {
  return fns.flatMap((v) => {
    const [file, names] = v.split(":");
    if (!file || !names) throw new Error(`--fn takes <file>:<function>[,<function>…], not ${v}`);
    return names.split(",").map((n): Target => [file.startsWith("packages/") ? file : `packages/engine/src/${file}`, n]);
  });
}

/** The module's bindings a top-level function writes: a `let` it assigns, a module collection it adds to, clears or sets. */
export function writtenBindings(source: string, name: string): string[] {
  const start = new RegExp(`^(?:export )?function ${name}(?=[(<])`, "m").exec(source);
  if (!start) throw new Error(`no top-level function ${name}`);
  const body = source.slice(start.index, source.indexOf("\n}", start.index) + 2);
  return [...source.matchAll(/^(?:export )?(?:let|const|var) ([A-Za-z_$][\w$]*)/gm)]
    .map((m) => m[1] as string)
    .filter((b) => new RegExp(`(?<![\\w$.])${b.replace(/\$/g, "\\$")}(?:\\[[^\\]]*\\])?(?:\\.(?:set|add|push|unshift|pop|shift|splice|clear|delete|length\\s*=(?!=)|\\w+\\s*=(?![=>]))|\\s*(?:[-+*/%&|^]|\\?\\?|\\|\\||&&)?=(?![=>])|\\+\\+|--)`).test(body));
}

function main(): void {
  const { own, command } = commandArgs();
  const { values } = parseArgs({ args: own, options: { fn: { type: "string", multiple: true, default: [] }, repeat: { type: "string" }, runs: { type: "string" }, count: { type: "boolean" }, "cached-ok": { type: "boolean" } } });
  const targets = targetsOf(values.fn);
  if (!targets.length) throw new Error("--fn <file>:<function> names what to repeat (see --help)");
  for (const [file, name] of targets) {
    if (!existsSync(file)) throw new Error(`--fn: no ${file} (from the repository's root)`);
    const written = writtenBindings(readFileSync(file, "utf8"), name);
    if (written.length && !values.count && !values["cached-ok"]) throw new Error(`${name} (${file}) writes its module's ${written.join(", ")}: a repeat reads what the first call kept, no measure of its work (--cached-ok runs it all the same)`);
  }
  const mode = (o: object) => JSON.stringify({ targets, ...o });
  if (values.count) {
    const r = measured<{ calls: [string, Calls][] }>(import.meta.url, mode({ count: true }), command);
    const landings = r.calls.find(([n]) => n === LANDING[1])?.[1].all ?? 0;
    process.stdout.write([`${landings} landings (landHit calls); calls (all, outermost, all per landing):`, ...r.calls.filter(([n]) => n !== LANDING[1] || targets.some(([, t]) => t === n)).sort((a, b) => b[1].all - a[1].all).map(([n, c]) => `  ${String(c.all).padStart(10)} ${String(c.outer).padStart(10)} ${(c.all / Math.max(1, landings)).toFixed(1).padStart(7)}  ${n}`)].join("\n") + "\n");
    return;
  }
  const repeat = Number(values.repeat ?? 10);
  const r = alternate("repeat-bound", Number(values.runs ?? 3), (side) => measured<{ repeated: number }>(import.meta.url, mode({ repeat: side === "plain" ? 0 : repeat }), command));
  const names = targets.map(([, n]) => n).join(", ");
  process.stdout.write(boundLines(r.plain.map((x) => x.cpu), r.added.map((x) => x.cpu), repeat, { head: `${names}: plain {plain} s CPU; ${r.added.at(-1)?.repeated ?? 0} outermost calls each made ${repeat} more times: {added} s`, what: "those calls" }).join("\n") + "\n");
}

const given = probeMode();
if (given) {
  const o = JSON.parse(given) as { targets: Target[]; repeat?: number; count?: boolean };
  if (o.count) {
    const calls = countCalls("repeat-bound", o.targets.filter(([, n]) => n !== LANDING[1]), [LANDING]);
    atExit(() => ({ calls: [...calls] }));
  } else {
    const n = repeatCalls("repeat-bound", o.targets, o.repeat ?? 0);
    atExit(() => n);
  }
} else if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
