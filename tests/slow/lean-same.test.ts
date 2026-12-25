// `node scripts/lean.ts same --against <ref>` is asked for a proof that a core plays the same fights: does it notice one that
// has lost a rule? In a copy, whose core is built once for each state of the core's files.
// scans: packages/lean/
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import * as lean from "@efsim/lean";
import { USUAL_PLAYER, builtCore } from "@efsim/lean";
import { pinCopy, removeAtCommit } from "../../scripts/at-commit.ts";
import { brokenAt } from "../../scripts/lean-break.ts";
import { readFight } from "../../scripts/lean-fights.ts";
import { sameFights } from "../../scripts/lean-same.ts";
import { testTimeout } from "../helpers/timeout.ts";

builtCore();

it("notices a rule taken out of the core, though no example team has it", async () => {
  const { dir } = pinCopy("worktree", [], "lean-same");
  try {
    const file = join(dir, "packages/lean/core/src/afflict.rs");
    // A new Corrosion goes on from what a running one has taken.
    writeFileSync(file, brokenAt(readFileSync(file, "utf8"), ".max(fight.statuses.corroded(model, fight.now))", "").text);
    const without = (await import(join(dir, "packages/lean/src/index.ts"))) as typeof lean;
    const said: string[] = [];
    expect(sameFights(readFight(), [without, lean], { seeds: 1, lists: 60, player: USUAL_PLAYER }, (line) => said.push(line)), said.join("\n")).toBe(false);
    expect(said.find((line) => line.startsWith("made-up kits: "))).toMatch(/ [1-9]\d* different \(.*landings in/);
  } finally {
    removeAtCommit(dir);
  }
}, testTimeout(600_000));
