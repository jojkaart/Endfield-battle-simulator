// A game file node's type by its `$type` (round 34, the round-36-stage report point 2: a stage reader's first data load
// failed on "its damage modifier isn't one DamageScaleProcessor", because the helper it reached for matched only the
// actions' shape). The game files write `$type` in two shapes:
//   - a nested data class: `Beyond.Gameplay.Actions.CreateBuffAction+Data, Gameplay.Beyond` (actions, conditions,
//     finders: the `+Data` / `+…Data` suffix);
//   - a plain class: `Beyond.Gameplay.Core.DamageScaleProcessor, Gameplay.Beyond` (damage processors, among others).
// nodeType gives the short name of either (CreateBuffAction, DamageScaleProcessor); every reader matches by it, never
// by a regular expression or `includes` of its own (packages/data/README.md "Game file node types").

/** The short type name of a `$type` string in either shape ("" for none). */
export function nodeType(t: unknown): string {
  if (typeof t !== "string") return "";
  const name = t.split(",")[0] ?? "";
  const last = name.split(".").pop() ?? "";
  return last.split("+")[0] ?? last;
}

/** Whether a node's `$type` names `type` (its short name), in either shape. */
export function isNodeType(node: unknown, type: string): boolean {
  return typeof node === "object" && node !== null && nodeType((node as Record<string, unknown>)["$type"]) === type;
}
