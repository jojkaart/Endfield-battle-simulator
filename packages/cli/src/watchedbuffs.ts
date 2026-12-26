// How long the buffs of a logged fight lasted and when they ticked, where the log shows it (docs/design/lean-core-stage5.md,
// section 3): as the old replay reads it, which holds a buff's clock to the log's own events and listing.
import type { CompiledFight } from "@efsim/lean";
import type { EngineCheck } from "@efsim/logs";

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

/** How long before a tick or an end it is said, so that one the core has too early waits: the most the old replay holds one. */
const AHEAD_FRAMES = 30;

type Replay = EngineCheck["replay"];
type Kits = CompiledFight["ctx"]["kits"];

export function buffClocks(kits: Kits, replay: Replay, frames: number): BuffClock[] {
  return [...endsListed(replay), ...endsShown(replay), ...endsWithTheEnemy(kits, replay, frames), ...ticksByHits(kits, replay), ...ticksLogged(kits, replay)];
}

/** The ends of buffs the log lists for longer than they last by themselves. */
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

/** The ends of what an entity holds on an enemy that left: a simulation's never leaves. */
function endsWithTheEnemy(kits: Kits, replay: Replay, frames: number): BuffClock[] {
  const held = [...kits].flatMap(([owner, { buffs }]) => buffs.filter((x) => x.targetCheck).map(({ id }) => ({ owner, buff: id })));
  return held.flatMap(({ owner, buff }) =>
    Array.from({ length: frames }, (_, frame) => frame + 1).flatMap((frame) => {
      const [before, after] = [running(replay, owner, buff, frame - 1), running(replay, owner, buff, frame)];
      return before && after && after.expiresAt < before.expiresAt ? [{ frame, owner, buff, ends: after.expiresAt, ticks: null }] : [];
    }),
  );
}

/** The ticks the log shows by their hits alone. */
function ticksByHits(kits: Kits, replay: Replay): BuffClock[] {
  const ticks = new Map<string, BuffClock>();
  for (const { operator, fired } of replay.hits) {
    const kit = kits.get(operator);
    const { on, delay = 0 } = (fired && kit?.triggers.find(({ id }) => id === fired.trigger)) ?? {};
    if (!fired || on?.event !== "buffTick" || !("buff" in on) || !kit?.buffs.find(({ id }) => id === on.buff)?.ticksShownByHits) continue;
    const waits = (frame: number) => replay.stateAt(frame)?.scheduled.some((x) => x.kind === "action" && x.owner === operator && x.trigger === fired.trigger) ?? false;
    // A trigger that acts a while after the tick waits for it, longer where a stop holds it.
    let frame = fired.frame - delay;
    while (delay > 0 && frame > 0 && waits(frame - 1)) frame--;
    ticks.set(`${frame} ${operator} ${on.buff}`, { frame, owner: operator, buff: on.buff, ends: null, ticks: frame });
  }
  return [...ticks.values()];
}

/** The ticks the log has as casts of a skill, with the end that goes with one. */
function ticksLogged(kits: Kits, replay: Replay): BuffClock[] {
  return replay.skipped.flatMap(({ cast, frame, tick }) => {
    const { buffs = [] } = kits.get(cast.operator) ?? {};
    const [parent] = buffs.filter(({ id, ticksLoggedAs }) => tick && ticksLoggedAs === cast.skillId && running(replay, cast.operator, id, frame - 1));
    if (!parent) return [];
    const [before, after] = [running(replay, cast.operator, parent.id, frame - 1), running(replay, cast.operator, parent.id, frame)];
    const ends = parent.endFollowsTick ? (after?.expiresAt ?? frame) : null;
    const of = { owner: cast.operator, buff: parent.id, ends };
    // The buff ticked by itself before the log has it: only what comes next is put right.
    const isLate = (before?.nextTick ?? 0) - frame > (before?.every ?? 0) / 2;
    if (isLate) return after?.nextTick === undefined ? [] : [{ ...of, frame, ticks: after.nextTick }];
    const ofAll = [{ ...of, ticks: frame }, ...buffs.filter(({ childOf }) => ends !== null && childOf === parent.id).map(({ id }) => ({ ...of, buff: id, ticks: null }))];
    return [frame - AHEAD_FRAMES, frame - 1].flatMap((said) => ofAll.map((x) => ({ ...x, frame: said })));
  });
}

function running(replay: Replay, owner: string, buff: string, frame: number) {
  return replay.stateAt(frame)?.buffs.find((x) => x.owner === owner && x.id === buff && x.expiresAt >= frame);
}
