// Round 37 (2026-12-03, the one-sided agent): the replay's Arts Bursts of one element on one target whose infliction
// came while an earlier burst of that element was still on its way (inflicted before the earlier one landed), and
// whether the log has both (each burst's `zmdlogs replay` line: paired, or "replay only"). Asks whether a newer
// infliction replaces a pending burst (2495 58.17 s: Kay's burst from her 54.70 s bash, held through her own
// ultimate's stop, has no logged burst): most such pairs are both logged, so no. Usage: node
// scripts/probes/onesided/overlapping-bursts.ts [ids…] (default every development log; two replays a log, about
// 15 minutes for all). Two lines a pair, a count at the end.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv[2] === "--help") {
  process.stdout.write(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n") + "\n");
  process.exit(0);
}
const ids = process.argv.length > 2 ? process.argv.slice(2) : devFixtures().map((d) => d.short);
const run = (args: string[]) => spawnSync("npm", ["run", "-s", "efsim", "--", "zmdlogs", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout.split("\n");
let [pairs, replayOnly] = [0, 0];
for (const id of ids) {
  const st = run(["statuses", id, "--inflictions"]);
  const bursts = st.flatMap((l) => {
    const m = /^\s+(\d+\.\d+)\s+(T\d+\s+)?(\S+(?: \S+)?)\s+burst (\w+) \(inflicted at (\d+\.\d+)\)/.exec(l);
    return m ? [{ t: Number(m[1]), target: m[2]?.trim() ?? "", el: m[4] as string, at: Number(m[5]), line: l.trim() }] : [];
  });
  const found = bursts.flatMap((b, i) => bursts.slice(i + 1).filter((c) => c.el === b.el && c.target === b.target && c.at < b.t && c.at > b.at).map((c) => [b, c] as const));
  if (!found.length) continue;
  const rp = run(["replay", id]);
  const lineOf = (b: (typeof bursts)[number]) => rp.find((r) => r.trim().startsWith(b.t.toFixed(2)) && r.includes(`reaction:burst ${b.el}`))?.trim() ?? `(no replay line) ${b.line}`;
  for (const [b, c] of found) {
    pairs++;
    const lines = [lineOf(b), lineOf(c)];
    if (lines.some((l) => l.includes("replay only"))) replayOnly++;
    process.stdout.write(`${id} ${b.el} first inflicted ${b.at.toFixed(2)} lands ${b.t.toFixed(2)}; second inflicted ${c.at.toFixed(2)} lands ${c.t.toFixed(2)}\n     ${lines[0]}\n     ${lines[1]}\n`);
  }
}
process.stdout.write(`${pairs} overlapping pair(s), ${replayOnly} with a replay-only burst\n`);
