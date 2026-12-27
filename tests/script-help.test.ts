// Every script with an entry point answers --help from its header (scripts/usage.ts printHelp; round 23, round 22's own
// report point 4: `node scripts/friction.ts --help` failed with parseArgs' "Unknown option" and the usage was read
// from the source). Static: a script's entry point calls printHelp (or wantsHelp) before it runs anything.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { headerSubcommands, headerUsage, strangeOption, subcommandUsage } from "../scripts/usage.ts";

const DIR = join(import.meta.dirname, "../scripts");
/** The guard line a new script takes (scripts/scratch-template.ts's), quoted by the messages below. */
const GUARD = "if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {";
/**
 * An entry guard: a code line comparing process.argv[1] with import.meta.url or import.meta.filename, whatever its
 * spelling (`?? ""`, `new URL(…).pathname`, a `file://${…}` template; round 84, the round-74-d-si-rossi report point 4
 * and the round-81-b-compiled-kits report point 2: one literal spelling was matched, and the message didn't say which).
 */
const isGuard = (line: string) => /process\.argv\[1\].*===?.*import\.meta\.(url|filename)|import\.meta\.(url|filename).*===?.*process\.argv\[1\]/.test(line) && !/^\s*(\/\/|\*)/.test(line);
const hasEntry = (file: string) => readFileSync(file, "utf8").split("\n").some(isGuard);

/** Scripts whose header names subcommands but whose entry doesn't answer `<sub> --help` yet, with why. */
// Round 66 (the backlog-after-round-64 point 3): runstate.ts, the last one, answers now.
const SUBCOMMANDS_UNANSWERED: Readonly<Record<string, string>> = {};

