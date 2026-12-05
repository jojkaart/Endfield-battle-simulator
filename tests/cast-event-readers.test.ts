// Round 48 (the round-47-statuses-and-bias report point 1): a logged cast event (LogFixture.casts) names its kit skill
// by id or by its slot (Typhoeus's battle skill normal_skill_floating_start logged as normal_skill), and one function
// reads which: logcasts.ts kitSkillOfEvent (castassembly.ts asKitEvent, castEventOf under them). Three readers matched
// events three ways, and c77c's Typhoeus bias looked like her weapon's stacks for an hour. This source scan lists every
// reader of a fixture's casts in packages/logs/src that compares an event's `skill` (on the line that reads the casts,
// or in the body of a `for (… of fx.casts …)` loop) without going through one of those functions; a reader that
// predates the rule is listed below with why it is left as it is. A new one either goes through kitSkillOfEvent /
// asKitEvent or joins the list with its reason.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "./logverdicts.ts";

/** A reader by its file and a snippet of its line, and why it compares the event's id exactly. */
const EXACT_READERS: Readonly<Record<string, string>> = {
  "castassembly.ts: o.skill === c.skillId && near(c, o, c.skillId)": "another event of the same kit skill nearer a replayed cast (withLoggedCasts): by its logged id, so a slot-named event (Typhoeus's) never counts as one, as before round 48: an accuracy change to measure",
  "castassembly.ts: o.skill === c.skillId && Math.abs(o.t - lc.t)": "as above, an event of the cast's own skill near a flush: by its logged id, as before round 48",
  "castassembly.ts: e.skill === ticked.ticksLoggedAs": "a ticked skill's ticks logged as cast events of a named key (KitSkill.ticksLoggedAs), not a slot",
  "choices.ts: skills.has(c.skill)": "a choose trigger's casts by the kit's own skill ids; a slot-named event misses here (Typhoeus has no choose trigger): moving it to kitSkillOfEvent is an accuracy change to measure",
  "entityevents.ts: c.skill === lc.skill": "an event against the previous event of the same name: both as logged",
  "bufftiming.ts: y.skillId === x.skill": "a view's hitless events (zmdlogs timing): an event the placement lacks by its logged name",
  "windowsview.ts: c.skill === m.cast.skillId || c.skill === m.skillId": "a view: the press event nearest a made combo (combos aren't slot-named in any kit)",
  "logcasts.ts: groups.find((x) => x.id === c.skill)": "the placement's join rules read a press between hits by its group id; a slot-named event reads as no group (Typhoeus's), as before round 48: an accuracy change to measure",
  "logcasts.ts: s.skillId === c.skill)?.kind === \"ultimate\"": "the placement's channel-end rule: an ultimate between two hits; Typhoeus's slot-named ultimate_skill reads as none, as before round 48: an accuracy change to measure",
  "logcasts.ts: data.skills[c.skill]?.timing": "another operator's stopping casts by their SkillData (the logged id is a SkillData id even when it names a slot)",
  "logcasts.ts: data.skills[lc.skill]?.timing": "an unplaced cast's stops by its SkillData (unplacedCastStops), as above: a slot's own SkillData timing",
};

const DIR = join(ROOT, "packages/logs/src");
/** A fixture's casts read in a line: `fx.casts`, `logged.casts`, `fixture.casts`, `d.fx.casts`. */
const READS = /\b(?:fx|logged|fixture)\.casts\b/;
/** An event's skill compared: `x.skill ===`, `=== x.skill`, `.has(x.skill)`, `[x.skill]`. */
const compares = (line: string, name: string) => new RegExp(`\\b${name}\\.skill\\b\\s*===|===\\s*${name}\\.skill\\b|\\.has\\(${name}\\.skill\\)|\\[${name}\\.skill\\]`).test(line);
const THROUGH = /kitSkillOfEvent|asKitEvent|castEventOf/;

/** Every comparison of a fixture's cast event's skill outside the one reader: `file: line`. */
function exactReaders(): { file: string; line: string }[] {
  const out: { file: string; line: string }[] = [];
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".ts"))) {
    const lines = readFileSync(join(DIR, file), "utf8").split("\n");
    lines.forEach((line, i) => {
      if (!READS.test(line)) return;
      // The callbacks on the line: `.filter((c) => …)`, `.some((o) => …)`.
      const names = [...line.matchAll(/\(\(?(\w+)\)? =>/g)].map((m) => m[1] as string);
      for (const n of names) if (compares(line, n) && !THROUGH.test(line)) out.push({ file, line: line.trim() });
      // A loop over them: its body, to the line back at the loop's indentation.
      const loop = /for \(const (\w+) of (?:\w+\.)?(?:fx|logged|fixture)\.casts\b/.exec(line);
      if (!loop) return;
      const indent = line.length - line.trimStart().length;
      for (let j = i + 1; j < lines.length; j++) {
        const body = lines[j] as string;
        if (body.trim() && body.length - body.trimStart().length <= indent) break;
        if (compares(body, loop[1] as string) && !THROUGH.test(body)) out.push({ file, line: body.trim() });
      }
    });
  }
  return out;
}

describe("logged cast events have one reader", () => {
  it("compares a fixture's cast event's skill only through kitSkillOfEvent / asKitEvent, or names why not", () => {
    const found = exactReaders();
    const listed = (r: { file: string; line: string }) => Object.keys(EXACT_READERS).some((k) => k.startsWith(`${r.file}: `) && r.line.includes(k.slice(r.file.length + 2)));
    expect(found.filter((r) => !listed(r)), "a new exact reader of LogFixture.casts: read the event through logcasts.ts kitSkillOfEvent (or castassembly.ts asKitEvent), or list it in EXACT_READERS with why").toEqual([]);
    // Every listed reader is still there (a fixed one leaves the list).
    const stale = Object.keys(EXACT_READERS).filter((k) => !found.some((r) => k.startsWith(`${r.file}: `) && r.line.includes(k.slice(r.file.length + 2))));
    expect(stale, "EXACT_READERS lists a reader the scan no longer finds: drop its entry").toEqual([]);
  });
});
