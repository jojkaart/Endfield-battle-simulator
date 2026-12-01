import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { calc, compare, find, readBuild, template, type CalcOptions } from "../src/index.ts";
import { checkLog, layerVariants, unloggedEnemyAuras } from "../../logs/src/logcheck.ts";
import { boundarySubsets, logModifiers, teamStackCaps } from "../../logs/src/logeffects.ts";
import { readLogFixture } from "../../logs/src/logs.ts";
import { checkReactions } from "../../logs/src/reactioncheck.ts";
import { computeStats, type StatPanel } from "@efsim/engine";
import { formatCensus, kitCensus } from "../src/census.ts";
import { readScenario, searchCommand, searchWidths } from "../src/simulate.ts";
import { command, commandName, commandOptions, trackReads, unreadOptions, usageText, withDeclaredNegatives } from "../src/command.ts";
import { COMMANDS } from "../src/commands/index.ts";
import { GLOBAL_NOTES, GLOBAL_OPTIONS } from "../src/commands/shared.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const data = loadGameData();
const options: CalcOptions = { target: { enemy: "eny_0051_rodin", level: 90 }, crit: "never", staggered: false, verbose: false };
const forgeborn = readBuild(join(ROOT, "examples/laevatain-forgeborn.json"));

describe("cli commands", () => {
  it("search runs beams w/2, w and 2w, keeps the best and shows how far apart they are", () => {
    expect(searchWidths(24, false)).toEqual([12, 24, 48]);
    expect(searchWidths(1, false)).toEqual([1, 2]);
    expect(searchWidths(24, true)).toEqual([24]);
    const solo = readScenario(join(ROOT, "examples/laevatain-solo.scenario.json"));
    const text = searchCommand(data, { ...solo, durationFrames: 6 * 30 }, { beam: 2, verbose: false });
    expect(text).toMatch(/^Searched beams 1, 2, 4 \(\d+ states, [\d.]+ s\); the best at beam \d:/);
    expect(text).toMatch(/beam {3}4: [\d,]+ \(damage; \d+ states/);
    expect(text).toMatch(/Spread \d+\.\d%/);
    expect(searchCommand(data, { ...solo, durationFrames: 6 * 30 }, { beam: 2, single: true, verbose: false })).toMatch(/^Searched \d+ states \(beam 2\)/);
  });

  it("search plans from the payoffs on request: macros, skeletons, the setup value (one payoff table)", () => {
    const solo = readScenario(join(ROOT, "examples/laevatain-solo.scenario.json"));
    const text = searchCommand(data, { ...solo, durationFrames: 10 * 30 }, { beam: 2, single: true, verbose: false, macros: true, skeletons: true, setup: "share" });
    expect(text).toMatch(/Payoff table: [\d.]+ s \(\d+ chains?, \d+ ceilings?\)\./);
    expect(text).toMatch(/Macros \(\d+ chains? as one choice each\): beam 2: \d+ children\./);
    expect(text).toMatch(/Skeletons \([\d.]+ s\), guides at every width: [\d,]+/);
    expect(text).toMatch(/Setup value \(\d+ payoffs\) ranks the beam's extra share\./);
  });

  it("find looks up IDs by name", () => {
    expect(find(data, "laevatain")).toContain("chr_0016_laevat");
    expect(find(data, "forgeborn")).toContain("wpn_sword_0006");
    expect(find(data, "zzzz-nothing")).toContain("Nothing matches");
  });

  it("template writes a valid build", () => {
    const build = JSON.parse(template(data, "chr_0016_laevat", "wpn_sword_0006")) as { weapon: { id: string } };
    expect(build.weapon.id).toBe("wpn_sword_0006");
    expect(() => template(data, "chr_nope")).toThrow(/unknown operator/);
  });

  it("calc shows the in-game verified numbers", () => {
    const text = calc(data, forgeborn, options);
    expect(text).toContain("ATK 5,871");
    expect(text).toMatch(/Basic attack 1 .* 1,952/);
    expect(text).toMatch(/Combo skill .* 26,908/);
    // Forgeborn's after-ultimate buff is a triggered kit buff now (no condition): --buff counts it.
    const buffed = calc(data, forgeborn, { ...options, buffs: [{ buff: "wpn_sword_0006.valid", layers: 1 }] });
    expect(buffed).toMatch(/Enhanced basic attack 1 \(Twilight\) .* 20,304/);
  });

  it("compare of a build with itself shows no difference", () => {
    const text = compare(data, forgeborn, forgeborn, options, ["a", "b"]);
    expect(text).toContain("+0.00%");
    expect(text).not.toMatch(/[+-]\d*[1-9]\d*\.\d\d%/);
  });

  it("rejects invalid build files", () => {
    expect(() => readBuild(join(ROOT, "package.json"))).toThrow(/must have required property/);
  });
});

describe("cli command registry (one module per command)", () => {
  it("lists each command once, its usage lines first in the usage text's order", () => {
    const names = COMMANDS.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    for (const c of COMMANDS) expect(c.usage.startsWith(`  efsim ${c.name}`), c.name).toBe(true);
    const text = usageText(COMMANDS, GLOBAL_NOTES);
    expect(text.startsWith("Usage:\n  efsim find ")).toBe(true);
    expect(text).toContain("Options for calc and compare:");
    expect(text.split("Options for calc and compare:")).toHaveLength(2);
  });

  it("parses each command with its own options: two commands may give one name two types, not a global one's (round 14)", () => {
    for (const c of COMMANDS) expect(() => commandOptions(c, GLOBAL_OPTIONS)).not.toThrow();
    const a = command({ name: "a", usage: "  efsim a\n", options: { top: { type: "string" } }, run: () => "" });
    const b = command({ name: "b", usage: "  efsim b\n", options: { top: { type: "boolean", default: false } }, run: () => "" });
    expect(commandOptions(a, GLOBAL_OPTIONS)["top"]).toEqual({ type: "string" });
    expect(commandOptions(b, GLOBAL_OPTIONS)["top"]).toEqual({ type: "boolean", default: false });
    const k = command({ name: "k", usage: "  efsim k\n", options: { kit: { type: "boolean", default: false } }, run: () => "" });
    expect(() => commandOptions(k, GLOBAL_OPTIONS)).toThrow(/option --kit: k declares it unlike the global option/);
    expect(commandName(["--kit", "x.json", "calc", "a.json", "--crit", "never"], GLOBAL_OPTIONS)).toBe("calc");
    expect(commandName(["zmdlogs", "replay", "0c14"], GLOBAL_OPTIONS)).toBe("zmdlogs");
  });

  it("names an option given but never read (another command's: it did nothing), never a global one or a spread", () => {
    const tokens = [
      { kind: "option", name: "from" },
      { kind: "option", name: "operator" },
      { kind: "option", name: "kit" },
      { kind: "positional" },
    ];
    const t = trackReads<Record<string, unknown>>({ from: "3", operator: ["x"], kit: [] });
    void t.values["operator"];
    expect(unreadOptions(tokens, t.read, { kit: { type: "string", multiple: true } })).toEqual(["from"]);
    const s = trackReads<Record<string, unknown>>({ from: "3" });
    void { ...s.values };
    expect(unreadOptions(tokens.slice(0, 1), s.read, {})).toEqual([]);
  });

  it("takes a declared no- option as given, not as allowNegative's negation (round 15: --no-cache was dropped)", () => {
    const options = { "no-cache": { type: "boolean", default: false }, negative: { type: "boolean", default: true } } as const;
    const parsed = parseArgs({ args: ["--no-cache", "--no-negative"], options, allowNegative: true, tokens: true });
    const values = withDeclaredNegatives(parsed.values as Record<string, unknown>, parsed.tokens, options);
    expect(values["no-cache"]).toBe(true);
    expect("cache" in values).toBe(false);
    // An option declared under its own name keeps allowNegative's reading.
    expect(values["negative"]).toBe(false);
    expect(parsed.tokens.flatMap((t) => (t.kind === "option" ? [t.name] : []))).toEqual(["no-cache", "negative"]);
  });
});

describe("cli process", () => {
  it("runs calc and exits 0", () => {
    const out = execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), "calc", join(ROOT, "examples/laevatain-forgeborn.json"), "--crit", "never"], { encoding: "utf8" });
    expect(out).toContain("1,952");
  });

  it("checks arguments and input files before loading the game data", () => {
    const run = (...args: string[]) => {
      try {
        execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), ...args], { encoding: "utf8", stdio: "pipe" });
      } catch (e) {
        return { message: String((e as { stderr?: string }).stderr) };
      }
      throw new Error("expected an error");
    };
    expect(run("calc", "no-such-build.json").message).toMatch(/no-such-build\.json/);
    expect(run("search", "no-such.scenario.json", "--beam", "0").message).toMatch(/--beam must be a whole number/);
    expect(run("nonsense").message).toMatch(/unknown command nonsense/);
  });

  it("reports errors and exits 1", () => {
    expect(() => execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), "calc"], { encoding: "utf8", stdio: "pipe" })).toThrow(/calc takes 1 argument/);
  });
});

