// packages/cli/src/command.ts needRefusal: CommandContext.need's count check, exact or at least n (round 62, the
// round-60-lock-team-ab-rules report point 3).
import { describe, expect, it } from "vitest";
import { needRefusal } from "../packages/cli/src/command.ts";

describe("CommandContext.need", () => {
  it("takes exactly n positionals, or with atLeast n or more", () => {
    expect(needRefusal("simulate", 1, 1)).toBeNull();
    expect(needRefusal("simulate", 2, 1)).toBe("simulate takes 1 argument");
    expect(needRefusal("compare", 1, 2)).toBe("compare takes 2 arguments");
    expect(needRefusal("rules", 3, 2, { atLeast: true })).toBeNull();
    expect(needRefusal("rules", 2, 2, { atLeast: true })).toBeNull();
    expect(needRefusal("rules", 1, 2, { atLeast: true })).toBe("rules takes at least 2 arguments");
  });
});
