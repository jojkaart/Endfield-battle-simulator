// scripts/team-ab.ts: the timelines' comparison, the numbers read from an `efsim rules` run, and the table.
import { describe, expect, it } from "vitest";
import { assumeArgs, checkBase, checkMode, checkReadings, compareSides, type CliResult, leftOutTeams, normalized, readRules, type Run, seedsRows, type Side, TEAMS, teamOperators, timelines, variantResults } from "../scripts/team-ab.ts";
import { SMOKE_FILES } from "../scripts/smoke.ts";

const sample = "Simulation of examples/x.scenario.json; 60 s; code at 70dc452 with uncommitted changes\n\nTotal 3,473,974\n";

/** A rules run's `--json` record. */
const dealing = (perSeed: readonly number[]) => ({ perSeed, totals: perSeed.map((dps) => 60 * dps), whole: { seconds: 60 } });
const record = { kind: "rules", ...dealing([61116.6, 62557.4]), dps: {}, robust: { bot: 62840.5, normal: 0, slow: 61208.2 }, reference: { total: 3473974, seconds: 60 }, shares: [{ operator: "a", name: "Si", share: 0.4491 }, { operator: "b", name: "Estella", share: 0.401 }] };
/** What team-ab reads of it, with some of it changed. */
const numbers = (change: object = {}) => readRules(JSON.stringify({ ...record, ...change }));