describe("log check: boundary buffs", () => {
  const e = (buff: string, zone: "atk" | "damageBonus") => ({ buff, zone, element: null, value: 0.1 });
  it("tries every subset of the buffs at the hit's instant, keeping each buff's effects together", () => {
    const subsets = boundarySubsets([e("a", "atk"), e("a", "damageBonus"), e("b", "atk")]);
    expect(subsets.map((s) => s.effects.map((x) => x.buff).join(""))).toEqual(["", "aa", "b", "aab"]);
    expect(subsets.map((s) => s.label)).toEqual([null, "boundary buffs applied: a", "boundary buffs applied: b", "boundary buffs applied"]);
  });
  it("falls back to none or all above six buffs", () => {
    expect(boundarySubsets(["a", "b", "c", "d", "e", "f"].map((b) => e(b, "atk")))).toHaveLength(64);
    expect(boundarySubsets(["a", "b", "c", "d", "e", "f", "g"].map((b) => e(b, "atk")))).toHaveLength(2);
  });
  it("also counts a buff listed twice with the same effects once (an instance ending as its refresh starts)", () => {
    const subsets = boundarySubsets([e("a", "atk"), e("a", "atk")]);
    expect(subsets.map((s) => [s.effects.length, s.label])).toEqual([
      [0, null],
      [2, "boundary buffs applied"],
      [1, "boundary buffs applied (refreshed instances once)"],
    ]);
  });
});

