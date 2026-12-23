// scripts/team-ab.ts: the identity check's normalisation and the numbers read from an `efsim rules` run.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { assumeArgs, checkMode, compareSides, type CliResult, identity, identityOnlyLines, leftOutTeams, locked, type LockedDeps, movedTeams, normalized, parseRules, READER_FILES, readerChanged, readerTeam, readRules, seedsKind, seedsRows, seedTeams, SHORT_SEED_TEAMS, type Side, type SideNumbers, takesRulesJson, TEAMS, teamOperators, ticketPlan, variantResults } from "../scripts/team-ab.ts";
import { SMOKE_FILES } from "../scripts/smoke.ts";
import { testTimeout } from "./helpers/timeout.ts";

const sample = `Rules examples/x.rules.json: Akekuri, Si; Estella controlled; 60 s fight; reaction 0.3 s ± 50%; code at 70dc452 with uncommitted changes

Sustained DPS after the opener (expected crits, 2 seeds of the reaction delay): 61,837 (sd 720, 61,117–62,558)
Robustness (sustained DPS): delay 0 (a bot) 62,841; 0.3 s 61,837 (-1.60%); 0.6 s 61,208 (-2.60%)
Shares (seed 1001): Si 44.9%, Estella 40.1%
Reference: the scenario's own rotation on the timeline (60 s): 3,473,974 (57,900 DPS over its 60 s); the rules' first 60 s: 3,710,228 (+6.80%)
`;

/** A side's rules run, read. */
const numbers = (text: string): SideNumbers => ({ ok: true, numbers: readRules(text) });

