// A fight by rules that ends with the enemy's first Stagger (docs/design/rules.md "A fight with one Stagger"): how long it
// is, what is counted of it, and what other decisions along it bring, on made-up kits small enough to count by hand.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { FPS, resolveRuleList, type PolicyStep } from "@efsim/engine";
import { RuleFight, builtCore, sampledShare, type RuleRun } from "@efsim/lean";
import { fightOf } from "../scripts/lean-kits.ts";
import { IDS, UNIT, strike, type Act } from "./helpers/lean-rules.ts";

// Built here, where no time limit of a test counts it.
builtCore();

const LONG = 20 * FPS;
/** Every skill hits on its sixth frame, and the bar breaks with this one's. */
const LANDS = 5;
const heavy: Act = { kind: "battle", hits: [{ poise: 9999 }], cooldown: 99 };
/** The example's enemy's. */
const STAGGERED = 374;
/** Every other clock and the enemy's stand still for it. */
const stops: Act = { kind: "ultimate", energy: 0, hits: [], cooldown: 99, timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }] } };
const mine = { operator: IDS.a, cast: "battle" } as const;
const breaks = { operator: IDS.b, cast: "battle" } as const;
const stop = { operator: IDS.b, cast: "ultimate" } as const;
const always = { sp: { atLeast: 0 } };

interface Rules {
  readonly opener?: readonly PolicyStep[];
  readonly rules?: Parameters<typeof resolveRuleList>[2]["rules"];
}
type Skills = Readonly<Record<string, Act>>;

function fight(a: Skills, { opener = [], rules = [] }: Rules, frames: number, toStagger: boolean) {
  const { data, scenario } = fightOf({ a: { skills: a }, b: { skills: { heavy, stops } } }, { durationFrames: frames });
  return { scenario, list: resolveRuleList(data, [IDS.a, IDS.b], { opener, rules }), played: new RuleFight(data, scenario, { toStagger }) };
}

/** A bot plays it, so that each press is made on the frame it can be. */
function play(a: Skills, rules: Rules, { frames = LONG, toStagger = true } = {}): RuleRun {
  const { scenario, list, played } = fight(a, rules, frames, toStagger);
  return played.play(played.list(list, null, 0), scenario, 1, { record: true, diagnose: true, contribution: true });
}

describe("a fight that ends with the first Stagger", () => {
  // Two strikes, then the bar breaks, then strikes again.
  const list: Rules = { opener: [mine, mine, breaks], rules: [{ when: always, do: mine }] };
  const BROKEN = 20 + LANDS;

  it("is over on the Stagger's last frame, and the other fight goes on", () => {
    const [short, long] = [play({ strike }, list), play({ strike }, list, { toStagger: false })];
    expect([short.recorded?.stagger?.from, short.frames, long.frames]).toEqual([BROKEN, BROKEN + STAGGERED - 1, LONG]);
    expect(long.total).toBeGreaterThan(short.total);
    expect(long.recorded?.stagger).toBeNull();
    // What came before is the same.
    expect(long.presses.filter(([frame]) => frame <= short.frames)).toEqual(short.presses);
  });

  it("has its numbers over its own length", () => {
    const run = play({ strike }, list);
    expect(run.dps).toBeCloseTo((run.total * FPS) / run.frames, 9);
    expect(run.diagnosis?.seconds).toBeCloseTo(run.frames / FPS, 9);
    const spASecond = (one: RuleRun) => Object.values(one.contribution?.sp.attacks ?? {}).reduce((a, b) => a + b, 0);
    expect(spASecond(run)).toBe(spASecond(play({ strike }, list, { frames: run.frames, toStagger: false })));
    expect(run.recorded?.moments.mean).toBeCloseTo(run.dps, 9);
    expect(run.recorded?.byMinute).toEqual([expect.closeTo(run.total, 6)]);
    const { damage, perOperator } = run.recorded?.stagger ?? { damage: 0, perOperator: {} };
    // Two strikes and the hit that breaks the bar come before it.
    expect((run.total - damage) / UNIT).toBeCloseTo(3, 9);
    expect(perOperator).toEqual({ [IDS.a]: damage });
  });

  it("lasts as long as it may where there is no Stagger, or one that doesn't end in time", () => {
    const without = play({ strike }, { rules: [{ when: always, do: mine }] });
    expect([without.frames, without.recorded?.stagger]).toEqual([LONG, null]);
    const cut = play({ strike }, list, { frames: 200 });
    expect([cut.frames, cut.recorded?.stagger?.from]).toEqual([200, BROKEN]);
  });

  it("goes on for as long as a stop holds the Stagger, one that begins on its last frame too", () => {
    const end = LANDS + STAGGERED - 1;
    const stopped = [-20, -1, 0, 1, 20].map((after) => {
      const { presses, frames } = play({ strike }, { opener: [breaks], rules: [{ when: { since: { operator: IDS.b, cast: "battle", atLeast: (end + after) / FPS } }, do: stop }] });
      return [presses[1]?.[0] ?? null, frames - end] as const;
    });
    const [[, held]] = stopped as [readonly [number, number]];
    expect(held).toBeGreaterThan(0);
    expect(stopped).toEqual([[end - 20, held], [end - 1, held], [end, held], [null, 0], [null, 0]]);
  });
});

