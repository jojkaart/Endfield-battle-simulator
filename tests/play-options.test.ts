// The options a rule run is played under are one record (round 72, the round-71-player-model report point 1: the
// player profile was threaded by hand through every search's playSettings call, and compareGuided's literal missed it,
// so a compared list would have played `tight` while its search played `casual`). diagnose.ts PlayOptions is that
// record, playOptionsOf its picker: every playSettings call in packages/cli/src takes `playOptionsOf(…)`, and the
// picker copies every field the record declares.
// scans: packages/cli/src/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLAYER_PROFILES, type PlayerProfile } from "@efsim/engine";
import { PLAY_OPTION_KEYS, playOptionsOf, type PlayOptions } from "../packages/cli/src/diagnose.ts";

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
    const full: Required<PlayOptions> = { seconds: 60, reaction: 0.5, player: PLAYER_PROFILES["casual"] as PlayerProfile, workers: 2 };
    expect(Object.keys(playOptionsOf({ ...full, seeds: 3 } as PlayOptions)).sort()).toEqual([...PLAY_OPTION_KEYS].sort());
    expect(playOptionsOf({ ...full, seeds: 3 } as PlayOptions)).toEqual(full);
    expect(playOptionsOf({ seconds: 30 })).toEqual({ seconds: 30 });
  });
});
