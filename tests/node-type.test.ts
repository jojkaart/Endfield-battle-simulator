// packages/data/src/nodeType.ts (round 34, the round-36-stage report point 2): one reader of a game file node's
// `$type`, both shapes.
import { describe, expect, it } from "vitest";
import { isNodeType, nodeType } from "@efsim/data";

describe("nodeType", () => {
  it("reads the nested data class shape and the plain class shape", () => {
    expect(nodeType("Beyond.Gameplay.Actions.CreateBuffAction+Data, Gameplay.Beyond")).toBe("CreateBuffAction");
    expect(nodeType("Beyond.Gameplay.Core.DamageScaleProcessor, Gameplay.Beyond")).toBe("DamageScaleProcessor");
    expect(nodeType(undefined)).toBe("");
  });
  it("matches a node by its short name", () => {
    expect(isNodeType({ $type: "Beyond.Gameplay.Core.DamageScaleProcessor, Gameplay.Beyond" }, "DamageScaleProcessor")).toBe(true);
    expect(isNodeType({ $type: "Beyond.Gameplay.Core.DamageScaleProcessor, Gameplay.Beyond" }, "Damage")).toBe(false);
    expect(isNodeType(null, "DamageScaleProcessor")).toBe(false);
  });
});