describe("another decision along it", () => {
  const strong: Act = { kind: "battle", hits: [{ scaleValue: 9 }], cooldown: 99 };
  const samplesOf = (rules: Rules, toStagger = true, frames = 4 * LONG) => {
    const { scenario, list, played } = fight({ strong }, rules, frames, toStagger);
    return played.rollouts(list, scenario, null, 0, []).samples([1]).flat();
  };

  it("is played to the fight's own end, and worth the DPS it makes of it", () => {
    const own = play({ strong }, { opener: [breaks] }, { frames: 4 * LONG });
    const samples = samplesOf({ opener: [breaks] }).filter(({ press }) => press?.operator === IDS.a);
    expect(samples.length).toBeGreaterThan(1);
    expect(samples.every(({ frame }) => frame <= own.frames)).toBe(true);
    // To the last, each of which stands for all the fight.
    expect(Math.max(...samples.map(({ frame }) => frame))).toBeGreaterThan(own.frames - 6 * FPS);
    expect([sampledShare(LONG, true), sampledShare(4 * LONG)]).toEqual([1, 1 - (45 * FPS) / (4 * LONG)]);
    for (const { frame, gain } of samples) expect(gain).toBeCloseTo(frame + LANDS <= own.frames ? (9 * (frame + LANDS > LANDS ? 1.3 : 1) * UNIT) / own.total : 0, 6);
    // Of a fight that goes on, the last 45 s have no time left to show anything.
    expect(Math.max(...samplesOf({ opener: [breaks] }, false).map(({ frame }) => frame))).toBeLessThanOrEqual(4 * LONG - 45 * FPS);
  });

  it("counts a Stagger it puts off, more than 20 s later and where the fight is over first", () => {
    const list: Rules = { opener: [mine], rules: [{ when: { sp: { atLeast: 260 } }, do: breaks }] };
    const own = play({ strong }, list, { frames: 4 * LONG });
    const HELD = 10 * FPS;
    const heldBack = (frames: number) => samplesOf(list, true, frames).filter(({ hold }) => hold !== undefined);
    const [[late], [cut]] = [heldBack(4 * LONG), heldBack(own.frames + 100)];
    expect([late?.frame, late?.gain]).toEqual([own.frames - LANDS - STAGGERED + 1, expect.closeTo(own.frames / (own.frames + HELD) - 1, 2)]);
    expect(own.frames + HELD - (late?.frame ?? 0)).toBeGreaterThan(20 * FPS);
    expect(cut?.gain).toBeCloseTo(own.frames / (own.frames + 100) - 1, 6);
  });

  it("counts a Stagger it brings forward: the same hits in less time", () => {
    // By the list he strikes once and breaks the bar when the SP is at 260.
    const late: Rules = { opener: [mine], rules: [{ when: { sp: { atLeast: 260 } }, do: breaks }] };
    const own = play({ strong }, late, { frames: 4 * LONG });
    const sooner = samplesOf(late).filter(({ press }) => press?.operator === IDS.b && press.cast === "battle");
    expect(sooner.length).toBeGreaterThan(0);
    for (const { frame, gain } of sooner) expect(gain).toBeCloseTo(own.frames / (frame + LANDS + STAGGERED - 1) - 1, 6);
  });
});
