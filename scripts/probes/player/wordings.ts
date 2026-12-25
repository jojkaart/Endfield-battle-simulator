// Probe (scripts/probes/README.md): round 93 (2026-12-22, docs/design/rules.md "Noticing"): what a rule list gains by
// being worded otherwise, the play it stands for unchanged. A player who notices things and not rules makes every
// wording worth 0, but BY_LABEL, which costs a look. Each list is played as written and in each wording, on common seeds and from both starts (the
// -zero companion where there is one); a row is the wording's paired change of DPS against the list as
// written ± its standard error, the mean of the starts per seed.
//
// Usage: node scripts/with-lock.ts --name wordings --kind single node scripts/probes/player/wordings.ts [--player tight,casual]
//          [--list <scenario.json>:<rules.json>]… [--wording <name>]… [--seeds 32] [--first-seed 1001]
//          [--json <file>] [--against <file>]
//   --list      default: every examples/ team with a rules file and the variants with one
//   --wording   default all of WORDINGS; "none": the lists as written alone
//   --json      the per-seed rows, for another code's --against (at-commit.ts <ref> --run this script)
//   --against   also each list as written against those rows (the same seeds and list): the change of the code

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { POLICY_REACTION_SECONDS, resolveRuleList, startsObjective, stepsOf, type GameData, type PolicyCue, type PolicyStep, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { RULES_SECONDS, readRuleList } from "../../../packages/cli/src/rules.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { printHelp } from "../../usage.ts";

type Rule = RuleList["rules"][number];

const always: PolicyCue = { sp: { atLeast: 0 } };
const both = (a: PolicyCue, b: PolicyCue): PolicyCue => ({ all: [a, b] });
const eachRule = (f: (r: Rule) => readonly Rule[]) => (list: RuleList): RuleList => ({ ...list, rules: list.rules.flatMap(f) });
/** A rule in two halves by a condition that has nothing to do with it: together they say what it said. */
const halves = (by: PolicyCue) => eachRule((r) => [by, { not: by }].map((c) => ({ ...r, when: both(r.when, c) })));

/** A cue with each "at least a" SP said as "a to a + 1, or a + 1 and up". */
function inRanges(cue: PolicyCue): PolicyCue {
  if ("all" in cue) return { all: cue.all.map(inRanges) };
  if ("any" in cue) return { any: cue.any.map(inRanges) };
  if ("not" in cue) return { not: inRanges(cue.not) };
  if (!("sp" in cue) || cue.sp.atLeast === undefined || cue.sp.below !== undefined) return cue;
  return { any: [{ sp: { atLeast: cue.sp.atLeast, below: cue.sp.atLeast + 1 } }, { sp: { atLeast: cue.sp.atLeast + 1 } }] };
}

/** The one wording that says more: the player must read which skill the button shows, a look after every change of it. */
export const BY_LABEL = "a rule for each skill its button shows";

/** What a cue asks for beside the absence of an operator's states that change the button (Si's Artful Intent); null: it asks for none. */
function withoutSigns(data: GameData, operator: string, cue: PolicyCue): PolicyCue | null {
  if ("all" in cue) {
    const parts = cue.all.map((c) => withoutSigns(data, operator, c));
    return parts.every((c) => c === null) ? null : { all: parts.map((c, i) => c ?? (cue.all[i] as PolicyCue)) };
  }
  if (!("not" in cue) || !("buff" in cue.not) || cue.not.buff.operator !== operator) return null;
  const { buff } = cue.not.buff;
  const sign = data.kits.operators[operator]?.buffs?.find((b) => b.id === buff)?.visible;
  return typeof sign === "object" && sign.why.startsWith("the battle-skill button becomes") ? always : null;
}

/** Each wording: the list said otherwise (`controlled`: the operator whose basic attacks fill the time between the rules). */
export const WORDINGS: Readonly<Record<string, (list: RuleList, controlled: string, data: GameData) => RuleList>> = {
  twice: eachRule((r) => [r, r]),
  // Round 88's: the copy says a condition more that always holds.
  "twice, the copy reworded": eachRule((r) => [r, { ...r, when: both(r.when, always) }]),
  // Two thresholds a point apart: the lower one can't be noticed apart.
  "twice, the copy from 101 SP": eachRule((r) => [r, { ...r, when: both(r.when, { sp: { atLeast: 101 } }) }]),
  "split by the enemy's infliction": halves({ infliction: {} }),
  "split by a half full Stagger bar": halves({ stagger: { below: 50 } }),
  // The first piece passes unnoticed.
  "each threshold as two ranges": (list) => ({ ...list, rules: list.rules.map((r) => ({ ...r, when: inRanges(r.when) })) }),
  "split by a combo icon": (list) => ({ ...list, rules: list.rules.flatMap((r) => [{ combo: stepsOf(r)[0]?.operator as string }, { not: { combo: stepsOf(r)[0]?.operator as string } }].map((c) => ({ ...r, when: both(r.when, c) }))) }),
  // The skill's own cost left to the button.
  "at 0 SP for at 100": (list) => {
    const free = (c: PolicyCue): PolicyCue => ("all" in c ? { all: c.all.map(free) } : "sp" in c && c.sp.atLeast === 100 && c.sp.below === undefined ? always : c);
    return { ...list, rules: list.rules.map((r) => (stepsOf(r)[0]?.cast === "battle" ? { ...r, when: free(r.when) } : r)) };
  },
  "rules that never fire": (list) => ({ ...list, rules: [...list.rules.map((r) => ({ ...r, when: both(r.when, { sp: { atLeast: 301 } }) })), ...list.rules] }),
  // Each rule that asks for SP says a lower amount of its own beside it: 1, 2, … less.
  "a lower SP beside the SP asked for": (list) => ({
    ...list,
    rules: list.rules.map((r, i) => {
      const asked = ("all" in r.when ? r.when.all : [r.when]).flatMap((c) => ("sp" in c ? (c.sp.atLeast ?? []) : []));
      return asked.length ? { ...r, when: both(r.when, { sp: { atLeast: Math.max(0, Math.max(...asked) - 1 - i) } }) } : r;
    }),
  }),
  [BY_LABEL]: (list, _controlled, data) => ({
    ...list,
    rules: list.rules.flatMap((r) => {
      const [first, ...rest] = stepsOf(r) as [PolicyStep, ...PolicyStep[]];
      const labels = (data.kits.operators[first.operator]?.skills ?? []).filter((s) => s.kind === first.cast && !s.followUpOnly).map((s) => s.label ?? s.skillId);
      return first.shows !== undefined || labels.length < 2 ? [r] : labels.map((shows) => ({ ...r, do: [{ ...first, shows }, ...rest] }));
    }),
  }),
  // "While Artful Intent isn't up" as "if the button shows the plain battle skill".
  "a state that changes the button, by the button": (list, _controlled, data) => ({
    ...list,
    rules: list.rules.map((r) => {
      const [first, ...rest] = stepsOf(r) as [PolicyStep, ...PolicyStep[]];
      const when = first.cast === "battle" && first.shows === undefined ? withoutSigns(data, first.operator, r.when) : null;
      const plain = data.kits.operators[first.operator]?.skills.find((s) => s.kind === "battle" && s.skillId.endsWith("_normal_skill"));
      return when && plain ? { ...r, when, do: [{ ...first, shows: plain.label ?? plain.skillId }, ...rest] } : r;
    }),
  }),
  // The press the driver makes anyway where no rule does.
  "the basic attack as the last rule": (list, controlled) => ({ ...list, rules: [...list.rules, { when: always, do: { operator: controlled, cast: "basic" } }] }),
};

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** b against a, paired by seed, in percent of a's mean: "+1.2% ± 0.4". */
function change(a: readonly number[], b: readonly number[]): string {
  const d = b.map((x, i) => x - (a[i] as number));
  const m = mean(d);
  const se = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (d.length - 1) / d.length);
  const pct = (x: number) => ((100 * x) / mean(a)).toFixed(1);
  return `${m >= 0 ? "+" : ""}${pct(m)}% ± ${pct(se)}`;
}

