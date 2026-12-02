// The kit schema's errors in words (round 31, the round-32-control-end report point 2: one `note` on an action read
// as ~60 oneOf errors over 3,500 characters, none naming the field).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadOperatorKitFile, type KitData } from "../src/index.ts";
import { instanceWords } from "../src/schemaErrors.ts";

const kitFile = join(dirname(fileURLToPath(import.meta.url)), "../kits/operators/chr_0027_tangtang.json");
const raw = JSON.parse(readFileSync(kitFile, "utf8")) as { triggers: { do: Record<string, unknown>[]; if?: unknown }[]; buffs: Record<string, unknown>[] };

/** The loader's error for the kit with one edit (the schema is checked before the data is read). */
const errorOf = (edit: (k: typeof raw) => void): string => {
  const k = structuredClone(raw);
  edit(k);
  try {
    loadOperatorKitFile({} as KitData, "chr_0027_tangtang.json", k);
  } catch (e) {
    return (e as Error).message;
  }
  return "no error";
};

describe("kit schema errors", () => {
  it("names the field an action may not carry, at the action, with its kind", () => {
    const kind = raw.triggers[0]?.do[0]?.["kind"] as string;
    expect(errorOf((k) => ((k.triggers[0] as { do: Record<string, unknown>[] }).do[0] as Record<string, unknown>)["note"] = "x")).toBe(`kits/operators/chr_0027_tangtang.json: triggers[0].do[0] (kind ${kind}): property \`note\` isn't allowed here`);
  });

  it("lists the kinds for an unknown action kind, the keys for a predicate of no form", () => {
    const kinds = errorOf((k) => ((k.triggers[0] as { do: Record<string, unknown>[] }).do[0] as Record<string, unknown>)["kind"] = "nope");
    expect(kinds).toMatch(/triggers\[0\]\.do\[0\] \(kind nope\): `kind` must be one of .*\bapply\b.*\bendControl\b/);
    expect(kinds.length).toBeLessThan(400);
    expect(errorOf((k) => ((k.triggers[1] as { if?: unknown }).if = { alll: [] }))).toMatch(/triggers\[1\]\.if: matches none of its \d+ forms: each needs one of the keys all, any, not,/);
  });

  it("names a buff's unknown field", () => {
    expect(errorOf((k) => ((k.buffs[0] as Record<string, unknown>)["durationn"] = 3))).toBe("kits/operators/chr_0027_tangtang.json: buffs[0]: property `durationn` isn't allowed here");
    expect(instanceWords("/triggers/5/do/2")).toBe("triggers[5].do[2]");
    expect(instanceWords("")).toBe("the file");
  });
});
