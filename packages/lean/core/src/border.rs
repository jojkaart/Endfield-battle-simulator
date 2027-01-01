//! What Node calls (packages/lean/src/core.ts): it writes a text where `reserve` says, calls `load`, `play` or `branch`,
//! and reads the answer's text from `address`, `length` bytes. Nothing crosses while a fight plays. When the core stops
//! with an error, the text is what was wrong. The core's only unsafe code is here.
#![allow(unsafe_code)]

use crate::buffs::ActiveBuff;
use crate::fight::Fight;
use crate::model::Model;
use crate::play::{Planned, play_presses};
use crate::player::{Run, play_rules};
use crate::rules::RuleList;
use crate::statistics::{Record, Statistics};
use crate::time::Frame;
use crate::tries::{Tries, play_tries};
use crate::watched::{Watched, play_watched};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::cell::RefCell;
use std::{mem, panic};

thread_local! {
    static TEXT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static MODEL: RefCell<Option<Model>> = const { RefCell::new(None) };
}

/// Fights to play and what to tell of them besides their statistics.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct Order {
    /// One fight with each.
    seeds: Vec<u32>,
    /// By operator, what they start with.
    energy: Vec<f64>,
    by: Player,
    /// Everything that landed or was given.
    record: bool,
    /// By rules, what there was to see at any time; and in the record, what the buffs did for each landing.
    looks: bool,
    /// The fight's state at its end.
    end_state: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Player {
    Presses(Planned),
    Rules(RuleList),
    /// Nobody: what was seen of a fight is said to it.
    Watched(Watched),
}

/// One fight, played with one of the seeds.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Report {
    /// The fight's last frame.
    end: Frame,
    statistics: Statistics,
    /// How a rule list was followed.
    run: Option<Run>,
    /// By presses: the buffs at the frames asked for.
    buffs: Vec<Vec<ActiveBuff>>,
    end_state: Option<Fight>,
}

#[unsafe(no_mangle)]
extern "C" fn reserve(bytes: usize) -> *mut u8 {
    panic::set_hook(Box::new(|what| {
        let text = what.payload_as_str().unwrap_or("the core stopped");
        TEXT.set(text.as_bytes().to_vec());
    }));
    TEXT.with_borrow_mut(|text| {
        text.clear();
        text.resize(bytes, 0);
        text.as_mut_ptr()
    })
}

#[unsafe(no_mangle)]
extern "C" fn address() -> *const u8 {
    TEXT.with_borrow(|text| text.as_ptr())
}

#[unsafe(no_mangle)]
extern "C" fn length() -> usize {
    TEXT.with_borrow(|text| text.len())
}

/// Reads the text Node wrote; what doesn't fit the structs is refused by its place in it. Keeping track of the place takes
/// longer than reading, so only a text that didn't fit is read again with it.
fn asked<T: DeserializeOwned>() -> T {
    let text = TEXT.take();
    let reader = || serde_json::Deserializer::from_slice(&text);
    let read = T::deserialize(&mut reader()).or_else(|_| serde_path_to_error::deserialize(&mut reader()));
    read.unwrap_or_else(|error| panic!("the core and what it was given don't fit: {error}"))
}

/// Takes a compiled fight in place of the one before.
#[unsafe(no_mangle)]
extern "C" fn load() {
    MODEL.set(Some(asked()));
}

/// Plays fights of the loaded model; the answer is a report of each.
#[unsafe(no_mangle)]
extern "C" fn play() {
    let order: Order = asked();
    MODEL.with_borrow(|model| {
        let model = model.as_ref().expect("no compiled fight is loaded");
        let reports: Vec<Report> = order.seeds.iter().map(|&seed| play_one(model, &order, seed)).collect();
        TEXT.set(serde_json::to_vec(&reports).expect("a report can't be written"));
    });
}

/// Plays a fight of the loaded model with other decisions tried along it; the answer is what each moment has to tell.
#[unsafe(no_mangle)]
extern "C" fn branch() {
    let tries: Tries = asked();
    MODEL.with_borrow(|model| {
        let model = model.as_ref().expect("no compiled fight is loaded");
        let mut fight = Fight::new(model, tries.seed, &tries.energy, Statistics::new(model, None));
        TEXT.set(serde_json::to_vec(&play_tries(model, &tries, &mut fight)).expect("an answer can't be written"));
    });
}

fn play_one(model: &Model, order: &Order, seed: u32) -> Report {
    let record = order.record.then(|| Record::new(order.looks));
    let mut fight = Fight::new(model, seed, &order.energy, Statistics::new(model, record));
    let (run, buffs) = match &order.by {
        Player::Presses(planned) => (None, play_presses(model, &mut fight, planned)),
        Player::Rules(list) => (Some(play_rules(model, list, &mut fight, seed, order.looks)), Vec::new()),
        Player::Watched(watched) => {
            play_watched(model, &mut fight, watched);
            (None, Vec::new())
        }
    };
    // Who reads the end state wants what regenerated in it.
    fight.sp.regenerate(&model.sp, fight.now);
    let (end, statistics) = (fight.now, mem::take(&mut fight.statistics));
    Report { end, statistics, run, buffs, end_state: order.end_state.then_some(fight) }
}
