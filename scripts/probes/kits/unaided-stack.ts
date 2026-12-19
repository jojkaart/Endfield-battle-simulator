// Probe (round 69, agent C; scripts/probes/README.md): a kit stack's value at each of its owner's presses in the
// unaided simulation against the log check's replay. Since round 70 (the round-69-fire-chains report points 1 and 2) a
// thin caller of the view: the stack rows are `zmdlogs unaided <fixture…> --stack <owner:stack> [--diff]`
// (packages/logs unaidedstate.ts unaidedStateRows; `--kit-buff <owner:id>` the same for a kit buff) and `--watch` is
// `zmdlogs unaided <fixture…> --trigger <owner:trigger> --list` (triggerPairs: each firing paired, an unpaired one
// classed by the other side's refusal). What only this probe gives: for each press whose made skill matches
// `--consumer <regex>` (a battle skill that spends the stack), whether its consumer hit (`--hit <regex>`) landed on
// each side, and `--element`: both sides' status events of one element in time order.
//
// Usage: node scripts/probes/kits/unaided-stack.ts <owner:stack> <fixture…> [--watch <owner:trigger>]… [--consumer <regex> --hit <regex>] [--diff]
//   e.g. node scripts/probes/kits/unaided-stack.ts chr_0016_laevat:melting_flame 012a --watch chr_0016_laevat:final_strike_absorb --consumer normal_skill --hit extra
//   --diff: only the presses whose values differ. --element <fire|…>: both sides' status events of that element
//   (inflicted, consumed, reactions, bursts) in time order.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, triggerPairLines, triggerPairs, unaidedRun, unaidedStateLines, unaidedStateRows } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const s = (f: number) => (f / FPS).toFixed(2);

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
  const [spec, ...ids] = args.filter((a) => a !== "--diff");
  if (!spec || !ids.length) {
    process.stderr.write("usage: unaided-stack.ts <owner:stack> <fixture…>\n");
    return 2;
  }
  const owner = spec.slice(0, spec.indexOf(":"));
  const data = loadGameData();
  for (const { short, fx } of devFixtures({ ids })) {
    const replay = logBuffReplay(data, fx);
    process.stdout.write(`${unaidedStateLines(data, unaidedStateRows(data, short, fx, { stack: spec }, { replay }), { diff: diffOnly }).join("\n")}\n`);
    for (const w of watch) {
      const watched = logBuffReplay(data, fx, undefined, { probe: { refusals: [w] } });
      const run = unaidedRun(data, short, fx, { replay, watchTriggers: [w] });
      const pairs = triggerPairs(short, { firings: watched.replay.triggerFirings ?? [], refusals: watched.replay.triggerRefusals ?? [] }, { firings: run.firings ?? [], refusals: run.refusals ?? [] }, w);
      process.stdout.write(`${triggerPairLines(pairs, w, { list: true }).join("\n")}\n`);
    }
    if (!(consumer && hitRe) && !element) continue;
    const run = unaidedRun(data, short, fx, { replay, landings: true });
    if (consumer && hitRe) {
      const re = new RegExp(hitRe);
      for (const p of run.presses) {
        if (p.operator !== owner || !new RegExp(consumer).test(p.skillId)) continue;
        const ck = replay.replay.made.find((m) => m.frame === p.logged && m.skillId === p.skillId);
        const checkHit = ck ? replay.replay.hits.some((h) => h.operator === owner && h.skillId === p.skillId && re.test(h.hitId ?? "") && h.frame >= p.logged && h.frame < p.logged + 400) : false;
        const simHit = p.start !== null && (run.landings ?? []).some((h) => h.operator === owner && h.skillId === (p.as ?? p.skillId) && re.test(h.hitId ?? "") && h.frame >= (p.start as number) && h.frame < (p.start as number) + 400);
        process.stdout.write(`  ${s(p.logged)} ${p.skillId.replace(`${owner}_`, "")} consumer: check ${checkHit ? "landed" : "none"}, sim ${simHit ? "landed" : "none"}\n`);
      }
    }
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
