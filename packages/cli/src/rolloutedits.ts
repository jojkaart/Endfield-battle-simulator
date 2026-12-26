// Rule edits from the list's own fights (docs/design/rules.md "Rollouts from the list's own fight"): a few fights of the
// list played with other decisions tried along them (packages/lean rollouts.ts), read for the edits they speak for (engine
// planning/ruleproposals.ts proposeRules). One more source of candidates for a rule search, each still to be judged by play.
import { FPS, proposeRules, type DeviationSample, type GameData, type PolicyCue, type ResolvedRuleList, type RuleProposal } from "@efsim/engine";
import { sampledShare } from "@efsim/lean";
import type { Fight, SearchRuns } from "./ruleruns.ts";

/** The first round's first seed: none a search, a check or a comparison plays (1…, 1001…, 2001…, 3001…, 4001…), so no edit is judged on the futures it was read from. */
export const FIRST_SEED = 5001;
/** Fights a start: some 800 rollouts and a second or two on a team with both starts. */
export const FIGHTS = 3;
/** Edits proposed: judging one takes six fights and more, so not all there are. */
export const MOST_EDITS = 24;

export interface RolloutEdits {
  readonly proposals: readonly RuleProposal[];
  readonly samples: readonly DeviationSample[];
  readonly fights: number;
  readonly moments: number;
  readonly rollouts: number;
}

/** The edits the list's own fights speak for, on every start, other fights in every round; `cues`: what their conditions can be made of; `price`: a point of complexity's. */
export function rolloutEdits(data: GameData, runs: SearchRuns, starts: readonly Fight[], list: ResolvedRuleList, cues: readonly PolicyCue[], round: number, price: number): RolloutEdits {
  const first = FIRST_SEED + FIGHTS * (round - 1);
  const samples = starts.flatMap((start, s) => runs.rollouts(start, list, cues, FIGHTS, first).flatMap((fight, i) => fight.map((sample) => ({ ...sample, fight: `${s}:${i}` }))));
  const proposals = proposeRules(data, list, cues, samples, { weight: 1 / sampledShare(runs.settings.seconds * FPS), most: MOST_EDITS, price });
  return { proposals, samples, fights: starts.length * FIGHTS, moments: new Set(samples.map(({ fight, frame }) => `${fight} ${frame}`)).size, rollouts: samples.length };
}
