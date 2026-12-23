//! Frames, and clocks that stand still.

/// A frame of the fight, or a number of frames: 30 a second.
pub type Frame = i32;

pub const SECOND: Frame = 30;

/// Later than any frame a fight reaches, with room to add to it.
pub const NEVER: Frame = i32::MAX / 2;

/// The first of some moments still to come; NEVER if none is.
pub fn next_after(now: Frame, moments: impl IntoIterator<Item = Frame>) -> Frame {
    moments.into_iter().filter(|&moment| moment > now).min().unwrap_or(NEVER)
}

/// The nearest whole number of frames, half a frame upwards.
pub fn rounded(frames: f64) -> Frame {
    (frames + 0.5).floor() as Frame
}

/// A clock stands still for so many frames from `start` on; a negative number is what a clock held before gets back.
#[derive(Clone, Copy)]
pub struct Hold {
    pub start: Frame,
    pub frames: Frame,
}

impl Hold {
    /// When what was to come on that clock at a frame comes: so much later, unless it was over by then. What comes
    /// sooner doesn't come at once.
    pub fn later(&self, frame: Frame) -> Frame {
        if frame > self.start && frame != NEVER { (frame + self.frames).max(self.start + 1) } else { frame }
    }

    pub fn delays(&self, timer: &mut Frame) {
        *timer = self.later(*timer);
    }
}
