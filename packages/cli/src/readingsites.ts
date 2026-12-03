// Where each open reading is read in the source (round 33, the round-35-order report point 1: combustion-snapshot's
// `last-tick` was the engine's default for ten days while the log check read a Combustion tick's buffs from its
// application, and nothing showed that the reading had a reader on each side): every `readingOf(…, "<id>")` and
// `engineReading(…, "<id>")` call under packages/*/src, by the top-level function it sits in. `efsim assumptions
// --readers` prints them; tests/assumption-readers.test.ts holds each engine assumption's `checkReaders` (the log
// check's functions that must follow the simulation's reading) to them, and every check-side read of a simulation
// reading to its `checkReaders`.

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/** One read of a reading: the file (from the repository root), its top-level function (or "(module)") and line. */
export interface ReadingSite {
  readonly id: string;
  readonly file: string;
  readonly fn: string;
  readonly line: number;
}

const ROOT = new URL("../../..", import.meta.url).pathname;

/** The packages whose sources are scanned. */
const DIRS = ["packages/engine/src", "packages/logs/src", "packages/data/src", "packages/cli/src"];

/** A top-level declaration's name: `[export] [async] function x`, `[export] const x =`, `[export] class x`. */
const TOP = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*[:=]|class\s+([A-Za-z_$][\w$]*))/;
/** A read with its id as a string literal (the call may run over the next line). */
const READ = /\b(?:readingOf|engineReading)\(\s*[^;]*?,\s*"([a-z0-9][a-z0-9-]*)"/g;

/** Every literal read of a reading in one source text, by its top-level function. */
export function sitesIn(file: string, text: string): ReadingSite[] {
  const out: ReadingSite[] = [];
  const lines = text.split("\n");
  let fn = "(module)";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string;
    const top = TOP.exec(line);
    if (top) fn = (top[1] ?? top[2] ?? top[3]) as string;
    if (/^\s*(\/\/|\*)/.test(line)) continue;
    const joined = /\b(?:readingOf|engineReading)\(\s*$|\b(?:readingOf|engineReading)\([^)"]*$/.test(line) ? `${line} ${(lines[i + 1] ?? "").trim()}` : line;
    for (const m of joined.matchAll(READ)) out.push({ id: m[1] as string, file, fn, line: i + 1 });
  }
  return out;
}

/** Every literal read of a reading under packages/*\/src (assumptions.ts's own readingOf left out), in file order. */
export function readingSites(root = ROOT): ReadingSite[] {
  return DIRS.flatMap((dir) =>
    readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".ts"))
      .sort()
      .flatMap((f) => {
        const path = join(root, dir, f);
        const file = relative(root, path);
        if (file === "packages/engine/src/assumptions.ts") return [];
        return sitesIn(file, readFileSync(path, "utf8"));
      }),
  );
}

/** A site as the registry's checkReaders names it: `<file's basename> <function>` (logcheck.ts tickSnapshotSource). */
export const siteName = (s: Pick<ReadingSite, "file" | "fn">) => `${s.file.split("/").pop() as string} ${s.fn}`;

/** Whether a site is the log check's (packages/logs) rather than the simulation's or a tool's. */
export const checkSide = (s: Pick<ReadingSite, "file">) => s.file.startsWith("packages/logs/");

/** `efsim assumptions --readers`' lines for one assumption: its reads by side, each `file function`, deduplicated. */
export function readerLines(id: string, sites: readonly ReadingSite[]): string[] {
  const mine = sites.filter((s) => s.id === id);
  const side = (pick: (s: ReadingSite) => boolean) => [...new Set(mine.filter(pick).map(siteName))];
  const sim = side((s) => s.file.startsWith("packages/engine/"));
  const check = side(checkSide);
  const other = side((s) => !s.file.startsWith("packages/engine/") && !checkSide(s));
  if (!mine.length) return ["  read by: no literal readingOf / engineReading call (a kit's trigger, jump or action `reading`, or an id held in a variable)"];
  return [
    ...(sim.length ? [`  read by the simulation: ${sim.join(", ")}`] : []),
    ...(check.length ? [`  read by the log check: ${check.join(", ")}`] : []),
    ...(other.length ? [`  read elsewhere: ${other.join(", ")}`] : []),
  ];
}
