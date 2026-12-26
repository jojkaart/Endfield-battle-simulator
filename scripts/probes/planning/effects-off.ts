// What one effect of an operator is worth to the whole team (round 131): the effect switched off in the kit, the team and
// its list as they were, the same seeds. It says what the contribution report's credit leaves out: what an infliction
// makes possible, a combo another one lights, Stagger, SP, energy, a heal that sets a weapon off.
//
// Usage: node scripts/probes/planning/effects-off.ts <x.scenario.json> <y.rules.json> [--player casual] [--seeds 96]
//          [--only <words of a row>] [--search]
//   --search  where the team loses 3% and more, the list searched again without the effect as well, a row of its own (a
//             minute each; not for buttons, whose rules just go): what a player who knows that it's gone loses. The first
//             row alone can mislead: a rule that waits for what never comes holds up all behind it.
// The effects of each operator, where they have them:
//   statuses   inflictions, forced reactions and bursts, Vulnerable and physical statuses of their hits and triggers
//   lights     teammates' combos aren't lit by what they do
//   stagger    their hits' Stagger
//   sp         the SP of their combo, ultimate and triggers (not a refund of their battle skill)
//   heals      their heals, for what those set off
//   efficiency their points on teammates' Ultimate Gain Efficiency
//   control    a freeze or an immobilization of their hits
//   cooldowns  what they take off teammates' cooldowns
//   battle, combo, ultimate, presses  that button of theirs, or all three, never pressed
// The loss in points of the team's damage, and out of whose credit (the contribution report's) it goes: their own, which
// the report has; the others' on hits of theirs, which had to be shared somehow and went to who raised them; and the
// others' on the others' hits, the damage the effect had made possible, which the report gives them nothing of. The last
// one's makers are named. One thread, some five minutes a team.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { pairedGain, rulesFight, stepsOf, type GameData, type PolicyStep, type ResolvedRuleList, type TimelineScenario } from "@efsim/engine";
import { keptList, objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { CorePlayer } from "../../../packages/cli/src/ruleruns.ts";
import { searchFrom } from "../../../packages/cli/src/searchstarts.ts";
import { printHelp } from "../../usage.ts";
import { mean } from "./team-parts.ts";

/** A kit as its JSON, which the switches cut pieces out of. */
type Node = Record<string, unknown>;
interface Kit extends Node {
  skills: (Node & { skillId: string; kind: string; hits?: Node[] })[];
  triggers?: (Node & { id: string; on: { event: string; skills?: string[]; kinds?: string[] }; do: Node[]; if?: unknown })[];
  buffs?: (Node & { id: string; target?: string; modifiers?: Node[] })[];
}

/** Every object inside, the outer ones first. */
function eachNode(of: unknown, visit: (node: Node) => void): void {
  if (Array.isArray(of)) return of.forEach((x) => eachNode(x, visit));
  if (typeof of !== "object" || of === null) return;
  visit(of as Node);
  Object.values(of).forEach((x) => eachNode(x, visit));
}

const STATUSES = ["infliction", "forcedReaction", "forcedBurst", "vulnerable", "physicalStatus"];
const without = (kit: Kit, drop: (node: Node) => boolean) => eachNode([kit.skills, kit.triggers], (node) => {
  for (const key of ["applies", "do"]) if (Array.isArray(node[key])) node[key] = (node[key] as Node[]).filter((x) => !drop(x));
});

const ULTIMATE_GAIN_EFFICIENCY = 44;
/** An own buff for the whole fight that says whose an event is. */
const MARK = "probe_mark";

interface Effect {
  readonly name: string;
  /** Changes the kits; false: there is nothing to switch off. */
  readonly off: (kits: Readonly<Record<string, Kit>>, id: string, team: readonly string[]) => boolean;
}

/** Applies a change and says whether it was one. */
const changed = (kit: Kit, change: (kit: Kit) => void) => {
  const before = JSON.stringify(kit);
  change(kit);
  return JSON.stringify(kit) !== before;
};
const kitOf = (kits: Readonly<Record<string, Kit>>, id: string) => kits[id] as Kit;

const EFFECTS: readonly Effect[] = [
  { name: "statuses", off: (kits, id) => changed(kitOf(kits, id), (kit) => without(kit, ({ kind }) => STATUSES.includes(kind as string))) },
  {
    name: "lights",
    off: (kits, id, team) => {
      for (const one of team) kitOf(kits, one).buffs = [...(kitOf(kits, one).buffs ?? []), { id: MARK, label: "whose event it is", target: "self", modifiers: [] }];
      const mark = kitOf(kits, id);
      mark.triggers = [...(mark.triggers ?? []), { id: MARK, on: { event: "fightStart" }, by: "self", do: [{ kind: "buff", buff: MARK }] }];
      return team.filter((other) => other !== id).map((other) => {
        const kit = kitOf(kits, other);
        return changed(kit, () => kit.triggers?.forEach((trigger) => {
          if ((trigger as { by?: string }).by === "self") return;
          trigger.do = trigger.do.map((x) => (x.kind === "openCombo" ? { ...x, if: { all: [...(x.if ? [x.if] : []), { not: { eventOperator: { buffActive: MARK } } }] } } : x));
        }));
      }).includes(true);
    },
  },
  { name: "stagger", off: (kits, id) => changed(kitOf(kits, id), (kit) => eachNode([kit.skills, kit.triggers], (node) => void delete node.poise)) },
  {
    name: "sp",
    off: (kits, id) => changed(kitOf(kits, id), (kit) => {
      const battle = kit.skills.filter(({ kind }) => kind === "battle").map(({ skillId }) => skillId);
      for (const { kind, hits } of kit.skills) if (kind === "combo" || kind === "ultimate") hits?.forEach((hit) => (hit.sp !== undefined ? (hit.sp = 0) : undefined));
      for (const trigger of kit.triggers ?? []) if (!(trigger.on.event === "cast" && trigger.on.skills?.every((x) => battle.includes(x)))) trigger.do = trigger.do.filter(({ kind }) => kind !== "sp");
    }),
  },
  { name: "heals", off: (kits, id) => changed(kitOf(kits, id), (kit) => { eachNode(kit.triggers, (node) => { for (const key of ["do", "actions"]) if (Array.isArray(node[key])) node[key] = (node[key] as Node[]).filter(({ kind }) => kind !== "heal"); }); eachNode(kit.skills, (node) => void delete node.heals); }) },
  { name: "efficiency", off: (kits, id) => changed(kitOf(kits, id), (kit) => kit.buffs?.forEach((buff) => { if (buff.target === "team") buff.modifiers = (buff.modifiers ?? []).filter(({ attr }) => attr !== ULTIMATE_GAIN_EFFICIENCY); })) },
  { name: "control", off: (kits, id) => changed(kitOf(kits, id), (kit) => without(kit, ({ kind }) => kind === "control")) },
  { name: "cooldowns", off: (kits, id) => changed(kitOf(kits, id), (kit) => kit.triggers?.forEach((trigger) => (trigger.do = trigger.do.filter((x) => !(x.kind === "cooldown" && x.who !== "self"))))) },
];

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { player: { type: "string", default: "casual" }, seeds: { type: "string", default: "96" }, only: { type: "string", default: "" }, search: { type: "boolean" } } });
  const [scenarioFile, rulesFile] = positionals;
  if (!scenarioFile || !rulesFile) throw new Error("a scenario and a rules file; --help says the rest");
  const data = loadGameData();
  const starts = [scenarioFile, scenarioFile.replace(".scenario.json", "-zero.scenario.json")].map((file) => readScenario(file));
  const [scenario] = starts as [TimelineScenario];
  const team = scenario.team.map(({ operator }) => operator);
  const list = readRules(rulesFile, data, scenario.team);
  const player = readPlayer(values.player);
  const seeds = Number(values.seeds);
  const nameOf = (id: string) => data.operators[id]?.name ?? id;
  /** The DPS by seed, both starts' mean, and on average whose credit it is, by whose hits. */
  const played = (its: GameData, rules: ResolvedRuleList) => {
    const core = new CorePlayer(its);
    const runs = starts.map((start) => core.runs({ scenario: rulesFight(start, 300), list: rules, seeds, firstSeed: 80001, reactionSeconds: 0.3, player, contribution: true }));
    const reports = runs.flat().map(({ contribution: x }) => (x ? [...x.credits, ...x.spCredits, ...x.energyCredits] : []));
    const credited = (id: string, isOn: (hitter: string) => boolean = () => true) => mean(reports.map((x) => x.reduce((sum, { operator, hitter, damage }) => sum + (operator === id && isOn(hitter) ? damage : 0), 0) / 300));
    return { dps: objectiveOf(runs), credited };
  };
  const base = played(data, list);
  const all = mean(base.dps);
  const points = (x: number) => ((100 * x) / all).toFixed(1);
  console.log(`${scenarioFile}, ${values.player}: ${Math.round(all)} DPS, ${seeds} seeds a start; credited: ${team.map((id) => `${nameOf(id)} ${points(base.credited(id))}`).join(", ")}`);
  console.log(`operator | without | the team's damage | of it their own credit | the others' on their hits | the others' on the others' | whose`);
  const print = (id: string, name: string, its: GameData, rules: ResolvedRuleList, search = false) => {
    const now = played(its, rules);
    const lost = (one: string, isOn?: (hitter: string) => boolean) => base.credited(one, isOn) - now.credited(one, isOn);
    const others = team.filter((one) => one !== id);
    const [own, enabled] = [(hitter: string) => hitter === id, (hitter: string) => hitter !== id];
    const ofOthers = (isOn: (hitter: string) => boolean) => points(-others.reduce((sum, one) => sum + lost(one, isOn), 0));
    const { gain, se } = pairedGain(base.dps, now.dps);
    console.log([nameOf(id), name, `${(100 * gain).toFixed(1)} ± ${(100 * se).toFixed(1)}`, points(-lost(id)), ofOthers(own), ofOthers(enabled), others.map((one) => `${nameOf(one)} ${points(-lost(one, enabled))}`).join(", ")].join(" | "));
    if (search && gain < -0.03) print(id, `${name}, searched again`, its, keptList(searchFrom(its, starts, rules, { ...(player && { player }), price: 0 })));
  };
  const wanted = (id: string, name: string) => `${nameOf(id)} ${name}`.includes(values.only);
  for (const id of team) {
    for (const { name, off } of EFFECTS) {
      if (!wanted(id, name)) continue;
      const kits = structuredClone(data.kits) as unknown as { readonly operators: Record<string, Kit> };
      if (off(kits.operators, id, team)) print(id, name, { ...data, kits: kits as unknown as GameData["kits"] }, list, values.search);
    }
    for (const button of ["battle", "combo", "ultimate", "presses"]) {
      if (!wanted(id, button)) continue;
      const stays = ({ operator, cast }: PolicyStep) => operator !== id || (cast !== button && button !== "presses");
      const rules = list.rules.flatMap((rule) => {
        const steps = stepsOf(rule).filter(stays);
        return steps.length > 0 ? [{ ...rule, do: steps }] : [];
      });
      if (JSON.stringify(rules.map(stepsOf)) !== JSON.stringify(list.rules.map(stepsOf))) print(id, button, data, { ...list, opener: list.opener.filter(stays), rules });
    }
  }
  console.log("EFSIM-DONE effects-off pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
