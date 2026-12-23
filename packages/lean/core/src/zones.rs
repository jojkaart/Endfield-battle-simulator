//! What a hit's damage multiplies: each zone starts at what the panel gives and grows by the buffs.

use serde::Deserialize;
use std::collections::BTreeMap;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Deserialize)]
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

/// They cross the border by name, so that no order has to agree.
#[derive(Clone, Copy, Deserialize)]
#[serde(try_from = "BTreeMap<Zone, f64>")]
pub struct Zones([f64; ZONES]);

impl TryFrom<BTreeMap<Zone, f64>> for Zones {
    type Error = &'static str;

    fn try_from(named: BTreeMap<Zone, f64>) -> Result<Zones, Self::Error> {
        let mut zones = Zones([0.0; ZONES]);
        named.iter().for_each(|(&zone, &amount)| zones.set(zone, amount));
        if named.len() == ZONES { Ok(zones) } else { Err("a zone is missing") }
    }
}

impl Zones {
    pub fn of(&self, zone: Zone) -> f64 {
        self.0[zone as usize]
    }

    pub fn set(&mut self, zone: Zone, amount: f64) {
        self.0[zone as usize] = amount;
    }

    pub fn raise(&mut self, zone: Zone, amount: f64) {
        self.0[zone as usize] += amount;
    }

    pub fn whole_atk(&self) -> f64 {
        self.of(Zone::Atk) * self.of(Zone::AttributeBonus)
    }

    pub fn set_whole_atk(&mut self, atk: f64) {
        self.set(Zone::Atk, atk);
        self.set(Zone::AttributeBonus, 1.0);
    }

    /// What a hit's strength is multiplied by, its crit and Arts Intensity aside.
    pub fn factor(&self) -> f64 {
        let factors = [Zone::DamageBonus, Zone::Amp, Zone::Susceptibility, Zone::DamageTaken];
        let raised = factors.iter().map(|&zone| self.of(zone)).product::<f64>();
        self.whole_atk() * raised * self.of(Zone::Resistance) * self.of(Zone::Multiplicative)
    }

    pub fn add(&mut self, zone: Zone, amount: f64) {
        let sum = &mut self.0[zone as usize];
        if zone == Zone::Multiplicative {
            *sum *= 1.0 + amount;
        } else {
            *sum += amount;
        }
    }
}
