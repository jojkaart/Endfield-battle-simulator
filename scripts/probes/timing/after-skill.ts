// Round 149 (does Rossi's battle skill hold her too long?): what an operator does next after a skill, and on which frame
// of the skill it comes. A line per skill, path (its jumps taken) and kind of the operator's next own cast: the frames of
// the running skill on which it starts, a true lock showing as a pile there and nothing before. The lock is zmdlogs
// gates', read from its real frames, so a stop between it and the next cast moves it (a combo or an ultimate that
// outranks the skill has none). Two groups: the operator controlled at the next cast,
// and not ("by itself": the game plays a teammate's basic attacks). Of the basic attacks only those a skill brings are
// skills here (Typhoeus's in the air). Casts the log doesn't have, tails cut short and next casts without a hit of their
// own are left out.
// Run: node scripts/with-lock.ts --name after-skill --kind single node scripts/probes/timing/after-skill.ts --out <absolute
// .jsonl> [--operator <name|id>] [ids…] (a replay per development log, about 4 min for all; it prints the table too), then
// node scripts/probes/timing/after-skill.ts --from <.jsonl> [--skill <regex>] [--next basic|battle|combo|ultimate] [--list]
// without a replay. --list: each cast. The hold-outs aren't read.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, fixtureData, gateRows, logBuffReplay } from "@efsim/logs";
import { skillFrameAt } from "../../../packages/engine/src/timeline/timing.ts";
import { printHelp } from "../../usage.ts";

interface Row {
  readonly log: string;
  readonly second: number;
  readonly operator: string;
  readonly skill: string;
  readonly path: string;
  readonly next: string;
  readonly nextKind: string;
  readonly controlled: boolean;
  /** The frame of the skill the next cast starts on, and the lock's, where one holds that cast. */
  readonly frame: number;
  readonly lock: number | null;
}

function collect(out: string, operator: string | undefined, ids: readonly string[]): void {
  const newest = loadGameData();
  writeFileSync(out, "");
  for (const { short, fx } of devFixtures({ ...(operator ? { withAllOperators: [operator] } : {}), ...(ids.length ? { ids } : {}) })) {
    const data = fixtureData(newest, fx);
    const { replay } = logBuffReplay(data, fx);
    const { rows } = gateRows(data, short, fx, { replay });
    for (const [i, made] of replay.made.entries()) {
      const mine = made.cast.operator;
      const plainBasic = made.cast.kind === "basic" && ["battle", "ultimate"].every((group) => data.operators[mine]?.skillGroups[made.skillId ?? ""] !== group);
      if (!made.skillId || plainBasic || made.cast.unlogged || made.dropped?.length || (operator && mine !== operator)) continue;
      const next = replay.made.slice(i + 1).find((x) => x.cast.operator === mine);
      if (!next?.skillId || !next.cast.kind || next.cast.unlogged || !next.cast.landings.length) continue;
      const before = replay.stateAt(next.frame - 1);
      const running = before?.acting[mine];
      if (!before || !running || running.auto || running.cast !== made.index) continue;
      const skips = running.skips ?? [];
      const frame = skillFrameAt(before, mine, running, next.frame);
      const slack = rows.find((r) => r.operator === mine && r.frame === next.frame)?.lock?.slack;
      const row: Row = {
        log: short, second: +(made.frame / 30).toFixed(2), operator: mine, skill: made.skillId, path: skips.map((k) => `${k.from} to ${k.to}`).join(", ") || "no jump",
        next: next.skillId, nextKind: next.cast.kind, controlled: replay.stateAt(next.frame)?.controlled === mine, frame,
        lock: slack === undefined || next.cast.kind === "combo" || next.cast.kind === "ultimate" ? null : frame - slack,
      };
      appendFileSync(out, `${JSON.stringify(row)}\n`);
    }
    process.stderr.write(`${short}\n`);
  }
}

function report(rows: readonly Row[], list: boolean): void {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const name = `${r.skill} (${r.path}), next ${r.nextKind}, ${r.controlled ? "controlled" : "by itself"}`;
    groups.set(name, [...(groups.get(name) ?? []), r]);
  }
  for (const [name, all] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const sorted = [...all].sort((a, b) => a.frame - b.frame);
    const locks = sorted.flatMap((r) => r.lock ?? []).sort((a, b) => a - b);
    const lock = locks[Math.floor(locks.length / 2)];
    const early = sorted.filter((r) => r.lock !== null && r.frame < r.lock - 1).length;
    console.log(`${name}: ${all.length}${lock === undefined ? "" : `, the lock at ${lock}, ${early} before it`}: ${sorted.map((r) => r.frame).join(" ")}`);
    if (list) for (const r of sorted) console.log(`  ${r.log} ${r.second} s: on frame ${r.frame}${r.lock === null ? "" : ` (${r.frame - r.lock})`} ${r.next}`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const valueOf = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const taken = new Set(["--out", "--from", "--operator", "--skill", "--next"].flatMap((name) => valueOf(name) ?? []));
  const file = valueOf("--from") ?? valueOf("--out");
  if (!file) throw new Error("--out <.jsonl> (replays) or --from <.jsonl>");
  const operator = valueOf("--operator");
  if (valueOf("--out")) collect(file, operator && operatorId(loadGameData(), operator), args.filter((a) => !a.startsWith("--") && !taken.has(a)));
  const skill = new RegExp(valueOf("--skill") ?? "");
  const next = valueOf("--next");
  const rows = readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Row);
  report(rows.filter((r) => skill.test(r.skill) && (next === undefined || r.nextKind === next)), args.includes("--list"));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
