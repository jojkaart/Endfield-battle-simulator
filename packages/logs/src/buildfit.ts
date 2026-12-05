// `efsim zmdlogs fit-build`: the build inputs a ZMDLogs export omits or may have wrong (attribute nodes, the weapon's
// level, food; with `skillLevels` each skill group's level as a single change, round 28), fitted to an operator's hits. Each candidate build is scored by how many of the operator's landed kit
// hits its primary reading gives within the log check's ±1 (the reading recomputed with the candidate's panel:
// landingDamage, so a food's DMG and crit lines count as well as ATK), and separately on the clean ones: those where the
// log's listing and the engine's modifiers agree (no logDifferences), whose error can only be the build's. The exported
// build is scored too: an override (LogFixture.buildOverrides) is worth writing only when a candidate fits clearly more.
//
// It replaces hand fits in notes (docs/open-problems.md, "build offsets"): the counts are the evidence an override's
// `why` cites. Not searched together: gear artifice; skill levels only as single changes with `skillLevels` (the export
// gives them, but not for the virtual Endministrator, whose 12s are the importer's assumption); the operator's level only with
// `levels` (beside the nodes and the weapon's level, its food as exported: 99fb's Purrchena); each weapon
// skill level and each potential is scored as a single change beside the combinations (round 20, the build-fits report
// point 2: 04d4's Ember fit exactly at weapon skill 1 level 9, which only `--pairs` named, unscored), with its panel's
// lines only (a weapon skill's or a potential's kit buff isn't replayed again); `--pairs` (buildChanges, round 16)
// counts the single changes and pairs of that wider space whose ATK gives the
// operator's offset, so "one constant, many explanations" shows before an override is written. The weapon's level is
// bounded by its logged skill levels (round 34, the round-36-refresh report point 4: @efsim/data weaponLevelBounds,
// WeaponBreakThroughTemplateTable's skillLevelBounds per breakthrough stage): only the levels a stage holding every
// skill level allows are tried (and the exported one), and the report says which.

import { weaponLevelBounds, type WeaponLevelBounds } from "@efsim/data";
import { computeStats, DEFAULT_STAT_OPTIONS, foodOf, landingDamage, readingDoesNotApply, roundDamage, SKILL_TYPES, type Build, type GameData, type SkillType, type StatPanel } from "@efsim/engine";
import { promotionAmbiguous, type LogFixture, type LogHit } from "./zmdlogs.ts";
import { engineCheck, logDifferences, readingBasis, type Reading } from "./enginecheck.ts";
import { placeHits } from "./logcasts.ts";
import { hitPlace, logBuffReplay } from "./logcheck.ts";
import { fixtureData, readsIn } from "./fixturedata.ts";

/** One landed kit hit: its primary reading, which a candidate panel is put into; clean when the log and the engine agree on its modifiers. */
interface FitHit {
  readonly hit: LogHit;
  readonly reading: Reading;
  readonly clean: boolean;
}

/** The fields a candidate changes from the exported build (`food: null`: none); the shape of a fixture's BuildOverride.set. */
export interface BuildFitSet {
  /** The operator's level and promotion (one input: `--levels`, a level row of the data), set together. */
  readonly level?: number;
  readonly promotion?: number;
  readonly attributeNodes?: number;
  readonly weapon?: { readonly level?: number; readonly skillLevels?: readonly number[] };
  readonly food?: string | null;
  readonly potential?: number;
  /** Only the skill groups it changes (`skillLevels`: a roster entry without them, the virtual Endministrator). */
  readonly skillLevels?: Readonly<Partial<Record<SkillType, number>>>;
}

/** The skill levels `fitBuild`'s `skillLevels` tries per group (the game's 1–12). */
export const FIT_SKILL_LEVELS = Array.from({ length: 12 }, (_, i) => i + 1);

export interface BuildCandidate {
  readonly set: BuildFitSet;
  readonly label: string;
  /** How many inputs it changes from the exported build (a weapon's level and its skill levels count apart). */
  readonly inputs: number;
  /** Landed hits within ±1 of the candidate's reading. */
  readonly fits: number;
  /** Of them, clean hits. */
  readonly cleanFits: number;
  /** Median of logged / the candidate's reading over the clean hits (over every landed hit without one). */
  readonly median: number;
}

