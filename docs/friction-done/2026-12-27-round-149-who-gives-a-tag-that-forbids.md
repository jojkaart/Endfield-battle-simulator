# Friction: round 149, Rossi's lock and the frames that forbid a combo

Task: does Rossi's battle skill hold her too long, and then the game's rule that forbids a combo or a battle skill on some
frames, in both engines. Two points cost real time, the reviewer's as well as mine.

## 1. Nothing lists who gives a tag that forbids something, nor under which check

- **What happened:** the game says when an operator can't cast by a tag: a skill or a buff gives it, and a query of
  GameplayTagPredefineTable (`DisableCastComboSkill`, `DisableNormalSkill`) says which tags count. I read both by hand,
  then wrote a script over every SkillData and BuffData file; the reviewer wrote others for the same list. My first
  version was wrong twice, and the review found both: Typhoeus's fifth attack in the air gives the tag only behind a check
  that she is controlled, and I took `DisableNormalSkill` for unusable, though her hover's buff carries it.
- **Cause:** `efsim gamedata who -- <tag>` takes a tag's number, which nobody has at the start, names no query it belongs
  to, and doesn't print the checks before the action in its sequence, at which the sequence stops.
- **Suggestion:** `efsim gamedata who <query name>` (say `DisableNormalSkill`): the query's tags, then every skill, buff
  and entity that gives one of them, by operator, with its frames, to whom, and the checks before it in its sequence.
  `who -- <tag>` names the queries the tag is in. Reading a query is there already (skillData.ts `tagsAnyOf`).
- **Weight:** 2
- **Files:** packages/cli/src/gamedata.ts (formatMentions), packages/cli/src/commands/gamedata.ts, packages/data/src/skillData.ts (tagsAnyOf)
- **Why it helps:** "Known model errors" 13 has four more givers of the battle skill's tag to settle, and the table has
  queries neither engine reads. Without the list, each such question starts with a script over the whole data.

Closed by round 152, 030af718: as suggested (packages/cli/src/gametags.ts).

## 2. The function that gives a skill's frame wrongly in a stop is exported beside the right one

- **What happened:** my probe of what comes after a skill (scripts/probes/timing/after-skill.ts) asked `playheadOf` for the
  frame of the running skill. Inside a stop that is another frame than the one the action is on, and the question was
  about single frames. Nothing warned; it came out in the review, after the table was written, and meant replaying every
  log again.
- **Cause:** timing.ts exports both, and `playheadOf`'s comment ("an action's playhead at a real frame") doesn't say that
  a stop makes it wrong. `skillFrameAt`'s comment does, for whoever finds that one first.
- **Suggestion:** `playheadOf` gets a name that says what it is, or is no longer exported. Its one reader outside timing.ts
  is casting.ts `takeJump`, which wants just that: how far a hold has put the action behind the jump's frame. At the least
  its comment says "not the skill's frame inside a stop: `skillFrameAt`". Not tried.
- **Weight:** 1
- **Files:** packages/engine/src/timeline/timing.ts (playheadOf, skillFrameAt), packages/engine/src/timeline/casting.ts
- **Why it helps:** round 134 moved every question about "now" to `skillFrameAt`; the next probe or view can still take the
  old one, and its numbers look right except in stops.

Closed by round 152, 676e0970: the comment, the least of the three.

## Outcome (round 152)

- 1 (Nothing lists who gives a tag that forbids something, nor under which check): done (030af718): `gamedata who <query>`
- 2 (The function that gives a skill's frame wrongly in a stop is exported beside the right one): done (676e0970) as a comment. A new name would have had every pending log replayed for a function with one reader outside its file
