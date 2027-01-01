// efsim slot: who fits a slot of a team (slot.ts).

import { basename, join } from "node:path";
import { zeroCompanion } from "../companion.ts";
import { command } from "../command.ts";
import { PLAYER_NAMES, readPlayer } from "../player.ts";
import { readRuleList, teamOperator } from "../rules.ts";
import { readScenario } from "../simulate.ts";
import { REACH, goOn, notPlayedLines, readRoster, slotTable } from "../slot.ts";
import { notAnExample } from "./gear-loop.ts";
import { ROOT, wholeAtLeast } from "./shared.ts";

export default command({
  name: "slot",
  usage: `  efsim slot <scenario.json> <rules.json> --slot <operator>  Who fits this operator's slot of the team? Everyone else
                                          of the roster in it whom the owner plays, with the build there, the operator as they are and
                                          nobody: each gets two guided searches from lists made of the given one and
                                          of what the others found; the operator as they are and whoever is no more
                                          than 10% behind them by then two more, from the simple lists of the team and
                                          from the best list they have. Each is played on fresh seeds; who is ahead, who is
                                          behind, and where that can't be told (docs/design/rules.md "Who fits this
                                          slot"), and where a list deals more with another controlled, told of the
                                          given one before the first search. A minute or two of one thread per operator, and two to
                                          ten more for those, on all the machine has (EFSIM_THREADS=<n>: on so many), without the
                                          lock: the whole roster takes most of an hour of one, more where many are close. A run
                                          that was stopped goes on where it was
                [--with <operator>]       Only this one (repeatable), beside the operator as they are and nobody
                [--lists <rules.json>]    Another list to start from, for the team with anyone in the slot (repeatable)
                [--player ${PLAYER_NAMES.join("|")}|<profile.json>]  As for rules (default tight)
                [--roster <file>]         The operators and their builds (default examples/roster.json)
                [--duration <s>]          The fights' length (default 300)
                [--reach <percent>]       How far behind still gets the two more searches (default ${100 * REACH}); the same command
                                          with a larger one goes on in a finished folder, with those rows alone
                [--out <folder>]          Each one's list and scenario (default scratch/slot/<rules>-<operator>-<player>;
                                          never inside examples/)
  efsim slot --go-on <folder>             The question a folder has lists of, whatever became of the files it was asked with:
                                          only who has another build in the roster now is searched again
                [--reach <percent>] [--roster <file>]  As above
`,
  options: {
    slot: { type: "string" },
    with: { type: "string", multiple: true, default: [] },
    lists: { type: "string", multiple: true, default: [] },
    player: { type: "string" },
    roster: { type: "string" },
    duration: { type: "string" },
    reach: { type: "string" },
    out: { type: "string" },
    "go-on": { type: "string" },
  },
  long: () => true,
  run: (ctx) => {
    const { values, args, data } = ctx;
    const progress = (line: string) => process.stderr.write(line + "\n");
    const reach = values.reach === undefined ? REACH : (wholeAtLeast(values.reach, "reach", 0) as number) / 100;
    const folder = values["go-on"];
    if (folder !== undefined) {
      if (args.length > 0 || values.with.length + values.lists.length > 0 || [values.slot, values.player, values.duration, values.out].some((value) => value !== undefined))
        throw new Error("--go-on <folder> has its question there: only --reach and --roster go with it");
      const { question, said } = goOn(data(), folder, readRoster(data(), values.roster ?? join(ROOT, "examples/roster.json")));
      said.forEach((line) => progress(`slot: ${line}`));
      return [slotTable(data(), question, folder, progress, reach), ...said].join("\n");
    }
    ctx.need(2);
    const [file, rulesFile] = args as [string, string];
    if (values.slot === undefined) throw new Error("--slot <operator>: whose slot of the team?");
    const scenario = readScenario(file);
    const team = scenario.team.map(({ operator }) => operator);
    const slot = teamOperator(data(), team, values.slot);
    const roster = readRoster(data(), values.roster ?? join(ROOT, "examples/roster.json"));
    const free = [...roster.keys()].filter((operator) => !team.includes(operator));
    const candidate = (one: string): string => {
      const id = free.find((operator) => operator === one || data().operators[operator]?.name.toLowerCase() === one.toLowerCase());
      if (id === undefined) throw new Error(`--with ${one}: in the team already, or not in the roster`);
      return id;
    };
    const companion = zeroCompanion(file);
    const name = [basename(rulesFile, ".rules.json"), data().operators[slot]?.name ?? slot, basename(values.player ?? "tight", ".json")].join("-").toLowerCase();
    const all = values.with.length === 0;
    const table = slotTable(
      data(),
      {
        scenario,
        second: companion === undefined ? undefined : readScenario(companion),
        list: readRuleList(rulesFile),
        lists: values.lists.map(readRuleList),
        slot,
        candidates: all ? free.filter((operator) => roster.get(operator)?.notPlayed === undefined) : [...new Set(values.with.map(candidate))],
        roster,
        player: readPlayer(values.player),
        seconds: wholeAtLeast(values.duration, "duration", 1),
      },
      values.out === undefined ? join(ROOT, "scratch/slot", name) : notAnExample(values.out, "--out"),
      progress,
      reach,
    );
    return [table, ...(all ? notPlayedLines(data(), roster) : [])].join("\n");
  },
});