describe("calc with a count-dependent hit", () => {
  it("shows Si's combo final hit at one consumed stack (+1 at P5)", () => {
    const text = calc(data, readBuild(join(ROOT, "examples/si-jade-vessel.json")), options);
    expect(text).toMatch(/Combo final hit\s+value 6\.325/);
    expect(text).toContain("shown at a count of 1");
  });
});

describe("kit census", () => {
  it("counts each kit's hand-written features, flagging what the data has", () => {
    const census = kitCensus();
    expect(census.get("chr_0016_laevat")?.get("kit.stacks")).toBe(1);
    expect(census.get("chr_0013_aglina")?.get("applies.infliction")).toBeGreaterThan(0);
    expect(formatCensus(census)).toMatch(/hit\.frames \*/);
  });
});

describe("log check: stack caps the applying skill sets", () => {
  it("finds the cap in the team's sources and counts at most that many instances", () => {
    const panel = { sources: { passive_equipsuit_spellburst01: { max_stack: 3 } } } as unknown as StatPanel;
    const caps = teamStackCaps([panel]);
    expect(caps("buff_equipsuit_spellburst_01_physpellup", "max_stack")).toBe(3);
    expect(caps("buff_wpn_lance_0014_damageup", "max_stack")).toBeNull();
    const e = { buff: "buff_equipsuit_spellburst_01_physpellup", zone: "artsIntensity", element: null, value: 16 };
    const four = [e, e, e, e] as unknown as Parameters<typeof logModifiers>[1];
    expect(logModifiers(data, four, null, caps).length).toBe(3);
    expect(logModifiers(data, four).length).toBe(4);
  });
});

