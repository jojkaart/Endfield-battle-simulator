// Rule edits from the list's own fights (round 85; docs/design/rules.md "Rollouts from the list's own fight"): a few
// fights of the list played with other decisions tried along them (engine planning/rollout.ts sampleDeviations, on the
// rule runs' worker pool), read for the edits they speak for (planning/ruleproposals.ts proposeRules). One more source
// of candidates for a rule search, each still to be judged by play.

import { proposeRules, rolloutCues, SAMPLE_DEFAULTS, type GameData, type RuleList, type RuleProposal, type SampleOptions, type TimelineScenario } from "@efsim/engine";
import { seedJobs, type PlaySettings } from "./diagnose.ts";
import { type RulesJob, type RulesResult } from "./rulespool.ts";

/** The first seed of the sampled fights: none a search, a check or a comparison plays (1…, 1001…, 2001…, 3001…), so a proposal isn't screened on the futures it was read from. */
export const ROLLOUT_SEED = 5001;

/** Fights sampled per start: about 1,300 rollouts and 150 s of CPU on the Si team, a quarter of a guided search's (round 85). */
export const ROLLOUT_FIGHTS = 3;
/** Edits proposed: playing one on the screen's first seeds is 6 runs, sampling the fights some 250, so many are asked. */
export const ROLLOUT_MOST = 24;

export interface RolloutEditOptions extends SampleOptions {
  /** Fights sampled per start (default ROLLOUT_FIGHTS). */
  readonly seeds?: number;
  /** Most edits (default ROLLOUT_MOST). */
  readonly most?: number;
}

export interface RolloutEdits {
  readonly proposals: readonly RuleProposal[];
  readonly fights: number;
  readonly moments: number;
  readonly rollouts: number;
}

/** The edits the list's own fights speak for, on every start; `run` plays a batch of jobs (a search's pool). */
export async function rolloutEdits(data: GameData, starts: readonly { readonly scenario: Omit<TimelineScenario, "rotation"> }[], list: RuleList, settings: PlaySettings, run: (jobs: readonly RulesJob[]) => Promise<readonly RulesResult[]>, o: RolloutEditOptions = {}): Promise<RolloutEdits> {
  const team = (starts[0]?.scenario.team ?? []).map((b) => b.operator);
  const cues = rolloutCues(data, team);
  const { seeds = ROLLOUT_FIGHTS, most = ROLLOUT_MOST, ...options } = o;
  const jobs = starts.flatMap((s, k) => seedJobs(s.scenario, list, settings, seeds, {}, ROLLOUT_SEED).map((j, i): RulesJob => ({ ...j, rollouts: { cues, fight: `${k}:${i}`, options } })));
  const got = (await run(jobs)).flatMap((r) => (r.rollouts ? [r.rollouts] : []));
  const samples = got.flatMap((r) => r.samples);
  // The moments are read up to the last horizon before the fight's end; the rest of the fight has as many in proportion.
  const last = Math.max(...(options.horizons ?? SAMPLE_DEFAULTS.horizons));
  const proposals = proposeRules(data, list, cues, samples, { weight: settings.seconds / Math.max(1, settings.seconds - last), most });
  return { proposals, fights: jobs.length, moments: new Set(samples.map((s) => `${s.fight}:${s.frame}`)).size, rollouts: got.reduce((a, r) => a + r.rollouts, 0) };
}
