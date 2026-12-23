// The rule driver's `combo` cue under the shared combo key's order (round 59; engine policy.ts comboIcon, the cue's
// comboNext; policydiag.ts's queue numbers; docs/design/rules.md "The combo cue under the queue"): under combo-queue
// `queue` the cue holds only for the combo the key fires next, and the diagnosis says which icon held which.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, comboIcon, createContext, diagnoseRules, init, playRules, resolveRuleList, withSeconds, type RuleList, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SI = "chr_0036_jsspsi";
const ARCANE = "chr_0032_lizhiyan";
const KAY = "chr_0040_sweetpie";

describe("comboIcon: an icon up and the icons the key fires before it", () => {
  // Si's window open from 200, Arcane's from 240 (each 6 s), both combos ready at frame 300 (tests/combo-queue.test.ts).
  const setUp = (reading?: string) => {
    const sc = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json"));
    const ctx = createContext(data, { ...sc, rotation: [], durationFrames: 30 * 60, options: { ...sc.options, assume: { ...sc.options?.assume, ...(reading ? { "combo-queue": reading } : {}) } } });
    const at = advance(ctx, init(ctx), 300);
    const st: TimelineState = { ...at, comboWindow: { ...at.comboWindow, [SI]: { from: 200, until: 380, count: 1 }, [ARCANE]: { from: 240, until: 420, count: 1 } } };
    return { ctx, st };
  };
  it("under `queue` the newer icon waits behind the older; under `free` none waits", () => {
    const q = setUp();
    expect(comboIcon(q.ctx, q.st, ARCANE, 300)).toEqual({ skill: `${ARCANE}_combo_skill`, ahead: [SI] });
    expect(comboIcon(q.ctx, q.st, SI, 300)?.ahead).toEqual([]);
    const f = setUp("free");
    expect(comboIcon(f.ctx, f.st, ARCANE, 300)?.ahead).toEqual([]);
    // No window: no icon.
    expect(comboIcon(q.ctx, { ...q.st, comboWindow: {} }, ARCANE, 300)).toBeNull();
  });
});

describe("the Kay team without Liino's combo rule (round 57's list before its fix): her icon holds the newer ones", () => {
  const sc0 = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json"));
  // A fixed copy of round 57's list (tests/helpers/rules/), never updated with the example.
  const noLiino: RuleList = fixedRules("kay-no-liino-combo");
  // A sequence whose cue isn't its combo: it can start while Kay's icon waits behind Liino's.
  const kaySeq: RuleList = { ...noLiino, rules: [{ when: { comboCooldown: "Kay" }, do: [{ operator: "Arcane", cast: "battle" }, { operator: "Kay", cast: "combo" }] }, ...noLiino.rules] };
  const fight = (reading?: string) => ({ ...withSeconds(sc0, 60), rotation: [], options: { ...sc0.options, assume: { ...sc0.options?.assume, ...(reading ? { "combo-queue": reading } : {}) } } });
  const resolved = (l: RuleList) => resolveRuleList(data, sc0.team.map((b) => b.operator), l);

  it("the `combo` cue holds exactly while the icon is up with nothing ahead of it", () => {
    let behind = 0;
    let next = 0;
    playRules(data, fight(), resolved(noLiino), {
      seed: 1,
      observer: {
        frame: (v) => {
          const icon = comboIcon(v.ctx, v.st, KAY, v.frame);
          const cue = v.cueHolds({ combo: "chr_0040_sweetpie" });
          expect(cue).toBe(icon !== null && icon.ahead.length === 0);
          if (icon && icon.ahead.length) behind++;
          else if (icon) next++;
        },
      },
    });
    expect(behind).toBeGreaterThan(30);
    expect(next).toBeGreaterThan(0);
  });

  it("a combo rule's reaction delay runs from its icon's coming up: it fires as its combo becomes next, no second delay", () => {
    // A press of Kay's or Typhoeus's combo at once after her icon still waited (the frame hook sees the state after the frame's
    // presses, the cues the one before them): 1 frame after where the icon ahead ran out, 2 where it was pressed (gone
    // from the hook's state on its own frame, from the cue's on the next). With the delay drawn when she became next
    // (0.15–0.45 s, 5 frames at least) neither could be.
    const atOnce: { readonly pressed: boolean; readonly frames: number }[] = [];
    const waited = new Map<string, { readonly at: number; readonly ahead: readonly string[] }>();
    const comboAt = new Map<string, number>();
    playRules(data, fight(), resolved(noLiino), {
      seed: 1,
      observer: {
        frame: (v) => {
          for (const op of [KAY, "chr_0034_typhoea"]) {
            const icon = comboIcon(v.ctx, v.st, op, v.frame);
            if (icon?.ahead.length) waited.set(op, { at: v.frame, ahead: icon.ahead });
          }
        },
        press: (a, frame) => {
          // Typhoeus's has two forms (combo_skillfloating).
          if (!a.skill.startsWith(`${a.operator}_combo_skill`)) return;
          comboAt.set(a.operator, frame);
          const w = waited.get(a.operator);
          if (w && frame - w.at < 5) atOnce.push({ pressed: w.ahead.some((o) => comboAt.get(o) === w.at + 1), frames: frame - w.at });
        },
      },
    });
    for (const a of atOnce) expect(a.frames).toBe(a.pressed ? 2 : 1);
    expect(new Set(atOnce.map((a) => a.pressed))).toEqual(new Set([true, false]));
  });

  it("the diagnosis: Liino's icon, never pressed, holds Kay's behind it; none under `free`", () => {
    const q = diagnoseRules(data, fight(), resolved(noLiino), { seed: 1 }).diagnosis;
    const liino = q.operators.find((o) => o.operator === "chr_0035_liino")?.combo;
    const kay = q.operators.find((o) => o.operator === KAY)?.combo;
    expect(liino?.casts).toBe(0);
    expect(liino?.holdingSeconds).toBeGreaterThan(1);
    expect(kay?.behindBy["chr_0035_liino"]).toBeGreaterThan(1);
    const f = diagnoseRules(data, fight("free"), resolved(noLiino), { seed: 1 }).diagnosis;
    for (const o of f.operators) {
      expect(o.combo?.behindSeconds ?? 0).toBe(0);
      expect(o.combo?.holdingSeconds ?? 0).toBe(0);
    }
  });

  it("a sequence that starts while its combo waits behind an older icon is counted; never under `free`", () => {
    expect(diagnoseRules(data, fight(), resolved(kaySeq), { seed: 1 }).diagnosis.startedBehind[0]).toBeGreaterThan(0);
    expect(diagnoseRules(data, fight("free"), resolved(kaySeq), { seed: 1 }).diagnosis.startedBehind[0]).toBe(0);
  });
});
