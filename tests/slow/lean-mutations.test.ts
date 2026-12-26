// Every number and word the lean core is handed must matter: one of them changed, and the fight that shows it is another
// (docs/design/lean-core.md, principle 11). Changed are the made-up fights of the rules' own tests, which run here first,
// and in the example team's fight what no made-up one shows. What none shows is listed here with why.
//
// Five minutes and more, in background mode:
//   npx vitest run --config vitest.logs.config.ts tests/slow/lean-mutations.test.ts --reporter=default --reporter=./scripts/vitest-progress.ts
// and with EFSIM_LEAN_PLACES='<regexp>' before it, some seconds: only the places it matches, as `triggers\[\]\.cooldown`.
// It fails as the whole run would, and prints which of them are among those listed below or have no other value to try.
// lint:changed runs it so for what a change adds to the core's border.
// scans: packages/lean/
import { expect, it } from "vitest";
import { resolveRuleList } from "@efsim/engine";
import { LeanCore, USUAL_PLAYER, builtCore, compileFight, compileRules, energyAtStart, type Player } from "@efsim/lean";
import { readFight } from "../../scripts/lean-fights.ts";
import { leavesOf, withLeaf, type Leaf } from "../helpers/lean.ts";
import { madeUpFights } from "../helpers/lean-rules.ts";
import { fixedRules } from "../helpers/rule-lists.ts";
import "../lean-acting.test.ts";
import "../lean-enemy.test.ts";
import "../lean-player.test.ts";
import "../lean-rules-giving.test.ts";
import "../lean-rules.test.ts";

// Not the build with its checks on: what one of them stops isn't another fight. Built outside the test's time limit.
builtCore();

/** So often a place is tried in a fight, in values spread over it: in the example's, and in a made-up one or for a listed place. */
const TRIES = 25;
const FEW_TRIES = 5;

/** The places no fight shows; one a line, sorted. A small fight in tests/lean-rules.test.ts takes a line away. */
const UNSEEN: readonly (readonly [place: RegExp, why: string])[] = [
  [/^\.model\..*(appliesAfter|apply)\[\]\.what\.consume\.stacks\.fixed$/, "all there are, so more is as good"],
  [/^\.model\.listeners\.attackedWithArts\.pulse/, "no enemy attacks with Electric"],
  [/^\.model\.listeners\.reactionMade\.(combustion\.fire|electrification\.pulse|solidification\.cryst|corrosion\.natural)\b/, "an element makes no reaction of itself"],
  [/^\.model\.operators\[\]\.statusHits\.stagger\.breach\b/, "only a status that lands before its hit deals Stagger, which a Breach doesn't"],
  [/^\.model\.skills\[\]\.press\.available\.all/, "the button shows another skill then"],
  [/^\.model\.triggers\[\]\.actions\[\]\.what\.giveSp\.(basic|combo|none)/, "the SP comes with battle skills and ultimates"],
];

/** Only these places are tried, where someone asks for some. */
const ASKED = process.env["EFSIM_LEAN_PLACES"];
const asked = new RegExp(ASKED ?? "");

interface Played {
  readonly test: string;
  readonly model: object;
  readonly by: Player;
  readonly energy: readonly number[];
}

it("changes a fight with every entry of its tables but the listed ones", () => {
  const { data, scenario } = readFight();
  const { model, names } = compileFight(data, scenario);
  // Not the example's own list, which the searches keep changing.
  const list = resolveRuleList(data, scenario.team.map((build) => build.operator), fixedRules("akekuri"));
  const fights: Played[] = [...madeUpFights, { test: "the example team's fight", model, by: { rules: compileRules(names, list, USUAL_PLAYER) }, energy: energyAtStart(names, scenario) }];
  const places = fights.map((fight) => byPlace(leavesOf({ model: fight.model, by: fight.by, energy: fight.energy })));
  const seen = new Set<string>();
  /** With the first fight that has it and what it is there. */
  const tried = new Map<string, string>();
  for (const [i, fight] of fights.entries()) {
    const plain = played(fight);
    for (const [place, leaves] of places[i] ?? []) {
      if (seen.has(place)) continue;
      const tries = i < madeUpFights.length || isListed(place) ? FEW_TRIES : TRIES;
      const others = changesOf(tries, leaves, new Set(places.flatMap((x) => x.get(place)?.map(({ value }) => value) ?? [])));
      const [first] = others;
      if (first && !tried.has(place)) tried.set(place, `${place}: ${JSON.stringify(first[0].value)} in "${fight.test}", as ${JSON.stringify(first[1])} the same fight`);
      if (others.some(([{ path }, other]) => played(withLeaf(fight, path, other) as Played) !== plain)) seen.add(place);
    }
  }
  const unseen = [...tried.keys()].filter((place) => !seen.has(place));
  const told = (of: readonly string[]) => of.map((place) => tried.get(place));
  if (ASKED !== undefined) {
    const all = new Set(places.flatMap((x) => [...x.keys()]));
    const listed = told(unseen.filter(isListed));
    const untried = [...all].filter((place) => !tried.has(place));
    process.stdout.write([`${all.size} place(s) match ${ASKED}`, ...listed.map((place) => `listed as seen in no fight: ${place}`), ...untried.map((place) => `no other value to try: ${place}`)].map((line) => `lean-mutations: ${line}\n`).join(""));
  }
  expect(told(unseen.filter((place) => !isListed(place)))).toEqual([]);
  if (ASKED !== undefined) return;
  expect(tried.size).toBeGreaterThan(250);
  expect(UNSEEN.filter(([known]) => !unseen.some((place) => known.test(place)))).toEqual([]);
});

function isListed(place: string): boolean {
  return UNSEEN.some(([known]) => known.test(place));
}

/** What a fight came to, or how it stopped; for the small ones landing by landing. */
function played({ model, by, energy }: Played): string {
  try {
    return JSON.stringify(new LeanCore(model).play([1001], by, { energy, record: !("rules" in by), endState: true }));
  } catch (error) {
    return String(error);
  }
}

/** The leaves of each place that is asked for; without a test's own presses. */
function byPlace(leaves: readonly Leaf[]): Map<string, Leaf[]> {
  const places = new Map<string, Leaf[]>();
  for (const leaf of leaves) if (!leaf.place.startsWith(".by.presses") && asked.test(leaf.place)) places.set(leaf.place, [...(places.get(leaf.place) ?? []), leaf]);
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
  return Number.isInteger(value) ? value + 1 + (Math.abs(value) >> 1) : value * 1.5 + 1;
}
