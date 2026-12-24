//! What a fight comes to. The rules tell it what happened; no rule reads it, so a fight is the same whatever is counted
//! here.

use crate::events::Event;
use crate::ids::{BuffId, CastId, ClassId, HitId, OperatorId, SpSourceId, TriggerId};
use crate::model::Model;
use crate::time::Frame;
use crate::zones::Raise;
use serde::Serialize;

/// A hit that landed, or a status's damage.
#[derive(Clone, Serialize)]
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
    /// What raised it, where the caller asked for that.
    pub raises: Vec<Raise>,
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

/// SP the team got.
#[derive(Clone, Copy, Serialize)]
pub struct GivenSp {
    pub source: SpSourceId,
    pub amount: f64,
    /// What of it the full bar didn't take.
    pub lost: f64,
}

/// Ultimate energy an operator got.
#[derive(Clone, Copy, Serialize)]
pub struct GivenEnergy {
    pub to: OperatorId,
    pub from: EnergyFrom,
    pub amount: f64,
    /// What of it the full gauge didn't take.
    pub lost: f64,
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum EnergyFrom {
    SpentSp,
    Hit,
    Trigger { id: TriggerId, raised: bool },
}

/// What happened to the enemy besides damage.
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Suffered {
    /// An event of a status.
    Status(Event),
    /// What a hit took off the Stagger bar.
    Stagger { by: OperatorId, taken: f64, broke: bool },
}

/// Everything that landed or was given.
#[derive(Clone, Default, Serialize)]
pub struct Record {
    landings: Vec<Landing>,
    /// Each with the number of landings before it.
    suffered: Vec<(usize, Suffered)>,
    sp: Vec<GivenSp>,
    /// By all casts.
    sp_spent: f64,
    energy: Vec<GivenEnergy>,
    /// Each Link that was taken, with the cast that took it.
    links: Vec<(CastId, BuffId)>,
    #[serde(skip)]
    with_raises: bool,
    /// What raised each ATK that was taken for later.
    #[serde(skip)]
    atks: Vec<Vec<Raise>>,
}

impl Record {
    pub fn new(with_raises: bool) -> Record {
        Record { with_raises, ..Record::default() }
    }
}

#[derive(Clone, Default, Serialize)]
pub struct Statistics {
    /// By hit.
    hits: Vec<Tally>,
    /// By damage class, the damage of statuses alone.
    statuses: Vec<Tally>,
    damage: f64,
    /// Where the caller asked for it.
    record: Option<Record>,
}

impl Statistics {
    pub fn new(model: &Model, record: Option<Record>) -> Statistics {
        Statistics {
            hits: vec![Tally::default(); model.hits.len()],
            statuses: vec![Tally::default(); model.classes.len()],
            damage: 0.0,
            record,
        }
    }

    /// Whether a landing is to say what raised it.
    pub fn wants_raises(&self) -> bool {
        self.record.as_ref().is_some_and(|record| record.with_raises)
    }

    pub fn damage(&self) -> f64 {
        self.damage
    }

    /// Notes what raised an ATK that later damage takes; where.
    pub fn gave_atk(&mut self, raises: Vec<Raise>) -> usize {
        let Some(record) = self.record.as_mut().filter(|record| record.with_raises) else { return 0 };
        record.atks.push(raises);
        record.atks.len() - 1
    }

    pub fn raises_of_atk(&self, noted: usize) -> &[Raise] {
        self.record.as_ref().and_then(|record| record.atks.get(noted)).map_or(&[], Vec::as_slice)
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
        if let Some(record) = &mut self.record {
            record.landings.push(landing);
        }
    }

    pub fn noted_statuses(&mut self, events: &[Event]) {
        if let Some(record) = &mut self.record {
            let landings = record.landings.len();
            record.suffered.extend(events.iter().map(|&event| (landings, Suffered::Status(event))));
        }
    }

    pub fn noted_stagger(&mut self, by: OperatorId, taken: f64, broke: bool) {
        if let Some(record) = &mut self.record {
            record.suffered.push((record.landings.len(), Suffered::Stagger { by, taken, broke }));
        }
    }

    pub fn noted_links(&mut self, cast: CastId, taken: impl Iterator<Item = BuffId>) {
        if let Some(record) = &mut self.record {
            record.links.extend(taken.map(|link| (cast, link)));
        }
    }

    pub fn noted_spent_sp(&mut self, amount: f64) {
        if let Some(record) = &mut self.record {
            record.sp_spent += amount;
        }
    }

    pub fn gave_sp(&mut self, given: GivenSp) {
        if let Some(record) = &mut self.record {
            record.sp.push(given);
        }
    }

    pub fn gave_energy(&mut self, given: GivenEnergy) {
        if let Some(record) = &mut self.record {
            record.energy.push(given);
        }
    }
}
