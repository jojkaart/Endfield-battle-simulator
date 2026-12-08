// A script's --help from its header comment (damage-factors report point 2: `npm run measure -- --help` queued 5 min
// for the test lock, then failed with "Unknown option '--help'"; the help was the file's header all along). The locked
// scripts (measure, snapshots, premerge, team-ab, verify-at) print it for --help / -h and check their options before
// they queue, so a typo or a help request costs a second.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Whether the arguments ask for help. */
export const wantsHelp = (argv: readonly string[]) => argv.includes("--help") || argv.includes("-h");

/**
 * The usage part of a script's leading comment block: from its first line holding "Usage:" to the block's end (the whole
 * block when none does), without the comment markers. `file`: a path or an import.meta.url.
 */
export function headerUsage(file: string): string {
  const path = file.startsWith("file:") ? fileURLToPath(file) : file;
  const header: string[] = [];
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.startsWith("//")) {
      if (header.length) break;
      continue;
    }
    header.push(line.replace(/^\/\/ ?/, ""));
  }
  const at = header.findIndex((l) => l.includes("Usage:"));
  return (at >= 0 ? header.slice(at) : header).join("\n").trimEnd();
}

/** The header's usage lines (`  node scripts/<name>.ts <sub> …`, the comment markers off) as their subcommand words, each once. */
export function headerSubcommands(file: string): string[] {
  const path = file.startsWith("file:") ? fileURLToPath(file) : file;
  const name = path.slice(path.lastIndexOf("/") + 1);
  const subs = headerUsage(path)
    .split("\n")
    .flatMap((l) => {
      const m = new RegExp(`^\\s+node scripts/${name.replace(/\./g, "\\.")} ([a-z][a-z-]*)(?:\\s|$)`).exec(l);
      return m ? [m[1] as string] : [];
    });
  return [...new Set(subs)];
}

/**
 * A subcommand's part of a script's header (round 64, the round-62-guards-paperwork report point 5: `friction.ts
 * outcomes --help` failed with "Unknown option"): each usage line naming `<sub>` with the lines indented deeper under
 * it, the blocks of one subcommand joined; "" when no usage line names it.
 */
export function subcommandUsage(file: string, sub: string): string {
  const path = file.startsWith("file:") ? fileURLToPath(file) : file;
  const name = path.slice(path.lastIndexOf("/") + 1);
  const usage = new RegExp(`^(\\s+)node scripts/${name.replace(/\./g, "\\.")} (\\S+)`);
  const out: string[] = [];
  let indent = -1;
  for (const l of headerUsage(path).split("\n")) {
    const m = usage.exec(l);
    if (m) indent = m[2] === sub ? (m[1] as string).length : -1;
    else if (indent >= 0 && (!l.trim() || l.length - l.trimStart().length <= indent)) indent = -1;
    if (indent >= 0) out.push(l);
  }
  return out.join("\n");
}

/**
 * For the entry of a script with subcommands: `<script> --help` prints the header's usage (printHelp), `<script> <sub>
 * … --help` that subcommand's part of it (subcommandUsage), before the subcommand runs anything; says so (the caller
 * exits 0). tests/script-help.test.ts runs every subcommand a header names.
 */
export function printSubcommandHelp(argv: readonly string[], file: string): boolean {
  if (printHelp(argv.slice(0, 1), file)) return true;
  const sub = argv[0];
  if (sub === undefined || !wantsHelp(argv)) return false;
  const part = subcommandUsage(file, sub);
  if (!part) return false;
  process.stdout.write(part + "\n");
  return true;
}

/** For a script's entry: with --help / -h, print the usage and say so (the caller exits 0). */
export function printHelp(argv: readonly string[], file: string): boolean {
  if (!wantsHelp(argv)) return false;
  process.stdout.write(headerUsage(file) + "\n");
  return true;
}
