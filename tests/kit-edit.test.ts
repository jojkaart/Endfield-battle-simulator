// scripts/kit-edit.ts (round 32, round 31's own report point 2): structural edits of a hand-formatted kit file that
// write back only the changed node's lines, in the file's own style (inline where it was inline).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { editText, expanded, inline, parsePath, parseSpans } from "../scripts/kit-edit.ts";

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
});
