// TimelineState.hits is a persistent append-only list (packages/engine/src/timeline/hitlog.ts HitLog; round 66, the
// round-65-speed-friction report point 3): an array copied at every landing had cost O(n²) over a fight. A HitLog is
// neither an array nor iterable, so an array reader fails the typecheck; readers go through hitlog.ts landedHits (the
// array, made once per log), hitCount, hitAt and hitsExact. The log's own methods have names a text scan finds: every
// file that calls one is listed here with why, as tests/landing-value-readers.test.ts does for `.exact`. Below, the
// list's own rules: a log never changes once made, whichever log a later one appends to.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HitLog, hitAt, hitCount, hitsExact, landedHits, type LandedHit } from "@efsim/engine";

const ROOT = new URL("..", import.meta.url).pathname;
const sources = (dir: string) =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));

/** A direct use of a HitLog's own methods (the accessor functions in hitlog.ts are the readers' way). */
const DIRECT = /\.hits\.(count|landingAt|toArray|append|withAt)\b|\bHitLog\.(of|empty)\b/;

/** Each listed direct use: its file, a fragment of its line, and why. */
const DIRECT_USES: readonly { readonly file: string; readonly line: string; readonly why: string }[] = [
  { file: "packages/engine/src/timeline/landing.ts", line: "hits: st.hits.append(landed)", why: "addHits: the one writer of a landing" },
  { file: "packages/engine/src/timeline/landing.ts", line: "hits: st.hits.withAt(slot,", why: "withOtherTargets: a landing's other targets' facts, known after its first target's late phase" },
  { file: "packages/engine/src/timeline/drivers.ts", line: "hits: HitLog.empty()", why: "init: a run's start" },
];

describe("TimelineState.hits' direct uses", () => {
  const lines = ["packages/engine/src", "packages/logs/src", "packages/cli/src", "packages/data/src", "scripts", "tests"]
    .flatMap(sources)
    .filter((f) => f !== "packages/engine/src/timeline/hitlog.ts" && f !== "tests/hit-log-readers.test.ts")
    .flatMap((f) =>
      readFileSync(join(ROOT, f), "utf8")
        .split("\n")
        .map((line, i) => ({ f, i, line }))
        .filter(({ line }) => DIRECT.test(line) && !/^\s*(\/\/|\/?\*)/.test(line)),
    );

  it("lists every direct use of a HitLog's methods, with why (else: hitlog.ts landedHits, hitCount, hitAt, hitsExact)", () => {
    const unlisted = lines.filter(({ f, line }) => !DIRECT_USES.some((r) => r.file === f && line.includes(r.line))).map(({ f, i, line }) => `${f}:${i + 1}: ${line.trim().slice(0, 140)}`);
    expect(unlisted, "read TimelineState.hits through hitlog.ts landedHits / hitCount / hitAt / hitsExact, or list the use here with why").toEqual([]);
  });

  it("has no listed use that is gone", () => {
    const stale = DIRECT_USES.filter((r) => !lines.some(({ f, line }) => f === r.file && line.includes(r.line))).map((r) => `${r.file}: ${r.line}`);
    expect(stale).toEqual([]);
  });
});

const hit = (frame: number, exact = frame): LandedHit => ({ frame, exact, operator: "op", skillId: "s", hitId: "h" }) as unknown as LandedHit;
const st = (hits: HitLog) => ({ hits });

describe("HitLog", () => {
  it("appends to the log that ends its buffer without changing the logs before it", () => {
    const a = HitLog.empty().append([hit(1), hit(2)]);
    const b = a.append([hit(3)]);
    const c = b.append([hit(4), hit(5)]);
    expect(landedHits(st(a)).map((h) => h.frame)).toEqual([1, 2]);
    expect(landedHits(st(b)).map((h) => h.frame)).toEqual([1, 2, 3]);
    expect(landedHits(st(c)).map((h) => h.frame)).toEqual([1, 2, 3, 4, 5]);
    expect(hitCount(st(a))).toBe(2);
    expect(hitAt(st(a), 2)).toBeUndefined();
    expect(hitAt(st(c), 2)?.frame).toBe(3);
  });

  it("copies an older log's prefix when a branch appends to it", () => {
    const a = HitLog.empty().append([hit(1)]);
    const b = a.append([hit(2)]);
    const branch = a.append([hit(20)]);
    const deeper = b.append([hit(3)]);
    expect(landedHits(st(branch)).map((h) => h.frame)).toEqual([1, 20]);
    expect(landedHits(st(b)).map((h) => h.frame)).toEqual([1, 2]);
    expect(landedHits(st(deeper)).map((h) => h.frame)).toEqual([1, 2, 3]);
    expect(hitsExact(st(branch))).toBe(21);
    expect(hitsExact(st(deeper), (h) => h.frame > 1)).toBe(5);
  });

  it("replaces a slot in its own log only, and the replacement goes on into later logs", () => {
    const a = HitLog.empty().append([hit(1), hit(2)]);
    const b = a.withAt(1, hit(2, 99));
    const c = b.append([hit(3)]);
    expect(hitAt(st(a), 1)?.exact).toBe(2);
    expect(hitAt(st(b), 1)?.exact).toBe(99);
    expect(landedHits(st(c)).map((h) => h.exact)).toEqual([1, 99, 3]);
    expect(() => a.withAt(2, hit(9))).toThrow(/no landing at 2/);
  });

  it("still appends and keeps its array once frozen (a kept replay's: packages/logs replaymemo.ts), and writes its landings as JSON", () => {
    const a = HitLog.empty().append([hit(1)]);
    Object.freeze(a);
    const b = a.append([hit(2)]);
    expect(landedHits(st(a))).toBe(landedHits(st(a)));
    expect(landedHits(st(b)).map((h) => h.frame)).toEqual([1, 2]);
    expect(JSON.parse(JSON.stringify({ hits: b })).hits.map((h: { frame: number }) => h.frame)).toEqual([1, 2]);
    expect(Object.keys(b)).toEqual(["count"]);
  });

  it("copies the array it is made from", () => {
    const src = [hit(1)];
    const a = HitLog.of(src);
    src.push(hit(2));
    expect(hitCount(st(a))).toBe(1);
  });
});
