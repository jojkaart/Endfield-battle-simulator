//! The combo windows: what opens one lights the combo skill's icon for a while.

use crate::events::Happened;
use crate::ids::{BuffId, WindowId};
use crate::model::Model;
use crate::time::{Frame, Hold};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct OpenWindow {
    pub from: Frame,
    pub until: Frame,
    /// What a kit's "count" reads in the combo it opens.
    pub count: i32,
    /// A press leaves it open; the next opening doesn't keep its count.
    pub pressed: bool,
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

    /// Opens a window, or again: an open one keeps the higher count unless its press is behind it. `ready`: when the
    /// cooldown of its combo is over; an opening while it runs keeps the window, one after starts a new one.
    pub fn open(&mut self, window: WindowId, new: OpenWindow, ready: Frame) {
        let now = new.from;
        let old = self.open[window.0].filter(|old| old.until >= now && !old.pressed);
        let kept = old.filter(|old| ready > now || old.from >= ready);
        let count = kept.map_or(new.count, |old| old.count.max(new.count));
        self.open[window.0] = Some(OpenWindow { count, ..new });
    }

    /// The last opening of a window; gates.rs says whether it is still open.
    pub fn opened(&self, window: WindowId) -> Option<&OpenWindow> {
        self.open[window.0].as_ref()
    }

    /// A combo was pressed: the count its window gives it, and what opened that. A reaction gives an infliction of its
    /// own element.
    pub fn press(&mut self, window: WindowId, now: Frame) -> (i32, Option<Happened>) {
        let Some(open) = &mut self.open[window.0] else { return (1, None) };
        let by = if let Happened::ReactionMade { reaction, met } = open.by {
            Happened::Inflicted(if now - open.from <= AT_ONCE { met } else { reaction.element() })
        } else {
            open.by
        };
        let first_press = !std::mem::replace(&mut open.pressed, true);
        (std::mem::replace(&mut open.count, 1), first_press.then_some(by))
    }

    /// The world's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.open.iter_mut().flatten().for_each(|open| hold.delays(&mut open.until));
    }
}
