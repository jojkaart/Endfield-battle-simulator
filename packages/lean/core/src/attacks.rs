//! When the enemy attacks and charges: one skill at random after the other, on its clock. All of it depends on the seed
//! alone, so it is drawn as the fight starts, and whatever the team does meets the same attacks.

use crate::kinds::Attack;
use crate::model::{Gap, Model, Rhythm};
use crate::random::keyed_mixing;
use crate::schedule::Step;
use crate::time::{Frame, Hold, rounded};
use serde::Serialize;
use std::f64::consts::TAU;

#[derive(Clone, Serialize)]
pub struct EnemyAttacks {
    /// The next one last.
    coming: Vec<(Frame, Attack)>,
}

impl EnemyAttacks {
    pub fn new(model: &Model, seed: u32) -> EnemyAttacks {
        let of = |rhythm: &Rhythm| blows(rhythm, seed, model.fight_frames);
        let mut coming: Vec<(Frame, Attack)> = model.enemy.rhythms.iter().flat_map(of).collect();
        coming.sort_by_key(|&(frame, _)| frame);
        coming.reverse();
        EnemyAttacks { coming }
    }

    pub fn next(&self) -> Option<(Frame, Step)> {
        self.coming.last().map(|&(frame, _)| (frame, Step::EnemyAttack))
    }

    pub fn take(&mut self) -> Attack {
        self.coming.pop().expect("an attack of the enemy").1
    }

    /// The enemy's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.coming.iter_mut().for_each(|(frame, _)| hold.delays(frame));
    }
}

/// The blows of a rhythm up to a frame, and those of the skill that passes it.
fn blows(rhythm: &Rhythm, seed: u32, until: Frame) -> Vec<(Frame, Attack)> {
    let mut draws = 0;
    let mut draw = || {
        draws += 1;
        keyed_mixing([seed, rhythm.stream, draws - 1])
    };
    let mut blows = Vec::new();
    let mut over = 0;
    let mut gap: &Gap = &rhythm.first;
    while over <= until {
        let normal = (-2.0 * draw().max(1e-12).ln()).sqrt() * (TAU * draw()).cos();
        let start = over + rounded((gap.middle + gap.spread * normal).exp()).max(1);
        // Of one skill there is nothing to draw.
        let skill = if rhythm.skills.len() > 1 { (draw() * rhythm.skills.len() as f64) as usize } else { 0 };
        blows.extend(rhythm.skills[skill].iter().map(|blow| (start + blow.at, blow.attack)));
        over = blows.last().map_or(start, |&(frame, _)| frame);
        gap = &rhythm.gap;
    }
    blows
}
