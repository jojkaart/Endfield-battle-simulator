//! When the enemy attacks and charges: one skill at random after the other, on its clock. All of it depends on the seed
//! alone, so whatever the team does meets the same attacks.

use crate::kinds::Attack;
use crate::model::{Gap, Model, Rhythm};
use crate::random::keyed_mixing;
use crate::schedule::Step;
use crate::time::{Frame, Hold, rounded};
use serde::Serialize;
use std::f64::consts::TAU;

/// The next blow of a rhythm.
#[derive(Clone, Copy, Serialize)]
struct Upcoming {
    frame: Frame,
    skill: usize,
    blow: usize,
    /// Random numbers drawn so far.
    draws: u32,
}

#[derive(Clone, Serialize)]
pub struct EnemyAttacks {
    #[serde(skip)]
    seed: u32,
    /// By the model's rhythms.
    next: Vec<Upcoming>,
}

impl EnemyAttacks {
    pub fn new(model: &Model, seed: u32) -> EnemyAttacks {
        let first = |rhythm: &Rhythm| next_skill(rhythm, seed, 0, 0, &rhythm.first);
        EnemyAttacks { seed, next: model.enemy.rhythms.iter().map(first).collect() }
    }

    pub fn next(&self) -> Option<(Frame, Step)> {
        self.next.iter().map(|x| (x.frame, Step::EnemyAttack)).min()
    }

    /// What comes now, with what follows it set.
    pub fn take(&mut self, model: &Model, now: Frame) -> Attack {
        let at = self.next.iter().position(|x| x.frame == now).expect("the enemy doesn't attack on this frame");
        let (rhythm, Upcoming { skill, blow, draws, .. }) = (&model.enemy.rhythms[at], self.next[at]);
        let blows = &rhythm.skills[skill];
        self.next[at] = match blows.get(blow + 1) {
            Some(next) => Upcoming { frame: now + next.at - blows[blow].at, skill, blow: blow + 1, draws },
            None => next_skill(rhythm, self.seed, draws, now, &rhythm.gap),
        };
        blows[blow].attack
    }

    /// The enemy's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.next.iter_mut().for_each(|x| hold.delays(&mut x.frame));
    }
}

/// The first blow of the skill that starts some time after a frame.
fn next_skill(rhythm: &Rhythm, seed: u32, mut draws: u32, after: Frame, gap: &Gap) -> Upcoming {
    let mut draw = || {
        draws += 1;
        keyed_mixing([seed, rhythm.stream, draws - 1])
    };
    let normal = (-2.0 * draw().max(1e-12).ln()).sqrt() * (TAU * draw()).cos();
    let start = after + rounded((gap.middle + gap.spread * normal).exp()).max(1);
    // Of one skill there is nothing to draw.
    let skill = if rhythm.skills.len() > 1 { (draw() * rhythm.skills.len() as f64) as usize } else { 0 };
    Upcoming { frame: start + rhythm.skills[skill][0].at, skill, blow: 0, draws }
}
