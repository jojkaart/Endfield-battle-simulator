//! Frames, and clocks that stand still.

/// A frame of the fight, or a number of frames: 30 a second.
pub type Frame = i32;

/// Later than any frame a fight reaches, with room to add to it.
pub const NEVER: Frame = i32::MAX / 2;

/// The nearest whole number of frames, half a frame upwards.
pub fn rounded(frames: f64) -> Frame {
    (frames + 0.5).floor() as Frame
}

/// A clock stands still for so many frames from `start` on.
#[derive(Clone, Copy)]
pub struct Hold {
    pub start: Frame,
    pub frames: Frame,
}

impl Hold {
    /// A timer on that clock comes to its end so much later, unless it was over by then.
    pub fn delays(&self, timer: &mut Frame) {
        if *timer > self.start && *timer != NEVER {
            *timer += self.frames;
        }
    }
}
