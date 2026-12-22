// A kit test's rotation, played step by step (round 56, the round-55-combo-order report point 5: under combo-queue
// `queue` five kit tests' hand-made rotations stopped playing, each read one by one to tell a kit's story from an order
// accident). A step that can't start fails naming the step, the engine's refusal, and the readings the run read under
// which it plays: "it plays under combo-queue=free" says at once that the engine's order rule refused it, not the kit.
import { advance, allAssumptions, apply, createContext, EngineError, FPS, init, traceReadings, windowsAhead, type GameData, type RotationAction, type TimelineScenario, type TimelineState } from "@efsim/engine";

/** One reading the run read, and each other reading of it that lets the failing step start. */
export interface StepRescue {
  readonly id: string;
  readonly reading: string;
  readonly playsUnder: readonly string[];
}

/** Why step `index` of `rotation` can't start: the refusal, the combo icons ahead of it, and the readings it plays under. */
export interface StepFailure {
  readonly index: number;
  readonly step: RotationAction;
  readonly error: string;
  /** A combo's windows ahead of its own at the state before it (timing.ts windowsAhead, combo-queue). */
  readonly ahead: readonly string[];
  readonly readings: readonly StepRescue[];
}

const playTo = (data: GameData, scenario: TimelineScenario, rotation: readonly RotationAction[]): { readonly state: TimelineState; readonly failing: number; readonly error?: string } => {
  const ctx = createContext(data, scenario);
  let state = init(ctx);
  for (const [i, a] of rotation.entries()) {
    try {
      state = apply(ctx, state, a);
    } catch (e) {
      if (!(e instanceof EngineError)) throw e;
      return { state, failing: i, error: e.message };
    }
  }
  return { state, failing: -1 };
};

/** The first step of `rotation` that can't start under `scenario`, with why (null: it plays). */
export function rotationFailure(data: GameData, scenario: TimelineScenario, rotation: readonly RotationAction[] = scenario.rotation): StepFailure | null {
  const read = new Map<string, string>();
  const played = traceReadings(
    (r) => read.set(r.id, r.reading),
    () => playTo(data, scenario, rotation),
  );
  if (played.failing < 0) return null;
  const index = played.failing;
  const step = rotation[index] as RotationAction;
  const upTo = rotation.slice(0, index + 1);
  const known = allAssumptions(data);
  const readings = [...read].map(([id, reading]) => {
    const others = Object.keys(known.find((a) => a.id === id)?.readings ?? {}).filter((r) => r !== reading);
    const playsUnder = others.filter((r) => playTo(data, { ...scenario, options: { ...scenario.options, assume: { ...scenario.options.assume, [id]: r } } }, upTo).failing < 0);
    return { id, reading, playsUnder };
  });
  let ahead: string[];
  try {
    ahead = windowsAhead(createContext(data, scenario), played.state, step.operator, step.skill, played.state.frame);
  } catch {
    ahead = [];
  }
  return { index, step, error: played.error as string, ahead, readings };
}

/** A StepFailure as one message: the step, the refusal, the icons ahead, the readings it plays under (an order accident first). */
export function failureText(data: GameData, f: StepFailure, steps: number): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const at = f.step.at !== undefined ? ` at ${+(f.step.at / FPS).toFixed(4)} s` : "";
  const rescues = f.readings.filter((r) => r.playsUnder.length);
  return [
    `step ${f.index + 1} of ${steps} (${name(f.step.operator)} ${f.step.skill}${at}) can't start: ${f.error}`,
    ...(f.ahead.length ? [`  combo icons ahead of it at the step before (combo-queue): ${f.ahead.join(", ")}`] : []),
    ...(rescues.length
      ? rescues.map((r) => `  it plays under ${r.playsUnder.map((x) => `${r.id}=${x}`).join(" or ")} (the run reads ${r.id}=${r.reading}): the engine's ${r.id} rule refused it, not the kit`)
      : [`  no other reading of the ${f.readings.length} the run read lets it start (${f.readings.map((r) => `${r.id}=${r.reading}`).join(", ") || "none"}): the kit or the rotation`]),
  ].join("\n");
}

/** How playRotation plays a rotation beyond its steps. */
export interface PlayOptions {
  /**
   * `off`: no operator attacks on its own as a teammate (TimelineOptions.teammateAttacks false), so every hit is the
   * rotation's: a kit test that reads "the hits after X" takes none from the teammate model, whose readings change
   * (round 68, the round-67-teammates report point 5: kit-pogranichnik's Breach test lost its hits after the second
   * Breach when teammate-start delayed the teammates' attacks past its 40 s).
   */
  readonly teammates?: "off";
}

/**
 * `rotation` (default the scenario's) played step by step under `scenario`, then advanced to `until` (default the
 * fight's end); a step that can't start throws an Error with failureText (which step, the refusal, the readings it plays
 * under), not the bare EngineError.
 */
export function playRotation(data: GameData, scenario0: TimelineScenario, rotation: readonly RotationAction[] = scenario0.rotation, until = scenario0.durationFrames, opts: PlayOptions = {}): TimelineState {
  const scenario = opts.teammates === "off" ? { ...scenario0, options: { ...scenario0.options, teammateAttacks: false } } : scenario0;
  const ctx = createContext(data, scenario);
  let state = init(ctx);
  for (const a of rotation) {
    try {
      state = apply(ctx, state, a);
    } catch (e) {
      if (!(e instanceof EngineError)) throw e;
      const f = rotationFailure(data, scenario, rotation);
      throw new Error(f ? failureText(data, f, rotation.length) : e.message, { cause: e });
    }
  }
  return advance(ctx, state, until);
}

/**
 * The game data with no compiled hit-stop (kits.ts hitStopTriggers): a kit test that reads its hits, windows and energy
 * at their SkillData frames plays without them (round 91); what they hold is tests/hit-stops.test.ts's.
 */
export function withoutHitStops(data: GameData): GameData {
  const operators = Object.fromEntries(Object.entries(data.kits.operators).map(([id, k]) => [id, { ...k, triggers: k.triggers.filter((t) => !t.id.startsWith("hitstop:")) }]));
  return { ...data, kits: { ...data.kits, operators } };
}
