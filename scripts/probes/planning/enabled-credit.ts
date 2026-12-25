// Would the contribution report's credit come nearer to the average gain by joining if an operator were given the damage
// an effect of theirs made possible for the others (round 131)? For each effect that effects-off.ts switched off, what the
// others lost of their credit on hits that weren't the operator's goes to the operator, whole or by half, and the
// distance from joining is told before and after, by team and over all of them. "recorded" begins with the recorded
// joining, which shares raised damage as joining does: what is left there is what the report doesn't see.
//
// Usage: node scripts/probes/planning/enabled-credit.ts <joining.ts's output> <folder with effects-off.ts --search's
//          output for each of its teams, named <n>-….txt in the same order>
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "../../usage.ts";

const EFFECTS = ["statuses", "lights", "stagger", "sp", "heals"] as const;

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const distance = (xs: readonly number[]) => Math.sqrt(sum(xs.map((x) => x * x)) / xs.length);

/** By who has the effect, then by who loses without it: the credit on others' hits, points of the team's damage. */
function enabledBy(effects: string, team: readonly string[], effect: string): number[][] {
  const lost = team.map(() => team.map(() => 0));
  for (const line of effects.split("\n")) {
    const [who, what, , , , , whose] = line.split(" | ");
    // The row of the list searched again comes after the unchanged list's, and counts.
    if (who === undefined || whose === undefined || (what !== effect && what !== `${effect}, searched again`)) continue;
    const row = lost[team.indexOf(who)] as number[];
    for (const one of whose.split(", ")) {
      const cut = one.lastIndexOf(" ");
      row[team.indexOf(one.slice(0, cut))] = Math.max(0, -Number(one.slice(cut)));
    }
  }
  return lost;
}

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const [joiningFile, folder] = process.argv.slice(2);
  if (joiningFile === undefined || folder === undefined) throw new Error("joining.ts's output and the effects' folder; --help says the rest");
  const files = readdirSync(folder).sort();
  const teams = readFileSync(joiningFile, "utf8").split("\n\n").map((x) => x.trim()).filter((x) => x.startsWith("examples/"));
  const off = new Map<string, number[]>();
  teams.forEach((text, i) => {
    const [title = "", , ...lines] = text.split("\n");
    const rows = lines.slice(0, 4).map((line) => line.split(" | "));
    const team = rows.map(([name]) => name as string);
    const column = (n: number) => rows.map((row) => Number(row[n]));
    const [credited, recorded, joining] = [column(2), column(4), column(5)];
    const effects = readFileSync(join(folder, files[i] as string), "utf8");
    if (!effects.startsWith(title.split(",")[0] as string)) throw new Error(`${files[i]} is of another team than ${title}`);
    const variants = new Map<string, readonly number[]>([["the credit", credited], ["recorded joining", recorded]]);
    for (const effect of EFFECTS) {
      const lost = enabledBy(effects, team, effect);
      const moved = team.map((_, k) => sum(lost[k] as number[]) - sum(lost.map((row) => row[k] as number)));
      for (const part of [0.5, 1]) variants.set(`credit + ${effect}, ${part === 1 ? "whole" : "half"}`, credited.map((x, k) => x + part * (moved[k] as number)));
      variants.set(`recorded + ${effect}, half`, recorded.map((x, k) => x + (moved[k] as number) / 2));
    }
    console.log(`\n${title}\n  ${team.join(", ")}: by joining ${joining.join(" ")}`);
    for (const [what, xs] of variants) {
      const its = xs.map((x, k) => x - (joining[k] as number));
      off.set(what, [...(off.get(what) ?? []), ...its]);
      console.log(`  ${what.padEnd(26)} ${xs.map((x) => x.toFixed(1)).join(" ")} | ${distance(its).toFixed(1)} off`);
    }
  });
  console.log("\nroot mean square distance from joining, points: all teams | without each of them in turn");
  for (const [what, xs] of off) {
    const without = teams.map((_, i) => distance(xs.filter((_x, k) => Math.floor(k / 4) !== i)).toFixed(1));
    console.log(`  ${what.padEnd(26)} ${distance(xs).toFixed(1)} | ${without.join(" ")}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
