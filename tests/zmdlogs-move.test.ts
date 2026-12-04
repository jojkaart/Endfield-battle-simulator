// scripts/zmdlogs-move.ts (round 36, the backlog-after-round-35 point 1 and the round-35-tools report point 1): one
// zmdlogs view moved into a module, on a synthetic zmdlogs.ts. The real moves are checked by the tool itself
// (`efsim zmdlogs --help` byte for byte, tsc, eslint) and by cli-ab at the commit before.
import { describe, expect, it } from "vitest";
import { movePlan, usageCut, withModule } from "../scripts/zmdlogs-move.ts";

const src = [
  'import { aView, bView, shared } from "@efsim/logs";',
  "",
  "export const zmdlogs = command({",
  "  name: \"zmdlogs\",",
  "  usage: `  efsim zmdlogs a <fixture>               The a view",
  "                [--deep]                  Deeper",
  "  efsim zmdlogs b <fixture>               The b view",
  "`,",
  "  options: sharedOptions({ deep: { type: \"boolean\", default: false }, event: { type: \"string\" }, all: { type: \"boolean\", default: false } }, SUBCOMMANDS),",
  "  run: async (ctx) => {",
  "    const { values, args } = ctx;",
  "    const [sub, arg] = args;",
  "    const event = values.event !== undefined ? new RegExp(values.event) : undefined;",
  "    if (sub === \"a\") {",
  "      // The a view's own comment.",
  "      const out = [];",
  "      for (const arg of args.slice(1)) out.push(aView(arg, values.deep, event));",
  "      return out.join(\"\\n\");",
  "    }",
  "    const out = shared(arg);",
  "    if (sub === \"b\") return bView(out);",
  "    return \"\";",
  "  },",
  "});",
  "",
].join("\n");

describe("scripts/zmdlogs-move.ts", () => {
  it("cuts a view's usage lines, its option lines with it", () => {
    const raw = src.slice(src.indexOf("`") + 1, src.indexOf("`,"));
    const cut = usageCut(raw, "a");
    expect("text" in cut && cut.text.split("\n").filter(Boolean)).toEqual(["  efsim zmdlogs a <fixture>               The a view", "                [--deep]                  Deeper"]);
  });

  it("moves a branch with its comment and the helpers before it, never a const after it or one it declares (round 36: screen)", () => {
    const plan = movePlan(src, "a", "a", [], false);
    if ("problem" in plan) throw new Error(plan.problem);
    // `event` is read before the branch: copied, and moved out of zmdlogs.ts, whose run no longer reads it.
    expect(plan.module).toContain("const event = values.event !== undefined ? new RegExp(values.event) : undefined;");
    expect(plan.zmdlogs).not.toContain("const event =");
    // The branch's own `out` and `arg` shadow the run's: neither `const out = shared(arg)` nor `const [arg] = args` goes along.
    expect(plan.module).not.toContain("shared(");
    expect(plan.module).not.toContain("const [arg]");
    expect(plan.module).toContain("// The a view's own comment.");
    expect(plan.module).toContain("for (const arg of args)");
    // --deep only a reads: the module's own; zmdlogs.ts keeps b's branch and its import.
    expect(plan.module).toMatch(/options: \{ deep: \{ type: "boolean", default: false \}/);
    expect(plan.zmdlogs).toContain('if (sub === "b") return bView(out);');
    expect(plan.zmdlogs).not.toContain("aView");
  });

  it("lists the module in zmdlogs/index.ts", () => {
    const index = 'import type { Subcommand } from "./subcommand.ts";\nimport list from "./list.ts";\n\nexport const SUBCOMMANDS: readonly Subcommand[] = [list];\n';
    expect(withModule(index, "fitBuild", "fitbuild")).toBe('import type { Subcommand } from "./subcommand.ts";\nimport list from "./list.ts";\nimport fitBuild from "./fitbuild.ts";\n\nexport const SUBCOMMANDS: readonly Subcommand[] = [list, fitBuild];\n');
  });
});
