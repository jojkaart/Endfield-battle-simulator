// The options a rule run is played under are one record (round 72, the round-71-player-model report point 1: the
// player profile was threaded by hand through every search's playSettings call, and compareGuided's literal missed it,
// so a compared list would have played `tight` while its search played `casual`). diagnose.ts PlayOptions is that
// record, playOptionsOf its picker: every playSettings call in packages/cli/src takes `playOptionsOf(…)`, and the
// picker copies every field the record declares.
// scans: packages/cli/src/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { loadGameData } from "@efsim/data";
import { PLAYER_PROFILES, type PlayerProfile } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import diagnoseCommand from "../packages/cli/src/commands/diagnose.ts";
import gearLoopCommand from "../packages/cli/src/commands/gear-loop.ts";
import gearCommand from "../packages/cli/src/commands/gear.ts";
import rulesCommand from "../packages/cli/src/commands/rules.ts";
import { PLAY_OPTION_KEYS, playOptionsOf, type Diagnosed, type PlayOptions } from "../packages/cli/src/diagnose.ts";
import { CorePlayer } from "../packages/cli/src/ruleruns.ts";

// Built here, where no time limit of a test counts it.
builtCore();
const ROOT = new URL("..", import.meta.url).pathname;
const CLI = "packages/cli/src";

/** Each `playSettings(` call in the CLI's sources (not its declaration) with its third argument's text. */
function playSettingsCalls(): { site: string; third: string }[] {
  const files = readdirSync(join(ROOT, CLI), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"));
  return files.flatMap((f) => {
    const text = readFileSync(join(ROOT, CLI, f), "utf8");
    const out: { site: string; third: string }[] = [];
    for (const m of text.matchAll(/(?<!function )\bplaySettings\(/g)) {
      // The call's arguments up to its closing parenthesis, split at the top level's commas.
      let depth = 1;
      let i = (m.index as number) + m[0].length;
      const args: string[] = [""];
      for (; i < text.length && depth > 0; i++) {
        const c = text[i] as string;
        if ("([{".includes(c)) depth++;
        if (")]}".includes(c)) depth--;
        if (depth === 0) break;
        if (c === "," && depth === 1) args.push("");
        else args[args.length - 1] += c;
      }
      const line = text.slice(0, m.index).split("\n").length;
      out.push({ site: `${CLI}/${f}:${line}`, third: (args[2] ?? "").trim() });
    }
    return out;
  });
}

describe("play options", () => {
  it("every playSettings call takes playOptionsOf(…)", () => {
    const calls = playSettingsCalls();
    expect(calls.length).toBeGreaterThanOrEqual(4);
    expect(calls.filter((c) => !/^playOptionsOf\(/.test(c.third)).map((c) => `${c.site}: ${c.third}`)).toEqual([]);
  });

  it("playOptionsOf copies every play option and leaves the rest and the absent ones out", () => {
    const full: Required<PlayOptions> = { seconds: 60, toStagger: true, reaction: 0.5, reactions: [0.2, 0.4], player: PLAYER_PROFILES["casual"] as PlayerProfile };
    expect(Object.keys(playOptionsOf({ ...full, seeds: 3 } as PlayOptions)).sort()).toEqual([...PLAY_OPTION_KEYS].sort());
    expect(playOptionsOf({ ...full, seeds: 3 } as PlayOptions)).toEqual(full);
    expect(playOptionsOf({ seconds: 30 })).toEqual({ seconds: 30 });
  });

  it("every command that has --to-stagger plays up to the first Stagger's end", async () => {
    const data = loadGameData();
    const [scenario, rules] = ["scenario", "rules"].map((x) => join(ROOT, `examples/estella-si-akekuri-arcane.${x}.json`)) as [string, string];
    const stop = new Error("seen");
    const seen: unknown[] = [];
    // Each asks whether its lists can be played before it plays one.
    vi.spyOn(CorePlayer.prototype, "refuse").mockImplementation(function (this: CorePlayer) {
      seen.push(this.toStagger);
      throw stop;
    });
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const asked = [[rulesCommand, scenario, rules], [rulesCommand, scenario, rules, rules], [rulesCommand, scenario, rules, "--guided"], [diagnoseCommand, scenario, rules], [gearCommand, scenario, "--rules", rules], [gearLoopCommand, scenario, rules]] as const;
    for (const toStagger of [true, false])
      for (const [command, ...args] of asked) {
        const { values, positionals } = parseArgs({ args: [...args, ...(toStagger ? ["--to-stagger"] : [])], options: command.options, allowPositionals: true });
        const run = async () => command.run({ command: "", args: positionals, values, data: () => data, usage: "", need: () => {} } as never);
        seen.length = 0;
        await expect(run()).rejects.toBe(stop);
        expect(Boolean(seen[0])).toBe(toStagger);
      }
    const { values, positionals } = parseArgs({ args: [scenario, "--to-stagger"], options: gearCommand.options, allowPositionals: true });
    await expect((async () => gearCommand.run({ command: "", args: positionals, values, data: () => data, usage: "", need: () => {} } as never))()).rejects.toThrow("--to-stagger goes with --rules");
    vi.restoreAllMocks();
  });

  it("diagnose plays the list as the player asked for", async () => {
    const data = loadGameData();
    const args = ["scenario", "rules"].map((x) => join(ROOT, `examples/estella-si-akekuri-arcane.${x}.json`));
    const told = async (player?: string) => {
      const values = { player, duration: "60", seeds: "1", "marginal-seeds": "0", operator: [], assume: [], json: true, assumptions: false };
      return JSON.parse(await diagnoseCommand.run({ command: "diagnose", args, values, data: () => data, usage: "", need: () => {} })) as Diagnosed;
    };
    const [plain, tight, casual] = [await told(), await told("tight"), await told("casual")];
    expect(plain.settings.player).toBeUndefined();
    expect(tight.dps).toEqual(plain.dps);
    expect(casual.settings.player?.name).toBe("casual");
    expect(casual.dps).not.toEqual(plain.dps);
  });
});
