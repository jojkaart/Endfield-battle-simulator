//! What a fight comes to, and the fights of a call together. The rules tell it what happened; no rule reads it, so a
//! fight is the same whatever is counted here.

use crate::ids::{CastId, ClassId, HitId, OperatorId, SpSourceId};
use crate::model::Model;
use crate::time::Frame;
use serde::Serialize;

/// A hit that landed, or a status's damage.
#[derive(Clone, Copy, Serialize)]
pub struct Landing {
    pub frame: Frame,
    pub source: Source,
    pub cast: Option<CastId>,
    pub damage: f64,
    /// Rolled, for a hit whose crit a trigger asks for.
    pub crit: bool,
    /// For any other the chance of a crit, which `damage` has the mean of, and the damage without one.
    pub crit_chance: f64,
    pub without_crit: f64,
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Source {
    Hit(HitId),
    /// Its damage class says whose and which status.
    Status(ClassId),
}

#[derive(Clone, Copy, Default, Serialize)]
struct Tally {
    landings: u32,
    crits: u32,
    damage: f64,
}

#[derive(Clone, Copy)]
pub enum EnergyFrom {
    SpentSp,
    AHit,
}

#[derive(Clone, Copy, Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct EnergyTally {
    from_spent_sp: f64,
    from_hits: f64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Statistics {
    /// By hit.
    hits: Vec<Tally>,
    /// By damage class, the damage of statuses alone.
    statuses: Vec<Tally>,
    /// By source.
    sp: Vec<f64>,
    /// By operator. What a full bar loses is counted too.
    energy: Vec<EnergyTally>,
    damage: f64,
    /// Every landing, where the caller asked for them.
    landings: Option<Vec<Landing>>,
}

impl Statistics {
    pub fn new(model: &Model, landings: bool) -> Statistics {
        Statistics {
            hits: vec![Tally::default(); model.hits.len()],
            statuses: vec![Tally::default(); model.classes.len()],
            sp: vec![0.0; model.listeners.sp.len()],
            energy: vec![EnergyTally::default(); model.operators.len()],
            damage: 0.0,
            landings: landings.then(Vec::new),
        }
    }

    /// Counts another fight's with these.
    pub fn add(&mut self, other: Statistics) {
        let tallies = self.hits.iter_mut().chain(&mut self.statuses);
        for (tally, other) in tallies.zip(other.hits.iter().chain(&other.statuses)) {
            tally.landings += other.landings;
            tally.crits += other.crits;
            tally.damage += other.damage;
        }
        self.sp.iter_mut().zip(&other.sp).for_each(|(sp, other)| *sp += other);
        for (energy, other) in self.energy.iter_mut().zip(&other.energy) {
            energy.from_spent_sp += other.from_spent_sp;
            energy.from_hits += other.from_hits;
        }
        self.damage += other.damage;
        if let (Some(landings), Some(others)) = (&mut self.landings, other.landings) {
            landings.extend(others);
        }
    }

    pub fn damage(&self) -> f64 {
        self.damage
    }

    pub fn landed(&mut self, landing: Landing) {
        let tally = match landing.source {
            Source::Hit(hit) => &mut self.hits[hit.0],
            Source::Status(class) => &mut self.statuses[class.0],
        };
        tally.landings += 1;
        tally.crits += u32::from(landing.crit);
        tally.damage += landing.damage;
        self.damage += landing.damage;
        if let Some(landings) = &mut self.landings {
            landings.push(landing);
        }
    }

    pub fn gave_sp(&mut self, source: SpSourceId, amount: f64) {
        self.sp[source.0] += amount;
    }

    pub fn gave_energy(&mut self, operator: OperatorId, amount: f64, from: EnergyFrom) {
        let tally = &mut self.energy[operator.0];
        match from {
            EnergyFrom::SpentSp => tally.from_spent_sp += amount,
            EnergyFrom::AHit => tally.from_hits += amount,
        }
    }
}
