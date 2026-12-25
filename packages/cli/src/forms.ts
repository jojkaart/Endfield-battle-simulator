// Rule lists in a short notation, many to a file: a case under a heading, one line a rule, most of them another case with
// a rule changed (docs/design/rules.md "Many lists in one file"). `efsim rules --forms` plays them as a table, and
// scripts/team-pages.ts the ones a team page's numbers ask for.
import { readFileSync } from "node:fs";
import { type GameData, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type TimelineScenario } from "@efsim/engine";
import { zeroCompanion } from "./assume.ts";
import { buildVariant, checkedRuleList, controlledVariant, readRuleList, teamOperator, type ScenarioVariant, type TableRow } from "./rules.ts";
import { scenarioFile } from "./simulate.ts";
import { inSlot } from "./slot.ts";

export interface Seeds {
  readonly count: number;
  readonly first: number;
}

/** A case of a forms file: a list, and what it is played on. */
export interface Form {
  readonly name: string;
  readonly list: RuleList;
  /** The case it was copied from. */
  readonly copyOf?: string;
  /** Its scenario without `.scenario.json`; none: the one the command names. */
  readonly scenario?: string;
  readonly controlled?: string;
  /** The operator whose slot is empty. */
  readonly without?: string;
  /** Changed fields of the builds, as `rules --build-variant` takes them. */
  readonly builds: readonly string[];
  /** By player, "" for whoever isn't named. */
  readonly seeds: Readonly<Record<string, Seeds>>;
}

/** What stands between separators that no bracket encloses. */
function split(text: string, separator: string): string[] {
  const parts = [""];
  let depth = 0;
  for (const char of text) {
    if ("({[".includes(char)) depth++;
    if (")}]".includes(char)) depth--;
    if (char === separator && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim());
}

/** The bound at the end of "Typhoeus.arrows<1", and what stands before it. */
function bounded(text: string): [string, { atLeast?: number; below?: number }] {
  const [, what, sign, number] = /^(.*?)(>=|<)(\d+)$/.exec(text) ?? [];
  if (what === undefined) return [text, {}];
  return [what, sign === "<" ? { below: Number(number) } : { atLeast: Number(number) }];
}

const pair = (text: string): [string, string] => {
  const dot = text.indexOf(".");
  if (dot < 0) throw new Error(`${text}: an operator and what of theirs, with a dot between`);
  return [text.slice(0, dot), text.slice(dot + 1)];
};

/** By what a condition starts with. */
const CUES: Readonly<Record<string, (what: string) => PolicyCue>> = {
  c: (operator) => ({ combo: operator }),
  u: (operator) => ({ ultimate: operator }),
  s: (what) => {
    const [status, bound] = bounded(what);
    return Object.keys(bound).length > 0 ? { statusLevel: { status, ...bound } } : { status };
  },
  bf: (what) => {
    const [operator, buff] = pair(what);
    return { buff: { operator, buff } };
  },
  stk: (what) => {
    const [name, bound] = bounded(what);
    const [operator, stack] = pair(name);
    return { stacks: { operator, stack, ...bound } };
  },
  en: (what) => {
    const [operator, bound] = bounded(what);
    return { energy: { operator, ...bound } };
  },
  inf: (what) => {
    const [element, bound] = bounded(what);
    return { infliction: { element, ...bound } };
  },
  json: (what) => JSON.parse(what) as PolicyCue,
};

function cue(text: string): PolicyCue {
  const all = split(text, "&");
  if (all.length > 1) return { all: all.map(cue) };
  const any = split(text, "|");
  if (any.length > 1) return { any: any.map(cue) };
  if (text.startsWith("!")) return { not: cue(text.slice(1)) };
  if (text.startsWith("(") && text.endsWith(")")) return cue(text.slice(1, -1));
  if (text === "stag") return { staggered: true };
  const [kind, bound] = bounded(text);
  if (Object.keys(bound).length > 0) {
    if (kind === "sp") return { sp: bound };
    if (kind === "stg") return { stagger: bound };
    if (kind === "vul") return { vulnerable: bound };
    if (kind === "inf") return { infliction: bound };
  }
  const colon = text.indexOf(":");
  const named = CUES[text.slice(0, colon)];
  if (!named) throw new Error(`no condition is written "${text}"`);
  return named(text.slice(colon + 1));
}

const CASTS: Readonly<Record<string, PolicyStep["cast"]>> = { b: "battle", c: "combo", u: "ultimate" };

/** "Arcane.b Arcane.c[Array Arcana]" */
function presses(text: string): PolicyStep[] {
  const press = /([A-Z][\w ]*?)\.([bcu])(?:\[([^\]]+)\])?(?=\s|$)/g;
  const rest = text.replace(press, "").trim();
  if (rest) throw new Error(`no press is written "${rest}" (Si.b her battle skill, Si.c combo, Si.u ultimate)`);
  return [...text.matchAll(press)].map(([, operator, cast, shows]) => ({ operator: operator as string, cast: CASTS[cast as string] as PolicyStep["cast"], ...(shows && { shows }) }));
}

function rule(text: string): PolicyRule {
  const arrow = text.indexOf(" > ");
  const steps = arrow < 0 ? [] : presses(text.slice(arrow + 3));
  if (steps.length === 0) throw new Error("a rule is written: condition & condition > press press");
  return { when: cue(text.slice(0, arrow)), do: steps.length === 1 ? (steps[0] as PolicyStep) : steps };
}

