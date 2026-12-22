//! The combo windows: what opens one lights the combo skill's icon for a while.

use crate::ids::{BuffId, WindowId};
use crate::model::Model;
use crate::time::{Frame, Hold, NEVER};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct OpenWindow {
    pub from: Frame,
    pub until: Frame,
    /// What a kit's "count" reads in the combo it opens.
    pub count: i32,
    /// A press leaves it open; the next opening doesn't keep its count.
    pub pressed: bool,
    /// It closes with this buff.
    pub while_buff: Option<BuffId>,
}

#[derive(Clone, Serialize)]
pub struct Windows {
    /// By window.
    open: Vec<Option<OpenWindow>>,
}

impl Windows {
    pub fn new(model: &Model) -> Windows {
        Windows { open: vec![None; model.windows.len()] }
    }

    /// Opens a window, or again: an open one keeps the higher count unless its press is behind it. `ready`: when the
    /// cooldown of its combo is over; an opening while it runs keeps the window, one after starts a new one.
    pub fn open(&mut self, window: WindowId, new: OpenWindow, ready: Frame) {
        let now = new.from;
        let old = self.open[window.0].filter(|old| old.until >= now && !old.pressed);
        let kept = old.filter(|old| ready > now || old.from >= ready);
        let count = kept.map_or(new.count, |old| old.count.max(new.count));
        self.open[window.0] = Some(OpenWindow { count, ..new });
    }

    pub fn is_open(&self, window: WindowId, now: Frame) -> bool {
        self.open[window.0].is_some_and(|open| open.until >= now)
    }

    /// When an open window opened.
    pub fn opened(&self, window: WindowId) -> Frame {
        self.open[window.0].map_or(NEVER, |open| open.from)
    }

    /// A combo was pressed: the count its window gives it.
    pub fn press(&mut self, window: WindowId) -> i32 {
        let Some(open) = &mut self.open[window.0] else { return 1 };
        open.pressed = true;
        std::mem::replace(&mut open.count, 1)
    }

    pub fn close_with(&mut self, buff: BuffId) {
        for window in &mut self.open {
            window.take_if(|open| open.while_buff == Some(buff));
        }
    }

    /// The world's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.open.iter_mut().flatten().for_each(|open| hold.delays(&mut open.until));
    }
}
