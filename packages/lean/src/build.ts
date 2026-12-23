// Builds the Rust core (packages/lean/core) to WebAssembly, once per state of its files: whoever loads the core gets the
// one its files say, and nobody has to remember a build step.
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../../..");
/** The crate; the name also puts its files among the inputs of every test that loads the core (scripts/test-inputs.ts). */
const CRATE = join(ROOT, "packages/lean/core");
const KEPT = join(ROOT, "node_modules/.cache/efsim/lean");
const TARGET = "wasm32-unknown-unknown";

/** Runs cargo in the crate; its own words where it isn't installed. */
function cargo(...args: string[]): SpawnSyncReturns<string> {
  const env = { ...process.env, CARGO_TARGET_DIR: join(KEPT, "target"), CARGO_TERM_COLOR: "never" };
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

/** Names the crate's files as they are now. */
function state(): string {
  const hash = createHash("sha256");
  for (const file of sources()) hash.update(`${file}\n`).update(readFileSync(join(CRATE, file)));
  return hash.digest("hex").slice(0, 16);
}

/** A profile of the crate: what plays, or the same with the core's own checks on, for whatever compares it with the engine. */
export type Build = "release" | "checked";

/** The path of the core built from the crate as it is now. */
export function builtCore(build: Build = "release"): string {
  const now = state();
  const kept = join(KEPT, `${now}-${build}.wasm`);
  if (existsSync(kept)) return kept;
  process.stderr.write("building the lean core (once for the files packages/lean/core has now; some 40 s in a fresh checkout)\n");
  const run = cargo("build", "--profile", build, "--locked", "--target", TARGET);
  if (run.status !== 0) {
    const missing = `if the target ${TARGET} is missing: rustup target add ${TARGET}, in packages/lean/core`;
    throw new Error(`the lean core doesn't build (${missing}):\n${run.stderr}`);
  }
  // A file saved while cargo ran may be in it or not.
  if (state() !== now) return builtCore(build);
  mkdirSync(KEPT, { recursive: true });
  // Another process may build the same files: each puts a whole file in place.
  const own = `${kept}.${process.pid}`;
  copyFileSync(join(KEPT, "target", TARGET, build, "lean_core.wasm"), own);
  renameSync(own, kept);
  return kept;
}
