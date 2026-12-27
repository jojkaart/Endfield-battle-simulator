// efsim: Endfield battle simulator command line. The entry is main.ts, which runs the checkout check (checkout.ts)
// before this module and its imports are linked. Each command is a module under commands/ (its usage lines, options
// and run; registered in commands/index.ts); this file finds the command, parses the arguments with its options
// (command.ts commandOptions: names are per command), prints the usage text and dispatches.

import { parseArgs } from "node:util";
import { loadGameData, withKitFiles } from "@efsim/data";
import { CommandDone, commandHelp, commandName, commandOptions, nearestNames, needRefusal, optionOwners, subcommandOptions, subcommandsWith, trackReads, unreadOptions, usageText, withDeclaredNegatives, type CommandContext } from "./command.ts";
import { COMMANDS } from "./commands/index.ts";
import { GLOBAL_NOTES, GLOBAL_OPTIONS } from "./commands/shared.ts";

const USAGE = usageText(COMMANDS, GLOBAL_NOTES);
/** The command under way, if one that says how it ended (Command.long). */
let longRun: string | undefined;

async function main(argv: string[]): Promise<number> {
  const name = commandName(argv, GLOBAL_OPTIONS);
  const cmd = COMMANDS.find((c) => c.name === name);
  if (name !== undefined && !cmd) throw new Error(`unknown command ${name}\n\n${USAGE}`);
  let parsed: ReturnType<typeof parseArgs<{ args: string[]; allowPositionals: true; allowNegative: true; options: typeof GLOBAL_OPTIONS; tokens: true }>>;
  // The subcommand named after the command's name (`efsim zmdlogs hits …`): its own options join the parse.
  const sub = cmd ? commandName(argv.slice(argv.indexOf(cmd.name) + 1), {}) : undefined;
  const options = cmd ? commandOptions(cmd, GLOBAL_OPTIONS, sub) : GLOBAL_OPTIONS;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, allowNegative: true, options, tokens: true }) as typeof parsed;
  } catch (e) {
    // An option the command doesn't declare (names are per command): say whose it is, if another command's.
    const m = e instanceof Error ? /Unknown option '--?([^']+)'/.exec(e.message) : null;
    if (!m) throw e;
    const given = m[1] as string;
    const owners = optionOwners(COMMANDS, given).filter((o) => o !== `${name} ${sub}`);
    // The nearest names (round 30, the round-31 Tangtang report point 3): the subcommand's own first (its usage
    // lines' options), then the command's.
    const own = cmd && sub ? subcommandOptions(cmd, sub).filter((o) => o in options) : [];
    const near = [...new Set([...nearestNames(given, own, 3), ...nearestNames(given, Object.keys(options))])].slice(0, 4);
    const help = cmd ? `efsim ${cmd.name}${sub && own.length ? ` ${sub}` : ""} --help lists its options` : "efsim --help lists each command's";
    throw new Error(`${name ?? "efsim"} has no option --${given}${owners.length ? ` (${owners.join(", ")} ${owners.length === 1 ? "has" : "have"} one)` : ""}${near.length ? `; did you mean ${near.map((n) => `--${n}`).join(", ")}?` : ";"} ${help}`, { cause: e });
  }
  const { positionals, tokens } = parsed;
  // `--no-cache` and the like: the declared no- option, not allowNegative's negation of an undeclared one.
  const values = withDeclaredNegatives(parsed.values, tokens, options);
  const [command, ...args] = positionals;
  if (values["help"] && command && cmd) {
    // One command's lines, or one subcommand's (`efsim zmdlogs hits --help`; round 30, the round-31 Tangtang report point 3).
    process.stdout.write(commandHelp(cmd, args[0]));
    return 0;
  }
  if (values["help"] || !command || !cmd) {
    process.stdout.write(USAGE);
    return command || values["help"] ? 0 : 1;
  }
  // Each command checks its own options' values (calc and compare: calcOptions); names are per command.
  // Loaded on first use, after the arguments and input files are checked (a mistake is reported without the load's wait).
  // --kit: what-if kit files in place of the operators' own (withKitFiles).
  const kits = values["kit"] as string[];
  let loaded: ReturnType<typeof loadGameData> | undefined;
  const tracked = trackReads(values);
  const ctx: CommandContext<Record<string, unknown>> = {
    command,
    args,
    values: tracked.values,
    data: () => {
      // with-lock.ts optionProblem: a run up to here before the job queues, so a wrong option fails then.
      if (process.env["EFSIM_CHECK_ONLY"] === "1") throw new CommandDone(0);
      return (loaded ??= withKitFiles(loadGameData(), kits));
    },
    usage: USAGE,
    need: (n, opts) => {
      const refused = needRefusal(command, args.length, n, opts);
      if (refused) throw new Error(`${refused}\n\n${USAGE}`);
    },
  };
  if (cmd.long?.(values)) longRun = command;
  const text = await cmd.run(ctx);
  process.stdout.write(text + "\n");
  // On stderr, after the output: stdout stays the command's own (JSON a pipe reads). What was asked for wasn't done, so the run fails.
  const unread = unreadOptions(tokens, tracked.read, GLOBAL_OPTIONS);
  if (unread.length === 0) return 0;
  const [first] = args;
  const named = subcommandsWith(cmd).includes(first as string) ? `${command} ${first}` : command;
  // A subcommand's: which subcommands take it, from the usage lines (round 30).
  const takers = (n: string) => {
    const subs = named === command ? [] : subcommandsWith(cmd, n).filter((x) => x !== first);
    return subs.length ? ` (${subs.slice(0, 6).map((x) => `${command} ${x}`).join(", ")}${subs.length > 6 ? ", …" : ""} take${subs.length === 1 ? "s" : ""} it)` : "";
  };
  process.stderr.write(`efsim: ${named} never read ${unread.map((n) => `--${n}${takers(n)}`).join(", ")}, so what stands above was worked out without it; efsim ${named} --help says what it goes with\n`);
  return 1;
}

main(process.argv.slice(2)).catch((error: unknown) => {
  if (error instanceof CommandDone) return error.code;
  process.stderr.write(`efsim: ${error instanceof Error ? error.message : String(error)}\n`);
  return 1;
}).then((code) => {
  process.exitCode = code;
  if (longRun) process.stderr.write(`EFSIM-DONE ${longRun} ${code === 0 ? "pass" : "fail"}\n`);
});
