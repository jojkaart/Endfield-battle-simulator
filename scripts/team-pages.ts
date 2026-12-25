// The team pages' numbers (docs/teams/<page>.md): plays the cases of <page>.forms and writes what they come to into the
// page, or says which pages a changed list, build, kit, player or core has left behind (round 130, the
// round-126-lists-and-pages report points 1 and 8). The words are the page's own, and so is every number without a marker.
//
// Usage: node scripts/team-pages.ts [<page>…]    play the named pages, or without a name those that are behind; background mode, some
//                                                minutes a page in one thread; a page is written once all its cases are played
//        node scripts/team-pages.ts --check [<page>…]   play nothing; a line a page: what has changed since it was filled (exit 1)
//
// A marker is a comment right behind its number, no space between and none at its start: 74,527<!--casual logs-->. GitHub
// shows none of it. A new number starts as any of the same shape. With <case> a name in the page's .forms file:
//   <case> <player> [full|zero]           DPS over 300 s, the mean of both starts or one alone           1,000
//   <case>/<other> <player> [full|zero]   what the case gains on the other, on the first one's seeds     0.0%, or 0.0% ± 0.0
//   <case> complexity, <case> rules       of the list                                                    10
//   <case> <player> <Operator> own        the operator's share of the damage, by who hit                 0.0%
//   <case> <player> <Operator> credited   the same by who is responsible (rules --contribution)          0.0%
//   <case> <player> SP                    the team's SP a second                                         0.0
//   <example> 60s                         examples/<example>.scenario.json's timeline (tests/snapshots)  1,000
// <player>: casual, logs or tight, or a reaction in seconds (0.45) for the player who takes it for everything. The .forms
// file says the seeds, the shares' and the SP's under the name `shares`. The page's first line, a comment too, says the
// commit and the seeds, and what the numbers are made of, for --check.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { learnability, pairedGain, PLAYER_PROFILES, POLICY_REACTION_SECONDS, resolveRuleList, rulesFight, startsObjective, type GameData, type PlayerProfile, type RuleList, type TimelineScenario } from "@efsim/engine";
import { compileFight, compileRules } from "@efsim/lean";
import { formRow, readForms, type Form, type Seeds } from "../packages/cli/src/forms.ts";
import { readPlayer } from "../packages/cli/src/player.ts";
import { codeProvenance } from "../packages/cli/src/provenance.ts";
import { CorePlayer, withReportCrits, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { contributionRecord } from "../packages/cli/src/rules.ts";
import { ROOT } from "./accuracy.ts";
import { doneJob } from "./done-line.ts";
import { printHelp } from "./usage.ts";

const PAGES = "docs/teams";
const STARTS = ["full", "zero"];

const COUNT = /^\d[\d,]*$/;
const GAIN = /^[+−]?\d+\.\d%( ± \d+\.\d)?$/;
/** What each kind of number looks like on a page. */
const SHAPES = { dps: COUNT, gain: GAIN, complexity: COUNT, rules: COUNT, own: /^\d+\.\d%$/, credited: /^\d+\.\d%$/, SP: /^\d+\.\d$/, "60s": COUNT } as const;

/** What a marker asks for. */
export interface Marker {
  readonly kind: keyof typeof SHAPES;
  /** The case, or a 60 s total's example. */
  readonly of: string;
  /** The case it is compared with. */
  readonly other?: string;
  readonly player?: string;
  /** One start alone: its place in STARTS. */
  readonly start?: number;
  readonly operator?: string;
}

/** Undefined: no player is called that. */
function playerOf(name: string): { readonly player: PlayerProfile | undefined; readonly reactionSeconds: number } | undefined {
  if (/^\d\.\d+$/.test(name)) return { player: undefined, reactionSeconds: Number(name) };
  return name === "tight" || name in PLAYER_PROFILES ? { player: readPlayer(name), reactionSeconds: POLICY_REACTION_SECONDS } : undefined;
}

export function parseMarker(text: string): Marker {
  const [of = "", ...rest] = text.split(/\s+/);
  const last = rest.at(-1);
  if (rest.length === 1 && (last === "60s" || last === "complexity" || last === "rules")) return { kind: last, of };
  const [player = "", ...what] = rest;
  if (playerOf(player)) {
    if (what.length === 1 && last === "SP") return { kind: "SP", of, player };
    if (what.length > 1 && (last === "own" || last === "credited")) return { kind: last, of, player, operator: what.slice(0, -1).join(" ") };
    const start = STARTS.indexOf(last as string);
    if (what.length === 0 || (what.length === 1 && start >= 0)) {
      const [one = "", other] = of.split("/");
      return { kind: other === undefined ? "dps" : "gain", of: one, player, ...(other !== undefined && { other }), ...(what.length > 0 && { start }) };
    }
  }
  throw new Error(`no marker is written <!--${text}--> (--help lists them)`);
}

/** Each marked number of a page through `value` (undefined: it stays), its first line aside. */
export function mapNumbers(page: string, value: (marker: Marker, number: string) => string | undefined): string {
  const [, head = "", body = page] = /^(<!-- .*\n)([\s\S]*)$/.exec(page) ?? [];
  return head + body.replace(/([+−]?\d[\d,]*(?:\.\d+)?%?(?: ± \d+(?:\.\d+)?)?)?<!--([\s\S]*?)-->/g, (all, number: string | undefined, text: string) => {
    const marker = parseMarker(text);
    if (number === undefined || !SHAPES[marker.kind].test(number)) throw new Error(`${all}: right before the comment stands no number as --help shows it`);
    const now = value(marker, number);
    return now === undefined ? all : `${now}<!--${text}-->`;
  });
}

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const whole = (x: number) => Math.round(x).toLocaleString("en-US");
const percent = (share: number) => `${(100 * share).toFixed(1)}%`;

function signed(share: number): string {
  const size = percent(Math.abs(share));
  return size === "0.0%" ? size : `${share < 0 ? "−" : "+"}${size}`;
}

/** What a page's numbers are made of, a hash each. `kits`: what the lists and teams compile to, so it moves with the first three as well. */
const PARTS = { lists: "other lists", builds: "other builds", player: "another player", kits: "other kits", core: "another core" } as const;
type Made = Record<keyof typeof PARTS, string>;

const hashOf = (texts: Iterable<string>): string => {
  const hash = createHash("sha256");
  for (const text of texts) hash.update(text).update("\n");
  return hash.digest("hex").slice(0, 10);
};

/** What turns compiled models into numbers: the core's Rust, and whose the damage is. */
function coreFiles(): string[] {
  const rust = "packages/lean/core/src";
  return [...readdirSync(join(ROOT, rust), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".rs")).sort().map((file) => `${rust}/${file}`), "packages/lean/src/contribution.ts"];
}

