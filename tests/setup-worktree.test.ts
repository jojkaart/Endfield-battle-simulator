// scripts/setup-worktree.ts baseNote (round 34, the round-36-refresh report point 5): a worktree that came up behind
// its brief's base says so at setup.
import { describe, expect, it } from "vitest";
import { baseNote, rustNote, shallowNote } from "../scripts/setup-worktree.ts";

describe("setup-worktree's base line", () => {
  it("names the commit, main's, and how far behind main it is", () => {
    expect(baseNote("e160536 x", "c7da3a3", 2, 0)).toBe("setup-worktree: at e160536 x, 2 commit(s) behind main c7da3a3: if the brief's base is newer than e160536 x, `git merge --no-stat --ff-only <base>` before anything else");
    expect(baseNote("c7da3a3 x", "c7da3a3", 0, 0)).toBe("setup-worktree: at c7da3a3 x (main's commit)");
    expect(baseNote("a0ddf1d x", "9f02f5c", 0, 3)).toBe("setup-worktree: at a0ddf1d x, 3 commit(s) beyond main 9f02f5c");
    expect(baseNote("a x", null, 0, 0)).toBe("setup-worktree: at a x (no main branch to compare with)");
  });

  // Round 71 (the round-70-guard-registries report point 1): a shallow clone's missing commit read as a code error.
  it("says when the clone is shallow, and the fetch that fixes it", () => {
    expect(shallowNote(false, 250)).toBeNull();
    expect(shallowNote(true, 250)).toBe("setup-worktree: this clone is shallow (250 commits): tests naming older commits fail; git fetch --unshallow origin");
    expect(shallowNote(true, null)).toMatch(/^setup-worktree: this clone is shallow: /);
  });

  it("says what is missing without Rust, and nothing with it", () => {
    expect(rustNote(true)).toBeNull();
    expect(rustNote(false)).toMatch(/no cargo here.*rustup/);
  });
});
