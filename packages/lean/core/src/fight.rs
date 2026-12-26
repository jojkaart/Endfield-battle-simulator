//! A fight's state: each subsystem's own, which only its file changes. A copy of it is a branch of the fight.

use crate::acting::{Acting, Acts};
use crate::attacks::EnemyAttacks;
use crate::buffs::Buffs;
use crate::events::Events;
use crate::ids::TriggerId;
use crate::limits::Limits;
use crate::model::Model;
use crate::random::{CHANCES, CRITS, Random};
use crate::resources::{Cooldowns, Energy, Sp, Stacks};
use crate::schedule::Schedule;
use crate::stagger::Stagger;
use crate::statistics::Statistics;
use crate::statuses::Statuses;
use crate::stops::Stops;
use crate::time::{Frame, NEVER, rounded};
use crate::windows::Windows;
use serde::Serialize;

#[derive(Clone, Serialize)]
pub struct Fight {
    /// The frame that plays.
    pub now: Frame,
    /// Casts so far.
    pub casts: usize,
    pub schedule: Schedule,
    pub acts: Acts,
    pub buffs: Buffs,
    pub statuses: Statuses,
    pub stagger: Stagger,
    pub sp: Sp,
    pub energy: Energy,
    pub stacks: Stacks,
    pub cooldowns: Cooldowns,
    pub windows: Windows,
    pub stops: Stops,
    pub enemy_attacks: EnemyAttacks,
    pub limits: Limits,
    pub crits: Random,
    /// For what a kit's trigger leaves to chance: the crits stay the same whatever a kit draws.
    pub chances: Random,
    /// What was seen instead: the options some triggers take next, one after the other.
    pub choices: Vec<(TriggerId, usize)>,
    /// Of the enemy's whole: only a watched fight says when it is less.
    pub enemy_hp: f64,
    #[serde(skip)]
    pub events: Events,
    /// What happened so far; no rule reads it.
    #[serde(skip)]
    pub statistics: Statistics,
}

impl Fight {
    /// `energy`: what the operators start with.
    pub fn new(model: &Model, seed: u32, energy: &[f64], statistics: Statistics) -> Fight {
        Fight {
            now: 0,
            casts: 0,
            schedule: Schedule::new(),
            acts: Acts::new(model),
            buffs: Buffs::new(),
            statuses: Statuses::default(),
            stagger: Stagger::new(&model.enemy),
            sp: Sp::new(&model.sp),
            energy: Energy::new(model, energy),
            stacks: Stacks::new(model),
            cooldowns: Cooldowns::new(model),
            windows: Windows::new(model),
            stops: Stops::new(),
            enemy_attacks: EnemyAttacks::new(model, seed),
            limits: Limits::new(),
            crits: Random::new(seed, CRITS),
            chances: Random::new(seed, CHANCES),
            choices: Vec::new(),
            enemy_hp: 1.0,
            events: Events::default(),
            statistics,
        }
    }

    /// The option a trigger takes, where it was seen.
    pub fn choice_seen(&mut self, trigger: TriggerId) -> Option<usize> {
        let next = self.choices.iter().position(|&(of, _)| of == trigger)?;
        Some(self.choices.remove(next).1)
    }

    /// The frame of its skill a running one is on. A stop moves its start and the jumps it took by all it takes at once:
    /// where it really is, it shows on the frame that adds what is still to take.
    pub fn skill_frame(&self, model: &Model, acting: &Acting) -> Frame {
        let operator = model.skills[acting.skill.0].operator;
        let still = self.stops.still_to_take(model, Some(operator), Some(acting.cast), self.now);
        acting.skill_frame(self.now + rounded(still))
    }

    /// A buff a cast keeps goes the frame after the cast's last hit, one for the whole cast not before that is over.
    pub fn let_go_of_buffs(&mut self, model: &Model) {
        let Fight { now, schedule, acts, buffs, .. } = self;
        buffs.let_go(|buff, cast| {
            if schedule.has_hits_of(cast) {
                return NEVER;
            }
            let over = acts.end_of(model, cast).filter(|_| model.buffs[buff.0].while_casting);
            over.unwrap_or(0).max(*now + 1)
        });
    }
}
