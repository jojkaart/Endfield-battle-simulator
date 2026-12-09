// Probe (round 69, agent C; scripts/probes/README.md): a kit stack's value at each of its owner's presses in the
// unaided simulation (packages/logs unaided.ts unaidedRun `stacks`) against the log check's replay (`zmdlogs stack`,
// stackview.ts stackAtCasts), side by side by logged frame, with the watched kit triggers' firings and refusals in the
// simulation (`--watch owner:trigger`, TimelineScenario.watchTriggers) and, for each press whose made skill matches
// `--consumer <regex>` (a battle skill that spends the stack), whether its consumer hit landed on each side.
//
// Usage: node scripts/probes/kits/unaided-stack.ts <owner:stack> <fixture…> [--watch <owner:trigger>]… [--consumer <regex> --hit <regex>] [--diff]
//   e.g. node scripts/probes/kits/unaided-stack.ts chr_0016_laevat:melting_flame 012a --watch chr_0016_laevat:final_strike_absorb --consumer normal_skill --hit extra
//   --diff: only the presses whose values differ (and the consumer lines). --element <fire|…>: both sides' status
//   events of that element (inflicted, consumed, reactions, bursts) in time order. --all-refusals: a watched trigger's
//   refusals for its `by` too (left out by default: a teammate's hit, not the controlled operator's).
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, stackAtCasts, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const s = (f: number) => (f / FPS).toFixed(2);

/** A press row's words: the check's value before → the simulation's. */
export function pairWords(check: number | null | undefined, sim: number | null | undefined): string {
  const v = (x: number | null | undefined) => (x === undefined ? "-" : x === null ? "unset" : String(x));
  return `check ${v(check)}  sim ${v(sim)}${check !== undefined && sim !== undefined && check !== sim ? "  DIFF" : ""}`;
}

function main(argv: readonly string[]): number {
  const args = [...argv];
  const take = (flag: string): string[] => {
    const out: string[] = [];
    for (let i = args.indexOf(flag); i >= 0; i = args.indexOf(flag)) {
      out.push(args[i + 1] as string);
      args.splice(i, 2);
    }
    return out;
  };
  const watch = take("--watch");
  const consumer = take("--consumer")[0];
  const hitRe = take("--hit")[0];
  const element = take("--element")[0];
  const diffOnly = args.includes("--diff");
  const allRefusals = args.includes("--all-refusals");
  const [spec, ...ids] = args.filter((a) => a !== "--diff" && a !== "--all-refusals");
  if (!spec || !ids.length) {
    process.stderr.write("usage: unaided-stack.ts <owner:stack> <fixture…>\n");
    return 2;
  }
  const [owner, stack] = spec.split(":") as [string, string];
  const data = loadGameData();
  for (const { short, fx } of devFixtures({ ids })) {
    const replay = logBuffReplay(data, fx);
    const check = stackAtCasts(data, fx, owner, stack);
    const run = unaidedRun(data, short, fx, { replay, stacks: [spec], watchTriggers: watch, landings: !!consumer || !!element });
    const simAt = new Map((run.stackAt ?? []).map((x) => [x.press, x]));
    process.stdout.write(`${short}:\n`);
    const checkByFrame = new Map(check.filter((c) => c.operator === owner).map((c) => [Math.round((c.t * FPS) / 1000), c]));
    run.presses.forEach((p, i) => {
      if (p.operator !== owner) return;
      const c = checkByFrame.get(p.logged);
      const sim = simAt.get(i);
      const line = pairWords(c?.before, sim ? sim.values[spec] : undefined);
      let extra = "";
      if (consumer && hitRe && new RegExp(consumer).test(p.skillId)) {
        const re = new RegExp(hitRe);
        const ck = replay.replay.made.find((m) => m.frame === p.logged && m.skillId === p.skillId);
        const checkHit = ck ? replay.replay.hits.some((h) => h.operator === owner && h.skillId === p.skillId && re.test(h.hitId ?? "") && h.frame >= p.logged && h.frame < p.logged + 400) : false;
        const simHit = p.start !== null && (run.landings ?? []).some((h) => h.operator === owner && h.skillId === (p.as ?? p.skillId) && re.test(h.hitId ?? "") && h.frame >= (p.start as number) && h.frame < (p.start as number) + 400);
        extra = `  consumer: check ${checkHit ? "landed" : "none"}, sim ${simHit ? "landed" : "none"}`;
      }
      if (diffOnly && !line.includes("DIFF") && !extra) return;
      process.stdout.write(`  ${s(p.logged)} → ${p.start === null ? "dropped" : s(p.start)}  ${p.skillId.replace(`${owner}_`, "")}${p.as ? ` as ${p.as.replace(`${owner}_`, "")}` : ""}${p.gate ? ` [${p.gate}]` : ""}  ${line}${extra}${c?.changes.length ? `  check: ${c.changes.join("; ")}` : ""}\n`);
    });
    for (const f of run.firings ?? []) process.stdout.write(`  sim FIRED ${s(f.frame)} ${f.owner}:${f.trigger} on ${f.event}\n`);
    for (const r of run.refusals ?? []) if (allRefusals || r.reason !== "by") process.stdout.write(`  sim REFUSED ${s(r.frame)} ${r.owner}:${r.trigger} on ${r.event}: ${r.reason}${r.detail ? ` ${r.detail}` : ""}\n`);
    if (element) {
      const name = (op: string) => data.operators[op]?.name ?? op;
      const rows = [
        ...replay.replay.reactions.map((r) => ({ side: "check", r })),
        ...(run.reactions ?? []).map((r) => ({ side: "sim  ", r })),
      ].filter(({ r }) => "element" in r && r.element === element).sort((a, b) => a.r.frame - b.r.frame || a.side.localeCompare(b.side));
      for (const { side, r } of rows) {
        const stacks = "stacks" in r ? ` stacks ${r.stacks}` : "";
        const status = r.kind === "reaction" ? ` ${r.status}${r.consumed === null ? " forced" : ""} level ${r.level}` : "";
        process.stdout.write(`  ${side} ${s(r.frame)} ${r.kind}${status} by ${name(r.operator)}${stacks}\n`);
      }
    }
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
