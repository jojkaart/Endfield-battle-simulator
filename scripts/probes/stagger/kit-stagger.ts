// Is each kit hit's Stagger right? Two checks (round 124: Arcane's last combo laser dealt 10 for the table's 0, Kay's
// combo 0 for the table's 5, both a buff's default where the skill's table gives the value):
//
//   node scripts/probes/stagger/kit-stagger.ts --table         the kits against the skill tables, seconds: a kit hit whose
//        Stagger is a number written in the kit or a key without a value above 0 in the tables of its skill, and each
//        Stagger parameter above 0 of a kit's operator that no kit hit reads (its display twins left out)
//   node scripts/probes/stagger/kit-stagger.ts [ids…] [--list]   the replay against the logged Stagger bar, minutes for
//        every fight (under the lock): between two logged bars, the bar's drop less what the landings there deal (kit
//        hits, Fixed DMG hits, Lift and Knock Down, × the operator's efficiency × what the enemy takes). A miss that one
//        of the next two intervals gives back (a landing on the other side of a moment) counts as none. Then per logged
//        event: the intervals it is in that fit and by how much the others are off (+: the bar lost more than the kit
//        gives); --list prints each. A single value repeated is a kit error; a spread is the fight's.
//
// Not counted, so read as +: a landing of Stagger alone (KitHit.poiseOnly: Last Rite's P1 on a Final Strike 5, Ember's
// guard 10, Mi Fu's third battle skill), buffs of Stagger efficiency, and a stage's rule (Tower 22: 5 per instance of
// Skill DMG, 2523 and 9238, left out here unless named). One-target development fights only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, tablesDir } from "@efsim/data";
import { Attr, FPS, resolveValue, type GameData, type KitHit, type LandedHit } from "@efsim/engine";
import { devFixtures, fixtureData, landedStaggerByMoment, landingKitStagger, landingStatusStagger, logBuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

type Obj = Readonly<Record<string, unknown>>;
const STAGE_RULE = "indie_battletower022";
const shortEvent = (event: string) => event.replace(/^(buff_)?chr_\d+_[a-z0-9]+_/, "");

/** Every object of a kit, with the skill its values are read from (its own `skillId`, a trigger's `skill`, else its parent's). */
function* objectsOf(x: unknown, skill: string): Generator<{ o: Obj; skill: string }> {
  if (Array.isArray(x)) for (const y of x) yield* objectsOf(y, skill);
  else if (x && typeof x === "object") {
    const o = x as Obj;
    const own = [o["skillId"], o["skill"]].find((s): s is string => typeof s === "string") ?? skill;
    yield { o, skill: own };
    for (const [k, v] of Object.entries(o)) if (k !== "note") yield* objectsOf(v, own);
  }
}

/** The blackboard keys an amount names, each with the skill it is read from. */
function keysOf(v: unknown, skill: string): { skill: string; key: string }[] {
  if (typeof v === "string") return [{ skill, key: v }];
  if (Array.isArray(v)) return v.flatMap((y) => keysOf(y, skill));
  if (!v || typeof v !== "object") return [];
  const o = v as Obj;
  if (typeof o["key"] === "string") return [{ skill: typeof o["skill"] === "string" ? o["skill"] : skill, key: o["key"] }];
  return Object.entries(o).filter(([k]) => k !== "if").flatMap(([, y]) => keysOf(y, skill));
}

function tables(data: GameData): void {
  const file = join(tablesDir("rmxlinux"), "SkillPatchTable.json");
  const patches = JSON.parse(readFileSync(file, "utf8")) as Record<string, { SkillPatchDataBundle: { blackboard: { key: string; value: number }[] }[] }>;
  const board = (skill: string) => patches[skill]?.SkillPatchDataBundle.at(-1)?.blackboard ?? [];
  const read = new Set<string>();
  let hits = 0;
  console.log("Kit hits whose Stagger is a written number, or a key their skill's table lacks or has at 0:");
  for (const [op, kit] of Object.entries(data.kits.operators)) for (const { o, skill } of objectsOf(kit, op)) {
    if (o["poise"] === undefined || typeof o["id"] !== "string") continue;
    hits++;
    const keys = keysOf(o["poise"], skill);
    const at = `  ${data.operators[op]?.name ?? op} ${shortEvent(skill)}:${o["id"]}`;
    if (!keys.length) console.log(`${at}: ${JSON.stringify(o["poise"])}`);
    for (const k of keys) {
      read.add(`${k.skill}.${k.key}`);
      const value = board(k.skill).find((b) => b.key === k.key)?.value;
      if (!value) console.log(`${at}: ${k.key} is ${value ?? "not in the table"}`);
    }
  }
  console.log(`(${hits} kit hits with Stagger)\nStagger parameters above 0 no kit hit reads:`);
  for (const skill of Object.keys(patches)) {
    const op = /^chr_\d{4}_[a-z0-9]+/.exec(skill)?.[0] ?? "";
    const kit = data.kits.operators[op];
    if (!kit) continue;
    for (const b of board(skill)) if (/poise|posie/.test(b.key) && !/display/.test(b.key) && b.value > 0 && !read.has(`${skill}.${b.key}`))
      console.log(`  ${data.operators[op]?.name ?? op} ${shortEvent(skill)}.${b.key} = ${b.value}${kit.skills.some((s) => s.skillId === skill) ? "" : " (a skill the kit doesn't have)"}`);
  }
}

/** The Fixed DMG landings' Stagger as landings of their own (landingKitStagger reads a landing's inputs, which they lack). */
function fixedStagger(data: GameData, hits: readonly LandedHit[]): (LandedHit & { stagger: number })[] {
  const at = new Map<string, { build: Parameters<typeof resolveValue>[1]; panel: Parameters<typeof resolveValue>[2] }>();
  for (const h of hits) if (h.inputs) at.set(h.operator, h.inputs);
  const kitHits = new Map<string, KitHit>();
  for (const op of new Set(hits.map((h) => h.operator))) for (const { o } of objectsOf(data.kits.operators[op], op)) if (o["fixedDamage"] !== undefined && typeof o["id"] === "string") kitHits.set(`${op} ${o["id"]}`, o as unknown as KitHit);
  return hits.flatMap((h) => {
    const [who, hit] = [at.get(h.operator), h.fixed ? kitHits.get(`${h.operator} ${h.hitId}`) : undefined];
    if (!who || hit?.poise === undefined) return [];
    const efficiency = who.panel.attrs[Attr.PoiseDamageOutputScalar]?.total ?? 1;
    return [{ ...h, stagger: resolveValue(data, who.build, who.panel, h.skillId, hit.poise, {}) * efficiency }];
  });
}

interface Interval {
  readonly from: number;
  readonly to: number;
  /** The bar's drop less what the landings deal. */
  readonly left: number;
  readonly events: readonly string[];
  readonly landings: readonly string[];
}

function intervalsOf(all: GameData, fx: LogFixture): { intervals: Interval[]; cancelled: number } {
  const data = fixtureData(all, fx);
  const taken = data.enemies[fx.enemy.id]?.staticAttrs[Attr.PoiseDamageTakenScalar] ?? 1;
  const bars = new Map<number, number>();
  for (const h of fx.hits) if (h.poise) bars.set(h.t, Math.min(bars.get(h.t) ?? Infinity, h.poise.bar));
  const moments = [...bars.keys()].sort((a, b) => a - b);
  const hits = logBuffReplay(all, fx).replay.hits;
  const dealt = landedStaggerByMoment(data, hits)(moments).map((m) => m.at + m.before);
  for (const h of fixedStagger(data, hits)) {
    const i = moments.findIndex((ms) => Math.round((ms * FPS) / 1000) >= h.frame - 1);
    if (i >= 0) dealt[i] = (dealt[i] as number) + h.stagger;
  }
  const left = moments.map((t, i): number | null => {
    const [was, bar] = [bars.get(moments[i - 1] ?? -1) ?? 0, bars.get(t) as number];
    return was <= 0 || bar <= 0 || bar > was ? null : was - bar - (dealt[i] as number) * taken;
  });
  let cancelled = 0;
  for (let i = 0; i < left.length; i++) for (const j of [i + 1, i + 2]) {
    const [a, b] = [left[i] ?? 0, left[j] ?? 0];
    if (Math.abs(a) < 1 || Math.abs(b) < 1 || a * b > 0) continue;
    const moved = Math.sign(a) * Math.min(Math.abs(a), Math.abs(b));
    left[i] = a - moved;
    left[j] = b + moved;
    cancelled++;
  }
  const deals = (h: LandedHit) => landingKitStagger(data, h) + landingStatusStagger(data, h) > 0;
  const msOf = (h: LandedHit) => (h.frame * 1000) / FPS;
  const intervals = left.flatMap((x, i): Interval[] => {
    if (x === null) return [];
    const [from, to] = [moments[i - 1] as number, moments[i] as number];
    const kitDeals = (h: LogFixture["hits"][number]) => hits.some((l) => l.operator === h.operator && Math.abs(msOf(l) - h.t) < 90 && l.inputs?.kind === "hit" && l.inputs.hit.events.includes(h.event) && deals(l));
    const events = fx.hits.filter((h) => h.t > from && h.t <= to && (h.poise || kitDeals(h))).map((h) => `${data.operators[h.operator]?.name ?? h.operator} ${shortEvent(h.event)}`);
    const landings = Math.abs(x) < 1 ? [] : hits.filter((h) => msOf(h) > from + 34 && msOf(h) <= to + 34 && deals(h)).map((h) => `${shortEvent(h.skillId)}:${h.hitId}`);
    return [{ from, to, left: x, events: [...new Set(events)], landings }];
  });
  return { intervals, cancelled };
}

function bars(all: GameData, ids: readonly string[], list: boolean): void {
  const rows = new Map<string, { fit: number; off: Map<number, number>; eg: string[]; fights: Set<string> }>();
  let [count, off, cancelled] = [0, 0, 0];
  for (const { short, fx } of devFixtures(ids.length ? { ids: [...ids] } : {})) {
    if (fx.severalTargets || !fx.hits.some((h) => h.poise) || (!ids.length && fx.stage?.startsWith(STAGE_RULE))) continue;
    process.stderr.write(`${short}\n`);
    const fight = intervalsOf(all, fx);
    cancelled += fight.cancelled;
    for (const iv of fight.intervals) {
      count++;
      const isOff = Math.abs(iv.left) >= 1;
      if (isOff) off++;
      for (const e of iv.events) {
        const r = rows.get(e) ?? { fit: 0, off: new Map<number, number>(), eg: [], fights: new Set<string>() };
        rows.set(e, r);
        if (!isOff) { r.fit++; continue; }
        const by = Math.round(iv.left);
        r.off.set(by, (r.off.get(by) ?? 0) + 1);
        r.eg.push(`${short} ${(iv.to / 1000).toFixed(2)}`);
        r.fights.add(short);
      }
      if (isOff && list) console.log(`  ${short} ${(iv.from / 1000).toFixed(2)}–${(iv.to / 1000).toFixed(2)} ${iv.left > 0 ? "+" : ""}${iv.left.toFixed(1)}: ${iv.events.join(", ")} | ${iv.landings.join(" ")}`);
    }
  }
  console.log(`${count} intervals between two logged bars, ${off} off (${cancelled} pairs that cancel left out)`);
  const table = [...rows].map(([event, r]) => ({ event, ...r, n: [...r.off.values()].reduce((a, b) => a + b, 0) })).filter((r) => r.n >= 3);
  for (const r of table.sort((a, b) => b.n / (b.n + b.fit) - a.n / (a.n + a.fit))) {
    const by = [...r.off].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, n]) => `${v > 0 ? "+" : ""}${v} ×${n}`);
    console.log(`${r.event}: ${r.fit} fit, ${r.n} off in ${r.fights.size} fight(s): ${by.join(", ")} (${r.eg.slice(0, 4).join(" | ")})`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const data = loadGameData();
  if (args.includes("--table")) tables(data);
  else bars(data, args.filter((a) => !a.startsWith("--")), args.includes("--list"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
