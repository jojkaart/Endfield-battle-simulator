//! What is left to chance: the rolled crits, the kits' chances and the player's delays, the same numbers as the old
//! engine's, so both can be compared.

use serde::Serialize;

#[derive(Clone, Serialize)]
pub struct Random {
    state: u32,
}

/// The streams: the FNV hashes of their names, "crit", "chance" and "called".
pub const CRITS: u32 = 0x9654_058d;
pub const CHANCES: u32 = 0x9292_a6c1;
pub const CALLS: u32 = 0x54f0_dbc0;

impl Random {
    pub fn new(seed: u32, stream: u32) -> Random {
        Random { state: seed ^ stream }
    }

    /// A number from 0 up to 1.
    pub fn draw(&mut self) -> f64 {
        self.state = self.state.wrapping_add(STEP);
        share(mixed(self.state))
    }
}

const STEP: u32 = 0x6d2b_79f5;

/// Mulberry32's scrambling of its state.
fn mixed(state: u32) -> u32 {
    let mut mixed = (state ^ (state >> 15)).wrapping_mul(state | 1);
    mixed ^= mixed.wrapping_add((mixed ^ (mixed >> 7)).wrapping_mul(mixed | 61));
    mixed ^ (mixed >> 14)
}

fn share(random: u32) -> f64 {
    f64::from(random) / 4_294_967_296.0
}

/// The same as `keyed` for the enemy's attacks, scrambled as the old engine does it there: the last steps of MurmurHash3.
pub fn keyed_mixing(parts: [u32; 3]) -> f64 {
    share(parts.iter().fold(0x2545_f491_u32, |hash, part| {
        let mut mixed = (hash ^ part).wrapping_mul(0x9e37_79b1);
        mixed = (mixed ^ (mixed >> 15)).wrapping_mul(0x85eb_ca77);
        mixed = (mixed ^ (mixed >> 13)).wrapping_mul(0xc2b2_ae3d);
        mixed ^ (mixed >> 16)
    }))
}

/// A number from 0 up to 1 that depends on these alone: the player's delays stay the same whatever else happens.
pub fn keyed(parts: [u32; 3]) -> f64 {
    let folded = parts.iter().fold(0x9e37_79b9_u32, |hash, part| {
        mixed((hash ^ part).wrapping_mul(0x85eb_ca6b).wrapping_add(0x27d4_eb2f).wrapping_add(STEP))
    });
    share(mixed(folded.wrapping_add(STEP)))
}