/** Comments that have lines of their own. */
const withoutComments = (code: string) => code.replace(/^\s*(?:\/\/.*|\/\*[\s\S]*?\*\/)\s*$/gm, "").replace(/\n+/g, "\n");

/** What has changed between two states, in words. */
export function changes(was: Partial<Made>, now: Made): string[] {
  const changed = (Object.keys(PARTS) as (keyof Made)[]).filter((part) => was[part] !== now[part]);
  const explained = changed.some((part) => part === "lists" || part === "builds" || part === "player");
  return changed.filter((part) => part !== "kits" || !explained).map((part) => PARTS[part]);
}

/** A case of the page's file as it is played. */
interface Case {
  readonly form: Form;
  readonly list: RuleList;
  /** From full energy, and from zero where the scenario has that. */
  readonly fights: readonly TimelineScenario[];
}

export class TeamPage {
  readonly name: string;
  readonly text: string;
  private readonly data: GameData;
  private readonly core: CorePlayer;
  private readonly cases = new Map<string, Case>();
  private readonly markers: Marker[] = [];
  /** What was played, by case, player and seeds: each start's runs. */
  private readonly kept = new Map<string, unknown>();

  /** Throws where the page's markers and its cases don't fit each other. */
  constructor(data: GameData, core: CorePlayer, name: string, folder = PAGES) {
    this.data = data;
    this.core = core;
    this.name = name;
    this.text = readFileSync(resolve(ROOT, folder, `${name}.md`), "utf8");
    mapNumbers(this.text, (marker) => void this.markers.push(marker));
    const forms = readForms(resolve(ROOT, folder, `${name}.forms`));
    const byName = new Map(forms.map((form) => [form.name, form]));
    const unused = new Set(byName.keys());
    for (const { kind, of, other } of this.markers) {
      if (kind === "60s") continue;
      for (const asked of [of, ...(other === undefined ? [] : [other])]) {
        const form = byName.get(asked);
        if (!form) throw new Error(`${name}.md asks for the case ${asked}, which ${name}.forms lacks`);
        if (!this.cases.has(asked)) this.cases.set(asked, this.caseOf(form));
        for (let used: Form | undefined = form; used; used = byName.get(used.copyOf ?? "")) unused.delete(used.name);
      }
    }
    if (unused.size > 0) throw new Error(`${name}.md asks for nothing of these cases of ${name}.forms: ${[...unused].join(", ")}`);
  }