describe("team-ab", () => {
  it("reads a rules run's record, rounded as the text rounds it", () => {
    const read = { dps: 61837, sd: 720, bot: 62841, slow: 61208, timeline60: 57900, shares: "Si 44.9%, Estella 40.1%", perSeed: [61116.6, 62557.4] };
    expect(numbers()).toEqual({ ok: true, numbers: read });
    // A tree that counted the DPS from the opener's end: the whole fight's instead, and none of its robustness.
    expect(numbers({ dps: undefined, perSeed: [70_000, 70_000] })).toEqual({ ok: true, numbers: { ...read, bot: null, slow: null } });
    expect(numbers({ reference: { total: 1, seconds: 300 } })).toEqual({ ok: true, numbers: { ...read, timeline60: null } });
  });

  // Rule lists play on the lean core since round 103; until round 116 a report fell back to the old engine for some.
  it("compares no number of the old engine", () => {
    expect(numbers({ engine: "lean core" }).ok).toBe(true);
    expect(numbers({ engine: "old engine" })).toEqual({ ok: false, error: expect.stringContaining("on the old engine") });
    // The commit before the one that brought ruleruns.ts.
    expect(() => checkBase("3653cd23^")).toThrow(/--base 3653cd23\^: its rule lists play on the old engine.*round 103/);
    expect(() => checkBase("HEAD")).not.toThrow();
  });

  it("compares two checkouts' outputs without their provenance", () => {
    expect(normalized(sample)).toBe(normalized(sample.replace("code at 70dc452 with uncommitted changes", "code at c83c9e5")));
    expect(normalized(sample)).not.toBe(normalized(sample.replace("3,473,974", "3,473,975")));
    // Round 54 (the round-53-combo-windows report point 3): a header's readings are no difference of the fight.
    const header = sample.split("\n")[0] as string;
    expect(normalized(sample)).toBe(normalized(sample.replace(header, `${header}; assuming typhoeus-sign-cooldown=shared, combo-queue=queue`)));
  });

  it("refuses a reading no list can be played under before anything plays", async () => {
    const run: Run = { team: "ink-melt", energy: "full", scenario: "examples/ink-melt.scenario.json", rules: "examples/ink-melt.rules.json" };
    await expect(checkReadings(["combo-queue=free"], [run])).rejects.toThrow("a rule list can't be played with the engine reading combo-queue=free");
  });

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
    expect(compareSides(ok("x"), ok("x"), ["plain", "v"])).toBe("the same");
    expect(compareSides(ok("x"), ok("y"), ["plain", "v"])).toBe("differs");
    expect(compareSides(ok("x"), fail("Typhoeus combo isn't available at frame 256"), ["plain", "combo-queue=queue"])).toBe("stops playing under combo-queue=queue: Typhoeus combo isn't available at frame 256");
    expect(compareSides(fail("e"), fail("e"), ["a", "b"])).toBe("the same");
    expect(compareSides(fail("e"), fail("f"), ["a", "b"])).toBe("fails on both sides, differently (a: e; b: f)");
    const sides: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }];
    const run = (_tree: string, args: readonly string[]): CliResult => (args.includes("q=queue") ? fail("stops") : ok("x"));
    expect(timelines(sides, run)({ team: "a-b", energy: "full", scenario: "s", rules: "r" })).toEqual(["stops playing under q=queue: stops"]);
  });

  // Round 127 (the round-101-corrosion-stops report point 5): "unchanged" stood on one seed, and 14 of 192 fights moved.
  it("calls a team unchanged only where every seed of both starts and its timeline are the same, else counts the seeds", () => {
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }, { team: "a-b", energy: "zero" as const, scenario: "s", rules: "r" }];
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const table = (now: readonly number[], timeline = "the same") => seedsRows(two, runs, "1001", (r, s) => numbers(dealing(s.tree === "/b" || r.energy === "full" ? [100, 110, 90] : now)), () => [timeline]);
    const unchanged = (energy: string) => `| a-b | ${energy} | unchanged (every seed of its list and its scenario's timeline the same: the team page's numbers) | | | |`;
    expect(table([100, 110, 90]).slice(2)).toEqual([unchanged("full"), unchanged("zero")]);
    const rare = table([100, 110.001, 90]);
    expect(rare.filter((l) => l.includes("differs at all"))).toEqual([0, 1].map((n) => `| | | seeds whose total differs at all; the scenario's timeline |  | ${n} of 3; the same |  |`));
    expect(table([100, 110, 90], "differs").some((l) => l.includes("0 of 3; differs"))).toBe(true);
  });

  it("tables every side, its change against the first, and a side whose rules run fails", () => {
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }, { team: "c-d", energy: "zero" as const, scenario: "s", rules: "r" }];
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const alike = () => ["the same", "the same"];
    const rows = seedsRows(two, runs, "1001", (r, s) => numbers(s.tree === "/b" || r.team === "c-d" ? {} : dealing([61755, 63155])), alike);
    expect(rows[0]).toBe("| Team | Energy | | Base (x) | Now | Change |");
    expect(rows[1]).toBe("|---|---|---|---|---|---|");
    expect(rows[2]).toBe("| a-b | full | DPS (sd) | 61,837 (720) | 62,455 (700) | +1.00% |");
    expect(rows.find((row) => row.includes("as a bot"))).toBe("| | | as a bot / at 0.6 s | 62,841 / 61,208 | 62,841 / 61,208 | +0.00% / +0.00% |");
    expect(rows.at(-1)).toMatch(/^\| c-d \| zero \| unchanged .*\| \| \| \|$/);
    const three: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }, { label: "q=free", tree: "/t", assume: ["--assume", "q=free"] }];
    const v = seedsRows(three, runs.slice(0, 1), "1001", (_r, s) => (s.label === "q=free" ? { ok: false, error: "no reading free" } : numbers()), alike);
    expect(v[0]).toBe("| Team | Energy | | plain | q=queue | vs plain | q=free | vs plain |");
    expect(v[2]).toBe("| a-b | full | DPS (sd) | 61,837 (720) | 61,837 (720) | +0.00% | fails: no reading free | - |");
  });

  // Round 60 (the round-59-rule-driver report point 1): each start's paired change ± se and the objective across starts.
  it("adds the paired change ± se per start and the objective across starts where every side gave its seeds", () => {
    const runs = [{ team: "a-b", energy: "full" as const, scenario: "s", rules: "r" }, { team: "a-b", energy: "zero" as const, scenario: "s", rules: "r" }];
    const two: Side[] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }];
    const base = { full: [100, 110, 90, 100], zero: [80, 90, 70, 80] };
    const now = { full: [102, 112, 92, 102], zero: [80, 91, 69, 80] };
    const rows = seedsRows(two, runs, "1001", (r, s) => numbers(dealing((s.tree === "/b" ? base : now)[r.energy])), () => ["the same"]);
    expect(rows).toContain("| | | paired change ± se (seeds 1001–1004) | 100 | 102 | +2.00% ± 0.00 (a gain beyond twice its standard error) |");
    expect(rows).toContain("| | | paired change ± se (seeds 1001–1004) | 80 | 80 | +0.00% ± 0.51 (within the noise) |");
    expect(rows.at(-1)).toBe("| a-b | across starts | the objective (mean of both starts per seed) | 90 | 91 | +1.11% ± 0.23 (a gain beyond twice its standard error) |");
    // A side whose run failed: no paired rows.
    const failed = seedsRows(two, runs, "1001", (r, s) => numbers(s.tree === "/b" ? { engine: "old engine" } : dealing(now[r.energy])), () => ["the same"]);
    expect(failed.some((l) => l.includes("paired"))).toBe(false);
  });

  it("plays a team under every variant in one table", () => {
    const sides: Side[] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }];
    const runs = (["full", "zero"] as const).map((energy) => ({ team: "a-b", energy, scenario: "s", rules: "r" }));
    const asked: string[] = [];
    const table = [{ kind: "rules-table" }, { perSeed: [[100, 120], [80, 80]] }, { perSeed: [[102, 122.4], [80, 80]] }].map((x) => JSON.stringify(x)).join("\n");
    const results = variantResults(sides, { variant: ["q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (asked.push(args.join(" ")), { ok: true, text: table }));
    const rows = seedsRows(sides, runs, "1001", results, () => ["the same"]);
    expect(asked).toEqual(["rules examples/a-b.scenario.json examples/a-b.rules.json --also examples/a-b-zero.scenario.json --variant q=queue --json --seeds 2 --first-seed 1001"]);
    // A variant that can't play fails its team's table: it is named.
    const failing = variantResults(sides, { variant: ["q=free", "q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (args.includes("q=queue") ? { ok: false, error: "no reading queue" } : { ok: true, text: table }));
    expect(failing(runs[0] as (typeof runs)[number], sides[0] as Side)).toEqual({ ok: false, error: "under q=queue: no reading queue" });
    expect(rows.slice(2).filter((l) => !l.includes("differs at all"))).toEqual([
      "| a-b | full | DPS (sd) | 110 (10) | 112 (10) | +1.82% |",
      "| | | paired change ± se (seeds 1001–1002) | 110 | 112 | +2.00% ± 0.18 (a gain beyond twice its standard error) |",
      "| a-b | zero | DPS (sd) | 80 (0) | 80 (0) | +0.00% |",
      "| | | paired change ± se (seeds 1001–1002) | 80 | 80 | +0.00% ± 0.00 (within the noise) |",
      "| a-b | across starts | the objective (mean of both starts per seed) | 95 | 96 | +1.16% ± 0.11 (a gain beyond twice its standard error) |",
    ]);
  });

  it("smoke runs files that exist", () => {
    expect(SMOKE_FILES.length).toBeGreaterThan(3);
  });
});
