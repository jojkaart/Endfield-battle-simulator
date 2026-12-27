// The rule driver's `combo` cue under the shared combo key's order (round 59; engine policy.ts comboIcon, the cue's
// comboNext; the diagnosis' queue numbers; docs/design/rules.md "The combo cue under the queue"): under combo-queue
// `queue` the cue holds only for the combo the key fires next, and the diagnosis says which icon held which.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, comboIcon, createContext, init, playRules, replayStates, resolveRuleList, withSeconds, type PolicyObserver, type RuleList, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { RuleFight, builtCore } from "@efsim/lean";
import { fixedRules } from "./helpers/rule-lists.ts";

// Built here, where no time limit of a test counts it.
builtCore();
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
  const fight = { ...withSeconds(sc0, 60), rotation: [] };
  const resolved = (l: RuleList) => resolveRuleList(data, sc0.team.map((b) => b.operator), l);
  const diagnosis = (l: RuleList) => {
    const core = new RuleFight(data, fight);
    return core.play(core.list(resolved(l), null), fight, 1, { diagnose: true }).diagnosis;
  };

  /** A run's combo presses with the icon each was made on, and an operator's icon at the end of every frame. */
  const played = (seed = 1) => {
    const combos: { readonly operator: string; readonly frame: number; readonly ahead: readonly string[] | undefined }[] = [];
    const press: NonNullable<PolicyObserver["press"]> = ({ operator, skill }, frame, _step, _rule, { ctx, st }) => {
      // Typhoeus's has two forms (combo_skillfloating).
      if (skill.startsWith(`${operator}_combo_skill`)) combos.push({ operator, frame, ahead: comboIcon(ctx, st, operator, frame)?.ahead });
    };
    const { rotation } = playRules(data, fight, resolved(noLiino), { seed, observer: { press } });
    const { ctx, samples } = replayStates(data, { ...fight, rotation }, { every: 1 });
    // The press waited for the end of her own hit-stop (timing.ts actionGate).
    const wasStopped = (operator: string, frame: number) => samples[frame - 1]?.acting[operator]?.stoppedUntil === frame;
    // An icon up for as long as the longest delay: whatever still held its press, it wasn't its own.
    const longUp = (operator: string, frame: number) => samples.slice(frame - 14, frame).every((st, i) => comboIcon(ctx, st, operator, frame - 14 + i) !== null);
    return { combos, wasStopped, longUp, waiting: (operator: string) => samples.map((st, frame) => comboIcon(ctx, st, operator, frame)?.ahead ?? []) };
  };

  it("a combo's rule fires only once nothing is ahead of its icon", () => {
    const { combos, waiting } = played();
    expect(waiting(KAY).filter((ahead) => ahead.length > 0).length).toBeGreaterThan(30);
    const kays = combos.filter(({ operator }) => operator === KAY);
    expect(kays.length).toBeGreaterThan(0);
    for (const { ahead } of kays) expect(ahead).toEqual([]);
  });

  it("a combo rule's reaction delay runs from its icon's coming up: it fires as its combo becomes next, no second delay", () => {
    // A press of Kay's or Typhoeus's combo at once after her icon still waited (`waiting` is after the frame's presses, the
    // cues read the state before them): 1 frame after where the icon ahead ran out, 2 where it was pressed (gone from
    // `waiting` on its own frame, for the cue on the next). With the delay drawn when she became next (0.15–0.45 s,
    // 5 frames at least) neither could be.
    const atOnce = [1, 2, 3].flatMap((seed) => {
      const { combos, waiting, wasStopped, longUp } = played(seed);
      return [KAY, "chr_0034_typhoea"].flatMap((operator) => {
        const waits = waiting(operator);
        return combos.filter((press) => press.operator === operator).flatMap(({ frame }) => {
          const at = waits.slice(0, frame).findLastIndex((ahead) => ahead.length > 0);
          return at >= 0 && frame - at < 5 && longUp(operator, frame) ? [{ pressed: combos.some((press) => waits[at]?.includes(press.operator) && press.frame === at + 1), frames: frame - at, stopped: wasStopped(operator, frame) }] : [];
        });
      });
    });
    for (const a of atOnce.filter((x) => !x.stopped)) expect(a.frames).toBe(a.pressed ? 2 : 1);
    expect(new Set(atOnce.map((a) => a.pressed))).toEqual(new Set([true, false]));
  });

  it("the diagnosis: Liino's icon, never pressed, holds Typhoeus's behind it", () => {
    const operators = diagnosis(noLiino)?.operators;
    const liino = operators?.find((o) => o.operator === "chr_0035_liino")?.combo;
    const typhoeus = operators?.find((o) => o.operator === "chr_0034_typhoea")?.combo;
    expect(liino?.casts).toBe(0);
    expect(liino?.holdingSeconds).toBeGreaterThan(1);
    expect(typhoeus?.behindBy["chr_0035_liino"]).toBeGreaterThan(1);
  });

  it("a sequence that starts while its combo waits behind an older icon is counted", () => {
    expect(diagnosis(kaySeq)?.startedBehind[0]).toBeGreaterThan(0);
  });
});