  private caseOf(form: Form): Case {
    const { scenario, alsoScenario, list } = formRow(this.data, form, readScenario);
    const team = scenario.team.map(({ operator }) => operator);
    return { form, list: resolveRuleList(this.data, team, list), fights: [scenario, ...(alsoScenario ? [alsoScenario] : [])].map((start) => rulesFight(start)) };
  }

  private case(name: string): Case {
    return this.cases.get(name) as Case;
  }

  private seeds({ form }: Case, player: string): Seeds {
    const seeds = form.seeds[player] ?? form.seeds[""];
    if (!seeds) throw new Error(`${this.name}.forms: ${form.name} has no seeds for ${player} (@seeds <n> from <first>)`);
    return seeds;
  }

  /** Each case with each player it is played by. */
  private played(): { readonly name: string; readonly player: string }[] {
    const pairs = this.markers.flatMap(({ of, other, player }) => (player === undefined ? [] : [of, ...(other === undefined ? [] : [other])].map((name) => `${name} ${player}`)));
    return [...new Set(pairs)].sort().map((pair) => pair.split(" ") as [string, string]).map(([name, player]) => ({ name, player }));
  }

  private made?: Made;

  madeOf(): Made {
    this.made ??= this.hashes();
    return this.made;
  }

  private hashes(): Made {
    const cases = [...this.cases].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, one]) => one);
    const played = this.played();
    /** By the scenario without its start, as CorePlayer compiles it. */
    const compiled = new Map<string, ReturnType<typeof compileFight>>();
    const compiledOf = ({ startEnergy: _start, ...fight }: TimelineScenario) => {
      const key = JSON.stringify(fight);
      const model = compiled.get(key) ?? compileFight(this.data, withReportCrits(this.data, fight));
      compiled.set(key, model);
      return model;
    };
    return {
      lists: hashOf([JSON.stringify(this.markers.filter(({ kind }) => kind !== "60s").map((marker) => JSON.stringify(marker)).sort()), ...cases.map(({ form, list }) => JSON.stringify([form.name, form.seeds, list]))]),
      builds: hashOf(cases.map(({ fights }) => JSON.stringify(fights))),
      player: hashOf([...new Set(played.map(({ player }) => player))].map((player) => JSON.stringify(playerOf(player)))),
      kits: hashOf([
        ...cases.flatMap(({ fights }) => fights.map((fight) => JSON.stringify(compiledOf(fight).model))),
        ...played.map(({ name, player }) => {
          const { list, fights } = this.case(name);
          const { player: profile, reactionSeconds } = playerOf(player) as NonNullable<ReturnType<typeof playerOf>>;
          return JSON.stringify(compileRules(compiledOf(fights[0] as TimelineScenario).names, list, profile ?? null, reactionSeconds));
        }),
      ]),
      core: hashOf(coreFiles().map((file) => withoutComments(readFileSync(join(ROOT, file), "utf8")))),
    };
  }

  /** What has changed since the page was filled, in words; none: it is of today. */
  behind(): string[] {
    const head = /^<!-- .*/.exec(this.text)?.[0];
    if (head === undefined) return ["no fill yet"];
    const was = Object.fromEntries([...head.matchAll(/(\w+)=([0-9a-f]+)/g)].map(([, part, hash]) => [part, hash]));
    let timelines = 0;
    mapNumbers(this.text, (marker, number) => void (marker.kind === "60s" && total60(marker.of) !== number && timelines++));
    return [...changes(was, this.madeOf()), ...(timelines > 0 ? ["other 60 s timelines"] : [])];
  }

  /** Whether the lists' numbers are of today, whatever the 60 s timelines are. */
  private isPlayed(): boolean {
    return this.behind().every((what) => what === "other 60 s timelines");
  }

  private runs(name: string, player: string, seeds: Seeds, contribution = false): ListRun[][] {
    const { list, fights } = this.case(name);
    const as = playerOf(player) as NonNullable<ReturnType<typeof playerOf>>;
    return fights.map((scenario) => this.core.runs({ scenario, list, seeds: seeds.count, firstSeed: seeds.first, contribution, ...as }));
  }

  private keep<T>(key: string, made: () => T): T {
    if (!this.kept.has(key)) {
      const from = performance.now();
      this.kept.set(key, made());
      process.stderr.write(`team-pages: ${this.name}: ${key} (${((performance.now() - from) / 1000).toFixed(1)} s)\n`);
    }
    return this.kept.get(key) as T;
  }

  /** Per seed, the DPS of one start or of both together. */
  private dps(name: string, player: string, seeds: Seeds, start: number | undefined): readonly number[] {
    const perStart = this.keep(`${name} ${player}, ${seeds.count} seeds from ${seeds.first}`, () => this.runs(name, player, seeds).map((runs) => runs.map((run) => run.dps)));
    if (start === undefined) return startsObjective(perStart);
    const alone = perStart[start];
    if (!alone) throw new Error(`${this.name}.forms: ${name}'s scenario has no ${STARTS[start]} start`);
    return alone;
  }

  /** Who did the damage and who is responsible for it, over both starts. */
  private shares(name: string, player: string): ReturnType<typeof contributionRecord> {
    return this.keep(`${name} ${player}, shares`, () => {
      const runs = this.runs(name, player, this.seeds(this.case(name), "shares"), true).flat();
      return contributionRecord(this.data, runs.map((run) => run.contribution as NonNullable<ListRun["contribution"]>), runs.map((run) => run.perOperator));
    });
  }

  private value({ kind, of, other, player = "", start, operator }: Marker, number: string): string {
    if (kind === "60s") return total60(of);
    const one = this.case(of);
    if (kind === "complexity") return String(learnability(one.list).complexity);
    if (kind === "rules") return String(one.list.rules.length);
    if (kind === "SP") return this.shares(of, player).sp.income.toFixed(1);
    if (kind === "own" || kind === "credited") {
      const row = this.shares(of, player).operators.find(({ name }) => name === operator);
      if (!row) throw new Error(`${this.name}.md: ${of} has no ${operator}`);
      return percent(kind === "own" ? row.own.share : row.contribution.share);
    }
    const seeds = this.seeds(one, player);
    const dps = this.dps(of, player, seeds, start);
    if (other === undefined) return whole(mean(dps));
    const { gain, se } = pairedGain(this.dps(other, player, seeds, start), dps);
    return `${signed(gain)}${number.includes("±") ? ` ± ${(100 * se).toFixed(1)}` : ""}`;
  }

  /** The page with today's numbers. `replay`: also those that are of today already. */
  filled(code: string, replay: boolean): string {
    if (!replay && this.isPlayed()) return mapNumbers(this.text, (marker) => (marker.kind === "60s" ? total60(marker.of) : undefined));
    this.core.refuse(this.played().map(({ name }) => ({ scenario: this.case(name).fights[0] as TimelineScenario, list: this.case(name).list, named: name })), undefined);
    const text = mapNumbers(this.text, (marker, number) => this.value(marker, number)).replace(/^<!-- .*\n/, "");
    const seeds = new Set(this.markers.flatMap(({ kind, of, player }) => (player === undefined ? [] : [this.seeds(this.case(of), kind === "SP" || kind === "own" || kind === "credited" ? "shares" : player)])).map(({ count, first }) => `${count} from ${first}`));
    const made = Object.entries(this.madeOf()).map(([part, hash]) => `${part}=${hash}`);
    return `<!-- scripts/team-pages.ts wrote each number with a comment behind it, from ${this.name}.forms; ${code}; seeds ${[...seeds].join(", ")}; made of ${made.join(" ")} -->\n${text}`;
  }
}

