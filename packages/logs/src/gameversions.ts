// Which kept game version each log fixture replays with (docs/design/data.md#game-versions; @efsim/data versionOf: its
// battle's start against the versions' release windows, or its provenance.dataVersion), and whether that version's
// data has its team (a log only replays in a version that has its team's kits). tests/data-versions.test.ts checks
// every fixture: the development ones by name, the hold-outs as counts only (never which, nor anything of one).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gameVersion, keptVersions, loadGameData, REPO_ROOT as ROOT, versionOf, type VersionedFixture } from "@efsim/data";
import { HOLDOUT_DIR, logFixtureFiles } from "./logs.ts";

/** What this module reads of a fixture file. */
interface VersionFields extends VersionedFixture {
  readonly id: string;
  readonly provenance: VersionedFixture["provenance"] & { readonly verifiedAgainst?: Readonly<Record<string, string>> };
  readonly team: readonly { readonly operator: string }[];
}

/** One fixture's game version, or why it has none; the team members that version's tables lack; its pins'. */
export interface FixtureVersion {
  readonly version: string | null;
  readonly why?: string;
  /** Team members the version's operator table lacks. */
  readonly missing: readonly string[];
  /** Whether its verifiedAgainst pins are its version's (a log imported on other data: a note, not an error). */
  readonly pinsOfVersion: boolean;
}

/** The game version of a fixture (a file's parsed fields). */
export function fixtureVersion(fx: VersionFields): FixtureVersion {
  let version: string;
  try {
    version = versionOf(fx);
  } catch (e) {
    return { version: null, why: (e as Error).message, missing: [], pinsOfVersion: false };
  }
  const ops = loadGameData(version).operators;
  const pins = gameVersion(version).pins;
  const va = fx.provenance.verifiedAgainst ?? {};
  return {
    version,
    missing: fx.team.map((m) => m.operator).filter((op) => !ops[op]),
    pinsOfVersion: Object.keys(pins).every((s) => va[s] === pins[s as keyof typeof pins]),
  };
}

const read = (file: string) => JSON.parse(readFileSync(file, "utf8")) as VersionFields;

/** Every development log fixture's version (logFixtureFiles: never a hold-out), by file relative to the root. */
export function developmentVersions(root: string = ROOT): Map<string, FixtureVersion> {
  return new Map(logFixtureFiles(root).map((f) => [f.slice(root.length + 1), fixtureVersion(read(f))]));
}

/** The hold-outs' versions as counts only: how many map to each kept version, how many to none or lack a team member. */
export interface HoldoutVersionCounts {
  readonly total: number;
  readonly byVersion: Readonly<Record<string, number>>;
  readonly unmapped: number;
  readonly missingTeam: number;
  readonly otherPins: number;
}

/** The hold-outs' versions, aggregated (read by code, as the replay reads them; nothing of one is returned). */
export function holdoutVersionCounts(root: string = ROOT): HoldoutVersionCounts {
  const dir = join(root, HOLDOUT_DIR);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^zmdlogs-.*\.json$/.test(f)) : [];
  const byVersion: Record<string, number> = Object.fromEntries(keptVersions().map((v) => [v, 0]));
  let [unmapped, missingTeam, otherPins] = [0, 0, 0];
  for (const f of files) {
    const v = fixtureVersion(read(join(dir, f)));
    if (v.version === null) unmapped++;
    else byVersion[v.version] = (byVersion[v.version] ?? 0) + 1;
    if (v.missing.length) missingTeam++;
    if (v.version !== null && !v.pinsOfVersion) otherPins++;
  }
  return { total: files.length, byVersion, unmapped, missingTeam, otherPins };
}
