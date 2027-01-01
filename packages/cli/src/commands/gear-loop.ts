// efsim gear-loop: gear and rules optimised in turn under a player profile, until they settle (gearloop.ts).

import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { command } from "../command.ts";
import { parseAssume, underAssume } from "../assume.ts";
import { gearCandidates, type GearCandidatesFile } from "../gear.ts";
import { formatGearLoop, partsInTeam, refuseTeams, writeLoopList, type OtherTeam } from "../gearloop.ts";
import { formatStarts, gearLoopFromStarts } from "../gearstarts.ts";
import { logFixtureFiles } from "@efsim/logs";
import { PLAYER_NAMES, readPlayer } from "../player.ts";
import { readRuleList, splitCase, teamCases } from "../rules.ts";
import { readScenario } from "../simulate.ts";
import { alsoScenario, keptOperators, writeGearScenario } from "./gear.ts";
import { opt, ROOT, wholeAtLeast } from "./shared.ts";

/** Refuses an output path inside examples/ (the loop's results are advice; an example changes by hand). */
export function notAnExample(path: string, option: string): string {
  const rel = relative(resolve(ROOT, "examples"), resolve(path));
  if (!rel.startsWith("..") && !rel.startsWith("/")) throw new Error(`${option} ${path}: inside examples/: the loop writes a separate file, never an example`);
  return path;
}

