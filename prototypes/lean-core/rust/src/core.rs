// The kernel of ../../core.ts, line for line: the same tables, block, order and numbers. Read core.ts for what each
// function is and which engine rule it follows. No gates and no driver: a press schedule in, landings out.

use std::collections::HashMap;

pub const INF: i32 = 0x3fff_ffff;
const NZ: usize = 10;
const Q_CAP: usize = 512;
const B_CAP: usize = 128;
const S_CAP: usize = 24;
const FRAME: f64 = 4294967296.0;

const Q_BURST: i32 = 0;
const R_STATUS_TICK: i32 = 1;
const R_EXPIRY: i32 = 2;
const Q_ACTION: i32 = 3;
const Q_ENERGY: i32 = 4;
const Q_ENEMY: i32 = 5;
const R_BUFF_TICK: i32 = 6;
const Q_HIT: i32 = 7;
const Q_AFTER: i32 = 8;
const Q_JUMP: i32 = 9;
const Q_AUTO: i32 = 10;

const QF_DETACHED: i32 = 1;
const QF_SP: i32 = 2;
const QF_SNAPSHOT: i32 = 4;
const QF_END: i32 = 8;
const QF_AWAITED: i32 = 16;
const QF_TRIGGER: i32 = 32;

const F_ALL: i32 = 0;
const F_BEFORE: i32 = 1;
const F_BEFORE_INFLICTION: i32 = 2;
const F_BEFORE_REST: i32 = 3;
const F_AFTER: i32 = 4;
const W_ALL: i32 = 0;
const W_SHATTER: i32 = 1;
const W_NOT_SHATTER: i32 = 2;
const W_PHYSICAL: i32 = 3;
const W_NOT_PHYSICAL: i32 = 4;
const NO_ONE: i32 = -9;
const BREAK: i32 = -1;

const Z_ATK: usize = 0;
const Z_BONUS: usize = 1;
const Z_AMP: usize = 2;
const Z_SUS: usize = 3;
const Z_TAKEN: usize = 4;
const Z_IGNORE: usize = 5;
const Z_RATE: usize = 6;
const Z_CD: usize = 7;
const Z_AI: usize = 8;
const Z_MULT: usize = 9;

const E_HIT: i32 = 0;
const E_CAST: i32 = 1;
const E_BUFF_APPLIED: i32 = 2;
const E_BUFF_ENDED: i32 = 3;
const E_BUFF_TICK: i32 = 4;
const E_SP: i32 = 5;
const E_INFLICTED: i32 = 6;
const E_BURST: i32 = 7;
const E_BURST_APPLIED: i32 = 8;
const E_REACTION: i32 = 9;
const E_CONSUMED: i32 = 10;
const E_VULNERABLE: i32 = 11;
const E_PHYSICAL: i32 = 12;
const E_CONTROL: i32 = 13;
const E_SHATTER: i32 = 14;
const E_COMBUSTION_TICK: i32 = 15;
const E_STAGGER_NODE: i32 = 16;
const E_STAGGERED: i32 = 17;
const E_ATTACKED: i32 = 18;
const E_CHARGE: i32 = 19;

const K_BASIC: i32 = 0;
const K_BATTLE: i32 = 1;
const K_COMBO: i32 = 2;
const K_ULTIMATE: i32 = 3;
const K_NONE: i32 = 4;

const H_DETACHED: i32 = 1;
const H_WORLD: i32 = 2;
const H_SP_BEFORE: i32 = 4;
const H_POISE_CONTROLLED: i32 = 8;
const H_ATK_SNAPSHOT: i32 = 16;
const H_FINISHER: i32 = 32;
const H_ROLLS: i32 = 64;
const H_CONSUMER: i32 = 128;
const H_FIXED: i32 = 256;
const T_BEFORE: i32 = 1;
const T_INFLICTION: i32 = 2;
const T_DETACHED: i32 = 4;
const T_AWAITED: i32 = 8;
const T_AFTER_HITS: i32 = 16;
const T_BY_CONTROLLED: i32 = 32;

macro_rules! tables {
    ($name:ident { ints: $($i:ident)*; floats: $($f:ident)* }) => {
        #[allow(non_snake_case)]
        pub struct $name { $(pub $i: Vec<i32>,)* $(pub $f: Vec<f64>,)* }
        impl $name {
            pub fn read(text: &str) -> $name {
                let mut ints: HashMap<&str, Vec<i32>> = HashMap::new();
                let mut floats: HashMap<&str, Vec<f64>> = HashMap::new();
                for line in text.lines() {
                    let mut it = line.split_whitespace();
                    let (kind, name, _n) = (it.next().unwrap(), it.next().unwrap(), it.next().unwrap());
                    if kind == "i" { ints.insert(name, it.map(|x| x.parse().unwrap()).collect()); }
                    else { floats.insert(name, it.map(|x| x.parse().unwrap()).collect()); }
                }
                $name {
                    $($i: ints.remove(stringify!($i)).unwrap_or_else(|| panic!("no table {}", stringify!($i))),)*
                    $($f: floats.remove(stringify!($f)).unwrap_or_else(|| panic!("no table {}", stringify!($f))),)*
                }
            }
        }
    };
}
tables!(Model {
    ints: nOps nSkills nBuffs nClasses nWindows nGroups nSources nControls linkDef teamPause staggerFrames breakHold breakScale beforeDamage spPause controlled teammates duration
        code frames ends combos apps hitBuffs burstDelay statusFrames attacks charges
        skOp skKind skSpec skDuration skExclusive skMark skCooldown skCdStart skBeside skKeepsChain skWindow skHits0 skHits1 skGainNatural skGainSource skEnergy0 skEnergy1 skJumps0 skJumps1 skEnds0 skEnds1 skPaths skChain0 skChain1
        teFrame teDetached jmAt jmTo jmIf pathSlow0 pathSlow1 slowFrom slowScale slowLen chSkill chFrom chUntil chEnd
        hitExtraIf hitValue hitFixed hitFlags hitKind hitClass hitLaunch hitFrames0 hitFrames1 hitApps0 hitApps1 hitBuffs0 hitBuffs1 hitEnergy hitPoise hitSp hitSpNatural hitSpSource
        trOwner trIf trDelay trLaunch trFlags trActs0 trActs1 acKind acIf acA acB acC acValue
        bfOwner bfEnemy bfSelf bfReach bfDuration bfLayers bfInstances bfGroup bfShared bfConsumed bfEvery bfTickNow bfNoLastTick bfFreeRuns bfWithCast bfLink bfSnapshot bfValue bfWindows groupSize
        bc0 bcZone bcSlot clOp opRank opTeamStart opTeamOpening opSkills0 opSkills1 opChainHead opBurst opReaction opTick opLift opShatter list0 listeners listFlags listBase;
    floats: maxPoise poiseTaken staggerMult spMax spStart spRate spEnergy burstBase liftBase consts scales skSp skEnergy skGain teRatio hitExtra hitScale bfPriority bfRecords bcValue clBase clDefense clResist
        opMaxEnergy opStartEnergy opEfficiency opPoise opAtkBase opAtkPercent opAtkFlat opAtkBonus opLevelArts opLevelPhysical reactionBase tickBase shatterBase poiseNodes linkBattle linkUltimate
});

/// Every mutable number of the fight: plain data, so a snapshot is a copy.
#[derive(Clone, Copy)]
pub struct State {
    pub sp: f64,
    sp_returned: f64,
    poise: f64,
    pub total: f64,
    pub energy: [f64; 4],
    q_key: [f64; Q_CAP],
    q_v: [f64; Q_CAP],
    b_val: [f64; B_CAP],
    b_rec: [f64; B_CAP],
    b_snap: [f64; B_CAP],
    rs_snap: f64,
    frame: i32,
    sp_frame: i32,
    sp_paused: i32,
    qn: usize,
    seq: i32,
    bn: usize,
    pub casts: usize,
    pub hits: usize,
    stagger_until: i32,
    rng: u32,
    next_expiry: i32,
    next_tick: i32,
    due_known: bool,
    unsettled: i32,
    recording: i32,
    sn: usize,
    stop_end: i32,
    in_element: i32,
    in_stacks: i32,
    in_end: i32,
    vu_stacks: i32,
    vu_end: i32,
    vu_by: i32,
    frozen: i32,
    consumers: i32,
    controlled: i32,
    q_f: [i32; Q_CAP],
    q_kind: [i32; Q_CAP],
    q_clock: [i32; Q_CAP],
    q_op: [i32; Q_CAP],
    q_cast: [i32; Q_CAP],
    q_a: [i32; Q_CAP],
    q_b: [i32; Q_CAP],
    q_c: [i32; Q_CAP],
    q_d: [i32; Q_CAP],
    q_flag: [i32; Q_CAP],
    q_launch: [i32; Q_CAP],
    bo: [i32; B_CAP],
    b_def: [i32; B_CAP],
    b_app: [i32; B_CAP],
    b_end: [i32; B_CAP],
    b_cast: [i32; B_CAP],
    b_tick: [i32; B_CAP],
    b_with: [i32; B_CAP],
    b_skip: [i32; B_CAP],
    s_start: [i32; S_CAP],
    s_scale: [i32; S_CAP],
    s_len: [i32; S_CAP],
    s_exempt: [i32; S_CAP],
    s_flag: [i32; S_CAP],
    df_count: [i32; 64],
    pub ready: [i32; 64],
    w_from: [i32; 32],
    w_until: [i32; 32],
    w_count: [i32; 32],
    w_pressed: [i32; 32],
    w_buff: [i32; 32],
    ac_skill: [i32; 4],
    ac_frame: [i32; 4],
    ac_cast: [i32; 4],
    ac_auto: [i32; 4],
    ac_skips: [usize; 4],
    last_cast: [i32; 4],
    sk_from: [i32; 16],
    sk_to: [i32; 16],
    sk_at: [i32; 16],
    sk_len: [i32; 16],
    cn_n: [usize; 4],
    cn_skill: [i32; 8],
    cn_a: [i32; 8],
    cn_b: [i32; 8],
    cn_e: [i32; 8],
    rs_level: [i32; 4],
    rs_app: [i32; 4],
    rs_end: [i32; 4],
    rs_op: [i32; 4],
    rs_tick: [i32; 4],
    ph_end: [i32; 4],
    ct_app: [i32; 8],
    ct_end: [i32; 8],
    cast_hits: [i32; 256],
}

#[derive(Clone, Copy, Default)]
pub struct Landing {
    pub frame: i32,
    pub hit: i32,
    pub op: i32,
    pub cast: i32,
    pub crit: bool,
    pub exact: f64,
    pub chance: f64,
    pub low: f64,
}

#[derive(Clone, Copy, Default)]
struct Event {
    list: i32,
    kind: i32,
    op: i32,
    count: i32,
    cast: i32,
    a: i32,
    b: i32,
    v: f64,
}

pub struct Core {
    pub m: Model,
    pub s: State,
    pub log: Vec<Landing>,
    cast_skill: Vec<i32>,
    n_ops: usize,
    n_classes: usize,
    n_windows: usize,
    n_controls: usize,
    n_sources: i32,
    link_def: i32,
    has_before: bool,
    sp_grid: f64,
    lb: [i32; 20],
    version: [i32; 4],
    cc_version: Vec<i32>,
    cc_until: Vec<i32>,
    cc: Vec<f64>,
    cc_factor: Vec<f64>,
    group_best: Vec<i32>,
    captured: [f64; NZ],
    ev: Vec<Event>,
    r_frame: i32,
    r_count: i32,
    r_consumed: i32,
    r_recorded: f64,
    r_remaining: f64,
    ended_left: i32,
    ended_record: f64,
    marks: [i32; B_CAP],
    marked: usize,
}

fn gcd(a: i32, b: i32) -> i32 {
    if b == 0 { a } else { gcd(b, a % b) }
}
fn later(f: i32, start: i32, n: i32) -> i32 {
    if f > start && f != INF { f + n } else { f }
}
/// JavaScript's Math.round.
fn round(x: f64) -> f64 {
    (x + 0.5).floor()
}

