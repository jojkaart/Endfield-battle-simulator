// Round 48 (the round-47-combo-windows report point 1): each step of a scenario's rotation and the frame its cast
// started at this code, as one JSON line on stdout: {"starts":[frame|null,…],"error":"…"?}, null for a step after the
// first that can't start (EngineError, its message in `error`). `efsim repair <example> --against <ref>` runs it at an
// earlier commit's code (node scripts/at-commit.ts <ref> --run …) and tries each step whose start moved at its start
// there. Self-contained on purpose: at-commit copies only this file into that tree, whose own packages it imports
// (createContext, init, apply and readScenario are there at every kept commit).
// Run: node scripts/probes/timing/step-starts.ts <scenario.json> [--assume <id>=<reading>…]
import { resolve } from "node:path";
import { loadGameData } from "@efsim/data";
import { apply, createContext, EngineError, init, type TimelineScenario } from "@efsim/engine";
import { parseAssume, underAssume } from "../../../packages/cli/src/assume.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const assume = args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a] : []));
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--assume");
if (!file) throw new Error("step-starts: <scenario.json>");

const data = loadGameData();
const scenario: TimelineScenario = underAssume(readScenario(resolve(file)), parseAssume(data, assume));
const ctx = createContext(data, scenario);
let state = init(ctx);
const starts: (number | null)[] = [];
let error: string | undefined;
for (const action of scenario.rotation) {
  if (error !== undefined) {
    starts.push(null);
    continue;
  }
  try {
    const before = state.casts.length;
    state = apply(ctx, state, action);
    const cast = state.casts.slice(before).filter((c) => !c.teammate && c.operator === action.operator).at(-1);
    starts.push(cast?.frame ?? null);
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    error = e.message;
    starts.push(null);
  }
}
process.stdout.write(`${JSON.stringify({ starts, ...(error !== undefined ? { error } : {}) })}\n`);
