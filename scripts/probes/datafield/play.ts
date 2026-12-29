// Round 164: datafield.cc's team rotations played on the engine, a JSON line a team (Argent Flow has no kit: left out).
//
//   node scripts/probes/datafield/play.ts <shard> <of> <out.jsonl> [--one] [--only A+B+C+D [--nth n]] [--trace] [--fast] [--teammates]
//
//   --one        one seed of rolled crits (default three)
//   --only       the rotations of one team of four, best first; --nth: that one alone; --trace: its steps with their times
//   --charged    an ultimate short of energy at its step is given what it lacks, counted in the row's `given`
//   --best       of every team of four the site's best rotation alone (28)
//   --fast       no pause before the attack chains (default: as long as makes the fight last as long as the site's)
//   --teammates  the others attack on their own (the site doesn't say whether it counts them)
//
// Each step of the site's list is played as soon as it can start: a Final Strike is the attack chain up to it, the
// controlled operator changes with who attacks, once the last one's attack has hit, a combo or an ultimate that can't start yet waits up to 6 s of later
// steps, then counts as dropped with why. As the site has them: 224 SP at the start, no energy, no resistances, all
// upgrades; its Stagger comes at its Finisher step, so the bar breaks there (`dealt`: the Stagger dealt by then,
// against the site's 320). Combos in the listed order (combo-queue free). Arcane is in the mode (INT or WILL ahead) more steps play in.
//
// The list is datafield.cc's own and never committed (docs/data-sources.md): one GET of https://api.datafield.cc/v1/teams
// saved as scratch/datafield/teams.json, or wherever EFSIM_DATAFIELD says (an absolute path; a worktree names the main
// checkout's). Its totals are computed in its authors' sheets, not measured in the game: a difference is a lead, never a proof.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { loadGameData, operatorId } from "@efsim/data";
import { advance, apply, computeStats, createContext, EngineError, FPS, init, landedHits, startsBy, type Build, type GameData, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
const TEAMS = process.env.EFSIM_DATAFIELD ?? "scratch/datafield/teams.json";
type Team = Record<string, string | number | boolean>;
const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : (args[i + 1] ?? ""); };
const [shard, of, out] = [Number(args[0]), Number(args[1]), args[2]!];
const raw = loadGameData();
const boss = raw.enemies.eny_0051_rodin!;
// The site's enemy: a Stagger bar of 320 (Rhodagn's own: 280), with its extra node at half; play() sets the bar.
const withBar = (bar: number): GameData => ({ ...raw, enemies: { ...raw.enemies, eny_0051_rodin: { ...boss, levels: boss.levels.map((l) => ({ ...l, 20: bar })), staticAttrs: { ...boss.staticAttrs, ...(boss.staticAttrs[20] !== undefined ? { 20: bar } : {}) } } } });
const data = raw;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").replace("glorius", "glorious").replace("02tube", "o2tube").replace("hvyplate", "hvysteelplate").replace("yinglunggauntlets", "yinglunghandsppe");
const index = (t: Record<string, { name?: string }>) => new Map(Object.entries(t).map(([id, x]) => [norm(x.name ?? ""), id]));
const weapons = index(data.weapons as never), gears = index(data.gear as never);
const need = (m: Map<string, string>, n: string) => { const id = m.get(norm(n)); if (!id) throw new Error(`unknown: ${n}`); return id; };
const namesOf = (t: Team) => [1, 2, 3, 4].map((i) => String(t[`Char ${i}`]));
const T0 = Date.now();
const LATER = [15, 30, 60];
/** The site's note asks for WILL ahead of INT, or Arcane wears the gear that note is about. */
const noteAsks = (t: Team): boolean => /will|INT\b/.test(String(t.Note ?? "")) || [1, 2, 3, 4].some((i) => t[`Char ${i}`] === "Arcane" && [1, 2, 3, 4].some((k) => t[`Gear_${i}-${k}`] === "Hot Work Gauntlets T1"));
/** Whether Arcane's upgrades leave her WILL ahead of her INT: her two modes light her combo on other triggers, and the notes
 * don't always say which one a rotation is for, so it is the one more of its steps play in (the notes' where both play as many). */
