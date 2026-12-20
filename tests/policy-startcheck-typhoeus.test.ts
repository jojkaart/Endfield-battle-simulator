// One "can this start now" on the Typhoeus team (tests/policy-startcheck.test.ts's check, tests/helpers/start-check.ts):
// split from that file in round 65 (the suites' time: it ran 41 s in premerge, this team's case 20 s of it).
import { describe, it } from "vitest";
import { agreesOnExample } from "./helpers/start-check.ts";
import { testTimeout } from "./helpers/timeout.ts";

const EXAMPLE_TEAMS = ["typhoeus-arcane-liino-perlica"] as const;

describe("one start check (canStartAt)", () => {
  it.each(EXAMPLE_TEAMS)("%s: on the scenario's own rotation and on a rules run", (t) => agreesOnExample(t), testTimeout(120_000));
});