let examples: Readonly<Record<string, { readonly total: number }>> | undefined;

/** An example's damage in its own timeline, the snapshots' (npm run snapshots:update). */
function total60(example: string): string {
  examples ??= JSON.parse(readFileSync(join(ROOT, "tests/snapshots/examples.json"), "utf8")) as NonNullable<typeof examples>;
  const played = examples[`${example}.scenario.json`];
  if (!played) throw new Error(`tests/snapshots/examples.json has no ${example}`);
  return whole(played.total);
}

export function pageNames(asked: readonly string[]): string[] {
  const all = readdirSync(join(ROOT, PAGES)).filter((file) => file.endsWith(".forms")).map((file) => file.slice(0, -".forms".length));
  const unknown = asked.filter((name) => !all.includes(name));
  if (unknown.length > 0) throw new Error(`no page ${unknown.join(", ")} (${all.join(", ")})`);
  return asked.length > 0 ? [...asked] : all;
}

function check(asked: readonly string[]): boolean {
  const data = loadGameData();
  const core = new CorePlayer(data);
  const behind = pageNames(asked).map((name) => {
    try {
      const changed = new TeamPage(data, core, name).behind();
      console.log(changed.length === 0 ? `team-pages: ${name}: its numbers are today's` : `team-pages: ${name}: BEHIND: ${changed.join(", ")} (node scripts/team-pages.ts ${name})`);
      return changed.length > 0;
    } catch (error) {
      console.log(`team-pages: ${name}: BROKEN: ${(error as Error).message}`);
      return true;
    }
  });
  return !behind.includes(true);
}

function fill(asked: readonly string[]): void {
  const data = loadGameData();
  const core = new CorePlayer(data);
  // A page filled just before, or a doc being written, is no change of the code.
  const code = codeProvenance(ROOT, ["packages", "examples", "scripts/team-pages.ts"]);
  for (const name of pageNames(asked)) {
    const page = new TeamPage(data, core, name);
    const text = page.filled(code, asked.length > 0);
    if (text !== page.text) writeFileSync(join(ROOT, PAGES, `${name}.md`), text);
    console.log(`team-pages: ${name}: ${text === page.text ? "nothing to change" : "written"}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { check: { type: "boolean", default: false } } });
  process.chdir(ROOT);
  if (values.check) process.exitCode = check(positionals) ? 0 : 1;
  else process.exitCode = await doneJob("team-pages", undefined, () => Promise.resolve(fill(positionals)).then(() => 0));
}
