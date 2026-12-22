// The compiled fight: what compile.ts emits and core.ts (and rust/) reads. Flat integer and float tables, every entity a
// small integer; nothing here is a string but the names kept for reports.

/** No end, no frame: an integer sentinel (the engine's Infinity), so every frame fits an Int32Array. */
export const INF = 0x3fffffff;

export const ELEMENTS = ["physical", "fire", "pulse", "cryst", "natural", "ether"] as const;
export const KINDS = ["basic", "battle", "combo", "ultimate", "none"] as const;
export const K_BASIC = 0;
export const K_BATTLE = 1;
export const K_COMBO = 2;
export const K_ULTIMATE = 3;
export const K_NONE = 4;
export const HIT_KINDS = ["basic", "battle", "combo", "ultimate", "none", "burst", "reaction", "combustionTick", "lift", "knockdown", "crush", "breach", "shatter"] as const;
export const DECORATIONS = ["finalStrike", "finisher", "dive"] as const;
export const STATUSES = ["combustion", "electrification", "solidification", "corrosion"] as const;
export const PHYSICALS = ["lift", "knockdown", "crush", "breach"] as const;

/** The additive zones, in a class's sums; MULT is a product, ATTRIBUTE isn't supported. */
export const ZONES = ["atk", "damageBonus", "amp", "susceptibility", "damageTaken", "ignoreResistance", "critRate", "critDamage", "artsIntensity", "multiplicative"] as const;
export const Z_ATK = 0;
export const Z_BONUS = 1;
export const Z_AMP = 2;
export const Z_SUS = 3;
export const Z_TAKEN = 4;
export const Z_IGNORE = 5;
export const Z_RATE = 6;
export const Z_CD = 7;
export const Z_AI = 8;
export const Z_MULT = 9;
export const NZ = 10;

/** Conditions and values: a tree in one Int32Array, a node [op, …args], a child its node's index. */
export const C_TRUE = 0;
export const C_FALSE = 1;
export const C_ALL = 2; // n, children…
export const C_ANY = 3;
export const C_NOT = 4; // child
export const C_BUFF = 5; // buff def
export const C_LAYERS = 6; // buff def, atLeast, below
export const C_ENEMY_BUFF = 7; // n, buff defs…
export const C_STATUS = 8; // status
export const C_VULN = 9; // stacks
export const C_INFLICTION = 10; // element, min stacks
export const C_CONSUMED = 11; // at least
export const C_CONTROLLED = 12; // operator
export const C_STAGGERED = 13;
export const C_PHYSICAL = 14; // status
export const V_CONST = 20; // index into consts
export const V_COUNT = 21; // the event's count
export const V_CONSUMED = 22;
export const V_RECORDED = 23;
export const V_REMAINING = 24;
export const V_SUM = 25; // n, children…
export const V_PRODUCT = 26;
export const V_MIN = 27;
export const V_MAX = 28;
export const V_IF = 29; // condition, then, else
export const V_VULN = 30;
export const V_INFLICTION = 31; // element
export const V_LAYERS = 32; // buff def

/** Battle events with a listener list of their own (listener lists are per payload where the payload is static). */
export const E_HIT = 0; // a hit def, b crit
export const E_CAST = 1; // a skill
export const E_BUFF_APPLIED = 2; // a def
export const E_BUFF_ENDED = 3; // a def, b consumed, c remaining, v recorded
export const E_BUFF_TICK = 4; // a def, b first, v the snapshot
export const E_SP = 5; // a kind, b natural, c source type
export const E_INFLICTED = 6; // a element, b stacks
export const E_BURST = 7; // a element
export const E_BURST_APPLIED = 8;
export const E_REACTION = 9; // a status, b element, c level, d consumed element or -1
export const E_CONSUMED = 10; // a element, b stacks
export const E_VULNERABLE = 11; // a stacks, b before
export const E_PHYSICAL = 12; // a status, b level, c forced
export const E_CONTROL = 13; // a control, b frames, c freezes
export const E_SHATTER = 14; // a level
export const E_COMBUSTION_TICK = 15; // a level, v the snapshot
export const E_STAGGER_NODE = 16;
export const E_STAGGERED = 17;
export const E_ATTACKED = 18; // a element
export const E_CHARGE = 19;
export const N_EVENTS = 20;

/** Trigger actions. */
export const A_OPEN_COMBO = 0; // window mask, first combo skill list…
export const A_BUFF = 1;
export const A_END_BUFF = 2;
export const A_COOLDOWN = 3;
export const A_HITS = 4;
export const A_SP = 5;
export const A_JUDGE_JUMP = 6;
export const A_EXTEND_BUFF = 7;
export const A_CONTROL = 8; // from, to in apps
export const A_ENERGY = 9;
export const A_HIT_STOP = 10; // the frames its operator's clock is held

/** Applications of a hit. */
export const P_INFLICTION = 0; // element, stacks
export const P_CONTROL = 1; // control, frames, freezes
export const P_PHYSICAL = 2; // status, forced
export const P_VULNERABLE = 3; // stacks
export const P_CONSUME = 4; // element mask

/** Clocks: 0 the world's, 1 the enemy's, 2 + operator. */
export const CLOCK_WORLD = 0;
export const CLOCK_ENEMY = 1;
export const CLOCK_OP = 2;

/** Hit flags. */
export const H_DETACHED = 1;
export const H_WORLD = 2;
export const H_SP_BEFORE = 4;
export const H_POISE_CONTROLLED = 8;
export const H_ATK_SNAPSHOT = 16;
export const H_FINISHER = 32;
export const H_ROLLS = 64;
export const H_CONSUMER = 128;
export const H_FIXED = 256;

/** Trigger flags. */
export const T_BEFORE = 1;
export const T_INFLICTION = 2;
export const T_DETACHED = 4;
export const T_AWAITED = 8;
export const T_AFTER_HITS = 16;
export const T_BY_CONTROLLED = 32;

export interface Names {
  readonly ops: readonly string[];
  readonly skills: readonly string[];
  readonly hits: readonly { readonly operator: string; readonly skillId: string; readonly hitId: string }[];
  readonly buffs: readonly { readonly owner: string; readonly id: string }[];
  readonly trigs: readonly { readonly owner: string; readonly id: string }[];
}

/** One compiled team, enemy and fight: integer tables, float tables, and the names for reports. */
export interface Model {
  readonly i: Readonly<Record<string, Int32Array>>;
  readonly f: Readonly<Record<string, Float64Array>>;
  readonly names: Names;
}

/** The model as text for the Rust port: a line per table, `i|f name n v v v…`. */
export function modelText(m: Model): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(m.i)) lines.push(`i ${k} ${v.length} ${v.join(" ")}`);
  for (const [k, v] of Object.entries(m.f)) lines.push(`f ${k} ${v.length} ${v.join(" ")}`);
  return lines.join("\n") + "\n";
}
