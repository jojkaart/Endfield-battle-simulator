// `efsim zmdlogs resources`: per operator over development logs, whether the replay's own SP and ultimate energy allow
// the logged casts, and the least gain over the presses that bounds a gain from above (round 43, resources;
// packages/logs/src/resourcesview.ts). Round 44 (the round-43-resources report point 3): each log's record is read
// from measure's kept answers where it has one at this code and readings (packages/cli/src/measured.ts), the rest
// replayed. Round 46 (the round-45-resources report point 3): --by-stage tabulates the first ultimates by stage kind,
// and each --json line names its fight's stage (FightStage).

import { devFixtures, fightStage, resourceRecord, resourcesView, stageFirstsLines, stageSpLines } from "@efsim/logs";
import { measuredRecords, replaysLeft } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs resources takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs resources: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

export default subcommand({
  name: "resources",
  replaying: true,
  usage: `  efsim zmdlogs resources <fixture…|--all>  Per operator: the logged casts the replay's team SP couldn't pay
                                          (TOPUP) by caster and skill kind, and the SP income by source; each made
                                          ultimate's energy gain since the operator's previous one against its cost
                                          (later ones short, by how much; the least and median gain/cost: an upper
                                          bound on a gain; first ultimates apart), the short presses with their gain
                                          by source, energy SKIPs, casts against the kit's state (seconds per log;
                                          a log measure kept the record of at this code and readings is read from
                                          its answers: after \`npm run measure\`, --all takes seconds)
                [--operator <op>] [--top n] [--json] [--fresh]  Only these operators / list n short presses (20) /
                                          each fight's record as a JSON line (ResourceRecord: TOPUP casts, SP
                                          income, ultimates, SKIPs, forced casts; and \`stage\`: its stage, the
                                          stage's kind and the start energy the data gives it), for a tabulation
                                          without another replay / replay every log, measure's kept records unread
                [--by-stage]                      The first ultimates by stage kind (DungeonTable dungeonCategory)
                                          and stage: fights, first ultimates, those short at a start at 0 and
                                          under 5% of the cost, the start energy the data gives the stage
                                          (GameData.stageEnergy): which stages start full; then the TOPUP casts by
                                          stage kind and stage (fights with one, casts, SP, and whether the team's
                                          SP went past its cap before the first): a stage's SP start
                [--kept-from <ref>]               The records measure kept at that commit's code (\`npm run measure
                                          -- --at <ref>\` keeps them), nothing replayed: the logs it lacks are left
                                          out, counted on stderr
`,
  options: {
    top: { type: "string" },
    json: { type: "boolean", default: false },
    "by-stage": { type: "boolean", default: false },
    fresh: { type: "boolean", default: false },
    "kept-from": { type: "string" },
  },
  replays: async ({ values, args, assume, operators, selection }) => replaysLeft("resources", selected(args, selection.all === true, operators).map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] }),
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const top = values.top !== undefined ? Number(values.top) : undefined;
    if (top !== undefined && !(Number.isInteger(top) && top >= 0)) throw new Error("--top takes a count");
    const all = selected(args, selection.all === true, operators);
    const { kept, line } = measuredRecords("resources", all.map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] });
    if (line) progress(line);
    // With --kept-from a log that commit's code kept no record for is left out (keptLine says how many).
    const logs = values["kept-from"] !== undefined ? all.filter((d) => kept.has(d.file)) : all;
    const left = logs.filter((d) => !kept.has(d.file)).length;
    if (selection.all && left) progress(`zmdlogs resources --all: ${left} logs, a replay each (seconds): run it in the background with its output to a file`);
    let n = 0;
    const records = logs.map(({ file, short, fx }) => {
      const k = kept.get(file);
      if (k) return k;
      progress(`resources: ${short} (${++n}/${left})`);
      return resourceRecord(data(), short, fx, { assume });
    });
    // The fight's stage beside its record (fightStage: the fixture's, never fitted), for the JSON lines and --by-stage.
    const stages = new Map(logs.map(({ short, fx }) => [short, fightStage(data(), fx)] as const));
    if (values.json) return records.map((r) => JSON.stringify({ ...r, stage: stages.get(r.log) })).join("\n");
    if (values["by-stage"]) return [...stageFirstsLines(records, stages, { operators }), "", ...stageSpLines(records, stages, { operators })].join("\n");
    return resourcesView(data(), records, { operators, ...(top !== undefined ? { top } : {}) });
  },
});
