// The team pages' numbers (docs/teams/<page>.md): plays the cases of <page>.forms and writes what they come to into the
// page, or says which pages a changed list, build, kit, player or core has left behind (round 130, the
// round-126-lists-and-pages report points 1 and 8). The words are the page's own, and so is every number without a marker.
//
// Usage: node scripts/team-pages.ts [<page>…]    play the named pages, or without a name those that are behind; background mode, some
//                                                minutes a page in one thread, less where an earlier fill of the same code has
//                                                played a case (EFSIM_NO_ANSWER_CACHE=1 plays them all); a page is written once it
//                                                has all its cases, and
//                                                what to read again is printed: each number that the words around it may no longer
//                                                fit, each list that is another than the page described, rows of a table that have
//                                                changed places, lists that lost over 1% and may be worth another search,
//                                                gaps between two teams that another search could close
//        node scripts/team-pages.ts --check [<page>…]   play nothing; a line a page: what has changed since it was filled
//                                                (exit 1), and those gaps as they stand
//
// A marker is a comment right behind its number, no space between and none at its start: 74,527<!--casual logs-->. GitHub
// shows none of it. A new number starts as any of the same shape. With <case> a name in the page's .forms file:
//   <case> <player> [full|zero]           DPS over 300 s, the mean of both starts or one alone           1,000
//   <case>/<other> <player> [full|zero]   what the case gains on the other, on the first one's seeds     0.0%, or 0.0% ± 0.0
//   <case> complexity, <case> rules       of the list                                                    10
//   <case> <player> <Operator> own        the operator's share of the damage, by who hit                 0.0%
//   <case> <player> <Operator> credited   the same by who is responsible (rules --contribution)          0.0%
//   <case> <player> SP                    the team's SP a second                                         0.0
//   <example> 60s                         examples/<example>.scenario.json's timeline                    1,000
// <player>: casual, logs or tight, or a reaction in seconds (0.45) for the player who takes it for everything. The .forms
// file says the seeds, the shares' and the SP's under the name `shares`. The page's first line, a comment too, says the
// commit and the seeds, and what the numbers are made of, for --check.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { learnability, pairedGain, PLAYER_PROFILES, POLICY_REACTION_SECONDS, rulesFight, simulate, startsObjective, type GameData, type PlayerProfile, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { compileFight, compileRules } from "@efsim/lean";
import { answerCache, answerCacheDir, treeCodeKey, type AnswerCache } from "../packages/logs/src/answercache.ts";
import { formRow, isReaction, readForms, type Form, type Seeds } from "../packages/cli/src/forms.ts";
import { ruleListDiff } from "../packages/cli/src/guided.ts";
import { readPlayer } from "../packages/cli/src/player.ts";
import { codeProvenance } from "../packages/cli/src/provenance.ts";
import { CorePlayer, withReportCrits, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { contributionRecord, readRuleList } from "../packages/cli/src/rules.ts";
import { scenarioFile } from "../packages/cli/src/simulate.ts";
import { marginFor } from "../packages/cli/src/slot.ts";
import { ROOT } from "./accuracy.ts";
import { snapshotCommit } from "./at-commit.ts";
import { doneJob } from "./done-line.ts";
import { fileReuse } from "./premerge.ts";
import { BOTH_SUITES, movesFights } from "./smoke.ts";
import { mainMergeBase } from "./test-inputs.ts";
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
  if (isReaction(name)) return { player: undefined, reactionSeconds: Number(name) };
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

/** What makes the digits behind it only a part of a number: another minus than the pages', a space for the thousands' comma. */
const CUT_SHORT = /[-–]$|\d[ \u00a0\u2009\u202f]$/;

/** Each marked number of a page through `value` (undefined: it stays), its first line aside; `line`: the number's place there. */
export function mapNumbers(page: string, value: (marker: Marker, number: string, line: number) => string | undefined): string {
  const [, head = "", body = page] = /^(<!-- .*\n)([\s\S]*)$/.exec(page) ?? [];
  return head + body.replace(/([+−]?\d[\d,]*(?:\.\d+)?%?(?: ± \d+(?:\.\d+)?)?)?<!--([\s\S]*?)-->/g, (all, number: string | undefined, text: string, at: number) => {
    const marker = parseMarker(text);
    const before = body.slice(0, at);
    const line = (head + before).split("\n").length;
    if (number === undefined || !SHAPES[marker.kind].test(number) || CUT_SHORT.test(before)) throw new Error(`line ${line}, ${/.{0,4}$/.exec(before)?.[0]}${all}: right before the comment stands no number as --help shows it`);
    const now = value(marker, number, line);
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

/** Comments that have lines of their own. */
const withoutComments = (code: string) => code.replace(/^\s*(?:\/\/.*|\/\*[\s\S]*?\*\/)\s*$/gm, "").replace(/\n+/g, "\n");

/**
 * What turns compiled models into numbers: the core's Rust, and whose the damage is. tries.rs isn't among them: it plays
 * other decisions than the list's, for the searches, and no page's fight goes through it. To be asked before the first
 * fight, while the files are what the core is built from.
 */
export function coreHash(): string {
  const rust = "packages/lean/core/src";
  const files = readdirSync(join(ROOT, rust), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".rs") && file !== "tries.rs").sort().map((file) => `${rust}/${file}`);
  return hashOf([...files, "packages/lean/src/contribution.ts"].map((file) => withoutComments(readFileSync(join(ROOT, file), "utf8"))));
}

/** A list as JSON without what only its readers see. */
const listText = (list: RuleList) => JSON.stringify(list, (key, value: unknown) => (key === "note" || key === "description" ? undefined : value));

/** The kinds of number that no fight is played for, and what it means when a page has another. */
const UNPLAYED: Partial<Record<Marker["kind"], string>> = { "60s": "other 60 s timelines", complexity: "another complexity", rules: "another count of rules" };

/** A page's number, and its standard error where it has one. */
const numberOf = (text: string) => text.replaceAll(",", "").replace("−", "-").split(" ± ").map(parseFloat) as [number, number?];

/** Whether the words around a number may no longer fit it, and why. `se`: a gain's standard error, where the page has none. */
export function moved(kind: Marker["kind"], was: string, now: string, se: number): string | undefined {
  const [[from, fromSe], [to]] = [numberOf(was), numberOf(now)];
  if (kind === "gain") {
    const by = 100 * se;
    if (from * to < 0) return "another sign";
    const [clear, stillClear] = [Math.abs(from) > 2 * (fromSe ?? by), Math.abs(to) > 2 * by];
    if (clear !== stillClear) return stillClear ? "now beyond two standard errors" : "now within two standard errors";
  }
  if (UNPLAYED[kind] !== undefined && kind !== "60s") return from === to ? undefined : "another one";
  if (now.includes("%")) return Math.abs(to - from) > 1 ? "by more than a point" : undefined;
  return Math.abs(to - from) > 0.01 * from ? "by more than 1%" : undefined;
}

/** A marked number of a page before and after a fill, and its line. */
interface Filled {
  readonly marker: Marker;
  readonly was: string;
  readonly now: string;
  readonly line: number;
}

/** Rows of a table, one below the other, whose last numbers stood in one order and now stand in the other. */
export function turnedRows(page: string, numbers: readonly Filled[]): string[] {
  const text = page.split("\n");
  const last = new Map(numbers.filter(({ line }) => text[line - 1]?.startsWith("|")).map((one) => [one.line, one]));
  return [...last.values()].flatMap((one) => {
    const next = last.get(one.line + 1);
    if (next?.marker.kind !== one.marker.kind) return [];
    const by = (of: "was" | "now") => numberOf(one[of])[0] - numberOf(next[of])[0];
    return by("was") * by("now") < 0 ? [`${one.line} and ${next.line}: ${one.was} and ${next.was} → ${one.now} and ${next.now}`] : [];
  });
}

/**
 * The gaps on a page between two different teams that are within what the luck of their searches makes (slot.ts marginFor),
 * so that no words should rank the two: each gap it names, and in a table from each number to the next lower one of the
 * same player. `teamOf`: a case's operators. Two lists of one team are left out: they are compared on the same seeds.
 */
export function tooClose(page: string, numbers: readonly Omit<Filled, "was">[], teamOf: (name: string) => string): string[] {
  const text = page.split("\n");
  const found = new Map<string, string>();
  const see = (line: number, player: string, one: string, other: string, gap: number) => {
    const key = [player, ...[one, other].sort()].join(" ");
    if (teamOf(one) === teamOf(other) || !(Math.abs(gap) <= marginFor(playerOf(player)?.player)) || found.has(key)) return;
    found.set(key, `${line}: ${one} and ${other}, ${player}: ${percent(Math.abs(gap))}`);
  };
  const tables = new Map<string, { readonly name: string; readonly player: string; readonly dps: number; readonly line: number }[]>();
  for (const { marker: { kind, of: name, other, player = "", start }, now, line } of numbers) {
    if (start !== undefined) continue;
    if (kind === "gain" && other !== undefined) see(line, player, name, other, numberOf(now)[0] / 100);
    let first = line;
    while (text[first - 1]?.startsWith("|")) first--;
    if (kind === "dps" && first < line) tables.set(`${first} ${player}`, [...(tables.get(`${first} ${player}`) ?? []), { name, player, dps: numberOf(now)[0], line }]);
  }
  for (const rows of tables.values()) {
    rows.sort((a, b) => b.dps - a.dps);
    for (const [i, { name, player, dps, line }] of rows.slice(1).entries()) see(line, player, (rows[i] as (typeof rows)[number]).name, name, (rows[i] as (typeof rows)[number]).dps / dps - 1);
  }
  return [...found.values()];
}

/**
 * The commit with the lists a page was last filled from: the one that brought its head, for a page is often filled before
 * its lists are committed; the head's own where that fill isn't committed itself. Undefined: never filled.
 */
export function filledAt(path: string, page: string): string | undefined {
  const [, code, made] = /^<!-- .*; code at (\w+)[^;]*;.* made of (.*) -->/.exec(page) ?? [];
  if (made === undefined) return undefined;
  const brought = spawnSync("git", ["log", "-1", "--format=%h", `-S${made}`, "--", basename(path)], { cwd: dirname(path), encoding: "utf8" });
  return brought.stdout.trim() || code;
}

/** What of a filled page is to be read again: lines under what they are. */
export type Again = readonly { readonly what: string; readonly lines: readonly string[] }[];

/** What has changed between two states, in words. */
export function changes(was: Partial<Made>, now: Made): string[] {
  const changed = (Object.keys(PARTS) as (keyof Made)[]).filter((part) => was[part] !== now[part]);
  const explained = changed.some((part) => part === "lists" || part === "builds" || part === "player");
  return changed.filter((part) => part !== "kits" || !explained).map((part) => PARTS[part]);
}

/** A case of the page's file as it is played. */
interface Case {
  readonly form: Form;
  readonly list: ResolvedRuleList;
  /** From full energy, and from zero. */
  readonly fights: readonly [TimelineScenario, TimelineScenario];
}

export class TeamPage {
  readonly name: string;
  readonly text: string;
  private readonly data: GameData;
  private readonly core: CorePlayer;
  /** Of the core it is played on (coreHash). */
  private readonly coreMade: string;
  private readonly path: string;
  private readonly forms: readonly Form[];
  private readonly cases = new Map<string, Case>();
  private readonly markers: Marker[] = [];
  /** What was played, by case, player and seeds: each start's runs. */
  private readonly kept = new Map<string, unknown>();
  /** What earlier fills have played with this very code and data (answercache.ts: any other makes it empty). */
  private readonly earlier: AnswerCache | undefined;
  private asEarlier = 0;

  /** Throws where the page's markers and its cases don't fit each other. */
  constructor(data: GameData, core: CorePlayer, coreMade: string, name: string, folder = PAGES, earlier?: AnswerCache) {
    this.earlier = earlier;
    this.data = data;
    this.core = core;
    this.coreMade = coreMade;
    this.name = name;
    this.path = resolve(ROOT, folder, `${name}.md`);
    this.text = readFileSync(this.path, "utf8");
    mapNumbers(this.text, (marker) => void this.markers.push(marker));
    this.forms = readForms(resolve(ROOT, folder, `${name}.forms`));
    const byName = new Map(this.forms.map((form) => [form.name, form]));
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
    // A mean over one start beside means over two would be compared with them.
    if (!alsoScenario) throw new Error(`${form.at}: its scenario has no start from zero energy (${form.scenario}-zero.scenario.json)`);
    return { form, list, fights: [rulesFight(scenario), rulesFight(alsoScenario)] };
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
      lists: hashOf([JSON.stringify(this.markers.filter(({ kind }) => UNPLAYED[kind] === undefined).map((marker) => JSON.stringify(marker)).sort()), ...cases.map(({ form, list }) => `${JSON.stringify([form.name, form.seeds])} ${listText(list)}`)]),
      builds: hashOf(cases.map(({ fights }) => JSON.stringify(fights))),
      player: hashOf([...new Set(played.map(({ player }) => player))].map((player) => JSON.stringify(playerOf(player)))),
      kits: hashOf([
        // The names are what the shares are told by.
        ...cases.flatMap(({ fights }) => fights.map(compiledOf).map(({ model, names }) => JSON.stringify([model, names]))),
        ...played.map(({ name, player }) => {
          const { list, fights } = this.case(name);
          const { player: profile, reactionSeconds } = playerOf(player) as NonNullable<ReturnType<typeof playerOf>>;
          return JSON.stringify(compileRules(compiledOf(fights[0]).names, list, profile ?? null, reactionSeconds));
        }),
      ]),
      core: this.coreMade,
    };
  }

  /** What has changed since the page was filled, in words; none: it is of today. */
  behind(): string[] {
    const head = /^<!-- .*/.exec(this.text)?.[0];
    if (head === undefined) return ["no fill yet"];
    const was = Object.fromEntries([...head.matchAll(/(\w+)=([0-9a-f]+)/g)].map(([, part, hash]) => [part, hash]));
    const others = new Set<string>();
    mapNumbers(this.text, (marker, number) => void ((this.unplayed(marker) ?? number) !== number && others.add(UNPLAYED[marker.kind] as string)));
    return [...changes(was, this.madeOf()), ...others];
  }

  /** Whether all that is played is of today. */
  private isPlayed(): boolean {
    return this.behind().every((what) => Object.values(UNPLAYED).includes(what));
  }

  /** A number no fight is played for; undefined: one of the others. */
  private unplayed({ kind, of }: Marker): string | undefined {
    if (kind === "60s") return total60(this.data, of);
    if (kind === "complexity") return String(learnability(this.case(of).list).complexity);
    return kind === "rules" ? String(this.case(of).list.rules.length) : undefined;
  }

  /** What `told` makes of a case's runs, played once: by what `key` calls it here, and by all it is made of between fills. */
  private keep<T>(key: string, name: string, player: string, seeds: Seeds, contribution: boolean, told: (perStart: ListRun[][]) => T): T {
    if (!this.kept.has(key)) {
      const { list, fights } = this.case(name);
      const as = playerOf(player) as NonNullable<ReturnType<typeof playerOf>>;
      // With the cache's own key, of all code under packages/ and the game data, this is everything the runs depend on.
      const asked = createHash("sha256").update(JSON.stringify([readFileSync(fileURLToPath(import.meta.url), "utf8"), listText(list), fights, as, seeds, contribution])).digest("hex");
      const job = { key: asked, what: "team-page" };
      let answer = this.earlier?.get(job) as T | undefined;
      if (answer === undefined) {
        const from = performance.now();
        answer = told(fights.map((scenario) => this.core.runs({ scenario, list, seeds: seeds.count, firstSeed: seeds.first, contribution, ...as })));
        this.earlier?.put(job, answer);
        process.stderr.write(`team-pages: ${this.name}: ${key} (${((performance.now() - from) / 1000).toFixed(1)} s)\n`);
      } else this.asEarlier++;
      this.kept.set(key, answer);
    }
    return this.kept.get(key) as T;
  }

  /** What wasn't played again, if anything. */
  earlierWords(): string {
    return this.asEarlier > 0 ? ` (${this.asEarlier} of ${this.kept.size} cases as an earlier fill played them, with the same code, data, list, team, player and seeds)` : "";
  }

  /** Per seed, the DPS of one start or of both together. */
  private dps(name: string, player: string, seeds: Seeds, start: number | undefined): readonly number[] {
    const perStart = this.keep(`${name} ${player}, ${seeds.count} seeds from ${seeds.first}`, name, player, seeds, false, (each) => each.map((runs) => runs.map((run) => run.dps)));
    return start === undefined ? startsObjective(perStart) : (perStart[start] as number[]);
  }

  private gain({ of, other = "", player = "", start }: Marker): ReturnType<typeof pairedGain> {
    const seeds = this.seeds(this.case(of), player);
    return pairedGain(this.dps(other, player, seeds, start), this.dps(of, player, seeds, start));
  }

  /** Who did the damage and who is responsible for it, over both starts. */
  private shares(name: string, player: string): ReturnType<typeof contributionRecord> {
    return this.keep(`${name} ${player}, shares`, name, player, this.seeds(this.case(name), "shares"), true, (each) => {
      const runs = each.flat();
      return contributionRecord(this.data, runs.map((run) => run.contribution as NonNullable<ListRun["contribution"]>), runs.map((run) => run.perOperator));
    });
  }

  private value(marker: Marker, number: string): string {
    const { kind, of, player = "", start, operator } = marker;
    const unplayed = this.unplayed(marker);
    if (unplayed !== undefined) return unplayed;
    if (kind === "SP") return this.shares(of, player).sp.income.toFixed(1);
    if (kind === "own" || kind === "credited") {
      const row = this.shares(of, player).operators.find(({ name }) => name === operator);
      if (!row) throw new Error(`${this.name}.md: ${of} has no ${operator}`);
      return percent(kind === "own" ? row.own.share : row.contribution.share);
    }
    if (kind === "dps") return whole(mean(this.dps(of, player, this.seeds(this.case(of), player), start)));
    const { gain, se } = this.gain(marker);
    return `${signed(gain)}${number.includes("±") ? ` ± ${(100 * se).toFixed(1)}` : ""}`;
  }

  /** The page with today's numbers. `replay`: also those that are of today already. */
  filled(code: string, replay: boolean): string {
    if (!replay && this.isPlayed()) return mapNumbers(this.text, (marker) => this.unplayed(marker));
    this.core.refuse(this.played().map(({ name }) => ({ scenario: this.case(name).fights[0], list: this.case(name).list, named: name })), undefined);
    const text = mapNumbers(this.text, (marker, number) => this.value(marker, number)).replace(/^<!-- .*\n/, "");
    const seeds = new Set(this.markers.flatMap(({ kind, of, player }) => (player === undefined ? [] : [this.seeds(this.case(of), kind === "SP" || kind === "own" || kind === "credited" ? "shares" : player)])).map(({ count, first }) => `${count} from ${first}`));
    const made = Object.entries(this.madeOf()).map(([part, hash]) => `${part}=${hash}`);
    return `<!-- scripts/team-pages.ts wrote each number with a comment behind it, from ${this.name}.forms; ${code}; seeds ${[...seeds].join(", ")}; made of ${made.join(" ")} -->\n${text}`;
  }

  /** The files whose list is another than at a commit: the changed rules, or why that can't be told. */
  private otherLists(since: string): Map<string, string[]> {
    const files = new Set(this.forms.flatMap(({ file }) => (file === undefined || file.includes(":") ? [] : [file])));
    const bare = (file: string) => JSON.parse(listText(readRuleList(scenarioFile(file)))) as RuleList;
    return new Map([...files].flatMap((file): [string, string[]][] => {
      try {
        const changed = ruleListDiff(this.data, bare(`${since}:${file}`), bare(file));
        return changed.length > 0 ? [[file, changed]] : [];
      } catch (error) {
        const { message } = error as Error;
        return [[file, [message.includes(` has no ${file}`) ? "new" : message]]];
      }
    }));
  }

  /** What no words should rank (tooClose), as the page stands or with other numbers. */
  tooClose(text = this.text): Again {
    const numbers: Omit<Filled, "was">[] = [];
    mapNumbers(text, (marker, now, line) => void numbers.push({ marker, now, line }));
    const lines = tooClose(text, numbers, (name) => this.case(name).fights[0].team.map(({ operator }) => operator).sort().join());
    return lines.length > 0 ? [{ what: "too close to say which of the two teams is ahead: another search of either could turn them round", lines: lines.map((line) => `${this.name}.md:${line}`) }] : [];
  }

  /** Writes the filled page, unless someone else has meanwhile; what of it to read again. */
  write(filled: string): Again {
    if (readFileSync(this.path, "utf8") !== this.text) throw new Error(`${this.name}.md was changed while its numbers were played: nothing is written, fill it again`);
    writeFileSync(this.path, filled);
    const before: string[] = [];
    mapNumbers(this.text, (_marker, number) => void before.push(number));
    const numbers: Filled[] = [];
    mapNumbers(filled, (marker, now, line) => void numbers.push({ marker, was: before.shift() as string, now, line }));
    const at = (line: number | string) => `${this.name}.md:${line}`;
    const since = filledAt(this.path, this.text);
    const others = since === undefined ? new Map<string, string[]>() : this.otherLists(since);
    const same = new Set(this.forms.filter(({ file }) => file !== undefined && !file.includes(":") && !others.has(file)).map(({ name }) => name));
    const loss = ({ was, now }: Filled) => 1 - numberOf(now)[0] / numberOf(was)[0];
    const lost = numbers.filter((one) => one.marker.kind === "dps" && same.has(one.marker.of) && loss(one) > 0.01);
    return [
      {
        what: "the words around these numbers may no longer fit",
        lines: numbers.flatMap(({ marker, was, now, line }) => {
          const why = was === now ? undefined : moved(marker.kind, was, now, marker.kind === "gain" ? this.gain(marker).se : 0);
          return why ? [`${at(line)}: ${was} → ${now} ${why} <!--${textOf(marker)}-->`] : [];
        }),
      },
      { what: `these lists are others than at the page's last fill (${since}), so its words may describe the old ones`, lines: [...others].flatMap(([file, changed]) => [`${this.forms.filter((form) => form.file === file).map(({ name }) => name).join(", ")}:`, ...changed.map((one) => `  ${one}`)]) },
      { what: "these rows have changed places by their last number", lines: turnedRows(filled, numbers).map((row) => at(row)) },
      { what: "search again? These lists are the same and deal over 1% less", lines: [...new Set(lost.map((one) => `${textOf(one.marker)}: ${one.was} → ${one.now} (−${percent(loss(one))})`))] },
    ].filter(({ lines }) => lines.length > 0);
  }
}

/** A marker as the page has it. */
const textOf = ({ kind, of, other, player, start, operator }: Marker): string =>
  [other === undefined ? of : `${of}/${other}`, player, start === undefined ? undefined : STARTS[start], operator, ["dps", "gain"].includes(kind) ? undefined : kind].filter((word) => word !== undefined).join(" ");

const timelines = new Map<string, string>();

/** An example's damage in its own timeline, played: a snapshot not yet updated once gave a page the old one. */
function total60(data: GameData, example: string): string {
  const total = timelines.get(example) ?? whole(simulate(data, readScenario(join(ROOT, "examples", `${example}.scenario.json`))).total);
  timelines.set(example, total);
  return total;
}

export function pageNames(asked: readonly string[]): string[] {
  const all = readdirSync(join(ROOT, PAGES)).filter((file) => file.endsWith(".forms")).map((file) => file.slice(0, -".forms".length));
  const unknown = asked.filter((name) => !all.includes(name));
  if (unknown.length > 0) throw new Error(`no page ${unknown.join(", ")} (${all.join(", ")})`);
  return asked.length > 0 ? [...asked] : all;
}

/**
 * Before a fill: whether the change it is for has been through both suites. Twice the pages were filled before a test
 * then failed (rounds 134 and 139). `changed`: since the merge base with main; `unpassed`: the test files that play
 * fights and have no pass at this code.
 */
export function untestedLine(changed: readonly string[], unpassed: () => number): string | undefined {
  if (!changed.some(movesFights)) return undefined;
  const files = unpassed();
  return files > 0 ? `team-pages: ${files} test file(s) that play fights have no pass at this code, and one that fails may make these numbers void: ${BOTH_SUITES} comes first. Filling all the same` : undefined;
}

/** The files changed since the merge base with main, committed or not. */
const changedFiles = () => spawnSync("git", ["diff", "--name-only", mainMergeBase()], { cwd: ROOT, encoding: "utf8" }).stdout.split("\n");

/** The test files that play fights and have no pass with the files as they are, uncommitted ones too. */
function unpassedTests(): number {
  const { commit } = snapshotCommit(ROOT, { quiet: true });
  return (["test", "logs"] as const).flatMap((suite) => fileReuse(suite, ROOT, commit)?.todo ?? []).filter(({ closure }) => closure.some(movesFights)).length;
}

/** A tree's code, the CLI and the core included (answercache.ts KeyFor), and what earlier fills played with it. */
export function earlierFills(tree = ROOT, dir = answerCacheDir()): { readonly code: string; readonly earlier: AnswerCache | undefined } {
  const code = treeCodeKey(tree, "fight");
  return { code, earlier: answerCache(tree, {}, dir, code) };
}

const tell = (again: Again) => {
  for (const { what, lines } of again) console.log([`  ${what}:`, ...lines.map((line) => `    ${line}`)].join("\n"));
};

function check(asked: readonly string[]): boolean {
  const data = loadGameData();
  const core = new CorePlayer(data);
  const coreMade = coreHash();
  const behind = pageNames(asked).map((name) => {
    try {
      const page = new TeamPage(data, core, coreMade, name);
      const changed = page.behind();
      console.log(changed.length === 0 ? `team-pages: ${name}: its numbers are today's` : `team-pages: ${name}: BEHIND: ${changed.join(", ")} (node scripts/team-pages.ts ${name})`);
      tell(page.tooClose());
      return changed.length > 0;
    } catch (error) {
      console.log(`team-pages: ${name}: BROKEN: ${(error as Error).message}`);
      return true;
    }
  });
  return !behind.includes(true);
}

function fill(asked: readonly string[]): void {
  // Whatever is kept goes by the code as it is now, so that has to be the code that plays: read before anything is loaded.
  const { code: now, earlier } = earlierFills();
  const untested = untestedLine(changedFiles(), unpassedTests);
  if (untested) console.log(untested);
  const data = loadGameData();
  const core = new CorePlayer(data);
  // Any fight loads the core.
  core.rotationDamage(readScenario(join(ROOT, "examples/ink-melt.scenario.json")));
  const coreMade = coreHash();
  if (treeCodeKey(ROOT, "fight") !== now) throw new Error("the code was changed while it was loaded: start again");
  // A page filled just before, or a doc being written, is no change of the code.
  const code = codeProvenance(ROOT, ["packages", "examples", "scripts/team-pages.ts"]);
  for (const name of pageNames(asked)) {
    const page = new TeamPage(data, core, coreMade, name, PAGES, earlier);
    const text = page.filled(code, asked.length > 0);
    const again = text === page.text ? [] : page.write(text);
    console.log(`team-pages: ${name}: ${text === page.text ? "nothing to change" : "written"}${page.earlierWords()}`);
    tell([...again, ...page.tooClose(text)]);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  // --in-child: the fill itself. It plays without a pause, in which no signal is heard, so the job that hears them is another process.
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { check: { type: "boolean", default: false }, "in-child": { type: "boolean", default: false } } });
  process.chdir(ROOT);
  if (values.check) process.exitCode = check(positionals) ? 0 : 1;
  else if (values["in-child"]) fill(positionals);
  else process.exitCode = await doneJob("team-pages", undefined, (run) => run([process.execPath, fileURLToPath(import.meta.url), "--in-child", ...positionals]));
}