describe("team-ab", () => {
  it("reads a rules run's numbers", () => {
    expect(parseRules(sample)).toEqual({ sustained: 61837, sd: 720, bot: 62841, slow: 61208, timeline60: 57900, shares: "Si 44.9%, Estella 40.1%", perSeed: null, engine: "old engine" });
    expect(parseRules(`${sample}Per seed (sustained DPS, seeds 1001–1002): 61117 62558\n`).perSeed).toEqual([61117, 62558]);
    expect(parseRules("nothing").sustained).toBeNull();
  });

  // Round 62 (the round-60-lock-team-ab-rules report point 1): a tree's `--json` record read as its text would be.
  it("reads a rules run's record, rounded as the text rounds it, and a text run by parseRules", () => {
    const record = { kind: "rules", sustained: { mean: 61837.4, sd: 719.6, min: 0, max: 0 }, robust: { bot: 62840.5, normal: 0, slow: 61208.2 }, reference: { total: 3473974, seconds: 60 }, shares: [{ operator: "a", name: "Si", share: 0.4491 }, { operator: "b", name: "Estella", share: 0.401 }], perSeed: [61116.6, 62558.4] };
    expect(readRules(JSON.stringify(record))).toEqual({ ...parseRules(sample), perSeed: [61117, 62558] });
    expect(readRules(JSON.stringify({ ...record, reference: { total: 1, seconds: 300 } })).timeline60).toBeNull();
    expect(readRules(sample)).toEqual(parseRules(sample));
    expect(takesRulesJson(join(dirname(fileURLToPath(import.meta.url)), ".."))).toBe(true);
    expect(takesRulesJson("/nonexistent")).toBe(false);
  });

  it("compares two checkouts' outputs without their provenance", () => {
    expect(normalized(sample)).toBe(normalized(sample.replace("code at 70dc452 with uncommitted changes", "code at c83c9e5")));
    expect(normalized(sample)).not.toBe(normalized(sample.replace("61,837", "61,838")));
    // Round 103: nor is the engine that played it.
    const played = (by: string) => normalized(sample.replace("; code at", `; played on the ${by}; code at`));
    expect([played("lean core"), played("old engine: the core lacks a dodge (the options), a cue (rule 2)")]).toEqual([normalized(sample), normalized(sample)]);
    // Round 54 (the round-53-combo-windows report point 3): a rules header's readings are no difference of the fight.
    const header = sample.split("\n")[0] as string;
    expect(normalized(sample)).toBe(normalized(sample.replace(header, `${header}; assuming typhoeus-sign-cooldown=shared, combo-queue=queue`)));
  });

  // Round 54 (the round-52-tools report point 2): the identity step alone, its rows and the changed line.
  it("ends after the identity step with --identity-only", () => {
    expect(identityOnlyLines([], { variant: [], base: "abc" })).toEqual(["team-ab: --identity-only: unchanged: every team's own fight is the same at abc's code and here; no seed runs."]);
    expect(identityOnlyLines(["a-b (full) simulate"], { variant: ["x=y"] })).toEqual(["team-ab: --identity-only: changed: a-b (full) simulate; no seed runs (without --identity-only: the 32-seed runs of a-b)."]);
  });

  it("runs the 32 seeds only for the teams whose fight moved", () => {
    expect(movedTeams(["a-b (zero) one rules seed", "a-b (full) simulate"], ["a-b", "c-d"])).toEqual(["a-b"]);
    expect(movedTeams([], ["a-b"])).toEqual([]);
  });

  it("runs the default teams' seeds as a short job, more teams as a long one (round 36)", () => {
    expect(seedsKind(TEAMS.length)).toBe("short");
    expect(seedsKind(1)).toBe("short");
    expect(seedsKind(SHORT_SEED_TEAMS + 1)).toBe("job");
  });

  // Round 60 (the round-59-combo-windows report point 2): the default teams take one short ticket, identity and seeds.
  it("runs the identity check and the seeds in one ticket when the seeds would be a short job", () => {
    expect(ticketPlan(TEAMS.length, false)).toBe("one");
    expect(ticketPlan(TEAMS.length, true)).toBe("identity");
    expect(ticketPlan(SHORT_SEED_TEAMS + 1, false)).toBe("two");
  });

  // Round 62 (the round-60-lock-team-ab-rules report point 4): the queue path's tickets through its seam, no queue.
  it("takes its tickets through LockedDeps: one short for the default teams, identity then seeds for a long --team list", async () => {
    const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const tickets: { phase: string | undefined; kind: string; who: string; now: string | undefined }[] = [];
    const out: string[] = [];
    const deps = (moved: string[]): LockedDeps => ({
      run: (cmd, opts) => {
        const at = (flag: string) => cmd[cmd.indexOf(flag) + 1];
        tickets.push({ phase: at("--phase"), kind: opts.kind, who: opts.who, now: at("--now") });
        if (at("--phase") === "identity") writeFileSync(at("--moved") as string, JSON.stringify(moved));
        return Promise.resolve(0);
      },
      snapshot: () => ({ commit: head, head, dirty: false }),
      write: (t) => out.push(t),
    });
    expect(await locked(["--base", "HEAD"], deps([]))).toBe(0);
    expect(tickets).toEqual([{ phase: "both", kind: "short", who: "team-ab", now: head.slice(0, 12) }]);
    // More teams than SHORT_SEED_TEAMS (one named that often): too many for a short seeds job, so the identity check
    // first, then the seeds.
    const five = Array.from({ length: SHORT_SEED_TEAMS + 1 }, () => ["--team", "ink-melt"]).flat();
    tickets.length = 0;
    expect(await locked(["--base", "HEAD", ...five], deps(["ink-melt (full) simulate"]))).toBe(0);
    expect(tickets.map((t) => `${t.phase} ${t.kind}`)).toEqual(["identity short", "seeds job"]);
    // Nothing moved: no seeds ticket, the unchanged line written.
    tickets.length = 0;
    expect(await locked(["--base", "HEAD", ...five], deps([]))).toBe(0);
    expect(tickets.map((t) => t.phase)).toEqual(["identity"]);
    expect(out.at(-1)).toMatch(/team-ab: unchanged: /);
    tickets.length = 0;
    expect(await locked(["--base", "HEAD", "--identity-only"], deps([]))).toBe(0);
    expect(tickets.map((t) => t.phase)).toEqual(["identity"]);
    expect(out.at(-1)).toMatch(/--identity-only: unchanged/);
  }, testTimeout(30_000));

  // Round 56 (the round-55-combo-order report point 3): every team page with a rules file runs by default, the owner's
  // team (Typhoeus, Arcane, Liino, Kay) among them; a --team list that leaves out a team whose kits changed says so.
  it("runs every examples/ team with a rules file by default, and names a left-out team whose kits changed", () => {
    expect(TEAMS).toEqual(expect.arrayContaining(["typhoeus-arcane-liino-kay", "ink-melt", "estella-si-akekuri-arcane", "typhoeus-arcane-liino-perlica", "si-mimino-rossi-akekuri"]));
    expect(teamOperators("typhoeus-arcane-liino-kay")).toEqual(["chr_0034_typhoea", "chr_0032_lizhiyan", "chr_0035_liino", "chr_0040_sweetpie"]);
    const ops: Record<string, string[]> = { a: ["chr_1", "chr_2"], b: ["chr_3"], c: ["chr_2"] };
    const changed = ["packages/data/kits/operators/chr_2.json", "packages/data/kits/equipment/x.json"];
    expect(leftOutTeams(["a"], changed, ["a", "b", "c"], (t) => ops[t] ?? [])).toEqual([{ team: "c", operators: ["chr_2"] }]);
    expect(leftOutTeams(["a", "c"], changed, ["a", "b", "c"], (t) => ops[t] ?? [])).toEqual([]);
  });

  // Round 52 (the round-51-combo-queue report point 1): readings on one tree, and an example that stops playing as a row.
  it("takes --base or --variant, one of them, a variant's readings as --assume arguments", () => {
    expect(checkMode({ base: "abc", variant: [] })).toBe("base");
    expect(checkMode({ variant: ["combo-queue=queue"] })).toBe("variant");
    expect(() => checkMode({ base: "abc", variant: ["a=b"] })).toThrow(/not both/);
    expect(() => checkMode({ variant: [] })).toThrow(/--base <ref>.*--variant/);
    expect(() => checkMode({ variant: ["queue"] })).toThrow(/<id>=<reading>/);
    expect(assumeArgs("a=x,b=y")).toEqual(["--assume", "a=x", "--assume", "b=y"]);
  });

  it("says an example that stops playing on one side instead of failing the run", () => {
    const ok = (text: string): CliResult => ({ ok: true, text });
    const fail = (error: string): CliResult => ({ ok: false, error });
    expect(compareSides(ok("x"), ok("x"), ["plain", "v"])).toEqual({ same: true, note: "the same" });
    expect(compareSides(ok("x"), ok("y"), ["plain", "v"])).toEqual({ same: false, note: "differs" });
    expect(compareSides(ok("x"), fail("Typhoeus combo isn't available at frame 256"), ["plain", "combo-queue=queue"])).toEqual({ same: false, note: "stops playing under combo-queue=queue: Typhoeus combo isn't available at frame 256" });
    expect(compareSides(fail("e"), fail("e"), ["a", "b"]).same).toBe(true);
    const sides: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }];
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }];
    const run = (_tree: string, args: readonly string[]): CliResult => (args.includes("q=queue") && args[0] === "simulate" ? fail("stops") : ok(args.join(" ").replace(/ --assume q=queue/, "")));
    expect(identity(sides, runs, "1001", run)).toEqual(["a-b (full) simulate under q=queue: stops playing under q=queue: stops"]);
  });

  it("tables every side, its change against the first, and a side whose rules run fails", () => {
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }, { team: "c-d", energy: "zero" as const, scenario: "s", rules: "r" }];
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const rows = seedsRows(two, runs, new Set(["a-b"]), "1001", (_r, s) => numbers(s.tree === "/b" ? sample : sample.replace("61,837 (sd 720", "62,455 (sd 700")));
    expect(rows[0]).toBe("| Team | Energy | | Base (x) | Now | Change |");
    expect(rows[1]).toBe("|---|---|---|---|---|---|");
    expect(rows[2]).toBe("| a-b | full | sustained DPS (sd) | 61,837 (720) | 62,455 (700) | +1.00% |");
    expect(rows[3]).toBe("| | | as a bot / at 0.6 s | 62,841 / 61,208 | 62,841 / 61,208 | +0.00% / +0.00% |");
    expect(rows.at(-1)).toBe("| c-d | zero | unchanged (its own fight is the same: the team page's numbers) | | | |");
    const three: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }, { label: "q=free", tree: "/t", assume: ["--assume", "q=free"] }];
    const v = seedsRows(three, runs.slice(0, 1), new Set(["a-b"]), "1001", (_r, s) => (s.label === "q=free" ? { ok: false, error: "no reading free" } : numbers(sample)));
    expect(v[0]).toBe("| Team | Energy | | plain | q=queue | vs plain | q=free | vs plain |");
    expect(v[2]).toBe("| a-b | full | sustained DPS (sd) | 61,837 (720) | 61,837 (720) | +0.00% | fails: no reading free | - |");
  });

  // Round 60 (the round-59-rule-driver report point 1): each start's paired change ± se and the objective across starts.
  it("adds the paired change ± se per start and the objective across starts where every side gave its seeds", () => {
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }, { team: "a-b", energy: "zero" as const, scenario: "s", rules: "r" }];
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const seeds = (xs: number[]) => `${sample}Per seed (sustained DPS, seeds 1001–1004): ${xs.join(" ")}\n`;
    const base = { full: [100, 110, 90, 100], zero: [80, 90, 70, 80] };
    const now = { full: [102, 112, 92, 102], zero: [80, 91, 69, 80] };
    const rows = seedsRows(two, runs, new Set(["a-b"]), "1001", (r, s) => numbers(seeds((s.tree === "/b" ? base : now)[r.energy])));
    expect(rows).toContain("| | | paired change ± se (seeds 1001–1004) | 100 | 102 | +2.00% ± 0.00 (a gain beyond twice its standard error) |");
    expect(rows).toContain("| | | paired change ± se (seeds 1001–1004) | 80 | 80 | +0.00% ± 0.51 (within the noise) |");
    expect(rows.at(-1)).toBe("| a-b | across starts | the objective (mean of both starts per seed) | 90 | 91 | +1.11% ± 0.23 (a gain beyond twice its standard error) |");
    // A side without its seeds (an older base): no paired rows.
    const old = seedsRows(two, runs, new Set(["a-b"]), "1001", (r, s) => numbers(s.tree === "/b" ? sample : seeds(now[r.energy])));
    expect(old.some((l) => l.includes("paired"))).toBe(false);
  });

  // Round 103 (docs/design/lean-core-stage3.md "Which engine plays"): two engines are never paired.
  it("doesn't compare two sides that played on different engines", () => {
    const run = { team: "a-b", energy: "full" as const, scenario: "s", rules: "r" };
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const rows = seedsRows(two, [run], new Set(["a-b"]), "1001", (_r, s) => numbers(s.tree === "/b" ? sample : sample.replace("; code at", "; played on the lean core; code at")));
    expect(rows.slice(2)).toEqual(["| a-b | full | not compared: Base (x) played on the old engine, Now played on the lean core | | | |"]);
  });

  it("plays a team under every variant in one table, which has one engine", () => {
    const sides: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }];
    const runs = (["full", "zero"] as const).map((energy) => ({ team: "a-b", energy, scenario: "s", rules: "r" }));
    const asked: string[] = [];
    const table = [{ kind: "rules-table" }, { perSeed: [[100, 120], [80, 80]], engine: "old engine" }, { perSeed: [[102, 122.4], [80, 80]], engine: "old engine" }].map((x) => JSON.stringify(x)).join("\n");
    const results = variantResults(sides, { variant: ["q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (asked.push(args.join(" ")), { ok: true, text: table }));
    const rows = seedsRows(sides, runs, new Set(["a-b"]), "1001", results);
    expect(asked).toEqual(["rules examples/a-b.scenario.json examples/a-b.rules.json --also examples/a-b-zero.scenario.json --variant q=queue --json --seeds 2 --first-seed 1001"]);
    // A variant that can't play fails its team's table: it is named.
    const failing = variantResults(sides, { variant: ["q=free", "q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (args.includes("q=queue") ? { ok: false, error: "no reading queue" } : { ok: true, text: table }));
    expect(failing(runs[0] as (typeof runs)[number], sides[0] as Side)).toEqual({ ok: false, error: "under q=queue: no reading queue" });
    expect(rows.slice(2)).toEqual([
      "| a-b | full | sustained DPS (sd) | 110 (10) | 112 (10) | +1.82% |",
      "| | | paired change ± se (seeds 1001–1002) | 110 | 112 | +1.82% ± 0.00 (a gain beyond twice its standard error) |",
      "| a-b | zero | sustained DPS (sd) | 80 (0) | 80 (0) | +0.00% |",
      "| | | paired change ± se (seeds 1001–1002) | 80 | 80 | +0.00% ± 0.00 (within the noise) |",
      "| a-b | across starts | the objective (mean of both starts per seed) | 95 | 96 | +1.05% ± 0.00 (a gain beyond twice its standard error) |",
    ]);
  });

  it("smoke runs files that exist", () => {
    expect(SMOKE_FILES.length).toBeGreaterThan(3);
  });
});

// Round 64 (the round-62-rules-lock report point 2): a change to team-ab's reader (itself, the rules command) ran no
// seed when every fight was the same, so the new reader never ran; one team's seeds check it now.
describe("team-ab's own reader changed", () => {
  const size = (t: string) => ({ a: 30, b: 10, c: 20 })[t] ?? 99;
  it("runs the smallest rules list's seeds when the reader changed and no team moved, else as before", () => {
    expect(readerTeam(["a", "b", "c"], size)).toBe("b");
    const r = seedTeams(["a", "b", "c"], [], false, ["scripts/team-ab.ts"], size);
    expect(r.teams).toEqual(["b"]);
    expect(r.note).toMatch(/team-ab's own reader changed \(scripts\/team-ab\.ts\): the seed runs check it on b, though no team's fight moved/);
    expect(seedTeams(["a", "b", "c"], [], false, [], size)).toEqual({ teams: [], note: "" });
    expect(seedTeams(["a", "b", "c"], ["c (full) simulate differs"], false, ["scripts/team-ab.ts"], size)).toEqual({ teams: ["c"], note: "" });
    expect(seedTeams(["a", "b", "c"], [], true, ["scripts/team-ab.ts"], size)).toEqual({ teams: ["a", "b", "c"], note: "" });
  });
  it("reads the reader files that differ from the base, none for a ref git doesn't know", () => {
    expect(READER_FILES).toContain("packages/cli/src/rules.ts");
    expect(readerChanged("HEAD", "HEAD")).toEqual([]);
    expect(readerChanged("no-such-ref-x")).toEqual([]);
  });
});
