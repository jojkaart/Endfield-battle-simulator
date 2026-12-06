// A development log fixture by the name every CLI view takes (round 54, the round-53-stage report point 3: a test's
// `fixture("c3c7")` failed with ENOENT, its file's own helper building `fixtures/pending/zmdlogs-${id}.json`, and
// forty test files each kept a copy of such a helper): a short or full id (packages/logs resolveFixture, as `zmdlogs
// fixture <id> --path`), or a path under fixtures/ (`pending/zmdlogs-….json`, the `.json` optional). A hold-out is
// refused by the resolver, never read.
import { isAbsolute, join, resolve } from "node:path";
import { readLogFixture, resolveFixture, type LogFixture } from "@efsim/logs";

const ROOT = resolve(import.meta.dirname, "../..");

/** The fixture file a test names: an id (four characters or more) or a path under fixtures/ (or absolute). */
export function devFixturePath(name: string): string {
  if (!name.includes("/") && !name.endsWith(".json")) return resolveFixture(name, ROOT);
  const path = isAbsolute(name) ? name : join(ROOT, "fixtures", name);
  return resolveFixture(path.endsWith(".json") ? path : `${path}.json`, ROOT);
}

/** The development log fixture a test names (devFixturePath), read. */
export function devFixture(name: string): LogFixture {
  return readLogFixture(devFixturePath(name));
}
