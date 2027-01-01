// efsim rules: a rule-based rotation played by a simulated player (and its guided search).

import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { COMPLEXITY_PRICE, resolveRuleList, type TimelineScenario } from "@efsim/engine";
import { command } from "../command.ts";
import { parseAssume, underAssume } from "../assume.ts";
import { zeroCompanion } from "../companion.ts";
import { formRow, readForms } from "../forms.ts";
import { playOptionsOf, playSettings } from "../diagnose.ts";
import { formatComparison, formatGuided, writeGuided, type GuidedOptions } from "../guided.ts";
import { marginFor } from "../slot.ts";
import { settle, writeSettled } from "../settle.ts";
import { SearchRuns } from "../ruleruns.ts";
import { SECOND_START, searchFromEach, simpleStarts } from "../searchstarts.ts";
import { buildVariant, caseGrid, controlledVariant, orders, readRuleList, ruleListText, rulesCommand, rulesTable, slot1Variant, splitCase, teamCases, variantNotes, variantSecondStart, writeRuleList, type ScenarioVariant, type TableRow } from "../rules.ts";
import { PLAY_PRICE } from "../ladder.ts";
import { PLAYER_NAMES, readPlayer } from "../player.ts";
import { readScenario } from "../simulate.ts";
import { notAnExample } from "./gear-loop.ts";
import { FIGHT_OPTIONS, opt, wholeAtLeast, withBattleOptions } from "./shared.ts";

/** What the table of a forms file's cases takes. */
const FORMS_OPTIONS = new Set([...Object.keys(FIGHT_OPTIONS), "forms", "out", "player", "duration", "to-stagger", "reaction", "seeds", "first-seed", "assume", "json"]);

