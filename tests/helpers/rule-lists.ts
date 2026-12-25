// Rules lists of a fixed shape for tests (round 60, the round-57-teams report point 5: once the Perlica example kept
// the guided search's Corrosion setup set, two tests that used the example as "a list without a setup" broke with no
// behaviour change). A test that needs a list of a given shape (no sets, no setup, a rule missing) reads one of these;
// a test reads examples/<team>.rules.json only where it is about the example (it plays, its checks, its snapshot).
// The files under tests/helpers/rules/ are never updated with the examples.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RuleList } from "@efsim/engine";
import { readRuleList } from "../../packages/cli/src/rules.ts";

/** The fixed-shape lists: what each is (its file's description says where it came from). */
export const FIXED_RULES = {
  /** The Estella team's list without sets (the flat list it was until 2026-11-22). */
  "estella-flat": "examples/estella-si-akekuri-arcane",
  /** The Typhoeus–Perlica team's list without the Corrosion setup set round 57 added. */
  "perlica-flat": "examples/typhoeus-arcane-liino-perlica",
  /** The Kay team's list before round 57's fix: no rule for Liino's combo. */
  "kay-no-liino-combo": "examples/typhoeus-arcane-liino-kay",
  /** The Akekuri team's list of round 88: every cue the lean core has but `since`. */
  akekuri: "examples/si-mimino-rossi-akekuri",
  /** The Akekuri team's list of round 98 without its guards: presses cut their operator's own ultimate short. */
  "akekuri-unguarded": "examples/si-mimino-rossi-akekuri",
  /** The Akekuri team's two lists of round 118, the precise and the casual one: other damage than each other. */
  "akekuri-precise": "examples/si-mimino-rossi-akekuri",
  "akekuri-casual": "examples/si-mimino-rossi-akekuri",
  /** The Gilberta team's list of round 123: without the condition on Akekuri's combo a casual player cuts her ultimate short. */
  gilberta: "examples/variants/si-gilberta-rossi-akekuri",
} as const;

const DIR = join(dirname(fileURLToPath(import.meta.url)), "rules");

/** A fixed-shape list (checked against the schema), operators by name as written: resolve it with resolveRuleList. */
export function fixedRules(name: keyof typeof FIXED_RULES): RuleList {
  return readRuleList(join(DIR, `${name}.rules.json`));
}
