// Which order the game took inside a frame where two operators' landings act on the enemy's arts state (round 35,
// the order agent's lead 1). The replay lands pinned landings of one logged ms in the Stagger bars' order where they
// give one, else by operator ID (schedule.ts dueBefore): the ID order is arbitrary. For each such frame (two
// operators acting there: a landing whose kit hit applies something, KitHit.applies, or, for an operator without one
// there, its landings where the replay's status record (BuffReplay.reactions) names it at the frame: a consumption a
// trigger action makes, a conditional element's infliction; improvement round 40, the round-39-several-targets report
// point 4: until then the record only described a side, and fc63 84.13 s's Power Shot against Arcane's array was
// missed; their pinned landings at one logged ms or unpinned, no bars' order between them) the
// fight is replayed again with the two operators' order at that frame flipped (ReplayProbe.orderAt: the team's IDs
// in order with the two swapped, so a third operator keeps its place; improvement round 35, the backlog-after-round-34
// point 2: the probe used to put the later operator's logged hits 1 ms earlier in a rewritten fixture, which an
// unpinned landing, a delayed hit's effect at its kit frame, hasn't) and checked: each hit's verdict against the plain
// replay's. A frame's verdict: `replay` (the ID order reads more hits plain), `flipped` (the other order does),
// `same`. Each frame's features: both landings' skills, kit hits, applications, projectile (a `projhit` key) or not,
// trigger-made, team slots, and the landings that are unpinned.
// Run (a check per frame, ~10 s each; fixtures on --workers threads, default 3; in the background):
// node scripts/with-lock.ts --name flip-batches --workers 3 node scripts/probes/order/flip-batches.ts [--ids a,b] --workers 3 > out.jsonl
// stdout: a JSON line per frame, then a tally line; stderr: progress. with-lock's --workers names the threads it takes
// (round 42, the round-41-si-record report point 2: wrapped as a plain job, it held the main lane alone for 45 min).
// An order rule's variants, measured: `measure --variant … --only-decided ORDER:tiered` (scripts/order-meets.ts: these
// candidate frames without the flip, the ones with a consumption or forced reaction; the round-41-several-targets
// report point 5).
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { loadGameData } from "@efsim/data";
import { effectiveKit, secondsOf, FPS } from "@efsim/engine";
import { batchOrder, checkLog, devFixtures, logBuffReplay, type HitVerdict, type LogHit } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const argv = process.argv.slice(2);
if (isMainThread && printHelp(argv, import.meta.url)) process.exit(0);
const opt = (name: string) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);

/** Every hit object in a kit with its applications, by `skill|hit` and by `hit` alone (a trigger's hits). */
function appliesOf(kit: unknown): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const walk = (x: unknown, skill: string | undefined): void => {
    if (Array.isArray(x)) return x.forEach((y) => walk(y, skill));
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    const s = typeof o.skillId === "string" ? o.skillId : typeof o.skill === "string" ? o.skill : skill;
    if (typeof o.id === "string" && Array.isArray(o.applies)) {
      const a = (o.applies as { kind: string; element?: string; status?: string }[]).map((p) => `${p.kind}${p.element ? ` ${p.element}` : ""}${p.status ? ` ${p.status}` : ""}`);
      if (s) out.set(`${s}|${o.id}`, a);
      if (!out.has(o.id)) out.set(o.id, a);
    }
    for (const v of Object.values(o)) walk(v, s);
  };
  walk(kit, undefined);
  return out;
}

/** A verdict's error for the tally: 0 plain, else |logged / predicted − 1| (1 without a prediction). */
function errorOf(v: HitVerdict | undefined): number {
  if (!v) return 1;
  if (v.kind === "match") return v.class === "plain" ? 0 : Math.min(1, Math.abs(v.hit.value / v.predicted - 1));
  if (v.kind === "mismatch") return Math.min(1, Math.abs(v.ratio - 1));
  if (v.kind === "unquantified") return Math.min(1, Math.abs(v.hit.value / v.predicted - 1));
  return 1;
}
const isPlain = (v: HitVerdict | undefined) => v?.kind === "match" && v.class === "plain";