describe("scripts' --help", () => {
  it("is answered by every script with an entry point, from a header that says how to run it", () => {
    const scripts = readdirSync(DIR).filter((f) => f.endsWith(".ts")).sort();
    const entries = scripts.filter((f) => hasEntry(join(DIR, f)));
    expect(entries.length).toBeGreaterThan(20);
    const silent = entries.filter((f) => !/printHelp\(|wantsHelp\(|printSubcommandHelp\(/.test(readFileSync(join(DIR, f), "utf8")));
    expect(silent, `a script whose entry point (\`${GUARD}\`) doesn't answer --help: add \`if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);\` (scripts/usage.ts)`).toEqual([]);
    const bare = entries.filter((f) => headerUsage(join(DIR, f)).trim().length < 20);
    expect(bare, "a script whose header comment says nothing printHelp could show").toEqual([]);
  });

  // Round 64 (the round-62-guards-paperwork report point 5: `friction.ts outcomes --help` failed with "Unknown option",
  // and `journal.ts new --help` wrote an entry file named help): each subcommand a header's usage lines name answers
  // `<sub> --help` with its usage, running nothing.
  it("is answered for each subcommand a script's header names (`<script> <sub> --help`)", () => {
    const scripts = readdirSync(DIR).filter((f) => f.endsWith(".ts") && hasEntry(join(DIR, f))).sort();
    const withSubs = scripts.map((f) => [f, headerSubcommands(join(DIR, f))] as const).filter(([, subs]) => subs.length >= 2);
    expect(withSubs.map(([f]) => f)).toContain("friction.ts");
    // Only a script whose entry calls printSubcommandHelp is run: another's subcommand may act on `--help` (runstate.ts
    // start --help records a run named --help).
    const answers = (f: string) => readFileSync(join(DIR, f), "utf8").includes("printSubcommandHelp(process.argv.slice(2), import.meta.url)");
    expect(withSubs.filter(([f]) => !answers(f) && !(f in SUBCOMMANDS_UNANSWERED)).map(([f]) => f), "a script whose header names subcommands: call `printSubcommandHelp(process.argv.slice(2), import.meta.url)` (scripts/usage.ts) at its entry").toEqual([]);
    const wrong: string[] = [];
    for (const [f, subs] of withSubs.filter(([f]) => answers(f)))
      for (const sub of subs) {
        const r = spawnSync(process.execPath, [join(DIR, f), sub, "--help"], { cwd: join(DIR, ".."), encoding: "utf8" });
        if (r.status !== 0 || !r.stdout.includes(`node scripts/${f} ${sub}`)) wrong.push(`${f} ${sub} --help: exit ${r.status}, ${(r.stderr || r.stdout).split("\n")[0]}`);
      }
    expect(wrong, "a subcommand that doesn't answer --help with its usage: call `printSubcommandHelp(process.argv.slice(2), import.meta.url)` (scripts/usage.ts) at the entry").toEqual([]);
    expect(subcommandUsage(join(DIR, "friction.ts"), "summary")).toMatch(/^\s+node scripts\/friction\.ts summary /);
    expect(subcommandUsage(join(DIR, "friction.ts"), "summary")).not.toContain("friction.ts carry");
  });
});

// Round 155: at-commit, and any script that looks for the words it knows, ignored the rest without a word.
describe("an option a script doesn't have", () => {
  it("is one its text names neither as --name nor as a parseArgs key, before the --", () => {
    const text = '// Usage: node x.ts [--from <ref>] [--no-cache]\nparseArgs({ options: { out: { type: "string" }, "in-child": { type: "boolean" } } });';
    expect(strangeOption(["a", "--from", "b", "--cache", "--no-out", "--in-child", "--out=c", "-n", "--", "--whatever"], text)).toBeUndefined();
    expect(strangeOption(["a", "--chec"], text)).toBe("--chec");
    expect(strangeOption(["--from-ref=x"], text)).toBe("--from-ref=x");
    expect(strangeOption(["--node"], text)).toBe("--node");
  });

  it("ends a script or a probe before it does anything, and no command behind with-lock's", () => {
    const run = (...args: string[]) => spawnSync(process.execPath, args, { cwd: join(DIR, ".."), encoding: "utf8" });
    for (const file of ["scripts/setup-worktree.ts", "scripts/runstate.ts", "scripts/probes/order/flip-rules.ts"]) {
      const r = run(file, "x", "--no-such-thing");
      expect([r.status, r.stdout], file).toEqual([2, ""]);
      expect(r.stderr).toMatch(/ has no option --no-such-thing, so nothing was run; its own: --help\n$/);
    }
    // It has one of its own, read before the wait: the command's isn't taken for it.
    expect(run("scripts/with-lock.ts", "--no-such-thing", "true").stderr).toMatch(/with-lock: unknown option --no-such-thing/);
    expect(run("scripts/with-lock.ts", "--workers", "x", "node", "--no-such-thing").stderr).toMatch(/--workers takes/);
  });
});

// Round 42 (the round-41-several-targets report point 3: `flip-batches.ts --help` started an hour's run, flip-rules.ts
// read `--help` as its input file): every probe is run as a script, entry guard or not, so each answers --help, and
// before its work: the call comes before the first line that loads the data or starts a replay, a worker or a child
// (or inside its entry guard).
const WORK = /\b(loadGameData|devFixtures|readLogFixture|readDevFixture|logBuffReplay|placeHits|spawnSync|execFileSync)\(|new Worker\(/;

/** Whether a probe's text does work before it answers --help, or never answers it. */
function answersLate(text: string): boolean {
  const lines = text.split("\n");
  const help = lines.findIndex((l) => /printHelp\(|wantsHelp\(/.test(l) && !/^\s*(\/\/|\*)/.test(l) && !/^import\s/.test(l));
  if (help < 0) return true;
  const guard = lines.findIndex(isGuard);
  if (guard >= 0 && guard <= help) return false;
  const work = lines.findIndex((l) => WORK.test(l) && !/^\s*(\/\/|\*)/.test(l) && !/^\s*(export\s+)?(async\s+)?function\s/.test(l));
  return work >= 0 && work < help;
}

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
    const late = probes.filter((p) => answersLate(readFileSync(p, "utf8")));
    expect(late.map((p) => relative(DIR, p)), `a probe that doesn't answer --help before its work: add \`import { printHelp } from "../../usage.ts";\` and \`if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);\` right after its imports, or inside its entry guard (\`${GUARD}\`)`).toEqual([]);
    const bare = probes.filter((p) => headerUsage(p).trim().length < 20);
    expect(bare.map((p) => relative(DIR, p)), "a probe whose header comment says nothing printHelp could show").toEqual([]);
  });

  it("takes the help inside an entry guard of any spelling, and none in a comment", () => {
    const probe = (guard: string) => `function helper() {\n  spawnSync("x");\n}\n${guard} {\n  if (!printHelp(process.argv.slice(2), import.meta.url)) main();\n}\n`;
    for (const g of [GUARD.slice(0, -2), 'if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url))', "if (import.meta.url === `file://${process.argv[1]}`)", "if (process.argv[1] && resolve(process.argv[1]) === new URL(import.meta.url).pathname)", "if (process.argv[1] === import.meta.filename)"]) expect(answersLate(probe(g)), g).toBe(false);
    for (const g of ["if (true)", `// ${GUARD}\nif (true)`]) expect(answersLate(probe(g)), g).toBe(true);
  });
});
