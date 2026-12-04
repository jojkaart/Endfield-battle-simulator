// `efsim zmdlogs check`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { checkReport, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const check = subcommand({
  name: "check",
  replaying: true,
  usage: `  efsim zmdlogs check <fixture.json>      Predict every logged hit and compare (kit buffs from the
                                          replay of the logged casts; where it and the log disagree;
                                          whether it verifies the fixture, matches per operator as
                                          plain / assumed / log-listing fallback, and their strength)
                [--log-buffs]             Kit buffs as the log lists them instead (the check before 2026-10-22)
                [--simulate]              Simulate the logged casts instead and compare each hit with its landing
                                          (crits, enemy HP and effects no kit models from the log)
                [--assume <id>=<reading>] Replay under another reading of a kit's or the engine's open assumption
                                          (e.g. control-immunity=bosses; repeatable; scripts/measure.ts --assume for
                                          every log)
`,
  options: { "log-buffs": { type: "boolean", default: false }, simulate: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, usage }) => {
    const [arg] = args;
    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    if (args.length !== 1 || !arg) throw new Error(refusal);
    const fx = readDevFixture(arg);
    return checkReport(data(), fx, { logBuffs: values["log-buffs"], simulate: values.simulate, assume });
  },
});

export default check;
