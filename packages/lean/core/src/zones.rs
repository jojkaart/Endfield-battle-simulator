//! What a hit's damage multiplies: each zone starts at what the panel gives and grows by the buffs.

use crate::ids::BuffId;
use serde::de::{IntoDeserializer, value};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Zone {
    /// ATK behind the enemy's defence, but for what the attributes multiply it by.
    Atk,
    AttributeBonus,
    DamageBonus,
    Amp,
    Susceptibility,
    DamageTaken,
    Resistance,
    CritRate,
    CritDamage,
    ArtsIntensity,
    /// Its effects multiply one another.
    Multiplicative,
}

const ZONES: usize = 11;

/// What something adds to a zone.
#[derive(Clone, Copy, Serialize)]
pub struct Raise {
    pub by: Raiser,
    pub zone: Zone,
    pub amount: f64,
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Raiser {
    Buff(BuffId),
    // What the enemy suffers from.
    Breach,
    Corrosion,
    Electrification,
    Stagger,
}

/// The ATK of one moment, for damage that comes later.
#[derive(Clone, Copy, Default, Serialize)]
pub struct AtkOfThen {
    pub amount: f64,
    /// Where the record has what raised it.
    pub noted: usize,
}

/// They cross the border by name, so that no order has to agree.
#[derive(Clone, Deserialize)]
#[serde(try_from = "BTreeMap<Zone, f64>")]
pub struct Zones {
    amounts: [f64; ZONES],
    /// What was added since the start, if it is to be kept for a report.
    pub raises: Vec<Raise>,
    pub keeps_raises: bool,
}

impl TryFrom<BTreeMap<Zone, f64>> for Zones {
    type Error = String;

    fn try_from(named: BTreeMap<Zone, f64>) -> Result<Zones, Self::Error> {
        let mut zones = Zones { amounts: [0.0; ZONES], raises: Vec::new(), keeps_raises: false };
        for place in 0..ZONES as u32 {
            // By its place in the enum, so that no second list of them has to be kept.
            let zone = Zone::deserialize(place.into_deserializer()).map_err(|error: value::Error| error.to_string())?;
            zones.set(zone, *named.get(&zone).ok_or_else(|| format!("the zone {zone:?} is missing"))?);
        }
        Ok(zones)
    }
}

impl Zones {
    pub fn of(&self, zone: Zone) -> f64 {
        self.amounts[zone as usize]
    }

    pub fn set(&mut self, zone: Zone, amount: f64) {
        self.amounts[zone as usize] = amount;
    }

    /// One zone as it is in others, with what raised it there.
    pub fn take(&mut self, zone: Zone, others: &Zones) {
        self.set(zone, others.of(zone));
        self.raises.retain(|x| x.zone != zone);
        self.raises.extend(others.raises.iter().filter(|x| x.zone == zone));
    }

    /// Apart from `add`, which every fight runs through.
    #[cold]
    fn keep(&mut self, by: Raiser, zone: Zone, amount: f64) {
        self.raises.push(Raise { by, zone, amount });
    }

    pub fn whole_atk(&self) -> f64 {
        self.of(Zone::Atk) * self.of(Zone::AttributeBonus)
    }

    /// Puts another ATK in, with what raised that.
    pub fn set_whole_atk(&mut self, atk: f64, raises: &[Raise]) {
        self.set(Zone::Atk, atk);
        self.set(Zone::AttributeBonus, 1.0);
        let is_of_atk = |x: &Raise| matches!(x.zone, Zone::Atk | Zone::AttributeBonus);
        self.raises.retain(|x| !is_of_atk(x));
        self.raises.extend(raises.iter().filter(|x| is_of_atk(x)));
    }

    /// What a hit's strength is multiplied by, its crit and Arts Intensity aside.
    pub fn factor(&self) -> f64 {
        let factors = [Zone::DamageBonus, Zone::Amp, Zone::Susceptibility, Zone::DamageTaken];
        let raised = factors.iter().map(|&zone| self.of(zone)).product::<f64>();
        self.whole_atk() * raised * self.of(Zone::Resistance) * self.of(Zone::Multiplicative)
    }

    pub fn add(&mut self, by: Raiser, zone: Zone, amount: f64) {
        if self.keeps_raises {
            self.keep(by, zone, amount);
        }
        let sum = &mut self.amounts[zone as usize];
        if zone == Zone::Multiplicative {
            *sum *= 1.0 + amount;
        } else {
            *sum += amount;
        }
    }

    /// Whether the raises kept say all that made these zones of others, and nothing more.
    pub fn came_from(&self, start: &Zones) -> bool {
        let mut again = start.clone();
        self.raises.iter().for_each(|x| again.add(x.by, x.zone, x.amount));
        let atk = (self.whole_atk(), again.whole_atk());
        let others = self.amounts.iter().zip(again.amounts).skip(Zone::DamageBonus as usize);
        let is_same = |(a, b): (f64, f64)| (a - b).abs() <= 1e-9 * a.abs().max(1.0);
        others.map(|(&a, b)| (a, b)).chain([atk]).all(is_same)
    }
}
