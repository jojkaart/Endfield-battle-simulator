// scripts/fixture-fields.ts: a development fixture's hand-written fields from a spec (round 34, the round-36-refresh
// report point 2: every refresh wrote its own scratch script around rewriteFixture).
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { applyFields, fixtureFileOf, writeFields } from "../scripts/fixture-fields.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const NAME = "zmdlogs-62715798beb4.json";
const root = mkdtempSync(join(tmpdir(), "fixture-fields-test-"));
mkdirSync(join(root, "fixtures/pending"), { recursive: true });
copyFileSync(join(ROOT, "fixtures/pending", NAME), join(root, "fixtures/pending", NAME));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const read = () => JSON.parse(readFileSync(join(root, "fixtures/pending", NAME), "utf8")) as Record<string, unknown>;
const entry = { operator: "chr_0040_sweetpie", set: { attributeNodes: 2 }, why: "a test" };

describe("scripts/fixture-fields.ts", () => {
  it("finds a development fixture by a hex prefix, refusing none or several", () => {
    const files = ["/x/fixtures/pending/zmdlogs-62715798beb4.json", "/x/fixtures/pending/zmdlogs-6a028941f1ad.json"];
    expect(fixtureFileOf("6271", files)).toBe(files[0]);
    expect(fixtureFileOf("zmdlogs-6a02", files)).toBe(files[1]);
    expect(() => fixtureFileOf("6", files)).toThrow(/4 or more hex/);
    expect(() => fixtureFileOf("62", files)).toThrow(/4 or more hex/);
    expect(() => fixtureFileOf("ffff", files)).toThrow(/no development fixture/);
  });

  it("refuses the log's own data unless --allow names it", () => {
    const fx = { id: "zmdlogs-x", hits: [] } as never;
    expect(() => applyFields(fx, { hits: [] }, new Set(["buildOverrides"]))).toThrow(/hits isn't a field this run may write/);
  });

  it("appends, sets and deletes through rewriteFixture (validated), --dry-run writing nothing", () => {
    const before = readFileSync(join(root, "fixtures/pending", NAME), "utf8");
    const dry = writeFields({ "6271": { buildOverrides: [entry] } }, { root, append: true, dryRun: true });
    expect(dry).toMatchObject([{ appended: ["buildOverrides"], changed: true }]);
    expect(readFileSync(join(root, "fixtures/pending", NAME), "utf8")).toBe(before);
    writeFields({ "6271": { buildOverrides: [entry] } }, { root, append: true });
    expect((read()["buildOverrides"] as unknown[]).length).toBe(2);
    writeFields({ "6271": { buildOverrides: null } }, { root, only: ["buildOverrides"] });
    expect(read()).not.toHaveProperty("buildOverrides");
    expect(() => writeFields({ "6271": { openOffsets: [] } }, { root, only: ["buildOverrides"] })).toThrow(/openOffsets isn't a field/);
    expect(() => writeFields({ "6271": { buildOverrides: [{ operator: "x" }] } }, { root })).toThrow(/invalid/);
  });
});
