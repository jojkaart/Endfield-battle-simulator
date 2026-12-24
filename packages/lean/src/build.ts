// Builds the Rust core (packages/lean/core) to WebAssembly, once per state of its files: whoever loads the core gets the
// one its files say, and nobody has to remember a build step.
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { threadId } from "node:worker_threads";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../../..");
/** The crate; the name also puts its files among the inputs of every test that loads the core (scripts/test-inputs.ts). */
const CRATE = join(ROOT, "packages/lean/core");
const CACHE = "node_modules/.cache/efsim/lean";
const TARGET = "wasm32-unknown-unknown";
/** How many built cores are kept, those used last: every edit of the core makes two, 2 MB each. */
const MOST_KEPT = 40;
const HOUR_MS = 3_600_000;

/**
 * Where built cores are kept: the main checkout's cache, so that a new worktree or copy of the same core finds it there.
 * packages/data's `mainCheckoutOf` says the same, but this package may import the engine alone.
 */
function keptIn(): string {
  const { stdout } = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" });
  return join(stdout ? dirname(stdout.trim()) : ROOT, CACHE);
}

/** Cargo's own folder, a checkout's alone: cargo locks it, and copies with other cores would wait for each other. */
const OWN_TARGET = join(ROOT, CACHE, "target");

/** Runs cargo in the crate; its own words where it isn't installed. */
function cargo(...args: string[]): SpawnSyncReturns<string> {
  const env = { ...process.env, CARGO_TARGET_DIR: OWN_TARGET, CARGO_TERM_COLOR: "never" };
  const run = spawnSync("cargo", args, { cwd: CRATE, encoding: "utf8", env });
  if (!run.error) return run;
  throw new Error(
    `the lean core is written in Rust, and cargo doesn't start here (${run.error.message}): install rustup ` +
      "(https://rustup.rs), which then fetches the version packages/lean/core/rust-toolchain.toml names",
  );
}

function sources(): string[] {
  const code = readdirSync(join(CRATE, "src"), { recursive: true, encoding: "utf8" });
  const rust = code.filter((file) => file.endsWith(".rs")).sort();
  return ["Cargo.toml", "Cargo.lock", "rust-toolchain.toml", ...rust.map((file) => `src/${file}`)];
}

/** What rustfmt and clippy find in the core, in their own words; undefined: nothing. */
export function lintCore(): string | undefined {
  const checks = [cargo("fmt", "--check"), cargo("clippy", "--release", "--locked", "--target", TARGET, "--", "-D", "warnings")];
  const found = checks.filter((run) => run.status !== 0).map((run) => `${run.stdout}${run.stderr}`);
  return found.length > 0 ? found.join("\n") : undefined;
}

/** Names the crate's files as they are now, and how this file builds them. */
function state(): string {
  const hash = createHash("sha256").update(readFileSync(fileURLToPath(import.meta.url)));
  for (const file of sources()) hash.update(`${file}\n`).update(readFileSync(join(CRATE, file)));
  return hash.digest("hex").slice(0, 16);
}

/** A profile of the crate: what plays, or the same with the core's own checks on, for whatever compares it with the engine. */
export type Build = "release" | "checked";

/** The path of the core built from the crate as it is now. */
export function builtCore(build: Build = "release"): string {
  const now = state();
  const dir = keptIn();
  const kept = join(dir, `${now}-${build}.wasm`);
  if (isThere(kept)) return kept;
  process.stderr.write("building the lean core (once for the files packages/lean/core has now; some 40 s in a fresh checkout)\n");
  // Cargo goes by the files' times, and takes one put back with its old time for built: the name of the state tells it.
  const run = cargo("rustc", "--profile", build, "--locked", "--target", TARGET, "--", "--cfg", `state="${now}"`);
  if (run.status !== 0) {
    const missing = `if the target ${TARGET} is missing: rustup target add ${TARGET}, in packages/lean/core`;
    throw new Error(`the lean core doesn't build (${missing}):\n${run.stderr}`);
  }
  mkdirSync(dir, { recursive: true });
  // Another process may build the same files: each puts a whole file in place.
  const own = `${kept}.${process.pid}-${threadId}`;
  copyFileSync(join(OWN_TARGET, TARGET, build, "lean_core.wasm"), own);
  // A file saved before the copy was made may be in it or not.
  if (state() !== now) {
    rmSync(own);
    return builtCore(build);
  }
  renameSync(own, kept);
  dropOldest(dir, MOST_KEPT);
  return kept;
}

/** Whether a kept file is there; it counts as used now, so that nobody drops it before it is read. */
function isThere(file: string): boolean {
  try {
    const now = new Date();
    utimesSync(file, now, now);
    return true;
  } catch {
    // Not there, or not ours to touch.
    return existsSync(file);
  }
}

/** Removes a folder's files but for so many, the last ones used, and whatever somebody used in the last hour. */
export function dropOldest(dir: string, most: number): void {
  const files = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile()).map(({ name }) => join(dir, name));
  // Another process may drop one meanwhile.
  const used = files.map((file) => ({ file, at: statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0 }));
  const old = used.sort((a, b) => b.at - a.at).slice(most).filter(({ at }) => at < Date.now() - HOUR_MS);
  for (const { file } of old) rmSync(file, { force: true });
}