const modes = new Map<Team, boolean>();
/** Arcane with as few of her INT upgrades left out as put her WILL ahead of it. */
function willAhead(b: Build): Build {
  const ahead = (x: Build) => { const a = computeStats(data, x).attrs; return a[42]!.total > a[41]!.total; };
  let x = b;
  for (let i = 0; i < 4 && !ahead(x); i++) x = { ...x, gear: x.gear!.map((g, k) => (k === i ? { ...g, artifice: (data.gear as unknown as Record<string, { lines: { attr: number }[] }>)[g.id]!.lines.slice(1).map((l) => (l.attr === 41 ? 0 : 3)) } : g)) } as Build;
  for (let l = 8; l >= 1 && !ahead(x); l--) x = { ...x, weapon: { ...x.weapon!, skillLevels: [l, x.weapon!.skillLevels![1], x.weapon!.skillLevels![2]] } } as Build;
  return x;
}

type Want = { op: string; word: string; skills: string[]; chain?: boolean; optional?: boolean; control?: boolean };
function wants(t: Team, id: Record<string, string>): Want[] {
  return String(t.team_rotation).split(";").filter((x) => x.trim()).flatMap((x): Want[] => {
    const [name, w0] = x.split(":").map((y) => y.trim()) as [string, string];
    const op = id[name]!, w = w0.toLowerCase();
    const has = new Set(data.kits.operators[op]!.skills.map((s) => s.skillId));
    const s = (...l: string[]) => l.map((k) => `${op}_${k}`).filter((k) => has.has(k));
    const one = (...l: string[]): Want[] => [{ op, word: w0, skills: s(...l) }];
    const floats = ["floating_attack1", "floating_attack2", "floating_attack3", "floating_attack4", "floating_attack5"];
    if (/^swap/.test(w)) return [{ op, word: w0, skills: ["swap"] }];
    if (w === "ult cluster strike") return []; // the array's own answer to Final Strikes
    if (w === "final strike ult") return [{ op, word: w0, skills: s("attack1_ult", "attack2_ult", "attack3_ult"), chain: true, control: true }];
    if (w === "final strike") return [{ op, word: w0, skills: s("attack1", "attack2", "attack3", "attack4", "attack5"), chain: true, control: true }];
    if (w === "ult final strike" && name === "Yvonne") return [{ op, word: w0, skills: s("ult_attack1_1", "ult_attack2_1", "ult_attack2_2", "ult_attack3_1", ...Array<string>(8).fill("ult_attack3_2"), "ult_attack_end"), chain: true, control: true }];
    if (w === "ult basic") return []; // part of the chain above
    if (w === "ult final strike") return [{ op, word: w0, skills: s("ult_attack1", "ult_attack2", "ult_attack3", "ult_attack4"), chain: true, control: true }];
    if (w === "ult skill") return one("normal_skill_during_ult");
    if (/power shot|basic aerial/.test(w)) return [{ op, word: w0, skills: s(...(w === "final power shot" ? [...floats].reverse() : floats)), control: true }];
    if (w === "finisher") return [{ op, word: w0, skills: s("power_attack"), control: true }];
    if (w === "dive basic") return [{ op, word: w0, skills: s("plunging_attack_end"), control: true }];
    if (w === "combo ult") return one("combo_skill_2", "combo_skill_ult", "combo_skill");
    if (/^combo 2/.test(w)) return one("combo_3_skill");
    if (/^combo/.test(w)) return one("combo_skillfloating", "combo_skill_ult", "combo_2_skill", "combo_skill");
    if (w === "skill inksoul") return one("normal_skill_1");
    if (w === "skill explosion") return name === "Si" ? [{ op, word: w0, skills: s("normal_skill_2"), optional: true }] : [];
    // Her shield, and the headbutt it turns into, which has the damage and the Nature Infliction.
    if (w === "skill cast" && name === "Purrchena") return [...one("normal_skill"), { op, word: "Skill headbutt", skills: s("normal_skill_counter") }];
    if (/^skill/.test(w)) return one("normal_skill_floating_start", "normal_skill_ult", "normal_skill");
    if (w === "ultimate gloompurge") return one("ultimate_skill2");
    if (/^ultimate/.test(w)) return one("ultimate_skillfloating", "ultimate_skill");
    throw new Error(`${name}: ${w0}?`);
  });
}

