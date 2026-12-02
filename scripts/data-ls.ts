// Lists the files the data sources hold at a kept game version's pins, fetched or not (round 28, the stages report
// point 1: "Tower 24's buff has no BuffData in our checkout" couldn't tell "not in the source" from "not fetched":
// `efsim gamedata who` searches only the sparse checkout of packages/data/tables.json's globs, and the data README's
// `git -C data/… show HEAD:…` is refused in a worktree). The checkouts are blob-filtered but hold their commit's whole
// tree, so `git ls-tree` answers offline; this script runs it in each version's checkout (data/ in this or the main
// checkout, else the pins cache: packages/data/src/versions.ts findPinsDir) and marks each file fetched or not.
//
// Usage: node scripts/data-ls.ts <text|glob>… [--version <id>] [--source rmxlinux|555me] [--limit n]
//   <text>   a substring of the path (case-insensitive), or a glob with `*` (matched against the whole path)
//   --version  a kept version (packages/data/versions.json; default: every kept version)
//   e.g. node scripts/data-ls.ts buff_tower_023      →  `1.7 rmxlinux Json/BuffData/buff_tower_023_….json (not fetched)`
// Prints one line per file (at most --limit, default 50, per version and source) and a count; writes nothing. A file it
// lists as not fetched is fetched by adding its glob to packages/data/tables.json (data/README.md "Adding a table").
//
//        node scripts/data-ls.ts --show <path> [--version <id>] [--source rmxlinux|555me] [--local]
//   One file's text at the version's pins (default the newest; source rmxlinux), fetched or not: `git cat-file` in its
//   checkout (an unfetched blob is fetched from the source then: the network), on stdout, for `> scratch/t.json`. The
//   worktree form of the README's `git -C data/… show HEAD:<path>`, which the worktree guard refuses.
//   --local  never the network (GIT_NO_LAZY_FETCH=1): a blob not here fails with "not local" and the glob the lead
//            adds to packages/data/tables.json (round 29, the round-30 stages report point 1: a round without network
//            rights couldn't try a read safely).

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findPinsDir, parseRegistry, registryFile, SOURCE_REPOS } from "../packages/data/src/versions.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Whether a path matches a pattern: a glob with `*` against the whole path, else a case-insensitive substring. */
export function pathMatches(path: string, pattern: string): boolean {
  if (!pattern.includes("*")) return path.toLowerCase().includes(pattern.toLowerCase());
  const re = new RegExp(`^${pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`, "i");
  return re.test(path);
}

/** The tables.json glob that would fetch a file: its folder and its name up to the first digit run's end (`Json/BuffData/buff_tower_023*`). */
export function fetchGlob(path: string): string {
  const at = path.lastIndexOf("/");
  const [dir, name] = [path.slice(0, at + 1), path.slice(at + 1)];
  const m = /^\D*\d+/.exec(name);
  return `${dir}${m ? m[0] : name.replace(/\.[^.]+$/, "")}*`;
}

/** Every file path of a checkout's HEAD tree (git ls-tree; works on a blob-filtered sparse checkout), or null. */
export function treeFiles(dir: string): string[] | null {
  const r = spawnSync("git", ["ls-tree", "-r", "--name-only", "HEAD"], { cwd: dir, encoding: "utf8", maxBuffer: 512 << 20 });
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean) : null;
}

function main(argv: string[]): number {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { version: { type: "string" }, source: { type: "string" }, limit: { type: "string", default: "50" }, show: { type: "string" }, local: { type: "boolean", default: false } } });
  if (values.show !== undefined) {
    const reg = parseRegistry(readFileSync(registryFile(ROOT), "utf8"));
    const v = reg.versions.find((x) => x.id === (values.version ?? reg.newest));
    if (!v) throw new Error(`data-ls: no kept version ${values.version}`);
    const source = (values.source ?? "rmxlinux") as keyof typeof SOURCE_REPOS;
    if (!(source in SOURCE_REPOS)) throw new Error(`data-ls: --source takes ${Object.keys(SOURCE_REPOS).join(" or ")}`);
    const dir = findPinsDir(v.pins, ROOT);
    if (!dir) throw new Error(`data-ls: ${v.id} isn't fetched (node scripts/fetch-data.ts in the main checkout)`);
    const cwd = join(dir, SOURCE_REPOS[source].repo);
    const r = spawnSync("git", ["cat-file", "-p", `HEAD:${values.show}`], { cwd, encoding: "utf8", maxBuffer: 512 << 20, ...(values.local ? { env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } } : {}) });
    if (r.status !== 0) {
      if (values.local && treeFiles(cwd)?.includes(values.show)) throw new Error(`data-ls: ${v.id} ${source} ${values.show} is in the source but not local (not fetched; --local reads no network): ask the lead to add ${fetchGlob(values.show)} to packages/data/tables.json and run node scripts/fetch-data.ts in the main checkout`);
      throw new Error(`data-ls: ${v.id} ${source} has no ${values.show} (${r.stderr.trim()})`);
    }
    process.stdout.write(r.stdout);
    return 0;
  }
  if (!positionals.length) {
    process.stderr.write("usage: node scripts/data-ls.ts <text|glob>… [--version <id>] [--source rmxlinux|555me] [--limit n]\n");
    return 2;
  }
  const reg = parseRegistry(readFileSync(registryFile(ROOT), "utf8"));
  const versions = reg.versions.filter((v) => values.version === undefined || v.id === values.version);
  if (!versions.length) throw new Error(`data-ls: no kept version ${values.version} (packages/data/versions.json: ${reg.versions.map((v) => v.id).join(", ")})`);
  const sources = (Object.keys(SOURCE_REPOS) as (keyof typeof SOURCE_REPOS)[]).filter((s) => values.source === undefined || s === values.source);
  const limit = Number(values.limit);
  let total = 0;
  for (const v of versions) {
    const dir = findPinsDir(v.pins, ROOT);
    if (!dir) {
      process.stdout.write(`${v.id}: not fetched (node scripts/fetch-data.ts in the main checkout)\n`);
      continue;
    }
    for (const s of sources) {
      const repo = join(dir, SOURCE_REPOS[s].repo);
      const files = treeFiles(repo);
      if (!files) {
        process.stdout.write(`${v.id} ${s}: no git tree at ${repo}\n`);
        continue;
      }
      const hits = files.filter((f) => positionals.some((p) => pathMatches(f, p)));
      total += hits.length;
      for (const f of hits.slice(0, limit)) process.stdout.write(`${v.id} ${s} ${f}${existsSync(join(repo, f)) ? "" : " (not fetched)"}\n`);
      if (hits.length > limit) process.stdout.write(`${v.id} ${s}: … ${hits.length - limit} more (--limit)\n`);
    }
  }
  process.stdout.write(`data-ls: ${total} file(s) matching ${positionals.join(", ")} in ${versions.map((v) => v.id).join(", ")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    process.exitCode = 1;
  }
}
