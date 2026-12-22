//! What a hit's damage multiplies: each zone starts at what the panel gives and grows by the buffs.

use serde::Deserialize;

#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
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

/// The zones the attacker's side makes; the others are the enemy's.
pub const ATTACKERS_OWN: [Zone; 7] = [
    Zone::Atk,
    Zone::AttributeBonus,
    Zone::DamageBonus,
    Zone::Amp,
    Zone::CritRate,
    Zone::CritDamage,
    Zone::ArtsIntensity,
];

#[derive(Clone, Copy, Deserialize)]
#[serde(from = "Named")]
pub struct Zones([f64; ZONES]);

/// The zones as they cross the border: by name, so that no order has to agree.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct Named {
    atk: f64,
    attribute_bonus: f64,
    damage_bonus: f64,
    amp: f64,
    susceptibility: f64,
    damage_taken: f64,
    resistance: f64,
    crit_rate: f64,
    crit_damage: f64,
    arts_intensity: f64,
    multiplicative: f64,
}

impl From<Named> for Zones {
    fn from(named: Named) -> Zones {
        let mut zones = Zones([0.0; ZONES]);
        zones.set(Zone::Atk, named.atk);
        zones.set(Zone::AttributeBonus, named.attribute_bonus);
        zones.set(Zone::DamageBonus, named.damage_bonus);
        zones.set(Zone::Amp, named.amp);
        zones.set(Zone::Susceptibility, named.susceptibility);
        zones.set(Zone::DamageTaken, named.damage_taken);
        zones.set(Zone::Resistance, named.resistance);
        zones.set(Zone::CritRate, named.crit_rate);
        zones.set(Zone::CritDamage, named.crit_damage);
        zones.set(Zone::ArtsIntensity, named.arts_intensity);
        zones.set(Zone::Multiplicative, named.multiplicative);
        zones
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

    /// Takes some of the zones as they were at an earlier moment.
    pub fn take_from(&mut self, earlier: &Zones, zones: &[Zone]) {
        zones.iter().for_each(|&zone| self.set(zone, earlier.of(zone)));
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