export interface BuildFit {
  readonly operator: string;
  /** The operator's kit hits with a landing, and how many of them are clean. */
  readonly landed: number;
  readonly clean: number;
  readonly exported: BuildCandidate;
  /** The best candidates, most fitting hits first (fewest changed fields on a tie; one that a food or a level doesn't change is left out). */
  readonly best: readonly BuildCandidate[];
  /** The weapon levels its logged skill levels allow (weaponLevelBounds), where the tables have its template; only those were tried. */
  readonly weaponLevels?: WeaponLevelBounds & { readonly skillLevels: readonly number[] };
}

const median = (xs: readonly number[]) => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] as number;
};

/** The operator's landed kit hits in a fixture (its builds as read: overrides applied). */
function fitHits(data: GameData, fx: LogFixture, operator: string, assume: Readonly<Record<string, string>> = {}): FitHit[] {
  const placement = placeHits(data, fx);
  const replay = logBuffReplay(data, fx, placement, Object.keys(assume).length ? { assume } : {});
  const c = engineCheck(data, fx, replay.replay);
  const out: FitHit[] = [];
  for (const hit of fx.hits) {
    if (hit.operator !== operator) continue;
    const basis = readingBasis(c, hit, hitPlace(data, fx, placement, replay, hit));
    if ("unknown" in basis.landing) continue;
    const { landing, primary } = basis as Exclude<typeof basis, { readonly landing: { readonly unknown: string } }>;
    if (primary.inputs.kind !== "hit" || !landing.inputs) continue;
    const clean = logDifferences(c, hit, landing as typeof landing & { readonly inputs: NonNullable<typeof landing.inputs> }).length === 0;
    out.push({ hit, reading: primary, clean });
  }
  return out;
}

/** The candidate's readings of a hit: its own panel (with food only within the food's duration); both crit readings when the log doesn't say. */
function readings(data: GameData, fx: LogFixture, h: FitHit, build: Build, panels: { readonly fed: StatPanel; readonly unfed: StatPanel }): number[] {
  const food = foodOf(data, build);
  const panel = food && h.hit.t >= food.duration * 1000 ? panels.unfed : panels.fed;
  const inputs = { ...h.reading.inputs, build, panel };
  const target = { enemy: fx.enemy.id, level: fx.enemy.level };
  const crits = h.hit.crit === null ? (["never", "always"] as const) : ([h.hit.crit ? "always" : "never"] as const);
  const out: number[] = [];
  for (const crit of crits) {
    try {
      out.push(landingDamage(data, target, inputs, { ...h.reading.options, crit }).exact);
    } catch (err) {
      if (!readingDoesNotApply(err)) throw err;
    }
  }
  return out;
}

/**
 * Fit an operator's attribute nodes, weapon level and food to its hits in a fixture: every combination is screened on
 * a sample of the hits, the promising ones scored on all of them. `top` candidates are returned. `levels`: the
 * operator's level too (every level row of the data, each with its promotion), screened with each node count and
 * with each weapon level (food as exported): for an export whose level is in doubt (99fb's Purrchena, exported at
 * level 1 from a roster entry unlike every other: docs/open-problems.md "Hard 27"). Without it, a build at a cap level
 * (20, 40, 60, 80: zmdlogs.ts promotionAmbiguous) has its other promotion screened the same way.
 */