impl Core {
    pub fn new(m: Model) -> Core {
        let n_classes = m.nClasses[0] as usize;
        let n_ops = m.nOps[0] as usize;
        assert!(n_ops <= 4 && m.nSkills[0] <= 64 && m.nBuffs[0] <= 64 && m.nWindows[0] <= 32 && m.nControls[0] <= 8);
        let mut lb = [0; 20];
        lb.copy_from_slice(&m.listBase);
        // SAFETY: every field is a number, a bool or an array of them, and all zeroes is a value of each.
        let s: State = unsafe { std::mem::zeroed() };
        Core {
            s,
            log: vec![Landing::default(); 1 << 14],
            cast_skill: vec![0; 1 << 12],
            n_ops,
            n_classes,
            n_windows: m.nWindows[0] as usize,
            n_controls: m.nControls[0] as usize,
            n_sources: m.nSources[0],
            link_def: m.linkDef[0],
            has_before: m.beforeDamage[0] == 1,
            sp_grid: (30 / gcd(m.spRate[0] as i32, 30)) as f64,
            lb,
            version: [1; 4],
            cc_version: vec![0; n_classes],
            cc_until: vec![0; n_classes],
            cc: vec![0.0; n_classes * NZ],
            cc_factor: vec![0.0; n_classes],
            group_best: vec![-1; m.nGroups[0].max(1) as usize],
            captured: [0.0; NZ],
            ev: Vec::with_capacity(4096),
            r_frame: 0,
            r_count: 1,
            r_consumed: 0,
            r_recorded: 0.0,
            r_remaining: 0.0,
            ended_left: 0,
            ended_record: 0.0,
            marks: [0; B_CAP],
            marked: 0,
            m,
        }
    }

    // conditions and values
    fn buff_live(&self, def: i32, frame: i32) -> bool {
        let s = &self.s;
        if s.df_count[def as usize] == 0 { return false; }
        for p in 0..s.bn {
            let x = s.bo[p] as usize;
            if s.b_def[x] == def && s.b_cast[x] == -1 && s.b_end[x] > frame { return true; }
        }
        false
    }
    fn buff_layers(&self, def: i32, frame: i32) -> i32 {
        let s = &self.s;
        if s.df_count[def as usize] == 0 { return 0; }
        let mut n = 0;
        for p in 0..s.bn {
            let x = s.bo[p] as usize;
            if s.b_def[x] == def && s.b_cast[x] == -1 && s.b_end[x] > frame { n += 1; }
        }
        n
    }
    fn cond(&self, c: i32) -> bool {
        let c = c as usize;
        let code = &self.m.code;
        let s = &self.s;
        let f = self.r_frame;
        match code[c] {
            0 => true,
            1 => false,
            2 => (0..code[c + 1] as usize).all(|i| self.cond(code[c + 2 + i])),
            3 => (0..code[c + 1] as usize).any(|i| self.cond(code[c + 2 + i])),
            4 => !self.cond(code[c + 1]),
            5 => self.buff_live(code[c + 1], f),
            6 => {
                let n = self.buff_layers(code[c + 1], f);
                n >= code[c + 2] && n < code[c + 3]
            }
            7 => (0..code[c + 1] as usize).any(|i| self.buff_live(code[c + 2 + i], f)),
            8 => s.rs_level[code[c + 1] as usize] > 0 && s.rs_end[code[c + 1] as usize] > f,
            9 => (if s.vu_end > f { s.vu_stacks } else { 0 }) >= code[c + 1],
            10 => s.in_element == code[c + 1] && s.in_end > f && s.in_stacks >= code[c + 2],
            11 => self.r_consumed >= code[c + 1],
            12 => s.controlled == code[c + 1],
            13 => s.stagger_until > f,
            14 => s.ph_end[code[c + 1] as usize] > f,
            x => panic!("condition op {x}"),
        }
    }
    fn value(&self, c: i32) -> f64 {
        let c = c as usize;
        let code = &self.m.code;
        let kids = |i: usize| self.value(code[c + 2 + i]);
        match code[c] {
            20 => self.m.consts[code[c + 1] as usize],
            21 => self.r_count as f64,
            22 => self.r_consumed as f64,
            23 => self.r_recorded,
            24 => self.r_remaining,
            25 => (0..code[c + 1] as usize).map(kids).fold(0.0, |a, b| a + b),
            26 => (0..code[c + 1] as usize).map(kids).fold(1.0, |a, b| a * b),
            27 => (0..code[c + 1] as usize).map(kids).fold(f64::INFINITY, f64::min),
            28 => (0..code[c + 1] as usize).map(kids).fold(f64::NEG_INFINITY, f64::max),
            29 => if self.cond(code[c + 1]) { self.value(code[c + 2]) } else { self.value(code[c + 3]) },
            30 => if self.s.vu_end > self.r_frame { self.s.vu_stacks as f64 } else { 0.0 },
            31 => if self.s.in_element == code[c + 1] && self.s.in_end > self.r_frame { self.s.in_stacks as f64 } else { 0.0 },
            32 => self.buff_layers(code[c + 1], self.r_frame) as f64,
            x => panic!("value op {x}"),
        }
    }

    // the schedule
    fn push(&mut self, kind: i32, frame: i32, clock: i32, op: i32, cast: i32, a: i32, b: i32, flag: i32, launch: i32, v: f64) -> usize {
        let s = &mut self.s;
        let i = s.qn;
        s.qn += 1;
        let seq = s.seq;
        s.seq += 1;
        s.q_f[i] = frame;
        let order = if kind == Q_HIT || kind == Q_AUTO { self.m.opRank[op as usize] as f64 * 67108864.0 } else { 0.0 };
        s.q_key[i] = frame as f64 * FRAME + kind as f64 * 268435456.0 + order + seq as f64;
        s.q_kind[i] = kind;
        s.q_clock[i] = clock;
        s.q_op[i] = op;
        s.q_cast[i] = cast;
        s.q_a[i] = a;
        s.q_b[i] = b;
        s.q_c[i] = -1;
        s.q_d[i] = -1;
        s.q_flag[i] = flag;
        s.q_launch[i] = launch;
        s.q_v[i] = v;
        if kind == Q_HIT && flag & QF_TRIGGER == 0 {
            s.cast_hits[(cast & 255) as usize] += 1;
            if self.m.hitFlags[a as usize] & H_CONSUMER != 0 { s.consumers += 1; }
        }
        i
    }
    fn drop_item(&mut self, i: usize) {
        let s = &mut self.s;
        if s.q_kind[i] == Q_HIT && s.q_flag[i] & QF_TRIGGER == 0 {
            s.cast_hits[(s.q_cast[i] & 255) as usize] -= 1;
            if self.m.hitFlags[s.q_a[i] as usize] & H_CONSUMER != 0 { s.consumers -= 1; }
        }
        s.qn -= 1;
        let last = s.qn;
        if i == last { return; }
        s.q_f[i] = s.q_f[last];
        s.q_key[i] = s.q_key[last];
        s.q_kind[i] = s.q_kind[last];
        s.q_clock[i] = s.q_clock[last];
        s.q_op[i] = s.q_op[last];
        s.q_cast[i] = s.q_cast[last];
        s.q_a[i] = s.q_a[last];
        s.q_b[i] = s.q_b[last];
        s.q_c[i] = s.q_c[last];
        s.q_d[i] = s.q_d[last];
        s.q_flag[i] = s.q_flag[last];
        s.q_launch[i] = s.q_launch[last];
        s.q_v[i] = s.q_v[last];
    }
    fn next_item(&self) -> Option<usize> {
        let s = &self.s;
        let mut best = None;
        let mut key = f64::INFINITY;
        for (i, &k) in s.q_key[..s.qn].iter().enumerate() {
            if k < key {
                key = k;
                best = Some(i);
            }
        }
        let b = best?;
        if s.consumers == 0 || s.q_kind[b] != Q_HIT { return best; }
        let f = s.q_f[b];
        let mut first = 0;
        for i in 0..s.qn {
            if s.q_f[i] == f && s.q_kind[i] == Q_HIT && s.q_flag[i] & QF_TRIGGER == 0 && self.m.hitFlags[s.q_a[i] as usize] & H_CONSUMER != 0 { first |= 1 << s.q_op[i]; }
        }
        if first == 0 || first & (1 << s.q_op[b]) != 0 { return best; }
        key = f64::INFINITY;
        for i in 0..s.qn {
            if s.q_f[i] == f && s.q_kind[i] == Q_HIT && first & (1 << s.q_op[i]) != 0 && s.q_key[i] < key {
                key = s.q_key[i];
                best = Some(i);
            }
        }
        best
    }
    fn move_item(&mut self, i: usize, n: i32) {
        self.s.q_f[i] += n;
        self.s.q_key[i] += n as f64 * FRAME;
    }
    fn shift_items(&mut self, clock: i32, also: i32, start: i32, n: i32) {
        for i in 0..self.s.qn {
            if self.s.q_f[i] <= start || (self.s.q_clock[i] != clock && self.s.q_clock[i] != also) { continue; }
            self.move_item(i, n);
            if self.s.q_launch[i] > start { self.s.q_launch[i] += n; }
        }
    }
    fn bound(&self, i: usize) -> i32 {
        let s = &self.s;
        if s.q_launch[i] >= 0 { s.q_launch[i] } else if s.q_flag[i] & QF_DETACHED != 0 { -INF } else { s.q_f[i] }
    }
    fn cancel_cast(&mut self, cast: i32, frame: i32) {
        for i in (0..self.s.qn).rev() {
            if self.s.q_cast[i] == cast && (self.s.q_kind[i] == Q_JUMP || (self.s.q_f[i] > frame && self.bound(i) > frame)) { self.drop_item(i); }
        }
    }
    fn jump_items(&mut self, cast: i32, at: i32, length: i32) {
        for i in (0..self.s.qn).rev() {
            if self.s.q_cast[i] != cast { continue; }
            let b = self.bound(i);
            if b <= at { continue; }
            if b < at + length {
                self.drop_item(i);
                continue;
            }
            self.move_item(i, -length);
            if self.s.q_launch[i] >= 0 { self.s.q_launch[i] -= length; }
        }
    }

