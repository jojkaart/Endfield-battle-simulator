// Every TimelineState field has its rule in timeline/statekey.ts STATE_KEY (in planning/search.ts until round 56, the
// round-55-laevatain report point 2: the rules moved beside their records, so a field's author edits the timeline's
// own tree; a Pending* or ActiveBuff field's rule, SCHEDULED_KEY or BUFF_KEY there, the typecheck holds) (round 40, the round-39-stages report point 2:
// adding TimelineState.enrage passed the edits and failed only at the typecheck, "Property 'enrage' is missing in type
// KeyRules<TimelineState>", the legend a screen away). Read from the two source texts, so the message names the field
// and what its rule may be; the typecheck keeps holding it too.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

/** The top-level member names of a `{ … }` block starting at `head` in a source text (two-space-indented lines). */
function members(file: string, head: string, end: RegExp, member: RegExp): string[] {
  const text = readFileSync(join(ROOT, file), "utf8");
  const from = text.indexOf(head);
  if (from < 0) throw new Error(`${file}: no ${head}`);
  const body = text.slice(from + head.length);
  const block = body.slice(0, body.search(end));
  return block.split("\n").flatMap((l) => {
    const m = member.exec(l);
    return m ? [m[1] as string] : [];
  });
}

describe("timeline/statekey.ts STATE_KEY", () => {
  it("has a rule for every TimelineState field (KeyRule: true, a reason, or the part that counts)", () => {
    const fields = members("packages/engine/src/timeline/state.ts", "export interface TimelineState {", /\n\}/, /^ {2}readonly ([A-Za-z_]\w*)\??:/);
    const rules = members("packages/engine/src/timeline/statekey.ts", "const STATE_KEY: KeyRules<TimelineState> = {", /\n\};/, /^ {2}([A-Za-z_]\w*):/);
    expect(fields.length).toBeGreaterThan(20);
    const missing = fields.filter((f) => !rules.includes(f));
    expect(missing, `TimelineState field(s) ${missing.join(", ")} need a rule in timeline/statekey.ts STATE_KEY: true (all of it counts), a string (why none of it does) or a function (the part that counts)`).toEqual([]);
    expect(rules.filter((r) => !fields.includes(r))).toEqual([]);
  });
});