const HUGE = 100000;
/** A first pass without a break gives the Stagger dealt by the site's first Finisher; the second breaks the bar there. */
function play(t: Team, seed: number, trace: boolean) {
  // The site's clock counts dodges and delays: an even pause before each attack chain, until the fight lasts as long.
  let pause = 0, bar = 320, dealt: number | undefined, own = 0;
  const chains = String(t.team_rotation).split(";").filter((x) => /:Final Strike$/i.test(x.trim())).length || 1;
  const goal = Number(t.time);
  for (let i = 0; i < (args.includes("--fast") ? 1 : 4); i++) {
    dealt = playAt(t, seed, false, HUGE, pause).dealt;
    bar = dealt === undefined ? 320 : Math.max(20, dealt - 0.01);
    const time = playAt(t, seed, false, bar, pause).time;
    if (i === 0) own = time; if (args.includes("--trace")) console.error(`pass ${i}: pause ${pause.toFixed(1)} frames, time ${time.toFixed(1)}, Stagger ${dealt}, ${Date.now() - T0} ms`);
    if (args.includes("--fast") || Math.abs(goal - time) < 1 || i === 3) break;
    pause = Math.max(0, pause + ((goal - time) * FPS) / chains);
  }
  return { ...playAt(t, seed, trace, bar, Math.round(pause)), dealt, pause: pause / FPS, own };
}
function playAt(t: Team, seed: number, trace: boolean, bar: number, pause: number) {
  const names = namesOf(t);
  const id = Object.fromEntries(names.map((n) => [n, operatorId(data, n)])) as Record<string, string>;
  const steps = wants(t, id);
  const lead = steps.find((s) => s.control || s.skills[0] === "swap")?.op ?? id[names[0]!]!;
  const scenario = {
    team: names.map((n, i) => ({
      operator: id[n]!, level: 90, promotion: 4, potential: Number(t[`P ${i + 1}`]), skillLevels: { basic: 12, battle: 12, combo: 12, ultimate: 12 },
      weapon: { id: need(weapons, String(t[`Weapon ${i + 1}`])), level: 90, skillLevels: [9, 9, Number(t[`Level weapon ${i + 1}`])] },
      gear: [1, 2, 3, 4].map((k) => ({ id: need(gears, String(t[`Gear_${i + 1}-${k}`])), artifice: [3, 3, 3] })),
    }) as Build).map((b, i) => (names[i] === "Arcane" && modes.get(t) ? willAhead(b) : b)),
    target: { enemy: "eny_0051_rodin", level: 90 }, controlled: lead, durationFrames: 200 * FPS, rotation: [],
    stageSp: { start: 224 },
    options: { crit: "rolled", seed, teammateAttacks: flag("--teammates") !== undefined, assume: { "combo-queue": "free" } },
  } as unknown as TimelineScenario;
  const ctx = createContext(withBar(bar), scenario);
  let dealt: number | undefined;
  let st: TimelineState = init(ctx);
  let why = "";
  const battle = new Set(names.flatMap((n) => data.kits.operators[id[n]!]!.skills.filter((s) => s.kind === "battle").map((s) => s.skillId)));
  const given: Record<string, number> = {};
  /** The attack the controlled operator is in: nobody changes away before it hits (a Final Strike is the controlled operator's only then). */
  let swing: { op: string; skill: string; from: number } | undefined;
  const settle = () => {
    if (!swing) return;
    const { op, skill, from } = swing;
    swing = undefined;
    for (let i = 0; i < 2 * FPS && !landedHits(st).some((h) => h.operator === op && h.skillId === skill && h.frame > from); i++) st = advance(ctx, st, st.frame + 1);
  };
  const at = (op: string, skill: string, frame?: number): boolean => {
    if (skill === "swap" && st.controlled !== op) settle();
    // A battle skill waits for its SP; the rest starts within five seconds (a teammate's time stop) or not at all.
    const limit = Math.max(frame ?? 0, st.frame) + (battle.has(skill) ? 15 : 5) * FPS;
    if (skill !== "swap" && !startsBy(ctx, st, { operator: op, skill, ...(frame !== undefined ? { at: frame } : {}) }, limit)) { why = "not possible yet"; if (/ultimate/.test(skill)) try { apply(ctx, st, { operator: op, skill }); } catch (e) { why = (e as Error).message.replace(/^.*?: .*?: /, "").slice(0, 120); const lack = args.includes("--charged") && /needs ([0-9.]+) ultimate energy, ([0-9.]+)/.exec((e as Error).message);
      if (lack) { const [cost, has, name] = [Number(lack[1]), st.energy[op] ?? 0, nameOf(op)], was = st; st = { ...st, energy: { ...st.energy, [op]: cost + 0.01 } }; if (at(op, skill, frame)) { given[name] = (given[name] ?? 0) + cost - has; return true; } st = was; } } return false; }
    try { st = apply(ctx, st, { operator: op, skill, ...(frame !== undefined ? { at: frame } : {}) }); return true; } catch (e) { if (!(e instanceof EngineError)) throw e; why = e.message; return false; }
  };
  const log: string[] = [], dropped: { who: string; word: string; why: string }[] = [], late: { who: string; word: string; by: number }[] = [];
  const nameOf = (op: string) => names.find((n) => id[n] === op)!;
  type Pend = { w: Want; since: number; why: string };
  let pending: Pend[] = [];
  let lastStart = 0, idle = 0, played = 0;
  const did = (w: Want, skill: string) => { const s = st.casts.at(-1)?.frame ?? st.frame; if (trace) log.push(`${(s / FPS).toFixed(1)}s ${nameOf(w.op)} ${w.word}${w.skills.length > 1 ? ` (${skill.split("_").slice(3).join("_")})` : ""}`); lastStart = Math.max(lastStart, s); if (w.chain || w.word === "Finisher") swing = { op: w.op, skill, from: s }; };
  const tryOne = (w: Want, frame?: number) => { for (const k of w.skills) if (at(w.op, k, frame)) { did(w, k); return true; } return false; };
  const retry = () => { pending = pending.filter((p) => {
    if (st.frame - p.since > 6 * FPS) { dropped.push({ who: nameOf(p.w.op), word: p.w.word, why: p.why }); return false; } if (!tryOne(p.w, st.frame)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (st.frame - p.since) / FPS }); played++; return false; }); };
  for (const w of steps) {
    if (pause >= 1 && w.word === "Final Strike") { retry(); st = advance(ctx, st, st.frame + Math.round(pause)); }
    retry();
    const before = st.frame;
    if (w.word === "Finisher") {
      // The break is the last hit's before it: what is in the air lands first.
      st = advance(ctx, st, st.frame + 25);
      if (bar === HUGE) { dealt ??= HUGE - st.stagger.poise; continue; }
    }
    // An operator's steps keep their order: one that waits (an ultimate's energy) is given a moment before the next.
    if (!w.chain && pending.some((p) => p.w.op === w.op && p.w.word !== w.word)) for (const x of LATER) { if (!pending.some((p) => p.w.op === w.op)) break; pending = pending.filter((p) => { if (p.w.op !== w.op || !tryOne(p.w, before + x)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (before + x - p.since) / FPS }); played++; return false; }); }
    if (w.control && st.controlled !== w.op) at(w.op, "swap");
    if (w.chain) {
      let n = 0;
      for (const k of w.skills) { if (n) retry(); if (at(w.op, k)) { did(w, k); n++; } }
      if (n) played++; else dropped.push({ who: nameOf(w.op), word: w.word, why });
    } else if (tryOne(w)) played++;
    else if (w.optional) continue;
    else if (w.control) dropped.push({ who: nameOf(w.op), word: w.word, why });
    else {
      // A combo that stays dark: still cooling (how long yet), or nothing lit it.
      const cooling = Math.max(...w.skills.map((s) => ((st.readyAt[s] ?? 0) - before) / FPS));
      const first = !/combo/.test(w.skills[0]!) ? why : cooling > 0 ? `cooling ${cooling.toFixed(1)} s` : "not lit";
      const d = LATER.find((x) => tryOne(w, before + x));
      if (d !== undefined) { played++; late.push({ who: nameOf(w.op), word: w.word, by: d / FPS }); }
      else pending.push({ w, since: st.frame, why: first });
    }
    if (st.frame - before > 2.5 * FPS && !w.chain) { idle += (st.frame - before) / FPS; if (trace) log.push(`   (waited ${((st.frame - before) / FPS).toFixed(1)} s)`); }
  }
  for (const x of [0, 30, 60, 90]) { const f = st.frame + x; pending = pending.filter((p) => { if (!tryOne(p.w, f)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (f - p.since) / FPS }); played++; return false; }); }
  for (const p of pending) dropped.push({ who: nameOf(p.w.op), word: p.w.word, why: p.why });
  st = advance(ctx, st, Math.max(st.frame, lastStart + 6 * FPS));
  const dmg = names.map(() => 0), by: Record<string, number> = {};
  for (const h of landedHits(st)) { const i = names.findIndex((n) => id[n] === h.operator); if (i < 0) continue; dmg[i]! += h.exact; const k = `${names[i]}|${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}|${h.hitId}`; by[k] = (by[k] ?? 0) + h.exact; }
  return { names, dmg, by, time: lastStart / FPS + 1, steps: steps.length, played, dropped, late, idle, log, dealt, given };
}

