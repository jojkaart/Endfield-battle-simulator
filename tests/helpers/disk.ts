// The working tree as a commit, for a test of this checkout's own files that reads them through git (a review of round
// 110: lint:changed keeps a test's pass at the files on the disk, and a test that read HEAD had passed on the commit
// before). tests/test-inputs.test.ts "has no test read this checkout's last commit" holds the tests to it.
import { join } from "node:path";
import { snapshotCommit } from "../../scripts/at-commit.ts";

/** A commit of the files on the disk, untracked ones included; HEAD itself in a clean tree. */
export const diskCommit = (): string => snapshotCommit(join(import.meta.dirname, "../.."), { quiet: true }).commit;
