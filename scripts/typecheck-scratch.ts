// Typechecks scratch scripts (or probes) with the repository's compiler options: scratch/ and scripts/probes/ are left
// out of `npm run typecheck`, so a call into the packages with the wrong shape runs and prints numbers of something
// else (away-and-presses report point 5: `logBuffReplay(data, fx, { assume })` ran on the defaults, and its result's
// `.inferred` was undefined: the BuffReplay is `.replay`). Only the named files' own errors are printed.
//
// Round 54 (the round-52-tools report point 1: a test file's type error passed vitest, which strips types, and
// lint:changed): `typeErrors` is the shared helper, which lint:changed runs on the changed files and the project files
// importing them directly (`importersOf`), in seconds instead of a whole `tsc`.
//
// Usage: node scripts/typecheck-scratch.ts <file.ts> […]      exit 1 on an error, 0 with "no type errors"

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { printHelp } from "./usage.ts";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");

/** The repository's compiler options and its project files (tsconfig.json's include). */
export function projectConfig(root = ROOT): ts.ParsedCommandLine {
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
  if (!config) throw new Error("tsconfig.json didn't parse");
  return config;
}

/** The type errors of these files (absolute or relative to `root`), formatted as tsc prints them, and their count. */
export function typeErrors(files: readonly string[], root = ROOT): { readonly count: number; readonly text: string } {
  const abs = files.map((f) => resolve(root, f));
  const { options, fileNames } = projectConfig(root);
  // Nobody imports a file of declarations: the whole project has them all.
  const program = ts.createProgram([...abs, ...fileNames.filter((f) => f.endsWith(".d.ts"))], options);
  const wanted = new Set(abs);
  const diagnostics = ts.getPreEmitDiagnostics(program).filter((d) => d.file && wanted.has(resolve(d.file.fileName)));
  const host: ts.FormatDiagnosticsHost = { getCanonicalFileName: (f) => f, getCurrentDirectory: () => root, getNewLine: () => "\n" };
  return { count: diagnostics.length, text: diagnostics.length ? ts.formatDiagnostics(diagnostics, host) : "" };
}

/**
 * The project files (`project`, absolute) that import one of `changed` (absolute) by a relative specifier, the
 * `.ts` written or not: a renamed export fails there, not in its own file. Package imports (`@efsim/…`) reach a file
 * through its barrel, which imports it relatively and is found so.
 */
export function importersOf(changed: readonly string[], project: readonly string[], read: (f: string) => string = (f) => readFileSync(f, "utf8")): string[] {
  const targets = new Set(changed.map((f) => resolve(f)));
  const out: string[] = [];
  for (const f of project) {
    if (targets.has(resolve(f))) continue;
    const text = read(f);
    for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      const spec = resolve(dirname(f), m[1] as string);
      if (targets.has(spec) || targets.has(`${spec}.ts`) || targets.has(spec.replace(/\.js$/, ".ts"))) {
        out.push(f);
        break;
      }
    }
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  const files = process.argv.slice(2).map((f) => resolve(f));
  if (!files.length) {
    process.stdout.write("Usage: node scripts/typecheck-scratch.ts <file.ts> […]   (the repository's compiler options; only these files' errors)\n");
    process.exit(1);
  }
  const missing = files.filter((f) => !existsSync(f));
  if (missing.length) {
    process.stderr.write(`typecheck-scratch: no such file: ${missing.join(", ")}\n`);
    process.exit(1);
  }
  const got = typeErrors(files);
  if (got.count) {
    process.stdout.write(got.text);
    process.exitCode = 1;
  } else process.stdout.write(`typecheck-scratch: no type errors in ${files.length} file(s)\n`);
}