const teams = (JSON.parse(readFileSync(TEAMS, "utf8")) as Team[]).filter((t) => String(t.team_rotation ?? "").trim() && !namesOf(t).includes("Argent Flow"));
const only = flag("--only")?.split("+").sort().join("+");
const four = (t: Team) => namesOf(t).sort().join("+");
const tops = new Map<string, Team>();
for (const t of teams) if (Number(t.DPS) > Number(tops.get(four(t))?.DPS ?? 0)) tops.set(four(t), t);
const mine = teams.map((t, i) => ({ t, i })).filter(({ t }) => (!only || four(t) === only) && (!args.includes("--best") || tops.get(four(t)) === t)).sort((a, b) => (only ? Number(b.t.DPS) - Number(a.t.DPS) : 0)).filter((_, i) => (flag("--nth") !== undefined ? i === Number(flag("--nth")) : i % of === shard));
writeFileSync(out, "");
for (const { t, i } of mine) {
  const names = namesOf(t);
  const site = { dps: Number(t.DPS), total: Number(t["Team DMG"]), time: Number(t.time), dmg: names.map((_, k) => Number(t[`DMG ${k + 1}`])), reaction: Number(t.Reaction), burst: Number(t.Burst), expert: String(t.expert_rotation).toLowerCase() === "true", note: String(t.Note ?? "") };
  try {
    const trace = args.includes("--trace");
    if (names.includes("Arcane")) {
      const [as, other] = [noteAsks(t), !noteAsks(t)].map((will) => { modes.set(t, will); return play(t, 1, false).played; });
      modes.set(t, other! > as! ? !noteAsks(t) : noteAsks(t));
    }
    const runs = (trace || args.includes("--one") ? [1] : [1, 2, 3]).map((s) => play(t, s, trace));
    const m = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
    const by: Record<string, number> = {};
    for (const r of runs) for (const [k, v] of Object.entries(r.by)) by[k] = (by[k] ?? 0) + v / runs.length;
    const ours = { total: m((r) => r.dmg.reduce((a, b) => a + b, 0)), time: m((r) => r.time), dmg: names.map((_, k) => m((r) => r.dmg[k]!)) };
    const a = runs[0]!;
    appendFileSync(out, `${JSON.stringify({ i, names, ...(modes.has(t) && { will: modes.get(t), noted: noteAsks(t) }), p: [1, 2, 3, 4].map((k) => t[`P ${k}`]), site, ours, steps: a.steps, played: a.played, dropped: a.dropped, late: a.late, idle: a.idle, given: a.given, dealt: a.dealt, pause: a.pause, own: a.own, by })}\n`);
    if (trace) { console.log(a.log.join("\n")); console.log(`site ${site.total.toFixed(0)} in ${site.time.toFixed(1)} s; ours ${ours.total.toFixed(0)} in ${ours.time.toFixed(1)} s; ${a.played} of ${a.steps} steps; Stagger by the Finisher ${a.dealt?.toFixed(0) ?? "-"}; pause ${a.pause.toFixed(2)} s a chain, without it ${a.own.toFixed(1)} s`); names.forEach((n, k) => console.log(`  ${n.padEnd(12)} site ${site.dmg[k]!.toFixed(0).padStart(9)} ours ${ours.dmg[k]!.toFixed(0).padStart(9)} ×${(ours.dmg[k]! / site.dmg[k]!).toFixed(2)}`)); for (const d of a.dropped) console.log(`  dropped ${d.who} ${d.word}: ${d.why.slice(0, 150)}`); }
  } catch (e) { appendFileSync(out, `${JSON.stringify({ i, names, site, error: String((e as Error).message).slice(0, 300) })}\n`); if (args.includes("--trace")) throw e; }
}
