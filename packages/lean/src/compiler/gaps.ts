// What the lean core can't play yet. Each part of the compiler takes a kit's object apart into the fields it knows and
// hands the rest here; the compiler goes on to find every gap, then refuses the team with the list. Nothing is left out
// silently.

/** A kit feature the lean core lacks: which, and where the kit uses it. */
export interface Gap {
  readonly feature: string;
  readonly where: string;
}

export class Unsupported extends Error {
  readonly gaps: readonly Gap[];
  constructor(gaps: readonly Gap[]) {
    super(`the lean core can't run this team:\n${gaps.map((g) => `  ${g.where}: ${g.feature} isn't supported`).join("\n")}`);
    this.gaps = gaps;
  }
}

/** Fields any part of a kit may have that no simulation reads: notes, what the log check and the HUD need. */
const DESCRIBING: ReadonlySet<string> = new Set([
  "childOf",
  "cooldownFrom",
  "dataOverride",
  "endFollowsTick",
  "events",
  "gameBuff",
  "label",
  "latestFrame",
  "loggedAs",
  "loggedCastEvent",
  "note",
  "ownHeld",
  "reading",
  "targetCheck",
  "ticksLoggedAs",
  "ticksShownByHits",
  "travels",
  "visible",
]);

export class Gaps {
  readonly found: Gap[] = [];

  lack(where: string, feature: string): void {
    this.found.push({ where, feature });
  }

  lackIf(missing: unknown, where: string, feature: string): void {
    if (missing) this.lack(where, feature);
  }

  /** The fields of a part its reader didn't take: each that is set is a gap, unless it only describes. */
  rest(rest: object, what: string, where: string): void {
    for (const [field, value] of Object.entries(rest)) {
      if (value !== undefined && !DESCRIBING.has(field)) this.lack(where, `${what}.${field}`);
    }
  }

  /** The same of a part of many fields, by the names of those its reader knows: taking them all out takes long. */
  unknown(part: object, known: ReadonlySet<string>, what: string, where: string): void {
    for (const field in part) {
      if (!known.has(field) && !DESCRIBING.has(field) && (part as Record<string, unknown>)[field] !== undefined) this.lack(where, `${what}.${field}`);
    }
  }

  refuse(): void {
    if (this.found.length > 0) throw new Unsupported(this.found);
  }
}
