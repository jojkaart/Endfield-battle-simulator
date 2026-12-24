// scripts/kit-edit.ts (round 32, round 31's own report point 2): structural edits of a hand-formatted kit file that
// write back only the changed node's lines, in the file's own style (inline where it was inline).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { editAll, editText, expandPath, expanded, inline, isPattern, parseEditSpec, parsePath, parseSpans } from "../scripts/kit-edit.ts";
import { kitEditsAt } from "../scripts/tried.ts";
import { diskCommit } from "./helpers/disk.ts";
import { ROOT } from "./logverdicts.ts";

const KIT = `{
  "operator": "x",
  "triggers": [
    {
      "id": "a",
      "on": { "event": "hit", "kinds": ["combo"] },
      "actions": [
        { "apply": "b", "reading": { "assumption": "r", "reading": "one" } },
        {
          "apply": "c",
          "note": "long"
        }
      ]
    },
    {
      "id": "d",
      "on": { "event": "cast" },
      "actions": []
    }
  ]
}
`;

describe("kit-edit", () => {
  it("reads paths: keys, indices, an element by a field", () => {
    expect(parsePath(".triggers[id=a].actions[-1].note")).toEqual([{ key: "triggers" }, { field: "id", value: "a" }, { key: "actions" }, { index: -1 }, { key: "note" }]);
    expect(() => parsePath(".a..b")).toThrow(/can't read the path/);
  });

  it("parses every kit file with spans that cover its root", () => {
    const dir = join(import.meta.dirname, "../packages/data/kits/operators");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const text = readFileSync(join(dir, f), "utf8");
      const root = parseSpans(text);
      expect([root.start, text.slice(root.end).trim()], f).toEqual([0, ""]);
    }
  });

  it("sets an inline value inline and an expanded one expanded, nothing else moving", () => {
    const a = editText(KIT, { op: "set", path: ".triggers[id=a].on", value: { event: "hit", kinds: ["combo", "battle"] } });
    expect(a).toBe(KIT.replace('"on": { "event": "hit", "kinds": ["combo"] }', '"on": { "event": "hit", "kinds": ["combo", "battle"] }'));
    const b = editText(KIT, { op: "set", path: ".triggers[id=a].actions[1]", value: { apply: "c", why: "w" } });
    expect(b).toBe(KIT.replace('"apply": "c",\n          "note": "long"', '"apply": "c",\n          "why": "w"'));
    const c = editText(KIT, { op: "set", path: ".triggers[id=d].cooldown", value: 30 });
    expect(c).toBe(KIT.replace('"actions": []\n    }\n  ]', '"actions": [],\n      "cooldown": 30\n    }\n  ]'));
  });

  it("deletes an element with its separator, and moves one with its text as written", () => {
    const del = editText(KIT, { op: "delete", path: ".triggers[id=a].actions[0]" });
    expect(del).toBe(KIT.replace('        { "apply": "b", "reading": { "assumption": "r", "reading": "one" } },\n', ""));
    // The merge round 31 did by hand: a trigger's action moved into another trigger's list.
    const moved = editText(KIT, { op: "move", path: ".triggers[id=a].actions[0]", to: ".triggers[id=d].actions" });
    expect(moved).toContain('      "actions": [\n        { "apply": "b", "reading": { "assumption": "r", "reading": "one" } }\n      ]\n    }\n  ]');
    expect(JSON.parse(moved).triggers[0].actions).toHaveLength(1);
    const ins = editText(KIT, { op: "insert", path: ".triggers[id=a].actions[1]", value: { apply: "z" } });
    expect(JSON.parse(ins).triggers[0].actions.map((x: { apply: string }) => x.apply)).toEqual(["b", "z", "c"]);
    expect(() => editText(KIT, { op: "delete", path: ".triggers[id=nope]" })).toThrow(/nothing/);
  });

  it("writes values as the kits do", () => {
    expect(inline({ a: [1, 2], b: {} })).toBe('{ "a": [1, 2], "b": {} }');
    expect(expanded({ a: [1, 2], b: { c: 1 } }, "  ")).toBe('{\n    "a": [1, 2],\n    "b": {\n      "c": 1\n    }\n  }');
  });

  // Round 56 (the round-55-typhoeus-team report point 5): a pattern edits every node it names; tried.ts keeps the
  // edit as a diff without touching the tree.
  it("edits every node a pattern names ([*], [?field=value] with a dotted field, several in a row)", () => {
    const parsed = JSON.parse(KIT) as unknown;
    expect(expandPath(parsed, ".triggers[*].actions[*].apply")).toEqual([".triggers[0].actions[0].apply", ".triggers[0].actions[1].apply"]);
    expect(expandPath(parsed, ".triggers[*].actions[?reading.reading=one]")).toEqual([".triggers[0].actions[0]"]);
    expect(expandPath(parsed, ".triggers[?on.event=cast][?id=d].actions")).toEqual([".triggers[1].actions"]);
    expect(expandPath(parsed, ".triggers[?on.event=cast][?id=a]")).toEqual([]);
    expect(expandPath(parsed, ".triggers[*].note")).toEqual([".triggers[0].note", ".triggers[1].note"]);
    expect(isPattern(".triggers[*]")).toBe(true);
    expect(isPattern(".triggers[id=a]")).toBe(false);
    const set = editAll(KIT, { op: "set", path: ".triggers[*].actions[*].weight", value: 2 });
    expect(set.paths).toHaveLength(2);
    expect(set.text).toContain(`{ "apply": "b", "reading": { "assumption": "r", "reading": "one" }, "weight": 2 }`);
    expect(set.text).toContain(`"note": "long",\n          "weight": 2\n`);
    // Deletions run last first, so the earlier paths stay where they were.
    const deleted = JSON.parse(editAll(KIT, { op: "delete", path: ".triggers[0].actions[*]" }).text) as { triggers: { actions: unknown[] }[] };
    expect(deleted.triggers[0]?.actions).toEqual([]);
    expect(() => editAll(KIT, { op: "set", path: ".triggers[?id=zz].x", value: 1 })).toThrow(/names nothing/);
    expect(() => editAll(KIT, { op: "move", path: ".triggers[*]", to: ".x" })).toThrow(/--move takes one node/);
    // A plain path is the single edit, as before.
    expect(editAll(KIT, { op: "set", path: ".operator", value: "y" }).text).toBe(editText(KIT, { op: "set", path: ".operator", value: "y" }));
  });

  it("reads a kit-edit spec, and tried.ts writes its diff on a ref without touching the tree (--kit-edit)", () => {
    expect(parseEditSpec(`k.json .a[*].b --set { "x": 1 }`)).toEqual({ file: "k.json", edit: { op: "set", path: ".a[*].b", value: { x: 1 } } });
    expect(parseEditSpec("k.json .a[0] --delete")).toEqual({ file: "k.json", edit: { op: "delete", path: ".a[0]" } });
    expect(() => parseEditSpec("k.json .a[0]")).toThrow(/kit-edit spec/);
    const kit = "packages/data/kits/operators/chr_0034_typhoea.json";
    const before = readFileSync(join(ROOT, kit), "utf8");
    const diff = kitEditsAt([`${kit} .triggers[?reading.assumption=typhoeus-sign-cooldown].do[?kind=openCombo].whileBuff --set "hovering"`], diskCommit());
    expect(diff).toMatch(new RegExp(`^diff --git a/${kit} b/${kit}\\n--- a/${kit}\\n\\+\\+\\+ b/${kit}\\n@@ `));
    expect(diff.match(/^\+ +"whileBuff": "hovering"$/gm)?.length).toBeGreaterThanOrEqual(1);
    expect(readFileSync(join(ROOT, kit), "utf8")).toBe(before);
    expect(() => kitEditsAt([`${kit} .triggers[?id=no-such-trigger].x --set 1`], diskCommit())).toThrow(/names nothing/);
  });
});
