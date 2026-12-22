// Every number and word the lean core is handed must matter: one of them changed, and the fight that shows it is another
// (docs/design/lean-core.md, principle 11). What no example team's fight can show is listed here with why; a rule of its
// own in tests/lean-rules.test.ts covers it where one can.
// scans: packages/lean/
import { expect, it } from "vitest";
import { LeanCore, compileFight, compileRules } from "@efsim/lean";
import { otherBuilds } from "../../scripts/lean.ts";
import { fightWithoutHitStops, leavesOf, withLeaf, type Leaf } from "../helpers/lean.ts";

/** The builds beside the team's own that show places no other shows. */
const BUILDS = ["Rossi controlled", "Rossi in Frontiers", "Rossi in Bonekrusha", "Rossi in Eternal Xiranite"];
/** A place is tried this often, in values spread over the fight, before it counts as unseen. */
const TRIES = 25;

/** The places these fights don't show. */
const UNSEEN: readonly (readonly [place: RegExp, why: string])[] = [
  [/^\.operators\[\]\.statusHits\.(burst|reaction\.(electrification|corrosion))/, "the team makes no such status (Rossi's and Akekuri's Heat meets Cryst alone)"],
  [/^\.enemy\.(burstDelay|reactionFrames\.(electrification|corrosion))/, "the same"],
  [/^\.listeners\.(inflicted|reaction)\./, "the same, or a trigger that hears it asks for more"],
  [/^\.enemy\.inflictionFrames$/, "every infliction is used up in time (seen in the fights with hit-stops: the port of round 91's rules takes this line out)"],
  [/^\.sp\.max$/, "a player who spends SP never fills it"],
  [/^\.skills\[\]\.(goesOver\[\]\.until|heldOff\[\]\.from|press\.available)/, "the player presses in time, or the button shows another skill"],
  [/^\.skills\[\]\.jumps\[\]\.condition\.vulnerable$/, "the enemy has more stacks than either number whenever the skill is pressed"],
  [/^\.hits\[\]\.(kind|applies\[\]\.what\.vulnerable)$/, "no trigger of the team tells these hits' kinds apart; the enemy has 4 stacks"],
  [/^\.buffs\[\]\.(endsAsOne|ranked\.priority)$/, "no trigger hears these buffs end; the ranked buffs are of one priority"],
  [/^\.triggers\[\]\.actions\[\]\.what\.giveSp\.(basic|combo|none)/, "the SP comes with battle skills and ultimates"],
  [/^\.triggers\[\]\.actions\[\]\.what\.extendBuff/, "its trigger never acts in these fights"],
];

it("changes the fight with every entry of its tables but the listed ones (operators without their own hit-stops: waiting for the port of round 91's rules)", () => {
  const { data, scenario, list } = fightWithoutHitStops();
  const builds = otherBuilds(data, scenario).filter(({ name }) => BUILDS.includes(name));
  expect(builds.map(({ name }) => name).sort()).toEqual([...BUILDS].sort());
  const seen = new Set<string>();
  const tried = new Set<string>();
  for (const build of [scenario, ...builds.map((x) => x.scenario)]) {
    const { model, names } = compileFight(data, build);
    const rules = compileRules(names, list);
    const plain = played(model, rules);
    for (const [place, leaves] of byPlace(leavesOf(model))) {
      if (seen.has(place)) continue;
      const others = changesOf(leaves);
      if (others.length > 0) tried.add(place);
      if (others.some(([{ path }, other]) => played(withLeaf(model, path, other) as object, rules) !== plain)) seen.add(place);
    }
  }
  const unseen = [...tried].filter((place) => !seen.has(place));
  expect(tried.size).toBeGreaterThan(200);
  expect(unseen.filter((place) => !UNSEEN.some(([known]) => known.test(place)))).toEqual([]);
  expect(UNSEEN.filter(([known]) => !unseen.some((place) => known.test(place)))).toEqual([]);
});

/** What a fight came to, or how it stopped. */
function played(model: object, rules: object): string {
  try {
    return JSON.stringify(new LeanCore(model).play([1001], { rules }, { endState: true }));
  } catch (error) {
    return String(error);
  }
}

function byPlace(leaves: readonly Leaf[]): Map<string, Leaf[]> {
  const places = new Map<string, Leaf[]>();
  for (const leaf of leaves) places.set(leaf.place, [...(places.get(leaf.place) ?? []), leaf]);
  return places;
}

/** Some of a place's leaves, each with another value it could have; none where every one is the same word or null. */
function changesOf(leaves: readonly Leaf[]): (readonly [Leaf, unknown])[] {
  const values = new Set(leaves.map(({ value }) => value));
  const step = Math.max(1, Math.floor(leaves.length / TRIES));
  return leaves
    .filter((_, i) => i % step === 0)
    .map((leaf) => [leaf, otherValue(leaf.value, values)] as const)
    .filter(([, other]) => other !== undefined);
}

function otherValue(value: unknown, known: ReadonlySet<unknown>): unknown {
  if (typeof value === "boolean") return !value;
  if (typeof value !== "number") return [...known].find((other) => other !== value);
  return Number.isInteger(value) ? value + 1 + (value >> 1) : value * 1.5 + 1;
}