export function fitBuild(data: GameData, fx: LogFixture, operator: string, opts: { readonly top?: number; readonly foods?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly levels?: boolean; readonly skillLevels?: boolean } = {}): BuildFit {
  data = fixtureData(data, fx);
  const base = fx.team.find((b) => b.operator === operator);
  if (!base) throw new Error(`${fx.id}: ${operator} isn't in the team`);
  const hits = fitHits(data, fx, operator, opts.assume);
  const score = (build: Build, hs: readonly FitHit[]): { fits: number; cleanFits: number; median: number } => {
    let panels: { fed: StatPanel; unfed: StatPanel };
    try {
      panels = { fed: computeStats(data, build), unfed: computeStats(data, build, { ...DEFAULT_STAT_OPTIONS, withoutFood: true }) };
    } catch {
      return { fits: -1, cleanFits: -1, median: NaN };
    }
    // A line with a part in an unknown formula slot (a food's DEF %: StatLine.unmodelled) can't be read by a kit value
    // that needs it (04d4's Catcher: his P1 hits scale with DEF), so such a candidate isn't scored.
    if (Object.values(panels.fed.attrs).some((l) => l?.unmodelled?.length)) return { fits: -1, cleanFits: -1, median: NaN };
    let fits = 0;
    let cleanFits = 0;
    const ratios: number[] = [];
    const cleanRatios: number[] = [];
    for (const h of hs) {
      const rs = readings(data, fx, h, build, panels);
      if (rs.length === 0) continue;
      const best = rs.reduce((a, r) => (Math.abs(roundDamage(r) - h.hit.value) < Math.abs(roundDamage(a) - h.hit.value) ? r : a));
      const fit = Math.abs(roundDamage(best) - h.hit.value) <= 1;
      if (fit) fits++;
      if (fit && h.clean) cleanFits++;
      ratios.push(h.hit.value / best);
      if (h.clean) cleanRatios.push(h.hit.value / best);
    }
    return { fits, cleanFits, median: median(cleanRatios.length ? cleanRatios : ratios) };
  };

  const nodeCounts: number[] = [];
  for (let n = 0; n <= 8; n++) {
    try {
      computeStats(data, { ...base, attributeNodes: n });
      nodeCounts.push(n);
    } catch {
      break;
    }
  }
  const allNodes = nodeCounts[nodeCounts.length - 1];
  const weapon = base.weapon;
  // The levels the weapon's skill levels allow (its breakthrough stages), the exported level kept beside them.
  const bounds = weapon ? readsIn(fx, () => weaponLevelBounds("rmxlinux", weapon.id, weapon.skillLevels)) : undefined;
  const allowed = (l: number) => !bounds || !bounds.levels.length || bounds.levels.includes(l) || l === weapon?.level;
  const levels = weapon ? Array.from({ length: 90 }, (_, i) => i + 1).filter((l) => data.weapons[weapon.id]?.baseAtk[l - 1] !== undefined && allowed(l)) : [];
  const foods: (string | null)[] = [null, ...(opts.foods === false ? [] : Object.keys(data.foods ?? {}))];
  if (base.food !== undefined && !foods.includes(base.food)) foods.push(base.food);

  const describe = (set: BuildFitSet) =>
    [
      set.level !== undefined ? `level ${set.level} promotion ${set.promotion ?? base.promotion}` : null,
      set.attributeNodes !== undefined ? `attributeNodes ${set.attributeNodes}` : null,
      set.weapon?.level !== undefined ? `weapon level ${set.weapon.level}` : null,
      ...(set.weapon?.skillLevels && weapon ? set.weapon.skillLevels.flatMap((l, i) => (l !== weapon.skillLevels[i] ? [`weapon skill ${i + 1} level ${l}`] : [])) : []),
      set.potential !== undefined ? `potential ${set.potential}` : null,
      ...Object.entries(set.skillLevels ?? {}).map(([g, l]) => `${g} skills level ${l}`),
      set.food !== undefined ? (set.food === null ? "no food" : `food ${set.food} (${data.foods?.[set.food]?.name ?? "?"})`) : null,
    ]
      .filter(Boolean)
      .join(", ") || "as exported";
  const buildOf = (set: BuildFitSet): Build => {
    const { food, weapon: w, skillLevels: sl, ...rest } = set;
    const b: Build = { ...base, ...rest, ...(sl ? { skillLevels: { ...base.skillLevels, ...sl } } : {}), ...(w && weapon ? { weapon: { ...weapon, ...(w.level !== undefined ? { level: w.level } : {}), ...(w.skillLevels ? { skillLevels: [...w.skillLevels] } : {}) } } : {}) };
    if (food === null) {
      const { food: _dropped, ...noFood } = b;
      void _dropped;
      return noFood;
    }
    return food !== undefined ? { ...b, food } : b;
  };
  // The level and its promotion are one input; a weapon's level and its skill levels two.
  const changes = (set: BuildFitSet) => Object.keys(set).length - (set.weapon ? 1 : 0) + Object.keys(set.weapon ?? {}).length - (set.level !== undefined && set.promotion !== undefined ? 1 : 0);

  const exported: BuildCandidate = { set: {}, label: "as exported", inputs: 0, ...score(base, hits) };
  // A sample (about 24 hits, clean ones first) screens the combinations; those within a margin of the best are scored on all.
  const ordered = [...hits.filter((h) => h.clean), ...hits.filter((h) => !h.clean)];
  const step = Math.max(1, Math.floor(ordered.length / 24));
  const sample = ordered.filter((_, i) => i % step === 0);
  const screened: { set: BuildFitSet; fits: number }[] = [];
  for (const n of nodeCounts) {
    for (const level of weapon ? levels : [0]) {
      for (const food of foods) {
        const set: { attributeNodes?: number; weapon?: { level: number }; food?: string | null } = {};
        if (n !== (base.attributeNodes ?? allNodes)) set.attributeNodes = n;
        if (weapon && level !== weapon.level) set.weapon = { level };
        if ((food ?? undefined) !== base.food) set.food = food;
        screened.push({ set, fits: score(buildOf(set), sample).fits });
      }
    }
  }
  // Each level row (with its promotion) with every node count it allows, and with every weapon level at its nodes:
  // `levels`, every row; else at a cap level (promotionAmbiguous: the export's level leaves the promotion open) the
  // other promotion's row at the exported level (round 46, the round-45-bias report point 2: 04d4's Snowshine, an open
  // offset since round 9, fit at promotion 4 once `--levels` tried it).
  const op = data.operators[operator];
  const rows = opts.levels ? (op?.levelRows ?? []) : promotionAmbiguous(base.level) ? (op?.levelRows ?? []).filter((r) => r.level === base.level) : [];
  for (const row of rows) {
    if (row.level === base.level && row.breakStage === base.promotion) continue;
    const lv = { level: row.level, promotion: row.breakStage };
    const allAt = op?.attributeNodes.filter((n) => n.breakStage <= row.breakStage).length ?? 0;
    for (let n = 0; n <= allAt; n++) {
      const set: BuildFitSet = n === allAt && base.attributeNodes === undefined ? lv : { ...lv, attributeNodes: n };
      screened.push({ set, fits: score(buildOf(set), sample).fits });
    }
    for (const level of weapon ? levels : []) {
      if (level === weapon?.level) continue;
      const set: BuildFitSet = { ...lv, weapon: { level } };
      screened.push({ set, fits: score(buildOf(set), sample).fits });
    }
  }
  const bestSample = Math.max(...screened.map((s) => s.fits));
  const finalists = screened.filter((s) => s.fits > 0 && s.fits >= bestSample - Math.max(1, Math.ceil(sample.length / 8)));
  const scored = finalists.map((s): BuildCandidate => ({ set: s.set, label: describe(s.set), inputs: changes(s.set), ...score(buildOf(s.set), hits) }));
  // The wider space's single changes, scored by the same test on every hit (round 20): each weapon skill's level, the potential.
  const singles: BuildFitSet[] = [];
  if (weapon) for (const [i, cur] of weapon.skillLevels.entries()) for (let l = 1; l <= 9; l++) if (l !== cur) singles.push({ weapon: { skillLevels: weapon.skillLevels.map((x, j) => (j === i ? l : x)) } });
  for (let p = 0; p <= 5; p++) if (p !== base.potential) singles.push({ potential: p });
  // Round 28 (the 1.7 builds report point 2: 1b17's Endministrator, no skill levels in her roster entry, 12 assumed,
  // fit at basic 9 by a probe rerunning the check per level): each skill group's level as a single change, the hit's
  // multiplier read again at it (landingDamage reads the build's level).
  if (opts.skillLevels) for (const g of SKILL_TYPES) for (const l of FIT_SKILL_LEVELS) if (l !== base.skillLevels[g]) singles.push({ skillLevels: { [g]: l } });
  for (const set of singles) {
    const s = score(buildOf(set), hits);
    if (s.fits > 0) scored.push({ set, label: describe(set), inputs: changes(set), ...s });
  }
  scored.sort((a, b) => b.fits - a.fits || b.cleanFits - a.cleanFits || changes(a.set) - changes(b.set) || Math.abs(a.median - 1) - Math.abs(b.median - 1));
  // A candidate that reads every hit as a simpler one does (a food without a line these hits see) says nothing more.
  const seen = new Set<string>();
  const best = scored.filter((c) => {
    const key = `${c.fits}|${c.cleanFits}|${c.median.toFixed(6)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { operator, landed: hits.length, clean: hits.filter((h) => h.clean).length, exported, best: best.slice(0, opts.top ?? 8), ...(bounds && weapon ? { weaponLevels: { ...bounds, skillLevels: weapon.skillLevels } } : {}) };
}

/** A pair search's ATK ratio within this of the target is a candidate (buildChanges; the probe's ±0.001). */
export const BUILD_PAIR_TOLERANCE = 0.001;

/** One build change of the wider space (buildChanges): what it changes and the ATK ratio it gives over the build as read. */
export interface BuildChange {
  readonly what: string;
  readonly ratio: number;
}

/**
 * The wider space fit-build doesn't search, as single changes and their pairs on top of the build as read (round 16,
 * backlog after round 15 point 2, from scripts/probes/stats/snowshine-builds.ts): potential, each weapon skill level,
 * the operator's level, the weapon's level, each gear piece swapped for another of its set or dropped, the attribute
 * nodes; each scored by the panel's ATK over the build's, against `target` (the operator's offset: fit-build's
 * median of logged ÷ reading). How many land within BUILD_PAIR_TOLERANCE says whether one constant has many
 * explanations (04d4's Snowshine ×0.9624: 46 pairs), decided or not by the logs. ATK only: a change that moves a crit
 * or DMG line reads as no change here.
 *
 * `weaponLevels` (round 35, the backlog-after-round-34 point 4): the weapon levels a set of weapon skill levels allows
 * (weaponLevelsAllowed: the breakthrough table's stages). A single or a pair that changes the weapon and leaves it at a
 * level its skill levels as the change leaves them don't allow is dropped, and counted in `dropped`; a change that
 * leaves the weapon alone never is, nor one whose skill levels no table bounds.
 */
export function buildChanges(data: GameData, base: Build, target: number, tolerance = BUILD_PAIR_TOLERANCE, weaponLevels?: (skillLevels: readonly number[]) => readonly number[] | undefined): { readonly singles: readonly BuildChange[]; readonly pairs: readonly BuildChange[]; readonly tried: { readonly singles: number; readonly pairs: number }; readonly dropped: { readonly singles: number; readonly pairs: number } } {
  const atk = (b: Build) => computeStats(data, b).atk.total;
  const a0 = atk(base);
  type Change = { what: string; apply: (b: Build) => Build };
  const changes: Change[] = [];
  const weapon = base.weapon;
  for (let p = 0; p <= 5; p++) if (p !== base.potential) changes.push({ what: `potential ${p}`, apply: (b) => ({ ...b, potential: p }) });
  if (weapon) {
    for (let i = 0; i < weapon.skillLevels.length; i++) for (let l = 1; l <= 9; l++) if (l !== weapon.skillLevels[i]) changes.push({ what: `weapon skill ${i + 1} level ${l}`, apply: (b) => ({ ...b, weapon: { ...(b.weapon as NonNullable<Build["weapon"]>), skillLevels: (b.weapon as NonNullable<Build["weapon"]>).skillLevels.map((x, j) => (j === i ? l : x)) } }) });
    for (let l = 1; l <= 90; l++) if (l !== weapon.level && data.weapons[weapon.id]?.baseAtk[l - 1] !== undefined && (l % 5 === 0 || Math.abs(l - weapon.level) <= 5)) changes.push({ what: `weapon level ${l}`, apply: (b) => ({ ...b, weapon: { ...(b.weapon as NonNullable<Build["weapon"]>), level: l } }) });
  }
  // A level at each promotion the data has for it (a level past the build's promotion's cap needs the next promotion).
  for (const row of data.operators[base.operator]?.levelRows ?? [])
    if (!(row.level === base.level && row.breakStage === base.promotion) && (row.level % 5 === 0 || Math.abs(row.level - base.level) <= 5))
      changes.push({ what: `level ${row.level}${row.breakStage !== base.promotion ? ` promotion ${row.breakStage}` : ""}`, apply: (b) => ({ ...b, level: row.level, promotion: row.breakStage }) });
  for (let n = 0; n <= 8; n++) if (n !== base.attributeNodes) changes.push({ what: `attributeNodes ${n}`, apply: (b) => ({ ...b, attributeNodes: n }) });
  for (const [g, piece] of base.gear.entries()) {
    const set = /^(.*suit_[a-z0-9]+_)/.exec(piece.id)?.[1];
    for (const other of set ? Object.keys(data.gear).filter((k) => k.startsWith(set) && k !== piece.id) : []) changes.push({ what: `gear ${g + 1} ${piece.id} → ${other}`, apply: (b) => ({ ...b, gear: b.gear.map((x, j) => (j === g ? { ...x, id: other } : x)) }) });
    changes.push({ what: `gear ${g + 1} ${piece.id} dropped`, apply: (b) => ({ ...b, gear: b.gear.filter((_, j) => j !== g) }) });
  }
  const ratioOf = (b: Build): number | null => {
    try {
      const r = atk(b) / a0;
      return Number.isFinite(r) ? r : null;
    } catch {
      return null; // a build the data doesn't allow (a level past the promotion's cap, say)
    }
  };
  const near = (r: number | null): r is number => r !== null && Math.abs(r - target) <= tolerance;
  const allowed = new Map<string, readonly number[] | undefined>();
  // A changed weapon at a level its skill levels' stages rule out (the build as read is never judged).
  const ruledOut = (b: Build): boolean => {
    if (!weaponLevels || !b.weapon || b.weapon === base.weapon) return false;
    const key = b.weapon.skillLevels.join("/");
    if (!allowed.has(key)) allowed.set(key, weaponLevels(b.weapon.skillLevels));
    const levels = allowed.get(key);
    return levels !== undefined && levels.length > 0 && !levels.includes(b.weapon.level);
  };
  const singles: BuildChange[] = [];
  const pairs: BuildChange[] = [];
  let tried = 0;
  const dropped = { singles: 0, pairs: 0 };
  for (const c of changes) {
    const b = c.apply(base);
    if (ruledOut(b)) {
      dropped.singles++;
      continue;
    }
    const r = ratioOf(b);
    if (near(r)) singles.push({ what: c.what, ratio: r });
  }
  for (let i = 0; i < changes.length; i++) {
    for (let j = i + 1; j < changes.length; j++) {
      const [x, y] = [changes[i] as Change, changes[j] as Change];
      // Two changes of one field (two potentials, two levels) aren't a pair.
      const field = (what: string) => (what.startsWith("level ") ? "level" : what.replace(/ \S+$/, ""));
      if (field(x.what) === field(y.what) || (x.what.startsWith("gear ") && x.what.split(" ")[1] === y.what.split(" ")[1])) continue;
      tried++;
      const b = y.apply(x.apply(base));
      if (ruledOut(b)) {
        dropped.pairs++;
        continue;
      }
      const r = ratioOf(b);
      if (near(r)) pairs.push({ what: `${x.what} + ${y.what}`, ratio: r });
    }
  }
  const byFit = (a: BuildChange, b: BuildChange) => Math.abs(a.ratio - target) - Math.abs(b.ratio - target);
  return { singles: singles.sort(byFit), pairs: pairs.sort(byFit), tried: { singles: changes.length, pairs: tried }, dropped };
}

/** The weapon levels a weapon's skill levels allow in a fixture's game version (weaponLevelBounds; buildChanges's `weaponLevels`). */
export function weaponLevelsAllowed(fx: LogFixture, weaponId: string): (skillLevels: readonly number[]) => readonly number[] | undefined {
  return (skillLevels) => readsIn(fx, () => weaponLevelBounds("rmxlinux", weaponId, skillLevels))?.levels;
}
