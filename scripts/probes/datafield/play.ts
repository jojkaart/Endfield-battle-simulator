// Round 164: datafield.cc's team rotations played on the engine, a JSON line a team (Argent Flow has no kit: left out).
//
//   node scripts/probes/datafield/play.ts <shard> <of> <out.jsonl> [--one] [--only A+B+C+D [--nth n]] [--trace [--mods <text>]] [--fast] [--teammates] [--touch] [--hold]
//
//   --one        one seed of rolled crits (default three); --expected: expected crits, for comparing two orders
//   --only       the rotations of one team of four, best first; --nth: that one alone; --trace: its steps with their times
//   --mods       with --trace: each landing whose name holds the text, with the buffs its damage read
//   --charged    an ultimate short of energy at its step is given what it lacks, counted in the row's `given`
//   --best       of every team of four the site's best rotation alone (28)
//   --mode       int or will: Arcane's mode, given
//   --fast       no pause before the attack chains (default: as long as makes the fight last as long as the site's)
//   --teammates  the others attack on their own (the site doesn't say whether it counts them)
//   --touch      what the site takes for granted and no press makes: the controlled operator walks onto Kay's thrown weapons, and is
//                hit where Purrchena's combo is listed (its trigger); her shield blocks a hit each time (its SP)
//   --no-order   an operator's element may land before the element listed before it (default: it waits, since a reaction is the
//                later element's: Nature on Cryo is Corrosion, Cryo on Nature Solidification)
//   --explain    what each step is for, printed: played again without it, the others at the frames they had, what the team loses,
//                which later steps lose it, and through which buffs; which combos it lights, its Stagger, the energy then missing
//   --hold       the site's lists have no times, so a combo that stays dark or comes late may only mean that something before it came
//                too early: the step that lit it while it cooled down, or one of the last attack chains and own battle skills before
//                it, waits as long as the combo lacked. A wait is kept where the team deals more, at expected crits, over the site's
//                time (or its own, where longer). The row's `holds`: which step, how many s; step -1: the pauses come only before the
//                attack chains up to that step. `shut` names every trigger a cooldown shut out
//   --holds      <step>:<s>[,…]: waits given by hand; --say: what the search tries
//
// Each step of the site's list is played as soon as it can start: a Final Strike is the attack chain up to it, the
// controlled operator changes with who attacks, once the last one's attack has hit, a combo or an ultimate that can't start yet waits up to 6 s of later
// steps, then counts as dropped with why. As the site has them: 224 SP at the start, no energy, no resistances, all
// upgrades; its Stagger comes at its Finisher step, so the bar breaks there (`dealt`: the Stagger dealt by then,
// against the site's 320). Combos in the listed order (combo-queue free). Arcane is in the mode (INT or WILL ahead) the team deals more in.
//
// The list is datafield.cc's own and never committed (docs/data-sources.md): one GET of https://api.datafield.cc/v1/teams
// saved as scratch/datafield/teams.json, or wherever EFSIM_DATAFIELD says (an absolute path; a worktree names the main
// checkout's). Its totals are computed in its authors' sheets, not measured in the game: a difference is a lead, never a proof.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { advance, apply, computeStats, createContext, EngineError, FPS, init, landedHits, replayEvent, shortfalls, startsBy, type Build, type GameData, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
/** Run as a script, not imported (cycle.ts plays its rotations with playAt). */
const ENTRY = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ENTRY && printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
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
 * don't always say which one a rotation is for, so it is the one the team deals more in. */
const modes = new Map<Team, boolean>();
/** Arcane with as few of her INT upgrades (`will` false: her WILL upgrades) left out as put her other attribute ahead of it. */
function modeAhead(b: Build, will: boolean): Build {
  const less = will ? 41 : 42;
  const ahead = (x: Build) => { const a = computeStats(data, x).attrs; return (a[42]!.total > a[41]!.total) === will; };
  let x = b;
  for (let i = 0; i < 4 && !ahead(x); i++) x = { ...x, gear: x.gear!.map((g, k) => (k === i ? { ...g, artifice: (data.gear as unknown as Record<string, { lines: { attr: number }[] }>)[g.id]!.lines.slice(1).map((l) => (l.attr === less ? 0 : 3)) } : g)) } as Build;
  for (let l = 8; l >= 1 && !ahead(x); l--) x = { ...x, weapon: { ...x.weapon!, skillLevels: [l, x.weapon!.skillLevels![1], x.weapon!.skillLevels![2]] } } as Build;
  return x;
}

