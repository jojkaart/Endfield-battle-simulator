// Round 59 (time gates item 4, replay reading combo-press-in-stop): combo pairs whose cast lay inside another
// operator's ultimate stop. Over the development logs, each pair of an operator's consecutive combo casts
// (cooldownsview.ts cooldownPairs) with no cooldown setter between, no combo rate and not Wulfgard's (his ultimate's
// own reset): the pairs whose first or second cast the placement put inside a teammate's stop (passStops; `--kind
// any` every stop, `combo` the combo slow-downs; default `ultimate`), and the slack (second press less the replay's ready frame) were the press at
// the stop's start (first: slack + its depth into the stop; second: slack − its depth). A second made early by that
// (slack below −1 frame) speaks against the reading. Replays every log: background mode, the lock.
// Run: node scripts/with-lock.ts --name combo-in-stop --kind single node scripts/probes/timing/combo-in-stop.ts
//        [ids…] [--kind ultimate|combo|any] [--assume <id>=<r>] [--list]
//   --assume  a reading for the replay (round 59's numbers: combo-press-in-stop=cast, the cooldown from the placed start)
//   --list    a line per pair inside a stop
// Round 59 under `cast`: 906 combo pairs, 17 early (slack below −1 frame), 9 of the 17 with the first cast inside
// another operator's stop or slow-down; 32 firsts inside an ultimate stop, 5 early (0c14, 2ffa, 8f32's Endministrator,
// 543f's Kay, c4f3's Chen), each at or past its ready frame with the press at the stop's start; 41 seconds inside an
// ultimate stop, one (d7fb's Typhoeus, −0.53 s) early by it. Under `press` (the default): 13 early, 5 inside, 1 first
// (2ffa, −0.13 s).
import { loadGameData } from "@efsim/data";
import { cooldownPairs, devFixtures, passStops, placeHits } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const kind = flag("--kind") ?? "ultimate";
const assumeArg = flag("--assume");
const list = args.includes("--list");
const ids = args.filter((a) => !a.startsWith("--"));
const assume: Record<string, string> = {};
if (assumeArg) {
  const [id, r] = assumeArg.split("=");
  if (id && r) assume[id] = r;
}

const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;
const s = (f: number) => secondsOf(f).toFixed(2);
let pairs = 0;
let early = 0;
let earlyInside = 0;
const firsts: { early: boolean; line: string }[] = [];
const seconds: { v: number; line: string }[] = [];
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const rows = cooldownPairs(data, short, fx, { kinds: ["combo"], assume }).filter((p) => p.set !== undefined && !/wolfgd/.test(p.operator) && !p.setBy && !p.atRate && !p.rateAtSet?.length);
  const stops = passStops(data, fx, placeHits(data, fx)).filter((x) => kind === "any" || x.kind === kind);
  const into = (op: string, f: number) => Math.max(0, ...stops.filter((x) => x.operator !== op && x.start <= f && x.start + x.scales.length > f).map((x) => f - x.start));
  for (const p of rows) {
    pairs++;
    if (p.slack < -1) {
      early++;
      if (p.inside) earlyInside++;
    }
    const a = into(p.operator, p.first);
    const b = into(p.operator, p.second);
    if (a > 0) firsts.push({ early: p.slack < -1, line: `${short} ${name(p.operator)} ${s(p.first)}: slack ${s(p.slack)} → ${s(p.slack + a)} (in ${s(a)})` });
    if (b > 0) seconds.push({ v: p.slack - b, line: `${short} ${name(p.operator)} ${s(p.first)} → ${s(p.second)}: slack ${s(p.slack)} → ${s(p.slack - b)} (in ${s(b)})` });
  }
  process.stderr.write(`${short} ${rows.length}\n`);
}
console.log(`combo pairs: ${pairs}, early ${early} (first cast inside another's stop or slow-down: ${earlyInside})`);
console.log(`firsts inside ${kind} stops: ${firsts.length}, early ${firsts.filter((x) => x.early).length}`);
console.log(`seconds inside ${kind} stops: ${seconds.length}, made early by a press at the stop's start: ${seconds.filter((x) => x.v < -1).length}`);
if (list) {
  for (const x of firsts) console.log(`  first  ${x.line}${x.early ? "  [early]" : ""}`);
  for (const x of seconds.sort((a, b) => a.v - b.v)) console.log(`  second ${x.line}`);
}
