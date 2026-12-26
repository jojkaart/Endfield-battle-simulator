// When the buffs of a logged fight ended and ticked, where the log shows it (docs/design/lean-core-stage5.md): its listing
// for an end, its hits, as they were placed, for a tick.
import type { CompiledFight } from "@efsim/lean";
import { loggedJoinedTicks, loggedTickLandings, type EngineCheck, type Placement } from "@efsim/logs";

/** What is said on a frame of a buff that is on then: the frames it ends and next ticks at, null where nothing tells. */
export interface BuffClock {
  readonly frame: number;
  readonly owner: string;
  readonly buff: string;
  /** Of several of the buff the one given on this frame. */
  readonly given?: number;
  readonly ends: number | null;
  readonly ticks: number | null;
}

/** How long before its time is over a buff's later end is said: the two engines' clocks part by a few frames. */
const EARLY_FRAMES = 10;

type Replay = EngineCheck["replay"];
type Kits = CompiledFight["ctx"]["kits"];

export function buffClocks(kits: Kits, placement: Placement, replay: Replay): BuffClock[] {
  return [...endsListed(replay), ...endsShown(replay), ...ticksByHits(kits, placement)];
}

/** The ends of buffs the log lists for longer than they last by themselves; when that is over, the old replay tells. */
function endsListed(replay: Replay): BuffClock[] {
  return replay.logEnds.flatMap(({ buff: key, appliedAt, end }) => {
    const [owner, buff] = key.split(":") as [string, string];
    if (end === null) return [];
    const all = (frame: number) => (replay.stateAt(frame)?.buffs ?? []).filter((x) => x.owner === owner && x.id === buff);
    const endsAt = (frame: number) => all(frame).find((x) => x.appliedAt === appliedAt)?.expiresAt ?? 0;
    let over = appliedAt;
    while (over < end && endsAt(over) > over && endsAt(over) < end) over++;
    // Layers that share a timer end together. Once more right before the end: a hold on the way moves what was said.
    const together = all(over).filter(({ expiresAt }) => expiresAt === endsAt(over));
    return together.flatMap(({ appliedAt: given }) => [Math.max(appliedAt + 1, over - EARLY_FRAMES), end - 1].map((frame) => ({ frame, owner, buff, given, ends: end, ticks: null })));
  });
}

/** The ends that only what follows them shows, before the buff's time. */
function endsShown(replay: Replay): BuffClock[] {
  return replay.skipped.flatMap(({ cast, frame }) => (cast.expires && cast.whileBuff ? [{ frame, owner: cast.operator, buff: cast.whileBuff.buff, ends: frame, ticks: null }] : []));
}

/** The ticks the log shows by their hits alone. */
function ticksByHits(kits: Kits, placement: Placement): BuffClock[] {
  const all = [...kits.values()];
  return [loggedTickLandings(all, placement), loggedJoinedTicks(all, placement)].flatMap((ticks) =>
    [...ticks].flatMap(([key, frames]) => {
      const [owner, buff] = key.split("|") as [string, string];
      return frames.map((frame) => ({ frame, owner, buff, ends: null, ticks: frame }));
    }),
  );
}
