// A delayed trigger's own `if` is judged at its event; each action's own `if` when the delayed actions run
// (schemas/kit.schema.json `delay`, docs/design/data.md "A delayed trigger's conditions"). The game puts a condition in
// the action that checks it: a skill's frame-0 IfElse that picks its path decides at the cast (event time), a timeline
// action's own IfElse or FindTarget at its frame and a DelayTriggerAction's payload (ExecuteDelayTriggerBuffActions, at
// its buff's tick) when that part runs (run time). Round 27 (the Kay round's friction point 5): every delayed trigger
// with a trigger-level `if` that reads the fight's state is listed here with where the game decides it, so a new one
// is read against the data before it ships. An entry whose trigger is gone or no longer has that shape is left for the
// lead to drop (no failure: a parallel kit change would otherwise break the merge). lint:changed runs this file on a
// kit file's change (round 71, the batch-6-mimino report point 1: two new delayed triggers failed it only at premerge):
// scans: packages/data/kits/

import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { Predicate } from "@efsim/engine";

const data = loadGameData();

/** `owner trigger` → where the game decides the condition and why (the data's action). */
const DECIDED: Readonly<Record<string, string>> = {
  // Purrchena's combo: frame 0's IfElse (CheckBuffStackNum aura_block ≥ 1, then block_counter ≥ 2) jumps to 210 or 270
  // (JumpToAction) or stays; the listener, the loop cast and the giftbox launch are frames of the path taken then.
  "chr_0038_purrche combo_shielded_listen": "event: frame 0's IfElse picks the 210 path",
  "chr_0038_purrche combo_shielded_loop": "event: frame 0's IfElse picks the 210 path",
  "chr_0038_purrche combo_shielded_blocked_listen": "event: frame 0's IfElse picks the 270 path",
  "chr_0038_purrche combo_shielded_blocked_loop": "event: frame 0's IfElse picks the 270 path",
  "chr_0038_purrche giftbox": "event: frame 0's IfElse leaves the plain path (no aura_block), LaunchProjectile at 17",
  "chr_0038_purrche giftbox_shielded": "event: frame 0's IfElse picks the 210 path, LaunchProjectile at 221",
  "chr_0038_purrche giftbox_shielded_blocked": "event: frame 0's IfElse picks the 270 path, LaunchProjectile at 281",
  // Xaihi's crystal: buff_chr_0011_seraph_normal_skill_heal's listener (Final Strike) checks the crystal and its count
  // and creates buff_chr_0011_seraph_mainchr_heal at once; that buff's first tick (0.25 s, waitFirstTriggerInterval)
  // heals whatever the crystal does meanwhile.
  "chr_0011_seraph crystal_heal": "event: the crystal's listener creates the heal buff; its tick 8 frames on acts unconditionally",
  // Mimino's combo (batch 6): its first projectile (frame 7) creates buff_chr_0039_mimino_combo_skill_bombborn on the
  // enemy, and only a Defender there listens (abilityEvent 9): the game decides at frame 7, the kit at the press. The 7
  // frames between are the combo's own lock (no MOVE 2), so only the Defender's 20 s running out could tell them apart;
  // the explosion's `if` can't be its action's own (frame 37, after defender_set_off has ended the Defender).
  "chr_0039_mimino defender_set_off": "event (the press) for the game's frame 7: the bombborn buff meets the Defender's listener",
  "chr_0039_mimino armed_zone_explosion": "event (the press) for the game's frame 7: the Defender's listener spawns the bomb",
  // Kay's salvages (normal_skill timelineActions 17–19, each a FindTargetAction of her thrown weapons at frames 3, 9,
  // 15: run time) carry their condition on the actions since her combo paths' round (2026-12-01): not listed.
};

/** Whether a predicate reads the fight's state (not only the build: talents, potentials). */
function readsState(p: Predicate): boolean {
  const o = p as Record<string, unknown>;
  if ("all" in o) return (o["all"] as Predicate[]).some(readsState);
  if ("any" in o) return (o["any"] as Predicate[]).some(readsState);
  if ("not" in o) return readsState(o["not"] as Predicate);
  return !("talentAtLeast" in o) && !("potentialAtLeast" in o);
}

describe("delayed triggers' conditions", () => {
  const delayed = [...Object.entries(data.kits.operators), ...Object.entries(data.kits.equipment)].flatMap(([owner, k]) =>
    k.triggers.filter((t) => (t.delay ?? 0) > 0 && t.if !== undefined && readsState(t.if)).map((t) => `${owner} ${t.id}`),
  );

  it("finds the shapes the round named (Purrchena's combo, Xaihi's crystal)", () => {
    expect(delayed).toContain("chr_0038_purrche giftbox");
    expect(delayed).toContain("chr_0011_seraph crystal_heal");
  });

  it("lists every delayed trigger with a state-reading trigger-level `if`, with where the game decides it", () => {
    expect(delayed.filter((k) => DECIDED[k] === undefined)).toEqual([]);
  });
});
