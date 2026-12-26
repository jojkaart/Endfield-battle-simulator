// The two engines' states through a logged fight, the core's as watchedlog.ts has it play and the old replay's: the first
// thing they part on is where to look for a cause, long before the hits show it (docs/design/lean-core-stage5.md).
import { coreWords, engineWords, type State } from "@efsim/lean";
import type { CheckComposition } from "@efsim/logs";
import { playWatched, type WatchedLog } from "./watchedlog.ts";

export const PARTING_KINDS = ["buff", "stack", "status", "control", "SP", "energy"] as const;

/** Something the two states have differently from this frame of the log on. */
export interface Parting {
  readonly kind: (typeof PARTING_KINDS)[number];
  readonly what: string;
  readonly frame: number;
  readonly old: string;
  readonly core: string;
}

/** A difference counts if it is still there after so many frames: the two may do the same a frame apart. */
const LASTING = 10;
/** SP and energy differ by less where a hit came a frame sooner. */
const ALIKE = 2;

/** The first thing of each kind the two part on, looked at where something landed; `firstAlone`: the first of any kind. */
export function partings(composed: CheckComposition, log: WatchedLog, firstAlone: boolean): Parting[] {
  const found = new Map<Parting["kind"], Parting>();
  const frames = [...new Set(composed.replay.replay.hits.map(({ frame }) => frame))].filter((frame) => frame > 0).sort((a, b) => a - b);
  for (const frame of frames) {
    const news = differencesAt(composed, log, frame).filter(({ kind }) => !found.has(kind));
    if (news.length === 0) continue;
    const later = new Set(differencesAt(composed, log, frame + LASTING).map(({ what }) => what));
    for (const parting of news) if (later.has(parting.what) && !found.has(parting.kind)) found.set(parting.kind, parting);
    if (firstAlone && found.size > 0) break;
  }
  return [...found.values()];
}

function differencesAt(composed: CheckComposition, log: WatchedLog, frame: number): Parting[] {
  const state = composed.replay.replay.stateAt(frame);
  if (!state) return [];
  const { names } = log.compiled;
  const [old, core] = [factsOf(composed, log, engineWords(state, names)), factsOf(composed, log, coreWords(playWatched(log, frame), names))];
  return [...new Set([...old.keys(), ...core.keys()])].flatMap((what): Parting[] => {
    const [a, b] = [old.get(what), core.get(what)];
    const { kind } = (a ?? b) as Fact;
    // The core pays what the old replay tops up: below 0 its SP says nothing.
    const alike = a?.amount !== undefined && b?.amount !== undefined ? Math.abs(a.amount - b.amount) <= ALIKE || b.amount < 0 : a?.has === b?.has;
    return alike ? [] : [{ kind, what, frame, old: a?.has ?? "none", core: b?.has ?? "none" }];
  });
}

/** What a state has of a thing, in words; `amount` where a little more or less is the same. */
interface Fact {
  readonly kind: Parting["kind"];
  readonly has: string;
  readonly amount?: number;
}

/** Without the Stagger bar, which only the log's hits empty, and the buffs only the log can tell. */
function factsOf(composed: CheckComposition, { compiled: { names } }: WatchedLog, state: State): Map<string, Fact> {
  const { unjudgedKitBuffs } = composed.replay.replay;
  const facts = new Map<string, Fact>();
  const layers = new Map<string, number>();
  for (const words of state.buffs) {
    const [owner, id, how] = words.split(" ");
    const buff = `${owner}:${id}`;
    if (how !== "kept" && !unjudgedKitBuffs.has(buff)) layers.set(buff, (layers.get(buff) ?? 0) + 1);
  }
  for (const [buff, n] of layers) facts.set(buff, { kind: "buff", has: `×${n}` });
  for (const [i, n] of state.stacks.entries()) if (n !== 0) facts.set(`${names.stacks[i]?.owner}:${names.stacks[i]?.id}`, { kind: "stack", has: String(Number(n.toFixed(2))) });
  const status = (what: string, has: unknown) => facts.set(what, { kind: "status", has: String(has) });
  if (Array.isArray(state.infliction)) status("infliction", state.infliction.slice(0, 2).join(" ×"));
  if (Array.isArray(state.vulnerable)) status("Vulnerable", `×${state.vulnerable[0]}`);
  if (Array.isArray(state.breach)) status("Breach", state.breach[0]);
  for (const reaction of state.reactions) status(reaction.split(" ")[0] as string, reaction.split(" ")[1]);
  facts.set("who is controlled", { kind: "control", has: names.operators[state.controlled] as string });
  const [sp] = state.sp as readonly [number];
  facts.set("SP", { kind: "SP", has: sp.toFixed(0), amount: sp });
  for (const [i, energy] of state.energy.entries()) facts.set(`energy of ${names.operators[i]}`, { kind: "energy", has: energy.toFixed(0), amount: energy });
  return facts;
}
