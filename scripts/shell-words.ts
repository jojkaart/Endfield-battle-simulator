// A shell command line's words, without a shell: what bench.ts reads a command's files from (with-lock.ts commandFiles)
// and with-lock --each its commands from (round 84). A library, no command of its own.

const TOKEN = /(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\;&|<>()])+/g;
const QUOTED = /"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g;

/** The words, their quotes off; operators (`&&`, `|`, `>`) are left out. */
export function commandWords(command: string): string[] {
  return [...command.matchAll(TOKEN)].map((m) => m[0].replace(QUOTED, (_, d?: string, s?: string, c?: string) => (d !== undefined ? d.replace(/\\(["\\$`])/g, "$1") : (s ?? c ?? ""))));
}

/** Whether the command starts a job behind the shell's back (`a &`, `a & b`): an `&` outside quotes and comments that is neither `&&` nor part of a redirection. */
export function startsJob(command: string): boolean {
  return /(?<![&<>|])&(?![&>])/.test(command.replace(TOKEN, (word) => (word.startsWith("#") ? "#" : "w")).replace(/(?<=^|\s)#.*/g, ""));
}

/** The first shell operator or unclosed quote outside the words, or undefined: a line with one needs a shell. */
export function shellOperator(command: string): string | undefined {
  return /\S+/.exec(command.replace(TOKEN, " "))?.[0];
}
