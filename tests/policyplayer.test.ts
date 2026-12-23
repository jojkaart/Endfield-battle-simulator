// The rule driver's player model (round 71; engine policyplayer.ts, CLI player.ts; docs/design/rules.md "The player
// model"): the delays by cue class, the classes a rule's cue reads, the timers' error, the profiles the commands take,
// and a profile run stepping by events as by frames.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { CUE_CLASSES, cueDelaySeconds, cueSigns, describeCue, normalCdf, normalQuantile, playerReactions, playRules, PLAYER_PROFILES, resolveRuleList, rulesFight, TIMER_CLIP, withSeconds, type PlayerProfile, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { hardCueLines, listClasses, readPlayer } from "../packages/cli/src/player.ts";
import { describeRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const casual = PLAYER_PROFILES["casual"] as PlayerProfile;
const SI = "chr_0036_jsspsi";
const ROSSI = "chr_0028_wulfa";

/** A fixed list of the Si team's shapes (never the example's, which the searches keep improving). */
const LIST: RuleList = {
  opener: [{ operator: SI, cast: "battle" }],
  rules: [
    { when: { ultimate: SI }, do: { operator: SI, cast: "ultimate" } },
    { when: { all: [{ combo: ROSSI }, { since: { operator: ROSSI, cast: "ultimate", atLeast: 7 } }] }, do: { operator: ROSSI, cast: "combo" } },
    { when: { sp: { atLeast: 100 } }, do: { operator: ROSSI, cast: "battle" } },
    { when: { not: { buff: { operator: SI, buff: "artful_intent" } } }, do: { operator: SI, cast: "battle" } },
    { when: { comboCooldown: SI }, do: { operator: SI, cast: "combo" } },
    { when: { all: [{ vulnerable: { atLeast: 2 } }, { combo: SI }] }, do: { operator: SI, cast: "combo" } },
  ],
};

describe("a press the game times with a ring (KitSkill.pressRing: Rossi's sequence 2)", () => {
  const rossi = data.kits.operators[ROSSI];
  const [SEQ1, SEQ2] = [`${ROSSI}_combo_2_skill`, `${ROSSI}_combo_3_skill`];
  const scenario = withSeconds(rulesFight(readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"))), 90);
  const list = resolveRuleList(data, scenario.team.map((b) => b.operator), {
    opener: [{ operator: SI, cast: "battle" }],
    rules: [
      ...["Mimino", "Rossi", "Si", "Akekuri"].map((operator) => ({ when: { combo: operator }, do: { operator, cast: "combo" as const } })),
      { when: { sp: { atLeast: 100 } }, do: { operator: ROSSI, cast: "battle" } },
      { when: { not: { buff: { operator: SI, buff: "artful_intent" } } }, do: { operator: SI, cast: "battle" } },
    ],
  });
  /** Sequence 2's presses in two fights: frames after sequence 1, under a player (without the ring, her battle skill can cut in first, at 93). */
  const lags = (player?: PlayerProfile): number[] => {
    const out: number[] = [];
    for (const seed of [1001, 1002]) {
      let first = NaN;
      for (const a of playRules(data, scenario, list, { seed, ...(player ? { player } : {}) }).rotation) {
        if (a.skill === SEQ1) first = a.at as number;
        if (a.skill === SEQ2) out.push((a.at as number) - first);
      }
    }
    return out;
  };

  it("the skill names the buff its jump reads, and the player waits for it, whatever its reaction", () => {
    expect(rossi?.skills.filter((s) => s.pressRing).map((s) => [s.skillId, s.pressRing])).toEqual([[SEQ2, "qte_ring"]]);
    // The window opens at 37 and the ring at 52: a 0.3 s reaction alone pressed at 42 to 50, before it.
    const tight = lags();
    expect(tight.length).toBeGreaterThan(1);
    expect(Math.min(...tight)).toBe(52);
    // Her battle skill, ready from the SP, doesn't cut in while the ring is coming.
    expect(tight.filter((l) => l < 64).length).toBeGreaterThan(tight.length / 2);
    const logs = lags({ ...(PLAYER_PROFILES["logs"] as PlayerProfile), ringMiss: 0 });
    expect(Math.min(...logs)).toBe(52);
  });

  it("ringMiss: the share pressed by the reaction alone", () => {
    const quick = { ...(PLAYER_PROFILES["logs"] as PlayerProfile), delays: { ...(PLAYER_PROFILES["logs"] as PlayerProfile).delays, icon: { median: 0.1, sigma: 0, miss: 0, missMedian: 0, missSigma: 0 } } };
    expect(Math.min(...lags({ ...quick, ringMiss: 1 }))).toBe(40);
    expect(Math.min(...lags({ ...quick, ringMiss: 0 }))).toBe(52);
  });
});

describe("delays by cue class", () => {
  it("the normal quantile and each class's quantile function", () => {
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.5)).toBeCloseTo(0, 9);
    for (const p of Object.values(PLAYER_PROFILES))
      for (const [cls, d] of Object.entries(p.delays)) {
        const c = cls as keyof PlayerProfile["delays"];
        // The mixture's quantile: its distribution function at the delay is the draw; monotone over the whole draw;
        // capped; without misses, the body's own median at 0.5.
        const lnCdf = (x: number, m: number, s: number) => normalCdf(Math.log(x / m) / s);
        const cdf = (x: number) => (1 - d.miss) * lnCdf(x, d.median, d.sigma) + (d.miss > 0 ? d.miss * lnCdf(x, d.missMedian, d.missSigma) : 0);
        for (const u of [0.1, 0.5, 0.9]) {
          const x = cueDelaySeconds(p, c, u);
          if (x < p.maxSeconds) expect(cdf(x)).toBeCloseTo(u, 5);
        }
        if (d.miss === 0) expect(cueDelaySeconds(p, c, 0.5)).toBeCloseTo(d.median, 6);
        const all = Array.from({ length: 200 }, (_, i) => cueDelaySeconds(p, c, (i + 0.5) / 200));
        expect(all.every((x, i) => i === 0 || x >= (all[i - 1] as number))).toBe(true);
        expect(cueDelaySeconds(p, c, 0.999999)).toBeLessThanOrEqual(p.maxSeconds);
      }
  });

  it("the driver's delays are these in whole frames, from tables", () => {
    const draws = Array.from({ length: 997 }, (_, i) => (i + 0.5) / 997);
    for (const p of Object.values(PLAYER_PROFILES)) {
      const { notices } = playerReactions(p);
      for (const cls of CUE_CLASSES) expect(draws.map((u) => notices(cls, u))).toEqual(draws.map((u) => Math.round(cueDelaySeconds(p, cls, u) * 30)));
    }
  });

  it("the classes each rule reads, and the hard ones a report flags", () => {
    expect(listClasses(LIST).map((r) => r.leaves.join(" "))).toEqual(["ultimate", "icon timer", "gauge", "gauge", "corner", "status icon"]);
    expect(hardCueLines(LIST)).toEqual(["rule 5 reads a corner bar (a combo's cooldown or a partial gauge: mostly not watched)", "rule 2 reads a timer kept in the head (misjudged both ways)"]);
  });

  it("a timer starts at its earliest perceived end and is read both ways around its seconds", () => {
    const { counts } = playerReactions(casual);
    const wrongBy = (sd: number) => Math.round(8 * (1 + sd * casual.timerError) * 30);
    expect([0, 0.158655, 0.5, 0.841345, 1 - 1e-9].map((u) => counts(8, u))).toEqual([-TIMER_CLIP, -1, 0, 1, TIMER_CLIP].map(wrongBy));
    expect([0, 0.9].map((u) => playerReactions({ ...casual, timerError: 0 }).counts(7, u))).toEqual([210, 210]);
    // Half a frame is rounded up, at the earliest end too: 4.5 s less twice 35% is 40.5 frames, 0.25 s 7.5.
    expect([0, 0.02].map((u) => counts(4.5, u))).toEqual([41, 41]);
    expect([0, 0.9].map((u) => playerReactions({ ...casual, timerError: 0 }).counts(0.25, u))).toEqual([8, 8]);
  });
});

describe("profiles", () => {
  it("--player: tight is no profile, a name the engine's, a file whole or extending one; bad numbers refused", () => {
    expect(readPlayer(undefined)).toBeUndefined();
    expect(readPlayer("tight")).toBeUndefined();
    expect(readPlayer("casual")).toBe(casual);
    const dir = mkdtempSync(join(tmpdir(), "efsim-player-"));
    const file = join(dir, "me.json");
    writeFileSync(file, JSON.stringify({ extends: "casual", name: "me", delays: { gauge: { median: 1 } } }));
    const me = readPlayer(file) as PlayerProfile;
    expect(me.name).toBe("me");
    expect(me.delays.gauge).toEqual({ ...casual.delays.gauge, median: 1 });
    expect(me.delays.icon).toEqual(casual.delays.icon);
    expect(me).toEqual({ ...casual, name: me.name, note: me.note, delays: me.delays });
    writeFileSync(file, JSON.stringify({ extends: "casual", delays: { gauge: { miss: 1.5 } } }));
    expect(() => readPlayer(file)).toThrow(/miss 0–1/);
    expect(() => readPlayer("sloppy")).toThrow(/tight, logs, casual or a profile file/);
  });
});

describe("what a cue shows on screen", () => {
  // Round 72 (the round-71-rossi-combo-ultimate report point 4): Si's Artful Intent is her battle-skill button's state,
  // which only her kit file said; the cue's words and its sign come from KitBuff.visible, by operator id or name.
  it("cueSigns gives each visible buff's or stack's sign, under not and all; describeCue a name's visible words", () => {
    const artful = { not: { buff: { operator: SI, buff: "artful_intent" } } };
    expect(cueSigns(data, artful)).toEqual(["Si: the battle-skill button becomes Initial Stroke"]);
    expect(cueSigns(data, { all: [{ sp: { atLeast: 100 } }, { not: { buff: { operator: "Si", buff: "artful_intent" } } }] })).toEqual(["Si: the battle-skill button becomes Initial Stroke"]);
    expect(describeCue(data, { not: { buff: { operator: "Si", buff: "artful_intent" } } })).toBe("Si hasn't Artful Intent up");
    expect(cueSigns(data, { sp: { atLeast: 100 } })).toEqual([]);
    expect(describeRuleList(data, LIST).filter((l) => l.includes("seen as"))).toEqual(["     seen as: Si: the battle-skill button becomes Initial Stroke"]);
  });
});

describe("a profile run", () => {
  const sc = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"));
  const list = resolveRuleList(data, sc.team.map((b) => b.operator), LIST);
  const fight = withSeconds(rulesFight(sc), 40);
  it("steps by events as by frames, and plays slower than tight", () => {
    const a = playRules(data, fight, list, { seed: 3, player: casual });
    const b = playRules(data, fight, list, { seed: 3, player: casual, stepping: "frames" });
    expect(b.rotation).toEqual(a.rotation);
    const t = playRules(data, fight, list, { seed: 3 });
    expect(JSON.stringify(t.rotation)).not.toBe(JSON.stringify(a.rotation));
  });
});
