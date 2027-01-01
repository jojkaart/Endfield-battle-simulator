// Rule edits from the list's own fights (docs/design/rules.md "Rollouts from the list's own fight"): a few fights of the
// list played with other decisions tried along them (packages/lean rollouts.ts), read for the edits they speak for (engine
// planning/ruleproposals.ts proposeRules). One more source of candidates for a rule search, each still to be judged by play.
import { FPS, proposeRules, type DeviationSample, type GameData, type PolicyCue, type ResolvedRuleList, type RuleProposal } from "@efsim/engine";
import { sampledShare } from "@efsim/lean";
import { STAGGER_STARTS, type Fight, type SearchRuns, type SearchSettings } from "./ruleruns.ts";

/** The first round's first seed: none a search, a check or a comparison plays (1…, 1001…, 2001…, 3001…, 4001…), so no edit is judged on the futures it was read from. */
export const FIRST_SEED = 5001;
/** Fights a start: some 800 rollouts and a second or two on a team with both starts. Of those that end with the first Stagger, a third as long, as many for each SP they begin with. */
export const fightsOf = ({ toStagger }: Pick<SearchSettings, "toStagger">): number => (toStagger ? 3 * STAGGER_STARTS.length : 3);
/** Edits proposed: judging one takes six fights and more, so not all there are. */
export const MOST_EDITS = 24;

export interface RolloutEdits {
  readonly proposals: readonly RuleProposal[];
  readonly samples: readonly DeviationSample[];
  readonly fights: number;
  readonly moments: number;
  readonly rollouts: number;
}

/** The edits the list's own fights speak for, fightsOf them from the seed `first` on, on every start; `cues`: what their conditions can be made of; `price`: a point of complexity's. */
export function rolloutEdits(data: GameData, runs: SearchRuns, starts: readonly Fight[], list: ResolvedRuleList, cues: readonly PolicyCue[], first: number, price: number): RolloutEdits {
  const samples = starts.flatMap((start, s) => runs.rollouts(start, list, cues, fightsOf(runs.settings), first).flatMap((fight, i) => fight.map((sample) => ({ ...sample, fight: `${s}:${i}` }))));
  const { seconds, toStagger } = runs.settings;
  const proposals = proposeRules(data, list, cues, samples, { weight: 1 / sampledShare(seconds * FPS, toStagger), most: MOST_EDITS, price });
  return { proposals, samples, fights: starts.length * fightsOf(runs.settings), moments: new Set(samples.map(({ fight, frame }) => `${fight} ${frame}`)).size, rollouts: samples.length };
}