describe("log check: what ZMDLogs leaves out (batch 2 K6, batch 3 L1)", () => {
  const pending = (id: string) => readLogFixture(join(ROOT, "fixtures/pending", `zmdlogs-${id}.json`));

  it("multiplies a finisher by the enemy's finisher multiplier (attribute 27)", () => {
    // Si's four finisher hits in abfd4b7478ec were exactly ×1.75 of the prediction without it.
    const fx = pending("abfd4b7478ec");
    const verdicts = checkLog(data, { ...fx, hits: fx.hits.filter((h) => h.event === "chr_0036_jsspsi_power_attack") });
    expect(verdicts.map((v) => v.kind)).toEqual(["match", "match", "match", "match"]);
  });

  it("tries the Endministrator's talent-2 aura on her crystals, which the log doesn't list, without and with", () => {
    const fx = pending("7e19489ae503");
    const panels = new Map(fx.team.map((b) => [b.operator, { build: b, panel: computeStats(data, b) }]));
    const auras = unloggedEnemyAuras(data, fx, panels);
    expect(auras.map((a) => a.label)).toEqual([null, "unlogged enemy buff originium_crystals (chr_0003_endminf)"]);
    expect(auras[1]?.modifiers.map((m) => [m.zone, Number(m.value.toFixed(6)), m.element])).toEqual([["damageTaken", 0.2, "physical"]]);
    // With her build's Ginseng Meat Stew (+180 flat ATK, batch 2 K4; the food set by hand), her hits on the sealed enemy match with the aura
    // (the fallback's readings: two hits out of the fight leave the replay without her crystals).
    const hits = fx.hits.filter((h) => h.operator === "chr_0003_endminf" && (h.t === 14260 || h.t === 14591));
    const verdicts = checkLog(data, { ...fx, hits }, { engine: false });
    expect(verdicts.map((v) => (v.kind === "match" ? v.assumed.at(-1) : v.kind))).toEqual([
      "unlogged enemy buff originium_crystals (chr_0003_endminf)",
      "unlogged enemy buff originium_crystals (chr_0003_endminf)",
    ]);
  });

  it("tries a layered buff the log lists once at 1 to its maximum layers", () => {
    const e = { buff: "buff_chr_0005_chen_talent_0_1", zone: "atk" as const, element: null, value: 0.08 };
    const hit = { t: 0, operator: "chr_0005_chen", event: "x", value: 1, crit: false, element: "physical" as const, effects: [e], boundaryEffects: [], unquantified: [] };
    expect(layerVariants(data, hit).map((v) => v.label)).toEqual([null, ...[2, 3, 4, 5].map((n) => `buff_chr_0005_chen_talent_0_1 ×${n} layers`)]);
    // Listed twice, the log counts its layers itself.
    expect(layerVariants(data, { ...hit, effects: [e, e] })).toHaveLength(1);
  });
});

describe("reaction replay", () => {
  const pending = (id: string) => readLogFixture(join(ROOT, "fixtures/pending", `zmdlogs-${id}.json`));

  it("leaves out an application the replay's enemy state rules out", () => {
    // Fluorite's 4th ultimate shot inflicts Nature only on an enemy with 2+ Nature stacks; at 62772 ms the replay's enemy has Cryo.
    const c = checkReactions(data, pending("abfd4b7478ec"));
    expect([...c.unlogged, ...c.matched].filter((p) => p.predicted.kind === "reaction")).toEqual([]);
  });

  it("matches an Arts Burst logged on its first tick, up to 4 s later", () => {
    const c = checkReactions(data, pending("e82d45c46040"));
    const late = c.matched.filter((m) => m.predicted.kind === "burst" && m.loggedT - m.t > 1200);
    expect(late.map((m) => [m.t, m.loggedT])).toEqual([
      [7021, 8561],
      [7022, 8647],
    ]);
  });
});
