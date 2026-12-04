// scripts/zmdlogs-move.ts (round 36, the backlog-after-round-35 point 1 and the round-35-tools report point 1): one
// zmdlogs view moved into a module, on a synthetic zmdlogs.ts. The real moves are checked by the tool itself
// (`efsim zmdlogs --help` byte for byte, tsc, eslint) and by cli-ab at the commit before.
import { describe, expect, it } from "vitest";
import { movePlan, splitShared, usageCut, withModule } from "../scripts/zmdlogs-move.ts";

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

  // Round 40 (the round-36-agent-a report point 2): a branch two views share, split into one copy per view.
  it("splits a shared branch per view, `sub` folded and the other view's arms and consts dropped", () => {
    const shared = src.replace(
      '    const out = shared(arg);\n    if (sub === "b") return bView(out);\n',
      [
        '    if ((sub === "b" || sub === "c") && arg) {',
        "      const only = shared(arg);",
        "      // c's own.",
        '      if (sub === "c" && values.deep) return only;',
        '      if (args.length !== 2) throw new Error(`zmdlogs ${sub} takes one fixture${sub === "b" ? " (b)" : ""}`);',
        '      return sub === "b" ? bView(arg) : aView(arg);',
        "    }",
        "",
      ].join("\n"),
    );
    const r = splitShared(shared, "c");
    if ("problem" in r) throw new Error(r.problem);
    expect(r.split).toBe(1);
    expect(r.zmdlogs).toContain(['    if (sub === "b" && arg) {', '      if (args.length !== 2) throw new Error(`zmdlogs b takes one fixture (b)`);', "      return bView(arg);", "    }", '    if (sub === "c" && arg) {', "      const only = shared(arg);", "      // c's own.", "      if (values.deep) return only;", "      if (args.length !== 2) throw new Error(`zmdlogs c takes one fixture`);", "      return aView(arg);", "    }"].join("\n"));
    // Each view has its own branches now; one only conditional still wants an unconditional one by hand (scales).
    expect(movePlan(r.zmdlogs, "b", "b", [], false)).toEqual({ problem: expect.stringMatching(/no unconditional branch/) });
  });

  it("lists the module in zmdlogs/index.ts", () => {
    const index = 'import type { Subcommand } from "./subcommand.ts";\nimport list from "./list.ts";\n\nexport const SUBCOMMANDS: readonly Subcommand[] = [list];\n';
    expect(withModule(index, "fitBuild", "fitbuild")).toBe('import type { Subcommand } from "./subcommand.ts";\nimport list from "./list.ts";\nimport fitBuild from "./fitbuild.ts";\n\nexport const SUBCOMMANDS: readonly Subcommand[] = [list, fitBuild];\n');
  });
});