export default command({
  name: "rules",
  usage: `  efsim rules <scenario.json> <rules.json> A rule-based rotation (opener, then "when cue X is visible, do Y";
                                          schemas/rules.schema.json) played by a simulated player with a
                                          reaction delay over a long fight: DPS over the whole of it,
                                          its spread over seeds, robustness to the delay, rules fired,
                                          learnability; the scenario's own rotation as the 60 s reference.
                                          <ref>:<path> (as git show names it): the list as it was at a commit.
                                          What such a player can't play (a few stage enemies, an enemy action at a
                                          given time, a dive, …) is refused before the first fight, with what to do
                                          instead
  efsim rules <scenario.json> <rules.json|dir> <rules.json|dir>…   Several lists (a folder: its *.rules.json) on
                                          common seeds (default 32 from 1001: --seeds, --first-seed) and both starts
                                          (--also, default the zero-energy companion; "none"), in one batch: per list
                                          and start the mean (sd), the objective across starts ± its standard
                                          error, and the paired change ± standard error against the first list,
                                          by start and on the objective
                [--priorities]            With one list: it under every combo priority order of the team
                                          (comboPriority; n! rows, the scenario's own first)
                [--variant <id>=<r>[,…]]  (repeatable; one list or several) every list under each variant's readings
                                          too (a comma joins readings into one variant), on the same seeds and starts:
                                          a list's cost under a reading, paired against the first case
                [--scenario-variant <scenario.json>]  (repeatable) every list on that scenario too (a gear loadout
                                          efsim gear --out wrote); its second start its own -zero companion, else it
                                          with the second start's start energy. Cases: lists, then scenarios, then
                                          readings; #1 the first list, plain, on the given scenario
                [--controlled-variant <op>]  (repeatable) every list with that operator controlled too, on both
                                          starts (no scenario file: "which operator to control?"); a list's
                                          filler is the controlled operator's, so the variant changes who
                                          basic-attacks too: a note under the table (and before --guided) says so
                [--slot1-variant <op>]    (repeatable) every list with that operator in slot 1 too, the others behind in
                                          their order, on both starts; with --controlled-variant every pair of the two
                [--build-variant <op>.<path>=<value>]  (repeatable) every list with one build field set too, on
                                          both starts, e.g. Mimino.skillLevels.basic=12 or Rossi.weapon.skillLevels.2=5
                                          (a number indexes an array; the build is checked against its schema)
  efsim rules <scenario.json>:<rules.json> <scenario.json>:<rules.json>…   Lists on different teams ("who in this
                                          slot?", "which team?"): each case its own scenario and that from zero energy (its
                                          -zero companion, else it without its startEnergy; --also none: the given
                                          starts alone), the same table, the changes paired seed by seed against the
                                          first case; --variant plays each case under readings too
  efsim rules [<scenario.json>] --forms <x.forms>[:<case>,<case>…]   Many lists written in one file, one line a
                                          rule, most of them another case with a rule changed (docs/design/rules.md
                                          "Many lists in one file"; docs/teams/*.forms are the team pages'): the same
                                          table, all paired against the first; a case without a scenario of its own
                                          plays the given one; the file's seeds are the pages', not this table's. One
                                          case with --out <file>: written as a rules file, not played
                [--player ${PLAYER_NAMES.join("|")}|<profile.json>]  The player model (default tight, the one --reaction
                                          delay for every cue; efsim player prints them): the report, --compare,
                                          several lists or cases, and --guided
                [--duration s]            Fight length (default 300)
                [--to-stagger]            A fight is over with the enemy's first Stagger (--duration s, default 120,
                                          without one): DPS up to there, for lists, comparisons and --guided alike. A
                                          search then lines the team's strongest moment up with the Stagger, and the
                                          report says what falls in it (docs/design/rules.md "A fight with one
                                          Stagger"); gear and list together: gear-loop --to-stagger
                [--reaction s]            Reaction delay (default 0.3, jittered ±50%, seeded; 0: a bot). With --guided
                                          several, as 0.2,0.3,0.4,0.5: every list is judged at each in turn, seed after
                                          seed, for at one alone a search finds lists tuned to its rhythm; after a
                                          search at one its gain is told at 0.2, 0.3 and 0.45 s
                [--seeds k]               Delay seeds (default 48)
                [--first-seed n]          The first of them (default 1; 1001: fresh seeds, for numbers to write down)
                [--compare <rules.json>]  Another list against this one: the paired gain ± standard error on seeds
                                          1–k and on fresh seeds 1001… (--fresh n, default 32; 0: none); with a
                                          second start (--also, default the zero-energy companion) the verdict is
                                          the objective across starts (their mean per seed), each start's beside it
                [--assume <id>=<reading>] Run under another reading of a kit's open assumption (repeatable; e.g.
                                          si-haste-every-end=every-end, in-game test 109; the kits register them)
                [--assumptions]           Also under each other reading of the team's kits' open assumptions: the
                                          list's DPS and whether --compare's verdict holds or flips there
                [--reach-share s]         As for simulate
                [--json]                  The plain report as one JSON line (rules.ts RulesRecord: each seed's
                                          DPS and damage, the damage per operator and skill
                                          kind, the bot and slow runs, the shares, the fired counts, the reference,
                                          the example checks); with several lists, a JSON line per case (each
                                          start's per-seed DPS and the paired change against the first)
                [--by-kind]               Also the damage per operator and skill kind (basic, battle, combo,
                                          ultimate, …; a hit no cast made under what made it: its kit trigger's
                                          skill kind, talent, weapon or gear set, or its status) over the seeds, as
                                          DPS over the whole fight ± its standard error and share: "how much is her
                                          basic attack?"
                [--contribution]          Also what each operator is responsible for: every landing's damage split
                                          among the operators who made it (the hitter's base, each buff, debuff,
                                          status and Stagger by its owner, then the SP and the ultimate energy a
                                          teammate gave; docs/design/rules.md "The contribution report"), per
                                          operator against its own damage and per source, over the seeds ± the
                                          standard error (in --json's record too)
                [--format] [--out file]   Only the list rewritten in the examples' form (operators by name, a bare
                                          do for one press, one rule a line; checked against the team), to stdout or
                                          --out; --guided's --out writes it so too
                [--guided] [--out file]   A search for a better list instead: each round the edits the list's own
                                          fights speak for, other decisions tried along them (docs/design/rules.md
                                          "Rollouts from the list's own fight"), those the list and the kits suggest
                                          alone (each thing the list could do without, two ultimates together, spare
                                          SP, "shows", a reaction's setup set), screened on common seeds, the best played on more, one kept a round when it is worth it:
                                          its gain, with --price for each point of complexity saved or less that for
                                          each added, over twice its standard error. Where a round finds nothing the
                                          next one tries every list a step away (1,000 and more), until that finds
                                          nothing either: 1 to 10 minutes of one thread, and a third of that on
                                          four: it plays on all the machine has (EFSIM_THREADS=<n>: on so many),
                                          and finds the same with any number. The final list goes to --out.
                                          Without a rules file it begins with the best simple lists of the team
                                          (docs/design/rules.md "Where a search begins"): 5 to 25 minutes of one thread
                [--settle]                Without a rules file: first who is controlled and who is in slot 1, which a
                                          search takes as given and a finished list can't be asked. A quick search
                                          for each operator controlled, then for each in slot 1 where a kit reads
                                          it, with the best of those or the best two; the whole search is for
                                          the best, and those within the margin of efsim slot are named. 4 to 10 quick
                                          searches of 2 to 4 minutes. With --out x.rules.json the fight goes to
                                          x.scenario.json and x-zero.scenario.json before that search; --rounds 0
                                          stops there
                [--ladder]                The ladder of plainer lists under the final one goes on as long as a rung
                                          keeps 97% of its DPS (without: four rungs at most); told on fresh seeds
                                          from the plainest up, with the version to play (a point of complexity at
                                          ${100 * PLAY_PRICE}%); they go to <out>.rung1, <out>.rung2, … beside --out
                [--rounds n]              A quick search of so many rounds at most, none of which tries every list a step
                                          away (0: only the ladder)
                [--luck n[,n…]]           A search that decides on other seeds (0: without the option); of several, one
                                          each, their lists paired on seeds none played, the best one's reported.
                                          A finished list's better one is often a matter of luck
                [--price p]               What a point of a list's complexity is worth, as a share of its DPS (default
                                          ${COMPLEXITY_PRICE}: a list harder by 5 points must gain ${500 * COMPLEXITY_PRICE}%, one plainer by 5 may lose it)
                [--screen-seeds k] [--confirm-seeds k] [--extend n]  Seeds each edit is screened on (default 6),
                                          the best n (default 4) of those that ask more of a player and the best n of
                                          the others are played on (default 32)
                [--screen-first k]        The seeds every edit is screened on first (default 3): one below zero
                                          there by over twice its standard error isn't played on the other screen
                                          seeds (--screen-seeds' count: none dropped early)
                [--max-seeds k]           Seeds a close call (1.2 to 2 standard errors) is taken to (default 64)
                [--also <scenario.json>]  A second start of the fight (default: the zero-energy companion,
                                          <team>-zero.scenario.json, if there is one; "none": no second start)
                [--objective mean|first]  How a list is scored over the starts: mean (default) plays every list on
                                          both and scores each seed by their mean DPS (docs/design/rules.md
                                          "The objective across starts"); first scores the given start, the second a
                                          veto (an edit kept only if it isn't worse there by more than one standard
                                          error). --assume, --assumptions (the final check under each other reading)
                                          and --out (the rounds' kept lists in <out>.partial, then the final one) as
                                          above
                [--check-seeds k]         The final list against the start on k fresh seeds (default the confirm seeds;
                                          0: none). A list or team the lean core can't play is refused, by what it lacks
                [--verify-seeds k]        The list --out writes against the input list on k seeds from 2001, which
                                          neither the search nor the check plays (default 48; 0: none): --out is
                                          written only when the list is worth more (as above), else the list goes to
                                          <out>.unconfirmed and --out stays as it was
                                          The example checks (no press cuts its operator's own ultimate short): a
                                          candidate failing them on more runs than the current list is refused (each
                                          rule whose presses cut its operator's own ultimate state tried with a
                                          "since" guard), an input list failing them gets such guards before the
                                          first round (their cost said), and --out needs the final list to fail them
                                          no more often than the input list; the plain report and the table print
                                          their verdict
                                          --controlled-variant, --slot1-variant, --build-variant and --scenario-variant:
                                          every list played on each variant's starts too, scored by the mean over all
                                          starts (the check's per-start lines: which variant a list wins on); several lists (or a
                                          folder): a quick search from each, the lists found paired on the verify seeds'
                                          count from 3001, and the whole search from the best one's start
`,
  options: {
    ...FIGHT_OPTIONS,
    duration: { type: "string" },
    "to-stagger": { type: "boolean", default: false },
    player: { type: "string" },
    reaction: { type: "string" },
    seeds: { type: "string" },
    "first-seed": { type: "string" },
    out: { type: "string" },
    price: { type: "string" },
    compare: { type: "string" },
    fresh: { type: "string" },
    assume: { type: "string", multiple: true, default: [] },
    assumptions: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    "by-kind": { type: "boolean", default: false },
    contribution: { type: "boolean", default: false },
    variant: { type: "string", multiple: true, default: [] },
    "scenario-variant": { type: "string", multiple: true, default: [] },
    "controlled-variant": { type: "string", multiple: true, default: [] },
    "slot1-variant": { type: "string", multiple: true, default: [] },
    "build-variant": { type: "string", multiple: true, default: [] },
    forms: { type: "string" },
    format: { type: "boolean", default: false },
    priorities: { type: "boolean", default: false },
    guided: { type: "boolean", default: false },
    settle: { type: "boolean", default: false },
    ladder: { type: "boolean", default: false },
    rounds: { type: "string" },
    luck: { type: "string" },
    "screen-seeds": { type: "string" },
    "confirm-seeds": { type: "string" },
    "screen-first": { type: "string" },
    extend: { type: "string" },
    "max-seeds": { type: "string" },
    also: { type: "string" },
    objective: { type: "string" },
    "check-seeds": { type: "string" },
    "verify-seeds": { type: "string" },
  },
  long: ({ guided }) => guided,
  run: async (ctx) => {
    const { values, data } = ctx;
    const player = readPlayer(values.player);
    const positive = (v: string | undefined, name: string, whole = false) => {
      if (v === undefined) return undefined;
      const x = Number(v);
      if (!(x > 0) || (whole && !Number.isInteger(x))) throw new Error(`--${name} must be a ${whole ? "whole " : ""}number > 0`);
      return x;
    };
    const reactions = values.reaction?.split(",").map(Number) ?? [];
    const [reaction] = reactions;
    if (reactions.some((one) => !(one >= 0))) throw new Error("--reaction must be a number of seconds ≥ 0");
    if (reactions.length > 1 && (!values.guided || player)) throw new Error("--reaction takes several only with --guided and no --player: it judges every list at each in turn");
    const read = (f: string) => underAssume(withBattleOptions(values, readScenario(f)), parseAssume(data(), values.assume));
    const playTable = (scenario: TimelineScenario, rows: readonly TableRow[], second?: { readonly scenario: TimelineScenario; readonly label: string }) =>
      rulesTable(data(), scenario, rows, {
        ...opt("seconds", positive(values.duration, "duration")),
        toStagger: values["to-stagger"],
        ...opt("reactionSeconds", reaction),
        ...opt("seeds", positive(values.seeds, "seeds", true)),
        ...opt("firstSeed", positive(values["first-seed"], "first-seed", true)),
        ...(second && { also: second }),
        ...(player ? { player } : {}),
        json: values.json,
        progress: (line) => process.stderr.write(line + "\n"),
      });
    if (values.forms !== undefined) {
      const given = Object.entries(values).filter(([name, value]) => !FORMS_OPTIONS.has(name) && value && !(Array.isArray(value) && value.length === 0)).map(([name]) => `--${name}`);
      if (given.length > 0 || ctx.args.length > 1) throw new Error(`rules --forms plays a file's cases as a table: not with ${given.length > 0 ? given.join(", ") : "a rules file"}`);
      const forms = readForms(values.forms);
      const rows = forms.map((form) => formRow(data(), form, read, ctx.args[0]));
      const [first] = rows;
      if (!first) throw new Error(`${values.forms}: no case in it`);
      if (values.out === undefined && values["first-seed"] === undefined && forms.some(({ seeds }) => Object.keys(seeds).length > 0)) process.stderr.write("rules: the file's @seeds are its team page's (scripts/team-pages.ts); this table plays --seeds from --first-seed\n");
      if (values.out !== undefined) {
        if (rows.length > 1) throw new Error("--out writes one case: --forms <file>:<case>");
        writeRuleList(data(), values.out, first.list);
        return `Wrote ${values.out} (the case ${first.label}).`;
      }
      if (rows.length < 2) throw new Error("--forms plays cases against the first: name two at least, or one with --out");
      const second = rows.every(({ alsoScenario }) => alsoScenario);
      return playTable(first.scenario, rows, second ? { scenario: first.alsoScenario as TimelineScenario, label: "each scenario from zero energy" } : undefined);
    }
    // Cases on teams of their own, `<scenario.json>:<rules.json>` each; one alone is the plain two arguments.
    const pairs = ctx.args.flatMap((a) => splitCase(a) ?? []);
    if (pairs.length && pairs.length < ctx.args.length) throw new Error(`rules: every case is <scenario.json>:<rules.json>, or none is (${ctx.args.find((a) => !splitCase(a))} isn't)`);
    const args = pairs.length ? [pairs[0]?.scenario as string, ...pairs.map((p) => p.rules)] : ctx.args;
    if (pairs.length === 0) ctx.need(values.guided ? 1 : 2, { atLeast: true });
    const price = values.price === undefined ? undefined : Number(values.price);
    if (price !== undefined && !(price >= 0)) throw new Error("--price must be ≥ 0");
    const objective = values.objective;
    if (objective !== undefined && objective !== "mean" && objective !== "first") throw new Error("--objective is mean or first");
    // The second start: --also, else the zero-energy companion; "none" for none.
    const also = values.also === "none" ? undefined : (values.also ?? zeroCompanion(args[0] as string));
    const alsoScenario = () => read(also as string);
    // Several lists (or a folder, or --priorities): the table of them on common seeds and both starts (rulesTable).
    const isDir = (p: string) => {
      try {
        return statSync(p).isDirectory();
      } catch {
        return false;
      }
    };
    const variants = () => values.variant.map((v) => ({ label: v, assume: parseAssume(data(), v.split(",").filter(Boolean)) }));
    const derived = values["controlled-variant"].length + values["slot1-variant"].length + values["build-variant"].length;
    const listFiles = () => args.slice(1).flatMap((a) => (isDir(a) ? readdirSync(a).filter((f) => f.endsWith(".rules.json")).sort().map((f) => join(a, f)) : [a]));
    // Round 62 (the round-61-teams report point 1): every list on each scenario variant too, each plain and under each
    // --variant's readings (caseGrid); a scenario variant's second start is its own zero-energy companion, else the
    // variant with the second start's start energy (variantSecondStart). Round 71 (the si-mimino-rossi-endmin-team
    // report point 5): variants derived from both starts, no file; point 3: --guided scores a list on them all.
    const scenarioVariants = (scenario: TimelineScenario): ScenarioVariant[] => {
      const scenarios: ScenarioVariant[] = values["scenario-variant"].map((f) => {
        const own = also ? zeroCompanion(f) : undefined;
        return { label: f, scenario: read(f), ...(also ? { alsoScenario: own ? read(own) : variantSecondStart(read(f), alsoScenario()) } : {}) };
      });
      const second = also ? alsoScenario() : undefined;
      const inSlot1 = (from: TimelineScenario, also?: TimelineScenario) => values["slot1-variant"].map((op) => slot1Variant(data(), from, also, op));
      scenarios.push(...inSlot1(scenario, second));
      for (const op of values["controlled-variant"]) {
        const one = controlledVariant(data(), scenario, second, op);
        scenarios.push(one, ...inSlot1(one.scenario, one.alsoScenario).map((both) => ({ ...both, label: `${one.label}, ${both.label}` })));
      }
      for (const spec of values["build-variant"]) scenarios.push(buildVariant(data(), scenario, second, spec));
      return scenarios;
    };
    if (pairs.length > 1) {
      for (const o of ["guided", "priorities"] as const) if (values[o]) throw new Error(`--${o} plays one scenario: not with several <scenario.json>:<rules.json> cases`);
      for (const o of ["scenario-variant", "controlled-variant", "slot1-variant", "build-variant"] as const) if (values[o].length) throw new Error(`--${o} varies one scenario: not with several <scenario.json>:<rules.json> cases (give the varied scenario as a case)`);
      if (values.also !== undefined && values.also !== "none") throw new Error("--also: each <scenario.json>:<rules.json> case's second start is its own -zero companion (or --also none)");
    }
    if (!values.guided && (args.length > 2 || isDir(args[1] as string) || values.priorities || values.variant.length || values["scenario-variant"].length || derived)) {
      for (const o of ["compare", "out", "format", "assumptions", "by-kind", "contribution"] as const) if (values[o]) throw new Error(`--${o} plays one list: not with several lists, --priorities, --variant, --scenario-variant, --controlled-variant, --slot1-variant or --build-variant`);
      const files = listFiles();
      const scenario = read(args[0] as string);
      const cases = pairs.length > 1 ? teamCases(pairs, read, values.also !== "none") : [];
      const caseSecond = cases[0]?.alsoScenario;
      let rows: TableRow[] = cases.length ? cases : files.map((f) => ({ label: f, list: readRuleList(f) }));
      if (values.priorities) {
        if (files.length !== 1) throw new Error("--priorities plays one list under every combo priority order");
        const name = (op: string) => data().operators[op]?.name ?? op;
        const own = scenario.comboPriority ?? scenario.team.map((b) => b.operator);
        const all = [own, ...orders(scenario.team.map((b) => b.operator)).filter((o) => o.join() !== own.join())];
        rows = all.map((order, i) => ({ label: `${i === 0 ? "its own: " : ""}${order.map(name).join(" > ")}`, list: rows[0]?.list as TableRow["list"], comboPriority: order }));
      }
      const scenarios = scenarioVariants(scenario);
      if (values.variant.length || scenarios.length) rows = caseGrid(rows, scenarios, variants());
      // A variant that changes more than its label says (controlledVariant: who basic-attacks), under the table; on
      // stderr with --json, whose stdout is JSON lines only (round 72, the round-71-rules-searches report point 4).
      const notes = variantNotes(scenarios);
      if (values.json) for (const n of notes) process.stderr.write(`${n}\n`);
      const given = also ? { scenario: alsoScenario(), label: also } : undefined;
      const table = playTable(scenario, rows, cases.length === 0 ? given : caseSecond && { scenario: caseSecond, label: "each scenario from zero energy" });
      return values.json || notes.length === 0 ? table : `${table}\n\n${notes.join("\n")}`;
    }
    if (values.json && (values.format || values.guided)) throw new Error(`--json is the report's record: not with --${values.format ? "format" : "guided"}`);
    if (values.format) {
      const team = readScenario(args[0] as string).team.map((b) => b.operator);
      const list = resolveRuleList(data(), team, readRuleList(args[1] as string));
      if (!values.out) return ruleListText(data(), list).trimEnd();
      writeRuleList(data(), values.out, list);
      return `Wrote ${values.out} (the list in the examples' form).`;
    }
    if (values.guided) {
      for (const o of ["compare", "format", "by-kind", "contribution", "priorities"] as const) if (values[o]) throw new Error(`--${o} is not a --guided option`);
      if (values.variant.length) throw new Error("--variant is the table's: --guided searches under the readings --assume gives");
      const count = wholeAtLeast;
      const lucks = [...new Set((values.luck ?? "0").split(",").map((one) => count(one.trim() || "none", "luck", 0) as number))];
      if (lucks.length > 1 && args.length === 1) throw new Error("--luck takes several only with a rules file: without one a search begins from several lists, each with its own");
      const scenario = read(args[0] as string);
      const files = listFiles();
      const scenarios = scenarioVariants(scenario);
      if (values.settle) {
        if (files.length > 0) throw new Error("--settle begins with the team's simple lists, not with a rules file: search from it afterwards, on the scenario --settle writes");
        if (scenarios.length > 0) throw new Error("--settle searches for each controlled operator apart: not with a scenario variant");
        if (values.out !== undefined && !notAnExample(values.out, "--out").endsWith(".rules.json")) throw new Error("--settle writes a scenario beside --out: give <name>.rules.json");
      }
      // Said before the search starts, and again under its report (round 72, the round-71-rules-searches report point 4).
      const notes = variantNotes(scenarios);
      for (const n of notes) process.stderr.write(`guided: ${n}\n`);
      const options: GuidedOptions = {
        ...opt("seconds", positive(values.duration, "duration")),
        toStagger: values["to-stagger"],
        ...opt("reaction", reaction),
        ...(reactions.length > 1 && { reactions }),
        ...(player ? { player } : {}),
        ...opt("screenSeeds", count(values["screen-seeds"], "screen-seeds", 2)),
        ...opt("confirmSeeds", count(values["confirm-seeds"], "confirm-seeds", 2)),
        ...opt("screenFirst", count(values["screen-first"], "screen-first", 2)),
        ...opt("checkSeeds", count(values["check-seeds"], "check-seeds", 0)),
        ...opt("verifySeeds", count(values["verify-seeds"], "verify-seeds", 0)),
        ...opt("maxSeeds", count(values["max-seeds"], "max-seeds", 2)),
        ...(also ? { also: { scenario: alsoScenario(), label: also } } : {}),
        label: args[0] as string,
        ...(objective ? { objective } : {}),
        assumptions: values.assumptions,
        delays: true,
        ...(values.out ? { out: values.out } : {}),
        // So many rounds are a quick search's; without a number it ends when there is no better list a step away.
        walk: values.rounds === undefined,
        ...(scenarios.length ? { variants: scenarios } : {}),
        ...opt("extend", count(values.extend, "extend", 1)),
        ladder: values.ladder ? Infinity : 4,
        ...opt("rounds", count(values.rounds, "rounds", 0)),
        ...opt("price", price),
        progress: (line) => process.stderr.write(line + "\n"),
      };
      const given = [scenario, ...(also ? [alsoScenario()] : [])];
      const settled = values.settle ? settle(data(), given, { ...options, luck: lucks[0] as number }, marginFor(player)) : undefined;
      const fights = settled?.fights ?? given;
      const [fight, second] = fights as readonly [TimelineScenario, TimelineScenario?];
      const written = settled && values.out ? writeSettled(settled, values.out) : undefined;
      const asked: GuidedOptions = settled ? { ...options, label: written ?? settled.words, ...(second && { also: { scenario: second, label: SECOND_START } }) } : options;
      const title = `Guided rule search: ${fight.team.map(({ operator }) => data().operators[operator]?.name ?? operator).join(", ")}${settled ? ` (${settled.words})` : ""}`;
      const simple = () => {
        const runs = new SearchRuns(data(), playSettings(data(), fight, playOptionsOf(options)).settings);
        return [...(settled ? [{ file: "the list its quick search found", list: settled.list }] : []), ...simpleStarts(data(), runs, fights, ...lucks)];
      };
      const from = files.length > 0 ? files.flatMap((one) => lucks.map((luck) => ({ file: values.luck === undefined ? one : `${one}, luck ${luck}`, list: readRuleList(one), luck }))) : simple();
      const { file, g, compared } = searchFromEach(data(), fight, from, asked, lucks.length > 1);
      let text = [...(settled ? [settled.report] : []), ...(compared ? [formatComparison(compared).join("\n")] : []), formatGuided(data(), g, compared ? `${title} (from ${file})` : title, file), ...(notes.length ? [notes.join("\n")] : [])].join("\n\n");
      if (values.out) {
        const wrote = writeGuided(data(), g, values.out, file);
        const why = [
          ...(g.verify && !g.verify.confirmed ? [`the final list wasn't better beyond twice its standard error on the ${g.verify.seeds} seeds from ${g.verify.first}`] : []),
          ...(g.checks && !g.checks.pass ? ["the final list fails the example checks more often than the input list (the Example checks lines above)"] : []),
        ];
        text += wrote === values.out ? `\n\nWrote ${values.out} (the final list${g.verify ? `, confirmed on ${g.verify.seeds} seeds from ${g.verify.first}` : ""}${g.checks ? ", the example checks no worse than the input list's" : ""}).` : `\n\nDid not write ${values.out}: ${why.join("; and ")}; it is in ${wrote} (${values.out} as it was).`;
      }
      return text;
    }
    if (values.settle) throw new Error("--settle goes with --guided");
    if (values.ladder) throw new Error("--ladder goes with --guided");
    if (values.luck !== undefined) throw new Error("--luck goes with --guided");
    for (const o of ["out", "price"] as const) if (values[o] !== undefined) throw new Error(`--${o} goes with --guided${o === "out" ? " or --format" : ""}`);
    return rulesCommand(data(), read(args[0] as string), readRuleList(args[1] as string), args[1] as string, {
      ...opt("seconds", positive(values.duration, "duration")),
      toStagger: values["to-stagger"],
      ...opt("reactionSeconds", reaction),
      ...(player ? { player } : {}),
      ...opt("seeds", positive(values.seeds, "seeds", true)),
      ...(values.compare ? { compare: { list: readRuleList(values.compare), file: values.compare } } : {}),
      ...(also && objective !== "first" ? { also: { scenario: alsoScenario(), label: also } } : {}),
      ...(values.fresh !== undefined ? { fresh: Number(values.fresh) } : {}),
      ...opt("firstSeed", positive(values["first-seed"], "first-seed", true)),
      assumptions: values.assumptions,
      byKind: values["by-kind"],
      contribution: values.contribution,
      json: values.json,
      progress: (line) => process.stderr.write(line + "\n"),
    });
  },
});