    // buffs
    fn touch(&mut self, def: usize) {
        let reach = self.m.bfReach[def];
        for op in 0..self.n_ops { if reach & (1 << op) != 0 { self.version[op] += 1; } }
    }
    fn remove_buff(&mut self, p: usize, quiet: bool) {
        let s = &mut self.s;
        let x = s.bo[p] as usize;
        let def = s.b_def[x] as usize;
        if s.b_cast[x] == -1 { s.df_count[def] -= 1; } else if s.b_end[x] == INF { s.unsettled -= 1; }
        if self.m.bfRecords[def] != 0.0 { s.recording -= 1; }
        s.due_known = false;
        s.bn -= 1;
        let n = s.bn;
        let slot = s.bo[p];
        s.bo.copy_within(p + 1..n + 1, p);
        s.bo[n] = slot;
        if !quiet { self.touch(def); }
    }
    fn tick_due(&self, x: usize) -> bool {
        let s = &self.s;
        s.b_tick[x] != INF && if self.m.bfNoLastTick[s.b_def[x] as usize] != 0 { s.b_tick[x] < s.b_end[x] } else { s.b_tick[x] <= s.b_end[x] }
    }
    fn due_scan(&mut self) {
        let (mut end, mut tick) = (INF, INF);
        for p in 0..self.s.bn {
            let x = self.s.bo[p] as usize;
            if self.s.b_tick[x] != INF && self.tick_due(x) { tick = tick.min(self.s.b_tick[x]); } else { end = end.min(self.s.b_end[x]); }
        }
        self.s.next_expiry = end;
        self.s.next_tick = tick;
        self.s.due_known = true;
    }
    fn put_buff(&mut self, def: usize, applied: i32, end: i32, cast: i32) -> usize {
        let s = &mut self.s;
        let x = s.bo[s.bn] as usize;
        s.bn += 1;
        s.b_def[x] = def as i32;
        s.b_app[x] = applied;
        s.b_end[x] = end;
        s.b_cast[x] = cast;
        s.b_tick[x] = INF;
        s.b_with[x] = -1;
        s.b_skip[x] = 0;
        s.b_val[x] = 0.0;
        s.b_rec[x] = 0.0;
        s.b_snap[x] = 0.0;
        if cast == -1 { s.df_count[def] += 1; } else if end == INF { s.unsettled += 1; }
        if self.m.bfRecords[def] != 0.0 { s.recording += 1; }
        if s.due_known && end < s.next_expiry { s.next_expiry = end; }
        x
    }
    fn add_buff(&mut self, def: i32, frame: i32) -> bool {
        let d = def as usize;
        let duration = self.m.bfDuration[d];
        if duration == 0 { return false; }
        let owner = self.m.bfOwner[d] as usize;
        let mut end = if duration == INF { INF } else { frame + duration };
        let mut with_cast = -1;
        let every = self.m.bfEvery[d];
        let mut tick = if every == 0 { INF } else { frame + if self.m.bfTickNow[d] != 0 { 0 } else { every } };
        if self.m.bfWithCast[d] != 0 {
            if self.s.ac_skill[owner] == -1 || self.s.last_cast[owner] < 0 { return false; }
            let over = self.action_frame(owner, self.m.skDuration[self.s.ac_skill[owner] as usize]);
            if over <= frame { return false; }
            end = end.min(over);
            with_cast = self.s.last_cast[owner];
        } else if self.s.stop_end > frame {
            let held = self.held_from_now(frame, if self.m.bfSelf[d] != 0 { owner as i32 } else { NO_ONE });
            if held > 0 {
                if end != INF { end += held; }
                if tick != INF && tick > frame { tick += held; }
            }
        }
        let sc = self.m.bfSnapshot[d];
        let snapshot = if sc >= 0 { self.sums(sc as usize, frame); self.cc[sc as usize * NZ + Z_ATK] } else { 0.0 };
        let v = if self.m.bfValue[d] >= 0 && def < self.link_def { self.value(self.m.bfValue[d]) } else { 0.0 };
        let layers = self.m.bfLayers[d];
        let instances = self.m.bfInstances[d];
        let live = self.s.df_count[d];
        let mut over = if instances >= 0 { if instances == 0 { 0 } else { live + 1 - instances } } else if layers > 0 { live - layers + 1 } else { live };
        let (mut gone, mut gone_end, mut p) = (0, INF, 0);
        while over > 0 && p < self.s.bn {
            let x = self.s.bo[p] as usize;
            if self.s.b_def[x] != def || self.s.b_cast[x] != -1 {
                p += 1;
                continue;
            }
            gone_end = gone_end.min(self.s.b_end[x]);
            self.remove_buff(p, true);
            gone += 1;
            over -= 1;
        }
        if self.m.bfShared[d] != 0 {
            for p in 0..self.s.bn {
                let x = self.s.bo[p] as usize;
                if self.s.b_def[x] == def && self.s.b_cast[x] == -1 { self.s.b_end[x] = end; }
            }
            self.s.due_known = false;
        }
        let x = self.put_buff(d, frame, end, -1);
        self.s.b_with[x] = with_cast;
        self.s.b_val[x] = v;
        self.s.b_snap[x] = snapshot;
        if tick != INF {
            self.s.b_tick[x] = tick;
            self.s.due_known = false;
        }
        let group = self.m.bfGroup[d];
        if !(gone == 1 && self.m.bfValue[d] == -1 && end >= gone_end && (group < 0 || self.m.groupSize[group as usize] == 1)) { self.touch(d); }
        true
    }
    fn end_buff(&mut self, def: i32, frame: i32, layers: i32) -> bool {
        if self.s.df_count[def as usize] == 0 { return false; }
        self.ended_left = 0;
        self.ended_record = 0.0;
        let (mut n, mut p) = (0, 0);
        while p < self.s.bn && (layers == 0 || n < layers) {
            let x = self.s.bo[p] as usize;
            if self.s.b_def[x] != def || self.s.b_cast[x] != -1 || self.s.b_end[x] <= frame {
                p += 1;
                continue;
            }
            self.note_end(x, frame);
            self.remove_buff(p, false);
            n += 1;
        }
        n > 0
    }
    fn note_end(&mut self, x: usize, frame: i32) {
        if self.s.b_end[x] != INF { self.ended_left = self.ended_left.max(self.s.b_end[x] - frame + self.s.b_skip[x]); }
        self.ended_record += self.s.b_rec[x];
    }
    fn heard(&self, list: i32) -> bool {
        self.m.list0[list as usize] != self.m.list0[list as usize + 1]
    }
    fn emit_ended(&mut self, def: i32, consumed: i32) {
        let list = self.lb[E_BUFF_ENDED as usize] + def * 2 + consumed;
        if !self.heard(list) && self.m.bfWindows[def as usize] == 0 { return; }
        self.emit(list, E_BUFF_ENDED, self.m.bfOwner[def as usize], 1, -1, def, self.ended_left, self.ended_record);
    }
    fn end_marked(&mut self, consumed: i32, frame: i32) {
        for i in 0..self.marked {
            let def = self.s.b_def[self.marks[i] as usize];
            if (0..i).any(|j| self.s.b_def[self.marks[j] as usize] == def) { continue; }
            self.ended_left = 0;
            self.ended_record = 0.0;
            for j in i..self.marked { if self.s.b_def[self.marks[j] as usize] == def { self.note_end(self.marks[j] as usize, frame); } }
            self.emit_ended(def, consumed);
        }
    }
    fn drop_marked(&mut self) {
        for i in 0..self.marked {
            if let Some(p) = (0..self.s.bn).find(|&p| self.s.bo[p] == self.marks[i]) { self.remove_buff(p, false); }
        }
    }
    fn mark_buffs(&mut self, take: impl Fn(&Core, usize) -> bool) {
        self.marked = 0;
        for p in 0..self.s.bn {
            let x = self.s.bo[p] as usize;
            if take(self, x) {
                self.marks[self.marked] = x as i32;
                self.marked += 1;
            }
        }
    }
    fn settle(&mut self, frame: i32) {
        if self.s.unsettled == 0 { return; }
        let s = &mut self.s;
        for p in 0..s.bn {
            let x = s.bo[p] as usize;
            if s.b_cast[x] == -1 || s.b_end[x] != INF || s.cast_hits[(s.b_cast[x] & 255) as usize] > 0 { continue; }
            s.b_end[x] = frame + 1;
            s.unsettled -= 1;
            s.due_known = false;
        }
    }

