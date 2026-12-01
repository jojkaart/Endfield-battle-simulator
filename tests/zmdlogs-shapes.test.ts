// The ZMDLogs API's response shapes, keys only (tests/helpers/zmdlogs-shapes.json, written by scripts/zmdlogs-shapes.ts
// from the raw cache; round 28, round 27's own report point 1): the synthetic builders the importer's and the
// refresh's tests use read like the real responses, so a tool built offline names the real fields.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { keyPaths, SHAPES_FILE, unknownPaths, type Shapes } from "../scripts/zmdlogs-shapes.ts";
import { syntheticDetail } from "./helpers/zmdlogs.ts";

const shapes = JSON.parse(readFileSync(SHAPES_FILE, "utf8")) as Shapes;

describe("the ZMDLogs response shapes", () => {
  it("reads a JSON value's leaf paths, array positions as [], no values", () => {
    expect(keyPaths({ a: { b: [{ c: 1 }, { d: "x" }] }, e: [], f: null })).toEqual(["a.b[].c", "a.b[].d", "e[]", "f"]);
    expect(unknownPaths({ a: 1, b: { c: 2 } }, ["a", "b.c"])).toEqual([]);
    expect(unknownPaths({ a: 1, z: 2 }, ["a"])).toEqual(["z"]);
  });

  it("records a battle detail's shape, and syntheticDetail builds only fields a real detail has", () => {
    const detail = shapes["detail"];
    if (!detail) throw new Error("tests/helpers/zmdlogs-shapes.json has no detail shape: node scripts/zmdlogs-shapes.ts");
    expect(detail.paths).toContain("timelineEvents[].eventKey");
    const synthetic = syntheticDetail(
      "btl_upload_000000000000",
      "eny_x",
      [{ key: "buff_x", from: "chr_a", start: 0, end: 1000, effects: [{ zone: "atk", rate: 0.1 }], dynamic: 1 }],
      [{ t: 100, from: "chr_a", key: "chr_a_attack1", value: 10, poise: { dealt: 5, bar: 95, origin: "chr_a_attack1" } }],
    );
    expect(unknownPaths(synthetic, detail.paths)).toEqual([]);
  });
});
