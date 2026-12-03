// Which order the game took inside a logged ms where two operators' landings act on the enemy's arts state (round 35,
// the order agent's lead 1). The replay lands pinned landings of one logged ms in the Stagger bars' order where they
// give one, else by operator ID (schedule.ts dueBefore): the ID order is arbitrary. For each such frame (two
// operators acting there: a landing whose kit hit applies something, KitHit.applies, or a consumption or reaction the
// replay recorded at the frame, a delayed burst's consumption at its shot; their pinned landings at one logged ms, no
// bars' order between them) the fight is replayed again with the later operator's logged hits at that ms put 1 ms
// earlier (dueBefore then lands them first) and checked: each hit's verdict against the plain replay's. A frame's
// verdict: `replay` (the ID order reads more hits plain), `flipped` (the other order does), `same`. Each frame's
// features: both landings' skills, kit hits, applications, projectile (a `projhit` key) or not, trigger-made, team slots.
// Run (a check per frame, ~10 s each; in the background):
// node scripts/with-lock.ts --name flip-batches node scripts/probes/order/flip-batches.ts [--ids a,b] > out.jsonl
// stdout: a JSON line per frame, then a tally line; stderr: progress.
import { loadGameData } from "@efsim/data";
import { effectiveKit, secondsOf, FPS } from "@efsim/engine";
import { batchOrder, checkLog, devFixtures, logBuffReplay, type HitVerdict, type LogFixture, type LogHit } from "@efsim/logs";

const data = loadGameData();
const argv = process.argv.slice(2);
const ids = argv.includes("--ids") ? (argv[argv.indexOf("--ids") + 1] ?? "").split(",") : undefined;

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

const tally = { frames: 0, replay: 0, flipped: 0, same: 0, unflippable: 0 };
for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  if (fx.severalTargets) continue;
  const base = logBuffReplay(data, fx);
  const r = base.replay;
  const verdicts = checkLog(data, fx, { replay: base });
  const order = batchOrder(fx.hits);
  const slot = new Map(fx.team.map((b, i) => [b.operator, i]));
  const applies = new Map(fx.team.map((b) => [b.operator, appliesOf(effectiveKit(data, b))]));
  const byFrame = new Map<number, typeof r.hits>();
  for (const h of r.hits) if (!h.skillId.startsWith("reaction:")) byFrame.set(h.frame, [...(byFrame.get(h.frame) ?? []), h]);
  const consumers = new Map<number, Set<string>>();
  for (const e of r.reactions) if (e.kind === "consumed" || e.kind === "reaction") consumers.set(e.frame, new Set([...(consumers.get(e.frame) ?? []), e.operator]));
  for (const [frame, hs] of byFrame) {
    // Only pinned landings can be flipped by their logged ms (an unpinned one, a delayed hit's effects at its kit frame
    // among them, has none: dueBefore orders it by ID whatever the ms).
    const acting = hs.filter((h) => (applies.get(h.operator)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(h.operator)?.get(h.hitId) ?? []).length > 0);
    const actingOps = new Set(acting.filter((h) => h.ref !== undefined).map((h) => h.operator));
    if (actingOps.size !== 2) continue;
    if (acting.some((h) => h.ref === undefined) || [...(consumers.get(frame) ?? [])].some((op) => !actingOps.has(op))) {
      tally.unflippable++;
      process.stdout.write(JSON.stringify({ fixture: short, s: +secondsOf(frame).toFixed(2), verdict: "unflippable", operators: [...new Set(acting.map((h) => data.operators[h.operator]?.name ?? h.operator))], unpinned: acting.filter((h) => h.ref === undefined).map((h) => `${data.operators[h.operator]?.name ?? h.operator} ${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${h.hitId}`) }) + "\n");
      continue;
    }
    const [a, b] = [...actingOps].sort() as [string, string];
    const pinned = (op: string) => hs.filter((h) => h.operator === op && h.ref !== undefined).map((h) => ({ h, logged: fx.hits[Number(h.ref)] as LogHit }));
    const pa = pinned(a);
    const pb = pinned(b);
    if (!pa.length || !pb.length) continue;
    const ms = new Set([...pa, ...pb].map((x) => x.logged.t));
    if (ms.size !== 1) continue;
    const t = [...ms][0] as number;
    if (pa.some((x) => order.has(x.logged)) && pb.some((x) => order.has(x.logged))) continue; // the bars order them
    // The later operator (b, the higher ID) first: its logged hits at that ms 1 ms earlier.
    const moved = new Set(fx.hits.filter((h) => h.t === t && h.operator === b));
    const flippedFx: LogFixture = { ...fx, hits: fx.hits.map((h) => (moved.has(h) ? { ...h, t: h.t - 1 } : h)) };
    let flipped: HitVerdict[];
    try {
      const rep = logBuffReplay(data, flippedFx);
      flipped = checkLog(data, flippedFx, { replay: rep });
    } catch (e) {
      process.stderr.write(`${short} ${t}: ${(e as Error).message}\n`);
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
    const verdict = dPlain > 0 || (dPlain === 0 && dErr < -1e-6) ? "flipped" : dPlain < 0 || dErr > 1e-6 ? "replay" : "same";
    tally.frames++;
    tally[verdict]++;
    const side = (op: string, xs: typeof pa) => ({
      operator: data.operators[op]?.name ?? op,
      id: op,
      slot: slot.get(op) ?? -1,
      landings: hs
        .filter((h) => h.operator === op)
        .map((h) => {
          const lh = h.ref !== undefined ? (fx.hits[Number(h.ref)] as LogHit) : null;
          return {
            skill: h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, ""),
            hit: h.hitId,
            applies: applies.get(op)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(op)?.get(h.hitId) ?? [],
            logged: lh ? lh.event.replace(/^chr_\d+_[a-z0-9]+_/, "") : null,
            projectile: lh ? /projhit/.test(lh.event) : null,
            trigger: h.cast === undefined,
          };
        }),
      consumes: consumers.get(frame)?.has(op) ?? false,
      pinned: xs.length,
    });
    process.stdout.write(
      JSON.stringify({ fixture: short, t: +(t / 1000).toFixed(3), frame, s: +secondsOf(frame).toFixed(2), verdict, dPlain, dErr: +dErr.toFixed(3), changed: [...new Set(changed)].slice(0, 12).map((x) => +(x / 1000).toFixed(2)), first: side(a, pa), second: side(b, pb) }) + "\n",
    );
  }
  process.stderr.write(`${short} `);
}
process.stdout.write(`TALLY ${tally.frames} frames: the ID order reads better ${tally.replay}, the other order ${tally.flipped}, the same ${tally.same}; ${tally.unflippable} with an unpinned landing acting (frames at ${FPS} a second)\n`);
