// How long a projectile flies, from the logs (round 128): the data gives a LaunchProjectile's frame and no speed, and the
// placement puts a cast where its first logged hit fits the kit's frame, so a flight read from the placement is the kit's
// own guess. Here a cast's start comes only from hits that don't fly:
//   own      a hit of the same cast at a known frame (Zhuang Fangyi's attack 2: its first abilityrange hit, frame 15)
//   between  the step before and the step after, each by a hit of its own that doesn't fly: the cast started no earlier
//            than the step before let it and no later than the step after needed; kept only where the two are at most
//            --slack frames apart (default 3), its start the middle
//   buff     the logged start of a buff the cast gives at a known frame (Liino's battle skill, whose every hit flies: her
//            stance's ATK buff, frame 15); her logged cast event as the start gives the same within a frame or two
//   cast     her logged cast event itself, frame 0 (the battle skills of kits with nothing better). Skills that don't fly
//            read 0 to 3 frames late by it (Si 0.6, Arcane 0.7, Zhuang Fangyi 0.0, Camille 2.7, round 129), so a flight
//            under about 3 frames isn't told from none
//   Yvonne's steps before and after attack 3 fly themselves (one shot each, frame 11): her frames count from shots taken
//            to arrive at once, so they are the flight beyond an ordinary shot's
// Per hit of the cast, in the order they landed: how many frames after the start, its median and quarters over the casts.
// Teammates' stops are taken out (world time); times have the log's ~0.1 s grain. Development logs of one target.
// Run: node scripts/probes/timing/flight-times.ts [--slack n] [--fights]   (--fights: the first hit's median per log)
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { castFrames, castTimeStops, devFixtures, kitSkillOfEvent, placeHits, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** A hit that doesn't fly: its logged event, its frame in its cast, and the frames between the measured cast's start and its cast's. */
interface Anchor { readonly event: RegExp; readonly frame: number; readonly gap: number }
interface Flight {
  readonly operator: string;
  readonly what: string;
  readonly event: RegExp;
  /** The kit's hits a cast. */
  readonly hits: number;
  readonly own?: Anchor;
  /** The step before (`gap`: the first frame this cast can follow it) and the step after (`gap`: the first it can follow this one). */
  readonly between?: readonly [Anchor, Anchor];
  readonly buff?: { readonly id: RegExp; readonly frame: number };
  /** The logged cast event of this skill (its slot's own name too: kitSkillOfEvent). */
  readonly cast?: RegExp;
  /** The last frame after the cast's start a hit of it is looked for (60 by default). */
  readonly until?: number;
  /** Frames the cast jumps over between the anchor and these hits, less its own hit stops there: added to what is measured. */
  readonly skipped?: number;
}
const FLIGHTS: readonly Flight[] = [
  { operator: "Zhuang Fangyi", what: "attack 2's swords", event: /_attack2_sword_projhit$/, hits: 2, own: { event: /_attack2_abilityrange$/, frame: 15, gap: 0 } },
  {
    operator: "Zhuang Fangyi",
    what: "attack 3's swords",
    event: /_attack3_sword_projhit$/,
    hits: 4,
    between: [
      { event: /_attack2_abilityrange$/, frame: 15, gap: 15 },
      { event: /_attack2_abilityrange$/, frame: 11, gap: 26 },
    ],
  },
  {
    operator: "Kay",
    what: "attack 3",
    event: /_attack2_projhit$/,
    hits: 4,
    between: [
      { event: /_attack2$/, frame: 5, gap: 13 },
      { event: /_attack4$/, frame: 14, gap: 17 },
    ],
  },
  {
    operator: "Yvonne",
    what: "attack 3",
    event: /_attack3_projhit$/,
    hits: 3,
    between: [
      { event: /_attack2_projhit$/, frame: 11, gap: 14 },
      { event: /_attack4_projhit$/, frame: 11, gap: 20 },
    ],
  },
  { operator: "Liino", what: "battle skill", event: /_normal_skill_projhit(_02)?$/, hits: 6, buff: { id: /_liino_atkup_owner$/, frame: 15 } },
  // The jump 37 → 215 skips 178 frames; the Lift's own hit stop holds her 4. Launched at 230.
  { operator: "Rossi", what: "battle skill's wolves", event: /_normal_skill_projhit[2-5]$/, hits: 4, own: { event: /_normal_skill$/, frame: 16, gap: 0 }, until: 110, skipped: 174 },
  // Launched at 12 and 19; her own hit stop on the slash holds her 1.
  { operator: "Laevatain", what: "attack 4's projectiles", event: /_attack_5_projhit$/, hits: 2, own: { event: /_attack4$/, frame: 6, gap: 0 }, until: 40, skipped: -1 },
  // Launched at 6 and 23.
  { operator: "Wulfgard", what: "battle skill's first shot", event: /_normal_skill_projhit$/, hits: 1, cast: /_normal_skill$/, until: 30 },
  { operator: "Wulfgard", what: "battle skill's final shot", event: /_normal_skill_projhit_(1|FireSpellInfiction)$/, hits: 1, cast: /_normal_skill$/, until: 45 },
  // Launched at 21.
  { operator: "Estella", what: "battle skill", event: /_normal_skill_projhit$/, hits: 1, cast: /_normal_skill$/, until: 45 },
  // The cast's first volley: launched at frames 69, 70, 73, 74, 77 and 78 of it (its window's first tick at 45, the launchers' 24 to 33).
  { operator: "Liino", what: "first volley", event: /_normal_skill_projhit_hit$/, hits: 6, buff: { id: /_liino_atkup_owner$/, frame: 15 }, until: 150 },
];

const quantile = (xs: readonly number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))]!;
const words = (xs: readonly number[]) => `n ${xs.length}, median ${quantile(xs, 0.5).toFixed(1)}, 25–75% ${quantile(xs, 0.25).toFixed(1)}–${quantile(xs, 0.75).toFixed(1)}, 10–90% ${quantile(xs, 0.1).toFixed(1)}–${quantile(xs, 0.9).toFixed(1)}`;