type Verdict = "replay" | "flipped" | "same";
interface Tally { frames: number; replay: number; flipped: number; same: number; unpinned: number }

/** One fixture's frames, each line through `out`; its tally. */
function flipFixture(short: string, out: (line: string) => void): Tally {
  const data = loadGameData();
  const tally: Tally = { frames: 0, replay: 0, flipped: 0, same: 0, unpinned: 0 };
  const found = devFixtures({ ids: [short] })[0];
  if (!found || found.fx.severalTargets) return tally;
  const fx = found.fx;
  const base = logBuffReplay(data, fx);
  const r = base.replay;
  const verdicts = checkLog(data, fx, { replay: base });
  const order = batchOrder(fx.hits);
  const slot = new Map(fx.team.map((b, i) => [b.operator, i]));
  const ids = fx.team.map((b) => b.operator).sort();
  const applies = new Map(fx.team.map((b) => [b.operator, appliesOf(effectiveKit(data, b))]));
  const byFrame = new Map<number, typeof r.hits>();
  for (const h of r.hits) if (!h.skillId.startsWith("reaction:")) byFrame.set(h.frame, [...(byFrame.get(h.frame) ?? []), h]);
  const consumers = new Map<number, Set<string>>();
  for (const e of r.reactions) if (e.kind === "consumed" || e.kind === "reaction") consumers.set(e.frame, new Set([...(consumers.get(e.frame) ?? []), e.operator]));
  const recorded = new Map<number, Map<string, string[]>>();
  for (const e of r.reactions as readonly { readonly kind: string; readonly frame: number; readonly operator: string; readonly element?: string; readonly status?: string }[]) {
    const m = recorded.get(e.frame) ?? new Map<string, string[]>();
    m.set(e.operator, [...new Set([...(m.get(e.operator) ?? []), `recorded ${e.kind}${e.element ? ` ${e.element}` : ""}${e.status ? ` ${e.status}` : ""}`])]);
    recorded.set(e.frame, m);
  }
  for (const [frame, hs] of byFrame) {
    const kitApplies = (h: (typeof hs)[number]) => applies.get(h.operator)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(h.operator)?.get(h.hitId) ?? [];
    const withKit = new Set(hs.filter((h) => kitApplies(h).length > 0).map((h) => h.operator));
    const rec = recorded.get(frame);
    const appliesAt = (h: (typeof hs)[number]) => (kitApplies(h).length > 0 ? kitApplies(h) : withKit.has(h.operator) ? [] : (rec?.get(h.operator) ?? []));
    const acting = hs.filter((h) => appliesAt(h).length > 0);
    const actingOps = new Set(acting.map((h) => h.operator));
    if (actingOps.size !== 2) continue;
    const [a, b] = [...actingOps].sort() as [string, string];
    const logged = (h: (typeof hs)[number]) => (h.ref !== undefined ? (fx.hits[Number(h.ref)] as LogHit) : null);
    const pinnedOf = (op: string) => acting.filter((h) => h.operator === op && h.ref !== undefined).map((h) => logged(h) as LogHit);
    const [pa, pb] = [pinnedOf(a), pinnedOf(b)];
    // Pinned landings of both at different logged ms: the log orders them (dueBefore's loggedMs, before orderAt).
    if (pa.length && pb.length && new Set([...pa, ...pb].map((x) => x.t)).size !== 1) continue;
    if (pa.some((x) => order.has(x)) && pb.some((x) => order.has(x))) continue; // the bars order them
    const unpinned = acting.filter((h) => h.ref === undefined);
    // b first at this frame, every other operator in the ID order as before.
    const flippedOrder = ids.map((op) => (op === a ? b : op === b ? a : op));
    let flipped: HitVerdict[];
    try {
      const rep = logBuffReplay(data, fx, { probe: { orderAt: { [frame]: flippedOrder } } });
      flipped = checkLog(data, fx, { replay: rep });
    } catch (e) {
      process.stderr.write(`${short} ${frame}: ${(e as Error).message}\n`);
      continue;
    }
    let dPlain = 0;
    let dErr = 0;
    const changed: number[] = [];
    fx.hits.forEach((h, i) => {
      const v0 = verdicts[i];
      const v1 = flipped[i];
      const p = (isPlain(v1) ? 1 : 0) - (isPlain(v0) ? 1 : 0);
      const e = errorOf(v1) - errorOf(v0);
      if (p !== 0 || Math.abs(e) > 1e-6) changed.push(h.t);
      dPlain += p;
      dErr += e;
    });
    const verdict: Verdict = dPlain > 0 || (dPlain === 0 && dErr < -1e-6) ? "flipped" : dPlain < 0 || dErr > 1e-6 ? "replay" : "same";
    tally.frames++;
    tally[verdict]++;
    if (unpinned.length) tally.unpinned++;
    const side = (op: string, xs: readonly LogHit[]) => ({
      operator: data.operators[op]?.name ?? op,
      id: op,
      slot: slot.get(op) ?? -1,
      landings: hs
        .filter((h) => h.operator === op)
        .map((h) => {
          const lh = logged(h);
          return {
            skill: h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, ""),
            hit: h.hitId,
            applies: appliesAt(h),
            logged: lh ? lh.event.replace(/^chr_\d+_[a-z0-9]+_/, "") : null,
            projectile: lh ? /projhit/.test(lh.event) : null,
            trigger: h.cast === undefined,
            pinned: h.ref !== undefined,
          };
        }),
      consumes: consumers.get(frame)?.has(op) ?? false,
      pinned: xs.length,
    });
    const t = [...pa, ...pb][0]?.t;
    out(JSON.stringify({ fixture: short, ...(t !== undefined ? { t: +(t / 1000).toFixed(3) } : {}), frame, s: +secondsOf(frame).toFixed(2), verdict, dPlain, dErr: +dErr.toFixed(3), changed: [...new Set(changed)].slice(0, 12).map((x) => +(x / 1000).toFixed(2)), unpinned: unpinned.map((h) => `${data.operators[h.operator]?.name ?? h.operator} ${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${h.hitId}`), first: side(a, pa), second: side(b, pb) }));
  }
  return tally;
}