export default command({
  name: "gear-loop",
  usage: `  efsim gear-loop <scenario.json> <rules.json>  Gear and rules in turn under a player profile, until they settle
                                          (docs/design/gear.md "The gear loop"): each round the gear on the list
                                          (gear --rules: candidates per operator and slot from the whole game's
                                          T4 gear and the logs, a change kept beyond the noise), then the list
                                          re-searched with it (rules --guided, kept when confirmed on fresh
                                          seeds); stops when another round would change nothing or on an
                                          earlier setup; then the final setup against the start and each operator's
                                          runner-up loadouts against the chosen ones on seeds from 3001: one
                                          clear best or the tied set; and the new gear taken apart, each
                                          operator's change alone and each piece alone, as a table and as cases of
                                          a .forms file. Minutes: run it under node scripts/with-lock.ts
                [--player ${PLAYER_NAMES.join("|")}|<profile.json>]  The player model (default casual; efsim player prints them)
                [--rounds n]              Rounds at most (default 3)
                [--waiting-starts n]      A loop also from the n best lists in which the teammates' ultimates that buff
                                          the main damage dealer's wait for it, the best end kept: gear that brings
                                          ultimates ready together pays only with such a list (default 0: the given
                                          list alone; n more loops take about n times as long again)
                [--seeds k] [--passes n] [--sets n] [--generated n]  The gear ascent's (default 6, 2, 2, 4)
                [--guided-rounds n] [--confirm-seeds k] [--verify-seeds k]  The list search's
                                          (default 3, 24, 32; --guided-rounds 0: gear only)
                [--final-seeds k] [--ties n]  Seeds of the end against the start (default 128), runner-ups per operator (default 2)
                [--keep <operator>]       Don't vary this operator's gear (repeatable)
                [--also <scenario.json> | none]  The second start (default the zero-energy companion)
                [--in <scenario.json>:<rules.json>]  Another team (repeatable), in which the new gear is taken apart once
                                          more, for whoever of it is there: a piece can pay beside one operator and
                                          cost beside another
                [--gear-file <file>]      More loadouts to try (gear's --candidates format)
                [--duration s] [--to-stagger] [--assume <id>=<reading>]  As for rules; with --to-stagger gear and list
                                          together bring the Stagger to where the team hits hardest
                [--out <rules.json>]      Write the final list (never inside examples/)
                [--gear-out <scenario.json>]  Write the scenario with the chosen gear (never inside examples/)
`,
  options: {
    player: { type: "string" },
    rounds: { type: "string" },
    "waiting-starts": { type: "string" },
    seeds: { type: "string" },
    passes: { type: "string" },
    sets: { type: "string" },
    generated: { type: "string" },
    "guided-rounds": { type: "string" },
    "confirm-seeds": { type: "string" },
    "verify-seeds": { type: "string" },
    "final-seeds": { type: "string" },
    ties: { type: "string" },
    keep: { type: "string", multiple: true, default: [] },
    also: { type: "string" },
    in: { type: "string", multiple: true, default: [] },
    "gear-file": { type: "string" },
    duration: { type: "string" },
    "to-stagger": { type: "boolean", default: false },
    assume: { type: "string", multiple: true, default: [] },
    out: { type: "string" },
    "gear-out": { type: "string" },
  },
  run: async (ctx) => {
    ctx.need(2);
    const { values, args, data } = ctx;
    const [file, rulesFile] = args as [string, string];
    const out = values.out === undefined ? undefined : notAnExample(values.out, "--out");
    const gearOut = values["gear-out"] === undefined ? undefined : notAnExample(values["gear-out"], "--gear-out");
    const player = readPlayer(values.player ?? "casual");
    const whole = wholeAtLeast;
    const seconds = values.duration === undefined ? undefined : Number(values.duration);
    if (seconds !== undefined && !(seconds > 0)) throw new Error("--duration must be > 0");
    const assume = parseAssume(data(), values.assume);
    const scenario = underAssume(readScenario(file), assume);
    const alsoFile = alsoScenario(values.also, file);
    const extra = values["gear-file"] ? (JSON.parse(readFileSync(values["gear-file"], "utf8")) as GearCandidatesFile) : undefined;
    const candidates = gearCandidates(data(), scenario, { files: logFixtureFiles(ROOT), ...(extra ? { extra } : {}) });
    const teams = values.in.flatMap((arg) => {
      const pair = splitCase(arg);
      if (!pair) throw new Error(`--in ${arg}: <scenario.json>:<rules.json>`);
      return teamCases([pair], (one) => underAssume(readScenario(one), assume), values.also !== "none") as OtherTeam[];
    });
    const play = { ...(player ? { player } : {}), ...opt("seconds", seconds), toStagger: values["to-stagger"] };
    refuseTeams(data(), teams, play);
    const starts = await gearLoopFromStarts(data(), scenario, readRuleList(rulesFile), candidates, {
      ...play,
      ...opt("rounds", whole(values.rounds, "rounds", 1)),
      ...opt("waiting", whole(values["waiting-starts"], "waiting-starts", 0)),
      ...opt("finalSeeds", whole(values["final-seeds"], "final-seeds", 2)),
      ...opt("ties", whole(values.ties, "ties", 0)),
      keep: keptOperators(data(), values.keep, scenario.team.map((b) => b.operator)),
      ...(alsoFile ? { also: { scenario: underAssume(readScenario(alsoFile), assume), label: alsoFile } } : {}),
      gear: { ...opt("seeds", whole(values.seeds, "seeds", 2)), ...opt("passes", whole(values.passes, "passes", 1)), ...opt("sets", whole(values.sets, "sets", 0)), ...opt("generated", whole(values.generated, "generated", 0)) },
      guided: { ...opt("rounds", whole(values["guided-rounds"], "guided-rounds", 0)), ...opt("confirmSeeds", whole(values["confirm-seeds"], "confirm-seeds", 2)), ...opt("verifySeeds", whole(values["verify-seeds"], "verify-seeds", 0)) },
      progress: (line) => process.stderr.write(line + "\n"),
    });
    const r = starts.result;
    let text = [...formatStarts(data(), starts), formatGearLoop(data(), r, `efsim gear-loop ${rulesFile} on ${file}`, { scenario: file, rules: JSON.stringify(r.list) === JSON.stringify(r.startList) ? rulesFile : (out ?? "<the final list: --out writes it>") })].join("\n");
    for (const other of r.parts.each.length > 0 ? teams : []) text += `\n\n${partsInTeam(data(), r, other, play).join("\n")}`;
    if (out) {
      writeLoopList(data(), r, out, rulesFile);
      text += `\n\nWrote ${out} (the final list).`;
    }
    if (gearOut) {
      writeGearScenario(file, gearOut, r.team, []);
      text += `\nWrote ${gearOut} (the scenario with the chosen gear; no timeline rotation: the rules are the rotation).`;
    }
    return text;
  },
});
