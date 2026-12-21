// Probe (scripts/probes/README.md): round 77 (2026-12-21, the owner's question: is the Endministrator's Crush worth
// pressing in the Si team, or does Rossi's battle skill out-damage it even at 4 Vulnerable stacks?). One press's value on
// a rule run's states: at each press of one operator's button in a list's runs, the state before it forked, a skill
// pressed there (or nothing), advanced `--horizon` seconds with no other press; the press's marginal damage (with −
// without), its mean ± se over the presses, and the team SP it left spent at the horizon (below its cost where the
// pool's cap would have wasted regeneration, or a refund came back). A press's `@n` sets the enemy's Vulnerable stacks
// on both its forks first (0: none): Crush at a stack count on the states where Rossi pressed (round 77, the owner
// gear's example list, the 195 presses on Vulnerable of seeds 1001–1008: Rossi 122,459 ± 4,460 with her Wolven
// Ambrage, 34,054 ± 3,043 without; Crush at 1–4 stacks 86,670 / 116,125 / 147,368 / 179,586).
//
// Usage: node scripts/probes/planning/press-value.ts <scenario.json> <rules.json> --at <operator>:<button> [--press <operator>:<button>[@n],…] [--seeds n] [--horizon s]
//   --at          the presses whose states are read (button: battle, combo, ultimate), e.g. Rossi:battle; only those
//                 on an enemy with Vulnerable
//   --press       the presses valued there, each on every state (default: the --at press itself); `@n`: the enemy's
//                 Vulnerable stacks set to n first, e.g. Rossi:battle,Rossi:battle@0,Endministrator:battle@4
//   --seeds       rule runs from seed 1001 (default 8)
//   --horizon     seconds after the press (default 27: Rossi's bleed's 25 s and its last tick)
//   Heavy (four advances of `--horizon` per press and case): under `node scripts/with-lock.ts --kind single`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { advance, apply, FPS, framesOf, landedHits, landedTotal, playRules, replayStates, rulesScenario, type GameData, type TimelineContext, type TimelineState } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { printHelp } from "../../usage.ts";

const BUTTONS: Readonly<Record<string, string>> = { battle: "normal_skill", combo: "combo_skill", ultimate: "ultimate_skill" };

/** An `<operator>:<button>` press as the team member's id (by name or id: the Endministrator's two ids) and its button's skill suffix. */
export function pressOf(data: GameData, team: readonly string[], spec: string): { readonly operator: string; readonly suffix: string } {
  const [name, button] = spec.split(":");
  const suffix = BUTTONS[button ?? ""];
  if (!name || !suffix) throw new Error(`${spec}: <operator>:<battle|combo|ultimate>`);
  const operator = team.find((id) => id === name || data.operators[id]?.name.toLowerCase() === name.toLowerCase());
  if (!operator) throw new Error(`${spec}: no operator of the team (${team.map((id) => data.operators[id]?.name ?? id).join(", ")})`);
  return { operator, suffix };
}

/** The total damage at `until` after pressing `skill` (or nothing) on `before` at `frame`, and the team SP then; null: it can't start. */
export function forkTotal(ctx: TimelineContext, before: TimelineState, frame: number, press: { readonly operator: string; readonly skill: string } | null, until: number): { readonly damage: number; readonly sp: number } | null {
  let st = before;
  if (press) {
    try {
      st = apply(ctx, before, { operator: press.operator, skill: press.skill, at: frame });
    } catch {
      return null;
    }
  }
  const end = advance(ctx, st, until);
  return { damage: landedTotal(landedHits(end)), sp: end.sp };
}

function main(argv: readonly string[]): void {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { at: { type: "string" }, press: { type: "string" }, seeds: { type: "string" }, horizon: { type: "string" } } });
  const [scenarioFile, rulesFile] = positionals;
  if (!scenarioFile || !rulesFile || !values.at) throw new Error("<scenario.json> <rules.json> --at <operator>:<button> (--help)");
  const data = loadGameData();
  const base = rulesScenario(data, readScenario(scenarioFile));
  const rules = readRules(rulesFile, data, base.team);
  const team = base.team.map((m) => m.operator);
  const at = pressOf(data, team, values.at);
  const horizon = framesOf(Number(values.horizon ?? 27));
  const cases = (values.press ?? values.at).split(",").map((spec) => {
    const [press, v] = spec.split("@");
    return { spec, p: pressOf(data, team, press as string), v: v === undefined ? null : Number(v), n: 0, sum: 0, sq: 0, sp: 0 };
  });
  for (let seed = 1001; seed < 1001 + Number(values.seeds ?? 8); seed++) {
    const sc = { ...base, options: { ...base.options, seed } };
    const run = playRules(data, sc, rules, { seed });
    const states = replayStates(data, { ...sc, rotation: run.rotation });
    for (const p of states.presses) {
      if (p.action.operator !== at.operator || !p.action.skill.endsWith(at.suffix) || !p.before.enemy.vulnerable?.stacks) continue;
      const frame = p.after.frame;
      for (const c of cases) {
        const v = c.v;
        const before: TimelineState = v === null ? p.before : { ...p.before, enemy: { ...p.before.enemy, vulnerable: v === 0 ? null : { ...(p.before.enemy.vulnerable ?? {}), stacks: v, expiresAt: Math.max(p.before.enemy.vulnerable?.expiresAt ?? 0, frame + framesOf(20)) } } };
        const skill = `${c.p.operator}_${c.p.suffix}`;
        const zero = forkTotal(states.ctx, before, frame, null, frame + horizon);
        const one = forkTotal(states.ctx, before, frame, { operator: c.p.operator, skill }, frame + horizon);
        if (!zero || !one) continue;
        const d = one.damage - zero.damage;
        c.n++;
        c.sum += d;
        c.sq += d * d;
        c.sp += zero.sp - one.sp;
      }
    }
  }
  console.log(`${values.press ?? values.at} on the states of ${values.at}'s presses (${rulesFile}, seeds from 1001): the press's damage over ${horizon / FPS} s with nothing else pressed (mean ± se), the team SP it left spent then`);
  for (const c of cases) {
    const mean = c.sum / c.n;
    const se = Math.sqrt(Math.max(0, c.sq / c.n - mean * mean) / c.n);
    console.log(`  ${c.spec.padEnd(26)} ${(c.v === null ? "Vulnerable as it was" : `Vulnerable ${c.v}`).padEnd(20)}  n ${String(c.n).padStart(4)}  ${mean.toFixed(0).padStart(8)} ± ${se.toFixed(0).padStart(5)}  SP ${(c.sp / c.n).toFixed(1)}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
