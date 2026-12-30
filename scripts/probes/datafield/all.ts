// Round 164: play.ts over every rotation, in parallel: node scripts/probes/datafield/all.ts <out base> [workers] [play.ts options]
// (four workers and --one: about 5 to 9 min; run it in the background). Writes <out base>.jsonl; report.ts reads it. The options
// go on to every play.ts: --one, --best, --charged, --teammates, --fast, --touch, --hold (its --help; --best --hold: about 12 min).
//
// The list is datafield.cc's own and never committed (docs/data-sources.md): one GET of https://api.datafield.cc/v1/teams
// saved as scratch/datafield/teams.json, or wherever EFSIM_DATAFIELD says (an absolute path; a worktree names the main
// checkout's). Its totals are computed in its authors' sheets, not measured in the game: a difference is a lead, never a proof.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";
if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
const [base, workers = "4", ...rest] = process.argv.slice(2) as [string, string?, ...string[]];
const n = Number(workers);
const codes = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done) => spawn(process.execPath, ["scripts/probes/datafield/play.ts", String(i), String(n), `${base}-${i}.jsonl`, ...rest], { stdio: "inherit" }).on("exit", done))));
const rows = Array.from({ length: n }, (_, i) => readFileSync(`${base}-${i}.jsonl`, "utf8")).join("");
writeFileSync(`${base}.jsonl`, rows);
console.log(`EFSIM-DONE datafield ${codes.every((c) => c === 0) ? "pass" : "fail"} ${rows.split("\n").length - 1} teams`);
