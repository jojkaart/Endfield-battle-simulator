// The zmdlogs subcommands in modules of their own (subcommand.ts). A new view: a module here, its import and its
// SUBCOMMANDS entry each a line of its own in file-name order (round 52, the round-50-tools report point 2: two agents'
// views merge without a conflict unless their files sort next to each other; tests/zmdlogs-move.test.ts pins that every
// module of the directory is listed, in order; scripts/zmdlogs-move.ts withModule inserts so). The imports stay static:
// vitest's `related`, scripts/test-inputs.ts and scripts/lead-files.ts --command follow them.

import type { Subcommand } from "./subcommand.ts";
import assumed from "./assumed.ts";
import away from "./away.ts";
import boundaries from "./boundaries.ts";
import buffs from "./buffs.ts";
import bursts from "./bursts.ts";
import cadence from "./cadence.ts";
import candidates from "./candidates.ts";
import casts from "./casts.ts";
import census from "./census.ts";
import check from "./check.ts";
import clock from "./clock.ts";
import clocks from "./clocks.ts";
import control from "./control.ts";
import cooldowns from "./cooldowns.ts";
import core from "./core.ts";
import counterfactuals from "./counterfactuals.ts";
import decisions from "./decisions.ts";
import differences from "./differences.ts";
import ends from "./ends.ts";
import events from "./events.ts";
import findScales from "./findscales.ts";
import fitBuild from "./fitbuild.ts";
import fixture from "./fixture.ts";
import followups from "./followups.ts";
import gates from "./gates.ts";
import gating from "./gating.ts";
import groups from "./groups.ts";
import hits from "./hits.ts";
import holds from "./holds.ts";
import importView from "./import.ts";
import instances from "./instances.ts";
import kitLanes from "./kitlanes.ts";
import landings from "./landings.ts";
import lanes from "./lanes.ts";
import list from "./list.ts";
import listing from "./listing.ts";
import offsets from "./offsets.ts";
import placement from "./placement.ts";
import ramp from "./ramp.ts";
import raw from "./raw.ts";
import reactions from "./reactions.ts";
import record from "./record.ts";
import refresh from "./refresh.ts";
import replay from "./replay.ts";
import resources from "./resources.ts";
import scales from "./scales.ts";
import screen from "./screen.ts";
import stack from "./stack.ts";
import stagger from "./stagger.ts";
import statuses from "./statuses.ts";
import stops from "./stops.ts";
import targets from "./targets.ts";
import timing from "./timing.ts";
import totals from "./totals.ts";
import unaided from "./unaided.ts";
import which from "./which.ts";
import worldtime from "./worldtime.ts";

// Round 35 (the backlog-after-round-34 point 1): the views moved from zmdlogs.ts since are placed in its usage where
// they stood (zmdlogs.ts usageOf); the others' usage follows in this list's order.
export const SUBCOMMANDS: readonly Subcommand[] = [
  assumed,
  away,
  boundaries,
  buffs,
  bursts,
  cadence,
  candidates,
  casts,
  census,
  check,
  clock,
  clocks,
  control,
  cooldowns,
  core,
  counterfactuals,
  decisions,
  differences,
  ends,
  events,
  findScales,
  fitBuild,
  fixture,
  followups,
  gates,
  gating,
  groups,
  hits,
  holds,
  importView,
  instances,
  kitLanes,
  landings,
  lanes,
  list,
  listing,
  offsets,
  placement,
  ramp,
  raw,
  reactions,
  record,
  refresh,
  replay,
  resources,
  scales,
  screen,
  stack,
  stagger,
  statuses,
  stops,
  targets,
  timing,
  totals,
  unaided,
  which,
  worldtime,
];