/** The lists with a scenario beside them: the examples' and the variants'. */
function everyList(root: string): string[] {
  return ["examples", "examples/variants"].flatMap((dir) =>
    readdirSync(join(root, dir))
      .filter((f) => f.endsWith(".rules.json"))
      .map((f) => {
        const scenario = f.replace(/(-casual|-precise)?(-stronger)?\.rules\.json$/, ".scenario.json");
        return `${[dir, "examples"].map((d) => join(d, scenario)).find((s) => existsSync(join(root, s)))}:${join(dir, f)}`;
      }),
  );
}

function main() {
  const { values } = parseArgs({
    options: { player: { type: "string", default: "tight,casual" }, list: { type: "string", multiple: true }, wording: { type: "string", multiple: true }, seeds: { type: "string", default: "32" }, "first-seed": { type: "string", default: "1001" }, json: { type: "string" }, against: { type: "string" } },
  });
  const wordings = values.wording === undefined ? Object.keys(WORDINGS) : values.wording.filter((w) => w !== "none");
  const unknown = wordings.find((w) => !(w in WORDINGS));
  if (unknown !== undefined) throw new Error(`--wording ${unknown}: one of ${Object.keys(WORDINGS).join(" | ")} | none`);
  const data = loadGameData();
  const [first, seeds] = [Number(values["first-seed"]), Number(values.seeds)];
  const before = values.against === undefined ? undefined : (JSON.parse(readFileSync(values.against, "utf8")) as Record<string, number[]>);
  const rows: Record<string, number[]> = {};
  for (const player of (values.player as string).split(",")) {
    const runs = new SearchRuns(data, { seconds: RULES_SECONDS, reaction: POLICY_REACTION_SECONDS, player: readPlayer(player) });
    for (const spec of values.list ?? everyList(resolve("."))) {
      const [file, rules] = spec.split(":") as [string, string];
      const starts = [file, file.replace(".scenario.json", "-zero.scenario.json")].filter((f) => existsSync(f)).map((f) => readScenario(resolve(f)));
      const written = resolveRuleList(data, (starts[0] as (typeof starts)[number]).team.map((b) => b.operator), readRuleList(resolve(rules)));
      const { controlled, team } = starts[0] as (typeof starts)[number];
      const ids = team.map(({ operator }) => operator);
      const lists = [written, ...wordings.map((w) => resolveRuleList(data, ids, (WORDINGS[w] as (typeof WORDINGS)[string])(written, controlled ?? (ids[0] as string), data)))];
      const bySeed = lists.map((list) => startsObjective(starts.map((start) => runs.dps(start, list, seeds, first))));
      const name = `${player} ${rules.replace(/^.*\//, "").replace(".rules.json", "")}`;
      const asWritten = bySeed[0] as number[];
      rows[name] = asWritten;
      const was = before?.[name];
      const against = was ? ` (${change(was, asWritten)} against ${Math.round(mean(was)).toLocaleString("en-US")})` : "";
      console.log(`${name}: ${Math.round(mean(asWritten)).toLocaleString("en-US")}${against}`);
      wordings.forEach((w, i) => console.log(`  ${w}: ${change(asWritten, bySeed[i + 1] as number[])}`));
    }
  }
  if (values.json !== undefined) writeFileSync(values.json, `${JSON.stringify(rows)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
