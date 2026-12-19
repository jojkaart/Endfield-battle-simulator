// The player profiles the rule-playing commands take (`--player tight|logs|casual|<profile.json>`; engine
// policyplayer.ts, docs/design/rules.md "The player model"): `tight` is no profile (the driver's one uniform delay,
// `--reaction` ± 50%: every example's, test's and team-ab's numbers), `logs` and `casual` the engine's
// PLAYER_PROFILES, a file a profile of its own, whole or `{"extends": "casual", …}` with the classes it changes.

import { readFileSync } from "node:fs";
import { checkPlayerProfile, cueClassOf, cueDelayMean, cueDelaySeconds, cueLeaves, CUE_CLASSES, leafClass, PLAYER_PROFILES, POLICY_JITTER, POLICY_REACTION_SECONDS, type CueClass, type CueDelay, type PlayerProfile, type RuleList } from "@efsim/engine";

/** The profile names a command takes besides a file. */
export const PLAYER_NAMES = ["tight", ...Object.keys(PLAYER_PROFILES)] as const;

/** A profile file: a whole profile, or one that extends a named profile and changes some classes. */
interface ProfileFile {
  readonly extends?: string;
  readonly name?: string;
  readonly note?: string;
  readonly delays?: Partial<Record<CueClass, Partial<CueDelay>>>;
  readonly timerError?: number;
  readonly maxSeconds?: number;
}

/** `--player`'s profile: undefined for `tight` (and for no option), a named one, or a file's. */
export function readPlayer(spec: string | undefined): PlayerProfile | undefined {
  if (spec === undefined || spec === "tight") return undefined;
  const named = PLAYER_PROFILES[spec];
  if (named) return named;
  if (!/\.json$/.test(spec)) throw new Error(`--player ${spec}: ${PLAYER_NAMES.join(", ")} or a profile file (.json)`);
  const f = JSON.parse(readFileSync(spec, "utf8")) as ProfileFile;
  const base = f.extends === undefined ? undefined : PLAYER_PROFILES[f.extends];
  if (f.extends !== undefined && !base) throw new Error(`${spec}: "extends": ${f.extends}: one of ${Object.keys(PLAYER_PROFILES).join(", ")}`);
  const delays = Object.fromEntries(CUE_CLASSES.map((c) => [c, { ...base?.delays[c], ...f.delays?.[c] }])) as unknown as Record<CueClass, CueDelay>;
  return checkPlayerProfile({
    name: f.name ?? (base ? `${base.name} (${spec})` : spec),
    note: f.note ?? `${spec}${base ? `, extending ${base.name}` : ""}`,
    delays,
    timerError: f.timerError ?? base?.timerError ?? 0,
    maxSeconds: f.maxSeconds ?? base?.maxSeconds ?? 15,
  });
}

/** The profile in a report's words. */
export function playerWords(player: PlayerProfile | undefined, reaction = POLICY_REACTION_SECONDS): string {
  return player ? `player ${player.name} (delays by cue class, docs/design/rules.md "The player model")` : `player tight (reaction ${reaction} s ± ${POLICY_JITTER * 100}%, every cue alike)`;
}

const s2 = (x: number) => x.toFixed(2);

/** A profile's classes as a table's rows: median, mean, the 90th and 99th percentiles, the miss share. */
export function profileRows(p: PlayerProfile): string[][] {
  return CUE_CLASSES.map((c) => {
    const d = p.delays[c];
    return [c, s2(cueDelaySeconds(p, c, 0.5 * (1 - d.miss))), s2(cueDelayMean(p, c)), s2(cueDelaySeconds(p, c, 0.9)), s2(cueDelaySeconds(p, c, 0.99)), `${(d.miss * 100).toFixed(0)}%`];
  });
}

/** The classes a list's cues read and the rules each class's cue is (by the given profile), and the hard cues it leans on. */
export function listClasses(p: PlayerProfile, list: RuleList): { readonly rule: number; readonly cls: CueClass; readonly leaves: readonly CueClass[] }[] {
  return list.rules.map((r, i) => ({ rule: i + 1, cls: cueClassOf(p, r.when), leaves: [...new Set(cueLeaves(r.when).map((l) => leafClass(l.cue)))] }));
}

/** The rules whose cues read a class the owner can't watch well (a corner bar, a timer): reports flag them. */
export const HARD_CLASSES: readonly CueClass[] = ["corner", "timer"];

/** One line per hard cue class a list reads: which rules. */
export function hardCueLines(p: PlayerProfile, list: RuleList): string[] {
  const rows = listClasses(p, list);
  return HARD_CLASSES.flatMap((c) => {
    const rules = rows.filter((r) => r.leaves.includes(c)).map((r) => r.rule);
    return rules.length ? [`rule${rules.length === 1 ? "" : "s"} ${rules.join(", ")} read${rules.length === 1 ? "s" : ""} a ${c === "timer" ? "timer kept in the head (misjudged both ways)" : "corner bar (a combo's cooldown or a partial gauge: mostly not watched)"}`] : [];
  });
}