function main(argv: readonly string[]): void {
  const slack = Number(argv[argv.indexOf("--slack") + 1] ?? "3") || 3;
  const data = loadGameData();
  for (const flight of FLIGHTS) {
    const op = operatorId(data, flight.operator);
    const nth: number[][] = Array.from({ length: flight.hits }, () => []);
    const fights: string[] = [];
    let casts = 0;
    for (const { fx, short } of devFixtures({ withAllOperators: [op] })) {
      if (fx.severalTargets) continue;
      const placed = placeHits(data, fx);
      const stops = castTimeStops(data, placed.casts, castFrames(placed)).filter((s) => s.operator !== op);
      const frames = (a: number, b: number) => ((a <= b ? worldMs(a, b, stops) : -worldMs(b, a, stops)) * FPS) / 1000;
      const mine = fx.hits.filter((h) => h.operator === op);
      // The first hit of each cast of a step: at least 0.75 s after the step's hit before it.
      const firsts = (event: RegExp) => mine.filter((h) => event.test(h.event)).filter((h, i, all) => i === 0 || h.t - all[i - 1]!.t > 750);
      const starts: { readonly t: number; readonly shift: number }[] = [];
      if (flight.own) for (const h of firsts(flight.own.event)) starts.push({ t: h.t, shift: flight.own.frame });
      const gives = flight.buff;
      if (gives) for (const t of new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects]).flatMap((e) => (gives.id.test(e.buff) && e.since !== undefined ? [e.since] : [])))) starts.push({ t, shift: gives.frame });
      const cast = flight.cast;
      if (cast) for (const c of fx.casts ?? []) if (c.operator === op && cast.test(kitSkillOfEvent(data.kits.operators[op]?.skills ?? [], c.skill)?.skillId ?? "")) starts.push({ t: c.t, shift: 0 });
      if (flight.between) {
        const [before, after] = flight.between;
        for (const a of firsts(before.event)) {
          const b = mine.find((h) => h.t > a.t + 300 && after.event.test(h.event) && firsts(after.event).includes(h));
          if (!b) continue;
          const earliest = before.gap - before.frame; // frames after a
          const latest = frames(a.t, b.t) - after.gap - after.frame;
          if (latest < earliest - 2 || latest > earliest + slack) continue;
          starts.push({ t: a.t, shift: -(earliest + latest) / 2 });
        }
      }
      const first: number[] = [];
      for (const s of starts) {
        const landed = mine.filter((h) => flight.event.test(h.event) && h.t > s.t - 700 && h.t < s.t + 3500 + ((flight.until ?? 60) - 60) * 100).map((h) => frames(s.t, h.t) + s.shift).filter((f) => f >= 0 && f < (flight.until ?? 60)).slice(0, flight.hits);
        if (landed.length < flight.hits) continue;
        casts++;
        landed.forEach((f, i) => nth[i]!.push(f + (flight.skipped ?? 0)));
        first.push(landed[0]! + (flight.skipped ?? 0));
      }
      if (first.length) fights.push(`${short} ${quantile(first, 0.5).toFixed(1)} (${first.length})`);
    }
    console.log(`${flight.operator} ${flight.what}: ${casts} cast(s) of ${flight.hits} hits in ${fights.length} log(s), frames after the cast's start (${flight.own ? "own" : flight.between ? "between" : flight.buff ? "buff" : "cast"})`);
    nth.forEach((xs, i) => xs.length && console.log(`  hit ${i + 1}: ${words(xs)}`));
    if (argv.includes("--fights")) console.log(`  ${fights.join(", ")}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
