// The file run.ts `export` writes: the model's tables, then per seed its press schedule, the enemy's attacks and the
// TypeScript core's landings (frame hit op cast crit exact); playing the schedules and comparing bit for bit.
use crate::core::{Core, Model};

pub struct Fight {
    pub seed: u32,
    attacks: Vec<i32>,
    charges: Vec<i32>,
    presses: Vec<(i32, i32)>,
    landings: Vec<f64>,
}

pub fn read(text: &str) -> (Core, Vec<Fight>) {
    let (tables, rest) = text.split_once("fights\n").expect("a fights section");
    let mut fights: Vec<Fight> = Vec::new();
    for line in rest.lines() {
        let (kind, words) = line.split_once(' ').unwrap_or((line, ""));
        let ints = || words.split(' ').filter(|x| !x.is_empty()).map(|x| x.parse().unwrap()).collect::<Vec<i32>>();
        if kind == "seed" {
            fights.push(Fight { seed: words.parse().unwrap(), attacks: vec![], charges: vec![], presses: vec![], landings: vec![] });
            continue;
        }
        let f = fights.last_mut().expect("a seed first");
        match kind {
            "attacks" => f.attacks = ints(),
            "charges" => f.charges = ints(),
            "presses" => f.presses = ints().chunks(2).map(|c| (c[0], c[1])).collect(),
            "landings" => f.landings = words.split(' ').map(|x| x.parse().unwrap()).collect(),
            x => panic!("line {x}"),
        }
    }
    (Core::new(Model::read(tables)), fights)
}

pub fn play(core: &mut Core, f: &Fight) {
    core.m.attacks.clone_from(&f.attacks);
    core.m.charges.clone_from(&f.charges);
    core.reset(f.seed);
    for &(frame, skill) in &f.presses {
        core.advance(frame);
        core.cast(skill);
    }
    core.advance(core.m.duration[0]);
}

/// Every landing against the TypeScript core's, to the bit; how many there are.
pub fn check(core: &mut Core, fights: &[Fight]) -> usize {
    let mut landings = 0;
    for f in fights {
        play(core, f);
        assert_eq!(core.s.hits * 6, f.landings.len(), "seed {}: landings", f.seed);
        for (i, x) in f.landings.chunks(6).enumerate() {
            let l = core.log[i];
            let same = [l.frame as f64, l.hit as f64, l.op as f64, l.cast as f64, l.crit as i32 as f64] == x[..5] && l.exact.to_bits() == x[5].to_bits();
            assert!(same, "seed {} landing {i}: {:?} there, {} {} {} {} {} {} here", f.seed, x, l.frame, l.hit, l.op, l.cast, l.crit, l.exact);
        }
        landings += core.s.hits;
    }
    landings
}
