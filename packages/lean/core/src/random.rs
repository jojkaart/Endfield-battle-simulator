//! The rolled crits: the same stream as the old engine's (landing.ts nextRandom), so both roll alike.

use serde::Serialize;

#[derive(Clone, Serialize)]
pub struct Random {
    state: u32,
}

/// The FNV hash of "crit", the stream's name.
const STREAM: u32 = 0x9654_058d;

impl Random {
    pub fn new(seed: u32) -> Random {
        Random { state: seed ^ STREAM }
    }

    /// A number from 0 up to 1.
    pub fn draw(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b_79f5);
        let mut mixed = (self.state ^ (self.state >> 15)).wrapping_mul(self.state | 1);
        mixed ^= mixed.wrapping_add((mixed ^ (mixed >> 7)).wrapping_mul(mixed | 61));
        f64::from(mixed ^ (mixed >> 14)) / 4_294_967_296.0
    }
}
