// Every script with an entry point answers --help from its header (scripts/usage.ts printHelp; round 23, round 22's own
// report point 4: `node scripts/friction.ts --help` failed with parseArgs' "Unknown option" and the usage was read
// from the source). Static: a script's entry point calls printHelp (or wantsHelp) before it runs anything.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { headerUsage } from "../scripts/usage.ts";

const DIR = join(import.meta.dirname, "../scripts");
const ENTRY = "resolve(process.argv[1]) === fileURLToPath(import.meta.url)";

describe("scripts' --help", () => {
  it("is answered by every script with an entry point, from a header that says how to run it", () => {
    const scripts = readdirSync(DIR).filter((f) => f.endsWith(".ts")).sort();
    const entries = scripts.filter((f) => readFileSync(join(DIR, f), "utf8").includes(ENTRY));
    expect(entries.length).toBeGreaterThan(20);
    const silent = entries.filter((f) => !/printHelp\(|wantsHelp\(/.test(readFileSync(join(DIR, f), "utf8")));
    expect(silent, "a script whose entry point doesn't answer --help: add `if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);` (scripts/usage.ts)").toEqual([]);
    const bare = entries.filter((f) => headerUsage(join(DIR, f)).trim().length < 20);
    expect(bare, "a script whose header comment says nothing printHelp could show").toEqual([]);
  });
});

// Round 42 (the round-41-several-targets report point 3: `flip-batches.ts --help` started an hour's run, flip-rules.ts
// read `--help` as its input file): every probe is run as a script, entry guard or not, so each answers --help, and
// before its work: the call comes before the first line that loads the data or starts a replay, a worker or a child
// (or inside its entry guard).
const WORK = /\b(loadGameData|devFixtures|readLogFixture|readDevFixture|logBuffReplay|placeHits|spawnSync|execFileSync)\(|new Worker\(/;

/** Every .ts file under a directory, recursively. */
function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? tsFiles(p) : f.endsWith(".ts") ? [p] : [];
  });
}

describe("probes' --help", () => {
  it("is answered by every probe under scripts/probes/, before its work, from a header comment", () => {
    const probes = tsFiles(join(DIR, "probes")).sort();
    expect(probes.length).toBeGreaterThan(100);
    const late = probes.filter((p) => {
      const lines = readFileSync(p, "utf8").split("\n");
      const help = lines.findIndex((l) => /printHelp\(|wantsHelp\(/.test(l) && !/^\s*(\/\/|\*)/.test(l) && !/^import\s/.test(l));
      if (help < 0) return true;
      const guard = lines.findIndex((l) => l.includes(ENTRY));
      if (guard >= 0 && guard < help) return false;
      const work = lines.findIndex((l) => WORK.test(l) && !/^\s*(\/\/|\*)/.test(l) && !/^\s*(export\s+)?(async\s+)?function\s/.test(l));
      return work >= 0 && work < help;
    });
    expect(late.map((p) => relative(DIR, p)), "a probe that doesn't answer --help before its work: add `import { printHelp } from \"../../usage.ts\";` and `if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);` right after its imports (inside its entry guard where it has one)").toEqual([]);
    const bare = probes.filter((p) => headerUsage(p).trim().length < 20);
    expect(bare.map((p) => relative(DIR, p)), "a probe whose header comment says nothing printHelp could show").toEqual([]);
  });
});
