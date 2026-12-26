//! The combo windows: what opens one lights the combo skill's icon for a while.

use crate::events::Happened;
use crate::ids::{BuffId, WindowId};
use crate::model::Model;
use crate::time::{Frame, Hold, next_after};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct OpenWindow {
    pub from: Frame,
    pub until: Frame,
    /// What a kit's "count" reads in the combo it opens.
    pub count: i32,
    /// It closes with this buff: one given later doesn't open it again.
    pub while_buff: Option<BuffId>,
    pub by: Happened,
}

/// A combo pressed so soon after a reaction opened its window was meant for the infliction the reaction used up: a
/// log's times of the press and of the hit at that moment agree to about this.
const AT_ONCE: Frame = 10;

#[derive(Clone, Serialize)]
pub struct Windows {
    /// By window.
    open: Vec<Option<OpenWindow>>,
}

impl Windows {
    pub fn new(model: &Model) -> Windows {
        Windows { open: vec![None; model.windows.len()] }
    }

    /// Opens a window, or again: an open one keeps the higher count. `ready`: when the cooldown of its combo was over;
    /// the first opening after that starts a new one.
    pub fn open(&mut self, window: WindowId, new: OpenWindow, ready: Frame) {
        let kept = self.open[window.0].filter(|old| old.until >= new.from && old.from >= ready);
        let count = kept.map_or(new.count, |old| old.count.max(new.count));
        self.open[window.0] = Some(OpenWindow { count, ..new });
    }

    pub fn shut_all(&mut self) {
        self.open.fill(None);
    }

    /// The last opening of a window; gates.rs says whether it is still open.
    pub fn opened(&self, window: WindowId) -> Option<&OpenWindow> {
        self.open[window.0].as_ref()
    }

    /// When the next one closes.
    pub fn next_close(&self, now: Frame) -> Frame {
        next_after(now, self.open.iter().flatten().map(|open| open.until + 1))
    }

    /// A combo was pressed, which uses its window up: the count that gives it, and what opened it.
    pub fn press(&mut self, window: WindowId, now: Frame) -> (i32, Option<Happened>) {
        let used = self.open[window.0].take();
        used.map_or((1, None), |open| (open.count, Some(open.by.repeated(now - open.from <= AT_ONCE))))
    }

    /// The world's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.open.iter_mut().flatten().for_each(|open| hold.delays(&mut open.until));
    }
}