if (!isMainThread) {
  for (const short of workerData.ids as string[]) {
    const t = flipFixture(short, (line) => parentPort?.postMessage({ line }));
    parentPort?.postMessage({ done: short, tally: t });
  }
} else {
  const ids = opt("--ids")?.split(",");
  const shorts = devFixtures(ids ? { ids } : {}).filter((d) => !d.fx.severalTargets).map((d) => d.short);
  const n = Math.max(1, Math.min(shorts.length, Number(opt("--workers") ?? 3)));
  const total: Tally = { frames: 0, replay: 0, flipped: 0, same: 0, unpinned: 0 };
  const parts = Array.from({ length: n }, (_, i) => shorts.filter((_, j) => j % n === i));
  await Promise.all(
    parts.map(
      (part) =>
        new Promise<void>((done, fail) => {
          const w = new Worker(new URL(import.meta.url), { workerData: { ids: part } });
          w.on("message", (m: { line?: string; done?: string; tally?: Tally }) => {
            if (m.line) process.stdout.write(`${m.line}\n`);
            if (m.done && m.tally) {
              for (const k of Object.keys(total) as (keyof Tally)[]) total[k] += m.tally[k];
              process.stderr.write(`${m.done} `);
            }
          });
          w.on("error", fail);
          w.on("exit", () => done());
        }),
    ),
  );
  process.stdout.write(`TALLY ${total.frames} frames: the ID order reads better ${total.replay}, the other order ${total.flipped}, the same ${total.same}; ${total.unpinned} with an unpinned landing acting, flipped by ReplayProbe.orderAt (frames at ${FPS} a second)\n`);
}