    // damage
    fn add_of(m: &Model, s: &State, out: &mut [f64], x: usize, c: usize, n_classes: usize, sign: f64) {
        let row = s.b_def[x] as usize * n_classes + c;
        for k in m.bc0[row] as usize..m.bc0[row + 1] as usize {
            let v = if m.bcSlot[k] != 0 { s.b_val[x] } else { m.bcValue[k] };
            let z = m.bcZone[k] as usize;
            if z == Z_MULT { out[z] *= 1.0 + v; } else { out[z] += sign * v; }
        }
    }
    fn sums(&mut self, c: usize, frame: i32) {
        let op = self.m.clOp[c] as usize;
        if self.cc_version[c] == self.version[op] && frame < self.cc_until[c] { return; }
        let o = c * NZ;
        let (m, s, nc) = (&self.m, &self.s, self.n_classes);
        let out = &mut self.cc[o..o + NZ];
        out.copy_from_slice(&m.clBase[o..o + NZ]);
        let mut until = INF;
        let mut grouped = false;
        for p in 0..s.bn {
            let x = s.bo[p] as usize;
            let def = s.b_def[x] as usize;
            if s.b_cast[x] != -1 || m.bfConsumed[def] != 0 || s.b_end[x] <= frame || m.bfReach[def] & (1 << op) == 0 { continue; }
            until = until.min(s.b_end[x]);
            let g = m.bfGroup[def];
            if g < 0 {
                Self::add_of(m, s, out, x, c, nc, 1.0);
                continue;
            }
            if !grouped {
                self.group_best.fill(-1);
                grouped = true;
            }
            let best = self.group_best[g as usize];
            if best < 0 || {
                let b = best as usize;
                let (pd, pb) = (m.bfPriority[def], m.bfPriority[s.b_def[b] as usize]);
                pd > pb || (pd == pb && s.b_app[x] >= s.b_app[b])
            } { self.group_best[g as usize] = x as i32; }
        }
        if grouped { for g in 0..self.group_best.len() { if self.group_best[g] >= 0 { Self::add_of(m, s, out, self.group_best[g] as usize, c, nc, 1.0); } } }
        self.cc_version[c] = self.version[op];
        self.cc_until[c] = until;
        self.cc_factor[c] = Self::factor(m, out, c);
    }
    fn factor(m: &Model, z: &[f64], c: usize) -> f64 {
        let op = m.clOp[c] as usize;
        let atk = (m.opAtkBase[op] * (1.0 + m.opAtkPercent[op] + z[Z_ATK]) + m.opAtkFlat[op]) * m.opAtkBonus[op];
        atk * (1.0 + z[Z_BONUS]) * (1.0 + z[Z_AMP]) * (1.0 + z[Z_SUS]) * (1.0 + z[Z_TAKEN]) * z[Z_MULT] * m.clDefense[c] * ((m.clResist[c] + z[Z_IGNORE]) / 100.0)
    }
    fn draw(&mut self) -> f64 {
        let s = self.s.rng.wrapping_add(0x6d2b79f5);
        self.s.rng = s;
        let mut t = (s ^ (s >> 15)).wrapping_mul(s | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        (t ^ (t >> 14)) as f64 / 4294967296.0
    }
    fn land(&mut self, hit: i32, op: i32, cast: i32, frame: i32, plain: f64, rate: f64, cd: f64, roll: f64, fixed: bool) -> bool {
        let (mut exact, mut crit, mut chance) = (plain, false, 0.0);
        if cd != 0.0 || roll >= 0.0 {
            let r = rate.clamp(0.0, 1.0);
            if roll >= 0.0 {
                crit = roll < r;
                if crit { exact = plain * (1.0 + cd); }
            } else {
                exact = plain * (1.0 + r * cd);
                if r > 0.0 && r < 1.0 { chance = r; }
            }
        }
        self.log[self.s.hits] = Landing { frame, hit, op, cast, crit, exact, chance, low: if chance > 0.0 { plain } else { 0.0 } };
        self.s.hits += 1;
        self.s.total += exact;
        if self.s.recording > 0 && !fixed {
            for p in 0..self.s.bn {
                let x = self.s.bo[p] as usize;
                let r = self.m.bfRecords[self.s.b_def[x] as usize];
                if r != 0.0 && self.s.b_app[x] <= frame && frame < self.s.b_end[x] { self.s.b_rec[x] += r * exact; }
            }
        }
        crit
    }
    fn stagger_mult(&self, frame: i32) -> f64 {
        if self.s.stagger_until > frame { self.m.staggerMult[0] } else { 1.0 }
    }
    fn land_status(&mut self, c: i32, op: i32, frame: i32, base: f64, level: f64, side: i32, atk: f64, crits: bool) {
        let c = c as usize;
        self.sums(c, frame);
        let mut z = [0.0; NZ];
        z.copy_from_slice(&self.cc[c * NZ..c * NZ + NZ]);
        let mut f = self.cc_factor[c];
        if side != 0 {
            for k in 0..NZ { if side & (1 << k) != 0 { z[k] = self.captured[k]; } }
            if side & 1024 != 0 { z[Z_ATK] = atk; }
            f = Self::factor(&self.m, &z, c);
        }
        let plain = f * base * level * (1.0 + z[Z_AI] / 100.0) * self.stagger_mult(frame);
        self.land(-1 - c as i32, op, -1, frame, plain, z[Z_RATE], if crits { z[Z_CD] } else { 0.0 }, -1.0, false);
    }

    // SP, energy, Stagger
    fn sp_at(&self, frame: i32) -> f64 {
        let from = self.s.sp_frame.max(self.s.sp_paused);
        let v = self.m.spMax[0].min(self.s.sp + ((frame - from).max(0) as f64 * self.m.spRate[0]) / 30.0);
        let k = round(v * self.sp_grid);
        if (v * self.sp_grid - k).abs() < 1e-7 { k / self.sp_grid } else { v }
    }
    fn gain_sp(&mut self, amount: f64, frame: i32, natural: bool) {
        if amount <= 0.0 { return; }
        let before = self.sp_at(frame);
        let after = self.m.spMax[0].min(before + amount);
        self.s.sp = after;
        self.s.sp_returned = after.min(self.s.sp_returned + if natural { 0.0 } else { after - before });
        self.s.sp_frame = self.s.sp_frame.max(frame);
    }
    fn gain_energy(&mut self, op: usize, amount: f64, plain: bool) {
        if amount <= 0.0 { return; }
        self.s.energy[op] = self.m.opMaxEnergy[op].min(self.s.energy[op] + amount * if plain { 1.0 } else { self.m.opEfficiency[op] });
    }
    fn sp_list(&self, op: i32, kind: i32, natural: i32, source: i32) -> i32 {
        self.lb[E_SP as usize] + ((kind * 2 + natural) * self.n_sources + source) * self.n_ops as i32 + op
    }
    fn deal_poise(&mut self, op: i32, amount: f64, frame: i32) -> bool {
        if amount <= 0.0 || self.s.stagger_until > frame { return false; }
        let before = if self.s.stagger_until != -1 { self.m.maxPoise[0] } else { self.s.poise };
        let poise = before - amount * self.m.opPoise[op as usize] * self.m.poiseTaken[0];
        for i in 0..self.m.poiseNodes.len() {
            let n = self.m.poiseNodes[i];
            if before > n && poise <= n { self.emit(self.lb[E_STAGGER_NODE as usize] + op, E_STAGGER_NODE, op, 1, -1, 0, 0, 0.0); }
        }
        if poise > 0.0 {
            self.s.poise = poise;
            self.s.stagger_until = -1;
            return false;
        }
        self.s.poise = 0.0;
        self.s.stagger_until = frame + self.m.staggerFrames[0];
        self.emit(self.lb[E_STAGGERED as usize] + op, E_STAGGERED, op, 1, -1, 0, 0, 0.0);
        true
    }

    // clocks
    fn stop_scale(&self, who: i32, f: i32) -> f64 {
        let mut m: f64 = 1.0;
        for i in 0..self.s.sn {
            let k = f - self.s.s_start[i];
            if self.s.s_exempt[i] == who || k < 0 || k >= self.s.s_len[i] { continue; }
            m = m.min(self.m.scales[(self.s.s_scale[i] + k) as usize]);
        }
        m
    }
    fn in_own(&self, who: i32, f: i32, flag: i32) -> bool {
        (0..self.s.sn).any(|i| self.s.s_flag[i] & flag != 0 && self.s.s_exempt[i] == who && f >= self.s.s_start[i] && f < self.s.s_start[i] + self.s.s_len[i])
    }
    fn held_from_now(&self, frame: i32, spare: i32) -> i32 {
        let s = &self.s;
        let counts = |i: usize| s.s_flag[i] & 1 != 0 || s.s_exempt[i] != spare;
        let mut last = frame;
        for i in 0..s.sn { if counts(i) && s.s_start[i] <= frame { last = last.max(s.s_start[i] + s.s_len[i]); } }
        if last == frame { return 0; }
        let mut held = 0.0;
        for f in frame..last {
            let mut m: f64 = 1.0;
            for i in 0..s.sn {
                let k = f - s.s_start[i];
                if counts(i) && k >= 0 && k < s.s_len[i] { m = m.min(self.m.scales[(s.s_scale[i] + k) as usize]); }
            }
            held += 1.0 - m;
        }
        round(held) as i32
    }
    fn burst_due(&self, op: i32, frame: i32, delay: i32) -> i32 {
        let s = &self.s;
        let counts = |i: usize| s.s_exempt[i] != op || s.s_flag[i] & 1 != 0;
        let mut last = frame;
        for i in 0..s.sn { if counts(i) { last = last.max(s.s_start[i] + s.s_len[i]); } }
        if last <= frame { return frame + delay; }
        let mut f = frame;
        let mut run = 0.0;
        while run < delay as f64 && f < last {
            let mut rate: f64 = 1.0;
            for i in 0..s.sn {
                let k = f - s.s_start[i];
                if counts(i) && k >= 0 && k < s.s_len[i] { rate = rate.min(self.m.scales[(s.s_scale[i] + k) as usize]); }
            }
            run += rate;
            f += 1;
        }
        f + (round(delay as f64 - run) as i32).max(0)
    }
    fn shift_buffs(&mut self, start: i32, n: i32, debuffs: bool) {
        let s = &mut self.s;
        for p in 0..s.bn {
            let x = s.bo[p] as usize;
            let d = s.b_def[x] as usize;
            if debuffs && (self.m.bfEnemy[d] == 0 || self.m.bfFreeRuns[d] != 0) { continue; }
            s.b_end[x] = later(s.b_end[x], start, n);
            s.b_tick[x] = later(s.b_tick[x], start, n);
        }
        s.due_known = false;
    }
    fn shift_enemy(&mut self, start: i32, n: i32, reactions: bool) {
        let s = &mut self.s;
        s.in_end = later(s.in_end, start, n);
        s.vu_end = later(s.vu_end, start, n);
        s.stagger_until = later(s.stagger_until, start, n);
        s.frozen = later(s.frozen, start, n);
        for k in 0..4 { s.ph_end[k] = later(s.ph_end[k], start, n); }
        for k in 0..self.n_controls { s.ct_end[k] = later(s.ct_end[k], start, n); }
        if !reactions { return; }
        for k in 0..4 {
            if s.rs_level[k] == 0 { continue; }
            if s.rs_app[k] <= start && s.rs_end[k] > start { s.rs_app[k] += n; }
            s.rs_end[k] = later(s.rs_end[k], start, n);
            s.rs_tick[k] = later(s.rs_tick[k], start, n);
        }
    }
    fn shift_world(&mut self, start: i32, n: i32) {
        if n == 0 { return; }
        self.shift_enemy(start, n, true);
        self.shift_buffs(start, n, false);
        self.shift_items(0, 1, start, n);
        for k in 0..self.n_windows { if self.s.w_until[k] != -1 { self.s.w_until[k] = later(self.s.w_until[k], start, n); } }
    }
    fn shift_operator(&mut self, op: usize, start: i32, n: i32) {
        if n == 0 { return; }
        self.shift_items(2 + op as i32, -1, start, n);
        let s = &mut self.s;
        if s.ac_skill[op] != -1 {
            s.ac_frame[op] += n;
            for k in op * 4..op * 4 + s.ac_skips[op] { s.sk_at[k] += n; }
        }
        for k in op * 2..op * 2 + s.cn_n[op] {
            s.cn_a[k] = later(s.cn_a[k], start, n);
            s.cn_b[k] = later(s.cn_b[k], start, n);
            s.cn_e[k] = later(s.cn_e[k], start, n);
        }
    }
    fn put_stop(&mut self, start: i32, scale: i32, len: i32, exempt: i32, flag: i32) {
        let s = &mut self.s;
        let i = s.sn;
        s.sn += 1;
        s.s_start[i] = start;
        s.s_scale[i] = scale;
        s.s_len[i] = len;
        s.s_exempt[i] = exempt;
        s.s_flag[i] = flag;
        s.stop_end = s.stop_end.max(start + len);
    }
    fn slow_down(&mut self, caster: i32, from: usize, to: usize, frame: i32, flag: i32) {
        let s = &mut self.s;
        let mut n = 0;
        for i in 0..s.sn {
            if s.s_start[i] + s.s_len[i] <= frame { continue; }
            s.s_start[n] = s.s_start[i];
            s.s_scale[n] = s.s_scale[i];
            s.s_len[n] = s.s_len[i];
            s.s_exempt[n] = s.s_exempt[i];
            s.s_flag[n] = s.s_flag[i];
            n += 1;
        }
        s.sn = n;
        if n == 0 { s.stop_end = 0; }
        for d in from..to {
            let (start, scale, len) = if caster == BREAK { (frame, self.m.breakScale[0], self.m.breakHold[0]) } else { (frame + self.m.slowFrom[d], self.m.slowScale[d], self.m.slowLen[d]) };
            let mut lost = [0i32; 5];
            let mut since = [start; 5];
            for who in -1..self.n_ops as i32 {
                let w = if who < 0 { NO_ONE } else { who };
                if who >= 0 && (who == caster || (flag & 2 != 0 && self.in_own(who, start, 2))) { continue; }
                let mut sum = 0.0;
                let mut first = -1;
                for k in 0..len {
                    let v = self.m.scales[(scale + k) as usize];
                    let held = if self.s.sn == 0 { 1.0 - v } else if who >= 0 && self.in_own(who, start + k, 1) { 0.0 } else { (self.stop_scale(w, start + k) - v).max(0.0) };
                    if held > 0.0 && first < 0 { first = start + k; }
                    sum += held;
                }
                lost[(who + 1) as usize] = round(sum) as i32;
                if first >= 0 { since[(who + 1) as usize] = first; }
            }
            self.shift_world(start, lost[0]);
            self.put_stop(start, scale, len, caster, flag);
            for op in 0..self.n_ops { if lost[op + 1] > 0 { self.shift_operator(op, since[op + 1], lost[op + 1]); } }
            if flag & 1 != 0 && lost[0] != 0 {
                for i in 0..self.s.qn { if self.s.q_kind[i] == Q_BURST && self.s.q_op[i] == caster && self.s.q_f[i] > start { self.move_item(i, lost[0]); } }
            }
        }
    }
    fn break_hold(&mut self, frame: i32) {
        let mut running = false;
        for i in 0..self.s.sn {
            let k = frame - self.s.s_start[i];
            if k < 0 || k >= self.s.s_len[i] { continue; }
            if self.s.s_flag[i] & 1 != 0 { return; }
            if self.m.scales[(self.s.s_scale[i] + k) as usize] < 1.0 { running = true; }
        }
        if !running { return self.slow_down(BREAK, 0, 1, frame, 0); }
        let n = self.m.breakHold[0];
        for i in 0..self.s.sn {
            if self.s.s_start[i] >= frame { self.s.s_start[i] += n; } else if frame < self.s.s_start[i] + self.s.s_len[i] {
                let k = frame - self.s.s_start[i];
                self.put_stop(frame + n, self.s.s_scale[i] + k, self.s.s_len[i] - k, self.s.s_exempt[i], self.s.s_flag[i]);
                self.s.s_len[i] = k;
            }
            self.s.stop_end = self.s.stop_end.max(self.s.s_start[i] + self.s.s_len[i]);
        }
        self.shift_world(frame, n);
        self.put_stop(frame, self.m.breakScale[0], n, BREAK, 0);
        for op in 0..self.n_ops { self.shift_operator(op, frame, n); }
    }
    fn freeze(&mut self, control: usize, frame: i32, length: i32) {
        let end = frame + length;
        let was = self.s.frozen;
        let lost = (end - frame.max(was)).max(0);
        if lost > 0 {
            let own = if self.s.ct_app[control] == frame { self.s.ct_end[control] } else { -1 };
            self.shift_enemy(frame, lost, false);
            if own >= 0 { self.s.ct_end[control] = own; }
            self.shift_items(1, -1, frame, lost);
            self.shift_buffs(frame, lost, true);
        }
        self.s.frozen = was.max(end);
    }

    // the enemy's statuses
    fn expire_enemy(&mut self, frame: i32) {
        let s = &mut self.s;
        if s.in_end <= frame { s.in_element = -1; s.in_stacks = 0; s.in_end = -1; }
        if s.vu_end <= frame { s.vu_stacks = 0; s.vu_end = -1; }
        for k in 0..4 {
            if s.rs_level[k] > 0 && s.rs_end[k] <= frame { s.rs_level[k] = 0; s.rs_tick[k] = INF; }
            if s.ph_end[k] <= frame { s.ph_end[k] = -1; }
        }
    }
    fn shatter(&mut self, by: i32) {
        let level = self.s.rs_level[2];
        if level == 0 { return; }
        self.s.rs_level[2] = 0;
        self.emit(self.lb[E_SHATTER as usize] + by, E_SHATTER, by, level, -1, level, 0, 0.0);
    }
    fn add_vulnerable(&mut self, n: i32, frame: i32, op: i32, shatters: bool) {
        let before = self.s.vu_stacks;
        let stacks = (before + n).min(4);
        if before == 0 { self.s.vu_by = op; }
        self.s.vu_stacks = stacks;
        self.s.vu_end = (if before == 0 { 0 } else { self.s.vu_end }).max(frame + 600);
        self.emit(self.lb[E_VULNERABLE as usize] + (stacks * 5 + before) * self.n_ops as i32 + op, E_VULNERABLE, op, stacks, -1, stacks, before, 0.0);
        if shatters { self.shatter(self.s.vu_by); }
    }
    fn apply_to_enemy(&mut self, p: usize, frame: i32, op: i32, kind: i32) -> i32 {
        let (a, b, n_ops) = (self.m.apps[p + 2], self.m.apps[p + 3], self.n_ops as i32);
        match self.m.apps[p] {
            0 => {
                let cur = self.s.in_element;
                if cur == -1 || cur == a {
                    let n = ((if cur == -1 { 0 } else { self.s.in_stacks }) + b).min(4);
                    self.s.in_element = a;
                    self.s.in_stacks = n;
                    self.s.in_end = frame + 600;
                    self.emit(self.lb[E_INFLICTED as usize] + (a * 5 + n) * n_ops + op, E_INFLICTED, op, n, -1, a, n, 0.0);
                    if cur == a {
                        self.emit(self.lb[E_BURST_APPLIED as usize] + a * n_ops + op, E_BURST_APPLIED, op, 1, -1, a, 0, 0.0);
                        let due = self.burst_due(op, frame, self.m.burstDelay[a as usize]);
                        self.push(Q_BURST, due, 2 + op, op, -1, a, kind, 0, -1, 0.0);
                    }
                    return 0;
                }
                let level = self.s.in_stacks.min(4);
                let st = (a - 1) as usize;
                self.s.in_element = -1;
                self.s.in_stacks = 0;
                self.s.in_end = -1;
                let held = if self.s.stop_end > frame { self.held_from_now(frame, NO_ONE) } else { 0 };
                self.s.rs_level[st] = level;
                self.s.rs_app[st] = frame;
                self.s.rs_end[st] = frame + self.m.statusFrames[st * 4 + level as usize - 1] + held;
                self.s.rs_op[st] = op;
                self.s.rs_tick[st] = if st == 0 { frame + 30 + held } else { INF };
                self.emit(self.lb[E_REACTION as usize] + (st as i32 * 7 + cur + 1) * n_ops + op, E_REACTION, op, level, -1, st as i32, a, 0.0);
                0
            }
            1 => {
                self.s.ct_app[a as usize] = frame;
                self.s.ct_end[a as usize] = frame + b;
                let freezes = if self.m.apps[p + 4] != 0 { b } else { 0 };
                self.emit(self.lb[E_CONTROL as usize] + a * n_ops + op, E_CONTROL, op, 1, -1, a, freezes, 0.0);
                0
            }
            2 => {
                let n = self.s.vu_stacks;
                if n == 0 && b == 0 {
                    self.add_vulnerable(1, frame, op, true);
                    return 0;
                }
                let by = if n > 0 { self.s.vu_by } else { op };
                self.add_vulnerable(1, frame, op, false);
                self.s.ph_end[a as usize] = frame + 90;
                self.emit(self.lb[E_PHYSICAL as usize] + (a * 2 + b) * n_ops + op, E_PHYSICAL, op, 1, -1, a, b, 0.0);
                self.shatter(by);
                0
            }
            3 => {
                self.add_vulnerable(a, frame, op, true);
                0
            }
            4 => {
                let cur = self.s.in_element;
                if cur == -1 || a & (1 << cur) == 0 { return 0; }
                let n = self.s.in_stacks;
                self.s.in_element = -1;
                self.s.in_stacks = 0;
                self.s.in_end = -1;
                self.emit(self.lb[E_CONSUMED as usize] + cur * n_ops + op, E_CONSUMED, op, n, -1, cur, n, 0.0);
                n
            }
            x => panic!("application {x}"),
        }
    }

    // events and triggers
    fn emit(&mut self, list: i32, kind: i32, op: i32, count: i32, cast: i32, a: i32, b: i32, v: f64) {
        self.ev.push(Event { list, kind, op, count, cast, a, b, v });
    }
    fn tell(&mut self, list: i32, kind: i32, op: i32, count: i32, a: i32, b: i32, v: f64) {
        if self.heard(list) { self.emit(list, kind, op, count, -1, a, b, v); }
    }
    fn takes(flags: i32, filter: i32) -> bool {
        match filter {
            F_ALL => true,
            F_AFTER => flags & T_BEFORE == 0,
            F_BEFORE => flags & T_BEFORE != 0,
            F_BEFORE_INFLICTION => flags & (T_BEFORE | T_INFLICTION) == T_BEFORE | T_INFLICTION,
            _ => flags & (T_BEFORE | T_INFLICTION) == T_BEFORE,
        }
    }
    fn regs(&mut self, e: usize, frame: i32) {
        let x = self.ev[e];
        self.r_frame = frame;
        self.r_count = x.count;
        self.r_consumed = 0;
        if x.kind == E_BUFF_ENDED {
            self.r_remaining = x.b as f64 / 30.0;
            self.r_recorded = x.v;
        }
    }
    fn hear(&mut self, e: usize, filter: i32, origin: i32, origin_kind: i32, frame: i32, react: bool) {
        let x = self.ev[e];
        if react {
            if x.kind == E_CONTROL && x.b > 0 { self.freeze(x.a as usize, frame, x.b); } else if x.kind == E_BUFF_ENDED && self.m.bfWindows[x.a as usize] != 0 {
                for k in 0..self.n_windows { if self.s.w_until[k] != -1 && self.s.w_buff[k] == x.a { self.s.w_until[k] = -1; } }
            }
        }
        let list = x.list as usize;
        let (from, to) = (self.m.list0[list] as usize, self.m.list0[list + 1] as usize);
        if from == to || (if filter == F_AFTER { self.m.listFlags[list] & 2 == 0 } else { filter != F_ALL && self.m.listFlags[list] & 1 == 0 }) { return; }
        let mut on = 0u32;
        let mut set = false;
        for k in from..to {
            let t = self.m.listeners[k] as usize;
            let f = self.m.trFlags[t];
            if !Self::takes(f, filter) || (f & T_BY_CONTROLLED != 0 && x.op != self.s.controlled) { continue; }
            if self.m.trIf[t] >= 0 {
                if !set {
                    self.regs(e, frame);
                    set = true;
                }
                if !self.cond(self.m.trIf[t]) { continue; }
            }
            on |= 1 << (k - from);
        }
        for k in from..to {
            if on & (1 << (k - from)) == 0 { continue; }
            let t = self.m.listeners[k] as usize;
            if self.m.trDelay[t] < 0 {
                self.act(t, e, origin, origin_kind, frame);
                continue;
            }
            let f = self.m.trFlags[t];
            let owner = self.m.trOwner[t];
            let bind = x.kind == E_CAST && (f & T_DETACHED == 0 || self.m.trLaunch[t] >= 0);
            let loose = f & T_DETACHED != 0 && bind;
            let i = self.push(
                if f & T_AFTER_HITS != 0 { Q_AFTER } else { Q_ACTION }, frame + self.m.trDelay[t], 2 + if bind { x.op } else { owner }, owner, if bind { x.cast } else { -1 }, t as i32, x.count,
                (if loose { QF_DETACHED } else { 0 }) | (if f & T_AWAITED != 0 { QF_AWAITED } else { 0 }), if loose { frame + self.m.trLaunch[t] } else { -1 }, (origin * 8 + origin_kind) as f64,
            );
            self.s.q_c[i] = x.op;
        }
    }
    fn run(&mut self, base: usize, n: usize, which: i32, filter: i32, origin: i32, origin_kind: i32, frame: i32, react: bool) {
        let start = self.ev.len();
        for e in base..base + n {
            let kind = self.ev[e].kind;
            let skip = match which {
                W_ALL => false,
                W_SHATTER => kind != E_SHATTER,
                W_NOT_SHATTER => kind == E_SHATTER,
                W_PHYSICAL => kind != E_PHYSICAL,
                _ => kind == E_PHYSICAL,
            };
            if !skip { self.hear(e, filter, origin, origin_kind, frame, react); }
        }
        self.chain(start, origin, origin_kind, frame);
        self.ev.truncate(start);
    }
    fn chain(&mut self, start: usize, origin: i32, origin_kind: i32, frame: i32) {
        let mut e = start;
        while e < self.ev.len() {
            self.hear(e, F_ALL, origin, origin_kind, frame, true);
            e += 1;
        }
    }
    fn act(&mut self, t: usize, e: usize, origin: i32, origin_kind: i32, frame: i32) {
        let owner = self.m.trOwner[t];
        for a in self.m.trActs0[t] as usize..self.m.trActs1[t] as usize {
            self.regs(e, frame);
            if self.m.acIf[a] >= 0 && !self.cond(self.m.acIf[a]) { continue; }
            let (x, b) = (self.m.acA[a], self.m.acB[a]);
            match self.m.acKind[a] {
                0 => self.open_combo(a, e, owner, origin, origin_kind, frame),
                1 => {
                    if self.add_buff(x, frame) { self.tell(self.lb[E_BUFF_APPLIED as usize] + x, E_BUFF_APPLIED, owner, 1, x, 0, 0.0); }
                }
                2 => {
                    if self.end_buff(x, frame, b) { self.emit_ended(x, 1); }
                }
                3 => {
                    let who = if x < 0 { self.ev[e].op } else { x };
                    self.set_cooldown(a, who as usize, frame);
                }
                4 => {
                    let now = self.m.acC[a] != 0;
                    let ev = self.ev[e];
                    let tick = ev.kind == E_BUFF_TICK;
                    for h in x as usize..b as usize {
                        let fixed = if self.m.hitFixed[h] >= 0 { self.value(self.m.hitFixed[h]) } else { 0.0 };
                        let snapshot = tick && self.m.hitFlags[h] & H_ATK_SNAPSHOT != 0;
                        for k in self.m.hitFrames0[h] as usize..self.m.hitFrames1[h] as usize {
                            if now && self.m.frames[k] == 0 { continue; }
                            let i = self.push(Q_HIT, frame + self.m.frames[k], 2 + owner, owner, -1, h as i32, 1, QF_TRIGGER | if snapshot { QF_SNAPSHOT } else { 0 }, -1, if snapshot { ev.v } else { fixed });
                            if tick && ev.b == 1 {
                                self.s.q_c[i] = ev.a;
                                self.s.q_d[i] = frame;
                            }
                        }
                    }
                    if now {
                        for h in x as usize..b as usize {
                            for k in self.m.hitFrames0[h] as usize..self.m.hitFrames1[h] as usize {
                                if self.m.frames[k] != 0 { continue; }
                                let v = if self.m.hitFixed[h] >= 0 { self.value(self.m.hitFixed[h]) } else { 0.0 };
                                self.land_hit(h, owner, -1, frame, 1, QF_TRIGGER, v, -1, -1);
                            }
                        }
                    }
                }
                5 => {
                    let amount = self.value(self.m.acValue[a]);
                    self.gain_sp(amount, frame, x != 0);
                    if amount > 0.0 { self.tell(self.sp_list(owner, if origin == owner { origin_kind } else { K_NONE }, x, b), E_SP, owner, 1, 0, 0, 0.0); }
                }
                6 => self.judge_jump(a, owner as usize, frame),
                7 => {
                    let n = round(self.value(self.m.acValue[a]) * 30.0) as i32;
                    for p in 0..self.s.bn {
                        let y = self.s.bo[p] as usize;
                        if self.s.b_def[y] == x && self.s.b_cast[y] == -1 && self.s.b_end[y] > frame && self.s.b_end[y] != INF { self.s.b_end[y] = (frame + 1).max(self.s.b_end[y] + n); }
                    }
                    self.s.due_known = false;
                    self.touch(x as usize);
                }
                8 => {
                    for p in (x as usize..b as usize).step_by(5) {
                        if self.m.apps[p + 1] < 0 || self.cond(self.m.apps[p + 1]) {
                            self.expire_enemy(frame);
                            self.apply_to_enemy(p, frame, owner, K_NONE);
                        }
                    }
                }
                9 => {
                    let v = self.value(self.m.acValue[a]) * if x & 2 != 0 { self.m.opMaxEnergy[owner as usize] } else { 1.0 };
                    self.gain_energy(owner as usize, v, x & 1 == 1);
                }
                y => panic!("action {y}"),
            }
        }
    }
    fn open_combo(&mut self, a: usize, e: usize, owner: i32, origin: i32, origin_kind: i32, frame: i32) {
        let at = self.m.acB[a] as usize;
        let n = self.m.combos[at] as usize;
        let seconds = self.m.combos[at + 1 + n];
        if self.m.combos[at + 2 + n] == 0 && origin == owner && origin_kind == K_COMBO { return; }
        let mut first = if n > 0 { INF } else { 0 };
        for i in 0..n { first = first.min(self.s.ready[self.m.combos[at + 1 + i] as usize]); }
        let blocked = first > frame;
        let s = &mut self.s;
        for k in 0..self.n_windows {
            if self.m.acA[a] & (1 << k) == 0 { continue; }
            let kept = s.w_until[k] != -1 && !(s.w_pressed[k] != 0 || (!blocked && s.w_from[k] < first));
            s.w_count[k] = self.ev[e].count.max(if kept && s.w_until[k] >= frame { s.w_count[k] } else { 0 });
            s.w_from[k] = frame;
            s.w_until[k] = if seconds == INF { INF } else { frame + seconds };
            s.w_pressed[k] = 0;
            s.w_buff[k] = self.m.acC[a];
        }
    }
    fn set_cooldown(&mut self, a: usize, who: usize, frame: i32) {
        let v = self.value(self.m.acValue[a]);
        let mode = self.m.acC[a];
        for s in self.m.opSkills0[who] as usize..self.m.opSkills1[who] as usize {
            if self.m.skKind[s] != self.m.acB[a] { continue; }
            let n = round(if mode == 0 || mode == 2 { v * 30.0 } else { v * self.m.skCooldown[s] as f64 }) as i32;
            if mode >= 2 { self.s.ready[s] = frame + n; } else if self.s.ready[s] > frame { self.s.ready[s] = frame.max(self.s.ready[s] + n); }
        }
    }
    fn judge_jump(&mut self, a: usize, op: usize, frame: i32) {
        if self.s.ac_skill[op] != self.m.acA[a] { return; }
        let head = self.playhead(op, frame);
        let from = self.m.acB[a];
        if head >= from { return; }
        let cast = self.s.ac_cast[op];
        for l in self.log[..self.s.hits].iter().rev() {
            if l.frame < self.s.ac_frame[op] { break; }
            if l.cast != cast { continue; }
            let h = l.hit as usize;
            if (self.m.hitFrames0[h]..self.m.hitFrames1[h]).any(|k| self.m.frames[k as usize] >= head && self.m.frames[k as usize] <= from) { return; }
        }
        let taken = self.m.acValue[a] < 0 || self.cond(self.m.acValue[a]);
        let to = self.m.acC[a];
        let has = (0..self.s.qn).rev().find(|&i| self.s.q_kind[i] == Q_JUMP && self.s.q_flag[i] & QF_END == 0 && self.s.q_cast[i] == cast && self.s.q_a[i] == from && self.s.q_b[i] == to);
        match has {
            Some(i) if !taken => self.drop_item(i),
            None if taken => {
                self.push(Q_JUMP, frame + from - head, 2 + op as i32, op as i32, cast, from, to, 0, -1, 0.0);
            }
            _ => {}
        }
    }

    // landings
    fn record_status(&mut self, base: usize, n: usize, which: i32, frame: i32, side: i32) {
        for e in base..base + n {
            let x = self.ev[e];
            let op = x.op as usize;
            match x.kind {
                E_REACTION if which != W_PHYSICAL => self.land_status(self.m.opReaction[op * 6 + x.b as usize], x.op, frame, self.m.reactionBase[x.count as usize - 1], self.m.opLevelArts[op], side & (1 << Z_BONUS), 0.0, true),
                E_PHYSICAL if which != W_NOT_PHYSICAL => self.land_status(self.m.opLift[op], x.op, frame, self.m.liftBase[0], self.m.opLevelPhysical[op], side, 0.0, true),
                E_SHATTER if which != W_PHYSICAL => self.land_status(self.m.opShatter[op], x.op, frame, self.m.shatterBase[x.count as usize - 1], self.m.opLevelArts[op], 0, 0.0, true),
                _ => {}
            }
        }
    }
    fn capture(&mut self, c: i32, frame: i32) {
        let c = c as usize;
        self.sums(c, frame);
        self.captured.copy_from_slice(&self.cc[c * NZ..c * NZ + NZ]);
    }
    fn hit_regs(&mut self, frame: i32, count: i32, consumed: i32) {
        self.r_frame = frame;
        self.r_count = count;
        self.r_consumed = consumed;
    }
    fn land_hit(&mut self, h: usize, op: i32, cast: i32, frame: i32, count: i32, flag: i32, v: f64, first_tick: i32, first_applied: i32) {
        const SIDE: i32 = (1 << Z_ATK) | (1 << Z_BONUS) | (1 << Z_AMP) | (1 << Z_RATE) | (1 << Z_CD) | (1 << Z_AI);
        let kind = self.m.hitKind[h];
        let flags = self.m.hitFlags[h];
        let o = op as usize;
        let top = self.ev.len();
        let (mut sp1, mut sp2) = (-1, -1);
        if flag & QF_SP != 0 {
            let s = self.cast_skill[cast as usize] as usize;
            self.gain_sp(self.m.skGain[s], frame, self.m.skGainNatural[s] != 0);
            sp1 = self.sp_list(op, kind, self.m.skGainNatural[s], self.m.skGainSource[s]);
        }
        self.expire_enemy(frame);
        self.hit_regs(frame, count, 0);
        let extra = if self.m.hitExtraIf[h] >= 0 && self.cond(self.m.hitExtraIf[h]) { self.m.hitExtra[h] } else { 1.0 };
        let mut consumed = 0;
        let base = self.ev.len();
        for p in (self.m.hitApps0[h] as usize..self.m.hitApps1[h] as usize).step_by(5) {
            self.hit_regs(frame, count, consumed);
            if self.m.apps[p + 1] < 0 || self.cond(self.m.apps[p + 1]) { consumed += self.apply_to_enemy(p, frame, op, kind); }
        }
        let n = self.ev.len() - base;
        let (mut shattering, mut lifted, mut reacted) = (false, false, None);
        for e in base..base + n {
            match self.ev[e].kind {
                E_SHATTER => shattering = true,
                E_PHYSICAL => lifted = true,
                E_REACTION => reacted = Some(self.ev[e]),
                _ => {}
            }
        }
        shattering &= lifted;
        let mut side = 0;
        if n > 0 && self.has_before { self.run(base, n, W_ALL, F_BEFORE_INFLICTION, op, kind, frame, false); }
        if let Some(x) = reacted {
            self.capture(self.m.opReaction[o * 6 + x.b as usize], frame);
            side = 1 << Z_BONUS;
        }
        if n > 0 && self.has_before {
            if shattering {
                self.run(base, n, W_NOT_SHATTER, F_BEFORE_REST, op, kind, frame, false);
                self.capture(self.m.opLift[o], frame);
                side = SIDE;
                self.run(base, n, W_SHATTER, F_BEFORE_REST, op, kind, frame, false);
            } else { self.run(base, n, W_ALL, F_BEFORE_REST, op, kind, frame, false); }
        }
        let has_buffs = self.m.hitBuffs0[h] != self.m.hitBuffs1[h];
        if has_buffs { self.apply_hit_buffs(h, op, kind, frame, count, consumed, 1); }
        if flags & H_SP_BEFORE != 0 && self.m.hitSp[h] >= 0 {
            let list = self.hit_gain(h, op, kind, frame, count, consumed);
            if list >= 0 && self.heard(list) {
                let b = self.ev.len();
                self.emit(list, E_SP, op, 1, -1, 0, 0, 0.0);
                self.run(b, 1, W_ALL, F_ALL, op, kind, frame, true);
                self.ev.truncate(b);
            }
        }
        if reacted.is_some_and(|x| x.a == 0) { self.snapshot_combustion(op, frame); }
        if lifted {
            self.record_status(base, n, W_PHYSICAL, frame, if shattering { side } else { 0 });
            self.run(base, n, W_PHYSICAL, F_AFTER, op, kind, frame, true);
        }
        let mut crit = false;
        if flags & H_FIXED != 0 { self.land(h as i32, op, cast, frame, v, 0.0, 0.0, -1.0, true); } else {
            let roll = if flags & H_ROLLS != 0 { self.draw() } else { -1.0 };
            let c = self.m.hitClass[h] as usize;
            self.sums(c, frame);
            let mut f = self.cc_factor[c];
            let (mut rate, mut cd) = (self.cc[c * NZ + Z_RATE], self.cc[c * NZ + Z_CD]);
            if (cast >= 0 && self.cast_held(cast)) || flag & QF_SNAPSHOT != 0 || first_tick >= 0 {
                let mut z = [0.0; NZ];
                z.copy_from_slice(&self.cc[c * NZ..c * NZ + NZ]);
                let s = &self.s;
                for p in 0..s.bn {
                    let x = s.bo[p] as usize;
                    if cast >= 0 && s.b_cast[x] == cast && s.b_end[x] > frame && self.m.bfReach[s.b_def[x] as usize] & (1 << op) != 0 { Self::add_of(&self.m, s, &mut z, x, c, self.n_classes, 1.0); }
                    if first_tick >= 0 && s.b_def[x] == first_tick && s.b_app[x] == first_applied { Self::add_of(&self.m, s, &mut z, x, c, self.n_classes, -1.0); }
                }
                if flag & QF_SNAPSHOT != 0 { z[Z_ATK] = v; }
                f = Self::factor(&self.m, &z, c);
                rate = z[Z_RATE];
                cd = z[Z_CD];
            }
            let mut scale = self.m.hitScale[h] * extra;
            if self.m.hitValue[h] >= 0 {
                self.hit_regs(frame, count, consumed);
                scale *= self.value(self.m.hitValue[h]);
            }
            let stagger = if flags & H_FINISHER != 0 { self.m.staggerMult[0] } else { self.stagger_mult(frame) };
            crit = self.land(h as i32, op, cast, frame, f * scale * stagger, rate, cd, roll, false);
        }
        let buff_base = self.ev.len();
        if has_buffs { self.apply_hit_buffs(h, op, kind, frame, count, consumed, 0); }
        let buff_n = self.ev.len() - buff_base;
        if flags & H_SP_BEFORE == 0 && self.m.hitSp[h] >= 0 { sp2 = self.hit_gain(h, op, kind, frame, count, consumed); }
        if self.m.hitEnergy[h] >= 0 {
            self.hit_regs(frame, count, consumed);
            let v = self.value(self.m.hitEnergy[h]);
            self.gain_energy(o, v, false);
        }
        if n > 0 { self.record_status(base, n, W_NOT_PHYSICAL, frame, if reacted.is_some() { side } else { 0 }); }
        let poise_base = self.ev.len();
        if self.m.hitPoise[h] >= 0 && (flags & H_POISE_CONTROLLED == 0 || self.s.controlled == op) {
            self.hit_regs(frame, count, consumed);
            let v = self.value(self.m.hitPoise[h]);
            if self.deal_poise(op, v, frame) { self.break_hold(frame); }
        }
        let poise_n = self.ev.len() - poise_base;
        let hit_list = self.lb[E_HIT as usize] + h as i32 * 2 + crit as i32;
        let heard = self.heard(hit_list);
        if heard || n > 0 || buff_n > 0 || poise_n > 0 || sp1 >= 0 || sp2 >= 0 {
            let hit_at = self.ev.len();
            if heard { self.emit(hit_list, E_HIT, op, 1, cast, h as i32, 0, 0.0); }
            let sp_at = self.ev.len();
            if sp1 >= 0 { self.tell(sp1, E_SP, op, 1, 0, 0, 0.0); }
            if sp2 >= 0 { self.tell(sp2, E_SP, op, 1, 0, 0, 0.0); }
            let start = self.ev.len();
            for e in hit_at..sp_at { self.hear(e, F_AFTER, op, kind, frame, true); }
            for e in base..base + n { if !(lifted && self.ev[e].kind == E_PHYSICAL) { self.hear(e, F_AFTER, op, kind, frame, true); } }
            for e in poise_base..poise_base + poise_n { self.hear(e, F_AFTER, op, kind, frame, true); }
            for e in buff_base..buff_base + buff_n { self.hear(e, F_AFTER, op, kind, frame, true); }
            for e in sp_at..start { self.hear(e, F_AFTER, op, kind, frame, true); }
            self.chain(start, op, kind, frame);
        }
        self.ev.truncate(top);
    }
    fn cast_held(&self, cast: i32) -> bool {
        (0..self.s.bn).any(|p| self.s.b_cast[self.s.bo[p] as usize] == cast)
    }
    fn hit_gain(&mut self, h: usize, op: i32, kind: i32, frame: i32, count: i32, consumed: i32) -> i32 {
        self.hit_regs(frame, count, consumed);
        let amount = self.value(self.m.hitSp[h]);
        self.gain_sp(amount, frame, self.m.hitSpNatural[h] != 0);
        if amount > 0.0 { self.sp_list(op, kind, self.m.hitSpNatural[h], self.m.hitSpSource[h]) } else { -1 }
    }
    fn apply_hit_buffs(&mut self, h: usize, op: i32, kind: i32, frame: i32, count: i32, consumed: i32, before: i32) {
        let b = self.ev.len();
        for p in (self.m.hitBuffs0[h] as usize..self.m.hitBuffs1[h] as usize).step_by(3) {
            if self.m.hitBuffs[p + 1] != before { continue; }
            self.hit_regs(frame, count, consumed);
            if self.m.hitBuffs[p + 2] >= 0 && !self.cond(self.m.hitBuffs[p + 2]) { continue; }
            let def = self.m.hitBuffs[p];
            if self.add_buff(def, frame) { self.tell(self.lb[E_BUFF_APPLIED as usize] + def, E_BUFF_APPLIED, op, 1, def, 0, 0.0); }
        }
        if before == 0 || self.ev.len() == b { return; }
        self.run(b, self.ev.len() - b, W_ALL, F_ALL, op, kind, frame, true);
        self.ev.truncate(b);
    }
    fn snapshot_combustion(&mut self, op: i32, frame: i32) {
        if self.s.rs_level[0] == 0 || self.s.rs_op[0] != op { return; }
        let c = self.m.opTick[op as usize] as usize;
        self.sums(c, frame);
        self.s.rs_snap = self.cc[c * NZ + Z_ATK];
    }
    fn land_burst(&mut self, op: i32, element: i32, kind: i32, frame: i32) {
        let b = self.ev.len();
        self.expire_enemy(frame);
        self.emit(self.lb[E_BURST as usize] + element * self.n_ops as i32 + op, E_BURST, op, 1, -1, element, 0, 0.0);
        if self.has_before { self.run(b, 1, W_ALL, F_BEFORE, op, kind, frame, false); }
        self.land_status(self.m.opBurst[op as usize * 6 + element as usize], op, frame, self.m.burstBase[0], self.m.opLevelArts[op as usize], 0, 0.0, true);
        self.run(b, 1, W_ALL, F_AFTER, op, kind, frame, true);
        self.ev.truncate(b);
    }
    fn tick_combustion(&mut self, frame: i32) {
        let op = self.s.rs_op[0];
        let level = self.s.rs_level[0];
        self.s.rs_tick[0] += 30;
        self.land_status(self.m.opTick[op as usize], op, frame, self.m.tickBase[level as usize - 1], self.m.opLevelArts[op as usize], 1024, self.s.rs_snap, false);
        let b = self.ev.len();
        self.tell(self.lb[E_COMBUSTION_TICK as usize] + op, E_COMBUSTION_TICK, op, 1, level, 0, 0.0);
        if self.ev.len() > b { self.run(b, self.ev.len() - b, W_ALL, F_ALL, NO_ONE, K_NONE, frame, true); }
        self.ev.truncate(b);
        self.snapshot_combustion(op, frame);
    }

    // casts
    fn action_frame(&self, op: usize, x: i32) -> i32 {
        let s = &self.s;
        let mut f = s.ac_frame[op] + x;
        for k in op * 4..op * 4 + s.ac_skips[op] {
            if x <= s.sk_from[k] { continue; }
            if x < s.sk_to[k] { return s.sk_at[k]; }
            f -= s.sk_len[k];
        }
        f
    }
    fn playhead(&self, op: usize, frame: i32) -> i32 {
        let s = &self.s;
        frame - s.ac_frame[op] + (op * 4..op * 4 + s.ac_skips[op]).filter(|&k| s.sk_at[k] <= frame).map(|k| s.sk_len[k]).sum::<i32>()
    }
    fn end_current(&mut self, op: usize, frame: i32) {
        let cast = if self.s.ac_skill[op] != -1 { self.s.ac_cast[op] } else { self.s.last_cast[op] };
        if cast < 0 { return; }
        self.mark_buffs(|c, x| c.s.b_with[x] == cast && c.m.bfOwner[c.s.b_def[x] as usize] == op as i32 && c.s.b_end[x] > frame);
        if self.marked > 0 {
            self.end_marked(0, frame);
            self.drop_marked();
        }
        self.cancel_cast(cast, frame);
    }
    fn cast_skill(&mut self, skill: i32, frame: i32, teammate: bool) {
        let sk = skill as usize;
        let op = self.m.skOp[sk];
        let o = op as usize;
        let kind = self.m.skKind[sk];
        let beside = self.m.skBeside[sk] == 1;
        let sp_now = self.sp_at(frame);
        if !beside { self.end_current(o, frame); }
        self.hit_regs(frame, 1, 0);
        let mut path = 0;
        let jumps = self.m.skJumps0[sk] as usize..self.m.skJumps1[sk] as usize;
        for (k, j) in jumps.clone().enumerate() { if self.m.jmIf[j] < 0 || self.cond(self.m.jmIf[j]) { path |= 1 << k; } }
        let window = self.m.skWindow[sk];
        let opened = window >= 0 && self.s.w_until[window as usize] != -1;
        let count = if opened { self.s.w_count[window as usize] } else { 1 };
        let cast = self.s.casts as i32;
        self.s.casts += 1;
        self.cast_skill[cast as usize] = skill;
        self.s.last_cast[o] = cast;
        self.s.cast_hits[(cast & 255) as usize] = 0;
        let cost = self.m.skSp[sk];
        let natural = (cost - self.s.sp_returned).max(0.0);
        self.s.sp_returned = (self.s.sp_returned - cost).max(0.0);
        let clock = 2 + op;
        if natural > 0.0 {
            let per = self.m.spEnergy[0];
            if self.m.skEnergy1[sk] == -1 { for b in 0..self.n_ops { self.gain_energy(b, natural * per, false); } } else {
                for e in self.m.skEnergy0[sk] as usize..self.m.skEnergy1[sk] as usize {
                    for b in 0..self.n_ops as i32 { self.push(Q_ENERGY, frame + self.m.teFrame[e], clock, b, cast, 0, 0, if self.m.teDetached[e] != 0 { QF_DETACHED } else { 0 }, -1, natural * per * self.m.teRatio[e]); }
                }
            }
        }
        if self.m.skEnergy[sk] > 0.0 { self.s.energy[o] = (self.s.energy[o] - self.m.skEnergy[sk]).max(0.0); }
        if opened {
            self.s.w_count[window as usize] = 1;
            self.s.w_pressed[window as usize] = 1;
        }
        let mut first: Option<usize> = None;
        for h in self.m.skHits0[sk] as usize..self.m.skHits1[sk] as usize {
            let f = self.m.hitFlags[h];
            for k in self.m.hitFrames0[h] as usize..self.m.hitFrames1[h] as usize {
                let launch = if self.m.hitLaunch[h] >= 0 { frame + self.m.hitLaunch[h] } else { -1 };
                let i = self.push(Q_HIT, frame + self.m.frames[k], if f & H_WORLD != 0 { 0 } else { clock }, op, cast, h as i32, count, if f & H_DETACHED != 0 { QF_DETACHED } else { 0 }, launch, 0.0);
                if first.is_none_or(|x| self.s.q_f[i] < self.s.q_f[x]) { first = Some(i); }
            }
        }
        if let Some(i) = first { if self.m.skGain[sk] > 0.0 { self.s.q_flag[i] |= QF_SP; } }
        if !beside {
            for (k, j) in jumps.enumerate() { if path & (1 << k) != 0 { self.push(Q_JUMP, frame + self.m.jmAt[j], clock, op, cast, self.m.jmAt[j], self.m.jmTo[j], 0, -1, 0.0); } }
            for e in self.m.skEnds0[sk] as usize..self.m.skEnds1[sk] as usize { self.push(Q_JUMP, frame + self.m.ends[e], clock, op, cast, self.m.ends[e], self.m.ends[e], QF_END, -1, 0.0); }
        }
        self.emit(self.lb[E_CAST as usize] + skill, E_CAST, op, count, cast, skill, 0, 0.0);
        self.use_up(op, kind, cast, frame);
        if kind == K_BATTLE || kind == K_ULTIMATE { self.use_links(op, kind, cast, frame); }
        self.s.sp = sp_now - cost;
        self.s.sp_frame = self.s.sp_frame.max(frame);
        if cost > 0.0 { self.s.sp_paused = self.s.sp_paused.max(frame + self.m.spPause[0]); }
        if !beside {
            self.s.ac_skill[o] = skill;
            self.s.ac_frame[o] = frame;
            self.s.ac_cast[o] = cast;
            self.s.ac_auto[o] = teammate as i32;
            self.s.ac_skips[o] = 0;
            self.chain_after(sk, o, frame);
        }
        if self.m.skCooldown[sk] > 0 { self.s.ready[sk] = frame + self.m.skCdStart[sk] + self.m.skCooldown[sk]; }
        self.settle(frame);
        let p = self.m.skPaths[sk] as usize + path;
        let (from, to) = (self.m.pathSlow0[p] as usize, self.m.pathSlow1[p] as usize);
        if from < to { self.slow_down(op, from, to, frame, if self.m.skSpec[sk] == 5 { 1 } else if kind == K_COMBO { 2 } else { 0 }); } else if self.s.sn > 0 { self.slow_down(op, 0, 0, frame, 0); }
    }
    fn use_links(&mut self, op: i32, kind: i32, cast: i32, frame: i32) {
        self.mark_buffs(|c, x| { let d = c.s.b_def[x] as usize; c.m.bfLink[d] == 1 && c.s.b_cast[x] == -1 && c.m.bfReach[d] & (1 << op) != 0 && c.s.b_end[x] > frame });
        if self.marked == 0 { return; }
        let n = self.marked.min(4);
        self.end_marked(1, frame);
        self.drop_marked();
        let x = self.put_buff((self.link_def + op) as usize, frame, INF, cast);
        self.s.b_val[x] = if kind == K_BATTLE { self.m.linkBattle[n] } else { self.m.linkUltimate[n] };
    }
    fn use_up(&mut self, op: i32, kind: i32, cast: i32, frame: i32) {
        self.mark_buffs(|c, x| { let d = c.s.b_def[x] as usize; c.s.b_cast[x] == -1 && c.m.bfConsumed[d] & (1 << kind) != 0 && c.m.bfReach[d] & (1 << op) != 0 && c.s.b_end[x] > frame });
        if self.marked == 0 { return; }
        self.end_marked(1, frame);
        for i in 0..self.marked {
            let x = self.marks[i] as usize;
            let d = self.s.b_def[x] as usize;
            self.s.df_count[d] -= 1;
            self.s.b_cast[x] = cast;
            self.s.b_app[x] = frame;
            self.s.b_end[x] = INF;
            self.s.unsettled += 1;
            self.touch(d);
        }
        self.s.due_known = false;
    }
    fn chain_after(&mut self, sk: usize, op: usize, frame: i32) {
        let o = op * 2;
        if self.m.skKind[sk] == K_BASIC && self.m.skSpec[sk] == 1 {
            let from = self.m.skChain0[sk] as usize;
            let n = self.m.skChain1[sk] as usize - from;
            self.s.cn_n[op] = n;
            for i in 0..n {
                self.s.cn_skill[o + i] = self.m.chSkill[from + i];
                self.s.cn_a[o + i] = frame + self.m.chFrom[from + i];
                self.s.cn_b[o + i] = frame + self.m.chUntil[from + i];
                self.s.cn_e[o + i] = frame + self.m.chEnd[from + i];
            }
            return;
        }
        if self.m.skKeepsChain[sk] == 1 && self.s.cn_n[op] > 0 && self.s.cn_b[o] >= frame {
            self.s.cn_n[op] = 1;
            self.s.cn_a[o] = frame;
            self.s.cn_b[o] = frame + self.m.skExclusive[sk] + 30;
            self.s.cn_e[o] = self.s.cn_b[o];
            return;
        }
        self.s.cn_n[op] = 0;
    }
    fn take_jump(&mut self, op: usize, cast: i32, from: i32, to: i32, frame: i32) {
        let length = to - from;
        self.mark_buffs(|c, x| c.s.b_with[x] == cast && c.m.bfOwner[c.s.b_def[x] as usize] == op as i32 && c.s.b_end[x] > frame && c.s.b_end[x] < frame + length);
        if self.marked > 0 {
            self.end_marked(0, frame);
            self.drop_marked();
        }
        for p in 0..self.s.bn {
            let x = self.s.bo[p] as usize;
            let d = self.s.b_def[x] as usize;
            if self.s.b_with[x] != cast || self.m.bfOwner[d] != op as i32 || self.s.b_end[x] < frame + length { continue; }
            if self.s.b_end[x] != INF { self.s.b_end[x] -= length; }
            self.s.b_skip[x] += length;
            self.s.due_known = false;
            self.touch(d);
        }
        self.jump_items(cast, frame, length);
        let k = op * 4 + self.s.ac_skips[op];
        self.s.ac_skips[op] += 1;
        self.s.sk_from[k] = from;
        self.s.sk_to[k] = to;
        self.s.sk_at[k] = frame;
        self.s.sk_len[k] = length;
    }

    // teammates and the enemy
    fn own_hits_landed(&self, op: usize) -> i32 {
        let s = &self.s;
        if s.ac_skill[op] != -1 && s.ac_auto[op] == 1 { return 0; }
        let cast = if s.ac_skill[op] != -1 { s.ac_cast[op] } else { s.last_cast[op] };
        if cast < 0 { return 0; }
        let (mut next, mut ending) = (INF, false);
        for i in 0..s.qn {
            if s.q_kind[i] == Q_JUMP && s.q_cast[i] == cast && s.q_f[i] < next {
                next = s.q_f[i];
                ending = s.q_flag[i] & QF_END != 0;
            }
        }
        let until = if ending { next } else { INF };
        let mut last = 0;
        for i in 0..s.qn {
            if s.q_cast[i] != cast { continue; }
            let f = if s.q_kind[i] == Q_HIT { self.bound(i) } else if (s.q_kind[i] == Q_ACTION || s.q_kind[i] == Q_AFTER) && (s.q_flag[i] & QF_AWAITED != 0 || s.q_launch[i] >= 0) { if s.q_launch[i] >= 0 { s.q_launch[i] } else { s.q_f[i] } } else { -INF };
            if f <= last || f > until { continue; }
            let skipped = (0..s.qn).any(|j| s.q_kind[j] == Q_JUMP && s.q_cast[j] == cast && s.q_flag[j] & QF_END == 0 && f > s.q_f[j] && f < s.q_f[j] + s.q_b[j] - s.q_a[j]);
            if !skipped { last = f; }
        }
        last
    }
    fn exclusive_frame(&self, op: usize) -> i32 {
        let s = self.s.ac_skill[op] as usize;
        let mut x = self.m.skExclusive[s];
        let mark = self.m.skMark[s];
        if mark >= 0 && mark < x && !(op * 4..op * 4 + self.s.ac_skips[op]).any(|k| mark > self.s.sk_from[k] && mark < self.s.sk_to[k]) { x = mark; }
        self.action_frame(op, self.m.skDuration[s]).min(self.action_frame(op, x))
    }
    fn teammate_attack(&mut self, op: i32, step: i32, frame: i32) {
        // steps: 0 start, 1 opening, 2 again, 3 next
        if op == self.s.controlled { return; }
        let o = op as usize;
        let clock = 2 + op;
        let delay = self.m.opTeamStart[o];
        let acts = self.s.ac_skill[o] != -1;
        let end = if acts && self.s.ac_auto[o] == 0 { self.s.ac_frame[o].max(self.exclusive_frame(o)).max(self.own_hits_landed(o)) } else { -INF };
        let fresh = if step == 0 { frame + delay } else if step == 1 { frame + self.m.opTeamOpening[o] } else { -INF };
        let go = (end + delay).max(fresh);
        if go > frame {
            self.push(Q_AUTO, go, clock, op, -1, if delay > 0 { 2 } else { 0 }, 0, 0, -1, 0.0);
            return;
        }
        let chained = acts && self.s.ac_auto[o] == 1 && step == 3 && self.s.cn_n[o] > 0 && self.s.cn_b[o * 2] >= frame;
        if chained && self.s.cn_a[o * 2] > frame {
            self.push(Q_AUTO, self.s.cn_a[o * 2], clock, op, -1, step, 0, 0, -1, 0.0);
            return;
        }
        let skill = if chained { self.s.cn_skill[o * 2] } else { self.m.opChainHead[o] };
        if skill < 0 { return; }
        let b = self.ev.len();
        self.cast_skill(skill, frame, true);
        if self.s.cn_n[o] > 0 { self.push(Q_AUTO, (frame + 1).max(self.s.cn_a[o * 2]), clock, op, -1, 3, 0, 0, -1, 0.0); } else { self.push(Q_AUTO, frame + self.m.teamPause[0], clock, op, -1, 2, 0, 0, -1, 0.0); }
        self.run(b, self.ev.len() - b, W_ALL, F_ALL, op, self.m.skKind[skill as usize], frame, true);
        self.ev.truncate(b);
    }
    fn enemy_act(&mut self, kind: i32, seq: i32, frame: i32) {
        let at = seq as usize * 4;
        let list = if kind == 0 { &self.m.attacks } else { &self.m.charges };
        let element = list[at + 1];
        if at + 4 < list.len() {
            let gap = list[at + 4] - list[at];
            self.push(Q_ENEMY, frame + gap, 1, 0, -1, kind, seq + 1, 0, -1, 0.0);
        }
        let b = self.ev.len();
        if kind == 0 { for op in 0..self.n_ops as i32 { self.tell(self.lb[E_ATTACKED as usize] + element * self.n_ops as i32 + op, E_ATTACKED, op, 1, 0, 0, 0.0); } } else { self.tell(self.lb[E_CHARGE as usize] + self.s.controlled, E_CHARGE, self.s.controlled, 1, 0, 0, 0.0); }
        if self.ev.len() > b { self.run(b, self.ev.len() - b, W_ALL, F_ALL, NO_ONE, K_NONE, frame, true); }
        self.ev.truncate(b);
    }

    // the loop
    pub fn advance(&mut self, to: i32) {
        loop {
            let item = self.next_item();
            let (mut frame, mut rank) = item.map_or((INF, 99), |i| (self.s.q_f[i], self.s.q_kind[i]));
            let tick = if self.s.rs_level[0] > 0 && self.s.rs_tick[0] <= self.s.rs_end[0] { self.s.rs_tick[0] } else { INF };
            if (tick, R_STATUS_TICK) < (frame, rank) { (frame, rank) = (tick, R_STATUS_TICK); }
            if !self.s.due_known { self.due_scan(); }
            if (self.s.next_expiry, R_EXPIRY) < (frame, rank) { (frame, rank) = (self.s.next_expiry, R_EXPIRY); }
            if (self.s.next_tick, R_BUFF_TICK) < (frame, rank) { (frame, rank) = (self.s.next_tick, R_BUFF_TICK); }
            if frame > to { break; }
            match rank {
                R_STATUS_TICK => self.tick_combustion(frame),
                R_EXPIRY => self.expire_buffs(frame),
                R_BUFF_TICK => self.tick_buff(frame),
                _ => {
                    if let Some(i) = item { self.run_item(i, frame); }
                    self.settle(frame);
                }
            }
        }
        self.settle(to);
        self.s.sp = self.sp_at(to);
        self.s.sp_frame = to;
        self.s.frame = to;
        self.expire_enemy(to);
    }
    fn expire_buffs(&mut self, frame: i32) {
        let b = self.ev.len();
        let n = self.s.bn;
        for p in 0..n {
            let x = self.s.bo[p] as usize;
            if self.s.b_end[x] != frame || self.s.b_cast[x] != -1 || self.tick_due(x) { continue; }
            let def = self.s.b_def[x];
            if self.m.bfInstances[def as usize] >= 0 {
                let last = !(0..n).any(|q| {
                    let y = self.s.bo[q] as usize;
                    y != x && self.s.b_def[y] == def && self.s.b_cast[y] == -1 && (self.s.b_end[y] > frame || (self.s.b_end[y] == frame && (self.tick_due(y) || q < p)))
                });
                if !last { continue; }
            }
            self.ended_left = 0;
            self.ended_record = 0.0;
            self.note_end(x, frame);
            self.emit_ended(def, 0);
        }
        for p in (0..self.s.bn).rev() {
            let x = self.s.bo[p] as usize;
            if self.s.b_end[x] == frame && !self.tick_due(x) { self.remove_buff(p, false); }
        }
        if self.ev.len() > b { self.run(b, self.ev.len() - b, W_ALL, F_ALL, NO_ONE, K_NONE, frame, true); }
        self.ev.truncate(b);
    }
    fn tick_buff(&mut self, frame: i32) {
        let x = (0..self.s.bn).map(|p| self.s.bo[p] as usize).find(|&x| self.s.b_tick[x] == frame && self.tick_due(x)).expect("a buff's tick is due");
        let def = self.s.b_def[x];
        let applied = self.s.b_app[x];
        self.s.b_tick[x] += self.m.bfEvery[def as usize];
        self.s.due_known = false;
        let b = self.ev.len();
        self.emit(self.lb[E_BUFF_TICK as usize] + def, E_BUFF_TICK, self.m.bfOwner[def as usize], 1, -1, def, (applied == frame) as i32, self.s.b_snap[x]);
        self.run(b, 1, W_ALL, F_ALL, NO_ONE, K_NONE, frame, true);
        self.ev.truncate(b);
        let c = self.m.bfSnapshot[def as usize];
        if c < 0 { return; }
        for p in 0..self.s.bn {
            let y = self.s.bo[p] as usize;
            if self.s.b_def[y] == def && self.s.b_app[y] == applied {
                self.sums(c as usize, frame);
                self.s.b_snap[y] = self.cc[c as usize * NZ + Z_ATK];
            }
        }
    }
    fn run_item(&mut self, i: usize, frame: i32) {
        let s = &self.s;
        let (kind, op, cast, a, b, c, d, flag, v) = (s.q_kind[i], s.q_op[i], s.q_cast[i], s.q_a[i], s.q_b[i], s.q_c[i], s.q_d[i], s.q_flag[i], s.q_v[i]);
        self.drop_item(i);
        match kind {
            Q_HIT => self.land_hit(a as usize, op, cast, frame, b, flag, v, c, d),
            Q_BURST => self.land_burst(op, a, b, frame),
            Q_ACTION | Q_AFTER => {
                let base = self.ev.len();
                self.emit(0, E_CAST, c, b, cast, 0, 0, 0.0);
                let origin = (v as i32).div_euclid(8);
                let origin_kind = (v as i32).rem_euclid(8);
                self.act(a as usize, base, origin, origin_kind, frame);
                self.chain(base + 1, origin, origin_kind, frame);
                self.ev.truncate(base);
            }
            Q_ENERGY => self.gain_energy(op as usize, v, false),
            Q_ENEMY => self.enemy_act(a, b, frame),
            Q_AUTO => self.teammate_attack(op, a, frame),
            _ => {
                let o = op as usize;
                if self.s.ac_skill[o] == -1 || self.s.ac_cast[o] != cast { return; }
                let base = self.ev.len();
                if flag & QF_END != 0 {
                    self.end_current(o, frame);
                    self.s.ac_skill[o] = -1;
                } else { self.take_jump(o, cast, a, b, frame); }
                if self.ev.len() > base { self.run(base, self.ev.len() - base, W_ALL, F_ALL, NO_ONE, K_NONE, frame, true); }
                self.ev.truncate(base);
            }
        }
    }

    pub fn reset(&mut self, seed: u32) {
        // SAFETY: as in `new`.
        self.s = unsafe { std::mem::zeroed() };
        let s = &mut self.s;
        s.stagger_until = -1;
        s.in_element = -1;
        s.in_end = -1;
        s.vu_end = -1;
        s.next_expiry = INF;
        s.next_tick = INF;
        s.due_known = true;
        s.controlled = self.m.controlled[0];
        let mut h: u32 = 0x811c9dc5;
        for c in "crit".bytes() { h = (h ^ c as u32).wrapping_mul(0x01000193); }
        s.rng = seed ^ h;
        s.sp = self.m.spStart[0];
        s.poise = self.m.maxPoise[0];
        for i in 0..B_CAP { s.bo[i] = i as i32; }
        for op in 0..self.n_ops {
            s.energy[op] = self.m.opStartEnergy[op];
            s.ac_skill[op] = -1;
            s.last_cast[op] = -1;
        }
        s.w_until = [-1; 32];
        s.rs_tick = [INF; 4];
        s.ph_end = [-1; 4];
        self.ev.clear();
        self.invalidate();
        if !self.m.attacks.is_empty() { self.push(Q_ENEMY, self.m.attacks[0], 1, 0, -1, 0, 0, 0, -1, 0.0); }
        if !self.m.charges.is_empty() { self.push(Q_ENEMY, self.m.charges[0], 1, 0, -1, 1, 0, 0, -1, 0.0); }
        if self.m.teammates[0] == 1 { for op in 0..self.n_ops as i32 { if op != self.s.controlled { self.push(Q_AUTO, 0, 2 + op, op, -1, 1, 0, 0, -1, 0.0); } } }
    }
    pub fn invalidate(&mut self) {
        for op in 0..self.n_ops { self.version[op] += 1; }
    }
    pub fn restore(&mut self, from: &State) {
        self.s = *from;
        self.invalidate();
    }
    pub fn cast(&mut self, skill: i32) {
        let b = self.ev.len();
        let frame = self.s.frame;
        self.cast_skill(skill, frame, false);
        let sk = skill as usize;
        self.run(b, self.ev.len() - b, W_ALL, F_ALL, self.m.skOp[sk], self.m.skKind[sk], frame, true);
        self.ev.truncate(b);
    }
}