/** `512 from 400001`, then the players it is for. */
function seedsLine(text: string): { readonly seeds: Seeds; readonly players: readonly string[] } {
  const [, count, first, players] = /^(\d+) from (\d+)(?: for (.+))?$/.exec(text) ?? [];
  if (!count) throw new Error("seeds are written: @seeds 512 from 400001, or … for <player> <player>");
  return { seeds: { count: Number(count), first: Number(first) }, players: players?.split(/\s+/) ?? [] };
}

type Draft = { -readonly [K in keyof Form]: Form[K] } & { list: RuleList & { rules: PolicyRule[] } };

/** One line of a case; `find`: a case above it. */
function apply(form: Draft, line: string, find: (name: string) => Form): void {
  const { rules } = form.list;
  /** A rule's place in the list, for a number as the list counts. */
  const place = (n: string | undefined, most = rules.length): number => {
    if (Number(n) < 1 || Number(n) > most) throw new Error(`there is no rule ${n} of ${rules.length}`);
    return Number(n) - 1;
  };
  const take = (list: RuleList) => (form.list = { ...list, rules: [...list.rules] });
  const [, key, value = ""] = /^(=|file:|opener:|controlled:|without:|build:)(?:\s+(.*))?$/.exec(line) ?? [];
  if (key === "=") {
    take(find(value).list);
    form.copyOf = value;
  } else if (key === "file:") take(readRuleList(scenarioFile(value)));
  else if (key === "opener:") form.list = { ...form.list, opener: presses(value) };
  else if (key === "controlled:") form.controlled = value;
  else if (key === "without:") form.without = value;
  else if (key === "build:") form.builds = [...form.builds, value];
  else {
    const [, dropped] = /^-(\d+)$/.exec(line) ?? [];
    const [, from, to] = /^mv (\d+) (\d+)$/.exec(line) ?? [];
    const [, added, before, text = line] = /^(\+?)(\d+) (.*)$/.exec(line) ?? [];
    if (dropped) rules.splice(place(dropped), 1);
    else if (from) {
      const [moved] = rules.splice(place(from), 1);
      rules.splice(place(to, rules.length + 1), 0, moved as PolicyRule);
    } else if (added) rules.splice(place(before, rules.length + 1), 0, rule(text));
    else if (before) rules[place(before)] = rule(text);
    else rules.push(rule(text));
  }
}

/** The cases of a forms file's text, in its order; paths are the repository's. */
export function parseForms(text: string): Form[] {
  const forms: Draft[] = [];
  const find = (name: string): Form => {
    const found = forms.slice(0, -1).find((form) => form.name === name);
    if (!found) throw new Error(`no case ${name} above`);
    return found;
  };
  let scenario: string | undefined;
  let seeds: Record<string, Seeds> = {};
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("//")) return;
    try {
      if (line.startsWith("@scenario ")) scenario = line.slice(10).trim();
      else if (line.startsWith("@seeds ")) {
        const { seeds: these, players } = seedsLine(line.slice(7));
        seeds = players.length > 0 ? { ...seeds, ...Object.fromEntries(players.map((player) => [player, these])) } : { "": these };
      } else if (line.startsWith("# ")) {
        const name = line.slice(2).trim();
        if (/[\s/]/.test(name) || forms.some((form) => form.name === name)) throw new Error(`a case's name is one word without a slash, and its own: ${name}`);
        forms.push({ name, list: { opener: [], rules: [] }, builds: [], seeds, ...(scenario && { scenario }) });
      } else {
        const form = forms.at(-1);
        if (!form) throw new Error("a case starts with its name: # name");
        apply(form, line, find);
      }
    } catch (error) {
      throw new Error(`line ${i + 1}, ${line}: ${(error as Error).message}`, { cause: error });
    }
  });
  return forms.map((form) => ({ ...form, list: checkedRuleList(form.list, form.name) }));
}

/** A forms file's cases; `<file>:<name>,<name>` those alone. */
export function readForms(spec: string): Form[] {
  const [, file = spec, names] = /^(.+\.forms):(.+)$/.exec(spec) ?? [];
  let forms: Form[];
  try {
    forms = parseForms(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
  return names === undefined ? forms : names.split(",").map((name) => {
    const found = forms.find((form) => form.name === name);
    if (!found) throw new Error(`${file} has no case ${name} (${forms.map((form) => form.name).join(", ")})`);
    return found;
  });
}

/** The case as a row of `rules`' table: its list, its scenario and that from zero energy. `read`: a scenario file as the command plays it. */
export function formRow(data: GameData, form: Form, read: (file: string) => TimelineScenario, given?: string): TableRow & { readonly scenario: TimelineScenario } {
  const file = form.scenario === undefined ? given : `${form.scenario}.scenario.json`;
  if (file === undefined) throw new Error(`${form.name}: no scenario (@scenario <path> above it)`);
  const zero = zeroCompanion(file);
  const { without } = form;
  const readTeam = (one: string): TimelineScenario => {
    const fight = read(one);
    return without === undefined ? fight : inSlot(fight, teamOperator(data, fight.team.map(({ operator }) => operator), without), null);
  };
  let starts: Pick<ScenarioVariant, "scenario" | "alsoScenario"> = { scenario: readTeam(file), ...(zero && { alsoScenario: readTeam(zero) }) };
  if (form.controlled) starts = controlledVariant(data, starts.scenario, starts.alsoScenario, form.controlled);
  for (const build of form.builds) starts = buildVariant(data, starts.scenario, starts.alsoScenario, build);
  const { scenario, alsoScenario } = starts;
  return { label: form.name, list: form.list, scenario, ...(alsoScenario && { alsoScenario }), parts: { list: form.name, scenario: file } };
}
