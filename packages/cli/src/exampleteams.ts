// The example teams and their rule lists, by listing examples/. Apart from rules.ts, which nearly every test of a rule
// list reaches: a module that lists the folder has each test that reaches it run again for any example (round 158).

import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * The example teams: every examples/<name>.rules.json with its <name>.scenario.json and <name>-zero.scenario.json beside
 * it, sorted. scripts/team-ab.ts's default teams and the example lists' tests (tests/policy-checks.test.ts,
 * tests/policy-stepping.test.ts) read this one list (round 71, the si-mimino-rossi-endmin-team report point 2: each test
 * kept its own copy, and a new team meant five hand edits; docs/design/rules.md "Adding an example team").
 */
export function exampleTeams(root = ROOT): string[] {
  const dir = join(root, "examples");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".rules.json"))
    .map((f) => f.slice(0, -".rules.json".length))
    .filter((t) => existsSync(join(dir, `${t}.scenario.json`)) && existsSync(join(dir, `${t}-zero.scenario.json`)))
    .sort();
}

/**
 * Every list of examples/ and examples/variants/ with the scenario it is played on; `precise`: for fast reactions alone. A
 * variant's scenario is the one with the longest name its own begins with (estella-si-akekuri-rossi-kit-precise: …-rossi's).
 */
export function exampleLists(root = ROOT): { readonly rules: string; readonly scenario: string; readonly precise: boolean }[] {
  const [examples, variants] = [join(root, "examples"), join(root, "examples/variants")];
  const teams = exampleTeams(root).map((team) => ({ rules: join(examples, `${team}.rules.json`), scenario: join(examples, `${team}.scenario.json`), precise: false }));
  return [...teams, ...readdirSync(variants).filter((file) => file.endsWith(".rules.json")).sort().map((file) => {
    const words = file.slice(0, -".rules.json".length).split("-");
    const named = words.map((_, i) => words.slice(0, words.length - i).join("-")).flatMap((team) => [variants, examples].map((dir) => join(dir, `${team}.scenario.json`)));
    const scenario = named.find((path) => existsSync(path));
    if (scenario === undefined) throw new Error(`${join(variants, file)}: no scenario's name begins it`);
    return { rules: join(variants, file), scenario, precise: /-precise(-stronger)?\.rules\.json$/.test(file) };
  })];
}