/** The element a skill's hits put on the enemy, and the frame of the first that does. */
const puts = new Map<string, { element: string; frame: number } | undefined>();
function putsOf(op: string, skill: string) {
  if (!puts.has(skill)) {
    const all = (data.kits.operators[op]?.skills.find((s) => s.skillId === skill)?.hits ?? []).flatMap((h) => (h.applies ?? []).flatMap((a) => (a.kind === "infliction" && !["window", "event"].includes(a.element) ? [{ element: a.element as string, frame: Math.min(...(h.frames ?? [0])) }] : [])));
    puts.set(skill, all.sort((a, b) => a.frame - b.frame)[0]);
  }
  return puts.get(skill);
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
/** Frames a step (by its place in the rotation) waits before it is played; at -1 the step the pauses before the chains end with. */
type Holds = ReadonlyMap<number, number>;
const words = new Map<Team, Want[]>();
const stepsOf = (t: Team): Want[] => { let w = words.get(t); if (!w) words.set(t, w = wants(t, Object.fromEntries(namesOf(t).map((n) => [n, operatorId(data, n)])))); return w; };
const pausedChains = (t: Team, holds: Holds) => stepsOf(t).filter((w, i) => w.word === "Final Strike" && i < (holds.get(-1) ?? Infinity)).length;
/** The frames all holds take. */
const heldBy = (holds: Holds) => [...holds].reduce((a, [step, f]) => a + (step < 0 ? 0 : f), 0);
/** A rotation's times: its holds, and the frames before each attack chain. */
interface Plan { holds: Holds; pause: number }
/** One plan played, the bar breaking at the site's first Finisher. */
function playPlan(t: Team, seed: number, trace: boolean, { holds, pause }: Plan) {
  const dealt = playAt(t, seed, false, HUGE, pause, holds, true).dealt;
  return { ...playAt(t, seed, trace, dealt === undefined ? 320 : Math.max(20, dealt - 0.01), pause, holds), dealt, pause: pause / FPS, own: 0 };
}
/** `--hold`: the holds that make the most of it, found one combo at a time. */
function planFor(t: Team): Plan {
  const base = play(t, 0, false), chains = pausedChains(t, new Map()) || 1;
  const pauseOf = (holds: Holds) => Math.max(0, Math.round((base.pause * FPS * chains - heldBy(holds)) / (pausedChains(t, holds) || 1)));
  const run = (holds: Holds) => { const r = playPlan(t, 0, false, { holds, pause: pauseOf(holds) }); return { ...r, dps: r.dmg.reduce((a, b) => a + b, 0) / Math.max(r.time, Number(t.time)) }; };
  let best: Holds = new Map(), now = run(best);
  const steps = stepsOf(t), burst = steps.findIndex((w) => w.word === "Finisher"), up = steps.slice(0, burst).findIndex((w, i) => /^ultimate/i.test(w.word) && i > steps.length / 3);
  for (const until of new Set([Math.round(steps.length / 2), burst, up].filter((x) => x > 0))) {
    const holds = new Map([[-1, until]]), r = pausedChains(t, holds) ? run(holds) : now;
    if (args.includes("--say")) console.error(`pauses up to step ${until} → ${r.played} ${r.dps.toFixed(0)}, was ${now.played} ${now.dps.toFixed(0)}`);
    if (r.dps > now.dps * 1.005) { best = holds; now = r; }
  }
  const tried: number[] = [];
  for (let i = 0; i < 10; i++) {
    const waits = now.late.filter((l) => /combo/i.test(l.word) && l.by > 1).map((l) => ({ step: l.step, lacks: l.by, shut: [] as Shut[] }));
    const dark = now.dropped.filter((d) => /combo/i.test(d.word)).map((d) => ({ step: d.step, lacks: Math.min(...[Number(/cooling ([0-9.]+)/.exec(d.why)?.[1] ?? Infinity), ...(d.shut ?? []).map((s) => s.left)]), shut: d.shut ?? [] }));
    const next = [...waits, ...dark].filter((x) => x.lacks < 12 && tried.filter((s) => s === x.step).length < 2).sort((a, b) => b.lacks - a.lacks)[0];
    if (!next) break;
    tried.push(next.step);
    const lit = next.shut.filter((s) => s.step !== undefined).sort((a, b) => a.left - b.left).slice(0, 1).map((s) => [s.step!, s.left] as const);
    const starts = now.breaks.filter((s) => s < next.step).slice(-5).map((s) => [s, next.lacks] as const);
    let found: { holds: Holds; r: typeof now } | undefined;
    for (const [step, s] of new Map([...starts, ...lit])) {
      // The pauses before the chains get shorter by what the hold takes, so a little more than what the combo lacked.
      const holds = new Map(best).set(step, (best.get(step) ?? 0) + Math.ceil(s * 1.15 * FPS) + 6), r = run(holds), than = found?.r ?? now;
      if (args.includes("--say")) console.error(`step ${next.step} lacks ${next.lacks.toFixed(1)}: ${step} +${s.toFixed(1)} → ${r.played} ${r.dps.toFixed(0)}, was ${than.played} ${than.dps.toFixed(0)}`);
      if (r.dps > than.dps * 1.005) found = { holds, r };
    }
    if (found) { best = found.holds; now = found.r; } else tried.push(next.step);
  }
  return { holds: best, pause: pauseOf(best) };
}
/** A trigger the combo's cooldown shut out: s before the cooldown's end, what it was, and the step that made it. */
type Shut = { left: number; at: number; event: string; step?: number; by?: string };
/** A first pass without a break gives the Stagger dealt by the site's first Finisher; the second breaks the bar there. */
function play(t: Team, seed: number, trace: boolean, holds: Holds = new Map()) {
  // The site's clock counts dodges and delays: an even pause before each attack chain, until the fight lasts as long.
  let pause = 0, bar = 320, dealt: number | undefined, own = 0;
  const chains = pausedChains(t, holds) || 1;
  const goal = Number(t.time);
  for (let i = 0; i < (args.includes("--fast") ? 1 : 6); i++) {
    dealt = playAt(t, seed, false, HUGE, pause, holds, true).dealt;
    bar = dealt === undefined ? 320 : Math.max(20, dealt - 0.01);
    const time = playAt(t, seed, false, bar, pause, holds).time;
    if (i === 0) own = time; if (args.includes("--trace")) console.error(`pass ${i}: pause ${pause.toFixed(1)} frames, time ${time.toFixed(1)}, Stagger ${dealt}, ${Date.now() - T0} ms`);
    if (args.includes("--fast") || Math.abs(goal - time) < 1 || i === 5) break;
    pause = Math.max(0, pause + ((goal - time) * FPS) / chains);
  }
  return { ...playAt(t, seed, trace, bar, Math.round(pause), holds), dealt, pause: pause / FPS, own };
}
/** The rotation without some steps (`--explain`), the others at the frames they had. */
interface Less { readonly out: ReadonlySet<number>; readonly at: ReadonlyMap<number, number>; readonly noTouch?: true }
/**
 * What an importer plays under: the fight's length in s, the combos' order, other builds than the site's, and `quick`: a step
 * that plainly can't start (an unlit combo, a shot on the ground, a Finisher without a Stagger) is refused without a wait.
 */
export const settings: { horizon: number; order: "free" | "queue"; builds?: readonly Build[]; quick: boolean } = { horizon: 200, order: "free", quick: false };
/** `toBreak`: only up to the first Finisher, for the Stagger dealt by then. */
const IN_THE_AIR = 25;
function playAt(t: Team, seed: number, trace: boolean, bar: number, pause: number, holds: Holds, toBreak = false, less?: Less) {
  const names = namesOf(t);
  const id = Object.fromEntries(names.map((n) => [n, operatorId(data, n)])) as Record<string, string>;
  const steps = wants(t, id);
  const lead = steps.find((s) => s.control || s.skills[0] === "swap")?.op ?? id[names[0]!]!;
  const scenario = {
    team: names.map((n, i) => ({
      operator: id[n]!, level: 90, promotion: 4, potential: Number(t[`P ${i + 1}`]), skillLevels: { basic: 12, battle: 12, combo: 12, ultimate: 12 },
      weapon: { id: need(weapons, String(t[`Weapon ${i + 1}`])), level: 90, skillLevels: [9, 9, Number(t[`Level weapon ${i + 1}`])] },
      gear: [1, 2, 3, 4].map((k) => ({ id: need(gears, String(t[`Gear_${i + 1}-${k}`])), artifice: [3, 3, 3] })),
    }) as Build).map((b, i) => (settings.builds ? settings.builds.find((x) => x.operator === b.operator)! : names[i] === "Arcane" && modes.has(t) ? modeAhead(b, modes.get(t)!) : b)),
    target: { enemy: "eny_0051_rodin", level: 90 }, controlled: lead, durationFrames: settings.horizon * FPS, rotation: [],
    stageSp: { start: 224 }, recordWindows: true, ...((flag("--mods") || args.includes("--explain")) && { keepInputs: true }),
    options: { crit: seed ? "rolled" : "expected", seed, teammateAttacks: flag("--teammates") !== undefined, assume: { "combo-queue": settings.order } },
  } as unknown as TimelineScenario;
  const ctx = createContext(withBar(bar), scenario);
  let dealt: number | undefined;
  let st: TimelineState = init(ctx);
  let why = "";
  const battle = new Set(names.flatMap((n) => data.kits.operators[id[n]!]!.skills.filter((s) => s.kind === "battle").map((s) => s.skillId)));
  const given: Record<string, number> = {};
  /** The attack the controlled operator is in: nobody changes away before it hits (a Final Strike is the controlled operator's only then). */
  let swing: { op: string; skill: string; from: number } | undefined;
  // One refill an ultimate: a kit that empties the bar again on the way (Arcane's array) is refused, not refilled for ever.
  let filling = false;
  const settle = () => {
    if (!swing) return;
    const { op, skill, from } = swing;
    swing = undefined;
    for (let i = 0; i < 2 * FPS && !landedHits(st).some((h) => h.operator === op && h.skillId === skill && h.frame > from); i++) st = advance(ctx, st, st.frame + 1);
  };
  let ahead: { of: TimelineState; to: number; is: TimelineState } | undefined;
  const soon = (to: number) => { if (ahead?.of !== st || ahead.to !== to) ahead = { of: st, to, is: advance(ctx, st, to) }; return ahead.is; };
  const plainly = (op: string, skill: string, from: number): string | undefined => {
    const lit = (x: TimelineState) => Object.entries(x.comboWindow).some(([k, w]) => k.startsWith(op) && w.until >= from);
    if (/combo_/.test(skill) && !lit(st) && !lit(soon(from + 45))) return "not lit";
    if (/floating_attack/.test(skill) && !JSON.stringify(st.buffs).includes("hovering")) return "not hovering";
    return /power_attack/.test(skill) && st.stagger.until === null && soon(from + 45).stagger.until === null ? "no Stagger" : undefined;
  };
  const at = (op: string, skill: string, frame?: number): boolean => {
    if (skill === "swap" && st.controlled !== op) settle();
    // A battle skill waits for its SP; the rest starts within five seconds (a teammate's time stop) or not at all.
    const limit = Math.max(frame ?? 0, st.frame) + (settings.quick ? (battle.has(skill) ? 6 : 3) : battle.has(skill) ? 15 : 5) * FPS;
    const no = settings.quick ? plainly(op, skill, Math.max(frame ?? 0, st.frame)) : undefined;
    if (no) { why = no; return false; }
    // Nothing shortens a cooldown by five seconds and more within that time: no need to play it out.
    if (/combo/.test(skill) && (st.readyAt[skill] ?? 0) > limit + 5 * FPS) { why = "not possible yet"; return false; }
    if (skill !== "swap" && !startsBy(ctx, st, { operator: op, skill, ...(frame !== undefined ? { at: frame } : {}) }, limit)) { why = "not possible yet"; if (/ultimate/.test(skill)) try { apply(ctx, st, { operator: op, skill }); } catch (e) { why = (e as Error).message.replace(/^.*?: .*?: /, "").slice(0, 120); const lack = args.includes("--charged") && !filling && /needs ([0-9.]+) ultimate energy, ([0-9.]+)/.exec((e as Error).message);
      if (lack) { const [cost, has, name] = [Number(lack[1]), st.energy[op] ?? 0, nameOf(op)], was = st; st = { ...st, energy: { ...st.energy, [op]: cost + 0.01 } }; filling = true; const ok = at(op, skill, frame); filling = false; if (ok) { given[name] = (given[name] ?? 0) + cost - has; return true; } st = was; } } return false; }
    try { st = apply(ctx, st, { operator: op, skill, ...(frame !== undefined ? { at: frame } : {}) }); return true; } catch (e) { if (!(e instanceof EngineError)) throw e; why = e.message; return false; }
  };
  // The steps a person can put off: the attack chains and the battle skills of who attacks.
  const breaks = steps.flatMap((w, i) => (w.chain || (w.op === lead && battle.has(w.skills[0]!)) || w.word === "Finisher" ? [i] : []));
  const log: string[] = [], dropped: { who: string; word: string; why: string; step: number; at: number; shut?: Shut[]; opened?: string }[] = [], late: { who: string; word: string; by: number; step: number }[] = [];
  const started: { step: number; op: string; frame: number; cast: number }[] = [], was = new Map<number, TimelineState>();
  const nameOf = (op: string) => names.find((n) => id[n] === op)!;
  type Pend = { w: Want; since: number; why: string };
  let pending: Pend[] = [];
  let lastStart = 0, idle = 0, played = 0;
  const did = (w: Want, skill: string) => { const s = st.casts.at(-1)?.frame ?? st.frame; started.push({ step: steps.indexOf(w), op: w.op, frame: s, cast: st.casts.length - 1 }); if (trace) log.push(`${(s / FPS).toFixed(1)}s ${nameOf(w.op)} ${w.word}${w.skills.length > 1 ? ` (${skill.split("_").slice(3).join("_")})` : ""}`); lastStart = Math.max(lastStart, s); if (w.chain || w.word === "Finisher") swing = { op: w.op, skill, from: s }; };
  const tryOne = (w: Want, frame?: number) => { for (const k of w.skills) if (at(w.op, k, frame)) { did(w, k); return true; } return false; };
  /** A reaction is the later element's (Nature on Cryo: Corrosion; Cryo on Nature: Solidification), so an element listed after another lands after it. */
  const inOrder = (w: Want) => {
    const mine = w.skills.map((k) => putsOf(w.op, k)).find((x) => x);
    if (!mine || less || args.includes("--no-order")) return;
    const ahead = () => st.scheduled.some((h) => { if (h.kind !== "hit" || h.operator === w.op) return false; const p = putsOf(h.operator, h.skillId); return p !== undefined && p.element !== mine.element && h.frame >= st.frame + mine.frame; });
    for (let i = 0; i < 2 * FPS && ahead(); i++) st = advance(ctx, st, st.frame + 1);
  };
  /** `--touch`: what the site takes for granted and no press makes: the controlled operator walks onto Kay's thrown weapons (one a
   * second, from 2 s after the throw), and is hit where Purrchena's combo is listed (its trigger); her shield blocks a hit before
   * each headbutt (its SP). */
  const kay = id.Kay, pickup = kay === undefined ? undefined : (data.kits.operators[kay]!.triggers ?? []).find((t) => t.on.event === "pickup")?.on;
  let picked = 0;
  const touch = (w: Want) => {
    if (!args.includes("--touch") || less?.noTouch) return;
    const frame = st.frame;
    if (pickup?.event === "pickup" && (st.stacks[kay!]?.weapons ?? 3) < 3 && frame - Math.max(picked, (started.findLast((s) => s.op === kay && /combo/i.test(steps[s.step]!.word))?.frame ?? frame) + FPS) >= FPS) {
      st = replayEvent(ctx, st, frame, (s) => ({ type: "pickup", frame, operator: s.controlled, entity: pickup.entity }));
      picked = frame;
    }
    if (w.word === "Skill headbutt") st = replayEvent(ctx, st, frame, () => ({ type: "attacked", frame, operator: w.op, element: "physical", controlled: st.controlled === w.op }));
    if (/combo/i.test(w.word) && (st.readyAt[w.skills[0]!] ?? 0) <= frame && (data.kits.operators[w.op]!.triggers ?? []).some((t) => t.on.event === "attacked" && t.do.some((x) => x.kind === "openCombo")))
      st = replayEvent(ctx, st, frame, (s) => ({ type: "attacked", frame, operator: s.controlled, element: "physical", controlled: true }));
  };
  const retry = () => { pending = pending.filter((p) => {
    if (st.frame - p.since > 6 * FPS) { dropped.push({ who: nameOf(p.w.op), word: p.w.word, why: p.why, step: steps.indexOf(p.w), at: p.since }); return false; } if (!tryOne(p.w, st.frame)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (st.frame - p.since) / FPS, step: steps.indexOf(p.w) }); played++; return false; }); };
  // Played again, a step that came late takes its place where it came; one that never started stays behind the step before it.
  let rank = -1;
  const ranks = steps.map((_, i) => { const r = less ? [...less.at.keys()].indexOf(i) : i; return r < 0 ? rank : (rank = r); });
  for (const [step, w] of [...steps.entries()].sort((a, b) => ranks[a[0]]! - ranks[b[0]]!)) {
    if (less?.out.has(step)) continue;
    const hold = less ? (less.at.get(step) ?? 0) - st.frame : (holds.get(step) ?? 0);
    if (hold > 0) { retry(); st = advance(ctx, st, st.frame + hold); }
    if (!less && pause >= 1 && w.word === "Final Strike" && step < (holds.get(-1) ?? Infinity)) { retry(); st = advance(ctx, st, st.frame + Math.round(pause)); }
    retry();
    was.set(step, st);
    const before = st.frame;
    if (w.word === "Finisher") {
      // The break is the last hit's before it: what is in the air lands first.
      st = advance(ctx, st, st.frame + IN_THE_AIR);
      if (bar === HUGE) { dealt ??= HUGE - st.stagger.poise; if (toBreak) break; continue; }
    }
    // An operator's steps keep their order: one that waits (an ultimate's energy) is given a moment before the next.
    if (!w.chain && pending.some((p) => p.w.op === w.op && p.w.word !== w.word)) for (const x of LATER) { if (!pending.some((p) => p.w.op === w.op)) break; pending = pending.filter((p) => { if (p.w.op !== w.op || !tryOne(p.w, before + x)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (before + x - p.since) / FPS, step: steps.indexOf(p.w) }); played++; return false; }); }
    if (w.control && st.controlled !== w.op) at(w.op, "swap");
    touch(w);
    inOrder(w);
    if (w.chain) {
      let n = 0;
      for (const k of w.skills) { if (n) retry(); if (at(w.op, k)) { did(w, k); n++; } }
      if (n) played++; else dropped.push({ who: nameOf(w.op), word: w.word, why, step, at: before });
    } else if (tryOne(w)) { played++; const by = ((st.casts.at(-1)?.frame ?? before) - before) / FPS; if (by > 0.5 && /combo/i.test(w.word)) late.push({ who: nameOf(w.op), word: w.word, by, step }); }
    else if (w.optional) continue;
    else if (w.control) dropped.push({ who: nameOf(w.op), word: w.word, why, step, at: before });
    else {
      // A combo that stays dark: still cooling (how long yet), or nothing lit it.
      const cooling = Math.max(...w.skills.map((s) => ((st.readyAt[s] ?? 0) - before) / FPS));
      const first = !/combo/.test(w.skills[0]!) ? why : cooling > 0 ? `cooling ${cooling.toFixed(1)} s` : "not lit";
      const d = LATER.find((x) => tryOne(w, before + x));
      if (d !== undefined) { played++; late.push({ who: nameOf(w.op), word: w.word, by: d / FPS, step }); }
      else pending.push({ w, since: st.frame, why: first });
    }
    if (st.frame - before > 2.5 * FPS && !w.chain) { idle += (st.frame - before) / FPS; if (trace) log.push(`   (waited ${((st.frame - before) / FPS).toFixed(1)} s)`); }
  }
  for (const x of [0, 30, 60, 90]) { const f = st.frame + x; pending = pending.filter((p) => { if (!tryOne(p.w, f)) return true; late.push({ who: nameOf(p.w.op), word: p.w.word, by: (f - p.since) / FPS, step: steps.indexOf(p.w) }); played++; return false; }); }
  for (const p of pending) dropped.push({ who: nameOf(p.w.op), word: p.w.word, why: p.why, step: steps.indexOf(p.w), at: p.since });
  st = advance(ctx, st, Math.max(st.frame, lastStart + 6 * FPS));
  // What a dark combo's window saw since its last use, up to 6 s past its step.
  for (const d of dropped.filter((x) => /combo/i.test(x.word))) {
    const mine = (st.windowEvents ?? []).filter((e) => (e.key === id[d.who] || e.key.startsWith(`${id[d.who]}>`)) && e.frame <= d.at + 6 * FPS);
    const since = mine.slice(mine.findLastIndex((e) => e.kind === "used") + 1);
    const label = (e: (typeof since)[number]) => `${e.by}: ${e.event?.what ?? e.event?.kind ?? e.event?.type ?? "?"}`;
    d.shut = since.filter((e) => e.kind === "shut").map((e) => {
      const from = started.filter((s) => s.frame <= e.frame && s.op === e.event?.operator).at(-1);
      return { left: (e.ready! - e.frame) / FPS, at: e.frame / FPS, event: label(e), ...(from ? { step: from.step, by: `${nameOf(from.op)} ${steps[from.step]!.word}` } : {}) };
    });
    const open = since.filter((e) => e.kind === "opened" || e.kind === "refreshed").at(-1);
    if (open) d.opened = `${(open.frame / FPS).toFixed(1)}–${(open.until! / FPS).toFixed(1)} s, ${label(open)}`;
  }
  const mods = trace ? flag("--mods") : undefined;
  if (mods) for (const h of landedHits(st)) {
    if (!`${nameOf(h.operator)}|${h.skillId}|${h.hitId}`.includes(mods) || !h.inputs) continue;
    const m = (h.inputs.options.modifiers ?? []).filter((x) => x.zone !== "attribute").map((x) => { const y = x; return `${x.zone}${x.element ? `:${x.element}` : ""} ${(x.value * 100).toFixed(1)} ${y.kitBuff ? `${nameOf(y.kitBuff.owner) ?? y.kitBuff.owner}.${y.kitBuff.id}` : x.source}`; });
    log.push(`${(h.frame / FPS).toFixed(1)}s ${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${h.hitId} ${Math.round(h.exact)} [${h.inputs.options.staggered ? "Staggered" : "not Staggered"}${JSON.stringify(h.inputs.options.situation?.consumed ?? "")}] ${m.join("; ")}`);
  }
  const dmg = names.map(() => 0), by: Record<string, number> = {};
  for (const h of landedHits(st)) { const i = names.findIndex((n) => id[n] === h.operator); if (i < 0) continue; dmg[i]! += h.exact; const k = `${names[i]}|${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}|${h.hitId}`; by[k] = (by[k] ?? 0) + h.exact; }
  /** The Arts Bursts' damage, which the site's Burst column is (Si's own burst isn't one). */
  const burst = Object.entries(by).reduce((a, [k, x]) => a + (/\|burst$|reaction:burst/.test(k) ? x : 0), 0);
  return { names, dmg, by, burst, time: lastStart / FPS + 1, steps: steps.length, played, dropped, late, idle, log, dealt, given, breaks, st, started, was };
}

