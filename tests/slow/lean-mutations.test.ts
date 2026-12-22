// Every number and word the lean core is handed must matter: one of them changed, and the fight that shows it is another
// (docs/design/lean-core.md, principle 11). Changed are the made-up fights of the rules' own tests, which run here first,
// and in the example team's fight what no made-up one shows. What none shows is listed here with why.
// scans: packages/lean/
import { expect, it } from "vitest";
import { resolveRuleList } from "@efsim/engine";
import { LeanCore, compileFight, compileRules, type Player } from "@efsim/lean";
import { readFight } from "../../scripts/lean.ts";
import { leavesOf, withLeaf, type Leaf } from "../helpers/lean.ts";
import { madeUpFights } from "../helpers/lean-rules.ts";
import { fixedRules } from "../helpers/rule-lists.ts";
import "../lean-acting.test.ts";
import "../lean-player.test.ts";
import "../lean-rules-giving.test.ts";
import "../lean-rules.test.ts";

/** So often a place is tried in a fight, in values spread over it: in the example's, and in a made-up one or for a listed place. */
const TRIES = 25;
const FEW_TRIES = 5;

/** The places no fight shows; one a line, sorted. A small fight in tests/lean-rules.test.ts takes a line away. */
const UNSEEN: readonly (readonly [place: RegExp, why: string])[] = [
  [/^\.by\.rules\.presses$/, "only how much room the presses get"],
  [/^\.by\.rules\.rules\[\]\.atPress\.(?!.*comboNext)/, "these cues hold at the press whenever the rule's own does"],
  [/^\.model\.buffs\[\]\.endsAsOne$/, "no trigger hears such a buff end"],
  [/^\.model\.enemy\.burstDelay\.(natural|pulse)$/, "no infliction of Electric or Nature yet"],
  [/^\.model\.enemy\.reactionFrames\.(corrosion|electrification)/, "no infliction of Electric or Nature yet"],
  [/^\.model\.listeners\.inflicted\.(natural|pulse)/, "no infliction of Electric or Nature yet"],
  [/^\.model\.listeners\.reaction\./, "no trigger hears a reaction by its infliction's element"],
  [/^\.model\.operators\[\]\.statusHits\.burst\.(natural|pulse)/, "no infliction of Electric or Nature yet"],
  [/^\.model\.operators\[\]\.statusHits\.reaction\.(corrosion|electrification)/, "no infliction of Electric or Nature yet"],
  [/^\.model\.skills\[\]\.jumps\[\]\.condition\.vulnerable$/, "the enemy has more stacks than either number whenever the skill is pressed"],
  [/^\.model\.skills\[\]\.press\.available\.all/, "the button shows another skill then"],
  [/^\.model\.triggers\[\]\.actions\[\]\.what\.giveSp\.(basic|combo|none)/, "the SP comes with battle skills and ultimates"],
];

interface Played {
  readonly model: object;
  readonly by: Player;
}

it("changes a fight with every entry of its tables but the listed ones", () => {
  const { data, scenario } = readFight();
  const { model, names } = compileFight(data, scenario);
  // Not the example's own list, which the searches keep changing.
  const list = resolveRuleList(data, scenario.team.map((build) => build.operator), fixedRules("akekuri"));
  const fights: Played[] = [...madeUpFights, { model, by: { rules: compileRules(names, list) } }];
  const places = fights.map((fight) => byPlace(leavesOf(fight)));
  const seen = new Set<string>();
  const tried = new Set<string>();
  for (const [i, fight] of fights.entries()) {
    const plain = played(fight);
    for (const [place, leaves] of places[i] ?? []) {
      if (seen.has(place)) continue;
      const tries = i < madeUpFights.length || isListed(place) ? FEW_TRIES : TRIES;
      const others = changesOf(tries, leaves, new Set(places.flatMap((x) => x.get(place)?.map(({ value }) => value) ?? [])));
      if (others.length > 0) tried.add(place);
      if (others.some(([{ path }, other]) => played(withLeaf(fight, path, other) as Played) !== plain)) seen.add(place);
    }
  }
  const unseen = [...tried].filter((place) => !seen.has(place));
  expect(tried.size).toBeGreaterThan(250);
  expect(unseen.filter((place) => !isListed(place))).toEqual([]);
  expect(UNSEEN.filter(([known]) => !unseen.some((place) => known.test(place)))).toEqual([]);
});

function isListed(place: string): boolean {
  return UNSEEN.some(([known]) => known.test(place));
}

/** What a fight came to, or how it stopped; for the small ones landing by landing. */
function played({ model, by }: Played): string {
  try {
    return JSON.stringify(new LeanCore(model).play([1001], by, { landings: "presses" in by, endState: true }));
  } catch (error) {
    return String(error);
  }
}

/** The leaves of each place; without a test's own presses. */
function byPlace(leaves: readonly Leaf[]): Map<string, Leaf[]> {
  const places = new Map<string, Leaf[]>();
  for (const leaf of leaves) if (!leaf.place.startsWith(".by.presses")) places.set(leaf.place, [...(places.get(leaf.place) ?? []), leaf]);
  return places;
}

/** Some of a place's leaves, each with another value it could have: for a word or null one of those it has elsewhere. */
function changesOf(tries: number, leaves: readonly Leaf[], values: ReadonlySet<unknown>): (readonly [Leaf, unknown])[] {
  const step = Math.max(1, Math.floor(leaves.length / tries));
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
