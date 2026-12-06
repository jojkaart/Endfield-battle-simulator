// The zmdlogs subcommands in modules of their own (subcommand.ts), in the order their usage follows zmdlogs.ts' own.
// A new view: a module here, added to this list.

import type { Subcommand } from "./subcommand.ts";
import landings from "./landings.ts";
import counterfactuals from "./counterfactuals.ts";
import record from "./record.ts";
import cooldowns from "./cooldowns.ts";
import gates from "./gates.ts";
import resources from "./resources.ts";
import candidates from "./candidates.ts";
import holds from "./holds.ts";
import decisions from "./decisions.ts";
import kitLanes from "./kitlanes.ts";
import listing from "./listing.ts";
import raw from "./raw.ts";
import buffs from "./buffs.ts";
import targets from "./targets.ts";
import which from "./which.ts";
import list from "./list.ts";
import fitBuild from "./fitbuild.ts";
import ends from "./ends.ts";
import followups from "./followups.ts";
import away from "./away.ts";
import ramp from "./ramp.ts";
import hits from "./hits.ts";
import worldtime from "./worldtime.ts";
import clocks from "./clocks.ts";
import stack from "./stack.ts";
import clock from "./clock.ts";
import timing from "./timing.ts";
import stagger from "./stagger.ts";
import stops from "./stops.ts";
import placement from "./placement.ts";
import statuses from "./statuses.ts";
import bursts from "./bursts.ts";
import differences from "./differences.ts";
import groups from "./groups.ts";
import boundaries from "./boundaries.ts";
import assumed from "./assumed.ts";
import offsets from "./offsets.ts";
import screen from "./screen.ts";
import instances from "./instances.ts";
import control from "./control.ts";
import lanes from "./lanes.ts";
import cadence from "./cadence.ts";
import events from "./events.ts";
import census from "./census.ts";
import casts from "./casts.ts";
import replay from "./replay.ts";
import totals from "./totals.ts";
import scales from "./scales.ts";
import findScales from "./findscales.ts";
import refresh from "./refresh.ts";
import reactions from "./reactions.ts";
import check from "./check.ts";
import importView from "./import.ts";
import fixture from "./fixture.ts";

// Round 35 (the backlog-after-round-34 point 1): the views moved from zmdlogs.ts since are placed in its usage where
// they stood (zmdlogs.ts usageOf), so their place in this list doesn't move the usage text.
export const SUBCOMMANDS: readonly Subcommand[] = [landings, counterfactuals, record, cooldowns, gates, resources, candidates, holds, targets, decisions, kitLanes, listing, raw, buffs, which, list, fitBuild, ends, followups, away, ramp, hits, worldtime, clocks, stack, clock, timing, stagger, stops, placement, statuses, bursts, differences, groups, boundaries, assumed, offsets, screen, instances, control, lanes, cadence, events, census, casts, replay, totals, scales, findScales, refresh, reactions, check, importView, fixture];