/** `--explain`: what each step is for. The rotation is played at expected crits, then again without the step, every other step at the
 * frame it had: what the team loses, which later steps lose it, and which buffs and states those hits then lack. */
function explain(t: Team, plan: Plan): void {
  type Run = ReturnType<typeof playAt>;
  const bars = playPlan(t, 0, false, plan), barOf = (d: number | undefined) => (d === undefined ? 320 : Math.max(20, d - 0.01));
  const base = playAt(t, 0, false, barOf(bars.dealt), plan.pause, plan.holds);
  const steps = stepsOf(t), names = namesOf(t), ids = names.map((n) => operatorId(data, n)), name = (op: string) => names[ids.indexOf(op)] ?? op;
  const at = new Map<number, number>();
  // (Before a Finisher playAt waits for what is in the air: its step begins that much sooner.)
  for (const s of base.started) if (!at.has(s.step)) at.set(s.step, s.frame - (steps[s.step]!.word === "Finisher" ? IN_THE_AIR : 0));
  // Steps that are one thing to a player: a run of shots.
  const groups: number[][] = [];
  for (const [i, w] of steps.entries()) { const g = groups.at(-1), p = g && steps[g.at(-1)!]!; if (p && /power shot/i.test(w.word) && /power shot/i.test(p.word) && p.op === w.op) g.push(i); else groups.push([i]); }
  const groupOf = (step: number) => groups.findIndex((g) => g.includes(step));
  const label = (g: number) => { const l = groups[g]!, w = steps[l[0]!]!; return `${g + 1} ${name(w.op)} ${w.word}${l.length > 1 ? ` ×${l.length}` : ""}`; };
  const total = (r: Run) => r.dmg.reduce((a, b) => a + b, 0), all = total(base);
  /** Each hit by the group whose cast it is (-1: nobody's step, an own attack or a status), and where it stands among the same. */
  const hitsOf = (r: Run) => {
    const cast = new Map(r.started.map((s) => [s.cast, groupOf(s.step)])), n = new Map<string, number>();
    return new Map(landedHits(r.st).filter((h) => ids.includes(h.operator)).map((h) => {
      const g = (h.cast !== undefined ? cast.get(h.cast) : undefined) ?? -1, k = `${g}|${h.operator}|${h.skillId}|${h.hitId}`, i = n.get(k) ?? 0;
      n.set(k, i + 1);
      return [`${k}|${i}`, { h, g }] as const;
    }));
  };
  const buffName = (m: { kitBuff?: { owner: string; id: string }; source: string }) => {
    if (!m.kitBuff) return m.source;
    const kit = Object.entries(data.kits.equipment).filter(([k]) => m.kitBuff!.id.startsWith(`${k}.`)).map(([, x]) => x) as unknown as { buffs?: { id: string; label?: string }[] }[];
    const id = m.kitBuff.id.split(".").at(-1)!;
    return `${name(m.kitBuff.owner)}'s ${(data.kits.operators[m.kitBuff.owner]?.buffs ?? []).find((b) => b.id === m.kitBuff!.id)?.label ?? kit.flatMap((k) => k.buffs ?? []).find((b) => b.id === id)?.label ?? m.kitBuff.id}`;
  };
  const before = hitsOf(base), pct = (x: number) => `${((x / all) * 100).toFixed(1)}%`;
  console.log(`${names.join(", ")}: ${base.played} of ${base.steps} steps, ${(all / 1e6).toFixed(2)} million in ${base.time.toFixed(0)} s (the site: ${(Number(t["Team DMG"]) / 1e6).toFixed(2)} in ${Number(t.time).toFixed(0)} s)`);
  // The same with nothing left out has to be the same rotation, or every step's loss is off by the difference.
  // Its bar is the original's, less the Stagger the step left out dealt: marks on it light combos (Akekuri's), so it isn't fitted afresh.
  const toBreak = (less: Less) => playAt(t, 0, false, HUGE, 0, new Map(), true, less).dealt;
  const same: Less = { out: new Set(), at }, sameDealt = toBreak(same);
  const without = (less: Less, dealt = toBreak(less)) => playAt(t, 0, false, dealt === undefined || sameDealt === undefined ? barOf(dealt) : Math.max(20, barOf(bars.dealt) + dealt - sameDealt), 0, new Map(), false, less);
  const again = without(same, sameDealt);
  console.log(`Nothing left out: ${pct(total(again) - all)}`);
  if (args.includes("--say")) for (const [i, s] of base.started.entries()) { const o = again.started[i]; if (o?.frame !== s.frame || o.step !== s.step) console.log(`   ${label(groupOf(s.step))}: ${(s.frame / FPS).toFixed(2)} s, again ${o ? `${label(groupOf(o.step))} ${(o.frame / FPS).toFixed(2)}` : "-"} s`); }
  if (names.includes("Kay") && args.includes("--touch")) {
    const less: Less = { out: new Set(), at, noTouch: true };
    const run = without(less);
    console.log(`Kay's weapons picked up by her battle skill alone: ${pct(total(run) - all)}${run.dropped.length ? `; doesn't play: ${[...new Set(run.dropped.map((d) => `${label(groupOf(d.step))} (${d.why})`))].join("; ")}` : ""}`);
  }
  for (const [g, l] of groups.entries()) {
    const less: Less = { out: new Set(l), at };
    const dealt = toBreak(less), run = without(less, dealt), after = hitsOf(run);
    const own = [...before.values()].filter((x) => x.g === g).reduce((a, x) => a + x.h.exact, 0);
    const start = base.started.find((s) => s.step === l[0])?.frame, was = base.was.get(l[0]!)!, sp = was.sp;
    const stacks = ids.flatMap((op) => Object.entries(was.stacks[op] ?? {}).filter(([, n]) => n > 0).map(([k, n]) => `${name(op)}'s ${(data.kits.operators[op]!.stacks ?? []).find((s) => s.id === k)?.label ?? k} ${n}`));
    const enemy = [...(was.enemy.infliction ? [`${was.enemy.infliction.element} ×${was.enemy.infliction.stacks}`] : []), ...was.enemy.statuses.map((s) => `${s.status} ${s.level} (${((s.expiresAt - was.frame) / FPS).toFixed(0)} s left)`)];
    const lost = new Map<number, number>(), why = new Map<string, number>();
    for (const [k, { h, g: to }] of before) {
      if (to === g) continue;
      const other = after.get(k)?.h, d = h.exact - (other?.exact ?? 0);
      lost.set(to, (lost.get(to) ?? 0) + d);
      if (!other || d < h.exact * 0.005) continue;
      const mods = (x: typeof h) => { const m = new Map<string, number>(); for (const y of x.inputs?.options.modifiers ?? []) { const n = `${buffName(y)} (${y.zone})`; m.set(n, (m.get(n) ?? 0) + y.value); } if (x.inputs?.options.staggered) m.set("Staggered", 1); return m; };
      const now = mods(other);
      for (const [n, v] of mods(h)) if (v - (now.get(n) ?? 0) > 1e-6) why.set(n, (why.get(n) ?? 0) + d);
    }
    for (const [k, { h, g: to }] of after) if (!before.has(k)) lost.set(to, (lost.get(to) ?? 0) - h.exact);
    const lit = base.started.filter((s) => /combo/i.test(steps[s.step]!.word) && groupOf(s.step) !== g).filter((s) => {
      const open = (base.st.windowEvents ?? []).filter((e) => (e.key === s.op || e.key.startsWith(`${s.op}>`)) && e.frame <= s.frame && ["opened", "refreshed", "replaced"].includes(e.kind)).at(-1);
      const from = open && base.started.filter((x) => x.op === open.event?.operator && x.frame <= open.frame).at(-1);
      return from && groupOf(from.step) === g;
    }).map((s) => label(groupOf(s.step)));
    const gone = run.dropped.filter((d) => !base.dropped.some((x) => x.step === d.step)).map((d) => `${label(groupOf(d.step))} (${d.why})`);
    const short = Object.entries(run.given).map(([n, e]) => [n, e - (base.given[n] ?? 0)] as const).filter(([, e]) => e > 1);
    const top = [...lost].filter(([, d]) => Math.abs(d) > all * 0.002).sort((a, b) => b[1] - a[1]).slice(0, 5);
    console.log(`${label(g)}  at ${start === undefined ? "-" : (start / FPS).toFixed(1)} s, SP ${sp.toFixed(0)}: own ${pct(own)}, without it ${pct(total(run) - all)}`);
    console.log(`     before it: enemy ${enemy.join(", ") || "clean"}; ${stacks.join(", ") || "no stacks"}`);
    if (lit.length) console.log(`     lights ${[...new Set(lit)].join(", ")}`);
    if (gone.length) console.log(`     then doesn't play: ${[...new Set(gone)].join("; ")}`);
    if (short.length) console.log(`     energy then missing: ${short.map(([n, e]) => `${n} ${e.toFixed(0)}`).join(", ")}`);
    if (base.dealt !== undefined || bars.dealt !== undefined) { const p = (bars.dealt ?? 0) - (dealt ?? 0); if (p > 3) console.log(`     Stagger ${p.toFixed(0)} of ${(bars.dealt ?? 0).toFixed(0)}`); }
    if (top.length) console.log(`     for ${top.map(([to, d]) => `${to < 0 ? "own attacks and statuses" : label(to)} ${pct(d)}`).join(", ")}`);
    const w = [...why].sort((a, b) => b[1] - a[1]).filter(([, d]) => d > all * 0.002).slice(0, 5);
    if (w.length) console.log(`     through ${w.map(([n, d]) => `${n} ${pct(d)}`).join(", ")}`);
  }
}

/** Every rotation of the site's that has steps, but Argent Flow's teams (no kit). */
export const siteTeams = (): Team[] => (JSON.parse(readFileSync(TEAMS, "utf8")) as Team[]).filter((t) => String(t.team_rotation ?? "").trim() && !namesOf(t).includes("Argent Flow"));
export { modes, namesOf, playAt, type Team };

function main(): void {
  const teams = siteTeams();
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
      const mode = flag("--mode");
      if (names.includes("Arcane") && mode) modes.set(t, mode === "will");
      else if (names.includes("Arcane")) {
        const [as, other] = [noteAsks(t), !noteAsks(t)].map((will) => { modes.set(t, will); const r = play(t, 0, false); return r.dmg.reduce((a, b) => a + b, 0) / Math.max(r.time, Number(t.time)); });
        modes.set(t, other! > as! ? !noteAsks(t) : noteAsks(t));
      }
      const given = flag("--holds");
      const plan = args.includes("--hold") ? planFor(t) : undefined;
      const holds: Holds = plan?.holds ?? (given ? new Map(given.split(",").map((x) => x.split(":").map(Number)).map(([k, s]) => [k!, Math.round(s! * FPS)])) : new Map());
      if (args.includes("--explain")) { const p = play(t, 0, false, holds); explain(t, plan ?? { holds, pause: Math.round(p.pause * FPS) }); continue; }
      const runs = (args.includes("--expected") ? [0] : trace || args.includes("--one") ? [1] : [1, 2, 3]).map((s) => (plan ? playPlan(t, s, trace, plan) : play(t, s, trace, holds)));
      const m = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
      const by: Record<string, number> = {};
      for (const r of runs) for (const [k, v] of Object.entries(r.by)) by[k] = (by[k] ?? 0) + v / runs.length;
      const ours = { total: m((r) => r.dmg.reduce((a, b) => a + b, 0)), time: m((r) => r.time), dmg: names.map((_, k) => m((r) => r.dmg[k]!)), burst: m((r) => r.burst) };
      const a = runs[0]!;
      appendFileSync(out, `${JSON.stringify({ i, names, ...(modes.has(t) && { will: modes.get(t), noted: noteAsks(t) }), p: [1, 2, 3, 4].map((k) => t[`P ${k}`]), site, ours, steps: a.steps, played: a.played, dropped: a.dropped, late: a.late, idle: a.idle, given: a.given, owes: shortfalls(a.was.get(0)!, a.st).map((s) => [s.operator === undefined ? "" : names.find((n) => operatorId(data, n) === s.operator), s.what, Math.round(s.start), Math.round(s.end)]), ...(args.includes("--hold") && { holds: [...holds].map(([k, f]) => [k, k < 0 ? f : f / FPS]) }), dealt: a.dealt, pause: a.pause, own: a.own, by })}\n`);
      if (trace) { console.log(a.log.join("\n")); console.log(`site ${site.total.toFixed(0)} in ${site.time.toFixed(1)} s; ours ${ours.total.toFixed(0)} in ${ours.time.toFixed(1)} s; ${a.played} of ${a.steps} steps; Stagger by the Finisher ${a.dealt?.toFixed(0) ?? "-"}; pause ${a.pause.toFixed(2)} s a chain, without it ${a.own.toFixed(1)} s`); names.forEach((n, k) => console.log(`  ${n.padEnd(12)} site ${site.dmg[k]!.toFixed(0).padStart(9)} ours ${ours.dmg[k]!.toFixed(0).padStart(9)} ×${(ours.dmg[k]! / site.dmg[k]!).toFixed(2)}`)); for (const d of a.dropped) console.log(`  dropped ${d.who} ${d.word}: ${d.why.slice(0, 150)}`); }
    } catch (e) { appendFileSync(out, `${JSON.stringify({ i, names, site, error: String((e as Error).message).slice(0, 300) })}\n`); if (args.includes("--trace")) throw e; }
  }
}
if (ENTRY) main();
