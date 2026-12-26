// scripts/team-ab.ts: the timelines' comparison, the numbers read from an `efsim rules` run, and the table.
import { describe, expect, it } from "vitest";
import { assumeArgs, changeText, checkBase, checkMode, checkReadings, compareSides, type CliResult, headRows, leftOutTeams, listRows, normalized, type Played, readRules, runsOf, type Side, TEAMS, teamOperators, timelineCells, variantResults } from "../scripts/team-ab.ts";
import { SMOKE_FILES } from "../scripts/smoke.ts";

const sample = "Simulation of examples/x.scenario.json; 60 s; code at 70dc452 with uncommitted changes\n\nTotal 3,473,974\n";

const [PLAIN, QUEUE] = [{ label: "plain", tree: "/t", assume: [] }, { label: "q=queue", tree: "/t", assume: ["--assume", "q=queue"] }] as const satisfies Side[];
const [BASE, NOW] = [{ label: "Base (x)", tree: "/b", assume: [] }, { label: "Now", tree: "/n", assume: [] }] as const satisfies Side[];

describe("team-ab", () => {
  it("reads both starts of a rules run's record", () => {
    const record = { perSeed: [100, 110], secondStart: [80, 90], robust: { bot: 62840.5, normal: 0, slow: 61208.2 }, shares: [{ name: "Si", share: 0.4491 }, { name: "Estella", share: 0.401 }] };
    expect(readRules(JSON.stringify(record))).toEqual({ starts: [[100, 110], [80, 90]], robust: "62,841 / 61,208", shares: "Si 44.9%, Estella 40.1%" });
    expect(readRules(JSON.stringify({ ...record, secondStart: null })).starts).toEqual([[100, 110]]);
  });

  // Until round 123 a DPS was counted from the opener's end; until round 103 the old engine played the lists.
  it("refuses a base whose DPS is another measure", () => {
    expect(() => checkBase("870aa994^")).toThrow(/--base 870aa994\^: its DPS isn't the same measure.*round 123/);
    expect(() => checkBase("870aa994")).not.toThrow();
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
    const run = { scenario: "examples/ink-melt.scenario.json", rules: "examples/ink-melt.rules.json" };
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
    expect(checkMode({ base: ["abc", "def"], variant: [] })).toBe("base");
    expect(checkMode({ base: [], variant: ["combo-queue=queue"] })).toBe("variant");
    expect(() => checkMode({ base: ["abc"], variant: ["a=b"] })).toThrow(/not both/);
    expect(() => checkMode({ base: [], variant: [] })).toThrow(/--base <ref>.*--variant/);
    expect(() => checkMode({ base: [], variant: ["queue"] })).toThrow(/<id>=<reading>/);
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
    const run = (_tree: string, args: readonly string[]): CliResult => (args.includes("q=queue") ? fail("stops") : ok("Simulation\nTotal 3,473,974 damage in 59 s"));
    expect(timelineCells([PLAIN, QUEUE, PLAIN], "s", run)).toEqual(["3,473,974", "- | stops playing under q=queue: stops", "3,473,974 | the same"]);
  });

  // Round 139: "unchanged" stood on the fast player alone, and was 23 of 64 fights for the casual one.
  it("says for each player how many fights differ, and what of", () => {
    const dealt = (...starts: number[][]) => ({ starts });
    const base = dealt([100, 110, 90, 100], [80, 90, 70, 80]);
    expect(changeText(base, base)).toBe("0 of 8 fights differ");
    // A change that rounds away is a fight that differs.
    expect(changeText(base, dealt([100, 110.001, 90, 100], [80, 90, 70, 80]))).toMatch(/^1 of 8 fights differ: \+0\.00% ± 0\.00/);
    expect(changeText(base, dealt([102, 112, 92, 102], [80, 91, 69, 80]))).toBe("6 of 8 fights differ: +1.11% ± 0.23 (a gain beyond twice its standard error); full +2.00% ± 0.00, zero +0.00% ± 0.51");
    expect(changeText(dealt([100, 110]), dealt([102, 112.2]))).toBe("2 of 2 fights differ: +2.00% ± 0.10 (a gain beyond twice its standard error)");
    const play = (side: Side, player: string): Played => ({ ok: true, dealt: player === "casual" && side === NOW ? dealt([102, 112, 92, 102], [80, 91, 69, 80]) : { ...base, robust: "1 / 2" } });
    expect(listRows("a-b", [BASE, NOW], play, { "full energy": ["3", "3 | the same"] })).toEqual([
      "| a-b | tight | 90 | 90 | 0 of 8 fights differ |",
      "|  | logs | 90 | 90 | 0 of 8 fights differ |",
      "|  | casual | 90 | 91 | 6 of 8 fights differ: +1.11% ± 0.23 (a gain beyond twice its standard error); full +2.00% ± 0.00, zero +0.00% ± 0.51 |",
      "|  | 60 s timeline, full energy | 3 | 3 | the same |",
    ]);
  });

  it("has a column a side, a failing one its error, and the fast player's bot and shares where they moved", () => {
    const sides = [PLAIN, QUEUE, { ...QUEUE, label: "q=free" }];
    expect(headRows(sides)).toEqual(["| List | | plain | q=queue | against plain | q=free | against plain |", "|---|---|---|---|---|---|---|"]);
    const play = (side: Side): Played => (side.label === "q=free" ? { ok: false, error: "no reading free" } : { ok: true, dealt: { starts: [[100]], shares: "Si 100%", robust: side === PLAIN ? "1 / 2" : "3 / 2" } });
    const rows = listRows("a-b", sides, play);
    expect(rows[0]).toBe("| a-b | tight | 100 | 100 | 0 of 1 fights differ | fails: no reading free | - |");
    expect(rows[3]).toBe("|  | tight, full energy: as a bot / at 0.6 s | 1 / 2 | 3 / 2 |  | - |  |");
  });

  it("plays a team as each commit has it, and a list by this checkout's files", () => {
    const list = "examples/variants/ink-melt-arcane-precise.rules.json";
    const [team, own, other] = runsOf(["ink-melt"], [`examples/variants/ink-melt-arcane.scenario.json:${list}`, `examples/ink-melt.scenario.json:${list}`]);
    expect(team).toEqual({ name: "ink-melt", scenario: "examples/ink-melt.scenario.json", rules: "examples/ink-melt.rules.json", timelines: { "full energy": "examples/ink-melt.scenario.json", "from zero": "examples/ink-melt-zero.scenario.json" } });
    expect([own?.name, own?.rules.startsWith("/"), own?.rules.endsWith(list), own?.timelines]).toEqual(["ink-melt-arcane-precise", true, true, {}]);
    expect(other?.name).toBe("ink-melt-arcane-precise");
    expect(runsOf([], [`examples/estella-si-akekuri-arcane.scenario.json:${list}`])[0]?.name).toBe("ink-melt-arcane-precise on estella-si-akekuri-arcane");
    expect(runsOf([], ["all"]).length).toBeGreaterThan(TEAMS.length + 20);
    expect(() => runsOf([], ["x.rules.json"])).toThrow("--list x.rules.json: <scenario.json>:<rules.json>, or all");
    expect(() => runsOf(["nobody"], [])).toThrow("examples/nobody.scenario.json: no such file");
  });

  it("plays a list under every variant in one table a player", () => {
    const run = { name: "a-b", scenario: "examples/a-b.scenario.json", rules: "examples/a-b.rules.json", timelines: {} };
    const asked: string[] = [];
    const table = [{ kind: "rules-table" }, { perSeed: [[100, 120], [80, 80]] }, { perSeed: [[102, 122.4], [80, 80]] }].map((x) => JSON.stringify(x)).join("\n");
    const results = variantResults([PLAIN, QUEUE], { variant: ["q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (asked.push(args.join(" ")), { ok: true, text: table }));
    expect([PLAIN, QUEUE].map((side) => results(run, side, "casual"))).toEqual([[[100, 120], [80, 80]], [[102, 122.4], [80, 80]]].map((starts) => ({ ok: true, dealt: { starts } })));
    results(run, PLAIN, "logs");
    expect(asked).toEqual(["casual", "logs"].map((player) => `rules examples/a-b.scenario.json examples/a-b.rules.json --variant q=queue --player ${player} --json --seeds 2 --first-seed 1001`));
    // A variant that can't play fails its list's table: it is named.
    const failing = variantResults([PLAIN, QUEUE], { variant: ["q=free", "q=queue"], seeds: "2", "first-seed": "1001" }, (_tree, args) => (args.includes("q=queue") ? { ok: false, error: "no reading queue" } : { ok: true, text: table }));
    expect(failing(run, PLAIN, "tight")).toEqual({ ok: false, error: "under q=queue: no reading queue" });
  });

  it("smoke runs files that exist", () => {
    expect(SMOKE_FILES.length).toBeGreaterThan(3);
  });
});
